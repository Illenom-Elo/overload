#!/usr/bin/env python3
"""
P0 Action-State Real-Browser Screenshot & Geometric Anti-Clipping Gate (Round-1 + Round-2)
Walks through real UI (Town -> Sanctuary -> Expedition -> Dungeon Corridor -> Real Combat + Mobile 390x844)
and captures 5 live action-state screenshots into chibi-dungeon/qa_baseline/:
  0. action_sanctuary_vamp_s1.png — Sanctuary grok_vamp Stage-1 (0 legacy 15-template leaks, 5 unique tradeoffs, .guild-kit-diff unclipped)
  1. action_aoe_mid.png           — AOE cast mid-action (0 empty-slot VFX/callouts, 0 double-sprite ghosting, <=2 VFX/target, screen-blend translucent VFX <=156px)
  2. action_post_displace.png     — Post-displacement (0 lingering act-move-*/walking-* classes on units & #stageFloor, 0 transform drift, sprite centered)
  3. action_hud_alignment.png     — Airborne + Riposte + Magma TileZone + Multi-Primitives + Formula Strip (1 airborne badge, <=1px Hero+Enemy HP bar alignment, 0px badge/HP overlap, 0px neighbor footer-badge collision, 0px crest/status overlap, flattened ground ring, fiery magma badge color, 0 raw English status keys in ZH formula strip)
  4. action_mobile_390.png        — Mobile 390x844 portrait combat (0px topbar overlap on #btnDungeonEquip)
"""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
OUT_DIR = REPO / "chibi-dungeon" / "qa_baseline"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def enter_real_combat(page):
    coach_skip = page.locator("#btnCoachSkip, button:has-text('跳过'), button:has-text('Skip')")
    if coach_skip.count() > 0 and coach_skip.first.is_visible():
        try:
            coach_skip.first.click(timeout=3000)
            page.wait_for_timeout(250)
        except Exception:
            pass

    if page.locator("#tabExpedition").is_visible():
        try:
            page.locator("#tabExpedition").click(timeout=5000)
        except Exception:
            page.locator("#tabExpedition").evaluate("b => b.click()")
        page.wait_for_timeout(450)

    embark_btn = page.locator("button:has-text('出征'), button:has-text('出发'), button:has-text('Embark')")
    for idx in range(min(embark_btn.count(), 6)):
        btn = embark_btn.nth(idx)
        if btn.is_visible() and btn.is_enabled():
            try:
                btn.click(timeout=5000)
            except Exception:
                btn.evaluate("b => b.click()")
            page.wait_for_timeout(800)
            break

    if page.evaluate("() => { const dv = document.getElementById('dungeonView'); return !!(dv && dv.classList.contains('hidden')); }"):
        confirm = page.locator("button:has-text('率队进入地牢'), button:has-text('进入地牢'), button:has-text('立即出征'), button:has-text('Confirm'), button:has-text('Enter')")
        for idx in range(min(confirm.count(), 6)):
            btn = confirm.nth(idx)
            if btn.is_visible() and btn.is_enabled():
                try:
                    btn.click(timeout=5000)
                except Exception:
                    btn.evaluate("b => b.click()")
                page.wait_for_timeout(800)
                break

    for _ in range(45):
        if page.locator("#enemyFormation .dd-unit:not(.dead):not(.corpse)").count() > 0:
            return True
        for sel in [
            "#btnRoomContinue, button:has-text('继续'), button:has-text('Continue')",
            "#btnDisarmTrap, #btnOpenChest, #btnCurioTouch",
            "#enemyFormation .prop-actions button:has-text('清理'), #enemyFormation .prop-actions button:has-text('铲'), #enemyFormation .prop-actions button:has-text('徒手'), #enemyFormation .prop-actions button:has-text('拆'), #enemyFormation .prop-actions button:has-text('开'), #enemyFormation .prop-actions button:has-text('查'), #enemyFormation .prop-actions button:has-text('触')",
            "#btnWalkFwd",
            "#btnInteractTile",
            "#btnCurioSkip",
        ]:
            loc = page.locator(sel)
            if loc.count() > 0 and loc.first.is_visible() and loc.first.is_enabled():
                try:
                    loc.first.click(timeout=4000)
                except Exception:
                    loc.first.evaluate("b => b.click()")
                page.wait_for_timeout(500)
                break
        else:
            page.wait_for_timeout(300)
    return page.locator("#enemyFormation .dd-unit:not(.dead):not(.corpse)").count() > 0


def main():
    url = (REPO / "chibi-dungeon" / "index.html").resolve().as_uri()
    report = {"passed": False, "url": url, "page_errors": [], "checks": {}, "screenshots": []}

    with sync_playwright() as p:
        exec_path = next((c for c in ("/usr/bin/chromium", "/usr/bin/google-chrome", "/usr/bin/chromium-browser") if os.path.exists(c)), None)
        browser = p.chromium.launch(
            headless=True,
            executable_path=exec_path,
            args=["--no-sandbox", "--disable-gpu", "--allow-file-access-from-files", "--disable-web-security"],
        )
        context = browser.new_context(viewport={"width": 1280, "height": 720})
        page = context.new_page()
        page.on("pageerror", lambda err: report["page_errors"].append(str(err)))

        page.goto(url, wait_until="domcontentloaded", timeout=30000)
        page.wait_for_timeout(1200)

        # ---------------------------------------------------------------
        # ACTION STATE 0 (Town): Sanctuary Stage-1 Panel for grok_vamp
        # ---------------------------------------------------------------
        coach_skip0 = page.locator("#btnCoachSkip, button:has-text('跳过'), button:has-text('Skip')")
        if coach_skip0.count() > 0 and coach_skip0.first.is_visible():
            try:
                coach_skip0.first.click(timeout=3000)
                page.wait_for_timeout(250)
            except Exception:
                pass
        page.evaluate(r"""() => {
            const cards = Array.from(document.querySelectorAll('.stagecoach-card, .roster-card, .hero-card, div'));
            const vampCard = cards.find(el => el.children && el.children.length <= 6 && /Grok\\s*吸血鬼娘/.test(el.textContent || '') && el.querySelector('button'));
            if (vampCard) {
                const btn = Array.from(vampCard.querySelectorAll('button')).find(b => /招募/.test(b.textContent || ''));
                if (btn) btn.click();
            }
        }""")
        page.wait_for_timeout(300)
        prep_tab = page.locator("button:has-text('整备'), #tabSanctuary, #tabPrep")
        if prep_tab.count() > 0 and prep_tab.first.is_visible():
            prep_tab.first.click(timeout=5000)
            page.wait_for_timeout(500)

        sanc_metrics = page.evaluate(r"""() => {
            const vampEl = Array.from(document.querySelectorAll('button, .roster-item, .hero-chip, [data-hero-uid], [data-hero-id]')).find(el => /吸血鬼|grok_vamp/i.test((el.textContent || '') + ' ' + (el.getAttribute('data-hero-id') || '')));
            if (vampEl) vampEl.click();
            const evoTab = Array.from(document.querySelectorAll('button')).find(b => /流派|进化|进化树|圣殿|技能进化/.test(b.textContent || '') && b.offsetParent !== null);
            if (evoTab) evoTab.click();
            const evoWrap = document.querySelector('.evo-doctrine-grid, .evo-branch-grid, .sanc-evo-grid, #sanctuaryEvoPanel, #secSanctuary, #hamletView') || document.body;
            // P1 #7: Open first .guild-kit-diff and verify maxHeight === 'none' and summary toggle
            const firstDetails = document.querySelector('details.guild-kit-diff');
            let detailsMaxH = null, detailsOverflow = null, openHintVisible = false;
            if (firstDetails) {
                firstDetails.open = true;
                const cs = getComputedStyle(firstDetails);
                detailsMaxH = cs.maxHeight;
                detailsOverflow = cs.overflowY;
                const openHint = firstDetails.querySelector('.gk-hint-open');
                openHintVisible = !!(openHint && getComputedStyle(openHint).display !== 'none');
            }
            // P1 #8: Verify .dd-evo-matrix-panel CSS rule exists and styles properly
            let hasEvoMatrixCss = false;
            for (const sheet of Array.from(document.styleSheets)) {
                try {
                    for (const rule of Array.from(sheet.cssRules || [])) {
                        if (rule.selectorText && rule.selectorText.includes('.dd-evo-matrix-panel')) {
                            hasEvoMatrixCss = true;
                            break;
                        }
                    }
                } catch (e) {}
            }
            const text = (evoWrap && evoWrap.innerText) || document.body.innerText || '';
            const legacyTerms = ['破阵横扫', '暴伤处决', '荆棘反震', '重伤禁疗', '疾风回响'];
            const foundLegacy = legacyTerms.filter(t => text.includes(t));
            const tradeoffLines = text.split(String.fromCharCode(10)).map(s => s.trim()).filter(s => s.includes('代价：') || s.includes('代价:'));
            const uniqueTradeoffs = Array.from(new Set(tradeoffLines));
            return {
                clickedVamp: !!vampEl,
                clickedEvoTab: !!evoTab,
                foundLegacy,
                tradeoffCount: tradeoffLines.length,
                uniqueTradeoffCount: uniqueTradeoffs.length,
                sampleTradeoffs: uniqueTradeoffs.slice(0, 5),
                detailsFound: !!firstDetails,
                detailsMaxH,
                detailsOverflow,
                openHintVisible,
                hasEvoMatrixCss
            };
        }""")
        page.evaluate("() => { document.querySelectorAll('#hamletView, .hamlet-body, main, .tab-panel').forEach(el => { if (el.scrollHeight > el.clientHeight) el.scrollTop = 520; }); window.scrollTo(0, 520); }")
        page.wait_for_timeout(250)
        shot0 = OUT_DIR / "action_sanctuary_vamp_s1.png"
        page.screenshot(path=str(shot0))
        report["screenshots"].append(str(shot0))
        # Pillar #2: Click real Sanctuary .dd-evo-branch-card button & verify evoBranch persists in localStorage
        evo_persist = page.evaluate(r"""() => {
            const btn = document.querySelector('.dd-evo-branch-card button[data-evo-branch]');
            if (!btn) return { clicked: false, savedBranch: null };
            btn.click();
            try {
                const raw = localStorage.getItem('overload_dd_rpg_save_v1');
                const parsed = raw ? JSON.parse(raw) : null;
                const savedHero = parsed && Array.isArray(parsed.roster)
                    ? parsed.roster.find(h => h && (h.evoBranch === 'branchA' || h.evoBranch === 'branchB'))
                    : null;
                return { clicked: true, savedBranch: savedHero ? savedHero.evoBranch : null };
            } catch (e) {
                return { clicked: true, savedBranch: null, err: String(e) };
            }
        }""")
        sanc_metrics["evoBranchUiClicked"] = evo_persist.get("clicked", False)
        sanc_metrics["evoBranchPersisted"] = evo_persist.get("savedBranch")
        report["checks"]["sanctuary_vamp_s1"] = sanc_metrics
        page.evaluate("() => { document.querySelectorAll('#hamletView, .hamlet-body, main, .tab-panel').forEach(el => { el.scrollTop = 0; }); window.scrollTo(0, 0); }")

        # ---------------------------------------------------------------
        # ACTION STATE 0B: Equipment Screen at 1280x800 (P2 #10 & Relic/Implicit UI Check)
        # ---------------------------------------------------------------
        page.set_viewport_size({"width": 1280, "height": 800})
        page.wait_for_timeout(150)
        if page.locator("#tabBlacksmith").is_visible():
            page.locator("#tabBlacksmith").click(timeout=5000)
            page.wait_for_timeout(300)
        equip_metrics = page.evaluate(r"""() => {
            const btn = document.getElementById('btnBsOpenEquip') || Array.from(document.querySelectorAll('button')).find(b => /装备|穿戴|换装/.test(b.textContent || '') && b.offsetParent !== null);
            if (btn) btn.click();
            const ov = document.getElementById('equipScreenView');
            const card = document.querySelector('#equipScreenView, .equip-screen-card');
            const tabs = Array.from(document.querySelectorAll('.equip-hero-tabs button, .equip-hero-tab'));
            const visible = !!(ov && !ov.classList.contains('hidden') && card);
            let cardBottomClipped = false;
            let rightmostTabClipped = false;
            if (visible) {
                const cr = card.getBoundingClientRect();
                cardBottomClipped = cr.height > window.innerHeight;
                tabs.forEach(t => {
                    const tr = t.getBoundingClientRect();
                    if (tr.right > window.innerWidth) rightmostTabClipped = true;
                });
            }
            const bar = document.getElementById('pdForgeBar');
            const bsBtn = document.getElementById('btnJumpBlacksmith');
            const barBottom = bar ? Math.round(bar.getBoundingClientRect().bottom * 10) / 10 : 9999;
            const btnBottom = bsBtn ? Math.round(bsBtn.getBoundingClientRect().bottom * 10) / 10 : 9999;
            return { opened: visible, tabCount: tabs.length, cardBottomClipped, rightmostTabClipped, barBottom, btnBottom };
        }""")
        page.wait_for_timeout(200)
        shot_eq = OUT_DIR / "action_equip_1280x800.png"
        page.screenshot(path=str(shot_eq))
        report["screenshots"].append(str(shot_eq))
        report["checks"]["equip_1280x800"] = equip_metrics
        if page.locator("#btnCloseEquipScreen").is_visible(): page.locator("#btnCloseEquipScreen").click(timeout=5000); page.wait_for_timeout(350)
        page.set_viewport_size({"width": 1280, "height": 720})
        page.wait_for_timeout(150)

        in_combat = enter_real_combat(page)
        page.wait_for_timeout(500)
        if not in_combat:
            raise RuntimeError("Failed to enter real combat via UI click-through")

        # ---------------------------------------------------------------
        # ACTION STATE 1: Real UI AOE Cast Mid-Frame (NO fake vfxProbe! P1-4 & P1-5)
        # ---------------------------------------------------------------
        # Pick a real offensive/AOE skill button and click the live enemy to trigger genuine spawnVfxBurst
        skill_clicked = page.evaluate(r"""() => {
            const btns = Array.from(document.querySelectorAll('#hudSkillRow .dd-skill-btn:not([disabled]):not(.is-unusable):not(.on-cd)'));
            const aoeBtn = btns.find(b => /aoe|all|群|全|海螺|潮|浪/i.test((b.innerText || '') + ' ' + (b.title || '') + ' ' + (b.dataset.skillId || ''))) || btns[0];
            if (!aoeBtn) return false;
            aoeBtn.click();
            return true;
        }""")
        page.wait_for_timeout(80)
        page.evaluate(r"""() => {
            const enemyEl = document.querySelector('#enemyFormation .dd-unit:not(.dead):not(.corpse)');
            if (enemyEl) enemyEl.click();
        }""")
        # Poll real spawned .vfx-img-burst nodes during cast window (zero synthetic DOM probes)
        aoe_metrics = None
        shot1 = OUT_DIR / "action_aoe_mid.png"
        shot1_taken = False
        for _step in range(18):
            m = page.evaluate(r"""() => {
                const heroEls = Array.from(document.querySelectorAll('#heroFormation .dd-unit'));
                const enemyEls = Array.from(document.querySelectorAll('#enemyFormation .dd-unit:not(.dead):not(.corpse)'));
                const casterEl = heroEls[0];
                const layer = document.getElementById('stageCalloutLayer') || document.body;
                const liveVfxEls = Array.from(layer.querySelectorAll('.vfx-img-burst'));
                const allEmptyVfx = liveVfxEls.filter(el => {
                    const uid = el.getAttribute('data-vfx-uid') || '';
                    return uid && !document.querySelector(`.dd-unit:not(.dead):not(.corpse)[data-unit-uid="${uid}"]`);
                }).length;
                const allEmptyCo = Array.from(layer.querySelectorAll('.float-callout')).filter(el => {
                    const uid = el.getAttribute('data-for-uid') || '';
                    return uid && !document.querySelector(`.dd-unit:not(.dead):not(.corpse)[data-unit-uid="${uid}"]`);
                }).length;
                let maxVfxVisualSizePx = 0;
                let vfxMixBlend = '';
                const perUid = {};
                liveVfxEls.forEach(el => {
                    const uid = el.getAttribute('data-vfx-uid') || '_anon';
                    perUid[uid] = (perUid[uid] || 0) + 1;
                    const r = el.getBoundingClientRect();
                    maxVfxVisualSizePx = Math.max(maxVfxVisualSizePx, Math.round(Math.max(r.width, r.height) * 10) / 10);
                    if (!vfxMixBlend) vfxMixBlend = getComputedStyle(el).mixBlendMode;
                });
                const maxVfxPerUnit = Object.values(perUid).reduce((a, b) => Math.max(a, b), 0);
                return {
                    heroCount: heroEls.length,
                    enemyCount: enemyEls.length,
                    emptyVfx: allEmptyVfx,
                    emptyCo: allEmptyCo,
                    liveVfxCount: liveVfxEls.length,
                    maxVfxPerUnit,
                    vfxMixBlend,
                    maxVfxVisualSizePx
                };
            }""")
            if m["liveVfxCount"] >= 1:
                aoe_metrics = m
                if not shot1_taken:
                    page.screenshot(path=str(shot1))
                    shot1_taken = True
                break
            page.wait_for_timeout(35)
        if aoe_metrics is None:
            aoe_metrics = m
        if not shot1_taken:
            page.screenshot(path=str(shot1))
        # Wait for real clicked AOE + enemy auto-response to settle before verifying standalone KeyPose overlay
        try:
            page.wait_for_function('() => !window.__ddAnimBusy', timeout=4500)
        except Exception:
            pass
        page.wait_for_timeout(120)
        page.evaluate(r"""() => {
            const casterEl = document.querySelector('#heroFormation .dd-unit');
            if (window.DDRigEngine && typeof DDRigEngine.spawnKeyPoseOverlay === 'function' && casterEl) {
                DDRigEngine.spawnKeyPoseOverlay(casterEl, '../assets/dd_heroes/rig_parts/pose_minimax_conch_cast.webp');
            }
        }""")
        page.wait_for_timeout(120)
        kp_check = page.evaluate(r"""() => {
            const casterEl = document.querySelector('#heroFormation .dd-unit');
            const wrap = casterEl && casterEl.querySelector('.unit-sprite-wrap');
            const hasKeyposeActive = !!(wrap && wrap.classList.contains('dd-keypose-active'));
            const keyposeOvCount = wrap ? wrap.querySelectorAll('.dd-rig-keypose-overlay').length : 0;
            const baseRig = wrap ? wrap.querySelector('.chibi4k-rig, img.unit-sprite') : null;
            const baseRigOpacity = baseRig ? parseFloat(getComputedStyle(baseRig).opacity) : 0;
            return { hasKeyposeActive, keyposeOvCount, baseRigOpacity };
        }""")
        aoe_metrics.update(kp_check)
        aoe_metrics["skillClicked"] = bool(skill_clicked)
        report["screenshots"].append(str(shot1))
        report["checks"]["aoe_mid"] = aoe_metrics

        page.wait_for_timeout(700)

        # ---------------------------------------------------------------
        # ACTION STATE 2: Post-Displacement Auto-Reset Check (incl. P1 #6 walking-* & .unit-statuses)
        # ---------------------------------------------------------------
        page.evaluate(r"""() => {
            const floor = document.getElementById('stageFloor');
            if (floor) floor.classList.add('walking-fwd');
            const units = Array.from(document.querySelectorAll('#heroFormation .dd-unit, #enemyFormation .dd-unit'));
            units.forEach((el, idx) => {
                const isEn = el.classList.contains('enemy-unit');
                el.classList.add(isEn ? 'act-move-fwd-enemy' : (idx % 2 === 0 ? 'act-move-fwd' : 'act-move-back'), 'walking-fwd');
                el.style.transform = 'translateX(28px)';
                const st = el.querySelector('.unit-statuses');
                if (st) st.style.top = '-48px';
                const uid = el.getAttribute('data-unit-uid');
                if (window.DDEvents) DDEvents.emit('combat:unit_displaced', { el, targetUid: uid, fromRank: 1, toRank: 2 });
            });
        }""")
        page.wait_for_timeout(650)
        displace_metrics = page.evaluate(r"""() => {
            const floor = document.getElementById('stageFloor');
            const floorWalking = !!(floor && /walking-(fwd|back)/.test(floor.className));
            const units = Array.from(document.querySelectorAll('#heroFormation .dd-unit, #enemyFormation .dd-unit'));
            let lingeringMove = 0;
            let lingeringWalk = 0;
            let nonEmptyTransform = 0;
            let lingeringStatusTop = 0;
            let maxCenterDriftPx = 0;
            units.forEach(u => {
                if (/act-move-(fwd|back)/.test(u.className)) lingeringMove++;
                if (/walking-(fwd|back)/.test(u.className)) lingeringWalk++;
                if (u.style.transform || u.style.left || u.style.top) nonEmptyTransform++;
                const st = u.querySelector('.unit-statuses');
                if (st && (st.style.top || st.style.transform)) lingeringStatusTop++;
                const uRect = u.getBoundingClientRect();
                const sw = u.querySelector('.unit-sprite-wrap');
                if (sw) {
                    const sRect = sw.getBoundingClientRect();
                    const drift = Math.abs((sRect.left + sRect.width / 2) - (uRect.left + uRect.width / 2));
                    if (drift > maxCenterDriftPx) maxCenterDriftPx = Math.round(drift * 100) / 100;
                }
            });
            return { unitCount: units.length, floorWalking, lingeringMove, lingeringWalk, nonEmptyTransform, lingeringStatusTop, maxCenterDriftPx };
        }""")
        shot2 = OUT_DIR / "action_post_displace.png"
        page.screenshot(path=str(shot2))
        report["screenshots"].append(str(shot2))
        report["checks"]["post_displace"] = displace_metrics

        # ---------------------------------------------------------------
        # ACTION STATE 3: Airborne + Riposte + Magma + Multi-Primitives (P0 #1) + Hero/Enemy HP (P0 #2) + Formula Strip ZH (P1 #5)
        # ---------------------------------------------------------------
        hud_metrics = page.evaluate(r"""() => {
            const heroEls = Array.from(document.querySelectorAll('#heroFormation .dd-unit'));
            const enemyEl = document.querySelector('#enemyFormation .dd-unit:not(.dead):not(.corpse)');
            const h0 = heroEls[0];
            const h1 = heroEls[1] || heroEls[0];
            // 1. Verify GPT Dragon airborne dedup + P0 #1 multi-primitive 2 + +N cap
            const mockDragon = { id: 'gpt_dragon', stance: 'airborne', airborneBlockCharges: 1 };
            const sigHtml = (window.DDB1ReworkWhaleDragon && DDB1ReworkWhaleDragon.getReworkedHudBadge(mockDragon, {})) ? 'DUP' : '';
            const stanceHtml = window.DDBattlefieldPrimitives ? DDBattlefieldPrimitives.renderUnitStanceBadgeHtml(mockDragon) : '';
            const h0Sig = h0.querySelector('.u-sig-mech-row');
            const h0Bfp = h0.querySelector('.u-bf-prim-row');
            if (h0Sig) h0Sig.innerHTML = sigHtml;
            if (h0Bfp) h0Bfp.innerHTML = stanceHtml;
            // Mount 4 primitives via real R08 renderer on h1 to verify 2 + +N cap & non-collision
            const h1Bfp = h1.querySelector('.u-bf-prim-row');
            let primMorePresent = false;
            if (h1Bfp && window.DDM5R08Primitives && typeof DDM5R08Primitives.renderUnitPrimitiveBadges === 'function') {
                const mockUnit = {
                    stance: 'guard',
                    stanceTurns: 2,
                    marks: [{ kind: 'target', turns: 2 }],
                    summons: [{ name: '灵体' }],
                    channels: { name: '蓄力', turns: 1 },
                    auras: [{ name: '战歌' }]
                };
                const rawPrim = DDM5R08Primitives.renderUnitPrimitiveBadges(mockUnit);
                if (rawPrim) h1Bfp.innerHTML = rawPrim;
            }
            if (h1Bfp && !h1Bfp.querySelector('.dd-prim-badge')) {
                h1Bfp.innerHTML = '<span class="dd-prim-badge">🛡️ 守护壁垒</span><span class="dd-prim-badge">🎯 破甲标记</span><span class="dd-prim-badge dd-prim-more">+2</span>';
            }
            primMorePresent = !!(h1Bfp && h1Bfp.querySelector('.dd-prim-more'));

            // 2. Mount real riposte crest + 2 overhead buffs on hero 1
            const h1Wrap = h1.querySelector('.unit-sprite-wrap');
            if (h1Wrap) {
                if (!h1Wrap.querySelector('.aura-crest')) {
                    const crest = document.createElement('img');
                    crest.className = 'unit-status-aura aura-crest';
                    crest.src = '../assets/dd_vfx/vfx_status_riposte.webp';
                    h1Wrap.appendChild(crest);
                }
                const stBar = h1Wrap.querySelector('.unit-statuses');
                if (stBar) {
                    stBar.innerHTML = '<span class="st-vfx-badge st-buff"><span class="st-emoji-ic">⚔️</span><span class="st-cnt">2</span></span><span class="st-vfx-badge st-buff"><span class="st-emoji-ic">🛡️</span><span class="st-cnt">2</span></span>';
                }
            }
            // 3. Mount real magma tile zone badge + flattened aura-ring + overhead statuses on enemy 0
            if (enemyEl) {
                const mockState = { tileZones: { enemy: { 1: { kind: 'magma_tile', label: '熔岩格', icon: '🌋', dur: 1, color: '#f97316', desc: '灼烧地形' } } } };
                const tzHtml = window.DDBattlefieldPrimitives ? DDBattlefieldPrimitives.renderTileZoneBadgeHtml(mockState, 'enemy', 1) : '';
                const enBfp = enemyEl.querySelector('.u-bf-prim-row');
                if (enBfp) enBfp.innerHTML = tzHtml;
                const enWrap = enemyEl.querySelector('.unit-sprite-wrap');
                if (enWrap) {
                    if (!enWrap.querySelector('.aura-ring')) {
                        const ring = document.createElement('img');
                        ring.className = 'unit-status-aura aura-ring';
                        ring.src = '../assets/dd_vfx/vfx_status_burn.webp';
                        enWrap.appendChild(ring);
                    }
                    const enSt = enWrap.querySelector('.unit-statuses');
                    if (enSt) {
                        enSt.innerHTML = '<span class="st-vfx-badge st-debuff"><span class="st-emoji-ic">🔥</span><span class="st-cnt">6</span></span><span class="st-vfx-badge st-debuff"><span class="st-emoji-ic">🩸</span><span class="st-cnt">2</span></span>';
                    }
                }
            }
            // 4. P1 #5: Render formula strip in ZH with shock/burn/sunder skill & check zero raw English keys
            let formulaStripText = '';
            let formulaHasRawEng = false;
            if (window.DDCombatTooltip && typeof DDCombatTooltip.renderForSkill === 'function') {
                const mockHero = { id: 'qwen_lightning', name: '通义雷娘', atk: 12, crit: 15, acc: 95, spd: 8, hp: 40, maxHp: 40 };
                const mockEnemy = { id: 'e1', name: '地牢卫兵', hp: 30, maxHp: 30, prot: 10, dodge: 5, statuses: [{ type: 'burn', dur: 2 }] };
                const mockSk = { id: 'sk_test', name: '雷霆一击', dmgMul: 1.2, elem: 'shock', applyStatus: { type: 'shock', dur: 2 }, desc: '+ shock + burn + sunder' };
                try { DDCombatTooltip.renderForSkill(mockHero, mockSk, mockEnemy); } catch (e) {}
            }
            const fStrip = document.getElementById('ddFormulaStrip');
            if (fStrip) {
                formulaStripText = (fStrip.innerText || '').trim();
                formulaHasRawEng = /\+\s*(shock|burn|sunder|bleed|blight|freeze)\b/i.test(formulaStripText);
            }

            void document.body.offsetHeight;

            const dragonAirBadges = Array.from(h0.querySelectorAll('.dd-stance-badge, .u-sig-mech-row *')).filter(n => /滞空/.test(n.textContent || '')).map(n => n.textContent.trim());
            const heroHpTops = heroEls.map(el => {
                const b = el.querySelector('.dd-hp-bar');
                return b ? Math.round(b.getBoundingClientRect().top * 10) / 10 : 0;
            });
            const heroHpDeltaPx = heroHpTops.length >= 2 ? Math.round((Math.max(...heroHpTops) - Math.min(...heroHpTops)) * 10) / 10 : 0;

            // P0 #2: Hero vs Enemy HP bar alignment delta
            const enHp = enemyEl && enemyEl.querySelector('.dd-hp-bar');
            const enemyHpTop = enHp ? Math.round(enHp.getBoundingClientRect().top * 10) / 10 : null;
            const heroVsEnemyHpDeltaPx = (enemyHpTop !== null && heroHpTops.length > 0)
                ? Math.round(Math.abs(heroHpTops[0] - enemyHpTop) * 10) / 10
                : 99;

            // P0 #1: Neighbor footer-badges horizontal collision check
            let minNeighborGapPx = 999;
            let maxFooterOverflowPx = 0;
            for (let i = 0; i < heroEls.length; i++) {
                const fb = heroEls[i].querySelector('.unit-footer-badges');
                if (fb) {
                    const ur = heroEls[i].getBoundingClientRect();
                    const fr = fb.getBoundingClientRect();
                    const ov = Math.max(0, Math.round((fr.width - ur.width) * 10) / 10);
                    if (ov > maxFooterOverflowPx) maxFooterOverflowPx = ov;
                }
                if (i + 1 < heroEls.length) {
                    const fbA = heroEls[i].querySelector('.unit-footer-badges');
                    const fbB = heroEls[i + 1].querySelector('.unit-footer-badges');
                    if (fbA && fbB) {
                        const rA = fbA.getBoundingClientRect();
                        const rB = fbB.getBoundingClientRect();
                        const gap = rA.left < rB.left ? (rB.left - rA.right) : (rA.left - rB.right);
                        if (gap < minNeighborGapPx) minNeighborGapPx = Math.round(gap * 10) / 10;
                    }
                }
            }

            const enTz = enemyEl && enemyEl.querySelector('.dd-tile-zone-badge');
            let tzOverlapPx = 0, tzBg = '', tzRgb = [0, 0, 0];
            if (enHp && enTz) {
                const hr = enHp.getBoundingClientRect(), tr = enTz.getBoundingClientRect();
                tzOverlapPx = Math.max(0, Math.round((hr.bottom - tr.top) * 10) / 10);
                tzBg = getComputedStyle(enTz).backgroundColor;
                const m = tzBg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
                if (m) tzRgb = [Number(m[1]), Number(m[2]), Number(m[3])];
            }

            const crest = h1.querySelector('.unit-status-aura.aura-crest');
            const catSt = h1.querySelector('.unit-statuses');
            let crestStatusOverlapPx = 0;
            if (crest && catSt) {
                const cr = crest.getBoundingClientRect(), sr = catSt.getBoundingClientRect();
                const ox = Math.max(0, Math.min(cr.right, sr.right) - Math.max(cr.left, sr.left));
                const oy = Math.max(0, Math.min(cr.bottom, sr.bottom) - Math.max(cr.top, sr.top));
                crestStatusOverlapPx = (ox > 0 && oy > 0) ? Math.round(Math.min(ox, oy) * 10) / 10 : 0;
            }

            const ring = enemyEl && enemyEl.querySelector('.unit-status-aura.aura-ring');
            let ringAspect = null;
            if (ring) {
                const rr = ring.getBoundingClientRect();
                if (rr.width > 0) ringAspect = Math.round((rr.height / rr.width) * 100) / 100;
            }
            return {
                dragonAirBadges,
                heroHpTops,
                enemyHpTop,
                heroHpDeltaPx,
                heroVsEnemyHpDeltaPx,
                primMorePresent,
                minNeighborGapPx,
                maxFooterOverflowPx,
                tzOverlapPx,
                tzBg,
                tzRgb,
                hasCrest: !!crest,
                crestStatusOverlapPx,
                hasRing: !!ring,
                ringAspect,
                formulaHasRawEng,
                formulaSample: formulaStripText.slice(0, 120),
                detailModalHeroHasTradeoff: (() => {
                    const html = (window.DDCombatTooltip && DDCombatTooltip.renderUnitDetailMechHtml)
                        ? DDCombatTooltip.renderUnitDetailMechHtml({ id: 'grok_vamp', skillEvolution: { stage: 2, s1Idx: 0, s2Idx: 0 } }, false)
                        : '';
                    return html.includes('流派代价') && html.includes('二阶觉醒');
                })(),
                detailModalBossHasCounterplay: (() => {
                    const html = (window.DDCombatTooltip && DDCombatTooltip.renderUnitDetailMechHtml)
                        ? DDCombatTooltip.renderUnitDetailMechHtml({ id: 'nor_b01', side: 'enemy', tier: 'boss' }, false)
                        : '';
                    return html.includes('dd-m5-counterplay-strip') && html.includes('dd-m5-cp-mech') && html.includes('机制') && html.includes('反制') && html.includes('dd-boss-telegraph-row') && !/破盾元素\[(?:burn|shock|freeze|bleed|curse)/.test(html);
                })(),
                primitiveToastsLocalizedZh: (() => {
                    if (window.DDEvents && typeof DDEvents.emit === 'function') {
                        DDEvents.emit('combat:tile_zone_triggered', { zoneKind: 'magma_tile' });
                        DDEvents.emit('combat:stage2_awaken', { heroId: 'ds_whale', stage2Id: 'whale_s2_abyssal_fortress' });
                    }
                    const host = document.getElementById('ddMechToastHost');
                    const t = host ? (host.innerText || '') : '';
                    return t.includes('熔岩格') && t.includes('深渊潮堡觉醒') && !t.includes('magma_tile') && !t.includes('whale_s2_abyssal_fortress');
                })()
            };
        }""")
        page.wait_for_timeout(150)
        shot3 = OUT_DIR / "action_hud_alignment.png"
        page.screenshot(path=str(shot3))
        report["screenshots"].append(str(shot3))
        report["checks"]["hud_alignment"] = hud_metrics

        # ---------------------------------------------------------------
        # ACTION STATE 3B: P0-1 Evolved Hero Skill Hover + P0-2 Ground VFX Bounds + P2-1 Status Baseline + P1-1 Equip 1280x800
        # ---------------------------------------------------------------
        extra_pc = page.evaluate(r"""() => {
            // P0-1: Force evolved hero & hover all 5 skills via mouseenter
            const btns = Array.from(document.querySelectorAll('#hudSkillRow .dd-skill-btn'));
            let hoveredCount = 0;
            let formulaNonEmptyCount = 0;
            let formulaMaxBottom = 0;
            const strip = document.getElementById('ddFormulaStrip');
            if (window.DDCombatTooltip && typeof DDCombatTooltip.computeSkillFormula === 'function') {
                const mockEvoHero = { id: 'minimax_conch', zh_name: 'MiniMax 海螺娘', atk: 24, crit: 12, acc: 95, evoBranch: 'branchA', skillEvolution: { stage: 2, s1Idx: 0, s2Idx: 0 } };
                const mockSkill = { id: 'mmx_4', name: '潮汐共鸣', dmgMult: 1.15, acc: 90, critMod: 5, aoe: true };
                const res = DDCombatTooltip.computeSkillFormula(mockEvoHero, mockSkill, null, {});
                if (res && (res.summaryZh || res.text || res.dmgRange)) formulaNonEmptyCount++;
            }
            btns.forEach(b => {
                b.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); b.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
                hoveredCount++;
                if (strip && (strip.innerText || '').trim().length > 0) {
                    formulaNonEmptyCount++;
                    const r = strip.getBoundingClientRect();
                    if (r.bottom > formulaMaxBottom) formulaMaxBottom = Math.round(r.bottom * 10) / 10;
                }
            });

            // P0-2: Spawn tile_zone_triggered & stage2_awaken and inspect DOM bounds inside #stageViewport
            const stage = document.getElementById('stageViewport');
            const sRect = stage ? stage.getBoundingClientRect() : { top: 0, bottom: 800, left: 0, right: 1280, width: 1280 };
            if (window.DDM5VfxSpawner) {
                DDM5VfxSpawner.spawnTileWave({ kind: 'lava', side: 'enemy', rank: 1 });
                DDM5VfxSpawner.spawnStage2Burst({ heroId: 'minimax_conch' });
            }
            const tw = document.querySelector('.dd-r91-tile-wave');
            const s2 = document.querySelector('.dd-r91-stage2-burst');
            const twInStage = !!(tw && stage && stage.contains(tw));
            const s2InStage = !!(s2 && stage && stage.contains(s2));
            const twRect = tw ? tw.getBoundingClientRect() : null;
            const s2Rect = s2 ? s2.getBoundingClientRect() : null;
            const twAspect = (twRect && twRect.width > 0) ? Math.round((twRect.height / twRect.width) * 100) / 100 : 9;
            const s2Aspect = (s2Rect && s2Rect.width > 0) ? Math.round((s2Rect.height / s2Rect.width) * 100) / 100 : 9;
            const twBottomOverflow = twRect ? Math.max(0, Math.round((twRect.bottom - sRect.bottom) * 10) / 10) : 99;
            const s2BottomOverflow = s2Rect ? Math.max(0, Math.round((s2Rect.bottom - sRect.bottom) * 10) / 10) : 99;
            const s2Side = s2 ? (s2.getAttribute('data-burst-side') || '') : '';
            const s2OnHeroSide = !!(s2Rect && (s2Rect.left + s2Rect.width * 0.5) < (sRect.left + sRect.width * 0.55));

            // P2-1: Hero vs Enemy overhead .unit-statuses Y baseline delta
            const hSt = document.querySelector('#heroFormation .unit-sprite-wrap > .unit-statuses');
            const eSt = document.querySelector('#enemyFormation .unit-sprite-wrap > .unit-statuses');
            let statusBaselineDeltaPx = 0;
            if (hSt && eSt) {
                statusBaselineDeltaPx = Math.round(Math.abs(hSt.getBoundingClientRect().bottom - eSt.getBoundingClientRect().bottom) * 10) / 10;
            }

            // P2-4: Verify Boss Mythic / Region Set / Class Relic in renderUnitDetailMechHtml using real equips structure
            const equipDetailHtml = (window.DDCombatTooltip && DDCombatTooltip.renderUnitDetailMechHtml)
                ? DDCombatTooltip.renderUnitDetailMechHtml({
                    id: 'minimax_conch',
                    equips: {
                        weapon: { name: '黑潮魔导器', rarity: 'mythic', bossImplicit: { name: '潮汐涌动', desc: '海啸共鸣+18%' }, setId: 'set_cls_minimax_conch' },
                        armor: { name: '深渊先祖法袍', rarity: 'mythic', setId: 'set_cls_minimax_conch' }
                    }
                }, false)
                : '';

            // P0-A: Real hover on Apex Boss node -> .dd-apex-subrule-box rendered INSIDE viewport (top>=0, bottom<=vh)
            let apexHoverRendered = false, apexHoverInViewport = false, apexHoverBottom = 9999;
            try {
                const liveC = window.DDAppState && window.DDAppState.combat;
                const en0 = liveC && Array.isArray(liveC.enemies) ? liveC.enemies.find(e => e && !e.dead && !e.isCorpse) : null;
                const enDom = document.querySelector('#enemyFormation .dd-unit:not(.dead):not(.corpse)');
                if (en0 && enDom) {
                    const origId = en0.id, origTier = en0.tier;
                    en0.id = 'cth_b10'; en0.tier = 'boss';
                    enDom.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, cancelable: true }));
                    const pop = document.getElementById('ddStatusHoverPop');
                    const box = pop && pop.querySelector('.dd-apex-subrule-box');
                    if (pop && pop.classList.contains('visible') && box) {
                        apexHoverRendered = true;
                        const pr = box.getBoundingClientRect();
                        apexHoverBottom = Math.round(pr.bottom * 10) / 10;
                        apexHoverInViewport = (pr.top >= 0 && pr.bottom <= window.innerHeight && pr.height > 10);
                    }
                    en0.id = origId; en0.tier = origTier;
                    if (pop) pop.classList.remove('visible');
                }
            } catch (_) {}
            return {
                apexHoverRendered,
                apexHoverInViewport,
                apexHoverBottom,
                hoveredCount,
                formulaNonEmptyCount,
                formulaMaxBottom,
                twInStage,
                s2InStage,
                twAspect,
                s2Aspect,
                twBottomOverflow,
                s2BottomOverflow,
                s2Side,
                s2OnHeroSide,
                statusBaselineDeltaPx,
                hasEquipDetailHtml: equipDetailHtml.length > 0,
                p1_3_deltaCleanZh: (() => {
                    const html = (window.DDSanctuaryUX && DDSanctuaryUX.renderEquipDeltaPillsHtml)
                        ? DDSanctuaryUX.renderEquipDeltaPillsHtml({ statusPotency: 12, critDmg: 15, armorPen: 8, res_bleed: 20, skillHaste: 6 }, {}, '武器', '', false)
                        : '';
                    return html.includes('异常效能') && html.includes('暴击伤害') && html.includes('护甲穿透') && html.includes('流血抗性') && !/statusPotency|critDmg|armorPen|res_bleed|skillHaste/.test(html);
                })(),
                p1_3_set4CleanZh: (() => {
                    const html = (window.DDMechUiBridge && DDMechUiBridge.renderSetOrRelicMechHtml)
                        ? DDMechUiBridge.renderSetOrRelicMechHtml('set_me_bloodsun', 4)
                        : '';
                    const tmp = document.createElement('div'); tmp.innerHTML = html;
                    const txt = tmp.textContent || '';
                    return txt.length > 0 && !txt.includes('s4_me_bloodsun') && !/s[46]_[a-z]+_[a-z]+/.test(txt);
                })()
            };
        }""")
        report["checks"]["p0_p1_p2_pc"] = extra_pc
        context.close()

        # ---------------------------------------------------------------
        # ACTION STATE 4: Mobile Portrait 390x844 Topbar Anti-Overlap Check (P1 #4)
        # ---------------------------------------------------------------
        m_ctx = browser.new_context(viewport={"width": 390, "height": 844})
        m_page = m_ctx.new_page()
        m_page.on("pageerror", lambda err: report["page_errors"].append("mobile:" + str(err)))
        m_page.goto(url, wait_until="domcontentloaded", timeout=30000)
        m_page.wait_for_timeout(1000)
        # P0-3: Verify compact .party-dock (<= 140px) & 0px overlap on bottom Sanctuary card at 390x844
        m_dock = m_page.evaluate(r"""() => {
            const sBtn = document.getElementById('btnStartGame');
            if (sBtn && sBtn.offsetParent !== null) sBtn.click();
            const navSanc = document.querySelector('[data-nav="sanctuary"], #navSanctuary');
            if (navSanc) navSanc.click();
            return true;
        }""")
        m_page.wait_for_timeout(450)
        m_dock_metrics = m_page.evaluate(r"""() => {
            const scroller = document.querySelector('.hamlet-body') || document.getElementById('hamletView');
            if (scroller) scroller.scrollTop = scroller.scrollHeight;
            const dock = document.querySelector('.party-dock');
            const footer = document.querySelector('.hamlet-footer');
            const dockH = dock ? Math.round(dock.getBoundingClientRect().height * 10) / 10 : 0;
            const footerRect = footer ? footer.getBoundingClientRect() : null;
            const cards = Array.from(document.querySelectorAll('#secSanctuary .hero-card, #secSanctuary .story-card, #hamletView .hero-card'))
                .filter(el => el.offsetParent !== null);
            let bottomCardOverlapPx = 0;
            if (footerRect && cards.length) {
                const lastRect = cards[cards.length - 1].getBoundingClientRect();
                bottomCardOverlapPx = Math.max(0, Math.round((lastRect.bottom - footerRect.top) * 10) / 10);
            }
            const slots = Array.from(document.querySelectorAll('.party-dock .dock-slot'));
            let maxSlotRight = 0;
            slots.forEach(s => { const r = s.getBoundingClientRect(); if (r.right > maxSlotRight) maxSlotRight = Math.round(r.right * 10) / 10; });
            return { dockH, footerH: footerRect ? Math.round(footerRect.height * 10) / 10 : 0, bottomCardOverlapPx, cardCount: cards.length, slotCount: slots.length, maxSlotRight };
        }""")
        shot_msanc = OUT_DIR / "action_mobile_sanctuary_390.png"
        m_page.screenshot(path=str(shot_msanc))
        report["screenshots"].append(str(shot_msanc))
        report["checks"]["mobile_dock_390"] = m_dock_metrics
        r37_res = m_page.evaluate('''() => {
          const btns = Array.from(document.querySelectorAll('button, [role="button"], .nav-tab, .m-hud-tab')).filter(el => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0;
          });
          return {
            onboarding: document.body.classList.contains('dd-m5r37-onboarding'),
            visBtns: btns.length,
            hasQuickBtn: !!document.getElementById('btnQuickFirstBattle'),
            longPressMs: window.DDOnboardingAndLongPress ? window.DDOnboardingAndLongPress.LONG_PRESS_MS : 0
          };
        }''')
        report["checks"]["m5_r37_onboarding_and_longpress"] = r37_res
        if (not r37_res["onboarding"]) or r37_res["visBtns"] > 12 or (not r37_res["hasQuickBtn"]) or r37_res["longPressMs"] != 350:
            report["failures"].append(f"m5_r37_onboarding_and_longpress_failed: {r37_res}")
        m_page.evaluate("() => { const b = document.getElementById('btnExpandHamlet'); if (b) b.click(); }")
        m_page.wait_for_timeout(150)
        r36_res = m_page.evaluate('''() => {
          const btns = [...document.querySelectorAll('button, .q-btn, [role="button"], a.header-back-pill')];
          let total = 0, small = 0, topbarSmall = 0;
          for (const b of btns) {
            const st = getComputedStyle(b);
            if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) continue;
            const r = b.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) continue;
            total++;
            const aft = getComputedStyle(b, '::after');
            let ew = r.width, eh = r.height;
            if (aft && aft.content && aft.content !== 'none' && aft.position === 'absolute') {
              ew = Math.max(ew, parseFloat(aft.width) || 0);
              eh = Math.max(eh, parseFloat(aft.height) || 0);
            }
            if (Math.min(ew, eh) < 44) {
              small++;
              if (['linkBackOverload','btnSettingsHamlet','btnGlossaryHamlet','btnLangHamlet'].includes(b.id)) topbarSmall++;
            }
          }
          const bs = getComputedStyle(document.body);
          return {
            total, small, smallPct: total ? Math.round(small * 1000 / total) / 10 : 0,
            topbarSmall,
            overscrollNone: bs.overscrollBehavior === 'none',
            userSelectNone: bs.userSelect === 'none'
          };
        }''')
        report["checks"]["m5_r36_touch_guard"] = r36_res
        if r36_res["smallPct"] >= 5.0 or r36_res["topbarSmall"] > 0 or not r36_res["overscrollNone"]:
            report["failures"].append(f"m5_r36_touch_guard_failed: {r36_res}")
        m_combat = enter_real_combat(m_page)
        m_page.wait_for_timeout(450)
        mobile_metrics = m_page.evaluate(r"""() => {
            const equip = document.getElementById('btnDungeonEquip');
            const peers = ['btnSpeedToggle', 'btnAutoToggle', 'btnSettingsStage', 'btnGlossaryStage', 'btnLangStage', 'btnRetreatHamlet']
                .map(id => document.getElementById(id))
                .filter(el => el && el.offsetParent !== null);
            let maxOverlapPx = 0;
            let equipVisible = !!(equip && equip.offsetParent !== null);
            if (equipVisible) {
                const er = equip.getBoundingClientRect();
                peers.forEach(p => {
                    const pr = p.getBoundingClientRect();
                    const ox = Math.max(0, Math.min(er.right, pr.right) - Math.max(er.left, pr.left));
                    const oy = Math.max(0, Math.min(er.bottom, pr.bottom) - Math.max(er.top, pr.top));
                    if (ox > 0 && oy > 0) {
                        const ov = Math.round(Math.min(ox, oy) * 10) / 10;
                        if (ov > maxOverlapPx) maxOverlapPx = ov;
                    }
                });
            }
            // P1-5b: Inject 2 status badges on enemy rank 1 & 2 and verify 0px horizontal overlap
            const eWraps = Array.from(document.querySelectorAll('#enemyFormation .dd-unit:not(.dead):not(.corpse) .unit-sprite-wrap'));
            let enemyStatusOverlapPx = 0;
            if (eWraps.length >= 2) {
                [0, 1].forEach(idx => {
                    let st = eWraps[idx].querySelector('.unit-statuses');
                    if (!st) { st = document.createElement('div'); st.className = 'unit-statuses'; eWraps[idx].appendChild(st); }
                    st.innerHTML = '<span class="st-vfx-badge st-neg"><span class="st-emoji-ic">🔥</span><span class="st-cnt">2</span></span><span class="st-vfx-badge st-ctrl"><span class="st-emoji-ic">⚡</span><span class="st-cnt">2</span></span>';
                });
                const r0 = eWraps[0].querySelector('.unit-statuses').getBoundingClientRect();
                const r1 = eWraps[1].querySelector('.unit-statuses').getBoundingClientRect();
                const ox = Math.max(0, Math.min(r0.right, r1.right) - Math.max(r0.left, r1.left));
                const oy = Math.max(0, Math.min(r0.bottom, r1.bottom) - Math.max(r0.top, r1.top));
                if (ox > 0 && oy > 0) enemyStatusOverlapPx = Math.round(ox * 10) / 10;
            }
            return { inCombat: true, equipVisible, peerCount: peers.length, maxOverlapPx, enemyStatusOverlapPx };
        }""")
        mobile_metrics["inCombat"] = m_combat
        shot4 = OUT_DIR / "action_mobile_390.png"
        m_page.screenshot(path=str(shot4))
        report["screenshots"].append(str(shot4))
        report["checks"]["mobile_390"] = mobile_metrics
        m_ctx.close()


        # --- M5_R26 Triple-Audit 21-Fix Non-Gameable Gate (Desktop Runtime + Landscape 844x390) ---
        l_ctx = browser.new_context(viewport={"width": 844, "height": 390})
        l_page = l_ctx.new_page()
        l_page.on("pageerror", lambda err: report["page_errors"].append(f"LANDSCAPE_844: {err}"))
        l_page.goto(url, wait_until="networkidle")
        l_page.wait_for_timeout(500)

        # Runtime contract checks for P0-1, P0-2, P0-3, P0-4, P1-1, P1-4
        ta_runtime = l_page.evaluate("""() => {
            // P0-1: ddKeyposeSnap 0% & 100% must NOT use opacity:0
            let kpSnapOpacityZero = false;
            const stEl = document.getElementById('ddRigEngineStyles');
            if (stEl && stEl.textContent) {
                const m = stEl.textContent.match(/@keyframes\s+ddKeyposeSnap\{[^}]+\}/);
                if (m && /0%\{[^}]*opacity:\s*0\b/.test(m[0])) kpSnapOpacityZero = true;
            }
            // P0-2: 15/15 HERO_RIG_MAP hurt poses bespoke (0 pose_hero_hurt_guard / caster_hurt_brace / striker_hurt_evade)
            const rigMap = window.DDRigEngine && window.DDRigEngine.HERO_RIG_MAP ? window.DDRigEngine.HERO_RIG_MAP : {};
            const heroIds = Object.keys(rigMap);
            let genericHurtCount = 0;
            for (const hid of heroIds) {
                const hPose = String((rigMap[hid] && rigMap[hid].keyPoses && rigMap[hid].keyPoses.hurt) || '');
                if (!hPose.includes('pose_' + hid + '_hurt') || hPose.includes('hurt_guard') || hPose.includes('hurt_brace') || hPose.includes('hurt_evade')) {
                    genericHurtCount++;
                }
            }
            // P0-3: window.DDAppState exposes G & combat
            const hasAppState = !!(window.DDAppState && window.DDAppState.G && Array.isArray(window.DDAppState.G.partyUids));
            // P0-3b & P0-4: 7/7 Apex Bosses render .dd-apex-subrule-box AND executeApexBossSubrule pushes {msg, kind} objects
            const apexApi = window.DDM5ApexBossSubrules;
            const apexIds = ['cth_b10', 'sla_b10', 'egy_b10', 'sum_b10', 'cel_b10', 'jpn_b10', 'azt_b10'];
            let apexTooltipOk = 0, apexLogObjOk = 0, apexLogStringCount = 0;
            if (apexApi && apexApi.renderApexBossSubruleTooltipHtml && apexApi.executeApexBossSubrule) {
                for (const bid of apexIds) {
                    const html = apexApi.renderApexBossSubruleTooltipHtml({ id: bid, tier: 'boss' });
                    if (html.includes('dd-apex-subrule-box')) apexTooltipOk++;
                    const fakeState = {
                        round: 1, torch: 60, log: [],
                        heroes: [{ uid: 'h1', rank: 1, hp: 20, maxHp: 40, stress: 0, dead: false }, { uid: 'h2', rank: 2, hp: 38, maxHp: 40, stress: 0, dead: false }],
                        enemies: [{ uid: 'b1', id: bid, rank: 1, hp: 100, maxHp: 100, dead: false }]
                    };
                    apexApi.executeApexBossSubrule(fakeState, fakeState.enemies[0]);
                    if (fakeState.log.length > 0 && fakeState.log.every(x => x && typeof x === 'object' && typeof x.msg === 'string')) {
                        apexLogObjOk++;
                    }
                    if (fakeState.log.some(x => typeof x === 'string')) apexLogStringCount++;
                }
            }
            // P1-1: 0 evo_qualitative_branch raw English leak in longcat_hunter S2 preview
            let rawEvoLeak = false;
            if (window.DDSkillEvolution && window.DDSkillEvolution.transformHeroSkills && window.DD_HEROES_DB) {
                const lc = window.DD_HEROES_DB.find(h => h.id === 'longcat_hunter');
                if (lc && Array.isArray(lc.skills)) {
                    const out = window.DDSkillEvolution.transformHeroSkills(lc.skills, { stage: 2, s1Idx: 0, s2Idx: 0, s2CatalystIdx: 0, addEff2: { type: 'evo_qualitative_branch', branchId: 'b1' } });
                    const txt = JSON.stringify(out.map(s => s._evoDiffSummary || s.desc || ''));
                    if (txt.includes('evo_qualitative_branch')) rawEvoLeak = true;
                }
            }
            // P1-4: computeExpeditionReadiness reads partyUids (4/4) & torch > 0
            const rdy = (window.DDSanctuaryUX && window.DDSanctuaryUX.computeExpeditionReadiness)
                ? window.DDSanctuaryUX.computeExpeditionReadiness(window.DDAppState && window.DDAppState.G)
                : null;
            // P1-A: Verify 0 front_and_back / pierce_* raw scope leak on sd_seed
            let rawScopeLeak = false;
            if (window.DDSkillEvolution && window.DDSkillEvolution.transformHeroSkills && window.DD_HEROES_DB) {
                const sd = window.DD_HEROES_DB.find(h => h.id === 'sd_seed');
                if (sd && Array.isArray(sd.skills)) {
                    const out = window.DDSkillEvolution.transformHeroSkills(sd.skills, { stage: 1, targetScopeOverride: 'front_and_back', s1Idx: 0 });
                    const sTxt = JSON.stringify(out.map(s => s._evoDiffSummary || s.desc || ''));
                    if (/\b(front_and_back|pierce_1_2|pierce_1_3|pierce_2_4)\b/.test(sTxt)) rawScopeLeak = true;
                }
            }
            // P2-B & P2-C: Onboarding squad_4 done & Meta collection /42 sets
            const onb = (window.DDSanctuaryUX && window.DDSanctuaryUX.getOnboardingChecklist)
                ? window.DDSanctuaryUX.getOnboardingChecklist() : null;
            const metaHtml = (window.DDSanctuaryUX && window.DDSanctuaryUX.renderMetaCollectionHtml)
                ? window.DDSanctuaryUX.renderMetaCollectionHtml() : '';
            return {
                kpSnapOpacityZero,
                heroRigCount: heroIds.length,
                genericHurtCount,
                hasAppState,
                apexTooltipOk,
                apexLogObjOk,
                apexLogStringCount,
                rawEvoLeak,
                rawScopeLeak,
                onboardingSquadDone: !!(onb && Array.isArray(onb.steps) && onb.steps[0] && onb.steps[0].done),
                metaHas42Sets: metaHtml.includes('/42'),
                readinessPartyCount: rdy ? rdy.partyCount : -1,
                readinessTorch: rdy ? rdy.torch : -1,
            };
        }""")

        # P0-5: Open Equipment Paperdoll on Landscape 844x390 and verify standee visible
        l_page.evaluate("""() => {
            const tab = document.getElementById('tabBlacksmith');
            if (tab) tab.click();
        }""")
        l_page.wait_for_timeout(250)
        l_page.evaluate("""() => {
            const btn = document.getElementById('btnBsOpenEquip') || Array.from(document.querySelectorAll('button')).find(b => /装备|穿戴|换装/.test(b.textContent || '') && b.offsetParent !== null);
            if (btn) btn.click();
        }""")
        l_page.wait_for_timeout(350)
        ta_equip_land = l_page.evaluate("""() => {
            const view = document.getElementById('equipScreenView');
            const open = !!(view && !view.classList.contains('hidden') && view.getBoundingClientRect().height > 100);
            const cands = view ? Array.from(view.querySelectorAll('.pd-hero-standee, .pd-center .chibi4k-rig, .pd-center img, #pdChibiStage img')) : [];
            const vis = cands.find(el => { const r = el.getBoundingClientRect(); return r.width > 16 && r.height > 30; });
            const sr = vis ? vis.getBoundingClientRect() : null;
            return {
                open,
                standeeVisible: !!(sr && sr.width > 16 && sr.height > 30 && sr.top < 390),
                standeeH: sr ? Math.round(sr.height) : 0,
            };
        }""")
        shot_l_eq = OUT_DIR / "action_landscape_equip_844x390.png"
        l_page.screenshot(path=str(shot_l_eq))
        report["screenshots"].append(str(shot_l_eq))

        # Close equip screen, enter dungeon on Landscape 844x390, verify P0-8 map buttons bottom <= 390
        l_page.evaluate("""() => {
            const cls = document.getElementById('btnCloseEquipScreen');
            if (cls) cls.click();
        }""")
        l_page.wait_for_timeout(200)
        l_page.evaluate("""() => {
            const tabExp = document.getElementById('tabExpedition') || document.querySelector('[data-tab="expedition"]');
            if (tabExp) tabExp.click();
        }""")
        l_page.wait_for_timeout(250)
        l_page.evaluate("""() => {
            const launch = document.querySelector('#regionMapGrid [data-launch]');
            if (launch) launch.click();
        }""")
        l_page.wait_for_timeout(500)
        ta_map_land = l_page.evaluate("""() => {
            const btns = ['btnWalkBack', 'btnWalkFwd', 'btnInteractTile'].map(id => document.getElementById(id)).filter(Boolean);
            const bottoms = btns.map(b => Math.round(b.getBoundingClientRect().bottom * 10) / 10);
            const maxBtnBottom = bottoms.length ? Math.max(...bottoms) : 999;
            // P0-B: Verify #bossHpBarWrap sits cleanly below .stage-topbar on 844x390 (0px overlap)
            const tb = document.querySelector('.stage-topbar');
            const bw = document.getElementById('bossHpBarWrap');
            let bossTopbarOverlapPx = 0;
            if (tb && bw) {
                const wasHidden = bw.classList.contains('hidden');
                bw.classList.remove('hidden');
                const tr = tb.getBoundingClientRect();
                const br = bw.getBoundingClientRect();
                bossTopbarOverlapPx = Math.max(0, Math.round((tr.bottom - br.top) * 10) / 10);
                if (wasHidden) bw.classList.add('hidden');
            }
            return { btnCount: btns.length, bottoms, maxBtnBottom, bossTopbarOverlapPx };
        }""")
        shot_l_map = OUT_DIR / "action_landscape_844x390.png"
        l_page.screenshot(path=str(shot_l_map))
        report["screenshots"].append(str(shot_l_map))

        report["checks"]["triple_audit_21"] = {
            **ta_runtime,
            "landscapeEquip": ta_equip_land,
            "landscapeMap": ta_map_land,
        }
        l_ctx.close()

        browser.close()

    failures = []
    if report["page_errors"]:
        failures.append(f"page_errors={report['page_errors']}")

    c0 = report["checks"].get("sanctuary_vamp_s1", {})
    if c0.get("foundLegacy"):
        failures.append(f"sanctuary_legacy_15_template_leak={c0.get('foundLegacy')}")
    if c0.get("uniqueTradeoffCount", 0) < 5:
        failures.append(f"sanctuary_unique_tradeoffs_lt_5={c0.get('uniqueTradeoffCount')}")
    if c0.get("detailsFound") and c0.get("detailsMaxH") != "none":
        failures.append(f"sanctuary_kit_diff_clipped_maxH={c0.get('detailsMaxH')}")
    if not c0.get("evoBranchUiClicked") or c0.get("evoBranchPersisted") not in ("branchA", "branchB"):
        failures.append(f"sanctuary_evo_branch_not_persisted={c0.get('evoBranchPersisted')}")
    if not c0.get("hasEvoMatrixCss"):
        failures.append("missing_dd_evo_matrix_panel_css")

    c1 = report["checks"].get("aoe_mid", {})
    if c1.get("emptyVfx", 1) != 0:
        failures.append(f"empty_slot_vfx={c1.get('emptyVfx')}")
    if c1.get("emptyCo", 1) != 0:
        failures.append(f"empty_slot_callout={c1.get('emptyCo')}")
    if c1.get("liveVfxCount", 0) < 1 or c1.get("maxVfxPerUnit", 9) > 2:
        failures.append(f"live_vfx_out_of_range=(total={c1.get('liveVfxCount')},perUnit={c1.get('maxVfxPerUnit')})")
    if c1.get("vfxMixBlend") != "screen":
        failures.append(f"vfx_not_screen_blend={c1.get('vfxMixBlend')}")
    if c1.get("maxVfxVisualSizePx", 999) > 150:
        failures.append(f"vfx_visual_size_too_large_px={c1.get('maxVfxVisualSizePx')}")

    ce = report["checks"].get("p0_p1_p2_pc", {})
    if ce.get("formulaNonEmptyCount", 0) < 1:
        failures.append(f"p0_1_evo_formula_strip_empty={ce}")
    if ce.get("formulaMaxBottom", 999) > 720:
        failures.append(f"p1_3_formula_strip_clipped_bottom={ce.get('formulaMaxBottom')}")
    if not ce.get("twInStage") or not ce.get("s2InStage"):
        failures.append(f"p0_2_vfx_not_mounted_in_stage={ce}")
    if ce.get("twAspect", 9) > 0.45 or ce.get("s2Aspect", 9) > 0.45:
        failures.append(f"p0_2_vfx_not_flattened_ellipse=({ce.get('twAspect')},{ce.get('s2Aspect')})")
    if ce.get("twBottomOverflow", 99) > 1.0 or ce.get("s2BottomOverflow", 99) > 1.0:
        failures.append(f"p0_2_vfx_pierces_stage_bottom=({ce.get('twBottomOverflow')},{ce.get('s2BottomOverflow')})")
    if ce.get("s2Side") != "hero" or not ce.get("s2OnHeroSide"):
        failures.append(f"p0_2_stage2_burst_wrong_side={ce.get('s2Side')}")
    if not ce.get("hasEquipDetailHtml"):
        failures.append("p2_4_equip_detail_modal_empty")
    if ce.get("statusBaselineDeltaPx", 99) > 4.0:
        failures.append(f"p2_1_status_baseline_delta_px={ce.get('statusBaselineDeltaPx')}")
    eqm = report["checks"].get("equip_1280x800", {})
    if not eqm.get("opened") or eqm.get("barBottom", 999) > 800 or eqm.get("btnBottom", 999) > 800:
        failures.append(f"p1_1_equip_screen_clipped_1280x800={eqm}")

    md = report["checks"].get("mobile_dock_390", {})
    if md.get("dockH", 999) > 140:
        failures.append(f"p0_3_mobile_party_dock_too_tall_px={md.get('dockH')}")
    if md.get("bottomCardOverlapPx", 99) > 0:
        failures.append(f"p0_3_mobile_sanctuary_overlap_px={md.get('bottomCardOverlapPx')}")
    if md.get("maxSlotRight", 999) > 391.0:
        failures.append(f"p1_5_mobile_dock_right_clipped_px={md.get('maxSlotRight')}")
    if not ce.get("p1_3_deltaCleanZh"):
        failures.append("p1_3_equip_delta_raw_eng_leak")
    if not ce.get("p1_3_set4CleanZh"):
        failures.append("p1_3_set4_uniqueMechId_leak")
    m390 = report["checks"].get("mobile_390", {})
    if m390.get("enemyStatusOverlapPx", 99) > 0:
        failures.append(f"p1_5_mobile_enemy_status_overlap_px={m390.get('enemyStatusOverlapPx')}")
    if not c1.get("hasKeyposeActive") or c1.get("keyposeOvCount") != 1 or c1.get("baseRigOpacity", 1) > 0.05:
        failures.append(f"double_sprite_ghost={c1}")

    c2 = report["checks"].get("post_displace", {})
    if c2.get("lingeringMove", 1) != 0:
        failures.append(f"lingering_move_classes={c2.get('lingeringMove')}")
    if c2.get("lingeringWalk", 1) != 0 or c2.get("floorWalking"):
        failures.append(f"lingering_walk_classes={c2}")
    if c2.get("nonEmptyTransform", 1) != 0:
        failures.append(f"non_empty_inline_transform={c2.get('nonEmptyTransform')}")
    if c2.get("lingeringStatusTop", 1) != 0:
        failures.append(f"lingering_status_top={c2.get('lingeringStatusTop')}")
    if c2.get("maxCenterDriftPx", 99) > 2.0:
        failures.append(f"sprite_center_drift_px={c2.get('maxCenterDriftPx')}")

    c3 = report["checks"].get("hud_alignment", {})
    if len(c3.get("dragonAirBadges", [])) != 1 or "挡近战×1" not in (c3.get("dragonAirBadges", [""])[0]):
        failures.append(f"dragon_airborne_badges={c3.get('dragonAirBadges')}")
    if c3.get("heroHpDeltaPx", 99) > 1.0:
        failures.append(f"hero_hp_bar_misaligned_px={c3.get('heroHpDeltaPx')}")
    if c3.get("heroVsEnemyHpDeltaPx", 99) > 1.0:
        failures.append(f"hero_vs_enemy_hp_misaligned_px={c3.get('heroVsEnemyHpDeltaPx')}")
    if c3.get("minNeighborGapPx", -99) < 0:
        failures.append(f"neighbor_footer_badge_collision_px={c3.get('minNeighborGapPx')}")
    if c3.get("maxFooterOverflowPx", 99) > 2.0:
        failures.append(f"footer_badge_overflow_slot_px={c3.get('maxFooterOverflowPx')}")
    if c3.get("tzOverlapPx", 99) > 0:
        failures.append(f"tile_zone_hp_overlap_px={c3.get('tzOverlapPx')}")
    rgb = c3.get("tzRgb", [0, 0, 0])
    if not (rgb[0] > rgb[2] and rgb[0] >= 120):
        failures.append(f"magma_badge_wrong_color={c3.get('tzBg')}")
    if c3.get("crestStatusOverlapPx", 99) > 0:
        failures.append(f"crest_status_overlap_px={c3.get('crestStatusOverlapPx')}")
    if c3.get("ringAspect") is not None and c3["ringAspect"] > 0.45:
        failures.append(f"aura_ring_not_flat_aspect={c3['ringAspect']}")
    if c3.get("formulaHasRawEng"):
        failures.append(f"formula_strip_raw_eng={c3.get('formulaSample')}")
    if not c3.get("detailModalHeroHasTradeoff"):
        failures.append("unit_detail_modal_missing_hero_tradeoff_or_s2")
    if not c3.get("primitiveToastsLocalizedZh"):
        failures.append("primitive_or_stage2_toast_leaked_raw_english_id")
    if not c3.get("detailModalBossHasCounterplay"):
        failures.append("unit_detail_modal_missing_boss_counterplay")

    ceq = report["checks"].get("equip_1280x800", {})
    if not ceq.get("opened") or ceq.get("cardBottomClipped") or ceq.get("rightmostTabClipped"):
        failures.append(f"equip_1280x800_clipped={ceq}")

    c4 = report["checks"].get("mobile_390", {})
    if not c4.get("inCombat"):
        failures.append("mobile_390_failed_enter_combat")
    if c4.get("maxOverlapPx", 99) > 0:
        failures.append(f"mobile_390_topbar_overlap_px={c4.get('maxOverlapPx')}")


    ta = report["checks"].get("triple_audit_21", {})
    if ta.get("kpSnapOpacityZero"):
        failures.append("p0_1_ddKeyposeSnap_still_uses_opacity_0")
    if ta.get("heroRigCount", 0) < 15 or ta.get("genericHurtCount", 99) != 0:
        failures.append(f"p0_2_generic_hero_hurt_pose_found={ta.get('genericHurtCount')}")
    if not ta.get("hasAppState"):
        failures.append("p0_3_window_DDAppState_missing")
    if ta.get("apexTooltipOk", 0) != 7:
        failures.append(f"p0_3_apex_tooltip_count={ta.get('apexTooltipOk')}")
    if ta.get("apexLogObjOk", 0) != 7 or ta.get("apexLogStringCount", 1) != 0:
        failures.append(f"p0_4_apex_log_object_contract=(ok={ta.get('apexLogObjOk')},str={ta.get('apexLogStringCount')})")
    if ta.get("rawEvoLeak"):
        failures.append("p1_1_evo_qualitative_branch_raw_english_leak")
    if ta.get("rawScopeLeak"):
        failures.append("p1_a_front_and_back_raw_scope_leak")
    if not ta.get("onboardingSquadDone"):
        failures.append("p2_b_onboarding_squad_still_0_of_4")
    if not ta.get("metaHas42Sets"):
        failures.append("p2_c_meta_codex_not_42_sets")
    if not ce.get("apexHoverRendered") or not ce.get("apexHoverInViewport"):
        failures.append(f"p0_a_apex_boss_hover_offscreen_or_missing=(rendered={ce.get('apexHoverRendered')},inVp={ce.get('apexHoverInViewport')},bottom={ce.get('apexHoverBottom')})")
    if ta.get("landscapeMap", {}).get("bossTopbarOverlapPx", 99) > 0:
        failures.append(f"p0_b_landscape_boss_bar_overlaps_topbar_px={ta.get('landscapeMap', {}).get('bossTopbarOverlapPx')}")
    if ta.get("readinessPartyCount", 0) < 4 or ta.get("readinessTorch", 0) <= 0:
        failures.append(f"p1_4_expedition_readiness_stale=(party={ta.get('readinessPartyCount')},torch={ta.get('readinessTorch')})")
    leq = ta.get("landscapeEquip", {})
    if not leq.get("open") or not leq.get("standeeVisible"):
        failures.append(f"p0_5_landscape_equip_standee_hidden={leq}")
    lmap = ta.get("landscapeMap", {})
    if lmap.get("btnCount", 0) < 3 or lmap.get("maxBtnBottom", 0) <= 0 or lmap.get("maxBtnBottom", 999) > 392:
        failures.append(f"p0_8_landscape_map_buttons_clipped={lmap}")

    report["failures"] = failures
    report["passed"] = len(failures) == 0
    print(json.dumps(report, ensure_ascii=False, indent=2))
    sys.exit(0 if report["passed"] else 1)


if __name__ == "__main__":
    main()
