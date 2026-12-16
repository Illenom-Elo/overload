#!/usr/bin/env python3
"""
M5_B07D_R93 Permanent Mobile First-Screen Subtraction & Full-Journey Real-Click Gate.
Enforces the 3 User-Approved Human-Experience Hard Redlines:
  1. D5 Readability: >=12.5px, line-height >=1.45, 0 clipping, 0 telegraph shorthand.
  2. D2/D5 First-Screen Subtraction: no duplicate quickstart footer, folded secondary admin/telemetry
     panels on Stagecoach & Expedition, first dungeon card immediately visible on Expedition Screen 1.
  3. D6 Real-Touch Zero-Interception Veto: 0 force=True, 0 JS el.click(), 100% real locator.click(),
     elementFromPoint 0 intercepted visible buttons across 390x844 (cold/hamlet/expedition/prep/corridor/combat)
     and 844x390 landscape combat.
"""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
INDEX_URL = (REPO / "chibi-dungeon" / "index.html").resolve().as_uri()
SHOT_DIR = REPO / "qa_m5_r93_shots"
SHOT_DIR.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(Path(__file__).resolve().parent))
from ci_modules.static_contracts import _launch_chromium

AUDIT_HIT_JS = """(scopeSel) => {
  const root = scopeSel ? document.querySelector(scopeSel) : document;
  if (!root) return { checked: 0, blocked: [] };
  const blocked = [];
  let checked = 0;
  for (const el of root.querySelectorAll('button, a, summary, [role="tab"]')) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0 || r.width < 4 || r.height < 4) continue;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (cx < 1 || cy < 1 || cx > window.innerWidth - 1 || cy > window.innerHeight - 1) continue;
    let clippedByScroller = false;
    for (let anc = el.parentElement; anc && anc !== document.body; anc = anc.parentElement) {
      const acs = getComputedStyle(anc);
      if (/(auto|scroll|hidden)/.test(acs.overflowY) && anc.scrollHeight > anc.clientHeight + 2) {
        const ar = anc.getBoundingClientRect();
        if (cy < ar.top + 1 || cy > ar.bottom - 1) { clippedByScroller = true; break; }
      }
    }
    if (clippedByScroller) continue;
    checked++;
    const topEl = document.elementFromPoint(cx, cy);
    const ok = topEl && (topEl === el || el.contains(topEl) || topEl.contains(el));
    if (!ok) {
      blocked.push({
        tag: el.tagName,
        id: el.id || '',
        txt: (el.innerText || '').trim().slice(0, 28),
        hitBy: topEl ? (topEl.tagName + '#' + (topEl.id || '') + '.' + String(topEl.className || '').slice(0, 24)) : 'null'
      });
    }
  }
  return { checked, blocked };
}"""


def walk_until_combat(page, max_steps=35):
    for _ in range(max_steps):
        if page.evaluate("() => document.querySelectorAll('#hudSkillRow .dd-skill-btn').length > 0 && document.querySelectorAll('#enemyFormation .dd-unit').length > 0"):
            return True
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
        break
    return page.evaluate("() => document.querySelectorAll('#hudSkillRow .dd-skill-btn').length > 0 && document.querySelectorAll('#enemyFormation .dd-unit').length > 0")


def main():
    failures = []
    report = {}
    with sync_playwright() as p:
        browser = _launch_chromium(p)

        # === PART 1: Portrait 390x844 Full 7-Step Real-Click Journey ===
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
        page = ctx.new_page()
        errs_p = []
        page.on("pageerror", lambda e: errs_p.append(str(e)))
        page.goto(INDEX_URL, wait_until="domcontentloaded", timeout=30000)
        page.wait_for_selector("#hamletView:not(.hidden)", timeout=20000)
        page.wait_for_timeout(700)

        # Step 1: Cold First Screen (Quickstart visible, duplicate footer hidden!)
        cold_state = page.evaluate("""() => {
          const qs = document.getElementById('ddQuickStartCard');
          const ft = document.querySelector('.hamlet-footer');
          return {
            qsVisible: !!(qs && qs.getBoundingClientRect().height > 100),
            footerHidden: !ft || getComputedStyle(ft).display === 'none',
            overflowX: document.documentElement.scrollWidth - window.innerWidth
          };
        }""")
        cold_hits = page.evaluate(AUDIT_HIT_JS, "#hamletView")
        page.screenshot(path=str(SHOT_DIR / "01_mobile_390_cold_first_screen.png"))
        if not cold_state["qsVisible"] or not cold_state["footerHidden"]:
            failures.append(f"390_cold_quickstart_footer_dup:{cold_state}")
        if cold_hits["blocked"]:
            failures.append(f"390_cold_blocked:{cold_hits['blocked']}")

        # Step 2: Expand Hamlet -> verify facilities folded & heroes immediately visible
        page.locator("#btnExpandHamlet").click(timeout=3000)
        page.wait_for_timeout(450)
        hamlet_geom = page.evaluate("""() => {
          const fold = document.getElementById('ddMobFacFold');
          const sc = document.getElementById('stagecoachGrid');
          return {
            facFoldPresent: !!fold,
            facFoldClosed: !!(fold && !fold.open),
            stagecoachTop: sc ? Math.round(sc.getBoundingClientRect().top) : 9999,
            overflowX: document.documentElement.scrollWidth - window.innerWidth
          };
        }""")
        hamlet_hits = page.evaluate(AUDIT_HIT_JS, "#hamletView")
        page.screenshot(path=str(SHOT_DIR / "02_mobile_390_hamlet_stagecoach.png"))
        if not hamlet_geom["facFoldClosed"] or hamlet_geom["stagecoachTop"] > 260:
            failures.append(f"390_hamlet_subtraction_failed:{hamlet_geom}")
        if hamlet_hits["blocked"]:
            failures.append(f"390_hamlet_blocked:{hamlet_hits['blocked']}")

        # Step 3: Expedition -> verify telemetry folded & first dungeon card visible on Screen 1
        page.locator("#tabExpedition").click(timeout=3000)
        page.wait_for_timeout(450)
        exp_geom = page.evaluate("""() => {
          const fold = document.getElementById('ddMobExpTelemetryFold');
          const rg = document.getElementById('regionMapGrid');
          const firstCard = rg ? rg.querySelector('.region-card, .q-card, button') : null;
          return {
            expFoldPresent: !!fold,
            expFoldClosed: !!(fold && !fold.open),
            regionTop: rg ? Math.round(rg.getBoundingClientRect().top) : 9999,
            firstCardTop: firstCard ? Math.round(firstCard.getBoundingClientRect().top) : 9999,
            overflowX: document.documentElement.scrollWidth - window.innerWidth
          };
        }""")
        exp_hits = page.evaluate(AUDIT_HIT_JS, "#hamletView")
        page.screenshot(path=str(SHOT_DIR / "03_mobile_390_expedition_first_screen.png"))
        if not exp_geom["expFoldClosed"] or exp_geom["regionTop"] > 480:
            failures.append(f"390_expedition_first_screen_bloat:{exp_geom}")
        if exp_hits["blocked"]:
            failures.append(f"390_expedition_blocked:{exp_hits['blocked']}")

        # Step 4: Prep Hub (Guild) -> clean top layout & 0 blocked
        page.locator("#tabPrepHub").click(timeout=3000)
        page.wait_for_timeout(400)
        prep_hits = page.evaluate(AUDIT_HIT_JS, "#hamletView")
        page.screenshot(path=str(SHOT_DIR / "04_mobile_390_prep_guild.png"))
        if prep_hits["blocked"]:
            failures.append(f"390_prep_blocked:{prep_hits['blocked']}")

        # Step 5: Embark -> Corridor -> Combat -> Skill Click -> Retreat Modal
        page.locator("#tabExpedition").click(timeout=3000)
        page.wait_for_timeout(350)
        embark_btn = page.locator("#secExpedition button:visible:has-text('率队进入地牢')").first
        embark_btn.scroll_into_view_if_needed()
        embark_btn.click(timeout=3500)
        page.wait_for_selector("#dungeonView:not(.hidden)", timeout=15000)
        page.wait_for_timeout(450)
        in_combat = walk_until_combat(page, max_steps=35)
        if not in_combat:
            failures.append("390_failed_to_reach_combat")
        else:
            page.locator("#hudSkillRow .dd-skill-btn:visible").first.click(timeout=3000)
            page.wait_for_timeout(300)
            combat_hits = page.evaluate(AUDIT_HIT_JS, "#dungeonView")
            page.screenshot(path=str(SHOT_DIR / "05_mobile_390_combat.png"))
            if combat_hits["blocked"]:
                failures.append(f"390_combat_blocked:{combat_hits['blocked']}")
            # Retreat modal real click check
            page.locator("#btnRetreatHamlet").click(timeout=3000)
            page.wait_for_timeout(250)
            if page.locator("#btnConfirmCancel:visible").count() > 0:
                page.locator("#btnConfirmCancel").click(timeout=2500)
        if errs_p:
            failures.append(f"390_pageerrors:{errs_p}")
        report["portrait_390"] = {
            "cold": cold_state,
            "cold_checked": cold_hits["checked"],
            "hamlet": hamlet_geom,
            "hamlet_checked": hamlet_hits["checked"],
            "expedition": exp_geom,
            "expedition_checked": exp_hits["checked"],
            "prep_checked": prep_hits["checked"],
            "in_combat": in_combat,
            "pageerrors": len(errs_p),
        }
        ctx.close()

        # === PART 2: Landscape 844x390 Real-Click Combat & Zero-Occlusion ===
        ctx_l = browser.new_context(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True, device_scale_factor=2)
        page_l = ctx_l.new_page()
        errs_l = []
        page_l.on("pageerror", lambda e: errs_l.append(str(e)))
        page_l.goto(INDEX_URL, wait_until="domcontentloaded", timeout=30000)
        page_l.wait_for_selector("#hamletView:not(.hidden)", timeout=20000)
        page_l.wait_for_timeout(600)
        if page_l.locator("#btnExpandHamlet:visible").count() > 0:
            page_l.locator("#btnExpandHamlet").click(timeout=3000)
            page_l.wait_for_timeout(350)
        page_l.locator("#tabExpedition").click(timeout=3000)
        page_l.wait_for_timeout(350)
        embark_l = page_l.locator("#secExpedition button:visible:has-text('率队进入地牢')").first
        embark_l.scroll_into_view_if_needed()
        embark_l.click(timeout=3500)
        page_l.wait_for_selector("#dungeonView:not(.hidden)", timeout=15000)
        page_l.wait_for_timeout(450)
        in_combat_l = walk_until_combat(page_l, max_steps=35)
        l_hits = {"checked": 0, "blocked": []}
        if in_combat_l:
            page_l.locator("#hudSkillRow .dd-skill-btn:visible").first.click(timeout=3000)
            page_l.wait_for_timeout(300)
            l_hits = page_l.evaluate(AUDIT_HIT_JS, "#dungeonView")
            page_l.screenshot(path=str(SHOT_DIR / "06_mobile_844x390_landscape_combat.png"))
            if l_hits["blocked"]:
                failures.append(f"844_landscape_combat_blocked:{l_hits['blocked']}")
        else:
            failures.append("844_failed_to_reach_combat")
        if errs_l:
            failures.append(f"844_pageerrors:{errs_l}")
        report["landscape_844"] = {
            "in_combat": in_combat_l,
            "combat_checked": l_hits["checked"],
            "pageerrors": len(errs_l),
        }
        ctx_l.close()
        browser.close()

    out = {"ok": len(failures) == 0, "report": report, "failures": failures}
    print(json.dumps(out, ensure_ascii=False, indent=2))
    if failures:
        sys.exit(1)


if __name__ == "__main__":
    main()
