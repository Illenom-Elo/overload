#!/usr/bin/env python3
"""24/7 Google Drive Pull Release Poller for aliyun-lighthouse.

Polls read-only rclone remotes (gdrive_survivor:, gdrive_chibi:), downloads any
newer release ZIP and latest audit_r*.json, runs tools/cloud_release_worker.py
to verify all server gates & live-deploy, and persists pull_state.json for
GET /overload/api/release-status.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

try:
    import fcntl
except ImportError:  # Windows local dry-run
    fcntl = None

GAMES = {
    "survivor": {
        "remote": "gdrive_survivor:",
        "zip_re": re.compile(r"^cumul_r(\d+)_.*\.zip$", re.IGNORECASE),
        "audit_re": re.compile(r"^audit_r(\d+)_.*\.json$", re.IGNORECASE),
    },
    "chibi-dungeon": {
        "remote": "gdrive_chibi:",
        "zip_re": re.compile(r"^overload_chibi_r(\d+)_.*\.zip$", re.IGNORECASE),
        "audit_re": re.compile(r"^audit_r(\d+)_.*\.json$", re.IGNORECASE),
    },
}

MAX_AUDIT_BYTES = 524288


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def run_cmd(cmd, timeout=60, cwd=None):
    return subprocess.run(
        cmd,
        cwd=str(cwd) if cwd else None,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        universal_newlines=True,
        timeout=timeout,
    )


def git_head_short(repo_dir: Path) -> str:
    try:
        r = run_cmd(["git", "rev-parse", "--short", "HEAD"], timeout=15, cwd=repo_dir)
        return r.stdout.strip() if r.returncode == 0 else ""
    except Exception:
        return ""


def list_configured_remotes(rclone_bin: str, config_path: str) -> set:
    r = run_cmd([rclone_bin, "listremotes", "--config", config_path], timeout=20)
    if r.returncode != 0:
        raise RuntimeError(f"rclone listremotes failed: {(r.stderr or r.stdout).strip()[:300]}")
    return {line.strip() for line in r.stdout.splitlines() if line.strip()}


def pick_latest_entry(entries: list, pattern: re.Pattern, max_size: int = 0):
    best = None
    best_key = None
    for item in entries:
        if item.get("IsDir"):
            continue
        name = str(item.get("Name") or "")
        m = pattern.match(name)
        if not m:
            continue
        size = int(item.get("Size") or 0)
        if max_size and size > max_size:
            continue
        rnd = int(m.group(1))
        mod = str(item.get("ModTime") or "")
        key = (rnd, mod, name)
        if best_key is None or key > best_key:
            best_key = key
            best = {
                "round": rnd,
                "name": name,
                "id": str(item.get("ID") or ""),
                "size": size,
                "mod_time": mod,
            }
    return best


def load_json(path: Path, default):
    if not path.is_file():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def save_json_atomic(path: Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(str(tmp), str(path))


RUBRIC_WEIGHTS = {
    "survivor": {
        "D1_player_perspective": 0.30,
        "D2_combat_feel_pacing": 0.10,
        "D3_ui_visual_craft": 0.10,
        "D4_mobile_touch_perf": 0.10,
        "D5_antifake_stability": 0.08,
        "D6_boss_balance": 0.08,
        "D7_build_depth": 0.06,
        "D8_audio_climax": 0.06,
        "D9_bilingual_hygiene": 0.04,
        "D10_code_health": 0.04,
        "D11_retention_loop": 0.04,
    },
    "chibi-dungeon": {
        "D0_player_perspective": 0.20,
        "D1_combat_strategy": 0.10,
        "D2_visual_firstscreen": 0.08,
        "D3_economy_longrun": 0.08,
        "D4_pacing_balance": 0.08,
        "D5_copy_bilingual": 0.08,
        "D6_mobile_pc_ux": 0.08,
        "D7_perf_load": 0.08,
        "D8_architecture": 0.08,
        "D9_info_density": 0.08,
        "D10_originality_dark": 0.06,
    },
}


def validate_audit_integrity(raw: dict, game: str) -> dict:
    errors = []
    if raw.get("for_round") is None:
        errors.append("MISSING_FOR_ROUND")
    if raw.get("boutique_craft_score") is None:
        errors.append("MISSING_BOUTIQUE_CRAFT_SCORE")
    ws = raw.get("weighted_score")
    if ws is None:
        errors.append("MISSING_WEIGHTED_SCORE")
    verdict = str(raw.get("verdict") or "").upper()
    if verdict not in ("PASS", "CONDITIONAL", "REJECT", "FAIL"):
        errors.append(f"INVALID_VERDICT:{verdict}")

    open_p0 = raw.get("open_p0")
    p0_cnt = len(open_p0) if isinstance(open_p0, list) else (int(open_p0) if isinstance(open_p0, int) else None)
    if p0_cnt is None:
        errors.append("MISSING_OPEN_P0")
    elif p0_cnt > 0 and verdict == "PASS":
        errors.append("P0_VETO_VIOLATION")

    dims = raw.get("dimensions")
    weights = RUBRIC_WEIGHTS.get(game) or {}
    if not isinstance(dims, dict):
        errors.append("MISSING_DIMENSIONS")
    elif weights:
        missing_dims = [k for k in weights if k not in dims]
        if missing_dims:
            errors.append(f"MISSING_DIMS:{len(missing_dims)}")
        else:
            calc = 0.0
            parse_ok = True
            for k, w in weights.items():
                v = dims.get(k)
                if isinstance(v, dict):
                    v = v.get("score")
                if not isinstance(v, (int, float)):
                    parse_ok = False
                    break
                calc += float(v) * w
            if parse_ok and isinstance(ws, (int, float)) and abs(calc - float(ws)) > 0.25:
                errors.append(f"SCORE_MATH_MISMATCH:reported={ws},calc={round(calc, 2)}")

    if isinstance(ws, (int, float)) and float(ws) >= 90.0:
        errors.append(f"SCORE_CAP_EXCEEDED:{ws}>=90.0_WITHOUT_HUMAN_SIGNOFF")

    # SSOT v4.6/v4.7 Audit Depth & Zero-Laziness Enforcement
    fr = raw.get("for_round")
    is_v46_round = isinstance(fr, int) and (
        (game == "chibi-dungeon" and fr >= 455) or (game == "survivor" and fr >= 559)
    )
    if is_v46_round:
        lv = raw.get("live_url_verified")
        lv_ok = (lv is True) or (isinstance(lv, dict) and bool(lv.get("ok") or lv.get("checked")))
        if not lv_ok:
            errors.append("AUDIT_SHALLOW_NO_LIVE_URL_CHECK")
        rr = raw.get("regression_recheck")
        if not (isinstance(rr, list) and len(rr) > 0):
            errors.append("AUDIT_SHALLOW_NO_REGRESSION_RECHECK")
        if game == "chibi-dungeon" and not isinstance(raw.get("realplay_p0_gate_passed"), bool):
            errors.append("AUDIT_SHALLOW_NO_REALPLAY_P0_GATE")

    is_v47_round = isinstance(fr, int) and (
        (game == "chibi-dungeon" and fr >= 456) or (game == "survivor" and fr >= 559)
    )
    if is_v47_round:
        sk = raw.get("skipped_steps")
        if sk is not None and sk != 0:
            errors.append(f"AUDIT_LAZY_NONZERO_SKIPS:{sk}")
        elif sk is None:
            errors.append("AUDIT_LAZY_MISSING_SKIPPED_STEPS")

        se = raw.get("suites_executed")
        if isinstance(se, dict):
            executed_names = set(se.keys())
        elif isinstance(se, list):
            executed_names = set(str(x) for x in se)
        else:
            executed_names = set()

        req_suites = (
            {
                "anti_cheat_gate",
                "chibi_cloud_node_gates",
                "audit_dd_boutique_playwright_gate",
                "chibi_ci_playwright_strict",
                "chibi_soak_matrix_playwright",
                "chibi_action_visual_gate_playwright",
                "chibi_realplay_p0_gate_local",
                "chibi_realplay_p0_gate_live",
            }
            if game == "chibi-dungeon"
            else {
                "anti_cheat_gate",
                "survivor_gate",
                "anti_slop_gate",
                "survivor_ci_playwright_l3",
                "matrix_30runs",
                "independent_4vp_bare_frame",
                "survivor_live_url_smoke",
            }
        )
        missing_suites = sorted(req_suites - executed_names)
        if missing_suites:
            errors.append(f"AUDIT_LAZY_MISSING_SUITES:{missing_suites}")

    return {"ok": len(errors) == 0, "errors": errors}


def summarize_audit(raw: dict, entry: dict, game: str = "") -> dict:
    open_p0 = raw.get("open_p0")
    open_p1 = raw.get("open_p1")
    return {
        "filename": entry["name"],
        "file_id": entry["id"],
        "mod_time": entry["mod_time"],
        "for_round": raw.get("for_round", entry["round"]),
        "audited_at": raw.get("audited_at") or entry["mod_time"],
        "weighted_score": raw.get("weighted_score"),
        "previous_score": raw.get("previous_score"),
        "score_delta": raw.get("score_delta"),
        "boutique_craft_score": raw.get("boutique_craft_score"),
        "verdict": raw.get("verdict"),
        "open_p0_count": len(open_p0) if isinstance(open_p0, list) else open_p0,
        "open_p1_count": len(open_p1) if isinstance(open_p1, list) else open_p1,
        "dimensions": raw.get("dimensions") if isinstance(raw.get("dimensions"), dict) else {},
        "integrity": validate_audit_integrity(raw, game),
    }


def sync_game(game: str, cfg: dict, remotes: set, args, cur_head: str, prev_game_state: dict) -> dict:
    remote = cfg["remote"]
    now = utc_now()
    state = dict(prev_game_state or {})
    state["checked_at"] = now
    state["base_sha"] = cur_head

    if remote not in remotes:
        state["status"] = "unconfigured"
        state["error"] = f"rclone remote {remote} not found in {args.config}"
        return state

    ls = run_cmd([args.rclone_bin, "lsjson", "--config", args.config, "--files-only", remote], timeout=60)
    if ls.returncode != 0:
        state["status"] = "rclone_error"
        state["error"] = (ls.stderr or ls.stdout).strip()[:400]
        return state

    try:
        entries = json.loads(ls.stdout or "[]")
    except Exception as exc:
        state["status"] = "parse_error"
        state["error"] = f"invalid lsjson: {exc}"
        return state

    # 1) Latest audit JSON sync (metadata for 11-dim scorecard visibility)
    latest_audit = pick_latest_entry(entries, cfg["audit_re"], max_size=MAX_AUDIT_BYTES)
    if latest_audit:
        prev_audit = state.get("latest_audit") or {}
        if args.force or prev_audit.get("file_id") != latest_audit["id"] or prev_audit.get("mod_time") != latest_audit["mod_time"]:
            audit_dest = Path(args.data_dir) / "cloud_releases" / "audits" / game / "latest_audit.json"
            audit_dest.parent.mkdir(parents=True, exist_ok=True)
            cp_a = run_cmd(
                [args.rclone_bin, "copyto", "--config", args.config, f"{remote}{latest_audit['name']}", str(audit_dest)],
                timeout=60,
            )
            if cp_a.returncode == 0 and audit_dest.is_file():
                try:
                    raw_audit = json.loads(audit_dest.read_text(encoding="utf-8"))
                    if isinstance(raw_audit, dict):
                        state["latest_audit"] = summarize_audit(raw_audit, latest_audit, game)
                except Exception as exc:
                    state["audit_error"] = f"audit json parse error: {exc}"

    # 2) Latest release ZIP sync
    latest_zip = pick_latest_entry(entries, cfg["zip_re"])
    if not latest_zip:
        state["status"] = "no_zip_found"
        state.pop("error", None)
        return state

    live_meta = load_json(Path(args.data_dir) / "cloud_releases" / "live" / game / "meta.json", {})
    same_file = (
        state.get("file_id") == latest_zip["id"]
        and state.get("size") == latest_zip["size"]
        and state.get("mod_time") == latest_zip["mod_time"]
    )
    same_head = (state.get("deployed_base_sha") or state.get("failed_base_sha") or "") == cur_head

    if not args.force and same_file and state.get("status") == "deployed" and live_meta.get("base_sha") == cur_head:
        state["last_action"] = "SKIP: up_to_date"
        return state

    if not args.force and same_file and state.get("status") == "failed" and same_head:
        state["last_action"] = "SKIP: failed_same_head"
        return state

    inbox_dir = Path(args.data_dir) / "release_inbox" / game
    inbox_dir.mkdir(parents=True, exist_ok=True)
    safe_name = re.sub(r"[^a-zA-Z0-9._\-]", "_", latest_zip["name"])
    dest_zip = inbox_dir / safe_name

    cp = run_cmd(
        [args.rclone_bin, "copyto", "--config", args.config, f"{remote}{latest_zip['name']}", str(dest_zip)],
        timeout=180,
    )
    if cp.returncode != 0 or not dest_zip.is_file():
        state.update({
            "status": "download_failed",
            "round": latest_zip["round"],
            "filename": latest_zip["name"],
            "file_id": latest_zip["id"],
            "size": latest_zip["size"],
            "mod_time": latest_zip["mod_time"],
            "error": (cp.stderr or cp.stdout).strip()[:400],
            "last_action": "DOWNLOAD_FAILED",
        })
        return state

    with open(dest_zip, "rb") as f:
        magic = f.read(2)
    if magic != b"PK":
        state.update({
            "status": "failed",
            "round": latest_zip["round"],
            "filename": latest_zip["name"],
            "file_id": latest_zip["id"],
            "size": latest_zip["size"],
            "mod_time": latest_zip["mod_time"],
            "failed_base_sha": cur_head,
            "error": "bad_zip_magic",
            "last_action": "FAILED",
        })
        return state

    worker = Path(args.site_dir) / "tools" / "cloud_release_worker.py"
    wcmd = [
        sys.executable,
        "-X",
        "utf8",
        str(worker),
        "--game",
        game,
        "--zip",
        str(dest_zip),
        "--site-dir",
        str(args.site_dir),
        "--staging-dir",
        str(args.staging_dir),
        "--data-dir",
        str(args.data_dir),
    ]
    wr = run_cmd(wcmd, timeout=240)
    w_out = (wr.stdout or "").strip()
    w_json = None
    if w_out:
        try:
            w_json = json.loads(w_out.splitlines()[-1])
        except Exception:
            w_json = None

    if wr.returncode == 0 and isinstance(w_json, dict) and w_json.get("ok"):
        state.update({
            "status": "deployed",
            "round": latest_zip["round"],
            "filename": latest_zip["name"],
            "file_id": latest_zip["id"],
            "size": latest_zip["size"],
            "mod_time": latest_zip["mod_time"],
            "deployed_base_sha": cur_head,
            "deployed_at": w_json.get("deployed_at") or now,
            "file_count": w_json.get("file_count"),
            "gates": w_json.get("gates"),
            "last_action": "DEPLOYED",
        })
        state.pop("error", None)
        state.pop("failed_base_sha", None)
    else:
        err_msg = (
            w_json.get("error")
            if isinstance(w_json, dict) and w_json.get("error")
            else (wr.stderr or w_out or f"worker_exit_{wr.returncode}")[-500:]
        )
        state.update({
            "status": "failed",
            "round": latest_zip["round"],
            "filename": latest_zip["name"],
            "file_id": latest_zip["id"],
            "size": latest_zip["size"],
            "mod_time": latest_zip["mod_time"],
            "failed_base_sha": cur_head,
            "error": err_msg,
            "last_action": "GATE_REJECTED",
        })
    return state


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="/etc/overload-rclone.conf")
    ap.add_argument("--rclone-bin", default="/usr/local/bin/rclone")
    ap.add_argument("--site-dir", default="/srv/taskshop/_sites/www/overload")
    ap.add_argument("--staging-dir", default="/srv/taskshop/_sites/www/overload-staging")
    ap.add_argument("--data-dir", default="/var/lib/overload-data")
    ap.add_argument("--game", choices=["all", "survivor", "chibi-dungeon"], default="all")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    data_dir = Path(args.data_dir)
    rel_dir = data_dir / "cloud_releases"
    rel_dir.mkdir(parents=True, exist_ok=True)
    lock_path = rel_dir / "pull.lock"
    lock_fh = open(lock_path, "w", encoding="utf-8")
    if fcntl is not None:
        try:
            fcntl.flock(lock_fh.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            print(json.dumps({"ok": True, "skipped": True, "reason": "SKIP: locked"}, ensure_ascii=False))
            return 0

    try:
        rclone_path = args.rclone_bin if Path(args.rclone_bin).is_file() else (shutil.which("rclone") or args.rclone_bin)
        args.rclone_bin = rclone_path
        if not Path(args.config).is_file():
            print(json.dumps({"ok": False, "error": f"rclone config not found: {args.config}"}, ensure_ascii=False))
            return 1

        remotes = list_configured_remotes(args.rclone_bin, args.config)
        cur_head = git_head_short(Path(args.site_dir))
        state_path = rel_dir / "pull_state.json"
        pull_state = load_json(state_path, {"mode": "pull", "games": {}})
        if not isinstance(pull_state, dict):
            pull_state = {"mode": "pull", "games": {}}
        games_state = pull_state.setdefault("games", {})

        target_games = list(GAMES.keys()) if args.game == "all" else [args.game]
        for g in target_games:
            games_state[g] = sync_game(g, GAMES[g], remotes, args, cur_head, games_state.get(g, {}))

        pull_state["mode"] = "pull"
        pull_state["updated_at"] = utc_now()
        pull_state["head"] = cur_head
        save_json_atomic(state_path, pull_state)
        print(json.dumps({"ok": True, **pull_state}, ensure_ascii=False))
        return 0
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False))
        return 1
    finally:
        try:
            lock_fh.close()
        except Exception:
            pass


if __name__ == "__main__":
    sys.exit(main())
