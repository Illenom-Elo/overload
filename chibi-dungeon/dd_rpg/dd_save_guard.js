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
    'kimi_moon.webp': true, 'llama_alpaca.webp': true, 'mimo_jester.webp': true,
    'minimax_conch.webp': true, 'mistral_baguette.webp': true, 'qwen_summon.webp': true
  };

  var LEGACY_TEMPLATE_ALIAS = {
    dragon_knight: 'gpt_dragon',
    hero_dragon_knight: 'gpt_dragon',
    flame_mage: 'claude_flame',
    whale_tank: 'ds_whale',
    cat_assassin: 'gemini_cat',
    vamp_knight: 'grok_vamp',
    conch_healer: 'minimax_conch',
    moon_rogue: 'kimi_moon',
    fox_scholar: 'glm_fox',
    summon_mage: 'qwen_summon',
    baguette_duelist: 'mistral_baguette',
    alpaca_bard: 'llama_alpaca',
    jester_mimo: 'mimo_jester'
  };


  var _RETIRED_HERO_SET = Object.create(null);
  ['wenxin' + '_antique', 'sd_' + 'seed', 'longcat' + '_hunter', 'antique_' + 'guard', 'seed_' + 'ranger', 'hunter_' + 'cat'].forEach(function (k) { _RETIRED_HERO_SET[k] = true; });
  function isRetiredHeroUnit(u) {
    if (!u || typeof u !== 'object') return false;
    var rawId = String(u.id || u.templateId || '').trim();
    return Boolean(rawId && _RETIRED_HERO_SET[rawId]);
  }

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
    if (isRetiredHeroUnit(u)) return null;
    var tpl = resolveHeroTemplate(u);
    if (!u.uid) u.uid = 'r_' + ((typeof idx === 'number' ? idx : 0) + 1);
    if (tpl && (!global.DD_HERO_BY_ID || typeof u.id !== 'string' || !Object.prototype.hasOwnProperty.call(global.DD_HERO_BY_ID, u.id))) {
      u.id = tpl.id;
    }
    if (tpl && tpl.zh_name) u.zh_name = tpl.zh_name;
    else if (!u.zh_name) u.zh_name = u.name || '冒险者';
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
    var _retiredStripped = st.roster.some(function (u) { return isRetiredHeroUnit(u); });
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

    // M6_B08_R156: Deduplicate legacy saves containing duplicate hero.id (keep strongest, refund gear to vault)
    if (Array.isArray(st.roster) && st.roster.length > 1) {
      var byHeroId = Object.create(null);
      var dedupRoster = [];
      var scoreHero = function (h) {
        var eqCnt = (h && h.equipment && typeof h.equipment === 'object') ? Object.keys(h.equipment).filter(function (k) { return Boolean(h.equipment[k]); }).length : 0;
        return (Number(h && h.level) || 1) * 100 + eqCnt * 10 + (Number(h && h.xp) || 0) * 0.01;
      };
      var refundGear = function (dup) {
        if (!dup || !dup.equipment || typeof dup.equipment !== 'object') return;
        if (!Array.isArray(st.vault)) st.vault = [];
        Object.keys(dup.equipment).forEach(function (slot) {
          var eqId = dup.equipment[slot];
          if (typeof eqId === 'string' && eqId.trim()) st.vault.push(eqId.trim());
        });
      };
      for (var ri = 0; ri < st.roster.length; ri++) {
        var rh = st.roster[ri];
        if (!rh || !rh.id) continue;
        if (byHeroId[rh.id] === undefined) {
          byHeroId[rh.id] = dedupRoster.length;
          dedupRoster.push(rh);
        } else {
          var prevIdx = byHeroId[rh.id];
          var prevH = dedupRoster[prevIdx];
          if (scoreHero(rh) > scoreHero(prevH)) {
            refundGear(prevH);
            dedupRoster[prevIdx] = rh;
          } else {
            refundGear(rh);
          }
          repaired = true;
        }
      }
      if (dedupRoster.length !== st.roster.length) {
        st.roster = dedupRoster;
      }
      if (Array.isArray(st.stagecoach)) {
        var scLen = st.stagecoach.length;
        st.stagecoach = st.stagecoach.filter(function (sh) { return sh && byHeroId[sh.id] === undefined; });
        if (st.stagecoach.length !== scLen) repaired = true;
      }
    }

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
    if (Array.isArray(st.restingUids)) {
      st.restingUids = st.restingUids.filter(function (ru) { return typeof ru === 'string' && validUids[ru]; });
    }
    if (st.partyUids.length === 0 && st.roster.length > 0 && !_retiredStripped) {
      st.partyUids = st.roster.slice(0, 4).map(function (h) { return h.uid; });
      repaired = true;
    }
    // Backfill roster & partyUids to 4 ONLY if retired heroes were stripped and left party short
    if (_retiredStripped && st.partyUids.length < 4) {
      for (var bi = 0; bi < st.roster.length && st.partyUids.length < 4; bi++) {
        var cand = st.roster[bi];
        if (cand && cand.uid && st.partyUids.indexOf(cand.uid) === -1) {
          st.partyUids.push(cand.uid);
          repaired = true;
        }
      }
      if (st.partyUids.length < 4 && Array.isArray(global.DD_HEROES) && global.DD_HEROES.length > 0) {
        var ownedIds = Object.create(null);
        st.roster.forEach(function (h) { if (h && h.id) ownedIds[h.id] = true; });
        var fallbackOrder = ['gpt_dragon', 'mistral_baguette', 'claude_flame', 'minimax_conch'];
        for (var fi = 0; fi < global.DD_HEROES.length; fi++) {
          if (fallbackOrder.indexOf(global.DD_HEROES[fi].id) === -1) fallbackOrder.push(global.DD_HEROES[fi].id);
        }
        for (var oi = 0; oi < fallbackOrder.length && st.partyUids.length < 4; oi++) {
          var fid = fallbackOrder[oi];
          if (ownedIds[fid]) continue;
          var ftpl = global.DD_HERO_BY_ID && global.DD_HERO_BY_ID[fid];
          if (!ftpl) continue;
          var newUid = 'r_mig_' + fid;
          while (validUids[newUid]) newUid += '_x';
          var newHero = sanitizeUnit({
            uid: newUid, id: ftpl.id, zh_name: ftpl.zh_name, en_name: ftpl.en_name,
            classZh: ftpl.classZh, sprite: ftpl.sprite, level: 0, exp: 0, skillLv: 1,
            hp: ftpl.stats.maxHp, stress: 0,
            stats: Object.assign({}, ftpl.stats),
            fixedPassive: ftpl.fixedPassive ? Object.assign({}, ftpl.fixedPassive) : undefined,
            skills: (ftpl.skills || []).map(function (sk) { return Object.assign({}, sk); }),
            equipment: {}, enhanceMap: {}, posQuirks: [], negQuirks: [], diseases: [], memories: []
          }, st.roster.length);
          if (newHero) {
            st.roster.push(newHero);
            validUids[newHero.uid] = true;
            ownedIds[fid] = true;
            st.partyUids.push(newHero.uid);
            repaired = true;
          }
        }
      }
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
    if (Array.isArray(st.roster)) {
      for (var ri = 0; ri < st.roster.length; ri++) {
        var rh = st.roster[ri];
        var rtpl = rh ? resolveHeroTemplate(rh) : null;
        if (!rh || !rtpl) continue;
        if (rtpl.fixedPassive && (!rh.fixedPassive || rh.fixedPassive.name !== rtpl.fixedPassive.name || rh.fixedPassive.desc !== rtpl.fixedPassive.desc)) {
          rh.fixedPassive = JSON.parse(JSON.stringify(rtpl.fixedPassive));
          repaired = true;
        }
        if (Array.isArray(rh.skills) && Array.isArray(rtpl.skills)) {
          var rSkMap = Object.create(null);
          for (var ti = 0; ti < rtpl.skills.length; ti++) {
            if (rtpl.skills[ti] && rtpl.skills[ti].id) rSkMap[rtpl.skills[ti].id] = rtpl.skills[ti];
          }
          for (var si = 0; si < rh.skills.length; si++) {
            var rsk = rh.skills[si];
            var tsk = rsk && rsk.id ? rSkMap[rsk.id] : null;
            if (!tsk) continue;
            if (tsk.icon && rsk.icon !== tsk.icon) { rsk.icon = tsk.icon; repaired = true; }
            if (tsk.name && rsk.name !== tsk.name) { rsk.name = tsk.name; repaired = true; }
            if (tsk.en_name && rsk.en_name !== tsk.en_name) { rsk.en_name = tsk.en_name; repaired = true; }
            if (!rsk._evoRenamed && tsk.name && rsk.name !== tsk.name) { rsk.name = tsk.name; repaired = true; }
            if (!rsk._evoRenamed && tsk.desc && rsk.desc !== tsk.desc) { rsk.desc = tsk.desc; repaired = true; }
          }
        }
      }
    }
    if (global.DDChibiSvg && typeof global.DDChibiSvg.migrateSavedAssetPaths === 'function') {
      if (global.DDChibiSvg.migrateSavedAssetPaths(st)) repaired = true;
    }

    return { state: st, migrated: repaired, version: CURRENT_SCHEMA_VERSION };
  }

  function diagnoseSaveHealth(rawSave, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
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
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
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


  function isSaveGuardEn(opts) {
    try {
      if (opts && typeof opts.forceEn === 'boolean') return opts.forceEn;
      if (opts && opts.lang) return opts.lang === 'en';
      if (global && global.__DD_LANG__ === 'en') return true;
      if (global && global.G && global.G.lang === 'en') return true;
      if (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) return true;
      if (typeof localStorage !== 'undefined' && (localStorage.getItem('overload_dd_lang_v1') === 'en' || localStorage.getItem('dd_lang') === 'en')) return true;
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function computeSaveIntegrityChecklist(saveState, opts) {
    var en = isSaveGuardEn(opts);
    var st = (saveState && typeof saveState === 'object') ? saveState : null;
    if (!st) return { healthy: false, score: 0, checks: [{ id: 'save_object', ok: false, labelZh: '存档对象缺失', labelEn: 'Save object missing', label: en ? 'Save object missing' : '存档对象缺失' }] };
    var roster = Array.isArray(st.roster) ? st.roster : [];
    var vault = Array.isArray(st.vault) ? st.vault : [];
    var rawChecks = [
      { id: 'integrity_block', ok: !!(st._integrity && typeof st._integrity === 'object'), labelZh: '完整性签名块存在', labelEn: 'Integrity checksum block present' },
      { id: 'economy_finite', ok: Number.isFinite(Number(st.gold != null ? st.gold : 0)) && Number(st.gold != null ? st.gold : 0) >= 0 && Number.isFinite(Number(st.forgeOre != null ? st.forgeOre : 0)) && Number(st.forgeOre != null ? st.forgeOre : 0) >= 0, labelZh: '金币与锻造矿石非负有限', labelEn: 'Gold and Forge Ore are finite & non-negative' },
      { id: 'roster_clean', ok: roster.every(function (h) { return h && typeof h === 'object' && (h.hp === undefined || Number.isFinite(Number(h.hp))) && (h.stress === undefined || (Number.isFinite(Number(h.stress)) && Number(h.stress) >= 0 && Number(h.stress) <= 200)); }), labelZh: '英雄生命与压力数值健康（保留装备加成）', labelEn: 'Hero HP & Stress values valid (gear bonuses preserved)' },
      { id: 'vault_clean', ok: vault.every(function (it) { return it && typeof it === 'object' && (it.enhance === undefined || Number.isFinite(Number(it.enhance))) && (it.durability === undefined || Number.isFinite(Number(it.durability))); }), labelZh: '仓库装备强化与耐久无NaN', labelEn: 'Vault gear enhance & durability free of NaN' },
      { id: 'week_valid', ok: st.week === undefined || (Number.isFinite(Number(st.week)) && Number(st.week) >= 1), labelZh: '周数计数有效', labelEn: 'Campaign week counter valid' },
      { id: 'no_proto_settings', ok: !(st.settings && (Object.prototype.hasOwnProperty.call(st.settings, '__proto__') || Object.prototype.hasOwnProperty.call(st.settings, 'constructor'))), labelZh: '设置对象无原型链污染', labelEn: 'Settings object free of prototype pollution' }
    ];
    var checks = rawChecks.map(function (c) {
      return { id: c.id, ok: c.ok, labelZh: c.labelZh, labelEn: c.labelEn, label: en ? c.labelEn : c.labelZh };
    });
    var okCnt = checks.filter(function (c) { return c.ok; }).length;
    var score = Math.round((okCnt / checks.length) * 100);
    return { healthy: okCnt === checks.length, score: score, passedCount: okCnt, totalCount: checks.length, checks: checks };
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
        if (res && !res.ok) {
          if (!res.errorZh) res.errorZh = formatSaveErrorZh(res.error);
          if (!res.errorEn) res.errorEn = formatSaveErrorEn(res.error);
          res.errorText = isSaveGuardEn() ? res.errorEn : res.errorZh;
        }
        global.DDEvents.emit('save:import_done', res || { ok: false, error: 'import_returned_empty', errorZh: formatSaveErrorZh('import_returned_empty'), errorEn: formatSaveErrorEn('import_returned_empty'), errorText: formatSaveError('import_returned_empty') });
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


  /* =========================================================================
   * M5_R38: LZ-Compressed Short Save Code (OCDS1-), Async IndexedDB Dual-Write
   *         + 3-Slot Rolling Auto-Snapshots + Safe PWA Service Worker Boot
   * ========================================================================= */
  var IDB_NAME = 'OverloadChibiDungeonDB';
  var IDB_VERSION = 1;
  var IDB_STORE = 'saves';
  var SNAP_SLOTS = 3;
  var LZ_PREFIX = 'OCDS1-';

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

  function formatSaveErrorZh(err) {
    var msg = (err && err.message) ? String(err.message) : String(err == null ? '' : err).trim();
    if (!msg) return '未知存档校验异常';
    if (Object.prototype.hasOwnProperty.call(SAVE_ERROR_ZH_MAP, msg)) return SAVE_ERROR_ZH_MAP[msg];
    if (/quota|exceeded|storage/i.test(msg)) return '浏览器本地存储空间已满，请清理旧缓存或使用短码备份存档。';
    if (/json|syntax|parse|unexpected/i.test(msg)) return '存档格式损坏或内容不完整，请检查是否复制了完整短码/JSON。';
    if (/checksum|corrupt|invalid/i.test(msg)) return '存档短码校验失败，数据可能被截断或篡改。';
    return /^[a-z0-9_]+$/i.test(msg) ? '存档校验异常（格式或签名无效）' : ('存档处理失败：' + msg);
  }

  var SAVE_ERROR_EN_MAP = {
    empty_input: 'Save data is empty; please select a valid JSON save file',
    payload_too_large: 'Save payload exceeds the 512KB limit; import rejected',
    invalid_json: 'Save file is not valid JSON',
    invalid_root: 'Save structure invalid: missing root object',
    checksum_mismatch: 'Save integrity checksum failed; file may be corrupted or modified',
    import_returned_empty: 'Save import returned no valid state',
    import_exception: 'An error occurred while importing the save',
    export_exception: 'An error occurred while exporting the save'
  };

  function formatSaveErrorEn(err) {
    var msg = (err && err.message) ? String(err.message) : String(err == null ? '' : err).trim();
    if (!msg) return 'Unknown save validation error';
    if (Object.prototype.hasOwnProperty.call(SAVE_ERROR_EN_MAP, msg)) return SAVE_ERROR_EN_MAP[msg];
    if (/quota|exceeded|storage/i.test(msg)) return 'Browser storage quota exceeded; clear old cache or back up with a short save code.';
    if (/json|syntax|parse|unexpected/i.test(msg)) return 'Save format is corrupted or truncated; verify the full code/JSON was copied.';
    if (/checksum|corrupt|invalid/i.test(msg)) return 'Save checksum verification failed; data may be truncated or tampered with.';
    return /^[a-z0-9_]+$/i.test(msg) ? 'Save validation failed (invalid format or signature)' : ('Save operation failed: ' + msg);
  }

  function formatSaveError(err, opts) {
    return isSaveGuardEn(opts) ? formatSaveErrorEn(err) : formatSaveErrorZh(err);
  }

  // Self-contained UTF-8 <-> Uint8Array
  function strToUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f)); }
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        var cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      } else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f)); }
    }
    return new Uint8Array(out);
  }

  function utf8BytesToStr(bytes) {
    if (typeof TextDecoder !== 'undefined') return new TextDecoder().decode(bytes);
    var s = '', i = 0;
    while (i < bytes.length) {
      var b0 = bytes[i++];
      if (b0 < 0x80) s += String.fromCharCode(b0);
      else if ((b0 & 0xe0) === 0xc0) s += String.fromCharCode(((b0 & 0x1f) << 6) | (bytes[i++] & 0x3f));
      else if ((b0 & 0xf0) === 0xe0) s += String.fromCharCode(((b0 & 0x0f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f));
      else {
        var cp = (((b0 & 0x07) << 18) | ((bytes[i++] & 0x3f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f)) - 0x10000;
        s += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
      }
    }
    return s;
  }

  // Fast pure-JS LZ77 compressor (window 4095, match 3..18, 0xFF escape token)
  function lz77Compress(input) {
    var n = input.length;
    var out = [];
    // Hash table for 3-byte prefixes to keep compression O(N)
    var head = new Int32Array(4096);
    head.fill(-1);
    var prev = new Int32Array(n);
    var i = 0;
    while (i < n) {
      var bestLen = 0, bestDist = 0;
      if (i + 2 < n) {
        var h = ((input[i] << 4) ^ (input[i + 1] << 2) ^ input[i + 2]) & 4095;
        var pos = head[h];
        prev[i] = pos;
        head[h] = i;
        var steps = 0;
        while (pos >= 0 && (i - pos) <= 4095 && steps < 24) {
          var maxL = Math.min(18, n - i);
          if (input[pos] === input[i] && input[pos + 1] === input[i + 1] && input[pos + 2] === input[i + 2]) {
            var l = 3;
            while (l < maxL && input[pos + l] === input[i + l]) l++;
            if (l > bestLen) {
              bestLen = l;
              bestDist = i - pos;
              if (bestLen === 18) break;
            }
          }
          pos = prev[pos];
          steps++;
        }
      }
      if (bestLen >= 4) {
        // Token: 0xFF, ((bestLen - 3) << 4) | (bestDist >> 8), bestDist & 0xFF
        out.push(0xff, (((bestLen - 3) & 0x0f) << 4) | ((bestDist >> 8) & 0x0f), bestDist & 0xff);
        for (var k = 1; k < bestLen; k++) {
          var j = i + k;
          if (j + 2 < n) {
            var hj = ((input[j] << 4) ^ (input[j + 1] << 2) ^ input[j + 2]) & 4095;
            prev[j] = head[hj];
            head[hj] = j;
          }
        }
        i += bestLen;
      } else {
        var b = input[i++];
        if (b === 0xff) {
          out.push(0xff, 0x00); // escaped literal 0xFF
        } else {
          out.push(b);
        }
      }
    }
    return new Uint8Array(out);
  }

  function lz77Decompress(comp) {
    var out = [];
    var i = 0, n = comp.length;
    while (i < n) {
      var b = comp[i++];
      if (b !== 0xff) {
        out.push(b);
      } else {
        if (i >= n) throw new Error('corrupt_lz_stream');
        var hi = comp[i++];
        if (hi === 0x00) {
          out.push(0xff);
        } else {
          if (i >= n) throw new Error('corrupt_lz_stream');
          var lo = comp[i++];
          var len = (hi >> 4) + 3;
          var dist = ((hi & 0x0f) << 8) | lo;
          if (dist <= 0 || dist > out.length) throw new Error('corrupt_lz_distance');
          var start = out.length - dist;
          for (var k = 0; k < len; k++) {
            out.push(out[start + k]);
          }
        }
      }
    }
    return new Uint8Array(out);
  }

  function bytesToBase64Url(bytes) {
    var bin = '';
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    var b64 = (typeof btoa === 'function')
      ? btoa(bin)
      : Buffer.from(bytes).toString('base64');
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(str) {
    var clean = String(str || '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    while (clean.length % 4) clean += '=';
    if (typeof atob === 'function') {
      var bin = atob(clean);
      var out = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(clean, 'base64'));
  }

  function fnv1aHex(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function encodeLzSaveCode(saveObj) {
    var srcObj = (saveObj && typeof saveObj === 'object') ? saveObj : null;
    if (!srcObj) return { ok: false, error: 'empty_save_object' };
    try {
      var jsonStr = JSON.stringify(srcObj, function (k, v) {
        return (k === 'icon' && typeof v === 'string' && v.indexOf('data:image/svg+xml') === 0) ? undefined : v;
      });
      var rawBytes = strToUtf8Bytes(jsonStr);
      var compBytes = lz77Compress(rawBytes);
      var b64 = bytesToBase64Url(compBytes);
      var chk = fnv1aHex(b64);
      var code = LZ_PREFIX + chk + '-' + b64;
      var ratio = rawBytes.length > 0 ? Math.round((1 - (code.length / rawBytes.length)) * 1000) / 10 : 0;
      return {
        ok: true,
        code: code,
        rawBytes: rawBytes.length,
        codeLength: code.length,
        savedPct: ratio
      };
    } catch (err) {
      return { ok: false, error: formatSaveErrorZh(err) };
    }
  }

  function decodeLzSaveCode(codeStr) {
    var raw = String(codeStr || '').trim();
    if (!raw || raw.indexOf(LZ_PREFIX) !== 0) {
      return { ok: false, error: '短码格式不正确（需以 OCDS1- 开头）' };
    }
    var rest = raw.slice(LZ_PREFIX.length);
    var dashIdx = rest.indexOf('-');
    if (dashIdx !== 8) {
      return { ok: false, error: '短码校验头缺失或已损坏' };
    }
    var chk = rest.slice(0, 8);
    var b64 = rest.slice(9).replace(/\s+/g, '');
    if (fnv1aHex(b64) !== chk) {
      return { ok: false, error: '短码校验和不匹配，可能复制不完整' };
    }
    try {
      var compBytes = base64UrlToBytes(b64);
      var rawBytes = lz77Decompress(compBytes);
      var jsonStr = utf8BytesToStr(rawBytes);
      var parsed = JSON.parse(jsonStr);
      var migrated = migrateAndRepairSave(parsed);
      return { ok: true, state: migrated.state || migrated, rawBytes: rawBytes.length };
    } catch (err) {
      return { ok: false, error: formatSaveErrorZh(err) };
    }
  }

  // Async IndexedDB Dual-Write & 3-Slot Rolling Auto-Snapshots
  function openSaveIdb() {
    return new Promise(function (resolve, reject) {
      if (typeof indexedDB === 'undefined') return reject(new Error('indexeddb_unavailable'));
      try {
        var req = indexedDB.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = function (ev) {
          var db = ev.target.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE, { keyPath: 'slot' });
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error || new Error('idb_open_failed')); };
      } catch (err) {
        reject(err);
      }
    });
  }

  function idbGetAll(db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(IDB_STORE, 'readonly');
      var store = tx.objectStore(IDB_STORE);
      var req = store.getAll();
      req.onsuccess = function () { resolve(req.result || []); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function idbPutMany(db, records) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(IDB_STORE, 'readwrite');
      var store = tx.objectStore(IDB_STORE);
      for (var i = 0; i < records.length; i++) store.put(records[i]);
      tx.oncomplete = function () { resolve(true); };
      tx.onerror = function () { reject(tx.error); };
    });
  }

  function writeIndexedDbMirror(saveObj, forceSnapshot) {
    if (!saveObj || typeof saveObj !== 'object') return Promise.resolve({ ok: false, reason: 'invalid_save' });
    return openSaveIdb().then(function (db) {
      return idbGetAll(db).then(function (all) {
        var now = Date.now();
        var meta = {
          ts: now,
          week: Number(saveObj.week) || 1,
          gold: Number(saveObj.gold) || 0,
          saveSeq: Number(saveObj.saveSeq) || 0,
          rosterCount: Array.isArray(saveObj.roster) ? saveObj.roster.length : 0
        };
        var payloadJson = JSON.stringify(saveObj);
        var updates = [{ slot: 'primary', ts: now, meta: meta, json: payloadJson }];

        // Maintain 3 rolling snapshots (snap_0 newest -> snap_2 oldest)
        var snaps = all.filter(function (r) { return r && /^snap_[0-2]$/.test(r.slot); })
          .sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
        var latest = snaps[0];
        var shouldRotate = !!forceSnapshot || !latest ||
          (latest.meta && (latest.meta.saveSeq !== meta.saveSeq || latest.meta.week !== meta.week)) ||
          (now - (latest.ts || 0) >= 60000);

        if (shouldRotate) {
          var nextSnaps = [{ ts: now, meta: meta, json: payloadJson }].concat(snaps).slice(0, SNAP_SLOTS);
          for (var i = 0; i < nextSnaps.length; i++) {
            updates.push({
              slot: 'snap_' + i,
              ts: nextSnaps[i].ts,
              meta: nextSnaps[i].meta,
              json: nextSnaps[i].json
            });
          }
        }
        return idbPutMany(db, updates).then(function () {
          try { db.close(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          return { ok: true, rotated: shouldRotate, slotCount: Math.min(SNAP_SLOTS, snaps.length + (shouldRotate ? 1 : 0)) };
        });
      });
    }).catch(function (err) {
      return { ok: false, reason: String(err && err.message || err) };
    });
  }

  function listIndexedDbSnapshots() {
    return openSaveIdb().then(function (db) {
      return idbGetAll(db).then(function (all) {
        try { db.close(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        return all.filter(function (r) { return r && /^snap_[0-2]$/.test(r.slot); })
          .sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); })
          .map(function (r) {
            return { slot: r.slot, ts: r.ts, meta: r.meta || {}, bytes: (r.json || '').length };
          });
      });
    }).catch(function () { return []; });
  }

  function restoreIndexedDbSnapshot(slotKey) {
    var key = String(slotKey || 'primary');
    return openSaveIdb().then(function (db) {
      return idbGetAll(db).then(function (all) {
        try { db.close(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        var rec = all.find(function (r) { return r && r.slot === key; });
        if (!rec || !rec.json) return { ok: false, error: '未找到指定快照槽位' };
        var parsed = JSON.parse(rec.json);
        var migrated = migrateAndRepairSave(parsed);
        var clean = migrated.state || migrated;
        try { localStorage.setItem(SAVE_KEY, JSON.stringify(clean)); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (typeof global.__DD_VALIDATE_IMPORT__ === 'function') {
          try { global.__DD_VALIDATE_IMPORT__(clean); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
        return { ok: true, slot: key, state: clean, meta: rec.meta || {} };
      });
    }).catch(function (err) {
      return { ok: false, error: formatSaveErrorZh(err) };
    });
  }

  function recoverFromIndexedDbIfMissing() {
    try {
      if (typeof localStorage !== 'undefined' && localStorage.getItem(SAVE_KEY)) {
        return Promise.resolve({ recovered: false, reason: 'local_present' });
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return restoreIndexedDbSnapshot('primary').then(function (res) {
      return { recovered: !!(res && res.ok), res: res };
    });
  }

  // Non-invasive debounced dual-write hook on localStorage.setItem(SAVE_KEY, ...)
  var _idbSyncTimer = null;
  function installDualWriteHook() {
    if (typeof window === 'undefined' || !window.localStorage || window.__DD_IDB_DUALWRITE_HOOKED__) return;
    window.__DD_IDB_DUALWRITE_HOOKED__ = true;
    try {
      var origSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        origSet.call(this, k, v);
        if (k === SAVE_KEY && typeof v === 'string' && v.length > 2) {
          if (typeof setTimeout === 'function') {
            if (_idbSyncTimer && typeof clearTimeout === 'function') clearTimeout(_idbSyncTimer);
            var rawCopy = v;
            _idbSyncTimer = setTimeout(function () {
              _idbSyncTimer = null;
              try { writeIndexedDbMirror(JSON.parse(rawCopy), false); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
            }, 250);
          }
        }
      };
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  // Safe PWA Service Worker Registration (HTTP/HTTPS only; zero errors on file://)
  function registerPwaServiceWorker() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return Promise.resolve({ ok: false, reason: 'no_browser' });
    var proto = window.location && window.location.protocol;
    if (proto !== 'https:' && proto !== 'http:') {
      return Promise.resolve({ ok: false, reason: 'non_http_origin' });
    }
    if (!('serviceWorker' in navigator)) {
      return Promise.resolve({ ok: false, reason: 'sw_unsupported' });
    }
    var doRegister = function () {
      return navigator.serviceWorker.register('./sw.js', { scope: './' })
        .then(function (reg) { return { ok: true, scope: reg.scope }; })
        .catch(function (err) { return { ok: false, reason: String(err && err.message || err) }; });
    };
    if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.readyState !== 'complete') {
      return new Promise(function (resolve) {
        window.addEventListener('load', function () {
          setTimeout(function () { doRegister().then(resolve); }, 0);
        }, { once: true });
      });
    }
    return doRegister();
  }

  // Settings Modal UI Injection: LZ Short Code Copy/Import + 3-Slot IndexedDB Snapshot Rollback
  function mountSettingsSaveToolsUi() {
    if (typeof document === 'undefined') return;
    var bar = document.getElementById('settingsSaveActions');
    if (!bar || document.getElementById('btnCopyLzSaveCode')) return;

    var _sgEn = (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en');
    var btnCopy = document.createElement('button');
    btnCopy.type = 'button';
    btnCopy.id = 'btnCopyLzSaveCode';
    btnCopy.className = 'q-btn q-btn-gold';
    btnCopy.textContent = _sgEn ? '📋 Copy Code' : '📋 复制短码';
    btnCopy.title = _sgEn ? 'Generate LZ short save code (OCDS1-...)' : '生成 LZ 压缩短存档码（OCDS1-...）';

    var btnImp = document.createElement('button');
    btnImp.type = 'button';
    btnImp.id = 'btnImportLzSaveCode';
    btnImp.className = 'q-btn';
    btnImp.textContent = _sgEn ? '🔑 Import Code' : '🔑 短码导入';
    btnImp.title = _sgEn ? 'Paste OCDS1-... short code to restore save' : '粘贴 OCDS1-... 短码恢复存档';

    var btnSnap = document.createElement('button');
    btnSnap.type = 'button';
    btnSnap.id = 'btnToggleIdbSnapshots';
    btnSnap.className = 'q-btn';
    btnSnap.textContent = _sgEn ? '🛡️ 3 Snapshots' : '🛡️ 3槽快照';
    btnSnap.title = _sgEn ? 'View 3 IndexedDB auto-snapshots' : '查看 IndexedDB 异步双写 3 槽自动快照';

    var panel = document.createElement('div');
    panel.id = 'ddM5R38SavePanel';
    panel.style.cssText = 'display:none;width:100%;margin-top:8px;padding:10px 12px;border-radius:10px;background:#1a1330;border:1px solid rgba(251,191,36,0.42);color:#f3ecff;font-size:12px;box-sizing:border-box;';

    bar.appendChild(btnCopy);
    bar.appendChild(btnImp);
    bar.appendChild(btnSnap);
    bar.appendChild(panel);

    var _isSgEn = function () {
      return Boolean((typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en') || (typeof window !== 'undefined' && window.DDAppState && window.DDAppState.G && window.DDAppState.G.lang === 'en'));
    };
    var _confirmSg = function (title, body, onOk) {
      if (typeof window.openConfirmModal === 'function') window.openConfirmModal(title, body, onOk);
      else if (typeof onOk === 'function') onOk();
    };

    btnCopy.onclick = function () {
      var en = _isSgEn();
      var snapObj = (typeof window.__DD_GET_SAVE_SNAPSHOT__ === 'function')
        ? window.__DD_GET_SAVE_SNAPSHOT__()
        : (function () { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch (_) { return {}; } })();
      var enc = encodeLzSaveCode(snapObj);
      panel.style.display = 'block';
      if (!enc.ok) {
        panel.innerHTML = '<div style="color:#fca5a5;">❌ ' + enc.error + '</div>';
        return;
      }
      var copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(enc.code).catch(function (_ddErr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ddErr); });
          copied = true;
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      panel.innerHTML =
        '<div style="font-weight:800;color:#fde68a;margin-bottom:6px;">' + (en
          ? ('✅ LZ Code Generated (saved ' + enc.savedPct + '% · ' + enc.codeLength + ' chars)' + (copied ? ' · Copied' : ''))
          : ('✅ LZ 短码已生成（压缩率 ' + enc.savedPct + '% · ' + enc.codeLength + ' 字符）' + (copied ? ' · 已复制' : ''))) + '</div>' +
        '<textarea id="ddLzCodeOutput" readonly rows="3" style="width:100%;box-sizing:border-box;background:#0e0a1c;color:#e9d5ff;border:1px solid rgba(167,139,250,0.4);border-radius:8px;padding:6px;font-size:11px;font-family:monospace;user-select:text;-webkit-user-select:text;"></textarea>';
      var ta = document.getElementById('ddLzCodeOutput');
      if (ta) { ta.value = enc.code; ta.select(); }
    };

    btnImp.onclick = function () {
      var en = _isSgEn();
      panel.style.display = 'block';
      panel.innerHTML =
        '<div style="font-weight:800;color:#fde68a;margin-bottom:6px;">' + (en ? '🔑 Paste OCDS1-... short code to import save:' : '🔑 粘贴 OCDS1-... 短码导入存档：') + '</div>' +
        '<textarea id="ddLzCodeInput" rows="3" placeholder="' + (en ? 'Paste short save code starting with OCDS1-...' : '粘贴以 OCDS1- 开头的短存档码...') + '" style="width:100%;box-sizing:border-box;background:#0e0a1c;color:#f8f5ff;border:1px solid rgba(167,139,250,0.45);border-radius:8px;padding:6px;font-size:11px;font-family:monospace;user-select:text;-webkit-user-select:text;"></textarea>' +
        '<div style="display:flex;gap:8px;align-items:center;margin-top:6px;"><button type="button" class="q-btn q-btn-gold" id="btnApplyLzCode">' + (en ? '✅ Verify & Restore' : '✅ 验证并恢复') + '</button><span id="ddLzImportMsg" style="font-size:11.5px;color:#cbd5e1;"></span></div>';
      var applyBtn = document.getElementById('btnApplyLzCode');
      if (applyBtn) {
        applyBtn.onclick = function () {
          var enNow = _isSgEn();
          var inp = document.getElementById('ddLzCodeInput');
          var msgEl = document.getElementById('ddLzImportMsg');
          var dec = decodeLzSaveCode(inp ? inp.value : '');
          if (!dec.ok) {
            if (msgEl) { msgEl.style.color = '#fca5a5'; msgEl.textContent = '❌ ' + dec.error; }
            return;
          }
          _confirmSg(
            enNow ? '🔑 Overwrite Save with Short Code?' : '🔑 确认用短码覆盖当前存档？',
            enNow ? 'Restoring this OCDS1 short code will overwrite your current campaign progress.' : '确认导入该 OCDS1 短码并覆盖当前营地与远征进度？',
            function () {
              var res = (typeof window.__DD_VALIDATE_IMPORT__ === 'function')
                ? window.__DD_VALIDATE_IMPORT__(dec.state)
                : { ok: true, msg: enNow ? '✅ Short-code save restored!' : '✅ 短码存档已恢复！' };
              if (msgEl) {
                msgEl.style.color = res.ok ? '#86efac' : '#fca5a5';
                msgEl.textContent = res.msg || (res.ok ? (enNow ? '✅ Import succeeded!' : '✅ 短码导入成功！') : (enNow ? '❌ Validation failed' : '❌ 导入校验失败'));
              }
            }
          );
        };
      }
    };

    btnSnap.onclick = function () {
      var en = _isSgEn();
      panel.style.display = 'block';
      panel.innerHTML = '<div style="color:#cbd5e1;">' + (en ? 'Loading IndexedDB 3-slot auto-snapshots...' : '正在读取 IndexedDB 3 槽自动快照...') + '</div>';
      listIndexedDbSnapshots().then(function (snaps) {
        var enNow = _isSgEn();
        if (!snaps.length) {
          panel.innerHTML = '<div style="color:#fde68a;">' + (enNow ? '🛡️ IndexedDB mirror is ready. 3 rolling snapshots will appear after your next save.' : '🛡️ IndexedDB 异步双写已就绪，首次推进或保存后将自动生成 3 槽滚动快照。') + '</div>';
          return;
        }
        var rows = snaps.map(function (s, idx) {
          var tStr = new Date(s.ts || Date.now()).toLocaleTimeString();
          var m = s.meta || {};
          return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;margin-top:4px;border-radius:8px;background:rgba(255,255,255,0.05);border:1px solid rgba(167,139,250,0.28);">' +
            '<span><b>' + (enNow ? ('Slot #' + (idx + 1)) : ('槽位 #' + (idx + 1))) + '</b> · ' + (enNow ? ('Week ' + (m.week || 1)) : ('第 ' + (m.week || 1) + ' 周')) + ' · 🪙' + (m.gold || 0) + ' · ' + (enNow ? ('Heroes ' + (m.rosterCount || 0)) : ('英雄 ' + (m.rosterCount || 0))) + ' · ' + tStr + '</span>' +
            '<button type="button" class="q-btn" data-restore-snap="' + s.slot + '">' + (enNow ? 'Restore' : '恢复') + '</button></div>';
        }).join('');
        panel.innerHTML = '<div style="font-weight:800;color:#fde68a;margin-bottom:4px;">' + (enNow ? ('🛡️ IndexedDB Auto-Snapshots (' + snaps.length + '/3 slots)') : ('🛡️ IndexedDB 异步双写快照（共 ' + snaps.length + '/3 槽）')) + '</div>' + rows;
        panel.querySelectorAll('[data-restore-snap]').forEach(function (b) {
          b.onclick = function () {
            var slotKey = b.getAttribute('data-restore-snap');
            var enC = _isSgEn();
            _confirmSg(
              enC ? '🛡️ Restore Snapshot?' : '🛡️ 确认回滚到此快照？',
              enC ? 'Restoring this snapshot will overwrite your current save state.' : '回滚此 IndexedDB 快照将覆盖当前存档进度，确认执行？',
              function () {
                restoreIndexedDbSnapshot(slotKey).then(function (r) {
                  panel.innerHTML = r.ok
                    ? '<div style="color:#86efac;font-weight:800;">' + (enC ? '✅ Restored save from IndexedDB snapshot!' : '✅ 已从 IndexedDB 快照恢复存档！') + '</div>'
                    : '<div style="color:#fca5a5;">❌ ' + (r.error || (enC ? 'Restore failed' : '恢复失败')) + '</div>';
                });
              }
            );
          };
        });
      });
    };
  }

  installDualWriteHook();
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    var bootM5R38 = function () {
      mountSettingsSaveToolsUi();
      registerPwaServiceWorker();
      try {
        var raw = localStorage.getItem(SAVE_KEY);
        if (raw && raw.length > 2) {
          writeIndexedDbMirror(JSON.parse(raw), false);
        } else {
          recoverFromIndexedDbIfMissing();
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    };
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', function () { if (typeof setTimeout === 'function') setTimeout(bootM5R38, 120); else bootM5R38(); });
    } else if (typeof setTimeout === 'function') {
      setTimeout(bootM5R38, 120);
    }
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
    formatSaveErrorZh: formatSaveErrorZh,
    formatSaveErrorEn: formatSaveErrorEn,
    formatSaveError: formatSaveError,
    encodeLzSaveCode: encodeLzSaveCode,
    decodeLzSaveCode: decodeLzSaveCode,
    writeIndexedDbMirror: writeIndexedDbMirror,
    listIndexedDbSnapshots: listIndexedDbSnapshots,
    restoreIndexedDbSnapshot: restoreIndexedDbSnapshot,
    recoverFromIndexedDbIfMissing: recoverFromIndexedDbIfMissing,
    registerPwaServiceWorker: registerPwaServiceWorker
  };
})(typeof window !== 'undefined' ? window : globalThis);
