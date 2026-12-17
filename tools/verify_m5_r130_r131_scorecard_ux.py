#!/usr/bin/env python3
"""
Portable E2E Playwright verifier for Scorecard-Driven batches R129 (D4 Audio),
R130 (D3 Novice Forge Aid & Early Gear Onboarding), and R131 (D9/D10 Graveyard
Memorial Card PNG & 1-Line Wipe Root-Cause Diagnosis).

Zero hardcoded sandbox paths or Chromium binary paths (M8 compliant).
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "tools"))
from ci_modules.static_contracts import _launch_chromium


def run_verify(repo_root: Path, shot_dir: Path | None = None) -> dict:
    url = (repo_root / "chibi-dungeon" / "index.html").as_uri()
    errors: list[str] = []
    report: dict = {}

    with sync_playwright() as pw:
        browser = _launch_chromium(pw)
        ctx = browser.new_context(viewport={"width": 1280, "height": 800})
        page = ctx.new_page()
        page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))

        # Fresh zero-save boot
        page.goto(url, wait_until="domcontentloaded")
        page.evaluate("() => { localStorage.clear(); }")
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(450)

        # 1) Verify ZERO home-screen pollution (no wipe-root-cause or grave-card on initial Camp)
        home_check = page.evaluate("""() => ({
          wipeDiagOnHome: document.querySelectorAll('.dd-wipe-root-cause').length,
          graveBtnOnHome: document.querySelectorAll('[data-grave-card-idx]').length,
          overflowX: document.documentElement.scrollWidth - window.innerWidth
        })""")
        report["homeClean"] = home_check

        # 2) Verify R129 D4 layered WebAudio SFX cues exist and fire cleanly via DDEvents
        audio_check = page.evaluate("""() => {
          const api = window.DDAudioSfx || window.DDAudioSFX;
          if (!api || !window.DDEvents) return { ok: false, reason: 'missing api' };
          let threw = false;
          try {
            window.DDEvents.emit('combat:reaction', { tier: 'dual', req: ['burn', 'frost'], name: '融化' });
            window.DDEvents.emit('combat:reaction', { tier: 'dual', req: ['shadow', 'blight'], name: '蚀暗' });
            window.DDEvents.emit('combat:boss_charge_warn', { name: '深渊巨神' });
            window.DDEvents.emit('combat:lethal_kill', { isBoss: true });
          } catch (e) { threw = true; }
          return { ok: !threw, threw };
        }""")
        report["r129Audio"] = audio_check

        # 3) Verify R130 D3 Blacksmith Novice First-Craft Aid (3 crafts on Week 1 -> 4th reverts to 240G)
        page.click('#tabBlacksmith')
        page.wait_for_timeout(300)
        forge_tab = page.locator('#bsTabForge, [data-bs-tab="forge"]').first
        if forge_tab.count() > 0:
            forge_tab.click()
            page.wait_for_timeout(300)
        badge_before = page.locator(".bs-novice-aid-badge").inner_text()
        btn_before = page.locator("#btnBsCraftSlot").inner_text()
        if shot_dir:
            shot_dir.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(shot_dir / "r130_blacksmith_novice_aid.png"))

        for _ in range(3):
            page.click("#btnBsCraftSlot")
            page.wait_for_timeout(200)

        badge_after_count = page.locator(".bs-novice-aid-badge").count()
        btn_after = page.locator("#btnBsCraftSlot").inner_text()
        report["r130Blacksmith"] = {
            "badgeBefore": badge_before,
            "btnBefore": btn_before,
            "badgeAfter3CraftsCount": badge_after_count,
            "btnAfter3Crafts": btn_after,
            "ok": (
                ("3/3" in badge_before)
                and ("90" in btn_before)
                and (badge_after_count == 0)
                and ("240" in btn_after)
            ),
        }

        # 4) Verify R131 D9/D10 Defeat 1-line diagnosis + Graveyard Memorial Card PNG (>=44px touch)
        r131_diag = page.evaluate("""() => {
          const api = window.DDCombatTacticalPreview;
          if (!api || typeof api.diagnoseWipeRootCause !== 'function') return { ok: false };
          const cBoss = api.diagnoseWipeRootCause({ bossChargeActive: true }, false);
          const cStress = api.diagnoseWipeRootCause({ stressDeaths: 1 }, false);
          const cDot = api.diagnoseWipeRootCause({ dotDeaths: 1 }, false);
          const cTorch = api.diagnoseWipeRootCause({ torch: 12 }, false);
          return {
            ok: cBoss.includes('Boss') && cStress.includes('压力') && cDot.includes('持续失血') && cTorch.includes('火把'),
            cBoss, cStress, cDot, cTorch
          };
        }""")
        report["r131WipeDiagnosis"] = r131_diag

        # Inject 1 fallen hero into Graveyard via save reload on Stagecoach tab to verify real Graveyard UI & PNG canvas
        page.evaluate("""() => {
          const raw = localStorage.getItem('overload_dd_rpg_save_v1');
          const g = raw ? JSON.parse(raw) : {};
          g.graveyard = [{
            uid: 'grv_test_1', id: 'ds_whale', zh_name: '深鲸圣骑', classZh: '圣殿壁垒',
            sprite: '../assets/dd_heroes/ds_whale.webp', level: 4, weekDied: 3,
            regionZh: '拉莱耶深海', cause: 'Boss 蓄力未打断', snapshot: {}
          }];
          localStorage.setItem('overload_dd_rpg_save_v1', JSON.stringify(g));
        }""")
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(450)
        stage_tab = page.locator('#tabStagecoach').first
        if stage_tab.count() > 0:
            stage_tab.click()
            page.wait_for_timeout(300)

        grave_btn = page.locator("[data-grave-card-idx='0']")
        grave_box = grave_btn.bounding_box()
        if shot_dir and grave_box:
            grave_btn.scroll_into_view_if_needed()
            page.wait_for_timeout(150)
            page.screenshot(path=str(shot_dir / "r131_graveyard_live.png"))

        memorial_check = page.evaluate("""() => {
          if (typeof window.__ddRenderGraveyardMemorialCanvas !== 'function') return { ok: false };
          const cv = window.__ddRenderGraveyardMemorialCanvas({
            zh_name: '深鲸圣骑', classZh: '圣殿壁垒', level: 4,
            weekDied: 3, regionZh: '拉莱耶深海', cause: 'Boss 蓄力未打断'
          });
          const url = cv.toDataURL('image/png');
          return { ok: cv.width === 720 && cv.height === 960 && url.startsWith('data:image/png;base64,') && url.length > 5000, width: cv.width, height: cv.height, dataLen: url.length };
        }""")
        report["r131Graveyard"] = {
            "btnHeight": round(grave_box["height"], 1) if grave_box else 0,
            "touchOk": bool(grave_box and grave_box["height"] >= 44),
            "memorialCanvas": memorial_check,
        }

        browser.close()

    report["pageErrors"] = errors
    report["ok"] = (
        len(errors) == 0
        and home_check["wipeDiagOnHome"] == 0
        and home_check["graveBtnOnHome"] == 0
        and home_check["overflowX"] <= 0
        and report["r129Audio"]["ok"]
        and report["r130Blacksmith"]["ok"]
        and report["r131WipeDiagnosis"]["ok"]
        and report["r131Graveyard"]["touchOk"]
        and report["r131Graveyard"]["memorialCanvas"]["ok"]
    )
    return report


def main() -> int:
    ap = argparse.ArgumentParser(description="E2E verify R129-R131 Scorecard-Driven UX.")
    ap.add_argument("--repo-root", type=str, default=str(REPO_ROOT))
    ap.add_argument("--shot-dir", type=str, default="")
    args = ap.parse_args()
    shot_dir = Path(args.shot_dir) if args.shot_dir else None
    res = run_verify(Path(args.repo_root), shot_dir=shot_dir)
    print(json.dumps(res, ensure_ascii=False, indent=2))
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
