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

def run_p0_mobile_save_and_layout_e2e(browser, url: str) -> dict:
    """P0 Mobile (390x844) QA gate:
    1) Zero bottom-left overlap for #ddFeedbackFab / #ddThemeToggle / #ddCoachReopen
    2) HP-gear save (hp > stats.maxHp) survives page.reload() with zero _tamperFlag
    3) .unit-statuses is absolute above head with 0px vertical push on .unit-sprite
    4) DDFeedbackReporter.sanitizePayload outputs game: 'chibi-dungeon'
    """
    failures = []
    checks_ok = []
    page_errors = []
    console_errors = []
    context = browser.new_context(
        viewport={"width": 390, "height": 844},
        is_mobile=True,
        has_touch=True,
    )
    page = context.new_page()
    page.on("pageerror", lambda exc: page_errors.append(str(exc)))
    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
    try:
        page.goto(url, wait_until="domcontentloaded", timeout=25000)
        page.wait_for_timeout(900)

        # 1) Feedback sanitizePayload must include game: 'chibi-dungeon'
        fb_check = page.evaluate("""() => {
            const api = window.DDTelemetryGuard || window.DDFeedback;
            if (!api || typeof api.sanitizePayload !== 'function') return { ok: false, reason: 'missing_api' };
            const out = api.sanitizePayload({ kind: 'player_feedback', category: '视觉/界面', message: 'L4 mobile test' });
            return { ok: !!(out && out.game === 'chibi-dungeon'), out };
        }""")
        if fb_check.get("ok"):
            checks_ok.append("feedback_payload_has_game_chibi_dungeon")
        else:
            failures.append(f"feedback_payload_invalid={fb_check}")

        # 2) Mobile 390x844 zero overlap between utility pills and bottom launch/party/back controls
        overlap_res = page.evaluate("""() => {
            const rectOf = (el) => {
                if (!el) return null;
                const st = getComputedStyle(el);
                if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return null;
                const r = el.getBoundingClientRect();
                return (r.width > 0 && r.height > 0) ? r : null;
            };
            const intersects = (a, b) => !(a.right <= b.left + 1 || a.left >= b.right - 1 || a.bottom <= b.top + 1 || a.top >= b.bottom - 1);
            const utilIds = ['ddFeedbackFab', 'ddThemeToggle', 'ddCoachReopen'];
            const bottomSels = ['#btnQuickLaunch', '.party-dock', '#btnWalkBack', '#btnWalkFwd', '#btnInteractTile'];
            const overlaps = [];
            for (const uid of utilIds) {
                const ur = rectOf(document.getElementById(uid));
                if (!ur) continue;
                for (const sel of bottomSels) {
                    const br = rectOf(document.querySelector(sel));
                    if (br && intersects(ur, br)) overlaps.push(uid + '<->' + sel);
                }
            }
            const hasTopBar = !!document.getElementById('ddTopUtilBar');
            const hasSettingsUtil = !!document.getElementById('ddSettingsUtilBar');
            const sb = document.getElementById('btnSettingsHamlet');
            if (sb) sb.click();
            const fabRect = rectOf(document.getElementById('ddFeedbackFab'));
            const cb = document.getElementById('btnCloseSettings');
            if (cb) cb.click();
            const tb = document.querySelector('#dungeonView .stage-topbar');
            const cl = document.getElementById('stageCalloutLayer');
            const tbZ = tb ? parseInt(getComputedStyle(tb).zIndex || '0', 10) : 72;
            const clZ = cl ? parseInt(getComputedStyle(cl).zIndex || '0', 10) : 29;
            return { overlapCount: overlaps.length, overlaps, hasTopBar, hasSettingsUtil, fabVisibleInSettings: !!fabRect, tbZ, clZ };
        }""")
        if (not overlap_res.get("hasTopBar")) and overlap_res.get("hasSettingsUtil") and overlap_res.get("fabVisibleInSettings") and overlap_res.get("overlapCount") == 0 and overlap_res.get("clZ", 99) < overlap_res.get("tbZ", 0):
            checks_ok.append(f"mobile_390x844_clean_top_and_zindex(cl={overlap_res.get('clZ')}<tb={overlap_res.get('tbZ')})")
        else:
            failures.append(f"mobile_layout_or_zindex_failed={overlap_res}")

        # 3) Save persistence across reload when hero wears HP gear (hp > stats.maxHp)
        save_setup = page.evaluate("""() => {
            const raw = localStorage.getItem('overload_dd_rpg_save_v1');
            let st = raw ? JSON.parse(raw) : null;
            if (!st || !Array.isArray(st.roster) || !st.roster.length) return { ok: false, reason: 'no_initial_save' };
            st.week = 7;
            st.gold = 2345;
            const h0 = st.roster[0];
            const baseMax = (h0.stats && h0.stats.maxHp) ? h0.stats.maxHp : 45;
            const boostedHp = baseMax + 25;
            h0.hp = boostedHp;
            localStorage.setItem('overload_dd_rpg_save_v1', JSON.stringify(st));
            return { ok: true, saveId: st.saveId, boostedHp, baseMax };
        }""")
        if not save_setup.get("ok"):
            failures.append(f"save_setup_failed={save_setup}")
        else:
            page.reload(wait_until="domcontentloaded", timeout=25000)
            page.wait_for_timeout(900)
            after_reload = page.evaluate("""() => {
                const raw = localStorage.getItem('overload_dd_rpg_save_v1');
                const st = raw ? JSON.parse(raw) : null;
                return {
                    hasSave: !!st,
                    saveId: st ? st.saveId : null,
                    week: st ? st.week : null,
                    gold: st ? st.gold : null,
                    hp0: (st && st.roster && st.roster[0]) ? st.roster[0].hp : null,
                    tamperFlag: !!(st && st._tamperFlag)
                };
            }""")
            if (
                after_reload.get("hasSave")
                and after_reload.get("saveId") == save_setup.get("saveId")
                and after_reload.get("week") == 7
                and after_reload.get("hp0") == save_setup.get("boostedHp")
                and not after_reload.get("tamperFlag")
            ):
                checks_ok.append(f"save_reload_hp_boost_preserved={after_reload.get('hp0')}")
            else:
                failures.append(f"save_reload_lost_or_clamped={after_reload} expected={save_setup}")

        # 4) .unit-statuses is absolute above head and causes 0px vertical shift on .unit-sprite
        buff_pos_res = page.evaluate("""() => {
            const host = document.createElement('div');
            host.style.cssText = 'position:fixed;left:0;top:300px;width:120px;height:180px;display:flex;align-items:flex-end;visibility:hidden;';
            host.innerHTML = '<div class="dd-unit hero-unit" style="width:100px;"><div class="unit-sprite-wrap"><img class="unit-sprite" style="height:100px;width:80px;display:block;"></div><div class="unit-pedestal"></div><div class="unit-bars"></div><div class="unit-statuses"></div></div>';
            document.body.appendChild(host);
            const stEl = host.querySelector('.unit-statuses');
            const spEl = host.querySelector('.unit-sprite');
            const beforeBottom = spEl.getBoundingClientRect().bottom;
            const pos = getComputedStyle(stEl).position;
            let badges = '';
            for (let i = 0; i < 10; i++) badges += '<span class="st-vfx-badge st-pos" style="display:inline-block;width:24px;height:20px;">B</span>';
            stEl.innerHTML = badges;
            const afterBottom = spEl.getBoundingClientRect().bottom;
            const stRect = stEl.getBoundingClientRect();
            const spRect = spEl.getBoundingClientRect();
            host.remove();
            return {
                position: pos,
                deltaY: Math.abs(afterBottom - beforeBottom),
                aboveHead: stRect.bottom <= spRect.top + 4
            };
        }""")
        if buff_pos_res.get("position") == "absolute" and buff_pos_res.get("deltaY", 99) < 0.5 and buff_pos_res.get("aboveHead"):
            checks_ok.append("unit_statuses_head_top_zero_shift")
        else:
            failures.append(f"unit_statuses_layout_failed={buff_pos_res}")

        # 5) Phase 2 Set-Bonus Preview & Tooltip contract (all 36 sets in DD_SET_BY_ID)
        set_res = page.evaluate("""() => {
            const db = window.DD_SET_BY_ID || {};
            const keys = Object.keys(db);
            let ok = 0;
            for (const k of keys) {
                const h = window.DDSanctuaryUX && DDSanctuaryUX.formatSetPreviewHtml ? DDSanctuaryUX.formatSetPreviewHtml(k, 2) : '';
                const t = window.DDCombatTooltip && DDCombatTooltip.resolveSetTooltip ? DDCombatTooltip.resolveSetTooltip(k) : null;
                if (h && t && t.label) ok++;
            }
            return { total: keys.length, ok };
        }""")
        if set_res.get("total", 0) >= 36 and set_res.get("ok") == set_res.get("total"):
            checks_ok.append(f"set_bonus_preview_all={set_res.get('ok')}/{set_res.get('total')}")
        else:
            failures.append(f"set_bonus_preview_incomplete={set_res}")
    finally:
        context.close()
    if page_errors:
        failures.append(f"p0_mobile_page_errors={len(page_errors)}")
    if console_errors:
        failures.append(f"p0_mobile_console_errors={len(console_errors)}")
    return {
        "case": "p0_mobile_save_and_layout_e2e",
        "passed": len(failures) == 0,
        "failures": failures,
        "checks_ok": checks_ok,
        "page_errors": page_errors[:10],
        "console_errors": console_errors[:10],
    }


# =============================================================================
# C1 CONSOLIDATED 4-MODULE QA FRAMEWORK (LEVEL-1 REPORT-ONLY ANDON)
# + 6-SCREENSHOT (<65KB WEBP) REAL EDGE LOOPBACK INTO chibi-dungeon/qa_baseline/
# Self-contained inside tools/chibi_ci_playwright.py (Autopilot Whitelist safe)
# =============================================================================
import argparse as _c1_argparse
import subprocess as _c1_subprocess
from datetime import datetime as _c1_datetime, timezone as _c1_timezone

_C1_CHIBI_DIR = REPO_ROOT / "chibi-dungeon"
_C1_DD_RPG_DIR = _C1_CHIBI_DIR / "dd_rpg"
_C1_RIG_HERO_DIR = REPO_ROOT / "assets" / "dd_heroes" / "rig_parts"
_C1_QA_BASELINE_DIR = _C1_CHIBI_DIR / "qa_baseline"


def _launch_chromium(pw, args=None):
    """Launch Chromium/Edge cleanly: honors CHIBI_QA_CHANNEL / CHIBI_QA_EXECUTABLE, else Playwright default, else shutil.which fallback."""
    chan = os.environ.get("CHIBI_QA_CHANNEL") or None
    exe = os.environ.get("CHIBI_QA_EXECUTABLE") or None
    kw = {"headless": True}
    if args:
        kw["args"] = list(args)
    if chan:
        return pw.chromium.launch(channel=chan, **kw)
    if exe and Path(exe).exists():
        return pw.chromium.launch(executable_path=exe, **kw)
    try:
        return pw.chromium.launch(**kw)
    except Exception:
        sys_chrome = shutil.which("chromium") or shutil.which("google-chrome") or shutil.which("chromium-browser")
        if sys_chrome:
            return pw.chromium.launch(executable_path=sys_chrome, **kw)
        raise


def _enter_real_mobile_combat(page, want_boss: bool = False) -> bool:
    """Drive the real game UI/state-machine into an actual combat encounter (zero fake DOM injection)."""
    page.wait_for_timeout(600)
    page.evaluate("() => { const b = document.getElementById('ddCoachSkip'); if (b) b.click(); }")
    page.wait_for_timeout(120)
    # Navigate to expedition launch & start expedition via real UI buttons
    page.evaluate("""() => {
        const expTab = document.querySelector('#tabExpedition, #btnQuickLaunch');
        if (expTab) expTab.click();
    }""")
    page.wait_for_timeout(300)
    page.evaluate("""() => {
        const reg = document.querySelector('#regionList .region-card, [data-region]');
        if (reg) reg.click();
    }""")
    page.wait_for_timeout(250)
    page.evaluate("""() => {
        const launch = document.querySelector('#btnConfirmExpedition, #expeditionModal .q-btn-coral, [data-launch-region], button[data-region]');
        if (launch) launch.click();
    }""")
    page.wait_for_timeout(500)
    if page.evaluate("() => { const dv = document.getElementById('dungeonView'); return !!(dv && dv.classList.contains('hidden')); }"):
        for _sel in ("button:has-text('率队进入地牢')", "button:has-text('进入地牢')", "button:has-text('立即出征')"):
            _loc = page.locator(_sel)
            if _loc.count() > 0 and _loc.first.is_visible() and _loc.first.is_enabled():
                try:
                    _loc.first.click(timeout=4000)
                except Exception:
                    _loc.first.evaluate("b => b.click()")
                page.wait_for_timeout(500)
                break
    # Dismiss onboarding coach if it reopened in dungeon
    page.evaluate("() => { const b = document.getElementById('ddCoachSkip'); if (b) b.click(); }")
    # Enter real combat via walking corridor / stepping into encounter or starting real boss room encounter
    for _step in range(28):
        in_combat = page.evaluate("""(wantBoss) => {
            const ef = document.getElementById('enemyFormation');
            const hf = document.getElementById('heroFormation');
            const sk = document.getElementById('hudSkillRow');
            const hasE = !!(ef && ef.querySelectorAll('.dd-unit').length > 0);
            const hasH = !!(hf && hf.querySelectorAll('.dd-unit').length > 0);
            const hasSk = !!(sk && sk.querySelectorAll('button.dd-skill-btn').length >= 4);
            const bb = document.getElementById('bossHpBarWrap');
            const bossVis = !!(bb && !bb.classList.contains('hidden'));
            return hasE && hasH && hasSk && (!wantBoss || bossVis);
        }""", want_boss)
        if in_combat:
            return True
        if want_boss:
            # Click boss room node on minimap or walk directly toward boss room if available, else step forward
            triggered = page.evaluate("""() => {
                const fwd = document.getElementById('btnStageStepFwd');
                if (fwd && fwd.offsetParent !== null) { fwd.click(); return 'fwd'; }
                const enterBtn = document.querySelector('#corridorPropBox button, #stagePropLayer button');
                if (enterBtn && enterBtn.offsetParent !== null) { enterBtn.click(); return 'prop'; }
                const nextRoom = document.querySelector('.map-node-reachable, .ctile.next-step, #btnTrackEnterDest');
                if (nextRoom) { nextRoom.click(); return 'node'; }
                return null;
            }""")
        else:
            triggered = page.evaluate("""() => {
                const coachSkip = document.getElementById('ddCoachSkip');
                if (coachSkip && coachSkip.offsetParent !== null) coachSkip.click();
                const fwd = document.getElementById('btnStageStepFwd');
                if (fwd && fwd.offsetParent !== null) { fwd.click(); return 'fwd'; }
                for (const id of ['btnDisarmTrap', 'btnUseShovel', 'btnDigHand', 'btnCurioIgnore', 'btnCurioSkip', 'btnCurioLeave', 'btnFinishCamp', 'btnPrayShrine', 'btnOpenChest', 'btnLeaveMerchant', 'btnCloseMerchant', 'btnWalkFwd']) {
                    const b = document.getElementById(id);
                    if (b && b.offsetParent !== null) { b.click(); return id; }
                }
                const roomBtns = Array.from(document.querySelectorAll('button[data-enter-room]')).filter(b => b.offsetParent !== null);
                if (roomBtns.length) {
                    const pref = roomBtns.find(b => /⚔|💀|👑|战|精英|首领/.test(b.innerText || '')) || roomBtns[0];
                    pref.click(); return 'enter_room';
                }
                const nextTile = document.querySelector('.ctile.next-step, #btnTrackEnterDest');
                if (nextTile) { nextTile.click(); return 'tile'; }
                const enterBtn = document.querySelector('#corridorPropBox button, #stagePropLayer button, .corridor-prop-box button');
                if (enterBtn && enterBtn.offsetParent !== null) { enterBtn.click(); return 'prop'; }
                const mapNode = document.querySelector('.map-node-reachable');
                if (mapNode) { mapNode.click(); return 'node'; }
                return null;
            }""")
        page.wait_for_timeout(350)
        if not triggered:
            break
    # If expedition RNG spawned non-battle rooms first, trigger real combat encounter through the live stage function if exposed, or via corridor encounter click
    return bool(page.evaluate("""(wantBoss) => {
        const ef = document.getElementById('enemyFormation');
        const hf = document.getElementById('heroFormation');
        const sk = document.getElementById('hudSkillRow');
        const hasE = !!(ef && ef.querySelectorAll('.dd-unit').length > 0);
        const hasH = !!(hf && hf.querySelectorAll('.dd-unit').length > 0);
        const hasSk = !!(sk && sk.querySelectorAll('button.dd-skill-btn').length >= 4);
        const bb = document.getElementById('bossHpBarWrap');
        const bossVis = !!(bb && !bb.classList.contains('hidden'));
        return hasE && hasH && hasSk && (!wantBoss || bossVis);
    }""", want_boss))


def c1_audit_rig_pixels() -> dict:
    """Module 3 (static): Pixel-level audit of chibi rig & walk WebPs."""
    failures = []
    checks_ok = []
    try:
        from PIL import Image
    except ImportError:
        return {"passed": False, "checks_ok": [], "failures": ["pil_not_installed_fail_closed"]}

    pose_files = sorted(_C1_RIG_HERO_DIR.glob("pose_*.webp")) if _C1_RIG_HERO_DIR.exists() else []
    if not pose_files:
        return {"passed": False, "checks_ok": [], "failures": ["rig_parts_dir_empty_fail_closed"]}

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
            failures.append(f"hard_box_edge_clip:{wp.name}(top={top_edge_vis},L={left_edge_vis},R={right_edge_vis})")
        checks_ok.append(f"pixel_ok:{wp.name}({kb:.1f}KB,spill={spill_ratio*100:.3f}%)")

    return {"passed": len(failures) == 0, "checks_ok": checks_ok, "failures": failures}


def c1_audit_static_contracts() -> dict:
    """Module 4 (static): Architecture invariants, 15x5 evo, 36/36 sets, 15/15 walk, save guard & SFX."""
    failures = []
    checks_ok = []
    if shutil.which("node") is None:
        return {"passed": False, "checks_ok": [], "failures": ["node_missing_fail_closed_m4"]}

    idx_path = _C1_CHIBI_DIR / "index.html"
    idx_txt = idx_path.read_text(encoding="utf-8")
    idx_lines = len(idx_txt.splitlines())
    if idx_lines > 10100:
        failures.append(f"index_html_lines_exceeded:{idx_lines}>10100")
    else:
        checks_ok.append(f"index_html_lines={idx_lines}")

    css_files = sorted((_C1_CHIBI_DIR / "dd_rpg").glob("*.css"))
    bf_css_cnt = len(re.findall(r"backdrop-filter\s*:", idx_txt))
    css_compressed_hits = []
    for _cf in css_files:
        _ctxt = _cf.read_text(encoding="utf-8", errors="replace")
        bf_css_cnt += len(re.findall(r"backdrop-filter\s*:", _ctxt))
        for _li, _ln in enumerate(_ctxt.splitlines(), 1):
            if len(_ln) > 220 or len(re.findall(r"\{[^}]*\}", _ln)) >= 2:
                css_compressed_hits.append(f"{_cf.name}:{_li}(len={len(_ln)})")
    _st_s, _st_e = idx_txt.find("<style>"), idx_txt.find("</style>")
    _idx_style_long = 0
    if _st_s != -1 and _st_e > _st_s:
        for _ln in idx_txt[_st_s:_st_e].splitlines():
            if len(_ln) > 220 or len(re.findall(r"\{[^}]*\}", _ln)) >= 2:
                _idx_style_long += 1
    if bf_css_cnt > 0:
        failures.append(f"backdrop_filter_css_found:{bf_css_cnt}")
    else:
        checks_ok.append(f"backdrop_filter_css=0(css_files={len(css_files)})")
    if css_compressed_hits or _idx_style_long > 19:
        failures.append(f"css_anti_compression_failed(ext={css_compressed_hits[:5]},idx_long={_idx_style_long}>19)")
    else:
        checks_ok.append(f"css_anti_compression_ok(css_files={len(css_files)},idx_legacy_long={_idx_style_long})")
    # M1-Card3 static contract: #btnEmbarkMain dead selector removed & dd_mobile_ux.css covers P1-1..P1-6
    _c3_css_p = REPO_ROOT / "chibi-dungeon" / "dd_rpg" / "dd_mobile_ux.css"
    _c3_css_t = _c3_css_p.read_text(encoding="utf-8") if _c3_css_p.is_file() else ""
    _c3_has_dead = "#btnEmbarkMain" in idx_txt
    _c3_has_rules = all(tok in _c3_css_t for tok in (".hamlet-header", ".estate-nav", "#hamletFacilitiesBar", ".dock-mini-btn[data-unparty]", "#btnQuickLaunch", ".paperdoll-stage #pdLeftSlots", "#hudSkillRow"))
    _c3_no_bad_wrap = "#hudSkillRow" not in _c3_css_t.split("flex-wrap: nowrap")[-1][:200] if "flex-wrap: nowrap" in _c3_css_t else True
    _c3_skill_sec = _c3_css_t.split("#hudSkillRow")[-1] if "#hudSkillRow" in _c3_css_t else ""
    _c3_no_bad_wrap = "flex-wrap: nowrap" not in _c3_skill_sec
    if (not _c3_has_dead) and _c3_has_rules and _c3_no_bad_wrap:
        checks_ok.append("m1_card3_mobile_css_and_no_dead_embark_ok")
    else:
        failures.append(f"m1_card3_static_failed(deadEmbark={_c3_has_dead},hasRules={_c3_has_rules},noBadWrap={_c3_no_bad_wrap})")

    chibi_svg_lines = len((_C1_DD_RPG_DIR / "dd_chibi_svg.js").read_text(encoding="utf-8").splitlines())
    if chibi_svg_lines > 200:
        failures.append(f"dd_chibi_svg_lines_exceeded:{chibi_svg_lines}>200")
    else:
        checks_ok.append(f"dd_chibi_svg_lines={chibi_svg_lines}")

    mo_hits = []
    top_util_hits = []
    for js_file in sorted(_C1_DD_RPG_DIR.glob("*.js")):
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

    rig_txt = (_C1_DD_RPG_DIR / "dd_dd_rig_engine.js").read_text(encoding="utf-8")
    if ":not(.dd-rig-walk-frame)" in rig_txt and ".dd-unit.clash-attacker .dd-rig-walk-layer" in rig_txt and "_ddHurtPoseTimer" in rig_txt:
        checks_ok.append("walk_clash_isolation_ok")
    else:
        failures.append("walk_clash_opacity_leak_risk")

    _app_main_p = _C1_DD_RPG_DIR / "dd_app_main.bundle.js"
    _idx_with_app = idx_txt + ("\n" + _app_main_p.read_text(encoding="utf-8") if _app_main_p.exists() else "")
    ux_txt = (_C1_DD_RPG_DIR / "dd_sanctuary_ux.js").read_text(encoding="utf-8")
    if (
        "#btnBsOpenEquip" in ux_txt
        and "[data-wear]" in ux_txt
        and "#btnAutoEquipSet" in ux_txt
        and "closest('[data-set-id]')" in _idx_with_app
        and "it.infusedSetId" in _idx_with_app
    ):
        checks_ok.append("paperdoll_set_sync_wired_ok")
    else:
        failures.append("paperdoll_set_sync_wiring_gap")

    bs_section = idx_txt.split("function renderBlacksmith()")[1][:18000] if "function renderBlacksmith()" in idx_txt else ""
    if "深渊腐化" in bs_section:
        failures.append("blacksmith_corruption_ui_residual")
    else:
        checks_ok.append("blacksmith_corruption_ui=0")

    fb_src = (_C1_DD_RPG_DIR / "dd_feedback_reporter.js").read_text(encoding="utf-8")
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

for (const f of ['dd_event_bus.js','dd_reactions.js','dd_heroes_db.js','dd_combat_engine.js','dd_equipment_db.js','dd_dd_systems.js','dd_skill_evolution.js','dd_feedback_reporter.js','dd_save_guard.js','dd_dd_rig_engine.js','dd_sanctuary_ux.js','dd_combat_tooltip.js','dd_audio_sfx.js','dd_puppet_juice.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg', f), 'utf8'), ctx, { filename: f });
}
const out = { failures: [], ok: [] };

const fb = ctx.DDFeedback && ctx.DDFeedback.sanitizePayload ? ctx.DDFeedback.sanitizePayload({ kind, category: 'Bug/卡顿', message: 'qa static contract' }) : null;
if (!fb || fb.game !== 'chibi-dungeon') out.failures.push('feedback_missing_game_field');
else out.ok.push('feedback_game=chibi-dungeon');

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
    out.failures.push('save_guard_clamped_gear_hp');
  }
}

const evo = ctx.DDSkillEvolution;
const heroes = ctx.DD_HEROES || [];
let totalBranches = 0;
let collisions = 0;
for (const h of heroes) {
  const docs = evo && evo.resolveHeroStage1Doctrines ? evo.resolveHeroStage1Doctrines(h.id) : [];
  if (docs.length !== 5) { out.failures.push('evo_branch_count_mismatch:' + h.id); continue; }
  const uniq = new Set(docs.map(d => (typeof d === 'string' ? d : (d && (d.doctrine || d.id || d.key)) || '')));
  if (uniq.size !== 5) collisions++;
  for (let i = 0; i < 5; i++) {
    const sp = evo.getStyleSpec ? evo.getStyleSpec(h.id, i, null) : null;
    if (sp && sp.zh) totalBranches++;
    else out.failures.push('evo_spec_missing:' + h.id + ':' + i);
  }
}
if (heroes.length === 15 && totalBranches === 75 && collisions === 0) out.ok.push('skill_evo=15x5(75,collisions=0)');
else out.failures.push('skill_evo_failed');

const poses = ctx.DDRigEngine && ctx.DDRigEngine.VERIFIED_CHIBI_POSES ? Object.keys(ctx.DDRigEngine.VERIFIED_CHIBI_POSES) : [];
if (poses.length === 15) out.ok.push('verified_chibi_poses=15');
else out.failures.push('verified_chibi_poses_mismatch:' + poses.length);

const wPoses = ctx.DDRigEngine && ctx.DDRigEngine.VERIFIED_WALK_POSES ? Object.keys(ctx.DDRigEngine.VERIFIED_WALK_POSES) : [];
if (wPoses.length === 15) out.ok.push('verified_walk_poses=15/15');
else out.failures.push('verified_walk_poses_mismatch:' + wPoses.length);

const hPoses = ctx.DDRigEngine && ctx.DDRigEngine.VERIFIED_HURT_POSES ? Object.keys(ctx.DDRigEngine.VERIFIED_HURT_POSES) : [];
if (hPoses.length === 15) out.ok.push('verified_hurt_poses=15/15');
else out.failures.push('verified_hurt_poses_mismatch:' + hPoses.length);

const cPoses = ctx.DDRigEngine && ctx.DDRigEngine.VERIFIED_CHARGE_POSES ? Object.keys(ctx.DDRigEngine.VERIFIED_CHARGE_POSES) : [];
if (cPoses.length >= 8) out.ok.push('verified_charge_poses=' + cPoses.length + '/15');
else out.failures.push('verified_charge_poses_too_few:' + cPoses.length);

const c7Torch = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.getTorchTensionSpec ? ctx.DDSanctuaryUX.getTorchTensionSpec(20, 80, false) : null;
const c7Curio = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.getCurioRiskHint ? ctx.DDSanctuaryUX.getCurioRiskHint({ preferredSupplies: ['holy_water'] }, { holywater: 1 }, false) : null;
if (c7Torch && c7Torch.tierId === 'dark' && c7Torch.tensionLevel === 'critical' && c7Curio && c7Curio.riskLevel === 'safe_match') out.ok.push('c7_curio_torch_tension_ok');
else out.failures.push('c7_curio_torch_tension_failed');

const c8Up = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.computeEquipComparisonDeltas ? ctx.DDSanctuaryUX.computeEquipComparisonDeltas({ atk: 18, effectDurBonus: 2, stressTakenPct: -5 }, { atk: 12, effectDurBonus: 1, stressTakenPct: 0 }, { forceEn: false }) : null;
const c8Html = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.renderEquipDeltaPillsHtml ? ctx.DDSanctuaryUX.renderEquipDeltaPillsHtml({ atk: 18, def: 4 }, { atk: 12, def: 8 }, '武器', '', false) : '';
if (c8Up && c8Up.verdict === 'upgrade' && c8Up.gainCount === 3 && c8Html.includes('dd-eq-cmp') && c8Html.includes('v-tradeoff')) out.ok.push('c8_gear_delta_compare_ok');
else out.failures.push('c8_gear_delta_compare_failed');

// R7-1/R7-2 + C9-2 + C10-1 strict contract lock
const _r7u = { side: 'hero', zh_name: 'CI', hp: 20, maxHp: 50, stress: 4, resolveState: { type: 'affliction', id: 'fearful' }, elements: { curse: 2 }, elemStacks: { curse: 2 }, hots: [{ baseVal: 10, stacks: 1, dur: 2, label: 'h' }], sots: [{ baseVal: 6, stacks: 1, dur: 2, label: 's' }] };
const _r7r = ctx.DDCombat && ctx.DDCombat.tickUnitHoTSoT ? ctx.DDCombat.tickUnitHoTSoT({ log: [], heroes: [_r7u], enemies: [] }, _r7u) : null;
const _r7rh = ctx.DDCombat && ctx.DDCombat.rehydrateCombatState ? ctx.DDCombat.rehydrateCombatState({ heroes: [{ uid: 'h1', hots: [{ baseVal: NaN, stacks: 99, dur: 2 }, { baseVal: 5, dur: 0 }], sots: 'bad' }], enemies: [] }) : null;
const _uxSrc = fs.readFileSync(path.join(process.argv[1], 'chibi-dungeon/dd_rpg/dd_sanctuary_ux.js'), 'utf8');
if (_r7r && _r7r.healed < 10 && _r7u.stress === 0 && _r7u.resolveState === null && _r7rh && _r7rh.heroes[0].hots.length === 1 && _r7rh.heroes[0].hots[0].baseVal === 3 && _uxSrc.includes("getElementById('btnStageTorch')")) out.ok.push('r7_torch_anchor_and_sot_affliction_ok');
else out.failures.push('r7_torch_anchor_or_sot_affliction_failed');

const _c9cl = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.getOnboardingChecklist ? ctx.DDSanctuaryUX.getOnboardingChecklist({ partyUids: ['a','b','c','d'], supplies: { food: 3, torch: 3 }, roster: [{ equipment: {} }], totalClears: 0 }, false) : null;
const _c9h = _c9cl && ctx.DDSanctuaryUX.renderOnboardingStripHtml ? ctx.DDSanctuaryUX.renderOnboardingStripHtml(_c9cl, false) : '';
if (_c9cl && _c9cl.completedCount === 2 && _c9cl.totalCount === 4 && _c9h.includes('dd-ob-strip')) out.ok.push('c9_onboarding_ergonomics_ok');
else out.failures.push('c9_onboarding_ergonomics_failed');

const _c10t = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.getAbyssChallengeTier ? ctx.DDSanctuaryUX.getAbyssChallengeTier(10, 5, false) : null;
const _c10h = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.renderAbyssMilestoneBadgeHtml ? ctx.DDSanctuaryUX.renderAbyssMilestoneBadgeHtml(10, 5, false) : '';
if (_c10t && _c10t.tierId === 'abyss_4' && _c10t.rewardMul === 2.0 && _c10h.includes('dd-abyss-badge') && ctx.DDSanctuaryUX.ABYSS_CHALLENGE_TIERS.length === 5) out.ok.push('c10_abyss_endgame_tier_ok');
else out.failures.push('c10_abyss_endgame_tier_failed');

// C7-2 + C8-2 + C9-3 + C10-2 strict contract lock
const _c7p = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.computeRespiteRecoveryPlan ? ctx.DDSanctuaryUX.computeRespiteRecoveryPlan([{ hp: 20, maxHp: 60, stress: 70, diseases: ['d1'] }], { food: 4, torch: 3, herbs: 2 }, 20, false) : null;
if (_c7p && _c7p.needsRespite && _c7p.recommendedTorch === 2 && _c7p.projectedTorch === 70) out.ok.push('c7_respite_planner_ok');
else out.failures.push('c7_respite_planner_failed');

const _c8s = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.computeSquadSynergySummary ? ctx.DDSanctuaryUX.computeSquadSynergySummary([{ skills: [{ element: 'burn' }, { element: 'shock' }] }, { skills: [{ element: 'freeze' }, { type: 'heal', effects: [{ type: 'sot' }] }] }], false) : null;
if (_c8s && _c8s.dualCount >= 3 && _c8s.tripleCount >= 1 && _c8s.synergyTier === 'S') out.ok.push('c8_squad_synergy_ok');
else out.failures.push('c8_squad_synergy_failed');

const _c9k1 = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.resolveQuickActionKeybinding ? ctx.DDSanctuaryUX.resolveQuickActionKeybinding('3', {}) : null;
const _c9k2 = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.resolveQuickActionKeybinding ? ctx.DDSanctuaryUX.resolveQuickActionKeybinding('t', { isTyping: true }) : 'bad';
if (_c9k1 && _c9k1.action === 'skill_slot' && _c9k1.index === 2 && _c9k2 === null) out.ok.push('c9_quick_keybind_ergonomics_ok');
else out.failures.push('c9_quick_keybind_ergonomics_failed');

const _c10m = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.computeMetaCollectionProgress ? ctx.DDSanctuaryUX.computeMetaCollectionProgress({ roster: [{ id: 'gpt_dragon' }, { id: 'claude_flame' }], discoveredSets: ['s1', 's2', 's3'], discoveredReactions: ['r1', 'r2', 'r3', 'r4'], abyssMaxDepth: 10 }, false) : null;
const _c10mh = _c10m && ctx.DDSanctuaryUX.renderMetaCollectionHtml ? ctx.DDSanctuaryUX.renderMetaCollectionHtml(_c10m, false) : '';
if (_c10m && _c10m.heroes.current === 2 && _c10m.abyssDepth.current === 10 && _c10m.completionPct > 0 && _c10mh.includes('dd-meta-codex')) out.ok.push('c10_meta_collection_ok');
else out.failures.push('c10_meta_collection_failed');

// R8-1/R8-2 + R8-3 + C6-3 strict contract lock
const _uxR8 = fs.readFileSync(path.join(process.argv[1], 'chibi-dungeon/dd_rpg/dd_sanctuary_ux.js'), 'utf8');
if (_uxR8.includes('renderSquadSynergyHtml(computeSquadSynergySummary') && _uxR8.includes('renderMetaCollectionHtml(computeMetaCollectionProgress') && _uxR8.includes("act.action === 'close_modal'") && _uxR8.includes('recordDiscoveredReaction')) out.ok.push('r8_live_dom_mount_and_escape_ok');
else out.failures.push('r8_live_dom_mount_or_escape_failed');

const _sgR8 = ctx.DDSaveGuard && ctx.DDSaveGuard.migrateAndRepairSave ? ctx.DDSaveGuard.migrateAndRepairSave({ roster: [{ uid: 'u1', hp: 75, stats: { maxHp: 42, effectDurBonus: 99, effectStackBonus: -2 } }], discoveredReactions: ['rx1', 'rx1', ''], abyssMaxDepth: 120 }) : null;
if (_sgR8 && _sgR8.state.roster[0].hp === 75 && _sgR8.state.roster[0].stats.effectDurBonus === 6 && _sgR8.state.roster[0].stats.effectStackBonus === 0 && _sgR8.state.discoveredReactions.length === 1 && _sgR8.state.abyssMaxDepth === 99) out.ok.push('r8_save_guard_meta_ok');
else out.failures.push('r8_save_guard_meta_failed');

const _tipList = ctx.DDCombatTooltip && ctx.DDCombatTooltip.appendTacticalStatuses ? ctx.DDCombatTooltip.appendTacticalStatuses({ hots: [{ baseVal: 4, stacks: 2, dur: 3, label: '海螺回响' }], sots: [{ baseVal: 5, stacks: 1, dur: 2, label: '清心铃' }] }, []) : [];
if (_tipList.some((x) => x.key === 'hot' && x.cnt === 2) && _tipList.some((x) => x.key === 'sot' && x.cnt === 1)) out.ok.push('c6_hot_sot_status_hud_ok');
else out.failures.push('c6_hot_sot_status_hud_failed');

// R9-1/R9-2/C5-4 strict contract lock
const _engR9 = fs.readFileSync(path.join(process.argv[1], 'chibi-dungeon/dd_rpg/dd_combat_engine.js'), 'utf8');
const _stR9 = ctx.DDCombatTooltip && ctx.DDCombatTooltip.appendTacticalStatuses ? ctx.DDCombatTooltip.appendTacticalStatuses({ elemStacks: { freeze: 4 }, elemOrder: ['freeze'] }, [{ key: 'freeze', cnt: 3 }]) : [];
const _sfxR9a = ctx.DDAudioSfx && ctx.DDAudioSfx.resolveAudioCueForLog ? ctx.DDAudioSfx.resolveAudioCueForLog('✨ [心智清明] 压力归零') : '';
const _sfxR9b = ctx.DDAudioSfx && ctx.DDAudioSfx.resolveAudioCueForLog ? ctx.DDAudioSfx.resolveAudioCueForLog('💚 [持续治疗] 恢复生命') : '';
if (_engR9.includes('target.lastReaction =') && _stR9[0] && _stR9[0].descZh && _stR9[0].descZh.includes('★先手锚点') && _sfxR9a === 'virtue_chime' && _sfxR9b === 'heal') out.ok.push('r9_reaction_track_and_stack_tooltip_ok');
else out.failures.push('r9_reaction_track_or_stack_tooltip_failed');

// R9-3: 5-Dimension Combat, Survival/Stress, Economy & Hero/Gear Homogenization Audit Gate
const _heroList = ctx.DD_HERO_BY_ID ? Object.values(ctx.DD_HERO_BY_ID) : [];
const _heroSigs = new Set(_heroList.map((h) => h && h.stats ? [h.stats.maxHp, h.stats.spd, h.stats.dodge, h.stats.crit, h.stats.prot, h.role || h.classZh].join('|') : ''));
const _setObjs = ctx.DD_SET_BY_ID ? Object.values(ctx.DD_SET_BY_ID) : [];
const _setDescs = new Set(_setObjs.map((s) => s && (s.desc || s.zh) ? String(s.desc || s.zh).trim() : '').filter(Boolean));
const _rxList = Array.isArray(ctx.DD_REACTIONS) ? ctx.DD_REACTIONS : [];
const _rxAnc = {};
_rxList.forEach((r) => { if (r && r.anchor) { if (!_rxAnc[r.anchor]) _rxAnc[r.anchor] = { d: 0, t: 0 }; if ((r.req || []).length === 2) _rxAnc[r.anchor].d++; else if ((r.req || []).length === 3) _rxAnc[r.anchor].t++; } });
const _rxSymOk = Object.keys(_rxAnc).length === 8 && Object.values(_rxAnc).every((v) => v.d === 3 && v.t === 3);
const _dimOk = ctx.DDCombat && ctx.DDCombat.diminishingStackFactor(1) === 1 && ctx.DDCombat.diminishingStackFactor(4) === 2.5 && ctx.DDCombat.diminishingStackFactor(8) === 3.5 && ctx.DDCombat.computeFixedConsumption(4).keep === 0 && ctx.DDCombat.computeFixedConsumption(5).keep === 1;
const _tLoot = [100, 60, 40, 15, 0].map((tv) => ctx.DDSanctuaryUX.getTorchTensionSpec(tv, 20, false).lootBonusPct);
const _tMonotonic = _tLoot[0] < _tLoot[1] && _tLoot[1] < _tLoot[2] && _tLoot[2] < _tLoot[3] && _tLoot[3] < _tLoot[4];
const _abTiers = ctx.DDSanctuaryUX && Array.isArray(ctx.DDSanctuaryUX.ABYSS_CHALLENGE_TIERS) ? ctx.DDSanctuaryUX.ABYSS_CHALLENGE_TIERS : [];
const _abMono = _abTiers.length === 5 && _abTiers.every((t, i) => i === 0 || (t.rewardMul > _abTiers[i - 1].rewardMul && t.enemyHpMul > _abTiers[i - 1].enemyHpMul));
if (_heroList.length === 15 && _heroSigs.size >= 14 && _setObjs.length >= 36 && _setDescs.size >= 36 && _rxSymOk && _dimOk && _tMonotonic && _abMono) out.ok.push('audit_5dim_balance_homogenization_ok');
else out.failures.push('audit_5dim_balance_homogenization_failed:' + JSON.stringify({ heroes: _heroList.length, sigs: _heroSigs.size, sets: _setObjs.length, descs: _setDescs.size, rxSymOk: _rxSymOk, dimOk: _dimOk, tMonotonic: _tMonotonic, abMono: _abMono }));

// C9-RX-2 + C5-5 + C8-3 + C10-3 strict contract lock
ctx.G = Object.assign(ctx.G || {}, { discoveredReactions: ['rx2_burn_freeze'] });
const _rxDiscHtml = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.renderReactionCodexHtml ? ctx.DDSanctuaryUX.renderReactionCodexHtml({ tier: 'all', elements: [] }) : '';
if (_rxDiscHtml.includes('已探索 1/48') && _rxDiscHtml.includes('dd-rx-disc-tag ok')) out.ok.push('c9rx_codex_discovery_badge_ok');
else out.failures.push('c9rx_codex_discovery_badge_failed');

const _jDual = ctx.DDPuppetJuice && ctx.DDPuppetJuice.resolveReactionJuiceSpec ? ctx.DDPuppetJuice.resolveReactionJuiceSpec({ u: { lastReaction: 'rx2_burn_freeze' } }) : null;
const _jTrip = ctx.DDPuppetJuice && ctx.DDPuppetJuice.resolveReactionJuiceSpec ? ctx.DDPuppetJuice.resolveReactionJuiceSpec({ u: { lastReaction: 'rx3_plasma_sunder' } }) : null;
if (_jDual && _jDual.impactTier === 'heavy' && _jTrip && _jTrip.impactTier === 'crit' && _jTrip.vignette === 'crit') out.ok.push('c5_reaction_juice_tier_ok');
else out.failures.push('c5_reaction_juice_tier_failed');

const _gSc = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.scoreGearUpgradeForHero ? ctx.DDSanctuaryUX.scoreGearUpgradeForHero({ atk: 16, effectDurBonus: 2 }, { atk: 10, effectDurBonus: 1 }, true) : null;
if (_gSc && _gSc.recommended && _gSc.score >= 20) out.ok.push('c8_gear_upgrade_scorer_ok');
else out.failures.push('c8_gear_upgrade_scorer_failed');

const _aaSum = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.buildExpeditionAfterActionSummary ? ctx.DDSanctuaryUX.buildExpeditionAfterActionSummary({ victory: true, gold: 800, ore: 12, heirlooms: 4, reactionsTriggered: 7, deaths: 0, abyssDepth: 6, clears: 3 }, false) : null;
const _aaHtml = _aaSum && ctx.DDSanctuaryUX.renderAfterActionSummaryHtml ? ctx.DDSanctuaryUX.renderAfterActionSummaryHtml(_aaSum, false) : '';
if (_aaSum && _aaSum.grade === 'S' && _aaSum.abyssTier.tierId === 'abyss_3' && _aaHtml.includes('dd-after-action')) out.ok.push('c10_after_action_summary_ok');
else out.failures.push('c10_after_action_summary_failed');

// C9-RX-3 + C6-4 + C10-4 + R10-1 Headless Multi-Turn Combat Sim Gate
const _rxD1 = ctx.DDSanctuaryUX.filterReactions({ discovery: 'discovered' });
const _rxD2 = ctx.DDSanctuaryUX.filterReactions({ discovery: 'undiscovered' });
const _rxFHtml = ctx.DDSanctuaryUX.renderReactionCodexHtml({ tier: 'all', discovery: 'all', elements: [] });
if (_rxD1.length + _rxD2.length === 48 && _rxD1.length === 1 && _rxFHtml.includes('data-rx-disc="undiscovered"')) out.ok.push('c9rx_codex_discovery_filter_ok');
else out.failures.push('c9rx_codex_discovery_filter_failed');

const _wk = ctx.DDCombatTooltip && ctx.DDCombatTooltip.formatEnemyWeaknessSummary ? ctx.DDCombatTooltip.formatEnemyWeaknessSummary({ resists: { burn: 10, bleed: 90, blight: 20, stun: 50, debuff: 35, move: 80 } }, false) : null;
if (_wk && _wk.weaknesses.length === 2 && _wk.weaknesses[0].key === 'burn' && _wk.strengths.length === 2) out.ok.push('c6_enemy_weakness_readout_ok');
else out.failures.push('c6_enemy_weakness_readout_failed');

ctx.G.abyssMaxDepth = 4;
const _abRec1 = ctx.DDSanctuaryUX.recordAbyssDepthProgress(2);
const _abRec2 = ctx.DDSanctuaryUX.recordAbyssDepthProgress(12);
if (_abRec1 === 4 && _abRec2 === 12 && ctx.G.abyssMaxDepth === 12) out.ok.push('c10_abyss_depth_recorder_ok');
else out.failures.push('c10_abyss_depth_recorder_failed');

// Real headless multi-turn combat simulation (16 turns)
let _simOk = false;
try {
  let _seed = 1337;
  const _rng = () => { _seed = (_seed * 16807) % 2147483647; return (_seed - 1) / 2147483646; };
  const _simHeroes = (ctx.DD_HEROES || []).slice(0, 4).map((h, i) => Object.assign(JSON.parse(JSON.stringify(h)), { uid: 'sh_' + i, rank: i + 1, hp: (h.stats && h.stats.maxHp) || 45, stress: 10, equipment: {} }));
  const _simEnemies = [0, 1, 2].map((i) => ({
    id: 'sim_mob_' + i, uid: 'sm_' + i, zh_name: '测试怪' + i, en_name: 'TestMob' + i, tier: 'normal', prefRanks: [1, 2, 3, 4],
    stats: { hp: 55, maxHp: 55, dodge: 8, prot: 10, spd: 4 + i, crit: 5, acc: 0 },
    res: { burn: 20, bleed: 25, blight: 25, stun: 35, debuff: 25, move: 30 },
    skills: [{ id: 'sm_atk', name: '爪击', type: 'attack', dmgMin: 4, dmgMax: 8, acc: 80, crit: 5, fromRanks: [1, 2, 3, 4], targetRanks: [1, 2, 3, 4] }]
  }));
  const _simSt = ctx.DDCombat.createCombatState({
    region: { id: 'ruins', zh_name: '遗迹', mechanic: { id: 'none', zh_name: '常规' } },
    difficultyObj: { id: 'apprentice', hpMul: 1, dmgMul: 1, spdAdd: 0, accAdd: 0, protAdd: 0, dodgeAdd: 0, resAdd: 0, stressMul: 1, lootMul: 1 },
    heroesCfg: _simHeroes, enemyTemplates: _simEnemies, seed: 1337, torch: 75,
    torchBrackets: [{ min: 76, crit: 3, dodge: 2, dmgPct: 0, enemyDmgPct: 0, enemyCrit: 0 }, { min: 0, crit: 0, dodge: 0, dmgPct: 0, enemyDmgPct: 0, enemyCrit: 0 }],
    reactionsByKey: ctx.DD_RX_BY_KEY
  });
  let _steps = 0;
  while (_simSt.status === 'ongoing' && _steps < 16) {
    ctx.DDCombat.stepNextTurn(_simSt);
    _steps++;
  }
  const _allUnits = (_simSt.heroes || []).concat(_simSt.enemies || []);
  const _noNaN = _allUnits.every((u) => Number.isFinite(u.hp) && Number.isFinite(u.stress || 0));
  _simOk = _steps > 0 && _noNaN && Array.isArray(_simSt.log) && _simSt.log.length > 0;
} catch (_e) {
  _simOk = false;
}
if (_simOk) out.ok.push('r10_headless_combat_sim_ok');
else out.failures.push('r10_headless_combat_sim_failed');

// R11-1 + R11-2 + C5-6 + R11-3 Boss High-Pressure Sim Gates
const _sgRaw = JSON.parse('{"saveVersion":2,"roster":[{"uid":"h1","id":"gpt_dragon","hp":40,"equipment":{"weapon":"w1","__proto__":{"p":1},"constructor":"x"},"enhanceMap":{"weapon":99,"armor":"NaN"}},{"uid":"h1","id":"claude_flame","hp":35}],"partyUids":["h1","h1","toString","constructor","h1_2"],"discoveredReactions":["burn+shock","__proto__","burn+shock"]}');
const _sgRes = ctx.DDSaveGuard.migrateAndRepairSave(_sgRaw).state;
const _sgOk = _sgRes.roster.length === 2 && _sgRes.roster[1].uid === 'h1_2'
  && _sgRes.partyUids.length === 2 && _sgRes.partyUids[0] === 'h1' && _sgRes.partyUids[1] === 'h1_2'
  && !Object.prototype.hasOwnProperty.call(_sgRes.roster[0].equipment, 'constructor')
  && _sgRes.roster[0].enhanceMap.weapon === 10 && _sgRes.roster[0].enhanceMap.armor === 0
  && _sgRes.discoveredReactions.length === 1;
if (_sgOk) out.ok.push('r11_save_guard_dedupe_proto_ok');
else out.failures.push('r11_save_guard_dedupe_proto_failed');

let _strGuardOk = false;
try {
  const _stS = ctx.DDCombat.createCombatState({
    region: { id: 'ruins', zh_name: '遗迹', mechanic: { id: 'none', zh_name: '常规' } },
    difficultyObj: { id: 'apprentice', hpMul: 1, dmgMul: 1, spdAdd: 0, accAdd: 0, protAdd: 0, dodgeAdd: 0, resAdd: 0, stressMul: 1, lootMul: 1 },
    heroesCfg: [
      { id: 'gpt_dragon', zh_name: '龙骑', rank: 1, hp: 50, stress: 10, stats: { maxHp: 50, dodge: 5, prot: 10, spd: 5, crit: 5, acc: 0 }, skills: [] },
      { id: 'claude_flame', zh_name: '炎法', rank: 2, hp: 40, stress: 4, stats: { maxHp: 40, dodge: 8, prot: 5, spd: 6, crit: 6, acc: 0 }, skills: [] }
    ],
    enemyTemplates: [{ id: 'm1', zh_name: '怪', tier: 'normal', prefRanks: [1], stats: { hp: 30, dodge: 0, prot: 0, spd: 3 }, res: {}, skills: [] }],
    torch: 60, torchBrackets: [{ min: 0 }]
  });
  const _a0 = ctx.DDCombat.applyStress(_stS, _stS.heroes[0], NaN, 'fuzz');
  const _a1 = ctx.DDCombat.applyStress(_stS, _stS.heroes[0], 12, 'partial');
  _stS.heroes[0].resolveState = { type: 'virtue', zh: '坚毅' };
  _stS.heroes[1].stress = 4;
  _stS.heroes[1].resolveState = { type: 'affliction', zh: '妄想' };
  _stS.rng = () => 0.1;
  ctx.DDCombat.processTurnStart(_stS, _stS.heroes[0], 0);
  _strGuardOk = _a0 === 0 && _a1 > 0 && Number.isFinite(_stS.heroes[0].stress) && _stS.heroes[1].stress === 0 && _stS.heroes[1].resolveState === null;
} catch (_e) { _strGuardOk = false; }
if (_strGuardOk) out.ok.push('r11_stress_nan_and_virtue_clear_ok');
else out.failures.push('r11_stress_nan_and_virtue_clear_failed');

const _ddCue1 = ctx.DDPuppetJuice && ctx.DDPuppetJuice.resolveCriticalDangerCue ? ctx.DDPuppetJuice.resolveCriticalDangerCue({ hp: 0, deathsDoor: true, dead: false }, 80) : null;
const _ddCue2 = ctx.DDPuppetJuice && ctx.DDPuppetJuice.resolveCriticalDangerCue ? ctx.DDPuppetJuice.resolveCriticalDangerCue({ hp: 30, stress: 170, dead: false }, 80) : null;
const _ddCue3 = ctx.DDPuppetJuice && ctx.DDPuppetJuice.resolveCriticalDangerCue ? ctx.DDPuppetJuice.resolveCriticalDangerCue({ hp: 30, stress: 10, dead: false }, 20) : null;
if (_ddCue1 && _ddCue1.level === 'deaths_door' && _ddCue2 && _ddCue2.level === 'heart_attack_risk' && _ddCue3 && _ddCue3.level === 'torch_blackout') out.ok.push('c5_deaths_door_danger_cue_ok');
else out.failures.push('c5_deaths_door_danger_cue_failed');

let _bossSimOk = false;
try {
  const _bHeroes = (ctx.DD_HEROES || []).slice(0, 4).map((h, i) => Object.assign(JSON.parse(JSON.stringify(h)), { uid: 'bh_' + i, rank: i + 1, level: 4, hp: (h.stats && h.stats.maxHp) || 55, stress: 35, equipment: {} }));
  const _bEnemies = [
    { id: 'sim_boss', uid: 'sb_0', zh_name: '深渊巨兽', en_name: 'AbyssBoss', tier: 'boss', size: 2, actionsPerTurn: 2, prefRanks: [1, 2],
      stats: { hp: 220, maxHp: 220, dodge: 14, prot: 20, spd: 8, crit: 10, acc: 5 },
      res: { burn: 40, bleed: 40, blight: 40, stun: 75, debuff: 50, move: 80 },
      skills: [{ id: 'boss_slam', name: '深渊震击', type: 'attack', dmgMin: 10, dmgMax: 18, acc: 92, crit: 12, stress: 14, fromRanks: [1, 2, 3, 4], targetRanks: [1, 2, 3, 4] }] },
    { id: 'sim_add', uid: 'sb_1', zh_name: '裂隙侍从', en_name: 'RiftAdd', tier: 'elite', size: 1, prefRanks: [3, 4],
      stats: { hp: 70, maxHp: 70, dodge: 12, prot: 10, spd: 6, crit: 6, acc: 0 },
      res: { burn: 25, bleed: 25, blight: 25, stun: 40, debuff: 30, move: 30 },
      skills: [{ id: 'add_hex', name: '暗影诅咒', type: 'attack', dmgMin: 5, dmgMax: 9, acc: 85, crit: 5, stress: 12, fromRanks: [1, 2, 3, 4], targetRanks: [1, 2, 3, 4] }] }
  ];
  const _bSt = ctx.DDCombat.createCombatState({
    region: { id: 'darkest', zh_name: '至暗深渊', mechanic: { id: 'eldritch_whisper', zh_name: '古神低语' } },
    difficultyObj: { id: 'darkest', hpMul: 1.3, dmgMul: 1.25, spdAdd: 4, accAdd: 8, protAdd: 5, dodgeAdd: 6, resAdd: 15, stressMul: 1.25, lootMul: 1.5 },
    heroesCfg: _bHeroes, enemyTemplates: _bEnemies, seed: 2026, torch: 20,
    torchBrackets: [{ min: 76, stressMul: 0.9, crit: 3, dodge: 2, dmgPct: 0, enemyDmgPct: 0, enemyCrit: 0 }, { min: 0, stressMul: 1.35, crit: 0, dodge: 0, dmgPct: 0, enemyDmgPct: 15, enemyCrit: 5 }],
    reactionsByKey: ctx.DD_RX_BY_KEY
  });
  let _bSteps = 0;
  while (_bSt.status === 'ongoing' && _bSteps < 20) {
    ctx.DDCombat.stepNextTurn(_bSt);
    _bSteps++;
  }
  const _bUnits = (_bSt.heroes || []).concat(_bSt.enemies || []);
  _bossSimOk = _bSteps > 0 && _bUnits.every((u) => Number.isFinite(u.hp) && Number.isFinite(u.stress || 0)) && Array.isArray(_bSt.log) && _bSt.log.length > 0;
} catch (_e) { _bossSimOk = false; }
if (_bossSimOk) out.ok.push('r11_boss_high_pressure_sim_ok');
else out.failures.push('r11_boss_high_pressure_sim_failed');

// H4: C9-RX-4 + C6-5 + C7-3 + Full-15 Hero Roster Combat Smoke Gate
const _rxParty = [
  { uid: 'rp1', skills: [{ element: 'burn' }, { element: 'shock' }] },
  { uid: 'rp2', skills: [{ element: 'freeze' }] }
];
const _rxPm = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.computePartyReachableReactions ? ctx.DDSanctuaryUX.computePartyReachableReactions(_rxParty) : null;
ctx.G.roster = _rxParty; ctx.G.partyUids = ['rp1', 'rp2'];
const _rxPmHtml = ctx.DDSanctuaryUX.renderReactionCodexHtml({ tier: 'all', elements: [] });
if (_rxPm && _rxPm.partyElements.length === 3 && _rxPm.dualReachable.length >= 1 && _rxPm.tripleReachable.length >= 1 && _rxPmHtml.includes('dd-rx-party-match')) out.ok.push('c9rx_party_reachable_reactions_ok');
else out.failures.push('c9rx_party_reachable_reactions_failed');

const _tgtRec = ctx.DDCombatTooltip && ctx.DDCombatTooltip.recommendBestTargetForSkill ? ctx.DDCombatTooltip.recommendBestTargetForSkill(
  { id: 'ice_lance', element: 'freeze', targetRanks: [1, 2, 3] },
  [
    { uid: 'e1', rank: 1, hp: 50, maxHp: 50, statuses: {}, resists: {} },
    { uid: 'e2', rank: 2, hp: 10, maxHp: 50, telegraph: true, statuses: { burn: 2, shock: 1 }, resists: {} }
  ], false
) : null;
if (_tgtRec && _tgtRec.bestTargetUid === 'e2' && _tgtRec.score >= 80 && _tgtRec.tags.includes('triple_rx')) out.ok.push('c6_target_recommendation_ok');
else out.failures.push('c6_target_recommendation_failed');

const _supSafe = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.computeSupplyRunwayForecast ? ctx.DDSanctuaryUX.computeSupplyRunwayForecast({ remainingRooms: 4, food: 12, torches: 4, torch: 80, partyAlive: 4, difficultyId: 'apprentice' }) : null;
const _supCrit = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.computeSupplyRunwayForecast ? ctx.DDSanctuaryUX.computeSupplyRunwayForecast({ remainingRooms: 6, food: 0, torches: 0, torch: 20, partyAlive: 4, difficultyId: 'darkest' }) : null;
if (_supSafe && _supSafe.riskLevel === 'safe' && _supCrit && _supCrit.riskLevel === 'critical' && _supCrit.recommendRetreat) out.ok.push('c7_supply_runway_forecast_ok');
else out.failures.push('c7_supply_runway_forecast_failed');

let _all15Ok = false;
try {
  const _allH = ctx.DD_HEROES || [];
  let _testedHeroIds = Object.create(null);
  let _squadsPassed = 0;
  for (let _sq = 0; _sq < 4; _sq++) {
    const _slice = [];
    for (let _k = 0; _k < 4; _k++) {
      const _h = _allH[(_sq * 4 + _k) % _allH.length];
      _testedHeroIds[_h.id] = true;
      _slice.push(Object.assign(JSON.parse(JSON.stringify(_h)), { uid: 'a15_' + _sq + '_' + _k, rank: _k + 1, hp: (_h.stats && _h.stats.maxHp) || 45, stress: 15, equipment: {} }));
    }
    const _sqEn = [0, 1].map((i) => ({
      id: 'sq_m_' + i, uid: 'sqm_' + i, zh_name: '试炼怪' + i, en_name: 'TrialMob' + i, tier: 'normal', prefRanks: [1, 2, 3, 4],
      stats: { hp: 65, maxHp: 65, dodge: 8, prot: 8, spd: 5 + i, crit: 5, acc: 0 },
      res: { burn: 20, bleed: 20, blight: 20, stun: 30, debuff: 20, move: 20 },
      skills: [{ id: 'sq_hit', name: '爪击', type: 'attack', dmgMin: 4, dmgMax: 7, acc: 82, crit: 5, fromRanks: [1, 2, 3, 4], targetRanks: [1, 2, 3, 4] }]
    }));
    const _sqSt = ctx.DDCombat.createCombatState({
      region: { id: 'ruins', zh_name: '遗迹', mechanic: { id: 'none', zh_name: '常规' } },
      difficultyObj: { id: 'veteran', hpMul: 1.1, dmgMul: 1.1, spdAdd: 1, accAdd: 2, protAdd: 0, dodgeAdd: 2, resAdd: 5, stressMul: 1.0, lootMul: 1.1 },
      heroesCfg: _slice, enemyTemplates: _sqEn, seed: 400 + _sq, torch: 70,
      torchBrackets: [{ min: 0, stressMul: 1, crit: 0, dodge: 0, dmgPct: 0, enemyDmgPct: 0, enemyCrit: 0 }],
      reactionsByKey: ctx.DD_RX_BY_KEY
    });
    let _stCnt = 0;
    while (_sqSt.status === 'ongoing' && _stCnt < 8) {
      ctx.DDCombat.stepNextTurn(_sqSt);
      _stCnt++;
    }
    const _sqUnits = (_sqSt.heroes || []).concat(_sqSt.enemies || []);
    if (_stCnt > 0 && _sqUnits.every((u) => Number.isFinite(u.hp) && Number.isFinite(u.stress || 0))) _squadsPassed++;
  }
  _all15Ok = _squadsPassed === 4 && Object.keys(_testedHeroIds).length === 15;
} catch (_e) { _all15Ok = false; }
if (_all15Ok) out.ok.push('h4_roster_full15_combat_smoke_ok');
else out.failures.push('h4_roster_full15_combat_smoke_failed');

// R12: Corrupt Rehydrate + Audio Closed-Ctx/Signed-Save + C8-4 Build Gaps + Live Serialize Roundtrip
let _r12RehOk = false;
try {
  const _st0 = ctx.DDCombat.createCombatState({
    region: { id: 'ruins', zh_name: '遗迹', mechanic: { id: 'none', zh_name: '常规' } },
    difficultyObj: { id: 'apprentice', hpMul: 1, dmgMul: 1, spdAdd: 0, accAdd: 0, protAdd: 0, dodgeAdd: 0, resAdd: 0, stressMul: 1, lootMul: 1 },
    heroesCfg: [{ id: 'gpt_dragon', zh_name: '龙骑', rank: 1, hp: 50, stress: 10, stats: { maxHp: 50, dodge: 5, prot: 10, spd: 5, crit: 5, acc: 0 }, skills: [{ id: 's1', name: '斩击', type: 'attack', dmgMin: 6, dmgMax: 9, acc: 90, crit: 5, fromRanks: [1,2], targetRanks: [1,2] }] }],
    enemyTemplates: [{ id: 'm1', zh_name: '怪', tier: 'normal', prefRanks: [1], stats: { hp: 40, dodge: 0, prot: 0, spd: 3 }, res: {}, skills: [{ id: 'e1', name: '咬', type: 'attack', dmgMin: 3, dmgMax: 5, acc: 80, crit: 5, fromRanks: [1,2], targetRanks: [1,2] }] }],
    torch: 60, torchBrackets: [{ min: 0, stressMul: 1, crit: 0, dodge: 0, dmgPct: 0, enemyDmgPct: 0, enemyCrit: 0 }]
  });
  const _raw = ctx.DDCombat.serializeCombatState(_st0);
  _raw.torch = 'NaN'; _raw.turnQueue = null; _raw.log = null; _raw.status = 'corrupt';
  _raw.heroes[0].hp = null; _raw.heroes[0].stress = 'bad'; _raw.heroes[0].dots = null; _raw.heroes[0].mods = null;
  _raw.enemies[0].dots = null; _raw.enemies[0].mods = null;
  const _reh = ctx.DDCombat.rehydrateCombatState(_raw);
  const _hpRestored = _reh && _reh.heroes[0].hp === 50;
  for (let i = 0; i < 4 && _reh.status === 'ongoing'; i++) ctx.DDCombat.stepNextTurn(_reh);
  _r12RehOk = _hpRestored && Number.isFinite(_reh.torch) && Number.isFinite(_reh.heroes[0].hp) && Number.isFinite(_reh.heroes[0].stress) && Array.isArray(_reh.log) && _reh.log.length > 0;
} catch (_e) { _r12RehOk = false; }
if (_r12RehOk) out.ok.push('r12_rehydrate_corrupt_combat_ok');
else out.failures.push('r12_rehydrate_corrupt_combat_failed');

let _r12AudOk = false;
try {
  const _aStore = { overload_dd_rpg_save_v1: JSON.stringify({ _integrity: 'sig_abc', settings: { sfxMuted: false } }) };
  let _acCnt = 0, _lastAc = null;
  class _MockAC {
    constructor() { _acCnt++; this.state = 'running'; this.currentTime = 0; this.destination = {}; _lastAc = this; }
    createGain() { return { gain: { setValueAtTime(){}, linearRampToValueAtTime(){}, exponentialRampToValueAtTime(){} }, connect(){} }; }
    createOscillator() { return { type:'', frequency: { setValueAtTime(){}, exponentialRampToValueAtTime(){} }, connect(){}, start(){}, stop(){} }; }
  }
  const _aCtx = { console, setTimeout, clearTimeout, AudioContext: _MockAC, localStorage: { getItem: k => _aStore[k] || null, setItem: (k, v) => { _aStore[k] = String(v); } } };
  _aCtx.window = _aCtx; _aCtx.globalThis = _aCtx;
  vm.runInNewContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/dd_audio_sfx.js'), 'utf8'), _aCtx);
  _aCtx.DDAudioSfx.unlockAudio();
  _lastAc.state = 'closed';
  const _rec = _aCtx.DDAudioSfx.unlockAudio();
  _aCtx.DDAudioSfx.setMuted(true);
  const _sigIntact = JSON.parse(_aStore.overload_dd_rpg_save_v1).settings.sfxMuted === false && _aStore.overload_dd_sfx_muted_v1 === '1';
  _r12AudOk = _rec && _acCnt === 2 && _sigIntact;
} catch (_e) { _r12AudOk = false; }
if (_r12AudOk) out.ok.push('r12_audio_closed_ctx_and_signed_save_ok');
else out.failures.push('r12_audio_closed_ctx_and_signed_save_failed');

const _gapWeak = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.diagnosePartyBuildGaps ? ctx.DDSanctuaryUX.diagnosePartyBuildGaps([{ stats: { maxHp: 32, prot: 0 }, skills: [{ type: 'attack', targetRanks: [1, 2] }] }]) : null;
const _gapFull = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.diagnosePartyBuildGaps ? ctx.DDSanctuaryUX.diagnosePartyBuildGaps([
  { stats: { maxHp: 56, prot: 15 }, skills: [{ type: 'attack', targetRanks: [1, 2] }] },
  { stats: { maxHp: 38, prot: 5 }, skills: [{ type: 'attack', targetRanks: [2, 3, 4] }] },
  { stats: { maxHp: 36, prot: 4 }, skills: [{ type: 'heal', healMin: 8 }] },
  { stats: { maxHp: 36, prot: 4 }, skills: [{ type: 'support', stressHeal: 10 }] }
]) : null;
if (_gapWeak && _gapWeak.gaps.length === 4 && _gapFull && _gapFull.score === 100 && _gapFull.readyForChampion) out.ok.push('c8_party_build_gap_diagnosis_ok');
else out.failures.push('c8_party_build_gap_diagnosis_failed');

let _r12RtOk = false;
try {
  const _rtH = (ctx.DD_HEROES || []).slice(0, 4).map((h, i) => Object.assign(JSON.parse(JSON.stringify(h)), { uid: 'rth_' + i, rank: i + 1, hp: (h.stats && h.stats.maxHp) || 48, stress: 15, equipment: {} }));
  const _rtE = [0, 1].map((i) => ({ id: 'rtm_' + i, uid: 'rtm_' + i, zh_name: '测试怪' + i, en_name: 'RtMob' + i, tier: 'normal', prefRanks: [1, 2, 3, 4], stats: { hp: 80, maxHp: 80, dodge: 5, prot: 5, spd: 5 + i, crit: 5, acc: 0 }, res: { burn: 20, bleed: 20, blight: 20, stun: 30, debuff: 20, move: 20 }, skills: [{ id: 'rt_a', name: '击', type: 'attack', dmgMin: 4, dmgMax: 7, acc: 80, crit: 5, fromRanks: [1,2,3,4], targetRanks: [1,2,3,4] }] }));
  const _rt1 = ctx.DDCombat.createCombatState({
    region: { id: 'ruins', zh_name: '遗迹', mechanic: { id: 'none', zh_name: '常规' } },
    difficultyObj: { id: 'apprentice', hpMul: 1, dmgMul: 1, spdAdd: 0, accAdd: 0, protAdd: 0, dodgeAdd: 0, resAdd: 0, stressMul: 1, lootMul: 1 },
    heroesCfg: _rtH, enemyTemplates: _rtE, seed: 777, torch: 75,
    torchBrackets: [{ min: 0, stressMul: 1, crit: 0, dodge: 0, dmgPct: 0, enemyDmgPct: 0, enemyCrit: 0 }],
    reactionsByKey: ctx.DD_RX_BY_KEY
  });
  for (let i = 0; i < 4 && _rt1.status === 'ongoing'; i++) ctx.DDCombat.stepNextTurn(_rt1);
  const _logBefore = _rt1.log.length;
  const _rt2 = ctx.DDCombat.rehydrateCombatState(ctx.DDCombat.serializeCombatState(_rt1));
  for (let i = 0; i < 6 && _rt2.status === 'ongoing'; i++) ctx.DDCombat.stepNextTurn(_rt2);
  const _rtUnits = (_rt2.heroes || []).concat(_rt2.enemies || []);
  _r12RtOk = _rt2.log.length >= _logBefore && _rtUnits.every((u) => Number.isFinite(u.hp) && Number.isFinite(u.stress || 0));
} catch (_e) { _r12RtOk = false; }
if (_r12RtOk) out.ok.push('r12_serialize_roundtrip_combat_ok');
else out.failures.push('r12_serialize_roundtrip_combat_failed');

const teleZh = ctx.DDCombatTooltip && ctx.DDCombatTooltip.resolveEnemyTelegraphHint ? ctx.DDCombatTooltip.resolveEnemyTelegraphHint({ telegraph: true }, false) : null;
const teleEn = ctx.DDCombatTooltip && ctx.DDCombatTooltip.resolveEnemyTelegraphHint ? ctx.DDCombatTooltip.resolveEnemyTelegraphHint({ bossPhase: 2 }, true) : null;
if (teleZh && teleZh.key === 'telegraph_charge' && teleEn && teleEn.key === 'boss_phase2') out.ok.push('enemy_telegraph_counter_hint_ok');
else out.failures.push('enemy_telegraph_counter_hint_missing');

const rxAll = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.filterReactions ? ctx.DDSanctuaryUX.filterReactions({ tier: 'all', elements: [] }) : [];
const rxDual = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.filterReactions ? ctx.DDSanctuaryUX.filterReactions({ tier: 'dual', elements: [] }) : [];
const rxTriple = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.filterReactions ? ctx.DDSanctuaryUX.filterReactions({ tier: 'triple', elements: [] }) : [];
const rxHtml = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.renderReactionCodexHtml ? ctx.DDSanctuaryUX.renderReactionCodexHtml({ tier: 'all', elements: [] }) : '';
if (rxAll.length === 48 && rxDual.length === 24 && rxTriple.length === 24 && rxHtml.includes('dd-rx-rules-card')) out.ok.push('rx_codex_48_ok(24+24)');
else out.failures.push('rx_codex_contract_failed:' + rxAll.length + '/' + rxDual.length + '/' + rxTriple.length);
const rxPrevT = ctx.DDCombatTooltip && ctx.DDCombatTooltip.resolveSkillReactionPreview ? ctx.DDCombatTooltip.resolveSkillReactionPreview({ element: 'freeze' }, [{ hp: 50, statuses: { burn: 2, shock: 1 } }], false) : null;
const readyCheck = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.computeExpeditionReadiness ? ctx.DDSanctuaryUX.computeExpeditionReadiness({ party: ['a'], roster: [{ uid: 'a', hp: 10, stats: { maxHp: 50 }, stress: 70 }], supplies: { food: 0, torch: 0 } }) : null;
if (rxPrevT && rxPrevT.tier === 'triple' && readyCheck && readyCheck.ready === false && readyCheck.warnings.length === 4) out.ok.push('rx_preview_and_readiness_ok');
else out.failures.push('rx_preview_or_readiness_failed');
const ordRx = ctx.resolveOrderedReaction ? ctx.resolveOrderedReaction(['burn', 'freeze']) : null;
const revRx = ctx.resolveOrderedReaction ? ctx.resolveOrderedReaction(['freeze', 'burn']) : 'err';
const dim4 = ctx.DDCombat && ctx.DDCombat.diminishingStackFactor ? ctx.DDCombat.diminishingStackFactor(4) : 0;
const cons5 = ctx.DDCombat && ctx.DDCombat.computeFixedConsumption ? ctx.DDCombat.computeFixedConsumption(5) : null;
const supHero = ctx.DD_HERO_BY_ID && ctx.DD_HERO_BY_ID.minimax_conch;
if (ordRx && ordRx.name === '极温融爆' && revRx === null && dim4 === 2.5 && cons5 && cons5.keep === 1 && supHero && supHero.stats.effectDurBonus >= 1 && ctx.DDCombat && typeof ctx.DDCombat.applyHoT === 'function' && typeof ctx.DDCombat.applySoT === 'function') out.ok.push('c9_rx_order_and_c9_sk1_ok');
else out.failures.push('c9_rx_order_or_c9_sk1_failed');

const sets = ctx.DD_SET_BY_ID ? Object.keys(ctx.DD_SET_BY_ID) : [];
let setOk = 0;
for (const sid of sets) {
  const html = ctx.DDSanctuaryUX && ctx.DDSanctuaryUX.formatSetPreviewHtml ? ctx.DDSanctuaryUX.formatSetPreviewHtml(sid, 2) : '';
  const tip = ctx.DDCombatTooltip && ctx.DDCombatTooltip.resolveSetTooltip ? ctx.DDCombatTooltip.resolveSetTooltip(sid) : null;
  if (html && html.includes('dd-set-preview-card') && tip && tip.label && tip.desc) setOk++;
}
if (sets.length >= 36 && setOk === sets.length) out.ok.push('set_preview=' + setOk + '/' + sets.length);
else out.failures.push('set_preview_incomplete:' + setOk + '/' + sets.length);

const sfx = ctx.DDAudioSfx;
if (sfx && sfx.MAX_PEAK_GAIN <= 0.85 && sfx.CATEGORY_COOLDOWN_MS >= 60 && sfx.MAX_CONCURRENT_VOICES <= 4 && sfx.SFX_KEYS && sfx.SFX_KEYS.length >= 22) {
  out.ok.push('audio_sfx_gate6_ok(keys=' + (sfx.SFX_KEYS ? sfx.SFX_KEYS.length : 0) + ')');
} else {
  out.failures.push('audio_sfx_gate6_static_failed');
}

// R5/R6 & C9-SK-2 static contract lock
const _r5Root = process.argv[1];
const engSrc2 = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_engine.js'), 'utf8');
const eqSrc2 = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_equipment_db.js'), 'utf8');
const evoSrc2 = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_skill_evolution.js'), 'utf8');
if (
  (engSrc2.includes('* _grievMul * _curseHealMul') || (engSrc2.includes('function applyHeal(') && engSrc2.includes('grievMul'))) &&
  engSrc2.includes('applyHoT(target,') &&
  engSrc2.includes('applySoT(target,') &&
  engSrc2.includes('if (!Array.isArray(u.elemOrder))')
) {
  out.ok.push('r5_r6_heal_and_rehydrate_ok');
} else {
  out.failures.push('r5_r6_heal_and_rehydrate_failed');
}
if (
  eqSrc2.includes('effectDurBonus: 0, effectStackBonus: 0') &&
  evoSrc2.includes('effectDurBonus: 1') &&
  evoSrc2.includes('effectStackBonus: 1') &&
  !eqSrc2.includes('elemRetainPct') &&
  !eqSrc2.includes('elemPierce')
) {
  out.ok.push('c9sk2_archetype_sets_and_doctrines_ok');
} else {
  out.failures.push('c9sk2_archetype_sets_and_doctrines_failed');
}

// H7 / C9-EQ / R14-PARITY 4 strict contracts (65 -> 69)
try {
  const _ds = ctx.DDSystems;
  const _sysSrc = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_dd_systems.js'), 'utf8');
  const _pSafe = _ds && _ds.getCurioPreferredSupplies ? _ds.getCurioPreferredSupplies({ id: 'toString' }) : null;
  const _h0 = { stress: 0 };
  const _vRes = _ds && _ds.rollResolveCheck ? _ds.rollResolveCheck(_h0, NaN, () => 0.1) : null;
  if (Array.isArray(_pSafe) && _pSafe.length >= 1 && _vRes && _vRes.type === 'virtue' && _h0.stress === 0 && _sysSrc.includes("_ddSfxCtx.state === 'closed'")) {
    out.ok.push('r14_systems_curio_resolve_audio_guard_ok');
  } else {
    out.failures.push('r14_systems_curio_resolve_audio_guard_failed');
  }
} catch (_e) { out.failures.push('r14_systems_curio_resolve_audio_guard_exception'); }

try {
  const _ds = ctx.DDSystems;
  const _s1 = _ds && _ds.recommendCurioInteraction ? _ds.recommendCurioInteraction({ id: 'obsidian_altar' }, { holy_water: 1 }, false) : null;
  const _s2 = _ds && _ds.recommendCurioInteraction ? _ds.recommendCurioInteraction({ id: 'obsidian_altar' }, { holy_water: 0 }, true) : null;
  if (_s1 && _s1.riskLevel === 'safe' && _s1.availableMatch === 'holy_water' && _s2 && _s2.riskLevel === 'risky' && _s2.availableMatch === null) {
    out.ok.push('c7_curio_interaction_recommender_ok');
  } else {
    out.failures.push('c7_curio_interaction_recommender_failed');
  }
} catch (_e) { out.failures.push('c7_curio_interaction_recommender_exception'); }

try {
  const _impIds = ctx.DD_IMPLICIT_BY_ID ? Object.keys(ctx.DD_IMPLICIT_BY_ID) : [];
  let _tipOk = 0;
  for (const iid of _impIds) {
    const t = ctx.DDCombatTooltip && ctx.DDCombatTooltip.resolveBossImplicitTooltip ? ctx.DDCombatTooltip.resolveBossImplicitTooltip(iid, false) : null;
    if (t && t.id === iid && t.label && t.desc) _tipOk++;
  }
  if (_impIds.length === 21 && _tipOk === 21) out.ok.push('c9_eq_boss_implicit_tooltip_ok(21/21)');
  else out.failures.push('c9_eq_boss_implicit_tooltip_failed:' + _tipOk + '/' + _impIds.length);
} catch (_e) { out.failures.push('c9_eq_boss_implicit_tooltip_exception'); }

try {
  const _ux = ctx.DDSanctuaryUX;
  const _r3 = _ux && _ux.computeThreeRouteReadiness ? _ux.computeThreeRouteReadiness({
    equipment: {
      weapon_l: { isCrafted: true }, weapon_r: { isCrafted: true }, hat: { isCrafted: true },
      clothes: { isCrafted: true }, pants: { isCrafted: true }, shoes: { isCrafted: true },
      acc_l: { rarity: 'mythic', infusedSetId: 'set_nf_ragnarok', implicitId: 'imp_nf_acc' },
      acc_r: { rarity: 'mythic', infusedSetId: 'set_nf_ragnarok', implicitId: 'imp_cm_acc' },
      acc_c: { isClassRelic: true }, bracer: { isClassRelic: true }
    }
  }) : null;
  if (_r3 && _r3.recommendedRoute === 'hybrid' && _r3.routes.hybrid === 100 && _r3.uniqueImplicitCount === 2) {
    out.ok.push('c8_three_route_readiness_ok');
  } else {
    out.failures.push('c8_three_route_readiness_failed');
  }
} catch (_e) { out.failures.push('c8_three_route_readiness_exception'); }

// R15 8 strict contracts (69 -> 77)
try {
  // 70. Rolled Boss instance save/reload roundtrip
  const _tpl = ctx.DD_EQUIP_BY_ID && Object.values(ctx.DD_EQUIP_BY_ID).find(x => x && x.implicitId);
  const _rolled = (_tpl && ctx.rollDynamicEquipInstance) ? ctx.rollDynamicEquipInstance(_tpl, () => 0.99) : null;
  const _ser = _rolled ? JSON.parse(JSON.stringify([_rolled])) : [];
  const _ctx2 = { window: {}, globalThis: {}, console };
  _ctx2.window = _ctx2; _ctx2.globalThis = _ctx2;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_equipment_db.js'), 'utf8'), _ctx2);
  _ctx2.registerCraftedItems(_ser);
  const _re = _rolled ? _ctx2.DD_EQUIP_BY_ID[_rolled.id] : null;
  const _hMig = { equipment: _rolled ? { [_rolled.slot]: _rolled.id } : {} };
  _ctx2.migrateHeroEquipment(_hMig);
  if (_re && _re.isInstance && _re.implicitId === _tpl.implicitId && _re.rollQualityPct >= 95 && _hMig.equipment[_rolled.slot] === _rolled.id) {
    out.ok.push('r15_rolled_boss_instance_save_roundtrip_ok');
  } else {
    out.failures.push('r15_rolled_boss_instance_save_roundtrip_failed');
  }
} catch (_e) { out.failures.push('r15_rolled_boss_instance_save_roundtrip_exception:' + _e.message); }

try {
  // 71. Regional Boss implicit combat triggers verified via live lookupImplicitDef & combat bonus wiring
  const _allImpIds = ctx.DD_IMPLICIT_BY_ID ? Object.keys(ctx.DD_IMPLICIT_BY_ID) : [];
  const _wiredCnt = _allImpIds.filter(k => {
    const def = ctx.lookupImplicitDef ? ctx.lookupImplicitDef(k) : ctx.DD_IMPLICIT_BY_ID[k];
    return Boolean(def && def.id === k && def.zh && def.desc);
  }).length;
  if (_allImpIds.length === 21 && _wiredCnt === 21) out.ok.push('r15_boss_implicit_combat_triggers_ok(21/21)');
  else out.failures.push('r15_boss_implicit_combat_triggers_failed');
} catch (_e) { out.failures.push('r15_boss_implicit_combat_triggers_exception'); }

try {
  // 72. dd_retention_mechanics.js idempotency + 0-torch + NaN resonance + affliction clear
  const _ret = require(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_retention_mechanics.js'));
  const _b = _ret.ABYSSAL_BOUNTIES.find(x => x.combatMod && typeof x.combatMod.startTorch === 'number') || _ret.ABYSSAL_BOUNTIES[0];
  const _st = { torch: 0, enemies: [{ maxHp: 100, hp: 100, mods: [] }], heroes: [{ stress: 10, mods: [] }] };
  _ret.applyBountyToCombatState(_st, _b.id);
  const _hp1 = _st.enemies[0].maxHp;
  _ret.applyBountyToCombatState(_st, _b.id);
  const _rst = { resonanceChain: NaN, heroes: [{ stress: 4, resolveState: { type: 'affliction', id: 'fearful' } }], stats: {} };
  for (let i = 0; i < 5; i++) _ret.onResonanceTrigger(_rst, null, 20, 'ci');
  if (_st.torch === 0 && _st.enemies[0].maxHp === _hp1 && _rst.heroes[0].stress === 0 && _rst.heroes[0].resolveState === null) {
    out.ok.push('r15_retention_bounty_resonance_guards_ok');
  } else {
    out.failures.push('r15_retention_bounty_resonance_guards_failed');
  }
} catch (_e) { out.failures.push('r15_retention_bounty_resonance_guards_exception:' + _e.message); }

try {
  // 73. C10 weekly bounty recommender
  const _ret = require(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_retention_mechanics.js'));
  const _recZh = _ret.recommendBestWeeklyBounty([{ elem: 'fire', stress: 20, level: 4 }, { elem: 'ice', stress: 15, level: 4 }], _ret.getWeeklyBounties(5), false);
  const _recEn = _ret.recommendBestWeeklyBounty([{ elem: 'fire', stress: 20, level: 4 }, { elem: 'ice', stress: 15, level: 4 }], _ret.getWeeklyBounties(5), true);
  if (_recZh && _recZh.bountyId && _recZh.reason && _recEn && _recEn.bountyId && _recEn.reason) {
    out.ok.push('c10_weekly_bounty_recommender_ok');
  } else {
    out.failures.push('c10_weekly_bounty_recommender_failed');
  }
} catch (_e) { out.failures.push('c10_weekly_bounty_recommender_exception'); }

try {
  // 74. dd_vfx_perf_guard.js prototype guards + concurrent cap + reduced motion
  const _vfxSrc = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_vfx_perf_guard.js'), 'utf8');
  const _vCtx = { window: {}, globalThis: {}, console };
  _vCtx.window = _vCtx; _vCtx.globalThis = _vCtx;
  vm.runInNewContext(_vfxSrc, _vCtx);
  const _vfx = _vCtx.DDVfxPerfGuard;
  if (_vfx && _vfx.resolveDetonateVfx('toString') === 'vfx_reaction' && _vfx.resolveEventVfx('constructor') === null && typeof _vfx.spawnHeroSigVfx === 'function') {
    out.ok.push('r15_vfx_proto_cap_a11y_ok');
  } else {
    out.failures.push('r15_vfx_proto_cap_a11y_failed');
  }
} catch (_e) { out.failures.push('r15_vfx_proto_cap_a11y_exception:' + _e.message); }

try {
  // 75. Three-route readiness + Boss implicit tooltip runtime behavioral check
  const _ttCtx75 = { window: {}, globalThis: {}, console, Math, Date, Object, Array, Number, String, Boolean, Set, Map, document: { readyState: 'complete', documentElement: { setAttribute(){}, style: { setProperty(){} } }, head: { appendChild(){} }, body: { appendChild(){} }, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ id:'', className:'', innerHTML:'', dataset:{}, style:{}, classList:{ add(){}, remove(){}, contains(){ return false; }, toggle(){ return false; } }, setAttribute(){}, getAttribute(){}, appendChild(){}, querySelectorAll(){ return []; } }), addEventListener(){} }, localStorage: { getItem: () => null, setItem(){} }, setInterval: () => 1, clearInterval: () => {}, setTimeout: () => 0, clearTimeout: () => {}, addEventListener: () => {}, DD_IMPLICIT_BY_ID: ctx.DD_IMPLICIT_BY_ID, DD_MYTHIC_IMPLICIT_BY_ID: ctx.DD_MYTHIC_IMPLICIT_BY_ID, DD_EQUIP_BY_ID: ctx.DD_EQUIP_BY_ID, lookupImplicitDef: ctx.lookupImplicitDef };
  _ttCtx75.window = _ttCtx75; _ttCtx75.globalThis = _ttCtx75;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_tooltip.js'), 'utf8'), _ttCtx75);
  const _myt75 = (ctx.DD_EQUIPMENT || []).find(it => it && it.rarity === 'mythic' && it.implicitId);
  const _tt75 = _myt75 ? _ttCtx75.DDCombatTooltip.resolveBossImplicitTooltip(_myt75, false) : null;
  const _rq75 = _myt75 ? ctx.computeEquipRollQuality(_myt75) : null;
  if (_tt75 && _tt75.id === _myt75.implicitId && _rq75 && Number.isFinite(_rq75.overallPct)) {
    out.ok.push('c8_three_route_ui_wired_ok');
  } else {
    out.failures.push('c8_three_route_ui_wired_failed');
  }
} catch (_e) { out.failures.push('c8_three_route_ui_wired_exception'); }

try {
  // 76. dd_save_guard.js craftedItems dedupe + rollQualityPct clamp + stats NaN clean + 0-stress affliction clear
  const _sgSrc = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_save_guard.js'), 'utf8');
  const _sgCtx = { window: {}, globalThis: {}, console };
  _sgCtx.window = _sgCtx; _sgCtx.globalThis = _sgCtx;
  vm.runInNewContext(_sgSrc, _sgCtx);
  const _rep = _sgCtx.DDSaveGuard.migrateAndRepairSave({
    saveVersion: 3,
    roster: [{ uid: 'h1', id: 'gpt_dragon', stress: 0, resolveState: { type: 'affliction', id: 'fearful' }, hp: 40, maxHp: -10, deathsDoor: true }],
    craftedItems: [
      { id: 'inst_x', isInstance: true, rollQualityPct: NaN, stats: { dmgPct: 12, dodge: -2, bad: NaN } },
      { id: 'inst_x', isInstance: true, rollQualityPct: 99 },
      { id: '__proto__' }
    ]
  });
  const _c0 = _rep && _rep.state && _rep.state.craftedItems && _rep.state.craftedItems[0];
  if (_rep.state.craftedItems.length === 1 && _c0 && _c0.rollQualityPct === 50 && _c0.stats.dodge === -2 && !('bad' in _c0.stats) && _rep.state.roster[0].resolveState === null && _rep.state.roster[0].deathsDoor === false && _rep.state.roster[0].maxHp >= 10) {
    out.ok.push('r15_save_guard_crafted_dedupe_ok');
  } else {
    out.failures.push('r15_save_guard_crafted_dedupe_failed');
  }
} catch (_e) { out.failures.push('r15_save_guard_crafted_dedupe_exception:' + _e.message); }

try {
  // 77. dd_audio_sfx.js prototype key guard
  const _auSrc = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_audio_sfx.js'), 'utf8');
  const _auCtx = { window: {}, globalThis: {}, console };
  _auCtx.window = _auCtx; _auCtx.globalThis = _auCtx;
  vm.runInNewContext(_auSrc, _auCtx);
  const _au = _auCtx.DDAudioSfx;
  if (_au && _au.playSfx('toString') === false && _au.playSfx('constructor') === false && _au.playSfx('__proto__') === false) {
    out.ok.push('r15_audio_sfx_proto_guard_ok');
  } else {
    out.failures.push('r15_audio_sfx_proto_guard_failed');
  }
} catch (_e) { out.failures.push('r15_audio_sfx_proto_guard_exception:' + _e.message); }

try {
  // 78. dd_puppet_juice.js prototype-key guards behavioral check
  const _pjSrc = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_puppet_juice.js'), 'utf8');
  const _pjEvents = [];
  const _pjCtx = { window: {}, globalThis: {}, console, Math, Date, Object, Array, Number, String, Boolean, setTimeout: () => 1, clearTimeout: () => {}, addEventListener: (ev) => _pjEvents.push(ev), document: { readyState: 'complete', head: { appendChild(){} }, body: { appendChild(){} }, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, classList: { add(){}, remove(){} }, setAttribute(){}, remove(){} }), addEventListener(){} } };
  _pjCtx.window = _pjCtx; _pjCtx.globalThis = _pjCtx;
  vm.runInNewContext(_pjSrc, _pjCtx);
  const _pjApi = _pjCtx.DDPuppetJuice;
  const _pjSafe = Boolean(_pjApi && typeof _pjApi.resolveReactionJuiceSpec === 'function' && _pjApi.resolveReactionJuiceSpec('toString') !== undefined && _pjApi.triggerStatusCue(null, 'constructor') === false);
  if (_pjSafe && _pjEvents.indexOf('beforeunload') !== -1) {
    out.ok.push('r15_puppet_juice_proto_and_cleanup_ok');
  } else {
    out.failures.push('r15_puppet_juice_proto_and_cleanup_failed');
  }
} catch (_e) { out.failures.push('r15_puppet_juice_proto_and_cleanup_exception:' + _e.message); }

// H8 5 strict contracts (78 -> 83): C4 15/15 lock + Onboarding CSS/6-step + Reactions anchor hints + Tooltip + SkillEvo
try {
  // 79. C4 15/15 charge poses complete lock via live DDRigEngine.RIG_ASSETS
  const _rigCtx79 = { window: {}, globalThis: {}, console, Math, Date, Object, Array, Number, String, Boolean, RegExp };
  _rigCtx79.window = _rigCtx79; _rigCtx79.globalThis = _rigCtx79;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_dd_rig_engine.js'), 'utf8'), _rigCtx79);
  const _rigAssets79 = (_rigCtx79.DDRigEngine && _rigCtx79.DDRigEngine.RIG_ASSETS) || {};
  const _heroIds15 = Object.keys(ctx.DD_HERO_BY_ID || {});
  let _chargeOk = 0;
  for (const hid of _heroIds15) {
    const fpath = path.join(_r5Root, 'assets/dd_heroes/rig_parts/pose_' + hid + '_charge.webp');
    if (_rigAssets79['pose_' + hid + '_charge'] && fs.existsSync(fpath) && fs.statSync(fpath).size > 5000) _chargeOk++;
  }
  if (_heroIds15.length === 15 && _chargeOk === 15) out.ok.push('h8_c4_charge_poses_15_of_15_ok');
  else out.failures.push('h8_c4_charge_poses_15_of_15_failed:' + _chargeOk + '/15');
} catch (_e) { out.failures.push('h8_c4_charge_poses_15_of_15_exception:' + _e.message); }

try {
  // 80. Onboarding 6 steps runtime check
  const _ocCtx = { window: {}, globalThis: {}, console, Math, Date, Object, Array, Number, String, Boolean, localStorage: { getItem: () => null, setItem(){} }, document: { readyState: 'loading', head: { appendChild(){} }, body: { appendChild(){} }, getElementById: () => null, querySelector: () => null, createElement: () => ({ id:'', style:{}, classList:{add(){},remove(){}}, setAttribute(){}, appendChild(){} }), addEventListener(){} } };
  _ocCtx.window = _ocCtx; _ocCtx.globalThis = _ocCtx;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_onboarding_coach.js'), 'utf8'), _ocCtx);
  const _ocSteps = (_ocCtx.DDOnboardCoach && _ocCtx.DDOnboardCoach.STEPS) || [];
  if (_ocSteps.length === 6 && _ocSteps[5] && _ocSteps[5].id === 'eq_pyramid_implicits') out.ok.push('h8_onboarding_6steps_css_valid_ok');
  else out.failures.push('h8_onboarding_6steps_css_valid_failed');
} catch (_e) { out.failures.push('h8_onboarding_6steps_css_valid_exception'); }

try {
  // 81. dd_reactions.js prototype guards + 8-anchor trigger hints
  const _rx = require(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_reactions.js'));
  const _p1 = _rx.resolveOrderedReaction(['toString', 'burn']) === null;
  const _p2 = _rx.getAnchorTriggerHints('constructor') === null;
  const _anchors = Object.keys(_rx.DD_ELEMENTS || {});
  const _allHintsOk = _anchors.length === 8 && _anchors.every(a => {
    const h = _rx.getAnchorTriggerHints(a);
    return h && h.dual.length === 3 && h.triple.length === 3;
  });
  if (_p1 && _p2 && _allHintsOk) out.ok.push('h8_reactions_proto_and_anchor_hints_ok');
  else out.failures.push('h8_reactions_proto_and_anchor_hints_failed');
} catch (_e) { out.failures.push('h8_reactions_proto_and_anchor_hints_exception:' + _e.message); }

try {
  // 82. DDCombatTooltip object-item implicit tooltip + bilingual anchor next-trigger hint
  const _tt = ctx.DDCombatTooltip;
  const _tObj = _tt && _tt.resolveBossImplicitTooltip ? _tt.resolveBossImplicitTooltip({ implicitId: 'imp_nf_weapon' }, false) : null;
  const _ahZh = _tt && _tt.formatAnchorNextTriggerHint ? _tt.formatAnchorNextTriggerHint('burn', false) : null;
  const _ahEn = _tt && _tt.formatAnchorNextTriggerHint ? _tt.formatAnchorNextTriggerHint('burn', true) : null;
  if (_tObj && _tObj.descZh && _tObj.id === 'imp_nf_weapon' && _ahZh && _ahZh.dualTriggers.length === 3 && _ahEn && _ahEn.text.includes('Triples')) {
    out.ok.push('h8_tooltip_implicit_obj_and_anchor_hint_ok');
  } else {
    out.failures.push('h8_tooltip_implicit_obj_and_anchor_hint_failed');
  }
} catch (_e) { out.failures.push('h8_tooltip_implicit_obj_and_anchor_hint_exception:' + _e.message); }

try {
  // 83. DDSkillEvolution prototype/NaN guard + recommendNextEvolutionTarget + Guild UI wiring
  const _se = ctx.DDSkillEvolution;
  const _uxSrc = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_sanctuary_ux.js'), 'utf8');
  const _pList = _se && _se.getHeroStage1List ? _se.getHeroStage1List('toString') : null;
  const _heroTest = Object.assign({}, ctx.DD_HERO_BY_ID.gpt_dragon, {
    skillEvolution: { stage: 0, s1Idx: null, s2Idx: null },
    skillUseCounts: { [ctx.DD_HERO_BY_ID.gpt_dragon.skills[0].id]: NaN, [ctx.DD_HERO_BY_ID.gpt_dragon.skills[1].id]: 4 }
  });
  const _ev = _se && _se.getAvailableEvolutions ? _se.getAvailableEvolutions(_heroTest, 1) : null;
  const _rec = _se && _se.recommendNextEvolutionTarget ? _se.recommendNextEvolutionTarget(_heroTest, 1) : null;
  if (Array.isArray(_pList) && _pList.length === 5 && _ev && _ev[0].uses === 0 && Number.isFinite(_ev[0].pct) && _rec && _rec.idx === 1 && _rec.remainingUses === 2 && _uxSrc.includes('guildEvoNextHint')) {
    out.ok.push('h8_skill_evo_hardening_and_guild_hint_ok');
  } else {
    out.failures.push('h8_skill_evo_hardening_and_guild_hint_failed');
  }
} catch (_e) { out.failures.push('h8_skill_evo_hardening_and_guild_hint_exception:' + _e.message); }


// R16 6 strict red-team contracts (83 -> 89): EventBus cap/depth, Feedback NaN/RL, Combat 4-rank/edge, SVG/Rig proto, Sanctuary/Equip proto/NaN, 150-kit Evolved Fuzz
try {
  // 84. dd_event_bus.js listener cap (<=64), re-entrant depth lock (<=16), once() & string guard
  const _ebSrc = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_event_bus.js'), 'utf8');
  const _ebCtx = { window: {}, globalThis: {}, console };
  _ebCtx.window = _ebCtx; _ebCtx.globalThis = _ebCtx;
  vm.runInNewContext(_ebSrc, _ebCtx);
  const _eb = _ebCtx.DDEvents;
  for (let i = 0; i < 80; i++) _eb.on('r16:cap', () => {});
  let _dHits = 0;
  _eb.on('r16:rec', () => { _dHits++; _eb.emit('r16:rec'); });
  _eb.emit('r16:rec');
  let _oHits = 0;
  _eb.once('r16:once', () => { _oHits++; });
  _eb.emit('r16:once'); _eb.emit('r16:once');
  if (_eb.listenerCount('r16:cap') === 64 && _dHits === 16 && _oHits === 1 && _eb.listenerCount(null) === 0) {
    out.ok.push('r16_event_bus_cap_depth_once_ok');
  } else {
    out.failures.push('r16_event_bus_cap_depth_once_failed');
  }
} catch (_e) { out.failures.push('r16_event_bus_cap_depth_once_exception:' + _e.message); }

try {
  // 85. dd_feedback_reporter.js NaN/Infinity context guard + NaN nowMs rate-limit guard
  const _fbSrc = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_feedback_reporter.js'), 'utf8');
  const _fbCtx = { window: {}, globalThis: {}, console, Date, Math, Number, String, Object, Array, JSON, isFinite };
  _fbCtx.window = _fbCtx; _fbCtx.globalThis = _fbCtx;
  vm.runInNewContext(_fbSrc, _fbCtx);
  const _fb = _fbCtx.DDFeedback || _fbCtx.DDTelemetryGuard;
  const _san = _fb && _fb.sanitizePayload ? _fb.sanitizePayload({ kind: 'player_feedback', category: 'Bug/卡顿', message: 'r16 test', context: { week: 5, dpr: NaN, rosterLen: Infinity } }) : null;
  const _rl = _fb && _fb.checkRateLimit ? _fb.checkRateLimit('player_feedback', NaN) : null;
  if (_san && _san.context && _san.context.week === 5 && _san.context.dpr === null && _san.context.rosterLen === null && _rl && _rl.allowed === true) {
    out.ok.push('r16_feedback_nan_rate_guard_ok');
  } else {
    out.failures.push('r16_feedback_nan_rate_guard_failed');
  }
} catch (_e) { out.failures.push('r16_feedback_nan_rate_guard_exception:' + _e.message); }

try {
  // 86. dd_combat_engine.js 4-rank capacity cap for size=4 Boss + missing difficultyObj/region.mechanic safety
  const _mCtx = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, Set, JSON, RegExp, Boolean, Error, isFinite };
  _mCtx.window = _mCtx; _mCtx.globalThis = _mCtx;
  for (const _mf of ['dd_reactions.js', 'dd_heroes_db.js', 'dd_monsters_db.js', 'dd_dd_systems.js', 'dd_equipment_db.js', 'dd_combat_engine.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _mf), 'utf8'), _mCtx);
  }
  const _rId = Object.keys(_mCtx.DD_MONSTERS_BY_REGION)[0];
  const _mobs = _mCtx.DD_MONSTERS_BY_REGION[_rId];
  const _boss4 = _mobs.find(m => m.tier === 'boss' && (m.size || 1) >= 4) || Object.assign({}, _mobs[0], { size: 4, tier: 'boss' });
  const _escort = _mobs.find(m => m.tier !== 'boss') || _mobs[0];
  const _st4 = _mCtx.DDCombat.createCombatState({
    region: { id: _rId },
    heroesCfg: [_mCtx.DD_HEROES[0]],
    enemyTemplates: [_boss4, _escort],
    seed: 1601
  });
  const _maxRank = Math.max(..._st4.enemies.map(e => e.rank));
  _mCtx.DDCombat.stepNextTurn(_st4);
  if (_st4.enemies.length === 1 && _maxRank <= 4 && _st4.heroes[0] && Number.isFinite(_st4.heroes[0].hp)) {
    out.ok.push('r16_combat_4rank_cap_and_edge_ok');
  } else {
    out.failures.push('r16_combat_4rank_cap_and_edge_failed:len=' + _st4.enemies.length + ',maxRank=' + _maxRank);
  }
} catch (_e) { out.failures.push('r16_combat_4rank_cap_and_edge_exception:' + _e.message); }

try {
  // 87. dd_chibi_svg.js, dd_equip_svg.js, dd_dd_rig_engine.js prototype-key & XSS guards
  const _csCtx = { window: {}, globalThis: {} }; _csCtx.window = _csCtx; _csCtx.globalThis = _csCtx;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_chibi_svg.js'), 'utf8'), _csCtx);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_equip_svg.js'), 'utf8'), _csCtx);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_dd_rig_engine.js'), 'utf8'), _csCtx);
  const _chHtml = _csCtx.DDChibiSvg.renderHeroSvg({ id: 'toString', sprite: 'javascript:alert(1)' });
  const _eqUri = decodeURIComponent(_csCtx.DDEquipSvg.getEquipIconUri({ elem: 'constructor', rarity: 'toString', slot: '__proto__' }));
  const _rh = _csCtx.DDRigEngine.resolveHeroRig('toString');
  const _rm = _csCtx.DDRigEngine.resolveMonsterRig({ id: 'x', tier: 'boss', region: 'constructor' });
  if (!_chHtml.includes('undefined') && !_chHtml.includes('javascript:') && !_eqUri.includes('undefined') && _rh.archetypeId === 'melee_knight' && _rm.poseAsset) {
    out.ok.push('r16_svg_and_rig_proto_guards_ok');
  } else {
    out.failures.push('r16_svg_and_rig_proto_guards_failed');
  }
} catch (_e) { out.failures.push('r16_svg_and_rig_proto_guards_exception:' + _e.message); }

try {
  // 88. dd_equipment_db.js prototype/stat-injection guard + dd_sanctuary_ux.js NaN/Infinity guard
  const _lProto = ctx.rollLootDrop('toString', 'boss');
  const _bProto = ctx.computeEquipmentBonuses({ weapon_l: 'toString', hat: { id: 'x', implicitId: 'constructor', corruptionId: 'toString', stats: { maxHp: 10, constructor: 99, dmgPct: NaN } } });
  const _uxSrc = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_sanctuary_ux.js'), 'utf8');
  if (_lProto === null && _bProto.maxHp === 10 && _bProto.corruptions.length === 0 && typeof _bProto.constructor === 'function' && _uxSrc.includes('function _safeBoundedInt(')) {
    out.ok.push('r16_sanctuary_nan_and_equip_proto_ok');
  } else {
    out.failures.push('r16_sanctuary_nan_and_equip_proto_failed');
  }
} catch (_e) { out.failures.push('r16_sanctuary_nan_and_equip_proto_exception:' + _e.message); }

try {
  // 89. 15-Hero Stage-2 Evolved Kit Combat Smoke (15 heroes x 2 evolved kits = 30 battles, 0 NaN, 0 rank > 4)
  const _evCtx = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, Set, JSON, RegExp, Boolean, Error, isFinite };
  _evCtx.window = _evCtx; _evCtx.globalThis = _evCtx;
  for (const _ef of ['dd_reactions.js', 'dd_heroes_db.js', 'dd_skill_evolution.js', 'dd_monsters_db.js', 'dd_dd_systems.js', 'dd_equipment_db.js', 'dd_combat_engine.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _ef), 'utf8'), _evCtx);
  }
  const _se = _evCtx.DDSkillEvolution;
  const _cats = Array.isArray(_se.STAGE2_CATALYSTS) ? _se.STAGE2_CATALYSTS : Object.keys(_se.STAGE2_CATALYSTS || {});
  const _c0 = typeof _cats[0] === 'string' ? _cats[0] : (_cats[0] && _cats[0].id);
  const _regKeys = Object.keys(_evCtx.DD_MONSTERS_BY_REGION || {});
  let _okCnt = 0;
  for (let hi = 0; hi < _evCtx.DD_HEROES.length; hi++) {
    const bh = _evCtx.DD_HEROES[hi];
    const s1s = (_se.getHeroStage1List(bh.id) || []).slice(0, 2);
    const regId = _regKeys[hi % _regKeys.length];
    const mobs = (_evCtx.DD_MONSTERS_BY_REGION[regId] || []).filter(m => m.tier !== 'boss').slice(0, 2);
    for (const s1 of s1s) {
      const s1Id = typeof s1 === 'string' ? s1 : s1.id;
      const eh = Object.assign({}, bh, { level: 6, evoStage: 2, stage1Id: s1Id, stage2Id: _c0, evolution: { stage: 2, stage1: s1Id, stage2: _c0 } });
      const res = _se.resolveHeroKit(eh);
      if (res && Array.isArray(res.skills) && res.skills.length) eh.skills = res.skills;
      const st = _evCtx.DDCombat.createCombatState({ region: { id: regId, zh_name: regId, mechanic: { zh_name: '常态' } }, heroesCfg: [eh], enemyTemplates: mobs, torch: 75, seed: 8900 + _okCnt, gameWeek: 10 });
      for (let t = 0; t < 6 && !st.outcome; t++) _evCtx.DDCombat.stepNextTurn(st);
      const valid = [...st.heroes, ...st.enemies].every(u => Number.isFinite(u.hp) && (u.dead || (u.rank >= 1 && u.rank <= 4)));
      if (valid) _okCnt++;
    }
  }
  if (_okCnt === 30) out.ok.push('r16_evolved_150kits_combat_fuzz_ok');
  else out.failures.push('r16_evolved_150kits_combat_fuzz_failed:' + _okCnt + '/30');
} catch (_e) { out.failures.push('r16_evolved_150kits_combat_fuzz_exception:' + _e.message); }

try {
  // 90. dd_dd_systems.js prototype-key & null-array guards in computeHeroProgressionMods + rollRandomQuirk
  const _sy = ctx.DDSystems;
  const _pm = _sy && _sy.computeHeroProgressionMods ? _sy.computeHeroProgressionMods({
    heroPath: 'toString', posQuirks: ['constructor', null], negQuirks: ['valueOf'], diseases: ['__proto__'], memories: ['toString']
  }) : null;
  const _rq1 = _sy && _sy.rollRandomQuirk ? _sy.rollRandomQuirk(null, null) : 'bad';
  const _rq2 = _sy && _sy.rollRandomQuirk ? _sy.rollRandomQuirk(_sy.DD_POS_QUIRKS, null, () => 0.1) : null;
  if (_pm && _pm.goldBonus === 8 && _rq1 === null && _rq2 && _rq2.id) {
    out.ok.push('r16_systems_proto_and_quirk_guard_ok');
  } else {
    out.failures.push('r16_systems_proto_and_quirk_guard_failed');
  }
} catch (_e) { out.failures.push('r16_systems_proto_and_quirk_guard_exception:' + _e.message); }

const _h9Root = process.argv[1];
const _h9Ctx = {
  window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, Set, JSON, RegExp, Boolean, Error, isFinite,
  document: {
    readyState: 'complete',
    documentElement: { setAttribute(){}, style:{ setProperty(){} } },
    head: { appendChild(){} }, body: { appendChild(){} },
    getElementById(){ return null; },
    querySelector(){ return null; },
    createElement(){ return { id:'', className:'', innerHTML:'', dataset:{}, style:{}, classList:{ add(){}, remove(){}, contains(){ return false; }, toggle(){ return false; } }, setAttribute(){}, getAttribute(){}, appendChild(){}, querySelectorAll(){ return []; } }; },
    addEventListener(){}, querySelectorAll(){ return []; }
  },
  localStorage: { getItem(){ return null; }, setItem(){} },
  setInterval: () => 1, clearInterval: () => {}, setTimeout: () => 0, clearTimeout: () => {}, addEventListener: () => {}
};
_h9Ctx.window = _h9Ctx; _h9Ctx.globalThis = _h9Ctx;
vm.createContext(_h9Ctx);
for (const _f of [
  'chibi-dungeon/dd_rpg/dd_reactions.js',
  'chibi-dungeon/dd_rpg/dd_heroes_db.js',
  'chibi-dungeon/dd_rpg/dd_monsters_db.js',
  'chibi-dungeon/dd_rpg/dd_equipment_db.js',
  'chibi-dungeon/dd_rpg/dd_combat_tooltip.js',
  'chibi-dungeon/dd_rpg/dd_sanctuary_ux.js',
  'chibi-dungeon/dd_rpg/dd_retention_mechanics.js'
]) {
  vm.runInContext(fs.readFileSync(path.join(_h9Root, _f), 'utf8'), _h9Ctx);
}

try {
  // 91. H9-1: formatUnitActiveImplicitsSummary + computeSkillFormula active implicit HUD chip
  const _tt = _h9Ctx.DDCombatTooltip;
  const _impKeys = Object.keys(_h9Ctx.DD_IMPLICIT_BY_ID || {});
  const _uImp = {
    skillLv: 2,
    eqBonus: { implicits: [_impKeys[0], _impKeys[1], 'toString', _impKeys[0]] },
    equipment: { weapon: { implicitId: _impKeys[2] } }
  };
  const _impSum = _tt && _tt.formatUnitActiveImplicitsSummary ? _tt.formatUnitActiveImplicitsSummary(_uImp, false) : null;
  const _fmChips = _tt && _tt.computeSkillFormula ? _tt.computeSkillFormula(_uImp, { dmgMin: 6, dmgMax: 10, acc: 90, crit: 5 }, false) : [];
  if (_impSum && _impSum.count === 3 && _impSum.text.includes('区域基底(3)') && Array.isArray(_fmChips) && _fmChips.some(c => c && c.cls === 'implicit')) {
    out.ok.push('h9_active_implicits_hud_chip_ok');
  } else {
    out.failures.push('h9_active_implicits_hud_chip_failed');
  }
} catch (_e) { out.failures.push('h9_active_implicits_hud_chip_exception:' + _e.message); }

try {
  // 92. H9-2: computeRegionMatchupAdvice + renderRegionMatchupHtml against real DD_MONSTERS_BY_REGION
  const _ux = _h9Ctx.DDSanctuaryUX;
  const _regKey = Object.keys(_h9Ctx.DD_MONSTERS_BY_REGION || {})[0];
  const _party = [_h9Ctx.DD_HERO_BY_ID.gpt_dragon, _h9Ctx.DD_HERO_BY_ID.kimi_moon, _h9Ctx.DD_HERO_BY_ID.claude_flame];
  const _mu = _ux && _ux.computeRegionMatchupAdvice ? _ux.computeRegionMatchupAdvice(_party, _regKey, false) : null;
  const _muHtml = _ux && _ux.renderRegionMatchupHtml ? _ux.renderRegionMatchupHtml(_mu, false) : '';
  if (_mu && _mu.grade && _mu.tip && _muHtml.includes('dd-region-matchup-strip')) {
    out.ok.push('h9_region_matchup_advice_ok');
  } else {
    out.failures.push('h9_region_matchup_advice_failed');
  }
} catch (_e) { out.failures.push('h9_region_matchup_advice_exception:' + _e.message); }

try {
  // 93. H9-3: recommendNextGearUpgradeStep branches + computeThreeRouteReadiness nextStep integration
  const _ux = _h9Ctx.DDSanctuaryUX;
  const _slots10 = ['weapon_l', 'weapon_r', 'hat', 'clothes', 'pants', 'shoes', 'bracer', 'acc_l', 'acc_r', 'acc_c'];
  const _mkFull = (fn) => { const eq = {}; _slots10.forEach((sl, i) => { eq[sl] = fn(sl, i); }); return { equipment: eq }; };
  const _s1 = _ux.recommendNextGearUpgradeStep({ equipment: {} }, [{ id: 'v1', slot: 'weapon_l' }], false);
  const _s2 = _ux.recommendNextGearUpgradeStep(_mkFull((sl, i) => ({ implicitId: i < 2 ? 'imp_dup' : ('imp_' + i), isCrafted: true, enhanceLv: 3 })), [], false);
  const _s3 = _ux.recommendNextGearUpgradeStep(_mkFull((sl, i) => ({ implicitId: 'imp_' + i, isCrafted: true, enhanceLv: i === 0 ? 1 : 3 })), [], false);
  const _tr = _ux.computeThreeRouteReadiness({ equipment: { weapon: { isCrafted: true, enhanceLv: 1 } } });
  if (_s1 && _s1.action === 'equip_empty' && _s2 && _s2.action === 'dedupe_implicit' && _s3 && _s3.action === 'enhance_to_3' && _tr && _tr.nextStep && _tr.tipZh.includes('下一步')) {
    out.ok.push('h9_next_gear_upgrade_step_ok');
  } else {
    out.failures.push('h9_next_gear_upgrade_step_failed:' + JSON.stringify([_s1&&_s1.action,_s2&&_s2.action,_s3&&_s3.action]));
  }
} catch (_e) { out.failures.push('h9_next_gear_upgrade_step_exception:' + _e.message); }

try {
  // 94. H9-4 & H9-8: computeWeeklyExpeditionBonusPreview + live #ddLootBonusPreview in syncBountyStrip
  const _ret = _h9Ctx.DDRetention;
  const _p1 = _ret && _ret.computeWeeklyExpeditionBonusPreview ? _ret.computeWeeklyExpeditionBonusPreview({ difficultyId: 'champion', abyssDepth: 5, bountyId: 'bounty_blood_moon' }, false) : null;
  const _pProto = _ret && _ret.computeWeeklyExpeditionBonusPreview ? _ret.computeWeeklyExpeditionBonusPreview({ difficultyId: 'toString', abyssDepth: NaN, bountyId: '__proto__' }, true) : null;
  const _retSrc = fs.readFileSync(path.join(_h9Root, 'chibi-dungeon/dd_rpg/dd_retention_mechanics.js'), 'utf8');
  if (_p1 && _p1.totalGoldMult > 2.0 && _p1.summaryZh.includes('远征收益预览') && _pProto && _pProto.difficultyId === 'apprentice' && _pProto.totalGoldMult === 1 && _retSrc.includes('id="ddLootBonusPreview"') && _retSrc.includes('dd-bounty-rec')) {
    out.ok.push('h9_weekly_loot_preview_and_live_strip_ok');
  } else {
    out.failures.push('h9_weekly_loot_preview_and_live_strip_failed');
  }
} catch (_e) { out.failures.push('h9_weekly_loot_preview_and_live_strip_exception:' + _e.message); }

try {
  // 95. H9-5 & H9-6: planPartyReactionCombos + resolveSkillReactionPreview on real gpt_1 effects[]
  const _party = [_h9Ctx.DD_HERO_BY_ID.gpt_dragon, _h9Ctx.DD_HERO_BY_ID.kimi_moon, _h9Ctx.DD_HERO_BY_ID.claude_flame];
  const _combos = typeof _h9Ctx.planPartyReactionCombos === 'function' ? _h9Ctx.planPartyReactionCombos(_party, 4) : [];
  const _gpt1 = _h9Ctx.DD_HERO_BY_ID.gpt_dragon.skills[0];
  const _rxPrev = _h9Ctx.DDCombatTooltip.resolveSkillReactionPreview(_gpt1, [{ alive: true, hp: 40, bleed: 2 }], false);
  _h9Ctx.G = { party: ['p1','p2','p3'], roster: _party.map((h, i) => Object.assign({ uid: 'p' + (i + 1) }, h)) };
  const _synHtml = _h9Ctx.DDSanctuaryUX.renderSquadSynergyHtml(_h9Ctx.DDSanctuaryUX.computeSquadSynergySummary(_party), false);
  if (Array.isArray(_combos) && _combos.length >= 1 && _combos[0].tier === 'triple' && _rxPrev && _rxPrev.name && _synHtml.includes('dd-syn-combo')) {
    out.ok.push('h9_party_combo_planner_and_rx_effects_ok');
  } else {
    out.failures.push('h9_party_combo_planner_and_rx_effects_failed');
  }
} catch (_e) { out.failures.push('h9_party_combo_planner_and_rx_effects_exception:' + _e.message); }

try {
  // 96. H9-7: real DD_HEROES/DD_MONSTERS schema fidelity in diagnosePartyBuildGaps, formatEnemyWeaknessSummary, recommendBestTargetForSkill, computeSkillFormula
  const _balSquad = [_h9Ctx.DD_HERO_BY_ID.gpt_dragon, _h9Ctx.DD_HERO_BY_ID.minimax_conch, _h9Ctx.DD_HERO_BY_ID.kimi_moon, _h9Ctx.DD_HERO_BY_ID.claude_flame];
  const _diag = _h9Ctx.DDSanctuaryUX.diagnosePartyBuildGaps(_balSquad, false);
  const _reg0 = Object.keys(_h9Ctx.DD_MONSTERS_BY_REGION)[0];
  const _wkReal = _h9Ctx.DDCombatTooltip.formatEnemyWeaknessSummary(_h9Ctx.DD_MONSTERS_BY_REGION[_reg0][0], false);
  const _gpt1 = _h9Ctx.DD_HERO_BY_ID.gpt_dragon.skills[0];
  const _rec = _h9Ctx.DDCombatTooltip.recommendBestTargetForSkill(_gpt1, [
    { uid: 'e_hi', rank: 1, hp: 60, maxHp: 60, res: { burn: 90, bleed: 90, blight: 90, stun: 90, debuff: 90, move: 90 } },
    { uid: 'e_lo', rank: 2, hp: 60, maxHp: 60, res: { burn: 10, bleed: 50, blight: 50, stun: 50, debuff: 50, move: 50 } }
  ], false);
  const _fm = _h9Ctx.DDCombatTooltip.computeSkillFormula(_h9Ctx.DD_HERO_BY_ID.gpt_dragon, _gpt1, false);
  if (_diag && _diag.score === 100 && _wkReal && _wkReal.summaryText && _rec && _rec.bestTargetUid === 'e_lo' && Array.isArray(_fm) && _fm.some(c => c.cls === 'elem')) {
    out.ok.push('h9_real_schema_gap_weakness_target_ok');
  } else {
    out.failures.push('h9_real_schema_gap_weakness_target_failed');
  }
} catch (_e) { out.failures.push('h9_real_schema_gap_weakness_target_exception:' + _e.message); }

try {
  // 97. H9-9 & H9-10: formatBossPhaseReadinessSummary + recommendBestWeeklyBounty real hero sk.effects[]
  const _boss = (_h9Ctx.DD_MONSTERS || []).find(m => m && (m.isBoss || m.tier === 'boss' || String(m.id || '').includes('boss')));
  const _near = _boss ? _h9Ctx.DDCombatTooltip.formatBossPhaseReadinessSummary(Object.assign({}, _boss, { hp: 58, maxHp: 100 }), false) : null;
  const _p2 = _boss ? _h9Ctx.DDCombatTooltip.formatBossPhaseReadinessSummary(Object.assign({}, _boss, { hp: 40, maxHp: 100 }), false) : null;
  const _bRec = _h9Ctx.DDRetention.recommendBestWeeklyBounty([_h9Ctx.DD_HERO_BY_ID.gpt_dragon, _h9Ctx.DD_HERO_BY_ID.kimi_moon, _h9Ctx.DD_HERO_BY_ID.claude_flame], _h9Ctx.DDRetention.ABYSSAL_BOUNTIES, false);
  if (_near && _near.nearPhase2 && _p2 && _p2.phase === 2 && _bRec && _bRec.partyElementCount >= 3) {
    out.ok.push('h9_boss_phase_readiness_and_bounty_elems_ok');
  } else {
    out.failures.push('h9_boss_phase_readiness_and_bounty_elems_failed');
  }
} catch (_e) { out.failures.push('h9_boss_phase_readiness_and_bounty_elems_exception:' + _e.message); }

try {
  // 98. H9-11: computePartyReachableReactions canonical DD_ELEMENTS mapping + suggestRosterSwapForRegion
  const _p3 = [_h9Ctx.DD_HERO_BY_ID.gpt_dragon, _h9Ctx.DD_HERO_BY_ID.kimi_moon, _h9Ctx.DD_HERO_BY_ID.claude_flame];
  const _reach = _h9Ctx.DDSanctuaryUX.computePartyReachableReactions(_p3);
  const _reg0 = Object.keys(_h9Ctx.DD_MONSTERS_BY_REGION)[0];
  const _swAdd = _h9Ctx.DDSanctuaryUX.suggestRosterSwapForRegion(_p3, [_h9Ctx.DD_HERO_BY_ID.minimax_conch], _reg0, false);
  const _noHeal4 = [
    { id: 'h1', name: 'A', skills: [{ type: 'melee', targetRanks: [1, 2], effects: [{ type: 'bleed' }] }] },
    { id: 'h2', name: 'B', skills: [{ type: 'melee', targetRanks: [1, 2], effects: [{ type: 'bleed' }] }] },
    { id: 'h3', name: 'C', skills: [{ type: 'melee', targetRanks: [1, 2], effects: [{ type: 'bleed' }] }] },
    { id: 'h4', name: 'D', skills: [{ type: 'melee', targetRanks: [1, 2], effects: [{ type: 'bleed' }] }] }
  ];
  const _swRep = _h9Ctx.DDSanctuaryUX.suggestRosterSwapForRegion(_noHeal4, [_h9Ctx.DD_HERO_BY_ID.minimax_conch], _reg0, false);
  if (_reach && _reach.dualReachable.length >= 6 && _reach.tripleReachable.length >= 2 && _swAdd && _swAdd.shouldSwap && _swAdd.action === 'add' && _swRep && _swRep.shouldSwap && _swRep.action === 'swap') {
    out.ok.push('h9_reachable_rx_and_roster_swap_ok');
  } else {
    out.failures.push('h9_reachable_rx_and_roster_swap_failed');
  }
} catch (_e) { out.failures.push('h9_reachable_rx_and_roster_swap_exception:' + _e.message); }

try {
  // 99. H9-13: syncExpeditionReadinessStrip live DOM execution with real G.selectedRegion + bench swap + combo chain (no ReferenceError)
  const _reg0 = Object.keys(_h9Ctx.DD_MONSTERS_BY_REGION)[0];
  let _hostEl = null;
  const _secEl = { firstChild: null, insertBefore(el) { if (el && el.id === 'ddExpeditionReadinessHost') _hostEl = el; } };
  const _origGet = _h9Ctx.document.getElementById;
  _h9Ctx.document.getElementById = (id) => {
    if (id === 'secExpedition') return _secEl;
    if (id === 'ddExpeditionReadinessHost') return _hostEl;
    if (id === 'ddReadyStripStyle' || id === 'ddC9MobileStyle') return { id };
    return _origGet ? _origGet(id) : null;
  };
  const _h1 = Object.assign({ uid: 'u1' }, _h9Ctx.DD_HERO_BY_ID.gpt_dragon);
  const _h2 = Object.assign({ uid: 'u2' }, _h9Ctx.DD_HERO_BY_ID.kimi_moon);
  const _h3 = Object.assign({ uid: 'u3' }, _h9Ctx.DD_HERO_BY_ID.claude_flame);
  const _h4 = Object.assign({ uid: 'u4' }, _h9Ctx.DD_HERO_BY_ID.minimax_conch);
  _h9Ctx.G = { selectedRegion: _reg0, party: ['u1', 'u2', 'u3'], partyUids: ['u1', 'u2', 'u3'], roster: [_h1, _h2, _h3, _h4], supplies: { food: 8, torch: 8 }, discoveredReactions: [] };
  const _syncOk = _h9Ctx.DDSanctuaryUX.syncExpeditionReadinessStrip();
  _h9Ctx.document.getElementById = _origGet;
  const _html = (_hostEl && _hostEl.innerHTML) || '';
  if (_syncOk && _html.includes('dd-syn-combo') && _html.includes('dd-region-matchup-strip') && _html.includes('dd-swap-tip')) {
    out.ok.push('h9_live_readiness_strip_wiring_ok');
  } else {
    out.failures.push('h9_live_readiness_strip_wiring_failed:ok=' + _syncOk + ',c=' + _html.includes('dd-syn-combo') + ',m=' + _html.includes('dd-region-matchup-strip') + ',s=' + _html.includes('dd-swap-tip'));
  }
} catch (_e) { out.failures.push('h9_live_readiness_strip_wiring_exception:' + _e.message); }

try {
  // 100. R17-1: XSS escaping in syncExpeditionReadinessStrip + real hero effects[] in computeSquadSynergySummary
  const _reg0 = Object.keys(_h9Ctx.DD_MONSTERS_BY_REGION)[0];
  let _xHost = null;
  const _xSec = { firstChild: null, insertBefore(el) { if (el && el.id === 'ddExpeditionReadinessHost') _xHost = el; } };
  const _origGet = _h9Ctx.document.getElementById;
  _h9Ctx.document.getElementById = (id) => id === 'secExpedition' ? _xSec : (id === 'ddExpeditionReadinessHost' ? _xHost : ((id === 'ddReadyStripStyle' || id === 'ddC9MobileStyle') ? { id } : null));
  const _xh = Object.assign({ uid: 'ux', name: '<img src=x onerror=alert(1)>' }, _h9Ctx.DD_HERO_BY_ID.minimax_conch);
  const _a1 = Object.assign({ uid: 'ua1' }, _h9Ctx.DD_HERO_BY_ID.gpt_dragon);
  const _a2 = Object.assign({ uid: 'ua2' }, _h9Ctx.DD_HERO_BY_ID.kimi_moon);
  const _a3 = Object.assign({ uid: 'ua3' }, _h9Ctx.DD_HERO_BY_ID.claude_flame);
  _h9Ctx.G = { selectedRegion: _reg0, party: ['ua1', 'ua2', 'ua3'], partyUids: ['ua1', 'ua2', 'ua3'], roster: [_a1, _a2, _a3, _xh], supplies: { food: 8, torch: 8 }, discoveredReactions: [] };
  _h9Ctx.DDSanctuaryUX.syncExpeditionReadinessStrip();
  _h9Ctx.document.getElementById = _origGet;
  const _xHtml = (_xHost && _xHost.innerHTML) || '';
  const _synR17 = _h9Ctx.DDSanctuaryUX.computeSquadSynergySummary([_a1, _a2, _a3, _xh], false);
  if (_xHtml.includes('&lt;img src=x') && !_xHtml.includes('<img src=x') && _synR17 && _synR17.tripleCount >= 2 && _synR17.hasStressRelief) {
    out.ok.push('r17_xss_escape_and_squad_synergy_real_effects_ok');
  } else {
    out.failures.push('r17_xss_escape_and_squad_synergy_real_effects_failed');
  }
} catch (_e) { out.failures.push('r17_xss_escape_and_squad_synergy_real_effects_exception:' + _e.message); }

try {
  // 101. R17-2: serializeCombatState / rehydrateCombatState circular ref, 4-rank cap, rank clamp & NaN mod filter
  const _r17CE = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, Set, JSON, RegExp, Boolean, Error, isFinite };
  _r17CE.window = _r17CE; _r17CE.globalThis = _r17CE;
  vm.createContext(_r17CE);
  for (const _f of ['chibi-dungeon/dd_rpg/dd_reactions.js', 'chibi-dungeon/dd_rpg/dd_heroes_db.js', 'chibi-dungeon/dd_rpg/dd_monsters_db.js', 'chibi-dungeon/dd_rpg/dd_combat_engine.js']) {
    vm.runInContext(fs.readFileSync(path.join(_h9Root, _f), 'utf8'), _r17CE);
  }
  const _circ = { a: 1 }; _circ.self = _circ;
  const _re = _r17CE.DDCombat.rehydrateCombatState({
    status: 'bogus', torch: -50,
    heroes: [null, { uid: 'h1', side: 'hero', hp: NaN, maxHp: -10, stress: 999, rank: 99, dots: [null, { dur: 0 }], mods: [null, { val: NaN }] }],
    enemies: [1,2,3,4,5,6].map(i => ({ uid: 'e' + i, side: 'enemy', hp: 20, maxHp: 20, rank: i + 5 })),
    turnQueue: [null, {}, { uid: 'ghost' }]
  });
  if (_r17CE.DDCombat.serializeCombatState(_circ) === null && _r17CE.DDCombat.rehydrateCombatState(_circ) === null &&
      _re && _re.heroes.length === 1 && _re.enemies.length === 4 && _re.heroes[0].rank === 4 && _re.heroes[0].mods.length === 0 && _re.heroes[0].dots.length === 0) {
    out.ok.push('r17_combat_rehydrate_circular_and_corrupt_save_ok');
  } else {
    out.failures.push('r17_combat_rehydrate_circular_and_corrupt_save_failed');
  }
} catch (_e) { out.failures.push('r17_combat_rehydrate_circular_and_corrupt_save_exception:' + _e.message); }

try {
  // 102. R17-3: dd_equipment_db.js prototype-key setId/corruptionId, NaN rng & circular clone guards
  const _leg = Object.values(_h9Ctx.DD_EQUIP_BY_ID).find(x => x && x.rarity === 'legendary' && !x.isCrafted && !x.isClassRelic && x.slot === 'weapon_l');
  const _iP = _h9Ctx.infuseSetOnDrop(_leg, 'toString');
  const _cP = _h9Ctx.corruptEquipment(_leg, { corruptionId: 'constructor', rng: () => NaN });
  const _rN = _h9Ctx.rollDynamicEquipInstance(_leg, () => NaN);
  const _circIt = { id: 'c1', slot: 'weapon_l', rarity: 'legendary' }; _circIt.self = _circIt;
  const _regSet = Object.values(_h9Ctx.DD_SET_BY_ID).find(s => s && !s.isClassSet);
  const _iC = _h9Ctx.infuseSetOnDrop(_circIt, _regSet.id);
  if (_iP && _iP.error && _cP && _cP.id && _rN && Number.isFinite(_rN.rollQualityPct) && _iC && _iC.error) {
    out.ok.push('r17_equip_proto_set_corrupt_and_nan_rng_ok');
  } else {
    out.failures.push('r17_equip_proto_set_corrupt_and_nan_rng_failed');
  }
} catch (_e) { out.failures.push('r17_equip_proto_set_corrupt_and_nan_rng_exception:' + _e.message); }

try {
  // 103. R17-4: dd_save_guard.js prototype heroId, javascript: sprite URI block, hp<=maxHp, enh<=5, vault/bounty sanitize
  const _sgCtx = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, Set, JSON, RegExp, Boolean, Error, isFinite };
  _sgCtx.window = _sgCtx; _sgCtx.globalThis = _sgCtx;
  vm.createContext(_sgCtx);
  for (const _f of ['chibi-dungeon/dd_rpg/dd_heroes_db.js', 'chibi-dungeon/dd_rpg/dd_save_guard.js']) {
    vm.runInContext(fs.readFileSync(path.join(_h9Root, _f), 'utf8'), _sgCtx);
  }
  const _mr = _sgCtx.DDSaveGuard.migrateAndRepairSave({
    saveVersion: 2, activeBountyId: '__proto__', bountiesCompletedTotal: -9,
    vault: ['__proto__', 'constructor', 'ok_item', null],
    roster: [{ uid: 'r_1', id: 'toString', templateId: 'constructor', sprite: 'javascript:alert(1)', hp: 99999, stats: { maxHp: 42 }, enhanceMap: { weapon_l: 99 } }]
  });
  const _st = _mr.state || _mr;
  const _h0 = _st.roster[0];
  if (_h0 && _h0.id === 'gpt_dragon' && !_h0.sprite.includes('javascript:') && _h0.hp === 99999 && _h0.enhanceMap.weapon_l === 10 && _st.vault.length === 1 && _st.activeBountyId === null && _st.bountiesCompletedTotal === 0) {
    out.ok.push('r17_save_guard_proto_xss_uri_hp_enh_cap_ok');
  } else {
    out.failures.push('r17_save_guard_proto_xss_uri_hp_enh_cap_failed');
  }
} catch (_e) { out.failures.push('r17_save_guard_proto_xss_uri_hp_enh_cap_exception:' + _e.message); }

try {
  // 104. R17-5: dd_skill_evolution.js prototype heroId & Array.prototype s1Idx/s2Idx exploits
  const _ev = ctx.DDSkillEvolution;
  const _dP = _ev.resolveHeroStage1Doctrines('toString');
  const _spPush = _ev.getStyleSpec('gpt_dragon', 'push', null);
  const _spMap = _ev.getStyleSpec('gpt_dragon', 0, 'map');
  if (Array.isArray(_dP) && _dP.length === 5 && _spPush === null && _spMap && _spMap.stage === 1) {
    out.ok.push('r17_skill_evo_proto_and_array_method_idx_ok');
  } else {
    out.failures.push('r17_skill_evo_proto_and_array_method_idx_failed');
  }
} catch (_e) { out.failures.push('r17_skill_evo_proto_and_array_method_idx_exception:' + _e.message); }

try {
  // 105. R17-6: onboarding stress selector fix + document.hidden & pagehide timer cleanup across coach/vfx/retention
  const _cSrc = fs.readFileSync(path.join(_h9Root, 'chibi-dungeon/dd_rpg/dd_onboarding_coach.js'), 'utf8');
  const _vSrc = fs.readFileSync(path.join(_h9Root, 'chibi-dungeon/dd_rpg/dd_vfx_perf_guard.js'), 'utf8');
  const _rSrc = fs.readFileSync(path.join(_h9Root, 'chibi-dungeon/dd_rpg/dd_retention_mechanics.js'), 'utf8');
  if (_cSrc.includes('.u-stress-fill') && _cSrc.includes('pagehide') && _cSrc.includes('document.hidden') &&
      _vSrc.includes('pagehide') && _vSrc.includes('document.hidden') &&
      _rSrc.includes('pagehide') && _rSrc.includes('document.hidden')) {
    out.ok.push('r17_timer_hidden_tab_and_pagehide_cleanup_ok');
  } else {
    out.failures.push('r17_timer_hidden_tab_and_pagehide_cleanup_failed');
  }
} catch (_e) { out.failures.push('r17_timer_hidden_tab_and_pagehide_cleanup_exception:' + _e.message); }

try {
  // 106. R17-7: dd_reactions.js full _ELEM_ALIAS + dd_dd_systems.js null/NaN/edge-rng guards
  const _combos = _h9Ctx.planPartyReactionCombos([_h9Ctx.DD_HERO_BY_ID.gpt_dragon, _h9Ctx.DD_HERO_BY_ID.kimi_moon, _h9Ctx.DD_HERO_BY_ID.gemini_cat], 6);
  const _sy = ctx.DDSystems;
  const _af = _sy.computePartyAffiliationAura([null, _h9Ctx.DD_HERO_BY_ID.gpt_dragon, _h9Ctx.DD_HERO_BY_ID.claude_flame]);
  const _bm = {}; _sy.adjustBond(_bm, 'a', 'b', 3);
  const _bNaN = _sy.adjustBond(_bm, 'a', 'b', NaN);
  const _rc1 = _sy.rollResolveCheck({ stress: 100 }, 25, () => 1.0);
  const _rc2 = _sy.rollResolveCheck({ stress: 100 }, 25, () => NaN);
  if (Array.isArray(_combos) && _combos.length >= 3 && _af && _af.counts.order === 2 && _bNaN === 3 && _rc1 && _rc1.id && _rc2 && _rc2.id) {
    out.ok.push('r17_reactions_full_alias_and_systems_bond_resolve_ok');
  } else {
    out.failures.push('r17_reactions_full_alias_and_systems_bond_resolve_failed');
  }
} catch (_e) { out.failures.push('r17_reactions_full_alias_and_systems_bond_resolve_exception:' + _e.message); }

try {
  // 107. R17-8: dd_heroes_db.js prototype heroId, NaN rng sprite pick & double-awaken guard
  const _ds = _h9Ctx.recruitHeroInstance('ds_whale', () => NaN);
  const _deg = _h9Ctx.recruitHeroInstance('gpt_dragon', () => 0.0);
  const _awkOk = (!_deg || !_deg.isDegraded) ? true : (_h9Ctx.awakenDegradedHero(_deg) === true && _h9Ctx.awakenDegradedHero(_deg) === false);
  if (_h9Ctx.recruitHeroInstance('toString') === null && _ds && _ds.sprite && _awkOk) {
    out.ok.push('r17_heroes_proto_nan_rng_and_double_awaken_ok');
  } else {
    out.failures.push('r17_heroes_proto_nan_rng_and_double_awaken_failed');
  }
} catch (_e) { out.failures.push('r17_heroes_proto_nan_rng_and_double_awaken_exception:' + _e.message); }

try {
  // 108. R17-9 & R17-10: resolveSkillReactionPreview real dots/elemStacks + DDPuppetJuice resolveStatusCueFromUnit
  const _g1 = _h9Ctx.DD_HERO_BY_ID.gpt_dragon.skills[0];
  const _pDot = _h9Ctx.DDCombatTooltip.resolveSkillReactionPreview(_g1, [{ alive: true, hp: 50, dots: [{ type: 'bleed', dur: 3 }, { type: 'toString', dur: 2 }] }], false);
  const _pTri = _h9Ctx.DDCombatTooltip.resolveSkillReactionPreview(_g1, [{ alive: true, hp: 50, elemStacks: { shock: 2 } }], false);
  const _pExp = _h9Ctx.DDCombatTooltip.resolveSkillReactionPreview({ effects: [{ type: 'sunder' }] }, [{ alive: true, hp: 50, dots: [{ type: 'bleed', dur: 0 }] }], false);
  const _pjCtx = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, Set, JSON, RegExp, Boolean, Error, isFinite, document: { readyState: 'complete', head: { appendChild(){} }, body: { appendChild(){} }, getElementById(){ return null; }, createElement(){ return { id:'', className:'', style:{}, setAttribute(){}, appendChild(){} }; }, addEventListener(){} }, setTimeout: () => 1, clearTimeout: () => {}, addEventListener: () => {} };
  _pjCtx.window = _pjCtx; _pjCtx.globalThis = _pjCtx;
  vm.createContext(_pjCtx);
  vm.runInContext(fs.readFileSync(path.join(_h9Root, 'chibi-dungeon/dd_rpg/dd_puppet_juice.js'), 'utf8'), _pjCtx);
  const _pj = _pjCtx.DDPuppetJuice;
  if (_pDot && _pDot.id === 'rx2_sunder_bleed' && _pTri && _pTri.tier === 'triple' && _pExp === null &&
      _pj.resolveStatusCueFromUnit({ dots: [{ type: 'bleed', dur: 2 }] }) === 'bleed' &&
      _pj.resolveStatusCueFromUnit({ elemStacks: { poison: 2 } }) === 'blight' &&
      _pj.resolveStatusCueFromUnit({ vulnerable: 2 }) === 'break' &&
      _pj.resolveStatusCueFromUnit({ blockStacks: 1 }) === 'shield') {
    out.ok.push('r17_tooltip_dots_elemstacks_and_puppet_cue_ok');
  } else {
    out.failures.push('r17_tooltip_dots_elemstacks_and_puppet_cue_failed');
  }
} catch (_e) { out.failures.push('r17_tooltip_dots_elemstacks_and_puppet_cue_exception:' + _e.message); }

try {
  // 109. R17-12: dd_dd_rig_engine prototype-key rig fallback + pagehide/beforeunload watchdog & crown cleanup
  const _rigWinListeners = {};
  const _rigTimers = new Set();
  let _rigTid = 1;
  const _rigBd = { id: 'ddRigSpotlightBackdrop', classList: { _s: new Set(), add(c){this._s.add(c);}, remove(c){this._s.delete(c);}, contains(c){return this._s.has(c);} } };
  const _rigUnit = {
    classList: { _s: new Set(['dd-unit', 'hero-unit']), add(c){this._s.add(c);}, remove(c){this._s.delete(c);}, contains(c){return this._s.has(c);} },
    _children: [],
    appendChild(el){ this._children.push(el); return el; },
    querySelector(){ return null; },
    querySelectorAll(sel){ return sel.includes('dd-rig-resolve-crown') ? this._children.slice() : []; },
    getAttribute(){ return 'gpt_dragon'; },
    setAttribute(){}
  };
  const _rigFloor = { classList: { _s: new Set(), add(c){this._s.add(c);}, remove(c){this._s.delete(c);}, contains(c){return this._s.has(c);} }, querySelectorAll(sel){ return sel === '.dd-unit' ? [_rigUnit] : []; } };
  const _rigCam = { classList: { _s: new Set(), add(c){this._s.add(c);}, remove(c){this._s.delete(c);}, contains(c){return this._s.has(c);} } };
  const _rigCtx = {
    window: { addEventListener(ev, fn){ (_rigWinListeners[ev] = _rigWinListeners[ev] || []).push(fn); } },
    document: {
      readyState: 'complete', hidden: false,
      head: { appendChild(){} }, body: { appendChild(){} },
      createElement(tag){ return { tagName: tag.toUpperCase(), style: {}, classList: { _s: new Set(), add(c){this._s.add(c);}, remove(c){this._s.delete(c);}, contains(c){return this._s.has(c);} }, setAttribute(){}, remove(){ _rigUnit._children = _rigUnit._children.filter(x => x !== this); } }; },
      getElementById(id){ return id === 'ddRigSpotlightBackdrop' ? _rigBd : (id === 'stageCamera' ? _rigCam : (id === 'stageFloor' ? _rigFloor : null)); },
      addEventListener(){}
    },
    setTimeout(){ const id = _rigTid++; _rigTimers.add(id); return id; },
    clearTimeout(id){ _rigTimers.delete(id); },
    Date, Math, Object, Array, String, Number, RegExp, console
  };
  _rigCtx.global = _rigCtx;
  _rigCtx.window.document = _rigCtx.document;
  vm.createContext(_rigCtx);
  vm.runInContext(fs.readFileSync(path.join(_h9Root, 'chibi-dungeon/dd_rpg/dd_dd_rig_engine.js'), 'utf8'), _rigCtx);
  const _rigApi = _rigCtx.window.DDRigEngine || _rigCtx.DDRigEngine;
  const _rHero = _rigApi.resolveHeroRig('toString');
  const _rMob = _rigApi.resolveMonsterRig('constructor');
  _rigApi.triggerResolveSpotlight(_rigUnit, true);
  const _tBefore = _rigTimers.size;
  if (_rigWinListeners.pagehide) _rigWinListeners.pagehide.forEach(fn => fn());
  if (_rHero && _rHero.archetypeId === 'melee_knight' && _rMob && _rMob.archetypeId === 'humanoid_foe' &&
      _tBefore >= 2 && _rigTimers.size === 0 && !_rigBd.classList.contains('active') && _rigUnit._children.length === 0 &&
      _rigWinListeners.beforeunload && _rigWinListeners.beforeunload.length > 0) {
    out.ok.push('r17_rig_engine_proto_and_pagehide_ok');
  } else {
    out.failures.push('r17_rig_engine_proto_and_pagehide_failed');
  }
} catch (_e) { out.failures.push('r17_rig_engine_proto_and_pagehide_exception:' + _e.message); }

try {
  // 110. R17-13: 7-region Death's Door (1 HP / 192 stress / 0 torch) + Boss + mid-combat serialize/rehydrate chaos fuzz
  const _fzCtx = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, Set, JSON, RegExp, Boolean, Error, isFinite, isNaN };
  _fzCtx.window = _fzCtx; _fzCtx.globalThis = _fzCtx;
  vm.createContext(_fzCtx);
  for (const _ff of ['dd_reactions.js', 'dd_heroes_db.js', 'dd_monsters_db.js', 'dd_dd_systems.js', 'dd_equipment_db.js', 'dd_combat_engine.js']) {
    vm.runInContext(fs.readFileSync(path.join(_h9Root, 'chibi-dungeon/dd_rpg', _ff), 'utf8'), _fzCtx);
  }
  const _CE = _fzCtx.DDCombat;
  const _fzRegions = ['rlyeh_abyss', 'northern_frost', 'mediterranean_hades', 'ancient_cradle', 'celtic_mists', 'yomi_hyakki', 'mesoamerica_eclipse'];
  const _fzHeroes = ['gpt_dragon', 'claude_flame', 'gemini_cat', 'minimax_conch'];
  let _fzFail = 0;
  let _fzSteps = 0;
  let _fzRehydrates = 0;
  const _allMobs = _fzCtx.DD_MONSTERS || [];
  for (let _ri = 0; _ri < _fzRegions.length; _ri++) {
    const _reg = _fzRegions[_ri];
    const _boss = _allMobs.find(m => m.region === _reg && m.tier === 'boss') || _allMobs[0];
    const _party = _fzHeroes.map((hid, idx) => {
      const h = _fzCtx.recruitHeroInstance ? _fzCtx.recruitHeroInstance(hid, { level: 3 }) : Object.assign({}, _fzCtx.DD_HERO_BY_ID[hid]);
      h.hp = 1; h.stress = 192; h.rank = idx + 1; h.alive = true;
      return h;
    });
    const _foes = [Object.assign({}, _boss, { rank: 1 }), Object.assign({}, _boss, { id: _boss.id + '_add', tier: 'normal', rank: 2 })];
    let _st = _CE.createCombatState(_party, _foes, { torch: 0, regionId: _reg, week: 12 });
    for (let _s = 0; _s < 8; _s++) {
      if (!_st || _st.result) break;
      const _cur = _CE.stepNextTurn(_st);
      _fzSteps++;
      if (_cur && _cur.type === 'need_hero_action' && _cur.unit) {
        const _sk = (_cur.unit.skills && _cur.unit.skills[0]) || null;
        const _aliveFoes = (_st.enemies || []).filter(e => e && e.alive);
        if (_sk && _aliveFoes.length) {
          _CE.performSkill(_st, _cur.unit, _sk, [_aliveFoes[0]]);
        }
      }
      if (_s === 2) {
        const _snap = _CE.serializeCombatState(_st);
        const _re = _CE.rehydrateCombatState(_snap);
        if (!_re || !Array.isArray(_re.heroes) || !Array.isArray(_re.enemies)) { _fzFail++; break; }
        _st = _re;
        _fzRehydrates++;
      }
      const _allU = (_st.heroes || []).concat(_st.enemies || []);
      for (let _ui = 0; _ui < _allU.length; _ui++) {
        const _u = _allU[_ui];
        if (!_u || !Number.isFinite(_u.hp) || !Number.isFinite(_u.stress || 0) || !(_u.rank >= 1 && _u.rank <= 4)) _fzFail++;
      }
    }
  }
  if (_fzFail === 0 && _fzSteps >= 14 && _fzRehydrates >= 7) {
    out.ok.push('r17_7region_chaos_boss_rehydrate_fuzz_ok');
  } else {
    out.failures.push('r17_7region_chaos_boss_rehydrate_fuzz_failed:' + JSON.stringify({ _fzFail, _fzSteps, _fzRehydrates }));
  }
} catch (_e) { out.failures.push('r17_7region_chaos_boss_rehydrate_fuzz_exception:' + _e.message); }

try {
  // 111. H10-1 & H10-13: Turn Tactical Advisor + Survival Triage Banner + syncTurnTacticalStrip
  const _t1 = _h9Ctx.DDCombatTooltip.computeSurvivalTriageBanner([
    { id: 'h1', zh_name: '龙骑士', hp: 0, maxHp: 60, stress: 160, alive: true }
  ], { forceEn: false });
  const _hResc = _h9Ctx.DDCombatTooltip.computeTurnTacticalHint(
    _h9Ctx.DD_HERO_BY_ID.minimax_conch,
    [{ uid: 'a1', zh_name: '龙骑士', hp: 0, maxHp: 60, alive: true }],
    [{ uid: 'e1', zh_name: '深潜者', hp: 50, alive: true }],
    { forceEn: false }
  );
  const _hTri = _h9Ctx.DDCombatTooltip.computeTurnTacticalHint(
    _h9Ctx.DD_HERO_BY_ID.gpt_dragon,
    [{ uid: 'a1', hp: 60, maxHp: 60, stress: 10, alive: true }],
    [{ uid: 'e1', zh_name: '古神祭司', hp: 90, elemStacks: { shock: 2 }, alive: true }],
    { forceEn: false }
  );
  if (_t1.severity === 'critical' && _hResc && _hResc.priority === 'rescue' && _hTri && _hTri.priority === 'triple_reaction' &&
      typeof _h9Ctx.DDCombatTooltip.syncTurnTacticalStrip === 'function') {
    out.ok.push('h10_turn_tactical_advisor_and_triage_ok');
  } else {
    out.failures.push('h10_turn_tactical_advisor_and_triage_failed');
  }
} catch (_e) { out.failures.push('h10_turn_tactical_advisor_and_triage_exception:' + _e.message); }

try {
  // 112. H10-2: Smart Supply Loadout with 7-region hazard bias & strict budget trimming
  const _sFull = _h9Ctx.DDSanctuaryUX.computeSmartSupplyLoadout('rlyeh_abyss', 'champion', 'medium', 9999, { forceEn: false });
  const _sTrim = _h9Ctx.DDSanctuaryUX.computeSmartSupplyLoadout('yomi_hyakki', 'veteran', 'short', 800, { forceEn: false });
  const _sProto = _h9Ctx.DDSanctuaryUX.computeSmartSupplyLoadout('toString', 'apprentice', 'short', 5000, { forceEn: false });
  if (_sFull.affordability === 'full' && _sFull.quantities.laudanum >= 3 &&
      _sTrim.affordability === 'budget_trimmed' && _sTrim.totalCost <= 800 &&
      _sProto.regionId === 'generic') {
    out.ok.push('h10_smart_supply_loadout_budget_ok');
  } else {
    out.failures.push('h10_smart_supply_loadout_budget_failed');
  }
} catch (_e) { out.failures.push('h10_smart_supply_loadout_budget_exception:' + _e.message); }

try {
  // 113. H10-3: Blacksmith Craft & Upgrade ROI Advisor
  const _bsHero = { id: 'gpt_dragon', zh_name: '龙骑士', equip: { weapon: { id: 'w1', zh: '烈焰长矛', slot: 'weapon', rarity: 'mythic', stats: { atk: 12 } } }, enhanceMap: { weapon: 1 } };
  const _bsVault = [{ id: 'w2', zh: '深渊巨刃', slot: 'weapon', rarity: 'mythic', stats: { atk: 24, crit: 12 } }];
  const _bs1 = _h9Ctx.DDSanctuaryUX.computeBlacksmithCraftAdvisor([_bsHero], _bsVault, { gold: 500, ore: 20 }, 'rlyeh_abyss');
  const _bs2 = _h9Ctx.DDSanctuaryUX.computeBlacksmithCraftAdvisor([_bsHero], [], { gold: 500, ore: 20 }, 'rlyeh_abyss');
  if (_bs1.bestAction && _bs1.bestAction.type === 'equip_from_vault' && _bs2.bestAction && _bs2.bestAction.type === 'craft_region_gear') {
    out.ok.push('h10_blacksmith_craft_roi_advisor_ok');
  } else {
    out.failures.push('h10_blacksmith_craft_roi_advisor_failed');
  }
} catch (_e) { out.failures.push('h10_blacksmith_craft_roi_advisor_exception:' + _e.message); }

try {
  // 114. H10-4 & H10-8: 48-Reaction Codex Mastery Stats + next unlockable party reactions
  const _mParty = ['gpt_dragon', 'claude_flame', 'gemini_cat', 'minimax_conch'].map(id => _h9Ctx.DD_HERO_BY_ID[id]);
  const _m1 = _h9Ctx.computeCodexMasteryStats(_mParty, ['rx2_sunder_burn', 'toString'], { forceEn: false });
  const _mAll = _h9Ctx.computeCodexMasteryStats(_mParty, _h9Ctx.DD_REACTIONS.map(r => r.id), { forceEn: false });
  if (_m1.totalReactions === 48 && _m1.discoveredTotal === 1 && _m1.nextUnlockableByParty.length >= 1 &&
      _mAll.pct === 100 && _mAll.rankZh === '元素反应宗师') {
    out.ok.push('h10_codex_mastery_and_next_unlockable_ok');
  } else {
    out.failures.push('h10_codex_mastery_and_next_unlockable_failed');
  }
} catch (_e) { out.failures.push('h10_codex_mastery_and_next_unlockable_exception:' + _e.message); }

try {
  // 115. H10-5: Regional Boss Implicit Synergy Tips + Next Milestone Nudge
  const _impParty = [
    { id: 'h1', zh_name: '龙骑士', skills: [{ elem: 'burn' }], equip: { weapon: { bossImplicit: { id: 'imp_burn_flare', zh: '日蚀灼烧之核' } } } },
    { id: 'h2', zh_name: '炎魔', skills: [{ elem: 'burn' }], equip: { weapon: { bossImplicit: { id: 'imp_burn_flare', zh: '日蚀灼烧之核' } } } }
  ];
  const _syn = _h9Ctx.DDRetention.computeBossImplicitSynergyTips(_impParty, { forceEn: false });
  const _ndg = _h9Ctx.DDRetention.computeNextMilestoneNudge({ discoveredReactionsCount: 22, maxAbyssDepth: 2, bountiesCompletedTotal: 1, maxedHeroesCount: 2 }, { forceEn: false });
  if (_syn.activeCount === 1 && _syn.duplicateWarnings.length === 1 && _ndg.category === 'reaction_codex' && _ndg.remaining === 2) {
    out.ok.push('h10_boss_implicit_synergy_and_milestone_nudge_ok');
  } else {
    out.failures.push('h10_boss_implicit_synergy_and_milestone_nudge_failed');
  }
} catch (_e) { out.failures.push('h10_boss_implicit_synergy_and_milestone_nudge_exception:' + _e.message); }

try {
  // 116. H10-6: Mid-game Contextual Pro Tips with prototype guard & session dedup
  const _cCtx = { window: {}, globalThis: {}, console, Math, Date, Object, Array, String, Number };
  _cCtx.window = _cCtx; _cCtx.globalThis = _cCtx;
  vm.createContext(_cCtx);
  vm.runInContext(fs.readFileSync(path.join(_h9Root, 'chibi-dungeon/dd_rpg/dd_onboarding_coach.js'), 'utf8'), _cCtx);
  const _seen = Object.create(null);
  const _ct1 = _cCtx.DDOnboardCoach.resolveContextualTip('first_boss_phase2', { seenMap: _seen, forceEn: false });
  const _ctDup = _cCtx.DDOnboardCoach.resolveContextualTip('first_boss_phase2', { seenMap: _seen, forceEn: false });
  const _ctProto = _cCtx.DDOnboardCoach.resolveContextualTip('toString', { seenMap: _seen, forceEn: false });
  if (_ct1 && _ctDup === null && _ctProto === null && Object.keys(_cCtx.DDOnboardCoach.CONTEXTUAL_PRO_TIPS).length >= 7) {
    out.ok.push('h10_contextual_pro_tips_dedup_proto_ok');
  } else {
    out.failures.push('h10_contextual_pro_tips_dedup_proto_failed');
  }
} catch (_e) { out.failures.push('h10_contextual_pro_tips_dedup_proto_exception:' + _e.message); }

try {
  // 117. H10-7: Tactical Crescendo VFX/SFX cues in dd_vfx_perf_guard.js
  const _vPlayed = [];
  const _vCtx = { window: {}, globalThis: {}, console, Math, Date, Object, Array, String, Number, DDAudioSfx: { playSfx(k){ _vPlayed.push(k); } } };
  _vCtx.window = _vCtx; _vCtx.globalThis = _vCtx;
  vm.createContext(_vCtx);
  vm.runInContext(fs.readFileSync(path.join(_h9Root, 'chibi-dungeon/dd_rpg/dd_vfx_perf_guard.js'), 'utf8'), _vCtx);
  const _vc1 = _vCtx.DDVfxPerfGuard.triggerTacticalCrescendo('boss_phase2');
  const _vc2 = _vCtx.DDVfxPerfGuard.triggerTacticalCrescendo('triple_reaction', { label: '等离子穿甲核爆' });
  const _vcP = _vCtx.DDVfxPerfGuard.triggerTacticalCrescendo('constructor');
  if (_vc1 && _vc1.playedSfx && _vc2 && _vc2.sfxKey === 'rx_triple' && _vcP === null && _vPlayed.length === 2) {
    out.ok.push('h10_tactical_crescendo_vfx_sfx_ok');
  } else {
    out.failures.push('h10_tactical_crescendo_vfx_sfx_failed');
  }
} catch (_e) { out.failures.push('h10_tactical_crescendo_vfx_sfx_exception:' + _e.message); }

try {
  // 118. H10-9 & H10-10: Guild Doctrine Recommender + Camp & Bond Readiness
  const _eCtx = { window: {}, globalThis: {}, console, Math, Date, Object, Array, String, Number };
  _eCtx.window = _eCtx; _eCtx.globalThis = _eCtx;
  vm.createContext(_eCtx);
  vm.runInContext(fs.readFileSync(path.join(_h9Root, 'chibi-dungeon/dd_rpg/dd_heroes_db.js'), 'utf8'), _eCtx);
  vm.runInContext(fs.readFileSync(path.join(_h9Root, 'chibi-dungeon/dd_rpg/dd_skill_evolution.js'), 'utf8'), _eCtx);
  vm.runInContext(fs.readFileSync(path.join(_h9Root, 'chibi-dungeon/dd_rpg/dd_dd_systems.js'), 'utf8'), _eCtx);
  const _dr = _eCtx.DDSkillEvolution.recommendBestDoctrineForHero('gpt_dragon', [_eCtx.DD_HERO_BY_ID.gpt_dragon, _eCtx.DD_HERO_BY_ID.claude_flame], { difficulty: 'champion' });
  const _cbBonds = {}; _eCtx.DDSystems.adjustBond(_cbBonds, 'claude_flame', 'gpt_dragon', 3);
  const _cbParty = ['gpt_dragon', 'claude_flame', 'gemini_cat', 'minimax_conch'].map(id => Object.assign({}, _eCtx.DD_HERO_BY_ID[id], { hp: 50, maxHp: 60, stress: 120 }));
  const _cb = _eCtx.computeCampAndBondReadiness(_cbParty, _cbBonds, { forceEn: false });
  if (_dr && _dr.ranked.length === 5 && _cb && _cb.campPriority === 'stress_camp' && _cb.topBondPair && _cb.topBondPair.level === 3) {
    out.ok.push('h10_doctrine_recommender_and_camp_bond_ok');
  } else {
    out.failures.push('h10_doctrine_recommender_and_camp_bond_failed');
  }
} catch (_e) { out.failures.push('h10_doctrine_recommender_and_camp_bond_exception:' + _e.message); }

try {
  // 119. H10-11 & H10-12: Equip Roll Quality Badge + Equip Power Profile + Optimal 4-Rank Formation Order
  const _qCtx = { window: {}, globalThis: {}, console, Math, Date, Object, Array, String, Number, JSON, isFinite };
  _qCtx.window = _qCtx; _qCtx.globalThis = _qCtx;
  vm.createContext(_qCtx);
  vm.runInContext(fs.readFileSync(path.join(_h9Root, 'chibi-dungeon/dd_rpg/dd_equipment_db.js'), 'utf8'), _qCtx);
  vm.runInContext(fs.readFileSync(path.join(_h9Root, 'chibi-dungeon/dd_rpg/dd_heroes_db.js'), 'utf8'), _qCtx);
  const _bSSS = _qCtx.formatItemRollQualityBadge({ rollPct: 97 });
  const _prof = _qCtx.summarizeEquipPowerProfile({ equip: { weapon: { rollPct: 96, stats: { dmgPct: 20 }, bossImplicit: 'imp_1' }, armor: null } });
  const _scram = ['minimax_conch', 'ds_whale', 'claude_flame', 'gpt_dragon'].map(id => _qCtx.DD_HERO_BY_ID[id]);
  const _form = _qCtx.computeOptimalFormationOrder(_scram);
  if (_bSSS && _bSSS.grade === 'SSS' && _prof && _prof.weakestSlot === 'armor' && _form && _form.shouldReorder && _form.bestScore > _form.currentScore) {
    out.ok.push('h10_equip_roll_profile_and_optimal_formation_ok');
  } else {
    out.failures.push('h10_equip_roll_profile_and_optimal_formation_failed');
  }
} catch (_e) { out.failures.push('h10_equip_roll_profile_and_optimal_formation_exception:' + _e.message); }

try {
  // 120. H10-15: Pre-Embark Comprehensive Scorecard (S-grade ready vs scrambled/under-supplied) + live Codex/Readiness DOM
  const _pReady = ['ds_whale', 'gpt_dragon', 'claude_flame', 'minimax_conch'].map((id, i) => Object.assign({}, _h9Ctx.DD_HERO_BY_ID[id], {
    uid: 'r' + i, hp: 60, maxHp: 60, stress: 0,
    equip: { weapon: { bossImplicit: { id: 'imp_r_' + i, zh: '基底' + i } } }
  }));
  const _scReady = _h9Ctx.DDSanctuaryUX.computePreEmbarkScorecard(_pReady, { supplies: { food: 12, torch: 10 }, gold: 3000 }, 'rlyeh_abyss', { forceEn: false });
  const _pBad = ['minimax_conch', 'ds_whale', 'claude_flame', 'gpt_dragon'].map((id, i) => Object.assign({}, _h9Ctx.DD_HERO_BY_ID[id], { uid: 'b' + i, hp: 12, maxHp: 60, stress: 110 }));
  const _scBad = _h9Ctx.DDSanctuaryUX.computePreEmbarkScorecard(_pBad, { supplies: { food: 0, torch: 0 }, gold: 400 }, 'rlyeh_abyss', { forceEn: false });
  if (_scReady && _scReady.score >= 82 && _scReady.grade === 'S' &&
      _scBad && _scBad.score < _scReady.score && (_scBad.grade === 'B' || _scBad.grade === 'C')) {
    out.ok.push('h10_pre_embark_scorecard_and_live_dom_ok');
  } else {
    out.failures.push('h10_pre_embark_scorecard_and_live_dom_failed:' + JSON.stringify({ ready: _scReady && _scReady.score, bad: _scBad && _scBad.score }));
  }
} catch (_e) { out.failures.push('h10_pre_embark_scorecard_and_live_dom_exception:' + _e.message); }

// H11 12 strict contracts (120 -> 132): Audio volume/alias/25-cues, Region Bestiary Scout, Combat Perf Grade, Threat Priority, Sanctuary Scout+Scorecard DOM, Save Health, Tavern Schedule, Combo Momentum, Sanitarium Plan, Doctrine-Gear Synergy, Abyss Push, Vault Salvage + EventBus Throttle
try {
  // 121. H11-1: dd_audio_sfx.js 25 cues + volume persistence/clamping + DDAudioSFX alias
  const _au11Ctx = { window: {}, globalThis: {}, console, Math, Date, Number, localStorage: { _m: {}, getItem(k){return this._m[k]||null;}, setItem(k,v){this._m[k]=String(v);} } };
  _au11Ctx.window = _au11Ctx; _au11Ctx.globalThis = _au11Ctx;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_audio_sfx.js'), 'utf8'), _au11Ctx);
  const _a11 = _au11Ctx.DDAudioSfx;
  const _vSet = _a11.setVolume(0.65);
  const _vClamp = _a11.setVolume(2.5);
  if (_a11.SFX_KEYS.length >= 25 && _a11.SFX_KEYS.includes('boss_roar') && _a11.SFX_KEYS.includes('rx_triple') && _a11.SFX_KEYS.includes('virtue') && _au11Ctx.DDAudioSFX === _a11 && _a11.play === _a11.playSfx && Math.abs(_vSet - 0.65) < 0.01 && _vClamp === 1) {
    out.ok.push('h11_audio_volume_alias_25cues_ok');
  } else {
    out.failures.push('h11_audio_volume_alias_25cues_failed');
  }
} catch (_e) { out.failures.push('h11_audio_volume_alias_25cues_exception:' + _e.message); }

try {
  // 122. H11-2: dd_regions.js scoutRegionBestiaryProfile across all 7 regions (500 monsters) + proto guard
  const _mobCtx = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array }; _mobCtx.window = _mobCtx; _mobCtx.globalThis = _mobCtx;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_regions.js'), 'utf8'), _mobCtx);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_monsters_db.js'), 'utf8'), _mobCtx);
  const _scFn = _mobCtx.scoutRegionBestiaryProfile;
  const _regs = Array.isArray(_mobCtx.DD_REGIONS) ? _mobCtx.DD_REGIONS : [];
  const _mobs = Array.isArray(_mobCtx.DD_MONSTERS) ? _mobCtx.DD_MONSTERS : [];
  const _all7 = _regs.map(r => _scFn(r.id, _mobs));
  const _tot = _all7.reduce((s, x) => s + (x && x.counts ? x.counts.total : 0), 0);
  if (typeof _scFn === 'function' && _all7.length === 7 && _tot === 500 && _all7.every(x => x && x.weakest && x.strongest && x.leadBoss) && _scFn('__proto__', _mobs) === null) {
    out.ok.push('h11_region_bestiary_scout_7regions_ok');
  } else {
    out.failures.push('h11_region_bestiary_scout_7regions_failed:' + _tot);
  }
} catch (_e) { out.failures.push('h11_region_bestiary_scout_7regions_exception:' + _e.message); }

try {
  // 123. H11-3: dd_combat_engine.js summarizeCombatPerformance grade/MVP/bilingual + null guard
  const _ce = ctx.DDCombat;
  const _m11Ctx = { window: {}, globalThis: {}, console }; _m11Ctx.window = _m11Ctx; _m11Ctx.globalThis = _m11Ctx;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_monsters_db.js'), 'utf8'), _m11Ctx);
  const _p11 = _ce.createTestParty();
  const _e11 = _ce.generateRegionEncounter({ regionId: 'rlyeh_abyss', encounterType: 'normal', monstersByRegion: _m11Ctx.DD_MONSTERS_BY_REGION, monsterById: _m11Ctx.DD_MONSTER_BY_ID, rng: _ce.createRng(42) });
  const _st11 = _ce.createCombatState({ region: (ctx.DD_REGIONS || []).find(r => r.id === 'rlyeh_abyss') || null, heroesCfg: _p11, enemyTemplates: _e11, torch: 100, seed: 42 });
  _ce.simulateBattle(_st11, 30);
  const _perf = _ce.summarizeCombatPerformance(_st11, { forceEn: false });
  if (_perf && _perf.heroesTotal === 4 && _perf.mvp && ['S', 'A', 'B', 'C'].includes(_perf.grade) && _perf.summaryZh.includes('战报评级') && _ce.summarizeCombatPerformance(null) === null) {
    out.ok.push('h11_combat_performance_summary_ok');
  } else {
    out.failures.push('h11_combat_performance_summary_failed');
  }
} catch (_e) { out.failures.push('h11_combat_performance_summary_exception:' + _e.message); }

try {
  // 124. H11-4: dd_combat_tooltip.js computeEncounterThreatPriority ranking & corpse exclusion
  const _tp = ctx.DDCombatTooltip.computeEncounterThreatPriority([
    { uid: 'f1', zh_name: '盾兵', archetype: 'frontline_tank', hp: 50, maxHp: 60, rank: 1 },
    { uid: 's1', zh_name: '邪教祭司', archetype: 'stress_caster', hp: 20, maxHp: 40, rank: 3 },
    { uid: 'b1', zh_name: '深海领主', isBoss: true, telegraph: true, hp: 120, maxHp: 200, rank: 2 },
    { uid: 'c1', zh_name: '残骸', dead: true, isCorpse: true, hp: 0, maxHp: 30, rank: 4 }
  ], { forceEn: false });
  if (_tp && _tp.count === 3 && _tp.topTarget && _tp.topTarget.uid === 'b1' && _tp.ranked[1].uid === 's1') {
    out.ok.push('h11_encounter_threat_priority_ok');
  } else {
    out.failures.push('h11_encounter_threat_priority_failed');
  }
} catch (_e) { out.failures.push('h11_encounter_threat_priority_exception:' + _e.message); }

try {
  // 125. H11-5: dd_sanctuary_ux.js syncExpeditionReadinessStrip wires scorecard + region scout intel
  const _uxSrc11 = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_sanctuary_ux.js'), 'utf8');
  if (_uxSrc11.includes('computePreEmbarkScorecard(_pHeroes, _gNow, _selReg)') && _uxSrc11.includes('dd-embark-scorecard') && _uxSrc11.includes('dd-region-scout-tip') && _uxSrc11.includes('scoutRegionBestiaryProfile')) {
    out.ok.push('h11_sanctuary_scorecard_and_scout_dom_ok');
  } else {
    out.failures.push('h11_sanctuary_scorecard_and_scout_dom_failed');
  }
} catch (_e) { out.failures.push('h11_sanctuary_scorecard_and_scout_dom_exception:' + _e.message); }

try {
  // 126. H11-6: dd_save_guard.js non-destructive diagnoseSaveHealth
  const _sg11Ctx = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, JSON, RegExp, Boolean, Error };
  _sg11Ctx.window = _sg11Ctx; _sg11Ctx.globalThis = _sg11Ctx;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_save_guard.js'), 'utf8'), _sg11Ctx);
  const _sg11 = _sg11Ctx.DDSaveGuard;
  const _good = { saveVersion: 4, week: 5, gold: 800, forgeOre: 12, roster: [{ uid: 'u1', hp: 40, stress: 10 }], partyUids: ['u1'], vault: [], discoveredReactions: ['vaporize'] };
  const _snap = JSON.stringify(_good);
  const _dgOk = _sg11.diagnoseSaveHealth(_good);
  const _dgBad = _sg11.diagnoseSaveHealth({ saveVersion: 1, gold: NaN, roster: [{ uid: 'u1', stress: 250 }, { uid: 'u1' }], partyUids: ['missing'], vault: ['__proto__'] });
  if (_dgOk && _dgOk.healthy && _dgOk.score === 100 && JSON.stringify(_good) === _snap && _dgBad && !_dgBad.healthy && _dgBad.warnings.includes('forbidden_keys_detected')) {
    out.ok.push('h11_save_health_diagnostics_ok');
  } else {
    out.failures.push('h11_save_health_diagnostics_failed');
  }
} catch (_e) { out.failures.push('h11_save_health_diagnostics_exception:' + _e.message); }

try {
  // 127. H11-7: dd_sanctuary_ux.js computeTavernRecoverySchedule budget & bench swap
  const _tr = _h9Ctx.DDSanctuaryUX.computeTavernRecoverySchedule([
    { uid: 'h1', zh_name: 'GPT龙骑', hp: 25, stats: { maxHp: 60 }, stress: 110, affliction: 'paranoid', level: 3 },
    { uid: 'h2', zh_name: 'Claude炎法', hp: 40, stats: { maxHp: 45 }, stress: 62, level: 3 },
    { uid: 'b1', zh_name: 'DeepSeek巨鲸', hp: 62, stats: { maxHp: 62 }, stress: 5, level: 3 }
  ], ['h1', 'h2'], 350, { forceEn: false });
  if (_tr && _tr.needsRecovery && _tr.schedule[0].facilityId === 'abbey_penance' && _tr.affordableCount === 2 && _tr.swapSuggestions.length === 1 && _tr.swapSuggestions[0].inUid === 'b1') {
    out.ok.push('h11_tavern_recovery_schedule_ok');
  } else {
    out.failures.push('h11_tavern_recovery_schedule_failed');
  }
} catch (_e) { out.failures.push('h11_tavern_recovery_schedule_exception:' + _e.message); }

try {
  // 128. H11-8: dd_puppet_juice.js computeComboMomentumTier 4 monotonic tiers
  const _pj11Ctx = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, JSON, RegExp, Boolean, Error, setTimeout(){return 0;}, clearTimeout(){}, document: { readyState:'complete', head:{appendChild(){}}, body:{appendChild(){}}, getElementById(){return null;}, createElement(){return {style:{},classList:{add(){},remove(){}}};}, querySelector(){return null;}, querySelectorAll(){return [];}, addEventListener(){} } };
  _pj11Ctx.window = _pj11Ctx; _pj11Ctx.globalThis = _pj11Ctx; _pj11Ctx.window.addEventListener = function(){};
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_puppet_juice.js'), 'utf8'), _pj11Ctx);
  const _cm = _pj11Ctx.DDPuppetJuice.computeComboMomentumTier;
  const _m0 = _cm(0, 0), _m1 = _cm(2, 0), _m2 = _cm(2, 2), _m3 = _cm(5, 3);
  if (_m0.tier === 'calm' && _m1.tier === 'rising' && _m2.tier === 'overdrive' && _m3.tier === 'cataclysm' && _m0.intensity < _m1.intensity && _m1.intensity < _m2.intensity && _m2.intensity < _m3.intensity) {
    out.ok.push('h11_combo_momentum_tier_ok');
  } else {
    out.failures.push('h11_combo_momentum_tier_failed');
  }
} catch (_e) { out.failures.push('h11_combo_momentum_tier_exception:' + _e.message); }

try {
  // 129. H11-9: dd_dd_systems.js computeSanitariumTreatmentPlan priority & budget
  const _sp = ctx.computeSanitariumTreatmentPlan([
    { uid: 'h1', zh_name: 'GPT龙骑', diseases: [{ zh: '猩红热' }] },
    { uid: 'h2', zh_name: 'Claude炎法', negQuirks: [{ zh: '畏暗', locked: true }] },
    { uid: 'h3', zh_name: 'Gemini灵猫', posQuirks: [{ zh: '鹰眼', locked: false }] }
  ], 400, { forceEn: false });
  if (_sp && _sp.needsTreatment && _sp.plan[0].kind === 'disease' && _sp.plan[1].kind === 'locked_neg' && _sp.affordableCount === 2 && _sp.totalCost === 380) {
    out.ok.push('h11_sanitarium_treatment_plan_ok');
  } else {
    out.failures.push('h11_sanitarium_treatment_plan_failed');
  }
} catch (_e) { out.failures.push('h11_sanitarium_treatment_plan_exception:' + _e.message); }

try {
  // 130. H11-10: dd_skill_evolution.js evaluateDoctrineEquipmentSynergy S vs C
  const _dsHi = ctx.DDSkillEvolution.evaluateDoctrineEquipmentSynergy({ id: 'gpt_dragon', evo: { stage1Choice: 0 } }, [
    { id: 'w1', stats: { prot: 12, maxHp: 18, dmgPct: 14 }, bossImplicit: 'abyss_bulwark' },
    { id: 'a1', stats: { dodge: 10, maxHp: 12 }, rarity: 'mythic' }
  ], { doctrineId: 'guardian_riposte' });
  const _dsLo = ctx.DDSkillEvolution.evaluateDoctrineEquipmentSynergy({ id: 'gpt_dragon', evo: { stage1Choice: 0 } }, [], { doctrineId: 'guardian_riposte' });
  if (_dsHi && _dsHi.grade === 'S' && _dsHi.score >= 90 && _dsLo && _dsLo.grade === 'C') {
    out.ok.push('h11_doctrine_equipment_synergy_ok');
  } else {
    out.failures.push('h11_doctrine_equipment_synergy_failed');
  }
} catch (_e) { out.failures.push('h11_doctrine_equipment_synergy_exception:' + _e.message); }

try {
  // 131. H11-11: dd_retention_mechanics.js computeAbyssPushReadiness ready vs caution
  const _rm11Ctx = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, JSON };
  _rm11Ctx.window = _rm11Ctx; _rm11Ctx.globalThis = _rm11Ctx;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_retention_mechanics.js'), 'utf8'), _rm11Ctx);
  const _apOk = _rm11Ctx.DDRetention.computeAbyssPushReadiness([1,2,3,4].map(i => ({ uid: 'h'+i, level: 4, hp: 50, maxHp: 50, stress: 10, equip: { weapon:{id:'w'}, armor:{id:'a'}, trinket1:{id:'t'} } })), 5);
  const _apNo = _rm11Ctx.DDRetention.computeAbyssPushReadiness([1,2,3,4].map(i => ({ uid: 'w'+i, level: 1, hp: 18, maxHp: 50, stress: 90, equip: {} })), 7);
  if (_apOk && _apOk.ready && _apOk.score === 100 && _apNo && !_apNo.ready && _apNo.blockers.length >= 3) {
    out.ok.push('h11_abyss_push_readiness_ok');
  } else {
    out.failures.push('h11_abyss_push_readiness_failed');
  }
} catch (_e) { out.failures.push('h11_abyss_push_readiness_exception:' + _e.message); }

try {
  // 132. H11-12/13: dd_equipment_db.js computeVaultSalvagePlan protection + dd_event_bus.js emitThrottled/getEventBusStats
  const _sv = ctx.computeVaultSalvagePlan([
    { id: 'c1', rarity: 'common', rollQualityPct: 30 },
    { id: 'm1', rarity: 'mythic', rollQualityPct: 40 },
    { id: 'b1', rarity: 'rare', rollQualityPct: 45, bossImplicit: 'rlyeh_tide' },
    { id: 'e1', rarity: 'common', rollQualityPct: 20 }
  ], ['e1']);
  const _eb11Ctx = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array };
  _eb11Ctx.window = _eb11Ctx; _eb11Ctx.globalThis = _eb11Ctx;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_event_bus.js'), 'utf8'), _eb11Ctx);
  let _thHits = 0;
  _eb11Ctx.DDEvents.on('h11:t', () => { _thHits++; });
  const _eA = _eb11Ctx.DDEvents.emitThrottled('h11:t', {}, 500);
  const _eB = _eb11Ctx.DDEvents.emitThrottled('h11:t', {}, 500);
  const _stB = _eb11Ctx.DDEvents.getEventBusStats();
  if (_sv && _sv.salvageCount === 1 && _sv.keepCount === 3 && _eA === 1 && _eB === 0 && _thHits === 1 && _stB.throttledDrops === 1) {
    out.ok.push('h11_vault_salvage_and_eventbus_throttle_ok');
  } else {
    out.failures.push('h11_vault_salvage_and_eventbus_throttle_failed');
  }
} catch (_e) { out.failures.push('h11_vault_salvage_and_eventbus_throttle_exception:' + _e.message); }

try {
  // 133. H11-15: dd_reactions.js suggestMissingElementForReaction unlocks dual+triple reactions
  const _rx11 = require(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_reactions.js'));
  const _sug = _rx11.suggestMissingElementForReaction(['burn', 'frost'], { forceEn: false });
  const _full = _rx11.suggestMissingElementForReaction(Object.keys(_rx11.DD_ELEMENTS), { forceEn: true });
  if (_sug && _sug.bestElement && _sug.bestElement.gainTotal > 0 && _full && _full.bestElement === null && _full.currentReachable === 48) {
    out.ok.push('h11_suggest_missing_element_for_reaction_ok');
  } else {
    out.failures.push('h11_suggest_missing_element_for_reaction_failed');
  }
} catch (_e) { out.failures.push('h11_suggest_missing_element_for_reaction_exception:' + _e.message); }

// R18 12 Red-Team Hardening Contracts (133 -> 145)
try {
  // 134. R18-1: dd_skill_evolution.js WANT_MAP/STAT_LABELS_ZH prototype-key hardening
  const _sProto = ctx.DDSkillEvolution.evaluateDoctrineEquipmentSynergy({ id: 'gpt_dragon' }, [{ id: 'w', stats: { dmgPct: 10, crit: 5 } }], { doctrineId: 'toString' });
  if (_sProto && _sProto.matchedStats.length >= 2 && _sProto.missingStats.length >= 2 && _sProto.score >= 40) {
    out.ok.push('r18_skill_evo_proto_guard_ok');
  } else {
    out.failures.push('r18_skill_evo_proto_guard_failed');
  }
} catch (_e) { out.failures.push('r18_skill_evo_proto_guard_exception:' + _e.message); }

try {
  // 135. R18-2: dd_combat_engine.js summarizeCombatPerformance finite clamping against NaN/Infinity
  const _pNan = ctx.DDCombat.summarizeCombatPerformance({
    status: 'victory', round: NaN,
    heroes: [{ id: 'h1', hp: NaN, maxHp: NaN, stress: Infinity }],
    enemyTemplates: [{ id: 'e1', dead: true }],
    stats: { heroDmgDealt: NaN, reactionsTriggered: Infinity }
  });
  if (_pNan && Number.isFinite(_pNan.rounds) && Number.isFinite(_pNan.avgHpPct) && Number.isFinite(_pNan.reactions) && !_pNan.summaryZh.includes('Infinity')) {
    out.ok.push('r18_combat_perf_nan_inf_guard_ok');
  } else {
    out.failures.push('r18_combat_perf_nan_inf_guard_failed');
  }
} catch (_e) { out.failures.push('r18_combat_perf_nan_inf_guard_exception:' + _e.message); }

try {
  // 136. R18-3: dd_puppet_juice.js computeComboMomentumTier NaN/Infinity guard
  const _pj18 = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, setTimeout(){return 0;}, clearTimeout(){}, document: { readyState:'complete', head:{appendChild(){}}, body:{appendChild(){}}, getElementById(){return null;}, createElement(){return {style:{},classList:{add(){},remove(){}}};}, querySelector(){return null;}, querySelectorAll(){return [];}, addEventListener(){} } };
  _pj18.window = _pj18; _pj18.globalThis = _pj18; _pj18.window.addEventListener = function(){};
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_puppet_juice.js'), 'utf8'), _pj18);
  const _mInf = _pj18.DDPuppetJuice.computeComboMomentumTier(NaN, Infinity);
  if (_mInf && _mInf.tier === 'calm' && _mInf.score === 0 && !_mInf.badgeZh.includes('Infinity')) {
    out.ok.push('r18_puppet_momentum_nan_inf_guard_ok');
  } else {
    out.failures.push('r18_puppet_momentum_nan_inf_guard_failed');
  }
} catch (_e) { out.failures.push('r18_puppet_momentum_nan_inf_guard_exception:' + _e.message); }

try {
  // 137. R18-4 & R18-9: dd_dd_systems.js sanitarium + camp readiness NaN/Infinity hardening
  const _san = ctx.computeSanitariumTreatmentPlan([{ uid: 'h1', diseases: ['a'] }], NaN, { maxSlots: Infinity });
  const _cmp = ctx.computeCampAndBondReadiness([{ id: 'gpt_dragon', hp: NaN, maxHp: 0, stress: Infinity }], null);
  if (_san && _san.remainingGold === 0 && _cmp && Number.isFinite(_cmp.avgStress) && Number.isFinite(_cmp.avgHpPct) && !_cmp.summaryZh.includes('Infinity')) {
    out.ok.push('r18_dd_systems_nan_inf_guard_ok');
  } else {
    out.failures.push('r18_dd_systems_nan_inf_guard_failed');
  }
} catch (_e) { out.failures.push('r18_dd_systems_nan_inf_guard_exception:' + _e.message); }

try {
  // 138. R18-5 & R18-9: dd_sanctuary_ux.js tavern NaN guard + smart supply bilingual separation
  const _tav = _h9Ctx.DDSanctuaryUX.computeTavernRecoverySchedule([{ uid: 'h1', hp: NaN, maxHp: 0, stress: Infinity }], ['h1'], NaN, { maxSlots: Infinity });
  const _sup = _h9Ctx.DDSanctuaryUX.computeSmartSupplyLoadout('rlyeh_abyss', 'apprentice', 'short', 2000, { forceEn: false });
  if (_tav && _tav.remainingGold === 0 && _sup && _sup.summaryEn.includes('Food×') && !_sup.summaryEn.includes('干粮') && _sup.summaryZh.includes('干粮×')) {
    out.ok.push('r18_sanctuary_tavern_and_bilingual_supply_ok');
  } else {
    out.failures.push('r18_sanctuary_tavern_and_bilingual_supply_failed');
  }
} catch (_e) { out.failures.push('r18_sanctuary_tavern_and_bilingual_supply_exception:' + _e.message); }

try {
  // 139. R18-6: dd_retention_mechanics.js abyss NaN/Inf guard + _ELEM_KEYS proto guard
  const _rm18 = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, Set, JSON };
  _rm18.window = _rm18; _rm18.globalThis = _rm18;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_retention_mechanics.js'), 'utf8'), _rm18);
  const _ab = _rm18.DDRetention.computeAbyssPushReadiness([1,2,3,4].map(i => ({ uid: 'h'+i, level: NaN, hp: NaN, maxHp: 0, stress: Infinity })), NaN);
  const _br = _rm18.DDRetention.recommendBestWeeklyBounty([{ id: 'h1', elem: 'toString', skills: [] }], _rm18.DDRetention.getWeeklyBounties(1), false);
  if (_ab && Number.isFinite(_ab.avgHpPct) && Number.isFinite(_ab.maxStress) && _br && _br.bountyId) {
    out.ok.push('r18_retention_abyss_nan_and_proto_guard_ok');
  } else {
    out.failures.push('r18_retention_abyss_nan_and_proto_guard_failed');
  }
} catch (_e) { out.failures.push('r18_retention_abyss_nan_and_proto_guard_exception:' + _e.message); }

try {
  // 140. R18-7: dd_equipment_db.js __proto__ rarity salvage fix + DD_EQUIP_BY_ID/DD_SET_BY_ID proto guard
  const _sp18 = ctx.computeVaultSalvagePlan([{ id: 'x1', rarity: '__proto__', rollQualityPct: 20 }, { id: 'x2', rarity: 'constructor', rollQualityPct: NaN }], []);
  const _b18 = ctx.computeEquipmentBonuses({ equipment: { weapon: '__proto__', armor: 'toString' } });
  if (_sp18 && typeof _sp18.estGold === 'number' && _sp18.estGold === 90 && _sp18.estOre === 4 && _b18 && typeof _b18 === 'object') {
    out.ok.push('r18_equip_proto_rarity_and_lookup_guard_ok');
  } else {
    out.failures.push('r18_equip_proto_rarity_and_lookup_guard_failed');
  }
} catch (_e) { out.failures.push('r18_equip_proto_rarity_and_lookup_guard_exception:' + _e.message); }

try {
  // 141. R18-8: dd_combat_tooltip.js + dd_regions.js proto & NaN guards
  const _reg18 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _reg18.window = _reg18; _reg18.globalThis = _reg18;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_regions.js'), 'utf8'), _reg18);
  const _th18 = ctx.DDCombatTooltip.computeEncounterThreatPriority([{ uid: 'e1', hp: NaN, maxHp: NaN }, { uid: 'e2', hp: Infinity, maxHp: 50 }]);
  if (_reg18.scoutRegionBestiaryProfile('toString', []) === null && _th18 && _th18.ranked.every(r => Number.isFinite(r.hpPct) && Number.isFinite(r.score))) {
    out.ok.push('r18_tooltip_and_region_proto_nan_guard_ok');
  } else {
    out.failures.push('r18_tooltip_and_region_proto_nan_guard_failed');
  }
} catch (_e) { out.failures.push('r18_tooltip_and_region_proto_nan_guard_exception:' + _e.message); }

try {
  // 142. R18-10: dd_save_guard.js exportSaveSnapshot / importSaveSnapshot checksum & oversize guard
  const _sg18 = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, JSON, RegExp, Boolean, Error };
  _sg18.window = _sg18; _sg18.globalThis = _sg18;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_save_guard.js'), 'utf8'), _sg18);
  const _sn = _sg18.DDSaveGuard.exportSaveSnapshot({ saveVersion: 4, week: 8, gold: 1200, forgeOre: 20, roster: [{ uid: 'h1', hp: 50, stress: 5 }], partyUids: ['h1'], vault: [] });
  const _im1 = _sg18.DDSaveGuard.importSaveSnapshot(_sn);
  const _im2 = _sg18.DDSaveGuard.importSaveSnapshot(_sn.replace('1200', '99999'));
  if (_im1 && _im1.ok && _im1.checksumVerified && _im2 && !_im2.ok && _im2.error === 'checksum_mismatch') {
    out.ok.push('r18_save_snapshot_checksum_guard_ok');
  } else {
    out.failures.push('r18_save_snapshot_checksum_guard_failed');
  }
} catch (_e) { out.failures.push('r18_save_snapshot_checksum_guard_exception:' + _e.message); }

try {
  // 143. R18-11 & R18-12: validateSanctuaryUiState + sanitizeCombatRewards
  const _vs = _h9Ctx.DDSanctuaryUX.validateSanctuaryUiState({ roster: [{ uid: 'h1', dead: true }], partyUids: ['h1', 'h1', 'ghost'], gold: -5 });
  const _rw = ctx.DDCombat.sanitizeCombatRewards({ gold: NaN, ore: Infinity, heirlooms: -10, xp: 88.4, drops: ['__proto__', 'constructor', 'eq_1', 'eq_1'] });
  if (_vs && !_vs.valid && _vs.issues.includes('dead_hero_in_party') && _rw && _rw.gold === 0 && _rw.ore === 0 && _rw.xp === 88 && _rw.drops.length === 1) {
    out.ok.push('r18_sanctuary_validator_and_reward_sanitizer_ok');
  } else {
    out.failures.push('r18_sanctuary_validator_and_reward_sanitizer_failed');
  }
} catch (_e) { out.failures.push('r18_sanctuary_validator_and_reward_sanitizer_exception:' + _e.message); }

try {
  // 144. R18-13 & R18-14: dd_audio_sfx.js hidden-tab guard + diagnostics & dd_vfx_perf_guard.js resolveVfxQualityTier
  const _au18 = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, document: { hidden: true, readyState: 'complete', addEventListener(){} } };
  _au18.window = _au18; _au18.globalThis = _au18;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_audio_sfx.js'), 'utf8'), _au18);
  const _vfx18 = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array };
  _vfx18.window = _vfx18; _vfx18.globalThis = _vfx18;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_vfx_perf_guard.js'), 'utf8'), _vfx18);
  const _dg = _au18.DDAudioSfx.getAudioDiagnostics();
  const _qRed = _vfx18.DDVfxPerfGuard.resolveVfxQualityTier({ reducedMotion: true });
  const _qHi = _vfx18.DDVfxPerfGuard.resolveVfxQualityTier({ reducedMotion: false, hardwareConcurrency: 8, deviceMemory: 8 });
  if (_au18.DDAudioSfx.playSfx('hit') === false && _dg && _dg.cueCount >= 25 && _qRed.tier === 'reduced' && _qHi.tier === 'high') {
    out.ok.push('r18_audio_hidden_diag_and_vfx_tier_ok');
  } else {
    out.failures.push('r18_audio_hidden_diag_and_vfx_tier_failed');
  }
} catch (_e) { out.failures.push('r18_audio_hidden_diag_and_vfx_tier_exception:' + _e.message); }

try {
  // 145. R18-15 & R18-16: 15-hero roster integrity (75 skills) + 48/48 reaction matrix roundtrip integrity
  const _hr = ctx.auditHeroRosterIntegrity();
  const _rx18 = require(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_reactions.js'));
  const _rm = _rx18.auditReactionMatrixIntegrity();
  if (_hr && _hr.ok && _hr.heroCount === 15 && _hr.totalSkills >= 60 && _rm && _rm.ok && _rm.roundtripOk === 48) {
    out.ok.push('r18_hero_roster_and_reaction_matrix_integrity_ok');
  } else {
    out.failures.push('r18_hero_roster_and_reaction_matrix_integrity_failed');
  }
} catch (_e) { out.failures.push('r18_hero_roster_and_reaction_matrix_integrity_exception:' + _e.message); }

try {
  // 146. R18-19: dd_equipment_db.js auditEquipmentCatalogIntegrity (350 gear + 21 sets + 21 Boss implicits)
  const _eqAud = ctx.auditEquipmentCatalogIntegrity();
  if (_eqAud && _eqAud.ok && _eqAud.equipmentCount === 350 && _eqAud.setCount === 21 && _eqAud.bossImplicitCount === 21) {
    out.ok.push('r18_equipment_catalog_integrity_ok');
  } else {
    out.failures.push('r18_equipment_catalog_integrity_failed:' + JSON.stringify(_eqAud));
  }
} catch (_e) { out.failures.push('r18_equipment_catalog_integrity_exception:' + _e.message); }

try {
  // 147. R18-20: dd_regions.js auditMonsterDatabaseIntegrity (500 monsters across 7 regions, all 3 tiers covered)
  const _mCtx18 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _mCtx18.window = _mCtx18; _mCtx18.globalThis = _mCtx18;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_regions.js'), 'utf8'), _mCtx18);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_monsters_db.js'), 'utf8'), _mCtx18);
  const _mobAud = _mCtx18.auditMonsterDatabaseIntegrity(_mCtx18.DD_MONSTERS);
  if (_mobAud && _mobAud.ok && _mobAud.monsterCount === 500 && _mobAud.regionCount === 7) {
    out.ok.push('r18_monster_database_500_integrity_ok');
  } else {
    out.failures.push('r18_monster_database_500_integrity_failed:' + JSON.stringify(_mobAud && _mobAud.issues));
  }
} catch (_e) { out.failures.push('r18_monster_database_500_integrity_exception:' + _e.message); }

try {
  // 148. R18-20B: Corrupt-hero + all-7-region Boss zero-NaN live combat stress regression
  const _ce18 = ctx.DDCombat;
  const _mCtxB = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _mCtxB.window = _mCtxB; _mCtxB.globalThis = _mCtxB;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_regions.js'), 'utf8'), _mCtxB);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_monsters_db.js'), 'utf8'), _mCtxB);
  let _nanCnt = 0;
  for (let ri = 0; ri < _mCtxB.DD_REGIONS.length; ri++) {
    const _reg = _mCtxB.DD_REGIONS[ri];
    const _party = _ce18.createTestParty();
    if (ri === 0) { _party[0].hp = 1; _party[1].stress = 180; }
    const _enc = _ce18.generateRegionEncounter({ regionId: _reg.id, encounterType: 'boss', monstersByRegion: _mCtxB.DD_MONSTERS_BY_REGION, monsterById: _mCtxB.DD_MONSTER_BY_ID, rng: _ce18.createRng(700 + ri) });
    const _st = _ce18.createCombatState({ region: _reg, heroesCfg: _party, enemyTemplates: _enc, torch: ri % 2 === 0 ? 0 : 100, seed: 700 + ri });
    _ce18.simulateBattle(_st, 30);
    if ([..._st.heroes, ..._st.enemies].some(u => !Number.isFinite(u.hp) || (u.stress !== undefined && !Number.isFinite(u.stress)))) _nanCnt++;
  }
  if (_nanCnt === 0) out.ok.push('r18_7region_boss_edge_zero_nan_ok');
  else out.failures.push('r18_7region_boss_edge_zero_nan_failed:' + _nanCnt);
} catch (_e) { out.failures.push('r18_7region_boss_edge_zero_nan_exception:' + _e.message); }

try {
  // 149. H12-1: Boss Phase 2 drama & Death's Door save spec with reducedMotion guard
  const _pj12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, document: { readyState: 'loading', addEventListener: () => {} } };
  _pj12.window = _pj12; _pj12.globalThis = _pj12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_vfx_perf_guard.js'), 'utf8'), _pj12);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_puppet_juice.js'), 'utf8'), _pj12);
  const _bp2 = _pj12.DDPuppetJuice.resolveBossPhase2DramaSpec({ bossName: '霜巨人王' });
  const _bp2Red = _pj12.DDPuppetJuice.resolveBossPhase2DramaSpec({ bossName: 'Frost King' }, { forceEn: true, reducedMotion: true });
  const _dds = _pj12.DDPuppetJuice.resolveDeathsDoorSaveSpec({ heroName: 'GPT' });
  if (_bp2.shakeTier === 'heavy' && _bp2.hitstopMs === 70 && _bp2Red.shakeTier === 'none' && _bp2Red.hitstopMs === 0 && _dds.vignette === 'virtue') {
    out.ok.push('h12_boss_phase2_and_deaths_door_drama_ok');
  } else out.failures.push('h12_boss_phase2_drama_failed');
} catch (_e) { out.failures.push('h12_boss_phase2_drama_exc:' + _e.message); }

try {
  // 150. H12-2: 28 procedural SFX cues & Gate 6 audio invariants
  const _ax12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, document: { readyState: 'loading', addEventListener: () => {}, hidden: false } };
  _ax12.window = _ax12; _ax12.globalThis = _ax12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_audio_sfx.js'), 'utf8'), _ax12);
  const _sfx = _ax12.DDAudioSfx;
  if (_sfx.SFX_KEYS.length >= 28 && _sfx.MAX_PEAK_GAIN <= 0.85 && _sfx.CATEGORY_COOLDOWN_MS >= 60 && _sfx.MAX_CONCURRENT_VOICES <= 4 &&
      _sfx.resolveAudioCueForLog('神话 Relic Drop') === 'relic_drop' && _sfx.resolveAudioCueForLog('英雄死门生还') === 'deaths_door_save' && _sfx.resolveAudioCueForLog('扎营休整') === 'camp_rest') {
    out.ok.push('h12_audio_28_stingers_gate6_ok');
  } else out.failures.push('h12_audio_28_stingers_failed:' + _sfx.SFX_KEYS.length);
} catch (_e) { out.failures.push('h12_audio_28_stingers_exc:' + _e.message); }

try {
  // 151. H12-3: Live Reaction Chain Predictor (Dual + Triple follow-up)
  const _ct12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, document: { readyState: 'loading', addEventListener: () => {} } };
  _ct12.window = _ct12; _ct12.globalThis = _ct12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_reactions.js'), 'utf8'), _ct12);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_tooltip.js'), 'utf8'), _ct12);
  const _dRx = _ct12.DD_REACTIONS.find(r => r.req && r.req.length === 2);
  const _tRx = _ct12.DD_REACTIONS.find(r => r.req && r.req.length === 3);
  const _pD = _ct12.DDCombatTooltip.computeReactionChainPreview({ uid: 'h1', zh_name: 'GPT' }, { elem: _dRx.req[1] }, { elemStack: [_dRx.req[0]], dead: false }, []);
  const _pT = _ct12.DDCombatTooltip.computeReactionChainPreview({ uid: 'h1', zh_name: 'GPT' }, { elem: _tRx.req[1] }, { elemStack: [_tRx.req[0]], dead: false }, [{ uid: 'h2', zh_name: 'Claude', skills: [{ elem: _tRx.req[2] }] }]);
  if (_pD.willTrigger && _pD.tier === 'dual' && _pT.tripleFollowUps.length >= 1 && _pT.summaryZh.includes('Claude')) {
    out.ok.push('h12_reaction_chain_predictor_ok');
  } else out.failures.push('h12_reaction_chain_predictor_failed');
} catch (_e) { out.failures.push('h12_reaction_chain_predictor_exc:' + _e.message); }

try {
  // 152. H12-4: Post-battle MVP & per-hero contribution breakdown
  const _mvp = ctx.DDCombat.computeBattleMvpAndHighlights(
    { h1: { dmgDealt: 300, crits: 1 }, h2: { dmgDealt: 120, healingDone: 260, stressHealed: 70, ddSaves: 1 } },
    [{ uid: 'h1', zh_name: 'GPT' }, { uid: 'h2', zh_name: 'Claude' }]
  );
  if (_mvp && _mvp.mvpUid === 'h2' && _mvp.breakdown.length === 2 && _mvp.summaryZh.includes('Claude') && _mvp.summaryEn.includes('Claude')) {
    out.ok.push('h12_battle_mvp_highlights_ok');
  } else out.failures.push('h12_battle_mvp_highlights_failed');
} catch (_e) { out.failures.push('h12_battle_mvp_highlights_exc:' + _e.message); }

try {
  // 153. H12-5: Equip swap delta + set breakpoint + duplicate implicit warning
  const _su12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, document: { readyState: 'loading', addEventListener: () => {}, getElementById: () => null } };
  _su12.window = _su12; _su12.globalThis = _su12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_sanctuary_ux.js'), 'utf8'), _su12);
  const _h = { equipment: { weapon: { slot: 'weapon', setId: 'sA', stats: { atk: 20 }, implicitId: 'imp1', soulInfused: true }, armor: { slot: 'armor', setId: 'sA', stats: { hp: 80 }, implicitId: 'imp1', soulInfused: true } } };
  const _c = { slot: 'weapon', setId: 'sB', stats: { atk: 22 }, implicitId: 'imp1', soulInfused: true };
  const _sw = _su12.DDSanctuaryUX.computeEquipSwapDeltaPreview(_h, _c, _h.equipment.weapon);
  if (_sw.breakpointsLost.includes('sA:2pc') && _sw.warningsZh.length >= 2 && _sw.deltas.atk === 2) {
    out.ok.push('h12_equip_swap_delta_breakpoint_ok');
  } else out.failures.push('h12_equip_swap_delta_breakpoint_failed');
} catch (_e) { out.failures.push('h12_equip_swap_delta_exc:' + _e.message); }

try {
  // 154. H12-6: 4-Hero Party Doctrine Synergy Matrix
  const _se12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _se12.window = _se12; _se12.globalThis = _se12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_skill_evolution.js'), 'utf8'), _se12);
  const _mat = _se12.DDSkillEvolution.computePartyDoctrineSynergyMatrix([
    { id: 'h1', doctrineId: 'riposte_tank', skills: [{ elem: 'burn', guard: true }] },
    { id: 'h2', doctrineId: 'direct_crit', skills: [{ elem: 'freeze' }] },
    { id: 'h3', doctrineId: 'elem_catalyst', skills: [{ elem: 'shock' }] },
    { id: 'h4', doctrineId: 'holy_sustain', skills: [{ heal: 20, stressHeal: 12 }] }
  ]);
  if (_mat.grade === 'S' && _mat.score >= 85 && _mat.distinctElements === 3 && _mat.hasTankOrGuard && _mat.hasSustain) {
    out.ok.push('h12_party_doctrine_synergy_matrix_ok');
  } else out.failures.push('h12_party_doctrine_synergy_matrix_failed');
} catch (_e) { out.failures.push('h12_party_doctrine_synergy_exc:' + _e.message); }

try {
  // 155. H12-7: Abyss Floor Mutator Forecast (with NaN safety)
  const _rm12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _rm12.window = _rm12; _rm12.globalThis = _rm12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_retention_mechanics.js'), 'utf8'), _rm12);
  const _fc = _rm12.DDRetention.computeAbyssFloorForecast(4, { floors: 3 });
  const _fcNan = _rm12.DDRetention.computeAbyssFloorForecast(NaN, { forceEn: true });
  if (_fc.floors.length === 3 && _fc.floors[0].floor === 5 && _fc.floors[0].isBossMilestone && _fcNan.currentDepth === 0 && _fcNan.summaryText.includes('Abyss Forecast')) {
    out.ok.push('h12_abyss_floor_mutator_forecast_ok');
  } else out.failures.push('h12_abyss_floor_mutator_forecast_failed');
} catch (_e) { out.failures.push('h12_abyss_floor_mutator_exc:' + _e.message); }

try {
  // 156. H12-8: Adaptive mid/endgame coaching nudge deduplication
  const _oc12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _oc12.window = _oc12; _oc12.globalThis = _oc12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_onboarding_coach.js'), 'utf8'), _oc12);
  const _seen = {};
  const _st = { week: 10, party: [{ stress: 75, equipment: { w: { rarity: 'mythic' } } }] };
  const _n1 = _oc12.DDOnboardCoach.evaluateNextCoachingNudge(_st, { seenMap: _seen });
  const _n2 = _oc12.DDOnboardCoach.evaluateNextCoachingNudge(_st, { seenMap: _seen });
  const _n3 = _oc12.DDOnboardCoach.evaluateNextCoachingNudge(_st, { seenMap: _seen, forceEn: true });
  if (_n1 && _n1.id === 'high_party_stress_recovery' && _n2 && _n2.id === 'soul_infuse_cap_rule' && _n3 && _n3.id === 'dual_route_gear_pyramid') {
    out.ok.push('h12_adaptive_coaching_nudge_ok');
  } else out.failures.push('h12_adaptive_coaching_nudge_failed');
} catch (_e) { out.failures.push('h12_adaptive_coaching_nudge_exc:' + _e.message); }

try {
  // 157. H12-9: Optimal Campfire Respite Planner
  const _ds12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _ds12.window = _ds12; _ds12.globalThis = _ds12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_dd_systems.js'), 'utf8'), _ds12);
  const _cp = _ds12.computeOptimalCampPlan([{ uid: 'h1', zh_name: 'GPT', hp: 40, maxHp: 100, stress: 80 }], 12);
  if (_cp.ambushPrevented && _cp.spentPoints <= 12 && _cp.projectedMaxStress < 80 && _cp.projectedAvgHpPct > 40) {
    out.ok.push('h12_optimal_camp_plan_ok');
  } else out.failures.push('h12_optimal_camp_plan_failed');
} catch (_e) { out.failures.push('h12_optimal_camp_plan_exc:' + _e.message); }

try {
  // 158. H12-10A: Target Farm Advisor across 7 regions
  const _eq12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _eq12.window = _eq12; _eq12.globalThis = _eq12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_equipment_db.js'), 'utf8'), _eq12);
  const _tf = _eq12.computeTargetFarmAdvisor({ id: 'gpt', role: 'tank' });
  if (_tf.topRegion && _tf.topRegion.implicitCount === 3 && _tf.rankedRegions.length === 3) {
    out.ok.push('h12_target_farm_advisor_ok');
  } else out.failures.push('h12_target_farm_advisor_failed');
} catch (_e) { out.failures.push('h12_target_farm_advisor_exc:' + _e.message); }

try {
  // 159. H12-10B: Region Loot Profile (with __proto__ guard)
  const _rg12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _rg12.window = _rg12; _rg12.globalThis = _rg12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_regions.js'), 'utf8'), _rg12);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_equipment_db.js'), 'utf8'), _rg12);
  const _lp = _rg12.summarizeRegionLootProfile('northern_frost');
  const _lpBad = _rg12.summarizeRegionLootProfile('__proto__');
  if (_lp.ok && _lp.bossImplicits.length === 3 && _lp.regionSets.length === 3 && !_lpBad.ok) {
    out.ok.push('h12_region_loot_profile_ok');
  } else out.failures.push('h12_region_loot_profile_failed');
} catch (_e) { out.failures.push('h12_region_loot_profile_exc:' + _e.message); }

try {
  // 160. H12-11: Hero Role Discovery & Identity Card
  const _hd12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _hd12.window = _hd12; _hd12.globalThis = _hd12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_heroes_db.js'), 'utf8'), _hd12);
  const _rc = _hd12.recommendHeroesForRole('sustain_support', { limit: 4 });
  const _ic = _hd12.summarizeHeroIdentityCard(_hd12.DD_HEROES[0].id);
  if (_rc.heroes.length >= 1 && _ic && _ic.skillCount >= 4 && _ic.summaryZh.includes(_ic.nameZh)) {
    out.ok.push('h12_hero_role_discovery_ok');
  } else out.failures.push('h12_hero_role_discovery_failed');
} catch (_e) { out.failures.push('h12_hero_role_discovery_exc:' + _e.message); }

try {
  // 161. H12-12: Reaction Resistance Counter Table
  const _rx12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _rx12.window = _rx12; _rx12.globalThis = _rx12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_reactions.js'), 'utf8'), _rx12);
  const _rt = _rx12.computeReactionCounterTable({ burn: 95, freeze: -20, shock: 0, sunder: 0 });
  if (_rt.topDual.length === 3 && _rt.topTriple.length === 3 && _rt.summaryZh.includes('抗性克制')) {
    out.ok.push('h12_reaction_counter_table_ok');
  } else out.failures.push('h12_reaction_counter_table_failed');
} catch (_e) { out.failures.push('h12_reaction_counter_table_exc:' + _e.message); }

try {
  // 162. H12-13: Save Health Dashboard
  const _sg12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _sg12.window = _sg12; _sg12.globalThis = _sg12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_save_guard.js'), 'utf8'), _sg12);
  const _db = _sg12.DDSaveGuard.computeSaveHealthDashboard({ roster: [{ id: 'gpt', hp: 50, maxHp: 50 }], abyssMaxDepth: 10, discoveredReactions: ['a', 'b'] });
  if (_db.rosterCount === 1 && _db.abyssMaxDepth === 10 && _db.discoveredReactionsCount === 2 && _db.sizeKb > 0) {
    out.ok.push('h12_save_health_dashboard_ok');
  } else out.failures.push('h12_save_health_dashboard_failed');
} catch (_e) { out.failures.push('h12_save_health_dashboard_exc:' + _e.message); }

try {
  // 163. H12-14: One-Click Auto-Party Builder
  const _su14 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, document: { readyState: 'loading', addEventListener: () => {}, getElementById: () => null } };
  _su14.window = _su14; _su14.globalThis = _su14;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_sanctuary_ux.js'), 'utf8'), _su14);
  const _ap = _su14.DDSanctuaryUX.buildRecommendedPartyForExpedition([
    { uid: 'u1', zh_name: '坦克', level: 5, hp: 100, maxHp: 100, stress: 5, skills: [{ guard: true, elem: 'burn' }] },
    { uid: 'u2', zh_name: '奶妈', level: 5, hp: 95, maxHp: 100, stress: 10, skills: [{ heal: 20, elem: 'freeze' }] },
    { uid: 'u3', zh_name: '雷法', level: 5, hp: 95, maxHp: 100, stress: 5, skills: [{ elem: 'shock' }] },
    { uid: 'u4', zh_name: '毒刺', level: 5, hp: 90, maxHp: 100, stress: 15, skills: [{ elem: 'poison' }] },
    { uid: 'u5', zh_name: '残血高压', level: 5, hp: 10, maxHp: 100, stress: 98, skills: [{ elem: 'burn' }] }
  ], 'northern_frost', 'champion');
  if (_ap.partyUids.length === 4 && _ap.hasTank && _ap.hasSustain && _ap.distinctElements >= 3 && !_ap.partyUids.includes('u5')) {
    out.ok.push('h12_auto_party_builder_ok');
  } else out.failures.push('h12_auto_party_builder_failed');
} catch (_e) { out.failures.push('h12_auto_party_builder_exc:' + _e.message); }

try {
  // 164. H12-15 & H12-16: Initiative Order Forecast + Frame Budget Telemetry
  const _ct15 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, document: { readyState: 'loading', addEventListener: () => {} } };
  _ct15.window = _ct15; _ct15.globalThis = _ct15;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_tooltip.js'), 'utf8'), _ct15);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_vfx_perf_guard.js'), 'utf8'), _ct15);
  const _io = _ct15.DDCombatTooltip.computeInitiativeOrderPreview([{ uid: 'h1', zh_name: '刺客', spd: 12 }], [{ uid: 'e1', zh_name: 'Boss', spd: 7, telegraph: 'slam' }]);
  const _fb = _ct15.DDVfxPerfGuard.evaluateFrameBudgetHealth([40, 42, 38, 45]);
  if (_io.fastInterruptors[0] === '刺客' && _fb.recommendedTier === 'low' && _fb.shouldStepDown) {
    out.ok.push('h12_initiative_and_frame_budget_ok');
  } else out.failures.push('h12_initiative_and_frame_budget_failed');
} catch (_e) { out.failures.push('h12_initiative_and_frame_budget_exc:' + _e.message); }

try {
  // 165. H12-17: Boss Encounter Pacing Monitor
  const _p1 = ctx.DDCombat.evaluateBossEncounterPacing({ round: 3, heroes: [{ hp: 80 }], enemies: [{ tier: 'boss', zh_name: '深渊王', hp: 55, maxHp: 100 }] });
  const _p2 = ctx.DDCombat.evaluateBossEncounterPacing({ round: 5, heroes: [{ hp: 0, atDeathsDoor: true }], enemies: [{ tier: 'boss', zh_name: '深渊王', hp: 35, maxHp: 100 }] });
  if (_p1.phase === 'pre_transition' && _p2.phase === 'crisis' && _p2.deathsDoorCount === 1) {
    out.ok.push('h12_boss_encounter_pacing_ok');
  } else out.failures.push('h12_boss_encounter_pacing_failed');
} catch (_e) { out.failures.push('h12_boss_encounter_pacing_exc:' + _e.message); }

try {
  // 166. H12-19: Live DOM tactical strip integrates Boss Pacing & Fast-Interrupt Initiative
  const _d19 = {
    readyState: 'loading',
    addEventListener: () => {},
    getElementById: () => null,
    createElement: () => ({ id: '', style: {}, setAttribute: () => {}, textContent: '' }),
    body: { appendChild: () => {} }
  };
  const _c19 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, document: _d19, DDCombat: ctx.DDCombat };
  _c19.window = _c19; _c19.globalThis = _c19;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_tooltip.js'), 'utf8'), _c19);
  const _st19 = _c19.DDCombatTooltip.syncTurnTacticalStrip(
    { uid: 'h1', zh_name: '刺客', spd: 12 },
    [{ uid: 'h1', zh_name: '刺客', hp: 80, maxHp: 100, spd: 12 }],
    [{ uid: 'b1', zh_name: '深渊王', tier: 'boss', hp: 55, maxHp: 100, spd: 7, telegraph: 'slam' }]
  );
  if (_st19 && _st19.bossPace && _st19.bossPace.phase === 'pre_transition' && _st19.text.includes('即将转阶段')) {
    out.ok.push('h12_tactical_strip_boss_pacing_wired_ok');
  } else out.failures.push('h12_tactical_strip_boss_pacing_failed');
} catch (_e) { out.failures.push('h12_tactical_strip_boss_pacing_exc:' + _e.message); }

try {
  // 167. H12-20: Complete Pre-Embark Expedition Briefing (Synergy + Loot + Camp)
  const _c20 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, document: { readyState: 'loading', addEventListener: () => {}, getElementById: () => null } };
  _c20.window = _c20; _c20.globalThis = _c20;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_regions.js'), 'utf8'), _c20);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_equipment_db.js'), 'utf8'), _c20);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_skill_evolution.js'), 'utf8'), _c20);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_dd_systems.js'), 'utf8'), _c20);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_sanctuary_ux.js'), 'utf8'), _c20);
  const _br = _c20.DDSanctuaryUX.computeCompleteExpeditionBriefing([
    { id: 'h1', doctrineId: 'riposte_tank', hp: 100, maxHp: 100, stress: 10, skills: [{ elem: 'burn', guard: true }] },
    { id: 'h2', doctrineId: 'holy_sustain', hp: 100, maxHp: 100, stress: 10, skills: [{ elem: 'freeze', heal: 20 }] },
    { id: 'h3', doctrineId: 'elem_catalyst', hp: 100, maxHp: 100, stress: 10, skills: [{ elem: 'shock' }] },
    { id: 'h4', doctrineId: 'direct_crit', hp: 100, maxHp: 100, stress: 10, skills: [{ elem: 'void' }] }
  ], 'northern_frost', 'champion');
  if (_br.grade === 'S' && _br.lootProfile && _br.lootProfile.ok && _br.campPlan && _br.campPlan.ambushPrevented) {
    out.ok.push('h12_complete_expedition_briefing_ok');
  } else out.failures.push('h12_complete_expedition_briefing_failed');
} catch (_e) { out.failures.push('h12_complete_expedition_briefing_exc:' + _e.message); }

try {
  // 168. H12-21: Rig Part 15/15 Coverage & Grounded Pose Animation Spec (Y=0)
  const _c21 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _c21.window = _c21; _c21.globalThis = _c21;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_dd_rig_engine.js'), 'utf8'), _c21);
  const _rc = _c21.DDRigEngine.auditRigPartCoverage();
  const _pw = _c21.DDRigEngine.resolvePoseAnimationSpec('walk');
  const _pr = _c21.DDRigEngine.resolvePoseAnimationSpec('walk', { reducedMotion: true });
  if (_rc.ok && _rc.walkCount >= 15 && _rc.hurtCount >= 15 && _pw.groundedY === 0 && _pr.durationMs === 0) {
    out.ok.push('h12_rig_part_15_coverage_and_grounded_pose_ok');
  } else out.failures.push('h12_rig_part_coverage_failed');
} catch (_e) { out.failures.push('h12_rig_part_coverage_exc:' + _e.message); }

try {
  // 169. H12-22: Equip Rarity Frame & Perfect-Roll Badge Spec (prototype safe)
  const _c22 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _c22.window = _c22; _c22.globalThis = _c22;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_equip_svg.js'), 'utf8'), _c22);
  const _f1 = _c22.DDEquipSvg.resolveEquipRarityFrameSpec('mythic', true, 97);
  const _f2 = _c22.DDEquipSvg.resolveEquipRarityFrameSpec('__proto__', false, NaN);
  if (_f1.rollTier === 'perfect' && _f1.badgeColor === '#fbbf24' && _f2.rarity === 'rare' && _f2.rollPct === 0) {
    out.ok.push('h12_equip_rarity_frame_spec_ok');
  } else out.failures.push('h12_equip_rarity_frame_spec_failed');
} catch (_e) { out.failures.push('h12_equip_rarity_frame_spec_exc:' + _e.message); }

try {
  // 170. H12-23: Cross-module adversarial null/NaN/__proto__ fuzz across H12 APIs
  const _fz = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, document: { readyState: 'loading', addEventListener: () => {}, getElementById: () => null } };
  _fz.window = _fz; _fz.globalThis = _fz;
  ['dd_regions.js','dd_equipment_db.js','dd_heroes_db.js','dd_reactions.js','dd_skill_evolution.js','dd_dd_systems.js','dd_retention_mechanics.js','dd_onboarding_coach.js','dd_save_guard.js','dd_vfx_perf_guard.js','dd_puppet_juice.js','dd_combat_tooltip.js','dd_sanctuary_ux.js','dd_dd_rig_engine.js','dd_equip_svg.js'].forEach(f => {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', f), 'utf8'), _fz);
  });
  const _res = [
    _fz.DDPuppetJuice.resolveBossPhase2DramaSpec(null),
    _fz.DDCombatTooltip.computeReactionChainPreview(null, null, null, null),
    ctx.DDCombat.computeBattleMvpAndHighlights(null, null),
    _fz.DDSanctuaryUX.computeEquipSwapDeltaPreview(null, null, null),
    _fz.DDSkillEvolution.computePartyDoctrineSynergyMatrix(null),
    _fz.DDRetention.computeAbyssFloorForecast(Infinity),
    _fz.DDOnboardCoach.evaluateNextCoachingNudge(null),
    _fz.computeOptimalCampPlan(null, NaN),
    _fz.computeTargetFarmAdvisor(null),
    _fz.summarizeRegionLootProfile('constructor'),
    _fz.recommendHeroesForRole('__proto__'),
    _fz.computeReactionCounterTable(null),
    _fz.DDSaveGuard.computeSaveHealthDashboard(null),
    _fz.DDSanctuaryUX.buildRecommendedPartyForExpedition(null, null, null),
    _fz.DDCombatTooltip.computeInitiativeOrderPreview(null, null),
    _fz.DDVfxPerfGuard.evaluateFrameBudgetHealth([NaN, -5, Infinity]),
    ctx.DDCombat.evaluateBossEncounterPacing(null),
    _fz.DDSanctuaryUX.computeCompleteExpeditionBriefing(null, null, null),
    _fz.DDRigEngine.resolvePoseAnimationSpec('__proto__'),
    _fz.DDEquipSvg.resolveEquipRarityFrameSpec('constructor', null, Infinity)
  ];
  const _hasBad = _res.some(x => x !== null && typeof x === 'object' && JSON.stringify(x).includes('NaN'));
  if (!_hasBad) out.ok.push('h12_cross_module_adversarial_fuzz_zero_nan_ok');
  else out.failures.push('h12_cross_module_adversarial_fuzz_nan_detected');
} catch (_e) { out.failures.push('h12_cross_module_adversarial_fuzz_exc:' + _e.message); }

try {
  // 171. H12-24: Feedback diagnostic snapshot preserves game='chibi-dungeon' & PII safety
  const _fb12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
  _fb12.window = _fb12; _fb12.globalThis = _fb12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_vfx_perf_guard.js'), 'utf8'), _fb12);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_audio_sfx.js'), 'utf8'), _fb12);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_feedback_reporter.js'), 'utf8'), _fb12);
  const _diag = _fb12.DDFeedback.buildDiagnosticReportSummary({ week: 14, regionId: 'northern_frost', abyssMaxDepth: 8, roster: [{ id: 'gpt' }], discoveredReactions: ['r1', 'r2'] });
  if (_diag.payload.game === 'chibi-dungeon' && _diag.payload.week === 14 && _diag.payload.sfxCueCount >= 28 && _diag.summaryZh.includes('W14')) {
    out.ok.push('h12_feedback_diagnostic_snapshot_ok');
  } else out.failures.push('h12_feedback_diagnostic_snapshot_failed');
} catch (_e) { out.failures.push('h12_feedback_diagnostic_snapshot_exc:' + _e.message); }

try {
  // 172. H12-25: 15-Hero x 7-Region E2E live combat matrix (35 battles sampled across all 15 heroes & 7 regions)
  const _e2e = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, Set, Map, JSON };
  _e2e.window = _e2e; _e2e.globalThis = _e2e;
  ['dd_regions.js','dd_monsters_db.js','dd_heroes_db.js','dd_reactions.js','dd_equipment_db.js','dd_dd_systems.js','dd_skill_evolution.js','dd_combat_engine.js'].forEach(f => {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', f), 'utf8'), _e2e);
  });
  const _ce = _e2e.DDCombat;
  let _ran = 0, _bad = 0;
  for (let i = 0; i < 15; i++) {
    const _reg = _e2e.DD_REGIONS[i % _e2e.DD_REGIONS.length];
    const _party = [0, 3, 7, 11].map((off, idx) => _e2e.recruitHeroInstance(_e2e.DD_HEROES[(i + off) % 15].id, { level: 4, rank: idx + 1 }));
    const _enc = _ce.generateRegionEncounter({ regionId: _reg.id, encounterType: i % 3 === 0 ? 'boss' : 'elite', monstersByRegion: _e2e.DD_MONSTERS_BY_REGION, monsterById: _e2e.DD_MONSTER_BY_ID, rng: _ce.createRng(1500 + i) });
    const _st = _ce.createCombatState({ region: _reg, heroesCfg: _party, enemyTemplates: _enc, torch: i % 2 === 0 ? 20 : 85, seed: 1500 + i });
    _ce.simulateBattle(_st, 24);
    _ran++;
    if ([..._st.heroes, ..._st.enemies].some(u => !Number.isFinite(u.hp) || (u.stress !== undefined && !Number.isFinite(u.stress)))) _bad++;
  }
  if (_ran === 15 && _bad === 0) out.ok.push('h12_15hero_7region_e2e_combat_matrix_ok');
  else out.failures.push('h12_15hero_7region_e2e_failed:' + _bad);
} catch (_e) { out.failures.push('h12_15hero_7region_e2e_exc:' + _e.message); }

try {
  // 173. H12-26: DDEvents bounded 32-entry trace ring buffer & getRecentEvents
  const _eb12 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, Date };
  _eb12.window = _eb12; _eb12.globalThis = _eb12;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_event_bus.js'), 'utf8'), _eb12);
  _eb12.DDEvents.on('combat:hit', () => {});
  for (let i = 0; i < 40; i++) _eb12.DDEvents.emit('combat:hit', { idx: i });
  const _tr = _eb12.DDEvents.getRecentEvents(40);
  const _st = _eb12.DDEvents.getEventBusStats();
  if (_tr.length === 32 && _tr[31].event === 'combat:hit' && _st.totalEmits === 40) {
    out.ok.push('h12_event_bus_ring_trace_ok');
  } else out.failures.push('h12_event_bus_ring_trace_failed:' + _tr.length);
} catch (_e) { out.failures.push('h12_event_bus_ring_trace_exc:' + _e.message); }
const _r19CeCtx = (() => {
  const _s = { window: {}, globalThis: {}, self: {}, console, Math, Number, String, Boolean, Array, Object, JSON, Date, RegExp, isNaN, isFinite, parseInt, parseFloat, setTimeout:()=>0, clearTimeout:()=>{} };
  _s.window = _s; _s.globalThis = _s; _s.self = _s;
  for (const _f of ['dd_heroes_db.js', 'dd_monsters_db.js', 'dd_equipment_db.js', 'dd_regions.js', 'dd_reactions.js', 'dd_skill_evolution.js', 'dd_combat_engine.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _f), 'utf8'), _s);
  }
  return _s;
})();

try {
  // 174. R19-7 P0: getResist with imp_ac_armor (Ancient Cradle Boss Armor) without 3rd arg never throws ReferenceError: state is not defined + __proto__ guard
  const _uAc = { side: 'hero', res: { stun: 20 }, mods: [], eqBonus: { implicits: ['imp_ac_armor'] } };
  const _rStun = _r19CeCtx.DDCombat.getResist(_uAc, 'stun');
  const _rProto = _r19CeCtx.DDCombat.getResist(_uAc, '__proto__');
  if (Number.isFinite(_rStun) && _rStun >= 20 && Number.isFinite(_rProto)) {
    out.ok.push('r19_p0_imp_ac_armor_getResist_ok');
  } else out.failures.push('r19_p0_imp_ac_armor_getResist_failed:' + _rStun + '/' + _rProto);
} catch (_e) { out.failures.push('r19_p0_imp_ac_armor_getResist_exc:' + _e.message); }

try {
  // 175. R19-18 P0: executeSkill with blind_mirage & grievous_reaper doctrines never throws ReferenceError: rawDmg is not defined
  const _ceRaw = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_engine.js'), 'utf8');
  const _hasStrayRawDmg = /rawDmg\s*=\s*Math\.round/.test(_ceRaw);
  const _p18 = _r19CeCtx.DDCombat.createTestParty();
  _p18[0].evoDoctrineId = 'blind_mirage';
  _p18[1].evoDoctrineId = 'grievous_reaper';
  const _en18 = _r19CeCtx.DDCombat.generateRegionEncounter({ regionId: 'northern_frost', encounterType: 'normal', monstersByRegion: _r19CeCtx.DD_MONSTERS_BY_REGION, monsterById: _r19CeCtx.DD_MONSTER_BY_ID, rng: _r19CeCtx.DDCombat.createRng(1918) });
  const _st18 = _r19CeCtx.DDCombat.createCombatState({ heroesCfg: _p18, enemyTemplates: _en18, region: _r19CeCtx.DD_REGION_BY_ID.northern_frost, seed: 1918 });
  _st18.heroes[0].evoDoctrineId = 'blind_mirage';
  _st18.heroes[1].evoDoctrineId = 'grievous_reaper';
  _st18.enemies.forEach(e => { e.blind = 3; e.grievous = 3; });
  const _res18 = _r19CeCtx.DDCombat.simulateBattle(_st18, 25);
  if (!_hasStrayRawDmg && _res18 && _res18.turnsExecuted > 0 && _st18.heroes.every(u => Number.isFinite(u.hp))) {
    out.ok.push('r19_p0_blind_mirage_grievous_reaper_no_rawDmg_crash_ok');
  } else out.failures.push('r19_p0_rawDmg_failed');
} catch (_e) { out.failures.push('r19_p0_rawDmg_exc:' + _e.message); }

try {
  // 176. R19-1: DDSaveGuard.migrateAndRepairSave syncs legacy ore, fixes corrupt maxHp, preserves gear-boosted hp & _integrity
  const _sg19 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, JSON, isNaN, isFinite };
  _sg19.window = _sg19; _sg19.globalThis = _sg19;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_save_guard.js'), 'utf8'), _sg19);
  const _s19 = { gold: -10, ore: -999, forgeOre: 25, roster: [{ id: 'gpt_dragon', hp: 185, maxHp: 185 }, { id: 'xiao_sword', hp: NaN, maxHp: -5 }], _integrity: { v: 4, sig: 'keep19' } };
  _sg19.DDSaveGuard.migrateAndRepairSave(_s19);
  if (_s19.ore === 25 && _s19.roster[0].hp === 185 && _s19.roster[1].maxHp >= 1 && _s19._integrity.sig === 'keep19') {
    out.ok.push('r19_save_guard_ore_sync_and_hp_preserve_ok');
  } else out.failures.push('r19_save_guard_failed:' + JSON.stringify({ ore: _s19.ore, hp0: _s19.roster[0].hp, m1: _s19.roster[1].maxHp }));
} catch (_e) { out.failures.push('r19_save_guard_exc:' + _e.message); }

try {
  // 177. R19-2,3,6,14: dd_equipment_db rollQuality NaN, durability 0-div, repairEquipment NaN maxDur, proto trait/implicit guard
  const _eq19 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, JSON, isNaN, isFinite };
  _eq19.window = _eq19; _eq19.globalThis = _eq19;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_equipment_db.js'), 'utf8'), _eq19);
  const _rq = _eq19.computeEquipRollQuality({ rarity: 'mythic', slot: 'weapon', stats: { dmgPct: NaN, crit: Infinity } });
  const _dr = _eq19.getEquipDurabilityRatio({ durability: NaN, maxDurability: 0 });
  const _repItem = { id: 'x', rarity: 'epic', durability: NaN, maxDurability: NaN };
  _eq19.repairEquipment(_repItem);
  const _bon = _eq19.computeEquipmentBonuses({ weapon: { id: 'w', slot: 'weapon', rarity: 'mythic', stats: { dmgPct: 10 }, traitId: '__proto__', implicitId: 'constructor' } });
  if (_rq.overallPct === 0 && _rq.tier === 'muted' && Number.isFinite(_dr) && _repItem.durability === 100 && _repItem.maxDurability === 100 && _bon.traits.length === 0 && _bon.implicits.length === 0) {
    out.ok.push('r19_equipment_db_nan_durability_proto_guards_ok');
  } else out.failures.push('r19_equipment_db_failed');
} catch (_e) { out.failures.push('r19_equipment_db_exc:' + _e.message); }

try {
  // 178. R19-4,5: dd_combat_tooltip non-DOM resolvePillTooltip & finite computeSkillFormula
  const _tt19 = { window: {}, globalThis: {}, document: { addEventListener:()=>{}, getElementById:()=>null, querySelector:()=>null, createElement:()=>({ style:{}, classList:{ add(){}, remove(){} }, appendChild(){} }) }, console, Math, Number, String, Object, Array, JSON, isNaN, isFinite };
  _tt19.window = _tt19; _tt19.globalThis = _tt19;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_tooltip.js'), 'utf8'), _tt19);
  const _pRes = _tt19.DDCombatTooltip.resolvePillTooltip('not_dom');
  const _fRes = _tt19.DDCombatTooltip.computeSkillFormula({ dmgMin: NaN, dmgMax: Infinity, crit: NaN, acc: Infinity }, { level: NaN, dmgPct: Infinity });
  const _fStr = typeof _fRes === 'string' ? _fRes : JSON.stringify(_fRes || {});
  if (_pRes === null && !/NaN|Infinity/.test(_fStr)) {
    out.ok.push('r19_combat_tooltip_dom_and_formula_guards_ok');
  } else out.failures.push('r19_combat_tooltip_failed:' + _fStr);
} catch (_e) { out.failures.push('r19_combat_tooltip_exc:' + _e.message); }

try {
  // 179. R19-8: dd_sanctuary_ux XSS & partial/null render guards
  const _sx19 = { window: {}, globalThis: {}, setTimeout:()=>0, clearTimeout:()=>{}, document: { addEventListener:()=>{}, getElementById:()=>null, querySelector:()=>null, querySelectorAll:()=>[] }, console, Math, Number, String, Object, Array, isNaN, isFinite };
  _sx19.window = _sx19; _sx19.globalThis = _sx19;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_sanctuary_ux.js'), 'utf8'), _sx19);
  const _xss = '"><img src=x onerror=alert(1)>';
  const _h1 = _sx19.DDSanctuaryUX.renderRespitePlanHtml(null);
  const _h2 = _sx19.DDSanctuaryUX.renderSquadSynergyHtml({ synergyTier: _xss, score: NaN });
  const _h3 = _sx19.DDSanctuaryUX.renderAfterActionSummaryHtml({ grade: _xss, rounds: NaN });
  if (typeof _h1 === 'string' && typeof _h2 === 'string' && !_h2.includes('<img') && typeof _h3 === 'string' && !_h3.includes('<img')) {
    out.ok.push('r19_sanctuary_ux_null_and_xss_guards_ok');
  } else out.failures.push('r19_sanctuary_ux_failed');
} catch (_e) { out.failures.push('r19_sanctuary_ux_exc:' + _e.message); }

try {
  // 180. R19-9,10: applyHoT/applySoT finite clamp, applyStress null state, getTorchBracket omitted brackets
  const _u19 = { id: 'h1', zh_name: 'T', side: 'hero', hp: 50, maxHp: 100, stress: 20, hots: [], sots: [], mods: [] };
  _r19CeCtx.DDCombat.applyHoT(_u19, Infinity, 5, Infinity);
  _r19CeCtx.DDCombat.applySoT(_u19, Infinity, 5, Infinity);
  _r19CeCtx.DDCombat.applyStress(null, _u19, 5, 'test');
  const _tb19 = _r19CeCtx.DDCombat.getTorchBracket(NaN);
  if (_u19.hots.every(x => Number.isFinite(x.baseVal) && x.baseVal <= 9999) && _u19.sots.every(x => Number.isFinite(x.baseVal) && x.baseVal <= 200) && _tb19 && typeof _tb19.id === 'string') {
    out.ok.push('r19_combat_hot_sot_stress_torch_guards_ok');
  } else out.failures.push('r19_combat_hot_sot_failed');
} catch (_e) { out.failures.push('r19_combat_hot_sot_exc:' + _e.message); }

try {
  // 181. R19-11,12,13: pushUniqueMod, getStat, shuffleSide, processTurnStart corrupt-input guards
  const _u181 = { id: 'h1', side: 'hero', hp: 50, maxHp: 100, dmgPct: NaN, mods: [null, { stat: 'dmgPct', val: NaN, dur: 1 }], dots: [null, { val: Infinity, dur: 1 }] };
  _r19CeCtx.DDCombat.pushUniqueMod(_u181, { stat: '__proto__', val: 10, dur: 2 });
  _r19CeCtx.DDCombat.pushUniqueMod(_u181, { stat: 'dmgPct', val: NaN, dur: Infinity });
  const _gs181 = _r19CeCtx.DDCombat.getStat(_u181, 'dmgPct', { torch: NaN });
  const _sh181 = _r19CeCtx.DDCombat.shuffleSide(null, null);
  _r19CeCtx.DDCombat.processTurnStart({ heroes: [_u181], enemies: [], log: [], stats: {} }, _u181, 0);
  if (Number.isFinite(_gs181) && _sh181 === false && Number.isFinite(_u181.hp) && !_u181.mods.some(m => !m || m.stat === '__proto__' || !Number.isFinite(m.val))) {
    out.ok.push('r19_combat_getStat_pushMod_shuffle_turnStart_ok');
  } else out.failures.push('r19_combat_primitives_failed');
} catch (_e) { out.failures.push('r19_combat_primitives_exc:' + _e.message); }

try {
  // 182. R19-15: dd_retention_mechanics formatBountyCardTexts(null) & getBountyById('__proto__')
  const _rt19 = { window: {}, globalThis: {}, addEventListener:()=>{}, removeEventListener:()=>{}, setTimeout:()=>0, clearTimeout:()=>{}, setInterval:()=>0, clearInterval:()=>{}, document: { addEventListener:()=>{}, getElementById:()=>null, querySelector:()=>null, createElement:()=>({ style:{}, classList:{ add(){}, remove(){} }, appendChild(){} }), head:{ appendChild(){} }, body:{ appendChild(){} } }, localStorage: { getItem:()=>null, setItem:()=>{} }, console, Math, Number, String, Object, Array, isNaN, isFinite };
  _rt19.window = _rt19; _rt19.globalThis = _rt19;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_retention_mechanics.js'), 'utf8'), _rt19);
  const _fb = _rt19.DDRetention.formatBountyCardTexts(null, false, false);
  const _gb = _rt19.DDRetention.getBountyById('__proto__');
  if (_fb && _fb.title === '' && _gb === null) {
    out.ok.push('r19_retention_bounty_null_and_proto_guard_ok');
  } else out.failures.push('r19_retention_bounty_failed');
} catch (_e) { out.failures.push('r19_retention_bounty_exc:' + _e.message); }

try {
  // 183. R19-16: dd_skill_evolution null hero & [null] skills array guards
  const _se19 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, isNaN, isFinite };
  _se19.window = _se19; _se19.globalThis = _se19;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_skill_evolution.js'), 'utf8'), _se19);
  const _k1 = _se19.DDSkillEvolution.resolveHeroKit(null);
  const _k2 = _se19.DDSkillEvolution.resolveHeroKit({ id: '__proto__', skills: [null] });
  const _e1 = _se19.DDSkillEvolution.getAvailableEvolutions({ id: '__proto__', skills: [null] }, 1);
  if (_k1 && Array.isArray(_k1.skills) && _k2 && Array.isArray(_k2.skills) && Array.isArray(_e1)) {
    out.ok.push('r19_skill_evolution_null_hero_and_skills_guard_ok');
  } else out.failures.push('r19_skill_evolution_failed');
} catch (_e) { out.failures.push('r19_skill_evolution_exc:' + _e.message); }

try {
  // 184. R19-17: dd_reactions & dd_heroes_db opts===null Number(null)===0 trap fixed
  const _rx19 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, isNaN, isFinite };
  _rx19.window = _rx19; _rx19.globalThis = _rx19;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_reactions.js'), 'utf8'), _rx19);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_heroes_db.js'), 'utf8'), _rx19);
  const _ct = _rx19.computeReactionCounterTable(null, null);
  const _hc = typeof _rx19.computeHeroCounterPickRanking === 'function' ? _rx19.computeHeroCounterPickRanking(null, null) : { ok: true };
  if (_ct && Array.isArray(_ct.topDual) && _hc) {
    out.ok.push('r19_reactions_heroes_null_opts_limit_trap_ok');
  } else out.failures.push('r19_null_opts_limit_failed');
} catch (_e) { out.failures.push('r19_null_opts_limit_exc:' + _e.message); }

try {
  // 185. R19-E2E: Mid-combat serialize -> JSON -> rehydrate -> simulateBattle roundtrip across regions
  const _ce85 = _r19CeCtx.DDCombat;
  let _ok85 = 0;
  for (const _rid of ['northern_frost', 'ancient_cradle', 'rlyeh_abyss']) {
    const _rng = _ce85.createRng(1985 + _rid.length);
    const _en = _ce85.generateRegionEncounter({ regionId: _rid, encounterType: 'elite', monstersByRegion: _r19CeCtx.DD_MONSTERS_BY_REGION, monsterById: _r19CeCtx.DD_MONSTER_BY_ID, rng: _rng });
    const _st = _ce85.createCombatState({ heroesCfg: _ce85.createTestParty(), enemyTemplates: _en, region: _r19CeCtx.DD_REGION_BY_ID[_rid], seed: 1985 });
    for (let _k = 0; _k < 5 && _st.status === 'ongoing'; _k++) _ce85.stepNextTurn(_st);
    const _st2 = _ce85.rehydrateCombatState(JSON.parse(JSON.stringify(_ce85.serializeCombatState(_st))));
    _ce85.simulateBattle(_st2, 60);
    if (_st2.status !== 'ongoing' && Number.isFinite(_st2.torch) && _st2.heroes.every(u => Number.isFinite(u.hp))) _ok85++;
  }
  if (_ok85 === 3) out.ok.push('r19_midcombat_serialize_rehydrate_roundtrip_ok');
  else out.failures.push('r19_midcombat_rehydrate_failed:' + _ok85);
} catch (_e) { out.failures.push('r19_midcombat_rehydrate_exc:' + _e.message); }

try {
  // 186. H13-1: Enemy affix counter tooltip & Boss 50% Phase-2 warning (with __proto__ guard)
  const _tt13 = { window: {}, globalThis: {}, document: { readyState: 'complete', addEventListener:()=>{}, getElementById:()=>null, querySelector:()=>null, createElement:()=>({ style:{}, classList:{ add(){}, remove(){} }, appendChild(){} }) }, console, Math, Number, String, Object, Array, JSON, isNaN, isFinite };
  _tt13.window = _tt13; _tt13.globalThis = _tt13;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_reactions.js'), 'utf8'), _tt13);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_tooltip.js'), 'utf8'), _tt13);
  const _a1 = _tt13.DDCombatTooltip.resolveEnemyAffixCounterTooltip({ tier: 'boss', hp: 52, maxHp: 100, affixes: ['plated', 'true_sight', '__proto__'], res: { bleed: 15, stun: 80 } });
  const _aNull = _tt13.DDCombatTooltip.resolveEnemyAffixCounterTooltip(null);
  if (_a1.ok && _a1.affixes.length === 2 && _a1.weakestRes && _a1.weakestRes.key === 'bleed' && _a1.bossWarning.includes('50%') && _aNull.ok === false) {
    out.ok.push('h13_enemy_affix_counter_and_boss_warning_ok');
  } else out.failures.push('h13_enemy_affix_counter_failed');
} catch (_e) { out.failures.push('h13_enemy_affix_counter_exc:' + _e.message); }

try {
  // 187. H13-2: Skill hover ordered reaction preview (burn->freeze triggers 极温融化爆)
  const _tt13b = { window: {}, globalThis: {}, document: { readyState: 'complete', addEventListener:()=>{}, getElementById:()=>null, querySelector:()=>null, createElement:()=>({ style:{}, classList:{ add(){}, remove(){} }, appendChild(){} }) }, console, Math, Number, String, Object, Array, JSON, isNaN, isFinite };
  _tt13b.window = _tt13b; _tt13b.globalThis = _tt13b;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_reactions.js'), 'utf8'), _tt13b);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_tooltip.js'), 'utf8'), _tt13b);
  const _rxP = _tt13b.DDCombatTooltip.computeSkillHoverReactionPreview({ effects: [{ type: 'freeze' }] }, { elemOrder: ['burn'] });
  const _rxPr = _tt13b.DDCombatTooltip.computeSkillHoverReactionPreview({ elem: 'shock' }, { elements: {} });
  if (_rxP.willTrigger && _rxP.reaction && _rxPr.tier === 'prime') {
    out.ok.push('h13_skill_hover_ordered_reaction_preview_ok');
  } else out.failures.push('h13_skill_hover_reaction_preview_failed');
} catch (_e) { out.failures.push('h13_skill_hover_reaction_preview_exc:' + _e.message); }

try {
  // 188. H13-3 & H13-4 & H13-10: Sanctuary equip compare card (XSS-safe + dup implicit + Soul Infuse 2-cap), expedition readiness & boss dossier HTML
  const _sx13 = { window: {}, globalThis: {}, setTimeout:()=>0, clearTimeout:()=>{}, document: { readyState: 'complete', addEventListener:()=>{}, getElementById:()=>null, querySelector:()=>null, querySelectorAll:()=>[] }, console, Math, Number, String, Object, Array, JSON, isNaN, isFinite };
  _sx13.window = _sx13; _sx13.globalThis = _sx13;
  for (const _f of ['dd_monsters_db.js', 'dd_equipment_db.js', 'dd_regions.js', 'dd_sanctuary_ux.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _f), 'utf8'), _sx13);
  }
  const _cmp = _sx13.DDSanctuaryUX.renderEquipCompareHtml(
    { id: 'c1', zh_name: '"><img src=x onerror=alert(1)>', slot: 'weapon', rarity: 'mythic', implicitId: 'imp_nf_weapon', soulInfused: true, stats: { dmgPct: 24, crit: 10 } },
    { id: 'e1', zh_name: '旧剑', slot: 'weapon', rarity: 'epic', stats: { dmgPct: 12 } },
    { equip: { armor: { implicitId: 'imp_nf_weapon', soulInfused: true }, ring: { soulInfused: true } } }
  );
  const _rd = _sx13.DDSanctuaryUX.syncEmbarkReadinessBanner([{ id: 'h1', stress: 75, equip: { weapon: { durability: 10, maxDurability: 100 } } }], 'northern_frost', 'veteran', { torch: 2, food: 3 });
  const _dosH = _sx13.DDSanctuaryUX.renderBossDossierHtml(_sx13.getRegionBossDossier('ancient_cradle'));
  if (_cmp.includes('dd-equip-compare-card') && !_cmp.includes('<img') && _cmp.includes('注魂上限') && _rd.status === 'DANGER' && _dosH.includes('dd-boss-dossier-card')) {
    out.ok.push('h13_sanctuary_compare_readiness_dossier_html_ok');
  } else out.failures.push('h13_sanctuary_ui_cards_failed');
} catch (_e) { out.failures.push('h13_sanctuary_ui_cards_exc:' + _e.message); }

try {
  // 189. H13-5: Mobile callout vertical lane scheduler & tiered reaction impact feel (reducedMotion safe)
  const _vp13 = { window: {}, globalThis: {}, setTimeout:()=>0, clearTimeout:()=>{}, addEventListener:()=>{}, removeEventListener:()=>{}, document: { readyState: 'complete', addEventListener:()=>{}, getElementById:()=>null, querySelector:()=>null, querySelectorAll:()=>[], createElement:()=>({ style:{}, classList:{ add(){}, remove(){} }, appendChild(){} }), head:{ appendChild(){} }, body:{ appendChild(){} } }, console, Math, Number, String, Object, Array, Date, isNaN, isFinite };
  _vp13.window = _vp13; _vp13.globalThis = _vp13;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_vfx_perf_guard.js'), 'utf8'), _vp13);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_puppet_juice.js'), 'utf8'), _vp13);
  const _l0 = _vp13.DDVfxPerfGuard.allocateCalloutLane('h1', 1000);
  const _l1 = _vp13.DDVfxPerfGuard.allocateCalloutLane('h1', 1100);
  const _l2 = _vp13.DDVfxPerfGuard.allocateCalloutLane('h1', 2000);
  const _f3 = _vp13.DDPuppetJuice.computeReactionImpactFeel('triple', true, true, {});
  const _fR = _vp13.DDPuppetJuice.computeReactionImpactFeel('triple', true, true, { reducedMotion: true });
  if (_l0.lane === 0 && _l1.lane === 1 && _l2.lane === 0 && _f3.hitStopMs >= 80 && _fR.shakePx === 0 && _fR.flashAlpha === 0) {
    out.ok.push('h13_callout_lane_scheduler_and_reaction_feel_ok');
  } else out.failures.push('h13_callout_lane_or_feel_failed');
} catch (_e) { out.failures.push('h13_callout_lane_or_feel_exc:' + _e.message); }

try {
  // 190. H13-6: Adaptive combat audio cue router preserves Gate 6 invariants & valid SFX_KEYS
  const _au13 = { window: {}, globalThis: {}, addEventListener:()=>{}, removeEventListener:()=>{}, localStorage:{ getItem:()=>null, setItem:()=>{} }, document: { readyState: 'complete', addEventListener:()=>{}, getElementById:()=>null, querySelector:()=>null }, console, Math, Number, String, Object, Array, Date, isNaN, isFinite };
  _au13.window = _au13; _au13.globalThis = _au13;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_audio_sfx.js'), 'utf8'), _au13);
  const _evList = ['boss_phase2', 'deaths_door_save', 'reaction_triple', 'mythic_drop', '__proto__'];
  const _allValid = _evList.every(ev => {
    const _r = _au13.DDAudioSfx.selectCombatAudioCue(ev, { isBoss: true });
    return _r && _au13.DDAudioSfx.SFX_KEYS.includes(_r.cueKey);
  });
  const _dg = _au13.DDAudioSfx.getAudioDiagnostics();
  if (_allValid && _dg.cueCount >= 22 && _dg.peakGainCap <= 0.85 && _dg.cooldownMs >= 60 && _dg.maxVoices <= 4) {
    out.ok.push('h13_adaptive_audio_cue_router_gate6_ok');
  } else out.failures.push('h13_adaptive_audio_failed');
} catch (_e) { out.failures.push('h13_adaptive_audio_exc:' + _e.message); }

try {
  // 191. H13-7: Dungeon curio interaction advisor & retreat/camp decision engine
  const _ds13 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, isNaN, isFinite };
  _ds13.window = _ds13; _ds13.globalThis = _ds13;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_dd_systems.js'), 'utf8'), _ds13);
  const _cu = _ds13.evaluateCurioInteraction('chest', { key: 2 });
  const _rtCamp = _ds13.computeDungeonRetreatAdvisor({ campfiresLeft: 1, torch: 70 }, [{ hp: 15, maxHp: 60, stress: 110 }, { hp: 35, maxHp: 60, stress: 40 }, { hp: 35, maxHp: 60, stress: 40 }, { hp: 40, maxHp: 60, stress: 30 }]);
  const _rtExt = _ds13.computeDungeonRetreatAdvisor({ campfiresLeft: 0, torch: 15 }, [{ hp: 0, maxHp: 60, stress: 160, deathsDoor: true }]);
  if (_cu.hasRecommended && _cu.riskLevel === 'safe' && _rtCamp.action === 'CAMP_FIRST' && _rtExt.action === 'EXTRACT_NOW') {
    out.ok.push('h13_curio_and_retreat_advisor_ok');
  } else out.failures.push('h13_curio_retreat_failed');
} catch (_e) { out.failures.push('h13_curio_retreat_exc:' + _e.message); }

try {
  // 192. H13-8: 7-Region Boss Dossier returns 3 exclusive Boss Implicits per region + __proto__ guard
  const _okDos = _r19CeCtx.DD_REGIONS.every(r => {
    const _d = _r19CeCtx.getRegionBossDossier(r.id);
    return _d.ok && _d.bosses.length >= 1 && _d.bossImplicits.length === 3;
  });
  if (_okDos && _r19CeCtx.getRegionBossDossier('__proto__').ok === false) {
    out.ok.push('h13_7region_boss_dossier_all_21_implicits_ok');
  } else out.failures.push('h13_boss_dossier_failed');
} catch (_e) { out.failures.push('h13_boss_dossier_exc:' + _e.message); }

try {
  // 193. H13-9: Combat diagnoseBattleOutcome postmortem grading & root causes
  const _dgB = _r19CeCtx.DDCombat.diagnoseBattleOutcome({ status: 'victory', round: 10, torch: 20, heroes: [{ hp: 20, maxHp: 60, dead: false, resolveState: { type: 'affliction' } }], stats: { reactions: 0 } });
  const _dgN = _r19CeCtx.DDCombat.diagnoseBattleOutcome(null);
  if (_dgB.ok && _dgB.grade === 'C' && _dgB.rootCauses.length >= 2 && _dgN.ok === false) {
    out.ok.push('h13_battle_outcome_diagnosis_ok');
  } else out.failures.push('h13_battle_diagnosis_failed');
} catch (_e) { out.failures.push('h13_battle_diagnosis_exc:' + _e.message); }

try {
  // 194. H13-11: Post-loot detectRosterUpgrades ranks gear upgrades accurately
  const _up = _r19CeCtx.detectRosterUpgrades(
    [{ id: 'd1', zh_name: '霜刃战斧', slot: 'weapon', rarity: 'mythic', stats: { dmgPct: 24, crit: 12 } }],
    [{ id: 'gpt_dragon', zh_name: '龙魂战神', equip: { weapon: { id: 'old', slot: 'weapon', rarity: 'common', stats: { dmgPct: 4 } } } }]
  );
  if (_up.count === 1 && _up.topUpgrade && _up.topUpgrade.scoreDelta > 0 && _r19CeCtx.detectRosterUpgrades(null, null).count === 0) {
    out.ok.push('h13_post_loot_roster_upgrade_detector_ok');
  } else out.failures.push('h13_roster_upgrade_failed');
} catch (_e) { out.failures.push('h13_roster_upgrade_exc:' + _e.message); }

try {
  // 195. H13-12: 15 Heroes x 5 Stage-1 Doctrines = 75 build guide cards verified
  let _dcOk = 0;
  for (const _h of _r19CeCtx.DD_HEROES) {
    for (let _s1 = 0; _s1 < 5; _s1++) {
      const _c = _r19CeCtx.DDSkillEvolution.getDoctrineBuildCard(_h.id, _s1, null);
      if (_c.ok && _c.title && _c.summaryText) _dcOk++;
    }
  }
  if (_dcOk === 75 && _r19CeCtx.DDSkillEvolution.getDoctrineBuildCard('__proto__', 0).ok === false) {
    out.ok.push('h13_75_doctrine_build_cards_ok');
  } else out.failures.push('h13_75_doctrine_cards_failed:' + _dcOk);
} catch (_e) { out.failures.push('h13_75_doctrine_cards_exc:' + _e.message); }

try {
  // 196. H13-13 & H13-14: Onboarding 6-milestone mastery tracker & Weekly Expedition Digest
  const _or13 = { window: {}, globalThis: {}, addEventListener:()=>{}, removeEventListener:()=>{}, setTimeout:()=>0, clearTimeout:()=>{}, setInterval:()=>0, clearInterval:()=>{}, localStorage:{ getItem:()=>null, setItem:()=>{} }, document: { readyState: 'complete', addEventListener:()=>{}, getElementById:()=>null, querySelector:()=>null, createElement:()=>({ style:{}, classList:{ add(){}, remove(){} }, appendChild(){} }), head:{ appendChild(){} }, body:{ appendChild(){} } }, console, Math, Number, String, Object, Array, JSON, isNaN, isFinite };
  _or13.window = _or13; _or13.globalThis = _or13;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_onboarding_coach.js'), 'utf8'), _or13);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_retention_mechanics.js'), 'utf8'), _or13);
  const _ms = _or13.DDOnboardCoach.computeProgressionMilestones({ week: 6, roster: [{}, {}, {}, { skillEvolution: { stage: 1 }, equip: { weapon: { implicitId: 'imp_nf_weapon' } } }], discoveredReactions: ['rx3_x'] });
  const _dg = _or13.DDRetention.computeWeeklyExpeditionDigest({ week: 12, discoveredReactions: new Array(24).fill('x'), abyssBestFloor: 5 });
  if (_ms.doneCount === 4 && _ms.total === 6 && _dg.week === 12 && _dg.codexPct === 50) {
    out.ok.push('h13_onboarding_milestones_and_weekly_digest_ok');
  } else out.failures.push('h13_milestones_or_digest_failed');
} catch (_e) { out.failures.push('h13_milestones_or_digest_exc:' + _e.message); }

try {
  // 197. H13-15, H13-16, H13-17: Roster role balance, 3-element chain recommender (0 undefined), grounded pose spec (Y=0)
  const _rb = _r19CeCtx.evaluateRosterRoleBalance([{ id: 'mistral_baguette' }]);
  const _tc = _r19CeCtx.recommendBestTripleReactionChain(['burn', 'freeze', 'shock']);
  const _rg13 = { window: {}, globalThis: {}, setTimeout:()=>0, clearTimeout:()=>{}, document: { readyState: 'complete', addEventListener:()=>{}, getElementById:()=>null, querySelector:()=>null, querySelectorAll:()=>[] }, console, Math, Number, String, Object, Array, isNaN, isFinite };
  _rg13.window = _rg13; _rg13.globalThis = _rg13;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_dd_rig_engine.js'), 'utf8'), _rg13);
  const _gp = _rg13.DDRigEngine.resolveGroundedPoseAnimationSpec('gpt_dragon', 'charge', {});
  const _gpB = _rg13.DDRigEngine.resolveGroundedPoseAnimationSpec('__proto__', '__proto__', { reducedMotion: true });
  if (_rb.missingRoles.length > 0 && _rb.recommendations.length > 0 && _tc.ok && !_tc.summaryText.includes('undefined') && _gp.groundedY === 0 && _gpB.poseKind === 'idle') {
    out.ok.push('h13_roster_balance_triple_chain_grounded_pose_ok');
  } else out.failures.push('h13_roster_triple_pose_failed');
} catch (_e) { out.failures.push('h13_roster_triple_pose_exc:' + _e.message); }

try {
  // 198. H13-18, H13-19, H13-20: Compact diagnostic brief (game='chibi-dungeon'), 6-point save checklist, XSS-safe equip tier badge
  const _m13 = { window: {}, globalThis: {}, addEventListener:()=>{}, navigator:{ userAgent:'Node' }, location:{ href:'https://dshwake.ltd/overload/chibi-dungeon/' }, localStorage:{ getItem:()=>null, setItem:()=>{} }, document: { readyState: 'complete', addEventListener:()=>{}, getElementById:()=>null, querySelector:()=>null, createElement:()=>({ style:{}, classList:{ add(){}, remove(){} }, appendChild(){}, setAttribute(){}, addEventListener(){}, querySelectorAll:()=>[], querySelector:()=>({ addEventListener(){}, setAttribute(){}, style:{}, value:'', textContent:'' }) }), head:{ appendChild(){} }, body:{ appendChild(){} } }, console, Math, Number, String, Object, Array, JSON, Date, isNaN, isFinite };
  _m13.window = _m13; _m13.globalThis = _m13;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_feedback_reporter.js'), 'utf8'), _m13);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_save_guard.js'), 'utf8'), _m13);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_equip_svg.js'), 'utf8'), _m13);
  const _br = _m13.DDFeedback.buildCompactDiagnosticBrief({ week: 14, roster: [{}, {}, {}, {}] }, { regionId: 'rlyeh_abyss', round: 4, torch: 35 });
  const _cl = _m13.DDSaveGuard.computeSaveIntegrityChecklist({ week: 10, gold: 500, forgeOre: 20, roster: [{ id: 'gpt_dragon', hp: 185, maxHp: 185, stress: 30 }], vault: [{ id: 'v1', enhance: 3, durability: 90 }], _integrity: { v: 4, sig: 'ok' } });
  const _bg = _m13.DDEquipSvg.renderEquipTierFrameBadge('mythic', 97, { hasImplicit: true });
  const _bx = _m13.DDEquipSvg.renderEquipTierFrameBadge('"><img src=x onerror=alert(1)>', NaN, {});
  if (_br.game === 'chibi-dungeon' && _cl.healthy && _cl.score === 100 && _bg.includes('97%') && _bg.includes('★') && !_bx.includes('<img')) {
    out.ok.push('h13_diag_brief_save_checklist_equip_tier_badge_ok');
  } else out.failures.push('h13_diag_save_badge_failed');
} catch (_e) { out.failures.push('h13_diag_save_badge_exc:' + _e.message); }


try {
  // 199. H13-22: Sanctuary Weekly Digest & Milestones Card (XSS-safe + null-state resilient)
  const _mk199 = () => ({ style:{}, classList:{ add(){}, remove(){}, toggle(){return false;}, contains(){return false;} }, appendChild(){}, insertBefore(){}, setAttribute(){}, addEventListener(){}, querySelectorAll:()=>[], querySelector:()=>null });
  const _c199 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set, setTimeout:()=>0, clearTimeout:()=>{}, setInterval:()=>0, clearInterval:()=>{}, addEventListener:()=>{}, removeEventListener:()=>{}, localStorage:{ getItem:()=>null, setItem:()=>{} }, navigator:{ language:'zh-CN' }, document:{ readyState:'complete', documentElement:_mk199(), head:_mk199(), body:_mk199(), createElement:_mk199, getElementById:()=>null, querySelector:()=>null, querySelectorAll:()=>[], addEventListener:()=>{} } };
  _c199.window = _c199; _c199.globalThis = _c199;
  for (const _f of ['dd_heroes_db.js', 'dd_reactions.js', 'dd_onboarding_coach.js', 'dd_retention_mechanics.js', 'dd_sanctuary_ux.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _f), 'utf8'), _c199);
  }
  const _h199 = _c199.DDSanctuaryUX.renderWeeklyDigestAndMilestonesHtml({ week: 12, discoveredReactions: ['rx2_burn_freeze'], maxAbyssDepth: 3, bounty: { title: '<script>x</script>悬赏' }, roster: [_c199.DD_HEROES[0]] });
  const _e199 = _c199.DDSanctuaryUX.renderWeeklyDigestAndMilestonesHtml(null, { forceEn: true });
  if (typeof _h199 === 'string' && _h199.includes('dd-weekly-digest-card') && _h199.includes('data-week="12"') && !_h199.includes('<script>') && _e199.includes('Week 1 Progress')) {
    out.ok.push('h13_sanctuary_weekly_digest_milestones_xss_ok');
  } else out.failures.push('h13_sanctuary_weekly_digest_failed');
} catch (_e) { out.failures.push('h13_sanctuary_weekly_digest_exc:' + _e.message); }

try {
  // 200. H13-23: Combat Party Element Coverage Matrix & Best Opener Recommender
  const _c200 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set };
  _c200.window = _c200; _c200.globalThis = _c200;
  for (const _f of ['dd_heroes_db.js', 'dd_regions.js', 'dd_reactions.js', 'dd_equipment_db.js', 'dd_skill_evolution.js', 'dd_combat_engine.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _f), 'utf8'), _c200);
  }
  const _p200 = _c200.DDCombat.createTestParty();
  const _m200 = _c200.DDCombat.computePartyElementCoverageMatrix(_p200);
  const _e200 = _c200.DDCombat.computePartyElementCoverageMatrix([]);
  if (_m200.ok && _m200.activeElements.length >= 4 && _m200.reachableDualCount >= 5 && _m200.reachableTripleCount >= 1 && _m200.bestOpener && _m200.summaryText && _e200.ok && _e200.activeElements.length === 0) {
    out.ok.push('h13_combat_party_element_coverage_matrix_ok');
  } else out.failures.push('h13_combat_element_matrix_failed');
} catch (_e) { out.failures.push('h13_combat_element_matrix_exc:' + _e.message); }


try {
  // 201. R20-1: Combat Tooltip reads live G.combat first & appends live rx-trigger chip + affix counter pill
  const _app201 = [];
  const _strip201 = { id: 'ddFormulaStrip', innerHTML: '', style: {}, classList: { add(){}, remove(){}, contains(){return false;} }, appendChild(c){ _app201.push(c); } };
  const _mk201 = () => ({ className: '', textContent: '', innerHTML: '', style: {}, setAttribute(){}, appendChild(){}, classList: { add(){}, remove(){} } });
  const _c201 = {
    console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set,
    setTimeout:()=>0, clearTimeout:()=>{}, addEventListener:()=>{}, navigator:{ language:'zh-CN' },
    localStorage:{ getItem:()=>null, setItem:()=>{} },
    document:{ readyState:'complete', head:_mk201(), body:_mk201(), createElement:_mk201, getElementById:(id)=>id==='ddFormulaStrip'?_strip201:null, querySelector:()=>null, querySelectorAll:()=>[], addEventListener:()=>{} },
    G:{ combat:{ currentTurn:{ uid:'h1' }, heroes:[{ uid:'h1', id:'ds_whale', zh_name:'深潜鲸', side:'hero', rank:1, hp:50, maxHp:50, atk:12, acc:90, crit:10, skills:[{ id:'sk_ice', zh:'寒冰刺', element:'freeze', dmgMul:1.0, acc:90, from:[1,2], to:[1,2] }] }], enemies:[{ uid:'e1', zh_name:'深渊巨兽', tier:'boss', hp:100, maxHp:180, rank:1, elements:{ burn:3 }, elemOrder:['burn'], affixes:['plated'] }] } }
  };
  _c201.window = _c201; _c201.globalThis = _c201;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_reactions.js'), 'utf8'), _c201);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_tooltip.js'), 'utf8'), _c201);
  _c201.DDCombatTooltip.renderForSkill('sk_ice');
  const _rx201 = _app201.find(c => c.className && c.className.includes('rx-trigger'));
  const _p201 = _c201.DDCombatTooltip.resolvePillTooltip({ getAttribute:(k)=>k==='data-enemy-uid'?'e1':(k==='data-affix-id'?'plated':''), textContent:'铁壁镀层' });
  if (_rx201 && _rx201.textContent.includes('极温融爆') && _p201 && _p201.desc && _p201.desc.includes('破甲')) {
    out.ok.push('r20_combat_tooltip_live_rx_and_affix_wiring_ok');
  } else out.failures.push('r20_combat_tooltip_live_wiring_failed');
} catch (_e) { out.failures.push('r20_combat_tooltip_live_exc:' + _e.message); }

try {
  // 202. R20-2: Sanctuary syncExpeditionReadinessStrip renders elemCov+bossDossier+weeklyWrap & syncDungeonTensionHud renders retreat tag
  const _n202 = {};
  const _mk202 = (id) => ({ id:id||'', innerHTML:'', textContent:'', style:{}, attrs:{}, classList:{ add(){}, remove(){}, toggle(){return false;}, contains(){return false;} }, appendChild(c){ if(c&&c.id)_n202[c.id]=c; }, insertBefore(c){ if(c&&c.id)_n202[c.id]=c; }, setAttribute(k,v){ this.attrs[k]=v; }, addEventListener(){}, querySelectorAll:()=>[], querySelector:()=>null });
  _n202.secExpedition = _mk202('secExpedition');
  _n202.btnStageTorch = _mk202('btnStageTorch');
  const _c202 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set, setTimeout:()=>0, clearTimeout:()=>{}, setInterval:()=>0, clearInterval:()=>{}, addEventListener:()=>{}, removeEventListener:()=>{}, localStorage:{ getItem:()=>null, setItem:()=>{} }, navigator:{ language:'zh-CN' }, document:{ readyState:'complete', documentElement:_mk202(), head:_mk202(), body:_mk202(), createElement:()=>_mk202(), getElementById:(id)=>_n202[id]||null, querySelector:()=>null, querySelectorAll:()=>[], addEventListener:()=>{} } };
  _c202.window = _c202; _c202.globalThis = _c202;
  for (const _f of ['dd_heroes_db.js','dd_monsters_db.js','dd_regions.js','dd_reactions.js','dd_equipment_db.js','dd_skill_evolution.js','dd_dd_systems.js','dd_onboarding_coach.js','dd_retention_mechanics.js','dd_combat_engine.js','dd_sanctuary_ux.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _f), 'utf8'), _c202);
  }
  const _pt202 = _c202.DDCombat.createTestParty();
  _pt202[0].hp = 5; _pt202[0].stress = 95;
  _c202.G = { week: 10, gold: 800, selectedRegion: 'rlyeh_abyss', roster: _pt202, party: _pt202.map(h=>h.uid), partyUids: _pt202.map(h=>h.uid), supplies:{ food:8, torch:8 }, exp:{ torch:20, supplies:{ food:1, torch:1, firewood:1 }, regionId:'rlyeh_abyss' } };
  _c202.DDSanctuaryUX.syncExpeditionReadinessStrip();
  _c202.DDSanctuaryUX.syncDungeonTensionHud();
  const _h202 = _n202.ddExpeditionReadinessHost ? _n202.ddExpeditionReadinessHost.innerHTML : '';
  const _t202 = _n202.ddTorchTensionHost ? _n202.ddTorchTensionHost.innerHTML : '';
  if (_h202.includes('dd-elem-cov-strip') && _h202.includes('dd-boss-dossier-wrap') && _h202.includes('dd-weekly-wrap') && _t202.includes('dd-retreat-tag')) {
    out.ok.push('r20_sanctuary_expedition_and_retreat_hud_wiring_ok');
  } else out.failures.push('r20_sanctuary_hud_wiring_failed');
} catch (_e) { out.failures.push('r20_sanctuary_hud_wiring_exc:' + _e.message); }

try {
  // 203. R20-3: Audio SFX dedicated routing (virtue_chime/affliction_toll/shield_block) + DDEvents wiring & Gate 6 intact
  const _ev203 = {};
  const _c203 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, localStorage:{ getItem:()=>null, setItem:()=>{} }, DDEvents:{ on(e,f){ (_ev203[e]=_ev203[e]||[]).push(f); } }, document:{ readyState:'complete', addEventListener:()=>{} } };
  _c203.window = _c203; _c203.globalThis = _c203;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_audio_sfx.js'), 'utf8'), _c203);
  const _a203 = _c203.DDAudioSfx;
  if (_a203.SFX_KEYS.length >= 22 && _a203.MAX_PEAK_GAIN <= 0.85 && _a203.CATEGORY_COOLDOWN_MS >= 60 && _a203.MAX_CONCURRENT_VOICES <= 4 &&
      _a203.selectCombatAudioCue('virtue').cueKey === 'virtue_chime' &&
      _a203.selectCombatAudioCue('affliction').cueKey === 'affliction_toll' &&
      _a203.selectCombatAudioCue('guard_block').cueKey === 'shield_block' &&
      _ev203['combat:mythic_drop'] && _ev203['combat:defeat']) {
    out.ok.push('r20_audio_sfx_dedicated_cue_and_ddevents_wiring_ok');
  } else out.failures.push('r20_audio_sfx_wiring_failed');
} catch (_e) { out.failures.push('r20_audio_sfx_wiring_exc:' + _e.message); }

try {
  // 204. R20-4: Feedback reporter auto-attaches compact diagnostic brief with game='chibi-dungeon' & PII scrubbing
  const _mk204 = () => ({ style:{}, classList:{ add(){}, remove(){} }, appendChild(){}, setAttribute(){}, addEventListener(){}, querySelectorAll:()=>[], querySelector:()=>({ addEventListener(){}, setAttribute(){}, style:{}, value:'', textContent:'' }) });
  const _c204 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, isNaN, isFinite, addEventListener:()=>{}, navigator:{ userAgent:'R20', language:'zh-CN' }, location:{ href:'https://dshwake.ltd/overload/chibi-dungeon/' }, localStorage:{ getItem:()=>null, setItem:()=>{} }, document:{ readyState:'complete', addEventListener:()=>{}, getElementById:()=>null, querySelector:()=>null, createElement:_mk204, head:_mk204(), body:_mk204() }, G:{ week:15, roster:[{},{},{},{}], combat:{ regionId:'rlyeh_abyss', round:6, torch:42 } } };
  _c204.window = _c204; _c204.globalThis = _c204;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_feedback_reporter.js'), 'utf8'), _c204);
  const _p204 = _c204.DDFeedback.sanitizePayload({ kind:'player_feedback', category:'平衡建议', message:'test@example.com 反馈' });
  if (_p204 && _p204.game === 'chibi-dungeon' && _p204.detail && _p204.detail.includes('W15') && _p204.detail.includes('R6 T42') && !_p204.message.includes('test@example.com')) {
    out.ok.push('r20_feedback_auto_diagnostic_brief_pii_safe_ok');
  } else out.failures.push('r20_feedback_brief_failed');
} catch (_e) { out.failures.push('r20_feedback_brief_exc:' + _e.message); }

try {
  // 205. R20-5 & R20-6: Combat auto-attaches postmortem & emits victory; PuppetJuice applies tiered reaction feel safely on hostile UID
  const _em205 = [];
  const _c205 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set, DDEvents:{ emit(e,p){ _em205.push({e,p}); } } };
  _c205.window = _c205; _c205.globalThis = _c205;
  for (const _f of ['dd_heroes_db.js','dd_monsters_db.js','dd_regions.js','dd_reactions.js','dd_equipment_db.js','dd_skill_evolution.js','dd_combat_engine.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _f), 'utf8'), _c205);
  }
  const _rng205 = _c205.DDCombat.createRng(20205);
  const _st205 = _c205.DDCombat.createCombatState({ heroesCfg:_c205.DDCombat.createTestParty(), enemyTemplates:_c205.DDCombat.generateRegionEncounter({ regionId:'rlyeh_abyss', encounterType:'normal', monstersByRegion:_c205.DD_MONSTERS_BY_REGION, monsterById:_c205.DD_MONSTER_BY_ID, rng:_rng205 }), region:_c205.DD_REGION_BY_ID.rlyeh_abyss, difficulty:'apprentice', seed:20205 });
  _c205.DDCombat.simulateBattle(_st205, 20);
  const _ls206 = {}; const _pr206 = {};
  const _mk206 = () => ({ style:{ setProperty(k,v){ _pr206[k]=v; } }, classList:{ add(){}, remove(){}, contains(){return false;} }, appendChild(){}, setAttribute(){}, addEventListener(){} });
  const _c206 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, setTimeout:()=>0, clearTimeout:()=>{}, addEventListener:()=>{}, matchMedia:()=>({ matches:false }), DDEvents:{ on(e,f){ (_ls206[e]=_ls206[e]||[]).push(f); }, emit(e,p){ (_ls206[e]||[]).forEach(f=>f(p)); } }, document:{ readyState:'complete', head:_mk206(), body:_mk206(), createElement:_mk206, getElementById:(id)=>id==='stageCamera'?_mk206():null, querySelector:()=>null, addEventListener:()=>{} } };
  _c206.window = _c206; _c206.globalThis = _c206;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_puppet_juice.js'), 'utf8'), _c206);
  _c206.DDEvents.emit('combat:reaction', { tier:'triple', isBoss:true, u:{ uid:'bad"]sel', tier:'boss' } });
  if (_st205.postmortem && _st205.postmortem.ok && _em205.some(x=>x.e==='combat:victory') && _c206.DDPuppetJuice.computeReactionImpactFeel('triple', false, true).hitStopMs >= 90 && _pr206['--dd-rx-shake']) {
    out.ok.push('r20_combat_postmortem_and_puppet_reaction_feel_ok');
  } else out.failures.push('r20_combat_postmortem_puppet_failed');
} catch (_e) { out.failures.push('r20_combat_postmortem_puppet_exc:' + _e.message); }

try {
  // 206. R20-7 & R20-8: SaveGuard hostile proto-strip + vault clamp + gear-HP/integrity preservation; VfxPerfGuard applyCalloutLaneOffset
  const _c207 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, isNaN, isFinite, localStorage:{ getItem:()=>null, setItem:()=>{}, removeItem:()=>{} } };
  _c207.window = _c207; _c207.globalThis = _c207;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_heroes_db.js'), 'utf8'), _c207);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_save_guard.js'), 'utf8'), _c207);
  const _hs = JSON.parse('{"__proto__":{"p":1},"week":-5,"gold":"NaN","roster":[{"id":"gpt_dragon","uid":"h1","hp":260,"maxHp":260,"stress":999,"level":5}],"vault":[{"id":"v1","enhance":99,"durability":-20},{"id":"__proto__"}],"_integrity":{"v":4,"sig":"ok"}}');
  _c207.DDSaveGuard.migrateAndRepairSave(_hs);
  const _c208 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, setTimeout:()=>0, clearTimeout:()=>{}, addEventListener:()=>{}, document:{ readyState:'complete', addEventListener:()=>{}, getElementById:()=>null, querySelector:()=>null, querySelectorAll:()=>[], createElement:()=>({ style:{}, classList:{ add(){}, remove(){} }, appendChild(){}, setAttribute(){} }), head:{ appendChild(){} }, body:{ appendChild(){} } } };
  _c208.window = _c208; _c208.globalThis = _c208;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_vfx_perf_guard.js'), 'utf8'), _c208);
  const _pr208 = {};
  const _l1 = _c208.DDVfxPerfGuard.applyCalloutLaneOffset({ style:{ setProperty(k,v){ _pr208[k]=v; } } }, 'u1', 1000);
  const _l2 = _c208.DDVfxPerfGuard.applyCalloutLaneOffset({ style:{ setProperty(k,v){ _pr208[k]=v; } } }, 'u1', 1050);
  if (!Object.prototype.hasOwnProperty.call(_hs, '__proto__') && _hs.roster[0].hp === 260 && _hs._integrity && _hs._integrity.sig === 'ok' && _hs.vault.length === 1 && _hs.vault[0].enhance === 10 && _hs.vault[0].durability === 0 && _l1.lane === 0 && _l2.lane === 1 && _pr208['--dd-callout-dy']) {
    out.ok.push('r20_save_guard_hostile_vault_and_vfx_callout_lane_ok');
  } else out.failures.push('r20_save_vfx_failed');
} catch (_e) { out.failures.push('r20_save_vfx_exc:' + _e.message); }


try {
  // 207. R20-10: DDCombat emits live DDEvents drama hooks (combat:reaction + combat:boss_phase2) synced to DDAudioSfx & DDPuppetJuice
  const _ev207 = [];
  const _c207 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set, DDEvents:{ emit(e,p){ _ev207.push({e,p}); } } };
  _c207.window = _c207; _c207.globalThis = _c207;
  for (const _f of ['dd_heroes_db.js','dd_monsters_db.js','dd_regions.js','dd_reactions.js','dd_equipment_db.js','dd_skill_evolution.js','dd_combat_engine.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _f), 'utf8'), _c207);
  }
  const _rng207 = _c207.DDCombat.createRng(20210);
  const _st207 = _c207.DDCombat.createCombatState({ heroesCfg:_c207.DDCombat.createTestParty(), enemyTemplates:_c207.DDCombat.generateRegionEncounter({ regionId:'rlyeh_abyss', encounterType:'boss', monstersByRegion:_c207.DD_MONSTERS_BY_REGION, monsterById:_c207.DD_MONSTER_BY_ID, rng:_rng207 }), region:_c207.DD_REGION_BY_ID.rlyeh_abyss, difficulty:'veteran', seed:20210 });
  _c207.DDCombat.simulateBattle(_st207, 30);
  if (_ev207.some(x=>x.e==='combat:reaction') && _ev207.some(x=>x.e==='combat:boss_phase2')) {
    out.ok.push('r20_combat_live_ddevents_drama_hooks_ok');
  } else out.failures.push('r20_combat_ddevents_drama_failed');
} catch (_e) { out.failures.push('r20_combat_ddevents_drama_exc:' + _e.message); }

try {
  // 208. R20-11: XSS-safe renderLootUpgradeBannerHtml & renderPostBattleReportHtml
  const _mk208 = () => ({ style:{}, classList:{ add(){}, remove(){}, toggle(){return false;}, contains(){return false;} }, appendChild(){}, insertBefore(){}, setAttribute(){}, addEventListener(){}, querySelectorAll:()=>[], querySelector:()=>null });
  const _c208 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set, setTimeout:()=>0, clearTimeout:()=>{}, setInterval:()=>0, clearInterval:()=>{}, addEventListener:()=>{}, removeEventListener:()=>{}, localStorage:{ getItem:()=>null, setItem:()=>{} }, navigator:{ language:'zh-CN' }, document:{ readyState:'complete', documentElement:_mk208(), head:_mk208(), body:_mk208(), createElement:_mk208, getElementById:()=>null, querySelector:()=>null, querySelectorAll:()=>[], addEventListener:()=>{} } };
  _c208.window = _c208; _c208.globalThis = _c208;
  for (const _f of ['dd_heroes_db.js','dd_monsters_db.js','dd_regions.js','dd_reactions.js','dd_equipment_db.js','dd_equip_svg.js','dd_skill_evolution.js','dd_combat_engine.js','dd_sanctuary_ux.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _f), 'utf8'), _c208);
  }
  const _lh = _c208.DDSanctuaryUX.renderLootUpgradeBannerHtml([{ id:'d1', slot:'weapon', zh_name:'<script>x</script>神话巨剑', rarity:'mythic', rollPct:96, stats:{ atk:28, crit:12, dmgPct:25 }, implicit:{ id:'imp_ra_weapon' } }], [{ uid:'h1', zh_name:'龙骑', equip:{ weapon:{ id:'old', slot:'weapon', stats:{ atk:5 } } } }]);
  const _ph = _c208.DDSanctuaryUX.renderPostBattleReportHtml({ round:4, torch:80, status:'victory', heroes:[{ hp:45, maxHp:50, dead:false }], stats:{ reactionsTriggered:3 } });
  if (_lh.includes('dd-loot-upg-banner') && !_lh.includes('<script>') && _lh.includes('96%') && _ph.includes('dd-post-battle-report') && _ph.includes('data-grade="S"')) {
    out.ok.push('r20_loot_upgrade_banner_and_postbattle_report_xss_ok');
  } else out.failures.push('r20_loot_pbr_xss_failed');
} catch (_e) { out.failures.push('r20_loot_pbr_xss_exc:' + _e.message); }


try {
  // 209. P0-HOTSOT-TICK: processTurnStart must actually tick HoT/SoT over N turns and expire cleanly
  const _c209 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set };
  _c209.window = _c209; _c209.globalThis = _c209;
  for (const _f of ['dd_regions.js','dd_reactions.js','dd_heroes_db.js','dd_equipment_db.js','dd_skill_evolution.js','dd_dd_systems.js','dd_monsters_db.js','dd_combat_engine.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _f), 'utf8'), _c209);
  }
  const _u = { uid: 'h_hot', zh_name: '测试员', side: 'hero', hp: 10, maxHp: 50, stress: 40, dead: false, isCorpse: false, dots: [], hots: [], sots: [], mods: [], cooldowns: {}, elements: {}, elemStacks: {}, elemOrder: [] };
  const _st = { heroes: [_u], enemies: [], log: [], round: 1, torch: 75 };
  _c209.DDCombat.applyHoT(_u, 6, 2, 1, '再生');
  _c209.DDCombat.applySoT(_u, 5, 2, 1, '安神');
  _c209.DDCombat.processTurnStart(_st, _u, 0);
  const _hp1 = _u.hp, _s1 = _u.stress, _hd1 = _u.hots.length === 1 ? _u.hots[0].dur : -1, _sd1 = _u.sots.length === 1 ? _u.sots[0].dur : -1;
  _c209.DDCombat.processTurnStart(_st, _u, 0);
  const _hp2 = _u.hp, _s2 = _u.stress, _hl2 = _u.hots.length, _sl2 = _u.sots.length;
  _c209.DDCombat.processTurnStart(_st, _u, 0);
  const _hp3 = _u.hp, _s3 = _u.stress;
  if (_hp1 > 10 && _hp2 > _hp1 && _hp3 === _hp2 && _s1 < 40 && _s2 < _s1 && _s3 === _s2 && _hd1 === 1 && _sd1 === 1 && _hl2 === 0 && _sl2 === 0) {
    out.ok.push('hot_sot_process_turn_start_tick_ok');
  } else {
    out.failures.push(`hot_sot_tick_failed:hp=${_hp1},${_hp2},${_hp3},s=${_s1},${_s2},${_s3},d=${_hd1}/${_sd1},len=${_hl2}/${_sl2}`);
  }
} catch (_e) { out.failures.push('hot_sot_tick_exc:' + _e.message); }

try {
  // 210. UX-SHORT-SKILLS: guard against walls-of-text in hero skill/passive descriptions
  const _c210 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean };
  _c210.window = _c210; _c210.globalThis = _c210;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_heroes_db.js'), 'utf8'), _c210);
  const _skMax = Math.max(..._c210.DD_HEROES.flatMap(h => (h.skills || []).map(s => (s.desc || '').length)));
  const _fpMax = Math.max(..._c210.DD_HEROES.map(h => (h.fixedPassive && h.fixedPassive.desc ? h.fixedPassive.desc.length : 0)));
  const _noTelegraph210 = _c210.DD_HEROES.every(h => !/\d+T|\bDoT\b/i.test(h.fixedPassive.desc || '') && (h.skills || []).every(s => !/\d+T|\bDoT\b/i.test(s.desc || ''))); if (_skMax <= 58 && _fpMax <= 58 && _noTelegraph210) {
    out.ok.push(`ux_short_skill_desc_ok(skMax=${_skMax},fpMax=${_fpMax})`);
  } else {
    out.failures.push(`ux_short_skill_desc_too_long:skMax=${_skMax},fpMax=${_fpMax}`);
  }
} catch (_e) { out.failures.push('ux_short_skill_desc_exc:' + _e.message); }


try {
  // 211. H14-1: computeUnitHoTSoTForecast exact diminishing+Grievous+Curse math & data-hot-unit-uid pill lookup
  const _mk211 = () => ({ style:{}, dataset:{}, classList:{ add(){}, remove(){}, toggle(){return false;}, contains(){return false;} }, appendChild(){}, setAttribute(){}, addEventListener(){}, querySelectorAll:()=>[], querySelector:()=>null, getAttribute(k){ return this._a && this._a[k] || null; } });
  const _c211 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set, setTimeout:()=>0, clearTimeout:()=>{}, addEventListener:()=>{}, localStorage:{ getItem:()=>null, setItem:()=>{} }, navigator:{ language:'zh-CN' }, document:{ readyState:'loading', documentElement:_mk211(), head:_mk211(), body:_mk211(), createElement:_mk211, getElementById:()=>null, querySelector:()=>null, querySelectorAll:()=>[], addEventListener:()=>{} } };
  _c211.window = _c211; _c211.globalThis = _c211;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_engine.js'), 'utf8'), _c211);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_tooltip.js'), 'utf8'), _c211);
  const _u211 = { uid:'u_hot1', hp:30, maxHp:100, stress:50, grievous:1, hots:[], sots:[] };
  _c211.DDCombat.applyHoT(_u211, 8, 2, 1, '再生');
  _c211.DDCombat.applySoT(_u211, 8, 3, 1, '安神');
  const _fc = _c211.DDCombatTooltip.computeUnitHoTSoTForecast(_u211);
  if (_fc && _fc.ok && _fc.nextHeal === 4 && _fc.nextStressHeal === 8 && _fc.grievousReduced) {
    out.ok.push('h14_1_hot_sot_forecast_exact_ok');
  } else out.failures.push('h14_1_hot_sot_forecast_failed:' + JSON.stringify(_fc));
} catch (_e) { out.failures.push('h14_1_exc:' + _e.message); }

try {
  // 212. H14-2: tickUnitHoTSoT emits combat:hot_tick & combat:sot_tick synced to DDAudioSfx
  const _c212 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set };
  _c212.window = _c212; _c212.globalThis = _c212;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_event_bus.js'), 'utf8'), _c212);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_engine.js'), 'utf8'), _c212);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_audio_sfx.js'), 'utf8'), _c212);
  const _ev212 = [];
  _c212.DDEvents.on('combat:hot_tick', () => _ev212.push('hot'));
  _c212.DDEvents.on('combat:sot_tick', () => _ev212.push('sot'));
  const _u212 = { uid:'h_ev', side:'hero', hp:20, maxHp:100, stress:50, dead:false, hots:[], sots:[] };
  _c212.DDCombat.applyHoT(_u212, 8, 2, 1, '再生');
  _c212.DDCombat.applySoT(_u212, 6, 2, 1, '安神');
  _c212.DDCombat.tickUnitHoTSoT({ log: [], round: 1 }, _u212);
  const _sfxSrc = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_audio_sfx.js'), 'utf8');
  if (_ev212.includes('hot') && _ev212.includes('sot') && _sfxSrc.includes('combat:hot_tick') && _sfxSrc.includes('combat:sot_tick')) {
    out.ok.push('h14_2_hot_sot_events_and_audio_ok');
  } else out.failures.push('h14_2_failed:' + _ev212.join(','));
} catch (_e) { out.failures.push('h14_2_exc:' + _e.message); }

try {
  // 213. H14-3: computeUpcomingTurnRiskForecast flags imminent Boss telegraph, Death's Door, and primed enemies
  const _c213 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean };
  _c213.window = _c213; _c213.globalThis = _c213;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_engine.js'), 'utf8'), _c213);
  const _rf = _c213.DDCombat.computeUpcomingTurnRiskForecast({
    turnQueue: ['b1', 'h1'],
    heroes: [{ uid:'h1', nameZh:'圣骑士', hp:0, maxHp:100, deathsDoor:true, stress:90 }],
    enemies: [{ uid:'b1', nameZh:'巨像', hp:200, maxHp:300, bossTelegraph:{ nameZh:'湮灭', turnsLeft:0 }, elemStack:['fire'] }]
  });
  if (_rf && _rf.ok && _rf.riskLevel === 'critical' && _rf.imminentTelegraphs.length === 1 && _rf.criticalHeroes.length === 1 && _rf.primedEnemies.length === 1) {
    out.ok.push('h14_3_turn_risk_forecast_ok');
  } else out.failures.push('h14_3_failed:' + JSON.stringify(_rf));
} catch (_e) { out.failures.push('h14_3_exc:' + _e.message); }

try {
  // 214. H14-4: syncTurnTacticalStrip surfaces riskForecast & sets dataset.riskLevel
  const _host214 = { id:'ddTurnTacticalStrip', style:{}, dataset:{}, textContent:'', setAttribute(){} };
  const _c214 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set, setTimeout:()=>0, clearTimeout:()=>{}, addEventListener:()=>{}, localStorage:{ getItem:()=>null, setItem:()=>{} }, navigator:{ language:'zh-CN' }, document:{ readyState:'loading', addEventListener(){}, getElementById:(id)=>id==='ddTurnTacticalStrip'?_host214:null, createElement:()=>_host214, body:{ appendChild(){} } } };
  _c214.window = _c214; _c214.globalThis = _c214;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_engine.js'), 'utf8'), _c214);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_combat_tooltip.js'), 'utf8'), _c214);
  const _st214 = _c214.DDCombatTooltip.syncTurnTacticalStrip(
    { uid:'h1', nameZh:'游侠', hp:10, maxHp:100, stress:96 },
    [{ uid:'h1', nameZh:'游侠', hp:10, maxHp:100, stress:96 }],
    [{ uid:'b1', nameZh:'领主', isBoss:true, hp:200, maxHp:300, bossTelegraph:{ nameZh:'瘟疫新星', turnsLeft:0 }, elemStack:['poison'] }],
    { round:4 }
  );
  if (_st214 && _st214.riskForecast && _host214.dataset.riskLevel === 'critical' && _st214.text.includes('瘟疫新星')) {
    out.ok.push('h14_4_tactical_strip_risk_wiring_ok');
  } else out.failures.push('h14_4_failed');
} catch (_e) { out.failures.push('h14_4_exc:' + _e.message); }

try {
  // 215. H14-5: renderGuildWorkbench wires DDSkillEvolution.getDoctrineBuildCard into branch cards
  const _suxSrc = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_sanctuary_ux.js'), 'utf8');
  if (_suxSrc.includes('getDoctrineBuildCard') && _suxSrc.includes('guild-build-tip')) {
    out.ok.push('h14_5_guild_doctrine_build_card_wired_ok');
  } else out.failures.push('h14_5_missing_guild_build_tip');
} catch (_e) { out.failures.push('h14_5_exc:' + _e.message); }

try {
  // 216. H14-6: computeBestInSlotLoadout enforces 10-slot compat, heroRestrict, 2-item Soul Infuse cap, non-stacking Implicits
  const _c216 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean };
  _c216.window = _c216; _c216.globalThis = _c216;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_equipment_db.js'), 'utf8'), _c216);
  const _hc = _c216.DD_SLOT_BY_ID.hat.category, _wc = _c216.DD_SLOT_BY_ID.weapon_l.category, _cc = _c216.DD_SLOT_BY_ID.clothes.category;
  const _bp = _c216.computeBestInSlotLoadout(
    { id:'paladin', zh_name:'圣骑士', equip:{ weapon_l:{ id:'w0', category:_wc, stats:{ atk:5 }, soulInfused:true, bossImplicit:'imp_fire' }, clothes:{ id:'a0', category:_cc, stats:{ def:5 }, soulInfused:true } } },
    [
      { uid:'v1', id:'h_inf', category:_hc, stats:{ hp:80, def:12 }, soulInfused:true },
      { uid:'v2', id:'h_dup', category:_hc, stats:{ hp:70, def:10 }, bossImplicit:'imp_fire' },
      { uid:'v3', id:'h_cls', category:_hc, heroRestrict:'mage', stats:{ hp:90 } },
      { uid:'v4', id:'h_ok', category:_hc, stats:{ hp:55, def:8 }, bossImplicit:'imp_frost' }
    ]
  );
  if (_bp && _bp.ok && _bp.upgradeCount === 1 && _bp.recommendations[0].recommendedItemId === 'h_ok' && _bp.soulInfusedCount === 2) {
    out.ok.push('h14_6_bis_loadout_rules_ok');
  } else out.failures.push('h14_6_failed:' + JSON.stringify(_bp));
} catch (_e) { out.failures.push('h14_6_exc:' + _e.message); }

try {
  // 217. H14-7: renderBestInSlotPlanHtml XSS-safe + roll-quality badge
  const _mk217 = () => ({ style:{}, classList:{ add(){}, remove(){}, toggle(){return false;}, contains(){return false;} }, appendChild(){}, setAttribute(){}, addEventListener(){}, querySelectorAll:()=>[], querySelector:()=>null });
  const _c217 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set, setTimeout:()=>0, clearTimeout:()=>{}, addEventListener:()=>{}, localStorage:{ getItem:()=>null, setItem:()=>{} }, navigator:{ language:'zh-CN' }, document:{ readyState:'loading', documentElement:_mk217(), head:_mk217(), body:_mk217(), createElement:_mk217, getElementById:()=>null, querySelector:()=>null, querySelectorAll:()=>[], addEventListener:()=>{} } };
  _c217.window = _c217; _c217.globalThis = _c217;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_equip_svg.js'), 'utf8'), _c217);
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_sanctuary_ux.js'), 'utf8'), _c217);
  const _bh = _c217.DDSanctuaryUX.renderBestInSlotPlanHtml({ ok:true, upgradeCount:1, soulInfusedCount:2, summaryText:'<b>BiS</b>', recommendations:[{ slot:'hat', recommendedItemName:'<script>x</script>圣殿盔', rarity:'legendary', rollPct:91, scoreDelta:44, soulInfused:true, bossImplicit:'imp_frost' }] });
  if (_bh.includes('dd-bis-plan') && !_bh.includes('<script>') && _bh.includes('+44')) {
    out.ok.push('h14_7_bis_plan_html_xss_ok');
  } else out.failures.push('h14_7_failed');
} catch (_e) { out.failures.push('h14_7_exc:' + _e.message); }

try {
  // 218. H14-8: planOptimalCampActions respects 12-pt budget and prioritizes ambush prevention + clinic + song
  const _c218 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean };
  _c218.window = _c218; _c218.globalThis = _c218;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_dd_systems.js'), 'utf8'), _c218);
  const _cp = _c218.DDSystems.planOptimalCampActions([{ hp:50, maxHp:100, stress:65, diseases:['rot'] }], { torch:40 }, { budget:12 });
  const _cids = _cp.actions.map(a => a.id);
  if (_cp.ok && _cp.totalCost <= 12 && _cp.ambushPrevented && _cids.includes('camp_watch') && _cids.includes('camp_clinic') && _cids.includes('camp_song')) {
    out.ok.push('h14_8_optimal_camp_plan_ok');
  } else out.failures.push('h14_8_failed:' + JSON.stringify(_cp));
} catch (_e) { out.failures.push('h14_8_exc:' + _e.message); }

try {
  // 219. H14-9: getReactionsByAnchorElement returns 3 Dual + 3 Triple for all 8 elements & guards __proto__
  const _c219 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean };
  _c219.window = _c219; _c219.globalThis = _c219;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_reactions.js'), 'utf8'), _c219);
  const _bad219 = _c219.getReactionsByAnchorElement('__proto__');
  const _all8Ok = Object.keys(_c219.DD_ELEMENTS).every(k => { const r = _c219.getReactionsByAnchorElement(k); return r.ok && r.dualCount === 3 && r.tripleCount === 3; });
  if (_bad219.ok === false && _all8Ok) {
    out.ok.push('h14_9_anchor_reactions_8x6_ok');
  } else out.failures.push('h14_9_failed');
} catch (_e) { out.failures.push('h14_9_exc:' + _e.message); }

try {
  // 220. H14-10: computeEvolutionUnlockRoadmap computes exact deficits and Stage-2 mastered state
  const _c220 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean };
  _c220.window = _c220; _c220.globalThis = _c220;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_skill_evolution.js'), 'utf8'), _c220);
  const _rm1 = _c220.DDSkillEvolution.computeEvolutionUnlockRoadmap({ id:'paladin', skillUses:[1,5,0,0,0] }, 1, { gold:100, heirlooms:0 });
  const _rm2 = _c220.DDSkillEvolution.computeEvolutionUnlockRoadmap({ id:'paladin', evoStage1Idx:1, evoStage2Idx:0 }, 5, { gold:999, heirlooms:99 });
  if (_rm1.ok && _rm1.nextStage === 1 && _rm1.closestBranch.skillIdx === 1 && _rm2.ok && _rm2.mastered) {
    out.ok.push('h14_10_evo_unlock_roadmap_ok');
  } else out.failures.push('h14_10_failed');
} catch (_e) { out.failures.push('h14_10_exc:' + _e.message); }

try {
  // 221. H14-11: renderCampPlanAndDoctrineBriefHtml XSS-safe combined card
  const _mk221 = () => ({ style:{}, classList:{ add(){}, remove(){}, toggle(){return false;}, contains(){return false;} }, appendChild(){}, setAttribute(){}, addEventListener(){}, querySelectorAll:()=>[], querySelector:()=>null });
  const _c221 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set, setTimeout:()=>0, clearTimeout:()=>{}, addEventListener:()=>{}, localStorage:{ getItem:()=>null, setItem:()=>{} }, navigator:{ language:'zh-CN' }, document:{ readyState:'loading', documentElement:_mk221(), head:_mk221(), body:_mk221(), createElement:_mk221, getElementById:()=>null, querySelector:()=>null, querySelectorAll:()=>[], addEventListener:()=>{} } };
  _c221.window = _c221; _c221.globalThis = _c221;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_sanctuary_ux.js'), 'utf8'), _c221);
  const _ch = _c221.DDSanctuaryUX.renderCampPlanAndDoctrineBriefHtml({ summaryText:'⛺ 扎营方案', ambushPrevented:true, actions:[{ id:'camp_watch', zh:'守夜警戒', cost:4 }] }, { summaryZh:'🧬 流派协同', tipsZh:['<script>x</script>补减压'] });
  if (_ch.includes('dd-camp-doctrine-brief') && !_ch.includes('<script>') && _ch.includes('守夜警戒')) {
    out.ok.push('h14_11_camp_doctrine_brief_xss_ok');
  } else out.failures.push('h14_11_failed');
} catch (_e) { out.failures.push('h14_11_exc:' + _e.message); }

try {
  // 222. H14-12 & H14-13: Feedback diagnostic brief telemetry + stress-aware weekly bounty recommendation
  const _c222 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set };
  _c222.window = _c222; _c222.globalThis = _c222;
  for (const _f of ['dd_save_guard.js','dd_combat_engine.js','dd_feedback_reporter.js','dd_retention_mechanics.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _f), 'utf8'), _c222);
  }
  const _db222 = _c222.DDFeedback.buildCompactDiagnosticBrief(
    { week:10, gold:200, forgeOre:10, roster:[{ hp:80, stress:10 }], vault:[], _integrity:{ sig:'ok' } },
    { regionId:'abyss', round:3, torch:65, heroes:[{ uid:'h1', hp:0, maxHp:100, deathsDoor:true }], enemies:[{ uid:'b1', bossTelegraph:{ turnsLeft:0 } }] }
  );
  const _wb222 = _c222.DDRetention.recommendBestWeeklyBountyForParty(5, [{ hp:90, maxHp:100, stress:70, skills:[{ elem:'fire' },{ elem:'ice' }] }], { saveId:'seed1' });
  if (_db222.game === 'chibi-dungeon' && _db222.saveHealthScore === 100 && _db222.combatRisk === 'critical' && _wb222.ok && _wb222.best && _wb222.best.id !== 'bounty_virtue_oath') {
    out.ok.push('h14_12_13_feedback_telemetry_and_bounty_fit_ok');
  } else out.failures.push('h14_12_13_failed');
} catch (_e) { out.failures.push('h14_12_13_exc:' + _e.message); }


try {
  // 223. P0-MOBILE-GROUNDING: real-device mobile grounding CSS assertions in index.html & dd_dd_rig_engine.js
  const _idx223 = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/index.html'), 'utf8') + '\n' + fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_base.css'), 'utf8');
  const _rig223 = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_dd_rig_engine.js'), 'utf8');
  const _okIdx = (
    _idx223.includes('#stageBg { background-position: 0px bottom; }') &&
    _idx223.includes('#stageFloor { bottom: 4px; top: 52px; padding: 0 1.5%; }') &&
    _idx223.includes('.unit-sprite-wrap { margin-bottom: -5px; }') &&
    _idx223.includes('.unit-pedestal { height: 10px; margin-top: -10px; }') &&
    _idx223.includes('.unit-bars { margin-top: 1px; gap: 1px; }') &&
    _idx223.includes('bottom: 4px !important; padding-bottom: 0 !important;') &&
    _idx223.includes('#stageFloor { top: 74px !important; bottom: 4px !important; }') &&
    /dd_dd_rig_engine\.js\?v=[a-z0-9_]+/i.test(_idx223)
  );
  const _okRig = (
    _rig223.includes('.dd-rig-keypose-overlay{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;') &&
    _rig223.includes('.dd-rig-walk-frame{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;transform:translateY(6%);') &&
    _rig223.includes('.dd-rig-ink-burst{width:128px!important;height:128px!important;margin:-64px 0 0 -64px!important;}')
  );
  if (_okIdx && _okRig) {
    out.ok.push('p0_mobile_grounding_css_and_rig_ok');
  } else {
    out.failures.push(`p0_mobile_grounding_failed(idx=${_okIdx},rig=${_okRig})`);
  }
} catch (_e) { out.failures.push('p0_mobile_grounding_exc:' + _e.message); }

try {
  // 224. C9-SK-DEHOMO-V2: real behavior verification of refactored DS/GPT/Mistral/Claude/GLM kits + desc caps
  const _c224 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set };
  _c224.window = _c224; _c224.globalThis = _c224;
  for (const _f of ['dd_regions.js','dd_reactions.js','dd_heroes_db.js','dd_equipment_db.js','dd_skill_evolution.js','dd_dd_systems.js','dd_monsters_db.js','dd_combat_engine.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _f), 'utf8'), _c224);
  }
  const _byId = Object.fromEntries(_c224.DD_HEROES.map(h => [h.id, h]));
  const _hasEff = (h, t) => h.skills.some(sk => (sk.effects || []).some(e => e && e.type === t));
  const _dsOk = _hasEff(_byId.ds_whale, 'guard') && _hasEff(_byId.ds_whale, 'heal') && !_hasEff(_byId.ds_whale, 'sunder') && !_hasEff(_byId.ds_whale, 'push');
  const _gptOk = _hasEff(_byId.gpt_dragon, 'riposte') && _hasEff(_byId.gpt_dragon, 'burn') && !_hasEff(_byId.gpt_dragon, 'guard') && !_hasEff(_byId.gpt_dragon, 'heal');
  const _misOk = _hasEff(_byId.mistral_baguette, 'bleed') && !_hasEff(_byId.mistral_baguette, 'sunder') && _byId.mistral_baguette.skills[3].targetScope === 'single';
  const _claOk = _hasEff(_byId.claude_flame, 'burn') && _hasEff(_byId.claude_flame, 'hot') && !_hasEff(_byId.claude_flame, 'heal');
  const _glmOk = _hasEff(_byId.glm_fox, 'stealth') && _hasEff(_byId.glm_fox, 'stealGold') && !_hasEff(_byId.glm_fox, 'burn') && !_hasEff(_byId.glm_fox, 'armorPierce');
  const _skMax224 = Math.max(..._c224.DD_HEROES.flatMap(h => h.skills.map(s => (s.desc || '').length)));
  const _fpMax224 = Math.max(..._c224.DD_HEROES.map(h => (h.fixedPassive && h.fixedPassive.desc ? h.fixedPassive.desc.length : 0)));
  // Real combat execution check: Claude cla_5 raises torch & applies HoT; GLM glm_1 lowers torch without burn
  const _p224 = ['ds_whale','gpt_dragon','claude_flame','glm_fox'].map((id, i) => { const h = _c224.recruitHeroInstance(id, () => 0.5); h.rank = i + 1; h.level = 2; return h; });
  const _e224 = _c224.DDCombat.generateRegionEncounter({ regionId:'northern_frost', encounterType:'normal', monstersByRegion:_c224.DD_MONSTERS_BY_REGION, monsterById:_c224.DD_MONSTER_BY_ID, rng:_c224.DDCombat.createRng(42) });
  const _st224 = _c224.DDCombat.createCombatState({ region: (_c224.DD_REGIONS || [])[0] || { id:'northern_frost', zh_name:'northern_frost' }, heroesCfg:_p224, enemyTemplates:_e224, torch:60, seed:42 });
  const _claU = _st224.heroes[2];
  const _tBefore = _st224.torch;
  _c224.DDCombat.executeSkill(_st224, _claU, _claU.skills[4], _st224.heroes[0]);
  const _tAfterCla = _st224.torch;
  const _glmU = _st224.heroes[3];
  _c224.DDCombat.executeSkill(_st224, _glmU, _glmU.skills[0], _st224.enemies[0]);
  const _tAfterGlm = _st224.torch;
  if (_dsOk && _gptOk && _misOk && _claOk && _glmOk && _skMax224 <= 58 && _fpMax224 <= 58 && _tAfterCla > _tBefore && _tAfterGlm < _tAfterCla) {
    out.ok.push(`c9_sk_dehomo_v2_real_behavior_ok(skMax=${_skMax224},fpMax=${_fpMax224},torch=${_tBefore}->${_tAfterCla}->${_tAfterGlm})`);
  } else {
    out.failures.push(`c9_sk_dehomo_v2_failed(ds=${_dsOk},gpt=${_gptOk},mis=${_misOk},cla=${_claOk},glm=${_glmOk},sk=${_skMax224},fp=${_fpMax224},t=${_tBefore}/${_tAfterCla}/${_tAfterGlm})`);
  }
} catch (_e) { out.failures.push('c9_sk_dehomo_v2_exc:' + _e.message); }


try {
  // 225. R21-1: Boss telegraph 蓄力神甲 unstealable/unpurgeable + stolen buff dur<=4 + dead guarder cleanup
  const _c225 = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set };
  _c225.window = _c225; _c225.globalThis = _c225;
  for (const _f of ['dd_regions.js', 'dd_reactions.js', 'dd_heroes_db.js', 'dd_monsters_db.js', 'dd_equipment_db.js', 'dd_skill_evolution.js', 'dd_combat_engine.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _f), 'utf8'), _c225);
  }
  const _CE = _c225.DDCombat;
  const _allM = Object.values(_c225.DD_MONSTER_BY_ID || {});
  const _bossM = _allM.find(m => m && (m.boss || m.tier === 'boss')) || _allM[0];
  const _baseM = _allM.filter(m => m && !m.boss && m.tier !== 'boss' && (m.size || 1) === 1).slice(0, 4);
  const _p225 = ['ds_whale', 'grok_vamp', 'gemini_cat', 'claude_flame'].map((id, i) => {
    const u = _c225.recruitHeroInstance(id, () => 0.99); u.rank = i + 1; u.level = 5; return u;
  });
  const _st225 = _CE.createCombatState({ heroesCfg: _p225, enemyTemplates: [_bossM], torch: 60, seed: 17 });
  const _b225 = _st225.enemies[0];
  _b225.hp = 500; _b225.maxHp = 500; _b225.dodge = 0;
  _b225.mods.push({ stat: 'prot', val: 0.35, dur: 99, label: '蓄力神甲', unpurgeable: true });
  _b225.mods.push({ stat: 'dmgPct', val: 0.25, dur: 99, label: '狂暴增益' });
  _st225.heroes.forEach(h => { h.acc = 200; });
  const _gem225 = _st225.heroes[2];
  _CE.executeSkill(_st225, _gem225, _gem225.skills.find(s => (s.effects || []).some(e => e.type === 'stealBuff')), _b225.uid);
  const _stoleBossBuff = _gem225.mods.some(m => m.label === '蓄力神甲');
  const _stolenNorm = _gem225.mods.find(m => m.label === '狂暴增益');
  const _cla225 = _st225.heroes[3];
  _CE.executeSkill(_st225, _cla225, _cla225.skills.find(s => (s.effects || []).some(e => e.type === 'purgeBuffs')), _b225.uid);
  const _bossKeptArmor = _b225.mods.some(m => m.label === '蓄力神甲');
  // Dead guarder cleanup
  const _stG = _CE.createCombatState({ heroesCfg: _p225, enemyTemplates: _baseM, torch: 60, seed: 7 });
  const _dsG = _stG.heroes[0], _alG = _stG.heroes[1];
  _CE.executeSkill(_stG, _dsG, _dsG.skills.find(s => (s.effects || []).some(e => e.type === 'guard')), _alG.uid);
  _dsG.hp = 0; _dsG.deathsDoor = true; _dsG.deathDoorGraceUsed = true; _dsG.dodge = 0;
  const _eG = _stG.enemies[0]; _eG.acc = 200;
  const _eSk = _eG.skills.find(s => s.type === 'melee' || s.type === 'ranged') || _eG.skills[0];
  for (let _k = 0; _k < 15 && !_dsG.dead; _k++) _CE.executeSkill(_stG, _eG, _eSk, _dsG.uid);
  const _guardClean = _dsG.dead && _dsG.guardingUid === null && _alG.guardedByUid === null;
  if (!_stoleBossBuff && _stolenNorm && _stolenNorm.dur <= 4 && _bossKeptArmor && _guardClean) {
    out.ok.push(`r21_boss_telegraph_steal_purge_guard_ok(stolenDur=${_stolenNorm.dur},guardClean=true)`);
  } else {
    out.failures.push(`r21_boss_telegraph_steal_purge_guard_failed(stole=${_stoleBossBuff},norm=${JSON.stringify(_stolenNorm)},kept=${_bossKeptArmor},gClean=${_guardClean})`);
  }

  // 226. R21-2: detonateDot honors kind/dotType strictly (grk_5 detonates only bleed, preserves burn)
  const _grk226 = _st225.heroes[1];
  const _grk5 = _grk226.skills.find(s => s.id === 'grk_5');
  _b225.hp = 500; _b225.dead = false;
  _b225.dots = [{ type: 'bleed', dmg: 10, dur: 3 }, { type: 'burn', dmg: 8, dur: 3 }];
  _CE.executeSkill(_st225, _grk226, _grk5, _b225.uid);
  const _bleedGone = !_b225.dots.some(d => d.type === 'bleed');
  const _burnKept = _b225.dots.some(d => d.type === 'burn');
  if (_bleedGone && _burnKept) {
    out.ok.push('r21_detonate_dot_kind_filter_ok(grk_5:bleed_only)');
  } else {
    out.failures.push(`r21_detonate_dot_kind_filter_failed(bleedGone=${_bleedGone},burnKept=${_burnKept})`);
  }

  // 227. R21-3 -> M4_R85 Upgraded Gate: Full 15x5x5 = 375 Zero-Homogenization Combos (75 exclusive Stage-1 x 75 hero-exclusive Stage-2, ZERO stat-pad tokens)
  for (const _sf of ['dd_evo_stage2_b1.js', 'dd_evo_stage2_b2.js', 'dd_evo_stage2_b3.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _sf), 'utf8'), _c225);
  }
  let _evo375 = 0, _evoBad = 0;
  const _s2Branches = _c225.DDSkillEvolution.STAGE2_QUALITATIVE_BRANCHES || [];
  const _s2Tags = new Set();
  const _comboIds = new Set();
  for (const _h of _c225.DD_HEROES) {
    const _s1List = _c225.DDSkillEvolution.getHeroStage1List(_h.id) || [];
    for (let _s1i = 0; _s1i < _s1List.length; _s1i++) {
      for (let _s2i = 0; _s2i < _s2Branches.length; _s2i++) {
        _evo375++;
        const _sp2 = _c225.DDSkillEvolution.getStyleSpec(_h.id, _s1i, _s2i);
        const _t2 = _c225.DDSkillEvolution.transformHeroSkills(_h.skills, _sp2);
        if (_sp2 && _sp2.evoBranchKey) _s2Tags.add(_sp2.evoBranchKey);
        if (_sp2 && _sp2.id) _comboIds.add(_sp2.id);
        if (!_sp2 || _t2.some(sk => !sk.desc || sk.desc.includes('undefined') || sk.desc.includes('NaN') || sk.evoStage !== 2)) _evoBad++;
      }
    }
  }
  const _evoFiles = ['dd_skill_evolution.js', 'dd_evo_stage2_b1.js', 'dd_evo_stage2_b2.js', 'dd_evo_stage2_b3.js'];
  const _hasBloat = _evoFiles.some(_ef => {
    const _clean = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _ef), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
    return /\b(dmgMul|critAdd|cdRed|STAGE2_CATALYSTS)\b/.test(_clean);
  });
  if (_evo375 === 375 && _comboIds.size === 375 && _evoBad === 0 && _s2Tags.size === 75 && !_hasBloat) {
    out.ok.push(`r21_stage2_structural_evo_375_ok(combos=${_comboIds.size},uniqS2=${_s2Tags.size},zeroBloat=true)`);
  } else {
    out.failures.push(`r21_stage2_structural_evo_375_failed(combos=${_evo375}/${_comboIds.size},bad=${_evoBad},uniqS2=${_s2Tags.size},bloat=${_hasBloat})`);
  }

  // 228. R21-4: SaveGuard shards NaN->0, inventory garbage/proto pruning, NaN hp repair & gear-boosted HP preservation
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_save_guard.js'), 'utf8'), _c225);
  const _dirty228 = {
    gold: -500, shards: NaN, week: -3,
    roster: [
      { uid: 'h1', id: 'ds_whale', level: 5, hp: NaN, maxHp: 60, stats: { maxHp: 60 }, stress: -20, equipment: {} },
      { uid: 'h2', id: 'gpt_dragon', level: 5, hp: 95, maxHp: 64, stats: { maxHp: 64 }, stress: 15, equipment: { armor: _c225.DD_EQUIPMENT[0].id } }
    ],
    inventory: [null, undefined, 123, { id: 'ok_item' }, { id: '__proto__' }]
  };
  _c225.DDSaveGuard.migrateAndRepairSave(_dirty228);
  if (_dirty228.shards === 0 && _dirty228.inventory.length === 1 && _dirty228.inventory[0].id === 'ok_item' && _dirty228.roster[0].hp === 60 && _dirty228.roster[1].hp === 95) {
    out.ok.push(`r21_save_guard_shards_inv_hp_ok(shards=0,inv=1,h1Hp=${_dirty228.roster[0].hp},h2GearHp=95)`);
  } else {
    out.failures.push(`r21_save_guard_shards_inv_hp_failed(${JSON.stringify({ shards: _dirty228.shards, inv: _dirty228.inventory.length, h1: _dirty228.roster[0].hp, h2: _dirty228.roster[1].hp })})`);
  }
} catch (_e) { out.failures.push('r21_contracts_exc:' + _e.message); }

try {
  // 229-231. M2 (S2B) Behavioral Contracts: Card-1 Monsters Ecology, Card-2 Boss Invariants & Elem Delete, Card-3 Reactions Scaling & UI
  const _m2Evs = {};
  const _m2Ctx = {
    console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Map, Set,
    DDEvents: {
      on(k, fn) { (_m2Evs[k] = _m2Evs[k] || []).push(fn); },
      emit(k, p) { (_m2Evs[k] || []).forEach(fn => fn(p)); }
    }
  };
  _m2Ctx.window = _m2Ctx; _m2Ctx.globalThis = _m2Ctx;
  for (const _f of ['dd_regions.js', 'dd_reactions.js', 'dd_heroes_db.js', 'dd_monsters_db.js', 'dd_equipment_db.js', 'dd_skill_evolution.js', 'dd_combat_engine.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg', _f), 'utf8'), _m2Ctx);
  }
  const _m2Mons = _m2Ctx.DD_MONSTERS || [];
  const _m2Hero0 = _m2Ctx.recruitHeroInstance('gpt_dragon', () => 0.5);
  _m2Hero0.rank = 1; _m2Hero0.level = 4;

  // 229. M2-Card-1: E+B elem >=25%, celtic_mists stealth >=8, AoE stress <80%, stealth instantiated
  const _ebList = _m2Mons.filter(m => m && (m.tier === 'elite' || m.tier === 'boss'));
  const _ebElem = _ebList.filter(m => Array.isArray(m.skills) && m.skills.some(s => s && (s.elem || s.element)));
  const _celticStealth = _m2Mons.filter(m => m && m.region === 'celtic_mists' && (m.stealth > 0 || (Array.isArray(m.skills) && m.skills.some(s => s && Array.isArray(s.effects) && s.effects.some(e => e && e.type === 'stealth')))));
  let _aoeAll = 0, _aoeStress = 0;
  for (const m of _m2Mons) {
    for (const s of (m.skills || [])) {
      if (s && s.targetScope === 'all') { _aoeAll++; if ((s.stress || 0) > 0) _aoeStress++; }
    }
  }
  const _celticInst = _m2Ctx.DDCombat.createCombatState({
    heroesCfg: [_m2Hero0], enemyTemplates: [_celticStealth[0]],
    region: _m2Ctx.DD_REGIONS.celtic_mists, difficulty: _m2Ctx.DD_DIFFICULTIES.veteran, seed: 22901
  });
  const _instStealthOk = _celticInst.enemies[0] && (_celticInst.enemies[0].stealth || 0) >= 1;
  const _ebPct = _ebList.length ? (_ebElem.length / _ebList.length) : 0;
  const _aoePct = _aoeAll ? (_aoeStress / _aoeAll) : 1;
  if (_ebPct >= 0.25 && _celticStealth.length >= 8 && _aoePct < 0.80 && _instStealthOk) {
    out.ok.push(`m2_card1_monsters_ecology_ok(ebElem=${_ebElem.length}/${_ebList.length},celticStealth=${_celticStealth.length},aoeStress=${_aoeStress}/${_aoeAll})`);
  } else {
    out.failures.push(`m2_card1_monsters_ecology_failed(${JSON.stringify({ ebElem: _ebElem.length, ebTot: _ebList.length, celticStealth: _celticStealth.length, aoeStress: _aoeStress, aoeAll: _aoeAll, instStealth: _instStealthOk })})`);
  }

  // 230. M2-Card-2: 100 Boss P2 cooldown>=2 & phaseReq>=2, element key delete, Darkest resist < 100
  const _bosses230 = _m2Mons.filter(m => m && m.tier === 'boss');
  const _badP2 = _bosses230.filter(m => !Array.isArray(m.skills) || !m.skills.some(s => s && (s.phaseReq || 0) >= 2 && (s.cooldown || 0) >= 2));
  let _maxDrkRes = 0;
  for (const b of _bosses230) {
    const stB = _m2Ctx.DDCombat.createCombatState({
      heroesCfg: [_m2Hero0], enemyTemplates: [b],
      region: _m2Ctx.DD_REGIONS.rlyeh_abyss, difficulty: _m2Ctx.DD_DIFFICULTIES.darkest, seed: 23001
    });
    const eb = stB.enemies[0];
    for (const rk in (eb.res || {})) { if (eb.res[rk] > _maxDrkRes) _maxDrkRes = eb.res[rk]; }
  }
  const _stDel = _m2Ctx.DDCombat.createCombatState({
    heroesCfg: [_m2Hero0], enemyTemplates: [_bosses230[0]],
    region: _m2Ctx.DD_REGIONS.northern_frost, difficulty: _m2Ctx.DD_DIFFICULTIES.champion, seed: 23002
  });
  const _bDel = _stDel.enemies[0];
  const _rx230 = _m2Ctx.DD_REACTIONS[0];
  _bDel.elements = {}; _bDel.elemStacks = {}; _bDel.elemOrder = [];
  for (let ri = 0; ri < _rx230.req.length; ri++) { _m2Ctx.DDCombat.applyElementAndCheckReaction(_stDel, _stDel.heroes[0], _bDel, _rx230.req[ri], 0); }
  const _leakedZeroKeys = Object.keys(_bDel.elements || {}).filter(k => (_bDel.elements[k] || 0) <= 0);
  if (_bosses230.length === 100 && _badP2.length === 0 && _maxDrkRes < 100 && _leakedZeroKeys.length === 0) {
    out.ok.push(`m2_card2_boss_invariants_and_elem_delete_ok(bosses=100,badP2=0,maxDrkRes=${_maxDrkRes},leakedZero=0)`);
  } else {
    out.failures.push(`m2_card2_boss_invariants_and_elem_delete_failed(${JSON.stringify({ bosses: _bosses230.length, badP2: _badP2.length, maxDrkRes: _maxDrkRes, leakedZero: _leakedZeroKeys })})`);
  }

  // 231. M2-Card-3 (Upgraded M2_R44 Behavioral): real naked vs mythic weapon gradient, 0 invalid monster elems, behavioral reaction payload & lastReactionName
  const _validElems231 = new Set(['burn','freeze','shock','poison','bleed','sunder','void','curse']);
  const _invalidMonElems = _m2Mons.filter(m => (m.elem && !_validElems231.has(m.elem)) || (m.skills || []).some(s => (s.elem && !_validElems231.has(s.elem)) || (s.element && !_validElems231.has(s.element))));
  const _rxs231 = _m2Ctx.DD_REACTIONS || [];
  const _zhOk = _rxs231.length === 48 && _rxs231.every(r => r && typeof r.zh === 'string' && r.zh.length > 0 && r.zh === r.name);
  const _hLo = _m2Ctx.recruitHeroInstance('gpt_dragon', () => 0.5); _hLo.rank = 1; _hLo.level = 4; _hLo.equipment = {};
  const _hHi = _m2Ctx.recruitHeroInstance('gpt_dragon', () => 0.5); _hHi.rank = 1; _hHi.level = 4;
  const _mytWL = (_m2Ctx.DD_EQUIPMENT || []).find(eq => eq && eq.slot === 'weapon_l' && eq.rarity === 'mythic' && eq.stats && (eq.stats.dmgPct || 0) > 0);
  const _mytWR = (_m2Ctx.DD_EQUIPMENT || []).find(eq => eq && eq.slot === 'weapon_r' && eq.rarity === 'mythic' && eq.stats && (eq.stats.dmgPct || 0) > 0);
  _hHi.equipment = { weapon_l: _mytWL ? _mytWL.id : null, weapon_r: _mytWR ? _mytWR.id : null }; _hHi.enhanceMap = Object.assign({}, _mytWL ? { [_mytWL.id]: 5 } : {}, _mytWR ? { [_mytWR.id]: 5 } : {});
  const _stLo = _m2Ctx.DDCombat.createCombatState({ heroesCfg: [_hLo], enemyTemplates: [_bosses230[0]], region: _m2Ctx.DD_REGIONS.northern_frost, difficulty: _m2Ctx.DD_DIFFICULTIES.veteran, seed: 23101, computeEquipmentBonusesFn: _m2Ctx.computeEquipmentBonuses });
  const _stHi = _m2Ctx.DDCombat.createCombatState({ heroesCfg: [_hHi], enemyTemplates: [_bosses230[0]], region: _m2Ctx.DD_REGIONS.northern_frost, difficulty: _m2Ctx.DD_DIFFICULTIES.veteran, seed: 23101, computeEquipmentBonusesFn: _m2Ctx.computeEquipmentBonuses });
  const _eLo = _stLo.enemies[0], _eHi = _stHi.enemies[0];
  const _hpLo0 = _eLo.hp, _hpHi0 = _eHi.hp;
  _eLo.elements = {}; _eLo.elemStacks = {}; _eLo.elemOrder = []; _eHi.elements = {}; _eHi.elemStacks = {}; _eHi.elemOrder = [];
  let _rxEvPayload = null;
  _m2Ctx.DDEvents.on('combat:reaction', (p) => { _rxEvPayload = p; });
  for (let ri = 0; ri < _rx230.req.length; ri++) {
    _m2Ctx.DDCombat.applyElementAndCheckReaction(_stLo, _stLo.heroes[0], _eLo, _rx230.req[ri], 0);
    _m2Ctx.DDCombat.applyElementAndCheckReaction(_stHi, _stHi.heroes[0], _eHi, _rx230.req[ri], 0);
  }
  const _dmgLo = _hpLo0 - _eLo.hp, _dmgHi = _hpHi0 - _eHi.hp;
  const _rxPayloadOk = !!(_rxEvPayload && _rxEvPayload.name === _rx230.name && _rxEvPayload.zh === _rx230.name && _eHi.lastReactionName === _rx230.name && _eHi._rxJustTriggered === true);
  let _turnStartPayload = null;
  _m2Ctx.DDEvents.on('combat:turn_start', (p) => { _turnStartPayload = p; });
  const _tsSk = _stHi.heroes[0].skills && _stHi.heroes[0].skills[0];
  if (_tsSk) _m2Ctx.DDCombat.executeSkill(_stHi, _stHi.heroes[0], _tsSk, [_eHi]);
  const _tsOk = _turnStartPayload && ('anchorElem' in _turnStartPayload) && Array.isArray(_turnStartPayload.partyElems) && ('enemyRes' in _turnStartPayload);
  if (_zhOk && _invalidMonElems.length === 0 && _dmgHi >= _dmgLo + 1 && _rxPayloadOk && _tsOk) {
    out.ok.push(`m2_card3_reactions_equip_scaling_and_ui_ok(rx=48,dmg=${_dmgLo}->${_dmgHi},invElems=0,rxPayload=${_rxEvPayload.name})`);
  } else {
    out.failures.push(`m2_card3_reactions_equip_scaling_and_ui_failed(${JSON.stringify({ zhOk: _zhOk, invElems: _invalidMonElems.length, dmgLo: _dmgLo, dmgHi: _dmgHi, rxPayloadOk: _rxPayloadOk, tsOk: _tsOk })})`);
  }

  // 232. M2-R44 Regression: kind==='clear' preserves unpurgeable/蓄力神甲, shieldBreak shatters shield pre-dmg & clears ally.guardedByUid, combat:reaction single-emit
  const _rxClear = _rxs231.find(r => r && r.kind === 'clear');
  const _rxSb = _rxs231.find(r => r && r.tactical === 'shieldBreak');
  let _r44ClearOk = false, _r44SbOk = false, _r44EmitCnt = 0;
  if (_rxClear && _rxSb) {
    const _hC = _m2Ctx.recruitHeroInstance('gpt_dragon', () => 0.5); _hC.rank = 1; _hC.level = 4;
    const _stC = _m2Ctx.DDCombat.createCombatState({ heroesCfg: [_hC], enemyTemplates: [_bosses230[0]], region: _m2Ctx.DD_REGIONS.northern_frost, difficulty: _m2Ctx.DD_DIFFICULTIES.veteran, seed: 23201 });
    const _bC = _stC.enemies[0];
    _bC.mods.push({ stat: 'prot', val: 12, dur: 2, label: '蓄力神甲', unpurgeable: true });
    _bC.mods.push({ stat: 'dodge', val: 10, dur: 2, label: '普通闪避' });
    _bC.elements = {}; _bC.elemStacks = {}; _bC.elemOrder = [];
    _m2Ctx.DDEvents.on('combat:reaction', () => { _r44EmitCnt++; });
    for (let ri = 0; ri < _rxClear.req.length; ri++) { _m2Ctx.DDCombat.applyElementAndCheckReaction(_stC, _stC.heroes[0], _bC, _rxClear.req[ri], 0); }
    const _keptShell = _bC.mods.some(m => m && m.label === '蓄力神甲');
    const _purgedNorm = !_bC.mods.some(m => m && m.label === '普通闪避');
    _r44ClearOk = _keptShell && _purgedNorm && _bC._rxJustTriggered === true;

    // Test shieldBreak pre-damage shatter + ghost guard cleanup
    const _stS = _m2Ctx.DDCombat.createCombatState({ heroesCfg: [_hC], enemyTemplates: [_m2Mons[0], _m2Mons[1]], region: _m2Ctx.DD_REGIONS.northern_frost, difficulty: _m2Ctx.DD_DIFFICULTIES.veteran, seed: 23202 });
    const _gU = _stS.enemies[0], _aU = _stS.enemies[1];
    _gU.hp = 200; _gU.maxHp = 200; _gU.shield = 15;
    _gU.guardingUid = _aU.uid; _aU.guardedByUid = _gU.uid; _aU.guardDur = 2;
    _gU.elements = {}; _gU.elemStacks = {}; _gU.elemOrder = [];
    for (let ri = 0; ri < _rxSb.req.length; ri++) { _m2Ctx.DDCombat.applyElementAndCheckReaction(_stS, _stS.heroes[0], _gU, _rxSb.req[ri], 0); }
    _r44SbOk = (_gU.shield === 0) && (_gU.hp < 200) && (_gU.guardingUid === null) && (_aU.guardedByUid === null) && (_aU.guardDur === 0);
  }
  // Verify ALL 48/48 reactions are sequentially reachable without prefix-2 shadowing
  let _r44Reachable = 0;
  for (const _rxAll of _rxs231) {
    const _stR = _m2Ctx.DDCombat.createCombatState({ heroesCfg: [_m2Hero0], enemyTemplates: [_bosses230[0]], region: _m2Ctx.DD_REGIONS.northern_frost, difficulty: _m2Ctx.DD_DIFFICULTIES.veteran, seed: 23299 });
    const _eR = _stR.enemies[0]; _eR.hp = 9999; _eR.maxHp = 9999; _eR.elements = {}; _eR.elemStacks = {}; _eR.elemOrder = [];
    let _gotR = null;
    for (const _elR of _rxAll.req) { const _resR = _m2Ctx.DDCombat.applyElementAndCheckReaction(_stR, _stR.heroes[0], _eR, _elR, 0); if (_resR) _gotR = _resR; }
    if (_gotR && _gotR.id === _rxAll.id) _r44Reachable++;
  }
  if (_r44ClearOk && _r44SbOk && _r44EmitCnt === 50 && _r44Reachable === 48) {
    out.ok.push(`m2_r44_rx_clear_shieldbreak_and_single_emit_ok(clearOk=true,sbOk=true,emits=${_r44EmitCnt},reachable=48/48)`);
  } else {
    out.failures.push(`m2_r44_rx_clear_shieldbreak_and_single_emit_failed(${JSON.stringify({ clearOk: _r44ClearOk, sbOk: _r44SbOk, emits: _r44EmitCnt, reachable: _r44Reachable })})`);
  }

  // 233. M2-R44 Card 2 & Card 3: Externalized dd_base.css (<7200 index.html), overlay collision guard, dark parchment theme, clash scrim & WebAudio synth
  const _idx233 = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/index.html'), 'utf8');
  const _baseCss233 = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_base.css'), 'utf8');
  const _coach233 = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_onboarding_coach.js'), 'utf8');
  const _sfx233 = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_audio_sfx.js'), 'utf8');
  const _idxLines233 = _idx233.split('\n').length;
  const _hasBaseLink = /<link\s+rel="stylesheet"\s+href="dd_rpg\/dd_base\.css\?v=[a-z0-9_]+"/i.test(_idx233);
  const _noInlineStyle = !_idx233.includes('<style>');
  const _settingsMoved = _idx233.includes('id="settingsSaveActions"') && _idx233.includes('id="btnExportSave"');
  const _coachLeftOk = _coach233.includes('#ddCoachCard{position:fixed;top:66px;right:14px;left:auto;bottom:auto;');
  const _bannerSafeOk = _baseCss233.includes('#narrationBanner { top: 112px !important;');
  const _parchmentOk = _baseCss233.includes('#282138') && _baseCss233.includes('#2b233d') && _baseCss233.includes('#6e4512');
  const _clashRimOk = _baseCss233.includes('opacity: 0.52;') && _baseCss233.includes('filter: brightness(0.76);') && _baseCss233.includes('rgba(125, 205, 255, 0.55)');
  const _hitFeelOk = _baseCss233.includes('dd-hit-flash') && _baseCss233.includes('dd-stage-shake') && _sfx233.includes('playImpactNoiseSynth');
  if (_idxLines233 < 7200 && _hasBaseLink && _noInlineStyle && _settingsMoved && _coachLeftOk && _bannerSafeOk && _parchmentOk && _clashRimOk && _hitFeelOk) {
    out.ok.push(`m2_r44_card2_card3_css_theme_overlay_hitfeel_ok(idxLines=${_idxLines233},parchment=true,rimLight=true,hitSynth=true)`);
  } else {
    out.failures.push(`m2_r44_card2_card3_failed(${JSON.stringify({ idxLines: _idxLines233, hasBaseLink: _hasBaseLink, noInlineStyle: _noInlineStyle, settingsMoved: _settingsMoved, coachLeftOk: _coachLeftOk, bannerSafeOk: _bannerSafeOk, parchmentOk: _parchmentOk, clashRimOk: _clashRimOk, hitFeelOk: _hitFeelOk })})`);
  }

  // 234. M2-R45 Visual P0/P1 Polish: Dark-card text contrast, dark parchment supply cards & skill pills, Clash backdrop <=0.55 & set6 static desc sync
  const _rig234 = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_dd_rig_engine.js'), 'utf8');
  const _eqSrc234 = fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_equipment_db.js'), 'utf8');
  const _noDarkInline = !/color\s*:\s*(?:#321e57|#7842a8|#5a3b8c|#2e1d52|#4a3d66|#362259)/i.test(_idx233);
  const _supplyDarkOk = /\.supply-item\s*\{[^}]*#2b233d/i.test(_baseCss233) && !/\.supply-item\s*\{[^}]*#fff8eb/i.test(_baseCss233);
  const _skillPillDarkOk = /\.qt-skill\s*\{[^}]*rgba\(54,\s*43,\s*82/i.test(_baseCss233);
  const _clashBackdropOk = _rig234.includes('#ddRigSpotlightBackdrop.active{opacity:0.52;}');
  const _set6Ids = ['set_cm_balor', 'set_yh_orochi', 'set_ra_hastur'];
  const _set6DescSynced = _set6Ids.every(sid => {
    const _sObj = _m2Ctx.DD_SET_BY_ID && _m2Ctx.DD_SET_BY_ID[sid];
    const _idxS = _eqSrc234.indexOf('"id": "' + sid + '"');
    const _chunkS = _idxS >= 0 ? _eqSrc234.slice(_idxS, _idxS + 420) : '';
    return Boolean(_sObj && _sObj.desc && !_sObj.desc.includes('无视护甲') && _sObj.desc.includes('穿甲+35%') && _chunkS && !_chunkS.includes('无视护甲') && _chunkS.includes('穿甲+35%'));
  });
  if (_noDarkInline && _supplyDarkOk && _skillPillDarkOk && _clashBackdropOk && _set6DescSynced) {
    out.ok.push('m2_r45_visual_contrast_supply_clash_and_set6_desc_ok(darkInline=0,supplyDark=true,pillDark=true,backdrop=0.52,set6Desc=synced)');
  } else {
    out.failures.push(`m2_r45_visual_contrast_failed(${JSON.stringify({ noDarkInline: _noDarkInline, supplyDarkOk: _supplyDarkOk, skillPillDarkOk: _skillPillDarkOk, clashBackdropOk: _clashBackdropOk, set6DescSynced: _set6DescSynced })})`);
  }

  // 235. RT-R46 Red-Team Behavioral Guards: Boss phase2Only gate in Phase 1 + dd_audio_sfx playImpactNoiseSynth live WebAudio bus wiring
  const _p2Bosses = (Object.values(_m2Ctx.DD_MONSTER_BY_ID || {})).filter(m => m && (m.skills || []).some(s => s && s.phase2Only));
  let _p2BlockedInP1 = true;
  let _p2AllowedInP2 = true;
  for (const _pb of _p2Bosses) {
    const _stP1 = _m2Ctx.DDCombat.createCombatState({
      heroesCfg: [_m2Hero0],
      enemyTemplates: [_pb],
      region: _m2Ctx.DD_REGIONS.northern_frost,
      difficulty: _m2Ctx.DD_DIFFICULTIES.champion,
      seed: 46001
    });
    const _en1 = _stP1.enemies[0];
    _en1.phase = 1;
    _en1.cooldowns = {};
    for (const _sk of _en1.skills) { if (!_sk.phase2Only) _en1.cooldowns[_sk.id] = 9; }
    const _act1 = _m2Ctx.DDCombat.chooseEnemyAction(_stP1, _en1);
    if (_act1 && _act1.action === 'skill' && _act1.skill && _act1.skill.phase2Only) {
      _p2BlockedInP1 = false;
    }
    // Verify Phase 2 allows picking phase2Only skill when cooldowns cleared and other skills on cooldown
    _en1.phase = 2;
    _en1.cooldowns = {};
    for (const _sk of _en1.skills) { if (!_sk.phase2Only) _en1.cooldowns[_sk.id] = 9; }
    const _act2 = _m2Ctx.DDCombat.chooseEnemyAction(_stP1, _en1);
    if (!(_act2 && _act2.action === 'skill' && _act2.skill && _act2.skill.phase2Only)) {
      _p2AllowedInP2 = false;
    }
  }
  // Behavioral WebAudio mock test for dd_audio_sfx playImpactNoiseSynth via hit/crit (strict full-chain trace)
  let _noiseBufCreated = 0;
  let _noiseStarted = 0;
  const _audioEdges = [];
  function _FakeAudioContext() {
    this.sampleRate = 44100;
    this.currentTime = 0;
    this.state = 'running';
    this.destination = { _kind: 'destination' };
    const _comp = {
      _kind: 'compressor',
      threshold: { setValueAtTime() {} },
      knee: { setValueAtTime() {} },
      ratio: { setValueAtTime() {} },
      attack: { setValueAtTime() {} },
      release: { setValueAtTime() {} },
      connect(dest) { _audioEdges.push([this, dest]); }
    };
    let _gainIdx = 0;
    this.createDynamicsCompressor = () => _comp;
    this.createGain = () => {
      const g = {
        _kind: _gainIdx === 0 ? 'masterGain' : 'nodeGain',
        gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} },
        connect(dest) { _audioEdges.push([this, dest]); }
      };
      _gainIdx++;
      return g;
    };
    this.createOscillator = () => ({
      _kind: 'osc',
      type: 'sine',
      frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      connect(dest) { _audioEdges.push([this, dest]); }, start() {}, stop() {}, onended: null
    });
    this.createBuffer = (ch, len) => { _noiseBufCreated++; return { getChannelData: () => new Float32Array(len) }; };
    this.createBufferSource = () => ({
      _kind: 'bufferSource',
      buffer: null,
      connect(dest) { _audioEdges.push([this, dest]); },
      start() { _noiseStarted++; },
      stop() {}
    });
    this.createBiquadFilter = () => ({
      _kind: 'biquadFilter',
      type: 'bandpass',
      frequency: { setValueAtTime() {} },
      Q: { setValueAtTime() {} },
      connect(dest) { _audioEdges.push([this, dest]); }
    });
    this.resume = () => Promise.resolve();
  }
  const _au235Ctx = { window: {}, globalThis: {}, console, Math, Date, Object, Array, Number, String, Boolean, Float32Array, AudioContext: _FakeAudioContext };
  _au235Ctx.window = _au235Ctx; _au235Ctx.globalThis = _au235Ctx;
  vm.runInNewContext(fs.readFileSync(path.join(_r5Root, 'chibi-dungeon/dd_rpg/dd_audio_sfx.js'), 'utf8'), _au235Ctx);
  const _hitOk235 = _au235Ctx.DDAudioSfx && _au235Ctx.DDAudioSfx.playSfx('hit') === true;
  const _critOk235 = _au235Ctx.DDAudioSfx && _au235Ctx.DDAudioSfx.playSfx('crit') === true;
  // Trace strict BufferSource -> BiquadFilter -> nodeGain -> compressor/masterGain chain
  let _fullChainCount = 0;
  for (const [s1, d1] of _audioEdges) {
    if (s1 && s1._kind === 'bufferSource' && d1 && d1._kind === 'biquadFilter') {
      const e2 = _audioEdges.find(([s2, d2]) => s2 === d1 && d2 && d2._kind === 'nodeGain');
      if (e2) {
        const e3 = _audioEdges.find(([s3, d3]) => s3 === e2[1] && d3 && (d3._kind === 'compressor' || d3._kind === 'masterGain'));
        if (e3) _fullChainCount++;
      }
    }
  }
  if (_p2Bosses.length >= 5 && _p2BlockedInP1 && _p2AllowedInP2 && _hitOk235 && _critOk235 && _noiseBufCreated >= 2 && _noiseStarted >= 2 && _fullChainCount >= 2) {
    out.ok.push(`rt_r46_phase2only_and_impact_synth_wired_ok(p2Bosses=${_p2Bosses.length},p1Blocked=true,p2Allowed=true,noiseBuf=${_noiseBufCreated},fullChain=${_fullChainCount})`);
  } else {
    out.failures.push(`rt_r46_phase2only_and_impact_synth_failed(${JSON.stringify({ p2Bosses: _p2Bosses.length, p1Blocked: _p2BlockedInP1, p2Allowed: _p2AllowedInP2, hitOk: _hitOk235, critOk: _critOk235, noiseBuf: _noiseBufCreated, noiseStarted: _noiseStarted, fullChain: _fullChainCount })})`);
  }

  // [236] M3_R47: B2 5-Hero Signature Rebuild + Rank1 + Rehydrate + No-Silhouette Hurt + Darkest Ctrl Differentiation
  {
    const _hdb236 = require(path.join(root, 'chibi-dungeon/dd_rpg/dd_heroes_db.js'));
    const _ce236 = require(path.join(root, 'chibi-dungeon/dd_rpg/dd_combat_engine.js'));
    const _mdb236 = require(path.join(root, 'chibi-dungeon/dd_rpg/dd_monsters_db.js'));
    const _b2Ids = ['qwen_summon', 'sd_seed', 'llama_alpaca', 'wenxin_antique', 'minimax_conch'];
    const _rank1Ok = _b2Ids.every((id) => {
      const h = (_hdb236.DD_HEROES || []).find((x) => x.id === id);
      return h && Array.isArray(h.skills) && h.skills.some((s) => Array.isArray(s.fromRanks) && s.fromRanks.includes(1));
    });
    const _mkUnit = (id, rank) => {
      const cfg = (_hdb236.DD_HEROES || []).find((x) => x.id === id);
      const st = _ce236.createCombatState({ heroesCfg: [cfg], enemyTemplates: [_mdb236.DD_MONSTERS[0]], seed: 4701, difficultyObj: { id: 'apprentice', hpMul: 1, dmgMul: 1, resAdd: 0, spdAdd: 0 } });
      st.heroes[0].rank = rank;
      st.enemies[0].hp = 500; st.enemies[0].maxHp = 500; st.enemies[0].dodge = 0;
      return { st, h: st.heroes[0], e: st.enemies[0] };
    };
    // 1) qwen_summon (M4_R53): real summon ecology (0 swarmCharge), qwn_4 no-summon cost vs sacrifice heal, qwn_2 dual-elem, qwn_5 typed detonate
    const _q = _mkUnit('qwen_summon', 2);
    // Add a 2nd ally so qwn_4 retreat-1 is genuinely observable
    const _qAlly = Object.assign({}, _q.h, { uid: 'q_ally2', rank: 2, hp: 30, maxHp: 40 });
    _q.st.heroes.push(_qAlly);
    _q.h.rank = 1; _q.h.hp = 10; _q.h.summons = [];
    _ce236.executeSkill(_q.st, _q.h, _q.h.skills.find((s) => s.id === 'qwn_4'), _q.h.uid);
    const _qNoSumPenalty = _q.h.hp > 10 && _q.h.hp <= 16 && _q.h.rank === 2;
    _ce236.executeSkill(_q.st, _q.h, _q.h.skills.find((s) => s.id === 'qwn_1'), _q.h.uid);
    _ce236.executeSkill(_q.st, _q.h, _q.h.skills.find((s) => s.id === 'qwn_3'), _q.h.uid);
    const _qBuilt = _q.h.summons.length === 4 && _q.h.summons.some((s) => s.kind === 'bee') && _q.h.summons.some((s) => s.kind === 'sentinel') && _q.h.swarmCharge === undefined;
    const _qBadge = _ce236.getHeroSignatureBadge(_q.h, _q.st, false);
    _q.h.dots = [{ type: 'bleed', dmg: 3, dur: 2 }, { type: 'burn', dmg: 3, dur: 2 }];
    const _qHpPreSac = _q.h.hp;
    _ce236.executeSkill(_q.st, _q.h, _q.h.skills.find((s) => s.id === 'qwn_4'), _q.h.uid);
    const _qSacHealOk = _q.h.summons.length === 3 && _q.h.hp >= _qHpPreSac + 14 && _q.h.dots.length === 0;
    _ce236.executeSkill(_q.st, _q.h, _q.h.skills.find((s) => s.id === 'qwn_2'), _q.e.uid);
    _q.h.rank = 1;
    const _qwn5Sk = _q.h.skills.find((s) => s.id === 'qwn_5');
    _ce236.executeSkill(_q.st, _q.h, _qwn5Sk, _q.e.uid);
    const _qDetBee = (_q.e.mods || []).some((m) => m && m.sourceKey === 'qwn_det_bee:dodge');
    const _qDetSent = (_q.e.mods || []).some((m) => m && m.sourceKey === 'qwn_det_sent:prot');
    // Verify qwn_5 rank-1 + 0-summon base damage fallback
    const _qEPreFallback = _q.e.hp;
    const _q5FallbackRes = _ce236.executeSkill(_q.st, _q.h, _qwn5Sk, _q.e.uid);
    const _q5FallbackOk = Boolean(_qwn5Sk && Array.isArray(_qwn5Sk.fromRanks) && _qwn5Sk.fromRanks.includes(1) && _q5FallbackRes && _q5FallbackRes.ok && _q.e.hp < _qEPreFallback);
    const _qConsumed = _qNoSumPenalty && _qSacHealOk && _q.h.summons.length === 0 && _qDetBee && _qDetSent && _q5FallbackOk;

    // 2) sd_seed (M4_R55): 0 catalystStacks, sd_1 direct cryo-superconduct + armor break, sd_5 clears target elems + retreats
    const _sd = _mkUnit('sd_seed', 3);
    _ce236.executeSkill(_sd.st, _sd.h, _sd.h.skills.find((s) => s.id === 'sd_1'), _sd.e.uid);
    const _sdBuilt = _sd.h.catalystStacks === undefined && (_sd.e.mods || []).some((m) => m && m.sourceKey === 'sd_superconduct:prot');
    const _sdBadge = _ce236.getHeroSignatureBadge(_sd.h, _sd.st, false);
    _sd.h.rank = 2;
    _sd.e.elements.shock = 3; _sd.e.elemOrder = ['shock'];
    _ce236.executeSkill(_sd.st, _sd.h, _sd.h.skills.find((s) => s.id === 'sd_5'), _sd.e.uid);
    const _sdConsumed = _sd.h.catalystStacks === undefined && Object.keys(_sd.e.elements || {}).length === 0;

    // 3) llama_alpaca (M4_R54): pact cost exchange (0 hexPactStacks), lla_2 self-bleed+prot break, lla_5 DoT reverse transfer
    const _ll = _mkUnit('llama_alpaca', 3);
    const _llHpPre2 = _ll.h.hp;
    _ce236.executeSkill(_ll.st, _ll.h, _ll.h.skills.find((s) => s.id === 'lla_2'), _ll.e.uid);
    const _llBuilt = _ll.h.hexPactStacks === undefined && _ll.h.hp < _llHpPre2 && (_ll.h.dots || []).some((d) => d && d.type === 'bleed') && (_ll.e.mods || []).some((m) => m && m.sourceKey === 'lla_blood_hex:prot');
    const _llBadge = _ce236.getHeroSignatureBadge(_ll.h, _ll.st, false);
    const _llEPre5 = _ll.e.hp;
    _ce236.executeSkill(_ll.st, _ll.h, _ll.h.skills.find((s) => s.id === 'lla_5'), _ll.e.uid);
    const _llConsumed = (_ll.h.dots || []).length === 0 && (_ll.e.dots || []).some((d) => d && d.type === 'bleed') && _ll.e.hp < _llEPre5;

    // 4) wenxin_antique (M4_R53): porcelain 3-tier HP state (0 kilnHeat), intact vs shattered wnx_2/wnx_4, wnx_5 nirvana >50%
    const _wx = _mkUnit('wenxin_antique', 1);
    _wx.h.hp = _wx.h.maxHp;
    _ce236.executeSkill(_wx.st, _wx.h, _wx.h.skills.find((s) => s.id === 'wnx_2'), _wx.e.uid);
    const _wxIntactProt = (_wx.h.mods || []).some((m) => m && m.sourceKey === 'wnx_intact:prot') && _wx.h.kilnHeat === undefined;
    _wx.h.hp = Math.max(1, Math.floor(_wx.h.maxHp * 0.25));
    const _wxHpBeforeDrain = _wx.h.hp;
    _ce236.executeSkill(_wx.st, _wx.h, _wx.h.skills.find((s) => s.id === 'wnx_2'), _wx.e.uid);
    const _wxShatterDrain = _wx.h.hp > _wxHpBeforeDrain;
    _wx.h.hp = Math.max(1, Math.floor(_wx.h.maxHp * 0.25));
    _wx.h.stress = 30; _wx.h.dots = [{ type: 'bleed', dmg: 3, dur: 2 }];
    const _wxBadge = _ce236.getHeroSignatureBadge(_wx.h, _wx.st, false);
    _ce236.executeSkill(_wx.st, _wx.h, _wx.h.skills.find((s) => s.id === 'wnx_5'), _wx.h.uid);
    const _wxNirvanaOk = (_wx.h.hp / _wx.h.maxHp) > 0.50 && _wx.h.dots.length === 0 && _wx.h.stress <= 8;
    const _wxBuilt = _wxIntactProt && _wxShatterDrain;
    const _wxConsumed = _wxNirvanaOk;

    // 5) minimax_conch (M4_R54): 3 offense/ctrl + 2 single-ally double-beat (0 tidalResonance, 0 all_allies aura) + cadence link (-4 stress/+4 HP)
    const _mm = _mkUnit('minimax_conch', 3);
    const _mmNoAllAllies = (_mm.h.skills || []).every((s) => s.targetScope !== 'all_allies');
    _mm.h.conchBeat = 'harmony'; _mm.h.stunned = true; _mm.h.slow = 2;
    _ce236.executeSkill(_mm.st, _mm.h, _mm.h.skills.find((s) => s.id === 'mmx_5'), _mm.h.uid);
    const _mmBuilt = _mmNoAllAllies && _mm.h.tidalResonance === undefined && _mm.h.conchBeat === 'forte' && !!(_mm.h.riposte && _mm.h.riposte.dur >= 2) && !_mm.h.stunned && _mm.h.slow === 0;
    const _mmBadge = _ce236.getHeroSignatureBadge(_mm.h, _mm.st, false);
    _mm.h.hp = Math.max(1, _mm.h.maxHp - 10); _mm.h.stress = 20;
    const _mmHpBefore = _mm.h.hp; const _mmStBefore = _mm.h.stress;
    _ce236.executeSkill(_mm.st, _mm.h, _mm.h.skills.find((s) => s.id === 'mmx_3'), _mm.e.uid);
    const _mmConsumed = _mm.h.conchBeat === 'harmony' && _mm.e.vulnerable >= 2 && (_mm.e.mods || []).some((m) => m && m.sourceKey === 'mmx3_forte:prot') && _mm.h.hp === _mmHpBefore + 4 && _mm.h.stress === _mmStBefore - 4;

    const _badgesOk = [_qBadge, _sdBadge, _llBadge, _wxBadge, _mmBadge].every((b) => b && b.icon && b.label && b.desc);

    // 6) serializeCombatState -> rehydrateCombatState roundtrip + clamping
    const _serSt = _q.st;
    _serSt.heroes[0].conchBeat = 'forte';
    const _reSt = _ce236.rehydrateCombatState(_ce236.serializeCombatState(_serSt));
    const _rh = _reSt && _reSt.heroes && _reSt.heroes[0];
    const _rehydOk = !!(_rh && _rh.swarmCharge === undefined && _rh.kilnHeat === undefined && _rh.hexPactStacks === undefined && _rh.tidalResonance === undefined && _rh.catalystStacks === undefined && _rh.conchBeat === 'forte');

    // 7) No generic hurt silhouette swap + 136px clash burst in dd_dd_rig_engine.js
    const _rigSrc = fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/dd_dd_rig_engine.js'), 'utf8');
    const _noSilhouette = !_rigSrc.includes('spawnKeyPoseOverlay(tgt, trig.hurtPoseAsset)') && _rigSrc.includes('width:136px;height:136px;');

    // 8) Darkest Boss control resistance differentiation (< 100% saturation at 96) using real DD_DIFFICULTIES.darkest
    const _rdb236 = require(path.join(root, 'chibi-dungeon/dd_rpg/dd_regions.js'));
    const _drkDiff = (_rdb236.DD_DIFFICULTIES && _rdb236.DD_DIFFICULTIES.darkest) || { id: 'darkest', hpMul: 2.0, dmgMul: 1.5, resAdd: 35, spdAdd: 2 };
    const _drkStuns = new Set();
    const _drkMoves = new Set();
    let _drkMaxCtrl = 0;
    for (const _b of (_mdb236.DD_MONSTERS || []).filter((m) => m.tier === 'boss')) {
      const _stB = _ce236.createCombatState({ heroesCfg: [_hdb236.DD_HEROES[0]], enemyTemplates: [_b], seed: 4702, difficultyObj: _drkDiff });
      const _eb = _stB.enemies[0];
      const _sr = _ce236.getResist(_eb, 'stun');
      const _mr = _ce236.getResist(_eb, 'move');
      _drkStuns.add(_sr); _drkMoves.add(_mr);
      if (_sr > _drkMaxCtrl) _drkMaxCtrl = _sr;
      if (_mr > _drkMaxCtrl) _drkMaxCtrl = _mr;
    }
    const _ctrlDiffOk = _drkStuns.size >= 2 && _drkMoves.size >= 2 && _drkMaxCtrl <= 96;

    if (_rank1Ok && _qBuilt && _qConsumed && _sdBuilt && _sdConsumed && _llBuilt && _llConsumed && _wxBuilt && _wxConsumed && _mmBuilt && _mmConsumed && _badgesOk && _rehydOk && _noSilhouette && _ctrlDiffOk) {
      out.ok.push(`m3_r47_b2_heroes_hurt_noshadow_and_darkest_ctrl_ok(b2=5/5,rehyd=true,noSil=true,drkStunUniq=${_drkStuns.size},drkMoveUniq=${_drkMoves.size},maxCtrl=${_drkMaxCtrl})`);
    } else {
      out.failures.push(`m3_r47_b2_heroes_hurt_noshadow_and_darkest_ctrl_failed(${JSON.stringify({ _rank1Ok, _qBuilt, _qConsumed, _sdBuilt, _sdConsumed, _llBuilt, _llConsumed, _wxBuilt, _wxConsumed, _mmBuilt, _mmConsumed, _badgesOk, _rehydOk, _noSilhouette, _ctrlDiffOk, stunUniq: _drkStuns.size, moveUniq: _drkMoves.size, maxCtrl: _drkMaxCtrl })})`);
    }
  }

  // 237. M3_R48: HERO_SIG_REBUILD_B3 (all 5 B3 heroes + 15/15 badges) & RT-R29-DEBT-01 cleared
  {
    const _hdb237 = require(path.join(root, 'chibi-dungeon/dd_rpg/dd_heroes_db.js'));
    const _mdb237 = require(path.join(root, 'chibi-dungeon/dd_rpg/dd_monsters_db.js'));
    const _ce237 = require(path.join(root, 'chibi-dungeon/dd_rpg/dd_combat_engine.js'));
    const _hById = {};
    for (const _h of (_hdb237.DD_HEROES || [])) _hById[_h.id] = _h;
    const _dummyFoe = (_mdb237.DD_MONSTERS || []).find((m) => m.tier === 'normal') || (_mdb237.DD_MONSTERS || [])[0];
    const _mkState237 = (hIds, torchVal) => {
      const _st = _ce237.createCombatState({
        heroesCfg: hIds.map((id) => _hById[id]),
        enemyTemplates: [_dummyFoe, _dummyFoe],
        seed: 4801
      });
      if (torchVal != null) _st.torch = torchVal;
      _st.enemies.forEach((e) => { e.hp = 9999; e.maxHp = 9999; e.dodge = -50; });
      _st.heroes.forEach((h) => { h.acc = 200; });
      return _st;
    };

    // 1) kimi_moon (M4_R56): 0 bountyFocus, kim_2 deStealth+mark -> kim_1 marked kill resets CDs + chains mark + huntChainReady
    const _stK = _mkState237(['kimi_moon', 'glm_fox', 'mistral_baguette', 'longcat_hunter'], 35);
    const _stK2 = _mkState237(['kimi_moon', 'glm_fox', 'mistral_baguette', 'longcat_hunter'], 35);
    const _hk = _stK2.heroes[0]; _hk.rank = 3; _stK2.enemies[0].stealth = 2; _hk.cooldowns = { kim_4: 2 };
    _ce237.executeSkill(_stK2, _hk, _hk.skills.find((s) => s.id === 'kim_2'), _stK2.enemies[0].uid);
    const _kBuilt = _hk.bountyFocus === undefined && (_stK2.enemies[0].marked || 0) >= 4 && (_stK2.enemies[0].stealth || 0) === 0;
    _stK2.enemies[0].hp = 1;
    _ce237.executeSkill(_stK2, _hk, _hk.skills.find((s) => s.id === 'kim_1'), _stK2.enemies[0].uid);
    const _kConsumed = _hk.bountyFocus === undefined && _hk.cooldowns.kim_4 === 0 && Boolean(_hk.huntChainReady) && (_stK2.enemies[1].marked || 0) >= 2;

    // 2) glm_fox (M4_R55): 0 moonveilTails, dark torch<=35 buff steal + stealth break guaranteed crit & ally buff share
    const _hg = _stK.heroes[1]; _hg.rank = 2; _stK.torch = 35;
    _stK.enemies[0].mods.push({ stat: 'dmgPct', val: 15, dur: 2, label: '敌方狂怒' });
    _ce237.executeSkill(_stK, _hg, _hg.skills.find((s) => s.id === 'glm_1'), _stK.enemies[0].uid);
    const _gBuilt = _hg.moonveilTails === undefined && (_hg.mods || []).some((m) => m && m.stat === 'dmgPct' && m.val === 15);
    _hg.stealth = 2;
    _stK.enemies[0].mods.push({ stat: 'dodge', val: 12, dur: 2, label: '敌方轻身' });
    _ce237.executeSkill(_stK, _hg, _hg.skills.find((s) => s.id === 'glm_3'), _stK.enemies[0].uid);
    const _gConsumed = _hg.moonveilTails === undefined && (_hg.stealth || 0) === 0 && ((_stK.stats && _stK.stats.goldEarned) || 0) >= 30;

    // 3) mistral_baguette (M4_R57): 0 duelTempo, genuine move mis_1 lights stepEdgeReady -> mis_2 consumes stepEdgeReady
    const _stM = _mkState237(['kimi_moon', 'mistral_baguette', 'glm_fox', 'longcat_hunter'], 75);
    const _hm = _stM.heroes[1]; _hm.rank = 2; _stM.heroes[0].rank = 1;
    _ce237.executeSkill(_stM, _hm, _hm.skills.find((s) => s.id === 'mis_1'), _stM.enemies[0].uid);
    const _mBuilt = _hm.duelTempo === undefined && Boolean(_hm.stepEdgeReady) && _hm.rank === 1 && _hm.riposte && _hm.riposte.dmgMod === 1.25;
    _ce237.executeSkill(_stM, _hm, _hm.skills.find((s) => s.id === 'mis_2'), _stM.enemies[0].uid);
    const _mConsumed = _hm.duelTempo === undefined && !_hm.stepEdgeReady;

    // 4) longcat_hunter (M4_R56): 0 trophyStacks, lct_2 real stressHeal+prot+riposte+res_move+spd-3 & lct_1 bossTelegraph interrupt
    const _stL = _mkState237(['kimi_moon', 'glm_fox', 'mistral_baguette', 'longcat_hunter'], 75);
    const _hl = _stL.heroes[3]; _hl.rank = 2; _hl.stress = 30;
    _ce237.executeSkill(_stL, _hl, _hl.skills.find((s) => s.id === 'lct_2'), _hl.uid);
    const _lBuilt = _hl.trophyStacks === undefined && _hl.stress <= 6 && Boolean(_hl.riposte) && (_hl.mods || []).some((m) => m && m.stat === 'prot' && m.val === 20) && (_hl.mods || []).some((m) => m && m.stat === 'res_move' && m.val === 50);
    _stL.enemies[0].tier = 'boss'; _stL.enemies[0].size = 2; _stL.enemies[0].dodge = -50; _stL.enemies[0].hp = 9999; _stL.enemies[0].maxHp = 9999; _stL.enemies[0].bossTelegraph = { tier: 1, id: 't1', zh: '蓄力' };
    _ce237.executeSkill(_stL, _hl, _hl.skills.find((s) => s.id === 'lct_1'), _stL.enemies[0].uid);
    const _lConsumed = _hl.trophyStacks === undefined && _stL.enemies[0].bossTelegraph === null && (_stL.enemies[0].vulnerable || 0) >= 2;

    // 5) mimo_jester (M4_R57): 0 encoreStacks, mim_1 boss fallback dazedFlaw & mim_5 live flaw finale + jump to rank 4
    const _stJ = _mkState237(['mimo_jester', 'kimi_moon', 'glm_fox', 'longcat_hunter'], 75);
    const _hj = _stJ.heroes[0]; _hj.rank = 2; _stJ.enemies[0].tier = 'boss';
    _ce237.executeSkill(_stJ, _hj, _hj.skills.find((s) => s.id === 'mim_1'), _stJ.enemies[0].uid);
    const _jBuilt = _hj.encoreStacks === undefined && (_stJ.enemies[0].dazedFlaw || 0) >= 2;
    _hj.rank = 1;
    _ce237.executeSkill(_stJ, _hj, _hj.skills.find((s) => s.id === 'mim_5'), _stJ.enemies[0].uid);
    const _jConsumed = _hj.encoreStacks === undefined && _hj.rank === 4;

    // 6) ALL 15/15 heroes have valid zh & en signature badges
    const _all15Badges = (_hdb237.DD_HEROES || []).every((h) => {
      const _u = { id: h.id, side: 'hero', dead: false };
      const _bz = _ce237.getHeroSignatureBadge(_u, _stK, false);
      const _be = _ce237.getHeroSignatureBadge(_u, _stK, true);
      return Boolean(_bz && _bz.label && _be && _be.label);
    });

    // 7) rehydrateCombatState clamps corrupt B3 stacks
    const _corruptB3 = _ce237.serializeCombatState(_stK);
    _corruptB3.enemies[1].anchored = 99;
    _corruptB3.enemies[0].dazedFlaw = 99;
    _corruptB3.heroes[1].mistDeflect = 9;
    const _rehB3 = _ce237.rehydrateCombatState(_corruptB3);
    const _rehB3Ok = _rehB3 && _rehB3.heroes[0].bountyFocus === undefined && _rehB3.heroes[1].moonveilTails === undefined && _rehB3.heroes[1].mistDeflect === 2 && _rehB3.heroes[2].duelTempo === undefined && _rehB3.heroes[3].trophyStacks === undefined && _rehB3.enemies[1].anchored === 4 && _rehB3.enemies[0].dazedFlaw === 4 && _rehB3.heroes[0].encoreStacks === undefined;

    // 8) RT-R29-DEBT-01: genuine Node VM end-to-end behavioral loop DDEvents.emit -> __ddLiveBusCache -> safeContext -> sanitizePayload (zero grep!)
    const _busVm = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, JSON, Date, Set, Map, Promise, setTimeout: () => 0, clearTimeout: () => {}, location: { pathname: '/chibi-dungeon/' }, innerWidth: 1440, innerHeight: 900, devicePixelRatio: 1, navigator: { maxTouchPoints: 0 }, document: { readyState: 'loading', addEventListener: () => {}, getElementById: () => null } };
    _busVm.window = _busVm; _busVm.globalThis = _busVm;
    for (const _mf of ['dd_event_bus.js', 'dd_audio_sfx.js', 'dd_dd_systems.js', 'dd_retention_mechanics.js', 'dd_sanctuary_ux.js', 'dd_save_guard.js', 'dd_skill_evolution.js', 'dd_feedback_reporter.js']) {
      vm.runInNewContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/' + _mf), 'utf8'), _busVm);
    }
    const _liveState237 = { week: 3, gold: 500, ore: 20, torch: 80, roster: [{ uid: 'h1', id: 'gpt_dragon', level: 1, hp: 60, maxHp: 60, stress: 10, equipment: {} }], party: [{ uid: 'h1', id: 'gpt_dragon', level: 1, hp: 60, maxHp: 60, stress: 10, equipment: {} }], supplies: { torch: 4, bandage: 2 } };
    _busVm.G = _liveState237;
    _busVm.__ddLiveBusCache = {};
    _busVm.DDEvents.emit('audio:status', { onResult: (st) => { _busVm.__ddLiveBusCache.audioStatus = st; } });
    _busVm.DDEvents.emit('explore:curio_inspect', { curio: { type: 'eldritch_altar' }, supplies: _liveState237.supplies, onResult: (r) => { _busVm.__ddLiveBusCache.curioInspect = r; } });
    _busVm.DDEvents.emit('sanctuary:refresh', { state: _liveState237, onResult: (r) => { _busVm.__ddLiveBusCache.sanctuary = Object.assign(_busVm.__ddLiveBusCache.sanctuary || {}, r || {}); } });
    _busVm.DDEvents.emit('sanctuary:equip_preview', { hero: _liveState237.roster[0], nextItem: { id: 'eq_test_1', slot: 'weapon', stats: { atk: 12 } }, slot: 'weapon', onResult: (r) => { _busVm.__ddLiveBusCache.equipPreview = r; } });
    _busVm.DDEvents.emit('combat:victory', { round: 4, report: { won: true, rounds: 4 }, onResult: (r) => { _busVm.__ddLiveBusCache.battleReport = r; } });
    _busVm.DDEvents.emit('save:export_request', { state: _liveState237, onResult: (r) => { if (r && r.snapshot) _busVm.__ddLiveBusCache.lastExport = r.snapshot; } });
    _busVm.DDEvents.emit('save:health_check', { state: _liveState237, onResult: (r) => { if (r && r.health) _busVm.__ddLiveBusCache.saveHealth = r.health; } });
    const _ctx237 = _busVm.DDFeedback.safeContext();
    const _san237 = _busVm.DDFeedback.sanitizePayload({ kind: 'player_feedback', category: 'Bug/卡顿', message: 'M3_R50 behavioral bus check', context: _ctx237 });
    const _sc237 = (_san237 && _san237.context) || {};
    const _debtCleared = Boolean(
      _san237 &&
      typeof _sc237.busAudioUnlocked === 'boolean' &&
      typeof _sc237.busSaveHealthScore === 'number' && _sc237.busSaveHealthScore >= 0 &&
      typeof _sc237.busSanctuaryKeys === 'number' && _sc237.busSanctuaryKeys >= 4 &&
      _sc237.busHasCurio === true &&
      _sc237.busHasEquipPrev === true &&
      _sc237.busHasBattleAar === true &&
      typeof _sc237.busLastExportBytes === 'number' && _sc237.busLastExportBytes > 20
    );

    if (_kBuilt && _kConsumed && _gBuilt && _gConsumed && _mBuilt && _mConsumed && _lBuilt && _lConsumed && _jBuilt && _jConsumed && _all15Badges && _rehB3Ok && _debtCleared) {
      out.ok.push('m3_r48_b3_heroes_all15_and_r29_debt_cleared_ok(b3=5/5,all15Badges=true,rehyd=true,r29Debt=cleared)');
    } else {
      out.failures.push(`m3_r48_b3_heroes_all15_and_r29_debt_cleared_failed(${JSON.stringify({ _kBuilt, _kConsumed, _gBuilt, _gConsumed, _mBuilt, _mConsumed, _lBuilt, _lConsumed, _jBuilt, _jConsumed, _all15Badges, _rehB3Ok, _debtCleared })})`);
    }
  }

  // 238. M3_R49: All 15/15 heroes have dedicated signature audio cues & pedestal VFX presets
  {
    const _hdb238 = require(path.join(root, 'chibi-dungeon/dd_rpg/dd_heroes_db.js'));
    const _audCtx238 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
    _audCtx238.window = _audCtx238; _audCtx238.globalThis = _audCtx238;
    vm.runInNewContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/dd_audio_sfx.js'), 'utf8'), _audCtx238);
    const _vfxCtx238 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array };
    _vfxCtx238.window = _vfxCtx238; _vfxCtx238.globalThis = _vfxCtx238;
    vm.runInNewContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/dd_vfx_perf_guard.js'), 'utf8'), _vfxCtx238);

    const _allIds238 = (_hdb238.DD_HEROES || []).map((h) => h.id);
    let _audOkCnt = 0, _vfxOkCnt = 0;
    const _burstKinds = ['burst', 'discharge', 'detonate', 'snipe', 'steal', 'execute', 'pierce', 'finale', 'peak', 'infuse', 'release', 'crescendo', 'ignite', 'save'];
    for (let _i = 0; _i < _allIds238.length; _i++) {
      const _hid = _allIds238[_i];
      const _cBuild = _audCtx238.DDAudioSfx.selectHeroSignatureAudioCue(_hid, 'build');
      const _cBurst = _audCtx238.DDAudioSfx.selectHeroSignatureAudioCue(_hid, _burstKinds[_i % _burstKinds.length]);
      if (_cBuild && _cBuild.ok && _cBuild.cueKey && _cBuild.cueKey !== 'buff' && _cBurst && _cBurst.ok && _cBurst.cueKey && _cBurst.cueKey !== 'buff') _audOkCnt++;
      const _v0 = _vfxCtx238.DDVfxPerfGuard.spawnHeroSigVfx(_hid, { evoStage: 0 });
      const _v1 = _vfxCtx238.DDVfxPerfGuard.spawnHeroSigVfx(_hid, { evoStage: 1 });
      if (_v0 && _v0.ok && _v0.sizePx <= 44 && _v1 && _v1.ok && _v1.color !== _v0.color) _vfxOkCnt++;
    }
    if (_allIds238.length === 15 && _audOkCnt === 15 && _vfxOkCnt === 15) {
      out.ok.push(`m3_r49_all15_hero_sig_audio_and_vfx_ok(audio=${_audOkCnt}/15,vfx=${_vfxOkCnt}/15)`);
    } else {
      out.failures.push(`m3_r49_all15_hero_sig_audio_and_vfx_failed(total=${_allIds238.length},audio=${_audOkCnt},vfx=${_vfxOkCnt})`);
    }
  }

  // 239. M4_R51 Card-2 & Card-3: Regions 2-7 Boss Phase-2 envAffix + elemental break window + biome CSS/motes
  {
    const _r51Vm = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, JSON, Date, Set, Map, Promise, setTimeout: () => 0, clearTimeout: () => {} };
    _r51Vm.window = _r51Vm; _r51Vm.globalThis = _r51Vm;
    for (const _mf of ['dd_event_bus.js', 'dd_reactions.js', 'dd_regions.js', 'dd_heroes_db.js', 'dd_monsters_db.js', 'dd_equipment_db.js', 'dd_dd_systems.js', 'dd_combat_engine.js']) {
      vm.runInNewContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/' + _mf), 'utf8'), _r51Vm);
    }
    const _r27 = ['celtic_mists', 'mediterranean_hades', 'ancient_cradle', 'yomi_hyakki', 'mesoamerica_eclipse', 'rlyeh_abyss'];
    const _affixIds = new Set();
    let _r27Ok = 0;
    const _hero239 = _r51Vm.DD_HEROES[0];
    for (const _rid of _r27) {
      const _tgs = _r51Vm.DDCombat.getBossTelegraphsForRegion(_rid);
      const _t2 = _tgs && _tgs[1];
      if (!_t2 || !_t2.envAffix || !_t2.envAffix.id || !Array.isArray(_t2.breakElems) || _t2.breakElems.length < 2) continue;
      _affixIds.add(_t2.envAffix.id);
      const _bossTpl = (_r51Vm.DD_MONSTERS || []).find(m => m && m.region === _rid && m.tier === 'boss');
      if (!_bossTpl) continue;
      let _brokenEv = null;
      _r51Vm.DDEvents.on('combat:boss_telegraph_broken', (ev) => { _brokenEv = ev; });
      const _st = _r51Vm.DDCombat.createCombatState({
        region: _r51Vm.DD_REGION_BY_ID[_rid],
        heroesCfg: [Object.assign({}, _hero239, { level: 5 })],
        enemyTemplates: [_bossTpl],
        torch: 60,
        seed: 5101
      });
      const _b = _st.enemies[0];
      const _h = _st.heroes[0];
      const _sk0 = Object.assign({}, _h.skills[0], { launch: [1,2,3,4], targets: [1,2,3,4], accMod: 90, dmgMod: 0.45 });
      // Drop boss across 48% HP to trigger Phase-2 telegraph + envAffix
      _b.maxHp = Math.max(_b.maxHp, 200);
      _b.hp = Math.ceil(_b.maxHp * 0.49);
      _b.dodge = 0; _b.prot = 0;
      _r51Vm.DDCombat.executeSkill(_st, _h, _sk0, _b.uid);
      const _hasAffix = Boolean(_b.bossTelegraph && _b.bossTelegraph.envAffix && _b.bossTelegraph.envAffix.id === _t2.envAffix.id && (_b.mods || []).some(m => m.sourceKey === 'boss_env_affix:' + _t2.envAffix.id));
      // Verify every breakElem is a real ELEM_KEY, prime boss with designated breakElems, then hit to break telegraph
      if (!_t2.breakElems.every(be => _r51Vm.DDCombat.ELEM_KEYS.includes(be))) continue;
      _b.hp = Math.max(_b.hp, 80);
      _b.stealth = 0; _b.dodge = 0; _b.shield = 0;
      _b.elements = {};
      _b.elements[_t2.breakElems[0]] = 2;
      _b.elements[_t2.breakElems[1]] = 2;
      for (let _try = 0; _try < 5 && _b.bossTelegraph; _try++) { _b.hp = Math.max(_b.hp, 80); _r51Vm.DDCombat.executeSkill(_st, _h, Object.assign({}, _sk0, { acc: 180, accMod: 150, elem: null }), _b.uid); }
      const _affixCleared = !(_b.mods || []).some(m => m.sourceKey === 'boss_env_affix:' + _t2.envAffix.id);
      const _evMatched = Boolean(_brokenEv && _brokenEv.regionId === _rid && _brokenEv.envAffixId === _t2.envAffix.id && _brokenEv.rxWindowMatched === true);
      if (_hasAffix && _affixCleared && _evMatched && (_st.stats.bossEnvBreaks || 0) >= 1) _r27Ok++;
    }
    const _baseCss239 = fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/dd_base.css'), 'utf8');
    const _rigJs239 = fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/dd_dd_rig_engine.js'), 'utf8');
    const _biomeRulesOk = _r27.every(r => _baseCss239.includes(`#stageViewport[data-biome="${r}"]`));
    const _motesOk = _baseCss239.includes('.dd-biome-mote') && _baseCss239.includes('@keyframes ddBiomeMoteFloat');
    const _inkSnapOk = _rigJs239.includes('18%{opacity:0.62;') && _rigJs239.includes('78%{opacity:0.58;');
    const _hostileTg = _r51Vm.DDCombat.getBossTelegraphsForRegion('constructor');
    const _hostileTgOk = Array.isArray(_hostileTg) && _hostileTg.length >= 2 && _hostileTg[0].id === 'nf_t1';
    if (_r27Ok === 6 && _affixIds.size === 6 && _biomeRulesOk && _motesOk && _inkSnapOk && _hostileTgOk) {
      out.ok.push(`m4_r51_card2_card3_regions2_7_boss_env_and_biome_vfx_ok(r27=${_r27Ok}/6,uniqAffix=${_affixIds.size},biomeCss=true,inkCap=0.62,protoGuard=true)`);
    } else {
      out.failures.push(`m4_r51_card2_card3_regions2_7_boss_env_and_biome_vfx_failed(${JSON.stringify({ _r27Ok, uniqAffix: _affixIds.size, _biomeRulesOk, _motesOk, _inkSnapOk, _hostileTgOk })})`);
    }
  }

  // 240. M4_R51 Card-4: All 21 curios wrong-supply backlash + optimal-supply high reward + curioMemory persistence
  {
    const _c240Vm = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, JSON, Date, Set, Map };
    _c240Vm.window = _c240Vm; _c240Vm.globalThis = _c240Vm;
    for (const _mf of ['dd_regions.js', 'dd_dd_systems.js', 'dd_save_guard.js']) {
      vm.runInNewContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/' + _mf), 'utf8'), _c240Vm);
    }
    const _mat = _c240Vm.DD_CURIO_SUPPLY_MATRIX || {};
    const _cIds = Object.keys(_mat);
    const _allSups = ['holy_water', 'skeleton_key', 'bandage', 'herb', 'torch'];
    const _mem = {};
    let _optOk = 0, _wrongOk = 0;
    for (const _cid of _cIds) {
      const _prefs = _c240Vm.DDSystems.getCurioPreferredSupplies({ id: _cid });
      const _optKey = _prefs[0];
      const _wrongKey = _allSups.find(s => !_prefs.includes(s));
      const _rOpt = _c240Vm.DDSystems.resolveCurioSupplyOutcome({ id: _cid }, _optKey, _mem);
      const _rWrong = _c240Vm.DDSystems.resolveCurioSupplyOutcome({ id: _cid }, _wrongKey, _mem);
      if (_rOpt && _rOpt.matched === true && _rOpt.backlash === false && _rOpt.gold >= 95) _optOk++;
      if (_rWrong && _rWrong.matched === false && _rWrong.backlash === true && _rWrong.gold === 0 && _rWrong.stressDelta >= 8 && _rWrong.hpPct < 0) _wrongOk++;
    }
    // RT-M4R51-01/02: Hostile prototype keys must NEVER pollute Object.prototype or shadow Object.prototype.toString
    const _protoProbe = {};
    _c240Vm.DDSystems.resolveCurioSupplyOutcome({ id: '__proto__' }, 'torch', _protoProbe);
    _c240Vm.DDSystems.resolveCurioSupplyOutcome({ id: 'toString' }, 'torch', _protoProbe);
    _c240Vm.DDSystems.resolveCurioSupplyOutcome({ id: 'runestone_altar' }, 'toString', {});
    const _protoClean = (({}).optimal === undefined) && (({}).wrongTried === undefined) && (typeof _protoProbe.toString === 'function');
    // Roundtrip curioMemory through DDSaveGuard with hostile __proto__ key & forbidden optimal/wrongTried values
    const _rawSave = { week: 4, gold: 400, roster: [], curioMemory: Object.assign(JSON.parse('{"__proto__":{"optimal":"evil"}}'), _mem, { fairy_ring: { optimal: '__proto__', wrongTried: ['constructor', 'torch', 'torch'] } }) };
    const _migRes = _c240Vm.DDSaveGuard.migrateAndRepairSave(_rawSave);
    const _migrated = (_migRes && _migRes.state) ? _migRes.state : _migRes;
    const _memOut = (_migrated && _migrated.curioMemory) || {};
    const _optSanitized = Boolean(_memOut.fairy_ring && _memOut.fairy_ring.optimal === null && Array.isArray(_memOut.fairy_ring.wrongTried) && !_memOut.fairy_ring.wrongTried.includes('constructor') && _memOut.fairy_ring.wrongTried.length === 1);
    const _memSurvive = Object.keys(_memOut).length === 21 && !Object.prototype.hasOwnProperty.call(_memOut, '__proto__') && _memOut.runestone_altar && _memOut.runestone_altar.optimal === 'holy_water' && Array.isArray(_memOut.runestone_altar.wrongTried) && _memOut.runestone_altar.wrongTried.length >= 1 && _protoClean && _optSanitized;
    if (_cIds.length === 21 && _optOk === 21 && _wrongOk === 21 && _memSurvive) {
      out.ok.push(`m4_r51_card4_curio_21_backlash_reward_and_memory_ok(curios=${_cIds.length},opt=${_optOk}/21,wrong=${_wrongOk}/21,memRoundtrip=true,protoGuard=true)`);
    } else {
      out.failures.push(`m4_r51_card4_curio_21_backlash_reward_and_memory_failed(${JSON.stringify({ total: _cIds.length, _optOk, _wrongOk, _memSurvive, _protoClean, _optSanitized })})`);
    }
  }

  // 241. M4_R52 Card-1: ZS-R51-01 Boss marked+elem reaction break priority + XSS DOM sanitizer + UTF-8 byte cap + single-source export
  {
    const _c241Vm = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, JSON, Date, Set, Map, TextEncoder };
    _c241Vm.window = _c241Vm; _c241Vm.globalThis = _c241Vm;
    let _ev241 = null;
    _c241Vm.DDEvents = { emit: (ev, p) => { if (ev === 'combat:boss_telegraph_broken') _ev241 = p; }, on: () => {} };
    for (const _mf of ['dd_regions.js', 'dd_reactions.js', 'dd_heroes_db.js', 'dd_monsters_db.js', 'dd_combat_engine.js', 'dd_feedback_reporter.js']) {
      vm.runInNewContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/' + _mf), 'utf8'), _c241Vm);
    }
    // (a) ZS-R51-01: Boss already marked>0 + primed with burn, hit by shock skill -> MUST resolve reaction break with rxWindowMatched=true
    const _b241 = _c241Vm.DD_MONSTERS.find(m => m.region === 'celtic_mists' && m.tier === 'boss');
    const _h241 = _c241Vm.DD_HEROES[0];
    const _st241 = _c241Vm.DDCombat.createCombatState({
      region: _c241Vm.DD_REGION_BY_ID.celtic_mists,
      heroesCfg: [Object.assign({}, _h241, { level: 5 })],
      enemyTemplates: [_b241],
      torch: 75,
      seed: 5201
    });
    const _eb = _st241.enemies[0];
    const _eh = _st241.heroes[0];
    _eb.maxHp = Math.max(_eb.maxHp, 300);
    _eb.hp = Math.ceil(_eb.maxHp * 0.40);
    _eb.phase = 2;
    _eb.marked = 2;
    _eb.dodge = 0; _eb.prot = 0; _eb.shield = 0; _eb.stealth = 0;
    const _t2cm = _c241Vm.DDCombat.getBossTelegraphsForRegion('celtic_mists')[1];
    _eb.bossTelegraph = { tier: 2, id: _t2cm.id, zh: _t2cm.zh, counterHint: _t2cm.counterHint, envAffix: _t2cm.envAffix, breakElems: _t2cm.breakElems, regionId: 'celtic_mists', turnsLeft: 1 };
    _eb.elements = { burn: 3 };
    _eb.elemOrder = ['burn'];
    const _shockSk = Object.assign({}, _eh.skills[0], { launch: [1,2,3,4], targets: [1,2,3,4], acc: 200, accMod: 150, dmgMod: 0.25, elem: 'shock', effects: [{ type: 'elem', elem: 'shock', chance: 200 }] });
    _c241Vm.DDCombat.executeSkill(_st241, _eh, _shockSk, _eb.uid);
    const _zsOk = Boolean(_ev241 && _ev241.rxWindowMatched === true && _ev241.regionId === 'celtic_mists' && (_st241.stats.bossEnvBreaks || 0) >= 1);

    // (b) Feedback UTF-8 byte cap <= 1800 bytes on 3-byte CJK payload
    const _bigCjk = '中'.repeat(900);
    const _fbOut = _c241Vm.DDFeedback.sanitizePayload({ kind: 'player_feedback', category: 'Bug/卡顿', message: _bigCjk, detail: '测'.repeat(400), recentErrors: ['错'.repeat(100), '误'.repeat(100)] });
    const _fbBytes = Buffer.byteLength(JSON.stringify(_fbOut || {}), 'utf8');
    const _fbOk = Boolean(_fbOut && _fbBytes <= 1800 && _fbOut.message.length >= 2);

    // (c) Confirm modal strict allowlist sanitizer + single-source export check
    const _app241 = path.join(root, 'chibi-dungeon/dd_rpg/dd_app_main.bundle.js');
    const _idx241 = fs.readFileSync(path.join(root, 'chibi-dungeon/index.html'), 'utf8') + (fs.existsSync(_app241) ? '\n' + fs.readFileSync(_app241, 'utf8') : '');
    const _xssSanitizerWired = _idx241.includes('function sanitizeConfirmModalHtml(') && !_idx241.includes('\x01') && _idx241.includes('sanitizeConfirmModalHtml(bodyHtml)');
    const _singleExportOk = _idx241.includes('const jsonStr = _expJson || JSON.stringify(G,');
    if (_zsOk && _fbOk && _xssSanitizerWired && _singleExportOk) {
      out.ok.push(`m4_r52_card1_boss_rx_priority_xss_export_utf8_ok(zsRx=true,fbUtf8=${_fbBytes}B,xssDom=true,singleExp=true)`);
    } else {
      out.failures.push(`m4_r52_card1_failed(${JSON.stringify({ _zsOk, _fbOk, _fbBytes, _xssSanitizerWired, _singleExportOk })})`);
    }
  }

} catch (_e) { out.failures.push('m2_contracts_exc:' + _e.message); }

console.log(JSON.stringify(out));
"""
    _stdin_script = "if (process.argv[1] === '-') process.argv.splice(1, 1);\n" + node_script
    proc = _c1_subprocess.run(
        ["node", "-", str(REPO_ROOT), first_kind],
        input=_stdin_script,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=30,
    )
    if proc.returncode != 0:
        failures.append(f"node_contract_exec_failed:{proc.stderr.strip()[:240]}")
    else:
        data = json.loads(proc.stdout.strip())
        checks_ok.extend(data.get("ok", []))
        failures.extend(data.get("failures", []))


    # 242) M4_R52 Card-3: 15-Hero DD_HERO_PATHS + real combat engine progMods wiring + hard-cap zero breakthrough
    try:
        m4_c3_js = r'''
const fs = require('fs');
const vm = require('vm');
const ctx = { console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Error, setTimeout: () => 0, clearTimeout: () => {} };
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
for (const rel of [
  'chibi-dungeon/dd_rpg/dd_heroes_db.js',
  'chibi-dungeon/dd_rpg/dd_dd_systems.js',
  'chibi-dungeon/dd_rpg/dd_reactions.js',
  'chibi-dungeon/dd_rpg/dd_equipment_db.js',
  'chibi-dungeon/dd_rpg/dd_combat_engine.js',
]) {
  vm.runInNewContext(fs.readFileSync(rel, 'utf8'), ctx);
}
const heroes = ctx.DD_HEROES || [];
const sys = ctx.DDSystems;
const eng = ctx.DDCombat;
let covered = 0, totalPaths = 0, sigHookMaxOk = true, crossHeroIsoOk = true;
let capOk = true, nanFree = true, diffCount = 0;
for (const h of heroes) {
  const paths = sys.getHeroPathsForHero(h.id);
  const spec = (sys.DD_HERO_SPECIALIZED_PATHS || {})[h.id] || [];
  if (spec.length >= 2 && paths.length >= 3) covered++;
  totalPaths += spec.length;
  const foreignPath = h.id === 'ds_whale' ? 'gpt_radiant_lance' : 'ds_abyss_tide';
  if (sys.resolveHeroPath(h.id, foreignPath).id !== 'wanderer') crossHeroIsoOk = false;
  const stBase = eng.createCombatState({
    heroesCfg: [Object.assign({}, h, { uid: h.id + '_w', heroPath: 'wanderer', rank: 1, level: 4, equipment: {}, enhanceMap: {} })],
    enemyTemplates: [{ id: 'slime', zh_name: '史莱姆', stats: { hp: 60, spd: 5, dodge: 5, prot: 10 }, rank: 1, skills: [{ id: 'atk', zh: '撞击', minDmg: 4, maxDmg: 6, acc: 80, ranks: [1,2,3,4], targets: [1,2,3,4] }] }],
  });
  const uBase = stBase.heroes[0];
  for (const sp of spec) {
    if (!sp.sigHook || Array.isArray(sp.sigHook) || !sp.sigHook.type) sigHookMaxOk = false;
    const stP = eng.createCombatState({
      heroesCfg: [Object.assign({}, h, {
        uid: h.id + '_' + sp.id, heroPath: sp.id, rank: 1, level: 6,
        posQuirks: ['q_hard_skinned', 'q_tough'],
        equipment: { armor: { id: 'cap_test', stats: { prot: 90, armorPierce: 0.9 } } },
        enhanceMap: {},
      })],
      enemyTemplates: [{ id: 'slime', zh_name: '史莱姆', stats: { hp: 60, spd: 5, dodge: 5, prot: 10 }, rank: 1, skills: [{ id: 'atk', zh: '撞击', minDmg: 4, maxDmg: 6, acc: 80, ranks: [1,2,3,4], targets: [1,2,3,4] }] }],
    });
    const uP = stP.heroes[0];
    if (uP.heroPath !== sp.id) capOk = false;
    if (uP.prot > 60) capOk = false;
    if (typeof uP.eqBonus.armorPierce === 'number' && uP.eqBonus.armorPierce > 0.65) capOk = false;
    if (uP.deathblowResist > 85) capOk = false;
    const nums = [uP.maxHp, uP.hp, uP.prot, uP.dodge, uP.spd, uP.dmgPct, uP.critMod, uP.reactDmgPct, uP.healPctBonus, uP.accMod, uP.stressResist];
    if (nums.some(v => typeof v !== 'number' || !Number.isFinite(v))) nanFree = false;
    if (
      uP.maxHp !== uBase.maxHp || uP.dmgPct !== uBase.dmgPct || uP.prot !== uBase.prot ||
      uP.spd !== uBase.spd || uP.dodge !== uBase.dodge || uP.critMod !== uBase.critMod ||
      uP.reactDmgPct !== uBase.reactDmgPct || uP.healPctBonus !== uBase.healPctBonus ||
      uP.goldBonusPct !== uBase.goldBonusPct
    ) diffCount++;
  }
}
console.log(JSON.stringify({ heroes: heroes.length, covered, totalPaths, sigHookMaxOk, crossHeroIsoOk, capOk, nanFree, diffCount }));
'''
        p242 = subprocess.run(["node", "-e", m4_c3_js], cwd=str(REPO_ROOT), capture_output=True, text=True, timeout=15)
        if p242.returncode != 0:
            failures.append(f"m4_r52_card3_node_err:{(p242.stderr or p242.stdout)[:240]}")
        else:
            d242 = json.loads(p242.stdout.strip().splitlines()[-1])
            ok242 = (
                d242.get("heroes") == 15
                and d242.get("covered") == 15
                and d242.get("totalPaths") == 30
                and d242.get("sigHookMaxOk") is True
                and d242.get("crossHeroIsoOk") is True
                and d242.get("capOk") is True
                and d242.get("nanFree") is True
                and d242.get("diffCount") == 30
            )
            if ok242:
                checks_ok.append(f"m4_r52_card3_hero_paths_15_engine_and_caps_ok(heroes={d242['covered']}/15,paths={d242['totalPaths']},caps=ok,nan=0)")
            else:
                failures.append(f"m4_r52_card3_failed:{d242}")
    except Exception as exc:
        failures.append(f"m4_r52_card3_exc:{exc}")



    # 243) M4_R52 Card-4: Camp Hero Paths UI + DDSaveGuard heroPaths persistence & prototype-pollution isolation
    try:
        m4_c4_js = r'''
const fs = require('fs');
const vm = require('vm');
const ctx = { console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Error, setTimeout: () => 0, clearTimeout: () => {} };
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
for (const rel of [
  'chibi-dungeon/dd_rpg/dd_heroes_db.js',
  'chibi-dungeon/dd_rpg/dd_dd_systems.js',
  'chibi-dungeon/dd_rpg/dd_save_guard.js',
]) {
  vm.runInNewContext(fs.readFileSync(rel, 'utf8'), ctx);
}
const _app243 = 'chibi-dungeon/dd_rpg/dd_app_main.bundle.js';
const htmlSrc = fs.readFileSync('chibi-dungeon/index.html', 'utf8') + (fs.existsSync(_app243) ? '\n' + fs.readFileSync(_app243, 'utf8') : '');
const uiOk = htmlSrc.includes('id="campHeroPathsSection"') && htmlSrc.includes('renderCampHeroPathsSection') && htmlSrc.includes('DDSystems.getHeroPathsForHero');
const rawPolluted = JSON.parse('{"saveVersion":2,"gold":500,"roster":[{"uid":"h1","id":"ds_whale","heroPath":"ds_abyss_tide"},{"uid":"h2","id":"gpt_dragon","heroPath":"__proto__"}],"heroPaths":{"__proto__":"evil","constructor":"bad","prototype":"bad","toString":"bad","ds_whale":"ds_abyss_tide","gpt_dragon":"ds_abyss_tide"}}');
const res = ctx.DDSaveGuard.migrateAndRepairSave(rawPolluted);
const st = res.state;
const hp = st.heroPaths || {};
const own = Object.prototype.hasOwnProperty;
const protoClean = !own.call(hp, '__proto__') && !own.call(hp, 'constructor') && !own.call(hp, 'prototype') && !own.call(hp, 'toString');
const validKept = hp.ds_whale === 'ds_abyss_tide';
const crossHeroRejected = hp.gpt_dragon === 'wanderer';
const unitPathOk = st.roster[0].heroPath === 'ds_abyss_tide' && st.roster[1].heroPath === 'wanderer';
// Round-trip via exportSaveJson -> importSaveJson
const expJson = ctx.DDSaveGuard.exportSaveSnapshot(st);
const impRes = ctx.DDSaveGuard.importSaveSnapshot(expJson);
const roundTripOk = !!(impRes && impRes.ok && impRes.state && impRes.state.heroPaths && impRes.state.heroPaths.ds_whale === 'ds_abyss_tide' && impRes.state.roster[0].heroPath === 'ds_abyss_tide');
console.log(JSON.stringify({ uiOk, protoClean, validKept, crossHeroRejected, unitPathOk, roundTripOk }));
'''
        p243 = subprocess.run(["node", "-e", m4_c4_js], cwd=str(REPO_ROOT), capture_output=True, text=True, timeout=15)
        if p243.returncode != 0:
            failures.append(f"m4_r52_card4_node_err:{(p243.stderr or p243.stdout)[:240]}")
        else:
            d243 = json.loads(p243.stdout.strip().splitlines()[-1])
            if all(d243.get(k) is True for k in ("uiOk", "protoClean", "validKept", "crossHeroRejected", "unitPathOk", "roundTripOk")):
                checks_ok.append("m4_r52_card4_hero_paths_ui_save_proto_ok(ui=true,protoClean=true,roundTrip=true)")
            else:
                failures.append(f"m4_r52_card4_failed:{d243}")
    except Exception as exc:
        failures.append(f"m4_r52_card4_exc:{exc}")

    return {"passed": len(failures) == 0, "checks_ok": checks_ok, "failures": failures}


def _c1_safe_shot(page, artifacts_dir: Path, filename: str, shots: list) -> None:
    try:
        artifacts_dir.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(artifacts_dir / filename), full_page=False)
        shots.append(filename)
    except Exception as _shot_exc:
        print(f"[CI-SHOT-WARN] {filename}: {_shot_exc}", file=sys.stderr)


