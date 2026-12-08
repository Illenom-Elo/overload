#!/usr/bin/env python3
"""
Overload (无限超载) 自动化数值平衡体检脚本
覆盖: N1-N6 全难度 × S1-S200 关卡矩阵 + 真实存档(开荒/S7/S9/S235)攻防/TTK/受击占比实测
"""
import json, os, sys, time
from selenium import webdriver
from selenium.webdriver.chrome.options import Options

def run_audit(html_path="index.html", save_paths=None):
    with open(html_path, "r", encoding="utf-8") as f:
        html = f.read()

    saves = {}
    for lbl, p in (save_paths or {}).items():
        if os.path.exists(p):
            with open(p, "r", encoding="utf-8") as f:
                saves[lbl] = f.read()

    opts = Options()
    opts.add_argument("--headless=new")
    opts.add_argument("--no-sandbox")
    opts.add_argument("--disable-dev-shm-usage")
    opts.add_argument("--window-size=1280,800")
    opts.set_capability("goog:loggingPrefs", {"browser": "ALL"})
    driver = webdriver.Chrome(options=opts)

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
            // Sample 5 boss spawns to measure median + RNG spread (max/min)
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

        // Evaluate real saves + Fresh N1 S1
        const profiles = {};
        // 1. Fresh N1 S1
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

        // 2. Real saves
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

if __name__ == "__main__":
    default_saves = {
        "S7_N5": "/working_dir/c_0a5f15d23a4be4d2/user_uploaded_files/ttl=63d/user_uploaded/overload-save-S7-2026-12-04-18-52.json",
        "S9_N5": "/working_dir/c_0a5f15d23a4be4d2/user_uploaded_files/ttl=63d/user_uploaded/overload-save-S9-2026-12-04-19-44.json",
        "S235_N5": "/working_dir/c_0a5f15d23a4be4d2/user_uploaded_files/ttl=63d/user_uploaded/overload-save-S235-2026-12-04-17-58.json",
    }
    r = run_audit("index.html", default_saves)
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
