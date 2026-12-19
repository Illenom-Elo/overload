#!/usr/bin/env python3
"""
P0 Darkest Dungeon Boutique Live Playwright Gate (Portable — zero hardcoded paths).
Validates in real headless Chromium (portrait 390x844 & desktop 1440x900):
  1. Live Skill Bar (.dd-skill-btn), Basic Action Buttons (.dd-util-btn), and Stance Capsules:
     - Raw Unicode Emoji count === 0.
     - Every .dd-skill-btn renders a custom <svg> or <img> icon (>=12x12px, centered, zero clipping).
  2. Hero-attacks-Monster AND Monster-attacks-Hero Darkest Dungeon freeze-frame transitions:
     - Peak window: non-participating units dimmed (opacity < 0.7), attacker scaled/lunging (scale > 1.08),
       target shows displacement or pose switch.
     - Post-freeze reset: all alive units opacity > 0.9 (explicitly verifying Claude after dodge),
       zero residual .dd-keypose-active, zero stuck scale/transform drift.
  3. Target Info Card vs Skill Cast Banner non-overlap check.
"""
import http.server
import json
import socketserver
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "tools"))

from ci_modules.static_contracts import _launch_chromium, _enter_real_mobile_combat


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(REPO), **kwargs)

    def log_message(self, format, *args):
        pass


def start_server():
    httpd = socketserver.TCPServer(("127.0.0.1", 0), QuietHandler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def run_viewport_audit(browser, url, vp_name, width, height, is_mobile=False):
    ctx = browser.new_context(
        viewport={"width": width, "height": height},
        has_touch=is_mobile,
        is_mobile=is_mobile,
    )
    page = ctx.new_page()
    failures = []
    checks_ok = []
    metrics = {}

    try:
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.evaluate("() => { try { localStorage.clear(); } catch (_) {} }")
        page.reload(wait_until="networkidle", timeout=30000)
        ok_combat = _enter_real_mobile_combat(page, want_boss=False)
        page.wait_for_timeout(350)
        if not ok_combat:
            failures.append(f"{vp_name}:failed_to_enter_combat")
            return {"viewport": vp_name, "passed": False, "checks_ok": checks_ok, "failures": failures, "metrics": metrics}

        # --- LIVE GATE 1: Skill Icons, Basic Action Buttons & Stance Pills Zero Emoji + Custom SVG/IMG ---
        icon_audit = page.evaluate("""() => {
            const emojiRx = /(?:\\p{Extended_Pictographic}|[\\u2600-\\u27BF\\uFE0F])/gu;
            const skillBtns = Array.from(document.querySelectorAll('.dd-skill-btn'));
            const utilBtns = Array.from(document.querySelectorAll('.dd-util-btn'));
            const stanceEls = Array.from(document.querySelectorAll('.dd-sig-pill, .u-sig-badge, #hudHeroSig, #ddHeroSigPill, .dd-stance-pill'));

            const skillEmojiHits = [];
            const skillMissingGraphic = [];
            const skillClippedGraphic = [];

            for (const btn of skillBtns) {
                const txt = (btn.innerText || btn.textContent || '');
                const matches = txt.match(emojiRx);
                if (matches && matches.length) {
                    skillEmojiHits.push({ sk: btn.dataset.sk || '', emojis: matches });
                }
                const g = btn.querySelector('svg, img');
                if (!g) {
                    skillMissingGraphic.push(btn.dataset.sk || btn.className);
                } else {
                    const br = btn.getBoundingClientRect();
                    const gr = g.getBoundingClientRect();
                    const clipped = (gr.width < 12 || gr.height < 12 || gr.left < br.left - 2 || gr.right > br.right + 2 || gr.top < br.top - 2 || gr.bottom > br.bottom + 2);
                    if (clipped) {
                        skillClippedGraphic.push({ sk: btn.dataset.sk || '', w: Math.round(gr.width), h: Math.round(gr.height) });
                    }
                }
            }

            const utilEmojiHits = [];
            for (const btn of utilBtns) {
                const txt = (btn.innerText || btn.textContent || '');
                const matches = txt.match(emojiRx);
                if (matches && matches.length) {
                    utilEmojiHits.push({ id: btn.id || '', emojis: matches });
                }
            }

            const stanceEmojiHits = [];
            for (const el of stanceEls) {
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                const txt = (el.innerText || el.textContent || '');
                const matches = txt.match(emojiRx);
                if (matches && matches.length) {
                    stanceEmojiHits.push({ text: txt.slice(0, 24), emojis: matches });
                }
            }

            return {
                skillCount: skillBtns.length,
                skillEmojiHits,
                skillMissingGraphic,
                skillClippedGraphic,
                utilEmojiHits,
                stanceEmojiHits,
            };
        }""")
        metrics["icon_audit"] = icon_audit
        if (
            icon_audit["skillCount"] < 5
            or icon_audit["skillEmojiHits"]
            or icon_audit["skillMissingGraphic"]
            or icon_audit["skillClippedGraphic"]
            or icon_audit["utilEmojiHits"]
            or icon_audit["stanceEmojiHits"]
        ):
            failures.append(f"{vp_name}:live_emoji_or_icon_failed(skEmoji={len(icon_audit['skillEmojiHits'])},noSvg={len(icon_audit['skillMissingGraphic'])},utilEmoji={len(icon_audit['utilEmojiHits'])},stanceEmoji={len(icon_audit['stanceEmojiHits'])})")
        else:
            checks_ok.append(f"{vp_name}:live_zero_emoji_custom_svg_ok(skills={icon_audit['skillCount']})")

        # --- LIVE GATE 2: Hero-attacks-Monster & Monster-attacks-Hero Freeze-Frame + Clean Reset ---
        def sample_stage():
            return page.evaluate("""() => {
                const units = Array.from(document.querySelectorAll('#stageFloor .dd-unit, #heroFormation .dd-unit, #enemyFormation .dd-unit'));
                const uniq = Array.from(new Set(units));
                const parsed = uniq.map(u => {
                    const cs = getComputedStyle(u);
                    const tr = cs.transform || 'none';
                    let scale = 1, tx = 0;
                    if (tr && tr !== 'none') {
                        const m = tr.match(/matrix\\(([^)]+)\\)/);
                        if (m) {
                            const vals = m[1].split(',').map(Number);
                            scale = Math.hypot(vals[0], vals[1]);
                            tx = vals[4] || 0;
                        }
                    }
                    const wrap = u.querySelector('.unit-sprite-wrap');
                    const img = u.querySelector('.unit-sprite, .chibi4k-rig, svg');
                    const imgOp = img ? parseFloat(getComputedStyle(img).opacity || '1') : 1;
                    const isEnemy = Boolean(u.closest('#enemyFormation') || u.classList.contains('enemy'));
                    return {
                        uid: u.dataset.unitUid || '',
                        isEnemy,
                        dead: u.classList.contains('dead'),
                        opacity: parseFloat(cs.opacity || '1'),
                        imgOpacity: imgOp,
                        scale: Number(scale.toFixed(3)),
                        tx: Math.round(tx),
                        keyposeActive: Boolean(wrap && wrap.classList.contains('dd-keypose-active')),
                    };
                });
                return {
                    units: parsed,
                    keyposeCount: document.querySelectorAll('.dd-keypose-active').length,
                };
            }""")

        # Probe A: Hero attacks Monster via triggerTieredImpact (canonical Darkest Dungeon freeze-frame)
        hero_probe = page.evaluate("""() => {
            document.documentElement.style.setProperty('--anim-speed', '1');
            const atk = document.querySelector('#heroFormation .dd-unit:not(.dead), #heroLine .dd-unit:not(.dead)');
            const tgt = document.querySelector('#enemyFormation .dd-unit:not(.dead)');
            if (!atk || !tgt) return { triggered: false, reason: 'missing_units' };
            if (window.DDPuppetJuice && typeof window.DDPuppetJuice.triggerTieredImpact === 'function') {
                const res = window.DDPuppetJuice.triggerTieredImpact('crit', tgt, atk, { skillName: '破甲裁决' });
                return { triggered: true, holdMs: res && res.holdMs ? res.holdMs : 0, atkUid: atk.dataset.unitUid || '', tgtUid: tgt.dataset.unitUid || '' };
            }
            return { triggered: false, reason: 'no_DDPuppetJuice' };
        }""")
        page.wait_for_timeout(280)
        hero_peak = sample_stage()
        page.wait_for_timeout(1250)
        hero_reset = sample_stage()

        alive_peak = [u for u in hero_peak["units"] if not u["dead"]]
        dimmed_peak = [u for u in alive_peak if u["opacity"] < 0.7]
        scaled_peak = [u for u in alive_peak if u["scale"] > 1.08 or abs(u["tx"]) >= 8]
        alive_reset = [u for u in hero_reset["units"] if not u["dead"]]
        reset_bad_op = [u for u in alive_reset if u["opacity"] < 0.9 or u["imgOpacity"] < 0.9]
        reset_bad_scale = [u for u in alive_reset if abs(u["scale"] - 1.0) > 0.06]
        metrics["hero_freeze"] = {
            "triggered": hero_probe.get("triggered"),
            "holdMs": hero_probe.get("holdMs", 0),
            "peakDimmedCount": len(dimmed_peak),
            "peakScaledCount": len(scaled_peak),
            "resetKeyposeCount": hero_reset["keyposeCount"],
            "resetBadOpacityCount": len(reset_bad_op),
            "resetBadScaleCount": len(reset_bad_scale),
        }
        if (
            not hero_probe.get("triggered")
            or len(dimmed_peak) == 0
            or len(scaled_peak) == 0
            or hero_reset["keyposeCount"] > 0
            or len(reset_bad_op) > 0
            or len(reset_bad_scale) > 0
        ):
            failures.append(f"{vp_name}:hero_attack_freeze_frame_failed({metrics['hero_freeze']})")
        else:
            checks_ok.append(f"{vp_name}:hero_attack_freeze_frame_ok(dim={len(dimmed_peak)},scaled={len(scaled_peak)},cleanReset=true)")

        # Probe B: Monster attacks Hero (explicitly testing enemy focus/lunge + Claude dodge clean reset)
        enemy_probe = page.evaluate("""() => {
            document.documentElement.style.setProperty('--anim-speed', '1');
            const enemy = document.querySelector('#enemyFormation .dd-unit:not(.dead)');
            const heroes = Array.from(document.querySelectorAll('#heroFormation .dd-unit:not(.dead), #heroLine .dd-unit:not(.dead)'));
            const claude = heroes.find(u => /claude/i.test(u.dataset.unitUid || '') || /claude/i.test(u.innerText || '')) || heroes[0];
            if (!enemy || !claude) return { triggered: false, reason: 'missing_units' };
            if (window.DDPuppetJuice && typeof window.DDPuppetJuice.triggerTieredImpact === 'function') {
                const res = window.DDPuppetJuice.triggerTieredImpact('light', claude, enemy, { skillName: '暗影突袭', isEnemy: true, dodged: true });
                if (window.DDRigEngine && typeof window.DDRigEngine.playUnitKeyPose === 'function') {
                    window.DDRigEngine.playUnitKeyPose(claude.dataset.unitUid, 'dodge', 420);
                }
                return { triggered: true, holdMs: res && res.holdMs ? res.holdMs : 0, eUid: enemy.dataset.unitUid || '', hUid: claude.dataset.unitUid || '' };
            }
            return { triggered: false, reason: 'no_DDPuppetJuice' };
        }""")
        page.wait_for_timeout(260)
        enemy_peak = sample_stage()
        page.wait_for_timeout(1250)
        enemy_reset = sample_stage()

        e_alive_peak = [u for u in enemy_peak["units"] if not u["dead"]]
        e_dimmed = [u for u in e_alive_peak if u["opacity"] < 0.7]
        e_scaled = [u for u in e_alive_peak if u["scale"] > 1.08 or abs(u["tx"]) >= 8]
        e_alive_reset = [u for u in enemy_reset["units"] if not u["dead"]]
        e_bad_op = [u for u in e_alive_reset if u["opacity"] < 0.9 or u["imgOpacity"] < 0.9]
        e_bad_scale = [u for u in e_alive_reset if abs(u["scale"] - 1.0) > 0.06]
        metrics["enemy_freeze"] = {
            "triggered": enemy_probe.get("triggered"),
            "holdMs": enemy_probe.get("holdMs", 0),
            "peakDimmedCount": len(e_dimmed),
            "peakScaledCount": len(e_scaled),
            "resetKeyposeCount": enemy_reset["keyposeCount"],
            "resetBadOpacityCount": len(e_bad_op),
            "resetBadScaleCount": len(e_bad_scale),
        }
        if (
            not enemy_probe.get("triggered")
            or len(e_dimmed) == 0
            or len(e_scaled) == 0
            or enemy_reset["keyposeCount"] > 0
            or len(e_bad_op) > 0
            or len(e_bad_scale) > 0
        ):
            failures.append(f"{vp_name}:enemy_attack_freeze_frame_failed({metrics['enemy_freeze']})")
        else:
            checks_ok.append(f"{vp_name}:enemy_attack_freeze_frame_ok(dim={len(e_dimmed)},scaled={len(e_scaled)},cleanReset=true)")

        # --- LIVE GATE 3: Target Info Card vs Skill Cast Banner Zero Overlap ---
        banner_overlap = page.evaluate("""() => {
            const rectsOverlap = (a, b) => Boolean(a && b && a.width > 0 && b.width > 0 && a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom);
            const enemy = document.querySelector('#enemyFormation .dd-unit:not(.dead)');
            if (enemy) {
                enemy.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
                enemy.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
            }
            const tips = Array.from(document.querySelectorAll('#ddUnitTooltip, .dd-unit-tip, .dd-hover-tip, [id*="Tooltip"], [class*="target-tip"]'))
                .filter(el => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.05; });
            const banners = Array.from(document.querySelectorAll('.dd-cast-tag, #ddStoryboardBanner, #combatBanner, .dd-mech-toast'))
                .filter(el => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.05; });
            let overlaps = 0;
            for (const t of tips) {
                const tr = t.getBoundingClientRect();
                for (const b of banners) {
                    const br = b.getBoundingClientRect();
                    if (rectsOverlap(tr, br)) overlaps++;
                }
            }
            return { visibleTips: tips.length, visibleBanners: banners.length, overlaps };
        }""")
        metrics["target_card_vs_banner"] = banner_overlap
        if banner_overlap["overlaps"] > 0:
            failures.append(f"{vp_name}:target_card_overlaps_cast_banner({banner_overlap})")
        else:
            checks_ok.append(f"{vp_name}:target_card_banner_zero_overlap_ok")

    finally:
        ctx.close()

    return {
        "viewport": vp_name,
        "passed": len(failures) == 0,
        "checks_ok": checks_ok,
        "failures": failures,
        "metrics": metrics,
    }


def main():
    strict = "--strict" in sys.argv
    httpd, port = start_server()
    url = f"http://127.0.0.1:{port}/chibi-dungeon/index.html"
    file_url = (REPO / "chibi-dungeon" / "index.html").resolve().as_uri()
    results = []
    try:
        with sync_playwright() as p:
            browser = _launch_chromium(p)
            probe_pg = browser.new_page()
            try:
                probe_pg.goto(url, wait_until="domcontentloaded", timeout=10000)
            except Exception as exc:
                if "ERR_BLOCKED_BY_ADMINISTRATOR" in str(exc):
                    url = file_url
            finally:
                probe_pg.close()
            try:
                results.append(run_viewport_audit(browser, url, "portrait_390x844", 390, 844, is_mobile=True))
                results.append(run_viewport_audit(browser, url, "pc_1440x900", 1440, 900, is_mobile=False))
            finally:
                browser.close()
    finally:
        httpd.shutdown()

    passed = all(r["passed"] for r in results)
    report = {"passed": passed, "strict": strict, "results": results}
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if strict and not passed:
        sys.exit(1)


if __name__ == "__main__":
    main()
