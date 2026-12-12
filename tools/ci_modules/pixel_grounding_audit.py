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

def run_pixel_geometry_grounding_audit(repo_root: Path) -> dict:
    """Hard Gate: Pure-Python pixel-geometry mobile grounding audit (no Chromium).
    Measures background floor horizon (assets/dd_bg/bg_*.webp), 4k sprite bottom transparent
    alpha padding (assets/dd_heroes/4k/*.webp), and mobile CSS offsets in index.html & dd_dd_rig_engine.js.
    """
    import re as _re
    try:
        from PIL import Image as _PILImage
    except Exception as exc:
        return {"passed": False, "checks_ok": [], "failures": [f"pixel_grounding_pil_missing:{exc}"]}

    bg_files = sorted((repo_root / "assets" / "dd_bg").glob("bg_*.webp"))
    sp_files = sorted((repo_root / "assets" / "dd_heroes" / "4k").glob("*.webp"))
    if not bg_files or not sp_files:
        return {"passed": False, "checks_ok": [], "failures": [f"pixel_grounding_assets_missing(bg={len(bg_files)},sp={len(sp_files)})"]}

    sp_pads = []
    for sp in sp_files:
        with _PILImage.open(sp) as im:
            rgba = im.convert("RGBA")
            w, h = rgba.size
            bbox = rgba.getchannel("A").getbbox()
            pad_pct = ((h - bbox[3]) / h * 100.0) if bbox else 100.0
            sp_pads.append(round(pad_pct, 2))
    max_pad_pct = max(sp_pads)
    avg_pad_pct = round(sum(sp_pads) / len(sp_pads), 2)

    bg_floor_pcts = []
    for bg in bg_files:
        with _PILImage.open(bg) as im:
            rgb = im.convert("RGB")
            w, h = rgb.size
            px = rgb.load()
            step_x = max(1, w // 48)
            row_lum = []
            for y in range(int(h * 0.55), h, 2):
                s = 0.0; c = 0
                for x in range(0, w, step_x):
                    r, g, b = px[x, y]
                    s += 0.299 * r + 0.587 * g + 0.114 * b
                    c += 1
                row_lum.append((y, s / max(1, c)))
            best_y, best_d = int(h * 0.85), -1.0
            for i in range(1, len(row_lum) - 1):
                y = row_lum[i][0]
                if y < h * 0.60 or y > h * 0.94:
                    continue
                d = abs(row_lum[i + 1][1] - row_lum[i - 1][1])
                if d > best_d:
                    best_d = d
                    best_y = y
            bg_floor_pcts.append(round((h - best_y) / h * 100.0, 1))
    min_floor_pct = min(bg_floor_pcts)
    avg_floor_pct = round(sum(bg_floor_pcts) / len(bg_floor_pcts), 1)

    idx_html = (repo_root / "chibi-dungeon" / "index.html").read_text(encoding="utf-8", errors="replace") + "\n" + (repo_root / "chibi-dungeon" / "dd_rpg" / "dd_base.css").read_text(encoding="utf-8", errors="replace")
    rig_js = (repo_root / "chibi-dungeon" / "dd_rpg" / "dd_dd_rig_engine.js").read_text(encoding="utf-8", errors="replace")

    # Parse mobile #stageFloor bottom values across all mobile media queries
    m900 = _re.search(r"@media\s*\(max-width:\s*900px\)[\s\S]{0,2500}?#stageFloor\s*\{[^}]*?bottom:\s*(\d+(?:\.\d+)?)px", idx_html)
    m960 = _re.search(r"@media\s*\(max-width:\s*960px\)\s*and\s*\(max-height:\s*500px\)[\s\S]{0,4000}?#stageFloor\s*\{[^}]*?bottom:\s*(\d+(?:\.\d+)?)px", idx_html)
    m480 = _re.search(r"@media\s*\(max-width:\s*480px\)\s*and\s*\(max-height:\s*720px\)[\s\S]{0,1800}?#stageFloor\s*\{[^}]*?bottom:\s*(\d+(?:\.\d+)?)px", idx_html)
    m_bg_bot = bool(_re.search(r"@media\s*\(max-width:\s*900px\)[\s\S]{0,1500}?#stageBg\s*\{[^}]*?background-position:\s*0px\s+bottom", idx_html))
    m_sw = _re.search(r"@media\s*\(max-width:\s*900px\)[\s\S]{0,3000}?\.unit-sprite-wrap\s*\{[^}]*?margin-bottom:\s*(-?\d+(?:\.\d+)?)px", idx_html)

    b900 = float(m900.group(1)) if m900 else 99.0
    b960 = float(m960.group(1)) if m960 else 99.0
    b480 = float(m480.group(1)) if m480 else 99.0
    sw_mb = float(m_sw.group(1)) if m_sw else 0.0

    rig_keypose_bot = "object-position:center bottom" in rig_js or "object-position: center bottom" in rig_js
    rig_walk_y = "translateY(6%)" in rig_js or "translateY(5%)" in rig_js or "translateY(4%)" in rig_js

    # Real DOM rect grounding measurement via Chromium entering real dungeon combat (ZERO fake DOM injection)
    real_dom_rect_grounding = None
    _srv = None
    try:
        from playwright.sync_api import sync_playwright as _spw
        from chibi_ci_playwright import start_static_server, _launch_chromium, _enter_real_mobile_combat
        _srv, _srv_port = start_static_server()
        _live_url = f"http://127.0.0.1:{_srv_port}/chibi-dungeon/index.html"
        _file_url = (repo_root / "chibi-dungeon" / "index.html").resolve().as_uri()
        with _spw() as _pw:
            _br = _launch_chromium(_pw)
            _pg_p = _br.new_page(viewport={"width": 375, "height": 812}, is_mobile=True, has_touch=True)
            try:
                _pg_p.goto(_live_url, wait_until="domcontentloaded", timeout=15000)
            except Exception as _nav_exc:
                if "ERR_BLOCKED_BY_ADMINISTRATOR" in str(_nav_exc):
                    _pg_p.close()
                    _pg_p = _br.new_page(viewport={"width": 375, "height": 812}, is_mobile=True, has_touch=True)
                    _pg_p.goto(_file_url, wait_until="domcontentloaded", timeout=20000)
                else:
                    raise
            _enter_real_mobile_combat(_pg_p, want_boss=False)
            real_dom_rect_grounding = _pg_p.evaluate(r"""() => {
              const dv = document.getElementById('dungeonView');
              if (!dv || dv.classList.contains('hidden')) return null;
              const stg = document.getElementById('stageBg') || document.querySelector('.combat-stage');
              const flr = document.getElementById('stageFloor');
              const sp = flr ? flr.querySelector('#heroFormation .dd-unit .unit-sprite-wrap') : null;
              const sR = stg ? stg.getBoundingClientRect() : null;
              const fR = flr ? flr.getBoundingClientRect() : null;
              const spR = sp ? sp.getBoundingClientRect() : null;
              return {
                stageH: sR ? Math.round(sR.height) : 0,
                spriteH: spR ? Math.round(spR.height) : 0,
                footAboveStageBottom: (sR && spR) ? Math.round(sR.bottom - spR.bottom) : 999,
                floorOffsetPx: (sR && fR) ? Math.round(sR.bottom - fR.bottom) : 999
              };
            }""")
            _pg_p.close()
            _br.close()
    except Exception as _rect_exc:
        print(f"[CI-GROUNDING-WARN] {_rect_exc}", file=sys.stderr)
        real_dom_rect_grounding = None
    finally:
        if _srv is not None:
            try:
                _srv.shutdown()
            except Exception:
                pass

    if real_dom_rect_grounding and real_dom_rect_grounding.get("stageH", 0) > 0 and real_dom_rect_grounding.get("spriteH", 0) > 0:
        _stg_h = float(real_dom_rect_grounding["stageH"])
        _spr_h = float(real_dom_rect_grounding["spriteH"])
        sprite_alpha_px = round(_spr_h * (max_pad_pct / 100.0), 1)
        effective_foot_px = round(float(real_dom_rect_grounding["footAboveStageBottom"]) + sprite_alpha_px, 1)
        floor_band_px = round(_stg_h * (avg_floor_pct / 100.0), 1)
    else:
        return {"passed": False, "checks_ok": [], "failures": ["pixel_grounding_real_dom_rect_unavailable"]}

    fails = []
    if max_pad_pct > 6.0:
        fails.append(f"sprite_bottom_pad_too_high({max_pad_pct}%)")
    if max(b900, b960, b480) > 8.0:
        fails.append(f"mobile_stageFloor_bottom_too_high(b900={b900},b960={b960},b480={b480})")
    if not m_bg_bot:
        fails.append("mobile_stageBg_missing_0px_bottom")
    if not rig_keypose_bot or not rig_walk_y:
        fails.append(f"rig_grounding_css_missing(keypose={rig_keypose_bot},walkY={rig_walk_y})")
    if effective_foot_px > max(32.0, floor_band_px):
        fails.append(f"effective_foot_floating(foot={effective_foot_px}px>band={floor_band_px}px)")

    return {
        "passed": len(fails) == 0,
        "bg_count": len(bg_files),
        "sprite_count": len(sp_files),
        "avg_sprite_pad_pct": avg_pad_pct,
        "max_sprite_pad_pct": max_pad_pct,
        "min_bg_floor_pct": min_floor_pct,
        "avg_bg_floor_pct": avg_floor_pct,
        "stage_floor_bottom_px": {"m900": b900, "m960": b960, "m480": b480},
        "effective_foot_px": effective_foot_px,
        "floor_band_px": floor_band_px,
        "checks_ok": [] if fails else [f"pixel_geometry_mobile_grounding_ok(foot={effective_foot_px}px<=band={floor_band_px}px,pad={max_pad_pct}%)"],
        "failures": fails,
    }


