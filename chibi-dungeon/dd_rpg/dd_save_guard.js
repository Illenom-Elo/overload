/* Overload Chibi-Dungeon — M02 Idempotent v1-v4 Save Schema Migration & Corrupt-Save Auto-Repair Guard
 * External zero-line mount for index.html.
 * - Guarantees 100% idempotent migration from v1/v2/v3 -> v4 schema
 * - Repairs NaN/null/corrupt roster, partyUids, vault, facilities, gold, week, and legacy assets/ paths
 * - Trims expedition logs to <=80 entries so 20-week saves stay compact (<350KB)
 */
(function (global) {
  'use strict';

  var SAVE_KEY = 'overload_dd_rpg_save_v1';
  var CURRENT_SCHEMA_VERSION = 4;

  function safeNum(v, fallback, minVal, maxVal) {
    var n = Number(v);
    if (!Number.isFinite(n)) n = fallback;
    if (typeof minVal === 'number' && n < minVal) n = minVal;
    if (typeof maxVal === 'number' && n > maxVal) n = maxVal;
    return n;
  }

  function fixPath(p) {
    return (typeof p === 'string' && /^assets\//.test(p)) ? '../' + p : p;
  }

  function sanitizeUnit(u) {
    if (!u || typeof u !== 'object') return null;
    if (typeof u.sprite === 'string') u.sprite = fixPath(u.sprite);
    if (typeof u.degradedSprite === 'string') u.degradedSprite = fixPath(u.degradedSprite);
    if (typeof u.origSprite === 'string') u.origSprite = fixPath(u.origSprite);
    u.level = Math.round(safeNum(u.level, 0, 0, 6));
    u.skillLv = Math.round(safeNum(u.skillLv, 1, 1, 5));
    u.stress = Math.round(safeNum(u.stress, 0, 0, 200));
    var maxHp = Math.max(10, Math.round(safeNum((u.stats && u.stats.maxHp) || u.maxHp, 36, 10, 99999)));
    u.hp = Math.round(safeNum(u.hp, maxHp, 0, maxHp));
    if (!Array.isArray(u.posQuirks)) u.posQuirks = [];
    if (!Array.isArray(u.negQuirks)) u.negQuirks = [];
    if (!Array.isArray(u.diseases)) u.diseases = [];
    if (!Array.isArray(u.memories)) u.memories = [];
    return u;
  }

  function migrateAndRepairSave(rawObj) {
    var st = (rawObj && typeof rawObj === 'object' && !Array.isArray(rawObj)) ? rawObj : {};
    var prevVer = safeNum(st.saveVersion, 1, 1, CURRENT_SCHEMA_VERSION);
    var repaired = (prevVer < CURRENT_SCHEMA_VERSION);

    st.saveVersion = CURRENT_SCHEMA_VERSION;
    st.saveSeq = Math.round(safeNum(st.saveSeq, 0, 0, 1e9));
    st.week = Math.round(safeNum(st.week, 1, 1, 9999));
    st.gold = Math.round(safeNum(st.gold, 650, 0, 1e9));
    st.forgeOre = Math.round(safeNum(st.forgeOre, 18, 0, 1e6));
    st.heirlooms = Math.round(safeNum(st.heirlooms, 4, 0, 1e6));
    st.torches = Math.round(safeNum(st.torches, 12, 0, 99));

    if (!st.facilities || typeof st.facilities !== 'object') {
      st.facilities = { blacksmith: 1, guild: 1, sanitarium: 1, stagecoach: 1 };
      repaired = true;
    } else {
      st.facilities.blacksmith = Math.round(safeNum(st.facilities.blacksmith, 1, 1, 5));
      st.facilities.guild = Math.round(safeNum(st.facilities.guild, 1, 1, 5));
      st.facilities.sanitarium = Math.round(safeNum(st.facilities.sanitarium, 1, 1, 5));
      st.facilities.stagecoach = Math.round(safeNum(st.facilities.stagecoach, 1, 1, 5));
    }

    if (!Array.isArray(st.roster)) { st.roster = []; repaired = true; }
    st.roster = st.roster.map(sanitizeUnit).filter(Boolean);

    if (!Array.isArray(st.stagecoach)) { st.stagecoach = []; repaired = true; }
    st.stagecoach = st.stagecoach.map(sanitizeUnit).filter(Boolean);

    if (!Array.isArray(st.graveyard)) { st.graveyard = []; repaired = true; }
    st.graveyard = st.graveyard.map(sanitizeUnit).filter(Boolean);

    if (!Array.isArray(st.vault)) { st.vault = []; repaired = true; }
    st.vault = st.vault.filter(function (it) { return it && typeof it === 'object'; });

    if (!Array.isArray(st.restingUids)) { st.restingUids = []; repaired = true; }
    if (!Array.isArray(st.craftedItems)) { st.craftedItems = []; repaired = true; }
    st.craftedItems.forEach(function (c) {
      if (c && typeof c.icon === 'string') c.icon = fixPath(c.icon);
    });

    var validUids = {};
    st.roster.forEach(function (h) { if (h && h.uid) validUids[h.uid] = true; });
    if (!Array.isArray(st.partyUids)) { st.partyUids = []; repaired = true; }
    st.partyUids = st.partyUids.filter(function (uid) { return !!validUids[uid]; }).slice(0, 4);

    if (st.exp && typeof st.exp === 'object') {
      st.exp.torch = Math.round(safeNum(st.exp.torch, 100, 0, 100));
      if (Array.isArray(st.exp.log) && st.exp.log.length > 80) {
        st.exp.log = st.exp.log.slice(-80);
        repaired = true;
      }
      if (st.exp.activeCombat && typeof st.exp.activeCombat === 'object') {
        if (Array.isArray(st.exp.activeCombat.heroes)) {
          st.exp.activeCombat.heroes = st.exp.activeCombat.heroes.map(sanitizeUnit).filter(Boolean);
        }
        if (Array.isArray(st.exp.activeCombat.enemies)) {
          st.exp.activeCombat.enemies = st.exp.activeCombat.enemies.map(sanitizeUnit).filter(Boolean);
        }
      }
    } else if (st.exp !== null && st.exp !== undefined) {
      st.exp = null;
      repaired = true;
    }

    if (Array.isArray(st.log) && st.log.length > 80) {
      st.log = st.log.slice(-80);
      repaired = true;
    }
    if (Array.isArray(st.logs) && st.logs.length > 80) {
      st.logs = st.logs.slice(-80);
      repaired = true;
    }
    if (global.DDChibiSvg && typeof global.DDChibiSvg.migrateSavedAssetPaths === 'function') {
      if (global.DDChibiSvg.migrateSavedAssetPaths(st)) repaired = true;
    }

    return { state: st, migrated: repaired, version: CURRENT_SCHEMA_VERSION };
  }

  function runOnStoredSave() {
    try {
      if (typeof localStorage === 'undefined') return false;
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      var res = migrateAndRepairSave(parsed);
      if (res.migrated) {
        localStorage.setItem(SAVE_KEY, JSON.stringify(res.state));
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  // Run immediately so broken/legacy localStorage saves are repaired cleanly
  runOnStoredSave();

  global.DDSaveGuard = {
    CURRENT_SCHEMA_VERSION: CURRENT_SCHEMA_VERSION,
    migrateAndRepairSave: migrateAndRepairSave,
    runOnStoredSave: runOnStoredSave
  };
})(typeof window !== 'undefined' ? window : globalThis);
