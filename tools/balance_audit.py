#!/usr/bin/env python3
"""
Overload (无限超载) 自动化数值平衡与 8 层实跑体检脚本
覆盖:
1. 默认静态审计: N1-N6 全难度 × S1-S200 (8 层代表关卡) Boss 面板矩阵 + 真实存档攻防实测
2. --live 实跑模式: 无头 Chromium 60Hz 真实战斗循环（清怪期 + Boss 战 + 逻辑/渲染帧耗 + FPS + 0 报错门禁）
   - 标准单配 (N1 常规) × 8 层关卡
   - N1-N6 全难度 × 8 层关卡 (48 组实跑)
   - 八大流派 × 8 层关卡 (64 组实跑, N3 地狱基准)
   - 静态语法 (node -c) + getElementById DOM ID 完整性校验
"""
import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
import time
from selenium import webdriver
from selenium.webdriver.chrome.options import Options


def run_static_checks(html_path="index.html"):
    with open(html_path, "r", encoding="utf-8") as f:
        html = f.read()

    scripts = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)</script>", html, re.I)
    combined_js = "\n;\n".join(scripts)
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as tf:
        tf.write(combined_js)
        tmp_js = tf.name
    try:
        proc = subprocess.run(["node", "-c", tmp_js], capture_output=True, text=True)
        syntax_ok = proc.returncode == 0
        syntax_err = proc.stderr.strip()
    finally:
        os.unlink(tmp_js)

    dom_ids = set(re.findall(r'\bid=["\']([^"\']+)["\']', html))
    used_ids = set(re.findall(r'getElementById\(\s*["\']([^"\']+)["\']\s*\)', combined_js))
    missing_ids = sorted([i for i in used_ids if i not in dom_ids])

    return {
        "scriptBlocks": len(scripts),
        "syntaxOk": syntax_ok,
        "syntaxErr": syntax_err,
        "domIdCount": len(dom_ids),
        "getElementByIdCount": len(used_ids),
        "missingDomIds": missing_ids,
    }


def _create_driver():
    opts = Options()
    opts.add_argument("--headless=new")
    opts.add_argument("--no-sandbox")
    opts.add_argument("--disable-dev-shm-usage")
    opts.add_argument("--window-size=1280,800")
    opts.set_capability("goog:loggingPrefs", {"browser": "ALL"})
    driver = webdriver.Chrome(options=opts)
    driver.set_script_timeout(600)
    return driver


def run_audit(html_path="index.html", save_paths=None):
    with open(html_path, "r", encoding="utf-8") as f:
        html = f.read()

    saves = {}
    for lbl, p in (save_paths or {}).items():
        if os.path.exists(p):
            with open(p, "r", encoding="utf-8") as f:
                saves[lbl] = f.read()

    driver = _create_driver()
    try:
        driver.get("about:blank")
        driver.execute_script("document.open(); document.write(arguments[0]); document.close();", html)
        time.sleep(0.7)

        res = driver.execute_script("""
        startGame();
        const stages = [1, 5, 10, 20, 30, 50, 100, 200];
        const diffs = GAME_DATA.DIFFICULTIES.map(d => d.id);
        const matrix = {};
        for (const did of diffs) {
          matrix[did] = {};
          state.selectedDiffId = did;
          for (const st of stages) {
            state.stage = st;
            state.activeCurses = [];
            recalcStageMods();
            const bHps = [], bDmgs = [];
            for (let k = 0; k < 5; k++) {
              state.enemies = []; state.bossSpawned = false; state.bossDefeated = false;
              spawnBoss();
              const b = state.enemies.find(e => e.isBoss);
              if (b) { bHps.push(b.maxHp); bDmgs.push(b.dmg); }
            }
            bHps.sort((a, b) => a - b);
            bDmgs.sort((a, b) => a - b);
            matrix[did][st] = {
              bossHpMed: bHps[2] || 0,
              bossHpSpread: bHps[0] > 0 ? Number((bHps[4] / bHps[0]).toFixed(2)) : 1,
              bossDmgMed: bDmgs[2] || 0,
            };
          }
        }

        const profiles = {};
        state.meta = { shards: 0, lv: {}, archiveWeapons: {}, equippedArchiveWeapons: [] };
        state.selectedDiffId = 'n1';
        startGame();
        {
          const p = state.player, s = p.stats;
          state.enemies = []; state.bossSpawned = false; state.bossDefeated = false;
          spawnBoss();
          const b = state.enemies.find(e => e.isBoss);
          const dr = s.damageReduction || 0;
          const totalPool = (s.maxHp || 1) + (s.maxShield || 0);
          const postDrHit = b ? b.dmg * (1 - dr) : 0;
          profiles['Fresh_N1_S1'] = {
            stage: 1, diff: 'n1', maxHp: Math.round(s.maxHp), maxShield: Math.round(s.maxShield),
            drPct: Number((dr * 100).toFixed(1)),
            bossHp: b ? Math.round(b.maxHp) : 0,
            bossDmgRaw: b ? Math.round(b.dmg) : 0,
            bossHitPctOfPool: Number((postDrHit / totalPool * 100).toFixed(1)),
          };
        }

        const rawMap = arguments[0];
        for (const [lbl, txt] of Object.entries(rawMap)) {
          const obj = JSON.parse(txt);
          const runObj = obj.run || obj.data?.run || (obj.player ? obj : null);
          if (obj.meta) state.meta = obj.meta;
          if (runObj) { _cacheSet(RUN_SAVE_KEY, JSON.stringify(runObj)); resumeSavedRun(); }
          const p = state.player, s = p.stats;
          state.enemies = []; state.bossSpawned = false; state.bossDefeated = false;
          spawnBoss();
          const b = state.enemies.find(e => e.isBoss);
          const dr = s.damageReduction || 0;
          const totalPool = (s.maxHp || 1) + (s.maxShield || 0);
          const postDrHit = b ? b.dmg * (1 - dr) : 0;
          profiles[lbl] = {
            stage: state.stage, diff: state.selectedDiffId, lv: p.lv,
            curses: getTotalCurseStacks(),
            maxHp: Math.round(s.maxHp), maxShield: Math.round(s.maxShield),
            drPct: Number((dr * 100).toFixed(1)),
            dodgePct: Number((s.dodge || 0).toFixed(1)),
            peakDps: Math.round(state.peakDps || 0),
            bossHp: b ? Math.round(b.maxHp) : 0,
            bossDmgRaw: b ? Math.round(b.dmg) : 0,
            bossHitPctOfPool: Number((postDrHit / totalPool * 100).toFixed(1)),
            bossHitPctOfHp: Number((postDrHit / Math.max(1, s.maxHp) * 100).toFixed(1)),
          };
        }
        return { matrix, profiles };
        """, saves)

        logs = driver.get_log("browser")
        severe = [l for l in logs if l.get("level") == "SEVERE" and "favicon" not in l.get("message", "")]
        res["severeCount"] = len(severe)
        return res
    finally:
        driver.quit()


LIVE_JS_HARNESS = r"""
const done = arguments[arguments.length - 1];
try {
  if (state && state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }

  const STAGES = [1, 5, 10, 20, 30, 50, 100, 200];
  const DIFFS = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'];
  const BUILDS = [
    { id: 'counter_aegis',     name: '圣盾反震', setId: 'thorns_bulwark',     startWep: 'aegis_hammer',  combos: ['combo_aegis_blood', 'combo_tesla_ion', 'combo_cryo_nanite'] },
    { id: 'blade_storm',       name: '剑气斩阵', setId: 'void_reaper',        startWep: 'orbit_blade',   combos: ['combo_arc_blade', 'combo_sniper_ion', 'combo_chakram_scythe'] },
    { id: 'mech_armada',       name: '机械火力', setId: 'mech_swarm',         startWep: 'float_turret',  combos: ['combo_pulse_turret', 'combo_swarm_mortar', 'combo_plasma_prism'] },
    { id: 'plague_swarm',      name: '毒血瘟疫', setId: 'plague_catalyst',    startWep: 'venom_spitter', combos: ['combo_frost_venom', 'combo_flame_nanite', 'combo_tesla_scythe'] },
    { id: 'frost_thunder',     name: '冰雷超导', setId: 'thunder_chain',      startWep: 'chain_arc',     combos: ['combo_rail_storm', 'combo_tesla_ion', 'combo_lance_frost'] },
    { id: 'void_fission',      name: '虚空奇点', setId: 'spacetime_gravity',  startWep: 'void_hole',     combos: ['combo_hole_swarm', 'combo_singularity_ion', 'combo_chakram_scythe'] },
    { id: 'inferno_scorch',    name: '烈焰焦土', setId: 'scorched_earth',     startWep: 'gravity_mortar',combos: ['combo_mortar_flame', 'combo_cryo_plasma', 'combo_nanite_prism'] },
    { id: 'quantum_multicrit', name: '极速多暴', setId: 'quantum_overclock',  startWep: 'chrono_lance',  combos: ['combo_lance_sniper', 'combo_chakram_shotgun', 'combo_pulse_turret'] }
  ];

  const TIER_CFG = {
    1:   { lv: 1,   wepLv: 1,  nCombos: 0, fusLv: 0,  nPass: 0,  passLv: 0,  nRelic: 0,  gearRarity: null,     gearSlots: 0, enh: 0,  metaLv: 0  },
    5:   { lv: 12,  wepLv: 5,  nCombos: 0, fusLv: 0,  nPass: 4,  passLv: 2,  nRelic: 1,  gearRarity: 'rare',   gearSlots: 4, enh: 3,  metaLv: 2  },
    10:  { lv: 25,  wepLv: 8,  nCombos: 1, fusLv: 3,  nPass: 6,  passLv: 4,  nRelic: 3,  gearRarity: 'epic',   gearSlots: 4, enh: 7,  metaLv: 5  },
    20:  { lv: 48,  wepLv: 8,  nCombos: 2, fusLv: 6,  nPass: 8,  passLv: 6,  nRelic: 5,  gearRarity: 'mythic', gearSlots: 4, enh: 14, metaLv: 10 },
    30:  { lv: 72,  wepLv: 8,  nCombos: 2, fusLv: 9,  nPass: 10, passLv: 8,  nRelic: 7,  gearRarity: 'mythic', gearSlots: 5, enh: 20, metaLv: 15 },
    50:  { lv: 115, wepLv: 8,  nCombos: 3, fusLv: 13, nPass: 12, passLv: 10, nRelic: 10, gearRarity: 'mythic', gearSlots: 6, enh: 30, metaLv: 22 },
    100: { lv: 220, wepLv: 8,  nCombos: 3, fusLv: 19, nPass: 14, passLv: 14, nRelic: 14, gearRarity: 'mythic', gearSlots: 6, enh: 48, metaLv: 34 },
    200: { lv: 390, wepLv: 8,  nCombos: 3, fusLv: 28, nPass: 16, passLv: 18, nRelic: 18, gearRarity: 'mythic', gearSlots: 6, enh: 75, metaLv: 48 }
  };

  const allPassiveIds = Object.keys(GAME_DATA.PASSIVE_UPGRADES || {});
  const allRelicIds = Object.keys(GAME_DATA.RELIC_UPGRADES || {}).filter(id => id !== 'glassCannon');
  const allMetaIds = (GAME_DATA.META_UPGRADES || []).map(m => m.id);
  const slotIds = ['core', 'chip', 'engine', 'armor', 'extra1', 'extra2'];
  let simDeaths = 0;

  function setupScenario(diffId, stage, buildObj) {
    const cfg = TIER_CFG[stage];
    state.meta = { shards: 999999, lv: {}, archiveWeapons: {}, equippedArchiveWeapons: [] };
    if (cfg.metaLv > 0) {
      for (const mid of allMetaIds) {
        const mDef = GAME_DATA.META_UPGRADES.find(x => x.id === mid);
        state.meta.lv[mid] = Math.min(mDef ? (mDef.max || 50) : 50, cfg.metaLv);
      }
    }
    state.selectedDiffId = diffId;
    state.selectedStartWeapon = buildObj.startWep && GAME_DATA.WEAPONS[buildObj.startWep] ? buildObj.startWep : 'pulse_cannon';
    startGame(false);
    if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }

    state.settings.lightAutoMove = true;
    state.settings.aiStance = 'kite';
    state.settings.autoDash = true;
    state.settings.autoPickSkill = true;
    state.settings.skipMarket = true;

    state.stage = stage;
    state.activeCurses = [];
    recalcStageMods();

    const p = state.player;
    p.lv = cfg.lv;
    p.extraSlotsUnlocked = cfg.gearSlots > 4 ? (cfg.gearSlots - 4) : 0;

    if (cfg.nCombos === 0) {
      const baseWep = state.selectedStartWeapon;
      if (p.weapons[baseWep]) p.weapons[baseWep].lv = cfg.wepLv;
      if (stage >= 5) {
        const firstCb = GAME_DATA.COMBO_SKILLS.find(c => c.id === buildObj.combos[0]);
        if (firstCb) {
          for (const wid of firstCb.req) {
            if (!p.weapons[wid] && GAME_DATA.WEAPONS[wid]) addWeapon(wid);
            if (p.weapons[wid]) p.weapons[wid].lv = cfg.wepLv;
          }
        }
      }
    } else {
      let fusedCount = 0;
      for (const cbId of buildObj.combos) {
        if (fusedCount >= cfg.nCombos) break;
        const cb = GAME_DATA.COMBO_SKILLS.find(c => c.id === cbId);
        if (!cb) continue;
        const [w1, w2] = cb.req;
        if (!GAME_DATA.WEAPONS[w1] || !GAME_DATA.WEAPONS[w2]) continue;
        if (p.fusedSourceWeapons.has(w1) || p.fusedSourceWeapons.has(w2)) continue;
        if (!p.weapons[w1]) addWeapon(w1);
        if (!p.weapons[w2]) addWeapon(w2);
        if (p.weapons[w1]) p.weapons[w1].lv = 8;
        if (p.weapons[w2]) p.weapons[w2].lv = 8;
        if (fuseWeaponCombo(cbId)) {
          const fw = p.fusedWeapons[cbId];
          fw.lv = cfg.fusLv;
          if (typeof getFusionBranchChoices === 'function' && typeof pickBestFusionBranch === 'function') {
            if (fw.lv >= 3 && !fw.br3) { const c3 = getFusionBranchChoices(fw, 3); if (c3 && c3.length) fw.br3 = pickBestFusionBranch(fw, 3, c3)?.id || c3[0].id; }
            if (fw.lv >= 6 && !fw.br6) { const c6 = getFusionBranchChoices(fw, 6); if (c6 && c6.length) fw.br6 = pickBestFusionBranch(fw, 6, c6)?.id || c6[0].id; }
            if (fw.lv >= 9 && !fw.br9) { const c9 = getFusionBranchChoices(fw, 9); if (c9 && c9.length) fw.br9 = pickBestFusionBranch(fw, 9, c9)?.id || c9[0].id; }
          }
          fusedCount++;
        }
      }
    }

    for (let i = 0; i < Math.min(cfg.nPass, allPassiveIds.length); i++) p.passives[allPassiveIds[i]] = cfg.passLv;
    for (let i = 0; i < Math.min(cfg.nRelic, allRelicIds.length); i++) p.relics[allRelicIds[i]] = 1;

    if (cfg.gearSlots > 0 && cfg.gearRarity) {
      const baseSlots = ['core', 'chip', 'engine', 'armor'];
      for (let i = 0; i < cfg.gearSlots; i++) {
        const sId = slotIds[i];
        const genSlot = baseSlots[i % 4];
        const gOpts = { rarity: cfg.gearRarity, slot: genSlot, targetSlot: genSlot, forceTarget: true };
        if (cfg.gearRarity === 'mythic' && buildObj.setId) gOpts.targetSet = buildObj.setId;
        const g = generateGear(stage, gOpts);
        if (g) { g.level = cfg.enh; p.equip[sId] = g; }
      }
    }

    recalcPlayerStats();
    p.hp = p.stats.maxHp;
    p.shield = p.stats.maxShield;
    p.invuln = 0; p._oneShotGateCd = 0; p.x = 0; p.y = 0;

    state.enemies = []; state.projectiles = []; state.enemyBullets = []; state.beams = [];
    state.zones = []; state.pickups = []; state.particles = []; state.texts = [];
    state.kills = 0; state.bossSpawned = false; state.bossDefeated = false; state.activeBoss = null;
    state.peakDps = 0; state._stageMaxHit = 0; state._stageHitSum = 0; state._stageGateCnt = 0;
    state.pendingLevelUps = 0; state.lootQueue = []; state.dmgBreakdown = {};
    state.takenStats = { totalTaken: 0, hpTaken: 0, shieldAbsorbed: 0, dodgedCount: 0, hitCount: 0, maxHit: 0, peakDtps: 0 };
    state.mode = 'play';
    simDeaths = 0;
  }

  function stepOnce(dt, doRender) {
    const p = state.player;
    const t0 = performance.now();
    state.time += dt;
    state._frameSetBurstCnt = 0; state._frameAoeChainHits = 0; state._frameAoeHits = 0;
    state._frameChainCnt = 0; state._frameReactCnt = 0;
    state.pendingLevelUps = 0; state.lootQueue.length = 0;
    if (state.mode !== 'play') state.mode = 'play';

    rebuildEnemyGrid();
    updatePlayer(dt);
    updateWeapons(dt);
    updateCombos(dt);
    updateSpawner(dt);
    updateEnemies(dt);
    rebuildEnemyGrid();
    updateProjectiles(dt);
    updateZonesAndPickups(dt);

    if (p.hp <= 0 || state.mode === 'gameover') {
      simDeaths++;
      p.hp = p.stats.maxHp; p.shield = p.stats.maxShield; p.invuln = 1.0; state.mode = 'play';
      const goEl = document.getElementById('gameOverModal');
      if (goEl) goEl.classList.remove('show');
    }

    const t1 = performance.now();
    let renderMs = 0;
    if (doRender && typeof render === 'function') {
      const r0 = performance.now();
      render();
      renderMs = performance.now() - r0;
    }
    return { logicMs: t1 - t0, renderMs };
  }

  function getTotalDmgDealt() {
    let sum = 0;
    for (const v of Object.values(state.dmgBreakdown || {})) sum += (Number(v) || 0);
    return sum;
  }

  function runSingleScenario(diffId, stage, buildObj, hordeSec, bossMaxSec) {
    setupScenario(diffId, stage, buildObj);
    const p = state.player;
    const dt = 1 / 60;
    const totalPool = Math.max(1, (p.stats.maxHp || 1) + (p.stats.maxShield || 0));

    const hordeSteps = Math.round(hordeSec / dt);
    let logicSum = 0, renderSum = 0, renderCnt = 0, enemySum = 0;
    const dmg0 = getTotalDmgDealt();
    for (let i = 0; i < hordeSteps; i++) {
      state.stageProgress = Math.min(state.stageProgress, Math.max(0, state.stageGoal - 50));
      const doR = (i % 6 === 0);
      const m = stepOnce(dt, doR);
      logicSum += m.logicMs;
      if (doR) { renderSum += m.renderMs; renderCnt++; }
      enemySum += state.enemies.length;
    }
    const hordeKills = state.kills;
    const hordeDps = (getTotalDmgDealt() - dmg0) / Math.max(0.1, hordeSec);
    const hordeDeaths = simDeaths;
    const hordeMaxHitPct = ((state._stageMaxHit || 0) / totalPool) * 100;
    const hordeGateCnt = state._stageGateCnt || 0;
    const avgLogicMs = logicSum / hordeSteps;
    const avgRenderMs = renderCnt > 0 ? (renderSum / renderCnt) : 0;
    const estFps = Math.min(60, 1000 / Math.max(1, avgLogicMs + avgRenderMs));
    const avgEnemies = enemySum / hordeSteps;

    state.enemies = []; state.enemyBullets = []; state.bossSpawned = false; state.bossDefeated = false; state.activeBoss = null;
    p.hp = p.stats.maxHp; p.shield = p.stats.maxShield; p.invuln = 0; p._oneShotGateCd = 0;
    state._stageMaxHit = 0; state._stageHitSum = 0; state._stageGateCnt = 0; simDeaths = 0;

    spawnBoss();
    const boss = state.enemies.find(e => e.isBoss);
    const bossMaxHp = boss ? boss.maxHp : 0;
    const bossRawDmg = boss ? boss.dmg : 0;

    const bossStepsMax = Math.round(bossMaxSec / dt);
    const bDmg0 = getTotalDmgDealt();
    let bossSteps = 0, bossKilled = false;
    for (let i = 0; i < bossStepsMax; i++) {
      stepOnce(dt, false);
      bossSteps++;
      const aliveBoss = state.enemies.find(e => e.isBoss && !e.dead && e.hp > 0);
      if (state.bossDefeated || !aliveBoss) { bossKilled = true; break; }
    }
    const bossTTK = Number((bossSteps * dt).toFixed(2));
    const bossDps = (getTotalDmgDealt() - bDmg0) / Math.max(0.1, bossSteps * dt);
    const bossDeaths = simDeaths;
    const bossMaxHitPct = ((state._stageMaxHit || 0) / totalPool) * 100;
    const bossGateCnt = state._stageGateCnt || 0;
    const bossHpLeftPct = (!bossKilled && boss && bossMaxHp > 0) ? Number((Math.max(0, boss.hp) / bossMaxHp * 100).toFixed(1)) : 0;

    return {
      diff: diffId, stage, build: buildObj.id, buildName: buildObj.name,
      playerPool: Math.round(totalPool),
      drPct: Number(((p.stats.damageReduction || 0) * 100).toFixed(1)),
      bossHp: Math.round(bossMaxHp), bossRawDmg: Math.round(bossRawDmg),
      hordeKills, killsPerSec: Number((hordeKills / hordeSec).toFixed(2)),
      avgEnemies: Number(avgEnemies.toFixed(1)), hordeDps: Math.round(hordeDps),
      hordeDeaths, hordeMaxHitPct: Number(hordeMaxHitPct.toFixed(1)), hordeGateCnt,
      logicMs: Number(avgLogicMs.toFixed(2)), renderMs: Number(avgRenderMs.toFixed(2)),
      estFps: Number(estFps.toFixed(1)),
      bossKilled, bossTTK, bossHpLeftPct, bossDps: Math.round(bossDps),
      bossDeaths, bossMaxHitPct: Number(bossMaxHitPct.toFixed(1)), bossGateCnt
    };
  }

  const stdBuild = BUILDS.find(b => b.id === 'frost_thunder');
  const diffMatrix = [];
  for (const d of DIFFS) {
    for (const st of STAGES) diffMatrix.push(runSingleScenario(d, st, stdBuild, 10, 45));
  }
  const buildMatrix = [];
  for (const b of BUILDS) {
    for (const st of STAGES) buildMatrix.push(runSingleScenario('n3', st, b, 8, 40));
  }
  done({ ok: true, diffMatrix, buildMatrix });
} catch (err) {
  done({ ok: false, error: String(err), stack: err && err.stack ? String(err.stack) : '' });
}
"""


def run_live_benchmark(html_path="index.html"):
    t0 = time.time()
    static_res = run_static_checks(html_path)
    with open(html_path, "r", encoding="utf-8") as f:
        html = f.read()

    driver = _create_driver()
    try:
        driver.get("about:blank")
        driver.execute_script("document.open(); document.write(arguments[0]); document.close();", html)
        for _ in range(40):
            if driver.execute_script("return typeof startGame === 'function' && typeof GAME_DATA !== 'undefined';"):
                break
            time.sleep(0.25)

        res = driver.execute_async_script(LIVE_JS_HARNESS)
        logs = driver.get_log("browser")
        severe = [
            l for l in logs
            if l.get("level") == "SEVERE"
            and "favicon" not in l.get("message", "")
            and "telemetry" not in l.get("message", "").lower()
            and "404" not in l.get("message", "")
        ]
        return {
            "elapsedSec": round(time.time() - t0, 2),
            "staticChecks": static_res,
            "runtimeSevereCount": len(severe),
            "severeLogs": severe[:20],
            "result": res,
        }
    finally:
        driver.quit()


def main():
    ap = argparse.ArgumentParser(description="Overload 数值平衡与 8 层实跑体检脚本")
    ap.add_argument("--html", default="index.html", help="目标 HTML 文件路径")
    ap.add_argument("--live", action="store_true", help="启用无头 Chromium 8 层实跑（全难度 + 八大流派）")
    ap.add_argument("--out", default="", help="输出 JSON 结果路径")
    args = ap.parse_args()

    if args.live:
        out = run_live_benchmark(args.html)
        if args.out:
            os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
            with open(args.out, "w", encoding="utf-8") as f:
                json.dump(out, f, ensure_ascii=False, indent=2)
        sc = out["staticChecks"]
        print(f"STATIC: syntaxOk={sc['syntaxOk']} | missingDomIds={len(sc['missingDomIds'])} | domIds={sc['domIdCount']}")
        print(f"LIVE: ok={out['result'].get('ok')} | elapsed={out['elapsedSec']}s | runtimeSevere={out['runtimeSevereCount']}")
        if not out["result"].get("ok"):
            print("ERROR:", out["result"].get("error"))
            sys.exit(1)
        return

    default_saves = {
        "S7_N5": "/working_dir/c_0a5f15d23a4be4d2/user_uploaded_files/ttl=63d/user_uploaded/overload-save-S7-2026-12-04-18-52.json",
        "S9_N5": "/working_dir/c_0a5f15d23a4be4d2/user_uploaded_files/ttl=63d/user_uploaded/overload-save-S9-2026-12-04-19-44.json",
        "S235_N5": "/working_dir/c_0a5f15d23a4be4d2/user_uploaded_files/ttl=63d/user_uploaded/overload-save-S235-2026-12-04-17-58.json",
    }
    r = run_audit(args.html, default_saves)
    print(f"SEVERE_COUNT: {r['severeCount']}")
    print("\n=== N1-N6 RATIO vs N1 (Boss HP / Boss Dmg / Max RNG Spread) ===")
    for st in [1, 5, 10, 20, 50, 100, 200]:
        n1 = r["matrix"]["n1"][str(st)]
        parts = []
        max_sp = 1.0
        for did in ["n1", "n2", "n3", "n4", "n5", "n6"]:
            c = r["matrix"][did][str(st)]
            max_sp = max(max_sp, c["bossHpSpread"])
            hr = c["bossHpMed"] / max(1, n1["bossHpMed"])
            dr = c["bossDmgMed"] / max(1, n1["bossDmgMed"])
            parts.append(f"{did.upper()}:{hr:.1f}x/{dr:.1f}x")
        print(f"S{st:<3} | " + " | ".join(parts) + f" | spread<={max_sp:.2f}x")
    print("\n=== PROFILES ===")
    print(json.dumps(r["profiles"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
