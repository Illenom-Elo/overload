/* Overload Chibi-Dungeon — M02/W3-0 Idempotent v1-v4 Save Schema Migration & Corrupt-Save Auto-Repair Guard
 * External zero-line mount for index.html.
 * - Guarantees 100% idempotent migration from v1/v2/v3 -> v4 schema (including pre-split legacy Lv.6 saves)
 * - Repairs NaN/null/corrupt roster, legacy templateId/sprite paths, partyUids, vault (string IDs + objects), facilities, gold, ore, week
 * - Trims expedition logs to <=80 entries so 20-week saves stay compact (<350KB)
 */
(function (global) {
  'use strict';

  var SAVE_KEY = 'overload_dd_rpg_save_v1';
  var CURRENT_SCHEMA_VERSION = 4;

  var VALID_4K_SPRITES = {
    'claude_flame.webp': true, 'ds_whale_v1.webp': true, 'ds_whale_v2.webp': true, 'ds_whale_v3.webp': true,
    'gemini_cat.webp': true, 'glm_fox.webp': true, 'gpt_dragon.webp': true, 'grok_vamp.webp': true,
    'kimi_moon.webp': true, 'llama_alpaca.webp': true, 'longcat_hunter.webp': true, 'mimo_jester.webp': true,
    'minimax_conch.webp': true, 'mistral_baguette.webp': true, 'qwen_summon.webp': true,
    'sd_seed.webp': true, 'wenxin_antique.webp': true
  };

  var LEGACY_TEMPLATE_ALIAS = {
    dragon_knight: 'gpt_dragon',
    hero_dragon_knight: 'gpt_dragon',
    flame_mage: 'claude_flame',
    whale_tank: 'ds_whale',
    cat_assassin: 'gemini_cat',
    vamp_knight: 'grok_vamp',
    seed_ranger: 'sd_seed',
    conch_healer: 'minimax_conch',
    moon_rogue: 'kimi_moon',
    fox_scholar: 'glm_fox',
    summon_mage: 'qwen_summon',
    antique_guard: 'wenxin_antique',
    baguette_duelist: 'mistral_baguette',
    alpaca_bard: 'llama_alpaca',
    hunter_cat: 'longcat_hunter',
    jester_mimo: 'mimo_jester'
  };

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

  var FORBIDDEN_KEYS = Object.create(null); FORBIDDEN_KEYS['__proto__'] = true; FORBIDDEN_KEYS['constructor'] = true; FORBIDDEN_KEYS['prototype'] = true;
  function sanitizePlainMap(obj, clampNumMax) {
    var clean = {};
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return clean;
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (!k || FORBIDDEN_KEYS[k]) continue;
      var v = obj[k];
      if (typeof clampNumMax === 'number') {
        clean[k] = Math.round(safeNum(v, 0, 0, clampNumMax));
      } else if (v !== undefined) {
        clean[k] = v;
      }
    }
    return clean;
  }

  function resolveHeroTemplate(u) {
    var byId = global.DD_HERO_BY_ID || null;
    if (!byId) return null;
    if (u.id && byId[u.id]) return byId[u.id];
    var aliasKey = u.templateId || u.id || '';
    var mapped = LEGACY_TEMPLATE_ALIAS[aliasKey];
    if (mapped && byId[mapped]) return byId[mapped];
    return byId.gpt_dragon || (Array.isArray(global.DD_HEROES) && global.DD_HEROES[0]) || null;
  }

  function fixHeroSprite(spritePath, tpl) {
    var fallback = (tpl && tpl.sprite) ? fixPath(tpl.sprite) : '../assets/dd_heroes/4k/gpt_dragon.webp';
    if (typeof spritePath !== 'string' || !spritePath.trim()) return fallback;
    var p = fixPath(spritePath.trim());
    var m = p.match(/assets\/dd_heroes\/4k\/([^/?#]+)$/);
    if (m) {
      return VALID_4K_SPRITES[m[1]] ? p : fallback;
    }
    return p;
  }

  function sanitizeUnit(u, idx) {
    if (!u || typeof u !== 'object') return null;
    var tpl = resolveHeroTemplate(u);
    if (!u.uid) u.uid = 'r_' + ((typeof idx === 'number' ? idx : 0) + 1);
    if (tpl && (!global.DD_HERO_BY_ID || !global.DD_HERO_BY_ID[u.id])) {
      u.id = tpl.id;
    }
    if (!u.zh_name) u.zh_name = u.name || (tpl && tpl.zh_name) || '冒险者';
    if (!u.classZh && tpl && tpl.classZh) u.classZh = tpl.classZh;
    u.sprite = fixHeroSprite(u.sprite, tpl);
    if (typeof u.degradedSprite === 'string') u.degradedSprite = fixPath(u.degradedSprite);
    if (typeof u.origSprite === 'string') u.origSprite = fixHeroSprite(u.origSprite, tpl);
    if (!u.stats || typeof u.stats !== 'object') {
      u.stats = (tpl && tpl.stats) ? Object.assign({}, tpl.stats) : { maxHp: 42, dodge: 10, prot: 8, spd: 5, crit: 6, acc: 0 };
    }
    if (!Array.isArray(u.skills) || u.skills.length === 0) {
      if (tpl && Array.isArray(tpl.skills)) u.skills = tpl.skills.map(function (sk) { return Object.assign({}, sk); });
    }
    u.equipment = sanitizePlainMap(u.equipment);
    u.enhanceMap = sanitizePlainMap(u.enhanceMap, 10);
    u.level = Math.round(safeNum(u.level, 0, 0, 6));
    u.skillLv = Math.round(safeNum(u.skillLv, 1, 1, 5));
    u.stress = Math.round(safeNum(u.stress, 0, 0, 200));
    var maxHp = Math.max(10, Math.round(safeNum((u.stats && u.stats.maxHp) || u.maxHp, 36, 10, 99999)));
    u.stats.maxHp = maxHp;
    if (u.stats.effectDurBonus !== undefined) u.stats.effectDurBonus = Math.round(safeNum(u.stats.effectDurBonus, 0, 0, 6));
    if (u.stats.effectStackBonus !== undefined) u.stats.effectStackBonus = Math.round(safeNum(u.stats.effectStackBonus, 0, 0, 4));
    u.hp = Math.round(safeNum(u.hp, maxHp, 0, 99999));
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
    var rawOre = (st.forgeOre !== undefined && st.forgeOre !== null) ? st.forgeOre : st.ore;
    st.forgeOre = Math.round(safeNum(rawOre, 18, 0, 1e6));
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
    st.roster = st.roster.map(function (u, i) { return sanitizeUnit(u, i); }).filter(Boolean);

    if (Array.isArray(st.stagecoach)) {
      st.stagecoach = st.stagecoach.map(function (u, i) { return sanitizeUnit(u, 100 + i); }).filter(Boolean);
    }

    if (!Array.isArray(st.graveyard)) { st.graveyard = []; repaired = true; }
    st.graveyard = st.graveyard.map(function (u, i) { return sanitizeUnit(u, 200 + i); }).filter(Boolean);

    if (!Array.isArray(st.vault)) { st.vault = []; repaired = true; }
    st.vault = st.vault.filter(function (it) {
      return (typeof it === 'string' && it.length > 0) || (it && typeof it === 'object');
    });

    if (!Array.isArray(st.restingUids)) { st.restingUids = []; repaired = true; }
    var dedupeStrList = function (arr, cap) {
      if (!Array.isArray(arr)) return [];
      var seen = Object.create(null), out = [];
      for (var i = 0; i < arr.length && out.length < cap; i++) {
        var s = typeof arr[i] === 'string' ? arr[i].trim() : '';
        if (s && !FORBIDDEN_KEYS[s] && !seen[s]) { seen[s] = 1; out.push(s); }
      }
      return out;
    };
    if (st.discoveredReactions !== undefined) st.discoveredReactions = dedupeStrList(st.discoveredReactions, 48);
    if (st.discoveredSets !== undefined) st.discoveredSets = dedupeStrList(st.discoveredSets, 36);
    if (st.abyssMaxDepth !== undefined) st.abyssMaxDepth = Math.round(safeNum(st.abyssMaxDepth, 0, 0, 99));
    if (!Array.isArray(st.craftedItems)) { st.craftedItems = []; repaired = true; }
    st.craftedItems.forEach(function (c) {
      if (c && typeof c.icon === 'string') c.icon = fixPath(c.icon);
    });

    var validUids = Object.create(null);
    st.roster.forEach(function (h, idx) {
      if (!h) return;
      var rawUid = (typeof h.uid === 'string' && h.uid.trim() && !FORBIDDEN_KEYS[h.uid.trim()]) ? h.uid.trim() : ('r_' + (idx + 1));
      if (validUids[rawUid]) {
        var n = 2;
        while (validUids[rawUid + '_' + n]) n++;
        rawUid = rawUid + '_' + n;
        repaired = true;
      }
      h.uid = rawUid;
      validUids[rawUid] = true;
    });
    if (!Array.isArray(st.partyUids)) { st.partyUids = []; repaired = true; }
    var seenParty = Object.create(null);
    var cleanParty = [];
    for (var pi = 0; pi < st.partyUids.length && cleanParty.length < 4; pi++) {
      var puid = st.partyUids[pi];
      if (typeof puid === 'string' && validUids[puid] && !seenParty[puid]) {
        seenParty[puid] = true;
        cleanParty.push(puid);
      } else {
        repaired = true;
      }
    }
    st.partyUids = cleanParty;
    if (st.partyUids.length === 0 && st.roster.length > 0) {
      st.partyUids = st.roster.slice(0, 4).map(function (h) { return h.uid; });
      repaired = true;
    }

    if (st.exp && typeof st.exp === 'object') {
      st.exp.torch = Math.round(safeNum(st.exp.torch, 100, 0, 100));
      if (Array.isArray(st.exp.log) && st.exp.log.length > 80) {
        st.exp.log = st.exp.log.slice(-80);
        repaired = true;
      }
      if (st.exp.activeCombat && typeof st.exp.activeCombat === 'object') {
        if (Array.isArray(st.exp.activeCombat.heroes)) {
          st.exp.activeCombat.heroes = st.exp.activeCombat.heroes.map(function (u, i) { return sanitizeUnit(u, i); }).filter(Boolean);
        }
        if (Array.isArray(st.exp.activeCombat.enemies)) {
          st.exp.activeCombat.enemies = st.exp.activeCombat.enemies.map(function (e) {
            if (e && typeof e.sprite === 'string') e.sprite = fixPath(e.sprite);
            return e;
          }).filter(Boolean);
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
    if (typeof localStorage === 'undefined') return null;
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed && parsed._integrity) {
        return { state: parsed, migrated: false, skippedSigned: true, version: CURRENT_SCHEMA_VERSION };
      }
      var res = migrateAndRepairSave(parsed);
      var nextJson = JSON.stringify(res.state);
      if (nextJson !== raw) {
        localStorage.setItem(SAVE_KEY, nextJson);
      }
      return res;
    } catch (_) {
      return null;
    }
  }

  runOnStoredSave();

  global.DDSaveGuard = {
    CURRENT_SCHEMA_VERSION: CURRENT_SCHEMA_VERSION,
    VALID_4K_SPRITES: VALID_4K_SPRITES,
    migrateAndRepairSave: migrateAndRepairSave,
    runOnStoredSave: runOnStoredSave
  };
})(typeof window !== 'undefined' ? window : globalThis);
