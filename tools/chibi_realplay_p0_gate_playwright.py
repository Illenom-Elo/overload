#!/usr/bin/env python3
"""Chibi-Dungeon Real-Play Worst-Case P0 Gate (Immutable in origin/main).

Closes the 4 real-device blind spots that Turn-1 happy-path CI kept missing:
  1. P0_1_affliction_left_hud_no_clip:
     Forces active hero stress=125 + Affliction red bar (.hud-trait-chip.is-affliction)
     at 1280x610 and 1440x900; asserts all .dd-skill-btn stay 100% inside viewport
     (0px bottom clipping) and 0 system Emojis in affliction bar / left & mid HUD.
  2. P0_2_enemy_intent_anti_floating:
     Asserts enemy .dd-intent-pill has 0 pairwise overlaps AND sits close to enemy
     head (gap <= 28px above .unit-sprite-wrap top, <= 36px above sprite top;
     no sky-floating detached intent pills).
  3. P0_3_minimap_dark_and_filled:
     Asserts #dungeonMapWrap / #dungeonMapSvg computed background & SVG backdrop
     are genuinely dark (luminance <= 85, no bright white patch) and room nodes
     span a reasonable fraction of the minimap (no corner cramming).
  4. P0_4_real_mp3_audio_no_oscillator:
     Serves over real HTTP (or tests live --url) with AudioContext instrumentation;
     clicks real combat skill + triggers SFX and asserts 0 createOscillator calls,
     0 failed .mp3 fetches, and >= 1 real AudioBufferSourceNode.start() call.

Usage:
  python3 tools/chibi_realplay_p0_gate_playwright.py [--url https://dshwake.ltd/overload/chibi-dungeon/]
"""
import argparse
import functools
import http.server
import json
import socketserver
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_local_server(root: Path):
    handler = functools.partial(QuietHandler, directory=str(root))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, f"http://127.0.0.1:{port}/chibi-dungeon/index.html"


def enter_real_combat(page):
    for _ in range(3):
        skip = page.locator("#btnCoachSkip, button:has-text('跳过'), button:has-text('Skip')")
        if skip.count() > 0 and skip.first.is_visible():
            try:
                skip.first.click(timeout=2000)
                page.wait_for_timeout(200)
            except Exception:
                pass
    if page.locator("#tabExpedition").count() > 0 and page.locator("#tabExpedition").first.is_visible():
        try:
            page.locator("#tabExpedition").first.click(timeout=4000)
        except Exception:
            page.locator("#tabExpedition").first.evaluate("b => b.click()")
        page.wait_for_timeout(400)

    for sel in [
        "button:has-text('出征'), button:has-text('出发'), button:has-text('Embark')",
        "button:has-text('率队进入地牢'), button:has-text('进入地牢'), button:has-text('立即出征'), button:has-text('Confirm'), button:has-text('Enter')",
    ]:
        btns = page.locator(sel)
        for i in range(min(btns.count(), 6)):
            b = btns.nth(i)
            if b.is_visible() and b.is_enabled():
                try:
                    b.click(timeout=4000)
                except Exception:
                    b.evaluate("el => el.click()")
                page.wait_for_timeout(700)
                break

    for _ in range(60):
        if page.locator("#enemyFormation .dd-unit:not(.dead):not(.corpse)").count() > 0:
            return True
        for sel in [
            "#btnEngageCorridorBattle",
            "#btnLootTakeAll, #btnCloseLoot, #btnCampLeave, #btnSkipCamp",
            "#btnRoomContinue, button:has-text('继续'), button:has-text('Continue')",
            "#btnDisarmTrap, #btnOpenChest, #btnCurioTouch",
            "#enemyFormation .prop-actions button:not(.is-missing-supply)",
            "#btnStageStepFwd, #btnMobWalkFwd, #btnWalkFwd",
            "#btnInteractTile, #btnCurioSkip",
        ]:
            loc = page.locator(sel)
            if loc.count() > 0 and loc.first.is_visible() and loc.first.is_enabled():
                try:
                    loc.first.click(timeout=3000)
                except Exception:
                    loc.first.evaluate("el => el.click()")
                page.wait_for_timeout(450)
                break
        else:
            page.wait_for_timeout(250)
    return page.locator("#enemyFormation .dd-unit:not(.dead):not(.corpse)").count() > 0


AUDIO_HOOK_JS = r"""
(() => {
  window.__DD_AUDIO_AUDIT__ = {
    oscCalls: 0,
    oscStacks: [],
    bufferStarts: 0,
    mp3Ok: [],
    mp3Fail: [],
  };
  const origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function(input, init) {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      return origFetch.apply(this, arguments).then(resp => {
        if (/\.mp3(\?|$)/i.test(url)) {
          if (resp && resp.ok) window.__DD_AUDIO_AUDIT__.mp3Ok.push(url);
          else window.__DD_AUDIO_AUDIT__.mp3Fail.push({ url, status: resp ? resp.status : 0 });
        }
        return resp;
      }).catch(err => {
        if (/\.mp3(\?|$)/i.test(url)) {
          window.__DD_AUDIO_AUDIT__.mp3Fail.push({ url, error: String(err) });
        }
        throw err;
      });
    };
  }
  for (const name of ['AudioContext', 'webkitAudioContext']) {
    const Ctx = window[name];
    if (!Ctx || !Ctx.prototype) continue;
    if (typeof Ctx.prototype.createOscillator === 'function') {
      const origOsc = Ctx.prototype.createOscillator;
      Ctx.prototype.createOscillator = function() {
        window.__DD_AUDIO_AUDIT__.oscCalls++;
        if (window.__DD_AUDIO_AUDIT__.oscStacks.length < 5) {
          window.__DD_AUDIO_AUDIT__.oscStacks.push((new Error('osc').stack || '').slice(0, 260));
        }
        return origOsc.apply(this, arguments);
      };
    }
  }
  if (window.AudioBufferSourceNode && AudioBufferSourceNode.prototype && typeof AudioBufferSourceNode.prototype.start === 'function') {
    const origStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function() {
      window.__DD_AUDIO_AUDIT__.bufferStarts++;
      return origStart.apply(this, arguments);
    };
  }
})();
"""


def run_viewport_audit(page, width: int, height: int) -> dict:
    page.set_viewport_size({"width": width, "height": height})
    page.wait_for_timeout(400)

    # Inject realistic Affliction worst-case state on all living heroes in combat.units and re-render HUD
    page.evaluate(r"""() => {
        const cb = window.__DD_LIVE_COMBAT__;
        const aff = {
            type: 'affliction',
            id: 'masochistic',
            zh: '受虐',
            en: 'Masochistic',
            desc: '承受伤害时可能自伤并动摇全队士气'
        };
        const pools = [];
        if (cb && Array.isArray(cb.units)) pools.push(...cb.units.filter(u => u && u.side === 'hero' && !u.dead));
        if (cb && Array.isArray(cb.party)) pools.push(...cb.party.filter(u => u && !u.dead));
        if (cb && Array.isArray(cb.heroes)) pools.push(...cb.heroes.filter(u => u && !u.dead));
        for (const h of pools) {
            h.stress = 125;
            h.resolveState = Object.assign({}, aff);
        }
        const heroUnits = document.querySelectorAll('#heroFormation .dd-unit:not(.dead)');
        if (heroUnits.length > 1) heroUnits[1].click();
        if (heroUnits.length > 0) heroUnits[0].click();
    }""")
    page.wait_for_timeout(450)

    return page.evaluate(r"""() => {
        const vw = window.innerWidth, vh = window.innerHeight;
        const emojiRe = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu;

        function parseColorLum(str) {
            if (!str || str === 'transparent' || str === 'rgba(0, 0, 0, 0)') return null;
            const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
            if (m) {
                const a = m[4] === undefined ? 1 : parseFloat(m[4]);
                if (a < 0.15) return null;
                return Math.round(0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3]);
            }
            const hm = str.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
            if (hm) {
                let h = hm[1];
                if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
                const r = parseInt(h.slice(0,2),16), g = parseInt(h.slice(2,4),16), b = parseInt(h.slice(4,6),16);
                return Math.round(0.299 * r + 0.587 * g + 0.114 * b);
            }
            return null;
        }

        // 1) Affliction red bar + left HUD skill clipping + emojis
        const affChip = document.querySelector('.hud-trait-chip.is-affliction');
        const affVisible = !!(affChip && affChip.getBoundingClientRect().height > 0);
        const skillBtns = Array.from(document.querySelectorAll('.dd-skill-btn')).filter(b => b.offsetParent !== null);
        const clippedSkills = [];
        for (const b of skillBtns) {
            const r = b.getBoundingClientRect();
            const overBottom = Math.round((r.bottom - vh) * 10) / 10;
            const overRight = Math.round((r.right - vw) * 10) / 10;
            if (overBottom > 1.5 || overRight > 1.5 || r.top < -1) {
                clippedSkills.push({
                    text: (b.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 36),
                    bottom: Math.round(r.bottom),
                    vh,
                    overBottom,
                    overRight
                });
            }
        }
        const leftHud = document.querySelector('#hudLeftCol') || document.querySelector('#hudPanel .hud-col');
        const midHud = document.querySelector('#hudMidCol') || document.querySelectorAll('#hudPanel .hud-col')[1];
        const leftText = leftHud ? (leftHud.innerText || '') : '';
        const midText = midHud ? (midHud.innerText || '') : '';
        const leftEmojis = leftText.match(emojiRe) || [];
        const midEmojis = midText.match(emojiRe) || [];

        // 2) Enemy intent anti-floating & anti-overlap
        const enemies = Array.from(document.querySelectorAll('#enemyFormation .dd-unit:not(.dead):not(.corpse)'));
        const intentMetrics = [];
        const pillRects = [];
        for (const en of enemies) {
            const pill = en.querySelector('.dd-intent-pill');
            const wrap = en.querySelector('.unit-sprite-wrap');
            const spr = en.querySelector('img.unit-sprite, .chibi4k-rig, canvas') || wrap;
            if (!pill || !wrap || pill.offsetParent === null) continue;
            const pr = pill.getBoundingClientRect();
            const wr = wrap.getBoundingClientRect();
            const sr = spr ? spr.getBoundingClientRect() : wr;
            if (pr.width === 0 || pr.height === 0) continue;
            pillRects.push(pr);
            const gapToWrapTop = Math.round((wr.top - pr.bottom) * 10) / 10;
            const gapToSpriteTop = Math.round((sr.top - pr.bottom) * 10) / 10;
            intentMetrics.push({
                text: (pill.innerText || '').trim().slice(0, 24),
                gapToWrapTop,
                gapToSpriteTop,
                pillTop: Math.round(pr.top),
                wrapTop: Math.round(wr.top)
            });
        }
        let intentOverlaps = 0;
        for (let i = 0; i < pillRects.length; i++) {
            for (let j = i + 1; j < pillRects.length; j++) {
                const a = pillRects[i], b = pillRects[j];
                if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) {
                    intentOverlaps++;
                }
            }
        }

        // 3) Minimap computed background darkness & node spread
        const mapWrap = document.getElementById('dungeonMapWrap');
        const mapSvg = document.getElementById('dungeonMapSvg');
        let mapCheck = { present: false };
        if (mapWrap && mapSvg) {
            const wcs = getComputedStyle(mapWrap);
            const scs = getComputedStyle(mapSvg);
            const wrapLum = parseColorLum(wcs.backgroundColor);
            const svgLum = parseColorLum(scs.backgroundColor);
            const wrapBgImg = wcs.backgroundImage || '';
            const svgBgImg = scs.backgroundImage || '';
            const svgR = mapSvg.getBoundingClientRect();
            let brightBackdropRects = [];
            for (const rect of Array.from(mapSvg.querySelectorAll('rect'))) {
                const rr = rect.getBoundingClientRect();
                if (svgR.width > 0 && svgR.height > 0 && (rr.width * rr.height) >= 0.45 * (svgR.width * svgR.height)) {
                    const fill = rect.getAttribute('fill') || getComputedStyle(rect).fill || '';
                    const lum = parseColorLum(fill);
                    if (lum !== null && lum > 85) {
                        brightBackdropRects.push({ fill, lum });
                    }
                }
            }
            const nodes = Array.from(mapSvg.querySelectorAll('circle, rect')).filter(el => {
                const r = el.getBoundingClientRect();
                return r.width > 3 && r.width < svgR.width * 0.45 && r.height > 3 && r.height < svgR.height * 0.85;
            });
            let spanRatioX = 0;
            if (nodes.length >= 2 && svgR.width > 0) {
                let minX = Infinity, maxX = -Infinity;
                for (const n of nodes) {
                    const r = n.getBoundingClientRect();
                    minX = Math.min(minX, r.left);
                    maxX = Math.max(maxX, r.right);
                }
                spanRatioX = Math.round(((maxX - minX) / svgR.width) * 100) / 100;
            }
            const hasLightGradient = /#(?:f[0-9a-f]{5}|e[0-9a-f]{5}|fff)|rgb\(\s*2[2-5]\d/i.test(wrapBgImg + ' ' + svgBgImg);
            mapCheck = {
                present: true,
                wrapBg: wcs.backgroundColor,
                wrapLum,
                svgBg: scs.backgroundColor,
                svgLum,
                hasLightGradient,
                brightBackdropRects,
                svgSize: [Math.round(svgR.width), Math.round(svgR.height)],
                nodeCount: nodes.length,
                spanRatioX
            };
        }

        return {
            viewport: `${vw}x${vh}`,
            affliction: {
                affVisible,
                skillBtnCount: skillBtns.length,
                clippedSkills,
                leftEmojiCount: leftEmojis.length,
                leftEmojiSample: leftEmojis.slice(0, 6),
                midEmojiCount: midEmojis.length,
                midEmojiSample: midEmojis.slice(0, 6),
            },
            intents: {
                count: intentMetrics.length,
                overlaps: intentOverlaps,
                maxGapToWrapTop: intentMetrics.length ? Math.max(...intentMetrics.map(x => x.gapToWrapTop)) : null,
                maxGapToSpriteTop: intentMetrics.length ? Math.max(...intentMetrics.map(x => x.gapToSpriteTop)) : null,
                items: intentMetrics,
            },
            minimap: mapCheck,
        };
    }""")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default=None, help="Optional live URL (e.g. https://dshwake.ltd/overload/chibi-dungeon/)")
    args = ap.parse_args()

    httpd = None
    if args.url:
        target_url = args.url
    else:
        httpd, target_url = start_local_server(REPO)

    report = {"passed": False, "url": target_url, "page_errors": [], "viewports": {}, "audio": {}, "failures": []}
    try:
        with sync_playwright() as p:
            sys.path.insert(0, str(Path(__file__).resolve().parent))
            from ci_modules.static_contracts import _launch_chromium
            launch_args = ["--no-sandbox", "--disable-gpu", "--autoplay-policy=no-user-gesture-required"]
            try:
                browser = _launch_chromium(p, args=launch_args)
            except Exception:
                browser = p.chromium.launch(channel="msedge", headless=True, args=launch_args)
            ctx = browser.new_context(viewport={"width": 1280, "height": 610})
            ctx.add_init_script(AUDIO_HOOK_JS)
            page = ctx.new_page()
            page.on("pageerror", lambda err: report["page_errors"].append(str(err)))

            page.goto(target_url, wait_until="domcontentloaded", timeout=30000)
            page.wait_for_timeout(1500)
            in_combat = enter_real_combat(page)
            if not in_combat:
                report["failures"].append("FAILED_TO_ENTER_REAL_COMBAT")
            else:
                page.evaluate(r"""() => {
                    try {
                        if (window.DDAudioSfx) {
                            if (typeof window.DDAudioSfx.unlock === 'function') window.DDAudioSfx.unlock();
                            if (typeof window.DDAudioSfx.preloadAll === 'function') window.DDAudioSfx.preloadAll();
                        }
                    } catch (_) {}
                }""")
                page.wait_for_timeout(1200)
                page.evaluate(r"""() => {
                    const sk = document.querySelector('.dd-skill-btn:not(.is-unusable):not(.on-cd)');
                    if (sk) sk.click();
                    if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') {
                        window.DDAudioSfx.playSfx('hit');
                        window.DDAudioSfx.playSfx('crit');
                    }
                }""")
                page.wait_for_timeout(1000)

                for vw, vh in ((1280, 610), (1440, 900)):
                    res = run_viewport_audit(page, vw, vh)
                    key = f"{vw}x{vh}"
                    report["viewports"][key] = res

                    aff = res["affliction"]
                    if not aff["affVisible"]:
                        report["failures"].append(f"{key}:AFFLICTION_CHIP_NOT_VISIBLE")
                    if aff["skillBtnCount"] < 4:
                        report["failures"].append(f"{key}:SKILL_BTN_COUNT_LOW({aff['skillBtnCount']})")
                    if aff["clippedSkills"]:
                        report["failures"].append(f"{key}:AFFLICTION_CLIPS_SKILLS({len(aff['clippedSkills'])} clipped: {aff['clippedSkills'][:2]})")
                    if aff["leftEmojiCount"] > 0:
                        report["failures"].append(f"{key}:LEFT_HUD_EMOJIS({aff['leftEmojiCount']}:{aff['leftEmojiSample']})")
                    if aff["midEmojiCount"] > 0:
                        report["failures"].append(f"{key}:MID_HUD_EMOJIS({aff['midEmojiCount']}:{aff['midEmojiSample']})")

                    ints = res["intents"]
                    if ints["count"] == 0:
                        report["failures"].append(f"{key}:NO_VISIBLE_ENEMY_INTENTS")
                    if ints["overlaps"] > 0:
                        report["failures"].append(f"{key}:ENEMY_INTENT_OVERLAPS({ints['overlaps']})")
                    if ints["maxGapToWrapTop"] is not None and ints["maxGapToWrapTop"] > 28:
                        report["failures"].append(f"{key}:ENEMY_INTENT_FLOATING_HIGH(maxGapToWrapTop={ints['maxGapToWrapTop']}px>28px)")
                    if ints["maxGapToSpriteTop"] is not None and ints["maxGapToSpriteTop"] > 36:
                        report["failures"].append(f"{key}:ENEMY_INTENT_DETACHED_FROM_SPRITE(maxGapToSpriteTop={ints['maxGapToSpriteTop']}px>36px)")

                    mm = res["minimap"]
                    if not mm.get("present"):
                        report["failures"].append(f"{key}:MINIMAP_MISSING")
                    else:
                        if mm.get("wrapLum") is not None and mm["wrapLum"] > 85:
                            report["failures"].append(f"{key}:MINIMAP_WRAP_TOO_BRIGHT(lum={mm['wrapLum']})")
                        if mm.get("svgLum") is not None and mm["svgLum"] > 85:
                            report["failures"].append(f"{key}:MINIMAP_SVG_TOO_BRIGHT(lum={mm['svgLum']})")
                        if mm.get("hasLightGradient") or mm.get("brightBackdropRects"):
                            report["failures"].append(f"{key}:MINIMAP_BRIGHT_BACKDROP({mm.get('brightBackdropRects')})")
                        if mm.get("nodeCount", 0) >= 3 and mm.get("spanRatioX", 0) < 0.25:
                            report["failures"].append(f"{key}:MINIMAP_NODES_CRAMMED(spanRatioX={mm.get('spanRatioX')})")

                audio = page.evaluate("() => window.__DD_AUDIO_AUDIT__ || {}")
                report["audio"] = audio
                if audio.get("oscCalls", 0) > 0:
                    report["failures"].append(f"AUDIO_OSCILLATOR_FALLBACK_DETECTED(oscCalls={audio['oscCalls']})")
                if audio.get("mp3Fail"):
                    report["failures"].append(f"AUDIO_MP3_HTTP_FAIL({audio['mp3Fail'][:3]})")
                if audio.get("bufferStarts", 0) <= 0:
                    report["failures"].append("AUDIO_NO_REAL_MP3_BUFFER_PLAYBACK(bufferStarts=0)")

            browser.close()
    finally:
        if httpd is not None:
            httpd.shutdown()
            httpd.server_close()

    if report["page_errors"]:
        report["failures"].append(f"PAGE_ERRORS({len(report['page_errors'])})")
    report["passed"] = len(report["failures"]) == 0
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
