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
    if (typeof u.id === 'string' && Object.prototype.hasOwnProperty.call(byId, u.id) && byId[u.id]) return byId[u.id];
    var aliasKey = typeof (u.templateId || u.id) === 'string' ? (u.templateId || u.id) : '';
    var mapped = (aliasKey && Object.prototype.hasOwnProperty.call(LEGACY_TEMPLATE_ALIAS, aliasKey)) ? LEGACY_TEMPLATE_ALIAS[aliasKey] : null;
    if (mapped && Object.prototype.hasOwnProperty.call(byId, mapped) && byId[mapped]) return byId[mapped];
    return byId.gpt_dragon || (Array.isArray(global.DD_HEROES) && global.DD_HEROES[0]) || null;
  }

  function fixHeroSprite(spritePath, tpl) {
    var fallback = (tpl && tpl.sprite) ? fixPath(tpl.sprite) : '../assets/dd_heroes/4k/gpt_dragon.webp';
    if (typeof spritePath !== 'string' || !spritePath.trim()) return fallback;
    var trimmed = spritePath.trim();
    if (/^(?:javascript|vbscript|data:text\/html)/i.test(trimmed)) return fallback;
    var p = fixPath(trimmed);
    var m = p.match(/assets\/dd_heroes\/4k\/([^/?#]+)$/);
    if (m) {
      return Object.prototype.hasOwnProperty.call(VALID_4K_SPRITES, m[1]) ? p : fallback;
    }
    return p;
  }

  function sanitizeUnit(u, idx) {
    if (!u || typeof u !== 'object') return null;
    var tpl = resolveHeroTemplate(u);
    if (!u.uid) u.uid = 'r_' + ((typeof idx === 'number' ? idx : 0) + 1);
    if (tpl && (!global.DD_HERO_BY_ID || typeof u.id !== 'string' || !Object.prototype.hasOwnProperty.call(global.DD_HERO_BY_ID, u.id))) {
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
    if (u.stress === 0 && u.resolveState && u.resolveState.type === 'affliction') { u.resolveState = null; }
    var maxHp = Math.max(10, Math.round(safeNum((u.stats && u.stats.maxHp) || u.maxHp, 36, 10, 99999)));
    u.stats.maxHp = maxHp;
    if (u.stats.effectDurBonus !== undefined) u.stats.effectDurBonus = Math.round(safeNum(u.stats.effectDurBonus, 0, 0, 6));
    if (u.stats.effectStackBonus !== undefined) u.stats.effectStackBonus = Math.round(safeNum(u.stats.effectStackBonus, 0, 0, 4));
    if (u.maxHp !== undefined) u.maxHp = Math.round(safeNum(u.maxHp, maxHp, 10, 99999));
    u.hp = Math.round(safeNum(u.hp, maxHp, 0, 99999));
    if (u.hp > 0 && u.deathsDoor) u.deathsDoor = false;
    if (!Array.isArray(u.posQuirks)) u.posQuirks = [];
    if (!Array.isArray(u.negQuirks)) u.negQuirks = [];
    if (!Array.isArray(u.diseases)) u.diseases = [];
    if (!Array.isArray(u.memories)) u.memories = [];
    var rawPath = (typeof u.heroPath === 'string') ? u.heroPath.trim() : 'wanderer';
    if (!rawPath || FORBIDDEN_KEYS[rawPath] || (rawPath in Object.prototype) || !/^[a-z0-9_]{1,48}$/i.test(rawPath)) {
      u.heroPath = 'wanderer';
    } else if (global.DDSystems && typeof global.DDSystems.isValidHeroPath === 'function') {
      u.heroPath = global.DDSystems.isValidHeroPath(u.id || '', rawPath) ? rawPath : 'wanderer';
    } else {
      u.heroPath = rawPath;
    }
    if (u.evoBranch !== undefined && u.evoBranch !== null) {
      if (u.evoBranch !== 'branchA' && u.evoBranch !== 'branchB') {
        u.evoBranch = null;
        delete u.evoBranchId;
        delete u.evoBranchName;
      } else {
        if (typeof u.evoBranchId !== 'string' || FORBIDDEN_KEYS[u.evoBranchId]) u.evoBranchId = '';
        if (typeof u.evoBranchName !== 'string' || FORBIDDEN_KEYS[u.evoBranchName]) u.evoBranchName = '';
      }
    }
    if (u.skillEvolution && typeof u.skillEvolution === 'object' && !Array.isArray(u.skillEvolution)) {
      var seStage = Math.round(safeNum(u.skillEvolution.stage, 0, 0, 2));
      var seS1 = (typeof u.skillEvolution.s1Idx === 'number' && Number.isFinite(u.skillEvolution.s1Idx) && u.skillEvolution.s1Idx >= 0 && u.skillEvolution.s1Idx <= 4) ? Math.round(u.skillEvolution.s1Idx) : null;
      var seS2 = (typeof u.skillEvolution.s2Idx === 'number' && Number.isFinite(u.skillEvolution.s2Idx) && u.skillEvolution.s2Idx >= 0 && u.skillEvolution.s2Idx <= 4) ? Math.round(u.skillEvolution.s2Idx) : null;
      u.skillEvolution = { stage: seStage, s1Idx: seS1, s2Idx: seS2 };
    }
    return u;
  }

  function migrateAndRepairSave(rawObj) {
    var st = (rawObj && typeof rawObj === 'object' && !Array.isArray(rawObj)) ? rawObj : {};
    ['__proto__', 'constructor', 'prototype'].forEach(function (fk) {
      if (Object.prototype.hasOwnProperty.call(st, fk)) { delete st[fk]; }
    });
    var prevVer = safeNum(st.saveVersion, 1, 1, CURRENT_SCHEMA_VERSION);
    var repaired = (prevVer < CURRENT_SCHEMA_VERSION);

    st.saveVersion = CURRENT_SCHEMA_VERSION;
    st.saveSeq = Math.round(safeNum(st.saveSeq, 0, 0, 1e9));
    st.week = Math.round(safeNum(st.week, 1, 1, 9999));
    st.gold = Math.round(safeNum(st.gold, 650, 0, 1e9));
    var rawOre = (st.forgeOre !== undefined && st.forgeOre !== null) ? st.forgeOre : st.ore;
    st.forgeOre = Math.round(safeNum(rawOre, 18, 0, 1e6));
    if (st.ore !== undefined) st.ore = st.forgeOre;
    st.heirlooms = Math.round(safeNum(st.heirlooms, 4, 0, 1e6));
    if (st.shards !== undefined) st.shards = Math.round(safeNum(st.shards, 0, 0, 1e6));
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
      if (typeof it === 'string') return it.length > 0 && !FORBIDDEN_KEYS[it];
      return !!(it && typeof it === 'object' && !Array.isArray(it) && (!it.id || !FORBIDDEN_KEYS[String(it.id)]));
    }).map(function (it) {
      if (it && typeof it === 'object') {
        if (it.enhance !== undefined) it.enhance = Math.round(safeNum(it.enhance, 0, 0, 10));
        if (it.durability !== undefined) it.durability = Math.round(safeNum(it.durability, 100, 0, 100));
      }
      return it;
    });
    if (Array.isArray(st.inventory)) {
      var _preInvLen = st.inventory.length;
      st.inventory = st.inventory.filter(function (it) {
        if (typeof it === 'string') return it.length > 0 && !FORBIDDEN_KEYS[it];
        return !!(it && typeof it === 'object' && !Array.isArray(it) && (!it.id || !FORBIDDEN_KEYS[String(it.id)]));
      });
      if (st.inventory.length !== _preInvLen) repaired = true;
    }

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
    if (st.curioMemory !== undefined) {
      var _cmClean = {};
      if (st.curioMemory && typeof st.curioMemory === 'object' && !Array.isArray(st.curioMemory)) {
        var _cmKeys = Object.keys(st.curioMemory).slice(0, 32);
        for (var _ci = 0; _ci < _cmKeys.length; _ci++) {
          var _ck = _cmKeys[_ci];
          if (FORBIDDEN_KEYS[_ck] || (_ck in Object.prototype)) continue;
          var _cv = st.curioMemory[_ck];
          if (_cv && typeof _cv === 'object') {
            var _optOk = (typeof _cv.optimal === 'string' && _cv.optimal.length <= 32 && !FORBIDDEN_KEYS[_cv.optimal] && !(_cv.optimal in Object.prototype)) ? _cv.optimal : null;
            var _wtClean = dedupeStrList(_cv.wrongTried, 6).filter(function (w) { return !FORBIDDEN_KEYS[w] && !(w in Object.prototype); });
            _cmClean[_ck] = {
              optimal: _optOk,
              wrongTried: _wtClean
            };
          }
        }
      }
      st.curioMemory = _cmClean;
    }
    // M4_R52 Card-4: heroPaths persistence with strict prototype-key isolation
    if (st.heroPaths !== undefined) {
      var _hpClean = {};
      if (st.heroPaths && typeof st.heroPaths === 'object' && !Array.isArray(st.heroPaths)) {
        var _hpKeys = Object.keys(st.heroPaths).slice(0, 32);
        for (var _hi = 0; _hi < _hpKeys.length; _hi++) {
          var _hk = _hpKeys[_hi];
          if (!_hk || FORBIDDEN_KEYS[_hk] || (_hk in Object.prototype) || !/^[a-z0-9_]{1,40}$/i.test(_hk)) {
            repaired = true;
            continue;
          }
          var _hv = st.heroPaths[_hk];
          var _hvOk = (typeof _hv === 'string' && _hv.length > 0 && _hv.length <= 48 && !FORBIDDEN_KEYS[_hv] && !(_hv in Object.prototype) && /^[a-z0-9_]{1,48}$/i.test(_hv));
          if (_hvOk && global.DDSystems && typeof global.DDSystems.isValidHeroPath === 'function') {
            _hvOk = global.DDSystems.isValidHeroPath(_hk, _hv);
          }
          _hpClean[_hk] = _hvOk ? _hv : 'wanderer';
          if (!_hvOk) repaired = true;
        }
      } else {
        repaired = true;
      }
      st.heroPaths = _hpClean;
    }
    if (st.discoveredSets !== undefined) st.discoveredSets = dedupeStrList(st.discoveredSets, 36);
    if (st.abyssMaxDepth !== undefined) st.abyssMaxDepth = Math.round(safeNum(st.abyssMaxDepth, 0, 0, 99));
    if (st.activeBountyId !== undefined && (typeof st.activeBountyId !== 'string' || FORBIDDEN_KEYS[st.activeBountyId])) st.activeBountyId = null;
    if (st.bountiesCompletedTotal !== undefined) st.bountiesCompletedTotal = Math.round(safeNum(st.bountiesCompletedTotal, 0, 0, 9999));
    if (!Array.isArray(st.craftedItems)) { st.craftedItems = []; repaired = true; }
    var seenCraftIds = Object.create(null);
    var cleanCrafted = [];
    for (var ci = 0; ci < st.craftedItems.length; ci++) {
      var c = st.craftedItems[ci];
      if (!c || typeof c !== 'object' || typeof c.id !== 'string' || !c.id.trim() || FORBIDDEN_KEYS[c.id]) {
        repaired = true;
        continue;
      }
      if (seenCraftIds[c.id]) { repaired = true; continue; }
      seenCraftIds[c.id] = true;
      if (typeof c.icon === 'string') c.icon = fixPath(c.icon);
      if (c.rollQualityPct !== undefined) {
        c.rollQualityPct = Math.round(safeNum(c.rollQualityPct, 50, 0, 100));
      }
      if (c.stats && typeof c.stats === 'object' && !Array.isArray(c.stats)) {
        var cleanStats = {};
        var sks = Object.keys(c.stats);
        for (var si = 0; si < sks.length; si++) {
          var sk = sks[si];
          if (!sk || FORBIDDEN_KEYS[sk]) continue;
          var sv = Number(c.stats[sk]);
          if (Number.isFinite(sv)) cleanStats[sk] = sv;
        }
        c.stats = cleanStats;
      }
      cleanCrafted.push(c);
    }
    st.craftedItems = cleanCrafted;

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

  function diagnoseSaveHealth(rawSave, opts) {
    var isEn = !!(opts && opts.forceEn);
    if (!rawSave || typeof rawSave !== 'object' || Array.isArray(rawSave)) {
      return {
        healthy: false,
        score: 0,
        schemaVersion: 0,
        heroCount: 0,
        vaultCount: 0,
        discoveredRxCount: 0,
        sizeBytesEst: 0,
        warnings: ['invalid_root_object'],
        summaryZh: '⚠️ 存档体检：根节点无效，建议触发自动修复',
        summaryEn: '⚠️ Save Health: Invalid root object; auto-repair recommended',
        summaryText: isEn ? '⚠️ Save Health: Invalid root object; auto-repair recommended' : '⚠️ 存档体检：根节点无效，建议触发自动修复'
      };
    }

    var warnings = [];
    var penalty = 0;
    var ver = Number(rawSave.saveVersion || 0);
    if (!Number.isFinite(ver) || ver < CURRENT_SCHEMA_VERSION) {
      warnings.push('outdated_schema');
      penalty += 15;
    }

    var numChecks = [rawSave.week, rawSave.gold, (rawSave.forgeOre !== undefined ? rawSave.forgeOre : rawSave.ore)];
    for (var ni = 0; ni < numChecks.length; ni++) {
      var nv = numChecks[ni];
      if (nv !== undefined && (!Number.isFinite(Number(nv)) || Number(nv) < 0)) {
        warnings.push('invalid_numeric_fields');
        penalty += 20;
        break;
      }
    }

    var roster = Array.isArray(rawSave.roster) ? rawSave.roster : [];
    var vault = Array.isArray(rawSave.vault) ? rawSave.vault : [];
    var discRx = Array.isArray(rawSave.discoveredReactions) ? rawSave.discoveredReactions : [];
    if (!Array.isArray(rawSave.roster) || roster.length === 0) {
      warnings.push('empty_roster');
      penalty += 20;
    }

    var uidMap = Object.create(null);
    var hasDupUid = false;
    var hasUnitAnomaly = false;
    for (var ri = 0; ri < roster.length; ri++) {
      var h = roster[ri];
      if (!h || typeof h !== 'object') { hasUnitAnomaly = true; continue; }
      var uid = typeof h.uid === 'string' ? h.uid.trim() : '';
      if (!uid || FORBIDDEN_KEYS[uid]) {
        hasUnitAnomaly = true;
      } else if (uidMap[uid]) {
        hasDupUid = true;
      } else {
        uidMap[uid] = true;
      }
      if (h.hp !== undefined && !Number.isFinite(Number(h.hp))) hasUnitAnomaly = true;
      if (h.stress !== undefined && (!Number.isFinite(Number(h.stress)) || Number(h.stress) < 0 || Number(h.stress) > 200)) hasUnitAnomaly = true;
      if (typeof h.sprite === 'string' && /^(?:javascript|vbscript|data:text\/html)/i.test(h.sprite.trim())) hasUnitAnomaly = true;
    }
    if (hasDupUid) { warnings.push('duplicate_uid'); penalty += 15; }
    if (hasUnitAnomaly) { warnings.push('unit_anomaly'); penalty += 15; }

    var pUids = Array.isArray(rawSave.partyUids) ? rawSave.partyUids : [];
    for (var pi = 0; pi < pUids.length; pi++) {
      if (typeof pUids[pi] !== 'string' || !uidMap[pUids[pi]]) {
        warnings.push('orphan_party_uid');
        penalty += 15;
        break;
      }
    }

    var hasForbidden = false;
    for (var vi = 0; vi < vault.length; vi++) {
      var vit = vault[vi];
      if (typeof vit === 'string' && FORBIDDEN_KEYS[vit]) { hasForbidden = true; break; }
      if (vit && typeof vit === 'object' && vit.id && FORBIDDEN_KEYS[String(vit.id)]) { hasForbidden = true; break; }
    }
    if (hasForbidden) { warnings.push('forbidden_keys_detected'); penalty += 25; }

    var logOver = (rawSave.exp && Array.isArray(rawSave.exp.log) && rawSave.exp.log.length > 80) ||
                  (Array.isArray(rawSave.log) && rawSave.log.length > 80);
    if (logOver) { warnings.push('oversized_logs'); penalty += 10; }

    var sizeBytesEst = 0;
    try { sizeBytesEst = JSON.stringify(rawSave).length; } catch (_) { sizeBytesEst = 0; }
    if (sizeBytesEst > 350000) { warnings.push('oversized_save'); penalty += 10; }

    var score = Math.max(0, Math.min(100, 100 - penalty));
    var healthy = warnings.length === 0;
    var summaryZh = healthy
      ? ('✅ 存档健康 100/100 · 英雄 ' + roster.length + ' · 仓库 ' + vault.length + ' · 反应图鉴 ' + discRx.length + '/48')
      : ('⚠️ 存档体检 ' + score + '/100 · 发现 ' + warnings.length + ' 项异常（' + warnings.slice(0, 3).join(', ') + '）');
    var summaryEn = healthy
      ? ('✅ Save Healthy 100/100 · Heroes ' + roster.length + ' · Vault ' + vault.length + ' · Reactions ' + discRx.length + '/48')
      : ('⚠️ Save Health ' + score + '/100 · ' + warnings.length + ' issue(s) (' + warnings.slice(0, 3).join(', ') + ')');

    return {
      healthy: healthy,
      score: score,
      schemaVersion: Number.isFinite(ver) ? ver : 0,
      heroCount: roster.length,
      vaultCount: vault.length,
      discoveredRxCount: discRx.length,
      sizeBytesEst: sizeBytesEst,
      warnings: warnings,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function _fnv1aHex(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return ('00000000' + h.toString(16)).slice(-8);
  }

  function exportSaveSnapshot(stateObj) {
    if (!stateObj || typeof stateObj !== 'object' || Array.isArray(stateObj)) return null;
    try {
      var cloned = JSON.parse(JSON.stringify(stateObj));
      var repaired = migrateAndRepairSave(cloned);
      var payloadStr = JSON.stringify(repaired.state);
      return JSON.stringify({
        format: 'overload_dd_save_v4',
        schemaVersion: CURRENT_SCHEMA_VERSION,
        checksum: _fnv1aHex(payloadStr),
        exportedAt: new Date().toISOString(),
        state: repaired.state
      });
    } catch (_) {
      return null;
    }
  }

  function importSaveSnapshot(rawJson, opts) {
    if (typeof rawJson !== 'string' || !rawJson.trim()) {
      return { ok: false, error: 'empty_input', state: null, health: null };
    }
    if (rawJson.length > 524288) {
      return { ok: false, error: 'payload_too_large', state: null, health: null };
    }
    var parsed;
    try {
      parsed = JSON.parse(rawJson);
    } catch (_) {
      return { ok: false, error: 'invalid_json', state: null, health: null };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'invalid_root', state: null, health: null };
    }
    var inner = parsed;
    var checksumVerified = null;
    if (parsed.format === 'overload_dd_save_v4' && parsed.state && typeof parsed.state === 'object') {
      inner = parsed.state;
      if (typeof parsed.checksum === 'string' && parsed.checksum) {
        var expected = _fnv1aHex(JSON.stringify(inner));
        checksumVerified = (expected === parsed.checksum);
        if (!checksumVerified && !(opts && opts.allowChecksumMismatch)) {
          return { ok: false, error: 'checksum_mismatch', state: null, health: null };
        }
      }
    }
    var repaired = migrateAndRepairSave(inner);
    var health = diagnoseSaveHealth(repaired.state, opts);
    return {
      ok: true,
      error: null,
      checksumVerified: checksumVerified,
      migrated: repaired.migrated,
      state: repaired.state,
      health: health
    };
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
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('save:health_check', { state: res.state, onResult: function (r) { if (r && r.health && global) (global.__ddLiveBusCache = global.__ddLiveBusCache || {}).saveHealth = r.health; } });
      }
      return res;
    } catch (_) {
      return null;
    }
  }

  runOnStoredSave();
  // Removed nonexistent [data-save-export]/[data-save-import] DOM delegate (P0-5)

  function computeSaveHealthDashboard(saveObj, opts) {
    var isEn = !!(opts && opts.forceEn);
    var s = (saveObj && typeof saveObj === 'object') ? saveObj : {};
    var diag = diagnoseSaveHealth(s, opts);
    var jsonBytes = 0;
    try { jsonBytes = JSON.stringify(s).length; } catch (_) { jsonBytes = 0; }
    var sizeKb = Math.round((jsonBytes / 1024) * 10) / 10;
    var capacityPct = Math.min(100, Math.round((jsonBytes / (512 * 1024)) * 100));
    var rosterCount = Array.isArray(s.roster) ? s.roster.length : 0;
    var vaultCount = Array.isArray(s.vault) ? s.vault.length : (Array.isArray(s.inventory) ? s.inventory.length : 0);
    var abyssDepth = Number.isFinite(Number(s.abyssMaxDepth)) ? Math.max(0, Math.floor(Number(s.abyssMaxDepth))) : 0;
    var rxCount = Array.isArray(s.discoveredReactions) ? s.discoveredReactions.length : (s.discoveredReactions && typeof s.discoveredReactions === 'object' ? Object.keys(s.discoveredReactions).length : 0);
    var status = (diag && diag.healthy && sizeKb < 450) ? 'healthy' : (sizeKb >= 450 ? 'near_limit' : 'needs_repair');
    var summaryZh = '💾 存档体检：' + (status === 'healthy' ? '健康' : (status === 'near_limit' ? '接近容量上限' : '建议修复')) + ' · ' + sizeKb + 'KB/512KB · 英雄 ' + rosterCount + ' · 仓库 ' + vaultCount + ' · 图鉴 ' + rxCount + '/48 · 深渊 F' + abyssDepth;
    var summaryEn = '💾 Save Health: ' + (status === 'healthy' ? 'Healthy' : (status === 'near_limit' ? 'Near Cap' : 'Needs Repair')) + ' · ' + sizeKb + 'KB/512KB · Roster ' + rosterCount + ' · Vault ' + vaultCount + ' · Codex ' + rxCount + '/48 · Abyss F' + abyssDepth;
    return {
      status: status,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      sizeKb: sizeKb,
      capacityPct: capacityPct,
      rosterCount: rosterCount,
      vaultCount: vaultCount,
      abyssMaxDepth: abyssDepth,
      discoveredReactionsCount: rxCount,
      signedIntegrity: !!s._integrity,
      health: diag,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  function computeSaveIntegrityChecklist(saveState) {
    var st = (saveState && typeof saveState === 'object') ? saveState : null;
    if (!st) return { healthy: false, score: 0, checks: [{ id: 'save_object', ok: false, label: '存档对象缺失' }] };
    var roster = Array.isArray(st.roster) ? st.roster : [];
    var vault = Array.isArray(st.vault) ? st.vault : [];
    var checks = [
      { id: 'integrity_block', ok: !!(st._integrity && typeof st._integrity === 'object'), label: '完整性签名块存在' },
      { id: 'economy_finite', ok: Number.isFinite(Number(st.gold != null ? st.gold : 0)) && Number(st.gold != null ? st.gold : 0) >= 0 && Number.isFinite(Number(st.forgeOre != null ? st.forgeOre : 0)) && Number(st.forgeOre != null ? st.forgeOre : 0) >= 0, label: '金币与锻造矿石非负有限' },
      { id: 'roster_clean', ok: roster.every(function (h) { return h && typeof h === 'object' && (h.hp === undefined || Number.isFinite(Number(h.hp))) && (h.stress === undefined || (Number.isFinite(Number(h.stress)) && Number(h.stress) >= 0 && Number(h.stress) <= 200)); }), label: '英雄生命与压力数值健康（保留装备加成）' },
      { id: 'vault_clean', ok: vault.every(function (it) { return it && typeof it === 'object' && (it.enhance === undefined || Number.isFinite(Number(it.enhance))) && (it.durability === undefined || Number.isFinite(Number(it.durability))); }), label: '仓库装备强化与耐久无NaN' },
      { id: 'week_valid', ok: st.week === undefined || (Number.isFinite(Number(st.week)) && Number(st.week) >= 1), label: '周数计数有效' },
      { id: 'no_proto_settings', ok: !(st.settings && (Object.prototype.hasOwnProperty.call(st.settings, '__proto__') || Object.prototype.hasOwnProperty.call(st.settings, 'constructor'))), label: '设置对象无原型链污染' }
    ];
    var okCnt = checks.filter(function (c) { return c.ok; }).length;
    var score = Math.round((okCnt / checks.length) * 100);
    return { healthy: okCnt === checks.length, score: score, passedCount: okCnt, totalCount: checks.length, checks: checks };
  }

  var SAVE_ERROR_ZH_MAP = {
    empty_input: '存档内容为空，请选择有效的 JSON 存档文件',
    payload_too_large: '存档体积超过上限（最大 512KB），导入已拒绝',
    invalid_json: '存档文件不是合法的 JSON 格式',
    invalid_root: '存档数据结构异常，缺少根节点对象',
    checksum_mismatch: '存档防篡改校验失败，文件可能已损坏或被修改',
    import_returned_empty: '存档导入未返回有效状态',
    import_exception: '存档导入过程发生异常',
    export_exception: '存档导出过程发生异常'
  };

  function formatSaveErrorZh(errCode) {
    var k = String(errCode == null ? '' : errCode).trim();
    if (!k) return '未知存档校验异常';
    if (Object.prototype.hasOwnProperty.call(SAVE_ERROR_ZH_MAP, k)) return SAVE_ERROR_ZH_MAP[k];
    return /^[a-z0-9_]+$/i.test(k) ? '存档校验异常（格式或签名无效）' : k;
  }

  if (global && global.DDEvents && typeof global.DDEvents.on === 'function') {
    global.DDEvents.on('save:export_request', function (ev) {
      try {
        var snap = exportSaveSnapshot((ev && (ev.state || ev.raw)) || null);
        if (ev && typeof ev.onResult === 'function') ev.onResult({ snapshot: snap });
      } catch (err) {
        var msg = (err && err.message) ? err.message : String(err || 'export_exception');
        if (typeof console !== 'undefined' && console && typeof console.error === 'function') console.error('[DDSaveGuard] save:export_request failed:', msg);
        if (ev && typeof ev.onError === 'function') ev.onError(msg);
      }
    });
    global.DDEvents.on('save:import_request', function (ev) {
      try {
        var res = importSaveSnapshot((ev && (ev.raw || ev.payload || ev.snapshot)) || null);
        if (res && !res.ok && !res.errorZh) res.errorZh = formatSaveErrorZh(res.error);
        global.DDEvents.emit('save:import_done', res || { ok: false, error: 'import_returned_empty', errorZh: formatSaveErrorZh('import_returned_empty') });
      } catch (err) {
        var msg = (err && err.message) ? err.message : String(err || 'import_exception');
        if (typeof console !== 'undefined' && console && typeof console.error === 'function') console.error('[DDSaveGuard] save:import_request failed:', msg);
        global.DDEvents.emit('save:import_done', { ok: false, error: msg, errorZh: formatSaveErrorZh(msg) });
      }
    });
    global.DDEvents.on('save:health_check', function (ev) {
      try {
        var dash = computeSaveHealthDashboard((ev && ev.state) || null, ev || {});
        if (dash && ev && typeof ev.onResult === 'function') ev.onResult({ health: dash });
      } catch (err) {
        var msg = (err && err.message) ? err.message : String(err || 'health_check_exception');
        if (typeof console !== 'undefined' && console && typeof console.error === 'function') console.error('[DDSaveGuard] save:health_check failed:', msg);
        if (ev && typeof ev.onError === 'function') ev.onError(msg);
      }
    });
  }

  global.DDSaveGuard = {
    CURRENT_SCHEMA_VERSION: CURRENT_SCHEMA_VERSION,
    VALID_4K_SPRITES: VALID_4K_SPRITES,
    migrateAndRepairSave: migrateAndRepairSave,
    runOnStoredSave: runOnStoredSave,
    diagnoseSaveHealth: diagnoseSaveHealth,
    exportSaveSnapshot: exportSaveSnapshot,
    importSaveSnapshot: importSaveSnapshot,
    computeSaveHealthDashboard: computeSaveHealthDashboard,
    computeSaveIntegrityChecklist: computeSaveIntegrityChecklist,
    formatSaveErrorZh: formatSaveErrorZh
  };
})(typeof window !== 'undefined' ? window : globalThis);
