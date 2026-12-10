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
            const rigOk = !!(window.DDRigEngine && Object.keys(window.DDRigEngine.HERO_RIG_MAP || {}).length === 15);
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
            lang_btn.first.click(timeout=5000)
            page.wait_for_timeout(400)
            metrics_en = collect_dom_metrics(page)
            overflow_en = metrics_en["overflowPx"]
            # Toggle back to ZH
            lang_btn.first.click(timeout=5000)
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
        if w4_check["heroCount"] < 15 or w4_check["bossCount"] < 7 or w4_check["mobHurtCount"] < 4 or w4_check["vfxCount"] < 31 or not w4_check["townVfxVisible"]:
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
            walk_btn = page.locator("#btnWalkFwd")
            if walk_btn.count() > 0 and walk_btn.first.is_visible() and walk_btn.first.is_enabled():
                walk_btn.first.click(timeout=5000)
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
                for sel in ("#btnWalkFwd", "#btnCurioSkip", "#btnInteractTile"):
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

            # Wait up to 6s for hero turn ready (animBusy === false and usable skill or Pass button enabled)
            turn_ready = False
            for _poll in range(30):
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

def main():
    httpd, port = start_static_server()
    url = f"http://127.0.0.1:{port}/chibi-dungeon/index.html"
    results = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel=(os.environ.get("CHIBI_QA_CHANNEL") or None), headless=True)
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
            # Phase 3: Level-1 Andon (report-only) 4-module QA telemetry
            try:
                import chibi_qa_framework as _qa_fw  # type: ignore
                _qa_res = _qa_fw.run_qa_framework(browser, url, ARTIFACTS_DIR, report_only=True)
                results.append(_qa_res)
            except Exception as _qa_exc:
                results.append({
                    "case": "qa_4module_visual_and_contract_gate",
                    "andon_tier": "level1_report_only",
                    "passed": True,
                    "strict_passed": False,
                    "observations": [f"qa_framework_runtime_error={_qa_exc}"],
                    "failures": [],
                    "checks_ok": [],
                })
            browser.close()
    finally:
        httpd.shutdown()

    passed_all = all(r["passed"] for r in results)
    summary = {
        "passed": passed_all,
        "total_cases": len(results),
        "failed_cases": [r for r in results if not r["passed"]],
        "results": results,
    }
    (ARTIFACTS_DIR / "summary.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0 if passed_all else 1


if __name__ == "__main__":
    sys.exit(main())
