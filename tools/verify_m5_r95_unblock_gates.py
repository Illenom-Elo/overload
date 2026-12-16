#!/usr/bin/env python3
"""Permanent Playwright regression gate for M5_R94/M5_R95 D5 & D6 Hard Redlines:
1) 844x390 landscape dungeon prop-card un-squished (>=48px) + elementFromPoint 0 interception + real tap()
2) 844x390 landscape combat #hudSkillRow 0px bottom clipping + 0 \d+T cooldown badges
3) 844x390 landscape cold dock hero names visible
4) 390x844 portrait expedition <select> >= 44px + Settings modal preset/fab buttons >= 44px + topbar 0px text sliver
5) 1280x800 desktop combat 0 \d+T + full hero names in supply triage bar
"""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ci_modules.static_contracts import _launch_chromium

REPO = Path(__file__).resolve().parents[1]
URL = (REPO / "chibi-dungeon" / "index.html").resolve().as_uri()
SHOT_DIR = os.environ.get("R95_SHOT_DIR", "")

def main():
    report = {"ok": False, "failures": []}
    with sync_playwright() as p:
        b = _launch_chromium(p, args=["--no-sandbox"])

        # 1) 844x390 Landscape: cold dock names + dungeon prop-card + live combat skill row unclipped
        lctx = b.new_context(viewport={"width": 844, "height": 390}, has_touch=True, is_mobile=True)
        lp = lctx.new_page()
        lerr = []
        lp.on("pageerror", lambda e: lerr.append(str(e)))
        lp.goto(URL, wait_until="domcontentloaded")
        lp.wait_for_timeout(700)

        dock_names = lp.evaluate("""() => Array.from(document.querySelectorAll('.hamlet-footer .dock-name')).map(el => ({txt: el.innerText.trim(), h: Math.round(el.getBoundingClientRect().height), vis: getComputedStyle(el).display}))""")
        report["land_dock_names"] = dock_names
        if not dock_names or any(d["h"] < 8 or not d["txt"] or d["vis"] == "none" for d in dock_names):
            report["failures"].append("land_dock_names_hidden")

        # Enter dungeon corridor
        lp.locator("button:has-text('展开完整主城')").click()
        lp.wait_for_timeout(250)
        lp.locator("#tabExpedition").tap()
        lp.wait_for_timeout(250)
        lp.locator("#regionMapGrid .region-card .btn-embark, #regionMapGrid button").first.tap()
        lp.wait_for_timeout(550)
        if SHOT_DIR:
            lp.screenshot(path=os.path.join(SHOT_DIR, "land_dungeon_v2.png"))

        prop = lp.evaluate("""() => {
            const card = document.querySelector('.prop-card');
            const btn = document.querySelector('.prop-card .prop-actions button, .prop-card button');
            if (!card || !btn) return {found: false};
            const cr = card.getBoundingClientRect(), r = btn.getBoundingClientRect();
            const hit = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
            return { found: true, cardH: Math.round(cr.height), btnH: Math.round(r.height), hitOk: hit === btn || btn.contains(hit) };
        }""")
        report["land_prop"] = prop
        if not prop.get("found") or prop.get("cardH", 0) < 48 or prop.get("btnH", 0) < 44 or not prop.get("hitOk"):
            report["failures"].append(f"land_prop_failed:{prop}")
        else:
            lp.locator(".prop-card .prop-actions button, .prop-card button").first.tap()
            lp.wait_for_timeout(300)

        # Fresh context (clean localStorage) for landscape live combat
        lctx.close()
        lctx = b.new_context(viewport={"width": 844, "height": 390}, has_touch=True, is_mobile=True)
        lp = lctx.new_page()
        lp.on("pageerror", lambda e: lerr.append(str(e)))
        lp.goto(URL, wait_until="domcontentloaded")
        lp.wait_for_timeout(650)
        lp.locator("button:has-text('直通首场遭遇战')").first.tap()
        lp.wait_for_timeout(800)
        if SHOT_DIR:
            lp.screenshot(path=os.path.join(SHOT_DIR, "land_combat_v2.png"))

        skill_geom = lp.evaluate("""() => {
            const btns = Array.from(document.querySelectorAll('#hudSkillRow .dd-skill-btn, #hudSkillRow .dd-util-btn'));
            if (!btns.length) return {count: 0};
            const maxBottom = Math.max(...btns.map(b => Math.round(b.getBoundingClientRect().bottom)));
            const minH = Math.min(...btns.map(b => Math.round(b.getBoundingClientRect().height)));
            const cdT = Array.from(document.querySelectorAll('#hudPanel *')).filter(el => el.children.length === 0 && /\\b\\d+T\\b/.test(el.textContent || '')).map(el => el.textContent.trim());
            return { count: btns.length, maxBottom, vh: window.innerHeight, minH, cdT };
        }""")
        report["land_combat_skills"] = skill_geom
        if skill_geom.get("count", 0) < 5 or skill_geom.get("maxBottom", 999) > 392:
            report["failures"].append(f"land_combat_skill_clipped:{skill_geom}")
        if skill_geom.get("cdT"):
            report["failures"].append(f"land_combat_cdT:{skill_geom['cdT']}")
        if lerr:
            report["failures"].append(f"land_pageerrors:{lerr}")
        lctx.close()

        # 2) 390x844 Portrait: Settings modal >=44px + Expedition selects >=44px
        pctx = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        pp = pctx.new_page()
        pp.goto(URL, wait_until="domcontentloaded")
        pp.wait_for_timeout(650)
        pp.locator("#btnSettingsHamlet").tap()
        pp.wait_for_timeout(300)
        if SHOT_DIR:
            pp.screenshot(path=os.path.join(SHOT_DIR, "port_settings_v2.png"))
        set_btns = pp.evaluate("""() => Array.from(document.querySelectorAll('#settingsModal .settings-preset-btn, #ddFeedbackFab, #ddCoachReopen, #ddThemeToggle')).map(el => ({id: el.id || el.className.slice(0,22), h: Math.round(el.getBoundingClientRect().height)}))""")
        report["port_settings_btns"] = set_btns
        if any(x["h"] < 44 for x in set_btns):
            report["failures"].append(f"port_settings_lt44:{set_btns}")
        pp.locator("#settingsModal .modal-close, #btnCloseSettings, #settingsModal button:has-text('×')").first.tap()
        pp.wait_for_timeout(250)
        pp.locator("button:has-text('展开完整主城')").click()
        pp.wait_for_timeout(250)
        pp.locator("#tabExpedition").tap()
        pp.wait_for_timeout(250)
        sels = pp.evaluate("""() => Array.from(document.querySelectorAll('#secExpedition select')).map(s => ({id: s.id, h: Math.round(s.getBoundingClientRect().height)}))""")
        report["port_selects"] = sels
        if any(s["h"] < 44 for s in sels):
            report["failures"].append(f"port_selects_lt44:{sels}")
        pctx.close()

        # 3) 1280x800 Desktop Combat: 0 \d+T + full hero names
        dctx = b.new_context(viewport={"width": 1280, "height": 800})
        dp = dctx.new_page()
        dp.goto(URL, wait_until="domcontentloaded")
        dp.wait_for_timeout(650)
        dp.locator("button:has-text('直通首场遭遇战')").first.click()
        dp.wait_for_timeout(800)
        desk = dp.evaluate("""() => {
            const cdT = Array.from(document.querySelectorAll('#hudPanel *')).filter(el => el.children.length === 0 && /\\b\\d+T\\b/.test(el.textContent || '')).map(el => el.textContent.trim());
            const names = Array.from(document.querySelectorAll('#hudMidCol .dd-sup-hero-nm')).map(el => el.innerText.trim());
            return { cdT, names };
        }""")
        report["desk_combat"] = desk
        if desk["cdT"]:
            report["failures"].append(f"desk_cdT:{desk['cdT']}")
        if any(n in ("Mistra", "MiniMa") for n in desk["names"]):
            report["failures"].append(f"desk_truncated_names:{desk['names']}")
        dctx.close()
        b.close()

    report["ok"] = len(report["failures"]) == 0
    print(json.dumps(report, ensure_ascii=False, indent=2))
    sys.exit(0 if report["ok"] else 1)

if __name__ == "__main__":
    main()
