/* ============================================================================
 * dd_mech_ui_bridge.js — M4_R69 Unified UI & Sanctuary Evolution Bridge
 * Exposes all 268 independent mechanisms (140 Unique Gear + 15 Hero Class Relics
 * + 42 Region Set 4p/6p + 41 Boss/Monster/Elite AI + 30 Hero Evo Matrix branches)
 * directly from live module exports into dd_sanctuary_ux.js, dd_combat_tooltip.js,
 * and index.html with ZERO hardcoded duplication and real player state-mutation
 * for hero.evoBranch (branchA / branchB).
 * ============================================================================ */
(function (global) {
  'use strict';

  const HOOK_ZH = {
    on_hit: '命中时',
    on_hurt: '受击时',
    on_turn_start: '回合开始',
    on_attack_pre: '出手前',
    on_kill: '击杀时',
    on_reaction: '元素反应',
    on_heal: '治疗时',
    on_round_end: '回合结束',
    on_crit: '暴击时',
    on_dodge: '闪避时',
    on_stress: '压力波动',
    on_ally_hurt: '队友受击',
    on_shield_shatter: '破盾时',
    on_boss_phase2: '二阶段',
    on_enemy_turn_start: '敌方回合',
    on_battle_start: '开战时',
    on_death_door: '濒死时',
    on_debuff: '施加减益',
    on_buff: '获得增益',
    on_move: '位移时',
    on_low_hp: '低血量',
    passive: '常驻被动',
  };

  const REGION_ZH = {
    yomi_hyakki: '黄泉百鬼',
    mediterranean: '地中海古域',
    rlyeh: '拉莱耶深渊',
    ancient_china: '古华九州',
    middle_east: '中东沙海',
    northern_frost: '极北冰原',
    central_mountains: '中央山脉',
  };

  const GEAR_SOURCES = [
    ['DDUniqueGearYomi', 'YOMI_GEAR_MECHS', 'yomi_hyakki'],
    ['DDUniqueGearMed', 'MED_GEAR_MECHS', 'mediterranean'],
    ['DDUniqueGearRlyeh', 'RLYEH_GEAR_MECHS', 'rlyeh'],
    ['DDUniqueGearAc', 'AC_GEAR_MECHS', 'ancient_china'],
    ['DDUniqueGearMe', 'ME_GEAR_MECHS', 'middle_east'],
    ['DDUniqueGearNf', 'NF_GEAR_MECHS', 'northern_frost'],
    ['DDUniqueGearCm', 'CM_GEAR_MECHS', 'central_mountains'],
  ];

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function _isBridgeEn() {
    try {
      if (global && global.G && global.G.lang) return global.G.lang === 'en';
      if (typeof document !== 'undefined') {
        var dl = document.documentElement && document.documentElement.lang;
        if (dl && /^en/i.test(dl)) return true;
        var lb = document.getElementById('btnLangHamlet');
        if (lb && /中文|ZH/i.test(lb.textContent || '')) return true;
      }
      if (typeof localStorage !== 'undefined') {
        if (localStorage.getItem('dd_lang') === 'en') return true;
        var raw = localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw && /"lang"\s*:\s*"en"/.test(raw)) return true;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  const HOOK_EN = {
    on_hit: 'On Hit',
    on_hurt: 'When Hit',
    on_turn_start: 'Turn Start',
    on_attack_pre: 'Pre-Attack',
    on_kill: 'On Kill',
    on_reaction: 'On Reaction',
    on_heal: 'On Heal',
    on_round_end: 'Round End',
    on_crit: 'On Crit',
    on_dodge: 'On Dodge',
    on_stress: 'On Stress',
    on_ally_hurt: 'Ally Hit',
    on_shield_shatter: 'Shield Break',
    on_boss_phase2: 'Phase 2',
    on_enemy_turn_start: 'Enemy Turn',
    on_battle_start: 'Battle Start',
    on_death_door: "Death's Door",
    on_debuff: 'On Debuff',
    on_buff: 'On Buff',
    on_move: 'On Move',
    on_low_hp: 'Low HP',
    passive: 'Passive',
  };

  const REGION_EN = {
    yomi_hyakki: 'Yomi Hyakki',
    mediterranean: 'Mediterranean',
    rlyeh: "R'lyeh Abyss",
    ancient_china: 'Ancient China',
    middle_east: 'Middle East',
    northern_frost: 'Northern Frost',
    central_mountains: 'Central Mountains',
  };

  function hookLabel(hook) {
    const k = String(hook || '').trim();
    if (_isBridgeEn()) {
      if (HOOK_EN[k]) return HOOK_EN[k];
      return k ? k.replace(/^on_/, '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'Trigger';
    }
    return HOOK_ZH[k] || '触发时';
  }

  function extractItemId(itemOrId) {
    if (!itemOrId) return '';
    if (typeof itemOrId === 'string') return itemOrId;
    if (typeof itemOrId === 'object') {
      return String(itemOrId.templateId || itemOrId.baseId || itemOrId.id || '');
    }
    return '';
  }

  function _slugToTitleEn(slug) {
    return String(slug || '').replace(/^(yomi|med|rlyeh|ac|me|nf|cm|set_cls|boss)_/i, '')
      .split('_').filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  function _resolveGearEnName(id, entry) {
    if (entry && entry.nameEn) return entry.nameEn;
    try {
      if (global && global.DDI18n && typeof global.DDI18n.equipName === 'function') {
        const loc = global.DDI18n.equipName(id);
        if (loc && !/[\u4e00-\u9fff]/.test(loc)) return loc;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return _slugToTitleEn((entry && entry.uniqueMechId) || id);
  }

  function _resolveGearEnDesc(entry, region) {
    if (entry && entry.descEn) return entry.descEn;
    const hEn = HOOK_EN[(entry && entry.hook) || 'on_hit'] || 'Trigger';
    const rEn = REGION_EN[region] || region || 'Dungeon';
    return hEn + ': triggers ' + _slugToTitleEn((entry && entry.uniqueMechId) || '') + ' (' + rEn + ' unique effect).';
  }

  function getGearMechMeta(itemOrId) {
    const id = extractItemId(itemOrId);
    if (!id) return null;
    for (let i = 0; i < GEAR_SOURCES.length; i++) {
      const [gName, mapKey, region] = GEAR_SOURCES[i];
      const mod = global && global[gName];
      const map = mod && mod[mapKey];
      if (map && Object.prototype.hasOwnProperty.call(map, id)) {
        const entry = map[id];
        return {
          id,
          uniqueMechId: entry.uniqueMechId || id,
          name: entry.name || id,
          nameEn: _resolveGearEnName(id, entry),
          descZh: entry.descZh || '',
          descEn: _resolveGearEnDesc(entry, region),
          hook: entry.hook || 'on_hit',
          hookZh: hookLabel(entry.hook),
          hookEn: HOOK_EN[entry.hook] || String(entry.hook || 'Trigger'),
          region,
          regionZh: REGION_ZH[region] || region,
          regionEn: REGION_EN[region] || region,
        };
      }
    }
    return null;
  }

  function getAllGearMechMetas() {
    const out = [];
    for (let i = 0; i < GEAR_SOURCES.length; i++) {
      const [gName, mapKey, region] = GEAR_SOURCES[i];
      const mod = global && global[gName];
      const map = mod && mod[mapKey];
      if (!map) continue;
      const keys = Object.keys(map);
      for (let k = 0; k < keys.length; k++) {
        const id = keys[k];
        const entry = map[id];
        out.push({
          id,
          uniqueMechId: entry.uniqueMechId || id,
          name: entry.name || id,
          nameEn: _resolveGearEnName(id, entry),
          descZh: entry.descZh || '',
          descEn: _resolveGearEnDesc(entry, region),
          hook: entry.hook || 'on_hit',
          hookZh: hookLabel(entry.hook),
          hookEn: HOOK_EN[entry.hook] || String(entry.hook || 'Trigger'),
          region,
          regionZh: REGION_ZH[region] || region,
          regionEn: REGION_EN[region] || region,
        });
      }
    }
    return out;
  }

  function getRelicMechMeta(setId) {
    if (!setId) return null;
    const mod = global && global.DDRelicMechs;
    const map = mod && mod.CLASS_RELIC_MECHS;
    if (!map || !Object.prototype.hasOwnProperty.call(map, setId)) return null;
    const entry = map[setId];
    const disp = (typeof mod.getRelicMechDisplay === 'function') ? mod.getRelicMechDisplay(setId) : null;
    return {
      setId,
      uniqueMechId: entry.uniqueMechId || setId,
      name: (disp && disp.name) || entry.name || setId,
      nameEn: (disp && disp.nameEn) || entry.nameEn || _slugToTitleEn(entry.uniqueMechId || setId),
      descZh: (disp && disp.desc) || entry.descZh || '',
      descEn: (disp && disp.descEn) || entry.descEn || '',
      costZh: entry.costZh || '',
      costEn: entry.costEn || '',
      hook: entry.hook || 'on_hit',
      hookZh: hookLabel(entry.hook),
      hookEn: HOOK_EN[entry.hook] || String(entry.hook || 'Trigger'),
    };
  }

  function getSetMechMeta(setId) {
    if (!setId) return null;
    const mod = global && global.DDSetMechs;
    const map = mod && mod.REGION_SET_MECHS;
    if (!map || !Object.prototype.hasOwnProperty.call(map, setId)) return null;
    const entry = map[setId];
    const ddSet = (global && global.DD_SET_BY_ID && Object.prototype.hasOwnProperty.call(global.DD_SET_BY_ID, setId) && global.DD_SET_BY_ID[setId]) || (global && global.DD_SETS && global.DD_SETS[setId]) || null;
    const setZh = (ddSet && (ddSet.zh || ddSet.name)) || '区域套装';
    const setEn = (ddSet && (ddSet.en || ddSet.nameEn)) || 'Regional Set';
    const d4 = (typeof mod.getSetMechDisplay === 'function') ? mod.getSetMechDisplay(setId, 'p4') : null;
    const d6 = (typeof mod.getSetMechDisplay === 'function') ? mod.getSetMechDisplay(setId, 'p6') : null;
    const p4Zh = (d4 && d4.name) || (entry.p4 && (entry.p4.nameZh || entry.p4.name)) || (ddSet && ddSet.p4Title) || (setZh + '·四件套战术特效');
    const p6Zh = (d6 && d6.name) || (entry.p6 && (entry.p6.nameZh || entry.p6.name)) || (ddSet && ddSet.p6Title) || (setZh + '·六件套基石律令');
    const p4En = (d4 && d4.nameEn) || (setEn + ' · 4pc Tactical Proc');
    const p6En = (d6 && d6.nameEn) || (setEn + ' · 6pc Keystone Decree');
    return {
      setId,
      setZh,
      setEn,
      p4: entry.p4 ? {
        uniqueMechId: entry.p4.uniqueMechId || (setId + '_p4'),
        nameZh: p4Zh,
        nameEn: p4En,
        descZh: (d4 && d4.desc) || (entry.p4 && entry.p4.descZh) || '',
        descEn: (d4 && d4.descEn) || (ddSet && ddSet.descEn) || (entry.p4 && entry.p4.descZh) || '',
        hook: entry.p4.hook || 'on_hit',
        hookZh: hookLabel(entry.p4.hook),
      } : null,
      p6: entry.p6 ? {
        uniqueMechId: entry.p6.uniqueMechId || (setId + '_p6'),
        nameZh: p6Zh,
        nameEn: p6En,
        descZh: (d6 && d6.desc) || (entry.p6 && entry.p6.descZh) || '',
        descEn: (d6 && d6.descEn) || (ddSet && ddSet.descEn) || (entry.p6 && entry.p6.descZh) || '',
        hook: entry.p6.hook || 'on_attack_pre',
        hookZh: hookLabel(entry.p6.hook),
      } : null,
    };
  }

  function getBossMechMeta(bossOrId, regionId) {
    const mod = global && global.DDBossAiMechs;
    if (!mod) return null;
    let arch = null;
    if (typeof bossOrId === 'string' && mod.BOSS_ARCHETYPES && mod.BOSS_ARCHETYPES[bossOrId]) {
      arch = mod.BOSS_ARCHETYPES[bossOrId];
    } else if (typeof mod.getBossArchetype === 'function') {
      arch = mod.getBossArchetype(bossOrId, regionId);
    }
    if (!arch) return null;
    const _rawTels = (typeof mod.getBossTelegraphs === 'function')
      ? mod.getBossTelegraphs(bossOrId, regionId)
      : (Array.isArray(arch.telegraphs) ? arch.telegraphs : []);
    const telegraphs = Array.isArray(_rawTels) ? _rawTels.map((t) => ({
      tier: t.tier,
      hpPct: t.hpPct,
      id: t.id,
      zh: t.zh,
      en: t.en || _slugToTitleEn(t.id),
      counterHint: t.counterHint || '',
      counterHintEn: t.counterHintEn || '',
      breakElems: Array.isArray(t.breakElems) ? t.breakElems.slice() : [],
      envAffix: t.envAffix ? Object.assign({}, t.envAffix, { en: (t.envAffix.en || _slugToTitleEn(t.envAffix.id)) }) : null,
    })) : [];
    return {
      id: arch.id,
      region: arch.region || regionId || '',
      regionZh: REGION_ZH[arch.region || regionId] || (arch.region || ''),
      telegraphs,
    };
  }

  function getHeroEvoBranches(heroOrId) {
    const heroId = typeof heroOrId === 'string'
      ? heroOrId
      : (heroOrId && (heroOrId.id || heroOrId.heroId)) || '';
    const mod = global && global.DDHeroEvoMatrix;
    const matrix = mod && mod.HERO_EVO_MATRIX;
    if (!matrix || !Object.prototype.hasOwnProperty.call(matrix, heroId)) return null;
    const pair = matrix[heroId];
    const activeBranch = (heroOrId && typeof heroOrId === 'object' && (heroOrId.evoBranch === 'branchA' || heroOrId.evoBranch === 'branchB'))
      ? heroOrId.evoBranch
      : null;
    const dA = (typeof mod.getEvoBranchDisplay === 'function') ? mod.getEvoBranchDisplay(heroId, 'branchA') : null;
    const dB = (typeof mod.getEvoBranchDisplay === 'function') ? mod.getEvoBranchDisplay(heroId, 'branchB') : null;
    return {
      heroId,
      activeBranch,
      branchA: {
        key: 'branchA',
        evoId: pair.branchA.evoId,
        name: (dA && dA.name) || pair.branchA.name,
        hook: pair.branchA.hook,
        hookZh: hookLabel(pair.branchA.hook),
        desc: (dA && dA.desc) || pair.branchA.desc,
      },
      branchB: {
        key: 'branchB',
        evoId: pair.branchB.evoId,
        name: (dB && dB.name) || pair.branchB.name,
        hook: pair.branchB.hook,
        hookZh: hookLabel(pair.branchB.hook),
        desc: (dB && dB.desc) || pair.branchB.desc,
      },
    };
  }

  /**
   * Real player-reachable state mutator for Sanctuary Evolution Matrix selection.
   * Writes hero.evoBranch ('branchA' | 'branchB') cleanly onto the roster hero object
   * so save serialization and combat unit creation carry it end-to-end.
   */
  function selectHeroEvoBranch(hero, branchKey) {
    if (!hero || typeof hero !== 'object') {
      return { ok: false, reason: 'invalid_hero' };
    }
    if (branchKey !== 'branchA' && branchKey !== 'branchB') {
      return { ok: false, reason: 'invalid_branch' };
    }
    const heroId = hero.id || hero.heroId || '';
    const info = getHeroEvoBranches(heroId);
    if (!info) {
      return { ok: false, reason: 'unknown_hero', heroId };
    }
    hero.evoBranch = branchKey;
    hero.evoBranchId = info[branchKey].evoId;
    hero.evoBranchName = info[branchKey].name;
    return {
      ok: true,
      heroId,
      branchKey,
      evo: info[branchKey],
    };
  }

  function renderGearMechBadgeHtml(itemOrId) {
    const m = getGearMechMeta(itemOrId);
    if (!m) return '';
    const en = _isBridgeEn();
    const hookTxt = en ? (m.hookEn || hookLabel(m.hook) || m.hookZh) : m.hookZh;
    const nameTxt = en ? (m.nameEn || m.name) : m.name;
    const rawDesc = en ? (m.descEn || m.descZh) : m.descZh;
    const descPart = rawDesc ? ((en ? ': ' : '：') + escHtml(rawDesc)) : '';
    return (
      '<div class="dd-mech-badge dd-mech-gear" data-mech-id="' + escHtml(m.uniqueMechId) + '">' +
        '<span class="dd-mech-tag">' + (en ? '[Unique Mech · ' : '【独有机制 · ') + escHtml(hookTxt) + (en ? ']' : '】') + '</span>' +
        '<strong class="dd-mech-name">' + escHtml(nameTxt) + '</strong>' +
        (descPart ? '<span class="dd-mech-desc">' + descPart + '</span>' : '') +
      '</div>'
    );
  }

  function renderSetOrRelicMechHtml(setId, pieceCount) {
    const en = _isBridgeEn();
    const relic = getRelicMechMeta(setId);
    if (relic) {
      const active = (pieceCount == null || pieceCount >= 2);
      const hookTxt = en ? (relic.hookEn || hookLabel(relic.hook) || relic.hookZh) : relic.hookZh;
      const nameTxt = en ? (relic.nameEn || relic.name) : relic.name;
      const rawDesc = en ? (relic.descEn || relic.descZh) : relic.descZh;
      const rawCost = en ? (relic.costEn || relic.costZh) : relic.costZh;
      const descPart = rawDesc ? ((en ? ': ' : '：') + escHtml(rawDesc)) : '';
      const costPart = rawCost ? ('<span class="dd-mech-cost" style="color:#fda4af;margin-left:4px;">' + (en ? '⚠️ Cost: ' : '⚠️ 代价：') + escHtml(rawCost) + '</span>') : '';
      return (
        '<div class="dd-mech-badge dd-mech-relic' + (active ? ' is-active' : '') + '" data-mech-id="' + escHtml(relic.uniqueMechId) + '">' +
          '<span class="dd-mech-tag">' + (en ? '[Class Relic · ' : '【职业圣契 · ') + escHtml(hookTxt) + (en ? ']' : '】') + '</span>' +
          '<strong class="dd-mech-name">' + escHtml(nameTxt) + '</strong>' +
          (descPart ? '<span class="dd-mech-desc">' + descPart + '</span>' : '') +
          costPart +
        '</div>'
      );
    }
    const sm = getSetMechMeta(setId);
    if (!sm) return '';
    const parts = [];
    if (sm.p4) {
      const on4 = (pieceCount == null || pieceCount >= 4);
      const h4 = en ? (sm.p4.hookEn || hookLabel(sm.p4.hook) || sm.p4.hookZh) : sm.p4.hookZh;
      const n4 = en ? (sm.p4.nameEn || sm.p4.nameZh || '4p Tactical Effect') : (sm.p4.nameZh || '四件套战术特效');
      const d4 = en ? (sm.p4.descEn || sm.p4.descZh) : sm.p4.descZh;
      parts.push(
        '<div class="dd-mech-badge dd-mech-set4' + (on4 ? ' is-active' : '') + '" data-mech-id="' + escHtml(sm.p4.uniqueMechId) + '">' +
          '<span class="dd-mech-tag">' + (en ? '[4p Mech · ' : '【4件机制 · ') + escHtml(h4) + (en ? ']' : '】') + '</span>' +
          '<span class="dd-mech-name">' + escHtml(n4) + (d4 ? (en ? ': ' : '：') + escHtml(d4) : '') + '</span>' +
        '</div>'
      );
    }
    if (sm.p6) {
      const on6 = (pieceCount == null || pieceCount >= 6);
      const h6 = en ? (sm.p6.hookEn || hookLabel(sm.p6.hook) || sm.p6.hookZh) : sm.p6.hookZh;
      const n6 = en ? (sm.p6.nameEn || sm.p6.nameZh || '6p Keystone Decree') : (sm.p6.nameZh || '六件套基石律令');
      const d6 = en ? (sm.p6.descEn || sm.p6.descZh) : sm.p6.descZh;
      parts.push(
        '<div class="dd-mech-badge dd-mech-set6' + (on6 ? ' is-active' : '') + '" data-mech-id="' + escHtml(sm.p6.uniqueMechId) + '">' +
          '<span class="dd-mech-tag">' + (en ? '[6p Keystone · ' : '【6件基石 · ') + escHtml(h6) + (en ? ']' : '】') + '</span>' +
          '<span class="dd-mech-name">' + escHtml(n6) + (d6 ? (en ? ': ' : '：') + escHtml(d6) : '') + '</span>' +
        '</div>'
      );
    }
    return parts.join('');
  }

  function renderBossTelegraphPreviewHtml(bossOrId, regionId) {
    const b = getBossMechMeta(bossOrId, regionId);
    if (!b || !b.telegraphs.length) return '';
    const en = _isBridgeEn();
    const BREAK_ELEM_ZH = { burn: '灼烧', shock: '感电', freeze: '冻结', bleed: '流血', curse: '诅咒' };
    const BREAK_ELEM_EN = { burn: 'Burn', shock: 'Shock', freeze: 'Freeze', bleed: 'Bleed', curse: 'Curse' };
    const rows = b.telegraphs.map((t) => {
      const envTxt = t.envAffix
        ? (en ? (' · Domain[' + escHtml(t.envAffix.en || t.envAffix.zh) + ']') : (' · 领域[' + escHtml(t.envAffix.zh) + ']'))
        : '';
      const brkMap = en ? BREAK_ELEM_EN : BREAK_ELEM_ZH;
      const brkTxt = t.breakElems.length
        ? (en ? (' · Break[' + escHtml(t.breakElems.map((e) => brkMap[e] || e).join('/')) + ']') : (' · 破盾元素[' + escHtml(t.breakElems.map((e) => brkMap[e] || e).join('/')) + ']'))
        : '';
      const titleTxt = en ? (t.en || t.zh || t.id) : t.zh;
      const hintTxt = en ? (t.counterHintEn || t.counterHint) : t.counterHint;
      return (
        '<div class="dd-boss-telegraph-row" data-telegraph-id="' + escHtml(t.id) + '">' +
          '<span class="dd-boss-tier">T' + escHtml(t.tier) + ' (' + Math.round((t.hpPct || 0) * 100) + '%HP)</span> ' +
          '<strong>' + escHtml(titleTxt) + '</strong>' +
          '<div class="dd-boss-counter">' + (en ? 'Counter: ' : '反制：') + escHtml(hintTxt) + envTxt + brkTxt + '</div>' +
        '</div>'
      );
    }).join('');
    return '<div class="dd-mech-badge dd-mech-boss" data-boss-arch="' + escHtml(b.id) + '">' + rows + '</div>';
  }

  function renderHeroEvoMatrixPanelHtml(hero) {
    const info = getHeroEvoBranches(hero);
    if (!info) return '';
    const uid = (hero && (hero.uid || hero.id)) || info.heroId;
    const _isEn = _isBridgeEn();
    const renderCard = (b) => {
      const isSelected = info.activeBranch === b.key;
      const brLbl = b.key === 'branchA' ? (_isEn ? 'Branch A' : '分支 A') : (_isEn ? 'Branch B' : '分支 B');
      const ctaLbl = isSelected ? (_isEn ? 'Active Branch' : '已装配机制') : (_isEn ? 'Switch Branch' : '切换此分支');
      const hookTxt = _isEn ? (b.hookEn || hookLabel(b.hook) || b.hookZh) : b.hookZh;
      const nameTxt = _isEn ? (b.nameEn || b.name) : b.name;
      const descTxt = _isEn ? (b.descEn || b.desc) : b.desc;
      return (
        '<div class="dd-evo-branch-card' + (isSelected ? ' is-selected' : '') + '" data-evo-id="' + escHtml(b.evoId) + '">' +
          '<div class="dd-evo-branch-head">' +
            '<span class="dd-evo-branch-tag">' + brLbl + ' · ' + escHtml(hookTxt) + '</span>' +
            '<strong>' + escHtml(nameTxt) + '</strong>' +
          '</div>' +
          '<div class="dd-evo-branch-desc">' + escHtml(descTxt) + '</div>' +
          '<button class="q-btn ' + (isSelected ? 'q-btn-gold' : 'q-btn-mint') + '" data-evo-branch="' + escHtml(uid) + ':' + escHtml(b.key) + '">' +
            ctaLbl +
          '</button>' +
        '</div>'
      );
    };
    return (
      '<div class="dd-evo-matrix-panel" data-hero-id="' + escHtml(info.heroId) + '">' +
        renderCard(info.branchA) +
        renderCard(info.branchB) +
      '</div>'
    );
  }

  function getCoverageSummary() {
    const gears = getAllGearMechMetas().length;
    const relics = (global && global.DDRelicMechs && global.DDRelicMechs.CLASS_RELIC_MECHS)
      ? Object.keys(global.DDRelicMechs.CLASS_RELIC_MECHS).length : 0;
    const setsMap = (global && global.DDSetMechs && global.DDSetMechs.REGION_SET_MECHS) || {};
    const sets = Object.keys(setsMap).length * 2;
    const bossMod = global && global.DDBossAiMechs;
    const bosses = bossMod && bossMod.BOSS_ARCHETYPES ? Object.keys(bossMod.BOSS_ARCHETYPES).length : 0;
    const evoMap = (global && global.DDHeroEvoMatrix && global.DDHeroEvoMatrix.HERO_EVO_MATRIX) || {};
    const evos = Object.keys(evoMap).length * 2;
    return { gears, relics, sets, bosses, evos, total: gears + relics + sets + bosses + evos };
  }

  const api = {
    HOOK_ZH,
    HOOK_EN,
    REGION_ZH,
    getGearMechMeta,
    getAllGearMechMetas,
    getRelicMechMeta,
    getSetMechMeta,
    getBossMechMeta,
    getHeroEvoBranches,
    selectHeroEvoBranch,
    renderGearMechBadgeHtml,
    renderSetOrRelicMechHtml,
    renderBossTelegraphPreviewHtml,
    renderHeroEvoMatrixPanelHtml,
    getCoverageSummary,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDMechUiBridge = api;
})(typeof window !== 'undefined' ? window : globalThis);
