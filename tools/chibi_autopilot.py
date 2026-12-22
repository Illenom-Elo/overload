#!/usr/bin/env python3
"""Chibi auto-studio package autopilot.

Scans inbox dirs for the newest overload_chibi_*.zip, overlays it onto the repo,
re-applies known local fixes, runs the L4 QA suite, then commits and (optionally)
deploys main/staging to both remotes and verifies production.

Run: python -X utf8 tools/chibi_autopilot.py [--once] [--dry-run] [--no-deploy] [--zip PATH]
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import traceback
import zipfile
from datetime import datetime
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
HOME = Path(os.path.expanduser("~"))
AUTODIR = HOME / ".dsh" / "overload-autopilot"
CONFIG_PATH = AUTODIR / "config.json"
STATE_PATH = AUTODIR / "state.json"
LOG_PATH = AUTODIR / "autopilot.log"
LOCK_PATH = AUTODIR / "autopilot.lock"
QA_SUMMARY = REPO / "qa_artifacts" / "summary.json"
GITHUB_PUSH_PS1 = HOME / ".dsh" / "gemini-handoff" / "push_github_secure.ps1"

DEFAULT_CONFIG = {
    "inbox_dirs": [str(HOME / "Downloads"), str(AUTODIR / "inbox")],
    "patterns": ["overload_chibi_*.zip"],
    "fetch_from_gemini": True,
    "gemini_cdp_port": 9224,
    "gemini_url_match": "gemini.google.com/app/",
    "deploy": True,
    "qa_channel": "msedge",
    "ssh_host": "aliyun-lighthouse",
    "mirror_services": ["site-mirror-overload.service", "site-mirror-overload-staging.service"],
    "prod_base": "https://dshwake.ltd/overload",
    "staging_base": "https://dshwake.ltd/overload-staging",
    "git_remote_gitee": "gitee",
    "git_remote_github": "origin",
}

ALLOWED_PREFIXES = ("chibi-dungeon/", "assets/dd_heroes/rig_parts/", "tools/chibi_ci_playwright.py")
LOG_MAX_BYTES = 4 * 1024 * 1024
TEXT_SUFFIXES = {".html", ".js", ".css", ".json", ".md", ".txt", ".py", ".svg"}


def read_text_lf(path: Path) -> str:
    with open(path, "r", encoding="utf-8", newline="") as f:
        return f.read().replace("\r\n", "\n")


def write_text_lf(path: Path, text: str) -> None:
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(text.replace("\r\n", "\n"))


def normalize_lf(path: Path) -> None:
    if path.suffix.lower() in TEXT_SUFFIXES:
        text = read_text_lf(path)
        write_text_lf(path, text)


def now() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def log(msg: str) -> None:
    line = f"[{now()}] {msg}"
    print(line, flush=True)
    try:
        AUTODIR.mkdir(parents=True, exist_ok=True)
        if LOG_PATH.exists() and LOG_PATH.stat().st_size > LOG_MAX_BYTES:
            LOG_PATH.replace(LOG_PATH.with_suffix(".log.1"))
        with open(LOG_PATH, "a", encoding="utf-8") as f:
            f.write(line + "\n")
    except Exception:
        pass


def run(cmd, cwd=None, timeout=600, env=None):
    return subprocess.run(
        cmd, cwd=str(cwd or REPO), capture_output=True, text=True,
        timeout=timeout, env=env,
        stdin=subprocess.DEVNULL,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )


def load_config() -> dict:
    AUTODIR.mkdir(parents=True, exist_ok=True)
    if not CONFIG_PATH.exists():
        CONFIG_PATH.write_text(json.dumps(DEFAULT_CONFIG, ensure_ascii=False, indent=2), encoding="utf-8")
        log(f"config created: {CONFIG_PATH}")
        return dict(DEFAULT_CONFIG)
    cfg = dict(DEFAULT_CONFIG)
    try:
        cfg.update(json.loads(CONFIG_PATH.read_text(encoding="utf-8")))
    except Exception as exc:
        log(f"config unreadable ({exc}); using defaults")
    inbox = cfg.get("inbox_dirs") or []
    inbox_dir = str(AUTODIR / "inbox")
    if inbox_dir not in inbox:
        inbox.append(inbox_dir)
        cfg["inbox_dirs"] = inbox
    return cfg


def load_state() -> dict:
    if STATE_PATH.exists():
        try:
            return json.loads(STATE_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"processed": {}, "baseline_done": False, "last_run": None}


def save_state(state: dict) -> None:
    AUTODIR.mkdir(parents=True, exist_ok=True)
    tmp = STATE_PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(STATE_PATH)


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def pid_alive(pid: int) -> bool:
    if pid <= 0:
        return False
    if os.name == "nt":
        import ctypes
        handle = ctypes.windll.kernel32.OpenProcess(0x00100000, False, pid)
        if handle:
            ctypes.windll.kernel32.CloseHandle(handle)
            return True
        return False
    try:
        os.kill(pid, 0)
        return True
    except Exception:
        return False


def acquire_lock() -> bool:
    AUTODIR.mkdir(parents=True, exist_ok=True)
    if LOCK_PATH.exists():
        holder = 0
        try:
            holder = int(LOCK_PATH.read_text(encoding="utf-8").split()[0])
        except Exception:
            pass
        age = time.time() - LOCK_PATH.stat().st_mtime
        if holder and pid_alive(holder):
            log(f"another run holds lock (pid {holder}, {int(age)}s old); skip")
            return False
        if not holder and age < 90 * 60:
            log(f"lock unreadable and fresh ({int(age)}s); skip")
            return False
        log(f"removing stale lock (pid {holder}, {int(age)}s old)")
        LOCK_PATH.unlink(missing_ok=True)
    LOCK_PATH.write_text(f"{os.getpid()} {now()}", encoding="utf-8")
    return True


def release_lock() -> None:
    LOCK_PATH.unlink(missing_ok=True)


def candidates(cfg: dict) -> list[Path]:
    found = []
    for d in cfg["inbox_dirs"]:
        base = Path(os.path.expandvars(d)).expanduser()
        if not base.is_dir():
            continue
        for pat in cfg["patterns"]:
            found.extend(base.glob(pat))
    found = [p for p in found if p.is_file()]
    found.sort(key=lambda p: p.stat().st_mtime, reverse=True)
    return found


def already_have(fname: str, cfg: dict) -> bool:
    for d in cfg["inbox_dirs"]:
        p = Path(os.path.expandvars(d)).expanduser() / fname
        if p.is_file():
            return True
    return False


def fetch_latest_from_gemini(cfg: dict, state: dict) -> str | None:
    if not cfg.get("fetch_from_gemini"):
        return None
    try:
        from playwright.sync_api import sync_playwright
        port = int(cfg.get("gemini_cdp_port") or 9224)
        inbox = AUTODIR / "inbox"
        inbox.mkdir(parents=True, exist_ok=True)
        with sync_playwright() as p:
            b = p.chromium.connect_over_cdp(f"http://127.0.0.1:{port}", timeout=10000)
            pages = [x for c in b.contexts for x in c.pages
                     if cfg.get("gemini_url_match", "gemini.google.com/app/") in x.url]
            if not pages:
                log(f"gemini fetch: no page on port {port}")
                b.close()
                return None
            pg = pages[-1]
            labels = pg.evaluate("""() => [...document.querySelectorAll("button[aria-label]")]
                .map(b => b.getAttribute('aria-label') || '')
                .filter(s => /下载|Download/i.test(s) && /overload_chibi/i.test(s))""")
            if not labels:
                log("gemini fetch: no chibi download button on page")
                b.close()
                return None
            label = labels[-1]
            m = re.search(r"[“\"]([^”\"]+)[”\"]", label)
            name = (m.group(1) if m else label).strip()
            if not name.lower().endswith(".zip"):
                name += ".zip"
            if name in set(cfg.get("ignore_names") or []):
                log(f"gemini fetch: {name} is in ignore_names; skip")
                b.close()
                return None
            if already_have(name, cfg):
                log(f"gemini fetch: already have {name}")
                b.close()
                return None
            log(f"gemini fetch: newest artifact = {name}")
            cdp = pg.context.new_cdp_session(pg)
            cdp.send("Browser.setDownloadBehavior",
                     {"behavior": "allow", "downloadPath": str(inbox), "eventsEnabled": True})
            btns = pg.locator("button[aria-label]")
            idxs = [i for i in range(btns.count())
                    if "overload_chibi" in (btns.nth(i).get_attribute("aria-label") or "")]
            if not idxs:
                b.close()
                return None
            btns.nth(idxs[-1]).click(timeout=8000)
            target = inbox / name
            deadline = time.time() + 120
            last_size = -1
            stable = 0
            while time.time() < deadline:
                time.sleep(1)
                parts = list(inbox.glob("*.crdownload"))
                if target.exists():
                    size = target.stat().st_size
                    if size > 0 and size == last_size:
                        stable += 1
                        if stable >= 2:
                            break
                    else:
                        stable = 0
                    last_size = size
                elif not parts:
                    continue
            b.close()
            if target.exists() and target.stat().st_size > 0:
                state.setdefault("gemini_downloaded", []).append(
                    {"name": name, "ts": now(), "size": target.stat().st_size})
                save_state(state)
                log(f"gemini fetch: downloaded {name} ({target.stat().st_size} bytes)")
                return name
            log("gemini fetch: download did not land in time")
            return None
    except Exception as exc:
        log(f"gemini fetch skipped: {exc}")
        return None


def pick_new(cfg: dict, state: dict, force_zip: str | None):
    cands = candidates(cfg)
    if force_zip:
        p = Path(force_zip)
        if not p.is_file():
            raise RuntimeError(f"zip not found: {p}")
        cands = [p]
    ignore = set(cfg.get("ignore_names") or [])
    for p in cands:
        if p.name in ignore:
            continue
        sha = sha256_file(p)
        if not force_zip and sha in state["processed"]:
            continue
        return p, sha
    return None, None


def safe_extract(zpath: Path, dest: Path) -> list[Path]:
    files = []
    with zipfile.ZipFile(zpath) as z:
        for info in z.infolist():
            name = info.filename.replace("\\", "/")
            if name.endswith("/"):
                continue
            if name.startswith("/") or ".." in Path(name).parts:
                raise RuntimeError(f"unsafe zip path: {name}")
            if not any(name == p or name.startswith(p) for p in ALLOWED_PREFIXES):
                log(f"ignore out-of-scope zip entry: {name}")
                continue
            target = dest / name
            target.parent.mkdir(parents=True, exist_ok=True)
            with z.open(info) as src, open(target, "wb") as dst:
                shutil.copyfileobj(src, dst)
            files.append(target)
    return files


def snapshot(paths: list[Path]) -> dict[str, str | None]:
    snap = {}
    for p in paths:
        snap[str(p)] = sha256_file(p) if p.exists() else None
    return snap


def apply_local_fixes() -> list[str]:
    fixes = []
    idx = REPO / "chibi-dungeon" / "index.html"
    html = read_text_lf(idx)
    orig = html

    bad = "const _pup = !isEnemy && el.querySelector('.chibi4k-puppet')"
    if bad in html:
        html = html.replace(bad, "const _pup = el.querySelector('.chibi4k-puppet')")
        fixes.append("spawnCallout isEnemy ReferenceError")

    if "ddBuyLock" not in html:
        pat = re.compile(
            r"(showBanner\(`⚠️ \$\{msg\}`, true\);\n\s*)\}(\n\s*\}, true\);)"
        )
        html2, n = pat.subn(
            r"\1} else { const _t = Date.now(); if (Number(btn.dataset.ddBuyLock || 0) > _t) { e.preventDefault(); e.stopPropagation(); return; } btn.dataset.ddBuyLock = String(_t + 260); }\2",
            html,
            count=1,
        )
        if n:
            html = html2
            fixes.append("purchase double-click lock")

    if "DDEvents.emit('combat:heal'" not in html:
        anchor = "const _pup = el.querySelector('.chibi4k-puppet');"
        if anchor in html:
            emit = "\n    if (window.DDEvents) { if (cls === 'heal') DDEvents.emit('combat:heal', {}); else if (cls === 'stress') DDEvents.emit('combat:stress', {}); }"
            pos = html.find(anchor)
            line_end = html.find("\n", pos)
            html = html[:line_end] + emit + html[line_end:]
            fixes.append("heal/stress DDEvents emit")

    ret = REPO / "chibi-dungeon" / "dd_rpg" / "dd_retention_mechanics.js"
    if ret.exists() and "ddBountyLock" in ret.read_text(encoding="utf-8"):
        if "dd_retention_mechanics.js?v=20261209_w16r1" in html:
            html = html.replace("dd_retention_mechanics.js?v=20261209_w16r1",
                                "dd_retention_mechanics.js?v=20261210_p0mt1")
            fixes.append("retention version bump")

    san = REPO / "chibi-dungeon" / "dd_rpg" / "dd_sanctuary_ux.js"
    if san.exists() and "data-dd-preset-lock" in san.read_text(encoding="utf-8"):
        if "dd_sanctuary_ux.js?v=20261209_w15r1" in html:
            html = html.replace("dd_sanctuary_ux.js?v=20261209_w15r1",
                                "dd_sanctuary_ux.js?v=20261210_p0mt1")
            fixes.append("sanctuary version bump")

    if html != orig:
        write_text_lf(idx, html)
    return fixes


def check_budget() -> None:
    games = json.loads((REPO / "games.json").read_text(encoding="utf-8"))
    budget = games["games"]["chibi-dungeon"]["budget"]["entryLines"]
    lines = (REPO / "chibi-dungeon" / "index.html").read_text(encoding="utf-8").count("\n") + 1
    if lines > budget:
        raise RuntimeError(f"entryLines {lines} > budget {budget}")
    log(f"budget ok: entry {lines}/{budget}")


def run_qa(cfg: dict) -> dict:
    env = dict(os.environ)
    env["CHIBI_QA_CHANNEL"] = cfg.get("qa_channel") or ""
    log("running L4 QA...")
    proc = run([sys.executable, "-X", "utf8", "tools/chibi_ci_playwright.py"], timeout=1800, env=env)
    if not QA_SUMMARY.exists():
        raise RuntimeError(f"QA produced no summary (rc={proc.returncode}) {proc.stderr[-300:]}")
    summary = json.loads(QA_SUMMARY.read_text(encoding="utf-8"))
    if not summary.get("passed"):
        failed = [r["case"] for r in summary.get("failed_cases", [])]
        flaky = all(c.startswith("e2e_first_3min") for c in failed) and all(
            not r.get("page_errors") and not r.get("console_errors") and not r.get("http_errors")
            for r in summary.get("failed_cases", [])
        )
        if flaky:
            log(f"QA only e2e flow flake ({failed}); retrying once")
            proc = run([sys.executable, "-X", "utf8", "tools/chibi_ci_playwright.py"], timeout=1800, env=env)
            summary = json.loads(QA_SUMMARY.read_text(encoding="utf-8"))
            if not summary.get("passed"):
                failed = [r["case"] for r in summary.get("failed_cases", [])]
                raise RuntimeError(f"QA failed: {failed}")
        else:
            raise RuntimeError(f"QA failed: {failed}")
    log(f"QA passed: {summary['total_cases']}/{summary['total_cases']}")
    return summary


def changed_vs_head() -> list[str]:
    res = run(["git", "status", "--porcelain"])
    paths = []
    for line in res.stdout.splitlines():
        st = line[:2]
        p = line[3:].strip()
        if st.strip() in ("M", "A", "??"):
            paths.append(p)
    return paths


def commit_and_push(cfg: dict, zpath: Path, sha: str, deploy: bool) -> dict:
    head = run(["git", "rev-parse", "--short", "HEAD"]).stdout.strip()
    status = run(["git", "status", "--porcelain"]).stdout.strip()
    if not status:
        log("no changes after overlay; nothing to commit")
        return {"commit": head, "deploy": "noop"}

    paths = changed_vs_head()
    if not paths:
        return {"commit": head, "deploy": "noop"}
    run(["git", "add", "--"] + paths)
    msg = f"chore(chibi): auto-import {zpath.name} ({sha[:8]})"
    cmp = run(["git", "-c", "user.name=chibi-autopilot", "-c", "user.email=autopilot@local",
               "commit", "-m", msg])
    if cmp.returncode != 0:
        raise RuntimeError(f"git commit failed: {cmp.stderr[-400:]}")
    new_sha = run(["git", "rev-parse", "--short", "HEAD"]).stdout.strip()
    log(f"committed {new_sha}: {msg}")

    result = {"commit": new_sha, "deploy": "committed"}
    if not deploy:
        return result

    gitee = cfg["git_remote_gitee"]
    p1 = run(["git", "push", gitee, "main"])
    if p1.returncode != 0:
        raise RuntimeError(f"push {gitee} main failed: {p1.stderr[-400:]}")
    p2 = run(["git", "push", gitee, "main:staging"])
    if p2.returncode != 0:
        raise RuntimeError(f"push {gitee} staging failed: {p2.stderr[-400:]}")
    log(f"pushed {gitee} main + main:staging")

    if GITHUB_PUSH_PS1.exists():
        ps = run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
                  str(GITHUB_PUSH_PS1), "-Repo", str(REPO), "-RefSpec", "main:main"], timeout=900)
        if ps.returncode != 0:
            raise RuntimeError(f"github push failed: {(ps.stderr or ps.stdout)[-400:]}")
        log("pushed github main")
    else:
        log("WARN: github push script missing; skipped")

    host = cfg["ssh_host"]
    services = " ".join(cfg["mirror_services"])
    ssh = run(["ssh", host, f"sudo systemctl restart {services}"], timeout=300)
    if ssh.returncode != 0:
        raise RuntimeError(f"mirror restart failed: {(ssh.stderr or ssh.stdout)[-300:]}")
    log("mirror services restarted")
    time.sleep(8)

    result["deploy"] = "deployed"
    return result


def verify_online(cfg: dict) -> None:
    idx = REPO / "chibi-dungeon" / "index.html"
    local_md5 = hashlib.md5(idx.read_bytes()).hexdigest()
    for base in (cfg["prod_base"], cfg["staging_base"]):
        url = base.rstrip("/") + "/chibi-dungeon/index.html"
        try:
            import urllib.request
            with urllib.request.urlopen(url, timeout=30) as r:
                remote = hashlib.md5(r.read()).hexdigest()
        except Exception as exc:
            raise RuntimeError(f"fetch {url} failed: {exc}")
        if remote != local_md5:
            raise RuntimeError(f"md5 mismatch on {url}: {remote} != {local_md5}")
        log(f"online md5 ok: {url}")

    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(channel=(cfg.get("qa_channel") or None), headless=True)
        try:
            for base in (cfg["prod_base"], cfg["staging_base"]):
                url = base.rstrip("/") + "/chibi-dungeon/index.html"
                ctx = b.new_context(viewport={"width": 1440, "height": 900})
                pg = ctx.new_page()
                errs, bad = [], []
                pg.on("pageerror", lambda e: errs.append(str(e)))
                pg.on("response", lambda r: bad.append(r.status)
                      if r.status >= 400 and "/api/" not in r.url else None)
                pg.goto(url, wait_until="networkidle", timeout=45000)
                pg.wait_for_timeout(2500)
                info = pg.evaluate(
                    "() => ({canvas: document.querySelectorAll('canvas').length,"
                    " ev: !!window.DDEvents, rig: !!(window.DDRigEngine && "
                    "Object.keys(window.DDRigEngine.HERO_RIG_MAP || {}).length)})"
                )
                ctx.close()
                if errs or bad or info["canvas"] < 1 or not info["rig"]:
                    raise RuntimeError(f"canary failed {url}: errs={errs[:3]} bad={bad[:3]} info={info}")
                log(f"canary ok: {url} canvas={info['canvas']}")
        finally:
            b.close()


def rollback(changed: list[str], new_files: list[str]) -> None:
    if changed:
        run(["git", "checkout", "--"] + changed)
    for p in new_files:
        try:
            (REPO / p).unlink(missing_ok=True)
        except Exception:
            pass
    log(f"rolled back {len(changed)} files, removed {len(new_files)} new files")


def sync_remote(cfg: dict) -> None:
    gitee = cfg["git_remote_gitee"]
    for ref in ("main",):
        run(["git", "fetch", gitee, ref], timeout=180)
        run(["git", "fetch", cfg["git_remote_github"], ref], timeout=180)
    remote_ref = f"{gitee}/main"
    local = run(["git", "rev-parse", "HEAD"]).stdout.strip()
    target = run(["git", "rev-parse", remote_ref]).stdout.strip()
    if not target or not local or target == local:
        return
    if run(["git", "merge-base", "--is-ancestor", target, local]).returncode == 0:
        log(f"local main is ahead of {remote_ref}; continuing")
        return
    if run(["git", "merge-base", "--is-ancestor", local, target]).returncode == 0:
        ff = run(["git", "merge", "--ff-only", target])
        if ff.returncode != 0:
            raise RuntimeError(f"fast-forward to {remote_ref} failed: {ff.stderr[-300:]}")
        log(f"fast-forwarded main to {target[:8]}")
        return
    raise RuntimeError(
        f"local main diverged from {remote_ref} ({local[:8]} vs {target[:8]}); reconcile manually"
    )


def process(zpath: Path, sha: str, cfg: dict, state: dict, dry_run: bool, deploy: bool) -> dict:
    log(f"processing {zpath.name} sha={sha[:12]} size={zpath.stat().st_size}")
    if run(["git", "status", "--porcelain"]).stdout.strip():
        raise RuntimeError("repo working tree is dirty; refusing to import")
    sync_remote(cfg)

    with tempfile.TemporaryDirectory(prefix="chibi_autopilot_") as td:
        tmp = Path(td)
        files = safe_extract(zpath, tmp)
        entries = [str(f.relative_to(tmp)).replace("\\", "/") for f in files]
        if "chibi-dungeon/index.html" not in entries:
            raise RuntimeError("zip has no chibi-dungeon/index.html")
        if dry_run:
            log(f"dry-run: would overlay {len(entries)} files")
            return {"dry_run": True, "files": entries}

        rel = [Path(e) for e in entries]
        snapshot(rel)
        new_files = [str(e) for e in rel if not (REPO / e).exists()]
        for e in entries:
            dst = REPO / e
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(tmp / e, dst)
            normalize_lf(dst)
        log(f"overlaid {len(entries)} files ({len(new_files)} new)")

        try:
            fixes = apply_local_fixes()
            if fixes:
                log("local fixes: " + ", ".join(fixes))
            check_budget()
            summary = run_qa(cfg)
        except Exception:
            rollback(changed_vs_head(), new_files)
            raise

        result = commit_and_push(cfg, zpath, sha, deploy)
        result["qa_cases"] = summary["total_cases"]
        if deploy and result.get("deploy") == "deployed":
            verify_online(cfg)
        return result


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--once", action="store_true", help="single pass (default)")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--no-deploy", action="store_true")
    ap.add_argument("--zip", default=None)
    args = ap.parse_args()

    cfg = load_config()
    state = load_state()

    cands = candidates(cfg)
    if not state.get("baseline_done"):
        for p in cands:
            state["processed"][sha256_file(p)] = {
                "name": p.name, "result": "baseline", "ts": now(),
            }
        state["baseline_done"] = True
        save_state(state)
        log(f"baseline initialized with {len(cands)} existing package(s); no import on first run")
        return 0

    if not acquire_lock():
        return 0
    started = time.time()
    try:
        if not args.zip and not args.dry_run:
            fetch_latest_from_gemini(cfg, state)
        zpath, sha = pick_new(cfg, state, args.zip)
        if not zpath:
            log("no new package found")
            state["last_run"] = {"ts": now(), "result": "idle", "seconds": 0}
            save_state(state)
            return 0

        try:
            result = process(zpath, sha, cfg, state, args.dry_run, not args.no_deploy)
            entry = {"name": zpath.name, "result": "ok", "ts": now(), **result}
        except Exception as exc:
            log("FAILED: " + str(exc))
            entry = {"name": zpath.name, "result": "failed", "error": str(exc)[:800], "ts": now()}
            log(traceback.format_exc()[-1500:])
        if not args.dry_run:
            state["processed"][sha] = entry
        state["last_run"] = {"ts": now(), "result": entry["result"],
                             "seconds": round(time.time() - started, 1),
                             "package": zpath.name}
        save_state(state)
        return 0 if entry["result"] == "ok" else 1
    finally:
        release_lock()


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(130)
