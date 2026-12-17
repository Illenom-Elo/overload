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
    } catch (_) {}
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
    if (_isBridgeEn()) return HOOK_EN[hook] || String(hook || 'Trigger');
    return HOOK_ZH[hook] || String(hook || '触发');
  }

  function extractItemId(itemOrId) {
    if (!itemOrId) return '';
    if (typeof itemOrId === 'string') return itemOrId;
    if (typeof itemOrId === 'object') {
      return String(itemOrId.templateId || itemOrId.baseId || itemOrId.id || '');
    }
    return '';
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
          descZh: entry.descZh || '',
          hook: entry.hook || 'on_hit',
          hookZh: hookLabel(entry.hook),
          region,
          regionZh: REGION_ZH[region] || region,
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
          descZh: entry.descZh || '',
          hook: entry.hook || 'on_hit',
          hookZh: hookLabel(entry.hook),
          region,
          regionZh: REGION_ZH[region] || region,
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
      descZh: (disp && disp.desc) || entry.descZh || '',
      costZh: entry.costZh || '',
      hook: entry.hook || 'on_hit',
      hookZh: hookLabel(entry.hook),
    };
  }

  function getSetMechMeta(setId) {
    if (!setId) return null;
    const mod = global && global.DDSetMechs;
    const map = mod && mod.REGION_SET_MECHS;
    if (!map || !Object.prototype.hasOwnProperty.call(map, setId)) return null;
    const entry = map[setId];
    const ddSet = (global && global.DD_SETS && global.DD_SETS[setId]) || null;
    const setZh = (ddSet && (ddSet.zh || ddSet.name)) || '区域套装';
    const d4 = (typeof mod.getSetMechDisplay === 'function') ? mod.getSetMechDisplay(setId, 'p4') : null;
    const d6 = (typeof mod.getSetMechDisplay === 'function') ? mod.getSetMechDisplay(setId, 'p6') : null;
    const p4Zh = (d4 && d4.name) || (entry.p4 && (entry.p4.nameZh || entry.p4.name)) || (ddSet && ddSet.p4Title) || (setZh + '·四件套战术特效');
    const p6Zh = (d6 && d6.name) || (entry.p6 && (entry.p6.nameZh || entry.p6.name)) || (ddSet && ddSet.p6Title) || (setZh + '·六件套基石律令');
    return {
      setId,
      p4: entry.p4 ? {
        uniqueMechId: entry.p4.uniqueMechId || (setId + '_p4'),
        nameZh: p4Zh,
        nameEn: (d4 && d4.nameEn) || p4Zh,
        descZh: (d4 && d4.desc) || (entry.p4 && entry.p4.descZh) || '',
        descEn: (d4 && d4.descEn) || (entry.p4 && entry.p4.descZh) || '',
        hook: entry.p4.hook || 'on_hit',
        hookZh: hookLabel(entry.p4.hook),
      } : null,
      p6: entry.p6 ? {
        uniqueMechId: entry.p6.uniqueMechId || (setId + '_p6'),
        nameZh: p6Zh,
        nameEn: (d6 && d6.nameEn) || p6Zh,
        descZh: (d6 && d6.desc) || (entry.p6 && entry.p6.descZh) || '',
        descEn: (d6 && d6.descEn) || (entry.p6 && entry.p6.descZh) || '',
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
      counterHint: t.counterHint || '',
      breakElems: Array.isArray(t.breakElems) ? t.breakElems.slice() : [],
      envAffix: t.envAffix ? Object.assign({}, t.envAffix) : null,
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
    const descPart = m.descZh ? ('：' + escHtml(m.descZh)) : '';
    return (
      '<div class="dd-mech-badge dd-mech-gear" data-mech-id="' + escHtml(m.uniqueMechId) + '">' +
        '<span class="dd-mech-tag">【独有机制 · ' + escHtml(m.hookZh) + '】</span>' +
        '<strong class="dd-mech-name">' + escHtml(m.name) + '</strong>' +
        (descPart ? '<span class="dd-mech-desc">' + descPart + '</span>' : '') +
      '</div>'
    );
  }

  function renderSetOrRelicMechHtml(setId, pieceCount) {
    const relic = getRelicMechMeta(setId);
    if (relic) {
      const active = (pieceCount == null || pieceCount >= 2);
      const descPart = relic.descZh ? ('：' + escHtml(relic.descZh)) : '';
      const costPart = relic.costZh ? ('<span class="dd-mech-cost" style="color:#fda4af;margin-left:4px;">⚠️ 代价：' + escHtml(relic.costZh) + '</span>') : '';
      return (
        '<div class="dd-mech-badge dd-mech-relic' + (active ? ' is-active' : '') + '" data-mech-id="' + escHtml(relic.uniqueMechId) + '">' +
          '<span class="dd-mech-tag">【职业圣契 · ' + escHtml(relic.hookZh) + '】</span>' +
          '<strong class="dd-mech-name">' + escHtml(relic.name) + '</strong>' +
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
      parts.push(
        '<div class="dd-mech-badge dd-mech-set4' + (on4 ? ' is-active' : '') + '" data-mech-id="' + escHtml(sm.p4.uniqueMechId) + '">' +
          '<span class="dd-mech-tag">【4件机制 · ' + escHtml(sm.p4.hookZh) + '】</span>' +
          '<span class="dd-mech-name">' + escHtml(sm.p4.nameZh || '四件套战术特效') + (sm.p4.descZh ? '：' + escHtml(sm.p4.descZh) : '') + '</span>' +
        '</div>'
      );
    }
    if (sm.p6) {
      const on6 = (pieceCount == null || pieceCount >= 6);
      parts.push(
        '<div class="dd-mech-badge dd-mech-set6' + (on6 ? ' is-active' : '') + '" data-mech-id="' + escHtml(sm.p6.uniqueMechId) + '">' +
          '<span class="dd-mech-tag">【6件基石 · ' + escHtml(sm.p6.hookZh) + '】</span>' +
          '<span class="dd-mech-name">' + escHtml(sm.p6.nameZh || '六件套基石律令') + (sm.p6.descZh ? '：' + escHtml(sm.p6.descZh) : '') + '</span>' +
        '</div>'
      );
    }
    return parts.join('');
  }

  function renderBossTelegraphPreviewHtml(bossOrId, regionId) {
    const b = getBossMechMeta(bossOrId, regionId);
    if (!b || !b.telegraphs.length) return '';
    const rows = b.telegraphs.map((t) => {
      const envTxt = t.envAffix ? (' · 领域[' + escHtml(t.envAffix.zh) + ']') : '';
      const BREAK_ELEM_ZH = { burn: '灼烧', shock: '感电', freeze: '冻结', bleed: '流血', curse: '诅咒' };
      const brkTxt = t.breakElems.length ? (' · 破盾元素[' + escHtml(t.breakElems.map((e) => BREAK_ELEM_ZH[e] || e).join('/')) + ']') : '';
      return (
        '<div class="dd-boss-telegraph-row" data-telegraph-id="' + escHtml(t.id) + '">' +
          '<span class="dd-boss-tier">T' + escHtml(t.tier) + ' (' + Math.round((t.hpPct || 0) * 100) + '%HP)</span> ' +
          '<strong>' + escHtml(t.zh) + '</strong>' +
          '<div class="dd-boss-counter">反制：' + escHtml(t.counterHint) + envTxt + brkTxt + '</div>' +
        '</div>'
      );
    }).join('');
    return '<div class="dd-mech-badge dd-mech-boss" data-boss-arch="' + escHtml(b.id) + '">' + rows + '</div>';
  }

  function renderHeroEvoMatrixPanelHtml(hero) {
    const info = getHeroEvoBranches(hero);
    if (!info) return '';
    const uid = (hero && (hero.uid || hero.id)) || info.heroId;
    const _isEn = (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en') || (global && (global.DD_LANG === 'en' || (global.state && global.state.lang === 'en'))) || (typeof localStorage !== 'undefined' && localStorage.getItem('dd_lang') === 'en');
    const renderCard = (b) => {
      const isSelected = info.activeBranch === b.key;
      const brLbl = b.key === 'branchA' ? (_isEn ? 'Branch A' : '分支 A') : (_isEn ? 'Branch B' : '分支 B');
      const ctaLbl = isSelected ? (_isEn ? 'Active Branch' : '已装配机制') : (_isEn ? 'Switch Branch' : '切换此分支');
      return (
        '<div class="dd-evo-branch-card' + (isSelected ? ' is-selected' : '') + '" data-evo-id="' + escHtml(b.evoId) + '">' +
          '<div class="dd-evo-branch-head">' +
            '<span class="dd-evo-branch-tag">' + brLbl + ' · ' + escHtml(b.hookZh) + '</span>' +
            '<strong>' + escHtml(b.name) + '</strong>' +
          '</div>' +
          '<div class="dd-evo-branch-desc">' + escHtml(b.desc) + '</div>' +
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
