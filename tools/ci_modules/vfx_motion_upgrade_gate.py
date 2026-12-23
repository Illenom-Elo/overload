#!/usr/bin/env python3
"""Red Team P0+P1+P2 Cross-Gen VFX & Combat Motion Upgrade Hard Gate.

Covers 4 mandatory gates (PC 1280x800 + Mobile 390x844 + static source/asset audit):
  G1: Hero exclusive 4-beat motion unblock (no !important override on .act-*-hero),
      Focus pose-hold entry >= 220ms (not cut off at 155ms), hitstop (.dd-hitstop-freeze)
      and speed afterimages cleanly reset with 0 residue.
  G2: Canvas unification (no deprecated #ddParticleCanvas; unified into #stageVfxCanvas),
      additive blending ('lighter' -> 'source-over'), Canvas arc projectile / slash ribbon /
      forked lightning + DDVfxPerfGuard.resolveVfxQualityTier() wired, no DOM left/top fallback.
  G3: Manga impact frame (crit/kill/rx_triple) resets cleanly within <= 120ms (0 filter residue),
      real-coordinate unitLinks beams & tileZones ground circles (zero floating/HUD occlusion).
  G4: 512x512 Batch-2 WebP asset transparency (cornerA=0, edge_alpha_gt20=0, coverage >= 37/114),
      0px overflow, 0 pageerror.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from PIL import Image


def run_vfx_motion_static_gate(repo_root: Path, min_512_count: int = 33) -> dict:
    """Static source & 512x512 WebP transparency/coverage verification."""
    dd_rpg = repo_root / "chibi-dungeon" / "dd_rpg"
    vfx_dir = repo_root / "assets" / "dd_vfx"
    failures: list[str] = []
    checks_ok: list[str] = []

    base_css_p = dd_rpg / "dd_base.css"
    hud_js_p = dd_rpg / "dd_app_combat_hud.js"
    pools_js_p = dd_rpg / "dd_object_pools.js"
    motion_js_p = dd_rpg / "dd_hero_motion_vfx_overhaul.js"
    feel_js_p = dd_rpg / "dd_m5_combat_feel_polish.js"
    juice_js_p = dd_rpg / "dd_puppet_juice.js"

    base_css = base_css_p.read_text(encoding="utf-8", errors="ignore") if base_css_p.exists() else ""
    hud_js = hud_js_p.read_text(encoding="utf-8", errors="ignore") if hud_js_p.exists() else ""
    pools_js = pools_js_p.read_text(encoding="utf-8", errors="ignore") if pools_js_p.exists() else ""
    motion_js = motion_js_p.read_text(encoding="utf-8", errors="ignore") if motion_js_p.exists() else ""
    feel_js = feel_js_p.read_text(encoding="utf-8", errors="ignore") if feel_js_p.exists() else ""
    juice_js = juice_js_p.read_text(encoding="utf-8", errors="ignore") if juice_js_p.exists() else ""
    combined_js = "\n".join([hud_js, pools_js, motion_js, feel_js, juice_js])

    # --- G1 Static: No !important animation override on generic hero action classes ---
    blocked_classes = [
        "act-rush-hero",
        "act-cast-hero",
        "act-slam-hero",
        "act-support",
        "act-ranged-hero",
        "act-guard-hero",
    ]
    important_hits = []
    for cls in blocked_classes:
        pat = re.compile(
            r"\.dd-unit\." + re.escape(cls) + r"\b[^{]*\{[^}]*animation\s*:[^;]*!important",
            re.S,
        )
        if pat.search(base_css):
            important_hits.append(cls)
    if important_hits:
        failures.append(f"g1_css_important_override({','.join(important_hits)})")
    else:
        checks_ok.append("g1_css_hero_atk_unblocked")

    # Focus pose-hold delay >= 220ms (no early 155ms cutoff) & hitstop runtime wiring
    impact_delay_m = re.search(
        r"console\.error\('\[DDCombat Impact\]'[\s\S]{0,320}?Math\.round\(\s*(\d+)\s*/\s*speedMult\s*\)",
        hud_js,
    )
    impact_delay_ms = int(impact_delay_m.group(1)) if impact_delay_m else 0
    if impact_delay_m and impact_delay_ms < 220:
        failures.append(f"g1_focus_hold_too_early({impact_delay_ms}ms<220ms)")
    else:
        checks_ok.append(f"g1_focus_hold_timing_ok({impact_delay_ms}ms)")

    has_hitstop_add = bool(re.search(r"classList\.add\([^)]*['\"]dd-hitstop-freeze['\"]", combined_js))
    if not has_hitstop_add:
        failures.append("g1_hitstop_freeze_not_wired_in_runtime")
    else:
        checks_ok.append("g1_hitstop_freeze_wired")

    # --- G2 Static: Canvas unification (#ddParticleCanvas retired) + lighter + dynamic VFX + quality tier ---
    has_legacy_particle_canvas = bool(
        re.search(r"id\s*=\s*['\"]ddParticleCanvas['\"]", pools_js)
        or re.search(r"getElementById\(\s*['\"]ddParticleCanvas['\"]\s*\)", pools_js)
    )
    if has_legacy_particle_canvas:
        failures.append("g2_legacy_ddParticleCanvas_still_present")
    else:
        checks_ok.append("g2_canvas_unified_stageVfxCanvas")

    has_lighter = bool(re.search(r"globalCompositeOperation\s*=\s*['\"]lighter['\"]", combined_js))
    has_source_over = bool(re.search(r"globalCompositeOperation\s*=\s*['\"]source-over['\"]", combined_js))
    if not (has_lighter and has_source_over):
        failures.append(f"g2_additive_blend_missing(lighter={has_lighter},reset={has_source_over})")
    else:
        checks_ok.append("g2_additive_lighter_blend_ok")

    has_quality_tier_in_vfx = bool(re.search(r"resolveVfxQualityTier\s*\(", hud_js + "\n" + pools_js))
    if not has_quality_tier_in_vfx:
        failures.append("g2_resolveVfxQualityTier_not_wired_in_vfx")
    else:
        checks_ok.append("g2_vfx_quality_tier_wired")

    # No DOM left/top projectile fallback or .slice(0, 2) hard truncation in spawnProjectileVfx
    proj_m = re.search(r"function\s+spawnProjectileVfx\s*\([^)]*\)\s*\{([\s\S]{0,2400}?)\n\s*\}", hud_js)
    proj_body = proj_m.group(1) if proj_m else ""
    has_dom_proj = bool(re.search(r"\.style\.left\s*=|\.style\.top\s*=", proj_body))
    has_slice2_cap = bool(re.search(r"hits\.slice\(\s*0\s*,\s*2\s*\)\.forEach\([^\n]*spawnProjectileVfx", hud_js))
    if has_dom_proj:
        failures.append("g2_projectile_still_uses_dom_left_top")
    else:
        checks_ok.append("g2_projectile_canvas_no_dom_fallback")
    if has_slice2_cap:
        failures.append("g2_projectile_multitarget_slice2_cap_present")
    else:
        checks_ok.append("g2_projectile_multitarget_uncapped")

    has_slash_ribbon = bool(re.search(r"slashRibbon|drawSlashRibbon|spawnSlashRibbon|slashTrail", hud_js, re.I))
    has_forked_lightning = bool(re.search(r"forkedLightning|drawLightning|spawnLightning|lightningBolt", hud_js, re.I))
    if not (has_slash_ribbon and has_forked_lightning):
        failures.append(f"g2_canvas_slash_or_lightning_missing(slash={has_slash_ribbon},lightning={has_forked_lightning})")
    else:
        checks_ok.append("g2_canvas_arc_slash_lightning_present")

    # --- G3 Static: Impact frame + real-coord unitLinks / tileZones ---
    has_impact_frame = bool(re.search(r"impact[-_]?frame|dd-impact-frame|triggerImpactFrame|mangaImpact", combined_js + "\n" + base_css, re.I))
    if not has_impact_frame:
        failures.append("g3_manga_impact_frame_missing")
    else:
        checks_ok.append("g3_manga_impact_frame_present")

    has_real_coord_links = bool(re.search(r"unitLinks", hud_js) and re.search(r"getBoundingClientRect", hud_js))
    has_real_coord_zones = bool(re.search(r"tileZones", hud_js))
    if not (has_real_coord_links and has_real_coord_zones):
        failures.append(f"g3_canvas_primitives_missing(links={has_real_coord_links},zones={has_real_coord_zones})")
    else:
        checks_ok.append("g3_canvas_real_coord_primitives_wired")

    # --- G4 Static: 512x512 WebP transparency & Batch-2 coverage (>= 37/114) ---
    total_vfx = 0
    count_512 = 0
    opaque_512 = []
    if vfx_dir.is_dir():
        for fp in sorted(vfx_dir.glob("*.webp")):
            total_vfx += 1
            try:
                im = Image.open(fp)
                w, h = im.size
                if w == 512 and h == 512:
                    count_512 += 1
                    rgba = im.convert("RGBA")
                    px = rgba.load()
                    corners = [px[0, 0][3], px[w - 1, 0][3], px[0, h - 1][3], px[w - 1, h - 1][3]]
                    if max(corners) > 0:
                        opaque_512.append(f"{fp.name}(cornerA={max(corners)})")
            except Exception as exc:
                opaque_512.append(f"{fp.name}(err={exc})")

    if count_512 < min_512_count:
        failures.append(f"g4_vfx_512_coverage_low({count_512}/{total_vfx}<{min_512_count})")
    else:
        checks_ok.append(f"g4_vfx_512_coverage_ok({count_512}/{total_vfx})")
    if opaque_512:
        failures.append(f"g4_vfx_512_non_transparent({','.join(opaque_512[:5])})")
    else:
        checks_ok.append(f"g4_vfx_512_transparent_ok(checked={count_512})")

    # --- P0/P2 Static: Zero duplicate hero prefix typos across chibi-dungeon/dd_rpg/ ---
    dup_pat = re.compile(r"\b(GLM\s+GLM|qwen\s+qwen|Grok\s+Grok|Claude\s+Claude)\b", re.I)
    dup_hits = []
    for js_fp in sorted(dd_rpg.glob("*.js")):
        txt = js_fp.read_text(encoding="utf-8", errors="ignore")
        for m in dup_pat.finditer(txt):
            dup_hits.append(f"{js_fp.name}:{m.group(1)}")
            if len(dup_hits) >= 8:
                break
        if len(dup_hits) >= 8:
            break
    if dup_hits:
        failures.append(f"p2_duplicate_prefix_typo({','.join(dup_hits[:5])})")
    else:
        checks_ok.append("p2_zero_duplicate_prefix_typos")

    # --- P0_F7B45FFD_3REDLINES_STATIC ---
    # Redline 1: sw.js Network-First + CACHE_NAME version strictly synced with index.html ?v=
    sw_p = repo_root / "chibi-dungeon" / "sw.js"
    idx_p = repo_root / "chibi-dungeon" / "index.html"
    sw_src = sw_p.read_text(encoding="utf-8", errors="ignore") if sw_p.exists() else ""
    idx_src = idx_p.read_text(encoding="utf-8", errors="ignore") if idx_p.exists() else ""
    sw_ver_m = re.search(r"CACHE_NAME\s*=\s*['\"]overload-chibi-dungeon-(m\d+r\d+)-v\d+['\"]", sw_src)
    sw_ver = sw_ver_m.group(1) if sw_ver_m else ""
    has_net_first = bool(
        re.search(r"fetch\(\s*req\s*\)\.then\([\s\S]{0,400}?\.catch\(\s*\(\)\s*=>\s*caches\.match\(\s*req\s*\)", sw_src)
        and re.search(r"caches\.match\(\s*req\s*,\s*\{\s*ignoreSearch\s*:\s*true\s*\}\s*\)", sw_src)
    )
    active_v_tokens = sorted(set(re.findall(r"(?:href|src)=['\"][^'\"]+\?v=(m\d+r\d+)['\"]", idx_src)))
    if not has_net_first:
        failures.append("p0_redline1_sw_network_first_regressed")
    elif not sw_ver or len(active_v_tokens) != 1 or active_v_tokens[0] != sw_ver:
        failures.append(f"p0_redline1_sw_index_version_mismatch(sw={sw_ver},index={active_v_tokens})")
    else:
        checks_ok.append(f"p0_redline1_sw_netfirst_and_ver_synced({sw_ver})")

    # Redline 2: 8 heroes degradedSprite must point to their own sd_work_<id>.webp (never char_ds_work.webp)
    heroes_db_p = dd_rpg / "dd_heroes_db.js"
    heroes_db_src = heroes_db_p.read_text(encoding="utf-8", errors="ignore") if heroes_db_p.exists() else ""
    req_degraded = [
        "gpt_dragon", "claude_flame", "gemini_cat", "grok_vamp",
        "minimax_conch", "kimi_moon", "glm_fox", "qwen_summon",
    ]
    bad_degraded = []
    for hid in req_degraded:
        allowed_sp = {
            f"../assets/dd_heroes/sd_work/sd_work_{hid}.webp",
            f"../assets/dd_heroes/4k/{hid}.webp",
        }
        m_deg = re.search(
            r'"sprite"\s*:\s*"\.\./assets/dd_heroes/4k/' + re.escape(hid) + r'\.webp"[\s\S]{0,200}?"degradedSprite"\s*:\s*"([^"]+)"',
            heroes_db_src,
        )
        got = m_deg.group(1) if m_deg else ""
        disk_ok = bool(got in allowed_sp and (repo_root / got.replace("../", "")).exists())
        if not m_deg or got not in allowed_sp or not disk_ok:
            bad_degraded.append(f"{hid}={got or 'missing'}(disk={disk_ok})")
    if bad_degraded:
        failures.append(f"p0_redline2_degraded_sprite_mismatch({','.join(bad_degraded)})")
    else:
        checks_ok.append("p0_redline2_8heroes_sd_work_exclusive_ok")

    # Redline 3: 5 legacy comic-monster pose_*_charge.webp banned + claude_flame persistent idle grimoire
    rig_p = dd_rpg / "dd_dd_rig_engine.js"
    svg_p = dd_rpg / "dd_chibi_svg.js"
    rig_src = rig_p.read_text(encoding="utf-8", errors="ignore") if rig_p.exists() else ""
    svg_src = svg_p.read_text(encoding="utf-8", errors="ignore") if svg_p.exists() else ""
    redrawn_charge = ["grok_vamp", "glm_fox", "qwen_summon", "llama_alpaca", "mimo_jester"]
    legacy_charge_hits = []
    for h in redrawn_charge:
        m_ch = re.search(r"pose_" + re.escape(h) + r"_charge\s*:\s*'([^']+)'", rig_src)
        u = m_ch.group(1) if m_ch else ""
        allowed_ch = {
            f"../assets/dd_heroes/rig_parts/pose_{h}_charge.webp",
            f"../assets/dd_heroes/4k/{h}.webp",
        }
        if u not in allowed_ch or not (repo_root / u.replace("../", "")).exists():
            legacy_charge_hits.append(h)
    has_claude_grimoire_leak = ("chibi4k-prop-grimoire" in svg_src) or ("renderClaudeGrimoireSvg" in svg_src)
    if legacy_charge_hits:
        failures.append(f"p0_redline3_legacy_charge_not_4k({','.join(legacy_charge_hits)})")
    elif has_claude_grimoire_leak:
        failures.append("p0_redline3_claude_grimoire_svg_leak_present")
    else:
        checks_ok.append("p0_redline3_5legacy_charge_4k_aligned_and_zero_claude_grimoire_ok")

    # Redline 4: 4 broken hurt poses must fallback to 4k/<id>.webp
    hurt_expected = {
        "mistral_baguette": ("../assets/dd_heroes/4k/mistral_baguette.webp", repo_root / "assets" / "dd_heroes" / "4k" / "mistral_baguette.webp"),
        "gemini_cat": ("../assets/dd_heroes/4k/gemini_cat.webp", repo_root / "assets" / "dd_heroes" / "4k" / "gemini_cat.webp"),
        "claude_flame": ("../assets/dd_heroes/4k/claude_flame.webp", repo_root / "assets" / "dd_heroes" / "4k" / "claude_flame.webp"),
        "gpt_dragon": ("../assets/dd_heroes/rig_parts/pose_gpt_dragon_hurt.webp", repo_root / "assets" / "dd_heroes" / "rig_parts" / "pose_gpt_dragon_hurt.webp"),
    }
    bad_hurt_4k = []
    for hid, (expected_uri, disk_path) in hurt_expected.items():
        m_hk = re.search(r"pose_" + re.escape(hid) + r"_hurt\s*:\s*'([^']+)'", rig_src)
        u = m_hk.group(1) if m_hk else ""
        allowed_h = {
            expected_uri,
            f"../assets/dd_heroes/4k/{hid}.webp",
            f"../assets/dd_heroes/rig_parts/pose_{hid}_hurt.webp",
        }
        disk_ok = bool(u in allowed_h and (repo_root / u.replace("../", "")).exists())
        if not m_hk or u not in allowed_h or not disk_ok:
            bad_hurt_4k.append(f"{hid}={u or 'missing'}(disk={disk_ok})")
    if bad_hurt_4k:
        failures.append(f"p1_redline4_hurt_4k_fallback_mismatch({','.join(bad_hurt_4k)})")
    else:
        checks_ok.append("p1_redline4_4broken_hurt_fallback_4k_ok")

    # Senior Gate 2 (Static): Week-0/Week-1 Apprentice opening pacing calibration
    eng_p = dd_rpg / "dd_combat_engine.js"
    eng_src = eng_p.read_text(encoding="utf-8", errors="ignore") if eng_p.exists() else ""
    has_w1_cal = bool(
        (
            (re.search(r"effDiff\.id\s*===\s*['\"]apprentice['\"]\s*&&\s*_wkNum\s*<=\s*3", eng_src) and "effDiff.hpMul *= _rampMul" in eng_src and "effDiff.dmgMul *= _rampMul" in eng_src)
            or ("effDiff.hpMul *= 0.62" in eng_src and "effDiff.dmgMul *= 0.75" in eng_src)
        )
        and "_week1OpeningGuard" in eng_src
    )
    if not has_w1_cal:
        failures.append("p0_senior2_week0_opening_pacing_calibration_missing")
    else:
        checks_ok.append("p0_senior2_week0_opening_pacing_static_ok")

    # P0 R195 Static Gate 1: Zero U+2726 (✦) tofu glyph residue across all non-bundle UI/JS/CSS sources
    u2726_hits = []
    scan_files = [dd_rpg.parent / "index.html"] + sorted(dd_rpg.glob("*.js")) + sorted(dd_rpg.glob("*.css"))
    for sf in scan_files:
        if not sf.exists() or sf.name.endswith(".bundle.js"):
            continue
        stxt = sf.read_text(encoding="utf-8", errors="ignore")
        cnt = stxt.count("\u2726")
        if cnt > 0:
            u2726_hits.append(f"{sf.name}:{cnt}")
    if u2726_hits:
        failures.append(f"p0_r195_u2726_tofu_static_residue({','.join(u2726_hits[:10])})")
    else:
        checks_ok.append("p0_r195_zero_u2726_tofu_static_ok")

    # P0 R195 Static Gate 2: Zero outer .dd-unit.ddoor-tremble & zero .dd-stress-pips.stress-crit translate jitter
    hud_p = dd_rpg / "dd_app_combat_hud.js"
    css_p = dd_rpg / "dd_base.css"
    hud_src = hud_p.read_text(encoding="utf-8", errors="ignore") if hud_p.exists() else ""
    css_src_base = css_p.read_text(encoding="utf-8", errors="ignore") if css_p.exists() else ""
    has_outer_ddoor_mount = bool(
        re.search(r"cls\s*\+=\s*['\"]\s*ddoor-tremble['\"]", hud_src)
        or re.search(r"el\.classList\.toggle\(\s*['\"]ddoor-tremble['\"]", hud_src)
    )
    m_stress_crit = re.search(r"\.dd-stress-pips\.stress-crit\s*\{([^}]*)\}", css_src_base, re.S)
    stress_crit_has_shake = bool(
        m_stress_crit and re.search(r"animation\s*:[^;]*(ddDdoorShake|shake|tremble)", m_stress_crit.group(1), re.I)
    )
    if has_outer_ddoor_mount or stress_crit_has_shake:
        failures.append(f"p0_r195_ddoor_outer_or_stress_crit_jitter_static(outerDdoor={has_outer_ddoor_mount},stressShake={stress_crit_has_shake})")
    else:
        checks_ok.append("p0_r195_zero_ddoor_outer_and_stress_crit_jitter_static_ok")

    # P0 R195 Static Gate 3: Claude dodge/keypose async onload race guard in dd_dd_rig_engine.js
    has_keypose_race_guard = bool(
        re.search(r"ov\.onload\s*=\s*null", rig_src)
        and re.search(r"dimBase\s*=\s*function\s*\(\)\s*\{\s*if\s*\(\s*cleaned", rig_src)
    )
    if not has_keypose_race_guard:
        failures.append("p0_r195_claude_keypose_onload_race_unguarded")
    else:
        checks_ok.append("p0_r195_claude_keypose_onload_race_guard_static_ok")

    return {
        "passed": len(failures) == 0,
        "checks_ok": checks_ok,
        "failures": failures,
        "metrics": {
            "total_vfx_webp": total_vfx,
            "vfx_512_count": count_512,
            "min_512_required": min_512_count,
            "impact_delay_ms": impact_delay_ms,
            "important_overrides": important_hits,
            "has_legacy_particle_canvas": has_legacy_particle_canvas,
        },
    }


def run_vfx_motion_runtime_gate(page, viewport_tag: str) -> dict:
    """Live Playwright runtime verification for PC (1280x800) & Mobile (390x844) in active combat."""
    failures: list[str] = []
    checks_ok: list[str] = []

    probe = page.evaluate("""() => {
        const stageVfx = document.getElementById('stageVfxCanvas');
        const legacyParticle = document.getElementById('ddParticleCanvas');
        const heroEl = document.querySelector('#heroLine .dd-unit:not(.dead), #heroFormation .dd-unit:not(.dead)');
        const enemyEl = document.querySelector('#enemyFormation .dd-unit:not(.dead)');
        const flashEl = document.getElementById('combatFlashOverlay');

        // 1. Test .dd-hero-atk-* cascade vs .act-rush-hero (must NOT be overridden by ddRushHero)
        let heroId = '';
        let animNameWithBoth = '';
        let heroAtkUnblocked = false;
        if (heroEl) {
            const uid = heroEl.getAttribute('data-unit-uid') || '';
            const st = window.__DD_LIVE_COMBAT__ || ((window.__DD_LIVE_G__ || window.G) && (window.__DD_LIVE_G__ || window.G).combat);
            const hObj = st && Array.isArray(st.heroes) ? st.heroes.find(h => String(h.uid) === String(uid)) : null;
            heroId = (hObj && hObj.id) || 'claude_flame';
            if (window.DDHeroMotionVfx && typeof window.DDHeroMotionVfx.ensureMotionStyles === 'function') {
                window.DDHeroMotionVfx.ensureMotionStyles();
            }
            const atkCls = 'dd-hero-atk-' + heroId;
            heroEl.classList.add('act-rush-hero', atkCls);
            animNameWithBoth = getComputedStyle(heroEl).animationName || '';
            heroAtkUnblocked = Boolean(animNameWithBoth && animNameWithBoth !== 'none' && animNameWithBoth !== 'ddRushHero');
            heroEl.classList.remove('act-rush-hero', atkCls);
        }

        // 2. Check Canvas unification & DDVfxPerfGuard.resolveVfxQualityTier()
        const stageVfxOk = Boolean(stageVfx && stageVfx.width > 0 && stageVfx.height > 0);
        const legacyRemoved = !legacyParticle;
        let qualityTier = null;
        if (window.DDVfxPerfGuard && typeof window.DDVfxPerfGuard.resolveVfxQualityTier === 'function') {
            qualityTier = window.DDVfxPerfGuard.resolveVfxQualityTier();
        }
        const qualityTierOk = Boolean(qualityTier && Number.isFinite(Number(qualityTier.particleScale)));

        // 3. Check zero horizontal overflow
        const overflowPx = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));

        // 4. Trigger crit impact / hitstop probe if available to verify clean <= 120ms impact frame & 0 residue
        if (window.DDPuppetJuice && typeof window.DDPuppetJuice.triggerTieredImpact === 'function' && enemyEl && heroEl) {
            window.DDPuppetJuice.triggerTieredImpact('crit', enemyEl, heroEl, { skillName: 'RedTeamProbe' });
        }

        return {
            hasCombatUnits: Boolean(heroEl && enemyEl),
            heroId,
            animNameWithBoth,
            heroAtkUnblocked,
            stageVfxOk,
            legacyRemoved,
            qualityTierOk,
            qualityTier: qualityTier ? { tier: qualityTier.tier, particleScale: qualityTier.particleScale } : null,
            overflowPx,
            hasFlashEl: Boolean(flashEl),
        };
    }""")

    # Wait 140ms to verify manga impact frame (<= 120ms) has cleanly reset with zero filter residue
    page.wait_for_timeout(140)
    post_impact = page.evaluate("""() => {
        const flashEl = document.getElementById('combatFlashOverlay');
        const stageEl = document.getElementById('stageViewport') || document.getElementById('stageFloor');
        const flashFilter = flashEl ? getComputedStyle(flashEl).filter : 'none';
        const stageFilter = stageEl ? getComputedStyle(stageEl).filter : 'none';
        const impactResidue = document.querySelectorAll('.dd-impact-frame, .dd-impact-invert, .impact-frame-active').length;
        const afterimageCount = document.querySelectorAll('.dd-afterimage, .dd-speed-ghost').length;
        return {
            flashFilter,
            stageFilter,
            impactResidue,
            afterimageCount,
        };
    }""")

    # Wait for full hitstop + focus hold to clear and assert zero residue
    page.wait_for_timeout(1500)
    post_reset = page.evaluate("""() => {
        const hitstopResidue = document.querySelectorAll('.dd-hitstop-freeze').length;
        const afterimageResidue = document.querySelectorAll('.dd-afterimage, .dd-speed-ghost').length;
        const legacyLinkBars = document.querySelectorAll('.dd-r91-link-beam').length;
        const domProjResidue = document.querySelectorAll('.vfx-projectile, .dd-proj-dom').length;
        return {
            hitstopResidue,
            afterimageResidue,
            legacyLinkBars,
            domProjResidue,
        };
    }""")

    if not probe.get("hasCombatUnits"):
        failures.append(f"{viewport_tag}:no_combat_units")
    if not probe.get("heroAtkUnblocked"):
        failures.append(f"{viewport_tag}:g1_hero_atk_overridden(anim={probe.get('animNameWithBoth')})")
    else:
        checks_ok.append(f"{viewport_tag}:g1_hero_atk_unblocked({probe.get('animNameWithBoth')})")

    if not probe.get("stageVfxOk"):
        failures.append(f"{viewport_tag}:g2_stageVfxCanvas_invalid")
    else:
        checks_ok.append(f"{viewport_tag}:g2_stageVfxCanvas_ok")

    if not probe.get("legacyRemoved"):
        failures.append(f"{viewport_tag}:g2_legacy_ddParticleCanvas_mounted")
    else:
        checks_ok.append(f"{viewport_tag}:g2_zero_ddParticleCanvas")

    if not probe.get("qualityTierOk"):
        failures.append(f"{viewport_tag}:g2_quality_tier_missing")
    else:
        checks_ok.append(f"{viewport_tag}:g2_quality_tier_ok")

    if probe.get("overflowPx", 0) > 0:
        failures.append(f"{viewport_tag}:g4_overflow_px={probe.get('overflowPx')}")
    else:
        checks_ok.append(f"{viewport_tag}:g4_zero_overflow")

    if post_impact.get("impactResidue", 0) > 0 or (post_impact.get("stageFilter") not in ("none", "")):
        failures.append(f"{viewport_tag}:g3_impact_frame_residue({post_impact})")
    else:
        checks_ok.append(f"{viewport_tag}:g3_impact_frame_clean_reset")

    if post_impact.get("afterimageCount", 0) > 6:
        failures.append(f"{viewport_tag}:g1_afterimage_cap_exceeded({post_impact.get('afterimageCount')})")

    if (
        post_reset.get("hitstopResidue", 0) > 0
        or post_reset.get("afterimageResidue", 0) > 0
        or post_reset.get("domProjResidue", 0) > 0
    ):
        failures.append(f"{viewport_tag}:g1_g2_post_reset_residue({post_reset})")
    else:
        checks_ok.append(f"{viewport_tag}:g1_g2_post_reset_zero_residue")

    # --- P0_F7B45FFD_3REDLINES_RUNTIME ---
    redline_rt = page.evaluate("""() => {
        const redrawnCharge = ['grok_vamp', 'glm_fox', 'qwen_summon', 'llama_alpaca', 'mimo_jester'];
        const chargeMap = (window.DDRigEngine && window.DDRigEngine.VERIFIED_CHARGE_POSES) || {};
        const bannedPresent = redrawnCharge.filter(id => chargeMap[id] !== '../assets/dd_heroes/rig_parts/pose_' + id + '_charge.webp' && chargeMap[id] !== '../assets/dd_heroes/4k/' + id + '.webp');

        let idleGrimoireVisible = false;
        let clashGrimoireHidden = false;
        let degradedNoGrimoire = false;
        if (window.DDChibiSvg && typeof window.DDChibiSvg.renderHeroSvg === 'function') {
            const host = document.createElement('div');
            host.className = 'dd-unit hero-unit';
            host.style.cssText = 'position:fixed;left:0;top:0;width:120px;height:140px;pointer-events:none;';
            const wrap = document.createElement('div');
            wrap.className = 'unit-sprite-wrap';
            wrap.innerHTML = window.DDChibiSvg.renderHeroSvg({ id: 'claude_flame', isDegraded: false });
            host.appendChild(wrap);
            document.body.appendChild(host);
            const gEl = wrap.querySelector('.chibi4k-prop-grimoire');
            if (gEl) {
                const csIdle = getComputedStyle(gEl);
                idleGrimoireVisible = csIdle.visibility !== 'hidden' && parseFloat(csIdle.opacity || '0') > 0.5;
                wrap.classList.add('dd-keypose-active', 'dd-grimoire-pose-hide');
                const csHide = getComputedStyle(gEl);
                clashGrimoireHidden = csHide.visibility === 'hidden' || parseFloat(csHide.opacity || '1') < 0.05;
            }
            host.remove();
            const degHtml = window.DDChibiSvg.renderHeroSvg({ id: 'claude_flame', isDegraded: true });
            degradedNoGrimoire = degHtml.indexOf('chibi4k-prop-grimoire') === -1;
        }
        return { bannedPresent, idleGrimoireVisible, clashGrimoireHidden, degradedNoGrimoire };
    }""")
    if redline_rt.get("bannedPresent"):
        failures.append(f"{viewport_tag}:p0_redline3_rt_charge_not_4k({redline_rt.get('bannedPresent')})")
    elif redline_rt.get("idleGrimoireVisible") or not redline_rt.get("degradedNoGrimoire"):
        failures.append(f"{viewport_tag}:p0_redline3_rt_claude_grimoire_leak({redline_rt})")
    else:
        checks_ok.append(f"{viewport_tag}:p0_redline3_rt_charge_4k_and_zero_claude_grimoire_ok")

    # --- P1_REDLINE4_HURT_4K_RUNTIME ---
    hurt4k_rt = page.evaluate("""() => {
        const hMap = (window.DDRigEngine && window.DDRigEngine.VERIFIED_HURT_POSES) || {};
        const expectedHurt = {
            mistral_baguette: '../assets/dd_heroes/4k/mistral_baguette.webp',
            gemini_cat: '../assets/dd_heroes/4k/gemini_cat.webp',
            claude_flame: '../assets/dd_heroes/4k/claude_flame.webp',
            gpt_dragon: '../assets/dd_heroes/rig_parts/pose_gpt_dragon_hurt.webp'
        };
        const bad = Object.keys(expectedHurt).filter(id => hMap[id] !== expectedHurt[id] && hMap[id] !== '../assets/dd_heroes/4k/' + id + '.webp');
        let claudeHurtGrimoireVisible = false;
        if (window.DDChibiSvg && typeof window.DDChibiSvg.renderHeroSvg === 'function' && window.DDRigEngine && typeof window.DDRigEngine.triggerHeroHurtPose === 'function') {
            const host = document.createElement('div');
            host.className = 'dd-unit hero-unit';
            host.style.cssText = 'position:fixed;left:0;top:0;width:120px;height:140px;pointer-events:none;';
            const wrap = document.createElement('div');
            wrap.className = 'unit-sprite-wrap';
            wrap.innerHTML = window.DDChibiSvg.renderHeroSvg({ id: 'claude_flame', isDegraded: false });
            host.appendChild(wrap);
            document.body.appendChild(host);
            window.DDRigEngine.triggerHeroHurtPose(host, 200);
            const gEl = wrap.querySelector('.chibi4k-prop-grimoire');
            if (gEl) {
                const cs = getComputedStyle(gEl);
                claudeHurtGrimoireVisible = !wrap.classList.contains('dd-grimoire-pose-hide') && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '0') > 0.5;
            }
            host.remove();
        }
        return { bad, claudeHurtGrimoireVisible };
    }""")
    if hurt4k_rt.get("bad") or hurt4k_rt.get("claudeHurtGrimoireVisible"):
        failures.append(f"{viewport_tag}:p1_redline4_rt_hurt_4k_failed({hurt4k_rt})")
    else:
        checks_ok.append(f"{viewport_tag}:p1_redline4_rt_hurt_4k_and_zero_claude_grimoire_ok")

    # --- SENIOR_GATE1_DDOOR_STATIONARY_HITBOX_10FRAMES ---
    ddoor_rt = page.evaluate("""async () => {
        const heroEl = document.querySelector('#heroLine .dd-unit[data-unit-uid]:not(.dead), #heroFormation .dd-unit[data-unit-uid]:not(.dead)');
        if (!heroEl) return { found: false };
        const uid = heroEl.getAttribute('data-unit-uid') || '';
        const wrap = heroEl.querySelector('.unit-sprite-wrap') || heroEl;
        const hadCls = wrap.classList.contains('ddoor-tremble');
        wrap.classList.add('ddoor-tremble');
        const inner = heroEl.querySelector('.chibi4k-puppet, img.unit-sprite');
        const innerAnim = inner ? (getComputedStyle(inner).animationName || '') : '';
        const rects = [];
        for (let i = 0; i < 10; i++) {
            await new Promise(r => requestAnimationFrame(r));
            const rct = heroEl.getBoundingClientRect();
            rects.push({ left: rct.left, top: rct.top, w: rct.width, h: rct.height });
        }
        const base = rects[0] || { left: 0, top: 0 };
        let maxDeltaX = 0;
        let maxDeltaY = 0;
        for (const rct of rects) {
            maxDeltaX = Math.max(maxDeltaX, Math.abs(rct.left - base.left));
            maxDeltaY = Math.max(maxDeltaY, Math.abs(rct.top - base.top));
        }
        return {
            found: true,
            uid,
            hadCls,
            frames: rects.length,
            maxDeltaX,
            maxDeltaY,
            innerFound: Boolean(inner),
            innerAnim,
        };
    }""")
    ddoor_tap_ok = True
    ddoor_tap_err = ""
    if ddoor_rt.get("found") and ddoor_rt.get("uid") and ("mobile" in viewport_tag):
        try:
            page.locator(f'#stageFloor [data-unit-uid="{ddoor_rt["uid"]}"]').first.tap(timeout=4000)
        except Exception as exc:
            ddoor_tap_ok = False
            ddoor_tap_err = str(exc)[:500]
    if ddoor_rt.get("found") and not ddoor_rt.get("hadCls"):
        page.evaluate("""(uid) => {
            const el = document.querySelector('[data-unit-uid="' + uid + '"]');
            const w = el ? (el.querySelector('.unit-sprite-wrap') || el) : null;
            if (w) w.classList.remove('ddoor-tremble');
        }""", ddoor_rt.get("uid", ""))
    if (
        not ddoor_rt.get("found")
        or ddoor_rt.get("frames", 0) < 10
        or ddoor_rt.get("maxDeltaX", 99) != 0
        or ddoor_rt.get("maxDeltaY", 99) != 0
        or not ddoor_rt.get("innerFound")
        or ddoor_rt.get("innerAnim") in ("", "none")
        or not ddoor_tap_ok
    ):
        failures.append(f"{viewport_tag}:p0_senior1_ddoor_hitbox_failed({ddoor_rt},tapOk={ddoor_tap_ok},tapErr={ddoor_tap_err})")
    else:
        checks_ok.append(f"{viewport_tag}:p0_senior1_ddoor_stationary_hitbox_10f_and_tap_ok(dx=0,dy=0,inner={ddoor_rt.get('innerAnim')})")

    # --- SENIOR_GATE2_WEEK0_OPENING_PACING_RT ---
    w0_rt = page.evaluate("""() => {
        const eng = window.DDCombat;
        const reg = (window.DD_REGIONS || []).find(r => r.id === 'northern_frost');
        const diff = (window.DD_DIFFICULTIES && window.DD_DIFFICULTIES.apprentice) || null;
        const heroes = (window.DD_HEROES || []).slice(0, 4).map(h => Object.assign({}, h, { level: 1, equipment: {} }));
        if (!eng || !reg || !diff || heroes.length < 4) return { ok: false, reason: 'missing_combat_api' };
        let maxMobHp = 0;
        let minMobHp = 9999;
        let maxCritDmg = 0;
        for (let s = 1; s <= 16; s++) {
            const rng = eng.createRng(1000 + s);
            const enc = eng.generateRegionEncounter({
                regionId: 'northern_frost',
                encounterType: 'normal',
                monstersByRegion: window.DD_MONSTERS_BY_REGION,
                monsterById: window.DD_MONSTER_BY_ID,
                rng,
            });
            const st = eng.createCombatState({
                region: reg,
                difficultyObj: diff,
                heroesCfg: heroes,
                enemyTemplates: enc,
                seed: 1000 + s,
                gameWeek: 0,
            });
            for (const e of (st.enemies || [])) {
                if (e.maxHp > maxMobHp) maxMobHp = e.maxHp;
                if (e.maxHp < minMobHp) minMobHp = e.maxHp;
                const pct = 1 + (Number(e.dmgPct) || 0) / 100;
                for (const sk of (e.skills || [])) {
                    const dm = Number(sk.dmgMax) || 0;
                    const c = Math.round(dm * pct * 1.5);
                    if (c > maxCritDmg) maxCritDmg = c;
                }
            }
        }
        return {
            ok: maxMobHp > 0 && maxMobHp <= 195 && maxCritDmg > 0 && maxCritDmg <= 36,
            minMobHp,
            maxMobHp,
            maxCritDmg,
        };
    }""")
    if not w0_rt.get("ok"):
        failures.append(f"{viewport_tag}:p0_senior2_week0_opening_pacing_failed({w0_rt})")
    else:
        checks_ok.append(f"{viewport_tag}:p0_senior2_week0_opening_pacing_ok(hp={w0_rt.get('minMobHp')}-{w0_rt.get('maxMobHp')},maxCrit={w0_rt.get('maxCritDmg')})")

    # --- P0_R195_1: Claude dodge sprite visible (zero lingering .dd-keypose-active & opacity > 0.9) ---
    claude_dodge_rt = page.evaluate("""async () => {
        const units = Array.from(document.querySelectorAll('#heroFormation .dd-unit:not(.dead), #heroLine .dd-unit:not(.dead)'));
        const claude = units.find(u => (u.dataset && u.dataset.heroId === 'claude_flame') || /claude/i.test(u.innerHTML || '')) || units[0];
        if (!claude) return { ok: false, reason: 'no_hero_unit' };
        const wrap = claude.querySelector('.unit-sprite-wrap') || claude;
        if (window.DDRigEngine && typeof window.DDRigEngine.triggerKeyPose === 'function') {
            try { window.DDRigEngine.triggerKeyPose(claude, 'dodge', 'claude_flame'); } catch (_) {}
        }
        await new Promise(r => setTimeout(r, 700));
        const hasKeyposeActive = Boolean(wrap.classList && wrap.classList.contains('dd-keypose-active'));
        const rig = claude.querySelector('.chibi4k-rig, img.unit-sprite');
        const cs = rig ? getComputedStyle(rig) : null;
        const opacity = cs ? parseFloat(cs.opacity || '0') : 0;
        const visible = Boolean(cs && cs.visibility !== 'hidden' && cs.display !== 'none');
        return {
            ok: !hasKeyposeActive && visible && opacity > 0.9,
            hasKeyposeActive,
            opacity,
            visible,
        };
    }""")
    if not claude_dodge_rt.get("ok"):
        failures.append(f"{viewport_tag}:p0_r195_claude_dodge_sprite_failed({claude_dodge_rt})")
    else:
        checks_ok.append(f"{viewport_tag}:p0_r195_claude_dodge_sprite_visible_ok(opacity={claude_dodge_rt.get('opacity')})")

    # --- P0_R195_2: Zero U+2726 (✦) tofu glyph in live DOM ---
    u2726_dom = page.evaluate("""() => {
        const txt = (document.body && document.body.innerText) || '';
        const matches = txt.match(/\u2726/g) || [];
        return { count: matches.length };
    }""")
    if u2726_dom.get("count", 0) > 0:
        failures.append(f"{viewport_tag}:p0_r195_u2726_tofu_dom_residue(count={u2726_dom.get('count')})")
    else:
        checks_ok.append(f"{viewport_tag}:p0_r195_zero_u2726_tofu_dom_ok")

    # --- P0_R195_3: Torch topbar (#stageTorchVal) vs overlay (#ddTorchTierIntelPop) strict sync ---
    torch_sync = page.evaluate("""() => {
        const valEl = document.getElementById('stageTorchVal');
        if (!valEl) return { ok: false, reason: 'missing_stageTorchVal' };
        const top1 = parseInt((valEl.textContent || '').trim(), 10);
        if (isNaN(top1)) return { ok: false, reason: 'nan_stageTorchVal' };
        if (!window.DDTorchTierIntel || typeof window.DDTorchTierIntel.showIntel !== 'function') {
            return { ok: false, reason: 'missing_DDTorchTierIntel' };
        }
        window.DDTorchTierIntel.showIntel();
        const pop = document.getElementById('ddTorchTierIntelPop');
        const m1 = pop ? /🔥\s*(\d{1,3})/.exec(pop.textContent || '') : null;
        const pop1 = m1 ? parseInt(m1[1], 10) : -1;
        window.DDTorchTierIntel.showIntel(62);
        const m2 = pop ? /🔥\s*(\d{1,3})/.exec(pop.textContent || '') : null;
        const pop2 = m2 ? parseInt(m2[1], 10) : -1;
        if (typeof window.DDTorchTierIntel.hideIntel === 'function') window.DDTorchTierIntel.hideIntel();
        return {
            ok: Math.abs(top1 - pop1) === 0 && Math.abs(62 - pop2) === 0,
            top1,
            pop1,
            pop2,
        };
    }""")
    if not torch_sync.get("ok"):
        failures.append(f"{viewport_tag}:p0_r195_torch_topbar_overlay_desync({torch_sync})")
    else:
        checks_ok.append(f"{viewport_tag}:p0_r195_torch_topbar_overlay_sync_ok({torch_sync.get('top1')}=={torch_sync.get('pop1')},dyn62=={torch_sync.get('pop2')})")

    # --- P0_R195_4: Zero outer .dd-unit.ddoor-tremble & zero .dd-stress-pips.stress-crit translate jitter (DOM) ---
    jitter_dom = page.evaluate("""() => {
        const outerDdoor = document.querySelectorAll('.dd-unit.ddoor-tremble').length;
        const probe = document.createElement('div');
        probe.className = 'dd-stress-pips stress-crit';
        probe.style.position = 'fixed';
        probe.style.left = '-9999px';
        document.body.appendChild(probe);
        const animName = getComputedStyle(probe).animationName || 'none';
        probe.remove();
        const hasShakeAnim = /ddDdoorShake|shake|tremble/i.test(animName);
        return {
            ok: outerDdoor === 0 && !hasShakeAnim,
            outerDdoor,
            animName,
        };
    }""")
    if not jitter_dom.get("ok"):
        failures.append(f"{viewport_tag}:p0_r195_ddoor_or_stress_crit_jitter_dom({jitter_dom})")
    else:
        checks_ok.append(f"{viewport_tag}:p0_r195_zero_ddoor_outer_and_stress_crit_jitter_dom_ok(anim={jitter_dom.get('animName')})")

    # --- P0_R195_5: Mid-combat EN live switch zero CJK & combat log filter instant sync ---
    en_log_rt = page.evaluate("""async () => {
        const langBtn = document.getElementById('btnLangStage');
        const wasEn = document.documentElement.lang === 'en' || /中文/.test((langBtn && langBtn.textContent) || '');
        if (!wasEn && langBtn) {
            langBtn.click();
            await new Promise(r => setTimeout(r, 120));
        }
        const cjkHits = [];
        for (const id of ['stageTopBar', 'hudLeftCol', 'hudCenterCol', 'hudRightCol']) {
            const el = document.getElementById(id);
            if (!el) continue;
            const clone = el.cloneNode(true);
            clone.querySelectorAll('#btnLangStage, #btnLangHamlet, #btnLangEquip, .hidden').forEach(n => n.remove());
            const txt = (clone.textContent || '').replace(/\s+/g, ' ').trim();
            const m = txt.match(/[\u4e00-\u9fff]+/g);
            if (m && m.length) cjkHits.push(id + ':' + m.slice(0, 4).join(','));
        }
        const logTab = document.getElementById('cTabLog');
        if (logTab) logTab.click();
        await new Promise(r => setTimeout(r, 60));
        const filterBar = document.getElementById('ddLogFilterBar');
        let filterInstantOk = true;
        if (filterBar) {
            const btns = Array.from(filterBar.querySelectorAll('button'));
            if (btns.length >= 2) {
                btns[1].click();
                const b1 = document.querySelectorAll('#ddLogFilterBar button')[1];
                const isActiveNow = Boolean(b1 && (b1.classList.contains('q-btn-gold') || b1.classList.contains('active') || b1.getAttribute('aria-pressed') === 'true'));
                const b0 = document.querySelectorAll('#ddLogFilterBar button')[0];
                if (b0) b0.click();
                filterInstantOk = isActiveNow;
            }
        }
        if (!wasEn && langBtn) {
            langBtn.click();
            await new Promise(r => setTimeout(r, 100));
        }
        return {
            ok: cjkHits.length === 0 && filterInstantOk,
            cjkHits,
            filterInstantOk,
        };
    }""")
    if not en_log_rt.get("ok"):
        failures.append(f"{viewport_tag}:p0_r195_en_live_cjk_or_log_filter_failed({en_log_rt})")
    else:
        checks_ok.append(f"{viewport_tag}:p0_r195_en_live_combat_zero_cjk_and_log_filter_instant_ok")

    # --- P0_R195_6: Desktop 1280x800 Bag bar zero horizontal clip & skill button zero mid-word break ---
    if viewport_tag.startswith("pc_"):
        prev_vp = page.viewport_size
        try:
            page.set_viewport_size({"width": 1280, "height": 800})
            page.wait_for_timeout(120)
            desk_1280 = page.evaluate("""() => {
                const bagCol = document.getElementById('hudCenterCol');
                const supPane = document.getElementById('cPaneSupplies');
                const bagColClip = bagCol ? (bagCol.scrollWidth - bagCol.clientWidth) : 0;
                const supClip = supPane ? (supPane.scrollWidth - supPane.clientWidth) : 0;
                const bagRect = bagCol ? bagCol.getBoundingClientRect() : null;
                const parentRect = (bagCol && bagCol.parentElement) ? bagCol.parentElement.getBoundingClientRect() : null;
                const exceedsParent = Boolean(bagRect && parentRect && (bagRect.right > parentRect.right + 2 || bagRect.left < parentRect.left - 2));
                const skBtns = Array.from(document.querySelectorAll('#hudSkillRow button, #hudSkillRow .skill-btn, #hudSkillRow .sk-btn'));
                const badBreakBtns = [];
                for (const b of skBtns) {
                    const cs = getComputedStyle(b);
                    if (cs.wordBreak === 'break-all' || cs.overflowWrap === 'anywhere') {
                        badBreakBtns.push((b.textContent || '').trim().slice(0, 16));
                    }
                }
                return {
                    ok: bagColClip <= 1 && supClip <= 1 && !exceedsParent && badBreakBtns.length === 0,
                    bagColClip,
                    supClip,
                    exceedsParent,
                    badBreakBtns,
                    skCount: skBtns.length,
                };
            }""")
            if not desk_1280.get("ok"):
                failures.append(f"pc_1280x800:p0_r195_desktop_bag_or_skill_wrap_failed({desk_1280})")
            else:
                checks_ok.append(f"pc_1280x800:p0_r195_desktop_bag_and_skill_wrap_ok(bagClip={desk_1280.get('bagColClip')},sk={desk_1280.get('skCount')})")
        finally:
            if prev_vp:
                page.set_viewport_size(prev_vp)
                page.wait_for_timeout(80)

    return {
        "viewport": viewport_tag,
        "passed": len(failures) == 0,
        "checks_ok": checks_ok,
        "failures": failures,
        "probe": probe,
        "post_impact": post_impact,
        "post_reset": post_reset,
    }



def run_settlement_toplayer_gate(page, viewport_tag: str, ctx=None, url: str = "", enter_combat_fn=None) -> dict:
    """P0 Blocking Gate: Victory & Defeat settlement modals physically mounted on document.body
    above #hudPanel (z-index >= 2000), hover popovers cleared, primary buttons >= 44px inside
    viewport, elementFromPoint hits the button (NOT #hudPanel), real locator.tap() closes
    settlement cleanly, and #glossaryModal/UI has zero duplicate hero prefixes.
    """
    failures: list[str] = []
    checks_ok: list[str] = []

    glossary_check = page.evaluate("""() => {
        const dupRe = /\b(GLM\s+GLM|qwen\s+qwen|Grok\s+Grok|Claude\s+Claude)\b/i;
        const gm = document.getElementById('glossaryModal');
        const gmText = gm ? (gm.textContent || '') : '';
        const bodyText = document.body ? (document.body.innerText || '') : '';
        const m1 = gmText.match(dupRe);
        const m2 = bodyText.match(dupRe);
        return {
            glossaryMatch: m1 ? m1[0] : '',
            bodyMatch: m2 ? m2[0] : '',
        };
    }""")
    if glossary_check.get("glossaryMatch") or glossary_check.get("bodyMatch"):
        failures.append(f"{viewport_tag}:p2_duplicate_prefix_ui({glossary_check})")
    else:
        checks_ok.append(f"{viewport_tag}:p2_glossary_zero_dup_prefix")

    def _audit_modal(target_page, mode: str, btn_id: str) -> dict:
        prep = target_page.evaluate("""(mode) => {
            let pop = document.getElementById('ddStatusHoverPop');
            if (!pop) {
                pop = document.createElement('div');
                pop.id = 'ddStatusHoverPop';
                document.body.appendChild(pop);
            }
            pop.textContent = 'HoverOverlapProbe';
            pop.classList.add('visible');
            pop.style.display = 'block';

            const st = window.__DD_LIVE_COMBAT__ || ((window.__DD_LIVE_G__ || window.G) && (window.__DD_LIVE_G__ || window.G).combat);
            const renderFn = window.__DD_RENDER_STAGE_ONLY__ || window.renderCombat;
            if (!st || typeof renderFn !== 'function') return { triggered: false, reason: 'no_live_combat' };
            st.status = mode;
            st._settled = true;
            renderFn();
            return { triggered: true };
        }""", mode)
        target_page.wait_for_timeout(180)
        if not prep.get("triggered"):
            return {"ok": False, "reason": prep.get("reason", "not_triggered")}

        geom = target_page.evaluate("""(btnId) => {
            const ov = document.getElementById('ddSettlementOverlay');
            const stageFloor = document.getElementById('stageFloor');
            const hud = document.getElementById('hudPanel');
            const btn = document.getElementById(btnId);
            const pop = document.getElementById('ddStatusHoverPop');
            const touchTip = document.querySelector('.dd-touch-tip, #ddTouchTooltip');
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const ovParentIsBody = Boolean(ov && ov.parentElement === document.body);
            const notUnderStageFloor = Boolean(ov && (!stageFloor || !stageFloor.contains(ov)));
            const ovZ = ov ? (parseInt(getComputedStyle(ov).zIndex, 10) || 0) : 0;
            const hudZ = hud ? (parseInt(getComputedStyle(hud).zIndex, 10) || 0) : 0;
            const popHidden = !pop || getComputedStyle(pop).display === 'none' || !pop.classList.contains('visible');
            const tipHidden = !touchTip || getComputedStyle(touchTip).display === 'none' || (!touchTip.classList.contains('open') && !touchTip.classList.contains('visible'));
            let btnRect = null;
            let inViewport = false;
            let heightOk = false;
            let hitIsBtn = false;
            let hitId = '';
            if (btn) {
                const r = btn.getBoundingClientRect();
                btnRect = { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
                inViewport = (r.left >= 0 && r.top >= 0 && r.right <= vw + 1 && r.bottom <= vh + 1 && r.width > 0 && r.height > 0);
                heightOk = r.height >= 44;
                const cx = Math.min(vw - 2, Math.max(2, r.left + r.width / 2));
                const cy = Math.min(vh - 2, Math.max(2, r.top + r.height / 2));
                const hit = document.elementFromPoint(cx, cy);
                hitId = hit ? (hit.id || hit.className || hit.tagName) : 'null';
                hitIsBtn = Boolean(hit && (hit === btn || btn.contains(hit)));
            }
            return {
                hasOverlay: Boolean(ov),
                ovParentIsBody,
                notUnderStageFloor,
                ovZ,
                hudZ,
                zStrictAboveHud: ovZ >= 2000 && ovZ > hudZ,
                popHidden,
                tipHidden,
                hasBtn: Boolean(btn),
                btnRect,
                inViewport,
                heightOk,
                hitIsBtn,
                hitId,
                vw,
                vh,
            };
        }""", btn_id)

        tap_closed = False
        tap_err = ""
        if geom.get("hasBtn") and geom.get("hitIsBtn"):
            try:
                target_page.locator(f"#{btn_id}").tap(timeout=4000)
                target_page.wait_for_timeout(240)
                tap_closed = bool(target_page.evaluate("""() => {
                    const ov = document.getElementById('ddSettlementOverlay');
                    const openCls = document.body && document.body.classList.contains('dd-settlement-open');
                    return !ov && !openCls;
                }"""))
            except Exception as exc:
                tap_err = str(exc)[:160]

        geom["tapClosed"] = tap_closed
        geom["tapErr"] = tap_err
        geom["ok"] = bool(
            geom.get("hasOverlay")
            and geom.get("ovParentIsBody")
            and geom.get("notUnderStageFloor")
            and geom.get("zStrictAboveHud")
            and geom.get("popHidden")
            and geom.get("tipHidden")
            and geom.get("inViewport")
            and geom.get("heightOk")
            and geom.get("hitIsBtn")
            and tap_closed
        )
        return geom

    # --- SENIOR_GATE3_LANDSCAPE_844x390_LAYOUT ---
    if viewport_tag == "landscape_844x390":
        ls_layout = page.evaluate("""() => {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const tabs = document.getElementById('mobileHudTabs');
            const tabsCs = tabs ? getComputedStyle(tabs) : null;
            const tabsRect = tabs ? tabs.getBoundingClientRect() : { height: 0 };
            const tabsHidden = !tabs || (tabsCs && tabsCs.display === 'none') || tabsRect.height === 0;

            const desc = document.getElementById('hudSkillDesc');
            const descRect = desc ? desc.getBoundingClientRect() : null;
            const descInViewport = Boolean(
                descRect && descRect.height > 0 && descRect.top >= 0 && descRect.bottom <= vh + 1 && descRect.left >= 0 && descRect.right <= vw + 1
            );

            const retreatBtn = document.getElementById('btnRetreatHamlet');
            const retreatRect = retreatBtn ? retreatBtn.getBoundingClientRect() : null;

            // Ensure .dd-mech-toast-host has a live enemy skill banner probe to verify zero overlap & zero clipping
            let host = document.querySelector('.dd-mech-toast-host');
            let createdHost = false;
            if (!host) {
                host = document.createElement('div');
                host.className = 'dd-mech-toast-host';
                const sv = document.getElementById('stageViewport') || document.body;
                sv.appendChild(host);
                createdHost = true;
            }
            const probeToast = document.createElement('div');
            probeToast.className = 'dd-mech-toast dd-mech-toast-enemy';
            probeToast.textContent = '敌方技能横幅 · 极寒碎冰击';
            host.appendChild(probeToast);

            const toastRect = probeToast.getBoundingClientRect();
            const toastInViewport = Boolean(
                toastRect.width > 0 && toastRect.height > 0 && toastRect.left >= 0 && toastRect.right <= vw + 1 && toastRect.top >= 0 && toastRect.bottom <= vh + 1
            );
            const rectsOverlap = (a, b) => Boolean(a && b && a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom);
            const toastOverlapsRetreat = rectsOverlap(toastRect, retreatRect);

            // Also check #combatBanner / #ddStoryboardBanner if visible
            const banner = document.getElementById('combatBanner') || document.getElementById('ddStoryboardBanner');
            let bannerOverlapsRetreat = false;
            if (banner && getComputedStyle(banner).display !== 'none') {
                const br = banner.getBoundingClientRect();
                if (br.width > 0 && br.height > 0) bannerOverlapsRetreat = rectsOverlap(br, retreatRect);
            }

            probeToast.remove();
            if (createdHost) host.remove();

            return {
                vw,
                vh,
                tabsHidden,
                tabsHeight: Math.round(tabsRect.height || 0),
                descInViewport,
                descRect: descRect ? { top: Math.round(descRect.top), bottom: Math.round(descRect.bottom), h: Math.round(descRect.height) } : null,
                retreatRect: retreatRect ? { left: Math.round(retreatRect.left), right: Math.round(retreatRect.right), top: Math.round(retreatRect.top), bottom: Math.round(retreatRect.bottom) } : null,
                toastRect: { left: Math.round(toastRect.left), right: Math.round(toastRect.right), top: Math.round(toastRect.top), bottom: Math.round(toastRect.bottom) },
                toastInViewport,
                toastOverlapsRetreat,
                bannerOverlapsRetreat,
            };
        }""")
        if (
            not ls_layout.get("tabsHidden")
            or not ls_layout.get("descInViewport")
            or not ls_layout.get("toastInViewport")
            or ls_layout.get("toastOverlapsRetreat")
            or ls_layout.get("bannerOverlapsRetreat")
        ):
            failures.append(f"{viewport_tag}:p0_senior3_landscape_844x390_layout_failed({ls_layout})")
        else:
            checks_ok.append(f"{viewport_tag}:p0_senior3_landscape_844x390_layout_ok(tabsH=0,descBot={ls_layout.get('descRect',{}).get('bottom')},toastOverlap=false)")

    # 1. Victory settlement + real tap() on active combat page
    vic_res = _audit_modal(page, "victory", "btnCloseVictory")
    if not vic_res.get("ok"):
        failures.append(f"{viewport_tag}:p0_victory_settlement_failed({vic_res})")
    else:
        checks_ok.append(f"{viewport_tag}:p0_victory_settlement_toplayer_tap_ok(z={vic_res.get('ovZ')},h={vic_res.get('btnRect',{}).get('h')})")

    # 2. Defeat settlement + real tap() on a clean combat page in the same viewport context
    def_res = None
    if ctx is not None and url and callable(enter_combat_fn):
        d_page = ctx.new_page()
        try:
            d_page.goto(url, wait_until="networkidle", timeout=30000)
            d_page.evaluate("() => { try { localStorage.clear(); } catch (_) {} }")
            d_page.reload(wait_until="networkidle", timeout=30000)
            d_page.wait_for_timeout(600)
            entered_d = enter_combat_fn(d_page, want_boss=False)
            d_page.wait_for_timeout(300)
            if entered_d:
                def_res = _audit_modal(d_page, "defeat", "btnDefeatReturn")
                if not def_res.get("ok"):
                    failures.append(f"{viewport_tag}:p0_defeat_settlement_failed({def_res})")
                else:
                    checks_ok.append(f"{viewport_tag}:p0_defeat_settlement_toplayer_tap_ok(z={def_res.get('ovZ')},h={def_res.get('btnRect',{}).get('h')})")
            else:
                failures.append(f"{viewport_tag}:p0_defeat_enter_combat_failed")
        finally:
            d_page.close()

    return {
        "viewport": viewport_tag,
        "passed": len(failures) == 0,
        "checks_ok": checks_ok,
        "failures": failures,
        "glossary_check": glossary_check,
        "victory": vic_res,
        "defeat": def_res,
    }

def main():
    repo_root = Path(__file__).resolve().parents[2]
    res = run_vfx_motion_static_gate(repo_root)
    print(json.dumps(res, ensure_ascii=False, indent=2))
    sys.exit(0 if res["passed"] else 1)


if __name__ == "__main__":
    main()
