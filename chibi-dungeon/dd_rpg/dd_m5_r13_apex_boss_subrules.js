/* ============================================================================
 * M5_R13 — Phase 2 Deepening: 7 Regional Final (Apex) Boss Independent Sub-Rules
 * Gives each of the 7 region-finale Bosses (cth_b10, sla_b10, egy_b10, sum_b10,
 * cel_b10, jpn_b10, azt_b10) a distinct multi-round battlefield sub-rule with
 * explicit counterplay mechanics and tooltip UI disclosure.
 * Zero new dead event names; strictly reuses DDBattlefieldPrimitives & state.
 * ============================================================================ */
(function (global) {
  'use strict';

  function isEnLang(opts) {
    if (opts && typeof opts.forceEn === 'boolean') return opts.forceEn;
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && global.DDLang && typeof global.DDLang.getLang === 'function') {
        const lg = global.DDLang.getLang();
        if (lg) return /^en/i.test(String(lg));
      }
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.__DD_LANG === 'string' && global.__DD_LANG) return /^en/i.test(global.__DD_LANG);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) {
        return /^en/i.test(document.documentElement.lang);
      }
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  const APEX_BOSS_SUBRULES = {
    cth_b10: {
      region: 'rlyeh_abyss',
      titleZh: '深渊潮汐审判',
      titleEn: 'Abyssal Tide Judgment',
      ruleZh: '每回合吸取8火把并布潮墙；火把<50时前排+6压。',
      ruleEn: 'Drains 8 Torch/turn & deploys Tide Wall; Frontline +6 Stress if Torch <50.',
      counterZh: '维持火把≥50可震碎Boss15%护甲。',
      counterEn: 'Keep Torch ≥50 to shatter 15% Boss Armor.',
      execute(state, boss) {
        const bp = global && global.DDBattlefieldPrimitives;
        const round = Number(state && state.round) || 1;
        state.torch = Math.max(0, (state.torch != null ? state.torch : 60) - 8);
        if (bp && typeof bp.deployTileZone === 'function') {
          bp.deployTileZone(state, 'hero', (round % 2 === 1) ? 1 : 2, 'tidal_wall', 2, boss);
        }
        if (state.torch >= 50) {
          boss.prot = Math.max(0, (boss.prot || 0) - 15);
          if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '🌊 [Apex Law · Abyssal Tide] High Torch countered the tide — Boss Armor -15%!' : '🌊 [关底律·深渊潮汐审判] 队伍高火把反制潮汐，Boss护甲碎裂-15%！', kind: 'boss' });
          return 'countered_prot_shatter';
        }
        for (const h of (state.heroes || [])) {
          if (h && !h.dead && h.hp > 0 && (h.rank || 1) <= 2) h.stress = Math.min(200, (h.stress || 0) + 6);
        }
        if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '🌊 [Apex Law · Abyssal Tide] Low Torch surged abyssal pressure — Frontline Stress +6!' : '🌊 [关底律·深渊潮汐审判] 低火把引发深渊潮压，前排压力+6！', kind: 'boss' });
        return 'tidal_pressure';
      }
    },
    sla_b10: {
      region: 'northern_frost',
      titleZh: '霜契冰封律',
      titleEn: 'Frostpact Ice Decree',
      ruleZh: '对最低血英雄埋2回合霜印雷并切冰甲态(+15护甲)。',
      ruleEn: 'Plants 2T Frost Bomb on lowest-HP hero & enters Frost Aegis (+15 Armor).',
      counterZh: '破态或位移可反震Boss18点寒霜反噬。',
      counterEn: 'Break stance or displace Boss for 18 Frost backlash DMG.',
      execute(state, boss) {
        const bp = global && global.DDBattlefieldPrimitives;
        const heroes = (state.heroes || []).filter((h) => h && !h.dead && h.hp > 0);
        if (heroes.length && bp && typeof bp.plantDelayedBomb === 'function') {
          heroes.sort((a, b) => (a.hp || 0) - (b.hp || 0));
          bp.plantDelayedBomb(state, heroes[0], { id: 'apex_frost_seal', label: isEnLang() ? 'Frost Seal Bomb' : '霜契冰印', icon: '❄️', turns: 2, baseDmg: 16, elem: 'frost' });
        }
        const _bossStId = typeof boss.stance === 'string' ? boss.stance : (boss.stance && boss.stance.id);
        if (_bossStId && _bossStId !== 'frost_aegis') {
          boss.hp = Math.max(1, (boss.hp || 50) - 18);
          if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '❄️ [Apex Law · Frostpact] Frost Aegis broken — 18 Frost backlash DMG to Boss!' : '❄️ [关底律·霜契冰封律] 冰甲态被破，寒霜反噬Boss 18点伤害！', kind: 'boss' });
          return 'countered_frost_recoil';
        }
        if (bp && typeof bp.setUnitStance === 'function') {
          bp.setUnitStance(state, boss, { id: 'frost_aegis', label: isEnLang() ? 'Frost Aegis' : '霜甲态', icon: '🧊', dur: 2, protBonus: 15 });
        }
        boss.prot = Math.min(80, (boss.prot || 0) + 15);
        if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '❄️ [Apex Law · Frostpact] Boss entered Frost Aegis & planted Frost Seal Bomb!' : '❄️ [关底律·霜契冰封律] Boss凝结霜甲态并在低血英雄身下埋设霜印雷！', kind: 'boss' });
        return 'frost_seal_planted';
      }
    },
    egy_b10: {
      region: 'mediterranean_hades',
      titleZh: '冥秤灵魂裁决',
      titleEn: 'Soul Scale Verdict',
      ruleZh: '连接最高与最低血英雄形成冥秤血链，失衡则双人+5压。',
      ruleEn: 'Tethers highest & lowest HP heroes; imbalance deals +5 Stress to both.',
      counterZh: '双人血量均≥60%则反破冥秤，全队减压12。',
      counterEn: 'Keep both ≥60% HP to break the scale and heal -12 Party Stress.',
      execute(state, boss) {
        const bp = global && global.DDBattlefieldPrimitives;
        const heroes = (state.heroes || []).filter((h) => h && !h.dead && h.hp > 0);
        if (heroes.length >= 2) {
          const sorted = heroes.slice().sort((a, b) => (a.hp / Math.max(1, a.maxHp || 1)) - (b.hp / Math.max(1, b.maxHp || 1)));
          const low = sorted[0];
          const high = sorted[sorted.length - 1];
          if (bp && typeof bp.createLink === 'function') {
            bp.createLink(state, low, high, 'soul_scale', 2, { pct: 0.25 });
          }
          const lowPct = (low.hp || 0) / Math.max(1, low.maxHp || 1);
          const highPct = (high.hp || 0) / Math.max(1, high.maxHp || 1);
          if (lowPct >= 0.6 && highPct >= 0.6) {
            for (const h of heroes) h.stress = Math.max(0, (h.stress || 0) - 12);
            if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '⚖️ [Apex Law · Soul Scale] Balanced HP broke the scale — Party Stress -12!' : '⚖️ [关底律·冥秤灵魂裁决] 队伍血线稳健反破冥秤，全队减压12！', kind: 'boss' });
            return 'countered_scale_balanced';
          }
          low.stress = Math.min(200, (low.stress || 0) + 5);
          high.stress = Math.min(200, (high.stress || 0) + 5);
          if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '⚖️ [Apex Law · Soul Scale] Scale tipped — tethered heroes Stress +5!' : '⚖️ [关底律·冥秤灵魂裁决] 冥秤失衡，灵魂链双端压力+5！', kind: 'boss' });
          return 'soul_scale_imbalance';
        }
        boss.prot = Math.min(80, (boss.prot || 0) + 5);
        return 'soul_scale_solo';
      }
    },
    sum_b10: {
      region: 'ancient_cradle',
      titleZh: '星象泥板律令',
      titleEn: 'Astral Tablet Edict',
      ruleZh: '每回合轮换前/后排禁行区并布流沙格，滞留者降速。',
      ruleEn: 'Rotates Front/Back forbidden zone with Quicksand; staying lowers SPD.',
      counterZh: '换位躲开禁行区可获星象破绽(Boss易伤+15%)。',
      counterEn: 'Reposition out of the zone to expose Boss (+15% Vuln).',
      execute(state, boss) {
        const bp = global && global.DDBattlefieldPrimitives;
        const round = Number(state && state.round) || 1;
        const forbidFront = (round % 2 === 1);
        boss._apexForbidFront = forbidFront;
        if (bp && typeof bp.deployTileZone === 'function') {
          bp.deployTileZone(state, 'hero', forbidFront ? 1 : 3, 'sand_quicksand', 2, boss);
        }
        const heroes = (state.heroes || []).filter((h) => h && !h.dead && h.hp > 0);
        const caught = heroes.filter((h) => forbidFront ? (h.rank || 1) <= 2 : (h.rank || 1) >= 3);
        if (!caught.length) {
          boss.vuln = Math.max(boss.vuln || 0, 2);
          if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '📜 [Apex Law · Astral Edict] Party dodged forbidden zone — Boss exposed!' : '📜 [关底律·星象泥板律令] 全队避开泥板禁区，Boss暴露易伤！', kind: 'boss' });
          return 'countered_edict_dodged';
        }
        for (const h of caught) h.spdMod = Math.max(-4, (h.spdMod || 0) - 1);
        if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? `📜 [Apex Law · Astral Edict] ${forbidFront ? 'Frontline' : 'Backline'} forbidden — ${caught.length} hero(es) slowed!` : `📜 [关底律·星象泥板律令] ${forbidFront ? '前排' : '后排'}禁行律令生效，${caught.length}名英雄降速！`, kind: 'boss' });
        return 'edict_enforced';
      }
    },
    cel_b10: {
      region: 'celtic_mists',
      titleZh: '迷雾幻境法则',
      titleEn: 'Mist Mirage Law',
      ruleZh: '切迷雾态并布迷雾格提升闪避，隐匿身形。',
      ruleEn: 'Enters Mist Veil & deploys Mist Zone to boost Dodge.',
      counterZh: '标记或元素反应可驱散迷雾并使Boss护甲-15。',
      counterEn: 'Mark or trigger an Elemental Reaction to dispel Mist (-15 Boss Armor).',
      execute(state, boss) {
        const bp = global && global.DDBattlefieldPrimitives;
        if (boss.marked || boss.markTurns > 0) {
          boss.prot = Math.max(0, (boss.prot || 0) - 15);
          if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '🌫️ [Apex Law · Mist Mirage] Mark pierced the mist — Boss Armor -15!' : '🌫️ [关底律·迷雾幻境法则] 标记识破迷雾真身，Boss护甲-15！', kind: 'boss' });
          return 'countered_mist_revealed';
        }
        if (bp && typeof bp.setUnitStance === 'function') {
          bp.setUnitStance(state, boss, { id: 'mist_veil', label: isEnLang() ? 'Mist Veil' : '迷雾态', icon: '🌫️', dur: 2, dodgeBonus: 15 });
        }
        if (bp && typeof bp.deployTileZone === 'function') {
          bp.deployTileZone(state, 'enemy', boss.rank || 1, 'mist_shroud', 2, boss);
        }
        boss.dodge = Math.min(80, (boss.dodge || 0) + 10);
        if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '🌫️ [Apex Law · Mist Mirage] Boss vanished into Mist Veil — Dodge up!' : '🌫️ [关底律·迷雾幻境法则] Boss隐入迷雾态，闪避提升！', kind: 'boss' });
        return 'mist_veil_active';
      }
    },
    jpn_b10: {
      region: 'yomi_hyakki',
      titleZh: '百鬼夜行怨律',
      titleEn: 'Night Parade Grudge',
      ruleZh: '统计英雄异常数叠加怨符；≥2层则在后排埋百鬼丧钟雷。',
      ruleEn: 'Stacks Grudge per hero debuff; ≥2 stacks plants Oni Bell Bomb on backline.',
      counterZh: '净化异常使层数归零可令Boss破甲-10。',
      counterEn: 'Cleanse debuffs to 0 stacks to shred -10 Boss Armor.',
      execute(state, boss) {
        const bp = global && global.DDBattlefieldPrimitives;
        const heroes = (state.heroes || []).filter((h) => h && !h.dead && h.hp > 0);
        let debuffs = 0;
        for (const h of heroes) {
          if ((h.bleed || 0) > 0 || (h.blight || 0) > 0 || (h.burn || 0) > 0 || (h.stun || 0) > 0 || (h.blind || 0) > 0) debuffs++;
        }
        boss._apexCurseStacks = debuffs;
        if (debuffs === 0) {
          boss.prot = Math.max(0, (boss.prot || 0) - 10);
          if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '🏮 [Apex Law · Night Grudge] Cleansed party backlashed grudge — Boss Armor -10!' : '🏮 [关底律·百鬼夜行怨律] 队伍洁净无异常，怨律反噬Boss破甲-10！', kind: 'boss' });
          return 'countered_clean_party';
        }
        if (debuffs >= 2 && bp && typeof bp.plantDelayedBomb === 'function') {
          const back = heroes.slice().sort((a, b) => (b.rank || 1) - (a.rank || 1))[0];
          if (back) bp.plantDelayedBomb(state, back, { id: 'apex_oni_bell', label: isEnLang() ? 'Oni Bell Bomb' : '百鬼丧钟', icon: '🔔', turns: 2, baseDmg: 18, elem: 'curse' });
          if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '🏮 [Apex Law · Night Grudge] Grudge capped — Oni Bell Bomb planted on backline!' : '🏮 [关底律·百鬼夜行怨律] 怨符叠满，后排被埋百鬼丧钟雷！', kind: 'boss' });
          return 'oni_bell_planted';
        }
        boss.atkMod = (boss.atkMod || 0) + 4;
        return 'curse_stack_gained';
      }
    },
    azt_b10: {
      region: 'mesoamerica_eclipse',
      titleZh: '黑曜日蚀祭坛',
      titleEn: 'Obsidian Eclipse Altar',
      ruleZh: '奇数日蚀态吸6火把并布黑曜祭坛；偶数切耀斑态。',
      ruleEn: 'Odd rounds: Eclipse drains 6 Torch & raises Altar; Even rounds: Solar Flare.',
      counterZh: '在耀斑态攻击可引爆祭坛对Boss造成22点真伤。',
      counterEn: 'Attack during Solar Flare to detonate Altar for 22 True DMG to Boss.',
      execute(state, boss) {
        const bp = global && global.DDBattlefieldPrimitives;
        const round = Number(state && state.round) || 1;
        const isEclipse = (round % 2 === 1);
        if (bp && typeof bp.setUnitStance === 'function') {
          bp.setUnitStance(state, boss, isEclipse
            ? { id: 'eclipse_dark', label: isEnLang() ? 'Eclipse' : '日蚀态', icon: '🌑', dur: 1 }
            : { id: 'solar_flare', label: isEnLang() ? 'Solar Flare' : '耀斑态', icon: '☀️', dur: 1 });
        }
        if (isEclipse) {
          state.torch = Math.max(0, (state.torch != null ? state.torch : 60) - 6);
          if (bp && typeof bp.deployTileZone === 'function') {
            bp.deployTileZone(state, 'enemy', boss.rank || 1, 'obsidian_altar', 2, boss);
          }
          if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '🌑 [Apex Law · Eclipse Altar] Eclipse fell — Torch -6 & Obsidian Altar raised!' : '🌑 [关底律·黑曜日蚀祭坛] 日蚀降临，火把-6并升起黑曜祭坛！', kind: 'boss' });
          return 'eclipse_altar_raised';
        }
        boss.hp = Math.max(1, (boss.hp || 50) - 22);
        if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '☀️ [Apex Law · Eclipse Altar] Solar Flare detonated Altar — 22 True DMG to Boss!' : '☀️ [关底律·黑曜日蚀祭坛] 耀斑过载引爆黑曜祭坛，Boss受22点真伤！', kind: 'boss' });
        return 'solar_flare_overload';
      }
    }
  };

  function getApexBossSubrule(enemy) {
    if (!enemy) return null;
    const id = typeof enemy === 'string' ? enemy : (enemy.id || enemy.templateId || enemy.baseId || '');
    return APEX_BOSS_SUBRULES[id] || null;
  }

  function isCounteredOutcome(outcome) {
    return typeof outcome === 'string' && (outcome.indexOf('countered_') === 0 || outcome === 'solar_flare_overload');
  }

  function executeApexBossSubrule(state, enemy) {
    if (!state || !enemy || enemy.dead || enemy.hp <= 0) return null;
    const spec = getApexBossSubrule(enemy);
    if (!spec) return null;
    const round = Number(state.round) || 1;
    if (enemy._apexSubruleRound === round) return null;
    enemy._apexSubruleRound = round;
    const outcome = spec.execute(state, enemy);
    enemy._apexLastOutcome = outcome;
    const isCountered = isCounteredOutcome(outcome);
    const hudAudio = global && global.DDM5PrimitivesHudAudio;
    if (hudAudio) {
      if (typeof hudAudio.playM5AudioCue === 'function') {
        hudAudio.playM5AudioCue(isCountered ? 'bomb_detonate' : 'boss_unique_mech');
      }
      if (typeof hudAudio.syncPrimitivesHudToDom === 'function') {
        hudAudio.syncPrimitivesHudToDom(state);
      }
    }
    return { bossId: enemy.id, titleZh: spec.titleZh, outcome, isCountered };
  }

  function renderApexBossSubruleTooltipHtml(enemy, opts) {
    const spec = getApexBossSubrule(enemy);
    if (!spec) return '';
    const en = isEnLang(opts);
    const hl = global && global.DDM5TooltipHighlightPolish && typeof global.DDM5TooltipHighlightPolish.highlightKeywordsHtml === 'function'
      ? global.DDM5TooltipHighlightPolish.highlightKeywordsHtml
      : (s) => String(s || '');
    const ttl = en ? (spec.titleEn || spec.titleZh) : spec.titleZh;
    const rule = en ? (spec.ruleEn || spec.ruleZh) : spec.ruleZh;
    const counter = en ? (spec.counterEn || spec.counterZh) : spec.counterZh;
    return '<div class="dd-apex-subrule-box" data-apex-boss="' + (enemy.id || '') + '" style="margin-top:4px;padding:4px 6px;border-radius:4px;background:rgba(212,175,55,0.12);border:1px solid rgba(212,175,55,0.4);font-size:10.5px;line-height:1.35;">' +
      '<div style="font-weight:700;color:#fde68a;">' + (en ? '👑 Apex Boss Law · ' : '👑 关底独立子规则 · ') + ttl + '</div>' +
      '<div>' + hl(rule) + '</div>' +
      '<div style="color:#86efac;">' + (en ? '💡 Counter: ' : '💡 反制：') + hl(counter) + '</div>' +
      '</div>';
  }

  const api = {
    APEX_BOSS_SUBRULES,
    getApexBossSubrule,
    executeApexBossSubrule,
    renderApexBossSubruleTooltipHtml,
  };

  if (global) global.DDM5ApexBossSubrules = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
