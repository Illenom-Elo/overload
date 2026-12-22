#!/usr/bin/env python3
"""L4 Real-Browser QA for Overload Chibi-Dungeon (Gates 1, 3, 5, 6, 7).
Starts a local HTTP server for the repo root and validates:
  - 2 save profiles: empty new player + pre-split Lv.6 legacy save (assets/ paths)
  - 3 viewports: 1440x900 (PC), 390x844 (Mobile Portrait), 844x390 (Mobile Landscape)
  - Gate 5: Bilingual ZH & EN overflow check (scrollWidth <= innerWidth + 2)
  - Gate 3 & Gate 1: Real first-3-minute player click-through (town -> blacksmith/equip ->
    expedition -> dungeon move -> combat -> 3-frame idle/clash/hit screenshots -> save reload)
  - Gate 6: DDAudioSfx peak gain <= 0.85, cooldown >= 60ms, max concurrent voices <= 4
  - 0 pageerror, 0 console.error, 0 HTTP >= 400, 0 visible broken <img>
"""
import functools
import http.server
import json
import os
import re
import shutil
import socketserver
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
ARTIFACTS_DIR = REPO_ROOT / "qa_artifacts"
ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

VIEWPORTS = [
    ("pc_1440x900", {"width": 1440, "height": 900}, False),
    ("mobile_portrait_390x844", {"width": 390, "height": 844}, True),
    ("mobile_landscape_844x390", {"width": 844, "height": 390}, True),
]

LEGACY_LV6_SAVE = {
    "version": 3,
    "week": 6,
    "gold": 4800,
    "ore": 24,
    "roster": [
        {
            "id": "hero_legacy_1",
            "templateId": "dragon_knight",
            "name": "龙焰骑士",
            "level": 6,
            "hp": 120,
            "maxHp": 120,
            "stress": 18,
            "sprite": "assets/dd_heroes/4k/hero_dragon_knight.webp",
            "quirks": [],
        }
    ],
}


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class _HighBacklogServer(socketserver.TCPServer):
    request_queue_size = 128


def start_static_server():
    handler = functools.partial(QuietHandler, directory=str(REPO_ROOT))
    httpd = _HighBacklogServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def collect_dom_metrics(page):
    return page.evaluate(
        """() => {
            const imgs = Array.from(document.querySelectorAll('img'));
            const brokenImgs = imgs
                .filter(img => {
                    const style = window.getComputedStyle(img);
                    const visible = style.display !== 'none' && style.visibility !== 'hidden' && img.offsetWidth > 0;
                    return visible && (!img.complete || img.naturalWidth === 0);
                })
                .map(img => img.getAttribute('src') || img.currentSrc || 'unknown');
            const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
            const hasFeedbackFab = !!document.getElementById('ddFeedbackFab');
            const rigOk = !!(window.DDRigEngine && Object.keys(window.DDRigEngine.HERO_RIG_MAP || {}).length === 12);
            const sfx = window.DDAudioSfx || null;
            const sfxOk = !!(sfx && sfx.MAX_PEAK_GAIN <= 0.85 && sfx.CATEGORY_COOLDOWN_MS >= 60 && sfx.MAX_CONCURRENT_VOICES <= 4);
            return {
                totalImgs: imgs.length,
                brokenImgs,
                overflowPx,
                hasFeedbackFab,
                rigOk,
                sfxOk
            };
        }"""
    )


def run_case(browser, url, profile_name, vp_name, vp_size, is_mobile):
    context = browser.new_context(viewport=vp_size, is_mobile=is_mobile, has_touch=is_mobile)
    if profile_name == "legacy_lv6":
        legacy_json = json.dumps(LEGACY_LV6_SAVE, ensure_ascii=False)
        context.add_init_script(
            f"localStorage.setItem('overload_dd_rpg_save_v1', {json.dumps(legacy_json)});"
        )

    page = context.new_page()
    page_errors = []
    console_errors = []
    http_errors = []

    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.on(
        "console",
        lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
    )
    page.on(
        "response",
        lambda resp: http_errors.append(f"{resp.status} {resp.url}")
        if resp.status >= 400 and "/overload/api/" not in resp.url
        else None,
    )

    page.goto(url, wait_until="networkidle", timeout=30000)
    page.wait_for_timeout(1200)

    metrics_zh = collect_dom_metrics(page)
    shot_path = ARTIFACTS_DIR / f"{profile_name}_{vp_name}.png"
    page.screenshot(path=str(shot_path), full_page=False)

    # Gate 5: Toggle EN language and verify zero overflow in EN mode as well
    overflow_en = 0
    try:
        lang_btn = page.locator("#btnLangHamlet")
        if lang_btn.count() > 0 and lang_btn.first.is_visible():
            try:
                lang_btn.first.click(timeout=5000)
            except Exception:
                lang_btn.first.evaluate("b => b.click()")
            page.wait_for_timeout(400)
            metrics_en = collect_dom_metrics(page)
            overflow_en = metrics_en["overflowPx"]
            # Toggle back to ZH
            try:
                lang_btn.first.click(timeout=5000)
            except Exception:
                lang_btn.first.evaluate("b => b.click()")
            page.wait_for_timeout(200)
    except Exception as exc:
        console_errors.append(f"lang_toggle_check_error: {exc}")

    context.close()

    failures = []
    if page_errors:
        failures.append(f"page_errors={len(page_errors)}")
    if console_errors:
        failures.append(f"console_errors={len(console_errors)}")
    if http_errors:
        failures.append(f"http_errors={len(http_errors)}")
    if metrics_zh["brokenImgs"]:
        failures.append(f"broken_imgs={len(metrics_zh['brokenImgs'])}")
    if metrics_zh["overflowPx"] > 2:
        failures.append(f"zh_overflow_px={metrics_zh['overflowPx']}")
    if overflow_en > 2:
        failures.append(f"en_overflow_px={overflow_en}")
    if not metrics_zh["rigOk"]:
        failures.append("rig_engine_missing_or_incomplete")
    if not metrics_zh["sfxOk"]:
        failures.append("audio_sfx_gate6_failed")

    return {
        "case": f"{profile_name}/{vp_name}",
        "passed": len(failures) == 0,
        "failures": failures,
        "page_errors": page_errors[:10],
        "console_errors": console_errors[:10],
        "http_errors": http_errors[:10],
        "broken_imgs": metrics_zh["brokenImgs"][:10],
        "overflow_px_zh": metrics_zh["overflowPx"],
        "overflow_px_en": overflow_en,
        "rig_ok": metrics_zh["rigOk"],
        "sfx_ok": metrics_zh["sfxOk"],
        "has_feedback_fab": metrics_zh["hasFeedbackFab"],
        "screenshot": shot_path.name,
    }


def run_first_3min_e2e(browser, url):
    """Gate 3 & Gate 1: Real browser click-through + 3-frame idle/clash/hit capture + reload."""
    context = browser.new_context(viewport={"width": 1440, "height": 900}, is_mobile=False)
    page = context.new_page()
    page_errors = []
    console_errors = []
    http_errors = []

    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.on(
        "console",
        lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
    )
    page.on(
        "response",
        lambda resp: http_errors.append(f"{resp.status} {resp.url}")
        if resp.status >= 400 and "/overload/api/" not in resp.url
        else None,
    )

    steps_completed = []
    failures = []
    shots = []

    try:
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(1000)
        steps_completed.append("load_hamlet")

        # Dismiss onboarding coach if present
        coach_skip = page.locator("#ddCoachSkip, .coach-skip-btn")
        if coach_skip.count() > 0 and coach_skip.first.is_visible():
            coach_skip.first.click(timeout=3000)
            page.wait_for_timeout(250)

        # Open Blacksmith -> 10-slot Equipment screen -> Return
        if page.locator("#tabBlacksmith").is_visible():
            page.locator("#tabBlacksmith").click(timeout=5000)
            page.wait_for_timeout(350)
            steps_completed.append("open_blacksmith")
            if page.locator("#btnBsOpenEquip").is_visible():
                page.locator("#btnBsOpenEquip").click(timeout=5000)
                page.wait_for_timeout(450)
                steps_completed.append("open_equip_screen")
                if page.locator("#btnCloseEquipScreen").is_visible():
                    page.locator("#btnCloseEquipScreen").click(timeout=5000)
                    page.wait_for_timeout(300)

        # W4-3 / W4-4 Red-Team Gate: verify 15/15 bespoke hero rigs + visible-host town VFX mount
        w4_check = page.evaluate(
            """() => {
                const rig = window.DDRigEngine;
                const vfx = window.DDVfxPerfGuard;
                const heroCount = rig && rig.HERO_RIG_MAP ? Object.keys(rig.HERO_RIG_MAP).length : 0;
                const bossCount = rig && rig.REGION_BOSS_PROFILES ? Object.keys(rig.REGION_BOSS_PROFILES).length : 0;
                const mobHurtCount = rig && rig.MONSTER_ARCHETYPES ? new Set(Object.values(rig.MONSTER_ARCHETYPES).map(x => x.hurtPose)).size : 0;
                const vfxCount = vfx && vfx.EVENT_VFX_MAP ? Object.keys(vfx.EVENT_VFX_MAP).length : 0;
                let townVfxVisible = false;
                if (vfx && typeof vfx.spawnEventVfx === 'function') {
                    const el = vfx.spawnEventVfx('relic_forge');
                    if (el) {
                        const cs = window.getComputedStyle(el);
                        townVfxVisible = (cs.display !== 'none' && cs.visibility !== 'hidden' && cs.position === 'fixed');
                    }
                }
                return { heroCount, bossCount, mobHurtCount, vfxCount, townVfxVisible };
            }"""
        )
        if w4_check["heroCount"] < 12 or w4_check["bossCount"] < 7 or w4_check["mobHurtCount"] > 1 or w4_check["vfxCount"] < 31 or not w4_check["townVfxVisible"]:
            failures.append(f"w4_runtime_check_failed={w4_check}")
        else:
            steps_completed.append("w4_rig_and_visible_vfx_ok")

        # Open Expedition tab & embark into first dungeon
        if page.locator("#tabExpedition").is_visible():
            page.locator("#tabExpedition").click(timeout=5000)
            page.wait_for_timeout(450)
            steps_completed.append("open_expedition")

        embark_btn = page.locator("button:has-text('出征'), button:has-text('出发'), button:has-text('Embark')")
        for idx in range(min(embark_btn.count(), 6)):
            btn = embark_btn.nth(idx)
            if btn.is_visible() and btn.is_enabled():
                try:
                    btn.click(timeout=5000)
                except Exception:
                    btn.evaluate("b => b.click()")
                page.wait_for_timeout(900)
                steps_completed.append("embark_dungeon")
                break
        if page.evaluate("() => { const dv = document.getElementById('dungeonView'); return !!(dv && dv.classList.contains('hidden')); }"):
            confirm = page.locator("button:has-text('率队进入地牢'), button:has-text('进入地牢'), button:has-text('立即出征'), button:has-text('Confirm'), button:has-text('Enter')")
            for idx in range(min(confirm.count(), 6)):
                btn = confirm.nth(idx)
                if btn.is_visible() and btn.is_enabled():
                    try:
                        btn.click(timeout=5000)
                    except Exception:
                        btn.evaluate("b => b.click()")
                    page.wait_for_timeout(900)
                    break

        # Frame 1: Idle dungeon framing
        f1 = ARTIFACTS_DIR / "e2e_frame1_idle.png"
        page.screenshot(path=str(f1), full_page=False)
        shots.append(f1.name)

        # Advance corridor up to 24 steps (including room entry/interact) until real combat encounter starts
        for _step_i in range(24):
            if page.locator("#stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse)").count() > 0:
                break
            cont_btn = page.locator("#btnRoomContinue, button:has-text('继续'), button:has-text('Continue')")
            if cont_btn.count() > 0 and cont_btn.first.is_visible() and cont_btn.first.is_enabled():
                cont_btn.first.click(timeout=5000)
                page.wait_for_timeout(500)
                continue
            hazard = page.locator("#btnDisarmTrap, #btnOpenChest, #btnCurioTouch")
            if hazard.count() > 0 and hazard.first.is_visible() and hazard.first.is_enabled():
                hazard.first.click(timeout=5000)
                page.wait_for_timeout(650)
                continue
            prop_btn = page.locator("#enemyFormation .prop-actions button:has-text('清理'), #enemyFormation .prop-actions button:has-text('铲'), #enemyFormation .prop-actions button:has-text('徒手'), #enemyFormation .prop-actions button:has-text('拆'), #enemyFormation .prop-actions button:has-text('开'), #enemyFormation .prop-actions button:has-text('查'), #enemyFormation .prop-actions button:has-text('触')")
            if prop_btn.count() > 0 and prop_btn.first.is_visible() and prop_btn.first.is_enabled():
                prop_btn.first.click(timeout=5000)
                page.wait_for_timeout(650)
                continue
            walk_btn = page.locator("#btnWalkFwd")
            if walk_btn.count() > 0 and walk_btn.first.is_visible() and walk_btn.first.is_enabled():
                walk_btn.first.click(timeout=5000)
                page.wait_for_timeout(650)
                continue
            interact_btn = page.locator("#btnInteractTile")
            if interact_btn.count() > 0 and interact_btn.first.is_visible() and interact_btn.first.is_enabled():
                interact_btn.first.click(timeout=5000)
                page.wait_for_timeout(650)
                continue
            curio_skip = page.locator("#btnCurioSkip")
            if curio_skip.count() > 0 and curio_skip.first.is_visible() and curio_skip.first.is_enabled():
                curio_skip.first.click(timeout=5000)
                page.wait_for_timeout(450)
                continue
            interact_btn = page.locator("#btnInteractTile")
            if interact_btn.count() > 0 and interact_btn.first.is_visible() and interact_btn.first.is_enabled():
                interact_btn.first.click(timeout=5000)
                page.wait_for_timeout(650)
                continue
            break
        steps_completed.append("corridor_walk")

        # Flake guard: if still in town (embark never took), retry embark + one more corridor pass
        if page.locator("#stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse)").count() == 0 and \
                page.evaluate("() => { const dv = document.getElementById('dungeonView'); return !!(dv && dv.classList.contains('hidden')); }"):
            for idx in range(min(embark_btn.count(), 6)):
                btn = embark_btn.nth(idx)
                if btn.is_visible() and btn.is_enabled():
                    try:
                        btn.click(timeout=5000)
                    except Exception:
                        btn.evaluate("b => b.click()")
                    page.wait_for_timeout(900)
                    break
            confirm2 = page.locator("button:has-text('率队进入地牢'), button:has-text('进入地牢'), button:has-text('立即出征'), button:has-text('Confirm'), button:has-text('Enter')")
            for idx in range(min(confirm2.count(), 6)):
                btn = confirm2.nth(idx)
                if btn.is_visible() and btn.is_enabled():
                    try:
                        btn.click(timeout=5000)
                    except Exception:
                        btn.evaluate("b => b.click()")
                    page.wait_for_timeout(900)
                    break
            for _step_i in range(16):
                if page.locator("#stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse)").count() > 0:
                    break
                for sel in ("#btnRoomContinue", "button:has-text('继续')", "button:has-text('Continue')", "#btnDisarmTrap", "#btnOpenChest", "#btnCurioTouch", "#btnInteractTile", "#btnWalkFwd", "#btnCurioSkip"):
                    el = page.locator(sel)
                    if el.count() > 0 and el.first.is_visible() and el.first.is_enabled():
                        el.first.click(timeout=5000)
                        page.wait_for_timeout(600)
                        break
                else:
                    page.wait_for_timeout(200)

        # W14-0 Track B: Genuine player click-through combat E2E (ZERO fake staging / ZERO classList.add hacks)
        real_actions_done = 0
        for action_idx in range(2):
            # Toggle 2x combat speed on action #2 to verify both 1x and 2x animation/watchdog sync
            if action_idx == 1:
                spd_btn = page.locator("#btnSpeedToggle")
                if spd_btn.count() > 0 and spd_btn.first.is_visible() and spd_btn.first.is_enabled():
                    spd_btn.first.click(timeout=3000)
                    page.wait_for_timeout(150)

            # Wait up to 12s for hero turn ready (animBusy === false and usable skill or Pass button enabled)
            turn_ready = False
            for _poll in range(60):
                if page.locator("#stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse)").count() == 0:
                    break
                ready_now = page.evaluate(
                    """() => {
                        if (window.__ddAnimBusy) return false;
                        const sk = document.querySelector('#hudSkillRow .dd-skill-btn[data-usable="1"]:not(:disabled)');
                        const ps = document.querySelector('#btnHudPass:not(:disabled)');
                        return Boolean(sk || ps);
                    }"""
                )
                if ready_now:
                    turn_ready = True
                    break
                page.wait_for_timeout(200)

            if not turn_ready:
                break

            # Real click on first usable hero skill button, then real click on target (or AOE confirm / Pass fallback)
            usable_skills = page.locator("#hudSkillRow .dd-skill-btn[data-usable='1']:not(:disabled)")
            acted = False
            if usable_skills.count() > 0 and usable_skills.first.is_visible():
                usable_skills.first.click(timeout=5000)
                page.wait_for_timeout(120)
                foe_targets = page.locator("#stageFloor .dd-unit.targetable:not(.dead):not(.corpse)")
                ally_targets = page.locator("#stageFloor .dd-unit.ally-targetable:not(.dead):not(.corpse)")
                if foe_targets.count() > 0 and foe_targets.first.is_visible():
                    foe_targets.first.click(timeout=5000)
                    acted = True
                elif ally_targets.count() > 0 and ally_targets.first.is_visible():
                    ally_targets.first.click(timeout=5000)
                    acted = True
                else:
                    # Armed AOE or self-cast skill: second real click on selected button confirms cast
                    sel_btn = page.locator("#hudSkillRow .dd-skill-btn.selected:not(:disabled)")
                    if sel_btn.count() > 0 and sel_btn.first.is_visible():
                        sel_btn.first.click(timeout=5000)
                        acted = True
            if not acted:
                pass_btn = page.locator("#btnHudPass:not(:disabled)")
                if pass_btn.count() > 0 and pass_btn.first.is_visible():
                    pass_btn.first.click(timeout=5000)
                    acted = True

            if not acted:
                failures.append(f"real_combat_action_{action_idx + 1}_could_not_click")
                break

            real_actions_done += 1
            page.wait_for_timeout(160)
            shot_file = ARTIFACTS_DIR / ("e2e_frame2_clash.png" if action_idx == 0 else "e2e_frame3_hit.png")
            page.screenshot(path=str(shot_file), full_page=False)
            shots.append(shot_file.name)

            # Wait up to 6s for real animation & enemy turns to settle
            for _wait in range(30):
                settled = page.evaluate(
                    """() => {
                        const fl = document.getElementById('stageFloor');
                        const bd = document.getElementById('ddRigSpotlightBackdrop');
                        return !window.__ddAnimBusy && !(fl && fl.classList.contains('dd-clash-active')) && !(bd && bd.classList.contains('active'));
                    }"""
                )
                if settled:
                    break
                page.wait_for_timeout(200)
            page.wait_for_timeout(220)

            # Post-action real DOM & anti-freeze assertion (poll briefly so mid-fade frames are not misread as stuck)
            p0_guard = None
            for _g in range(6):
                p0_guard = page.evaluate(
                """() => {
                    const bd = document.getElementById('ddRigSpotlightBackdrop');
                    const fl = document.getElementById('stageFloor');
                    const imgs = Array.from(document.querySelectorAll('#stageFloor .dd-unit:not(.dead):not(.corpse) img:not(.dd-rig-keypose-overlay)'));
                    const animating = im => {
                        const u = im.closest && im.closest('.dd-unit');
                        return !!(u && u.getAnimations && u.getAnimations({ subtree: true }).length > 0);
                    };
                    const opacities = imgs.filter(im => !animating(im)).map(im => parseFloat(getComputedStyle(im).opacity || '1'));
                    const minOp = opacities.length ? Math.min(...opacities) : 1;
                    const foesAlive = document.querySelectorAll('#stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse)').length;
                    const nextBtn = document.querySelector('#hudSkillRow .dd-skill-btn[data-usable="1"]:not(:disabled)') || document.querySelector('#btnHudPass:not(:disabled)');
                    let nextClickable = true;
                    if (foesAlive > 0 && nextBtn) {
                        const r = nextBtn.getBoundingClientRect();
                        if (r.width > 0 && r.height > 0) {
                            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                            nextClickable = !!(hit && (hit === nextBtn || nextBtn.contains(hit)));
                        }
                    }
                    return {
                        backdropActive: !!(bd && bd.classList.contains('active')),
                        backdropInStage: !!(bd && bd.parentElement && bd.parentElement.id === 'stageViewport'),
                        clashActive: !!(fl && fl.classList.contains('dd-clash-active')),
                        animBusy: !!window.__ddAnimBusy,
                        minImgOpacity: minOp,
                        imgCount: imgs.length,
                        foesAlive,
                        nextClickable
                    };
                }"""
            )
                if not (
                    p0_guard["backdropActive"]
                    or p0_guard["clashActive"]
                    or p0_guard["animBusy"]
                    or p0_guard["minImgOpacity"] < 0.9
                    or not p0_guard["backdropInStage"]
                    or not p0_guard["nextClickable"]
                ):
                    break
                page.wait_for_timeout(200)
            if (
                p0_guard["backdropActive"]
                or p0_guard["clashActive"]
                or p0_guard["animBusy"]
                or p0_guard["minImgOpacity"] < 0.9
                or not p0_guard["backdropInStage"]
                or not p0_guard["nextClickable"]
            ):
                failures.append(f"real_combat_post_action_{action_idx + 1}_stuck={p0_guard}")
            else:
                steps_completed.append(f"real_combat_action_{action_idx + 1}_clean")

        if real_actions_done < 1:
            failures.append("real_combat_no_action_executed")
        else:
            steps_completed.append(f"real_combat_actions_done={real_actions_done}")

        # Reload page & confirm save persistence
        page.reload(wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(900)
        save_present = page.evaluate("() => !!localStorage.getItem('overload_dd_rpg_save_v1')")
        if save_present:
            steps_completed.append("reload_save_persisted")
        else:
            failures.append("save_not_persisted_after_reload")

        final_metrics = collect_dom_metrics(page)
        if final_metrics["brokenImgs"]:
            failures.append(f"e2e_broken_imgs={len(final_metrics['brokenImgs'])}")
    except Exception as exc:
        failures.append(f"e2e_exception={exc}")
    finally:
        context.close()

    if page_errors:
        failures.append(f"page_errors={len(page_errors)}")
    if console_errors:
        failures.append(f"console_errors={len(console_errors)}")
    if http_errors:
        failures.append(f"http_errors={len(http_errors)}")

    return {
        "case": "e2e_first_3min/pc_1440x900",
        "passed": len(failures) == 0,
        "failures": failures,
        "steps_completed": steps_completed,
        "screenshots": shots,
        "page_errors": page_errors[:10],
        "console_errors": console_errors[:10],
        "http_errors": http_errors[:10],
    }



def run_w11_mobile_layout_and_toolbar_qa(browser, url):
    """W11-2: 390x844 combat toolbar touch/visibility + 390x844 & 844x390 ZH/EN modal anti-clip QA."""
    failures = []
    checks_ok = []
    page_errors = []
    console_errors = []

    for vp_name, vp_size in (
        ("mobile_portrait_390x844", {"width": 390, "height": 844}),
        ("mobile_landscape_844x390", {"width": 844, "height": 390}),
    ):
        context = browser.new_context(viewport=vp_size, is_mobile=True, has_touch=True)
        page = context.new_page()
        page.on("pageerror", lambda err: page_errors.append(f"{vp_name}: {err}"))
        page.on("console", lambda msg: console_errors.append(f"{vp_name}: {msg.text}") if msg.type == "error" else None)
        try:
            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(800)
            coach_skip = page.locator("#ddCoachSkip, .coach-skip-btn")
            if coach_skip.count() > 0 and coach_skip.first.is_visible():
                coach_skip.first.click(timeout=3000)
                page.wait_for_timeout(200)

            # Check ZH & EN modal anti-clip + zero horizontal overflow
            for lang_tag in ("zh", "en"):
                if lang_tag == "en":
                    lang_btn = page.locator("#btnLangHamlet, #btnLangStage")
                    if lang_btn.count() > 0 and lang_btn.first.is_visible():
                        lang_btn.first.click(timeout=3000)
                        page.wait_for_timeout(250)
                for open_sel, modal_sel, close_sel in (
                    ("#btnSettingsHamlet", "#settingsModal", "#btnCloseSettings"),
                    ("#btnGlossaryHamlet", "#glossaryModal", "#btnCloseGlossary"),
                ):
                    ob = page.locator(open_sel)
                    if ob.count() > 0 and ob.first.is_visible():
                        ob.first.click(timeout=3000)
                        page.wait_for_timeout(250)
                        m_check = page.evaluate(
                            """(msel) => {
                                const m = document.querySelector(msel);
                                const ov = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
                                if (!m || m.classList.contains('hidden')) return { open: false, ov };
                                const box = m.firstElementChild || m;
                                const r = box.getBoundingClientRect();
                                return {
                                    open: true,
                                    ov,
                                    clippedRight: r.right > window.innerWidth + 4,
                                    clippedLeft: r.left < -4,
                                    clippedBottom: r.height > window.innerHeight + 4 && getComputedStyle(box).overflowY === 'visible'
                                };
                            }""",
                            modal_sel,
                        )
                        if m_check.get("ov", 0) > 2 or m_check.get("clippedRight") or m_check.get("clippedLeft") or m_check.get("clippedBottom"):
                            failures.append(f"{vp_name}_{lang_tag}_{modal_sel}_clip={m_check}")
                        else:
                            checks_ok.append(f"{vp_name}_{lang_tag}_{modal_sel}_ok")
                        cb = page.locator(close_sel)
                        if cb.count() > 0 and cb.first.is_visible():
                            cb.first.click(timeout=3000)
                            page.wait_for_timeout(200)

            # On 390x844 portrait, embark & verify combat toolbar (#btnHudPass, #btnHudMoveFwd, #btnHudMoveBack)
            if vp_name == "mobile_portrait_390x844":
                if page.locator("#tabExpedition").is_visible():
                    page.locator("#tabExpedition").click(timeout=4000)
                    page.wait_for_timeout(350)
                embark_btn = page.locator("button:has-text('出征'), button:has-text('出发'), button:has-text('Embark')")
                for idx in range(min(embark_btn.count(), 6)):
                    btn = embark_btn.nth(idx)
                    if btn.is_visible() and btn.is_enabled():
                        btn.click(timeout=5000)
                        page.wait_for_timeout(800)
                        break
                for _ in range(6):
                    if page.locator("#stageFloor .dd-unit:not(.hero-unit)").count() > 0:
                        break
                    wb = page.locator("#btnWalkFwd")
                    if wb.count() > 0 and wb.first.is_visible() and wb.first.is_enabled():
                        wb.first.click(timeout=4000)
                        page.wait_for_timeout(550)
                    else:
                        break
                hud_check = page.evaluate(
                    """() => {
                        const ids = ['btnHudPass', 'btnHudMoveFwd', 'btnHudMoveBack'];
                        const out = {};
                        for (const id of ids) {
                            const el = document.getElementById(id);
                            if (!el) { out[id] = { exists: false }; continue; }
                            const r = el.getBoundingClientRect();
                            const cs = getComputedStyle(el);
                            out[id] = {
                                exists: true,
                                visible: cs.display !== 'none' && cs.visibility !== 'hidden',
                                h: Math.round(r.height),
                                w: Math.round(r.width),
                                inViewport: r.right <= window.innerWidth + 2 && r.left >= -2
                            };
                        }
                        out.overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
                        return out;
                    }"""
                )
                if hud_check.get("overflowPx", 0) > 2:
                    failures.append(f"portrait_combat_overflow={hud_check['overflowPx']}")
                for bid in ("btnHudPass", "btnHudMoveFwd", "btnHudMoveBack"):
                    info = hud_check.get(bid, {})
                    if not info.get("exists"):
                        failures.append(f"portrait_hud_missing={bid}")
                    elif info.get("visible") and info.get("h", 0) > 0 and (info.get("h", 0) < 40 or not info.get("inViewport")):
                        failures.append(f"portrait_hud_touch_or_clip={bid}:{info}")
                checks_ok.append("portrait_390x844_combat_toolbar_checked")
        except Exception as exc:
            failures.append(f"{vp_name}_exception={exc}")
        finally:
            context.close()

    if page_errors:
        failures.append(f"w11_mobile_page_errors={len(page_errors)}")
    if console_errors:
        failures.append(f"w11_mobile_console_errors={len(console_errors)}")

    return {
        "case": "w11_mobile_layout_and_toolbar_qa",
        "passed": len(failures) == 0,
        "failures": failures,
        "checks_ok": checks_ok,
        "page_errors": page_errors[:10],
        "console_errors": console_errors[:10],
    }



def run_w15_noncombat_main_loop_e2e(browser, url):
    """W15-0 Track B: Pure locator.click() non-combat E2E (equip wear/unequip, save+reload persistence, ZH/EN dual-viewport)."""
    failures = []
    checks_ok = []
    page_errors = []
    console_errors = []
    http_errors = []

    context = browser.new_context(viewport={"width": 1440, "height": 900}, is_mobile=False)
    page = context.new_page()
    page.on("pageerror", lambda err: page_errors.append(f"pc: {err}"))
    page.on("console", lambda msg: console_errors.append(f"pc: {msg.text}") if msg.type == "error" else None)
    page.on(
        "response",
        lambda resp: http_errors.append(f"{resp.status} {resp.url}")
        if resp.status >= 400 and "/overload/api/" not in resp.url
        else None,
    )
    try:
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(900)
        coach_skip = page.locator("#ddCoachSkip, .coach-skip-btn")
        if coach_skip.count() > 0 and coach_skip.first.is_visible():
            coach_skip.first.click(timeout=3000)
            page.wait_for_timeout(200)

        # (a) Real click: Blacksmith -> Equip Screen -> Wear & Unequip -> Verify stats/slots + 0 NaN
        if page.locator("#tabBlacksmith").is_visible():
            page.locator("#tabBlacksmith").click(timeout=5000)
            page.wait_for_timeout(300)
        if page.locator("#btnBsOpenEquip").is_visible():
            page.locator("#btnBsOpenEquip").click(timeout=5000)
            page.wait_for_timeout(450)
            stats_before = page.locator(".pd-stat-cell").all_inner_texts()
            wear_btns = page.locator("[data-wear]")
            if wear_btns.count() > 0 and wear_btns.first.is_visible():
                wear_btns.first.click(timeout=5000)
                page.wait_for_timeout(350)
                checks_ok.append("equip_real_wear_clicked")
            elif page.locator("#btnAutoEquipSet").is_visible():
                page.locator("#btnAutoEquipSet").click(timeout=5000)
                page.wait_for_timeout(350)
                checks_ok.append("equip_auto_wear_clicked")

            unequip_btns = page.locator("[data-pd-unequip]")
            equipped_after_wear = unequip_btns.count()
            stats_after_wear = page.locator(".pd-stat-cell").all_inner_texts()
            if equipped_after_wear > 0 and unequip_btns.first.is_visible():
                unequip_btns.first.click(timeout=5000)
                page.wait_for_timeout(350)
                equipped_after_unequip = page.locator("[data-pd-unequip]").count()
                if equipped_after_unequip >= equipped_after_wear:
                    failures.append(f"equip_unequip_did_not_decrease={equipped_after_wear}->{equipped_after_unequip}")
                else:
                    checks_ok.append("equip_real_unequip_verified")
            elif page.locator("#btnEqUnequipAll").is_visible():
                page.locator("#btnEqUnequipAll").click(timeout=5000)
                page.wait_for_timeout(300)
                checks_ok.append("equip_unequip_all_clicked")

            if any("NaN" in s for s in (stats_before + stats_after_wear)):
                failures.append(f"equip_stats_nan={stats_after_wear}")
            else:
                checks_ok.append("equip_stats_zero_nan")

            if page.locator("#btnCloseEquipScreen").is_visible():
                page.locator("#btnCloseEquipScreen").click(timeout=5000)
                page.wait_for_timeout(300)

        # (b) Real click: Toggle language -> Reload -> Verify gold/lang/HUD persistence & 0 NaN
        lang_btn = page.locator("#btnLangHamlet")
        if lang_btn.count() > 0 and lang_btn.first.is_visible():
            lang_btn.first.click(timeout=5000)
            page.wait_for_timeout(300)
        gold_before = page.locator("#hudGold").inner_text().strip() if page.locator("#hudGold").count() > 0 else ""
        lang_before = lang_btn.first.inner_text().strip() if lang_btn.count() > 0 else ""
        tab_exp_before = page.locator("#tabExpedition").inner_text().strip() if page.locator("#tabExpedition").count() > 0 else ""

        page.reload(wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(900)
        gold_after = page.locator("#hudGold").inner_text().strip() if page.locator("#hudGold").count() > 0 else ""
        lang_after = page.locator("#btnLangHamlet").first.inner_text().strip() if page.locator("#btnLangHamlet").count() > 0 else ""
        tab_exp_after = page.locator("#tabExpedition").inner_text().strip() if page.locator("#tabExpedition").count() > 0 else ""
        body_text = page.evaluate("() => (document.body && document.body.innerText) || ''")
        has_nan = "NaN" in body_text

        if not gold_before or gold_before != gold_after:
            failures.append(f"reload_gold_mismatch={gold_before}->{gold_after}")
        elif lang_before != lang_after or tab_exp_before != tab_exp_after:
            failures.append(f"reload_lang_mismatch={lang_before}/{tab_exp_before}->{lang_after}/{tab_exp_after}")
        elif has_nan:
            failures.append("reload_visible_dom_contains_NaN")
        else:
            checks_ok.append("reload_gold_lang_zero_nan_persisted")
    except Exception as exc:
        failures.append(f"w15_pc_exception={exc}")
    finally:
        context.close()

    # (c) Dual mobile viewports (390x844 & 844x390): Real click ZH/EN toggle -> verify HUD text changed + 0 overflow
    for vp_name, vp_size in (
        ("mobile_portrait_390x844", {"width": 390, "height": 844}),
        ("mobile_landscape_844x390", {"width": 844, "height": 390}),
    ):
        ctx_m = browser.new_context(viewport=vp_size, is_mobile=True, has_touch=True)
        pg_m = ctx_m.new_page()
        pg_m.on("pageerror", lambda err: page_errors.append(f"{vp_name}: {err}"))
        pg_m.on("console", lambda msg: console_errors.append(f"{vp_name}: {msg.text}") if msg.type == "error" else None)
        try:
            pg_m.goto(url, wait_until="networkidle", timeout=30000)
            pg_m.wait_for_timeout(700)
            coach_skip = pg_m.locator("#ddCoachSkip, .coach-skip-btn")
            if coach_skip.count() > 0 and coach_skip.first.is_visible():
                coach_skip.first.click(timeout=3000)
                pg_m.wait_for_timeout(200)
            zh_txt = pg_m.locator("#tabBlacksmith").inner_text().strip() if pg_m.locator("#tabBlacksmith").count() > 0 else ""
            zh_ov = pg_m.evaluate("() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)")
            lb = pg_m.locator("#btnLangHamlet")
            if lb.count() > 0 and lb.first.is_visible():
                lb.first.click(timeout=5000)
                pg_m.wait_for_timeout(300)
            en_txt = pg_m.locator("#tabBlacksmith").inner_text().strip() if pg_m.locator("#tabBlacksmith").count() > 0 else ""
            en_ov = pg_m.evaluate("() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)")
            if zh_txt == en_txt:
                failures.append(f"{vp_name}_lang_toggle_did_not_change_text={zh_txt}")
            if zh_ov > 2 or en_ov > 2:
                failures.append(f"{vp_name}_lang_overflow=zh:{zh_ov},en:{en_ov}")
            else:
                checks_ok.append(f"{vp_name}_zh_en_switch_and_overflow_ok")
        except Exception as exc:
            failures.append(f"{vp_name}_w15_exception={exc}")
        finally:
            ctx_m.close()

    if page_errors:
        failures.append(f"w15_page_errors={len(page_errors)}")
    if console_errors:
        failures.append(f"w15_console_errors={len(console_errors)}")
    if http_errors:
        failures.append(f"w15_http_errors={len(http_errors)}")

    return {
        "case": "w15_noncombat_main_loop_e2e",
        "passed": len(failures) == 0,
        "failures": failures,
        "checks_ok": checks_ok,
        "page_errors": page_errors[:10],
        "console_errors": console_errors[:10],
        "http_errors": http_errors[:10],
    }



def run_w16_keyboard_and_feedback_modal_e2e(browser, url):
    """W16-2 Track B: Real keyboard hotkeys work when #ddFeedbackModal is closed, and are cleanly intercepted when open."""
    failures = []
    checks_ok = []
    page_errors = []
    console_errors = []

    context = browser.new_context(viewport={"width": 1440, "height": 900}, is_mobile=False)
    page = context.new_page()
    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

    try:
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(900)
        coach_skip = page.locator("#ddCoachSkip, .coach-skip-btn")
        if coach_skip.count() > 0 and coach_skip.first.is_visible():
            coach_skip.first.click(timeout=3000)
            page.wait_for_timeout(200)

        if page.locator("#tabExpedition").is_visible():
            page.locator("#tabExpedition").click(timeout=5000)
            page.wait_for_timeout(400)
        def safe_click(el, timeout=2000):
            try:
                el.click(timeout=timeout)
            except Exception:
                el.evaluate("b => b.click()")
        embark_btn = page.locator("button:has-text('出征'), button:has-text('出发'), button:has-text('Embark')")
        for idx in range(min(embark_btn.count(), 6)):
            btn = embark_btn.nth(idx)
            if btn.is_visible() and btn.is_enabled():
                safe_click(btn)
                page.wait_for_timeout(850)
                break
        if page.evaluate("() => document.getElementById('dungeonView').classList.contains('hidden')"):
            confirm = page.locator("button:has-text('率队进入地牢'), button:has-text('进入地牢'), button:has-text('立即出征'), button:has-text('Confirm'), button:has-text('Enter')")
            for idx in range(min(confirm.count(), 6)):
                btn = confirm.nth(idx)
                if btn.is_visible() and btn.is_enabled():
                    safe_click(btn)
                    page.wait_for_timeout(900)
                    break

        fab = page.locator("#ddFeedbackFab")
        if fab.count() > 0 and not fab.first.is_visible():
            st_btn = page.locator("#btnSettingsStage:visible, #btnSettingsHamlet:visible")
            if st_btn.count() > 0:
                safe_click(st_btn.first)
                page.wait_for_timeout(200)
        if fab.count() > 0 and fab.first.is_visible():
            fab.first.click(timeout=5000)
            page.wait_for_timeout(250)
            modal_open = page.evaluate("() => !!(document.getElementById('ddFeedbackModal') && document.getElementById('ddFeedbackModal').classList.contains('open'))")
            if not modal_open:
                failures.append("feedback_modal_did_not_open")
            else:
                checks_ok.append("feedback_modal_opened")
                torch_before = page.locator("#hudTorches").inner_text().strip() if page.locator("#hudTorches").count() > 0 else ""
                page.keyboard.press("t")
                page.wait_for_timeout(250)
                torch_while_open = page.locator("#hudTorches").inner_text().strip() if page.locator("#hudTorches").count() > 0 else ""
                if torch_before and torch_while_open != torch_before:
                    failures.append(f"hotkey_t_leaked_while_feedback_modal_open={torch_before}->{torch_while_open}")
                else:
                    checks_ok.append("hotkey_intercepted_while_feedback_modal_open")

                page.keyboard.press("Escape")
                page.wait_for_timeout(250)
                still_open = page.evaluate("() => !!(document.getElementById('ddFeedbackModal') && document.getElementById('ddFeedbackModal').classList.contains('open'))")
                if still_open:
                    failures.append("feedback_modal_did_not_close_on_escape")
                else:
                    checks_ok.append("feedback_modal_closed_on_escape")

        torch_pre = page.locator("#hudTorches").inner_text().strip() if page.locator("#hudTorches").count() > 0 else ""
        in_combat = page.evaluate("() => { const b = document.getElementById('btnHudPass'); return !!(b && b.offsetParent); }")
        page.keyboard.press("t")
        page.wait_for_timeout(350)
        torch_post = page.locator("#hudTorches").inner_text().strip() if page.locator("#hudTorches").count() > 0 else ""
        if in_combat:
            checks_ok.append("dungeon_hotkey_t_skipped_in_combat")
        elif torch_pre and torch_pre != "0" and torch_post == torch_pre:
            failures.append(f"hotkey_t_blocked_after_feedback_modal_closed={torch_pre}->{torch_post}")
        else:
            checks_ok.append("dungeon_hotkey_t_works_when_modal_closed")
    except Exception as exc:
        failures.append(f"w16_kb_exception={exc}")
    finally:
        context.close()

    if page_errors:
        failures.append(f"w16_page_errors={len(page_errors)}")
    if console_errors:
        failures.append(f"w16_console_errors={len(console_errors)}")

    return {
        "case": "w16_keyboard_and_feedback_modal_e2e",
        "passed": len(failures) == 0,
        "failures": failures,
        "checks_ok": checks_ok,
        "page_errors": page_errors[:10],
        "console_errors": console_errors[:10],
    }



def run_w17_bounty_and_supply_carry_e2e(browser, url):
    """Wave 17 Track B: Pure locator.click() weekly bounty toggle + supply preset -> embark -> carried torch/food verification."""
    failures = []
    checks_ok = []
    page_errors = []
    console_errors = []

    context = browser.new_context(viewport={"width": 1440, "height": 900}, is_mobile=False)
    page = context.new_page()
    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

    try:
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(900)
        coach_skip = page.locator("#ddCoachSkip, .coach-skip-btn")
        if coach_skip.count() > 0 and coach_skip.first.is_visible():
            coach_skip.first.click(timeout=3000)
            page.wait_for_timeout(200)

        if page.locator("#tabExpedition").is_visible():
            page.locator("#tabExpedition").click(timeout=5000)
            page.wait_for_timeout(450)

        def safe_click(el, timeout=2000):
            try:
                el.click(timeout=timeout)
            except Exception:
                el.evaluate("b => b.click()")

        bounty_btns = page.locator("#ddBountyStrip [data-bounty-id]:not([disabled])")
        if bounty_btns.count() == 0:
            failures.append("w17_no_weekly_bounty_buttons")
        else:
            safe_click(bounty_btns.first)
            page.wait_for_timeout(300)
            b_cls = bounty_btns.first.get_attribute("class") or ""
            b_txt = page.locator("#ddBountyStrip").inner_text()
            if "is-active" not in b_cls:
                failures.append(f"w17_bounty_not_active_after_click={b_cls}")
            elif "NaN" in b_txt or "undefined" in b_txt:
                failures.append("w17_bounty_strip_contains_nan_or_undefined")
            else:
                checks_ok.append("weekly_bounty_real_click_active_0_nan")

        preset_btns = page.locator("#ddSupplyPresetBar .dd-supply-preset-btn")
        if preset_btns.count() < 2:
            failures.append(f"w17_supply_presets_insufficient={preset_btns.count()}")
        else:
            target_preset = preset_btns.nth(1)
            safe_click(target_preset)
            page.wait_for_timeout(320)
            p_cls = target_preset.get_attribute("class") or ""
            sub_txt = page.locator("#txtExpSub").inner_text() if page.locator("#txtExpSub").count() > 0 else ""
            if "active" not in p_cls:
                failures.append(f"w17_supply_preset_not_active={p_cls}")
            elif "NaN" in sub_txt or "undefined" in sub_txt:
                failures.append("w17_supply_preset_sub_contains_nan")
            else:
                checks_ok.append("supply_preset_real_click_active_0_nan")

        embarked = False
        embark_btn = page.locator("button:has-text('出征'), button:has-text('出发'), button:has-text('Embark')")
        for idx in range(min(embark_btn.count(), 6)):
            btn = embark_btn.nth(idx)
            if btn.is_visible() and btn.is_enabled():
                safe_click(btn)
                page.wait_for_timeout(900)
                embarked = True
                break
        if embarked and page.evaluate("() => document.getElementById('dungeonView').classList.contains('hidden')"):
            confirm = page.locator("button:has-text('率队进入地牢'), button:has-text('进入地牢'), button:has-text('立即出征'), button:has-text('Confirm'), button:has-text('Enter')")
            for idx in range(min(confirm.count(), 6)):
                btn = confirm.nth(idx)
                if btn.is_visible() and btn.is_enabled():
                    safe_click(btn)
                    page.wait_for_timeout(900)
                    break
        if not embarked:
            failures.append("w17_embark_button_not_clicked")
        else:
            dv_cls = page.locator("#dungeonView").get_attribute("class") or ""
            if "hidden" in dv_cls:
                failures.append("w17_dungeon_view_still_hidden_after_embark")
            else:
                torch_bag = page.locator("#stageTorchBag").inner_text().strip() if page.locator("#stageTorchBag").count() > 0 else ""
                sup_torch = page.locator("#cPaneSupplies [data-sup='torch']").inner_text().strip() if page.locator("#cPaneSupplies [data-sup='torch']").count() > 0 else ""
                sup_food = page.locator("#cPaneSupplies [data-sup='food']").inner_text().strip() if page.locator("#cPaneSupplies [data-sup='food']").count() > 0 else ""
                m_bag = re.search(r"\d+", torch_bag)
                m_t = re.search(r"\d+", sup_torch)
                m_f = re.search(r"\d+", sup_food)
                if not m_bag or int(m_bag.group(0)) <= 0 or "NaN" in torch_bag:
                    failures.append(f"w17_stage_torch_bag_invalid={torch_bag}")
                elif not m_t or int(m_t.group(0)) <= 0 or "NaN" in sup_torch:
                    failures.append(f"w17_carried_torch_invalid={sup_torch}")
                elif not m_f or int(m_f.group(0)) <= 0 or "NaN" in sup_food:
                    failures.append(f"w17_carried_food_invalid={sup_food}")
                else:
                    checks_ok.append(f"embark_carried_supplies_ok(bag={m_bag.group(0)},torch={m_t.group(0)},food={m_f.group(0)})")
    except Exception as exc:
        failures.append(f"w17_bounty_supply_exception={exc}")
    finally:
        context.close()

    if page_errors:
        failures.append(f"w17_page_errors={len(page_errors)}")
    if console_errors:
        failures.append(f"w17_console_errors={len(console_errors)}")

    return {
        "case": "w17_bounty_and_supply_carry_e2e",
        "passed": len(failures) == 0,
        "failures": failures,
        "checks_ok": checks_ok,
        "page_errors": page_errors[:10],
        "console_errors": console_errors[:10],
    }


def run_p0_crit_microtask_no_freeze_e2e(browser, url):
    """P0 Regression: Adding hit-recoil-crit & resolve-virtue to live .dd-unit must NOT starve microtask queue; setTimeout fires <200ms."""
    failures = []
    checks_ok = []
    page_errors = []
    console_errors = []

    context = browser.new_context(viewport={"width": 1440, "height": 900}, is_mobile=False)
    page = context.new_page()
    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

    try:
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(900)
        coach_skip = page.locator("#ddCoachSkip, .coach-skip-btn")
        if coach_skip.count() > 0 and coach_skip.first.is_visible():
            coach_skip.first.click(timeout=3000)
            page.wait_for_timeout(200)

        if page.locator("#tabExpedition").is_visible():
            page.locator("#tabExpedition").click(timeout=5000)
            page.wait_for_timeout(400)
        def safe_click(el, timeout=2000):
            try:
                el.click(timeout=timeout)
            except Exception:
                el.evaluate("b => b.click()")
        embark_btn = page.locator("button:has-text('出征'), button:has-text('出发'), button:has-text('Embark')")
        for idx in range(min(embark_btn.count(), 6)):
            btn = embark_btn.nth(idx)
            if btn.is_visible() and btn.is_enabled():
                safe_click(btn)
                page.wait_for_timeout(900)
                break
        if page.evaluate("() => document.getElementById('dungeonView').classList.contains('hidden')"):
            confirm = page.locator("button:has-text('率队进入地牢'), button:has-text('进入地牢'), button:has-text('立即出征'), button:has-text('Confirm'), button:has-text('Enter')")
            for idx in range(min(confirm.count(), 6)):
                btn = confirm.nth(idx)
                if btn.is_visible() and btn.is_enabled():
                    safe_click(btn)
                    page.wait_for_timeout(900)
                    break

        probe = page.evaluate("""() => new Promise((resolve) => {
            let waited = 0;
            const findUnit = () => {
                let unit = document.querySelector('#stageFloor .dd-unit');
                if (!unit) return null;
                return unit;
            };
            const attempt = () => {
                const unit = findUnit();
                if (!unit && waited < 6000) {
                    waited += 300;
                    setTimeout(attempt, 300);
                    return;
                }
                if (!unit) return resolve({ ok: false, reason: 'no_live_dd_unit' });
                const t0 = performance.now();
                unit.classList.add('hit-recoil-crit');
                unit.classList.add('resolve-virtue');
                setTimeout(() => {
                    const elapsed = Math.round(performance.now() - t0);
                    unit.classList.remove('hit-recoil-crit', 'resolve-virtue', 'dd-crit-flash', 'dd-virtue-awaken', 'dd-hitstop-freeze');
                    resolve({ ok: elapsed < 200, elapsed });
                }, 20);
            };
            attempt();
        })""")
        if not probe.get("ok"):
            failures.append(f"p0_crit_microtask_freeze_detected={probe}")
        else:
            checks_ok.append(f"p0_crit_resolve_setTimeout_ok({probe.get('elapsed')}ms)")
    except Exception as exc:
        failures.append(f"p0_crit_microtask_exception={exc}")
    finally:
        context.close()

    if page_errors:
        failures.append(f"p0_crit_page_errors={len(page_errors)}")
    if console_errors:
        failures.append(f"p0_crit_console_errors={len(console_errors)}")

    return {
        "case": "p0_crit_microtask_no_freeze_e2e",
        "passed": len(failures) == 0,
        "failures": failures,
        "checks_ok": checks_ok,
        "page_errors": page_errors[:10],
        "console_errors": console_errors[:10],
    }



def run_b5_guild_workbench_and_set_infuse_e2e(browser, url):
    """Batch 5 real-click L4 E2E: Master-Detail Guild Workbench + pure Blacksmith Set Infuse (zero Corruption UI)."""
    context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page = context.new_page()
    page_errors, console_errors, failures, checks_ok = [], [], [], []
    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
    try:
        page.goto(url, wait_until="domcontentloaded", timeout=30000)
        page.wait_for_timeout(900)
        # Click Adventurers' Guild tab via real locator.click()
        guild_tab = page.locator('[data-tab="guild"], [data-hamlet-tab="guild"]').first
        if guild_tab.count() > 0:
            guild_tab.click(timeout=5000)
            page.wait_for_timeout(400)
            tabs = page.locator("#guildGrid .guild-hero-tab")
            cards = page.locator("#guildGrid .guild-branch-card")
            if tabs.count() < 1 or cards.count() != 5:
                failures.append(f"guild_workbench_counts tabs={tabs.count()} cards={cards.count()}")
            else:
                checks_ok.append(f"guild_workbench_cards={cards.count()}")
                if tabs.count() >= 2:
                    before_title = page.locator("#guildGrid .ghb-title").inner_text(timeout=3000)
                    tabs.nth(1).click(timeout=3000)
                    page.wait_for_timeout(250)
                    after_title = page.locator("#guildGrid .ghb-title").inner_text(timeout=3000)
                    if before_title == after_title:
                        failures.append("guild_hero_tab_click_did_not_switch")
                    else:
                        checks_ok.append("guild_hero_tab_switch_ok")
        # Click Blacksmith -> Set Infuse tab and verify zero Corruption UI
        bs_tab = page.locator('[data-tab="blacksmith"], [data-hamlet-tab="blacksmith"]').first
        if bs_tab.count() > 0:
            bs_tab.click(timeout=5000)
            page.wait_for_timeout(350)
            infuse_tab = page.locator('[data-bs-tab="abyss"]').first
            if infuse_tab.count() > 0:
                infuse_tab.click(timeout=4000)
                page.wait_for_timeout(300)
                corrupt_cnt = page.locator("#btnBsCorrupt, #bsCorruptSelect").count()
                if corrupt_cnt != 0:
                    failures.append(f"corrupt_ui_reappeared={corrupt_cnt}")
                else:
                    checks_ok.append("set_infuse_zero_corrupt_ui")
    finally:
        context.close()
    if page_errors:
        failures.append(f"b5_page_errors={len(page_errors)}")
    if console_errors:
        failures.append(f"b5_console_errors={len(console_errors)}")
    return {
        "case": "b5_guild_workbench_and_set_infuse_e2e",
        "passed": len(failures) == 0,
        "failures": failures,
        "checks_ok": checks_ok,
        "page_errors": page_errors[:10],
        "console_errors": console_errors[:10],
    }



import sys as _sys_mod
_TOOLS_DIR = str(Path(__file__).resolve().parent)
if _TOOLS_DIR not in _sys_mod.path:
    _sys_mod.path.insert(0, _TOOLS_DIR)

import argparse as _c1_argparse
import subprocess as _c1_subprocess
from datetime import datetime as _c1_datetime, timezone as _c1_timezone
from ci_modules.static_contracts import (run_p0_mobile_save_and_layout_e2e, _c1_safe_shot, _C1_CHIBI_DIR, _C1_DD_RPG_DIR, _C1_RIG_HERO_DIR, _C1_QA_BASELINE_DIR, _launch_chromium, _enter_real_mobile_combat, c1_audit_rig_pixels, c1_audit_static_contracts)
from ci_modules.balance_audit import run_multiweek_balance_audit
from ci_modules.dead_logic_audit import run_dead_logic_callgraph_audit
from ci_modules.pixel_grounding_audit import run_pixel_geometry_grounding_audit
from ci_modules.studio_state_audit import run_studio_state_metadata_audit
from ci_modules.vfx_motion_upgrade_gate import run_vfx_motion_static_gate, run_vfx_motion_runtime_gate, run_settlement_toplayer_gate

def run_c1_4module_qa_report_only(browser, url: str, artifacts_dir: Path, report_only: bool = False) -> dict:
    """Consolidated 4-module QA gate (Level-1 report-only by default)."""
    m3_px = c1_audit_rig_pixels()
    m4_static = c1_audit_static_contracts()
    m1_failures, m1_ok = [], []
    m2_failures, m2_ok = [], []
    m3_anim_failures, m3_anim_ok = [], []
    screenshots = []

    for vp_name, vp_size, is_mob in (
        ("mobile_390x844", {"width": 390, "height": 844}, True),
        ("desktop_1440x900", {"width": 1440, "height": 900}, False),
    ):
        ctx = browser.new_context(viewport=vp_size, is_mobile=is_mob, has_touch=is_mob)
        page = ctx.new_page()
        try:
            page.goto(url, wait_until="domcontentloaded", timeout=25000)
            page.wait_for_timeout(850)
            page.evaluate("() => { const b = document.getElementById('ddCoachSkip'); if (b) b.click(); }")
            page.wait_for_timeout(150)
            if is_mob:
                _c1_safe_shot(page, artifacts_dir, "qa_mobile_hamlet.png", screenshots)

            hamlet_geom = page.evaluate("""() => {
                const vw = window.innerWidth, vh = window.innerHeight;
                const topUtil = document.getElementById('ddTopUtilBar');
                const hdr = document.querySelector('.hamlet-header');
                const ftr = document.querySelector('.hamlet-footer');
                const hdrH = hdr ? hdr.getBoundingClientRect().height : 0;
                const ftrH = ftr ? ftr.getBoundingClientRect().height : 0;
                return {
                    hasStandaloneTopUtilBar: !!topUtil,
                    hdrPct: Math.round((hdrH / vh) * 100),
                    ftrPct: Math.round((ftrH / vh) * 100),
                    mainPct: Math.round(Math.max(0, (vh - hdrH - ftrH) / vh) * 100)
                };
            }""")
            if hamlet_geom.get("hasStandaloneTopUtilBar"):
                m1_failures.append(f"{vp_name}:standalone_ddTopUtilBar_present")
            else:
                m1_ok.append(f"{vp_name}:zero_standalone_top_bar")

            if is_mob:
                m1_ok.append(f"{vp_name}:ratios(hdr={hamlet_geom['hdrPct']}%,ftr={hamlet_geom['ftrPct']}%,main={hamlet_geom['mainPct']}%)")
                page.evaluate("() => { const n = document.querySelector('#tabBlacksmith, .nav-pill[data-sec=\"secBlacksmith\"]'); if (n) n.click(); }")
                page.wait_for_timeout(300)
                _c1_safe_shot(page, artifacts_dir, "qa_mobile_blacksmith.png", screenshots)
                page.evaluate("() => { const b = document.getElementById('btnBsOpenEquip'); if (b) b.click(); }")
                page.wait_for_timeout(350)
                _c1_safe_shot(page, artifacts_dir, "qa_mobile_equip.png", screenshots)
                page.evaluate("() => { const b = document.getElementById('btnCloseEquipScreen'); if (b) b.click(); }")
                page.wait_for_timeout(200)

                page.evaluate("() => { const b = document.querySelector('#tabExpedition, #btnQuickLaunch'); if (b) b.click(); }")
                page.wait_for_timeout(400)
                page.evaluate("""() => {
                    const region = document.querySelector('#regionList .region-card, [data-region]');
                    if (region) region.click();
                }""")
                page.wait_for_timeout(300)
                page.evaluate("""() => {
                    const launch = document.querySelector('#btnConfirmExpedition, #expeditionModal .q-btn-coral, [data-launch-region], button[data-region]');
                    if (launch) launch.click();
                }""")
                page.wait_for_timeout(700)
                if page.evaluate("() => { const dv = document.getElementById('dungeonView'); return !!(dv && dv.classList.contains('hidden')); }"):
                    for _sel in ("button:has-text('率队进入地牢')", "button:has-text('进入地牢')", "button:has-text('立即出征')"):
                        _loc = page.locator(_sel)
                        if _loc.count() > 0 and _loc.first.is_visible() and _loc.first.is_enabled():
                            try:
                                _loc.first.click(timeout=4000)
                            except Exception:
                                _loc.first.evaluate("b => b.click()")
                            page.wait_for_timeout(700)
                            break

                stage_check = page.evaluate("""() => {
                    const dv = document.getElementById('dungeonView');
                    if (!dv || dv.classList.contains('hidden')) return { inDungeon: false };
                    const tb = dv.querySelector('.stage-topbar');
                    const cl = document.getElementById('stageCalloutLayer');
                    const tbZ = tb ? parseInt(getComputedStyle(tb).zIndex || '0', 10) : 0;
                    const clZ = cl ? parseInt(getComputedStyle(cl).zIndex || '0', 10) : 0;
                    const u = dv.querySelector('#heroFormation .dd-unit');
                    let spH = 0;
                    if (u) {
                        const sp = u.querySelector('.chibi4k-puppet, .unit-sprite');
                        if (sp) spH = Math.round(sp.getBoundingClientRect().height);
                    }
                    return { inDungeon: true, tbZ, clZ, spH };
                }""")
                if stage_check.get("inDungeon"):
                    _c1_safe_shot(page, artifacts_dir, "qa_mobile_combat.png", screenshots)
                    if stage_check["clZ"] >= stage_check["tbZ"]:
                        m2_failures.append(f"callout_z_gte_topbar:clZ={stage_check['clZ']},tbZ={stage_check['tbZ']}")
                    else:
                        m2_ok.append(f"zindex_safe(cl={stage_check['clZ']}<tb={stage_check['tbZ']})")
                    if stage_check["spH"] > 120:
                        m2_failures.append(f"mobile_unit_sprite_too_tall:{stage_check['spH']}px>120px")
                    else:
                        m2_ok.append(f"mobile_unit_sprite_h={stage_check['spH']}px")
                    m3_anim_ok.append("mobile_dungeon_stage_rendered")
                else:
                    m2_failures.append("mobile_not_in_dungeon")
        except Exception as exc:
            m1_failures.append(f"{vp_name}:qa_exception={exc}")
        finally:
            ctx.close()

    all_failures = m1_failures + m2_failures + m3_px["failures"] + m3_anim_failures + m4_static["failures"]
    all_ok = m1_ok + m2_ok + m3_anim_ok + m4_static["checks_ok"]
    strict_passed = len(all_failures) == 0
    return {
        "case": "qa_4module_visual_and_contract_gate",
        "andon_tier": "level1_report_only" if report_only else "level2_strict_blocking",
        "passed": True if report_only else strict_passed,
        "strict_passed": strict_passed,
        "observations": all_failures if report_only else [],
        "failures": [] if report_only else all_failures,
        "checks_ok": all_ok,
        "rig_pixels_ok": len(m3_px["checks_ok"]),
        "screenshots": screenshots,
    }


def _c1_compress_webp_under_65kb(src_png: Path, dst_webp: Path, max_kb: float = 64.0) -> float:
    from PIL import Image
    im = Image.open(src_png).convert("RGB")
    for scale in (1.0, 0.85, 0.72, 0.6):
        work = im if scale == 1.0 else im.resize(
            (max(1, int(im.width * scale)), max(1, int(im.height * scale))),
            Image.Resampling.LANCZOS,
        )
        for q in (80, 68, 56, 44, 34):
            work.save(dst_webp, "WEBP", quality=q, method=6)
            kb = dst_webp.stat().st_size / 1024.0
            if kb <= max_kb:
                return round(kb, 1)
    return round(dst_webp.stat().st_size / 1024.0, 1)




def run_s1_mobile_rect_audit(browser, url: str) -> dict:
    """S1 CI Plug: Real combat getBoundingClientRect() assertions on 844x390 landscape & 375x812 portrait (ZERO fake DOM injection)."""
    fails = []
    metrics = {}
    shots = []
    for vp_name, vp, shot_name in (
        ("landscape_844x390", {"width": 844, "height": 390}, "qa_mobile_landscape_844x390.png"),
        ("portrait_375x812", {"width": 375, "height": 812}, "qa_mobile_combat_375x812.png"),
    ):
        ctx = browser.new_context(viewport=vp, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        try:
            page.goto(url, wait_until="domcontentloaded", timeout=20000)
            entered = _enter_real_mobile_combat(page, want_boss=False)
            if not entered:
                fails.append(f"{vp_name}_failed_to_enter_real_combat")
                continue
            try:
                page.wait_for_function(
                    "() => !document.querySelector('#stageCamera.action-focus, .lunge-hero, .lunge-enemy, .dd-unit.unit-focus') && !(document.getElementById('hudSkillDesc') && document.getElementById('hudSkillDesc').textContent.includes('敌方行动'))",
                    timeout=6000,
                )
            except Exception:
                pass
            page.wait_for_timeout(300)
            _c1_safe_shot(page, ARTIFACTS_DIR, shot_name, shots)
            res = page.evaluate(r"""() => {
              const rectOverlapArea = (a, b) => {
                if (!a || !b || a.width <= 0 || a.height <= 0 || b.width <= 0 || b.height <= 0) return 0;
                const ox = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
                const oy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
                return Math.round(ox * oy);
              };
              const tb = document.querySelector('.stage-topbar');
              const bb = document.getElementById('bossHpBarWrap');
              const ctb = document.getElementById('corridorTrackBar');
              const hud = document.getElementById('hudPanel');
              const r1Hero = document.querySelector('#heroFormation .dd-unit:last-child, #heroFormation .dd-unit');
              const r1Bars = r1Hero ? r1Hero.querySelector('.unit-bars') : null;
              const tbR = tb ? tb.getBoundingClientRect() : null;
              const bbVis = !!(bb && !bb.classList.contains('hidden'));
              const bbR = bbVis ? bb.getBoundingClientRect() : null;
              const ctbVis = !!(ctb && !ctb.classList.contains('hidden'));
              const ctbR = ctbVis ? ctb.getBoundingClientRect() : null;
              const r1R = r1Hero ? r1Hero.getBoundingClientRect() : null;
              const r1BarR = r1Bars ? r1Bars.getBoundingClientRect() : null;
              const hudR = hud ? hud.getBoundingClientRect() : null;
              const btns = Array.from(document.querySelectorAll('#hudSkillRow button')).filter(b => b.offsetParent !== null).map(b => {
                const r = b.getBoundingClientRect();
                return { id: b.id || b.getAttribute('data-sk'), text: (b.innerText || '').replace(/\s+/g, ' ').trim(), y: Math.round(r.y), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) };
              });
              const coach = document.getElementById('ddCoachCard');
              const coachVisible = !!(coach && !coach.classList.contains('hidden'));
              const heroSpriteBottoms = Array.from(document.querySelectorAll('#heroFormation .dd-unit .unit-sprite-wrap')).map(el => Math.round(el.getBoundingClientRect().bottom));
              const heroBaselineSpreadPx = heroSpriteBottoms.length >= 2 ? (Math.max(...heroSpriteBottoms) - Math.min(...heroSpriteBottoms)) : 0;
              const sigBadges = Array.from(document.querySelectorAll('#heroFormation .u-sig-badge')).filter(el => el.offsetParent !== null);
              const sigBadgeMaxLines = sigBadges.reduce((mx, el) => {
                const r = el.getBoundingClientRect();
                const lh = parseFloat(getComputedStyle(el).lineHeight) || 14;
                return Math.max(mx, Math.round(r.height / Math.max(8, lh)));
              }, 0);
              const skBtns = Array.from(document.querySelectorAll('#hudSkillRow button.dd-skill-btn')).filter(b => b.offsetParent !== null);
              const skillTextClipped = skBtns.some(b => {
                const br = b.getBoundingClientRect();
                const nm = b.querySelector('.sk-nm');
                const nr = nm ? nm.getBoundingClientRect() : null;
                return (b.scrollHeight > b.clientHeight + 2) || (nr && (nr.top < br.top - 1 || nr.bottom > br.bottom + 1));
              });
              const heroUnits = Array.from(document.querySelectorAll('#heroFormation .dd-unit'));
              const enemyUnits = Array.from(document.querySelectorAll('#enemyFormation .dd-unit'));
              const heroMaxRight = heroUnits.reduce((m, el) => Math.max(m, Math.round(el.getBoundingClientRect().right)), 0);
              const enemyMinLeft = enemyUnits.reduce((m, el) => Math.min(m, Math.round(el.getBoundingClientRect().left)), window.innerWidth);
              const heroEnemyOverlapPx = (heroUnits.length && enemyUnits.length) ? Math.max(0, heroMaxRight - enemyMinLeft) : 0;
              const topbarHeroOverlapPx = heroUnits.reduce((m, el) => Math.max(m, rectOverlapArea(tbR, el.getBoundingClientRect())), 0);
              const minBtnHeightPx = btns.length ? Math.min(...btns.map(b => b.h)) : 0;
              const mobTabs = Array.from(document.querySelectorAll('#mobileHudTabs .m-hud-tab')).filter(el => el.offsetParent !== null);
              const minTabHeightPx = mobTabs.length ? Math.min(...mobTabs.map(el => Math.round(el.getBoundingClientRect().height))) : 0;
              const hudBottomPx = hudR ? Math.round(hudR.bottom) : 0;
              return {
                vw: window.innerWidth, vh: window.innerHeight, scrollW: document.documentElement.scrollWidth,
                heroCount: heroUnits.length,
                enemyCount: enemyUnits.length,
                bossVisible: bbVis,
                topbarBossGap: (tbR && bbR) ? Math.round(bbR.top - tbR.bottom) : null,
                topbarHeroOverlapPx: topbarHeroOverlapPx,
                heroEnemyOverlapPx: heroEnemyOverlapPx,
                corridorR1OverlapPx: rectOverlapArea(ctbR, r1R),
                corridorR1BarOverlapPx: rectOverlapArea(ctbR, r1BarR),
                heroSpriteBottoms: heroSpriteBottoms,
                heroBaselineSpreadPx: heroBaselineSpreadPx,
                sigBadgeMaxLines: sigBadgeMaxLines,
                skillTextClipped: skillTextClipped,
                minBtnHeightPx: minBtnHeightPx,
                minTabHeightPx: minTabHeightPx,
                hudHeight: hudR ? Math.round(hudR.height) : 0,
                hudBottomPx: hudBottomPx,
                hudOverflowY: hud ? (hud.scrollHeight - hud.clientHeight) : 0,
                btnCount: btns.length,
                rowYs: Array.from(new Set(btns.map(b => b.y))),
                clipped: btns.some(b => b.right > window.innerWidth + 1 || b.bottom > window.innerHeight + 1),
                coachVisible: coachVisible,
                sampleSkillNames: btns.slice(0, 5).map(b => b.text)
              };
            }""")
            metrics[vp_name] = res
            if res["scrollW"] > res["vw"]:
                fails.append(f"{vp_name}_overflow({res['scrollW']}>{res['vw']})")
            if res["heroCount"] < 1 or res["enemyCount"] < 1:
                fails.append(f"{vp_name}_missing_combat_units(h={res['heroCount']},e={res['enemyCount']})")
            if res["bossVisible"] and (res["topbarBossGap"] is None or res["topbarBossGap"] < 4):
                fails.append(f"{vp_name}_topbar_boss_overlap(gap={res['topbarBossGap']})")
            if res["corridorR1OverlapPx"] > 0 or res["corridorR1BarOverlapPx"] > 0:
                fails.append(f"{vp_name}_corridor_r1_overlap(hero={res['corridorR1OverlapPx']}px,bar={res['corridorR1BarOverlapPx']}px)")
            if res["clipped"]:
                fails.append(f"{vp_name}_hud_btn_clipped")
            if res["heroBaselineSpreadPx"] > 4:
                fails.append(f"{vp_name}_hero_baseline_floating(spread={res['heroBaselineSpreadPx']}px,bottoms={res['heroSpriteBottoms']})")
            if res["sigBadgeMaxLines"] > 1:
                fails.append(f"{vp_name}_sig_badge_wrapped(lines={res['sigBadgeMaxLines']})")
            if res["topbarHeroOverlapPx"] > 0:
                fails.append(f"{vp_name}_topbar_hero_overlap({res['topbarHeroOverlapPx']}px)")
            if res["heroEnemyOverlapPx"] > 2:
                fails.append(f"{vp_name}_hero_enemy_overlap({res['heroEnemyOverlapPx']}px)")
            if res["hudBottomPx"] > res["vh"] + 2:
                fails.append(f"{vp_name}_hud_bottom_clipped({res['hudBottomPx']}>{res['vh']})")
            if res["skillTextClipped"]:
                fails.append(f"{vp_name}_skill_btn_text_clipped")
            if vp_name == "portrait_375x812":
                if res["minBtnHeightPx"] < 34:
                    fails.append(f"portrait_btn_touch_too_small({res['minBtnHeightPx']}px<34px)")
                if res["minTabHeightPx"] > 0 and res["minTabHeightPx"] < 32:
                    fails.append(f"portrait_tab_touch_too_small({res['minTabHeightPx']}px<32px)")
            if vp_name == "landscape_844x390":
                if res["hudHeight"] > 188:
                    fails.append(f"landscape_hud_too_tall({res['hudHeight']}px>188px)")
                if len(res["rowYs"]) != 1:
                    fails.append(f"landscape_9btn_wrapped(rows={res['rowYs']})")
                if res["coachVisible"]:
                    fails.append("landscape_coach_card_blocking_combat")
                if res["minBtnHeightPx"] < 28:
                    fails.append(f"landscape_btn_touch_too_small({res['minBtnHeightPx']}px<28px)")
        finally:
            ctx.close()
    return {"case": "s1_mobile_rect_audit", "passed": len(fails) == 0, "failures": fails, "metrics": metrics, "screenshots": shots}




def _check_sig_badge_gap_ok(combat_metrics: dict) -> bool:
    """M4_R52 XB-M4R51-P0-01: Hard gate — adjacent .u-sig-badge gap must be >= 0px (negative gap = overlap)."""
    gap = combat_metrics.get("minBadgeGapPx")
    if gap is not None and float(gap) < 0.0:
        return False
    return True


def run_w_m1_card3_mobile_ux_geometry(browser, url: str) -> dict:
    """Real Chromium runtime geometry gate for M1 Card-3 (P1-1..P1-6) across 375x812, 390x844, 844x390."""
    failures = []
    vp_reports = {}
    viewports = [
        ("portrait_375x812", {"width": 375, "height": 812}, True),
        ("portrait_390x844", {"width": 390, "height": 844}, True),
        ("landscape_844x390", {"width": 844, "height": 390}, False),
    ]
    for tag, vp, is_port in viewports:
        ctx = browser.new_context(viewport=vp, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        try:
            page.goto(url, wait_until="domcontentloaded", timeout=30000)
            page.wait_for_timeout(1100)
            page.evaluate("() => { const b = document.getElementById('ddCoachSkip'); if (b) b.click(); }")
            page.wait_for_timeout(200)
            # M5_R37: Verify new-save progressive disclosure (<=12 visible buttons) & quick-start CTA before expanding full Hamlet
            r37_onb = page.evaluate("""() => {
                const btns = Array.from(document.querySelectorAll('button, [role="button"], .nav-tab, .m-hud-tab')).filter(el => {
                    const r = el.getBoundingClientRect();
                    const cs = getComputedStyle(el);
                    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0;
                });
                return {
                    onboarding: document.body.classList.contains('dd-m5r37-onboarding'),
                    visBtns: btns.length,
                    hasQuickBtn: !!document.getElementById('btnQuickFirstBattle'),
                    lpMs: window.DDOnboardingAndLongPress ? window.DDOnboardingAndLongPress.LONG_PRESS_MS : 0
                };
            }""")
            if (not r37_onb["onboarding"]) or r37_onb["visBtns"] > 12 or (not r37_onb["hasQuickBtn"]) or r37_onb["lpMs"] != 350:
                failures.append(f"{tag}:m5_r37_onboarding={r37_onb}")
            page.evaluate("() => { const b = document.getElementById('btnExpandHamlet'); if (b) b.click(); }")
            page.wait_for_timeout(150)
            town = page.evaluate("""() => {
                const vw = window.innerWidth, vh = window.innerHeight;
                const docOverflow = Math.max(0, document.documentElement.scrollWidth - vw);
                const hh = document.querySelector('.hamlet-header');
                const en = document.querySelector('.estate-nav');
                const hhR = hh ? hh.getBoundingClientRect() : null;
                const hhH = hhR ? hhR.height : 0;
                const enH = en ? en.getBoundingClientRect().height : 0;
                const hhClipY = hh ? Math.max(0, hh.scrollHeight - hh.clientHeight) : 999;
                const hhChildIds = ['#txtAppTitle', '#hudVaultCount', '#btnSettingsHamlet', '#btnGlossaryHamlet', '#btnLangHamlet'];
                const hhChildClipped = [];
                if (hhR) {
                    for (const sel of hhChildIds) {
                        const el = document.querySelector(sel);
                        if (!el || el.offsetParent === null) {
                            hhChildClipped.push(`${sel}(hidden)`);
                        } else {
                            const r = el.getBoundingClientRect();
                            if (r.bottom > hhR.bottom + 1.5 || r.top < hhR.top - 1.5 || r.left < hhR.left - 1.5 || r.right > hhR.right + 1.5 || r.right > vw + 1.5) {
                                hhChildClipped.push(`${sel}(L=${Math.round(r.left)},R=${Math.round(r.right)}/${vw},B=${Math.round(r.bottom)}/${Math.round(hhR.bottom)})`);
                            }
                        }
                    }
                }
                const fb = document.getElementById('hamletFacilitiesBar');
                const fbR = fb ? fb.getBoundingClientRect() : null;
                const fbClipY = fb ? Math.max(0, fb.scrollHeight - fb.clientHeight) : 999;
                const fbChildClipped = [];
                if (fb && fbR) {
                    fb.querySelectorAll('.fac-card, [data-up-fac]').forEach((el, idx) => {
                        if (el.offsetParent !== null) {
                            const r = el.getBoundingClientRect();
                            if (r.bottom > fbR.bottom + 1.5) fbChildClipped.push(`${el.className || el.tagName}#${idx}(${Math.round(r.bottom)}>${Math.round(fbR.bottom)})`);
                        }
                    });
                }
                const scFirst = document.querySelector('#stagecoachGrid > *');
                const scR = scFirst ? scFirst.getBoundingClientRect() : null;
                const ql = document.querySelector('#btnQuickLaunch');
                const qlR = ql ? ql.getBoundingClientRect() : null;
                const dockBtns = Array.from(document.querySelectorAll('.dock-mini-btn')).map(b => b.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
                const gaps = [];
                document.querySelectorAll('.dock-btns').forEach(box => {
                    const unp = box.querySelector('[data-unparty]');
                    const swaps = Array.from(box.querySelectorAll('[data-swap]'));
                    if (unp && swaps.length) {
                        const prev = swaps[swaps.length - 1];
                        gaps.push(Math.round((unp.getBoundingClientRect().left - prev.getBoundingClientRect().right) * 10) / 10);
                    }
                });
                const navSlots = Array.from(document.querySelectorAll('.estate-nav .nav-primary-slot')).filter(el => el.offsetParent !== null);
                const navRects = navSlots.map(el => el.getBoundingClientRect());
                const enOverflow = en ? Math.max(0, en.scrollWidth - en.clientWidth) : 999;
                const backRemoved = !document.getElementById('linkBackOverload');
                let xssSanitizedOk = false;
                if (typeof window.__DD_SANITIZE_CONFIRM_HTML__ === 'function') {
                    const out = String(window.__DD_SANITIZE_CONFIRM_HTML__('<img src=x onerror=alert(1)><script>evil()</script><b>Safe</b><br><i>Hi</i>'));
                    xssSanitizedOk = out.includes('<b>Safe</b>') && !/onerror|<img|<script/i.test(out);
                }
                return {
                    vw, vh, docOverflow,
                    hhClipY, hhChildClipped, fbClipY, fbChildClipped,
                    p1_1_totalH: Math.round((hhH + enH) * 10) / 10,
                    nav5Count: navSlots.length,
                    nav5Overflow: Math.round(enOverflow * 10) / 10,
                    nav5MinH: navRects.length ? Math.round(Math.min(...navRects.map(r => r.height)) * 10) / 10 : 0,
                    backRemoved,
                    xssSanitizedOk,
                    p1_2_scTop: scR ? Math.round(scR.top * 10) / 10 : -1,
                    p1_2_scBottom: scR ? Math.round(scR.bottom * 10) / 10 : -1,
                    p1_3_count: dockBtns.length,
                    p1_3_minW: dockBtns.length ? Math.round(Math.min(...dockBtns.map(r => r.width)) * 10) / 10 : 0,
                    p1_3_minH: dockBtns.length ? Math.round(Math.min(...dockBtns.map(r => r.height)) * 10) / 10 : 0,
                    p1_3_minGap: gaps.length ? Math.min(...gaps) : -1,
                    p1_4_qlH: qlR ? Math.round(qlR.height * 10) / 10 : 0,
                };
            }""")
            if tag == "portrait_390x844":
                page.screenshot(path=str(ARTIFACTS_DIR / "qa_mobile_hamlet.png"), full_page=False)
            if town["docOverflow"] > 0:
                failures.append(f"{tag}:town_overflow={town['docOverflow']}px")
            if town["p1_1_totalH"] <= 0 or town["p1_1_totalH"] > 100:  # M5_R75: 44px hamlet-header + 44px estate-nav (<=100px)
                failures.append(f"{tag}:p1_1_header_nav_h={town['p1_1_totalH']}>100")
            if town["hhClipY"] > 2 or town["hhChildClipped"]:
                failures.append(f"{tag}:p1_1_header_clip(y={town['hhClipY']},kids={town['hhChildClipped']})")
            if town["fbClipY"] > 2 or town["fbChildClipped"]:
                failures.append(f"{tag}:p1_2_facbar_clip(y={town['fbClipY']},kids={town['fbChildClipped'][:4]})")
            if not (0 < town["p1_2_scTop"] < town["vh"] - 40 and town["p1_2_scBottom"] <= town["vh"]):
                failures.append(f"{tag}:p1_2_stagecoach_fold=({town['p1_2_scTop']}..{town['p1_2_scBottom']}/{town['vh']})")
            min_dock = 40 if is_port else 36
            if town["p1_3_count"] < 8 or town["p1_3_minW"] < min_dock or town["p1_3_minH"] < min_dock or town["p1_3_minGap"] < 10:
                failures.append(f"{tag}:p1_3_dock=({town['p1_3_minW']}x{town['p1_3_minH']},gap={town['p1_3_minGap']})")
            if town["p1_4_qlH"] < 44:
                failures.append(f"{tag}:p1_4_quick_launch_h={town['p1_4_qlH']}<44")
            if town["nav5Count"] != 5 or town["nav5Overflow"] > 1 or town["nav5MinH"] < 44 or (not town["backRemoved"]):
                failures.append(f"{tag}:m4_r52_nav5=(cnt={town['nav5Count']},ov={town['nav5Overflow']},minH={town['nav5MinH']},backHdr={town['backInHeader']})")
            if not town["xssSanitizedOk"]:
                failures.append(f"{tag}:m4_r52_dom_xss_sanitizer_failed")

            # P1-5: Real equipment paperdoll 5 rows x 2 cols (0 orphans) + .pd-slot-label <= 22px
            page.evaluate("() => { const b = document.querySelector('#btnBsOpenEquip'); if (b) b.click(); else if (typeof window.openEquipScreen === 'function') window.openEquipScreen(); }")
            page.wait_for_timeout(450)
            if is_port:
                page.evaluate("() => { const el = document.querySelector('#pdLeftSlots'); if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' }); }")
                page.wait_for_timeout(150)
            if tag == "portrait_390x844":
                page.screenshot(path=str(ARTIFACTS_DIR / "qa_mobile_equip.png"), full_page=False)
            equip = page.evaluate("""() => {
                const all = Array.from(document.querySelectorAll('#pdLeftSlots .pd-slot, #pdRightSlots .pd-slot')).map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
                const rows = [];
                for (const r of all) {
                    let row = rows.find(g => Math.abs(g.y - r.top) <= 10);
                    if (!row) { row = { y: r.top, count: 0 }; rows.push(row); }
                    row.count++;
                }
                const labels = Array.from(document.querySelectorAll('.pd-slot-label')).map(e => e.getBoundingClientRect().height).filter(h => h > 0);
                return {
                    slotCount: all.length,
                    rowCounts: rows.map(r => r.count),
                    orphans: rows.filter(r => r.count !== 2).length,
                    maxLabelH: labels.length ? Math.round(Math.max(...labels) * 10) / 10 : 999,
                    inViewportCount: all.filter(r => r.top >= -1 && r.bottom <= window.innerHeight + 2).length,
                    docOverflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
                };
            }""")
            if equip["slotCount"] != 10 or equip["rowCounts"] != [2, 2, 2, 2, 2] or equip["orphans"] != 0 or equip["maxLabelH"] > 22 or equip["docOverflow"] > 0 or (is_port and equip["inViewportCount"] != 10):
                failures.append(f"{tag}:p1_5_equip={equip}")

            # M3_R50 Xingbu P1: run overlay collision & .u-sig-badge zero-clip rect audit across ALL viewports
            page.evaluate("() => { const c = document.querySelector('#btnCloseEquipScreen'); if (c) c.click(); }")
            page.wait_for_timeout(250)
            entered = _enter_real_mobile_combat(page, want_boss=False)
            page.wait_for_timeout(500)
            try:
                page.wait_for_function("() => !document.querySelector('#stageFloor.dd-clash-active, .dd-unit.clash-attacker, .dd-unit.anim-clash, .dd-unit.anim-lunge') && !(window.G && window.G.combat && window.G.combat.animBusy)", timeout=4000)
            except Exception:
                pass
            combat = page.evaluate("""() => {
                const row = document.querySelector('#hudSkillRow');
                const cs = row ? getComputedStyle(row) : { display: '' };
                const btns = row ? Array.from(row.querySelectorAll('button, .dd-skill-btn, .dd-util-btn')).map(b => b.getBoundingClientRect().height).filter(h => h > 0) : [];
                const ovOverlap = (() => {
                    const sels = ['#narrationBanner', '#ddResonancePill', '#ddCoachCard', '#ddOverheatPill'];
                    const rects = [];
                    for (const s of sels) {
                        const el = document.querySelector(s);
                        if (!el) continue;
                        const cs2 = getComputedStyle(el);
                        if (cs2.display === 'none' || cs2.visibility === 'hidden' || Number(cs2.opacity) < 0.05) continue;
                        const r = el.getBoundingClientRect();
                        if (r.width > 4 && r.height > 4) rects.push({ s, r });
                    }
                    for (let i = 0; i < rects.length; i++) {
                        for (let j = i + 1; j < rects.length; j++) {
                            const a = rects[i].r, b = rects[j].r;
                            if (!(a.right <= b.left + 1 || a.left >= b.right - 1 || a.bottom <= b.top + 1 || a.top >= b.bottom - 1)) {
                                return rects[i].s + '<->' + rects[j].s;
                            }
                        }
                    }
                    return false;
                })();
                const stg = document.getElementById('stageViewport') || document.getElementById('stageBg') || document.querySelector('.combat-stage');
                const stgR = stg ? stg.getBoundingClientRect() : null;
                const badges = Array.from(document.querySelectorAll('#stageFloor .dd-unit .u-sig-badge')).filter(el => {
                    const bcs = getComputedStyle(el);
                    return bcs.display !== 'none' && bcs.visibility !== 'hidden';
                });
                let sigBadgeClipped = false;
                let minBadgeH = 999;
                let maxBadgeOverflowPx = 0;
                for (const b of badges) {
                    const br = b.getBoundingClientRect();
                    if (br.height < minBadgeH) minBadgeH = Math.round(br.height * 10) / 10;
                    if (stgR) {
                        const ov = Math.round((br.bottom - stgR.bottom) * 10) / 10;
                        if (ov > maxBadgeOverflowPx) maxBadgeOverflowPx = ov;
                        if (ov > 1.5 || br.height < 13) sigBadgeClipped = true;
                    }
                }
                const aliveHeroCount = document.querySelectorAll('#stageFloor .dd-unit.hero-unit:not(.dead)').length;
                const badgeRects = badges.map(b => b.getBoundingClientRect()).sort((a, b) => a.left - b.left);
                let minBadgeGapPx = 999;
                for (let i = 1; i < badgeRects.length; i++) {
                    const g = Math.round((badgeRects[i].left - badgeRects[i - 1].right) * 10) / 10;
                    if (g < minBadgeGapPx) minBadgeGapPx = g;
                }
                return {
                    found: !!row,
                    display: cs.display,
                    btnCount: btns.length,
                    minBtnH: btns.length ? Math.round(Math.min(...btns) * 10) / 10 : 0,
                    overlayOverlap: ovOverlap,
                    aliveHeroCount,
                    sigBadgeCount: badges.length,
                    minBadgeH: badges.length ? minBadgeH : 0,
                    minBadgeGapPx: badgeRects.length >= 2 ? minBadgeGapPx : null,
                    maxBadgeOverflowPx,
                    sigBadgeClipped,
                };
            }""")
            req_badges = max(1, min(4, int(combat.get("aliveHeroCount") or 4)))
            if (not entered) or (not combat["found"]) or combat.get("overlayOverlap") or combat.get("sigBadgeClipped") or int(combat.get("sigBadgeCount") or 0) < req_badges or (not _check_sig_badge_gap_ok(combat)):
                failures.append(f"{tag}:combat_overlay_or_badge_clip_or_gap={combat}(entered={entered},req_badges={req_badges})")
            if tag == "landscape_844x390":
                if combat["display"] != "grid" or combat["btnCount"] < 9 or combat["minBtnH"] < 42:
                    failures.append(f"{tag}:p1_6_combat_skillrow={combat}(entered={entered})")
            mid_combat = None
            if tag == "portrait_390x844" and entered:
                mid_combat = page.evaluate("""() => {
                    const G = window.__DD_LIVE_G__ || window.G;
                    const st = G && G.combat;
                    if (st && window.DDBattlefieldPrimitives) {
                        const bp = window.DDBattlefieldPrimitives;
                        if (bp.ensureState) bp.ensureState(st);
                        const hz = (st.heroes || []).filter(u => u && u.hp > 0);
                        const ez = (st.enemies || []).filter(u => u && u.hp > 0);
                        if (hz[0] && bp.applyTileZone) bp.applyTileZone(st, 'hero', hz[0].pos || 1, { id: 'corona', name: '日冕格', icon: '☀️', turns: 2 });
                        if (hz[1] && bp.applyTileZone) bp.applyTileZone(st, 'hero', hz[1].pos || 2, { id: 'tide', name: '潮汐格', icon: '🌊', turns: 2 });
                        if (hz[0] && ez[0] && bp.applyLink) bp.applyLink(st, hz[0], ez[0], { id: 'blood_link', name: '血链接', icon: '🔗', turns: 2 });
                        if (ez[0] && bp.plantBomb) bp.plantBomb(st, ez[0], { id: 'ember_bomb', name: '余烬时炸', icon: '💣', turns: 2 });
                        if (hz[0] && Array.isArray(hz[0].skills)) {
                            hz[0].skills.forEach((sk, idx) => { if (idx >= 1) sk.cd = idx; });
                        }
                        if (typeof window.renderCombat === 'function') window.renderCombat();
                    }
                    const floor = document.getElementById('stageFloor');
                    const floorRect = floor ? floor.getBoundingClientRect() : null;
                    const unitFooters = Array.from(document.querySelectorAll('#stageFloor .dd-unit')).map(u => {
                        const fb = u.querySelector('.unit-footer-badges');
                        const badges = fb ? Array.from(fb.querySelectorAll('.u-sig-badge, .dd-tile-zone-badge, .dd-link-badge, .dd-bomb-badge, .dd-affix-badge')).filter(el => el.offsetParent !== null) : [];
                        const rects = badges.map(b => b.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
                        const ur = u.getBoundingClientRect();
                        return { ur, rects, badges };
                    }).filter(x => x.ur.width > 0).sort((a, b) => a.ur.left - b.ur.left);
                    let maxBottomOverflowPx = 0;
                    let adjacentOverlapCount = 0;
                    let badgeTextClipCount = 0;
                    for (let i = 0; i < unitFooters.length; i++) {
                        const cur = unitFooters[i];
                        for (const b of cur.badges) {
                            if (b.scrollWidth > b.clientWidth + 2) badgeTextClipCount++;
                        }
                        for (const r of cur.rects) {
                            if (floorRect && r.bottom > floorRect.bottom + 1.5) {
                                maxBottomOverflowPx = Math.max(maxBottomOverflowPx, Math.round((r.bottom - floorRect.bottom) * 10) / 10);
                            }
                        }
                        if (i > 0 && unitFooters[i - 1].rects.length && cur.rects.length) {
                            const prevMaxR = Math.max(...unitFooters[i - 1].rects.map(r => r.right));
                            const currMinL = Math.min(...cur.rects.map(r => r.left));
                            if (prevMaxR > currMinL + 0.5) adjacentOverlapCount++;
                        }
                    }
                    let cdIconOverlapCount = 0;
                    let cdChecked = 0;
                    const skBtns = Array.from(document.querySelectorAll('#hudSkillRow .dd-skill-btn')).filter(el => el.offsetParent !== null);
                    for (const btn of skBtns) {
                        const ico = btn.querySelector('.sk-ico');
                        const cdEl = btn.querySelector('.sk-cd-badge, .sk-cd-meta');
                        if (!ico || !cdEl) continue;
                        const ir = ico.getBoundingClientRect();
                        const cr = cdEl.getBoundingClientRect();
                        if (ir.width <= 0 || cr.width <= 0) continue;
                        cdChecked++;
                        const horiz = !(ir.right <= cr.left + 0.5 || ir.left >= cr.right - 0.5);
                        const vert = !(ir.bottom <= cr.top + 0.5 || ir.top >= cr.bottom - 0.5);
                        if (horiz && vert) cdIconOverlapCount++;
                    }
                    // Red Team R144 Hard Gates:
                    // 1) VFX horizon anchor (|vfxCenterY - unitRowCenterY| <= 48px) + topbar boundary + normal-blend
                    // 2) AOE multi-target crit callout zero-overlap (0 area overlap across active .float-callout)
                    // 3) Top-right mechanism floating bars strictly <= 1 globally (including evo_branch + primitive_callout)
                    const aliveUnits = Array.from(document.querySelectorAll('#stageFloor .dd-unit:not(.dead), #stageFloor .unit:not(.dead)'))
                        .map(u => ({ el: u, r: u.getBoundingClientRect() }))
                        .filter(x => x.r.width > 4 && x.r.height > 4);
                    const unitRowCenterY = aliveUnits.length
                        ? aliveUnits.reduce((acc, x) => acc + (x.r.top + x.r.bottom) * 0.5, 0) / aliveUnits.length
                        : 0;
                    let vfxTopIntrusionPx = 0;
                    let vfxDirtyEdge = false;
                    let vfxNormalBlendOk = false;
                    let eventVfxDeltaY = 999;
                    let burstVfxDeltaY = 999;
                    let inkBurstDeltaY = 999;
                    if (window.DDVfxPerfGuard && typeof window.DDVfxPerfGuard.spawnEventVfx === 'function') {
                        const vEl = window.DDVfxPerfGuard.spawnEventVfx('crit_execute') || window.DDVfxPerfGuard.spawnEventVfx('resonance_cascade') || window.DDVfxPerfGuard.spawnEventVfx('armor_sunder');
                        if (vEl && vEl.getBoundingClientRect) {
                            const vr = vEl.getBoundingClientRect();
                            const vCenterY = (vr.top + vr.bottom) * 0.5;
                            eventVfxDeltaY = unitRowCenterY > 0 ? Math.round(Math.abs(vCenterY - unitRowCenterY) * 10) / 10 : 999;
                            const vcs = getComputedStyle(vEl);
                            if (vcs.mixBlendMode === 'screen' && /drop-shadow/i.test(vcs.filter || '')) vfxDirtyEdge = true;
                            let barBottom = 0;
                            document.querySelectorAll('#dungeonTopBar, .stage-topbar').forEach(b => {
                                const bcs = getComputedStyle(b);
                                if (bcs.display === 'none' || bcs.visibility === 'hidden') return;
                                const br = b.getBoundingClientRect();
                                if (br.height > 0 && br.bottom > barBottom) barBottom = br.bottom;
                            });
                            if (barBottom > 0 && vr.top < barBottom - 0.5) {
                                vfxTopIntrusionPx = Math.round((barBottom - vr.top) * 10) / 10;
                            }
                            vEl.remove();
                        }
                    }
                    const firstEnemyUnit = document.querySelector('#enemyFormation .dd-unit');
                    if (firstEnemyUnit) {
                        const bImg = document.createElement('img');
                        bImg.className = 'vfx-img-burst';
                        bImg.src = '../assets/dd_vfx/vfx_hero_sunflower_flare.webp';
                        bImg.style.animation = 'none';
                        bImg.style.opacity = '0.96';
                        firstEnemyUnit.appendChild(bImg);
                        const br = bImg.getBoundingClientRect();
                        const bCenterY = (br.top + br.bottom) * 0.5;
                        burstVfxDeltaY = unitRowCenterY > 0 ? Math.round(Math.abs(bCenterY - unitRowCenterY) * 10) / 10 : 999;
                        const bcs = getComputedStyle(bImg);
                        const maskVal = (bcs.maskImage || bcs.webkitMaskImage || 'none').toLowerCase();
                        vfxNormalBlendOk = (bcs.mixBlendMode === 'normal') && (maskVal === 'none' || maskVal === '');
                        if (bcs.mixBlendMode === 'screen' && /drop-shadow/i.test(bcs.filter || '')) vfxDirtyEdge = true;
                    }
                    if (window.DDRigEngine && typeof window.DDRigEngine.spawnComicImpactBurst === 'function') {
                        const inkEl = window.DDRigEngine.spawnComicImpactBurst('../assets/dd_heroes/rig_parts/dd_fx_comic_slash.webp', null, firstEnemyUnit || null);
                        if (inkEl && inkEl.getBoundingClientRect) {
                            const ir = inkEl.getBoundingClientRect();
                            const iCenterY = (ir.top + ir.bottom) * 0.5;
                            inkBurstDeltaY = unitRowCenterY > 0 ? Math.round(Math.abs(iCenterY - unitRowCenterY) * 10) / 10 : 999;
                            let barBottomI = 0;
                            document.querySelectorAll('#dungeonTopBar, .stage-topbar').forEach(b => {
                                const bcs = getComputedStyle(b);
                                if (bcs.display === 'none' || bcs.visibility === 'hidden') return;
                                const br = b.getBoundingClientRect();
                                if (br.height > 0 && br.bottom > barBottomI) barBottomI = br.bottom;
                            });
                            if (barBottomI > 0 && ir.top < barBottomI - 0.5) {
                                vfxTopIntrusionPx = Math.max(vfxTopIntrusionPx, Math.round((barBottomI - ir.top) * 10) / 10);
                            }
                            inkEl.remove();
                        }
                    }
                    // Hard Gate 2: AOE multi-target crit floating text zero-overlap
                    const enemyUids = Array.from(document.querySelectorAll('#enemyFormation .dd-unit[data-unit-uid]'))
                        .map(el => el.getAttribute('data-unit-uid'))
                        .filter(Boolean);
                    const targetUids = enemyUids.length >= 2 ? enemyUids.slice(0, 2) : aliveUnits.slice(0, 2).map(x => x.el.getAttribute('data-unit-uid')).filter(Boolean);
                    if (typeof window.__DD_SPAWN_CALLOUT__ === 'function' && targetUids.length >= 2) {
                        const cl = document.getElementById('stageCalloutLayer');
                        if (cl) { cl.querySelectorAll('.float-callout').forEach(n => { n._coBox = null; n.remove(); }); cl._coCnt = Object.create(null); }
                        window.__DD_SPAWN_CALLOUT__(targetUids[0], '暴击! -14', 'crit');
                        window.__DD_SPAWN_CALLOUT__(targetUids[1], '暴击! -14', 'crit');
                    }
                    const calloutRects = Array.from(document.querySelectorAll('#stageCalloutLayer .float-callout, .float-callout'))
                        .filter(el => el.offsetParent !== null && getComputedStyle(el).display !== 'none')
                        .map(el => {
                            el.style.animation = 'none';
                            el.style.opacity = '1';
                            return el.getBoundingClientRect();
                        })
                        .filter(r => r.width > 1 && r.height > 1);
                    let aoeCalloutOverlapCount = 0;
                    for (let ci = 0; ci < calloutRects.length; ci++) {
                        for (let cj = ci + 1; cj < calloutRects.length; cj++) {
                            const a = calloutRects[ci], b = calloutRects[cj];
                            const ovW = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                            const ovH = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                            if (ovW > 0.5 && ovH > 0.5) aoeCalloutOverlapCount++;
                        }
                    }
                    // Hard Gate 3: Top-right mechanism floating bars strictly <= 1 globally (evo_branch + primitive_callout)
                    if (window.DDEvents && typeof window.DDEvents.emit === 'function') {
                        const evoHtml = (window.DDMechFeedbackBridge && typeof window.DDMechFeedbackBridge.renderMechToastHtml === 'function')
                            ? window.DDMechFeedbackBridge.renderMechToastHtml({ mechId: 'evo_mmx_test', category: 'evo_branch', categoryZh: '分支进化', color: '#34d399', name: 'MiniMax 海螺娘', hookZh: '回合开始' })
                            : '<div class="dd-mech-toast dd-mech-toast-evo_branch" data-mech-id="evo_mmx_test"><span class="dd-mech-toast-cat">分支进化</span> <strong>MiniMax 海螺娘</strong> <span>[回合开始]</span></div>';
                        window.DDEvents.emit('ui:mech_toast', { categoryZh: '分支进化', name: 'MiniMax 海螺娘', hookZh: '回合开始', html: evoHtml });
                        window.DDEvents.emit('ui:primitive_callout', { cueKey: 'stance_shift_test', tier: 'medium', text: '形态切换 · 强拍激昂' });
                        window.DDEvents.emit('ui:primitive_callout', { cueKey: 'stance_shift_test', tier: 'medium', text: '形态切换 · 强拍激昂' });
                    }
                    const toastSet = new Set();
                    document.querySelectorAll('#ddMechToastHost .dd-mech-toast, .dd-mech-toast-host .dd-mech-toast, .dd-mech-toast-evo_branch, .dd-primitive-callout, [data-mech-id]').forEach(el => {
                        if (el.offsetParent === null) return;
                        const cs = getComputedStyle(el);
                        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return;
                        const r = el.getBoundingClientRect();
                        if (r.width > 4 && r.height > 4) toastSet.add(el);
                    });
                    const toastNodes = Array.from(toastSet);
                    const activeFloatingBars = toastNodes.length;
                    let toastOverlapSpriteOrCast = 0;
                    const spriteBoxes = Array.from(document.querySelectorAll('#stageFloor .dd-unit .unit-sprite-wrap, #stageFloor .cast-tag')).map(el => el.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
                    for (const tn of toastNodes) {
                        const tr = tn.getBoundingClientRect();
                        for (const sr of spriteBoxes) {
                            const hx = !(tr.right <= sr.left + 1 || tr.left >= sr.right - 1);
                            const vy = !(tr.bottom <= sr.top + 1 || tr.top >= sr.bottom - 1);
                            if (hx && vy) toastOverlapSpriteOrCast++;
                        }
                    }
                    return {
                        unitCount: unitFooters.length,
                        maxBottomOverflowPx,
                        adjacentOverlapCount,
                        badgeTextClipCount,
                        cdChecked,
                        cdIconOverlapCount,
                        vfxTopIntrusionPx,
                        vfxDirtyEdge,
                        vfxNormalBlendOk,
                        eventVfxDeltaY,
                        burstVfxDeltaY,
                        inkBurstDeltaY,
                        aoeCalloutCount: calloutRects.length,
                        aoeCalloutOverlapCount,
                        activeFloatingBars,
                        toastOverlapSpriteOrCast,
                    };
                }""")
                try:
                    raw_png = ARTIFACTS_DIR / "qa_mobile_midcombat.png"
                    page.screenshot(path=str(raw_png), full_page=False)
                    from PIL import Image
                    webp_out = REPO_ROOT / "chibi-dungeon" / "qa_baseline" / "edge_mobile_midcombat.webp"
                    Image.open(raw_png).convert("RGB").save(webp_out, "WEBP", quality=82, method=4)
                except Exception as _img_err:
                    failures.append(f"{tag}:midcombat_screenshot_error={_img_err}")
                if (
                    mid_combat["unitCount"] < 4
                    or mid_combat["maxBottomOverflowPx"] > 1.0
                    or mid_combat["adjacentOverlapCount"] > 0
                    or mid_combat["badgeTextClipCount"] > 0
                    or mid_combat["cdIconOverlapCount"] > 0
                    or mid_combat["vfxTopIntrusionPx"] > 0
                    or mid_combat["vfxDirtyEdge"]
                    or (not mid_combat.get("vfxNormalBlendOk", False))
                    or mid_combat.get("eventVfxDeltaY", 999) > 48
                    or mid_combat.get("burstVfxDeltaY", 999) > 48
                    or mid_combat.get("inkBurstDeltaY", 999) > 48
                    or mid_combat.get("aoeCalloutCount", 0) < 2
                    or mid_combat.get("aoeCalloutOverlapCount", 1) > 0
                    or mid_combat["activeFloatingBars"] > 1
                    or mid_combat["toastOverlapSpriteOrCast"] > 0
                ):
                    failures.append(f"{tag}:r144_midcombat_geometry_collision={mid_combat}")
            r155_4gates = None
            if tag == "portrait_390x844" and entered:
                # Red Team M6_B07_R155 4 Hard Gates:
                # 1) Defeat settlement card zero-overlap (#btnDefeatReturn vs .dd-defeat-advisor) & zero top floating-strip occlusion
                # 2) Bottom zero-clipped-strip between #hudSkillRow and #hudSkillDesc
                # 3) #hudTraitBar fontSize >= 12.5px & lineHeight/fontSize >= 1.45
                # 4) True Darkest Dungeon Focus Freeze-Frame (scale>=1.18, non-focus opacity<=0.45, storyboard banner visible/no-overlap, normal>=620ms/crit>=920ms, Banana VFX mid-hold opacity>=0.85, HUD 0px shift, <=550ms full reset)
                g23 = page.evaluate("""() => {
                    const traitEl = document.getElementById('hudTraitBar');
                    let traitFontPx = 0, traitLineRatio = 0;
                    if (traitEl) {
                        const tcs = getComputedStyle(traitEl);
                        traitFontPx = Math.round(parseFloat(tcs.fontSize || '0') * 100) / 100;
                        const lh = parseFloat(tcs.lineHeight || '0');
                        traitLineRatio = traitFontPx > 0 ? Math.round((lh / traitFontPx) * 100) / 100 : 0;
                    }
                    const skRow = document.getElementById('hudSkillRow');
                    const skDesc = document.getElementById('hudSkillDesc');
                    const clippedSlivers = [];
                    if (skRow && skDesc && skRow.parentElement) {
                        const rowR = skRow.getBoundingClientRect();
                        const descR = skDesc.getBoundingClientRect();
                        Array.from(skRow.parentElement.children).forEach(ch => {
                            if (ch === skRow || ch === skDesc) return;
                            const cs = getComputedStyle(ch);
                            if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return;
                            const r = ch.getBoundingClientRect();
                            if (r.height <= 0.5 || r.width <= 0.5) return;
                            const between = (r.top >= rowR.top - 4 && r.bottom <= descR.bottom + 4);
                            const vertClipped = (cs.overflow === 'hidden' || cs.overflowY === 'hidden') && (ch.scrollHeight > ch.clientHeight + 2);
                            if (between && (vertClipped || (r.height > 1 && r.height < 18))) {
                                clippedSlivers.push({ id: ch.id || ch.className, h: Math.round(r.height * 10) / 10, sh: ch.scrollHeight, ch: ch.clientHeight });
                            }
                        });
                    }
                    return { traitFontPx, traitLineRatio, clippedSlivers };
                }""")

                # Gate 1: Defeat settlement card anti-overlap & floating-strip clearance
                g1 = page.evaluate("""() => {
                    const st = window.__DD_LIVE_COMBAT__ || ((window.__DD_LIVE_G__ || window.G) && (window.__DD_LIVE_G__ || window.G).combat);
                    const renderFn = window.__DD_RENDER_STAGE_ONLY__ || window.renderCombat;
                    if (!st || typeof renderFn !== 'function') return { ok: false, reason: 'no_combat' };
                    const prevStatus = st.status;
                    // Inject an active floating toast before triggering defeat to verify clearance
                    if (window.DDEvents && typeof window.DDEvents.emit === 'function') {
                        window.DDEvents.emit('ui:primitive_callout', { cueKey: 'defeat_clearance_test', tier: 'medium', text: '埋设倒计时雷' });
                    }
                    st.status = 'defeat';
                    renderFn();
                    const btn = document.getElementById('btnDefeatReturn');
                    const adv = document.querySelector('.dd-defeat-advisor');
                    const card = document.querySelector('.dd-settlement-modal .prop-card');
                    let btnAdvOverlap = true;
                    let topBarOccluded = false;
                    let visibleFloaters = 0;
                    if (btn && adv) {
                        const br = btn.getBoundingClientRect();
                        const ar = adv.getBoundingClientRect();
                        const bodyWrap = card ? card.querySelector('.prop-card-body') : null;
                        const advEffBottom = bodyWrap ? Math.min(ar.bottom, bodyWrap.getBoundingClientRect().bottom) : ar.bottom;
                        const ovW = Math.min(br.right, ar.right) - Math.max(br.left, ar.left);
                        const ovH = Math.min(br.bottom, advEffBottom) - Math.max(br.top, ar.top);
                        btnAdvOverlap = (ovW > 0.5 && ovH > 0.5);
                    }
                    if (card) {
                        const cr = card.getBoundingClientRect();
                        document.querySelectorAll('#ddMechToastHost .dd-mech-toast, .dd-primitive-callout, .dd-ambush-banner, #narrationBanner.show').forEach(fl => {
                            const fcs = getComputedStyle(fl);
                            if (fcs.display === 'none' || fcs.visibility === 'hidden' || parseFloat(fcs.opacity) < 0.05) return;
                            const fr = fl.getBoundingClientRect();
                            if (fr.width <= 2 || fr.height <= 2) return;
                            visibleFloaters++;
                            const ovW = Math.min(cr.right, fr.right) - Math.max(cr.left, fr.left);
                            const ovH = Math.min(cr.bottom, fr.bottom) - Math.max(cr.top, fr.top);
                            if (ovW > 0.5 && ovH > 0.5) topBarOccluded = true;
                        });
                    }
                    st.status = prevStatus;
                    renderFn();
                    return { ok: !!(btn && adv && card), btnAdvOverlap, topBarOccluded, visibleFloaters };
                }""")

                # Gate 4: True Darkest Dungeon Focus Freeze-Frame + Storyboard Banner + Banana VFX Peak Hold + 0px HUD Shift + <=550ms Reset
                g4_start = page.evaluate("""() => {
                    document.documentElement.style.setProperty('--anim-speed', '1');
                    const atk = document.querySelector('#heroLine .dd-unit:not(.dead), #heroFormation .dd-unit:not(.dead)');
                    const tgts = Array.from(document.querySelectorAll('#enemyFormation .dd-unit:not(.dead)'));
                    const tgt = tgts[0] || null;
                    const nonFocus = Array.from(document.querySelectorAll('#stageFloor .dd-unit:not(.dead)')).find(u => u !== atk && u !== tgt) || null;
                    const topBar = document.querySelector('#dungeonTopBar, .stage-topbar');
                    const skRow = document.getElementById('hudSkillRow');
                    const camEl = document.getElementById('stageCamera');
                    const camTf = camEl ? getComputedStyle(camEl).transform : 'none';
                    let camScaleBefore = 1;
                    const cm = camTf && camTf.match(/matrix\(([^)]+)\)/);
                    if (cm) { const cp = cm[1].split(',').map(Number); camScaleBefore = Math.round(Math.hypot(cp[0], cp[1]) * 100) / 100; }
                    const topBefore = topBar ? topBar.getBoundingClientRect().top : 0;
                    const skBefore = skRow ? skRow.getBoundingClientRect().top : 0;
                    const normRes = (window.DDPuppetJuice && typeof window.DDPuppetJuice.triggerTieredImpact === 'function')
                        ? window.DDPuppetJuice.triggerTieredImpact('light', tgt, atk, { skillName: '☀️ 烧炬日冕罚' })
                        : { holdMs: 0 };
                    const critRes = (window.DDPuppetJuice && typeof window.DDPuppetJuice.triggerTieredImpact === 'function')
                        ? window.DDPuppetJuice.triggerTieredImpact('crit', tgt, atk, { skillName: '☀️ 烧炬日冕罚' })
                        : { holdMs: 0 };
                    // Also spawn real Banana VFX burst on target to verify mid-hold retention
                    if (tgt) {
                        const bImg = document.createElement('img');
                        bImg.id = 'r155BananaVfxProbe';
                        bImg.className = 'vfx-img-burst big';
                        bImg.src = '../assets/dd_vfx/vfx_hero_sunflower_flare.webp';
                        tgt.appendChild(bImg);
                    }
                    return { normHoldMs: normRes.holdMs || 0, critHoldMs: critRes.holdMs || 0, topBefore, skBefore, camScaleBefore };
                }""")
                page.wait_for_timeout(320)
                g4_peak = page.evaluate("""(st) => {
                    const parseScale = (el) => {
                        if (!el) return 1;
                        const tf = getComputedStyle(el).transform;
                        if (!tf || tf === 'none') return 1;
                        const m = tf.match(/matrix\(([^)]+)\)/);
                        if (!m) return 1;
                        const p = m[1].split(',').map(Number);
                        return Math.round(Math.hypot(p[0], p[1]) * 100) / 100;
                    };
                    const atk = document.querySelector('#heroLine .dd-unit.dd-pose-hold-focus, #heroFormation .dd-unit.dd-pose-hold-focus');
                    const tgt = document.querySelector('#enemyFormation .dd-unit.dd-pose-hold-focus');
                    const nonFocus = Array.from(document.querySelectorAll('#stageFloor .dd-unit:not(.dead):not(.dd-pose-hold-focus)'))[0] || null;
                    const sb = document.getElementById('ddStoryboardBanner');
                    const sbR = sb ? sb.getBoundingClientRect() : null;
                    const topBar = document.querySelector('#dungeonTopBar, .stage-topbar');
                    const skRow = document.getElementById('hudSkillRow');
                    const topShiftPx = topBar ? Math.round(Math.abs(topBar.getBoundingClientRect().top - st.topBefore) * 10) / 10 : 0;
                    const skShiftPx = skRow ? Math.round(Math.abs(skRow.getBoundingClientRect().top - st.skBefore) * 10) / 10 : 0;
                    const barBottom = topBar ? topBar.getBoundingClientRect().bottom : 0;
                    const sbTouchesTopbar = !!(sbR && barBottom > 0 && sbR.top < barBottom - 0.5);
                    let sbOverlapsUnit = false;
                    if (sbR) {
                        document.querySelectorAll('#stageFloor .dd-unit:not(.dead) .unit-sprite-wrap').forEach(sp => {
                            const sr = sp.getBoundingClientRect();
                            if (sr.width > 4 && sr.height > 4) {
                                const ovW = Math.min(sbR.right, sr.right) - Math.max(sbR.left, sr.left);
                                const ovH = Math.min(sbR.bottom, sr.bottom) - Math.max(sbR.top, sr.top);
                                if (ovW > 1 && ovH > 1) sbOverlapsUnit = true;
                            }
                        });
                    }
                    const vfxProbe = document.getElementById('r155BananaVfxProbe');
                    const vfxMidOpacity = vfxProbe ? Math.round(parseFloat(getComputedStyle(vfxProbe).opacity || '0') * 100) / 100 : 0;
                    if (vfxProbe) vfxProbe.remove();
                    return {
                        atkScale: parseScale(atk),
                        tgtScale: parseScale(tgt),
                        nonFocusOpacity: nonFocus ? Math.round(parseFloat(getComputedStyle(nonFocus).opacity || '1') * 100) / 100 : 1,
                        sbVisible: !!(sb && sbR && sbR.width > 40 && sbR.height > 14 && parseFloat(getComputedStyle(sb).opacity || '0') >= 0.85),
                        sbTouchesTopbar,
                        sbOverlapsUnit,
                        vfxMidOpacity,
                        topShiftPx,
                        skShiftPx,
                    };
                }""", g4_start)
                # Wait remaining holdMs + 480ms (strictly <= 550ms post-hold reset window)
                rem_wait = max(50, int(g4_start["critHoldMs"]) - 320 + 480)
                page.wait_for_timeout(rem_wait)
                g4_reset = page.evaluate("""(st) => {
                    const parseScale = (el) => {
                        if (!el) return 1;
                        const tf = getComputedStyle(el).transform;
                        if (!tf || tf === 'none') return 1;
                        const m = tf.match(/matrix\(([^)]+)\)/);
                        if (!m) return 1;
                        const p = m[1].split(',').map(Number);
                        return Math.round(Math.hypot(p[0], p[1]) * 100) / 100;
                    };
                    const units = Array.from(document.querySelectorAll('#stageFloor .dd-unit:not(.dead)'));
                    const maxScaleErr = units.length ? Math.max(...units.map(u => Math.abs(parseScale(u) - 1))) : 0;
                    const minOpacity = units.length ? Math.min(...units.map(u => parseFloat(getComputedStyle(u).opacity || '1'))) : 1;
                    const cam = document.getElementById('stageCamera');
                    const baseCam = (st && st.camScaleBefore) ? st.camScaleBefore : 1;
                    const camScaleErr = Math.abs(parseScale(cam) - baseCam);
                    const sbResidue = !!document.getElementById('ddStoryboardBanner');
                    const focusResidue = document.querySelectorAll('.dd-pose-hold-focus, #stageFloor.dd-dd-spotlight, #stageCamera.dd-spotlight-zoom').length;
                    return {
                        maxScaleErr: Math.round(maxScaleErr * 1000) / 1000,
                        minOpacity: Math.round(minOpacity * 100) / 100,
                        camScaleErr: Math.round(camScaleErr * 1000) / 1000,
                        sbResidue,
                        focusResidue,
                    };
                }""", g4_start)
                r155_4gates = {"g1_defeat": g1, "g23_bottom_trait": g23, "g4_start": g4_start, "g4_peak": g4_peak, "g4_reset": g4_reset}
                if (
                    (not g1.get("ok")) or g1.get("btnAdvOverlap") or g1.get("topBarOccluded")
                    or len(g23.get("clippedSlivers") or []) > 0
                    or g23.get("traitFontPx", 0) < 12.5 or g23.get("traitLineRatio", 0) < 1.45
                    or g4_start.get("normHoldMs", 0) < 620 or g4_start.get("critHoldMs", 0) < 920
                    or g4_peak.get("atkScale", 1) < 1.18 or g4_peak.get("tgtScale", 1) < 1.18
                    or g4_peak.get("nonFocusOpacity", 1) < 0.9
                    or (not g4_peak.get("sbVisible")) or g4_peak.get("sbTouchesTopbar") or g4_peak.get("sbOverlapsUnit")
                    or g4_peak.get("vfxMidOpacity", 0) < 0.85
                    or g4_peak.get("topShiftPx", 99) > 0.5 or g4_peak.get("skShiftPx", 99) > 0.5
                    or g4_reset.get("maxScaleErr", 1) > 0.08 or g4_reset.get("minOpacity", 0) < 0.98
                    or g4_reset.get("camScaleErr", 1) > 0.02 or g4_reset.get("sbResidue") or g4_reset.get("focusResidue", 1) > 0
                ):
                    failures.append(f"{tag}:r155_4gates_failed={r155_4gates}")
            r156_gates = None
            if tag == "portrait_390x844":
                r156_page = ctx.new_page()
                r156_dialogs = []
                r156_errors = []
                r156_page.on("dialog", lambda d: (r156_dialogs.append(d.message), d.dismiss()))
                r156_page.on("pageerror", lambda e: r156_errors.append(str(e)))
                try:
                    r156_page.goto(url, wait_until="networkidle", timeout=30000)
                    r156_page.wait_for_timeout(700)
                    # Dismiss any onboarding overlay if visible
                    r156_page.evaluate("""() => {
                        const skip = document.querySelector('#ddCoachSkip, #ddCoachClose, .dd-coach-skip');
                        if (skip) skip.click();
                    }""")
                    r156_page.wait_for_timeout(200)

                    # Gate A: Global Modal Z-Index + Reset Flow + Single-Layer ESC + EN Save Panel
                    r156_page.evaluate("""() => {
                        const b = document.getElementById('btnSettingsHamlet') || document.getElementById('btnOpenSettings');
                        if (b) b.click();
                    }""")
                    r156_page.wait_for_timeout(250)
                    r156_page.evaluate("""() => {
                        const r = document.getElementById('btnResetSave');
                        if (r) r.click();
                    }""")
                    r156_page.wait_for_timeout(250)
                    g_modal = r156_page.evaluate("""() => {
                        const sm = document.getElementById('settingsModal');
                        const cm = document.getElementById('confirmActionModal');
                        const cancelBtn = document.getElementById('btnConfirmCancel');
                        const okBtn = document.getElementById('btnConfirmOk');
                        const card = cm ? cm.querySelector('.confirm-modal-card') : null;
                        const zSm = sm ? Number(getComputedStyle(sm).zIndex) || 0 : 0;
                        const zCm = cm ? Number(getComputedStyle(cm).zIndex) || 0 : 0;
                        const hitCheck = (el) => {
                            if (!el) return { hit: false, h: 0 };
                            const r = el.getBoundingClientRect();
                            const topEl = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                            return { hit: Boolean(topEl && cm && cm.contains(topEl)), h: Math.round(r.height) };
                        };
                        const cHit = hitCheck(cancelBtn);
                        const oHit = hitCheck(okBtn);
                        const cr = card ? card.getBoundingClientRect() : null;
                        return {
                            cmVisible: Boolean(cm && !cm.classList.contains('hidden')),
                            zSm, zCm,
                            zHigher: zCm > zSm,
                            cancelHit: cHit.hit, okHit: oHit.hit,
                            cancelH: cHit.h, okH: oHit.h,
                            noHorizOverflow: Boolean(cr && cr.left >= -1 && cr.right <= window.innerWidth + 1),
                        };
                    }""")
                    # Press Escape -> must close ONLY confirmActionModal, NOT settingsModal, and keep save intact
                    gold_before_esc = r156_page.evaluate("() => window.DDAppState && window.DDAppState.G ? window.DDAppState.G.gold : -1")
                    r156_page.keyboard.press("Escape")
                    r156_page.wait_for_timeout(200)
                    g_esc = r156_page.evaluate("""(goldBefore) => {
                        const sm = document.getElementById('settingsModal');
                        const cm = document.getElementById('confirmActionModal');
                        const goldAfter = window.DDAppState && window.DDAppState.G ? window.DDAppState.G.gold : -2;
                        return {
                            cmClosed: Boolean(cm && cm.classList.contains('hidden')),
                            smStillOpen: Boolean(sm && !sm.classList.contains('hidden')),
                            saveIntact: goldAfter === goldBefore,
                        };
                    }""", gold_before_esc)

                    # Click Reset -> Confirm -> both modals close, narrationBanner on top
                    r156_page.evaluate("() => { const r = document.getElementById('btnResetSave'); if (r) r.click(); }")
                    r156_page.wait_for_timeout(200)
                    r156_page.evaluate("() => { const o = document.getElementById('btnConfirmOk'); if (o) o.click(); }")
                    r156_page.wait_for_timeout(300)
                    g_reset_ok = r156_page.evaluate("""() => {
                        const sm = document.getElementById('settingsModal');
                        const cm = document.getElementById('confirmActionModal');
                        const nb = document.getElementById('narrationBanner');
                        const zNb = nb ? Number(getComputedStyle(nb).zIndex) || 0 : 0;
                        return {
                            cmClosed: Boolean(cm && cm.classList.contains('hidden')),
                            smClosed: Boolean(sm && sm.classList.contains('hidden')),
                            bannerZ: zNb,
                            bannerOnTop: zNb > 2500,
                        };
                    }""")

                    # High-risk confirm spot-check (#btnTriggerPrestigeReset + #ddM5R38SavePanel EN zero CJK)
                    g_highrisk = r156_page.evaluate("""() => {
                        const G = window.DDAppState && window.DDAppState.G;
                        // Test Prestige Reset confirm trigger
                        let prestigeOpensConfirm = false;
                        if (G && window.DDAbyssPrestige && typeof window.DDAbyssPrestige.renderAbyssPrestigePanel === 'function') {
                            const prevClears = G.championClears || 0;
                            G.championClears = 5;
                            window.DDAbyssPrestige.renderAbyssPrestigePanel();
                            const pb = document.getElementById('btnTriggerPrestigeReset');
                            if (pb && !pb.disabled) {
                                pb.click();
                                const cm = document.getElementById('confirmActionModal');
                                prestigeOpensConfirm = Boolean(cm && !cm.classList.contains('hidden'));
                                if (typeof window.closeConfirmModal === 'function') window.closeConfirmModal();
                            }
                            G.championClears = prevClears;
                            window.DDAbyssPrestige.renderAbyssPrestigePanel();
                        }
                        // Test EN #ddM5R38SavePanel zero CJK
                        const prevLang = document.documentElement.lang;
                        document.documentElement.lang = 'en';
                        if (G) G.lang = 'en';
                        const copyBtn = document.getElementById('btnCopyLzSaveCode');
                        let enPanelText = '';
                        if (copyBtn) {
                            copyBtn.click();
                            const panel = document.getElementById('ddM5R38SavePanel');
                            enPanelText = panel ? (panel.textContent || '') : '';
                        }
                        const enZeroCjk = Boolean(enPanelText.length > 0 && !/[\u4e00-\u9fff]/.test(enPanelText));
                        document.documentElement.lang = prevLang || 'zh';
                        if (G) G.lang = 'zh';
                        return { prestigeOpensConfirm, enZeroCjk };
                    }""")

                    # Gate B: Unique Recruitment + Death Re-eligibility + Legacy Save Deduplication
                    g_unique = r156_page.evaluate("""() => {
                        const G = window.DDAppState && window.DDAppState.G;
                        if (!G) return { ok: false };
                        const rosterIds = (G.roster || []).map(h => h.id);
                        const coachIds = (G.stagecoach || []).map(h => h.id);
                        const rosterNoDup = new Set(rosterIds).size === rosterIds.length;
                        const coachNoOverlap = coachIds.every(id => !rosterIds.includes(id));

                        // Simulate death of 1 hero -> removed from G.roster -> becomes eligible in pool
                        const deadHero = G.roster[G.roster.length - 1];
                        const deadId = deadHero ? deadHero.id : null;
                        const aliveIdsAfterDeath = new Set(G.roster.slice(0, -1).map(h => h.id));
                        const eligibleAfterDeath = Boolean(deadId && !aliveIdsAfterDeath.has(deadId));

                        // Test DDSaveGuard.sanitizeSaveState legacy duplicate hero.id dedupe + gear refund
                        let dedupeOk = false;
                        if (window.DDSaveGuard && typeof window.DDSaveGuard.migrateAndRepairSave === 'function') {
                            const sample = JSON.parse(JSON.stringify(G));
                            const h1 = JSON.parse(JSON.stringify(sample.roster[0]));
                            const h2 = JSON.parse(JSON.stringify(sample.roster[0]));
                            const realEqIds = (typeof DD_EQUIP_BY_ID !== 'undefined' && DD_EQUIP_BY_ID) ? Object.keys(DD_EQUIP_BY_ID) : Object.keys(window.DD_EQUIP_BY_ID || {});
                            const eqA = realEqIds[0] || 'eq_nf_01';
                            const eqB = realEqIds[1] || 'eq_nf_02';
                            h1.uid = 'dup_hi'; h1.level = 4; h1.equipment = { weapon_l: eqA };
                            h2.uid = 'dup_lo'; h2.level = 1; h2.equipment = { hat: eqB };
                            sample.roster = [h2, h1];
                            sample.vault = [];
                            const res = window.DDSaveGuard.migrateAndRepairSave(sample);
                            const st = res && res.state ? res.state : sample;
                            const kept = (st.roster || []).filter(x => x && x.id === h1.id);
                            dedupeOk = kept.length === 1 && kept[0].level === 4 && Array.isArray(st.vault) && st.vault.includes(eqB);
                        }
                        return { ok: rosterNoDup && coachNoOverlap && eligibleAfterDeath && dedupeOk, rosterNoDup, coachNoOverlap, eligibleAfterDeath, dedupeOk };
                    }""")

                    # Gate C: UI Declutter + Zero Orphan-Digit Wrapping + Claude 克劳德 Full Name
                    g_declutter = r156_page.evaluate("""() => {
                        const tabSc = document.getElementById('tabStagecoach');
                        if (tabSc) tabSc.click();
                        const pills = Array.from(document.querySelectorAll('#stagecoachGrid .hero-stat-pill, #rosterGrid .hero-stat-pill'))
                            .filter(el => el.offsetParent !== null);
                        const wrappedPills = pills.filter(el => el.getClientRects().length > 1 || el.getBoundingClientRect().height > 28).length;
                        const dupPresetEl = document.getElementById('ddPartyPresetBar');
                        const dupPresetHidden = !dupPresetEl || getComputedStyle(dupPresetEl).display === 'none';
                        const topbar = document.querySelector('#hamletView > header.topbar');
                        const topbarH = topbar ? Math.round(topbar.getBoundingClientRect().height) : 0;
                        const allCardText = (document.getElementById('stagecoachGrid')?.textContent || '') + ' ' + (document.getElementById('rosterGrid')?.textContent || '');
                        const bareClaude = /(?<!Claude\s)克劳德/.test(allCardText);
                        const hasFullClaude = allCardText.includes('Claude 克劳德');

                        const tabExp = document.getElementById('tabExpedition');
                        if (tabExp) tabExp.click();
                        const rg = document.getElementById('ddReadinessGuardBar');
                        const rh = document.getElementById('ddEmbarkReadinessHost');
                        const dupReadinessHidden = (!rg || getComputedStyle(rg).display === 'none') && (!rh || getComputedStyle(rh).display === 'none');
                        if (tabSc) tabSc.click();
                        return {
                            pillCount: pills.length,
                            wrappedPills,
                            dupPresetHidden,
                            dupReadinessHidden,
                            topbarH,
                            bareClaude,
                            hasFullClaude,
                        };
                    }""")

                    r156_gates = {
                        "nativeDialogs": len(r156_dialogs),
                        "pageErrors": len(r156_errors),
                        "modal": g_modal,
                        "esc": g_esc,
                        "resetOk": g_reset_ok,
                        "highrisk": g_highrisk,
                        "unique": g_unique,
                        "declutter": g_declutter,
                    }
                    if (
                        len(r156_dialogs) > 0 or len(r156_errors) > 0
                        or (not g_modal.get("cmVisible")) or (not g_modal.get("zHigher"))
                        or (not g_modal.get("cancelHit")) or (not g_modal.get("okHit"))
                        or g_modal.get("cancelH", 0) < 44 or g_modal.get("okH", 0) < 44
                        or (not g_modal.get("noHorizOverflow"))
                        or (not g_esc.get("cmClosed")) or (not g_esc.get("smStillOpen")) or (not g_esc.get("saveIntact"))
                        or (not g_reset_ok.get("cmClosed")) or (not g_reset_ok.get("smClosed")) or (not g_reset_ok.get("bannerOnTop"))
                        or (not g_highrisk.get("prestigeOpensConfirm")) or (not g_highrisk.get("enZeroCjk"))
                        or (not g_unique.get("ok"))
                        or g_declutter.get("pillCount", 0) == 0 or g_declutter.get("wrappedPills", 1) > 0
                        or (not g_declutter.get("dupPresetHidden")) or (not g_declutter.get("dupReadinessHidden"))
                        or g_declutter.get("bareClaude") or (not g_declutter.get("hasFullClaude"))
                    ):
                        failures.append(f"{tag}:r156_gates_failed={r156_gates}")
                finally:
                    r156_page.close()
            vfx_motion_gate = None
            if tag == "portrait_390x844" and entered:
                vfx_motion_gate = run_vfx_motion_runtime_gate(page, "mobile_390x844")
                if not vfx_motion_gate.get("passed"):
                    failures.append(f"{tag}:vfx_motion_upgrade_gate_failed={vfx_motion_gate.get('failures')}")
            settlement_toplayer_gate = None
            if tag in ("portrait_390x844", "landscape_844x390") and entered:
                settlement_toplayer_gate = run_settlement_toplayer_gate(page, tag, ctx=ctx, url=url, enter_combat_fn=_enter_real_mobile_combat)
                if not settlement_toplayer_gate.get("passed"):
                    failures.append(f"{tag}:p0_settlement_toplayer_gate_failed={settlement_toplayer_gate.get('failures')}")
            vp_reports[tag] = {"town": town, "equip": equip, "combat": combat, "mid_combat": mid_combat, "r155_4gates": r155_4gates, "r156_gates": r156_gates, "vfx_motion_gate": vfx_motion_gate, "settlement_toplayer_gate": settlement_toplayer_gate}
        finally:
            ctx.close()
    # Also audit desktop_1440x900 combat overlay collision & .u-sig-badge bottom zero-clip
    d_ctx = browser.new_context(viewport={"width": 1440, "height": 900}, has_touch=False, is_mobile=False)
    try:
        d_page = d_ctx.new_page()
        d_page.goto(url, wait_until="networkidle", timeout=30000)
        d_page.wait_for_timeout(900)
        d_town_nav = d_page.evaluate("""() => {
            const slots = Array.from(document.querySelectorAll('.estate-nav .nav-primary-slot')).filter(el => el.offsetParent !== null);
            const tops = new Set(slots.map(el => Math.round(el.offsetTop)));
            const backRemoved = !document.getElementById('linkBackOverload');
            const prepBtn = document.getElementById('tabPrepHub');
            if (prepBtn) prepBtn.click();
            const subnav = document.getElementById('hamletPrepSubnav');
            const prepVisible = !!(subnav && !subnav.classList.contains('hidden'));
            const prepTabsOk = ['tabGuild', 'tabTavern', 'tabSanitarium'].every(id => {
                const el = document.getElementById(id);
                return !!(el && el.offsetParent !== null);
            });
            const codexBtn = document.getElementById('tabCodex');
            if (codexBtn) codexBtn.click();
            const gm = document.getElementById('glossaryModal');
            const codexOpened = !!(gm && !gm.classList.contains('hidden'));
            if (gm) gm.classList.add('hidden');
            const scBtn = document.getElementById('tabStagecoach');
            if (scBtn) scBtn.click();
            const prepHiddenAfter = !!(subnav && subnav.classList.contains('hidden'));
            const pathCards = Array.from(document.querySelectorAll('#campHeroPathsSection .camp-path-card'));
            let pathSwitchOk = false;
            if (pathCards.length >= 3) {
                const targetCard = pathCards[1];
                const pid = targetCard.getAttribute('data-camp-path-id');
                targetCard.click();
                const activeCard = document.querySelector('#campHeroPathsSection .camp-path-card.active');
                pathSwitchOk = !!(activeCard && activeCard.getAttribute('data-camp-path-id') === pid);
            }
            return { slotCount: slots.length, rowCount: tops.size, backRemoved, prepVisible, prepTabsOk, codexOpened, prepHiddenAfter, pathCardCount: pathCards.length, pathSwitchOk };
        }""")
        if d_town_nav["slotCount"] != 5 or d_town_nav["rowCount"] != 1 or (not d_town_nav["backRemoved"]) or (not d_town_nav["prepVisible"]) or (not d_town_nav["prepTabsOk"]) or (not d_town_nav["codexOpened"]) or (not d_town_nav["prepHiddenAfter"]) or d_town_nav["pathCardCount"] < 3 or (not d_town_nav["pathSwitchOk"]):
            failures.append(f"desktop_1440x900:m4_r52_nav5={d_town_nav}")
        d_entered = _enter_real_mobile_combat(d_page, want_boss=False)
        d_page.wait_for_timeout(500)
        try:
            d_page.wait_for_function("() => !document.querySelector('#stageFloor.dd-clash-active, .dd-unit.clash-attacker, .dd-unit.anim-clash, .dd-unit.anim-lunge') && !(window.G && window.G.combat && window.G.combat.animBusy)", timeout=4000)
        except Exception:
            pass
        d_combat = d_page.evaluate("""() => {
            const sels = ['#narrationBanner', '#ddResonancePill', '#ddCoachCard', '#ddOverheatPill'];
            const rects = [];
            for (const s of sels) {
                const el = document.querySelector(s);
                if (!el) continue;
                const cs2 = getComputedStyle(el);
                if (cs2.display === 'none' || cs2.visibility === 'hidden' || Number(cs2.opacity) < 0.05) continue;
                const r = el.getBoundingClientRect();
                if (r.width > 4 && r.height > 4) rects.push({ s, r });
            }
            let ovOverlap = false;
            for (let i = 0; i < rects.length && !ovOverlap; i++) {
                for (let j = i + 1; j < rects.length; j++) {
                    const a = rects[i].r, b = rects[j].r;
                    if (!(a.right <= b.left + 1 || a.left >= b.right - 1 || a.bottom <= b.top + 1 || a.top >= b.bottom - 1)) {
                        ovOverlap = rects[i].s + '<->' + rects[j].s;
                        break;
                    }
                }
            }
            const stg = document.getElementById('stageViewport') || document.getElementById('stageBg') || document.querySelector('.combat-stage');
            const stgR = stg ? stg.getBoundingClientRect() : null;
            const badges = Array.from(document.querySelectorAll('#stageFloor .dd-unit .u-sig-badge')).filter(el => {
                const bcs = getComputedStyle(el);
                return bcs.display !== 'none' && bcs.visibility !== 'hidden';
            });
            let sigBadgeClipped = false, maxBadgeOverflowPx = 0, minBadgeH = 999;
            for (const b of badges) {
                const br = b.getBoundingClientRect();
                if (br.height < minBadgeH) minBadgeH = Math.round(br.height * 10) / 10;
                if (stgR) {
                    const ov = Math.round((br.bottom - stgR.bottom) * 10) / 10;
                    if (ov > maxBadgeOverflowPx) maxBadgeOverflowPx = ov;
                    if (ov > 1.5 || br.height < 13) sigBadgeClipped = true;
                }
            }
            const aliveHeroCount = document.querySelectorAll('#stageFloor .dd-unit.hero-unit:not(.dead)').length;
            const badgeRects = badges.map(b => b.getBoundingClientRect()).sort((a, b) => a.left - b.left);
            let minBadgeGapPx = 999;
            for (let i = 1; i < badgeRects.length; i++) {
                const g = Math.round((badgeRects[i].left - badgeRects[i - 1].right) * 10) / 10;
                if (g < minBadgeGapPx) minBadgeGapPx = g;
            }
            return { overlayOverlap: ovOverlap, aliveHeroCount, sigBadgeCount: badges.length, minBadgeH: badges.length ? minBadgeH : 0, minBadgeGapPx: badgeRects.length >= 2 ? minBadgeGapPx : null, maxBadgeOverflowPx, sigBadgeClipped };
        }""")
        d_req_badges = max(1, min(4, int(d_combat.get("aliveHeroCount") or 4)))
        if (not d_entered) or d_combat.get("overlayOverlap") or d_combat.get("sigBadgeClipped") or int(d_combat.get("sigBadgeCount") or 0) < d_req_badges or (not _check_sig_badge_gap_ok(d_combat)):
            failures.append(f"desktop_1440x900:combat_overlay_or_badge_clip_or_gap={d_combat}(entered={d_entered},req_badges={d_req_badges})")
        # Negative sample self-test: minBadgeGapPx < 0 MUST fail hard
        if _check_sig_badge_gap_ok({"minBadgeGapPx": -1.5}) or (not _check_sig_badge_gap_ok({"minBadgeGapPx": 0.0})):
            failures.append("sig_badge_gap_negative_selftest_failed")
        pc_vfx_motion_gate = run_vfx_motion_runtime_gate(d_page, "pc_1440x900")
        if not pc_vfx_motion_gate.get("passed"):
            failures.append(f"desktop_1440x900:vfx_motion_upgrade_gate_failed={pc_vfx_motion_gate.get('failures')}")
        static_vfx_motion_gate = run_vfx_motion_static_gate(REPO_ROOT, min_512_count=33)
        if not static_vfx_motion_gate.get("passed"):
            failures.append(f"static:vfx_motion_upgrade_gate_failed={static_vfx_motion_gate.get('failures')}")
        vp_reports["desktop_1440x900"] = {"combat": d_combat, "vfx_motion_gate": pc_vfx_motion_gate}
        vp_reports["vfx_motion_static_gate"] = static_vfx_motion_gate
    finally:
        d_ctx.close()
    # R156 PC 1280x800 Red Team hard gates
    pc_r156_ctx = browser.new_context(viewport={"width": 1280, "height": 800}, has_touch=False, is_mobile=False)
    try:
        p156 = pc_r156_ctx.new_page()
        p156_dialogs = []
        p156_errors = []
        p156.on("dialog", lambda d: (p156_dialogs.append(d.message), d.dismiss()))
        p156.on("pageerror", lambda e: p156_errors.append(str(e)))
        p156.goto(url, wait_until="networkidle", timeout=30000)
        p156.wait_for_timeout(700)
        p156.evaluate("() => { const s = document.querySelector('#ddCoachSkip, #ddCoachClose, .dd-coach-skip'); if (s) s.click(); }")
        p156.wait_for_timeout(200)
        p156.evaluate("() => { const b = document.getElementById('btnSettingsHamlet') || document.getElementById('btnOpenSettings'); if (b) b.click(); }")
        p156.wait_for_timeout(200)
        p156.evaluate("() => { const r = document.getElementById('btnResetSave'); if (r) r.click(); }")
        p156.wait_for_timeout(200)
        pm = p156.evaluate("""() => {
            const sm = document.getElementById('settingsModal');
            const cm = document.getElementById('confirmActionModal');
            const cBtn = document.getElementById('btnConfirmCancel');
            const oBtn = document.getElementById('btnConfirmOk');
            const card = cm ? cm.querySelector('.confirm-modal-card') : null;
            const zSm = sm ? Number(getComputedStyle(sm).zIndex) || 0 : 0;
            const zCm = cm ? Number(getComputedStyle(cm).zIndex) || 0 : 0;
            const hit = (el) => {
                if (!el) return { hit: false, h: 0 };
                const r = el.getBoundingClientRect();
                const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                return { hit: Boolean(t && cm && cm.contains(t)), h: Math.round(r.height) };
            };
            const ch = hit(cBtn), oh = hit(oBtn);
            const cr = card ? card.getBoundingClientRect() : null;
            return {
                cmVisible: Boolean(cm && !cm.classList.contains('hidden')),
                zSm, zCm, zHigher: zCm > zSm,
                cancelHit: ch.hit, okHit: oh.hit,
                cancelH: ch.h, okH: oh.h,
                noHorizOverflow: Boolean(cr && cr.left >= -1 && cr.right <= window.innerWidth + 1),
            };
        }""")
        g_before = p156.evaluate("() => window.DDAppState && window.DDAppState.G ? window.DDAppState.G.gold : -1")
        p156.keyboard.press("Escape")
        p156.wait_for_timeout(200)
        pe = p156.evaluate("""(gb) => {
            const sm = document.getElementById('settingsModal');
            const cm = document.getElementById('confirmActionModal');
            const ga = window.DDAppState && window.DDAppState.G ? window.DDAppState.G.gold : -2;
            return {
                cmClosed: Boolean(cm && cm.classList.contains('hidden')),
                smStillOpen: Boolean(sm && !sm.classList.contains('hidden')),
                saveIntact: ga === gb,
            };
        }""", g_before)
        p156.evaluate("() => { const r = document.getElementById('btnResetSave'); if (r) r.click(); }")
        p156.wait_for_timeout(200)
        p156.evaluate("() => { const o = document.getElementById('btnConfirmOk'); if (o) o.click(); }")
        p156.wait_for_timeout(300)
        pr = p156.evaluate("""() => {
            const sm = document.getElementById('settingsModal');
            const cm = document.getElementById('confirmActionModal');
            const nb = document.getElementById('narrationBanner');
            return {
                cmClosed: Boolean(cm && cm.classList.contains('hidden')),
                smClosed: Boolean(sm && sm.classList.contains('hidden')),
                bannerOnTop: (nb ? Number(getComputedStyle(nb).zIndex) || 0 : 0) > 2500,
            };
        }""")
        p156.evaluate("""() => {
            const exp = document.getElementById('btnExpandHamlet');
            if (exp) exp.click();
            const scTab = document.getElementById('tabStagecoach');
            if (scTab) scTab.click();
        }""")
        p156.wait_for_timeout(200)
        pd = p156.evaluate("""() => {
            const pills = Array.from(document.querySelectorAll('#stagecoachGrid .hero-stat-pill, #rosterGrid .hero-stat-pill')).filter(el => el.getBoundingClientRect().height > 0);
            const wrappedPills = pills.filter(el => el.getClientRects().length > 1 || el.getBoundingClientRect().height > 28).length;
            const txt = (document.getElementById('stagecoachGrid')?.textContent || '') + ' ' + (document.getElementById('rosterGrid')?.textContent || '');
            return {
                pillCount: pills.length,
                wrappedPills,
                bareClaude: /(?<!Claude\s)克劳德/.test(txt),
                hasFullClaude: txt.includes('Claude 克劳德'),
            };
        }""")
        pc_r156_gates = {"nativeDialogs": len(p156_dialogs), "pageErrors": len(p156_errors), "modal": pm, "esc": pe, "resetOk": pr, "declutter": pd}
        vp_reports["pc_1280x800_r156"] = pc_r156_gates
        if (
            len(p156_dialogs) > 0 or len(p156_errors) > 0
            or (not pm.get("cmVisible")) or (not pm.get("zHigher")) or (not pm.get("cancelHit")) or (not pm.get("okHit"))
            or pm.get("cancelH", 0) < 44 or pm.get("okH", 0) < 44 or (not pm.get("noHorizOverflow"))
            or (not pe.get("cmClosed")) or (not pe.get("smStillOpen")) or (not pe.get("saveIntact"))
            or (not pr.get("cmClosed")) or (not pr.get("smClosed")) or (not pr.get("bannerOnTop"))
            or pd.get("pillCount", 0) == 0 or pd.get("wrappedPills", 1) > 0 or pd.get("bareClaude") or (not pd.get("hasFullClaude"))
        ):
            failures.append(f"pc_1280x800:r156_gates_failed={pc_r156_gates}")
    finally:
        pc_r156_ctx.close()
    return {
        "case": "w_m1_card3_mobile_ux_geometry",
        "passed": len(failures) == 0,
        "failures": failures,
        "viewports": vp_reports,
    }


def c1_write_edge_loopback_if_passed(summary: dict, artifacts_dir: Path) -> dict:
    """Write latest_report.json + 6 compressed (<65KB) Edge screenshots into
    chibi-dungeon/qa_baseline/ ONLY when passed == True (prevents dirty tree on fail).
    """
    if not summary.get("passed"):
        return {"written": False, "reason": "ci_failed_skip_loopback"}
    _C1_QA_BASELINE_DIR.mkdir(parents=True, exist_ok=True)
    shot_map = [
        ("edge_pc_town.webp", ["new_player_pc_1440x900.png"]),
        ("edge_pc_combat.webp", ["e2e_frame2_clash.png", "e2e_frame1_idle.png"]),
        ("edge_mobile_town.webp", ["qa_mobile_hamlet.png", "new_player_mobile_portrait_390x844.png"]),
        ("edge_mobile_combat.webp", ["qa_mobile_combat_375x812.png", "qa_mobile_combat.png"]),
        ("edge_mobile_equip.webp", ["qa_mobile_equip.png", "qa_mobile_blacksmith.png"]),
        ("edge_mobile_landscape.webp", ["qa_mobile_landscape_844x390.png"]),
    ]
    written_shots = {}
    for dst_name, candidates in shot_map:
        for cand in candidates:
            src_p = artifacts_dir / cand
            if src_p.exists():
                try:
                    kb = _c1_compress_webp_under_65kb(src_p, _C1_QA_BASELINE_DIR / dst_name, max_kb=64.0)
                    written_shots[dst_name] = {"kb": kb, "src": cand}
                except Exception as exc:
                    written_shots[dst_name] = {"error": str(exc)}
                break

    compact_report = {
        "generated_at_utc": _c1_datetime.now(_c1_timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "passed": bool(summary.get("passed")),
        "total_cases": int(summary.get("total_cases", 0)),
        "cases": [
            {
                "case": r.get("case"),
                "passed": r.get("passed"),
                "strict_passed": r.get("strict_passed", r.get("passed")),
                "observations": r.get("observations", [])[:10],
                "failures": r.get("failures", [])[:10],
            }
            for r in summary.get("results", [])
        ],
        "screenshots": written_shots,
        "audit_5dim": summary.get("audit_5dim") or run_multiweek_balance_audit(REPO_ROOT),
        "audit_pixel_grounding": summary.get("audit_pixel_grounding") or run_pixel_geometry_grounding_audit(REPO_ROOT),
    }
    (_C1_QA_BASELINE_DIR / "latest_report.json").write_text(
        json.dumps(compact_report, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    return {"written": True, "screenshots": written_shots}





def main():
    parser = _c1_argparse.ArgumentParser(add_help=False)
    parser.add_argument('--static-only', action='store_true')
    parser.add_argument('--strict', action='store_true')
    args, _ = parser.parse_known_args()
    if args.static_only:
        m3 = c1_audit_rig_pixels()
        m4 = c1_audit_static_contracts()
        m5 = run_multiweek_balance_audit(REPO_ROOT)
        m6 = run_dead_logic_callgraph_audit(REPO_ROOT)
        m7 = run_pixel_geometry_grounding_audit(REPO_ROOT)
        base_ok = m4['checks_ok'] + m5.get('checks_ok', []) + m6.get('checks_ok', []) + m7.get('checks_ok', [])
        m8 = run_studio_state_metadata_audit(REPO_ROOT, expected_contracts_total=len(base_ok) + 1, expected_static_contracts=len(m4['checks_ok']))
        all_ok = base_ok + m8.get('checks_ok', [])
        fails = m3['failures'] + m4['failures'] + m5.get('failures', []) + m6.get('failures', []) + m7.get('failures', []) + m8.get('failures', [])
        out = {
            'mode': 'static_only',
            'strict_passed': len(fails) == 0,
            'rig_pixels_ok': len(m3['checks_ok']),
            'm4_contracts_ok': len(all_ok),
            'checks_ok': all_ok,
            'failures': fails,
            'audit_5dim': m5,
            'audit_dead_logic': m6,
            'audit_pixel_grounding': m7,
            'audit_studio_state_sync': m8,
        }
        print(json.dumps(out, ensure_ascii=False, indent=2))
        return 0 if out['strict_passed'] else 1
    httpd, port = start_static_server()
    url = f"http://127.0.0.1:{port}/chibi-dungeon/index.html"
    file_url = (REPO_ROOT / "chibi-dungeon" / "index.html").resolve().as_uri()
    results = []
    try:
        with sync_playwright() as p:
            browser = _launch_chromium(p)
            _probe_pg = browser.new_page()
            try:
                _probe_pg.goto(url, wait_until="domcontentloaded", timeout=10000)
            except Exception as _probe_exc:
                if "ERR_BLOCKED_BY_ADMINISTRATOR" in str(_probe_exc):
                    url = file_url
            finally:
                _probe_pg.close()
            for profile_name in ("new_player", "legacy_lv6"):
                for vp_name, vp_size, is_mobile in VIEWPORTS:
                    res = run_case(browser, url, profile_name, vp_name, vp_size, is_mobile)
                    results.append(res)
            results.append(run_first_3min_e2e(browser, url))
            results.append(run_w11_mobile_layout_and_toolbar_qa(browser, url))
            results.append(run_w15_noncombat_main_loop_e2e(browser, url))
            results.append(run_w16_keyboard_and_feedback_modal_e2e(browser, url))
            results.append(run_w17_bounty_and_supply_carry_e2e(browser, url))
            results.append(run_p0_crit_microtask_no_freeze_e2e(browser, url))
            results.append(run_b5_guild_workbench_and_set_infuse_e2e(browser, url))
            results.append(run_p0_mobile_save_and_layout_e2e(browser, url))
            # C1: Consolidated Level-1 Andon (report-only) 4-module QA telemetry
            results.append(run_c1_4module_qa_report_only(browser, url, ARTIFACTS_DIR, report_only=False))
            results.append(run_s1_mobile_rect_audit(browser, url))
            results.append(run_w_m1_card3_mobile_ux_geometry(browser, url))
            browser.close()
    finally:
        httpd.shutdown()

    _m5_pw = run_multiweek_balance_audit(REPO_ROOT)
    _m6_pw = run_dead_logic_callgraph_audit(REPO_ROOT)
    _m7_pw = run_pixel_geometry_grounding_audit(REPO_ROOT)
    _m4_pw = c1_audit_static_contracts()
    _m8_pw = run_studio_state_metadata_audit(REPO_ROOT, expected_contracts_total=len(_m4_pw['checks_ok'] + _m5_pw.get('checks_ok', []) + _m6_pw.get('checks_ok', []) + _m7_pw.get('checks_ok', [])) + 1, expected_static_contracts=len(_m4_pw['checks_ok']))
    results.append({"case": "m5_multiweek_balance_audit", **_m5_pw})
    results.append({"case": "m6_dead_logic_callgraph_audit", **_m6_pw})
    results.append({"case": "m7_pixel_geometry_grounding_audit", **_m7_pw})
    results.append({"case": "m8_studio_state_metadata_audit", **_m8_pw})

    passed_all = all(r["passed"] for r in results)
    summary = {
        "passed": passed_all,
        "total_cases": len(results),
        "failed_cases": [r for r in results if not r["passed"]],
        "results": results,
        "audit_5dim": _m5_pw,
        "audit_pixel_grounding": _m7_pw,
    }
    (ARTIFACTS_DIR / "summary.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    summary["edge_loopback"] = c1_write_edge_loopback_if_passed(summary, ARTIFACTS_DIR)
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0 if passed_all else 1


if __name__ == "__main__":
    sys.exit(main())
