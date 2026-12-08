#!/usr/bin/env python3
"""integrate.py — merge a verified lane SHA into staging, canary it, then promote.

Flow
----
a. lock        : ~/.dsh/overload-loop/integrate.lock (O_EXCL + PID liveness)
b. stage merge : worktree ..\\wt-stage -> git checkout -B staging <remote staging>,
                 git merge --no-ff <sha> (conflict => abort/reset, merge_conflict)
c. push        : gitee staging + GitHub staging, ssh-trigger the staging mirror,
                 wait --staging-wait seconds
d. canary      : Playwright(msedge, headless) on the staging URL:
                 HTTP 200, 0 pageerror, 0 non-/api 4xx/5xx, at least one canvas
e. rollback    : canary failed => git reset --hard <pre-merge staging>, force-push
                 staging to gitee + GitHub, report staging_canary_failed (no count)
f. promote     : clean round => state/<game>.json clean_rounds += 1; when it hits
                 games.json promote.cleanRoundsBeforeAutoPromote (or --force-promote)
                 the ROOT worktree fast-forwards main to staging, pushes main to
                 gitee + GitHub, triggers the production mirror, then runs the same
                 canary against the production URL.  Production failure => revert
                 that merge on main, re-push, report production_canary_failed.

Exit codes: 0 ok/dry-run ok, 1 failure, 2 usage, 3 locked.

Safety
------
* Nothing here ever clicks a Gemini button (`dispatch.py` owns that boundary).
* ssh always runs with BatchMode=yes (and -n) so it can never block on a prompt.
* Every failure path leaves `main` exactly where it was (local and remote);
  the only main mutation that is ever rolled back forward is a *successful*
  promotion whose production canary failed (revert commit).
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

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import gate as gate_mod  # noqa: E402  (repo_root + run helpers)

HOME = os.path.expanduser("~")
LOOP_DIR = os.path.join(HOME, ".dsh", "overload-loop")
DEFAULT_STATE_DIR = os.path.join(LOOP_DIR, "state")
LOCK_PATH = os.path.join(LOOP_DIR, "integrate.lock")
GH_PUSH_PS1 = os.path.join(HOME, ".dsh", "gemini-handoff", "push_github_secure.ps1")
DEFAULT_SSH_HOST = "aliyun-lighthouse"
STAGING_SERVICE = "site-mirror-overload-staging.service"
PROD_SERVICE = "site-mirror-overload.service"
DEFAULT_THRESHOLD = 5
SHA_RE = re.compile(r"^[0-9a-f]{40}$")


def _reconfigure_stdio() -> None:
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def run(cmd, cwd=None, timeout=120, stdin_null=False):
    try:
        cp = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True,
                            encoding="utf-8", errors="replace", timeout=timeout,
                            stdin=subprocess.DEVNULL if stdin_null else None)
        return cp.returncode, cp.stdout, cp.stderr
    except FileNotFoundError as e:
        return 127, "", str(e)
    except subprocess.TimeoutExpired:
        return 124, "", "timeout"


def emit(summary: dict) -> None:
    print(json.dumps(summary, ensure_ascii=False))


def now() -> str:
    return datetime.now().isoformat(timespec="seconds")


# ------------------------------------------------------------------ locking
def pid_alive(pid: int) -> bool:
    if not pid:
        return False
    try:
        rc, out, _ = run(["tasklist", "/FI", f"PID eq {pid}"], timeout=20)
        return str(pid) in out
    except Exception:
        return False


def acquire_lock(lock_path: str):
    """Return (lock_path, pid) or (None, other_pid) when the holder is alive."""
    os.makedirs(os.path.dirname(lock_path), exist_ok=True)
    for _ in range(3):
        try:
            fd = os.open(lock_path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            os.write(fd, str(os.getpid()).encode())
            os.close(fd)
            return lock_path, os.getpid()
        except FileExistsError:
            try:
                with open(lock_path, encoding="utf-8") as f:
                    other = int(f.read().strip() or "0")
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


# ------------------------------------------------------------------ helpers
def primary_worktree(repo: str) -> str:
    """The ROOT worktree = first entry of `git worktree list` (never wt-*)."""
    rc, out, _ = run(["git", "worktree", "list", "--porcelain"], cwd=repo)
    if rc == 0:
        for line in out.splitlines():
            if line.startswith("worktree "):
                return line[len("worktree "):].strip()
    return repo


def git_cfg_identity(cwd: str) -> list[str]:
    rc, out, _ = run(["git", "config", "user.email"], cwd=cwd)
    if out.strip():
        return []
    return ["-c", "user.name=qc-integrator", "-c", "user.email=qc-integrator@localhost"]


def rev(cwd: str, ref: str):
    rc, out, _ = run(["git", "rev-parse", "--verify", ref + "^{commit}"], cwd=cwd)
    return out.strip() if rc == 0 else None


def fetch_staging(repo: str, summary: dict) -> None:
    """Best-effort fetch of the staging branch from both remotes."""
    rc, out, err = run(["git", "fetch", "gitee", "+refs/heads/staging:refs/remotes/gitee/staging"],
                       cwd=repo, timeout=300)
    summary.setdefault("fetch", {})["gitee_staging"] = "ok" if rc == 0 else (err or out).strip()[-300:]
    rc, out, err = run(["git", "fetch", "origin", "+refs/heads/staging:refs/remotes/origin/staging"],
                       cwd=repo, timeout=300)
    summary["fetch"]["github_staging"] = "ok" if rc == 0 else "unavailable (push script supplies auth)"


def push_gitee(cwd: str, refspec: str, force: bool = False):
    cmd = ["git", "push"] + (["--force"] if force else []) + ["gitee", refspec]
    return run(cmd, cwd=cwd, timeout=300)


def push_github(cwd: str, refspec: str, force: bool = False):
    if not os.path.isfile(GH_PUSH_PS1):
        return 127, "", f"missing {GH_PUSH_PS1}"
    cmd = ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", GH_PUSH_PS1,
           "-Repo", cwd, "-RefSpec", refspec]
    if force:
        cmd.append("-Force")
    return run(cmd, cwd=cwd, timeout=420, stdin_null=True)


def trigger_mirror(host: str, service: str):
    cmd = ["ssh", "-n", "-o", "BatchMode=yes", "-o", "ConnectTimeout=20",
           host, f"sudo systemctl start {service}"]
    return run(cmd, timeout=120, stdin_null=True)


# ------------------------------------------------------------------ canary
def canary(url: str, wait_ms: int = 3500, timeout_ms: int = 45000) -> dict:
    """HTTP 200, 0 pageerror, 0 non-/api/ 4xx/5xx, >=1 canvas with w/h > 0."""
    evidence = {"url": url, "http_status": None, "pageerrors": [], "http_errors": [],
                "canvas": 0, "channel": "", "ok": False, "problems": []}
    try:
        from playwright.sync_api import sync_playwright
    except Exception as e:
        evidence["problems"].append(f"playwright unavailable: {e}")
        return evidence

    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(channel="msedge", headless=True, args=["--disable-gpu"])
            evidence["channel"] = "msedge"
        except Exception:
            browser = p.chromium.launch(headless=True, args=["--disable-gpu"])
            evidence["channel"] = "chromium"
        try:
            ctx = browser.new_context(viewport={"width": 1440, "height": 900})
            page = ctx.new_page()
            page.on("pageerror", lambda e: evidence["pageerrors"].append(str(e)[:300]))

            def on_response(resp):
                try:
                    st, u = resp.status, resp.url
                except Exception:
                    return
                if st < 400:
                    return
                if "/api/" in u or u.rstrip("/").endswith("favicon.ico"):
                    return
                evidence["http_errors"].append(f"{st} {u[:200]}")

            page.on("response", on_response)
            resp = page.goto(url, wait_until="domcontentloaded", timeout=timeout_ms)
            evidence["http_status"] = resp.status if resp else None
            page.wait_for_timeout(wait_ms)
            evidence["canvas"] = page.evaluate(
                "() => [...document.querySelectorAll('canvas')]"
                ".filter(c => c.width > 0 && c.height > 0).length")
        except Exception as e:
            evidence["problems"].append(f"navigation failed: {type(e).__name__}: {str(e)[:300]}")
        finally:
            try:
                browser.close()
            except Exception:
                pass

    if evidence["http_status"] != 200:
        evidence["problems"].append(f"http status {evidence['http_status']} != 200")
    if evidence["pageerrors"]:
        evidence["problems"].append(f"{len(evidence['pageerrors'])} pageerror(s): {evidence['pageerrors'][0]}")
    if evidence["http_errors"]:
        evidence["problems"].append(f"{len(evidence['http_errors'])} non-/api 4xx/5xx: {evidence['http_errors'][0]}")
    if not evidence["canvas"]:
        evidence["problems"].append("no canvas with w/h > 0")
    evidence["pageerrors"] = evidence["pageerrors"][:5]
    evidence["http_errors"] = evidence["http_errors"][:5]
    evidence["ok"] = not evidence["problems"]
    return evidence


# ------------------------------------------------------------------ state
def state_path(state_dir: str, game: str) -> str:
    return os.path.join(state_dir, f"{game}.json")


def load_state(state_dir: str, game: str) -> dict:
    path = state_path(state_dir, game)
    state = {"game": game, "clean_rounds": 0, "history": [], "promotions": []}
    if os.path.isfile(path):
        try:
            with open(path, encoding="utf-8") as f:
                loaded = json.load(f)
            if isinstance(loaded, dict):
                state.update(loaded)
        except Exception:
            pass
    return state


def save_state(state_dir: str, game: str, state: dict) -> None:
    os.makedirs(state_dir, exist_ok=True)
    path = state_path(state_dir, game)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=2)
    os.replace(tmp, path)


# ------------------------------------------------------------------ worktree
def choose_staging_base(repo: str, summary: dict):
    """Pick the staging base; never silently rewind a remote that is ahead."""
    gitee = rev(repo, "gitee/staging")
    github = rev(repo, "origin/staging")
    info = {"gitee": gitee, "github": github}
    if gitee and github:
        if gitee == github:
            return gitee, info
        rc, _, _ = run(["git", "merge-base", "--is-ancestor", github, gitee], cwd=repo)
        if rc == 0:
            return gitee, info  # gitee is ahead of github
        rc, _, _ = run(["git", "merge-base", "--is-ancestor", gitee, github], cwd=repo)
        if rc == 0:
            return github, info  # github is ahead of gitee
        summary.setdefault("staging_base_conflict", info)
        return None, info  # diverged: refusing to guess
    return (gitee or github), info


def ensure_stage_worktree(repo: str, wt: str, base_sha: str, summary: dict) -> bool:
    if not os.path.isdir(wt):
        rc, out, err = run(["git", "worktree", "add", "-f", "-B", "staging", wt, base_sha],
                           cwd=repo, timeout=300)
        if rc != 0:
            # `staging` may be checked out by another worktree: fall back to detached HEAD
            rc, out, err = run(["git", "worktree", "add", "-f", "--detach", wt, base_sha],
                               cwd=repo, timeout=300)
            if rc != 0:
                summary.update(stage="stage_worktree",
                               message=f"git worktree add failed: {(err or out).strip()[:300]}")
                return False
            summary["stage_worktree_branch"] = "detached"
        return True

    rc, out, _ = run(["git", "rev-parse", "--git-dir"], cwd=wt)
    if rc != 0:
        summary.update(stage="stage_worktree", message=f"{wt} exists but is not a git worktree")
        return False
    # scratch worktree: safe to force the staging branch and drop local edits
    rc, out, err = run(["git", "checkout", "-f", "-B", "staging", base_sha], cwd=wt, timeout=180)
    if rc != 0:
        rc, out, err = run(["git", "checkout", "-f", "--detach", base_sha], cwd=wt, timeout=180)
        if rc != 0:
            summary.update(stage="stage_worktree",
                           message=f"checkout staging failed in {wt}: {(err or out).strip()[:300]}")
            return False
        summary["stage_worktree_branch"] = "detached"
    for cmd in (["git", "reset", "--hard", base_sha], ["git", "clean", "-fd"]):
        rc, out, err = run(cmd, cwd=wt, timeout=180)
        if rc != 0:
            summary.update(stage="stage_worktree",
                           message=f"{' '.join(cmd[:3])} failed: {(err or out).strip()[:300]}")
            return False
    return True


# ------------------------------------------------------------------ promotion
def promote(root: str, target_sha: str, short: str, game: str, url: str,
            host: str, wait_s: float, summary: dict) -> bool:
    """ff main to target_sha (the freshly merged staging tip), push, mirror, canary."""
    pre_main = rev(root, "main")
    branch = run(["git", "rev-parse", "--abbrev-ref", "HEAD"], cwd=root)[1].strip()
    if branch != "main":
        summary.update(stage="promote_blocked",
                       message=f"ROOT is on '{branch}', not main; refusing to promote")
        return False
    rc, dirty, _ = run(["git", "status", "--porcelain"], cwd=root)
    if rc != 0 or dirty.strip():
        summary.update(stage="promote_blocked",
                       message="ROOT worktree is dirty; refusing to touch main")
        return False

    run(["git", "fetch", "gitee"], cwd=root, timeout=300)
    run(["git", "fetch", "origin"], cwd=root, timeout=300)
    run(["git", "checkout", "main"], cwd=root, timeout=120)

    # catch up with the remote main before promoting (never rewind someone else's commits)
    upstreams = [s for s in (rev(root, "origin/main"), rev(root, "gitee/main")) if s]
    upstream = None
    if upstreams:
        upstream = upstreams[0]
        for other in upstreams[1:]:
            if other == upstream:
                continue
            if run(["git", "merge-base", "--is-ancestor", upstream, other], cwd=root)[0] == 0:
                upstream = other
            elif run(["git", "merge-base", "--is-ancestor", other, upstream], cwd=root)[0] == 0:
                pass
            else:
                summary.update(stage="promote_blocked",
                               message=f"remote main refs diverged ({str(upstreams[0])[:9]} vs "
                                       f"{str(upstreams[1])[:9]}); refusing to promote")
                return False
    local_main = rev(root, "main")
    if upstream and upstream != local_main:
        if run(["git", "merge-base", "--is-ancestor", local_main, upstream], cwd=root)[0] == 0:
            rc, out, err = run(["git", "merge", "--ff-only", upstream], cwd=root, timeout=180)
            if rc != 0:
                summary.update(stage="promote_blocked",
                               message=f"cannot fast-forward main to {str(upstream)[:9]}: "
                                       f"{(err or out).strip()[:300]}")
                return False
        elif run(["git", "merge-base", "--is-ancestor", upstream, local_main], cwd=root)[0] != 0:
            summary.update(stage="promote_blocked",
                           message=f"local main diverged from remote main {str(upstream)[:9]}; "
                                   f"refusing to promote")
            return False
    pre_main = rev(root, "main")

    rc, out, err = run(["git", "merge", "--ff-only", target_sha], cwd=root, timeout=180)
    summary["main_merge"] = "ff" if rc == 0 else "no-ff"
    if rc != 0:
        msg = f"main: promote staging {short} ({game})"
        rc, out, err = run(["git"] + git_cfg_identity(root) + ["merge", "--no-ff", "-m", msg,
                                                              target_sha],
                           cwd=root, timeout=180)
        if rc != 0:
            run(["git", "merge", "--abort"], cwd=root)
            if pre_main:
                run(["git", "reset", "--hard", pre_main], cwd=root)
            summary.update(stage="promote_merge_failed",
                           message=f"merge into main failed, main untouched: {(err or out).strip()[:300]}")
            return False
    main_head = rev(root, "main")
    summary["main_head"] = main_head

    rc, out, err = push_gitee(root, "HEAD:refs/heads/main")
    if rc != 0:
        _restore_main(root, pre_main)
        summary.update(stage="push_main_failed",
                       message=f"git push gitee main failed: {(err or out).strip()[-400:]}")
        return False
    rc, out, err = push_github(root, "HEAD:refs/heads/main")
    if rc != 0:
        # gitee already took the promotion: put both ends back where they were
        _restore_main(root, pre_main)
        rc_g, out_g, err_g = push_gitee(root, f"{pre_main}:refs/heads/main", force=True)
        summary.update(stage="push_main_failed",
                       message=f"GitHub main push failed: {(err or out).strip()[-300:]}; "
                               f"gitee main rolled back to {str(pre_main)[:9]}="
                               f"{'ok' if rc_g == 0 else (err_g or out_g).strip()[-200:]}")
        return False

    rc, out, err = trigger_mirror(host, PROD_SERVICE)
    summary["prod_mirror"] = "triggered" if rc == 0 else f"ssh rc={rc}: {(err or out).strip()[:300]}"
    time.sleep(wait_s)

    prod = canary(url)
    summary.setdefault("canary", {})["production"] = prod
    if not prod["ok"]:
        rc, rv_out, rv_err = run(["git"] + git_cfg_identity(root) + ["revert", "-m", "1", "--no-edit", "HEAD"],
                                 cwd=root, timeout=180)
        if rc != 0:  # staging tip was not a merge commit: plain revert
            rc, rv_out, rv_err = run(["git"] + git_cfg_identity(root) + ["revert", "--no-edit", "HEAD"],
                                     cwd=root, timeout=180)
        reverted = rc == 0
        push_msgs = []
        if reverted:
            rc_g, out_g, err_g = push_gitee(root, "HEAD:refs/heads/main")
            push_msgs.append(f"gitee={'ok' if rc_g == 0 else (err_g or out_g).strip()[-200:]}")
            rc_h, out_h, err_h = push_github(root, "HEAD:refs/heads/main")
            push_msgs.append(f"github={'ok' if rc_h == 0 else (err_h or out_h).strip()[-200:]}")
            trigger_mirror(host, PROD_SERVICE)
        summary.update(stage="production_canary_failed",
                       message=f"{'; '.join(prod['problems'][:4])}; revert={'ok' if reverted else (rv_err or rv_out).strip()[:200]}; "
                               f"re-push {', '.join(push_msgs) or 'skipped'}")
        return False

    summary["promoted"] = True
    summary["stage"] = "promoted"
    return True


def _restore_main(root: str, pre_main) -> None:
    if pre_main:
        run(["git", "reset", "--hard", pre_main], cwd=root)


# ------------------------------------------------------------------ main
def main() -> int:
    _reconfigure_stdio()
    ap = argparse.ArgumentParser(
        description="Merge a verified SHA into staging, canary it, promote to production when clean.")
    ap.add_argument("--game", required=True, help="game key in games.json")
    ap.add_argument("--sha", required=True, help="verified 40-hex commit SHA from the lane")
    ap.add_argument("--dry-run", action="store_true",
                    help="check/merge locally and print the plan; never push or trigger remotes")
    ap.add_argument("--force-promote", action="store_true",
                    help="promote regardless of clean_rounds (test aid)")
    ap.add_argument("--state-dir", default=DEFAULT_STATE_DIR,
                    help="clean-round state dir (default ~/.dsh/overload-loop/state)")
    ap.add_argument("--root", default="", help="ROOT worktree for the main promotion (default: primary worktree)")
    ap.add_argument("--stage-worktree", default="", help="scratch worktree (default ..\\wt-stage)")
    ap.add_argument("--ssh-host", default=DEFAULT_SSH_HOST, help="ssh alias used to trigger the mirror units")
    ap.add_argument("--staging-wait", type=float, default=8, help="seconds to wait after staging mirror trigger")
    ap.add_argument("--prod-wait", type=float, default=10, help="seconds to wait after production mirror trigger")
    args = ap.parse_args()

    if not SHA_RE.match(args.sha.lower()):
        print(f"--sha must be a full 40-hex commit, got {args.sha!r}", file=sys.stderr)
        return 2

    repo = gate_mod.repo_root(os.getcwd())
    with open(os.path.join(repo, "games.json"), encoding="utf-8") as f:
        registry = json.load(f)
    games = registry.get("games", {})
    if args.game not in games:
        print(f"unknown game {args.game}; known: {list(games)}", file=sys.stderr)
        return 2
    cfg = games[args.game]
    gdir = str(cfg.get("dir", args.game)).strip("/")
    threshold = int(registry.get("promote", {}).get("cleanRoundsBeforeAutoPromote", DEFAULT_THRESHOLD))

    root = args.root or primary_worktree(repo)
    stage_wt = args.stage_worktree or os.path.join(os.path.dirname(root), "wt-stage")
    staging_url = "https://dshwake.ltd" + str(cfg.get("stagingUrl") or f"/overload-staging/{gdir}/")
    prod_url = "https://dshwake.ltd" + str(cfg.get("url") or f"/overload/{gdir}/")
    sha = args.sha.lower()

    summary = {
        "tool": "integrate", "game": args.game, "sha": sha, "short": sha[:9],
        "dir": gdir, "dry_run": args.dry_run, "stage": "start", "ok": False,
        "promoted": False, "staging_head": None, "clean_rounds": None,
        "threshold": threshold, "root": root, "stage_worktree": stage_wt,
        "urls": {"staging": staging_url, "production": prod_url},
        "started_at": now(),
    }

    lock_path, other = acquire_lock(LOCK_PATH)
    if not lock_path:
        summary.update(stage="locked",
                       message=f"another integrate holds {LOCK_PATH} (pid {other})")
        emit(summary)
        return 3
    summary["lock"] = lock_path

    try:
        rc, out, err = run(["git", "cat-file", "-e", sha + "^{commit}"], cwd=repo)
        if rc != 0:
            summary.update(stage="bad_sha", message=f"unknown commit {sha}")
            return emit_fail(summary)

        fetch_staging(repo, summary)
        base_sha, base_info = choose_staging_base(repo, summary)
        if not base_sha:
            summary.update(stage="staging_remote_diverged",
                           message=f"origin/staging and gitee/staging diverged; refusing to rewrite "
                                   f"either side: {base_info}")
            return emit_fail(summary)
        summary["staging_base"] = {"sha": base_sha, **base_info}

        if not ensure_stage_worktree(repo, stage_wt, base_sha, summary):
            return emit_fail(summary)

        pre_merge = rev(stage_wt, "HEAD")
        summary["staging_pre_merge"] = pre_merge
        merge_msg = f"staging: merge {sha[:9]} ({args.game})"
        rc, out, err = run(["git"] + git_cfg_identity(stage_wt) + ["merge", "--no-ff", "-m", merge_msg, sha],
                           cwd=stage_wt, timeout=180)
        if rc != 0:
            run(["git", "merge", "--abort"], cwd=stage_wt)
            run(["git", "reset", "--hard", pre_merge], cwd=stage_wt)
            summary.update(stage="merge_conflict",
                           message=f"merge {sha[:9]} into staging failed, staging untouched: "
                                   f"{(err or out).strip()[:400]}")
            return emit_fail(summary)
        staging_head = rev(stage_wt, "HEAD")
        summary["staging_head"] = staging_head
        summary["merge_commit"] = staging_head if staging_head != pre_merge else None
        if staging_head == pre_merge:
            summary.update(stage="already_merged", ok=True,
                           message=f"{sha[:9]} is already contained in staging; nothing to do")
            return 0

        state = load_state(args.state_dir, args.game)
        projected = int(state.get("clean_rounds", 0)) + 1
        will_promote = args.force_promote or projected >= threshold
        summary["projected_clean_rounds"] = projected
        summary["would_promote"] = will_promote

        if args.dry_run:
            summary.update(
                stage="dry_run", ok=True,
                message=("would push staging to gitee+github, trigger the staging mirror, "
                         f"canary {staging_url}, set clean_rounds={projected}"
                         + (f", then promote main -> {prod_url}" if will_promote else "")
                         + " (dry-run: nothing pushed, state untouched)"))
            return 0

        rc, out, err = push_gitee(stage_wt, "HEAD:refs/heads/staging")
        if rc != 0:
            summary.update(stage="push_staging_failed",
                           message=f"git push gitee staging failed: {(err or out).strip()[-400:]}")
            return emit_fail(summary)
        rc, out, err = push_github(stage_wt, "HEAD:refs/heads/staging")
        if rc != 0:
            # keep the two remotes in lockstep: undo the gitee staging push
            run(["git", "reset", "--hard", pre_merge], cwd=stage_wt)
            rc_g, out_g, err_g = push_gitee(stage_wt, "HEAD:refs/heads/staging", force=True)
            summary.update(stage="push_staging_failed",
                           message=f"GitHub staging push failed: {(err or out).strip()[-300:]}; "
                                   f"gitee rolled back to {pre_merge[:9]}="
                                   f"{'ok' if rc_g == 0 else (err_g or out_g).strip()[-200:]}")
            return emit_fail(summary)

        rc, out, err = trigger_mirror(args.ssh_host, STAGING_SERVICE)
        summary["staging_mirror"] = "triggered" if rc == 0 else f"ssh rc={rc}: {(err or out).strip()[:300]}"
        time.sleep(args.staging_wait)

        stage_canary = canary(staging_url)
        summary.setdefault("canary", {})["staging"] = stage_canary
        if not stage_canary["ok"]:
            run(["git", "reset", "--hard", pre_merge], cwd=stage_wt)
            rc_g, out_g, err_g = push_gitee(stage_wt, "HEAD:refs/heads/staging", force=True)
            rc_h, out_h, err_h = push_github(stage_wt, "HEAD:refs/heads/staging", force=True)
            summary.update(stage="staging_canary_failed",
                           message=f"{'; '.join(stage_canary['problems'][:4])}; rolled staging back to "
                                   f"{pre_merge[:9]}; force-push gitee={'ok' if rc_g == 0 else (err_g or out_g).strip()[-200:]}, "
                                   f"github={'ok' if rc_h == 0 else (err_h or out_h).strip()[-200:]}")
            return emit_fail(summary)

        state["clean_rounds"] = projected
        state["last_sha"] = sha
        state["staging_head"] = staging_head
        state.setdefault("history", []).append(
            {"at": now(), "sha": sha, "staging_head": staging_head, "canary": "ok"})
        state["history"] = state["history"][-50:]

        if will_promote:
            summary["stage"] = "promote"
            if not promote(root, staging_head, sha[:9], args.game, prod_url,
                           args.ssh_host, args.prod_wait, summary):
                state["clean_rounds"] = projected  # staging is clean; main untouched
                state["last_promote_failure"] = {
                    "at": now(), "sha": sha, "staging_head": staging_head,
                    "stage": summary.get("stage"), "message": summary.get("message")}
                save_state(args.state_dir, args.game, state)
                summary["clean_rounds"] = projected
                return emit_fail(summary)
            state["clean_rounds"] = 0
            state.setdefault("promotions", []).append(
                {"at": now(), "sha": sha, "staging_head": staging_head,
                 "main_head": summary.get("main_head")})
            state["promotions"] = state["promotions"][-20:]
            state["last_promotion"] = state["promotions"][-1]
        else:
            summary["stage"] = "staged"

        save_state(args.state_dir, args.game, state)
        summary["clean_rounds"] = state["clean_rounds"]
        summary.update(ok=True,
                       message=("promoted to production" if summary["promoted"]
                                else f"staging clean, {state['clean_rounds']}/{threshold} rounds"))
        return 0
    except Exception as e:
        summary.update(stage="error", message=f"{type(e).__name__}: {str(e)[:400]}")
        return emit_fail(summary)
    finally:
        release_lock(lock_path)
        summary["finished_at"] = now()
        try:
            if summary.get("clean_rounds") is None:
                summary["clean_rounds"] = load_state(args.state_dir, args.game).get("clean_rounds")
        except Exception:
            pass
        emit(summary)


def emit_fail(summary: dict) -> int:
    # the single JSON line is emitted by main()'s finally block, after clean_rounds
    # has been refreshed from the state file
    summary["ok"] = False
    return 1


if __name__ == "__main__":
    sys.exit(main())
