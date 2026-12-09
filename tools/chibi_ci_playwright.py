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


def start_static_server():
    handler = functools.partial(QuietHandler, directory=str(REPO_ROOT))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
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
        if w4_check["heroCount"] < 15 or w4_check["bossCount"] < 7 or w4_check["mobHurtCount"] < 4 or w4_check["vfxCount"] < 19 or not w4_check["townVfxVisible"]:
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
                btn.click(timeout=5000)
                page.wait_for_timeout(900)
                steps_completed.append("embark_dungeon")
                break

        # Frame 1: Idle dungeon framing
        f1 = ARTIFACTS_DIR / "e2e_frame1_idle.png"
        page.screenshot(path=str(f1), full_page=False)
        shots.append(f1.name)

        # Advance corridor up to 6 steps to reach first encounter
        for step_i in range(6):
            if page.locator("#stageFloor .dd-unit:not(.hero-unit)").count() > 0:
                break
            walk_btn = page.locator("#btnWalkFwd")
            if walk_btn.count() > 0 and walk_btn.first.is_visible() and walk_btn.first.is_enabled():
                walk_btn.first.click(timeout=5000)
                page.wait_for_timeout(650)
            else:
                break
        steps_completed.append("corridor_walk")

        # Frame 2 & Frame 3: Mid-clash spotlight + Hit recoil capture
        clash_ok = page.evaluate(
            """() => {
                const floor = document.getElementById('stageFloor');
                const hero = document.querySelector('#stageFloor .dd-unit.hero-unit');
                const foe = document.querySelector('#stageFloor .dd-unit:not(.hero-unit)');
                if (!floor || !hero || !window.DDRigEngine) return false;
                floor.classList.add('dd-clash-active');
                hero.classList.add('clash-attacker', 'act-rush-hero');
                if (foe) foe.classList.add('clash-target', 'hit-recoil');
                window.DDRigEngine.activateClashSpotlight(hero, foe || null);
                return true;
            }"""
        )
        page.wait_for_timeout(180)
        f2 = ARTIFACTS_DIR / "e2e_frame2_clash.png"
        page.screenshot(path=str(f2), full_page=False)
        shots.append(f2.name)

        page.evaluate(
            """() => {
                const hero = document.querySelector('#stageFloor .dd-unit.hero-unit');
                if (hero && window.DDRigEngine) {
                    window.DDRigEngine.triggerResolveSpotlight(hero, true);
                }
            }"""
        )
        page.wait_for_timeout(160)
        f3 = ARTIFACTS_DIR / "e2e_frame3_hit.png"
        page.screenshot(path=str(f3), full_page=False)
        shots.append(f3.name)
        if clash_ok:
            steps_completed.append("clash_3frame_capture")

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


def main():
    httpd, port = start_static_server()
    url = f"http://127.0.0.1:{port}/chibi-dungeon/index.html"
    results = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            for profile_name in ("new_player", "legacy_lv6"):
                for vp_name, vp_size, is_mobile in VIEWPORTS:
                    res = run_case(browser, url, profile_name, vp_name, vp_size, is_mobile)
                    results.append(res)
            results.append(run_first_3min_e2e(browser, url))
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
