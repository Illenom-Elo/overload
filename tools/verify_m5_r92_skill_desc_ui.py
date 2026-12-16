#!/usr/bin/env python3
"""
M5_R92 Real-Chromium UI Readability & Semantic Highlight Verification Gate.
Verifies desktop (1280x800) and mobile (390x844) skill & passive description
typography, semantic highlight spans (.sd-hl-*), non-clipping layout, and zero
telegraph shorthand using real locator.click() interactions (zero force=True,
zero JS el.click()).
"""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
INDEX_URL = (ROOT / "chibi-dungeon" / "index.html").resolve().as_uri()
SHOT_DIR = ROOT / "qa_m5_r92_shots"
SHOT_DIR.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(Path(__file__).resolve().parent))
from ci_modules.static_contracts import _launch_chromium


def dismiss_modals(page):
    for _ in range(4):
        closed = False
        for sel in [
            "#ddTutorialModal .modal-close:visible",
            "#ddTutorialModal button:has-text('跳过'):visible",
            "#ddTutorialModal button:has-text('开始'):visible",
            ".modal-backdrop:not(.hidden) .modal-close:visible",
            ".modal-backdrop:not(.hidden) button:has-text('关闭'):visible",
        ]:
            loc = page.locator(sel).first
            if loc.count() > 0:
                try:
                    loc.click(timeout=1500)
                    page.wait_for_timeout(150)
                    closed = True
                    break
                except Exception:
                    pass
        if not closed:
            break


def reach_combat_real_clicks(page, max_steps=35):
    for _ in range(max_steps):
        in_combat = page.evaluate(
            "() => document.querySelectorAll('#hudSkillRow .dd-skill-btn').length > 0 && document.querySelectorAll('#enemyFormation .dd-unit').length > 0"
        )
        if in_combat:
            return True
        dismiss_modals(page)
        doors = page.locator(".corridor-prop-box .prop-actions button:visible")
        cnt = doors.count()
        if cnt > 0:
            pick = None
            for i in range(cnt):
                t = (doors.nth(i).inner_text() or "").strip()
                if any(k in t for k in ["⚔️", "💀", "推门", "进入", "开启", "探索", "迎战", "战斗"]):
                    pick = doors.nth(i)
                    break
            if pick is None:
                for i in range(cnt - 1, -1, -1):
                    t = (doors.nth(i).inner_text() or "").strip()
                    if "入口" not in t and "返回" not in t and "跳过" not in t:
                        pick = doors.nth(i)
                        break
            if pick is None:
                pick = doors.last
            pick.click(timeout=2500)
            page.wait_for_timeout(450)
            continue
        wf = page.locator("#btnWalkFwd:visible, #btnMobWalkFwd:visible").first
        if wf.count() > 0:
            wf.click(timeout=2500)
            page.wait_for_timeout(450)
            continue
        page.wait_for_timeout(300)
    return page.evaluate(
        "() => document.querySelectorAll('#hudSkillRow .dd-skill-btn').length > 0 && document.querySelectorAll('#enemyFormation .dd-unit').length > 0"
    )


def check_viewport(browser, name, viewport, is_mobile):
    context = browser.new_context(
        viewport=viewport,
        has_touch=is_mobile,
        is_mobile=is_mobile,
        device_scale_factor=2 if is_mobile else 1,
    )
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(INDEX_URL, wait_until="domcontentloaded", timeout=30000)
    page.wait_for_selector("#hamletView:not(.hidden), #dungeonView:not(.hidden)", timeout=20000)
    page.wait_for_timeout(700)
    dismiss_modals(page)

    if is_mobile and page.locator("#btnExpandHamlet:visible").count() > 0:
        page.locator("#btnExpandHamlet").click(timeout=3000)
        page.wait_for_timeout(350)

    # 1) Inspect Hero Equip / Skill Paperdoll (.pd-sk-desc & .trait-fixed-line) via real clicks
    if page.locator("#tabBlacksmith:visible").count() > 0:
        page.locator("#tabBlacksmith").click(timeout=4000)
        page.wait_for_timeout(350)
    open_eq = page.locator("#btnBsOpenEquip:visible, button:has-text('全身装备'):visible, button:has-text('装备详情'):visible").first
    if open_eq.count() > 0:
        open_eq.scroll_into_view_if_needed()
        open_eq.click(timeout=4000)
        page.wait_for_timeout(450)

    prep_metrics = page.evaluate("""() => {
      const descs = Array.from(document.querySelectorAll('.pd-sk-desc')).filter(el => el.offsetParent !== null);
      const fps = Array.from(document.querySelectorAll('.trait-fixed-line')).filter(el => el.offsetParent !== null);
      const sample = descs[0] || null;
      const fp = fps[0] || null;
      const cs = sample ? getComputedStyle(sample) : null;
      const fpCs = fp ? getComputedStyle(fp) : null;
      return {
        descCount: descs.length,
        fpCount: fps.length,
        fontSize: cs ? parseFloat(cs.fontSize) : 0,
        lineHeight: cs ? parseFloat(cs.lineHeight) : 0,
        overflow: cs ? cs.overflow : '',
        lineClamp: cs ? cs.webkitLineClamp : '',
        hlCount: descs.reduce((a, el) => a + el.querySelectorAll('.sd-hl-tag, .sd-hl-kw, .sd-hl-num').length, 0),
        fpFontSize: fpCs ? parseFloat(fpCs.fontSize) : 0,
        fpHlCount: fp ? fp.querySelectorAll('.sd-hl-tag, .sd-hl-kw, .sd-hl-num').length : 0,
        sampleText: sample ? sample.innerText.trim() : '',
        fpText: fp ? fp.innerText.trim() : '',
        telegraphHits: descs.concat(fps).map(el => el.innerText.trim()).filter(t => /\\d+T|\\bDoT\\b/i.test(t)),
        hasTelegraph: descs.concat(fps).some(el => /\\d+T|\\bDoT\\b/i.test(el.innerText || '')),
      };
    }""")

    if page.locator(".trait-fixed-line:visible, .pd-sk-desc:visible").count() > 0:
        page.locator(".trait-fixed-line:visible, .pd-sk-desc:visible").first.scroll_into_view_if_needed()
        page.wait_for_timeout(200)
    prep_shot = SHOT_DIR / f"m5_r92_{name}_prep.png"
    page.screenshot(path=str(prep_shot), full_page=False)

    # Return from Equip Screen via real click
    back_eq = page.locator("#btnCloseEquipScreen:visible, #equipView button:has-text('返回'):visible").first
    if back_eq.count() > 0:
        back_eq.click(timeout=4000)
        page.wait_for_timeout(350)

    # 2) Enter Dungeon via real clicks on #tabExpedition -> 率队进入地牢
    page.locator("#tabExpedition").click(timeout=4000)
    page.wait_for_timeout(350)
    embark_btn = page.locator("#secExpedition button:visible:has-text('率队进入地牢')").first
    embark_btn.scroll_into_view_if_needed()
    embark_btn.click(timeout=4000)
    page.wait_for_selector("#dungeonView:not(.hidden)", timeout=15000)
    page.wait_for_timeout(500)
    dismiss_modals(page)

    # Click skill button (visible immediately in HUD) or enter combat first
    reach_combat_real_clicks(page, max_steps=35)
    sk_btn = page.locator("#hudSkillRow .dd-skill-btn:visible").first
    sk_btn.wait_for(state="visible", timeout=10000)
    sk_btn.click(timeout=4000)
    page.wait_for_timeout(300)

    hud_metrics = page.evaluate("""() => {
      const el = document.getElementById('hudSkillDesc');
      if (!el) return { found: false };
      const cs = getComputedStyle(el);
      const txt = (el.innerText || '').trim();
      const hlSpans = el.querySelectorAll('.sd-hl-tag, .sd-hl-kw, .sd-hl-num, .sd-hl-meta').length;
      const r = el.getBoundingClientRect();
      return {
        found: true,
        fontSize: parseFloat(cs.fontSize),
        lineHeight: parseFloat(cs.lineHeight),
        maxHeight: cs.maxHeight,
        overflowY: cs.overflowY,
        clientHeight: el.clientHeight,
        scrollHeight: el.scrollHeight,
        rectHeight: Math.round(r.height),
        hlSpans,
        text: txt,
        hasTelegraph: /\\d+T|\\bDoT\\b|\\[伤\\d+|·CD\\d+/i.test(txt),
      };
    }""")

    combat_shot = SHOT_DIR / f"m5_r92_{name}_combat.png"
    page.screenshot(path=str(combat_shot), full_page=False)
    context.close()
    return {
        "viewport": name,
        "errors": errors,
        "prep": prep_metrics,
        "hud": hud_metrics,
        "shots": [str(prep_shot.name), str(combat_shot.name)],
    }


def main():
    failures = []
    results = []
    with sync_playwright() as p:
        browser = _launch_chromium(p)
        for name, vp, mob in [
            ("desktop_1280x800", {"width": 1280, "height": 800}, False),
            ("mobile_390x844", {"width": 390, "height": 844}, True),
        ]:
            res = check_viewport(browser, name, vp, mob)
            results.append(res)
            if res["errors"]:
                failures.append(f"{name}:pageerrors:{res['errors']}")
            pm = res["prep"]
            if pm["descCount"] < 4:
                failures.append(f"{name}:prep_desc_count_too_low:{pm['descCount']}")
            if pm["fontSize"] < 12.4:
                failures.append(f"{name}:prep_font_size_too_small:{pm['fontSize']}")
            if pm["fontSize"] > 0 and (pm["lineHeight"] / pm["fontSize"]) < 1.38:
                failures.append(f"{name}:prep_line_height_ratio_low:{pm['lineHeight']}/{pm['fontSize']}")
            if pm["overflow"] == "hidden":
                failures.append(f"{name}:prep_desc_overflow_hidden")
            if pm["hlCount"] < 5:
                failures.append(f"{name}:prep_hl_count_too_low:{pm['hlCount']}")
            if pm["hasTelegraph"]:
                failures.append(f"{name}:prep_telegraph_detected")

            hm = res["hud"]
            if not hm.get("found"):
                failures.append(f"{name}:hudSkillDesc_not_found")
            else:
                if hm["fontSize"] < 12.4:
                    failures.append(f"{name}:hud_font_size_too_small:{hm['fontSize']}")
                if hm["fontSize"] > 0 and (hm["lineHeight"] / hm["fontSize"]) < 1.38:
                    failures.append(f"{name}:hud_line_height_ratio_low:{hm['lineHeight']}/{hm['fontSize']}")
                if hm["maxHeight"] not in ("none", ""):
                    failures.append(f"{name}:hud_maxHeight_not_none:{hm['maxHeight']}")
                if hm["hlSpans"] < 1:
                    failures.append(f"{name}:hud_no_highlight_spans:{hm['text']}")
                if hm["hasTelegraph"]:
                    failures.append(f"{name}:hud_telegraph_detected:{hm['text']}")
                if hm["scrollHeight"] > hm["clientHeight"] + 2:
                    failures.append(f"{name}:hud_desc_clipped:{hm['scrollHeight']}>{hm['clientHeight']}")
        browser.close()

    out = {"ok": len(failures) == 0, "results": results, "failures": failures}
    print(json.dumps(out, ensure_ascii=False, indent=2))
    if failures:
        sys.exit(1)


if __name__ == "__main__":
    main()
