#!/usr/bin/env python3
"""runner.py — one end-to-end quality round for the Overload multi-game repo.

Stages
------
1. lock           : ~/.dsh/overload-loop/run-<lane>.lock (O_EXCL + PID liveness)
2. base           : BASE_SHA := origin/main or --base
3. worktree       : detached worktree at ..\\wt-run-<lane> checked out at BASE
4. dispatch       : tools/dispatch.py asks the lane's Gemini task conversation
                    for a standard `diff --git` patch (never `--fresh`)
5. patch_scope    : patch paths must be inside the game whitelist (fail fast)
6. patch_apply    : git apply --check then --apply (failure -> patch_apply_failed)
7. commit         : local commit -> VERIFIED_SHA
8. gate           : tools/gate.py --game <game> --base BASE (must be all green)
9. push           : only `origin lane/<lane>` (never main), skipped with --dry-run

Any failure: the temp worktree is removed, nothing is pushed, the failing stage is
reported.  Gemini output is only ever applied as a diff; no shell command from
its reply is executed and no "允许" button is ever clicked.
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import time
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import gate as gate_mod  # noqa: E402  (reuse whitelist matcher + repo_root)

LOCK_DIR = os.path.join(os.path.expanduser("~"), ".dsh", "overload-loop")
RUNS_DIR = os.path.join(LOCK_DIR, "runs")


def _reconfigure_stdio() -> None:
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def run(cmd, cwd=None, timeout=300):
    cp = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True,
                        encoding="utf-8", errors="replace", timeout=timeout)
    return cp.returncode, cp.stdout, cp.stderr


def emit(summary: dict) -> None:
    print(json.dumps(summary, ensure_ascii=False))


def pid_alive(pid: int) -> bool:
    if not pid:
        return False
    try:
        rc, out, _ = run(["tasklist", "/FI", f"PID eq {pid}"], timeout=20)
        return str(pid) in out
    except Exception:
        return False


def acquire_lock(lane: str):
    """Return (lock_path, owner) or (None, other_pid) when another run is alive."""
    os.makedirs(LOCK_DIR, exist_ok=True)
    lock_path = os.path.join(LOCK_DIR, f"run-{lane}.lock")
    for _ in range(3):
        try:
            fd = os.open(lock_path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            os.write(fd, str(os.getpid()).encode())
            os.close(fd)
            return lock_path, os.getpid()
        except FileExistsError:
            try:
                other = int(open(lock_path, encoding="utf-8").read().strip() or "0")
            except Exception:
                other = 0
            if pid_alive(other):
                return None, other
            try:
                os.unlink(lock_path)  # stale lock: take over
            except OSError:
                pass
    return None, -1


def release_lock(lock_path) -> None:
    if not lock_path:
        return
    try:
        with open(lock_path, encoding="utf-8") as f:
            if int(f.read().strip() or "0") != os.getpid():
                return
    except Exception:
        pass
    try:
        os.unlink(lock_path)
    except OSError:
        pass


def cleanup_worktree(repo: str, wt: str, keep: bool) -> None:
    if keep:
        return
    rc, _, _ = run(["git", "worktree", "remove", "--force", wt], cwd=repo, timeout=120)
    if rc != 0 and os.path.isdir(wt):
        shutil.rmtree(wt, ignore_errors=True)
        run(["git", "worktree", "prune"], cwd=repo)


def patch_paths(wt: str, patch: str):
    rc, out, err = run(["git", "apply", "--recount", "--numstat", patch], cwd=wt, timeout=120)
    if rc != 0:
        return None, err.strip()
    names = []
    for line in out.splitlines():
        parts = line.split("\t")
        if len(parts) >= 3:
            names.append(parts[-1].strip())
    return names, ""


def mark_ticket(args, summary):
    sp = getattr(args, "_ticket_state", "")
    tid = summary.get("ticket")
    if not sp or not tid:
        return
    os.makedirs(os.path.dirname(sp), exist_ok=True)
    done = {}
    if os.path.exists(sp):
        try:
            done = json.load(open(sp, encoding="utf-8"))
        except Exception:
            done = {}
    done[tid] = {"sha": summary.get("verified_sha", ""), "ts": datetime.now().isoformat(timespec="seconds")}
    with open(sp, "w", encoding="utf-8") as f:
        json.dump(done, f, ensure_ascii=False, indent=2)


def main() -> int:
    _reconfigure_stdio()
    ap = argparse.ArgumentParser(description="Run one QC round: Gemini patch -> apply -> gate -> push lane branch.")
    ap.add_argument("--game", default="", help="game key in games.json")
    ap.add_argument("--lane", default="", help="lane id (a/b); resolved from games.json")
    ap.add_argument("--base", default="origin/staging", help="base revision (default origin/staging)")
    ap.add_argument("--prompt-file", default="", help="UTF-8 task prompt for the Gemini lane (required unless --patch-file)")
    ap.add_argument("--patch-file", default="", help="offline test aid: use this diff instead of calling dispatch.py")
    ap.add_argument("--timeout", type=int, default=900, help="dispatch wait seconds")
    ap.add_argument("--dry-run", action="store_true", help="run everything but do not push")
    ap.add_argument("--keep-worktree", action="store_true", help="keep temp worktree for inspection")
    ap.add_argument("--out", default="", help="artifact dir (default ~/.dsh/overload-loop/runs/<game>-<ts>)")
    ap.add_argument("--hint", default="", help="failure hint from the previous round")
    ap.add_argument("--url", default="", help="persistent Gemini task conversation URL for this lane")
    ap.add_argument("--ticket", default="", help="backlog ticket id to run")
    ap.add_argument("--next", action="store_true", help="pick next pending backlog ticket")
    args = ap.parse_args()
    if not args.patch_file and not args.prompt_file and not (args.ticket or args.next):
        print("need --prompt-file (or --patch-file for offline tests)", file=sys.stderr)
        return 2

    repo = gate_mod.repo_root(os.getcwd())
    with open(os.path.join(repo, "games.json"), encoding="utf-8") as f:
        registry = json.load(f)
    games = registry.get("games", {})

    if args.game:
        if args.game not in games:
            print(f"unknown game {args.game}; known: {list(games)}", file=sys.stderr)
            return 2
        game = args.game
    elif args.lane:
        match = [g for g, c in games.items() if str(c.get("lane")) == args.lane]
        if not match:
            print(f"no game with lane {args.lane}", file=sys.stderr)
            return 2
        game = match[0]
    else:
        print("need --game or --lane", file=sys.stderr)
        return 2
    cfg = games[game]
    lane = args.lane or str(cfg.get("lane", game))
    port = int(cfg.get("lanePort", 9223))

    outdir = args.out or os.path.join(RUNS_DIR, f"{game}-{datetime.now().strftime('%Y%m%d-%H%M%S')}")
    os.makedirs(outdir, exist_ok=True)
    summary = {
        "game": game, "lane": lane, "port": port, "base_arg": args.base,
        "stage": "start", "ok": False, "dry_run": args.dry_run,
        "out": outdir, "started_at": datetime.now().isoformat(timespec="seconds"),
    }

    lock_path, other = acquire_lock(lane)
    if not lock_path:
        summary.update(stage="locked", message=f"another run holds run-{lane}.lock (pid {other})")
        emit(summary)
        return 3
    summary["lock"] = lock_path

    wt = os.path.join(os.path.dirname(repo), f"wt-run-{lane}")
    try:
        rc, base_out, err = run(["git", "rev-parse", "--verify", args.base + "^{commit}"], cwd=repo)
        if rc != 0:
            summary.update(stage="base", message=f"cannot resolve base {args.base}: {err.strip()[:200]}")
            emit(summary)
            return 1
        base_sha = base_out.strip()
        summary["base"] = base_sha

        summary["stage"] = "worktree"
        cleanup_worktree(repo, wt, keep=False)
        rc, out, err = run(["git", "worktree", "add", "--detach", wt, base_sha], cwd=repo, timeout=180)
        if rc != 0:
            summary.update(stage="worktree", message=f"git worktree add failed: {err.strip()[:300]}")
            emit(summary)
            return 1

        disp_out = os.path.join(outdir, "dispatch")
        if args.patch_file:
            summary["stage"] = "dispatch"
            summary["dispatch_skipped"] = f"used --patch-file {args.patch_file}"
            os.makedirs(disp_out, exist_ok=True)
            patch = os.path.join(disp_out, "patch.diff")
            shutil.copyfile(args.patch_file, patch)
        else:
            if not args.prompt_file and (args.ticket or args.next):
                import glob
                bl = os.path.join(repo, "backlog", f"{game}.json")
                items = json.load(open(bl, encoding="utf-8"))["items"]
                state_path = os.path.join(LOCK_DIR, "state", f"backlog-{game}.json")
                done = {}
                if os.path.exists(state_path):
                    try: done = json.load(open(state_path, encoding="utf-8"))
                    except Exception: done = {}
                pool = items if args.ticket else [x for x in items if x["id"] not in done]
                if args.ticket:
                    pool = [x for x in items if x["id"] == args.ticket]
                if not pool:
                    summary.update(stage="backlog", message="no pending ticket")
                    emit(summary)
                    return 1
                t = pool[0]
                ceiling = int(cfg.get("budget", {}).get("entryLines", 10**9))
                entry = cfg.get("entry", "index.html")
                try:
                    cur = int(run(["git", "show", f"{base_sha}:{game}/{entry}"], cwd=repo)[1].count(chr(10)))
                except Exception:
                    cur = 0
                if cur and cur >= ceiling - 250 and t.get("type") != "refactor":
                    slim = next((x for x in pool if x.get("type") == "refactor"), None)
                    if slim:
                        t = slim
                user_prompt = ("工单 " + t["id"] + "（" + t.get("type", "polish") + "）：" + t["title"] + chr(10)*2 + t["desc"] + chr(10)*2 + "只输出根因说明与可 git apply 的 unified diff。")
                summary["ticket"] = t["id"]
                args._ticket_state = state_path
            else:
                with open(args.prompt_file, encoding="utf-8") as f:
                    user_prompt = f.read().strip()
            if args.hint:
                user_prompt += ("\n\n【上一拍失败原因（请务必修正）】\n" + args.hint[:600] +
                                "\n请基于 BASE 重新读取文件后生成全新的完整补丁，不要复用旧补丁。")
            prompt = user_prompt + f"""

【仓库约束（宿主机强制）】
- 目标仓库目录：{game}/（入口 {cfg.get('entry', 'index.html')}），BASE={base_sha[:12]}
- 只允许改动：{', '.join(cfg.get('whitelist', []))}
- 禁止改动：assets/、baselines/、tools/、games.json、server_telemetry.js、shared/、其他游戏目录
- 预算：adds+dels ≤ {cfg['budget']['addsDels']}，adds-dels ≤ {cfg['budget']['netAdd']}，入口文件 ≤ {cfg['budget']['entryLines']} 行
- 若在沙箱中使用仓库副本：先 `git fetch origin` 并 `git reset --hard {base_sha}`，确保工作区等于 BASE；补丁必须能对该基线 `git apply --check` 通过。
- 补丁必须完整、逐行原样输出，严禁省略/合并/截断任何行；每个 hunk 除改动行外须保留前后各 3 行上下文，@@ 行数必须准确。
- 沙箱内可只读获取代码：允许 git clone/fetch https://github.com/Illenom-Elo/overload 、git show/cat/grep/sed -n 查看 BASE 提交内容；禁止在沙箱 commit/push 或改动宿主仓库。
- 最终只输出 diff --git 补丁与根因说明。
"""
            prompt_path = os.path.join(outdir, "prompt.txt")
            with open(prompt_path, "w", encoding="utf-8") as f:
                f.write(prompt)

            summary["stage"] = "dispatch"
            cmd = [sys.executable, os.path.join(HERE, "dispatch.py"),
                   "--port", str(port), "--prompt-file", prompt_path,
                   "--timeout", str(args.timeout), "--out", disp_out]
            if args.url:
                cmd += ["--url", args.url]
            rc, out, err = run(cmd, cwd=repo, timeout=args.timeout + 120)
            print(out.strip(), file=sys.stderr)
            if rc != 0:
                no_patch = False
                try:
                    dj = json.load(open(os.path.join(disp_out, "result.json"), encoding="utf-8"))
                    no_patch = "NO_PATCH" in (dj.get("text") or "")
                except Exception:
                    pass
                if no_patch and getattr(args, "_ticket_state", None):
                    summary.update(stage="no_patch", ok=True,
                                   message=(json.load(open(os.path.join(disp_out, "result.json"), encoding="utf-8")).get("text") or "")[-300:])
                    mark_ticket(args, summary)
                    emit(summary)
                    return 0
                summary.update(stage="dispatch", message=f"dispatch.py exited {rc}: {(err or out).strip()[-400:]}")
                emit(summary)
                return 1
            patch = os.path.join(disp_out, "patch.diff")
            try:
                dj = json.load(open(os.path.join(disp_out, "result.json"), encoding="utf-8"))
                nurl = dj.get("url") or ""
                if "/app/" in nurl and lane:
                    lp = os.path.join(LOCK_DIR, "state", f"lane-{lane}.json")
                    st = json.load(open(lp, encoding="utf-8")) if os.path.exists(lp) else {}
                    if st.get("url") != nurl:
                        st["url"] = nurl
                        st.setdefault("port", port)
                        json.dump(st, open(lp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
                        summary["lane_url_updated"] = nurl
            except Exception:
                pass

        if not os.path.isfile(patch) or os.path.getsize(patch) == 0:
            summary.update(stage="dispatch", message="no patch.diff produced")
            emit(summary)
            return 1
        summary["patch"] = patch
        summary["patch_sha256"] = _sha256(patch)

        summary["stage"] = "patch_scope"
        names, perr = patch_paths(wt, patch)
        if names is None:
            summary.update(stage="patch_apply", message=f"git apply --numstat rejected patch: {perr[:300]}")
            emit(summary)
            return 1
        deny_prefix = ["assets/", "baselines/", "tools/", "shared/"]
        deny_exact = {"games.json", "server_telemetry.js", "index.html", "dd_mode.html"}
        for g, gc in games.items():
            if g != game:
                deny_prefix.append(str(gc.get("dir", g)).strip("/") + "/")
        bad = [n for n in names
               if not gate_mod.match_whitelist(n, cfg.get("whitelist", []))
               or n.lower().startswith(tuple(deny_prefix)) or n.lower() in deny_exact]
        summary["patch_files"] = names
        if bad:
            summary.update(stage="patch_scope", message=f"patch touches non-whitelisted paths: {bad[:8]}")
            emit(summary)
            return 1

        summary["stage"] = "patch_apply"
        apply_opts = ["--recount"]
        rc, out, err = run(["git", "apply"] + apply_opts + ["--check", patch], cwd=wt, timeout=120)
        if rc != 0:
            relaxed = ["--recount", "-C1"]
            rc2, _, err2 = run(["git", "apply"] + relaxed + ["--check", patch], cwd=wt, timeout=120)
            if rc2 == 0:
                apply_opts = relaxed
                summary["patch_relaxed"] = "C1 context, hunks lack trailing context"
            else:
                summary.update(stage="patch_apply_failed",
                               message=f"apply --check failed: {err.strip()[:200]} | C1: {err2.strip()[:200]}")
                emit(summary)
                return 1
        rc, out, err = run(["git", "apply"] + apply_opts + [patch], cwd=wt, timeout=120)
        if rc != 0:
            summary.update(stage="patch_apply_failed", message=f"apply failed: {err.strip()[:300]}")
            emit(summary)
            return 1

        summary["stage"] = "commit"
        stage_paths = _patch_paths_all(patch) or names
        rc, out, err = run(["git", "add", "--"] + stage_paths, cwd=wt)
        if rc != 0:
            summary.update(stage="commit", message=f"git add failed: {err.strip()[:300]}")
            emit(summary)
            return 1
        msg = (f"lane/{lane}: verified round for {game}\n\n"
               f"BASE: {base_sha}\nPATCH-SHA256: {summary['patch_sha256']}\n")
        rc, out, err = run(["git"] + _identity_args(wt) + ["commit", "-m", msg], cwd=wt, timeout=120)
        if rc != 0:
            summary.update(stage="commit", message=f"git commit failed: {(err or out).strip()[:300]}")
            emit(summary)
            return 1
        rc, verified, _ = run(["git", "rev-parse", "HEAD"], cwd=wt)
        summary["verified_sha"] = verified.strip()

        summary["stage"] = "gate"
        try:
            shutil.copyfile(os.path.join(repo, "games.json"), os.path.join(wt, "games.json"))
        except Exception:
            pass
        gate_out = os.path.join(outdir, "gate")
        gate_json = os.path.join(outdir, "gate.json")
        rc, out, err = run([sys.executable, os.path.join(HERE, "gate.py"),
                            "--game", game, "--base", base_sha,
                            "--out", gate_out, "--json", gate_json],
                           cwd=wt, timeout=600)
        with open(os.path.join(outdir, "gate.log"), "w", encoding="utf-8") as f:
            f.write(out + ("\n" + err if err else ""))
        print(out.strip(), file=sys.stderr)
        if rc != 0:
            summary.update(stage="gate_failed",
                           message="; ".join(l for l in out.splitlines() if l.startswith("[FAIL]"))[:800])
            emit(summary)
            return 1

        if args.dry_run:
            mark_ticket(args, summary)
            summary.update(stage="done", ok=True, pushed=False, message="dry-run: not pushed")
            emit(summary)
            return 0

        summary["stage"] = "push"
        rc, out, err = run(["git", "push", "origin", f"HEAD:refs/heads/lane/{lane}"],
                           cwd=wt, timeout=180)
        if rc != 0:
            summary.update(stage="push_failed",
                           message=(f"git push to lane/{lane} failed (no force used): "
                                    f"{(err or out).strip()[-500:]}. "
                                    f"Hint: chain rounds with --base origin/lane/{lane}."))
            emit(summary)
            return 1
        mark_ticket(args, summary)
        summary.update(stage="done", ok=True, pushed=True)
        emit(summary)
        return 0
    except Exception as e:
        summary.update(stage="error", message=f"{type(e).__name__}: {str(e)[:400]}")
        emit(summary)
        return 1
    finally:
        try:
            cleanup_worktree(repo, wt, keep=args.keep_worktree)
        except Exception:
            pass
        release_lock(lock_path)
        summary["finished_at"] = datetime.now().isoformat(timespec="seconds")
        with open(os.path.join(outdir, "run.json"), "w", encoding="utf-8") as f:
            json.dump(summary, f, ensure_ascii=False, indent=2)


def _sha256(path: str) -> str:
    import hashlib
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def _identity_args(wt: str) -> list[str]:
    """Keep commits working even when the machine has no git identity configured."""
    rc, out, _ = run(["git", "config", "user.email"], cwd=wt)
    if out.strip():
        return []
    return ["-c", "user.name=qc-runner", "-c", "user.email=qc-runner@localhost"]


def _patch_paths_all(patch: str) -> list[str]:
    """Collect both sides of every file header so deletions/renames stage correctly."""
    paths = []
    with open(patch, encoding="utf-8", errors="replace") as f:
        for line in f:
            if line.startswith("--- a/"):
                p = line[6:].strip()
            elif line.startswith("+++ b/"):
                p = line[6:].strip()
            else:
                continue
            if p and p != "/dev/null" and p not in paths:
                paths.append(p)
    return paths


if __name__ == "__main__":
    sys.exit(main())
