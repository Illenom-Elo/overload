/* Overload Chibi-Dungeon — M5_R39
 * 1) UTC Daily Fixed-Seed Challenge (Mulberry32 deterministic PRNG + 8 tactical mutators)
 * 2) OCD1-... Build Share Code (encode / checksum-verified decode / 1-click apply)
 * 3) Canvas 9:16 Battle Report Poster 1-Click PNG Export
 */
(function (global) {
  'use strict';
  if (typeof window === 'undefined' && typeof globalThis === 'undefined') return;
  var root = typeof window !== 'undefined' ? window : globalThis;
  if (root.__DD_M5_R39_LOADED__) return;
  root.__DD_M5_R39_LOADED__ = true;

  var DAILY_REC_KEY = 'dd_m5r39_daily_records_v1';
  var BUILD_PREFIX = 'OCD1-';

  var DAILY_MUTATORS = [
    { id: 'ember_surge', nameZh: '🔥 烬火狂潮', nameEn: 'Ember Surge', descZh: '全员灼烧伤害 +25%，每回合火把光照额外 -3', descEn: '+25% Burn DMG, -3 extra Torch/turn' },
    { id: 'frost_conduct', nameZh: '❄️ 极寒超导', nameEn: 'Frost Conduct', descZh: '冻结与感电触发超导伤害 +30%，敌方首回合护盾 +15%', descEn: '+30% Superconduct DMG, +15% Enemy T1 Shield' },
    { id: 'gale_tempo', nameZh: '⚡ 疾风连携', nameEn: 'Gale Tempo', descZh: '全队速度 +2，敌方暴击率 +8%', descEn: 'Party SPD +2, Enemy CRIT +8%' },
    { id: 'blood_pact', nameZh: '🩸 血月契约', nameEn: 'Blood Pact', descZh: '流血与治疗效果 +20%，压力获取 +15%', descEn: '+20% Bleed/Heal, +15% Stress taken' },
    { id: 'aegis_bastion', nameZh: '🛡️ 圣盾壁垒', nameEn: 'Aegis Bastion', descZh: '开局全队护盾 +18%，Boss 破盾前减伤 +15%', descEn: '+18% Start Shield, Boss +15% DR until broken' },
    { id: 'void_tide', nameZh: '🌀 虚空潮汐', nameEn: 'Void Tide', descZh: '第 3 回合起全员技能冷却 -1，敌方攻击 +12%', descEn: 'T3+ Skill CD -1, Enemy ATK +12%' },
    { id: 'relic_feast', nameZh: '💎 秘宝狂欢', nameEn: 'Relic Feast', descZh: '金币与传家宝掉落 +45%，精英遭遇率提升', descEn: '+45% Gold/Heirloom loot, more Elites' },
    { id: 'desperate_edge', nameZh: '⚔️ 绝境反击', nameEn: 'Desperate Edge', descZh: '生命低于 50% 时伤害 +28% 且暴击 +10%', descEn: 'Below 50% HP: +28% DMG & +10% CRIT' }
  ];

  var DEFAULT_REGIONS = [
    { id: 'northern_frost', zh_name: '极北霜林·黑森冰原', en_name: 'Northern Frost · Blackwood Wastes' },
    { id: 'celtic_mists', zh_name: '迷雾荒原·翡翠异界', en_name: 'Celtic Mists · Emerald Otherworld' },
    { id: 'mediterranean_hades', zh_name: '冥河神殿·地中海废土', en_name: 'Styx Sanctum · Mediterranean Ruins' },
    { id: 'ancient_cradle', zh_name: '两河圣域·须弥魔狱', en_name: 'Ancient Cradle · Sumerian Abyss' },
    { id: 'yomi_hyakki', zh_name: '逢魔东瀛·黄泉百鬼', en_name: 'Yomi Hyakki · Twilight Isles' },
    { id: 'mesoamerica_eclipse', zh_name: '日蚀神庙·米克特兰死界', en_name: 'Eclipse Temple · Mictlan Underworld' },
    { id: 'rlyeh_abyss', zh_name: '拉莱耶深渊·极暗禁区', en_name: "R'lyeh Abyss · Darkest Rift" }
  ];

  var DEFAULT_HEROES = [
    { id: 'gpt_dragon', zh_name: 'GPT 龙娘', en_name: 'GPT Dragon', classZh: '前排 · 防御龙', classEn: 'Frontline · Tank' },
    { id: 'mistral_baguette', zh_name: 'Mistral 法棍猫猫', en_name: 'Mistral Baguette', classZh: '剑士', classEn: 'Duelist' },
    { id: 'claude_flame', zh_name: 'Claude 克劳德', en_name: 'Claude Flame', classZh: '火焰 · 魔法师', classEn: 'Pyromancer' },
    { id: 'minimax_conch', zh_name: 'MiniMax 海螺娘', en_name: 'MiniMax Conch', classZh: '减压 · 辅助', classEn: 'Support · Bard' },
    { id: 'qwen_alch', zh_name: 'Qwen 炼金猫猫', en_name: 'Qwen Alchemist', classZh: '炼金 · 瘟疫', classEn: 'Alchemist · Blight' },
    { id: 'grok_vamp', zh_name: 'Grok 血族领主', en_name: 'Grok Vampire', classZh: '吸血 · 突袭', classEn: 'Vampire · Raider' },
    { id: 'gemini_cat', zh_name: 'Gemini 星猫刺客', en_name: 'Gemini Star Cat', classZh: '连击 · 暴击', classEn: 'Assassin · Crit' },
    { id: 'ds_whale', zh_name: 'DeepSeek 深渊鲸', en_name: 'DeepSeek Whale', classZh: '重装 · 护盾', classEn: 'Heavy · Shield' }
  ];

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fnv1a32(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  function fnv1aHex(str) {
    return fnv1a32(str).toString(16).padStart(8, '0');
  }

  // Deterministic Mulberry32 PRNG
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getUtcDateKey(dateObj) {
    var d = dateObj instanceof Date ? dateObj : new Date();
    var y = d.getUTCFullYear();
    var m = String(d.getUTCMonth() + 1).padStart(2, '0');
    var day = String(d.getUTCDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function getDailyChallengeSpec(dateKeyOpt) {
    var dateKey = (typeof dateKeyOpt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateKeyOpt))
      ? dateKeyOpt
      : getUtcDateKey();
    var seedInt = fnv1a32('OVERLOAD_DD_DAILY_V1_' + dateKey);
    var rng = mulberry32(seedInt);

    var regions = (Array.isArray(root.DD_REGIONS) && root.DD_REGIONS.length) ? root.DD_REGIONS : DEFAULT_REGIONS;
    var heroes = (Array.isArray(root.DD_HEROES) && root.DD_HEROES.length) ? root.DD_HEROES : DEFAULT_HEROES;

    var region = regions[Math.floor(rng() * regions.length)];
    var mutator = DAILY_MUTATORS[Math.floor(rng() * DAILY_MUTATORS.length)];
    var diffId = rng() < 0.55 ? 'veteran' : 'champion';
    var diffZh = diffId === 'champion' ? '冠军试炼' : '老兵征途';
    var diffEn = diffId === 'champion' ? 'Champion Trial' : 'Veteran Quest';

    // Pick 4 distinct featured heroes deterministically
    var pool = heroes.slice();
    var squad = [];
    for (var i = 0; i < 4 && pool.length > 0; i++) {
      var idx = Math.floor(rng() * pool.length);
      var pick = pool.splice(idx, 1)[0];
      squad.push({ id: pick.id, zh_name: pick.zh_name || pick.name || pick.id, en_name: pick.en_name || pick.name_en || pick.zh_name || pick.id, classZh: pick.classZh || '', classEn: pick.classEn || '' });
    }

    var compactDate = dateKey.replace(/-/g, '');
    return {
      dateKey: dateKey,
      seedInt: seedInt,
      seedCode: 'DAILY-' + compactDate + '-' + seedInt.toString(16).padStart(8, '0').toUpperCase(),
      regionId: region.id,
      regionNameZh: region.zh_name || region.name || region.id,
      regionNameEn: region.en_name || region.zh_name || region.name || region.id,
      diffId: diffId,
      diffZh: diffZh,
      diffEn: diffEn,
      mutator: mutator,
      featuredSquad: squad
    };
  }

  function bytesToBase64Url(str) {
    var utf8 = unescape(encodeURIComponent(str));
    var b64 = (typeof btoa === 'function') ? btoa(utf8) : Buffer.from(str, 'utf8').toString('base64');
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToStr(b64u) {
    var clean = String(b64u || '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    while (clean.length % 4) clean += '=';
    if (typeof atob === 'function') return decodeURIComponent(escape(atob(clean)));
    return Buffer.from(clean, 'base64').toString('utf8');
  }

  function getLiveGameState() {
    try {
      if (root.__DD_M5_R37_API__ && typeof root.__DD_M5_R37_API__.getGameState === 'function') {
        return root.__DD_M5_R37_API__.getGameState();
      }
      if (typeof root.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
        return root.__DD_GET_SAVE_SNAPSHOT__();
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return null;
  }

  function encodeBuildShareCode(stateOpt) {
    var g = stateOpt || getLiveGameState();
    if (!g || !Array.isArray(g.roster)) {
      return { ok: false, error: isDailyEn() ? 'No active squad state available' : '当前无可用小队状态' };
    }
    var uids = Array.isArray(g.partyUids) && g.partyUids.length
      ? g.partyUids
      : g.roster.slice(0, 4).map(function (h) { return h.uid; });

    var party = [];
    var heroNames = [];
    for (var i = 0; i < uids.length && party.length < 4; i++) {
      var h = g.roster.find(function (x) { return x.uid === uids[i]; });
      if (!h) continue;
      var eqList = [];
      if (h.equipment && typeof h.equipment === 'object') {
        Object.keys(h.equipment).forEach(function (slot) {
          var item = h.equipment[slot];
          if (typeof item === 'string' && item) eqList.push(item);
          else if (item && typeof item === 'object' && item.id) eqList.push(item.id);
        });
      }
      party.push({
        id: h.id || 'gpt_dragon',
        lv: Number(h.level) || 1,
        p: h.heroPath || 'wanderer',
        e: h.evoBranch || '',
        q: eqList.slice(0, 6)
      });
      heroNames.push(isDailyEn() ? (h.en_name || h.name_en || h.zh_name || h.id) : (h.zh_name || h.id));
    }
    if (!party.length) return { ok: false, error: isDailyEn() ? 'Party is empty; cannot generate build code' : '队伍为空，无法生成构筑码' };

    var payload = {
      v: 1,
      w: Number(g.week) || 1,
      d: (g.exp && g.exp.dailySeed && g.exp.dailySeed.dateKey) ? g.exp.dailySeed.dateKey : getUtcDateKey(),
      r: (g.exp && g.exp.regionId) || 'ruins',
      p: party
    };
    var b64 = bytesToBase64Url(JSON.stringify(payload));
    var chk = fnv1aHex(b64);
    var code = BUILD_PREFIX + chk + '-' + b64;
    return {
      ok: true,
      code: code,
      heroNames: heroNames,
      summaryZh: isDailyEn() ? ('4-Hero Build: ' + heroNames.join(' / ') + ' (Week ' + payload.w + ')') : ('4人构筑：' + heroNames.join(' / ') + '（第 ' + payload.w + ' 周）')
    };
  }

  function decodeBuildShareCode(codeStr) {
    var raw = String(codeStr || '').trim();
    if (!raw || raw.indexOf(BUILD_PREFIX) !== 0) {
      return { ok: false, error: isDailyEn() ? 'Invalid build code format (must start with OCD1-)' : '构筑码格式无效（需以 OCD1- 开头）' };
    }
    var rest = raw.slice(BUILD_PREFIX.length);
    var dash = rest.indexOf('-');
    if (dash !== 8) return { ok: false, error: isDailyEn() ? 'Build code checksum header corrupted' : '构筑码校验头损坏' };
    var chk = rest.slice(0, 8);
    var b64 = rest.slice(9).replace(/\s+/g, '');
    if (fnv1aHex(b64) !== chk) {
      return { ok: false, error: isDailyEn() ? 'Build code checksum mismatch; please copy the full code' : '构筑码校验和不匹配，请检查是否复制完整' };
    }
    try {
      var parsed = JSON.parse(base64UrlToStr(b64));
      if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.p) || !parsed.p.length) {
        return { ok: false, error: isDailyEn() ? 'Incomplete build code payload' : '构筑码数据结构不完整' };
      }
      var cleanParty = parsed.p.slice(0, 4).map(function (m) {
        return {
          id: String(m.id || 'gpt_dragon').replace(/[^a-z0-9_]/gi, ''),
          lv: Math.max(0, Math.min(6, Number(m.lv) || 1)),
          p: String(m.p || 'wanderer').replace(/[^a-z0-9_]/gi, ''),
          e: (m.e === 'branchA' || m.e === 'branchB') ? m.e : '',
          q: Array.isArray(m.q) ? m.q.slice(0, 6).map(function (x) { return String(x).slice(0, 48); }) : []
        };
      });
      var byId = root.DD_HERO_BY_ID || {};
      var names = cleanParty.map(function (m) {
        return isDailyEn() ? ((byId[m.id] && (byId[m.id].en_name || byId[m.id].name_en || byId[m.id].zh_name)) || m.id) : ((byId[m.id] && byId[m.id].zh_name) || m.id);
      });
      return {
        ok: true,
        build: { v: 1, w: Number(parsed.w) || 1, d: String(parsed.d || ''), r: String(parsed.r || 'ruins'), p: cleanParty },
        heroNames: names,
        summaryZh: (isDailyEn() ? 'Decoded Build: ' : '已解析构筑：') + names.join(' / ')
      };
    } catch (err) {
      return { ok: false, error: (isDailyEn() ? 'Build code decode failed: ' : '构筑码解析失败：') + String(err && err.message || err) };
    }
  }

  function applyBuildShareCode(codeStr) {
    var dec = decodeBuildShareCode(codeStr);
    if (!dec.ok) return dec;
    var g = getLiveGameState();
    if (!g || !Array.isArray(g.roster)) return { ok: false, error: isDailyEn() ? 'Game state not ready yet' : '游戏状态尚未就绪' };

    var newUids = [];
    var matchedCount = 0;
    dec.build.p.forEach(function (entry) {
      var hero = g.roster.find(function (h) { return h.id === entry.id && newUids.indexOf(h.uid) === -1; });
      if (hero) {
        if (entry.p) hero.heroPath = entry.p;
        if (entry.e) hero.evoBranch = entry.e;
        newUids.push(hero.uid);
        matchedCount++;
      }
    });
    if (newUids.length && root.__DD_PARTY_API__ && typeof root.__DD_PARTY_API__.applyPartyUids === 'function') {
      // Fill remaining slots from existing roster so squad stays 4 if available
      g.roster.forEach(function (h) {
        if (newUids.length < 4 && newUids.indexOf(h.uid) === -1) newUids.push(h.uid);
      });
      root.__DD_PARTY_API__.applyPartyUids(newUids);
    }
    return {
      ok: true,
      matchedCount: matchedCount,
      heroNames: dec.heroNames,
      summaryZh: isDailyEn() ? ('✅ Build imported (' + matchedCount + '/' + dec.build.p.length + ' roster heroes matched): ' + dec.heroNames.join(' / ')) : ('✅ 已导入构筑（匹配 ' + matchedCount + '/' + dec.build.p.length + ' 名在营英雄）：' + dec.heroNames.join(' / '))
    };
  }

  // Pure Client-Side Canvas 9:16 Battle Report Poster (540x960 crisp PNG)
  function renderBattleReportCardCanvas(opts) {
    if (typeof document === 'undefined') return null;
    opts = opts || {};
    var W = 540, H = 960;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;

    var daily = opts.daily || getDailyChallengeSpec();
    var g = opts.state || getLiveGameState() || {};
    var buildRes = encodeBuildShareCode(g);
    var buildCode = buildRes.ok ? buildRes.code : (BUILD_PREFIX + 'DEMO0000-V1');

    // 1. Dark-fantasy obsidian gradient background
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1d1438');
    bg.addColorStop(0.45, '#120c24');
    bg.addColorStop(1, '#0b0816');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle diagonal arcane grid
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.07)';
    ctx.lineWidth = 1;
    for (var gx = -H; gx < W + H; gx += 36) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx + H * 0.4, H);
      ctx.stroke();
    }

    // Outer gold frame
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(26, 26, W - 52, H - 52);

    var _en = isDailyEn();
    // 2. Header Banner
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(_en ? '⚔️ Overload · Chibi-Dungeon' : '⚔️ 无限超载 · Q版暗黑地牢', 44, 78);

    ctx.fillStyle = '#c4b5fd';
    ctx.font = '600 14.5px system-ui, -apple-system, sans-serif';
    ctx.fillText((_en ? 'UTC Daily Seed Report · ' : 'UTC 每日固定种子战报 · ') + daily.dateKey + ' · ' + daily.seedCode, 44, 108);

    // Divider
    ctx.fillStyle = 'rgba(251, 191, 36, 0.38)';
    ctx.fillRect(44, 126, W - 88, 2);

    // 3. Daily Mutator Highlight Box
    ctx.fillStyle = 'rgba(251, 191, 36, 0.11)';
    ctx.fillRect(44, 146, W - 88, 92);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(44, 146, W - 88, 92);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
    ctx.fillText((_en ? ('Mutator: ' + (daily.mutator.nameEn || daily.mutator.nameZh) + '  [' + daily.diffEn + ']') : ('今日词缀：' + daily.mutator.nameZh + '  [' + daily.diffZh + ']')), 60, 178);
    ctx.fillStyle = '#f3e8ff';
    ctx.font = '500 14px system-ui, -apple-system, sans-serif';
    ctx.fillText((_en ? ('Region: ' + daily.regionNameEn) : ('区域：' + daily.regionNameZh)), 60, 204);
    ctx.fillStyle = '#d8b4fe';
    ctx.fillText(_en ? (daily.mutator.descEn || daily.mutator.descZh) : daily.mutator.descZh, 60, 226);

    // 4. KPI Stats Row (3 cards)
    var kpis = _en ? [
      { label: 'WEEK', val: 'Week ' + (g.week || 1) },
      { label: 'TREASURY', val: '🪙 ' + (g.gold || 650) },
      { label: 'ROSTER', val: (Array.isArray(g.roster) ? g.roster.length : 4) + ' Heroes' }
    ] : [
      { label: '当前周数', val: '第 ' + (g.week || 1) + ' 周' },
      { label: '军资储备', val: '🪙 ' + (g.gold || 650) },
      { label: '在营英雄', val: (Array.isArray(g.roster) ? g.roster.length : 4) + ' 位' }
    ];
    for (var k = 0; k < kpis.length; k++) {
      var kx = 44 + k * 154;
      ctx.fillStyle = 'rgba(139, 92, 246, 0.14)';
      ctx.fillRect(kx, 258, 142, 74);
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.38)';
      ctx.strokeRect(kx, 258, 142, 74);
      ctx.fillStyle = '#c4b5fd';
      ctx.font = '600 13px system-ui, -apple-system, sans-serif';
      ctx.fillText(kpis[k].label, kx + 14, 284);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 21px system-ui, -apple-system, sans-serif';
      ctx.fillText(kpis[k].val, kx + 14, 316);
    }

    // 5. Active 4-Hero Vanguard Squad Section
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(_en ? '🛡️ 4-Hero Expedition Vanguard' : '🛡️ 4 人远征出战编队与流派', 44, 372);

    var uids = Array.isArray(g.partyUids) && g.partyUids.length ? g.partyUids : [];
    var squad = uids.map(function (u) {
      return Array.isArray(g.roster) ? g.roster.find(function (x) { return x.uid === u; }) : null;
    }).filter(Boolean);
    if (!squad.length) squad = daily.featuredSquad;

    for (var s = 0; s < 4; s++) {
      var hy = 390 + s * 86;
      var hero = squad[s] || { zh_name: '待命位', en_name: 'Open Slot', classZh: '自由编队', classEn: 'Flex Slot' };
      ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
      ctx.fillRect(44, hy, W - 88, 74);
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
      ctx.strokeRect(44, hy, W - 88, 74);

      // Rank badge
      ctx.fillStyle = '#4c1d95';
      ctx.fillRect(56, hy + 15, 44, 44);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
      ctx.fillText('R' + (s + 1), 67, hy + 43);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
      ctx.fillText(_en ? (hero.en_name || hero.name_en || hero.zh_name || hero.id || 'Hero') : (hero.zh_name || hero.id || '英雄'), 114, hy + 34);

      ctx.fillStyle = '#a5b4fc';
      ctx.font = '500 13px system-ui, -apple-system, sans-serif';
      var subLine = (_en ? (hero.classEn || hero.classZh || 'Vanguard') : (hero.classZh || '远征先锋')) +
        (hero.level != null ? (' · Lv.' + hero.level) : '') +
        (hero.evoBranch ? (_en ? (' · Evo: ' + (hero.evoBranch === 'branchA' ? 'Path A' : 'Path B')) : (' · 质变:' + (hero.evoBranch === 'branchA' ? '分支A' : '分支B'))) : '');
      ctx.fillText(subLine, 114, hy + 56);
    }

    // 6. Build Share Code & Deterministic Visual Fingerprint Grid
    ctx.fillStyle = 'rgba(15, 10, 30, 0.92)';
    ctx.fillRect(44, 754, W - 88, 152);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.strokeRect(44, 754, W - 88, 152);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(_en ? '🔗 Build Share Code (1-Click Import in Expedition)' : '🔗 构筑分享码（游戏内“远征”一键导入）', 60, 784);

    ctx.fillStyle = '#e9d5ff';
    ctx.font = '600 12px monospace';
    var shortDisplay = buildCode.length > 42 ? (buildCode.slice(0, 42) + '...') : buildCode;
    ctx.fillText(shortDisplay, 60, 812);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 12.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(_en ? 'Copy seed & build code to race today\'s UTC board!' : '扫描/复制同款种子与构筑，挑战今日 UTC 榜单！', 60, 844);
    ctx.fillText(_en ? 'Overload · Chibi Dark Dungeon · 9:16 Run Card' : 'Overload · Chibi Dark Dungeon · 9:16 战报长图', 60, 872);

    // Deterministic 7x7 geometric visual fingerprint matrix on bottom-right
    var fpRng = mulberry32(fnv1a32(buildCode));
    var cell = 11;
    var ox = W - 44 - 16 - 7 * cell;
    var oy = 796;
    ctx.fillStyle = '#1e1638';
    ctx.fillRect(ox - 4, oy - 4, 7 * cell + 8, 7 * cell + 8);
    for (var gy = 0; gy < 7; gy++) {
      for (var gx2 = 0; gx2 < 7; gx2++) {
        if (fpRng() > 0.45) {
          ctx.fillStyle = (gx2 + gy) % 2 === 0 ? '#fbbf24' : '#a78bfa';
          ctx.fillRect(ox + gx2 * cell + 1, oy + gy * cell + 1, cell - 2, cell - 2);
        }
      }
    }

    return canvas;
  }

  function openShareCardModal() {
    if (typeof document === 'undefined') return false;
    var daily = getDailyChallengeSpec();
    var canvas = renderBattleReportCardCanvas({ daily: daily });
    if (!canvas) return false;
    var dataUrl = canvas.toDataURL('image/png');

    var modal = document.getElementById('ddShareCardModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'ddShareCardModal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:10950;background:rgba(6,4,14,0.82);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;';
      document.body.appendChild(modal);
    }
    var _en = isDailyEn();
    modal.style.display = 'flex';
    modal.innerHTML =
      '<div style="max-width:400px;width:100%;max-height:92dvh;overflow-y:auto;background:#16102b;border:1.5px solid rgba(251,191,36,0.65);border-radius:16px;padding:14px;color:#f8f5ff;box-sizing:border-box;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">' +
          '<strong style="color:#fde68a;font-size:15px;">' + (_en ? '📸 9:16 Battle Report Card' : '📸 9:16 战报分享长图') + '</strong>' +
          '<button type="button" id="btnCloseShareCard" class="q-btn q-btn-coral" aria-label="' + (_en ? 'Close battle report card' : '关闭战报长图') + '" title="' + (_en ? 'Close battle report card' : '关闭战报长图') + '" style="min-width:44px;min-height:44px;"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>' +
        '</div>' +
        '<img id="ddShareCardImg" src="' + dataUrl + '" alt="' + (_en ? '9:16 Battle Report Card' : '9:16 战报长图') + '" style="width:100%;height:auto;border-radius:10px;border:1px solid rgba(167,139,250,0.4);display:block;margin-bottom:10px;">' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<a id="btnDownloadSharePng" href="' + dataUrl + '" download="overload_dd_report_' + daily.dateKey.replace(/-/g, '') + '.png" class="q-btn q-btn-gold" style="flex:1 1 160px;text-align:center;text-decoration:none;min-height:44px;display:inline-flex;align-items:center;justify-content:center;">' + (_en ? '💾 Download PNG Card' : '💾 下载 PNG 战报图') + '</a>' +
          '<button type="button" id="btnCopyCodeFromModal" class="q-btn" style="flex:1 1 130px;min-height:44px;">' + (_en ? '🔗 Copy Build Code' : '🔗 复制构筑码') + '</button>' +
        '</div>' +
      '</div>';

    var btnClose = document.getElementById('btnCloseShareCard');
    if (btnClose) btnClose.onclick = function () { try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.65 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } modal.style.display = 'none'; };
    modal.onclick = function (e) { if (e.target === modal) modal.style.display = 'none'; };

    var btnCopy = document.getElementById('btnCopyCodeFromModal');
    if (btnCopy) {
      btnCopy.onclick = function () {
        var enc = encodeBuildShareCode();
        if (enc.ok) copyTextSafe(enc.code);
        try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { pitchMul: enc.ok ? 1.08 : 0.72, gainScale: 0.7 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        btnCopy.textContent = enc.ok ? (_en ? '✅ Copied OCD1' : '✅ 已复制 OCD1') : (_en ? '❌ Export Failed' : '❌ 生成失败');
      };
    }
    return { ok: true, width: canvas.width, height: canvas.height, dataUrlLen: dataUrl.length };
  }


  var _pendingDailySeed = null;

  function seedStrToUint32(seedStr) {
    return fnv1a32(String(seedStr || 'OCD-DEFAULT')) >>> 0;
  }

  function createSeededRng(seedStr) {
    return mulberry32(seedStrToUint32(seedStr));
  }

  function armPendingDailySeed(spec) {
    _pendingDailySeed = spec || null;
    return _pendingDailySeed;
  }

  function consumePendingDailySeed() {
    var s = _pendingDailySeed;
    _pendingDailySeed = null;
    return s;
  }

  function applyDailyMutatorInit(combatState, dailySeed) {
    if (!combatState || !dailySeed || !dailySeed.mutator) return { applied: false };
    var mid = dailySeed.mutator.id;
    combatState.dailySeed = dailySeed;
    var summary = [];
    if (mid === 'frost_conduct' && Array.isArray(combatState.enemies)) {
      combatState.enemies.forEach(function (e) {
        if (!e || e.dead) return;
        var sh = Math.max(1, Math.round((e.maxHp || 20) * 0.15));
        e.shield = (e.shield || 0) + sh;
      });
      summary.push('敌方首回合护盾+15%');
    } else if (mid === 'aegis_bastion' && Array.isArray(combatState.heroes)) {
      combatState.heroes.forEach(function (h) {
        if (!h || h.dead) return;
        var sh = Math.max(1, Math.round((h.maxHp || 30) * 0.18));
        h.shield = (h.shield || 0) + sh;
      });
      summary.push('全队开局护盾+18%');
    } else if (mid === 'gale_tempo') {
      summary.push('全队速度+2/敌暴击+8%');
    } else if (mid === 'void_tide') {
      summary.push('敌方攻击+12%/T3+技能冷却-1');
    } else if (mid === 'ember_surge') {
      summary.push('灼烧+25%/每回合火把-3');
    } else if (mid === 'blood_pact') {
      summary.push('流血与治疗+20%/压力+15%');
    } else if (mid === 'relic_feast') {
      summary.push('金币与传家宝+45%/精英遭遇提升');
    } else if (mid === 'desperate_edge') {
      summary.push('生命<50%伤害+28%/暴击+10%');
    }
    if (Array.isArray(combatState.log)) {
      var _mEn = isDailyEn();
      combatState.log.push(_mEn
        ? ('📅 [Daily Seed ' + dailySeed.seedCode + '] ' + (dailySeed.mutator.nameEn || dailySeed.mutator.nameZh) + ' active: ' + (dailySeed.mutator.descEn || dailySeed.mutator.descZh))
        : ('📅 [每日种子 ' + dailySeed.seedCode + '] ' + dailySeed.mutator.nameZh + ' 生效：' + (summary.join('，') || dailySeed.mutator.descZh)));
    }
    return { applied: true, mutatorId: mid, summary: summary };
  }

  function launchDailyChallenge() {
    var spec = getDailyChallengeSpec();
    try {
      var recs = JSON.parse(localStorage.getItem(DAILY_REC_KEY) || '{}');
      recs[spec.dateKey] = { seedCode: spec.seedCode, attempts: ((recs[spec.dateKey] && recs[spec.dateKey].attempts) || 0) + 1, lastTs: Date.now() };
      localStorage.setItem(DAILY_REC_KEY, JSON.stringify(recs));
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }

    var diffSel = document.getElementById('mapDiffSelect');
    if (diffSel) diffSel.value = spec.diffId;
    var launchBtn = document.querySelector('#regionMapGrid [data-launch="' + spec.regionId + '"]') ||
      document.querySelector('#regionMapGrid [data-launch]');
    if (launchBtn) {
      armPendingDailySeed(spec);
      launchBtn.click();
      var g = getLiveGameState();
      if (g && g.exp && !g.exp.dailySeed) {
        g.exp.dailySeed = spec;
      }
      return { ok: true, spec: spec };
    }
    return { ok: false, spec: spec };
  }

  function copyTextSafe(text) {
    var fallback = function () {
      try {
        if (typeof document === 'undefined') return;
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    };
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).catch(fallback);
      } else {
        fallback();
      }
    } catch (_) { fallback(); }
  }

  function isDailyEn() {
    try {
      if (root && typeof root.__DD_LANG__ === 'string' && root.__DD_LANG__) return /^en/i.test(root.__DD_LANG__);
      if (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) return true;
      var st = getLiveGameState();
      if (st && /^en/i.test(st.lang || '')) return true;
      if (root.G && /^en/i.test(root.G.lang || '')) return true;
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function mountExpeditionDailyHub() {
    if (typeof document === 'undefined') return;
    var secExp = document.getElementById('secExpedition');
    if (!secExp) return;

    var _en = isDailyEn();
    var spec = getDailyChallengeSpec();
    var existing = document.getElementById('ddM5R39HubCard');
    var card = existing || document.createElement('div');
    card.id = 'ddM5R39HubCard';
    card.style.cssText = 'margin:8px 0 12px;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,#1d1438 0%,#120d24 100%);border:1.5px solid rgba(251,191,36,0.52);color:#f5f0ff;';
    card.innerHTML =
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
        '<div>' +
          '<div style="font-size:14.5px;font-weight:900;color:#fde68a;">' + (_en ? ('📅 UTC Daily Fixed-Seed Challenge · ' + escHtml(spec.dateKey)) : ('📅 UTC 每日固定种子挑战 · ' + escHtml(spec.dateKey))) + '</div>' +
          '<div style="font-size:12px;color:#d8ccf0;margin-top:2px;">' + (_en ? ('Seed <b>' + escHtml(spec.seedCode) + '</b> · Region: ' + escHtml(spec.regionNameEn) + ' (' + escHtml(spec.diffEn) + ') · ' + escHtml(spec.mutator.nameEn || spec.mutator.nameZh) + ' (' + escHtml(spec.mutator.descEn || spec.mutator.descZh) + ')') : ('种子 <b>' + escHtml(spec.seedCode) + '</b> · 区域：' + escHtml(spec.regionNameZh) + '（' + escHtml(spec.diffZh) + '）· ' + escHtml(spec.mutator.nameZh) + '（' + escHtml(spec.mutator.descZh) + '）')) + '</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
        '<button type="button" id="btnLaunchDailySeed" class="q-btn q-btn-coral" style="min-height:44px;">' + (_en ? '⚔️ Start Daily Seed Run' : '⚔️ 开启今日固定种子挑战') + '</button>' +
        '<button type="button" id="btnCopyBuildCode" class="q-btn q-btn-gold" style="min-height:44px;">' + (_en ? '🔗 Copy Build Code (OCD1)' : '🔗 复制构筑码 (OCD1)') + '</button>' +
        '<button type="button" id="btnImportBuildCode" class="q-btn" style="min-height:44px;">' + (_en ? '📥 Import Build Code' : '📥 导入构筑码') + '</button>' +
        '<button type="button" id="btnExportShareCard" class="q-btn" style="min-height:44px;">' + (_en ? '📸 Export 9:16 Run Card' : '📸 生成 9:16 战报长图') + '</button>' +
      '</div>' +
      '<div id="ddM5R39InlineBox" style="display:none;margin-top:8px;padding:8px 10px;border-radius:10px;background:#100b1e;border:1px solid rgba(167,139,250,0.4);font-size:12px;"></div>';

    if (!existing) {
      var grid = document.getElementById('regionMapGrid');
      if (grid && grid.parentNode === secExp) secExp.insertBefore(card, grid);
      else secExp.appendChild(card);
    }

    var box = document.getElementById('ddM5R39InlineBox');
    document.getElementById('btnLaunchDailySeed').onclick = function () {
      try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('door_open', { gainScale: 0.78 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      return launchDailyChallenge();
    };
    document.getElementById('btnExportShareCard').onclick = function () {
      try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      return openShareCardModal();
    };

    document.getElementById('btnCopyBuildCode').onclick = function () {
      var enc = encodeBuildShareCode();
      box.style.display = 'block';
      if (!enc.ok) {
        try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.6 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        box.innerHTML = '<span style="color:#fca5a5;">❌ ' + escHtml(enc.error) + '</span>';
        return;
      }
      try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { pitchMul: 1.08, gainScale: 0.72 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      copyTextSafe(enc.code);
      var encSummary = isDailyEn()
        ? (enc.summaryEn || ('Build code exported (' + ((enc.payload && enc.payload.party && enc.payload.party.length) || 4) + ' heroes)'))
        : enc.summaryZh;
      box.innerHTML =
        '<div style="color:#fde68a;font-weight:800;margin-bottom:4px;">✅ ' + escHtml(encSummary) + '</div>' +
        '<input id="ddBuildCodeOut" type="text" readonly aria-label="' + (isDailyEn() ? 'Exported build share code' : '已导出的构筑分享码') + '" style="width:100%;box-sizing:border-box;background:#0a0714;color:#e9d5ff;border:1px solid rgba(167,139,250,0.4);border-radius:6px;padding:6px;font-family:monospace;font-size:11px;user-select:text;-webkit-user-select:text;">';
      var out = document.getElementById('ddBuildCodeOut');
      if (out) { out.value = enc.code; out.select(); }
    };

    document.getElementById('btnImportBuildCode').onclick = function () {
      try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.68 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      box.style.display = 'block';
      box.innerHTML =
        '<div style="color:#fde68a;font-weight:800;margin-bottom:4px;">' + (isDailyEn() ? '📥 Paste OCD1-... Build Share Code:' : '📥 粘贴 OCD1-... 构筑分享码：') + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<input id="ddBuildCodeIn" type="text" placeholder="OCD1-..." aria-label="' + (isDailyEn() ? 'Build share code' : '构筑分享码') + '" style="flex:1 1 200px;background:#0a0714;color:#f8f5ff;border:1px solid rgba(167,139,250,0.45);border-radius:6px;padding:6px;font-family:monospace;font-size:11px;user-select:text;-webkit-user-select:text;">' +
          '<button type="button" id="btnApplyBuildCode" class="q-btn q-btn-gold" style="min-height:44px;">' + (isDailyEn() ? '✅ Apply Build' : '✅ 一键应用构筑') + '</button>' +
        '</div>' +
        '<div id="ddBuildImportStatus" style="margin-top:4px;color:#cbd5e1;"></div>';
      var applyBtn = document.getElementById('btnApplyBuildCode');
      if (applyBtn) {
        applyBtn.onclick = function () {
          var inp = document.getElementById('ddBuildCodeIn');
          var st = document.getElementById('ddBuildImportStatus');
          var res = applyBuildShareCode(inp ? inp.value : '');
          try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx(res.ok ? 'equip' : 'ui_click', res.ok ? { gainScale: 0.78 } : { pitchMul: 0.72, gainScale: 0.6 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          if (st) {
            st.style.color = res.ok ? '#86efac' : '#fca5a5';
            var resMsg = isDailyEn()
              ? (res.summaryEn || ('Applied build (' + (res.matchedCount || 0) + ' heroes matched)'))
              : res.summaryZh;
            st.textContent = res.ok ? ('✅ ' + resMsg) : ('❌ ' + res.error);
          }
        };
      }
    };
  }

  root.DDDailySeedAndShare = {
    DAILY_MUTATORS: DAILY_MUTATORS,
    mulberry32: mulberry32,
    getUtcDateKey: getUtcDateKey,
    getDailyChallengeSpec: getDailyChallengeSpec,
    encodeBuildShareCode: encodeBuildShareCode,
    decodeBuildShareCode: decodeBuildShareCode,
    applyBuildShareCode: applyBuildShareCode,
    renderBattleReportCardCanvas: renderBattleReportCardCanvas,
    openShareCardModal: openShareCardModal,
    launchDailyChallenge: launchDailyChallenge,
    seedStrToUint32: seedStrToUint32,
    createSeededRng: createSeededRng,
    armPendingDailySeed: armPendingDailySeed,
    consumePendingDailySeed: consumePendingDailySeed,
    applyDailyMutatorInit: applyDailyMutatorInit,
    mountExpeditionDailyHub: mountExpeditionDailyHub
  };

  if (typeof document !== 'undefined') {
    var boot = function () {
      mountExpeditionDailyHub();
      ['btnLangHamlet', 'btnLangStage', 'tabExpedition'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) {
          el.addEventListener('click', function () {
            if (typeof setTimeout === 'function') setTimeout(mountExpeditionDailyHub, 50);
            else mountExpeditionDailyHub();
          });
        }
      });
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('dd:lang-changed', function () { mountExpeditionDailyHub(); });
      }
    };
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', function () {
        if (typeof setTimeout === 'function') setTimeout(boot, 100); else boot();
      });
    } else if (typeof setTimeout === 'function') {
      setTimeout(boot, 100);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
