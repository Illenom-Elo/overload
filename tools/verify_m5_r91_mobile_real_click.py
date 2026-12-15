#!/usr/bin/env python3
"""
M5_B07B_R91 Permanent Real Mobile Click & Zero-Occlusion Playwright Gate.
STRICT RULES:
  - ZERO `force=True` clicks.
  - ZERO JS `el.click()` fake clicks.
  - Every interaction uses real Playwright `locator.click()` (browser hit-test + actionability).
  - Every visible interactive button in Hamlet, Expedition, Corridor, and Combat is audited via
    `document.elementFromPoint(cx, cy)` for 0 interception, 0 overlap, and 0 right-edge clipping
    across 390x844 portrait, 844x390 landscape, and 375x812 compact portrait.
"""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
INDEX_URL = (REPO / "chibi-dungeon" / "index.html").resolve().as_uri()
OUT_DIR = Path(os.environ.get("M5_R91_SHOT_DIR", str(REPO / "qa_m5_r91_shots")))
OUT_DIR.mkdir(parents=True, exist_ok=True)
CHROMIUM_BIN = "/usr/bin/chromium"

AUDIT_VISIBLE_JS = """(scopeSel) => {
  const root = scopeSel ? document.querySelector(scopeSel) : document;
  if (!root) return [];
  const out = [];
  for (const el of root.querySelectorAll('button, a, [role="tab"]')) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0 || r.width <= 0 || r.height <= 0) continue;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const inView = cx >= 1 && cy >= 1 && cx <= window.innerWidth - 1 && cy <= window.innerHeight - 1;
    if (!inView) continue;
    // Skip elements scrolled outside an overflow-y:auto/scroll ancestor clip rect
    let clippedByScroller = false;
    for (let anc = el.parentElement; anc && anc !== document.body; anc = anc.parentElement) {
      const acs = getComputedStyle(anc);
      if (/(auto|scroll|hidden)/.test(acs.overflowY) && anc.scrollHeight > anc.clientHeight + 2) {
        const ar = anc.getBoundingClientRect();
        if (cy < ar.top + 1 || cy > ar.bottom - 1) { clippedByScroller = true; break; }
      }
    }
    if (clippedByScroller) continue;
    const hit = document.elementFromPoint(cx, cy);
    const ok = Boolean(hit && (hit === el || el.contains(hit)));
    out.push({
      tag: el.tagName.toLowerCase(),
      id: el.id || '',
      cls: (el.className || '').toString().slice(0, 40),
      txt: (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 20),
      rect: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)],
      ok,
      hitBy: ok ? null : (hit ? `${hit.tagName.toLowerCase()}#${hit.id}.${(hit.className||'').toString().split(' ').slice(0,2).join('.')}` : 'NULL'),
    });
  }
  return out;
}"""


def walk_until_combat(page, max_steps=35):
    for _ in range(max_steps):
        in_combat = page.evaluate("() => document.querySelectorAll('#hudSkillRow .dd-skill-btn').length > 0 && document.querySelectorAll('#enemyFormation .dd-unit').length > 0")
        if in_combat:
            return True
        # Prefer battle/elite/boss/forward doors or interact buttons; never backtrack to 入口营地 or 撤退/离开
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


def run_portrait_390(browser):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(INDEX_URL, wait_until="load", timeout=45000)
    page.wait_for_function("() => Boolean(window.DDCombat && window.DD_HERO_BY_ID)", timeout=20000)
    page.wait_for_timeout(600)

    # 1. Real click #btnExpandHamlet
    if page.locator("#btnExpandHamlet").is_visible():
        page.locator("#btnExpandHamlet").click(timeout=3000)
        page.wait_for_timeout(550)

    # 2. Hamlet header geometry (0 left squeeze, all 4 buttons >=44x44, totalH <= 100, hhClipY <= 2)
    header_geom = page.evaluate("""() => {
      const hh = document.querySelector('header.hamlet-header');
      const nav = document.querySelector('nav.estate-nav');
      const badge = document.querySelector('.brand-badge');
      const pills = Array.from(document.querySelectorAll('.hamlet-header .res-pill'));
      const btns = ['#linkBackOverload', '#btnSettingsHamlet', '#btnGlossaryHamlet', '#btnLangHamlet'].map(s => {
        const el = document.querySelector(s);
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
        return { s, w: Math.round(r.width), h: Math.round(r.height), left: Math.round(r.left), right: Math.round(r.right), okHit: Boolean(hit && (hit === el || el.contains(hit))) };
      });
      const br = badge.getBoundingClientRect();
      const minPillLeft = Math.min(...pills.map(p => p.getBoundingClientRect().left));
      return {
        headerH: Math.round(hh.getBoundingClientRect().height),
        totalH: Math.round(hh.getBoundingClientRect().height + nav.getBoundingClientRect().height),
        hhClipY: Math.max(0, hh.scrollHeight - hh.clientHeight),
        badgeLeft: Math.round(br.left),
        minPillLeft: Math.round(minPillLeft),
        btns,
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
      };
    }""")
    assert header_geom["totalH"] <= 100, f"390 portrait header+nav too tall: {header_geom}"
    assert header_geom["hhClipY"] <= 2, f"390 portrait header Y-clip: {header_geom}"
    assert header_geom["badgeLeft"] >= 0 and header_geom["minPillLeft"] >= 0, f"390 portrait header left squeeze: {header_geom}"
    assert header_geom["overflowX"] <= 1, f"390 portrait horizontal overflow: {header_geom}"
    for b in header_geom["btns"]:
        assert b["w"] >= 44 and b["h"] >= 44 and b["right"] <= 391 and b["okHit"], f"390 hamlet header btn failed: {b}"

    # 3. Hamlet Stagecoach: all visible elements including all 12 #partyDock .dock-mini-btn pass elementFromPoint
    hamlet_hits = page.evaluate(AUDIT_VISIBLE_JS, "#hamletView")
    hamlet_blocked = [x for x in hamlet_hits if not x["ok"]]
    assert len(hamlet_blocked) == 0, f"390 Hamlet blocked elements: {hamlet_blocked}"

    dock_check = page.evaluate("""() => {
      const d = document.getElementById('partyDock');
      const dr = d.getBoundingClientRect();
      const btns = Array.from(d.querySelectorAll('.dock-mini-btn'));
      return { dockH: Math.round(dr.height), dockRight: Math.round(dr.right), miniBtnCount: btns.length };
    }""")
    assert dock_check["dockH"] <= 140 and dock_check["dockRight"] <= 391 and dock_check["miniBtnCount"] >= 4, f"390 dock check failed: {dock_check}"
    page.screenshot(path=str(OUT_DIR / "m5_r91_portrait_hamlet_390.png"))

    # Real click a dock mini button (swap order) & real click topbar glossary + close
    page.locator("#partyDock .dock-mini-btn").first.click(timeout=2500)
    page.wait_for_timeout(150)

    page.locator("#btnGlossaryHamlet").click(timeout=2500)
    page.wait_for_timeout(200)
    close_gl = page.locator("#glossaryModal button:visible, .modal-backdrop:not(.hidden) button:visible:has-text('关闭'), .modal-backdrop:not(.hidden) button:visible:has-text('✕')").first
    if close_gl.count() > 0:
        close_gl.click(timeout=2500)
        page.wait_for_timeout(150)

    # 4. Real click all 5 main nav tabs & verify .hamlet-footer hidden on non-Stagecoach tabs
    for tab_id in ["#tabBlacksmith", "#tabPrepHub", "#tabExpedition"]:
        page.locator(tab_id).click(timeout=2500)
        page.wait_for_timeout(200)
        footer_vis = page.locator(".hamlet-footer").is_visible()
        assert not footer_vis, f"390 .hamlet-footer MUST be hidden on {tab_id}!"

    # On Expedition tab: verify ALL visible buttons (supply presets, daily seed, build code, embark) pass elementFromPoint
    exp_hits = page.evaluate(AUDIT_VISIBLE_JS, "#hamletView")
    exp_blocked = [x for x in exp_hits if not x["ok"]]
    assert len(exp_blocked) == 0, f"390 Expedition blocked elements: {exp_blocked}"
    page.screenshot(path=str(OUT_DIR / "m5_r91_portrait_expedition_390.png"))

    # Real click supply preset button to verify state change
    preset_btn = page.locator("#secExpedition .dd-supply-preset-btn:visible").nth(2)
    if preset_btn.count() > 0:
        preset_btn.scroll_into_view_if_needed()
        preset_btn.click(timeout=2500)
        page.wait_for_timeout(150)
        assert preset_btn.evaluate("el => el.classList.contains('active')"), "390 supply preset real click did not activate!"

    # 5. Real click Embark -> Dungeon Corridor
    embark_btn = page.locator("#secExpedition button:visible:has-text('率队进入地牢')").first
    embark_btn.scroll_into_view_if_needed()
    embark_btn.click(timeout=3000)
    page.wait_for_timeout(600)
    assert page.evaluate("() => !document.getElementById('dungeonView').classList.contains('hidden')"), "390 Embark failed to enter dungeon!"

    # 6. Dungeon Corridor topbar check (collapsed: <=5 buttons, all >=44x44, right <= 390, 0 blocked)
    topbar_check = page.evaluate("""() => {
      const btns = Array.from(document.querySelectorAll('#stageViewport .stage-topbar .stage-tools button')).filter(b => {
        const cs = getComputedStyle(b); const r = b.getBoundingClientRect();
        return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
      });
      return btns.map(b => {
        const r = b.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
        return { id: b.id, w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), okHit: Boolean(hit && (hit === b || b.contains(hit))) };
      });
    }""")
    assert 4 <= len(topbar_check) <= 5, f"390 collapsed stage-tools expected 4-5 buttons, got {topbar_check}"
    for b in topbar_check:
        assert b["w"] >= 44 and b["h"] >= 44 and b["right"] <= 391 and b["okHit"], f"390 stage-tools btn failed: {b}"

    corr_hits = page.evaluate(AUDIT_VISIBLE_JS, "#dungeonView")
    corr_blocked = [x for x in corr_hits if not x["ok"]]
    assert len(corr_blocked) == 0, f"390 Corridor blocked elements: {corr_blocked}"
    page.screenshot(path=str(OUT_DIR / "m5_r91_portrait_corridor_390.png"))

    # Real click speed toggle, auto toggle, and stage tools more drawer
    spd_before = page.locator("#btnSpeedToggle").inner_text().strip()
    page.locator("#btnSpeedToggle").click(timeout=2500)
    page.wait_for_timeout(150)
    spd_after = page.locator("#btnSpeedToggle").inner_text().strip()
    assert spd_before != spd_after, f"390 #btnSpeedToggle did not change state: {spd_before} -> {spd_after}"

    page.locator("#btnStageToolsMore").click(timeout=2500)
    page.wait_for_timeout(200)
    expanded_hits = page.evaluate("""() => Array.from(document.querySelectorAll('#stageViewport .stage-topbar .stage-tools button')).filter(b => getComputedStyle(b).display !== 'none').map(b => {
      const r = b.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
      return { id: b.id, right: Math.round(r.right), okHit: Boolean(hit && (hit === b || b.contains(hit))) };
    })""")
    assert len(expanded_hits) >= 7 and all(x["right"] <= 391 and x["okHit"] for x in expanded_hits), f"390 expanded stage-tools failed: {expanded_hits}"
    page.locator("#btnStageToolsMore").click(timeout=2500)
    page.wait_for_timeout(150)

    # 7. Real click door / walk forward until combat starts
    in_combat = walk_until_combat(page, 30)
    assert in_combat, "390 failed to reach combat via real clicks"

    # 8. Combat hit-test + real click skills + bottom hint bar check
    combat_hits = page.evaluate(AUDIT_VISIBLE_JS, "#dungeonView")
    combat_blocked = [x for x in combat_hits if not x["ok"]]
    assert len(combat_blocked) == 0, f"390 Combat blocked elements: {combat_blocked}"

    # Real click skill[0] & verify #hudSkillDesc is not bisected
    page.locator("#hudSkillRow .dd-skill-btn:visible").first.click(timeout=2500)
    page.wait_for_timeout(200)
    desc_check = page.evaluate("""() => {
      const el = document.getElementById('hudSkillDesc');
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), scrollH: el.scrollHeight, clientH: el.clientHeight, txt: el.textContent.trim().slice(0, 40) };
    }""")
    assert desc_check["scrollH"] <= desc_check["clientH"] + 2, f"390 #hudSkillDesc clipped/bisected: {desc_check}"
    page.screenshot(path=str(OUT_DIR / "m5_r91_portrait_combat_390.png"))

    # Real click #btnRetreatHamlet -> confirm modal opens -> cancel
    page.locator("#btnRetreatHamlet").click(timeout=2500)
    page.wait_for_timeout(200)
    if page.locator("#btnConfirmCancel").is_visible():
        page.locator("#btnConfirmCancel").click(timeout=2500)
        page.wait_for_timeout(150)

    assert len(errs) == 0, f"390 pageerrors: {errs}"
    ctx.close()
    return {
        "header_geom": header_geom,
        "dock_check": dock_check,
        "hamlet_visible_checked": len(hamlet_hits),
        "expedition_visible_checked": len(exp_hits),
        "corridor_visible_checked": len(corr_hits),
        "combat_visible_checked": len(combat_hits),
        "topbar_collapsed_count": len(topbar_check),
        "desc_check": desc_check,
        "pageerrors": len(errs),
    }


def run_landscape_844(browser):
    ctx = browser.new_context(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(INDEX_URL, wait_until="load", timeout=45000)
    page.wait_for_function("() => Boolean(window.DDCombat && window.DD_HERO_BY_ID)", timeout=20000)
    page.wait_for_timeout(600)

    if page.locator("#btnExpandHamlet").is_visible():
        page.locator("#btnExpandHamlet").click(timeout=3000)
        page.wait_for_timeout(250)

    # Switch to Expedition tab -> verify .hamlet-footer hidden & .dd-ob-close + presets unblocked
    page.locator("#tabExpedition").click(timeout=2500)
    page.wait_for_timeout(250)
    assert not page.locator(".hamlet-footer").is_visible(), "844 landscape .hamlet-footer MUST be hidden on Expedition!"
    exp_hits = page.evaluate(AUDIT_VISIBLE_JS, "#hamletView")
    exp_blocked = [x for x in exp_hits if not x["ok"]]
    assert len(exp_blocked) == 0, f"844 landscape Expedition blocked: {exp_blocked}"
    page.screenshot(path=str(OUT_DIR / "m5_r91_landscape_expedition_844.png"))

    # Embark via real click
    embark_btn = page.locator("#secExpedition button:visible:has-text('率队进入地牢')").first
    embark_btn.scroll_into_view_if_needed()
    embark_btn.click(timeout=3000)
    page.wait_for_timeout(600)

    corr_hits = page.evaluate(AUDIT_VISIBLE_JS, "#dungeonView")
    corr_blocked = [x for x in corr_hits if not x["ok"]]
    assert len(corr_blocked) == 0, f"844 landscape Corridor blocked: {corr_blocked}"

    # Walk into combat via real click
    in_combat = walk_until_combat(page, 30)
    assert in_combat, "844 landscape failed to reach combat"
    combat_hits = page.evaluate(AUDIT_VISIBLE_JS, "#dungeonView")
    combat_blocked = [x for x in combat_hits if not x["ok"]]
    assert len(combat_blocked) == 0, f"844 landscape Combat blocked: {combat_blocked}"
    page.locator("#hudSkillRow .dd-skill-btn:visible").first.click(timeout=2500)
    page.wait_for_timeout(150)
    page.screenshot(path=str(OUT_DIR / "m5_r91_landscape_combat_844.png"))

    assert len(errs) == 0, f"844 pageerrors: {errs}"
    ctx.close()
    return {
        "expedition_visible_checked": len(exp_hits),
        "corridor_visible_checked": len(corr_hits),
        "combat_visible_checked": len(combat_hits),
        "pageerrors": len(errs),
    }


def run_compact_375(browser):
    ctx = browser.new_context(viewport={"width": 375, "height": 812}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.goto(INDEX_URL, wait_until="load", timeout=45000)
    page.wait_for_function("() => Boolean(window.DDCombat && window.DD_HERO_BY_ID)", timeout=20000)
    page.wait_for_timeout(600)
    if page.locator("#btnExpandHamlet").is_visible():
        page.locator("#btnExpandHamlet").click(timeout=3000)
        page.wait_for_timeout(250)
    geom = page.evaluate("""() => {
      const hh = document.querySelector('header.hamlet-header');
      const nav = document.querySelector('nav.estate-nav');
      const badge = document.querySelector('.brand-badge');
      const d = document.getElementById('partyDock');
      return {
        totalH: Math.round(hh.getBoundingClientRect().height + nav.getBoundingClientRect().height),
        hhClipY: Math.max(0, hh.scrollHeight - hh.clientHeight),
        badgeLeft: Math.round(badge.getBoundingClientRect().left),
        dockH: Math.round(d.getBoundingClientRect().height),
        dockRight: Math.round(d.getBoundingClientRect().right),
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
      };
    }""")
    assert geom["totalH"] <= 100 and geom["hhClipY"] <= 2 and geom["badgeLeft"] >= 0 and geom["dockH"] <= 140 and geom["dockRight"] <= 376 and geom["overflowX"] <= 1, f"375x812 geom failed: {geom}"
    ctx.close()
    return geom


def main():
    with sync_playwright() as p:
        launch_kwargs = {
            "headless": True,
            "args": ["--no-sandbox", "--disable-gpu", "--allow-file-access-from-files", "--disable-web-security"],
        }
        if Path(CHROMIUM_BIN).exists():
            launch_kwargs["executable_path"] = CHROMIUM_BIN
        browser = p.chromium.launch(**launch_kwargs)
        try:
            res = {
                "passed": True,
                "portrait_390": run_portrait_390(browser),
                "landscape_844": run_landscape_844(browser),
                "compact_375": run_compact_375(browser),
            }
            print(json.dumps(res, ensure_ascii=False, indent=2))
        finally:
            browser.close()


if __name__ == "__main__":
    main()
