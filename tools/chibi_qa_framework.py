#!/usr/bin/env python3
"""
Overload Chibi-Dungeon — 4-Module Automated QA & Visual-Interception Framework (Two-Tier Andon).

Two-Tier Andon Governance:
  - Level 1 (--report-only, DEFAULT when invoked from chibi_ci_playwright.py):
    Collects full 4-module baseline telemetry + up to 6 viewport screenshots into
    qa_framework_report.json without blocking CI/autopilot on uncalibrated thresholds.
  - Level 2 (--strict):
    Blocking Andon gate; exits non-zero on any module failure once real Edge baselines
    confirm zero false positives.
  - --static-only:
    Fast offline verification of Module 3 (pixel assets) & Module 4 (static contracts).

Modules:
  1. Full-Page DOM Geometry & Mobile Ergonomics (390x844 + 1440x900)
  2. Combat Spatial Anchor, VFX & Z-Index Telemetry
  3. Pixel-Level Asset Inspection + Live Animation Anti-Deformation Gate
  4. State Loop, Reload Persistence & Static Contract Audit
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional

ROOT = Path(__file__).resolve().parent.parent
CHIBI_DIR = ROOT / "chibi-dungeon"
DD_RPG_DIR = CHIBI_DIR / "dd_rpg"
RIG_HERO_DIR = ROOT / "assets" / "dd_heroes" / "rig_parts"


# =============================================================================
# MODULE 3 (STATIC PIXEL AUDIT) + MODULE 4 (STATIC CONTRACT AUDIT)
# =============================================================================
def audit_rig_pixels() -> Dict[str, Any]:
    """Pixel-level audit of chibi rig & walk WebP assets: size <= 90KB, green spill < 0.8%, no hard-box clip."""
    failures: List[str] = []
    checks_ok: List[str] = []
    try:
        from PIL import Image
    except ImportError:
        return {"passed": True, "checks_ok": ["pil_not_installed_skipped"], "failures": []}

    pose_files = sorted(RIG_HERO_DIR.glob("pose_*.webp")) if RIG_HERO_DIR.exists() else []
    walk_files = [p for p in pose_files if "_walk_" in p.name]
    if not walk_files:
        checks_ok.append("walk_webp_pending_phase4")
    if not pose_files:
        checks_ok.append("rig_parts_dir_empty_skipped")
        return {"passed": True, "checks_ok": checks_ok, "failures": failures}

    for wp in pose_files:
        kb = wp.stat().st_size / 1024.0
        if kb > 90.0:
            failures.append(f"asset_too_heavy:{wp.name}={kb:.1f}KB>90KB")
            continue
        im = Image.open(wp).convert("RGBA")
        w, h = im.size
        px = im.load()

        spill_cnt = 0
        vis_cnt = 0
        top_edge_vis = 0
        left_edge_vis = 0
        right_edge_vis = 0
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a > 25:
                    vis_cnt += 1
                    is_fringe = (a < 230) or (
                        (x > 0 and px[x - 1, y][3] < 25)
                        or (x < w - 1 and px[x + 1, y][3] < 25)
                        or (y > 0 and px[x, y - 1][3] < 25)
                        or (y < h - 1 and px[x, y + 1][3] < 25)
                    )
                    if is_fringe and g > r + 35 and g > b + 35 and g > 95:
                        spill_cnt += 1
                    if y == 0:
                        top_edge_vis += 1
                    if x == 0:
                        left_edge_vis += 1
                    if x == w - 1:
                        right_edge_vis += 1

        spill_ratio = spill_cnt / max(1, vis_cnt)
        if spill_ratio > 0.008:
            failures.append(f"green_fringe_spill:{wp.name}={spill_ratio*100:.2f}%")
        if top_edge_vis > w * 0.25 or left_edge_vis > h * 0.25 or right_edge_vis > h * 0.25:
            failures.append(
                f"hard_box_edge_clip:{wp.name}(top={top_edge_vis},L={left_edge_vis},R={right_edge_vis})"
            )
        checks_ok.append(f"pixel_ok:{wp.name}({kb:.1f}KB,spill={spill_ratio*100:.3f}%)")

    return {"passed": len(failures) == 0, "checks_ok": checks_ok, "failures": failures}


def audit_static_contracts() -> Dict[str, Any]:
    """Static architecture & contract audit: invariants, 15x5 evo zero-collision, 36/36 sets, feedback, save guard."""
    failures: List[str] = []
    checks_ok: List[str] = []

    idx_path = CHIBI_DIR / "index.html"
    idx_txt = idx_path.read_text(encoding="utf-8")
    for _sp in [DD_RPG_DIR / "dd_app_core_state.js", DD_RPG_DIR / "dd_app_dungeon_map.js", DD_RPG_DIR / "dd_app_combat_hud.js"]:
        if _sp.exists():
            idx_txt += "\n" + _sp.read_text(encoding="utf-8")
    idx_lines = len(idx_path.read_text(encoding="utf-8").splitlines())
    if idx_lines > 10100:
        failures.append(f"index_html_lines_exceeded:{idx_lines}>10100")
    else:
        checks_ok.append(f"index_html_lines={idx_lines}")

    bf_css_cnt = len(re.findall(r"backdrop-filter\s*:", idx_txt))
    if bf_css_cnt > 0:
        failures.append(f"backdrop_filter_css_found:{bf_css_cnt}")
    else:
        checks_ok.append("backdrop_filter_css=0")

    chibi_svg_lines = len((DD_RPG_DIR / "dd_chibi_svg.js").read_text(encoding="utf-8").splitlines())
    if chibi_svg_lines > 200:
        failures.append(f"dd_chibi_svg_lines_exceeded:{chibi_svg_lines}>200")
    else:
        checks_ok.append(f"dd_chibi_svg_lines={chibi_svg_lines}")

    mo_hits: List[str] = []
    top_util_hits: List[str] = []
    for js_file in sorted(DD_RPG_DIR.glob("*.js")):
        txt = js_file.read_text(encoding="utf-8")
        if "new MutationObserver" in txt:
            mo_hits.append(js_file.name)
        if "ddTopUtilBar" in txt:
            top_util_hits.append(js_file.name)
    if mo_hits:
        failures.append(f"mutation_observer_forbidden:{mo_hits}")
    else:
        checks_ok.append("mutation_observer=0")

    if top_util_hits:
        failures.append(f"standalone_top_util_bar_residual:{top_util_hits}")
    else:
        checks_ok.append("ddTopUtilBar=0")

    if "chibi4kLeapLeg" in idx_txt:
        failures.append("chibi4kLeapLeg_residual")
    else:
        checks_ok.append("chibi4kLeapLeg=0")

    rig_txt = (DD_RPG_DIR / "dd_dd_rig_engine.js").read_text(encoding="utf-8")
    if ":not(.dd-rig-walk-frame)" in rig_txt and ".dd-unit.clash-attacker .dd-rig-walk-layer" in rig_txt:
        checks_ok.append("walk_clash_isolation_ok")
    else:
        failures.append("walk_clash_opacity_leak_risk")

    ux_txt = (DD_RPG_DIR / "dd_sanctuary_ux.js").read_text(encoding="utf-8")
    if (
        "#btnBsOpenEquip" in ux_txt
        and "[data-wear]" in ux_txt
        and "#btnAutoEquipSet" in ux_txt
        and "closest('[data-set-id]')" in idx_txt
        and "it.infusedSetId" in idx_txt
    ):
        checks_ok.append("paperdoll_set_sync_wired_ok")
    else:
        failures.append("paperdoll_set_sync_wiring_gap")

    bs_section = idx_txt.split("function renderBlacksmith()")[1][:18000] if "function renderBlacksmith()" in idx_txt else ""
    if "深渊腐化" in bs_section:
        failures.append("blacksmith_corruption_ui_residual")
    else:
        checks_ok.append("blacksmith_corruption_ui=0")

    fb_src = (DD_RPG_DIR / "dd_feedback_reporter.js").read_text(encoding="utf-8")
    m_kind = re.search(r"ALLOWED_KINDS\s*=\s*(?:Object\.freeze\()?\s*\[([^\]]+)\]", fb_src)
    first_kind = m_kind.group(1).split(",")[0].strip().strip("'\"") if m_kind else "auto_error"

    node_script = r"""
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = process.argv[1];
const kind = process.argv[2];

const _mkEl = () => ({ style: {}, classList: { add(){}, remove(){}, toggle(){return false;}, contains(){return false;} }, setAttribute(){}, getAttribute(){return '';}, appendChild(){}, insertBefore(){}, querySelectorAll(){return [];}, querySelector(){return null;}, addEventListener(){}, innerHTML: '', textContent: '' });
const _doc = { readyState: 'complete', head: _mkEl(), body: _mkEl(), documentElement: _mkEl(), createElement: _mkEl, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
const _ls = { _m: {}, getItem(k){return this._m[k]||null;}, setItem(k,v){this._m[k]=String(v);}, removeItem(k){delete this._m[k];} };
const ctx = { window: {}, globalThis: {}, document: _doc, localStorage: _ls, setTimeout: () => 0, clearTimeout: () => {}, console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Set, Map, parseInt, parseFloat, isNaN, isFinite, navigator: { userAgent: 'QA' }, location: { href: 'http://localhost/' } };
ctx.window = ctx; ctx.globalThis = ctx;

for (const f of ['dd_event_bus.js','dd_heroes_db.js','dd_equipment_db.js','dd_skill_evolution.js','dd_feedback_reporter.js','dd_save_guard.js','dd_dd_rig_engine.js','dd_sanctuary_ux.js','dd_combat_tooltip.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg', f), 'utf8'), ctx, { filename: f });
}
const out = { failures: [], ok: [] };

// 1) Feedback game field
const fb = ctx.DDFeedback && ctx.DDFeedback.sanitizePayload ? ctx.DDFeedback.sanitizePayload({ kind, category: 'Bug/卡顿', message: 'qa static contract' }) : null;
if (!fb || fb.game !== 'chibi-dungeon') out.failures.push('feedback_missing_game_field');
else out.ok.push('feedback_game=chibi-dungeon');

// 2) SaveGuard real migrateAndRepairSave gear-HP preservation + 200x fuzz (zero fallback)
if (!ctx.DDSaveGuard || typeof ctx.DDSaveGuard.migrateAndRepairSave !== 'function') {
  out.failures.push('save_guard_migrate_fn_missing');
} else {
  const sample = { saveId: 'qa_sg', week: 5, gold: 500, roster: [{ uid: 'h1', id: 'gpt_dragon', hp: 75, stats: { maxHp: 45 } }], _integrity: { sig: 'abc' } };
  const gRes = ctx.DDSaveGuard.migrateAndRepairSave(JSON.parse(JSON.stringify(sample)));
  const stOut = gRes && gRes.state;
  if (stOut && stOut.roster && stOut.roster[0] && stOut.roster[0].hp === 75 && stOut.roster[0].stats.maxHp === 45) {
    let fuzzOk = true;
    for (let fi = 0; fi < 200; fi++) {
      try {
        ctx.DDSaveGuard.migrateAndRepairSave({ roster: fi % 3 === 0 ? null : [{ hp: fi * 10 - 50, stats: { maxHp: 40 } }], gold: fi % 5 === 0 ? 'bad' : fi * 10 });
      } catch (_) { fuzzOk = false; break; }
    }
    if (fuzzOk) out.ok.push('save_guard_real_migrate_hp=75_fuzz200=ok');
    else out.failures.push('save_guard_fuzz200_crashed');
  } else {
    out.failures.push('save_guard_clamped_gear_hp:' + JSON.stringify(stOut && stOut.roster && stOut.roster[0]));
  }
}

// 3) 15x5 = 75 skill evo zero same-hero doctrine collisions
const evo = ctx.DDSkillEvolution;
const heroes = ctx.DD_HEROES || [];
let totalBranches = 0;
let collisions = 0;
for (const h of heroes) {
  const docs = evo && evo.resolveHeroStage1Doctrines ? evo.resolveHeroStage1Doctrines(h.id) : [];
  if (docs.length !== 5) {
    out.failures.push('evo_branch_count_mismatch:' + h.id + '=' + docs.length);
    continue;
  }
  const uniq = new Set(docs.map(d => (typeof d === 'string' ? d : (d && (d.doctrine || d.id || d.key)) || '')));
  if (uniq.size !== 5) collisions++;
  for (let i = 0; i < 5; i++) {
    const sp = evo.getStyleSpec ? evo.getStyleSpec(h.id, i, null) : null;
    if (sp && sp.zh) totalBranches++;
    else out.failures.push('evo_spec_missing:' + h.id + ':' + i);
  }
}
if (heroes.length === 15 && totalBranches === 75 && collisions === 0) out.ok.push('skill_evo=15x5(75,collisions=0)');
else out.failures.push('skill_evo_failed:' + heroes.length + '/' + totalBranches + '/col=' + collisions);

// 4) VERIFIED_CHIBI_POSES = 15
const poses = ctx.DDRigEngine && ctx.DDRigEngine.VERIFIED_CHIBI_POSES ? Object.keys(ctx.DDRigEngine.VERIFIED_CHIBI_POSES) : [];
if (poses.length === 15) out.ok.push('verified_chibi_poses=15');
else out.failures.push('verified_chibi_poses_mismatch:' + poses.length);

// 4b) VERIFIED_WALK_POSES >= 4 (Phase M1-1)
const wPoses = ctx.DDRigEngine && ctx.DDRigEngine.VERIFIED_WALK_POSES ? Object.keys(ctx.DDRigEngine.VERIFIED_WALK_POSES) : [];
if (wPoses.length >= 12) out.ok.push('verified_walk_poses=' + wPoses.length);
else out.failures.push('verified_walk_poses_lt12:' + wPoses.length);

// 5) Set preview 36/36
const sets = ctx.DD_SET_BY_ID ? Object.keys(ctx.DD_SET_BY_ID) : [];
let setOk = 0;
for (const sid of sets) {
  const html = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.formatSetPreviewHtml ? ctx.DDSanctuaryUX.formatSetPreviewHtml(sid, 2) : '';
  const tip = ctx.DDCombatTooltip && ctx.DDCombatTooltip.resolveSetTooltip ? ctx.DDCombatTooltip.resolveSetTooltip(sid) : null;
  if (html && html.includes('dd-set-preview-card') && tip && tip.label && tip.desc) setOk++;
}
if (sets.length >= 36 && setOk === sets.length) out.ok.push('set_preview=' + setOk + '/' + sets.length);
else out.failures.push('set_preview_incomplete:' + setOk + '/' + sets.length);

console.log(JSON.stringify(out));
"""
    proc = subprocess.run(
        ["node", "-e", node_script, str(ROOT), first_kind],
        capture_output=True,
        text=True,
        timeout=25,
    )
    if proc.returncode != 0:
        failures.append(f"node_contract_exec_failed:{proc.stderr.strip()[:240]}")
    else:
        data = json.loads(proc.stdout.strip())
        checks_ok.extend(data.get("ok", []))
        failures.extend(data.get("failures", []))

    return {"passed": len(failures) == 0, "checks_ok": checks_ok, "failures": failures}


# =============================================================================
# LIVE PLAYWRIGHT MODULES 1, 2, 3 (ANIMATION), 4 (RELOAD PERSISTENCE)
# =============================================================================
def _safe_shot(page: Any, artifacts_dir: Optional[Path], filename: str, shots: List[str]) -> None:
    if artifacts_dir is None:
        return
    try:
        artifacts_dir.mkdir(parents=True, exist_ok=True)
        out_p = artifacts_dir / filename
        page.screenshot(path=str(out_p), full_page=False)
        shots.append(filename)
    except Exception:
        pass


def run_qa_framework(
    browser: Any,
    url: str,
    artifacts_dir: Optional[Path] = None,
    report_only: bool = True,
) -> Dict[str, Any]:
    """Run all 4 QA & visual-interception modules in Playwright + static checks."""
    modules: Dict[str, Any] = {}
    all_failures: List[str] = []
    all_ok: List[str] = []
    screenshots: List[str] = []

    m3_px = audit_rig_pixels()
    m4_static = audit_static_contracts()

    m1_failures: List[str] = []
    m1_ok: List[str] = []
    m2_failures: List[str] = []
    m2_ok: List[str] = []
    m3_anim_failures: List[str] = []
    m3_anim_ok: List[str] = []
    m4_live_failures: List[str] = []
    m4_live_ok: List[str] = []

    for vp_name, vp_size, is_mob in [
        ("mobile_390x844", {"width": 390, "height": 844}, True),
        ("desktop_1440x900", {"width": 1440, "height": 900}, False),
    ]:
        ctx = browser.new_context(viewport=vp_size, is_mobile=is_mob, has_touch=is_mob)
        page = ctx.new_page()
        try:
            page.goto(url, wait_until="domcontentloaded", timeout=25000)
            page.wait_for_timeout(850)
            page.evaluate("() => { const b = document.getElementById('ddCoachSkip'); if (b) b.click(); }")
            page.wait_for_timeout(150)

            if is_mob:
                _safe_shot(page, artifacts_dir, "qa_mobile_hamlet.png", screenshots)

            # MODULE 1: Hamlet geometry, zero #ddTopUtilBar, button zero-overlap, screen ratios
            hamlet_geom = page.evaluate("""() => {
                const vw = window.innerWidth, vh = window.innerHeight;
                const topUtil = document.getElementById('ddTopUtilBar');
                const hdr = document.querySelector('.hamlet-header');
                const ftr = document.querySelector('.hamlet-footer');
                const hdrH = hdr ? hdr.getBoundingClientRect().height : 0;
                const ftrH = ftr ? ftr.getBoundingClientRect().height : 0;
                const mainRatio = Math.max(0, (vh - hdrH - ftrH) / vh);

                const overlays = [...document.querySelectorAll('body *')].filter(el => {
                    const cs = getComputedStyle(el);
                    if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
                    const r = el.getBoundingClientRect();
                    return r.width > 12 && r.height > 12 && r.width < vw * 0.9;
                });
                const btns = [...document.querySelectorAll('#hamletView button')].filter(el => {
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
                    const r = el.getBoundingClientRect();
                    return r.width > 10 && r.height > 10 && r.bottom > 0 && r.top < vh;
                });
                const overlaps = [];
                for (const b of btns) {
                    const br = b.getBoundingClientRect();
                    const bArea = br.width * br.height;
                    for (const ov of overlays) {
                        if (ov === b || ov.contains(b) || b.contains(ov)) continue;
                        const or = ov.getBoundingClientRect();
                        const ix = Math.max(0, Math.min(br.right, or.right) - Math.max(br.left, or.left));
                        const iy = Math.max(0, Math.min(br.bottom, or.bottom) - Math.max(br.top, or.top));
                        const ratio = (ix * iy) / Math.max(1, bArea);
                        if (ratio > 0.05) {
                            overlaps.push({ btn: b.id || b.className, ov: ov.id || ov.className, ratio: Math.round(ratio * 100) });
                        }
                    }
                }
                return {
                    hasStandaloneTopUtilBar: !!topUtil,
                    hdrPct: Math.round((hdrH / vh) * 100),
                    ftrPct: Math.round((ftrH / vh) * 100),
                    mainPct: Math.round(mainRatio * 100),
                    overlaps: overlaps.slice(0, 8)
                };
            }""")

            if hamlet_geom.get("hasStandaloneTopUtilBar"):
                m1_failures.append(f"{vp_name}:standalone_ddTopUtilBar_still_present")
            else:
                m1_ok.append(f"{vp_name}:zero_standalone_top_bar")

            if hamlet_geom.get("overlaps"):
                m1_failures.append(f"{vp_name}:hamlet_btn_overlap={hamlet_geom['overlaps']}")
            else:
                m1_ok.append(f"{vp_name}:hamlet_btn_overlap=0")

            if is_mob:
                if hamlet_geom.get("hdrPct", 99) > 22:
                    m1_failures.append(f"{vp_name}:hamlet_header_pct={hamlet_geom['hdrPct']}%>22%")
                if hamlet_geom.get("ftrPct", 99) > 24:
                    m1_failures.append(f"{vp_name}:hamlet_footer_pct={hamlet_geom['ftrPct']}%>24%")
                if hamlet_geom.get("mainPct", 0) < 55:
                    m1_failures.append(f"{vp_name}:hamlet_main_pct={hamlet_geom['mainPct']}%<55%")
                m1_ok.append(
                    f"{vp_name}:ratios(hdr={hamlet_geom['hdrPct']}%,ftr={hamlet_geom['ftrPct']}%,main={hamlet_geom['mainPct']}%)"
                )

                # Guild screenshot
                page.evaluate("() => { const n = document.querySelector('#tabGuild, .nav-pill[data-sec=\"secGuild\"]'); if (n) n.click(); }")
                page.wait_for_timeout(300)
                _safe_shot(page, artifacts_dir, "qa_mobile_guild.png", screenshots)

                # Blacksmith + Set Preview live check + screenshot
                page.evaluate("() => { const n = document.querySelector('#tabBlacksmith, .nav-pill[data-sec=\"secBlacksmith\"]'); if (n) n.click(); }")
                page.wait_for_timeout(300)
                set_prev = page.evaluate("""() => {
                    const sel = document.getElementById('bsCraftSetSelect');
                    if (!sel) return { ok: false, reason: 'no_select' };
                    for (const opt of sel.options) {
                        if (opt.value && opt.value !== 'auto') { sel.value = opt.value; break; }
                    }
                    sel.dispatchEvent(new Event('change', { bubbles: true }));
                    const box = document.getElementById('ddBsCraftSetPreview');
                    return { ok: !!(box && box.textContent.trim().length > 8), text: box ? box.textContent.trim().slice(0, 60) : '' };
                }""")
                _safe_shot(page, artifacts_dir, "qa_mobile_blacksmith.png", screenshots)
                if set_prev.get("ok"):
                    m1_ok.append("mobile_blacksmith_set_preview_live")
                else:
                    m1_failures.append(f"mobile_blacksmith_set_preview_missing={set_prev}")

                # Equip screen screenshot
                page.evaluate("() => { const b = document.getElementById('btnBsOpenEquip'); if (b) b.click(); }")
                page.wait_for_timeout(350)
                _safe_shot(page, artifacts_dir, "qa_mobile_equip.png", screenshots)
                page.evaluate("() => { const b = document.getElementById('btnCloseEquipScreen'); if (b) b.click(); }")
                page.wait_for_timeout(200)

                # Enter Dungeon for Module 2 & Module 3
                page.evaluate("() => { const b = document.querySelector('#tabExpedition, #btnQuickLaunch'); if (b) b.click(); }")
                page.wait_for_timeout(400)
                page.evaluate("""() => {
                    const launch = document.querySelector('#btnConfirmExpedition, #expeditionModal .q-btn-coral, [data-launch-region], button[data-region]');
                    if (launch) launch.click();
                }""")
                page.wait_for_timeout(700)

                stage_check = page.evaluate("""() => {
                    const dv = document.getElementById('dungeonView');
                    if (!dv || dv.classList.contains('hidden')) return { inDungeon: false };
                    const tb = dv.querySelector('.stage-topbar');
                    const cl = document.getElementById('stageCalloutLayer');
                    const tbZ = tb ? parseInt(getComputedStyle(tb).zIndex || '0', 10) : 0;
                    const clZ = cl ? parseInt(getComputedStyle(cl).zIndex || '0', 10) : 0;
                    const tbRect = tb ? tb.getBoundingClientRect() : { bottom: 0 };

                    const u = dv.querySelector('#heroFormation .dd-unit');
                    let spH = 0, stGap = 0, hitTopbar = false;
                    if (u) {
                        const sp = u.querySelector('.chibi4k-puppet, .unit-sprite');
                        const st = u.querySelector('.unit-statuses');
                        if (sp && st) {
                            st.innerHTML = '<span class="st-vfx-badge st-pos" style="display:inline-flex;width:19px;height:19px;">B</span>';
                            const spR = sp.getBoundingClientRect();
                            const stR = st.getBoundingClientRect();
                            spH = Math.round(spR.height);
                            stGap = Math.round(spR.top - stR.bottom);
                            hitTopbar = stR.top < tbRect.bottom;
                        }
                    }

                    const traitBar = document.getElementById('hudTraitBar');
                    const traitClipped = traitBar ? (traitBar.scrollWidth > traitBar.clientWidth + 4 && getComputedStyle(traitBar).whiteSpace === 'nowrap') : false;

                    const moreBtn = document.getElementById('btnStageToolsMore');
                    const glossBtn = document.getElementById('btnGlossaryStage');
                    const moreVisible = !!(moreBtn && getComputedStyle(moreBtn).display !== 'none');
                    const glossFolded = !!(glossBtn && getComputedStyle(glossBtn).display === 'none');

                    return { inDungeon: true, tbZ, clZ, spH, stGap, hitTopbar, traitClipped, moreVisible, glossFolded };
                }""")

                if stage_check.get("inDungeon"):
                    _safe_shot(page, artifacts_dir, "qa_mobile_combat.png", screenshots)
                    if stage_check["clZ"] >= stage_check["tbZ"]:
                        m2_failures.append(f"callout_z_gte_topbar:clZ={stage_check['clZ']},tbZ={stage_check['tbZ']}")
                    else:
                        m2_ok.append(f"zindex_safe(cl={stage_check['clZ']}<tb={stage_check['tbZ']})")

                    if stage_check["spH"] > 120:
                        m2_failures.append(f"mobile_unit_sprite_too_tall:{stage_check['spH']}px>120px")
                    else:
                        m2_ok.append(f"mobile_unit_sprite_h={stage_check['spH']}px")

                    if stage_check["stGap"] > 18 or stage_check["hitTopbar"]:
                        m2_failures.append(f"unit_statuses_float_or_hit_topbar:gap={stage_check['stGap']},hitTop={stage_check['hitTopbar']}")
                    else:
                        m2_ok.append(f"unit_statuses_head_gap={stage_check['stGap']}px")

                    if stage_check["traitClipped"]:
                        m1_failures.append("mobile_hud_trait_bar_clipped")
                    else:
                        m1_ok.append("mobile_hud_trait_bar_wrap_ok")

                    if stage_check["moreVisible"] and stage_check["glossFolded"]:
                        m1_ok.append("mobile_stage_tools_compacted")
                    else:
                        m1_failures.append(f"mobile_stage_tools_not_compacted:more={stage_check['moreVisible']},folded={stage_check['glossFolded']}")

                    anim_res = page.evaluate("""() => {
                        const hf = document.getElementById('heroFormation');
                        if (!hf) return { ok: false, reason: 'no_hf' };
                        hf.classList.add('walking-fwd');
                        const wrap = hf.querySelector('.dd-unit .unit-sprite-wrap');
                        const tf = wrap ? getComputedStyle(wrap).transform : 'none';
                        let ty = 0, sx = 1, sy = 1;
                        if (tf && tf.startsWith('matrix(')) {
                            const vals = tf.slice(7, -1).split(',').map(Number);
                            sx = Math.hypot(vals[0], vals[1]);
                            sy = Math.hypot(vals[2], vals[3]);
                            ty = vals[5] || 0;
                        }
                        hf.classList.remove('walking-fwd');
                        return { ok: true, ty: Math.round(ty * 100) / 100, sx: Math.round(sx * 100) / 100, sy: Math.round(sy * 100) / 100 };
                    }""")
                    if not anim_res.get("ok"):
                        m3_anim_failures.append(f"walk_anim_probe_failed={anim_res}")
                    elif anim_res["ty"] < -4.0 or abs(anim_res["sx"] - anim_res["sy"]) > 0.03:
                        m3_anim_failures.append(f"walk_rubber_or_bounce_detected={anim_res}")
                    else:
                        m3_anim_ok.append(f"walk_grounded_ok(ty={anim_res['ty']})")

                # MODULE 4 (Live Reload Persistence with hp > stats.maxHp)
                save_set = page.evaluate("""() => {
                    const raw = localStorage.getItem('overload_dd_rpg_save_v1');
                    const st = raw ? JSON.parse(raw) : null;
                    if (!st || !Array.isArray(st.roster) || !st.roster.length) return { ok: false };
                    st.week = 9;
                    const h0 = st.roster[0];
                    const baseMax = (h0.stats && h0.stats.maxHp) ? h0.stats.maxHp : 45;
                    h0.hp = baseMax + 30;
                    localStorage.setItem('overload_dd_rpg_save_v1', JSON.stringify(st));
                    return { ok: true, saveId: st.saveId, hp: h0.hp };
                }""")
                if save_set.get("ok"):
                    page.reload(wait_until="domcontentloaded", timeout=25000)
                    page.wait_for_timeout(700)
                    after = page.evaluate("""() => {
                        const st = JSON.parse(localStorage.getItem('overload_dd_rpg_save_v1') || 'null');
                        return {
                            ok: !!st,
                            saveId: st ? st.saveId : null,
                            week: st ? st.week : null,
                            hp0: (st && st.roster && st.roster[0]) ? st.roster[0].hp : null,
                            tamper: !!(st && st._tamperFlag)
                        };
                    }""")
                    if after.get("ok") and after.get("saveId") == save_set["saveId"] and after.get("week") == 9 and after.get("hp0") == save_set["hp"] and not after.get("tamper"):
                        m4_live_ok.append(f"reload_save_hp_preserved={after['hp0']}")
                    else:
                        m4_live_failures.append(f"reload_save_corrupted={after},expected={save_set}")
            else:
                _safe_shot(page, artifacts_dir, "qa_desktop_hamlet.png", screenshots)
        except Exception as exc:
            m1_failures.append(f"{vp_name}_probe_exception={exc}")
        finally:
            ctx.close()

    modules["module_1_dom_geometry_mobile_ergonomics"] = {
        "passed": len(m1_failures) == 0,
        "checks_ok": m1_ok,
        "failures": m1_failures,
    }
    modules["module_2_combat_anchor_vfx_zindex"] = {
        "passed": len(m2_failures) == 0,
        "checks_ok": m2_ok,
        "failures": m2_failures,
    }
    modules["module_3_pixel_asset_and_animation_gate"] = {
        "passed": m3_px["passed"] and len(m3_anim_failures) == 0,
        "checks_ok": m3_px["checks_ok"] + m3_anim_ok,
        "failures": m3_px["failures"] + m3_anim_failures,
    }
    modules["module_4_state_reload_and_contracts"] = {
        "passed": m4_static["passed"] and len(m4_live_failures) == 0,
        "checks_ok": m4_static["checks_ok"] + m4_live_ok,
        "failures": m4_static["failures"] + m4_live_failures,
    }

    for mod_name, mod_res in modules.items():
        all_ok.extend(mod_res["checks_ok"])
        for f in mod_res["failures"]:
            all_failures.append(f"[{mod_name}] {f}")

    strict_passed = len(all_failures) == 0
    report = {
        "case": "qa_4module_visual_and_contract_gate",
        "andon_tier": "level1_report_only" if report_only else "level2_blocking",
        "passed": True if report_only else strict_passed,
        "strict_passed": strict_passed,
        "observations": all_failures if report_only else [],
        "failures": [] if report_only else all_failures,
        "checks_ok": all_ok,
        "screenshots": screenshots,
        "modules": modules,
    }
    if artifacts_dir is not None:
        artifacts_dir.mkdir(parents=True, exist_ok=True)
        (artifacts_dir / "qa_framework_report.json").write_text(
            json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
        )
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description="Overload Chibi-Dungeon 4-Module QA Framework (Two-Tier Andon)")
    parser.add_argument("--static-only", action="store_true", help="Run static Module 3 (pixel) & Module 4 (contracts) without browser")
    parser.add_argument("--strict", action="store_true", help="Level 2 Andon: exit non-zero on any module failure (default is Level 1 report-only)")
    args = parser.parse_args()

    if args.static_only:
        m3 = audit_rig_pixels()
        m4 = audit_static_contracts()
        strict_ok = m3["passed"] and m4["passed"]
        report = {
            "mode": "static_only",
            "andon_tier": "level2_blocking" if args.strict else "level1_report_only",
            "passed": strict_ok if args.strict else True,
            "strict_passed": strict_ok,
            "module_3_pixel_assets": m3,
            "module_4_static_contracts": m4,
        }
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return 0 if report["passed"] else 1

    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import chibi_ci_playwright as ci  # type: ignore
    from playwright.sync_api import sync_playwright  # type: ignore

    httpd, port = ci.start_static_server()
    url = f"http://127.0.0.1:{port}/chibi-dungeon/index.html"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel=(os.environ.get("CHIBI_QA_CHANNEL") or None), headless=True)
            report = run_qa_framework(browser, url, ci.ARTIFACTS_DIR, report_only=(not args.strict))
            browser.close()
    finally:
        httpd.shutdown()

    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
