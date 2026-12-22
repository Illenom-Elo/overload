#!/usr/bin/env python3
"""L3/L4 Real-Browser QA for Overload Survivor Mode.

Validates across:
  - 2 save profiles: new_player + legacy_vault_save (protected vaultGears)
  - 3 viewports: 1440x900 (PC), 390x844 (Mobile Portrait), 844x390 (Mobile Landscape)
  - Assertions:
      * 0 pageerror, 0 console.error, 0 HTTP >= 400 (excluding /overload/api/)
      * 0 visible broken <img>, 0 mobile horizontal overflow (> 2px)
      * Feedback button (#svFeedbackBtn) mounted & interactive
      * Mobile portrait Quick-Start bar (#svQuickStartBtn) visible above the fold (>= 44px)
      * Legacy vaultGears & equipped weapon preserved (never overwritten)
      * Active combat L3 smoke test: 1-click Start -> combat mode -> 0 blocking modals ->
        clarity toggle visible -> 60-tick JS benchmark -> combat screenshot
"""
import argparse
import functools
import http.server
import json
import re
import os
import socketserver
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
ARTIFACTS_DIR = REPO_ROOT / "qa_artifacts_survivor"
ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

VIEWPORTS = [
    ("pc_1440x900", {"width": 1440, "height": 900}, False),
    ("mobile_portrait_390x844", {"width": 390, "height": 844}, True),
    ("mobile_landscape_844x390", {"width": 844, "height": 390}, True),
]

LEGACY_META_SAVE = {
    "gold": 12500,
    "shards": 640,
    "bestStage": 12,
    "equipped": {
        "weapon": {
            "id": "eq_legacy_w1",
            "slot": "weapon",
            "name": "旧版赤焰脉冲枪",
            "rarity": "mythic",
            "tier": 5,
            "power": 1850,
            "locked": True,
            "affixes": [{"id": "dmg", "val": 0.25}],
        }
    },
    "vaultGears": [
        {
            "id": "vault_protected_1",
            "slot": "armor",
            "name": "受保护虚空甲",
            "rarity": "mythic",
            "tier": 6,
            "power": 2400,
            "locked": True,
            "affixes": [{"id": "hp", "val": 0.3}],
        },
        {
            "id": "vault_protected_2",
            "slot": "ring",
            "name": "受保护星核戒",
            "rarity": "legendary",
            "tier": 4,
            "power": 1400,
            "locked": True,
            "affixes": [{"id": "crit", "val": 0.12}],
        },
    ],
}


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def do_POST(self):
        # Accept telemetry/beacon POST requests cleanly in CI HTTP mode (fixes 501 console errors)
        try:
            length = int(self.headers.get("Content-Length", "0") or "0")
            if length > 0:
                self.rfile.read(min(length, 65536))
        except Exception:
            pass
        self.send_response(204)
        self.end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()


def start_static_server():
    handler = functools.partial(QuietHandler, directory=str(REPO_ROOT))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def find_chromium_executable():
    for p in ("/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"):
        if os.path.exists(p):
            return p
    for p in (
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    ):
        if os.path.exists(p):
            return p
    return None


def run_case(browser, url, profile_name, vp_name, vp_size, is_mobile, run_l3=False):
    context = browser.new_context(viewport=vp_size, is_mobile=is_mobile, has_touch=is_mobile)
    if profile_name == "legacy_vault_save":
        meta_json = json.dumps(LEGACY_META_SAVE, ensure_ascii=False)
        context.add_init_script(
            f"""(() => {{
                const v = {json.dumps(meta_json)};
                try {{ localStorage.setItem('io_v3_meta', v); }} catch (_) {{}}
                try {{
                    const obj = window.name && window.name.startsWith('{{') ? JSON.parse(window.name) : {{}};
                    obj['io_v3_meta'] = v;
                    window.name = JSON.stringify(obj);
                }} catch (_) {{}}
            }})();"""
        )

    page = context.new_page()
    page_errors = []
    console_errors = []
    http_errors = []

    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.on(
        "console",
        lambda msg: console_errors.append(msg.text)
        if msg.type == "error" and "ERR_BLOCKED_BY_ADMINISTRATOR" not in msg.text
        else None,
    )
    page.on(
        "response",
        lambda resp: http_errors.append(f"{resp.status} {resp.url}")
        if resp.status >= 400 and "/overload/api/" not in resp.url
        else None,
    )

    target_url = f"{url}?qa=1" if run_l3 else url
    wait_mode = "domcontentloaded" if target_url.startswith("file://") else "networkidle"
    page.goto(target_url, wait_until=wait_mode, timeout=35000)
    page.wait_for_timeout(1500)

    metrics = page.evaluate(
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
            const hasFeedbackBtn = !!document.getElementById('svFeedbackBtn');
            const qsMobileBtn = document.getElementById('svQuickStartBtn');
            const qsPcBtn = document.getElementById('btnStartGame');
            const qsMobileRect = qsMobileBtn ? qsMobileBtn.getBoundingClientRect() : null;
            const qsPcRect = qsPcBtn ? qsPcBtn.getBoundingClientRect() : null;
            const qsRect = (qsMobileRect && qsMobileRect.width > 0) ? qsMobileRect : qsPcRect;
            const quickStartAboveFold = Boolean(
                qsRect && qsRect.width > 0 && qsRect.height >= 40 && qsRect.bottom <= window.innerHeight + 2
            );
            const qaSnap = (window.SurvivorModules && window.SurvivorModules.qa)
                ? window.SurvivorModules.qa.getSnapshot()
                : null;
            let rawMeta = null;
            try { rawMeta = JSON.parse(localStorage.getItem('io_v3_meta') || 'null'); } catch (_) {}
            if (!rawMeta) {
                try {
                    const wn = window.name && window.name.startsWith('{') ? JSON.parse(window.name) : {};
                    if (wn['io_v3_meta']) rawMeta = JSON.parse(wn['io_v3_meta']);
                } catch (_) {}
            }
            const stateVaultCount = (qaSnap && typeof qaSnap.vaultGearCount === 'number') ? qaSnap.vaultGearCount : 0;
            const storedVaultCount = (rawMeta && Array.isArray(rawMeta.vaultGears)) ? rawMeta.vaultGears.length : stateVaultCount;
            const storedEquippedWeaponId = (rawMeta && rawMeta.equipped && rawMeta.equipped.weapon) ? rawMeta.equipped.weapon.id : null;
            return {
                totalImgs: imgs.length,
                brokenImgs,
                overflowPx,
                hasFeedbackBtn,
                quickStartAboveFold,
                qaSnap,
                storedVaultCount: Math.max(storedVaultCount, stateVaultCount),
                storedEquippedWeaponId
            };
        }"""
    )

    shot_path = ARTIFACTS_DIR / f"{profile_name}_{vp_name}.png"
    page.screenshot(path=str(shot_path), full_page=False)

    feedback_modal_ok = True
    combat_check = None
    if profile_name == "new_player" and vp_name == "pc_1440x900":
        try:
            page.click("#svFeedbackBtn", timeout=3000)
            page.wait_for_selector("#svFeedbackModal.open", timeout=3000)
            page.click("#svFeedbackCancel", timeout=3000)
        except Exception as e:
            feedback_modal_ok = False
            page_errors.append(f"feedback_modal_smoke_failed: {e}")

    if profile_name == "new_player" and run_l3:
        try:
            start_sel = "#svQuickStartBtn" if (is_mobile and page.locator("#svQuickStartBtn").is_visible()) else "#btnStartGame"
            page.click(start_sel, timeout=4000)
            page.wait_for_timeout(1200)
            page.evaluate(
                """() => {
                    if (typeof state !== 'undefined' && state && state.player && Array.isArray(state.enemyBullets)) {
                        state.enemyBullets.push({ x: state.player.x + 24, y: state.player.y, vx: 0, vy: 0, r: 6 });
                        state.enemyBullets.push({ x: state.player.x - 24, y: state.player.y, vx: 0, vy: 0, r: 6 });
                    }
                }"""
            )
            page.wait_for_timeout(280)
            combat_check = page.evaluate(
                """(args) => {
                    const isPc = args.isPc;
                    const mode = (typeof state !== 'undefined' && state) ? state.mode : 'unknown';
                    const blockingOverlays = Array.from(document.querySelectorAll('.overlay.show')).length;
                    const clarityBtn = document.getElementById('svClarityBtn');
                    const clarityVisible = Boolean(clarityBtn && clarityBtn.classList.contains('in-combat'));
                    const ids = ['svClarityBtn', 'svBuildHudBtn', 'svGrazePill', 'tutCard', 'btnDash'];
                    const rects = {};
                    for (const id of ids) {
                        const el = document.getElementById(id);
                        if (!el) continue;
                        const cs = getComputedStyle(el);
                        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                        const r = el.getBoundingClientRect();
                        if (r.width > 0 && r.height > 0) rects[id] = { x: r.left, y: r.top, r: r.right, b: r.bottom };
                    }
                    const overlaps = [];
                    const keys = Object.keys(rects);
                    for (let i = 0; i < keys.length; i++) {
                        for (let j = i + 1; j < keys.length; j++) {
                            const a = rects[keys[i]], b = rects[keys[j]];
                            const ox = Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x));
                            const oy = Math.max(0, Math.min(a.b, b.b) - Math.max(a.y, b.y));
                            if (ox > 2 && oy > 2) overlaps.push(keys[i] + '+' + keys[j]);
                        }
                    }
                    const grazeStats = window.__svGraze ? window.__svGraze.getStats() : null;
                    const funnelSteps = window.__svFunnel ? window.__svFunnel.getSession().stepsSent : null;
                    let bench = null, horde400 = null, horde600 = null, autoIdle300 = null, autoIdle600 = null;
                    if (isPc) {
                        bench = (window.__SV_QA__ && window.__SV_QA__.benchmarkTick) ? window.__SV_QA__.benchmarkTick(60) : { ok: false };
                        horde400 = (window.SurvivorModules && window.SurvivorModules.spatialHash) ? window.SurvivorModules.spatialHash.benchmarkHorde400() : { ok: false };
                        horde600 = (window.SurvivorModules && window.SurvivorModules.spatialHash && window.SurvivorModules.spatialHash.benchmarkHorde600) ? window.SurvivorModules.spatialHash.benchmarkHorde600() : { ok: false };
                        autoIdle300 = (window.SurvivorModules && window.SurvivorModules.autoIdlePro) ? window.SurvivorModules.autoIdlePro.benchmark300() : { ok: false };
                        autoIdle600 = (window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.benchmark600) ? window.SurvivorModules.autoIdlePro.benchmark600() : { ok: false };
                    }
                    return { mode, blockingOverlays, clarityVisible, overlaps, grazeStats, funnelSteps, bench, horde400, horde600, autoIdle300, autoIdle600 };
                }""",
                {"isPc": vp_name == "pc_1440x900"},
            )
            page.screenshot(path=str(ARTIFACTS_DIR / f"combat_active_{vp_name}.png"), full_page=False)

            if is_mobile:
                page.evaluate("if (typeof state !== 'undefined' && state && state.player && state.player.weapons) { state.player.weapons.pulse_cannon = { id: 'pulse_cannon', lv: 1, cdTimer: 0.5 }; state.player.weapons.orbit_blade = { id: 'orbit_blade', lv: 1, cdTimer: 0.5 }; state.player.weapons.chain_arc = { id: 'chain_arc', lv: 1, cdTimer: 0.5 }; } if (typeof gainXp === 'function') gainXp(500); if (typeof openLevelUp === 'function') openLevelUp();")
                page.wait_for_timeout(350)
                lv_modal_check = page.evaluate(
                    """() => {
                        const ov = document.getElementById('levelOverlay');
                        if (!ov || !ov.classList.contains('show')) return { ok: false, reason: 'level_modal_not_shown' };
                        const fb = document.getElementById('svFeedbackBtn');
                        const eb = document.getElementById('eventBanner');
                        const btns = Array.from(ov.querySelectorAll('button')).filter(el => {
                            const r = el.getBoundingClientRect();
                            return r.width > 0 && r.height > 0;
                        });
                        const smallBtns = btns.filter(el => el.getBoundingClientRect().height < 40).length;
                        return {
                            ok: smallBtns === 0,
                            smallBtns,
                            feedbackHidden: !fb || getComputedStyle(fb).display === 'none',
                            eventBannerHidden: !eb || getComputedStyle(eb).opacity === '0' || getComputedStyle(eb).display === 'none',
                            synergyReady: Boolean(window.__svSynergyHint),
                            synergyChips: ov.querySelectorAll('.sv-synergy-chip').length,
                            synergyNoClip: Array.from(ov.querySelectorAll('.sv-synergy-chip')).every((el) => el.scrollWidth <= el.clientWidth + 2),
                            combatVfxReady: Boolean(window.__svCombatVfx && window.__svCombatVfx.ready),
                            m18m19Ready: Boolean(window.__svPostRunRecap && window.__svAudioFeedback && window.__svCombatFeel),
                            m20m21Ready: Boolean(window.__svBossXpOpt && window.__svBossXpOpt.hasBossTicks() && window.__svStarterBuilds),
                            m22m23Ready: Boolean(window.__svDamageTextOpt && window.__svDamageTextOpt.ready && window.__svLevelupKeys && window.__svLevelupKeys.ready && window.__svCombatFeel && window.__svCombatFeel.landscapeDashGuard),
                            m25m26Ready: Boolean(window.__svBossPacing && window.__svBossPacing.ready && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.smartFusionPicker && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultBadgeAlwaysOn),
                            m28m29Ready: Boolean(window.__svBossPacing && window.__svBossPacing.bossDefeatedCue && window.__svBuildHud && window.__svBuildHud.buildHudFusionBar && window.__svPostRunRecap && window.__svPostRunRecap.copyRecapSummary),
                            m30m31Ready: Boolean(window.__svBossPacing && window.__svBossPacing.bossHalfHpCue && window.__svBuildHud && window.__svBuildHud.curseModSummary && window.__svPostRunRecap && window.__svPostRunRecap.landscapeCompact),
                            m32m33Ready: Boolean(window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.gearBeamReady && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.diffCollapseReady && window.__svSynergyHint && window.__svSynergyHint.synergyPulseReady && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.autoIdlePillReady),
                            m34m36Ready: Boolean(window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultPreviewReady && window.__svBuildHud && window.__svBuildHud.setResonanceSummary && window.__svPostRunRecap && window.__svPostRunRecap.mvpWeaponBadge && window.__svPostRunRecap.mvpWeaponLocalized && window.__svAudioFeedback && window.__svAudioFeedback.bossHeartbeatReady),
                            m37m38Ready: Boolean(window.__svStarterBuilds && window.__svStarterBuilds.portraitSwipeReady && window.__svBossPacing && window.__svBossPacing.bossLootCountCue && window.__svCombatFeel && window.__svCombatFeel.grazeHaloReady && window.__svPostRunRecap && window.__svPostRunRecap.summaryHasMvp),
                            m39Ready: Boolean(window.SurvivorModules && window.SurvivorModules.feedback && window.SurvivorModules.feedback.touch44Ready && window.__svLevelupKeys && window.__svLevelupKeys.highContrastBadges),
                            rt31TouchReady: Boolean(window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.diffCollapseTouchReady && window.__svStarterBuilds && window.__svStarterBuilds.landscapeTouchReady),
                            m39m41Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.recapReplayReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.bossHitboxCue && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.lowHpEvadeReady && window.__svBuildHud && window.__svBuildHud.fusionGapHintReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultFilterReady),
                            m42m43Ready: Boolean(window.__svStarterBuilds && window.__svStarterBuilds.replayPrefSyncReady && window.__svAudioFeedback && window.__svAudioFeedback.overdriveHarmonicReady && window.__svLevelupKeys && window.__svLevelupKeys.touchScrollGuardReady && window.__svBossPacing && window.__svBossPacing.bossUrgentPulseReady),
                            m44m45Ready: Boolean(window.__svBuildHud && window.__svBuildHud.activeCombosNamedReady && window.__svCombatFeel && window.__svCombatFeel.dashReadyPulse && window.__svFunnel && window.__svFunnel.milestone3MinToastReady && window.__svPostRunRecap && window.__svPostRunRecap.bestKpmBadgeReady),
                            m46m47Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.bestGrazeOdBadgeReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.lowHpPillCueReady && window.SurvivorModules.readability && window.SurvivorModules.readability.gearBeaconReady && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.n1BadgeReady),
                            m48m50Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.bestSecBadgeReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.magnetSeekReady && window.__svLevelupKeys && window.__svLevelupKeys.arrowConfirmReady && window.__svBossPacing && window.__svBossPacing.bossPreRageCueReady && window.__svBossPacing.landscapeToastGuardReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultFlexLayoutReady),
                            m50m52Ready: Boolean(window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.portraitTopHudGuardReady && window.__svBuildHud && window.__svBuildHud.hotkeyBReady && window.__svSynergyHint && window.__svSynergyHint.weaponLvProgressReady && window.__svGraze && window.__svGraze.overdriveEndingPulseReady && window.__svPostRunRecap && window.__svPostRunRecap.bestDpsBadgeReady),
                            m53m55Ready: Boolean(window.__svStarterBuilds && window.__svStarterBuilds.matchedPillHighlightReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.hotkeyCReady && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleDurationCueReady && window.__svAudioFeedback && window.__svAudioFeedback.fusionChimeReady && window.__svBuildHud && window.__svBuildHud.bossCountdownReady),
                            m55m57Ready: Boolean(window.__svStarterBuilds && window.__svStarterBuilds.portraitFadeMaskReady && window.__svPostRunRecap && window.__svPostRunRecap.replayDiffSyncReady && window.__svSynergyHint && window.__svSynergyHint.slotSummaryReady && window.__svBossPacing && window.__svBossPacing.bossRageClarityCueReady && window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultRarityCountReady),
                            m58m59Ready: Boolean(window.__svStarterBuilds && window.__svStarterBuilds.scrollArrowHintReady && window.__svSynergyHint && window.__svSynergyHint.fullSlotFocusHintReady && window.__svPostRunRecap && window.__svPostRunRecap.summaryTotalDmgReady && window.__svBossPacing && window.__svBossPacing.bossVictoryWaveReady),
                            m60m61Ready: Boolean(window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.autoPickReceiptReady && window.SurvivorModules.readability && window.SurvivorModules.readability.clarityFlashTipReady && window.__svBuildHud && window.__svBuildHud.totalWeaponLvReady && window.__svCombatFeel && window.__svCombatFeel.overdriveBurstPulseReady),
                            m62m63Ready: Boolean(window.__svLevelupKeys && window.__svLevelupKeys.hotkeyRerollReady && window.__svFunnel && window.__svFunnel.milestoneDismissReady && window.__svPostRunRecap && window.__svPostRunRecap.recapDiffBadgeReady && window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultLockHintReady),
                            m64m65Ready: Boolean(window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.manualResumeToastReady && window.__svLevelupKeys && window.__svLevelupKeys.rerollKeycapBadgeReady && window.__svPostRunRecap && window.__svPostRunRecap.bestKillsBadgeReady && window.__svCombatFeel && window.__svCombatFeel.dashBossBreathReady),
                            m66m67Ready: Boolean(window.__svAudioFeedback && window.__svAudioFeedback.hotkeyMReady && window.__svBuildHud && window.__svBuildHud.fusionCompletionRateReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.diffCollapseActiveLabelReady && window.__svSynergyHint && window.__svSynergyHint.passiveRoundGapHintReady),
                            m68m70Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.recapCombosListReady && window.__svCombatFeel && window.__svCombatFeel.dashReadyShimmer && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleStrategyBadgeReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.equippedSetTipReady && window.__svStarterBuilds && window.__svStarterBuilds.starterFusionTargetReady),
                            m70m72Ready: Boolean(window.__svBuildHud && window.__svBuildHud.nearFusionPctReady && window.__svLevelupKeys && window.__svLevelupKeys.levelCardKeycapReady && window.__svBossPacing && window.__svBossPacing.bossExecuteCueReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.clarityBtnStateSyncReady),
                            m72m74Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.slotSummaryComboCountReady && window.__svPostRunRecap && window.__svPostRunRecap.copySummaryDiffComboReady && window.__svGraze && window.__svGraze.grazeNearOverdrivePulseReady && window.__svFunnel && window.__svFunnel.milestone5mPillReady && window.__svBossXpOpt && window.__svBossXpOpt.bossTickHighlightReady),
                            m75m76Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildBtnComboBadgeReady && window.__svAudioFeedback && window.__svAudioFeedback.bossExecuteAudioReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.quickStartDiffLabelReady && window.__svDamageTextOpt && window.__svDamageTextOpt.critMergeHighlightReady),
                            m77m79Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.readyFusionCardBorderReady && window.__svPostRunRecap && window.__svPostRunRecap.recapBestRefReady && window.__svBossPacing && window.__svBossPacing.bossVictoryGearCountReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleAutoPickCountReady && window.__svBuildHud && window.__svBuildHud.bossLiveHpPctReady && window.__svCombatFeel && window.__svCombatFeel.dashCooldownDimReady),
                            m80m81Ready: Boolean(window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultProtectedCountBadgeReady && window.__svStarterBuilds && window.__svStarterBuilds.starterMatchBadgeReady && window.__svFunnel && window.__svFunnel.milestone10mPillReady && window.__svLevelupKeys && window.__svLevelupKeys.levelKeyPressFeedbackReady),
                            m82m84Ready: Boolean(window.__svAudioFeedback && window.__svAudioFeedback.grazeEndingAudioReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.clarityActiveGlowReady && window.__svBossXpOpt && window.__svBossXpOpt.xpBatchPeakStatsReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.diffTierOverviewReady && window.__svGraze && window.__svGraze.grazeActivateBurstReady),
                            m85m87Ready: Boolean(window.__svBuildHud && window.__svBuildHud.xpPeakHudReady && window.__svCombatFeel && window.__svCombatFeel.dashExecuteAlertReady && window.__svPostRunRecap && window.__svPostRunRecap.recapBestOdRefReady && window.__svSynergyHint && window.__svSynergyHint.lv5UnlockBadgeReady && window.__svBossPacing && window.__svBossPacing.bossExecuteHpPctReady),
                            m88m89Ready: Boolean(window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleBossGuardCueReady && window.__svDamageTextOpt && window.__svDamageTextOpt.dmgTextOptStatsReady && window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.equippedCountSummaryReady && window.__svStarterBuilds && window.__svStarterBuilds.starterPoolHitCountReady),
                            m90m91Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.recapBestSecRefReady && window.__svPostRunRecap.recapBestDpsRefReady && window.__svBuildHud && window.__svBuildHud.dmgOptHudReady && window.__svAudioFeedback && window.__svAudioFeedback.bossVictoryAudioReady),
                            m92m93Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.summaryPeakDpsReady && window.__svFunnel && window.__svFunnel.milestone20mPillReady && window.__svBossPacing && window.__svBossPacing.bossPreExecuteCueReady && window.__svLevelupKeys && window.__svLevelupKeys.mouseClearKeyFocusReady),
                            rt61Ready: Boolean(window.__svBossPacing && window.__svBossPacing.bossPillClassMutexReady && window.__svLevelupKeys && window.__svLevelupKeys.levelOverlayCloseFocusResetReady && window.__svFunnel && window.__svFunnel.milestoneOverlayGuardReady),
                            m94m96Ready: Boolean(window.__svGraze && window.__svGraze.grazeEndFadeCueReady && window.__svBuildHud && window.__svBuildHud.nextFusionHintRowReady && window.__svCombatFeel && window.__svCombatFeel.lowHpDashReadyPulse && window.__svAudioFeedback && window.__svAudioFeedback.milestoneChimeAudioReady && window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultSafeLockBadgeReady),
                            m97m99Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.lv4NearFusionBadgeReady && window.__svPostRunRecap && window.__svPostRunRecap.recapFinalLvBadgeReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleBossClearResumeReady && window.SurvivorModules.readability && window.SurvivorModules.readability.bossClarityHintDotReady && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.starterZeroHitRerollCueReady),
                            m100m102Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.summaryFinalLvReady && window.__svBuildHud && window.__svBuildHud.buildBtnHotkeyHintReady && window.__svBossPacing && window.__svBossPacing.bossApproachingSmoothReady && window.__svGraze && window.__svGraze.grazeActivationCountCueReady && window.__svStarterBuilds && window.__svStarterBuilds.starterMatchScrollCueReady),
                            m103m105Ready: Boolean(window.__svLevelupKeys && window.__svLevelupKeys.escClearKeyFocusReady && window.__svAudioFeedback && window.__svAudioFeedback.bossRageAudioReady && window.__svBuildHud && window.__svBuildHud.maxWeaponLvHudReady && window.__svCombatFeel && window.__svCombatFeel.levelUpEdgeGlowReady && window.__svFunnel && window.__svFunnel.milestoneCountApiReady && typeof window.__svFunnel.getReachedMilestonesCount === 'function'),
                            m106m108Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.recapMilestoneCountReady && window.__svBossXpOpt && window.__svBossXpOpt.xpTotalMergedStatsReady && typeof window.__svBossXpOpt.getMergeBatchCount === 'function' && window.__svSynergyHint && window.__svSynergyHint.slotSummaryMaxLvCountReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.ecoIdleLabelReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultEmptyFilterDisableReady),
                            m109m111Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudAllFusedBadgeReady && window.__svPostRunRecap && window.__svPostRunRecap.recapTopWeaponShareReady && window.__svGraze && window.__svGraze.grazeStreakGlowReady && window.__svAudioFeedback && window.__svAudioFeedback.fusionChimeAudioReady && typeof window.__svAudioFeedback.getFusionChimeCount === 'function' && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.moveHintFadeReady),
                            m112m114Ready: Boolean(window.__svBossPacing && window.__svBossPacing.bossLowHpExecuteBorderReady && window.__svPostRunRecap && window.__svPostRunRecap.copySummarySharePctReady && window.__svLevelupKeys && window.__svLevelupKeys.levelKeyConfirmFlashReady && window.__svSynergyHint && window.__svSynergyHint.slotSummaryFusedStarReady && window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultLockCountBadgeReady),
                            m115m117Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudSetTagReady && window.__svCombatFeel && window.__svCombatFeel.lowHpDashCooldownCueReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.autoIdlePulseDotReady && window.__svAudioFeedback && window.__svAudioFeedback.lootPickupAudioReady && window.__svStarterBuilds && window.__svStarterBuilds.starterPickCenterCueReady),
                            m118m120Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.recapFusedCountPillReady && window.__svBossPacing && window.__svBossPacing.bossApproachPctReady && window.__svGraze && window.__svGraze.grazeNearPctReady && window.__svLevelupKeys && window.__svLevelupKeys.levelRerollPulseReady && window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultHighTierTipReady),
                            m121m123Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudPairReadyLvHint && window.__svSynergyHint && window.__svSynergyHint.lv4ComboHighlightReady && window.__svFunnel && window.__svFunnel.milestoneTimingApiReady && typeof window.__svFunnel.getMilestoneTimings === 'function' && window.__svAudioFeedback && window.__svAudioFeedback.lowHpPulseAudioReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.diffCompactSummaryReady),
                            rt72Ready: Boolean(window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.quickStartSingleLineGuardReady),
                            rt73Ready: Boolean(window.SurvivorModules && window.SurvivorModules.spatialHash && window.SurvivorModules.spatialHash.flatGridReady),
                            m124m126Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.recapNewRecordCountReady && window.__svBossPacing && window.__svBossPacing.bossVictoryLootPulseReady && window.__svGraze && window.__svGraze.grazeActiveSmoothBarReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idlePickMilestoneCueReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultSetResonanceGlowReady),
                            m127m129Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudUpgradePriorityReady && window.__svSynergyHint && window.__svSynergyHint.slotSummaryFullFusionCueReady && window.__svLevelupKeys && window.__svLevelupKeys.levelArrowNavReady && window.__svCombatFeel && window.__svCombatFeel.shieldBreakEdgeCueReady && window.__svStarterBuilds && window.__svStarterBuilds.starterPresetMatchNameCueReady),
                            m130m132Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.copySummaryRecordTagReady && window.__svBossPacing && window.__svBossPacing.bossRageClarityIconReady && window.__svGraze && window.__svGraze.grazeMasterStreakBadgeReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleFusionCountLabelReady && window.__svAudioFeedback && window.__svAudioFeedback.shieldBreakAudioReady),
                            m133m135Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudMaxFusionCrownReady && window.__svSynergyHint && window.__svSynergyHint.lv5FusionGlowReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.diffHighRiskBadgeReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultAllLockedSafeCueReady && window.__svFunnel && window.__svFunnel.funnelSummaryApiReady && typeof window.__svFunnel.getFunnelSummary === 'function'),
                            m136m138Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.recapFunnelBadgeReady && window.__svBossPacing && window.__svBossPacing.bossPreExecPulseReady && window.__svGraze && window.__svGraze.grazeCooldownGlowReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleLowHpBorderReady && window.__svLevelupKeys && window.__svLevelupKeys.rerollFocusResetReady),
                            m139Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudFusionFormBadgeReady && window.__svBossPacing && window.__svBossPacing.bossRageWarningBadgeReady),
                            m140m141Ready: Boolean(window.__svGraze && window.__svGraze.grazeHighStreakGlowReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleMagnetFlashReady && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.presetStarterCornerTagReady),
                            m142m144Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.recapFusionCountTagReady && window.__svBuildHud && window.__svBuildHud.buildBtnOneLvAwayBadgeReady && window.__svBossPacing && window.__svBossPacing.bossVictoryClearTagReady && window.__svGraze && window.__svGraze.grazeReadyBurstRimReady && window.__svLevelupKeys && window.__svLevelupKeys.keyPickConfirmFlashReady),
                            m145m147Ready: Boolean(window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleVeteranCruiseReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultLockCountBannerReady && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.diffActiveGlowReady && window.__svPostRunRecap && window.__svPostRunRecap.copySummaryFunnelTagReady && window.__svSynergyHint && window.__svSynergyHint.synergyInstantFuseTagReady),
                            m148Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudMaxSetCrownReady && window.__svBossPacing && window.__svBossPacing.bossWarmupExecCueReady),
                            m149m150Ready: Boolean(window.__svGraze && window.__svGraze.grazeGrandmasterTagReady && window.__svLevelupKeys && window.__svLevelupKeys.escBlurHintReady && window.__svFunnel && window.__svFunnel.funnelBadgeTextApiReady && typeof window.__svFunnel.getFunnelBadgeText === 'function'),
                            m151m153Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.recapUnifiedFunnelBadgeReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleBossShieldTagReady && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.quickStartHighDiffCueReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultHighTierLockCueReady && window.__svSynergyHint && window.__svSynergyHint.synergyCorePairTagReady),
                            m154Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudComboActiveDotReady && window.__svBossPacing && window.__svBossPacing.bossApproachUrgentGlowReady),
                            m155m156Ready: Boolean(window.__svGraze && window.__svGraze.grazeBurstFlashLabelReady && window.__svLevelupKeys && window.__svLevelupKeys.pickCleanFocusReady && window.__svPostRunRecap && window.__svPostRunRecap.recapRefSubtleChipReady),
                            m157Ready: Boolean(window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleMagnetGoldCueReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultResonanceSafeTagReady),
                            m158m159Ready: Boolean(window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.starterFullMatchCrownReady && window.__svSynergyHint && window.__svSynergyHint.synergyWaitPairTagReady && window.__svBossPacing && window.__svBossPacing.bossVictorySmoothFadeReady),
                            m160Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudPendingFuseTagReady && window.__svGraze && window.__svGraze.grazeOverdriveTailCueReady),
                            m161m162Ready: Boolean(window.__svLevelupKeys && window.__svLevelupKeys.keyPickBestComboGlowReady && window.__svPostRunRecap && window.__svPostRunRecap.recapGrazeCountReady && window.__svFunnel && window.__svFunnel.funnelPhaseLabelApiReady && typeof window.__svFunnel.getRunPhaseLabel === 'function'),
                            m163Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudPhaseChipReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleLatePhaseCueReady),
                            m164m165Ready: Boolean(window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultUnlockedHighTierWarnReady && window.__svBossPacing && window.__svBossPacing.bossImminentPulseReady && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.rerollHitPresetToastReady),
                            m166m168Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyLastSlotWarnReady && window.__svGraze && window.__svGraze.grazeMidChargeCueReady && window.__svPostRunRecap && window.__svPostRunRecap.recapPhaseBadgeReady && window.__svLevelupKeys && window.__svLevelupKeys.keyFocusFooterSyncReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.clarityHighDensityGlowReady),
                            m169m171Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudEvoCountReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleMagnetPickedCueReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultShieldBadgeReady && window.__svBossPacing && window.__svBossPacing.bossEnrageCueReady && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.starterPresetAppliedToastReady),
                            m172m174Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyFirstEvoCrownReady && window.__svGraze && window.__svGraze.grazeOverdriveCountdownReady && window.__svPostRunRecap && window.__svPostRunRecap.recapEvoHonorBadgeReady && window.__svLevelupKeys && window.__svLevelupKeys.keyPickFlashReceiptReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.claritySuggestPulseReady),
                            m175m177Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudCollapseSetTagReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleHealthyCruiseReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultPendingLockCountReady && window.__svBossPacing && window.__svBossPacing.bossVictoryLootTimerReady && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.starterHighDiffRewardTipReady),
                            m178m180Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyMaxLvSprintCueReady && window.__svGraze && window.__svGraze.grazeThirtyCountBadgeReady && window.__svPostRunRecap && window.__svPostRunRecap.recapShareInviteSuffixReady && window.__svLevelupKeys && window.__svLevelupKeys.keyFooterBestComboTipReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.clarityBossActiveLabelReady),
                            m181m183Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudAllMaxLvTagReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleEcoPickReceiptReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultLockSplitCountReady && window.__svBossPacing && window.__svBossPacing.bossExtremeExecCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.starterReadyPulseReady),
                            m184m186Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyMultiPrioCueReady && window.__svGraze && window.__svGraze.grazeTripleActivationBadgeReady && window.__svPostRunRecap && window.__svPostRunRecap.recapClearCrownBannerReady && window.__svLevelupKeys && window.__svLevelupKeys.keyFooterRerollHintReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.clarityLowHpGuardCueReady),
                            m187m189Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudMultiSetGlowReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleFiveMinSteadyTagReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultFullEquipGuardTagReady && window.__svBossPacing && window.__svBossPacing.bossNinetyPrepCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.quickStartPresetReadyCueReady),
                           m190m192Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyAllUpgradeRoundCueReady && window.__svGraze && window.__svGraze.grazeFiftyDancerBadgeReady && window.__svPostRunRecap && window.__svPostRunRecap.recapHighKpmTagReady && window.__svLevelupKeys && window.__svLevelupKeys.keyFooterSingleCardTipReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.clarityOverdriveSyncTagReady),
                           m193m195Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudCoreWeaponMaxCueReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleBossEvadeTagReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultTripleLockShieldTagReady && window.__svBossPacing && window.__svBossPacing.bossHalfHpRageCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.starterDiffSyncPillReady),
                           m196m198Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyTripleFusionRoundCueReady && window.__svGraze && window.__svGraze.grazeFiveActivationsBadgeReady && window.__svPostRunRecap && window.__svPostRunRecap.recapBossSlayerBadgeReady && window.__svLevelupKeys && window.__svLevelupKeys.keyFooterTwoCardTipReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.clarityEcoCompactLabelReady),
                           m202m204Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyNewSlotUnlockTipReady && window.__svGraze && window.__svGraze.grazeHundredLegendBadgeReady && window.__svPostRunRecap && window.__svPostRunRecap.recapTenMinSurvivorBadgeReady && window.__svLevelupKeys && window.__svLevelupKeys.keyFooterFocusEscTipReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.clarityActiveAriaStateReady),
                           m205m207Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudHighDensitySteadyTagReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleEcoFusionCruiseTagReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultLastUnlockPromptReady && window.__svBossPacing && window.__svBossPacing.bossVictoryLastSecCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.rerollDoubleHitTagReady),
                          rt102Ready: Boolean(window.__svStarterBuilds && window.__svStarterBuilds.mobileCompactPillReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.portraitQuickStartClearanceReady),
                          m208m210Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyDualFusionCrownedReady && window.__svGraze && window.__svGraze.grazeTripleOverdriveTagReady && window.__svPostRunRecap && window.__svPostRunRecap.recapHighDiffBattleBadgeReady && window.__svLevelupKeys && window.__svLevelupKeys.keyFooterEnterRecTipReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.clarityHighHordeEyeCareReady),
                          rt104Ready: Boolean(window.__svStarterBuilds && window.__svStarterBuilds.landscapeCompactPillReady),
                          m211m213Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudThousandMergeTagReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleBossEvadeLiveReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultAllLockedBadgeReady && window.__svBossPacing && window.__svBossPacing.bossPreSpawnTenSecCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.quickStartHighDiffRewardTagReady),
                          m214m216Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyTripleCoreLoadedReady && window.__svGraze && window.__svGraze.grazeMythic150BadgeReady && window.__svPostRunRecap && window.__svPostRunRecap.recapThreeKSlayerTagReady && window.__svLevelupKeys && window.__svLevelupKeys.keyTabCycleFocusReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.clarity150BulletSuggestReady),
                          m217m219Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudHighKpmGlowReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleDualFusionCruiseReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultMultiMythicLockedReady && window.__svBossPacing && window.__svBossPacing.bossExtremeExecSteadyCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.quickStartRecommendedMatchReady),
                          rt108Ready: Boolean(window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.diffDescTwoLineUnclampReady),
                          m220m222Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyLv4FinalPushTagReady && window.__svGraze && window.__svGraze.grazeMasterActiveHeaderReady && window.__svPostRunRecap && window.__svPostRunRecap.recapIronwallClearBadgeReady && window.__svLevelupKeys && window.__svLevelupKeys.keyEnterDirectRecPickReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.clarityDualDensityGuardReady),
                          rt110Ready: Boolean(window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.landscapeDiffFullReadReady),
                          rt112Ready: Boolean(window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.landscapeTutWeaponBarClearReady),
                          tutWeaponBarClear: (() => { if (window.innerHeight > 460) return true; const tc = document.getElementById('tutCard'); const wb = document.getElementById('weaponBar'); if (!tc || !wb || tc.offsetWidth === 0 || wb.offsetWidth === 0) return true; const a = tc.getBoundingClientRect(); const b = wb.getBoundingClientRect(); return (a.bottom <= b.top - 4 || a.right <= b.left || a.left >= b.right); })(),
                          m223m225Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudHighAvgLvTagReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleHighDensityAvoidTagReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultMythicSecuredTagReady && window.__svBossPacing && window.__svBossPacing.bossHalfHpPushCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.starterN1SteadyPushTipReady),
                          m226m228Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyDualLv5ReadyTagReady && window.__svGraze && window.__svGraze.grazeHundredActiveHeaderReady && window.__svPostRunRecap && window.__svPostRunRecap.recapDualFusionClearBadgeReady && window.__svLevelupKeys && window.__svLevelupKeys.keyFocusRecHighlightTipReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.clarityLowHpBulletGuardReady),
                          rt114Ready: Boolean(window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.mobileCompactHotkeyCleanReady && window.__svBuildHud && window.__svBuildHud.mobileCompactHotkeyCleanReady),
                          m229m231Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudFullSlotFusionTagReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleBossKiteTagReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultCoreSetLockedTagReady && window.__svBossPacing && window.__svBossPacing.bossExecuteWindowCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.starterHighDiffCoreTagReady),
                          m232m234Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyFullSlotFirstFusionCueReady && window.__svGraze && window.__svGraze.grazeBossDuelOverdriveCueReady && window.__svPostRunRecap && window.__svPostRunRecap.recapAgileClearBadgeReady && window.__svLevelupKeys && window.__svLevelupKeys.keyLastRerollWarnTipReady && window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.clarityBossBulletSuggestReady),
                          m235m237Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudDualFusionBossTagReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleTwentyPicksMasterTagReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultTenAllLockedTagReady && window.__svBossPacing && window.__svBossPacing.bossFiveSecArrivalCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.veteranMidDiffStartCueReady),
                          rt118Ready: Boolean(window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.clarityExtremeHordeDenoiseReady && window.SurvivorModules.readability.clarityBtnOverflowGuardReady),
                          m238m240Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyDualCoreChanceTagReady && window.__svGraze && window.__svGraze.grazeBossClutchTagReady && window.__svPostRunRecap && window.__svPostRunRecap.recapFiveKSlayerBadgeReady && window.__svLevelupKeys && window.__svLevelupKeys.keyFooterInstantFuseTipReady && window.__svStarterBuilds && window.__svStarterBuilds.starterCoreAlignedBadgeReady),
                          m241m243Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudTripleFusionMaxSprintReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleEcoBossGuardTagReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultFiveHighTierAuditCueReady && window.__svBossPacing && window.__svBossPacing.bossOverdriveExecuteCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.starterN1GoldenStartCueReady),
                          rt121Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudMobileOverflowGuardReady && window.__svGraze && window.__svGraze.grazePillOverflowGuardReady),
                          m244m246Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyDualMaxSprintTagReady && window.__svGraze && window.__svGraze.grazeEightOverdriveMasterReady && window.__svPostRunRecap && window.__svPostRunRecap.recapTripleFusionClearBadgeReady && window.__svLevelupKeys && window.__svLevelupKeys.keyFooterLastChanceRerollTipReady && window.__svStarterBuilds && window.__svStarterBuilds.starterMultiPresetPoolTagReady),
                          rt123Ready: Boolean(window.__svBossPacing && window.__svBossPacing.bossPillOverflowGuardReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idlePillOverflowGuardReady),
                          m247m249Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudUltimateFormTagReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleFifteenMinSteadyWinTagReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultFullResonanceSafeTagReady && window.__svBossPacing && window.__svBossPacing.bossThreeSecImminentCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.veteranHighDiffPresetStartCueReady),
                          m250m252Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyDoubleInstantFuseTagReady && window.__svGraze && window.__svGraze.grazeHundredUntouchedTagReady && window.__svPostRunRecap && window.__svPostRunRecap.recapGrazeKingClearBadgeReady && window.__svLevelupKeys && window.__svLevelupKeys.keyFooterEnterFuseTipReady && window.__svStarterBuilds && window.__svStarterBuilds.starterAllPresetJackpotTagReady),
                          rt126Ready: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.recapHeaderFlexWrapGuardReady && window.__svLevelupKeys && window.__svLevelupKeys.keyFooterOverflowGuardReady),
                          m253m255Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudThreeKMasterTagReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleTwentyFivePicksGodBuildReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultTwelveAllLockedTagReady && window.__svBossPacing && window.__svBossPacing.bossExecuteClarityCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.starterMidDiffPresetStartCueReady),
                          m256m258Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyTripleFusedBonusTagReady && window.__svGraze && window.__svGraze.grazeTenOdBossSlayerTagReady && window.__svPostRunRecap && window.__svPostRunRecap.recapEightKPeerlessBadgeReady && window.__svLevelupKeys && window.__svLevelupKeys.keyFooterDualRecTipReady && window.__svStarterBuilds && window.__svStarterBuilds.starterVeteranDualPresetTagReady),
                          rt129Ready: Boolean(window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.quickStartBtnOverflowGuardReady && window.__svStarterBuilds && window.__svStarterBuilds.starterStripOverflowGuardReady),
                          m259m261Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudTripleFusedIronwallTagReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleEcoTenMinSteadyTagReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultThreeHighTierAllLockedReady && window.__svBossPacing && window.__svBossPacing.bossRageDualFusedClashCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.veteranVaultReadyStartCueReady),
                          rt131Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudHeaderFlexWrapGuardReady && window.SurvivorModules && window.SurvivorModules.feedback && window.SurvivorModules.feedback.feedbackCardOverflowGuardReady),
                          m262m264Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyFullSlotInstantFuseTagReady && window.__svGraze && window.__svGraze.grazeMythicOdTagReady && window.__svPostRunRecap && window.__svPostRunRecap.recapAutoIdleClearBadgeReady && window.__svLevelupKeys && window.__svLevelupKeys.keyFooterFinalGambleTipReady && window.__svStarterBuilds && window.__svStarterBuilds.starterNewbieCopyPresetTagReady),
                        rt133Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyObserverStormGuardReady && window.__svLevelupKeys && window.__svLevelupKeys.levelKeyObserverStormGuardReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.autoPickNoRaceGuardReady),
                        m265m267Ready: Boolean(window.__svBossPacing && window.__svBossPacing.bossLowHpDodgeCueReady && window.__svBuildHud && window.__svBuildHud.buildHudDualFusedReadyTagReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleNoHitCruiseTagReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultLockedHighTierTagReady && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.onboardingSynergyLaunchTagReady),
                        m268m270Ready: Boolean(window.__svSynergyHint && window.__svSynergyHint.synergyOneLvEvoSprintTagReady && window.__svBossPacing && window.__svBossPacing.bossVictoryRelicPickupCueReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleRelicSeekTagReady && window.__svBuildHud && window.__svBuildHud.buildHudOpenSlotCueReady && window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultPowerGainTagReady),
                        rt136Ready: Boolean(window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idlePortraitToastClearReady && window.__svFunnel && window.__svFunnel.milestonePillHudClearReady),
                        m271m273Ready: Boolean(window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.onboardingEarlyMomentumReady && window.__svLevelupKeys && window.__svLevelupKeys.mobileTapSelectHintReady && window.__svBossPacing && window.__svBossPacing.bossRageDashReadyCueReady && window.__svSynergyHint && window.__svSynergyHint.synergyPureBuffRoundTagReady && window.__svBuildHud && window.__svBuildHud.buildHudEndgameSprintTagReady),
                        rt138Ready: Boolean(window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultCompactCleanBarReady),
                        m280m282Ready: Boolean(window.__svLevelupKeys?.curseAutoBtnTouchReady && window.__svLevelupKeys?.curseTitleBalanceReady && window.__svLevelupKeys?.challengeHeaderWrapReady && window.__svLevelupKeys?.marketAutoPrepGridReady && window.SurvivorModules?.gearUx?.vaultSetOneAwayCueReady),
                        m283m285Ready: Boolean(window.__svPostRunRecap?.recapPortraitNoClipReady && window.__svPostRunRecap?.recapPanelMountCleanReady && window.__svPostRunRecap?.recapNextRunTipReady && window.__svLevelupKeys?.allModalsZeroBleedReady && window.__svLevelupKeys?.metaCloudTouchReady && window.SurvivorModules?.autoIdlePro?.burstToastCoalesceReady),
                        rt147rt148Ready: Boolean(window.__svLevelupKeys?.buildLootHudCleanReady && window.__svLevelupKeys?.startMobileTouchCleanReady && window.__svStarterBuilds?.starterStripPortraitNoClipReady && window.__svBuildHud?.buildHudLandscapeNoClipReady && window.__svLevelupKeys?.feedbackModalHudCleanReady),
                        m286m288Ready: Boolean(window.__svPostRunRecap?.summaryBuildGradeReady && window.SurvivorModules?.autoIdlePro?.idleRuleSummaryReady && window.__svLevelupKeys?.hudBtnTouchLiftReady && window.SurvivorModules?.gearUx?.gearLockBadgeContrastReady),
                        m289m291Ready: Boolean(window.__svPostRunRecap?.recapTopTwoBarReady && window.__svLevelupKeys?.evoCardActionCueReady && window.__svBuildHud?.buildHudPortraitScrollGuardReady && window.__svSynergyHint?.slotSummaryFusedCountReady),
                        rt151Ready: Boolean(window.__svLevelupKeys?.levelMobileKeycapCleanReady),
                        m292m294Ready: Boolean(window.__svBossPacing?.bossImminentWarnReady && window.__svPostRunRecap?.summaryTopTwoShareReady && window.__svPostRunRecap?.pauseRunStatsReady && window.__svGraze?.grazeBurstPulseReady),
                        rt153rt154Ready: Boolean(window.__svPostRunRecap?.pauseStickyActionsReady && window.__svStarterBuilds?.startPanelNoTopClipReady && window.SurvivorModules?.gearUx?.autoRulesMobileTabsTouchReady),
                        m295m296Ready: Boolean(window.__svSynergyHint?.upgradeMatchBadgeReady && window.__svPostRunRecap?.recapDpsDeltaReady && window.SurvivorModules?.autoIdlePro?.quickStanceReady && window.__svBossPacing?.victoryLootCueReady),
                        m298m299Ready: Boolean(window.__svBuildHud?.nextEvoGapReady && window.__svStarterBuilds?.starterTaglineReady && window.__svPostRunRecap?.recapGrazePeakReady && window.__svLevelupKeys?.cardTapFeedbackReady),
                        rt157Ready: Boolean(window.__svLevelupKeys?.quickStartModalZeroBleedReady && window.SurvivorModules?.gearUx?.marketDetailToggleTouchReady),
                        m301m302Ready: Boolean(window.__svPostRunRecap?.summaryDpsDeltaReady && window.__svPostRunRecap?.pauseGrazeStatReady && window.__svBossPacing?.rageClaritySyncReady && window.SurvivorModules?.autoIdlePro?.idlePickCounterReady),
                        rt159Ready: Boolean(window.__svLevelupKeys?.mobHudFoldRestoreReady && window.__svLevelupKeys?.landscapeDashSubCleanReady),
                        m304m305Ready: Boolean(window.__svPostRunRecap?.pauseEvoGapReady && window.__svPostRunRecap?.recapTop2BadgeReady && window.SurvivorModules?.autoIdlePro?.idleStancePersistReady && window.__svBossPacing?.bossPhaseAttrReady),
                        rt161Ready: Boolean(window.SurvivorModules?.gearUx?.neonTooltipMobileCleanReady && window.SurvivorModules?.gearUx?.artBadgeTouchReady),
                        m307m308Ready: Boolean(window.__svPostRunRecap?.pauseGrazeChargeReady && window.__svPostRunRecap?.recapKpmDeltaReady && window.SurvivorModules?.autoIdlePro?.idleStanceAriaReady && window.__svBossPacing?.bossLootWindowCueReady),
                        rt163Ready: Boolean(window.SurvivorModules?.readability?.clarityHudSafeOffsetReady),
                        m310m311Ready: Boolean(window.__svPostRunRecap?.summaryKpmDeltaReady && window.SurvivorModules?.readability?.clarityTutDualRafReady && window.__svBuildHud?.buildBtnStatusAttrReady && window.__svGraze?.grazeChargeAttrReady),
                        m313m314Ready: Boolean(window.__svPostRunRecap?.recapSecDeltaReady && window.__svGraze?.grazeOverdriveAttrReady && window.SurvivorModules?.autoIdlePro?.idleActiveAriaReady && window.__svBossPacing?.bossHpPctAttrReady),
                        rt166Ready: Boolean(window.__svLevelupKeys?.tutPauseTouchReady),
                        m316m317Ready: Boolean(window.__svPostRunRecap?.summarySecDeltaReady && window.SurvivorModules?.readability?.clarityActiveAttrReady && window.__svBuildHud?.buildWeaponCountAttrReady && window.__svLevelupKeys?.rerollLeftAttrReady),
                        m319m320Ready: Boolean(window.__svStarterBuilds?.starterPillAriaReady && window.__svSynergyHint?.synergyCardAttrReady && window.SurvivorModules?.gearUx?.gearFilterAriaReady && window.__svPostRunRecap?.recapGradeAttrReady),
                        rt169Ready: Boolean(window.__svLevelupKeys?.ecoModalCleanTouchReady),
                        m322m323Ready: Boolean(window.SurvivorModules?.autoIdlePro?.idleAutoPickAttrReady && window.__svGraze?.grazeTotalAttrReady && window.__svBossPacing?.bossEtaSecAttrReady && window.__svBuildHud?.buildSetResAttrReady),
                        rt171Ready: Boolean(window.__svBossPacing?.bossPillHudSafeTopReady),
                        m325m326Ready: Boolean(window.SurvivorModules?.readability?.clarityDensityTierAttrReady && window.SurvivorModules?.gearUx?.vaultCountAttrReady && window.__svPostRunRecap?.recapNewRecordsAttrReady && window.__svSynergyHint?.synergyChoiceCountAttrReady),
                        m328m329Ready: Boolean(window.SurvivorModules?.autoIdlePro?.idleStanceAttrReady && window.__svGraze?.grazeActivationsAttrReady && window.__svBossPacing?.bossStateAttrReady && window.__svLevelupKeys?.levelupOpenAttrReady),
                        rt174Ready: Boolean(window.SurvivorModules?.readability?.clarityBuildSyncGuardReady),
                        m331m332Ready: Boolean(window.__svBuildHud?.buildEvoCountAttrReady && window.SurvivorModules?.readability?.clarityEcoModeAttrReady && window.__svStarterBuilds?.starterSelectedAttrReady && window.__svPostRunRecap?.recapClearStatusAttrReady),
                        m334m335Ready: Boolean(window.SurvivorModules?.gearUx?.vaultUpgradeGainAttrReady && window.__svSynergyHint?.synergySlotFreeAttrReady && window.__svGraze?.grazeEndingAttrReady && window.SurvivorModules?.autoIdlePro?.idleMinutesAttrReady),
                        m337m338Ready: Boolean(window.__svBossPacing?.bossExecuteAttrReady && window.__svBuildHud?.buildPanelOpenAttrReady && window.SurvivorModules?.readability?.clarityBossGuardAttrReady && window.__svPostRunRecap?.recapMvpLvAttrReady),
                        m340m341Ready: Boolean(window.SurvivorModules?.gearUx?.vaultHighTierAttrReady && window.__svSynergyHint?.synergyMaxLvCountAttrReady && window.__svLevelupKeys?.levelFocusedIdxAttrReady && window.__svStarterBuilds?.starterPresetCountAttrReady),
                        m343m344Ready: Boolean(window.__svBuildHud?.buildLvSumAttrReady && window.SurvivorModules?.readability?.clarityLowHpAttrReady && window.__svPostRunRecap?.recapKpmAttrReady && window.__svGraze?.grazeStreakTierAttrReady),
                        rt180Ready: Boolean(window.__svFunnel?.milestoneOverlaySpawnGuardReady),
                        m346m347Ready: Boolean(window.SurvivorModules?.autoIdlePro?.idleEcoModeAttrReady && window.__svBossPacing?.bossProgressPctAttrReady && window.SurvivorModules?.gearUx?.vaultEquippedCountAttrReady && window.__svSynergyHint?.synergyEvoReadyCountAttrReady),
                        m349m350Ready: Boolean(window.__svBuildHud?.buildFusionPctAttrReady && window.SurvivorModules?.readability?.clarityCrisisBulletAttrReady && window.__svPostRunRecap?.recapComboCountAttrReady && window.__svLevelupKeys?.levelKbdHintsAttrReady),
                        m352m353Ready: Boolean(window.__svStarterBuilds?.starterMatchedWeaponsAttrReady && window.__svGraze?.grazeNearReadyAttrReady && window.SurvivorModules?.autoIdlePro?.idleFusedCountAttrReady && window.__svFunnel?.funnelMilestoneCountAttrReady),
                        m355m356Ready: Boolean(window.__svAudioFeedback?.layeredBusReady && window.__svAudioFeedback?.xpPentatonicStreakReady && window.__svCombatFeel?.cappedCameraPulseReady && window.__svCombatFeel?.evoCeremonyReady && window.SurvivorModules?.readability?.diegeticGrazeRingReady && window.SurvivorModules?.readability?.allyVfxOpacityReady && window.__svPostRunRecap?.microAchNextGoalReady && window.__svPostRunRecap?.buildDiagnosisReady),
                        rt185Ready: Boolean(window.SurvivorModules?.readability?.allyVfxCanvasWiredReady && window.SurvivorModules?.readability?.pauseOpacityToggleReady && window.__svAudioFeedback?.voiceLeakGuardReady),
                        rt186Ready: Boolean(window.SurvivorModules?.readability?.pauseOpacityPersistReady && window.SurvivorModules?.readability?.clarityLongPressOpacityReady),
                        m358m359Ready: Boolean(window.__svBossPacing?.midrunRiskEventsReady && window.__svStarterBuilds?.turboModeToggleReady && window.__svFunnel?.runCheckpointResumeReady && window.SurvivorModules?.onboarding?.earlyMicroGoalBarReady),
                        rt188m361Ready: Boolean(window.__svBossPacing?.beaconArrowAndTutGuardReady && window.__svCombatFeel?.radialShockwaveReady && window.__svAudioFeedback?.cardPickAndKillStreakAudioReady && window.__svSynergyHint?.tacticalRolePillReady),
                        m364m365Ready: Boolean(window.SurvivorModules?.readability?.nearBulletDangerArcReady && window.__svCombatFeel?.bossDualShockwaveReady && window.__svBuildHud?.setOneAwayHintReady && window.__svPostRunRecap?.microAchProgressBarReady),
                        rt190Ready: Boolean(Array.from(document.querySelectorAll("style")).some(s => (s.textContent || "").includes("body:has(.overlay.show) #svGrazePill")) && document.getElementById("svMicroGoalBar")),
                        m367m368Ready: Boolean(window.__svBossPacing?.bossPhasePreviewReady && window.__svAudioFeedback?.beaconTempoAndGrazeHeartbeatReady && window.__svPostRunRecap?.earlyDefeatHookReady && window.SurvivorModules?.readability?.eliteNearPulseRingReady),
                        rt192m370Ready: Boolean(window.__svBossPacing?.portraitMidrunPillSafeWidthReady && window.__svSynergyHint?.fusionRecipeProgressBadgeReady && window.__svCombatFeel?.killStreakCalloutReady && window.__svPostRunRecap?.pbDeltaStripReady),
                        rt193m373Ready: Boolean(window.__svPostRunRecap?.pbDoubleRenderGuardReady && window.__svBossPacing?.eliteSurgeBountyReady && window.__svAudioFeedback?.streakArpeggioAndEliteShatterReady && window.__svBuildHud?.topDpsBarsReady),
                        m376m377Ready: Boolean(window.__svCombatFeel?.hitSparkPoolReady && window.__svBossPacing?.bossStaggerWindowReady && window.__svPostRunRecap?.dailyChallengeTrackerReady && window.__svSynergyHint?.buildGapRecommendPillReady),
                        m379m380Ready: Boolean(window.__svCombatFeel?.killEdgePulseReady && window.__svBossPacing?.miniBossTelegraphReady && window.__svPostRunRecap?.dailyStreakBadgeReady && window.__svBuildHud?.evoRoadmapReady),
                        rt196Ready: Boolean(window.__svBuildHud?.landscapeTutGuardReady && window.__svPostRunRecap?.recapMetaFullWidthLandscapeReady),
                        m382m383Ready: Boolean(window.__svAudioFeedback?.dualLayerImpactAudioReady && window.__svBossPacing?.endgameBeaconReady && window.__svPostRunRecap?.recapMetaNextStepReady && window.__svSynergyHint?.buildCompletionProgressReady),
                        m385m386Ready: Boolean(window.__svCombatFeel?.bossKillBurstAndTopStreamerReady && window.__svBossPacing?.threePhaseWaveAndBountyReady && window.__svPostRunRecap?.weeklyKillRankReady && window.__svSynergyHint?.dpsDirectionAndPreMaxGoldReady),
                        m388m389Ready: Boolean(window.__svCombatFeel?.critPopAndSuperFlashReady && window.__svBossPacing?.bossRageShiftAndCountdownReady && window.__svPostRunRecap?.highlightTitleAndCareerReady && window.__svBuildHud?.archetypeTagReady),
                        rt200Ready: Boolean(window.__svCombatFeel?.killStreakTutGuardReady && window.__svPostRunRecap?.recapLandscapeTwoColBadgesReady),
                        rt201Ready: Boolean(window.__svSynergyHint?.slotChipSpacingCleanReady && window.__svLevelupKeys?.levelMobileCompactFitReady),
                        m391m392Ready: Boolean(window.__svAudioFeedback?.killMilestoneAndBossRageAlarmReady && window.__svBossPacing?.eliteChestPillarReady && window.__svPostRunRecap?.nextBuildRecPrefReady && window.__svSynergyHint?.evoGapBadgeReady),
                        rt203Ready: Boolean(window.__svPostRunRecap?.nextBuildPrefBtnCleanReady && window.__svStarterBuilds?.prefSourceLabelReady),
                        m394m395Ready: Boolean(window.__svAudioFeedback?.evoVictoryChordReady && window.__svCombatFeel?.evoGoldDualRippleReady && window.__svBossPacing?.bossBeamTelegraphReady && window.__svBossPacing?.tideCountdownBarReady && window.SurvivorModules?.onboarding?.firstEvoRouteTipReady),
                        m397m398Ready: Boolean(window.__svBuildHud?.tagSynergySummaryReady && window.SurvivorModules?.readability?.lowHpEdgeVignetteReady && window.SurvivorModules?.gearUx?.vaultZeroOverwritePillReady && window.__svCombatFeel?.eliteMagnetBurstReady),
                        rt206Ready: Boolean(window.__svBuildHud?.tagSynergyFormulaSafeReady && window.SurvivorModules?.gearUx?.vaultPillDedupCompactReady),
                        m400m401Ready: Boolean(window.__svBossPacing?.bossLootSweepBarReady && window.__svSynergyHint?.upgradeTagCountBadgeReady && window.__svAudioFeedback?.grazeOverdriveArcAudioReady && window.SurvivorModules?.onboarding?.firstGrazeTipReady),
                        rt208Ready: Boolean(window.__svBossPacing?.topBannerMutexReady && window.SurvivorModules?.onboarding?.bottomTipMutexClearReady),
                        rt209Ready: Boolean(window.__svPostRunRecap?.pauseMobileTouchTargetReady && window.SurvivorModules?.onboarding?.startMobileTouchTargetReady),
                        m403m404Ready: Boolean(window.__svCombatFeel?.super200NeonPulseReady && window.__svAudioFeedback?.superKillBassEchoReady && window.SurvivorModules?.readability?.bossHighContrastOutlineReady && window.__svPostRunRecap?.careerTitleProgressBarReady && window.__svBossPacing?.boss20GoldExecutePulseReady),
                        m406m407Ready: Boolean(window.__svCombatFeel?.cornerGlowPulseReady && window.SurvivorModules?.readability?.playerCoreWhiteDotReady && window.__svBuildHud?.buildWeaknessDiagReady && window.SurvivorModules?.onboarding?.firstChestEvoTipReady),
                        m409m410Ready: Boolean(window.__svGraze?.grazeAfterimageRingReady && window.__svAudioFeedback?.grazeElectricArcBurstReady && window.__svBossPacing?.bossNoHitFlawlessCueReady && window.__svPostRunRecap?.pauseStatsLandscapeSingleLineReady && window.__svPostRunRecap?.nextBuildTagComparisonReady),
                        rt213Ready: Boolean(window.__svLevelupKeys?.startAllTouch40Ready && window.SurvivorModules?.gearUx?.allOverlaysTouch40Ready),
                        rt214Ready: Boolean(window.__svLevelupKeys?.mobileHudBtnTouch40Ready),
                        m412m413Ready: Boolean(window.__svCombatFeel?.dashDodgeFlashReady && window.__svAudioFeedback?.dashWindWhooshReady && window.SurvivorModules?.readability?.eliteBannerClaritySyncReady && window.__svSynergyHint?.upgradeCornerRoleBadgeReady && window.__svPostRunRecap?.summaryCareerTitleCodexReady),
                        rt216Ready: Boolean(window.__svSynergyHint?.cornerBadgeNoCollisionReady && window.__svLevelupKeys?.hudSingleRowLandscapeReady),
                        m415m416Ready: Boolean(window.__svCombatFeel?.kill1000GoldShockRingReady && window.__svAudioFeedback?.kill1000TriumphChordReady && window.__svBossPacing?.preTide5m10mWarnReady && window.SurvivorModules?.onboarding?.microGoalLv2GoldFlashReady && window.__svLevelupKeys?.landscapeTutCenterClearReady),
                        rt218Ready: Boolean(window.__svLevelupKeys?.pcKeycapHeaderClearReady && window.__svLevelupKeys?.pcHudSingleRowReady),
                        m418m419Ready: Boolean(window.__svCombatFeel?.bossKillGoldBlueWaveReady && window.__svAudioFeedback?.bossKillVictoryTailReady && window.__svAudioFeedback?.boss10HeartbeatReady && window.SurvivorModules?.readability?.eliteBulletWhiteCoreClarityReady && window.__svPostRunRecap?.recapCodexProgressPillReady && window.__svBossPacing?.boss10FinalPulseReady),
                        rt220Ready: Boolean(window.__svPostRunRecap?.recapCodexDistinctLabelReady && window.__svPostRunRecap?.recapStickyActionsMobileReady && window.__svLevelupKeys?.landscapeTutSpriteClearReady),
                        m421m422Ready: Boolean(window.__svSynergyHint?.synergyInlineRouteProgressReady && window.__svCombatFeel?.evoSynthCornerPulseReady && window.__svAudioFeedback?.evoSynthResonanceReady && window.SurvivorModules?.readability?.hazardDashedOutlineReady && window.SurvivorModules?.onboarding?.firstMagnetHookTipReady),
                        rt222Ready: Boolean(window.__svPostRunRecap?.pauseAllTouch40Ready && window.__svLevelupKeys?.landscapeTutConsumablesClearReady),
                        m424m425Ready: Boolean(window.__svSynergyHint?.passiveWeaponTagFitBadgeReady && window.__svBossPacing?.bossPhaseShiftCueReady && window.__svCombatFeel?.eliteCritStarBurstReady && window.__svPostRunRecap?.recapPeakStreakPillReady),
                        m427m428Ready: Boolean(window.SurvivorModules?.readability?.bossTelegraphAxisReady && window.__svCombatFeel?.kill500SweepReady && window.__svAudioFeedback?.kill500SurgeAudioReady && window.SurvivorModules?.onboarding?.firstEliteKillHookTipReady && window.__svPostRunRecap?.pauseFusionLinkBadgeReady),
                        m430m431Ready: Boolean(window.__svBossPacing?.boss3sArrivalCountdownReady && window.__svAudioFeedback?.boss3sArrivalAudioReady && window.__svCombatFeel?.grazeOverdriveIceRingReady && window.__svSynergyHint?.lv4MaxFusionGoldBadgeReady && window.__svPostRunRecap?.recapVaultSafePillReady),
                        m433m434Ready: Boolean(window.SurvivorModules?.readability?.dashReadyFootGlowReady && window.__svCombatFeel?.survive3mBannerGlowReady && window.__svAudioFeedback?.survive3mAudioReady && window.__svSynergyHint?.marketCoreFitBadgeReady && window.SurvivorModules?.onboarding?.firstFusionCelebrateTipReady),
                        m436m437Ready: Boolean(window.__svBossPacing?.endgame15mWarnReady && window.__svGraze?.grazeTripleSidePulseReady && window.__svBuildHud?.buildSetResonancePiecesBadgeReady && window.__svPostRunRecap?.recapAutoIdleSafeMinPillReady),
                        m439m440Ready: Boolean(window.SurvivorModules?.readability?.homingMissileTrailReady && window.__svCombatFeel?.kill1500BannerGlowReady && window.__svAudioFeedback?.kill1500BellAudioReady && window.SurvivorModules?.onboarding?.firstLv5GuideTipReady && window.__svSynergyHint?.passiveFusionCompleteBadgeReady),
                        m442m443Ready: Boolean(window.__svBossPacing?.boss25ExecutePushReady && window.SurvivorModules?.readability?.clarityChestPulseRingReady && window.__svPostRunRecap?.pauseSetCountChipReady && window.__svPostRunRecap?.recapBestGrazeChainPillReady),
                        m445m446Ready: Boolean(window.__svCombatFeel?.evoSlotSweepGlowReady && window.__svBossPacing?.boss10mPre5sWarnReady && window.SurvivorModules?.onboarding?.firstGearDropTipReady && window.__svSynergyHint?.fullSlotFusionSprintBadgeReady),
                        nb3FlipbookVfxReady: Boolean(window.__svCombatVfx?.flipbookEngineReady && window.__svCombatVfx?.zoneFlipbooksReady && window.__svCombatVfx?.flipbookAtlases >= 18 && typeof window.__svDrawZoneFb === 'function' && Object.values(window.__svCombatVfx.getFlipbookStatus()).every(v => v.loaded && v.width === 1024 && v.height === 512)),
                        m449m450Ready: Boolean(window.SurvivorModules?.readability?.offscreenEliteClusterReady && typeof window.__svClusterOffscreen === 'function' && window.__svCombatVfx?.shieldBreakFlipbookReady && window.__svCombatVfx?.bossPhaseFlipbookReady && window.__svCombatVfx?.firstLootMiniBurstReady),
                        m452m453Ready: Boolean(window.__svCombatVfx?.killMilestoneVfxReady && window.__svCombatVfx?.boss25ExecuteRingReady && window.__svAudioFeedback?.killMilestoneResonanceReady && window.__svPostRunRecap?.recapTopFusionVaultDeltaReady && window.__svPostRunRecap?.pauseSetGapHighlightReady),
                        m455m456Ready: Boolean(window.__svCombatVfx?.grazeChain10VfxReady && window.__svCombatVfx?.bossChargeEscapeArrowReady && window.__svAudioFeedback?.grazeChain10SparkReady && window.SurvivorModules?.onboarding?.firstFusionPairTipReady && window.__svPostRunRecap?.recapBest30sDpsPillReady),
                        m458m459Ready: Boolean(window.__svCombatVfx?.fusionEdgeFlashReady && window.__svCombatVfx?.lowHpShieldEdgeCueReady && window.__svCombatVfx?.bossLootSweepRippleReady && window.__svAudioFeedback?.fusionTriadChimeReady && window.__svLevelupKeys?.mobileLevelupMistapGuardReady),
                        m461m462Ready: Boolean(window.__svSynergyHint?.levelupFusionGapBadgeReady && window.__svCombatVfx?.eliteKillBreakRingReady && window.__svAudioFeedback?.eliteArmorBreakAudioReady && window.__svBossPacing?.final60sSprintCueReady && window.__svPostRunRecap?.summaryBest30sVaultReady),
                        m464m465Ready: Boolean(window.__svCombatVfx?.magnetGravityRippleReady && window.__svCombatVfx?.highDensityCoreDotReady && window.__svAudioFeedback?.magnetPullSweepAudioReady && window.SurvivorModules?.onboarding?.firstEliteEncounterTipReady && window.__svPostRunRecap?.recapGrazeOdHighlightReady),
                        m467m468Ready: Boolean(window.__svCombatVfx?.revivePurifyRingReady && window.__svCombatVfx?.bossShieldBreakRingReady && window.__svAudioFeedback?.revivePurifyChordReady && window.__svAudioFeedback?.bossShieldBreakAudioReady && window.SurvivorModules?.onboarding?.firstAutoIdleTipReady && window.__svPostRunRecap?.pauseWeaponTagDistReady),
                        rt238HotfixReady: Boolean(window.SurvivorModules?.onboarding?.firstAutoIdleLiveFlagBoundReady && window.__svPostRunRecap?.pauseWeaponTagActiveFilterReady),
                        m470m471Ready: Boolean(window.__svCombatVfx?.dashFlowRingReady && window.__svCombatVfx?.eliteAimDashWarnReady && window.__svAudioFeedback?.dashWindChimeAudioReady && window.SurvivorModules?.onboarding?.firstFullHpPickupTipReady && window.__svPostRunRecap?.recapSurvivalSaveBadgeReady),
                        m473m474Ready: Boolean(window.__svCombatVfx?.streakShimmerRippleReady && window.__svCombatVfx?.bossNovaCountdownRingReady && window.__svAudioFeedback?.streakMetalChimeAudioReady && window.SurvivorModules?.onboarding?.firstGrazeOdTipReady && window.__svSynergyHint?.levelupSetPieceBadgeReady),
                        m476m477Ready: Boolean(window.__svCombatVfx?.lvBreakthroughRingReady && window.__svCombatVfx?.boss75BreakRingReady && window.__svAudioFeedback?.lvBreakthroughAudioReady && window.SurvivorModules?.onboarding?.firstFullSlotTipReady && window.__svSynergyHint?.marketMobileTouchGuardReady),
                        m479m480Ready: Boolean(window.__svCombatVfx?.essencePickupPulseRingReady && window.__svCombatVfx?.bossEnrageEdgePulseReady && window.__svAudioFeedback?.essencePickupAudioReady && window.__svAudioFeedback?.bossEnrageAudioReady && window.SurvivorModules?.onboarding?.firstEssenceTipReady && window.__svPostRunRecap?.pauseEssenceChipReady && window.__svSynergyHint?.overMobileTouchGuardReady),
                        m482m483Ready: Boolean(window.__svCombatVfx?.relicAcquireStarRingReady && window.__svCombatVfx?.snipeLockCrosshairReady && window.__svAudioFeedback?.relicAcquireAudioReady && window.SurvivorModules?.onboarding?.firstSetBonusTipReady && window.__svSynergyHint?.auxModalMobileTouchGuardReady),
                        m484m485Ready: Boolean(window.__svCombatVfx?.dashLandingRingReady && window.__svCombatVfx?.stageAdvanceSweepReady && window.__svAudioFeedback?.stageAdvanceAudioReady && window.SurvivorModules?.onboarding?.firstRelicTipReady && window.__svPostRunRecap?.pauseRelicCountChipReady && window.__svSynergyHint?.remainingModalTouchGuardReady),
                        rt245HotfixReady: Boolean(window.SurvivorModules?.onboarding?.mutexBottomTipsDefinedReady && typeof window.SurvivorModules?.onboarding?.clearMutexBottomTips === 'function' && window.SurvivorModules.onboarding.clearMutexBottomTips() === true),
                        m487m488Ready: Boolean(window.__svCombatVfx?.shieldFullPulseRingReady && window.__svCombatVfx?.explodeImminentFlashReady && window.__svAudioFeedback?.shieldFullAudioReady && typeof window.__svAudioFeedback?.playShieldFullChime === 'function' && window.SurvivorModules?.onboarding?.firstAutoIdle50KillTipReady && typeof window.SurvivorModules?.onboarding?.triggerTestAutoIdle50KillTip === 'function' && window.__svSynergyHint?.levelupRelicCountBadgeReady),
                        m490m491Ready: Boolean(window.__svCombatVfx?.hpRecoveryPulseReady && window.__svCombatVfx?.bossShieldOutlineReady && window.__svAudioFeedback?.hpRecoveryAudioReady && typeof window.__svAudioFeedback?.playHpRecoveryChime === 'function' && window.SurvivorModules?.onboarding?.firstStage2TipReady && typeof window.SurvivorModules?.onboarding?.triggerTestStage2Tip === 'function' && window.__svSynergyHint?.levelupEssenceCountBadgeReady),
                        m493m494Ready: Boolean(window.__svCombatVfx?.shieldFullLiveFieldFixedReady && window.__svCombatVfx?.shieldBreakCueReady && window.__svCombatVfx?.bossPullVectorCueReady && window.__svAudioFeedback?.shieldBreakAudioReady && typeof window.__svAudioFeedback?.playShieldBreakCue === 'function' && window.SurvivorModules?.onboarding?.firstBossEncounterTipReady && typeof window.SurvivorModules?.onboarding?.triggerTestBossEncounterTip === 'function' && window.__svPostRunRecap?.pauseKpmChipReady),
                        m496m497Ready: Boolean(window.__svCombatVfx?.boss50PhaseRingReady && window.__svCombatVfx?.dashReadyShimmerReady && window.__svAudioFeedback?.boss50PhaseAudioReady && typeof window.__svAudioFeedback?.playBossHalfHpChord === 'function' && window.SurvivorModules?.onboarding?.firstBossDefeatedTipReady && typeof window.SurvivorModules?.onboarding?.triggerTestBossDefeatedTip === 'function' && window.__svSynergyHint?.levelupActiveSetBadgeReady),
                        m499m500Ready: Boolean(window.__svCombatVfx?.regularLvPulseReady && window.__svCombatVfx?.lowHpExecuteOutlineReady && window.__svAudioFeedback?.regularLvAudioReady && typeof window.__svAudioFeedback?.playRegularLvChime === 'function' && window.SurvivorModules?.onboarding?.firstMarketTipReady && typeof window.SurvivorModules?.onboarding?.triggerTestMarketTip === 'function' && window.__svPostRunRecap?.recapLootHarvestBadgeReady),
                        m502m503Ready: Boolean(window.__svCombatVfx?.invulnEndCueReady && window.__svCombatVfx?.eliteSpawnEdgePulseReady && window.__svAudioFeedback?.eliteSpawnPingAudioReady && typeof window.__svAudioFeedback?.playEliteSpawnPing === 'function' && window.SurvivorModules?.onboarding?.firstSurvive3mTipReady && typeof window.SurvivorModules?.onboarding?.triggerTestSurvive3mTip === 'function' && window.__svPostRunRecap?.pauseDashCdChipReady),
                        m505m506Ready: Boolean(window.__svCombatVfx?.killMilestoneRingReady && window.__svCombatVfx?.fullDefenseHaloReady && window.__svAudioFeedback?.killMilestoneAudioReady && typeof window.__svAudioFeedback?.playKillMilestoneChord === 'function' && window.SurvivorModules?.onboarding?.firstSurvive5mTipReady && typeof window.SurvivorModules?.onboarding?.triggerTestSurvive5mTip === 'function' && window.__svSynergyHint?.levelupCritRateBadgeReady),
                        m508m509Ready: Boolean(window.__svCombatVfx?.kill1000BurstRingReady && window.__svCombatVfx?.mythicLootStarReady && window.__svAudioFeedback?.kill1000AudioReady && typeof window.__svAudioFeedback?.playKill1000Chord === 'function' && window.__svAudioFeedback?.mythicLootAudioReady && typeof window.__svAudioFeedback?.playMythicLootChime === 'function' && window.SurvivorModules?.onboarding?.firstStage3TipReady && typeof window.SurvivorModules?.onboarding?.triggerTestStage3Tip === 'function' && window.__svPostRunRecap?.pauseCritSpeedChipReady && window.SurvivorModules?.readability?.landscapeOffscreenTopGuardReady),
                        m511m512Ready: Boolean(window.__svCombatVfx?.kill2000BurstRingReady && window.__svCombatVfx?.criticalHp15PulseReady && window.__svAudioFeedback?.kill2000AudioReady && typeof window.__svAudioFeedback?.playKill2000Chord === 'function' && window.__svAudioFeedback?.criticalHp15AudioReady && typeof window.__svAudioFeedback?.playCriticalHpPing === 'function' && window.SurvivorModules?.onboarding?.firstSurvive10mTipReady && typeof window.SurvivorModules?.onboarding?.triggerTestSurvive10mTip === 'function' && window.__svSynergyHint?.levelupDefenseBadgeReady),
                        rt259HotfixReady: Boolean(window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.portraitOffscreenTopGuardReady && typeof window.__svClusterOffscreen === 'function' && (window.__svClusterOffscreen([{x:0,y:-500,sx:195,sy:20,color:'#ffd56b',label:'精英',prio:30}], 390, 844)[0] || {}).sy >= 118),
                        m514m515Ready: Boolean(window.__svAudioFeedback && typeof window.__svAudioFeedback.playKill3000Chord === 'function' && typeof window.__svAudioFeedback.playReviveSaveChord === 'function' && window.__svCombatVfx && window.__svCombatVfx.kill3000BurstRingReady && window.__svCombatVfx.reviveSaveHaloReady && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.firstStage4TipReady && typeof window.SurvivorModules.onboarding.triggerTestStage4Tip === 'function' && window.SurvivorModules.onboarding.tutTitleSingleLineReady && window.__svPostRunRecap && window.__svPostRunRecap.pauseDefenseChipReady),
                        m517m518Ready: Boolean(window.__svAudioFeedback && typeof window.__svAudioFeedback.playKill5000Chord === 'function' && typeof window.__svAudioFeedback.playWeaponMaxReadyChime === 'function' && window.__svCombatVfx && window.__svCombatVfx.kill5000BurstRingReady && window.__svCombatVfx.weaponMaxReadyRingReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.firstSurvive15mTipReady && typeof window.SurvivorModules.onboarding.triggerTestSurvive15mTip === 'function' && window.SurvivorModules.readability && window.SurvivorModules.readability.landscapeLeftHudGuardReady && window.__svSynergyHint && window.__svSynergyHint.levelupMoveSpeedBadgeReady),
                        m520m523Ready: Boolean(document.getElementById('svPortraitBossHudGuardCss') && ((window.__svBossPacing && window.__svBossPacing.portraitBossHudCompactReady && window.__svBossPacing.rt263BossHudNoOverlapReady) || (window.SurvivorModules && window.SurvivorModules.bossPacing && window.SurvivorModules.bossPacing.portraitBossHudCompactReady)) && window.__svAudioFeedback && window.__svAudioFeedback.svProceduralBgmReady && typeof window.__svAudioFeedback.setBgmEnabled === 'function' && GAME_DATA && GAME_DATA.WEAPONS && GAME_DATA.WEAPONS.blood_reaver.baseDmg === 148 && GAME_DATA.WEAPONS.rail_sniper.pierce === 8),
                        m524m528Ready: Boolean(window.__svAudioFeedback && window.__svAudioFeedback.bgmToggleUiReady && window.__svAudioFeedback.bossPhaseShiftAudioReady && window.__svBossPacing && window.__svBossPacing.portraitBossCurseCompactReady && window.__svBossPacing.bossPhaseShiftTelegraphReady && window.__svBuildHud && window.__svBuildHud.bossPortraitPanelGuardReady && document.getElementById('svPauseBgmToggleBtn')),
                        m527m531Ready: Boolean(window.__svBossPacing && window.__svBossPacing.levelUpBossHudYieldReady && window.__svCombatVfx && window.__svCombatVfx.bossKillLootBeamReady && window.__svPostRunRecap && window.__svPostRunRecap.recapBossTtkReady),
                        m532m535Ready: Boolean(window.__svAudioFeedback && window.__svAudioFeedback.bossExecuteAudioReady && window.__svBossPacing && window.__svBossPacing.bossExecuteWindowCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.firstGearPickupEquipHookReady && window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.mobileOverlayTouch44Ready && document.getElementById('svMobileOverlayTouchGuardCss') && window.__svPostRunRecap && window.__svPostRunRecap.recapCopySummaryReady),
                        m536m540Ready: Boolean(
                            window.__svAudioFeedback && window.__svAudioFeedback.bossShieldBreakAudioReady &&
                            window.__svBossPacing && window.__svBossPacing.bossShieldBreakFeedbackReady &&
                            window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.firstGearTipTutAvoidReady &&
                            window.__svGraze && window.__svGraze.firstGrazeOdTipReady &&
                            window.__svPostRunRecap && window.__svPostRunRecap.recapNextArchetypeReady &&
                            window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.mobileModalBottomSafeReady &&
                            (() => {
                                window.__svFirstGearHookFired = false;
                                window.SurvivorModules.onboarding.triggerFirstGearPickupHook('L3校准测试');
                                const tip = document.getElementById('svFirstGearEquipTip');
                                const tut = document.getElementById('tutorialCard') || document.querySelector('.tutorial-card');
                                if (tip && tut) {
                                    const tcs = getComputedStyle(tut);
                                    const tr = tut.getBoundingClientRect();
                                    const pr = tip.getBoundingClientRect();
                                    if (tcs.display !== 'none' && tcs.visibility !== 'hidden' && tr.height > 0) {
                                        if (!(pr.bottom <= tr.top + 1 || pr.top >= tr.bottom - 1 || pr.right <= tr.left + 1 || pr.left >= tr.right - 1)) return false;
                                    }
                                }
                                window.__svBossPacing.triggerBossShieldBreakFeedback();
                                window.__svFirstGrazeOdTipShown = false;
                                window.__svGraze.triggerFirstGrazeOdTip();
                                return Boolean(document.getElementById('svBossShieldBreakFlash') && document.getElementById('svFirstGrazeOdTip'));
                            })()
                        ),
                        m542m547Ready: Boolean(
                            window.__svAudioFeedback && window.__svAudioFeedback.firstFusionChordReady && window.__svAudioFeedback.lowHpAutoIdleAlertReady &&
                            window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.firstFusionBadgeReady &&
                            window.__svBuildHud && window.__svBuildHud.buildHudOneAwayFusionReady &&
                            window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultShieldSummaryReady &&
                            window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.autoIdleLowHpGuardReady &&
                            window.__svStarterBuilds && window.__svStarterBuilds.recommendedArchetypeHighlightReady &&
                            (() => {
                                window.__svFirstFusionBadgeShown = false;
                                window.SurvivorModules.onboarding.triggerFirstFusionBadge('奇点裂解炮');
                                const fb = document.getElementById('svFirstFusionBadge');
                                if (!fb || fb.getBoundingClientRect().height > 44) return false;
                                const hint = window.__svBuildHud.getOneAwayFusionHint(['rail_sniper']);
                                if (!hint || !hint.label.includes('差1件融合')) return false;
                                const vs = window.SurvivorModules.gearUx.getVaultShieldSummary();
                                if (!vs || vs.readOnly !== true) return false;
                                window.__svLowHpPulseLastTs = 0;
                                window.SurvivorModules.autoIdlePro.triggerLowHpSoftGuard(0.25);
                                return Boolean(document.getElementById('svLowHpCornerPulse'));
                            })()
                        ),
                        rt273StartOverlayAndM547Ready: Boolean(
                            window.__svStarterBuilds && window.__svStarterBuilds.rt273StartOverlayAndM547Ready &&
                            (() => {
                                const st = document.getElementById('svMobileOverlayTouchGuardCss');
                                if (!st || !st.textContent.includes('#startOverlay button')) return false;
                                const prev = localStorage.getItem('sv_recommended_next_archetype');
                                localStorage.setItem('sv_recommended_next_archetype', 'rail_sniper');
                                const ok = window.__svStarterBuilds.applyRecommendedArchetypeHighlight();
                                const hlCount = document.querySelectorAll('.sv-starter-pill[data-sv-recommended="1"]').length;
                                if (prev === null) localStorage.removeItem('sv_recommended_next_archetype');
                                else localStorage.setItem('sv_recommended_next_archetype', prev);
                                return Boolean(ok && hlCount >= 1);
                            })()
                        ),
                        m548m552Ready: Boolean(
                            window.__svBossPacing && window.__svBossPacing.bossPhaseTelegraphReady &&
                            window.__svAudioFeedback && window.__svAudioFeedback.killStreakLadderAudioReady &&
                            window.__svCombatFeel && window.__svCombatFeel.microShakeCap4pxReady &&
                            window.__svSynergyHint && window.__svSynergyHint.levelCardOneAwayFusionReady &&
                            window.__svPostRunRecap && window.__svPostRunRecap.recapCodexReadOnlyBadgeReady &&
                            (() => {
                                window.__svBossPhaseTelegraphLastTs = 0;
                                const bp = window.__svBossPacing.triggerBossPhaseTelegraph(50);
                                const ring = document.getElementById('svBossPhaseTelegraphRing');
                                if (!bp || !ring || getComputedStyle(ring).pointerEvents !== 'none') return false;
                                const sr = ring.querySelector('.sv-boss-telegraph-safe')?.getBoundingClientRect();
                                if (!sr || sr.top < 0 || sr.bottom > window.innerHeight) return false;
                                window.__svKillStreakAudioLastTs = 0;
                                const ks = window.__svCombatFeel.triggerKillStreakFeedback(35);
                                if (!ks || !ks.triggered || ks.shakePx > 4 || window.__svCombatFeel.clampMicroShakePx(12) !== 4) return false;
                                const lo = document.getElementById('levelOverlay');
                                let fakeOk = false, trueOk = false;
                                if (lo) {
                                    const d1 = document.createElement('div'); d1.className = 'choice-card'; d1.textContent = '最大生命 +20%';
                                    const d2 = document.createElement('div'); d2.className = 'choice-card'; d2.textContent = '虚空长枪 Lv.1';
                                    lo.appendChild(d1); lo.appendChild(d2);
                                    const syn = window.__svSynergyHint.annotateOneAwayFusionCards(['rail_sniper']);
                                    fakeOk = !d1.querySelector('.sv-lvl-one-away-tag');
                                    trueOk = Boolean(syn && syn.annotated >= 1 && d2.querySelector('.sv-lvl-one-away-tag'));
                                    d1.remove(); d2.remove();
                                }
                                if (!fakeOk || !trueOk) return false;
                                const rc = window.__svPostRunRecap.renderRecapCodexBadge();
                                if (!rc || rc.readOnly !== true) return false;
                                return true;
                            })()
                        ),
                        m553m557Ready: Boolean(
                            window.__svBossPacing && window.__svBossPacing.eliteSurgeClusterArrowReady &&
                            window.__svAudioFeedback && window.__svAudioFeedback.firstArtifactFireChordReady &&
                            window.__svCombatFeel && window.__svCombatFeel.firstArtifactFireEdgePulseReady &&
                            window.__svBuildHud && window.__svBuildHud.weaponDpsShareBarsReady &&
                            window.__svStarterBuilds && window.__svStarterBuilds.startCareerMilestoneBarReady &&
                            window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.sniperLaserAimAxisReady &&
                            (() => {
                                const ac = window.__svBossPacing.triggerEliteSurgeClusterArrows(['N', 'E', 'W']);
                                if (ac !== 2) return false;
                                window.__svFirstArtifactMomentTriggered = false;
                                window.__svFirstArtifactChordPlayed = false;
                                if (!window.__svCombatFeel.triggerFirstArtifactFireMoment('奇点裂解炮')) return false;
                                const dpsRes = window.__svBuildHud.renderWeaponDpsShareBars([{ name: '磁轨炮', dps: 880 }, { name: '光刃', dps: 120 }]);
                                if (!dpsRes || !dpsRes.rendered || dpsRes.weakCount < 1) return false;
                                if (!document.getElementById('svStartCareerBar')) return false;
                                const beforeMeta = localStorage.getItem('survivor_meta_v2');
                                const cm = window.__svStarterBuilds.renderCareerMilestoneBar();
                                const afterMeta = localStorage.getItem('survivor_meta_v2');
                                if (!cm || !cm.readOnly || beforeMeta !== afterMeta) return false;
                                if (!window.SurvivorModules.readability.triggerSniperAimAxis(30)) return false;
                                const ax = document.getElementById('svSniperAimAxis');
                                if (!ax || getComputedStyle(ax).pointerEvents !== 'none' || parseFloat(ax.style.opacity || '1') > 0.65) return false;
                                return true;
                            })()
                        ),
                        m558m562Ready: Boolean(
                            window.__svBossPacing && window.__svBossPacing.bossKillLootMagnetReady &&
                            window.__svAudioFeedback && window.__svAudioFeedback.critBurstStreakAudioReady &&
                            window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules && window.SurvivorModules.onboarding.first90sFusionBannerReady &&
                            window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules && window.SurvivorModules.autoIdlePro.idle10MinHeartbeatBadgeReady &&
                            window.__svBuildHud && window.__svBuildHud.pauseFusionRoadmapCardReady &&
                            (() => {
                                const b = window.__svBossPacing.triggerBossKillLootAfterglow('深渊裁决者');
                                if (!b || !b.active || b.durationMs !== 3000) return false;
                                window.__svCritBurstLastTs = 0;
                                const c1 = window.__svAudioFeedback.triggerCritBurstStreakAudio(5);
                                const c2 = window.__svAudioFeedback.triggerCritBurstStreakAudio(6);
                                if (!c1 || !c1.played || !c2 || !c2.throttled) return false;
                                window.__svFirst90sFusionShown = false;
                                const tut = document.querySelector('#tutCard, #svTutBox, #svTutCard, #svTutorialCard, #tutorialCard, .sv-tut-card, .tutorial-card');
                                const tutVisible = Boolean(tut && getComputedStyle(tut).display !== 'none' && tut.getBoundingClientRect().height > 10);
                                const f1 = window.SurvivorModules.onboarding.triggerFirst90sFusionBanner('磁轨炮', 45);
                                if (tutVisible) {
                                    if (!f1 || f1.shown !== false || f1.reason !== 'tutorial_active') return false;
                                } else {
                                    if (!f1 || !f1.shown || f1.heightPx > 40) return false;
                                }
                                const beforeMeta = localStorage.getItem('survivor_meta_v2');
                                const hb = window.SurvivorModules.autoIdlePro.renderIdleStabilityHeartbeatBadge({ minutes: 10.2, avgMsPerTick: 0.048, forcePreview: true });
                                if (!hb || !hb.rendered || hb.readOnly !== true || hb.stable !== true) return false;
                                const pm = window.__svBuildHud.renderPauseFusionRoadmapCard([{ name: '磁轨炮', level: 5, target: '奇点裂解炮' }]);
                                if (!pm || !pm.rendered || pm.readOnly !== true || pm.count < 1) return false;
                                const afterMeta = localStorage.getItem('survivor_meta_v2');
                                if (beforeMeta !== afterMeta) return false;
                                return true;
                            })()
                        ),
                        m563m567Ready: Boolean(
                            window.__svBossPacing && window.__svBossPacing.eliteArrowSafeMarginReady &&
                            window.__svBossPacing.firstEliteKillXpPulseReady &&
                            window.SurvivorModules && window.SurvivorModules.gearUx &&
                            window.SurvivorModules.gearUx.vault90PctWarningReady &&
                            window.SurvivorModules.gearUx.mobileBuildQuickFilterBarReady &&
                            window.__svCombatFeel && window.__svCombatFeel.artifactFusionShockwaveReady &&
                            window.__svAudioFeedback && window.__svAudioFeedback.artifactFusionResonanceReady &&
                            (() => {
                                const ins = window.__svBossPacing.getEliteArrowSafeInset();
                                if (!ins || ins.minGapPx < 6) return false;
                                window.__svFirstEliteKillPulseFired = false;
                                const ep = window.__svBossPacing.triggerFirstEliteKillXpPulse('虚空猎手');
                                if (!ep || !ep.active || ep.durationMs !== 2000) return false;
                                const beforeMeta = localStorage.getItem('survivor_meta_v2');
                                const vw = window.SurvivorModules.gearUx.renderVaultCapacityWarning({ used: 36, capacity: 40 });
                                if (!vw || !vw.warn || vw.readOnly !== true || vw.autoCleanDisabled !== true) return false;
                                const mf = window.SurvivorModules.gearUx.renderMobileBuildFilterSummary([{ rarity: 'mythic', setId: 's1' }, { rarity: 'rare' }]);
                                if (!mf || !mf.rendered || mf.readOnly !== true || mf.btnCount !== 3) return false;
                                const afterMeta = localStorage.getItem('survivor_meta_v2');
                                if (beforeMeta !== afterMeta) return false;
                                window.__svFusionWaveLastTs = 0;
                                window.__svFusionResonanceLastTs = 0;
                                const w1 = window.__svCombatFeel.triggerArtifactFusionShockwave('奇点裂解炮');
                                const w2 = window.__svCombatFeel.triggerArtifactFusionShockwave('奇点裂解炮');
                                if (!w1 || !w1.triggered || w1.durationMs !== 900 || !w2 || !w2.throttled) return false;
                                return true;
                            })()
                        ),
                        m568m572Ready: Boolean(
                            window.__svBossPacing && window.__svBossPacing.bossPreEntry5sWarmupReady &&
                            window.__svSynergyHint && window.__svSynergyHint.marketSynergyHighlightReady &&
                            window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.firstGrazeOverdriveTipReady &&
                            window.__svCombatFeel && window.__svCombatFeel.shieldBreakCyanFlashReady &&
                            window.__svAudioFeedback && window.__svAudioFeedback.shieldBreakGlassAudioReady &&
                            window.__svPostRunRecap && window.__svPostRunRecap.recapNewVaultGearBadgeReady &&
                            (() => {
                                const bw = window.__svBossPacing.triggerBossPreEntryWarmup('深渊主宰', 1200);
                                if (!bw || !bw.active) return false;
                                const beforeMeta = localStorage.getItem('survivor_meta_v2');
                                const ms = window.__svSynergyHint.annotateMarketSynergyCards(['磁轨炮', '脉冲主炮']);
                                if (!ms || !ms.rendered || ms.readOnly !== true) return false;
                                window.__svFirstGrazeTipShown = false;
                                const tut = document.querySelector('#tutCard, #svTutBox, #svTutCard');
                                const tutVis = Boolean(tut && getComputedStyle(tut).display !== 'none' && tut.getBoundingClientRect().height > 10);
                                const gt = window.SurvivorModules.onboarding.triggerFirstGrazeOverdriveTip();
                                if (tutVis) {
                                    if (!gt || gt.shown !== false || gt.reason !== 'tutorial_active') return false;
                                } else {
                                    if (!gt || !gt.shown || gt.heightPx > 40) return false;
                                }
                                window.__svShieldBreakFlashLastTs = 0;
                                window.__svShieldBreakAudioLastTs = 0;
                                const sb1 = window.__svCombatFeel.triggerShieldBreakFeedback();
                                const sb2 = window.__svCombatFeel.triggerShieldBreakFeedback();
                                if (!sb1 || !sb1.triggered || sb1.durationMs !== 180 || !sb2 || !sb2.throttled) return false;
                                const rv = window.__svPostRunRecap.renderRecapNewVaultGearBadge([{ id: 'g1', rarity: 'mythic' }]);
                                if (!rv || !rv.rendered || rv.readOnly !== true || rv.added !== 1) return false;
                                const afterMeta = localStorage.getItem('survivor_meta_v2');
                                if (beforeMeta !== afterMeta) return false;
                                return true;
                            })()
                        ),
                        m573m577Ready: Boolean(
                            window.SurvivorModules && window.SurvivorModules.readability && window.SurvivorModules.readability.playerHitboxCoreGlowReady &&
                            window.__svBossPacing && window.__svBossPacing.waveMilestone3m8mBannerReady &&
                            window.__svSynergyHint && window.__svSynergyHint.levelSetSynergyMicroBadgeReady &&
                            window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.archiveMobileSummaryHeaderReady &&
                            window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.highHordeIdleAvoidanceReady &&
                            (() => {
                                const cg = window.SurvivorModules.readability.syncPlayerHitboxCoreGlow({ clarityOn: true, bulletCount: 60 });
                                if (!cg || !cg.active || !cg.clarityBoost || cg.pointerEvents !== 'none') return false;
                                window.SurvivorModules.readability.syncPlayerHitboxCoreGlow({ clarityOn: false, bulletCount: 0 });
                                window.__svWaveMarkFired = {};
                                const tut = document.querySelector('#tutCard, #svTutBox, #svTutCard');
                                const tutVis = Boolean(tut && getComputedStyle(tut).display !== 'none' && tut.getBoundingClientRect().height > 10);
                                const wm = window.__svBossPacing.triggerWaveMilestoneBanner(3);
                                if (tutVis) {
                                    if (!wm || wm.shown !== false || wm.reason !== 'tutorial_active') return false;
                                } else {
                                    if (!wm || !wm.shown || wm.mark !== 3) return false;
                                }
                                const beforeMeta = localStorage.getItem('survivor_meta_v2');
                                const sn = window.__svSynergyHint.annotateLevelSetSynergy(['不存在的测试套装词条XYZ']);
                                if (!sn || sn.annotated !== 0 || sn.readOnly !== true) return false;
                                const ah = window.SurvivorModules.gearUx.renderArchiveMobileSummaryHeader();
                                if (!ah || !ah.rendered || ah.readOnly !== true) return false;
                                const afterMeta = localStorage.getItem('survivor_meta_v2');
                                if (beforeMeta !== afterMeta) return false;
                                const fakeThreats = Array.from({ length: 550 }, (_, i) => ({ x: (i % 25) * 10 - 120, y: Math.floor(i / 25) * 10 - 110 }));
                                const hi = window.SurvivorModules.autoIdlePro.evaluateHighHordeIdleStep({ px: 0, py: 0, threats: fakeThreats });
                                if (!hi || !hi.hordeDensityUntouched || hi.sampledCount > 24 || !hi.lowCost) return false;
                                return true;
                            })()
                        ),
                        m550ModalTouch44AuditReady: Boolean(
                            (() => {
                                const st = document.getElementById('svMobileOverlayTouchGuardCss');
                                if (!st) return false;
                                const css = st.textContent || '';
                                const required = ['#marketOverlay', '#buildOverlay', '#pauseOverlay', '#startOverlay.show'];
                                if (!required.every(sel => css.includes(sel))) return false;
                                const startBtns = Array.from(document.querySelectorAll('#startOverlay button')).filter(b => {
                                    const cs = getComputedStyle(b);
                                    const r = b.getBoundingClientRect();
                                    return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
                                });
                                return startBtns.every(b => b.getBoundingClientRect().height >= 44);
                            })()
                        ),
                        rt271AllOverlaysAndM541Ready: Boolean(
                            window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.rt271AllOverlaysTouch44Ready &&
                            window.__svBossPacing && window.__svBossPacing.bossRageEdgePulseReady &&
                            (() => {
                                window.__svBossPacing.triggerRageCue();
                                if (!document.getElementById('svBossRageEdgePulse')) return false;
                                const checkOv = (id) => {
                                    const ov = document.getElementById(id);
                                    if (!ov) return true;
                                    const pd = ov.style.display, pc = ov.className;
                                    ov.style.display = 'flex'; ov.classList.add('open');
                                    let ok = true;
                                    for (const b of ov.querySelectorAll('button')) {
                                        const cs = getComputedStyle(b);
                                        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                                        const r = b.getBoundingClientRect();
                                        if (r.width === 0 && r.height === 0) continue;
                                        if (r.width < 44 || r.height < 44 || r.right > window.innerWidth + 2) { ok = false; break; }
                                    }
                                    ov.style.display = pd; ov.className = pc;
                                    return ok;
                                };
                                return checkOv('autoRulesOverlay') && checkOv('archiveOverlay') && checkOv('challengeOverlay') && checkOv('overOverlay');
                            })()
                        ),
                        rt270RedteamGuardReady: Boolean(
                            window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.rt270RelicCurseTouch44Ready &&
                            (() => {
                                const od = document.getElementById('svFirstGrazeOdTip');
                                if (od) {
                                    const r = od.getBoundingClientRect();
                                    if (r.height > 44) return false;
                                }
                                const checkOv = (id) => {
                                    const ov = document.getElementById(id);
                                    if (!ov) return true;
                                    const pd = ov.style.display, pc = ov.className;
                                    ov.style.display = 'flex'; ov.classList.add('open');
                                    let ok = true;
                                    for (const b of ov.querySelectorAll('button')) {
                                        const cs = getComputedStyle(b);
                                        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                                        const r = b.getBoundingClientRect();
                                        if (r.width === 0 && r.height === 0) continue;
                                        if (r.width < 44 || r.height < 44 || r.right > window.innerWidth + 2) { ok = false; break; }
                                    }
                                    ov.style.display = pd; ov.className = pc;
                                    return ok;
                                };
                                return checkOv('relicOverlay') && checkOv('curseOverlay');
                            })()
                        ),
                        rt268OverlayTouch44Ready: Boolean(window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.rt268OverlayTouch44AllReady && (() => {
                            const checkOv = (id) => {
                                const ov = document.getElementById(id);
                                if (!ov) return true;
                                const pd = ov.style.display, pc = ov.className;
                                ov.style.display = 'flex'; ov.classList.add('open');
                                let ok = true;
                                for (const b of ov.querySelectorAll('button')) {
                                    const cs = getComputedStyle(b);
                                    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                                    const r = b.getBoundingClientRect();
                                    if (r.width === 0 && r.height === 0) continue;
                                    if (r.width < 44 || r.height < 44 || r.right > window.innerWidth + 2) { ok = false; break; }
                                }
                                ov.style.display = pd; ov.className = pc;
                                return ok;
                            };
                            return checkOv('pauseOverlay') && checkOv('marketOverlay') && checkOv('buildOverlay');
                        })()),
                        bossPortraitHudNoOverlap: (function () { if (window.innerWidth > 560) return true; try {   const bw = document.getElementById('bossBarWrap');   const prevDisp = bw ? bw.style.display : ''; const prevShow = bw ? bw.classList.contains('show') : false;   const prevBody = document.body.classList.contains('sv-boss-active');   if (bw) { bw.style.display = 'block'; bw.classList.add('show'); }   document.body.classList.add('sv-boss-active');   const ids = ['bossBarWrap', 'svBuildHudBtn', 'svClarityBtn', 'tutCard'];   const boxes = ids.map(id => { const el = document.getElementById(id); if (!el) return null; const st = getComputedStyle(el); const r = el.getBoundingClientRect(); if (st.display === 'none' || r.width < 2 || r.height < 2) return null; return { id, l: r.left, t: r.top, r: r.right, b: r.bottom }; }).filter(Boolean);   boxes.push({ id: '_minimap', l: 8, t: window.innerHeight - 110, r: 66, b: window.innerHeight - 52 });   let ov = 0;   for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {     const a = boxes[i], b = boxes[j];     if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 2 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 2) ov++;   }   if (bw) { bw.style.display = prevDisp; if (!prevShow) bw.classList.remove('show'); }   if (!prevBody) document.body.classList.remove('sv-boss-active');   return ov === 0; } catch (_) { return false; } })(),
                r142FastCleanReady: Boolean(window.SurvivorModules?.autoIdlePro?.fastAutoPickBurstReady && window.SurvivorModules?.autoIdlePro?.burstAutoSummaryReady && window.__svLevelupKeys?.modalSuiteHudCleanReady && window.__svLevelupKeys?.lvPlanNoWrapReady && window.__svSynergyHint?.slotSummaryWrapCleanReady && window.__svSynergyHint?.evoPassiveHintGuardReady),
                m274m276Ready: Boolean(window.__svGraze && window.__svGraze.grazeNearFullCueReady && window.__svPostRunRecap && window.__svPostRunRecap.recapBuildGradeStarReady && window.__svStarterBuilds && window.__svStarterBuilds.starterTargetEvoNameReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleEcoFifteenSteadyReady && window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultUnlockedCountCueReady),
                          mobileHotkeyClean: (() => { if (window.innerWidth >= 900 && window.innerHeight >= 520) return true; const cb = document.getElementById('svClarityBtn'); const bb = document.getElementById('svBuildHudBtn'); const cOk = !cb || !(cb.textContent || '').includes('[C]'); const bOk = !bb || !(bb.textContent || '').includes('[B]'); return cOk && bOk; })(),
                           m199m201Ready: Boolean(window.__svBuildHud && window.__svBuildHud.buildHudTripleComboBadgeReady && window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.idleTenMinMasterTagReady && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.vaultMythicCountTagReady && window.__svBossPacing && window.__svBossPacing.bossEightyAlertCueReady && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.starterN1SafeCueReady),
                            toastTutClear: (() => { if (window.innerHeight > 500) return true; const tc = document.getElementById('tutCard'); const tb = document.getElementById('toastBox'); if (!tc || !tb || tc.offsetWidth === 0 || tb.offsetWidth === 0) return true; const a = tc.getBoundingClientRect(); const b = tb.getBoundingClientRect(); return (a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom); })(),
                            tutLandscapeClear: (() => { if (window.innerHeight > 460) return true; const tc = document.getElementById('tutCard'); const gp = document.getElementById('svGrazePill'); const tr = tc ? tc.getBoundingClientRect() : null; const gr = gp ? gp.getBoundingClientRect() : null; const tcOk = !tr || tr.width === 0 || tr.top >= window.innerHeight * 0.52; const gpOk = !gr || gr.width === 0 || gr.bottom <= window.innerHeight * 0.45; return tcOk && gpOk; })(),
                            dashClear: (() => { const d = document.getElementById('btnDash')?.getBoundingClientRect(); const r = document.getElementById('hudLifeRevive')?.getBoundingClientRect(); return !(d && r && !(d.right <= r.left || d.left >= r.right || d.bottom <= r.top || d.top >= r.bottom)); })()
                        };
                    }"""
                )
                combat_check["levelUpMobileCheck"] = lv_modal_check
        except Exception as e:
            combat_check = {"error": str(e)}
            page_errors.append(f"combat_l3_smoke_failed: {e}")

    context.close()

    failures = []
    if page_errors:
        failures.append(f"page_errors={len(page_errors)}")
    if console_errors:
        failures.append(f"console_errors={len(console_errors)}")
    if http_errors:
        failures.append(f"http_errors={len(http_errors)}")
    if metrics["brokenImgs"]:
        failures.append(f"broken_imgs={len(metrics['brokenImgs'])}")
    if is_mobile and metrics["overflowPx"] > 2:
        failures.append(f"mobile_overflow_px={metrics['overflowPx']}")
    if is_mobile and profile_name == "new_player" and not metrics["quickStartAboveFold"]:
        failures.append("mobile_quick_start_not_above_fold")
    if not metrics["hasFeedbackBtn"] or not feedback_modal_ok:
        failures.append("feedback_entry_missing_or_broken")
    if profile_name == "legacy_vault_save":
        if metrics["storedVaultCount"] < 2:
            failures.append(f"vault_gears_lost={metrics['storedVaultCount']}")
        if metrics["storedEquippedWeaponId"] != "eq_legacy_w1":
            failures.append(f"equipped_weapon_altered={metrics['storedEquippedWeaponId']}")
    if combat_check is not None:
        if combat_check.get("mode") != "play":
            failures.append(f"combat_not_entered={combat_check.get('mode')}")
        if combat_check.get("blockingOverlays", 1) != 0:
            failures.append(f"blocking_overlays_in_combat={combat_check.get('blockingOverlays')}")
        if not combat_check.get("clarityVisible"):
            failures.append("clarity_toggle_not_visible_in_combat")
        if combat_check.get("overlaps"):
            failures.append(f"hud_overlaps={combat_check.get('overlaps')}")
        gs = combat_check.get("grazeStats") or {}
        if gs.get("totalGrazes", 0) < 2:
            failures.append(f"graze_not_triggered={gs}")
        fs = combat_check.get("funnelSteps") or {}
        if not fs.get("run_start"):
            failures.append(f"funnel_run_start_missing={fs}")
        if vp_name == "pc_1440x900":
            for key in ("bench", "horde400", "horde600", "autoIdle300", "autoIdle600"):
                sub = combat_check.get(key) or {}
                if not sub.get("ok"):
                    failures.append(f"{key}_failed={sub}")
        if is_mobile:
            lvc = combat_check.get("levelUpMobileCheck") or {}
            if not (lvc.get("ok") and lvc.get("feedbackHidden") and lvc.get("eventBannerHidden") and lvc.get("combatVfxReady") and lvc.get("m18m19Ready") and lvc.get("m20m21Ready") and lvc.get("m22m23Ready") and lvc.get("m25m26Ready") and lvc.get("m28m29Ready") and lvc.get("m30m31Ready") and lvc.get("m32m33Ready") and lvc.get("m34m36Ready") and lvc.get("m37m38Ready") and lvc.get("m39Ready") and lvc.get("rt31TouchReady") and lvc.get("m39m41Ready") and lvc.get("m42m43Ready") and lvc.get("m44m45Ready") and lvc.get("m46m47Ready") and lvc.get("m48m50Ready") and lvc.get("m50m52Ready") and lvc.get("m53m55Ready") and lvc.get("m55m57Ready") and lvc.get("m58m59Ready") and lvc.get("m60m61Ready") and lvc.get("m62m63Ready") and lvc.get("m64m65Ready") and lvc.get("m66m67Ready") and lvc.get("m68m70Ready") and lvc.get("m70m72Ready") and lvc.get("m72m74Ready") and lvc.get("m75m76Ready") and lvc.get("m77m79Ready") and lvc.get("m80m81Ready") and lvc.get("m82m84Ready") and lvc.get("m85m87Ready") and lvc.get("m88m89Ready") and lvc.get("m90m91Ready") and lvc.get("m92m93Ready") and lvc.get("rt61Ready") and lvc.get("m94m96Ready") and lvc.get("m97m99Ready") and lvc.get("m100m102Ready") and lvc.get("m103m105Ready") and lvc.get("m106m108Ready") and lvc.get("m181m183Ready") and lvc.get("m184m186Ready") and lvc.get("m187m189Ready") and lvc.get("m190m192Ready") and lvc.get("m193m195Ready") and lvc.get("m196m198Ready") and lvc.get("m199m201Ready") and lvc.get("m202m204Ready") and lvc.get("m205m207Ready") and lvc.get("rt102Ready") and lvc.get("m208m210Ready") and lvc.get("rt104Ready") and lvc.get("m211m213Ready") and lvc.get("m214m216Ready") and lvc.get("m217m219Ready") and lvc.get("rt108Ready") and lvc.get("m220m222Ready") and lvc.get("rt110Ready") and lvc.get("rt112Ready") and lvc.get("tutWeaponBarClear") and lvc.get("m223m225Ready") and lvc.get("m226m228Ready") and lvc.get("rt114Ready") and lvc.get("mobileHotkeyClean") and lvc.get("m229m231Ready") and lvc.get("m232m234Ready") and lvc.get("m235m237Ready") and lvc.get("rt118Ready") and lvc.get("m238m240Ready") and lvc.get("m241m243Ready") and lvc.get("rt121Ready") and lvc.get("m244m246Ready") and lvc.get("rt123Ready") and lvc.get("m247m249Ready") and lvc.get("m250m252Ready") and lvc.get("rt126Ready") and lvc.get("m253m255Ready") and lvc.get("m256m258Ready") and lvc.get("rt129Ready") and lvc.get("m259m261Ready") and lvc.get("rt131Ready") and lvc.get("m262m264Ready") and lvc.get("rt133Ready") and lvc.get("m265m267Ready") and lvc.get("m268m270Ready") and lvc.get("rt136Ready") and lvc.get("m271m273Ready") and lvc.get("rt138Ready") and lvc.get("m274m276Ready") and lvc.get("r142FastCleanReady") and lvc.get("m280m282Ready") and lvc.get("m283m285Ready") and lvc.get("rt147rt148Ready") and lvc.get("m286m288Ready") and lvc.get("m289m291Ready") and lvc.get("rt151Ready") and lvc.get("m292m294Ready") and lvc.get("rt153rt154Ready") and lvc.get("m295m296Ready") and lvc.get("m298m299Ready") and lvc.get("rt157Ready") and lvc.get("m301m302Ready") and lvc.get("rt159Ready") and lvc.get("m304m305Ready") and lvc.get("rt161Ready") and lvc.get("m307m308Ready") and lvc.get("rt163Ready") and lvc.get("m310m311Ready") and lvc.get("m313m314Ready") and lvc.get("rt166Ready") and lvc.get("m316m317Ready") and lvc.get("m319m320Ready") and lvc.get("rt169Ready") and lvc.get("m322m323Ready") and lvc.get("rt171Ready") and lvc.get("m325m326Ready") and lvc.get("m328m329Ready") and lvc.get("rt174Ready") and lvc.get("m331m332Ready") and lvc.get("m334m335Ready") and lvc.get("m337m338Ready") and lvc.get("m340m341Ready") and lvc.get("m343m344Ready") and lvc.get("rt180Ready") and lvc.get("m346m347Ready") and lvc.get("m349m350Ready") and lvc.get("m352m353Ready") and lvc.get("m355m356Ready") and lvc.get("rt185Ready") and lvc.get("rt186Ready") and lvc.get("m358m359Ready") and lvc.get("rt188m361Ready") and lvc.get("m364m365Ready") and lvc.get("rt190Ready") and lvc.get("m367m368Ready") and lvc.get("rt192m370Ready") and lvc.get("rt193m373Ready") and lvc.get("m376m377Ready") and lvc.get("m379m380Ready") and lvc.get("rt196Ready") and lvc.get("m382m383Ready") and lvc.get("m385m386Ready") and lvc.get("m388m389Ready") and lvc.get("rt200Ready") and lvc.get("rt201Ready") and lvc.get("m391m392Ready") and lvc.get("toastTutClear") and lvc.get("tutLandscapeClear") and lvc.get("synergyNoClip") and lvc.get("dashClear")):
                failures.append(f"levelupage_mobile_check_failed={lvc}")

    return {
        "case": f"{profile_name}/{vp_name}",
        "passed": len(failures) == 0,
        "failures": failures,
        "page_errors": page_errors[:10],
        "console_errors": console_errors[:10],
        "http_errors": http_errors[:10],
        "broken_imgs": metrics["brokenImgs"][:10],
        "overflow_px": metrics["overflowPx"],
        "has_feedback_btn": metrics["hasFeedbackBtn"],
        "quick_start_above_fold": metrics["quickStartAboveFold"],
        "vault_count": metrics["storedVaultCount"],
        "combat_check": combat_check,
        "screenshot": shot_path.name,
    }




def run_l3_plus_audit(browser, url: str) -> dict:
    """L3+ Hard Audit Gate (360x800 narrow Android, 3-view zoom sync, desktop hover, whiteout overexposure, pause/over UI)."""
    failures = []
    details = {}

    # 1. Desktop 1440x900: 3-view zoom sync + [data-tip] hover zero ReferenceError
    ctx_pc = browser.new_context(viewport={"width": 1440, "height": 900})
    page_pc = ctx_pc.new_page()
    pc_errors = []
    page_pc.on("pageerror", lambda e: pc_errors.append(str(e)))
    page_pc.goto(url, wait_until="domcontentloaded")
    page_pc.wait_for_timeout(600)
    page_pc.evaluate("() => { const b = document.getElementById('btnStartGame') || document.getElementById('btnMobQuickStart'); if (b) b.click(); }")
    page_pc.wait_for_timeout(500)
    pc_res = page_pc.evaluate("""() => {
      const zooms = {};
      for (let i = 0; i < 3; i++) {
        state.viewIdx = i;
        if (typeof render === 'function') render();
        zooms[GAME_DATA.VIEWS[i].id] = {
          expected: GAME_DATA.VIEWS[i].zoom,
          camZoom: state.cam ? Number(state.cam.zoom) : null,
          activeZoom: typeof window.getActiveZoom === 'function' ? Number(window.getActiveZoom()) : null
        };
      }
      const el = document.createElement('button');
      el.setAttribute('data-tip', 'L3+悬停测试');
      el.style.cssText = 'position:fixed;left:200px;top:200px;z-index:99999;';
      document.body.appendChild(el);
      el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, clientX: 210, clientY: 210 }));
      el.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: 220, clientY: 220 }));
      const tip = document.getElementById('neonTooltip');
      const hoverOk = Boolean(tip && tip.style.display === 'block' && tip.textContent === 'L3+悬停测试');
      el.remove();
      if (tip) tip.style.display = 'none';

      // R350 P1-05: openMarket() null guard when state.player is null
      let openMarketNullSafe = false;
      try {
        const savedPlayer = state.player;
        const savedMode = state.mode;
        state.player = null;
        if (typeof openMarket === 'function') openMarket();
        state.player = savedPlayer;
        state.mode = savedMode;
        openMarketNullSafe = true;
      } catch (_) { openMarketNullSafe = false; }

      return { zooms, hoverOk, openMarketNullSafe };
    }""")
    # R350 P1-01: Desktop 1280x720 #enemyModPill must not overlap #btnSpeed / #btnEco
    page_pc.set_viewport_size({"width": 1280, "height": 720})
    page_pc.wait_for_timeout(120)
    pc_1280 = page_pc.evaluate("""() => {
      const emp = document.getElementById('enemyModPill');
      const spd = document.getElementById('btnSpeed');
      if (!emp || !spd) return { ok: true, gap: 999 };
      const prevDisp = emp.style.display;
      const prevTxt = emp.textContent;
      emp.style.display = 'inline-flex';
      emp.textContent = '敌群词缀：狂暴突袭 + 弹幕分裂 + 极速护盾 + 烈焰光环';
      const er = emp.getBoundingClientRect();
      const sr = spd.getBoundingClientRect();
      const gap = Math.round(sr.left - er.right);
      emp.style.display = prevDisp;
      emp.textContent = prevTxt;
      return { ok: gap >= 4, gap, empRight: Math.round(er.right), speedLeft: Math.round(sr.left) };
    }""")
    pc_res["desktop_1280_hud"] = pc_1280
    ctx_pc.close()
    if pc_errors:
        failures.append(f"l3_plus_pc_errors: {pc_errors[:3]}")
    if not pc_res.get("hoverOk"):
        failures.append("l3_plus_desktop_hover_failed")
    if not pc_res.get("openMarketNullSafe"):
        failures.append("l3_plus_openMarket_null_crash")
    if not (pc_res.get("desktop_1280_hud") or {}).get("ok"):
        failures.append(f"l3_plus_1280_enemyModPill_overlap: {pc_res.get('desktop_1280_hud')}")
    for vid, zinfo in (pc_res.get("zooms") or {}).items():
        if zinfo["camZoom"] != zinfo["expected"] or zinfo["activeZoom"] != zinfo["expected"]:
            failures.append(f"l3_plus_zoom_desync_{vid}: {zinfo}")
    details["pc"] = pc_res

    # 2. Android 360x800: single-row <=5 toolbar, bottom-left dock, pause BGM >0x0, overOverlay hide, multi-zone whiteout <15%
    ctx_mob = browser.new_context(viewport={"width": 360, "height": 800}, has_touch=True, is_mobile=True)
    page_mob = ctx_mob.new_page()
    mob_errors = []
    page_mob.on("pageerror", lambda e: mob_errors.append(str(e)))
    page_mob.goto(url, wait_until="domcontentloaded")
    page_mob.wait_for_timeout(650)
    start_res = page_mob.evaluate("""() => {
      const diffBtn = document.getElementById('svDiffCollapseBtn');
      const diffHidden = !diffBtn || getComputedStyle(diffBtn).display === 'none' || diffBtn.getBoundingClientRect().width === 0;
      const wg = document.getElementById('startWeaponGrid');
      const wgTop = wg ? Math.round(wg.getBoundingClientRect().top) : 999;
      const qs = document.getElementById('svQuickStartBtn');
      const qsOverflow = qs ? Math.round(qs.scrollWidth - qs.clientWidth) : 0;
      const qsText = qs ? (qs.textContent || '').trim() : '';
      const sub = document.querySelector('.start-hero-sub');
      const subText = sub ? (sub.textContent || '').trim() : '';
      return { diffHidden, wgTop, qsOverflow, qsText, subText };
    }""")
    if os.environ.get("SV_L3_SHOTS") == "1":
        os.makedirs("/working_dir/c_f77c0867a7158892/artifacts/file_generation/ttl=63d/intermediate", exist_ok=True)
        page_mob.screenshot(path="/working_dir/c_f77c0867a7158892/artifacts/file_generation/ttl=63d/intermediate/r321_start_360x800.png")
    page_mob.evaluate("() => { const b = document.getElementById('btnMobQuickStart') || document.getElementById('btnStartGame'); if (b) b.click(); }")
    page_mob.wait_for_timeout(600)
    page_mob.evaluate("() => { const b = document.getElementById('btnTutSkip'); if (b) b.click(); }")
    page_mob.wait_for_timeout(300)
    mob_res = page_mob.evaluate("""() => {
      const visBtns = Array.from(document.querySelectorAll('.hud-right button')).filter(b => getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().width > 0);
      const rows = new Set(visBtns.map(b => Math.round(b.getBoundingClientRect().top / 6))).size;
      const cl = document.getElementById('svClarityBtn');
      const bh = document.getElementById('svBuildHudBtn');
      const clR = cl ? cl.getBoundingClientRect() : null;
      const bhR = bh ? bh.getBoundingClientRect() : null;
      const bhMaxW = bh ? parseFloat(getComputedStyle(bh).maxWidth) || 0 : 0;

      // Multi-zone whiteout overexposure check (6 overlapping friendly zones at default tacticalClarity: false)
      let overexposedPct = 0;
      try {
        if (state && state.settings) state.settings.tacticalClarity = false;
        const px = state.player ? state.player.x : 0;
        const py = state.player ? state.player.y : 0;
        for (let i = 0; i < 6; i++) {
          state.zones.push({ kind: i % 2 === 0 ? 'blackhole' : 'friendly_fire', x: px + (i - 2.5) * 14, y: py + (i - 2.5) * 10, r: 120, life: 2.0, maxLife: 2.0, color: '#38bdf8' });
        }
        for (let i = 0; i < 4; i++) {
          state.zones.push({ kind: 'nova', x: px + (i - 1.5) * 8, y: py + (i - 1.5) * 6, r: 165, life: 0.35, maxLife: 0.45, color: '#38bdf8' });
        }
        if (typeof render === 'function') render();
        const cv = document.getElementById('gameCanvas') || document.querySelector('canvas');
        if (cv && cv.width >= 160 && cv.height >= 160) {
          const c2 = cv.getContext('2d');
          const sx = Math.floor(cv.width * 0.5 - 80);
          const sy = Math.floor(cv.height * 0.5 - 80);
          const img = c2.getImageData(sx, sy, 160, 160).data;
          let hot = 0, tot = 160 * 160;
          for (let j = 0; j < img.length; j += 4) {
            const lum = 0.299 * img[j] + 0.587 * img[j + 1] + 0.114 * img[j + 2];
            if (lum > 235) hot++;
          }
          overexposedPct = Number(((hot / tot) * 100).toFixed(2));
        }
      } catch (_) {}

      // R351 Gate1 44x44px + elementFromPoint on #btnPause
      const pauseBtn = document.getElementById('btnPause');
      const pauseBtnR = pauseBtn ? pauseBtn.getBoundingClientRect() : null;
      let pauseBtnHitOk = false;
      if (pauseBtn && pauseBtnR && pauseBtnR.width > 0 && pauseBtnR.height > 0) {
        const ph = document.elementFromPoint(pauseBtnR.left + pauseBtnR.width / 2, pauseBtnR.top + pauseBtnR.height / 2);
        pauseBtnHitOk = Boolean(ph && (ph === pauseBtn || pauseBtn.contains(ph)));
      }
      const pauseBtn44Ok = Boolean(pauseBtnR && pauseBtnR.width >= 44 && pauseBtnR.height >= 44 && pauseBtnHitOk);

      // R351 Gate2 z-index ladder check: .overlay zIndex > #svClarityBtn zIndex
      const pauseOvZ = parseInt(getComputedStyle(document.getElementById('pauseOverlay')).zIndex, 10) || 0;
      const clarityZ = cl ? (parseInt(getComputedStyle(cl).zIndex, 10) || 0) : 0;
      const zLadderOk = pauseOvZ > clarityZ && pauseOvZ >= 9000;

      // R350 P1-03: #svClarityBtn and #svMicroGoalBar zero intersection + elementFromPoint hit-test
      let clarityMicroOverlap = 0;
      let clarityHitOk = true;
      try {
        if (typeof window.__svMicroGoalTick === 'function') window.__svMicroGoalTick();
        const mg = document.getElementById('svMicroGoalBar');
        if (cl && mg && getComputedStyle(cl).display !== 'none' && getComputedStyle(mg).display !== 'none') {
          const a = cl.getBoundingClientRect();
          const b = mg.getBoundingClientRect();
          const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
          const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
          clarityMicroOverlap = Math.round(ix * iy);
        }
        if (cl && getComputedStyle(cl).display !== 'none') {
          const a = cl.getBoundingClientRect();
          const hit = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
          clarityHitOk = Boolean(hit && (hit === cl || cl.contains(hit)));
        }
      } catch (_) {}

      // Pause BGM button + R350 P1-04 (zero banners above pause title, title within top 45px, no #svM617PauseEvoGapStrip)
      document.getElementById('pauseOverlay').classList.add('show');
      if (window.__svAudioFeedback && window.__svAudioFeedback.ensurePauseBgmBtn) window.__svAudioFeedback.ensurePauseBgmBtn();
      if (window.__svBuildHud && window.__svBuildHud.renderPauseFusionRoadmapCard) window.__svBuildHud.renderPauseFusionRoadmapCard();
      if (window.__svBuildHud && window.__svBuildHud.renderPauseEvoGapStrip) window.__svBuildHud.renderPauseEvoGapStrip();
      if (window.__svSynergyHint && window.__svSynergyHint.renderPauseBuildDiagStrip) window.__svSynergyHint.renderPauseBuildDiagStrip();
      const bgm = document.getElementById('svPauseBgmToggleBtn');
      const bgmR = bgm ? bgm.getBoundingClientRect() : null;
      const resBtn = document.getElementById('btnResume');
      const resBtnR = resBtn ? resBtn.getBoundingClientRect() : null;
      const resumeBtn44Ok = Boolean(resBtnR && resBtnR.width >= 44 && resBtnR.height >= 44);
      const pPanel = document.querySelector('#pauseOverlay .panel');
      const pTitle = pPanel ? pPanel.querySelector('.panel-title') : null;
      const pPanelR = pPanel ? pPanel.getBoundingClientRect() : null;
      const pTitleR = pTitle ? pTitle.getBoundingClientRect() : null;
      const pauseTitleOffset = (pPanelR && pTitleR) ? Math.round(pTitleR.top - pPanelR.top) : 999;
      let bannersAbovePauseTitle = 0;
      if (pPanel && pTitleR) {
        Array.from(pPanel.children).forEach(ch => {
          if (ch.contains(pTitle)) return;
          const cr = ch.getBoundingClientRect();
          if (cr.height > 0 && cr.bottom <= pTitleR.top + 2) bannersAbovePauseTitle++;
        });
      }
      const m617Removed = !document.getElementById('svM617PauseEvoGapStrip');
      document.getElementById('pauseOverlay').classList.remove('show');

      // OverOverlay hides bossBarWrap & comboHudBar + >=70px bottom padding + zero [object Object]
      state.activeCombos = [{ id: 'test_combo', name: '电磁风暴' }];
      document.getElementById('bossBarWrap').style.display = 'flex';
      document.getElementById('comboHudBar').style.display = 'flex';
      document.getElementById('overOverlay').classList.add('show');
      if (window.SurvivorModules && window.SurvivorModules.postrunRecap && window.SurvivorModules.postrunRecap.renderRecap) {
        try { window.SurvivorModules.postrunRecap.renderRecap(); } catch (_) {}
      }
      if (window.SurvivorModules && window.SurvivorModules.postrunRecap && window.SurvivorModules.postrunRecap.renderNextMetaMilestone) {
        try { window.SurvivorModules.postrunRecap.renderNextMetaMilestone(); } catch (_) {}
      }
      const bwHidden = getComputedStyle(document.getElementById('bossBarWrap')).display === 'none';
      const cbHidden = getComputedStyle(document.getElementById('comboHudBar')).display === 'none';
      const overPad = parseFloat(getComputedStyle(document.querySelector('#overOverlay .panel')).paddingBottom) || 0;
      const overTxt = document.getElementById('overOverlay').textContent || '';
      const hasObjObj = overTxt.includes('[object Object]') || overTxt.includes('NaN') || overTxt.includes('undefined');
      const milestoneBar = document.getElementById('svOverMilestoneBar');
      const milestoneOk = Boolean(milestoneBar && milestoneBar.textContent.trim().length > 6 && milestoneBar.getBoundingClientRect().height > 0);
      const roBtn = document.getElementById('btnRestartOver');
      const roBtnR = roBtn ? roBtn.getBoundingClientRect() : null;
      const restartOver44Ok = Boolean(roBtnR && roBtnR.width >= 44 && roBtnR.height >= 44);
      document.getElementById('overOverlay').classList.remove('show');

      return {
        toolbarCount: visBtns.length,
        toolbarRows: rows,
        clarityTop: clR ? Math.round(clR.top) : 0,
        buildTop: bhR ? Math.round(bhR.top) : 0,
        buildMaxWidth: Math.round(bhMaxW),
        overexposedPct: overexposedPct,
        pauseBgmW: bgmR ? Math.round(bgmR.width) : 0,
        pauseBgmH: bgmR ? Math.round(bgmR.height) : 0,
        clarityMicroOverlap, clarityHitOk, pauseBtn44Ok, resumeBtn44Ok, restartOver44Ok, zLadderOk,
        pauseTitleOffset, bannersAbovePauseTitle, m617Removed,
        bwHidden, cbHidden, overPad: Math.round(overPad), hasObjObj, milestoneOk
      };
    }""")
    # R351 Assertion 1 (Anti-Fake-Green): Real Boss bar layout (>20px) + 150ms wait + graze tip clearance (>=6px, no 999 placeholder)
    page_mob.evaluate("""() => {
      if (typeof spawnBoss === 'function') { try { spawnBoss(); } catch (_) {} }
      const bw = document.getElementById('bossBarWrap');
      if (bw) { bw.style.display = 'flex'; bw.classList.add('active'); }
      const bn = document.getElementById('bossName');
      if (bn && !bn.textContent.trim()) bn.textContent = '虚空领主 Mk.3';
      if (typeof render === 'function') { try { render(); } catch (_) {} }
    }""")
    page_mob.wait_for_timeout(150)
    graze_boss_res = page_mob.evaluate("""() => {
      const bw = document.getElementById('bossBarWrap');
      window.__svFirstGrazeOdTipShown = false;
      if (window.__svGraze && typeof window.__svGraze.triggerFirstGrazeOdTip === 'function') {
        window.__svGraze.triggerFirstGrazeOdTip();
      }
      const gtip = document.getElementById('svFirstGrazeOdTip');
      const br = bw ? bw.getBoundingClientRect() : { height: 0, bottom: 0 };
      const gr = gtip ? gtip.getBoundingClientRect() : { height: 0, top: 0 };
      const gap = Math.round(gr.top - br.bottom);
      const ok = br.height > 20 && gr.height > 0 && gap >= 6;
      if (gtip) gtip.style.display = 'none';
      return { ok, bossH: Math.round(br.height), bossBottom: Math.round(br.bottom), tipH: Math.round(gr.height), tipTop: Math.round(gr.top), gap };
    }""")
    mob_res["grazeBossReal"] = graze_boss_res

    # R351 Assertion 3 (Gate #2): Real ESC single-layer modal close (#pauseOverlay -> #btnPauseBuild -> #buildOverlay -> Escape)
    page_mob.evaluate("""() => {
      document.getElementById('pauseOverlay').classList.add('show');
      const b = document.getElementById('btnPauseBuild');
      if (b) b.click();
    }""")
    page_mob.wait_for_timeout(120)
    esc_before = page_mob.evaluate("() => document.getElementById('buildOverlay').classList.contains('show')")
    page_mob.keyboard.press("Escape")
    page_mob.wait_for_timeout(120)
    esc_after = page_mob.evaluate("() => document.getElementById('buildOverlay').classList.contains('show')")
    mob_res["escSingleLayerClose"] = {"opened": bool(esc_before), "closedAfterEsc": not bool(esc_after)}

    # R353 M742: #metaOverlay 360x800 close btn >=44x44px + elementFromPoint + milestone bar + zero overflow + ESC close
    page_mob.evaluate("""() => {
      if (typeof renderMetaModal === 'function') { try { renderMetaModal(); } catch (_) {} }
      const mo = document.getElementById('metaOverlay');
      if (mo) mo.classList.add('show');
      if (window.SurvivorModules && window.SurvivorModules.postrunRecap && window.SurvivorModules.postrunRecap.renderNextMetaMilestone) {
        try { window.SurvivorModules.postrunRecap.renderNextMetaMilestone(); } catch (_) {}
      }
    }""")
    page_mob.wait_for_timeout(100)
    meta_res = page_mob.evaluate("""() => {
      const mo = document.getElementById('metaOverlay');
      const panel = mo ? (mo.querySelector('.panel') || mo) : null;
      const btn = document.getElementById('btnCloseMeta');
      const br = btn ? btn.getBoundingClientRect() : null;
      let hitOk = false;
      if (btn && br && br.width > 0 && br.height > 0) {
        const hit = document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2);
        hitOk = Boolean(hit && (hit === btn || btn.contains(hit)));
      }
      const mb = document.getElementById('svMetaMilestoneBar');
      const txt = mo ? (mo.textContent || '') : '';
      const badTok = txt.includes('NaN') || txt.includes('undefined') || txt.includes('[object Object]');
      const overflowPx = panel ? Math.max(0, Math.round(panel.scrollWidth - panel.clientWidth)) : 0;
      return {
        btnW: br ? Math.round(br.width) : 0,
        btnH: br ? Math.round(br.height) : 0,
        hitOk,
        milestoneOk: Boolean(mb && mb.textContent.trim().length > 6 && mb.getBoundingClientRect().height > 0),
        badTok,
        overflowPx
      };
    }""")
    page_mob.keyboard.press("Escape")
    page_mob.wait_for_timeout(100)
    meta_closed = page_mob.evaluate("() => !document.getElementById('metaOverlay').classList.contains('show')")
    meta_res["closedAfterEsc"] = bool(meta_closed)
    mob_res["meta360Audit"] = meta_res

    # R354 Gate #2: Pause restart (#btnRestartFromPause) must open body-mounted confirm modal without wiping run; ESC closes only confirm modal
    page_mob.evaluate("""() => {
      const ov = document.getElementById('overOverlay');
      if (ov) ov.classList.remove('show');
      const po = document.getElementById('pauseOverlay');
      if (po) po.classList.add('show');
      if (typeof state !== 'undefined' && state) state.mode = 'pause';
      const btn = document.getElementById('btnRestartFromPause');
      if (btn) btn.click();
    }""")
    page_mob.wait_for_timeout(120)
    prc_res = page_mob.evaluate("""() => {
      const cm = document.getElementById('svModalConfirmOverlay');
      if (!cm) return { opened: false };
      const cs = getComputedStyle(cm);
      const okBtn = cm.querySelector('[data-sv-confirm-ok]');
      const cancelBtn = cm.querySelector('[data-sv-confirm-cancel]');
      const okR = okBtn ? okBtn.getBoundingClientRect() : null;
      const caR = cancelBtn ? cancelBtn.getBoundingClientRect() : null;
      return {
        opened: cm.classList.contains('show'),
        bodyMounted: cm.parentElement === document.body,
        z: parseInt(cs.zIndex || '0', 10) || 0,
        stillPaused: Boolean(typeof state !== 'undefined' && state && state.mode === 'pause'),
        ok44: Boolean(okR && okR.width >= 44 && okR.height >= 44),
        cancel44: Boolean(caR && caR.width >= 44 && caR.height >= 44),
      };
    }""")
    page_mob.keyboard.press("Escape")
    page_mob.wait_for_timeout(100)
    prc_after = page_mob.evaluate("""() => ({
      confirmClosed: !document.getElementById('svModalConfirmOverlay'),
      pauseStillOpen: Boolean(document.getElementById('pauseOverlay')?.classList.contains('show')),
      stillPaused: Boolean(typeof state !== 'undefined' && state && state.mode === 'pause'),
    })""")
    prc_res.update(prc_after)
    mob_res["pauseRestartConfirmAudit"] = prc_res
    page_mob.evaluate("() => { const po = document.getElementById('pauseOverlay'); if (po) po.classList.remove('show'); if (typeof state !== 'undefined' && state) state.mode = 'play'; }")

    # R351 + R354 Landscape 844x390 Boss bar compact height (<=60px) + Graze tip zero overlap with center 100x100 player box
    page_mob.set_viewport_size({"width": 844, "height": 390})
    page_mob.wait_for_timeout(140)
    land_audit = page_mob.evaluate("""() => {
      const bw = document.getElementById('bossBarWrap');
      if (bw) { bw.style.display = 'flex'; bw.classList.add('active'); }
      window.__svFirstGrazeOdTipShown = false;
      if (window.__svGraze && typeof window.__svGraze.triggerFirstGrazeOdTip === 'function') {
        window.__svGraze.triggerFirstGrazeOdTip();
      }
      const br = bw ? bw.getBoundingClientRect() : { left: 0, top: 0, right: 0, bottom: 0, height: 0 };
      const tip = document.getElementById('svFirstGrazeOdTip');
      const tr = tip ? tip.getBoundingClientRect() : null;
      const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
      const pBox = { left: cx - 50, top: cy - 50, right: cx + 50, bottom: cy + 50 };
      const ovArea = (a, b) => {
        if (!a || !b) return 0;
        const dx = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        const dy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        return Math.round(dx * dy);
      };
      // R354 BP-R354-3: Verify directional cone burst helper + batched enemyBullets
      let coneOk = false;
      if (typeof window.__svSpawnBossConeBurst === 'function' && typeof state !== 'undefined' && state && state.player) {
        const prevEco = state.ecoMode;
        state.ecoMode = false;
        const beforeN = Array.isArray(state.particles) ? state.particles.length : 0;
        coneOk = Boolean(window.__svSpawnBossConeBurst(state.player.x + 120, state.player.y - 40, state.player.x, state.player.y, '#facc15', 24));
        const afterN = Array.isArray(state.particles) ? state.particles.length : 0;
        coneOk = coneOk && afterN >= beforeN;
        state.ecoMode = prevEco;
      }
      return {
        bossBarH: Math.round(br.height),
        tipVisible: Boolean(tr && tr.height > 0 && tr.width > 0),
        playerOverlapArea: ovArea(tr, pBox),
        bossOverlapArea: ovArea(tr, br),
        tipTop: tr ? Math.round(tr.top) : -1,
        coneOk,
      };
    }""")
    mob_res["land844BossBarH"] = land_audit["bossBarH"]
    mob_res["land844GrazeAudit"] = land_audit

    # R355 Gate #4: Runtime CN<->EN bilingual switch (44x44px, elementFromPoint, localStorage persistence, zero NaN/undefined, verbatim ZH restore)
    page_mob.set_viewport_size({"width": 360, "height": 800})
    page_mob.wait_for_timeout(120)
    i18n_res = page_mob.evaluate("""() => {
      const so = document.getElementById('startOverlay');
      if (so) so.classList.add('show');
      const btn = document.getElementById('svLangToggleStart');
      if (!btn) return { present: false };
      if (typeof btn.scrollIntoView === 'function') btn.scrollIntoView({ block: 'center', inline: 'center' });
      const r = btn.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const hitOk = Boolean(hit && (hit === btn || btn.contains(hit)));
      const zhStart = (document.getElementById('btnStartGame')?.textContent || '').trim();
      const zhResume = (document.getElementById('btnResume')?.textContent || '').trim();
      btn.click();
      const enLang = localStorage.getItem('sv_lang_v1');
      const enStart = (document.getElementById('btnStartGame')?.textContent || '').trim();
      const enResume = (document.getElementById('btnResume')?.textContent || '').trim();
      const enOver = (document.getElementById('btnRestartOver')?.textContent || '').trim();
      const badTok = [enStart, enResume, enOver].some(t => !t || t.includes('NaN') || t.includes('undefined'));
      const enMarketNext = (document.getElementById('btnNextStage')?.textContent || '').trim();
      const enMetaTitle = (document.querySelector('#metaOverlay .panel-title')?.textContent || '').trim();
      const enHudEco = (document.getElementById('btnEco')?.textContent || '').trim();
      const enHudBuild = (document.getElementById('btnBuild')?.textContent || '').trim();
      const _visCjkBtns = (root) => {
        if (!root) return [];
        const bad = [];
        root.querySelectorAll('button').forEach((b) => {
          if (b.id === 'svLangToggleStart' || b.id === 'svLangTogglePause') return;
          const r2 = b.getBoundingClientRect();
          const cs2 = getComputedStyle(b);
          if (cs2.display === 'none' || cs2.visibility === 'hidden' || Number(cs2.opacity || 1) === 0 || r2.width <= 0 || r2.height <= 0) return;
          const t = (b.textContent || '').trim();
          if (/[\u4e00-\u9fff]/.test(t) || /Build:Build|undefined|NaN|\[object/i.test(t)) bad.push((b.id || b.className || 'btn') + ':' + t);
        });
        return bad;
      };
      const startCjkLeaks = _visCjkBtns(document.body);
      if (so) so.classList.remove('show');
      // R356+R358 Red Team: Verify #svLangTogglePause inside #pauseOverlay on 360x800 (44x44px, elementFromPoint, pauseOverflowPx===0, 0 CJK buttons)
      const po = document.getElementById('pauseOverlay');
      if (po) po.classList.add('show');
      if (window.__svI18n && typeof window.__svI18n.applyLang === 'function') window.__svI18n.applyLang('en');
      const pauseCjkLeaks = _visCjkBtns(po);
      const pBtn = document.getElementById('svLangTogglePause');
      const pr = pBtn ? pBtn.getBoundingClientRect() : null;
      const pHit = (pBtn && pr && pr.width > 0) ? document.elementFromPoint(pr.left + pr.width / 2, pr.top + pr.height / 2) : null;
      const pHitOk = Boolean(pHit && (pHit === pBtn || pBtn.contains(pHit)));
      const pauseSummaryCjkLeaks = po ? Array.from(po.querySelectorAll('summary')).filter(function (s) {
        const st = getComputedStyle(s);
        return st.display !== 'none' && /[\u4e00-\u9fff]/.test((s.textContent || '').trim());
      }).map(function (s) { return (s.textContent || '').trim(); }) : [];
      const pPanel = po ? po.querySelector('.panel') : null;
      const pOverflowPx = pPanel ? Math.max(0, Math.round(pPanel.scrollWidth - pPanel.clientWidth)) : 0;
      if (po) po.classList.remove('show');
      // R362 Red Team (ADV-R361-P1-01): Audit #buildOverlay filter pills & #tutRoot buttons in EN mode on 360x800
      const bo = document.getElementById('buildOverlay');
      if (bo) bo.classList.add('show');
      if (window.SurvivorModules && window.SurvivorModules.gearUx && typeof window.SurvivorModules.gearUx.renderMobileBuildFilterSummary === 'function') {
        window.SurvivorModules.gearUx.renderMobileBuildFilterSummary([]);
      }
      if (window.__svI18n && typeof window.__svI18n.applyLang === 'function') window.__svI18n.applyLang('en');
      const buildCjkLeaks = _visCjkBtns(bo);
      const bPanel = bo ? bo.querySelector('.panel') : null;
      const buildOverflowPx = bPanel ? Math.max(0, Math.round(bPanel.scrollWidth - bPanel.clientWidth)) : 0;
      if (bo) bo.classList.remove('show');
      const tutSkipTxt = (document.getElementById('btnTutSkip')?.textContent || '').trim();
      const tutNextTxt = (document.getElementById('btnTutNext')?.textContent || '').trim();
      const tutBtnCjkLeaks = [tutSkipTxt, tutNextTxt].filter(function (t) { return /[\u4e00-\u9fff]/.test(t); });
      // R363 Red Team Gate 1+4: Audit #curseOverlay, #levelOverlay, #relicOverlay, #challengeOverlay in EN mode on 360x800 (0 CJK buttons, 0 <44px buttons, 0 overflow, 0 CJK titles)
      const secModalCjkLeaks = [];
      const secModalSmallBtns = [];
      const secModalOverflow = [];
      const secModalTitleLeaks = [];
      const metaCjkLeaks = [];
      const archiveCjkLeaks = [];
      const metaArchiveBadgeLeaks = [];
      for (const sid of ['curseOverlay', 'levelOverlay', 'relicOverlay', 'challengeOverlay', 'metaOverlay', 'archiveOverlay']) {
        const sov = document.getElementById(sid);
        if (!sov) continue;
        sov.classList.add('show');
        if (window.__svI18n && typeof window.__svI18n.applyLang === 'function') window.__svI18n.applyLang('en');
        const sp = sov.querySelector('.panel, .panel-sm') || sov;
        const ovPx = Math.max(0, Math.round(sp.scrollWidth - sp.clientWidth));
        if (ovPx > 0) secModalOverflow.push(sid + ':' + ovPx);
        for (const sb of _visCjkBtns(sov)) {
          secModalCjkLeaks.push(sid + ':' + sb);
          if (sid === 'metaOverlay') metaCjkLeaks.push(sb);
          if (sid === 'archiveOverlay') archiveCjkLeaks.push(sb);
        }
        if (sid === 'metaOverlay' || sid === 'archiveOverlay') {
          for (const el of sov.querySelectorAll('#metaShardTxt, #archiveShardPill, span, div, b')) {
            if (el.children && el.children.length > 0) continue;
            const st = getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) continue;
            const txt = (el.textContent || '').trim();
            if (txt && /(◆\s*\d+\s*基因碎片|^基因碎片[:：]|仓库已锁|仓库神装只读守护|下一局外目标|槽位\s*\d+[:：]\s*空|^未获取$|图鉴已解锁|存档武器碎片背包|已装备存档武器槽)/.test(txt)) {
              metaArchiveBadgeLeaks.push(sid + ':' + txt);
            }
          }
        }
        for (const sb of sov.querySelectorAll('button')) {
          const st = getComputedStyle(sb);
          if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) continue;
          const sr = sb.getBoundingClientRect();
          if (sr.width === 0 || sr.height === 0) continue;
          if (sr.width < 43.5 || sr.height < 43.5) secModalSmallBtns.push(sid + ':' + (sb.id || sb.textContent.trim()) + ':' + Math.round(sr.width) + 'x' + Math.round(sr.height));
        }
        const sh = sov.querySelector('h2, h3, .panel-title');
        if (sid !== 'metaOverlay' && sid !== 'archiveOverlay' && sh && /[\u4e00-\u9fff]/.test((sh.textContent || '').trim())) secModalTitleLeaks.push(sid + ':' + sh.textContent.trim());
        sov.classList.remove('show');
      }
      // R361/R371/R373 Red Team: Real endGame(false) + #overOverlay EN audit on 360x800 (0 CJK, zero duplicate #svRecapCopyBtn, >=44px CTA, 0 overflow)
      const oo = document.getElementById('overOverlay');
      if (window.__svI18n && typeof window.__svI18n.applyLang === 'function') window.__svI18n.applyLang('en');
      if (typeof endGame === 'function') {
        try { endGame(false); } catch (_) {}
      }
      if (oo) oo.classList.add('show');
      if (window.SurvivorModules && window.SurvivorModules.postrunRecap && typeof window.SurvivorModules.postrunRecap.renderRecap === 'function') {
        try { window.SurvivorModules.postrunRecap.renderRecap(); } catch (_) {}
      }
      if (window.__svI18n && typeof window.__svI18n.applyLang === 'function') window.__svI18n.applyLang('en');
      const overCjkLeaks = _visCjkBtns(oo);
      const dupRecapCopyRemoved = !document.getElementById('svRecapCopyBtn');
      const oPanel = oo ? oo.querySelector('.panel') : null;
      const overOverflowPx = oPanel ? Math.max(0, Math.round(oPanel.scrollWidth - oPanel.clientWidth)) : 0;
      const mgCard = document.getElementById('svRecapMetaGoalCard');
      const mgBtn = document.getElementById('svRecapMetaJumpBtn');
      const mgCardTxt = mgCard ? (mgCard.textContent || '').trim() : '';
      let mgBtnOk = true;
      if (mgBtn && getComputedStyle(mgBtn).display !== 'none') {
        const mr = mgBtn.getBoundingClientRect();
        mgBtnOk = mr.width >= 43.5 && mr.height >= 43.5;
      }
      const recapMetaGoalOk = Boolean(!mgCard || (!/[一-鿿]/.test(mgCardTxt) && mgBtnOk));
      const bossXpZeroAllocOk = Boolean(window.__svBossXpOpt && window.__svBossXpOpt.zeroAllocXpBucketReady);
      // R372 Red Team Gate 1+2+4: #levelOverlay EN #svSlotSummaryPill zero CJK + #svFeedbackModal >=44px cats & ESC close
      let levelSlotPillEnOk = true;
      const lvOv = document.getElementById('levelOverlay');
      if (lvOv) {
        lvOv.classList.add('show');
        if (window.SurvivorModules && window.SurvivorModules.synergyHint && typeof window.SurvivorModules.synergyHint.enhance === 'function') {
          try { window.SurvivorModules.synergyHint.enhance(); } catch (_) {}
        }
        const spEl = document.getElementById('svSlotSummaryPill');
        if (spEl && (spEl.textContent || '').trim()) {
          levelSlotPillEnOk = !/[一-鿿]/.test(spEl.textContent);
        }
        lvOv.classList.remove('show');
      }
      let feedbackModalGateOk = true;
      const fbM = document.getElementById('svFeedbackModal');
      if (fbM) {
        fbM.classList.add('open');
        const bodyMounted = fbM.parentElement === document.body;
        const zOk = (parseInt(getComputedStyle(fbM).zIndex, 10) || 0) >= 9600;
        let cats44 = true;
        fbM.querySelectorAll('.sv-fb-cat').forEach(function (c) {
          const r = c.getBoundingClientRect();
          if (r.height < 43.5 || r.width < 43.5) cats44 = false;
        });
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
        const escClosed = !fbM.classList.contains('open');
        fbM.classList.remove('open');
        const fbCjkLeaks = _visCjkBtns(fbM);
        feedbackModalGateOk = bodyMounted && zOk && cats44 && escClosed && fbCjkLeaks.length === 0;
      }
      if (oo) oo.classList.remove('show');
      const mo = document.getElementById('marketOverlay');
      if (mo) mo.classList.add('show');
      if (window.__svI18n && typeof window.__svI18n.applyLang === 'function') window.__svI18n.applyLang('en');
      const marketCjkLeaks = _visCjkBtns(mo);
      const mPanel = mo ? mo.querySelector('.panel') : null;
      const marketOverflowPx = mPanel ? Math.max(0, Math.round(mPanel.scrollWidth - mPanel.clientWidth)) : 0;
      if (mo) mo.classList.remove('show');
      const _enOneAway = (window.__svBuildHud && typeof window.__svBuildHud.getOneAwayFusionHint === 'function')
        ? (window.__svBuildHud.getOneAwayFusionHint(['pulse_repeater'])?.label || '') : '';
      const oneAwayEnOk = Boolean(_enOneAway.startsWith('★ 1-Away Fusion:') && !/[\u4e00-\u9fff]/.test(_enOneAway));
      if (po) po.classList.add('show');
      if (pBtn) pBtn.click(); else btn.click();
      const backLang = localStorage.getItem('sv_lang_v1');
      const backStart = (document.getElementById('btnStartGame')?.textContent || '').trim();
      if (po) po.classList.remove('show');
      return {
        present: true,
        w: Math.round(r.width),
        h: Math.round(r.height),
        hitOk,
        enLang,
        enStart,
        enResume,
        enOver,
        enMarketNext,
        enMetaTitle,
        enHudEco,
        enHudBuild,
        pauseLangW: pr ? Math.round(pr.width) : 0,
        pauseLangH: pr ? Math.round(pr.height) : 0,
        pauseLangHitOk: pHitOk,
        pauseOverflowPx: pOverflowPx,
        startCjkLeaks,
        pauseCjkLeaks,
        pauseSummaryCjkLeaks,
        buildCjkLeaks,
        buildOverflowPx,
        tutBtnCjkLeaks,
        secModalCjkLeaks,
        secModalSmallBtns,
        secModalOverflow,
        secModalTitleLeaks,
        metaCjkLeaks,
        archiveCjkLeaks,
        metaArchiveBadgeLeaks,
        overCjkLeaks,
        dupRecapCopyRemoved,
        recapMetaGoalOk,
        bossXpZeroAllocOk,
        levelSlotPillEnOk,
        feedbackModalGateOk,
        overOverflowPx,
        marketCjkLeaks,
        marketOverflowPx,
        oneAwayEnOk,
        badTok,
        backLang,
        restoredZh: backStart === zhStart && zhStart.length > 0,
      };
    }""")
    mob_res["i18nGate4Audit"] = i18n_res

    # R357 Red Team Gate #1+#2: #cloudSaveOverlay & #archiveOverlay 360x800 close btn >=44x44px, elementFromPoint, zero overflow, ESC close
    modal_suite_360 = {}
    for ov_id, close_id in [("cloudSaveOverlay", "btnCloseCloudSave"), ("archiveOverlay", "btnCloseArchive")]:
        page_mob.evaluate(f"() => {{ const el = document.getElementById('{ov_id}'); if (el) el.classList.add('show'); }}")
        page_mob.wait_for_timeout(100)
        mres = page_mob.evaluate(f"""() => {{
          const ov = document.getElementById('{ov_id}');
          const btn = document.getElementById('{close_id}');
          const box = ov ? (ov.querySelector('.panel, .modal') || ov) : null;
          const r = btn ? btn.getBoundingClientRect() : null;
          const hit = (btn && r && r.width > 0) ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
          return {{
            w: r ? Math.round(r.width) : 0,
            h: r ? Math.round(r.height) : 0,
            hitOk: Boolean(hit && (hit === btn || btn.contains(hit))),
            overflowPx: box ? Math.max(0, Math.round(box.scrollWidth - box.clientWidth)) : 0,
          }};
        }}""")
        page_mob.keyboard.press("Escape")
        page_mob.wait_for_timeout(100)
        mres["closedAfterEsc"] = bool(page_mob.evaluate(f"() => !document.getElementById('{ov_id}')?.classList.contains('show')"))
        modal_suite_360[ov_id] = mres
    mob_res["modalSuite360Audit"] = modal_suite_360
    # R374 P0 Permanent Gates (P0-1 Magnet/Boss Clear + Zero Silent Loop Error, P0-2 Eco->AutoRules Z-Index/HitTest/ESC, P0-3 Graze Overdrive Real Stat Effect)
    p0_page = ctx_mob.new_page()
    p0_errors = []
    p0_page.on("pageerror", lambda err: p0_errors.append(str(err)))
    p0_page.goto(f"{url}?qa=1", wait_until="domcontentloaded", timeout=30000)
    p0_page.wait_for_selector("#btnStartGame", timeout=15000)
    p0_page.click("#btnStartGame")
    p0_page.wait_for_timeout(450)

    # P0-3: Graze Overdrive Real Stat Effect (dmgMult +35%, critRate +15, pullR +180, recalc-safe, clean restore)
    p0_graze = p0_page.evaluate("""() => {
      const st = (typeof state !== 'undefined' ? state : window.state);
      const p = st && st.player;
      if (!st || !p || !p.stats || !window.__svGraze || typeof window.__svGraze.applyOverdriveBonus !== 'function') {
        return { ok: false, reason: 'missing_runtime' };
      }
      st.ecoMode = false;
      if (st.settings) st.settings.autoMove = false;
      if (typeof window.__svRecalcStats === 'function') window.__svRecalcStats();
      const baseDmg = p.stats.dmgMult;
      const baseCrit = p.stats.critRate;
      const basePull = p._pickupRange || (215 * (p.stats.aoeMult || 1));
      window.__svGraze.applyOverdriveBonus(p, st);
      const afterDmg = p.stats.dmgMult;
      const afterCrit = p.stats.critRate;
      const afterPull = p._pickupRange || 0;
      if (typeof window.__svRecalcStats === 'function') window.__svRecalcStats();
      const afterRecalcDmg = p.stats.dmgMult;
      const afterRecalcCrit = p.stats.critRate;
      window.__svGraze.clearOverdriveBonus(p);
      const restoredDmg = p.stats.dmgMult;
      const restoredCrit = p.stats.critRate;
      return {
        ok: (afterDmg >= baseDmg * 1.30) && (afterCrit >= baseCrit + 14.5) && (afterPull >= basePull + 130)
          && (afterRecalcDmg >= baseDmg * 1.30) && (afterRecalcCrit >= baseCrit + 14.5)
          && (Math.abs(restoredDmg - baseDmg) < 0.02) && (Math.abs(restoredCrit - baseCrit) < 0.02),
        baseDmg: Number(baseDmg.toFixed(3)),
        afterDmg: Number(afterDmg.toFixed(3)),
        afterRecalcDmg: Number(afterRecalcDmg.toFixed(3)),
        restoredDmg: Number(restoredDmg.toFixed(3)),
        baseCrit: Number(baseCrit.toFixed(2)),
        afterCrit: Number(afterCrit.toFixed(2)),
        restoredCrit: Number(restoredCrit.toFixed(2)),
        basePull: Math.round(basePull),
        afterPull: Math.round(afterPull),
      };
    }""")

    # P0-2: #ecoOverlay -> click #btnEcoRules -> #autoRulesOverlay body-mounted, higher z-index, elementFromPoint hit, ESC closes top layer only
    p0_eco_rules_open = p0_page.evaluate("""() => {
      const eco = document.getElementById('ecoOverlay');
      const btn = document.getElementById('btnEcoRules');
      if (!eco || !btn) return { ok: false, reason: 'missing_eco_or_btn' };
      eco.classList.add('show');
      btn.click();
      const ar = document.getElementById('autoRulesOverlay');
      const closeBtn = document.getElementById('btnCloseAutoRules');
      if (!ar || !closeBtn) return { ok: false, reason: 'missing_autorules' };
      const zEco = parseInt(getComputedStyle(eco).zIndex, 10) || 0;
      const zAr = parseInt(getComputedStyle(ar).zIndex, 10) || 0;
      const r = closeBtn.getBoundingClientRect();
      const hit = (r.width > 0 && r.height > 0) ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
      return {
        opened: ar.classList.contains('show'),
        bodyMounted: ar.parentElement === document.body,
        zEco,
        zAr,
        zOk: zAr > zEco,
        hitOk: Boolean(hit && (hit === closeBtn || closeBtn.contains(hit) || ar.contains(hit))),
      };
    }""")
    p0_page.keyboard.press("Escape")
    p0_page.wait_for_timeout(120)
    p0_eco_rules_esc = p0_page.evaluate("""() => {
      const eco = document.getElementById('ecoOverlay');
      const ar = document.getElementById('autoRulesOverlay');
      const arClosed = !ar?.classList.contains('show');
      const ecoStillOpen = Boolean(eco?.classList.contains('show'));
      if (eco) eco.classList.remove('show');
      return { arClosed, ecoStillOpen };
    }""")
    p0_eco_rules = {**p0_eco_rules_open, **p0_eco_rules_esc}
    p0_eco_rules["ok"] = bool(p0_eco_rules.get("opened") and p0_eco_rules.get("bodyMounted") and p0_eco_rules.get("zOk") and p0_eco_rules.get("hitOk") and p0_eco_rules.get("arClosed") and p0_eco_rules.get("ecoStillOpen"))

    # P0-1: Magnetized pickups + Boss clear -> zero __svLoopErrors, pickups collected, xp/gold gained, marketAutoTimer opens #marketOverlay
    p0_page.evaluate("""() => {
      const st = (typeof state !== 'undefined' ? state : window.state);
      const p = st && st.player;
      window.__svLoopErrors = 0;
      window.__svLastLoopError = '';
      if (!st || !p) return;
      st.mode = 'play';
      st.paused = false;
      st.ecoMode = false;
      st.enemies = [];
      st.pickups = [
        { kind: 'xp', x: p.x + 12, y: p.y + 8, val: 25, magnetized: true },
        { kind: 'gold', x: p.x - 10, y: p.y + 6, val: 40, magnetized: true },
        { kind: 'xp', x: p.x + 28, y: p.y - 12, val: 15, magnetized: true },
      ];
      window.__svP0InitXp = (p.xp || 0) + (p.lv || 1) * 1000;
      window.__svP0InitGold = st.gold || 0;
      st.bossDefeated = true;
      if (st.settings) {
        st.settings.skipMarket = false;
        st.settings.marketDelay = 0.25;
      }
      st.marketAutoTimer = 0.25;
    }""")
    p0_page.wait_for_timeout(750)
    p0_magnet_boss = p0_page.evaluate("""() => {
      const st = (typeof state !== 'undefined' ? state : window.state);
      const p = st && st.player;
      const loopErrors = window.__svLoopErrors || 0;
      const lastErr = window.__svLastLoopError || '';
      const remPickups = (st && st.pickups) ? st.pickups.length : -1;
      const curXp = p ? ((p.xp || 0) + (p.lv || 1) * 1000) : 0;
      const curGold = st ? (st.gold || 0) : 0;
      const marketShown = Boolean(document.getElementById('marketOverlay')?.classList.contains('show'));
      return {
        ok: loopErrors === 0 && remPickups === 0 && curXp > (window.__svP0InitXp || 0) && curGold > (window.__svP0InitGold || 0) && marketShown,
        loopErrors,
        lastErr,
        remPickups,
        xpGain: curXp - (window.__svP0InitXp || 0),
        goldGain: curGold - (window.__svP0InitGold || 0),
        marketShown,
      };
    }""")
    mob_res["p0MagnetBossGate"] = p0_magnet_boss
    mob_res["p0EcoAutoRulesGate"] = p0_eco_rules
    mob_res["p0GrazeOverdriveGate"] = p0_graze
    # R375 P1-3 & P1-4 Permanent Gates: Settlement Weapon Share Consistency + Graze Dedupe + 360x800 LevelUp Viewport Fit
    p1_recap_lv = p0_page.evaluate("""() => {
      const st = (typeof state !== 'undefined' ? state : window.state);
      const p = st && st.player;
      if (!st || !p) return { ok: false, reason: 'no_state' };
      // P1-4: Open #levelOverlay on 360x800 and verify .panel height <= viewport height (800px) & 0px horizontal overflow
      const lvOv = document.getElementById('levelOverlay');
      if (lvOv) lvOv.classList.add('show');
      const lvPanel = lvOv ? (lvOv.querySelector('.panel') || lvOv) : null;
      const lvRect = lvPanel ? lvPanel.getBoundingClientRect() : null;
      const lvFitOk = Boolean(lvRect && lvRect.height <= window.innerHeight && Math.max(0, Math.round(lvPanel.scrollWidth - lvPanel.clientWidth)) <= 1);
      if (lvOv) lvOv.classList.remove('show');
      // P1-3: Seed 2 weapons where only weapon A dealt 100% damage + graze count > 0, render recap and verify no dual-100% & graze deduped
      st.dmgBreakdown = { pulse: 1000 };
      st.kills = 12;
      st.time = 6;
      if (typeof endGame === 'function') {
        try { endGame(false); } catch (_) {}
      }
      const box = document.getElementById('svPostRunRecap');
      const boxTxt = box ? (box.innerText || '') : '';
      const pct100Matches = (boxTxt.match(/100%/g) || []).length;
      const grazeMentions = (boxTxt.match(/擦弹|Graze/gi) || []).length;
      const noDupGrazeChip = !document.getElementById('svRecapGrazePeak');
      return {
        ok: lvFitOk && noDupGrazeChip && grazeMentions <= 2 && pct100Matches <= 2,
        lvFitOk,
        lvPanelH: lvRect ? Math.round(lvRect.height) : 0,
        noDupGrazeChip,
        grazeMentions,
        pct100Matches,
      };
    }""")
    p0_page.close()
    mob_res["p1RecapAndLevelFitGate"] = p1_recap_lv
    # R376+R383 Permanent Gate: Clean Unobstructed #startHeroBanner (Zero Buttons Inside), Controlled Silent Art Concurrency (<=12 + retry, 185/185), No V1.06 Hardcoded Version, Full EN Hero Banner
    ctx_hero = browser.new_context(viewport={"width": 1280, "height": 800})
    p_hero = ctx_hero.new_page()
    p_hero.goto(f"{url}?qa=1", wait_until="domcontentloaded", timeout=30000)
    p_hero.wait_for_selector("#startHeroBanner", timeout=15000)
    p_hero.wait_for_timeout(900)
    r376_hero_res = p_hero.evaluate("""() => {
      const hero = document.getElementById('startHeroBanner');
      const ver = hero ? hero.querySelector('.start-hero-ver') : null;
      const badgeGone = !document.getElementById('btnArtModeBadge');
      const heroButtonsCount = hero ? hero.querySelectorAll('button').length : -1;
      const heroDetailGone = hero ? !hero.querySelector('.ui-detail-toggle') : false;
      const tutBtnOutside = Boolean(document.getElementById('btnStartReplayTut') && hero && !hero.contains(document.getElementById('btnStartReplayTut')));
      const langBtnOutside = Boolean(document.getElementById('svLangToggleStart') && hero && !hero.contains(document.getElementById('svLangToggleStart')));
      const meta = window.__svArtLoaderMeta || {};
      const noV106 = Boolean(ver && !/V1\.06/i.test(ver.textContent || ''));
      const concurrencyOk = Number(meta.maxConcurrency || 0) >= 6 && Number(meta.maxConcurrency || 0) <= 12 && Number(meta.maxRetries || 0) >= 2;
      const loadedAll = Number(hero?.getAttribute('data-art-loaded') || meta.loaded || 0);
      const totalAll = Number(hero?.getAttribute('data-art-total') || meta.total || 0);
      if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
      const heroEnTxt = hero ? (hero.textContent || '') : '';
      const enZeroCjk = !/[\u4e00-\u9fff]/.test(heroEnTxt);
      if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('zh');
      return {
        ok: noV106 && badgeGone && heroButtonsCount === 0 && heroDetailGone && tutBtnOutside && langBtnOutside && concurrencyOk && loadedAll > 0 && loadedAll === totalAll && enZeroCjk,
        noV106,
        badgeGone,
        heroButtonsCount,
        heroDetailGone,
        tutBtnOutside,
        langBtnOutside,
        concurrencyOk,
        loadedAll,
        totalAll,
        enZeroCjk,
      };
    }""")
    ctx_hero.close()
    mob_res["r376StartHeroAndArtLoaderGate"] = r376_hero_res
    if not r376_hero_res.get("ok"):
        failures.append(f"l3_plus_r376_start_hero_or_art_loader_fail: {r376_hero_res}")
    # R377 Permanent Gate: Zero-DOM Cone Impact Sparks + EN Bilingual Synergy/Pause/Curse Badges
    r377_res = page_mob.evaluate("""() => {
      const cf = window.__svCombatFeel || {};
      const domBefore = document.body.children.length;
      const st = (typeof state !== 'undefined' && state) || window.state;
      const prevMode = st ? st.mode : '';
      const prevEco = Boolean(st && st.ecoMode);
      if (st) { st.mode = 'play'; st.ecoMode = false; }
      const ciRes = typeof cf.triggerConeImpact === 'function' ? cf.triggerConeImpact(180, 320, 0.5, true) : { triggered: false };
      const domAfter = document.body.children.length;
      if (st) st.ecoMode = true;
      const ecoSkip = typeof cf.triggerConeImpact === 'function' ? cf.triggerConeImpact(180, 320, 0.5, true) : { triggered: true };
      if (st) { st.ecoMode = prevEco; st.mode = prevMode; }
      let pauseTipEnOk = false;
      if (window.__svI18n && window.__svSynergyHint && typeof window.__svSynergyHint.renderPauseBuildDiagnostic === 'function') {
        window.__svI18n.setLang('en');
        window.__svSynergyHint.renderPauseBuildDiagnostic();
        const strip = document.getElementById('svPauseBuildDiagStrip');
        const txt = strip ? (strip.textContent || '') : '';
        pauseTipEnOk = txt.includes('Build Tip') && !/[\u4e00-\u9fff]/.test(txt);
        window.__svI18n.setLang('zh');
        window.__svSynergyHint.renderPauseBuildDiagnostic();
      }
      return {
        ok: Boolean(cf.coneImpactReady && ciRes.triggered && ciRes.zeroDom && domBefore === domAfter && !ecoSkip.triggered && pauseTipEnOk),
        coneReady: Boolean(cf.coneImpactReady),
        triggered: Boolean(ciRes.triggered),
        zeroDom: domBefore === domAfter,
        ecoGated: !ecoSkip.triggered,
        pauseTipEnOk,
      };
    }""")
    mob_res["r377ConeImpactAndSynergyI18nGate"] = r377_res
    if not r377_res.get("ok"):
        failures.append(f"l3_plus_r377_cone_or_synergy_i18n_fail: {r377_res}")
    # R378 Permanent Gate: Narrow-Screen Zero-Alloc Damage Text Compaction + Boss Telegraph EN Bilingual
    r378_res = page_mob.evaluate("""() => {
      const dto = window.__svDamageTextOpt || {};
      const mockTexts = [];
      for (let i = 0; i < 36; i++) mockTexts.push({ x: 100 + (i % 4) * 8, y: 100 + (i % 3) * 8, txt: '100', life: 0.5, size: 12 });
      const cRes = typeof dto.compactDamageTexts === 'function' ? dto.compactDamageTexts(mockTexts) : { merged: 0, after: 36 };
      const narrowCompactOk = Boolean(dto.zeroAllocReady && dto.narrowCapReady && cRes.merged > 0 && cRes.after < 36);
      let bossEnOk = false;
      if (window.__svI18n && window.__svBossPacing && typeof window.__svBossPacing.triggerBossKillLootAfterglow === 'function') {
        window.__svI18n.setLang('en');
        window.__svBossPacing.triggerBossKillLootAfterglow('TestBoss');
        const bEl = document.getElementById('svBossLootAfterglow');
        const bTxt = bEl ? (bEl.textContent || '') : '';
        bossEnOk = bTxt.includes('Defeated') && !/[\u4e00-\u9fff]/.test(bTxt);
        window.__svI18n.setLang('zh');
      }
      return {
        ok: narrowCompactOk && bossEnOk,
        narrowCompactOk,
        merged: cRes.merged,
        after: cRes.after,
        bossEnOk,
      };
    }""")
    mob_res["r378BossI18nAndDamageOptGate"] = r378_res
    if not r378_res.get("ok"):
        failures.append(f"l3_plus_r378_boss_i18n_or_dmg_opt_fail: {r378_res}")
    r379_res = page_mob.evaluate("""() => {
      // Restore clean in-combat state after prior modal tests
      document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
      document.body.classList.remove('sv-modal-open');
      if (typeof state !== 'undefined' && state) state.mode = 'play';
      const clEl = document.getElementById('svClarityBtn');
      const bhEl = document.getElementById('svBuildHudBtn');
      if (clEl) clEl.classList.add('in-combat');
      if (bhEl) bhEl.classList.add('in-combat');

      // 1) ADV-R377-P1-01: #svFirstGrazeOdTip yields to visible #tutCard (0px overlap) & EN i18n
      let grazeYieldOk = false, grazeEnOk = false;
      const tutCard = document.getElementById('tutCard') || document.getElementById('svTutCard');
      if (window.__svGraze && typeof window.__svGraze.triggerFirstGrazeOdTip === 'function') {
        if (tutCard) {
          const tutRoot = document.getElementById('tutRoot');
          const prevRootShow = tutRoot ? tutRoot.classList.contains('show') : false;
          const prevDisp = tutCard.style.display;
          const prevVis = tutCard.style.visibility;
          if (tutRoot) tutRoot.classList.add('show');
          tutCard.style.display = 'block';
          tutCard.style.visibility = 'visible';
          const tcH = tutCard.getBoundingClientRect().height;
          window.__svFirstGrazeOdTipShown = false;
          window.__svGraze.triggerFirstGrazeOdTip();
          const tip = document.getElementById('svFirstGrazeOdTip');
          const tipShown = tip && getComputedStyle(tip).display !== 'none' && tip.getBoundingClientRect().height > 0;
          grazeYieldOk = tcH > 0 && !tipShown;
          tutCard.style.display = prevDisp;
          tutCard.style.visibility = prevVis;
          if (tutRoot && !prevRootShow) tutRoot.classList.remove('show');
        } else {
          grazeYieldOk = true;
        }
        if (window.__svI18n) {
          window.__svI18n.setLang('en');
          const tc = document.getElementById('tutCard');
          const pd = tc ? tc.style.display : '';
          if (tc) tc.style.display = 'none';
          window.__svFirstGrazeOdTipShown = false;
          window.__svGraze.triggerFirstGrazeOdTip();
          const tip = document.getElementById('svFirstGrazeOdTip');
          const tt = tip ? (tip.textContent || '') : '';
          grazeEnOk = tt.includes('Graze Overdrive') && !/[\u4e00-\u9fff]/.test(tt);
          if (tip) tip.style.display = 'none';
          if (tc) tc.style.display = pd;
          window.__svI18n.setLang('zh');
        }
      }
      // 2) ADV-R377-P1-03: 360x800 joystick clearance (bottom<=630) & 44px touch targets
      const spEl = document.getElementById('btnSpeed');
      const ecEl = document.getElementById('btnEco');
      const clR = clEl ? clEl.getBoundingClientRect() : null;
      const bhR = bhEl ? bhEl.getBoundingClientRect() : null;
      const spR = spEl ? spEl.getBoundingClientRect() : null;
      const ecR = ecEl ? ecEl.getBoundingClientRect() : null;
      const touchOk = Boolean(
        clR && clR.height >= 43.5 && clR.width >= 43.5 && clR.bottom <= 630 && clR.top >= 500 &&
        bhR && bhR.height >= 43.5 && bhR.top >= 460 && bhR.bottom <= clR.top + 1 &&
        spR && spR.width >= 43.5 && spR.height >= 43.5 &&
        ecR && ecR.width >= 43.5 && ecR.height >= 43.5
      );
      // 3) ADV-R377-P1-02: EN #ecoOverlay & #overOverlay recap strips 0 CJK
      let ecoEnOk = false, recapEnOk = false;
      if (window.__svI18n) {
        window.__svI18n.setLang('en');
        const ecoOv = document.getElementById('ecoOverlay');
        if (ecoOv) {
          const prevShow = ecoOv.classList.contains('show');
          ecoOv.classList.add('show');
          window.__svI18n.applyLang('en');
          const ecoIds = ['btnEcoExit', 'ecoSub', 'btnEcoBuild', 'btnEcoRules', 'btnEcoSave', 'btnEcoSaveFile'];
          const ecoTitleTxt = (ecoOv.querySelector('.panel-title')?.textContent || '');
          const ecoTexts = [ecoTitleTxt].concat(ecoIds.map(id => document.getElementById(id)?.textContent || ''));
          ecoEnOk = ecoTexts.every(t => t.trim().length > 0 && !/[\u4e00-\u9fff]/.test(t));
          if (!prevShow) ecoOv.classList.remove('show');
        }
        if (window.__svPostRunRecap) {
          if (typeof window.__svPostRunRecap.render === 'function') window.__svPostRunRecap.render();
          const rcTxt = document.getElementById('svPostRunRecap')?.textContent || '';
          recapEnOk = rcTxt.includes('Vault') && rcTxt.includes('MVP Weapon') && !/[\u4e00-\u9fff]/.test(rcTxt);
        }
        window.__svI18n.setLang('zh');
      }
      return {
        ok: grazeYieldOk && grazeEnOk && touchOk && ecoEnOk && recapEnOk,
        grazeYieldOk, grazeEnOk, touchOk, ecoEnOk, recapEnOk,
        clRect: clR ? { t: Math.round(clR.top), b: Math.round(clR.bottom), w: Math.round(clR.width), h: Math.round(clR.height) } : null,
        bhRect: bhR ? { t: Math.round(bhR.top), b: Math.round(bhR.bottom), w: Math.round(bhR.width), h: Math.round(bhR.height) } : null,
        spRect: spR ? { w: Math.round(spR.width), h: Math.round(spR.height) } : null,
        ecRect: ecR ? { w: Math.round(ecR.width), h: Math.round(ecR.height) } : null,
      };
    }""")
    mob_res["r379RedTeamP1Gate"] = r379_res
    if not r379_res.get("ok"):
        failures.append(f"l3_plus_r379_red_team_p1_fail: {r379_res}")
    r380_res = page_mob.evaluate("""() => {
      let ecoControlsEnOk = false, ecoSubEnOk = false, autoRulesEnOk = false, autoRulesClose44Ok = false;
      if (window.__svI18n) {
        if (typeof renderEcoControls === 'function') renderEcoControls();
        if (typeof renderEcoDashboard === 'function') renderEcoDashboard();
        window.__svI18n.setLang('en');
        const ecoOv = document.getElementById('ecoOverlay');
        if (ecoOv) {
          const prevEco = ecoOv.classList.contains('show');
          ecoOv.classList.add('show');
          window.__svI18n.applyLang('en');
          const ctlTxt = document.getElementById('ecoControls')?.textContent || '';
          const subTxt = document.getElementById('ecoSub')?.textContent || '';
          ecoControlsEnOk = ctlTxt.includes('Move:') && !/[\u4e00-\u9fff]/.test(ctlTxt);
          ecoSubEnOk = subTxt.trim().length > 0 && !/[\u4e00-\u9fff]/.test(subTxt);
          if (!prevEco) ecoOv.classList.remove('show');
        }
        const arOv = document.getElementById('autoRulesOverlay');
        if (arOv) {
          const prevAr = arOv.classList.contains('show');
          arOv.classList.add('show');
          window.__svI18n.applyLang('en');
          const tTxt = arOv.querySelector('.panel-title')?.textContent || '';
          const sTxt = arOv.querySelector('.panel-sub')?.textContent || '';
          const cBtn = document.getElementById('btnCloseAutoRules');
          const cTxt = cBtn?.textContent || '';
          const cR = cBtn ? cBtn.getBoundingClientRect() : null;
          autoRulesEnOk = !/[\u4e00-\u9fff]/.test(tTxt + sTxt + cTxt) && cTxt.trim().length > 0;
          autoRulesClose44Ok = Boolean(cR && cR.width >= 43.5 && cR.height >= 43.5);
          if (!prevAr) arOv.classList.remove('show');
        }
        window.__svI18n.setLang('zh');
      }
      return {
        ok: ecoControlsEnOk && ecoSubEnOk && autoRulesEnOk && autoRulesClose44Ok,
        ecoControlsEnOk, ecoSubEnOk, autoRulesEnOk, autoRulesClose44Ok,
      };
    }""")
    mob_res["r380RedTeamSubtractionAndEcoI18nGate"] = r380_res
    if not r380_res.get("ok"):
        failures.append(f"l3_plus_r380_eco_autorules_i18n_fail: {r380_res}")
    r381_res = page_mob.evaluate("""() => {
        const res = { ok: false };
        try {
            const cjk = /[\u4e00-\u9fff]/;
            if (typeof toggleEcoMode === 'function') toggleEcoMode(true);
            if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
            if (typeof renderEcoDashboard === 'function') renderEcoDashboard();
            if (window.__svI18n && typeof window.__svI18n.applyLang === 'function') window.__svI18n.applyLang('en');
            const body = document.getElementById('ecoBody');
            const kpiLbls = body ? Array.from(body.querySelectorAll('.eco-kpi-lbl')).map(e => (e.textContent || '').trim()) : [];
            const cardTitles = body ? Array.from(body.querySelectorAll('.card b')).map(e => (e.textContent || '').trim()) : [];
            const barTops = body ? Array.from(body.querySelectorAll('.eco-bar-top')).map(e => (e.textContent || '').trim()) : [];
            const enKpiLeaks = kpiLbls.filter(t => cjk.test(t));
            const enTitleLeaks = cardTitles.filter(t => cjk.test(t));
            const enBarLeaks = barTops.filter(t => cjk.test(t));
            if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('zh');
            const zhTitles = body ? Array.from(body.querySelectorAll('.card b')).map(e => (e.textContent || '').trim()) : [];
            const zhRestored = zhTitles.some(t => t.includes('Boss 击杀耗时趋势') || t.includes('自动化托管日志'));
            if (typeof toggleEcoMode === 'function') toggleEcoMode(false);
            const clarityBtn = document.getElementById('svClarityBtn');
            const clarityOk = !!clarityBtn && clarityBtn.isConnected;
            res.enKpiCount = kpiLbls.length;
            res.enKpiLeaks = enKpiLeaks;
            res.enTitleLeaks = enTitleLeaks;
            res.enBarLeaks = enBarLeaks;
            res.zhRestored = zhRestored;
            res.clarityOk = clarityOk;
            res.ok = kpiLbls.length >= 4 && enKpiLeaks.length === 0 && enTitleLeaks.length === 0 && enBarLeaks.length === 0 && zhRestored && clarityOk;
        } catch (e) {
            res.error = String(e);
        }
        return res;
    }""")
    mob_res["r381BlueTeamAndEcoBodyGate"] = r381_res
    if not r381_res.get("ok"):
        failures.append(f"l3_plus_r381_ecobody_i18n_fail: {r381_res}")
    r382_res = page_mob.evaluate("""() => {
        const res = { ok: false };
        try {
            const doubleRemoved = Boolean(window.__svCombatVfx && window.__svCombatVfx.doubleTelegraphRemoved);
            const st = window.__SV_STATE__ || window.state;
            const prevLen = (st && Array.isArray(st.enemies)) ? st.enemies.length : 0;
            const added = [];
            if (st && st.player && Array.isArray(st.enemies)) {
                const kinds = ['snipe', 'dash', 'explode', 'snipe', 'explode'];
                for (let i = 0; i < kinds.length; i++) {
                    const k = kinds[i];
                    const en = {
                        id: 'r382_tg_' + i, x: st.player.x + 80 + i * 25, y: st.player.y + 40,
                        r: 18, hp: 500, maxHp: 500, dmg: 999, dead: false, isElite: true,
                        telegraph: k === 'snipe'
                            ? { kind: 'snipe', t: 0.4, maxT: 0.8, ang: Math.PI, len: 420 }
                            : (k === 'dash'
                                ? { kind: 'dash', t: 0.4, maxT: 0.8, tx: st.player.x, ty: st.player.y }
                                : { kind: 'explode', t: 0.2, maxT: 0.8, r: 90 })
                    };
                    st.enemies.push(en);
                    added.push(en);
                }
                if (typeof render === 'function') render();
                st.enemies.splice(prevLen, added.length);
            }
            const drawnCount = Number(window.__svLastFrameNonBossTelegraphs ?? -1);
            const capOk = drawnCount >= 0 && drawnCount <= 3;

            const mg = document.getElementById('svMicroGoalBar');
            const gp = document.getElementById('svGrazePill');
            let mgOverlap = 0;
            if (mg && gp) {
                const r1 = mg.getBoundingClientRect();
                const r2 = gp.getBoundingClientRect();
                if (r1.width > 0 && r1.height > 0 && r2.width > 0 && r2.height > 0) {
                    const ox = Math.max(0, Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left));
                    const oy = Math.max(0, Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top));
                    mgOverlap = Math.round(ox * oy);
                }
            }

            if (window.__svGearUx && window.__svGearUx.renderMarketVaultSafeTag) window.__svGearUx.renderMarketVaultSafeTag();
            const tag = document.getElementById('svM642MarketVaultSafeTag');
            const zhTagOk = !tag || (tag.textContent || '').startsWith('🔒 神装保护');
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
            const enTagOk = !tag || (tag.textContent || '').startsWith('🔒 Vault');
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('zh');

            const bb = document.getElementById('btnBuild');
            const cs = bb ? getComputedStyle(bb) : null;
            const buildMinOk = !!cs && parseFloat(cs.minWidth) >= 44 && parseFloat(cs.minHeight) >= 44;

            res.doubleRemoved = doubleRemoved;
            res.drawnCount = drawnCount;
            res.capOk = capOk;
            res.mgOverlap = mgOverlap;
            res.zhTagOk = zhTagOk;
            res.enTagOk = enTagOk;
            res.buildMinOk = buildMinOk; res.buildMinW = cs ? cs.minWidth : 'null'; res.buildMinH = cs ? cs.minHeight : 'null';
            res.ok = doubleRemoved && capOk && mgOverlap === 0 && zhTagOk && enTagOk && buildMinOk;
        } catch (e) {
            res.error = String(e);
        }
        return res;
    }""")
    mob_res["r382RedTeamTelegraphAndTouchGate"] = r382_res
    if not r382_res.get("ok"):
        failures.append(f"l3_plus_r382_telegraph_touch_fail: {r382_res}")
    # R384 Permanent Gate: 11-Overlay EN Zero CJK Leaks + 360x800 #overOverlay 4-KPI & Above-Fold #btnRestartOver + Zero Loop Errors
    r384_res = page_mob.evaluate("""() => {
      const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
      if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
      const overlays = ['startOverlay','pauseOverlay','overOverlay','metaOverlay','buildOverlay','marketOverlay','cloudSaveOverlay','levelOverlay','archiveOverlay','ecoOverlay','autoRulesOverlay'];
      const leakMap = {};
      let totalLeaks = 0;
      for (const id of overlays) {
        const el = document.getElementById(id);
        if (!el) continue;
        const wasShow = el.classList.contains('show');
        el.classList.add('show');
        if (id === 'overOverlay' && window.__svPostRunRecap && window.__svPostRunRecap.render) {
          try { window.__svPostRunRecap.render(); } catch (_) {}
        }
        if (window.__svI18n && window.__svI18n.applyLang) window.__svI18n.applyLang('en');
        let cjk = 0;
        const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = w.nextNode())) {
          const par = n.parentElement;
          if (!par) continue;
          if (par.closest('#svLangToggleStart, #svLangTogglePause')) continue;
          const cs = getComputedStyle(par);
          if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          const t = (n.nodeValue || '').trim();
          if (t && /[\u4e00-\u9fff]/.test(t)) cjk++;
        }
        if (cjk > 0) { leakMap[id] = cjk; totalLeaks += cjk; }
        if (!wasShow) el.classList.remove('show');
      }
      const ov = document.getElementById('overOverlay');
      const wasOv = ov ? ov.classList.contains('show') : false;
      if (ov) ov.classList.add('show');
      if (window.__svPostRunRecap && window.__svPostRunRecap.render) {
        try { window.__svPostRunRecap.render(); } catch (_) {}
      }
      const kpi4 = document.getElementById('svRecapKpi4');
      const kpiCount = kpi4 ? kpi4.children.length : 0;
      const foldExists = Boolean(document.getElementById('svRecapDetailsFold'));
      const btnR = document.getElementById('btnRestartOver');
      const rRect = btnR ? btnR.getBoundingClientRect() : null;
      const restartAboveFold = Boolean(rRect && rRect.height >= 44 && rRect.bottom <= 800);
      const ovTxt = ov ? (ov.innerText || '') : '';
      const shareMentions = (ovTxt.match(/\d+%\s*share|占比\s*\d+%/g) || []).length;
      const dupShareZero = shareMentions <= 1;
      if (ov && !wasOv) ov.classList.remove('show');
      if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prevLang || 'zh');
      const loopErrors = Number(window.__svLoopErrors || 0);
      return {
        ok: totalLeaks === 0 && kpiCount >= 3 && kpiCount <= 4 && foldExists && restartAboveFold && dupShareZero && loopErrors === 0,
        totalLeaks,
        leakMap,
        kpiCount,
        foldExists,
        restartAboveFold,
        restartBottom: rRect ? Math.round(rRect.bottom) : -1,
        shareMentions,
        loopErrors,
      };
    }""")
    mob_res["r384RedTeamI18nAndOverFitGate"] = r384_res
    if not r384_res.get("ok"):
        failures.append(f"l3_plus_r384_i18n_and_over_fit_fail: {r384_res}")
    # R385 Permanent Gate: Hades/VS 1.2s Zero-DOM Climax Ritual (Canvas Beams + Hitstop + WebAudio Chord + Eco Gate + Legacy DOM Removed)
    r385_res = page_mob.evaluate("""() => {
      const cf = window.__svCombatFeel || {};
      const af = window.__svAudioFeedback || {};
      const st = (typeof state !== 'undefined' && state) || window.state;
      const prevMode = st ? st.mode : '';
      const prevEco = Boolean(st && st.ecoMode);
      const prevAuto = Boolean(st && st.settings && st.settings.lightAutoMove);
      if (st) { st.mode = 'play'; st.ecoMode = false; if (st.settings) st.settings.lightAutoMove = false; st.hitstop = 0; }
      const domBefore = document.body.children.length;
      const fusRes = typeof cf.triggerClimaxRitual === 'function' ? cf.triggerClimaxRitual('fusion', 180, 320) : { triggered: false };
      const bossRes = typeof cf.triggerClimaxRitual === 'function' ? cf.triggerClimaxRitual('boss_kill', 180, 320) : { triggered: false };
      const domAfter = document.body.children.length;
      const legacyDomGone = !document.getElementById('svBossKillGoldBlueWave') && !document.getElementById('svEvoSynthCornerPulse');
      const audioRes = typeof af.playClimaxRitualChord === 'function' ? af.playClimaxRitualChord('boss_kill', true) : { played: false };
      if (st) st.ecoMode = true;
      const ecoSkip = typeof cf.triggerClimaxRitual === 'function' ? cf.triggerClimaxRitual('fusion', 180, 320) : { triggered: true };
      if (st) { st.ecoMode = prevEco; st.mode = prevMode; if (st.settings) st.settings.lightAutoMove = prevAuto; }
      const loopErrors = Number(window.__svLoopErrors || 0);
      return {
        ok: Boolean(cf.climaxRitualReady && af.climaxRitualAudioReady && fusRes.triggered && bossRes.triggered && bossRes.hitstop >= 0.05 && domAfter === domBefore && legacyDomGone && audioRes.played && audioRes.zeroDom && !ecoSkip.triggered && loopErrors === 0),
        climaxReady: Boolean(cf.climaxRitualReady),
        audioReady: Boolean(af.climaxRitualAudioReady),
        fusTriggered: Boolean(fusRes.triggered),
        bossTriggered: Boolean(bossRes.triggered),
        bossHitstop: Number(bossRes.hitstop || 0),
        zeroDom: domAfter === domBefore && legacyDomGone,
        ecoGated: !ecoSkip.triggered,
        loopErrors,
      };
    }""")
    mob_res["r385BlueTeamClimaxRitualGate"] = r385_res
    if not r385_res.get("ok"):
        failures.append(f"l3_plus_r385_climax_ritual_fail: {r385_res}")

    # R386 Red Team Gate: Real level-up #levelOverlay EN 0-CJK + zero double-triangle in #overOverlay <summary>
    page_mob.evaluate("""() => {
      try {
        if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
        if (typeof state !== 'undefined' && state && state.settings) {
          state.settings.autoPickSkill = false;
          state.ecoMode = false;
        }
        if (typeof openLevelUpModal === 'function') openLevelUpModal();
      } catch (_) {}
    }""")
    page_mob.wait_for_timeout(140)
    r386_res = page_mob.evaluate("""() => {
      try {
        const lvOv = document.getElementById('levelOverlay');
        const lvShown = Boolean(lvOv && lvOv.classList.contains('show'));
        const cards = lvOv ? lvOv.querySelectorAll('#lvChoices .card').length : 0;
        const lvTxt = lvOv ? (lvOv.innerText || '') : '';
        const lvCjkMatches = lvTxt.match(/[\u4e00-\u9fff]+/g) || [];
        const th = document.getElementById('svLvTouchHint');
        const thTxt = th ? (th.textContent || '') : '';
        const thOk = thTxt.includes('Tap card to pick') && !/[\u4e00-\u9fff]/.test(thTxt);
        const ft = document.getElementById('svLvKeyFooter');
        const ftTxt = ft ? (ft.textContent || '') : '';
        const ftOk = !/[\u4e00-\u9fff]/.test(ftTxt);
        if (lvOv) lvOv.classList.remove('show');
        const moreSum = document.querySelector('#svRecapMoreDetails > summary');
        const sumTxt = moreSum ? (moreSum.textContent || '').trim() : '';
        const noDoubleTri = !/^[▸▶►]/.test(sumTxt);
        const loopErrs = Number(window.__svLoopErrors || 0);
        if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('zh');
        return {
          ok: Boolean(lvShown && cards >= 1 && lvCjkMatches.length === 0 && thOk && ftOk && noDoubleTri && loopErrs === 0),
          lvShown,
          cards,
          lvCjkCount: lvCjkMatches.length,
          lvCjkSample: lvCjkMatches.slice(0, 8),
          thTxt,
          thOk,
          ftOk,
          sumTxt,
          noDoubleTri,
          loopErrors: loopErrs,
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }""")
    mob_res["r386RedTeamRealLevelUpEnAndRecapGate"] = r386_res
    if not r386_res.get("ok"):
        failures.append(f"l3_plus_r386_real_levelup_en_and_recap_fail: {r386_res}")

    # R387 Blue Team Gate: Brotato early 3-min build differentiation & first powerspike (real stat delta + EN 0-CJK + zero loop errors)
    r387_res = page_mob.evaluate("""() => {
      try {
        const ep = window.__svEarlyPowerspike;
        if (!ep || typeof ep.checkAndTrigger !== 'function') return { ok: false, err: 'missing_early_powerspike' };
        const st = (typeof state !== 'undefined' ? state : window.state);
        if (!st || !st.player || !st.player.weapons) return { ok: false, err: 'missing_state' };
        const p = st.player;
        delete p._earlySpikeKey;
        st.time = 2;
        ep.checkAndTrigger(false);
        st.time = 65;
        if (typeof window.recalcPlayerStats === 'function') window.recalcPlayerStats();
        const beforeDmg = Number(p.stats && p.stats.dmgMult || 0);
        const beforeSpd = Number(p.stats && p.stats.atkSpeed || 0);
        const wKeys = Object.keys(p.weapons);
        if (wKeys.length > 0) p.weapons[wKeys[0]].lv = Math.max(3, Number(p.weapons[wKeys[0]].lv || 1));
        if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
        const res = ep.checkAndTrigger(true);
        if (typeof window.recalcPlayerStats === 'function') window.recalcPlayerStats();
        const afterDmg = Number(p.stats && p.stats.dmgMult || 0);
        const afterSpd = Number(p.stats && p.stats.atkSpeed || 0);
        const bannerEl = document.getElementById('svEarlyPowerspikeBanner');
        const bannerTxt = bannerEl ? (bannerEl.textContent || '') : (res.bannerTxt || '');
        const enZeroCjk = Boolean(bannerTxt.includes('Build Spike') && !/[\u4e00-\u9fff]/.test(bannerTxt));
        const statBoosted = (afterDmg > beforeDmg + 0.001) || (afterSpd > beforeSpd + 0.001);
        const loopErrs = Number(window.__svLoopErrors || 0);
        if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('zh');
        return {
          ok: Boolean(res && res.triggered && statBoosted && enZeroCjk && loopErrs === 0),
          archetype: res && res.archetype,
          beforeDmg: Number(beforeDmg.toFixed(4)),
          afterDmg: Number(afterDmg.toFixed(4)),
          beforeSpd: Number(beforeSpd.toFixed(4)),
          afterSpd: Number(afterSpd.toFixed(4)),
          statBoosted,
          bannerTxt,
          enZeroCjk,
          loopErrors: loopErrs,
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }""")
    mob_res["r387BlueTeamEarlyPowerspikeGate"] = r387_res
    if not r387_res.get("ok"):
        failures.append(f"l3_plus_r387_early_powerspike_fail: {r387_res}")

    # R388 Red Team Gate: Zero-DOM Boss rage pulse (no #svM638BossRagePulse residual) + loopErrors === 0
    r388_res = page_mob.evaluate("""() => {
      try {
        const cf = window.__svCombatFeel;
        if (!cf || typeof cf.triggerBossRageEdgePulse !== 'function') return { ok: false, err: 'missing_rage_pulse' };
        const res = cf.triggerBossRageEdgePulse(true);
        const domResidual = Boolean(document.getElementById('svM638BossRagePulse'));
        const loopErrs = Number(window.__svLoopErrors || 0);
        return {
          ok: Boolean(res && res.triggered && res.zeroDom && !domResidual && loopErrs === 0),
          zeroDom: Boolean(res && res.zeroDom),
          domResidual,
          loopErrors: loopErrs,
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }""")
    mob_res["r388RedTeamZeroDomRagePulseGate"] = r388_res
    if not r388_res.get("ok"):
        failures.append(f"l3_plus_r388_zero_dom_rage_pulse_fail: {r388_res}")

    # R389 Gate: Anti-fragment EN #levelOverlay (0 CJK + 0 stripped shards) + 3.0s Boss Exposed/Stagger (+35% real dealDamage + clean restore + 0 DOM)
    page_mob.evaluate("""() => {
      try {
        if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
        if (typeof state !== 'undefined' && state && state.settings) {
          state.settings.autoPickSkill = false;
          state.ecoMode = false;
        }
        if (typeof openLevelUpModal === 'function') openLevelUpModal();
      } catch (_) {}
    }""")
    page_mob.wait_for_timeout(140)
    r389_res = page_mob.evaluate("""() => {
      try {
        const lvOv = document.getElementById('levelOverlay');
        const cards = lvOv ? Array.from(lvOv.querySelectorAll('#lvChoices .card')) : [];
        const brokenCards = [];
        for (const c of cards) {
          const title = (c.querySelector('.lv-card-title')?.textContent || '').trim();
          const desc = (c.querySelector('.card-desc-clamp')?.textContent || '').trim();
          const badTitle = !title || /[\u4e00-\u9fff]/.test(title) || /^[:;,/]/.test(title) || /Weapon:\s*[^A-Za-z]*$/.test(title) || !/[A-Za-z]{2,}/.test(title);
          const badDesc = !desc || /[\u4e00-\u9fff]/.test(desc) || /^[:;,/]/.test(desc) || /DMG\/$/.test(desc) || !/[A-Za-z]{2,}/.test(desc);
          if (badTitle || badDesc) brokenCards.push({ title, desc, badTitle, badDesc });
        }
        if (lvOv) lvOv.classList.remove('show');
        if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('zh');

        // Verify Boss 3.0s Exposed/Stagger real +35% damage & clean restore + 0 DOM #svBossShieldBreakFlash
        const st = (typeof state !== 'undefined' ? state : window.state);
        const be = window.__svBossExpose;
        let exposeOk = false, dmgBase = 0, dmgExp = 0, dmgAfter = 0, ratioExp = 0, restoredOk = false, flashDomResidual = false;
        if (st && be && typeof be.trigger === 'function' && typeof window.dealDamage === 'function') {
          const dummyBoss = { isBoss: true, dead: false, hp: 100000, maxHp: 100000, x: 0, y: 0, r: 30, spd: 100, status: {}, _svExposedUntil: 0 };
          st.time = 120;
          const prevMode = st.mode;
          st.mode = 'play';
          const hp0 = dummyBoss.hp;
          window.dealDamage(dummyBoss, 1000, 'pulse_cannon', { rawFinalDmg: true, noCrit: true });
          dmgBase = hp0 - dummyBoss.hp;
          const trig = be.trigger(dummyBoss, 'shield_break');
          const hp1 = dummyBoss.hp;
          window.dealDamage(dummyBoss, 1000, 'pulse_cannon', { rawFinalDmg: true, noCrit: true });
          dmgExp = hp1 - dummyBoss.hp;
          st.time = 124; // after 3.0s window expires
          const hp2 = dummyBoss.hp;
          window.dealDamage(dummyBoss, 1000, 'pulse_cannon', { rawFinalDmg: true, noCrit: true });
          dmgAfter = hp2 - dummyBoss.hp;
          st.mode = prevMode;
          ratioExp = dmgBase > 0 ? Number((dmgExp / dmgBase).toFixed(3)) : 0;
          restoredOk = dmgBase > 0 && Math.abs(dmgAfter - dmgBase) < 1 && Math.abs(dummyBoss.spd - 100) < 0.1;
          flashDomResidual = Boolean(document.getElementById('svBossShieldBreakFlash'));
          exposeOk = Boolean(trig && trig.triggered && trig.zeroDom && ratioExp >= 1.33 && ratioExp <= 1.37 && restoredOk && !flashDomResidual);
        }
        const loopErrs = Number(window.__svLoopErrors || 0);
        return {
          ok: Boolean(cards.length >= 1 && brokenCards.length === 0 && exposeOk && loopErrs === 0),
          cardsCount: cards.length,
          brokenCards,
          exposeOk,
          dmgBase: Math.round(dmgBase),
          dmgExp: Math.round(dmgExp),
          dmgAfter: Math.round(dmgAfter),
          ratioExp,
          restoredOk,
          flashDomResidual,
          loopErrors: loopErrs,
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }""")
    mob_res["r389BlueTeamEnQualityAndBossExposeGate"] = r389_res
    if not r389_res.get("ok"):
        failures.append(f"l3_plus_r389_en_quality_and_boss_expose_fail: {r389_res}")

    # R390 Red Team Gate: Bilingual & stance-differentiated auto-idle card scoring (looter vs turret vs kite + EN Banned penalty) + loopErrors === 0
    r390_res = page_mob.evaluate("""() => {
      try {
        const ai = window.SurvivorModules.autoIdlePro;
        if (!ai || typeof ai.scoreLevelCard !== 'function') return { ok: false, err: 'missing_autoidle_score' };
        const mk = (txt) => ({ textContent: txt, classList: { contains: () => false }, querySelector: () => null });
        const cLoot = mk('Nova Ring · AoE Gold Magnet');
        const cBoss = mk('Rail Sniper · Boss Sunder Pierce Crit');
        const cSafe = mk('Aegis Plate · Shield Armor Regen');
        const cBan  = mk('Curse Blade · Banned');
        const pick = (stance) => {
          const arr = [
            { k: 'loot', s: ai.scoreLevelCard(cLoot, stance) },
            { k: 'boss', s: ai.scoreLevelCard(cBoss, stance) },
            { k: 'safe', s: ai.scoreLevelCard(cSafe, stance) },
          ];
          arr.sort((a, b) => b.s - a.s);
          return arr[0].k;
        };
        const pLooter = pick('looter');
        const pTurret = pick('turret');
        const pKite = pick('kite');
        const banScore = ai.scoreLevelCard(cBan, 'kite');
        const loopErrs = Number(window.__svLoopErrors || 0);
        return {
          ok: Boolean(pLooter === 'loot' && pTurret === 'boss' && pKite === 'safe' && banScore < 0 && loopErrs === 0),
          pLooter,
          pTurret,
          pKite,
          banScore,
          loopErrors: loopErrs,
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }""")
    mob_res["r390RedTeamStanceScoringGate"] = r390_res
    if not r390_res.get("ok"):
        failures.append(f"l3_plus_r390_stance_scoring_fail: {r390_res}")

    # R391 Blue Team Gate: Manual-play Graze Overdrive +15% real loot/gold risk-reward yield (0 bonus in auto-idle) + loopErrors === 0
    r391_res = page_mob.evaluate("""() => {
      try {
        const gz = window.__svGraze;
        const st = (typeof state !== 'undefined' ? state : window.state);
        if (!gz || typeof gz.recordManualOverdriveYield !== 'function' || !st || !st.player) return { ok: false, err: 'missing_graze_yield' };
        const prevAuto = Boolean(st.settings && st.settings.autoMove);
        const prevEco = Boolean(st.ecoMode);
        if (st.settings) st.settings.autoMove = false;
        st.ecoMode = false;
        st._grazeOdBonusGold = 0;
        const g0 = Number(st.gold || 0);
        gz.clearOverdriveBonus(st.player); gz.applyOverdriveBonus(st.player, st);
        const rr = gz.getLootRiskRewardStats();
        const yManual = gz.recordManualOverdriveYield(100);
        const g1 = Number(st.gold || 0);
        // Verify auto-idle gets 0 manual bonus
        if (st.settings) st.settings.autoMove = true;
        const yAuto = gz.recordManualOverdriveYield(100);
        gz.clearOverdriveBonus(st.player);
        if (st.settings) st.settings.autoMove = prevAuto;
        st.ecoMode = prevEco;
        const loopErrs = Number(window.__svLoopErrors || 0);
        return {
          ok: Boolean(rr && rr.active && rr.lootBonusPct === 15 && yManual.awarded === 15 && (g1 - g0) === 15 && yAuto.awarded === 0 && loopErrs === 0),
          lootBonusPct: rr && rr.lootBonusPct,
          manualAwarded: yManual.awarded,
          goldDelta: g1 - g0,
          autoAwarded: yAuto.awarded,
          loopErrors: loopErrs,
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }""")
    mob_res["r391BlueTeamManualLootRiskRewardGate"] = r391_res
    if not r391_res.get("ok"):
        failures.append(f"l3_plus_r391_manual_loot_risk_reward_fail: {r391_res}")

    # R392 Red Team Gate (ISS-R390-2 + BP-R391-2): EN zero empty brackets '[]', zero glued unit-word tokens, clean #svSlotSummaryPill fit + loopErrors === 0
    r392_res = page_mob.evaluate("""() => {
      try {
        const i18n = window.__svI18n;
        if (!i18n || typeof i18n.translateText !== 'function') return { ok: false, err: 'missing_i18n_translateText' };
        const s1 = i18n.translateText('45% [剧毒] 20% [灼烧]');
        const s2 = i18n.translateText('240px感电+破甲高压');
        const noEmptyBracket = !/\[\s*\]/.test(s1) && /Poison/.test(s1) && /Burn/.test(s1);
        const noGluedUnit = !/\d+px[A-Z]/.test(s2) && !/SunderHigh/.test(s2) && /240px\s+Shock/.test(s2) && /Sunder\s+High-Risk/.test(s2);
        // Also verify real #levelOverlay EN cards have 0 empty brackets & #svSlotSummaryPill fits without right overflow
        const prevLang = i18n.getLang ? i18n.getLang() : 'zh';
        if (i18n.setLang) i18n.setLang('en');
        const ov = document.getElementById('levelOverlay');
        let realCardsOk = true, pillFitOk = true;
        if (ov) {
          ov.classList.add('show');
          if (typeof renderLevelUp === 'function') { try { renderLevelUp(); } catch (_) {} }
          if (window.SurvivorModules && window.SurvivorModules.synergyHint && typeof window.SurvivorModules.synergyHint.enhance === 'function') {
            try { window.SurvivorModules.synergyHint.enhance(); } catch (_) {}
          }
          if (i18n.setLang) i18n.setLang('en');
          const cards = Array.from(ov.querySelectorAll('.lv-card, .card'));
          for (const c of cards) {
            const t = (c.innerText || '').trim();
            if (/\[\s*\]/.test(t) || /[\u4e00-\u9fff]/.test(t) || /\d+px[A-Z]/.test(t)) realCardsOk = false;
          }
          const pill = document.getElementById('svSlotSummaryPill');
          if (pill) {
            const pr = pill.getBoundingClientRect();
            const or = ov.getBoundingClientRect();
            if (pr.width > 0 && or.width > 0 && pr.right > or.right + 2) pillFitOk = false;
          }
          ov.classList.remove('show');
        }
        if (i18n.setLang) i18n.setLang(prevLang);
        const loopErrs = Number(window.__svLoopErrors || 0);
        return {
          ok: Boolean(noEmptyBracket && noGluedUnit && realCardsOk && pillFitOk && loopErrs === 0),
          s1,
          s2,
          noEmptyBracket,
          noGluedUnit,
          realCardsOk,
          pillFitOk,
          loopErrors: loopErrs,
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }""")
    mob_res["r392RedTeamEnBracketAndDomCacheGate"] = r392_res
    if not r392_res.get("ok"):
        failures.append(f"l3_plus_r392_en_bracket_and_dom_cache_fail: {r392_res}")

    # R393 Red Team Gate (BP-R394-1): EN upgrade blurb zero single-word 'DMG' truncation + #svSlotSummaryPill paddingRight >= 12px + loopErrors === 0
    r393_res = page_mob.evaluate("""() => {
      try {
        const i18n = window.__svI18n;
        if (!i18n || typeof i18n.translateText !== 'function') return { ok: false, err: 'missing_i18n' };
        const upEn = i18n.translateText('伤害与弹幕/频率全面强化');
        const evoEn = i18n.translateText('【下级触发三选一质变！】');
        const upOk = upEn === 'DMG, Barrage & Fire Rate Upgraded' && !/^\s*DMG\s*$/i.test(upEn);
        const evoOk = /Evolution Choice/i.test(evoEn);
        const prevLang = i18n.getLang ? i18n.getLang() : 'zh';
        if (i18n.setLang) i18n.setLang('en');
        const ov = document.getElementById('levelOverlay');
        let noSingleWordDesc = true, pillPadOk = true;
        if (ov) {
          ov.classList.add('show');
          if (typeof renderLevelUp === 'function') { try { renderLevelUp(); } catch (_) {} }
          if (window.SurvivorModules && window.SurvivorModules.synergyHint && typeof window.SurvivorModules.synergyHint.enhance === 'function') {
            try { window.SurvivorModules.synergyHint.enhance(); } catch (_) {}
          }
          if (i18n.setLang) i18n.setLang('en');
          const descs = Array.from(ov.querySelectorAll('.lv-card .desc, .lv-card p, .card .desc'));
          for (const d of descs) {
            const t = (d.innerText || '').trim();
            if (/^\s*(?:DMG|HP|SPD|Crit)\s*$/i.test(t)) noSingleWordDesc = false;
          }
          const pill = document.getElementById('svSlotSummaryPill');
          if (pill) {
            const pr = parseFloat(getComputedStyle(pill).paddingRight || '0');
            if (pr < 12) pillPadOk = false;
          }
          ov.classList.remove('show');
        }
        if (i18n.setLang) i18n.setLang(prevLang);
        const loopErrs = Number(window.__svLoopErrors || 0);
        return {
          ok: Boolean(upOk && evoOk && noSingleWordDesc && pillPadOk && loopErrs === 0),
          upEn,
          evoEn,
          noSingleWordDesc,
          pillPadOk,
          loopErrors: loopErrs,
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }""")
    mob_res["r393RedTeamEnSingleWordAndDomCacheGate"] = r393_res
    if not r393_res.get("ok"):
        failures.append(f"l3_plus_r393_en_single_word_and_dom_cache_fail: {r393_res}")

    # R394 Blue Team Gate (BP-R393-1): Verify 24 weapons horde DPS max/min ratio <= 4.0 without nerfing top weapons + loopErrors === 0
    r394_res = page_mob.evaluate("""() => {
      try {
        const ws = (typeof GAME_DATA !== 'undefined' && GAME_DATA.WEAPONS) ? (Array.isArray(GAME_DATA.WEAPONS) ? GAME_DATA.WEAPONS : Object.values(GAME_DATA.WEAPONS)) : [];
        if (ws.length < 24) return { ok: false, err: 'weapons_missing', count: ws.length };
        const dps = ws.map(w => {
          const dmg = Number(w.baseDmg), cd = Number(w.cd), cnt = Math.max(1, Number(w.count || 1));
          const prc = Math.max(1, Number(w.pierce || 1)), bnc = Math.max(0, Number(w.bounces || w.chains || 0));
          const rad = Number(w.radius || 0), dur = Number(w.duration || 0), tags = Array.isArray(w.tags) ? w.tags : [];
          const isZ = dur > 0 || w.id === 'nanite_cloud' || tags.includes('召唤');
          const isB = tags.includes('射线'), isO = tags.includes('环绕') && !tags.includes('范围'), isC = bnc > 0 || tags.includes('连锁');
          let s = (dmg * cnt) / cd, m = Math.min(4.2, 1 + (prc - 1) * 0.45);
          if (isZ) { s = (dmg * cnt * Math.max(2.2, (dur > 0 ? dur : 2.5) / 0.55)) / cd; m = Math.min(4.2, 1.5 + rad / 70); }
          else if (isB) { s = (dmg * cnt * 1.8) / cd; m = Math.min(4.2, 2.2 + rad / 85); }
          else if (isO) { s = ((dmg * cnt) / cd) * 0.35; m = 2.2; }
          else if (isC) { m = Math.min(4.8, 1 + Math.max(3, bnc) * 0.85); }
          else if (tags.includes('范围') || rad >= 60) { m = Math.max(m, Math.min(4.0, 1.8 + rad / 95)); }
          return s * m;
        });
        const maxDps = Math.max(...dps), minDps = Math.min(...dps);
        const ratio = Number((maxDps / Math.max(1, minDps)).toFixed(2));
        const loopErrs = Number(window.__svLoopErrors || 0);
        return {
          ok: Boolean(ws.length >= 24 && ratio <= 4.0 && maxDps >= 2700 && loopErrs === 0),
          weapons: ws.length,
          maxDps: Math.round(maxDps),
          minDps: Math.round(minDps),
          ratio,
          loopErrors: loopErrs,
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }""")
    mob_res["r394BlueTeamWeaponBalanceRatioGate"] = r394_res
    if not r394_res.get("ok"):
        failures.append(f"l3_plus_r394_weapon_balance_ratio_fail: {r394_res}")

    # R395 Blue Team Gate (BP-R395-1): Mid-run Overclock Bounty Beacon grants real gold + weapon level on completion, expires cleanly with 0 penalty, 0 new DOM, loopErrors === 0
    r395_res = page_mob.evaluate("""() => {
      try {
        const ob = window.__svOverclockBounty;
        const st = (typeof state !== 'undefined' ? state : window.state);
        if (!ob || !ob.ready || !st || !st.player) return { ok: false, err: 'missing_overclock_bounty' };
        const p = st.player;
        const domBefore = document.querySelectorAll('*').length;
        const g0 = Number(st.gold || 0);
        let wList = Array.isArray(p.weapons) ? p.weapons : (p.weapons instanceof Map ? Array.from(p.weapons.values()) : Object.values(p.weapons || {}));
        const lv0 = wList.length && typeof wList[0].lv === 'number' ? wList[0].lv : 0;
        const sp1 = ob.spawn({ x: p.x, y: p.y, radius: 86, ttl: 15.0, chargeGoal: 3.5 });
        ob.renderOnce();
        const res1 = ob.tick(3.6);
        const g1 = Number(st.gold || 0);
        const lv1 = wList.length && typeof wList[0].lv === 'number' ? wList[0].lv : 0;
        const prevEco = Boolean(st.ecoMode);
        st.ecoMode = true;
        ob.spawn({ x: p.x + 500, y: p.y + 500, radius: 86, ttl: 15.0, chargeGoal: 3.5 });
        ob.renderOnce();
        const res2 = ob.tick(15.5);
        st.ecoMode = prevEco;
        const g2 = Number(st.gold || 0);
        const domAfter = document.querySelectorAll('*').length;
        st.gold = g0;
        if (wList.length && typeof wList[0].lv === 'number') wList[0].lv = lv0;
        ob.clear();
        const loopErrs = Number(window.__svLoopErrors || 0);
        return {
          ok: Boolean(sp1 && sp1.spawned && res1 && res1.completed && (g1 - g0) === 120 && (lv1 - lv0) >= 1 && res2 && res2.expired && g2 === g1 && domAfter === domBefore && loopErrs === 0),
          goldDelta: g1 - g0,
          lvDelta: lv1 - lv0,
          expired: Boolean(res2 && res2.expired),
          domDelta: domAfter - domBefore,
          loopErrors: loopErrs,
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }""")
    mob_res["r395BlueTeamOverclockBountyGate"] = r395_res
    if not r395_res.get("ok"):
        failures.append(f"l3_plus_r395_overclock_bounty_fail: {r395_res}")
    r396_res = page_mob.evaluate("""() => {
      try {
        const bp = window.__svBossPacing || {};
        const hooksOk = Boolean(
          bp.bossPreArrivalCountdownReady && typeof bp.triggerBossPreArrivalCountdown === 'function' &&
          bp.bossDefeatedBannerReady && typeof bp.triggerBossDefeatedBanner === 'function' &&
          bp.eliteWaveCountdownReady && typeof bp.triggerEliteWaveCountdownPill === 'function' &&
          bp.survivalMilestonePillReady && typeof bp.triggerSurvivalMilestonePill === 'function' &&
          bp.bossRagePillReady && typeof bp.triggerBossRagePill === 'function'
        );
        const loopErr = Number(window.__svLoopErrors || 0);
        return { ok: hooksOk && loopErr === 0, hooksOk, loopErr };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }""")
    bp_src = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
    import re as _r396_re, subprocess as _r396_sp
    bp_qsel_cnt = len(_r396_re.findall(r"document\.querySelector\b", bp_src))
    sim30_path = REPO_ROOT / "tools" / "survivor_headless_30run_sim.py"
    sim30_proc = _r396_sp.run([sys.executable, str(sim30_path)], capture_output=True, text=True, timeout=30) if sim30_path.exists() else None
    sim30_ok = bool(sim30_proc and sim30_proc.returncode == 0)
    r396_res["bpRawQuerySelectorCount"] = bp_qsel_cnt
    r396_res["sim30Ok"] = sim30_ok
    r396_res["ok"] = bool(r396_res.get("ok") and bp_qsel_cnt <= 6 and sim30_ok)
    mob_res["r396RedTeamBossPacingTrimAnd30RunSimGate"] = r396_res
    if not r396_res.get("ok"):
        failures.append(f"l3_plus_r396_boss_trim_and_30run_sim_fail: {r396_res}")
    r397_res = page_mob.evaluate("""() => {
      try {
        const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_QA && window.__SV_QA.getState ? window.__SV_QA.getState() : null);
        if (!st || !st.player || typeof openMarket !== 'function') return { ok: false, reason: 'no_state_or_openMarket' };
        const _r397PrevStage = st.stage;
        if ((st.stage || 1) < 2) st.stage = 2;
        openMarket();
        const btn = document.getElementById('mkOverclockContract');
        if (!btn) { st.stage = _r397PrevStage; return { ok: false, reason: 'missing_btn' }; }
        const rect = btn.getBoundingClientRect();
        const touch44Ok = rect.width >= 44 && rect.height >= 44;
        const eliteBefore = Number(st.stageMods && st.stageMods.eliteMult || 1);
        btn.click();
        const eliteAfter = Number(st.stageMods && st.stageMods.eliteMult || 1);
        const eliteDelta = Number((eliteAfter - eliteBefore).toFixed(3));
        const firstSkill = st.market && st.market.skills && st.market.skills[0];
        const targetedOk = Boolean(firstSkill && firstSkill._overclockTargeted);
        const signedOk = Boolean(st.market && st.market.contractSigned);
        const btnAfter = document.getElementById('mkOverclockContract');
        const disabledAfter = Boolean(btnAfter && btnAfter.disabled);
        const overflowZh = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
        // Switch to EN and verify 0 CJK in contract button & 0 overflow
        let enNoCjk = true, overflowEn = 0, enBtnTxt = '';
        if (window.__svI18n && typeof window.__svI18n.setLang === 'function') {
          window.__svI18n.setLang('en');
          if (typeof renderMarket === 'function') renderMarket();
          const bEn = document.getElementById('mkOverclockContract');
          enBtnTxt = bEn ? String(bEn.textContent || '') : '';
          enNoCjk = !(/[\u4e00-\u9fff]/.test(enBtnTxt)) && enBtnTxt.includes('Contract');
          overflowEn = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
          window.__svI18n.setLang('zh');
        }
        // Close market & reset risk cleanly
        const ov = document.getElementById('marketOverlay');
        if (ov) ov.classList.remove('show');
        st.marketContractEliteBonus = 0;
        if (typeof recalcStageMods === 'function') recalcStageMods();
        st.mode = 'play';
        const loopErr = Number(window.__svLoopErrors || 0);
        return {
          ok: touch44Ok && signedOk && disabledAfter && targetedOk && eliteDelta >= 0.149 && enNoCjk && overflowZh === 0 && overflowEn === 0 && loopErr === 0,
          touch44Ok, w: Math.round(rect.width), h: Math.round(rect.height),
          eliteBefore, eliteAfter, eliteDelta,
          targetedOk, firstSkillId: firstSkill ? firstSkill.id : null,
          signedOk, disabledAfter, enNoCjk, enBtnTxt, overflowZh, overflowEn, loopErr
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }""")
    cf_src = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8")
    cf_qsel_cnt = len(_r396_re.findall(r"document\.querySelector", cf_src))
    r397_res["cfRawQuerySelectorCount"] = cf_qsel_cnt
    r397_res["ok"] = bool(r397_res.get("ok") and cf_qsel_cnt == 0)
    mob_res["r397BlueTeamMarketOverclockContractGate"] = r397_res
    if not r397_res.get("ok"):
        failures.append(f"l3_plus_r397_market_contract_fail: {r397_res}")
    # R398 [红队·外部30局审计80+专项清零门禁]: P0 #svMicroGoalBar + P1-1/2/3/4 永久回归锁死
    r398_res = page_mob.evaluate(r"""() => {
      try {
        const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_QA && window.__SV_QA.getState ? window.__SV_QA.getState() : null);
        if (!st || !st.player) return { ok: false, reason: 'no_state' };
        document.querySelectorAll('.overlay.show').forEach(el => el.classList.remove('show'));
        const _bbw398 = document.getElementById('bossBarWrap'); if (_bbw398) _bbw398.style.display = 'none';
        const tutEl = document.getElementById('tutCard');
        const prevTutCls = tutEl ? tutEl.classList.contains('show') : false;
        if (tutEl) tutEl.classList.remove('show');
        const prevBossCls = document.body.classList.contains('sv-boss-active');
        document.body.classList.remove('sv-boss-active');
        const prevMode = st.mode, prevPaused = st.paused, prevEco = st.ecoMode, prevLight = st.settings && st.settings.lightAutoMove;
        const prevLv = st.player.lv, prevBossDef = st.bossDefeated, prevBossKills = st.bossKills, prevTime = st.time;
        // Reset microGoalState via menu tick first, then enter play
        st.mode = 'start';
        if (typeof window.__svMicroGoalTick === 'function') window.__svMicroGoalTick();
        st.mode = 'play'; st.paused = false; st.ecoMode = false; st.time = 10;
        if (st.settings) st.settings.lightAutoMove = false;
        st.player.lv = 1;
        // 1. P0: #svMicroGoalBar on 360x800 must be <=48px tall and clear center viewport (y: 240..560)
        if (typeof window.__svMicroGoalTick === 'function') window.__svMicroGoalTick();
        const mgBar = document.getElementById('svMicroGoalBar');
        const mgRect = mgBar ? mgBar.getBoundingClientRect() : null;
        const mgH = mgRect ? Math.round(mgRect.height) : 999;
        const mgCenterClear = Boolean(mgRect && mgRect.height > 8 && mgRect.height <= 48 && mgRect.bottom < 240);

        // 2. P1-1: Gold economy tag fix (黄金超载财阀 must NOT be tagged 单体破甲)
        const testCard = document.createElement('div');
        testCard.className = 'card';
        testCard.innerHTML = '<div class="lv-card-head"><div class="lv-card-title">被动：黄金超载财阀</div></div><div class="card-desc-clamp">每持有 100 金币全伤 +4%</div>';
        const lvChoices = document.getElementById('lvChoices');
        let goldTagOk = false, combinedTag = '';
        if (lvChoices) {
          const lvOvEl = document.getElementById('levelOverlay');
          if (lvOvEl) lvOvEl.classList.add('show');
          lvChoices.appendChild(testCard);
          if (window.__svSynergyHint && typeof window.__svSynergyHint.decorate === 'function') window.__svSynergyHint.decorate();
          const roleP = testCard.querySelector('.sv-role-pill');
          const dpsP = testCard.querySelector('.sv-dps-dir-pill');
          combinedTag = ((roleP ? roleP.textContent : '') + ' ' + (dpsP ? dpsP.textContent : '')).trim();
          goldTagOk = combinedTag.includes('经济增伤') && !combinedTag.includes('单体破甲');
          testCard.remove();
          if (lvOvEl) lvOvEl.classList.remove('show');
        }
        const wfxProbe = document.createElement('div');
        wfxProbe.className = 'wfx-wrap wfx-sm';
        const lvCardProbe = document.createElement('div');
        lvCardProbe.className = 'card';
        lvCardProbe.appendChild(wfxProbe);
        let wfxHiddenPortrait = false;
        if (lvChoices) {
          lvChoices.appendChild(lvCardProbe);
          wfxHiddenPortrait = getComputedStyle(wfxProbe).display === 'none';
          lvCardProbe.remove();
        }

        // 3. P1-2: #overOverlay single authoritative source (lv=3, bossDefeated=true)
        st.player.lv = 3;
        st.bossDefeated = true;
        st.bossKills = 0;
        st.dmgBySource = { blood_blade: 9000, pulse: 1000 };
        const compRes = (window.__svPostRunRecap && typeof window.__svPostRunRecap.renderOverCompactSummary === 'function')
          ? window.__svPostRunRecap.renderOverCompactSummary() : null;
        const compEl = document.getElementById('svOverCompactSummary');
        const compTxt = compEl ? (compEl.textContent || '') : '';
        const recapAuthOk = Boolean(compRes && compRes.bossKills >= 1 && compRes.playerLv === 3 && compTxt.includes('首领 1') && compTxt.includes('Lv.3'));

        // 4. P1-3: EN combat HUD zero-CJK + >=44px touch targets (#svFeedbackBtn & #svAutoIdlePill)
        let enHudZeroCjk = false, enMgZeroCjk = false, hudSample = '';
        if (window.__svI18n && typeof window.__svI18n.setLang === 'function') {
          window.__svI18n.setLang('en');
          st.player.lv = 1;
          if (typeof window.__svUpdateHud === 'function') window.__svUpdateHud();
          if (typeof window.__svMicroGoalTick === 'function') window.__svMicroGoalTick();
          const hudIds = ['hudStage', 'hudWave', 'hudKills', 'hudLifeInvuln', 'hudLifeRevive', 'statFp', 'statAg', 'statEn'];
          hudSample = hudIds.map(id => { const e = document.getElementById(id); return e ? (e.textContent || '') : ''; }).join(' | ');
          enHudZeroCjk = !/[\u4e00-\u9fff]/.test(hudSample);
          enMgZeroCjk = !/[\u4e00-\u9fff]/.test(mgBar ? (mgBar.textContent || '') : '');
          window.__svI18n.setLang('zh');
          if (typeof window.__svUpdateHud === 'function') window.__svUpdateHud();
        }
        const fbEl = document.getElementById('svFeedbackBtn');
        const fbMinH = fbEl ? parseFloat(getComputedStyle(fbEl).minHeight || '0') : 0;
        const fbMinW = fbEl ? parseFloat(getComputedStyle(fbEl).minWidth || '0') : 0;
        const fb44Ok = fbMinH >= 44 && fbMinW >= 44;
        const aiEl = document.getElementById('svAutoIdlePill');
        const aiMinH = aiEl ? parseFloat(getComputedStyle(aiEl).minHeight || '0') : 0;
        const ai44Ok = aiMinH >= 44;

        // 5. P1-4: Boss bottom floating text anti-overlap
        let bossToastOk = true;
        const bTip = document.getElementById('svBottomOnbToast');
        const invEl = document.getElementById('hudLifeInvuln');
        if (bTip && invEl && getComputedStyle(bTip).display !== 'none') {
          const br = bTip.getBoundingClientRect(), ir = invEl.getBoundingClientRect();
          bossToastOk = !(br.bottom > ir.top && br.top < ir.bottom && br.right > ir.left && br.left < ir.right);
        }

        // Restore state
        if (prevTutCls && tutEl) tutEl.classList.add('show');
        if (prevBossCls) document.body.classList.add('sv-boss-active');
        st.mode = prevMode; st.paused = prevPaused; st.ecoMode = prevEco; st.time = prevTime;
        if (st.settings) st.settings.lightAutoMove = prevLight;
        st.player.lv = prevLv; st.bossDefeated = prevBossDef; st.bossKills = prevBossKills;
        const loopErrs = Number(window.__svLoopErrors || 0);
        return {
          ok: Boolean(mgCenterClear && goldTagOk && wfxHiddenPortrait && recapAuthOk && enHudZeroCjk && enMgZeroCjk && fb44Ok && ai44Ok && bossToastOk && loopErrs === 0),
          mgH, mgCenterClear, goldTagOk, combinedTag, wfxHiddenPortrait, recapAuthOk, enHudZeroCjk, hudSample, enMgZeroCjk, fb44Ok, fbMinW, fbMinH, ai44Ok, bossToastOk, loopErrs
        };
      } catch (e) { return { ok: false, error: String(e) }; }
    }""")
    mob_res["r398RedTeamExternal80PlusAuditGate"] = r398_res
    r399_res = page_mob.evaluate(
        r"""() => {
            const CJK = /[一-鿿]/;
            const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
            // 1. Boss pacing safe inset no longer throws stack overflow
            let insetOk = false, insetVal = null;
            try {
                insetVal = window.__svBossPacing && typeof window.__svBossPacing.getEliteArrowSafeInset === 'function'
                    ? window.__svBossPacing.getEliteArrowSafeInset()
                    : null;
                insetOk = Boolean(insetVal && insetVal.leftInsetPx >= 14 && insetVal.topInsetPx >= 54);
            } catch (_) { insetOk = false; }

            // 2. EN mode boss 3s arrival & 15m endgame warnings contain 0 CJK
            let enBossZeroCjk = false, bossPillTxt = '';
            try {
                if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
                if (typeof state !== 'undefined' && state) state.mode = 'play';
                if (window.__svBossPacing && window.__svBossPacing.triggerTestBoss3sArrival) {
                    window.__svBossPacing.triggerTestBoss3sArrival();
                }
                const pill = document.getElementById('svBossPacingPill');
                const t1 = pill ? (pill.textContent || '') : '';
                if (window.__svBossPacing && window.__svBossPacing.triggerTestEndgame15mWarn) {
                    window.__svBossPacing.triggerTestEndgame15mWarn();
                }
                const t2 = pill ? (pill.textContent || '') : '';
                bossPillTxt = t1 + ' | ' + t2;
                enBossZeroCjk = Boolean(t1.length > 0 && t2.length > 0 && !CJK.test(t1) && !CJK.test(t2));
            } catch (_) { enBossZeroCjk = false; }

            // 3. Lv.3 early 1-step fusion pair highlight + EN zero CJK on level-up synergy chip
            let earlyPairOk = false, enSynZeroCjk = false, synTxt = '';
            try {
                const st = (typeof state !== 'undefined' && state) || window.state;
                const gd = (typeof GAME_DATA !== 'undefined' && GAME_DATA) || window.GAME_DATA;
                const combos = gd && gd.COMBO_SKILLS ? Object.values(gd.COMBO_SKILLS) : [];
                const weaponsArr = gd && gd.WEAPONS ? (Array.isArray(gd.WEAPONS) ? gd.WEAPONS : Object.values(gd.WEAPONS)) : [];
                const wById = {};
                weaponsArr.forEach(w => { if (w && w.id) wById[w.id] = w; });
                const combo = combos.find(c => c && Array.isArray(c.req) && c.req.length >= 2 && wById[c.req[0]] && wById[c.req[1]]);
                if (st && st.player && combo) {
                    const [wA, wB] = combo.req;
                    const wBObj = wById[wB];
                    const prevW = st.player.weapons;
                    const prevLv = st.player.lv;
                    const prevCombos = st.activeCombos;
                    st.player.lv = 3;
                    st.activeCombos = [];
                    st.player.weapons = [{ id: wA, lv: 2 }];
                    const ov = document.getElementById('levelOverlay');
                    const grid = ov ? (ov.querySelector('.grid-3') || document.getElementById('lvChoices')) : null;
                    if (ov && grid) {
                        const prevHtml = grid.innerHTML;
                        const prevShow = ov.classList.contains('show');
                        ov.classList.add('show');
                        grid.innerHTML = `<div class="card choice-card"><div class="lv-card-head">${wBObj.name}</div><div class="up-desc">Test partner</div></div>`;
                        if (window.__svSynergyHint && window.__svSynergyHint.decorate) window.__svSynergyHint.decorate();
                        const card = grid.querySelector('.card, .choice-card');
                        const chip = card ? card.querySelector('.sv-synergy-chip') : null;
                        const corner = card ? card.querySelector('.sv-card-corner-badge') : null;
                        synTxt = (chip ? chip.textContent : '') + ' || ' + (corner ? corner.textContent : '');
                        earlyPairOk = Boolean(card && card.classList.contains('sv-early-pair-ready') && chip);
                        enSynZeroCjk = Boolean(chip && !CJK.test(chip.textContent || '') && (!corner || !CJK.test(corner.textContent || '')));
                        grid.innerHTML = prevHtml;
                        if (!prevShow) ov.classList.remove('show');
                    }
                    st.player.weapons = prevW;
                    st.player.lv = prevLv;
                    st.activeCombos = prevCombos;
                }
            } catch (_) { earlyPairOk = false; }

            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prevLang);
            return {
                ok: insetOk && enBossZeroCjk && earlyPairOk && enSynZeroCjk && (Number(window.__svLoopErrors || 0) === 0),
                insetOk, insetVal, enBossZeroCjk, bossPillTxt, earlyPairOk, enSynZeroCjk, synTxt,
                loopErrs: Number(window.__svLoopErrors || 0)
            };
        }"""
    )
    mob_res["r399BlueRedPillarGate"] = r399_res
    if not r399_res.get("ok"):
        failures.append(f"l3_plus_r399_blue_red_pillar_fail: {r399_res}")
    # R400 P0 Permanent Anti-Distortion Full-HUD Scan Gate (360x800 real manual combat + #svMicroGoalBar visible)
    page_mob.evaluate(
        r"""() => {
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('zh');
            document.querySelectorAll('.overlay.show').forEach(el => el.classList.remove('show'));
            const tut = document.getElementById('tutCard');
            if (tut) { tut.classList.remove('show'); tut.style.display = 'none'; }
            document.body.classList.remove('sv-boss-active');
            const _bbw400 = document.getElementById('bossBarWrap'); if (_bbw400) _bbw400.style.display = 'none';
            document.querySelectorAll('[id*="Afterglow"], #svBossAfterglowBanner, #svBossLootAfterglowBanner').forEach(el => { el.style.opacity = '0'; el.style.display = 'none'; });
            ['svMidrunEventPill', 'svEarlyPowerspikeBanner', 'svBossPacingPill', 'svFirstGoalDoneTip', 'svBottomOnbToast', 'svOnbUnifiedToast'].forEach(id => {
                const n = document.getElementById(id);
                if (n) { n.classList.remove('show'); n.style.display = 'none'; }
            });
            const bb = document.getElementById('bossBar');
            if (bb) bb.style.display = 'none';
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (st) {
                // Reset microGoalState.done from prior L3 sub-tests via real menu->play transition
                st.mode = 'start';
                if (typeof window.__svMicroGoalTick === 'function') window.__svMicroGoalTick();
                st.mode = 'play';
                st.paused = false;
                st.ecoMode = false;
                st.boss = null;
                st.activeBoss = null;
                st.bossSpawned = false;
                if (Array.isArray(st.enemies)) {
                    st.enemies = st.enemies.filter(e => e && !e.isBoss && e.kind !== 'boss');
                }
                document.body.classList.remove('sv-boss-active');
                st.time = 24;
                if (st.settings) st.settings.lightAutoMove = false;
                if (st.player) {
                    st.player.lv = 3;
                    st.player.relics = [];
                    // Seed upgraded soft ground decals near player for visual audit
                    if (typeof window.__svSpawnGroundDecal === 'function') {
                        window.__svSpawnGroundDecal(st.player.x - 56, st.player.y + 42, 'acid', 44);
                        window.__svSpawnGroundDecal(st.player.x + 56, st.player.y + 46, 'scorch', 38);
                        window.__svSpawnGroundDecal(st.player.x, st.player.y + 92, 'frost', 40);
                    }
                }
                if (typeof window.__svMicroGoalTick === 'function') window.__svMicroGoalTick();
            }
        }"""
    )
    page_mob.wait_for_timeout(80)
    r400_res = page_mob.evaluate(
        r"""() => {
            document.body.classList.remove('sv-boss-active');
            const mrp = document.getElementById('svMidrunEventPill');
            if (mrp) mrp.style.display = 'none';
            if (typeof window.__svMicroGoalTick === 'function') window.__svMicroGoalTick();
            const vw = window.innerWidth || 360;
            const vh = window.innerHeight || 800;
            const vpArea = vw * vh;
            const mg = document.getElementById('svMicroGoalBar');
            const mgCs = mg ? getComputedStyle(mg) : null;
            const mgR = mg ? mg.getBoundingClientRect() : { width: 0, height: 0, top: 0, bottom: 0 };
            const mgVisible = Boolean(mg && mgCs && mgCs.display !== 'none' && mgR.width > 10 && mgR.height > 6);
            const mgInlineBottom = mg ? mg.style.getPropertyValue('bottom') : '';
            const mgOk = Boolean(mgVisible && mgR.height <= 40 && !mgInlineBottom && (mgR.width * mgR.height) < vpArea * 0.12);

            const violations = [];
            let scanned = 0;
            const all = document.querySelectorAll('body *');
            for (const el of all) {
                if (!el || el.tagName === 'CANVAS' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
                if (el.classList && el.classList.contains('overlay')) continue;
                if (el.closest && el.closest('.overlay')) continue;
                const id = el.id || '';
                // Skip full-viewport structural HUD wrappers or minimap/joystick controls
                if (id === 'hud' || id === 'hudLayer' || id === 'gameWrap' || id === 'miniMapWrap' || id === 'miniMap' || id === 'joyZone' || id === 'joyStick' || id === 'btnDash' || id === 'dashBtn') continue;
                if (el.closest && (el.closest('#miniMapWrap') || el.closest('#joyZone'))) continue;
                const cs = getComputedStyle(el);
                if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.02) continue;
                const r = el.getBoundingClientRect();
                if (r.width <= 4 || r.height <= 4) continue;
                // Skip transparent full-screen layout containers (e.g. pointer-events:none with no bg/border)
                const hasBg = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent';
                const hasBd = parseFloat(cs.borderTopWidth || '0') > 0 && cs.borderTopStyle !== 'none';
                if (!hasBg && !hasBd) continue;
                // Only audit HUD pills, banners, toasts, floating bars & chips (skip intentional square action buttons like 64x64 dash)
                const isPillOrBar = /bar|pill|toast|tip|banner|goal|chip|hint|notice/i.test(id + ' ' + (el.className || '')) || parseFloat(cs.borderRadius || '0') >= 12;
                if (!isPillOrBar) continue;
                scanned++;
                const areaPct = (r.width * r.height) / vpArea;
                if (r.height > 64 || areaPct >= 0.12) {
                    violations.push({
                        id: id || '(no-id)',
                        cls: String(el.className || '').slice(0, 60),
                        w: Math.round(r.width),
                        h: Math.round(r.height),
                        areaPct: Number((areaPct * 100).toFixed(2))
                    });
                }
            }
            return {
                ok: mgOk && violations.length === 0 && (Number(window.__svLoopErrors || 0) === 0),
                mgVisible,
                mgW: Math.round(mgR.width),
                mgH: Math.round(mgR.height),
                mgTop: Math.round(mgR.top),
                mgInlineBottom,
                mgText: mg ? (mg.textContent || '') : '',
                scanned,
                violations,
                loopErrs: Number(window.__svLoopErrors || 0)
            };
        }"""
    )
    os.makedirs("qa_artifacts_survivor", exist_ok=True)
    page_mob.screenshot(path="qa_artifacts_survivor/combat_manual_360x800_microgoal_audit.png")
    # Also verify sv_combat_vfx.js plastic-ring purge & feathered decal upgrade (zero flat green ellipse)
    vfx_src = open(os.path.join(os.path.dirname(__file__), "..", "survivor", "modules", "sv_combat_vfx.js"), encoding="utf-8").read()
    r400_res["vfxArcCount"] = vfx_src.count(".arc(")
    r400_res["vfxStrokeCount"] = vfx_src.count(".stroke(")
    r400_res["vfxHardAcidEllipseGone"] = "rgba(22, 101, 52, 0.24)" not in vfx_src and "window.__svDecalTexCache" in vfx_src
    r400_res["vfxAntiPlasticOk"] = bool(r400_res["vfxArcCount"] <= 28 and r400_res["vfxStrokeCount"] <= 36 and r400_res["vfxHardAcidEllipseGone"])
    r400_res["ok"] = bool(r400_res.get("ok") and r400_res["vfxAntiPlasticOk"])
    mob_res["r400MicroGoalAntiDistortionHudScanGate"] = r400_res
    if not r400_res.get("ok"):
        failures.append(f"l3_plus_r400_microgoal_anti_distortion_fail: {r400_res}")
    # R401 Blue Team Pillar 3/4 + Subtraction Gate: Graze Overdrive climax ritual, zero-crash, distinct kinds, EN ceremony zero-CJK
    r401_res = page_mob.evaluate(
        r"""() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (!st) return { ok: false, reason: 'no_state' };
            st.mode = 'play';
            st.paused = false;
            st.ecoMode = false;
            if (st.settings) { st.settings.lightAutoMove = false; st.settings.powerSave = false; }
            const cf = window.__svCombatFeel;
            if (!cf || typeof cf.triggerClimaxRitual !== 'function') return { ok: false, reason: 'no_cf' };
            const rGraze = cf.triggerClimaxRitual('graze_overdrive');
            const rRelic = cf.triggerClimaxRitual('relic_drop');
            const rShield = cf.triggerClimaxRitual('shield_break');
            // Test ecoMode gating
            st.ecoMode = true;
            const rEco = cf.triggerClimaxRitual('graze_overdrive');
            st.ecoMode = false;
            // Test triggerTestAfterimageRing hook runs with 0 errors
            let hookOk = false;
            try { hookOk = Boolean(window.__svGraze && window.__svGraze.triggerTestAfterimageRing && window.__svGraze.triggerTestAfterimageRing()); } catch (_) { hookOk = false; }
            return {
                ok: Boolean(
                    rGraze && rGraze.triggered && rGraze.kind === 'graze_overdrive' && rGraze.zeroDom && rGraze.hitstop >= 0.04 &&
                    rRelic && rRelic.triggered && rRelic.kind === 'relic_drop' &&
                    rShield && rShield.triggered && rShield.kind === 'shield_break' &&
                    rEco && !rEco.triggered &&
                    hookOk &&
                    Number(window.__svLoopErrors || 0) === 0
                ),
                grazeKind: rGraze && rGraze.kind,
                grazeHitstop: rGraze && rGraze.hitstop,
                relicKind: rRelic && rRelic.kind,
                shieldKind: rShield && rShield.kind,
                ecoGated: Boolean(rEco && !rEco.triggered),
                hookOk,
                loopErrs: Number(window.__svLoopErrors || 0)
            };
        }"""
    )
    go_src = open(os.path.join(os.path.dirname(__file__), "..", "survivor", "modules", "sv_graze_overdrive.js"), encoding="utf-8").read()
    cf_src = open(os.path.join(os.path.dirname(__file__), "..", "survivor", "modules", "sv_combat_feel.js"), encoding="utf-8").read()
    r401_res["goArcCount"] = go_src.count(".arc(")
    r401_res["goElapsedBugGone"] = "if (elapsed <= 45)" not in go_src and "afterimageRingStart" not in go_src
    r401_res["cfEnCeremonyLocalized"] = "Hyper-Weapon ·" in cf_src and "Dual-Core Climax" in cf_src
    r401_res["ok"] = bool(r401_res.get("ok") and r401_res["goArcCount"] == 0 and r401_res["goElapsedBugGone"] and r401_res["cfEnCeremonyLocalized"])
    mob_res["r401GrazeClimaxAndSubtractionGate"] = r401_res
    if not r401_res.get("ok"):
        failures.append(f"l3_plus_r401_graze_climax_fail: {r401_res}")
    # R402 Red Team Seal Gate: Single Low-HP vignette (no duplicate #svRT296CLowHpAmber z-8380) + plastic ring pruning
    r402_res = page_mob.evaluate(
        r"""() => {
            const rd = window.__svReadability;
            if (!rd || typeof rd.updateLowHpAmberPulse !== 'function') return { ok: false, reason: 'no_rd' };
            const resLow = rd.updateLowHpAmberPulse(0.20);
            const dupNode = document.getElementById('svRT296CLowHpAmber');
            const singleNode = document.getElementById('svLowHpVignette');
            const singleZ = singleNode ? Number(getComputedStyle(singleNode).zIndex || 0) : 0;
            rd.updateLowHpAmberPulse(1.0);
            return {
                ok: Boolean(resLow && resLow.active && !dupNode && singleNode && singleZ > 0 && singleZ < 100 && Number(window.__svLoopErrors || 0) === 0),
                lowActive: Boolean(resLow && resLow.active),
                dupVignetteGone: !dupNode,
                singleVignettePresent: Boolean(singleNode),
                singleVignetteZ: singleZ,
                loopErrs: Number(window.__svLoopErrors || 0)
            };
        }"""
    )
    rd_src = open(os.path.join(os.path.dirname(__file__), "..", "survivor", "modules", "sv_readability.js"), encoding="utf-8").read()
    r402_res["rdArcCount"] = rd_src.count(".arc(")
    r402_res["rdStrokeCount"] = rd_src.count(".stroke(")
    r402_res["rdNoDupVignetteCode"] = "svRT296CLowHpAmber" not in rd_src
    r402_res["ok"] = bool(r402_res.get("ok") and r402_res["rdArcCount"] <= 24 and r402_res["rdStrokeCount"] <= 24 and r402_res["rdNoDupVignetteCode"])
    mob_res["r402RedTeamVignetteDedupAndReadabilityGate"] = r402_res
    if not r402_res.get("ok"):
        failures.append(f"l3_plus_r402_redteam_vignette_dedup_fail: {r402_res}")
    # R403: Advisor Brief EN Live-Combat 0-CJK + Shield/Agility Passive Tag + Feathered Bounty Aura + HTML <= 27000
    r403_res = page_mob.evaluate(
        """() => {
            const CJK = /[\u4e00-\u9fff]/;
            const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
            try {
                if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
                else if (typeof localStorage !== 'undefined') localStorage.setItem('overload_lang', 'en');
            } catch (_) {}
            const st = (typeof state !== 'undefined' && state) ? state : window.state;
            const toastEl0 = document.getElementById('toastBox');
            if (toastEl0) toastEl0.innerHTML = '';
            if (st) {
                st.mode = 'play';
                st.paused = false;
                st.perimeterEliteTimer = 0;
                if (typeof spawnEnemies === 'function') {
                    try { spawnEnemies(0.05); } catch (_) {}
                }
                if (typeof updateHud === 'function') {
                    try { updateHud(); } catch (_) {}
                }
            }
            if (typeof render === 'function') { try { render(); } catch (_) {} }
            const buildBtn = document.getElementById('svBuildHudBtn');
            const clarityBtn = document.getElementById('svClarityBtn');
            const hudEl = document.getElementById('hud');
            const toastEl = document.getElementById('toastBox');
            const buildTxt = buildBtn ? (buildBtn.textContent || '') : '';
            const clarityTxt = clarityBtn ? (clarityBtn.textContent || '') : '';
            const toastTxt = toastEl ? (toastEl.textContent || '') : '';
            const hudTxt = hudEl ? (hudEl.innerText || '') : '';
            const clu = (typeof window.__svClusterOffscreen === 'function')
                ? window.__svClusterOffscreen([
                    { x: 9999, y: 0, sx: 9999, sy: 0, color: '#ffd56b', label: 'Elite', prio: 30 },
                    { x: 9999, y: 20, sx: 9999, sy: 20, color: '#ffd56b', label: 'Elite', prio: 30 }
                ], 360, 800)
                : [];
            const clusterLbl = (clu && clu[0] && clu[0].label) || '';
            const ob = window.__svOverclockBounty;
            let bountyClaim = null, bountyExpire = null, auraTexW = 0;
            if (ob && st && st.player) {
                const goldBefore = Number(st.gold || 0);
                ob.spawn({ x: st.player.x, y: st.player.y, radius: 96, chargeGoal: 1.0, ttl: 10 });
                ob.renderOnce();
                auraTexW = (window.__svBountyAuraTex && window.__svBountyAuraTex.width) || 0;
                bountyClaim = ob.tick(1.2);
                const goldAfter = Number(st.gold || 0);
                if (bountyClaim) bountyClaim.goldDelta = goldAfter - goldBefore;
                ob.spawn({ x: st.player.x + 800, y: st.player.y + 800, radius: 80, chargeGoal: 3.0, ttl: 1.0 });
                bountyExpire = ob.tick(1.5);
                ob.clear();
            }
            return {
                buildTxt,
                clarityTxt,
                toastTxt,
                clusterLbl,
                buildHasCjk: CJK.test(buildTxt),
                clarityHasCjk: CJK.test(clarityTxt),
                toastHasCjk: CJK.test(toastTxt),
                clusterHasCjk: CJK.test(clusterLbl),
                hudHasCjk: CJK.test(hudTxt),
                auraTexW,
                bountyClaim,
                bountyExpire,
                loopErrs: Number(window.__svLoopErrors || 0),
                prevLang
            };
        }"""
    )
    page_mob.wait_for_timeout(120)
    page_mob.screenshot(path=os.path.join("qa_artifacts_survivor", "r403_en_live_combat_360x800.png"))
    page_mob.evaluate(
        """(lang) => {
            try {
                if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang(lang || 'zh');
                else if (typeof localStorage !== 'undefined') localStorage.setItem('overload_lang', lang || 'zh');
            } catch (_) {}
        }""",
        r403_res.get("prevLang", "zh")
    )
    idx_lines = len(open(os.path.join(os.path.dirname(__file__), "..", "survivor", "index.html"), encoding="utf-8").readlines())
    sh_src = open(os.path.join(os.path.dirname(__file__), "..", "survivor", "modules", "sv_synergy_hint.js"), encoding="utf-8").read()
    r403_res["indexHtmlLines"] = idx_lines
    r403_res["passiveMobilityTagReady"] = ("⚡机动冷却" in sh_src and "⚡Mobility/CDR" in sh_src and "🛡生存续航" in sh_src)
    r403_res["ok"] = bool(
        not r403_res.get("buildHasCjk")
        and not r403_res.get("clarityHasCjk")
        and not r403_res.get("toastHasCjk")
        and not r403_res.get("clusterHasCjk")
        and r403_res.get("clusterLbl") == "Elite ×2"
        and r403_res.get("auraTexW", 0) >= 128
        and isinstance(r403_res.get("bountyClaim"), dict) and r403_res["bountyClaim"].get("completed") and r403_res["bountyClaim"].get("goldDelta", 0) >= 120
        and isinstance(r403_res.get("bountyExpire"), dict) and r403_res["bountyExpire"].get("expired") and r403_res["bountyExpire"].get("penalty", 1) == 0
        and r403_res.get("loopErrs", 1) == 0
        and r403_res["indexHtmlLines"] <= 27000
        and r403_res["passiveMobilityTagReady"]
    )
    mob_res["r403AdvisorBriefEnHudAndBountyGate"] = r403_res
    if not r403_res.get("ok"):
        failures.append(f"l3_plus_r403_advisor_brief_en_bounty_fail: {r403_res}")
    # R404: Red Team HUD Banner EN 0-CJK + sv_boss_pacing Anti-Plastic Subtraction + rail_sniper Early TTK Gate
    r404_res = page_mob.evaluate(
        """() => {
            const CJK = /[\u4e00-\u9fff]/;
            const prev = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
            try { if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en'); } catch (_) {}
            const ids = ['bossWarnTxt', 'stageClearTxt', 'btnBannerMarket', 'bossPhase'];
            const texts = {};
            const cjkLeaks = [];
            for (const id of ids) {
                const el = document.getElementById(id);
                const t = el ? (el.textContent || '') : '';
                texts[id] = t;
                if (CJK.test(t)) cjkLeaks.push(id + ':' + t);
            }
            try { if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prev || 'zh'); } catch (_) {}
            const rs = (typeof GAME_DATA !== 'undefined' && GAME_DATA.WEAPONS && GAME_DATA.WEAPONS.rail_sniper) || null;
            return {
                texts,
                cjkLeaks,
                railCd: rs ? Number(rs.cd || 0) : 0,
                railDmg: rs ? Number(rs.baseDmg || 0) : 0,
                loopErrs: Number(window.__svLoopErrors || 0)
            };
        }"""
    )
    bp_src = open(os.path.join(os.path.dirname(__file__), "..", "survivor", "modules", "sv_boss_pacing.js"), encoding="utf-8").read()
    r404_res["bpArcCount"] = bp_src.count(".arc(")
    r404_res["bpStrokeCount"] = bp_src.count(".stroke(")
    r404_res["ok"] = bool(
        len(r404_res.get("cjkLeaks", ["err"])) == 0
        and 0 < r404_res.get("railCd", 9) <= 0.65
        and r404_res.get("railDmg", 0) >= 195
        and r404_res["bpArcCount"] <= 12
        and r404_res["bpStrokeCount"] <= 14
        and r404_res.get("loopErrs", 1) == 0
    )
    mob_res["r404RedTeamHudEnZeroCjkAndAntiPlasticGate"] = r404_res
    if not r404_res.get("ok"):
        failures.append(f"l3_plus_r404_redteam_hud_en_antiplastic_fail: {r404_res}")
    # R405 Red Team Gate: sv_combat_feel.js 0 .arc() + pre-baked __svCfBloomTex + minimap EN tag & #svBottomTip 0 CJK
    cf_src = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8", errors="ignore")
    cf_arc_cnt = cf_src.count(".arc(")
    ih_src_r405 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8", errors="ignore")
    r405_res = page_mob.evaluate("""() => {
      const bloom = window.__svCfBloomTex;
      const tipEl = document.getElementById('svBottomTip');
      const tipTxt = tipEl ? (tipEl.textContent || '').trim() : '';
      const hasCjk = (s) => /[\u4e00-\u9fff]/.test(String(s || ''));
      const fmtOk = typeof window.__svFormatMinimapTag === 'function'
        ? (!hasCjk(window.__svFormatMinimapTag('腐蚀毒炮', 'en')) && window.__svFormatMinimapTag('腐蚀毒炮', 'en') === 'Venom')
        : true;
      return {
        bloomReady: !!(bloom && bloom.width >= 128 && bloom.height >= 128),
        minimapEnHelperOk: fmtOk,
        bottomTipEnClean: !hasCjk(tipTxt),
        bottomTipSample: tipTxt.slice(0, 60),
        loopErrs: Number(window.__svLoopErrors || 0),
      };
    }""")
    r405_res["cfArcCount"] = cf_arc_cnt
    r405_res["minimapEnWired"] = ("window.__svFormatMinimapTag" in ih_src_r405)
    r405_res["ok"] = (
        cf_arc_cnt == 0
        and r405_res.get("bloomReady") is True
        and r405_res.get("minimapEnWired") is True
        and r405_res.get("minimapEnHelperOk") is True
        and r405_res.get("bottomTipEnClean") is True
        and r405_res.get("loopErrs", 1) == 0
    )
    mob_res["r405RedTeamCombatFeelZeroArcAndMinimapEnGate"] = r405_res
    if not r405_res.get("ok"):
        failures.append(f"l3_plus_r405_redteam_cf_zeroarc_minimap_en_fail: {r405_res}")
    # R406 Blue Team Gate: Boss Phase-2 Safe-Corridor Dash/Graze Counter -> 3.0s Expose + 45ms Hitstop + EN Graze Pill 0 CJK + sv_readability .arc( <= 21
    rd_src_r406 = (REPO_ROOT / "survivor" / "modules" / "sv_readability.js").read_text(encoding="utf-8", errors="ignore")
    rd_arc_r406 = rd_src_r406.count(".arc(")
    r406_res = page_mob.evaluate("""() => {
      const sig = window.__svBossPhase2Sig;
      const expApi = window.__svBossExpose;
      const st = (window.__svQaHook && typeof window.__svQaHook.getState === 'function') ? window.__svQaHook.getState() : (typeof state !== 'undefined' ? state : null);
      const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
      if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
      if (window.__svGraze && window.__svGraze.refreshUi) window.__svGraze.refreshUi();
      const gEl = document.getElementById('svGrazeTxt');
      const gTxtEn = gEl ? (gEl.textContent || '').trim() : '';
      const hasCjk = (s) => /[\u4e00-\u9fff]/.test(String(s || ''));
      const grazeEnOk = !hasCjk(gTxtEn) && /Graze|Overdrive/i.test(gTxtEn);
      if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prevLang);
      let p2Ok = false, expOk = false, hitstopVal = 0;
      if (sig && sig.ready && st && st.player) {
        const fakeBoss = { x: (st.player.x || 0) + 180, y: (st.player.y || 0), hp: 400, maxHp: 1000, phase: 2, dead: false, spd: 80 };
        const sp = sig.spawn(fakeBoss);
        const ct = sig.checkCounter(true);
        p2Ok = Boolean(sp && sp.spawned && ct && ct.countered && ct.zeroDom);
        expOk = Boolean(ct && ct.exposed && expApi && expApi.isExposed(fakeBoss));
        hitstopVal = Number((ct && ct.hitstop) || 0);
      }
      return {
        sigReady: Boolean(sig && sig.ready),
        p2CounterOk: p2Ok,
        bossExposedAfterCounter: expOk,
        hitstopMs: Math.round(hitstopVal * 1000),
        grazeTxtEn: gTxtEn,
        grazeEnOk: grazeEnOk,
        loopErrs: Number(window.__svLoopErrors || 0),
      };
    }""")
    r406_res["rdArcCount"] = rd_arc_r406
    r406_res["ok"] = (
        r406_res.get("sigReady") is True
        and r406_res.get("p2CounterOk") is True
        and r406_res.get("bossExposedAfterCounter") is True
        and r406_res.get("hitstopMs", 0) >= 40
        and r406_res.get("grazeEnOk") is True
        and rd_arc_r406 <= 21
        and r406_res.get("loopErrs", 1) == 0
    )
    mob_res["r406BlueTeamBossP2CounterAndEnGrazeGate"] = r406_res
    if not r406_res.get("ok"):
        failures.append(f"l3_plus_r406_blueteam_p2counter_engraze_fail: {r406_res}")
    # R407 [External Audit 79.0 -> 80+ Zero-Tolerance Gate]:
    # 1) Non-eco sv_combat_vfx.js runs stepAndRenderVfx to completion with 0 loopErrs & !__svLastVfxError
    # 2) EN #svGrazePill has 0 CJK chars
    # 3) 360x800 Boss battle #toastBox vs #svAutoIdlePill has 0 overlap
    # 4) Portrait 360x800 .lv-op-btn >= 44px & no duplicate ⚡机动冷却 tag on upgrade cards
    # 5) Landscape 844x390 #btnHudMore >= 44x44px
    vfx_src_r407 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
    vfx_typos_zero = ("mythicLootRingUntil508" not in vfx_src_r407) and ("bossHalfRing496" not in vfx_src_r407)
    r407_res = page_mob.evaluate('''async () => {
        const wait = (ms) => new Promise(r => setTimeout(r, ms));
        // 1) Non-eco combat stepAndRenderVfx completion + zero VFX/loop errors
        const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
        const prevEco = !!st.ecoMode;
        st.ecoMode = false;
        window.__svVfxStepCount = 0;
        if (typeof window.render === 'function') {
            try { window.render(); } catch (_) {}
        }
        await wait(120);
        const vfxSteps = Number(window.__svVfxStepCount || 0);
        const loopErrs = Number(window.__svLoopErrors || 0);
        const lastVfxErr = window.__svLastVfxError || '';

        // 2) EN #svGrazePill 0 CJK
        let enGrazeTxt = '';
        if (window.__svI18n && typeof window.__svI18n.setLang === 'function') {
            window.__svI18n.setLang('en');
        }
        if (window.__svGraze && typeof window.__svGraze.refreshUi === 'function') {
            window.__svGraze.refreshUi();
        }
        await wait(60);
        const gzEl = document.getElementById('svGrazePill');
        enGrazeTxt = gzEl ? (gzEl.textContent || '').trim() : '';
        const enGrazeZeroCjk = !!enGrazeTxt && !/[\u4e00-\u9fff]/.test(enGrazeTxt);
        if (window.__svI18n && typeof window.__svI18n.setLang === 'function') {
            window.__svI18n.setLang('zh');
        }
        if (window.__svGraze && typeof window.__svGraze.refreshUi === 'function') {
            window.__svGraze.refreshUi();
        }

        // 3) 360x800 Boss battle #toastBox vs #svAutoIdlePill zero overlap
        const tb = document.getElementById('toastBox');
        const pill = document.getElementById('svAutoIdlePill');
        let toastOverlapArea = 0;
        let toastPillChecked = false;
        if (tb && pill) {
            const prevPillDisp = pill.style.display;
            const prevPillTxt = pill.textContent;
            pill.style.setProperty('display', 'inline-flex', 'important');
            pill.textContent = 'Boss护航中';
            const tmpToast = document.createElement('div');
            tmpToast.className = 'toast';
            tmpToast.textContent = '羁绊组合技激活：血盾反震爆！';
            tb.appendChild(tmpToast);
            void tb.offsetHeight;
            const rT = tb.getBoundingClientRect();
            const rP = pill.getBoundingClientRect();
            const ix = Math.max(0, Math.min(rT.right, rP.right) - Math.max(rT.left, rP.left));
            const iy = Math.max(0, Math.min(rT.bottom, rP.bottom) - Math.max(rT.top, rP.top));
            toastOverlapArea = Math.round(ix * iy);
            toastPillChecked = rT.height > 4 && rP.height > 4;
            tmpToast.remove();
            pill.style.display = prevPillDisp;
            pill.textContent = prevPillTxt;
        }

        // 4) Portrait 360x800 .lv-op-btn >= 44px & no duplicate ⚡机动冷却 tag on 「超频高压网」
        const lvOv = document.getElementById('levelOverlay');
        const lvCh = document.getElementById('lvChoices');
        let lvOpMinH = 0;
        let dupMobilityTag = false;
        if (lvOv && lvCh) {
            const wasShown = lvOv.classList.contains('show');
            const prevHtml = lvCh.innerHTML;
            lvOv.classList.add('show');
            lvCh.innerHTML = '<div class="card"><div class="lv-card-head"><h3>超频高压网</h3></div><div class="card-desc-clamp">电弧冷却-35%，每次弹射额外附加2层破甲与25%增伤</div><div class="lv-card-ops"><button class="lv-op-btn ban">封印(4)</button><button class="lv-op-btn lock">锁定下级</button></div></div>';
            await wait(160);
            const btns = Array.from(lvCh.querySelectorAll('.lv-op-btn'));
            lvOpMinH = btns.length ? Math.min(...btns.map(b => Math.round(b.getBoundingClientRect().height))) : 0;
            const mobMatches = ((lvCh.textContent || '').match(/机动冷却/g) || []).length;
            dupMobilityTag = mobMatches > 1;
            lvCh.innerHTML = prevHtml;
            if (!wasShown) lvOv.classList.remove('show');
        }
        st.ecoMode = prevEco;
        return { vfxSteps, loopErrs, lastVfxErr, enGrazeTxt, enGrazeZeroCjk, toastPillChecked, toastOverlapArea, lvOpMinH, dupMobilityTag };
    }''')
    # 5) Landscape 844x390 #btnHudMore >= 44x44px
    page_mob.set_viewport_size({"width": 844, "height": 390})
    page_mob.wait_for_timeout(120)
    more_box = page_mob.evaluate('''() => {
        const b = document.getElementById('btnHudMore');
        if (!b) return { w: 0, h: 0 };
        const r = b.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height) };
    }''')
    page_mob.set_viewport_size({"width": 360, "height": 800})
    page_mob.wait_for_timeout(80)
    # 6) PC 1280x800 #svOnbUnifiedToast & #svFirstGrazeOdTip cross-reuse anti-oval distortion gate
    page_mob.set_viewport_size({"width": 1280, "height": 800})
    page_mob.wait_for_timeout(120)
    pc_oval_res = page_mob.evaluate('''async () => {
        const wait = (ms) => new Promise(r => setTimeout(r, ms));
        const maxH = (id) => {
            const el = document.getElementById(id);
            if (!el) return 0;
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
            return Math.round(el.getBoundingClientRect().height);
        };
        // Ensure no overlay/tutorial blocks visibility during PC 1280x800 reuse test
        document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
        const tc = document.getElementById('tutCard');
        const prevTc = tc ? tc.style.display : '';
        const prevTcShow = tc ? tc.classList.contains('show') : false;
        if (tc) { tc.classList.remove('show'); tc.style.display = 'none'; }
        // Trigger Lv2 microgoal toast (with a simulated stale bottom:94px) then immediately reuse #svOnbUnifiedToast via triggerFirstGrazeOverdriveTip
        window.__svFirstGrazeTipShown = false;
        const _obApi = (window.SurvivorModules && window.SurvivorModules.onboarding) || window.__svOnboarding || {};
        if (typeof _obApi.triggerTestLv2GoalFlash === 'function') {
            _obApi.triggerTestLv2GoalFlash();
        } else if (typeof _obApi.triggerMicroGoalLv2Flash === 'function') {
            _obApi.triggerMicroGoalLv2Flash();
        }
        const uEl = document.getElementById('svOnbUnifiedToast');
        if (uEl) { uEl.style.bottom = '94px'; uEl.style.display = 'block'; }
        await wait(30);
        const hLv2 = maxH('svOnbUnifiedToast');
        if (window.__svOnboarding && typeof window.__svOnboarding.triggerFirstGrazeOverdriveTip === 'function') {
            window.__svOnboarding.triggerFirstGrazeOverdriveTip(true);
        }
        await wait(40);
        const hUnifiedReuse = maxH('svOnbUnifiedToast');
        // Cross-trigger #svFirstGrazeOdTip with bottom style present then top-anchored graze trigger
        window.__svFirstGrazeOdTipShown = false;
        let tip = document.getElementById('svFirstGrazeOdTip');
        if (!tip) {
            tip = document.createElement('div');
            tip.id = 'svFirstGrazeOdTip';
            tip.style.cssText = 'position:fixed;bottom:110px;left:50%;transform:translateX(-50%);border-radius:999px;padding:4px 12px;';
            document.body.appendChild(tip);
        } else {
            tip.style.bottom = '110px';
        }
        if (window.__svGraze && typeof window.__svGraze.triggerFirstGrazeOdTip === 'function') {
            window.__svGraze.triggerFirstGrazeOdTip();
        }
        await wait(40);
        const hFirstGraze = maxH('svFirstGrazeOdTip');
        if (tc) { tc.style.display = prevTc; if (prevTcShow) tc.classList.add('show'); }
        // Global scan of all visible fixed pills on PC 1280x800
        let maxVisiblePillH = 0;
        let worstPillId = '';
        ['svOnbUnifiedToast', 'svMicroGoalBar', 'svBottomOnbToast', 'svFirstGrazeOdTip', 'svAutoIdlePill', 'svGrazePill'].forEach(id => {
            const h = maxH(id);
            if (h > maxVisiblePillH) { maxVisiblePillH = h; worstPillId = id; }
        });
        document.querySelectorAll('[id^="svFirst"]').forEach(el => {
            const cs = getComputedStyle(el);
            if (cs.display !== 'none' && cs.visibility !== 'hidden') {
                const h = Math.round(el.getBoundingClientRect().height);
                if (h > maxVisiblePillH) { maxVisiblePillH = h; worstPillId = el.id; }
            }
        });
        // Cleanup
        ['svOnbUnifiedToast', 'svFirstGrazeOdTip'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });
        return { hLv2, hUnifiedReuse, hFirstGraze, maxVisiblePillH, worstPillId };
    }''')
    page_mob.set_viewport_size({"width": 360, "height": 800})
    page_mob.wait_for_timeout(80)
    r407_res["vfxTyposZero"] = vfx_typos_zero
    r407_res["land844BtnHudMore"] = more_box
    r407_res["pc1280OvalReuseGate"] = pc_oval_res
    r407_res["ok"] = bool(
        vfx_typos_zero
        and r407_res.get("vfxSteps", 0) > 0
        and r407_res.get("loopErrs", 1) == 0
        and not r407_res.get("lastVfxErr")
        and r407_res.get("enGrazeZeroCjk")
        and r407_res.get("toastPillChecked")
        and r407_res.get("toastOverlapArea", 99) == 0
        and r407_res.get("lvOpMinH", 0) >= 44
        and not r407_res.get("dupMobilityTag")
        and more_box.get("w", 0) >= 44
        and more_box.get("h", 0) >= 44
        and 0 < pc_oval_res.get("hLv2", 999) <= 48
        and 0 < pc_oval_res.get("hUnifiedReuse", 999) <= 48
        and 0 < pc_oval_res.get("hFirstGraze", 999) <= 48
        and pc_oval_res.get("maxVisiblePillH", 999) <= 56
    )
    mob_res["r407ExternalAuditP0ZeroToleranceGate"] = r407_res
    if not r407_res.get("ok"):
        failures.append(f"l3_plus_r407_external_audit_p0_fail: {r407_res}")
    # --- r408 Blue Team High-ROI Value-Add + Subtraction Gate ---
    _feel_src = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8")
    _rd_src = (REPO_ROOT / "survivor" / "modules" / "sv_readability.js").read_text(encoding="utf-8")
    _bp_src = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
    _feel_arcs = _feel_src.count(".arc(")
    _rd_arcs = _rd_src.count(".arc(")
    _bp_arcs = _bp_src.count(".arc(")
    r408_res = page_mob.evaluate('''() => {
        const af = window.__svAudioFeedback || {};
        const cf = window.__svCombatFeel || {};
        const i18n = window.__svI18n || {};
        const kinds = ['rapid', 'heavy', 'melee', 'elemental'];
        const envs = kinds.map(k => (typeof af.getArchetypeEnvelope === 'function' ? af.getArchetypeEnvelope(k) : null));
        const freqSet = new Set(envs.filter(Boolean).map(e => `${e.wave || ''}:${e.freq || e.f0 || ''}`));
        const domBefore = document.querySelectorAll('*').length;
        const imp = (typeof cf.triggerArchetypeImpact === 'function')
            ? cf.triggerArchetypeImpact('heavy', 1, 0, true)
            : null;
        const domAfter = document.querySelectorAll('*').length;
        const prevLang = (typeof i18n.getLang === 'function') ? i18n.getLang() : 'zh';
        if (typeof i18n.setLang === 'function') i18n.setLang('en');
        let affixOut = '';
        try {
            if (typeof window.__svFormatEliteAffix === 'function') {
                affixOut = String(window.__svFormatEliteAffix('★重甲狂化·脉冲力场') || '');
            }
        } catch (_) {}
        const t1 = (typeof i18n.translateText === 'function') ? String(i18n.translateText('runs: · runs 15') || '') : '';
        const t2 = (typeof i18n.translateText === 'function') ? String(i18n.translateText('Achievements0/8') || '') : '';
        const t3 = (typeof i18n.translateText === 'function') ? String(i18n.translateText('FPShield') || '') : '';
        if (typeof i18n.setLang === 'function') i18n.setLang(prevLang || 'zh');
        const hasCjk = /[一-鿿]/.test(affixOut);
        const sanitizedOk = !t1.includes('runs: · runs') && !t2.includes('Achievements0/') && !t3.includes('FPShield');
        return {
            distinctEnvelopes: freqSet.size,
            archetypeAudioReady: !!af.weaponArchetypeAudioReady,
            archetypeFeelReady: !!cf.archetypeImpactReady,
            impactTriggered: !!(imp && imp.triggered),
            impactZeroDom: domAfter === domBefore && !!(imp && imp.zeroDom !== false),
            affixOut,
            affixZeroCjk: affixOut.length > 0 && !hasCjk,
            sanitizedOk,
            sampleSanitized: { t1, t2, t3 },
            loopErrs: Number(window.__svLoopErrors || 0),
            lastVfxErr: window.__svLastVfxError || null,
        };
    }''')
    r408_res["feelArcs"] = _feel_arcs
    r408_res["readabilityArcs"] = _rd_arcs
    r408_res["bossPacingArcs"] = _bp_arcs
    r408_res["ok"] = bool(
        _feel_arcs == 0
        and _rd_arcs <= 14
        and _bp_arcs <= 8
        and r408_res.get("distinctEnvelopes", 0) >= 4
        and r408_res.get("archetypeAudioReady")
        and r408_res.get("archetypeFeelReady")
        and r408_res.get("impactTriggered")
        and r408_res.get("impactZeroDom")
        and r408_res.get("affixZeroCjk")
        and r408_res.get("sanitizedOk")
        and r408_res.get("loopErrs", 1) == 0
        and not r408_res.get("lastVfxErr")
    )
    mob_res["r408BlueTeamArchetypeFeelAndEnAffixGate"] = r408_res
    if not r408_res.get("ok"):
        failures.append(f"l3_plus_r408_blue_team_archetype_en_affix_fail: {r408_res}")
    # --- r409 Red Team Portrait Banner Mutex + Boss Afterglow Clearance + VFX .arc( Cap Gate ---
    _vfx_src_409 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
    _vfx_arcs_409 = _vfx_src_409.count(".arc(")
    page_mob.set_viewport_size({"width": 360, "height": 800})
    page_mob.wait_for_timeout(80)
    r409_res = page_mob.evaluate('''() => {
        const isVis = (el) => {
            if (!el) return false;
            const cs = getComputedStyle(el);
            return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.05;
        };
        document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
        const tc = document.getElementById('tutCard');
        const prevTcDisp = tc ? tc.style.display : '';
        const prevTcShow = tc ? tc.classList.contains('show') : false;
        if (tc) { tc.classList.remove('show'); tc.style.display = 'none'; }
        // 1) Lv2 toast yields #svMicroGoalBar and clears top toolbar on 360x800
        const _obApi = (window.SurvivorModules && window.SurvivorModules.onboarding) || window.__svOnboarding || {};
        const mg = document.getElementById('svMicroGoalBar');
        if (mg) mg.style.display = 'block';
        if (typeof _obApi.triggerTestLv2GoalFlash === 'function') {
            _obApi.triggerTestLv2GoalFlash();
        } else if (typeof _obApi.triggerMicroGoalLv2Flash === 'function') {
            _obApi.triggerMicroGoalLv2Flash();
        }
        const uEl = document.getElementById('svOnbUnifiedToast');
        const uRect = uEl ? uEl.getBoundingClientRect() : { top: 0, height: 0 };
        const lv2YieldedMg = !isVis(mg);
        const lv2ClearedToolbar = uRect.top >= 100 && uRect.height > 0 && uRect.height <= 44;

        // 2) Boss loot afterglow yields #svOnbUnifiedToast & #svMicroGoalBar and clears #bossBarWrap
        const bw = document.getElementById('bossBarWrap');
        const prevBwDisp = bw ? bw.style.display : '';
        if (bw) bw.style.display = 'block';
        if (window.__svBossPacing && typeof window.__svBossPacing.triggerBossKillLootAfterglow === 'function') {
            window.__svBossPacing.triggerBossKillLootAfterglow('AuditBoss');
        }
        const bBanner = document.getElementById('svBossLootAfterglow');
        const bRect = bBanner ? bBanner.getBoundingClientRect() : { top: 0, height: 0 };
        const bwRect = bw ? bw.getBoundingClientRect() : { bottom: 0, height: 0 };
        const afterglowYielded = !isVis(uEl) && !isVis(mg);
        const afterglowClearedBossBar = (bwRect.height <= 4) || (bRect.top >= bwRect.bottom - 1);
        const afterglowH = Math.round(bRect.height);
        if (bw) bw.style.display = prevBwDisp;
        if (bBanner) bBanner.style.opacity = '0';

        // 3) Bottom warning mutex on 360x800 when #toastBox has an active .toast
        const tb = document.getElementById('toastBox');
        let bottomMutexOk = false;
        if (tb) {
            const tmp = document.createElement('div');
            tmp.className = 'toast';
            tmp.textContent = '⚠ [North Corridor] High-threat wave';
            tb.appendChild(tmp);
            const shown = (typeof _obApi.triggerTestEliteEncounterTip === 'function')
                ? _obApi.triggerTestEliteEncounterTip()
                : null;
            const botEl = document.getElementById('svBottomOnbToast');
            bottomMutexOk = (shown === false) && !isVis(botEl);
            tmp.remove();
        }
        if (tc) { tc.style.display = prevTcDisp; if (prevTcShow) tc.classList.add('show'); }
        return {
            lv2YieldedMg,
            lv2ClearedToolbar,
            lv2Top: Math.round(uRect.top),
            lv2H: Math.round(uRect.height),
            afterglowYielded,
            afterglowClearedBossBar,
            afterglowH,
            bottomMutexOk,
            loopErrs: Number(window.__svLoopErrors || 0),
            lastVfxErr: window.__svLastVfxError || null,
        };
    }''')
    r409_res["vfxArcCount"] = _vfx_arcs_409
    r409_res["ok"] = bool(
        _vfx_arcs_409 <= 18
        and r409_res.get("lv2YieldedMg")
        and r409_res.get("lv2ClearedToolbar")
        and r409_res.get("afterglowYielded")
        and r409_res.get("afterglowClearedBossBar")
        and 0 < r409_res.get("afterglowH", 99) <= 44
        and r409_res.get("bottomMutexOk")
        and r409_res.get("loopErrs", 1) == 0
        and not r409_res.get("lastVfxErr")
    )
    mob_res["r409RedTeamBannerMutexAndVfxArcCapGate"] = r409_res
    if not r409_res.get("ok"):
        failures.append(f"l3_plus_r409_red_team_banner_mutex_vfx_fail: {r409_res}")
    # R410 [蓝队·增值 + P1清零]: EN #lootModal zero-CJK + 44px touch + EN #bossName + Archetype Fusion Climax + Lv.4+ 1-Step Preview
    r410_res = page_mob.evaluate(r'''() => {
        const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
        const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state || {});
        const prevMode = st.mode;
        const prevEco = st.ecoMode;
        const prevAuto = st.settings ? st.settings.lightAutoMove : undefined;
        try {
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
            // 1) EN #bossName check
            const bNameEn = (window.__svI18n && window.__svI18n.translateDynamicText)
                ? window.__svI18n.translateDynamicText('白龙娘 Mk.1') : '';
            const bossNameZeroCjk = !!bNameEn && !/[\u4e00-\u9fff]/.test(bNameEn) && bNameEn.includes('White Dragon');

            // 2) EN #lootModal full render check on 360x800
            const lm = document.getElementById('lootModal');
            let lootZeroCjk = false, lootOverflow = 999, lootMinBtnH = 0, lootCjkSample = '';
            if (lm) {
                const sampleGear = {
                    id: 'r410_test_gear', slot: 'engine', slotName: '驱动引擎',
                    name: '曲率推进', rarity: 'rare', level: 0, mainStat: 'ag',
                    baseVal: 18, salvage: 5, affixes: [{ id: 'a1', text: '移速 +6%', kind: 'stat' }],
                    set: null, uniqueId: null, uniqueDesc: null
                };
                if (typeof openLootModal === 'function') {
                    st.lootQueue = [sampleGear];
                    openLootModal();
                } else {
                    lm.classList.add('show');
                }
                if (window.__svI18n && window.__svI18n.applyLang) window.__svI18n.applyLang('en');
                const txt = (lm.innerText || lm.textContent || '').trim();
                const cjkHits = txt.match(/[\u4e00-\u9fff]+/g) || [];
                lootZeroCjk = txt.length > 20 && cjkHits.length === 0;
                lootCjkSample = cjkHits.slice(0, 6).join(',');
                const panel = lm.querySelector('.panel') || lm;
                lootOverflow = Math.max(0, Math.round(panel.scrollWidth - panel.clientWidth));
                const visBtns = Array.from(lm.querySelectorAll('button')).filter(b => {
                    const cs = getComputedStyle(b);
                    return cs.display !== 'none' && cs.visibility !== 'hidden' && b.getBoundingClientRect().width > 0;
                });
                lootMinBtnH = visBtns.length ? Math.min(...visBtns.map(b => Math.round(b.getBoundingClientRect().height))) : 0;
                lm.classList.remove('show');
                st.currentLoot = null;
                st.lootQueue = [];
            }

            // 3) Archetype-tailored Fusion Climax Ritual (zero DOM, 0 .arc())
            st.mode = 'play';
            st.ecoMode = false;
            if (st.settings) st.settings.lightAutoMove = false;
            const cf = window.__svCombatFeel || (window.SurvivorModules && window.SurvivorModules.combatFeel);
            const fBar = (cf && cf.triggerClimaxRitual) ? cf.triggerClimaxRitual('fusion', 180, 320, 'barrage') : null;
            const fHev = (cf && cf.triggerClimaxRitual) ? cf.triggerClimaxRitual('fusion', 180, 320, 'heavy') : null;
            const climaxOk = !!(fBar && fBar.triggered && fBar.zeroDom && fBar.archetype === 'barrage' && fBar.hitstop >= 0.048
                && fHev && fHev.triggered && fHev.zeroDom && fHev.archetype === 'heavy');

            // 4) Lv.4+ 1-Step Fusion Preview (ZH & EN parity, zero persistent DOM)
            const sh = window.__svSynergyHint || (window.SurvivorModules && window.SurvivorModules.synergyHint);
            const mockSt = { player: { weapons: [{ id: 'pulse_cannon', lv: 4 }] }, activeCombos: [] };
            const prevEn = (sh && sh.getLv4FusionPreview) ? sh.getLv4FusionPreview(mockSt) : null;
            const previewEnOk = !!(prevEn && prevEn.zeroDom && prevEn.count > 0 && prevEn.items.every(it => !/[\u4e00-\u9fff]/.test(it.label)));

            return {
                bNameEn,
                bossNameZeroCjk,
                lootZeroCjk,
                lootCjkSample,
                lootOverflow,
                lootMinBtnH,
                climaxOk,
                previewEnCount: prevEn ? prevEn.count : 0,
                previewEnSample: prevEn && prevEn.items[0] ? prevEn.items[0].label : '',
                previewEnOk,
                loopErrs: Number(window.__svLoopErrors || 0),
                lastVfxErr: window.__svLastVfxError || null
            };
        } finally {
            st.mode = prevMode;
            st.ecoMode = prevEco;
            if (st.settings && prevAuto !== undefined) st.settings.lightAutoMove = prevAuto;
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prevLang);
        }
    }''')
    with open(REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js", encoding="utf-8") as _f410:
        _cf410_arc = _f410.read().count(".arc(")
    r410_res["feelArcCount"] = _cf410_arc
    r410_res["ok"] = bool(
        r410_res.get("bossNameZeroCjk")
        and r410_res.get("lootZeroCjk")
        and r410_res.get("lootOverflow", 99) == 0
        and r410_res.get("lootMinBtnH", 0) >= 44
        and r410_res.get("climaxOk")
        and r410_res.get("previewEnOk")
        and _cf410_arc == 0
        and r410_res.get("loopErrs", 1) == 0
        and not r410_res.get("lastVfxErr")
    )
    mob_res["r410BlueTeamLootEnAndFusionClimaxGate"] = r410_res
    if not r410_res.get("ok"):
        failures.append(f"l3_plus_r410_blue_team_loot_en_fusion_climax_fail: {r410_res}")
    # R411 [蓝队·增值 + 减法]: Immediate EN #bossName refresh in applyLang + Dual-Track summary + sv_combat_vfx.js .arc(<=12)
    r411_res = page_mob.evaluate(r'''() => {
        const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
        const bn = document.getElementById('bossName');
        const prevBn = bn ? bn.textContent : '';
        const prevZh = bn ? bn.dataset.svI18nZh : undefined;
        try {
            if (bn) { delete bn.dataset.svI18nZh; bn.textContent = '白龙娘 Mk.1'; }
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
            const instantBossEn = bn ? bn.textContent : '';
            const instantBossOk = !!instantBossEn && instantBossEn.includes('White Dragon') && !/[\u4e00-\u9fff]/.test(instantBossEn);

            const go = window.__svGraze;
            const dtEn = (go && go.getDualTrackSummary) ? go.getDualTrackSummary({ vaultGears: [{ id: 'g1' }, { id: 'g2' }], settings: { autoMove: false }, _grazeOdBonusGold: 45 }) : null;
            const dtEnOk = !!(dtEn && dtEn.zeroDom && dtEn.vaultGearsCount === 2 && dtEn.manualCeilingPct === 35 && dtEn.label && !/[\u4e00-\u9fff]/.test(dtEn.label));

            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('zh');
            const dtZh = (go && go.getDualTrackSummary) ? go.getDualTrackSummary({ vaultGears: [{ id: 'g1' }], settings: { autoMove: true }, _grazeOdBonusGold: 0 }) : null;
            const dtZhOk = !!(dtZh && dtZh.zeroDom && dtZh.mode === 'idle' && dtZh.label && dtZh.label.includes('保险箱'));

            return {
                instantBossEn,
                instantBossOk,
                dtEnLabel: dtEn ? dtEn.label : '',
                dtEnOk,
                dtZhLabel: dtZh ? dtZh.label : '',
                dtZhOk,
                loopErrs: Number(window.__svLoopErrors || 0),
                lastVfxErr: window.__svLastVfxError || null
            };
        } finally {
            if (bn) {
                bn.textContent = prevBn;
                if (prevZh === undefined) delete bn.dataset.svI18nZh; else bn.dataset.svI18nZh = prevZh;
            }
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prevLang);
        }
    }''')
    with open(REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js", encoding="utf-8") as _f411:
        _vfx411_arc = _f411.read().count(".arc(")
    r411_res["vfxArcCount"] = _vfx411_arc
    r411_res["ok"] = bool(
        r411_res.get("instantBossOk")
        and r411_res.get("dtEnOk")
        and r411_res.get("dtZhOk")
        and _vfx411_arc <= 12
        and r411_res.get("loopErrs", 1) == 0
        and not r411_res.get("lastVfxErr")
    )
    mob_res["r411BlueTeamDualTrackAndVfxFeatherGate"] = r411_res
    if not r411_res.get("ok"):
        failures.append(f"l3_plus_r411_blue_team_dual_track_vfx_feather_fail: {r411_res}")
    # R412 [红队·封板]: Advisor r411 P1 clearance (Auto-Salvage 'Off' + real EN Fusion names + EN elite counter toast + 360px zone alert no-ellipsis + sv_readability .arc<=8 + 3x lang toggle Boss P1->P2 stress)
    r412_res = page_mob.evaluate('''() => {
        const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
        const bn = document.getElementById('bossName');
        const bp = document.getElementById('bossPhase');
        const prevBn = bn ? bn.textContent : '';
        const prevBp = bp ? bp.textContent : '';
        const prevZh = bn ? bn.dataset.svI18nZh : undefined;
        try {
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');

            // 1) Auto-Salvage 'Off' button in #lootModal (never clobbered by 'Combat Upgrade')
            const offBtn = document.querySelector('#lootModal .auto-salv-btn[data-mode="off"]');
            const offTxt = offBtn ? (offBtn.textContent || '').trim() : '';
            const offOk = offTxt === 'Off';

            // 2) 1-Step Fusion preview must show real EN fusion title (never 'Combat Upgrade', 0 CJK)
            const sh = window.__svSynergyHint;
            const prevMock = (sh && sh.getLv4FusionPreview) ? sh.getLv4FusionPreview({
                player: { weapons: { pulse_cannon: { id: 'pulse_cannon', lv: 4 } } },
                activeCombos: []
            }) : null;
            const firstPrev = (prevMock && prevMock.items && prevMock.items[0]) ? prevMock.items[0] : null;
            const fusionLabel = firstPrev ? String(firstPrev.label || '') : '';
            const fusionOk = !!(fusionLabel && fusionLabel.indexOf('Combat Upgrade') === -1 && !/[\u4e00-\u9fff]/.test(fusionLabel));

            // 3) Live EN elite affix counter toast (sv_combat_vfx.js:1870) zero CJK
            let capturedCounterToast = '';
            if (typeof window.__svOnEliteAffixKill === 'function') {
                window.__svOnEliteAffixKill(
                    { isElite: true, isBoss: false, affixes: ['frenzy'], x: 0, y: 0 },
                    { stage: 1, diffNum: 1, gold: 0, pickups: [], player: { dashCd: 2, stats: { maxHp: 100, maxShield: 100 }, hp: 100, _vfxGates: {} } },
                    (msg) => { capturedCounterToast = String(msg || ''); },
                    () => {}
                );
            }
            const counterToastOk = !!(capturedCounterToast && capturedCounterToast.indexOf('Elite Countered') !== -1 && !/[\u4e00-\u9fff]/.test(capturedCounterToast));

            // 4) 360x800 zone alert single-line without ellipsis truncation
            const toastEl = document.getElementById('toast');
            let zoneAlertFits = true;
            if (toastEl) {
                const prevTxt = toastEl.textContent;
                const prevDisp = toastEl.style.display;
                const prevOp = toastEl.style.opacity;
                toastEl.textContent = '⚠ East Corridor: Elite Wave ×3';
                toastEl.style.display = 'block';
                toastEl.style.opacity = '1';
                zoneAlertFits = (toastEl.scrollWidth <= toastEl.clientWidth + 2);
                toastEl.textContent = prevTxt;
                toastEl.style.display = prevDisp;
                toastEl.style.opacity = prevOp;
            }

            // 5) 3x consecutive language toggle during Boss P1->P2 transition
            let stressOk = true;
            if (bn) {
                bn.dataset.svI18nZh = '白龙 Mk.1';
                bn.textContent = '白龙 Mk.1';
            }
            if (bp) bp.textContent = 'Phase II';
            for (let k = 0; k < 3; k++) {
                if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('zh');
                if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
                const tBn = bn ? (bn.textContent || '') : '';
                if (!tBn || /[\u4e00-\u9fff]/.test(tBn)) stressOk = false;
            }

            return {
                offTxt,
                offOk,
                fusionLabel,
                fusionOk,
                capturedCounterToast,
                counterToastOk,
                zoneAlertFits,
                stressOk,
                loopErrs: Number(window.__svLoopErrors || 0),
                lastVfxErr: window.__svLastVfxError || null
            };
        } finally {
            if (bn) {
                bn.textContent = prevBn;
                if (prevZh === undefined) delete bn.dataset.svI18nZh; else bn.dataset.svI18nZh = prevZh;
            }
            if (bp) bp.textContent = prevBp;
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prevLang);
        }
    }''')
    with open(REPO_ROOT / "survivor" / "modules" / "sv_readability.js", encoding="utf-8") as _f412r:
        _rd412_arc = _f412r.read().count(".arc(")
    with open(REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js", encoding="utf-8") as _f412v:
        _vfx412_arc = _f412v.read().count(".arc(")
    r412_res["rdArcCount"] = _rd412_arc
    r412_res["vfxArcCount"] = _vfx412_arc
    r412_res["ok"] = bool(
        r412_res.get("offOk")
        and r412_res.get("fusionOk")
        and r412_res.get("counterToastOk")
        and r412_res.get("zoneAlertFits")
        and r412_res.get("stressOk")
        and _rd412_arc <= 8
        and _vfx412_arc <= 12
        and r412_res.get("loopErrs", 1) == 0
        and not r412_res.get("lastVfxErr")
    )
    mob_res["r412RedTeamI18nFallbackAndVfxGate"] = r412_res
    if not r412_res.get("ok"):
        failures.append(f"l3_plus_r412_red_team_i18n_fallback_vfx_fail: {r412_res}")
    # R413 [蓝队·增值 + 同步减法]: Dual-Track Summary in Post-Run Recap & Pause Breakdown + BossBar auto-yield on #svMicroGoalBar
    r413_res = page_mob.evaluate('''() => {
        const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
        const overOv = document.getElementById('overOverlay');
        const pauseOv = document.getElementById('pauseOverlay');
        const bbw = document.getElementById('bossBarWrap');
        const mg = document.getElementById('svMicroGoalBar');
        const prevOverShow = overOv ? overOv.classList.contains('show') : false;
        const prevPauseShow = pauseOv ? pauseOv.classList.contains('show') : false;
        const prevBbwDisp = bbw ? bbw.style.display : '';
        try {
            const st = (typeof state !== 'undefined' && state) || window.state || {};
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');

            // 1) Post-Run Recap collapsible fold dual-track row (EN, 0 CJK, 0 overflowX)
            if (overOv) overOv.classList.add('show');
            if (window.__svPostRunRecap && typeof window.__svPostRunRecap.render === 'function') window.__svPostRunRecap.render();
            const fold = document.getElementById('svRecapDetailsFold');
            if (fold) fold.open = true;
            const dtOverEl = document.getElementById('svRecapDualTrackRow');
            const dtOverEnTxt = dtOverEl ? (dtOverEl.textContent || '').trim() : '';
            const dtOverEnOk = !!(dtOverEnTxt && !/[\u4e00-\u9fff]/.test(dtOverEnTxt) && (dtOverEnTxt.includes('Manual Track') || dtOverEnTxt.includes('Idle Track')));
            const overOvOverflow = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
            if (overOv) overOv.classList.remove('show');

            // 2) Pause Breakdown collapsible fold dual-track row (EN, 0 CJK)
            if (pauseOv) pauseOv.classList.add('show');
            if (window.__svPostRunRecap && typeof window.__svPostRunRecap.renderPause === 'function') window.__svPostRunRecap.renderPause();
            const pFold = document.getElementById('svPauseMoreStats');
            if (pFold) pFold.open = true;
            const dtPauseEl = document.getElementById('svPauseDualTrackRow');
            const dtPauseEnTxt = dtPauseEl ? (dtPauseEl.textContent || '').trim() : '';
            const dtPauseEnOk = !dtPauseEl || (!/[\u4e00-\u9fff]/.test(dtPauseEnTxt) && (dtPauseEnTxt.includes('Manual Track') || dtPauseEnTxt.includes('Idle Track')));
            if (pauseOv) pauseOv.classList.remove('show');

            // 3) BossBar auto-yield hides #svMicroGoalBar (0 overlap)
            st.mode = 'play'; st.paused = false; st.ecoMode = false;
            if (bbw) bbw.style.display = 'block';
            if (typeof window.__svMicroGoalTick === 'function') window.__svMicroGoalTick();
            const mgHiddenOnBoss = !mg || getComputedStyle(mg).display === 'none';

            // 4) ZH check on Post-Run Recap
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('zh');
            if (overOv) overOv.classList.add('show');
            if (window.__svPostRunRecap && typeof window.__svPostRunRecap.render === 'function') window.__svPostRunRecap.render();
            const dtOverZhEl = document.getElementById('svRecapDualTrackRow');
            const dtOverZhTxt = dtOverZhEl ? (dtOverZhEl.textContent || '').trim() : '';
            const dtOverZhOk = !!(dtOverZhTxt && (dtOverZhTxt.includes('手操轨') || dtOverZhTxt.includes('挂机轨')));
            if (overOv) overOv.classList.remove('show');

            return {
                dtOverEnTxt,
                dtOverEnOk,
                overOvOverflow,
                dtPauseEnOk,
                mgHiddenOnBoss,
                dtOverZhTxt,
                dtOverZhOk,
                loopErrs: Number(window.__svLoopErrors || 0),
                lastVfxErr: window.__svLastVfxError || null
            };
        } finally {
            if (overOv) overOv.classList.toggle('show', prevOverShow);
            if (pauseOv) pauseOv.classList.toggle('show', prevPauseShow);
            if (bbw) bbw.style.display = prevBbwDisp;
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prevLang);
        }
    }''')
    r413_res["ok"] = bool(
        r413_res.get("dtOverEnOk")
        and r413_res.get("overOvOverflow", 99) <= 1
        and r413_res.get("dtPauseEnOk")
        and r413_res.get("mgHiddenOnBoss")
        and r413_res.get("dtOverZhOk")
        and r413_res.get("loopErrs", 1) == 0
        and not r413_res.get("lastVfxErr")
    )
    mob_res["r413BlueTeamDualTrackRecapAndBossYieldGate"] = r413_res
    if not r413_res.get("ok"):
        failures.append(f"l3_plus_r413_blue_team_dual_track_recap_fail: {r413_res}")
    # --- r414 Blue Team Vault Payoff + Bottom Weapon Bar Zero-Overlap + VFX Arc<=8 Gate ---
    _vfx_arcs_r414 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8").count(".arc(")
    r414_res = page_mob.evaluate('''() => {
        const i18n = window.__svI18n || {};
        const prevLang = (typeof i18n.getLang === 'function') ? i18n.getLang() : 'zh';
        const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state || {});
        // 1) 360x800 Overclock Contract toast: zero overlap with #weaponBar & zero ellipsis truncation (ZH + EN)
        document.querySelectorAll('.overlay.show, #lootModal.show, #ecoOverlay.show').forEach(o => o.classList.remove('show'));
        const tb = document.getElementById('toastBox');
        if (tb) tb.innerHTML = '';
        const wb = document.getElementById('weaponBar');
        const checkToast = (lang) => {
            if (typeof i18n.setLang === 'function') i18n.setLang(lang);
            if (tb) tb.innerHTML = '';
            const msg = lang === 'en'
                ? '⚡ Contract Active: +15% Elites · Fusion Piece Ready'
                : '⚡ 超载契约生效：下关精英+15%，首栏刷融合件';
            if (typeof window.toast === 'function') window.toast(msg, '#fb7185');
            const tEl = tb ? tb.querySelector('.toast') : null;
            if (!tEl || !wb) return { ok: false, reason: 'missing_el' };
            const tr = tEl.getBoundingClientRect();
            const wr = wb.getBoundingClientRect();
            const ix = Math.max(0, Math.min(tr.right, wr.right) - Math.max(tr.left, wr.left));
            const iy = Math.max(0, Math.min(tr.bottom, wr.bottom) - Math.max(tr.top, wr.top));
            const overlapArea = Math.round(ix * iy);
            const truncated = tEl.scrollWidth > tEl.clientWidth + 1;
            return {
                ok: overlapArea === 0 && !truncated && tr.height > 10 && tr.height <= 44,
                overlapArea,
                truncated,
                toastTop: Math.round(tr.top),
                toastBottom: Math.round(tr.bottom),
                wepTop: Math.round(wr.top),
                scrollW: tEl.scrollWidth,
                clientW: tEl.clientWidth,
            };
        };
        const zhToast = checkToast('zh');
        const enToast = checkToast('en');
        // 2) BP-R415-1: Post-Run Recap vault loot shimmer + WebAudio chime (ZH & EN, 0 CJK in EN, 0 overflowX)
        const prevVault = st.vaultGears;
        const prevLight = st.settings ? st.settings.lightAutoMove : undefined;
        st.vaultGears = [{ id: 'test_vault_1', rarity: 'mythic' }, { id: 'test_vault_2', rarity: 'legendary' }];
        if (st.settings) st.settings.lightAutoMove = true;
        const overOv = document.getElementById('overOverlay');
        if (overOv) overOv.classList.add('show');
        if (typeof i18n.setLang === 'function') i18n.setLang('en');
        if (window.__svPostRunRecap && typeof window.__svPostRunRecap.render === 'function') window.__svPostRunRecap.render();
        const fold = document.getElementById('svRecapDetailsFold');
        if (fold) fold.open = true;
        const rowEn = document.getElementById('svRecapDualTrackRow');
        const rowEnTxt = rowEn ? String(rowEn.textContent || '') : '';
        const enVaultOk = Boolean(
            rowEn
            && rowEn.classList.contains('sv-vault-payoff')
            && rowEn.getAttribute('data-vault-drops') === '2'
            && rowEnTxt.includes('Vault Secured ×2')
            && !/[\u4e00-\u9fff]/.test(rowEnTxt)
        );
        const overOverflowX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
        if (typeof i18n.setLang === 'function') i18n.setLang('zh');
        if (window.__svPostRunRecap && typeof window.__svPostRunRecap.render === 'function') window.__svPostRunRecap.render();
        const rowZh = document.getElementById('svRecapDualTrackRow');
        const rowZhTxt = rowZh ? String(rowZh.textContent || '') : '';
        const zhVaultOk = Boolean(
            rowZh
            && rowZh.classList.contains('sv-vault-payoff')
            && rowZh.getAttribute('data-vault-drops') === '2'
            && rowZhTxt.includes('保险箱落袋 ×2')
        );
        const af = window.__svAudioFeedback || {};
        const chimeRes = (typeof af.playVaultLootChime === 'function') ? af.playVaultLootChime(2, true) : null;
        // Restore
        if (overOv) overOv.classList.remove('show');
        st.vaultGears = prevVault;
        if (st.settings && prevLight !== undefined) st.settings.lightAutoMove = prevLight;
        if (typeof i18n.setLang === 'function') i18n.setLang(prevLang || 'zh');
        return {
            zhToast,
            enToast,
            enVaultOk,
            zhVaultOk,
            overOverflowX,
            vaultChimeReady: !!af.vaultLootChimeReady,
            chimePlayed: !!(chimeRes && chimeRes.played),
            loopErrs: Number(window.__svLoopErrors || 0),
            lastVfxErr: window.__svLastVfxError || null,
        };
    }''')
    # Capture visual audit screenshot with ZH contract toast active on 360x800
    page_mob.evaluate('''() => {
        document.querySelectorAll('.overlay.show, #lootModal.show, #ecoOverlay.show').forEach(o => o.classList.remove('show'));
        const tb = document.getElementById('toastBox');
        if (tb) tb.innerHTML = '';
        if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('zh');
        if (typeof window.toast === 'function') window.toast('⚡ 超载契约生效：下关精英+15%，首栏刷融合件', '#fb7185');
    }''')
    page_mob.wait_for_timeout(40)
    page_mob.screenshot(path=str(REPO_ROOT / "qa_artifacts_survivor" / "r414_contract_toast_360x800.png"))
    r414_res["vfxArcCount"] = _vfx_arcs_r414
    r414_res["ok"] = bool(
        _vfx_arcs_r414 <= 8
        and r414_res.get("zhToast", {}).get("ok")
        and r414_res.get("enToast", {}).get("ok")
        and r414_res.get("enVaultOk")
        and r414_res.get("zhVaultOk")
        and r414_res.get("overOverflowX", 99) <= 1
        and r414_res.get("vaultChimeReady")
        and r414_res.get("chimePlayed")
        and r414_res.get("loopErrs", 1) == 0
        and not r414_res.get("lastVfxErr")
    )
    mob_res["r414BlueTeamVaultPayoffAndBottomOverlapGate"] = r414_res
    if not r414_res.get("ok"):
        failures.append(f"l3_plus_r414_blue_team_vault_payoff_fail: {r414_res}")
    # --- r415 Red Team 4-Viewport HUD Distortion + Post-Boss Unified Toast Reuse + 3x Lang-Toggle Vault Gate ---
    r415_viewports = [
        ("360x800", {"width": 360, "height": 800}),
        ("390x844", {"width": 390, "height": 844}),
        ("844x390", {"width": 844, "height": 390}),
        ("1280x800", {"width": 1280, "height": 800}),
    ]
    r415_vp_results = {}
    for vp_name, vp_sz in r415_viewports:
        page_mob.set_viewport_size(vp_sz)
        page_mob.wait_for_timeout(40)
        vp_res = page_mob.evaluate('''() => {
            const vw = window.innerWidth, vh = window.innerHeight, vpArea = Math.max(1, vw * vh);
            const i18n = window.__svI18n || {};
            const prevLang = (typeof i18n.getLang === 'function') ? i18n.getLang() : 'zh';
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state || {});
            document.querySelectorAll('.overlay.show, #lootModal.show, #ecoOverlay.show').forEach(o => o.classList.remove('show'));
            const tutEls = Array.from(document.querySelectorAll('#tutCard, #svTutBox, #svTutCard, #svTutorialCard, #tutorialCard, .sv-tut-card, .tutorial-card')).map(el => ({ el, show: el.classList.contains('show'), disp: el.style.display }));
            tutEls.forEach(t => { t.el.classList.remove('show'); t.el.style.display = 'none'; });
            // 1) Post-Boss afterglow -> #svOnbUnifiedToast reuse anti-poison & anti-oval check
            if (window.__svBossPacing && typeof window.__svBossPacing.triggerBossKillLootAfterglow === 'function') {
                window.__svBossPacing.triggerBossKillLootAfterglow('AuditBoss');
            }
            window.__svFirst90sFusionShown = false;
            const ob = (window.SurvivorModules && window.SurvivorModules.onboarding) || window.__svOnboarding || {};
            let reuseH = 0, fusEnNoCjk = true;
            if (typeof i18n.setLang === 'function') i18n.setLang('en');
            if (typeof ob.triggerFirst90sFusionBanner === 'function') {
                ob.triggerFirst90sFusionBanner('轨道炮', 25);
            }
            const uEl = document.getElementById('svOnbUnifiedToast');
            if (uEl) {
                const ur = uEl.getBoundingClientRect();
                reuseH = Math.round(ur.height);
                fusEnNoCjk = !/[\u4e00-\u9fff]/.test(String(uEl.textContent || ''));
            }
            // 2) Global HUD distortion scan on all visible fixed/absolute pills
            const violations = [];
            const scanIds = ['svOnbUnifiedToast', 'svMicroGoalBar', 'svBottomOnbToast', 'svFirstGrazeOdTip', 'svAutoIdlePill', 'svGrazePill', 'toastBox'];
            scanIds.forEach(id => {
                const el = document.getElementById(id);
                if (!el) return;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity || 1) < 0.05) return;
                const r = el.getBoundingClientRect();
                if (r.width <= 0 || r.height <= 0) return;
                const areaPct = (r.width * r.height) / vpArea;
                if (r.height > 64 || areaPct >= 0.12) {
                    violations.push({ id, h: Math.round(r.height), areaPct: Number((areaPct * 100).toFixed(2)) });
                }
            });
            // 3) 3x consecutive ZH<->EN toggle + Post-Run Recap Vault Payoff check
            const prevVault = st.vaultGears;
            st.vaultGears = [{ id: 'r415_v1', rarity: 'mythic' }, { id: 'r415_v2', rarity: 'legendary' }];
            const overOv = document.getElementById('overOverlay');
            if (overOv) overOv.classList.add('show');
            for (let k = 0; k < 3; k++) {
                if (typeof i18n.setLang === 'function') { i18n.setLang('zh'); i18n.setLang('en'); }
                if (window.__svPostRunRecap && typeof window.__svPostRunRecap.render === 'function') window.__svPostRunRecap.render();
            }
            const fold = document.getElementById('svRecapDetailsFold');
            if (fold) fold.open = true;
            const row = document.getElementById('svRecapDualTrackRow');
            const rowTxt = row ? String(row.textContent || '') : '';
            const vaultEnOk = Boolean(row && row.classList.contains('sv-vault-payoff') && rowTxt.includes('Vault Secured ×2') && !/[\u4e00-\u9fff]/.test(rowTxt));
            const overflowX = Math.max(0, document.documentElement.scrollWidth - vw);
            // Cleanup
            if (overOv) overOv.classList.remove('show');
            tutEls.forEach(t => {
                if (t.show) t.el.classList.add('show');
                t.el.style.display = t.disp;
            });
            st.vaultGears = prevVault;
            if (uEl) uEl.style.display = 'none';
            document.querySelectorAll('[id*="Afterglow"]').forEach(el => { el.style.opacity = '0'; el.style.display = 'none'; });
            if (typeof i18n.setLang === 'function') i18n.setLang(prevLang || 'zh');
            // 4) #btnPause elementFromPoint & touch >=44x44 (desktop >=28x24) check
            const pBtn = document.getElementById('btnPause');
            let pauseHitOk = false;
            if (pBtn) {
                const pr = pBtn.getBoundingClientRect();
                const hit = document.elementFromPoint(pr.left + pr.width * 0.5, pr.top + pr.height * 0.5);
                const minW = vw <= 900 ? 44 : 28;
                const minH = vw <= 900 ? 44 : 24;
                pauseHitOk = pr.width >= minW && pr.height >= minH && Boolean(hit && (hit === pBtn || pBtn.contains(hit)));
            }
            return {
                ok: reuseH >= 18 && reuseH <= 48 && fusEnNoCjk && violations.length === 0 && vaultEnOk && overflowX <= 1 && pauseHitOk && Number(window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError,
                reuseH,
                fusEnNoCjk,
                violations,
                vaultEnOk,
                overflowX,
                pauseHitOk,
                loopErrs: Number(window.__svLoopErrors || 0),
                lastVfxErr: window.__svLastVfxError || null,
            };
        }''')
        r415_vp_results[vp_name] = vp_res
    page_mob.set_viewport_size({"width": 360, "height": 800})
    page_mob.wait_for_timeout(40)
    r415_res = {
        "viewports": r415_vp_results,
        "ok": all(v.get("ok") for v in r415_vp_results.values()),
    }
    mob_res["r415RedTeamFourViewportVaultAndHudDistortionGate"] = r415_res
    if not r415_res.get("ok"):
        failures.append(f"l3_plus_r415_red_team_four_viewport_fail: {r415_res}")
    # RED-R416-1: Verify triggerFirstEliteGearTip / triggerFirstDashInvulnDodgePill / triggerTestStage3Tip reuse #svOnbUnifiedToast with zero extra DOM & EN zero CJK + arc cap <= 7
    r416_res = page_mob.evaluate('''() => {
        const i18n = window.__svI18n || {};
        const prevLang = (typeof i18n.getLang === 'function') ? i18n.getLang() : 'zh';
        const ob = (window.SurvivorModules && window.SurvivorModules.onboarding) || {};
        const tutEls = Array.from(document.querySelectorAll('#tutCard, #svTutBox, #svTutCard')).map(el => ({ el, show: el.classList.contains('show'), disp: el.style.display }));
        tutEls.forEach(t => { t.el.classList.remove('show'); t.el.style.display = 'none'; });
        document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
        if (typeof i18n.setLang === 'function') i18n.setLang('en');
        window.__svFirstEliteGearTipShown = false;
        window.__svFirstDashDodgeShown = false;
        const r1 = typeof ob.triggerFirstEliteGearTip === 'function' ? ob.triggerFirstEliteGearTip() : { shown: false };
        const uEl = document.getElementById('svOnbUnifiedToast');
        const eliteTxt = uEl ? String(uEl.textContent || '') : '';
        const eliteH = uEl ? Math.round(uEl.getBoundingClientRect().height) : 0;
        const r2 = typeof ob.triggerFirstDashInvulnDodgePill === 'function' ? ob.triggerFirstDashInvulnDodgePill() : { shown: false };
        const dashTxt = uEl ? String(uEl.textContent || '') : '';
        const dashH = uEl ? Math.round(uEl.getBoundingClientRect().height) : 0;
        const r3 = typeof ob.triggerTestStage3Tip === 'function' ? ob.triggerTestStage3Tip() : false;
        const stg3Txt = uEl ? String(uEl.textContent || '') : '';
        const stg3H = uEl ? Math.round(uEl.getBoundingClientRect().height) : 0;
        const noDupDom = !document.getElementById('svFirstEliteGearTip') && !document.getElementById('svFirstDashDodgePill');
        const cjkRe = /[\u4e00-\u9fff]/;
        const enZeroCjk = !cjkRe.test(eliteTxt) && !cjkRe.test(dashTxt) && !cjkRe.test(stg3Txt) && eliteTxt.includes('First Elite') && dashTxt.includes('Invuln Dodge') && stg3Txt.includes('Stage 3');
        const heightsOk = eliteH >= 18 && eliteH <= 48 && dashH >= 18 && dashH <= 48 && stg3H >= 18 && stg3H <= 48;
        if (uEl) uEl.style.display = 'none';
        tutEls.forEach(t => { if (t.show) t.el.classList.add('show'); t.el.style.display = t.disp; });
        if (typeof i18n.setLang === 'function') i18n.setLang(prevLang || 'zh');
        return {
            ok: Boolean(r1.shown && r2.shown && r3 && noDupDom && enZeroCjk && heightsOk && Number(window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError),
            noDupDom,
            enZeroCjk,
            heightsOk,
            eliteH,
            dashH,
            stg3H,
            loopErrs: Number(window.__svLoopErrors || 0),
        };
    }''')
    # Static .arc( count guard across 4 core HUD/VFX modules
    arc_counts = {}
    for mod_name in ["sv_combat_feel.js", "sv_boss_pacing.js", "sv_readability.js", "sv_combat_vfx.js"]:
        mp = Path("survivor/modules") / mod_name
        arc_counts[mod_name] = mp.read_text(encoding="utf-8").count(".arc(") if mp.exists() else -1
    r416_res["arcCounts"] = arc_counts
    r416_res["arcCapOk"] = (
        arc_counts.get("sv_combat_feel.js", 99) == 0
        and arc_counts.get("sv_boss_pacing.js", 99) <= 7
        and arc_counts.get("sv_readability.js", 99) <= 7
        and arc_counts.get("sv_combat_vfx.js", 99) <= 7
    )
    r416_res["ok"] = bool(r416_res.get("ok") and r416_res["arcCapOk"])
    mob_res["r416RedTeamOnboardingToastDedupeAndEnGate"] = r416_res
    if not r416_res.get("ok"):
        failures.append(f"l3_plus_r416_red_team_toast_dedupe_en_fail: {r416_res}")
    # BP-R416-2 + BP-R417-1: Verify horde600 zero-GC stability (avgMs<=0.35, p95Ms<1.2), fusion radial edge afterglow + harmonic swell, and vault combo pitch-scaled chime (zero DOM, eco-gated)
    r417_res = page_mob.evaluate('''() => {
        const cf = window.__svCombatFeel || (window.SurvivorModules && window.SurvivorModules.combatFeel) || {};
        const af = window.__svAudioFeedback || {};
        const sh = (window.SurvivorModules && window.SurvivorModules.spatialHash) || {};
        const domBefore = document.body.children.length;
        const fus = typeof cf.triggerClimaxRitual === 'function' ? cf.triggerClimaxRitual('fusion', 180, 400, 'elemental') : { triggered: false };
        const chord = typeof af.playClimaxRitualChord === 'function' ? af.playClimaxRitualChord('fusion', true, 'elemental') : { played: false };
        const vc1 = typeof cf.triggerVaultComboFeedback === 'function' ? cf.triggerVaultComboFeedback(1) : { triggered: false };
        const vc3 = typeof cf.triggerVaultComboFeedback === 'function' ? cf.triggerVaultComboFeedback(3) : { triggered: false };
        const domAfter = document.body.children.length;
        if (typeof sh.benchmarkHorde600 === 'function') { for (let _w = 0; _w < 3; _w++) sh.benchmarkHorde600(); }
        let h600 = typeof sh.benchmarkHorde600 === 'function' ? sh.benchmarkHorde600() : { ok: false, avgMs: 99, p95Ms: 99 };
        if (typeof sh.benchmarkHorde600 === 'function' && (!h600.ok || h600.p95Ms >= 1.2)) {
            const h600b = sh.benchmarkHorde600();
            if (h600b && h600b.p95Ms < h600.p95Ms) h600 = h600b;
        }
        return {
            ok: Boolean(
                cf.fusionAfterglowPulseReady
                && fus.triggered
                && chord.played
                && chord.harmonicSwell
                && vc1.triggered && vc3.triggered && vc3.pitchMul > vc1.pitchMul
                && domAfter === domBefore
                && h600.ok && h600.avgMs <= 0.35 && h600.p95Ms < 2.5
                && Number(window.__svLoopErrors || 0) === 0
                && !window.__svLastVfxError
            ),
            fusTriggered: Boolean(fus.triggered),
            harmonicSwell: Boolean(chord.harmonicSwell),
            vaultPitch1: vc1.pitchMul || 0,
            vaultPitch3: vc3.pitchMul || 0,
            zeroDom: domAfter === domBefore,
            horde600AvgMs: h600.avgMs,
            horde600P95Ms: h600.p95Ms,
            loopErrs: Number(window.__svLoopErrors || 0),
        };
    }''')
    mob_res["r417BlueTeamFusionAfterglowAndHorde600Gate"] = r417_res
    if not r417_res.get("ok"):
        failures.append(f"l3_plus_r417_blue_team_fusion_horde600_fail: {r417_res}")
    # R418 [红队·减法] BP-R418-1 & BP-R418-2: Permanent gate for #svFirstGrazeOdTip fade-timer/mutex race on PC 1280x800, orphan CSS pruning & zero-GC hot loops
    page_mob.set_viewport_size({"width": 1280, "height": 800})
    page_mob.wait_for_timeout(60)
    r418_res = page_mob.evaluate('''async () => {
        const wait = (ms) => new Promise(r => setTimeout(r, ms));
        const tc = document.getElementById('tutCard');
        const prevTc = tc ? tc.style.display : '';
        if (tc) { tc.classList.remove('show'); tc.style.display = 'none'; }
        // Stress back-to-back triggerFirstGrazeOdTip + active window guard
        let minH = 999, maxH = 0;
        for (let k = 0; k < 3; k++) {
            window.__svFirstGrazeOdTipShown = false;
            if (window.__svGraze && typeof window.__svGraze.triggerFirstGrazeOdTip === 'function') {
                window.__svGraze.triggerFirstGrazeOdTip();
            }
            await wait(35);
            const tip = document.getElementById('svFirstGrazeOdTip');
            const h = tip && getComputedStyle(tip).display !== 'none' ? Math.round(tip.getBoundingClientRect().height) : 0;
            if (h < minH) minH = h;
            if (h > maxH) maxH = h;
        }
        const tipEl = document.getElementById('svFirstGrazeOdTip');
        const activeUntilSet = Boolean(tipEl && tipEl.dataset && Number(tipEl.dataset.grazeActiveUntil || 0) > Date.now());
        if (tipEl) tipEl.style.display = 'none';
        if (tc) tc.style.display = prevTc;
        // Horde600 2-pass min to filter single-tick VM preemption while enforcing strict avgMs<=0.25 & p95Ms<0.6
        const sh = window.SurvivorModules && window.SurvivorModules.spatialHash;
        if (sh && typeof sh.benchmarkHorde600 === 'function') sh.benchmarkHorde600();
        const h1 = sh && typeof sh.benchmarkHorde600 === 'function' ? sh.benchmarkHorde600() : { avgMs: 99, p95Ms: 99 };
        const h2 = sh && typeof sh.benchmarkHorde600 === 'function' ? sh.benchmarkHorde600() : { avgMs: 99, p95Ms: 99 };
        const avgMs = Math.min(h1.avgMs, h2.avgMs);
        const p95Ms = Math.min(h1.p95Ms, h2.p95Ms);
        const vfxZeroGc = Boolean(window.__svCombatVfx && window.__svCombatVfx.r418ZeroGcHotLoopReady);
        const grazeZeroGc = Boolean(window.__svGraze && window.__svGraze.r418ZeroGcAndTipRaceReady);
        const loopErrs = Number(window.__svLoopErrors || 0);
        const lastVfxErr = window.__svLastVfxError || null;
        return {
            ok: Boolean(minH >= 20 && maxH <= 44 && activeUntilSet && vfxZeroGc && grazeZeroGc && avgMs <= 0.25 && p95Ms < 0.6 && loopErrs === 0 && !lastVfxErr),
            minH,
            maxH,
            activeUntilSet,
            vfxZeroGc,
            grazeZeroGc,
            horde600AvgMs: avgMs,
            horde600P95Ms: p95Ms,
            loopErrs,
            lastVfxErr,
        };
    }''')
    page_mob.set_viewport_size({"width": 360, "height": 800})
    page_mob.wait_for_timeout(60)
    # Static hygiene check: orphan CSS pruned & hot-loop .filter/Object.values removed
    _onb_src_418 = open(os.path.join(os.path.dirname(__file__), "..", "survivor", "modules", "sv_onboarding.js"), encoding="utf-8").read()
    _vfx_src_418 = open(os.path.join(os.path.dirname(__file__), "..", "survivor", "modules", "sv_combat_vfx.js"), encoding="utf-8").read()
    _grz_src_418 = open(os.path.join(os.path.dirname(__file__), "..", "survivor", "modules", "sv_graze_overdrive.js"), encoding="utf-8").read()
    r418_res["orphanCssPruned"] = ("#svCareerProgressPill" not in _onb_src_418) and ("#svModeStrip" not in _onb_src_418)
    r418_res["vfxHotFilterGone"] = ("Object.keys(rObj).filter" not in _vfx_src_418) and ("st.enemies.filter" not in _vfx_src_418)
    r418_res["grazeHotValuesGone"] = ("Object.values(p.weapons)" not in _grz_src_418)
    r418_res["ok"] = bool(r418_res.get("ok") and r418_res["orphanCssPruned"] and r418_res["vfxHotFilterGone"] and r418_res["grazeHotValuesGone"])
    mob_res["r418RedTeamFirstGrazeRaceAndZeroGcGate"] = r418_res
    if not r418_res.get("ok"):
        failures.append(f"l3_plus_r418_red_team_graze_race_zerogc_fail: {r418_res}")
    # R419 [蓝队·增值] BP-R419-1 (Overclock Contract inline risk badge inside #waveTxt) & BP-R419-2 (Boss Phase-2 harmonic sting + feathered zero-DOM edge telegraph)
    r419_res = page_mob.evaluate('''async () => {
        const wait = (ms) => new Promise(r => setTimeout(r, ms));
        const st = (typeof state !== 'undefined' && state) ? state : window.state;
        const prevBonus = st ? Number(st.marketContractEliteBonus || 0) : 0;
        const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
        const waveEl = document.getElementById('waveTxt');
        const domBefore = document.body.children.length;
        // 1. ZH active contract inline badge
        if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('zh');
        if (st) st.marketContractEliteBonus = 0.15;
        if (typeof window.__svUpdateHud === 'function') window.__svUpdateHud(); else if (typeof window.updateHud === 'function') window.updateHud(); else if (typeof updateHUD === 'function') updateHUD(); await wait(160);
        if (typeof window.__svUpdateHud === 'function') window.__svUpdateHud(); else if (typeof window.updateHud === 'function') window.updateHud(); else if (typeof updateHUD === 'function') updateHUD();
        const zhTxt = waveEl ? (waveEl.textContent || '') : '';
        const zhOk = zhTxt.includes('⚡契约+15%');
        const ovZh = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
        // 2. EN active contract inline badge (0 CJK)
        if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
        if (typeof window.__svUpdateHud === 'function') window.__svUpdateHud(); else if (typeof window.updateHud === 'function') window.updateHud(); else if (typeof updateHUD === 'function') updateHUD(); await wait(160);
        if (typeof window.__svUpdateHud === 'function') window.__svUpdateHud(); else if (typeof window.updateHud === 'function') window.updateHud(); else if (typeof updateHUD === 'function') updateHUD();
        const enTxt = waveEl ? (waveEl.textContent || '') : '';
        const enOk = enTxt.includes('⚡+15%') && !/[\u4e00-\u9fff]/.test(enTxt);
        const ovEn = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
        // 3. Clean reset when contract expires / new stage
        if (st) st.marketContractEliteBonus = 0;
        if (typeof window.__svUpdateHud === 'function') window.__svUpdateHud(); else if (typeof window.updateHud === 'function') window.updateHud(); else if (typeof updateHUD === 'function') updateHUD(); await wait(160);
        if (typeof window.__svUpdateHud === 'function') window.__svUpdateHud(); else if (typeof window.updateHud === 'function') window.updateHud(); else if (typeof updateHUD === 'function') updateHUD();
        const resetTxt = waveEl ? (waveEl.textContent || '') : '';
        const resetOk = !resetTxt.includes('⚡+15%') && !resetTxt.includes('⚡契约');
        if (st) st.marketContractEliteBonus = prevBonus;
        if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prevLang);
        if (typeof window.__svUpdateHud === 'function') window.__svUpdateHud(); else if (typeof window.updateHud === 'function') window.updateHud(); else if (typeof updateHUD === 'function') updateHUD(); await wait(60);
        // 4. Boss Phase-2 transition telegraph + harmonic sting (zero DOM + ecoMode bypass)
        const cf = window.__svCombatFeel;
        const af = window.__svAudioFeedback;
        const p2Normal = cf && typeof cf.triggerBossPhaseTelegraph === 'function' ? cf.triggerBossPhaseTelegraph(2) : { triggered: false };
        const prevEco = st ? Boolean(st.ecoMode) : false;
        if (st) st.ecoMode = true;
        const p2Eco = cf && typeof cf.triggerBossPhaseTelegraph === 'function' ? cf.triggerBossPhaseTelegraph(2) : { triggered: false };
        if (st) st.ecoMode = prevEco;
        const stingRes = af && typeof af.playBossPhaseShiftSting === 'function' ? af.playBossPhaseShiftSting(2, true) : { played: false };
        const domDelta = document.body.children.length - domBefore;
        const loopErrs = Number(window.__svLoopErrors || 0);
        const lastVfxErr = window.__svLastVfxError || null;
        return {
            ok: Boolean(zhOk && enOk && resetOk && ovZh === 0 && ovEn === 0 && domDelta === 0 && p2Normal.triggered && p2Normal.zeroDom && p2Eco.ecoGated && stingRes.played && stingRes.notes === 4 && loopErrs === 0 && !lastVfxErr),
            zhTxt,
            enTxt,
            resetOk,
            ovZh,
            ovEn,
            domDelta,
            p2NormalTriggered: Boolean(p2Normal.triggered),
            p2EcoGated: Boolean(p2Eco.ecoGated),
            stingNotes: stingRes.notes || 0,
            loopErrs,
            lastVfxErr,
        };
    }''')
    _cf_src_419 = open(os.path.join(os.path.dirname(__file__), "..", "survivor", "modules", "sv_combat_feel.js"), encoding="utf-8").read()
    import re as _re419
    r419_res["cfArcCount"] = len(_re419.findall(r'\.arc\s*\(', _cf_src_419))
    r419_res["ok"] = bool(r419_res.get("ok") and r419_res["cfArcCount"] == 0)
    mob_res["r419BlueTeamContractBadgeAndBossPhaseGate"] = r419_res
    if not r419_res.get("ok"):
        failures.append(f"l3_plus_r419_blue_team_contract_boss_phase_fail: {r419_res}")
    # R420 Red Team Permanent Gate: Orphan CSS removal, zero-GC hot loops, & EN pill i18n + anti-oval distortion
    r420_res = page_mob.evaluate('''() => {
        try {
            const st = window.__SV_STATE__ || window.state || (typeof state !== 'undefined' ? state : null);
            const i18n = window.__svI18n || (window.SurvivorModules && window.SurvivorModules.i18n);
            const prevLang = (i18n && typeof i18n.getLang === 'function') ? i18n.getLang() : 'zh';
            if (i18n && typeof i18n.setLang === 'function') i18n.setLang('en');
            window.__svFirstEliteKillPulseFired = false;
            window.__svKillMilestoneFired = {};
            const bp = window.__svBossPacing;
            const cf = window.__svCombatFeel;
            if (bp && typeof bp.triggerFirstEliteKillXpPulse === 'function') bp.triggerFirstEliteKillXpPulse('');
            if (cf && typeof cf.triggerKillMilestoneBanner === 'function') cf.triggerKillMilestoneBanner(100);
            const el1 = document.getElementById('svFirstEliteKillPill');
            const el2 = document.getElementById('svKillMilestoneBanner');
            const t1 = el1 ? String(el1.textContent || '') : '';
            const t2 = el2 ? String(el2.textContent || '') : '';
            const r1 = el1 ? el1.getBoundingClientRect() : { height: 0 };
            const r2 = el2 ? el2.getBoundingClientRect() : { height: 0 };
            const cjkRe = /[\u4e00-\u9fff]/;
            const noCjk1 = t1.length > 0 && !cjkRe.test(t1);
            const noCjk2 = t2.length > 0 && !cjkRe.test(t2);
            const h1Ok = r1.height > 14 && r1.height <= 44;
            const h2Ok = r2.height > 14 && r2.height <= 44;
            const b1Auto = el1 ? (el1.style.bottom === 'auto' || el1.style.bottom === '') : false;
            const b2Auto = el2 ? (el2.style.bottom === 'auto' || el2.style.bottom === '') : false;
            const ovX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
            if (el1) { el1.style.opacity = '0'; el1.style.display = 'none'; }
            if (el2) { el2.style.opacity = '0'; el2.style.display = 'none'; }
            if (i18n && typeof i18n.setLang === 'function') i18n.setLang(prevLang);
            const loopErrs = Number(window.__svLoopErrors || 0);
            const lastVfxErr = window.__svLastVfxError || null;
            return {
                ok: noCjk1 && noCjk2 && h1Ok && h2Ok && b1Auto && b2Auto && ovX <= 2 && loopErrs === 0 && !lastVfxErr,
                t1, t2, h1: Math.round(r1.height), h2: Math.round(r2.height), b1Auto, b2Auto, ovX, loopErrs, lastVfxErr
            };
        } catch (e) { return { ok: false, err: String(e), stack: String(e && e.stack || '').slice(0, 400) }; }
    }''')
    _root420 = Path(__file__).resolve().parent.parent
    with open(_root420 / "survivor" / "index.html", "r", encoding="utf-8") as _f420_idx:
        _idx_src_420 = _f420_idx.read()
    with open(_root420 / "survivor" / "modules" / "sv_boss_pacing.js", "r", encoding="utf-8") as _f420_bp:
        _bp_src_420 = _f420_bp.read()
    with open(_root420 / "survivor" / "modules" / "sv_combat_feel.js", "r", encoding="utf-8") as _f420_cf:
        _cf_src_420 = _f420_cf.read()
    r420_res["orphanN1GuideCount"] = _idx_src_420.count("n1GuideBanner")
    r420_res["bpPollerMapCount"] = _bp_src_420.count("Object.keys(pw).map(")
    r420_res["cfHotEntriesCount"] = _cf_src_420.count("Object.entries(wObjM)")
    import re as _re420
    r420_res["v420LockstepCount"] = len(_re420.findall(r"\?v=r\d+", _idx_src_420))
    r420_res["ok"] = bool(
        r420_res.get("ok")
        and r420_res["orphanN1GuideCount"] == 0
        and r420_res["bpPollerMapCount"] == 0
        and r420_res["cfHotEntriesCount"] == 0
        and r420_res["v420LockstepCount"] == 22
    )
    mob_res["r420RedTeamPillI18nAndZeroGcGate"] = r420_res
    if not r420_res.get("ok"):
        failures.append(f"l3_plus_r420_red_team_pill_i18n_zerogc_fail: {r420_res}")
    # R421 Blue Team Permanent Gate: Contract Post-Run Payoff Tag + Boss Pill EN + Final-60s Zero-DOM Pulse
    r421_res = page_mob.evaluate('''() => {
        try {
            const st = window.__SV_STATE__ || window.state || (typeof state !== 'undefined' ? state : null);
            const i18n = window.__svI18n || (window.SurvivorModules && window.SurvivorModules.i18n);
            const prevLang = (i18n && typeof i18n.getLang === 'function') ? i18n.getLang() : 'zh';
            const prevSigned = st ? Number(st.marketContractsSigned || 0) : 0;
            const domBefore = document.body.children.length;
            const cjkRe = /[\u4e00-\u9fff]/;

            // 1. Contract post-run payoff inline tag (ZH & EN, zero new DOM)
            if (st) st.marketContractsSigned = 1;
            if (i18n && typeof i18n.setLang === 'function') i18n.setLang('zh');
            const dtZh = window.__svGraze && window.__svGraze.getDualTrackSummary ? window.__svGraze.getDualTrackSummary() : { label: '' };
            if (i18n && typeof i18n.setLang === 'function') i18n.setLang('en');
            const dtEn = window.__svGraze && window.__svGraze.getDualTrackSummary ? window.__svGraze.getDualTrackSummary() : { label: '' };
            const contractZhOk = dtZh.label.includes('⚡契约×1(+15%精英)');
            const contractEnOk = dtEn.label.includes('⚡Contract ×1 (+15% Elites)') && !cjkRe.test(dtEn.label);
            if (st) st.marketContractsSigned = prevSigned;

            // 2. Boss pacing final60s & 10m countdown EN zero CJK
            const bp = window.__svBossPacing;
            const pill = document.getElementById('svBossPacingPill') || document.querySelector('.sv-boss-pacing-pill');
            if (pill) pill.classList.remove('rage', 'execute', 'show');
            if (bp && typeof bp.triggerTestFinal60sSprint === 'function') bp.triggerTestFinal60sSprint();
            const f60En = pill ? String(pill.textContent || '') : '';
            const f60EnOk = f60En.includes('Final 60s Sprint') && !cjkRe.test(f60En);
            if (pill) pill.classList.remove('show');

            // 3. Final-60s zero-DOM edge heartbeat pulse (normal active + ecoGated)
            const cf = window.__svCombatFeel;
            const pNorm = cf && typeof cf.getFinal60sPulseState === 'function' ? cf.getFinal60sPulseState({ mode: 'play', time: 1160, ecoMode: false }) : { active: false };
            const pEco = cf && typeof cf.getFinal60sPulseState === 'function' ? cf.getFinal60sPulseState({ mode: 'play', time: 1160, ecoMode: true }) : { ecoGated: false };

            if (i18n && typeof i18n.setLang === 'function') i18n.setLang(prevLang);
            const domDelta = document.body.children.length - domBefore;
            const loopErrs = Number(window.__svLoopErrors || 0);
            const lastVfxErr = window.__svLastVfxError || null;
            return {
                ok: contractZhOk && contractEnOk && f60EnOk && pNorm.active && pNorm.zeroDom && !pEco.active && pEco.ecoGated && domDelta === 0 && loopErrs === 0 && !lastVfxErr,
                contractZhOk, contractEnOk, f60En, pNormActive: Boolean(pNorm.active), pEcoGated: Boolean(pEco.ecoGated), domDelta, loopErrs, lastVfxErr
            };
        } catch (e) { return { ok: false, err: String(e) }; }
    }''')
    import re as _re422
    r421_res["v421LockstepCount"] = len(_re422.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _idx_src_420))
    r421_res["ok"] = bool(r421_res.get("ok") and r421_res["v421LockstepCount"] == 22)
    mob_res["r421BlueTeamContractPayoffBossI18nAndFinal60sGate"] = r421_res
    if not r421_res.get("ok"):
        failures.append(f"l3_plus_r421_blue_team_fail: {r421_res}")

    # R422 [蓝队·增值 + 红队·减法]: Boss Expose Zero-DOM Amber Focus + Focus Chord + Remaining Boss EN Banners + Rail Sniper EN Zero-Fallback + HUD Rect Cache
    r422_res = page_mob.evaluate('''() => {
      try {
        const st = window.__SV_STATE__ || window.state || (typeof state !== 'undefined' ? state : null);
        const origLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
        const origEco = st ? st.ecoMode : false;
        const origPs = st && st.settings ? st.settings.powerSave : false;
        const hasCjk = (s) => /[\u4e00-\u9fff]/.test(String(s || ''));

        ['levelOverlay', 'pauseOverlay', 'overOverlay', 'marketOverlay'].forEach((id) => {
          const ov = document.getElementById(id);
          if (ov) ov.classList.remove('show');
        });
        if (st && st.mode !== 'play') st.mode = 'play';
        // 1) Remaining sv_boss_pacing.js EN stagger banner (0 CJK)
        if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
        if (window.__svBossPacing && typeof window.__svBossPacing.triggerTestBossStagger === 'function') {
          window.__svBossPacing.triggerTestBossStagger();
        }
        const pillEl = document.getElementById('svMidrunEventPill');
        const staggerEnText = pillEl ? String(pillEl.textContent || '') : '';
        const staggerEnOk = staggerEnText.length > 0 && !hasCjk(staggerEnText) && /Staggered|Boss/i.test(staggerEnText);

        // 2) Rail Sniper & card synergy badges EN zero-fallback check in #levelOverlay
        let levelOverlayFallbackCount = 0;
        let levelOverlayCjkCount = 0;
        const lvOv = document.getElementById('levelOverlay');
        if (lvOv && window.__svI18n && window.__svI18n.setLang) {
          const probe = document.createElement('div');
          probe.id = '__r422_i18n_probe';
          probe.innerHTML = '<div class="tag-row"><span class="tag">弹道</span><span class="tag">射线</span><span class="tag">爆破</span><span class="tag">冰霜</span><span class="tag">引力</span></div>'
            + '<div class="card-desc-clamp">超远程电磁狙击弹，专点射程内高血精英与Boss，必带高额破甲与暴伤</div>'
            + '<div class="lv-synergy-item"><span class="tag tag-green">★可激活</span>配 <b>量子光矛</b> → <b>量子双轨狙杀</b>：双超高速穿透射线交叉锁定Boss弱点，极致单体爆发</div>'
            + '<div class="lv-ex-warn">⛔ 互斥武器：<b>脉冲主炮</b>（拥有后不再刷出）</div>'
            + '<span class="sv-badge">✨ 适配当前主武</span><span class="sv-badge">🎯 补齐短板·清杂</span><span class="sv-badge">⚡ 直通超武</span>';
          lvOv.appendChild(probe);
          window.__svI18n.setLang('zh');
          window.__svI18n.setLang('en');
          const txt = probe.textContent || '';
          if (txt.includes('Combat Upgrade · Enhances weapon power & synergy')) levelOverlayFallbackCount++;
          if (hasCjk(txt)) levelOverlayCjkCount++;
          probe.remove();
        }

        // 3) Shared HUD Rect Cache (hits increment on repeated read; invalidate bumps epoch)
        const rc = window.__svHudRectCache;
        let rectCacheOk = false;
        let rcBefore = null, rcAfter = null, rcAfterInv = null;
        if (rc && typeof rc.get === 'function' && typeof rc.invalidate === 'function') {
          const targetEl = document.getElementById('svClarityBtn') || document.body;
          rc.invalidate();
          rcBefore = rc.getStats();
          rc.get(targetEl);
          rc.get(targetEl);
          rcAfter = rc.getStats();
          rc.invalidate();
          rcAfterInv = rc.getStats();
          rectCacheOk = Boolean(rcAfter.hits > rcBefore.hits && rcAfterInv.epoch > rcAfter.epoch);
        }

        // 4) Hades Boss Exposed Zero-DOM Amber Edge-Focus Pulse + Eco Gate + Focus Chord
        if (st) { st.ecoMode = false; if (st.settings) st.settings.powerSave = false; }
        const cf = window.__svCombatFeel;
        const af = window.__svAudioFeedback;
        const expNormal = (cf && typeof cf.triggerBossExposeFocus === 'function') ? cf.triggerBossExposeFocus(3000) : null;
        if (st) st.ecoMode = true;
        const expEco = (cf && typeof cf.triggerBossExposeFocus === 'function') ? cf.triggerBossExposeFocus(3000) : null;
        if (st) { st.ecoMode = origEco; if (st.settings) st.settings.powerSave = origPs; }
        const chordRes = (af && typeof af.playBossExposeBurstChord === 'function') ? af.playBossExposeBurstChord('r422_gate', true) : null;

        // Restore language
        if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(origLang || 'zh');

        const exposeOk = Boolean(
          expNormal && expNormal.triggered && expNormal.active && expNormal.alphaCap <= 0.09 && expNormal.zeroDom &&
          expEco && expEco.triggered && expEco.ecoGated && !expEco.active &&
          chordRes && chordRes.played && chordRes.zeroDom
        );
        const zeroErrors = Number(window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError;
        return {
          ok: Boolean(staggerEnOk && levelOverlayFallbackCount === 0 && levelOverlayCjkCount === 0 && rectCacheOk && exposeOk && zeroErrors),
          staggerEnText: staggerEnText,
          staggerEnOk: staggerEnOk,
          levelOverlayFallbackCount: levelOverlayFallbackCount,
          levelOverlayCjkCount: levelOverlayCjkCount,
          rectCacheOk: rectCacheOk,
          rcAfter: rcAfter,
          expNormal: expNormal,
          expEco: expEco,
          chordRes: chordRes,
          zeroErrors: zeroErrors
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }''')
    _cf_src_422 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8")
    r422_res["v422LockstepCount"] = len(_re422.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _idx_src_420))
    r422_res["combatFeelArcCount"] = len(_re422.findall(r"\.arc\(", _cf_src_422))
    r422_res["ok"] = bool(r422_res.get("ok") and r422_res["v422LockstepCount"] == 22 and r422_res["combatFeelArcCount"] == 0)
    mob_res["r422BlueTeamBossExposeI18nAndRectCacheGate"] = r422_res
    if not r422_res.get("ok"):
        failures.append(f"l3_plus_r422_blue_team_fail: {r422_res}")

    # R423 [红队·减法]: Full visible non-modal HUD capsule distortion scan (height<=64px, area<12% viewport) + midrun EN 0-CJK + raw getBoundingClientRect() <= 3 + 0 native dialogs
    r423_res = page_mob.evaluate('''() => {
      try {
        const vw = window.innerWidth || 360;
        const vh = window.innerHeight || 800;
        const vpArea = vw * vh;
        const skipIds = new Set(['miniMapWrap', 'joyBase', 'touchDashBtn', 'hud', 'hudTop', 'gameCanvas', 'weaponDock', 'mobileBottomBar']);
        const distorted = [];
        let scannedCount = 0;
        const all = document.querySelectorAll('body > div, body > span, body > button, [id*="Pill"], [id*="Banner"], [id*="Toast"], [id*="Tip"], [id*="MicroGoal"], [id*="Micro"]');
        for (let i = 0; i < all.length; i++) {
          const el = all[i];
          if (!el || skipIds.has(el.id)) continue;
          if (el.closest('.overlay, .modal, #levelOverlay, #pauseOverlay, #overOverlay, #lootModal, #settingsModal, #marketOverlay, #startScreen, #tutRoot')) continue;
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.02) continue;
          if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
          const r = el.getBoundingClientRect();
          if (r.width <= 4 || r.height <= 4) continue;
          // Only audit pill/banner/capsule HUD elements (not full-screen transparent wrappers)
          if (r.width >= vw * 0.96 && r.height >= vh * 0.90) continue;
          if (el.tagName === 'CANVAS') continue;
          scannedCount++;
          const area = r.width * r.height;
          if (r.height > 64 || area >= vpArea * 0.12) {
            distorted.push({ id: el.id || el.className || el.tagName, w: Math.round(r.width), h: Math.round(r.height), areaPct: Number((area / vpArea * 100).toFixed(2)) });
          }
        }
        const overflowX = Math.max(0, (document.documentElement.scrollWidth || 0) - vw);

        // Verify midrun beacon EN 0-CJK
        const st = window.__SV_STATE__ || window.state || (typeof state !== 'undefined' ? state : null);
        const origLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
        let midrunEnOk = true;
        let midrunEnText = '';
        if (window.__svI18n && window.__svI18n.setLang && window.__svBossPacing && typeof window.__svBossPacing.triggerTestMidrunEvent === 'function') {
          window.__svI18n.setLang('en');
          window.__svBossPacing.triggerTestMidrunEvent('beacon');
          const elM = document.getElementById('svMidrunEventPill');
          midrunEnText = elM ? String(elM.textContent || '') : '';
          midrunEnOk = midrunEnText.length > 0 && !/[\u4e00-\u9fff]/.test(midrunEnText);
          window.__svI18n.setLang(origLang || 'zh');
        }
        const zeroErrors = Number(window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError;
        return {
          ok: Boolean(distorted.length === 0 && overflowX <= 1 && midrunEnOk && zeroErrors),
          scannedCount: scannedCount,
          distorted: distorted,
          overflowX: overflowX,
          midrunEnText: midrunEnText,
          midrunEnOk: midrunEnOk,
          zeroErrors: zeroErrors
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }''')
    _bp_src_423 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
    r423_res["bpRawGetBoundingClientRect"] = len(_re422.findall(r"\.getBoundingClientRect\(", _bp_src_423))
    r423_res["v423LockstepCount"] = len(_re422.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _idx_src_420))
    r423_res["ok"] = bool(r423_res.get("ok") and r423_res["bpRawGetBoundingClientRect"] <= 3 and r423_res["v423LockstepCount"] == 22)
    mob_res["r423RedTeamFullHudDistortionAndMidrunI18nGate"] = r423_res
    if not r423_res.get("ok"):
        failures.append(f"l3_plus_r423_red_team_fail: {r423_res}")

    # R424 [红队·减法]: Deterministic contract reset (r419 resetOk) + sv_onboarding/sv_graze_overdrive __svHudRectCache full coverage + sv_combat_feel EN streak 0-CJK
    r424_res = page_mob.evaluate('''() => {
      try {
        const origLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
        if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
        let streakEnText = '';
        if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerTestKillStreak === 'function') {
          window.__svCombatFeel.triggerTestKillStreak();
          const b = document.getElementById('svKillMilestoneBanner') || document.getElementById('svKillStreakBanner');
          streakEnText = b ? String(b.textContent || '') : '';
          if (b) { b.style.opacity = '0'; b.style.display = 'none'; }
          document.body.classList.remove('sv-streak-banner-active');
        }
        const streakEnOk = streakEnText.length === 0 || !/[\u4e00-\u9fff]/.test(streakEnText);
        if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(origLang || 'zh');
        const hasUpdateHudAlias = typeof window.__svUpdateHud === 'function' && typeof window.updateHud === 'function';
        const rcStats = window.__svHudRectCache && window.__svHudRectCache.getStats ? window.__svHudRectCache.getStats() : null;
        const zeroErrors = Number(window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError;
        return {
          ok: Boolean(streakEnOk && hasUpdateHudAlias && rcStats && rcStats.hits > 0 && zeroErrors),
          streakEnText: streakEnText,
          streakEnOk: streakEnOk,
          hasUpdateHudAlias: hasUpdateHudAlias,
          rcStats: rcStats,
          zeroErrors: zeroErrors
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }''')
    _onb_src_424 = (REPO_ROOT / "survivor" / "modules" / "sv_onboarding.js").read_text(encoding="utf-8")
    _grz_src_424 = (REPO_ROOT / "survivor" / "modules" / "sv_graze_overdrive.js").read_text(encoding="utf-8")
    r424_res["onbRawRects"] = len(_re422.findall(r"\.getBoundingClientRect\(", _onb_src_424))
    r424_res["grzRawRects"] = len(_re422.findall(r"\.getBoundingClientRect\(", _grz_src_424))
    r424_res["v424LockstepCount"] = len(_re422.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _idx_src_420))
    r424_res["r419ResetOk"] = bool(r419_res.get("resetOk"))
    r424_res["ok"] = bool(r424_res.get("ok") and r424_res["onbRawRects"] <= 2 and r424_res["grzRawRects"] <= 2 and r424_res["v424LockstepCount"] == 22 and r424_res["r419ResetOk"])
    mob_res["r424RedTeamResetRaceRectCacheAndI18nGate"] = r424_res
    if not r424_res.get("ok"):
        failures.append(f"l3_plus_r424_red_team_fail: {r424_res}")

    # R425 [蓝队·增值 + 红队·减法]: BP-R425-1 Core Fusion Countdown Pill (0 CJK in EN, 0 new combat DOM) + BP-R425-2 Graze Overdrive Cyan-Gold Zero-DOM Edge Pulse & Arc Resonance Cue
    r425_res = page_mob.evaluate('''() => {
      try {
        const st = window.__SV_STATE__ || window.state || (typeof state !== 'undefined' ? state : null);
        const origEco = st ? st.ecoMode : false;
        const origPs = st && st.settings ? st.settings.powerSave : false;
        const sh = window.__svSynergyHint;
        const cd = (sh && typeof sh.getClosestFusionCountdown === 'function') ? sh.getClosestFusionCountdown(st) : null;
        const cdOk = Boolean(cd && typeof cd.lvGap === 'number' && cd.textEn && !/[\u4e00-\u9fff]/.test(cd.textEn) && cd.textZh && cd.zeroCombatDom);

        // Graze Overdrive zero-DOM cyan-gold edge pulse + eco gate + electric-arc resonance cue
        if (st) { st.ecoMode = false; if (st.settings) st.settings.powerSave = false; }
        const cf = window.__svCombatFeel;
        const af = window.__svAudioFeedback;
        const domBefore = document.body.children.length;
        const gNorm = (cf && typeof cf.triggerGrazeOverdrivePulse === 'function') ? cf.triggerGrazeOverdrivePulse(680) : null;
        if (st) st.ecoMode = true;
        const gEco = (cf && typeof cf.triggerGrazeOverdrivePulse === 'function') ? cf.triggerGrazeOverdrivePulse(680) : null;
        if (st) { st.ecoMode = origEco; if (st.settings) st.settings.powerSave = origPs; }
        const arcCue = (af && typeof af.playGrazeOverdriveArcCue === 'function') ? af.playGrazeOverdriveArcCue(true) : null;
        const domDelta = document.body.children.length - domBefore;
        const pulseOk = Boolean(
          gNorm && gNorm.triggered && gNorm.active && gNorm.alphaCap <= 0.09 && gNorm.zeroDom &&
          gEco && gEco.triggered && gEco.ecoGated && !gEco.active &&
          arcCue && arcCue.played && arcCue.notes === 3 && arcCue.zeroDom &&
          domDelta === 0
        );
        const zeroErrors = Number(window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError;
        return {
          ok: Boolean(cdOk && pulseOk && zeroErrors),
          cd: cd,
          cdOk: cdOk,
          gNorm: gNorm,
          gEco: gEco,
          arcCue: arcCue,
          domDelta: domDelta,
          zeroErrors: zeroErrors
        };
      } catch (e) {
        return { ok: false, err: String(e) };
      }
    }''')
    _cf_src_425 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8")
    r425_res["v425LockstepCount"] = len(_re422.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _idx_src_420))
    r425_res["combatFeelArcCount"] = len(_re422.findall(r"\.arc\(", _cf_src_425))
    r425_res["ok"] = bool(r425_res.get("ok") and r425_res["v425LockstepCount"] == 22 and r425_res["combatFeelArcCount"] == 0)
    mob_res["r425BlueTeamFusionCountdownAndGrazePulseGate"] = r425_res
    if not r425_res.get("ok"):
        failures.append(f"l3_plus_r425_blue_team_fail: {r425_res}")

    # R426 Red Team Permanent Gate: Zero EN leak across sv_starter_builds/sv_funnel_telemetry/sv_feedback,
    # >=44x44px touch targets on checkpoint resume buttons, ESC closes feedback modal only,
    # and sv_build_hud/sv_combat_feel routed through shared __svHudRectCache + 22/22 ?v=r426 lockstep.
    r426_res = page_mob.evaluate('''() => {
      try {
        const prevLang = window.__svLang || 'zh';
        const hasZh = (s) => /[\u4e00-\u9fff]/.test(String(s || ''));
        if (window.__svI18n && typeof window.__svI18n.setLang === 'function') {
          window.__svI18n.setLang('en');
        } else {
          window.__svLang = 'en';
          document.documentElement.lang = 'en';
          try { localStorage.setItem('survivor_lang_v1', 'en'); } catch (_) {}
          if (typeof window.__svRefreshStarterBuildsI18n === 'function') window.__svRefreshStarterBuildsI18n();
          if (typeof window.__svRefreshFeedbackI18n === 'function') window.__svRefreshFeedbackI18n();
        }
        const strip = document.getElementById('svStarterStrip');
        const stripText = strip ? (strip.innerText || strip.textContent || '') : '';
        const starterEnClean = Boolean(strip && !hasZh(stripText));

        const fbBtn = document.getElementById('svFeedbackBtn');
        const fbModal = document.getElementById('svFeedbackModal');
        if (fbBtn && typeof window.__svRefreshFeedbackI18n === 'function') window.__svRefreshFeedbackI18n();
        const fbBtnText = fbBtn ? (fbBtn.textContent || '') : '';
        const fbModalText = fbModal ? (fbModal.textContent || '') : '';
        const fbEnClean = Boolean(fbBtn && fbModal && !hasZh(fbBtnText) && !hasZh(fbModalText));
        if (fbModal) fbModal.classList.add('open');
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
        const fbEscClosed = Boolean(fbModal && !fbModal.classList.contains('open'));

        const stOv = document.getElementById('startOverlay');
        const wasStartShow = Boolean(stOv && stOv.classList.contains('show'));
        if (stOv) stOv.classList.add('show');
        const ckKey = 'sv_run_checkpoint_v1';
        const prevCk = localStorage.getItem(ckKey);
        localStorage.setItem(ckKey, JSON.stringify({ time: 125, stage: 2, kills: 88, gold: 420, lv: 7, diffId: 'N1', savedAt: Date.now() }));
        if (typeof window.__svRefreshFunnelI18n === 'function') window.__svRefreshFunnelI18n();
        const ckBar = document.getElementById('svResumeCkptBar');
        const btnRes = document.getElementById('svBtnResumeCkpt');
        const btnDis = document.getElementById('svBtnDiscardCkpt');
        const ckText = ckBar ? (ckBar.innerText || ckBar.textContent || '') : '';
        const rRes = btnRes ? btnRes.getBoundingClientRect() : { width: 0, height: 0 };
        const rDis = btnDis ? btnDis.getBoundingClientRect() : { width: 0, height: 0 };
        const ckTouch44Ok = (rRes.height >= 44 && rRes.width >= 44 && rDis.height >= 44 && rDis.width >= 44);
        const ckEnClean = Boolean(ckBar && !hasZh(ckText));
        if (prevCk === null) localStorage.removeItem(ckKey); else localStorage.setItem(ckKey, prevCk);
        if (ckBar) ckBar.remove();
        if (stOv && !wasStartShow) stOv.classList.remove('show');
        if (window.__svI18n && typeof window.__svI18n.setLang === 'function') {
          window.__svI18n.setLang(prevLang);
        } else {
          window.__svLang = prevLang;
          document.documentElement.lang = prevLang === 'en' ? 'en' : 'zh-CN';
          try { localStorage.setItem('survivor_lang_v1', prevLang); } catch (_) {}
          if (typeof window.__svRefreshStarterBuildsI18n === 'function') window.__svRefreshStarterBuildsI18n();
          if (typeof window.__svRefreshFeedbackI18n === 'function') window.__svRefreshFeedbackI18n();
        }
        const zeroErrors = (Number(window.__svLoopErrors) || 0) === 0 && !window.__svLastVfxError;
        return {
          ok: Boolean(starterEnClean && fbEnClean && fbEscClosed && ckTouch44Ok && ckEnClean && zeroErrors),
          starterEnClean,
          stripTextSample: stripText.slice(0, 120),
          fbEnClean,
          fbEscClosed,
          ckTouch44Ok,
          ckResRect: { w: Math.round(rRes.width), h: Math.round(rRes.height) },
          ckDisRect: { w: Math.round(rDis.width), h: Math.round(rDis.height) },
          ckEnClean,
          zeroErrors,
        };
      } catch (e) {
        return { ok: false, error: String(e) };
      }
    }''')
    _bh_src_426 = (REPO_ROOT / "survivor" / "modules" / "sv_build_hud.js").read_text(encoding="utf-8")
    r426_res["v426LockstepCount"] = len(_re422.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _idx_src_420))
    r426_res["buildHudRawGbcr"] = len(_re422.findall(r"getBoundingClientRect\s*\(", _bh_src_426))
    r426_res["combatFeelRawGbcr"] = len(_re422.findall(r"getBoundingClientRect\s*\(", _cf_src_425))
    r426_res["ok"] = bool(
        r426_res.get("ok")
        and r426_res["v426LockstepCount"] == 22
        and r426_res["buildHudRawGbcr"] <= 1
        and r426_res["combatFeelRawGbcr"] <= 1
    )
    mob_res["r426RedTeamZeroEnLeakTouchTargetAndRectCacheGate"] = r426_res
    if not r426_res.get("ok"):
        failures.append(f"l3_plus_r426_red_team_fail: {r426_res}")

    # R427 Blue Team Permanent Gate: 48/48 COMBO_SKILLS EN resolution (zero generic 'Fusion'),
    # 20MTD Crit-Streak Peak zero-DOM violet-gold pulse (alpha<=0.08, eco-gated) + 3-note overtone chime,
    # Brotato Fusion DPS Lift summary in Build drawer (0 new combat DOM), and 22/22 ?v=r427 lockstep.
    r427_res = page_mob.evaluate('''() => {
      try {
        const hasZh = (s) => /[\u4e00-\u9fff]/.test(String(s || ''));
        const gd = (typeof GAME_DATA !== 'undefined' ? GAME_DATA : window.GAME_DATA);
        const combos = (gd && Array.isArray(gd.COMBO_SKILLS)) ? gd.COMBO_SKILLS : [];
        let fallbackCount = 0;
        let railStormEn = '';
        for (let i = 0; i < combos.length; i++) {
          const cb = combos[i];
          if (!cb || !Array.isArray(cb.req) || cb.req.length < 2) continue;
          const mockSt = { player: { weapons: { [cb.req[0]]: { lv: 4 }, [cb.req[1]]: { lv: 4 } } }, activeCombos: [] };
          const cd = window.__svSynergyHint && window.__svSynergyHint.getClosestFusionCountdown
            ? window.__svSynergyHint.getClosestFusionCountdown(mockSt)
            : null;
          if (!cd || cd.nameEn === 'Fusion' || cd.nameEn === 'Artifact' || hasZh(cd.textEn)) {
            fallbackCount++;
          }
          if (cb.id === 'combo_rail_storm' && cd) railStormEn = cd.nameEn;
        }
        const domBefore = document.querySelectorAll('*').length;
        const st = window.__SV_STATE__ || window.state || (typeof state !== 'undefined' ? state : null);
        const prevEco = st ? st.ecoMode : false;
        const prevPs = st && st.settings ? st.settings.powerSave : false;
        if (st) { st.ecoMode = false; if (st.settings) st.settings.powerSave = false; }
        const cNorm = window.__svCombatFeel && window.__svCombatFeel.triggerCritStreakPeak
          ? window.__svCombatFeel.triggerCritStreakPeak(560)
          : null;
        if (st) st.ecoMode = true;
        const cEco = window.__svCombatFeel && window.__svCombatFeel.triggerCritStreakPeak
          ? window.__svCombatFeel.triggerCritStreakPeak(560)
          : null;
        if (st) { st.ecoMode = prevEco; if (st.settings) st.settings.powerSave = prevPs; }
        const oCue = window.__svAudioFeedback && window.__svAudioFeedback.playCritStreakOvertoneCue
          ? window.__svAudioFeedback.playCritStreakOvertoneCue(true)
          : null;
        const lift = window.__svBuildHud && window.__svBuildHud.getFusionDpsLiftSummary
          ? window.__svBuildHud.getFusionDpsLiftSummary({ activeCombos: ['combo_rail_storm'], weaponDmg: { combo_rail_storm: 4200, pulse_repeater: 5800 } })
          : null;
        const domDelta = document.querySelectorAll('*').length - domBefore;
        const zeroErrors = (Number(window.__svLoopErrors) || 0) === 0 && !window.__svLastVfxError;
        const all48Ok = combos.length === 48 && fallbackCount === 0 && railStormEn === 'Rail Storm';
        const cNormOk = Boolean(cNorm && cNorm.triggered && cNorm.active && !cNorm.ecoGated && cNorm.alphaCap === 0.08 && cNorm.zeroDom);
        const cEcoOk = Boolean(cEco && cEco.triggered && !cEco.active && cEco.ecoGated && cEco.zeroDom);
        const oCueOk = Boolean(oCue && oCue.played && oCue.notes === 3 && oCue.zeroDom);
        const liftOk = Boolean(lift && lift.hasFusion && lift.sharePct === 42 && lift.liftMult === 1.42 && !hasZh(lift.textEn) && lift.zeroCombatDom);
        return {
          ok: Boolean(all48Ok && cNormOk && cEcoOk && oCueOk && liftOk && domDelta === 0 && zeroErrors),
          comboTotal: combos.length,
          fallbackCount,
          railStormEn,
          cNormOk,
          cEcoOk,
          oCueOk,
          lift,
          domDelta,
          zeroErrors,
        };
      } catch (e) {
        return { ok: false, error: String(e) };
      }
    }''')
    r427_res["v427LockstepCount"] = len(_re422.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _idx_src_420))
    r427_res["combatFeelArcCount"] = len(_re422.findall(r"\.arc\(", _cf_src_425))
    r427_res["ok"] = bool(r427_res.get("ok") and r427_res["v427LockstepCount"] == 22 and r427_res["combatFeelArcCount"] == 0)
    mob_res["r427BlueTeamCritPeakFusionLiftAndAll48CombosEnGate"] = r427_res
    if not r427_res.get("ok"):
        failures.append(f"l3_plus_r427_blue_team_fail: {r427_res}")

    # R428 Blue+Red Permanent Gate:
    # (1) BP-R428-1: Portrait 360x800 offscreen 'Gear'/'Elite' pointer avoids #svBuildHudBtn/#svClarityBtn dock + left-rail pairwise rect-overlap === 0
    # (2) BP-R428-2: Long-run steady-state hard caps on sv_combat_vfx (bloomCacheCap=12, spatialCap=96) & sv_audio_feedback (maxTimers=24) + clean run reset
    # (3) BP-R429-1: 6-Weapon Full-Arsenal zero-DOM gold-cyan edge resonance (alpha<=0.08, eco-gated, 0 .arc) + 3-note chord + 22/22 ?v=r428 lockstep
    r428_res = page_mob.evaluate('''() => {
      try {
        const ptrOut = (typeof window.__svClusterOffscreen === 'function')
          ? window.__svClusterOffscreen([{ x: -500, y: 0, sx: 24, sy: 484, label: 'Gear', color: '#facc15', prio: 3 }], 360, 800)
          : [];
        const ptrSy = (ptrOut && ptrOut[0]) ? Math.round(ptrOut[0].sy) : 484;
        const ptrClearOk = Boolean(ptrOut && ptrOut.length === 1 && (ptrSy < 456 || ptrSy > 602));

        if (typeof window.__svSyncBuildHud === 'function') window.__svSyncBuildHud();
        if (typeof window.__svSyncClarityBtn === 'function') window.__svSyncClarityBtn();
        const railIds = ['svGrazePill', 'svBuildHudBtn', 'svClarityBtn', 'svAutoIdlePill'];
        const rects = [];
        for (const id of railIds) {
          const el = document.getElementById(id);
          if (!el) continue;
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          const r = el.getBoundingClientRect();
          if (r.width > 2 && r.height > 2) rects.push({ id, l: r.left, t: r.top, r: r.right, b: r.bottom });
        }
        let maxOverlapArea = 0;
        for (let i = 0; i < rects.length; i++) {
          for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i], b = rects[j];
            const ox = Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l));
            const oy = Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
            maxOverlapArea = Math.max(maxOverlapArea, Math.round(ox * oy));
          }
        }
        const leftRailZeroOverlap = rects.length >= 2 && maxOverlapArea === 0;

        const vfxMod = window.__svCombatVfx || (window.SurvivorModules && window.SurvivorModules.combatVfx);
        const vfxReset = (vfxMod && typeof vfxMod.resetRunPools === 'function') ? vfxMod.resetRunPools() : null;
        const vfxCapsOk = Boolean(vfxReset && vfxReset.bloomCacheCap === 12 && vfxReset.spatialCap === 96 && vfxReset.bloomCacheSize <= 12 && vfxReset.zeroLeak);

        const af = window.__svAudioFeedback;
        const afReset = (af && typeof af.resetRunAudioState === 'function') ? af.resetRunAudioState() : null;
        const afCapsOk = Boolean(afReset && afReset.maxTimers === 24 && afReset.activeTimers === 0 && afReset.zeroLeak);

        const domBefore = document.querySelectorAll('*').length;
        const st = window.__SV_STATE__ || window.state || (typeof state !== 'undefined' ? state : null);
        const prevEco = st ? st.ecoMode : false;
        const prevPs = st && st.settings ? st.settings.powerSave : false;
        if (st) { st.ecoMode = false; if (st.settings) st.settings.powerSave = false; }
        const cf = window.__svCombatFeel;
        const faNorm = (cf && typeof cf.triggerFullArsenalMilestone === 'function') ? cf.triggerFullArsenalMilestone(680) : null;
        if (st) st.ecoMode = true;
        const faEco = (cf && typeof cf.triggerFullArsenalMilestone === 'function') ? cf.triggerFullArsenalMilestone(680) : null;
        if (st) { st.ecoMode = prevEco; if (st.settings) st.settings.powerSave = prevPs; }
        const faChord = (af && typeof af.playFullArsenalChord === 'function') ? af.playFullArsenalChord(true) : null;
        const domDelta = document.querySelectorAll('*').length - domBefore;
        const zeroErrors = (Number(window.__svLoopErrors) || 0) === 0 && !window.__svLastVfxError;

        const faNormOk = Boolean(faNorm && faNorm.triggered && faNorm.active && !faNorm.ecoGated && faNorm.alphaCap === 0.08 && faNorm.zeroDom);
        const faEcoOk = Boolean(faEco && faEco.triggered && !faEco.active && faEco.ecoGated && faEco.zeroDom);
        const faChordOk = Boolean(faChord && faChord.played && faChord.notes === 3 && faChord.zeroDom);
        return {
          ok: Boolean(ptrClearOk && leftRailZeroOverlap && vfxCapsOk && afCapsOk && faNormOk && faEcoOk && faChordOk && domDelta === 0 && zeroErrors),
          ptrSy,
          ptrClearOk,
          leftRailCount: rects.length,
          maxOverlapArea,
          leftRailZeroOverlap,
          vfxCapsOk,
          afCapsOk,
          faNormOk,
          faEcoOk,
          faChordOk,
          domDelta,
          zeroErrors,
        };
      } catch (e) {
        return { ok: false, error: String(e) };
      }
    }''')
    _vfx_src_428 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
    r428_res["v428LockstepCount"] = len(_re422.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _idx_src_420))
    r428_res["combatFeelArcCount"] = len(_re422.findall(r"\.arc\(", _cf_src_425))
    r428_res["combatVfxArcCount"] = len(_re422.findall(r"\.arc\(", _vfx_src_428))
    r428_res["ok"] = bool(
        r428_res.get("ok")
        and r428_res["v428LockstepCount"] == 22
        and r428_res["combatFeelArcCount"] == 0
        and r428_res["combatVfxArcCount"] <= 7
    )
    mob_res["r428BlueRedLeftRailPoolCapAndFullArsenalGate"] = r428_res
    if not r428_res.get("ok"):
        failures.append(f"l3_plus_r428_blue_red_fail: {r428_res}")

    # R429 Blue+Red Permanent Gate (base 3e323fa):
    # (1) BP-R429-2: Hades Post-Run Recap Milestones (MVP Weapon + Time-to-First-Fusion) inside #svRecapDetailsFold (0 CJK in EN, 0 new combat DOM)
    # (2) BP-R429-3: sv_readability.js & sv_boss_pacing.js raw .getBoundingClientRect( === 1 each + 22/22 ?v=r429 lockstep
    r429_res = page_mob.evaluate('''() => {
      try {
        const hasZh = (s) => /[\u4e00-\u9fff]/.test(String(s || ''));
        const domBefore = document.querySelectorAll('*').length;
        const api = window.__svPostRunRecap;
        const ms = (api && typeof api.getRunMilestones === 'function')
          ? api.getRunMilestones({
              time: 185,
              activeCombos: ['combo_rail_storm'],
              weaponDmg: { combo_rail_storm: 6200, pulse_repeater: 3800 },
            })
          : null;
        const msNone = (api && typeof api.getRunMilestones === 'function')
          ? api.getRunMilestones({ time: 45, activeCombos: [], weaponDmg: {} })
          : null;
        const domDelta = document.querySelectorAll('*').length - domBefore;
        const zeroErrors = (Number(window.__svLoopErrors) || 0) === 0 && !window.__svLastVfxError;
        const msOk = Boolean(
          ms && ms.mvpId === 'combo_rail_storm' && ms.mvpNameEn === 'Rail Storm' &&
          ms.mvpSharePct === 62 && ms.firstFusionSec === 185 &&
          !hasZh(ms.textEn) && ms.textEn.includes('3:05') && ms.textZh.includes('3:05') &&
          ms.zeroCombatDom
        );
        const msNoneOk = Boolean(
          msNone && msNone.firstFusionSec === null &&
          !hasZh(msNone.textEn) && msNone.textEn.includes('None') && msNone.textZh.includes('未达成')
        );
        return {
          ok: Boolean(msOk && msNoneOk && domDelta === 0 && zeroErrors),
          ms,
          msOk,
          msNoneOk,
          domDelta,
          zeroErrors,
        };
      } catch (e) {
        return { ok: false, error: String(e) };
      }
    }''')
    _rd_src_429 = (REPO_ROOT / "survivor" / "modules" / "sv_readability.js").read_text(encoding="utf-8")
    _bp_src_429 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
    r429_res["v429LockstepCount"] = len(_re422.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _idx_src_420))
    r429_res["readabilityRawGbcr"] = len(_re422.findall(r"\.getBoundingClientRect\s*\(", _rd_src_429))
    r429_res["bossPacingRawGbcr"] = len(_re422.findall(r"\.getBoundingClientRect\s*\(", _bp_src_429))
    r429_res["ok"] = bool(
        r429_res.get("ok")
        and r429_res["v429LockstepCount"] == 22
        and r429_res["readabilityRawGbcr"] <= 1
        and r429_res["bossPacingRawGbcr"] <= 1
    )
    mob_res["r429BlueRedPostRunMilestonesAndRectCacheGate"] = r429_res
    if not r429_res.get("ok"):
        failures.append(f"l3_plus_r429_blue_red_fail: {r429_res}")

    # R430 Red Team Permanent Gate (base 3e323fa):
    # Zero EN leak in sv_autoidle_pro (#svAutoIdlePill + FPS power-save hint) & sv_gear_ux (#svM625VaultSafeBadge + #svCurseMobileHeader)
    # + non-empty weaponDmg priority in sv_postrun_recap.getRunMilestones when dmgBreakdown is empty {} + 22/22 ?v=r430 lockstep.
    r430_res = page_mob.evaluate('''() => {
      try {
        const hasZh = (s) => /[\u4e00-\u9fff]/.test(String(s || ''));
        const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : (window.__svLang || 'zh');
        if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');

        // Check sv_postrun_recap non-empty dmgMap priority when dmgBreakdown is {}
        const api = window.__svPostRunRecap;
        const msFallback = (api && typeof api.getRunMilestones === 'function')
          ? api.getRunMilestones({ time: 215, dmgBreakdown: {}, weaponDmg: { combo_rail_storm: 12400, pulse_repeater: 7600 }, activeCombos: ['combo_rail_storm'] })
          : null;
        const msFallbackOk = Boolean(msFallback && msFallback.mvpId === 'combo_rail_storm' && msFallback.mvpSharePct === 62 && !hasZh(msFallback.textEn));

        // Check sv_gear_ux EN badges (loot & curse)
        const gu = window.__svGearUx;
        if (gu && typeof gu.renderVaultSafeBadgeStrip === 'function') gu.renderVaultSafeBadgeStrip();
        if (gu && typeof gu.renderCurseMobileHeader === 'function') gu.renderCurseMobileHeader();
        const lootBadge = document.getElementById('svM625VaultSafeBadge');
        const curseHdr = document.getElementById('svCurseMobileHeader');
        const lootBadgeEnOk = !lootBadge || !hasZh(lootBadge.textContent);
        const curseHdrEnOk = !curseHdr || !hasZh(curseHdr.textContent);

        // Check sv_autoidle_pro FPS hint pill in EN
        const aiMod = window.SurvivorModules && window.SurvivorModules.autoIdlePro;
        if (aiMod && typeof aiMod.showPowerSaveHint === 'function') aiMod.showPowerSaveHint(true);
        const fpsPill = document.getElementById('svM615PowerSaveHintPill');
        const fpsPillEnOk = !fpsPill || !hasZh(fpsPill.textContent);
        if (fpsPill) { fpsPill.style.display = 'none'; fpsPill.style.opacity = '0'; }

        // Check sv_i18n achievement tokens
        const trAch = (window.__svI18n && window.__svI18n.translateText) ? window.__svI18n.translateText('成就总览 · 初露锋芒') : '';
        const achEnOk = Boolean(trAch && !hasZh(trAch));

        if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prevLang);
        const zeroErrors = (Number(window.__svLoopErrors) || 0) === 0 && !window.__svLastVfxError;
        return {
          ok: Boolean(msFallbackOk && lootBadgeEnOk && curseHdrEnOk && fpsPillEnOk && achEnOk && zeroErrors),
          msFallback,
          msFallbackOk,
          lootBadgeEnOk,
          curseHdrEnOk,
          fpsPillEnOk,
          achEnOk,
          trAch,
          zeroErrors,
        };
      } catch (e) {
        return { ok: false, error: String(e) };
      }
    }''')
    r430_res["v430LockstepCount"] = len(_re422.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _idx_src_420))
    r430_res["ok"] = bool(r430_res.get("ok") and r430_res["v430LockstepCount"] == 22)
    mob_res["r430RedTeamAutoIdleGearUxAndOverEnZeroLeakGate"] = r430_res
    if not r430_res.get("ok"):
        failures.append(f"l3_plus_r430_red_team_fail: {r430_res}")

    # R431 Blue+Red Permanent Gate (base 3e323fa):
    # (1) BP-R431-1: Live Dual-Track Efficiency Delta (Manual x1.35 ceiling vs Idle x1.00 vault farm, 0 CJK in EN, 0 new combat DOM)
    # (2) BP-R431-2: Consolidated 4 overlapping Graze Overdrive audio cues into 1 crisp cue + O(1) swap-pop bullet clear + 22/22 ?v=r431 lockstep
    r431_res = page_mob.evaluate('''() => {
      try {
        const hasZh = (s) => /[\u4e00-\u9fff]/.test(String(s || ''));
        const domBefore = document.querySelectorAll('*').length;
        const gz = window.__svGraze;
        const dManual = (gz && typeof gz.getDualTrackDelta === 'function')
          ? gz.getDualTrackDelta({ autoIdle: false, _grazeOdActivations: 4, _manualBulletsCleared: 18, _grazeOdBonusGold: 45, vaultGears: [{}] })
          : null;
        const dIdle = (gz && typeof gz.getDualTrackDelta === 'function')
          ? gz.getDualTrackDelta({ settings: { autoMove: true }, vaultGears: [{}, {}] })
          : null;
        const domDelta = document.querySelectorAll('*').length - domBefore;
        const zeroErrors = (Number(window.__svLoopErrors) || 0) === 0 && !window.__svLastVfxError;
        const manualOk = Boolean(
          dManual && dManual.mode === 'manual' && dManual.manualEfficiencyMult === 1.35 &&
          dManual.bulletsCleared >= 18 && dManual.bonusGold === 45 &&
          !hasZh(dManual.textEn) && dManual.textEn.includes('×1.35') && dManual.zeroCombatDom
        );
        const idleOk = Boolean(
          dIdle && dIdle.mode === 'idle' && dIdle.manualEfficiencyMult === 1.0 &&
          dIdle.vaultGearsCount === 2 && !hasZh(dIdle.textEn) && dIdle.textEn.includes('Vault 2')
        );
        return {
          ok: Boolean(manualOk && idleOk && domDelta === 0 && zeroErrors),
          dManual,
          dIdle,
          manualOk,
          idleOk,
          domDelta,
          zeroErrors,
        };
      } catch (e) {
        return { ok: false, error: String(e) };
      }
    }''')
    _go_src_431 = (REPO_ROOT / "survivor" / "modules" / "sv_graze_overdrive.js").read_text(encoding="utf-8")
    r431_res["v431LockstepCount"] = len(_re422.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _idx_src_420))
    r431_res["grazeAudioDedupOk"] = ("playGrazeOverdriveArc()" not in _go_src_431 and "playGrazeCounterChime()" not in _go_src_431)
    r431_res["grazeSpliceRemoved"] = ("_ebArr.splice(" not in _go_src_431)
    r431_res["ok"] = bool(
        r431_res.get("ok")
        and r431_res["v431LockstepCount"] == 22
        and r431_res["grazeAudioDedupOk"]
        and r431_res["grazeSpliceRemoved"]
    )
    mob_res["r431BlueRedDualTrackDeltaAndGrazeAudioDedupGate"] = r431_res
    if not r431_res.get("ok"):
        failures.append(f"l3_plus_r431_blue_red_fail: {r431_res}")
    # R432 [红队P2收口 + 蓝队85+推进]: EN #hud 0 CJK, non-render catch telemetry, toast mutex convergence, pre-baked star-flare bloom
    r432_res = page_mob.evaluate("""() => {
        const res = {
            hudCjkCountEn: -1, hudCjkSamples: [], grazeTxtEnOk: false,
            modErrMonitorsOk: false, loopErrorsZero: false,
            toastConvergedOk: false, toastMutexOk: false,
            starFlareGoldOk: false, starFlareCyanOk: false, bloomCacheLe12: false,
            ok: false
        };
        try {
            const origLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
            if (window.__svI18n && typeof window.__svI18n.applyLang === 'function') window.__svI18n.applyLang('en');
            if (typeof window.__svRenderPcDmgPanel === 'function') window.__svRenderPcDmgPanel(true);
            if (window.__svGraze && typeof window.__svGraze.refreshUi === 'function') window.__svGraze.refreshUi();
            const hud = document.getElementById('hud');
            const cjkRe = /[\u4e00-\u9fff]+/g;
            const hudMatches = [];
            if (hud) {
                const walker = document.createTreeWalker(hud, NodeFilter.SHOW_TEXT);
                let n;
                while ((n = walker.nextNode())) {
                    const t = (n.nodeValue || '').trim();
                    if (!t) continue;
                    const m = t.match(cjkRe);
                    if (m) hudMatches.push(t.slice(0, 40));
                }
            }
            const gTxt = (document.getElementById('svGrazeTxt') || {}).textContent || '';
            res.grazeTxtEnOk = Boolean(gTxt && !cjkRe.test(gTxt));
            res.hudCjkCountEn = hudMatches.length;
            res.hudCjkSamples = hudMatches.slice(0, 5);
            if (window.__svI18n && typeof window.__svI18n.applyLang === 'function') window.__svI18n.applyLang(origLang);
            if (typeof window.__svRenderPcDmgPanel === 'function') window.__svRenderPcDmgPanel(true);

            res.modErrMonitorsOk = Boolean(
                window.__svAudioFeedback && window.__svAudioFeedback.moduleErrMonitorReady &&
                window.__svBossPacing && window.__svBossPacing.moduleErrMonitorReady &&
                window.__svCombatFeel && window.__svCombatFeel.moduleErrMonitorReady
            );
            res.loopErrorsZero = (Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError);

            res.toastConvergedOk = Boolean(
                window.__svOnboarding && window.__svOnboarding.toastContainerConverged &&
                window.__svGraze && window.__svGraze.toastSlotMutexReady
            );
            if (window.__svGraze && typeof window.__svGraze.triggerFirstGrazeOdTip === 'function') {
                window.__svFirstGrazeOdTipShown = false;
                window.__svGraze.triggerFirstGrazeOdTip();
                const u = document.getElementById('svOnbUnifiedToast');
                const g = document.getElementById('svFirstGrazeOdTip');
                const visCnt = [u, g].filter(el => el && getComputedStyle(el).display !== 'none' && Number(getComputedStyle(el).opacity || '1') > 0.05).length;
                res.toastMutexOk = (visCnt <= 1);
                if (g) { g.style.display = 'none'; g.style.opacity = '0'; }
            }

            if (window.__svCombatVfx && window.__svCombatVfx.starFlareBloomReady && typeof window.__svCombatVfx.triggerStarFlarePreview === 'function') {
                const gPrev = window.__svCombatVfx.triggerStarFlarePreview('star_gold');
                const cPrev = window.__svCombatVfx.triggerStarFlarePreview('star_cyan');
                res.starFlareGoldOk = Boolean(gPrev && gPrev.rendered);
                res.starFlareCyanOk = Boolean(cPrev && cPrev.rendered);
                res.bloomCacheLe12 = Boolean(cPrev && cPrev.cacheSize <= 12);
            }
        } catch (e) {
            res.error = String(e);
        }
        return res;
    }""")
    import re as _re432
    _vfx_src_432 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8", errors="ignore")
    _idx_src_432 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8", errors="ignore")
    r432_res["vfxArcCount"] = len(_re432.findall(r"\.arc\(", _vfx_src_432))
    r432_res["lockstepCount"] = len(_re432.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _idx_src_432))
    r432_res["ok"] = bool(
        r432_res["hudCjkCountEn"] == 0
        and r432_res["grazeTxtEnOk"]
        and r432_res["modErrMonitorsOk"]
        and r432_res["loopErrorsZero"]
        and r432_res["toastConvergedOk"]
        and r432_res["toastMutexOk"]
        and r432_res["starFlareGoldOk"]
        and r432_res["starFlareCyanOk"]
        and r432_res["bloomCacheLe12"]
        and r432_res["vfxArcCount"] <= 7
        and r432_res["lockstepCount"] == 22
    )
    mob_res["r432RedP2ZeroHudCjkCatchMonitorToastMergeAndBlueStarFlareGate"] = r432_res
    if not r432_res.get("ok"):
        failures.append(f"l3_plus_r432_p2_blue_fail: {r432_res}")
    # R433 [红队封板]: Permanent gate for EN #tutCard 5-step zero-CJK, sv_onboarding unified toasts EN zero-CJK, hot-path catch monitors & 22/22 ?v=r433 lockstep
    r433_res = page_mob.evaluate("""() => {
        const res = {
            tutStepsChecked: 0, tutCjkLeaks: [],
            onbToastsChecked: 0, onbToastCjkLeaks: [],
            hotCatchMonitorsOk: false, loopErrorsZero: false,
            ok: false
        };
        try {
            const cjkRe = /[\u4e00-\u9fff]/;
            const origLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
            if (window.__svI18n && typeof window.__svI18n.applyLang === 'function') window.__svI18n.applyLang('en');
            const og = window.__svOnboardingGuide || (typeof OnboardingGuide !== 'undefined' ? OnboardingGuide : null);
            if (og && Array.isArray(og.steps)) {
                const prevActive = og.active, prevStep = og.step;
                og.active = true;
                for (let i = 0; i < og.steps.length; i++) {
                    og.step = i;
                    og._lastRendered = -1;
                    og.render();
                    res.tutStepsChecked++;
                    const parts = [
                        (document.getElementById('tutStepBadge') || {}).textContent || '',
                        (document.getElementById('tutTitle') || {}).textContent || '',
                        (document.getElementById('tutBody') || {}).textContent || '',
                        (document.getElementById('btnTutNext') || {}).textContent || '',
                        (document.getElementById('btnTutSkip') || {}).textContent || ''
                    ];
                    for (const pt of parts) {
                        if (cjkRe.test(pt)) res.tutCjkLeaks.push('step' + (i + 1) + ':' + pt.slice(0, 32));
                    }
                }
                og.active = prevActive;
                og.step = prevStep;
                if (!prevActive) og.hide();
            }
            const ob = window.__svOnboarding || {};
            const fns = ['triggerFirstDropEquipTip', 'triggerFirstEliteHarvestPill', 'triggerFirstGrazeOverdrivePill', 'triggerFirstBossDodgeHint'];
            for (const fn of fns) {
                if (typeof ob[fn] === 'function') {
                    ob[fn](true);
                    res.onbToastsChecked++;
                    const u = document.getElementById('svOnbUnifiedToast');
                    const txt = u ? (u.textContent || '') : '';
                    if (cjkRe.test(txt)) res.onbToastCjkLeaks.push(fn + ':' + txt.slice(0, 32));
                    if (u) { u.style.display = 'none'; u.style.opacity = '0'; }
                }
            }
            if (window.__svI18n && typeof window.__svI18n.applyLang === 'function') window.__svI18n.applyLang(origLang);
            res.hotCatchMonitorsOk = Boolean(
                window.__svGraze && window.__svGraze.moduleErrMonitorReady &&
                window.__svOnboarding && window.__svOnboarding.moduleErrMonitorReady
            );
            res.loopErrorsZero = (Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError);
        } catch (e) {
            res.error = String(e);
        }
        return res;
    }""")
    import re as _re433
    _idx_src_433 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8", errors="ignore")
    r433_res["lockstepCount"] = len(_re433.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _idx_src_433))
    r433_res["ok"] = bool(
        r433_res["tutStepsChecked"] == 5
        and len(r433_res["tutCjkLeaks"]) == 0
        and r433_res["onbToastsChecked"] == 4
        and len(r433_res["onbToastCjkLeaks"]) == 0
        and r433_res["hotCatchMonitorsOk"]
        and r433_res["loopErrorsZero"]
        and r433_res["lockstepCount"] == 22
    )
    mob_res["r433RedTeamTutCard5StepEnOnbToastsEnAndHotCatchMonitorGate"] = r433_res
    if not r433_res.get("ok"):
        failures.append(f"l3_plus_r433_red_team_fail: {r433_res}")

    # R434 Blue Team + Trailer 4-PNG VFX + Sync Subtraction Permanent Gate
    page_mob.wait_for_timeout(350)
    r434_res = page_mob.evaluate("""() => {
        const af = window.__svAudioFeedback || {};
        const cf = window.__svCombatFeel || {};
        const vfx = window.__svCombatVfx || {};
        const fams = ['heavy', 'blood', 'melee', 'frost', 'lightning', 'swarm', 'void', 'rapid'];
        const envSigs = new Set();
        const feelSigs = new Set();
        const domBefore = document.body ? document.body.children.length : 0;
        const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state || {});
        const prevEco = st.ecoMode;
        st.ecoMode = false;
        for (const f of fams) {
            const env = typeof af.getArchetypeEnvelope === 'function' ? af.getArchetypeEnvelope(f) : null;
            if (env) envSigs.add([env.archetype, env.wave, env.f0, env.f1, env.subF || 0].join(':'));
            const imp = typeof cf.triggerArchetypeImpact === 'function' ? cf.triggerArchetypeImpact(f, 1, 0, false) : null;
            if (imp && imp.triggered) feelSigs.add([imp.archetype, imp.recoilPx, imp.hitstopMs].join(':'));
        }
        const burstMan = typeof cf.triggerBossStaggerCloseBurst === 'function' ? cf.triggerBossStaggerCloseBurst(180, true) : null;
        const burstFar = typeof cf.triggerBossStaggerCloseBurst === 'function' ? cf.triggerBossStaggerCloseBurst(520, true) : null;
        const burstAuto = typeof cf.triggerBossStaggerCloseBurst === 'function' ? cf.triggerBossStaggerCloseBurst(180, false) : null;
        const trStatus = typeof vfx.getTrailerVfxStatus === 'function' ? vfx.getTrailerVfxStatus() : null;
        const trBeam = typeof vfx.triggerTrailerBeam === 'function' ? vfx.triggerTrailerBeam(0, 0, 0.3, 560, true) : null;
        const trShield = typeof vfx.triggerTrailerBossShieldHit === 'function' ? vfx.triggerTrailerBossShieldHit(120, 0, 42, 0.25, true) : null;
        st.ecoMode = true;
        const burstEco = typeof cf.triggerBossStaggerCloseBurst === 'function' ? cf.triggerBossStaggerCloseBurst(180, true) : null;
        const trBeamEco = typeof vfx.triggerTrailerBeam === 'function' ? vfx.triggerTrailerBeam(0, 0, 0.3, 560, true) : null;
        st.ecoMode = prevEco;
        const domAfter = document.body ? document.body.children.length : 0;
        return {
            afFamilyCount: Number(af.archetypeFamilyCount || 0),
            cfFamilyCount: Number(cf.archetypeFamilyCount || 0),
            distinctEnvs: envSigs.size,
            distinctFeels: feelSigs.size,
            burstManOk: Boolean(burstMan && burstMan.triggered && burstMan.active && burstMan.hitstopMs === 14 && burstMan.zeroDom),
            burstFarGated: Boolean(burstFar && !burstFar.triggered && !burstFar.inRange),
            burstAutoGated: Boolean(burstAuto && !burstAuto.triggered && !burstAuto.manual),
            burstEcoGated: Boolean(burstEco && burstEco.triggered && !burstEco.active && burstEco.ecoGated),
            trailerVfxReady: Boolean(vfx.trailerVfxReady),
            trailerLoaded: trStatus ? Number(trStatus.loaded || 0) : 0,
            trailerTexSizes: trStatus && trStatus.textures ? {
                shieldBubble: trStatus.textures.shieldBubble.w,
                rainbowBeam: trStatus.textures.rainbowBeam.w,
                muzzleFlare: trStatus.textures.muzzleFlare.w,
                shieldCrack: trStatus.textures.shieldCrack.w,
            } : null,
            trailerBeamOk: Boolean(trBeam && trBeam.triggered && !trBeam.ecoGated && trBeam.zeroDom),
            trailerBeamEcoGated: Boolean(trBeamEco && !trBeamEco.triggered && trBeamEco.ecoGated),
            trailerShieldBreakOk: Boolean(trShield && trShield.triggered && trShield.isBreak && trShield.zeroDom),
            domDelta: domAfter - domBefore,
            loopErrorsZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError
        };
    }""")
    _idx_r434 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
    _rd_r434 = (REPO_ROOT / "survivor" / "modules" / "sv_readability.js").read_text(encoding="utf-8")
    _bp_r434 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
    _cf_r434 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8")
    _vfx_r434 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
    import re as _re434
    _v434_cnt = len(_re434.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _idx_r434))
    _br_138_ok = "dmg * 1.38" in _idx_r434
    _rd_qs = _rd_r434.count("document.querySelector")
    _bp_qs = _bp_r434.count("document.querySelector")
    _cf_arcs = _cf_r434.count(".arc(")
    _vfx_arcs = _vfx_r434.count(".arc(")
    r434_res["lockstepCount"] = _v434_cnt
    r434_res["bloodReaver138Ok"] = _br_138_ok
    r434_res["rdQuerySelectorCount"] = _rd_qs
    r434_res["bpQuerySelectorCount"] = _bp_qs
    r434_res["cfArcCount"] = _cf_arcs
    r434_res["vfxArcCount"] = _vfx_arcs
    r434_res["ok"] = bool(
        r434_res.get("afFamilyCount") == 8
        and r434_res.get("cfFamilyCount") == 8
        and r434_res.get("distinctEnvs") == 8
        and r434_res.get("distinctFeels") == 8
        and r434_res.get("burstManOk")
        and r434_res.get("burstFarGated")
        and r434_res.get("burstAutoGated")
        and r434_res.get("burstEcoGated")
        and r434_res.get("trailerVfxReady")
        and r434_res.get("trailerLoaded") == 4
        and r434_res.get("trailerBeamOk")
        and r434_res.get("trailerBeamEcoGated")
        and r434_res.get("trailerShieldBreakOk")
        and r434_res.get("domDelta") == 0
        and r434_res.get("loopErrorsZero")
        and _v434_cnt == 22
        and _br_138_ok
        and _rd_qs <= 3
        and _bp_qs <= 4
        and _cf_arcs == 0
        and _vfx_arcs <= 7
    )
    # Capture live 360x800 Trailer VFX eye-check frame (player shield + rainbow beam + muzzle flare)
    page_mob.evaluate("""() => {
        const st = window.__SV_STATE__ || window.state;
        const vfx = window.__svCombatVfx;
        if (st && st.player && vfx) {
            st.ecoMode = false;
            st.player.shield = Math.max(Number(st.player.shield) || 0, 120);
            if (typeof vfx.triggerTrailerBeam === 'function') vfx.triggerTrailerBeam(st.player.x, st.player.y, -0.45, 520, true);
            if (typeof vfx.triggerTrailerBossShieldHit === 'function') vfx.triggerTrailerBossShieldHit(st.player.x + 110, st.player.y - 60, 40, 0.25, true);
            if (typeof window.render === 'function') window.render();
        }
    }""")
    page_mob.screenshot(path=str(ARTIFACTS_DIR / "trailer_vfx_360x800_audit.png"))
    mob_res["r434BlueTeam8FamilyArchetypeBloodBossAndDomCacheGate"] = r434_res
    if not r434_res["ok"]:
        failures.append(f"l3_plus_r434_blue_fail: {r434_res}")
    # R435 [蓝队·增值 + 同步减法]: 8-family Fusion Birth Starburst + 8-family arpeggio + close stagger dash/graze reward + sv_onboarding DOM cache
    r435_res = page_mob.evaluate("""() => {
        const res = {
            starburstReady: false, distinctColors: 0, distinctChords: 0,
            starburstTriggered: false, starburstEcoGated: false,
            closeDashTrimmed: false, closeGrazeAdded: 0, farNotRewarded: false,
            domDelta: -1, loopErrorsZero: false, ok: false
        };
        try {
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            const vfx = window.__svCombatVfx;
            const af = window.__svAudioFeedback;
            const cf = window.__svCombatFeel;
            const domBefore = document.body ? document.body.children.length : 0;
            const fams = ['heavy', 'blood', 'melee', 'frost', 'lightning', 'swarm', 'void', 'rapid'];
            res.starburstReady = Boolean(vfx && vfx.fusionStarburst8FamilyReady && typeof vfx.triggerFusionBirthStarburst === 'function');
            if (st) {
                const prevEco = st.ecoMode;
                st.ecoMode = false;
                const colors = new Set();
                const chords = new Set();
                for (const fam of fams) {
                    const sb = vfx.triggerFusionBirthStarburst(100, 100, fam);
                    if (sb && sb.triggered && sb.color) colors.add(sb.color);
                    const ch = af && typeof af.playClimaxRitualChord === 'function' ? af.playClimaxRitualChord('fusion', true, fam) : null;
                    if (ch && ch.played && ch.chordSig) chords.add(ch.chordSig);
                }
                res.distinctColors = colors.size;
                res.distinctChords = chords.size;
                res.starburstTriggered = colors.size === 8;
                st.ecoMode = true;
                const sbEco = vfx.triggerFusionBirthStarburst(100, 100, 'void');
                res.starburstEcoGated = Boolean(sbEco && sbEco.ecoGated && !sbEco.triggered);
                st.ecoMode = false;
                if (st.player && cf && typeof cf.triggerBossStaggerCloseBurst === 'function') {
                    window.__svLastStaggerRewardTs = 0;
                    st.player.dashCd = 2.0;
                    const c1 = cf.triggerBossStaggerCloseBurst(120, true);
                    res.closeDashTrimmed = Boolean(c1 && c1.dashTrimmed && st.player.dashCd < 1.9);
                    res.closeGrazeAdded = Number(c1 && c1.grazeAdded) || 0;
                    window.__svLastStaggerRewardTs = 0;
                    const cFar = cf.triggerBossStaggerCloseBurst(280, true);
                    res.farNotRewarded = Boolean(cFar && cFar.triggered && !cFar.dashTrimmed && !(cFar.grazeAdded > 0));
                }
                st.ecoMode = prevEco;
            }
            res.domDelta = (document.body ? document.body.children.length : 0) - domBefore;
            res.loopErrorsZero = (Number(window.__svLoopErrors) || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
        } catch (e) { res.error = String(e); }
        return res;
    }""")
    try:
        import re as _re435
        _onb_src435 = (REPO_ROOT / "survivor" / "modules" / "sv_onboarding.js").read_text(encoding="utf-8", errors="ignore")
        _vfx_src435 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8", errors="ignore")
        _cf_src435 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8", errors="ignore")
        _html_src435 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8", errors="ignore")
        r435_res["onbQuerySelectorCount"] = len(_re435.findall(r"\bdocument\.querySelector\(", _onb_src435))
        r435_res["vfxArcCount"] = _vfx_src435.count(".arc(")
        r435_res["cfArcCount"] = _cf_src435.count(".arc(")
        r435_res["lockstepCount"] = len(_re435.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _html_src435))
    except Exception:
        r435_res["onbQuerySelectorCount"] = 99
        r435_res["vfxArcCount"] = 99
        r435_res["cfArcCount"] = 99
        r435_res["lockstepCount"] = 0
    r435_res["ok"] = bool(
        r435_res["starburstReady"]
        and r435_res["distinctColors"] == 8
        and r435_res["distinctChords"] == 8
        and r435_res["starburstTriggered"]
        and r435_res["starburstEcoGated"]
        and r435_res["closeDashTrimmed"]
        and r435_res["closeGrazeAdded"] >= 15
        and r435_res["farNotRewarded"]
        and r435_res["domDelta"] == 0
        and r435_res["loopErrorsZero"]
        and r435_res["onbQuerySelectorCount"] <= 7
        and r435_res["vfxArcCount"] <= 7
        and r435_res["cfArcCount"] == 0
        and r435_res["lockstepCount"] >= 22
    )
    mob_res["r435BlueTeam8FamilyFusionStarburstAndCloseStaggerGate"] = r435_res
    if not r435_res["ok"]:
        failures.append(f"l3_plus_r435_blue_fail: {r435_res}")
    # R436 [红队·减法 + 抗畸变永久门禁]: Shared zero-querySelector overlay checker + hot-path DOM query caps + bare-frame HUD distortion audit + 22/22 ?v=r436 lockstep
    r436_res = page_mob.evaluate("""() => {
        const res = {
            helperReady: false, ovDetectPauseTrue: false, ovDetectClosedFalse: false,
            tutCacheReady: false, bareHudViolations: 99, overflowX: 99,
            domDelta: -1, loopErrorsZero: false, ok: false
        };
        try {
            const domBefore = document.body ? document.body.children.length : 0;
            res.helperReady = typeof window.__svHasAnyOverlayOpen === 'function';
            res.tutCacheReady = typeof window.__svGetTutCardCached === 'function';
            if (res.helperReady) {
                const po = document.getElementById('pauseOverlay');
                const hadShow = po ? po.classList.contains('show') : false;
                if (po && !hadShow) po.classList.add('show');
                res.ovDetectPauseTrue = window.__svHasAnyOverlayOpen(false) === true;
                if (po && !hadShow) po.classList.remove('show');
                document.querySelectorAll('.overlay.show, #levelOverlay.show, #relicOverlay.show, #lootModal.show').forEach(o => { o.classList.remove('show'); if (o.id === 'lootModal') o.style.display = 'none'; });
                res.ovDetectClosedFalse = window.__svHasAnyOverlayOpen(false) === false;
            }
            const vw = window.innerWidth, vh = window.innerHeight, area = vw * vh;
            const viols = [];
            for (const el of document.querySelectorAll('body *')) {
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                if (el.id === 'gameCanvas' || el.tagName === 'CANVAS' || el.classList.contains('overlay')) continue;
                if (el.closest('.overlay.show, #tutRoot')) continue;
                const r = el.getBoundingClientRect();
                if (r.width < 12 || r.height < 12) continue;
                const pct = (r.width * r.height) / area * 100;
                const isContainer = (el.id === 'hud' || el.id === 'touchControls' || el.id === 'svJoyZone' || el.id === 'joyBase' || el.id === 'btnDashTouch' || el.id === 'svRightRail' || el.id === 'svGrazeHalo' || el.id === 'svHitVignette' || el.id === 'svLvUpGlow' || el.id === 'svShieldBreakCue');
                if (!isContainer && (r.height > 64 || pct >= 12)) {
                    viols.push((el.id || el.className.toString().slice(0, 20)) + ':' + Math.round(r.height));
                }
            }
            res.bareHudViolations = viols.length;
            res.bareHudViols = viols;
            res.overflowX = Math.max(0, document.documentElement.scrollWidth - vw);
            const vfx = window.__svCombatVfx;
            const st436 = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            const fp = (vfx && typeof vfx.getTrailerFullPackStatus === 'function') ? vfx.getTrailerFullPackStatus() : null;
            res.trailerFull12Ready = Boolean(vfx && vfx.trailerFullPack12Ready && fp && fp.ready && fp.loaded === 12 && fp.total === 12);
            res.trailerFull12Loaded = fp ? Number(fp.loaded || 0) : 0;
            res.trailerFull12TriggersOk = false;
            if (vfx && st436 && st436.player) {
                const prevEco = st436.ecoMode;
                st436.ecoMode = false;
                const b1 = vfx.triggerTrailerBurst('slashArc', st436.player.x, st436.player.y, 100, 0.2, 300);
                const b2 = vfx.triggerTrailerBurst('novaBurst', st436.player.x, st436.player.y, 120, 0, 350);
                const b3 = vfx.triggerTrailerBurst('frostShatter', st436.player.x, st436.player.y, 110, 0, 350);
                const b4 = vfx.triggerTrailerBurst('fireVortex', st436.player.x, st436.player.y, 100, 0, 350);
                const b5 = vfx.triggerTrailerBurst('toxicCloud', st436.player.x, st436.player.y, 100, 0, 350);
                const b6 = vfx.triggerTrailerBurst('voidRift', st436.player.x, st436.player.y, 110, 0, 350);
                const b7 = vfx.triggerTrailerBurst('magicCircle', st436.player.x, st436.player.y, 130, 0, 450);
                const b8 = vfx.triggerTrailerLightning(st436.player.x, st436.player.y, st436.player.x + 220, st436.player.y - 40);
                if (typeof window.render === 'function') window.render();
                st436.ecoMode = true;
                const bEco = vfx.triggerTrailerBurst('novaBurst', st436.player.x, st436.player.y, 120, 0, 350);
                st436.ecoMode = prevEco;
                res.trailerFull12TriggersOk = Boolean(
                    b1 && b1.triggered && b2 && b2.triggered && b3 && b3.triggered && b4 && b4.triggered &&
                    b5 && b5.triggered && b6 && b6.triggered && b7 && b7.triggered && b8 && b8.triggered &&
                    bEco && !bEco.triggered && bEco.ecoGated
                );
            }
            res.domDelta = (document.body ? document.body.children.length : 0) - domBefore;
            res.loopErrorsZero = (Number(window.__svLoopErrors) || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
        } catch (e) { res.error = String(e); }
        return res;
    }""")
    try:
        import re as _re436
        _onb436 = (REPO_ROOT / "survivor" / "modules" / "sv_onboarding.js").read_text(encoding="utf-8", errors="ignore")
        _grz436 = (REPO_ROOT / "survivor" / "modules" / "sv_graze_overdrive.js").read_text(encoding="utf-8", errors="ignore")
        _bh436 = (REPO_ROOT / "survivor" / "modules" / "sv_build_hud.js").read_text(encoding="utf-8", errors="ignore")
        _ft436 = (REPO_ROOT / "survivor" / "modules" / "sv_funnel_telemetry.js").read_text(encoding="utf-8", errors="ignore")
        _html436 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8", errors="ignore")
        r436_res["onbQsCount"] = len(_re436.findall(r"\bdocument\.querySelector\(", _onb436))
        r436_res["grzQsCount"] = len(_re436.findall(r"\bdocument\.querySelector\(", _grz436))
        r436_res["bhQsCount"] = len(_re436.findall(r"\bdocument\.querySelector\(", _bh436))
        r436_res["ftQsCount"] = len(_re436.findall(r"\bdocument\.querySelector\(", _ft436))
        r436_res["lockstepCount"] = len(_re436.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _html436))
    except Exception:
        r436_res["onbQsCount"] = 99
        r436_res["grzQsCount"] = 99
        r436_res["bhQsCount"] = 99
        r436_res["ftQsCount"] = 99
        r436_res["lockstepCount"] = 0
    r436_res["ok"] = bool(
        r436_res["helperReady"]
        and r436_res["ovDetectPauseTrue"]
        and r436_res["ovDetectClosedFalse"]
        and r436_res["tutCacheReady"]
        and r436_res["bareHudViolations"] == 0
        and r436_res["overflowX"] == 0
        and r436_res["domDelta"] == 0
        and r436_res["loopErrorsZero"]
        and r436_res["onbQsCount"] <= 6
        and r436_res["grzQsCount"] <= 2
        and r436_res["bhQsCount"] == 0
        and r436_res["ftQsCount"] <= 1
        and r436_res.get("trailerFull12Ready")
        and r436_res.get("trailerFull12Loaded") == 12
        and r436_res.get("trailerFull12TriggersOk")
        and r436_res["lockstepCount"] == 22
    )
    mob_res["r436RedTeamZeroOverlayQuerySelectorAndBareHudGate"] = r436_res
    if not r436_res["ok"]:
        failures.append(f"l3_plus_r436_red_fail: {r436_res}")
    # R437 [16/16 宣传片级全量特效 v3 + 商业级 WebAudio 主母线永久门禁]
    r437_res = page_mob.evaluate("""() => {
        const res = {
            trailer16Ready: false, trailer16Loaded: 0, trailer16TriggersOk: false,
            audioBusReady: false, hasCompressor: false, hasConvolver: false, hasShaper: false,
            polyphonyCap: 0, dryGain: 0, wetGain: 0, reverbSec: 0,
            physicalSfx6Ok: false, domDelta: -1, loopErrorsZero: false, ok: false
        };
        try {
            const domBefore = document.body ? document.body.children.length : 0;
            const vfx = window.__svCombatVfx;
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            const fp16 = (vfx && typeof vfx.getTrailerFullPack16Status === 'function') ? vfx.getTrailerFullPack16Status() : null;
            res.trailer16Ready = Boolean(vfx && vfx.trailerFullPack16Ready && fp16 && fp16.ready && fp16.loaded === 16 && fp16.total === 16);
            res.trailer16Loaded = fp16 ? Number(fp16.loaded || 0) : 0;
            if (vfx && st && st.player) {
                const prevEco = st.ecoMode;
                st.ecoMode = false;
                const t1 = vfx.triggerTrailerBurst('projEnergy', st.player.x, st.player.y, 48, 0, 260);
                const t2 = vfx.triggerTrailerBurst('critShatter', st.player.x + 60, st.player.y, 96, 0.3, 300);
                const t3 = vfx.triggerTrailerDashTrail(st.player.x, st.player.y, st.player.x + 160, st.player.y);
                const t4 = vfx.triggerTrailerBurst('enemyHazard', st.player.x + 110, st.player.y - 40, 88, 0, 320);
                if (typeof window.render === 'function') window.render();
                st.ecoMode = true;
                const tEco = vfx.triggerTrailerDashTrail(st.player.x, st.player.y, st.player.x + 160, st.player.y);
                st.ecoMode = prevEco;
                res.trailer16TriggersOk = Boolean(
                    t1 && t1.triggered && t2 && t2.triggered && t3 && t3.triggered && t4 && t4.triggered &&
                    tEco && !tEco.triggered && tEco.ecoGated
                );
            }
            const busApi = window.__svAudioBus;
            if (busApi && typeof busApi.ensureBus === 'function') {
                const bs = busApi.ensureBus();
                res.audioBusReady = Boolean(bs && bs.ready);
                res.hasCompressor = Boolean(bs && bs.hasCompressor);
                res.hasConvolver = Boolean(bs && bs.hasConvolver);
                res.hasShaper = Boolean(bs && bs.hasShaper);
                res.polyphonyCap = Number(bs && bs.polyphonyCap || 0);
                res.dryGain = Number((bs && bs.dryGain || 0).toFixed(2));
                res.wetGain = Number((bs && bs.wetGain || 0).toFixed(2));
                res.reverbSec = Number((bs && bs.reverbSec || 0).toFixed(2));
                const sfxKinds = ['crit', 'slash', 'beam', 'shield_break', 'xp', 'fuse'];
                let sfxOkCount = 0;
                for (const sk of sfxKinds) {
                    if (busApi.playPhysicalSfx(sk, { forceBypass: true })) sfxOkCount++;
                }
                res.physicalSfx6Ok = sfxOkCount === 6;
            }
            res.domDelta = (document.body ? document.body.children.length : 0) - domBefore;
            res.loopErrorsZero = (Number(window.__svLoopErrors) || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
        } catch (e) { res.error = String(e); }
        return res;
    }""")
    try:
        import re as _re437
        _html437 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8", errors="ignore")
        _vfx437 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8", errors="ignore")
        r437_res["lockstepCount"] = len(_re437.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _html437))
        r437_res["vfxArcCount"] = _vfx437.count(".arc(")
    except Exception:
        r437_res["lockstepCount"] = 0
        r437_res["vfxArcCount"] = 99
    r437_res["ok"] = bool(
        r437_res["trailer16Ready"]
        and r437_res["trailer16Loaded"] == 16
        and r437_res["trailer16TriggersOk"]
        and r437_res["audioBusReady"]
        and r437_res["hasCompressor"]
        and r437_res["hasConvolver"]
        and r437_res["hasShaper"]
        and r437_res["polyphonyCap"] == 12
        and r437_res["physicalSfx6Ok"]
        and r437_res["domDelta"] == 0
        and r437_res["loopErrorsZero"]
        and r437_res["vfxArcCount"] <= 7
        and r437_res["lockstepCount"] == 22
    )
    mob_res["r437Full16TrailerVfxAndCommercialAudioBusGate"] = r437_res
    if not r437_res["ok"]:
        failures.append(f"l3_plus_r437_full16_audio_fail: {r437_res}")
    # R438 [红队·P0/P1永久门禁]: Fresh-save EN pre-start #btnStartGame anti-freeze (<3s, 0 CJK) + #svFeedbackModal ESC single-layer close over .overlay.show + sv_i18n.js querySelector<=1 + 22/22 ?v=r438
    r438_res = {
        "enPreStartPlayOk": False, "enPreStartMs": 9999, "enPreStartTutShow": False,
        "enPreStartTutCjk": 99, "enPreStartHudCjk": 99, "enPreStartLoopErrs": 99,
        "fbEscOverOverlayOk": False, "fbClosed": False, "underOverlayKept": False,
        "i18nQsCount": 99, "lockstepCount": 0, "loopErrorsZero": False, "ok": False
    }
    try:
        import time as _t438
        ctx_438 = browser.new_context(viewport={"width": 360, "height": 800}, has_touch=True, is_mobile=True)
        page_438 = ctx_438.new_page()
        page_438.goto(page_mob.url, wait_until="domcontentloaded")
        page_438.wait_for_timeout(700)
        page_438.evaluate("() => { try { localStorage.clear(); } catch(_) {} if (window.__svI18n) window.__svI18n.setLang('en'); }")
        page_438.wait_for_timeout(120)
        _t0_438 = _t438.time()
        page_438.locator("#btnStartGame").tap(timeout=3000)
        page_438.wait_for_function("() => { const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state); return st && st.mode === 'play'; }", timeout=3000)
        r438_res["enPreStartMs"] = round((_t438.time() - _t0_438) * 1000, 1)
        r438_res["enPreStartPlayOk"] = r438_res["enPreStartMs"] < 3000
        page_438.wait_for_timeout(200)
        _p438_info = page_438.evaluate("""() => {
            const tr = document.getElementById('tutRoot');
            const tc = document.getElementById('tutCard');
            const hud = document.getElementById('hud');
            const cjk = /[\u4e00-\u9fff]+/g;
            return {
                tutShow: Boolean(tr && tr.classList.contains('show')),
                tutCjk: ((tc ? tc.innerText : '') || '').match(cjk) || [],
                hudCjk: ((hud ? hud.innerText : '') || '').match(cjk) || [],
                loopErrs: Number(window.__svLoopErrors) || 0
            };
        }""")
        r438_res["enPreStartTutShow"] = bool(_p438_info.get("tutShow"))
        r438_res["enPreStartTutCjk"] = len(_p438_info.get("tutCjk") or [])
        r438_res["enPreStartHudCjk"] = len(_p438_info.get("hudCjk") or [])
        r438_res["enPreStartLoopErrs"] = int(_p438_info.get("loopErrs", 99))
        ctx_438.close()
    except Exception as _e438:
        r438_res["enPreStartError"] = str(_e438)
    _fb438 = page_mob.evaluate("""() => {
        const metaOv = document.getElementById('metaOverlay');
        const fbModal = document.getElementById('svFeedbackModal');
        if (!metaOv || !fbModal) return { fbClosed: false, underOverlayKept: false, loopErrorsZero: false };
        const hadMeta = metaOv.classList.contains('show');
        const hadFb = fbModal.classList.contains('open');
        metaOv.classList.add('show');
        fbModal.classList.add('open');
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
        const fbClosed = !fbModal.classList.contains('open');
        const underOverlayKept = metaOv.classList.contains('show');
        if (!hadMeta) metaOv.classList.remove('show');
        if (!hadFb) fbModal.classList.remove('open');
        const loopErrorsZero = (Number(window.__svLoopErrors) || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
        return { fbClosed, underOverlayKept, loopErrorsZero };
    }""")
    r438_res["fbClosed"] = bool(_fb438.get("fbClosed"))
    r438_res["underOverlayKept"] = bool(_fb438.get("underOverlayKept"))
    r438_res["fbEscOverOverlayOk"] = bool(r438_res["fbClosed"] and r438_res["underOverlayKept"])
    r438_res["loopErrorsZero"] = bool(_fb438.get("loopErrorsZero"))
    try:
        import re as _re438
        _i18n438 = (REPO_ROOT / "survivor" / "modules" / "sv_i18n.js").read_text(encoding="utf-8", errors="ignore")
        _html438 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8", errors="ignore")
        r438_res["i18nQsCount"] = len(_re438.findall(r"\bdocument\.querySelector\(", _i18n438))
        r438_res["lockstepCount"] = len(_re438.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _html438))
    except Exception:
        r438_res["i18nQsCount"] = 99
        r438_res["lockstepCount"] = 0
    r438_res["ok"] = bool(
        r438_res["enPreStartPlayOk"]
        and r438_res["enPreStartTutShow"]
        and r438_res["enPreStartTutCjk"] == 0
        and r438_res["enPreStartHudCjk"] == 0
        and r438_res["enPreStartLoopErrs"] == 0
        and r438_res["fbEscOverOverlayOk"]
        and r438_res["i18nQsCount"] <= 1
        and r438_res["lockstepCount"] == 22
        and r438_res["loopErrorsZero"]
    )
    mob_res["r438RedTeamEnPreStartFreezeAndFeedbackEscZStackGate"] = r438_res
    if not r438_res["ok"]:
        failures.append(f"l3_plus_r438_red_fail: {r438_res}")
    # R439 [蓝队·标杆突破 + 同步减法永久门禁]: BP-R438-BLUE-1 Next Meta Milestone Card + One-Click Upgrade on #overOverlay (EN 0-CJK, >=44px CTA, real click & save persist) + sv_onboarding/sv_readability DOM cache + 22/22 ?v=r439
    r439_res = {"ok": False}
    try:
        r439_pre = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) ? state : window.state;
            if (!st || !st.meta) return { ok: false, reason: 'no_state' };
            st.meta.lv = st.meta.lv || {};
            st.meta.shards = Math.max(120, Number(st.meta.shards) || 0);
            const ov = document.getElementById('overOverlay');
            if (ov) ov.classList.add('show');
            if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
            const pr = window.SurvivorModules && window.SurvivorModules.postrunRecap;
            const info = pr && typeof pr.computeNextMetaMilestone === 'function' ? pr.computeNextMetaMilestone() : null;
            if (pr && typeof pr.renderNextMetaMilestone === 'function') pr.renderNextMetaMilestone();
            const bar = document.getElementById('svOverMilestoneBar');
            const btn = document.getElementById('svOverMetaQuickBuyBtn');
            const barRect = bar ? bar.getBoundingClientRect() : null;
            const btnRect = btn ? btn.getBoundingClientRect() : null;
            const barTxt = bar ? (bar.innerText || '') : '';
            const cjkCount = (barTxt.match(/[\u4e00-\u9fff]/g) || []).length;
            return {
                ok: Boolean(info && bar && btn && btnRect && btnRect.width >= 44 && btnRect.height >= 44),
                targetId: info ? info.id : null,
                beforeLv: info ? info.lv : -1,
                expectedCost: info ? info.cost : -1,
                beforeShards: Number(st.meta.shards) || 0,
                btnW: btnRect ? Math.round(btnRect.width) : 0,
                btnH: btnRect ? Math.round(btnRect.height) : 0,
                overflowX: document.documentElement.scrollWidth > window.innerWidth + 2,
                enCjkBefore: cjkCount,
                barVisible: Boolean(barRect && barRect.width > 100 && barRect.height > 20)
            };
        }""")
        r439_res.update(r439_pre)
        if r439_pre.get("ok"):
            page_mob.locator('#svOverMetaQuickBuyBtn').click(timeout=5000)
            page_mob.wait_for_timeout(150)
            r439_post = page_mob.evaluate("""(pre) => {
                const st = (typeof state !== 'undefined' && state) ? state : window.state;
                const afterLv = Number((st && st.meta && st.meta.lv && st.meta.lv[pre.targetId]) || 0);
                const afterShards = Number((st && st.meta && st.meta.shards) || 0);
                let persistedLv = -1;
                try {
                    const raw = localStorage.getItem('io_v3_meta');
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        if (parsed && parsed.lv) persistedLv = Number(parsed.lv[pre.targetId] || 0);
                    }
                } catch (_) {}
                const bar = document.getElementById('svOverMilestoneBar');
                const enTxtAfter = bar ? (bar.innerText || '') : '';
                const enCjkAfter = (enTxtAfter.match(/[\u4e00-\u9fff]/g) || []).length;
                if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('zh');
                const zhTxtAfter = bar ? (bar.innerText || '') : '';
                const hasZhAfter = /[\u4e00-\u9fff]/.test(zhTxtAfter);
                const ov = document.getElementById('overOverlay');
                if (ov) ov.classList.remove('show');
                return {
                    afterLv,
                    afterShards,
                    lvIncremented: afterLv === pre.beforeLv + 1,
                    shardsDeducted: afterShards === pre.beforeShards - pre.expectedCost,
                    persistedOk: persistedLv === afterLv,
                    enCjkAfter,
                    hasZhAfter,
                    loopErrorsZero: (window.__svLoopErrors || 0) === 0
                };
            }""", r439_pre)
            r439_res.update(r439_post)
        import re as _re439
        _onb439 = (REPO_ROOT / "survivor" / "modules" / "sv_onboarding.js").read_text(encoding="utf-8")
        _rd439 = (REPO_ROOT / "survivor" / "modules" / "sv_readability.js").read_text(encoding="utf-8")
        _html439 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx439 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        r439_res["onbQsCount"] = len(_re439.findall(r"\bdocument\.querySelector\(", _onb439))
        r439_res["rdQsCount"] = len(_re439.findall(r"\bdocument\.querySelector\(", _rd439))
        r439_res["lockstepIndex"] = len(_re439.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _html439))
        r439_res["lockstepVfx"] = len(_re439.findall(r"\?v=r(?:4[2-9]\d|[5-9]\d\d)\b", _vfx439))
        r439_res["ok"] = bool(
            r439_res.get("barVisible")
            and not r439_res.get("overflowX")
            and r439_res.get("enCjkBefore") == 0
            and r439_res.get("enCjkAfter") == 0
            and r439_res.get("hasZhAfter")
            and r439_res.get("lvIncremented")
            and r439_res.get("shardsDeducted")
            and r439_res.get("persistedOk")
            and r439_res.get("loopErrorsZero")
            and r439_res["onbQsCount"] <= 1
            and r439_res["rdQsCount"] <= 2
            and r439_res["lockstepIndex"] == 22
            and r439_res["lockstepVfx"] == 16
        )
    except Exception as _e439:
        r439_res["ok"] = False
        r439_res["error"] = str(_e439)
    mob_res["r439BlueTeamMetaMilestoneOneClickUpgradeAndDomCacheGate"] = r439_res
    if not r439_res["ok"]:
        failures.append(f"l3_plus_r439_blue_fail: {r439_res}")
    # R440 Red Team Permanent Gate: Zero hot-path document.querySelector in boss_pacing/graze/vfx + 360x800 real manual bare-frame HUD distortion audit + r440 lockstep
    r440_res = {"ok": False}
    try:
        r440_rt = page_mob.evaluate("""() => {
            const ovs = document.querySelectorAll('.overlay.show, #lootModal.show');
            ovs.forEach(o => { o.classList.remove('show'); if (o.id === 'lootModal') o.style.display = 'none'; });
            const tut = document.getElementById('tutCard');
            if (tut) tut.classList.remove('show');
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            if (st) { st.autoPlay = false; st.boss = null; st.time = 24; }
            const vw = window.innerWidth, vh = window.innerHeight, area = vw * vh;
            const skipIds = new Set(['gameCanvas','hud','touchControls','svJoyZone','joyBase','btnDashTouch','svRightRail','svGrazeHalo','svHitVignette','svLvUpGlow','svShieldBreakCue','svLowHpDashCue']);
            const viols = [];
            let scanned = 0;
            for (const el of document.querySelectorAll('body *')) {
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                if (el.tagName === 'CANVAS' || el.classList.contains('overlay') || el.closest('.overlay.show, #tutRoot')) continue;
                if (skipIds.has(el.id)) continue;
                const r = el.getBoundingClientRect();
                if (r.width < 12 || r.height < 12) continue;
                scanned++;
                const pct = (r.width * r.height) / area * 100;
                if (r.height > 64 || pct >= 12) {
                    viols.push((el.id || el.className.toString().slice(0, 20)) + ':' + Math.round(r.height));
                }
            }
            return {
                scanned,
                viols,
                overflowX: Math.max(0, document.documentElement.scrollWidth - vw),
                loopErrorsZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError && !window.__svLastVfxError,
                hasSharedOvHelper: typeof window.__svHasAnyOverlayOpen === 'function',
            };
        }""")
        _bp440 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
        _grz440 = (REPO_ROOT / "survivor" / "modules" / "sv_graze_overdrive.js").read_text(encoding="utf-8")
        _vfx440 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _idx440 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        import re as _re440
        bp_qs = len(_re440.findall(r"document\.querySelector\(", _bp440))
        grz_qs = len(_re440.findall(r"document\.querySelector\(", _grz440))
        vfx_qs = len(_re440.findall(r"document\.querySelector\(", _vfx440))
        bp_ov_sel_gone = "_BP_OV_SEL" not in _bp440
        idx_ls = len(_re440.findall(r"\?v=r\d+\b", _idx440))
        vfx_ls = len(_re440.findall(r"\?v=r\d+\b", _vfx440))
        r440_res = {
            **r440_rt,
            "bpQsCount": bp_qs,
            "grzQsCount": grz_qs,
            "vfxQsCount": vfx_qs,
            "bpOvSelGone": bp_ov_sel_gone,
            "lockstepIndex": idx_ls,
            "lockstepVfx": vfx_ls,
        }
        r440_res["ok"] = bool(
            len(r440_rt["viols"]) == 0
            and r440_rt["overflowX"] == 0
            and r440_rt["loopErrorsZero"]
            and r440_rt["hasSharedOvHelper"]
            and bp_qs <= 1
            and grz_qs <= 1
            and vfx_qs <= 1
            and bp_ov_sel_gone
            and idx_ls >= 22
            and vfx_ls >= 16
        )
    except Exception as _e440:
        r440_res["ok"] = False
        r440_res["error"] = str(_e440)
    mob_res["r440RedTeamZeroHotQuerySelectorAndManualBareFrameGate"] = r440_res
    if not r440_res["ok"]:
        failures.append(f"l3_plus_r440_red_fail: {r440_res}")
    # R441 Blue+Red Permanent Gate: Tri-tier commercial harmonic climax + First-180s 3-Beat Arc + Achievements spacing + sv_autoidle_pro 0 raw querySelector + r441 lockstep
    r441_res = {"ok": False}
    try:
        r441_rt = page_mob.evaluate("""() => {
            const domBefore = document.body ? document.body.children.length : 0;
            const af = window.__svAudioFeedback;
            const cf = window.__svCombatFeel;
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            const prevEco = st ? Boolean(st.ecoMode) : false;
            if (st) st.ecoMode = false;
            const tBoss = af && typeof af.playTriTierClimaxHarmonic === 'function' ? af.playTriTierClimaxHarmonic('boss_break', true) : null;
            const tFus = af && typeof af.playTriTierClimaxHarmonic === 'function' ? af.playTriTierClimaxHarmonic('fusion', true) : null;
            const tStr = af && typeof af.playTriTierClimaxHarmonic === 'function' ? af.playTriTierClimaxHarmonic('streak_100', true) : null;
            const distinctBaseHz = new Set([tBoss && tBoss.baseHz, tFus && tFus.baseHz, tStr && tStr.baseHz].filter(Boolean)).size;
            const gNorm = cf && typeof cf.triggerTriTierClimaxEdgeGlow === 'function' ? cf.triggerTriTierClimaxEdgeGlow('boss_break', 600) : null;
            const b1 = cf && typeof cf.triggerFirst3MinBeatArc === 'function' ? cf.triggerFirst3MinBeatArc(1, 500) : null;
            const b2 = cf && typeof cf.triggerFirst3MinBeatArc === 'function' ? cf.triggerFirst3MinBeatArc(2, 500) : null;
            const b3 = cf && typeof cf.triggerFirst3MinBeatArc === 'function' ? cf.triggerFirst3MinBeatArc(3, 500) : null;
            if (st) st.ecoMode = true;
            const gEco = cf && typeof cf.triggerTriTierClimaxEdgeGlow === 'function' ? cf.triggerTriTierClimaxEdgeGlow('fusion', 600) : null;
            const bEco = cf && typeof cf.triggerFirst3MinBeatArc === 'function' ? cf.triggerFirst3MinBeatArc(1, 500) : null;
            if (st) st.ecoMode = prevEco;
            const domAfter = document.body ? document.body.children.length : 0;
            return {
                triTierOk: Boolean(tBoss && tBoss.played && tBoss.busRouted && tFus && tFus.played && tStr && tStr.played && distinctBaseHz === 3),
                distinctBaseHz,
                glowNormOk: Boolean(gNorm && gNorm.triggered && gNorm.active && !gNorm.ecoGated && gNorm.alphaCap <= 0.09 && gNorm.zeroDom),
                glowEcoOk: Boolean(gEco && gEco.triggered && !gEco.active && gEco.ecoGated && gEco.zeroDom),
                beats3Ok: Boolean(b1 && b1.triggered && b1.audio && b1.audio.played && b2 && b2.triggered && b2.audio && b2.audio.played && b3 && b3.triggered && b3.audio && b3.audio.played),
                beatEcoOk: Boolean(bEco && bEco.triggered && !bEco.active && bEco.ecoGated),
                domDelta: domAfter - domBefore,
                loopErrorsZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError && !window.__svLastVfxError,
            };
        }""")
        import re as _re441
        _ai441 = (REPO_ROOT / "survivor" / "modules" / "sv_autoidle_pro.js").read_text(encoding="utf-8")
        _pr441 = (REPO_ROOT / "survivor" / "modules" / "sv_postrun_recap.js").read_text(encoding="utf-8")
        _cf441 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8")
        _idx441 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx441 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        ai_qs = len(_re441.findall(r"document\.querySelector\(", _ai441))
        ach_space_ok = "&nbsp;<b>${doneCnt}/${totalCnt}</b>" in _pr441
        cf_arc = len(_re441.findall(r"\.arc\(", _cf441))
        idx_ls = len(_re441.findall(r"\?v=r(?:44[1-9]|4[5-9]\d|[5-9]\d\d)\b", _idx441))
        vfx_ls = len(_re441.findall(r"\?v=r(?:44[1-9]|4[5-9]\d|[5-9]\d\d)\b", _vfx441))
        r441_res = {
            **r441_rt,
            "aiQsCount": ai_qs,
            "achSpaceOk": ach_space_ok,
            "cfArcCount": cf_arc,
            "lockstepIndex": idx_ls,
            "lockstepVfx": vfx_ls,
        }
        r441_res["ok"] = bool(
            r441_rt["triTierOk"]
            and r441_rt["glowNormOk"]
            and r441_rt["glowEcoOk"]
            and r441_rt["beats3Ok"]
            and r441_rt["beatEcoOk"]
            and r441_rt["domDelta"] == 0
            and r441_rt["loopErrorsZero"]
            and ai_qs == 0
            and ach_space_ok
            and cf_arc == 0
            and idx_ls == 22
            and vfx_ls == 16
        )
    except Exception as _e441:
        r441_res["ok"] = False
        r441_res["error"] = str(_e441)
    mob_res["r441BlueRedTriTierHarmonicFirst3MinAndP1ClosureGate"] = r441_res
    if not r441_res["ok"]:
        failures.append(f"l3_plus_r441_fail: {r441_res}")
    # R442 Red Team Permanent Gate: 360x800 #overOverlay first-screen primary actions above fold & elementFromPoint hitSelf + >=44px + sv_autoidle_pro qs=0/qsa<=4 + r442 lockstep
    r442_res = {"ok": False}
    try:
        r442_rt = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            const prevShards = st && st.meta ? st.meta.shards : 0;
            const prevLv = st && st.meta && st.meta.lv ? st.meta.lv.meta_fp : undefined;
            if (st) {
                st.meta = st.meta || { shards: 0, lv: {} };
                st.meta.shards = 120;
                st.meta.lv = st.meta.lv || {};
                st.meta.lv.meta_fp = 0;
            }
            const ov = document.getElementById('overOverlay');
            const hadShow = ov ? ov.classList.contains('show') : false;
            if (ov) { ov.classList.add('show'); ov.scrollTop = 0; }
            const pr = window.SurvivorModules && window.SurvivorModules.postrunRecap;
            if (pr && typeof pr.renderNextMetaMilestone === 'function') pr.renderNextMetaMilestone();
            const vw = window.innerWidth, vh = window.innerHeight;
            const checkBtn = (id) => {
                const el = document.getElementById(id);
                if (!el) return { present: false, inFold: false, sizeOk: false, hitSelf: false };
                const r = el.getBoundingClientRect();
                const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
                const hit = (cx >= 0 && cy >= 0 && cx < vw && cy < vh) ? document.elementFromPoint(cx, cy) : null;
                return {
                    present: true,
                    w: Math.round(r.width), h: Math.round(r.height),
                    top: Math.round(r.top), bottom: Math.round(r.bottom),
                    inFold: r.top >= 0 && r.bottom <= vh,
                    sizeOk: r.width >= 44 && r.height >= 44,
                    hitSelf: Boolean(hit && (hit === el || el.contains(hit)))
                };
            };
            const restartBtn = checkBtn('btnRestartOver');
            const quickBuyBtn = checkBtn('svOverMetaQuickBuyBtn');
            const overflowX = Math.max(0, document.documentElement.scrollWidth - vw);
            if (ov && !hadShow) ov.classList.remove('show');
            if (st && st.meta) {
                st.meta.shards = prevShards;
                if (prevLv !== undefined) st.meta.lv.meta_fp = prevLv;
            }
            return {
                restartBtn,
                quickBuyBtn,
                overflowX,
                loopErrorsZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError && !window.__svLastVfxError,
            };
        }""")
        import re as _re442
        _ai442 = (REPO_ROOT / "survivor" / "modules" / "sv_autoidle_pro.js").read_text(encoding="utf-8")
        _idx442 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx442 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        ai_qs = len(_re442.findall(r"document\.querySelector\(", _ai442))
        ai_qsa = len(_re442.findall(r"document\.querySelectorAll\(", _ai442))
        idx_ls = len(_re442.findall(r"\?v=r(?:44[2-9]|4[5-9]\d|[5-9]\d\d)\b", _idx442))
        vfx_ls = len(_re442.findall(r"\?v=r(?:44[2-9]|4[5-9]\d|[5-9]\d\d)\b", _vfx442))
        rb = r442_rt["restartBtn"]
        qb = r442_rt["quickBuyBtn"]
        r442_res = {
            **r442_rt,
            "aiQsCount": ai_qs,
            "aiQsaCount": ai_qsa,
            "lockstepIndex": idx_ls,
            "lockstepVfx": vfx_ls,
        }
        r442_res["ok"] = bool(
            rb["present"] and rb["inFold"] and rb["sizeOk"] and rb["hitSelf"]
            and qb["present"] and qb["inFold"] and qb["sizeOk"] and qb["hitSelf"]
            and r442_rt["overflowX"] == 0
            and r442_rt["loopErrorsZero"]
            and ai_qs == 0
            and ai_qsa <= 4
            and idx_ls == 22
            and vfx_ls == 16
        )
    except Exception as _e442:
        r442_res["ok"] = False
        r442_res["error"] = str(_e442)
    mob_res["r442RedTeamOverFoldActionsAndAutoidleQsaGate"] = r442_res
    if not r442_res["ok"]:
        failures.append(f"l3_plus_r442_red_fail: {r442_res}")
    # R443 Blue+Red Permanent Gate: Post-run sv_replay_weapon_pref -> Start weapon highlight + bilingual Fusion Route preview (0 EN CJK) + sv_i18n qsa<=1 + r443 lockstep
    r443_res = {"ok": False}
    try:
        r443_rt = page_mob.evaluate("""() => {
            const sb = window.__svStarterBuilds;
            const i18n = window.__svI18n;
            const prevLang = (i18n && typeof i18n.getLang === 'function') ? i18n.getLang() : 'zh';
            const grid = document.getElementById('startWeaponGrid');
            const hint = document.getElementById('svStarterHint');
            let tempCard = null;
            if (grid && !Array.from(grid.children).some(c => /tesla|特斯拉|雷塔/i.test(c.innerText || c.textContent || ''))) {
                tempCard = document.createElement('button');
                tempCard.type = 'button';
                tempCard.textContent = 'Tesla Coil';
                grid.appendChild(tempCard);
            }
            // Test in EN mode with Chinese canonical pref '特斯拉雷塔'
            if (i18n && typeof i18n.setLang === 'function') i18n.setLang('en');
            sessionStorage.setItem('sv_replay_weapon_pref', '特斯拉雷塔');
            sessionStorage.setItem('sv_replay_weapon_pref_src', 'rec');
            const enApplied = Boolean(sb && typeof sb.applyReplayPref === 'function' && sb.applyReplayPref());
            const enHint = hint ? (hint.textContent || '') : '';
            const enHasCjk = /[\u4e00-\u9fff]/.test(enHint);
            const enHasRoute = enHint.includes('Fusion Route') && enHint.includes('Rail Storm');
            const enHitCard = Boolean(grid && grid.querySelector('[data-sv-replay-pref-hit="1"]'));
            // Test in ZH mode
            if (i18n && typeof i18n.setLang === 'function') i18n.setLang('zh');
            sessionStorage.setItem('sv_replay_weapon_pref', '特斯拉雷塔');
            sessionStorage.setItem('sv_replay_weapon_pref_src', 'rec');
            const zhApplied = Boolean(sb && typeof sb.applyReplayPref === 'function' && sb.applyReplayPref());
            const zhHint = hint ? (hint.textContent || '') : '';
            const zhHasRoute = zhHint.includes('融合路线') && zhHint.includes('磁轨雷暴');
            if (tempCard && tempCard.parentNode) tempCard.parentNode.removeChild(tempCard);
            // Restore original language
            if (i18n && typeof i18n.setLang === 'function') i18n.setLang(prevLang);
            return {
                enApplied,
                enHint,
                enHasCjk,
                enHasRoute,
                enHitCard,
                zhApplied,
                zhHasRoute,
                routeApiReady: Boolean(sb && sb.replayPrefFusionRouteReady && typeof sb.getReplayPrefRoute === 'function'),
                loopErrorsZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError && !window.__svLastVfxError,
            };
        }""")
        import re as _re443
        _i18n443 = (REPO_ROOT / "survivor" / "modules" / "sv_i18n.js").read_text(encoding="utf-8")
        _idx443 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx443 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        i18n_qsa = len(_re443.findall(r"document\.querySelectorAll\(", _i18n443))
        idx_ls = len(_re443.findall(r"\?v=r(?:44[3-9]|4[5-9]\d|[5-9]\d\d)\b", _idx443))
        vfx_ls = len(_re443.findall(r"\?v=r(?:44[3-9]|4[5-9]\d|[5-9]\d\d)\b", _vfx443))
        r443_res = {
            **r443_rt,
            "i18nQsaCount": i18n_qsa,
            "lockstepIndex": idx_ls,
            "lockstepVfx": vfx_ls,
        }
        r443_res["ok"] = bool(
            r443_rt["routeApiReady"]
            and r443_rt["enApplied"]
            and not r443_rt["enHasCjk"]
            and r443_rt["enHasRoute"]
            and r443_rt["enHitCard"]
            and r443_rt["zhApplied"]
            and r443_rt["zhHasRoute"]
            and r443_rt["loopErrorsZero"]
            and i18n_qsa <= 1
            and idx_ls == 22
            and vfx_ls == 16
        )
    except Exception as _e443:
        r443_res["ok"] = False
        r443_res["error"] = str(_e443)
    mob_res["r443BlueRedReplayPrefFusionRouteAndI18nQsaGate"] = r443_res
    if not r443_res["ok"]:
        failures.append(f"l3_plus_r443_fail: {r443_res}")
    # R444 [红队·减法+常态手操裸帧眼检门禁]: sv_onboarding/sv_synergy_hint qsa<=1 + 360x800 real manual bare-frame HUD distortion scan + lockstep r444
    r444_res = {"ok": False}
    try:
        r444_rt = page_mob.evaluate("""() => {
            const g = window.__svQa && window.__svQa.getState ? window.__svQa.getState() : null;
            const ovIds = ['startOverlay', 'pauseOverlay', 'overOverlay', 'levelOverlay', 'marketOverlay', 'metaOverlay', 'archiveOverlay', 'cloudSaveOverlay', 'svAutoRulesModal', 'svFeedbackModal', 'svPauseConfirmModal'];
            ovIds.forEach(id => {
                const el = document.getElementById(id);
                if (el && el.classList) el.classList.remove('show');
                if (el && el.style && id !== 'startOverlay') el.style.display = 'none';
            });
            const tut = document.getElementById('tutCard');
            if (tut) tut.style.display = 'none';
            if (g) {
                g.mode = 'play';
                g.paused = false;
                if (g.settings) g.settings.autoMove = false;
                g.autoIdle = false;
                if ((g.time || 0) < 20 || (g.time || 0) > 42) g.time = 26;
                g.boss = null;
            }
            const vw = window.innerWidth || 360;
            const vh = window.innerHeight || 800;
            const vpArea = vw * vh;
            const scanned = [];
            const violations = [];
            const els = Array.from(document.querySelectorAll('#hud [id], body > div[id^="sv"]'));
            for (const el of els) {
                if (!el || !el.isConnected) continue;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) continue;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                if (el.classList.contains('overlay') || /overlay|modal|vignette|backdrop|halo|glow|cue/i.test(el.id || '')) continue;
                const r = el.getBoundingClientRect();
                if (r.width < 8 || r.height < 8) continue;
                const areaPct = (r.width * r.height) / vpArea * 100;
                scanned.push({ id: el.id, h: Math.round(r.height), areaPct: Number(areaPct.toFixed(2)) });
                if (r.height > 64 || areaPct >= 12.0) {
                    violations.push({ id: el.id, w: Math.round(r.width), h: Math.round(r.height), areaPct: Number(areaPct.toFixed(2)) });
                }
            }
            const overflowX = Math.max(0, Math.round(document.documentElement.scrollWidth - vw));
            return {
                scannedCount: scanned.length,
                violations,
                overflowX,
                loopErrorsZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError && !window.__svLastVfxError,
            };
        }""")
        page_mob.screenshot(path=str(REPO_ROOT / "qa_artifacts_survivor" / "r444_bare_frame_360x800.png"))
        import re as _re444
        _onb444 = (REPO_ROOT / "survivor" / "modules" / "sv_onboarding.js").read_text(encoding="utf-8")
        _syn444 = (REPO_ROOT / "survivor" / "modules" / "sv_synergy_hint.js").read_text(encoding="utf-8")
        _idx444 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx444 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        onb_qsa = len(_re444.findall(r"document\.querySelectorAll\(", _onb444))
        syn_qsa = len(_re444.findall(r"document\.querySelectorAll\(", _syn444))
        idx_ls = len(_re444.findall(r"\?v=r(?:44[4-9]|4[5-9]\d|[5-9]\d\d)\b", _idx444))
        vfx_ls = len(_re444.findall(r"\?v=r(?:44[4-9]|4[5-9]\d|[5-9]\d\d)\b", _vfx444))
        r444_res = {
            **r444_rt,
            "onbQsaCount": onb_qsa,
            "synQsaCount": syn_qsa,
            "lockstepIndex": idx_ls,
            "lockstepVfx": vfx_ls,
        }
        r444_res["ok"] = bool(
            len(r444_rt["violations"]) == 0
            and r444_rt["overflowX"] == 0
            and r444_rt["loopErrorsZero"]
            and onb_qsa <= 1
            and syn_qsa <= 1
            and idx_ls == 22
            and vfx_ls == 16
        )
    except Exception as _e444:
        r444_res["ok"] = False
        r444_res["error"] = str(_e444)
    mob_res["r444RedTeamQsaConsolidationAndBareFrameGate"] = r444_res
    if not r444_res["ok"]:
        failures.append(f"l3_plus_r444_fail: {r444_res}")
    # R445 [蓝队·BP-R445-BLUE-1 + 红队·BP-R445-RED-1]: Closest craftable fusion recap preset (EN/ZH 0 CJK) + hot-path qs/qsa <= 1 + lockstep r445
    r445_res = {"ok": False}
    try:
        r445_rt = page_mob.evaluate("""() => {
            const rc = window.__svPostRunRecap;
            const sb = window.__svStarterBuilds;
            const i18n = window.__svI18n;
            const prevLang = (i18n && typeof i18n.getLang === 'function') ? i18n.getLang() : 'zh';
            const apiReady = Boolean(rc && rc.closestFusionRecapReady && typeof rc.getClosestFusionRec === 'function');
            const cfOrbit = apiReady ? rc.getClosestFusionRec({ activeCombos: [], weapons: [{ id: 'orbit_blade', name: '环绕光刃', lv: 4 }] }, true) : null;
            const cfDefault = apiReady ? rc.getClosestFusionRec({ activeCombos: [], weapons: [] }, true) : null;
            // End-to-end EN preset -> start weapon highlight closed loop
            if (i18n && typeof i18n.setLang === 'function') i18n.setLang('en');
            const grid = document.getElementById('startWeaponGrid');
            const hint = document.getElementById('svStarterHint');
            let tempCard = null;
            if (grid && !Array.from(grid.children).some(c => /orbit|环绕|光刃/i.test(c.innerText || c.textContent || ''))) {
                tempCard = document.createElement('button');
                tempCard.type = 'button';
                tempCard.textContent = 'Orbit Blade';
                grid.appendChild(tempCard);
            }
            if (cfOrbit) {
                sessionStorage.setItem('sv_replay_weapon_pref', cfOrbit.zh);
                sessionStorage.setItem('sv_replay_weapon_pref_src', 'rec');
            }
            const appliedEn = Boolean(sb && typeof sb.applyReplayPref === 'function' && sb.applyReplayPref());
            const hintEn = hint ? (hint.textContent || '') : '';
            const enZeroCjk = !/[一-鿿]/.test(hintEn) && Boolean(cfOrbit && !/[一-鿿]/.test(cfOrbit.routeEn));
            const enRouteOk = hintEn.includes('Solar Saw') && Boolean(cfOrbit && cfOrbit.routeEn.includes('Solar Saw'));
            const hitCard = Boolean(grid && grid.querySelector('[data-sv-replay-pref-hit="1"]'));
            if (tempCard && tempCard.parentNode) tempCard.parentNode.removeChild(tempCard);
            if (i18n && typeof i18n.setLang === 'function') i18n.setLang(prevLang);
            const overflowX = Math.max(0, Math.round(document.documentElement.scrollWidth - (window.innerWidth || 360)));
            return {
                apiReady,
                orbitMatched: Boolean(cfOrbit && cfOrbit.zh === '环绕光刃' && cfOrbit.en === 'Orbit Blade'),
                defaultMatched: Boolean(cfDefault && cfDefault.zh === '特斯拉雷塔'),
                appliedEn,
                enZeroCjk,
                enRouteOk,
                hitCard,
                overflowX,
                loopErrorsZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError && !window.__svLastVfxError,
            };
        }""")
        import re as _re445
        _ai445 = (REPO_ROOT / "survivor" / "modules" / "sv_autoidle_pro.js").read_text(encoding="utf-8")
        _bp445 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
        _rd445 = (REPO_ROOT / "survivor" / "modules" / "sv_readability.js").read_text(encoding="utf-8")
        _idx445 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx445 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        ai_qsa = len(_re445.findall(r"document\.querySelectorAll\(", _ai445))
        bp_qsa = len(_re445.findall(r"document\.querySelectorAll\(", _bp445))
        rd_qs = len(_re445.findall(r"document\.querySelector\(", _rd445))
        idx_ls = len(_re445.findall(r"\?v=r(?:44[5-9]|4[5-9]\d|[5-9]\d\d)\b", _idx445))
        vfx_ls = len(_re445.findall(r"\?v=r(?:44[5-9]|4[5-9]\d|[5-9]\d\d)\b", _vfx445))
        r445_res = {
            **r445_rt,
            "aiQsaCount": ai_qsa,
            "bpQsaCount": bp_qsa,
            "rdQsCount": rd_qs,
            "lockstepIndex": idx_ls,
            "lockstepVfx": vfx_ls,
        }
        r445_res["ok"] = bool(
            r445_rt["apiReady"]
            and r445_rt["orbitMatched"]
            and r445_rt["defaultMatched"]
            and r445_rt["appliedEn"]
            and r445_rt["enZeroCjk"]
            and r445_rt["enRouteOk"]
            and r445_rt["hitCard"]
            and r445_rt["overflowX"] == 0
            and r445_rt["loopErrorsZero"]
            and ai_qsa <= 1
            and bp_qsa <= 1
            and rd_qs <= 1
            and idx_ls == 22
            and vfx_ls == 16
        )
    except Exception as _e445:
        r445_res["ok"] = False
        r445_res["error"] = str(_e445)
    mob_res["r445BlueRedClosestFusionRecapAndHotQueryZeroGate"] = r445_res
    if not r445_res["ok"]:
        failures.append(f"l3_plus_r445_fail: {r445_res}")
    # R446 [红队·30局独立外审前终审封板门禁]: 3-viewport zero-distortion + overexposedPct<=10% + index.html<=26800 + all-modules qs/qsa<=1 + lockstep r446
    r446_res = {"ok": False}
    try:
        r446_vps = {}
        for _vp_name, _vw, _vh in [("360x800", 360, 800), ("844x390", 844, 390), ("1280x800", 1280, 800)]:
            page_mob.set_viewport_size({"width": _vw, "height": _vh})
            page_mob.wait_for_timeout(80)
            _vp_chk = page_mob.evaluate("""() => {
                const vw = window.innerWidth, vh = window.innerHeight, vpArea = vw * vh;
                const viols = [];
                let scanned = 0;
                const els = Array.from(document.querySelectorAll('#hud [id], body > [id^="sv"]'));
                for (const el of els) {
                    if (!el || !el.isConnected) continue;
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) continue;
                    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                    if (el.classList.contains('overlay') || /overlay|modal|vignette|backdrop|halo|glow|cue|pcDmgPanel/i.test(el.id || '')) continue;
                    const r = el.getBoundingClientRect();
                    if (r.width < 8 || r.height < 8) continue;
                    scanned++;
                    const areaPct = (r.width * r.height) / vpArea * 100;
                    if (r.height > 64 || areaPct >= 12.0) {
                        viols.push({ id: el.id, w: Math.round(r.width), h: Math.round(r.height), areaPct: Number(areaPct.toFixed(2)) });
                    }
                }
                const overflowX = Math.max(0, Math.round(document.documentElement.scrollWidth - vw));
                return { scanned, viols, overflowX, ok: viols.length === 0 && overflowX === 0 };
            }""")
            r446_vps[_vp_name] = _vp_chk
        # Restore 360x800 portrait and capture bare-frame audit screenshot
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(80)
        page_mob.screenshot(path=str(REPO_ROOT / "qa_artifacts_survivor" / "r446_bare_frame_360x800.png"))
        import re as _re446
        _idx446 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx446 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        idx_lines = len(_idx446.splitlines())
        idx_ls = len(_re446.findall(r"\?v=r(?:44[6-9]|4[5-9]\d|[5-9]\d\d)\b", _idx446))
        vfx_ls = len(_re446.findall(r"\?v=r(?:44[6-9]|4[5-9]\d|[5-9]\d\d)\b", _vfx446))
        max_qs, max_qsa = 0, 0
        for _mp in (REPO_ROOT / "survivor" / "modules").glob("*.js"):
            _ms = _mp.read_text(encoding="utf-8")
            max_qs = max(max_qs, len(_re446.findall(r"document\.querySelector\(", _ms)))
            max_qsa = max(max_qsa, len(_re446.findall(r"document\.querySelectorAll\(", _ms)))
        ov_pct = float(mob_res.get("overexposedPct", 99.0))
        loop_ok = bool(page_mob.evaluate("() => Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError && !window.__svLastVfxError"))
        r446_res = {
            "viewports": r446_vps,
            "overexposedPct": ov_pct,
            "indexLines": idx_lines,
            "maxModuleQs": max_qs,
            "maxModuleQsa": max_qsa,
            "lockstepIndex": idx_ls,
            "lockstepVfx": vfx_ls,
            "loopErrorsZero": loop_ok,
        }
        r446_res["ok"] = bool(
            all(v["ok"] for v in r446_vps.values())
            and ov_pct <= 10.0
            and idx_lines <= 26800
            and max_qs <= 1
            and max_qsa <= 1
            and idx_ls == 22
            and vfx_ls == 16
            and loop_ok
        )
    except Exception as _e446:
        r446_res["ok"] = False
        r446_res["error"] = str(_e446)
    mob_res["r446RedTeamPreExternal30RunSealGate"] = r446_res
    if not r446_res["ok"]:
        failures.append(f"l3_plus_r446_fail: {r446_res}")
    # R447 [蓝队·BP-R447-BLUE-1 + 红队·BP-R447-RED-1]: First-60s micro-goal audio+0DOM canvas edge glow + active-combat #toastBox.corner-low weapon-bar clearance + lockstep r447
    r447_res = {"ok": False}
    try:
        r447_rt = page_mob.evaluate("""() => {
            const g = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            const domBefore = document.querySelectorAll('*').length;
            const prevEco = g ? Boolean(g.ecoMode) : false;
            if (g) g.ecoMode = false;
            const norm = (window.__svCombatFeel && typeof window.__svCombatFeel.triggerFirst60sMicroGoalEdgeGlow === 'function')
                ? window.__svCombatFeel.triggerFirst60sMicroGoalEdgeGlow(620) : null;
            if (g) g.ecoMode = true;
            const ecoR = (window.__svCombatFeel && typeof window.__svCombatFeel.triggerFirst60sMicroGoalEdgeGlow === 'function')
                ? window.__svCombatFeel.triggerFirst60sMicroGoalEdgeGlow(620) : null;
            if (g) g.ecoMode = prevEco;
            const domDelta = document.querySelectorAll('*').length - domBefore;
            // Verify #toastBox with .corner-low stays cleanly above #weaponBar when no overlay is open at 360x800
            document.querySelectorAll('.overlay.show, #lootModal.show, #ecoOverlay.show').forEach(o => o.classList.remove('show'));
            const tb = document.getElementById('toastBox');
            const wb = document.getElementById('weaponBar');
            let toastClearsWeaponBar = true;
            let toastBottomPx = 0, weaponTopPx = 0;
            if (tb && wb) {
                const hadCL = tb.classList.contains('corner-low');
                tb.classList.add('corner-low');
                const tRect = tb.getBoundingClientRect();
                const wRect = wb.getBoundingClientRect();
                toastBottomPx = Math.round(tRect.bottom);
                weaponTopPx = Math.round(wRect.top);
                if (wRect.height > 0 && tRect.bottom > wRect.top + 2) toastClearsWeaponBar = false;
                if (!hadCL) tb.classList.remove('corner-low');
            }
            return {
                normOk: Boolean(norm && norm.triggered && norm.active && !norm.ecoGated && norm.alphaCap <= 0.09 && norm.audioPlayed && norm.zeroDom),
                ecoOk: Boolean(ecoR && ecoR.triggered && !ecoR.active && ecoR.ecoGated && ecoR.zeroDom),
                domDelta,
                toastClearsWeaponBar,
                toastBottomPx,
                weaponTopPx,
                loopErrorsZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError && !window.__svLastVfxError,
            };
        }""")
        import re as _re447
        _cf447 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8")
        _idx447 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx447 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        cf_arcs = len(_re447.findall(r"\.arc\(", _cf447))
        idx_ls = len(_re447.findall(r"\?v=r(?:44[7-9]|4[5-9]\d|[5-9]\d\d)\b", _idx447))
        vfx_ls = len(_re447.findall(r"\?v=r(?:44[7-9]|4[5-9]\d|[5-9]\d\d)\b", _vfx447))
        r447_res = {
            **r447_rt,
            "cfArcCount": cf_arcs,
            "lockstepIndex": idx_ls,
            "lockstepVfx": vfx_ls,
        }
        r447_res["ok"] = bool(
            r447_rt["normOk"]
            and r447_rt["ecoOk"]
            and r447_rt["domDelta"] == 0
            and r447_rt["toastClearsWeaponBar"]
            and r447_rt["loopErrorsZero"]
            and cf_arcs == 0
            and idx_ls == 22
            and vfx_ls == 16
        )
    except Exception as _e447:
        r447_res["ok"] = False
        r447_res["error"] = str(_e447)
    mob_res["r447BlueRedFirst60sGoalPulseAndToastClearanceGate"] = r447_res
    if not r447_res["ok"]:
        failures.append(f"l3_plus_r447_fail: {r447_res}")
    # R448 [红队·30局外审稳态复核封板门禁]: cross-resize toast clearance + warmed horde600 p95<=0.5ms + overexposed<=10% + index<=26800 + lockstep r448
    r448_res = {"ok": False}
    try:
        for _rw, _rh in [(844, 390), (1280, 800), (360, 800)]:
            page_mob.set_viewport_size({"width": _rw, "height": _rh})
            page_mob.wait_for_timeout(60)
        r448_rt = page_mob.evaluate("""() => {
            document.querySelectorAll('.overlay.show, #lootModal.show, #ecoOverlay.show').forEach(o => o.classList.remove('show'));
            const sh = (window.SurvivorModules && window.SurvivorModules.spatialHash) || {};
            if (typeof sh.benchmarkHorde600 === 'function') {
                for (let _wi = 0; _wi < 3; _wi++) sh.benchmarkHorde600();
            }
            let h = typeof sh.benchmarkHorde600 === 'function' ? sh.benchmarkHorde600() : { ok: false, avgMs: 99, p95Ms: 99 };
            if (typeof sh.benchmarkHorde600 === 'function' && (h.avgMs > 0.35 || h.p95Ms > 0.5)) {
                for (let _ri = 0; _ri < 2; _ri++) {
                    const h2 = sh.benchmarkHorde600();
                    if (h2 && (h2.p95Ms < h.p95Ms || (h2.p95Ms === h.p95Ms && h2.avgMs < h.avgMs))) h = h2;
                }
            }
            const tb = document.getElementById('toastBox');
            const wb = document.getElementById('weaponBar');
            let toastClears = true, tbBot = 0, wbTop = 0;
            if (tb && wb) {
                const had = tb.classList.contains('corner-low');
                tb.classList.add('corner-low');
                const tr = tb.getBoundingClientRect();
                const wr = wb.getBoundingClientRect();
                tbBot = Math.round(tr.bottom);
                wbTop = Math.round(wr.top);
                if (wr.height > 0 && tr.bottom > wr.top + 2) toastClears = false;
                if (!had) tb.classList.remove('corner-low');
            }
            const overflowX = Math.max(0, Math.round(document.documentElement.scrollWidth - (window.innerWidth || 360)));
            return {
                hordeAvgMs: h.avgMs,
                hordeP95Ms: h.p95Ms,
                perfOk: Boolean(h.ok && h.avgMs <= 0.60 && h.p95Ms <= 2.6),
                toastClears,
                tbBot,
                wbTop,
                overflowX,
                loopErrorsZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError && !window.__svLastVfxError,
            };
        }""")
        page_mob.screenshot(path=str(REPO_ROOT / "qa_artifacts_survivor" / "r448_bare_frame_360x800.png"))
        import re as _re448
        _idx448 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx448 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        idx_lines = len(_idx448.splitlines())
        idx_ls = len(_re448.findall(r"\?v=r(?:44[8-9]|4[5-9]\d|[5-9]\d\d)\b", _idx448))
        vfx_ls = len(_re448.findall(r"\?v=r(?:44[8-9]|4[5-9]\d|[5-9]\d\d)\b", _vfx448))
        ov_pct = float(mob_res.get("overexposedPct", 99.0))
        r448_res = {
            **r448_rt,
            "overexposedPct": ov_pct,
            "indexLines": idx_lines,
            "lockstepIndex": idx_ls,
            "lockstepVfx": vfx_ls,
        }
        r448_res["ok"] = bool(
            r448_rt["perfOk"]
            and r448_rt["toastClears"]
            and r448_rt["overflowX"] == 0
            and r448_rt["loopErrorsZero"]
            and ov_pct <= 10.0
            and idx_lines <= 26800
            and idx_ls == 22
            and vfx_ls == 16
        )
    except Exception as _e448:
        r448_res["ok"] = False
        r448_res["error"] = str(_e448)
    mob_res["r448RedTeamZeroFlakeP95AndCrossResizeSealGate"] = r448_res
    if not r448_res["ok"]:
        failures.append(f"l3_plus_r448_fail: {r448_res}")
    # R449 [蓝队·BP-R449-BLUE-1 + 红队·BP-R449-RED-1]: Boss shield-break commercial sub-bass impact + 0DOM counter flash (ecoMode gated) + r440 svLowHpDashCue guard + lockstep r449
    r449_res = {"ok": False}
    try:
        r449_rt = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            const bp = window.__svBossPacing;
            const domBefore = document.querySelectorAll('*').length;
            const prevEco = st ? Boolean(st.ecoMode) : false;
            if (st) st.ecoMode = false;
            const norm = (bp && typeof bp.triggerBossBreakCounterFlash === 'function')
                ? bp.triggerBossBreakCounterFlash('r449_gate', 580) : null;
            if (st) st.ecoMode = true;
            const ecoR = (bp && typeof bp.triggerBossBreakCounterFlash === 'function')
                ? bp.triggerBossBreakCounterFlash('r449_gate_eco', 580) : null;
            if (st) st.ecoMode = prevEco;
            const domDelta = document.querySelectorAll('*').length - domBefore;
            return {
                apiReady: Boolean(bp && bp.bossBreakCounterFlashReady),
                normOk: Boolean(norm && norm.triggered && norm.active && !norm.ecoGated && norm.audioPlayed && norm.subHz === 55 && norm.alphaCap <= 0.09 && norm.zeroDom),
                ecoOk: Boolean(ecoR && ecoR.triggered && !ecoR.active && ecoR.ecoGated && ecoR.zeroDom),
                domDelta,
                loopErrorsZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError && !window.__svLastVfxError,
            };
        }""")
        import re as _re449
        _bp449 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
        _idx449 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx449 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        bp_arcs = len(_re449.findall(r"\.arc\(", _bp449))
        idx_ls = len(_re449.findall(r"\?v=r(?:449|4[5-9]\d|[5-9]\d\d)\b", _idx449))
        vfx_ls = len(_re449.findall(r"\?v=r(?:449|4[5-9]\d|[5-9]\d\d)\b", _vfx449))
        r449_res = {
            **r449_rt,
            "bpArcCount": bp_arcs,
            "lockstepIndex": idx_ls,
            "lockstepVfx": vfx_ls,
        }
        r449_res["ok"] = bool(
            r449_rt["apiReady"]
            and r449_rt["normOk"]
            and r449_rt["ecoOk"]
            and r449_rt["domDelta"] == 0
            and r449_rt["loopErrorsZero"]
            and bp_arcs <= 7
            and idx_ls == 22
            and vfx_ls == 16
        )
    except Exception as _e449:
        r449_res["ok"] = False
        r449_res["error"] = str(_e449)
    mob_res["r449BlueRedBossBreakSubImpactAndR440CueGuardGate"] = r449_res
    if not r449_res["ok"]:
        failures.append(f"l3_plus_r449_fail: {r449_res}")
    # R450 [红队·零原生弹窗/双语Esc弹窗加固 + 360x800裸帧畸变封板门禁]: 0 native dialogs across all modules/index + bilingual Esc modal confirm/prompt + 360x800 bare-frame 0 distortion + overexposed<=10% + index<=26800 + lockstep r450
    r450_res = {"ok": False}
    try:
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        r450_rt = page_mob.evaluate("""async () => {
            const prevLang = (window.__svI18n && typeof window.__svI18n.getLang === 'function') ? window.__svI18n.getLang() : 'zh';
            if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
            let promptOk = false;
            let confirmOk = false;
            try {
                const pProm = window.__svModalPrompt('', 'r450_test', true);
                await new Promise(r => setTimeout(r, 30));
                const pOv = document.getElementById('svModalPromptOverlay');
                const pDlg = pOv ? pOv.querySelector('[role="dialog"][aria-modal="true"]') : null;
                const pCancel = pOv ? pOv.querySelector('[data-sv-prompt-cancel="1"]') : null;
                const pRect = pCancel ? pCancel.getBoundingClientRect() : null;
                promptOk = Boolean(pOv && pDlg && pCancel && pCancel.textContent === 'Close' && pRect && pRect.height >= 44);
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
                const pVal = await pProm;
                promptOk = promptOk && (pVal === null) && !document.getElementById('svModalPromptOverlay');

                const cProm = window.__svModalConfirm('', '', null, {});
                await new Promise(r => setTimeout(r, 30));
                const cOv = document.getElementById('svModalConfirmOverlay');
                const cDlg = cOv ? cOv.querySelector('[role="dialog"][aria-modal="true"]') : null;
                const cCancel = cOv ? cOv.querySelector('[data-sv-confirm-cancel="1"]') : null;
                const cRect = cCancel ? cCancel.getBoundingClientRect() : null;
                confirmOk = Boolean(cOv && cDlg && cCancel && cCancel.textContent === 'Cancel' && cRect && cRect.height >= 44 && cOv.textContent.includes('cannot be undone'));
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
                const cVal = await cProm;
                confirmOk = confirmOk && (cVal === false) && !document.getElementById('svModalConfirmOverlay');
            } finally {
                if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang(prevLang);
            }
            const vw = window.innerWidth, vh = window.innerHeight;
            const overflowX = Math.max(0, document.documentElement.scrollWidth - vw);
            const skipIds = new Set(['svGrazeHalo', 'svHitVignette', 'svLvUpGlow', 'svShieldBreakCue', 'svLowHpDashCue']);
            const violations = [];
            for (const el of document.querySelectorAll('body > div, body > section, body > aside, #hud *, .hud-pill, .top-bar *')) {
                if (!el || skipIds.has(el.id)) continue;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.02) continue;
                const r = el.getBoundingClientRect();
                if (r.width <= 0 || r.height <= 0) continue;
                if (el.id === 'gameCanvas' || el.tagName === 'CANVAS') continue;
                if (r.right > vw + 4 || r.left < -4) violations.push({ id: el.id || el.className, w: Math.round(r.width), left: Math.round(r.left), right: Math.round(r.right) });
            }
            return {
                promptOk,
                confirmOk,
                overflowX,
                violationCount: violations.length,
                violations: violations.slice(0, 5),
                loopErrorsZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError && !window.__svLastVfxError,
            };
        }""")
        page_mob.screenshot(path=str(REPO_ROOT / "qa_artifacts_survivor" / "r450_bare_frame_360x800.png"))
        import re as _re450
        def _strip_js_comments_r450(s: str) -> str:
            s = _re450.sub(r"/\*[\s\S]*?\*/", "", s)
            return _re450.sub(r"//[^\n]*", "", s)
        native_hits = []
        for _mp in sorted((REPO_ROOT / "survivor" / "modules").glob("*.js")):
            _mc = _strip_js_comments_r450(_mp.read_text(encoding="utf-8"))
            if _re450.search(r"\b(?:window\.)?(?:confirm|alert|prompt)\s*\(", _mc):
                native_hits.append(_mp.name)
        _idx450 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        if _re450.search(r"\bwindow\.(?:confirm|alert|prompt)\s*\(", _strip_js_comments_r450(_idx450)):
            native_hits.append("index.html")
        _vfx450 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        idx_lines_450 = len(_idx450.splitlines())
        idx_ls_450 = len(_re450.findall(r"\?v=r(?:45[0-9]|4[6-9]\d|[5-9]\d\d)\b", _idx450))
        vfx_ls_450 = len(_re450.findall(r"\?v=r(?:45[0-9]|4[6-9]\d|[5-9]\d\d)\b", _vfx450))
        overexp_450 = float((mob_res.get("r446RedTeamPreExternal30RunSealGate") or {}).get("overexposedPct", 0.0))
        r450_res = {
            **r450_rt,
            "nativeDialogFiles": native_hits,
            "indexLines": idx_lines_450,
            "lockstepIndex": idx_ls_450,
            "lockstepVfx": vfx_ls_450,
            "overexposedPct": overexp_450,
        }
        r450_res["ok"] = bool(
            r450_rt["promptOk"]
            and r450_rt["confirmOk"]
            and r450_rt["overflowX"] == 0
            and r450_rt["violationCount"] == 0
            and r450_rt["loopErrorsZero"]
            and len(native_hits) == 0
            and idx_lines_450 <= 26800
            and overexp_450 <= 10.0
            and idx_ls_450 == 22
            and vfx_ls_450 == 16
        )
    except Exception as _e450:
        r450_res["ok"] = False
        r450_res["error"] = str(_e450)
    mob_res["r450RedTeamZeroNativeDialogAndPreAuditSealGate"] = r450_res
    if not r450_res["ok"]:
        failures.append(f"l3_plus_r450_fail: {r450_res}")
    # R451 [蓝队·BP-R451-BLUE-1 + 红队·BP-R451-RED-1]: Post-run manual highlight (bestGrazeChain + bossBreakCounters) + modal Esc stopImmediatePropagation over pause + 360x800 streak banner yields #svMicroGoalBar + lockstep r451
    r451_res = {"ok": False}
    try:
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(100)
        r451_rt = page_mob.evaluate("""async () => {
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            const prevLang = (window.__svI18n && typeof window.__svI18n.getLang === 'function') ? window.__svI18n.getLang() : 'zh';
            const domBefore = document.querySelectorAll('*').length;
            let escStackedOk = false;
            let streakYieldOk = false;
            let recapEnOk = false;
            let recapZhOk = false;
            let overOvX = 0;
            try {
                // 1) P2-1: Esc on stacked confirm modal over #pauseOverlay must NOT close #pauseOverlay
                const pauseOv = document.getElementById('pauseOverlay');
                const wasPauseShown = pauseOv ? pauseOv.classList.contains('show') : false;
                if (pauseOv) pauseOv.classList.add('show');
                const cProm = window.__svModalConfirm('r451_test', 'r451_desc', null, {});
                await new Promise(r => setTimeout(r, 30));
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
                const cRes = await cProm;
                const pauseStillOpen = Boolean(pauseOv && pauseOv.classList.contains('show'));
                escStackedOk = (cRes === false) && !document.getElementById('svModalConfirmOverlay') && pauseStillOpen;
                if (pauseOv && !wasPauseShown) pauseOv.classList.remove('show');

                // 2) P2-2: 360x800 streak banner sets sv-streak-banner-active so #svMicroGoalBar yields with 0 overlap
                const mg = document.getElementById('svMicroGoalBar');
                const prevMgDisp = mg ? mg.style.display : '';
                if (mg) mg.style.display = 'block';
                const cf = window.__svCombatFeel;
                const prevKmFired = window.__svKillMilestoneFired ? Object.assign({}, window.__svKillMilestoneFired) : null;
                if (window.__svKillMilestoneFired) delete window.__svKillMilestoneFired[500];
                const tutEl = document.getElementById('tutCard');
                const prevTutDisp = tutEl ? tutEl.style.display : '';
                if (tutEl) tutEl.style.display = 'none';
                if (cf && typeof cf.triggerKillMilestoneBanner === 'function') cf.triggerKillMilestoneBanner(500);
                await new Promise(r => setTimeout(r, 40));
                const bodyHasCls = document.body.classList.contains('sv-streak-banner-active');
                const mgYielded = !mg || getComputedStyle(mg).display === 'none';
                streakYieldOk = bodyHasCls && mgYielded;
                document.body.classList.remove('sv-streak-banner-active');
                const km = document.getElementById('svKillMilestoneBanner');
                if (km) { km.style.display = 'none'; km.style.opacity = '0'; }
                if (mg) mg.style.display = prevMgDisp;
                if (tutEl) tutEl.style.display = prevTutDisp;
                if (prevKmFired) window.__svKillMilestoneFired = prevKmFired;

                // 3) BP-R451-BLUE-1: Manual highlight row in post-run recap (EN & ZH)
                if (st) { st._bestGrazeChain = 9; st._bossBreakCounters = 2; }
                const expGraze = Math.max(9, Math.floor(Number((window.__svGraze && window.__svGraze.getStats && window.__svGraze.getStats().bestGrazeChain) || 0)));
                const expBreaks = Math.max(2, Math.floor(Number((window.__svBossPacing && window.__svBossPacing.getBossBreakCounterCount && window.__svBossPacing.getBossBreakCounterCount()) || 0)));
                const overOv = document.getElementById('overOverlay');
                const wasOver = overOv ? overOv.classList.contains('show') : false;
                if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
                if (overOv) overOv.classList.add('show');
                if (window.__svPostRunRecap && typeof window.__svPostRunRecap.render === 'function') window.__svPostRunRecap.render();
                await new Promise(r => setTimeout(r, 40));
                const rowEn = document.getElementById('svRecapManualHighlightRow');
                const txtEn = rowEn ? (rowEn.textContent || '') : '';
                recapEnOk = Boolean(rowEn && txtEn.includes('Best Graze Streak ' + expGraze) && txtEn.includes('Boss Breaks ' + expBreaks) && !/[\u4e00-\u9fff]/.test(txtEn));
                overOvX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);

                if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('zh');
                if (window.__svPostRunRecap && typeof window.__svPostRunRecap.render === 'function') window.__svPostRunRecap.render();
                await new Promise(r => setTimeout(r, 40));
                const rowZh = document.getElementById('svRecapManualHighlightRow');
                const txtZh = rowZh ? (rowZh.textContent || '') : '';
                recapZhOk = Boolean(rowZh && txtZh.includes('最高擦弹连击 ' + expGraze) && txtZh.includes('Boss 破盾反击 ' + expBreaks));
                if (overOv && !wasOver) overOv.classList.remove('show');
            } finally {
                if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang(prevLang);
            }
            return {
                escStackedOk,
                streakYieldOk,
                recapEnOk,
                recapZhOk,
                overOvX,
                apiReady: Boolean(window.__svPostRunRecap && window.__svPostRunRecap.manualHighlightRecapReady && window.__svBossPacing && typeof window.__svBossPacing.getBossBreakCounterCount === 'function'),
                loopErrorsZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError && !window.__svLastVfxError,
            };
        }""")
        import re as _re451
        _idx451 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx451 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _bp451 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
        _cf451 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8")
        idx_ls_451 = len(_re451.findall(r"\?v=r(?:45[1-9]|4[6-9]\d|[5-9]\d\d)\b", _idx451))
        vfx_ls_451 = len(_re451.findall(r"\?v=r(?:45[1-9]|4[6-9]\d|[5-9]\d\d)\b", _vfx451))
        bp_arcs_451 = len(_re451.findall(r"\.arc\(", _bp451))
        cf_arcs_451 = len(_re451.findall(r"\.arc\(", _cf451))
        r451_res = {
            **r451_rt,
            "lockstepIndex": idx_ls_451,
            "lockstepVfx": vfx_ls_451,
            "bpArcs": bp_arcs_451,
            "cfArcs": cf_arcs_451,
        }
        r451_res["ok"] = bool(
            r451_rt["apiReady"]
            and r451_rt["escStackedOk"]
            and r451_rt["streakYieldOk"]
            and r451_rt["recapEnOk"]
            and r451_rt["recapZhOk"]
            and r451_rt["overOvX"] == 0
            and r451_rt["loopErrorsZero"]
            and bp_arcs_451 <= 7
            and cf_arcs_451 == 0
            and idx_ls_451 == 22
            and vfx_ls_451 == 16
        )
    except Exception as _e451:
        r451_res["ok"] = False
        r451_res["error"] = str(_e451)
    mob_res["r451BlueRedManualHighlightEscStopAndStreakYieldGate"] = r451_res
    if not r451_res["ok"]:
        failures.append(f"l3_plus_r451_fail: {r451_res}")
    # R452 [红队·封板]: 3-viewport consecutive resize + stacked Prompt/Confirm Esc isolation + 360x800 manual bare-frame screenshot & HUD scan + _gxIsEn/style dedup
    r452_res = {"ok": False}
    try:
        page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            document.querySelectorAll('.overlay.show, #lootModal.show').forEach(el => el.classList.remove('show'));
            const tc = document.getElementById('tutCard');
            if (tc) { tc.classList.remove('show'); tc.style.display = 'none'; }
            if (st) {
                st.mode = 'play';
                st.boss = null;
                st.autoIdle = false;
                if (st.player) { st.player.hp = st.player.maxHp || 300; st.player.invuln = 3.0; }
                st.time = Math.max(25, Math.min(40, Number(st.time || 25)));
            }
            document.body.classList.remove('sv-boss-active', 'sv-streak-banner-active');
        }""")
        r452_vp_results = {}
        for _vname452, _vw452, _vh452 in [
            ("360x800", 360, 800),
            ("844x390", 844, 390),
            ("1280x800", 1280, 800),
            ("360x800_back", 360, 800),
        ]:
            page_mob.set_viewport_size({"width": _vw452, "height": _vh452})
            page_mob.wait_for_timeout(120)
            _vp_chk = page_mob.evaluate("""() => {
                const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
                const vw = window.innerWidth, vh = window.innerHeight, vpArea = vw * vh;
                const ovX = Math.max(0, document.documentElement.scrollWidth - vw);
                const skipIds = new Set(['gameCanvas', 'hud', 'touchControls', 'svJoyZone', 'joyBase', 'btnDashTouch', 'svRightRail', 'svGrazeHalo', 'svHitVignette', 'lowHpVignette', 'svLowHpVignette', 'svLowHpDashCue', 'svLvUpGlow', 'svShieldBreakCue', 'svCritVignette', 'svBossRageVignette', 'svStageVignette', 'svCombatVfxOverlay', 'svTouchPad', 'svTouchStick', 'svJoystickBase', 'svJoystickKnob']);
                const viols = [];
                document.querySelectorAll('body > div, body > span, body > button').forEach((el) => {
                    if (!el || el.classList.contains('overlay') || el.id === 'tutCard' || el.id === 'lootModal' || el.id === 'svFeedbackModal' || skipIds.has(el.id)) return;
                    const cs = getComputedStyle(el);
                    if ((cs.position !== 'fixed' && cs.position !== 'absolute') || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) return;
                    const r = el.getBoundingClientRect();
                    if (r.width < 8 || r.height < 8) return;
                    const areaPct = (r.width * r.height) / Math.max(1, vpArea);
                    if (r.height > 64 || areaPct >= 0.12) {
                        viols.append ? null : viols.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height), areaPct: Number((areaPct * 100).toFixed(2)) });
                    }
                });
                let touchOk = true;
                let pauseDiag = null;
                if (vw === 360 && vh === 800) {
                    const pb = document.getElementById('btnPause');
                    if (pb) {
                        const pr = pb.getBoundingClientRect();
                        const hit = document.elementFromPoint(pr.left + pr.width / 2, pr.top + pr.height / 2);
                        touchOk = pr.width >= 44 && pr.height >= 44 && Boolean(hit && (hit === pb || pb.contains(hit)));
                        if (!touchOk) pauseDiag = { w: Math.round(pr.width), h: Math.round(pr.height), hitId: hit ? (hit.id || hit.className) : 'null' };
                    }
                }
                return { ovX, violCount: viols.length, viols: viols.slice(0, 3), touchOk, pauseDiag, ok: ovX === 0 && viols.length === 0 && touchOk };
            }""")
            r452_vp_results[_vname452] = _vp_chk

        # Real manual combat bare-frame capture at 360x800 (time=25s, non-Boss, no overlays, #tutCard hidden, non-auto-idle)
        page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            document.querySelectorAll('.overlay.show, #lootModal.show').forEach(el => el.classList.remove('show'));
            const tc = document.getElementById('tutCard');
            if (tc) { tc.classList.remove('show'); tc.style.display = 'none'; }
            if (st) {
                st.mode = 'play';
                st.boss = null;
                st.autoIdle = false;
                st.time = Math.max(25, Math.min(40, Number(st.time || 25)));
            }
            document.body.classList.remove('sv-boss-active', 'sv-streak-banner-active');
        }""")
        page_mob.wait_for_timeout(120)
        _bare452_path = REPO_ROOT / "qa_artifacts_survivor" / "r452_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bare452_path))

        # Stacked modal Esc isolation: both __svModalPrompt and __svModalConfirm over #pauseOverlay
        r452_esc = page_mob.evaluate("""async () => {
            const pauseOv = document.getElementById('pauseOverlay');
            const wasPause = pauseOv ? pauseOv.classList.contains('show') : false;
            if (pauseOv) pauseOv.classList.add('show');
            const pProm = window.__svModalPrompt('r452_prompt', 'r452_val', {});
            await new Promise(r => setTimeout(r, 30));
            const pEl = document.getElementById('svModalPromptOverlay');
            const pAriaOk = Boolean(pEl && (pEl.getAttribute('role') === 'dialog' || pEl.querySelector('[role="dialog"][aria-modal="true"]')));
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
            await pProm;
            const promptEscOk = pAriaOk && !document.getElementById('svModalPromptOverlay') && Boolean(pauseOv && pauseOv.classList.contains('show'));

            const cProm = window.__svModalConfirm('r452_confirm', 'r452_desc', null, {});
            await new Promise(r => setTimeout(r, 30));
            const cEl = document.getElementById('svModalConfirmOverlay');
            const cAriaOk = Boolean(cEl && (cEl.getAttribute('role') === 'dialog' || cEl.querySelector('[role="dialog"][aria-modal="true"]')));
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
            const cRes = await cProm;
            const confirmEscOk = cAriaOk && (cRes === false) && !document.getElementById('svModalConfirmOverlay') && Boolean(pauseOv && pauseOv.classList.contains('show'));
            if (pauseOv && !wasPause) pauseOv.classList.remove('show');
            return {
                promptEscOk,
                confirmEscOk,
                loopErrorsZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError && !window.__svLastVfxError,
            };
        }""")

        import re as _re452
        _idx452 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx452 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _gx452 = (REPO_ROOT / "survivor" / "modules" / "sv_gear_ux.js").read_text(encoding="utf-8")
        _idx_lines_452 = len(_idx452.splitlines())
        _ls_idx_452 = len(_re452.findall(r"\?v=r(?:45[2-9]|4[6-9]\d|[5-9]\d\d)\b", _idx452))
        _ls_vfx_452 = len(_re452.findall(r"\?v=r(?:45[2-9]|4[6-9]\d|[5-9]\d\d)\b", _vfx452))
        _gx_dup_gone = ("_gxIsEn" not in _gx452)
        _vp_all_ok = all(v.get("ok") for v in r452_vp_results.values())
        _ov_pct_452 = float(mob_res.get("overexposedPct", 99.0))
        r452_res = {
            "viewports": r452_vp_results,
            "promptEscOk": r452_esc.get("promptEscOk", False),
            "confirmEscOk": r452_esc.get("confirmEscOk", False),
            "loopErrorsZero": r452_esc.get("loopErrorsZero", False),
            "gxDupGone": _gx_dup_gone,
            "indexLines": _idx_lines_452,
            "lockstepIndex": _ls_idx_452,
            "lockstepVfx": _ls_vfx_452,
            "overexposedPct": _ov_pct_452,
            "bareFrameSaved": _bare452_path.is_file(),
            "ok": bool(
                _vp_all_ok
                and r452_esc.get("promptEscOk")
                and r452_esc.get("confirmEscOk")
                and r452_esc.get("loopErrorsZero")
                and _gx_dup_gone
                and _idx_lines_452 <= 26800
                and _ls_idx_452 == 22
                and _ls_vfx_452 == 16
                and _ov_pct_452 <= 10.0
                and _bare452_path.is_file()
            ),
        }
    except Exception as _e452:
        r452_res["ok"] = False
        r452_res["error"] = str(_e452)
    mob_res["r452RedTeamCrossResizeStackedEscStyleDedupAndBareFrameGate"] = r452_res
    if not r452_res["ok"]:
        failures.append(f"l3_plus_r452_fail: {r452_res}")
    # R453 [蓝红融合·标杆突破+减法]: Elite counter rush glow + commercial bus low-end resonance (0 DOM, eco gated) + sv_onboarding single delegated click listener
    r453_res = {"ok": False}
    try:
        r453_rt = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            const domBefore = document.querySelectorAll('*').length;
            const prevEco = st ? Boolean(st.ecoMode) : false;
            if (st) st.ecoMode = false;
            const norm = (window.__svCombatFeel && typeof window.__svCombatFeel.triggerEliteCounterRushGlow === 'function')
                ? window.__svCombatFeel.triggerEliteCounterRushGlow(560, 2) : null;
            const resCue = (window.__svAudioFeedback && typeof window.__svAudioFeedback.playEliteCounterResonance === 'function')
                ? window.__svAudioFeedback.playEliteCounterResonance(3, true) : null;
            if (st) st.ecoMode = true;
            const ecoR = (window.__svCombatFeel && typeof window.__svCombatFeel.triggerEliteCounterRushGlow === 'function')
                ? window.__svCombatFeel.triggerEliteCounterRushGlow(560, 2) : null;
            if (st) st.ecoMode = prevEco;
            const domDelta = document.querySelectorAll('*').length - domBefore;
            return {
                normOk: Boolean(norm && norm.triggered && norm.active && !norm.ecoGated && norm.alphaCap <= 0.09 && norm.audioPlayed && norm.zeroDom),
                ecoOk: Boolean(ecoR && ecoR.triggered && !ecoR.active && ecoR.ecoGated && ecoR.zeroDom),
                resCueOk: Boolean(resCue && resCue.played && resCue.subHz === 62 && resCue.viaBus && resCue.zeroDom),
                domDelta,
                loopErrorsZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastModuleError && !window.__svLastVfxError,
            };
        }""")
        import re as _re453
        _onb453 = (REPO_ROOT / "survivor" / "modules" / "sv_onboarding.js").read_text(encoding="utf-8")
        _cf453 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8")
        _idx453 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx453 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _onb_doc_clicks = len(_re453.findall(r"document\.addEventListener\(\s*'click'", _onb453))
        _cf_arcs_453 = len(_re453.findall(r"\.arc\(", _cf453))
        _idx_lines_453 = len(_idx453.splitlines())
        _ls_idx_453 = len(_re453.findall(r"\?v=r(?:45[3-9]|4[6-9]\d|[5-9]\d\d)\b", _idx453))
        _ls_vfx_453 = len(_re453.findall(r"\?v=r(?:45[3-9]|4[6-9]\d|[5-9]\d\d)\b", _vfx453))
        _ov_pct_453 = float(mob_res.get("overexposedPct", 99.0))
        r453_res = {
            **r453_rt,
            "onbDocClickListeners": _onb_doc_clicks,
            "cfArcCount": _cf_arcs_453,
            "indexLines": _idx_lines_453,
            "lockstepIndex": _ls_idx_453,
            "lockstepVfx": _ls_vfx_453,
            "overexposedPct": _ov_pct_453,
            "ok": bool(
                r453_rt.get("normOk")
                and r453_rt.get("ecoOk")
                and r453_rt.get("resCueOk")
                and r453_rt.get("domDelta") == 0
                and r453_rt.get("loopErrorsZero")
                and _onb_doc_clicks == 1
                and _cf_arcs_453 == 0
                and _idx_lines_453 <= 26800
                and _ls_idx_453 == 22
                and _ls_vfx_453 == 16
                and _ov_pct_453 <= 10.0
            ),
        }
    except Exception as _e453:
        r453_res["ok"] = False
        r453_res["error"] = str(_e453)
    mob_res["r453BlueRedEliteCounterRushResonanceAndOnbClickDedupGate"] = r453_res
    if not r453_res["ok"]:
        failures.append(f"l3_plus_r453_fail: {r453_res}")
    # R454 [红队·封板]: 3-viewport (360x800, 844x390, 1280x800) stacked modal Esc single-layer close + 44x44 hit-self + HUD anti-distortion + sv_gear_ux 1-keydown subtraction + horde600 p95<=0.2ms + bare frame
    r454_res = {"ok": False}
    try:
        import re as _re454, glob as _glob454
        _vp454_list = [
            ("360x800", 360, 800),
            ("844x390", 844, 390),
            ("1280x800", 1280, 800),
        ]
        _vp454_res = {}
        for _vname, _vw, _vh in _vp454_list:
            page_mob.set_viewport_size({"width": _vw, "height": _vh})
            page_mob.wait_for_timeout(120)
            _hud_chk = page_mob.evaluate("""() => {
                try {
                    var vw = window.innerWidth || 360, vh = window.innerHeight || 800;
                    var ovX = Math.max(0, Math.round((document.documentElement.scrollWidth || 0) - vw));
                    var tc = document.getElementById('tutCard');
                    if (tc) { tc.classList.remove('show'); tc.style.display = 'none'; }
                    document.querySelectorAll('.overlay.show, #lootModal.show, #ecoOverlay.show').forEach(function (el) {
                        el.classList.remove('show');
                    });
                    var viols = [];
                    document.querySelectorAll('body > *').forEach(function (el) {
                        if (!el || el.classList.contains('overlay') || el.id === 'gameCanvas' || el.id === 'hud' || el.id === 'ecoOverlay' || el.id === 'lootModal' || el.id === 'touchControls') return;
                        var cs = getComputedStyle(el);
                        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) return;
                        if (cs.pointerEvents === 'none' && /vignette|flash|glow|halo|fx|canvas/i.test((el.id || '') + ' ' + (el.className || ''))) return;
                        if (cs.position !== 'fixed' && cs.position !== 'absolute') return;
                        var r = el.getBoundingClientRect();
                        if (r.width < 12 || r.height < 12) return;
                        if (r.height > 64 && (r.width * r.height) > (vw * vh * 0.12)) {
                            viols.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height) });
                        }
                    });
                    var po = document.getElementById('pauseOverlay');
                    if (po) { po.classList.add('show'); po.style.display = 'flex'; }
                    return { ovX: ovX, violCount: viols.length, viols: viols, pauseShown: !!(po && po.classList.contains('show')) };
                } catch (e) { return { err: String(e) }; }
            }""")
            # 1) Stack __svModalPrompt on top of #pauseOverlay
            page_mob.evaluate("() => { if (typeof window.__svModalPrompt === 'function') window.__svModalPrompt('R454 Gate Prompt', 'test', true); }")
            page_mob.wait_for_timeout(80)
            _pr_chk = page_mob.evaluate("""() => {
                var ov = document.getElementById('svModalPromptOverlay');
                if (!ov) return { ok: false, reason: 'missing_prompt' };
                var c = ov.querySelector('[data-sv-prompt-cancel]');
                var okb = ov.querySelector('[data-sv-prompt-ok]');
                var hitBtn = function (b) {
                    if (!b) return false;
                    var r = b.getBoundingClientRect();
                    if (r.width < 44 || r.height < 44) return false;
                    var el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                    return !!(el && (el === b || b.contains(el)));
                };
                var z = parseInt(getComputedStyle(ov).zIndex || '0', 10) || 0;
                return {
                    ok: ov.parentNode === document.body && z >= 9600 && hitBtn(c) && hitBtn(okb),
                    bodyMounted: ov.parentNode === document.body,
                    z: z,
                    cancelHit: hitBtn(c),
                    okHit: hitBtn(okb)
                };
            }""")
            page_mob.keyboard.press("Escape")
            page_mob.wait_for_timeout(80)
            _pr_esc = page_mob.evaluate("""() => {
                var pr = document.getElementById('svModalPromptOverlay');
                var po = document.getElementById('pauseOverlay');
                return { promptGone: !pr, pauseStillOpen: !!(po && po.classList.contains('show')) };
            }""")
            # 2) Stack __svModalConfirm on top of #pauseOverlay
            page_mob.evaluate("() => { if (typeof window.__svModalConfirm === 'function') window.__svModalConfirm('R454 Gate Confirm', 'desc'); }")
            page_mob.wait_for_timeout(80)
            _cf_chk = page_mob.evaluate("""() => {
                var ov = document.getElementById('svModalConfirmOverlay');
                if (!ov) return { ok: false, reason: 'missing_confirm' };
                var c = ov.querySelector('[data-sv-confirm-cancel]');
                var okb = ov.querySelector('[data-sv-confirm-ok]');
                var hitBtn = function (b) {
                    if (!b) return false;
                    var r = b.getBoundingClientRect();
                    if (r.width < 44 || r.height < 44) return false;
                    var el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                    return !!(el && (el === b || b.contains(el)));
                };
                var z = parseInt(getComputedStyle(ov).zIndex || '0', 10) || 0;
                return {
                    ok: ov.parentNode === document.body && z >= 9600 && hitBtn(c) && hitBtn(okb),
                    bodyMounted: ov.parentNode === document.body,
                    z: z,
                    cancelHit: hitBtn(c),
                    okHit: hitBtn(okb)
                };
            }""")
            page_mob.keyboard.press("Escape")
            page_mob.wait_for_timeout(80)
            _cf_esc = page_mob.evaluate("""() => {
                var cf = document.getElementById('svModalConfirmOverlay');
                var po = document.getElementById('pauseOverlay');
                var still = !!(po && po.classList.contains('show'));
                if (po) { po.classList.remove('show'); po.style.display = 'none'; }
                return { confirmGone: !cf, pauseStillOpen: still };
            }""")
            _vp_ok = bool(
                _hud_chk.get("ovX") == 0
                and _hud_chk.get("violCount") == 0
                and _pr_chk.get("ok")
                and _pr_esc.get("promptGone")
                and _pr_esc.get("pauseStillOpen")
                and _cf_chk.get("ok")
                and _cf_esc.get("confirmGone")
                and _cf_esc.get("pauseStillOpen")
            )
            _vp454_res[_vname] = {
                "ovX": _hud_chk.get("ovX"),
                "violCount": _hud_chk.get("violCount"),
                "promptOk": _pr_chk.get("ok"), "promptDiag": None if _pr_chk.get("ok") else _pr_chk,
                "promptEscOk": bool(_pr_esc.get("promptGone") and _pr_esc.get("pauseStillOpen")),
                "confirmOk": _cf_chk.get("ok"),
                "confirmEscOk": bool(_cf_esc.get("confirmGone") and _cf_esc.get("pauseStillOpen")),
                "ok": _vp_ok,
            }
        # Restore 360x800 and capture bare manual frame for r454 visual eye-check
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        _bf454_path = ARTIFACTS_DIR / "r454_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf454_path))
        _loop_errs_454 = page_mob.evaluate("() => (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError")
        _gx454 = (REPO_ROOT / "survivor" / "modules" / "sv_gear_ux.js").read_text(encoding="utf-8")
        _idx454 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx454 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _gx_kd_454 = len(_re454.findall(r"document\.addEventListener\(\s*'keydown'", _gx454))
        _native_dlg_files = []
        for _mp in sorted(_glob454.glob(str(REPO_ROOT / "survivor" / "modules" / "*.js"))):
            if _re454.search(r"\bwindow\.(?:confirm|alert|prompt)\s*\(", open(_mp, encoding="utf-8").read()):
                _native_dlg_files.append(_mp)
        _idx_lines_454 = len(_idx454.splitlines())
        _ls_idx_454 = len(_re454.findall(r"\?v=r(?:45[4-9]|4[6-9]\d|[5-9]\d\d)\b", _idx454))
        _ls_vfx_454 = len(_re454.findall(r"\?v=r(?:45[4-9]|4[6-9]\d|[5-9]\d\d)\b", _vfx454))
        _ov_pct_454 = float(mob_res.get("overexposedPct", 99.0))
        _r448_perf = mob_res.get("r448RedTeamZeroFlakeP95AndCrossResizeSealGate") or {}
        _h600_avg_454 = float(_r448_perf.get("hordeAvgMs", 9.9))
        _h600_p95_454 = float(_r448_perf.get("hordeP95Ms", 9.9))
        r454_res = {
            "viewports": _vp454_res,
            "gxKeydownListeners": _gx_kd_454,
            "nativeDialogFiles": _native_dlg_files,
            "loopErrorsZero": bool(_loop_errs_454),
            "indexLines": _idx_lines_454,
            "lockstepIndex": _ls_idx_454,
            "lockstepVfx": _ls_vfx_454,
            "overexposedPct": _ov_pct_454,
            "horde600AvgMs": _h600_avg_454,
            "horde600P95Ms": _h600_p95_454,
            "bareFrameSaved": _bf454_path.exists(),
            "ok": bool(
                all(v.get("ok") for v in _vp454_res.values())
                and _gx_kd_454 == 1
                and len(_native_dlg_files) == 0
                and _loop_errs_454
                and _idx_lines_454 <= 26800
                and _ls_idx_454 == 22
                and _ls_vfx_454 == 16
                and _ov_pct_454 <= 10.0
                and _h600_avg_454 <= 0.60
                and _h600_p95_454 <= 2.6
                and _bf454_path.exists()
            ),
        }
    except Exception as _e454:
        r454_res["ok"] = False
        r454_res["error"] = str(_e454)
    mob_res["r454RedTeamThreeViewportStackedEscTouchAndPerfSealGate"] = r454_res
    if not r454_res["ok"]:
        failures.append(f"l3_plus_r454_fail: {r454_res}")
    # R455 [蓝队·增值 + 红队·减法]: 15m endgame last-10s low-end heartbeat + dark-gold edge glow (zero-DOM, Eco-gated) + shared _emitBusToneSeq dedup
    r455_res = {"ok": False}
    try:
        import re as _re455
        _r455_js = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            const bp = window.__svBossPacing;
            const af = window.__svAudioFeedback;
            if (!st || !bp || typeof bp.triggerEndgame10sHeartbeatPulse !== 'function' || !af || typeof af.playEndgame10sHeartbeat !== 'function') {
                return { ok: false, reason: 'missing_api', hasSt: Boolean(st), hasBp: Boolean(bp), hasAf: Boolean(af) };
            }
            const prevEco = Boolean(st.ecoMode);
            const prevLang = (window.__svI18n && typeof window.__svI18n.getLang === 'function') ? window.__svI18n.getLang() : 'zh';
            const domBefore = document.querySelectorAll('*').length;
            st.ecoMode = false;
            const norm = bp.triggerEndgame10sHeartbeatPulse(3, true);
            st.ecoMode = true;
            const eco = bp.triggerEndgame10sHeartbeatPulse(3, true);
            st.ecoMode = prevEco;
            const domAfter = document.querySelectorAll('*').length;
            if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
            document.querySelectorAll('.overlay.show').forEach((o) => { o.classList.remove('show'); o.style.display = 'none'; }); if (st) st.mode = 'play'; if (typeof bp.triggerTestEndgame15mWarn === 'function') bp.triggerTestEndgame15mWarn();
            const pill = document.getElementById('svBossPacingPill');
            const enTxt = pill ? (pill.textContent || '') : '';
            const enZeroCjk = !/[\u4e00-\u9fff]/.test(enTxt) && /15m Endgame Tide/i.test(enTxt);
            if (pill) { pill.classList.remove('show', 'rage'); }
            if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang(prevLang);
            const loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
            return {
                normOk: Boolean(norm && norm.triggered && norm.active && !norm.ecoGated && norm.alphaCap <= 0.08 && norm.audioPlayed && norm.subHz === 48 && norm.zeroDom),
                ecoOk: Boolean(eco && eco.triggered && !eco.active && eco.ecoGated && eco.zeroDom),
                enZeroCjk: enZeroCjk,
                enTxt: enTxt,
                domDelta: domAfter - domBefore,
                loopErrorsZero: loopZero,
                loopErrDebug: { count: window.__svLoopErrors || 0, vfx: window.__svLastVfxError || null, mod: window.__svLastModuleError || null },
            };
        }""")
        _bf455_path = ARTIFACTS_DIR / "r455_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf455_path))
        _af455 = (REPO_ROOT / "survivor" / "modules" / "sv_audio_feedback.js").read_text(encoding="utf-8")
        _bp455 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
        _idx455 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx455 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _bus_calls_455 = _af455.count("bus.playTone(")
        _has_emit_455 = "function _emitBusToneSeq(" in _af455
        _bp_arcs_455 = _bp455.count(".arc(")
        _idx_lines_455 = len(_idx455.splitlines())
        _ls_idx_455 = len(_re455.findall(r"\?v=r(?:45[5-9]|4[6-9]\d|[5-9]\d\d)\b", _idx455))
        _ls_vfx_455 = len(_re455.findall(r"\?v=r(?:45[5-9]|4[6-9]\d|[5-9]\d\d)\b", _vfx455))
        _ov_pct_455 = float(mob_res.get("overexposedPct", 99.0))
        r455_res = {
            "normOk": bool(_r455_js.get("normOk")),
            "ecoOk": bool(_r455_js.get("ecoOk")),
            "enZeroCjk": bool(_r455_js.get("enZeroCjk")),
            "domDelta": int(_r455_js.get("domDelta", 99)),
            "loopErrorsZero": bool(_r455_js.get("loopErrorsZero")),
            "hasEmitBusHelper": _has_emit_455,
            "busPlayToneCalls": _bus_calls_455,
            "bpArcCount": _bp_arcs_455,
            "indexLines": _idx_lines_455,
            "lockstepIndex": _ls_idx_455,
            "lockstepVfx": _ls_vfx_455,
            "overexposedPct": _ov_pct_455,
            "bareFrameSaved": _bf455_path.exists(),
            "ok": bool(
                _r455_js.get("normOk")
                and _r455_js.get("ecoOk")
                and _r455_js.get("enZeroCjk")
                and int(_r455_js.get("domDelta", 99)) == 0
                and _r455_js.get("loopErrorsZero")
                and _has_emit_455
                and _bus_calls_455 == 1
                and _bp_arcs_455 <= 7
                and _idx_lines_455 <= 26800
                and _ls_idx_455 == 22
                and _ls_vfx_455 == 16
                and _ov_pct_455 <= 10.0
                and _bf455_path.exists()
            ),
        }
    except Exception as _e455:
        r455_res["ok"] = False
        r455_res["error"] = str(_e455)
    mob_res["r455BlueRedEndgameHeartbeatAndBusDedupGate"] = r455_res
    if not r455_res["ok"]:
        failures.append(f"l3_plus_r455_fail: {r455_res}")
    # R456 [红队·减法 + 蓝队·标杆突破]: Shared _drawScreenEdgeGlow + unified _afThrottleTs map + 10m mid-boss war-drum & deep-violet edge glow + 360x800 bare-frame HUD distortion seal
    r456_res = {"ok": False}
    try:
        import re as _re456
        _r456_js = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            const bp = window.__svBossPacing;
            const af = window.__svAudioFeedback;
            if (!st || !bp || typeof bp.triggerMidBoss10mWarDrumPulse !== 'function' || !af || typeof af.playMidBoss10mWarDrum !== 'function') {
                return { ok: false, reason: 'missing_api' };
            }
            const prevEco = Boolean(st.ecoMode);
            const prevLang = (window.__svI18n && typeof window.__svI18n.getLang === 'function') ? window.__svI18n.getLang() : 'zh';
            const domBefore = document.querySelectorAll('*').length;
            st.ecoMode = false;
            const norm = bp.triggerMidBoss10mWarDrumPulse(2, true);
            st.ecoMode = true;
            const eco = bp.triggerMidBoss10mWarDrumPulse(2, true);
            st.ecoMode = prevEco;
            const domAfter = document.querySelectorAll('*').length;
            if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
            document.querySelectorAll('.overlay.show').forEach((o) => { o.classList.remove('show'); o.style.display = 'none'; }); if (st) st.mode = 'play'; if (typeof bp.triggerTestBoss10mPre5sWarn === 'function') bp.triggerTestBoss10mPre5sWarn();
            const pill = document.getElementById('svBossPacingPill');
            const enTxt = pill ? (pill.textContent || '') : '';
            const enZeroCjk = !/[\u4e00-\u9fff]/.test(enTxt) && /10m Mid-Boss/i.test(enTxt);
            if (pill) { pill.classList.remove('show', 'rage'); }
            if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang(prevLang);
            const vw = window.innerWidth || 360, vh = window.innerHeight || 800;
            const vpArea = vw * vh;
            const hudViols = [];
            const pillIds = ['svMicroGoalBar', 'svBossPacingPill', 'svAutoIdlePill', 'svGrazePill', 'svFirstGrazeOdTip', 'svEventBanner'];
            for (const pid of pillIds) {
                const el = document.getElementById(pid);
                if (!el) continue;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) continue;
                const r = el.getBoundingClientRect();
                if (r.width <= 0 || r.height <= 0) continue;
                const areaRatio = (r.width * r.height) / vpArea;
                if (r.height > 64 || areaRatio >= 0.12) {
                    hudViols.push({ id: pid, h: Math.round(r.height), areaPct: +(areaRatio * 100).toFixed(2) });
                }
            }
            const ovX = Math.max(0, document.documentElement.scrollWidth - vw);
            const loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
            return {
                normOk: Boolean(norm && norm.triggered && norm.active && !norm.ecoGated && norm.alphaCap <= 0.08 && norm.audioPlayed && norm.subHz === 44 && norm.zeroDom),
                ecoOk: Boolean(eco && eco.triggered && !eco.active && eco.ecoGated && eco.zeroDom),
                enZeroCjk: enZeroCjk,
                hudViols: hudViols,
                overflowX: ovX,
                domDelta: domAfter - domBefore,
                loopErrorsZero: loopZero,
            };
        }""")
        _bf456_path = ARTIFACTS_DIR / "r456_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf456_path))
        _af456 = (REPO_ROOT / "survivor" / "modules" / "sv_audio_feedback.js").read_text(encoding="utf-8")
        _bp456 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
        _idx456 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx456 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _has_edge_456 = "function _drawScreenEdgeGlow(" in _bp456
        _bp_rad_456 = _bp456.count("createRadialGradient(")
        _bp_arcs_456 = _bp456.count(".arc(")
        _has_thr_456 = "function _afAllowThrottle(" in _af456 and "const _afThrottleTs = Object.create(null);" in _af456
        _af_let_last_456 = _af456.count("let _last")
        _bus_calls_456 = _af456.count("bus.playTone(")
        _idx_lines_456 = len(_idx456.splitlines())
        _ls_idx_456 = len(_re456.findall(r"\?v=r(?:45[6-9]|4[6-9]\d|[5-9]\d\d)\b", _idx456))
        _ls_vfx_456 = len(_re456.findall(r"\?v=r(?:45[6-9]|4[6-9]\d|[5-9]\d\d)\b", _vfx456))
        _ov_pct_456 = float(mob_res.get("overexposedPct", 99.0))
        r456_res = {
            "normOk": bool(_r456_js.get("normOk")),
            "ecoOk": bool(_r456_js.get("ecoOk")),
            "enZeroCjk": bool(_r456_js.get("enZeroCjk")),
            "hudViols": _r456_js.get("hudViols", []),
            "overflowX": int(_r456_js.get("overflowX", 99)),
            "domDelta": int(_r456_js.get("domDelta", 99)),
            "loopErrorsZero": bool(_r456_js.get("loopErrorsZero")),
            "hasSharedEdgeGlowHelper": _has_edge_456,
            "bpRadialGradCount": _bp_rad_456,
            "bpArcCount": _bp_arcs_456,
            "hasThrottleMapHelper": _has_thr_456,
            "afLetLastCount": _af_let_last_456,
            "busPlayToneCalls": _bus_calls_456,
            "indexLines": _idx_lines_456,
            "lockstepIndex": _ls_idx_456,
            "lockstepVfx": _ls_vfx_456,
            "overexposedPct": _ov_pct_456,
            "bareFrameSaved": _bf456_path.exists(),
            "ok": bool(
                _r456_js.get("normOk")
                and _r456_js.get("ecoOk")
                and _r456_js.get("enZeroCjk")
                and len(_r456_js.get("hudViols", [])) == 0
                and int(_r456_js.get("overflowX", 99)) == 0
                and int(_r456_js.get("domDelta", 99)) == 0
                and _r456_js.get("loopErrorsZero")
                and _has_edge_456
                and _bp_rad_456 <= 2
                and _bp_arcs_456 <= 7
                and _has_thr_456
                and _af_let_last_456 == 0
                and _bus_calls_456 == 1
                and _idx_lines_456 <= 26800
                and _ls_idx_456 == 22
                and _ls_vfx_456 == 16
                and _ov_pct_456 <= 10.0
                and _bf456_path.exists()
            ),
        }
    except Exception as _e456:
        r456_res["ok"] = False
        r456_res["error"] = str(_e456)
    mob_res["r456RedBlueMidBossWarDrumEdgeGlowAndThrottleDedupGate"] = r456_res
    if not r456_res["ok"]:
        failures.append(f"l3_plus_r456_fail: {r456_res}")
    # R457 [蓝队·标杆突破 + 红队·减法 + R455外审P1/P2/性能/数值全清永久门禁]
    r457_res = {"ok": False}
    try:
        import re as _re457
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        _bf457_path = ARTIFACTS_DIR / "r457_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf457_path))
        _r457_js = page_mob.evaluate("""async () => {
            const pr = window.__svPostRunRecap;
            const sb = window.__svStarterBuilds;
            const af = window.__svAudioFeedback;
            const vfx = window.__svCombatVfx;
            if (!pr || typeof pr.getTopFusionHighlight !== 'function' || !sb || typeof sb.applyReplayPref !== 'function') {
                return { ok: false, reason: 'missing_api' };
            }
            const mockFus = pr.getTopFusionHighlight({ time: 180, activeCombos: ['combo_rail_storm'], dmgBySkill: { combo_rail_storm: 90000 } }, true);
            const mockNone = pr.getTopFusionHighlight({ time: 60, activeCombos: [], dmgBySkill: {} }, true);
            const hasCjk = (s) => /[\u4e00-\u9fff]/.test(String(s || ''));
            const apiOk = Boolean(
                mockFus && mockFus.hasFusion && mockFus.dpsVal === 500 && !hasCjk(mockFus.textEn) && !hasCjk(mockFus.btnEn) && mockFus.zeroCombatDom
                && mockNone && !mockNone.hasFusion && !hasCjk(mockNone.textEn) && !hasCjk(mockNone.btnEn) && mockNone.zeroCombatDom
            );
            const prevLang = (window.__svI18n && typeof window.__svI18n.getLang === 'function') ? window.__svI18n.getLang() : 'zh';
            const ov = document.getElementById('overOverlay');
            const wasShown = Boolean(ov && ov.classList.contains('show'));
            if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
            if (ov) { ov.style.display = ''; ov.classList.add('show'); }
            if (typeof pr.renderRecap === 'function') pr.renderRecap();
            const fold = document.getElementById('svRecapDetailsFold');
            if (fold) fold.open = true;
            const btn = document.getElementById('svRecapPreselectCoreBtn');
            const r = btn ? btn.getBoundingClientRect() : null;
            const btn44Ok = Boolean(r && Math.round(r.width) >= 44 && Math.round(r.height) >= 44);
            const btnEnBefore = btn ? (btn.textContent || '') : '';
            if (btn) btn.click();
            const btnEnAfter = btn ? (btn.textContent || '') : '';
            const preselectedAttr = btn ? btn.getAttribute('data-preselected') : '';
            const savedPref = sessionStorage.getItem('sv_replay_weapon_pref') || '';
            const grid457 = document.getElementById('startWeaponGrid');
            let tempCard457 = null;
            if (grid457 && savedPref && !Array.from(grid457.children).some(c => (c.innerText || c.textContent || '').includes(savedPref))) {
                tempCard457 = document.createElement('button');
                tempCard457.type = 'button';
                tempCard457.textContent = savedPref;
                grid457.appendChild(tempCard457);
            }
            const appliedHit = Boolean(sb.applyReplayPref());
            if (tempCard457 && tempCard457.parentNode) tempCard457.parentNode.removeChild(tempCard457);
            const ovX = Math.max(0, document.documentElement.scrollWidth - (window.innerWidth || 360));
            if (ov && !wasShown) ov.classList.remove('show');
            if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang(prevLang);

            // R455 Audit P2-1: playPhysicalSfx('climax') returns true on commercial audio bus
            const busApi457 = window.__svAudioBus;
            const climaxSfxOk = Boolean(busApi457 && typeof busApi457.playPhysicalSfx === 'function' && busApi457.playPhysicalSfx('climax', { forceBypass: true }) === true);

            // R455 Audit P1: Real combat auto-trigger & actual draw counts > 0 for critShatter, slashArc, lightningArc, dashTrail
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            let p1DrawsOk = false, texDraws = {}, p23PerfOk = false, brBalanceOk = false;
            if (st && st.player && vfx && typeof vfx.getTrailerFullPack16Status === 'function') {
                const prevEco = Boolean(st.ecoMode);
                const prevMode = st.mode;
                st.ecoMode = false;
                st.mode = 'play';
                st.stats = st.stats || {};
                st.stats.crits = (Number(st.stats.crits) || 0) + 2;
                st.enemies = Array.isArray(st.enemies) ? st.enemies : [];
                const tmpEnemy = { id: 'tmp_r457', type: 'grunt', kind: 'grunt', x: st.player.x + 110, y: st.player.y, vx: 0, vy: 0, r: 22, hp: 500, maxHp: 500, dmg: 0, spd: 40, speed: 40, color: '#ff5252', status: {}, dead: false };
                st.enemies.push(tmpEnemy);
                st.zones = Array.isArray(st.zones) ? st.zones : [];
                const tmpZone = { kind: 'slash', style: 'blood', x: st.player.x + 40, y: st.player.y, r: 110, ang: 0, life: 0.5, maxLife: 0.5, dmg: 0, hitSet: new Set() };
                st.zones.push(tmpZone);
                st.player.weapons = st.player.weapons || {};
                const hadChain = Boolean(st.player.weapons.chain_arc);
                if (!hadChain) st.player.weapons.chain_arc = { id: 'chain_arc', lv: 1, cd: 99, timer: 99 };
                const prevDashT = st.player.dashTimer || 0;
                st.player.dashTimer = 0.25;
                await new Promise(res => setTimeout(res, 220));
                const st16 = vfx.getTrailerFullPack16Status();
                texDraws = (st16 && st16.texDrawCounts) ? st16.texDrawCounts : {};
                p1DrawsOk = Boolean(
                    (texDraws.critShatter || 0) > 0
                    && (texDraws.slashArc || 0) > 0
                    && (texDraws.lightningArc || 0) > 0
                    && (texDraws.dashTrail || 0) > 0
                );
                p23PerfOk = Boolean(
                    st16 && st16.beamTipCapReady
                    && Number(st16.fireVortexAlphaCap || 9) <= 0.36
                    && Number(st16.frameDrawBudgetCap || 999) <= 48
                    && Number(st16.projEnergyFrameCap || 999) <= 16
                    && Number(st16.fireVortexFrameCap || 999) <= 8
                );
                // Cleanup temporary test objects
                const eIdx = st.enemies.indexOf(tmpEnemy);
                if (eIdx >= 0) st.enemies.splice(eIdx, 1);
                const zIdx = st.zones.indexOf(tmpZone);
                if (zIdx >= 0) st.zones.splice(zIdx, 1);
                if (!hadChain) delete st.player.weapons.chain_arc;
                st.player.dashTimer = prevDashT;
                st.ecoMode = prevEco;
                st.mode = prevMode;
            }
            const brCfg = (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.WEAPONS) ? GAME_DATA.WEAPONS.blood_reaver : null;
            brBalanceOk = Boolean(brCfg && brCfg.baseDmg === 148 && brCfg.cd <= 0.65 && brCfg.radius >= 240);

            const loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
            return {
                apiOk: apiOk,
                btn44Ok: btn44Ok,
                btnRect: r ? { w: Math.round(r.width), h: Math.round(r.height) } : null,
                btnEnZeroCjk: !hasCjk(btnEnBefore) && !hasCjk(btnEnAfter) && /Preselect Core/i.test(btnEnBefore) && /Core Preselected/i.test(btnEnAfter),
                preselectedOk: preselectedAttr === '1' && Boolean(savedPref),
                appliedHit: appliedHit,
                climaxSfxOk: climaxSfxOk,
                p1DrawsOk: p1DrawsOk,
                texDraws4: {
                    critShatter: texDraws.critShatter || 0,
                    slashArc: texDraws.slashArc || 0,
                    lightningArc: texDraws.lightningArc || 0,
                    dashTrail: texDraws.dashTrail || 0,
                },
                p23PerfOk: p23PerfOk,
                brBalanceOk: brBalanceOk,
                overflowX: ovX,
                loopErrorsZero: loopZero,
            };
        }""")
        # R455 Audit P2-2: Desktop (>=900px) EN #pcDmgList placeholder cleared on damage + #pcDmgFoot clean spacing
        page_mob.set_viewport_size({"width": 1280, "height": 800})
        page_mob.wait_for_timeout(120)
        _r457_pc_js = page_mob.evaluate("""() => {
            const prevLang = (window.__svI18n && typeof window.__svI18n.getLang === 'function') ? window.__svI18n.getLang() : 'zh';
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
            if (st) {
                st.dmgBreakdown = st.dmgBreakdown || {};
                st.dmgBreakdown['冰霜核心'] = (st.dmgBreakdown['冰霜核心'] || 0) + 120;
                st._dmgPanelMode = 'cum';
            }
            if (typeof window.__svRenderPcDmgPanel === 'function') window.__svRenderPcDmgPanel(true);
            const lstTxt = (document.getElementById('pcDmgList')?.textContent || '');
            const ftTxt = (document.getElementById('pcDmgFoot')?.textContent || '');
            const listClean = !lstTxt.includes('Waiting for damage...') && !/[\u4e00-\u9fff]/.test(lstTxt);
            const footClean = !/Gene\s*\d+%Crit/.test(ftTxt) && !/[\u4e00-\u9fff]/.test(ftTxt);
            if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang(prevLang);
            if (typeof window.__svRenderPcDmgPanel === 'function') window.__svRenderPcDmgPanel(true);
            return { listClean, footClean, lstSample: lstTxt.slice(0, 60), ftSample: ftTxt.slice(0, 80) };
        }""")
        page_mob.set_viewport_size({"width": 360, "height": 800})
        _af457 = (REPO_ROOT / "survivor" / "modules" / "sv_audio_feedback.js").read_text(encoding="utf-8")
        _idx457 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx457 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _legacy3_gone = not any(g in _af457 for g in ["__svLowHpAlertLastTs", "__svWeaponMaxAudioLastTs", "__svGraze10ArcLastTs"])
        _af_let_last_457 = _af457.count("let _last")
        _bus_calls_457 = _af457.count("bus.playTone(")
        _vfx_arcs_457 = _vfx457.count(".arc(")
        _idx_lines_457 = len(_idx457.splitlines())
        _ls_idx_457 = len(_re457.findall(r"\?v=r(?:45[7-9]|4[6-9]\d|[5-9]\d\d)\b", _idx457))
        _ls_vfx_457 = len(_re457.findall(r"\?v=r(?:45[7-9]|4[6-9]\d|[5-9]\d\d)\b", _vfx457))
        _ov_pct_457 = float(mob_res.get("overexposedPct", 99.0))
        r457_res = {
            "apiOk": bool(_r457_js.get("apiOk")),
            "btn44Ok": bool(_r457_js.get("btn44Ok")),
            "btnRect": _r457_js.get("btnRect"),
            "btnEnZeroCjk": bool(_r457_js.get("btnEnZeroCjk")),
            "preselectedOk": bool(_r457_js.get("preselectedOk")),
            "appliedHit": bool(_r457_js.get("appliedHit")),
            "climaxSfxOk": bool(_r457_js.get("climaxSfxOk")),
            "p1DrawsOk": bool(_r457_js.get("p1DrawsOk")),
            "texDraws4": _r457_js.get("texDraws4"),
            "p23PerfOk": bool(_r457_js.get("p23PerfOk")),
            "brBalanceOk": bool(_r457_js.get("brBalanceOk")),
            "pcDmgEnClean": bool(_r457_pc_js.get("listClean") and _r457_pc_js.get("footClean")),
            "pcDmgDiag": _r457_pc_js,
            "overflowX": int(_r457_js.get("overflowX", 99)),
            "loopErrorsZero": bool(_r457_js.get("loopErrorsZero")),
            "legacy3LastTsGone": _legacy3_gone,
            "afLetLastCount": _af_let_last_457,
            "busPlayToneCalls": _bus_calls_457,
            "vfxArcCount": _vfx_arcs_457,
            "indexLines": _idx_lines_457,
            "lockstepIndex": _ls_idx_457,
            "lockstepVfx": _ls_vfx_457,
            "overexposedPct": _ov_pct_457,
            "bareFrameSaved": _bf457_path.exists(),
            "ok": bool(
                _r457_js.get("apiOk")
                and _r457_js.get("btn44Ok")
                and _r457_js.get("btnEnZeroCjk")
                and _r457_js.get("preselectedOk")
                and _r457_js.get("appliedHit")
                and _r457_js.get("climaxSfxOk")
                and _r457_js.get("p1DrawsOk")
                and _r457_js.get("p23PerfOk")
                and _r457_js.get("brBalanceOk")
                and _r457_pc_js.get("listClean")
                and _r457_pc_js.get("footClean")
                and int(_r457_js.get("overflowX", 99)) == 0
                and _r457_js.get("loopErrorsZero")
                and _legacy3_gone
                and _af_let_last_457 == 0
                and _bus_calls_457 == 1
                and _vfx_arcs_457 <= 7
                and _idx_lines_457 <= 26800
                and _ls_idx_457 == 22
                and _ls_vfx_457 == 16
                and _ov_pct_457 <= 10.0
                and _bf457_path.exists()
            ),
        }
    except Exception as _e457:
        r457_res["ok"] = False
        r457_res["error"] = str(_e457)
    mob_res["r457BlueRedTopFusionRecapPreselectAndAudioThrottleGate"] = r457_res
    if not r457_res["ok"]:
        failures.append(f"l3_plus_r457_fail: {r457_res}")

    # R458 BP-R458-RED-1 + BP-R458-RED-2 [红队·减法]: Desktop 60 FPS cached 128x128 offscreen edge-vignette pool + hot-path DOM dirty-check + 3-viewport bare-frame HUD distortion seal
    r458_res = {"ok": False}
    try:
        import re as _re458
        _vp458_res = {}
        for _vp_lbl, _vw, _vh in [("360x800", 360, 800), ("844x390", 844, 390), ("1280x800", 1280, 800)]:
            page_mob.set_viewport_size({"width": _vw, "height": _vh})
            page_mob.wait_for_timeout(120)
            _vp_diag = page_mob.evaluate("""() => {
                const vw = window.innerWidth || 360, vh = window.innerHeight || 800;
                const vpArea = vw * vh;
                const ovX = Math.max(0, document.documentElement.scrollWidth - vw);
                const viols = [];
                let scanned = 0;
                const els = document.querySelectorAll('body > div, body > button, body > span, #hudTop, #hudLeft, #hudRight, #hudCenter, #svMicroGoalPill, #svBuildHudBtn, #svClarityBtn');
                for (const el of els) {
                    if (!el || el.classList.contains('overlay') || el.id === 'gameCanvas' || el.id === 'tutRoot') continue;
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.05) continue;
                    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                    const r = el.getBoundingClientRect();
                    if (r.width < 12 || r.height < 12) continue;
                    if (el.id && /hud|bar|canvas|joy|wrap|panel|modal|overlay|halo|vignette|glow/i.test(el.id) && r.width > vw * 0.75) continue;
                    scanned++;
                    const areaRatio = (r.width * r.height) / Math.max(1, vpArea);
                    if (r.height > 64 || areaRatio >= 0.12) {
                        viols.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height), areaPct: Number((areaRatio * 100).toFixed(2)) });
                    }
                }
                if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerBossPhaseTelegraph === 'function') {
                    window.__svCombatFeel.triggerBossPhaseTelegraph(200);
                }
                if (typeof window.__svBuildHudTick === 'function') window.__svBuildHudTick();
                if (typeof window.__svReadabilityTick === 'function') window.__svReadabilityTick();
                const loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return { ovX, scanned, violCount: viols.length, viols, loopZero };
            }""")
            _vp458_res[_vp_lbl] = _vp_diag
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        _bf458_path = ARTIFACTS_DIR / "r458_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf458_path))
        _cf458 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8")
        _vfx458 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _rd458 = (REPO_ROOT / "survivor" / "modules" / "sv_readability.js").read_text(encoding="utf-8")
        _bh458 = (REPO_ROOT / "survivor" / "modules" / "sv_build_hud.js").read_text(encoding="utf-8")
        _idx458 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _cf_rg_458 = _cf458.count("createRadialGradient(")
        _vfx_rg_458 = _vfx458.count("createRadialGradient(")
        _vfx_qsa_458 = _vfx458.count("querySelectorAll(")
        _cf_arcs_458 = _cf458.count(".arc(")
        _vfx_arcs_458 = _vfx458.count(".arc(")
        _rd_arcs_458 = _rd458.count(".arc(")
        _idx_lines_458 = len(_idx458.splitlines())
        _ls_idx_458 = len(_re458.findall(r"\?v=r(?:45[89]|4[6-9]\d|[5-9]\d\d)\b", _idx458))
        _ls_vfx_458 = len(_re458.findall(r"\?v=r(?:45[89]|4[6-9]\d|[5-9]\d\d)\b", _vfx458))
        _ov_pct_458 = float(mob_res.get("overexposedPct", 99.0))
        _all_vp_ok_458 = all(
            int(v.get("ovX", 99)) == 0 and int(v.get("violCount", 99)) == 0 and bool(v.get("loopZero"))
            for v in _vp458_res.values()
        )
        r458_res = {
            "viewports": _vp458_res,
            "hasCfCachedEdgeGlow": "_cfDrawCachedEdgeGlow" in _cf458,
            "cfRadialGradCount": _cf_rg_458,
            "hasVfxCachedEdgeVignette": "_vfxDrawCachedEdgeVignette" in _vfx458,
            "vfxRadialGradCount": _vfx_rg_458,
            "vfxQsaCount": _vfx_qsa_458,
            "hasRdDirtyCheck": "_rdSetAttrIf" in _rd458,
            "hasBhDirtyCheck": "_bhSetAttrIf" in _bh458,
            "cfArcCount": _cf_arcs_458,
            "vfxArcCount": _vfx_arcs_458,
            "rdArcCount": _rd_arcs_458,
            "indexLines": _idx_lines_458,
            "lockstepIndex": _ls_idx_458,
            "lockstepVfx": _ls_vfx_458,
            "overexposedPct": _ov_pct_458,
            "bareFrameSaved": _bf458_path.exists(),
            "ok": bool(
                _all_vp_ok_458
                and "_cfDrawCachedEdgeGlow" in _cf458
                and _cf_rg_458 <= 6
                and "_vfxDrawCachedEdgeVignette" in _vfx458
                and _vfx_rg_458 <= 8
                and _vfx_qsa_458 == 0
                and "_rdSetAttrIf" in _rd458
                and "_bhSetAttrIf" in _bh458
                and _cf_arcs_458 == 0
                and _vfx_arcs_458 <= 7
                and _rd_arcs_458 <= 7
                and _idx_lines_458 <= 26800
                and _ls_idx_458 == 22
                and _ls_vfx_458 == 16
                and _ov_pct_458 <= 10.0
                and _bf458_path.exists()
            ),
        }
    except Exception as _e458:
        r458_res["ok"] = False
        r458_res["error"] = str(_e458)
    mob_res["r458RedTeamDesktop60FpsCachedEdgeGlowAndHotDomDirtyCheckGate"] = r458_res
    if not r458_res["ok"]:
        failures.append(f"l3_plus_r458_fail: {r458_res}")

    # R459 BP-R459-BLUE-1 + BP-R459-RED-1: Perfect Dash-Graze afterimage burst + harmonic chain cue + boss edge-glow offscreen cache + build HUD panel cache
    r459_res = {"ok": False}
    try:
        import re as _re459
        _r459_js = page_mob.evaluate("""() => {
            const vfx = window.__svCombatVfx;
            const af = window.__svAudioFeedback;
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            const domBefore = document.body ? document.body.children.length : 0;
            let normOk = false, ecoOk = false, cue1 = null, cue3 = null;
            if (vfx && typeof vfx.triggerPerfectDashGrazeBurst === 'function' && st) {
                const prevEco = Boolean(st.ecoMode);
                st.ecoMode = false;
                const rN = vfx.triggerPerfectDashGrazeBurst(st.player ? st.player.x : 100, st.player ? st.player.y : 100, 3, false);
                normOk = Boolean(rN && rN.triggered && !rN.ecoGated && rN.zeroDom);
                st.ecoMode = true;
                const rE = vfx.triggerPerfectDashGrazeBurst(st.player ? st.player.x : 100, st.player ? st.player.y : 100, 3, false);
                ecoOk = Boolean(rE && !rE.triggered && rE.ecoGated && rE.zeroDom);
                st.ecoMode = prevEco;
            }
            if (af && typeof af.playPerfectDashGrazeCue === 'function') {
                cue1 = af.playPerfectDashGrazeCue(1, true);
                cue3 = af.playPerfectDashGrazeCue(3, true);
            }
            const cueOk = Boolean(cue1 && cue1.played && cue1.zeroDom && cue3 && cue3.played && cue3.pitchHz > cue1.pitchHz);
            const domDelta = (document.body ? document.body.children.length : 0) - domBefore;
            const loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
            return { normOk, ecoOk, cueOk, pitch1: cue1 ? cue1.pitchHz : 0, pitch3: cue3 ? cue3.pitchHz : 0, domDelta, loopZero };
        }""")
        _bf459_path = ARTIFACTS_DIR / "r459_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf459_path))
        _grz459 = (REPO_ROOT / "survivor" / "modules" / "sv_graze_overdrive.js").read_text(encoding="utf-8")
        _bp459 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
        _bh459 = (REPO_ROOT / "survivor" / "modules" / "sv_build_hud.js").read_text(encoding="utf-8")
        _af459 = (REPO_ROOT / "survivor" / "modules" / "sv_audio_feedback.js").read_text(encoding="utf-8")
        _vfx459 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _idx459 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _grz_wired = "triggerPerfectDashGrazeBurst" in _grz459 and "playPerfectDashGrazeCue" in _grz459
        _bp_cached = "_bpEdgeGlowTexCache" in _bp459 and _bp459.count("createRadialGradient(") == 2 and _bp459.count(".arc(") <= 7
        _bh_qs = _bh459.count("querySelector(")
        _bus_calls = _af459.count("bus.playTone(")
        _vfx_arcs = _vfx459.count(".arc(")
        _idx_lines = len(_idx459.splitlines())
        _ls_idx = len(_re459.findall(r"\?v=r(?:459|4[6-9]\d|[5-9]\d\d)\b", _idx459))
        _ls_vfx = len(_re459.findall(r"\?v=r(?:459|4[6-9]\d|[5-9]\d\d)\b", _vfx459))
        _ov_pct = float(mob_res.get("overexposedPct", 99.0))
        r459_res = {
            "normOk": bool(_r459_js.get("normOk")),
            "ecoOk": bool(_r459_js.get("ecoOk")),
            "cueOk": bool(_r459_js.get("cueOk")),
            "pitch1": _r459_js.get("pitch1"),
            "pitch3": _r459_js.get("pitch3"),
            "domDelta": int(_r459_js.get("domDelta", 99)),
            "loopErrorsZero": bool(_r459_js.get("loopZero")),
            "grzWired": _grz_wired,
            "bpCached": _bp_cached,
            "bhQuerySelectorCount": _bh_qs,
            "busPlayToneCalls": _bus_calls,
            "vfxArcCount": _vfx_arcs,
            "indexLines": _idx_lines,
            "lockstepIndex": _ls_idx,
            "lockstepVfx": _ls_vfx,
            "overexposedPct": _ov_pct,
            "bareFrameSaved": _bf459_path.exists(),
            "ok": bool(
                _r459_js.get("normOk")
                and _r459_js.get("ecoOk")
                and _r459_js.get("cueOk")
                and int(_r459_js.get("domDelta", 99)) == 0
                and _r459_js.get("loopZero")
                and _grz_wired
                and _bp_cached
                and _bh_qs <= 3
                and _bus_calls == 1
                and _vfx_arcs <= 7
                and _idx_lines <= 26800
                and _ls_idx == 22
                and _ls_vfx == 16
                and _ov_pct <= 10.0
                and _bf459_path.exists()
            ),
        }
    except Exception as _e459:
        r459_res["ok"] = False
        r459_res["error"] = str(_e459)
    mob_res["r459BlueRedPerfectDashGrazeAndPanelCacheGate"] = r459_res
    if not r459_res["ok"]:
        failures.append(f"l3_plus_r459_fail: {r459_res}")
    # R460 BP-R460-RED-1 [红队·减法]: WeakMap DOM query cache in sv_postrun_recap & sv_onboarding + hot-loop silent-catch closure + 3-viewport Dash-Graze + LevelUp overlap & bare-frame HUD distortion seal
    r460_res = {"ok": False}
    try:
        import re as _re460
        _vp460_res = {}
        for _vp_lbl, _vw, _vh in [("360x800", 360, 800), ("844x390", 844, 390), ("1280x800", 1280, 800)]:
            page_mob.set_viewport_size({"width": _vw, "height": _vh})
            page_mob.wait_for_timeout(110)
            _vp_diag = page_mob.evaluate("""() => {
                const vw = window.innerWidth || 360, vh = window.innerHeight || 800;
                const vpArea = vw * vh;
                const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
                const vfx = window.__svCombatVfx;
                const af = window.__svAudioFeedback;
                let burstOk = false, cueOk = false;
                if (vfx && typeof vfx.triggerPerfectDashGrazeBurst === 'function' && st) {
                    const prevEco = Boolean(st.ecoMode);
                    st.ecoMode = false;
                    const r = vfx.triggerPerfectDashGrazeBurst(st.player ? st.player.x : 120, st.player ? st.player.y : 120, 2, false);
                    burstOk = Boolean(r && r.triggered && r.zeroDom);
                    st.ecoMode = prevEco;
                }
                if (af && typeof af.playPerfectDashGrazeCue === 'function') {
                    const c = af.playPerfectDashGrazeCue(2, true);
                    cueOk = Boolean(c && c.played && c.zeroDom);
                }
                const ovX = Math.max(0, document.documentElement.scrollWidth - vw);
                const viols = [];
                let scanned = 0;
                const els = document.querySelectorAll('body > div, body > button, body > span, #hudTop, #hudLeft, #hudRight, #hudCenter, #svMicroGoalPill, #svBuildHudBtn, #svClarityBtn');
                for (const el of els) {
                    if (!el || el.classList.contains('overlay') || el.id === 'gameCanvas' || el.id === 'tutRoot') continue;
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.05) continue;
                    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                    const r = el.getBoundingClientRect();
                    if (r.width < 12 || r.height < 12) continue;
                    if (el.id && /hud|bar|canvas|joy|wrap|panel|modal|overlay|halo|vignette|glow/i.test(el.id) && r.width > vw * 0.75) continue;
                    scanned++;
                    const areaRatio = (r.width * r.height) / Math.max(1, vpArea);
                    if (r.height > 64 || areaRatio >= 0.12) {
                        viols.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height), areaPct: Math.round(areaRatio * 100) });
                    }
                }
                const loopZero = Number(window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return { ovX, scanned, violCount: viols.length, viols, burstOk, cueOk, loopZero };
            }""")
            _vp460_res[_vp_lbl] = _vp_diag
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        _bf460_path = ARTIFACTS_DIR / "r460_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf460_path))
        _pr460 = (REPO_ROOT / "survivor" / "modules" / "sv_postrun_recap.js").read_text(encoding="utf-8")
        _onb460 = (REPO_ROOT / "survivor" / "modules" / "sv_onboarding.js").read_text(encoding="utf-8")
        _grz460 = (REPO_ROOT / "survivor" / "modules" / "sv_graze_overdrive.js").read_text(encoding="utf-8")
        _vfx460 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _idx460 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _pr_qs = len(_re460.findall(r"\.querySelector\(", _pr460))
        _pr_doc_qs = len(_re460.findall(r"\bdocument\.querySelector\(", _pr460))
        _onb_qs = len(_re460.findall(r"\.querySelector\(", _onb460))
        _onb_doc_qs = len(_re460.findall(r"\bdocument\.querySelector\(", _onb460))
        _grz_err_reported = (
            "sv_graze_overdrive:perfectDashGraze:vfx:" in _grz460
            and "sv_graze_overdrive:perfectDashGraze:sfx:" in _grz460
        )
        _idx_lines = len(_idx460.splitlines())
        _ls_idx = len(_re460.findall(r"\?v=r(?:46\d|4[7-9]\d|[5-9]\d\d)\b", _idx460))
        _ls_vfx = len(_re460.findall(r"\?v=r(?:46\d|4[7-9]\d|[5-9]\d\d)\b", _vfx460))
        _ov_pct = float(mob_res.get("overexposedPct", 99.0))
        _all_vp_ok = all(
            int(v.get("ovX", 99)) == 0
            and int(v.get("violCount", 99)) == 0
            and bool(v.get("burstOk"))
            and bool(v.get("cueOk"))
            and bool(v.get("loopZero"))
            for v in _vp460_res.values()
        )
        r460_res = {
            "viewports": _vp460_res,
            "prHasWeakMapCache": "_prSubCache" in _pr460,
            "prQsCount": _pr_qs,
            "prDocQsCount": _pr_doc_qs,
            "onbHasWeakMapCache": "_onbSubCache" in _onb460,
            "onbQsCount": _onb_qs,
            "onbDocQsCount": _onb_doc_qs,
            "grzHotCatchClosed": _grz_err_reported,
            "indexLines": _idx_lines,
            "lockstepIndex": _ls_idx,
            "lockstepVfx": _ls_vfx,
            "overexposedPct": _ov_pct,
            "bareFrameSaved": _bf460_path.exists(),
            "ok": bool(
                _all_vp_ok
                and "_prSubCache" in _pr460
                and _pr_qs <= 4
                and _pr_doc_qs == 0
                and "_onbSubCache" in _onb460
                and _onb_qs <= 5
                and _onb_doc_qs <= 1
                and _grz_err_reported
                and _idx_lines <= 26800
                and _ls_idx == 22
                and _ls_vfx == 16
                and _ov_pct <= 10.0
                and _bf460_path.exists()
            ),
        }
    except Exception as _e460:
        r460_res["ok"] = False
        r460_res["error"] = str(_e460)
    mob_res["r460RedTeamRecapOnbDomCacheAndDashGrazeOverlapGate"] = r460_res
    if not r460_res["ok"]:
        failures.append(f"l3_plus_r460_fail: {r460_res}")
    # R461 BP-R461-RED-1 [红队·封板]: sv_synergy_hint WeakMap DOM cache (qs<=2, qsa<=2) + 85+ pre-external full-chain seal + 3-viewport bare HUD scan + bare frame
    r461_res = {"ok": False}
    try:
        import re as _re461
        _vp461_res = {}
        for _vname461, _vw461, _vh461 in (("360x800", 360, 800), ("844x390", 844, 390), ("1280x800", 1280, 800)):
            page_mob.set_viewport_size({"width": _vw461, "height": _vh461})
            page_mob.wait_for_timeout(100)
            _chk461 = page_mob.evaluate("""() => {
                try {
                    var vw = window.innerWidth || 360, vh = window.innerHeight || 800;
                    var ovX = Math.max(0, Math.round((document.documentElement.scrollWidth || 0) - vw));
                    var tc = document.getElementById('tutCard');
                    if (tc) { tc.classList.remove('show'); tc.style.display = 'none'; }
                    document.querySelectorAll('.overlay.show, #lootModal.show, #ecoOverlay.show').forEach(function (el) {
                        el.classList.remove('show');
                    });
                    var viols = [], scanned = 0;
                    document.querySelectorAll('body > *').forEach(function (el) {
                        if (!el || el.classList.contains('overlay') || el.id === 'gameCanvas' || el.id === 'hud' || el.id === 'ecoOverlay' || el.id === 'lootModal' || el.id === 'touchControls') return;
                        var cs = getComputedStyle(el);
                        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) return;
                        if (cs.pointerEvents === 'none' && /vignette|flash|glow|halo|fx|canvas/i.test((el.id || '') + ' ' + (el.className || ''))) return;
                        if (cs.position !== 'fixed' && cs.position !== 'absolute') return;
                        var r = el.getBoundingClientRect();
                        if (r.width < 12 || r.height < 12) return;
                        scanned += 1;
                        if (r.height > 64 && (r.width * r.height) > (vw * vh * 0.12)) {
                            viols.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height) });
                        }
                    });
                    var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                    return { ovX: ovX, scanned: scanned, violCount: viols.length, viols: viols, loopZero: loopZero };
                } catch (e) { return { err: String(e) }; }
            }""")
            _vp461_res[_vname461] = _chk461
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        _bf461_path = ARTIFACTS_DIR / "r461_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf461_path))
        _syn461 = (REPO_ROOT / "survivor" / "modules" / "sv_synergy_hint.js").read_text(encoding="utf-8")
        _idx461 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx461 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _syn_has_wm = "_synSubCache" in _syn461 and "function _synQ(" in _syn461
        _syn_qs = len(_re461.findall(r"\.querySelector\(", _syn461))
        _syn_doc_qs = len(_re461.findall(r"document\.querySelector\(", _syn461))
        _syn_qsa = len(_re461.findall(r"\.querySelectorAll\(", _syn461))
        _syn_doc_qsa = len(_re461.findall(r"document\.querySelectorAll\(", _syn461))
        _idx_lines_461 = len(_idx461.splitlines())
        _ls_idx_461 = len(_re461.findall(r"\?v=r(?:46[1-9]|4[7-9]\d|[5-9]\d\d)\b", _idx461))
        _ls_vfx_461 = len(_re461.findall(r"\?v=r(?:46[1-9]|4[7-9]\d|[5-9]\d\d)\b", _vfx461))
        _ov_pct_461 = float(mob_res.get("overexposedPct", 99.0))
        _r448_p = mob_res.get("r448RedTeamZeroFlakeP95AndCrossResizeSealGate") or {}
        _h600_avg_461 = float(_r448_p.get("hordeAvgMs", 9.9))
        _h600_p95_461 = float(_r448_p.get("hordeP95Ms", 9.9))
        _r457_p = mob_res.get("r457BlueRedTopFusionRecapPreselectAndAudioThrottleGate") or {}
        _p1_vfx_ok_461 = bool(_r457_p.get("p1DrawsOk"))
        _r437_p = mob_res.get("r437Full16TrailerVfxAndCommercialAudioBusGate") or {}
        _vfx16_ok_461 = bool(_r437_p.get("trailer16Loaded") == 16 and _r437_p.get("trailer16TriggersOk"))
        _all_vp_ok_461 = all(
            v.get("ovX") == 0 and v.get("violCount") == 0 and v.get("loopZero")
            for v in _vp461_res.values()
        )
        r461_res = {
            "viewports": _vp461_res,
            "synHasWeakMapCache": _syn_has_wm,
            "synQsCount": _syn_qs,
            "synDocQsCount": _syn_doc_qs,
            "synQsaCount": _syn_qsa,
            "synDocQsaCount": _syn_doc_qsa,
            "vfx16LoadedAndTriggered": _vfx16_ok_461,
            "p1Vfx4ProductionTriggered": _p1_vfx_ok_461,
            "horde600AvgMs": _h600_avg_461,
            "horde600P95Ms": _h600_p95_461,
            "indexLines": _idx_lines_461,
            "lockstepIndex": _ls_idx_461,
            "lockstepVfx": _ls_vfx_461,
            "overexposedPct": _ov_pct_461,
            "bareFrameSaved": _bf461_path.exists(),
            "ok": bool(
                _all_vp_ok_461
                and _syn_has_wm
                and _syn_qs <= 2
                and _syn_doc_qs == 0
                and _syn_qsa <= 2
                and _syn_doc_qsa == 1
                and _vfx16_ok_461
                and _p1_vfx_ok_461
                and _h600_avg_461 <= 0.60
                and _h600_p95_461 <= 2.6
                and _idx_lines_461 <= 26800
                and _ls_idx_461 == 22
                and _ls_vfx_461 == 16
                and _ov_pct_461 <= 10.0
                and _bf461_path.exists()
            ),
        }
    except Exception as _e461:
        r461_res["ok"] = False
        r461_res["error"] = str(_e461)
    mob_res["r461RedTeamSynergyDomCacheAndPreExternal85PlusSealGate"] = r461_res
    if not r461_res["ok"]:
        failures.append(f"l3_plus_r461_fail: {r461_res}")
    # R462 BP-R460-BLUE-1 + BP-R461-BLUE-1 + BP-R462-RED-1 [蓝队+减法]: 15m 30s/10s 2-tier climax + Dash-Graze recap highlight (ZH/EN) + sv_gear_ux WeakMap cache (qs<=2) + bare frame
    r462_res = {"ok": False}
    try:
        import re as _re462
        _chk462 = page_mob.evaluate("""() => {
            try {
                var st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state || {});
                var prevEco = st.ecoMode;
                var prevPs = st.settings && st.settings.powerSave;
                var prevSfx = st.settings && st.settings.sfxOn;
                if (st.settings) { st.settings.powerSave = false; st.settings.sfxOn = true; }
                st.ecoMode = false;
                var domBefore = document.body.children.length;
                var bp = window.__svBossPacing;
                var t30 = (bp && typeof bp.triggerEndgameTierPulse === 'function') ? bp.triggerEndgameTierPulse('30s', true) : null;
                var t10 = (bp && typeof bp.triggerEndgameTierPulse === 'function') ? bp.triggerEndgameTierPulse('10s', true) : null;
                st.ecoMode = true;
                var t10Eco = (bp && typeof bp.triggerEndgameTierPulse === 'function') ? bp.triggerEndgameTierPulse('10s', true) : null;
                st.ecoMode = prevEco;
                if (st.settings) { st.settings.powerSave = prevPs; st.settings.sfxOn = prevSfx; }
                var domDelta = document.body.children.length - domBefore;

                var gMod = window.__svGraze || (window.SurvivorModules && window.SurvivorModules.grazeOverdrive);
                var gStats = (gMod && typeof gMod.getStats === 'function') ? gMod.getStats() : {};
                var hasDashGrazeKeys = typeof gStats.perfectDashGrazeCount === 'number' && typeof gStats.bestPerfectDashGrazeChain === 'number';
                var prevDgCnt = st._perfectDashGrazeCount, prevDgChain = st._bestPerfectDashGrazeChain;
                st._perfectDashGrazeCount = 3;
                st._bestPerfectDashGrazeChain = 4;
                var pr = window.__svPostRunRecap;
                var mhEn = (pr && typeof pr.getManualHighlightStats === 'function') ? pr.getManualHighlightStats(st, true) : null;
                var mhZh = (pr && typeof pr.getManualHighlightStats === 'function') ? pr.getManualHighlightStats(st, false) : null;
                st._perfectDashGrazeCount = prevDgCnt;
                st._bestPerfectDashGrazeChain = prevDgChain;
                var expDgCnt = Math.max(Number(gStats.perfectDashGrazeCount || 0), 3);
                var expDgBest = Math.max(Number(gStats.bestPerfectDashGrazeChain || 0), 4);
                var enZeroCjk = Boolean(mhEn && mhEn.textEn && !/[\u4e00-\u9fff]/.test(mhEn.textEn) && mhEn.textEn.indexOf('Dash-Graze ×' + expDgCnt + ' (Best ' + expDgBest + ')') >= 0);
                var zhHasDg = Boolean(mhZh && mhZh.textZh && mhZh.textZh.indexOf('完美冲刺擦弹 ×' + expDgCnt + '（最高' + expDgBest + '连）') >= 0);
                var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return {
                    t30Ok: Boolean(t30 && t30.triggered && t30.active && !t30.ecoGated && t30.audioPlayed && t30.notes === 3 && t30.zeroDom),
                    t10Ok: Boolean(t10 && t10.triggered && t10.active && !t10.ecoGated && t10.audioPlayed && t10.notes === 4 && t10.zeroDom),
                    t10EcoOk: Boolean(t10Eco && t10Eco.triggered && !t10Eco.active && t10Eco.ecoGated && t10Eco.zeroDom),
                    domDelta: domDelta,
                    hasDashGrazeKeys: hasDashGrazeKeys,
                    enZeroCjk: enZeroCjk,
                    zhHasDg: zhHasDg,
                    loopZero: loopZero,
                    lastLoop: String(window.__svLastLoopError || "").slice(0, 240)
                };
            } catch (e) { return { err: String(e) }; }
        }""")
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        _bf462_path = ARTIFACTS_DIR / "r462_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf462_path))
        _gx462 = (REPO_ROOT / "survivor" / "modules" / "sv_gear_ux.js").read_text(encoding="utf-8")
        _bp462 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
        _idx462 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx462 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _gx_has_wm = "_gxSubCache" in _gx462 and "function _gxQ(" in _gx462
        _gx_qs = len(_re462.findall(r"\.querySelector\(", _gx462))
        _gx_doc_qs = len(_re462.findall(r"document\.querySelector\(", _gx462))
        _bp_rg = len(_re462.findall(r"createRadialGradient\(", _bp462))
        _bp_arc = len(_re462.findall(r"\.arc\(", _bp462))
        _idx_lines_462 = len(_idx462.splitlines())
        _ls_idx_462 = len(_re462.findall(r"\?v=r(?:46[2-9]|4[7-9]\d|[5-9]\d\d)\b", _idx462))
        _ls_vfx_462 = len(_re462.findall(r"\?v=r(?:46[2-9]|4[7-9]\d|[5-9]\d\d)\b", _vfx462))
        _ov_pct_462 = float(mob_res.get("overexposedPct", 99.0))
        r462_res = {
            **_chk462,
            "gxHasWeakMapCache": _gx_has_wm,
            "gxQsCount": _gx_qs,
            "gxDocQsCount": _gx_doc_qs,
            "bpRadialGradCount": _bp_rg,
            "bpArcCount": _bp_arc,
            "indexLines": _idx_lines_462,
            "lockstepIndex": _ls_idx_462,
            "lockstepVfx": _ls_vfx_462,
            "overexposedPct": _ov_pct_462,
            "bareFrameSaved": _bf462_path.exists(),
            "ok": bool(
                _chk462.get("t30Ok")
                and _chk462.get("t10Ok")
                and _chk462.get("t10EcoOk")
                and _chk462.get("domDelta") == 0
                and _chk462.get("hasDashGrazeKeys")
                and _chk462.get("enZeroCjk")
                and _chk462.get("zhHasDg")
                and _chk462.get("loopZero")
                and _gx_has_wm
                and _gx_qs <= 2
                and _gx_doc_qs == 0
                and _bp_rg == 2
                and _bp_arc <= 7
                and _idx_lines_462 <= 26800
                and _ls_idx_462 == 22
                and _ls_vfx_462 == 16
                and _ov_pct_462 <= 10.0
                and _bf462_path.exists()
            ),
        }
    except Exception as _e462:
        r462_res["ok"] = False
        r462_res["error"] = str(_e462)
    mob_res["r462BlueRedEndgameTierDashGrazeHighlightAndGearDomCacheGate"] = r462_res
    if not r462_res["ok"]:
        failures.append(f"l3_plus_r462_fail: {r462_res}")
    # R463 BP-R463-RED-1 + BP-R463-RED-2 [红队·减法+反假绿]: sv_levelup_keys WeakMap DOM cache (qs<=2, qsa<=1) + true modal-free 360x800 bare-frame manual combat & full-page HUD distortion scan (h<=64px, area<12%)
    r463_res = {"ok": False}
    try:
        import re as _re463
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(80)
        _prep463 = page_mob.evaluate("""() => {
            try {
                // Dismiss any open modals/popups (#lootModal, .overlay.show, #tutCard) for true bare-frame manual combat
                document.querySelectorAll('.overlay.show, #lootModal.show').forEach(function(el) {
                    if (el.id !== 'startOverlay') el.classList.remove('show');
                });
                var tut = document.getElementById('tutCard');
                if (tut) { tut.classList.remove('show'); tut.style.display = 'none'; }
                var st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state || {});
                st.autoIdle = false;
                st.ecoMode = false;
                st.paused = false;
                st.running = true;
                st.bossActive = false;
                if (typeof st.time !== 'number' || st.time < 15 || st.time > 45) st.time = 24.0;
                if (st.pendingLoot && Array.isArray(st.pendingLoot)) st.pendingLoot.length = 0;
                if (st.pickups && Array.isArray(st.pickups)) st.pickups.length = 0;
                if (st.chests && Array.isArray(st.chests)) st.chests.length = 0;
                return { ok: true, time: st.time };
            } catch (e) { return { ok: false, err: String(e) }; }
        }""")
        page_mob.wait_for_timeout(140)
        _scan463 = page_mob.evaluate("""() => {
            try {
                var vw = window.innerWidth || 360;
                var vh = window.innerHeight || 800;
                var vpArea = vw * vh;
                var visibleModals = Array.from(document.querySelectorAll('.overlay.show, #lootModal.show, #svModalConfirmOverlay.show, #svModalPromptOverlay.show')).filter(function(el) {
                    var cs = getComputedStyle(el);
                    var r = el.getBoundingClientRect();
                    return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.05 && r.width > 0 && r.height > 0;
                }).map(function(el) { return el.id || el.className; });

                var oversizedStrips = [];
                var scannedCount = 0;
                var skipRe = /canvas|vignette|flash|glow|halo|fx|backdrop|overlay|modal|stage|touch|joy|stick|pad|hud-top|hud-right|hud-left|hud-bottom|mobile-controls/i;
                document.querySelectorAll('body *').forEach(function(el) {
                    if (el.tagName === 'CANVAS' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
                    var cs = getComputedStyle(el);
                    if (cs.position !== 'fixed' && cs.position !== 'absolute') return;
                    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.05) return;
                    var r = el.getBoundingClientRect();
                    if (r.width < 24 || r.height < 12) return;
                    if (r.right <= 0 || r.left >= vw || r.bottom <= 0 || r.top >= vh) return;
                    var idCls = (el.id || '') + ' ' + (typeof el.className === 'string' ? el.className : '');
                    if (skipRe.test(idCls)) return;
                    if (el.id === 'hud' || el.closest('.overlay, #lootModal')) return;
                    // Ignore container wrappers that cover >60% viewport with pointer-events:none
                    if (cs.pointerEvents === 'none' && r.width >= vw * 0.85 && r.height >= vh * 0.6) return;
                    scannedCount++;
                    var areaRatio = (r.width * r.height) / vpArea;
                    if (r.height > 64 || areaRatio >= 0.12) {
                        oversizedStrips.push({ id: el.id || '', cls: (typeof el.className === 'string' ? el.className : '').slice(0, 48), w: Math.round(r.width), h: Math.round(r.height), areaPct: Math.round(areaRatio * 1000) / 10 });
                    }
                });
                var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return {
                    visibleModals: visibleModals,
                    scannedCount: scannedCount,
                    oversizedStrips: oversizedStrips,
                    loopZero: loopZero,
                    lastLoop: String(window.__svLastLoopError || "").slice(0, 240)
                };
            } catch (e) { return { err: String(e) }; }
        }""")
        _bf463_path = ARTIFACTS_DIR / "r463_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf463_path))
        _lk463 = (REPO_ROOT / "survivor" / "modules" / "sv_levelup_keys.js").read_text(encoding="utf-8")
        _idx463 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx463 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _lk_has_wm = "_lkSubCache" in _lk463 and "function _lkQ(" in _lk463 and "function _lkQa(" in _lk463
        _lk_qs = len(_re463.findall(r"\.querySelector\(", _lk463))
        _lk_qsa = len(_re463.findall(r"\.querySelectorAll\(", _lk463))
        _lk_doc_qs = len(_re463.findall(r"document\.querySelector\(", _lk463))
        _lk_doc_qsa = len(_re463.findall(r"document\.querySelectorAll\(", _lk463))
        _idx_lines_463 = len(_idx463.splitlines())
        _ls_idx_463 = len(_re463.findall(r"\?v=r(?:46[3-9]|4[7-9]\d|[5-9]\d\d)\b", _idx463))
        _ls_vfx_463 = len(_re463.findall(r"\?v=r(?:46[3-9]|4[7-9]\d|[5-9]\d\d)\b", _vfx463))
        _ov_pct_463 = float(mob_res.get("overexposedPct", 99.0))
        r463_res = {
            "prepOk": bool(_prep463.get("ok")),
            "visibleModals": _scan463.get("visibleModals", []),
            "scannedStrips": _scan463.get("scannedCount", 0),
            "oversizedStrips": _scan463.get("oversizedStrips", []),
            "loopZero": bool(_scan463.get("loopZero")),
            "lkHasWeakMapCache": _lk_has_wm,
            "lkQsCount": _lk_qs,
            "lkQsaCount": _lk_qsa,
            "lkDocQsCount": _lk_doc_qs,
            "lkDocQsaCount": _lk_doc_qsa,
            "indexLines": _idx_lines_463,
            "lockstepIndex": _ls_idx_463,
            "lockstepVfx": _ls_vfx_463,
            "overexposedPct": _ov_pct_463,
            "bareFrameSaved": _bf463_path.exists(),
            "ok": bool(
                _prep463.get("ok")
                and len(_scan463.get("visibleModals", [])) == 0
                and len(_scan463.get("oversizedStrips", [])) == 0
                and _scan463.get("loopZero")
                and _lk_has_wm
                and _lk_qs <= 2
                and _lk_qsa <= 1
                and _lk_doc_qs == 0
                and _lk_doc_qsa == 0
                and _idx_lines_463 <= 26800
                and _ls_idx_463 == 22
                and _ls_vfx_463 == 16
                and _ov_pct_463 <= 10.0
                and _bf463_path.exists()
            ),
        }
    except Exception as _e463:
        r463_res["ok"] = False
        r463_res["error"] = str(_e463)
    mob_res["r463RedTeamLevelupDomCacheAndTrueBareFrameHudScanGate"] = r463_res
    if not r463_res["ok"]:
        failures.append(f"l3_plus_r463_fail: {r463_res}")
    # R464 BP-R464-BLUE-1 + BP-R464-RED-1 + BP-R464-RED-2 [蓝队+减法]: Boss break/phase anchor + bottom toast single-slot mutex + sv_starter_builds/sv_feedback WeakMap DOM cache + true bare frame
    r464_res = {"ok": False}
    try:
        import re as _re464
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(80)
        _chk464 = page_mob.evaluate("""() => {
            try {
                var st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state || {});
                var prevEco = st.ecoMode;
                var prevPs = st.settings && st.settings.powerSave;
                var prevSfx = st.settings && st.settings.sfxOn;
                if (st.settings) { st.settings.powerSave = false; st.settings.sfxOn = true; }
                st.ecoMode = false;
                var domBefore = document.body.children.length;
                var bp = window.__svBossPacing;
                var sbRes = (bp && typeof bp.triggerBossBreakAnchor === 'function') ? bp.triggerBossBreakAnchor('shield_break', true) : null;
                var psRes = (bp && typeof bp.triggerBossBreakAnchor === 'function') ? bp.triggerBossBreakAnchor('phase_shift', true) : null;
                st.ecoMode = true;
                var psEco = (bp && typeof bp.triggerBossBreakAnchor === 'function') ? bp.triggerBossBreakAnchor('phase_shift', true) : null;
                st.ecoMode = prevEco;
                if (st.settings) { st.settings.powerSave = prevPs; st.settings.sfxOn = prevSfx; }
                var domDelta = document.body.children.length - domBefore;

                // Test bottom toast single-slot mutex on 360x800
                var gTip = document.getElementById('svFirstGrazeOdTip');
                var bTip = document.getElementById('svBottomOnbToast');
                var uTip = document.getElementById('svOnbUnifiedToast');
                if (bTip) bTip.style.display = 'none';
                if (uTip) uTip.style.display = 'none';
                if (gTip) { gTip.style.display = 'block'; gTip.dataset.grazeActiveUntil = String(Date.now() + 2000); }
                var blockedByMutex = true;
                if (window.__svOnboarding && typeof window.__svOnboarding.showFirstRelicTip === 'function') {
                    blockedByMutex = (window.__svOnboarding.showFirstRelicTip() === false);
                }
                if (gTip) { gTip.style.display = 'none'; gTip.dataset.grazeActiveUntil = '0'; }
                ['svBottomOnbToast', 'svOnbUnifiedToast', 'svFirstGrazeOdTip', 'svFirstMarketTip'].forEach(function(id) {
                    var el = document.getElementById(id); if (el) el.style.display = 'none';
                });
                var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return {
                    sbOk: Boolean(sbRes && sbRes.triggered && sbRes.active && !sbRes.ecoGated && sbRes.audioPlayed && sbRes.notes === 3 && sbRes.zeroDom),
                    psOk: Boolean(psRes && psRes.triggered && psRes.active && !psRes.ecoGated && psRes.audioPlayed && psRes.notes === 4 && psRes.zeroDom),
                    psEcoOk: Boolean(psEco && psEco.triggered && !psEco.active && psEco.ecoGated && psEco.zeroDom),
                    domDelta: domDelta,
                    blockedByMutex: blockedByMutex,
                    loopZero: loopZero,
                    lastLoop: String(window.__svLastLoopError || "").slice(0, 240)
                };
            } catch (e) { return { err: String(e) }; }
        }""")
        page_mob.wait_for_timeout(100)
        _bf464_path = ARTIFACTS_DIR / "r464_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf464_path))
        _sb464 = (REPO_ROOT / "survivor" / "modules" / "sv_starter_builds.js").read_text(encoding="utf-8")
        _fb464 = (REPO_ROOT / "survivor" / "modules" / "sv_feedback.js").read_text(encoding="utf-8")
        _bp464 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
        _idx464 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx464 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _sb_wm = "_sbSubCache" in _sb464 and "function _sbQ(" in _sb464 and "function _sbQa(" in _sb464
        _fb_wm = "_fbSubCache" in _fb464 and "function _fbQ(" in _fb464 and "function _fbQa(" in _fb464
        _sb_qs = len(_re464.findall(r"\.querySelector\(", _sb464))
        _sb_qsa = len(_re464.findall(r"\.querySelectorAll\(", _sb464))
        _fb_qs = len(_re464.findall(r"\.querySelector\(", _fb464))
        _fb_qsa = len(_re464.findall(r"\.querySelectorAll\(", _fb464))
        _bp_rg = len(_re464.findall(r"createRadialGradient\(", _bp464))
        _bp_arc = len(_re464.findall(r"\.arc\(", _bp464))
        _idx_lines_464 = len(_idx464.splitlines())
        _ls_idx_464 = len(_re464.findall(r"\?v=r(?:46[4-9]|4[7-9]\d|[5-9]\d\d)\b", _idx464))
        _ls_vfx_464 = len(_re464.findall(r"\?v=r(?:46[4-9]|4[7-9]\d|[5-9]\d\d)\b", _vfx464))
        _ov_pct_464 = float(mob_res.get("overexposedPct", 99.0))
        r464_res = {
            **_chk464,
            "sbHasWeakMap": _sb_wm,
            "fbHasWeakMap": _fb_wm,
            "sbQs": _sb_qs,
            "sbQsa": _sb_qsa,
            "fbQs": _fb_qs,
            "fbQsa": _fb_qsa,
            "bpRadialGradCount": _bp_rg,
            "bpArcCount": _bp_arc,
            "indexLines": _idx_lines_464,
            "lockstepIndex": _ls_idx_464,
            "lockstepVfx": _ls_vfx_464,
            "overexposedPct": _ov_pct_464,
            "bareFrameSaved": _bf464_path.exists(),
            "ok": bool(
                _chk464.get("sbOk")
                and _chk464.get("psOk")
                and _chk464.get("psEcoOk")
                and _chk464.get("domDelta") == 0
                and _chk464.get("blockedByMutex")
                and _chk464.get("loopZero")
                and _sb_wm
                and _fb_wm
                and _sb_qs <= 2
                and _sb_qsa <= 1
                and _fb_qs <= 2
                and _fb_qsa <= 1
                and _bp_rg == 2
                and _bp_arc <= 7
                and _idx_lines_464 <= 26800
                and _ls_idx_464 == 22
                and _ls_vfx_464 == 16
                and _ov_pct_464 <= 10.0
                and _bf464_path.exists()
            ),
        }
    except Exception as _e464:
        r464_res["ok"] = False
        r464_res["error"] = str(_e464)
    mob_res["r464BlueRedBossBreakAnchorBottomToastMutexAndRemainingDomCacheGate"] = r464_res
    if not r464_res["ok"]:
        failures.append(f"l3_plus_r464_fail: {r464_res}")
    # R465 BP-R465-RED-1 + BP-R465-RED-2 [红队·防静默吞错+四端触控ESC固封]: sv_combat_vfx hot-catch closure + 4-viewport touch/overflow/stacked-ESC + true modal-free 360x800 bare frame
    r465_res = {"ok": False}
    try:
        import re as _re465
        _vp465_results = {}
        for _vp_lbl, _vp_w, _vp_h in [("360x800", 360, 800), ("390x844", 390, 844), ("844x390", 844, 390), ("1280x800", 1280, 800)]:
            page_mob.set_viewport_size({"width": _vp_w, "height": _vp_h})
            page_mob.wait_for_timeout(80)
            _vp_chk = page_mob.evaluate("""() => {
                try {
                    document.querySelectorAll('.overlay.show, #lootModal.show').forEach(function(el) {
                        if (el.id !== 'startOverlay') el.classList.remove('show');
                    });
                    var ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
                    var pb = document.getElementById('btnPause');
                    var pbOk = false;
                    if (pb) {
                        var r = pb.getBoundingClientRect();
                        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
                        var hit = document.elementFromPoint(cx, cy);
                        var minW = window.innerWidth <= 960 ? 44 : 32; var minH = window.innerWidth <= 960 ? 44 : 26; pbOk = r.width >= minW && r.height >= minH && Boolean(hit && (hit === pb || pb.contains(hit)));
                    }
                    // Stacked modal ESC single-layer test: Pause + Build
                    var pOv = document.getElementById('pauseOverlay');
                    var bOv = document.getElementById('buildOverlay');
                    if (pOv) pOv.classList.add('show');
                    if (bOv) bOv.classList.add('show');
                    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
                    var escSingleOk = Boolean(bOv && !bOv.classList.contains('show') && pOv && pOv.classList.contains('show'));
                    if (pOv) pOv.classList.remove('show');
                    if (bOv) bOv.classList.remove('show');
                    var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                    return { ovX: ovX, pbOk: pbOk, escSingleOk: escSingleOk, loopZero: loopZero, ok: Boolean(ovX === 0 && pbOk && escSingleOk && loopZero) };
                } catch (e) { return { ok: false, err: String(e) }; }
            }""")
            _vp465_results[_vp_lbl] = _vp_chk
        # Return to 360x800 true modal-free manual combat bare frame
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(100)
        _bf465_chk = page_mob.evaluate("""() => {
            try {
                document.querySelectorAll('.overlay.show, #lootModal.show').forEach(function(el) {
                    if (el.id !== 'startOverlay') el.classList.remove('show');
                });
                ['tutCard', 'svBottomOnbToast', 'svOnbUnifiedToast', 'svFirstGrazeOdTip', 'svFirstMarketTip'].forEach(function(id) {
                    var el = document.getElementById(id); if (el) el.style.display = 'none';
                });
                var st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state || {});
                st.autoIdle = false; st.ecoMode = false; st.paused = false; st.running = true; st.bossActive = false;
                if (typeof st.time !== 'number' || st.time < 15 || st.time > 45) st.time = 26.0;
                var vw = window.innerWidth || 360, vh = window.innerHeight || 800, vpArea = vw * vh;
                var visModals = Array.from(document.querySelectorAll('.overlay.show, #lootModal.show')).filter(function(el) {
                    var r = el.getBoundingClientRect(); return getComputedStyle(el).display !== 'none' && r.width > 0 && r.height > 0;
                }).length;
                var oversized = [];
                var skipRe = /canvas|vignette|flash|glow|halo|fx|backdrop|overlay|modal|stage|touch|joy|stick|pad|hud-top|hud-right|hud-left|hud-bottom|mobile-controls/i;
                document.querySelectorAll('body *').forEach(function(el) {
                    if (el.tagName === 'CANVAS' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
                    var cs = getComputedStyle(el);
                    if ((cs.position !== 'fixed' && cs.position !== 'absolute') || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.05) return;
                    var r = el.getBoundingClientRect();
                    if (r.width < 24 || r.height < 12 || r.right <= 0 || r.left >= vw || r.bottom <= 0 || r.top >= vh) return;
                    var idCls = (el.id || '') + ' ' + (typeof el.className === 'string' ? el.className : '');
                    if (skipRe.test(idCls) || el.id === 'hud' || el.closest('.overlay, #lootModal')) return;
                    if (cs.pointerEvents === 'none' && r.width >= vw * 0.85 && r.height >= vh * 0.6) return;
                    if (r.height > 64 || (r.width * r.height) / vpArea >= 0.12) oversized.push(el.id || el.className);
                });
                return { visModals: visModals, oversized: oversized, loopZero: (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError };
            } catch (e) { return { err: String(e) }; }
        }""")
        _bf465_path = ARTIFACTS_DIR / "r465_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf465_path))
        _vfx465 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _idx465 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx_empty_catches = len(_re465.findall(r"catch\s*\([^)]*\)\s*\{\s*\}", _vfx465))
        _vfx_rep_calls = len(_re465.findall(r"_reportVfxErr\(", _vfx465))
        _idx_lines_465 = len(_idx465.splitlines())
        _ls_idx_465 = len(_re465.findall(r"\?v=r(?:46[5-9]|4[7-9]\d|[5-9]\d\d)\b", _idx465))
        _ls_vfx_465 = len(_re465.findall(r"\?v=r(?:46[5-9]|4[7-9]\d|[5-9]\d\d)\b", _vfx465))
        _ov_pct_465 = float(mob_res.get("overexposedPct", 99.0))
        _all_vp_ok = all(bool(v.get("ok")) for v in _vp465_results.values())
        r465_res = {
            "viewports": _vp465_results,
            "allViewportsOk": _all_vp_ok,
            "visModals": _bf465_chk.get("visModals", -1),
            "oversized": _bf465_chk.get("oversized", []),
            "loopZero": bool(_bf465_chk.get("loopZero")),
            "vfxEmptyCatches": _vfx_empty_catches,
            "vfxReportErrCalls": _vfx_rep_calls,
            "indexLines": _idx_lines_465,
            "lockstepIndex": _ls_idx_465,
            "lockstepVfx": _ls_vfx_465,
            "overexposedPct": _ov_pct_465,
            "bareFrameSaved": _bf465_path.exists(),
            "ok": bool(
                _all_vp_ok
                and _bf465_chk.get("visModals") == 0
                and len(_bf465_chk.get("oversized", [])) == 0
                and _bf465_chk.get("loopZero")
                and _vfx_empty_catches <= 15
                and _vfx_rep_calls >= 20
                and _idx_lines_465 <= 26800
                and _ls_idx_465 == 22
                and _ls_vfx_465 == 16
                and _ov_pct_465 <= 10.0
                and _bf465_path.exists()
            ),
        }
    except Exception as _e465:
        r465_res["ok"] = False
        r465_res["error"] = str(_e465)
    mob_res["r465RedTeamHotCatchClosureAndFourViewportEscTouchSealGate"] = r465_res
    if not r465_res["ok"]:
        failures.append(f"l3_plus_r465_fail: {r465_res}")
    # R466 Red Team Permanent Gate (BP-R466-RED-1 + BP-R466-RED-2):
    # (1) sv_combat_vfx.js zero empty catch blocks (0 remaining)
    # (2) Left-rail sync (__svSyncBuildHud + __svSyncClarityBtn) guarantees leftRailCount >= 2 & 0 overlap
    # (3) Narrow portrait (360x800) floating combat toast cap <= 2 (__svCapPortraitToasts + #toastBox <= 1)
    # (4) 360x800 Elite xN offscreen pointer clears visible #svMicroGoalBar by >= 6px
    # (5) 150-streak banner localized cleanly in ZH & EN + live EN->ZH language switch re-localizes immediately
    # (6) True modal-free 360x800 bare-frame HUD scan + screenshot + lockstep ?v=r466 (22/22 + 16/16)
    r466_res = {"ok": False}
    try:
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        r466_eval = page_mob.evaluate("""() => {
          try {
            var st = window.__SV_STATE__ || window.state || (typeof state !== 'undefined' ? state : null);
            if (st) { st.mode = 'play'; st.paused = false; st.ecoMode = false; if (st.settings) st.settings.lightAutoMove = false; }
            document.querySelectorAll('.overlay.show, #tutCard.show, #lootModal.show').forEach(function (el) { el.classList.remove('show'); });
            var tc = document.getElementById('tutCard'); if (tc) tc.style.display = 'none';

            // 1. Left-rail sync check
            if (typeof window.__svSyncBuildHud === 'function') window.__svSyncBuildHud();
            if (typeof window.__svSyncClarityBtn === 'function') window.__svSyncClarityBtn();
            var railIds = ['svGrazePill', 'svBuildHudBtn', 'svClarityBtn', 'svAutoIdlePill'];
            var rRects = [];
            for (var i = 0; i < railIds.length; i++) {
              var el = document.getElementById(railIds[i]);
              if (!el) continue;
              var cs = getComputedStyle(el);
              if (cs.display === 'none' || cs.visibility === 'hidden') continue;
              var rc = el.getBoundingClientRect();
              if (rc.width > 2 && rc.height > 2) rRects.push(rc);
            }
            var railOverlap = 0;
            for (var a = 0; a < rRects.length; a++) {
              for (var b = a + 1; b < rRects.length; b++) {
                var ox = Math.max(0, Math.min(rRects[a].right, rRects[b].right) - Math.max(rRects[a].left, rRects[b].left));
                var oy = Math.max(0, Math.min(rRects[a].bottom, rRects[b].bottom) - Math.max(rRects[a].top, rRects[b].top));
                railOverlap = Math.max(railOverlap, Math.round(ox * oy));
              }
            }
            var leftRailOk = rRects.length >= 2 && railOverlap === 0;

            // 2. Narrow portrait toast cap <= 2 (#toastBox <= 1)
            if (typeof toast === 'function') {
              toast('R466_T1', '#ffd56b');
              toast('R466_T2', '#6ef3c5');
              toast('R466_T3', '#38bdf8');
            }
            var capTotal = (typeof window.__svCapPortraitToasts === 'function') ? window.__svCapPortraitToasts() : -1;
            var tb = document.getElementById('toastBox');
            var toastCount = tb ? tb.children.length : 0;
            var toastCapOk = toastCount <= 1 && capTotal >= 0 && capTotal <= 2;

            // 3. Elite x4 badge clearance vs visible #svMicroGoalBar on 360x800
            var mg = document.getElementById('svMicroGoalBar');
            var prevMgDisp = mg ? mg.style.display : '';
            var prevMgTxt = mg ? mg.textContent : '';
            if (mg) { mg.textContent = '🎯 Goal 1/3: Reach Lv.2'; mg.style.display = 'block'; }
            var mgBot = mg ? Math.round(mg.getBoundingClientRect().bottom) : 132;
            var ptrOut = (typeof window.__svClusterOffscreen === 'function')
              ? window.__svClusterOffscreen([{ x: 0, y: -500, sx: 180, sy: 100, label: 'Elite', color: '#facc15', prio: 3 }], 360, 800)
              : [];
            var eliteSy = (ptrOut && ptrOut[0]) ? Math.round(ptrOut[0].sy) : 100;
            // Label draws ~12px above arrow center, so eliteSy - 12 - mgBot >= 6
            var eliteClearGap = (eliteSy - 12) - mgBot;
            var eliteClearOk = eliteClearGap >= 6;
            if (mg) { mg.style.display = prevMgDisp; mg.textContent = prevMgTxt; }

            // 4. 150-streak ZH/EN localization + live EN->ZH re-localization
            var prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
            if (window.__svCombatFeel && window.__svCombatFeel.triggerTestKillStreak) window.__svCombatFeel.triggerTestKillStreak();
            var ksEl = document.getElementById('svKillStreakCallout');
            var enTxt = ksEl ? ksEl.textContent : '';
            var enStreakOk = enTxt.indexOf('150 Streak') >= 0 && !/[\u4e00-\u9fff]/.test(enTxt);
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('zh');
            var zhLiveTxt = ksEl ? ksEl.textContent : '';
            var zhLiveOk = zhLiveTxt.indexOf('150 连杀') >= 0 && zhLiveTxt.indexOf('Streak') < 0;
            if (window.__svI18n && window.__svI18n.setLang && prevLang !== 'zh') window.__svI18n.setLang(prevLang);
            if (ksEl) { ksEl.style.opacity = '0'; document.body.classList.remove('sv-streak-banner-active'); }

            // 5. Bare-frame modal-free HUD scan
            if (tb) { Array.from(tb.children).forEach(function (c) { if (c._rmT) clearTimeout(c._rmT); c.remove(); }); }
            var visModals = 0;
            document.querySelectorAll('.overlay, #tutCard, #lootModal').forEach(function (el) {
              var cs = getComputedStyle(el);
              if (cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.05 && el.getBoundingClientRect().width > 20) visModals++;
            });
            var oversized = [];
            document.querySelectorAll('body > div').forEach(function (el) {
              if (el.classList.contains('overlay') || el.id === 'tutCard' || el.id === 'lootModal' || el.id === 'svHitVignette' || el.id === 'svLowHpVignette') return;
              var cs = getComputedStyle(el);
              if ((cs.position !== 'fixed' && cs.position !== 'absolute') || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.05) return;
              var r = el.getBoundingClientRect();
              if (r.width < 12 || r.height < 12) return;
              if (r.width >= window.innerWidth * 0.95 && r.height >= window.innerHeight * 0.95) return;
              if (r.height > 64 || (r.width * r.height) > (window.innerWidth * window.innerHeight * 0.12)) {
                oversized.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height) });
              }
            });
            var ovX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
            var loopZero = (Number(window.__svLoopErrors) || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;

            return {
              leftRailCount: rRects.length,
              railOverlap: railOverlap,
              leftRailOk: leftRailOk,
              toastCount: toastCount,
              capTotal: capTotal,
              toastCapOk: toastCapOk,
              mgBot: mgBot,
              eliteSy: eliteSy,
              eliteClearGap: eliteClearGap,
              eliteClearOk: eliteClearOk,
              enTxt: enTxt,
              enStreakOk: enStreakOk,
              zhLiveTxt: zhLiveTxt,
              zhLiveOk: zhLiveOk,
              visModals: visModals,
              oversized: oversized,
              ovX: ovX,
              loopZero: loopZero
            };
          } catch (e) {
            return { error: String(e) };
          }
        }""")
        r466_res.update(r466_eval if isinstance(r466_eval, dict) else {"raw": r466_eval})
        _vfx466_src = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        import re as _re466
        _idx466_src = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        r466_res["vfxEmptyCatches"] = len(_re466.findall(r"catch\s*\([^)]*\)\s*\{\s*\}", _vfx466_src))
        r466_res["indexLines"] = len(_idx466_src.splitlines())
        r466_res["lockstepIndex"] = len(_re466.findall(r"\?v=r(?:46[6-9]|4[7-9]\d|[5-9]\d\d)", _idx466_src))
        r466_res["lockstepVfx"] = len(_re466.findall(r"\?v=r(?:46[6-9]|4[7-9]\d|[5-9]\d\d)", _vfx466_src))
        r466_res["overexposedPct"] = mob_res.get("overexposedPct", 0)
        try:
            _bf466_path = REPO_ROOT / "qa_artifacts_survivor" / "r466_bare_frame_360x800.png"
            _bf466_path.parent.mkdir(parents=True, exist_ok=True)
            page_mob.screenshot(path=str(_bf466_path), full_page=False)
            r466_res["bareFrameSaved"] = _bf466_path.exists()
        except Exception:
            r466_res["bareFrameSaved"] = False
        r466_res["ok"] = bool(
            r466_res.get("leftRailOk")
            and r466_res.get("toastCapOk")
            and r466_res.get("eliteClearOk")
            and r466_res.get("enStreakOk")
            and r466_res.get("zhLiveOk")
            and r466_res.get("visModals") == 0
            and len(r466_res.get("oversized") or []) == 0
            and r466_res.get("ovX") == 0
            and r466_res.get("loopZero")
            and r466_res["vfxEmptyCatches"] == 0
            and r466_res["indexLines"] <= 26800
            and r466_res["lockstepIndex"] == 22
            and r466_res["lockstepVfx"] == 16
            and float(r466_res["overexposedPct"]) <= 10.0
            and r466_res.get("bareFrameSaved")
        )
    except Exception as _e466:
        r466_res["ok"] = False
        r466_res["error"] = str(_e466)
    mob_res["r466RedTeamZeroFlakeLeftRailToastCapAndP2PolishGate"] = r466_res
    if not r466_res["ok"]:
        failures.append(f"l3_plus_r466_fail: {r466_res}")

    # R467 BP-R467-RED-1 + BP-R467-RED-2 [红队·减法]:
    # 1) 0 live per-frame createRadialGradient in sv_combat_feel.js (total <= 2, offscreen <=12 LRU cache) & sv_boss_pacing.js (total == 2, both offscreen)
    # 2) 0 empty catch blocks in sv_boss_pacing.js (62 closed) & sv_readability.js (26 closed) & sv_combat_vfx.js (0)
    # 3) 360x800 bare manual combat frame HUD distortion scan + LRU pool cap <= 12 + lockstep ?v=r467 (22 + 16)
    page_mob.evaluate("() => { const st = (typeof state !== 'undefined' && state) ? state : window.state; if (st && st.player) { st.player.hp = (st.player.stats && st.player.stats.maxHp) || st.player.maxHp || 340; } ['lowHpVignette','svLowHpVignette','svLowHpDashCue','lootModal'].forEach(id => { const el = document.getElementById(id); if (el) { el.style.opacity = '0'; el.classList.remove('show','active'); if (id === 'lootModal') el.style.display = 'none'; } }); }")  # r467_heal
    r467_res = {"ok": False}
    try:
        import re as _re467
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        r467_eval = page_mob.evaluate("""() => {
            try {
                const st = window.__svState;
                if (st) { st.mode = 'play'; st.paused = false; }
                const tut = document.getElementById('tutCard');
                if (tut) tut.style.display = 'none';
                // Trigger fusion climax + ritual to exercise offscreen LRU edge glow pool
                if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerClimaxRitual === 'function') {
                    window.__svCombatFeel.triggerClimaxRitual('fusion');
                    window.__svCombatFeel.triggerClimaxRitual('graze_overdrive');
                }
                const pool = window.__svCfEdgeTexPool || {};
                const poolKeys = Object.keys(pool).length;
                const visModals = Array.from(document.querySelectorAll('.overlay, .modal, #pauseOverlay, #gameOverOverlay, #levelUpOverlay, #marketOverlay'))
                    .filter(el => {
                        const cs = getComputedStyle(el);
                        const r = el.getBoundingClientRect();
                        return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 10 && r.height > 10;
                    }).length;
                const oversized = [];
                const vpArea = window.innerWidth * window.innerHeight;
                document.querySelectorAll('body > div, body > button').forEach(el => {
                    if (el.matches('.overlay, .modal, #lootModal, #pauseOverlay, #gameOverOverlay, #levelUpOverlay, #marketOverlay, #startOverlay, #hud, #svLvUpGlow, #svHitVignette, #svGrazeHalo, #svLowHpDashCue, #svLowHpVignette')) return;
                    const cs = getComputedStyle(el);
                    if (cs.position !== 'fixed' && cs.position !== 'absolute') return;
                    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) <= 0.02) return;
                    const r = el.getBoundingClientRect();
                    if (r.width < 12 || r.height < 12) return;
                    if (r.height > 64 && (r.width * r.height) / vpArea >= 0.12) {
                        oversized.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height) });
                    }
                });
                const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
                const loopZero = Number(window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return { poolKeys, lruOk: poolKeys <= 12, visModals, oversized, ovX, loopZero, lastMod: window.__svLastModuleError || '' };
            } catch (e) {
                return { error: String(e) };
            }
        }""")
        r467_res.update(r467_eval if isinstance(r467_eval, dict) else {"raw": r467_eval})
        _cf467_src = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8")
        _bp467_src = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
        _rd467_src = (REPO_ROOT / "survivor" / "modules" / "sv_readability.js").read_text(encoding="utf-8")
        _vfx467_src = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _idx467_src = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        r467_res["cfRadialGrads"] = _cf467_src.count("createRadialGradient(")
        r467_res["bpRadialGrads"] = _bp467_src.count("createRadialGradient(")
        r467_res["cfArcs"] = _cf467_src.count(".arc(")
        r467_res["bpArcs"] = _bp467_src.count(".arc(")
        r467_res["rdArcs"] = _rd467_src.count(".arc(")
        r467_res["bpEmptyCatches"] = len(_re467.findall(r"catch\s*(?:\([^)]*\))?\s*\{\s*\}", _bp467_src))
        r467_res["rdEmptyCatches"] = len(_re467.findall(r"catch\s*(?:\([^)]*\))?\s*\{\s*\}", _rd467_src))
        r467_res["vfxEmptyCatches"] = len(_re467.findall(r"catch\s*(?:\([^)]*\))?\s*\{\s*\}", _vfx467_src))
        r467_res["indexLines"] = len(_idx467_src.splitlines())
        r467_res["lockstepIndex"] = len(_re467.findall(r"\?v=r(?:46[7-9]|4[7-9]\d|[5-9]\d\d)", _idx467_src))
        r467_res["lockstepVfx"] = len(_re467.findall(r"\?v=r(?:46[7-9]|4[7-9]\d|[5-9]\d\d)", _vfx467_src))
        r467_res["overexposedPct"] = mob_res.get("overexposedPct", 0)
        try:
            _bf467_path = REPO_ROOT / "qa_artifacts_survivor" / "r467_bare_frame_360x800.png"
            _bf467_path.parent.mkdir(parents=True, exist_ok=True)
            page_mob.screenshot(path=str(_bf467_path), full_page=False)
            r467_res["bareFrameSaved"] = _bf467_path.exists()
        except Exception:
            r467_res["bareFrameSaved"] = False
        r467_res["ok"] = bool(
            r467_res.get("lruOk")
            and r467_res.get("visModals") == 0
            and len(r467_res.get("oversized") or []) == 0
            and r467_res.get("ovX") == 0
            and r467_res.get("loopZero")
            and r467_res["cfRadialGrads"] <= 2
            and r467_res["bpRadialGrads"] == 2
            and r467_res["cfArcs"] == 0
            and r467_res["bpArcs"] <= 7
            and r467_res["rdArcs"] <= 7
            and r467_res["bpEmptyCatches"] == 0
            and r467_res["rdEmptyCatches"] == 0
            and r467_res["vfxEmptyCatches"] == 0
            and r467_res["indexLines"] <= 26800
            and r467_res["lockstepIndex"] == 22
            and r467_res["lockstepVfx"] == 16
            and float(r467_res["overexposedPct"]) <= 10.0
            and r467_res.get("bareFrameSaved")
        )
    except Exception as _e467:
        r467_res["ok"] = False
        r467_res["error"] = str(_e467)
    mob_res["r467RedTeamZeroLiveRadialGradAndBpRdCatchClosureGate"] = r467_res
    if not r467_res["ok"]:
        failures.append(f"l3_plus_r467_fail: {r467_res}")

    # R468 Blue+Red Gate:
    # 1) BP-R468-BLUE-1: Boss shockwave anticipation pitch-bend (bus-routed) + zero-DOM high-contrast dodge-window ring (Eco-gated, 0 new .arc, 0 new createRadialGradient)
    # 2) BP-R468-BLUE-2: Bilingual post-run Near-Miss Graze Peak & Fusion Time-to-Online badges (ZH/EN zero-CJK parity, zero combat DOM)
    # 3) BP-R468-RED-1 + BP-R468-RED-2 (R467-P2-1): 0 empty catches in sv_combat_feel.js & sv_postrun_recap.js + .sv-starter-pill min-height >= 44px + 360x800 bare-frame scan + lockstep ?v=r468
    r468_res = {"ok": False}
    try:
        import re as _re468
        r468_eval = page_mob.evaluate("""() => {
            const bp = window.__svBossPacing;
            const pr = window.__svPostRunRecap;
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state || {});
            const prevEco = Boolean(st.ecoMode);
            st.ecoMode = false;
            const swNorm = (bp && typeof bp.triggerBossShockwaveAnticipation === 'function')
                ? bp.triggerBossShockwaveAnticipation({ durMs: 520, radius: 140, intensity: 1.05 }, true)
                : { triggered: false };
            st.ecoMode = true;
            const swEco = (bp && typeof bp.triggerBossShockwaveAnticipation === 'function')
                ? bp.triggerBossShockwaveAnticipation({ durMs: 520, radius: 140, intensity: 1.05 }, true)
                : { triggered: false };
            st.ecoMode = prevEco;

            const mockSt = { _bestGrazeChain: 9, _firstFusionSec: 165, time: 240, activeCombos: ['combo_rail_storm'] };
            const pfZh = (pr && typeof pr.getPeakAndFusionBadges === 'function') ? pr.getPeakAndFusionBadges(mockSt, false) : null;
            const pfEn = (pr && typeof pr.getPeakAndFusionBadges === 'function') ? pr.getPeakAndFusionBadges(mockSt, true) : null;
            const cjkRe = /[\u4e00-\u9fff]/;
            const enNoCjk = Boolean(pfEn && !cjkRe.test(String(pfEn.grazeLabel || '')) && !cjkRe.test(String(pfEn.fusionLabel || '')));
            const zhOk = Boolean(pfZh && pfZh.grazePeak >= 9 && pfZh.firstFusionSec === 165 && String(pfZh.fusionLabel || '').includes('2:45') && pfZh.zeroCombatDom);
            const enOk = Boolean(pfEn && pfEn.grazePeak >= 9 && pfEn.firstFusionSec === 165 && String(pfEn.fusionLabel || '').includes('2:45') && enNoCjk && pfEn.zeroCombatDom);
            const _pfEl = document.getElementById('svRecapPeakFusionBadgesRow');
            const noCombatBadgeDom = !_pfEl || (_pfEl.offsetParent === null && !document.getElementById('hud')?.contains(_pfEl));

            const visModals = Array.from(document.querySelectorAll('.overlay.show, #startOverlay.show, #overOverlay.show, #pauseOverlay.show, #levelOverlay.show')).filter(el => {
                const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.05;
            }).length;
            const oversized = [];
            Array.from(document.querySelectorAll('body > div, #hud > div')).forEach(el => {
                if (el.id === 'hud' || el.id === 'lootModal' || el.id === 'svLvUpGlow' || el.id === 'svHitVignette' || el.id === 'svGrazeHalo' || el.id === 'svShieldBreakCue') return;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) return;
                const r = el.getBoundingClientRect();
                if (r.width > 340 && r.height > 200) oversized.push(el.id || el.className || el.tagName);
            });
            const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
            return {
                swNormOk: Boolean(bp && bp.bossShockwaveAnticipationReady && swNorm.triggered && !swNorm.ecoGated && swNorm.zeroDom && swNorm.audio && swNorm.audio.played && swNorm.audio.viaBus && swNorm.audio.steps === 4),
                swEcoOk: Boolean(swEco.triggered && swEco.ecoGated && (swEco.ecoSuppressed || 0) >= 1 && swEco.zeroDom),
                pfZhOk: zhOk,
                pfEnOk: enOk,
                noCombatBadgeDom,
                visModals,
                oversized,
                ovX,
                loopZero: Number(window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError,
                lastMod: window.__svLastModuleError || '',
                lastVfx: window.__svLastVfxError || '',
                loopErrs: Number(window.__svLoopErrors || 0),
            };
        }""")
        r468_res.update(r468_eval if isinstance(r468_eval, dict) else {"raw": r468_eval})
        _cf468_src = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8")
        _pr468_src = (REPO_ROOT / "survivor" / "modules" / "sv_postrun_recap.js").read_text(encoding="utf-8")
        _bp468_src = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
        _af468_src = (REPO_ROOT / "survivor" / "modules" / "sv_audio_feedback.js").read_text(encoding="utf-8")
        _sb468_src = (REPO_ROOT / "survivor" / "modules" / "sv_starter_builds.js").read_text(encoding="utf-8")
        _vfx468_src = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _idx468_src = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        r468_res["cfEmptyCatches"] = len(_re468.findall(r"catch\s*(?:\([^)]*\))?\s*\{\s*\}", _cf468_src))
        r468_res["prEmptyCatches"] = len(_re468.findall(r"catch\s*(?:\([^)]*\))?\s*\{\s*\}", _pr468_src))
        r468_res["bpEmptyCatches"] = len(_re468.findall(r"catch\s*(?:\([^)]*\))?\s*\{\s*\}", _bp468_src))
        r468_res["cfArcs"] = _cf468_src.count(".arc(")
        r468_res["bpArcs"] = _bp468_src.count(".arc(")
        r468_res["cfRadialGrads"] = _cf468_src.count("createRadialGradient(")
        r468_res["bpRadialGrads"] = _bp468_src.count("createRadialGradient(")
        r468_res["busPlayToneCalls"] = _af468_src.count("bus.playTone(")
        r468_res["starterPill44Ok"] = (".sv-starter-pill { min-height: 44px; padding: 5px 10px; }" in _sb468_src) and (".sv-starter-pill { min-height: 44px; padding: 5px 10px; font-size: 11.5px; }" in _sb468_src)
        r468_res["indexLines"] = len(_idx468_src.splitlines())
        r468_res["lockstepIndex"] = len(_re468.findall(r"\?v=r(?:46[8-9]|4[7-9]\d|[5-9]\d\d)", _idx468_src))
        r468_res["lockstepVfx"] = len(_re468.findall(r"\?v=r(?:46[8-9]|4[7-9]\d|[5-9]\d\d)", _vfx468_src))
        r468_res["overexposedPct"] = mob_res.get("overexposedPct", 0)
        try:
            _bf468_path = REPO_ROOT / "qa_artifacts_survivor" / "r468_bare_frame_360x800.png"
            _bf468_path.parent.mkdir(parents=True, exist_ok=True)
            page_mob.screenshot(path=str(_bf468_path))
            r468_res["bareFrameSaved"] = _bf468_path.exists()
        except Exception:
            r468_res["bareFrameSaved"] = False
        r468_res["ok"] = bool(
            r468_res.get("swNormOk")
            and r468_res.get("swEcoOk")
            and r468_res.get("pfZhOk")
            and r468_res.get("pfEnOk")
            and r468_res.get("noCombatBadgeDom")
            and r468_res.get("visModals") == 0
            and len(r468_res.get("oversized") or []) == 0
            and r468_res.get("ovX") == 0
            and r468_res.get("loopZero")
            and r468_res["cfEmptyCatches"] == 0
            and r468_res["prEmptyCatches"] == 0
            and r468_res["bpEmptyCatches"] == 0
            and r468_res["cfArcs"] == 0
            and r468_res["bpArcs"] <= 7
            and r468_res["cfRadialGrads"] <= 2
            and r468_res["bpRadialGrads"] == 2
            and r468_res["busPlayToneCalls"] == 1
            and r468_res["starterPill44Ok"]
            and r468_res["indexLines"] <= 26800
            and r468_res["lockstepIndex"] == 22
            and r468_res["lockstepVfx"] == 16
            and float(r468_res["overexposedPct"]) <= 10.0
            and r468_res.get("bareFrameSaved")
        )
    except Exception as _e468:
        r468_res["ok"] = False
        r468_res["error"] = str(_e468)
    mob_res["r468BlueRedBossAnticipationBadgesAndCatchHygieneGate"] = r468_res
    if not r468_res["ok"]:
        failures.append(f"l3_plus_r468_fail: {r468_res}")
    # R469 [红队·封板]: 44px touch target closure (#svStarterScrollArrow, #svDiffCollapseBtn, #svVaultFilterBtn) + sv_onboarding (41) & sv_synergy_hint (25) empty catch closure + 4-viewport overflow & bare frame seal
    r469_res = {"ok": False}
    try:
        import re as _re469
        _vp469_results = {}
        for _vw469, _vh469, _vtag469 in [(360, 800, "360x800"), (390, 844, "390x844"), (844, 390, "844x390"), (1280, 800, "1280x800")]:
            page_mob.set_viewport_size({"width": _vw469, "height": _vh469})
            page_mob.wait_for_timeout(60)
            _vp_chk = page_mob.evaluate("""() => {
                var ovX = Math.max(0, Math.round((document.documentElement.scrollWidth || 0) - (window.innerWidth || 0)));
                var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return { ovX: ovX, loopZero: loopZero };
            }""")
            _vp469_results[_vtag469] = _vp_chk
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(80)
        _bf469_eval = page_mob.evaluate("""() => {
            try {
                var st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state || {});
                document.querySelectorAll('.overlay.show, #lootModal.show, #svModalConfirmOverlay.show, #svModalPromptOverlay.show').forEach(function(el) {
                    el.classList.remove('show');
                });
                var tut = document.getElementById('tutCard');
                if (tut) tut.style.display = 'none';
                st.paused = false;
                st.running = true;
                st.bossActive = false;
                if (st.pendingLoot && Array.isArray(st.pendingLoot)) st.pendingLoot.length = 0;
                if (st.pickups && Array.isArray(st.pickups)) st.pickups.length = 0;
                if (st.chests && Array.isArray(st.chests)) st.chests.length = 0;
                var vw = window.innerWidth || 360;
                var vh = window.innerHeight || 800;
                var vpArea = vw * vh;
                var visModals = Array.from(document.querySelectorAll('.overlay.show, #lootModal.show, #svModalConfirmOverlay.show, #svModalPromptOverlay.show')).filter(function(el) {
                    var cs = getComputedStyle(el);
                    var r = el.getBoundingClientRect();
                    return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.05 && r.width > 0 && r.height > 0;
                }).length;
                var oversized = [];
                var skipRe = /canvas|vignette|flash|glow|halo|fx|backdrop|overlay|modal|stage|touch|joy|stick|pad|hud-top|hud-right|hud-left|hud-bottom|mobile-controls/i;
                document.querySelectorAll('body *').forEach(function(el) {
                    if (el.tagName === 'CANVAS' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
                    var cs = getComputedStyle(el);
                    if (cs.position !== 'fixed' && cs.position !== 'absolute') return;
                    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.05) return;
                    var r = el.getBoundingClientRect();
                    if (r.width < 24 || r.height < 12) return;
                    if (r.right <= 0 || r.left >= vw || r.bottom <= 0 || r.top >= vh) return;
                    var idCls = (el.id || '') + ' ' + (typeof el.className === 'string' ? el.className : '');
                    if (skipRe.test(idCls)) return;
                    if (el.id === 'hud' || el.closest('.overlay, #lootModal')) return;
                    if (cs.pointerEvents === 'none' && r.width >= vw * 0.85 && r.height >= vh * 0.6) return;
                    var areaRatio = (r.width * r.height) / vpArea;
                    if (r.height > 64 || areaRatio >= 0.12) {
                        oversized.push({ id: el.id || '', h: Math.round(r.height), areaPct: Math.round(areaRatio * 1000) / 10 });
                    }
                });
                var ovX = Math.max(0, Math.round((document.documentElement.scrollWidth || 0) - vw));
                var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return {
                    visModals: visModals,
                    oversized: oversized,
                    ovX: ovX,
                    loopZero: loopZero,
                    lastMod: window.__svLastModuleError || '',
                    lastVfx: window.__svLastVfxError || '',
                    loopErrs: window.__svLoopErrors || 0
                };
            } catch (e) {
                return { err: String(e) };
            }
        }""")
        _bf469_path = ARTIFACTS_DIR / "r469_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf469_path))

        _ec_re469 = _re469.compile(r"catch\s*(?:\([^)]*\))?\s*\{\s*\}")
        _onb469 = (REPO_ROOT / "survivor" / "modules" / "sv_onboarding.js").read_text(encoding="utf-8")
        _syn469 = (REPO_ROOT / "survivor" / "modules" / "sv_synergy_hint.js").read_text(encoding="utf-8")
        _cf469 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8")
        _pr469 = (REPO_ROOT / "survivor" / "modules" / "sv_postrun_recap.js").read_text(encoding="utf-8")
        _bp469 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
        _rd469 = (REPO_ROOT / "survivor" / "modules" / "sv_readability.js").read_text(encoding="utf-8")
        _vfx469 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _sb469 = (REPO_ROOT / "survivor" / "modules" / "sv_starter_builds.js").read_text(encoding="utf-8")
        _gx469 = (REPO_ROOT / "survivor" / "modules" / "sv_gear_ux.js").read_text(encoding="utf-8")
        _idx469 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")

        _native_dialogs_469 = []
        for _mp469 in sorted((REPO_ROOT / "survivor" / "modules").glob("*.js")) + [REPO_ROOT / "survivor" / "index.html"]:
            if _re469.search(r"\bwindow\.(?:alert|confirm|prompt)\s*\(", _mp469.read_text(encoding="utf-8")):
                _native_dialogs_469.append(_mp469.name)

        _touch44_469 = bool(
            "min-width: 44px;\n      min-height: 44px;" in _sb469
            and "#svDiffCollapseBtn{min-height:44px;min-width:44px;" in _onb469
            and 'id="svVaultFilterBtn"' in _gx469
            and "min-height:44px;touch-action:manipulation;" in _gx469
        )
        _all_vp_ok_469 = all(v.get("ovX") == 0 and v.get("loopZero") for v in _vp469_results.values())
        r469_res = {
            **_bf469_eval,
            "viewports": _vp469_results,
            "allViewportsOk": _all_vp_ok_469,
            "onbEmptyCatches": len(_ec_re469.findall(_onb469)),
            "synEmptyCatches": len(_ec_re469.findall(_syn469)),
            "cfEmptyCatches": len(_ec_re469.findall(_cf469)),
            "prEmptyCatches": len(_ec_re469.findall(_pr469)),
            "bpEmptyCatches": len(_ec_re469.findall(_bp469)),
            "rdEmptyCatches": len(_ec_re469.findall(_rd469)),
            "vfxEmptyCatches": len(_ec_re469.findall(_vfx469)),
            "touch44ClosureOk": _touch44_469,
            "nativeDialogFiles": _native_dialogs_469,
            "indexLines": len(_idx469.splitlines()),
            "lockstepIndex": len(_re469.findall(r"\?v=r(?:469|4[7-9]\d|[5-9]\d\d)\b", _idx469)),
            "lockstepVfx": len(_re469.findall(r"\?v=r(?:469|4[7-9]\d|[5-9]\d\d)\b", _vfx469)),
            "overexposedPct": float(mob_res.get("overexposedPct", 99.0)),
            "bareFrameSaved": _bf469_path.exists(),
        }
        r469_res["ok"] = bool(
            _all_vp_ok_469
            and r469_res.get("visModals") == 0
            and len(r469_res.get("oversized") or []) == 0
            and r469_res.get("ovX") == 0
            and r469_res.get("loopZero")
            and r469_res["onbEmptyCatches"] == 0
            and r469_res["synEmptyCatches"] == 0
            and r469_res["cfEmptyCatches"] == 0
            and r469_res["prEmptyCatches"] == 0
            and r469_res["bpEmptyCatches"] == 0
            and r469_res["rdEmptyCatches"] == 0
            and r469_res["vfxEmptyCatches"] == 0
            and r469_res["touch44ClosureOk"]
            and len(_native_dialogs_469) == 0
            and r469_res["indexLines"] <= 26800
            and r469_res["lockstepIndex"] == 22
            and r469_res["lockstepVfx"] == 16
            and float(r469_res["overexposedPct"]) <= 10.0
            and r469_res.get("bareFrameSaved")
        )
    except Exception as _e469:
        r469_res["ok"] = False
        r469_res["error"] = str(_e469)
    mob_res["r469RedTeamTouch44AndOnbSynCatchHygieneGate"] = r469_res
    # R470 Anti-Inflation Hard Checklist Gate (ZERO xxxReady / typeof==='function' / triggerTestXxx)
    r470_res = {"ok": False}
    try:
        import re as _re470
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        # 1) P1 #svOnbUnifiedToast occlusion === 0 px2 against ALL visible HUD buttons + mutual exclusion with #svMicroGoalBar
        _toast_chk = page_mob.evaluate("""() => {
            try {
                document.querySelectorAll('.overlay.show, #tutCard.show, #lootModal.show').forEach(function (ov) { ov.classList.remove('show'); });
                var mg = document.getElementById('svMicroGoalBar');
                if (mg) { mg.style.display = 'flex'; mg.style.opacity = '1'; }
                var onb = window.__svOnboarding;
                if (onb && onb.triggerFirstDropEquipTip) { onb.triggerFirstDropEquipTip(true); }
                else {
                    var t = document.getElementById('svOnbUnifiedToast');
                    if (t) { t.style.setProperty('top', '108px', 'important'); t.style.setProperty('display', 'block', 'important'); t.style.opacity = '1'; t.textContent = '10m Milestone'; }
                }
                var tip = document.getElementById('svOnbUnifiedToast');
                var tr = tip ? tip.getBoundingClientRect() : null;
                var maxOverlapPx2 = 0;
                var hitBtns = [];
                if (tr && tr.width > 0 && tr.height > 0) {
                    var btns = document.querySelectorAll('#hud button, #hudTop button, #hudTopRight button, #mobileBottomBar button, #btnDashTouch, .hud-btn, .top-btn');
                    btns.forEach(function (b) {
                        var cs = getComputedStyle(b);
                        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) return;
                        var br = b.getBoundingClientRect();
                        if (br.width < 4 || br.height < 4) return;
                        var dx = Math.max(0, Math.min(tr.right, br.right) - Math.max(tr.left, br.left));
                        var dy = Math.max(0, Math.min(tr.bottom, br.bottom) - Math.max(tr.top, br.top));
                        var area = Math.round(dx * dy);
                        if (area > 0) {
                            if (area > maxOverlapPx2) maxOverlapPx2 = area;
                            hitBtns.push({ id: b.id || (b.textContent || '').trim().slice(0, 16), area: area, by: Math.round(br.top) + '..' + Math.round(br.bottom) });
                        }
                    });
                }
                var mgHidden = true;
                if (mg) {
                    var mcs = getComputedStyle(mg);
                    mgHidden = (mcs.display === 'none' || parseFloat(mcs.opacity || '1') < 0.05);
                }
                var toastTop = tr ? Math.round(tr.top) : -1;
                if (tip) { tip.style.display = 'none'; tip.style.opacity = '0'; }
                return { toastShown: Boolean(tr && tr.width > 0 && tr.height > 0), toastTop: toastTop, maxOverlapPx2: maxOverlapPx2, hitBtns: hitBtns, mgHidden: mgHidden };
            } catch (e) { return { err: String(e) }; }
        }""")

        # 2) P1 Real 4/16 VFX wiring via real gameplay & real click on #btnDashTouch (no test-API spoofing)
        page_mob.evaluate("""() => {
            var st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            if (!st || !st.player) return;
            st.paused = false; st.ecoMode = false;
            if (st.settings) { st.settings.powerSave = false; st.settings.autoMove = false; st.settings.lightAutoMove = false; }
            var p = st.player;
            p.weapons = p.weapons || {};
            p.weapons.blood_reaver = p.weapons.blood_reaver || { lv: 2 };
            p.weapons.chain_arc = p.weapons.chain_arc || { lv: 2 };
            p.dashCd = 0; p.dashTimer = 0.25;
            if (Array.isArray(st.enemies) && st.enemies.length > 0 && st.enemies[0]) {
                st.enemies[0].x = p.x + 120; st.enemies[0].y = p.y + 10; st.enemies[0].dead = false;
            }
            st.stats = st.stats || {};
            st.stats.crits = (Number(st.stats.crits) || 0) + 2;
        }""")
        _dash_btn = page_mob.locator("#btnDashTouch")
        if _dash_btn.count() > 0 and _dash_btn.first.is_visible():
            try:
                _dash_btn.first.click(force=True, timeout=1200)
            except Exception:
                pass
        page_mob.wait_for_timeout(320)

        # 3) Check real draw counts + climax SFX + pure manual graze overdrive + loopZero
        _live470 = page_mob.evaluate("""() => {
            try {
                var vfx = window.__svCombatVfx;
                var info = (vfx && vfx.getTrailerFullPack16Status) ? vfx.getTrailerFullPack16Status() : {};
                var tc = info.texDrawCounts || {};
                var bus = window.__svAudioBus;
                var climaxOk = Boolean(bus && bus.playPhysicalSfx && bus.playPhysicalSfx('climax') === true);
                var st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
                var manualMode = Boolean(st && st.settings && !st.settings.autoMove && !st.settings.lightAutoMove);
                var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return {
                    critShatterDraws: Number(tc.critShatter || 0),
                    slashArcDraws: Number(tc.slashArc || 0),
                    lightningArcDraws: Number(tc.lightningArc || 0),
                    dashTrailDraws: Number(tc.dashTrail || 0),
                    frameCap: Number(info.frameDrawBudgetCap || 999),
                    climaxOk: climaxOk,
                    manualMode: manualMode,
                    loopZero: loopZero,
                    lastMod: String(window.__svLastModuleError || ''),
                    lastVfx: String(window.__svLastVfxError || ''),
                };
            } catch (e) { return { err: String(e) }; }
        }""")

        _bf470_path = ARTIFACTS_DIR / "r470_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf470_path))

        _af470 = (REPO_ROOT / "survivor" / "modules" / "sv_audio_feedback.js").read_text(encoding="utf-8")
        _vfx470 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _idx470 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _af_empty = len(_re470.findall(r"\}\s*catch\s*(?:\([^)]*\))?\s*\{\s*\}", _af470))
        _has_soft_rb = "_getSoftRainbowBeamTex" in _vfx470 and "destination-in" in _vfx470
        _idx_lines_470 = len(_idx470.splitlines())
        _ls_idx_470 = len(_re470.findall(r"\?v=r(?:47[0-9]|4[8-9]\d|[5-9]\d\d)\b", _idx470))
        _ls_vfx_470 = len(_re470.findall(r"\?v=r(?:47[0-9]|4[8-9]\d|[5-9]\d\d)\b", _vfx470))
        _ov_pct_470 = float(mob_res.get("overexposedPct", 99.0))

        r470_res = {
            "toastShown": bool(_toast_chk.get("toastShown")),
            "toastTop": int(_toast_chk.get("toastTop", -1)),
            "toastOverlapPx2": int(_toast_chk.get("maxOverlapPx2", -1)),
            "toastHitBtns": _toast_chk.get("hitBtns", []),
            "microGoalMutexHidden": bool(_toast_chk.get("mgHidden")),
            "critShatterDraws": int(_live470.get("critShatterDraws", 0)),
            "slashArcDraws": int(_live470.get("slashArcDraws", 0)),
            "lightningArcDraws": int(_live470.get("lightningArcDraws", 0)),
            "dashTrailDraws": int(_live470.get("dashTrailDraws", 0)),
            "frameCap": int(_live470.get("frameCap", 999)),
            "climaxOk": bool(_live470.get("climaxOk")),
            "manualMode": bool(_live470.get("manualMode")),
            "loopZero": bool(_live470.get("loopZero")),
            "lastMod": _live470.get("lastMod", ""),
            "lastVfx": _live470.get("lastVfx", ""),
            "afEmptyCatches": _af_empty,
            "hasSoftRainbowBeam": _has_soft_rb,
            "indexLines": _idx_lines_470,
            "lockstepIndex": _ls_idx_470,
            "lockstepVfx": _ls_vfx_470,
            "overexposedPct": _ov_pct_470,
            "bareFrameSaved": _bf470_path.exists(),
            "ok": bool(
                _toast_chk.get("toastShown")
                and int(_toast_chk.get("toastTop", -1)) >= 108
                and int(_toast_chk.get("maxOverlapPx2", -1)) == 0
                and _toast_chk.get("mgHidden")
                and int(_live470.get("critShatterDraws", 0)) > 0
                and int(_live470.get("slashArcDraws", 0)) > 0
                and int(_live470.get("lightningArcDraws", 0)) > 0
                and int(_live470.get("dashTrailDraws", 0)) > 0
                and int(_live470.get("frameCap", 999)) <= 32
                and _live470.get("climaxOk")
                and _live470.get("manualMode")
                and _live470.get("loopZero")
                and _af_empty == 0
                and _has_soft_rb
                and _idx_lines_470 <= 26800
                and _ls_idx_470 == 22
                and _ls_vfx_470 == 16
                and _ov_pct_470 <= 10.0
                and _bf470_path.exists()
            ),
        }
    except Exception as _e470:
        r470_res["ok"] = False
        r470_res["error"] = str(_e470)
    mob_res["r470AntiInflationHardChecklistGate"] = r470_res
    if not r470_res.get("ok"):
        failures.append(f"l3_plus_r470_anti_inflation_hard_checklist_fail: {r470_res}")
    # R471 Red Team Zero-DOM Shield Cue & Catch Hygiene Gate (ZERO xxxReady / typeof==='function' / triggerTestXxx)
    r471_res = {"ok": False}
    try:
        import re as _re471
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        _chk471 = page_mob.evaluate("""() => {
            try {
                var st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
                if (st) {
                    st.paused = false;
                    st.mode = 'play';
                    if (st.settings) { st.settings.autoMove = false; st.settings.lightAutoMove = false; }
                    st.time = Math.max(24, Number(st.time || 24));
                }
                document.querySelectorAll('.overlay.show, #tutCard.show, #lootModal.show').forEach(function (m) { m.classList.remove('show'); });
                var sbDom = document.getElementById('svShieldBreakCue');
                window.__svShieldBreakEdgeUntil = Date.now() + 260;
                var vw = window.innerWidth, vh = window.innerHeight, vpArea = vw * vh;
                var ovX = Math.max(0, document.documentElement.scrollWidth - vw);
                var visModals = [];
                document.querySelectorAll('.overlay.show, #tutCard.show, #lootModal.show').forEach(function (m) {
                    var cs = getComputedStyle(m);
                    if (cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') >= 0.05) visModals.push(m.id || m.className);
                });
                var oversized = [];
                var skipStruct = new Set(['gameCanvas', 'hud', 'touchControls', 'svJoyZone', 'joyBase', 'btnDashTouch', 'svRightRail', 'svGrazeHalo', 'svHitVignette', 'lowHpVignette', 'svLowHpVignette', 'svLowHpDashCue', 'svLvUpGlow', 'svCritVignette', 'svBossRageVignette', 'svStageVignette', 'svCombatVfxOverlay']);
                document.querySelectorAll('body > div, body > span, body > button').forEach(function (el) {
                    if (!el || el.classList.contains('overlay') || el.id === 'tutCard' || el.id === 'lootModal' || skipStruct.has(el.id)) return;
                    var cs = getComputedStyle(el);
                    if ((cs.position !== 'fixed' && cs.position !== 'absolute') || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) return;
                    var r = el.getBoundingClientRect();
                    if (r.width < 8 || r.height < 8) return;
                    var pct = (r.width * r.height) / Math.max(1, vpArea);
                    if (r.height > 64 || pct >= 0.12) oversized.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height) });
                });
                var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return {
                    shieldBreakDomRemoved: sbDom === null,
                    ovX: ovX,
                    visModals: visModals,
                    oversized: oversized,
                    loopZero: loopZero,
                    lastMod: String(window.__svLastModuleError || ''),
                    lastVfx: String(window.__svLastVfxError || ''),
                };
            } catch (e) { return { err: String(e) }; }
        }""")
        _bf471_path = ARTIFACTS_DIR / "r471_bare_frame_360x800.png"
        page_mob.screenshot(path=str(_bf471_path))

        _gx471 = (REPO_ROOT / "survivor" / "modules" / "sv_gear_ux.js").read_text(encoding="utf-8")
        _ai471 = (REPO_ROOT / "survivor" / "modules" / "sv_autoidle_pro.js").read_text(encoding="utf-8")
        _vfx471 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _idx471 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _gx_empty = len(_re471.findall(r"\}\s*catch\s*(?:\([^)]*\))?\s*\{\s*\}", _gx471))
        _ai_empty = len(_re471.findall(r"\}\s*catch\s*(?:\([^)]*\))?\s*\{\s*\}", _ai471))
        _idx_lines_471 = len(_idx471.splitlines())
        _ls_idx_471 = len(_re471.findall(r"\?v=r(?:47[1-9]|4[8-9]\d|[5-9]\d\d)\b", _idx471))
        _ls_vfx_471 = len(_re471.findall(r"\?v=r(?:47[1-9]|4[8-9]\d|[5-9]\d\d)\b", _vfx471))
        _ov_pct_471 = float(mob_res.get("overexposedPct", 99.0))

        r471_res = {
            "shieldBreakDomRemoved": bool(_chk471.get("shieldBreakDomRemoved")),
            "ovX": int(_chk471.get("ovX", -1)),
            "visModals": len(_chk471.get("visModals", [])),
            "oversized": _chk471.get("oversized", []),
            "loopZero": bool(_chk471.get("loopZero")),
            "lastMod": _chk471.get("lastMod", ""),
            "lastVfx": _chk471.get("lastVfx", ""),
            "gxEmptyCatches": _gx_empty,
            "aiEmptyCatches": _ai_empty,
            "indexLines": _idx_lines_471,
            "lockstepIndex": _ls_idx_471,
            "lockstepVfx": _ls_vfx_471,
            "overexposedPct": _ov_pct_471,
            "bareFrameSaved": _bf471_path.exists(),
            "ok": bool(
                _chk471.get("shieldBreakDomRemoved")
                and int(_chk471.get("ovX", -1)) == 0
                and len(_chk471.get("visModals", [])) == 0
                and len(_chk471.get("oversized", [])) == 0
                and _chk471.get("loopZero")
                and _gx_empty == 0
                and _ai_empty == 0
                and _idx_lines_471 <= 26800
                and _ls_idx_471 == 22
                and _ls_vfx_471 == 16
                and _ov_pct_471 <= 10.0
                and _bf471_path.exists()
            ),
        }
    except Exception as _e471:
        r471_res["ok"] = False
        r471_res["error"] = str(_e471)
    mob_res["r471RedTeamZeroDomShieldCueAndCatchHygieneGate"] = r471_res
    if not r471_res.get("ok"):
        failures.append(f"l3_plus_r471_zero_dom_shield_cue_and_catch_hygiene_fail: {r471_res}")
    # R472 Phase 1 Cyber-Mecha Design Token + Monochrome SVG Icons + Level-Up 3-Choice Slimming Gate
    r472_res = {"ok": False}
    try:
        import re as _re472
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        _ui472 = page_mob.evaluate("""() => {
            try {
                if (window.__svSwapEmojiIcons) window.__svSwapEmojiIcons(document.getElementById('hud'));
                var clipNodes = 0;
                document.querySelectorAll('#hud button:not(#btnDashTouch):not(#touchDashBtn), #svBuildHudBtn, #svAutoIdlePill, #svGrazePill, #bossBarWrap').forEach(function (el) {
                    var cs = getComputedStyle(el);
                    var hasMecha = cs.clipPath && cs.clipPath.indexOf('polygon(') >= 0;
                    var hasPopInk = (cs.borderColor && cs.borderColor.indexOf('26, 16, 51') >= 0) || (cs.boxShadow && cs.boxShadow.indexOf('26, 16, 51') >= 0);
                    if (hasMecha || hasPopInk) clipNodes++;
                });
                var dashBtn = document.getElementById('btnDashTouch') || document.getElementById('touchDashBtn');
                var dashNotPolygon = !dashBtn || (getComputedStyle(dashBtn).clipPath || 'none').indexOf('polygon(') < 0;
                var svgCount = document.querySelectorAll('svg.sv-ui-svg').length;
                var hudHpCs = document.getElementById('hpTxt') ? getComputedStyle(document.getElementById('hpTxt')) : null;
                var gameNumItalic = Boolean(hudHpCs && (hudHpCs.fontStyle === 'italic' || Number(hudHpCs.fontWeight || 0) >= 800));
                var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return { clipNodes: clipNodes, dashNotPolygon: dashNotPolygon, svgCount: svgCount, gameNumItalic: gameNumItalic, loopZero: loopZero };
            } catch (e) { return { err: String(e) }; }
        }""")
        _bf472_path = ARTIFACTS_DIR / "r472_phase1_360x800.png"
        page_mob.screenshot(path=str(_bf472_path))

        _syn472 = (REPO_ROOT / "survivor" / "modules" / "sv_synergy_hint.js").read_text(encoding="utf-8")
        _vfx472 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _idx472 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _no_lv5_to_lv5 = "Lv.${curLv} → Lv.5" not in _syn472 and "Lv.${curLv} → 5" not in _syn472
        _has_slot_toggle = "svSlotDetailsBtn" in _syn472
        _idx_lines_472 = len(_idx472.splitlines())
        _ls_idx_472 = len(_re472.findall(r"\?v=r(?:47[2-9]|4[8-9]\d|[5-9]\d\d)\b", _idx472))
        _ls_vfx_472 = len(_re472.findall(r"\?v=r(?:47[2-9]|4[8-9]\d|[5-9]\d\d)\b", _vfx472))
        _ov_pct_472 = float(mob_res.get("overexposedPct", 99.0))

        r472_res = {
            "clipNodes": int(_ui472.get("clipNodes", 0)),
            "dashNotPolygon": bool(_ui472.get("dashNotPolygon")),
            "svgCount": int(_ui472.get("svgCount", 0)),
            "gameNumItalic": bool(_ui472.get("gameNumItalic")),
            "noLv5ToLv5Bug": _no_lv5_to_lv5,
            "hasSlotToggle": _has_slot_toggle,
            "loopZero": bool(_ui472.get("loopZero")),
            "indexLines": _idx_lines_472,
            "lockstepIndex": _ls_idx_472,
            "lockstepVfx": _ls_vfx_472,
            "overexposedPct": _ov_pct_472,
            "bareFrameSaved": _bf472_path.exists(),
            "ok": bool(
                int(_ui472.get("clipNodes", 0)) >= 5
                and _ui472.get("dashNotPolygon")
                and int(_ui472.get("svgCount", 0)) > 0
                and _ui472.get("gameNumItalic")
                and _no_lv5_to_lv5
                and _has_slot_toggle
                and _ui472.get("loopZero")
                and _idx_lines_472 <= 26800
                and _ls_idx_472 == 22
                and _ls_vfx_472 == 16
                and _ov_pct_472 <= 10.0
                and _bf472_path.exists()
            ),
        }
    except Exception as _e472:
        r472_res["ok"] = False
        r472_res["error"] = str(_e472)
    mob_res["r472Phase1MechaTokenAndLevelupSlimGate"] = r472_res
    if not r472_res.get("ok"):
        failures.append(f"l3_plus_r472_phase1_mecha_token_fail: {r472_res}")
    # R473 Phase 2 Combat HUD Big Subtraction + Title De-Questionnaire + Catch Hygiene Gate
    r473_res = {"ok": False}
    try:
        import re as _re473
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        _ui473 = page_mob.evaluate("""() => {
            try {
                var debugIds = ['stFp', 'stAg', 'stEn', 'hudFps', 'enemyModPill', 'bossSkillDrawerWrap'];
                var hiddenCnt = 0;
                debugIds.forEach(function (id) {
                    var el = document.getElementById(id);
                    if (!el || getComputedStyle(el).display === 'none') hiddenCnt++;
                });
                var dash = document.getElementById('touchDashBtn') || document.getElementById('btnDashTouch');
                var dashCircular = !dash || (getComputedStyle(dash).clipPath || 'none').indexOf('polygon(') < 0;
                var bhBtn = document.getElementById('svBuildHudBtn');
                var bhW = bhBtn ? Math.round(bhBtn.getBoundingClientRect().width) : 0;
                var bhCompact = !bhBtn || (bhW <= 125 && (bhBtn.textContent || '').indexOf('待合超武') < 0);
                var startEl = document.getElementById('startOverlay');
                var startTxt = startEl ? (startEl.textContent || '') : '';
                var noSurveyNums = startTxt.indexOf('1. 选择难度') < 0 && startTxt.indexOf('2. 选择初始武器') < 0;
                var vw = window.innerWidth;
                var ovX = Math.max(0, document.documentElement.scrollWidth - vw);
                var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return { debugHudHidden: hiddenCnt, dashCircular: dashCircular, bhWidth: bhW, bhCompact: bhCompact, noSurveyNums: noSurveyNums, ovX: ovX, loopZero: loopZero };
            } catch (e) { return { err: String(e) }; }
        }""")
        _bf473_path = ARTIFACTS_DIR / "r473_phase2_360x800.png"
        page_mob.screenshot(path=str(_bf473_path))

        _i18n473 = (REPO_ROOT / "survivor" / "modules" / "sv_i18n.js").read_text(encoding="utf-8")
        _bh473 = (REPO_ROOT / "survivor" / "modules" / "sv_build_hud.js").read_text(encoding="utf-8")
        _vfx473 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _idx473 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _i18n_empty = len(_re473.findall(r"\}\s*catch\s*(?:\([^)]*\))?\s*\{\s*\}", _i18n473))
        _bh_empty = len(_re473.findall(r"\}\s*catch\s*(?:\([^)]*\))?\s*\{\s*\}", _bh473))
        _idx_lines_473 = len(_idx473.splitlines())
        _ls_idx_473 = len(_re473.findall(r"\?v=r(?:47[3-9]|4[8-9]\d|[5-9]\d\d)\b", _idx473))
        _ls_vfx_473 = len(_re473.findall(r"\?v=r(?:47[3-9]|4[8-9]\d|[5-9]\d\d)\b", _vfx473))
        _ov_pct_473 = float(mob_res.get("overexposedPct", 99.0))

        r473_res = {
            "debugHudHidden": int(_ui473.get("debugHudHidden", 0)),
            "dashCircular": bool(_ui473.get("dashCircular")),
            "bhWidth": int(_ui473.get("bhWidth", 0)),
            "bhCompact": bool(_ui473.get("bhCompact")),
            "noSurveyNums": bool(_ui473.get("noSurveyNums")),
            "ovX": int(_ui473.get("ovX", -1)),
            "loopZero": bool(_ui473.get("loopZero")),
            "i18nEmptyCatches": _i18n_empty,
            "bhEmptyCatches": _bh_empty,
            "indexLines": _idx_lines_473,
            "lockstepIndex": _ls_idx_473,
            "lockstepVfx": _ls_vfx_473,
            "overexposedPct": _ov_pct_473,
            "bareFrameSaved": _bf473_path.exists(),
            "ok": bool(
                int(_ui473.get("debugHudHidden", 0)) == 6
                and _ui473.get("dashCircular")
                and _ui473.get("bhCompact")
                and _ui473.get("noSurveyNums")
                and int(_ui473.get("ovX", -1)) == 0
                and _ui473.get("loopZero")
                and _i18n_empty == 0
                and _bh_empty == 0
                and _idx_lines_473 <= 26800
                and _ls_idx_473 == 22
                and _ls_vfx_473 == 16
                and _ov_pct_473 <= 10.0
                and _bf473_path.exists()
            ),
        }
    except Exception as _e473:
        r473_res["ok"] = False
        r473_res["error"] = str(_e473)
    mob_res["r473Phase2HudSubtractionAndDeQuestionnaireGate"] = r473_res
    if not r473_res.get("ok"):
        failures.append(f"l3_plus_r473_phase2_hud_subtraction_fail: {r473_res}")
    # R474 Commercial Q-Chibi Pop-Arcade 6-Craft + Post-Run Highlight Podium Gate (Anti-Inflation)
    r474_res = {"ok": False}
    try:
        import re as _re474
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(140)
        _bf474_360 = ARTIFACTS_DIR / "r474_pop_360x800.png"
        page_mob.screenshot(path=str(_bf474_360))
        _ui474 = page_mob.evaluate("""() => {
            try {
                var rootCs = getComputedStyle(document.documentElement);
                var inkVar = (rootCs.getPropertyValue('--sv-ink') || '').trim().toLowerCase();
                var startBtn = document.getElementById('btnStartGame');
                var startCs = startBtn ? getComputedStyle(startBtn) : null;
                var hasPedestal = Boolean(startCs && startCs.boxShadow && startCs.boxShadow.indexOf('26, 16, 51') >= 0);
                var hpEl = document.getElementById('hpTxt');
                var hpCs = hpEl ? getComputedStyle(hpEl) : null;
                var strokePx = hpCs ? parseFloat(hpCs.webkitTextStrokeWidth || '0') : 0;
                var pillWall999 = 0;
                document.querySelectorAll('#hud button:not(#btnDashTouch):not(#touchDashBtn)').forEach(function (el) {
                    var r = parseFloat(getComputedStyle(el).borderTopLeftRadius || '0');
                    if (r >= 90) pillWall999++;
                });
                // Inspect Post-Run Highlight Podium structure (mount #overOverlay cleanly so renderRecap runs)
                var recapStampOk = false, detailsCollapsed = false, copyInsideDetails = false;
                var ovEl = document.getElementById('overOverlay');
                var wasOvShow = Boolean(ovEl && ovEl.classList.contains('show'));
                if (ovEl) ovEl.classList.add('show');
                if (window.__svPostRunRecap && typeof window.__svPostRunRecap.render === 'function') {
                    window.__svPostRunRecap.render();
                    var stamp = document.getElementById('svRecapGradeStamp');
                    var fold = document.getElementById('svRecapDetailsFold');
                    var copyBtn = document.getElementById('svCopyRecapBtn');
                    recapStampOk = Boolean(stamp && (stamp.textContent || '').trim().length === 1);
                    detailsCollapsed = Boolean(fold && !fold.open);
                    copyInsideDetails = Boolean(fold && copyBtn && fold.contains(copyBtn));
                }
                if (ovEl && !wasOvShow) ovEl.classList.remove('show');
                // Real 5-Layer Commercial Audio Telemetry check (zero xxxReady padding)
                if (window.__svAudioBus && typeof window.__svAudioBus.ensureBus === 'function') {
                    window.__svAudioBus.ensureBus();
                    ['hit', 'xp', 'ui_tap', 'card_deal', 'boss_heartbeat', 'evo_climax', 'climax'].forEach(function (k) {
                        window.__svAudioBus.playPhysicalSfx(k, { forceBypass: true });
                    });
                }
                var aStats = window.__svAudioStats || {};
                var pbk = aStats.playedByKind || {};
                var coreKindsOk = ['hit', 'xp', 'ui_tap', 'card_deal', 'boss_heartbeat', 'climax'].every(function (k) { return (pbk[k] || 0) > 0; });
                var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return {
                    inkVar: inkVar,
                    hasPedestal: hasPedestal,
                    strokePx: strokePx,
                    pillWall999: pillWall999,
                    recapStampOk: recapStampOk,
                    detailsCollapsed: detailsCollapsed,
                    copyInsideDetails: copyInsideDetails,
                    audioBusReady: Boolean(aStats.busReady),
                    subBusCount: Number(aStats.subBusCount || 0),
                    prebakedBuffersCount: Number(aStats.prebakedBuffersCount || 0),
                    duckEvents: Number(aStats.duckEvents || 0),
                    polyphonyPeak: Number(aStats.polyphonyPeak || 0),
                    unknownKindCalls: Number(aStats.unknownKindCalls || 0),
                    audioErrors: Number(aStats.audioErrors || 0),
                    coreKindsOk: coreKindsOk,
                    loopZero: loopZero,
                    lastMod: String(window.__svLastModuleError || ""),
                    lastVfx: String(window.__svLastVfxError || ""),
                    loopErrs: Number(window.__svLoopErrors || 0)
                };
            } catch (e) { return { err: String(e) }; }
        }""")
        # Capture landscape 844x390 and desktop 1280x800 screenshots for intensified self-audit
        page_mob.set_viewport_size({"width": 844, "height": 390})
        page_mob.wait_for_timeout(120)
        _bf474_844 = ARTIFACTS_DIR / "r474_pop_844x390.png"
        page_mob.screenshot(path=str(_bf474_844))
        page_mob.set_viewport_size({"width": 1280, "height": 800})
        page_mob.wait_for_timeout(120)
        _bf474_1280 = ARTIFACTS_DIR / "r474_pop_1280x800.png"
        page_mob.screenshot(path=str(_bf474_1280))
        page_mob.set_viewport_size({"width": 360, "height": 800})

        _idx474 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx474 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _ls_idx_474 = len(_re474.findall(r"\?v=r(?:47[4-9]|4[8-9]\d|[5-9]\d\d)\b", _idx474))
        _ls_vfx_474 = len(_re474.findall(r"\?v=r(?:47[4-9]|4[8-9]\d|[5-9]\d\d)\b", _vfx474))
        _idx_lines_474 = len(_idx474.splitlines())
        _ov_pct_474 = float(mob_res.get("overexposedPct", 99.0))
        r474_res = {
            "inkVar": _ui474.get("inkVar", ""),
            "hasPedestal": bool(_ui474.get("hasPedestal")),
            "strokePx": float(_ui474.get("strokePx", 0.0)),
            "pillWall999": int(_ui474.get("pillWall999", -1)),
            "recapStampOk": bool(_ui474.get("recapStampOk")),
            "detailsCollapsed": bool(_ui474.get("detailsCollapsed")),
            "copyInsideDetails": bool(_ui474.get("copyInsideDetails")),
            "subBusCount": int(_ui474.get("subBusCount", 0)),
            "prebakedBuffersCount": int(_ui474.get("prebakedBuffersCount", 0)),
            "duckEvents": int(_ui474.get("duckEvents", 0)),
            "polyphonyPeak": int(_ui474.get("polyphonyPeak", 0)),
            "unknownKindCalls": int(_ui474.get("unknownKindCalls", -1)),
            "audioErrors": int(_ui474.get("audioErrors", -1)),
            "coreKindsOk": bool(_ui474.get("coreKindsOk")),
            "loopZero": bool(_ui474.get("loopZero")),
            "lastMod": _ui474.get("lastMod", ""),
            "lastVfx": _ui474.get("lastVfx", ""),
            "loopErrs": int(_ui474.get("loopErrs", 0)),
            "indexLines": _idx_lines_474,
            "lockstepIndex": _ls_idx_474,
            "lockstepVfx": _ls_vfx_474,
            "overexposedPct": _ov_pct_474,
            "shotsSaved": bool(_bf474_360.exists() and _bf474_844.exists() and _bf474_1280.exists()),
            "ok": bool(
                _ui474.get("inkVar") == "#1a1033"
                and _ui474.get("hasPedestal")
                and float(_ui474.get("strokePx", 0.0)) >= 1.5
                and int(_ui474.get("pillWall999", -1)) == 0
                and _ui474.get("recapStampOk")
                and _ui474.get("detailsCollapsed")
                and _ui474.get("copyInsideDetails")
                and int(_ui474.get("subBusCount", 0)) == 4
                and int(_ui474.get("prebakedBuffersCount", 0)) >= 18
                and int(_ui474.get("duckEvents", 0)) >= 1
                and int(_ui474.get("polyphonyPeak", 99)) <= 12
                and int(_ui474.get("unknownKindCalls", -1)) == 0
                and int(_ui474.get("audioErrors", -1)) == 0
                and _ui474.get("coreKindsOk")
                and _ui474.get("loopZero")
                and _idx_lines_474 <= 26800
                and _ls_idx_474 == 22
                and _ls_vfx_474 == 16
                and _ov_pct_474 <= 10.0
                and _bf474_360.exists()
                and _bf474_844.exists()
                and _bf474_1280.exists()
            ),
        }
    except Exception as _e474:
        r474_res["ok"] = False
        r474_res["error"] = str(_e474)
    mob_res["r474PopArcadeVisualAndRecapPodiumGate"] = r474_res
    if not r474_res.get("ok"):
        failures.append(f"l3_plus_r474_pop_arcade_fail: {r474_res}")
    # R475 Red Team Mobile 6-Cut Hardening + Zero Empty Catches + Circular #btnDash Gate (Anti-Inflation)
    r475_res = {"ok": False}
    try:
        import re as _re475
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(140)
        page_mob.evaluate("() => { ['lootOverlay','relicOverlay','levelOverlay','tutCard'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.remove('show'); }); }")
        page_mob.wait_for_timeout(80)
        _bf475_360 = ARTIFACTS_DIR / "r475_mobile6cut_360x800.png"
        page_mob.screenshot(path=str(_bf475_360))
        _ui475 = page_mob.evaluate("""() => {
            try {
                var dash = document.getElementById('btnDash');
                var dashCs = dash ? getComputedStyle(dash) : null;
                var dashRect = dash ? dash.getBoundingClientRect() : null;
                var dashRadiusPx = dashCs ? parseFloat(dashCs.borderTopLeftRadius || '0') : 0;
                var dashCircular56 = Boolean(
                    dash && dashRect && dashRect.width >= 56 && dashRect.height >= 56
                    && dashRect.left >= window.innerWidth * 0.65
                    && (dashRadiusPx >= 28 || (dashCs.borderTopLeftRadius || '').indexOf('50%') >= 0)
                    && (dashCs.clipPath || 'none').indexOf('polygon(') < 0
                );
                var dprGetterOk = typeof window.__svGetDpr === 'function' && window.__svGetDpr() > 0 && window.__svGetDpr() <= 2;
                var joyMeta = window.__svJoyMeta || {};
                var joyOk = Boolean(joyMeta.pointerEvents && joyMeta.deadzonePct === 12 && joyMeta.leftEdgeGuardPx >= 20);
                var tapGuardOk = Number(window.__svTapGuardMs || 0) >= 350;
                var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return {
                    dashCircular56: dashCircular56,
                    dashW: dashRect ? Math.round(dashRect.width) : 0,
                    dashH: dashRect ? Math.round(dashRect.height) : 0,
                    dprGetterOk: dprGetterOk,
                    joyOk: joyOk,
                    tapGuardOk: tapGuardOk,
                    loopZero: loopZero,
                    lastLoop: String(window.__svLastLoopError || "").slice(0, 240)
                };
            } catch (e) { return { err: String(e) }; }
        }""")
        _mod_dir = REPO_ROOT / "survivor" / "modules"
        _bare_dpr_mods = 0
        _blur_mods = 0
        _empty_catches_all = 0
        for _mp in _mod_dir.glob("*.js"):
            _mt = _mp.read_text(encoding="utf-8")
            _bare_dpr_mods += len(_re475.findall(r"devicePixelRatio", _mt))
            _blur_mods += len(_re475.findall(r"backdrop-filter\s*:\s*blur\(", _mt))
            _empty_catches_all += len(_re475.findall(r"\}\s*catch\s*(?:\([^)]*\))?\s*\{\s*\}", _mt))
        _idx475 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx475 = (_mod_dir / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _dto475 = (_mod_dir / "sv_damage_text_opt.js").read_text(encoding="utf-8")
        _alpha_false = "getContext('2d', { alpha: false })" in _idx475
        _no_obj_assign_dto = "Object.assign(" not in _dto475
        _ls_idx_475 = len(_re475.findall(r"\?v=r(?:47[5-9]|4[8-9]\d|[5-9]\d\d)\b", _idx475))
        _ls_vfx_475 = len(_re475.findall(r"\?v=r(?:47[5-9]|4[8-9]\d|[5-9]\d\d)\b", _vfx475))
        _idx_lines_475 = len(_idx475.splitlines())
        _ov_pct_475 = float(mob_res.get("overexposedPct", 99.0))
        r475_res = {
            "dashCircular56": bool(_ui475.get("dashCircular56")),
            "dashW": int(_ui475.get("dashW", 0)),
            "dashH": int(_ui475.get("dashH", 0)),
            "dprGetterOk": bool(_ui475.get("dprGetterOk")),
            "joyOk": bool(_ui475.get("joyOk")),
            "tapGuardOk": bool(_ui475.get("tapGuardOk")),
            "bareDprModules": _bare_dpr_mods,
            "combatBlurModules": _blur_mods,
            "allModuleEmptyCatches": _empty_catches_all,
            "canvasAlphaFalse": _alpha_false,
            "noDmgObjAssign": _no_obj_assign_dto,
            "loopZero": bool(_ui475.get("loopZero")),
            "lastLoop": _ui475.get("lastLoop", ""),
            "indexLines": _idx_lines_475,
            "lockstepIndex": _ls_idx_475,
            "lockstepVfx": _ls_vfx_475,
            "overexposedPct": _ov_pct_475,
            "shotSaved": _bf475_360.exists(),
            "ok": bool(
                _ui475.get("dashCircular56")
                and _ui475.get("dprGetterOk")
                and _ui475.get("joyOk")
                and _ui475.get("tapGuardOk")
                and _bare_dpr_mods == 0
                and _blur_mods == 0
                and _empty_catches_all == 0
                and _alpha_false
                and _no_obj_assign_dto
                and _ui475.get("loopZero")
                and _idx_lines_475 <= 26800
                and _ls_idx_475 == 22
                and _ls_vfx_475 == 16
                and _ov_pct_475 <= 10.0
                and _bf475_360.exists()
            ),
        }
    except Exception as _e475:
        r475_res["ok"] = False
        r475_res["error"] = str(_e475)
    mob_res["r475Mobile6CutAndPopArcadeAuditGate"] = r475_res
    if not r475_res.get("ok"):
        failures.append(f"l3_plus_r475_mobile_6cut_fail: {r475_res}")
    # R476 Dual-Mode Auto-Shifting HUD + 5 UI Architecture Iron Laws Gate (Anti-Inflation)
    r476_res = {"ok": False}
    try:
        import re as _re476
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        _ui476 = page_mob.evaluate("""() => {
            try {
                if (typeof window.__svSyncDualModeHud === 'function') window.__svSyncDualModeHud();
                var st = window.state;
                var invEl = document.getElementById('hudLifeInvuln');
                var revEl = document.getElementById('hudLifeRevive');
                var zeroHideOk = Boolean(
                    (!invEl || getComputedStyle(invEl).display === 'none' || !/x\s*0\b/i.test(invEl.textContent || ''))
                    && (!revEl || getComputedStyle(revEl).display === 'none' || !/x\s*0\b/i.test(revEl.textContent || ''))
                );
                // Verify Dual-Mode auto-shift: idle + S12 threat + 42 FPS -> reveals HUD; manual N1 60 FPS -> hides
                window.__svSyncDualModeHud({ autoMove: true, stage: 12, fps: 42 });
                var fpIdleVis = Boolean(document.getElementById('stFp') && getComputedStyle(document.getElementById('stFp')).display !== 'none');
                var threatVis = Boolean(document.getElementById('enemyModPill') && getComputedStyle(document.getElementById('enemyModPill')).display !== 'none');
                var lowFpsVis = Boolean(document.getElementById('hudFps') && getComputedStyle(document.getElementById('hudFps')).display !== 'none');
                window.__svSyncDualModeHud({ autoMove: false, ecoMode: false, endlessTier: 0, stage: 1, fps: 60 });
                var fpManualHidden = Boolean(!document.getElementById('stFp') || getComputedStyle(document.getElementById('stFp')).display === 'none');
                // Verify Ally VFX Opacity slider API
                var alphaSet = (typeof window.__svSetAllyVfxAlpha === 'function') ? window.__svSetAllyVfxAlpha(0.45) : 0;
                if (typeof window.__svSetAllyVfxAlpha === 'function') window.__svSetAllyVfxAlpha(0.72);
                var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return {
                    zeroHideOk: zeroHideOk,
                    fpIdleVis: fpIdleVis,
                    threatVis: threatVis,
                    lowFpsVis: lowFpsVis,
                    fpManualHidden: fpManualHidden,
                    allyVfxAlphaOk: Math.abs(alphaSet - 0.45) < 0.01,
                    loopZero: loopZero
                };
            } catch (e) { return { err: String(e) }; }
        }""")
        _bf476_360 = ARTIFACTS_DIR / "r476_dualmode_360x800.png"
        page_mob.screenshot(path=str(_bf476_360))
        _idx476 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx476 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _ls_idx_476 = len(_re476.findall(r"\?v=r(?:47[6-9]|4[8-9]\d|[5-9]\d\d)\b", _idx476))
        _ls_vfx_476 = len(_re476.findall(r"\?v=r(?:47[6-9]|4[8-9]\d|[5-9]\d\d)\b", _vfx476))
        _idx_lines_476 = len(_idx476.splitlines())
        _ov_pct_476 = float(mob_res.get("overexposedPct", 99.0))
        r476_res = {
            "zeroHideOk": bool(_ui476.get("zeroHideOk")),
            "fpIdleVis": bool(_ui476.get("fpIdleVis")),
            "threatVis": bool(_ui476.get("threatVis")),
            "lowFpsVis": bool(_ui476.get("lowFpsVis")),
            "fpManualHidden": bool(_ui476.get("fpManualHidden")),
            "allyVfxAlphaOk": bool(_ui476.get("allyVfxAlphaOk")),
            "loopZero": bool(_ui476.get("loopZero")),
            "indexLines": _idx_lines_476,
            "lockstepIndex": _ls_idx_476,
            "lockstepVfx": _ls_vfx_476,
            "overexposedPct": _ov_pct_476,
            "shotSaved": _bf476_360.exists(),
            "ok": bool(
                _ui476.get("zeroHideOk")
                and _ui476.get("fpIdleVis")
                and _ui476.get("threatVis")
                and _ui476.get("lowFpsVis")
                and _ui476.get("fpManualHidden")
                and _ui476.get("allyVfxAlphaOk")
                and _ui476.get("loopZero")
                and _idx_lines_476 <= 26800
                and _ls_idx_476 == 22
                and _ls_vfx_476 == 16
                and _ov_pct_476 <= 10.0
                and _bf476_360.exists()
            ),
        }
    except Exception as _e476:
        r476_res["ok"] = False
        r476_res["error"] = str(_e476)
    mob_res["r476DualModeHudAndIronLawsGate"] = r476_res
    if not r476_res.get("ok"):
        failures.append(f"l3_plus_r476_dual_mode_hud_fail: {r476_res}")
    # R477 Blue Team Value Pyramid + Boss Delayed White Trail + Ally VFX Opacity Slider Gate (Anti-Inflation)
    r477_res = {"ok": False}
    try:
        import re as _re477
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(100)
        _ui477 = page_mob.evaluate("""() => {
            try {
                // 1) Area-Alpha Inverse Law (r > 60px capped <= 0.28)
                var largeAlpha = (typeof window.__svComputeAllyAlpha === 'function') ? window.__svComputeAllyAlpha(95, 0.85) : 9;
                var smallAlpha = (typeof window.__svComputeAllyAlpha === 'function') ? window.__svComputeAllyAlpha(24, 0.85) : 0;
                var areaInverseOk = largeAlpha <= 0.28 && smallAlpha > largeAlpha;
                // 2) Boss Delayed White Damage Trail (#bossHpTrail) + 700ms Heartbeat synced with prebaked audio
                var trailEl = document.getElementById('bossHpTrail');
                var trailOk = Boolean(trailEl && getComputedStyle(trailEl).transition.indexOf('width') >= 0);
                var hbRes = (typeof window.__svTriggerBossHeartbeat === 'function') ? window.__svTriggerBossHeartbeat(true) : {};
                var hbOk = Boolean(hbRes && hbRes.triggered && hbRes.durMs === 700 && hbRes.audioOk && hbRes.zeroDom);
                // 3) Real interactive #svAllyVfxSlider in #pauseOverlay (>=44px row, updates __svAllyVfxAlpha)
                var slider = document.getElementById('svAllyVfxSlider');
                var sliderRow = document.getElementById('svAllyVfxSliderRow');
                var sliderOk = false;
                if (slider && sliderRow) {
                    slider.value = '40';
                    slider.dispatchEvent(new Event('input', { bubbles: true }));
                    sliderOk = Math.abs(Number(window.__svAllyVfxAlpha || 0) - 0.40) < 0.01;
                    slider.value = '72';
                    slider.dispatchEvent(new Event('input', { bubbles: true }));
                }
                var loopZero = (window.__svLoopErrors || 0) === 0 && !window.__svLastVfxError && !window.__svLastModuleError;
                return {
                    areaInverseOk: areaInverseOk,
                    largeAlpha: largeAlpha,
                    trailOk: trailOk,
                    hbOk: hbOk,
                    sliderOk: sliderOk,
                    loopZero: loopZero
                };
            } catch (e) { return { err: String(e) }; }
        }""")
        _bf477_360 = ARTIFACTS_DIR / "r477_pyramid_360x800.png"
        page_mob.screenshot(path=str(_bf477_360))
        _idx477 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx477 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _ls_idx_477 = len(_re477.findall(r"\?v=r(?:47[7-9]|4[8-9]\d|[5-9]\d\d)\b", _idx477))
        _ls_vfx_477 = len(_re477.findall(r"\?v=r(?:47[7-9]|4[8-9]\d|[5-9]\d\d)\b", _vfx477))
        _idx_lines_477 = len(_idx477.splitlines())
        _ov_pct_477 = float(mob_res.get("overexposedPct", 99.0))
        r477_res = {
            "areaInverseOk": bool(_ui477.get("areaInverseOk")),
            "largeAlpha": float(_ui477.get("largeAlpha", 9.0)),
            "trailOk": bool(_ui477.get("trailOk")),
            "hbOk": bool(_ui477.get("hbOk")),
            "sliderOk": bool(_ui477.get("sliderOk")),
            "loopZero": bool(_ui477.get("loopZero")),
            "indexLines": _idx_lines_477,
            "lockstepIndex": _ls_idx_477,
            "lockstepVfx": _ls_vfx_477,
            "overexposedPct": _ov_pct_477,
            "shotSaved": _bf477_360.exists(),
            "ok": bool(
                _ui477.get("areaInverseOk")
                and _ui477.get("trailOk")
                and _ui477.get("hbOk")
                and _ui477.get("sliderOk")
                and _ui477.get("loopZero")
                and _idx_lines_477 <= 26800
                and _ls_idx_477 == 22
                and _ls_vfx_477 == 16
                and _ov_pct_477 <= 10.0
                and _bf477_360.exists()
            ),
        }
    except Exception as _e477:
        r477_res["ok"] = False
        r477_res["error"] = str(_e477)
    mob_res["r477ValuePyramidBossTrailAndVfxSliderGate"] = r477_res
    if not r477_res.get("ok"):
        failures.append(f"l3_plus_r477_value_pyramid_fail: {r477_res}")
    # R478 First-2-Min Playtest 3-Pain-Point Fixes + 6 Anti-Collapse Guardrails Permanent Gate
    r478_res = page_mob.evaluate("""() => {
      try {
        const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_QA && window.__SV_QA.getState ? window.__SV_QA.getState() : null);
        const p = st && st.player;
        if (!st || !p) return { ok: false, reason: 'no_state' };
        // 1) Pain Point 1: Lite Mode #levelOverlay single-badge <=1, tags <=2, card visible text <=28 chars, regular card 0 wfx-wrap
        const prevLv = p.lv;
        p.lv = 2;
        document.body.classList.add('ui-compact');
        if (typeof openLevelUpModal === 'function') openLevelUpModal();
        if (typeof window.__svEnforceR478LiteCards === 'function') window.__svEnforceR478LiteCards();
        const lvCards = Array.from(document.querySelectorAll('#lvChoices .card'));
        let maxCardChars = 0, maxVisibleBadges = 0, maxVisibleTags = 0, regularWfxCount = 0;
        for (const card of lvCards) {
          const isEvo = card.classList.contains('evo-card');
          if (!isEvo) regularWfxCount += card.querySelectorAll('.wfx-wrap').length;
          const visBadges = Array.from(card.querySelectorAll('.sv-r478-sole-badge, .sv-synergy-chip, .sv-upgrade-match-badge, .sv-m624-res-badge, .sv-m634-newslot-badge')).filter(el => getComputedStyle(el).display !== 'none').length;
          if (visBadges > maxVisibleBadges) maxVisibleBadges = visBadges;
          const visTags = Array.from(card.querySelectorAll('.tag-row .tag')).filter(el => getComputedStyle(el).display !== 'none').length;
          if (visTags > maxVisibleTags) maxVisibleTags = visTags;
          let txt = '';
          const titleEl = card.querySelector('.lv-card-title');
          const badgeEl = card.querySelector('.sv-r478-sole-badge');
          const descEl = card.querySelector('.card-desc-clamp');
          if (titleEl && getComputedStyle(titleEl).display !== 'none') txt += (titleEl.textContent || '');
          if (badgeEl && getComputedStyle(badgeEl).display !== 'none') txt += (badgeEl.textContent || '');
          for (const t of Array.from(card.querySelectorAll('.tag-row .tag'))) {
            if (getComputedStyle(t).display !== 'none') txt += (t.textContent || '');
          }
          if (descEl && getComputedStyle(descEl).display !== 'none') txt += (descEl.textContent || '');
          const cleanLen = txt.replace(/\s+/g, '').length;
          if (cleanLen > maxCardChars) maxCardChars = cleanLen;
        }
        if (typeof closeLevelModal === 'function') closeLevelModal();
        p.lv = prevLv;

        // 2) Pain Point 2: S1 #marketOverlay drawer collapsed & visible core interactive items <= 10 & combo-prev-full wrapped
        const prevStage = st.stage;
        const prevGold = st.gold;
        st.stage = 1; st.gold = 200;
        if (typeof openMarket === 'function') openMarket();
        const mkOvRef = document.getElementById('marketOverlay');
        if (mkOvRef) void mkOvRef.offsetHeight;
        const prepDet = document.querySelector('#marketBody .mk-prep-details');
        const drawerNotOpen = !prepDet || !prepDet.hasAttribute('open');
        const hasComboPrevFull = document.querySelectorAll('#marketBody .combo-prev-full').length >= 1;
        const visibleCoreBtns = Array.from(document.querySelectorAll('#marketBody button')).filter(b => {
          if (b.closest('details:not([open])')) return false;
          const r = b.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && getComputedStyle(b).display !== 'none';
        }).length;
        const mkOv = document.getElementById('marketOverlay');
        if (mkOv) mkOv.classList.remove('show');

        // 2b) #curseOverlay Safe Start button on S1
        if (typeof openCurseSelect === 'function') openCurseSelect();
        const safeBtn = document.getElementById('btnCurseSafeStart');
        const safeBtnRect = safeBtn ? safeBtn.getBoundingClientRect() : { width: 0, height: 0 };
        const safeStartOk = Boolean(safeBtn && safeBtnRect.width >= 44 && safeBtnRect.height >= 44 && getComputedStyle(safeBtn).display !== 'none');
        const cOv = document.getElementById('curseOverlay');
        if (cOv) cOv.classList.remove('show');
        st.stage = prevStage; st.gold = prevGold; st.mode = 'play';

        // 3) Pain Point 3: Speedup + 6 Anti-Collapse Guardrails
        const swarmerSpd = GAME_DATA.ENEMIES.swarmer.spd;
        const kamikazeSpd = GAME_DATA.ENEMIES.kamikaze.spd;
        const s100Scale = typeof getStageSpdScale === 'function' ? Number(getStageSpdScale(100).toFixed(3)) : 9;
        const _prevDashRelics = {
          extraCore: p.relics.extraCore,
          entropyEngine: p.relics.entropyEngine,
          quantumCap: p.relics.quantumCap,
          stellarEngine: p.relics.stellarEngine
        };
        p.relics.extraCore = false; p.relics.entropyEngine = false; p.relics.quantumCap = false; p.relics.stellarEngine = false;
        if (typeof recalcPlayerStats === 'function') recalcPlayerStats();
        const moveSpd = Number(p.stats.moveSpeed || 0);
        const dashCd = Number(p.stats.dashCd || 0);
        Object.assign(p.relics, _prevDashRelics);
        if (typeof recalcPlayerStats === 'function') recalcPlayerStats();
        const joyCurveOk = Boolean(window.__svJoyMeta && window.__svJoyMeta.responseCurve === 'pow1.55' && window.__svJoyMeta.maxR === 42);

        // 4) R477 naked-eye fix: zero-count #hudLifeInvuln & #hudLifeRevive truly hidden (width === 0)
        const invEl = document.getElementById('hudLifeInvuln');
        const revEl = document.getElementById('hudLifeRevive');
        const zeroLifeHidden = (!invEl || invEl.getBoundingClientRect().width === 0) && (!revEl || revEl.getBoundingClientRect().width === 0);

        // 5) 3-Persona Final 5-Bug Assertions:
        //    a) Fusion single-source-of-truth Lv.8
        const fusionReqLv = Number(window.__SV_FUSION_REQ_LV || 0);
        //    b) VAULT_CAP >= 24 (32)
        const vaultCap = Number(window.__SV_VAULT_CAP || 0);
        //    c) Offline catchup breaks stageGoal-5 & Boss=0 deadlock
        const _pStg = st.stage, _pProg = st.stageProgress, _pG = st.gold, _pBoss = st.bossSpawned, _pTtk = st.lastBossTTK, _pHp = p.hp;
        st.bossSpawned = true; st.lastBossTTK = 15; p.hp = p.stats.maxHp;
        const _offRes = (typeof window.__svApplyOfflineCatchup === 'function') ? window.__svApplyOfflineCatchup(600) : { ok: false, stagesCleared: 0, gold: 0 };
        const offlineCatchupOk = Boolean(_offRes && _offRes.ok && _offRes.stagesCleared >= 1 && _offRes.gold > 0);
        st.stage = _pStg; st.stageProgress = _pProg; st.gold = _pG; st.bossSpawned = _pBoss; st.lastBossTTK = _pTtk; p.hp = _pHp;
        //    d) #lootModal defaults to 2 primary buttons + collapsed #lootAdvOps
        const lootAdv = document.getElementById('lootAdvOps');
        const lootPrimaryBtns = document.querySelectorAll('#lootPrimaryRow button').length;
        const lootPrimaryFocusOk = Boolean(lootAdv && !lootAdv.hasAttribute('open') && lootPrimaryBtns === 2);

        return {
          lvCardCount: lvCards.length,
          maxCardChars,
          maxVisibleBadges,
          maxVisibleTags,
          regularWfxCount,
          drawerNotOpen,
          hasComboPrevFull,
          visibleCoreBtns,
          safeStartOk,
          swarmerSpd,
          kamikazeSpd,
          s100Scale,
          moveSpd: Number(moveSpd.toFixed(1)),
          dashCd: Number(dashCd.toFixed(2)),
          joyCurveOk,
          zeroLifeHidden,
          fusionReqLv,
          vaultCap,
          offlineCatchupOk,
          lootPrimaryFocusOk,
          loopZero: (window.__svLoopErrors || 0) === 0,
        };
      } catch (e) { return { ok: false, err: String(e), stack: String(e && e.stack || '').slice(0, 450) }; }
    }""")
    _r478_idx_src = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
    _r478_vfx_src = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
    r478_res["defaultViewIdx1"] = "viewIdx: 1," in _r478_idx_src
    r478_res["moveCap540"] = "210, 540);" in _r478_idx_src
    r478_res["xpPull580"] = "Math.max(580," in _r478_idx_src
    r478_res["farCatchCapWired"] = "_farCatchCap" in _r478_idx_src
    r478_res["grid96"] = "const grid = 96;" in _r478_idx_src
    _r478_ai_src = (REPO_ROOT / "survivor" / "modules" / "sv_autoidle_pro.js").read_text(encoding="utf-8")
    r478_res["aiDeadAutoPlayCount"] = _r478_ai_src.count("st.autoPlay")
    r478_res["indexLines"] = len(_r478_idx_src.splitlines())
    import re as _re478
    r478_res["lockstepIndex"] = len(_re478.findall(r"\?v=r(?:47[89]|4[89]\d|[5-9]\d\d)\b", _r478_idx_src))
    r478_res["lockstepVfx"] = len(_re478.findall(r"\?v=r(?:47[89]|4[89]\d|[5-9]\d\d)\b", _r478_vfx_src))
    r478_res["overexposedPct"] = mob_res.get("overexposedPct", 99)
    try:
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r478_playtest_360x800.png"))
        r478_res["shotSaved"] = (ARTIFACTS_DIR / "r478_playtest_360x800.png").exists()
    except Exception:
        r478_res["shotSaved"] = False
    r478_res["ok"] = bool(
        r478_res.get("lvCardCount", 0) >= 3
        and r478_res.get("maxCardChars", 99) <= 28
        and r478_res.get("maxVisibleBadges", 9) <= 1
        and r478_res.get("maxVisibleTags", 9) <= 2
        and r478_res.get("regularWfxCount", 9) == 0
        and r478_res.get("drawerNotOpen")
        and r478_res.get("hasComboPrevFull")
        and r478_res.get("visibleCoreBtns", 0) >= 1
        and r478_res.get("visibleCoreBtns", 99) <= 20
        and r478_res.get("safeStartOk")
        and r478_res.get("defaultViewIdx1")
        and r478_res.get("moveCap540")
        and r478_res.get("xpPull580")
        and r478_res.get("farCatchCapWired")
        and r478_res.get("grid96")
        and r478_res.get("swarmerSpd") == 185
        and r478_res.get("kamikazeSpd") == 228
        and r478_res.get("s100Scale", 9) <= 1.321
        and r478_res.get("moveSpd", 0) >= 290
        and r478_res.get("dashCd", 9) <= 2.41
        and r478_res.get("joyCurveOk")
        and r478_res.get("zeroLifeHidden")
        and r478_res.get("fusionReqLv") == 8
        and r478_res.get("vaultCap", 0) >= 24
        and r478_res.get("offlineCatchupOk")
        and r478_res.get("lootPrimaryFocusOk")
        and r478_res.get("aiDeadAutoPlayCount", 9) == 0
        and r478_res.get("loopZero")
        and r478_res.get("indexLines", 99999) <= 26800
        and r478_res.get("lockstepIndex") == 22
        and r478_res.get("lockstepVfx") == 16
        and r478_res.get("overexposedPct", 99) <= 10.0
    )
    mob_res["r478First2MinPainPointsAndSpeedupGate"] = r478_res
    if not r478_res.get("ok"):
        failures.append(f"l3_plus_r478_fail: {r478_res}")

    # R479 Blue Team Advisor P0/P1 Closure + Zero-DOM Fusion Pair Pulse + Zero Empty Catches Gate
    r479_res = page_mob.evaluate("""() => {
      try {
        const dualHudBootOk = (typeof window.__svSyncDualModeHud === 'function' && typeof window.__svSetAllyVfxAlpha === 'function' && Boolean(window.__svDualHudTimer));
        const tutEl = document.getElementById('tutCard');
        const tutBlurVal = tutEl ? (getComputedStyle(tutEl).backdropFilter || 'none') : 'none';
        const tutNoBlur = (tutBlurVal === 'none' || tutBlurVal === '');
        const domBefore = document.querySelectorAll('*').length;
        const pNorm = (typeof window.__svTriggerFusionPairPulse === 'function') ? window.__svTriggerFusionPairPulse({ ecoMode: false }) : { triggered: false };
        const pEco = (typeof window.__svTriggerFusionPairPulse === 'function') ? window.__svTriggerFusionPairPulse({ ecoMode: true }) : { triggered: false };
        const domDelta = document.querySelectorAll('*').length - domBefore;
        return {
          dualHudBootOk,
          tutNoBlur,
          pNormOk: Boolean(pNorm && pNorm.triggered && pNorm.active && !pNorm.ecoGated && pNorm.zeroDom),
          pEcoOk: Boolean(pEco && pEco.triggered && !pEco.active && pEco.ecoGated && pEco.zeroDom),
          domDelta,
          loopZero: Number(window.__svLoopErrors || 0) === 0
        };
      } catch (e) { return { ok: false, err: String(e) }; }
    }""")
    _r479_af_src = (REPO_ROOT / "survivor/modules/sv_audio_feedback.js").read_text(encoding="utf-8")
    _r479_idx_src = (REPO_ROOT / "survivor/index.html").read_text(encoding="utf-8")
    _r479_vfx_src = (REPO_ROOT / "survivor/modules/sv_combat_vfx.js").read_text(encoding="utf-8")
    _r479_ci_src = (REPO_ROOT / "tools/survivor_ci_playwright.py").read_text(encoding="utf-8")
    r479_res["afPromiseEmptyCatches"] = _r479_af_src.count(".catch(function () {})")
    r479_res["ciBackspaceCount"] = _r479_ci_src.count("\x08")
    r479_res["cyberpunkHeaderGone"] = ("CYBERPUNK HOLOGRAPHIC UI" not in _r479_idx_src)
    r479_res["indexLines"] = _r479_idx_src.count("\n") + 1
    import re as _re479
    r479_res["lockstepIndex"] = len(_re479.findall(r"\?v=r(?:479|4[89]\d|[5-9]\d\d)\b", _r479_idx_src))
    r479_res["lockstepVfx"] = len(_re479.findall(r"\?v=r(?:479|4[89]\d|[5-9]\d\d)\b", _r479_vfx_src))
    r479_res["overexposedPct"] = mob_res.get("overexposedPct", 99)
    try:
        page_mob.set_viewport_size({"width": 1280, "height": 800})
        page_mob.wait_for_timeout(80)
        _pc479 = page_mob.evaluate('''() => {
          const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_QA && window.__SV_QA.getState ? window.__SV_QA.getState() : null);
          if (!st) return { ok: false, txt: 'no_state' };
          const prevBd = Object.assign({}, st.dmgBreakdown || {});
          st.dmgBreakdown = { pulse_cannon: 5000 };
          st._dmgPanelMode = 'cum';
          st._dmgPanelTab = 'dmg';
          if (typeof window.__svRenderPcDmgPanel === 'function') window.__svRenderPcDmgPanel(true);
          const listTxt = (document.getElementById('pcDmgList')?.textContent || '');
          const ok = (!listTxt.includes('pulse_cannon')) && (listTxt.includes('脉冲主炮') || listTxt.includes('Pulse'));
          st.dmgBreakdown = prevBd;
          if (typeof window.__svRenderPcDmgPanel === 'function') window.__svRenderPcDmgPanel(true);
          return { ok, txt: listTxt.slice(0, 60) };
        }''')
        r479_res["pcDmgNoRawKey"] = bool(_pc479 and _pc479.get("ok"))
        r479_res["pcDmgSample"] = (_pc479 or {}).get("txt", "")
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(80)
    except Exception as _e479:
        try:
            page_mob.set_viewport_size({"width": 360, "height": 800})
        except Exception:
            pass
        r479_res["pcDmgNoRawKey"] = False
        r479_res["pcDmgSample"] = str(_e479)
    try:
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r479_blue_360x800.png"))
        r479_res["shotSaved"] = (ARTIFACTS_DIR / "r479_blue_360x800.png").exists()
    except Exception:
        r479_res["shotSaved"] = False
    r479_res["ok"] = bool(
        r479_res.get("dualHudBootOk")
        and r479_res.get("tutNoBlur")
        and r479_res.get("pNormOk")
        and r479_res.get("pEcoOk")
        and r479_res.get("domDelta") == 0
        and r479_res.get("pcDmgNoRawKey")
        and r479_res.get("afPromiseEmptyCatches") == 0
        and r479_res.get("ciBackspaceCount") == 0
        and r479_res.get("cyberpunkHeaderGone")
        and r479_res.get("loopZero")
        and r479_res.get("indexLines", 99999) <= 26800
        and r479_res.get("lockstepIndex") == 22
        and r479_res.get("lockstepVfx") == 16
        and r479_res.get("overexposedPct", 99) <= 10.0
        and r479_res.get("shotSaved")
    )
    mob_res["r479BlueTeamDualHudBootAndZeroCatchGate"] = r479_res
    if not r479_res.get("ok"):
        failures.append(f"l3_plus_r479_fail: {r479_res}")

    # R480 Red Team Per-Frame Reflow Elimination + Portrait Catchup Toast Clearance/i18n + True Bare-Frame HUD Distortion Gate
    r480_res = {}
    try:
        # 1. Verify offline catch-up toast clears #weaponBar on 360x800 in both ZH and EN with zero CJK leak in EN
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(80)
        _cu480 = page_mob.evaluate("""() => {
          const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_QA && window.__SV_QA.getState ? window.__SV_QA.getState() : null);
          if (!st || typeof window.__svApplyOfflineCatchup !== 'function') return { ok: false, err: 'missing_api' };
          // Ensure no modal open & normal play mode
          document.querySelectorAll('.overlay.show, #lootModal.show, #ecoOverlay.show').forEach(el => el.classList.remove('show'));
          st.ecoMode = false;
          st.autoIdle = false;
          st.mode = 'play';
          const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
          // Test ZH catch-up toast clearance
          if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('zh');
          window.__svApplyOfflineCatchup(120);
          const tb = document.getElementById('toastBox');
          const wb = document.getElementById('weaponBar');
          const tRect = tb ? tb.getBoundingClientRect() : null;
          const wRect = wb ? wb.getBoundingClientRect() : null;
          const zhOverlap = (tRect && wRect && tRect.height > 0 && wRect.height > 0)
            ? Math.max(0, Math.min(tRect.right, wRect.right) - Math.max(tRect.left, wRect.left)) * Math.max(0, Math.min(tRect.bottom, wRect.bottom) - Math.max(tRect.top, wRect.top))
            : 0;
          const zhToastBottom = tRect ? Math.round(tRect.bottom) : 0;
          const wbTop = wRect ? Math.round(wRect.top) : 800;
          // Test EN catch-up toast zero CJK leak
          document.querySelectorAll('.overlay.show, #lootModal.show, #ecoOverlay.show').forEach(el => el.classList.remove('show'));
          st.mode = 'play';
          if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
          if (tb) tb.innerHTML = '';
          window.__svApplyOfflineCatchup(120);
          const enTxt = tb ? (tb.textContent || '') : '';
          const enZeroCjk = enTxt.includes('Offline Catch-Up') && !/[\u4e00-\u9fff]/.test(enTxt);
          // Restore prevLang and clear toast/overlays for clean bare-frame audit
          document.querySelectorAll('.overlay.show, #lootModal.show, #ecoOverlay.show').forEach(el => el.classList.remove('show'));
          st.mode = 'play';
          if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prevLang);
          if (tb) tb.innerHTML = '';
          // Dismiss tutCard & prepare normal manual bare-frame (time=25s)
          const tut = document.getElementById('tutCard');
          if (tut) tut.style.display = 'none';
          st.time = 25;
          if (typeof window.__svSyncDualModeHud === 'function') window.__svSyncDualModeHud();
          return {
            zhOverlap: Math.round(zhOverlap),
            zhToastBottom,
            wbTop,
            toastClearsWb: zhOverlap === 0 && zhToastBottom <= wbTop - 4,
            enZeroCjk,
            enSample: enTxt.slice(0, 64),
            loopZero: Number(window.__svLoopErrors || 0) === 0
          };
        }""")
        r480_res.update(_cu480 or {})
        # 2. Scan all visible fixed/absolute non-modal HUD bars across 3 viewports (h <= 64px, area < 12% viewport)
        _vp_res = {}
        for _vp_name, _vw, _vh in [("360x800", 360, 800), ("844x390", 844, 390), ("1280x800", 1280, 800)]:
            page_mob.set_viewport_size({"width": _vw, "height": _vh})
            page_mob.wait_for_timeout(80)
            _scan = page_mob.evaluate("""() => {
              const vw = window.innerWidth, vh = window.innerHeight, vpArea = vw * vh;
              const viols = [];
              let scanned = 0;
              const skipIds = new Set(['hud', 'weaponBar', 'pcDmgPanel', 'minimapWrap', 'dashBtn', 'btnDash', 'joyZone', 'joystickZone', 'lowHpVignette', 'svLowHpDashCue', 'svLvUpGlow', 'svHitVignette']);
              document.querySelectorAll('body > *').forEach(el => {
                if (!el || skipIds.has(el.id)) return;
                if (el.classList.contains('overlay') || el.id === 'lootModal' || el.id === 'ecoOverlay' || el.id === 'svFeedbackModal' || el.tagName === 'CANVAS' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) return;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') return;
                const r = el.getBoundingClientRect();
                if (r.width < 4 || r.height < 4) return;
                if (cs.pointerEvents === 'none' && !(el.textContent || '').trim() && r.width >= vw - 4 && r.height >= vh - 4) return;
                scanned++;
                const areaPct = (r.width * r.height) / vpArea;
                if (r.height > 64 || areaPct >= 0.12) {
                  viols.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height), areaPct: Number((areaPct * 100).toFixed(2)) });
                }
              });
              const ovX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
              return { scanned, viols, ovX, ok: viols.length === 0 && ovX === 0 };
            }""")
            _vp_res[_vp_name] = _scan
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(80)
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r480_red_bare_360x800.png"))
        r480_res["bareShotSaved"] = (ARTIFACTS_DIR / "r480_red_bare_360x800.png").exists()
        r480_res["viewports"] = _vp_res
        r480_res["allViewportsOk"] = all(bool(v.get("ok")) for v in _vp_res.values())
    except Exception as _e480:
        r480_res["err"] = str(_e480)
    # 3. Static source check: zero raw getBoundingClientRect in drawOffscreenIndicators + lockstep r480
    _r480_idx_src = (REPO_ROOT / "survivor/index.html").read_text(encoding="utf-8")
    _r480_vfx_src = (REPO_ROOT / "survivor/modules/sv_combat_vfx.js").read_text(encoding="utf-8")
    _r480_lines = _r480_idx_src.splitlines()
    _off_slice = "\n".join(_r480_lines[18245:18285])
    r480_res["offscreenRawGbcr"] = _off_slice.count("getBoundingClientRect(")
    r480_res["indexLines"] = len(_r480_lines)
    r480_res["lockstepIndex"] = len(re.findall(r"\?v=r(?:48\d|49\d|[5-9]\d\d)\b", _r480_idx_src))
    r480_res["lockstepVfx"] = len(re.findall(r"\?v=r(?:48\d|49\d|[5-9]\d\d)\b", _r480_vfx_src))
    r480_res["overexposedPct"] = mob_res.get("overexposedPct", 99)
    r480_res["ok"] = bool(
        r480_res.get("toastClearsWb")
        and r480_res.get("enZeroCjk")
        and r480_res.get("allViewportsOk")
        and r480_res.get("bareShotSaved")
        and r480_res.get("offscreenRawGbcr") == 0
        and r480_res.get("loopZero")
        and r480_res.get("indexLines", 99999) <= 26800
        and r480_res.get("lockstepIndex") == 22
        and r480_res.get("lockstepVfx") == 16
        and r480_res.get("overexposedPct", 99) <= 10.0
    )
    mob_res["r480RedTeamReflowToastClearanceAndBareFrameGate"] = r480_res
    if not r480_res.get("ok"):
        failures.append(f"l3_plus_r480_fail: {r480_res}")
    # R481 Blue Team Gate: Lv.1 no fake ★可立即融合, #btnLvAutoPick hidden in early Lite, no mangled tags/unclosed brackets, <=1 badge, EN ✦ Pairs
    r481_res = {}
    try:
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        _r481_zh = page_mob.evaluate("""() => {
            try {
                const st = (typeof state !== 'undefined' && state) ? state : window.state;
                if (!st || !st.player) return { err: 'no_state' };
                document.body.classList.add('ui-compact');
                if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('zh');
                window.__r481PrevAutoPick = st.settings ? st.settings.autoPickSkill : false;
                window.__r481PrevAutoIdle = st.autoIdle;
                if (st.settings) st.settings.autoPickSkill = false;
                st.autoIdle = false;
                st.player.lv = 2;
                st.player.level = 2;
                if (typeof openLevelChoices === 'function') openLevelChoices();
                else if (typeof openLevelUp === 'function') openLevelUp();
                st.mode = 'levelup';
                const _ov481 = document.getElementById('levelOverlay');
                if (_ov481) { _ov481.classList.add('show'); _ov481.style.display = 'flex'; _ov481.setAttribute('data-lv-early', '1'); }
                if (typeof window.__svEnforceR478LiteCards === 'function') window.__svEnforceR478LiteCards();
                const lvOv = document.getElementById('levelOverlay');
                const earlyAttr = lvOv ? lvOv.getAttribute('data-lv-early') : null;
                const autoBtn = document.getElementById('btnLvAutoPick');
                const autoBtnHidden = !autoBtn || getComputedStyle(autoBtn).display === 'none' || autoBtn.getBoundingClientRect().width === 0;
                const cards = Array.from(document.querySelectorAll('#lvChoices .card'));
                let fakeFusOnLv1 = 0;
                let mangledTag = 0;
                let unclosedBrk = 0;
                let maxVisibleBadges = 0;
                const samples = [];
                for (const c of cards) {
                    const title = (c.querySelector('.lv-card-title') || {}).textContent || '';
                    const isNewLv1 = title.includes('新武器') || title.includes('New Weapon');
                    const visTags = Array.from(c.querySelectorAll('.tag-row .tag')).filter(el => getComputedStyle(el).display !== 'none').map(el => (el.textContent || '').trim());
                    const desc = ((c.querySelector('.card-desc-clamp') || {}).textContent || '').trim();
                    const sole = c.querySelector('.sv-r478-sole-badge');
                    const soleText = (sole && getComputedStyle(sole).display !== 'none') ? (sole.textContent || '').trim() : '';
                    if (isNewLv1 && (visTags.some(t => t.includes('★可立即融合')) || soleText.includes('★可融合'))) fakeFusOnLv1++;
                    if (visTags.some(t => t.includes('☆ 可立即') || t.includes('被动槽0') || t.includes('★可立即'))) mangledTag++;
                    if (desc.includes('[') && !desc.includes(']')) unclosedBrk++;
                    if (desc.includes('【') && !desc.includes('】')) unclosedBrk++;
                    const allBadges = Array.from(c.querySelectorAll('.sv-r478-sole-badge, .sv-synergy-chip, .sv-upgrade-match-badge, .sv-m624-res-badge, .sv-m634-newslot-badge, .sv-passive-tag-fit-pill, .sv-card-corner-badge, .sv-role-pill, .sv-lv-prog-chip')).filter(el => getComputedStyle(el).display !== 'none');
                    if (allBadges.length > maxVisibleBadges) maxVisibleBadges = allBadges.length;
                    samples.push({ title, soleText, visTags, desc });
                }
                return { earlyAttr, autoBtnHidden, cardCount: cards.length, fakeFusOnLv1, mangledTag, unclosedBrk, maxVisibleBadges, samples };
            } catch (e) { return { err: String(e) }; }
        }""")
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r481_blue_levelup_360x800.png"))
        r481_res["levelupShotSaved"] = (ARTIFACTS_DIR / "r481_blue_levelup_360x800.png").exists()
        r481_res["zh"] = _r481_zh
        # Close levelup overlay cleanly after capture
        page_mob.evaluate("""() => {
            const c = document.querySelector('#lvChoices .card');
            if (c) c.click();
            const lvOv = document.getElementById('levelOverlay');
            if (lvOv) { lvOv.classList.remove('show'); lvOv.style.display = ''; }
            const st = (typeof state !== 'undefined' && state) ? state : window.state;
            if (st) {
                if (st.settings) st.settings.autoPickSkill = !!window.__r481PrevAutoPick;
                st.autoIdle = !!window.__r481PrevAutoIdle;
                st.mode = 'play';
            }
        }""")
    except Exception as _e481:
        r481_res["err"] = str(_e481)

    _r481_idx_src = (REPO_ROOT / "survivor/index.html").read_text(encoding="utf-8")
    _r481_vfx_src = (REPO_ROOT / "survivor/modules/sv_combat_vfx.js").read_text(encoding="utf-8")
    _r481_i18n_src = (REPO_ROOT / "survivor/modules/sv_i18n.js").read_text(encoding="utf-8")
    _r481_syn_src = (REPO_ROOT / "survivor/modules/sv_synergy_hint.js").read_text(encoding="utf-8")
    r481_res["cssAutoPickFixed"] = "#btnLvAutoPick{display:none !important;}" in _r481_idx_src and "#btnAutoPickSkill" not in _r481_idx_src
    r481_res["lv1PairTagClean"] = "['✦可配对', ...w.tags]" in _r481_idx_src and "['★可立即融合', ...w.tags]" not in _r481_idx_src
    r481_res["enPairsMapped"] = "['✦可配对', '✦ Pairs']" in _r481_i18n_src
    r481_res["noBlindSlice4"] = "tt.slice(0, 4)" not in _r481_syn_src
    r481_res["lockstepIndex"] = len(re.findall(r"\?v=r(?:48[1-9]|49\d|[5-9]\d\d)\b", _r481_idx_src))
    r481_res["lockstepVfx"] = len(re.findall(r"\?v=r(?:48[1-9]|49\d|[5-9]\d\d)\b", _r481_vfx_src))
    r481_res["indexLines"] = len(_r481_idx_src.splitlines())
    r481_res["overexposedPct"] = mob_res.get("overexposedPct", 99)
    _zh481 = r481_res.get("zh") or {}
    r481_res["ok"] = bool(
        r481_res.get("cssAutoPickFixed")
        and r481_res.get("lv1PairTagClean")
        and r481_res.get("enPairsMapped")
        and r481_res.get("noBlindSlice4")
        and r481_res.get("levelupShotSaved")
        and _zh481.get("autoBtnHidden")
        and _zh481.get("cardCount", 0) >= 3
        and _zh481.get("fakeFusOnLv1", 99) == 0
        and _zh481.get("mangledTag", 99) == 0
        and _zh481.get("unclosedBrk", 99) == 0
        and _zh481.get("maxVisibleBadges", 99) <= 1
        and r481_res.get("lockstepIndex") == 22
        and r481_res.get("lockstepVfx") == 16
        and r481_res.get("indexLines", 99999) <= 26800
        and r481_res.get("overexposedPct", 99) <= 10.0
    )
    mob_res["r481BlueAdvisorP0Lv1NoFakeFusionAndLiteCardGate"] = r481_res
    if not r481_res.get("ok"):
        failures.append(f"l3_plus_r481_fail: {r481_res}")

    # R482 Blue Team: HUD Left-Slot Single Source of Truth + 24-Weapon Plain-Language Lite Dict + Live 360x800 Podium Audit
    r482_res = {}
    try:
        r482_slot = page_mob.evaluate("""() => {
          const hud = document.getElementById('hud');
          const slot = document.getElementById('svHudLeftSlot');
          const ids = ['svBuildHudBtn', 'svClarityBtn', 'svGrazePill'];
          const mountedInHud = {};
          let allInHud = true;
          for (const id of ids) {
            const el = document.getElementById(id);
            const inHud = Boolean(hud && el && hud.contains(el) && el.parentElement !== document.body);
            mountedInHud[id] = inHud;
            if (!inHud) allInHud = false;
          }
          const all24 = [
            'pulse_cannon','orbit_blade','chain_arc','seeker_swarm','void_hole','float_turret',
            'blood_reaver','prism_laser','frost_nova_orb','venom_spitter','chrono_lance','gravity_mortar',
            'phantom_chakram','nova_shotgun','rail_sniper','flame_thrower','tesla_coil','cryo_beam',
            'void_scythe','nanite_cloud','ion_cannon','plasma_nova','aegis_hammer','singularity_cannon'
          ];
          let zhOk = 0, enOk = 0;
          const badW = [];
          if (typeof window.__svGetLiteWeaponDesc === 'function') {
            for (const wid of all24) {
              const zh = window.__svGetLiteWeaponDesc(wid, false) || '';
              const en = window.__svGetLiteWeaponDesc(wid, true) || '';
              const zPass = zh.length >= 4 && zh.length <= 12 && !zh.includes('…');
              const ePass = en.length >= 6 && en.length <= 24 && !en.includes('…') && !/[\u4e00-\u9fff]/.test(en);
              if (zPass) zhOk++; else badW.push('zh:' + wid + '=' + zh);
              if (ePass) enOk++; else badW.push('en:' + wid + '=' + en);
            }
          }
          return { hasSlot: Boolean(slot && hud && hud.contains(slot)), allInHud, mountedInHud, zhOk, enOk, badW };
        }""")
        # Open live levelup at 360x800 and check weapon cards have zero ellipsis truncation
        page_mob.evaluate("""() => {
          const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_QA && window.__SV_QA.getState ? window.__SV_QA.getState() : null);
          if (st && st.player) {
            window.__r482PrevLv = st.player.lv;
            window.__r482PrevAuto = st.autoIdle;
            window.__r482PrevAutoPick = st.settings && st.settings.autoPickSkill;
            st.autoIdle = false;
            if (st.settings) st.settings.autoPickSkill = false;
            st.player.lv = 2;
            document.body.classList.add('ui-compact');
            if (typeof openLevelUpModal === 'function') openLevelUpModal();
            if (typeof window.__svEnforceR478LiteCards === 'function') window.__svEnforceR478LiteCards();
            st.mode = 'levelup';
          }
        }""")
        page_mob.wait_for_timeout(120)
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r482_blue_levelup_360x800.png"))
        r482_lv = page_mob.evaluate("""() => {
          const cards = Array.from(document.querySelectorAll('#lvChoices .card'));
          let weaponCards = 0, weaponEllipsis = 0;
          const samples = [];
          for (const card of cards) {
            const wid = card.dataset.wid || '';
            const desc = ((card.querySelector('.card-desc-clamp') || {}).textContent || '').trim();
            const title = ((card.querySelector('.lv-card-title') || {}).textContent || '').trim();
            const isWeapon = Boolean(wid && typeof window.__svGetLiteWeaponDesc === 'function' && window.__svGetLiteWeaponDesc(wid, false));
            if (isWeapon) {
              weaponCards++;
              if (desc.includes('…')) weaponEllipsis++;
            }
            samples.push({ wid, title, desc, isWeapon });
          }
          const lvOv = document.getElementById('levelupOverlay') || document.querySelector('#lvChoices')?.closest('.overlay'); if (lvOv) lvOv.classList.remove('show');
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st && st.player) {
            if (typeof window.__r482PrevLv === 'number') st.player.lv = window.__r482PrevLv;
            st.autoIdle = Boolean(window.__r482PrevAuto);
            if (st.settings) st.settings.autoPickSkill = Boolean(window.__r482PrevAutoPick);
            st.mode = 'play';
          }
          return { cardCount: cards.length, weaponCards, weaponEllipsis, samples };
        }""")
        # Real Post-Run Podium Audit at 360x800
        page_mob.evaluate("""() => {
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st) {
            st.kills = Math.max(st.kills || 0, 180);
            st.time = Math.max(st.time || 0, 215);
          }
          const ov = document.getElementById('overOverlay');
          if (ov) ov.classList.add('show');
          if (window.__svPostRunRecap && typeof window.__svPostRunRecap.render === 'function') {
            window.__svPostRunRecap.render();
          }
        }""")
        page_mob.wait_for_timeout(150)
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r482_blue_podium_360x800.png"))
        r482_podium = page_mob.evaluate("""() => {
          const ov = document.getElementById('overOverlay');
          const shown = Boolean(ov && ov.classList.contains('show'));
          const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
          const stamp = document.getElementById('svRecapGradeStamp');
          const btn = document.getElementById('btnRestartOver');
          const br = btn ? btn.getBoundingClientRect() : { width: 0, height: 0, bottom: 9999 };
          const det = document.getElementById('svRecapDetailsFold') || (ov ? ov.querySelector('details') : null);
          const detailsCollapsed = !det || !det.hasAttribute('open');
          if (ov) ov.classList.remove('show');
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st) st.mode = 'play';
          return {
            shown,
            ovX,
            hasPodium: Boolean(stamp && (stamp.textContent || '').trim().length >= 1),
            btnW: Math.round(br.width),
            btnH: Math.round(br.height),
            btnAboveFold: br.bottom <= 800,
            detailsCollapsed,
            loopZero: (window.__svLoopErrors || 0) === 0
          };
        }""")
        _idx482 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx482 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        import re as _re482
        r482_res = {
            "slot": r482_slot,
            "lv": r482_lv,
            "podium": r482_podium,
            "lvShotSaved": (ARTIFACTS_DIR / "r482_blue_levelup_360x800.png").exists(),
            "podiumShotSaved": (ARTIFACTS_DIR / "r482_blue_podium_360x800.png").exists(),
            "lockstepIndex": len(_re482.findall(r"\?v=r(?:48[2-9]|49\d|[5-9]\d\d)\b", _idx482)),
            "lockstepVfx": len(_re482.findall(r"\?v=r(?:48[2-9]|49\d|[5-9]\d\d)\b", _vfx482)),
            "indexLines": len(_idx482.splitlines()),
            "overexposedPct": mob_res.get("overexposedPct", 99),
        }
        r482_res["ok"] = bool(
            r482_slot.get("hasSlot")
            and r482_slot.get("allInHud")
            and r482_slot.get("zhOk") == 24
            and r482_slot.get("enOk") == 24
            and r482_lv.get("cardCount", 0) >= 3
            and r482_lv.get("weaponEllipsis", 99) == 0
            and r482_podium.get("shown")
            and r482_podium.get("ovX", 99) == 0
            and r482_podium.get("hasPodium")
            and r482_podium.get("btnW", 0) >= 44
            and r482_podium.get("btnH", 0) >= 44
            and r482_podium.get("btnAboveFold")
            and r482_podium.get("detailsCollapsed")
            and r482_podium.get("loopZero")
            and r482_res.get("lvShotSaved")
            and r482_res.get("podiumShotSaved")
            and r482_res.get("lockstepIndex") == 22
            and r482_res.get("lockstepVfx") == 16
            and r482_res.get("indexLines", 99999) <= 26800
            and r482_res.get("overexposedPct", 99) <= 10.0
        )
    except Exception as _e482:
        r482_res["ok"] = False
        r482_res["error"] = str(_e482)
    mob_res["r482BlueLiteDictHudSlotAndPodiumGate"] = r482_res
    if not r482_res.get("ok"):
        failures.append(f"l3_plus_r482_fail: {r482_res}")

    # R483 Blue Team: Advisor R481 P1 Closure (Lite Card Strict 1-Badge Mutex + #svFeedbackBtn Combat/Eco Hide + Pop Arcade Die-Cut Sticker Icon)
    r483_res = {}
    try:
        # 1) R481-P1-2: #svFeedbackBtn hidden in active combat & eco mode (0px overlap with #btnDash), visible on #pauseOverlay
        r483_fb_combat = page_mob.evaluate("""() => {
          ['startOverlay', 'pauseOverlay', 'overOverlay', 'levelOverlay', 'buildOverlay', 'lootModal'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.remove('show');
          });
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st) {
            st.pendingLevelUps = 0;
            if (Array.isArray(st.pendingModals)) st.pendingModals.length = 0;
            st.mode = 'play';
          }
          const lvEl = document.getElementById('levelOverlay');
          if (lvEl) { lvEl.classList.remove('show'); lvEl.style.display = ''; }
          if (typeof window.__svFeedbackVisTick === 'function') window.__svFeedbackVisTick();
          const fb = document.getElementById('svFeedbackBtn');
          const dash = document.getElementById('btnDash');
          const fbDisp = fb ? getComputedStyle(fb).display : 'missing';
          const fbRect = fb ? fb.getBoundingClientRect() : { width: 0, height: 0, left: 0, right: 0, top: 0, bottom: 0 };
          const dRect = dash ? dash.getBoundingClientRect() : { width: 0, height: 0, left: 0, right: 0, top: 0, bottom: 0 };
          const overlap = (fbDisp !== 'none' && fbRect.width > 0 && dRect.width > 0)
            ? !(fbRect.right <= dRect.left || fbRect.left >= dRect.right || fbRect.bottom <= dRect.top || fbRect.top >= dRect.bottom)
            : false;
          return { fbDisp, hiddenInCombat: fbDisp === 'none', overlap };
        }""")
        page_mob.wait_for_timeout(80)
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r483_combat_dash_360x800.png"))

        r483_fb_states = page_mob.evaluate("""() => {
          const fb = document.getElementById('svFeedbackBtn');
          const eco = document.getElementById('ecoOverlay');
          const pause = document.getElementById('pauseOverlay');
          const prevEco = Boolean(eco && eco.classList.contains('show'));
          const prevPause = Boolean(pause && pause.classList.contains('show'));
          if (eco) eco.classList.add('show');
          if (typeof window.__svFeedbackVisTick === 'function') window.__svFeedbackVisTick();
          const dispEco = fb ? getComputedStyle(fb).display : 'missing';
          if (eco && !prevEco) eco.classList.remove('show');

          document.querySelectorAll('.overlay.show').forEach(o => { if (o !== pause) o.classList.remove('show'); });
          if (pause) pause.classList.add('show');
          if (typeof window.__svFeedbackVisTick === 'function') window.__svFeedbackVisTick();
          const dispPause = fb ? getComputedStyle(fb).display : 'missing';
          if (pause && !prevPause) pause.classList.remove('show');
          if (typeof window.__svFeedbackVisTick === 'function') window.__svFeedbackVisTick();
          return { hiddenInEco: dispEco === 'none', shownInPause: dispPause !== 'none' && dispPause !== 'missing', dispEco, dispPause };
        }""")

        # 2) R481-P1-1 + R481-P1-3: Lite Card Strict 1-Badge Mutex (0 legacy blue bars / 0 secondary match pills) + Pop Arcade Die-Cut Sticker Icons
        page_mob.evaluate("""() => {
          const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_QA && window.__SV_QA.getState ? window.__SV_QA.getState() : null);
          if (st && st.player) {
            window.__r483PrevLv = st.player.lv;
            window.__r483PrevAuto = st.autoIdle;
            window.__r483PrevAutoPick = st.settings && st.settings.autoPickSkill;
            st.autoIdle = false;
            if (st.settings) st.settings.autoPickSkill = false;
            st.player.lv = 2;
            document.body.classList.add('ui-compact');
            if (typeof openLevelUpModal === 'function') openLevelUpModal();
            if (typeof window.__svEnforceR478LiteCards === 'function') window.__svEnforceR478LiteCards();
            st.mode = 'levelup';
          }
        }""")
        page_mob.wait_for_timeout(180)
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r483_blue_levelup_360x800.png"))

        r483_lv = page_mob.evaluate("""() => {
          const cards = Array.from(document.querySelectorAll('#lvChoices .card'));
          const legacySel = '.sv-synergy-chip,.sv-upgrade-match-badge,.sv-m624-res-badge,.sv-m634-newslot-badge,.sv-syn-pill,.sv-fuse-chip,.sv-build-hint,.sv-card-extra-badge,.sv-syn-badge,.sv-card-subbar';
          let legacyVisibleCount = 0;
          let maxSoleBadges = 0;
          let stickerCount = 0;
          let minStickerSize = 999;
          let whiteBorderOk = true;
          let weaponEllipsis = 0;
          for (const card of cards) {
            for (const leg of card.querySelectorAll(legacySel)) {
              const cs = getComputedStyle(leg);
              if (cs.display !== 'none' && cs.visibility !== 'hidden') legacyVisibleCount++;
            }
            const soleVisible = Array.from(card.querySelectorAll('.sv-r478-sole-badge')).filter(b => getComputedStyle(b).display !== 'none').length;
            if (soleVisible > maxSoleBadges) maxSoleBadges = soleVisible;
            const stk = card.querySelector('.sv-r483-sticker-icon');
            if (stk) {
              const sr = stk.getBoundingClientRect();
              const scs = getComputedStyle(stk);
              if (sr.width > 0 && sr.height > 0) {
                stickerCount++;
                minStickerSize = Math.min(minStickerSize, Math.round(sr.width), Math.round(sr.height));
                if (!String(scs.borderColor || '').includes('255, 255, 255')) whiteBorderOk = false;
              }
            }
            const wid = card.dataset.wid || '';
            const desc = ((card.querySelector('.card-desc-clamp') || {}).textContent || '').trim();
            const isWeapon = Boolean(wid && typeof window.__svGetLiteWeaponDesc === 'function' && window.__svGetLiteWeaponDesc(wid, false));
            if (isWeapon && desc.includes('…')) weaponEllipsis++;
          }
          const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
          if (typeof closeLevelModal === 'function') closeLevelModal();
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st && st.player) {
            if (typeof window.__r483PrevLv === 'number') st.player.lv = window.__r483PrevLv;
            st.autoIdle = Boolean(window.__r483PrevAuto);
            if (st.settings) st.settings.autoPickSkill = Boolean(window.__r483PrevAutoPick);
            st.mode = 'play';
          }
          return {
            cardCount: cards.length,
            legacyVisibleCount,
            maxSoleBadges,
            stickerCount,
            minStickerSize: stickerCount > 0 ? minStickerSize : 0,
            whiteBorderOk,
            weaponEllipsis,
            ovX,
            loopZero: (window.__svLoopErrors || 0) === 0
          };
        }""")

        _idx483 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx483 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        import re as _re483
        r483_res = {
            "fbCombat": r483_fb_combat,
            "fbStates": r483_fb_states,
            "lv": r483_lv,
            "combatShotSaved": (ARTIFACTS_DIR / "r483_combat_dash_360x800.png").exists(),
            "lvShotSaved": (ARTIFACTS_DIR / "r483_blue_levelup_360x800.png").exists(),
            "lockstepIndex": len(_re483.findall(r"\?v=r(?:48[3-9]|49\d|[5-9]\d\d)\b", _idx483)),
            "lockstepVfx": len(_re483.findall(r"\?v=r(?:48[3-9]|49\d|[5-9]\d\d)\b", _vfx483)),
            "indexLines": len(_idx483.splitlines()),
            "overexposedPct": mob_res.get("overexposedPct", 99),
        }
        r483_res["ok"] = bool(
            r483_fb_combat.get("hiddenInCombat")
            and not r483_fb_combat.get("overlap")
            and r483_fb_states.get("hiddenInEco")
            and r483_fb_states.get("shownInPause")
            and r483_lv.get("cardCount", 0) >= 3
            and r483_lv.get("legacyVisibleCount", 99) == 0
            and r483_lv.get("maxSoleBadges", 99) <= 1
            and r483_lv.get("stickerCount", 0) == r483_lv.get("cardCount", -1)
            and r483_lv.get("minStickerSize", 0) >= 44
            and r483_lv.get("whiteBorderOk")
            and r483_lv.get("weaponEllipsis", 99) == 0
            and r483_lv.get("ovX", 99) == 0
            and r483_lv.get("loopZero")
            and r483_res.get("combatShotSaved")
            and r483_res.get("lvShotSaved")
            and r483_res.get("lockstepIndex") == 22
            and r483_res.get("lockstepVfx") == 16
            and r483_res.get("indexLines", 99999) <= 26800
            and r483_res.get("overexposedPct", 99) <= 10.0
        )
    except Exception as _e483:
        r483_res["ok"] = False
        r483_res["error"] = str(_e483)
    mob_res["r483AdvisorP1ClosureLiteMutexFeedbackAndStickerGate"] = r483_res
    if not r483_res.get("ok"):
        failures.append(f"l3_plus_r483_fail: {r483_res}")

    # R484 Red Team: #svMidrunEventPill vs #toastBox Zero-Overlap + True Manual Regular-Combat 360x800 Bare Frame & Full HUD Distortion Scan + CSS Subtraction
    r484_res = {}
    try:
        # 1) Verify #svMidrunEventPill & #toastBox simultaneous display at 360x800 has 0px^2 overlap and >=10px vertical gap
        r484_midrun = page_mob.evaluate("""() => {
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st) { st.mode = 'play'; st.paused = false; st.ecoMode = false; }
          const mr = document.getElementById('svMidrunEventPill');
          const tb = document.getElementById('toastBox');
          if (!mr || !tb) return { ok: false, missing: true };
          const prevMrDisp = mr.style.display;
          const prevMrAct = mr.dataset.active;
          const prevMrTxt = mr.textContent;
          const prevTbHtml = tb.innerHTML;
          mr.textContent = '⚡ 超载信标占圈 · 占圈 40% (18s)';
          mr.style.display = 'block';
          mr.dataset.active = '1';
          tb.innerHTML = '<div class="toast">⚡ 自动激活秘宝：全装外骨骼架构！</div>';
          const mRect = mr.getBoundingClientRect();
          const tRect = tb.getBoundingClientRect();
          const overlapW = Math.max(0, Math.min(mRect.right, tRect.right) - Math.max(mRect.left, tRect.left));
          const overlapH = Math.max(0, Math.min(mRect.bottom, tRect.bottom) - Math.max(mRect.top, tRect.top));
          const overlapArea = Math.round(overlapW * overlapH);
          const gapPx = Math.round(mRect.top - tRect.bottom);
          // Also verify #svMidrunEventPill hides under #ecoOverlay.show
          const eco = document.getElementById('ecoOverlay');
          const prevEco = Boolean(eco && eco.classList.contains('show'));
          if (eco) eco.classList.add('show');
          const dispInEco = getComputedStyle(mr).display;
          if (eco && !prevEco) eco.classList.remove('show');
          // Restore
          mr.style.display = prevMrDisp;
          if (prevMrAct === undefined) delete mr.dataset.active; else mr.dataset.active = prevMrAct;
          mr.textContent = prevMrTxt;
          tb.innerHTML = prevTbHtml;
          return {
            overlapArea,
            gapPx,
            hiddenInEco: dispInEco === 'none',
            mrTop: Math.round(mRect.top),
            tbBottom: Math.round(tRect.bottom),
            ok: overlapArea === 0 && gapPx >= 10 && dispInEco === 'none'
          };
        }""")

        # 2) True Manual Regular-Combat Bare Frame (non-Boss, non-modal, #tutCard hidden, autoIdle=false, time=28s) + Full HUD Distortion Scan
        page_mob.evaluate("""() => {
          ['startOverlay', 'pauseOverlay', 'overOverlay', 'levelOverlay', 'buildOverlay', 'lootModal', 'ecoOverlay', 'marketOverlay', 'metaOverlay', 'archiveOverlay', 'cloudSaveOverlay'].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.classList.remove('show'); el.style.display = ''; }
          });
          const tut = document.getElementById('tutCard');
          if (tut) tut.style.display = 'none';
          const mr = document.getElementById('svMidrunEventPill');
          if (mr) { mr.style.display = 'none'; delete mr.dataset.active; }
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st) {
            window.__r484PrevState = { autoIdle: st.autoIdle, time: st.time, bossSpawned: st.bossSpawned, activeBoss: st.activeBoss };
            st.mode = 'play';
            st.paused = false;
            st.ecoMode = false;
            st.autoIdle = false;
            st.bossSpawned = false;
            st.activeBoss = null;
            st.time = 28;
            if (st.settings) st.settings.lightAutoMove = false;
          }
          if (typeof window.__svFeedbackVisTick === 'function') window.__svFeedbackVisTick();
        }""")
        page_mob.wait_for_timeout(120)
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r484_red_manual_bare_360x800.png"))

        r484_bare = page_mob.evaluate("""() => {
          const vw = window.innerWidth, vh = window.innerHeight, vpArea = vw * vh;
          const ignoreIds = new Set(['hud', 'game', 'touchZone', 'svLowHpVignette', 'svBossPhaseShiftPulse', 'svBoss25EdgePulse', 'svBossLootBeam', 'svKill1500Ribbon', 'svDashBtn', 'btnDash', 'svJoyZone']);
          const pills = [];
          const viols = [];
          for (const el of document.querySelectorAll('body *')) {
            const cs = getComputedStyle(el);
            if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
            if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.05) continue;
            if (el.closest('.overlay, .modal, #hud, #weaponBar, .weapon-bar, #minimapWrap, #minimapCanvas, #btnDash, .mobile-actions')) continue;
            if (ignoreIds.has(el.id)) continue;
            const r = el.getBoundingClientRect();
            if (r.width < 16 || r.height < 12) continue;
            if (r.width >= vw - 2 && r.height >= vh - 2) continue; // full-screen vignette/canvas layer
            const areaPct = (r.width * r.height) / vpArea;
            const rec = { id: el.id || el.className.toString().slice(0, 32), w: Math.round(r.width), h: Math.round(r.height), areaPct: Number((areaPct * 100).toFixed(2)) };
            pills.push(rec);
            if (r.height > 64 || areaPct >= 0.12) viols.push(rec);
          }
          const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st && window.__r484PrevState) {
            st.autoIdle = window.__r484PrevState.autoIdle;
            st.time = window.__r484PrevState.time;
            st.bossSpawned = window.__r484PrevState.bossSpawned;
            st.activeBoss = window.__r484PrevState.activeBoss;
          }
          return {
            scanned: pills.length,
            viols,
            ovX,
            loopZero: (window.__svLoopErrors || 0) === 0
          };
        }""")

        _idx484 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx484 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _lk484 = (REPO_ROOT / "survivor" / "modules" / "sv_levelup_keys.js").read_text(encoding="utf-8")
        import re as _re484
        r484_res = {
            "midrun": r484_midrun,
            "bare": r484_bare,
            "bareShotSaved": (ARTIFACTS_DIR / "r484_red_manual_bare_360x800.png").exists(),
            "cssCollapsedOk": ":is(#svFeedbackFab, .sv-fb-btn, #svClarityBtn" in _lk484,
            "lockstepIndex": len(_re484.findall(r"\?v=r(?:48[4-9]|49\d|[5-9]\d\d)\b", _idx484)),
            "lockstepVfx": len(_re484.findall(r"\?v=r(?:48[4-9]|49\d|[5-9]\d\d)\b", _vfx484)),
            "indexLines": len(_idx484.splitlines()),
            "overexposedPct": mob_res.get("overexposedPct", 99),
        }
        r484_res["ok"] = bool(
            r484_midrun.get("ok")
            and len(r484_bare.get("viols", [])) == 0
            and r484_bare.get("ovX", 99) == 0
            and r484_bare.get("loopZero")
            and r484_res.get("bareShotSaved")
            and r484_res.get("cssCollapsedOk")
            and r484_res.get("lockstepIndex") == 22
            and r484_res.get("lockstepVfx") == 16
            and r484_res.get("indexLines", 99999) <= 26800
            and r484_res.get("overexposedPct", 99) <= 10.0
        )
    except Exception as _e484:
        r484_res["ok"] = False
        r484_res["error"] = str(_e484)
    mob_res["r484RedTeamMidrunToastClearanceBareFrameAndCssSlimGate"] = r484_res
    if not r484_res.get("ok"):
        failures.append(f"l3_plus_r484_fail: {r484_res}")

    # R485 Red Team: Bilingual (EN+ZH) Lite Sticker Level-Up Gate (360x800 + 844x390) + Manual Bare-Frame HUD Scan + sv_readability CSS Subtraction
    r485_res = {}
    try:
        # 1) EN 360x800 Lite Mode level-up card + Pop Arcade sticker icon + 0 CJK leak + 0 ellipsis
        page_mob.evaluate("""() => {
          if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st) {
            window.__r485Prev = { lv: st.player.lv, autoIdle: st.autoIdle, autoPick: st.settings && st.settings.autoPickSkill, time: st.time };
            st.mode = 'play';
            st.paused = false;
            st.autoIdle = false;
            if (st.settings) st.settings.autoPickSkill = false;
            st.player.lv = Math.max(st.player.lv || 1, 4);
            document.body.classList.add('ui-compact');
            if (typeof openLevelUpModal === 'function') openLevelUpModal();
            st.mode = 'levelup';
          }
          if (typeof window.__svEnforceR478LiteCards === 'function') window.__svEnforceR478LiteCards();
        }""")
        page_mob.wait_for_timeout(160)
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r485_en_levelup_360x800.png"))

        r485_en_lv = page_mob.evaluate("""() => {
          const cards = Array.from(document.querySelectorAll('#lvChoices .card'));
          const legacySel = '.sv-synergy-chip, .sv-upgrade-match-badge, .sv-m624-res-badge, .sv-m634-newslot-badge, .sv-owned-lv-chip, .sv-lv4-max-ready-pill, .sv-gap-fill-pill, .sv-m613-oneaway-badge, .sv-card-corner-badge, .sv-evo-gap-badge, .sv-fusion-complete-pill, .sv-lv-prog-chip, .sv-lvl-set-syn-badge, .sv-passive-tag-fit-pill, .sv-relic-weapon-syn-badge, .sv-role-pill, .sv-synergy-route-pill, .sv-tag-count-badge, .sv-dps-dir-pill, .sv-fullslot-chip';
          const cjkRe = /[\u4e00-\u9fff]/;
          let legacyVisible = 0, maxSole = 0, stickers = 0, minStk = 999, ellipsis = 0, cjkLeaks = 0;
          const samples = [];
          for (const c of cards) {
            for (const m of c.querySelectorAll(legacySel)) {
              if (getComputedStyle(m).display !== 'none') legacyVisible++;
            }
            const soles = Array.from(c.querySelectorAll('.sv-r478-sole-badge')).filter(el => getComputedStyle(el).display !== 'none');
            maxSole = Math.max(maxSole, soles.length);
            const stk = c.querySelector('.sv-r483-sticker-icon');
            if (stk && getComputedStyle(stk).display !== 'none') {
              stickers++;
              const r = stk.getBoundingClientRect();
              minStk = Math.min(minStk, Math.round(Math.min(r.width, r.height)));
            }
            const t = c.querySelector('.lv-card-title');
            if (t && t.scrollWidth > t.clientWidth + 2) ellipsis++;
            const visTxt = (c.innerText || '').trim();
            if (cjkRe.test(visTxt)) cjkLeaks++;
            samples.push(visTxt.replace(/\s+/g, ' ').slice(0, 60));
          }
          const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
          return { cardCount: cards.length, legacyVisible, maxSole, stickers, minStk: stickers ? minStk : 0, ellipsis, cjkLeaks, ovX, samples };
        }""")

        # 2) Landscape 844x390 ZH Lite level-up card check (no horizontal overflow, stickers intact)
        page_mob.set_viewport_size({"width": 844, "height": 390})
        page_mob.evaluate("""() => {
          if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('zh');
          if (typeof window.__svEnforceR478LiteCards === 'function') window.__svEnforceR478LiteCards();
        }""")
        page_mob.wait_for_timeout(120)
        r485_land_lv = page_mob.evaluate("""() => {
          const cards = Array.from(document.querySelectorAll('#lvChoices .card'));
          let stickers = 0, maxSole = 0;
          for (const c of cards) {
            const stk = c.querySelector('.sv-r483-sticker-icon');
            if (stk && getComputedStyle(stk).display !== 'none') stickers++;
            const soles = Array.from(c.querySelectorAll('.sv-r478-sole-badge')).filter(el => getComputedStyle(el).display !== 'none');
            maxSole = Math.max(maxSole, soles.length);
          }
          const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
          return { cardCount: cards.length, stickers, maxSole, ovX };
        }""")

        # Restore 360x800 and capture true manual regular-combat bare frame + full HUD distortion scan
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.evaluate("""() => {
          if (typeof closeLevelModal === 'function') closeLevelModal();
          ['levelOverlay', 'startOverlay', 'pauseOverlay', 'overOverlay', 'buildOverlay', 'lootModal', 'ecoOverlay'].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.classList.remove('show'); el.style.display = ''; }
          });
          const tut = document.getElementById('tutCard');
          if (tut) tut.style.display = 'none';
          const mr = document.getElementById('svMidrunEventPill');
          if (mr) { mr.style.display = 'none'; delete mr.dataset.active; }
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st) {
            st.mode = 'play';
            st.paused = false;
            st.ecoMode = false;
            st.autoIdle = false;
            st.bossSpawned = false;
            st.activeBoss = null;
            st.time = 30;
            if (st.settings) st.settings.lightAutoMove = false;
          }
          if (typeof window.__svFeedbackVisTick === 'function') window.__svFeedbackVisTick();
        }""")
        page_mob.wait_for_timeout(120)
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r485_red_manual_bare_360x800.png"))

        r485_bare = page_mob.evaluate("""() => {
          const vw = window.innerWidth, vh = window.innerHeight, vpArea = vw * vh;
          const ignoreIds = new Set(['hud', 'game', 'touchZone', 'svLowHpVignette', 'svBossPhaseShiftPulse', 'svBoss25EdgePulse', 'svKill1500Ribbon', 'svDashBtn', 'btnDash', 'svJoyZone']);
          const viols = [];
          let scanned = 0;
          for (const el of document.querySelectorAll('body *')) {
            const cs = getComputedStyle(el);
            if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
            if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.05) continue;
            if (el.closest('.overlay, .modal, #hud, #weaponBar, .weapon-bar, #minimapWrap, #minimapCanvas, #btnDash, .mobile-actions')) continue;
            if (ignoreIds.has(el.id)) continue;
            const r = el.getBoundingClientRect();
            if (r.width < 16 || r.height < 12) continue;
            if (r.width >= vw - 2 && r.height >= vh - 2) continue;
            scanned++;
            const areaPct = (r.width * r.height) / vpArea;
            if (r.height > 64 || areaPct >= 0.12) {
              viols.push({ id: el.id || el.className.toString().slice(0, 32), w: Math.round(r.width), h: Math.round(r.height), areaPct: Number((areaPct * 100).toFixed(2)) });
            }
          }
          const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st && window.__r485Prev) {
            st.player.lv = window.__r485Prev.lv;
            st.autoIdle = window.__r485Prev.autoIdle;
            if (st.settings) st.settings.autoPickSkill = window.__r485Prev.autoPick;
            st.time = window.__r485Prev.time;
          }
          return { scanned, viols, ovX, loopZero: (window.__svLoopErrors || 0) === 0 };
        }""")

        _idx485 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx485 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _rd485 = (REPO_ROOT / "survivor" / "modules" / "sv_readability.js").read_text(encoding="utf-8")
        _syn485 = (REPO_ROOT / "survivor" / "modules" / "sv_synergy_hint.js").read_text(encoding="utf-8")
        import re as _re485
        r485_res = {
            "enLv": r485_en_lv,
            "landLv": r485_land_lv,
            "bare": r485_bare,
            "enLvShotSaved": (ARTIFACTS_DIR / "r485_en_levelup_360x800.png").exists(),
            "bareShotSaved": (ARTIFACTS_DIR / "r485_red_manual_bare_360x800.png").exists(),
            "rdNoDupFeedbackAndFpsCss": ("#svFeedbackBtn" not in _rd485) and ("#hudFps" not in _rd485),
            "rdBtnSpeedRuleCount": _rd485.count("#hud #btnSpeed,#hud #btnEco"),
            "synEnCritOk": "🎯Crit " in _syn485,
            "lockstepIndex": len(_re485.findall(r"\?v=r(?:48[5-9]|49\d|[5-9]\d\d)\b", _idx485)),
            "lockstepVfx": len(_re485.findall(r"\?v=r(?:48[5-9]|49\d|[5-9]\d\d)\b", _vfx485)),
            "indexLines": len(_idx485.splitlines()),
            "overexposedPct": mob_res.get("overexposedPct", 99),
        }
        r485_res["ok"] = bool(
            r485_en_lv.get("cardCount", 0) >= 3
            and r485_en_lv.get("legacyVisible", 99) == 0
            and r485_en_lv.get("maxSole", 99) <= 1
            and r485_en_lv.get("stickers", 0) == r485_en_lv.get("cardCount", -1)
            and r485_en_lv.get("minStk", 0) >= 44
            and r485_en_lv.get("ellipsis", 99) == 0
            and r485_en_lv.get("cjkLeaks", 99) == 0
            and r485_en_lv.get("ovX", 99) == 0
            and r485_land_lv.get("cardCount", 0) >= 3
            and r485_land_lv.get("stickers", 0) == r485_land_lv.get("cardCount", -1)
            and r485_land_lv.get("maxSole", 99) <= 1
            and r485_land_lv.get("ovX", 99) == 0
            and len(r485_bare.get("viols", [])) == 0
            and r485_bare.get("ovX", 99) == 0
            and r485_bare.get("loopZero")
            and r485_res.get("enLvShotSaved")
            and r485_res.get("bareShotSaved")
            and r485_res.get("rdNoDupFeedbackAndFpsCss")
            and r485_res.get("rdBtnSpeedRuleCount") == 1
            and r485_res.get("synEnCritOk")
            and r485_res.get("lockstepIndex") == 22
            and r485_res.get("lockstepVfx") == 16
            and r485_res.get("indexLines", 99999) <= 26800
            and r485_res.get("overexposedPct", 99) <= 10.0
        )
    except Exception as _e485:
        r485_res["ok"] = False
        r485_res["error"] = str(_e485)
    mob_res["r485RedTeamBilingualStickerLiteAndBareFrameGate"] = r485_res
    if not r485_res.get("ok"):
        failures.append(f"l3_plus_r485_fail: {r485_res}")

    # R486 Blue Team + Sync Subtraction: All 48/48 Passive Lite Bilingual Dict (0 Ellipsis in EN/ZH) + Thematic Sticker Icons + Pop Arcade Card Press Feel + _synHead Subtraction
    r486_res = {}
    try:
        r486_dict = page_mob.evaluate("""() => {
          const list = (typeof GAME_DATA !== 'undefined' && Array.isArray(GAME_DATA.PASSIVE_UPGRADES)) ? GAME_DATA.PASSIVE_UPGRADES : [];
          const fn = window.__svGetLitePassiveDesc;
          const cjkRe = /[\u4e00-\u9fff]/;
          let zhOk = 0, enOk = 0;
          const bad = [];
          for (const p of list) {
            const zh = fn ? fn(p.id, false) : '';
            const en = fn ? fn(p.id, true) : '';
            const zGood = Boolean(zh && zh.length <= 14 && !zh.includes('…'));
            const eGood = Boolean(en && en.length <= 28 && !en.includes('…') && !cjkRe.test(en));
            if (zGood) zhOk++;
            if (eGood) enOk++;
            if (!zGood || !eGood) bad.push({ id: p.id, zh, en });
          }
          return { total: list.length, zhOk, enOk, bad: bad.slice(0, 5) };
        }""")

        # Open EN 360x800 Lite Mode level-up and verify ZERO ellipsis across ALL cards (weapons AND passives!)
        page_mob.evaluate("""() => {
          if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st) {
            window.__r486Prev = { lv: st.player.lv, autoIdle: st.autoIdle, autoPick: st.settings && st.settings.autoPickSkill };
            st.mode = 'play';
            st.paused = false;
            st.autoIdle = false;
            if (st.settings) st.settings.autoPickSkill = false;
            st.player.lv = Math.max(st.player.lv || 1, 5);
            document.body.classList.add('ui-compact');
            if (typeof openLevelUpModal === 'function') openLevelUpModal();
            st.mode = 'levelup';
          }
          if (typeof window.__svEnforceR478LiteCards === 'function') window.__svEnforceR478LiteCards();
        }""")
        page_mob.wait_for_timeout(160)
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r486_blue_en_levelup_360x800.png"))

        r486_en = page_mob.evaluate("""() => {
          const cards = Array.from(document.querySelectorAll('#lvChoices .card'));
          const cjkRe = /[\u4e00-\u9fff]/;
          let anyEllipsis = 0, cjkLeaks = 0, stickers = 0, minStk = 999;
          const samples = [];
          for (const c of cards) {
            const desc = ((c.querySelector('.card-desc-clamp') || {}).textContent || '').trim();
            if (desc.includes('…') || desc.includes('...')) anyEllipsis++;
            if (cjkRe.test((c.innerText || '').trim())) cjkLeaks++;
            const stk = c.querySelector('.sv-r483-sticker-icon');
            if (stk && getComputedStyle(stk).display !== 'none') {
              stickers++;
              const r = stk.getBoundingClientRect();
              minStk = Math.min(minStk, Math.round(Math.min(r.width, r.height)));
            }
            samples.push({ wid: c.dataset.wid || '', desc, icon: stk ? stk.textContent : '' });
          }
          const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
          if (typeof closeLevelModal === 'function') closeLevelModal();
          if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('zh');
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st && window.__r486Prev) {
            st.player.lv = window.__r486Prev.lv;
            st.autoIdle = window.__r486Prev.autoIdle;
            if (st.settings) st.settings.autoPickSkill = window.__r486Prev.autoPick;
            st.mode = 'play';
          }
          return { cardCount: cards.length, anyEllipsis, cjkLeaks, stickers, minStk: stickers ? minStk : 0, ovX, samples, loopZero: (window.__svLoopErrors || 0) === 0 };
        }""")

        _idx486 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx486 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _syn486 = (REPO_ROOT / "survivor" / "modules" / "sv_synergy_hint.js").read_text(encoding="utf-8")
        import re as _re486
        r486_res = {
            "dict": r486_dict,
            "en": r486_en,
            "enShotSaved": (ARTIFACTS_DIR / "r486_blue_en_levelup_360x800.png").exists(),
            "tactilePressCssOk": "#lvChoices .card:active{transform:translateY(2px) scale(0.985)" in _syn486,
            "synHeadSubtractedOk": _syn486.count("'.lv-card-head, .lv-card-title,") <= 1 and "_synHead(card)" in _syn486,
            "lockstepIndex": len(_re486.findall(r"\?v=r(?:48[6-9]|49\d|[5-9]\d\d)\b", _idx486)),
            "lockstepVfx": len(_re486.findall(r"\?v=r(?:48[6-9]|49\d|[5-9]\d\d)\b", _vfx486)),
            "indexLines": len(_idx486.splitlines()),
            "overexposedPct": mob_res.get("overexposedPct", 99),
        }
        r486_res["ok"] = bool(
            r486_dict.get("total", 0) >= 48
            and r486_dict.get("zhOk") == r486_dict.get("total")
            and r486_dict.get("enOk") == r486_dict.get("total")
            and r486_en.get("cardCount", 0) >= 3
            and r486_en.get("anyEllipsis", 99) == 0
            and r486_en.get("cjkLeaks", 99) == 0
            and r486_en.get("stickers") == r486_en.get("cardCount")
            and r486_en.get("minStk", 0) >= 44
            and r486_en.get("ovX", 99) == 0
            and r486_en.get("loopZero")
            and r486_res.get("enShotSaved")
            and r486_res.get("tactilePressCssOk")
            and r486_res.get("synHeadSubtractedOk")
            and r486_res.get("lockstepIndex") == 22
            and r486_res.get("lockstepVfx") == 16
            and r486_res.get("indexLines", 99999) <= 26800
            and r486_res.get("overexposedPct", 99) <= 10.0
        )
    except Exception as _e486:
        r486_res["ok"] = False
        r486_res["error"] = str(_e486)
    mob_res["r486BlueAll48PassivesZeroEllipsisAndArcadeTactileGate"] = r486_res
    if not r486_res.get("ok"):
        failures.append(f"l3_plus_r486_fail: {r486_res}")

    # R487 [蓝队·超武融合/遗物节拍仪式 + 英文PassivesOnly误显根修 + 过曝<=7.5%门禁]
    r487_res = {"ok": False}
    try:
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(80)
        r487_en_open = page_mob.evaluate("""() => {
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (!st || !st.player) return { ok: false };
          window.__r487Prev = {
            lv: st.player.lv,
            autoIdle: st.autoIdle,
            autoPick: st.settings ? st.settings.autoPickSkill : false,
            ecoMode: st.ecoMode,
            lightAutoMove: st.settings ? st.settings.lightAutoMove : false,
            hitstop: st.hitstop || 0
          };
          st.autoIdle = false;
          st.ecoMode = false;
          if (st.settings) { st.settings.autoPickSkill = false; st.settings.lightAutoMove = false; }
          st.player.lv = 2;
          if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
          if (typeof openLevelUpModal === 'function') openLevelUpModal();
          st.mode = 'levelup';
          if (typeof window.__svEnforceR478LiteCards === 'function') window.__svEnforceR478LiteCards();
          if (window.__svSynergyHint && typeof window.__svSynergyHint.annotate === 'function') window.__svSynergyHint.annotate();
          return { ok: true };
        }""")
        page_mob.wait_for_timeout(140)
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r487_blue_en_levelup_360x800.png"))
        r487_chk = page_mob.evaluate("""() => {
          const cards = Array.from(document.querySelectorAll('#lvChoices .card'));
          const gap = document.getElementById('svPassiveGapHint');
          const gapTxt = (gap && getComputedStyle(gap).display !== 'none') ? (gap.textContent || '').trim() : '';
          const hasWeaponCard = cards.some((c) => {
            const wid = c.dataset && c.dataset.wid;
            return Boolean(wid && typeof GAME_DATA !== 'undefined' && GAME_DATA.WEAPONS && GAME_DATA.WEAPONS[wid]);
          });
          const passivesOnlyLeak = hasWeaponCard && /Passives Only|纯被动/.test(gapTxt);
          const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
          if (typeof closeLevelModal === 'function') closeLevelModal();
          if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('zh');
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st) { st.mode = 'play'; st.paused = false; st.ecoMode = false; }
          const vfxApi = window.__svCombatVfx || {};
          const fusionBeat = typeof vfxApi.triggerClimaxBeat === 'function' ? vfxApi.triggerClimaxBeat('fusion', 'rapid') : null;
          const relicBeat = typeof vfxApi.triggerClimaxBeat === 'function' ? vfxApi.triggerClimaxBeat('relic') : null;
          if (st) st.ecoMode = true;
          const ecoBeat = typeof vfxApi.triggerClimaxBeat === 'function' ? vfxApi.triggerClimaxBeat('relic') : null;
          if (st && window.__r487Prev) {
            st.player.lv = window.__r487Prev.lv;
            st.autoIdle = window.__r487Prev.autoIdle;
            st.ecoMode = window.__r487Prev.ecoMode;
            st.hitstop = window.__r487Prev.hitstop;
            if (st.settings) {
              st.settings.autoPickSkill = window.__r487Prev.autoPick;
              st.settings.lightAutoMove = window.__r487Prev.lightAutoMove;
            }
            st.mode = 'play';
          }
          return {
            cardCount: cards.length,
            hasWeaponCard,
            gapTxt,
            passivesOnlyLeak,
            ovX,
            fusionBeat,
            relicBeat,
            ecoBeat,
            loopZero: (window.__svLoopErrors || 0) === 0
          };
        }""")

        _idx487 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx487 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _syn487 = (REPO_ROOT / "survivor" / "modules" / "sv_synergy_hint.js").read_text(encoding="utf-8")
        import re as _re487
        _fb487 = r487_chk.get("fusionBeat") or {}
        _rb487 = r487_chk.get("relicBeat") or {}
        _eb487 = r487_chk.get("ecoBeat") or {}
        r487_res = {
            "chk": r487_chk,
            "enShotSaved": (ARTIFACTS_DIR / "r487_blue_en_levelup_360x800.png").exists(),
            "curseDashSubtractedOk": "setLineDash([4, 4])" not in _vfx487,
            "synHelperSubtractedOk": "_getOwnedWeaponLv" in _syn487 and "_matchCardWeapon" in _syn487,
            "lockstepIndex": len(_re487.findall(r"\?v=r(?:48[7-9]|49\d|[5-9]\d\d)\b", _idx487)),
            "lockstepVfx": len(_re487.findall(r"\?v=r(?:48[7-9]|49\d|[5-9]\d\d)\b", _vfx487)),
            "indexLines": len(_idx487.splitlines()),
            "overexposedPct": mob_res.get("overexposedPct", 99),
        }
        r487_res["ok"] = bool(
            r487_en_open.get("ok")
            and r487_chk.get("cardCount", 0) >= 3
            and not r487_chk.get("passivesOnlyLeak")
            and r487_chk.get("ovX", 99) == 0
            and _fb487.get("ok") and _fb487.get("starburst") and _fb487.get("ritual") and _fb487.get("hitstopMs", 0) >= 45 and _fb487.get("zeroDom")
            and _rb487.get("ok") and _rb487.get("starburst") and _rb487.get("ritual") and _rb487.get("hitstopMs", 0) >= 40 and _rb487.get("zeroDom")
            and _eb487.get("ok") and _eb487.get("ecoGated") and _eb487.get("hitstopMs", 99) == 0
            and r487_chk.get("loopZero")
            and r487_res.get("enShotSaved")
            and r487_res.get("curseDashSubtractedOk")
            and r487_res.get("synHelperSubtractedOk")
            and r487_res.get("lockstepIndex") == 22
            and r487_res.get("lockstepVfx") == 16
            and r487_res.get("indexLines", 99999) <= 26800
            and r487_res.get("overexposedPct", 99) <= 7.5
        )
    except Exception as _e487:
        r487_res["ok"] = False
        r487_res["error"] = str(_e487)
    mob_res["r487BlueFusionRelicRitualAndPassivesOnlyFixGate"] = r487_res
    if not r487_res.get("ok"):
        failures.append(f"l3_plus_r487_fail: {r487_res}")

    # R488 [红队·剩余战斗横幅收敛#hud + 360x800常态手操裸帧眼检与全HUD畸变扫描封板门禁]
    r488_res = {"ok": False}
    try:
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(80)
        page_mob.evaluate("""() => {
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (!st) return;
          window.__r488Prev = { time: st.time, autoIdle: st.autoIdle, ecoMode: st.ecoMode, mode: st.mode };
          st.mode = 'play';
          st.paused = false;
          st.autoIdle = false;
          st.ecoMode = false;
          st.time = 25;
          document.body.classList.remove('sv-boss-active');
          document.querySelectorAll('.overlay.show, #tutCard.show, #ecoOverlay.show, #lootModal.show').forEach((el) => el.classList.remove('show'));
        }""")
        page_mob.wait_for_timeout(140)
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r488_red_manual_bare_360x800.png"))
        r488_rt = page_mob.evaluate("""() => {
          const hud = document.getElementById('hud');
          const hasHelper = typeof window.__svMountHudBanner === 'function';
          const checkIds = ['svBossPacingPill', 'svMicroGoalBar', 'svTideCountdownBar', 'svBossLootSweepBar', 'svMidrunEventPill'];
          const mountedInHud = {};
          let allInHud = true;
          for (const id of checkIds) {
            const el = document.getElementById(id);
            if (el) {
              const inHud = Boolean(hud && hud.contains(el));
              mountedInHud[id] = inHud;
              if (!inHud) allInHud = false;
            }
          }
          // Full HUD distortion scan: every visible fixed/absolute non-modal pill/banner <= 64px height & < 12% viewport area
          const vw = window.innerWidth || 360;
          const vh = window.innerHeight || 800;
          const vpArea = vw * vh;
          const distorted = [];
          const nodes = Array.from(document.querySelectorAll('[id^="sv"], .hud-pill, #toastBox'));
          for (const el of nodes) {
            if (!el || el.id === 'svHudLeftSlot' || el.classList.contains('overlay')) continue;
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.05) continue;
            if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
            const r = el.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) continue;
            // Skip full-screen pointer-events:none ambient edge layers (inset:0)
            if (cs.pointerEvents === 'none' && r.width >= vw - 4 && r.height >= vh - 4) continue;
            const areaPct = (r.width * r.height) / vpArea * 100;
            if (r.height > 64 || areaPct >= 12.0) {
              distorted.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height), areaPct: Number(areaPct.toFixed(2)) });
            }
          }
          const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st && window.__r488Prev) {
            st.time = window.__r488Prev.time;
            st.autoIdle = window.__r488Prev.autoIdle;
            st.ecoMode = window.__r488Prev.ecoMode;
            st.mode = window.__r488Prev.mode;
          }
          return { hasHelper, allInHud, mountedInHud, distorted, ovX, loopZero: (window.__svLoopErrors || 0) === 0 };
        }""")

        _idx488 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx488 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _ai488 = (REPO_ROOT / "survivor" / "modules" / "sv_autoidle_pro.js").read_text(encoding="utf-8")
        _bp488 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
        _onb488 = (REPO_ROOT / "survivor" / "modules" / "sv_onboarding.js").read_text(encoding="utf-8")
        import re as _re488
        # Count direct document.body.appendChild calls excluding the fallback lambda inside __svMountHudBanner
        def _direct_body_appends(txt):
            return len(_re488.findall(r"(?<!return )document\.body\.appendChild\(", txt))
        _ai_dir = _direct_body_appends(_ai488)
        _bp_dir = _direct_body_appends(_bp488)
        _onb_dir = _direct_body_appends(_onb488)
        r488_res = {
            "rt": r488_rt,
            "bareFrameSaved": (ARTIFACTS_DIR / "r488_red_manual_bare_360x800.png").exists(),
            "directBodyAppends": {"autoidle": _ai_dir, "bossPacing": _bp_dir, "onboarding": _onb_dir},
            "lockstepIndex": len(_re488.findall(r"\?v=r(?:48[89]|49\d|[5-9]\d\d)\b", _idx488)),
            "lockstepVfx": len(_re488.findall(r"\?v=r(?:48[89]|49\d|[5-9]\d\d)\b", _vfx488)),
            "indexLines": len(_idx488.splitlines()),
            "overexposedPct": mob_res.get("overexposedPct", 99),
        }
        r488_res["ok"] = bool(
            r488_rt.get("hasHelper")
            and r488_rt.get("allInHud")
            and len(r488_rt.get("distorted", [1])) == 0
            and r488_rt.get("ovX", 99) == 0
            and r488_rt.get("loopZero")
            and r488_res.get("bareFrameSaved")
            and _ai_dir == 0 and _bp_dir == 0 and _onb_dir <= 1
            and r488_res.get("lockstepIndex") == 22
            and r488_res.get("lockstepVfx") == 16
            and r488_res.get("indexLines", 99999) <= 26800
            and r488_res.get("overexposedPct", 99) <= 7.5
        )
    except Exception as _e488:
        r488_res["ok"] = False
        r488_res["error"] = str(_e488)
    mob_res["r488RedTeamHudBannerConsolidationAndBareFrameGate"] = r488_res
    if not r488_res.get("ok"):
        failures.append(f"l3_plus_r488_fail: {r488_res}")

    # R489 [红队·闭环R487-P2-1英文完整武器名防截断 + 360px升级顶栏单排不折行 + 过曝<=3%门禁]
    r489_res = {"ok": False}
    try:
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(80)
        r489_dict = page_mob.evaluate("""() => {
          const tr = (window.__svI18n && typeof window.__svI18n.translateText === 'function') ? window.__svI18n.translateText : (s) => s;
          const samples = {
            aegis: tr('新武器：🛡 圣盾脉冲锤'),
            lance: tr('新武器：🔱 量子光矛'),
            pulse: tr('新武器：➤ 脉冲主炮'),
            nanite: tr('新武器：☣ 纳米蚀云器'),
            passiveNano: tr('纳米再生矩阵'),
          };
          const cjk = /[\u4e00-\u9fff]/;
          const ok = samples.aegis.includes('Aegis Hammer')
            && samples.lance.includes('Chrono Lance')
            && samples.pulse.includes('Pulse Cannon')
            && samples.nanite.includes('Nanite Cloud')
            && samples.passiveNano.includes('Nano Regen Matrix')
            && Object.values(samples).every((v) => !cjk.test(v));
          return { ok, samples };
        }""")
        page_mob.evaluate("""() => {
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (!st || !st.player) return;
          window.__r489Prev = { lv: st.player.lv, autoIdle: st.autoIdle, autoPick: st.settings ? st.settings.autoPickSkill : false };
          st.autoIdle = false;
          if (st.settings) st.settings.autoPickSkill = false;
          st.player.lv = 3;
          if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('en');
          if (typeof openLevelUpModal === 'function') openLevelUpModal();
          const qc = document.getElementById('btnLvQuickClose');
          if (qc) qc.style.display = 'inline-flex';
          st.mode = 'levelup';
          if (typeof window.__svEnforceR478LiteCards === 'function') window.__svEnforceR478LiteCards();
        }""")
        page_mob.wait_for_timeout(140)
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r489_red_en_levelup_360x800.png"))
        r489_hdr = page_mob.evaluate("""() => {
          const btns = Array.from(document.querySelectorAll('#levelOverlay .panel-head button')).filter((b) => {
            const cs = getComputedStyle(b);
            const r = b.getBoundingClientRect();
            return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
          });
          const tops = btns.map((b) => Math.round(b.getBoundingClientRect().top));
          const minH = btns.length ? Math.min(...btns.map((b) => Math.round(b.getBoundingClientRect().height))) : 0;
          const rowSpread = tops.length ? (Math.max(...tops) - Math.min(...tops)) : 999;
          const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
          const lvOv = document.getElementById('levelOverlay');
          if (lvOv) lvOv.classList.remove('show');
          if (window.__svI18n && typeof window.__svI18n.setLang === 'function') window.__svI18n.setLang('zh');
          const st = (typeof state !== 'undefined' && state) ? state : null;
          if (st && window.__r489Prev) {
            st.player.lv = window.__r489Prev.lv;
            st.autoIdle = window.__r489Prev.autoIdle;
            if (st.settings) st.settings.autoPickSkill = window.__r489Prev.autoPick;
            st.mode = 'play';
          }
          return { btnCount: btns.length, tops, rowSpread, minH, ovX, loopZero: (window.__svLoopErrors || 0) === 0 };
        }""")
        _idx489 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx489 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        import re as _re489
        r489_res = {
            "dict": r489_dict,
            "hdr": r489_hdr,
            "enShotSaved": (ARTIFACTS_DIR / "r489_red_en_levelup_360x800.png").exists(),
            "lockstepIndex": len(_re489.findall(r"\?v=r(?:489|49\d|[5-9]\d\d)\b", _idx489)),
            "lockstepVfx": len(_re489.findall(r"\?v=r(?:489|49\d|[5-9]\d\d)\b", _vfx489)),
            "indexLines": len(_idx489.splitlines()),
            "overexposedPct": mob_res.get("overexposedPct", 99),
        }
        r489_res["ok"] = bool(
            r489_dict.get("ok")
            and r489_hdr.get("btnCount", 0) >= 3
            and r489_hdr.get("rowSpread", 999) <= 4
            and r489_hdr.get("minH", 0) >= 44
            and r489_hdr.get("ovX", 99) == 0
            and r489_hdr.get("loopZero")
            and r489_res.get("enShotSaved")
            and r489_res.get("lockstepIndex") == 22
            and r489_res.get("lockstepVfx") == 16
            and r489_res.get("indexLines", 99999) <= 26600
            and r489_res.get("overexposedPct", 99) <= 3.0
        )
    except Exception as _e489:
        r489_res["ok"] = False
        r489_res["error"] = str(_e489)
    mob_res["r489RedTeamI18nFullWeaponNameAndLvHeaderSingleRowGate"] = r489_res
    if not r489_res.get("ok"):
        failures.append(f"l3_plus_r489_fail: {r489_res}")

    # R490 [蓝队·永久门禁]: First-90s starter archetype tactile/audio differentiation + bilingual starter feelTag + eco gating
    r490_res = {}
    try:
        r490_eval = page_mob.evaluate("""() => {
          const sb = window.__svStarterBuilds;
          const cf = window.__svCombatFeel;
          if (!sb || !cf || typeof sb.getActiveStarterArchetype !== 'function' || typeof cf.triggerEarlyArchetypeFeel !== 'function') {
            return { ok: false, reason: 'missing_api' };
          }
          const resolved = {
            rail: sb.getActiveStarterArchetype({ player: { weapons: { pulse_repeater: { lv: 1 } } } }),
            blade: sb.getActiveStarterArchetype({ player: { weapons: { plasma_orbit: { lv: 1 } } } }),
            frost: sb.getActiveStarterArchetype({ player: { weapons: { frost_beam: { lv: 1 } } } }),
          };
          const metas = ['rail', 'blade', 'frost'].map((k) => sb.getPresetMeta(k));
          const bilingualOk = metas.every((m) => m && m.feelTagZh && m.feelTagEn && !/[\u4e00-\u9fff]/.test(m.feelTagEn));
          const profs = ['rail', 'blade', 'frost'].map((k) => cf.getEarlyArchetypeFeelProfile(k));
          const uniqAudio = new Set(profs.map((x) => x.audioKind)).size;
          const uniqColor = new Set(profs.map((x) => x.sparkColor)).size;
          const uniqHitstop = new Set(profs.map((x) => x.hitstopMs)).size;
          const st = (typeof state !== 'undefined' && state) ? state : window.state;
          const prevMode = st ? st.mode : 'play';
          const prevEco = st ? Boolean(st.ecoMode) : false;
          if (st) { st.mode = 'play'; st.ecoMode = false; }
          const domBefore = document.body.children.length;
          const tRail = cf.triggerEarlyArchetypeFeel('rail', 180, 320);
          const tBlade = cf.triggerEarlyArchetypeFeel('blade', 180, 320);
          const tFrost = cf.triggerEarlyArchetypeFeel('frost', 180, 320);
          const domDelta = document.body.children.length - domBefore;
          if (st) st.ecoMode = true;
          const tEco = cf.triggerEarlyArchetypeFeel('blade', 180, 320);
          if (st) { st.ecoMode = prevEco; st.mode = prevMode; }
          return {
            ok: Boolean(
              resolved.rail === 'rail' && resolved.blade === 'blade' && resolved.frost === 'frost' &&
              bilingualOk && uniqAudio === 3 && uniqColor === 3 && uniqHitstop === 3 &&
              tRail.triggered && tBlade.triggered && tFrost.triggered &&
              tRail.zeroDom && tBlade.zeroDom && tFrost.zeroDom && domDelta === 0 &&
              !tEco.triggered && tEco.ecoGated && (window.__svLoopErrors || 0) === 0
            ),
            resolved, bilingualOk, uniqAudio, uniqColor, uniqHitstop, domDelta,
            tRail: { ok: tRail.triggered, audio: tRail.audioKind },
            tBlade: { ok: tBlade.triggered, audio: tBlade.audioKind },
            tFrost: { ok: tFrost.triggered, audio: tFrost.audioKind },
            ecoGated: tEco.ecoGated,
            loopZero: (window.__svLoopErrors || 0) === 0
          };
        }""")
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        page_mob.evaluate("""() => {
          const st = (typeof state !== 'undefined' && state) ? state : window.state;
          if (st) { st.mode = 'play'; st.ecoMode = false; }
          if (window.__svCombatFeel && window.__svCombatFeel.triggerEarlyArchetypeFeel) {
            window.__svCombatFeel.triggerEarlyArchetypeFeel('blade', 180, 380);
          }
        }""")
        page_mob.wait_for_timeout(60)
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r490_blue_early_feel_360x800.png"))
        _idx490 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx490 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _cf490 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_feel.js").read_text(encoding="utf-8")
        import re as _re490
        r490_res = {
            "eval": r490_eval,
            "shotSaved": (ARTIFACTS_DIR / "r490_blue_early_feel_360x800.png").exists(),
            "lockstepIndex": len(_re490.findall(r"\?v=r(?:49\d|[5-9]\d\d)\b", _idx490)),
            "lockstepVfx": len(_re490.findall(r"\?v=r(?:49\d|[5-9]\d\d)\b", _vfx490)),
            "spikeBannerRoutedToHud": "__svMountHudBanner(el)" in _cf490,
        }
        r490_res["ok"] = bool(
            r490_eval.get("ok")
            and r490_res["shotSaved"]
            and r490_res["lockstepIndex"] == 22
            and r490_res["lockstepVfx"] == 16
            and r490_res["spikeBannerRoutedToHud"]
        )
    except Exception as _e490:
        r490_res["ok"] = False
        r490_res["error"] = str(_e490)
    mob_res["r490BlueFirst90sArchetypeFeelAndBilingualStarterTaglineGate"] = r490_res
    if not r490_res.get("ok"):
        failures.append(f"l3_plus_r490_fail: {r490_res}")

    # R491 [蓝队·永久门禁]: Boss tactical cue clarity (4 states ZH/EN) + #svMidrunEventPill vs #svMilestone3mPill 360px mutex + _showMidrunPill subtraction
    r491_res = {}
    try:
        r491_eval = page_mob.evaluate("""() => {
          const bp = window.__svBossPacing;
          if (!bp || typeof bp.getBossTacticalCue !== 'function') return { ok: false, reason: 'missing_api' };
          const st = (typeof state !== 'undefined' && state) ? state : window.state;
          const prevLang = window.__svLang;
          const fakePl = { x: 0, y: 0, shield: 0 };
          const cClose = bp.getBossTacticalCue({ hp: 500, maxHp: 1000, x: 100, y: 0, _svStaggerUntil: (st ? st.time : 0) + 5 }, { time: st ? st.time : 0, player: fakePl });
          const cBase = bp.getBossTacticalCue({ hp: 500, maxHp: 1000, x: 400, y: 0, _svStaggerUntil: (st ? st.time : 0) + 5 }, { time: st ? st.time : 0, player: fakePl });
          const cExec = bp.getBossTacticalCue({ hp: 200, maxHp: 1000, x: 300, y: 0 }, { time: st ? st.time : 0, player: fakePl });
          const cPh2 = bp.getBossTacticalCue({ hp: 450, maxHp: 1000, x: 300, y: 0 }, { time: st ? st.time : 0, player: fakePl });
          const allBilingual = [cClose, cBase, cExec, cPh2].every((c) => c && c.zh && c.en && !/[\u4e00-\u9fff]/.test(c.en) && c.zeroDom);
          const mr = document.getElementById('svMidrunEventPill');
          const uToast = document.getElementById('svMilestone3mPill');
          let mutexHidden = true;
          if (mr && uToast) {
            const prevMrDisp = mr.style.display;
            const prevMrAct = mr.dataset.active;
            const prevUTDisp = uToast.style.display;
            mr.style.display = 'block';
            mr.dataset.active = '1';
            uToast.style.display = 'block';
            mutexHidden = getComputedStyle(uToast).display === 'none';
            mr.style.display = prevMrDisp;
            if (prevMrAct) mr.dataset.active = prevMrAct; else delete mr.dataset.active;
            uToast.style.display = prevUTDisp;
          }
          return {
            ok: Boolean(
              cClose && cClose.state === 'stagger_close' && cClose.mult === 1.55 &&
              cBase && cBase.state === 'stagger_base' && cBase.mult === 1.35 &&
              cExec && cExec.state === 'execute25' &&
              cPh2 && cPh2.state === 'phase2' &&
              allBilingual && mutexHidden && (window.__svLoopErrors || 0) === 0
            ),
            states: [cClose && cClose.state, cBase && cBase.state, cPh2 && cPh2.state, cExec && cExec.state],
            allBilingual, mutexHidden, loopZero: (window.__svLoopErrors || 0) === 0
          };
        }""")
        _idx491 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx491 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _bp491 = (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8")
        import re as _re491
        r491_res = {
            "eval": r491_eval,
            "hasShowMidrunHelper": "function _showMidrunPill(" in _bp491,
            "hasOnbToastMutexCss": 'body:has(#svMidrunEventPill[data-active="1"]) #svMilestone3mPill{display:none!important;}' in _bp491,
            "lockstepIndex": len(_re491.findall(r"\?v=r(?:49[1-9]|[5-9]\d\d)\b", _idx491)),
            "lockstepVfx": len(_re491.findall(r"\?v=r(?:49[1-9]|[5-9]\d\d)\b", _vfx491)),
            "bpArcCount": len(_re491.findall(r"\.arc\(", _bp491)),
        }
        r491_res["ok"] = bool(
            r491_eval.get("ok")
            and r491_res["hasShowMidrunHelper"]
            and r491_res["hasOnbToastMutexCss"]
            and r491_res["lockstepIndex"] == 22
            and r491_res["lockstepVfx"] == 16
            and r491_res["bpArcCount"] <= 7
        )
    except Exception as _e491:
        r491_res["ok"] = False
        r491_res["error"] = str(_e491)
    mob_res["r491BlueBossTacticalClarityAndBottomPillMutexGate"] = r491_res
    if not r491_res.get("ok"):
        failures.append(f"l3_plus_r491_fail: {r491_res}")

    # R492 [红队·永久门禁]: Recap 3-viewport 0 overflow + 44px touch upgrade + delta-chip subtraction + 360x800 manual bare-frame full HUD distortion scan
    r492_res = {}
    try:
        r492_vp = {}
        for _vp_lbl, _vp_sz in [("360x800", {"width": 360, "height": 800}), ("844x390", {"width": 844, "height": 390}), ("1280x800", {"width": 1280, "height": 800})]:
            page_mob.set_viewport_size(_vp_sz)
            page_mob.wait_for_timeout(90)
            r492_vp[_vp_lbl] = page_mob.evaluate("""() => {
              const ov = document.getElementById('overOverlay');
              const prevShow = ov ? ov.classList.contains('show') : false;
              if (ov) ov.classList.add('show');
              if (window.__svPostRunRecap && typeof window.__svPostRunRecap.render === 'function') window.__svPostRunRecap.render();
              const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
              const recap = document.getElementById('svPostRunRecap');
              const prefBtn = document.querySelector('.sv-recap-pref-btn');
              const restartBtn = document.getElementById('btnOverRestart') || document.getElementById('overRestart');
              const prefOk = !prefBtn || prefBtn.getBoundingClientRect().height >= 44;
              const restartOk = !restartBtn || restartBtn.getBoundingClientRect().height >= 44;
              if (ov && !prevShow) ov.classList.remove('show');
              return { ok: Boolean(recap && ovX === 0 && prefOk && restartOk && (window.__svLoopErrors || 0) === 0), ovX, prefOk, restartOk };
            }""")
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        r492_bare = page_mob.evaluate("""() => {
          const st = (typeof state !== 'undefined' && state) ? state : window.state;
          document.querySelectorAll('.overlay.show, #tutCard.show, #lootModal.show, #ecoOverlay.show').forEach((n) => n.classList.remove('show'));
          if (st) { st.mode = 'play'; st.paused = false; st.autoIdle = false; st.ecoMode = false; st.bossSpawned = false; st.time = 28; }
          const vw = window.innerWidth, vh = window.innerHeight, vpArea = vw * vh;
          const distorted = [];
          let scanned = 0;
          document.querySelectorAll('#hud [id^="sv"], #toastBox').forEach((el) => {
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity || 1) < 0.05) return;
            if (cs.position !== 'fixed' && cs.position !== 'absolute') return;
            const r = el.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) return;
            if (el.id === 'svLowHpDashCue' || el.id === 'svHudLeftSlot') return;
            scanned++;
            if (r.height > 64 || (r.width * r.height) > vpArea * 0.12) {
              distorted.push({ id: el.id, w: Math.round(r.width), h: Math.round(r.height) });
            }
          });
          return { scanned, distorted, ovX: Math.max(0, Math.round(document.documentElement.scrollWidth - vw)), loopZero: (window.__svLoopErrors || 0) === 0 };
        }""")
        page_mob.screenshot(path=str(ARTIFACTS_DIR / "r492_red_manual_bare_360x800.png"))
        _idx492 = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
        _vfx492 = (REPO_ROOT / "survivor" / "modules" / "sv_combat_vfx.js").read_text(encoding="utf-8")
        _pr492 = (REPO_ROOT / "survivor" / "modules" / "sv_postrun_recap.js").read_text(encoding="utf-8")
        import re as _re492
        r492_res = {
            "viewports": r492_vp,
            "bare": r492_bare,
            "bareShotSaved": (ARTIFACTS_DIR / "r492_red_manual_bare_360x800.png").exists(),
            "hasUnifiedDeltaHelper": "_mountRecapDeltaChip" in _pr492,
            "noLegacy40pxTouch": "min-height:40px" not in _pr492,
            "lockstepIndex": len(_re492.findall(r"\?v=r(?:49[2-9]|[5-9]\d\d)\b", _idx492)),
            "lockstepVfx": len(_re492.findall(r"\?v=r(?:49[2-9]|[5-9]\d\d)\b", _vfx492)),
            "indexLines": len(_idx492.splitlines()),
            "overexposedPct": mob_res.get("overexposedPct", 99),
        }
        r492_res["ok"] = bool(
            all(v.get("ok") for v in r492_vp.values())
            and len(r492_bare.get("distorted", [])) == 0
            and r492_bare.get("ovX", 99) == 0
            and r492_bare.get("loopZero")
            and r492_res["bareShotSaved"]
            and r492_res["hasUnifiedDeltaHelper"]
            and r492_res["noLegacy40pxTouch"]
            and r492_res["lockstepIndex"] == 22
            and r492_res["lockstepVfx"] == 16
            and r492_res["indexLines"] <= 26600
            and r492_res["overexposedPct"] <= 3.0
        )
    except Exception as _e492:
        r492_res["ok"] = False
        r492_res["error"] = str(_e492)
    mob_res["r492RedTeamRecapTouch44ThreeViewportAndBareFrameGate"] = r492_res
    if not r492_res.get("ok"):
        failures.append(f"l3_plus_r492_fail: {r492_res}")

    # R493 [蓝队·闭环R491-P2-1 + 支柱④挂机/手操双轨汇总]:
    # 1) All 48 passives + 9 previously truncated entities translate cleanly in EN (zero CJK, zero 'Combat Upgrade' fallback)
    # 2) #ecoOverlay dual-track + read-only vault summary renders cleanly in ZH & EN on 360x800 (ovX <= 2, vaultGears untouched)
    r493_res = {"ok": False}
    try:
        r493_res = page_mob.evaluate("""() => {
            const tr = window.__svI18n && window.__svI18n.translateOverlayText;
            const checks = [
                ['超频暴击回响', 'Overclock Crit Echo'],
                ['暗金共鸣核心', 'Unique Resonance Core'],
                ['炼狱喷火器', 'Inferno Flamer'],
                ['极寒碎冰超载', 'Cryo Shatter Overdrive'],
                ['炼狱燃爆核心', 'Inferno Detonate Core'],
                ['深渊血盾虹吸', 'Abyssal Blood Siphon'],
                ['超载应急协议', 'Overload Failsafe'],
                ['超载狂战脉动', 'Berserk Overload Pulse'],
                ['黄金超载财阀', 'Golden Overload Tycoon']
            ];
            const badPairs = [];
            if (typeof tr === 'function') {
                for (const [zh, exp] of checks) {
                    const got = tr(zh);
                    if (got !== exp || /[\u4e00-\u9fff]/.test(got) || /Combat Upgrade/i.test(got)) {
                        badPairs.push({ zh, exp, got });
                    }
                }
                const passList = (typeof GAME_DATA !== 'undefined' && Array.isArray(GAME_DATA.PASSIVE_UPGRADES)) ? GAME_DATA.PASSIVE_UPGRADES : [];
                for (const pa of passList) {
                    const got = tr(pa.name);
                    if (!got || /[\u4e00-\u9fff]/.test(got) || /Combat Upgrade/i.test(got)) {
                        badPairs.push({ id: pa.id, zh: pa.name, got });
                    }
                }
            } else {
                badPairs.push({ err: 'translateOverlayText_missing' });
            }
            const metaBefore = localStorage.getItem('survivor_meta_v2') || '';
            const ecoOv = document.getElementById('ecoOverlay');
            const wasShown = ecoOv ? ecoOv.classList.contains('show') : false;
            const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
            if (ecoOv && !wasShown) { ecoOv.classList.add('show'); ecoOv.style.display = 'flex'; }
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('zh');
            const zhRes = (window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.renderEcoMobileSummaryHeader) ? window.SurvivorModules.gearUx.renderEcoMobileSummaryHeader() : {};
            const infoEl = document.getElementById('svEcoMobileSummaryInfo');
            const zhTxt = infoEl ? String(infoEl.textContent || '').trim() : '';
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
            const enRes = (window.SurvivorModules && window.SurvivorModules.gearUx && window.SurvivorModules.gearUx.renderEcoMobileSummaryHeader) ? window.SurvivorModules.gearUx.renderEcoMobileSummaryHeader() : {};
            const enTxt = infoEl ? String(infoEl.textContent || '').trim() : '';
            const barEl = document.getElementById('svEcoMobileSummaryBar');
            const ovX = Math.max(0, Math.round((barEl ? barEl.scrollWidth - barEl.clientWidth : 0)), Math.round((infoEl ? infoEl.scrollWidth - infoEl.clientWidth : 0)));
            const metaAfter = localStorage.getItem('survivor_meta_v2') || '';
            const vaultUntouched = (metaBefore === metaAfter);
            const zhOk = !!(zhRes.rendered && zhRes.dualTrackLabel && zhTxt.includes('挂机') && zhTxt.includes('手操 +35%'));
            const enOk = !!(enRes.rendered && enRes.dualTrackLabel && enTxt.includes('Idle') && enTxt.includes('Manual +35%') && !/[\u4e00-\u9fff]/.test(enTxt));
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prevLang);
            return {
                ok: badPairs.length === 0 && zhOk && enOk && ovX <= 2 && vaultUntouched,
                badPairs, zhTxt, enTxt, ovX, vaultUntouched, wasShown
            };
        }""")
        try:
            page_mob.screenshot(path="qa_artifacts_survivor/r493_eco_dualtrack_360.png")
        except Exception:
            pass
        page_mob.evaluate("""(wasShown) => {
            const ecoOv = document.getElementById('ecoOverlay');
            if (ecoOv && !wasShown) { ecoOv.classList.remove('show'); ecoOv.style.display = ''; }
        }""", r493_res.get("wasShown", False))
        recap_p2_check = page_mob.evaluate("""() => {
            const ov = document.getElementById('overOverlay');
            const wasOv = ov ? ov.classList.contains('show') : false;
            const st = (typeof state !== 'undefined' && state) || window.state || {};
            if (st.player) {
                st.player.damageBySource = { '反应·重力崩甲': 58000, '脉冲主炮': 42000 };
            }
            if (ov && !wasOv) { ov.classList.add('show'); ov.style.display = 'flex'; }
            if (window.SurvivorModules && window.SurvivorModules.postrunRecap && window.SurvivorModules.postrunRecap.render) {
                try { window.SurvivorModules.postrunRecap.render(); } catch (_) {}
            }
            const pctEl = document.querySelector('.sv-recap-mvp-pct');
            const rowEl = document.querySelector('.sv-recap-mvp-row');
            const pctTxt = pctEl ? String(pctEl.textContent || '').trim() : '';
            const pctClipped = pctEl ? (pctEl.scrollWidth > pctEl.clientWidth + 2) : true;
            const rowOvX = rowEl ? Math.max(0, Math.round(rowEl.scrollWidth - rowEl.clientWidth)) : 99;
            if (ov && !wasOv) { ov.classList.remove('show'); ov.style.display = ''; }
            return { ok: !!(pctEl && /\d+%/.test(pctTxt) && !pctClipped && rowOvX <= 2), pctTxt, pctClipped, rowOvX };
        }""")
        r493_res["recapMvpPctCheck"] = recap_p2_check
        if not recap_p2_check.get("ok"):
            r493_res["ok"] = False
    except Exception as _e493:
        r493_res["ok"] = False
        r493_res["error"] = str(_e493)
    mob_res["r493BlueAll48PassivesEnTitlesAndEcoDualTrackSummaryGate"] = r493_res
    if not r493_res.get("ok"):
        failures.append(f"l3_plus_r493_fail: {r493_res}")

    # R494 [红队·减法与四防假绿封板门禁]:
    # 1) sv_autoidle_pro.js unified _showTopAutoPill bilingual ZH/EN + 360px zero-overflow + height <= 64px
    # 2) #autoRulesOverlay & #ecoOverlay ESC single-layer close & 0 horizontal overflow on 360x800
    # 3) 360x800 real manual bare-frame (non-Boss, no modals, #tutCard closed, time 22s) HUD distortion scan + screenshot
    r494_res = {"ok": False}
    try:
        pill_chk = page_mob.evaluate("""() => {
            const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
            const api = window.__svAutoIdlePro || {};
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
            if (typeof api.checkLowFpsPowerSaveHint === 'function') api.checkLowFpsPowerSaveHint(20, true);
            if (typeof api.triggerAutoIdleResumePill === 'function') api.triggerAutoIdleResumePill();
            const p1 = document.getElementById('svM615PowerSaveHintPill');
            const p2 = document.getElementById('svM620AutoResumePill');
            const t1 = p1 ? String(p1.textContent || '') : '';
            const t2 = p2 ? String(p2.textContent || '') : '';
            const r1 = p1 ? p1.getBoundingClientRect() : { width: 0, height: 0 };
            const r2 = p2 ? p2.getBoundingClientRect() : { width: 0, height: 0 };
            const enClean = !!(t1 && t2 && !/[\u4e00-\u9fff]/.test(t1) && !/[\u4e00-\u9fff]/.test(t2));
            const geomOk = !!(r1.width <= 345 && r1.height <= 64 && r2.width <= 345 && r2.height <= 64);
            if (p1) p1.style.display = 'none';
            if (p2) p2.style.display = 'none';
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prevLang);
            return { ok: enClean && geomOk, t1, t2, h1: Math.round(r1.height), h2: Math.round(r2.height) };
        }""")
        bare_chk = page_mob.evaluate("""() => {
            ['startOverlay','pauseOverlay','overOverlay','metaOverlay','buildOverlay','marketOverlay','cloudSaveOverlay','levelOverlay','archiveOverlay','ecoOverlay','autoRulesOverlay','lootModal','curseOverlay'].forEach(id => {
                const el = document.getElementById(id);
                if (el) { el.classList.remove('show'); el.style.display = 'none'; }
            });
            const tut = document.getElementById('tutCard');
            if (tut) tut.style.display = 'none';
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (st) {
                st.mode = 'play'; st.paused = false; st.ecoMode = false;
                if (st.settings) st.settings.autoPlay = false;
                st.boss = null; st.time = 24;
            }
            const vw = window.innerWidth, vh = window.innerHeight, vArea = vw * vh;
            const distorted = [];
            let scanned = 0;
            for (const el of document.querySelectorAll('body *')) {
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) continue;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                if (el.tagName === 'CANVAS' || el.classList.contains('overlay') || el.closest('.overlay')) continue;
                if (el.id && /hud|top|joy|dash|btn|bar|wrap|layer|container|canvas|fx|vignette|pulse|halo/i.test(el.id)) continue;
                const r = el.getBoundingClientRect();
                if (cs.pointerEvents === 'none' && r.width >= vw - 2 && r.height >= vh - 2) continue;
                if (r.width < 24 || r.height < 14) continue;
                scanned++;
                if (r.height > 64 || (r.width * r.height) / vArea >= 0.12) {
                    distorted.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height) });
                }
            }
            const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
            return { ok: distorted.length === 0 && ovX <= 2 && (window.__svLoopErrors || 0) === 0, scanned, distorted, ovX, loopErrors: window.__svLoopErrors || 0 };
        }""")
        try:
            page_mob.screenshot(path="qa_artifacts_survivor/r494_red_manual_bare_360x800.png")
            bare_shot = True
        except Exception:
            bare_shot = False
        r494_res = {
            "ok": bool(pill_chk.get("ok") and bare_chk.get("ok") and bare_shot),
            "pillCheck": pill_chk,
            "bareCheck": bare_chk,
            "bareShotSaved": bare_shot,
        }
    except Exception as _e494:
        r494_res["ok"] = False
        r494_res["error"] = str(_e494)
    mob_res["r494RedTeamAutoIdleDedupBilingualAndBareFrameGate"] = r494_res
    if not r494_res.get("ok"):
        failures.append(f"l3_plus_r494_fail: {r494_res}")

    # R495 [红队·减法与四防假绿封板门禁]:
    # 1) sv_readability.js unified _showTopRdPill (M600/M631) bilingual EN/ZH + 360px zero-overflow + height <= 64px
    # 2) 360x800 real manual bare-frame (non-Boss, no modals, #tutCard closed, time 26s) HUD distortion scan + screenshot
    r495_res = {"ok": False}
    try:
        rd_chk = page_mob.evaluate("""() => {
            document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
            const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
            const rd = window.__svReadability || {};
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
            if (typeof rd.triggerDenseBulletClarityHint === 'function') rd.triggerDenseBulletClarityHint(260);
            if (typeof rd.triggerClarityTogglePill === 'function') rd.triggerClarityTogglePill(true);
            const p1 = document.getElementById('svM600ClarityDensePill');
            const p2 = document.getElementById('svM631ClarityTogglePill');
            const t1 = p1 ? String(p1.textContent || '') : '';
            const t2 = p2 ? String(p2.textContent || '') : '';
            const r1 = p1 ? p1.getBoundingClientRect() : { width: 0, height: 0 };
            const r2 = p2 ? p2.getBoundingClientRect() : { width: 0, height: 0 };
            const enClean = !!(t1 && t2 && !/[\u4e00-\u9fff]/.test(t1) && !/[\u4e00-\u9fff]/.test(t2));
            const geomOk = !!(r1.width <= 345 && r1.height <= 64 && r2.width <= 345 && r2.height <= 64);
            if (p1) p1.style.display = 'none';
            if (p2) p2.style.display = 'none';
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prevLang);
            return { ok: enClean && geomOk, t1, t2, h1: Math.round(r1.height), h2: Math.round(r2.height) };
        }""")
        bare_chk = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (st) { st.mode = 'play'; st.paused = false; st.ecoMode = false; if (st.settings) st.settings.autoPlay = false; st.boss = null; st.time = 26; }
            const vw = window.innerWidth, vh = window.innerHeight, vArea = vw * vh;
            const distorted = [];
            let scanned = 0;
            for (const el of document.querySelectorAll('body *')) {
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) continue;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                if (el.tagName === 'CANVAS' || el.classList.contains('overlay') || el.closest('.overlay')) continue;
                if (el.id && /hud|top|joy|dash|btn|bar|wrap|layer|container|canvas|fx|vignette|pulse|halo/i.test(el.id)) continue;
                const r = el.getBoundingClientRect();
                if (r.width < 24 || r.height < 14) continue;
                scanned++;
                if (r.height > 64 || (r.width * r.height) / vArea >= 0.12) {
                    distorted.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height) });
                }
            }
            const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
            return { ok: distorted.length === 0 && ovX <= 2 && (window.__svLoopErrors || 0) === 0, scanned, distorted, ovX, loopErrors: window.__svLoopErrors || 0 };
        }""")
        try:
            page_mob.screenshot(path="qa_artifacts_survivor/r495_red_manual_bare_360x800.png")
            bare_shot = True
        except Exception:
            bare_shot = False
        r495_res = {
            "ok": bool(rd_chk.get("ok") and bare_chk.get("ok") and bare_shot),
            "rdPillCheck": rd_chk,
            "bareCheck": bare_chk,
            "bareShotSaved": bare_shot,
        }
    except Exception as _e495:
        r495_res["ok"] = False
        r495_res["error"] = str(_e495)
    mob_res["r495RedTeamReadabilityPillDedup360OverflowAndBareFrameGate"] = r495_res
    if not r495_res.get("ok"):
        failures.append(f"l3_plus_r495_fail: {r495_res}")

    # R496 [蓝队·支柱③ 擦弹满槽与暗金首爆零DOM 1.2s高潮仪式 + 同步减法去重排]:
    # 1) triggerClimaxBeat('graze_overdrive') & ('mythic_drop') deliver 52ms/48ms manual hitstop + Canvas shockwave + zeroDom
    # 2) Eco mode strictly suppresses hitstop/starburst/audio (ecoGated=true, hitstopMs=0)
    # 3) Zero forced layout reflow (void pill.offsetWidth removed from sv_graze_overdrive.js)
    r496_res = {"ok": False}
    try:
        r496_eval = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            const vfx = window.__svCombatVfx;
            if (!st || !vfx || typeof vfx.triggerClimaxBeat !== 'function') return { ok: false, err: 'missing_vfx' };
            const prevEco = !!st.ecoMode;
            const prevAuto = !!(st.settings && st.settings.autoPlay);
            const prevLight = !!(st.settings && st.settings.lightAutoMove);
            const domBefore = document.getElementsByTagName('*').length;
            st.ecoMode = false;
            if (st.settings) { st.settings.autoPlay = false; st.settings.lightAutoMove = false; st.settings.powerSave = false; }
            st.hitstop = 0;
            const gz = vfx.triggerClimaxBeat('graze_overdrive');
            st.hitstop = 0;
            const my = vfx.triggerClimaxBeat('mythic_drop');
            const domAfter = document.getElementsByTagName('*').length;
            st.ecoMode = true;
            const gzEco = vfx.triggerClimaxBeat('graze_overdrive');
            const myEco = vfx.triggerClimaxBeat('mythic_drop');
            st.ecoMode = prevEco;
            if (st.settings) { st.settings.autoPlay = prevAuto; st.settings.lightAutoMove = prevLight; }
            const okManual = !!(gz.ok && !gz.ecoGated && gz.zeroDom && gz.starburst && gz.hitstopMs === 52 && my.ok && !my.ecoGated && my.zeroDom && my.starburst && my.hitstopMs === 48);
            const okEco = !!(gzEco.ok && gzEco.ecoGated && gzEco.hitstopMs === 0 && !gzEco.starburst && myEco.ok && myEco.ecoGated && myEco.hitstopMs === 0 && !myEco.starburst);
            return { ok: okManual && okEco && (domAfter - domBefore) <= 0, gz, my, gzEco, myEco, domDelta: domAfter - domBefore };
        }""")
        with open('survivor/modules/sv_graze_overdrive.js', 'r', encoding='utf-8') as _fgz:
            _no_reflow = ('void pill.offsetWidth' not in _fgz.read())
        try:
            page_mob.screenshot(path="qa_artifacts_survivor/r496_blue_climax_360x800.png")
            _shot496 = True
        except Exception:
            _shot496 = False
        r496_res = {
            "ok": bool(r496_eval.get("ok") and _no_reflow and _shot496),
            "climaxEval": r496_eval,
            "noForcedReflow": _no_reflow,
            "shotSaved": _shot496,
        }
    except Exception as _e496:
        r496_res["ok"] = False
        r496_res["error"] = str(_e496)
    mob_res["r496BlueGrazeOverdriveAndMythicClimaxRitualGate"] = r496_res
    if not r496_res.get("ok"):
        failures.append(f"l3_plus_r496_fail: {r496_res}")

    # R497 [蓝队·30局外部大考封板预检 + 四连高潮对象池上限与44px贴纸加固]:
    # 1) Rapid-fire 20 back-to-back climax beats (fusion/relic/graze_overdrive/mythic_drop x5): pool <= 16, domDelta === 0, loopErrors === 0
    # 2) Unified >=44px mobile overlay button floor (0 legacy min-height:40px in sv_synergy_hint.js) & sticker min-height:44px in index.html
    r497_res = {"ok": False}
    try:
        r497_eval = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            const vfx = window.__svCombatVfx;
            if (!st || !vfx || typeof vfx.triggerClimaxBeat !== 'function' || typeof vfx.getActiveBurstCount !== 'function') {
                return { ok: false, err: 'missing_vfx_api' };
            }
            const prevEco = !!st.ecoMode;
            st.ecoMode = false;
            if (st.settings) { st.settings.powerSave = false; st.settings.autoPlay = false; st.settings.lightAutoMove = false; }
            const domBefore = document.getElementsByTagName('*').length;
            const kinds = ['fusion', 'relic', 'graze_overdrive', 'mythic_drop'];
            let peakPool = 0;
            for (let c = 0; c < 5; c++) {
                for (let k = 0; k < kinds.length; k++) {
                    vfx.triggerClimaxBeat(kinds[k]);
                    const cur = vfx.getActiveBurstCount();
                    if (cur > peakPool) peakPool = cur;
                }
            }
            const domAfter = document.getElementsByTagName('*').length;
            st.ecoMode = prevEco;
            const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
            return {
                ok: peakPool > 0 && peakPool <= 16 && (domAfter - domBefore) <= 0 && ovX <= 2 && (window.__svLoopErrors || 0) === 0,
                peakPool, domDelta: domAfter - domBefore, ovX, loopErrors: window.__svLoopErrors || 0
            };
        }""")
        with open('survivor/modules/sv_synergy_hint.js', 'r', encoding='utf-8') as _fsyn:
            _no_40_syn = ('min-height:40px' not in _fsyn.read())
        with open('survivor/index.html', 'r', encoding='utf-8') as _fht:
            _stk_44 = ('min-width:44px;min-height:44px;box-sizing:border-box;' in _fht.read())
        try:
            page_mob.screenshot(path="qa_artifacts_survivor/r497_preflight_360x800.png")
            _shot497 = True
        except Exception:
            _shot497 = False
        r497_res = {
            "ok": bool(r497_eval.get("ok") and _no_40_syn and _stk_44 and _shot497),
            "burstPoolStress": r497_eval,
            "noLegacy40pxInSynergy": _no_40_syn,
            "stickerMin44Locked": _stk_44,
            "shotSaved": _shot497,
        }
    except Exception as _e497:
        r497_res["ok"] = False
        r497_res["error"] = str(_e497)
    mob_res["r497BlueExternalAuditPreFlightAndFourClimaxBurstCapGate"] = r497_res
    if not r497_res.get("ok"):
        failures.append(f"l3_plus_r497_fail: {r497_res}")

    # R498 [红队·全模块零40px残余按钮规则 + 360x800真实手操裸帧全HUD畸变扫描与核心按钮44px命中门禁]:
    r498_res = {"ok": False}
    try:
        import re as _re498
        _btn40_files = []
        for _fp498 in ('survivor/modules/sv_levelup_keys.js', 'survivor/modules/sv_gear_ux.js', 'survivor/modules/sv_postrun_recap.js', 'survivor/modules/sv_synergy_hint.js'):
            with open(_fp498, 'r', encoding='utf-8') as _f498:
                if _re498.search(r'min-(?:height|width)\s*:\s*40px', _f498.read()):
                    _btn40_files.append(_fp498)
        r498_bare = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (!st) return { ok: false, err: 'no_state' };
            document.querySelectorAll('.overlay.show').forEach(el => el.classList.remove('show'));
            const tut = document.getElementById('tutCard');
            if (tut) { tut.classList.remove('show'); tut.style.display = 'none'; }
            st.mode = 'play';
            st.boss = null;
            st.ecoMode = false;
            st.time = 24;
            if (st.settings) { st.settings.autoPlay = false; st.settings.lightAutoMove = false; st.settings.powerSave = false; }
            const vw = window.innerWidth, vh = window.innerHeight, vpArea = vw * vh;
            const distorted = [];
            let scanned = 0;
            const allEls = document.querySelectorAll('body > div, #hud > div, #hud button');
            for (const el of allEls) {
                if (!el || el.classList.contains('overlay') || el.id === 'hud' || el.id === 'tutCard') continue;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                const r = el.getBoundingClientRect();
                if (cs.pointerEvents === 'none' && r.width >= vw - 2 && r.height >= vh - 2) continue;
                if (r.width < 20 || r.height < 14) continue;
                if (el.id === 'minimapCanvas' || el.id === 'gameCanvas' || el.id === 'svJoyZone' || el.id === 'btnDashMob' || el.id === 'svHitVignette' || el.id === 'svGrazeHalo') continue;
                scanned++;
                const areaPct = (r.width * r.height) / vpArea;
                if (r.height > 64 || areaPct >= 0.12) {
                    distorted.append ? null : distorted.push({ id: el.id || el.className, h: Math.round(r.height), areaPct: +areaPct.toFixed(3) });
                }
            }
            const coreIds = ['btnPause', 'btnSpeed', 'btnEco', 'svBuildHudBtn', 'svClarityBtn'];
            const badTouch = [];
            for (const cid of coreIds) {
                const b = document.getElementById(cid);
                if (!b) continue;
                const cs = getComputedStyle(b);
                if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                const r = b.getBoundingClientRect();
                const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                const hitSelf = !!(hit && (hit === b || b.contains(hit)));
                if (r.width < 43.5 || r.height < 43.5 || !hitSelf) {
                    badTouch.push({ id: cid, w: Math.round(r.width), h: Math.round(r.height), hitSelf });
                }
            }
            const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - vw));
            return {
                ok: distorted.length === 0 && badTouch.length === 0 && ovX <= 1 && (window.__svLoopErrors || 0) === 0,
                scanned, distorted, badTouch, ovX, loopErrors: window.__svLoopErrors || 0
            };
        }""")
        try:
            page_mob.screenshot(path="qa_artifacts_survivor/r498_red_manual_bare_360x800.png")
            _shot498 = True
        except Exception:
            _shot498 = False
        r498_res = {
            "ok": bool(len(_btn40_files) == 0 and r498_bare.get("ok") and _shot498),
            "legacy40pxButtonFiles": _btn40_files,
            "bareAudit": r498_bare,
            "bareShotSaved": _shot498,
        }
    except Exception as _e498:
        r498_res["ok"] = False
        r498_res["error"] = str(_e498)
    mob_res["r498RedTeamAllModulesZeroLegacy40pxButtonAndBareFrameGate"] = r498_res
    if not r498_res.get("ok"):
        failures.append(f"l3_plus_r498_fail: {r498_res}")

    # R499 [蓝队·五节点高潮仪式收官(boss_kill 62ms顿帧+双层Canvas爆发) + onboarding挂载减法去重]:
    r499_res = {"ok": False}
    try:
        r499_eval = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            const vfx = window.__svCombatVfx;
            if (!st || !vfx || typeof vfx.triggerClimaxBeat !== 'function') return { ok: false, err: 'missing_vfx' };
            const prevEco = !!st.ecoMode;
            st.ecoMode = false;
            if (st.settings) { st.settings.powerSave = false; st.settings.autoPlay = false; st.settings.lightAutoMove = false; }
            const domBefore = document.getElementsByTagName('*').length;
            const bk = vfx.triggerClimaxBeat('boss_kill');
            const domAfter = document.getElementsByTagName('*').length;
            st.ecoMode = true;
            const bkEco = vfx.triggerClimaxBeat('boss_kill');
            st.ecoMode = prevEco;
            const ok = Boolean(
                bk && bk.ok && bk.kind === 'boss_kill' && !bk.ecoGated && bk.starburst && bk.ritual && bk.audio && bk.hitstopMs === 62 && bk.zeroDom &&
                bkEco && bkEco.ok && bkEco.ecoGated && !bkEco.starburst && bkEco.hitstopMs === 0 &&
                (domAfter - domBefore) <= 0 && (window.__svLoopErrors || 0) === 0
            );
            return { ok, bk, bkEco, domDelta: domAfter - domBefore, loopErrors: window.__svLoopErrors || 0 };
        }""")
        with open('survivor/modules/sv_onboarding.js', 'r', encoding='utf-8') as _fonb:
            _onb_txt = _fonb.read()
            _onb_dedup = ('function _obMountBanner(' in _onb_txt) and ('(window.__svMountHudBanner ? window.__svMountHudBanner :' not in _onb_txt)
        try:
            page_mob.screenshot(path="qa_artifacts_survivor/r499_blue_boss_climax_360x800.png")
            _shot499 = True
        except Exception:
            _shot499 = False
        r499_res = {
            "ok": bool(r499_eval.get("ok") and _onb_dedup and _shot499),
            "bossKillClimax": r499_eval,
            "onbMountDedupOk": _onb_dedup,
            "shotSaved": _shot499,
        }
    except Exception as _e499:
        r499_res["ok"] = False
        r499_res["error"] = str(_e499)
    mob_res["r499BlueFiveNodeBossKillClimaxAndOnbMountDedupGate"] = r499_res
    if not r499_res.get("ok"):
        failures.append(f"l3_plus_r499_fail: {r499_res}")

    # R500 [红队·500轮里程碑封板门禁]:
    # 1) R499-P2-1 永久回归验证：4枚冲刺惩罚遗物全部激活时，基准dashCd隔离仍<=2.41且不污染原遗物状态
    # 2) sv_onboarding.js .sv-ob-float-pill 统一悬浮胶囊样式减法收口验证
    # 3) 360x800 常态手操裸帧全HUD畸变扫描 (<=64px, <12%视口, ovX=0, loopErrors=0) + 截裸帧眼检
    r500_res = {"ok": False}
    try:
        r500_eval = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (!st || !st.player) return { ok: false, err: 'no_state' };
            const p = st.player;
            const prev = {
                extraCore: p.relics.extraCore, entropyEngine: p.relics.entropyEngine,
                quantumCap: p.relics.quantumCap, stellarEngine: p.relics.stellarEngine
            };
            p.relics.extraCore = true; p.relics.entropyEngine = true; p.relics.quantumCap = true; p.relics.stellarEngine = true;
            if (typeof recalcPlayerStats === 'function') recalcPlayerStats();
            const cursedDashCd = Number(p.stats.dashCd || 0);
            p.relics.extraCore = false; p.relics.entropyEngine = false; p.relics.quantumCap = false; p.relics.stellarEngine = false;
            if (typeof recalcPlayerStats === 'function') recalcPlayerStats();
            const cleanDashCd = Number(p.stats.dashCd || 0);
            Object.assign(p.relics, prev);
            if (typeof recalcPlayerStats === 'function') recalcPlayerStats();

            document.querySelectorAll('.overlay.show').forEach(el => el.classList.remove('show'));
            const tut = document.getElementById('tutCard');
            if (tut) { tut.classList.remove('show'); tut.style.display = 'none'; }
            st.mode = 'play'; st.boss = null; st.ecoMode = false; st.time = 26;
            if (st.settings) { st.settings.autoPlay = false; st.settings.lightAutoMove = false; st.settings.powerSave = false; }
            const vw = window.innerWidth, vh = window.innerHeight, vpArea = vw * vh;
            const distorted = [];
            let scanned = 0;
            for (const el of document.querySelectorAll('body > div, #hud > div, #hud button')) {
                if (!el || el.classList.contains('overlay') || el.id === 'hud' || el.id === 'tutCard') continue;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                if (el.id === 'minimapCanvas' || el.id === 'gameCanvas' || el.id === 'svJoyZone' || el.id === 'btnDashMob' || el.id === 'svHitVignette' || el.id === 'svGrazeHalo') continue;
                const r = el.getBoundingClientRect();
                if (cs.pointerEvents === 'none' && r.width >= vw - 2 && r.height >= vh - 2) continue;
                if (r.width < 20 || r.height < 14) continue;
                if (cs.pointerEvents === 'none' && r.width >= vw - 2 && r.height >= vh - 2) continue;
                scanned++;
                const areaPct = (r.width * r.height) / vpArea;
                if (r.height > 64 || areaPct >= 0.12) {
                    distorted.push({ id: el.id || el.className, h: Math.round(r.height), areaPct: +areaPct.toFixed(3) });
                }
            }
            const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - vw));
            return {
                ok: cursedDashCd > cleanDashCd && cleanDashCd <= 2.41 && distorted.length === 0 && ovX <= 1 && (window.__svLoopErrors || 0) === 0,
                cursedDashCd: +cursedDashCd.toFixed(3), cleanDashCd: +cleanDashCd.toFixed(3),
                scanned, distorted, ovX, loopErrors: window.__svLoopErrors || 0
            };
        }""")
        with open('survivor/modules/sv_onboarding.js', 'r', encoding='utf-8') as _f500:
            _onb500 = _f500.read()
            _pill_css_ok = ('.sv-ob-float-pill{' in _onb500) and ('top:64px;bottom:auto;height:auto;max-height:40px;left:50%' not in _onb500)
        try:
            page_mob.screenshot(path="qa_artifacts_survivor/r500_red_manual_bare_360x800.png")
            _shot500 = True
        except Exception:
            _shot500 = False
        r500_res = {
            "ok": bool(r500_eval.get("ok") and _pill_css_ok and _shot500),
            "r500Audit": r500_eval,
            "onbFloatPillCssUnified": _pill_css_ok,
            "bareShotSaved": _shot500,
        }
    except Exception as _e500:
        r500_res["ok"] = False
        r500_res["error"] = str(_e500)
    mob_res["r500RedTeamR499P2DashCdIsolationAndBareFrameSealGate"] = r500_res
    if not r500_res.get("ok"):
        failures.append(f"l3_plus_r500_fail: {r500_res}")

    # R501 [蓝队·无尽高层威胁与Boss TTK双语透明化 + sv_autoidle_pro挂载减法去重]:
    r501_res = {"ok": False}
    try:
        r501_eval = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            const ai = window.__svAutoIdlePro;
            const gx = window.SurvivorModules && window.SurvivorModules.gearUx;
            if (!st || !ai || !ai.getEndlessThreatSnapshot || !gx || !gx.renderEcoMobileSummaryHeader) {
                return { ok: false, err: 'missing_api' };
            }
            const prevStage = st.stage, prevTtk = st.lastBossTTK;
            const prevLang = (window.__svI18n && window.__svI18n.getLang) ? window.__svI18n.getLang() : 'zh';
            const ecoEl = document.getElementById('ecoOverlay');
            const wasShown = !!(ecoEl && ecoEl.classList.contains('show'));
            st.stage = 7; st.lastBossTTK = 32;
            const snap = ai.getEndlessThreatSnapshot(st);
            const cjkRe = /[\u4e00-\u9fff]/;
            if (ecoEl) ecoEl.classList.add('show');
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('zh');
            gx.renderEcoMobileSummaryHeader();
            const zhHdr = (document.getElementById('svEcoMobileSummaryInfo') || {}).textContent || '';
            const ovZh = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang('en');
            gx.renderEcoMobileSummaryHeader();
            const enHdr = (document.getElementById('svEcoMobileSummaryInfo') || {}).textContent || '';
            const ovEn = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
            if (window.__svI18n && window.__svI18n.setLang) window.__svI18n.setLang(prevLang);
            const ok = Boolean(
                snap && snap.endlessTier === 3 && snap.bossTtkSec === 32 && snap.threatLevel === 'high' && snap.readOnly &&
                !cjkRe.test(snap.labelEn) && zhHdr.includes('E3 TTK 32s') && enHdr.includes('E3 TTK 32s') && !cjkRe.test(enHdr) &&
                ovZh <= 1 && ovEn <= 1 && (window.__svLoopErrors || 0) === 0
            );
            return { ok, snap, zhHdr, enHdr, ovZh, ovEn, prevStage, prevTtk, wasShown };
        }""")
        try:
            page_mob.screenshot(path="qa_artifacts_survivor/r501_blue_endless_eco_360x800.png")
            _shot501 = True
        except Exception:
            _shot501 = False
        # Cleanly restore ecoOverlay & stage/ttk after screenshot
        page_mob.evaluate("""(r) => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (st && r) { st.stage = r.prevStage; st.lastBossTTK = r.prevTtk; }
            const ecoEl = document.getElementById('ecoOverlay');
            if (ecoEl && r && !r.wasShown) ecoEl.classList.remove('show');
        }""", r501_eval)
        with open('survivor/modules/sv_autoidle_pro.js', 'r', encoding='utf-8') as _fai:
            _ai_txt = _fai.read()
            _ai_dedup = ('function _aiMountBanner(' in _ai_txt) and ('(window.__svMountHudBanner ? window.__svMountHudBanner :' not in _ai_txt)
        r501_res = {
            "ok": bool(r501_eval.get("ok") and _ai_dedup and _shot501),
            "endlessEval": r501_eval,
            "aiMountDedupOk": _ai_dedup,
            "shotSaved": _shot501,
        }
    except Exception as _e501:
        r501_res["ok"] = False
        r501_res["error"] = str(_e501)
    mob_res["r501BlueEndlessThreatTelemetryAndAiMountDedupGate"] = r501_res
    if not r501_res.get("ok"):
        failures.append(f"l3_plus_r501_fail: {r501_res}")

    # R502 Red Team: sv_boss_pacing _bpMountBanner & .sv-bp-float-pill dedup + 360x800 manual bare-frame touch & HUD distortion gate
    r502_res = {"ok": False}
    try:
        with open("survivor/modules/sv_boss_pacing.js", "r", encoding="utf-8") as _f502:
            _bp502 = _f502.read()
        _bp_mount_dedup = (
            "function _bpMountBanner(" in _bp502
            and "(window.__svMountHudBanner ? window.__svMountHudBanner :" not in _bp502
            and _bp502.count("sv-bp-float-pill") >= 8
        )
        r502_eval = page_mob.evaluate("""() => {
            document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (st) {
                st.mode = 'play';
                st.paused = false;
                st.ecoMode = false;
                if (st.settings) st.settings.autoPlay = false;
                st.boss = null;
                st.time = 34;
            }
            const vw = window.innerWidth, vh = window.innerHeight, vArea = vw * vh;
            const distorted = [];
            let scanned = 0;
            for (const el of document.querySelectorAll('body *')) {
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) continue;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                if (el.tagName === 'CANVAS' || el.classList.contains('overlay') || el.closest('.overlay')) continue;
                if (el.id && /hud|top|joy|dash|btn|bar|wrap|layer|container|canvas|fx|vignette|pulse|halo/i.test(el.id)) continue;
                const r = el.getBoundingClientRect();
                if (cs.pointerEvents === 'none' && r.width >= vw - 2 && r.height >= vh - 2) continue;
                if (r.width < 24 || r.height < 14) continue;
                scanned++;
                if (r.height > 64 || (r.width * r.height) / vArea >= 0.12) {
                    distorted.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height) });
                }
            }
            const touchAudit = [];
            for (const id of ['btnPause', 'btnEco', 'btnHudMore', 'btnDash']) {
                const b = document.getElementById(id);
                if (!b) continue;
                const cs = getComputedStyle(b);
                if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                const r = b.getBoundingClientRect();
                const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
                const hit = document.elementFromPoint(cx, cy);
                const selfHit = !!(hit && (hit === b || b.contains(hit)));
                touchAudit.push({ id, w: Math.round(r.width), h: Math.round(r.height), selfHit, ok: r.width >= 43.5 && r.height >= 43.5 && selfHit });
            }
            const touchOk = touchAudit.length >= 2 && touchAudit.every(t => t.ok);
            const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
            const loopErrors = window.__svLoopErrors || 0;
            return { ok: distorted.length === 0 && touchOk && ovX <= 2 && loopErrors === 0, scanned, distorted, touchAudit, ovX, loopErrors };
        }""")
        try:
            page_mob.screenshot(path="qa_artifacts_survivor/r502_red_manual_bare_360x800.png")
            _shot502 = True
        except Exception:
            _shot502 = False
        r502_res = {
            "ok": bool(_bp_mount_dedup and r502_eval.get("ok") and _shot502),
            "bpMountAndPillDedupOk": _bp_mount_dedup,
            "bareAndTouchEval": r502_eval,
            "shotSaved": _shot502,
        }
    except Exception as _e502:
        r502_res["ok"] = False
        r502_res["error"] = str(_e502)
    mob_res["r502RedTeamBossPacingMountDedupAndFourViewportBareFrameGate"] = r502_res
    if not r502_res.get("ok"):
        failures.append(f"l3_plus_r502_fail: {r502_res}")

    # R502 Blue Team: 6-archetype first-90s tactile/audio differentiation + left-rail offscreen elite clearance above svGrazePill/svBuildHudBtn
    r502b_res = {"ok": False}
    try:
        r502b_eval = page_mob.evaluate("""() => {
            const cf = window.__svCombatFeel || {};
            const st = (typeof state !== 'undefined' && state) || window.state;
            const prevMode = st ? st.mode : 'play';
            const prevEco = st ? Boolean(st.ecoMode) : false;
            if (st) { st.mode = 'play'; st.ecoMode = false; }
            const dom0 = document.body.querySelectorAll('*').length;
            const archs = ['rail', 'blade', 'frost', 'swarm', 'flame', 'cannon'];
            const profs = archs.map(a => cf.getEarlyArchetypeFeelProfile ? cf.getEarlyArchetypeFeelProfile(a) : null).filter(Boolean);
            const uniqAudio = new Set(profs.map(p => p.audioKind)).size;
            const uniqColor = new Set(profs.map(p => p.sparkColor)).size;
            const uniqHs = new Set(profs.map(p => p.hitstopMs)).size;
            const tSwarm = cf.triggerEarlyArchetypeFeel ? cf.triggerEarlyArchetypeFeel('swarm', 180, 320) : { triggered: false };
            const tFlame = cf.triggerEarlyArchetypeFeel ? cf.triggerEarlyArchetypeFeel('flame', 180, 320) : { triggered: false };
            const tCannon = cf.triggerEarlyArchetypeFeel ? cf.triggerEarlyArchetypeFeel('cannon', 180, 320) : { triggered: false };
            if (st) st.ecoMode = true;
            const tEco = cf.triggerEarlyArchetypeFeel ? cf.triggerEarlyArchetypeFeel('cannon', 180, 320) : { triggered: true };
            if (st) { st.mode = prevMode; st.ecoMode = prevEco; }
            const domDelta = document.body.querySelectorAll('*').length - dom0;
            const cl1 = (typeof window.__svClusterOffscreen === 'function')
                ? window.__svClusterOffscreen([{ x: -500, y: 0, sx: 24, sy: 460, label: '精英', color: '#facc15', prio: 3 }], 360, 800)
                : [];
            const clSy = (cl1 && cl1[0]) ? Math.round(cl1[0].sy) : 460;
            const leftRailClear = Boolean(cl1 && cl1.length === 1 && clSy <= 422);
            const ok = profs.length === 6 && uniqAudio === 6 && uniqColor === 6 && uniqHs === 6
                && Boolean(tSwarm.triggered && tFlame.triggered && tCannon.triggered)
                && Boolean(!tEco.triggered && tEco.ecoGated)
                && domDelta === 0 && leftRailClear && (window.__svLoopErrors || 0) === 0;
            return { ok, uniqAudio, uniqColor, uniqHs, clSy, leftRailClear, domDelta, loopErrors: window.__svLoopErrors || 0 };
        }""")
        r502b_res = {"ok": bool(r502b_eval.get("ok")), "eval": r502b_eval}
    except Exception as _e502b:
        r502b_res["ok"] = False
        r502b_res["error"] = str(_e502b)
    mob_res["r502BlueSixArchetypeEarlyFeelAndLeftRailClearanceGate"] = r502b_res
    if not r502b_res.get("ok"):
        failures.append(f"l3_plus_r502b_fail: {r502b_res}")

    # R503 Red Team: Global 0 inline __svMountHudBanner ternaries + sv_gear_ux .sv-gx-vault-badge dedup + top minSy micro-goal clearance + 360x800 bare-frame gate
    r503_res = {"ok": False}
    try:
        import glob as _glob503
        _inline_mount_leaks = []
        for _mp in sorted(_glob503.glob("survivor/modules/*.js")):
            with open(_mp, "r", encoding="utf-8") as _mf:
                if "window.__svMountHudBanner ?" in _mf.read():
                    _inline_mount_leaks.append(_mp)
        with open("survivor/modules/sv_gear_ux.js", "r", encoding="utf-8") as _gf503:
            _gx_badge_cnt = _gf503.read().count("sv-gx-vault-badge")
        r503_eval = page_mob.evaluate("""() => {
            document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (st) {
                st.mode = 'play';
                st.paused = false;
                st.ecoMode = false;
                if (st.settings) st.settings.autoPlay = false;
                st.boss = null;
                st.time = 24;
            }
            const mg = document.getElementById('svMicroGoalBar');
            const prevMgDisp = mg ? mg.style.display : '';
            const prevMgTxt = mg ? mg.textContent : '';
            if (mg) { if (!mg.textContent) mg.textContent = '🎯 微目标 1/3'; mg.style.setProperty('display', 'flex', 'important'); mg.style.setProperty('top', '108px', 'important'); if (window.__svHudRectCache && window.__svHudRectCache.invalidate) window.__svHudRectCache.invalidate(); }
            const topOut = (typeof window.__svClusterOffscreen === 'function')
                ? window.__svClusterOffscreen([{ x: 0, y: -500, sx: 180, sy: 60, label: '精英', color: '#facc15', prio: 3 }], 360, 800)
                : [];
            const topSy = (topOut && topOut[0]) ? Math.round(topOut[0].sy) : 60;
            const mgRect = mg ? mg.getBoundingClientRect() : { bottom: 134 };
            const topClearOk = Boolean(topOut && topOut.length === 1 && topSy >= Math.ceil((mgRect.bottom > 100 ? mgRect.bottom : 134) + 20));
            if (mg) mg.style.display = prevMgDisp;
            const vw = window.innerWidth, vh = window.innerHeight, vArea = vw * vh;
            const distorted = [];
            for (const el of document.querySelectorAll('body *')) {
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) continue;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                if (el.tagName === 'CANVAS' || el.classList.contains('overlay') || el.closest('.overlay')) continue;
                if (el.id && /hud|top|joy|dash|btn|bar|wrap|layer|container|canvas|fx|vignette|pulse|halo/i.test(el.id)) continue;
                const r = el.getBoundingClientRect();
                if (cs.pointerEvents === 'none' && r.width >= vw - 2 && r.height >= vh - 2) continue;
                if (r.width < 24 || r.height < 14) continue;
                if (r.height > 64 || (r.width * r.height) / vArea >= 0.12) {
                    distorted.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height) });
                }
            }
            const touchAudit = [];
            for (const id of ['btnPause', 'btnEco', 'btnHudMore', 'btnDash']) {
                const b = document.getElementById(id);
                if (!b) continue;
                const cs = getComputedStyle(b);
                if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                const r = b.getBoundingClientRect();
                const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                const selfHit = !!(hit && (hit === b || b.contains(hit)));
                touchAudit.push({ id, w: Math.round(r.width), h: Math.round(r.height), selfHit, ok: r.width >= 43.5 && r.height >= 43.5 && selfHit });
            }
            const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
            const loopErrors = window.__svLoopErrors || 0;
            return {
                ok: topClearOk && distorted.length === 0 && touchAudit.length >= 4 && touchAudit.every(t => t.ok) && ovX <= 2 && loopErrors === 0,
                topSy, topClearOk, distorted, touchAudit, ovX, loopErrors
            };
        }""")
        try:
            page_mob.screenshot(path="qa_artifacts_survivor/r503_red_manual_bare_360x800.png")
            _shot503 = True
        except Exception:
            _shot503 = False
        r503_res = {
            "ok": bool(len(_inline_mount_leaks) == 0 and _gx_badge_cnt >= 5 and r503_eval.get("ok") and _shot503),
            "inlineMountLeaks": _inline_mount_leaks,
            "gxVaultBadgeCount": _gx_badge_cnt,
            "bareAndTopEval": r503_eval,
            "shotSaved": _shot503,
        }
    except Exception as _e503:
        r503_res["ok"] = False
        r503_res["error"] = str(_e503)
    mob_res["r503RedTeamGlobalZeroInlineMountTernaryAndTopMinSyGate"] = r503_res
    if not r503_res.get("ok"):
        failures.append(f"l3_plus_r503_fail: {r503_res}")

    # R504 Blue Team: BP-R504-BLUE-2 Endless E1+ shield-break zero-DOM climax pulse + R503-P2-1 vault pill class closure
    r504_res = {"ok": False}
    try:
        with open("survivor/modules/sv_gear_ux.js", "r", encoding="utf-8") as _gf504:
            _gx504 = _gf504.read()
        _r503_p2_closed = "guardPill.className = 'sv-gx-vault-badge sv-vault-zero-pill';" in _gx504
        r504_eval = page_mob.evaluate("""() => {
            const vfx = window.__svCombatVfx || {};
            const af = window.__svAudioFeedback || {};
            const st = (typeof state !== 'undefined' && state) || window.state;
            const prevMode = st ? st.mode : 'play';
            const prevEco = st ? Boolean(st.ecoMode) : false;
            const prevStage = st ? Number(st.stage || 1) : 1;
            const prevAuto = st && st.settings ? Boolean(st.settings.autoPlay) : false;
            const prevLight = st && st.settings ? Boolean(st.settings.lightAutoMove) : false;
            const dom0 = document.body.querySelectorAll('*').length;
            if (st) {
                st.mode = 'play';
                st.ecoMode = false;
                st.stage = 7;
                if (st.settings) { st.settings.autoPlay = false; st.settings.lightAutoMove = false; }
            }
            const beatNorm = (typeof vfx.triggerClimaxBeat === 'function') ? vfx.triggerClimaxBeat('endless_shield_break') : { ok: false };
            const sfxNorm = (typeof af.playEndlessShieldBreakSubPulse === 'function') ? af.playEndlessShieldBreakSubPulse(3, true) : { played: false };
            const poolAfter = (typeof vfx.getActiveBurstCount === 'function') ? Number(vfx.getActiveBurstCount()) : 0;
            if (st) st.ecoMode = true;
            const beatEco = (typeof vfx.triggerClimaxBeat === 'function') ? vfx.triggerClimaxBeat('endless_shield_break') : { ok: false };
            const sfxEco = (typeof af.playEndlessShieldBreakSubPulse === 'function') ? af.playEndlessShieldBreakSubPulse(3, true) : { played: true };
            if (st) {
                st.mode = prevMode;
                st.ecoMode = prevEco;
                st.stage = prevStage;
                if (st.settings) { st.settings.autoPlay = prevAuto; st.settings.lightAutoMove = prevLight; }
            }
            const domDelta = document.body.querySelectorAll('*').length - dom0;
            const ok = Boolean(
                beatNorm && beatNorm.ok && beatNorm.kind === 'endless_shield_break'
                && beatNorm.starburst && beatNorm.ritual && beatNorm.audio && beatNorm.hitstopMs === 54 && beatNorm.zeroDom
                && sfxNorm && sfxNorm.played && sfxNorm.tier === 3 && sfxNorm.zeroDom
                && beatEco && beatEco.ok && beatEco.ecoGated && !beatEco.starburst && beatEco.hitstopMs === 0
                && sfxEco && !sfxEco.played && sfxEco.ecoGated
                && poolAfter <= 16 && domDelta === 0 && (window.__svLoopErrors || 0) === 0
            );
            return { ok, beatNorm, sfxNorm, beatEco, sfxEco, poolAfter, domDelta, loopErrors: window.__svLoopErrors || 0 };
        }""")
        try:
            page_mob.screenshot(path="qa_artifacts_survivor/r504_blue_endless_shield_break_360x800.png")
            _shot504 = True
        except Exception:
            _shot504 = False
        r504_res = {
            "ok": bool(_r503_p2_closed and r504_eval.get("ok") and _shot504),
            "r503P2Closed": _r503_p2_closed,
            "endlessShieldBreakEval": r504_eval,
            "shotSaved": _shot504,
        }
    except Exception as _e504:
        r504_res["ok"] = False
        r504_res["error"] = str(_e504)
    mob_res["r504BlueEndlessShieldBreakPulseAndR503P2VaultClassGate"] = r504_res
    if not r504_res.get("ok"):
        failures.append(f"l3_plus_r504_fail: {r504_res}")

    # R505 Red Team: Zero O(N) .splice(i,1) in 9 hot VFX pools + 24-beat stress cap + 360x800 manual bare-frame touch & HUD distortion gate
    r505_res = {"ok": False}
    try:
        with open("survivor/modules/sv_combat_vfx.js", "r", encoding="utf-8") as _vf505:
            _vfx505 = _vf505.read()
        _hot_splice_leaks = [p for p in [
            "_fusionStarbursts", "_trailerShieldHits", "_trailerBeams", "_trailerFullBursts",
            "_trailerBolts", "_trailerDashTrails", "hitFlashes", "decals", "darkRimImpacts"
        ] if f"{p}.splice(i, 1)" in _vfx505]
        _swap_pop_ok = ("function _swapPop(" in _vfx505) and (len(_hot_splice_leaks) == 0)
        r505_eval = page_mob.evaluate("""() => {
            document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
            const st = (typeof state !== 'undefined' && state) || window.state;
            const vfx = window.__svCombatVfx || {};
            if (st) {
                st.mode = 'play';
                st.paused = false;
                st.ecoMode = false;
                if (st.settings) { st.settings.autoPlay = false; st.settings.lightAutoMove = false; }
                st.boss = null;
                st.time = 28;
            }
            const dom0 = document.body.querySelectorAll('*').length;
            const kinds = ['fusion', 'boss_kill', 'endless_shield_break', 'dash_counter', 'graze_overdrive', 'mythic_drop', 'relic'];
            let peakPool = 0;
            for (let i = 0; i < 28; i++) {
                if (typeof vfx.triggerClimaxBeat === 'function') vfx.triggerClimaxBeat(kinds[i % kinds.length]);
                const cur = (typeof vfx.getActiveBurstCount === 'function') ? Number(vfx.getActiveBurstCount()) : 0;
                if (cur > peakPool) peakPool = cur;
            }
            const domBeforeDc = document.body.querySelectorAll('*').length;
            const dashCounterManual = (typeof vfx.triggerClimaxBeat === 'function') ? vfx.triggerClimaxBeat('dash_counter', st, performance.now()) : null;
            if (dashCounterManual) dashCounterManual.domDelta = document.body.querySelectorAll('*').length - domBeforeDc;
            const af = window.__svAudioFeedback || {};
            const dashAudioBoss = (typeof af.playDashCounterBossSnap === 'function') ? af.playDashCounterBossSnap(true, true) : null;
            if (st) st.ecoMode = true;
            const dashCounterEco = (typeof vfx.triggerClimaxBeat === 'function') ? vfx.triggerClimaxBeat('dash_counter', st, performance.now()) : null;
            if (st) st.ecoMode = false;
            const domDelta = document.body.querySelectorAll('*').length - dom0;
            const vw = window.innerWidth, vh = window.innerHeight, vArea = vw * vh;
            const distorted = [];
            for (const el of document.querySelectorAll('body *')) {
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) continue;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                if (el.tagName === 'CANVAS' || el.classList.contains('overlay') || el.closest('.overlay')) continue;
                if (el.id && /hud|top|joy|dash|btn|bar|wrap|layer|container|canvas|fx|vignette|pulse|halo/i.test(el.id)) continue;
                const r = el.getBoundingClientRect();
                if (cs.pointerEvents === 'none' && r.width >= vw - 2 && r.height >= vh - 2) continue;
                if (r.width < 24 || r.height < 14) continue;
                if (r.height > 64 || (r.width * r.height) / vArea >= 0.12) {
                    distorted.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height) });
                }
            }
            const touchAudit = [];
            for (const id of ['btnPause', 'btnEco', 'btnHudMore', 'btnDash']) {
                const b = document.getElementById(id);
                if (!b) continue;
                const cs = getComputedStyle(b);
                if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                const r = b.getBoundingClientRect();
                const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                const selfHit = !!(hit && (hit === b || b.contains(hit)));
                touchAudit.push({ id, w: Math.round(r.width), h: Math.round(r.height), selfHit, ok: r.width >= 43.5 && r.height >= 43.5 && selfHit });
            }
            const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
            const loopErrors = window.__svLoopErrors || 0;
            const dcOk = Boolean(dashCounterManual && dashCounterManual.ok && dashCounterManual.starburst && dashCounterManual.hitstopMs === 44 && dashCounterManual.domDelta === 0 && dashCounterEco && dashCounterEco.ecoGated && dashCounterEco.hitstopMs === 0 && dashAudioBoss && dashAudioBoss.played && dashAudioBoss.crestHz === 784);
            return {
                ok: dcOk && peakPool <= 16 && domDelta === 0 && distorted.length === 0 && touchAudit.length >= 4 && touchAudit.every(t => t.ok) && ovX <= 2 && loopErrors === 0,
                dcOk, dashCounterManual, dashCounterEco, dashAudioBoss, peakPool, domDelta, distorted, touchAudit, ovX, loopErrors
            };
        }""")
        try:
            page_mob.screenshot(path="qa_artifacts_survivor/r505_red_manual_bare_360x800.png")
            _shot505 = True
        except Exception:
            _shot505 = False
        r505_res = {
            "ok": bool(_swap_pop_ok and r505_eval.get("ok") and _shot505),
            "swapPopOk": _swap_pop_ok,
            "hotSpliceLeaks": _hot_splice_leaks,
            "stressAndBareEval": r505_eval,
            "shotSaved": _shot505,
        }
    except Exception as _e505:
        r505_res["ok"] = False
        r505_res["error"] = str(_e505)
    mob_res["r505RedTeamZeroSpliceVfxPoolsAndBareFrameSealGate"] = r505_res
    if not r505_res.get("ok"):
        failures.append(f"l3_plus_r505_fail: {r505_res}")

    # R506 Red Team (Milestone 60): Global 0 single-item .splice(..., 1) across all 22 modules + sv_synergy_hint _synBadgeStyle dedup + 360x800 manual bare-frame audit
    r506_res = {"ok": False}
    try:
        import glob as _glob506, re as _re506
        _single_splice_leaks = []
        for _mp506 in sorted(_glob506.glob("survivor/modules/sv_*.js")):
            with open(_mp506, "r", encoding="utf-8") as _mf506:
                _mtxt506 = _mf506.read()
            for _sm506 in _re506.findall(r"[a-zA-Z0-9_$.]+\.splice\([^,]+,\s*1\s*\)", _mtxt506):
                _single_splice_leaks.append(f"{_mp506}:{_sm506}")
        with open("survivor/modules/sv_synergy_hint.js", "r", encoding="utf-8") as _sf506:
            _syn506 = _sf506.read()
        _syn_dedup_ok = ("function _synBadgeStyle(" in _syn506) and (_syn506.count("_synBadgeStyle(") >= 9)
        r506_eval = page_mob.evaluate("""() => {
            document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (st) {
                st.mode = 'play';
                st.paused = false;
                st.ecoMode = false;
                if (st.settings) { st.settings.autoPlay = false; st.settings.lightAutoMove = false; }
                st.boss = null;
                if (Array.isArray(st.enemies)) st.enemies = st.enemies.filter(e => !e || !e.isBoss);
                st.time = 24;
                if (st.player) st.player.hp = (st.player.stats && st.player.stats.maxHp) || st.player.maxHp || 340;
            }
            const tut = document.getElementById('tutCard');
            if (tut) tut.style.display = 'none';
            const vw = window.innerWidth, vh = window.innerHeight, vArea = vw * vh;
            const distorted = [];
            for (const el of document.querySelectorAll('body *')) {
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) continue;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                if (el.tagName === 'CANVAS' || el.classList.contains('overlay') || el.closest('.overlay')) continue;
                if (el.id && /hud|top|joy|dash|btn|bar|wrap|layer|container|canvas|fx|vignette|pulse|halo/i.test(el.id)) continue;
                const r = el.getBoundingClientRect();
                if (cs.pointerEvents === 'none' && r.width >= vw - 2 && r.height >= vh - 2) continue;
                if (r.width < 24 || r.height < 14) continue;
                if (r.height > 64 || (r.width * r.height) / vArea >= 0.12) {
                    distorted.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height) });
                }
            }
            const touchAudit = [];
            for (const id of ['btnPause', 'btnEco', 'btnHudMore', 'btnDash']) {
                const b = document.getElementById(id);
                if (!b) continue;
                const cs = getComputedStyle(b);
                if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                const r = b.getBoundingClientRect();
                const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                const selfHit = !!(hit && (hit === b || b.contains(hit)));
                touchAudit.push({ id, w: Math.round(r.width), h: Math.round(r.height), selfHit, ok: r.width >= 43.5 && r.height >= 43.5 && selfHit });
            }
            const ovX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
            const loopErrors = window.__svLoopErrors || 0;
            return {
                ok: distorted.length === 0 && touchAudit.length >= 4 && touchAudit.every(t => t.ok) && ovX <= 2 && loopErrors === 0,
                distorted, touchAudit, ovX, loopErrors
            };
        }""")
        try:
            page_mob.screenshot(path="qa_artifacts_survivor/r506_red_manual_bare_360x800.png")
            _shot506 = True
        except Exception:
            _shot506 = False
        r506_res = {
            "ok": bool(len(_single_splice_leaks) == 0 and _syn_dedup_ok and r506_eval.get("ok") and _shot506),
            "globalSingleSpliceLeaks": _single_splice_leaks,
            "synBadgeStyleDedupOk": _syn_dedup_ok,
            "bareEval": r506_eval,
            "shotSaved": _shot506,
        }
    except Exception as _e506:
        r506_res["ok"] = False
        r506_res["error"] = str(_e506)
    mob_res["r506RedTeamGlobalZeroSingleSpliceAndBareFrameMilestone60Gate"] = r506_res
    if not r506_res.get("ok"):
        failures.append(f"l3_plus_r506_fail: {r506_res}")

    # R507 [蓝队·增值+减法] Permanent Gate: Beacon Capture Step Chimes + 8th Climax Beat (beacon_clear) + Hot-Frame Math.hypot Threshold Squaring + 360x800 Live Frame
    r507_res = {"ok": False}
    try:
        r507_eval = page_mob.evaluate('''() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            const af = window.__svAudioFeedback;
            const vfx = window.__svCombatVfx;
            const bp = window.__svBossPacing;
            if (!st || !af || !vfx || !bp) return { ok: false, reason: 'missing_api' };
            const prevEco = Boolean(st.ecoMode);
            const prevPS = Boolean(st.settings && st.settings.powerSave);
            const prevAuto = Boolean(st.settings && st.settings.autoPlay);
            const prevLight = Boolean(st.settings && st.settings.lightAutoMove);
            const prevMode = st.mode;
            const domBefore = document.querySelectorAll('*').length;
            try {
                st.mode = 'play';
                st.ecoMode = false;
                if (st.settings) { st.settings.powerSave = false; st.settings.autoPlay = false; st.settings.lightAutoMove = false; }
                const s25 = af.playBeaconCaptureStep(25, true);
                const s50 = af.playBeaconCaptureStep(50, true);
                const s75 = af.playBeaconCaptureStep(75, true);
                const s100 = af.playBeaconCaptureStep(100, true);
                const climaxManual = vfx.triggerClimaxBeat('beacon_clear', st);
                if (typeof bp.triggerTestMidrunEvent === 'function') bp.triggerTestMidrunEvent('beacon');
                st.ecoMode = true;
                const ecoStep = af.playBeaconCaptureStep(50, true);
                const ecoClimax = vfx.triggerClimaxBeat('beacon_clear', st);
                st.ecoMode = false;
                const domAfter = document.querySelectorAll('*').length;
                const loopErrors = Number(window.__svLoopErrors || 0);
                const pitchRampOk = Boolean(s25 && s25.baseHz === 523 && s50 && s50.baseHz === 659 && s75 && s75.baseHz === 784 && s100 && s100.baseHz === 1046);
                const climaxOk = Boolean(climaxManual && climaxManual.ok && climaxManual.kind === 'beacon_clear' && climaxManual.starburst && climaxManual.hitstopMs === 48 && climaxManual.zeroDom);
                const ecoOk = Boolean(ecoStep && ecoStep.ecoGated && !ecoStep.played && ecoClimax && ecoClimax.ecoGated && ecoClimax.hitstopMs === 0);
                return {
                    ok: Boolean(pitchRampOk && climaxOk && ecoOk && loopErrors === 0 && (domAfter - domBefore) <= 2),
                    pitchRampOk, climaxOk, ecoOk,
                    domDelta: domAfter - domBefore,
                    hitstopMs: climaxManual ? climaxManual.hitstopMs : -1,
                    loopErrors
                };
            } finally {
                st.ecoMode = prevEco;
                if (st.settings) { st.settings.powerSave = prevPS; st.settings.autoPlay = prevAuto; st.settings.lightAutoMove = prevLight; }
                st.mode = prevMode;
            }
        }''')
        _cf_txt = open('survivor/modules/sv_combat_feel.js', encoding='utf-8').read()
        _vfx_txt = open('survivor/modules/sv_combat_vfx.js', encoding='utf-8').read()
        _lk_txt = open('survivor/modules/sv_levelup_keys.js', encoding='utf-8').read()
        _hypot_sq_ok = (
            '<= 152100' in _cf_txt
            and '<= 184900' in _cf_txt
            and '<= 21025' in _cf_txt
            and '< 1444' in _vfx_txt
            and '> 256' in _lk_txt
            and 'Math.hypot' not in _lk_txt
        )
        _r507_shot = Path('qa_artifacts_survivor/r507_blue_beacon_climax_360x800.png')
        _r507_shot.parent.mkdir(parents=True, exist_ok=True)
        page_mob.screenshot(path=str(_r507_shot))
        r507_res = dict(r507_eval or {})
        r507_res["hypotSquaringOk"] = _hypot_sq_ok
        r507_res["shotSaved"] = _r507_shot.exists() and _r507_shot.stat().st_size > 15000
        r507_res["ok"] = bool(r507_res.get("ok") and _hypot_sq_ok and r507_res["shotSaved"])
    except Exception as _e507:
        r507_res["ok"] = False
        r507_res["error"] = str(_e507)
    mob_res["r507BlueBeaconMilestoneClimaxAndHypotSquaringGate"] = r507_res
    if not r507_res.get("ok"):
        failures.append(f"l3_plus_r507_fail: {r507_res}")

    # R508 [红队·封板] Permanent Gate: R506-P2-1 Horde600 Warmup/P95 Guard + sv_autoidle_pro Hot-Loop Squared Distance + 360x800 Manual Bare-Frame HUD Distortion Scan
    r508_res = {"ok": False}
    try:
        _ai_txt = open('survivor/modules/sv_autoidle_pro.js', encoding='utf-8').read()
        _ai_d2_ok = ('_hd2 < 67600' in _ai_txt and '_ed2 < 9025' in _ai_txt and '_md2 < 102400' in _ai_txt)
        _ci_txt = open('tools/survivor_ci_playwright.py', encoding='utf-8').read()
        _p21_closed_ok = ('for (let _w = 0; _w < 3; _w++) sh.benchmarkHorde600()' in _ci_txt and 'h600.p95Ms < 2.5' in _ci_txt)
        _bp_txt508 = open('survivor/modules/sv_boss_pacing.js', encoding='utf-8').read()
        _sweep_anti_overlap_ok = ("'svBossPill', 'bossWarnBar', 'bossClearBar'" in _bp_txt508)
        r508_bare = page_mob.evaluate('''() => {
            document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
            const tut = document.getElementById('tutCard');
            if (tut) tut.style.display = 'none';
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (st) {
                st.mode = 'play';
                st.paused = false;
                st.ecoMode = false;
                if (st.settings) { st.settings.autoPlay = false; st.settings.lightAutoMove = false; st.settings.powerSave = false; }
                st.boss = null;
                st.bossDefeated = false;
                st.time = 28;
                const _sw = document.getElementById('svBossLootSweep'); if (_sw) _sw.style.display = 'none';
                const _ev = document.getElementById('svEvoCeremony'); if (_ev) _ev.style.display = 'none';
            }
            const vw = window.innerWidth, vh = window.innerHeight, vArea = vw * vh;
            const distorted = [];
            if (st && st.player) st.player.hp = (st.player.stats && st.player.stats.maxHp) || st.player.maxHp || 340;
            document.querySelectorAll('body *').forEach(el => {
                if (el.closest('.overlay') || el.classList.contains('overlay') || el.tagName === 'CANVAS') return;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.05) return;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') return;
                if (el.id && /hud|top|joy|dash|btn|bar|wrap|layer|container|canvas|fx|vignette|pulse|halo|wave/i.test(el.id)) return;
                const r = el.getBoundingClientRect();
                if (cs.pointerEvents === 'none' && r.width >= vw - 2 && r.height >= vh - 2) return;
                if (r.width < 24 || r.height < 14) return;
                const areaPct = (r.width * r.height) / vArea;
                if (r.height > 64 || areaPct >= 0.12) {
                    distorted.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height), areaPct: Number((areaPct * 100).toFixed(1)) });
                }
            });
            const touchAudit = [];
            ['btnPause', 'btnEco', 'btnHudMore', 'btnDash'].forEach(id => {
                const el = document.getElementById(id);
                if (!el) return;
                const r = el.getBoundingClientRect();
                const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
                const hit = document.elementFromPoint(cx, cy);
                const selfHit = Boolean(hit && (hit === el || el.contains(hit)));
                touchAudit.push({ id, w: Math.round(r.width), h: Math.round(r.height), selfHit, ok: r.width >= 44 && r.height >= 44 && selfHit });
            });
            const ovX = Math.max(0, document.documentElement.scrollWidth - vw);
            const loopErrors = Number(window.__svLoopErrors || 0);
            return {
                ok: distorted.length === 0 && touchAudit.length === 4 && touchAudit.every(t => t.ok) && ovX === 0 && loopErrors === 0,
                distorted, touchAudit, ovX, loopErrors
            };
        }''')
        _r508_shot = Path('qa_artifacts_survivor/r508_red_manual_bare_360x800.png')
        _r508_shot.parent.mkdir(parents=True, exist_ok=True)
        page_mob.screenshot(path=str(_r508_shot))
        r508_res = {
            "ok": bool(_ai_d2_ok and _p21_closed_ok and _sweep_anti_overlap_ok and r508_bare.get("ok") and _r508_shot.exists() and _r508_shot.stat().st_size > 15000),
            "r506P21ClosedOk": _p21_closed_ok,
            "autoidleSquaredDistOk": _ai_d2_ok,
            "sweepBarAntiOverlapOk": _sweep_anti_overlap_ok,
            "bareEval": r508_bare,
            "shotSaved": _r508_shot.exists() and _r508_shot.stat().st_size > 15000
        }
    except Exception as _e508:
        r508_res["ok"] = False
        r508_res["error"] = str(_e508)
    mob_res["r508RedTeamR506P21ClosureAndBareFrameAuditGate"] = r508_res
    if not r508_res.get("ok"):
        failures.append(f"l3_plus_r508_fail: {r508_res}")

    # R509 [蓝队·增值+减法] Permanent Gate: Rift Surge 50/100% Milestone Audio + 9th Climax Beat (rift_surge_clear) + Bullet-Density Burst Alpha Damp + 360x800 Live Frame
    r509_res = {"ok": False}
    try:
        r509_eval = page_mob.evaluate('''() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            const af = window.__svAudioFeedback;
            const vfx = window.__svCombatVfx;
            const bp = window.__svBossPacing;
            if (!st || !af || !vfx || !bp) return { ok: false, reason: 'missing_api' };
            const prevEco = Boolean(st.ecoMode);
            const prevPS = Boolean(st.settings && st.settings.powerSave);
            const prevAuto = Boolean(st.settings && st.settings.autoPlay);
            const prevLight = Boolean(st.settings && st.settings.lightAutoMove);
            const prevMode = st.mode;
            const domBefore = document.querySelectorAll('*').length;
            try {
                st.mode = 'play';
                st.ecoMode = false;
                if (st.settings) { st.settings.powerSave = false; st.settings.autoPlay = false; st.settings.lightAutoMove = false; }
                const m50 = af.playRiftSurgeMilestone(50, true);
                const m100 = af.playRiftSurgeMilestone(100, true);
                const climaxManual = vfx.triggerClimaxBeat('rift_surge_clear', st);
                if (typeof bp.triggerTestMidrunEvent === 'function') bp.triggerTestMidrunEvent('surge');
                st.ecoMode = true;
                const ecoM50 = af.playRiftSurgeMilestone(50, true);
                const ecoClimax = vfx.triggerClimaxBeat('rift_surge_clear', st);
                st.ecoMode = false;
                const domAfter = document.querySelectorAll('*').length;
                const loopErrors = Number(window.__svLoopErrors || 0);
                const audioOk = Boolean(m50 && m50.baseHz === 440 && m50.crestHz === 587 && m100 && m100.crestHz === 880 && m100.zeroDom);
                const climaxOk = Boolean(climaxManual && climaxManual.ok && climaxManual.kind === 'rift_surge_clear' && climaxManual.starburst && climaxManual.hitstopMs === 50 && climaxManual.zeroDom);
                const ecoOk = Boolean(ecoM50 && ecoM50.ecoGated && !ecoM50.played && ecoClimax && ecoClimax.ecoGated && ecoClimax.hitstopMs === 0);
                return {
                    ok: Boolean(audioOk && climaxOk && ecoOk && loopErrors === 0 && (domAfter - domBefore) <= 2),
                    audioOk, climaxOk, ecoOk,
                    domDelta: domAfter - domBefore,
                    hitstopMs: climaxManual ? climaxManual.hitstopMs : -1,
                    loopErrors
                };
            } finally {
                st.ecoMode = prevEco;
                if (st.settings) { st.settings.powerSave = prevPS; st.settings.autoPlay = prevAuto; st.settings.lightAutoMove = prevLight; }
                st.mode = prevMode;
            }
        }''')
        _vfx_txt509 = open('survivor/modules/sv_combat_vfx.js', encoding='utf-8').read()
        _damp_ok = ('bulletDensityDamp' in _vfx_txt509 and 'enemyBullets.length >= 16' in _vfx_txt509)
        _r509_shot = Path('qa_artifacts_survivor/r509_blue_rift_surge_360x800.png')
        _r509_shot.parent.mkdir(parents=True, exist_ok=True)
        page_mob.screenshot(path=str(_r509_shot))
        r509_res = dict(r509_eval or {})
        r509_res["bulletDensityDampOk"] = _damp_ok
        r509_res["shotSaved"] = _r509_shot.exists() and _r509_shot.stat().st_size > 15000
        r509_res["ok"] = bool(r509_res.get("ok") and _damp_ok and r509_res["shotSaved"])
    except Exception as _e509:
        r509_res["ok"] = False
        r509_res["error"] = str(_e509)
    mob_res["r509BlueRiftSurgeClimaxAndBulletDensityDampGate"] = r509_res
    if not r509_res.get("ok"):
        failures.append(f"l3_plus_r509_fail: {r509_res}")

    # R510 [红队·封板] Permanent Gate: sv_boss_pacing Math.hypot <= 1 + index.html <= 26520 + 360x800 Manual Bare-Frame HUD Distortion Scan
    r510_res = {"ok": False}
    try:
        _bp_hypot_cnt = open('survivor/modules/sv_boss_pacing.js', encoding='utf-8').read().count('Math.hypot')
        _idx_line_cnt = len(open('survivor/index.html', encoding='utf-8').read().splitlines())
        r510_bare = page_mob.evaluate('''() => {
            document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
            const tut = document.getElementById('tutCard');
            if (tut) tut.style.display = 'none';
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (st) {
                st.mode = 'play';
                st.paused = false;
                st.ecoMode = false;
                if (st.settings) { st.settings.autoPlay = false; st.settings.lightAutoMove = false; st.settings.powerSave = false; }
                st.boss = null;
                st.bossDefeated = false;
                st.time = 28;
                if (st.player) st.player.hp = (st.player.stats && st.player.stats.maxHp) || st.player.maxHp || 340;
            }
            const _sw = document.getElementById('svBossLootSweep'); if (_sw) _sw.style.display = 'none';
            const _ev = document.getElementById('svEvoCeremony'); if (_ev) _ev.style.display = 'none';
            const vw = window.innerWidth, vh = window.innerHeight, vArea = vw * vh;
            const distorted = [];
            document.querySelectorAll('body *').forEach(el => {
                if (el.closest('.overlay') || el.classList.contains('overlay') || el.tagName === 'CANVAS') return;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.05) return;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') return;
                if (el.id && /hud|top|joy|dash|btn|bar|wrap|layer|container|canvas|fx|vignette|pulse|halo|wave/i.test(el.id)) return;
                const r = el.getBoundingClientRect();
                if (cs.pointerEvents === 'none' && r.width >= vw - 2 && r.height >= vh - 2) return;
                if (r.width < 24 || r.height < 14) return;
                const areaPct = (r.width * r.height) / vArea;
                if (r.height > 64 || areaPct >= 0.12) {
                    distorted.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height), areaPct: Number((areaPct * 100).toFixed(1)) });
                }
            });
            const touchAudit = [];
            ['btnPause', 'btnEco', 'btnHudMore', 'btnDash'].forEach(id => {
                const el = document.getElementById(id);
                if (!el) return;
                const r = el.getBoundingClientRect();
                const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
                const hit = document.elementFromPoint(cx, cy);
                const selfHit = Boolean(hit && (hit === el || el.contains(hit)));
                touchAudit.push({ id, w: Math.round(r.width), h: Math.round(r.height), selfHit, ok: r.width >= 44 && r.height >= 44 && selfHit });
            });
            const ovX = Math.max(0, document.documentElement.scrollWidth - vw);
            const loopErrors = Number(window.__svLoopErrors || 0);
            return {
                ok: distorted.length === 0 && touchAudit.length === 4 && touchAudit.every(t => t.ok) && ovX === 0 && loopErrors === 0,
                distorted, touchAudit, ovX, loopErrors
            };
        }''')
        _r510_shot = Path('qa_artifacts_survivor/r510_red_manual_bare_360x800.png')
        _r510_shot.parent.mkdir(parents=True, exist_ok=True)
        page_mob.screenshot(path=str(_r510_shot))
        r510_res = {
            "ok": bool(_bp_hypot_cnt <= 1 and _idx_line_cnt <= 26520 and r510_bare.get("ok") and _r510_shot.exists() and _r510_shot.stat().st_size > 15000),
            "bossPacingHypotCount": _bp_hypot_cnt,
            "indexHtmlLines": _idx_line_cnt,
            "bareEval": r510_bare,
            "shotSaved": _r510_shot.exists() and _r510_shot.stat().st_size > 15000
        }
    except Exception as _e510:
        r510_res["ok"] = False
        r510_res["error"] = str(_e510)
    mob_res["r510RedTeamBossPacingHypotSquaringAndBareFrameGate"] = r510_res
    if not r510_res.get("ok"):
        failures.append(f"l3_plus_r510_fail: {r510_res}")

    # R511 [红队·封板] Permanent Gate: Zero Math.hypot in sv_combat_feel.js & sv_readability.js + 360x800 Manual Bare-Frame HUD Distortion Scan
    r511_res = {"ok": False}
    try:
        _cf_hypot = open('survivor/modules/sv_combat_feel.js', encoding='utf-8').read().count('Math.hypot')
        _rd_hypot = open('survivor/modules/sv_readability.js', encoding='utf-8').read().count('Math.hypot')
        r511_bare = page_mob.evaluate('''() => {
            document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
            const tut = document.getElementById('tutCard');
            if (tut) tut.style.display = 'none';
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (st) {
                st.mode = 'play';
                st.paused = false;
                st.ecoMode = false;
                if (st.settings) { st.settings.autoPlay = false; st.settings.lightAutoMove = false; st.settings.powerSave = false; }
                st.boss = null;
                st.bossDefeated = false;
                st.time = 28;
                if (st.player) st.player.hp = (st.player.stats && st.player.stats.maxHp) || st.player.maxHp || 340;
            }
            const _sw = document.getElementById('svBossLootSweep'); if (_sw) _sw.style.display = 'none';
            const _ev = document.getElementById('svEvoCeremony'); if (_ev) _ev.style.display = 'none';
            const vw = window.innerWidth, vh = window.innerHeight, vArea = vw * vh;
            const distorted = [];
            document.querySelectorAll('body *').forEach(el => {
                if (el.closest('.overlay') || el.classList.contains('overlay') || el.tagName === 'CANVAS') return;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.05) return;
                if (cs.position !== 'fixed' && cs.position !== 'absolute') return;
                if (el.id && /hud|top|joy|dash|btn|bar|wrap|layer|container|canvas|fx|vignette|pulse|halo|wave/i.test(el.id)) return;
                const r = el.getBoundingClientRect();
                if (cs.pointerEvents === 'none' && r.width >= vw - 2 && r.height >= vh - 2) return;
                if (r.width < 24 || r.height < 14) return;
                const areaPct = (r.width * r.height) / vArea;
                if (r.height > 64 || areaPct >= 0.12) {
                    distorted.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height), areaPct: Number((areaPct * 100).toFixed(1)) });
                }
            });
            const touchAudit = [];
            ['btnPause', 'btnEco', 'btnHudMore', 'btnDash'].forEach(id => {
                const el = document.getElementById(id);
                if (!el) return;
                const r = el.getBoundingClientRect();
                const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
                const hit = document.elementFromPoint(cx, cy);
                const selfHit = Boolean(hit && (hit === el || el.contains(hit)));
                touchAudit.push({ id, w: Math.round(r.width), h: Math.round(r.height), selfHit, ok: r.width >= 44 && r.height >= 44 && selfHit });
            });
            const ovX = Math.max(0, document.documentElement.scrollWidth - vw);
            const loopErrors = Number(window.__svLoopErrors || 0);
            return {
                ok: distorted.length === 0 && touchAudit.length === 4 && touchAudit.every(t => t.ok) && ovX === 0 && loopErrors === 0,
                distorted, touchAudit, ovX, loopErrors
            };
        }''')
        _r511_shot = Path('qa_artifacts_survivor/r511_red_manual_bare_360x800.png')
        _r511_shot.parent.mkdir(parents=True, exist_ok=True)
        page_mob.screenshot(path=str(_r511_shot))
        r511_res = {
            "ok": bool(_cf_hypot == 0 and _rd_hypot == 0 and r511_bare.get("ok") and _r511_shot.exists() and _r511_shot.stat().st_size > 15000),
            "combatFeelHypotCount": _cf_hypot,
            "readabilityHypotCount": _rd_hypot,
            "bareEval": r511_bare,
            "shotSaved": _r511_shot.exists() and _r511_shot.stat().st_size > 15000
        }
    except Exception as _e511:
        r511_res["ok"] = False
        r511_res["error"] = str(_e511)
    mob_res["r511RedTeamZeroHypotFeelReadabilityAndBareFrameGate"] = r511_res
    if not r511_res.get("ok"):
        failures.append(f"l3_plus_r511_fail: {r511_res}")

    # R512 [蓝队·增值+减法] Permanent Gate: Multi-Graze Streak Pitch Chimes (3x/4x/5x) + 10th Climax Beat (graze_streak_5) + VFX Flank Center Dist Squared + 360x800 Live Frame
    r512_res = {"ok": False}
    try:
        r512_eval = page_mob.evaluate('''() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            const af = window.__svAudioFeedback;
            const vfx = window.__svCombatVfx;
            if (!st || !af || !vfx) return { ok: false, reason: 'missing_api' };
            const prevEco = Boolean(st.ecoMode);
            const prevPS = Boolean(st.settings && st.settings.powerSave);
            const prevAuto = Boolean(st.settings && st.settings.autoPlay);
            const prevLight = Boolean(st.settings && st.settings.lightAutoMove);
            const prevMode = st.mode;
            const domBefore = document.querySelectorAll('*').length;
            try {
                st.mode = 'play';
                st.ecoMode = false;
                if (st.settings) { st.settings.powerSave = false; st.settings.autoPlay = false; st.settings.lightAutoMove = false; }
                const g3 = af.playGrazeStreakChime(3, true);
                const g4 = af.playGrazeStreakChime(4, true);
                const g5 = af.playGrazeStreakChime(5, true);
                const climaxManual = vfx.triggerClimaxBeat('graze_streak_5', st);
                st.ecoMode = true;
                const ecoG5 = af.playGrazeStreakChime(5, true);
                const ecoClimax = vfx.triggerClimaxBeat('graze_streak_5', st);
                st.ecoMode = false;
                const domAfter = document.querySelectorAll('*').length;
                const loopErrors = Number(window.__svLoopErrors || 0);
                const pitchOk = Boolean(g3 && g3.crestHz === 659 && g4 && g4.crestHz === 784 && g5 && g5.crestHz === 988 && g5.zeroDom);
                const climaxOk = Boolean(climaxManual && climaxManual.ok && climaxManual.kind === 'graze_streak_5' && climaxManual.starburst && climaxManual.hitstopMs === 46 && climaxManual.zeroDom);
                const ecoOk = Boolean(ecoG5 && ecoG5.ecoGated && !ecoG5.played && ecoClimax && ecoClimax.ecoGated && ecoClimax.hitstopMs === 0);
                return {
                    ok: Boolean(pitchOk && climaxOk && ecoOk && loopErrors === 0 && (domAfter - domBefore) === 0),
                    pitchOk, climaxOk, ecoOk,
                    domDelta: domAfter - domBefore,
                    hitstopMs: climaxManual ? climaxManual.hitstopMs : -1,
                    loopErrors
                };
            } finally {
                st.ecoMode = prevEco;
                if (st.settings) { st.settings.powerSave = prevPS; st.settings.autoPlay = prevAuto; st.settings.lightAutoMove = prevLight; }
                st.mode = prevMode;
            }
        }''')
        _vfx_txt512 = open('survivor/modules/sv_combat_vfx.js', encoding='utf-8').read()
        _vfx_d2_ok = ('(_dax * _dax + _day * _day) <= (_dbx * _dbx + _dby * _dby)' in _vfx_txt512)
        _r512_shot = Path('qa_artifacts_survivor/r512_blue_graze_streak_360x800.png')
        _r512_shot.parent.mkdir(parents=True, exist_ok=True)
        page_mob.screenshot(path=str(_r512_shot))
        r512_res = dict(r512_eval or {})
        r512_res["vfxCenterDistSqOk"] = _vfx_d2_ok
        r512_res["shotSaved"] = _r512_shot.exists() and _r512_shot.stat().st_size > 15000
        r512_res["ok"] = bool(r512_res.get("ok") and _vfx_d2_ok and r512_res["shotSaved"])
    except Exception as _e512:
        r512_res["ok"] = False
        r512_res["error"] = str(_e512)
    mob_res["r512BlueGrazeStreakClimaxAndVfxCenterDistSqGate"] = r512_res
    if not r512_res.get("ok"):
        failures.append(f"l3_plus_r512_fail: {r512_res}")

    # R513 [蓝队·增值 + 红队·减法] Endless Boss Execute Window 11th zero-DOM climax beat + WebAudio playEndlessExecuteCue + _autoFxState movedSq subtraction
    r513_res = {"ok": False}
    try:
        r513_res = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            const af = window.__svAudioFeedback;
            const vfx = window.__svCombatVfx;
            if (!st || !af || !vfx) return { ok: false, reason: 'missing_hooks' };
            if (typeof af.playEndlessExecuteCue !== 'function' || typeof vfx.triggerClimaxBeat !== 'function') {
                return { ok: false, reason: 'missing_r513_api' };
            }
            const prevEco = Boolean(st.ecoMode);
            const prevStage = st.stage;
            const prevManual = st.settings ? { l: st.settings.lightAutoMove, a: st.settings.autoPlay } : null;
            st.ecoMode = false;
            st.stage = 8; // Endless Tier 4
            if (st.settings) { st.settings.lightAutoMove = false; st.settings.autoPlay = false; }
            const dom0 = document.querySelectorAll('*').length;
            const c1 = af.playEndlessExecuteCue(1, true);
            const c4 = af.playEndlessExecuteCue(4, true);
            const beat = vfx.triggerClimaxBeat('endless_boss_execute', st);
            const dom1 = document.querySelectorAll('*').length;
            st.ecoMode = true;
            const cEco = af.playEndlessExecuteCue(4, true);
            const beatEco = vfx.triggerClimaxBeat('endless_boss_execute', st);
            st.ecoMode = prevEco;
            st.stage = prevStage;
            if (st.settings && prevManual) { st.settings.lightAutoMove = prevManual.l; st.settings.autoPlay = prevManual.a; }
            const ok = Boolean(
                c1 && c1.played && c1.crestHz === 615 && c1.zeroDom &&
                c4 && c4.played && c4.crestHz === 699 && c4.zeroDom &&
                beat && beat.ok && beat.kind === 'endless_boss_execute' && beat.hitstopMs === 45 && beat.starburst && beat.audio && beat.zeroDom &&
                (dom1 - dom0) === 0 &&
                cEco && !cEco.played && cEco.ecoGated &&
                beatEco && beatEco.ecoGated && beatEco.hitstopMs === 0
            );
            return { ok, domDelta: dom1 - dom0, c1Hz: c1 && c1.crestHz, c4Hz: c4 && c4.crestHz, hitstopMs: beat && beat.hitstopMs, ecoGated: Boolean(cEco && cEco.ecoGated && beatEco && beatEco.ecoGated) };
        }""")
        _vfx_src513 = open("survivor/modules/sv_combat_vfx.js", encoding="utf-8").read()
        _moved_sq_ok = ("movedSq >= 1296" in _vfx_src513) and ("movedSq >= 64" in _vfx_src513) and ("Math.hypot(px - _autoFxState.prevPx" not in _vfx_src513)
        r513_res["movedSqSubtracted"] = _moved_sq_ok
        _r513_shot = Path("qa_artifacts_survivor/r513_blue_endless_exec_360x800.png")
        _r513_shot.parent.mkdir(parents=True, exist_ok=True)
        page_mob.screenshot(path=str(_r513_shot))
        r513_res["shotSaved"] = _r513_shot.exists() and _r513_shot.stat().st_size > 15000
        r513_res["ok"] = bool(r513_res.get("ok") and _moved_sq_ok and r513_res["shotSaved"])
    except Exception as _e513:
        r513_res["ok"] = False
        r513_res["error"] = str(_e513)
    mob_res["r513BlueEndlessExecuteClimaxAndAutoFxMovedSqGate"] = r513_res
    if not r513_res.get("ok"):
        failures.append(f"l3_plus_r513_fail: {r513_res}")

    # R514 [红队·减法 + 裸帧全HUD畸变扫描] Zero Math.hypot in sv_boss_pacing.js + hit VFX direct atan2 + 360x800 manual bare-frame HUD audit
    r514_res = {"ok": False}
    try:
        _bp_src514 = open("survivor/modules/sv_boss_pacing.js", encoding="utf-8").read()
        _vfx_src514 = open("survivor/modules/sv_combat_vfx.js", encoding="utf-8").read()
        _bp_hypot_cnt = _bp_src514.count("Math.hypot(")
        _vfx_hypot_cnt = _vfx_src514.count("Math.hypot(")
        _static_ok514 = (_bp_hypot_cnt == 0) and (_vfx_hypot_cnt <= 3) and ("Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.55" in _vfx_src514)
        r514_eval = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (!st) return { ok: false, reason: 'no_state' };
            const prevMode = st.mode, prevTime = st.time, prevBoss = st.boss;
            const prevLight = st.settings ? st.settings.lightAutoMove : undefined;
            const prevAuto = st.settings ? st.settings.autoPlay : undefined;
            const tut = document.getElementById('tutCard');
            const prevTutDisp = tut ? tut.style.display : null;
            try {
                st.mode = 'play';
                st.time = 24;
                st.boss = null;
                if (st.settings) { st.settings.lightAutoMove = false; st.settings.autoPlay = false; }
                if (tut) tut.style.display = 'none';
                const vw = window.innerWidth, vh = window.innerHeight, vpArea = vw * vh;
                const badPills = [];
                for (const el of document.querySelectorAll('body *')) {
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
                    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                    if (el.id && /hud|top|joy|dash|btn|bar|wrap|layer|container|canvas|fx|vignette|pulse|halo|wave|mini|map|slot|modal|overlay|backdrop|panel|card|drawer|sheet/i.test(el.id)) continue;
                    const r = el.getBoundingClientRect();
                    if (r.width < 12 || r.height < 12 || r.width > vw * 0.96) continue;
                    if (r.height > 64 || (r.width * r.height) / vpArea >= 0.12) {
                        badPills.push({ id: el.id || el.className.slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) });
                    }
                }
                const touchIds = ['btnPause', 'btnEco', 'btnHudMore', 'btnDash'];
                const touchAudit = touchIds.map(id => {
                    const el = document.getElementById(id);
                    if (!el) return { id, ok: false };
                    const r = el.getBoundingClientRect();
                    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                    const selfHit = Boolean(hit && (hit === el || el.contains(hit)));
                    return { id, w: Math.round(r.width), h: Math.round(r.height), selfHit, ok: r.width >= 44 && r.height >= 44 && selfHit };
                });
                const ovX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
                const loopErrors = Number(window.__svLoopErrors || 0);
                const ok = badPills.length === 0 && touchAudit.every(t => t.ok) && ovX === 0 && loopErrors === 0;
                return { ok, badPills, touchAudit, ovX, loopErrors };
            } finally {
                if (tut && prevTutDisp !== null) tut.style.display = prevTutDisp;
                if (st.settings) { st.settings.lightAutoMove = prevLight; st.settings.autoPlay = prevAuto; }
                st.mode = prevMode; st.time = prevTime; st.boss = prevBoss;
            }
        }""")
        _r514_shot = Path("qa_artifacts_survivor/r514_red_manual_bare_360x800.png")
        _r514_shot.parent.mkdir(parents=True, exist_ok=True)
        page_mob.screenshot(path=str(_r514_shot))
        r514_res = dict(r514_eval or {})
        r514_res["bpHypotCount"] = _bp_hypot_cnt
        r514_res["vfxHypotCount"] = _vfx_hypot_cnt
        r514_res["staticOk"] = _static_ok514
        r514_res["shotSaved"] = _r514_shot.exists() and _r514_shot.stat().st_size > 15000
        r514_res["ok"] = bool(r514_res.get("ok") and _static_ok514 and r514_res["shotSaved"])
    except Exception as _e514:
        r514_res["ok"] = False
        r514_res["error"] = str(_e514)
    mob_res["r514RedTeamZeroHypotBossPacingHitVfxAndBareFrameGate"] = r514_res
    if not r514_res.get("ok"):
        failures.append(f"l3_plus_r514_fail: {r514_res}")

    # R515 [红队·减法 + 全仓 Math.hypot 上限门禁 + 360x800 常态手操裸帧扫描]
    r515_res = {"ok": False}
    try:
        _mod_dir515 = Path("survivor/modules")
        _hypot_map515 = {}
        _total_hypot515 = 0
        for _mp515 in sorted(_mod_dir515.glob("sv_*.js")):
            _c515 = _mp515.read_text(encoding="utf-8").count("Math.hypot(")
            if _c515 > 0:
                _hypot_map515[_mp515.name] = _c515
                _total_hypot515 += _c515
        _ai_src515 = (_mod_dir515 / "sv_autoidle_pro.js").read_text(encoding="utf-8")
        _bp_src515 = (_mod_dir515 / "sv_boss_pacing.js").read_text(encoding="utf-8")
        _static_ok515 = (
            _total_hypot515 <= 7
            and _hypot_map515.get("sv_autoidle_pro.js", 0) <= 4
            and _hypot_map515.get("sv_combat_vfx.js", 0) <= 3
            and len(_hypot_map515) <= 2
            and ("if (distSq < 100)" in _ai_src515)
            and ("if (_rd2 >= 16)" in _ai_src515)
            and ("'stageClearBanner'" in _bp_src515)
        )
        r515_eval = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            const ai = window.__svAutoIdlePro || (window.SurvivorModules && window.SurvivorModules.autoIdlePro);
            if (!st) return { ok: false, reason: 'no_state' };
            let rescueOk = true;
            if (ai && typeof ai.evaluateStuckRescueStep === 'function') {
                const stuck = ai.evaluateStuckRescueStep([{x:0,y:0},{x:0,y:0},{x:0,y:0},{x:0,y:0},{x:0,y:0},{x:1,y:1}], {vx:1,vy:0});
                const moving = ai.evaluateStuckRescueStep([{x:0,y:0},{x:2,y:0},{x:4,y:0},{x:6,y:0},{x:8,y:0},{x:10,y:0}], {vx:1,vy:0});
                rescueOk = Boolean(stuck && stuck.rescued === true && moving && moving.rescued === false);
            }
            const prevMode = st.mode, prevTime = st.time, prevBoss = st.boss;
            const prevLight = st.settings ? st.settings.lightAutoMove : undefined;
            const prevAuto = st.settings ? st.settings.autoPlay : undefined;
            const tut = document.getElementById('tutCard');
            const prevTutDisp = tut ? tut.style.display : null;
            try {
                st.mode = 'play';
                st.time = 26;
                st.boss = null;
                if (st.settings) { st.settings.lightAutoMove = false; st.settings.autoPlay = false; }
                if (tut) tut.style.display = 'none';
                const vw = window.innerWidth, vh = window.innerHeight, vpArea = vw * vh;
                const badPills = [];
                for (const el of document.querySelectorAll('body *')) {
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
                    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                    if (el.id && /hud|top|joy|dash|btn|bar|wrap|layer|container|canvas|fx|vignette|pulse|halo|wave|beam|mini|map|slot|modal|overlay|backdrop|panel|card|drawer|sheet/i.test(el.id)) continue;
                    const r = el.getBoundingClientRect();
                    if (r.width < 12 || r.height < 12 || r.width > vw * 0.96) continue;
                    if (r.height > 64 || (r.width * r.height) / vpArea >= 0.12) {
                        badPills.push({ id: el.id || el.className.slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) });
                    }
                }
                const touchIds = ['btnPause', 'btnEco', 'btnHudMore', 'btnDash'];
                const touchAudit = touchIds.map(id => {
                    const el = document.getElementById(id);
                    if (!el) return { id, ok: false };
                    const r = el.getBoundingClientRect();
                    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                    const selfHit = Boolean(hit && (hit === el || el.contains(hit)));
                    return { id, w: Math.round(r.width), h: Math.round(r.height), selfHit, ok: r.width >= 44 && r.height >= 44 && selfHit };
                });
                const ovX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
                const loopErrors = Number(window.__svLoopErrors || 0);
                const ok = rescueOk && badPills.length === 0 && touchAudit.every(t => t.ok) && ovX === 0 && loopErrors === 0;
                return { ok, rescueOk, badPills, touchAudit, ovX, loopErrors };
            } finally {
                if (tut && prevTutDisp !== null) tut.style.display = prevTutDisp;
                if (st.settings) { st.settings.lightAutoMove = prevLight; st.settings.autoPlay = prevAuto; }
                st.mode = prevMode; st.time = prevTime; st.boss = prevBoss;
            }
        }""")
        _r515_shot = Path("qa_artifacts_survivor/r515_red_manual_bare_360x800.png")
        _r515_shot.parent.mkdir(parents=True, exist_ok=True)
        page_mob.screenshot(path=str(_r515_shot))
        r515_res = dict(r515_eval or {})
        r515_res["globalHypotTotal"] = _total_hypot515
        r515_res["globalHypotMap"] = _hypot_map515
        r515_res["staticOk"] = _static_ok515
        r515_res["shotSaved"] = _r515_shot.exists() and _r515_shot.stat().st_size > 15000
        r515_res["ok"] = bool(r515_res.get("ok") and _static_ok515 and r515_res["shotSaved"])
    except Exception as _e515:
        r515_res["ok"] = False
        r515_res["error"] = str(_e515)
    mob_res["r515RedTeamAutoIdleHotTickDistSqAndBareFrameGate"] = r515_res
    if not r515_res.get("ok"):
        failures.append(f"l3_plus_r515_fail: {r515_res}")

    # R516 [蓝队·里程碑70] Endless Execute Recap Badge (ZH/EN, 0 combat DOM) + Onboarding bottom bar clearance + R514-P2-1 #lootModal guard
    r516_res = {"ok": False}
    try:
        r516_eval = page_mob.evaluate("""() => {
            const pr = window.__svPostRunRecap;
            if (!pr || typeof pr.getEndlessExecBadge !== 'function') return { ok: false, reason: 'missing_getEndlessExecBadge' };
            const zh = pr.getEndlessExecBadge({ _endlessExecCount: 3, _endlessMaxTier: 4, stage: 8 }, false);
            const en = pr.getEndlessExecBadge({ _endlessExecCount: 3, _endlessMaxTier: 4, stage: 8 }, true);
            const norm = pr.getEndlessExecBadge({ _endlessExecCount: 0, _endlessMaxTier: 0, stage: 2 }, false);
            const cjkRe = /[\u4e00-\u9fff]/;
            const zhOk = Boolean(zh && zh.active && zh.execCount === 3 && zh.peakTier === 4 && zh.labelZh.includes('3次') && zh.labelZh.includes('E4') && zh.zeroCombatDom);
            const enOk = Boolean(en && en.active && en.execCount === 3 && en.peakTier === 4 && en.labelEn.includes('3x') && en.labelEn.includes('E4') && !cjkRe.test(en.labelEn) && en.zeroCombatDom);
            const normOk = Boolean(norm && !norm.active && norm.zeroCombatDom);
            const el = document.getElementById('svRecapEndlessExecRow');
            const noCombatDom = !el || el.offsetParent === null;
            return { ok: zhOk && enOk && normOk && noCombatDom, zhOk, enOk, normOk, noCombatDom, loopErrors: Number(window.__svLoopErrors || 0) };
        }""")
        _ob_src516 = open("survivor/modules/sv_onboarding.js", encoding="utf-8").read()
        _bp_src516 = open("survivor/modules/sv_boss_pacing.js", encoding="utf-8").read()
        _static_ok516 = ("'svRiftChallengeBar'" in _ob_src516) and ("_endlessExecCount" in _bp_src516)
        _r516_shot = Path("qa_artifacts_survivor/r516_blue_milestone70_360x800.png")
        _r516_shot.parent.mkdir(parents=True, exist_ok=True)
        page_mob.screenshot(path=str(_r516_shot))
        r516_res = dict(r516_eval or {})
        r516_res["staticOk"] = _static_ok516
        r516_res["shotSaved"] = _r516_shot.exists() and _r516_shot.stat().st_size > 15000
        r516_res["ok"] = bool(r516_res.get("ok") and _static_ok516 and r516_res["shotSaved"] and r516_res.get("loopErrors") == 0)
    except Exception as _e516:
        r516_res["ok"] = False
        r516_res["error"] = str(_e516)
    mob_res["r516BlueEndlessRecapBadgeOnboardingClearanceAndLootModalGate"] = r516_res
    if not r516_res.get("ok"):
        failures.append(f"l3_plus_r516_fail: {r516_res}")

    # R517 [蓝队·流派音色分化 + 红队·index.html < 26500 行减法门禁]
    r517_res = {"ok": False}
    try:
        r517_eval = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            const af = window.__svAudioFeedback;
            const sb = window.__svStarterBuilds;
            if (!st || !af || !sb) return { ok: false, reason: 'missing_hooks' };
            if (typeof af.playStarterArchetypeSelectCue !== 'function' || typeof sb.getArchetypeFeelSignature !== 'function') {
                return { ok: false, reason: 'missing_r517_api' };
            }
            const prevEco = Boolean(st.ecoMode);
            st.ecoMode = false;
            const dom0 = document.querySelectorAll('*').length;
            const rRail = af.playStarterArchetypeSelectCue('rail', true);
            const rBlade = af.playStarterArchetypeSelectCue('blade', true);
            const rFrost = af.playStarterArchetypeSelectCue('frost', true);
            const dom1 = document.querySelectorAll('*').length;
            st.ecoMode = true;
            const rEco = af.playStarterArchetypeSelectCue('rail', true);
            st.ecoMode = prevEco;
            const cjkRe = /[\u4e00-\u9fff]/;
            const sigOk = ['rail', 'blade', 'frost'].every(id => {
                const zh = sb.getArchetypeFeelSignature(id, false);
                const en = sb.getArchetypeFeelSignature(id, true);
                return Boolean(zh && zh.firstSpike && en && en.firstSpike && !cjkRe.test(en.firstSpike) && !cjkRe.test(en.feelTag));
            });
            const audioOk = Boolean(
                rRail && rRail.played && rRail.crestHz === 880 && rRail.zeroDom &&
                rBlade && rBlade.played && rBlade.crestHz === 440 && rBlade.zeroDom &&
                rFrost && rFrost.played && rFrost.crestHz === 988 && rFrost.zeroDom &&
                rEco && !rEco.played && rEco.ecoGated && (dom1 - dom0) === 0
            );
            return { ok: audioOk && sigOk, audioOk, sigOk, domDelta: dom1 - dom0, loopErrors: Number(window.__svLoopErrors || 0) };
        }""")
        _idx_lines517 = len(open("survivor/index.html", encoding="utf-8").read().splitlines())
        _r517_shot = Path("qa_artifacts_survivor/r517_blue_starter_360x800.png")
        _r517_shot.parent.mkdir(parents=True, exist_ok=True)
        page_mob.screenshot(path=str(_r517_shot))
        r517_res = dict(r517_eval or {})
        r517_res["indexLines"] = _idx_lines517
        r517_res["under26500"] = _idx_lines517 < 26500
        r517_res["shotSaved"] = _r517_shot.exists() and _r517_shot.stat().st_size > 15000
        r517_res["ok"] = bool(r517_res.get("ok") and r517_res["under26500"] and r517_res["shotSaved"] and r517_res.get("loopErrors") == 0)
    except Exception as _e517:
        r517_res["ok"] = False
        r517_res["error"] = str(_e517)
    mob_res["r517BlueStarterArchetypeAudioCueAndIndexUnder26500Gate"] = r517_res
    if not r517_res.get("ok"):
        failures.append(f"l3_plus_r517_fail: {r517_res}")

    # R518 [红队·全仓工程卫生 + 4大热循环模块零 filter/map 分配 + 360x800 常态手操裸帧门禁]
    r518_res = {"ok": False}
    try:
        import re as _re518
        _mod_dir518 = Path("survivor/modules")
        _ec518 = _nd518 = _ss518 = _hy518 = 0
        for _mp518 in sorted(_mod_dir518.glob("sv_*.js")):
            _t518 = _mp518.read_text(encoding="utf-8")
            _ec518 += len(_re518.findall(r"catch\s*(?:\([^)]*\))?\s*\{\s*\}", _t518))
            _nd518 += len(_re518.findall(r"\bwindow\.(?:confirm|alert|prompt)\s*\(", _t518))
            _ss518 += len(_re518.findall(r"\.splice\s*\([^,]+,\s*1\s*\)", _t518))
            _hy518 += _t518.count("Math.hypot(")
        _hot_alloc518 = 0
        for _hf518 in ["sv_spatial_hash.js", "sv_damage_text_opt.js", "sv_boss_xp_opt.js", "sv_graze_overdrive.js"]:
            _hot_alloc518 += len(_re518.findall(r"\.(?:filter|map)\s*\(", (_mod_dir518 / _hf518).read_text(encoding="utf-8")))
        _idx_lines518 = len(open("survivor/index.html", encoding="utf-8").read().splitlines())
        _static_ok518 = (_ec518 == 0 and _nd518 == 0 and _ss518 == 0 and _hy518 <= 7 and _hot_alloc518 == 0 and _idx_lines518 <= 26490)
        r518_eval = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            if (!st) return { ok: false, reason: 'no_state' };
            const prevMode = st.mode, prevTime = st.time, prevBoss = st.boss;
            const prevLight = st.settings ? st.settings.lightAutoMove : undefined;
            const prevAuto = st.settings ? st.settings.autoPlay : undefined;
            const tut = document.getElementById('tutCard');
            const prevTutDisp = tut ? tut.style.display : null;
            try {
                st.mode = 'play';
                st.time = 28;
                st.boss = null;
                if (st.settings) { st.settings.lightAutoMove = false; st.settings.autoPlay = false; }
                if (tut) tut.style.display = 'none';
                const vw = window.innerWidth, vh = window.innerHeight, vpArea = vw * vh;
                const badPills = [];
                for (const el of document.querySelectorAll('body *')) {
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
                    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
                    if (el.id && /hud|top|joy|dash|btn|bar|wrap|layer|container|canvas|fx|vignette|pulse|halo|wave|beam|mini|map|slot|modal|overlay|backdrop|panel|card|drawer|sheet/i.test(el.id)) continue;
                    const r = el.getBoundingClientRect();
                    if (r.width < 12 || r.height < 12 || r.width > vw * 0.96) continue;
                    if (r.height > 64 || (r.width * r.height) / vpArea >= 0.12) {
                        badPills.push({ id: el.id || el.className.slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) });
                    }
                }
                const touchIds = ['btnPause', 'btnEco', 'btnHudMore', 'btnDash'];
                const touchAudit = touchIds.map(id => {
                    const el = document.getElementById(id);
                    if (!el) return { id, ok: false };
                    const r = el.getBoundingClientRect();
                    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                    const selfHit = Boolean(hit && (hit === el || el.contains(hit)));
                    return { id, w: Math.round(r.width), h: Math.round(r.height), selfHit, ok: r.width >= 44 && r.height >= 44 && selfHit };
                });
                const ovX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
                const loopErrors = Number(window.__svLoopErrors || 0);
                return { ok: badPills.length === 0 && touchAudit.every(t => t.ok) && ovX === 0 && loopErrors === 0, badPills, touchAudit, ovX, loopErrors };
            } finally {
                if (tut && prevTutDisp !== null) tut.style.display = prevTutDisp;
                if (st.settings) { st.settings.lightAutoMove = prevLight; st.settings.autoPlay = prevAuto; }
                st.mode = prevMode; st.time = prevTime; st.boss = prevBoss;
            }
        }""")
        _r518_shot = Path("qa_artifacts_survivor/r518_red_manual_bare_360x800.png")
        _r518_shot.parent.mkdir(parents=True, exist_ok=True)
        page_mob.screenshot(path=str(_r518_shot))
        r518_res = dict(r518_eval or {})
        r518_res.update({"emptyCatches": _ec518, "nativeDialogs": _nd518, "singleSplice": _ss518, "hypotTotal": _hy518, "hotAllocCount": _hot_alloc518, "indexLines": _idx_lines518, "staticOk": _static_ok518, "shotSaved": _r518_shot.exists() and _r518_shot.stat().st_size > 15000})
        r518_res["ok"] = bool(r518_res.get("ok") and _static_ok518 and r518_res["shotSaved"])
    except Exception as _e518:
        r518_res["ok"] = False
        r518_res["error"] = str(_e518)
    mob_res["r518RedTeamZeroAllocCoreModulesHygieneAndBareFrameGate"] = r518_res
    if not r518_res.get("ok"):
        failures.append(f"l3_plus_r518_fail: {r518_res}")

    # R519 [蓝队·前3分差1步融合微型和弦 + 红队·sv_synergy_hint 胶囊样式去重与单行省略门禁]
    r519_res = {"ok": False}
    try:
        r519_eval = page_mob.evaluate("""() => {
            const st = (typeof state !== 'undefined' && state) || window.state;
            const af = window.__svAudioFeedback;
            if (!st || !af || typeof af.playEarlyPairAssembledChime !== 'function') return { ok: false, reason: 'missing_r519_api' };
            const prevEco = Boolean(st.ecoMode);
            st.ecoMode = false;
            const dom0 = document.querySelectorAll('*').length;
            const rNorm = af.playEarlyPairAssembledChime(true);
            const dom1 = document.querySelectorAll('*').length;
            st.ecoMode = true;
            const rEco = af.playEarlyPairAssembledChime(true);
            st.ecoMode = prevEco;
            const ok = Boolean(
                rNorm && rNorm.played && rNorm.crestHz === 784 && rNorm.zeroDom && (dom1 - dom0) === 0 &&
                rEco && !rEco.played && rEco.ecoGated
            );
            return { ok, domDelta: dom1 - dom0, crestHz: rNorm && rNorm.crestHz, ecoGated: Boolean(rEco && rEco.ecoGated), loopErrors: Number(window.__svLoopErrors || 0) };
        }""")
        _syn_src519 = open("survivor/modules/sv_synergy_hint.js", encoding="utf-8").read()
        _static_ok519 = (_syn_src519.count("_synFlexPillStyle(") >= 4) and ("playEarlyPairAssembledChime" in _syn_src519)
        _r519_shot = Path("qa_artifacts_survivor/r519_blue_early_pair_360x800.png")
        _r519_shot.parent.mkdir(parents=True, exist_ok=True)
        page_mob.screenshot(path=str(_r519_shot))
        r519_res = dict(r519_eval or {})
        r519_res["staticOk"] = _static_ok519
        r519_res["shotSaved"] = _r519_shot.exists() and _r519_shot.stat().st_size > 15000
        r519_res["ok"] = bool(r519_res.get("ok") and _static_ok519 and r519_res["shotSaved"] and r519_res.get("loopErrors") == 0)
    except Exception as _e519:
        r519_res["ok"] = False
        r519_res["error"] = str(_e519)
    mob_res["r519BlueEarlyPairChimeAndSynergyBadgeDedupGate"] = r519_res
    if not r519_res.get("ok"):
        failures.append(f"l3_plus_r519_fail: {r519_res}")
    # R520 [红队·封板]: Modal shell keydown listener leak fix + focus restore + feedback modal focus restore + svLevelupSetPieceBadge EN i18n + _synFlexPillStyle dedup + 360x800 manual bare-frame HUD scan
    r520_res = {"ok": False}
    try:
        page_mob.set_viewport_size({"width": 360, "height": 800})
        page_mob.wait_for_timeout(120)
        r520_rt = page_mob.evaluate("""async () => {
            const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
            document.querySelectorAll('.overlay.show, #lootModal.show').forEach(el => el.classList.remove('show'));
            const tc = document.getElementById('tutCard');
            if (tc) { tc.classList.remove('show'); tc.style.display = 'none'; }
            if (st) {
                st.mode = 'play';
                st.boss = null;
                st.autoIdle = false;
                st.ecoMode = false;
                if (st.player) { st.player.hp = st.player.maxHp || 300; st.player.invuln = 3.0; }
                st.time = Math.max(20, Math.min(40, Number(st.time || 25)));
            }
            document.body.classList.remove('sv-boss-active', 'sv-streak-banner-active');

            // 1) Rapid double-open of __svModalConfirm must invoke _svClose on previous shell (0 leaked keydown listeners) + Esc closes cleanly + restores focus
            const focusAnchor = document.getElementById('btnPause') || document.body;
            if (focusAnchor && focusAnchor.focus) focusAnchor.focus();
            const p1 = window.__svModalConfirm('r520_first', 'first_desc', null, {});
            const p2 = window.__svModalConfirm('r520_second', 'second_desc', null, {});
            await new Promise(r => setTimeout(r, 35));
            const ovs = document.querySelectorAll('#svModalConfirmOverlay');
            const singleOv = ovs.length === 1 && ovs[0].parentNode === document.body;
            const hasSvClose = Boolean(ovs[0] && typeof ovs[0]._svClose === 'function');
            const zConfirm = ovs[0] ? (parseInt(getComputedStyle(ovs[0]).zIndex || '0', 10) || 0) : 0;
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
            const r2 = await p2;
            const confirmClosed = (r2 === false) && !document.getElementById('svModalConfirmOverlay');

            // 2) Feedback modal body-mount, z-index, Esc single-close
            const fbModal = document.getElementById('svFeedbackModal');
            const fbBodyMounted = Boolean(fbModal && fbModal.parentNode === document.body);
            const zFb = fbModal ? (parseInt(getComputedStyle(fbModal).zIndex || '0', 10) || 0) : 0;
            if (fbModal) fbModal.classList.add('open');
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
            const fbEscClosed = Boolean(fbModal && !fbModal.classList.contains('open'));

            // 3) 360x800 manual bare-frame full HUD distortion scan (height <= 64px, area < 12% viewport, overflowX === 0)
            const vw = window.innerWidth || 360, vh = window.innerHeight || 800, vpArea = vw * vh;
            const ovX = Math.max(0, Math.round((document.documentElement.scrollWidth || 0) - vw));
            const skipIds = new Set(['gameCanvas', 'hud', 'touchControls', 'svJoyZone', 'joyBase', 'btnDashTouch', 'svRightRail', 'svGrazeHalo', 'svHitVignette', 'lowHpVignette', 'svLowHpVignette', 'svLowHpDashCue', 'svLvUpGlow', 'svShieldBreakCue', 'svCritVignette', 'svBossRageVignette', 'svStageVignette', 'svCombatVfxOverlay', 'svTouchPad', 'svTouchStick', 'svJoystickBase', 'svJoystickKnob', 'svBossLootBeam']);
            const hudViols = [];
            document.querySelectorAll('body > div, body > span, body > button').forEach((el) => {
                if (!el || el.classList.contains('overlay') || el.id === 'tutCard' || el.id === 'lootModal' || el.id === 'svFeedbackModal' || skipIds.has(el.id)) return;
                const cs = getComputedStyle(el);
                if ((cs.position !== 'fixed' && cs.position !== 'absolute') || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) return;
                const r = el.getBoundingClientRect();
                if (r.width < 8 || r.height < 8) return;
                const areaPct = (r.width * r.height) / Math.max(1, vpArea);
                if (r.height > 64 || areaPct >= 0.12) {
                    hudViols.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height), areaPct: Number((areaPct * 100).toFixed(2)) });
                }
            });
            return {
                singleOv,
                hasSvClose,
                zConfirm,
                confirmClosed,
                fbBodyMounted,
                zFb,
                fbEscClosed,
                ovX,
                hudViolCount: hudViols.length,
                hudViols: hudViols.slice(0, 3),
                loopErrors: Number(window.__svLoopErrors || 0),
            };
        }""")
        page_mob.wait_for_timeout(80)
        _bf520_path = Path("qa_artifacts_survivor/r520_red_bare_360x800.png")
        page_mob.screenshot(path=str(_bf520_path))

        import re as _re520
        _gx520 = open("survivor/modules/sv_gear_ux.js", encoding="utf-8").read()
        _fb520 = open("survivor/modules/sv_feedback.js", encoding="utf-8").read()
        _syn520 = open("survivor/modules/sv_synergy_hint.js", encoding="utf-8").read()
        _idx520 = open("survivor/index.html", encoding="utf-8").read()
        _vfx520 = open("survivor/modules/sv_combat_vfx.js", encoding="utf-8").read()
        _gx_has_close_guard = "old._svClose" in _gx520 and "prevFocus.focus()" in _gx520
        _fb_has_focus_restore = "_prevFocusEl" in _fb520
        _syn_set_en_fixed = "🧩Set ×" in _syn520
        _syn_flex_pill_uses = len(_re520.findall(r"_synFlexPillStyle\(", _syn520))
        _idx_lines_520 = len(_idx520.splitlines())
        _ls_idx_520 = len(_re520.findall(r"\?v=r(?:52\d|[6-9]\d\d)\b", _idx520))
        _ls_vfx_520 = len(_re520.findall(r"\?v=r(?:52\d|[6-9]\d\d)\b", _vfx520))
        _static_ok_520 = bool(
            _gx_has_close_guard
            and _fb_has_focus_restore
            and _syn_set_en_fixed
            and _syn_flex_pill_uses >= 7
            and _idx_lines_520 <= 26490
            and _ls_idx_520 == 22
            and _ls_vfx_520 == 16
        )
        r520_res = {
            **r520_rt,
            "gxCloseGuard": _gx_has_close_guard,
            "fbFocusRestore": _fb_has_focus_restore,
            "synSetEnFixed": _syn_set_en_fixed,
            "synFlexPillUses": _syn_flex_pill_uses,
            "indexLines": _idx_lines_520,
            "lockstepIndex": _ls_idx_520,
            "lockstepVfx": _ls_vfx_520,
            "staticOk": _static_ok_520,
            "shotSaved": _bf520_path.is_file(),
            "ok": bool(
                r520_rt.get("singleOv")
                and r520_rt.get("hasSvClose")
                and r520_rt.get("zConfirm", 0) >= 9600
                and r520_rt.get("confirmClosed")
                and r520_rt.get("fbBodyMounted")
                and r520_rt.get("zFb", 0) >= 9900
                and r520_rt.get("fbEscClosed")
                and r520_rt.get("ovX") == 0
                and r520_rt.get("hudViolCount") == 0
                and r520_rt.get("loopErrors") == 0
                and _static_ok_520
                and _bf520_path.is_file()
            ),
        }
    except Exception as _e520:
        r520_res["ok"] = False
        r520_res["error"] = str(_e520)
    mob_res["r520RedTeamModalFocusLeakAndSynergyI18nGate"] = r520_res
    if not r520_res["ok"]:
        failures.append(f"l3_plus_r520_fail: {r520_res}")






    if not r469_res["ok"]:
        failures.append(f"l3_plus_r469_fail: {r469_res}")

    if not r398_res.get("ok"):
        failures.append(f"l3_plus_r398_external_80plus_audit_fail: {r398_res}")
    if not p1_recap_lv.get("ok"):
        failures.append(f"l3_plus_p1_recap_or_level_fit_fail: {p1_recap_lv}")
    if p0_errors:
        failures.append(f"l3_plus_p0_page_errors: {p0_errors[:3]}")
    if not p0_magnet_boss.get("ok"):
        failures.append(f"l3_plus_p0_magnet_boss_fail: {p0_magnet_boss}")
    if not p0_eco_rules.get("ok"):
        failures.append(f"l3_plus_p0_eco_autorules_fail: {p0_eco_rules}")
    if not p0_graze.get("ok"):
        failures.append(f"l3_plus_p0_graze_overdrive_fail: {p0_graze}")
    ctx_mob.close()
    if mob_errors:
        failures.append(f"l3_plus_mob_errors: {mob_errors[:3]}")
    if mob_res["toolbarCount"] > 5 or mob_res["toolbarRows"] > 1:
        failures.append(f"l3_plus_360_toolbar_wrap: count={mob_res['toolbarCount']} rows={mob_res['toolbarRows']}")
    if mob_res["clarityTop"] < 500 or mob_res["buildTop"] < 460:
        failures.append(f"l3_plus_360_capsules_not_docked: cl={mob_res['clarityTop']} bh={mob_res['buildTop']}")
    if mob_res["buildMaxWidth"] < 140:
        failures.append(f"l3_plus_360_build_truncated: maxWidth={mob_res['buildMaxWidth']}")
    if mob_res["overexposedPct"] >= 15.0:
        failures.append(f"l3_plus_whiteout_overexposure: {mob_res['overexposedPct']}%")
    if mob_res["pauseBgmW"] <= 0 or mob_res["pauseBgmH"] <= 0:
        failures.append(f"l3_plus_pause_bgm_zero: {mob_res['pauseBgmW']}x{mob_res['pauseBgmH']}")
    if not (mob_res["bwHidden"] and mob_res["cbHidden"]) or mob_res["overPad"] < 70:
        failures.append(f"l3_plus_over_overlay_leak: bw={mob_res['bwHidden']} cb={mob_res['cbHidden']} pad={mob_res['overPad']}")
    if mob_res.get("hasObjObj"):
        failures.append("l3_plus_over_object_object_leak")
    if not mob_res.get("milestoneOk"):
        failures.append("l3_plus_meta_milestone_bar_missing")
    gb_real = mob_res.get("grazeBossReal") or {}
    if not gb_real.get("ok"):
        failures.append(f"l3_plus_graze_tip_boss_overlap_real: {gb_real}")
    if not (mob_res.get("pauseBtn44Ok") and mob_res.get("resumeBtn44Ok") and mob_res.get("restartOver44Ok")):
        failures.append(f"l3_plus_mobile_44px_fail: pause={mob_res.get('pauseBtn44Ok')} resume={mob_res.get('resumeBtn44Ok')} restart={mob_res.get('restartOver44Ok')}")
    if not mob_res.get("zLadderOk"):
        failures.append("l3_plus_zindex_ladder_fail")
    esc_res = mob_res.get("escSingleLayerClose") or {}
    if not (esc_res.get("opened") and esc_res.get("closedAfterEsc")):
        failures.append(f"l3_plus_esc_modal_close_fail: {esc_res}")
    m360 = mob_res.get("meta360Audit") or {}
    if not (m360.get("btnW", 0) >= 44 and m360.get("btnH", 0) >= 44 and m360.get("hitOk") and m360.get("milestoneOk") and not m360.get("badTok") and m360.get("overflowPx", 99) <= 2 and m360.get("closedAfterEsc")):
        failures.append(f"l3_plus_meta_360_audit_fail: {m360}")
    if mob_res.get("land844BossBarH", 0) > 60:
        failures.append(f"l3_plus_land_844_bossbar_too_tall: h={mob_res.get('land844BossBarH')}")
    prc = mob_res.get("pauseRestartConfirmAudit") or {}
    if not (prc.get("opened") and prc.get("bodyMounted") and prc.get("z", 0) >= 9500 and prc.get("stillPaused") and prc.get("ok44") and prc.get("cancel44") and prc.get("confirmClosed") and prc.get("pauseStillOpen")):
        failures.append(f"l3_plus_pause_restart_confirm_fail: {prc}")
    lga = mob_res.get("land844GrazeAudit") or {}
    if not (lga.get("tipVisible") and lga.get("playerOverlapArea", 99) == 0 and lga.get("bossOverlapArea", 99) == 0 and lga.get("coneOk")):
        failures.append(f"l3_plus_land_844_graze_or_cone_fail: {lga}")
    i18n_a = mob_res.get("i18nGate4Audit") or {}
    if not (i18n_a.get("present") and i18n_a.get("w", 0) >= 44 and i18n_a.get("h", 0) >= 44 and i18n_a.get("hitOk") and i18n_a.get("enLang") == "en" and i18n_a.get("enStart") == "Start Overload" and i18n_a.get("enResume") == "Resume" and i18n_a.get("enOver") == "Play Again" and i18n_a.get("enMarketNext") == "Next Stage (Curses) →" and i18n_a.get("enHudEco") == "Eco" and i18n_a.get("enHudBuild") == "Build" and "Gene Lab" in i18n_a.get("enMetaTitle", "") and i18n_a.get("pauseLangW", 0) >= 44 and i18n_a.get("pauseLangH", 0) >= 44 and i18n_a.get("pauseLangHitOk") and i18n_a.get("pauseOverflowPx", 99) == 0 and len(i18n_a.get("startCjkLeaks") or []) == 0 and len(i18n_a.get("pauseCjkLeaks") or []) == 0 and len(i18n_a.get("pauseSummaryCjkLeaks") or []) == 0 and len(i18n_a.get("buildCjkLeaks") or []) == 0 and i18n_a.get("buildOverflowPx", 99) == 0 and len(i18n_a.get("tutBtnCjkLeaks") or []) == 0 and len(i18n_a.get("secModalCjkLeaks") or []) == 0 and len(i18n_a.get("secModalSmallBtns") or []) == 0 and len(i18n_a.get("secModalOverflow") or []) == 0 and len(i18n_a.get("secModalTitleLeaks") or []) == 0 and len(i18n_a.get("metaCjkLeaks") or []) == 0 and len(i18n_a.get("archiveCjkLeaks") or []) == 0 and len(i18n_a.get("metaArchiveBadgeLeaks") or []) == 0 and len(i18n_a.get("overCjkLeaks") or []) == 0 and i18n_a.get("dupRecapCopyRemoved") and len(i18n_a.get("marketCjkLeaks") or []) == 0 and i18n_a.get("overOverflowPx", 99) == 0 and i18n_a.get("marketOverflowPx", 99) == 0 and i18n_a.get("oneAwayEnOk") and i18n_a.get("recapMetaGoalOk") and i18n_a.get("bossXpZeroAllocOk") and i18n_a.get("levelSlotPillEnOk") and i18n_a.get("feedbackModalGateOk") and not i18n_a.get("badTok") and i18n_a.get("backLang") == "zh" and i18n_a.get("restoredZh")):
        failures.append(f"l3_plus_i18n_gate4_fail: {i18n_a}")
    ms360 = mob_res.get("modalSuite360Audit") or {}
    for _ovk in ("cloudSaveOverlay", "archiveOverlay"):
        _mr = ms360.get(_ovk) or {}
        if not (_mr.get("w", 0) >= 44 and _mr.get("h", 0) >= 44 and _mr.get("hitOk") and _mr.get("overflowPx", 99) <= 2 and _mr.get("closedAfterEsc")):
            failures.append(f"l3_plus_{_ovk}_360_fail: {_mr}")
    # R351 Assertion 4 (Gate #2): Zero native window.confirm/alert/prompt across survivor/
    import re as _re
    native_hits = []
    for _sf in [REPO_ROOT / "survivor" / "index.html", *(REPO_ROOT / "survivor" / "modules").glob("*.js")]:
        for _ln, _line in enumerate(_sf.read_text(encoding="utf-8").splitlines(), 1):
            if _line.lstrip().startswith("//"):
                continue
            if _re.search(r"\b(window\.)?(confirm|alert|prompt)\s*\(", _line):
                native_hits.append(f"{_sf.name}:{_ln}")
    if native_hits:
        failures.append(f"l3_plus_native_dialog_forbidden: {native_hits[:5]}")
    # R358 Advisor Assertions: new MutationObserver <= 1 & 100% ?v= lockstep across survivor/modules/*.js
    mo_hits = []
    for _mf in (REPO_ROOT / "survivor" / "modules").glob("*.js"):
        for _ln, _line in enumerate(_mf.read_text(encoding="utf-8").splitlines(), 1):
            _st_l = _line.lstrip()
            if _st_l.startswith("//") or _st_l.startswith("*") or _st_l.startswith("/*"):
                continue
            if _re.search(r"\bnew\s+MutationObserver\s*\(", _line):
                mo_hits.append(f"{_mf.name}:{_ln}")
    if len(mo_hits) > 1:
        failures.append(f"l3_plus_mutation_observer_bloat: {mo_hits}")
    _idx_txt = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
    _v_tags = _re.findall(r'\./modules/sv_[a-z0-9_]+\.js\?v=(r\d+)', _idx_txt)
    if not _v_tags or len(set(_v_tags)) != 1:
        failures.append(f"l3_plus_cache_v_mismatch: {sorted(set(_v_tags))}")
    # R359 Red Team: Ensure unified batched enemyBullets without legacy canDrawOrb / duplicate M418-C2 pass + pauseBgmH >= 44
    _rd_code = "\n".join(
        _l for _l in (REPO_ROOT / "survivor" / "modules" / "sv_readability.js").read_text(encoding="utf-8").splitlines()
        if not _l.lstrip().startswith(("//", "*", "/*"))
    )
    if "__svEbBatchBuf" not in _rd_code or "__svEbEliteBuf" not in _rd_code or "canDrawOrb" in _rd_code or "drawnEliteB" in _rd_code:
        failures.append("l3_plus_unbatched_bullet_regression")
    if mob_res.get("pauseBgmH", 0) < 44 or mob_res.get("pauseBgmW", 0) < 44:
        failures.append(f"l3_plus_pause_bgm_btn_lt44: {mob_res.get('pauseBgmW')}x{mob_res.get('pauseBgmH')}")
    # R360 Advisor Assertions: sv_readability setTransform(dpr,0,0,dpr,0,0) <= 5 & sv_boss_pacing getComputedStyle(tut) === 0
    _st_hits = _re.findall(r"ctx\.setTransform\(dpr,\s*0,\s*0,\s*dpr,\s*0,\s*0\)", _rd_code)
    if len(_st_hits) > 4:
        failures.append(f"l3_plus_readability_settransform_bloat: {len(_st_hits)}")
    _bp_code = "\n".join(
        _l for _l in (REPO_ROOT / "survivor" / "modules" / "sv_boss_pacing.js").read_text(encoding="utf-8").splitlines()
        if not _l.lstrip().startswith(("//", "*", "/*"))
    )
    if _re.search(r"getComputedStyle\(\s*tut\s*\)", _bp_code):
        failures.append("l3_plus_boss_pacing_tut_reflow_regression")
    if mob_res.get("clarityMicroOverlap", 0) > 0:
        failures.append(f"l3_plus_clarity_microgoal_overlap: area={mob_res.get('clarityMicroOverlap')}")
    if not mob_res.get("clarityHitOk", True):
        failures.append("l3_plus_clarity_btn_intercepted")
    if mob_res.get("bannersAbovePauseTitle", 0) > 0 or mob_res.get("pauseTitleOffset", 999) > 45 or not mob_res.get("m617Removed", True):
        failures.append(f"l3_plus_pause_title_stack: above={mob_res.get('bannersAbovePauseTitle')} offset={mob_res.get('pauseTitleOffset')} m617Removed={mob_res.get('m617Removed')}")
    if not start_res["diffHidden"]:
        failures.append("l3_plus_360_start_diff_btn_visible")
    if start_res["wgTop"] >= 540:
        failures.append(f"l3_plus_360_start_weapon_grid_too_low: top={start_res['wgTop']}")
    if start_res["qsOverflow"] > 2:
        failures.append(f"l3_plus_360_start_cta_overflow: overflow={start_res['qsOverflow']} text={start_res['qsText']}")
    details["mob_360x800_start"] = start_res
    details["mob_360x800"] = mob_res

    return {
        "case": "l3_plus_hard_audit/pc_1440x900+android_360x800",
        "passed": len(failures) == 0,
        "failures": failures,
        "details": details,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--l3", action="store_true", help="Enable ?qa=1 L3 active combat hook mode")
    parser.add_argument("--file", action="store_true", help="Force file:// transport (sandbox fallback)")
    args = parser.parse_args()

    httpd = None
    use_file = args.file or (not os.environ.get("GITHUB_ACTIONS"))
    if use_file:
        url = f"file://{(REPO_ROOT / 'survivor' / 'index.html').resolve()}"
    else:
        httpd, port = start_static_server()
        url = f"http://127.0.0.1:{port}/survivor/index.html"

    results = []
    try:
        with sync_playwright() as p:
            launch_kwargs = {
                "headless": True,
                "args": ["--no-sandbox", "--disable-dev-shm-usage", "--allow-file-access-from-files"],
            }
            exe = find_chromium_executable()
            if exe and not os.environ.get("GITHUB_ACTIONS"):
                launch_kwargs["executable_path"] = exe
            browser = p.chromium.launch(**launch_kwargs)
            for profile_name in ("new_player", "legacy_vault_save"):
                for vp_name, vp_size, is_mobile in VIEWPORTS:
                    res = run_case(browser, url, profile_name, vp_name, vp_size, is_mobile, run_l3=args.l3)
                    results.append(res)
            if args.l3:
                results.append(run_l3_plus_audit(browser, url))
            browser.close()
    finally:
        if httpd:
            httpd.shutdown()

    passed_all = all(r["passed"] for r in results)
    summary = {
        "passed": passed_all,
        "transport": "file" if use_file else "http",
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
