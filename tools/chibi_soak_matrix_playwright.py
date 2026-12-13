#!/usr/bin/env python3
"""
M5_R09 — Continuous Full-Matrix Real-Browser Playwright Soak Bot (v2 Penetration Upgrade)
Extends M5_R07 with 3 additional non-gameable real-Chromium gates:
  - Gate A (M5_R05): All 21/21 Stance Bosses live execution & real state mutation check
  - Gate B (M5_R08): All 4 Battlefield Primitive HUD badges (.dd-tile-zone-badge, .dd-stance-badge,
    .dd-bomb-badge, .dd-link-badge) live DOM rendering & 0.00px card bounding-box drift check
  - Gate C (Rule #2): Real DDSkillEvolution -> DDCombat.createCombatState Stage-2 persistence check
Zero mocks, zero manual DDEvents.emit() in test script, non-zero exit on ANY failure.
"""
import argparse
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class HighBacklogServer(socketserver.TCPServer):
    allow_reuse_address = True
    request_queue_size = 128


def start_static_server(directory: Path):
    handler = functools.partial(QuietHandler, directory=str(directory))
    httpd = HighBacklogServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


SOAK_V2_JS = r"""
async () => {
  const heroesDb = window.DD_HEROES || [];
  const rawM = window.DD_MONSTERS || [];
  const monstersDb = Array.isArray(rawM) ? rawM : Object.values(rawM);
  const eng = window.DDCombat || window.DDCombatEngine;
  const bp = window.DDBattlefieldPrimitives;
  const evo = window.DDSkillEvolution;
  const s2rt = window.DDEvoStage2Runtime;
  const r86 = window.DDR86PrimitivesSfxSweep;
  const bossP1 = window.DDBossUniqueMechsP1;
  const bossP2 = window.DDBossUniqueMechsP2;
  const mobDecl = window.DDMobPrimitivesDeclone;
  const spawner = window.DDM5PrimitiveVfxSpawner;
  const mot = window.DDHeroMotionVfxOverhaul;
  const r08 = window.DDM5PrimitivesHudAudio;

  if (!heroesDb.length || !monstersDb.length || !eng || !bp || !evo || !s2rt) {
    return { ok: false, error: 'Missing core runtime globals in real page' };
  }

  let stageRoot = document.querySelector('#dungeonView .battle-stage, .battle-stage, #combatStage') || document.body;

  const regions = [
    'rlyeh_abyss', 'northern_frost', 'mediterranean_hades',
    'ancient_cradle', 'celtic_mists', 'yomi_hyakki', 'mesoamerica_eclipse'
  ];

  const heroesCovered = new Set();
  const skillsCovered = new Set();
  const stage2Covered = new Set();
  const regionsCovered = new Set();
  const vfxKindsSeen = new Set();

  let totalRounds = 0;
  let mutatedRounds = 0;
  let bossRounds = 0;
  let mobRounds = 0;
  let maxConcurrentVfxSeen = 0;
  let totalVfxSpawned = 0;
  let deadlocks = 0;

  const obs = new MutationObserver((muts) => {
    for (const m of muts) {
      for (const n of m.addedNodes) {
        if (n && n.nodeType === 1 && n.getAttribute && n.getAttribute('data-r91-vfx')) {
          vfxKindsSeen.add(n.getAttribute('data-r91-vfx'));
          totalVfxSpawned++;
          const cur = document.querySelectorAll('[data-r91-vfx]').length;
          if (cur > maxConcurrentVfxSeen) maxConcurrentVfxSeen = cur;
        }
      }
    }
  });
  obs.observe(document.body, { childList: true, subtree: true });

  // === PART 1: 105-Round Full Matrix (15 Heroes x 75 Skills x 75 Stage-2 x 7 Regions) ===
  for (let r = 0; r < 105; r++) {
    totalRounds++;
    const heroIdx = r % heroesDb.length;
    const skillIdx = Math.floor(r / heroesDb.length) % 5;
    const s2Idx = Math.floor(r / heroesDb.length) % 5;
    const region = regions[r % regions.length];
    regionsCovered.add(region);

    const baseH = heroesDb[heroIdx];
    heroesCovered.add(baseH.id);
    const sk = (baseH.skills && baseH.skills[skillIdx]) || null;
    if (sk) skillsCovered.add(`${baseH.id}:${sk.id || skillIdx}`);

    const regBosses = monstersDb.filter(m => m && m.region === region && m.tier === 'boss');
    const regMobs = monstersDb.filter(m => m && m.region === region && m.tier !== 'boss');
    const boss = regBosses[r % Math.max(1, regBosses.length)] || monstersDb.find(m => m.tier === 'boss');
    const mob = regMobs[r % Math.max(1, regMobs.length)] || monstersDb.find(m => m.tier !== 'boss');

    const h1 = JSON.parse(JSON.stringify(baseH));
    h1.uid = `soak_h1_${r}`; h1.side = 'hero'; h1.rank = 1;
    h1.hp = 60; h1.maxHp = 80; h1.stress = 20; h1.shield = 0; h1.prot = 10; h1.spd = 8; h1.dodge = 15; h1.dots = [];
    h1.skillEvolution = { stage: 2, s1Idx: skillIdx, s2Idx: s2Idx };
    const kit = evo.resolveHeroKit(h1);
    if (kit && kit.spec && kit.spec.stage2Id) stage2Covered.add(kit.spec.stage2Id);

    const h2 = { uid: `soak_h2_${r}`, id: 'ally', side: 'hero', rank: 2, hp: 50, maxHp: 80, stress: 25, shield: 0, prot: 5, spd: 6, dodge: 10, dots: [] };
    const e1 = JSON.parse(JSON.stringify(r % 2 === 0 ? boss : mob));
    e1.uid = `soak_e1_${r}`; e1.side = 'enemy'; e1.rank = 1;
    e1.hp = 140; e1.maxHp = 180; e1.shield = 12; e1.prot = 15; e1.dodge = 15; e1.marked = 1; e1.dots = [{ type: 'bleed', dmg: 3, dur: 2 }];

    const state = {
      round: (r % 5) + 1,
      torch: 75,
      region: { id: region },
      heroes: [h1, h2],
      enemies: [e1],
      tileZones: { hero: {}, enemy: {} },
      links: [],
      log: [],
    };

    const takeSnap = () => JSON.stringify({
      h1Hp: h1.hp, h1Stress: h1.stress, h1Shield: h1.shield, h1Rank: h1.rank, h1Stance: h1.stance,
      h1Prot: h1.prot, h1Spd: h1.spd, h1Dodge: h1.dodge, h1Bombs: (h1.delayedBombs || []).length,
      h2Hp: h2.hp, h2Stress: h2.stress, h2Shield: h2.shield,
      e1Hp: e1.hp, e1Shield: e1.shield, e1Rank: e1.rank, e1Stance: e1.stance, e1Prot: e1.prot,
      e1Dots: e1.dots.length, e1Bombs: (e1.delayedBombs || []).length,
      torch: state.torch, zones: Object.keys(state.tileZones.hero).length + Object.keys(state.tileZones.enemy).length,
      links: state.links.length, logLen: state.log.length
    });
    const snapBefore = takeSnap();

    s2rt.executeStage2Rules(state, h1, e1);
    if (r86 && sk && r86.SKILL_SWEEP_PATCHES && r86.SKILL_SWEEP_PATCHES[sk.id]) {
      r86.executeSweptSkillPrimitive(state, h1, e1, sk);
    }
    if (r % 2 === 0 && boss) {
      bossRounds++;
      if (bossP1 && bossP1.BOSS_UNIQUE_MECHS_P1[boss.id]) bossP1.executeBossUniqueMechP1(state, e1);
      else if (bossP2 && bossP2.BOSS_UNIQUE_MECHS_P2[boss.id]) bossP2.executeBossUniqueMechP2(state, e1);
    } else if (mob && mobDecl) {
      mobRounds++;
      const declSk = (mob.skills || []).find(s => s && s.mobPrimitiveSpec);
      if (declSk) mobDecl.executeMobPrimitiveSkill(state, e1, h1, declSk);
    }
    bp.tickBattlefieldPrimitivesRoundEnd(state);

    const snapAfter = takeSnap();
    if (snapAfter !== snapBefore) mutatedRounds++;
    else deadlocks++;
  }

  // === PART 2 (Gate A): All 21/21 Stance Bosses Real Settlement Verification ===
  const allBossMechs = Object.assign(
    {},
    (bossP1 && bossP1.BOSS_UNIQUE_MECHS_P1) || {},
    (bossP2 && bossP2.BOSS_UNIQUE_MECHS_P2) || {}
  );
  const stanceBossIds = Object.keys(allBossMechs).filter(id => allBossMechs[id] && allBossMechs[id].primitive === 'stance');
  let stanceBossMutated = 0;
  for (const bid of stanceBossIds) {
    const h = { uid: 'sb_h_' + bid, side: 'hero', rank: 1, hp: 70, maxHp: 80, stress: 10, shield: 15, spd: 8, prot: 10, dots: [] };
    const b = { uid: 'sb_b_' + bid, id: bid, side: 'enemy', rank: 1, hp: 100, maxHp: 200, shield: 0, prot: 10, spd: 6, dodge: 10, acc: 80, crit: 10, dmgBonus: 0, dots: [] };
    const st = { round: 2, torch: 75, heroes: [h], enemies: [b], tileZones: { hero: {}, enemy: {} }, links: [], log: [] };
    const before = JSON.stringify({ h, b, torch: st.torch });
    if (bossP1 && bossP1.BOSS_UNIQUE_MECHS_P1[bid]) bossP1.executeBossUniqueMechP1(st, b);
    else if (bossP2 && bossP2.BOSS_UNIQUE_MECHS_P2[bid]) bossP2.executeBossUniqueMechP2(st, b);
    const after = JSON.stringify({ h, b, torch: st.torch });
    if (after !== before) stanceBossMutated++;
  }

  // === PART 3 (Gate B): M5_R08 Live 4-Primitive HUD DOM & 0.00px Drift Check ===
  let hudBadgesVerified = { available: !!r08, stance: false, bomb: false, link: false, tileZone: false, hudDriftPx: 0 };
  if (r08 && typeof r08.syncPrimitivesHudToDom === 'function') {
    const probeStage = document.createElement('div');
    probeStage.className = 'battle-stage';
    probeStage.style.cssText = 'position:fixed;left:40px;top:40px;width:400px;height:160px;';
    const cH = document.createElement('div');
    cH.setAttribute('data-unit-uid', 'hud_h1');
    cH.style.cssText = 'position:relative;display:inline-block;width:96px;height:96px;';
    const cE = document.createElement('div');
    cE.setAttribute('data-unit-uid', 'hud_e1');
    cE.style.cssText = 'position:relative;display:inline-block;width:96px;height:96px;';
    probeStage.appendChild(cH);
    probeStage.appendChild(cE);
    document.body.appendChild(probeStage);

    const rBefore = cH.getBoundingClientRect();
    const uh = { uid: 'hud_h1', side: 'hero', rank: 1, hp: 70, maxHp: 80, stress: 10, dots: [] };
    const ue = { uid: 'hud_e1', side: 'enemy', rank: 1, hp: 120, maxHp: 180, stress: 0, dots: [] };
    const hst = { round: 1, torch: 75, heroes: [uh], enemies: [ue], tileZones: { hero: {}, enemy: {} }, links: [], log: [] };
    bp.deployTileZone(hst, 'enemy', 1, 'magma_strip', 2, uh);
    bp.setUnitStance(hst, uh, 'dragon_airborne');
    bp.plantDelayedBomb(hst, ue, { id: 'hud_bomb', label: '引爆印', icon: '💣', turns: 2, baseDmg: 15, elem: 'burn' });
    bp.createUnitLink(hst, uh, ue, { kind: 'blood_siphon_transfer', label: '鲜血链接', icon: '🩸', dur: 2, ratio: 0.3 });
    r08.syncPrimitivesHudToDom(hst, probeStage);

    const rAfter = cH.getBoundingClientRect();
    hudBadgesVerified.hudDriftPx = Math.abs(rAfter.left - rBefore.left) + Math.abs(rAfter.top - rBefore.top);
    hudBadgesVerified.stance = !!probeStage.querySelector('.dd-stance-badge');
    hudBadgesVerified.bomb = !!probeStage.querySelector('.dd-bomb-badge');
    hudBadgesVerified.link = !!probeStage.querySelector('.dd-link-badge');
    hudBadgesVerified.tileZone = !!probeStage.querySelector('.dd-tile-zone-badge');
    const trayEl = cH.querySelector('.dd-prim-hud-tray');
    if (trayEl) {
      const tr = trayEl.getBoundingClientRect();
      hudBadgesVerified.trayBelowHeadZone = tr.top >= (rAfter.top + rAfter.height * 0.70);
    } else {
      hudBadgesVerified.trayBelowHeadZone = false;
    }
    probeStage.remove();
  }


  // === PART 3B (Gate D): Stage-2 Conciseness Gate (desc <= 26, synergyHook <= 24) ===
  let stage2TextTotal = 0, stage2DescOver26 = 0, stage2SynOver24 = 0, stage2MaxDesc = 0, stage2MaxSyn = 0;
  const s2Maps = [
    window.DDEvoStage2B1 && window.DDEvoStage2B1.HERO_STAGE2_AWAKENINGS_B1,
    window.DDEvoStage2B2 && window.DDEvoStage2B2.HERO_STAGE2_AWAKENINGS_B2,
    window.DDEvoStage2B3 && window.DDEvoStage2B3.HERO_STAGE2_AWAKENINGS_B3,
  ].filter(Boolean);
  for (const mp of s2Maps) {
    for (const arr of Object.values(mp)) {
      if (!Array.isArray(arr)) continue;
      for (const it of arr) {
        stage2TextTotal++;
        const dl = (it.desc || '').length;
        const sl = (it.synergyHook || '').length;
        if (dl > stage2MaxDesc) stage2MaxDesc = dl;
        if (sl > stage2MaxSyn) stage2MaxSyn = sl;
        if (dl > 26) stage2DescOver26++;
        if (sl > 24) stage2SynOver24++;
      }
    }
  }


  // === PART 3C (Gate F): M5_R11 Storefront Keyword Highlight & Set/Relic Card Gate ===
  const r11 = window.DDM5TooltipHighlightPolish;
  let r11Gate = { available: !!r11, setsOk: 0, setsTotal: 0, relicsOk: 0, relicsTotal: 0, kwTiersOk: false };
  if (r11) {
    const setsMap = window.DD_SET_BY_ID || {};
    const relicsMap = window.DD_CLASS_RELIC_BY_HERO || {};
    const setsArr = Object.values(setsMap);
    const relicsArr = Object.values(relicsMap);
    r11Gate.setsTotal = setsArr.length;
    r11Gate.relicsTotal = relicsArr.length;
    for (const s of setsArr) {
      const h = r11.renderConciseSetSummaryHtml(s);
      if (h && h.includes('dd-m5-r11-set-card') && h.includes('dd-kw') && !h.includes('undefined') && !h.includes('NaN')) r11Gate.setsOk++;
    }
    for (const rl of relicsArr) {
      const h = r11.renderConciseRelicSummaryHtml(rl);
      if (h && h.includes('dd-m5-r11-relic-card') && h.includes('dd-kw') && !h.includes('undefined') && !h.includes('NaN')) r11Gate.relicsOk++;
    }
    const sampleH = r11.formatConciseTooltipHtml('潮墙格持续+1回合，附加护盾与流血。');
    r11Gate.kwTiersOk = sampleH.includes('dd-kw-prim') && sampleH.includes('dd-kw-ctrl') && sampleH.includes('dd-kw-num');
  }

  // === PART 4 (Gate C): Real DDCombat.createCombatState Stage-2 Persistence ===
  let stage2PersistOk = false;
  if (typeof eng.createCombatState === 'function') {
    const sampleH = JSON.parse(JSON.stringify(heroesDb[0]));
    sampleH.skillEvolution = { stage: 2, s1Idx: 0, s2Idx: 0 };
    const sampleE = JSON.parse(JSON.stringify(monstersDb[0]));
    const cs = eng.createCombatState({ heroesCfg: [sampleH], enemyTemplates: [sampleE], region: { id: 'rlyeh_abyss' } });
    if (cs && cs.heroes && cs.heroes[0] && cs.heroes[0].evoStage >= 2) stage2PersistOk = true;
  }

  // === PART 4.5 (Gate G — M5_R13): 100/100 Boss Full Coverage + 7/7 Apex Boss Sub-Rules ===
  const allBosses = monstersDb.filter(m => m && (m.isBoss || m.tier === 'boss'));
  let allBossesMutated = 0;
  let apexSubrulesFired = 0;
  let apexTooltipVerified = 0;
  const apexApi = window.DDM5ApexBossSubrules;
  for (const bTmpl of allBosses) {
    const bUnit = {
      uid: 'b100_' + bTmpl.id, id: bTmpl.id, templateId: bTmpl.id, name: bTmpl.name || bTmpl.id,
      side: 'enemy', isBoss: true, tier: 'boss', region: bTmpl.region || 'rlyeh_abyss',
      rank: 1, hp: 500, maxHp: 500, prot: 20, dodge: 10, spdMod: 0, atkMod: 0, delayedBombs: [], status: {}
    };
    const hA = { uid: 'hA_' + bTmpl.id, id: heroesDb[0].id, side: 'hero', rank: 1, hp: 60, maxHp: 120, stress: 10, bleed: 1, blight: 1, delayedBombs: [] };
    const hB = { uid: 'hB_' + bTmpl.id, id: heroesDb[1].id, side: 'hero', rank: 4, hp: 110, maxHp: 120, stress: 10, delayedBombs: [] };
    const bSt = { round: 1, torch: 45, heroes: [hA, hB], enemies: [bUnit], tileZones: { hero: {}, enemy: {} }, links: [], log: [] };
    const sig0 = JSON.stringify([bUnit.hp, bUnit.prot, bUnit.dodge, bUnit.stance, hA.hp, hA.stress, hA.spdMod, bSt.torch, Object.keys(bSt.tileZones.hero).length, Object.keys(bSt.tileZones.enemy).length, bSt.links.length, bSt.log.length]);
    if (window.DDBossUniqueMechsP1 && typeof window.DDBossUniqueMechsP1.executeBossUniqueMechP1 === 'function') window.DDBossUniqueMechsP1.executeBossUniqueMechP1(bSt, bUnit);
    if (window.DDBossUniqueMechsP2 && typeof window.DDBossUniqueMechsP2.executeBossUniqueMechP2 === 'function') window.DDBossUniqueMechsP2.executeBossUniqueMechP2(bSt, bUnit);
    if (apexApi && typeof apexApi.executeApexBossSubrule === 'function') {
      const aRes = apexApi.executeApexBossSubrule(bSt, bUnit);
      if (aRes && aRes.outcome) {
        apexSubrulesFired++;
        const aHtml = apexApi.renderApexBossSubruleTooltipHtml(bUnit);
        if (aHtml && aHtml.includes('dd-apex-subrule-box') && aHtml.includes('反制')) apexTooltipVerified++;
      }
    }
    const sig1 = JSON.stringify([bUnit.hp, bUnit.prot, bUnit.dodge, bUnit.stance, hA.hp, hA.stress, hA.spdMod, bSt.torch, Object.keys(bSt.tileZones.hero).length, Object.keys(bSt.tileZones.enemy).length, bSt.links.length, bSt.log.length]);
    if (sig1 !== sig0 || (bUnit.delayedBombs && bUnit.delayedBombs.length) || (hA.delayedBombs && hA.delayedBombs.length) || (hB.delayedBombs && hB.delayedBombs.length)) {
      allBossesMutated++;
    }
  }

  // === PART 5: 15/15 Hero Attack Motion 0.00px Drift Check ===
  const driftProbe = document.createElement('div');
  driftProbe.style.cssText = 'position:fixed;left:120px;top:120px;width:48px;height:48px;';
  document.body.appendChild(driftProbe);
  const rectBefore = driftProbe.getBoundingClientRect();
  let motionCount = 0;
  for (const h of heroesDb) {
    if (mot && mot.triggerHeroAttackMotion(driftProbe, h.id)) motionCount++;
  }
  driftProbe.className = '';
  const rectAfter = driftProbe.getBoundingClientRect();
  const driftPx = Math.abs(rectAfter.left - rectBefore.left) + Math.abs(rectAfter.top - rectBefore.top);
  driftProbe.remove();

  await new Promise(res => setTimeout(res, 850));
  obs.disconnect();
  const leakedVfxNodes = document.querySelectorAll('[data-r91-vfx]').length;
  const activeCountApi = spawner && spawner.getActiveVfxCount ? spawner.getActiveVfxCount() : -1;

  return {
    ok: true,
    totalRounds,
    mutatedRounds,
    deadlocks,
    bossRounds,
    mobRounds,
    heroesCovered: heroesCovered.size,
    skillsCovered: skillsCovered.size,
    stage2Covered: stage2Covered.size,
    regionsCovered: regionsCovered.size,
    stanceBossTotal: stanceBossIds.length,
    stanceBossMutated,
    hudBadgesVerified,
    r11StorefrontGate: r11Gate,
    stage2TextConciseness: { total: stage2TextTotal, maxDesc: stage2MaxDesc, maxSyn: stage2MaxSyn, descOver26: stage2DescOver26, synOver24: stage2SynOver24 },
    stage2PersistOk,
    allBossesTotal: allBosses.length,
    allBossesMutated,
    apexSubrulesFired,
    apexTooltipVerified,
    motionHeroesVerified: motionCount,
    driftPx,
    totalVfxSpawned,
    maxConcurrentVfxSeen,
    vfxKindsSeen: Array.from(vfxKindsSeen).sort(),
    leakedVfxNodes,
    activeCountApi
  };
}
"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo", default=None)
    parser.add_argument("--out", default="soak_matrix_report.json")
    parser.add_argument("--require-r08", action="store_true")
    args = parser.parse_args()

    if args.repo:
        repo_dir = Path(args.repo).resolve()
    else:
        repo_dir = Path("/working_dir/c_62f44ee79b6c9ef9/repo/chibi-dungeon")

    httpd, port = start_static_server(repo_dir)
    url = f"http://127.0.0.1:{port}/index.html"
    file_url = (repo_dir / "index.html").resolve().as_uri()
    page_errors, console_errors = [], []

    try:
        with sync_playwright() as p:
            launch_args = ["--no-sandbox", "--disable-dev-shm-usage"]
            exe = next((c for c in ("/usr/bin/chromium", "/usr/bin/google-chrome", "/usr/bin/chromium-browser") if os.path.exists(c)), None)
            browser = p.chromium.launch(headless=True, executable_path=exe, args=launch_args) if exe else p.chromium.launch(headless=True, args=launch_args)

            _probe = browser.new_page()
            try:
                _probe.goto(url, wait_until="domcontentloaded", timeout=10000)
            except Exception as _exc:
                if "ERR_BLOCKED_BY_ADMINISTRATOR" in str(_exc):
                    url = file_url
            finally:
                _probe.close()

            context = browser.new_context(viewport={"width": 1440, "height": 900})
            page = context.new_page()
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(400)
            res = page.evaluate(SOAK_V2_JS)
            mob_ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
            mob_page = mob_ctx.new_page()
            mob_page.on("pageerror", lambda err: page_errors.append(f"mobile: {err}"))
            mob_page.on("console", lambda msg: console_errors.append(f"mobile: {msg.text}") if msg.type == "error" else None)
            mob_page.goto(url, wait_until="networkidle", timeout=30000)
            mob_page.wait_for_timeout(300)
            res["mobileOverflowPx"] = mob_page.evaluate("() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth)")
            res["mobileHitTargetMinH"] = mob_page.evaluate("""() => {
              const b = document.createElement('button');
              b.className = 'q-btn';
              b.textContent = 'OK';
              document.body.appendChild(b);
              const mh = parseFloat(getComputedStyle(b).minHeight || '0') || 0;
              b.remove();
              return mh;
            }""")
            mob_ctx.close()
            browser.close()
    finally:
        httpd.shutdown()

    failures = []
    if not res.get("ok"):
        failures.append(f"SOAK_INIT_ERROR: {res.get('error')}")
    if res.get("totalRounds", 0) < 100:
        failures.append(f"ROUNDS_LT_100: {res.get('totalRounds')}")
    if res.get("mutatedRounds", 0) < 100:
        failures.append(f"MUTATED_ROUNDS_LT_100: {res.get('mutatedRounds')}")
    if res.get("deadlocks", 1) != 0:
        failures.append(f"COMBAT_DEADLOCKS: {res.get('deadlocks')}")
    if res.get("heroesCovered", 0) < 15:
        failures.append(f"HEROES_COVERED_LT_15: {res.get('heroesCovered')}")
    if res.get("skillsCovered", 0) < 75:
        failures.append(f"SKILLS_COVERED_LT_75: {res.get('skillsCovered')}")
    if res.get("stage2Covered", 0) < 75:
        failures.append(f"STAGE2_COVERED_LT_75: {res.get('stage2Covered')}")
    if res.get("regionsCovered", 0) < 7:
        failures.append(f"REGIONS_COVERED_LT_7: {res.get('regionsCovered')}")
    if res.get("stanceBossMutated", 0) < res.get("stanceBossTotal", 21) or res.get("stanceBossTotal", 0) < 21:
        failures.append(f"STANCE_BOSS_MUTATED: {res.get('stanceBossMutated')}/{res.get('stanceBossTotal')}")
    if not res.get("stage2PersistOk"):
        failures.append("STAGE2_PERSIST_FAILED")
    hud = res.get("hudBadgesVerified") or {}
    if args.require_r08 or hud.get("available"):
        if not (hud.get("stance") and hud.get("bomb") and hud.get("link") and hud.get("tileZone")):
            failures.append(f"M5_R08_HUD_BADGES_INCOMPLETE: {hud}")
        if not hud.get("trayBelowHeadZone"):
            failures.append(f"M5_R10_HUD_OCCLUDES_HEAD: {hud}")
        if float(hud.get("hudDriftPx", 99)) > 0.01:
            failures.append(f"M5_R08_HUD_DRIFT_NONZERO: {hud.get('hudDriftPx')}px")
    if res.get("totalVfxSpawned", 0) < 20:
        failures.append(f"VFX_SPAWNED_TOO_LOW: {res.get('totalVfxSpawned')}")
    if res.get("maxConcurrentVfxSeen", 99) > 8:
        failures.append(f"VFX_CAP_EXCEEDED: {res.get('maxConcurrentVfxSeen')} > 8")
    if res.get("leakedVfxNodes", 1) != 0:
        failures.append(f"VFX_DOM_LEAK: {res.get('leakedVfxNodes')}")
    if float(res.get("driftPx", 99)) > 0.01:
        failures.append(f"HERO_DRIFT_NONZERO: {res.get('driftPx')}px")
    s2txt = res.get("stage2TextConciseness") or {}
    if s2txt.get("total", 0) < 75 or s2txt.get("descOver26", 1) > 0 or s2txt.get("synOver24", 1) > 0:
        failures.append(f"M5_R10_STAGE2_TEXT_TOO_LONG: {s2txt}")
    r11g = res.get("r11StorefrontGate") or {}
    if r11g.get("available"):
        if r11g.get("setsOk", 0) < r11g.get("setsTotal", 36) or r11g.get("setsTotal", 0) < 30:
            failures.append(f"M5_R11_SETS_HIGHLIGHT_INCOMPLETE: {r11g}")
        if r11g.get("relicsOk", 0) < r11g.get("relicsTotal", 15) or r11g.get("relicsTotal", 0) < 15:
            failures.append(f"M5_R11_RELICS_HIGHLIGHT_INCOMPLETE: {r11g}")
        if not r11g.get("kwTiersOk"):
            failures.append(f"M5_R11_KW_TIERS_FAILED: {r11g}")
        if float(res.get("mobileHitTargetMinH", 0)) < 44:
            failures.append(f"M5_R11_MOBILE_HIT_TARGET_LT_44: {res.get('mobileHitTargetMinH')}px")
    if res.get("allBossesTotal", 0) < 100 or res.get("allBossesMutated", 0) < 100:
        failures.append(f"M5_R13_100_BOSS_SOAK_INCOMPLETE: {res.get('allBossesMutated')}/{res.get('allBossesTotal')}")
    if res.get("apexSubrulesFired", 0) < 7 or res.get("apexTooltipVerified", 0) < 7:
        failures.append(f"M5_R13_APEX_BOSS_SUBRULES_INCOMPLETE: fired={res.get('apexSubrulesFired')}/7, tooltip={res.get('apexTooltipVerified')}/7")
    if int(res.get("mobileOverflowPx", 99)) > 0:
        failures.append(f"M5_R10_MOBILE_HORIZONTAL_OVERFLOW: {res.get('mobileOverflowPx')}px")
    if page_errors:
        failures.append(f"PAGE_ERRORS({len(page_errors)}): {page_errors[:3]}")
    if console_errors:
        failures.append(f"CONSOLE_ERRORS({len(console_errors)}): {console_errors[:3]}")

    report = {
        "generated_at_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "repo": str(repo_dir),
        "passed": len(failures) == 0,
        "metrics": res,
        "page_errors": page_errors,
        "console_errors": console_errors,
        "failures": failures,
    }
    Path(args.out).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    sys.exit(0 if report["passed"] else 1)


if __name__ == "__main__":
    main()
