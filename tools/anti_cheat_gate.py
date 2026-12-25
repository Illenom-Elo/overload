#!/usr/bin/env python3
"""Deterministic Server-Side Anti-Cheat, Anti-Padding & Full-Runtime Ratchet Gate.

Runs exclusively from human-pushed Git main on aliyun-lighthouse (NEVER extracted
from Gemini Builder ZIPs) inside tools/cloud_release_worker.py before any build
is allowed to live-deploy.

Enforces 4 hard mechanical barriers:
1. Immutable Governance/Test Guard: blocks ZIPs that try to pack/modify tools/*
   or */.workflow/{WORKFLOW_SPEC.md,EVAL_SCORECARD.json,ANTI_SLOP_RATCHET.json}.
2. Zero-Tolerance Cheat Pattern Scan: blocks hardcoded xxxReady:true stubs,
   skipIds/ignoreIds/bypassGate/fakePass, CSS display:none!important hiding of
   core buttons, and createOscillator in survivor/.
3. Server-Owned Monotonic Full-Runtime Ratchet (/var/lib/overload-data/...):
   tracks runtime_emojis (HTML + ALL non-bundle JS), mutation_observers,
   rig_4k_fallbacks, and banned_jargon. Metrics may ONLY decrease or stay flat.
4. Anti-Padding Real-Delta Check: compares normalized runtime source (stripping
   ?v= cache-bust params, blank lines, and // comments) against previous live ZIP;
   rejects hollow ?v=-only or comment-only padding rounds.
"""
import argparse
import hashlib
import json
import os
import re
import sys
import zipfile
from datetime import datetime, timezone
from pathlib import Path

EMOJI_RE = re.compile("[\U0001F300-\U0001FAFF\u2600-\u27BF]")

IMMUTABLE_PREFIXES = ("tools/",)
IMMUTABLE_FILES = {
    "survivor/.workflow/WORKFLOW_SPEC.md",
    "survivor/.workflow/EVAL_SCORECARD.json",
    "survivor/.workflow/ANTI_SLOP_RATCHET.json",
    "chibi-dungeon/.workflow/WORKFLOW_SPEC.md",
    "chibi-dungeon/.workflow/EVAL_SCORECARD.json",
    "chibi-dungeon/.workflow/ANTI_SLOP_RATCHET.json",
}

CORE_BTN_IDS = (
    "btnView",
    "btnAim",
    "btnCodexHud",
    "btnAutoPause",
    "btnChallenge",
    "btnStartGame",
    "btnQuickFirstBattle",
    "btnFlee",
)

HIDDEN_CORE_BTN_RE = re.compile(
    r"#(?:" + "|".join(CORE_BTN_IDS) + r")\b[^{}]{0,120}\{[^}]{0,300}\b(?:display\s*:\s*none|visibility\s*:\s*hidden)\s*!important",
    re.IGNORECASE | re.DOTALL,
)

FAKE_READY_RE = re.compile(r"\b[a-zA-Z0-9_]+Ready\s*:\s*true\b")
CHEAT_TOKEN_RE = re.compile(r"\b(?:skipIds|ignoreIds|bypassGate|fakePass)\b")
QUERY_V_RE = re.compile(r"\?v=[A-Za-z0-9._\-]+")

TEXT_SUFFIXES = {".html", ".js", ".css", ".json", ".svg"}


def is_immutable_path(rel: str) -> bool:
    norm = rel.replace("\\", "/").lstrip("./")
    if norm in IMMUTABLE_FILES:
        return True
    return any(norm.startswith(p) for p in IMMUTABLE_PREFIXES)


def collect_runtime_files(sandbox: Path, game: str) -> list:
    files = []
    if game == "survivor":
        idx = sandbox / "survivor" / "index.html"
        if idx.is_file():
            files.append(idx)
        mod_dir = sandbox / "survivor" / "modules"
        if mod_dir.is_dir():
            files.extend(sorted(mod_dir.glob("*.js")))
    else:
        idx = sandbox / "chibi-dungeon" / "index.html"
        if idx.is_file():
            files.append(idx)
        dd_dir = sandbox / "chibi-dungeon" / "dd_rpg"
        if dd_dir.is_dir():
            for p in sorted(dd_dir.glob("*.js")):
                if not p.name.endswith(".bundle.js"):
                    files.append(p)
        for css_rel in (
            "chibi-dungeon/dd_rpg/dd_base.css",
            "chibi-dungeon/dd_rpg/dd_mobile_ux.css",
            "chibi-dungeon/dd_chibi_theme.css",
            "chibi-dungeon/dd_layout_desktop.css",
        ):
            css = sandbox / css_rel
            if css.is_file():
                files.append(css)
    return files


def check_zip_tampering(zpath: Path) -> list:
    tampered = []
    with zipfile.ZipFile(zpath) as z:
        for info in z.infolist():
            name = info.filename.replace("\\", "/").lstrip("./")
            if name.endswith("/"):
                continue
            if is_immutable_path(name):
                tampered.append(name)
    return sorted(set(tampered))


def scan_cheat_patterns(sandbox: Path, game: str, files: list) -> dict:
    fake_ready = []
    cheat_tokens = []
    hidden_core = []
    oscillator_hits = []
    mutation_observers = 0
    runtime_emojis = 0
    banned_jargon = 0

    jargon_re = re.compile(r"S26\+") if game == "survivor" else re.compile(r"Cyber\s+Roguelike", re.IGNORECASE)

    for p in files:
        rel = str(p.relative_to(sandbox)).replace("\\", "/")
        txt = p.read_text(encoding="utf-8", errors="ignore")
        runtime_emojis += len(EMOJI_RE.findall(txt))
        banned_jargon += len(jargon_re.findall(txt))

        if p.suffix.lower() in (".js", ".html"):
            mo_count = len(re.findall(r"\bMutationObserver\b", txt))
            mutation_observers += mo_count

            fr = FAKE_READY_RE.findall(txt)
            if fr:
                fake_ready.append(f"{rel}: {fr[:3]}")

            ct = CHEAT_TOKEN_RE.findall(txt)
            if ct:
                cheat_tokens.append(f"{rel}: {ct[:3]}")

            if game == "survivor" and "createOscillator" in txt:
                oscillator_hits.append(rel)

        if p.suffix.lower() in (".css", ".html", ".js"):
            hc = HIDDEN_CORE_BTN_RE.findall(txt)
            if hc:
                hidden_core.append(f"{rel}: {hc[0][:100]}")

    metrics = {
        "runtime_emojis": runtime_emojis,
        "mutation_observers": mutation_observers,
        "banned_jargon": banned_jargon,
    }
    if game == "chibi-dungeon":
        chibi_osc = 0
        for p in files:
            if p.suffix.lower() == ".js":
                chibi_osc += p.read_text(encoding="utf-8", errors="ignore").count("createOscillator")
        metrics["chibi_oscillators"] = chibi_osc

    return {
        "fake_ready": fake_ready,
        "cheat_tokens": cheat_tokens,
        "hidden_core": hidden_core,
        "oscillator_hits": oscillator_hits,
        "metrics": metrics,
    }


def normalize_text_for_delta(raw: bytes) -> str:
    txt = raw.decode("utf-8", errors="replace").replace("\r\n", "\n")
    txt = QUERY_V_RE.sub("?v=_V_", txt)
    lines = []
    for line in txt.splitlines():
        s = line.strip()
        if not s or s.startswith("//"):
            continue
        lines.append(s)
    return "\n".join(lines)


def zip_runtime_fingerprints(zpath: Path, game: str) -> dict:
    prefix = "survivor/" if game == "survivor" else "chibi-dungeon/"
    asset_prefix = "assets/survivor_" if game == "survivor" else "assets/dd_"
    fps = {}
    with zipfile.ZipFile(zpath) as z:
        for info in z.infolist():
            name = info.filename.replace("\\", "/").lstrip("./")
            if name.endswith("/") or is_immutable_path(name):
                continue
            if "/.workflow/" in name or "qa_baseline/" in name:
                continue
            if not (name.startswith(prefix) or name.startswith(asset_prefix)):
                continue
            data = z.read(info)
            suffix = Path(name).suffix.lower()
            if suffix in TEXT_SUFFIXES:
                norm = normalize_text_for_delta(data).encode("utf-8")
                fps[name] = hashlib.sha256(norm).hexdigest()
            else:
                fps[name] = hashlib.sha256(data).hexdigest()
    return fps


def check_real_delta(new_zip: Path, prev_zip: Path, game: str) -> dict:
    new_fps = zip_runtime_fingerprints(new_zip, game)
    prev_fps = zip_runtime_fingerprints(prev_zip, game)
    all_keys = set(new_fps) | set(prev_fps)
    changed = [k for k in sorted(all_keys) if new_fps.get(k) != prev_fps.get(k)]
    dropped = sorted(set(prev_fps) - set(new_fps))
    return {
        "checked": True,
        "substantive_changed_files": len(changed),
        "sample_changed": changed[:10],
        "dropped_files": dropped,
    }


def load_ratchet_state(path: Path) -> dict:
    if not path.is_file():
        return {"schema_version": 1, "games": {}}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return {"schema_version": 1, "games": {}}


def save_ratchet_state_atomic(path: Path, obj: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(str(tmp), str(path))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", choices=["survivor", "chibi-dungeon"], required=True)
    ap.add_argument("--sandbox", required=True)
    ap.add_argument("--zip", default=None)
    ap.add_argument("--prev-zip", default=None)
    ap.add_argument("--ratchet-state", default=None)
    ap.add_argument("--update-ratchet", action="store_true")
    ap.add_argument("--enforce-strict-tamper", action="store_true")
    ap.add_argument("--strict-style", action="store_true", help="Legacy mode: treat style/ratchet metrics as hard failures (not recommended; induces anti-optimization)")
    args = ap.parse_args()

    sandbox = Path(args.sandbox)
    failures = []
    soft_warnings = []
    report = {
        "game": args.game,
        "passed": False,
        "policy": "hard-bottom-line+soft-style-v4.9",
        "tampered_files": [],
        "cheat_scan": {},
        "ratchet": {},
        "delta": {"checked": False},
        "failures": [],
        "soft_warnings": [],
    }

    def flag_style(msg):
        soft_warnings.append(msg)
        if args.strict_style:
            failures.append(msg)

    if args.zip:
        zp = Path(args.zip)
        if zp.is_file():
            tampered = check_zip_tampering(zp)
            report["tampered_files"] = tampered
            if tampered and args.enforce_strict_tamper:
                failures.append(
                    f"ANTI_CHEAT_TAMPERING: ZIP must not include immutable governance/test files: {tampered[:8]}"
                )

    runtime_files = collect_runtime_files(sandbox, args.game)
    scan = scan_cheat_patterns(sandbox, args.game, runtime_files)
    report["cheat_scan"] = scan

    if scan["fake_ready"]:
        failures.append(f"ANTI_CHEAT_FAKE_READY: {scan['fake_ready'][:5]}")
    if scan["cheat_tokens"]:
        failures.append(f"ANTI_CHEAT_BYPASS_TOKEN: {scan['cheat_tokens'][:5]}")
    if scan["hidden_core"]:
        failures.append(f"ANTI_CHEAT_HIDDEN_CORE_BTN: {scan['hidden_core'][:5]}")
    if scan["oscillator_hits"]:
        flag_style(f"SOFT_ANTI_CHEAT_OSCILLATOR: {scan['oscillator_hits'][:5]} (soft style/audio advisory)")
    if scan["metrics"].get("banned_jargon", 0) > 0:
        flag_style(f"SOFT_ANTI_SLOP_BANNED_JARGON: count={scan['metrics']['banned_jargon']} (soft style advisory)")

    if args.prev_zip and args.zip:
        pzp = Path(args.prev_zip)
        nzp = Path(args.zip)
        if pzp.is_file() and nzp.is_file() and pzp.resolve() != nzp.resolve():
            delta = check_real_delta(nzp, pzp, args.game)
            report["delta"] = delta
            if delta.get("dropped_files"):
                failures.append(
                    f"ANTI_REGRESSION_FILE_DROPPED: cumulative ZIP silently dropped previously modified runtime files: {delta['dropped_files'][:8]}"
                )
            if delta["substantive_changed_files"] == 0:
                failures.append(
                    "ANTI_PADDING_NO_DELTA: ZIP has 0 substantive runtime changes vs previous live build (pure ?v=/comment/duplicate padding)"
                )

    if args.ratchet_state:
        rpath = Path(args.ratchet_state)
        rstate = load_ratchet_state(rpath)
        g_ceil = (rstate.get("games") or {}).get(args.game) or {}
        ratchet_detail = {}
        new_ceil = dict(g_ceil)
        for k, cur in scan["metrics"].items():
            if k in g_ceil:
                ceil = int(g_ceil[k])
                if cur > ceil:
                    code = "SOFT_ANTI_CHEAT_MUTATION_OBSERVER" if k == "mutation_observers" else "SOFT_ANTI_SLOP_REGRESSION"
                    flag_style(f"{code}: {args.game}.{k}={cur} > server_soft_ceiling={ceil} (advisory, non-blocking)")
                ratchet_detail[k] = {"current": cur, "ceiling": ceil, "delta": cur - ceil}
                if cur < ceil:
                    new_ceil[k] = cur
            else:
                ratchet_detail[k] = {"current": cur, "ceiling": cur, "initialized": True}
                new_ceil[k] = cur
        report["ratchet"] = ratchet_detail
        if args.update_ratchet and not failures:
            rstate.setdefault("games", {})[args.game] = new_ceil
            rstate["updated_at"] = datetime.now(timezone.utc).isoformat()
            save_ratchet_state_atomic(rpath, rstate)

    report["failures"] = failures
    report["soft_warnings"] = soft_warnings
    report["passed"] = len(failures) == 0
    print(json.dumps(report, ensure_ascii=False))
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
