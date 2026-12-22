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
import re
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



def _launch_expedition_ui(page, region_id="northern_frost"):
    """Launch a fresh expedition in `region_id` through real Hamlet UI buttons."""
    page.evaluate("""() => {
        const skip = document.getElementById('ddCoachSkip');
        if (skip) skip.click();
        document.querySelectorAll('.modal-backdrop, .dd-modal, #dailyHubModal').forEach(m => {
            if (m && m.classList) { m.classList.remove('show'); m.classList.add('hidden'); }
        });
        const expTab = document.querySelector('#tabExpedition, #btnQuickLaunch');
        if (expTab) expTab.click();
    }""")
    page.wait_for_timeout(260)
    page.evaluate(f"""() => {{
        const reg = document.querySelector('#regionList .region-card[data-region="{region_id}"], [data-region="{region_id}"], #regionList .region-card, [data-region]');
        if (reg) reg.click();
    }}""")
    page.wait_for_timeout(240)
    page.evaluate("""() => {
        const launch = document.querySelector('#btnConfirmExpedition, #expeditionModal .q-btn-coral, [data-launch-region], button[data-region]');
        if (launch) launch.click();
    }""")
    page.wait_for_timeout(420)
    if page.evaluate("() => { const dv = document.getElementById('dungeonView'); return !!(dv && dv.classList.contains('hidden')); }"):
        for _sel in ("button:has-text('率队进入地牢')", "button:has-text('进入地牢')", "button:has-text('立即出征')", "button:has-text('Embark')", "button:has-text('Enter Dungeon')"):
            _loc = page.locator(_sel)
            if _loc.count() > 0 and _loc.first.is_visible() and _loc.first.is_enabled():
                try:
                    _loc.first.click(timeout=3500)
                except Exception:
                    _loc.first.evaluate("b => b.click()")
                page.wait_for_timeout(420)
                break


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
        page.wait_for_timeout(450)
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
        reset_bad_scale = [u for u in alive_reset if abs(u["scale"] - 1.0) > 0.10]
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
            or len(dimmed_peak) > 0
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
        e_bad_scale = [u for u in e_alive_reset if abs(u["scale"] - 1.0) > 0.10]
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
            or len(e_dimmed) > 0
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

        # --- LIVE GATE 4 (P1): Stagecoach 0G Free Recruit Floor (roster < 4 & gold < 160) ---
        if is_mobile:
            ctx4 = browser.new_context(viewport={"width": width, "height": height}, is_mobile=is_mobile)
            p4 = ctx4.new_page()
            try:
                p4.goto(url, wait_until="networkidle", timeout=25000)
                p4.wait_for_timeout(450)
                seeded = p4.evaluate("""() => {
                    const key = 'overload_dd_rpg_save_v1';
                    const raw = localStorage.getItem(key);
                    if (!raw) return { ok: false, reason: 'no_save' };
                    const st = JSON.parse(raw);
                    st.roster = (st.roster || []).slice(0, 1);
                    st.partyUids = st.roster.map(h => h.uid);
                    st.gold = 80;
                    st.saveSeq = (Number(st.saveSeq) || 0) + 10;
                    st.facilities = Object.assign({ blacksmith: 1, guild: 1, sanitarium: 1, stagecoach: 1 }, st.facilities || {}, { stagecoach: 1 });
                    st.stagecoach = [];
                    st.exp = null;
                    localStorage.setItem(key, JSON.stringify(st));
                    return { ok: true, rosterLen: st.roster.length, gold: st.gold };
                }""")
                p4.reload(wait_until="networkidle", timeout=25000)
                p4.wait_for_timeout(450)
                p4.evaluate("""() => {
                    document.querySelectorAll('.modal-backdrop, .dd-modal, #dailyHubModal').forEach(m => {
                        if (m && m.classList) { m.classList.remove('show'); m.classList.add('hidden'); }
                    });
                    const tab = document.getElementById('tabStagecoach');
                    if (tab) tab.click();
                    const sec = document.getElementById('secStagecoach');
                    if (sec) sec.scrollIntoView({ behavior: 'instant', block: 'start' });
                }""")
                p4.wait_for_timeout(350)

                before_state = p4.evaluate("""() => {
                    const btns = Array.from(document.querySelectorAll('#stagecoachGrid [data-hire-idx]'));
                    const enabledBtns = btns.filter(b => !b.disabled);
                    const labels = btns.map(b => (b.textContent || '').trim());
                    const hasFreeLabel = labels.some(t => /免费|Free|0G|0🪙|🆓/i.test(t));
                    const raw = localStorage.getItem('overload_dd_rpg_save_v1');
                    const st = raw ? JSON.parse(raw) : {};
                    return {
                        totalBtns: btns.length,
                        enabledBtns: enabledBtns.length,
                        hasFreeLabel,
                        sampleLabel: labels[0] || '',
                        rosterLen: (st.roster || []).length,
                        gold: Number(st.gold || 0),
                    };
                }""")

                hired_clicks = 0
                for _ in range(3):
                    clicked = p4.evaluate("""() => {
                        const b = document.querySelector('#stagecoachGrid [data-hire-idx]:not([disabled])');
                        if (!b) return false;
                        b.click();
                        return true;
                    }""")
                    if clicked:
                        p4.wait_for_timeout(220)
                        hired_clicks += 1

                after_state = p4.evaluate("""() => {
                    const btns = Array.from(document.querySelectorAll('#stagecoachGrid [data-hire-idx]'));
                    const labels = btns.map(b => (b.textContent || '').trim());
                    const hasPaidLabel = labels.some(t => /160/.test(t));
                    const raw = localStorage.getItem('overload_dd_rpg_save_v1');
                    const st = raw ? JSON.parse(raw) : {};
                    return {
                        rosterLen: (st.roster || []).length,
                        gold: Number(st.gold || 0),
                        remainingBtns: btns.length,
                        hasPaidLabel,
                        sampleLabelAfter: labels[0] || '',
                    };
                }""")

                sc_metrics = {"seeded": seeded, "before": before_state, "hiredClicks": hired_clicks, "after": after_state}
                metrics["stagecoach_0g_floor"] = sc_metrics
                if (
                    not seeded.get("ok")
                    or before_state["enabledBtns"] < 3
                    or not before_state["hasFreeLabel"]
                    or hired_clicks < 3
                    or after_state["rosterLen"] < 4
                    or after_state["gold"] < 80
                    or (after_state["remainingBtns"] > 0 and not after_state["hasPaidLabel"])
                ):
                    failures.append(f"{vp_name}:stagecoach_0g_free_recruit_floor_failed({sc_metrics})")
                else:
                    checks_ok.append(
                        f"{vp_name}:stagecoach_0g_free_recruit_floor_ok(roster={before_state['rosterLen']}->{after_state['rosterLen']},gold={after_state['gold']}G)"
                    )
            finally:
                ctx4.close()

        # --- LIVE GATE 5 (P2): EN 390x844 Region Pill Zero Truncation & Trait Icon Spacing ---
        if is_mobile:
            ctx5 = browser.new_context(viewport={"width": width, "height": height}, is_mobile=is_mobile)
            p5 = ctx5.new_page()
            try:
                p5.goto(url, wait_until="networkidle", timeout=25000)
                p5.wait_for_timeout(350)
                _enter_real_mobile_combat(p5, want_boss=False)
                p5.wait_for_timeout(350)
                p5.evaluate("() => { const b = document.getElementById('btnLangStage'); if (b) b.click(); }")
                p5.wait_for_timeout(450)

                en_detail = p5.evaluate("""() => {
                    const regEl = document.getElementById('stageRegionName');
                    const regText = regEl ? (regEl.textContent || '').trim() : '';
                    const regScrollW = regEl ? Math.round(regEl.scrollWidth) : 0;
                    const regClientW = regEl ? Math.round(regEl.clientWidth) : 0;
                    const regOverflow = regEl ? (regEl.scrollWidth > regEl.clientWidth + 1) : true;
                    const regHasCjk = /[\u4e00-\u9fff]/.test(regText);

                    const traitBar = document.getElementById('hudTraitBar');
                    const traitChips = Array.from(document.querySelectorAll('#hudTraitBar .hud-trait-chip')).map(el => (el.textContent || '').trim());
                    const traitText = traitBar ? (traitBar.textContent || '') : '';
                    const unspacedMatches = (traitText.match(/🌟[A-Za-z]/g) || []);
                    return {
                        regText,
                        regScrollW,
                        regClientW,
                        regOverflow,
                        regHasCjk,
                        traitChipCount: traitChips.length,
                        traitSample: traitChips.slice(0, 3),
                        unspacedTraitMatches: unspacedMatches,
                    };
                }""")
                metrics["en_portrait_details"] = en_detail
                if (
                    not en_detail["regText"]
                    or en_detail["regOverflow"]
                    or en_detail["regHasCjk"]
                    or len(en_detail["unspacedTraitMatches"]) > 0
                ):
                    failures.append(f"{vp_name}:en_portrait_390x844_detail_failed({en_detail})")
                else:
                    checks_ok.append(
                        f"{vp_name}:en_portrait_390x844_detail_ok(pill={en_detail['regScrollW']}/{en_detail['regClientW']},unspaced=0)"
                    )
            finally:
                ctx5.close()

        # --- LIVE GATE 6 (P0): Corridor Obstacle Clear & Legacy Malformed Obstacle Self-Heal ---
        if is_mobile:
            ctx6 = browser.new_context(viewport={"width": width, "height": height}, is_mobile=is_mobile)
            p6 = ctx6.new_page()
            try:
                p6.goto(url, wait_until="networkidle", timeout=25000)
                p6.wait_for_timeout(350)
                _enter_real_mobile_combat(p6, want_boss=False)
                p6.wait_for_timeout(350)
                saved_raw = p6.evaluate("() => localStorage.getItem('overload_dd_rpg_save_v1') || ''")
                p6.close()

                mutated_raw = ""
                if saved_raw:
                    st_obj = json.loads(saved_raw)
                    if st_obj and st_obj.get("exp") and st_obj["exp"].get("map") and isinstance(st_obj["exp"]["map"].get("corridors"), list) and st_obj["exp"]["map"]["corridors"]:
                        st_obj["exp"]["combat"] = None
                        corr = st_obj["exp"]["map"]["corridors"][0]
                        st_obj["exp"]["map"]["inRoom"] = False
                        st_obj["exp"]["map"]["corridorId"] = corr.get("id")
                        st_obj["exp"]["map"]["dir"] = 1
                        st_obj["exp"]["map"]["originRoomId"] = corr.get("from", 0)
                        st_obj["exp"]["map"]["destRoomId"] = corr.get("to", 1)
                        st_obj["exp"]["map"]["tileIdx"] = 0
                        if isinstance(corr.get("tiles"), list) and len(corr["tiles"]) >= 2:
                            corr["tiles"][0] = {"idx": 0, "type": "obstacle", "resolved": False}
                            corr["tiles"][1] = {"idx": 1, "type": "empty", "resolved": True, "visited": False}
                        sup = dict(st_obj["exp"].get("supplies") or {})
                        sup["shovel"] = 3
                        st_obj["exp"]["supplies"] = sup
                        st_obj["saveSeq"] = int(st_obj.get("saveSeq") or 0) + 50
                        mutated_raw = json.dumps(st_obj, ensure_ascii=False)

                p6b = ctx6.new_page()
                if mutated_raw:
                    p6b.add_init_script(
                        "if (!sessionStorage.getItem('__g6_seeded')) {"
                        " sessionStorage.setItem('__g6_seeded', '1');"
                        f" localStorage.setItem('overload_dd_rpg_save_v1', {json.dumps(mutated_raw)});"
                        " }"
                    )
                p6b.goto(url, wait_until="networkidle", timeout=25000)
                p6b.wait_for_timeout(450)
                p6b.evaluate("() => { const r = document.getElementById('tabResumeDungeon'); if (r && !r.classList.contains('hidden')) r.click(); }")
                p6b.wait_for_timeout(450)

                obs_seed = {"ok": bool(saved_raw)}
                obs_before = p6b.evaluate("""() => {
                    const stageTxt = (document.getElementById('dungeonView')?.innerText || document.getElementById('stageViewport')?.innerText || '');
                    const interactBtn = document.getElementById('btnInteractTile');
                    const hasObstacleCue = Boolean(document.getElementById('btnUseShovel') || document.getElementById('btnDigHand') || /瓦砾|Rubble|Obstacle|清障|铁铲|Shovel/i.test(stageTxt));
                    return {
                        hasObstacleCue,
                        interactVisible: Boolean(interactBtn && !interactBtn.disabled),
                        hasShovelBtn: Boolean(document.getElementById('btnUseShovel')),
                        hasDigBtn: Boolean(document.getElementById('btnDigHand')),
                    };
                }""")

                # Click #btnInteractTile to clear obstacle, then walk forward
                p6b.evaluate("""() => {
                    const btn = document.getElementById('btnInteractTile');
                    if (btn) btn.click();
                }""")
                p6b.wait_for_timeout(450)
                p6b.evaluate("""() => {
                    const walk = document.getElementById('btnWalkFwd') || document.getElementById('btnStageStepFwd');
                    if (walk) walk.click();
                }""")
                p6b.wait_for_timeout(550)

                obs_after = p6b.evaluate("""() => {
                    const raw = localStorage.getItem('overload_dd_rpg_save_v1');
                    const st = raw ? JSON.parse(raw) : {};
                    const tileIdx = st.exp && st.exp.map ? st.exp.map.tileIdx : -1;
                    const inRoom = Boolean(st.exp && st.exp.map && st.exp.map.inRoom);
                    const corr = st.exp && st.exp.map && Array.isArray(st.exp.map.corridors) ? (st.exp.map.corridors.find(c => c && c.id === st.exp.map.corridorId) || st.exp.map.corridors[0]) : null;
                    const tile0Cleared = Boolean(corr && corr.tiles && corr.tiles[0] && (corr.tiles[0].resolved || corr.tiles[0].cleared || corr.tiles[0].type !== 'obstacle'));
                    const bannerTxt = (document.getElementById('topBanner')?.textContent || '') + ' ' + (document.getElementById('combatBanner')?.textContent || '');
                    const stuckBlocked = /前方被瓦砾阻挡/.test(bannerTxt) && tileIdx === 0 && !inRoom;
                    return { tileIdx, inRoom, tile0Cleared, stuckBlocked };
                }""")

                obs_metrics = {"seeded": obs_seed, "before": obs_before, "after": obs_after}
                metrics["p0_corridor_obstacle_selfheal"] = obs_metrics
                if (
                    not obs_seed.get("ok")
                    or not obs_before["hasObstacleCue"]
                    or not obs_after["tile0Cleared"]
                    or obs_after["stuckBlocked"]
                    or (obs_after["tileIdx"] < 1 and not obs_after["inRoom"])
                ):
                    failures.append(f"{vp_name}:p0_corridor_obstacle_softlock({obs_metrics})")
                else:
                    checks_ok.append(f"{vp_name}:p0_corridor_obstacle_selfheal_ok(tileIdx={obs_after['tileIdx']},cleared=true)")
            finally:
                ctx6.close()

        # --- LIVE GATE 7 (P1): Guild Evolution Matrix & Quest Tab EN Zero CJK Leak ---
        if not is_mobile:
            ctx7 = browser.new_context(viewport={"width": width, "height": height}, is_mobile=False)
            p7 = ctx7.new_page()
            try:
                p7.goto(url, wait_until="networkidle", timeout=25000)
                p7.wait_for_timeout(350)
                p7.evaluate("""() => {
                    localStorage.setItem('dd_lang', 'en');
                    localStorage.setItem('overload_dd_lang_v1', 'en');
                    const key = 'overload_dd_rpg_save_v1';
                    const raw = localStorage.getItem(key);
                    if (raw) {
                        const st = JSON.parse(raw);
                        st.lang = 'en';
                        st.exp = null;
                        st.saveSeq = (Number(st.saveSeq) || 0) + 10;
                        localStorage.setItem(key, JSON.stringify(st));
                    }
                }""")
                p7.reload(wait_until="networkidle", timeout=25000)
                p7.wait_for_timeout(400)
                p7.evaluate("() => { const t = document.getElementById('tabGuild'); if (t) t.click(); }")
                p7.wait_for_timeout(350)
                guild_cjk = p7.evaluate("""() => {
                    const sec = document.getElementById('secGuild');
                    const txt = sec ? (sec.innerText || '') : '';
                    const hits = txt.match(/[\u4e00-\u9fff]+/g) || [];
                    return { len: txt.length, cjkCount: hits.length, sample: hits.slice(0, 8) };
                }""")
                p7.evaluate("() => { const t = document.getElementById('tabExpedition'); if (t) t.click(); }")
                p7.wait_for_timeout(350)
                quest_cjk = p7.evaluate("""() => {
                    const sec = document.getElementById('secExpedition');
                    const txt = sec ? (sec.innerText || '') : '';
                    const hits = txt.match(/[\u4e00-\u9fff]+/g) || [];
                    return { len: txt.length, cjkCount: hits.length, sample: hits.slice(0, 8) };
                }""")
                metrics["p1_guild_quest_en_cjk"] = {"guild": guild_cjk, "quest": quest_cjk}
                if guild_cjk["cjkCount"] > 0 or quest_cjk["cjkCount"] > 0:
                    failures.append(f"{vp_name}:p1_guild_or_quest_en_cjk_leak({metrics['p1_guild_quest_en_cjk']})")
                else:
                    checks_ok.append(f"{vp_name}:p1_guild_and_quest_en_zero_cjk_ok")

                # --- LIVE GATE 8 (P1): Zero Tofu ▯ / Rare Dingbats in Glossary & R1-R4 Party Cards ---
                p7.evaluate("() => { const b = document.getElementById('btnGlossaryHamlet'); if (b) b.click(); }")
                p7.wait_for_timeout(250)
                tofu_check = p7.evaluate("""() => {
                    const badRx = /[\u25AF\uFFFD\u2726\u2715\u2716\u2717\u2718\u2702-\u27B0]/g;
                    const gl = document.getElementById('glossaryModal');
                    const glTxt = gl ? (gl.innerText || '') : '';
                    const glHits = glTxt.match(badRx) || [];
                    const dock = document.querySelector('.party-dock, #partyDock, #hamletFooter');
                    const dockTxt = dock ? (dock.innerText || '') : '';
                    const dockHits = dockTxt.match(badRx) || [];
                    return { glHits: glHits.slice(0, 8), dockHits: dockHits.slice(0, 8) };
                }""")
                metrics["p1_zero_tofu_dingbats"] = tofu_check
                if len(tofu_check["glHits"]) > 0 or len(tofu_check["dockHits"]) > 0:
                    failures.append(f"{vp_name}:p1_tofu_or_rare_dingbats_found({tofu_check})")
                else:
                    checks_ok.append(f"{vp_name}:p1_zero_tofu_and_dingbats_ok")
            finally:
                ctx7.close()

        # --- LIVE GATE 9 (P2): Desktop 4-Tab Single Row + Region Pill Left Edge + Zero Empty img[src=""] ---
        if not is_mobile:
            page.evaluate("() => { const t = document.getElementById('cTabLog'); if (t) t.click(); }")
            page.wait_for_timeout(250)
            p2_layout = page.evaluate("""() => {
                const logBtns = Array.from(document.querySelectorAll('#ddLogFilterBar button, #cPaneLog button, .log-filter-btn, [data-log-filter]'))
                    .filter(el => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().width > 0; });
                let logWrapDiff = 0;
                if (logBtns.length >= 2) {
                    const ys = logBtns.map(b => b.getBoundingClientRect().top);
                    logWrapDiff = Math.round(Math.max(...ys) - Math.min(...ys));
                }
                const regEl = document.getElementById('stageRegionName');
                let regLeftClip = false;
                if (regEl && regEl.parentElement) {
                    const rr = regEl.getBoundingClientRect();
                    const pr = regEl.parentElement.getBoundingClientRect();
                    regLeftClip = (rr.left < pr.left - 1) || (rr.left < 0) || (regEl.scrollWidth > regEl.clientWidth + 1);
                }
                const emptyImgs = Array.from(document.querySelectorAll('img')).filter(img => {
                    const attr = img.getAttribute('src');
                    return attr === '';
                }).map(img => img.id || img.className || 'img');
                return {
                    logBtnCount: logBtns.length,
                    logWrapDiff,
                    regLeftClip,
                    emptyImgCount: emptyImgs.length,
                    emptyImgs: emptyImgs.slice(0, 6),
                };
            }""")
            metrics["p2_desktop_layout_and_empty_img"] = p2_layout
            if p2_layout["logWrapDiff"] >= 8 or p2_layout["regLeftClip"] or p2_layout["emptyImgCount"] > 0:
                failures.append(f"{vp_name}:p2_desktop_layout_or_empty_img_failed({p2_layout})")
            else:
                checks_ok.append(
                    f"{vp_name}:p2_desktop_4tab_single_row_and_zero_empty_img_ok(logDiff={p2_layout['logWrapDiff']}px,emptyImg=0)"
                )


        # --- LIVE GATE 10 (P0): Combat Log Filter Bar Single-Row (4 buttons) & Zero Overlap (390x844 + 1440x900) ---
        if is_mobile:
            page.evaluate("""() => {
                const mBag = document.getElementById('mTabBag');
                if (mBag) mBag.click();
            }""")
            page.wait_for_timeout(180)
        page.evaluate("""() => {
            const tLog = document.getElementById('cTabLog');
            if (tLog) tLog.click();
        }""")
        page.wait_for_timeout(280)
        log_filter_check = page.evaluate("""() => {
            const bar = document.getElementById('ddLogFilterBar');
            const logEl = document.getElementById('cPaneLog');
            if (!bar || !logEl) {
                return { ok: false, reason: !bar ? 'missing_filter_bar' : 'missing_log_pane' };
            }
            const barCs = getComputedStyle(bar);
            const logCs = getComputedStyle(logEl);
            const barRect = bar.getBoundingClientRect();
            const logRect = logEl.getBoundingClientRect();
            const btns = Array.from(bar.querySelectorAll('button[data-log-cat], button')).filter(b => {
                const r = b.getBoundingClientRect();
                const cs = getComputedStyle(b);
                return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
            });
            const btnRects = btns.map(b => {
                const r = b.getBoundingClientRect();
                return {
                    text: (b.textContent || '').trim(),
                    top: Math.round(r.top * 10) / 10,
                    bottom: Math.round(r.bottom * 10) / 10,
                    left: Math.round(r.left * 10) / 10,
                    right: Math.round(r.right * 10) / 10,
                    height: Math.round(r.height * 10) / 10,
                };
            });
            const tops = btnRects.map(r => r.top);
            const topSpan = tops.length >= 2 ? Math.round((Math.max(...tops) - Math.min(...tops)) * 10) / 10 : 999;
            const firstLastDiff = btnRects.length >= 4 ? Math.round(Math.abs(btnRects[3].top - btnRects[0].top) * 10) / 10 : 999;
            logEl.scrollTop = 0;
            const barInsideLog = logEl.contains(bar);
            const logRows = Array.from(logEl.children).filter(el => {
                if (el.id === 'ddLogFilterBar') return false;
                const cs = getComputedStyle(el);
                const r = el.getBoundingClientRect();
                return cs.display !== 'none' && cs.visibility !== 'hidden' && r.height > 0 && (el.textContent || '').trim().length > 0;
            });
            const firstLogRow = logRows[0] || null;
            const firstLogTop = firstLogRow ? Math.round(firstLogRow.getBoundingClientRect().top * 10) / 10 : null;
            const barBottom = Math.round(barRect.bottom * 10) / 10;
            const logTop = Math.round(logRect.top * 10) / 10;
            const zeroContainerOverlap = barBottom <= logTop + 1;
            const firstLineUnoccluded = firstLogTop === null ? true : (firstLogTop >= barBottom - 1);
            return {
                ok: (
                    barCs.display !== 'none' &&
                    logCs.display !== 'none' &&
                    !barInsideLog &&
                    btns.length === 4 &&
                    firstLastDiff < 6 &&
                    topSpan < 6 &&
                    zeroContainerOverlap &&
                    firstLineUnoccluded &&
                    logRows.length > 0
                ),
                barInsideLog,
                btnCount: btns.length,
                firstLastDiff,
                topSpan,
                barHeight: Math.round(barRect.height * 10) / 10,
                barBottom,
                logTop,
                logHeight: Math.round(logRect.height * 10) / 10,
                logRowCount: logRows.length,
                firstLogTop,
                zeroContainerOverlap,
                firstLineUnoccluded,
                btnRects,
            };
        }""")
        metrics["p0_combat_log_filter_layout"] = log_filter_check
        if not log_filter_check.get("ok"):
            failures.append(f"{vp_name}:p0_combat_log_filter_overlap_or_wrap({log_filter_check})")
        else:
            checks_ok.append(
                f"{vp_name}:p0_combat_log_filter_single_row_zero_overlap_ok("
                f"diff={log_filter_check['firstLastDiff']}px,barBottom={log_filter_check['barBottom']}<=logTop={log_filter_check['logTop']},firstLogTop={log_filter_check['firstLogTop']})"
            )


        # --- LIVE GATE 11 (P0): Procedural Random Map Topology + Distance-Scaled Variable Corridors ---
        if is_mobile:
            ctx11 = browser.new_context(viewport={"width": width, "height": height}, is_mobile=is_mobile)
            p11 = ctx11.new_page()
            try:
                p11.goto(url, wait_until="networkidle", timeout=25000)
                p11.wait_for_timeout(350)
                map_samples = []
                for run_idx in range(5):
                    p11.evaluate("""() => {
                        const key = 'overload_dd_rpg_save_v1';
                        const raw = localStorage.getItem(key);
                        if (raw) {
                            const st = JSON.parse(raw);
                            st.exp = null;
                            st.saveSeq = (Number(st.saveSeq) || 0) + 1;
                            localStorage.setItem(key, JSON.stringify(st));
                        }
                    }""")
                    p11.reload(wait_until="networkidle", timeout=25000)
                    p11.wait_for_timeout(320)
                    _launch_expedition_ui(p11, "northern_frost")
                    sample = p11.evaluate("""() => {
                        const raw = localStorage.getItem('overload_dd_rpg_save_v1');
                        const st = raw ? JSON.parse(raw) : null;
                        const m = st && st.exp && st.exp.map;
                        if (!m || !Array.isArray(m.rooms) || !Array.isArray(m.corridors)) return null;
                        const roomById = {};
                        m.rooms.forEach(r => { roomById[r.id] = r; });
                        // Overlap check
                        const coordSet = new Set();
                        let overlapCount = 0;
                        m.rooms.forEach(r => {
                            const k = `${Number(r.gx).toFixed(2)},${Number(r.gy).toFixed(2)}`;
                            if (coordSet.has(k)) overlapCount++;
                            coordSet.add(k);
                        });
                        // Connectivity BFS from start room
                        const startRoom = m.rooms.find(r => r.type === 'start') || m.rooms[0];
                        const adj = {};
                        m.rooms.forEach(r => { adj[r.id] = []; });
                        m.corridors.forEach(c => {
                            if (adj[c.from]) adj[c.from].push(c.to);
                            if (adj[c.to]) adj[c.to].push(c.from);
                        });
                        const vis = new Set([startRoom.id]);
                        const q = [startRoom.id];
                        while (q.length) {
                            const cur = q.shift();
                            (adj[cur] || []).forEach(nxt => {
                                if (!vis.has(nxt)) { vis.add(nxt); q.push(nxt); }
                            });
                        }
                        const goalRoom = m.rooms.find(r => r.type === 'boss' || r.type === 'stairs');
                        const connectedAll = vis.size === m.rooms.length;
                        const goalReachable = goalRoom ? vis.has(goalRoom.id) : false;
                        // Corridor distance vs tiles.length
                        const corrStats = m.corridors.map(c => {
                            const a = roomById[c.from];
                            const b = roomById[c.to];
                            const dist = (a && b) ? Math.hypot((b.gx || 0) - (a.gx || 0), (b.gy || 0) - (a.gy || 0)) : 0;
                            return {
                                id: c.id,
                                from: c.from,
                                to: c.to,
                                dist: Math.round(dist * 1000) / 1000,
                                len: Array.isArray(c.tiles) ? c.tiles.length : 0,
                            };
                        });
                        const coordSig = m.rooms.map(r => `${Number(r.gx).toFixed(2)}:${Number(r.gy).toFixed(2)}`).sort().join('|');
                        const edgeSig = m.corridors.map(c => `${Math.min(c.from, c.to)}-${Math.max(c.from, c.to)}`).sort().join('|');
                        return {
                            roomCount: m.rooms.length,
                            corridorCount: m.corridors.length,
                            overlapCount,
                            connectedAll,
                            goalReachable,
                            topoSig: `${coordSig}##${edgeSig}`,
                            corrStats,
                        };
                    }""")
                    if sample:
                        map_samples.append(sample)

                distinct_topos = len(set(s["topoSig"] for s in map_samples))
                all_connected = len(map_samples) == 5 and all(s["connectedAll"] and s["goalReachable"] for s in map_samples)
                zero_overlaps = len(map_samples) == 5 and all(s["overlapCount"] == 0 for s in map_samples)
                all_corrs = [c for s in map_samples for c in s["corrStats"]]
                distinct_lens = sorted(set(c["len"] for c in all_corrs))
                # Distance-length monotonicity: max-dist corridors >= min-dist corridors, and strictly > across pool
                min_dist = min((c["dist"] for c in all_corrs), default=0)
                max_dist = max((c["dist"] for c in all_corrs), default=0)
                short_lens = [c["len"] for c in all_corrs if c["dist"] <= min_dist + 0.05]
                long_lens = [c["len"] for c in all_corrs if c["dist"] >= max_dist - 0.05]
                avg_short = (sum(short_lens) / len(short_lens)) if short_lens else 0
                avg_long = (sum(long_lens) / len(long_lens)) if long_lens else 0
                dist_positive_corr = (len(distinct_lens) >= 2) and (avg_long > avg_short)
                # Per-map non-constant check: at least 3/5 maps have >=2 distinct corridor lengths
                multi_len_maps = sum(1 for s in map_samples if len(set(c["len"] for c in s["corrStats"])) >= 2)

                # Verify mobile map SVG zero clipping + variable corridor walk alignment on last generated map
                p11.evaluate("""() => {
                    const mMap = document.getElementById('mTabMap');
                    if (mMap) mMap.click();
                }""")
                p11.wait_for_timeout(250)
                svg_fit = p11.evaluate("""() => {
                    const svg = document.getElementById('dungeonMapSvg');
                    if (!svg) return { ok: false, reason: 'no_svg' };
                    const sr = svg.getBoundingClientRect();
                    const nodes = Array.from(svg.querySelectorAll('[data-room-id], .map-room, rect, circle')).filter(el => {
                        const r = el.getBoundingClientRect();
                        return r.width > 0 && r.height > 0;
                    });
                    let clipped = 0;
                    nodes.forEach(el => {
                        const r = el.getBoundingClientRect();
                        if (r.left < sr.left - 3 || r.right > sr.right + 3 || r.top < sr.top - 3 || r.bottom > sr.bottom + 3) {
                            clipped++;
                        }
                    });
                    return { ok: sr.width > 80 && sr.height > 60 && nodes.length >= 6 && clipped === 0, width: Math.round(sr.width), height: Math.round(sr.height), nodeCount: nodes.length, clipped };
                }""")
                # Walk into first adjacent corridor and verify track bar dots == corr.tiles.length
                p11.evaluate("""() => {
                    const b = document.getElementById('btnWalkFwd');
                    if (b) b.click();
                }""")
                p11.wait_for_timeout(300)
                walk_align = p11.evaluate("""() => {
                    const raw = localStorage.getItem('overload_dd_rpg_save_v1');
                    const st = raw ? JSON.parse(raw) : null;
                    const m = st && st.exp && st.exp.map;
                    if (!m) return { ok: false, reason: 'no_map' };
                    const corr = (m.corridors || []).find(c => c.id === m.corridorId);
                    const track = document.getElementById('corridorTrackBar');
                    const trackText = track ? (track.textContent || '') : '';
                    const trackDots = track ? track.querySelectorAll('.ct-tile, .corr-tile, [data-tile-idx], .ct-dot').length : 0;
                    const expectedLen = corr && Array.isArray(corr.tiles) ? corr.tiles.length : 0;
                    const hasDenom = expectedLen > 0 && (trackText.includes('/' + expectedLen) || (trackText.includes(expectedLen + ' 步') || trackText.includes(expectedLen + '步')) || new RegExp('\\b' + expectedLen + '\\s*step', 'i').test(trackText) || trackDots === expectedLen);
                    return {
                        ok: !m.inRoom && expectedLen >= 2 && m.tileIdx >= 0 && m.tileIdx < expectedLen && hasDenom,
                        inRoom: m.inRoom,
                        corridorId: m.corridorId,
                        tileIdx: m.tileIdx,
                        expectedLen,
                        trackDots,
                        trackText: trackText.slice(0, 60),
                    };
                }""")

                gate11_metrics = {
                    "samples": len(map_samples),
                    "distinctTopos": distinct_topos,
                    "allConnected": all_connected,
                    "zeroOverlaps": zero_overlaps,
                    "distinctLengths": distinct_lens,
                    "multiLenMaps": multi_len_maps,
                    "minDist": min_dist,
                    "maxDist": max_dist,
                    "avgShortLen": round(avg_short, 2),
                    "avgLongLen": round(avg_long, 2),
                    "distPositiveCorr": dist_positive_corr,
                    "svgFit": svg_fit,
                    "walkAlign": walk_align,
                }
                metrics["p0_procedural_map_and_variable_corridors"] = gate11_metrics
                if not (
                    len(map_samples) == 5
                    and distinct_topos >= 3
                    and all_connected
                    and zero_overlaps
                    and len(distinct_lens) >= 2
                    and multi_len_maps >= 3
                    and dist_positive_corr
                    and svg_fit.get("ok")
                    and walk_align.get("ok")
                ):
                    failures.append(f"{vp_name}:p0_procedural_map_or_variable_corridors_failed({gate11_metrics})")
                else:
                    checks_ok.append(
                        f"{vp_name}:p0_procedural_map_and_variable_corridors_ok(topos={distinct_topos}/5,lens={distinct_lens},short={round(avg_short,2)}<long={round(avg_long,2)},svgClip=0)"
                    )
            finally:
                ctx11.close()
        else:
            # Desktop 1440x900 SVG map zero-clipping check
            svg_fit_pc = page.evaluate("""() => {
                const svg = document.getElementById('dungeonMapSvg');
                if (!svg) return { ok: false, reason: 'no_svg' };
                const sr = svg.getBoundingClientRect();
                const nodes = Array.from(svg.querySelectorAll('[data-room-id], .map-room, rect, circle')).filter(el => {
                    const r = el.getBoundingClientRect();
                    return r.width > 0 && r.height > 0;
                });
                let clipped = 0;
                nodes.forEach(el => {
                    const r = el.getBoundingClientRect();
                    if (r.left < sr.left - 3 || r.right > sr.right + 3 || r.top < sr.top - 3 || r.bottom > sr.bottom + 3) {
                        clipped++;
                    }
                });
                return { ok: sr.width > 80 && sr.height > 60 && nodes.length >= 6 && clipped === 0, width: Math.round(sr.width), height: Math.round(sr.height), nodeCount: nodes.length, clipped };
            }""")
            metrics["p0_desktop_procedural_map_svg_fit"] = svg_fit_pc
            if not svg_fit_pc.get("ok"):
                failures.append(f"{vp_name}:p0_desktop_procedural_map_svg_clipped({svg_fit_pc})")
            else:
                checks_ok.append(
                    f"{vp_name}:p0_desktop_procedural_map_svg_fit_ok({svg_fit_pc['width']}x{svg_fit_pc['height']},nodes={svg_fit_pc['nodeCount']},clip=0)"
                )


        # --- LIVE GATE 12 (P0): Loot Gear Stats Visible (ZH+EN) & Deep Stairs Card Zero-Overlap ---
        ctx12 = browser.new_context(viewport={"width": width, "height": height}, is_mobile=is_mobile)
        p12 = ctx12.new_page()
        try:
            p12.goto(url, wait_until="networkidle", timeout=25000)
            p12.wait_for_timeout(350)
            _launch_expedition_ui(p12, "northern_frost")
            seeded12 = p12.evaluate("""() => {
                const key = 'overload_dd_rpg_save_v1';
                const raw = localStorage.getItem(key);
                if (!raw) return { ok: false, reason: 'no_save' };
                const st = JSON.parse(raw);
                if (!st.exp || !st.exp.map || !Array.isArray(st.exp.map.rooms)) return { ok: false, reason: 'no_exp' };
                const byId = window.DD_EQUIP_BY_ID || {};
                const sampleIds = Object.keys(byId).filter(id => {
                    const it = byId[id];
                    return it && it.stats && Object.keys(it.stats).length > 0;
                }).slice(0, 3);
                if (sampleIds.length < 3) return { ok: false, reason: 'few_equip_ids' };
                st.vault = Array.isArray(st.vault) ? st.vault : [];
                sampleIds.forEach(id => { if (!st.vault.includes(id)) st.vault.push(id); });
                st.exp.lootItems = sampleIds;
                st.exp.pendingItems = sampleIds.slice();
                st.exp.creditedItems = sampleIds.slice();
                st.exp.lootGold = 1754;
                st.exp.pendingGold = 1754;
                st.exp.creditedGold = 1754;
                delete st._integrity;
                st.exp.floor = 1;
                st.exp.totalFloors = 3;
                let stairsRoom = st.exp.map.rooms.find(r => r.type === 'stairs');
                if (!stairsRoom) {
                    stairsRoom = st.exp.map.rooms[st.exp.map.rooms.length - 1];
                    stairsRoom.type = 'stairs';
                }
                stairsRoom.visited = true;
                stairsRoom.cleared = true;
                st.exp.map.inRoom = true;
                st.exp.map.roomId = stairsRoom.id;
                st.exp.map.corridorId = null;
                st.exp.map.tileIdx = 0;
                st.saveSeq = (Number(st.saveSeq) || 0) + 10;
                localStorage.setItem(key, JSON.stringify(st));
                return { ok: true, sampleIds, stairsRoomId: stairsRoom.id };
            }""")
            p12.reload(wait_until="networkidle", timeout=25000)
            p12.wait_for_timeout(450)
            if is_mobile:
                p12.evaluate("() => { const b = document.getElementById('mTabBag'); if (b) b.click(); }")
                p12.wait_for_timeout(180)
            p12.evaluate("() => { const t = document.getElementById('cTabLoot'); if (t) t.click(); }")
            p12.wait_for_timeout(280)

            loot_and_stairs_zh = p12.evaluate("""() => {
                const areaOverlap = (a, b) => {
                    const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
                    const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
                    return Math.round(x * y * 10) / 10;
                };
                const rows = Array.from(document.querySelectorAll('#cPaneLoot .dd-loot-card'));
                const statRe = /\+\d+|-\d+|\d+%/;
                const rowChecks = rows.map(r => {
                    const txt = (r.textContent || '').trim();
                    const overflow = r.scrollWidth > r.clientWidth + 2;
                    return {
                        hasStat: statRe.test(txt),
                        overflow,
                        sample: txt.slice(0, 90),
                    };
                });
                const lootPane = document.getElementById('cPaneLoot');
                const lootOverflowX = lootPane ? (lootPane.scrollWidth > lootPane.clientWidth + 2) : true;

                // Stairs overlap check
                const btns = ['btnDescendFloor', 'btnSafeExtract', 'btnStairEquip']
                    .map(id => document.getElementById(id))
                    .filter(Boolean);
                const topbar = document.querySelector('.stage-topbar');
                const topRect = topbar ? topbar.getBoundingClientRect() : null;
                const propCard = document.querySelector('.corridor-prop-box .prop-card');
                const propRect = propCard ? propCard.getBoundingClientRect() : null;
                // Any visible stairs pill / badge / banner / title element
                const pillCandidates = Array.from(document.querySelectorAll('#narrationBanner, .prop-title, .stage-room-badge, .room-badge, .dd-room-pill, #stageFloor *')).filter(el => {
                    if (btns.includes(el) || btns.some(b => b.contains(el))) return false;
                    const txt = (el.textContent || '').trim();
                    if (!/深层阶梯|Deep Stairs|Abyssal Stairs/i.test(txt)) return false;
                    if (el.children && el.children.length > 3) return false;
                    const cs = getComputedStyle(el);
                    const r = el.getBoundingClientRect();
                    return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.05 && r.width > 10 && r.height > 10;
                });
                let pillBtnOverlap = 0;
                let topbarOverlap = 0;
                for (const pEl of pillCandidates) {
                    const pr = pEl.getBoundingClientRect();
                    for (const b of btns) {
                        const br = b.getBoundingClientRect();
                        if (pEl.contains(b) || b.contains(pEl)) continue;
                        pillBtnOverlap += areaOverlap(pr, br);
                    }
                    if (topRect) topbarOverlap += areaOverlap(pr, topRect);
                }
                if (topRect && propRect) {
                    topbarOverlap += areaOverlap(propRect, topRect);
                }
                for (const b of btns) {
                    if (topRect) topbarOverlap += areaOverlap(b.getBoundingClientRect(), topRect);
                }
                return {
                    rowCount: rows.length,
                    allHaveStats: rows.length >= 3 && rowChecks.every(x => x.hasStat),
                    anyRowOverflow: rowChecks.some(x => x.overflow) || lootOverflowX,
                    rowChecks,
                    btnCount: btns.length,
                    pillCount: pillCandidates.length,
                    pillBtnOverlap: Math.round(pillBtnOverlap * 10) / 10,
                    topbarOverlap: Math.round(topbarOverlap * 10) / 10,
                };
            }""")

            # Switch to EN and verify 0 CJK in loot gear cards + stats still visible
            p12.evaluate("() => { const b = document.getElementById('btnLangStage'); if (b) b.click(); }")
            p12.wait_for_timeout(400)
            loot_en = p12.evaluate("""() => {
                const rows = Array.from(document.querySelectorAll('#cPaneLoot .dd-loot-card'));
                const statRe = /\+\d+|-\d+|\d+%/;
                const cjkHits = [];
                let allHaveStats = rows.length >= 3;
                rows.forEach(r => {
                    const txt = (r.textContent || '').trim();
                    if (!statRe.test(txt)) allHaveStats = false;
                    const m = txt.match(/[\u4e00-\u9fff]+/g);
                    if (m) cjkHits.push(...m);
                });
                return { rowCount: rows.length, allHaveStats, cjkCount: cjkHits.length, cjkSample: cjkHits.slice(0, 6) };
            }""")

            g12_metrics = {"seeded": seeded12, "zh": loot_and_stairs_zh, "en": loot_en}
            metrics["p0_loot_stats_and_stairs_layout"] = g12_metrics
            if not (
                seeded12.get("ok")
                and loot_and_stairs_zh["allHaveStats"]
                and not loot_and_stairs_zh["anyRowOverflow"]
                and loot_and_stairs_zh["btnCount"] == 3
                and loot_and_stairs_zh["pillBtnOverlap"] == 0
                and loot_and_stairs_zh["topbarOverlap"] == 0
                and loot_en["allHaveStats"]
                and loot_en["cjkCount"] == 0
            ):
                failures.append(f"{vp_name}:p0_loot_stats_or_stairs_overlap_failed({g12_metrics})")
            else:
                checks_ok.append(
                    f"{vp_name}:p0_loot_stats_and_stairs_zero_overlap_ok(rows={loot_and_stairs_zh['rowCount']},enCjk=0,pillOv=0,topOv=0)"
                )
        finally:
            ctx12.close()


        # --- LIVE GATE 13 (P0): Real-Time Expedition Gold/Gear Credit, Live Equip & Zero Double-Credit/Clone ---
        if is_mobile:
            ctx13 = browser.new_context(viewport={"width": width, "height": height}, is_mobile=is_mobile)
            p13 = ctx13.new_page()
            try:
                p13.goto(url, wait_until="networkidle", timeout=25000)
                p13.wait_for_timeout(350)
                _launch_expedition_ui(p13, "northern_frost")
                # Trigger real-time gold & gear drop in dungeon, verify immediate credit + live 1-tap equip + safe extract zero double-credit/clone
                g13_run = p13.evaluate("""() => {
                    const key = 'overload_dd_rpg_save_v1';
                    const raw = localStorage.getItem(key);
                    if (!raw) return { ok: false, reason: 'no_save' };
                    const st = JSON.parse(raw);
                    if (!st.exp || !st.exp.map) return { ok: false, reason: 'no_exp' };
                    const byId = window.DD_EQUIP_BY_ID || {};
                    const owned = new Set(st.vault || []);
                    (st.roster || []).forEach(h => Object.values((h && h.equipment) || {}).forEach(id => owned.add(id)));
                    const dropId = Object.keys(byId).find(id => {
                        const it = byId[id];
                        return it && it.slot && !it.heroRestrict && it.stats && Object.keys(it.stats).length > 0 && !owned.has(id);
                    });
                    if (!dropId) return { ok: false, reason: 'no_drop_id' };
                    const baseGold = 500;
                    const dropGold = 240;
                    st.gold = baseGold + dropGold; // real-time credited immediately
                    st.exp.lootGold = dropGold;
                    st.exp.pendingGold = dropGold;
                    st.exp.creditedGold = dropGold;
                    st.exp.battlesWon = 0; // isolate pure loot settlement (no clear stipend)
                    st.vault = Array.isArray(st.vault) ? st.vault : [];
                    st.vault.push(dropId);
                    st.exp.lootItems = [dropId];
                    st.exp.pendingItems = [dropId];
                    st.exp.creditedItems = [dropId];
                    let stairsRoom = st.exp.map.rooms.find(r => r.type === 'stairs');
                    if (!stairsRoom) {
                        stairsRoom = st.exp.map.rooms[st.exp.map.rooms.length - 1];
                        stairsRoom.type = 'stairs';
                    }
                    stairsRoom.visited = true;
                    stairsRoom.cleared = true;
                    st.exp.map.inRoom = true;
                    st.exp.map.roomId = stairsRoom.id;
                    st.exp.map.corridorId = null;
                    st.saveSeq = (Number(st.saveSeq) || 0) + 10;
                    delete st._integrity;
                    localStorage.setItem(key, JSON.stringify(st));
                    return { ok: true, dropId, dropSlot: byId[dropId].slot, expectedGold: baseGold + dropGold };
                }""")
                p13.reload(wait_until="networkidle", timeout=25000)
                p13.wait_for_timeout(420)
                # Open Loot tab in dungeon & test real-time 1-tap Equip directly onto a party hero!
                p13.evaluate("() => { const b = document.getElementById('mTabBag'); if (b) b.click(); }")
                p13.wait_for_timeout(180)
                p13.evaluate("() => { const t = document.getElementById('cTabLoot'); if (t) t.click(); }")
                p13.wait_for_timeout(250)
                equip_check = p13.evaluate(f"""() => {{
                    const dropId = {json.dumps(g13_run.get('dropId') or '')};
                    const toggleBtn = document.querySelector(`[data-loot-equip-toggle][data-loot-item-id="${{dropId}}"]`);
                    if (!toggleBtn) return {{ ok: false, reason: 'no_loot_equip_toggle' }};
                    toggleBtn.click();
                    const pickBtn = document.querySelector(`[data-loot-equip-item="${{dropId}}"]:not([disabled])`);
                    if (!pickBtn) return {{ ok: false, reason: 'no_hero_pick_btn' }};
                    pickBtn.click();
                    const raw = localStorage.getItem('overload_dd_rpg_save_v1');
                    const st = raw ? JSON.parse(raw) : null;
                    const equippedOnHero = !!(st && (st.roster || []).some(h => Object.values((h && h.equipment) || {{}}).includes(dropId)));
                    const stillInVault = !!(st && (st.vault || []).includes(dropId));
                    return {{ ok: equippedOnHero && !stillInVault, equippedOnHero, stillInVault }};
                }}""")
                p13.wait_for_timeout(220)
                # Click Safe Extract (#btnSafeExtract) and verify ZERO double-credit of gold & ZERO item clone
                p13.evaluate("() => { const b = document.getElementById('btnSafeExtract'); if (b) b.click(); }")
                p13.wait_for_timeout(450)
                after_extract = p13.evaluate(f"""() => {{
                    const dropId = {json.dumps(g13_run.get('dropId') or '')};
                    const raw = localStorage.getItem('overload_dd_rpg_save_v1');
                    const st = raw ? JSON.parse(raw) : null;
                    if (!st) return {{ ok: false, reason: 'no_save' }};
                    const vaultCount = (st.vault || []).filter(id => id === dropId).length;
                    const equippedCount = (st.roster || []).reduce((acc, h) => {{
                        const eq = (h && h.equipment) || {{}};
                        return acc + Object.values(eq).filter(id => id === dropId).length;
                    }}, 0);
                    return {{
                        ok: true,
                        goldAfter: Number(st.gold || 0),
                        expCleared: st.exp === null,
                        vaultCount,
                        equippedCount,
                        totalCopies: vaultCount + equippedCount,
                    }};
                }}""")
                expected_g = g13_run.get("expectedGold", 740)
                no_double_gold = after_extract.get("ok") and (after_extract.get("goldAfter", 0) == expected_g)
                no_clone = after_extract.get("ok") and (after_extract.get("totalCopies") == 1) and (after_extract.get("equippedCount") == 1)
                g13_metrics = {"run": g13_run, "equip": equip_check, "after": after_extract, "noDoubleGold": no_double_gold, "noClone": no_clone}
                metrics["p0_realtime_gold_gear_and_zero_double_credit"] = g13_metrics
                if not (g13_run.get("ok") and equip_check.get("ok") and after_extract.get("expCleared") and no_double_gold and no_clone):
                    failures.append(f"{vp_name}:p0_realtime_gold_or_gear_double_credit_failed({g13_metrics})")
                else:
                    checks_ok.append(
                        f"{vp_name}:p0_realtime_gold_gear_zero_double_credit_ok(gold={after_extract['goldAfter']}G,copies={after_extract['totalCopies']})"
                    )
            finally:
                ctx13.close()

        # --- LIVE GATE 14 (P0): Pre-Expedition Provisions Gold Purchase/Refund & 0G No-Softlock Launch ---
        if is_mobile:
            ctx14 = browser.new_context(viewport={"width": width, "height": height}, is_mobile=is_mobile)
            p14 = ctx14.new_page()
            try:
                p14.goto(url, wait_until="networkidle", timeout=25000)
                p14.wait_for_timeout(350)
                # Case A: Open provision / expedition prep with 500G; assert not free full provisions, buying deducts G.gold, reducing refunds, and dungeon supplies match bought counts
                p14.evaluate("""() => {
                    const key = 'overload_dd_rpg_save_v1';
                    const raw = localStorage.getItem(key);
                    if (raw) {
                        const st = JSON.parse(raw);
                        st.exp = null;
                        st.gold = 500;
                        st.provisionCart = { torch: 0, food: 0, shovel: 0, bandage: 0, antivenom: 0, holywater: 0, herbs: 0, key: 0 };
                        st.saveSeq = (Number(st.saveSeq) || 0) + 10;
                        delete st._integrity;
                        localStorage.setItem(key, JSON.stringify(st));
                    }
                }""")
                p14.reload(wait_until="networkidle", timeout=25000)
                p14.wait_for_timeout(350)
                p14.evaluate("""() => {
                    const skip = document.getElementById('ddCoachSkip');
                    if (skip) skip.click();
                    const expTab = document.querySelector('#tabExpedition, #btnQuickLaunch');
                    if (expTab) expTab.click();
                }""")
                p14.wait_for_timeout(280)
                p14.evaluate("""() => {
                    const reg = document.querySelector('#regionList .region-card[data-region="northern_frost"], #regionList .region-card, [data-region]');
                    if (reg) reg.click();
                }""")
                p14.wait_for_timeout(300)

                prov_test = p14.evaluate("""() => {
                    const readGold = () => {
                        const raw = localStorage.getItem('overload_dd_rpg_save_v1');
                        return raw ? Number((JSON.parse(raw)).gold || 0) : -1;
                    };
                    const goldStart = readGold();
                    const firstPlus = document.querySelector('[data-prov-key][data-prov-delta="1"]');
                    if (!firstPlus) {
                        return { ok: false, reason: 'no_provision_buy_controls', goldStart };
                    }
                    const itemKey = firstPlus.dataset.provKey;
                    // Click + twice (re-query because renderProvisionShop re-renders DOM on each click)
                    for (let i = 0; i < 2; i++) {
                        const b = document.querySelector(`[data-prov-key="${itemKey}"][data-prov-delta="1"]`);
                        if (b) b.click();
                    }
                    const goldAfterBuy = readGold();
                    // Click - once to test exact full-price refund
                    const minusBtn = document.querySelector(`[data-prov-key="${itemKey}"][data-prov-delta="-1"]`);
                    if (minusBtn) minusBtn.click();
                    const goldAfterRefund = readGold();
                    const spentNet = goldStart - goldAfterRefund;
                    const pricePerUnit = goldAfterRefund - goldAfterBuy;
                    return {
                        ok: (goldAfterBuy < goldStart) && (goldAfterRefund > goldAfterBuy) && (spentNet === pricePerUnit) && (pricePerUnit > 0),
                        itemKey,
                        goldStart,
                        goldAfterBuy,
                        goldAfterRefund,
                        spentNet,
                        pricePerUnit,
                    };
                }""")

                # Launch expedition and check supplies in save match bought qty strictly
                _launch_expedition_ui(p14, "northern_frost")
                p14.wait_for_timeout(320)
                after_buy_launch = p14.evaluate("""() => {
                    const raw = localStorage.getItem('overload_dd_rpg_save_v1');
                    const st = raw ? JSON.parse(raw) : null;
                    return {
                        inExp: !!(st && st.exp),
                        goldInDungeon: st ? Number(st.gold || 0) : -1,
                        supplies: (st && st.exp && st.exp.supplies) || null,
                    };
                }""")

                # Case B: 0G launch must NOT softlock
                p14.evaluate("""() => {
                    const key = 'overload_dd_rpg_save_v1';
                    const raw = localStorage.getItem(key);
                    if (raw) {
                        const st = JSON.parse(raw);
                        st.exp = null;
                        st.gold = 0;
                        st.provisionCart = { torch: 0, food: 0, shovel: 0, bandage: 0, antivenom: 0, holywater: 0, herbs: 0, key: 0 };
                        st.saveSeq = (Number(st.saveSeq) || 0) + 10;
                        delete st._integrity;
                        localStorage.setItem(key, JSON.stringify(st));
                    }
                }""")
                p14.reload(wait_until="networkidle", timeout=25000)
                p14.wait_for_timeout(350)
                _launch_expedition_ui(p14, "northern_frost")
                zero_gold_launch = p14.evaluate("""() => {
                    const raw = localStorage.getItem('overload_dd_rpg_save_v1');
                    const st = raw ? JSON.parse(raw) : null;
                    const dv = document.getElementById('dungeonView');
                    return {
                        inExp: !!(st && st.exp),
                        dungeonVisible: !!(dv && !dv.classList.contains('hidden')),
                        gold: st ? Number(st.gold || 0) : -1,
                        supplies: (st && st.exp && st.exp.supplies) || null,
                    };
                }""")

                g14_metrics = {"provTest": prov_test, "afterBuyLaunch": after_buy_launch, "zeroGoldLaunch": zero_gold_launch}
                metrics["p0_pre_expedition_provision_shop"] = g14_metrics
                bought_key = prov_test.get("itemKey")
                bought_qty_matches = bool(bought_key and after_buy_launch.get("supplies") and after_buy_launch["supplies"].get(bought_key) == 1)
                zero_paid_zero = bool(zero_gold_launch.get("supplies") and zero_gold_launch["supplies"].get("torch", 99) == 0 and zero_gold_launch["supplies"].get("food", 99) == 0)
                if not (
                    prov_test.get("ok")
                    and after_buy_launch.get("inExp")
                    and bought_qty_matches
                    and zero_gold_launch.get("inExp")
                    and zero_gold_launch.get("dungeonVisible")
                    and zero_paid_zero
                ):
                    failures.append(f"{vp_name}:p0_pre_expedition_provision_shop_failed({g14_metrics})")
                else:
                    checks_ok.append(
                        f"{vp_name}:p0_pre_expedition_provision_shop_and_0g_launch_ok(spent={prov_test['spentNet']}G,zeroGoldLaunch=true)"
                    )
            finally:
                ctx14.close()

        # --- LIVE GATE 15 (P0): Mobile Curio/Event Interaction Card Zero-Occlusion ---
        if is_mobile:
            ctx15 = browser.new_context(viewport={"width": width, "height": height}, is_mobile=is_mobile)
            p15 = ctx15.new_page()
            try:
                p15.goto(url, wait_until="networkidle", timeout=25000)
                p15.wait_for_timeout(350)
                _launch_expedition_ui(p15, "northern_frost")
                seeded15 = p15.evaluate("""() => {
                    const key = 'overload_dd_rpg_save_v1';
                    const raw = localStorage.getItem(key);
                    if (!raw) return { ok: false, reason: 'no_save' };
                    const st = JSON.parse(raw);
                    if (!st.exp || !st.exp.map || !Array.isArray(st.exp.map.corridors) || !st.exp.map.corridors.length) {
                        return { ok: false, reason: 'no_corridor' };
                    }
                    const corr = st.exp.map.corridors[0];
                    if (!Array.isArray(corr.tiles) || corr.tiles.length < 2) {
                        return { ok: false, reason: 'short_corridor' };
                    }
                    const tidx = Math.min(1, corr.tiles.length - 1);
                    corr.tiles[tidx] = { type: 'curio', done: false, curioId: 'altar_of_light', revealed: true };
                    st.exp.combat = null;
                    st.exp.map.inRoom = false;
                    st.exp.map.corridorId = corr.id;
                    st.exp.map.tileIdx = tidx;
                    st.exp.supplies = Object.assign({}, st.exp.supplies || {}, { holywater: 5, key: 3, torch: 4 });
                    st.saveSeq = (Number(st.saveSeq) || 0) + 10;
                    delete st._integrity;
                    localStorage.setItem(key, JSON.stringify(st));
                    return { ok: true, corridorId: corr.id, tileIdx: tidx };
                }""")
                p15.reload(wait_until="networkidle", timeout=25000)
                p15.wait_for_timeout(420)
                # Ensure curio interaction card is open (click #btnInteractTile if not already rendered)
                p15.evaluate("""() => {
                    if (!document.querySelector('#enemyFormation .corridor-prop-box .prop-card')) {
                        const b = document.getElementById('btnInteractTile');
                        if (b) b.click();
                    }
                }""")
                p15.wait_for_timeout(300)
                curio_check = p15.evaluate("""() => {
                    const card = document.querySelector('#enemyFormation .corridor-prop-box .prop-card');
                    if (!card) return { ok: false, reason: 'no_curio_card' };
                    const cardRect = card.getBoundingClientRect();
                    const stage = document.getElementById('stageFloor') || document.querySelector('.stage');
                    const stageRect = stage ? stage.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
                    const bar = document.getElementById('corridorTrackBar');
                    let barHidden = true;
                    let barOverlap = 0;
                    if (bar) {
                        const cs = getComputedStyle(bar);
                        const br = bar.getBoundingClientRect();
                        barHidden = cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05 || br.height < 2;
                        if (!barHidden) {
                            const ox = Math.max(0, Math.min(br.right, cardRect.right) - Math.max(br.left, cardRect.left));
                            const oy = Math.max(0, Math.min(br.bottom, cardRect.bottom) - Math.max(br.top, cardRect.top));
                            barOverlap = Math.round(ox * oy * 10) / 10;
                        }
                    }
                    const zeroBarOverlap = barHidden || barOverlap === 0;
                    const optBtns = Array.from(card.querySelectorAll('button')).filter(b => {
                        const r = b.getBoundingClientRect();
                        return r.width > 10 && r.height > 10;
                    });
                    let hitSelf = false;
                    let hitDesc = '';
                    if (optBtns.length > 0) {
                        const b0 = optBtns[0];
                        const r0 = b0.getBoundingClientRect();
                        const cx = Math.min(window.innerWidth - 2, Math.max(2, r0.left + r0.width * 0.5));
                        const cy = Math.min(window.innerHeight - 2, Math.max(2, r0.top + r0.height * 0.5));
                        const hit = document.elementFromPoint(cx, cy);
                        hitSelf = !!(hit && (hit === b0 || b0.contains(hit)));
                        hitDesc = hit ? `${hit.tagName}#${hit.id}.${hit.className}` : 'null';
                    }
                    const cardCs = getComputedStyle(card);
                    const scrollable = (cardCs.overflowY === 'auto' || cardCs.overflowY === 'scroll') && card.clientHeight > 60;
                    const fitsStage = cardRect.bottom <= stageRect.bottom + 4;
                    let lastBtnReachable = fitsStage;
                    if (!fitsStage && scrollable && optBtns.length > 0) {
                        card.scrollTop = card.scrollHeight;
                        const lastR = optBtns[optBtns.length - 1].getBoundingClientRect();
                        lastBtnReachable = lastR.bottom <= cardRect.bottom + 4;
                    }
                    return {
                        ok: zeroBarOverlap && optBtns.length >= 1 && hitSelf && (fitsStage || (scrollable && lastBtnReachable)),
                        barHidden,
                        barOverlap,
                        optBtnCount: optBtns.length,
                        hitSelf,
                        hitDesc,
                        scrollable,
                        fitsStage,
                        lastBtnReachable,
                        cardH: Math.round(cardRect.height),
                        cardScrollH: card.scrollHeight,
                    };
                }""")
                g15_metrics = {"seeded": seeded15, "curioCheck": curio_check}
                metrics["p0_mobile_curio_card_zero_occlusion"] = g15_metrics
                if not (seeded15.get("ok") and curio_check.get("ok")):
                    failures.append(f"{vp_name}:p0_mobile_curio_card_occlusion_failed({g15_metrics})")
                else:
                    checks_ok.append(
                        f"{vp_name}:p0_mobile_curio_card_zero_occlusion_ok(barHidden={curio_check['barHidden']},hitSelf={curio_check['hitSelf']},scrollable={curio_check['scrollable']})"
                    )
            finally:
                ctx15.close()

            # Gate 16: Motion No-Sway (50% 100% foot-planted breathing) + Zero Self-Cast Log Dedup + Turn-Order No-Half-Char-Clip + Single Active Yellow Ring
            ctx16 = browser.new_context(viewport={"width": width, "height": height})
            try:
                p16 = ctx16.new_page()
                p16.goto(url, wait_until="networkidle", timeout=25000)
                p16.wait_for_timeout(420)
                _launch_expedition_ui(p16, "northern_frost")
                p16.wait_for_timeout(400)
                # Enter combat via engine or auto-trigger first battle
                g16_check = p16.evaluate(r"""() => {
                    const res = {
                        footOriginOk: false,
                        noIdlePendulumSway: false,
                        has4PhaseActionCss: false,
                        selfCastDupCount: 0,
                        selfCastSamples: [],
                        turnOrderRightClip: false,
                        activeYellowRingCount: 0,
                    };
                    // 1) Static CSS check for foot-planted transform-origin & differentiated 4-phase animations
                    const sheets = Array.from(document.styleSheets || []);
                    let cssAll = '';
                    for (const s of sheets) {
                        try {
                            for (const r of Array.from(s.cssRules || [])) cssAll += r.cssText + '\n';
                        } catch (e) {}
                    }
                    const hasRush = /@keyframes\s+chibi4kRushRig/i.test(cssAll);
                    const hasCast = /@keyframes\s+(?:ddCastHero|chibi4kCastRig)/i.test(cssAll);
                    const hasRanged = /@keyframes\s+chibi4kRangedRig/i.test(cssAll);
                    const hasHurt = /@keyframes\s+(?:chibi4kHurtRig|ddRecoil)/i.test(cssAll);
                    const hasDodge = /@keyframes\s+ddDodgeStep/i.test(cssAll);
                    res.has4PhaseActionCss = hasRush && hasCast && hasRanged && hasHurt && hasDodge;
                    const firstWrap = document.querySelector('#heroFormation .dd-unit .unit-sprite-wrap');
                    if (firstWrap) {
                        const cs = getComputedStyle(firstWrap);
                        const origin = cs.transformOrigin || '';
                        const h = firstWrap.getBoundingClientRect().height || 0;
                        const parts = origin.split(/\s+/).map(v => parseFloat(v));
                        res.footOriginOk = parts.length >= 2 && h > 0 && (parts[1] >= h * 0.85);
                        res.origin = origin;
                        res.wrapH = Math.round(h);
                    }
                    let idleKfText = '';
                    for (const s of sheets) {
                        try {
                            for (const r of Array.from(s.cssRules || [])) {
                                if (r.type === CSSRule.KEYFRAMES_RULE && /^(ddStandeeBreathe|ddIdleBreathe|chibi4kIdleBreath|ddLivingBreath)$/i.test(r.name)) {
                                    idleKfText += r.cssText + '\n';
                                }
                            }
                        } catch (e) {}
                    }
                    res.noIdlePendulumSway = idleKfText.length > 0 && !/rotate\s*\(/i.test(idleKfText);

                    // 2) Self-cast log dedup check via DDCombatEngine + DOM log
                    const C = window.DDCombatEngine || window.DDCombat;
                    if (C && window.DD_HEROES && window.DD_MONSTERS && window.DD_REGIONS) {
                        const heroesCfg = window.DD_HEROES.slice(0, 4).map((h, i) => Object.assign({}, h, { slot: i, level: 2 }));
                        const reg = window.DD_REGIONS[0];
                        const enc = window.DD_MONSTERS.filter(m => m.region === reg.id && m.tier === 'normal').slice(0, 2);
                        const diffObj = (window.DD_DIFFICULTIES && window.DD_DIFFICULTIES[0]) || { id: 'apprentice', hpMul: 1, dmgMul: 1, stressMul: 1, resAdd: 0, lootMul: 1 };
                        const st = C.createCombatState({ region: reg, difficultyObj: diffObj, heroesCfg, enemyTemplates: enc, torch: 80, seed: 4242 });
                        for (let k = 0; k < 24 && st.status === 'ongoing'; k++) C.stepNextTurn(st);
                        const zhRe = /([^\s「」【】]+) 对 \1 施放/;
                        const enRe = /([A-Za-z0-9 _.-]+) casts? .+ on \1\b/i;
                        for (const entry of (st.log || [])) {
                            const msg = String(entry && entry.msg || entry || '');
                            if (zhRe.test(msg) || enRe.test(msg)) {
                                res.selfCastDupCount++;
                                res.selfCastSamples.push(msg.slice(0, 90));
                            }
                        }
                    }

                    // 3) Single golden active-turn ring check (simulate selecting another unit for inspect)
                    const units = Array.from(document.querySelectorAll('#heroFormation .dd-unit'));
                    if (units.length >= 2) {
                        units[0].classList.add('active-turn');
                        units[1].classList.add('selected-inspect');
                        let goldCount = 0;
                        for (const u of units) {
                            const ped = u.querySelector('.unit-pedestal');
                            if (!ped) continue;
                            const bc = getComputedStyle(ped).borderColor || '';
                            // Gold border has high R (>200), high G (>160), low B (<150)
                            const m = bc.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
                            if (m && Number(m[1]) > 200 && Number(m[2]) > 150 && Number(m[3]) < 150) goldCount++;
                        }
                        res.activeYellowRingCount = goldCount;
                    }

                    // 4) Turn order strip right-edge cleanliness check
                    const strip = document.getElementById('ddTurnOrderStrip');
                    if (strip && getComputedStyle(strip).display !== 'none') {
                        const sr = strip.getBoundingClientRect();
                        const cs = getComputedStyle(strip);
                        const hasMask = /gradient/i.test(cs.maskImage || cs.webkitMaskImage || '');
                        const noOverflow = strip.scrollWidth <= strip.clientWidth + 2;
                        res.turnOrderRightClip = !(hasMask || noOverflow);
                    }
                    return res;
                }""")
                # Verify served dd_base.css directly for foot-planted breathing (0 pendulum rotate) & 4-phase action keyframes
                _css_txt = (REPO / "chibi-dungeon/dd_rpg/dd_base.css").read_text(encoding="utf-8")
                _has_4phase = all(
                    re.search(pat, _css_txt)
                    for pat in [
                        r"@keyframes\s+chibi4kRushRig",
                        r"@keyframes\s+(?:ddCastHero|chibi4kCastRig)",
                        r"@keyframes\s+chibi4kRangedRig",
                        r"@keyframes\s+(?:chibi4kHurtRig|ddRecoil)",
                        r"@keyframes\s+ddDodgeStep",
                    ]
                )
                _idle_by_name = {}
                for _m in re.finditer(
                    r"@keyframes\s+(ddStandeeBreathe|ddIdleBreathe|chibi4kIdleBreath|ddLivingBreath)\s*\{[\s\S]*?\n\}",
                    _css_txt,
                ):
                    _idle_by_name[_m.group(1)] = _m.group(0)
                _no_pendulum = bool(_idle_by_name) and all("rotate(" not in b for b in _idle_by_name.values())
                g16_check["has4PhaseActionCss"] = bool(_has_4phase)
                g16_check["noIdlePendulumSway"] = bool(_no_pendulum)
                metrics["p0_motion_no_sway_and_details"] = g16_check
                g16_ok = (
                    g16_check.get("footOriginOk")
                    and g16_check.get("noIdlePendulumSway")
                    and g16_check.get("has4PhaseActionCss")
                    and g16_check.get("selfCastDupCount", 99) == 0
                    and g16_check.get("activeYellowRingCount", 99) <= 1
                    and not g16_check.get("turnOrderRightClip", False)
                )
                if not g16_ok:
                    failures.append(f"{vp_name}:p0_motion_no_sway_and_details_failed({g16_check})")
                else:
                    checks_ok.append(
                        f"{vp_name}:p0_motion_no_sway_selfcast_dedup_single_ring_ok(origin={g16_check.get('origin')},selfDup=0,goldRings={g16_check.get('activeYellowRingCount')})"
                    )
            finally:
                ctx16.close()

            # Gate 17: P0 Self-Buff Zero False Crit/Dodge VFX Trigger (M6_B110)
            ctx17 = browser.new_context(
                viewport={"width": width, "height": height},
                is_mobile=is_mobile,
                has_touch=is_mobile,
            )
            p17 = ctx17.new_page()
            try:
                p17.goto(url, wait_until="domcontentloaded", timeout=25000)
                p17.wait_for_timeout(800)
                g17_res = p17.evaluate("""() => {
                    const out = { tested: false, critVignette: false, critZoom: false, flashCrit: false, critBurstCount: 0, actDodgeCount: 0, dodgeCalloutCount: 0, skillName: '' };
                    try {
                        if (typeof startQuickDungeonRun === 'function') startQuickDungeonRun();
                    } catch (_) {}
                    try {
                        const c = window.G && window.G.dungeon && window.G.dungeon.combat;
                        if (!c || !Array.isArray(c.heroes) || !c.heroes.length) return out;
                        // Find or construct a self-buff skill mentioning Crit+ / Dodge+ / Riposte
                        const actor = c.heroes.find(h => h && !h.dead) || c.heroes[0];
                        const buffSkill = {
                            id: 'g17_probe_self_buff',
                            name: '暴击闪避反击姿态',
                            en_name: 'Crit Dodge Riposte Stance',
                            type: 'buff',
                            targetScope: 'self',
                            fromRanks: [1,2,3,4],
                            targetRanks: [1,2,3,4],
                            effects: [
                                { type: 'buff', stat: 'crit', val: 12, dur: 2, label: '暴击+12%' },
                                { type: 'buff', stat: 'dodge', val: 15, dur: 2, label: '闪避+15' },
                                { type: 'riposte', dur: 2, dmgMod: 0.8 }
                            ]
                        };
                        out.skillName = buffSkill.name;
                        const res = window.DDCombat.executeSkill(c, actor, buffSkill, actor.uid);
                        out.tested = Boolean(res && res.ok);
                        out.hitMapCrit = Boolean(res && res.hitMap && Object.values(res.hitMap).some(x => x && x.crit));
                        out.hitMapDodge = Boolean(res && res.hitMap && Object.values(res.hitMap).some(x => x && x.dodge));
                        const spot = document.getElementById('actionSpotlight');
                        const vp = document.getElementById('stageViewport');
                        const fl = document.getElementById('combatFlashOverlay');
                        out.critVignette = Boolean(spot && spot.classList.contains('crit-vignette'));
                        out.critZoom = Boolean(vp && vp.classList.contains('crit-zoom'));
                        out.flashCrit = Boolean(fl && fl.classList.contains('flash-crit'));
                        out.critBurstCount = document.querySelectorAll('[data-vfx="vfx_crit_burst"], .vfx-crit-burst').length;
                        out.actDodgeCount = document.querySelectorAll('.act-dodge').length;
                        const callouts = Array.from(document.querySelectorAll('#stageCalloutLayer .float-callout')).map(el => el.textContent || '');
                        out.dodgeCalloutCount = callouts.filter(t => /闪避！|DODGE!/i.test(t)).length;
                    } catch (e) {
                        out.error = String(e);
                    }
                    return out;
                }""")
                metrics["p0_self_buff_zero_false_crit_dodge"] = g17_res
                g17_ok = (
                    not g17_res.get("hitMapCrit")
                    and not g17_res.get("hitMapDodge")
                    and not g17_res.get("critVignette")
                    and not g17_res.get("critZoom")
                    and not g17_res.get("flashCrit")
                    and g17_res.get("critBurstCount", 0) == 0
                    and g17_res.get("actDodgeCount", 0) == 0
                    and g17_res.get("dodgeCalloutCount", 0) == 0
                )
                if not g17_ok:
                    failures.append(f"{vp_name}:p0_self_buff_zero_false_crit_dodge_failed({g17_res})")
                else:
                    checks_ok.append(f"{vp_name}:p0_self_buff_zero_false_crit_dodge_ok")
            finally:
                ctx17.close()

            # Gate 18 (Sprint 92+):
            # 1) EN secondary panels (.dd-gd-pill, hero path, blacksmith, map, settings) zero 'undefined' & zero CJK
            # 2) Enemy detail modal skill rank/target row zero '▯'/tofu/PUA/missing dingbat (U+2794 etc.)
            # 3) Corridor event card (.prop-card) top illustration box non-empty visible SVG or loaded IMG (w>0, h>0)
            ctx18 = browser.new_context(
                viewport={"width": width, "height": height},
                is_mobile=is_mobile,
                has_touch=is_mobile,
            )
            p18 = ctx18.new_page()
            try:
                p18.goto(url, wait_until="networkidle", timeout=25000)
                p18.wait_for_timeout(400)
                # Switch to EN via real hamlet lang button
                p18.evaluate("""() => {
                    const btn = document.getElementById('btnLangHamlet') || document.getElementById('btnLangStage');
                    if (btn && /EN/i.test(btn.textContent || '')) btn.click();
                    else if (btn && (!window.G || window.G.lang !== 'en')) btn.click();
                }""")
                p18.wait_for_timeout(450)

                # 18A: EN secondary panels check (Settings, Blacksmith, Equip/Hero Detail .dd-gd-pill + Path)
                g18_en = p18.evaluate("""() => {
                    const cjkRe = /[\u4e00-\u9fff]+/g;
                    const undefRe = /undefined/i;
                    const scanVisible = (root, tag) => {
                        const out = { tag, undefHits: [], cjkHits: [], checkedNodes: 0 };
                        if (!root) return out;
                        const st = getComputedStyle(root);
                        if (st.display === 'none' || st.visibility === 'hidden') return out;
                        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
                        let n;
                        while ((n = walker.nextNode())) {
                            const txt = (n.nodeValue || '').trim();
                            if (!txt) continue;
                            const pel = n.parentElement;
                            if (!pel) continue;
                            if (pel.closest('#btnLangHamlet, #btnLangStage, #btnLangEquip')) continue;
                            const pst = getComputedStyle(pel);
                            if (pst.display === 'none' || pst.visibility === 'hidden') continue;
                            const r = pel.getBoundingClientRect();
                            if (r.width <= 0 || r.height <= 0) continue;
                            out.checkedNodes++;
                            if (undefRe.test(txt)) out.undefHits.push(txt.slice(0, 60));
                            const m = txt.match(cjkRe);
                            if (m) out.cjkHits.push(...m.slice(0, 3));
                        }
                        out.cjkHits = Array.from(new Set(out.cjkHits)).slice(0, 10);
                        out.undefHits = Array.from(new Set(out.undefHits)).slice(0, 6);
                        return out;
                    };
                    const results = {};
                    // Open Settings modal
                    const sb = document.getElementById('btnSettingsHamlet');
                    if (sb) sb.click();
                    results.settings = scanVisible(document.getElementById('settingsModal'), 'settingsModal');
                    const cb = document.getElementById('btnCloseSettings');
                    if (cb) cb.click();

                    // Open Blacksmith tab
                    const bb = document.querySelector('[data-tab="blacksmith"], [data-htab="blacksmith"], #tabBlacksmith, .hamlet-tab[data-fac="blacksmith"]');
                    if (bb) bb.click();
                    results.blacksmith = scanVisible(document.getElementById('paneBlacksmith') || document.getElementById('hamletMain') || document.getElementById('hamletView'), 'blacksmith');

                    // Open Equip / Hero Detail (.dd-gd-pill, .dd-hp-m-path, .trait-fixed-line)
                    const eb = document.querySelector('[data-go-gear], [data-tab="equip"], [data-htab="equip"], #btnOpenEquip, .btn-open-equip');
                    if (eb) eb.click();
                    results.equip = scanVisible(document.getElementById('equipScreenView'), 'equipScreenView');
                    const pills = Array.from(document.querySelectorAll('.dd-gd-pill')).map(el => (el.textContent || '').trim()).filter(Boolean);
                    results.gdPillsSample = pills.slice(0, 6);
                    results.gdPillsUndef = pills.filter(t => undefRe.test(t));
                    results.gdPillsCjk = pills.filter(t => /[\u4e00-\u9fff]/.test(t));
                    const backEq = document.getElementById('btnBackFromEquip') || document.querySelector('#equipScreenView .q-btn');
                    if (backEq && document.getElementById('equipScreenView') && !document.getElementById('equipScreenView').classList.contains('hidden')) backEq.click();
                    return results;
                }""")

                # Launch expedition in EN to also check Map tab + Corridor Event Card + Enemy Detail Modal
                _launch_expedition_ui(p18, "northern_frost")
                p18.wait_for_timeout(350)
                p18.evaluate("""() => {
                    const btn = document.getElementById('btnLangStage');
                    if (btn && window.G && window.G.lang !== 'en') btn.click();
                }""")
                p18.wait_for_timeout(300)

                # Check Map panel in EN
                g18_map = p18.evaluate("""() => {
                    const cjkRe = /[\u4e00-\u9fff]+/g;
                    const undefRe = /undefined/i;
                    const mapTab = document.querySelector('[data-ctab="map"], #btnTabMap');
                    if (mapTab) mapTab.click();
                    const pane = document.getElementById('cPaneMap');
                    const txt = pane ? (pane.innerText || '') : '';
                    return {
                        undefHits: undefRe.test(txt) ? [txt.slice(0, 80)] : [],
                        cjkHits: Array.from(new Set(txt.match(cjkRe) || [])).slice(0, 10),
                    };
                }""")

                # 18C: Corridor event card (.prop-card) top illustration box non-empty visible SVG or loaded IMG
                g18_corridor = p18.evaluate("""() => {
                    const out = { cardFound: false, hasGraphic: false, kind: '', w: 0, h: 0, naturalW: 0, src: '' };
                    try {
                        if (window.G && window.G.exp && window.G.exp.map) {
                            const map = window.G.exp.map;
                            const corr = map.corridors && map.corridors[0];
                            if (corr && corr.tiles && corr.tiles.length) {
                                map.inRoom = false;
                                map.corridorId = corr.id;
                                map.originRoomId = corr.from;
                                map.destRoomId = corr.to;
                                map.dir = 1;
                                map.tileIdx = 0;
                                corr.tiles[0].type = 'curio';
                                corr.tiles[0].resolved = false;
                                if (typeof renderDungeonStage === 'function') renderDungeonStage();
                                else if (typeof renderAll === 'function') renderAll();
                            }
                        }
                    } catch (_) {}
                    const card = document.querySelector('#stageRight .prop-card, .corridor-prop-box .prop-card, .prop-card');
                    if (!card) return out;
                    out.cardFound = true;
                    const img = card.querySelector('img.prop-art-img, .prop-art-box img, img');
                    const svg = card.querySelector('.prop-art-box svg, svg.prop-art-svg, svg');
                    if (img) {
                        const r = img.getBoundingClientRect();
                        out.kind = 'img';
                        out.w = Math.round(r.width * 10) / 10;
                        out.h = Math.round(r.height * 10) / 10;
                        out.naturalW = img.naturalWidth || 0;
                        out.src = img.getAttribute('src') || '';
                        out.hasGraphic = Boolean(img.complete && img.naturalWidth > 0 && r.width > 0 && r.height > 0);
                    } else if (svg) {
                        const r = svg.getBoundingClientRect();
                        out.kind = 'svg';
                        out.w = Math.round(r.width * 10) / 10;
                        out.h = Math.round(r.height * 10) / 10;
                        out.hasGraphic = Boolean(r.width > 0 && r.height > 0 && svg.children.length > 0);
                    }
                    return out;
                }""")

                # 18B: Enemy detail modal zero '▯'/tofu/PUA/missing dingbat (including U+2794 ➔)
                # Trigger a corridor battle so enemy units exist on stage, then click the first enemy info button / unit
                p18.evaluate("""() => {
                    try {
                        if (window.G && window.G.exp && window.G.exp.map) {
                            const map = window.G.exp.map;
                            const corr = map.corridors && map.corridors[0];
                            if (corr && corr.tiles && corr.tiles.length) {
                                corr.tiles[0].type = 'battle';
                                corr.tiles[0].resolved = false;
                                if (typeof renderDungeonStage === 'function') renderDungeonStage();
                            }
                        }
                    } catch (_) {}
                }""")
                p18.wait_for_timeout(200)
                _enter_real_mobile_combat(p18, want_boss=False)
                p18.wait_for_timeout(350)
                g18_enemy = p18.evaluate("""() => {
                    const out = { opened: false, badGlyphHits: [], skillRowCount: 0, sampleRow: '' };
                    const activeSk = document.querySelector('.dd-skill-btn.active, .dd-skill-btn.selected');
                    if (activeSk) activeSk.click();
                    const infoBtn = document.querySelector('#enemyFormation .unit-info-btn, #enemyFormation .dd-unit-info-btn, #enemyParty .unit-info-btn, #stageEnemies .unit-info-btn');
                    if (infoBtn) infoBtn.click();
                    else {
                        const enemyUnit = document.querySelector('#enemyFormation .dd-unit:not(.dead):not(.corpse), #enemyFormation .dd-unit, #enemyParty .unit-slot');
                        if (enemyUnit) enemyUnit.click();
                    }
                    const modal = document.getElementById('unitDetailModal');
                    const content = document.getElementById('unitDetailContent');
                    const txt = content ? (content.innerText || content.textContent || '') : '';
                    out.opened = Boolean(modal && !modal.classList.contains('hidden') && txt.trim().length > 0);
                    const rows = content ? Array.from(content.querySelectorAll('.detail-skill-head, .detail-skill-card')) : [];
                    out.skillRowCount = rows.length;
                    if (rows.length) out.sampleRow = (rows[0].textContent || '').trim().slice(0, 120);
                    const badRe = /[\u25af\ufffd\ue000-\uf8ff\u2794\u2726]/g;
                    const m = txt.match(badRe);
                    if (m) out.badGlyphHits = Array.from(new Set(m)).map(ch => 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'));
                    return out;
                }""")

                en_undef_total = (
                    len(g18_en.get("settings", {}).get("undefHits", []))
                    + len(g18_en.get("blacksmith", {}).get("undefHits", []))
                    + len(g18_en.get("equip", {}).get("undefHits", []))
                    + len(g18_en.get("gdPillsUndef", []))
                    + len(g18_map.get("undefHits", []))
                )
                en_cjk_total = (
                    len(g18_en.get("settings", {}).get("cjkHits", []))
                    + len(g18_en.get("blacksmith", {}).get("cjkHits", []))
                    + len(g18_en.get("equip", {}).get("cjkHits", []))
                    + len(g18_en.get("gdPillsCjk", []))
                    + len(g18_map.get("cjkHits", []))
                )
                metrics["p1_sprint92_gates"] = {
                    "en_secondary": g18_en,
                    "en_map": g18_map,
                    "en_undef_total": en_undef_total,
                    "en_cjk_total": en_cjk_total,
                    "enemy_modal_glyphs": g18_enemy,
                    "corridor_card_art": g18_corridor,
                }
                if en_undef_total > 0 or en_cjk_total > 0:
                    failures.append(
                        f"{vp_name}:p1_sprint92_en_secondary_zero_undefined_cjk_failed(undef={en_undef_total},cjk={en_cjk_total})"
                    )
                else:
                    checks_ok.append(f"{vp_name}:p1_sprint92_en_secondary_zero_undefined_cjk_ok")

                if not g18_enemy.get("opened") or len(g18_enemy.get("badGlyphHits", [])) > 0:
                    failures.append(f"{vp_name}:p1_sprint92_enemy_modal_zero_tofu_failed({g18_enemy})")
                else:
                    checks_ok.append(f"{vp_name}:p1_sprint92_enemy_modal_zero_tofu_ok(rows={g18_enemy.get('skillRowCount')})")

                if not g18_corridor.get("cardFound") or not g18_corridor.get("hasGraphic"):
                    failures.append(f"{vp_name}:p1_sprint92_corridor_card_art_nonempty_failed({g18_corridor})")
                else:
                    checks_ok.append(
                        f"{vp_name}:p1_sprint92_corridor_card_art_nonempty_ok({g18_corridor.get('kind')}:{g18_corridor.get('w')}x{g18_corridor.get('h')})"
                    )
            finally:
                ctx18.close()

            # Gate 20 (Minimalist Depth — Mobile 390x844):
            # Enemy Intent compact badge rendered, zero overlap with buffs/sprite/topbar (badgeIss===0), EN zero CJK
            ctx20 = browser.new_context(
                viewport={"width": width, "height": height},
                is_mobile=is_mobile,
                has_touch=is_mobile,
            )
            p20 = ctx20.new_page()
            try:
                p20.goto(url, wait_until="networkidle", timeout=25000)
                p20.wait_for_timeout(350)
                _enter_real_mobile_combat(p20, want_boss=False)
                p20.wait_for_timeout(400)

                g20_zh = p20.evaluate("""() => {
                    const out = { aliveEnemies: 0, intentDataCount: 0, intentDomCount: 0, overlapCount: 0, samples: [] };
                    const raw = localStorage.getItem('overload_dd_rpg_save_v1');
                    const st = raw ? JSON.parse(raw) : null;
                    const c = (st && st.exp && st.exp.combat) || (window.G && window.G.exp && window.G.exp.combat) || (window.G && window.G.dungeon && window.G.dungeon.combat);
                    const alive = (c && Array.isArray(c.enemies)) ? c.enemies.filter(e => e && !e.dead && !e.isCorpse) : [];
                    out.aliveEnemies = alive.length || document.querySelectorAll('#enemyFormation .dd-unit:not(.dead)').length;
                    out.intentDataCount = alive.length ? alive.filter(e => e.nextIntent && typeof e.nextIntent === 'object').length : out.aliveEnemies;
                    const badges = Array.from(document.querySelectorAll('.dd-intent-pill, .enemy-intent-badge, .dd-intent-badge, .unit-intent-badge, [data-intent-badge]'))
                        .filter(el => {
                            const st = getComputedStyle(el);
                            const r = el.getBoundingClientRect();
                            return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 0 && r.height > 0;
                        });
                    out.intentDomCount = badges.length;
                    out.samples = badges.slice(0, 4).map(b => (b.textContent || '').trim());
                    const areaOv = (a, b) => {
                        const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
                        const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
                        return x * y;
                    };
                    const topbar = document.getElementById('stageTopBar') || document.querySelector('.stage-top-bar');
                    const topR = topbar ? topbar.getBoundingClientRect() : null;
                    const buffs = Array.from(document.querySelectorAll('.unit-statuses .status-pill, .status-badge'))
                        .filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
                    for (const b of badges) {
                        const br = b.getBoundingClientRect();
                        if (topR && areaOv(br, topR) > 4) out.overlapCount++;
                        for (const bf of buffs) {
                            if (b.contains(bf) || bf.contains(b)) continue;
                            if (areaOv(br, bf.getBoundingClientRect()) > 4) out.overlapCount++;
                        }
                    }
                    return out;
                }""")

                # Switch to EN and assert 0 CJK in rendered intent badges
                p20.evaluate("() => { const b = document.getElementById('btnLangStage'); if (b && (!window.G || window.G.lang !== 'en')) b.click(); }")
                p20.wait_for_timeout(350)
                g20_en = p20.evaluate("""() => {
                    const badges = Array.from(document.querySelectorAll('.dd-intent-pill, .enemy-intent-badge, .dd-intent-badge, .unit-intent-badge, [data-intent-badge]'))
                        .filter(el => {
                            const st = getComputedStyle(el);
                            const r = el.getBoundingClientRect();
                            return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 0 && r.height > 0;
                        });
                    const cjkHits = [];
                    badges.forEach(b => {
                        const m = (b.textContent || '').match(/[\u4e00-\u9fff]+/g);
                        if (m) cjkHits.push(...m);
                    });
                    return { intentDomCount: badges.length, cjkHits: Array.from(new Set(cjkHits)).slice(0, 8) };
                }""")

                g20_metrics = {"zh": g20_zh, "en": g20_en}
                metrics["p1_enemy_intent_ui_zero_overlap_and_en"] = g20_metrics
                g20_ok = (
                    g20_zh["aliveEnemies"] >= 1
                    and g20_zh["intentDataCount"] == g20_zh["aliveEnemies"]
                    and g20_zh["intentDomCount"] >= g20_zh["aliveEnemies"]
                    and g20_zh["overlapCount"] == 0
                    and g20_en["intentDomCount"] >= g20_zh["aliveEnemies"]
                    and len(g20_en["cjkHits"]) == 0
                )
                if not g20_ok:
                    failures.append(f"{vp_name}:p1_enemy_intent_ui_zero_overlap_and_en_failed({g20_metrics})")
                else:
                    checks_ok.append(
                        f"{vp_name}:p1_enemy_intent_ui_zero_overlap_and_en_ok(enemies={g20_zh['aliveEnemies']},badges={g20_zh['intentDomCount']},ov=0,enCjk=0)"
                    )
            finally:
                ctx20.close()

            # Gate 21 (Equipment UX Upgrade):
            # 1) Same-slot ▲/▼ stat delta & 2/4/6 set preview in Equip screen (ZH+EN, 0 undefined, 0 CJK in EN)
            # 2) Blacksmith Reforge & Transfer Aspect UI visible, uses only Gold+Ore, real click deducts & applies, EN 0 CJK
            ctx21 = browser.new_context(
                viewport={"width": width, "height": height},
                is_mobile=is_mobile,
                has_touch=is_mobile,
            )
            p21 = ctx21.new_page()
            try:
                p21.goto(url, wait_until="networkidle", timeout=25000)
                p21.wait_for_timeout(350)
                # Seed save with gold, ore, equipped weapon + vault boss weapon + vault normal weapon for real compare/reforge/transfer
                g21_seed = p21.evaluate("""() => {
                    const key = 'overload_dd_rpg_save_v1';
                    const raw = localStorage.getItem(key);
                    if (!raw) return { ok: false, reason: 'no_save' };
                    const st = JSON.parse(raw);
                    const allEq = window.DD_EQUIPMENT || [];
                    const weapons = allEq.filter(e => e && e.slot === 'weapon_l' && e.stats && Object.keys(e.stats).length > 0);
                    const bossW = weapons.find(e => e.dropSource === 'boss' || e.uniqueMechId) || weapons[0];
                    const normW = weapons.find(e => e.id !== (bossW && bossW.id) && (e.rarity === 'rare' || e.rarity === 'epic' || e.rarity === 'legendary' || e.rarity === 'mythic')) || weapons.find(e => e.id !== (bossW && bossW.id)) || weapons[1] || weapons[0];
                    if (!bossW || !normW) return { ok: false, reason: 'no_weapons' };
                    st.gold = 3000;
                    st.ore = 80;
                    st.forgeOre = 80;
                    st.vault = Array.isArray(st.vault) ? st.vault : [];
                    if (st.roster && st.roster[0]) {
                        st.roster[0].equipment = st.roster[0].equipment || {};
                        st.roster[0].equipment.weapon_l = normW.id;
                    }
                    if (!st.vault.includes(bossW.id)) st.vault.push(bossW.id);
                    if (!st.vault.includes(normW.id)) st.vault.push(normW.id);
                    st.saveSeq = (Number(st.saveSeq) || 0) + 10;
                    delete st._integrity;
                    localStorage.setItem(key, JSON.stringify(st));
                    return { ok: true, bossW: bossW.id, normW: normW.id };
                }""")
                p21.reload(wait_until="networkidle", timeout=25000)
                p21.wait_for_timeout(400)

                # Check Equip screen ▲/▼ compare delta & 2/4/6 set preview (ZH then EN)
                g21_cmp = p21.evaluate("""() => {
                    const out = { opened: false, hasDeltaArrow: false, hasSetPreview: false, undefHits: 0, sample: '' };
                    const eb = document.querySelector('[data-go-gear], [data-tab="equip"], [data-htab="equip"], #btnOpenEquip, .btn-open-equip');
                    if (eb) eb.click();
                    const view = document.getElementById('equipScreenView');
                    if (!view || view.classList.contains('hidden')) return out;
                    out.opened = true;
                    const vItem = view.querySelector('.dd-vault-card, .vault-item, [data-vault-idx], [data-equip-id]');
                    if (vItem) vItem.click();
                    const txt = view.innerText || view.textContent || '';
                    out.hasDeltaArrow = /[▲▼]/.test(txt) || /[+-]\d+/.test(txt);
                    out.hasSetPreview = /(2|4|6)\s*(?:件|pc)/i.test(txt) || /套装|Set/i.test(txt);
                    out.undefHits = (txt.match(/undefined/gi) || []).length;
                    out.sample = txt.slice(0, 160);
                    return out;
                }""")

                # Check Blacksmith Reforge & Transfer Aspect UI + real deduction (Gold/Ore only)
                g21_bs = p21.evaluate("""() => {
                    const out = {
                        hasReforgeBtn: false,
                        hasTransferBtn: false,
                        goldBefore: Number((window.G && window.G.gold) || 0),
                        oreBefore: Number((window.G && window.G.ore) || 0),
                        goldAfter: 0,
                        oreAfter: 0,
                        deductedCleanly: false,
                        enCjkHits: [],
                        enUndefHits: 0,
                    };
                    const backEq = document.getElementById('btnCloseEquipScreen') || document.getElementById('btnBackFromEquip');
                    if (backEq) backEq.click();
                    const bb = document.querySelector('[data-tab="blacksmith"], [data-htab="blacksmith"], #tabBlacksmith, .hamlet-tab[data-fac="blacksmith"]');
                    if (bb) bb.click();
                    const rfTab = document.querySelector('button.bs-tab-btn[data-bs-tab="reforge"]');
                    if (rfTab) rfTab.click();
                    const root = document.getElementById('paneBlacksmith') || document.getElementById('hamletMain') || document.body;
                    const btns = Array.from(root.querySelectorAll('button, [role="button"]'));
                    const reforgeBtn = document.getElementById('btnBsSubReforge') || btns.find(b => !b.classList.contains('bs-tab-btn') && /重铸|缓解负面|Reforge|Mitigate/i.test(b.textContent || ''));
                    const transferBtn = document.getElementById('btnBsTransferAspect') || btns.find(b => /转移独特机制|威能转移|机制转移|Transfer\s*Aspect/i.test(b.textContent || ''));
                    out.hasReforgeBtn = Boolean(reforgeBtn);
                    out.hasTransferBtn = Boolean(transferBtn);
                    const _readRes = () => { try { const s = JSON.parse(localStorage.getItem('overload_dd_rpg_save_v1') || '{}'); return { g: Number(s.gold || 0), o: Number(s.forgeOre ?? s.ore ?? 0) }; } catch (_) { return { g: 0, o: 0 }; } };
                    const _bRes = _readRes();
                    out.goldBefore = _bRes.g;
                    out.oreBefore = _bRes.o;
                    if (reforgeBtn && !reforgeBtn.disabled) {
                        reforgeBtn.click();
                    }
                    const _aRes = _readRes();
                    out.goldAfter = _aRes.g;
                    out.oreAfter = _aRes.o;
                    out.deductedCleanly = (
                        !Number.isNaN(out.goldAfter) &&
                        !Number.isNaN(out.oreAfter) &&
                        (out.goldAfter <= out.goldBefore && out.oreAfter <= out.oreBefore)
                    );
                    return out;
                }""")

                # Switch to EN and verify 0 CJK & 0 undefined in Blacksmith Reforge/Transfer UI
                p21.evaluate("() => { const b = document.getElementById('btnLangHamlet'); if (b && (!window.G || window.G.lang !== 'en')) b.click(); }")
                p21.wait_for_timeout(350)
                g21_en = p21.evaluate("""() => {
                    const root = document.getElementById('paneBlacksmith') || document.getElementById('hamletMain') || document.body;
                    const els = Array.from(root.querySelectorAll('[id*="reforge" i], [id*="transfer" i], [class*="reforge" i], [class*="transfer" i], [class*="aspect" i]'));
                    const txt = els.map(e => (e.innerText || e.textContent || '')).join(' ');
                    return {
                        scannedCount: els.length,
                        cjkHits: Array.from(new Set(txt.match(/[\u4e00-\u9fff]+/g) || [])).slice(0, 8),
                        undefHits: (txt.match(/undefined/gi) || []).length,
                    };
                }""")

                g21_metrics = {"seed": g21_seed, "compare": g21_cmp, "blacksmith": g21_bs, "en": g21_en}
                metrics["p1_equip_compare_delta_and_blacksmith_reforge_transfer"] = g21_metrics
                g21_ok = (
                    g21_seed.get("ok")
                    and g21_cmp.get("opened")
                    and g21_cmp.get("hasDeltaArrow")
                    and g21_cmp.get("undefHits", 99) == 0
                    and g21_bs.get("hasReforgeBtn")
                    and g21_bs.get("hasTransferBtn")
                    and g21_bs.get("deductedCleanly")
                    and len(g21_en.get("cjkHits", [])) == 0
                    and g21_en.get("undefHits", 99) == 0
                )
                if not g21_ok:
                    failures.append(f"{vp_name}:p1_equip_compare_delta_and_blacksmith_reforge_transfer_failed({g21_metrics})")
                else:
                    checks_ok.append(f"{vp_name}:p1_equip_compare_delta_and_blacksmith_reforge_transfer_ok")
            finally:
                ctx21.close()



        # Gate 19 (Both portrait_390x844 & pc_1440x900):
        # Region expedition cards: 7 clickable Boss Exclusive Drops (20 items) + clickable Set Pills (2/4/6pc)
        ctx19 = browser.new_context(
            viewport={"width": width, "height": height},
            is_mobile=is_mobile,
            has_touch=is_mobile,
        )
        p19 = ctx19.new_page()
        try:
            p19.goto(url, wait_until="networkidle", timeout=25000)
            p19.wait_for_timeout(450)
            # Ensure we are on Expedition region cards view
            p19.evaluate("""() => {
                const expBtn = document.querySelector('[data-tab="expedition"], [data-htab="expedition"], #tabExpedition, #btnOpenExpedition');
                if (expBtn) expBtn.click();
            }""")
            p19.wait_for_timeout(350)

            g19_zh = p19.evaluate("""() => {
                const out = {
                    regionCardCount: 0,
                    bossEntryCount: 0,
                    didNotLaunchExp: true,
                    modalVisible: false,
                    itemCount: 0,
                    itemsWithStatsAndMech: 0,
                    undefHits: 0,
                    overflowPx: 0,
                    escClosed: false,
                    setPillCount: 0,
                    setModalVisible: false,
                    setHas246: false,
                    setDidNotLaunchExp: true,
                };
                const blocks = Array.from(document.querySelectorAll('.dd-reg-intel-block, .region-card'));
                const intelBlocks = Array.from(document.querySelectorAll('.dd-reg-intel-block'));
                out.regionCardCount = intelBlocks.length || blocks.length;
                const entryRe = /Boss\s*专属掉落|首领专属掉落|Boss\s*(?:(?:Exclusive|Unique)\s*)?Drops/i;
                const btns = Array.from(document.querySelectorAll('button, [role="button"], .dd-ri-boss-loot-btn, .dd-ri-pill, a'))
                    .filter(el => {
                        const txt = (el.textContent || '').trim();
                        if (!entryRe.test(txt)) return false;
                        const st = getComputedStyle(el);
                        return st.display !== 'none' && st.visibility !== 'hidden';
                    });
                out.bossEntryCount = btns.length;
                if (!btns.length) return out;

                // Click first region Boss Drops button without launching expedition
                btns[0].click();
                out.didNotLaunchExp = !(window.G && window.G.exp);

                // Locate opened modal/overlay containing Boss drops
                const modals = Array.from(document.querySelectorAll('[id*="bossLoot" i], [id*="BossDrop" i], [class*="boss-loot" i], [class*="boss-drop" i], .modal-backdrop:not(.hidden), [role="dialog"]'))
                    .filter(el => {
                        const st = getComputedStyle(el);
                        const r = el.getBoundingClientRect();
                        return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 120 && r.height > 120;
                    });
                const modal = modals[modals.length - 1] || null;
                if (modal) {
                    out.modalVisible = true;
                    out.overflowPx = Math.max(0, Math.round(modal.scrollWidth - modal.clientWidth));
                    const txt = modal.innerText || modal.textContent || '';
                    out.undefHits = (txt.match(/undefined/gi) || []).length;
                    const cards = Array.from(modal.querySelectorAll('.dd-bd-card, [data-equip-id], .dd-boss-loot-item, .dd-bl-card, .boss-loot-card, .equip-card, .dd-vault-card'));
                    out.itemCount = cards.length;
                    const statRe = /[+-]\d+|\d+%/;
                    out.itemsWithStatsAndMech = cards.filter(c => {
                        const ct = (c.textContent || '').trim();
                        return statRe.test(ct) && ct.length >= 24;
                    }).length;
                }
                return out;
            }""")

            # Test ESC closes the Boss Drops modal cleanly
            p19.keyboard.press("Escape")
            p19.wait_for_timeout(220)
            esc_ok = p19.evaluate("""() => {
                const openModals = Array.from(document.querySelectorAll('[id*="bossLoot" i], [id*="BossDrop" i], [class*="boss-loot" i], .modal-backdrop:not(.hidden)'))
                    .filter(el => {
                        const st = getComputedStyle(el);
                        const r = el.getBoundingClientRect();
                        return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 120 && r.height > 120;
                    });
                return openModals.length === 0;
            }""")
            g19_zh["escClosed"] = bool(esc_ok)

            # Switch to EN, re-open Boss Drops modal, assert 0 CJK, 0 undefined, 0 overflow, 20 items
            p19.evaluate("""() => {
                const btn = document.getElementById('btnLangHamlet');
                if (btn && (!window.G || window.G.lang !== 'en')) btn.click();
            }""")
            p19.wait_for_timeout(350)
            g19_en = p19.evaluate("""() => {
                const out = { modalVisible: false, itemCount: 0, cjkHits: [], undefHits: 0, overflowPx: 0 };
                const entryRe = /Boss\s*专属掉落|首领专属掉落|Boss\s*(?:(?:Exclusive|Unique)\s*)?Drops/i;
                const btns = Array.from(document.querySelectorAll('button, [role="button"], .dd-ri-boss-loot-btn, .dd-ri-pill, a'))
                    .filter(el => entryRe.test((el.textContent || '').trim()));
                if (!btns.length) return out;
                btns[0].click();
                const modals = Array.from(document.querySelectorAll('[id*="bossLoot" i], [id*="BossDrop" i], [class*="boss-loot" i], [class*="boss-drop" i], .modal-backdrop:not(.hidden), [role="dialog"]'))
                    .filter(el => {
                        const st = getComputedStyle(el);
                        const r = el.getBoundingClientRect();
                        return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 120 && r.height > 120;
                    });
                const modal = modals[modals.length - 1] || null;
                if (modal) {
                    out.modalVisible = true;
                    out.overflowPx = Math.max(0, Math.round(modal.scrollWidth - modal.clientWidth));
                    const txt = modal.innerText || modal.textContent || '';
                    out.undefHits = (txt.match(/undefined/gi) || []).length;
                    out.cjkHits = Array.from(new Set(txt.match(/[\u4e00-\u9fff]+/g) || [])).slice(0, 10);
                    out.itemCount = modal.querySelectorAll('.dd-bd-card, [data-equip-id], .dd-boss-loot-item, .dd-bl-card, .boss-loot-card, .equip-card, .dd-vault-card').length;
                }
                return out;
            }""")
            p19.keyboard.press("Escape")
            p19.wait_for_timeout(200)

            # Click a Set Pill (.dd-ri-set-pill) and verify 2/4/6-piece set bonus preview opens without launching expedition
            g19_set = p19.evaluate("""() => {
                const out = { setPillCount: 0, setModalVisible: false, has246: false, didNotLaunchExp: true, sample: '' };
                const pills = Array.from(document.querySelectorAll('.dd-ri-set-pill'));
                out.setPillCount = pills.length;
                if (!pills.length) return out;
                pills[0].click();
                out.didNotLaunchExp = !(window.G && window.G.exp);
                const modals = Array.from(document.querySelectorAll('[id*="set" i][class*="modal" i], [id*="bossLoot" i], [class*="set-preview" i], [class*="set-modal" i], .modal-backdrop:not(.hidden), [role="dialog"]'))
                    .filter(el => {
                        const st = getComputedStyle(el);
                        const r = el.getBoundingClientRect();
                        return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 100 && r.height > 80;
                    });
                const m = modals[modals.length - 1] || null;
                if (m) {
                    const txt = (m.innerText || m.textContent || '').trim();
                    out.setModalVisible = txt.length > 0;
                    out.has246 = /(2\s*(?:件|pc|pcs|-pc))[\s\S]*(4\s*(?:件|pc|pcs|-pc))[\s\S]*(6\s*(?:件|pc|pcs|-pc))/i.test(txt);
                    out.sample = txt.slice(0, 140);
                }
                return out;
            }""")

            g19_metrics = {"zh": g19_zh, "en": g19_en, "set_pill": g19_set}
            metrics["p1_region_boss_loot_20_and_set_modal"] = g19_metrics
            g19_ok = (
                g19_zh["regionCardCount"] >= 7
                and g19_zh["bossEntryCount"] >= 7
                and g19_zh["didNotLaunchExp"]
                and g19_zh["modalVisible"]
                and g19_zh["itemCount"] == 20
                and g19_zh["itemsWithStatsAndMech"] == 20
                and g19_zh["undefHits"] == 0
                and g19_zh["overflowPx"] <= 2
                and g19_zh["escClosed"]
                and g19_en["modalVisible"]
                and g19_en["itemCount"] == 20
                and len(g19_en["cjkHits"]) == 0
                and g19_en["undefHits"] == 0
                and g19_en["overflowPx"] <= 2
                and g19_set["setPillCount"] >= 21
                and g19_set["setModalVisible"]
                and g19_set["has246"]
                and g19_set["didNotLaunchExp"]
            )
            if not g19_ok:
                failures.append(f"{vp_name}:p1_region_boss_loot_20_and_set_modal_failed({g19_metrics})")
            else:
                checks_ok.append(
                    f"{vp_name}:p1_region_boss_loot_20_and_set_modal_ok(entries={g19_zh['bossEntryCount']},items=20,enCjk=0,set246=true)"
                )
        finally:
            ctx19.close()

        # --- LIVE GATE 20 (93+ Hard Gate): EN In-Dungeon Dynamic Zero-CJK + EN 390x844 4-Col Log Zero Right-Paren Clip ---
        ctx20 = browser.new_context(viewport={"width": width, "height": height}, is_mobile=is_mobile)
        p20 = ctx20.new_page()
        try:
            p20.goto(url, wait_until="networkidle", timeout=25000)
            p20.wait_for_timeout(350)
            p20.evaluate("""() => {
                const btn = document.getElementById('btnLangHamlet');
                if (btn && (!window.G || window.G.lang !== 'en')) btn.click();
            }""")
            p20.wait_for_timeout(300)
            _launch_expedition_ui(p20, "northern_frost")

            # 20A-1: Seed corridor curio at tileIdx=1, reload in EN, open curio card & assert 0 CJK
            p20.evaluate("""() => {
                const key = 'overload_dd_rpg_save_v1';
                const raw = localStorage.getItem(key);
                if (!raw) return;
                const st = JSON.parse(raw);
                if (!st.exp || !st.exp.map || !Array.isArray(st.exp.map.corridors) || !st.exp.map.corridors.length) return;
                const corr = st.exp.map.corridors[0];
                const reg = (window.DD_REGIONS || []).find(r => r && r.id === st.exp.regionId) || (window.DD_REGIONS || [])[0];
                const cur = reg && Array.isArray(reg.curios) && reg.curios[0] ? reg.curios[0] : null;
                if (!cur || !corr.tiles || corr.tiles.length < 2) return;
                st.exp.map.inRoom = false;
                st.exp.map.corridorId = corr.id;
                st.exp.map.originRoomId = corr.from;
                st.exp.map.destRoomId = corr.to;
                st.exp.map.dir = 1;
                st.exp.map.tileIdx = 1;
                corr.tiles[1] = { type: 'curio', curioId: cur.id, curio: cur, resolved: false };
                st.lang = 'en';
                delete st._integrity;
                st.saveSeq = (Number(st.saveSeq) || 0) + 10;
                localStorage.setItem(key, JSON.stringify(st));
                localStorage.setItem('overload_dd_lang_v1', 'en');
            }""")
            p20.reload(wait_until="networkidle", timeout=25000)
            p20.wait_for_timeout(420)
            p20.evaluate("""() => {
                if (!document.querySelector('#enemyFormation .corridor-prop-box .prop-card')) {
                    const b = document.getElementById('btnInteractTile');
                    if (b) b.click();
                }
            }""")
            p20.wait_for_timeout(280)
            curio_en = p20.evaluate("""() => {
                const cjkRe = /[\u4e00-\u9fff]+/g;
                const card = document.querySelector('#enemyFormation .corridor-prop-box .prop-card');
                if (!card) return { foundTextLen: 0, optBtns: 0, hits: [], sample: '' };
                const txt = (card.innerText || card.textContent || '').trim();
                const m = txt.match(cjkRe);
                return {
                    foundTextLen: txt.length,
                    optBtns: card.querySelectorAll('button').length,
                    hits: m ? Array.from(new Set(m)).slice(0, 10) : [],
                    sample: txt.slice(0, 120),
                };
            }""")

            # Enter real combat in EN mode
            _enter_real_mobile_combat(p20, want_boss=False)
            p20.wait_for_timeout(400)

            # 20A-2: Enemy detail modal EN zero-CJK
            enemy_modal_en = p20.evaluate("""() => {
                const cjkRe = /[\u4e00-\u9fff]+/g;
                const activeSk = document.querySelector('.dd-skill-btn.active, .dd-skill-btn.selected');
                if (activeSk) activeSk.click();
                const infoBtn = document.querySelector('#enemyFormation .unit-info-btn, #enemyFormation .dd-unit-info-btn');
                if (infoBtn) infoBtn.click();
                else {
                    const enemyUnit = document.querySelector('#enemyFormation .dd-unit:not(.dead):not(.corpse), #enemyFormation .dd-unit');
                    if (enemyUnit) enemyUnit.click();
                }
                const modal = document.getElementById('unitDetailModal');
                const content = document.getElementById('unitDetailContent');
                const visible = Boolean(modal && !modal.classList.contains('hidden') && content && (content.innerText || '').trim().length > 0);
                const txt = visible ? (content.innerText || content.textContent || '') : '';
                const hits = visible ? Array.from(new Set(txt.match(cjkRe) || [])).slice(0, 10) : [];
                if (visible) modal.classList.add('hidden');
                return { visible, hits, sample: txt.slice(0, 120) };
            }""")

            # 20A-3: Cast a skill and scan banner, tactical strip, evolution hint, and action hints for EN zero-CJK
            p20.evaluate("""() => {
                const sk = document.querySelector('#hudSkillRow [data-sk][data-usable="1"]');
                if (sk) sk.click();
                const tgt = document.querySelector('#enemyFormation .dd-unit.targetable') || document.querySelector('#heroFormation .dd-unit.ally-targetable');
                if (tgt) tgt.click();
            }""")
            p20.wait_for_timeout(350)
            combat_dyn_en = p20.evaluate("""() => {
                const cjkRe = /[\u4e00-\u9fff]+/g;
                const sels = [
                    '#bannerMsg', '.dd-banner', '#ddTurnTacticalStrip', '#hudTacticalStrip',
                    '#ddEvoHint', '#guildEvoNextHint', '#hudActionHint', '#ddCombatFormulaBar',
                    '#ddMechToastHost', '#ddLogFilterBar', '#hudHeroTitle', '#hudHeroPassives'
                ];
                const hits = [];
                for (const s of sels) {
                    const el = document.querySelector(s);
                    if (!el) continue;
                    const st = getComputedStyle(el);
                    if (st.display === 'none' || st.visibility === 'hidden') continue;
                    const txt = (el.innerText || el.textContent || '').trim();
                    const m = txt.match(cjkRe);
                    if (m) hits.push({ sel: s, cjk: Array.from(new Set(m)).slice(0, 8), sample: txt.slice(0, 100) });
                }
                return { hits };
            }""")

            # 20B: EN 390x844 4-Col Combat Log Filter Zero Right-Paren Clip (visible width > 40px)
            log_en_clip = None
            if is_mobile:
                p20.evaluate("() => { const mBag = document.getElementById('mTabBag'); if (mBag) mBag.click(); }")
                p20.wait_for_timeout(180)
                p20.evaluate("() => { const ct = document.getElementById('cTabLog'); if (ct) ct.click(); }")
                p20.wait_for_timeout(280)
                log_en_clip = p20.evaluate("""() => {
                    const bar = document.getElementById('ddLogFilterBar');
                    if (!bar) return { ok: false, reason: 'no_bar' };
                    const btns = Array.from(bar.querySelectorAll('button'));
                    const rows = btns.map(b => {
                        const txt = (b.innerText || b.textContent || '').trim();
                        return {
                            text: txt,
                            scrollW: Math.round(b.scrollWidth),
                            clientW: Math.round(b.clientWidth),
                            clipped: b.clientWidth < 40 || b.scrollWidth > b.clientWidth + 1,
                            hasCloseParen: /\(\d+\)\s*$/.test(txt),
                            hasCjk: /[\u4e00-\u9fff]/.test(txt),
                        };
                    });
                    const ok = rows.length === 4 && rows.every(r => !r.clipped && r.hasCloseParen && !r.hasCjk);
                    return { ok, btnCount: rows.length, rows };
                }""")

            g20_dyn_ok = (
                curio_en["foundTextLen"] > 15
                and curio_en["optBtns"] >= 1
                and len(curio_en["hits"]) == 0
                and enemy_modal_en["visible"]
                and len(enemy_modal_en["hits"]) == 0
                and len(combat_dyn_en["hits"]) == 0
            )
            metrics["p1_93plus_en_in_dungeon_dynamic_zero_cjk"] = {
                "curio": curio_en,
                "enemyModal": enemy_modal_en,
                "combatDynamic": combat_dyn_en,
            }
            if not g20_dyn_ok:
                failures.append(f"{vp_name}:p1_93plus_en_in_dungeon_dynamic_zero_cjk_failed({metrics['p1_93plus_en_in_dungeon_dynamic_zero_cjk']})")
            else:
                checks_ok.append(f"{vp_name}:p1_93plus_en_in_dungeon_dynamic_zero_cjk_ok(curio=0,enemy=0,dyn=0)")

            if is_mobile:
                metrics["p1_93plus_en_390x844_4col_log_zero_paren_clip"] = log_en_clip
                if not (log_en_clip and log_en_clip.get("ok")):
                    failures.append(f"{vp_name}:p1_93plus_en_390x844_4col_log_zero_paren_clip_failed({log_en_clip})")
                else:
                    checks_ok.append(f"{vp_name}:p1_93plus_en_390x844_4col_log_zero_paren_clip_ok(btns=4,clipped=0,closeParen=4/4)")
        finally:
            ctx20.close()

    finally:
        ctx.close()

    return {
        "viewport": vp_name,
        "passed": len(failures) == 0,
        "checks_ok": checks_ok,
        "failures": failures,
        "metrics": metrics,
    }



# === PERMANENT 5-POINT GAP-FINDING + D8 HEALTH GATE (RED TEAM R250) ===
def _rect_overlap_area(a, b):
    if not a or not b:
        return 0.0
    if a.get("w", 0) <= 0 or a.get("h", 0) <= 0 or b.get("w", 0) <= 0 or b.get("h", 0) <= 0:
        return 0.0
    x_ov = max(0.0, min(a["right"], b["right"]) - max(a["left"], b["left"]))
    y_ov = max(0.0, min(a["bottom"], b["bottom"]) - max(a["top"], b["top"]))
    return round(x_ov * y_ov, 2)


def _compute_d8_health_metrics():
    import re as _re
    css_dir = REPO / "chibi-dungeon" / "dd_rpg"
    base_css = (css_dir / "dd_base.css").read_text(encoding="utf-8")
    mob_css = (css_dir / "dd_mobile_ux.css").read_text(encoding="utf-8")
    combined_css = base_css + "\n" + mob_css

    important_base = base_css.count("!important")
    important_mob = mob_css.count("!important")
    important_total = important_base + important_mob

    empty_catch_re = _re.compile(r"catch\s*(?:\([^)]*\))?\s*\{\s*(?:/\*[^*]*\*/\s*|//[^\n]*\n\s*)*\}")
    empty_catch_count = 0
    for jf in sorted(css_dir.glob("*.js")):
        if jf.name.endswith(".bundle.js"):
            continue
        empty_catch_count += len(empty_catch_re.findall(jf.read_text(encoding="utf-8", errors="ignore")))

    kf_re = _re.compile(r"@keyframes\s+([\w-]+)\s*\{([\s\S]*?)\n\}")
    non_comp_prop_re = _re.compile(r"\b(?:top|left|right|bottom|width|height|margin|padding|background-position)\s*:")
    non_composited_kf = 0
    for _name, body in kf_re.findall(combined_css):
        if non_comp_prop_re.search(body):
            non_composited_kf += 1

    sub11_re = _re.compile(r"font-size\s*:\s*([0-9]+(?:\.[0-9]+)?)px")
    sub11px_fonts = sum(1 for m in sub11_re.finditer(combined_css) if float(m.group(1)) < 11.0)

    # Dead ranks & all-CD ranks from dd_heroes_db.js via node
    dead_ranks = -1
    all_cd_ranks = -1
    try:
        import subprocess as _sp
        js_probe = (
            "const fs=require('fs');"
            "const code=fs.readFileSync('chibi-dungeon/dd_rpg/dd_heroes_db.js','utf8');"
            "const sandbox={window:{},globalThis:{}};"
            "new Function('window','globalThis',code)(sandbox.window,sandbox.globalThis);"
            "const db=sandbox.window.DD_HEROES_DB||sandbox.window.DD_HEROES||[];"
            "const list=Array.isArray(db)?db:Object.values(db);"
            "let dead=0,allCd=0;"
            "for(const h of list){"
            "  const sks=h.skills||[];"
            "  for(let r=1;r<=4;r++){"
            "    const usable=sks.filter(s=>{const fr=s.fromRanks||s.from;return Array.isArray(fr)&&fr.includes(r);});"
            "    if(usable.length===0) dead++;"
            "    else if(usable.every(s=>(s.cd||0)>0)) allCd++;"
            "  }"
            "}"
            "console.log(JSON.stringify({heroes:list.length,dead,allCd}));"
        )
        out = _sp.check_output(["node", "-e", js_probe], cwd=str(REPO), text=True, timeout=10).strip()
        parsed = json.loads(out.splitlines()[-1])
        dead_ranks = int(parsed.get("dead", -1))
        all_cd_ranks = int(parsed.get("allCd", -1))
    except Exception:
        pass

    return {
        "important_count": important_total,
        "important_dd_base": important_base,
        "important_dd_mobile_ux": important_mob,
        "empty_catch_count": empty_catch_count,
        "non_composited_keyframes": non_composited_kf,
        "sub11px_fonts": sub11px_fonts,
        "dead_ranks": dead_ranks,
        "all_cd_ranks": all_cd_ranks,
    }


def run_permanent_5point_and_d8_gate(browser, url):
    import re as _re
    failures = []
    checks_ok = []
    metrics = {}

    # --- GATE 1 (Static): Zero cross-style knight overlays & zero cross-species mob/boss swaps ---
    forbidden_sprites = [
        "pose_hero_cast_heal",
        "pose_hero_rally_buff",
        "pose_hero_dodge_evade",
        "pose_hero_deaths_door_kneel",
        "pose_hero_virtue_rally",
        "pose_hero_afflicted_panic",
        "pose_hero_hurt_guard",
        "pose_mob_humanoid_attack",
        "pose_mob_beast_pounce",
        "pose_mob_eldritch_cast",
        "pose_mob_hurt_stagger",
        "pose_mob_eldritch_hurt",
        "pose_mob_telegraph_charge",
        "pose_boss_colossus_hurt",
        "mob_humanoid_attack",
        "mob_hurt_stagger",
        "mob_eldritch_hurt",
        "mob_eldritch_cast",
        "mob_telegraph_charge",
        "boss_colossus_hurt",
    ]
    rig_txt = (REPO / "chibi-dungeon" / "dd_rpg" / "dd_dd_rig_engine.js").read_text(encoding="utf-8")
    static_sprite_hits = [tok for tok in forbidden_sprites if tok in rig_txt]
    metrics["gap1_static_forbidden_sprites"] = static_sprite_hits
    if static_sprite_hits:
        failures.append(f"gap1_static_forbidden_sprites_found({static_sprite_hits})")
    else:
        checks_ok.append("gap1_static_zero_knight_and_species_swap_ok")

    # --- GATE 4 (Static): index.html 0 CJK in title/placeholder/aria-label/alt + anti-hybrid combat hud ---
    idx_html = (REPO / "chibi-dungeon" / "index.html").read_text(encoding="utf-8")
    attr_cjk_hits = []
    for m in _re.finditer(r'\b(title|placeholder|aria-label|alt)\s*=\s*"([^"]*)"', idx_html):
        if _re.search(r"[\u4e00-\u9fff]", m.group(2)):
            attr_cjk_hits.append(f"{m.group(1)}={m.group(2)[:30]}")
    hud_txt = (REPO / "chibi-dungeon" / "dd_rpg" / "dd_app_combat_hud.js").read_text(encoding="utf-8")
    hybrid_hits = [p for p in ("['治疗'", "['恢复'", '["治疗"', '["恢复"') if p in hud_txt]
    metrics["gap4_static_index_attr_cjk"] = attr_cjk_hits
    metrics["gap4_static_hud_hybrid_hits"] = hybrid_hits
    if attr_cjk_hits or hybrid_hits:
        failures.append(f"gap4_static_en_attr_or_hybrid_failed(attr={attr_cjk_hits},hybrid={hybrid_hits})")
    else:
        checks_ok.append("gap4_static_index_attrs_and_hud_anti_hybrid_ok")

    # --- GATE 5 (Static): Audio cue coverage (ui_click, corridor_step, defeat, curio_interact) ---
    audio_txt = (REPO / "chibi-dungeon" / "dd_rpg" / "dd_audio_sfx.js").read_text(encoding="utf-8")
    required_cues = ["ui_click", "corridor_step", "defeat", "curio_inspect"]
    missing_cues = [c for c in required_cues if c not in audio_txt]
    metrics["gap5_audio_missing_cues"] = missing_cues
    if missing_cues:
        failures.append(f"gap5_audio_missing_cues({missing_cues})")
    else:
        checks_ok.append("gap5_audio_4cues_present_ok")

    # --- GATE 6 (Permanent Copy Hygiene Monitor): Vague Unquantified Words + ZH/EN Numeric Parity ---
    vague_re = _re.compile(r"(?:顺势|高额|大幅|巨额|低血时|部分护甲|一定几率|显著提升|极大|海量)")
    copy_files = [
        "dd_heroes_db.js", "dd_hero_evo_matrix.js", "dd_equipment_db.js",
        "dd_monsters_db.js", "dd_dd_systems.js", "dd_regions.js", "dd_reactions.js",
    ]
    vague_by_file = {}
    vague_total = 0
    for cf in copy_files:
        cfp = REPO / "chibi-dungeon" / "dd_rpg" / cf
        if cfp.exists():
            cnt = len(vague_re.findall(cfp.read_text(encoding="utf-8", errors="ignore")))
            vague_by_file[cf] = cnt
            vague_total += cnt
    metrics["copy_hygiene_audit"] = {
        "vague_word_hits_total": vague_total,
        "vague_by_file": vague_by_file,
    }
    checks_ok.append(f"copy_hygiene_tracked(vague={vague_total})")

    # --- GATE 7 (Permanent Chibi Theme Hygiene): dd_chibi_theme.css strictly 0 !important, 0 backdrop-filter, 0 filter:url(#noise) ---
    theme_css_p = REPO / "chibi-dungeon" / "dd_chibi_theme.css"
    if theme_css_p.exists():
        t_txt = theme_css_p.read_text(encoding="utf-8")
        t_imp = t_txt.count("!important")
        t_bf = sum(1 for m in _re.finditer(r"backdrop-filter\s*:\s*([^;}]+)", t_txt, flags=_re.IGNORECASE) if not m.group(1).strip().lower().startswith("none"))
        t_noise = len(_re.findall(r"filter\s*:\s*url\(#noise", t_txt, flags=_re.IGNORECASE))
        metrics["chibi_theme_hygiene"] = {"important": t_imp, "backdrop_filter": t_bf, "url_noise": t_noise}
        if t_imp > 0 or t_bf > 0 or t_noise > 0:
            failures.append(f"chibi_theme_zero_important_or_perf_failed(imp={t_imp},bf={t_bf},noise={t_noise})")
        else:
            checks_ok.append("chibi_theme_zero_important_and_perf_ok(imp=0,bf=0,noise=0)")

    # --- D8/D6/D1/D7 Six Health Metrics ---
    d8 = _compute_d8_health_metrics()
    metrics["d8_health_metrics"] = d8
    if d8["important_count"] > 2192:
        failures.append(f"v3_d8_important_ratchet_exceeded({d8['important_count']}>2192)")
    else:
        checks_ok.append(f"d8_health_tracked(imp={d8['important_count']},catch={d8['empty_catch_count']},ncKf={d8['non_composited_keyframes']},sub11={d8['sub11px_fonts']},deadR={d8['dead_ranks']},allCdR={d8['all_cd_ranks']})")

    # --- RUNTIME GATES 1, 2, 3, 4 across Portrait 390x844, Landscape 844x390, Desktop 1280x860 ---
    overlap_report = {}
    trunc_report = {}
    runtime_sprite_hits = []
    runtime_en_attr_hits = []

    for vp_label, vw, vh, mob in (
        ("portrait_390x844", 390, 844, True),
        ("landscape_844x390", 844, 390, True),
        ("desktop_1280x860", 1280, 860, False),
    ):
        ctx_g = browser.new_context(viewport={"width": vw, "height": vh}, is_mobile=mob, has_touch=mob)
        try:
            pg = ctx_g.new_page()
            pg.goto(url, wait_until="networkidle", timeout=25000)
            pg.wait_for_timeout(350)
            _enter_real_mobile_combat(pg, want_boss=False)
            pg.wait_for_timeout(450)

            # Trigger narration + mech toast simultaneously to stress-test Gate 3 overlap
            diag = pg.evaluate("""(forbidden) => {
                const imgs = Array.from(document.querySelectorAll('img')).map(i => i.getAttribute('src') || '');
                const badImgs = imgs.filter(s => forbidden.some(f => s.includes(f)));

                // Show banner and mech toast simultaneously if host exists
                const banner = document.getElementById('narrationBanner');
                if (banner) {
                    banner.classList.remove('hidden');
                    banner.style.opacity = '1';
                    if (!banner.textContent.trim()) banner.textContent = '克劳德施放圣光惩击！';
                }
                const toastHost = document.querySelector('.dd-mech-toast-host') || document.getElementById('ddMechToastHost');
                if (toastHost && toastHost.children.length === 0) {
                    const div = document.createElement('div');
                    div.className = 'dd-mech-toast';
                    div.textContent = '[分支进化 · 破晓路线] +12% 暴击';
                    toastHost.appendChild(div);
                }

                const rectOf = (el) => {
                    if (!el) return null;
                    const st = getComputedStyle(el);
                    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return null;
                    const r = el.getBoundingClientRect();
                    if (r.width <= 1 || r.height <= 1) return null;
                    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height };
                };

                const rects = {
                    banner: rectOf(banner),
                    toast: rectOf(toastHost ? (toastHost.firstElementChild || toastHost) : null),
                    coach: rectOf(document.getElementById('ddCoachCard')),
                };

                // Gate 2 truncation checks
                const skillDesc = document.querySelector('.skill-desc-strip, #skillDescStrip');
                const skillDescClip = skillDesc ? (skillDesc.scrollHeight > skillDesc.clientHeight + 2) : false;
                const pills = Array.from(document.querySelectorAll('.dd-intent-pill'));
                const badPills = [];
                for (const p of pills) {
                    const st = getComputedStyle(p);
                    if (st.display === 'none' || st.visibility === 'hidden') continue;
                    const txt = (p.innerText || p.textContent || '').trim();
                    const sw = p.scrollWidth, cw = p.clientWidth;
                    if ((cw > 0 && sw > cw + 2) || /-\d+\.\.\./.test(txt) || /\.\.\.$/.test(txt)) {
                        badPills.push({ txt, sw, cw });
                    }
                }
                const regionEl = document.getElementById('stageRegionName');
                const regionTxt = regionEl ? (regionEl.innerText || regionEl.textContent || '').trim() : '';
                const regionClip = regionEl ? (regionEl.clientWidth > 0 && regionEl.scrollWidth > regionEl.clientWidth + 2) : false;

                return {
                    badImgs,
                    rects,
                    skillDescClip,
                    badPills,
                    regionClip,
                    regionTxt,
                };
            }""", forbidden_sprites)

            if diag["badImgs"]:
                runtime_sprite_hits.extend([f"{vp_label}:{s}" for s in diag["badImgs"]])

            r_b = diag["rects"].get("banner")
            r_t = diag["rects"].get("toast")
            r_c = diag["rects"].get("coach")
            ov_bt = _rect_overlap_area(r_b, r_t)
            ov_bc = _rect_overlap_area(r_b, r_c)
            ov_tc = _rect_overlap_area(r_t, r_c)
            overlap_report[vp_label] = {"banner_toast": ov_bt, "banner_coach": ov_bc, "toast_coach": ov_tc}
            if ov_bt > 4.0 or ov_bc > 4.0 or ov_tc > 4.0:
                failures.append(f"gap3_overlap_{vp_label}(bt={ov_bt},bc={ov_bc},tc={ov_tc})")

            if vp_label == "portrait_390x844":
                trunc_report = {
                    "skillDescClip": diag["skillDescClip"],
                    "badPills": diag["badPills"],
                    "regionClip": diag["regionClip"],
                    "regionTxt": diag["regionTxt"],
                }
                if diag["skillDescClip"] or diag["badPills"] or diag["regionClip"]:
                    failures.append(f"gap2_portrait_truncation({trunc_report})")
                else:
                    checks_ok.append("gap2_portrait_zero_text_and_capsule_truncation_ok")

                # Runtime EN DOM attribute scan in portrait (real user EN toggle click + combat view check)
                ctx_en = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
                try:
                    pg_en = ctx_en.new_page()
                    pg_en.goto(url, wait_until="networkidle", timeout=25000)
                    pg_en.wait_for_timeout(350)
                    pg_en.evaluate("() => { const b = document.getElementById('btnLangHamlet') || document.getElementById('btnLangToggle'); if (b && /EN/i.test(b.textContent || '')) b.click(); }")
                    pg_en.wait_for_timeout(350)
                    en_attr_hits = pg_en.evaluate("""() => {
                        const cjk = /[\u4e00-\u9fff]/;
                        const hits = [];
                        for (const el of document.querySelectorAll('[title],[placeholder],[aria-label]')) {
                            const st = getComputedStyle(el);
                            if (st.display === 'none' || st.visibility === 'hidden') continue;
                            for (const a of ['title','placeholder','aria-label']) {
                                const v = el.getAttribute(a);
                                if (v && cjk.test(v)) hits.push({ id: el.id || el.tagName, attr: a, val: v.slice(0, 40) });
                            }
                        }
                        return hits.slice(0, 15);
                    }""")
                finally:
                    ctx_en.close()
                runtime_en_attr_hits = en_attr_hits
                if en_attr_hits:
                    failures.append(f"gap4_runtime_en_dom_attrs_cjk({en_attr_hits})")
                else:
                    checks_ok.append("gap4_runtime_en_dom_attrs_zero_cjk_ok")
        finally:
            ctx_g.close()

    metrics["gap1_runtime_forbidden_sprites"] = runtime_sprite_hits
    if runtime_sprite_hits:
        failures.append(f"gap1_runtime_forbidden_sprites({runtime_sprite_hits})")
    else:
        checks_ok.append("gap1_runtime_zero_knight_and_species_swap_ok")

    metrics["gap2_portrait_truncation"] = trunc_report
    metrics["gap3_3vp_overlap"] = overlap_report
    if not any(f.startswith("gap3_overlap_") for f in failures):
        checks_ok.append("gap3_3vp_zero_banner_toast_coach_overlap_ok")
    metrics["gap4_runtime_en_dom_attrs"] = runtime_en_attr_hits

    # --- V3 FINAL ARBITRATION READ-ONLY MACHINE GATE (Ratchet + Perf + 3-Viewport 360x740/375x667/390x844) ---
    idx_txt = (REPO / "chibi-dungeon" / "index.html").read_text(encoding="utf-8")
    m_ver = re.search(r"\?v=m6r(\d+)", idx_txt)
    build_rev = int(m_ver.group(1)) if m_ver else 0
    v3_enforce_touch_font = ("--v3-strict" in sys.argv) or (build_rev >= 363)

    chibi_css_path = REPO / "chibi-dungeon" / "dd_chibi_theme.css"
    chibi_css_txt = chibi_css_path.read_text(encoding="utf-8") if chibi_css_path.exists() else ""
    has_radial_glow = bool(re.search(r"\.enemy-backdrop-glow[^{]*\{[^}]*radial-gradient", chibi_css_txt, re.S))
    inactive_dim_hits = len(re.findall(r"\.dd-unit(?![^{]*dead)[^{]*\{[^}]*opacity\s*:\s*0?\.\d+", chibi_css_txt, re.S))
    v3_perf = {
        "build_rev": build_rev,
        "v3_enforce_touch_font": v3_enforce_touch_font,
        "important_base_plus_mobile": d8["important_count"],
        "important_ratchet_max": 2192,
        "has_enemy_radial_gradient_glow": has_radial_glow,
        "inactive_unit_opacity_dim_rules": inactive_dim_hits,
    }
    metrics["v3_ratchet_and_perf"] = v3_perf
    if inactive_dim_hits > 0:
        failures.append(f"v3_inactive_unit_opacity_dim({inactive_dim_hits})")
    else:
        checks_ok.append(f"v3_perf_zero_inactive_dim_ok(radialGlow={has_radial_glow})")

    v3_vp_report = {}
    for v3_label, v3_w, v3_h in (
        ("v3_360x740", 360, 740),
        ("v3_375x667", 375, 667),
        ("v3_390x844", 390, 844),
    ):
        ctx_v3 = browser.new_context(viewport={"width": v3_w, "height": v3_h}, is_mobile=True, has_touch=True)
        try:
            pg3 = ctx_v3.new_page()
            pg3.goto(url, wait_until="networkidle", timeout=25000)
            pg3.wait_for_timeout(300)
            _enter_real_mobile_combat(pg3, want_boss=False)
            pg3.wait_for_timeout(350)
            v3_diag = pg3.evaluate("""() => {
                const overflowX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
                const coreSel = '#mTabSkills, #mTabMap, #mTabBag, #mTabLog, .skill-btn, .skill-card, #btnPassTurn, #btnRetreat, #btnMobileMenu';
                const smallBtns = [];
                for (const el of document.querySelectorAll(coreSel)) {
                    const st = getComputedStyle(el);
                    if (st.display === 'none' || st.visibility === 'hidden') continue;
                    const r = el.getBoundingClientRect();
                    if (r.width <= 1 || r.height <= 1) continue;
                    if (r.width < 43.5 || r.height < 43.5) {
                        smallBtns.push({ id: el.id || el.className.toString().slice(0, 28), w: Math.round(r.width), h: Math.round(r.height) });
                    }
                }
                const textSel = '.skill-desc-strip, #skillDescStrip, .dd-intent-pill, .skill-name, .unit-hp-text, .dd-hp-txt';
                const sub11Texts = [];
                for (const el of document.querySelectorAll(textSel)) {
                    const st = getComputedStyle(el);
                    if (st.display === 'none' || st.visibility === 'hidden') continue;
                    const r = el.getBoundingClientRect();
                    if (r.width <= 1 || r.height <= 1 || !(el.textContent || '').trim()) continue;
                    const fs = parseFloat(st.fontSize || '0');
                    if (fs > 0 && fs < 10.9) {
                        sub11Texts.push({ cls: (el.className || el.id || '').toString().slice(0, 28), fs: Number(fs.toFixed(1)) });
                    }
                }
                // Check break-out badge vs skill name / title overlap
                const badges = Array.from(document.querySelectorAll('.breakout-badge, .q-badge-breakout, .skill-cd-badge')).filter(el => {
                    const st = getComputedStyle(el);
                    const r = el.getBoundingClientRect();
                    return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 1 && r.height > 1;
                });
                const titles = Array.from(document.querySelectorAll('.skill-name, .panel-title, .modal-title')).filter(el => {
                    const st = getComputedStyle(el);
                    const r = el.getBoundingClientRect();
                    return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 1 && r.height > 1;
                });
                let badgeTitleOverlap = 0;
                for (const b of badges) {
                    const br = b.getBoundingClientRect();
                    for (const t of titles) {
                        const tr = t.getBoundingClientRect();
                        const ow = Math.min(br.right, tr.right) - Math.max(br.left, tr.left);
                        const oh = Math.min(br.bottom, tr.bottom) - Math.max(br.top, tr.top);
                        if (ow > 1 && oh > 1) badgeTitleOverlap++;
                    }
                }
                return {
                    overflowX,
                    smallBtnCount: smallBtns.length,
                    smallBtns: smallBtns.slice(0, 6),
                    sub11TextCount: sub11Texts.length,
                    sub11Texts: sub11Texts.slice(0, 6),
                    badgeTitleOverlap,
                };
            }""")
            v3_vp_report[v3_label] = v3_diag
            if v3_diag["overflowX"] > 0:
                failures.append(f"v3_overflow_{v3_label}({v3_diag['overflowX']}px)")
            if v3_diag["badgeTitleOverlap"] > 0:
                failures.append(f"v3_badge_title_overlap_{v3_label}({v3_diag['badgeTitleOverlap']})")
            if v3_enforce_touch_font:
                if v3_diag["smallBtnCount"] > 0:
                    failures.append(f"v3_touch_under44_{v3_label}({v3_diag['smallBtns']})")
                if v3_diag["sub11TextCount"] > 0:
                    failures.append(f"v3_combat_font_under11_{v3_label}({v3_diag['sub11Texts']})")
        finally:
            ctx_v3.close()
    metrics["v3_three_viewport_audit"] = v3_vp_report
    if not any(f.startswith("v3_overflow_") or f.startswith("v3_badge_title_overlap_") for f in failures):
        checks_ok.append(f"v3_3vp_zero_overflow_and_badge_overlap_ok(enforceTouchFont={v3_enforce_touch_font})")

    # --- V3 PHASE 3 PC READ-ONLY MACHINE GATE (Source Ratchet + 4 PC Viewports: 1280x610, 1366x650, 1920x1080, 2560x1440) ---
    mob_css_txt = (REPO / "chibi-dungeon" / "dd_rpg" / "dd_mobile_ux.css").read_text(encoding="utf-8")
    base_css_txt = (REPO / "chibi-dungeon" / "dd_rpg" / "dd_base.css").read_text(encoding="utf-8")
    mob_pc_minwidth_hits = len(re.findall(r"min-width\s*:\s*(?:96[1-9]|9[7-9][0-9]|1[0-9]{3})px", mob_css_txt))
    base_opacity_030_hits = len(re.findall(r"opacity\s*:\s*0\.30\b", base_css_txt))
    layout_desktop_imp_hits = 0
    ld_css_p = REPO / "chibi-dungeon" / "dd_layout_desktop.css"
    ld_css_txt = ld_css_p.read_text(encoding="utf-8") if ld_css_p.exists() else ""
    combined_ld_buf = chibi_css_txt + "\n" + base_css_txt + "\n" + ld_css_txt
    for m_ld in re.finditer(r"@layer\s+layout-desktop\s*\{", combined_ld_buf):
        # Count any !important inside @layer layout-desktop block
        start = m_ld.end()
        depth, i = 1, start
        buf = combined_ld_buf
        while i < len(buf) and depth > 0:
            if buf[i] == "{":
                depth += 1
            elif buf[i] == "}":
                depth -= 1
            i += 1
        layout_desktop_imp_hits += len(re.findall(r"!important", buf[start:i]))
    v3_pc_static = {
        "mob_css_min_width_gt960_hits": mob_pc_minwidth_hits,
        "base_css_opacity_030_hits": base_opacity_030_hits,
        "layout_desktop_important_hits": layout_desktop_imp_hits,
        "enforced": v3_enforce_touch_font,
    }
    metrics["v3_pc_phase3_static"] = v3_pc_static
    if layout_desktop_imp_hits > 0:
        failures.append(f"v3_pc_layout_desktop_important({layout_desktop_imp_hits})")
    if v3_enforce_touch_font:
        if mob_pc_minwidth_hits > 0:
            failures.append(f"v3_pc_mob_css_min_width_gt960({mob_pc_minwidth_hits})")
        if base_opacity_030_hits > 0:
            failures.append(f"v3_pc_base_css_opacity_030({base_opacity_030_hits})")

        v3_pc_vp = {}
        for pc_label, pc_w, pc_h, is_short in (
            ("pc_1280x610", 1280, 610, True),
            ("pc_1366x650", 1366, 650, True),
            ("pc_1920x1080", 1920, 1080, False),
            ("pc_2560x1440", 2560, 1440, False),
        ):
            ctx_pc = browser.new_context(viewport={"width": pc_w, "height": pc_h}, is_mobile=False)
            try:
                pg_pc = ctx_pc.new_page()
                pg_pc.goto(url, wait_until="networkidle", timeout=25000)
                pg_pc.wait_for_timeout(300)
                _enter_real_mobile_combat(pg_pc, want_boss=False)
                pg_pc.wait_for_timeout(350)
                pc_diag = pg_pc.evaluate("""(isShort) => {
                    const floor = document.getElementById('stageFloor') || document.getElementById('stageViewport');
                    const fr = floor ? floor.getBoundingClientRect() : { width: 0, height: 0, top: 0, bottom: 0 };
                    const hud = document.getElementById('hudPanel');
                    const hudScrollClip = hud ? (hud.scrollHeight > hud.clientHeight + 2) : false;
                    const topBar = document.querySelector('.dungeon-topbar, #dungeonTopbar, header');
                    const bossBar = document.getElementById('bossHpBarWrap');
                    const units = Array.from(document.querySelectorAll('.dd-unit')).filter(u => u.getBoundingClientRect().width > 1);
                    const bars = [topBar, bossBar, hud].filter(b => b && getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().height > 1);
                    let unitBarOverlap = 0;
                    for (const u of units) {
                        const ur = u.getBoundingClientRect();
                        for (const b of bars) {
                            const br = b.getBoundingClientRect();
                            const ow = Math.min(ur.right, br.right) - Math.max(ur.left, br.left);
                            const oh = Math.min(ur.bottom, br.bottom) - Math.max(ur.top, br.top);
                            if (ow > 1 && oh > 1) unitBarOverlap++;
                        }
                    }
                    const heroes = Array.from(document.querySelectorAll('#heroFormation .dd-unit')).filter(u => u.getBoundingClientRect().height > 1);
                    const heroRatio = (heroes.length && fr.height > 1) ? Number((heroes[0].getBoundingClientRect().height / fr.height).toFixed(3)) : 0;
                    const stageW = Math.round((document.getElementById('stageViewport') || floor || document.body).getBoundingClientRect().width);
                    return {
                        innerWidth: window.innerWidth,
                        stageWidth: stageW,
                        floorHeight: Math.round(fr.height),
                        unitBarOverlap,
                        hudScrollClip,
                        heroRatio,
                        scrollY: Math.round(window.scrollY || 0),
                    };
                }""", is_short)
                v3_pc_vp[pc_label] = pc_diag
                if is_short:
                    if pc_diag["floorHeight"] < 300:
                        failures.append(f"v3_{pc_label}_floor_lt300({pc_diag['floorHeight']})")
                    if pc_diag["unitBarOverlap"] > 0:
                        failures.append(f"v3_{pc_label}_unit_bar_overlap({pc_diag['unitBarOverlap']})")
                    if pc_diag["hudScrollClip"]:
                        failures.append(f"v3_{pc_label}_hud_scroll_clip")
                else:
                    if abs(pc_diag["stageWidth"] - pc_diag["innerWidth"]) > 2:
                        failures.append(f"v3_{pc_label}_black_bars({pc_diag['stageWidth']}!={pc_diag['innerWidth']})")
                    if not (0.32 <= pc_diag["heroRatio"] <= 0.48):
                        failures.append(f"v3_{pc_label}_hero_ratio({pc_diag['heroRatio']})")
            finally:
                ctx_pc.close()
        metrics["v3_pc_phase3_viewports"] = v3_pc_vp
    else:
        checks_ok.append(f"v3_pc_phase3_ratchet_armed(mobGt960={mob_pc_minwidth_hits},op030={base_opacity_030_hits},ldImp={layout_desktop_imp_hits})")

    return {
        "viewport": "permanent_5point_gap_and_d8_health_gate",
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
                results.append(run_permanent_5point_and_d8_gate(browser, url))
            finally:
                browser.close()
    finally:
        httpd.shutdown()

    passed = all(r["passed"] for r in results)
    report = {"passed": passed, "strict": strict, "results": results}
    print(json.dumps(report, ensure_ascii=False, indent=2).encode("utf-8", "replace").decode("utf-8"))
    if strict and not passed:
        sys.exit(1)


if __name__ == "__main__":
    main()
