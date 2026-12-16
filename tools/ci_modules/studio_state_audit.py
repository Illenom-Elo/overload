import subprocess as _c1_subprocess
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]

def run_studio_state_metadata_audit(repo_root: Path, expected_contracts_total: int, expected_static_contracts: int | None = None) -> dict:
    """Hard Gate: Verify studio_state.json metadata (last_round, contracts_total, latest_zip)
    is strictly self-consistent and matches live CI contract count.
    """
    st_path = repo_root / "chibi-dungeon" / "qa_baseline" / "studio_state.json"
    if not st_path.exists():
        return {"passed": False, "checks_ok": [], "failures": ["studio_state_missing"]}
    try:
        st = json.loads(st_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return {"passed": False, "checks_ok": [], "failures": [f"studio_state_parse_error:{exc}"]}
    fails = []
    last_round = str(st.get("last_round") or "").strip()
    latest_zip = str(st.get("latest_zip") or "").strip()
    contracts_total = st.get("contracts_total")
    if not last_round:
        fails.append("missing_last_round")
    if not latest_zip:
        fails.append("missing_latest_zip")
    if not isinstance(contracts_total, int) or contracts_total != expected_contracts_total:
        fails.append(f"contracts_total_mismatch(state={contracts_total},live={expected_contracts_total})")
    if last_round and latest_zip and last_round.lower() not in latest_zip.lower():
        fails.append(f"round_not_in_zip(last_round={last_round},latest_zip={latest_zip})")
    if isinstance(contracts_total, int) and latest_zip and f"{contracts_total}contracts" not in latest_zip:
        fails.append(f"contracts_not_in_zip(contracts_total={contracts_total},latest_zip={latest_zip})")
    cum_zip = str(st.get("cumulative_zip") or "").strip()
    if cum_zip and latest_zip and cum_zip != latest_zip:
        fails.append(f"cumulative_zip_mismatch(cum={cum_zip},latest={latest_zip})")
    latest_round = str(st.get("latest_round") or "").strip()
    if latest_round and last_round and latest_round != last_round:
        fails.append(f"latest_round_mismatch(last={last_round},latest={latest_round})")
    # Full-field consistency check across studio_state.json, HEAD, index.html lines & open_defects
    for _alias_r in ("current_round", "last_round_id"):
        if _alias_r in st and str(st.get(_alias_r) or "").strip() != last_round:
            fails.append(f"{_alias_r}_mismatch(val={st.get(_alias_r)},last={last_round})")
    for _alias_c in ("m4_contracts_ok", "ci_contracts_total", "contracts_ok", "last_contracts_ok"):
        if _alias_c in st and st.get(_alias_c) != expected_contracts_total:
            fails.append(f"{_alias_c}_mismatch(val={st.get(_alias_c)},live={expected_contracts_total})")
    for _alias_z in ("last_zip", "latest_deliverable_zip"):
        if _alias_z in st and str(st.get(_alias_z) or "").strip() != latest_zip:
            fails.append(f"{_alias_z}_mismatch(val={st.get(_alias_z)},latest={latest_zip})")
    live_idx_lines = len((repo_root / "chibi-dungeon" / "index.html").read_text(encoding="utf-8").splitlines())
    _lci_chk = st.get("latest_ci") if isinstance(st.get("latest_ci"), dict) else {}
    _lci_ct = _lci_chk.get("contracts_total")
    _lci_m4 = _lci_chk.get("m4_contracts_ok")
    _lci_rnd = str(_lci_chk.get("round") or "").strip()
    if _lci_rnd and last_round and _lci_rnd != last_round:
        fails.append(f"latest_ci_round_mismatch(latest_ci={_lci_rnd},last={last_round})")
    if _lci_ct is not None and _lci_ct != expected_contracts_total:
        fails.append(f"latest_ci_contracts_total_mismatch(latest_ci={_lci_ct},live={expected_contracts_total})")
    if _lci_m4 is not None and _lci_m4 != expected_contracts_total:
        fails.append(f"latest_ci_m4_contracts_ok_mismatch(m4={_lci_m4},live={expected_contracts_total})")
    # Hard Gate 1 (R118): 5-key strict ZIP lockstep across top-level and latest_ci
    _zip_5keys = {
        "top.latest_zip": str(st.get("latest_zip") or "").strip(),
        "top.last_zip": str(st.get("last_zip") or "").strip(),
        "top.cumulative_zip": str(st.get("cumulative_zip") or "").strip(),
        "latest_ci.zip": str(_lci_chk.get("zip") or "").strip(),
        "latest_ci.latest_zip": str(_lci_chk.get("latest_zip") or "").strip(),
    }
    _zip_missing = [k for k, v in _zip_5keys.items() if not v]
    if _zip_missing:
        fails.append(f"zip_5key_missing({','.join(_zip_missing)})")
    elif len(set(_zip_5keys.values())) != 1:
        fails.append(f"zip_5key_lockstep_mismatch({_zip_5keys})")
    # Hard Gate 2 (R118): Zero sandbox paths & unfallback hardcoded chromium binary in chibi tools scripts
    _forbid_sandbox = "/" + "working_dir/"
    _forbid_chromium = "/usr/bin/" + "chromium"
    _tools_dir = repo_root / "tools"
    _exempt_tools = {"survivor_ci_playwright.py", "balance_audit.py"}
    if _tools_dir.is_dir():
        for _fp in sorted(_tools_dir.rglob("*")):
            if not _fp.is_file() or _fp.suffix not in (".py", ".js"):
                continue
            if "__pycache__" in _fp.parts or _fp.name in _exempt_tools:
                continue
            try:
                _src = _fp.read_text(encoding="utf-8", errors="ignore")
            except Exception:
                continue
            _rel = str(_fp.relative_to(repo_root))
            if _forbid_sandbox in _src:
                fails.append(f"tools_portability_sandbox_path({_rel})")
            if _forbid_chromium in _src:
                fails.append(f"tools_portability_hardcoded_chromium({_rel})")
    # Hard Gate 3 (R118): Truthful static_contracts_count (238) vs total CI checks (274 = static + runtime)
    if expected_static_contracts is not None:
        _lci_sc = _lci_chk.get("static_contracts_count")
        if _lci_sc != expected_static_contracts:
            fails.append(f"latest_ci_static_contracts_count_mismatch(state={_lci_sc},live_static={expected_static_contracts})")
        if "static_contracts_count" in st and st.get("static_contracts_count") != expected_static_contracts:
            fails.append(f"top_static_contracts_count_mismatch(state={st.get('static_contracts_count')},live_static={expected_static_contracts})")
    if st.get("index_html_lines") != live_idx_lines:
        fails.append(f"index_html_lines_mismatch(state={st.get('index_html_lines')},live={live_idx_lines})")
    # Verify open_defects strictly matches all unclosed items in redteam_defects
    rt_list = st.get("redteam_defects") or []
    unclosed_rt = sorted(
        str(d.get("id") or "") for d in rt_list
        if isinstance(d, dict) and str(d.get("status") or "").lower() not in ("fixed", "closed", "resolved", "verified")
    )
    open_defs = sorted(str(x.get("id") if isinstance(x, dict) else x) for x in (st.get("open_defects") or []))
    if unclosed_rt != open_defs:
        fails.append(f"open_defects_mismatch(open={open_defs},unclosed_rt={unclosed_rt})")
    # Verify base_commit matches git HEAD short SHA (accepting recorded remote_baseline or local_base_commit)
    try:
        head_sha = _c1_subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=str(repo_root), capture_output=True, text=True, timeout=5).stdout.strip()
        allowed_bases = {str(st.get(k) or "").strip() for k in ("base_commit", "remote_baseline", "local_base_commit") if str(st.get(k) or "").strip()}
        if head_sha and allowed_bases and head_sha not in allowed_bases:
            fails.append(f"base_commit_mismatch(state={st.get('base_commit')},allowed={sorted(allowed_bases)},head={head_sha})")
    except Exception:
        pass
    # M1_R42 Live Fail-Closed Deep Ledger Cross-Check: studio_state.json vs latest_report.json
    rep_path = repo_root / "chibi-dungeon" / "qa_baseline" / "latest_report.json"
    if not rep_path.exists():
        fails.append("deep_sync_latest_report_missing")
    else:
        try:
            rep = json.loads(rep_path.read_text(encoding="utf-8"))
            rep_m5 = rep.get("audit_5dim")
            rep_chks = (rep_m5.get("checks_ok") if isinstance(rep_m5, dict) else None)
            rep_dim1 = (rep_m5.get("dim1") if isinstance(rep_m5, dict) else None)
            rep_cs = ((rep_m5.get("m1_card1") or {}).get("craftScores") if isinstance(rep_m5, dict) else None)
            rep_dim5 = (rep_m5.get("dim5") if isinstance(rep_m5, dict) else None)
            if not (isinstance(rep_m5, dict) and isinstance(rep_chks, list) and isinstance(rep_dim1, dict) and isinstance(rep_cs, dict) and rep_cs and isinstance(rep_dim5, dict) and rep_dim5):
                fails.append("deep_sync_report_audit_5dim_missing")
            else:
                if len(rep_chks) != 31:
                    fails.append(f"deep_sync_report_checks_count(got={len(rep_chks)},want=31)")
                rep_d1_sig = (
                    (rep_dim1.get("apprentice") or {}).get("winPct"),
                    (rep_dim1.get("veteran") or {}).get("winPct"),
                    (rep_dim1.get("champion") or {}).get("winPct"),
                    (rep_dim1.get("darkest") or {}).get("winPct"),
                    rep_dim1.get("monotonic"),
                    rep_dim1.get("rngMax"),
                )
                for label, snap in (("latest_ci.audit_5dim", (st.get("latest_ci") or {}).get("audit_5dim")), ("last_audit_5dim", st.get("last_audit_5dim"))):
                    if not isinstance(snap, dict):
                        fails.append(f"deep_sync_missing({label})")
                        continue
                    s_chks = snap.get("checks_ok")
                    if not isinstance(s_chks, list) or len(s_chks) != 31 or s_chks != rep_chks:
                        fails.append(f"deep_sync_checks_mismatch({label}={len(s_chks) if isinstance(s_chks, list) else None},rep={len(rep_chks)})")
                    s_d1 = snap.get("dim1") or {}
                    s_d1_sig = (
                        (s_d1.get("apprentice") or {}).get("winPct"),
                        (s_d1.get("veteran") or {}).get("winPct"),
                        (s_d1.get("champion") or {}).get("winPct"),
                        (s_d1.get("darkest") or {}).get("winPct"),
                        s_d1.get("monotonic"),
                        s_d1.get("rngMax"),
                    )
                    if s_d1_sig != rep_d1_sig:
                        fails.append(f"deep_sync_dim1_mismatch({label}={s_d1_sig},rep={rep_d1_sig})")
                    if (snap.get("m1_card1") or {}).get("craftScores") != rep_cs:
                        fails.append(f"deep_sync_craft_mismatch({label})")
                    if snap.get("dim5") != rep_dim5:
                        fails.append(f"deep_sync_dim5_mismatch({label})")
            rep_m7 = rep.get("audit_pixel_grounding")
            if not isinstance(rep_m7, dict) or rep_m7.get("effective_foot_px") is None or rep_m7.get("floor_band_px") is None:
                fails.append("deep_sync_report_pixel_grounding_missing")
            else:
                st_m7 = (st.get("latest_ci") or {}).get("audit_pixel_grounding")
                if not isinstance(st_m7, dict):
                    fails.append("deep_sync_missing(latest_ci.audit_pixel_grounding)")
                else:
                    if st_m7.get("effective_foot_px") != rep_m7.get("effective_foot_px") or st_m7.get("floor_band_px") != rep_m7.get("floor_band_px"):
                        fails.append(
                            f"deep_sync_pixel_grounding_mismatch("
                            f"state={st_m7.get('effective_foot_px')}/{st_m7.get('floor_band_px')},"
                            f"rep={rep_m7.get('effective_foot_px')}/{rep_m7.get('floor_band_px')})"
                        )
        except Exception as _exc:
            fails.append(f"deep_sync_parse_err({_exc})")
    return {
        "passed": len(fails) == 0,
        "last_round": last_round,
        "contracts_total": contracts_total,
        "latest_zip": latest_zip,
        "expected_contracts_total": expected_contracts_total,
        "expected_static_contracts": expected_static_contracts,
        "index_html_lines": live_idx_lines,
        "checks_ok": [] if fails else [f"studio_state_metadata_sync_ok(round={last_round},contracts={contracts_total},zip={latest_zip})"],
        "failures": fails,
    }


