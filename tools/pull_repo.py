#!/usr/bin/env python3
"""pull_repo.py — unified read-only sync view for the Overload repo.

Fetches gitee (SSH) and origin (GitHub), then prints the short SHA of
main / staging / lane/a / lane/b on all three ends (local, gitee, github) and
whether they agree.  `--update` fast-forwards the *current* branch to its
counterpart on one remote; it never pushes, never merges non-ff, and refuses
to guess when the two remotes disagree.

CLI:
    python tools/pull_repo.py
    python tools/pull_repo.py --update              # auto-pick the remote
    python tools/pull_repo.py --update --from gitee

Exit codes: 0 ok, 1 update/refusal, 2 usage.
"""
from __future__ import annotations

import argparse
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

BRANCHES = ["main", "staging", "lane/a", "lane/b"]
REMOTES = ["gitee", "origin"]  # origin == GitHub


def _reconfigure_stdio() -> None:
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def run(cmd, cwd=None, timeout=300):
    try:
        cp = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True,
                            encoding="utf-8", errors="replace", timeout=timeout,
                            stdin=subprocess.DEVNULL)
        return cp.returncode, cp.stdout, cp.stderr
    except FileNotFoundError as e:
        return 127, "", str(e)
    except subprocess.TimeoutExpired:
        return 124, "", "timeout"


def repo_root() -> str:
    rc, out, _ = run(["git", "rev-parse", "--show-toplevel"], cwd=os.getcwd())
    if rc != 0:
        raise SystemExit("not inside a git worktree")
    return out.strip()


def ls_remote_heads(repo: str, remote: str) -> dict:
    """{branch: sha} straight from the remote; falls back to tracking refs."""
    rc, out, err = run(["git", "ls-remote", "--heads", remote], cwd=repo, timeout=180)
    heads = {}
    if rc == 0:
        for line in out.splitlines():
            parts = line.split()
            if len(parts) == 2 and parts[1].startswith("refs/heads/"):
                heads[parts[1][len("refs/heads/"):]] = parts[0]
        return heads
    for b in BRANCHES:
        rc2, sha, _ = run(["git", "rev-parse", "--verify", f"refs/remotes/{remote}/{b}"], cwd=repo)
        if rc2 == 0:
            heads[b] = sha.strip()
    return heads


def local_heads(repo: str) -> dict:
    heads = {}
    for b in BRANCHES:
        rc, out, _ = run(["git", "rev-parse", "--verify", f"refs/heads/{b}"], cwd=repo)
        if rc == 0:
            heads[b] = out.strip()
    return heads


def short(sha) -> str:
    return sha[:9] if sha else "-"


def main() -> int:
    _reconfigure_stdio()
    ap = argparse.ArgumentParser(description="Fetch and compare local/gitee/github branch heads.")
    ap.add_argument("--update", action="store_true", help="fast-forward the current branch to a remote")
    ap.add_argument("--from", dest="source", choices=["auto"] + REMOTES, default="auto",
                    help="which remote to fast-forward from (default: auto, refuses on divergence)")
    args = ap.parse_args()

    repo = repo_root()
    fetch_state = {}
    for remote in ("gitee", "origin"):
        rc, out, err = run(["git", "fetch", remote], cwd=repo, timeout=300)
        if rc == 0:
            fetch_state[remote] = "ok"
        else:
            lines = (err or out).strip().splitlines()
            fetch_state[remote] = (lines[-1][:200] if lines else "failed")
        if rc != 0:
            print(f"[warn] git fetch {remote} failed: {fetch_state[remote]}", file=sys.stderr)

    local = local_heads(repo)
    remote_heads = {r: ls_remote_heads(repo, r) for r in REMOTES}

    print(f"repo: {repo}")
    print(f"fetch: " + ", ".join(f"{r}={fetch_state[r]}" for r in REMOTES))
    print()
    header = f"{'branch':10} {'local':11} {'gitee':11} {'github':11} consistent"
    print(header)
    print("-" * len(header))
    mismatched = []
    for b in BRANCHES:
        vals = {"local": local.get(b), "gitee": remote_heads["gitee"].get(b),
                "github": remote_heads["origin"].get(b)}
        known = [v for v in vals.values() if v]
        same = len(set(known)) <= 1 and bool(known)
        if not same:
            mismatched.append(b)
        print(f"{b:10} {short(vals['local']):11} {short(vals['gitee']):11} "
              f"{short(vals['github']):11} {'yes' if same else 'NO'}")
    print()
    print("consistent: " + ("yes" if not mismatched else "NO -> " + ", ".join(mismatched)))

    if not args.update:
        return 0

    rc, out, _ = run(["git", "symbolic-ref", "--short", "HEAD"], cwd=repo)
    branch = out.strip()
    if rc != 0 or not branch:
        print("[error] detached HEAD; checkout a branch before --update", file=sys.stderr)
        return 1
    if branch not in BRANCHES:
        print(f"[error] branch {branch} is not one of {BRANCHES}; refusing to guess", file=sys.stderr)
        return 1

    candidates = {}
    for r in REMOTES:
        sha = remote_heads[r].get(branch)
        if sha:
            candidates[r] = sha
    if not candidates:
        print(f"[error] no remote has branch {branch}", file=sys.stderr)
        return 1
    if args.source != "auto":
        if args.source not in candidates:
            print(f"[error] {args.source} has no branch {branch}", file=sys.stderr)
            return 1
        source = args.source
    elif len(set(candidates.values())) == 1:
        source = "origin" if "origin" in candidates else next(iter(candidates))
    else:
        detail = ", ".join(f"{r}={short(s)}" for r, s in candidates.items())
        print(f"[error] remotes disagree for {branch} ({detail}); pass --from gitee|origin",
              file=sys.stderr)
        return 1

    target = candidates[source]
    rc, out, _ = run(["git", "rev-parse", "HEAD"], cwd=repo)
    head = out.strip()
    if head == target:
        print(f"\n{branch}: already at {short(target)} ({source})")
        return 0

    # make sure the commit exists locally (origin fetch is main-only by refspec)
    rc, _, _ = run(["git", "cat-file", "-e", target + "^{commit}"], cwd=repo)
    if rc != 0:
        print(f"\nfetching {source}/{branch} ...")
        run(["git", "fetch", source, f"+refs/heads/{branch}:refs/remotes/{source}/{branch}"],
            cwd=repo, timeout=300)

    rc, _, _ = run(["git", "merge-base", "--is-ancestor", "HEAD", target], cwd=repo)
    if rc != 0:
        print(f"[error] {branch} cannot fast-forward to {source}/{branch} {short(target)}; "
              f"resolve manually (no merge/reset performed)", file=sys.stderr)
        return 1

    rc, out, err = run(["git", "merge", "--ff-only", target], cwd=repo, timeout=120)
    if rc != 0:
        print(f"[error] ff merge failed: {(err or out).strip()[:300]}", file=sys.stderr)
        return 1
    print(f"\n{branch}: fast-forwarded to {short(target)} ({source})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
