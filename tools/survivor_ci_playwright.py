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
            const qsBtn = document.getElementById('svQuickStartBtn');
            const qsRect = qsBtn ? qsBtn.getBoundingClientRect() : null;
            const quickStartAboveFold = Boolean(
                qsRect && qsRect.width > 0 && qsRect.height >= 44 && qsRect.bottom <= window.innerHeight + 2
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
            start_sel = "#svQuickStartBtn" if is_mobile else "#btnStartGame"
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
            if not (lvc.get("ok") and lvc.get("feedbackHidden") and lvc.get("eventBannerHidden") and lvc.get("combatVfxReady") and lvc.get("m18m19Ready") and lvc.get("m20m21Ready") and lvc.get("m22m23Ready") and lvc.get("m25m26Ready") and lvc.get("m28m29Ready") and lvc.get("m30m31Ready") and lvc.get("m32m33Ready") and lvc.get("m34m36Ready") and lvc.get("m37m38Ready") and lvc.get("m39Ready") and lvc.get("rt31TouchReady") and lvc.get("m39m41Ready") and lvc.get("m42m43Ready") and lvc.get("m44m45Ready") and lvc.get("m46m47Ready") and lvc.get("m48m50Ready") and lvc.get("m50m52Ready") and lvc.get("m53m55Ready") and lvc.get("m55m57Ready") and lvc.get("m58m59Ready") and lvc.get("m60m61Ready") and lvc.get("m62m63Ready") and lvc.get("m64m65Ready") and lvc.get("m66m67Ready") and lvc.get("m68m70Ready") and lvc.get("m70m72Ready") and lvc.get("m72m74Ready") and lvc.get("m75m76Ready") and lvc.get("m77m79Ready") and lvc.get("m80m81Ready") and lvc.get("m82m84Ready") and lvc.get("m85m87Ready") and lvc.get("m88m89Ready") and lvc.get("m90m91Ready") and lvc.get("m92m93Ready") and lvc.get("rt61Ready") and lvc.get("m94m96Ready") and lvc.get("m97m99Ready") and lvc.get("m100m102Ready") and lvc.get("m103m105Ready") and lvc.get("m106m108Ready") and lvc.get("m181m183Ready") and lvc.get("m184m186Ready") and lvc.get("m187m189Ready") and lvc.get("m190m192Ready") and lvc.get("m193m195Ready") and lvc.get("m196m198Ready") and lvc.get("m199m201Ready") and lvc.get("m202m204Ready") and lvc.get("m205m207Ready") and lvc.get("rt102Ready") and lvc.get("m208m210Ready") and lvc.get("rt104Ready") and lvc.get("m211m213Ready") and lvc.get("m214m216Ready") and lvc.get("m217m219Ready") and lvc.get("rt108Ready") and lvc.get("m220m222Ready") and lvc.get("rt110Ready") and lvc.get("rt112Ready") and lvc.get("tutWeaponBarClear") and lvc.get("m223m225Ready") and lvc.get("m226m228Ready") and lvc.get("rt114Ready") and lvc.get("mobileHotkeyClean") and lvc.get("m229m231Ready") and lvc.get("m232m234Ready") and lvc.get("m235m237Ready") and lvc.get("rt118Ready") and lvc.get("m238m240Ready") and lvc.get("m241m243Ready") and lvc.get("rt121Ready") and lvc.get("m244m246Ready") and lvc.get("rt123Ready") and lvc.get("m247m249Ready") and lvc.get("m250m252Ready") and lvc.get("rt126Ready") and lvc.get("m253m255Ready") and lvc.get("m256m258Ready") and lvc.get("rt129Ready") and lvc.get("m259m261Ready") and lvc.get("rt131Ready") and lvc.get("m262m264Ready") and lvc.get("rt133Ready") and lvc.get("m265m267Ready") and lvc.get("m268m270Ready") and lvc.get("rt136Ready") and lvc.get("m271m273Ready") and lvc.get("rt138Ready") and lvc.get("m274m276Ready") and lvc.get("toastTutClear") and lvc.get("tutLandscapeClear") and lvc.get("synergyNoClip") and lvc.get("dashClear")):
                failures.append(f"levelup_mobile_check_failed={lvc}")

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
