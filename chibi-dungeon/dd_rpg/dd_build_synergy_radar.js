/* ============================================================================
 * dd_build_synergy_radar.js — M4_R74 Sanctuary Squad Build Synergy Radar
 * Reads live squad heroes via DDMechUiBridge (zero hardcoded duplication) to:
 *   1) Audit each hero's active unique gear, class relic, region set 4p/6p,
 *      and selected DDHeroEvoMatrix branch (branchA / branchB).
 *   2) Surface actionable player build alerts (e.g. unselected evoBranch,
 *      3/4 or 5/6 near-complete sets, missing reaction trigger).
 *   3) Detect cross-hero hook synergies (Reaction Chain, Counter Bulwark,
 *      Reaper Tempo, Alpha Strike) and render a compact Sanctuary HTML panel.
 * ============================================================================ */
(function (global) {
  'use strict';

  function isEnLocale(opts) {
    if (opts && typeof opts.forceEn === 'boolean') return opts.forceEn;
    try {
      if (global && typeof global.__DD_LANG === 'string') return global.__DD_LANG.toLowerCase().indexOf('en') === 0;
      if (global && typeof global.DD_LANG === 'string') return global.DD_LANG.toLowerCase().indexOf('en') === 0;
      if (global && global.DDLang && typeof global.DDLang.getLang === 'function') return String(global.DDLang.getLang()).toLowerCase().indexOf('en') === 0;
      if (global && global.G && global.G.lang) return String(global.G.lang).toLowerCase().indexOf('en') === 0;
      if (global && (global.DD_LANG === 'en' || global.__DD_LANG === 'en')) return true;
      if (typeof document !== 'undefined') {
        var langBtn = document.getElementById('btnLangHamlet') || document.getElementById('btnLangStage');
        if (langBtn && /中文/.test(langBtn.textContent || '')) return true;
        if (document.documentElement && /^en/i.test(document.documentElement.lang || '')) return true;
      }
      if (typeof localStorage !== 'undefined' && localStorage.getItem('dd_lang') === 'en') return true;
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function analyzeHeroBuild(hero, opts) {
    const en = isEnLocale(opts);
    const bridge = global && global.DDMechUiBridge;
    const heroId = (hero && (hero.id || hero.heroId)) || '';
    const gearMechs = [];
    const setCounts = Object.create(null);
    const hooks = Object.create(null);

    if (hero && hero.equipment && typeof hero.equipment === 'object') {
      const items = Object.values(hero.equipment);
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (!it) continue;
        const gm = bridge && typeof bridge.getGearMechMeta === 'function' ? bridge.getGearMechMeta(it) : null;
        if (gm) {
          gearMechs.push(gm);
          hooks[gm.hook] = (hooks[gm.hook] || 0) + 1;
        }
        if (typeof it === 'object' && typeof it.setId === 'string' && it.setId) {
          setCounts[it.setId] = (setCounts[it.setId] || 0) + 1;
        }
      }
    }

    const activeRelics = [];
    const activeSets = [];
    const nearSets = [];
    const setIds = Object.keys(setCounts);
    for (let i = 0; i < setIds.length; i++) {
      const sid = setIds[i];
      const cnt = setCounts[sid];
      if (sid.startsWith('set_cls_')) {
        const rm = bridge && bridge.getRelicMechMeta ? bridge.getRelicMechMeta(sid) : null;
        if (cnt >= 2 && rm) {
          activeRelics.push(rm);
          hooks[rm.hook] = (hooks[rm.hook] || 0) + 1;
        } else if (cnt === 1 && rm) {
          nearSets.push({ setId: sid, count: cnt, target: 2, label: en ? ((rm.nameEn || rm.name) + ' (1/2: 1 more for Relic)') : (rm.name + '(1/2差1件激活圣契)') });
        }
      } else {
        const sm = bridge && bridge.getSetMechMeta ? bridge.getSetMechMeta(sid) : null;
        if (sm) {
          if (cnt >= 4 && sm.p4) {
            activeSets.push({ setId: sid, tier: 4, mech: sm.p4 });
            hooks[sm.p4.hook] = (hooks[sm.p4.hook] || 0) + 1;
          }
          if (cnt >= 6 && sm.p6) {
            activeSets.push({ setId: sid, tier: 6, mech: sm.p6 });
            hooks[sm.p6.hook] = (hooks[sm.p6.hook] || 0) + 1;
          }
          const setList = Array.isArray(global && global.DD_SETS) ? global.DD_SETS : [];
          const setMeta = setList.find((s) => s && s.id === sid);
          const setNameZh = (setMeta && (setMeta.zh || setMeta.name)) || (sm.p4 && sm.p4.nameZh) || sid;
          const p4Name = (sm.p4 && sm.p4.nameZh) ? ('【4件·' + sm.p4.nameZh + '】') : '4件机制';
          const p6Name = (sm.p6 && sm.p6.nameZh) ? ('【6件·' + sm.p6.nameZh + '】') : '6件基石';
          const setNameEn = (setMeta && (setMeta.en || setMeta.nameEn)) || setNameZh;
          if (cnt === 3) nearSets.push({ setId: sid, count: 3, target: 4, label: en ? (setNameEn + ' (3/4: 1 more for 4pc Set)') : (setNameZh + '（3/4 差1件触发' + p4Name + '）') });
          if (cnt === 5) nearSets.push({ setId: sid, count: 5, target: 6, label: en ? (setNameEn + ' (5/6: 1 more for 6pc Keystone)') : (setNameZh + '（5/6 差1件触发' + p6Name + '）') });
        }
      }
    }

    const evoInfo = bridge && bridge.getHeroEvoBranches ? bridge.getHeroEvoBranches(hero) : null;
    const activeEvo = (evoInfo && evoInfo.activeBranch) ? evoInfo[evoInfo.activeBranch] : null;
    if (activeEvo) {
      hooks[activeEvo.hook] = (hooks[activeEvo.hook] || 0) + 1;
    }

    return {
      heroId,
      name: en ? ((hero && (hero.en_name || hero.name_en || hero.name || hero.zh_name)) || heroId) : ((hero && (hero.zh_name || hero.name)) || heroId),
      gearMechs,
      activeRelics,
      activeSets,
      nearSets,
      activeEvo,
      evoMissing: !!(evoInfo && !activeEvo),
      hooks,
      totalActiveMechs: gearMechs.length + activeRelics.length + activeSets.length + (activeEvo ? 1 : 0),
    };
  }

  function analyzeSquadSynergy(squad, opts) {
    const en = isEnLocale(opts);
    const list = Array.isArray(squad) ? squad.filter(Boolean) : [];
    const heroes = list.map((h) => analyzeHeroBuild(h, opts));
    const totalHooks = Object.create(null);
    const alerts = [];
    let totalActiveMechs = 0;

    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      totalActiveMechs += h.totalActiveMechs;
      for (const hk of Object.keys(h.hooks)) {
        totalHooks[hk] = (totalHooks[hk] || 0) + h.hooks[hk];
      }
      if (h.evoMissing) {
        alerts.push({ kind: 'evo_missing', heroId: h.heroId, text: en ? (h.name + ' has no Sanctuary Evo Branch (free choice in Sanctuary)') : (h.name + ' 尚未装配圣殿进化分支（点击圣殿可免费二选一）') });
      }
      for (let j = 0; j < h.nearSets.length; j++) {
        alerts.push({ kind: 'near_set', heroId: h.heroId, text: h.name + (en ? ': ' : '：') + h.nearSets[j].label });
      }
    }

    const synergies = [];
    if ((totalHooks.on_reaction || 0) >= 2) {
      synergies.push({ id: 'syn_reaction_chain', name: en ? 'Reaction Chain' : '元素反应连锁', count: totalHooks.on_reaction, desc: en ? 'Multiple reaction triggers active; alternate elements for chain bursts.' : '队内拥有多条元素反应触发机制，建议优先双元素交替出手。' });
    }
    if ((totalHooks.on_hurt || 0) >= 1 && (totalHooks.on_turn_start || 0) >= 1) {
      synergies.push({ id: 'syn_counter_bulwark', name: en ? 'Counter Bulwark' : '受击反制壁垒', count: totalHooks.on_hurt + totalHooks.on_turn_start, desc: en ? 'Frontline counters paired with turn-start shields sustain long fights.' : '前排受击反制与回合起手护盾/增益形成续航闭环。' });
    }
    if ((totalHooks.on_kill || 0) >= 2) {
      synergies.push({ id: 'syn_reaper_tempo', name: en ? 'Reaper Tempo' : '残血收割连动', count: totalHooks.on_kill, desc: en ? 'Multiple on-kill triggers chain momentum; focus wounded targets.' : '多条击杀触发机制可连动叠加增益，优先集火低血目标。' });
    }
    if ((totalHooks.on_attack_pre || 0) >= 2 || (totalHooks.on_hit || 0) >= 3) {
      synergies.push({ id: 'syn_alpha_strike', name: en ? 'Alpha Strike' : '先手高频压制', count: (totalHooks.on_attack_pre || 0) + (totalHooks.on_hit || 0), desc: en ? 'Dense pre-attack and on-hit triggers deliver strong round-1 burst.' : '出手前与命中机制密集，首回合即可打出爆发压制。' });
    }

    return { heroes, totalActiveMechs, totalHooks, synergies, alerts };
  }

  function renderSquadSynergyRadarHtml(squad, opts) {
    const en = isEnLocale(opts);
    const res = analyzeSquadSynergy(squad, opts);
    const synHtml = res.synergies.length
      ? res.synergies.map((s) =>
          '<span class="dd-syn-pill" data-syn-id="' + escHtml(s.id) + '" title="' + escHtml(s.desc) + '">' +
            '★ ' + escHtml(s.name) + ' ×' + escHtml(s.count) +
          '</span>'
        ).join('')
      : ('<span class="dd-syn-empty">' + (en ? 'Equip Unique Gear, Sets, or Evo Branches to activate squad synergies' : '装配独有装备、套装或进化分支以激活小队协同') + '</span>');

    const alertHtml = res.alerts.length
      ? '<div class="dd-syn-alerts">' +
          res.alerts.slice(0, 4).map((a) => '<div class="dd-syn-alert-row" data-alert-kind="' + escHtml(a.kind) + '">⚠ ' + escHtml(a.text) + '</div>').join('') +
        '</div>'
      : '';

    return (
      '<div class="dd-build-synergy-radar" data-active-mechs="' + escHtml(res.totalActiveMechs) + '">' +
        '<div class="dd-syn-head"><strong>' + (en ? 'Squad Synergy Radar' : '小队构筑协同雷达') + '</strong> · ' + (en ? 'Active Mechs ' : '已激活机制 ') + '<b>' + escHtml(res.totalActiveMechs) + '</b>' + (en ? '' : ' 项') + '</div>' +
        '<div class="dd-syn-pills">' + synHtml + '</div>' +
        alertHtml +
      '</div>'
    );
  }

  const api = {
    analyzeHeroBuild,
    analyzeSquadSynergy,
    renderSquadSynergyRadarHtml,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDBuildSynergyRadar = api;
})(typeof window !== 'undefined' ? window : globalThis);
