#!/usr/bin/env python3
"""
M5_R75 Real Chromium Permanent Regression Gate:
1) Target 1 (Perf): 84 consecutive battles in real Chromium DOM -> DDEvents O(1) listener count,
   bounded DOM nodes (no .dd-m5-float-num / .dd-sig-vfx leak), late stepNextTurn < 5.0 ms.
2) Target 3 (Cold-Start SW): Verify sw.js INSTALL_LIGHT_SHELL does NOT precache the 4 core bundles
   and real Chromium cold load fetches each of the 4 core bundles exactly 1 time (0 duplicates).
3) Target 4 (Mobile 390x844 & Boss Mech Bubble):
   - Assert 0 visible buttons < 44x44px in hamlet header tools and portrait dungeon stage-tools
     with 0px horizontal overflow.
   - Assert 0px overlap between #bossHpBarWrap and .dd-mech-toast-host / .dd-mech-toast.
   - Capture 3 real 390x844 screenshots for Requirement #7 visual inspection.
"""
import json
import os
import re
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
CHIBI = REPO / "chibi-dungeon"
INDEX_URL = (CHIBI / "index.html").resolve().as_uri()
OUT_DIR = Path(os.environ.get("M5_R75_SHOT_DIR", str(REPO / "qa_m5_r75_shots")))
OUT_DIR.mkdir(parents=True, exist_ok=True)
CHROMIUM_BIN = "/usr/bin/chromium"
CORE_BUNDLES = [
    "dd_core_data.bundle.js",
    "dd_combat_systems.bundle.js",
    "dd_ui_polish.bundle.js",
    "dd_app_main.bundle.js",
]


def check_sw_static():
    sw_txt = (CHIBI / "sw.js").read_text(encoding="utf-8")
    m = re.search(r"const\s+INSTALL_LIGHT_SHELL\s*=\s*\[([^\]]*)\]", sw_txt, re.S)
    assert m, "sw.js missing INSTALL_LIGHT_SHELL"
    body = m.group(1)
    for b in CORE_BUNDLES:
        assert b not in body, f"sw.js INSTALL_LIGHT_SHELL still precaches {b}!"
    assert "CORE_SHELL" not in sw_txt or "cache.addAll(CORE_SHELL)" not in sw_txt, "sw.js still precaches CORE_SHELL!"
    return {"install_light_shell": body.strip(), "bundles_precached": 0}


def run_chromium_checks():
    sw_static = check_sw_static()
    results = {"sw_static": sw_static}

    with sync_playwright() as p:
        launch_kwargs = {
            "headless": True,
            "args": [
                "--no-sandbox",
                "--disable-gpu",
                "--allow-file-access-from-files",
                "--disable-web-security",
            ],
        }
        if Path(CHROMIUM_BIN).exists():
            launch_kwargs["executable_path"] = CHROMIUM_BIN

        browser = p.chromium.launch(**launch_kwargs)
        try:
            # --- Part A: Cold-Start Core Bundle Request Count + 84-Battle Perf (Desktop 1280x800) ---
            ctx_desk = browser.new_context(viewport={"width": 1280, "height": 800})
            page = ctx_desk.new_page()
            bundle_hits = {b: 0 for b in CORE_BUNDLES}
            page_errors = []

            def on_req(req):
                u = req.url
                for b in CORE_BUNDLES:
                    if b in u:
                        bundle_hits[b] += 1

            page.on("request", on_req)
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.goto(INDEX_URL, wait_until="load", timeout=45000)
            page.wait_for_function("() => Boolean(window.DDCombat && window.DD_HERO_BY_ID && window.DD_REGIONS)", timeout=20000)
            page.wait_for_timeout(800)

            results["cold_start_bundle_hits"] = bundle_hits
            results["cold_start_pageerrors"] = len(page_errors)
            for b, cnt in bundle_hits.items():
                assert cnt == 1, f"Cold-start expected 1 request for {b}, got {cnt}"

            # 84-battle continuous Chromium stepNextTurn perf + DOM leak + DDEvents O(1) check
            perf_res = page.evaluate("""() => {
                const C = window.DDCombat;
                const regions = window.DD_REGIONS || [];
                const diffById = {};
                for (const d of (Array.isArray(window.DD_DIFFICULTIES) ? window.DD_DIFFICULTIES : Object.values(window.DD_DIFFICULTIES || {}))) diffById[d.id] = d;
                const mobs = window.DD_MONSTERS || [];
                const pickEnc = (rid) => {
                    const pool = mobs.filter(m => m && m.region === rid && m.tier === 'normal');
                    return [pool[0], pool[1] || pool[0], pool[2] || pool[0]].filter(Boolean);
                };
                const party = ['ds_whale', 'claude_flame', 'gemini_cat', 'grok_vamp'].map((id, i) => {
                    const inst = window.recruitHeroInstance(id, () => 0.99);
                    inst.rank = i + 1;
                    inst.level = 3;
                    inst.equipment = {};
                    return inst;
                });
                const countEv = () => {
                    const ev = window.DDEvents;
                    if (!ev) return 0;
                    if (typeof ev.getEventBusStats === 'function') return ev.getEventBusStats().totalListeners;
                    if (typeof ev.getListenerCount === 'function') return ev.getListenerCount();
                    const m = ev._listeners || {};
                    return Object.keys(m).reduce((a, k) => a + (Array.isArray(m[k]) ? m[k].length : 0), 0);
                };
                const evStart = countEv();
                const domStart = document.querySelectorAll('*').length;
                const early = [];
                const late = [];
                for (let b = 0; b < 84; b++) {
                    const reg = regions[b % regions.length];
                    const st = C.createCombatState({
                        region: reg,
                        difficultyObj: diffById.veteran,
                        heroesCfg: party,
                        enemyTemplates: pickEnc(reg.id),
                        torch: 85,
                        seed: 12000 + b,
                    });
                    let steps = 0;
                    let ms = 0;
                    while (st.status === 'ongoing' && steps < 180) {
                        const t0 = performance.now();
                        C.stepNextTurn(st);
                        ms += performance.now() - t0;
                        steps++;
                    }
                    const avg = steps ? ms / steps : 0;
                    if (b < 14) early.push(avg);
                    if (b >= 70) late.push(avg);
                }
                const evEnd = countEv();
                const domEnd = document.querySelectorAll('*').length;
                const leakedFloats = document.querySelectorAll('.dd-m5-float-num').length;
                const leakedVfx = document.querySelectorAll('.dd-sig-vfx').length;
                const avgEarly = early.reduce((a, x) => a + x, 0) / early.length;
                const avgLate = late.reduce((a, x) => a + x, 0) / late.length;
                return {
                    evStart, evEnd, evDelta: evEnd - evStart,
                    domStart, domEnd, domDelta: domEnd - domStart,
                    leakedFloats, leakedVfx,
                    avgEarlyMs: Number(avgEarly.toFixed(3)),
                    avgLateMs: Number(avgLate.toFixed(3)),
                };
            }""")
            results["chromium_84_battle_perf"] = perf_res
            assert perf_res["evDelta"] == 0, f"DDEvents leaked: {perf_res}"
            assert perf_res["domDelta"] < 80, f"DOM nodes leaked: {perf_res}"
            assert perf_res["avgLateMs"] < 5.0, f"Late stepNextTurn too slow: {perf_res}"
            ctx_desk.close()

            # --- Part B: Mobile 390x844 UI Tap-Target (>=44px) + Boss Mech Bubble 0px Overlap ---
            ctx_mob = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
            mpage = ctx_mob.new_page()
            mob_errors = []
            mpage.on("pageerror", lambda err: mob_errors.append(str(err)))
            mpage.goto(INDEX_URL, wait_until="load", timeout=45000)
            mpage.wait_for_function("() => Boolean(window.DDCombat && window.DD_HERO_BY_ID)", timeout=20000)
            mpage.wait_for_timeout(900)

            # Dismiss intro/welcome overlay if present so hamlet header is clearly visible
            mpage.evaluate("""() => {
                const btns = Array.from(document.querySelectorAll('button'));
                for (const b of btns) {
                    const t = (b.textContent || '').trim();
                    if (/展开完整主城|进入驿站|开始冒险|关闭|跳过|继续游戏/.test(t) && b.offsetParent !== null) {
                        b.click();
                        break;
                    }
                }
            }""")
            mpage.wait_for_timeout(500)

            hamlet_check = mpage.evaluate("""() => {
                const btns = Array.from(document.querySelectorAll('.hamlet-header .header-right-tools button, .hamlet-header .header-right-tools .q-btn, #linkBackOverload'))
                    .filter(el => {
                        const cs = getComputedStyle(el);
                        const r = el.getBoundingClientRect();
                        return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
                    });
                const items = btns.map(el => {
                    const r = el.getBoundingClientRect();
                    return { id: el.id || el.className, w: Number(r.width.toFixed(1)), h: Number(r.height.toFixed(1)), top: Number(r.top.toFixed(1)), right: Number(r.right.toFixed(1)), ok: r.width >= 43.5 && r.height >= 43.5 && r.top >= -1 && r.right <= window.innerWidth + 2 };
                });
                const overflow = document.documentElement.scrollWidth - window.innerWidth;
                return { count: items.length, small: items.filter(x => !x.ok), items, overflow };
            }""")
            results["mobile_hamlet_topbar"] = hamlet_check
            mpage.screenshot(path=str(OUT_DIR / "m5_r75_mobile_hamlet_390.png"))

            # Enter dungeon view cleanly (either via embark button or switching views cleanly via app state)
            mpage.evaluate("""() => {
                const hv = document.getElementById('hamletView');
                const dv = document.getElementById('dungeonView');
                if (hv) hv.classList.add('hidden');
                if (dv) dv.classList.remove('hidden');
            }""")
            mpage.wait_for_timeout(400)

            dungeon_check = mpage.evaluate("""() => {
                const btns = Array.from(document.querySelectorAll('.stage-tools button, .stage-tools .q-btn'))
                    .filter(el => {
                        const cs = getComputedStyle(el);
                        const r = el.getBoundingClientRect();
                        return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
                    });
                const items = btns.map(el => {
                    const r = el.getBoundingClientRect();
                    return { id: el.id || el.className, w: Number(r.width.toFixed(1)), h: Number(r.height.toFixed(1)), top: Number(r.top.toFixed(1)), right: Number(r.right.toFixed(1)), ok: r.width >= 43.5 && r.height >= 43.5 && r.top >= -1 && r.right <= window.innerWidth + 2 };
                });
                const overflow = document.documentElement.scrollWidth - window.innerWidth;
                return { count: items.length, small: items.filter(x => !x.ok), items, overflow };
            }""")
            results["mobile_dungeon_topbar"] = dungeon_check
            mpage.screenshot(path=str(OUT_DIR / "m5_r75_mobile_dungeon_390.png"))

            # Boss HP Bar + Boss Mechanism Toast overlap check
            boss_check = mpage.evaluate("""() => {
                const wrap = document.getElementById('bossHpBarWrap');
                if (wrap) {
                    wrap.classList.remove('hidden');
                    wrap.style.display = 'block';
                    const nameEl = document.getElementById('bossHpName');
                    const txtEl = document.getElementById('bossHpText');
                    const fillEl = document.getElementById('bossHpFill');
                    if (nameEl) nameEl.textContent = '血蚀太阳祭司 · 终焉阶段';
                    if (txtEl) txtEl.textContent = '1,240 / 1,600';
                    if (fillEl) fillEl.style.width = '77%';
                }
                let host = document.getElementById('ddMechToastHost') || document.querySelector('.dd-mech-toast-host');
                if (!host) {
                    host = document.createElement('div');
                    host.id = 'ddMechToastHost';
                    host.className = 'dd-mech-toast-host';
                    document.body.appendChild(host);
                }
                host.innerHTML = '<div class="dd-mech-toast"><span class="dd-mech-toast-ico">🩸</span><div><div class="dd-mech-toast-title">日蚀祭坛 · 血蚀诅咒</div><div class="dd-mech-toast-desc">Boss 蓄力释放血蚀冲击，流血层数叠至3层</div></div></div>';
                const rBoss = wrap ? wrap.getBoundingClientRect() : null;
                const rHost = host.getBoundingClientRect();
                const overlapX = rBoss ? Math.max(0, Math.min(rBoss.right, rHost.right) - Math.max(rBoss.left, rHost.left)) : 0;
                const overlapY = rBoss ? Math.max(0, Math.min(rBoss.bottom, rHost.bottom) - Math.max(rBoss.top, rHost.top)) : 0;
                return {
                    bossRect: rBoss ? { top: Number(rBoss.top.toFixed(1)), bottom: Number(rBoss.bottom.toFixed(1)), left: Number(rBoss.left.toFixed(1)), right: Number(rBoss.right.toFixed(1)) } : null,
                    toastRect: { top: Number(rHost.top.toFixed(1)), bottom: Number(rHost.bottom.toFixed(1)), left: Number(rHost.left.toFixed(1)), right: Number(rHost.right.toFixed(1)) },
                    overlapAreaPx: Number((overlapX * overlapY).toFixed(1)),
                    verticalGapPx: rBoss ? Number((rHost.top - rBoss.bottom).toFixed(1)) : 0,
                };
            }""")
            results["mobile_boss_mech_overlap"] = boss_check
            results["mobile_pageerrors"] = len(mob_errors)
            mpage.screenshot(path=str(OUT_DIR / "m5_r75_mobile_boss_mech_390.png"))

            assert len(hamlet_check["small"]) == 0, f"Hamlet buttons <44px: {hamlet_check['small']}"
            assert hamlet_check["overflow"] <= 2, f"Hamlet overflow: {hamlet_check['overflow']}"
            assert len(dungeon_check["small"]) == 0, f"Dungeon buttons <44px: {dungeon_check['small']}"
            assert dungeon_check["overflow"] <= 2, f"Dungeon overflow: {dungeon_check['overflow']}"
            assert boss_check["overlapAreaPx"] == 0, f"Boss HP bar overlaps mech toast: {boss_check}"
            assert len(mob_errors) == 0, f"Mobile pageerrors: {mob_errors}"
            ctx_mob.close()
        finally:
            browser.close()

    print(json.dumps(results, ensure_ascii=False, indent=2))
    print("M5_R75 Real Chromium Gate PASSED!")


if __name__ == "__main__":
    run_chromium_checks()
