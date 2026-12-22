#!/usr/bin/env python3
"""Overload Unified Dual-Game Autopilot (Chibi-Dungeon + Survivor).

Opportunistic PC-awake accelerator for the Cloud-First 24/7 Gemini workflow:
- Scans inbox dirs (and optionally fetches newest ZIP from Gemini CDP 9223/9224 when open)
  for `overload_chibi_*.zip` (chibi-dungeon) and `cumul_r*.zip` (survivor).
- Extracts and validates inside an isolated temporary `git worktree` (so a dirty local
  working tree NEVER blocks auto-import).
- Runs real local QA gates (Chibi: Node+Balance + L4 Playwright; Survivor: L1/L2 gate + L3 Playwright).
- Commits, pushes to Gitee (main + staging) & GitHub (via push_github_secure.ps1),
  restarts remote mirror services, and verifies online MD5 + Playwright canary.

Run: python -X utf8 tools/overload_autopilot.py [--once] [--dry-run] [--no-deploy] [--game auto|chibi|survivor] [--zip PATH]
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
GITHUB_PUSH_PS1 = HOME / ".dsh" / "gemini-handoff" / "push_github_secure.ps1"

DEFAULT_CONFIG = {
    "inbox_dirs": [str(HOME / "Downloads"), str(AUTODIR / "inbox")],
    "patterns": ["overload_chibi_*.zip"],
    "survivor_patterns": ["cumul_r*.zip"],
    "fetch_from_gemini": True,
    "gemini_cdp_port": 9224,
    "survivor_cdp_port": 9223,
    "gemini_url_match": "gemini.google.com/app/",
    "deploy": True,
    "qa_channel": "msedge",
    "ssh_host": "aliyun-lighthouse",
    "mirror_services": ["site-mirror-overload.service", "site-mirror-overload-staging.service"],
    "prod_base": "https://dshwake.ltd/overload",
    "staging_base": "https://dshwake.ltd/overload-staging",
    "git_remote_gitee": "gitee",
    "git_remote_github": "origin",
    "ignore_names": [],
}

GAME_SPECS = {
    "chibi": {
        "entry": "chibi-dungeon/index.html",
        "budget_key": "chibi-dungeon",
        "allowed_prefixes": (
            "chibi-dungeon/",
            "assets/dd_heroes/rig_parts/",
            "assets/dd_",
            "tools/chibi_",
            "tools/audit_",
        ),
        "cdp_pattern": r"overload_chibi",
        "url_suffix": "/chibi-dungeon/index.html",
    },
    "survivor": {
        "entry": "survivor/index.html",
        "budget_key": "survivor",
        "allowed_prefixes": (
            "survivor/",
            "assets/survivor_vfx/",
            "tools/survivor_",
            "MANIFEST.json",
        ),
        "cdp_pattern": r"cumul_r\d+",
        "url_suffix": "/survivor/index.html",
    },
}

LOG_MAX_BYTES = 4 * 1024 * 1024
TEXT_SUFFIXES = {".html", ".js", ".css", ".json", ".md", ".txt", ".py", ".svg"}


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
        cmd,
        cwd=str(cwd or REPO),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout,
        env=env,
        stdin=subprocess.DEVNULL,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )


def normalize_lf(path: Path) -> None:
    if path.suffix.lower() in TEXT_SUFFIXES:
        with open(path, "r", encoding="utf-8", newline="") as f:
            text = f.read().replace("\r\n", "\n")
        with open(path, "w", encoding="utf-8", newline="") as f:
            f.write(text)


def load_config() -> dict:
    AUTODIR.mkdir(parents=True, exist_ok=True)
    cfg = dict(DEFAULT_CONFIG)
    if CONFIG_PATH.exists():
        try:
            cfg.update(json.loads(CONFIG_PATH.read_text(encoding="utf-8")))
        except Exception as exc:
            log(f"config unreadable ({exc}); using defaults")
    inbox = list(cfg.get("inbox_dirs") or [])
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
    return {"processed": {}, "baseline_done": True, "last_run": None}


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
        LOCK_PATH.unlink(missing_ok=True)
    LOCK_PATH.write_text(f"{os.getpid()} {now()}", encoding="utf-8")
    return True


def release_lock() -> None:
    LOCK_PATH.unlink(missing_ok=True)


def detect_game(zpath: Path, explicit: str = "auto") -> str:
    if explicit in ("chibi", "survivor"):
        return explicit
    name = zpath.name.lower()
    if name.startswith("overload_chibi"):
        return "chibi"
    if name.startswith("cumul_r") or "survivor" in name:
        return "survivor"
    with zipfile.ZipFile(zpath) as z:
        names = [i.filename.replace("\\", "/") for i in z.infolist()]
        if any(n.startswith("chibi-dungeon/") for n in names):
            return "chibi"
        if any(n.startswith("survivor/") for n in names):
            return "survivor"
    raise RuntimeError(f"cannot determine game for zip: {zpath.name}")


def already_have(fname: str, cfg: dict) -> bool:
    for d in cfg["inbox_dirs"]:
        if (Path(os.path.expandvars(d)).expanduser() / fname).is_file():
            return True
    return False


def fetch_latest_from_google_drive(port: int, game: str, cfg: dict, state: dict) -> str | None:
    """Pull newest sealed ZIP directly from logged-in Google Drive via Edge CDP."""
    if not cfg.get("fetch_from_gemini"):
        return None
    query = "cumul_r" if game == "survivor" else "overload_chibi_r"
    fname_re = re.compile(
        r"(cumul_r(\d+)_[0-9a-f]+\.zip)" if game == "survivor" else r"(overload_chibi_r(\d+)_[0-9a-f]+\.zip)",
        re.I,
    )
    try:
        from playwright.sync_api import sync_playwright
        inbox = AUTODIR / "inbox"
        inbox.mkdir(parents=True, exist_ok=True)
        with sync_playwright() as p:
            b = p.chromium.connect_over_cdp(f"http://127.0.0.1:{port}", timeout=8000)
            ctx = b.contexts[0]
            pg = ctx.new_page()
            try:
                pg.goto(f"https://drive.google.com/drive/search?q={query}", wait_until="domcontentloaded", timeout=30000)
                pg.wait_for_timeout(4500)
                rows = pg.evaluate("""() => [...document.querySelectorAll("[data-id]")].map(el => ({
                    id: el.getAttribute("data-id") || "",
                    text: (el.innerText || "").trim().replace(/\\s+/g, " ").slice(0, 160)
                }))""")
                best = None
                for row in rows:
                    m = fname_re.search(row.get("text") or "")
                    if not m or not row.get("id"):
                        continue
                    fname, rnum = m.group(1), int(m.group(2))
                    if best is None or rnum > best[0]:
                        best = (rnum, fname, row["id"])
                if not best:
                    return None
                rnum, fname, fid = best
                if fname in set(cfg.get("ignore_names") or []) or already_have(fname, cfg):
                    return None
                log(f"gdrive({port}/{game}) found newest ZIP: {fname} (id={fid})")
                cdp = ctx.new_cdp_session(pg)
                cdp.send(
                    "Browser.setDownloadBehavior",
                    {"behavior": "allow", "downloadPath": str(inbox), "eventsEnabled": True},
                )
                dl_url = f"https://drive.google.com/uc?export=download&id={fid}&confirm=t"
                try:
                    pg.goto(dl_url, wait_until="domcontentloaded", timeout=20000)
                except Exception:
                    pass
                # Click confirm button if Drive shows large-file virus scan warning
                pg.wait_for_timeout(1500)
                confirm_btn = pg.locator("#uc-download-link, button:has-text('Download anyway'), button:has-text('仍然下载')").first
                if confirm_btn.count() > 0 and confirm_btn.is_visible():
                    confirm_btn.click(timeout=5000)
                target = inbox / fname
                deadline = time.time() + 120
                last_size, stable = -1, 0
                while time.time() < deadline:
                    time.sleep(1)
                    if target.exists():
                        size = target.stat().st_size
                        if size > 0 and size == last_size:
                            stable += 1
                            if stable >= 2:
                                break
                        else:
                            stable = 0
                        last_size = size
                if target.exists() and target.stat().st_size > 0 and zipfile.is_zipfile(target):
                    state.setdefault("gemini_downloaded", []).append(
                        {"game": game, "source": "gdrive", "name": fname, "id": fid, "ts": now(), "size": target.stat().st_size}
                    )
                    save_state(state)
                    log(f"gdrive({port}/{game}) downloaded {fname} ({target.stat().st_size} bytes)")
                    return fname
                return None
            finally:
                pg.close()
                b.close()
    except Exception as exc:
        log(f"gdrive({port}/{game}) fetch skipped: {str(exc)[:180]}")
        return None


def fetch_latest_from_gemini_port(port: int, game: str, cfg: dict, state: dict) -> str | None:
    if not cfg.get("fetch_from_gemini"):
        return None
    pat_re = GAME_SPECS[game]["cdp_pattern"]
    try:
        from playwright.sync_api import sync_playwright
        inbox = AUTODIR / "inbox"
        inbox.mkdir(parents=True, exist_ok=True)
        with sync_playwright() as p:
            b = p.chromium.connect_over_cdp(f"http://127.0.0.1:{port}", timeout=5000)
            pages = [
                x for c in b.contexts for x in c.pages
                if cfg.get("gemini_url_match", "gemini.google.com/app/") in x.url
            ]
            if not pages:
                b.close()
                return None
            for pg in reversed(pages):
                labels = pg.evaluate(
                    """(pat) => {
                        const re = new RegExp(pat, 'i');
                        return [...document.querySelectorAll("button[aria-label]")]
                            .map(b => b.getAttribute('aria-label') || '')
                            .filter(s => /下载|Download/i.test(s) && re.test(s));
                    }""",
                    pat_re,
                )
                if not labels:
                    continue
                label = labels[-1]
                m = re.search(r"[“\"]([^”\"]+)[”\"]", label)
                name = (m.group(1) if m else label).strip()
                if not name.lower().endswith(".zip"):
                    name += ".zip"
                if name in set(cfg.get("ignore_names") or []) or already_have(name, cfg):
                    b.close()
                    return None
                log(f"gemini({port}/{game}) fetch: newest artifact = {name}")
                cdp = pg.context.new_cdp_session(pg)
                cdp.send(
                    "Browser.setDownloadBehavior",
                    {"behavior": "allow", "downloadPath": str(inbox), "eventsEnabled": True},
                )
                btns = pg.locator("button[aria-label]")
                idxs = [
                    i for i in range(btns.count())
                    if re.search(pat_re, btns.nth(i).get_attribute("aria-label") or "", re.I)
                ]
                if not idxs:
                    continue
                btns.nth(idxs[-1]).click(timeout=8000)
                target = inbox / name
                deadline = time.time() + 120
                last_size, stable = -1, 0
                while time.time() < deadline:
                    time.sleep(1)
                    if target.exists():
                        size = target.stat().st_size
                        if size > 0 and size == last_size:
                            stable += 1
                            if stable >= 2:
                                break
                        else:
                            stable = 0
                        last_size = size
                b.close()
                if target.exists() and target.stat().st_size > 0:
                    state.setdefault("gemini_downloaded", []).append(
                        {"game": game, "name": name, "ts": now(), "size": target.stat().st_size}
                    )
                    save_state(state)
                    log(f"gemini({port}/{game}) downloaded {name} ({target.stat().st_size} bytes)")
                    return name
                return None
            b.close()
            return None
    except Exception as exc:
        log(f"gemini({port}/{game}) fetch skipped: {str(exc)[:180]}")
        return None


def list_candidates(cfg: dict, game_filter: str) -> list[tuple[str, Path]]:
    found: list[tuple[str, Path]] = []
    specs = []
    if game_filter in ("auto", "chibi"):
        specs.append(("chibi", cfg.get("patterns") or ["overload_chibi_*.zip"]))
    if game_filter in ("auto", "survivor"):
        specs.append(("survivor", cfg.get("survivor_patterns") or ["cumul_r*.zip"]))
    for game, pats in specs:
        for d in cfg["inbox_dirs"]:
            base = Path(os.path.expandvars(d)).expanduser()
            if not base.is_dir():
                continue
            for pat in pats:
                for p in base.glob(pat):
                    if p.is_file():
                        found.append((game, p))
    found.sort(key=lambda item: item[1].stat().st_mtime, reverse=True)
    return found


def pick_new(cfg: dict, state: dict, game_filter: str, force_zip: str | None):
    if force_zip:
        p = Path(force_zip)
        if not p.is_file():
            raise RuntimeError(f"zip not found: {p}")
        return detect_game(p, game_filter), p, sha256_file(p)
    ignore = set(cfg.get("ignore_names") or [])
    for game, p in list_candidates(cfg, game_filter):
        if p.name in ignore:
            continue
        sha = sha256_file(p)
        if sha in state.get("processed", {}):
            continue
        return game, p, sha
    return None, None, None


def safe_extract(zpath: Path, dest: Path, game: str) -> list[str]:
    prefixes = GAME_SPECS[game]["allowed_prefixes"]
    entries = []
    with zipfile.ZipFile(zpath) as z:
        for info in z.infolist():
            name = info.filename.replace("\\", "/")
            if name.endswith("/"):
                continue
            if name.startswith("/") or ".." in Path(name).parts:
                raise RuntimeError(f"unsafe zip path: {name}")
            if not any(name == p or name.startswith(p) for p in prefixes):
                log(f"ignore out-of-scope zip entry ({game}): {name}")
                continue
            target = dest / name
            target.parent.mkdir(parents=True, exist_ok=True)
            with z.open(info) as src, open(target, "wb") as dst:
                shutil.copyfileobj(src, dst)
            normalize_lf(target)
            entries.append(name)
    return entries


def check_budget(wt: Path, game: str) -> None:
    games = json.loads((wt / "games.json").read_text(encoding="utf-8"))
    spec = GAME_SPECS[game]
    budget = games["games"][spec["budget_key"]]["budget"]["entryLines"]
    lines = (wt / spec["entry"]).read_text(encoding="utf-8").count("\n") + 1
    if lines > budget:
        raise RuntimeError(f"{game} entryLines {lines} > budget {budget}")
    log(f"{game} budget ok: {lines}/{budget}")


def run_qa_in_worktree(wt: Path, game: str, cfg: dict) -> dict:
    env = dict(os.environ)
    env["CHIBI_QA_CHANNEL"] = cfg.get("qa_channel") or ""
    if game == "chibi":
        log("running chibi_cloud_node_gates.py...")
        g1 = run([sys.executable, "-X", "utf8", "tools/chibi_cloud_node_gates.py"], cwd=wt, timeout=600, env=env)
        if g1.returncode != 0:
            raise RuntimeError(f"chibi_cloud_node_gates failed: {(g1.stdout + g1.stderr)[-600:]}")
        log("running chibi_ci_playwright.py...")
        g2 = run([sys.executable, "-X", "utf8", "tools/chibi_ci_playwright.py"], cwd=wt, timeout=1800, env=env)
        qa_summary = wt / "qa_artifacts" / "summary.json"
        if not qa_summary.exists():
            raise RuntimeError(f"chibi QA produced no summary (rc={g2.returncode}) {g2.stderr[-300:]}")
        summary = json.loads(qa_summary.read_text(encoding="utf-8"))
        if not summary.get("passed"):
            failed = [r["case"] for r in summary.get("failed_cases", [])]
            raise RuntimeError(f"chibi QA failed: {failed}")
        log(f"chibi QA passed: {summary.get('total_cases')} cases")
        return {"qa_cases": summary.get("total_cases", 0)}
    else:
        log("running survivor_gate.py...")
        g1 = run([sys.executable, "-X", "utf8", "tools/survivor_gate.py"], cwd=wt, timeout=600, env=env)
        if g1.returncode != 0:
            raise RuntimeError(f"survivor_gate failed: {(g1.stdout + g1.stderr)[-600:]}")
        log("running anti_slop_gate.py --game survivor...")
        gs = run([sys.executable, "-X", "utf8", "tools/anti_slop_gate.py", "--game", "survivor"], cwd=wt, timeout=120, env=env)
        if gs.returncode != 0:
            raise RuntimeError(f"anti_slop_gate survivor failed: {(gs.stdout + gs.stderr)[-600:]}")
        log("running survivor_ci_playwright.py --l3...")
        g2 = run([sys.executable, "-X", "utf8", "tools/survivor_ci_playwright.py", "--l3"], cwd=wt, timeout=1800, env=env)
        if g2.returncode != 0:
            raise RuntimeError(f"survivor L3 QA failed: {(g2.stdout + g2.stderr)[-600:]}")
        log("survivor L1/L2 + L3 QA passed")
        return {"qa_cases": "9/9+L3"}


def verify_online(wt: Path, game: str, cfg: dict) -> None:
    spec = GAME_SPECS[game]
    local_md5 = hashlib.md5((wt / spec["entry"]).read_bytes()).hexdigest()
    import urllib.request
    for base in (cfg["prod_base"], cfg["staging_base"]):
        url = base.rstrip("/") + spec["url_suffix"]
        with urllib.request.urlopen(url, timeout=30) as r:
            remote_md5 = hashlib.md5(r.read()).hexdigest()
        if remote_md5 != local_md5:
            raise RuntimeError(f"online md5 mismatch on {url}: {remote_md5} != {local_md5}")
        log(f"online md5 ok: {url}")

    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(channel=(cfg.get("qa_channel") or None), headless=True)
        try:
            for base in (cfg["prod_base"], cfg["staging_base"]):
                url = base.rstrip("/") + spec["url_suffix"]
                ctx = b.new_context(viewport={"width": 1440, "height": 900})
                pg = ctx.new_page()
                errs, bad = [], []
                pg.on("pageerror", lambda e: errs.append(str(e)))
                pg.on("response", lambda r: bad.append(r.status) if r.status >= 400 and "/api/" not in r.url else None)
                pg.goto(url, wait_until="networkidle", timeout=45000)
                pg.wait_for_timeout(2000)
                canvas_cnt = pg.evaluate("() => document.querySelectorAll('canvas').length")
                ctx.close()
                if errs or bad or canvas_cnt < 1:
                    raise RuntimeError(f"canary failed {url}: errs={errs[:3]} bad={bad[:3]} canvas={canvas_cnt}")
                log(f"canary ok: {url} canvas={canvas_cnt}")
        finally:
            b.close()


def process_in_worktree(game: str, zpath: Path, sha: str, cfg: dict, dry_run: bool, deploy: bool) -> dict:
    log(f"processing [{game}] {zpath.name} sha={sha[:12]} size={zpath.stat().st_size}")
    gitee = cfg["git_remote_gitee"]
    github = cfg["git_remote_github"]
    run(["git", "fetch", gitee, "main"], timeout=180)
    run(["git", "fetch", github, "main"], timeout=180)
    base_sha = run(["git", "rev-parse", f"{github}/main"]).stdout.strip()
    if not base_sha:
        base_sha = run(["git", "rev-parse", "HEAD"]).stdout.strip()

    if dry_run:
        with tempfile.TemporaryDirectory(prefix=f"overload_dry_{game}_") as td:
            entries = safe_extract(zpath, Path(td), game)
            log(f"dry-run [{game}]: would overlay {len(entries)} files on {base_sha[:7]}")
            return {"dry_run": True, "game": game, "base": base_sha[:7], "file_count": len(entries)}

    wt_parent = Path(tempfile.mkdtemp(prefix=f"overload_wt_{game}_"))
    wt_dir = wt_parent / "repo"
    try:
        add = run(["git", "worktree", "add", "--detach", str(wt_dir), base_sha], timeout=180)
        if add.returncode != 0:
            raise RuntimeError(f"git worktree add failed: {add.stderr[-400:]}")
        entries = safe_extract(zpath, wt_dir, game)
        if GAME_SPECS[game]["entry"] not in entries and not (wt_dir / GAME_SPECS[game]["entry"]).is_file():
            raise RuntimeError(f"missing entry {GAME_SPECS[game]['entry']}")
        log(f"overlaid {len(entries)} files into isolated worktree {wt_dir}")

        check_budget(wt_dir, game)
        qa_info = run_qa_in_worktree(wt_dir, game, cfg)

        st = run(["git", "status", "--porcelain"], cwd=wt_dir).stdout.strip()
        if not st:
            log("no effective diff after overlay; noop")
            return {"game": game, "commit": base_sha[:7], "deploy": "noop", **qa_info}

        run(["git", "add", "--"] + entries, cwd=wt_dir)
        msg = f"chore({game}): auto-import {zpath.name} ({sha[:8]})"
        cmp = run(
            ["git", "-c", "user.name=overload-autopilot", "-c", "user.email=autopilot@local", "commit", "-m", msg],
            cwd=wt_dir,
        )
        if cmp.returncode != 0:
            raise RuntimeError(f"git commit failed: {cmp.stderr[-400:]}")
        new_sha = run(["git", "rev-parse", "--short", "HEAD"], cwd=wt_dir).stdout.strip()
        log(f"committed {new_sha} in isolated worktree")

        result = {"game": game, "commit": new_sha, "deploy": "committed", **qa_info}
        if not deploy:
            return result

        p1 = run(["git", "push", gitee, "HEAD:main"], cwd=wt_dir, timeout=300)
        if p1.returncode != 0:
            raise RuntimeError(f"push {gitee} main failed: {p1.stderr[-400:]}")
        p2 = run(["git", "push", gitee, "HEAD:staging"], cwd=wt_dir, timeout=300)
        if p2.returncode != 0:
            raise RuntimeError(f"push {gitee} staging failed: {p2.stderr[-400:]}")
        log(f"pushed {gitee} main + staging")

        if GITHUB_PUSH_PS1.exists():
            ps = run(
                [
                    "powershell", "-NoProfile", "-ExecutionPolicy", "Bypass",
                    "-File", str(GITHUB_PUSH_PS1), "-Repo", str(wt_dir), "-RefSpec", "HEAD:main",
                ],
                timeout=900,
            )
            if ps.returncode != 0:
                raise RuntimeError(f"github push failed: {(ps.stderr or ps.stdout)[-400:]}")
            log("pushed github main")

        # Opportunistically fast-forward main repo if clean
        if not run(["git", "status", "--porcelain"]).stdout.strip():
            run(["git", "fetch", github, "main"], timeout=120)
            run(["git", "merge", "--ff-only", f"{github}/main"], timeout=120)

        services = " ".join(cfg["mirror_services"])
        ssh = run(["ssh", cfg["ssh_host"], f"sudo systemctl restart {services}"], timeout=300)
        if ssh.returncode != 0:
            raise RuntimeError(f"mirror restart failed: {(ssh.stderr or ssh.stdout)[-300:]}")
        log("mirror services restarted")
        time.sleep(8)
        verify_online(wt_dir, game, cfg)
        result["deploy"] = "deployed"
        return result
    finally:
        run(["git", "worktree", "remove", "--force", str(wt_dir)], timeout=120)
        shutil.rmtree(wt_parent, ignore_errors=True)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--once", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--no-deploy", action="store_true")
    ap.add_argument("--game", choices=["auto", "chibi", "survivor"], default="auto")
    ap.add_argument("--zip", default=None)
    args = ap.parse_args()

    cfg = load_config()
    state = load_state()

    if not state.get("survivor_baseline_done") and not args.zip:
        existing_sv = [p for _, p in list_candidates(cfg, "survivor")]
        for p in existing_sv:
            s = sha256_file(p)
            state.setdefault("processed", {}).setdefault(
                s, {"game": "survivor", "name": p.name, "result": "baseline", "ts": now()}
            )
        state["survivor_baseline_done"] = True
        save_state(state)
        log(f"survivor baseline initialized with {len(existing_sv)} existing package(s)")

    if not acquire_lock():
        return 0
    started = time.time()
    try:
        if not args.zip and not args.dry_run:
            if args.game in ("auto", "chibi"):
                if not fetch_latest_from_google_drive(int(cfg.get("gemini_cdp_port") or 9224), "chibi", cfg, state):
                    fetch_latest_from_gemini_port(int(cfg.get("gemini_cdp_port") or 9224), "chibi", cfg, state)
            if args.game in ("auto", "survivor"):
                if not fetch_latest_from_google_drive(int(cfg.get("survivor_cdp_port") or 9223), "survivor", cfg, state):
                    fetch_latest_from_gemini_port(int(cfg.get("survivor_cdp_port") or 9223), "survivor", cfg, state)

        game, zpath, sha = pick_new(cfg, state, args.game, args.zip)
        if not zpath:
            log(f"no new package found (game={args.game})")
            state["last_run"] = {"ts": now(), "result": "idle", "seconds": round(time.time() - started, 1)}
            save_state(state)
            return 0

        try:
            result = process_in_worktree(game, zpath, sha, cfg, args.dry_run, not args.no_deploy)
            entry = {"game": game, "name": zpath.name, "result": "ok", "ts": now(), **result}
        except Exception as exc:
            log("FAILED: " + str(exc))
            entry = {"game": game, "name": zpath.name, "result": "failed", "error": str(exc)[:800], "ts": now()}
            log(traceback.format_exc()[-1500:])

        if not args.dry_run:
            state.setdefault("processed", {})[sha] = entry
        state["last_run"] = {
            "ts": now(),
            "result": entry["result"],
            "seconds": round(time.time() - started, 1),
            "package": zpath.name,
            "game": game,
        }
        save_state(state)
        return 0 if entry["result"] == "ok" else 1
    finally:
        release_lock()


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(130)
