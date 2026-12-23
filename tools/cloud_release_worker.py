#!/usr/bin/env python3
"""24/7 Cloud Release Worker (runs on aliyun-lighthouse, zero local PC dependency).

Modes:
  1) Verify & live-deploy an uploaded game delta ZIP:
     python3 tools/cloud_release_worker.py --game survivor|chibi-dungeon --zip /path/to.zip \
       --site-dir /srv/taskshop/_sites/www/overload \
       --staging-dir /srv/taskshop/_sites/www/overload-staging \
       --data-dir /var/lib/overload-data

  2) Re-apply any live cloud release overlay newer than current git HEAD (called by .mirror-overload.sh):
     python3 tools/cloud_release_worker.py --reapply-live /srv/taskshop/_sites/www/overload \
       --data-dir /var/lib/overload-data
"""
import argparse
import hashlib
import json
import os
import posixpath
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from datetime import datetime, timezone
from pathlib import Path

TEXT_SUFFIXES = {".html", ".js", ".css", ".json", ".md", ".txt", ".py", ".svg"}

GAME_RULES = {
    "survivor": {
        "entry": "survivor/index.html",
        "budget_key": "survivor",
        "strict_tamper_after_round": 552,
        "allowed_prefixes": (
            "survivor/",
            "assets/survivor_vfx/",
            "assets/survivor_sfx/",
            "MANIFEST.json",
        ),
    },
    "chibi-dungeon": {
        "entry": "chibi-dungeon/index.html",
        "budget_key": "chibi-dungeon",
        "strict_tamper_after_round": 450,
        "allowed_prefixes": (
            "chibi-dungeon/",
            "assets/dd_heroes/rig_parts/",
            "assets/dd_",
        ),
    },
}

IMMUTABLE_PREFIXES = ("tools/",)
IMMUTABLE_FILES = {
    "survivor/.workflow/WORKFLOW_SPEC.md",
    "survivor/.workflow/EVAL_SCORECARD.json",
    "survivor/.workflow/ANTI_SLOP_RATCHET.json",
    "chibi-dungeon/.workflow/WORKFLOW_SPEC.md",
    "chibi-dungeon/.workflow/EVAL_SCORECARD.json",
    "chibi-dungeon/.workflow/ANTI_SLOP_RATCHET.json",
}


def is_immutable_path(rel: str) -> bool:
    norm = rel.replace("\\", "/").lstrip("./")
    if norm in IMMUTABLE_FILES:
        return True
    return any(norm.startswith(p) for p in IMMUTABLE_PREFIXES)


def parse_round_from_name(name: str) -> int:
    m = re.search(r"_r(\d+)", name or "", re.IGNORECASE)
    return int(m.group(1)) if m else 0


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def normalize_lf(path: Path) -> None:
    if path.suffix.lower() in TEXT_SUFFIXES:
        with open(path, "r", encoding="utf-8", errors="replace", newline="") as f:
            txt = f.read().replace("\r\n", "\n")
        with open(path, "w", encoding="utf-8", newline="") as f:
            f.write(txt)


def safe_extract(zpath, dest, game):
    prefixes = GAME_RULES[game]["allowed_prefixes"]
    extracted = []
    with zipfile.ZipFile(zpath) as z:
        bad = z.testzip()
        if bad is not None:
            raise RuntimeError(f"corrupted zip entry: {bad}")
        for info in z.infolist():
            name = info.filename.replace("\\", "/")
            if name.endswith("/"):
                continue
            if name.startswith("/") or ".." in Path(name).parts:
                raise RuntimeError(f"unsafe zip path: {name}")
            if is_immutable_path(name):
                continue
            if not any(name == p or name.startswith(p) for p in prefixes):
                continue
            target = dest / name
            target.parent.mkdir(parents=True, exist_ok=True)
            with z.open(info) as src, open(target, "wb") as dst:
                shutil.copyfileobj(src, dst)
            normalize_lf(target)
            extracted.append(name)
    if not extracted:
        raise RuntimeError(f"zip contained 0 allowed files for {game}")
    return extracted


def git_head_short(repo_dir):
    try:
        r = subprocess.run(
            ["git", "rev-parse", "--short", "HEAD"],
            cwd=str(repo_dir),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            universal_newlines=True,
            timeout=15,
        )
        return r.stdout.strip() if r.returncode == 0 else ""
    except Exception:
        return ""


def check_budget(sandbox, game):
    spec = GAME_RULES[game]
    games_cfg = json.loads((sandbox / "games.json").read_text(encoding="utf-8"))
    budget = int(games_cfg["games"][spec["budget_key"]]["budget"]["entryLines"])
    lines = (sandbox / spec["entry"]).read_text(encoding="utf-8", errors="replace").count("\n") + 1
    if lines > budget:
        raise RuntimeError(f"entryLines {lines} > budget {budget}")
    return {"entry_lines": lines, "budget": budget}


def collect_runtime_js(sandbox, game):
    entry_rel = GAME_RULES[game]["entry"]
    entry_path = sandbox / entry_rel
    if not entry_path.is_file():
        return set()
    html = entry_path.read_text(encoding="utf-8", errors="replace")
    base_dir = posixpath.dirname(entry_rel)
    out = set()
    for m in re.finditer(r"""<script[^>]+src=["']([^"']+)["']""", html, re.IGNORECASE):
        src = m.group(1).split("?", 1)[0].split("#", 1)[0].strip()
        if not src or src.startswith(("http://", "https://", "//", "/")):
            continue
        rel = posixpath.normpath(posixpath.join(base_dir, src))
        out.add(rel)
    return out


def run_server_gates(sandbox, game, extracted):
    gates = {}
    node_bin = shutil.which("node") or "node"
    runtime_js = collect_runtime_js(sandbox, game)
    all_js = [e for e in extracted if e.endswith(".js")]
    js_files = [
        e for e in all_js
        if game == "survivor" or e in runtime_js or e.endswith(".bundle.js") or e.startswith("tools/")
    ]
    for rel in js_files:
        p = subprocess.run([node_bin, "-c", str(sandbox / rel)], stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True, timeout=30)
        if p.returncode != 0:
            raise RuntimeError("node -c failed on {}: {}".format(rel, (p.stderr or p.stdout)[-300:]))
    gates["js_syntax_checked"] = len(js_files)
    gates["js_fragments_skipped"] = len(all_js) - len(js_files)

    if game == "survivor":
        r1 = subprocess.run(
            [sys.executable, "tools/survivor_gate.py"],
            cwd=str(sandbox),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            universal_newlines=True,
            timeout=180,
        )
        if r1.returncode != 0:
            detail = (r1.stdout + r1.stderr)[-600:]
            try:
                parsed = json.loads(r1.stdout or "{}")
                bad = [g for g in parsed.get("gates", []) if not g.get("passed")]
                if bad:
                    detail = json.dumps(bad, ensure_ascii=False)[:600]
            except Exception:
                pass
            raise RuntimeError("survivor_gate failed: {}".format(detail))
        gates["survivor_gate"] = "PASS"

        r2 = subprocess.run(
            [sys.executable, "tools/anti_slop_gate.py", "--game", "survivor"],
            cwd=str(sandbox),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            universal_newlines=True,
            timeout=60,
        )
        if r2.returncode != 0:
            raise RuntimeError("anti_slop_gate(survivor) failed: {}".format((r2.stdout + r2.stderr)[-500:]))
        gates["anti_slop_gate"] = "PASS"
    else:
        r1 = subprocess.run(
            [sys.executable, "tools/chibi_cloud_node_gates.py"],
            cwd=str(sandbox),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            universal_newlines=True,
            timeout=180,
        )
        if r1.returncode != 0:
            raise RuntimeError("chibi_cloud_node_gates failed: {}".format((r1.stdout + r1.stderr)[-600:]))
        gates["chibi_cloud_node_gates"] = "PASS"
    return gates


def run_anti_cheat_gate(sandbox, game, zpath, prev_zip, ratchet_path, enforce_strict_tamper, update_ratchet=False):
    cmd = [
        sys.executable,
        str(sandbox / "tools" / "anti_cheat_gate.py"),
        "--game",
        game,
        "--sandbox",
        str(sandbox),
        "--zip",
        str(zpath),
        "--ratchet-state",
        str(ratchet_path),
    ]
    if prev_zip and prev_zip.is_file():
        cmd.extend(["--prev-zip", str(prev_zip)])
    if enforce_strict_tamper:
        cmd.append("--enforce-strict-tamper")
    if update_ratchet:
        cmd.append("--update-ratchet")
    r = subprocess.run(
        cmd,
        cwd=str(sandbox),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        universal_newlines=True,
        timeout=60,
    )
    parsed = None
    try:
        parsed = json.loads((r.stdout or "").strip().splitlines()[-1])
    except Exception:
        parsed = None
    if r.returncode != 0 or not (isinstance(parsed, dict) and parsed.get("passed")):
        if isinstance(parsed, dict) and parsed.get("failures"):
            raise RuntimeError("anti_cheat_gate failed: {}".format("; ".join(parsed["failures"])[:600]))
        raise RuntimeError("anti_cheat_gate failed: {}".format((r.stdout + r.stderr)[-500:]))
    return parsed


def deploy_zip(game, zpath, site_dir, staging_dir, data_dir):
    if not zpath.is_file():
        raise RuntimeError(f"zip not found: {zpath}")
    sha = sha256_file(zpath)
    base_sha = git_head_short(site_dir)

    with tempfile.TemporaryDirectory(prefix=f"cloud_rel_{game}_") as td:
        sandbox = Path(td) / "repo"
        shutil.copytree(site_dir, sandbox, symlinks=True, ignore=shutil.ignore_patterns(".mirrored-at", "__pycache__", "*.pyc"))
        if (sandbox / ".git").exists():
            subprocess.run(["git", "checkout", "--", "."], cwd=str(sandbox), stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=30)
            subprocess.run(["git", "clean", "-fd"], cwd=str(sandbox), stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=30)
        extracted = safe_extract(zpath, sandbox, game)
        budget_info = check_budget(sandbox, game)

        live_dir = data_dir / "cloud_releases" / "live" / game
        live_zip = live_dir / "latest.zip"
        live_meta_path = live_dir / "meta.json"
        prev_filename = ""
        if live_meta_path.is_file():
            try:
                prev_filename = json.loads(live_meta_path.read_text(encoding="utf-8")).get("filename") or ""
            except Exception:
                prev_filename = ""
        prev_zip_for_delta = live_zip if (live_zip.is_file() and prev_filename and prev_filename != zpath.name) else None
        round_num = parse_round_from_name(zpath.name)
        enforce_strict_tamper = round_num > int(GAME_RULES[game]["strict_tamper_after_round"])
        ratchet_path = data_dir / "cloud_releases" / "server_ratchet.json"

        ac_report = run_anti_cheat_gate(
            sandbox, game, zpath, prev_zip_for_delta, ratchet_path, enforce_strict_tamper, update_ratchet=False
        )
        gates = run_server_gates(sandbox, game, extracted)
        gates["anti_cheat_gate"] = "PASS"
        gates["anti_cheat_metrics"] = ac_report.get("cheat_scan", {}).get("metrics", {})

        # Update server-owned monotonic ratchet ONLY after ALL gates pass
        run_anti_cheat_gate(
            sandbox, game, zpath, None, ratchet_path, enforce_strict_tamper, update_ratchet=True
        )

        # All server gates green -> persist live overlay & apply to prod + staging
        live_dir.mkdir(parents=True, exist_ok=True)
        shutil.copy2(zpath, live_zip)

        deployed_at = datetime.now(timezone.utc).isoformat()
        meta = {
            "game": game,
            "filename": zpath.name,
            "sha256": sha,
            "base_sha": base_sha,
            "deployed_at": deployed_at,
            "file_count": len(extracted),
            "budget": budget_info,
            "gates": gates,
        }
        (live_dir / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")

        for dest in [site_dir, staging_dir]:
            if dest and dest.is_dir():
                safe_extract(live_zip, dest, game)

        status_path = data_dir / "cloud_releases" / "status.json"
        status = {}
        if status_path.is_file():
            try:
                status = json.loads(status_path.read_text(encoding="utf-8"))
            except Exception:
                status = {}
        status[game] = meta
        status_path.write_text(json.dumps(status, ensure_ascii=False, indent=2), encoding="utf-8")
        return {"ok": True, "deployed": True, **meta}


def reapply_live(target_dir: Path, data_dir: Path) -> dict:
    cur_sha = git_head_short(target_dir)
    applied = []
    retired = []
    for game in ("survivor", "chibi-dungeon"):
        live_dir = data_dir / "cloud_releases" / "live" / game
        meta_path = live_dir / "meta.json"
        zip_path = live_dir / "latest.zip"
        if not meta_path.is_file() or not zip_path.is_file():
            continue
        try:
            meta = json.loads(meta_path.read_text(encoding="utf-8"))
        except Exception:
            continue
        if meta.get("base_sha") and cur_sha and meta["base_sha"] != cur_sha:
            # Git main has advanced past this overlay; retire it automatically
            retired.append({"game": game, "old_base": meta["base_sha"], "new_head": cur_sha})
            continue
        files = safe_extract(zip_path, target_dir, game)
        applied.append({"game": game, "filename": meta.get("filename"), "files": len(files)})
    return {"ok": True, "head": cur_sha, "applied": applied, "retired": retired}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", choices=["survivor", "chibi-dungeon"])
    ap.add_argument("--zip")
    ap.add_argument("--site-dir", default="/srv/taskshop/_sites/www/overload")
    ap.add_argument("--staging-dir", default="/srv/taskshop/_sites/www/overload-staging")
    ap.add_argument("--data-dir", default="/var/lib/overload-data")
    ap.add_argument("--reapply-live", default=None)
    args = ap.parse_args()

    try:
        if args.reapply_live:
            res = reapply_live(Path(args.reapply_live), Path(args.data_dir))
        else:
            if not args.game or not args.zip:
                raise RuntimeError("--game and --zip are required")
            res = deploy_zip(
                args.game,
                Path(args.zip),
                Path(args.site_dir),
                Path(args.staging_dir) if args.staging_dir else None,
                Path(args.data_dir),
            )
        print(json.dumps(res, ensure_ascii=False))
        return 0
    except Exception as exc:
        print(json.dumps({"ok": False, "deployed": False, "error": str(exc)}, ensure_ascii=False))
        return 1


if __name__ == "__main__":
    sys.exit(main())
