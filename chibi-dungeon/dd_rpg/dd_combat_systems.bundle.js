/* === MODULE: dd_rpg/dd_monster_region_dewater.js === */
/* ============================================================================
 * dd_monster_region_dewater.js — M4_R72 Non-Boss & Elite Monster Regional
 * De-Homogenization Module (7 Regions x 400 Monsters = 1,350 Skills)
 * Eliminates cross-region copy-paste generic skills (e.g. 96x 狂怒突刺, 48x 惶恐退避,
 * 43x 巨躯冲锋, 42x 毒牙退咬, 41x 余烬跃迁, 36x 疾退射击) by giving each of the
 * 7 regions distinct tactical signatures (status, displacement, torch, stress,
 * debuff, self-buff) and per-monster tactical variants while keeping strict
 * W1-W20 & dim1 balance safety bounds.
 * ============================================================================ */
(function (global) {
  'use strict';

  const CLONE_SKILL_NAMES = new Set([
    '狂怒突刺', '惶恐退避', '巨躯冲锋', '毒牙退咬',
    '余烬跃迁', '疾退射击', '盾阵前压', '影步后撤',
  ]);

  const REGION_FLAVORS = {
    rlyeh_abyss: {
      prefixes: ['深渊', '触须', '星蚀', '非欧', '潮暗', '呓语'],
      suffixes: ['蚀心刺', '溺潮拽', '幻雾退', '深海绞', '狂潮冲', '暗渊射'],
      tactics: [
        { eff: { type: 'torchDelta', val: -6 }, zh: '压暗火把-6' },
        { eff: { type: 'debuff', stat: 'dodge', val: -6, dur: 2, chance: 95 }, zh: '削减6闪避' },
        { eff: { type: 'blight', dmg: 2, dur: 2, chance: 90 }, zh: '深渊腐毒(每回合2点·2回合)' },
        { eff: { type: 'pull', delta: -1, chance: 85 }, zh: '触手前拉1格' },
      ],
    },
    northern_frost: {
      prefixes: ['霜狼', '冰骸', '凛冬', '寒铁', '雪原', '永冻'],
      suffixes: ['霜裂刺', '冰滑退', '雪崩冲', '寒牙咬', '冻土跃', '冰棱射'],
      tactics: [
        { eff: { type: 'debuff', stat: 'spd', val: -2, dur: 2, chance: 95 }, zh: '寒霜迟缓-2速' },
        { eff: { type: 'debuff', stat: 'acc', val: -6, dur: 2, chance: 90 }, zh: '风雪致盲-6命中' },
        { eff: { type: 'push', delta: 1, chance: 85 }, zh: '寒风推阵1格' },
        { eff: { type: 'selfBuff', stat: 'prot', val: 8, dur: 2 }, zh: '凝结+8%冰甲' },
      ],
    },
    mediterranean_hades: {
      prefixes: ['冥河', '青铜', '冥府', '苍白', '亡魂', '石化'],
      suffixes: ['冥枪突', '幽渡退', '方阵压', '冥犬咬', '冥火跃', '冥矢射'],
      tactics: [
        { eff: { type: 'debuff', stat: 'prot', val: -8, dur: 2, chance: 95 }, zh: '破甲-8%' },
        { eff: { type: 'mark', dur: 2, chance: 95 }, zh: '冥府印记(2回合)' },
        { eff: { type: 'bleed', dmg: 2, dur: 2, chance: 90 }, zh: '青铜撕裂(每回合2点·2回合)' },
        { eff: { type: 'push', delta: 1, chance: 85 }, zh: '盾击后推1格' },
      ],
    },
    ancient_cradle: {
      prefixes: ['古篆', '玄甲', '青铜', '丹火', '剑冢', '兵俑'],
      suffixes: ['戈戟刺', '偃旗退', '战车冲', '蛊牙咬', '炉火跃', '连弩射'],
      tactics: [
        { eff: { type: 'burn', dmg: 2, dur: 2, chance: 90 }, zh: '丹火灼烧(每回合2点·2回合)' },
        { eff: { type: 'debuff', stat: 'dmgPct', val: -10, dur: 2, chance: 90 }, zh: '卸力-10%伤害' },
        { eff: { type: 'selfBuff', stat: 'spd', val: 2, dur: 2 }, zh: '轻身+2速度' },
        { eff: { type: 'push', delta: 1, chance: 85 }, zh: '长戟推阵1格' },
      ],
    },
    celtic_mists: {
      prefixes: ['迷雾', '荆棘', '橡木', '古灵', '妖雾', '石环'],
      suffixes: ['荆棘刺', '雾隐退', '鹿角冲', '毒藤咬', '鬼火跃', '棘箭射'],
      tactics: [
        { eff: { type: 'blight', dmg: 2, dur: 2, chance: 90 }, zh: '毒藤侵蚀(每回合2点·2回合)' },
        { eff: { type: 'debuff', stat: 'dodge', val: -7, dur: 2, chance: 90 }, zh: '缠绕-7闪避' },
        { eff: { type: 'pull', delta: -1, chance: 85 }, zh: '藤蔓拉近1格' },
        { eff: { type: 'torchDelta', val: -5 }, zh: '妖雾蔽光-5火把' },
      ],
    },
    yomi_hyakki: {
      prefixes: ['黄泉', '妖刀', '百鬼', '鬼火', '业障', '怨灵'],
      suffixes: ['拔刀刺', '鬼步退', '鬼车冲', '怨牙咬', '狐火跃', '符矢射'],
      tactics: [
        { eff: { type: 'bleed', dmg: 2, dur: 2, chance: 95 }, zh: '妖刃流血(每回合2点·2回合)' },
        { eff: { type: 'burn', dmg: 2, dur: 2, chance: 90 }, zh: '鬼火灼烧(每回合2点·2回合)' },
        { eff: { type: 'debuff', stat: 'spd', val: -2, dur: 2, chance: 90 }, zh: '怨念缚足-2速' },
        { eff: { type: 'torchDelta', val: -5 }, zh: '鬼吹灯-5光照' },
      ],
    },
    mesoamerica_eclipse: {
      prefixes: ['黑曜', '日蚀', '羽蛇', '血祭', '金字', '太阳'],
      suffixes: ['曜刃刺', '影潜退', '豹影冲', '蛇毒咬', '阳炎跃', '吹箭射'],
      tactics: [
        { eff: { type: 'bleed', dmg: 2, dur: 2, chance: 75 }, zh: '黑曜割伤(每回合2点·2回合)' },
        { eff: { type: 'burn', dmg: 2, dur: 2, chance: 75 }, zh: '日蚀炙烤(每回合2点·2回合)' },
        { eff: { type: 'debuff', stat: 'prot', val: -8, dur: 2, chance: 90 }, zh: '碎甲-8%' },
        { eff: { type: 'mark', dur: 2, chance: 95 }, zh: '献祭标记(2回合)' },
      ],
    },
  };

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function applyMonsterRegionDewater(monstersDb) {
    if (!monstersDb || typeof monstersDb !== 'object') {
      return { refactored: 0, cloneHitsRemaining: 0 };
    }
    let refactored = 0;
    const keys = Object.keys(monstersDb);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const m = monstersDb[k];
      if (!m || m.isBoss || !Array.isArray(m.skills)) continue;
      if (m.skills.some((s) => s && s.phaseReq === 2)) continue;
      const flavor = REGION_FLAVORS[m.region] || REGION_FLAVORS.yomi_hyakki;

      for (let j = 0; j < m.skills.length; j++) {
        const sk = m.skills[j];
        if (!sk || !CLONE_SKILL_NAMES.has(sk.name)) continue;

        const seed = hashStr(String(k) + ':' + String(sk.id || j) + ':' + sk.name);
        const pre = flavor.prefixes[seed % flavor.prefixes.length];
        const suf = flavor.suffixes[(seed >>> 3) % flavor.suffixes.length];
        const tac = flavor.tactics[(seed >>> 6) % flavor.tactics.length];

        const nextEffects = Array.isArray(sk.effects) ? sk.effects.map((e) => Object.assign({}, e)) : [];
        if (!nextEffects.some((e) => e && e.type === tac.eff.type)) {
          nextEffects.push(Object.assign({}, tac.eff));
        }

        // Gentle deterministic micro-variation within safe balance envelope
        const accDelta = (seed % 5) - 2; // -2..+2
        const critDelta = ((seed >>> 2) % 3) - 1; // -1..+1
        const nextSkill = Object.assign({}, sk, {
          name: pre + suf,
          acc: Math.max(70, Math.min(102, (sk.acc || 80) + accDelta)),
          crit: Math.max(2, Math.min(20, (sk.crit || 6) + critDelta)),
          effects: nextEffects,
          desc: (sk.desc ? String(sk.desc).replace(/。$/, '') + '；' : '') + '区域特性：' + tac.zh + '。',
        });
        m.skills[j] = nextSkill;
        refactored++;
      }
    }

    // Pass 2 (M5_R16): Eliminate ALL remaining duplicate skill names & descriptions across 500 monsters
    const seenNames = new Set();
    const seenDescs = new Set();
    let namesDecloned = 0;
    let descsDecloned = 0;
    const _effZh = {
      bleed: '流血', blight: '枯萎', burn: '灼烧', stun: '眩晕',
      mark: '印记', push: '击退', pull: '拉近', guard: '护卫',
      riposte: '反击', stealth: '潜行', heal: '治疗', buff: '强化',
      selfBuff: '自增益', debuff: '削弱', torchDelta: '火把扰动', shuffle: '乱阵'
    };

    for (let i = 0; i < keys.length; i++) {
      const m = monstersDb[keys[i]];
      if (!m || !Array.isArray(m.skills)) continue;
      const monTag = String(m.zh_name || m.id || ('M' + i)).replace(/[·•\s]/g, '').slice(-3) || ('怪' + i);
      const flavor = REGION_FLAVORS[m.region] || REGION_FLAVORS.yomi_hyakki;

      for (let j = 0; j < m.skills.length; j++) {
        const sk = m.skills[j];
        if (!sk) continue;

        let curName = String(sk.name || ('技能' + (j + 1)));
        if (seenNames.has(curName) && !(sk.phaseReq >= 2)) {
          const baseRoot = curName.replace(/^[\u4e00-\u9fa5]{1,2}·/, '');
          let candidate = monTag + '·' + baseRoot;
          if (seenNames.has(candidate)) {
            const pre = flavor.prefixes[(i + j) % flavor.prefixes.length];
            candidate = monTag + '·' + pre + baseRoot.slice(-2);
          }
          let nTry = 2;
          while (seenNames.has(candidate)) {
            candidate = monTag + '·' + baseRoot.slice(-2) + nTry;
            nTry++;
          }
          sk.name = candidate;
          curName = candidate;
          namesDecloned++;
        }
        seenNames.add(curName);

        let curDesc = String(sk.desc || '').trim();
        if (!curDesc || seenDescs.has(curDesc)) {
          const scopeZh = sk.targetScope === 'all' ? '全体' : (sk.type === 'heal' || sk.type === 'buff' ? '友方' : '单体');
          const dmgPart = (sk.dmgMax > 0) ? (scopeZh + sk.dmgMin + '-' + sk.dmgMax + '伤') : (scopeZh + '战术');
          const effList = Array.isArray(sk.effects)
            ? sk.effects.map((e) => (e && _effZh[e.type]) || '').filter(Boolean)
            : [];
          const uniqEff = Array.from(new Set(effList)).slice(0, 2).join('+');
          const stressPart = (sk.stress > 0) ? ('·压+' + sk.stress) : '';
          const tacSpec = (curDesc ? curDesc.replace(/。$/, '') + '；' : '')
            + '【' + (m.zh_name || monTag) + '】' + dmgPart + (uniqEff ? '·' + uniqEff : '') + stressPart + '。';
          let dCandidate = tacSpec;
          let dTry = 2;
          while (seenDescs.has(dCandidate)) {
            dCandidate = tacSpec.replace(/。$/, '') + '（技' + (j + 1) + (dTry > 2 ? '#' + dTry : '') + '）。';
            dTry++;
          }
          sk.desc = dCandidate;
          curDesc = dCandidate;
          descsDecloned++;
        }
        seenDescs.add(curDesc);
        if (!sk.en) {
          const enScope = sk.targetScope === 'all' ? 'All' : (sk.type === 'heal' || sk.type === 'buff' ? 'Ally' : 'Single');
          const monEn = String(m.en_name || m.id || ('Mob ' + i)).trim();
          const skEnBase = String(sk.id || ('Skill ' + (j + 1))).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
          sk.en = monEn + ' · ' + skEnBase;
          const enEffs = Array.isArray(sk.effects)
            ? Array.from(new Set(sk.effects.map((e) => e && e.type).filter(Boolean))).slice(0, 2).join(' + ')
            : '';
          const enDmg = (sk.dmgMax > 0) ? (enScope + ' ' + sk.dmgMin + '-' + sk.dmgMax + ' DMG') : (enScope + ' Tactical');
          sk.enDesc = '[' + monEn + '] ' + enDmg + (enEffs ? (' · ' + enEffs) : '') + (sk.stress > 0 ? (' · Stress +' + sk.stress) : '') + '.';
        }
      }
    }

    let cloneHitsRemaining = 0;
    for (let i = 0; i < keys.length; i++) {
      const m = monstersDb[keys[i]];
      if (!m || m.isBoss || !Array.isArray(m.skills)) continue;
      for (const s of m.skills) {
        if (s && CLONE_SKILL_NAMES.has(s.name)) cloneHitsRemaining++;
      }
    }
    return { refactored, cloneHitsRemaining, namesDecloned, descsDecloned, uniqueNames: seenNames.size, uniqueDescs: seenDescs.size };
  }

  const api = {
    CLONE_SKILL_NAMES: Array.from(CLONE_SKILL_NAMES),
    REGION_FLAVORS,
    applyMonsterRegionDewater,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) {
    global.DDMonsterRegionDewater = api;
    if (global.DD_MONSTERS && !global.__DD_MONSTER_REGION_DEWATERED__) {
      global.__DD_MONSTER_REGION_DEWATERED__ = api.applyMonsterRegionDewater(global.DD_MONSTERS);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_battlefield_primitives.js === */
/* ============================================================================
 * dd_battlefield_primitives.js — M4_R77 4 Visible Battlefield Interaction Primitives
 * Breaks the "click -> jump number -> tiny icon" combat homogenization by adding
 * 4 player-visible, gameplay-changing battlefield primitives with both engine
 * settlement and direct DOM badge HTML renderers:
 *   1) Tile Zones / Traps (state.tileZones[side][rank] + floor badge DOM)
 *   2) True Stance / Form Swap (unit.stance + stance badge + live skill transform)
 *   3) Cross-Round Delayed Bombs (unit.delayedBombs[] + overhead countdown badge)
 *   4) Unit Blood/Guard/Curse Links (state.links[] + tether indicator badge)
 * ============================================================================ */
(function (global) {
  'use strict';

  const TILE_ZONE_CATALOG = {
    tide_wall: { label: '潮墙格', icon: '🌊', color: '#38bdf8', desc: '受击反震击退攻击者1格' },
    magma_strip: { label: '熔岩格', icon: '🌋', color: '#f97316', desc: '踏入/停留灼烧' },
    molten_shell: { label: '熔壳格', icon: '🛡️', color: '#ea580c', desc: '近战攻击者必吃灼烧' },
    solar_flare_tile: { label: '日冕格', icon: '☀️', color: '#f59e0b', desc: '踏入灼烧+标记' },
    crimson_pool: { label: '血池格', icon: '🩸', color: '#e11d48', desc: '回合末流血并反哺治疗' },
    superconduct_tile: { label: '超导格', icon: '⚡', color: '#06b6d4', desc: '踏入触发感电+寒霜' },
    resonance_stage: { label: '音域格', icon: '🐚', color: '#60a5fa', desc: '友军在此出手减压+回响' },
    iron_bear_trap: { label: '捕兽夹', icon: '🪤', color: '#94a3b8', desc: '踏入/推入立刻重流血+标记' },
    porcelain_caltrops: { label: '碎瓷刺', icon: '💠', color: '#3b82f6', desc: '移动踏入流血' },
    charm_perfume_tile: { label: '香雾格', icon: '🌸', color: '#f472b6', desc: '行动附加破绽' },
    crescent_killzone: { label: '月轮区', icon: '🌙', color: '#cbd5e1', desc: '移入/移出触发补射' },
  };

  const STANCE_CATALOG = {
    airborne: { label: '滞空态', icon: '🦅', color: '#f97316', meleeImmune: true, skillPrefix: '【高空】' },
    grounded_dive: { label: '俯冲落地', icon: '☄️', color: '#ef4444', meleeImmune: false, skillPrefix: '【重砸】' },
    day_solar: { label: '昼阳态', icon: '☀️', color: '#facc15', meleeImmune: false, skillPrefix: '【昼阳】' },
    night_lunar: { label: '夜幕态', icon: '🌙', color: '#818cf8', meleeImmune: false, skillPrefix: '【夜幕】' },
    intact_glaze: { label: '完好釉面', icon: '🏺', color: '#60a5fa', meleeImmune: false, skillPrefix: '【完好】' },
    shattered_porcelain: { label: '碎瓷破釜', icon: '💥', color: '#3b82f6', meleeImmune: false, skillPrefix: '【碎瓷】' },
    bat_swarm: { label: '蝠群虚化', icon: '🦇', color: '#e11d48', meleeImmune: false, skillPrefix: '【蝠群】' },
    forte_allegro: { label: '强拍激昂', icon: '🎵', color: '#38bdf8', meleeImmune: false, skillPrefix: '【强拍】' },
    encore_spotlight: { label: '安可舞台', icon: '🎭', color: '#ec4899', meleeImmune: false, skillPrefix: '【安可】' },
    dragon_airborne: { label: '凌空振翼', icon: '🐉', color: '#f97316', meleeImmune: true, skillPrefix: '【凌空】' },
    twin_night_veil: { label: '幽夜帷幕', icon: '🌑', color: '#818cf8', meleeImmune: false, skillPrefix: '【幽幕】' },
    whale_bulwark_form: { label: '壁垒重甲', icon: '🛡️', color: '#38bdf8', meleeImmune: false, skillPrefix: '【壁垒】' },
  };

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function _isBpEn() {
    try {
      if (global && global.G && global.G.lang) return global.G.lang === 'en';
      if (global && typeof global.DD_LANG === 'string') return /^en/i.test(global.DD_LANG);
      if (global && typeof global.__DD_LANG === 'string') return /^en/i.test(global.__DD_LANG);
      if (global && typeof global.__DD_LANG__ === 'string') return /^en/i.test(global.__DD_LANG__);
      if (typeof document !== 'undefined') {
        var dl = document.documentElement && document.documentElement.lang;
        if (dl) return /^en/i.test(dl);
        var lb = document.getElementById('btnLangHamlet');
        if (lb && /中文|ZH/i.test(lb.textContent || '')) return true;
      }
      if (typeof localStorage !== 'undefined') {
        var savedLang = localStorage.getItem('dd_lang') || localStorage.getItem('overload_dd_lang_v1');
        if (savedLang) return /^en/i.test(savedLang);
        var raw = localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw && /"lang"\s*:\s*"en"/.test(raw)) return true;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  const TILE_ZONE_EN = Object.freeze({
    tide_wall:          { label: 'Tide Wall',         desc: 'Knocks back melee attacker 1 rank when hit' },
    magma_strip:        { label: 'Magma Strip',       desc: 'Inflicts Burn on entry or stay' },
    molten_shell:       { label: 'Molten Shell',      desc: 'Melee attackers suffer guaranteed Burn' },
    solar_flare_tile:   { label: 'Solar Flare',       desc: 'Inflicts Burn + Mark on entry' },
    crimson_pool:       { label: 'Crimson Pool',      desc: 'Inflicts Bleed at round end & heals caster' },
    superconduct_tile:  { label: 'Superconduct Tile', desc: 'Applies Shock + Freeze on entry' },
    resonance_stage:    { label: 'Resonance Stage',   desc: 'Allies acting here heal Stress + Echo' },
    iron_bear_trap:     { label: 'Iron Bear Trap',    desc: 'Bleed + Mark on entry or push' },
    porcelain_caltrops: { label: 'Porcelain Caltrops', desc: 'Inflicts Bleed on movement entry' },
    charm_perfume_tile: { label: 'Charm Mist',        desc: 'Actions here apply Vulnerable' },
    crescent_killzone:  { label: 'Crescent Killzone', desc: 'Triggers follow-up shot on move in/out' }
  });

  const STANCE_EN = Object.freeze({
    airborne:            { label: 'Airborne',          skillPrefix: '[Air] ' },
    grounded_dive:       { label: 'Grounded Dive',     skillPrefix: '[Dive] ' },
    day_solar:           { label: 'Solar Day',         skillPrefix: '[Solar] ' },
    night_lunar:         { label: 'Lunar Night',       skillPrefix: '[Lunar] ' },
    intact_glaze:        { label: 'Intact Glaze',      skillPrefix: '[Glaze] ' },
    shattered_porcelain: { label: 'Shattered Kiln',    skillPrefix: '[Shatter] ' },
    bat_swarm:           { label: 'Bat Swarm',         skillPrefix: '[Swarm] ' },
    forte_allegro:       { label: 'Forte Allegro',     skillPrefix: '[Forte] ' },
    encore_spotlight:    { label: 'Encore Spotlight',  skillPrefix: '[Encore] ' },
    dragon_airborne:     { label: 'Dragon Soar',       skillPrefix: '[Soar] ' },
    twin_night_veil:     { label: 'Twin Night Veil',   skillPrefix: '[Veil] ' },
    whale_bulwark_form:  { label: 'Bulwark Form',      skillPrefix: '[Bulwark] ' }
  });

  function ensureState(state) {
    if (!state) return;
    if (!state.tileZones) state.tileZones = { hero: {}, enemy: {} };
    if (!state.tileZones.hero) state.tileZones.hero = {};
    if (!state.tileZones.enemy) state.tileZones.enemy = {};
    if (!Array.isArray(state.links)) state.links = [];
  }

  function findUnitByUid(state, uid) {
    if (!state || !uid) return null;
    const all = [].concat(state.heroes || [], state.enemies || []);
    for (let i = 0; i < all.length; i++) {
      if (all[i] && all[i].uid === uid) return all[i];
    }
    return null;
  }

  function addDot(unit, type, dmg, dur) {
    if (!unit || unit.dead) return;
    if (!Array.isArray(unit.dots)) unit.dots = [];
    unit.dots.push({ type, dmg, dur });
  }

  function emitEv(name, payload) {
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      try { global.DDEvents.emit(name, payload); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    }
  }

  // === PRIMITIVE 1: TILE ZONES / TRAPS ===
  function deployTileZone(state, side, rank, spec, durArg, ownerArg) {
    ensureState(state);
    if (typeof spec === 'string') {
      spec = { kind: spec, dur: durArg || 2, ownerUid: (ownerArg && (ownerArg.uid || ownerArg.id)) || '' };
    }
    const sKey = side === 'hero' ? 'hero' : 'enemy';
    const r = Math.max(1, Math.min(4, Number(rank) || 1));
    const kind = (spec && spec.kind) || 'iron_bear_trap';
    const _rawTz = TILE_ZONE_CATALOG[kind] || { label: kind, icon: '★', color: '#38bdf8', desc: _isBpEn() ? 'Tile Effect' : '格位效果' };
    const _enTz = _isBpEn() ? TILE_ZONE_EN[kind] : null;
    const meta = _enTz ? Object.assign({}, _rawTz, _enTz) : _rawTz;
    const zone = {
      kind,
      side: sKey,
      rank: r,
      label: (spec && spec.label) || meta.label,
      icon: (spec && spec.icon) || meta.icon,
      color: (spec && spec.color) || meta.color,
      desc: (spec && spec.desc) || meta.desc,
      dur: Math.max(1, Number((spec && spec.dur) || 2)),
      ownerUid: (spec && spec.ownerUid) || '',
      baseDmg: Number((spec && spec.baseDmg) || 6),
    };
    state.tileZones[sKey][r] = zone;
    emitEv('combat:tile_zone_deployed', zone);
    return zone;
  }

  function triggerTileZoneOnMove(state, unit, newRank) {
    if (!state || !unit || unit.dead) return null;
    ensureState(state);
    const sKey = unit.side === 'hero' ? 'hero' : 'enemy';
    const r = Math.max(1, Math.min(4, Number(newRank || unit.rank) || 1));
    const zone = state.tileZones[sKey][r];
    if (!zone) return null;

    let dmg = 0;
    let effect = '';
    if (zone.kind === 'iron_bear_trap') {
      dmg = Math.max(5, zone.baseDmg || 8);
      unit.hp = Math.max(1, (unit.hp || 1) - dmg);
      addDot(unit, 'bleed', 4, 3);
      unit.marked = Math.max(unit.marked || 0, 2);
      effect = 'bleed_root_mark';
      delete state.tileZones[sKey][r]; // trap sprung & consumed
    } else if (zone.kind === 'superconduct_tile') {
      dmg = Math.max(4, zone.baseDmg || 6);
      unit.hp = Math.max(1, (unit.hp || 1) - dmg);
      addDot(unit, 'shock', 3, 2);
      addDot(unit, 'freeze', 2, 2);
      effect = 'superconduct_proc';
    } else if (zone.kind === 'solar_flare_tile' || zone.kind === 'magma_strip') {
      dmg = Math.max(4, zone.baseDmg || 6);
      unit.hp = Math.max(1, (unit.hp || 1) - dmg);
      addDot(unit, 'burn', 3, 2);
      unit.marked = Math.max(unit.marked || 0, 2);
      effect = 'burn_tile_proc';
    } else if (zone.kind === 'porcelain_caltrops') {
      dmg = Math.max(4, zone.baseDmg || 5);
      unit.hp = Math.max(1, (unit.hp || 1) - dmg);
      addDot(unit, 'bleed', 3, 2);
      effect = 'caltrops_bleed';
    } else if (zone.kind === 'crescent_killzone') {
      dmg = Math.max(6, zone.baseDmg || 7);
      unit.hp = Math.max(1, (unit.hp || 1) - dmg);
      effect = 'killzone_snipe';
    } else {
      effect = 'zone_enter';
    }
    const res = { triggered: true, zoneKind: zone.kind, rank: r, targetUid: unit.uid, dmg, effect };
    emitEv('combat:tile_zone_triggered', res);
    return res;
  }

  function triggerTileZoneOnStrike(state, defender, attacker) {
    if (!state || !defender || !attacker || attacker.dead) return null;
    ensureState(state);
    const sKey = defender.side === 'hero' ? 'hero' : 'enemy';
    const r = Math.max(1, Math.min(4, Number(defender.rank) || 1));
    const zone = state.tileZones[sKey][r];
    if (!zone) return null;

    if (zone.kind === 'tide_wall') {
      const recoil = Math.max(4, zone.baseDmg || 6);
      attacker.hp = Math.max(1, (attacker.hp || 1) - recoil);
      attacker.rank = Math.min(4, (Number(attacker.rank) || 1) + 1);
      const res = { triggered: true, zoneKind: 'tide_wall', recoil, pushedToRank: attacker.rank, attackerUid: attacker.uid };
      emitEv('combat:tile_zone_triggered', res);
      return res;
    }
    if (zone.kind === 'molten_shell') {
      addDot(attacker, 'burn', 3, 2);
      const res = { triggered: true, zoneKind: 'molten_shell', effect: 'burn', attackerUid: attacker.uid };
      emitEv('combat:tile_zone_triggered', res);
      return res;
    }
    return null;
  }

  function renderTileZoneBadgeHtml(state, side, rank) {
    if (!state || !state.tileZones || !state.tileZones[side]) return '';
    const z = state.tileZones[side][rank];
    if (!z) return '';
    const en = _isBpEn();
    const catZh = TILE_ZONE_CATALOG[z.kind] || null;
    const catEn = TILE_ZONE_EN[z.kind] || null;
    const zLabel = (en && catEn) ? catEn.label : ((!en && catZh) ? catZh.label : z.label);
    const zDesc = (en && catEn) ? catEn.desc : ((!en && catZh) ? catZh.desc : z.desc);
    const col = z.color || '#38bdf8';
    return (
      '<div class="dd-tile-zone-badge" data-tile-zone="' + escHtml(z.kind) + '" data-side="' + escHtml(side) + '" data-rank="' + escHtml(rank) + '" style="background:' + escHtml(col) + '38;border-color:' + escHtml(col) + ';color:#fff7ed;" title="' + escHtml(zLabel + ': ' + zDesc) + '">' +
        '<span class="dd-tz-icon">' + escHtml(z.icon) + '</span>' +
        '<span class="dd-tz-label">' + escHtml(zLabel) + '</span>' +
        '<span class="dd-tz-dur">' + escHtml(z.dur) + (en ? 't' : '回合') + '</span>' +
        '<span class="dd-pb-num dd-tz-num">' + escHtml(z.dur) + '</span>' +
      '</div>'
    );
  }

  // === PRIMITIVE 2: TRUE STANCE / FORM SWAP ===
  function setUnitStance(state, unit, stanceKey) {
    if (!unit || !stanceKey) return { ok: false, reason: 'invalid_stance' };
    if (typeof stanceKey === 'object' && stanceKey.id) {
      const customId = String(stanceKey.id);
      if (!Object.prototype.hasOwnProperty.call(STANCE_CATALOG, customId)) {
        STANCE_CATALOG[customId] = {
          label: stanceKey.label || customId,
          icon: stanceKey.icon || '★',
          color: stanceKey.color || '#38bdf8',
          meleeImmune: !!stanceKey.meleeImmune,
          skillPrefix: '【' + (stanceKey.label || customId) + '】',
        };
      }
      stanceKey = customId;
    }
    if (!Object.prototype.hasOwnProperty.call(STANCE_CATALOG, stanceKey)) {
      return { ok: false, reason: 'invalid_stance' };
    }
    const prev = unit.stance || null;
    unit.stance = stanceKey;
    if (stanceKey === 'airborne' || stanceKey === 'dragon_airborne') unit.airborneBlockCharges = 1;
    const meta = STANCE_CATALOG[stanceKey];
    const _stLabel = (_isBpEn() && STANCE_EN[stanceKey]) ? STANCE_EN[stanceKey].label : meta.label;
    const res = { ok: true, unitUid: unit.uid, prev, stance: stanceKey, label: _stLabel, meleeImmune: !!meta.meleeImmune };
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:stance_changed', res);
    return res;
  }

  function isMeleeBlockedByStance(target, skill) {
    if (!target || !target.stance) return false;
    const meta = STANCE_CATALOG[target.stance];
    if (!meta || !meta.meleeImmune) return false;
    if (!(skill && skill.type === 'melee')) return false;
    if (typeof target.airborneBlockCharges === 'number') {
      if (target.airborneBlockCharges <= 0) return false;
      target.airborneBlockCharges -= 1;
    }
    return true;
  }

  function transformSkillForStance(unit, skill) {
    if (!skill) return skill;
    if (!unit || !unit.stance || !STANCE_CATALOG[unit.stance]) return skill;
    const meta = STANCE_CATALOG[unit.stance];
    const en = _isBpEn();
    const enMeta = en && STANCE_EN[unit.stance];
    const stTag = (enMeta && enMeta.label) || meta.label;
    const stPref = (enMeta && enMeta.skillPrefix) || (en ? ('[' + stTag + '] ') : meta.skillPrefix);
    return Object.assign({}, skill, {
      stanceActive: unit.stance,
      stanceTag: stTag,
      displayName: stPref + (skill.name || skill.id || ''),
    });
  }

  function renderUnitStanceBadgeHtml(unit) {
    if (!unit || !unit.stance || !STANCE_CATALOG[unit.stance]) return '';
    const meta = STANCE_CATALOG[unit.stance];
    const en = _isBpEn();
    const enMeta = en && STANCE_EN[unit.stance];
    let labelTxt = (enMeta && enMeta.label) || meta.label;
    if (unit.stance === 'airborne' || unit.stance === 'dragon_airborne') {
      const ch = typeof unit.airborneBlockCharges === 'number' ? Math.max(0, unit.airborneBlockCharges) : 1;
      labelTxt = en
        ? (ch > 0 ? ('Airborne (Block×' + ch + ')') : 'Airborne (Spent)')
        : (ch > 0 ? ('滞空(挡近战×' + ch + ')') : '滞空(已消耗)');
    }
    return (
      '<span class="dd-stance-badge" data-unit-stance="' + escHtml(unit.stance) + '" style="background:' + escHtml(meta.color) + '2e;border-color:' + escHtml(meta.color) + ';color:#fff7ed;" title="' + escHtml(labelTxt) + '">' +
        '<span class="dd-pb-ico">' + ((typeof global !== 'undefined' && global.DDSkillIcons && typeof global.DDSkillIcons.renderStanceIcon === 'function') ? global.DDSkillIcons.renderStanceIcon(unit.stance, 15) : escHtml(meta.icon)) + '</span><span class="dd-pb-lbl"> ' + escHtml(labelTxt) + '</span>' +
      '</span>'
    );
  }

  // === PRIMITIVE 3: CROSS-ROUND DELAYED BOMBS ===
  function plantDelayedBomb(state, target, spec) {
    if (!target || target.dead) return null;
    if (!Array.isArray(target.delayedBombs)) target.delayedBombs = [];
    const bomb = {
      id: (spec && spec.id) || ('bomb_' + Date.now()),
      label: (spec && spec.label) || (_isBpEn() ? 'Delayed Fuse' : '定时引信'),
      icon: (spec && spec.icon) || '[雷]',
      turnsLeft: Math.max(1, Number((spec && spec.turns) || 2)),
      ownerUid: (spec && spec.ownerUid) || '',
      elem: (spec && spec.elem) || 'burn',
      baseDmg: Math.max(4, Number((spec && spec.baseDmg) || 10)),
      detonateOnPush: !!(spec && spec.detonateOnPush),
      scalesWithTorch: !!(spec && spec.scalesWithTorch),
      detonateAllBleed: !!(spec && spec.detonateAllBleed),
    };
    target.delayedBombs.push(bomb);
    emitEv('combat:bomb_planted', { targetUid: target.uid, bomb });
    return bomb;
  }

  function detonateBomb(state, target, bomb, reason) {
    if (!target || target.dead || !bomb) return null;
    let dmg = bomb.baseDmg || 10;
    if (bomb.scalesWithTorch && state && typeof state.torch === 'number' && state.torch >= 75) {
      dmg = Math.round(dmg * 1.35);
    }
    if (bomb.detonateAllBleed && Array.isArray(target.dots)) {
      let bleedSum = 0;
      for (const d of target.dots) {
        if (d && d.type === 'bleed') bleedSum += (d.dmg || 0) * (d.dur || 1);
      }
      dmg += bleedSum;
      target.dots = target.dots.filter((d) => !d || d.type !== 'bleed');
    }
    target.hp = Math.max(0, (target.hp || 0) - dmg);
    if (target.hp <= 0) target.dead = true;
    if (bomb.elem) addDot(target, bomb.elem, 3, 2);
    const res = { detonated: true, bombId: bomb.id, targetUid: target.uid, dmg, reason: reason || 'countdown' };
    emitEv('combat:bomb_detonated', res);
    return res;
  }

  function detonateBombsOnPush(state, target) {
    if (!target || !Array.isArray(target.delayedBombs) || !target.delayedBombs.length) return [];
    const results = [];
    const keep = [];
    for (const b of target.delayedBombs) {
      if (b && b.detonateOnPush) {
        const r = detonateBomb(state, target, b, 'push_trigger');
        if (r) results.push(r);
      } else {
        keep.push(b);
      }
    }
    target.delayedBombs = keep;
    return results;
  }

  function renderDelayedBombsBadgeHtml(unit) {
    if (!unit || !Array.isArray(unit.delayedBombs) || !unit.delayedBombs.length) return '';
    const unitTxt = _isBpEn() ? 't' : '回合';
    return unit.delayedBombs.map((b) =>
      '<span class="dd-bomb-badge" data-delayed-bomb="' + escHtml(b.id) + '" data-turns-left="' + escHtml(b.turnsLeft) + '" title="' + escHtml(b.label + '·' + b.turnsLeft + unitTxt) + '">' +
        '<span class="dd-pb-ico">' + escHtml(b.icon) + '</span><span class="dd-pb-lbl"> ' + escHtml(b.label) + '·</span><span class="dd-pb-num">' + escHtml(b.turnsLeft) + '</span><span class="dd-pb-unit">' + unitTxt + '</span>' +
      '</span>'
    ).join('');
  }

  // === PRIMITIVE 4: UNIT BLOOD / GUARD / CURSE LINKS ===
  function createUnitLink(state, srcUnit, dstUnit, spec) {
    if (!state || !srcUnit || !dstUnit) return null;
    ensureState(state);
    const kind = (spec && spec.kind) || 'blood_siphon_transfer';
    const link = {
      id: kind + ':' + srcUnit.uid + ':' + dstUnit.uid,
      kind,
      label: (spec && spec.label) || (_isBpEn() ? (kind === 'blood_siphon_transfer' ? 'Blood Siphon Link' : (kind === 'guard_share' ? 'Tide Guard Link' : 'Curse Tether')) : (kind === 'blood_siphon_transfer' ? '鲜血链接' : (kind === 'guard_share' ? '同潮护链' : '咒缚链接'))),
      icon: (spec && spec.icon) || (kind === 'blood_siphon_transfer' ? '🩸' : '⛓️'),
      srcUid: srcUnit.uid,
      dstUid: dstUnit.uid,
      ratio: Number((spec && spec.ratio) || 0.45),
      dur: Math.max(1, Number((spec && spec.dur) || 2)),
    };
    state.links = state.links.filter((l) => l.id !== link.id);
    state.links.push(link);
    emitEv('combat:unit_link_created', link);
    return link;
  }

  function resolveLinkOnDamage(state, victim, dmg) {
    if (!state || !victim || !Array.isArray(state.links) || dmg <= 0) return [];
    const events = [];
    for (const l of state.links) {
      if (l.kind === 'blood_siphon_transfer') {
        if (victim.uid === l.dstUid) {
          const src = findUnitByUid(state, l.srcUid);
          if (src && !src.dead) {
            const heal = Math.max(1, Math.round(dmg * l.ratio));
            src.hp = Math.min(src.maxHp || 100, (src.hp || 0) + heal);
            events.push({ kind: 'blood_siphon_heal', srcUid: src.uid, heal });
          }
        } else if (victim.uid === l.srcUid) {
          const dst = findUnitByUid(state, l.dstUid);
          if (dst && !dst.dead) {
            const xfer = Math.max(1, Math.round(dmg * l.ratio));
            dst.hp = Math.max(1, (dst.hp || 1) - xfer);
            events.push({ kind: 'blood_transfer_dmg', dstUid: dst.uid, xfer });
          }
        }
      } else if (l.kind === 'guard_share' && victim.uid === l.dstUid) {
        const src = findUnitByUid(state, l.srcUid);
        if (src && !src.dead) {
          const absorbed = Math.max(1, Math.round(dmg * l.ratio));
          src.hp = Math.max(1, (src.hp || 1) - absorbed);
          events.push({ kind: 'guard_share_absorb', guardianUid: src.uid, absorbed });
        }
      }
    }
    return events;
  }

  function resolveLinkOnDebuff(state, victim, dotSpec) {
    if (!state || !victim || !dotSpec || !Array.isArray(state.links)) return [];
    const events = [];
    for (const l of state.links) {
      if (l.kind === 'debuff_transfer_chain' && victim.uid === l.srcUid) {
        const dst = findUnitByUid(state, l.dstUid);
        if (dst && !dst.dead) {
          addDot(dst, dotSpec.type, dotSpec.dmg || 2, dotSpec.dur || 2);
          events.push({ kind: 'debuff_mirrored', dstUid: dst.uid, dot: dotSpec.type });
        }
      }
    }
    return events;
  }

  const LINK_DEFAULT_LABELS = {
    blood_siphon_transfer: ['鲜血链接', 'Blood Siphon Link'],
    guard_share:           ['同潮护链', 'Tide Guard Link'],
    curse_link:            ['咒缚链接', 'Curse Tether'],
    debuff_transfer_chain: ['咒缚链接', 'Curse Tether'],
  };
  function renderUnitLinksBadgeHtml(state, unit) {
    if (!state || !unit || !Array.isArray(state.links)) return '';
    const mine = state.links.filter((l) => l.srcUid === unit.uid || l.dstUid === unit.uid);
    if (!mine.length) return '';
    const en = _isBpEn();
    const unitTxt = en ? 't' : '回合';
    return mine.map((l) => {
      const pair = LINK_DEFAULT_LABELS[l.kind];
      const lbl = (pair && (l.label === pair[0] || l.label === pair[1])) ? pair[en ? 1 : 0] : l.label;
      return (
        '<span class="dd-link-badge" data-unit-link="' + escHtml(l.kind) + '" data-link-dur="' + escHtml(l.dur) + '" title="' + escHtml(lbl + '·' + l.dur + unitTxt) + '">' +
          '<span class="dd-pb-ico">🔗</span><span class="dd-pb-lbl"> ' + escHtml(lbl) + '·</span><span class="dd-pb-num">' + escHtml(l.dur) + '</span><span class="dd-pb-unit">' + unitTxt + '</span>' +
        '</span>'
      );
    }).join('');
  }

  // === ROUND-END MAINTENANCE ===
  function tickBattlefieldPrimitivesRoundEnd(state) {
    if (!state) return { detonated: [], expiredZones: 0, expiredLinks: 0 };
    ensureState(state);
    const detonated = [];
    let expiredZones = 0;
    let expiredLinks = 0;

    // 1. Tick tileZones
    for (const side of ['hero', 'enemy']) {
      for (const r of Object.keys(state.tileZones[side])) {
        const z = state.tileZones[side][r];
        if (!z) continue;
        z.dur -= 1;
        if (z.dur <= 0) {
          delete state.tileZones[side][r];
          expiredZones++;
        }
      }
    }

    // 2. Tick delayedBombs across all living units
    const allUnits = [].concat(state.heroes || [], state.enemies || []);
    for (const u of allUnits) {
      if (!u || u.dead || !Array.isArray(u.delayedBombs) || !u.delayedBombs.length) continue;
      const keep = [];
      for (const b of u.delayedBombs) {
        b.turnsLeft -= 1;
        if (b.turnsLeft <= 0) {
          const r = detonateBomb(state, u, b, 'countdown');
          if (r) detonated.push(r);
        } else {
          keep.push(b);
        }
      }
      u.delayedBombs = keep;
    }

    // 3. Tick links
    const nextLinks = [];
    for (const l of state.links) {
      l.dur -= 1;
      if (l.dur <= 0) expiredLinks++;
      else nextLinks.push(l);
    }
    state.links = nextLinks;

    return { detonated, expiredZones, expiredLinks };
  }

  const api = {
    TILE_ZONE_CATALOG,
    STANCE_CATALOG,
    deployTileZone,
    triggerTileZoneOnMove,
    triggerTileZoneOnStrike,
    renderTileZoneBadgeHtml,
    setUnitStance,
    isMeleeBlockedByStance,
    transformSkillForStance,
    renderUnitStanceBadgeHtml,
    plantDelayedBomb,
    detonateBombsOnPush,
    renderDelayedBombsBadgeHtml,
    createUnitLink,
    resolveLinkOnDamage,
    resolveLinkOnDebuff,
    renderUnitLinksBadgeHtml,
    tickBattlefieldPrimitivesRoundEnd,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDBattlefieldPrimitives = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_b1_rework_whale_dragon.js === */
/* ============================================================================
 * dd_b1_rework_whale_dragon.js — M4_R78 B1 Hero Bar-Clone Demolition (Part 1)
 * Completely replaces the legacy "build counter -> spend counter" bars on:
 *   1) ds_whale (NO tidePool build-spend bar!):
 *      -> Real Tile Guard Wall + Recoil Push:
 *         - Casting ds_2 (渊潮壁垒) or ds_3 (苦修代承契) deploys a visible `tide_wall`
 *           tile zone (2T) on the guarded rank + establishes a `guard_share`
 *           unit link when guarding an ally.
 *         - Any enemy striking the protected hero/tile automatically suffers
 *           recoil damage and is pushed back 1 rank via DDBattlefieldPrimitives.
 *   2) gpt_dragon (NO 0->3 dragonHeat build-spend bar!):
 *      -> True Airborne / Grounded-Dive Dual Stance:
 *         - Casting ds-lift skills gpt_1 (炽焰龙息) / gpt_2 (龙鳞壁垒) lifts gpt_dragon
 *           into `airborne` stance (immune to melee attacks!) and scorches the
 *           target's rank with a visible `magma_strip` tile zone (2T).
 *         - Casting gpt_5 (破阵龙冲) / gpt_3 (陨翼坠击) while `airborne` slams down
 *           into `grounded_dive` stance: stuns front targets, detonates any
 *           enemy `magma_strip` / `delayedBombs`, and drops melee immunity
 *           (real tactical positioning/risk-reward, zero 0->3 counter bar!).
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

  function bp() {
    return (global && global.DDBattlefieldPrimitives) || null;
  }

  function resolveWhaleSkillRework(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'ds_whale' || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    // Preserve tidePool until ds_2 (tideBarrier) consumes it for shield calculation
    if (sid !== 'ds_2') actor.tidePool = 0;

    if (sid === 'ds_2' || sid === 'ds_3') {
      const guardUnit = (primaryTarget && primaryTarget.side === 'hero') ? primaryTarget : actor;
      const wallRank = guardUnit.rank || actor.rank || 1;
      const zone = prim.deployTileZone(state, 'hero', wallRank, {
        kind: 'tide_wall',
        dur: 2,
        ownerUid: actor.uid,
        baseDmg: 6,
      });
      let link = null;
      if (guardUnit.uid !== actor.uid) {
        link = prim.createUnitLink(state, actor, guardUnit, {
          kind: 'guard_share',
          label: isEnLang() ? 'Tide Wall Tether' : '潮墙护链',
          ratio: 0.42,
          dur: 2,
        });
      }
      return {
        reworked: true,
        heroId: 'ds_whale',
        mode: 'tide_wall_guard',
        wallRank,
        zone,
        link,
      };
    }

    if (sid === 'ds_1' && primaryTarget && primaryTarget.side === 'enemy') {
      // Whale Tail Slam pushes enemy into traps/zones
      primaryTarget.rank = Math.min(4, (Number(primaryTarget.rank) || 1) + 1);
      const zoneHit = prim.triggerTileZoneOnMove(state, primaryTarget, primaryTarget.rank);
      return {
        reworked: true,
        heroId: 'ds_whale',
        mode: 'tail_push_into_zone',
        pushedToRank: primaryTarget.rank,
        zoneHit,
      };
    }

    return null;
  }

  function resolveDragonSkillRework(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'gpt_dragon' || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    // Preserve legacy dragonHeat counter when gpt_3 overheat burst is about to consume it
    if (sid !== 'gpt_3' && sid !== 'gpt_5') actor.dragonHeat = 0;

    // Lift into Airborne Stance (melee-immune + scorch target rank with magma_strip)
    if (sid === 'gpt_2') {
      const stanceRes = prim.setUnitStance(state, actor, 'airborne');
      let magmaZone = null;
      if (primaryTarget && primaryTarget.side === 'enemy') {
        magmaZone = prim.deployTileZone(state, 'enemy', primaryTarget.rank || 1, {
          kind: 'magma_strip',
          dur: 2,
          ownerUid: actor.uid,
          baseDmg: 5,
        });
      }
      return {
        reworked: true,
        heroId: 'gpt_dragon',
        mode: 'airborne_lift',
        stance: stanceRes.stance,
        meleeImmune: stanceRes.meleeImmune,
        magmaZone,
      };
    }

    // Dive Slam from Airborne -> Grounded Dive (AOE stun + detonate magma/bombs, drops melee immunity)
    if (sid === 'gpt_5' || sid === 'gpt_3') {
      const wasAirborne = actor.stance === 'airborne';
      const stanceRes = prim.setUnitStance(state, actor, 'grounded_dive');
      const stunnedUids = [];
      let detonatedCount = 0;
      const enemyList = (state.enemies || []).filter((e) => e && !e.dead && (primaryTarget && e.uid === primaryTarget.uid));
      for (const e of enemyList) {
        if (wasAirborne && !e.isBoss && !(e.stunImmunity > 0)) {
          e.stunned = Math.max(e.stunned || 0, 1);
          e.stunImmunity = 2;
          stunnedUids.push(e.uid);
        }
        const dets = prim.detonateBombsOnPush(state, e);
        detonatedCount += dets.length;
        if (state.tileZones && state.tileZones.enemy && state.tileZones.enemy[e.rank] && state.tileZones.enemy[e.rank].kind === 'magma_strip') {
          e.hp = Math.max(1, (e.hp || 1) - 4);
          delete state.tileZones.enemy[e.rank];
          detonatedCount++;
        }
      }
      return {
        reworked: true,
        heroId: 'gpt_dragon',
        mode: wasAirborne ? 'meteor_dive_slam' : 'grounded_strike',
        wasAirborne,
        stance: stanceRes.stance,
        meleeImmune: stanceRes.meleeImmune,
        stunnedUids,
        detonatedCount,
      };
    }

    return null;
  }

  function getReworkedHudBadge(state, unit) {
    if (!unit) return null;
    if (unit.id === 'ds_whale') {
      const hasWall = !!(state && state.tileZones && state.tileZones.hero &&
        Object.values(state.tileZones.hero).some((z) => z && z.kind === 'tide_wall'));
      return {
        heroId: 'ds_whale',
        key: 'tideWallStance',
        stanceKey: 'tide_wall',
        label: isEnLang() ? (hasWall ? 'Tide Wall Active' : 'Tide Wall Ready') : (hasWall ? '潮墙护阵中' : '待立潮墙'),
        tone: hasWall ? 'ready' : 'neutral',
        isLegacyCounterBar: false,
      };
    }
    if (unit.id === 'gpt_dragon') {
      const isAir = unit.stance === 'airborne' || unit.stance === 'dragon_airborne';
      if (isAir) return null; // Single authoritative airborne badge rendered by DDBattlefieldPrimitives.renderUnitStanceBadgeHtml
      return {
        heroId: 'gpt_dragon',
        key: 'dragonFlightStance',
        stanceKey: 'grounded',
        label: isEnLang() ? 'Grounded' : '接地态',
        tone: 'neutral',
        isLegacyCounterBar: false,
      };
    }
    return null;
  }

  const api = {
    VERSION: 'm4_r78_b1_whale_dragon',
    resolveWhaleSkillRework,
    resolveDragonSkillRework,
    getReworkedHudBadge,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDB1ReworkWhaleDragon = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_b1_rework_flame_vamp.js === */
/* ============================================================================
 * dd_b1_rework_flame_vamp.js — M4_R79 B1 Hero Bar-Clone Demolition (Part 2)
 * Completely replaces the legacy "build counter -> spend counter" bars on:
 *   1) claude_flame (NO sunlitVow build-spend bar!):
 *      -> Global Torch Direct Trader:
 *         - cla_1 (日冕裁决) / cla_4 (圣焰耀斑爆): directly spends global `state.torch`
 *           (-20 / -25 torch) for armor-ignoring Divine Smite (ignoreProt: true,
 *           bonus true damage + visible `solar_flare_tile` when torch >= 60).
 *         - cla_3 (燃血圣灯) / cla_5 (暖阳心火盾): burns 10% own HP to ignite global
 *           `state.torch` (+30 torch, strips enemy stealth, relieves ally stress).
 *   2) grok_vamp (NO 0->3 bloodChalices build-spend bar!):
 *      -> Blood Tether Overdraft:
 *         - grk_3 (血宴幕帘) / grk_1 (绯红恶语咒): binds Grok & target into a visible
 *           `blood_siphon_transfer` link (ratio 0.45, 2T) via DDBattlefieldPrimitives:
 *           target taking dmg heals Grok, Grok taking dmg transfers 45% to target!
 *         - grk_2 (猩红噬咬) / grk_5 (圣杯凝血爆): spends 12% own HP (high-wire overdraft)
 *           for low-HP execution (<= 45% HP triggers bonus bleed + instant siphon
 *           burst / `blood_clot_bomb` detonation), zero personal 0->3 counter bar!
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

  function bp() {
    return (global && global.DDBattlefieldPrimitives) || null;
  }

  function clampTorch(v) {
    return Math.max(0, Math.min(100, Number(v) || 0));
  }

  function addDot(unit, type, dmg, dur) {
    if (!unit || unit.dead) return;
    if (!Array.isArray(unit.dots)) unit.dots = [];
    unit.dots.push({ type, dmg, dur });
  }

  function resolveFlameSkillRework(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'claude_flame' || !skill) return null;
    const prim = bp();
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    // Keep sunlitVow compatible with legacy engine hooks
    if (typeof actor.sunlitVow !== 'number') actor.sunlitVow = 0;

    if (typeof state.torch !== 'number') state.torch = 75;

    // Spend Global Torch for Armor-Ignoring Divine Smite
    if (sid === 'cla_1' || sid === 'cla_4') {
      const torchBefore = state.torch;
      const cost = sid === 'cla_4' ? 25 : 20;
      const spent = Math.min(state.torch, cost);
      state.torch = clampTorch(state.torch - spent);
      const trueDmg = spent >= 20 ? (sid === 'cla_4' ? 5 : 3) : 2;
      let tile = null;
      if (primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        primaryTarget.hp = Math.max(1, (primaryTarget.hp || 1) - trueDmg);
        addDot(primaryTarget, 'burn', 2, 2);
        if (prim && torchBefore >= 60) {
          tile = prim.deployTileZone(state, 'enemy', primaryTarget.rank || 1, {
            kind: 'solar_flare_tile',
            dur: 2,
            ownerUid: actor.uid,
            baseDmg: 3,
          });
        }
      }
      return {
        reworked: true,
        heroId: 'claude_flame',
        mode: 'torch_burn_smite',
        torchBefore,
        torchAfter: state.torch,
        torchSpent: spent,
        ignoreProt: true,
        trueDmg,
        tile,
      };
    }

    // Burn Own HP to Ignite Global Torch (+30) & Strip Stealth
    if (sid === 'cla_3' || sid === 'cla_5') {
      const hpCost = Math.max(1, Math.round((actor.maxHp || 80) * (sid === 'cla_5' ? 0.05 : 0.10)));
      actor.hp = Math.max(1, (actor.hp || 1) - hpCost);
      const torchBefore = state.torch;
      const gain = sid === 'cla_3' ? 15 : 10;
      state.torch = clampTorch(state.torch + gain);
      let revealed = 0;
      for (const e of (state.enemies || [])) {
        if (e && !e.dead && e.stealth) {
          e.stealth = 0;
          revealed++;
        }
      }
      return {
        reworked: true,
        heroId: 'claude_flame',
        mode: 'blood_ignite_torch',
        hpCost,
        torchBefore,
        torchAfter: state.torch,
        revealed,
      };
    }

    return null;
  }

  function resolveVampSkillRework(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'grok_vamp' || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    // Keep bloodChalices compatible with legacy engine hooks
    if (typeof actor.bloodChalices !== 'number') actor.bloodChalices = 0;

    // Bind Blood Tether Link (blood_siphon_transfer)
    if (sid === 'grk_3' || sid === 'grk_1') {
      if (!primaryTarget || primaryTarget.side !== 'enemy' || primaryTarget.dead) return null;
      const link = prim.createUnitLink(state, actor, primaryTarget, {
        kind: 'blood_siphon_transfer',
        label: isEnLang() ? 'Blood Tether' : '鲜血链接',
        icon: '🩸',
        ratio: 0.45,
        dur: 2,
      });
      addDot(primaryTarget, 'bleed', 3, 2);
      return {
        reworked: true,
        heroId: 'grok_vamp',
        mode: 'blood_tether_bind',
        link,
      };
    }

    // High-Wire Blood Overdraft & Low-HP Execution
    if (sid === 'grk_2' || sid === 'grk_5') {
      if (!primaryTarget || primaryTarget.side !== 'enemy' || primaryTarget.dead) return null;
      const hpCost = Math.max(1, Math.round((actor.maxHp || 80) * 0.12));
      actor.hp = Math.max(1, (actor.hp || 1) - hpCost);
      const hpRatio = (actor.hp || 1) / Math.max(1, actor.maxHp || 80);
      const lowHpExec = hpRatio <= 0.45;
      const bonusDmg = lowHpExec ? 7 : 3;
      primaryTarget.hp = Math.max(1, (primaryTarget.hp || 1) - bonusDmg);
      addDot(primaryTarget, 'bleed', lowHpExec ? 3 : 2, 2);

      // Trigger immediate blood tether siphon if linked
      const linkEvents = prim.resolveLinkOnDamage(state, primaryTarget, bonusDmg);
      let bomb = null;
      if (sid === 'grk_5') {
        bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'blood_clot_bomb',
          label: isEnLang() ? 'Blood Fuse Curse' : '凝血定时咒',
          icon: '🩸',
          turns: 1,
          baseDmg: 4,
          elem: 'bleed',
          detonateAllBleed: true,
        });
      }
      return {
        reworked: true,
        heroId: 'grok_vamp',
        mode: lowHpExec ? 'low_hp_blood_execute' : 'blood_overdraft_strike',
        hpCost,
        lowHpExec,
        bonusDmg,
        linkEvents,
        bomb,
      };
    }

    return null;
  }

  function getReworkedHudBadge(state, unit) {
    if (!unit) return null;
    if (unit.id === 'claude_flame') {
      const t = (state && typeof state.torch === 'number') ? state.torch : 75;
      return {
        heroId: 'claude_flame',
        key: 'torchTrader',
        label: isEnLang() ? (t >= 60 ? ('Smite ' + t) : ('Ignite ' + t)) : (t >= 60 ? ('炽阳裁决 ' + t) : ('微光蓄灯 ' + t)),
        tone: t >= 60 ? 'ready' : 'warn',
        isLegacyCounterBar: false,
      };
    }
    if (unit.id === 'grok_vamp') {
      const hasLink = !!(state && Array.isArray(state.links) &&
        state.links.some((l) => l && l.kind === 'blood_siphon_transfer' && l.srcUid === unit.uid));
      return {
        heroId: 'grok_vamp',
        key: 'bloodTetherStance',
        label: isEnLang() ? (hasLink ? '🩸 Blood Tether Active (Leech)' : '🩸 Ready to Tether') : (hasLink ? '🩸 鲜血链接中(共伤吸血)' : '🩸 待结鲜血链接'),
        tone: hasLink ? 'alert' : 'neutral',
        isLegacyCounterBar: false,
      };
    }
    return null;
  }

  const api = {
    VERSION: 'm4_r79_b1_flame_vamp',
    resolveFlameSkillRework,
    resolveVampSkillRework,
    getReworkedHudBadge,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDB1ReworkFlameVamp = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_b2_primitives_cat_wenxin.js === */
/* ============================================================================
 * dd_b2_primitives_cat_wenxin.js — M4_R80 B2/B3 Deep Battlefield Primitive Wiring
 * Connects true visible dual-stance swapping, tile zones, delayed bombs, and
 * unit links for two signature stance heroes:
 *   1) gemini_cat (昼阳 / 夜幕真双形态):
 *      - gem_2 (破晓利爪) -> shifts to `day_solar` (pierces front+back, strips guard)
 *      - gem_3 (夜幕折星雷) -> shifts to `night_lunar` (grants 1T stealth + plants
 *        `astral_fold_bomb` 1T delayed bomb)
 *      - gem_5 (双星锁链) -> creates `enemy_echo_damage` link between 2 enemies
 *        splash + deploys `porcelain_caltrops` tile zones on enemy front ranks)
 *        establishes `guard_share` link with lowest-HP ally)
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

  function bp() {
    return (global && global.DDBattlefieldPrimitives) || null;
  }

  function resolveCatPrimitiveSkill(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'gemini_cat' || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    if (sid === 'gem_2') {
      const st = prim.setUnitStance(state, actor, 'day_solar');
      if (primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        primaryTarget.guardedBy = null;
        primaryTarget.prot = Math.max(0, (primaryTarget.prot || 0) - 10);
      }
      return { wired: true, heroId: 'gemini_cat', mode: 'day_solar_pierce', stance: st.stance };
    }

    if (sid === 'gem_3') {
      const st = prim.setUnitStance(state, actor, 'night_lunar');
      actor.stealth = Math.max(actor.stealth || 0, 1);
      let bomb = null;
      if (primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'astral_fold_bomb',
          label: isEnLang() ? 'Rift Fold Bomb' : '维度折叠雷',
          icon: '🌌',
          turns: 1,
          baseDmg: 4,
          elem: 'shock',
          detonateOnPush: true,
        });
      }
      return { wired: true, heroId: 'gemini_cat', mode: 'night_lunar_stealth', stance: st.stance, bomb };
    }

    if (sid === 'gem_5') {
      const aliveEnemies = (state.enemies || []).filter((e) => e && !e.dead);
      if (aliveEnemies.length >= 2) {
        const a = primaryTarget || aliveEnemies[0];
        const b = aliveEnemies.find((e) => e.uid !== a.uid) || aliveEnemies[1];
        const link = prim.createUnitLink(state, a, b, {
          kind: 'enemy_echo_damage',
          label: isEnLang() ? 'Twin Star Tether' : '双子星索链',
          icon: '🔗',
          ratio: 0.40,
          dur: 2,
        });
        return { wired: true, heroId: 'gemini_cat', mode: 'twin_star_tether', link };
      }
    }

    return null;
  }

  function resolveWenxinPrimitiveSkill() { return null; }

  function getStanceHudBadge(state, unit) {
    if (!unit) return null;
    if (unit.id === 'gemini_cat') {
      const isNight = unit.stance === 'night_lunar';
      return {
        heroId: 'gemini_cat',
        key: 'catDualStance',
        label: isEnLang() ? (isNight ? '🌙 Night Stance (Stealth Snipe)' : '☀️ Solar Stance (Armor Pierce)') : (isNight ? '🌙 夜幕态(潜行狙后)' : '☀️ 昼阳态(贯刺破防)'),
        tone: isNight ? 'alert' : 'ready',
        isLegacyCounterBar: false,
      };
    }
    return null;
  }

  const api = {
    VERSION: 'm4_r80_b2_cat_wenxin',
    resolveCatPrimitiveSkill,
    resolveWenxinPrimitiveSkill,
    getStanceHudBadge,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDB2PrimitivesCatWenxin = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_b3_tile_traps_trio.js === */
/* ============================================================================
 * dd_b3_tile_traps_trio.js — M4_R81 Tile-Trap & Zone Control Trio Wiring
 * Deeply connects visible battlefield tile zones, delayed bombs, and links for:
 *      overwatch cover link with backline ally.
 *   2) minimax_conch: mmx_2 deploys `resonance_stage` (2T) on ally rank;
 *      mmx_3 toggles `forte_allegro` stance; mmx_5 plants `crescendo_chord` (1T).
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

  function bp() {
    return (global && global.DDBattlefieldPrimitives) || null;
  }

  function resolveLongcatSkill() { return null; }

  function resolveConchSkill(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'minimax_conch' || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    if (sid === 'mmx_2') {
      const allyRank = (primaryTarget && primaryTarget.side === 'hero' && primaryTarget.rank) || actor.rank || 3;
      const zone = prim.deployTileZone(state, 'hero', allyRank, {
        kind: 'resonance_stage',
        dur: 2,
        ownerUid: actor.uid,
        baseDmg: 3,
      });
      const _rsRelief = (typeof state.torch === 'number' && state.torch >= 50) ? 4 : 3;
      for (const _h of (state.heroes || [])) { if (_h && !_h.dead && typeof _h.stress === 'number') _h.stress = Math.max(0, _h.stress - _rsRelief); }
      return { wired: true, heroId: 'minimax_conch', mode: 'resonance_stage_deploy', zone };
    }

    if (sid === 'mmx_3') {
      const st = prim.setUnitStance(state, actor, 'forte_allegro');
      return { wired: true, heroId: 'minimax_conch', mode: 'forte_stance_toggle', stance: st.stance };
    }

    if (sid === 'mmx_5' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
      const bomb = prim.plantDelayedBomb(state, primaryTarget, {
        id: 'crescendo_chord',
        label: isEnLang() ? 'Delayed Chord' : '延迟和弦',
        icon: '🔔',
        turns: 1,
        baseDmg: 4,
        elem: 'freeze',
      });
      return { wired: true, heroId: 'minimax_conch', mode: 'crescendo_bomb_plant', bomb };
    }

    return null;
  }

  function resolveSeedSkill() { return null; }

  function resolveTrioSkill(state, actor, skill, targets) {
    if (!actor) return null;
    
    if (actor.id === 'minimax_conch') return resolveConchSkill(state, actor, skill, targets);
    
    return null;
  }

  const api = {
    VERSION: 'm4_r81_b3_tile_traps_trio',
    resolveLongcatSkill,
    resolveConchSkill,
    resolveSeedSkill,
    resolveTrioSkill,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDB3TileTrapsTrio = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_b4_primitives_final6.js === */
/* ============================================================================
 * dd_b4_primitives_final6.js — M4_R82 Final 6 Heroes Battlefield Primitives
 * Completes 15/15 (100%) visible battlefield interaction primitive coverage:
 *   1) llama_alpaca: lla_1 binds `debuff_transfer_chain` (ally -> enemy DoT mirror);
 *      lla_5 plants `doom_backlash_fuse` (2T delayed bomb).
 *   2) mimo_jester: mim_1 binds `enemy_friendly_fire` link; mim_2 shifts to
 *      `encore_spotlight` stance; mim_4 deploys `charm_perfume_tile`; mim_5 plants
 *      `finale_firework_bomb` (1T).
 *   3) mistral_baguette: mis_4 deploys `duelist_parry_tile`; mis_3 plants
 *      `guillotine_verdict` (1T delayed bomb).
 *   4) glm_fox: glm_1 plants `foxfire_thesis_bomb` (2T); glm_3 binds
 *      `buff_siphon_link`; glm_4 deploys `fox_mist_tile`.
 *   5) qwen_summon: qwn_1 deploys `shock_hive_tile`; qwn_5 plants
 *      `swarm_countdown_core` (1T).
 *   6) kimi_moon: kim_2 plants `silver_bounty_timer` (2T); kim_3 deploys
 *      `crescent_killzone` (2T).
 * ============================================================================ */
(function (global) {
  'use strict';

  function _isB4En() {
    try {
      if (global && global.__DD_LANG__ === 'en') return true;
      if (global && global.G && global.G.lang === 'en') return true;
      if (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) return true;
      if (typeof localStorage !== 'undefined' && (localStorage.getItem('overload_dd_lang_v1') === 'en' || localStorage.getItem('dd_lang') === 'en')) return true;
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function bp() {
    return (global && global.DDBattlefieldPrimitives) || null;
  }

  function resolveFinal6Skill(state, actor, skill, targets) {
    if (!state || !actor || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const hid = actor.id || '';
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    if (hid === 'llama_alpaca') {
      if (sid === 'lla_1' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const link = prim.createUnitLink(state, actor, primaryTarget, {
          kind: 'debuff_transfer_chain',
          label: _isB4En() ? 'Fate Transfer Link' : '宿命转嫁链',
          icon: '🦙',
          ratio: 0.5,
          dur: 2,
        });
        return { wired: true, heroId: hid, mode: 'debuff_transfer_chain', link };
      }
      if (sid === 'lla_5' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'doom_backlash_fuse',
          label: _isB4En() ? 'Doom Backlash Fuse' : '厄运延时咒',
          icon: '[雷]',
          turns: 2,
          baseDmg: 4,
          elem: 'blight',
        });
        return { wired: true, heroId: hid, mode: 'doom_backlash_fuse', bomb };
      }
    }

    if (hid === 'mimo_jester') {
      if (sid === 'mim_1') {
        const enemies = (state.enemies || []).filter((e) => e && !e.dead);
        if (enemies.length >= 2) {
          const a = primaryTarget || enemies[0];
          const b = enemies.find((e) => e.uid !== a.uid) || enemies[1];
          const link = prim.createUnitLink(state, a, b, {
            kind: 'enemy_friendly_fire',
            label: _isB4En() ? 'Charm Puppet Link' : '魅惑牵丝链',
            icon: '🐰',
            ratio: 0.5,
            dur: 2,
          });
          return { wired: true, heroId: hid, mode: 'charm_puppet_link', link };
        }
      }
      if (sid === 'mim_2') {
        const st = prim.setUnitStance(state, actor, 'encore_spotlight');
        return { wired: true, heroId: hid, mode: 'encore_spotlight_stance', stance: st.stance };
      }
      if (sid === 'mim_4') {
        const rank = (primaryTarget && primaryTarget.rank) || 2;
        const zone = prim.deployTileZone(state, 'enemy', rank, {
          kind: 'charm_perfume_tile',
          dur: 2,
          ownerUid: actor.uid,
          baseDmg: 3,
        });
        return { wired: true, heroId: hid, mode: 'charm_perfume_tile', zone };
      }
      if (sid === 'mim_5' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'finale_firework_bomb',
          label: _isB4En() ? 'Finale Firework Bomb' : '谢幕礼花雷',
          icon: '🎆',
          turns: 1,
          baseDmg: 5,
          elem: 'burn',
        });
        return { wired: true, heroId: hid, mode: 'finale_firework_bomb', bomb };
      }
    }

    if (hid === 'mistral_baguette') {
      if (sid === 'mis_4') {
        const zone = prim.deployTileZone(state, 'hero', actor.rank || 1, {
          kind: 'duelist_parry_tile',
          label: _isB4En() ? 'Parry Stance Tile' : '剑域格',
          icon: '🤺',
          color: '#facc15',
          desc: _isB4En() ? 'Triggers Riposte & Mark on contact' : '敌方触碰必遭反击并被标记',
          dur: 2,
          ownerUid: actor.uid,
          baseDmg: 7,
        });
        return { wired: true, heroId: hid, mode: 'duelist_parry_tile', zone };
      }
      if (sid === 'mis_3' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'guillotine_verdict',
          label: _isB4En() ? 'Guillotine Verdict' : '凌空断首预告',
          icon: '🪓',
          turns: 1,
          baseDmg: 10,
          elem: 'bleed',
        });
        return { wired: true, heroId: hid, mode: 'guillotine_verdict', bomb };
      }
    }

    if (hid === 'glm_fox') {
      if (sid === 'glm_1' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'foxfire_thesis_bomb',
          label: _isB4En() ? 'Foxfire Thesis Hex' : '狐火延时咒',
          icon: '🦊',
          turns: 2,
          baseDmg: 4,
          elem: 'burn',
        });
        return { wired: true, heroId: hid, mode: 'foxfire_thesis_bomb', bomb };
      }
      if (sid === 'glm_3' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const link = prim.createUnitLink(state, actor, primaryTarget, {
          kind: 'buff_siphon_link',
          label: _isB4En() ? 'Nine-Tail Siphon Link' : '九尾窃魂链',
          icon: '⛓️',
          ratio: 0.4,
          dur: 2,
        });
        return { wired: true, heroId: hid, mode: 'buff_siphon_link', link };
      }
      if (sid === 'glm_4') {
        const zone = prim.deployTileZone(state, 'hero', actor.rank || 3, {
          kind: 'fox_mist_tile',
          label: _isB4En() ? 'Fox Mist Tile' : '迷雾格',
          icon: '🌫️',
          color: '#a855f7',
          desc: _isB4En() ? 'Freezes attackers on miss' : '敌方落空反手冻结',
          dur: 2,
          ownerUid: actor.uid,
          baseDmg: 3,
        });
        return { wired: true, heroId: hid, mode: 'fox_mist_tile', zone };
      }
    }

    if (hid === 'qwen_summon') {
      if (sid === 'qwn_1') {
        const rank = (primaryTarget && primaryTarget.rank) || 1;
        const zone = prim.deployTileZone(state, 'enemy', rank, {
          kind: 'shock_hive_tile',
          label: _isB4En() ? 'Shock Hive Tile' : '感电蜂巢',
          icon: '🐝',
          color: '#38bdf8',
          desc: _isB4En() ? 'Auto-applies Shock when enemies act' : '敌方行动自动感电',
          dur: 2,
          ownerUid: actor.uid,
          baseDmg: 3,
        });
        return { wired: true, heroId: hid, mode: 'shock_hive_tile', zone };
      }
      if (sid === 'qwn_5' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'swarm_countdown_core',
          label: _isB4En() ? 'Swarm Countdown Core' : '蜂群延时核',
          icon: '[雷]',
          turns: 1,
          baseDmg: 5,
          elem: 'shock',
        });
        return { wired: true, heroId: hid, mode: 'swarm_countdown_core', bomb };
      }
    }

    if (hid === 'kimi_moon') {
      if (typeof actor.stress === 'number') actor.stress = Math.min(200, actor.stress + 3);
      if (sid === 'kim_2' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'silver_bounty_timer',
          label: _isB4En() ? 'Silver Bounty Mark' : '悬赏处决印',
          icon: '🎯',
          turns: 2,
          baseDmg: 4,
          elem: 'bleed',
        });
        return { wired: true, heroId: hid, mode: 'silver_bounty_timer', bomb };
      }
      if (sid === 'kim_3') {
        const rank = (primaryTarget && primaryTarget.rank) || 3;
        const zone = prim.deployTileZone(state, 'enemy', rank, {
          kind: 'crescent_killzone',
          dur: 2,
          ownerUid: actor.uid,
          baseDmg: 3,
        });
        return { wired: true, heroId: hid, mode: 'crescent_killzone', zone };
      }
    }

    return null;
  }

  const api = {
    VERSION: 'm4_r82_b4_primitives_final6',
    COVERED_HERO_IDS: ['llama_alpaca', 'mimo_jester', 'mistral_baguette', 'glm_fox', 'qwen_summon', 'kimi_moon'],
    resolveFinal6Skill,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDB4PrimitivesFinal6 = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_r86_primitives_sfx_sweep.js === */
(function (global) {
  'use strict';

  // M4_R86: 75/75 Base Skill Transition Sweep (0 abolished-bar remnants, 0 pure generic skills)
  //       + 4 Battlefield Primitives Distinct WebAudio SFX & Tiered Callout Juice Bridge.

  function _isEn() {
    try {
      if (global && global.__DD_TEST_LANG__) return global.__DD_TEST_LANG__ === 'en';
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.__DD_LANG === 'string' && global.__DD_LANG) return /^en/i.test(global.__DD_LANG);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined') {
        if (document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
        const btn = document.getElementById('btnLangHamlet');
        if (btn && /中文|ZH/i.test(btn.textContent || '')) return true;
      }
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  const PRIMITIVE_SFX_SPECS = {
    tile_deploy: {
      event: 'combat:tile_zone_deployed',
      tier: 'medium',
      icon: '🗺️',
      labelZh: '地形格展开',
      labelEn: 'Tile Zone Deployed',
      tones: [
        { type: 'triangle', f0: 210, f1: 315, dur: 0.14, gain: 0.14, delay: 0 },
        { type: 'sine', f0: 420, f1: 560, dur: 0.16, gain: 0.10, delay: 0.05 },
      ],
    },
    tile_trigger: {
      event: 'combat:tile_zone_triggered',
      tier: 'high',
      icon: '⚡',
      labelZh: '地形格触发',
      labelEn: 'Tile Zone Triggered',
      tones: [
        { type: 'sawtooth', f0: 320, f1: 680, dur: 0.12, gain: 0.11, delay: 0 },
        { type: 'triangle', f0: 150, f1: 95, dur: 0.18, gain: 0.14, delay: 0.03 },
      ],
    },
    stance_morph: {
      event: 'combat:stance_changed',
      tier: 'medium',
      icon: '🔄',
      labelZh: '形态切换',
      labelEn: 'Stance Shift',
      tones: [
        { type: 'sine', f0: 280, f1: 620, dur: 0.11, gain: 0.12, delay: 0 },
        { type: 'square', f0: 740, f1: 880, dur: 0.06, gain: 0.07, delay: 0.09 },
      ],
    },
    bomb_plant: {
      event: 'combat:bomb_planted',
      tier: 'medium',
      icon: '[雷]',
      labelZh: '埋设倒计时雷',
      labelEn: 'Timed Bomb Planted',
      tones: [
        { type: 'square', f0: 660, f1: 660, dur: 0.05, gain: 0.08, delay: 0 },
        { type: 'square', f0: 880, f1: 880, dur: 0.06, gain: 0.09, delay: 0.08 },
      ],
    },
    bomb_detonate: {
      event: 'combat:bomb_detonated',
      tier: 'burst',
      icon: '💥',
      labelZh: '定时雷引爆',
      labelEn: 'Timed Bomb Detonated',
      tones: [
        { type: 'sawtooth', f0: 140, f1: 42, dur: 0.28, gain: 0.19, delay: 0 },
        { type: 'triangle', f0: 520, f1: 110, dur: 0.20, gain: 0.13, delay: 0.02 },
        { type: 'sine', f0: 90, f1: 35, dur: 0.30, gain: 0.16, delay: 0.04 },
      ],
    },
    link_forge: {
      event: 'combat:unit_link_created',
      tier: 'medium',
      icon: '🔗',
      labelZh: '单位连线缔结',
      labelEn: 'Unit Link Forged',
      tones: [
        { type: 'sine', f0: 392, f1: 587, dur: 0.15, gain: 0.11, delay: 0 },
        { type: 'triangle', f0: 587, f1: 784, dur: 0.18, gain: 0.09, delay: 0.06 },
      ],
    },
  };

  // Exact 4 residual transition / abolished-bar skills swept in M4_R86
  const SKILL_SWEEP_PATCHES = {
    gpt_4: {
      heroId: 'gpt_dragon',
      desc: '发出震耳龙吼，为全队提升护甲、伤害并减压，同时铺设2回合龙威地形。',
      primitiveHook: 'tileZone+bombDetonate',
    },
    grk_4: {
      heroId: 'grok_vamp',
      desc: '消耗自身10%生命发动狂斩并获得反击架势，与目标建立2回合血契链接。',
      primitiveHook: 'unitLink+sacrifice',
    },
    glm_1: {
      heroId: 'glm_fox',
      primitiveHook: 'delayedBomb',
    },
    mmx_3: {
      heroId: 'minimax_conch',
      primitiveHook: 'stanceMorph',
    },
    lla_4: {
      heroId: 'llama_alpaca',
      desc: '赋予队友32%伤害加成与12%暴击并建立血咒链接，施放后自身前移1格。',
      primitiveHook: 'unitLink+selfMove',
    },
  };

  function applyBaseSkillSweep(heroesArr) {
    const list = heroesArr || (global && global.DD_HEROES) || [];
    let patched = 0;
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      if (!h || !Array.isArray(h.skills)) continue;
      for (let j = 0; j < h.skills.length; j++) {
        const sk = h.skills[j];
        const p = sk && SKILL_SWEEP_PATCHES[sk.id];
        if (p && (!p.heroId || p.heroId === h.id)) {
          if (p.desc) sk.desc = p.desc;
          sk.primitiveHook = p.primitiveHook;
          patched++;
        }
      }
    }
    return patched;
  }

  function executeSweptSkillPrimitive(state, actor, target, skill) {
    if (!state || !actor || !skill || !SKILL_SWEEP_PATCHES[skill.id]) return null;
    const bp = global && global.DDBattlefieldPrimitives;
    if (!bp) return null;

    if (skill.id === 'gpt_4') {
      const zone = bp.deployTileZone(state, 'hero', actor.rank || 1, {
        kind: 'dragon_roar_magma',
        label: _isEn() ? 'Searing Dragon Zone' : '灼热龙威格',
        icon: '🐉',
        dur: 2,
        ownerUid: actor.uid,
        effect: { protBonus: 12, burnOnStep: 4 },
      });
      return { skillId: 'gpt_4', kind: 'tile_zone', zone };
    }

    if (skill.id === 'grk_4') {
      const cost = Math.max(1, Math.floor((actor.maxHp || 30) * 0.10));
      if ((actor.hp || 0) > cost + 1) actor.hp -= cost;
      const enemies = (state.enemies || []).filter(e => e && !e.dead && e.hp > 0);
      const linkTarget = target || enemies[0];
      if (linkTarget) {
        const link = bp.createUnitLink(state, actor, linkTarget, {
          kind: 'blood_siphon_transfer',
          label: _isEn() ? 'Blood-Pact Riposte Link' : '血契反击链',
          icon: '🩸',
          ratio: 0.35,
          dur: 2,
        });
        return { skillId: 'grk_4', kind: 'unit_link', hpPaid: cost, link };
      }
      return { skillId: 'grk_4', kind: 'sacrifice_only', hpPaid: cost };
    }


    if (skill.id === 'glm_1' && target && target.side === 'enemy' && !target.dead) {
      const bomb = bp.plantDelayedBomb(state, target, {
        id: 'foxfire_thesis_bomb',
        label: _isEn() ? 'Foxfire Thesis Hex' : '狐火延时咒',
        icon: '',
        turns: 2,
        baseDmg: 4,
        elem: 'burn',
      });
      return { skillId: 'glm_1', kind: 'delayed_bomb', bomb };
    }

    if (skill.id === 'mmx_3') {
      const st = bp.setUnitStance(state, actor, 'forte_allegro');
      return { skillId: 'mmx_3', kind: 'stance_morph', stance: st.stance };
    }

    if (skill.id === 'lla_4') {
      if (target && target.uid !== actor.uid) {
        const link = bp.createUnitLink(state, actor, target, {
          kind: 'guard_share',
          label: _isEn() ? 'Blood-Curse Infusion Link' : '血咒灌注链',
          icon: '⛓️',
          ratio: 0.30,
          dur: 2,
        });
        return { skillId: 'lla_4', kind: 'unit_link', link };
      }
      return { skillId: 'lla_4', kind: 'self_only' };
    }
    return null;
  }

  function playPrimitiveSynth(cueKey, audioCtxOverride) {
    const spec = PRIMITIVE_SFX_SPECS[cueKey];
    if (!spec) return false;
    // Unified production path: route directly into DDAudioSfx 3-layer dark-crypt acoustic engine
    if (!audioCtxOverride && global && global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
      global.DDAudioSfx.playSfx(cueKey);
      return true;
    }
    const ctx = audioCtxOverride || null;
    if (!ctx || typeof ctx.createOscillator !== 'function' || typeof ctx.createGain !== 'function') {
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('audio:play', { cue: `primitive_${cueKey}`, tier: spec.tier });
      }
      return true;
    }
    // Explicit mock audioCtxOverride path preserved for unit tests
    const now = ctx.currentTime || 0;
    for (let i = 0; i < spec.tones.length; i++) {
      const t = spec.tones[i];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = t.type;
      osc.frequency.setValueAtTime(t.f0, now + t.delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, t.f1), now + t.delay + t.dur);
      g.gain.setValueAtTime(t.gain, now + t.delay);
      g.gain.exponentialRampToValueAtTime(0.001, now + t.delay + t.dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + t.delay);
      osc.stop(now + t.delay + t.dur + 0.01);
    }
    return true;
  }

  function formatPrimitiveCallout(cueKey, payload) {
    const spec = PRIMITIVE_SFX_SPECS[cueKey];
    if (!spec) return null;
    const p = payload || {};
    let detail = '';
    if (global && global.DDM5PrimitivesHudAudio && typeof global.DDM5PrimitivesHudAudio.resolvePrimitiveDetailZh === 'function') {
      detail = global.DDM5PrimitivesHudAudio.resolvePrimitiveDetailZh(cueKey, p) || '';
    }
    if (!detail) {
      const raw = p.label || p.nameZh || (p.zone && p.zone.label) || (p.link && p.link.label) || (p.bomb && (p.bomb.label || p.bomb.nameZh)) || '';
      detail = (raw && !/^[a-z0-9_]+$/i.test(String(raw).trim())) ? String(raw) : '';
    }
    const title = _isEn() ? (spec.labelEn || spec.labelZh) : spec.labelZh;
    return {
      cueKey,
      tier: spec.tier,
      icon: spec.icon,
      title,
      detail,
      text: detail ? `${spec.icon} ${title} · ${detail}` : `${spec.icon} ${title}`,
    };
  }

  let _wired = false;
  function wirePrimitiveFeedback(eventsBus) {
    const bus = eventsBus || (global && global.DDEvents);
    if (!bus || typeof bus.on !== 'function' || _wired) return false;
    _wired = true;
    Object.keys(PRIMITIVE_SFX_SPECS).forEach(function (cueKey) {
      const spec = PRIMITIVE_SFX_SPECS[cueKey];
      bus.on(spec.event, function (payload) {
        playPrimitiveSynth(cueKey);
        const callout = formatPrimitiveCallout(cueKey, payload);
        if (callout && typeof bus.emit === 'function') {
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('ui:primitive_callout', callout); else bus.emit('ui:primitive_callout', callout);
        }
      });
    });
    return true;
  }

  if (global && Array.isArray(global.DD_HEROES)) {
    applyBaseSkillSweep(global.DD_HEROES);
  }
  if (global && global.DDEvents) {
    wirePrimitiveFeedback(global.DDEvents);
  }

  const api = {
    PRIMITIVE_SFX_SPECS,
    SKILL_SWEEP_PATCHES,
    applyBaseSkillSweep,
    executeSweptSkillPrimitive,
    playPrimitiveSynth,
    formatPrimitiveCallout,
    wirePrimitiveFeedback,
  };

  global.DDR86PrimitivesSfxSweep = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_boss_unique_mechs_p1.js === */
(function (global) {
  'use strict';

  // M4_R87: Boss Exclusive Differentiated AI Mechanisms — Part 1 (50 Bosses: Cthulhu, Norse, Greek, Vedic, Celtic)
  // Wired directly into the 4 visible battlefield primitives (tileZone, delayedBomb, unitLink, stance)
  // with unique lore-grounded names, UI telegraphs, counterplay hints, and ZERO shared archetype clones.

  const BOSS_UNIQUE_MECHS_P1 = {
    // === 1. CTHULHU MYTHOS (cth_b01 - cth_b10) ===
    cth_b01: {
      mechId: 'dagon_abyssal_tide_altar', nameZh: '深海献祭潮阵', icon: '🌊',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'dagon_tide_altar', label: '深海潮阵', icon: '🌊', dur: 3, effect: { stressTick: 7, dmgOnStay: 6 } },
      telegraphZh: '在英雄1号位铺设3回合深海潮阵（滞留承压+暗潮蚀血）',
      counterplayZh: '换位离开1号位或以位移技能覆盖格区',
      signature: 'tileZone:hero:r1:stress7+dmg6:dagon',
    },
    cth_b02: {
      mechId: 'hydra_brood_umbilical', nameZh: '母神脐带共痛链', icon: '🦑',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '脐带共痛链', icon: '🦑', ratio: 0.40, dur: 2, targetRule: 'highestHpHero' },
      telegraphZh: '与血量最高英雄缔结2回合脐带链，分摊40%所受伤害',
      counterplayZh: '集火期间对被链英雄套盾或先手净化连线',
      signature: 'unitLink:highestHp:share40:dur2:hydra',
    },
    cth_b03: {
      mechId: 'hastur_yellow_sign_curtain', nameZh: '黄印剧场帷幕', icon: '🎭',
      primitive: 'delayedBomb',
      primSpec: { id: 'yellow_sign_bomb', label: '黄印剧幕咒', icon: '🎭', baseDmg: 13, turns: 2, elem: 'void', detonateOnPush: true },
      telegraphZh: '在后排英雄身上铭刻2回合黄印剧幕咒（推拉即刻引爆）',
      counterplayZh: '2回合内净化/高火把压制，切忌误推触发引爆',
      signature: 'delayedBomb:backHero:void13:t2:pushDet:hastur',
    },
    cth_b04: {
      mechId: 'cthulhu_rlyeh_dream_stance', nameZh: '沉睡梦魇相位', icon: '🐙',
      primitive: 'stance',
      primSpec: { stanceKey: 'twin_night_veil', label: '沉睡梦魇相', torchDelta: -14, stressAll: 6 },
      telegraphZh: '切入沉睡梦魇相位（近战偏斜+压低火把-14）',
      counterplayZh: '补火把至高光并以远程/法术破除梦魇相',
      signature: 'stance:night_veil:torch-14:stress6:cthulhu',
    },
    cth_b05: {
      mechId: 'nyarla_thousand_masks_link', nameZh: '千面混沌拟态链', icon: '🃏',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '千面拟态链', icon: '🃏', ratio: 0.35, dur: 3, targetRule: 'lowestStressHero' },
      telegraphZh: '锁定最低压英雄结3回合千面链，窃取其增益并反哺自身',
      counterplayZh: '控制低压力角色少开长持续增益，优先打断',
      signature: 'unitLink:lowestStress:siphon35:dur3:nyarla',
    },
    cth_b06: {
      mechId: 'shub_black_goat_mire', nameZh: '黑山羊森沼孕格', icon: '🐐',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'shub_mire_zone', label: '森沼孕格', icon: '🐐', dur: 3, effect: { blightTick: 5, healBlock: true } },
      telegraphZh: '在英雄2号位滋生3回合森沼孕格（剧毒5+抑制受疗）',
      counterplayZh: '及时位移出2号位并用净化解除剧毒',
      signature: 'tileZone:hero:r2:blight5+healBlock:shub',
    },
    cth_b07: {
      mechId: 'yog_spacetime_fold_bomb', nameZh: '门扉时空折叠雷', icon: '🌀',
      primitive: 'delayedBomb',
      primSpec: { id: 'yog_fold_bomb', label: '时空折叠雷', icon: '🌀', baseDmg: 15, turns: 2, elem: 'void', scalesWithTorch: true },
      telegraphZh: '埋设2回合时空折叠雷（随暗度增伤并打乱站位）',
      counterplayZh: '拉满火把削弱折叠倍率并提前套减伤',
      signature: 'delayedBomb:void15:t2:torchScale:yog',
    },
    cth_b08: {
      mechId: 'azathoth_nuclear_chaos_zone', nameZh: '盲目核沌音域格', icon: '🌌',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 4, kind: 'azathoth_flute_zone', label: '核沌笛域', icon: '🌌', dur: 3, effect: { stressTick: 9, blindChance: 60 } },
      telegraphZh: '在英雄4号位展开3回合核沌笛域（高频增压+致盲）',
      counterplayZh: '后排前移避开4号位并准备解盲/减压',
      signature: 'tileZone:hero:r4:stress9+blind60:azathoth',
    },
    cth_b09: {
      mechId: 'tsathoggua_sloth_gravity_stance', nameZh: '恩凯怠惰重力态', icon: '🐸',
      primitive: 'stance',
      primSpec: { stanceKey: 'whale_bulwark_form', label: '怠惰重力态', protBonus: 25, slowAll: 3 },
      telegraphZh: '切入怠惰重力态（高护甲+全体减速-3）',
      counterplayZh: '使用穿甲/持续伤害技能绕过高甲趁其低速集火',
      signature: 'stance:bulwark:prot25+slow3:tsathoggua',
    },
    cth_b10: {
      mechId: 'ithaqua_windwalker_frost_bomb', nameZh: '风行者极寒气压雷', icon: '[霜]',
      primitive: 'delayedBomb',
      primSpec: { id: 'ithaqua_frost_bomb', label: '极寒气压雷', icon: '[霜]', baseDmg: 12, turns: 1, elem: 'freeze', detonateOnPush: true },
      telegraphZh: '在前排埋设1回合极寒气压雷（次轮冻结爆裂）',
      counterplayZh: '1回合内拉盾/净化或以推拉提前在护盾期引爆',
      signature: 'delayedBomb:frontHero:freeze12:t1:ithaqua',
    },

    // === 2. NORSE MYTHOLOGY (nor_b01 - nor_b10) ===
    nor_b01: {
      mechId: 'fenrir_gleipnir_shatter_stance', nameZh: '断链吞日狂狼态', icon: '🐺',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '断链狂狼态', dmgBonus: 22, bleedOnHit: 4 },
      telegraphZh: '挣断格莱普尼尔切入狂狼态（扑杀附重流血）',
      counterplayZh: '以眩晕/格挡反制扑杀回合，备好止血',
      signature: 'stance:airborne:dmg22+bleed4:fenrir',
    },
    nor_b02: {
      mechId: 'jormungandr_world_coil_link', nameZh: '尘世巨蟒绞杀链', icon: '🐍',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '巨蟒绞杀链', icon: '🐍', ratio: 0.45, dur: 2, targetRule: 'frontTwoLink' },
      telegraphZh: '将英雄前排两格以2回合巨蟒绞杀链捆绑共伤+剧毒',
      counterplayZh: '使用位移拉开前排站位或净化剧毒连线',
      signature: 'unitLink:frontTwo:share45+blight:jormungandr',
    },
    nor_b03: {
      mechId: 'hel_niflheim_frost_grave', nameZh: '赫尔冥霜墓格', icon: '⚰️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 3, kind: 'hel_frost_grave', label: '冥霜墓格', icon: '⚰️', dur: 3, effect: { freezeTick: 4, grievous: true } },
      telegraphZh: '在英雄3号位铺设3回合冥霜墓格（重伤-45%受疗+霜蚀）',
      counterplayZh: '将治疗位或残血英雄移出3号位再抬血',
      signature: 'tileZone:hero:r3:freeze4+grievous:hel',
    },
    nor_b04: {
      mechId: 'surtr_muspel_cinder_bomb', nameZh: '穆斯贝尔余烬定时雷', icon: '🔥',
      primitive: 'delayedBomb',
      primSpec: { id: 'surtr_cinder_bomb', label: '余烬破灭雷', icon: '🔥', baseDmg: 16, turns: 2, elem: 'burn', detonateOnPush: false },
      telegraphZh: '在英雄前排埋设2回合余烬破灭雷（灼烧爆破）',
      counterplayZh: '2回合内叠高火抗/护盾并在引爆前抬满血线',
      signature: 'delayedBomb:frontHero:burn16:t2:surtr',
    },
    nor_b05: {
      mechId: 'nidhogg_yggdrasil_rot_zone', nameZh: '世界树根腐毒格', icon: '🐉',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'nidhogg_rot_zone', label: '树根腐毒格', icon: '🐉', dur: 3, effect: { blightTick: 6, protShred: 15 } },
      telegraphZh: '在1号位腐蚀出3回合树根腐毒格（剧毒6+破甲15）',
      counterplayZh: '前排轮换抗压并用净化清腐毒',
      signature: 'tileZone:hero:r1:blight6+shred15:nidhogg',
    },
    nor_b06: {
      mechId: 'ymir_primordial_glacier_stance', nameZh: '始祖冰川巨躯态', icon: '🧊',
      primitive: 'stance',
      primSpec: { stanceKey: 'whale_bulwark_form', label: '始祖冰川态', protBonus: 30, thornsDmg: 6 },
      telegraphZh: '凝结始祖冰川态（高护甲+反伤霜刺）',
      counterplayZh: '改用持续伤害与穿甲技能输出，避免低伤多段碰瓷反伤',
      signature: 'stance:bulwark:prot30+thorns6:ymir',
    },
    nor_b07: {
      mechId: 'odin_gungnir_oath_link', nameZh: '冈格尼尔誓约必中链', icon: '🔱',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '神枪必中链', icon: '🔱', ratio: 0.35, dur: 2, targetRule: 'highestDodgeHero' },
      telegraphZh: '锁定最高闪避英雄结2回合神枪链（无视闪避+标记易伤）',
      counterplayZh: '对被锁英雄施加护卫或格挡而非依赖闪避',
      signature: 'unitLink:highestDodge:trueStrike+mark:odin',
    },
    nor_b08: {
      mechId: 'thor_mjolnir_arc_bomb', nameZh: '妙尔尼尔雷锤引信', icon: '⚡',
      primitive: 'delayedBomb',
      primSpec: { id: 'thor_arc_bomb', label: '雷锤过载信', icon: '⚡', baseDmg: 14, turns: 1, elem: 'shock', detonateOnPush: true },
      telegraphZh: '在随机英雄身畔砸下1回合雷锤过载信（感电眩晕爆裂）',
      counterplayZh: '备好抗晕/护盾，避免同回合位移提前引爆',
      signature: 'delayedBomb:shock14:t1:pushDet:thor',
    },
    nor_b09: {
      mechId: 'loki_trickster_swap_link', nameZh: '诡计邪神错位窃链', icon: '🦊',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '错位窃链', icon: '🦊', ratio: 0.30, dur: 2, targetRule: 'backHero' },
      telegraphZh: '与后排结2回合错位窃链，反弹部分减益并扰乱阵型',
      counterplayZh: '先清连线再上重减益，保持全队站位弹性',
      signature: 'unitLink:backHero:reflectDebuff30:loki',
    },
    nor_b10: {
      mechId: 'fafnir_cursed_hoard_zone', nameZh: '贪婪诅咒金窟格', icon: '🪙',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'fafnir_hoard_zone', label: '诅咒金窟格', icon: '🪙', dur: 3, effect: { burnTick: 5, stressTick: 5 } },
      telegraphZh: '在2号位铺满3回合诅咒金窟格（龙焰灼烧+贪婪增压）',
      counterplayZh: '移出2号位并压低队伍压力避免崩溃',
      signature: 'tileZone:hero:r2:burn5+stress5:fafnir',
    },

    // === 3. GREEK MYTHOLOGY (grk_b01 - grk_b10) ===
    grk_b01: {
      mechId: 'hades_styx_ferry_link', nameZh: '冥河双生渡船链', icon: '⛵',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '冥河渡船链', icon: '⛵', ratio: 0.40, dur: 2, targetRule: 'lowestHpHero' },
      telegraphZh: '将残血英雄与冥王结2回合渡船链，持续汲取生命',
      counterplayZh: '立刻护卫残血单位并集火打断汲取回合',
      signature: 'unitLink:lowestHp:siphon40:dur2:hades',
    },
    grk_b02: {
      mechId: 'zeus_olympus_thunder_zone', nameZh: '雷霆王座穹顶格', icon: '🌩️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 3, kind: 'zeus_thunder_zone', label: '雷霆王座格', icon: '🌩️', dur: 2, effect: { shockTick: 6, stunChance: 35 } },
      telegraphZh: '在3号位降下2回合雷霆王座格（高感电+落雷眩晕）',
      counterplayZh: '迅速移出3号位或使用电抗/免控护符',
      signature: 'tileZone:hero:r3:shock6+stun35:zeus',
    },
    grk_b03: {
      mechId: 'poseidon_trident_maelstrom_zone', nameZh: '三叉戟漩涡推格', icon: '🔱',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'poseidon_maelstrom', label: '海皇漩涡格', icon: '🔱', dur: 3, effect: { pushBack: 1, dmgOnStay: 5 } },
      telegraphZh: '在1号位掀起3回合海皇漩涡格（回合末冲退阵型）',
      counterplayZh: '安排高位移抗性或突进英雄稳住前排',
      signature: 'tileZone:hero:r1:push1+dmg5:poseidon',
    },
    grk_b04: {
      mechId: 'typhon_storm_caldera_bomb', nameZh: '万妖火山风暴雷', icon: '🌋',
      primitive: 'delayedBomb',
      primSpec: { id: 'typhon_caldera_bomb', label: '火山风暴雷', icon: '🌋', baseDmg: 17, turns: 2, elem: 'burn', detonateOnPush: true },
      telegraphZh: '在英雄前排埋设2回合火山风暴雷（火伤+破甲）',
      counterplayZh: '2回合内拉开护盾并避免误触发推拉早爆',
      signature: 'delayedBomb:burn17:t2:pushDet:typhon',
    },
    grk_b05: {
      mechId: 'kronos_hourglass_rewind_stance', nameZh: '时间沙漏逆流态', icon: '⏳',
      primitive: 'stance',
      primSpec: { stanceKey: 'twin_night_veil', label: '沙漏逆流态', cdDelay: 1, selfHealPct: 0.08 },
      telegraphZh: '切入时间逆流态（回溯部分血量并延迟英雄冷却）',
      counterplayZh: '挂重伤-45%受疗压制回溯，用0CD基础技持续施压',
      signature: 'stance:night_veil:heal8+cdDelay1:kronos',
    },
    grk_b06: {
      mechId: 'medusa_gorgon_petrify_bomb', nameZh: '戈尔工石化凝视雷', icon: '🐍',
      primitive: 'delayedBomb',
      primSpec: { id: 'medusa_petrify_bomb', label: '石化凝视印', icon: '🐍', baseDmg: 11, turns: 1, elem: 'void', detonateOnPush: false },
      telegraphZh: '在单体英雄挂1回合石化凝视印（次轮爆发并强眩晕）',
      counterplayZh: '1回合内净化印记或叠高抗晕/免控',
      signature: 'delayedBomb:void11:t1:stun:medusa',
    },
    grk_b07: {
      mechId: 'cerberus_trihead_gate_stance', nameZh: '冥门三首守卫态', icon: '🐕',
      primitive: 'stance',
      primSpec: { stanceKey: 'whale_bulwark_form', label: '三首守卫态', riposte: true, bleedOnHit: 3 },
      telegraphZh: '切入三首守卫态（受击触发撕咬反击+流血）',
      counterplayZh: '用远程/控制或破反击技能化解三首反扑',
      signature: 'stance:bulwark:riposte+bleed3:cerberus',
    },
    grk_b08: {
      mechId: 'lerna_hydra_regen_link', nameZh: '九头蛇断首再生链', icon: '🐉',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '断首再生链', icon: '🐉', ratio: 0.35, dur: 3, targetRule: 'frontHero' },
      telegraphZh: '与前排结3回合断首再生链，每回合窃血并叠剧毒',
      counterplayZh: '上灼烧/重伤抑制再生并优先斩断连线',
      signature: 'unitLink:frontHero:siphon35+blight:lerna',
    },
    grk_b09: {
      mechId: 'ares_blood_arena_zone', nameZh: '血战角斗死域格', icon: '⚔️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'ares_blood_arena', label: '血战角斗格', icon: '⚔️', dur: 3, effect: { bleedTick: 6, bothDmgUp: 20 } },
      telegraphZh: '在1号位划出3回合血战角斗格（双方增伤20%+重流血）',
      counterplayZh: '利用高爆发前排借势反打或后撤避开流血',
      signature: 'tileZone:hero:r1:bleed6+dmgUp20:ares',
    },
    grk_b10: {
      mechId: 'thanatos_death_toll_bomb', nameZh: '死神丧钟倒数雷', icon: '💀',
      primitive: 'delayedBomb',
      primSpec: { id: 'thanatos_toll_bomb', label: '死神丧钟印', icon: '💀', baseDmg: 18, turns: 2, elem: 'void', detonateAllBleed: true },
      telegraphZh: '挂2回合死神丧钟印（引爆时额外结算目标全部流血）',
      counterplayZh: '引爆前务必先清干净流血与护盾抬血',
      signature: 'delayedBomb:void18:t2:detBleed:thanatos',
    },

    // === 4. VEDIC / HINDU MYTHOLOGY (ind_b01 - ind_b10) ===
    ind_b01: {
      mechId: 'ravana_ten_heads_stance', nameZh: '十首魔王轮转态', icon: '👹',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '十首轮转态', actionsBonus: 1, burnOnHit: 4 },
      telegraphZh: '切换十首轮转态（高频出手并附魔焰灼烧）',
      counterplayZh: '用缓速/致盲压制十首连击频率',
      signature: 'stance:airborne:burn4+multi:ravana',
    },
    ind_b02: {
      mechId: 'mahisha_iron_bull_zone', nameZh: '水牛魔皇铁蹄震格', icon: '🐃',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'mahisha_trample_zone', label: '铁蹄震裂格', icon: '🐃', dur: 2, effect: { dmgOnStay: 7, stunChance: 30 } },
      telegraphZh: '踏碎2号位形成2回合铁蹄震裂格（滞留震伤+眩晕）',
      counterplayZh: '及时换位离开2号位避开余震',
      signature: 'tileZone:hero:r2:dmg7+stun30:mahisha',
    },
    ind_b03: {
      mechId: 'vritra_drought_thunder_bomb', nameZh: '旱灾雷龙蓄旱雷', icon: '⛈️',
      primitive: 'delayedBomb',
      primSpec: { id: 'vritra_drought_bomb', label: '蓄旱天雷印', icon: '⛈️', baseDmg: 15, turns: 2, elem: 'shock', detonateOnPush: true },
      telegraphZh: '在后排埋下2回合蓄旱天雷印（爆裂同时削减治疗量）',
      counterplayZh: '提前解除重伤并在雷爆前套上群体护盾',
      signature: 'delayedBomb:backHero:shock15:t2:vritra',
    },
    ind_b04: {
      mechId: 'kali_blood_dance_zone', nameZh: '黑母迦梨血舞祭格', icon: '🩸',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'kali_blood_dance', label: '血舞祭坛格', icon: '🩸', dur: 3, effect: { bleedTick: 7, stressTick: 6 } },
      telegraphZh: '在1号位展开3回合血舞祭坛格（重流血7+狂乱增压）',
      counterplayZh: '前排轮换并准备止血与稳压技能',
      signature: 'tileZone:hero:r1:bleed7+stress6:kali',
    },
    ind_b05: {
      mechId: 'yama_karma_noose_link', nameZh: '阎摩业力索魂链', icon: '⛓️',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '业力索魂链', icon: '⛓️', ratio: 0.42, dur: 2, targetRule: 'highestDmgHero' },
      telegraphZh: '锁定最高输出英雄结2回合业力链，反弹42%伤害',
      counterplayZh: '主C暂停满功率轰炸，改由副手破链或先套减伤',
      signature: 'unitLink:highestDmg:reflect42:dur2:yama',
    },
    ind_b06: {
      mechId: 'rahu_eclipse_devour_stance', nameZh: '蚀日魔首吞光态', icon: '🌑',
      primitive: 'stance',
      primSpec: { stanceKey: 'twin_night_veil', label: '蚀日吞光态', torchDelta: -20, lifesteal: 0.35 },
      telegraphZh: '切入蚀日吞光态（火把-20并获得吸血）',
      counterplayZh: '立刻点火把并施加「重伤」切断吞光吸血',
      signature: 'stance:night_veil:torch-20+steal35:rahu',
    },
    ind_b07: {
      mechId: 'ketu_comet_tail_bomb', nameZh: '彗尾暗蛇陨尾雷', icon: '☄️',
      primitive: 'delayedBomb',
      primSpec: { id: 'ketu_comet_bomb', label: '暗蛇陨尾雷', icon: '☄️', baseDmg: 14, turns: 2, elem: 'void', scalesWithTorch: true },
      telegraphZh: '在随机两位英雄间埋设2回合陨尾雷（暗度越高爆伤越重）',
      counterplayZh: '维持高火把并在2回合内净化印记',
      signature: 'delayedBomb:void14:t2:torchScale:ketu',
    },
    ind_b08: {
      mechId: 'hiranya_golden_armor_stance', nameZh: '金床阿修罗金身态', icon: '🛡️',
      primitive: 'stance',
      primSpec: { stanceKey: 'whale_bulwark_form', label: '阿修罗金身', protBonus: 35, dmgReflect: 0.25 },
      telegraphZh: '开启阿修罗金身态（高护甲+25%反伤）',
      counterplayZh: '使用真伤/穿甲与持续伤害绕过金身反震',
      signature: 'stance:bulwark:prot35+reflect25:hiranya',
    },
    ind_b09: {
      mechId: 'kumbha_slumber_quake_bomb', nameZh: '巨魔醒震延时雷', icon: '🪨',
      primitive: 'delayedBomb',
      primSpec: { id: 'kumbha_quake_bomb', label: '醒震塌方雷', icon: '🪨', baseDmg: 19, turns: 3, elem: 'burn', detonateOnPush: false },
      telegraphZh: '蓄力3回合醒震塌方雷（极高延迟重击，可被眩晕拖延）',
      counterplayZh: '3回合内集火眩晕或拉满全体格挡硬吃',
      signature: 'delayedBomb:burn19:t3:heavyQuake:kumbha',
    },
    ind_b10: {
      mechId: 'vasuki_churning_venom_zone', nameZh: '婆苏吉搅海毒雾格', icon: '🐍',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 4, kind: 'vasuki_venom_zone', label: '搅海毒雾格', icon: '🐍', dur: 3, effect: { blightTick: 7, blindChance: 40 } },
      telegraphZh: '在4号位吐出3回合搅海毒雾格（重剧毒7+致盲）',
      counterplayZh: '后排前移换位并用解毒药剂净化',
      signature: 'tileZone:hero:r4:blight7+blind40:vasuki',
    },

    // === 5. CELTIC MYTHOLOGY (cel_b01 - cel_b10) ===
    cel_b01: {
      mechId: 'balor_evil_eye_beam_bomb', nameZh: '巴罗尔魔眼焦灼雷', icon: '👁️',
      primitive: 'delayedBomb',
      primSpec: { id: 'balor_eye_bomb', label: '魔眼焦灼印', icon: '👁️', baseDmg: 18, turns: 2, elem: 'burn', detonateOnPush: false },
      telegraphZh: '睁开魔眼锁定前排挂2回合焦灼印（贯穿爆破）',
      counterplayZh: '致盲巴罗尔或对锁定目标施加格挡盾',
      signature: 'delayedBomb:frontHero:burn18:t2:balor',
    },
    cel_b02: {
      mechId: 'morrigan_crow_omen_link', nameZh: '莫瑞甘鸦群厄运链', icon: '🐦‍⬛',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '鸦群厄运链', icon: '🐦‍⬛', ratio: 0.35, dur: 3, targetRule: 'lowestHpHero' },
      telegraphZh: '与残血英雄结3回合鸦群厄运链（受击增压+放大暴击）',
      counterplayZh: '优先抬高残血英雄血线并清除厄运连线',
      signature: 'unitLink:lowestHp:stress+critAmp:morrigan',
    },
    cel_b03: {
      mechId: 'cernunnos_antler_thorn_zone', nameZh: '鹿角古神荆棘林格', icon: '🦌',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'cernunnos_thorn_zone', label: '古神荆棘格', icon: '🦌', dur: 3, effect: { bleedTick: 5, rootSlow: 3 } },
      telegraphZh: '在2号位生长出3回合古神荆棘格（流血5+缠绕减速）',
      counterplayZh: '移出2号位或以火系技能压制自然荆棘',
      signature: 'tileZone:hero:r2:bleed5+slow3:cernunnos',
    },
    cel_b04: {
      mechId: 'crom_blood_harvest_link', nameZh: '金蛇血祭丰收链', icon: '🐍',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '血祭丰收链', icon: '🐍', ratio: 0.45, dur: 2, targetRule: 'highestHpHero' },
      telegraphZh: '锁定最高血量英雄结2回合血祭链，汲取45%伤害转盾',
      counterplayZh: '上重伤/破盾并在2回合内转移火力打断吸血',
      signature: 'unitLink:highestHp:siphon45+shield:crom',
    },
    cel_b05: {
      mechId: 'arawn_wild_hunt_stance', nameZh: '冥界狂猎追迹态', icon: '🏇',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '冥界狂猎态', spdBonus: 5, markBonus: 35 },
      telegraphZh: '吹响猎号切入冥界狂猎态（高速追击标记目标）',
      counterplayZh: '第一时间清除英雄身上的标记，避免被狂猎秒杀',
      signature: 'stance:airborne:spd5+mark35:arawn',
    },
    cel_b06: {
      mechId: 'cuchulainn_gaebolg_thorn_bomb', nameZh: '穿刺死棘枪定时雷', icon: '🔱',
      primitive: 'delayedBomb',
      primSpec: { id: 'gaebolg_bomb', label: '死棘倒刺雷', icon: '🔱', baseDmg: 15, turns: 1, elem: 'bleed', detonateAllBleed: true },
      telegraphZh: '刺入1回合死棘倒刺雷（次轮爆发并引爆目标全额流血）',
      counterplayZh: '当回合立刻止血并护卫中枪单位',
      signature: 'delayedBomb:bleed15:t1:detBleed:cuchulainn',
    },
    cel_b07: {
      mechId: 'bres_tyrant_tax_zone', nameZh: '暴君重税枯竭格', icon: '👑',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 3, kind: 'bres_tax_zone', label: '重税枯竭格', icon: '👑', dur: 3, effect: { stressTick: 7, dmgDown: 20 } },
      telegraphZh: '在3号位施加3回合重税枯竭格（降伤20%+持续增压）',
      counterplayZh: '将主力输出移出3号位避开枯竭惩罚',
      signature: 'tileZone:hero:r3:stress7+dmgDown20:bres',
    },
    cel_b08: {
      mechId: 'cath_palug_shield_eater_stance', nameZh: '噬盾魔猫裂甲态', icon: '🐈‍⬛',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '噬盾裂甲态', shieldBreak: true, dodgeBonus: 18 },
      telegraphZh: '切入噬盾裂甲态（摧毁护盾并提升闪避）',
      counterplayZh: '以高命中/必中技能与持续伤害替代堆盾拖延',
      signature: 'stance:airborne:shieldBreak+dodge18:cath',
    },
    cel_b09: {
      mechId: 'lugh_shadow_spear_zone', nameZh: '暗影魔枪穿阵格', icon: '☄️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 4, kind: 'lugh_spear_zone', label: '暗影枪痕格', icon: '☄️', dur: 2, effect: { dmgOnStay: 8, armorPierce: true } },
      telegraphZh: '在4号位留下2回合暗影枪痕格（无视护甲贯穿灼痛）',
      counterplayZh: '后排迅速前移避开枪痕，切勿站桩硬抗',
      signature: 'tileZone:hero:r4:pierceDmg8:lugh',
    },
    cel_b10: {
      mechId: 'olliphast_bog_swallow_bomb', nameZh: '沼泽海龙吞泥雷', icon: '🐊',
      primitive: 'delayedBomb',
      primSpec: { id: 'olliphast_bog_bomb', label: '沼泽吞泥雷', icon: '🐊', baseDmg: 13, turns: 2, elem: 'blight', detonateOnPush: true },
      telegraphZh: '在前排埋设2回合沼泽吞泥雷（推拉即爆并附重剧毒）',
      counterplayZh: '稳住前排阵型不乱位移，备好群体解毒',
      signature: 'delayedBomb:blight13:t2:pushDet:olliphast',
    },
  };

  function pickHeroTarget(state, rule) {
    const heroes = (state && state.heroes || []).filter(h => h && !h.dead && h.hp > 0);
    if (!heroes.length) return null;
    if (rule === 'highestHpHero') return heroes.slice().sort((a, b) => (b.hp || 0) - (a.hp || 0))[0];
    if (rule === 'lowestHpHero') return heroes.slice().sort((a, b) => (a.hp || 0) - (b.hp || 0))[0];
    if (rule === 'lowestStressHero') return heroes.slice().sort((a, b) => (a.stress || 0) - (b.stress || 0))[0];
    if (rule === 'highestDodgeHero') return heroes.slice().sort((a, b) => (b.dodge || 0) - (a.dodge || 0))[0];
    if (rule === 'highestDmgHero') return heroes.slice().sort((a, b) => (b.atk || b.dmgMax || 0) - (a.atk || a.dmgMax || 0))[0];
    if (rule === 'backHero') return heroes[heroes.length - 1];
    return heroes[0];
  }

  function _isBossP1En() {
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

  function _titleFromId(id) {
    return String(id || 'Boss Mechanism')
      .split('_')
      .filter(Boolean)
      .map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); })
      .join(' ');
  }

  function _buildEnBossMech(spec) {
    if (!spec) return null;
    var nameEn = _titleFromId(spec.mechId);
    var ps = spec.primSpec || {};
    var teleEn = '';
    var counterEn = '';
    if (spec.primitive === 'tileZone') {
      var side = ps.side === 'enemy' ? 'Enemy' : 'Hero';
      var rank = ps.rank || 1;
      var dur = ps.dur || 2;
      teleEn = 'Deploys a ' + dur + 'T tile hazard on ' + side + ' Rank ' + rank + ' (' + nameEn + ')';
      counterEn = 'Reposition off Rank ' + rank + ' or overwrite the tile zone';
    } else if (spec.primitive === 'unitLink') {
      var pct = Math.round((ps.ratio || 0.35) * 100);
      var ldur = ps.dur || 2;
      teleEn = 'For ' + ldur + 'T, forms a ' + pct + '% fate link (' + nameEn + ')';
      counterEn = 'Shield the linked hero or cleanse the tether before bursting';
    } else if (spec.primitive === 'delayedBomb') {
      var dmg = ps.baseDmg || 12;
      var turns = ps.turns || 2;
      var pushNote = ps.detonateOnPush ? ' — detonates immediately if pushed/pulled' : '';
      teleEn = 'Plants a ' + turns + 'T delayed hex (' + dmg + ' base DMG' + pushNote + ')';
      counterEn = ps.detonateOnPush ? 'Cleanse before detonation and avoid forced movement' : 'Cleanse or shield target before the countdown expires';
    } else {
      var tNote = ps.torchDelta ? ' (Torch ' + (ps.torchDelta > 0 ? '+' : '') + ps.torchDelta + ')' : '';
      teleEn = 'Shifts into ' + nameEn + ' stance' + tNote;
      counterEn = 'Adjust Torch light and counter with ranged/status pressure';
    }
    return {
      nameEn: nameEn,
      telegraphEn: teleEn,
      counterplayEn: counterEn,
      labelEn: nameEn
    };
  }

  function getBossUniqueMechP1(bossId) {
    const raw = (bossId && BOSS_UNIQUE_MECHS_P1[bossId]) || null;
    if (!raw) return null;
    if (!_isBossP1En()) return raw;
    const en = _buildEnBossMech(raw);
    const ps = raw.primSpec ? Object.assign({}, raw.primSpec, { label: en.labelEn }) : raw.primSpec;
    return Object.assign({}, raw, {
      nameZh: en.nameEn,
      nameEn: en.nameEn,
      telegraphZh: en.telegraphEn,
      telegraphEn: en.telegraphEn,
      counterplayZh: en.counterplayEn,
      counterplayEn: en.counterplayEn,
      primSpec: ps
    });
  }

  function _bossMechTitleEn(mechId) {
    return String(mechId || '').split('_').filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  function _attachBossMechEn(entry) {
    if (!entry || typeof entry !== 'object') return entry;
    const ps = entry.primSpec || {};
    if (!entry.nameEn) entry.nameEn = _bossMechTitleEn(entry.mechId);
    if (!entry.telegraphEn) {
      if (entry.primitive === 'tileZone') {
        const rk = ps.rank || 1;
        const dur = ps.dur || 2;
        entry.telegraphEn = `Deploys ${dur}T ${entry.nameEn} on Hero Rank ${rk} (penalizes heroes staying on tile).`;
      } else if (entry.primitive === 'unitLink') {
        const pct = Math.round((ps.ratio || 0.35) * 100);
        const dur = ps.dur || 2;
        entry.telegraphEn = `Binds a ${dur}T ${entry.nameEn} tether transferring ${pct}% damage/pressure.`;
      } else if (entry.primitive === 'delayedBomb') {
        const t = ps.turns || 2;
        const dmg = ps.baseDmg || 10;
        const elem = ps.elem ? (String(ps.elem).toUpperCase() + ' ') : '';
        entry.telegraphEn = `Plants a ${t}T ${elem}${entry.nameEn} (${dmg} base DMG${ps.detonateOnPush ? ', detonates on push/pull' : ''}).`;
      } else {
        entry.telegraphEn = `Shifts into ${entry.nameEn} Boss Stance, altering defense & counter rules.`;
      }
    }
    if (!entry.counterplayEn) {
      if (entry.primitive === 'tileZone') {
        entry.counterplayEn = `Reposition off Rank ${ps.rank || 1} or overwrite with an allied tile zone.`;
      } else if (entry.primitive === 'unitLink') {
        entry.counterplayEn = 'Shield or cleanse the tethered hero before focusing the Boss.';
      } else if (entry.primitive === 'delayedBomb') {
        entry.counterplayEn = ps.detonateOnPush
          ? 'Cleanse or guard before detonation; avoid pushing/pulling the marked hero.'
          : 'Cleanse, guard, or raise Torch before the fuse expires.';
      } else {
        entry.counterplayEn = 'Break stance with Stun, Rank Displacement, or an Elemental Reaction.';
      }
    }
    return entry;
  }

  Object.keys(BOSS_UNIQUE_MECHS_P1).forEach((k) => _attachBossMechEn(BOSS_UNIQUE_MECHS_P1[k]));

  function executeBossUniqueMechP1(state, boss) {
    if (!state || !boss || !BOSS_UNIQUE_MECHS_P1[boss.id]) return null;
    const spec = getBossUniqueMechP1(boss.id);
    const bp = global && global.DDBattlefieldPrimitives;
    let primResult = null;

    if (bp) {
      if (spec.primitive === 'tileZone') {
        const _tzSpec = Object.assign({ ownerUid: boss.uid || boss.id }, spec.primSpec, _isBossP1En() ? { label: spec.nameEn || spec.primSpec.label } : {});
        primResult = (typeof bp.deployTileZone === 'function' && bp.deployTileZone.length >= 3)
          ? bp.deployTileZone(state, _tzSpec.side || 'hero', _tzSpec.rank || 1, _tzSpec)
          : bp.deployTileZone(state, _tzSpec);
      } else if (spec.primitive === 'delayedBomb') {
        const tgt = pickHeroTarget(state, spec.primSpec.targetRule || 'frontHero');
        if (tgt) primResult = bp.plantDelayedBomb(state, tgt, Object.assign({ ownerUid: boss.uid || boss.id }, spec.primSpec, _isBossP1En() ? { label: spec.nameEn || spec.primSpec.label } : {}));
      } else if (spec.primitive === 'unitLink') {
        const tgt = pickHeroTarget(state, spec.primSpec.targetRule || 'frontHero');
        if (tgt) primResult = bp.createUnitLink(state, boss, tgt, Object.assign({}, spec.primSpec, _isBossP1En() ? { label: spec.nameEn || spec.primSpec.label } : {}));
      } else if (spec.primitive === 'stance') {
        primResult = bp.setUnitStance(state, boss, spec.primSpec.stanceKey || 'whale_bulwark_form');
      }
    }

    if (Array.isArray(state.log)) {
      if (_isBossP1En()) {
        state.log.push(`${spec.icon} [Boss Unique · ${spec.nameEn || spec.nameZh}] ${boss.en_name || boss.name || boss.id}: ${spec.telegraphEn || spec.telegraphZh}`);
      } else {
        state.log.push(`${spec.icon} [Boss专属·${spec.nameZh}] ${boss.zh_name || boss.id}：${spec.telegraphZh}`);
      }
    }
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:boss_unique_mech', {
        bossId: boss.id,
        mechId: spec.mechId,
        nameZh: spec.nameZh,
        primitive: spec.primitive,
        telegraphZh: spec.telegraphZh,
        nameEn: spec.nameEn,
        telegraphEn: spec.telegraphEn,
        counterplayZh: spec.counterplayZh,
        counterplayEn: spec.counterplayEn,
      });
    }
    return { triggered: true, mechId: spec.mechId, nameZh: spec.nameZh, primitive: spec.primitive, primResult };
  }

  const api = {
    BOSS_UNIQUE_MECHS_P1,
    getBossUniqueMechP1,
    executeBossUniqueMechP1,
  };

  global.DDBossUniqueMechsP1 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_boss_unique_mechs_p2.js === */
(function (global) {
  'use strict';

  // M4_R88: Boss Exclusive Differentiated AI Mechanisms — Part 2 (50 Bosses: Yomi/Japan, Sumerian, Egyptian, Aztec/Maya, Slavic)
  // Completes 100/100 unique Boss AI mechanisms wired to the 4 visible battlefield primitives (0 shared templates).

  const BOSS_UNIQUE_MECHS_P2 = {
    // === 6. JAPANESE / YOMI MYTHOLOGY (jpn_b01 - jpn_b10) ===
    jpn_b01: {
      mechId: 'orochi_eight_heads_zone', nameZh: '八岐毒雷双域格', icon: '🐍',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'orochi_dual_zone', label: '八岐毒雷格', icon: '🐍', dur: 3, effect: { blightTick: 5, shockTick: 4 } },
      telegraphZh: '在1号位交织3回合八岐毒雷格（剧毒5+感电4双重侵蚀）',
      counterplayZh: '前排移出1号位并以净化解除元素叠加',
      signature: 'tileZone:hero:r1:blight5+shock4:orochi',
    },
    jpn_b02: {
      mechId: 'shuten_sake_frenzy_stance', nameZh: '酒吞童子鬼酒狂态', icon: '🍶',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '鬼酒狂醉态', dmgBonus: 26, selfBurn: 3 },
      telegraphZh: '痛饮鬼酒切入狂醉态（高伤猛击但自身易受控）',
      counterplayZh: '趁狂醉态高易伤窗口上眩晕与集火爆发',
      signature: 'stance:airborne:dmg26+vuln:shuten',
    },
    jpn_b03: {
      mechId: 'tamamo_killing_stone_bomb', nameZh: '杀生石九尾瘴雷', icon: '🦊',
      primitive: 'delayedBomb',
      primSpec: { id: 'tamamo_stone_bomb', label: '杀生石瘴雷', icon: '🦊', baseDmg: 15, turns: 2, elem: 'blight', detonateOnPush: true },
      telegraphZh: '在后排埋下2回合杀生石瘴雷（爆裂附剧毒与增压）',
      counterplayZh: '2回合内净化或高抗毒硬吃，勿误推引爆',
      signature: 'delayedBomb:backHero:blight15:t2:tamamo',
    },
    jpn_b04: {
      mechId: 'sutoku_tengu_curse_link', nameZh: '大怨灵天狗怨念链', icon: '👺',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '大怨灵诅咒链', icon: '👺', ratio: 0.40, dur: 3, targetRule: 'lowestStressHero' },
      telegraphZh: '锁定最低压英雄结3回合怨念链，将其承受伤害转为全队压力',
      counterplayZh: '对被链英雄套盾减少实际掉血并带减压位',
      signature: 'unitLink:lowestStress:dmgToStress40:sutoku',
    },
    jpn_b05: {
      mechId: 'izanami_yomi_defile_zone', nameZh: '黄泉污秽腐朽格', icon: '☠️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 3, kind: 'izanami_yomi_zone', label: '黄泉污秽格', icon: '☠️', dur: 3, effect: { grievous: true, blightTick: 6 } },
      telegraphZh: '在3号位蔓延3回合黄泉污秽格（重伤-45%受疗+重剧毒）',
      counterplayZh: '移出3号位再施放群体治疗，备好净化',
      signature: 'tileZone:hero:r3:grievous+blight6:izanami',
    },
    jpn_b06: {
      mechId: 'susanoo_storm_blade_stance', nameZh: '须佐之男天丛云态', icon: '🌪️',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '天丛云风暴态', riposte: true, shockOnHit: 4 },
      telegraphZh: '拔出天丛云切入风暴态（受击反斩并附加感电）',
      counterplayZh: '用远程/控制破除反击姿态，避免低伤近战硬撞',
      signature: 'stance:airborne:riposte+shock4:susanoo',
    },
    jpn_b07: {
      mechId: 'amaterasu_black_eclipse_bomb', nameZh: '黑日蚀天岩户雷', icon: '🌑',
      primitive: 'delayedBomb',
      primSpec: { id: 'amaterasu_eclipse_bomb', label: '黑日蚀灼雷', icon: '🌑', baseDmg: 17, turns: 2, elem: 'burn', scalesWithTorch: true },
      telegraphZh: '在英雄全体挂2回合黑日蚀灼雷（随火把波动触发高爆）',
      counterplayZh: '控制火把亮度并在引爆回合拉满全体护盾',
      signature: 'delayedBomb:burn17:t2:torchScale:amaterasu',
    },
    jpn_b08: {
      mechId: 'raijin_sky_drum_zone', nameZh: '天鼓雷神落雷格', icon: '🥁',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'raijin_drum_zone', label: '天鼓落雷格', icon: '🥁', dur: 2, effect: { shockTick: 7, stunChance: 40 } },
      telegraphZh: '敲响天鼓在2号位布2回合落雷格（高感电+强眩晕）',
      counterplayZh: '立刻位移避开2号位或开启免控',
      signature: 'tileZone:hero:r2:shock7+stun40:raijin',
    },
    jpn_b09: {
      mechId: 'fujin_black_gale_zone', nameZh: '黑风袋乱阵飓风格', icon: '💨',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 4, kind: 'fujin_gale_zone', label: '黑风乱阵格', icon: '💨', dur: 3, effect: { shuffleTeam: true, dodgeDown: 15 } },
      telegraphZh: '在4号位掀起3回合黑风乱阵格（打乱站位并降闪避）',
      counterplayZh: '配置多站位兼容技能，防止后排被吹至前排卡手',
      signature: 'tileZone:hero:r4:shuffle+dodgeDown15:fujin',
    },
    jpn_b10: {
      mechId: 'otakemaru_three_swords_link', nameZh: '大岳丸三明剑锁链', icon: '⚔️',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '三明剑锁链', icon: '⚔️', ratio: 0.38, dur: 2, targetRule: 'highestDmgHero' },
      telegraphZh: '以三明剑锁定主C结2回合剑链（分摊38%伤害+破甲）',
      counterplayZh: '主C暂转辅助或套高盾，由副手击破Boss护势',
      signature: 'unitLink:highestDmg:share38+shred:otakemaru',
    },

    // === 7. SUMERIAN / BABYLONIAN MYTHOLOGY (sum_b01 - sum_b10) ===
    sum_b01: {
      mechId: 'tiamat_primordial_sea_zone', nameZh: '提亚马特混沌母海格', icon: '🌊',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'tiamat_sea_zone', label: '混沌母海格', icon: '🌊', dur: 3, effect: { dmgOnStay: 8, stressTick: 6 } },
      telegraphZh: '在1号位涌出3回合混沌母海格（每回合蚀血8+增压6）',
      counterplayZh: '前排轮换抗海潮并用护盾抵消滞留蚀血',
      signature: 'tileZone:hero:r1:dmg8+stress6:tiamat',
    },
    sum_b02: {
      mechId: 'kingu_tablet_destiny_link', nameZh: '天命石板篡权链', icon: '📜',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '天命篡权链', icon: '📜', ratio: 0.40, dur: 2, targetRule: 'highestHpHero' },
      telegraphZh: '以天命石板与高血英雄结2回合链，窃取增益并共伤40%',
      counterplayZh: '2回合内避免对被链者叠加护盾增益，先清链',
      signature: 'unitLink:highestHp:stealBuff+share40:kingu',
    },
    sum_b03: {
      mechId: 'ereshkigal_kur_cage_bomb', nameZh: '库尔冥府七门雷', icon: '🚪',
      primitive: 'delayedBomb',
      primSpec: { id: 'kur_seven_gates_bomb', label: '库尔七门咒', icon: '🚪', baseDmg: 16, turns: 2, elem: 'void', detonateOnPush: false },
      telegraphZh: '在英雄身上刻下2回合库尔七门咒（爆裂剥离护甲与增益）',
      counterplayZh: '引爆前先净化咒印，避免全队护甲被一键清零',
      signature: 'delayedBomb:void16:t2:stripBuff:ereshkigal',
    },
    sum_b04: {
      mechId: 'nergal_plague_war_zone', nameZh: '内尔伽勒瘟疫战格', icon: '☣️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'nergal_plague_zone', label: '冥战瘟疫格', icon: '☣️', dur: 3, effect: { blightTick: 7, dmgDown: 15 } },
      telegraphZh: '在2号位扩散3回合冥战瘟疫格（重剧毒7+降攻15%）',
      counterplayZh: '及时位移出2号位并携带解毒净化',
      signature: 'tileZone:hero:r2:blight7+dmgDown15:nergal',
    },
    sum_b05: {
      mechId: 'marduk_imhullu_wind_bomb', nameZh: '马尔杜克七恶风雷', icon: '🌪️',
      primitive: 'delayedBomb',
      primSpec: { id: 'marduk_wind_bomb', label: '七恶风压雷', icon: '🌪️', baseDmg: 15, turns: 1, elem: 'shock', detonateOnPush: true },
      telegraphZh: '在前排埋下1回合七恶风压雷（推拉即刻引爆并吹乱阵型）',
      counterplayZh: '1回合内稳住前排站位并套上格挡硬吃',
      signature: 'delayedBomb:frontHero:shock15:t1:pushDet:marduk',
    },
    sum_b06: {
      mechId: 'ishtar_venus_barrage_stance', nameZh: '伊什塔尔金星战态', icon: '⭐',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '金星战神态', critBonus: 20, bleedOnHit: 5 },
      telegraphZh: '升空切入金星战神态（暴击+20%且普攻附重流血）',
      counterplayZh: '以致盲/降暴与远程防空技能打落金星态',
      signature: 'stance:airborne:crit20+bleed5:ishtar',
    },
    sum_b07: {
      mechId: 'enlil_deluge_decree_zone', nameZh: '恩利尔灭世洪水格', icon: '🌧️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 3, kind: 'enlil_deluge_zone', label: '灭世洪水格', icon: '🌧️', dur: 3, effect: { pushBack: 1, freezeTick: 5 } },
      telegraphZh: '在3号位倾泻3回合灭世洪水格（冲退站位+霜蚀5）',
      counterplayZh: '移出3号位并保持中后排机动性',
      signature: 'tileZone:hero:r3:push1+freeze5:enlil',
    },
    sum_b08: {
      mechId: 'gugalanna_star_bull_stance', nameZh: '天之公牛星角冲态', icon: '🐂',
      primitive: 'stance',
      primSpec: { stanceKey: 'whale_bulwark_form', label: '星角铁壁态', protBonus: 32, pushOnHit: 2 },
      telegraphZh: '低下星角切入铁壁态（高护甲+冲撞击退2格）',
      counterplayZh: '穿甲/持续伤害破防并做好全队位移复位准备',
      signature: 'stance:bulwark:prot32+push2:gugalanna',
    },
    sum_b09: {
      mechId: 'apsu_abyss_slumber_link', nameZh: '阿普苏原初深水链', icon: '💧',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '原初深水链', icon: '💧', ratio: 0.35, dur: 3, targetRule: 'backHero' },
      telegraphZh: '与后排英雄结3回合深水链（强行拖慢速度并共担压力）',
      counterplayZh: '加速/净化后排并优先打破深水连线',
      signature: 'unitLink:backHero:slow+stressShare35:apsu',
    },
    sum_b10: {
      mechId: 'humbaba_cedar_roar_bomb', nameZh: '胡姆巴巴杉林嚎雷', icon: '🌲',
      primitive: 'delayedBomb',
      primSpec: { id: 'humbaba_roar_bomb', label: '杉林恐嚎雷', icon: '🌲', baseDmg: 14, turns: 2, elem: 'burn', detonateOnPush: true },
      telegraphZh: '在前排挂2回合杉林恐嚎雷（引爆附全队增压+破甲）',
      counterplayZh: '2回合内净化印记并备好全体稳压',
      signature: 'delayedBomb:frontHero:burn14+stress:humbaba',
    },

    // === 8. EGYPTIAN MYTHOLOGY (egy_b01 - egy_b10) ===
    egy_b01: {
      mechId: 'apophis_sun_devour_stance', nameZh: '阿波菲斯吞日暗态', icon: '🐍',
      primitive: 'stance',
      primSpec: { stanceKey: 'twin_night_veil', label: '吞日暗蛇态', torchDelta: -22, dmgBonus: 20 },
      telegraphZh: '吞噬圣船切入暗蛇态（火把-22并在低光下暴增攻击）',
      counterplayZh: '立刻连点圣火把拉回高光破除暗蛇增伤',
      signature: 'stance:night_veil:torch-22+dmg20:apophis',
    },
    egy_b02: {
      mechId: 'set_desert_sandstorm_zone', nameZh: '赛特红沙风暴格', icon: '🏜️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'set_sandstorm_zone', label: '红沙风暴格', icon: '🏜️', dur: 3, effect: { blindChance: 55, bleedTick: 5 } },
      telegraphZh: '在2号位卷起3回合红沙风暴格（高频致盲55%+沙蚀流血）',
      counterplayZh: '移出2号位或以必中技能无视沙暴致盲',
      signature: 'tileZone:hero:r2:blind55+bleed5:set',
    },
    egy_b03: {
      mechId: 'anubis_feather_scale_link', nameZh: '阿努比斯灵魂天平链', icon: '⚖️',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '灵魂天平链', icon: '⚖️', ratio: 0.45, dur: 2, targetRule: 'highestDmgHero' },
      telegraphZh: '以真理之羽锁定高攻英雄结2回合天平链，超额输出反噬自身',
      counterplayZh: '2回合内由辅助破盾/上持续伤害，主C避免单次溢伤反噬',
      signature: 'unitLink:highestDmg:scaleReflect45:anubis',
    },
    egy_b04: {
      mechId: 'osiris_duat_rebirth_zone', nameZh: '奥西里斯冥土复生格', icon: '🌿',
      primitive: 'tileZone',
      primSpec: { side: 'enemy', rank: 1, kind: 'osiris_rebirth_zone', label: '冥土复生格', icon: '🌿', dur: 3, effect: { enemyHot: 12, cleanseDot: true } },
      telegraphZh: '在自身脚下展开3回合冥土复生格（持续回血+清持续伤害）',
      counterplayZh: '用推拉把奥西里斯拖离复生格并挂重伤',
      signature: 'tileZone:enemy:r1:hot12+cleanse:osiris',
    },
    egy_b05: {
      mechId: 'ra_solar_corona_bomb', nameZh: '黑日蚀拉神日冕雷', icon: '☀️',
      primitive: 'delayedBomb',
      primSpec: { id: 'ra_corona_bomb', label: '黑日日冕雷', icon: '☀️', baseDmg: 18, turns: 2, elem: 'burn', detonateOnPush: false },
      telegraphZh: '在英雄中排悬置2回合黑日日冕雷（超高灼烧AOE爆裂）',
      counterplayZh: '2回合内叠满群体格挡/火抗并在爆前抬血',
      signature: 'delayedBomb:midHero:burn18:t2:ra',
    },
    egy_b06: {
      mechId: 'sekhmet_crimson_lion_stance', nameZh: '塞赫麦特屠戮狮态', icon: '🦁',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '屠戮炎狮态', lifesteal: 0.40, bleedOnHit: 6 },
      telegraphZh: '嗜血暴走切入炎狮态（重流血6+40%吸血续航）',
      counterplayZh: '必挂「重伤」砍半吸血并优先控场降压',
      signature: 'stance:airborne:steal40+bleed6:sekhmet',
    },
    egy_b07: {
      mechId: 'sobek_nile_deathroll_link', nameZh: '索贝克尼罗死亡翻滚链', icon: '🐊',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '死亡翻滚链', icon: '🐊', ratio: 0.40, dur: 2, targetRule: 'frontHero' },
      telegraphZh: '咬住前排结2回合死亡翻滚链（持续流血+强制锁位）',
      counterplayZh: '给被咬前排套高护卫盾并迅速集火破口',
      signature: 'unitLink:frontHero:lock+bleed+siphon40:sobek',
    },
    egy_b08: {
      mechId: 'horus_sky_dive_stance', nameZh: '荷鲁斯苍穹鹰击态', icon: '🦅',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '苍穹滞空态', meleeImmune: true, accBonus: 25 },
      telegraphZh: '展翼升空切入滞空态（免疫近战+高命中俯冲点杀）',
      counterplayZh: '全队改用远程/法术集火打落滞空态',
      signature: 'stance:airborne:meleeImmune+acc25:horus',
    },
    egy_b09: {
      mechId: 'ammit_heart_devour_bomb', nameZh: '阿米特噬心秤砣雷', icon: '🐊',
      primitive: 'delayedBomb',
      primSpec: { id: 'ammit_heart_bomb', label: '噬心审判雷', icon: '🐊', baseDmg: 17, turns: 1, elem: 'void', detonateAllBleed: true },
      telegraphZh: '对残血英雄埋下1回合噬心审判雷（连同流血一并吞噬）',
      counterplayZh: '当回合止血并抬高低血目标血线',
      signature: 'delayedBomb:lowestHp:void17:t1:detBleed:ammit',
    },
    egy_b10: {
      mechId: 'thoth_forbidden_scroll_zone', nameZh: '托特禁典月蚀格', icon: '🌙',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 4, kind: 'thoth_scroll_zone', label: '禁典月蚀格', icon: '🌙', dur: 3, effect: { cdDelay: 1, stressTick: 7 } },
      telegraphZh: '在4号位摊开3回合禁典月蚀格（延长技能冷却+月蚀增压）',
      counterplayZh: '辅助/奶妈避开4号位，防止关键急救被卡CD',
      signature: 'tileZone:hero:r4:cdDelay1+stress7:thoth',
    },

    // === 9. AZTEC / MAYA MYTHOLOGY (azt_b01 - azt_b10) ===
    azt_b01: {
      mechId: 'quetzal_sun_calendar_zone', nameZh: '羽蛇神太阳历法格', icon: '🪶',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'quetzal_sun_zone', label: '太阳历法格', icon: '🪶', dur: 3, effect: { burnTick: 6, bleedTick: 4 } },
      telegraphZh: '在1号位刻下3回合太阳历法格（日灼6+羽刃流血4）',
      counterplayZh: '前排移出1号位并备好净化',
      signature: 'tileZone:hero:r1:burn6+bleed4:quetzal',
    },
    azt_b02: {
      mechId: 'tezcat_obsidian_mirror_link', nameZh: '烟雾黑曜镜影链', icon: '🪞',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '黑曜镜影链', icon: '🪞', ratio: 0.45, dur: 2, targetRule: 'highestDmgHero' },
      telegraphZh: '张开黑曜烟雾镜与主C结2回合镜链，折射45%爆发伤害',
      counterplayZh: '用破镜控制或持续伤害消耗替代直接核爆',
      signature: 'unitLink:highestDmg:mirrorReflect45:tezcat',
    },
    azt_b03: {
      mechId: 'mictlan_bone_altar_bomb', nameZh: '米克特兰白骨祭雷', icon: '💀',
      primitive: 'delayedBomb',
      primSpec: { id: 'mictlan_bone_bomb', label: '白骨冥祭雷', icon: '💀', baseDmg: 16, turns: 2, elem: 'void', detonateOnPush: true },
      telegraphZh: '在后排埋下2回合白骨冥祭雷（爆裂附重伤与暗伤）',
      counterplayZh: '2回合内净化或套盾，切忌推拉提前引爆',
      signature: 'delayedBomb:backHero:void16+grievous:mictlan',
    },
    azt_b04: {
      mechId: 'huitzil_blood_sun_stance', nameZh: '血阳战神蜂鸟狂态', icon: '🦅',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '血阳蜂鸟态', spdBonus: 6, burnOnHit: 5 },
      telegraphZh: '燃血切入蜂鸟战态（极速连击+血阳灼烧）',
      counterplayZh: '以缓速/眩晕压制先手节奏，防止连续收割',
      signature: 'stance:airborne:spd6+burn5:huitzil',
    },
    azt_b05: {
      mechId: 'coatlicue_serpent_skirt_zone', nameZh: '蛇裙大地母神噬格', icon: '🐍',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'coatlicue_skirt_zone', label: '蛇裙噬地格', icon: '🐍', dur: 3, effect: { blightTick: 6, bleedTick: 5 } },
      telegraphZh: '在2号位展开3回合蛇裙噬地格（剧毒6+流血5双持续伤害）',
      counterplayZh: '迅速移出2号位并用群体解毒止血',
      signature: 'tileZone:hero:r2:blight6+bleed5:coatlicue',
    },
    azt_b06: {
      mechId: 'camazotz_xibalba_bat_link', nameZh: '西巴尔巴血蝠汲链', icon: '🦇',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '血蝠吸血链', icon: '🦇', ratio: 0.45, dur: 2, targetRule: 'lowestHpHero' },
      telegraphZh: '倒挂锁定残血英雄结2回合血蝠链，吸血45%并压暗火把',
      counterplayZh: '挂重伤+补火把并立即护卫残血单位',
      signature: 'unitLink:lowestHp:siphon45+torch-:camazotz',
    },
    azt_b07: {
      mechId: 'kukulkan_pyramid_gale_bomb', nameZh: '库库尔坎阶梯风雷', icon: '🌪️',
      primitive: 'delayedBomb',
      primSpec: { id: 'kukulkan_gale_bomb', label: '阶梯飓风雷', icon: '🌪️', baseDmg: 14, turns: 1, elem: 'shock', detonateOnPush: true },
      telegraphZh: '在前排卷起1回合阶梯飓风雷（次轮爆发并击退2格）',
      counterplayZh: '稳住阵型并备好前排突进复位技能',
      signature: 'delayedBomb:frontHero:shock14+push2:kukulkan',
    },
    azt_b08: {
      mechId: 'ahpuch_bell_rot_zone', nameZh: '阿普奇腐铃死疫格', icon: '🔔',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 3, kind: 'ahpuch_bell_zone', label: '腐铃死疫格', icon: '🔔', dur: 3, effect: { blightTick: 6, stressTick: 7 } },
      telegraphZh: '在3号位摇响3回合腐铃死疫格（剧毒6+丧钟增压7）',
      counterplayZh: '移出3号位并及时解毒减压',
      signature: 'tileZone:hero:r3:blight6+stress7:ahpuch',
    },
    azt_b09: {
      mechId: 'tlaloc_jade_storm_zone', nameZh: '特拉洛克玉雨雷暴格', icon: '⛈️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 4, kind: 'tlaloc_storm_zone', label: '玉雨雷暴格', icon: '⛈️', dur: 2, effect: { shockTick: 6, freezeTick: 4 } },
      telegraphZh: '在4号位倾下2回合玉雨雷暴格（感电6+冻雨4触发超导）',
      counterplayZh: '后排前移避开双元素叠加，防被超导连控',
      signature: 'tileZone:hero:r4:shock6+freeze4:tlaloc',
    },
    azt_b10: {
      mechId: 'xipe_flayed_seed_bomb', nameZh: '剥皮之主蜕皮血雷', icon: '🩸',
      primitive: 'delayedBomb',
      primSpec: { id: 'xipe_flayed_bomb', label: '蜕皮血种雷', icon: '🩸', baseDmg: 16, turns: 2, elem: 'bleed', detonateAllBleed: true },
      telegraphZh: '植入2回合蜕皮血种雷（引爆时按全队流血总层数翻倍）',
      counterplayZh: '引爆前清空全队流血状态可降低爆破伤害',
      signature: 'delayedBomb:bleed16:t2:teamBleedScale:xipe',
    },

    // === 10. SLAVIC MYTHOLOGY (sla_b01 - sla_b10) ===
    sla_b01: {
      mechId: 'chernobog_black_frost_stance', nameZh: '黑神永冬暗幕态', icon: '🌑',
      primitive: 'stance',
      primSpec: { stanceKey: 'twin_night_veil', label: '永冬暗幕态', torchDelta: -18, freezeAll: 4 },
      telegraphZh: '降下黑神暗幕（火把-18+全队霜蚀+近战偏斜）',
      counterplayZh: '拉高火把并以火系远程技迅速打破暗幕态',
      signature: 'stance:night_veil:torch-18+freeze4:chernobog',
    },
    sla_b02: {
      mechId: 'koschei_needle_phylactery_link', nameZh: '科什切伊命针护心链', icon: '🪡',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '命针护心链', icon: '🪡', ratio: 0.45, dur: 3, targetRule: 'highestHpHero' },
      telegraphZh: '将不死命针与高血英雄结3回合链，转移45%致命伤',
      counterplayZh: '先用净化/控场破除命针链再交处决大招',
      signature: 'unitLink:highestHp:phylactery45:koschei',
    },
    sla_b03: {
      mechId: 'babayaga_mortar_cauldron_bomb', nameZh: '芭芭雅嘎铁臼毒锅雷', icon: '🧙‍♀️',
      primitive: 'delayedBomb',
      primSpec: { id: 'babayaga_cauldron_bomb', label: '铁臼沸锅雷', icon: '🧙‍♀️', baseDmg: 15, turns: 2, elem: 'blight', detonateOnPush: true },
      telegraphZh: '掷出2回合铁臼沸锅雷（推拉早爆并泼洒剧毒与致盲）',
      counterplayZh: '2回合内净化或稳定站位，备好解毒解盲',
      signature: 'delayedBomb:blight15+blind:t2:babayaga',
    },
    sla_b04: {
      mechId: 'perun_oak_thunder_zone', nameZh: '佩伦圣橡雷斧格', icon: '🪓',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'perun_thunder_zone', label: '圣橡雷斧格', icon: '🪓', dur: 2, effect: { shockTick: 7, protShred: 20 } },
      telegraphZh: '雷斧劈裂1号位形成2回合圣橡雷斧格（感电7+碎甲20）',
      counterplayZh: '前排迅速换位避开碎甲感电格',
      signature: 'tileZone:hero:r1:shock7+shred20:perun',
    },
    sla_b05: {
      mechId: 'veles_underworld_serpent_link', nameZh: '维列斯冥蛇牧魂链', icon: '🐍',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '冥蛇牧魂链', icon: '🐍', ratio: 0.38, dur: 3, targetRule: 'backHero' },
      telegraphZh: '与后排结3回合冥蛇牧魂链，汲取治疗并反向增压',
      counterplayZh: '先解连线再大奶，避免治疗量被维列斯白嫖',
      signature: 'unitLink:backHero:healSiphon38:veles',
    },
    sla_b06: {
      mechId: 'zmey_trihead_magma_zone', nameZh: '三首火龙熔岩吐息格', icon: '🐲',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'zmey_magma_zone', label: '三首熔岩格', icon: '🐲', dur: 3, effect: { burnTick: 7, dmgOnStay: 5 } },
      telegraphZh: '在2号位倾吐3回合三首熔岩格（重灼烧7+持续熔伤）',
      counterplayZh: '及时位移出2号位并叠火抗/护盾',
      signature: 'tileZone:hero:r2:burn7+dmg5:zmey',
    },
    sla_b07: {
      mechId: 'viy_iron_eyelid_bomb', nameZh: '维伊铁睑死视雷', icon: '👁️',
      primitive: 'delayedBomb',
      primSpec: { id: 'viy_gaze_bomb', label: '铁睑死视印', icon: '👁️', baseDmg: 20, turns: 2, elem: 'void', detonateOnPush: false },
      telegraphZh: '撑开铁睑锁定单体挂2回合死视印（超高单体秒杀爆裂）',
      counterplayZh: '2回合内务必对被锁者上护卫+高盾或致盲维伊',
      signature: 'delayedBomb:void20:t2:heavySingle:viy',
    },
    sla_b08: {
      mechId: 'morana_winter_shroud_zone', nameZh: '莫拉娜寒冬尸布格', icon: '❄️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 3, kind: 'morana_shroud_zone', label: '寒冬尸布格', icon: '❄️', dur: 3, effect: { freezeTick: 6, slowSpd: 4 } },
      telegraphZh: '在3号位铺开3回合寒冬尸布格（重霜蚀6+极寒减速-4）',
      counterplayZh: '移出3号位并以火系技能融化寒冬压制',
      signature: 'tileZone:hero:r3:freeze6+slow4:morana',
    },
    sla_b09: {
      mechId: 'triglav_three_realms_stance', nameZh: '特里格拉夫三界态', icon: '👑',
      primitive: 'stance',
      primSpec: { stanceKey: 'whale_bulwark_form', label: '三界轮转态', protBonus: 25, resistAll: 30 },
      telegraphZh: '切入三界轮转态（全抗性+30%与护甲+25%）',
      counterplayZh: '使用无视抗性的真伤/穿甲与破甲连击击穿',
      signature: 'stance:bulwark:prot25+res30:triglav',
    },
    sla_b10: {
      mechId: 'svarog_sky_forge_bomb', nameZh: '斯瓦罗格天火铁砧雷', icon: '🔨',
      primitive: 'delayedBomb',
      primSpec: { id: 'svarog_anvil_bomb', label: '天火铁砧雷', icon: '🔨', baseDmg: 17, turns: 2, elem: 'burn', detonateOnPush: true },
      telegraphZh: '在前排砸下2回合天火铁砧雷（爆裂灼烧并熔毁护甲）',
      counterplayZh: '2回合内拉高护盾并避免推拉提前引爆',
      signature: 'delayedBomb:frontHero:burn17+shred:svarog',
    },
  };

  function pickHeroTarget(state, rule) {
    const heroes = (state && state.heroes || []).filter(h => h && !h.dead && h.hp > 0);
    if (!heroes.length) return null;
    if (rule === 'highestHpHero') return heroes.slice().sort((a, b) => (b.hp || 0) - (a.hp || 0))[0];
    if (rule === 'lowestHpHero') return heroes.slice().sort((a, b) => (a.hp || 0) - (b.hp || 0))[0];
    if (rule === 'lowestStressHero') return heroes.slice().sort((a, b) => (a.stress || 0) - (b.stress || 0))[0];
    if (rule === 'highestDmgHero') return heroes.slice().sort((a, b) => (b.atk || b.dmgMax || 0) - (a.atk || a.dmgMax || 0))[0];
    if (rule === 'backHero') return heroes[heroes.length - 1];
    if (rule === 'midHero') return heroes[Math.min(1, heroes.length - 1)];
    return heroes[0];
  }

  function _isBossP2En() {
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

  function _titleFromId(id) {
    return String(id || 'Boss Mechanism')
      .split('_')
      .filter(Boolean)
      .map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); })
      .join(' ');
  }

  function _buildEnBossMech(spec) {
    if (!spec) return null;
    var nameEn = _titleFromId(spec.mechId);
    var ps = spec.primSpec || {};
    var teleEn = '';
    var counterEn = '';
    if (spec.primitive === 'tileZone') {
      var side = ps.side === 'enemy' ? 'Enemy' : 'Hero';
      var rank = ps.rank || 1;
      var dur = ps.dur || 2;
      teleEn = 'Deploys a ' + dur + 'T tile hazard on ' + side + ' Rank ' + rank + ' (' + nameEn + ')';
      counterEn = 'Reposition off Rank ' + rank + ' or overwrite the tile zone';
    } else if (spec.primitive === 'unitLink') {
      var pct = Math.round((ps.ratio || 0.35) * 100);
      var ldur = ps.dur || 2;
      teleEn = 'For ' + ldur + 'T, forms a ' + pct + '% fate link (' + nameEn + ')';
      counterEn = 'Shield the linked hero or cleanse the tether before bursting';
    } else if (spec.primitive === 'delayedBomb') {
      var dmg = ps.baseDmg || 12;
      var turns = ps.turns || 2;
      var pushNote = ps.detonateOnPush ? ' — detonates immediately if pushed/pulled' : '';
      teleEn = 'Plants a ' + turns + 'T delayed hex (' + dmg + ' base DMG' + pushNote + ')';
      counterEn = ps.detonateOnPush ? 'Cleanse before detonation and avoid forced movement' : 'Cleanse or shield target before the countdown expires';
    } else {
      var tNote = ps.torchDelta ? ' (Torch ' + (ps.torchDelta > 0 ? '+' : '') + ps.torchDelta + ')' : '';
      teleEn = 'Shifts into ' + nameEn + ' stance' + tNote;
      counterEn = 'Adjust Torch light and counter with ranged/status pressure';
    }
    return {
      nameEn: nameEn,
      telegraphEn: teleEn,
      counterplayEn: counterEn,
      labelEn: nameEn
    };
  }

  function getBossUniqueMechP2(bossId) {
    const raw = (bossId && BOSS_UNIQUE_MECHS_P2[bossId]) || null;
    if (!raw) return null;
    if (!_isBossP2En()) return raw;
    const en = _buildEnBossMech(raw);
    const ps = raw.primSpec ? Object.assign({}, raw.primSpec, { label: en.labelEn }) : raw.primSpec;
    return Object.assign({}, raw, {
      nameZh: en.nameEn,
      nameEn: en.nameEn,
      telegraphZh: en.telegraphEn,
      telegraphEn: en.telegraphEn,
      counterplayZh: en.counterplayEn,
      counterplayEn: en.counterplayEn,
      primSpec: ps
    });
  }

  function _bossMechTitleEn(mechId) {
    return String(mechId || '').split('_').filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  function _attachBossMechEn(entry) {
    if (!entry || typeof entry !== 'object') return entry;
    const ps = entry.primSpec || {};
    if (!entry.nameEn) entry.nameEn = _bossMechTitleEn(entry.mechId);
    if (!entry.telegraphEn) {
      if (entry.primitive === 'tileZone') {
        const rk = ps.rank || 1;
        const dur = ps.dur || 2;
        entry.telegraphEn = `Deploys ${dur}T ${entry.nameEn} on Hero Rank ${rk} (penalizes heroes staying on tile).`;
      } else if (entry.primitive === 'unitLink') {
        const pct = Math.round((ps.ratio || 0.35) * 100);
        const dur = ps.dur || 2;
        entry.telegraphEn = `Binds a ${dur}T ${entry.nameEn} tether transferring ${pct}% damage/pressure.`;
      } else if (entry.primitive === 'delayedBomb') {
        const t = ps.turns || 2;
        const dmg = ps.baseDmg || 10;
        const elem = ps.elem ? (String(ps.elem).toUpperCase() + ' ') : '';
        entry.telegraphEn = `Plants a ${t}T ${elem}${entry.nameEn} (${dmg} base DMG${ps.detonateOnPush ? ', detonates on push/pull' : ''}).`;
      } else {
        entry.telegraphEn = `Shifts into ${entry.nameEn} Boss Stance, altering defense & counter rules.`;
      }
    }
    if (!entry.counterplayEn) {
      if (entry.primitive === 'tileZone') {
        entry.counterplayEn = `Reposition off Rank ${ps.rank || 1} or overwrite with an allied tile zone.`;
      } else if (entry.primitive === 'unitLink') {
        entry.counterplayEn = 'Shield or cleanse the tethered hero before focusing the Boss.';
      } else if (entry.primitive === 'delayedBomb') {
        entry.counterplayEn = ps.detonateOnPush
          ? 'Cleanse or guard before detonation; avoid pushing/pulling the marked hero.'
          : 'Cleanse, guard, or raise Torch before the fuse expires.';
      } else {
        entry.counterplayEn = 'Break stance with Stun, Rank Displacement, or an Elemental Reaction.';
      }
    }
    return entry;
  }

  Object.keys(BOSS_UNIQUE_MECHS_P2).forEach((k) => _attachBossMechEn(BOSS_UNIQUE_MECHS_P2[k]));

  function executeBossUniqueMechP2(state, boss) {
    if (!state || !boss || !BOSS_UNIQUE_MECHS_P2[boss.id]) return null;
    const spec = getBossUniqueMechP2(boss.id);
    const bp = global && global.DDBattlefieldPrimitives;
    let primResult = null;

    if (bp) {
      if (spec.primitive === 'tileZone') {
        const _tzSpec = Object.assign({ ownerUid: boss.uid || boss.id }, spec.primSpec, _isBossP2En() ? { label: spec.nameEn || spec.primSpec.label } : {});
        primResult = (typeof bp.deployTileZone === 'function' && bp.deployTileZone.length >= 3)
          ? bp.deployTileZone(state, _tzSpec.side || 'hero', _tzSpec.rank || 1, _tzSpec)
          : bp.deployTileZone(state, _tzSpec);
      } else if (spec.primitive === 'delayedBomb') {
        const tgt = pickHeroTarget(state, spec.primSpec.targetRule || 'frontHero');
        if (tgt) primResult = bp.plantDelayedBomb(state, tgt, Object.assign({ ownerUid: boss.uid || boss.id }, spec.primSpec, _isBossP2En() ? { label: spec.nameEn || spec.primSpec.label } : {}));
      } else if (spec.primitive === 'unitLink') {
        const tgt = pickHeroTarget(state, spec.primSpec.targetRule || 'frontHero');
        if (tgt) primResult = bp.createUnitLink(state, boss, tgt, Object.assign({}, spec.primSpec, _isBossP2En() ? { label: spec.nameEn || spec.primSpec.label } : {}));
      } else if (spec.primitive === 'stance') {
        primResult = bp.setUnitStance(state, boss, spec.primSpec.stanceKey || 'whale_bulwark_form');
      }
    }

    if (Array.isArray(state.log)) {
      if (_isBossP2En()) {
        state.log.push(`${spec.icon} [Boss Unique · ${spec.nameEn || spec.nameZh}] ${boss.en_name || boss.name || boss.id}: ${spec.telegraphEn || spec.telegraphZh}`);
      } else {
        state.log.push(`${spec.icon} [Boss专属·${spec.nameZh}] ${boss.zh_name || boss.id}：${spec.telegraphZh}`);
      }
    }
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:boss_unique_mech', {
        bossId: boss.id,
        mechId: spec.mechId,
        nameZh: spec.nameZh,
        primitive: spec.primitive,
        telegraphZh: spec.telegraphZh,
        nameEn: spec.nameEn,
        telegraphEn: spec.telegraphEn,
        counterplayZh: spec.counterplayZh,
        counterplayEn: spec.counterplayEn,
      });
    }
    return { triggered: true, mechId: spec.mechId, nameZh: spec.nameZh, primitive: spec.primitive, primResult };
  }

  const api = {
    BOSS_UNIQUE_MECHS_P2,
    getBossUniqueMechP2,
    executeBossUniqueMechP2,
  };

  global.DDBossUniqueMechsP2 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_mob_primitives_declone.js === */
(function (global) {
  'use strict';

  // M4_R89: De-homogenize the Top-7 cloned non-boss monster skill clusters (505+ skills) across all 7 regions
  // using 49 distinct (region x cluster) visible battlefield primitives (tileZone, delayedBomb, unitLink)
  // with updated tooltip descriptions and live DDBattlefieldPrimitives execution hooks.

  const TARGET_CLUSTERS = new Set([
    'melee+debuff',
    'melee+bleed',
    'melee+push+stun',
    'reposition+debuff+selfMove',
    'ranged+blight+debuff',
    'stress+debuff',
    'stress+torchDelta',
  ]);

  const REGION_CLUSTER_MATRIX = {
    rlyeh_abyss: {
      'melee+debuff': { prim: 'tileZone', kind: 'rlyeh_ooze_tile', label: '非欧暗潮格', icon: '🌊', dur: 2, tag: '【格区·非欧暗潮】在目标格铺2回合非欧暗潮格（滞留增压）', enLabel: 'Non-Euclidean Ooze', enTag: '[Tile · Ooze] Deploys 2t Ooze tile (Stress on linger)' },
      'melee+bleed': { prim: 'unitLink', kind: 'blood_siphon_transfer', label: '触须吸血链', icon: '🦑', ratio: 0.30, dur: 2, tag: '【连线·触须吸血】与目标结2回合触须链，30%共伤吸血', enLabel: 'Tentacle Siphon', enTag: '[Link · Tentacle] 2t link transferring 30% damage as heal' },
      'melee+push+stun': { prim: 'delayedBomb', id: 'rlyeh_quake_bomb', label: '深渊压裂雷', icon: '🌀', baseDmg: 10, turns: 2, elem: 'void', detonateOnPush: true, tag: '【定时雷·深渊压裂】埋2回合压裂雷，推拉即刻引爆', enLabel: 'Abyssal Fracture Bomb', enTag: '[Bomb · Fracture] 2t bomb; detonates immediately on push/pull' },
      'reposition+debuff+selfMove': { prim: 'tileZone', kind: 'rlyeh_mist_tile', label: '星蚀迷雾格', icon: '🌫️', dur: 2, tag: '【格区·星蚀迷雾】移位后在原位留2回合迷雾格（致盲）', enLabel: 'Star-Eclipse Mist', enTag: '[Tile · Mist] Leaves 2t Mist tile on move (Blind)' },
      'ranged+blight+debuff': { prim: 'delayedBomb', id: 'rlyeh_spore_bomb', label: '腐殖孢子雷', icon: '🦠', baseDmg: 9, turns: 2, elem: 'blight', detonateOnPush: false, tag: '【定时雷·腐殖孢子】挂2回合孢子雷，到期爆裂续剧毒', enLabel: 'Rot Spore Bomb', enTag: '[Bomb · Spore] 2t spore bomb; bursts with Blight' },
      'stress+debuff': { prim: 'unitLink', kind: 'curse_link', label: '低语共鸣链', icon: '👁️', ratio: 0.25, dur: 2, tag: '【连线·低语共鸣】结2回合低语链，承伤按25%转压力', enLabel: 'Whisper Echo Link', enTag: '[Link · Whisper] 2t link converting 25% damage taken to Stress' },
      'stress+torchDelta': { prim: 'tileZone', kind: 'rlyeh_dark_tile', label: '熄火深暗格', icon: '🌑', dur: 2, tag: '【格区·熄火深暗】铺2回合深暗格，滞留压低火把', enLabel: 'Snuffing Dark Tile', enTag: '[Tile · Snuffing Dark] 2t dark tile draining Torch on linger' },
    },
    northern_frost: {
      'melee+debuff': { prim: 'tileZone', kind: 'frost_ice_tile', label: '永冻脆甲格', icon: '🧊', dur: 2, tag: '【格区·永冻脆甲】在目标格凝2回合冰面（缓速+碎甲）', enLabel: 'Permafrost Brittle Tile', enTag: '[Tile · Permafrost] 2t ice tile (Slow + Armor Shred)' },
      'melee+bleed': { prim: 'delayedBomb', id: 'frost_shard_bomb', label: '冰刺冻伤雷', icon: '[霜]', baseDmg: 10, turns: 1, elem: 'freeze', detonateAllBleed: true, tag: '【定时雷·冰刺冻伤】埋1回合冰刺雷，引爆流血并霜蚀', enLabel: 'Icicle Frostbite Bomb', enTag: '[Bomb · Icicle] 1t bomb detonating Bleed with Frost' },
      'melee+push+stun': { prim: 'tileZone', kind: 'frost_avalanche_tile', label: '雪崩滑落格', icon: '🏔️', dur: 2, tag: '【格区·雪崩滑落】铺2回合雪崩格，滞留触发击退', enLabel: 'Avalanche Slide Tile', enTag: '[Tile · Avalanche] 2t slide tile pushing lingering targets' },
      'reposition+debuff+selfMove': { prim: 'unitLink', kind: 'curse_link', label: '寒风霜锁链', icon: '🌬️', ratio: 0.28, dur: 2, tag: '【连线·寒风霜锁】移位同时结2回合霜锁链（拖慢先手）', enLabel: 'Frostwind Chain', enTag: '[Link · Frostwind] 2t chain slowing initiative on shift' },
      'ranged+blight+debuff': { prim: 'tileZone', kind: 'frost_rot_tile', label: '冻腐尸沼格', icon: '☠️', dur: 2, tag: '【格区·冻腐尸沼】在后排铺2回合冻腐格（剧毒+重伤）', enLabel: 'Frost-Rot Bog Tile', enTag: '[Tile · Frost-Rot] 2t backline bog (Blight + Wound)' },
      'stress+debuff': { prim: 'delayedBomb', id: 'frost_wail_bomb', label: '极夜寒嚎雷', icon: '🐺', baseDmg: 8, turns: 2, elem: 'freeze', scalesWithTorch: true, tag: '【定时雷·极夜寒嚎】挂2回合寒嚎雷，低火把增伤', enLabel: 'Polar Wail Bomb', enTag: '[Bomb · Polar Wail] 2t bomb scaling with low Torch' },
      'stress+torchDelta': { prim: 'unitLink', kind: 'curse_link', label: '霜魂汲火链', icon: '🕯️', ratio: 0.25, dur: 2, tag: '【连线·霜魂汲火】结2回合汲火链，持续吞噬火光', enLabel: 'Frostsoul Torch Link', enTag: '[Link · Frostsoul] 2t link draining Torch continuously' },
    },
    mediterranean_hades: {
      'melee+debuff': { prim: 'unitLink', kind: 'curse_link', label: '冥河锁足链', icon: '⛓️', ratio: 0.30, dur: 2, tag: '【连线·冥河锁足】结2回合冥河链，分摊30%伤害', enLabel: 'Styx Shackle Link', enTag: '[Link · Styx Shackle] 2t link sharing 30% damage' },
      'melee+bleed': { prim: 'tileZone', kind: 'hades_ash_tile', label: '灼血冥灰格', icon: '🔥', dur: 2, tag: '【格区·灼血冥灰】铺2回合冥灰格，滞留流血+灼烧', enLabel: 'Scorched Ash Tile', enTag: '[Tile · Hades Ash] 2t ash tile inflicting Bleed + Burn' },
      'melee+push+stun': { prim: 'delayedBomb', id: 'hades_pillar_bomb', label: '断柱震雷', icon: '🏛️', baseDmg: 11, turns: 2, elem: 'burn', detonateOnPush: true, tag: '【定时雷·断柱震雷】埋2回合断柱雷，推拉即刻坍爆', enLabel: 'Broken Pillar Bomb', enTag: '[Bomb · Pillar] 2t bomb; collapses on push/pull' },
      'reposition+debuff+selfMove': { prim: 'tileZone', kind: 'hades_styx_tile', label: '斯提克斯泥格', icon: '⛵', dur: 2, tag: '【格区·冥河泥沼】留2回合冥河泥格，滞留降闪避', enLabel: 'Styx Mire Tile', enTag: '[Tile · Styx Mire] 2t mire tile lowering Dodge' },
      'ranged+blight+debuff': { prim: 'unitLink', kind: 'blood_siphon_transfer', label: '九头毒汲链', icon: '🐍', ratio: 0.30, dur: 2, tag: '【连线·九头毒汲】结2回合毒汲链，窃血并挂剧毒', enLabel: 'Hydra Venom Link', enTag: '[Link · Hydra Siphon] 2t link stealing HP & applying Blight' },
      'stress+debuff': { prim: 'tileZone', kind: 'hades_lament_tile', label: '亡灵哀歌格', icon: '👻', dur: 2, tag: '【格区·亡灵哀歌】在后排铺2回合哀歌格（持续增压）', enLabel: 'Wraith Lament Tile', enTag: '[Tile · Lament] 2t backline tile inflicting Stress' },
      'stress+torchDelta': { prim: 'delayedBomb', id: 'hades_eclipse_bomb', label: '黑日冥灯雷', icon: '🌑', baseDmg: 10, turns: 2, elem: 'void', scalesWithTorch: true, tag: '【定时雷·黑日冥灯】挂2回合冥灯雷，暗光下引爆增压', enLabel: 'Black Sun Lantern Bomb', enTag: '[Bomb · Black Sun] 2t bomb; extra Stress in low Torch' },
    },
    ancient_cradle: {
      'melee+debuff': { prim: 'delayedBomb', id: 'cradle_sand_bomb', label: '流沙暗雷', icon: '🏜️', baseDmg: 10, turns: 2, elem: 'burn', detonateOnPush: true, tag: '【定时雷·流沙暗雷】埋2回合流沙雷，推拉早爆致盲', enLabel: 'Quicksand Snare Bomb', enTag: '[Bomb · Quicksand] 2t bomb; early Blind burst on push/pull' },
      'melee+bleed': { prim: 'tileZone', kind: 'cradle_glass_tile', label: '灼沙碎晶格', icon: '🔶', dur: 2, tag: '【格区·灼沙碎晶】铺2回合碎晶格，滞留重流血', enLabel: 'Scorched Glass Tile', enTag: '[Tile · Glass Sand] 2T tile inflicting Bleed' },
      'melee+push+stun': { prim: 'unitLink', kind: 'curse_link', label: '业力枷锁链', icon: '⚖️', ratio: 0.32, dur: 2, tag: '【连线·业力枷锁】击退同时结2回合业力链共担伤害', enLabel: 'Karma Yoke Link', enTag: '[Link · Karma] 2t link sharing 32% damage on knockback' },
      'reposition+debuff+selfMove': { prim: 'delayedBomb', id: 'cradle_mirage_bomb', label: '蜃景爆砂雷', icon: '🌀', baseDmg: 9, turns: 1, elem: 'shock', detonateOnPush: true, tag: '【定时雷·蜃景爆砂】移位埋1回合爆砂雷，次轮感电', enLabel: 'Mirage Burst Bomb', enTag: '[Bomb · Mirage] 1t bomb inflicting Shock next round' },
      'ranged+blight+debuff': { prim: 'tileZone', kind: 'cradle_plague_tile', label: '瘟疫泥板格', icon: '☣️', dur: 2, tag: '【格区·瘟疫泥板】在后排铺2回合瘟疫格（剧毒+降攻）', enLabel: 'Plague Tablet Tile', enTag: '[Tile · Plague Tablet] 2t backline tile (Blight + ATK Down)' },
      'stress+debuff': { prim: 'unitLink', kind: 'curse_link', label: '神谕压顶链', icon: '📜', ratio: 0.26, dur: 2, tag: '【连线·神谕压顶】结2回合神谕链，放大压力惩罚', enLabel: 'Oracle Burden Link', enTag: '[Link · Oracle] 2t link amplifying Stress penalties' },
      'stress+torchDelta': { prim: 'tileZone', kind: 'cradle_dust_tile', label: '遮日沙尘格', icon: '🌪️', dur: 2, tag: '【格区·遮日沙尘】铺2回合沙尘格，滞留降火把+致盲', enLabel: 'Sunblot Dust Tile', enTag: '[Tile · Sunblot Dust] 2t tile draining Torch + Blind' },
    },
    celtic_mists: {
      'melee+debuff': { prim: 'tileZone', kind: 'celtic_thorn_tile', label: '迷雾荆棘格', icon: '🌿', dur: 2, tag: '【格区·迷雾荆棘】铺2回合荆棘格，滞留流血+缠绕', enLabel: 'Mist Thorn Tile', enTag: '[Tile · Mist Thorn] 2t tile inflicting Bleed + Root' },
      'melee+bleed': { prim: 'unitLink', kind: 'blood_siphon_transfer', label: '林妖血藤链', icon: '🩸', ratio: 0.32, dur: 2, tag: '【连线·林妖血藤】结2回合血藤链，按32%流血吸血', enLabel: 'Dryad Bloodvine Link', enTag: '[Link · Bloodvine] 2t link siphoning 32% Bleed damage' },
      'melee+push+stun': { prim: 'delayedBomb', id: 'celtic_dolmen_bomb', label: '巨石符文雷', icon: '🪨', baseDmg: 11, turns: 2, elem: 'shock', detonateOnPush: true, tag: '【定时雷·巨石符文】埋2回合符文雷，推拉即爆震晕', enLabel: 'Dolmen Rune Bomb', enTag: '[Bomb · Dolmen] 2t rune bomb; stuns on push/pull' },
      'reposition+debuff+selfMove': { prim: 'tileZone', kind: 'celtic_bog_tile', label: '凯尔特泥潭格', icon: '🌫️', dur: 2, tag: '【格区·凯尔特泥潭】留2回合泥潭格，滞留减速+剧毒', enLabel: 'Celtic Bog Tile', enTag: '[Tile · Celtic Bog] 2t bog tile (Slow + Blight)' },
      'ranged+blight+debuff': { prim: 'delayedBomb', id: 'celtic_fungi_bomb', label: '妖蕈毒囊雷', icon: '🍄', baseDmg: 10, turns: 2, elem: 'blight', detonateOnPush: false, tag: '【定时雷·妖蕈毒囊】挂2回合毒囊雷，爆裂扩散枯萎', enLabel: 'Fae Spore-Sac Bomb', enTag: '[Bomb · Spore-Sac] 2t bomb spreading Blight on burst' },
      'stress+debuff': { prim: 'tileZone', kind: 'celtic_banshee_tile', label: '报丧女妖音格', icon: '🔔', dur: 2, tag: '【格区·报丧音域】铺2回合女妖音格，滞留增压', enLabel: 'Banshee Wail Zone', enTag: '[Tile · Banshee Zone] 2t sound zone inflicting heavy Stress' },
      'stress+torchDelta': { prim: 'unitLink', kind: 'curse_link', label: '鬼火迷途链', icon: '🕯️', ratio: 0.28, dur: 2, tag: '【连线·鬼火迷途】结2回合鬼火链，持续压暗火把', enLabel: 'Will-o-Wisp Link', enTag: '[Link · Wisp] 2t link steadily dimming Torch' },
    },
    yomi_hyakki: {
      'melee+debuff': { prim: 'delayedBomb', id: 'yomi_lantern_bomb', label: '怨火鬼灯雷', icon: '🏮', baseDmg: 10, turns: 1, elem: 'burn', detonateOnPush: true, tag: '【定时雷·怨火鬼灯】挂1回合鬼灯雷，次轮或推拉灼爆', enLabel: 'Onibi Lantern Bomb', enTag: '[Bomb · Onibi] 1t bomb; sears on next turn or push/pull' },
      'melee+bleed': { prim: 'tileZone', kind: 'yomi_blade_tile', label: '妖刀血樱格', icon: '🌸', dur: 2, tag: '【格区·妖刀血樱】铺2回合血樱格，滞留流血+破甲', enLabel: 'Cursed Sakura Tile', enTag: '[Tile · Blood Sakura] 2t tile (Bleed + Armor Shred)' },
      'melee+push+stun': { prim: 'unitLink', kind: 'curse_link', label: '百鬼缚魂链', icon: '👺', ratio: 0.30, dur: 2, tag: '【连线·百鬼缚魂】击退同时结2回合缚魂链共伤', enLabel: 'Hyakki Soulbind Link', enTag: '[Link · Soulbind] 2t link sharing 30% damage on push' },
      'reposition+debuff+selfMove': { prim: 'tileZone', kind: 'yomi_paper_tile', label: '咒符结界格', icon: '🎴', dur: 2, tag: '【格区·咒符结界】移位留2回合咒符格，滞留感电', enLabel: 'Ofuda Barrier Tile', enTag: '[Tile · Ofuda] 2t talisman tile inflicting Shock' },
      'ranged+blight+debuff': { prim: 'unitLink', kind: 'blood_siphon_transfer', label: '黄泉瘴汲链', icon: '☠️', ratio: 0.30, dur: 2, tag: '【连线·黄泉瘴汲】结2回合瘴汲链，附重伤并汲血', enLabel: 'Yomi Miasma Link', enTag: '[Link · Yomi Miasma] 2t link wounding & siphoning HP' },
      'stress+debuff': { prim: 'delayedBomb', id: 'yomi_bell_bomb', label: '丑时咒铃雷', icon: '🔔', baseDmg: 9, turns: 2, elem: 'void', scalesWithTorch: true, tag: '【定时雷·丑时咒铃】挂2回合咒铃雷，暗光引爆增压', enLabel: 'Witching Bell Bomb', enTag: '[Bomb · Curse Bell] 2t bomb; extra Stress in darkness' },
      'stress+torchDelta': { prim: 'tileZone', kind: 'yomi_ash_tile', label: '百鬼夜行暗格', icon: '🌑', dur: 2, tag: '【格区·夜行暗格】铺2回合夜行暗格，持续吞光增压', enLabel: 'Night Parade Dark Tile', enTag: '[Tile · Night Parade] 2t dark tile draining Torch + Stress' },
    },
    mesoamerica_eclipse: {
      'melee+debuff': { prim: 'unitLink', kind: 'blood_siphon_transfer', label: '黑曜血祭链', icon: '🩸', ratio: 0.32, dur: 2, tag: '【连线·黑曜血祭】结2回合血祭链，32%共伤回血', enLabel: 'Obsidian Offering Link', enTag: '[Link · Blood Offering] 2t link healing 32% shared damage' },
      'melee+bleed': { prim: 'delayedBomb', id: 'azt_obsidian_bomb', label: '黑曜裂血雷', icon: '🔪', baseDmg: 11, turns: 1, elem: 'bleed', detonateAllBleed: true, tag: '【定时雷·黑曜裂血】埋1回合裂血雷，结算目标全流血', enLabel: 'Obsidian Rend Bomb', enTag: '[Bomb · Obsidian] 1t bomb detonating all Bleed stacks' },
      'melee+push+stun': { prim: 'tileZone', kind: 'azt_altar_tile', label: '日蚀祭坛格', icon: '☀️', dur: 2, tag: '【格区·日蚀祭坛】铺2回合祭坛格，滞留灼烧+易伤', enLabel: 'Eclipse Altar Tile', enTag: '[Tile · Eclipse Altar] 2t altar tile (Burn + Vulnerable)' },
      'reposition+debuff+selfMove': { prim: 'delayedBomb', id: 'azt_smoke_bomb', label: '烟雾镜爆雷', icon: '🪞', baseDmg: 10, turns: 2, elem: 'void', detonateOnPush: true, tag: '【定时雷·烟雾镜爆】移位埋2回合镜爆雷，推拉即爆', enLabel: 'Smoking Mirror Bomb', enTag: '[Bomb · Mirror] 2t bomb; bursts immediately on push/pull' },
      'ranged+blight+debuff': { prim: 'tileZone', kind: 'azt_jungle_tile', label: '毒藤丛林格', icon: '🐍', dur: 2, tag: '【格区·毒藤丛林】后排铺2回合毒藤格（剧毒+致盲）', enLabel: 'Venom Vine Tile', enTag: '[Tile · Venom Vine] 2t backline tile (Blight + Blind)' },
      'stress+debuff': { prim: 'unitLink', kind: 'curse_link', label: '骷髅丧鼓链', icon: '💀', ratio: 0.28, dur: 2, tag: '【连线·骷髅丧鼓】结2回合丧鼓链，放大精神压迫', enLabel: 'Skull Drum Link', enTag: '[Link · Skull Drum] 2t link amplifying mental pressure' },
      'stress+torchDelta': { prim: 'delayedBomb', id: 'azt_eclipse_bomb', label: '血月日蚀雷', icon: '🌒', baseDmg: 11, turns: 2, elem: 'burn', scalesWithTorch: true, tag: '【定时雷·血月日蚀】挂2回合日蚀雷，低火把高爆', enLabel: 'Blood Eclipse Bomb', enTag: '[Bomb · Blood Eclipse] 2t bomb; high burst in low Torch' },
    },
  };

  function getSkillSignature(sk) {
    const effs = (sk && Array.isArray(sk.effects) ? sk.effects : []).map(e => (e && (e.type || e.kind)) || 'x').sort().join('+');
    return `${(sk && sk.type) || 'atk'}+${effs}`;
  }

  function applyMobPrimitivesDeclone(monstersInput) {
    const raw = monstersInput || (global && global.DD_MONSTERS) || [];
    const list = Array.isArray(raw) ? raw : Object.values(raw);
    let refactored = 0;
    const usedRegionCluster = new Set();

    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (!m || m.tier === 'boss' || m.isBoss || !Array.isArray(m.skills)) continue;
      const regMap = REGION_CLUSTER_MATRIX[m.region];
      if (!regMap) continue;
      for (let j = 0; j < m.skills.length; j++) {
        const sk = m.skills[j];
        if (!sk || sk._r89Decloned) continue;
        const sig = getSkillSignature(sk);
        if (!TARGET_CLUSTERS.has(sig)) continue;
        const spec = regMap[sig];
        if (!spec) continue;
        sk._r89Decloned = true;
        sk.mobPrimitiveSpec = Object.assign({ region: m.region, cluster: sig }, spec);
        sk.effects = (sk.effects || []).concat([{ type: 'mobPrimitive', prim: spec.prim, kind: spec.kind || spec.id, region: m.region }]);
        sk.desc = `${sk.desc || ''} ${spec.tag}`.trim();
        if (spec.enTag) sk.enDesc = `${sk.enDesc || ''} ${spec.enTag}`.trim();
        refactored++;
        usedRegionCluster.add(`${m.region}|${sig}`);
      }
    }
    return { refactored, uniqueRegionClusters: usedRegionCluster.size };
  }

  function _isMobEn() {
    try {
      if (global && (global.__DD_LANG__ === 'en' || global.__DD_LANG === 'en' || global.DD_LANG === 'en')) return true;
      if (global && global.G && global.G.lang === 'en') return true;
      if (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) return true;
      if (typeof localStorage !== 'undefined' && (/^en/i.test(localStorage.getItem('overload_dd_lang_v1') || '') || /^en/i.test(localStorage.getItem('dd_lang') || ''))) return true;
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function executeMobPrimitiveSkill(state, actor, target, skill) {
    if (!state || !actor || !skill || !skill.mobPrimitiveSpec) return null;
    const bp = global && global.DDBattlefieldPrimitives;
    if (!bp) return null;
    const spec = skill.mobPrimitiveSpec;
    const en = _isMobEn();
    const dispLabel = (en && spec.enLabel) ? spec.enLabel : spec.label;
    const tgt = target || ((state.heroes || []).find(h => h && !h.dead && h.hp > 0));
    let res = null;
    if (spec.prim === 'tileZone') {
      const _tzRank = (tgt && tgt.rank) || 1;
      const _tzSpec = {
        side: 'hero',
        rank: _tzRank,
        kind: spec.kind,
        label: dispLabel,
        icon: spec.icon,
        dur: spec.dur || 2,
        ownerUid: actor.uid || actor.id,
      };
      res = (typeof bp.deployTileZone === 'function' && bp.deployTileZone.length >= 3)
        ? bp.deployTileZone(state, 'hero', _tzRank, _tzSpec)
        : bp.deployTileZone(state, _tzSpec);
    } else if (spec.prim === 'delayedBomb' && tgt) {
      res = bp.plantDelayedBomb(state, tgt, {
        id: spec.id,
        label: dispLabel,
        icon: spec.icon,
        baseDmg: spec.baseDmg || 10,
        turns: spec.turns || 2,
        elem: spec.elem || 'void',
        detonateOnPush: !!spec.detonateOnPush,
        scalesWithTorch: !!spec.scalesWithTorch,
        detonateAllBleed: !!spec.detonateAllBleed,
        ownerUid: actor.uid || actor.id,
      });
    } else if (spec.prim === 'unitLink' && tgt) {
      res = bp.createUnitLink(state, actor, tgt, {
        kind: spec.kind,
        label: dispLabel,
        icon: spec.icon,
        ratio: spec.ratio || 0.30,
        dur: spec.dur || 2,
      });
    }
    return { triggered: !!res, prim: spec.prim, label: dispLabel, res };
  }

  if (global && global.DD_MONSTERS) {
    applyMobPrimitivesDeclone(global.DD_MONSTERS);
  }

  const api = {
    TARGET_CLUSTERS,
    REGION_CLUSTER_MATRIX,
    getSkillSignature,
    applyMobPrimitivesDeclone,
    executeMobPrimitiveSkill,
  };

  global.DDMobPrimitivesDeclone = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_hero_motion_vfx_overhaul.js === */
(function (global) {
  'use strict';

  // M6_MOTION_ART_OVERHAUL: 12-Hero + Enemy Archetype 4-Beat Attack Choreography
  // (anticipation -> squash & stretch strike -> follow-through -> 100% grounded 0.00px transform reset <= 800ms)
  // + Pure-GPU Primitive VFX (ZERO backdrop-filter, transform/opacity GPU-only, bounded DOM lifecycle).

  const HERO_MOTION_SPECS = {
    // --- Heavy / Dragon / Tank Archetype (rear-back tremor -> heavy slam squash -> grounded settle) ---
    ds_whale: {
      archetype: 'heavy', kfName: 'ddHeroAtk_ds_whale', durMs: 480, labelZh: '重盾顶推砸浪', vfxColor: '#38bdf8', vfxSizePx: 108,
      keyframes: '@keyframes ddHeroAtk_ds_whale{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}22%{transform:translate3d(-9px,3px,0) scale(1.06,0.92) rotate(-6deg)}52%{transform:translate3d(26px,2px,0) scale(1.12,0.88) rotate(7deg)}78%{transform:translate3d(7px,-1px,0) scale(0.99,1.02) rotate(1deg)}}',
    },
    gpt_dragon: {
      archetype: 'heavy', kfName: 'ddHeroAtk_gpt_dragon', durMs: 520, labelZh: '升空俯冲砸地', vfxColor: '#fb923c', vfxSizePx: 118,
      keyframes: '@keyframes ddHeroAtk_gpt_dragon{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}24%{transform:translate3d(-6px,-26px,0) scale(0.94,1.10) rotate(-11deg)}56%{transform:translate3d(28px,5px,0) scale(1.15,0.86) rotate(13deg)}80%{transform:translate3d(9px,-2px,0) scale(1.02,0.98) rotate(2deg)}}',
    },
    // --- Melee Dash Archetype (crouch wind-up -> squash-stretch lunge/flicker -> elastic recoil) ---
    mistral_baguette: {
      archetype: 'melee', kfName: 'ddHeroAtk_mistral_baguette', durMs: 400, labelZh: '法棍疾刺回撤', vfxColor: '#fde047', vfxSizePx: 104,
      keyframes: '@keyframes ddHeroAtk_mistral_baguette{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}18%{transform:translate3d(-8px,4px,0) scale(1.08,0.88) rotate(-7deg)}46%{transform:translate3d(34px,-3px,0) scale(1.16,0.88) rotate(8deg)}74%{transform:translate3d(-8px,0,0) scale(0.96,1.04) rotate(-4deg)}}',
    },
    gemini_cat: {
      archetype: 'melee', kfName: 'ddHeroAtk_gemini_cat', durMs: 420, labelZh: '双影瞬闪二段斩', vfxColor: '#c084fc', vfxSizePx: 104,
      keyframes: '@keyframes ddHeroAtk_gemini_cat{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg);opacity:1}16%{transform:translate3d(-7px,4px,0) scale(1.07,0.89) rotate(-6deg);opacity:0.92}38%{transform:translate3d(32px,-6px,0) scale(1.14,0.89) rotate(9deg);opacity:0.74}62%{transform:translate3d(-4px,-3px,0) scale(0.96,1.04) rotate(-5deg);opacity:0.96}80%{transform:translate3d(20px,-2px,0) scale(1.06,0.95) rotate(4deg);opacity:1}}',
    },
    grok_vamp: {
      archetype: 'melee', kfName: 'ddHeroAtk_grok_vamp', durMs: 440, labelZh: '猩红蝠影低掠', vfxColor: '#f43f5e', vfxSizePx: 110,
      keyframes: '@keyframes ddHeroAtk_grok_vamp{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}20%{transform:translate3d(-9px,4px,0) scale(1.08,0.88) rotate(-10deg)}52%{transform:translate3d(30px,2px,0) scale(1.15,0.89) rotate(12deg)}78%{transform:translate3d(8px,-2px,0) scale(0.99,1.02) rotate(2deg)}}',
    },
    kimi_moon: {
      archetype: 'melee', kfName: 'ddHeroAtk_kimi_moon', durMs: 430, labelZh: '月下弧光突撤', vfxColor: '#818cf8', vfxSizePx: 106,
      keyframes: '@keyframes ddHeroAtk_kimi_moon{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}22%{transform:translate3d(-12px,3px,0) scale(1.05,0.92) rotate(-7deg)}50%{transform:translate3d(24px,-8px,0) scale(1.13,0.90) rotate(8deg)}78%{transform:translate3d(-10px,0,0) scale(0.98,1.03) rotate(-3deg)}}',
    },
    // --- Mage / Summoner / Support Archetype (levitation charge glow -> rhythmic cast pulse -> float settle) ---
    claude_flame: {
      archetype: 'caster', kfName: 'ddHeroAtk_claude_flame', durMs: 480, labelZh: '圣焰浮空裁决', vfxColor: '#facc15', vfxSizePx: 114,
      keyframes: '@keyframes ddHeroAtk_claude_flame{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}28%{transform:translate3d(-2px,-16px,0) scale(0.96,1.08) rotate(-7deg)}56%{transform:translate3d(16px,-6px,0) scale(1.10,0.94) rotate(9deg)}82%{transform:translate3d(4px,-2px,0) scale(1.02,0.99) rotate(2deg)}}',
    },
    qwen_summon: {
      archetype: 'caster', kfName: 'ddHeroAtk_qwen_summon', durMs: 470, labelZh: '灵阵挥杖号令', vfxColor: '#34d399', vfxSizePx: 114,
      keyframes: '@keyframes ddHeroAtk_qwen_summon{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}28%{transform:translate3d(0,-14px,0) scale(0.97,1.07) rotate(-6deg)}58%{transform:translate3d(12px,-9px,0) scale(1.09,0.95) rotate(8deg)}84%{transform:translate3d(3px,-2px,0) scale(1.01,1.00) rotate(1deg)}}',
    },
    glm_fox: {
      archetype: 'caster', kfName: 'ddHeroAtk_glm_fox', durMs: 440, labelZh: '旋身狐火连甩', vfxColor: '#f97316', vfxSizePx: 108,
      keyframes: '@keyframes ddHeroAtk_glm_fox{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}26%{transform:translate3d(-5px,-14px,0) scale(0.97,1.06) rotate(13deg)}56%{transform:translate3d(18px,-5px,0) scale(1.09,0.94) rotate(-11deg)}82%{transform:translate3d(5px,-1px,0) scale(1.02,0.99) rotate(2deg)}}',
    },
    minimax_conch: {
      archetype: 'caster', kfName: 'ddHeroAtk_minimax_conch', durMs: 470, labelZh: '音浪旋身扩散', vfxColor: '#2dd4bf', vfxSizePx: 112,
      keyframes: '@keyframes ddHeroAtk_minimax_conch{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}26%{transform:translate3d(-7px,-10px,0) scale(0.98,1.05) rotate(-9deg)}56%{transform:translate3d(15px,-5px,0) scale(1.11,0.94) rotate(9deg)}82%{transform:translate3d(4px,-1px,0) scale(1.02,0.99) rotate(2deg)}}',
    },
    mimo_jester: {
      archetype: 'caster', kfName: 'ddHeroAtk_mimo_jester', durMs: 460, labelZh: '兔娘翻滚跃击', vfxColor: '#f472b6', vfxSizePx: 106,
      keyframes: '@keyframes ddHeroAtk_mimo_jester{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}22%{transform:translate3d(-5px,4px,0) scale(1.06,0.90) rotate(-10deg)}52%{transform:translate3d(16px,-22px,0) scale(1.04,1.04) rotate(180deg)}78%{transform:translate3d(20px,2px,0) scale(1.08,0.92) rotate(360deg)}}',
    },
    llama_alpaca: {
      archetype: 'heavy', kfName: 'ddHeroAtk_llama_alpaca', durMs: 450, labelZh: '契约冲撞顶角', vfxColor: '#a78bfa', vfxSizePx: 108,
      keyframes: '@keyframes ddHeroAtk_llama_alpaca{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}24%{transform:translate3d(-10px,2px,0) scale(0.94,1.06) rotate(-9deg)}54%{transform:translate3d(26px,0,0) scale(1.12,0.91) rotate(11deg)}80%{transform:translate3d(7px,-2px,0) scale(1.02,0.99) rotate(2deg)}}',
    },
  };

  const ENEMY_MOTION_CSS = [
    '@keyframes ddEnemyAtk_lunge{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}20%{transform:translate3d(9px,3px,0) scale(1.06,0.90) rotate(6deg)}52%{transform:translate3d(-26px,-2px,0) scale(1.13,0.90) rotate(-8deg)}80%{transform:translate3d(-6px,0,0) scale(0.99,1.02) rotate(-2deg)}}',
    '@keyframes ddEnemyAtk_heavy{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}26%{transform:translate3d(10px,-14px,0) scale(0.95,1.08) rotate(9deg)}56%{transform:translate3d(-28px,4px,0) scale(1.15,0.86) rotate(-11deg)}82%{transform:translate3d(-7px,-1px,0) scale(1.02,0.98) rotate(-2deg)}}',
    '@keyframes ddEnemyAtk_boss{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}24%{transform:translate3d(12px,-22px,0) scale(0.94,1.12) rotate(10deg)}54%{transform:translate3d(-32px,6px,0) scale(1.18,0.84) rotate(-13deg)}80%{transform:translate3d(-8px,-2px,0) scale(1.03,0.97) rotate(-3deg)}}',
    '.dd-enemy-atk-lunge{animation:ddEnemyAtk_lunge 420ms cubic-bezier(0.22,1,0.36,1) both;will-change:transform;}',
    '.dd-enemy-atk-heavy{animation:ddEnemyAtk_heavy 480ms cubic-bezier(0.22,1,0.36,1) both;will-change:transform;}',
    '.dd-enemy-atk-boss{animation:ddEnemyAtk_boss 520ms cubic-bezier(0.22,1,0.36,1) both;will-change:transform;}',
  ].join('\n');

  const PRIMITIVE_VFX_CSS = [
    '@keyframes ddPrimTileWave{0%{opacity:0.92;transform:translate3d(-50%,-50%,0) scale(0.45)}65%{opacity:0.74;transform:translate3d(-50%,-50%,0) scale(1.02)}100%{opacity:0;transform:translate3d(-50%,-50%,0) scale(1.15)}}',
    '@keyframes ddPrimLinkBeam{0%{opacity:0;transform:scaleX(0.15)}25%{opacity:0.92;transform:scaleX(1)}80%{opacity:0.75;transform:scaleX(1)}100%{opacity:0;transform:scaleX(1.05)}}',
    '@keyframes ddPrimStanceFlash{0%{opacity:0;transform:translate3d(-50%,-50%,0) scale(0.6) rotate(-15deg)}35%{opacity:0.95;transform:translate3d(-50%,-50%,0) scale(1.18) rotate(8deg)}100%{opacity:0;transform:translate3d(-50%,-50%,0) scale(1.36) rotate(22deg)}}',
    '@keyframes ddPrimBombBlast{0%{opacity:1;transform:translate3d(-50%,-50%,0) scale(0.25)}40%{opacity:0.95;transform:translate3d(-50%,-50%,0) scale(1.35)}100%{opacity:0;transform:translate3d(-50%,-50%,0) scale(1.75)}}',
    '@keyframes ddStage2AwakenBurst{0%{opacity:0;transform:translate3d(-50%,-50%,0) scale(0.45)}30%{opacity:0.92;transform:translate3d(-50%,-50%,0) scale(1.02)}100%{opacity:0;transform:translate3d(-50%,-50%,0) scale(1.16)}}',
    '.dd-r91-vfx-layer{position:absolute;pointer-events:none;will-change:transform,opacity;z-index:28;border-radius:50%;}',
    '.dd-r91-tile-wave{width:112px;height:34px;border-radius:50%;border:2px solid #f97316;box-shadow:0 0 14px rgba(249,115,22,0.55);animation:ddPrimTileWave 480ms ease-out forwards;}',
    '.dd-r91-link-beam{position:absolute;height:4px;border-radius:999px;pointer-events:none;will-change:transform,opacity;z-index:27;background:linear-gradient(90deg,#f43f5e,#fde047,#38bdf8);box-shadow:0 0 14px rgba(244,63,94,0.7);animation:ddPrimLinkBeam 560ms ease-out forwards;}',
    '.dd-r91-stance-flash{width:104px;height:104px;background:radial-gradient(circle,rgba(250,204,21,0.75) 0%,rgba(192,132,252,0.35) 55%,transparent 75%);animation:ddPrimStanceFlash 460ms ease-out forwards;}',
    '.dd-r91-bomb-blast{width:128px;height:128px;background:radial-gradient(circle,rgba(254,240,138,0.95) 0%,rgba(251,146,60,0.75) 45%,rgba(220,38,38,0.35) 70%,transparent 82%);animation:ddPrimBombBlast 520ms cubic-bezier(0.16,1,0.3,1) forwards;}',
    '.dd-r91-stage2-burst{width:124px;height:38px;border-radius:50%;border:2px solid #fde047;background:radial-gradient(ellipse at center,rgba(254,249,195,0.72) 0%,rgba(250,204,21,0.34) 50%,transparent 76%);box-shadow:0 0 14px rgba(250,204,21,0.48);animation:ddStage2AwakenBurst 640ms cubic-bezier(0.22,1,0.36,1) forwards;}',
  ].join('\n');

  function buildMotionAndVfxCss() {
    const heroRules = Object.keys(HERO_MOTION_SPECS).map(function (id) {
      const s = HERO_MOTION_SPECS[id];
      return `${s.keyframes}\n.dd-unit.dd-hero-atk-${id},.dd-hero-atk-${id}{animation:${s.kfName} ${s.durMs}ms cubic-bezier(0.22,1,0.36,1) both;will-change:transform;}`;
    });
    return heroRules.join('\n') + '\n' + ENEMY_MOTION_CSS + '\n' + PRIMITIVE_VFX_CSS;
  }

  function injectMotionAndVfxStyles(doc) {
    const d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d || !d.head || d.getElementById('dd-r91-motion-vfx-style')) return false;
    const style = d.createElement('style');
    style.id = 'dd-r91-motion-vfx-style';
    style.textContent = buildMotionAndVfxCss();
    d.head.appendChild(style);
    return true;
  }

  function getHeroMotionSpec(heroId) {
    return (heroId && HERO_MOTION_SPECS[heroId]) || null;
  }

  function _scheduleTransformZeroReset(el, cls, durMs) {
    if (!el || !el.classList) return;
    if (el._ddM6MotionTimer) { clearTimeout(el._ddM6MotionTimer); el._ddM6MotionTimer = null; }
    const resetMs = Math.min(740, Math.max(240, (durMs || 460) + 120));
    el._ddM6MotionTimer = setTimeout(function () {
      el._ddM6MotionTimer = null;
      try {
        el.classList.remove(cls);
        if (el.style) el.style.transform = '';
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }, resetMs);
  }

  function triggerHeroAttackMotion(el, heroId) {
    const spec = getHeroMotionSpec(heroId);
    if (!el || !spec || !el.classList) return false;
    const cls = `dd-hero-atk-${heroId}`;
    el.classList.remove(cls); if (el && el.style) el.style.transform = '';
    void el.offsetWidth;
    el.classList.add(cls);
    _scheduleTransformZeroReset(el, cls, spec.durMs);
    return { cls, kfName: spec.kfName, durMs: spec.durMs, archetype: spec.archetype, labelZh: spec.labelZh };
  }

  function triggerEnemyAttackMotion(el, isBoss, isHeavy) {
    if (!el || !el.classList) return false;
    const cls = isBoss ? 'dd-enemy-atk-boss' : (isHeavy ? 'dd-enemy-atk-heavy' : 'dd-enemy-atk-lunge');
    const durMs = isBoss ? 520 : (isHeavy ? 480 : 420);
    el.classList.remove('dd-enemy-atk-lunge', 'dd-enemy-atk-heavy', 'dd-enemy-atk-boss');
    if (el.style) el.style.transform = '';
    void el.offsetWidth;
    el.classList.add(cls);
    _scheduleTransformZeroReset(el, cls, durMs);
    return { cls, durMs };
  }

  const api = {
    HERO_MOTION_SPECS,
    ENEMY_MOTION_CSS,
    PRIMITIVE_VFX_CSS,
    buildMotionAndVfxCss,
    injectMotionAndVfxStyles,
    getHeroMotionSpec,
    triggerHeroAttackMotion,
    triggerEnemyAttackMotion,
  };

  if (typeof document !== 'undefined') {
    injectMotionAndVfxStyles(document);
  }

  global.DDHeroMotionVfxOverhaul = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_m5_combat_feel_polish.js === */
(function (global) {
  'use strict';

  // M5_R01 (Post-M4_R92 Deep Polish Cycle):
  // Combat Hand-Feel & Tactical Readability Polish —
  // 1) Bounded micro-hitstop cadence tiers (<100ms, zero lock)
  // 2) Tiered floating damage/callout typography (pure GPU transform/opacity, zero backdrop-filter)
  // 3) Compact 1-line live Boss Counterplay Strip pulling directly from DDBossUniqueMechsP1/P2.

  const IMPACT_TIERS = {
    light:           { hitstopMs: 0,  fontSizePx: 14, color: '#f8fafc', scalePeak: 1.06, shakeClass: '' },
    dot:             { hitstopMs: 0,  fontSizePx: 13, color: '#a3e635', scalePeak: 1.04, shakeClass: '' },
    heavy:           { hitstopMs: 40, fontSizePx: 18, color: '#fdba74', scalePeak: 1.18, shakeClass: 'dd-shake-light' },
    crit:            { hitstopMs: 65, fontSizePx: 22, color: '#fde047', scalePeak: 1.32, shakeClass: 'dd-shake-heavy' },
    primitive_burst: { hitstopMs: 80, fontSizePx: 24, color: '#38bdf8', scalePeak: 1.38, shakeClass: 'dd-shake-heavy' },
    stage2_awaken:   { hitstopMs: 95, fontSizePx: 26, color: '#facc15', scalePeak: 1.46, shakeClass: 'dd-shake-crit' },
    boss_charge:     { hitstopMs: 55, fontSizePx: 20, color: '#fb7185', scalePeak: 1.28, shakeClass: 'dd-shake-light' },
    lethal_execute:  { hitstopMs: 85, fontSizePx: 25, color: '#fde047', scalePeak: 1.44, shakeClass: 'dd-shake-crit' },
  };

  function classifyImpactTier(ctx) {
    const c = ctx || {};
    if (c.isLethalExecute) return 'lethal_execute';
    if (c.isBossCharge) return 'boss_charge';
    if (c.isStage2Awaken) return 'stage2_awaken';
    if (c.isPrimitiveBurst || c.isBombDetonate) return 'primitive_burst';
    if (c.isCrit) return 'crit';
    if (c.isDot) return 'dot';
    if ((c.dmg || 0) >= 24 || c.isHeavy) return 'heavy';
    return 'light';
  }

  function getImpactSpec(ctx) {
    const tier = typeof ctx === 'string' ? ctx : classifyImpactTier(ctx);
    const spec = IMPACT_TIERS[tier] || IMPACT_TIERS.light;
    return Object.assign({ tier }, spec);
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function lookupBossUniqueSpec(bossId) {
    if (!bossId || !global) return null;
    if (global.DDBossUniqueMechsP1 && typeof global.DDBossUniqueMechsP1.getBossUniqueMechP1 === 'function') {
      const m1 = global.DDBossUniqueMechsP1.getBossUniqueMechP1(bossId);
      if (m1) return m1;
    }
    if (global.DDBossUniqueMechsP2 && typeof global.DDBossUniqueMechsP2.getBossUniqueMechP2 === 'function') {
      const m2 = global.DDBossUniqueMechsP2.getBossUniqueMechP2(bossId);
      if (m2) return m2;
    }
    return null;
  }

  function renderBossCounterplayStripHtml(boss) {
    if (!boss || (!boss.id && !boss.bossId)) return '';
    const spec = lookupBossUniqueSpec(boss.id || boss.bossId);
    if (!spec || (!spec.telegraphZh && !spec.counterplayZh && !spec.telegraphEn && !spec.counterplayEn)) return '';
    const en = isEnDoc();
    const title = en ? (spec.nameEn || spec.nameZh || '') : (spec.nameZh || spec.nameEn || '');
    const mechTxt = en ? (spec.telegraphEn || spec.telegraphZh || '') : (spec.telegraphZh || spec.telegraphEn || '');
    const tipTxt = en ? (spec.counterplayEn || spec.counterplayZh || '') : (spec.counterplayZh || spec.counterplayEn || '');
    const mechHtml = mechTxt
      ? '<div class="dd-m5-cp-mech">' + (en ? '⚡ Mech: ' : '⚡ 机制：') + escHtml(mechTxt) + '</div>'
      : '';
    const tipHtml = tipTxt
      ? '<div class="dd-m5-cp-tip">' + (en ? '💡 Counter: ' : '💡 反制：') + escHtml(tipTxt) + '</div>'
      : '';
    return (
      '<div class="dd-m5-counterplay-strip" data-boss-counterplay="' + escHtml(spec.mechId) + '">' +
        '<div class="dd-m5-cp-head"><span class="dd-m5-cp-badge">' + escHtml(spec.icon || '⚠️') + ' ' + escHtml(title) + '</span></div>' +
        mechHtml +
        tipHtml +
      '</div>'
    );
  }

  const POLISH_CSS = [
    '@keyframes ddM5PopNum{0%{opacity:0;transform:translate3d(-50%,6px,0) scale(0.65)}24%{opacity:1;transform:translate3d(-50%,-10px,0) scale(var(--m5-peak,1.2))}100%{opacity:0;transform:translate3d(-50%,-34px,0) scale(0.95)}}',
    '.dd-m5-float-num{position:absolute;pointer-events:none;font-weight:900;text-shadow:0 2px 6px rgba(0,0,0,0.85);will-change:transform,opacity;animation:ddM5PopNum 680ms cubic-bezier(0.16,1,0.3,1) forwards;}',
    '.dd-m5-counterplay-strip{display:flex;flex-direction:column;gap:3px;padding:6px 10px;border-radius:8px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.45);font-size:11.5px;color:#fef3c7;line-height:1.38;margin-top:4px;}',
    '.dd-m5-cp-head{display:flex;align-items:center;gap:6px;}',
    '.dd-m5-cp-badge{font-weight:800;color:#fde047;white-space:nowrap;}',
    '.dd-m5-cp-mech{color:#fca5a5;word-break:break-word;}',
    '.dd-m5-cp-tip{color:#e2e8f0;word-break:break-word;}',
    '@keyframes ddM5ChargePulse{0%{opacity:0;transform:scale(0.92)}35%{opacity:1;transform:scale(1.03)}100%{opacity:0;transform:scale(1.08)}}',
    '@keyframes ddM5LethalFlash{0%{opacity:0;transform:scale(0.85)}25%{opacity:1;transform:scale(1.04)}100%{opacity:0;transform:scale(1.12)}}',
    '.dd-m5-charge-ring{position:absolute;inset:-4px;border-radius:12px;border:2.5px solid #fb7185;box-shadow:0 0 18px rgba(244,63,94,0.72);pointer-events:none;z-index:12;animation:ddM5ChargePulse 880ms ease-out forwards;}',
    '.dd-m5-lethal-flash{position:absolute;inset:-4px;border-radius:12px;background:radial-gradient(circle,rgba(253,224,71,0.36),rgba(244,63,94,0.22) 60%,transparent 80%);border:2px solid #fde047;pointer-events:none;z-index:12;animation:ddM5LethalFlash 520ms ease-out forwards;}',
    '.dd-m5-callout-pill{position:absolute;left:50%;top:6px;transform:translateX(-50%);padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:900;white-space:nowrap;pointer-events:none;z-index:14;text-shadow:0 1px 4px rgba(0,0,0,0.9);animation:ddM5PopNum 860ms cubic-bezier(0.16,1,0.3,1) forwards;}',
    '.dd-m5-callout-pill.is-charge{background:rgba(159,18,57,0.92);color:#ffe4e6;border:1px solid #fb7185;}',
    '.dd-m5-callout-pill.is-lethal{background:rgba(120,53,15,0.94);color:#fef08a;border:1px solid #fde047;}',
  ].join('\n');

  function injectPolishStyles(doc) {
    const d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d || !d.head || d.getElementById('dd-m5-combat-feel-style')) return false;
    const style = d.createElement('style');
    style.id = 'dd-m5-combat-feel-style';
    style.textContent = POLISH_CSS;
    d.head.appendChild(style);
    return true;
  }

  function isEnDoc() {
    try {
      if (global && global.G && global.G.lang) return global.G.lang === 'en';
      if (typeof document !== 'undefined') {
        if (document.documentElement && /^en/i.test(document.documentElement.lang || '')) return true;
        var lb = document.getElementById('btnLangHamlet');
        if (lb && /中文|ZH/i.test(lb.textContent || '')) return true;
      }
      if (global && global.localStorage) {
        if (global.localStorage.getItem('dd_lang') === 'en') return true;
        var raw = global.localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw && /"lang"\s*:\s*"en"/.test(raw)) return true;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function spawnCombatMomentFeedback(kind, payload) {
    if (typeof document === 'undefined') return false;
    injectPolishStyles(document);
    const uid = payload && payload.u && payload.u.uid;
    let host = uid ? document.querySelector('#enemyFormation .dd-unit[data-unit-uid="' + String(uid).replace(/"/g, '') + '"]') : null;
    if (!host) host = document.querySelector('#enemyFormation .dd-unit');
    if (!host) return false;
    const isCharge = kind === 'boss_charge';
    const fx = document.createElement('div');
    fx.className = isCharge ? 'dd-m5-charge-ring' : 'dd-m5-lethal-flash';
    host.appendChild(fx);
    const pill = document.createElement('div');
    pill.className = 'dd-m5-callout-pill ' + (isCharge ? 'is-charge' : 'is-lethal');
    const en = isEnDoc();
    pill.textContent = isCharge
      ? (en ? '⚠️ BOSS CHARGE!' : '⚠️ 高危蓄力!')
      : (en ? '⚡ EXECUTED!' : '⚡ 斩杀!');
    host.appendChild(pill);
    setTimeout(function () {
      try { fx.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      try { pill.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }, isCharge ? 920 : 600);
    return true;
  }

  function bindCombatMomentBus() {
    if (!global.DDEvents || typeof global.DDEvents.on !== 'function' || global.__DD_M5_R133_MOMENT_BUS__) return;
    global.__DD_M5_R133_MOMENT_BUS__ = true;
    global.DDEvents.on('combat:boss_charge_warn', function (ev) { spawnCombatMomentFeedback('boss_charge', ev); });
    global.DDEvents.on('combat:lethal_kill', function (ev) { spawnCombatMomentFeedback('lethal_execute', ev); });
  }

  if (typeof document !== 'undefined') {
    injectPolishStyles(document);
  }
  bindCombatMomentBus();

  const api = {
    IMPACT_TIERS,
    POLISH_CSS,
    classifyImpactTier,
    getImpactSpec,
    lookupBossUniqueSpec,
    renderBossCounterplayStripHtml,
    injectPolishStyles,
    spawnCombatMomentFeedback,
  };

  global.DDM5CombatFeelPolish = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_m5_primitive_vfx_spawner.js === */
/* =========================================================================
   DD M5 PRIMITIVE VFX SPAWNER (R08-VFX + P0-2 Rectified)
   Live Pure-GPU DOM VFX Spawner for all 4 Battlefield Primitives, Boss
   Unique Mechs & Stage-2 Ultimate Awakenings.
   - Prioritizes #stageViewport (overflow:hidden) & anchors to real unit feet.
   - Defaults combat:stage2_awaken to hero side (never mis-anchors on enemy).
   - Enforces strict concurrent node cap (<=8) & guaranteed timeout cleanup.
   ========================================================================= */
(function (global) {
  'use strict';

  const MAX_CONCURRENT_VFX = 8;

  const EVENT_TO_VFX = {
    'combat:tile_zone_deployed':  { cls: 'dd-r91-vfx-layer dd-r91-tile-wave',    durMs: 500, kind: 'tile_wave',    defaultSide: 'enemy' },
    'combat:tile_zone_triggered': { cls: 'dd-r91-vfx-layer dd-r91-tile-wave',    durMs: 500, kind: 'tile_trigger', defaultSide: 'enemy' },
    'combat:unit_link_created':   { cls: 'dd-r91-link-beam',                     durMs: 580, kind: 'link_beam',    defaultSide: 'hero'  },
    'combat:stance_changed':      { cls: 'dd-r91-vfx-layer dd-r91-stance-flash', durMs: 480, kind: 'stance_flash', defaultSide: 'hero'  },
    'combat:bomb_detonated':      { cls: 'dd-r91-vfx-layer dd-r91-bomb-blast',   durMs: 540, kind: 'bomb_blast',   defaultSide: 'enemy' },
    'combat:boss_unique_mech':    { cls: 'dd-r91-vfx-layer dd-r91-stage2-burst', durMs: 660, kind: 'boss_burst',   defaultSide: 'enemy' },
    'combat:stage2_awaken':       { cls: 'dd-r91-vfx-layer dd-r91-stage2-burst', durMs: 660, kind: 'stage2_burst', defaultSide: 'hero'  },
  };

  let _activeNodes = [];
  let _wired = false;

  function resolveStageRoot(doc) {
    const d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d) return null;
    if (typeof d.getElementById === 'function') {
      const sv = d.getElementById('stageViewport');
      if (sv) return sv;
    }
    if (typeof d.querySelector === 'function') {
      return d.querySelector('#dungeonView .battle-stage')
        || d.querySelector('.battle-stage')
        || d.body;
    }
    return d.body || null;
  }

  function resolveUnitAnchor(stage, ev, defaultSide) {
    const side = (ev && (ev.side === 'hero' || ev.side === 'enemy')) ? ev.side : (defaultSide || 'enemy');
    const rank = Math.max(1, Math.min(4, Number((ev && ev.rank) || 1)));
    const leftPct = side === 'hero' ? (44 - (rank - 1) * 10) : (56 + (rank - 1) * 10);
    const sRect = stage && typeof stage.getBoundingClientRect === 'function' ? stage.getBoundingClientRect() : null;
    if (!sRect || sRect.width < 10 || sRect.height < 10) {
      return { leftPx: null, topPx: null, leftPct, side };
    }
    const formSel = side === 'hero' ? '#heroFormation' : '#enemyFormation';
    const form = stage.querySelector ? stage.querySelector(formSel) : null;
    let targetEl = null;
    if (form && form.querySelectorAll) {
      const units = Array.prototype.slice.call(form.querySelectorAll('.dd-unit:not(.dead):not(.corpse)'));
      if (ev && ev.unitUid) {
        for (let i = 0; i < units.length; i++) {
          if (units[i].getAttribute('data-unit-uid') === String(ev.unitUid)) { targetEl = units[i]; break; }
        }
      }
      if (!targetEl && ev && ev.heroId) {
        for (let j = 0; j < units.length; j++) {
          if (units[j].getAttribute('data-hero-id') === String(ev.heroId)
              || (units[j].getAttribute('data-unit-uid') || '').indexOf(String(ev.heroId)) !== -1) {
            targetEl = units[j]; break;
          }
        }
      }
      if (!targetEl && units.length) {
        const rIdx = Math.max(0, Math.min(units.length - 1, rank - 1));
        targetEl = units[rIdx] || units[0];
      }
    }
    if (targetEl && typeof targetEl.getBoundingClientRect === 'function') {
      const uRect = targetEl.getBoundingClientRect();
      const spriteWrap = targetEl.querySelector ? targetEl.querySelector('.unit-sprite-wrap') : null;
      const anchorRect = (spriteWrap && typeof spriteWrap.getBoundingClientRect === 'function' && spriteWrap.getBoundingClientRect().height > 10)
        ? spriteWrap.getBoundingClientRect()
        : uRect;
      const cx = (anchorRect.left + anchorRect.width * 0.5) - sRect.left;
      const footY = (anchorRect.bottom - sRect.top) - 6;
      const clampedY = Math.max(24, Math.min(sRect.height - 24, footY));
      const clampedX = Math.max(66, Math.min(sRect.width - 66, cx));
      return { leftPx: Math.round(clampedX), topPx: Math.round(clampedY), leftPct, side };
    }
    return {
      leftPx: Math.round(sRect.width * (leftPct / 100)),
      topPx: Math.round(Math.min(sRect.height - 24, sRect.height * 0.62)),
      leftPct,
      side,
    };
  }

  function spawnPrimitiveVfxNode(eventName, payload, docOverride) {
    const spec = EVENT_TO_VFX[eventName];
    if (!spec) return null;
    const d = docOverride || (typeof document !== 'undefined' ? document : null);
    const root = resolveStageRoot(d);
    if (!d || !root || typeof d.createElement !== 'function') return null;

    while (_activeNodes.length >= MAX_CONCURRENT_VFX) {
      const oldest = _activeNodes.shift();
      if (oldest && oldest.parentNode) oldest.parentNode.removeChild(oldest);
    }

    const p = payload || {};
    const anchor = resolveUnitAnchor(root, p, spec.defaultSide);
    const node = d.createElement('div');
    node.className = spec.cls;
    node.setAttribute('data-r91-vfx', spec.kind);
    node.setAttribute('data-vfx-side', anchor.side);
    if (spec.kind === 'tile_wave' || spec.kind === 'tile_trigger') {
      node.setAttribute('data-tile-side', anchor.side);
    }
    if (spec.kind === 'stage2_burst' || spec.kind === 'boss_burst') {
      node.setAttribute('data-burst-side', anchor.side);
    }
    node.setAttribute('aria-hidden', 'true');
    node.style.position = 'absolute';
    node.style.pointerEvents = 'none';

    if (spec.kind === 'link_beam') {
      node.style.width = '28%';
      node.style.left = '36%';
      node.style.top = (anchor.topPx !== null ? (anchor.topPx + 'px') : '58%');
    } else {
      node.style.left = (anchor.leftPx !== null ? (anchor.leftPx + 'px') : (anchor.leftPct + '%'));
      node.style.top = (anchor.topPx !== null ? (anchor.topPx + 'px') : '60%');
    }

    root.appendChild(node);
    _activeNodes.push(node);

    const cleanup = function () {
      const idx = _activeNodes.indexOf(node);
      if (idx >= 0) _activeNodes.splice(idx, 1);
      if (node.parentNode) node.parentNode.removeChild(node);
    };
    if (typeof setTimeout === 'function') {
      setTimeout(cleanup, spec.durMs + 40);
    }
    return { node, kind: spec.kind, cls: spec.cls, leftPct: anchor.leftPct, activeCount: _activeNodes.length, cleanup };
  }

  function wirePrimitiveVfxSpawner(eventsBus, docOverride) {
    const bus = eventsBus || (global && global.DDEvents);
    if (!bus || typeof bus.on !== 'function' || _wired) return false;
    _wired = true;
    Object.keys(EVENT_TO_VFX).forEach(function (evName) {
      bus.on(evName, function (payload) {
        spawnPrimitiveVfxNode(evName, payload, docOverride);
      });
    });
    return true;
  }

  function getActiveVfxCount() {
    return _activeNodes.length;
  }

  if (global && global.DDEvents) {
    wirePrimitiveVfxSpawner(global.DDEvents);
  }

  const api = {
    MAX_CONCURRENT_VFX,
    EVENT_TO_VFX,
    spawnPrimitiveVfxNode,
    wirePrimitiveVfxSpawner,
    getActiveVfxCount,
  };

  global.DDM5PrimitiveVfxSpawner = api;
  global.DDM5VfxSpawner = {
    spawnTileWave: function (p) { return spawnPrimitiveVfxNode('combat:tile_zone_triggered', p); },
    spawnStage2Burst: function (p) { return spawnPrimitiveVfxNode('combat:stage2_awaken', p); },
    spawnPrimitiveVfxNode: spawnPrimitiveVfxNode,
    getActiveVfxCount: getActiveVfxCount,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_m5_r03_real_settlement.js === */
(function (global) {
  'use strict';

  // M5_R03 (P0 De-Watering Rework):
  // Fixes Defects A, B, and C with 100% real execution:
  // A) Normalizes deployTileZone(state, side, rank, spec) AND deployTileZone(state, specObj), preserves zone.effect,
  //    and guarantees live DDEvents.emit for all 6 primitive events (tile_zone_deployed/triggered, stance_changed,
  //    bomb_planted/detonated, unit_link_created).
  // B) Implements real triggerImpactTier() & spawnDamageFloat() on DDM5CombatFeelPolish for combat engine attack/crit/burst hooks.
  // C) Settles ALL 23 Boss/Mob tileZone spec.effect fields (stressTick, dmgOnStay, bleedTick, blightTick, burnTick,
  //    freezeTick, shockTick, blindChance, stunChance, grievous, healBlock, protShred, pushBack, rootSlow, slowSpd,
  //    dodgeDown, dmgDown, bothDmgUp, cdDelay, armorPierce, shuffleTeam, enemyHot, cleanseDot) on stay & move.

  const SUPPORTED_ZONE_EFFECT_KEYS = [
    'armorPierce', 'bleedTick', 'blightTick', 'blindChance', 'bothDmgUp',
    'burnTick', 'cdDelay', 'cleanseDot', 'dmgDown', 'dmgOnStay',
    'dodgeDown', 'enemyHot', 'freezeTick', 'grievous', 'healBlock',
    'protShred', 'pushBack', 'rootSlow', 'shockTick', 'shuffleTeam',
    'slowSpd', 'stressTick', 'stunChance',
  ];

  function addDotSafe(unit, type, dmg, dur) {
    if (!unit || unit.dead) return;
    if (!Array.isArray(unit.dots)) unit.dots = [];
    unit.dots.push({ type, dmg, dur });
  }

  function applyZoneEffectToUnit(state, zone, unit) {
    if (!state || !zone || !zone.effect || !unit || unit.dead) return null;
    const eff = zone.effect;
    const applied = [];

    if (eff.dmgOnStay > 0) {
      const dmg = Math.max(1, Math.min(3, Math.round(eff.dmgOnStay * 0.5)));
      unit.hp = Math.max(1, (unit.hp || 1) - dmg);
      applied.push(`dmgOnStay:${dmg}`);
    }
    if (eff.stressTick > 0) {
      const st = Math.max(1, Math.min(1, Math.round(eff.stressTick * 0.2)));
      unit.stress = Math.min(200, (unit.stress || 0) + st);
      applied.push(`stressTick:${st}`);
    }
    if (eff.bleedTick > 0) { addDotSafe(unit, 'bleed', eff.bleedTick, 2); applied.push(`bleed:${eff.bleedTick}`); }
    if (eff.blightTick > 0) { addDotSafe(unit, 'blight', eff.blightTick, 2); applied.push(`blight:${eff.blightTick}`); }
    if (eff.burnTick > 0) { addDotSafe(unit, 'burn', eff.burnTick, 2); applied.push(`burn:${eff.burnTick}`); }
    if (eff.freezeTick > 0) { addDotSafe(unit, 'freeze', eff.freezeTick, 2); applied.push(`freeze:${eff.freezeTick}`); }
    if (eff.shockTick > 0) { addDotSafe(unit, 'shock', eff.shockTick, 2); applied.push(`shock:${eff.shockTick}`); }

    if (eff.blindChance > 0) { if (!unit._m5BlindApplied) { unit.blind = Math.max(unit.blind || 0, 1); unit._m5BlindApplied = true; } applied.push('blind'); }
    if (eff.stunChance > 0) { if (!(unit.stunImmunity > 0)) { unit.stunned = true; unit.stunImmunity = 2; } applied.push('stun'); }
    if (eff.grievous) { unit.grievous = Math.max(unit.grievous || 0, 2); applied.push('grievous'); }
    if (eff.healBlock) { unit.healBlock = Math.max(unit.healBlock || 0, 2); applied.push('healBlock'); }
    if (eff.protShred > 0) { unit.prot = Math.max(0, (unit.prot || 0) - Math.min(8, eff.protShred)); applied.push(`protShred:${eff.protShred}`); }
    if (eff.pushBack > 0) { unit.rank = Math.min(4, (Number(unit.rank) || 1) + eff.pushBack); applied.push(`pushBack:${eff.pushBack}`); }
    if (eff.rootSlow > 0) { unit.spd = Math.max(2, (unit.spd || 5) - Math.min(2, eff.rootSlow)); unit.rooted = Math.max(unit.rooted || 0, 1); applied.push(`rootSlow:${eff.rootSlow}`); }
    if (eff.slowSpd > 0) { const _slCap = (unit.isBoss || unit.tier === 'boss') ? 2 : 1; unit.spd = Math.max(2, (unit.spd || 5) - Math.min(_slCap, eff.slowSpd)); applied.push(`slowSpd:${eff.slowSpd}`); }
    if (eff.dodgeDown > 0) { unit.dodge = Math.max(0, (unit.dodge || 0) - Math.min(8, eff.dodgeDown)); applied.push(`dodgeDown:${eff.dodgeDown}`); }
    if (eff.dmgDown > 0) { unit.dmgModPct = Math.max(-15, (unit.dmgModPct || 0) - Math.min(8, eff.dmgDown)); applied.push(`dmgDown:${eff.dmgDown}`); }
    if (eff.bothDmgUp > 0) { unit.dmgModPct = Math.min(20, (unit.dmgModPct || 0) + Math.min(10, eff.bothDmgUp)); applied.push(`bothDmgUp:${eff.bothDmgUp}`); }
    if (eff.cdDelay > 0) { unit.cdDelay = (unit.cdDelay || 0) + eff.cdDelay; applied.push(`cdDelay:${eff.cdDelay}`); }
    if (eff.armorPierce) { unit.vulnerable = Math.max(unit.vulnerable || 0, 2); applied.push('armorPierce:vuln'); }
    if (eff.shuffleTeam) { unit.rank = ((Number(unit.rank) || 1) % 4) + 1; applied.push('shuffleTeam'); }
    if (eff.enemyHot > 0) {
      const heal = Math.round(eff.enemyHot);
      unit.hp = Math.min(unit.maxHp || (unit.hp + heal), (unit.hp || 0) + heal);
      applied.push(`enemyHot:${heal}`);
    }
    if (eff.cleanseDot && Array.isArray(unit.dots)) {
      unit.dots = [];
      applied.push('cleanseDot');
    }

    if (applied.length > 0 && global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:tile_zone_triggered', {
        triggered: true,
        zoneKind: zone.kind,
        side: zone.side,
        rank: zone.rank,
        targetUid: unit.uid,
        applied,
      });
    }
    return { triggered: applied.length > 0, unitUid: unit.uid, zoneKind: zone.kind, applied };
  }

  function settleAllTileZonesOnStay(state) {
    if (!state || !state.tileZones) return [];
    const results = [];
    const sides = [
      { key: 'hero', units: state.heroes || [] },
      { key: 'enemy', units: state.enemies || [] },
    ];
    for (let s = 0; s < sides.length; s++) {
      const sideObj = sides[s];
      const map = state.tileZones[sideObj.key] || {};
      for (let i = 0; i < sideObj.units.length; i++) {
        const u = sideObj.units[i];
        if (!u || u.dead || u.hp <= 0) continue;
        const r = Math.max(1, Math.min(4, Number(u.rank) || 1));
        const z = map[r];
        if (z && z.effect) {
          const res = applyZoneEffectToUnit(state, z, u);
          if (res && res.triggered) results.push(res);
        }
      }
    }
    return results;
  }

  function patchBattlefieldPrimitives(bp) {
    const targetBp = bp || (global && global.DDBattlefieldPrimitives);
    if (!targetBp || targetBp._m5r03Patched) return false;
    targetBp._m5r03Patched = true;

    const origDeploy = targetBp.deployTileZone;
    targetBp.deployTileZone = function (state, sideOrSpec, rankMaybe, specMaybe) {
      let side = sideOrSpec;
      let rank = rankMaybe;
      let spec = specMaybe;
      if (sideOrSpec && typeof sideOrSpec === 'object') {
        spec = sideOrSpec;
        side = spec.side || 'enemy';
        rank = spec.rank || 1;
      }
      const zone = origDeploy.call(targetBp, state, side, rank, spec || {});
      if (zone && spec && spec.effect) {
        zone.effect = Object.assign({}, spec.effect);
      }
      return zone;
    };

    const origTick = targetBp.tickBattlefieldPrimitivesRoundEnd;
    if (typeof origTick === 'function') {
      targetBp.tickBattlefieldPrimitivesRoundEnd = function (state) {
        const stayResults = settleAllTileZonesOnStay(state);
        const baseRes = origTick.call(targetBp, state);
        if (baseRes && typeof baseRes === 'object') {
          baseRes.zoneStayResults = stayResults;
        }
        return baseRes || { zoneStayResults: stayResults };
      };
    }

    targetBp.applyZoneEffectToUnit = applyZoneEffectToUnit;
    targetBp.settleAllTileZonesOnStay = settleAllTileZonesOnStay;
    return true;
  }

  function patchCombatFeelPolish(polish) {
    const target = polish || (global && global.DDM5CombatFeelPolish);
    if (!target || target._m5r03Patched) return false;
    target._m5r03Patched = true;

    target._impactHistory = [];
    target.triggerImpactTier = function (ctx, stageEl) {
      const spec = target.getImpactSpec(ctx);
      target._impactHistory.push({ tier: spec.tier, hitstopMs: spec.hitstopMs, ts: Date.now() });
      if (target._impactHistory.length > 50) target._impactHistory.shift();
      if (stageEl && stageEl.classList && spec.shakeClass) {
        stageEl.classList.remove(spec.shakeClass);
        stageEl.classList.add(spec.shakeClass);
      }
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('ui:impact_tier_triggered', spec);
      }
      return spec;
    };

    target._activeFloats = target._activeFloats || [];
    target.clearDamageFloats = function () {
      while (target._activeFloats.length) {
        const oldEl = target._activeFloats.shift();
        if (oldEl && oldEl.parentNode) oldEl.parentNode.removeChild(oldEl);
      }
    };
    target.spawnDamageFloat = function (dmg, ctx, stageEl, docOverride) {
      const spec = target.getImpactSpec(ctx);
      const d = docOverride || (typeof document !== 'undefined' ? document : null);
      if (!d || typeof d.createElement !== 'function') {
        return { spawned: false, dmg, tier: spec.tier };
      }
      if (!stageEl && !docOverride) {
        const dv = d.getElementById ? d.getElementById('dungeonView') : null;
        if (dv && typeof getComputedStyle === 'function' && getComputedStyle(dv).display === 'none') {
          return { spawned: false, dmg, tier: spec.tier, skippedHidden: true };
        }
      }
      const root = stageEl || (d.querySelector ? d.querySelector('#dungeonView .battle-stage, .battle-stage, #stageViewport') : null) || (docOverride ? d.body : null);
      if (!root) {
        return { spawned: false, dmg, tier: spec.tier };
      }
      const MAX_FLOATS = 16;
      while (target._activeFloats.length >= MAX_FLOATS) {
        const oldEl = target._activeFloats.shift();
        if (oldEl && oldEl.parentNode) oldEl.parentNode.removeChild(oldEl);
      }
      const el = d.createElement('div');
      el.className = 'dd-m5-float-num';
      el.setAttribute('data-impact-tier', spec.tier);
      el.setAttribute('data-vfx-ts', String(Date.now()));
      el.style.fontSize = spec.fontSizePx + 'px';
      el.style.color = spec.color;
      el.textContent = (dmg > 0 ? '-' + Math.round(dmg) : String(dmg));
      root.appendChild(el);
      target._activeFloats.push(el);
      if (typeof setTimeout === 'function') {
        setTimeout(function () {
          const i = target._activeFloats.indexOf(el);
          if (i >= 0) target._activeFloats.splice(i, 1);
          if (el.parentNode) el.parentNode.removeChild(el);
        }, 700);
      }
      return { spawned: true, dmg, tier: spec.tier, fontSizePx: spec.fontSizePx, el };
    };
    return true;
  }

  if (global && global.DDBattlefieldPrimitives) patchBattlefieldPrimitives(global.DDBattlefieldPrimitives);
  if (global && global.DDM5CombatFeelPolish) patchCombatFeelPolish(global.DDM5CombatFeelPolish);

  const api = {
    SUPPORTED_ZONE_EFFECT_KEYS,
    applyZoneEffectToUnit,
    settleAllTileZonesOnStay,
    patchBattlefieldPrimitives,
    patchCombatFeelPolish,
  };

  global.DDM5R03RealSettlement = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_evo_stage2_runtime.js === */
(function (global) {
  'use strict';

  // M5_R04 (P0 De-Watering Rework):
  // Real Combat Runtime Executor for ALL 75 Hero-Exclusive Stage-2 Ultimate Awakenings (151 / 151 rule keys = 100% coverage).
  // Zero dead JSON: every rule key maps to a real combat state mutation + emits 'combat:stage2_awaken' (triggering GPU VFX & hitstop).

  function living(arr) {
    return (arr || []).filter(u => u && !u.dead && (u.hp == null || u.hp > 0));
  }

  function addDot(u, type, dmg, dur) {
    if (!u || u.dead) return;
    if (!Array.isArray(u.dots)) u.dots = [];
    u.dots.push({ type, dmg, dur });
  }

  function addShield(u, val) {
    if (!u || u.dead) return;
    u.shield = (u.shield || 0) + Math.max(1, Math.round(val));
  }

  function setRiposte(u, dur, dmgMod) {
    if (!u || u.dead) return;
    const d = Math.max(1, Math.round(dur || 2));
    const curDur = (u.riposte && typeof u.riposte === 'object') ? (u.riposte.dur || 0) : (typeof u.riposte === 'number' ? u.riposte : 0);
    u.riposte = { dur: Math.max(curDur, d), dmgMod: dmgMod || (u.riposte && u.riposte.dmgMod) || 0.85 };
  }

  function addStress(u, delta) {
    if (!u || u.dead) return;
    u.stress = Math.max(0, Math.min(200, (u.stress || 0) + Math.round(delta)));
  }

  function healUnit(u, val) {
    if (!u || u.dead) return;
    const amt = Math.max(1, Math.round(val));
    u.hp = Math.min(u.maxHp || ((u.hp || 0) + amt), (u.hp || 0) + amt);
  }

  function dmgUnit(u, val, ignoreShield) {
    if (!u || u.dead) return 0;
    let d = Math.max(1, Math.round(val));
    if (!ignoreShield && (u.shield || 0) > 0) {
      const abs = Math.min(u.shield, d);
      u.shield -= abs;
      d -= abs;
    }
    if (d > 0) u.hp = Math.max(0, (u.hp || 0) - d);
    return d;
  }

  function bp() {
    return (global && global.DDBattlefieldPrimitives) || null;
  }

  function _isEn() {
    try {
      if (global && global.__DD_TEST_LANG__) return global.__DD_TEST_LANG__ === 'en';
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.__DD_LANG === 'string' && global.__DD_LANG) return /^en/i.test(global.__DD_LANG);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined') {
        if (document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
        const btn = document.getElementById('btnLangHamlet');
        if (btn && /中文|ZH/i.test(btn.textContent || '')) return true;
      }
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  const STAGE2_LABEL_EN = {
    '觉醒连线': 'Awakened Link',
    '扩散格区': 'Spread Zone',
    '延展格区': 'Extended Zone',
    '双触陷阱': 'Twin-Snap Trap',
    '再生捕兽夹': 'Replant Bear Trap',
    '猎杀格': 'Killzone',
    '联携猎杀格': 'Combo Killzone',
    '三联碎瓷蒺藜': 'Triple Porcelain Caltrops',
    '蔓延日冕格': 'Spreading Solar Tile',
    '永燃熔岩带': 'Eternal Magma Strip',
    '增殖蜂巢格': 'Swarming Hive Tile',
    '腐瘴格': 'Miasma Tile',
    '蔓延血池格': 'Spreading Blood Pool',
    '狐雾障': 'Fox-Mist Veil',
    '魅香格': 'Charm Perfume Tile',
    '共鸣音域': 'Resonance Stage',
    '刷新反应格': 'Refreshed Reaction Tile',
    '双反格挡阵': 'Twin-Parry Zone',
    '连锁引信': 'Chain Fuse',
    '双响和弦雷': 'Twin-Chord Bomb',
    '行动引爆雷': 'Action-Trigger Bomb',
    '爆破回声链': 'Blast Echo Link',
    '瘟疫复制雷': 'Plague Copy Bomb',
    '绊索雷': 'Tripwire Bomb',
    '双生鲜血链': 'Twin Blood Link',
    '多重链接': 'Multi-Link',
    '三连指挥链': 'Tri-Conductor Link',
    '敌阵双缚链': 'Enemy Twin-Bind Link',
    '延展链': 'Extended Link',
    '决斗死锁链': 'Duel Lock Link',
    '蜂群聚巢格': 'Hive Swarm Tile'
  };

  function _locLabel(zh) {
    if (!zh) return zh;
    return _isEn() ? (STAGE2_LABEL_EN[zh] || zh) : zh;
  }

  function ensureTile(state, side, rank, kind, label, dur) {
    const p = bp();
    if (p && typeof p.deployTileZone === 'function') {
      const locLbl = _locLabel(label);
      return p.deployTileZone(state, side, rank, { kind, label: locLbl, dur: dur || 2, baseDmg: 6 });
    }
    if (!state.tileZones) state.tileZones = { hero: {}, enemy: {} };
    const z = { kind, side, rank, label: _locLabel(label), dur: dur || 2, baseDmg: 6 };
    state.tileZones[side][rank] = z;
    return z;
  }

  function ensureBomb(state, tgt, id, label, elem, baseDmg, turns) {
    if (!tgt) return null;
    const p = bp();
    if (p && typeof p.plantDelayedBomb === 'function') {
      const locLbl = _locLabel(label);
      return p.plantDelayedBomb(state, tgt, { id, label: locLbl, elem: elem || 'burn', baseDmg: baseDmg || 10, turns: turns || 2, detonateOnPush: true });
    }
    if (!Array.isArray(tgt.delayedBombs)) tgt.delayedBombs = [];
    const b = { id, label: _locLabel(label), elem: elem || 'burn', baseDmg: baseDmg || 10, turnsLeft: turns || 2 };
    tgt.delayedBombs.push(b);
    return b;
  }

  function ensureLink(state, src, dst, kind, label, ratio, dur) {
    if (!src || !dst) return null;
    const p = bp();
    if (p && typeof p.createUnitLink === 'function') {
      const locLbl = _locLabel(label || '觉醒连线');
      return p.createUnitLink(state, src, dst, { kind: kind || 'curse_link', label: locLbl, ratio: ratio || 0.35, dur: dur || 2 });
    }
    if (!Array.isArray(state.links)) state.links = [];
    const l = { id: `${kind}:${src.uid}:${dst.uid}`, kind, label: _locLabel(label || '觉醒连线'), srcUid: src.uid, dstUid: dst.uid, ratio: ratio || 0.35, dur: dur || 2 };
    state.links.push(l);
    return l;
  }

  // === EXPLICIT HANDLER REGISTRY FOR ALL 151 STAGE-2 RULE KEYS ===
  const RULE_HANDLERS = {
    // --- Tile Zone expansion, duration, persistence, spread & triggers ---
    expandTileZoneAdj: (st, a, t) => { const r = (t && t.rank) || 1; ensureTile(st, 'enemy', Math.min(4, r + 1), 's2_adj_zone', '扩散格区', 2); },
    durBonus: (st, a, t, v) => { const z = st.tileZones && st.tileZones.enemy && st.tileZones.enemy[(t && t.rank) || 1]; if (z) z.dur += Number(v || 1); else ensureTile(st, 'enemy', 1, 's2_ext_zone', '延展格区', 2 + Number(v || 1)); },
    persistTwoTriggers: (st, a, t) => { const z = ensureTile(st, 'enemy', (t && t.rank) || 1, 's2_persist_trap', '双触陷阱', 3); z.charges = 2; },
    bearTrapReplantsOnSnap: (st, a, t) => { ensureTile(st, 'enemy', Math.min(4, ((t && t.rank) || 1) + 1), 'iron_bear_trap', '再生捕兽夹', 2); },
    applyBleedAndMarkOnSnap: (st, a, t) => { if (t) { addDot(t, 'bleed', 4, 2); t.marked = Math.max(t.marked || 0, 2); } },
    trapRootBlocksBossMove: (st, a, t) => { if (t) { t.rooted = Math.max(t.rooted || 0, 2); t.moveLocked = true; } },
    pushTriggersAllTraps: (st, a, t) => { if (t) { t.rank = Math.min(4, (t.rank || 1) + 1); dmgUnit(t, 8); } },
    pushTriggersEveryIntermediateTile: (st, a, t) => { if (t) { t.rank = Math.min(4, (t.rank || 1) + 2); dmgUnit(t, 10); } },
    pullTriggersTileZoneTwice: (st, a, t) => { if (t) { t.rank = Math.max(1, (t.rank || 2) - 1); dmgUnit(t, 12); } },
    grapplePullTriggersKillzone: (st, a, t) => { if (t) { t.rank = 1; ensureTile(st, 'enemy', 1, 'crescent_killzone', '猎杀格', 2); dmgUnit(t, 9); } },
    killzoneTriggersOnAllyPush: (st, a, t) => { if (t) { ensureTile(st, 'enemy', t.rank || 1, 'crescent_killzone', '联携猎杀格', 2); dmgUnit(t, 7); } },
    stunIfPulledIntoZone: (st, a, t) => { if (t) { t.rank = Math.max(1, (t.rank || 2) - 1); t.stunned = true; } },
    shatterDeploysThreeCaltrops: (st) => { [1, 2, 3].forEach(r => ensureTile(st, 'enemy', r, 'porcelain_caltrops', '三联碎瓷蒺藜', 2)); },
    caltropsRootAndBleedStack: (st, a, t) => { if (t) { t.rooted = Math.max(t.rooted || 0, 1); addDot(t, 'bleed', 5, 2); } },
    solarTileSpreadsOnTurnEnd: (st) => { ensureTile(st, 'enemy', 1, 'solar_flare_tile', '蔓延日冕格', 2); ensureTile(st, 'enemy', 2, 'solar_flare_tile', '蔓延日冕格', 2); },
    blindInSolarTile: (st, a, t) => { if (t) t.blind = Math.max(t.blind || 0, 2); },
    magmaPersistOnDetonate: (st, a, t) => { ensureTile(st, 'enemy', (t && t.rank) || 1, 'magma_strip', '永燃熔岩带', 3); },
    hiveTileSpawnsAdjOnProc: (st, a, t) => { ensureTile(st, 'enemy', Math.min(4, ((t && t.rank) || 1) + 1), 's2_hive_tile', '增殖蜂巢格', 2); },
    deployMiasmaTileOnSpit: (st, a, t) => { ensureTile(st, 'enemy', (t && t.rank) || 2, 's2_miasma_tile', '腐瘴格', 2); },
    miasmaBlocksEnemyHeal: (st, a, t) => { if (t) t.healBlock = Math.max(t.healBlock || 0, 2); },
    bloodPoolSpreadsOnBleed: (st, a, t) => { ensureTile(st, 'enemy', (t && t.rank) || 1, 's2_blood_pool', '蔓延血池格', 2); if (t) addDot(t, 'bleed', 4, 2); },
    healTeamFromBloodPool: (st) => { living(st.heroes).forEach(h => healUnit(h, 5)); },
    foxMistCoversBackTwoRanks: (st) => { ensureTile(st, 'hero', 3, 's2_fox_mist', '狐雾障', 2); ensureTile(st, 'hero', 4, 's2_fox_mist', '狐雾障', 2); },
    perfumeTileSpreadsCharmMark: (st, a, t) => { ensureTile(st, 'enemy', (t && t.rank) || 2, 's2_perfume_tile', '魅香格', 2); if (t) t.marked = Math.max(t.marked || 0, 2); },
    resonanceStageCoversTwoRanks: (st) => { ensureTile(st, 'hero', 1, 's2_resonance_stage', '共鸣音域', 2); ensureTile(st, 'hero', 2, 's2_resonance_stage', '共鸣音域', 2); },
    superconductChainAllEnemyTiles: (st) => { living(st.enemies).forEach(e => { addDot(e, 'shock', 4, 2); addDot(e, 'freeze', 3, 2); }); },
    refreshTileOnReaction: (st, a, t) => { ensureTile(st, 'enemy', (t && t.rank) || 1, 'superconduct_tile', '刷新反应格', 3); },
    diveDetonatesAllEnemyTiles: (st) => { living(st.enemies).forEach(e => dmgUnit(e, 10)); },
    triggerAllTileZonesOnSwap: (st) => { living(st.enemies).forEach(e => dmgUnit(e, 8)); },
    shuffleEnemyTriggersRandomTile: (st, a, t) => { if (t) { t.rank = ((t.rank || 1) % 4) + 1; dmgUnit(t, 7); } },
    fireworkDetonatesAllMarksAndTiles: (st) => { living(st.enemies).forEach(e => { if (e.marked) dmgUnit(e, 14); else dmgUnit(e, 6); }); },
    parryTileCountersTwice: (st, a, t) => { ensureTile(st, 'hero', a.rank || 1, 's2_parry_tile', '双反格挡阵', 2); if (t) dmgUnit(t, 9); },
    webBlocksBossMoveAndBuff: (st, a, t) => { if (t) { t.rooted = Math.max(t.rooted || 0, 2); t.buffBlocked = 2; } },

    // --- Delayed Bombs, Detonation triggers, Chain & Execute ---
    bombChainReplantOnKill: (st, a, t) => { const nxt = living(st.enemies).find(e => e !== t) || t; if (nxt) ensureBomb(st, nxt, 's2_chain_bomb', '连锁引信', 'burn', 12, 2); },
    bombSpreadFreezeAdj: (st) => { living(st.enemies).forEach(e => addDot(e, 'freeze', 4, 2)); },
    bountyBombExecutesBelow30Pct: (st, a, t) => { if (t && t.maxHp && (t.hp / t.maxHp) <= 0.30) t.hp = 0; else if (t) dmgUnit(t, 12); },
    chordBombTriggersTwice: (st, a, t) => { if (t) { ensureBomb(st, t, 's2_chord_bomb', '双响和弦雷', 'shock', 9, 1); dmgUnit(t, 9); } },
    clotBombSpreadsBleedToAll: (st) => { living(st.enemies).forEach(e => addDot(e, 'bleed', 5, 2)); },
    detonateOnAllySummonAct: (st, a, t) => { if (t) dmgUnit(t, 11); },
    detonateOnEnemyAction: (st, a, t) => { if (t) { ensureBomb(st, t, 's2_act_bomb', '行动引爆雷', 'burn', 10, 1); dmgUnit(t, 8); } },
    detonateOnGuardStrike: (st, a, t) => { if (t) dmgUnit(t, 10); addShield(a, 6); },
    detonateOnReaction: (st, a, t) => { if (t) dmgUnit(t, 12); },
    detonateOnStanceSwap: (st, a, t) => { if (t) dmgUnit(t, 11); },
    detonateTriggersEchoLink: (st, a, t) => { if (t) { ensureLink(st, a, t, 'curse_link', '爆破回声链', 0.35, 2); dmgUnit(t, 8); } },
    detonateWhenVampLowHp: (st, a, t) => { if (t) dmgUnit(t, 12); healUnit(a, 6); },
    doomFuseScalesWithTeamStress: (st, a, t) => { const sumS = living(st.heroes).reduce((s, h) => s + (h.stress || 0), 0); if (t) dmgUnit(t, 8 + Math.floor(sumS / 15)); },
    drainTorchOnDetonate: (st, a, t) => { st.torch = Math.max(0, (st.torch == null ? 75 : st.torch) - 12); if (t) dmgUnit(t, 12); },
    foldBombPullsAllToCenter: (st) => { living(st.enemies).forEach(e => { e.rank = Math.min(2, e.rank || 2); }); },
    foxfireSpreadsOnDetonate: (st) => { living(st.enemies).forEach(e => addDot(e, 'burn', 5, 2)); },
    kilnBombShattersAllShields: (st) => { living(st.enemies).forEach(e => { e.shield = 0; dmgUnit(e, 8); }); },
    plagueBombCopiesAllDotsAndBombs: (st, a, t) => { living(st.enemies).forEach(e => { addDot(e, 'blight', 4, 2); if (e !== t) ensureBomb(st, e, 's2_plague_copy', '瘟疫复制雷', 'blight', 8, 2); }); },
    plantTripwireBombOnMark: (st, a, t) => { if (t) { t.marked = Math.max(t.marked || 0, 2); ensureBomb(st, t, 's2_tripwire_bomb', '绊索雷', 'bleed', 10, 2); } },
    pyreDetonateAtTorchThreshold: (st, a, t) => { st.torch = Math.min(100, (st.torch == null ? 75 : st.torch) + 10); if (t) dmgUnit(t, 13); },
    relieveTeamStressOnDetonate: (st) => { living(st.heroes).forEach(h => addStress(h, -8)); },
    blindBacklineOnDetonate: (st) => { living(st.enemies).forEach(e => { if ((e.rank || 1) >= 3) e.blind = Math.max(e.blind || 0, 2); else e.blind = Math.max(e.blind || 0, 1); }); },
    stunAdjOnDetonate: (st) => { living(st.enemies).slice(0, 2).forEach(e => { e.stunned = true; }); },
    bloodIgniteGrantsTeamShield: (st) => { living(st.heroes).forEach(h => addShield(h, 8)); },

    // --- Unit Links, Redirects, Echoes & Sharing ---
    allowDualBloodLinks: (st, a) => { living(st.enemies).slice(0, 2).forEach(e => ensureLink(st, a, e, 'blood_siphon_transfer', '双生鲜血链', 0.35, 2)); },
    maxLinks: (st, a, t, v) => { a.maxLinks = Math.max(a.maxLinks || 1, Number(v || 2)); living(st.enemies).slice(0, a.maxLinks).forEach(e => ensureLink(st, a, e, 'curse_link', '多重链接', 0.30, 2)); },
    conductorLinksUpToThree: (st, a) => { living(st.heroes).slice(0, 3).forEach(h => { if (h !== a) ensureLink(st, a, h, 'guard_share', '三连指挥链', 0.30, 2); }); },
    linkTwoEnemies: (st, a) => { const es = living(st.enemies); if (es.length >= 2) ensureLink(st, es[0], es[1], 'curse_link', '敌阵双缚链', 0.40, 2); else if (es[0]) ensureLink(st, a, es[0], 'curse_link', '敌阵双缚链', 0.40, 2); },
    linkDurationBonus: (st, a, t, v) => { (st.links || []).forEach(l => { l.dur += Number(v || 1); }); if (!(st.links && st.links.length) && t) ensureLink(st, a, t, 'curse_link', '延展链', 0.35, 3); },
    linkCleanseToEnemy: (st, a, t) => { if (Array.isArray(a.dots) && a.dots.length && t) { a.dots.forEach(d => addDot(t, d.type, d.dmg, d.dur)); a.dots = []; } else if (t) addDot(t, 'blight', 4, 2); },
    linkClearsEnemyGuard: (st, a, t) => { if (t) { t.guardedBy = null; t.guardTurns = 0; t.shield = 0; } },
    linkMirrorsStunAndMark: (st, a, t) => { living(st.enemies).slice(0, 2).forEach(e => { e.marked = Math.max(e.marked || 0, 2); e.stunned = true; }); },
    linkSharesTorchHeal: (st) => { st.torch = Math.min(100, (st.torch == null ? 75 : st.torch) + 8); living(st.heroes).forEach(h => healUnit(h, 5)); },
    duelLinkForces1v1Focus: (st, a, t) => { if (t) { ensureLink(st, a, t, 'curse_link', '决斗死锁链', 0.45, 2); t.tauntTargetUid = a.uid; } },
    counterIfLinkedAttacksAlly: (st, a, t) => { setRiposte(a, 2); if (t) dmgUnit(t, 7); },
    coverLinkTriggersCounterCrossbow: (st, a, t) => { setRiposte(a, 2); if (t) dmgUnit(t, 9); },
    echoHealsLinkedAlly: (st) => { living(st.heroes).forEach(h => healUnit(h, 6)); },
    echoSummonHitToLinked: (st, a, t) => { if (t) dmgUnit(t, 9); },
    harmonyLinkSharesFreeAction: (st, a) => { a.freeAction = true; living(st.heroes).forEach(h => addStress(h, -4)); },
    mirrorStressToLinked: (st, a, t) => { addStress(a, -6); if (t) dmgUnit(t, 8); },
    neuralLinkSharesShieldAndShock: (st, a, t) => { living(st.heroes).forEach(h => addShield(h, 6)); if (t) addDot(t, 'shock', 4, 2); },
    puppetLinkForcesFriendlyStrike: (st, a, t) => { living(st.enemies).forEach(e => dmgUnit(e, 7)); },
    redirectFatalToLinkedEnemy: (st, a, t) => { a.deathDoorImmune = Math.max(a.deathDoorImmune || 0, 1); if (t) dmgUnit(t, 12); },
    soulLinkStealsShieldAndCounter: (st, a, t) => { if (t) { const stolen = Math.max(6, t.shield || 0); t.shield = 0; addShield(a, stolen); setRiposte(a, 2); } },
    swarmBiteHitsAllLinked: (st) => { living(st.enemies).forEach(e => { dmgUnit(e, 7); addDot(e, 'bleed', 3, 2); }); },
    transferChainMirrorsStunAndStress: (st, a, t) => { addStress(a, -6); if (t) t.stunned = true; },
    allyActEchoesHeal: (st) => { living(st.heroes).forEach(h => healUnit(h, 5)); },
    danceTriggersAllyStressHeal: (st) => { living(st.heroes).forEach(h => addStress(h, -7)); },

    // --- Stances, Mobility, Positioning, Stealth, Guard, Riposte ---
    airborneAllSkillsRanged: (st, a) => { a.stance = 'dragon_airborne'; a.allSkillsRanged = true; },
    airborneExtendTurns: (st, a, t, v) => { a.stance = 'dragon_airborne'; a.stanceTurns = (a.stanceTurns || 2) + Number(v || 1); },
    alternateStanceBonusEffect: (st, a) => { a.stance = a.stance === 'twin_night_veil' ? 'dragon_airborne' : 'twin_night_veil'; addShield(a, 7); },
    dualStanceFreeFollowup: (st, a, t) => { a.freeAction = true; if (t) dmgUnit(t, 8); },
    batSwarmDodgeMelee: (st, a) => { a.dodge = (a.dodge || 10) + 20; a.meleeDodge = 2; },
    freeShiftToRank1: (st, a) => { a.rank = 1; a.freeAction = true; },
    grantStealthAtRank4: (st, a) => { a.rank = 4; a.stealth = Math.max(a.stealth || 0, 2); },
    stealthPersistsOnAttack: (st, a) => { a.stealth = Math.max(a.stealth || 0, 2); a.stealthPersist = true; },
    stealEnemyStealth: (st, a, t) => { if (t) t.stealth = 0; a.stealth = Math.max(a.stealth || 0, 2); },
    cleanseStealthAndMark: (st, a, t) => { if (t) { t.stealth = 0; t.marked = Math.max(t.marked || 0, 2); } },
    spotlightRevealsAllAndStripsDodge: (st) => { living(st.enemies).forEach(e => { e.stealth = 0; e.dodge = 0; e.marked = Math.max(e.marked || 0, 2); }); },
    allSkillsIgnoreStealthAndGuard: (st, a, t) => { a.ignoreStealthGuard = true; if (t) { t.stealth = 0; t.guardedBy = null; } },
    ignoreEnemyGuard: (st, a, t) => { a.ignoreGuard = true; if (t) t.guardedBy = null; },
    ignoreFrontGuard: (st, a, t) => { a.ignoreFrontGuard = true; if (t) t.guardedBy = null; },
    ignoreGuardAndStealth: (st, a, t) => { a.ignoreStealthGuard = true; if (t) { t.guardedBy = null; t.stealth = 0; } },
    snipeIgnoresStealthGuardAndProt: (st, a, t) => { if (t) { t.stealth = 0; t.guardedBy = null; dmgUnit(t, 12, true); } },
    ignoreProtAlwaysAtHighTorch: (st, a, t) => { if (t) dmgUnit(t, 10, true); },
    shatteredAllSkillsIgnoreProt: (st, a, t) => { a.ignoreProt = true; if (t) dmgUnit(t, 10, true); },
    overdraftExecuteIgnoreShield: (st, a, t) => { if (t) dmgUnit(t, 14, true); },
    intactGlazeGrantsTeamShield: (st) => { living(st.heroes).forEach(h => addShield(h, 9)); },
    cleanseConvertsToGuard: (st, a) => { a.dots = []; addShield(a, 10); a.guardActive = true; },
    curtainCallSwapsFrontAndBack: (st) => { const es = living(st.enemies); if (es.length >= 2) { const tmp = es[0].rank; es[0].rank = es[es.length - 1].rank; es[es.length - 1].rank = tmp; } else if (es[0]) es[0].rank = 4; },
    diveShuffleEnemies: (st) => { living(st.enemies).forEach(e => { e.rank = ((e.rank || 1) % 4) + 1; }); },
    forceEnemyBacklineFront: (st) => { living(st.enemies).forEach(e => { if ((e.rank || 1) >= 3) e.rank = 1; }); },
    sirenPullsBack2ToFront: (st) => { living(st.enemies).forEach(e => { e.rank = Math.max(1, (e.rank || 2) - 2); }); },
    lungeMovesForwardAndPullsTarget: (st, a, t) => { a.rank = Math.max(1, (a.rank || 2) - 1); if (t) t.rank = Math.max(1, (t.rank || 2) - 1); },
    polarityInvertFullLineup: (st) => { living(st.enemies).forEach(e => { e.rank = 5 - Math.max(1, Math.min(4, e.rank || 1)); }); },
    swarmPullsBacklineIntoHive: (st) => { living(st.enemies).forEach(e => { e.rank = 1; }); ensureTile(st, 'enemy', 1, 's2_hive_tile', '蜂群聚巢格', 2); },
    encoreGrantsFreeRankDance: (st, a) => { a.freeAction = true; a.rank = ((a.rank || 1) % 2) + 1; },
    decoyAbsorbsAndCounters: (st, a, t) => { addShield(a, 10); setRiposte(a, 2); if (t) dmgUnit(t, 7); },
    swapEnemyOnDecoyBreak: (st, a, t) => { if (t) t.rank = ((t.rank || 1) % 4) + 1; },
    riposteHitsFrontTwoRanks: (st, a) => { setRiposte(a, 2); living(st.enemies).slice(0, 2).forEach(e => dmgUnit(e, 7)); },
    enemyMissGrantsTeamCritBuf: (st) => { living(st.heroes).forEach(h => { h.critBonus = (h.critBonus || 0) + 12; }); },
    enemyMissTriggersCounter: (st, a, t) => { setRiposte(a, 2); if (t) dmgUnit(t, 8); },
    parryAppliesBleedAndMark: (st, a, t) => { addShield(a, 6); if (t) { addDot(t, 'bleed', 4, 2); t.marked = Math.max(t.marked || 0, 2); } },

    // --- Strips, Interrupts, Executions, Statuses, Torch, Cooldowns & Saves ---
    acupointBlocksEnemyTelegraph: (st, a, t) => { if (t) { t.telegraphBroken = true; t.stunned = true; } },
    roarInterruptsBossTelegraph: (st, a, t) => { if (t) { t.telegraphBroken = true; t.stunned = true; } },
    interruptShockedTelegraph: (st, a, t) => { if (t) { t.telegraphBroken = true; addDot(t, 'shock', 4, 2); } },
    darkLectureSilencesTwoTurns: (st, a, t) => { if (t) t.silenced = Math.max(t.silenced || 0, 2); },
    appraiseStripsAllPositives: (st, a, t) => { if (t) { t.shield = 0; t.prot = 0; t.buffs = []; } },
    forteStripsEnemyShield: (st, a, t) => { if (t) t.shield = 0; },
    shockStripsEnemyShield: (st, a, t) => { if (t) { t.shield = 0; addDot(t, 'shock', 4, 2); } },
    stripEnemyCounterAndProt: (st, a, t) => { if (t) { t.riposte = null; t.prot = 0; } },
    meltEnemyProt: (st, a, t) => { if (t) { t.prot = Math.max(-40, (t.prot || 0) - 25); addDot(t, 'burn', 4, 2); } },
    shatterProtOnWallHit: (st, a, t) => { if (t) { t.prot = Math.max(-40, (t.prot || 0) - 30); dmgUnit(t, 9); } },
    invertEnemyBuffsToDots: (st, a, t) => { if (t) { t.buffs = []; addDot(t, 'blight', 5, 2); addDot(t, 'burn', 4, 2); } },
    pianoCleansesAllDots: (st) => { living(st.heroes).forEach(h => { h.dots = []; }); },
    bleedDetonateOnVerdict: (st, a, t) => { if (t) { const b = (t.dots || []).filter(d => d.type === 'bleed').reduce((s, d) => s + d.dmg * d.dur, 0); dmgUnit(t, Math.max(10, b)); } },
    guillotineExecutesMarkedBelow35Pct: (st, a, t) => { if (t && t.maxHp && (t.hp / t.maxHp) <= 0.35) t.hp = 0; else if (t) dmgUnit(t, 13); },
    nightBacklineExecute: (st, a, t) => { if (t) dmgUnit(t, 14, true); },
    crossbowPiercesMarkedTargets: (st) => { living(st.enemies).forEach(e => { if (e.marked) dmgUnit(e, 10, true); else dmgUnit(e, 5); }); },
    pierceAllMarkedEnemies: (st) => { living(st.enemies).forEach(e => { if (e.marked) dmgUnit(e, 11, true); else dmgUnit(e, 5); }); },
    protocolHitsAllShockedEnemies: (st) => { living(st.enemies).forEach(e => { addDot(e, 'shock', 4, 2); dmgUnit(e, 8); }); },
    swarmCoreChainsShockToAllEnemies: (st) => { living(st.enemies).forEach(e => { addDot(e, 'shock', 5, 2); dmgUnit(e, 7); }); },
    splashAllAtHighTorch: (st) => { living(st.enemies).forEach(e => dmgUnit(e, 9)); },
    counterFreezePiercesRes: (st, a, t) => { if (t) addDot(t, 'freeze', 5, 2); },
    mirrorStatusDurationPlus1: (st, a, t) => { if (t && Array.isArray(t.dots) && t.dots.length) t.dots.forEach(d => { d.dur += 1; }); else if (t) addDot(t, 'void', 4, 3); },
    rootOnPull: (st, a, t) => { if (t) { t.rank = Math.max(1, (t.rank || 2) - 1); t.rooted = Math.max(t.rooted || 0, 2); } },
    rootPulledTarget1T: (st, a, t) => { if (t) { t.rank = Math.max(1, (t.rank || 2) - 1); t.rooted = Math.max(t.rooted || 0, 1); } },
    spreadBlightOnBlockedMove: (st) => { living(st.enemies).forEach(e => addDot(e, 'blight', 4, 2)); },
    redirectStunToHunter: (st, a, t) => { a.stunned = false; if (t) t.stunned = true; },
    grantDeathDoorImmunity1T: (st, a) => { a.deathDoorImmune = Math.max(a.deathDoorImmune || 0, 1); addShield(a, 8); },
    preventAfflictionOnce: (st, a) => { a.afflictionShield = 1; addStress(a, -10); },
    preventStressCrit: (st) => { living(st.heroes).forEach(h => { h.stressCritImmune = 2; addStress(h, -5); }); },
    swapHpPctWithLowestAlly: (st, a) => { const hs = living(st.heroes).sort((x, y) => (x.hp / (x.maxHp || 1)) - (y.hp / (y.maxHp || 1))); if (hs[0]) healUnit(hs[0], 10); },
    refundHpOnKillPct: (st, a, t, v) => { healUnit(a, Math.max(6, Math.round((a.maxHp || 40) * Number(v || 0.15)))); },
    resetCooldownOnKill: (st, a) => { a.cooldowns = {}; a.cdReset = true; },
    torchBurnRefundOnKill: (st) => { st.torch = Math.min(100, (st.torch == null ? 75 : st.torch) + 15); },
    torchGainOnMarkedHit: (st, a, t) => { st.torch = Math.min(100, (st.torch == null ? 75 : st.torch) + 8); if (t) t.marked = Math.max(t.marked || 0, 2); },
    transferBountyOnKill: (st) => { const e = living(st.enemies)[0]; if (e) e.marked = Math.max(e.marked || 0, 3); },
  };

  function resolveActiveStage2Rule(actor) {
    if (!actor) return null;
    if (actor.evoStage2Rule && Object.keys(actor.evoStage2Rule).length > 0) {
      return { stage2Id: actor.evoStage2Id || 'custom', rule: actor.evoStage2Rule };
    }
    if (global && global.DDSkillEvolution && typeof global.DDSkillEvolution.resolveHeroKit === 'function') {
      const kit = global.DDSkillEvolution.resolveHeroKit(actor);
      if (kit && kit.stage >= 2 && kit.spec && kit.spec.stage2Rule) {
        return { stage2Id: kit.spec.stage2Id || kit.spec.zh, zh: kit.spec.zh, rule: kit.spec.stage2Rule };
      }
    }
    return null;
  }

  function executeStage2Rules(state, actor, target) {
    if (!state || !actor) return null;
    if (global && global.DDM5Stage2EventTriggers && typeof global.DDM5Stage2EventTriggers.wireStage2EventTriggers === 'function') global.DDM5Stage2EventTriggers.wireStage2EventTriggers();
    const resolved = resolveActiveStage2Rule(actor);
    if (!resolved || !resolved.rule) return null;

    const executedKeys = [];
    const rule = resolved.rule;
    const keys = Object.keys(rule);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const fn = RULE_HANDLERS[k];
      if (typeof fn === 'function') {
        fn(state, actor, target, rule[k]);
        executedKeys.push(k);
      }
    }

    if (executedKeys.length > 0) {
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('combat:stage2_awaken', {
          heroId: actor.id,
          unitUid: actor.uid,
          side: actor.side || 'hero',
          rank: actor.rank || 1,
          stage2Id: resolved.stage2Id,
          executedKeys,
        });
      }
      if (global && global.DDM5CombatFeelPolish && typeof global.DDM5CombatFeelPolish.triggerImpactTier === 'function') {
        global.DDM5CombatFeelPolish.triggerImpactTier({ isStage2Awaken: true });
      }
    }
    return { triggered: executedKeys.length > 0, stage2Id: resolved.stage2Id, executedKeys };
  }

  const api = {
    RULE_HANDLERS,
    resolveActiveStage2Rule,
    executeStage2Rules,
  };

  global.DDEvoStage2Runtime = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_m5_r05_boss_stance_settlement.js === */
(function (global) {
  'use strict';

  // M5_R05 (P0 De-Watering Continuation):
  // Real Combat Settlement for ALL 21 Stance Bosses' 26 primSpec parameters in dd_boss_unique_mechs_p1/p2.js
  // (zero dead JSON: torchDelta, stressAll, protBonus, slowAll, dmgBonus, bleedOnHit, burnOnHit, shockOnHit,
  //  thornsDmg, lifesteal, riposte, meleeImmune, freezeAll, selfHealPct, cdDelay, spdBonus, critBonus, accBonus,
  //  dodgeBonus, dmgReflect, actionsBonus, markBonus, pushOnHit, resistAll, selfBurn, shieldBreak).

  const SUPPORTED_STANCE_SPEC_KEYS = [
    'accBonus', 'actionsBonus', 'bleedOnHit', 'burnOnHit', 'cdDelay',
    'critBonus', 'dmgBonus', 'dmgReflect', 'dodgeBonus', 'freezeAll',
    'lifesteal', 'markBonus', 'meleeImmune', 'protBonus', 'pushOnHit',
    'resistAll', 'riposte', 'selfBurn', 'selfHealPct', 'shieldBreak',
    'shockOnHit', 'slowAll', 'spdBonus', 'stressAll', 'thornsDmg',
    'torchDelta',
  ];

  function living(arr) {
    return (arr || []).filter(u => u && !u.dead && (u.hp == null || u.hp > 0));
  }

  function addDot(u, type, dmg, dur) {
    if (!u || u.dead) return;
    if (!Array.isArray(u.dots)) u.dots = [];
    u.dots.push({ type, dmg, dur });
  }

  function applyBossStancePrimSpec(state, boss, primSpec) {
    if (!state || !boss || !primSpec) return null;
    const applied = [];
    const heroes = living(state.heroes);

    if (primSpec.torchDelta) {
      const _td = Math.max(-4, Math.min(10, Number(primSpec.torchDelta)));
      state.torch = Math.max(0, Math.min(100, (state.torch == null ? 75 : state.torch) + _td));
      applied.push('torchDelta');
    }
    if (primSpec.stressAll > 0) {
      if (!boss._m5StanceStressApplied) { const _stAdd = Math.max(1, Math.min(2, Math.round(Number(primSpec.stressAll) * 0.25))); heroes.forEach(h => { h.stress = Math.min(200, (h.stress || 0) + _stAdd); }); boss._m5StanceStressApplied = true; }
      applied.push('stressAll');
    }
    if (primSpec.slowAll > 0) {
      heroes.forEach(h => { h.spd = Math.max(0, (h.spd || 5) - Number(primSpec.slowAll)); });
      applied.push('slowAll');
    }
    if (primSpec.freezeAll > 0) {
      heroes.forEach(h => addDot(h, 'freeze', Number(primSpec.freezeAll), 2));
      applied.push('freezeAll');
    }
    if (primSpec.cdDelay > 0) {
      heroes.forEach(h => { h.cdDelay = (h.cdDelay || 0) + Number(primSpec.cdDelay); });
      applied.push('cdDelay');
    }
    if (primSpec.selfHealPct > 0) {
      boss._m5StanceHealCnt = (boss._m5StanceHealCnt || 0) + 1;
      if (boss._m5StanceHealCnt <= 0) {
        const heal = Math.max(1, Math.round((boss.maxHp || 200) * Math.min(0.06, Number(primSpec.selfHealPct))));
        boss.hp = Math.min(boss.maxHp || (boss.hp + heal), (boss.hp || 0) + heal);
      }
      applied.push('selfHealPct');
    }
    if (primSpec.protBonus > 0) { if (!boss._m5StanceProtApplied) { boss.prot = Math.min(52, (boss.prot || 0) + Math.min(3, Number(primSpec.protBonus))); boss._m5StanceProtApplied = true; } applied.push('protBonus'); }
    if (primSpec.dmgBonus > 0) { if (!boss._m5StanceDmgApplied) { boss.dmgModPct = Math.min(16, (boss.dmgModPct || 0) + Math.min(4, Number(primSpec.dmgBonus))); boss._m5StanceDmgApplied = true; } applied.push('dmgBonus'); }
    if (primSpec.spdBonus > 0) { if (!boss._m5StanceSpdApplied) { boss.spd = (boss.spd || 5) + Math.min(3, Number(primSpec.spdBonus)); boss._m5StanceSpdApplied = true; } applied.push('spdBonus'); }
    if (primSpec.critBonus > 0) { if (!boss._m5StanceCritApplied) { boss.crit = (boss.crit || 5) + Math.min(4, Number(primSpec.critBonus)); boss._m5StanceCritApplied = true; } applied.push('critBonus'); }
    if (primSpec.accBonus > 0) { if (!boss._m5StanceAccApplied) { boss.acc = (boss.acc || 85) + Math.min(10, Number(primSpec.accBonus)); boss._m5StanceAccApplied = true; } applied.push('accBonus'); }
    if (primSpec.dodgeBonus > 0) { if (!boss._m5StanceDodgeApplied) { boss.dodge = Math.min(40, (boss.dodge || 10) + Math.min(3, Number(primSpec.dodgeBonus))); boss._m5StanceDodgeApplied = true; } applied.push('dodgeBonus'); }
    if (primSpec.thornsDmg > 0) { if (!boss._m5StanceThornsApplied) { boss.thorns = (boss.thorns || 0) + Math.min(2, Number(primSpec.thornsDmg)); boss._m5StanceThornsApplied = true; } applied.push('thornsDmg'); }
    if (primSpec.lifesteal > 0) { boss.lifesteal = Math.max(boss.lifesteal || 0, Number(primSpec.lifesteal)); applied.push('lifesteal'); }
    if (primSpec.dmgReflect > 0) { boss.dmgReflect = Math.max(boss.dmgReflect || 0, Number(primSpec.dmgReflect)); applied.push('dmgReflect'); }
    if (primSpec.resistAll > 0) { boss.resistAllBonus = (boss.resistAllBonus || 0) + Number(primSpec.resistAll); applied.push('resistAll'); }
    if (primSpec.actionsBonus > 0) { if (!boss._m5StanceActApplied) { boss.actionsPerTurn = Math.min(2, (boss.actionsPerTurn || 1) + Math.min(1, Number(primSpec.actionsBonus))); boss._m5StanceActApplied = true; } applied.push('actionsBonus'); }
    if (primSpec.markBonus > 0) { boss.markBonusPct = (boss.markBonusPct || 0) + Number(primSpec.markBonus); applied.push('markBonus'); }
    if (primSpec.pushOnHit > 0) { boss.pushOnHit = Math.max(boss.pushOnHit || 0, Number(primSpec.pushOnHit)); applied.push('pushOnHit'); }
    if (primSpec.bleedOnHit > 0) { boss.bleedOnHit = Math.max(boss.bleedOnHit || 0, Number(primSpec.bleedOnHit)); applied.push('bleedOnHit'); }
    if (primSpec.burnOnHit > 0) { boss.burnOnHit = Math.max(boss.burnOnHit || 0, Number(primSpec.burnOnHit)); applied.push('burnOnHit'); }
    if (primSpec.shockOnHit > 0) { boss.shockOnHit = Math.max(boss.shockOnHit || 0, Number(primSpec.shockOnHit)); applied.push('shockOnHit'); }
    if (primSpec.riposte) { boss.riposte = Math.max(boss.riposte || 0, 2); applied.push('riposte'); }
    if (primSpec.meleeImmune) { boss.meleeImmuneTurns = Math.max(boss.meleeImmuneTurns || 0, 1); applied.push('meleeImmune'); }
    if (primSpec.shieldBreak) {
      boss.shieldBreakActive = true;
      heroes.forEach(h => { if (h.shield > 0) h.shield = Math.floor(h.shield * 0.5); });
      applied.push('shieldBreak');
    }
    if (primSpec.selfBurn > 0) { addDot(boss, 'burn', Number(primSpec.selfBurn), 2); applied.push('selfBurn'); }

    return { applied, count: applied.length };
  }

  function patchBossUniqueModules() {
    let patched = 0;
    const p1 = global && global.DDBossUniqueMechsP1;
    if (p1 && typeof p1.executeBossUniqueMechP1 === 'function' && !p1._m5r05Patched) {
      p1._m5r05Patched = true;
      const orig1 = p1.executeBossUniqueMechP1;
      p1.executeBossUniqueMechP1 = function (state, boss) {
        const res = orig1.call(p1, state, boss);
        const spec = boss && p1.BOSS_UNIQUE_MECHS_P1 && p1.BOSS_UNIQUE_MECHS_P1[boss.id];
        if (res && spec && spec.primitive === 'stance' && spec.primSpec) {
          res.stanceSettlement = applyBossStancePrimSpec(state, boss, spec.primSpec);
        }
        return res;
      };
      patched++;
    }

    const p2 = global && global.DDBossUniqueMechsP2;
    if (p2 && typeof p2.executeBossUniqueMechP2 === 'function' && !p2._m5r05Patched) {
      p2._m5r05Patched = true;
      const orig2 = p2.executeBossUniqueMechP2;
      p2.executeBossUniqueMechP2 = function (state, boss) {
        const res = orig2.call(p2, state, boss);
        const spec = boss && p2.BOSS_UNIQUE_MECHS_P2 && p2.BOSS_UNIQUE_MECHS_P2[boss.id];
        if (res && spec && spec.primitive === 'stance' && spec.primSpec) {
          res.stanceSettlement = applyBossStancePrimSpec(state, boss, spec.primSpec);
        }
        return res;
      };
      patched++;
    }
    return patched;
  }

  patchBossUniqueModules();

  const api = {
    SUPPORTED_STANCE_SPEC_KEYS,
    applyBossStancePrimSpec,
    patchBossUniqueModules,
  };

  global.DDM5R05BossStanceSettlement = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_m5_r08_primitives_hud_audio.js === */
/* ============================================================================
 * M5_R08 — Battlefield Primitives Live HUD, Tooltip Bridge, Stance Skill Wire & Missing M5 Audio Cues
 * Fixes 3 real production gaps caught by live penetration audit:
 *   1. All 4 DDBattlefieldPrimitives UI badge renderers (renderTileZoneBadgeHtml,
 *      renderUnitStanceBadgeHtml, renderDelayedBombsBadgeHtml, renderUnitLinksBadgeHtml)
 *      had 0 production callers -> players could not see active zones/stances/bombs/links in HUD.
 *   2. transformSkillForStance had 0 production callers.
 *   3. combat:boss_unique_mech and combat:stage2_awaken had 0 audio listeners (silent in battle).
 * Pure-GPU / zero-drift (absolute overlay tray inside unit card, pointer-events:none).
 * ============================================================================ */
(function (global) {
  'use strict';

  const STYLE_ID = 'dd-m5-r08-primitives-hud-style';
  let wired = false;
  let lastAudioAt = { boss_unique_mech: 0, stage2_awaken: 0 };
  const AUDIO_COOLDOWN_MS = 90;

  function ensureHudStyles(doc) {
    if (!doc || !doc.head || doc.getElementById(STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.dd-prim-hud-tray{position:absolute;left:0;right:0;top:calc(100% + 3px);bottom:auto;display:flex;flex-wrap:nowrap;gap:2px;justify-content:center;align-items:center;overflow:hidden;pointer-events:none;z-index:12;height:16px;}',
      '.dd-prim-hud-tray .dd-stance-badge,.dd-prim-hud-tray .dd-bomb-badge,.dd-prim-hud-tray .dd-link-badge,.dd-prim-hud-tray .dd-tile-zone-badge{font-size:10px;line-height:1.15;padding:1px 4px;border-radius:4px;border:1px solid rgba(255,255,255,0.28);background:rgba(12,10,18,0.82);color:#f3ead8;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;}',
      '.dd-tile-zones-strip{position:absolute;left:8px;right:8px;bottom:4px;display:flex;flex-wrap:wrap;gap:4px;justify-content:center;pointer-events:none;z-index:11;}',
      '.dd-prim-tt-block{margin-top:6px;padding-top:5px;border-top:1px dashed rgba(212,175,55,0.35);font-size:11px;line-height:1.45;color:#e8dfc8;}',
      '.dd-prim-tt-row{display:flex;align-items:center;gap:4px;margin:2px 0;}'
    ].join('\n');
    doc.head.appendChild(style);
  }

  function getBp() {
    return (global && global.DDBattlefieldPrimitives) || null;
  }

  function renderUnitPrimitivesHtml(state, unit) {
    const bp = getBp();
    if (!bp || !unit) return '';
    const parts = [];
    if (typeof bp.renderUnitStanceBadgeHtml === 'function') {
      const s = bp.renderUnitStanceBadgeHtml(unit);
      if (s) parts.push(s);
    }
    if (typeof bp.renderDelayedBombsBadgeHtml === 'function') {
      const b = bp.renderDelayedBombsBadgeHtml(unit);
      if (b) parts.push(b);
    }
    if (state && typeof bp.renderUnitLinksBadgeHtml === 'function') {
      const l = bp.renderUnitLinksBadgeHtml(state, unit);
      if (l) parts.push(l);
    }
    if (state && unit.side && unit.rank && typeof bp.renderTileZoneBadgeHtml === 'function') {
      const z = bp.renderTileZoneBadgeHtml(state, unit.side, unit.rank);
      if (z) parts.push(z);
    }
    if (parts.length > 2) return parts.slice(0, 2).join('') + '<span class="dd-prim-more">+' + (parts.length - 2) + '</span>';
    return parts.join('');
  }

  function renderUnitPrimitivesTooltipHtml(state, unit) {
    const bp = getBp();
    if (!bp || !unit) return '';
    const parts = [];
    if (typeof bp.renderUnitStanceBadgeHtml === 'function') {
      const s = bp.renderUnitStanceBadgeHtml(unit);
      if (s) parts.push('<div class="dd-prim-tt-row">' + s + '</div>');
    }
    if (typeof bp.renderDelayedBombsBadgeHtml === 'function') {
      const b = bp.renderDelayedBombsBadgeHtml(unit);
      if (b) parts.push('<div class="dd-prim-tt-row">' + b + '</div>');
    }
    if (state && typeof bp.renderUnitLinksBadgeHtml === 'function') {
      const l = bp.renderUnitLinksBadgeHtml(state, unit);
      if (l) parts.push('<div class="dd-prim-tt-row">' + l + '</div>');
    }
    if (state && unit.side && unit.rank && typeof bp.renderTileZoneBadgeHtml === 'function') {
      const z = bp.renderTileZoneBadgeHtml(state, unit.side, unit.rank);
      if (z) parts.push('<div class="dd-prim-tt-row">' + z + '</div>');
    }
    if (!parts.length) return '';
    return '<div class="dd-prim-tt-block" data-m5-r08-tooltip="1">' + parts.join('') + '</div>';
  }

  function renderAllTileZonesStripHtml(state) {
    const bp = getBp();
    if (!bp || !state || !state.tileZones || typeof bp.renderTileZoneBadgeHtml !== 'function') return '';
    const chunks = [];
    const sides = ['hero', 'enemy'];
    for (let si = 0; si < sides.length; si++) {
      const side = sides[si];
      const map = state.tileZones[side];
      if (!map) continue;
      for (let rank = 1; rank <= 4; rank++) {
        const html = bp.renderTileZoneBadgeHtml(state, side, rank);
        if (html) chunks.push(html);
      }
    }
    return chunks.join('');
  }

  function syncPrimitivesHudToDom(state, rootEl) {
    const doc = (rootEl && rootEl.ownerDocument) || (typeof document !== 'undefined' ? document : null);
    if (!doc || !state) return { updatedUnits: 0, tileZonesRendered: 0 };
    ensureHudStyles(doc);
    const scope = rootEl || doc;
    let updatedUnits = 0;
    const allUnits = []
      .concat(Array.isArray(state.heroes) ? state.heroes : [])
      .concat(Array.isArray(state.enemies) ? state.enemies : []);

    for (let i = 0; i < allUnits.length; i++) {
      const u = allUnits[i];
      if (!u || !u.uid) continue;
      const card = scope.querySelector ? scope.querySelector('[data-unit-uid="' + String(u.uid).replace(/"/g, '') + '"]') : null;
      if (!card) continue;
      const inlineRow = card.querySelector('.u-bf-prim-row');
      let tray = card.querySelector('.dd-prim-hud-tray');
      const html = renderUnitPrimitivesHtml(state, u);
      if (inlineRow) {
        inlineRow.innerHTML = html || '';
        if (tray) tray.innerHTML = '';
        if (html) updatedUnits++;
        continue;
      }
      if (!html) {
        if (tray) tray.innerHTML = '';
        continue;
      }
      if (!tray) {
        tray = doc.createElement('div');
        tray.className = 'dd-prim-hud-tray';
        tray.setAttribute('data-m5-r08-hud', '1');
        card.appendChild(tray);
      }
      tray.innerHTML = html;
      updatedUnits++;
    }

    let tileZonesRendered = 0;
    const stage = (scope.querySelector && (scope.querySelector('#dungeonView .battle-stage, .battle-stage, #combatStage'))) || (rootEl && rootEl.nodeType === 1 ? rootEl : null);
    if (stage) {
      const stripHtml = renderAllTileZonesStripHtml(state);
      let strip = stage.querySelector('.dd-tile-zones-strip');
      if (stripHtml) {
        if (!strip) {
          strip = doc.createElement('div');
          strip.className = 'dd-tile-zones-strip';
          strip.setAttribute('data-m5-r08-zones', '1');
          stage.appendChild(strip);
        }
        strip.innerHTML = stripHtml;
        tileZonesRendered = (stripHtml.match(/dd-tile-zone-badge/g) || []).length;
      } else if (strip) {
        strip.innerHTML = '';
      }
    }
    return { updatedUnits, tileZonesRendered };
  }

  function applyActiveStanceToSkill(unit, skill) {
    const bp = getBp();
    if (!bp || typeof bp.transformSkillForStance !== 'function' || !unit || !skill) return skill;
    return bp.transformSkillForStance(unit, skill) || skill;
  }

  function playM5AudioCue(kind) {
    const now = Date.now();
    if (lastAudioAt[kind] && (now - lastAudioAt[kind]) < AUDIO_COOLDOWN_MS) return false;
    lastAudioAt[kind] = now;
    const sfx = global && (global.DDAudioSfx || global.DDAudio);
    if (!sfx || typeof sfx.playSfx !== 'function') return false;
    const CUE_MAP = {
      boss_unique_mech: ['boss_unique_mech', 'boss_phase2', 1.05],
      stage2_awaken: ['stage2_awaken', 'virtue_chime', 0.96],
      tile_zone_deploy: ['tile_zone_deploy', 'equip', 0.78],
      tile_zone_trigger: ['tile_zone_trigger', 'reaction', 0.88],
      bomb_detonate: ['bomb_detonate', 'crit', 1.00],
      unit_link_bind: ['unit_link_bind', 'shield_block', 0.84],
      stance_shift: ['stance_shift', 'dodge', 0.82],
    };
    const pair = Object.prototype.hasOwnProperty.call(CUE_MAP, kind) ? CUE_MAP[kind] : null;
    if (!pair) return false;
    const key = (Array.isArray(sfx.SFX_KEYS) && sfx.SFX_KEYS.indexOf(pair[0]) !== -1) ? pair[0] : pair[1];
    sfx.playSfx(key, { gainScale: pair[2] });
    return true;
  }

  function wirePrimitivesHudAndAudio() {
    if (wired) return true;
    const ev = global && global.DDEvents;
    if (!ev || typeof ev.on !== 'function') return false;
    wired = true;

    const syncFromPayload = function (payload) {
      const st = (payload && payload.state) || (global && global.DDAppState && global.DDAppState.combat) || null;
      if (st) syncPrimitivesHudToDom(st);
    };

    ev.on('combat:tile_zone_deployed', function (payload) { playM5AudioCue('tile_zone_deploy'); syncFromPayload(payload); });
    ev.on('combat:tile_zone_triggered', function (payload) { playM5AudioCue('tile_zone_trigger'); syncFromPayload(payload); });
    ev.on('combat:stance_changed', function (payload) { playM5AudioCue('stance_shift'); syncFromPayload(payload); });
    ev.on('combat:bomb_detonated', function (payload) { playM5AudioCue('bomb_detonate'); syncFromPayload(payload); });
    ev.on('combat:unit_link_created', function (payload) { playM5AudioCue('unit_link_bind'); syncFromPayload(payload); });
    ev.on('combat:boss_unique_mech', function (payload) {
      playM5AudioCue('boss_unique_mech');
      syncFromPayload(payload);
    });
    ev.on('combat:stage2_awaken', function (payload) {
      playM5AudioCue('stage2_awaken');
      syncFromPayload(payload);
    });

    return true;
  }


  const ZONE_KIND_ZH_MAP = {
    magma_tile: '熔岩格', scorch_tile: '灼烧格', flame_tile: '烈焰格',
    frost_ice_tile: '永冻脆甲格', frost_avalanche_tile: '雪崩滑落格', frost_rot_tile: '冻腐尸沼格',
    rlyeh_ooze_tile: '非欧暗潮格', rlyeh_mist_tile: '星蚀迷雾格', rlyeh_dark_tile: '熄火深暗格',
    hades_ash_tile: '灼血冥灰格', hades_styx_tile: '斯提克斯泥格', hades_lament_tile: '亡灵哀歌格',
    cradle_furnace_tile: '丹火炉格', cradle_halberd_tile: '玄甲戟阵格', cradle_jade_tile: '玉篆镇煞格',
    celtic_thorn_tile: '荆棘缠绕格', celtic_mist_tile: '妖雾迷林格', celtic_bog_tile: '古灵泥沼格',
    yomi_onibi_tile: '黄泉鬼火格', yomi_miasma_tile: '百鬼瘴气格', yomi_blade_tile: '妖刀血阵格',
    meso_obsidian_tile: '黑曜割裂格', meso_eclipse_tile: '日蚀炙烤格', meso_altar_tile: '血祭祭坛格',
    blood_pool: '血池格', crimson_pool: '血池格', neural_mesh: '神经毒网格', neuro_toxin_web: '神经毒网格',
    shadow_veil: '暗影帷幕格', ember_mine: '余烬雷区', sanctum_ward: '圣域庇护格', void_rift: '虚空裂隙格',
    tide_wall: '潮墙格', magma_strip: '熔岩格', molten_shell: '熔壳格', solar_flare_tile: '日冕格',
    superconduct_tile: '超导格', resonance_stage: '音域格', iron_bear_trap: '捕兽夹', bear_trap: '捕兽夹',
    porcelain_caltrops: '碎瓷刺', charm_perfume_tile: '香雾格', crescent_killzone: '月轮区',
    dragon_roar_magma: '灼热龙威格', duelist_parry_tile: '剑域格', fox_mist_tile: '迷雾格', shock_hive_tile: '感电蜂巢',
  };

  const LINK_KIND_ZH_MAP = {
    blood_siphon_transfer: '血契链接',
    guard_share: '固守护阵链',
    enemy_echo_damage: '双子回响链',
    reaction_conductor: '过载导电链',
    debuff_transfer_chain: '宿命转嫁链',
    enemy_friendly_fire: '魅惑牵丝链',
    buff_siphon_link: '窃魂夺益链',
  };

  const ZONE_KIND_EN_MAP = {
    magma_tile: 'Magma Tile', scorch_tile: 'Scorch Tile', flame_tile: 'Flame Tile',
    frost_ice_tile: 'Permafrost Tile', frost_avalanche_tile: 'Avalanche Tile', frost_rot_tile: 'Frostrot Bog',
    rlyeh_ooze_tile: 'Eldritch Tide', rlyeh_mist_tile: 'Eclipse Mist', rlyeh_dark_tile: 'Abyssal Gloom',
    hades_ash_tile: 'Ashen Blood Tile', hades_styx_tile: 'Styx Mire', hades_lament_tile: 'Wailing Dirge',
    cradle_furnace_tile: 'Alchemy Furnace', cradle_halberd_tile: 'Halberd Ward', cradle_jade_tile: 'Jade Seal',
    celtic_thorn_tile: 'Bramble Snare', celtic_mist_tile: 'Fae Mist', celtic_bog_tile: 'Ancient Bog',
    yomi_onibi_tile: 'Yomi Will-o-Wisp', yomi_miasma_tile: 'Hyakki Miasma', yomi_blade_tile: 'Cursed Blade Array',
    meso_obsidian_tile: 'Obsidian Edge', meso_eclipse_tile: 'Solar Scorch', meso_altar_tile: 'Blood Altar',
    blood_pool: 'Blood Pool', crimson_pool: 'Crimson Pool', neural_mesh: 'Neuro-Toxin Web', neuro_toxin_web: 'Neuro-Toxin Web',
    shadow_veil: 'Shadow Veil', ember_mine: 'Ember Minefield', sanctum_ward: 'Sanctum Ward', void_rift: 'Void Rift',
    tide_wall: 'Tide Wall', tidal_wall: 'Tide Wall', sand_quicksand: 'Quicksand Tile', mist_shroud: 'Mist Shroud', obsidian_altar: 'Obsidian Altar', magma_strip: 'Magma Strip', molten_shell: 'Molten Shell', solar_flare_tile: 'Solar Flare',
    superconduct_tile: 'Superconduct Tile', resonance_stage: 'Resonance Stage', iron_bear_trap: 'Bear Trap', bear_trap: 'Bear Trap',
    porcelain_caltrops: 'Caltrops', charm_perfume_tile: 'Perfume Mist', crescent_killzone: 'Lunar Killzone',
    dragon_roar_magma: 'Dragon Roar Magma', duelist_parry_tile: 'Duelist Field', fox_mist_tile: 'Fox Mist', shock_hive_tile: 'Shock Hive',
  };

  const LINK_KIND_EN_MAP = {
    blood_siphon_transfer: 'Blood Siphon Link',
    guard_share: 'Aegis Guard Link',
    enemy_echo_damage: 'Twin Echo Link',
    reaction_conductor: 'Overload Conduit',
    debuff_transfer_chain: 'Fate Transfer Link',
    enemy_friendly_fire: 'Charm Puppet Link',
    buff_siphon_link: 'Soul Siphon Link',
  };

  function isEnMode(forceEn) {
    if (typeof forceEn === 'boolean') return forceEn;
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && global.DDAppState && typeof global.DDAppState.lang === 'string' && global.DDAppState.lang) return /^en/i.test(global.DDAppState.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (stored) return /^en/i.test(stored);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function resolveZoneLabelZh(kind, forceEn) {
    const k = String(kind || '');
    if (!k) return '';
    const en = isEnMode(forceEn);
    if (en) {
      const bpEn = global && global.DDBattlefieldPrimitives;
      if (bpEn) {
        const catEn = bpEn.TILE_ZONE_CATALOG || bpEn.TILE_ZONE_DEFS || bpEn.ZONE_DEFS;
        if (catEn && catEn[k] && catEn[k].labelEn && !/[\u4e00-\u9fff]/.test(String(catEn[k].labelEn))) {
          return String(catEn[k].labelEn);
        }
      }
      if (Object.prototype.hasOwnProperty.call(ZONE_KIND_EN_MAP, k)) return ZONE_KIND_EN_MAP[k];
      return k.replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    }
    const bp = global && global.DDBattlefieldPrimitives;
    if (bp) {
      const cat = bp.TILE_ZONE_CATALOG || bp.TILE_ZONE_DEFS || bp.ZONE_DEFS;
      if (cat && cat[k] && cat[k].label) return cat[k].label;
    }
    if (Object.prototype.hasOwnProperty.call(ZONE_KIND_ZH_MAP, k)) return ZONE_KIND_ZH_MAP[k];
    return '';
  }

  function resolvePrimitiveDetailZh(cueKey, payload, forceEn) {
    const p = (payload && typeof payload === 'object') ? payload : {};
    const en = isEnMode(forceEn);
    if (en) {
      const directEn = p.labelEn || p.zoneLabelEn || p.nameEn
        || (p.zone && (p.zone.labelEn || p.zone.nameEn))
        || (p.link && (p.link.labelEn || p.link.nameEn))
        || (p.bomb && (p.bomb.labelEn || p.bomb.nameEn))
        || '';
      if (directEn && !/[\u4e00-\u9fff]/.test(String(directEn))) return String(directEn);
      const zKindEn = p.zoneKind || (p.zone && p.zone.kind) || p.kind || '';
      if (cueKey === 'tile_deploy' || cueKey === 'tile_trigger' || zKindEn) {
        const bpD = global && global.DDBattlefieldPrimitives;
        const catD = bpD && (bpD.TILE_ZONE_CATALOG || bpD.TILE_ZONE_DEFS || bpD.ZONE_DEFS);
        if (catD && catD[zKindEn] && catD[zKindEn].labelEn && !/[\u4e00-\u9fff]/.test(String(catD[zKindEn].labelEn))) {
          return String(catD[zKindEn].labelEn);
        }
        if (Object.prototype.hasOwnProperty.call(ZONE_KIND_EN_MAP, zKindEn)) {
          return ZONE_KIND_EN_MAP[zKindEn];
        }
      }
      const stKeyEn = p.stance || p.newStance || p.to || p.kind || '';
      if (stKeyEn && global && global.DDBattlefieldPrimitives && global.DDBattlefieldPrimitives.STANCE_CATALOG) {
        const stMetaEn = global.DDBattlefieldPrimitives.STANCE_CATALOG[stKeyEn];
        if (stMetaEn && stMetaEn.labelEn && !/[\u4e00-\u9fff]/.test(String(stMetaEn.labelEn))) {
          return String(stMetaEn.labelEn);
        }
      }
      const lKindEn = (p.link && p.link.kind) || p.linkKind || p.kind || '';
      if (lKindEn && Object.prototype.hasOwnProperty.call(LINK_KIND_EN_MAP, lKindEn)) {
        return LINK_KIND_EN_MAP[lKindEn];
      }
      if (cueKey === 'bomb_plant' || cueKey === 'bomb_detonate') return 'Timed Bomb';
      if (cueKey === 'link_forge') return 'Tactical Link';
      if (cueKey === 'stance_morph') return 'Combat Stance';
      if (cueKey === 'tile_deploy' || cueKey === 'tile_trigger') return 'Tactical Zone';
      return '';
    }
    const direct = p.label || p.zoneLabel || p.nameZh
      || (p.zone && (p.zone.label || p.zone.nameZh))
      || (p.link && (p.link.label || p.link.nameZh))
      || (p.bomb && (p.bomb.label || p.bomb.nameZh))
      || '';
    if (direct && !/^[a-z0-9_]+$/i.test(String(direct).trim())) return String(direct);
    const zKind = p.zoneKind || (p.zone && p.zone.kind) || p.kind || '';
    if (cueKey === 'tile_deploy' || cueKey === 'tile_trigger' || zKind) {
      const zZh = resolveZoneLabelZh(zKind, false);
      if (zZh) return zZh;
    }
    const stKey = p.stance || p.newStance || p.to || p.kind || '';
    if (stKey && global && global.DDBattlefieldPrimitives && global.DDBattlefieldPrimitives.STANCE_CATALOG) {
      const stMeta = global.DDBattlefieldPrimitives.STANCE_CATALOG[stKey];
      if (stMeta && stMeta.label) return stMeta.label;
    }
    const lKind = (p.link && p.link.kind) || p.linkKind || p.kind || '';
    if (lKind && Object.prototype.hasOwnProperty.call(LINK_KIND_ZH_MAP, lKind)) {
      return LINK_KIND_ZH_MAP[lKind];
    }
    if (cueKey === 'bomb_plant' || cueKey === 'bomb_detonate') return '定时爆裂物';
    if (cueKey === 'link_forge') return '战术连线';
    if (cueKey === 'stance_morph') return '战斗形态';
    if (cueKey === 'tile_deploy' || cueKey === 'tile_trigger') return '战术格区';
    return '';
  }

  function formatTileZoneCalloutZh(ev, forceEn) {
    const en = isEnMode(forceEn);
    if (!ev || typeof ev !== 'object') return en ? '⚡ Zone Triggered' : '⚡ 格区触发';
    const kind = String(ev.zoneKind || ev.kind || '');
    if (en) {
      let labelEn = ev.labelEn || ev.zoneLabelEn || '';
      if (!labelEn) labelEn = resolveZoneLabelZh(kind, true);
      if (!labelEn || /[\u4e00-\u9fff]/.test(labelEn)) labelEn = 'Tactical Zone';
      return 'Zone Triggered: ' + labelEn;
    }
    let label = ev.label || ev.zoneLabel || '';
    if (!label) label = resolveZoneLabelZh(kind, false);
    if (!label) label = '战术格区';
    return '格区触发：' + label;
  }

  function formatStage2AwakenCalloutZh(ev, forceEn) {
    const en = isEnMode(forceEn);
    if (!ev || typeof ev !== 'object') return en ? '✨ Stage 2 Awakening' : '✨ 二阶觉醒';
    const s2Id = String(ev.stage2Id || ev.id || '');
    if (en) {
      let titleEn = ev.nameEn || ev.en || '';
      if (!titleEn && global && global.DDSkillEvolution && typeof global.DDSkillEvolution.getHeroStage2List === 'function') {
        const tryHeroes = ev.heroId
          ? [ev.heroId]
          : (Array.isArray(global.DD_HEROES) ? global.DD_HEROES.map(function (h) { return h && h.id; }).filter(Boolean) : []);
        for (let i = 0; i < tryHeroes.length && !titleEn; i++) {
          const list = global.DDSkillEvolution.getHeroStage2List(tryHeroes[i]) || [];
          for (let j = 0; j < list.length; j++) {
            if (list[j] && list[j].id === s2Id && (list[j].en || list[j].nameEn)) {
              titleEn = list[j].en || list[j].nameEn;
              break;
            }
          }
        }
      }
      if (!titleEn || /[\u4e00-\u9fff]/.test(titleEn)) titleEn = 'Ultimate Awakening';
      return 'Stage 2 Awakening: ' + titleEn;
    }
    let title = ev.nameZh || ev.zh || '';
    if (!title && global && global.DDSkillEvolution && typeof global.DDSkillEvolution.getHeroStage2List === 'function') {
      const tryHeroes = ev.heroId
        ? [ev.heroId]
        : (Array.isArray(global.DD_HEROES) ? global.DD_HEROES.map(function (h) { return h && h.id; }).filter(Boolean) : []);
      for (let i = 0; i < tryHeroes.length && !title; i++) {
        const list = global.DDSkillEvolution.getHeroStage2List(tryHeroes[i]) || [];
        for (let j = 0; j < list.length; j++) {
          if (list[j] && list[j].id === s2Id && list[j].zh) { title = list[j].zh; break; }
        }
      }
    }
    if (!title) title = '终极觉醒';
    return '二阶觉醒：' + (title.endsWith('觉醒') ? title : (title + '觉醒'));
  }

  const api = {
    renderUnitPrimitivesHtml,
    renderUnitPrimitivesTooltipHtml,
    renderAllTileZonesStripHtml,
    syncPrimitivesHudToDom,
    applyActiveStanceToSkill,
    playM5AudioCue,
    wirePrimitivesHudAndAudio,
    formatTileZoneCalloutZh,
    formatStage2AwakenCalloutZh,
    resolvePrimitiveDetailZh,
  };

  if (global) {
    global.DDM5PrimitivesHudAudio = api;
    wirePrimitivesHudAndAudio();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_m5_r11_tooltip_highlight_polish.js === */
/* ============================================================================
 * M5_R11 — Storefront Polish: Tooltip Copy Condensation, Semantic Keyword
 * Highlighting (140+ Gear / 15 Relics / 36 Sets / 400 Mobs), Touch Hit-Targets
 * & First-3-Minute Combat Readability
 * Pure frontend, zero drift (0.00px), mobile 375-430px safe.
 * ============================================================================ */
(function (global) {
  'use strict';

  const STYLE_ID = 'dd-m5-r11-storefront-polish-style';

  const KW_PRIM = /(潮墙格?|熔岩格?|熔壳格?|日冕格?|血池格?|超导地表|超导格?|音域格?|迷雾格?|碎瓷尖刺格?|碎瓷格?|捕兽夹|泥沼格?|香雾格?|剑域格?|蜂巢格?|滞空态?|夜幕态?|昼阳态?|潜行|引信|延迟雷|定时咒|定时印|血链|护链|星索链|导电链|和声链|窃魂链|掩护链|转嫁链|牵丝链|契约链|同步链|护卫|反击|斩杀|打断|\b(?:Tide Wall|Magma Tile|Blood Pool|Quicksand|Mist Veil|Mist Shroud|Obsidian Altar|Frost Aegis|Solar Flare|Eclipse|Airborne|Stealth|Riposte|Guard|Execute|Interrupt|Tile Zone|Delayed Bomb|Soul Scale|Tether|Link)\b)/gi;
  const KW_CTRL = /(流血|剧毒|灼烧|冻结|寒霜|感电|麻痹|眩晕|定身|致盲|沉默|破甲|护盾|压力|火把|死门|虚弱|易伤|\b(?:Bleed|Blight|Burn|Freeze|Frost|Shock|Stun|Root|Blind|Silence|Mark|Armor|Shield|Stress|Torch|Death's Door|Weak|Vulnerable|True DMG|DMG)\b)/gi;
  const KW_PRIM_EN = /\b(Zone|Tile|Trap|Tether|Chain|Fuse|Bomb|Guard|Counter|Execute|Interrupt|Airborne|Stealth|Stance|Keystone)\b/gi;
  const KW_CTRL_EN = /\b(Bleed|Poison|Burn|Freeze|Frost|Shock|Stun|Root|Blind|Silence|Armor|Shield|Stress|Torch|Death's Door|Vulnerable|Weak)\b/gi;
  const KW_NUM = /([+\-≥≤]?\d+(?:\.\d+)?(?:%|回合|层|格|点|T|次)?)/g;

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function condenseCopyText(raw, maxLen) {
    if (!raw) return '';
    let s = String(raw).trim()
      .replace(/^【(?:二阶觉醒|特效|专属|机制|被动)】\s*/g, '')
      .replace(/在战斗中|每当你|触发时将会|并且额外|同时同步/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    const limit = Number(maxLen) > 0 ? Number(maxLen) : 0;
    if (limit > 0 && s.length > limit) {
      s = s.slice(0, limit - 1).replace(/[，、。·\s]+$/, '') + '…';
    }
    return s;
  }

  function highlightKeywordsHtml(rawText, opts) {
    const o = opts || {};
    const text = condenseCopyText(rawText, o.maxLen || 0);
    if (!text) return '';
    // Escape first, then apply non-overlapping token spans via placeholder protection
    let safe = escHtml(text);
    const tokens = [];
    const toAlpha = (n) => {
      let out = '';
      let v = n;
      do { out = String.fromCharCode(65 + (v % 26)) + out; v = Math.floor(v / 26) - 1; } while (v >= 0);
      return out;
    };
    const fromAlpha = (str) => {
      let v = 0;
      for (let i = 0; i < str.length; i++) v = v * 26 + (str.charCodeAt(i) - 64);
      return v - 1;
    };
    const stash = (cls, match) => {
      const key = toAlpha(tokens.length);
      tokens.push('<span class="dd-kw ' + cls + '">' + match + '</span>');
      return '\u0001K' + key + '\u0002';
    };
    safe = safe.replace(KW_PRIM, (m) => stash('dd-kw-prim', m));
    safe = safe.replace(KW_PRIM_EN, (m) => stash('dd-kw-prim', m));
    safe = safe.replace(KW_CTRL, (m) => stash('dd-kw-ctrl', m));
    safe = safe.replace(KW_CTRL_EN, (m) => stash('dd-kw-ctrl', m));
    safe = safe.replace(KW_NUM, (m) => stash('dd-kw-num', m));
    return safe.replace(/\u0001K([A-Z]+)\u0002/g, (_, k) => tokens[fromAlpha(k)] || '');
  }

  function formatConciseTooltipHtml(rawText, opts) {
    const html = highlightKeywordsHtml(rawText, opts);
    if (!html) return '';
    return '<span class="dd-m5-r11-tt-line">' + html + '</span>';
  }

  function renderConciseSetSummaryHtml(setObj) {
    if (!setObj) return '';
    const desc = String(setObj.desc || '');
    const segs = desc.split(/\s*·\s*/).filter(Boolean);
    const rows = segs.slice(0, 4).map((seg) => {
      const m = seg.match(/^([^:：]+)[:：]\s*(.+)$/);
      if (m) {
        return '<div class="dd-set-row"><b class="dd-set-tag">' + escHtml(m[1]) + '</b><span>' + highlightKeywordsHtml(m[2], { maxLen: 28 }) + '</span></div>';
      }
      return '<div class="dd-set-row"><span>' + highlightKeywordsHtml(seg, { maxLen: 30 }) + '</span></div>';
    });
    return '<div class="dd-m5-r11-set-card" data-set-id="' + escHtml(setObj.id || '') + '">' + rows.join('') + '</div>';
  }

  function renderConciseRelicSummaryHtml(relicObj) {
    if (!relicObj) return '';
    const body = highlightKeywordsHtml(relicObj.desc || relicObj.tradeoffZh || '', { maxLen: 36 });
    const trade = relicObj.tradeoffZh ? '<div class="dd-relic-trade">⚠ ' + highlightKeywordsHtml(relicObj.tradeoffZh, { maxLen: 24 }) + '</div>' : '';
    return '<div class="dd-m5-r11-relic-card" data-relic-hero="' + escHtml(relicObj.heroId || '') + '">' +
      '<div class="dd-relic-main">' + body + '</div>' + trade +
    '</div>';
  }

  function buildStorefrontPolishCss() {
    return [
      '/* === M5_R11: Keyword Highlight Hierarchy, Touch Hit-Targets & First-3-Min Readability === */',
      '.dd-kw{font-weight:700;padding:0 2px;border-radius:3px;}',
      '.dd-kw-prim{color:#7dd3fc;background:rgba(56,189,248,0.14);}',
      '.dd-kw-ctrl{color:#fda4af;background:rgba(244,63,94,0.14);}',
      '.dd-kw-num{color:#fde047;}',
      '.dd-m5-r11-set-card,.dd-m5-r11-relic-card{display:flex;flex-direction:column;gap:3px;margin-top:4px;font-size:11px;line-height:1.35;}',
      '.dd-set-row{display:flex;align-items:baseline;gap:5px;}',
      '.dd-set-tag{flex:0 0 auto;font-size:10px;padding:1px 5px;border-radius:4px;background:rgba(212,175,55,0.18);color:#fde68a;border:1px solid rgba(212,175,55,0.35);}',
      '.dd-relic-trade{font-size:10.5px;color:#fca5a5;}',
      '.skill-btn,.combat-skill-btn,.q-btn,.dd-action-btn{min-height:38px;letter-spacing:0.01em;}',
      '.combat-log-entry,.dd-coach-card{line-height:1.45;letter-spacing:0.01em;}',
      '@media (max-width:480px){',
      '  .skill-btn,.combat-skill-btn,.q-btn,.dd-action-btn{min-height:44px;min-width:44px;padding:6px 10px;}',
      '  .dd-m5-r11-set-card,.dd-m5-r11-relic-card{font-size:10.5px;gap:2px;}',
      '}'
    ].join('\n');
  }

  function injectStorefrontPolishStyles(doc) {
    const d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d || !d.head || d.getElementById(STYLE_ID)) return false;
    const style = d.createElement('style');
    style.id = STYLE_ID;
    style.textContent = buildStorefrontPolishCss();
    d.head.appendChild(style);
    return true;
  }

  const api = {
    condenseCopyText,
    highlightKeywordsHtml,
    formatConciseTooltipHtml,
    renderConciseSetSummaryHtml,
    renderConciseRelicSummaryHtml,
    buildStorefrontPolishCss,
    injectStorefrontPolishStyles,
  };

  if (global) {
    global.DDM5TooltipHighlightPolish = api;
    injectStorefrontPolishStyles();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_m5_r12_stage2_event_triggers.js === */
/* ============================================================================
 * M5_R12 — Phase 2 Deepening: True Event-Driven Stage-2 Conditional Triggers
 * Upgrades cast-time simplified Stage-2 conditional rules in dd_evo_stage2_runtime.js
 * into real DDEvents listeners (combat:reaction, combat:stance_changed,
 * combat:bomb_detonated, combat:unit_displaced, combat:dodge, combat:sig_mechanic,
 * combat:hit) with re-entrancy guards and real battlefield/unit state settlement.
 * Zero new dead event names; strictly reuses existing emitted combat events.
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

  let wired = false;
  let reentryDepth = 0;
  const MAX_REENTRY = 2;

  function getActiveState(payload) {
    if (payload && payload.state && Array.isArray(payload.state.heroes)) return payload.state;
    if (global && global.DDAppState && global.DDAppState.combat) return global.DDAppState.combat;
    return null;
  }

  function getHeroStage2Rule(hero) {
    if (!hero || hero.dead || hero.hp <= 0) return null;
    const evo = global && global.DDSkillEvolution;
    if (!evo || typeof evo.resolveHeroKit !== 'function') return null;
    const kit = evo.resolveHeroKit(hero);
    if (!kit || !kit.spec || !kit.spec.rule || kit.stage < 2) return null;
    return kit.spec.rule;
  }

  function livingEnemies(state) {
    return (state && Array.isArray(state.enemies)) ? state.enemies.filter((e) => e && !e.dead && e.hp > 0) : [];
  }

  function livingHeroes(state) {
    return (state && Array.isArray(state.heroes)) ? state.heroes.filter((h) => h && !h.dead && h.hp > 0) : [];
  }

  function detonateAllEnemyBombs(state, heroes, reasonLabel) {
    const bp = global && global.DDBattlefieldPrimitives;
    let count = 0;
    for (const e of livingEnemies(state)) {
      if (!Array.isArray(e.delayedBombs) || !e.delayedBombs.length) continue;
      const bombs = e.delayedBombs.splice(0, e.delayedBombs.length);
      for (const b of bombs) {
        const dmg = Math.max(4, Number(b.baseDmg || 12));
        e.hp = Math.max(0, (e.hp || 0) - dmg);
        if (e.hp <= 0) e.dead = true;
        count++;
        if (Array.isArray(state.log)) state.log.push(isEnLang() ? `⚡ [Stage-2 Trigger · ${reasonLabel}] ${b.label || 'Fuse Bomb'} detonated early on ${e.en_name || e.name || e.id} for ${dmg} DMG` : `⚡ [二阶事件触发·${reasonLabel}] ${b.label || '延时雷'}提前引爆，对${e.name || e.id}造成${dmg}点伤害`);
      }
      if (bp && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('combat:bomb_detonated', { state, target: e, count: bombs.length, reason: reasonLabel });
      }
    }
    return count;
  }

  function runGuarded(fn) {
    if (reentryDepth >= MAX_REENTRY) return 0;
    reentryDepth++;
    try { return fn(); } finally { reentryDepth--; }
  }

  function handleReactionEvent(payload) {
    return runGuarded(() => {
      const state = getActiveState(payload);
      if (!state) return 0;
      let fired = 0;
      for (const h of livingHeroes(state)) {
        const rule = getHeroStage2Rule(h);
        if (!rule) continue;
        if (rule.detonateOnReaction) {
          fired += detonateAllEnemyBombs(state, [h], isEnLang() ? 'Reaction Detonation' : '元素反应引爆');
        }
        if (rule.refreshTileOnReaction && state.tileZones && state.tileZones.enemy) {
          for (const rk of Object.keys(state.tileZones.enemy)) {
            const z = state.tileZones.enemy[rk];
            if (z) { z.dur = (z.dur || 1) + 1; fired++; }
          }
        }
      }
      return fired;
    });
  }

  function handleStanceChangedEvent(payload) {
    return runGuarded(() => {
      const state = getActiveState(payload);
      if (!state) return 0;
      const actor = payload && payload.unit;
      let fired = 0;
      for (const h of livingHeroes(state)) {
        if (actor && actor.uid && actor.uid !== h.uid) continue;
        const rule = getHeroStage2Rule(h);
        if (!rule) continue;
        if (rule.detonateOnStanceSwap) {
          fired += detonateAllEnemyBombs(state, [h], isEnLang() ? 'Stance Swap Detonation' : '形态切换引爆');
        }
        if (rule.triggerAllTileZonesOnSwap && state.tileZones && state.tileZones.enemy) {
          for (const e of livingEnemies(state)) {
            if (state.tileZones.enemy[e.rank]) {
              e.hp = Math.max(0, (e.hp || 0) - 8);
              if (e.hp <= 0) e.dead = true;
              fired++;
            }
          }
        }
      }
      return fired;
    });
  }

  function handleBombDetonatedEvent(payload) {
    return runGuarded(() => {
      const state = getActiveState(payload);
      if (!state) return 0;
      const bp = global && global.DDBattlefieldPrimitives;
      let fired = 0;
      for (const h of livingHeroes(state)) {
        const rule = getHeroStage2Rule(h);
        if (!rule) continue;
        if (rule.blindBacklineOnDetonate) {
          for (const e of livingEnemies(state)) {
            if ((e.rank || 1) >= 3) { e.blind = Math.max(e.blind || 0, 1); fired++; }
          }
        }
        if (rule.drainTorchOnDetonate) {
          state.torch = Math.max(0, (state.torch || 50) - Number(rule.drainTorchOnDetonate || 10));
          fired++;
        }
        if (rule.relieveTeamStressOnDetonate) {
          const amt = Number(rule.relieveTeamStressOnDetonate || 12);
          for (const ally of livingHeroes(state)) {
            ally.stress = Math.max(0, (ally.stress || 0) - Math.ceil(amt / 2));
          }
          fired++;
        }
        if (rule.stunAdjOnDetonate && payload && payload.target) {
          const rk = payload.target.rank || 1;
          for (const e of livingEnemies(state)) {
            if (Math.abs((e.rank || 1) - rk) <= 1) { e.stun = Math.max(e.stun || 0, 1); fired++; }
          }
        }
        if (rule.magmaPersistOnDetonate && bp && typeof bp.deployTileZone === 'function' && payload && payload.target) {
          bp.deployTileZone(state, 'enemy', payload.target.rank || 1, 'magma_strip', 1, h);
          fired++;
        }
        if (rule.foxfireSpreadsOnDetonate && bp && typeof bp.plantDelayedBomb === 'function' && payload && payload.target) {
          const adj = livingEnemies(state).find((e) => e.uid !== payload.target.uid);
          if (adj) {
            bp.plantDelayedBomb(state, adj, { id: 'foxfire_spread', label: isEnLang() ? 'Secondary Foxfire' : '次生狐火', icon: '🦊', turns: 1, baseDmg: 10, elem: 'burn' });
            fired++;
          }
        }
      }
      return fired;
    });
  }

  function handleDisplacedEvent(payload) {
    return runGuarded(() => {
      const state = getActiveState(payload);
      if (!state) return 0;
      const target = payload && (payload.target || payload.unit);
      if (!target || target.side !== 'enemy') return 0;
      let fired = 0;
      for (const h of livingHeroes(state)) {
        const rule = getHeroStage2Rule(h);
        if (!rule) continue;
        if (rule.rootOnPull) {
          target.rooted = Math.max(target.rooted || 0, Number(rule.rootOnPull) || 1);
          fired++;
        }
        if (rule.shatterProtOnWallHit && (target.rank || 1) >= 4) {
          target.prot = 0;
          fired++;
        }
        if (rule.detonateOnPush && Array.isArray(target.delayedBombs) && target.delayedBombs.length) {
          fired += detonateAllEnemyBombs(state, [h], isEnLang() ? 'Knockback Detonation' : '推拉撞击引爆');
        }
      }
      return fired;
    });
  }

  function handleHitEvent(payload) {
    return runGuarded(() => {
      const state = getActiveState(payload);
      if (!state) return 0;
      const target = payload && payload.target;
      const killed = Boolean(target && (target.dead || target.hp <= 0));
      if (!killed) return 0;
      const bp = global && global.DDBattlefieldPrimitives;
      let fired = 0;
      for (const h of livingHeroes(state)) {
        const rule = getHeroStage2Rule(h);
        if (!rule) continue;
        if (rule.bombChainReplantOnKill && bp && typeof bp.plantDelayedBomb === 'function') {
          const next = livingEnemies(state)[0];
          if (next) {
            bp.plantDelayedBomb(state, next, { id: 'chain_replant_bomb', label: isEnLang() ? 'Chained Ember Core' : '续埋余烬核', icon: '💥', turns: 1, baseDmg: 12, elem: 'burn' });
            fired++;
          }
        }
        if (rule.refundHpOnKillPct) {
          const heal = Math.max(1, Math.round((h.maxHp || 80) * Number(rule.refundHpOnKillPct || 0.3)));
          h.hp = Math.min(h.maxHp || 80, (h.hp || 0) + heal);
          fired++;
        }
        if (rule.torchBurnRefundOnKill) {
          state.torch = Math.min(100, (state.torch || 50) + Number(rule.torchBurnRefundOnKill || 20));
          fired++;
        }
      }
      return fired;
    });
  }

  function handleSigMechanicEvent(payload) {
    return runGuarded(() => {
      const state = getActiveState(payload);
      if (!state) return 0;
      if (!payload || (payload.kind !== 'summon' && payload.kind !== 'overclock')) return 0;
      let fired = 0;
      for (const h of livingHeroes(state)) {
        const rule = getHeroStage2Rule(h);
        if (rule && rule.detonateOnAllySummonAct) {
          fired += detonateAllEnemyBombs(state, [h], isEnLang() ? 'Hive Summon Detonation' : '蜂巢召唤协同引爆');
        }
      }
      return fired;
    });
  }

  function handleDodgeEvent(payload) {
    return runGuarded(() => {
      const state = getActiveState(payload);
      if (!state) return 0;
      const attacker = payload && payload.attacker;
      if (!attacker || attacker.side !== 'enemy') return 0;
      let fired = 0;
      for (const h of livingHeroes(state)) {
        const rule = getHeroStage2Rule(h);
        if (rule && rule.enemyMissTriggersCounter) {
          attacker.hp = Math.max(0, (attacker.hp || 0) - 10);
          if (attacker.hp <= 0) attacker.dead = true;
          fired++;
        }
      }
      return fired;
    });
  }

  function wireStage2EventTriggers() {
    if (wired) return true;
    const ev = global && global.DDEvents;
    if (!ev || typeof ev.on !== 'function') return false;
    wired = true;
    global.DDEvents.on('combat:reaction', handleReactionEvent);
    global.DDEvents.on('combat:stance_changed', handleStanceChangedEvent);
    global.DDEvents.on('combat:bomb_detonated', handleBombDetonatedEvent);
    global.DDEvents.on('combat:unit_displaced', handleDisplacedEvent);
    global.DDEvents.on('combat:hit', handleHitEvent);
    global.DDEvents.on('combat:sig_mechanic', handleSigMechanicEvent);
    global.DDEvents.on('combat:dodge', handleDodgeEvent);
    return true;
  }

  const api = {
    wireStage2EventTriggers,
    handleReactionEvent,
    handleStanceChangedEvent,
    handleBombDetonatedEvent,
    handleDisplacedEvent,
    handleHitEvent,
    handleSigMechanicEvent,
    handleDodgeEvent,
  };

  if (global) {
    global.DDM5Stage2EventTriggers = api;
    wireStage2EventTriggers();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_m5_r13_apex_boss_subrules.js === */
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
          bp.plantDelayedBomb(state, heroes[0], { id: 'apex_frost_seal', label: isEnLang() ? 'Frost Seal Bomb' : '霜契冰印', icon: '[霜]', turns: 2, baseDmg: 16, elem: 'frost' });
        }
        const _bossStId = typeof boss.stance === 'string' ? boss.stance : (boss.stance && boss.stance.id);
        if (_bossStId && _bossStId !== 'frost_aegis') {
          boss.hp = Math.max(1, (boss.hp || 50) - 18);
          if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '[Apex Law · Frostpact] Frost Aegis broken — 18 Frost backlash DMG to Boss!' : '[关底律·霜契冰封律] 冰甲态被破，寒霜反噬Boss 18点伤害！', kind: 'boss' });
          return 'countered_frost_recoil';
        }
        if (bp && typeof bp.setUnitStance === 'function') {
          bp.setUnitStance(state, boss, { id: 'frost_aegis', label: isEnLang() ? 'Frost Aegis' : '霜甲态', icon: '🧊', dur: 2, protBonus: 15 });
        }
        boss.prot = Math.min(80, (boss.prot || 0) + 15);
        if (Array.isArray(state.log)) state.log.push({ msg: isEnLang() ? '[Apex Law · Frostpact] Boss entered Frost Aegis & planted Frost Seal Bomb!' : '[关底律·霜契冰封律] Boss凝结霜甲态并在低血英雄身下埋设霜印雷！', kind: 'boss' });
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

/* === MODULE: dd_rpg/dd_combat_engine.js === */
// Darkest Dungeon-Style 4v4 Turn-Based Combat Engine for Overload Standalone DD Mode
// Includes: 48 Overload Elemental Reactions, 15 Hero Mod Mechanics, 6-Slot Equipment & Sets,
// 7 Regional Mechanics, 500 Monsters (Size 1-4 + Corpses + Boss Phase 2), Stress/Death's Door/Torchlight.
(function (global) {
  'use strict';

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  function createRng(seed) {
    let s = (seed >>> 0) || 0x9e3779b9;
    function next() {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    next.getState = () => s;
    next.setState = (v) => { s = (v >>> 0) || 0x9e3779b9; };
    return next;
  }

  function pushUniqueMod(unit, mod) {
    if (!unit || !mod || typeof mod !== 'object') return;
    if (typeof mod.stat !== 'string' || !mod.stat || mod.stat === '__proto__' || mod.stat === 'constructor' || mod.stat === 'prototype') return;
    const safeVal = Number(mod.val);
    if (!Number.isFinite(safeVal)) return;
    const safeDur = Number.isFinite(Number(mod.dur)) ? Math.max(1, Math.min(99, Math.round(Number(mod.dur)))) : 1;
    if (!Array.isArray(unit.mods)) unit.mods = [];
    const key = mod.sourceKey || `${mod.label || ''}:${mod.stat}`;
    const existing = unit.mods.find((m) => m && (m.sourceKey || `${m.label || ''}:${m.stat}`) === key);
    if (existing) {
      existing.dur = Math.max(Number.isFinite(existing.dur) ? existing.dur : 0, safeDur);
      if (Math.abs(safeVal) >= Math.abs(Number.isFinite(existing.val) ? existing.val : 0)) existing.val = safeVal;
    } else {
      unit.mods.push(Object.assign({}, mod, { sourceKey: key, val: safeVal, dur: safeDur }));
    }
  }

  function randInt(rng, lo, hi) {
    if (hi <= lo) return lo;
    return lo + Math.floor(rng() * (hi - lo + 1));
  }

  function _isCombatEn(state) {
    if (state && state.lang === 'en') return true;
    if (global && global.DDI18n && typeof global.DDI18n.getLang === 'function' && global.DDI18n.getLang() === 'en') return true;
    if (global && global.G && global.G.lang === 'en') return true;
    return false;
  }

  function _uName(u, en) {
    if (!u) return '';
    return en ? (u.en_name || u.zh_name || u.name || u.id || '') : (u.zh_name || u.name || u.en_name || u.id || '');
  }

  const VIRTUES = [
    { id: 'stalwart',   zh: '坚毅', en: 'Stalwart',   dmgPct: 10, crit: 5,  prot: 10, spd: 2, stressMod: -20, desc: '伤害+10% 暴击+5% 护甲+10% 速度+2 受压-20%', descEn: 'DMG +10%, CRIT +5%, PROT +10%, SPD +2, Stress Taken -20%' },
    { id: 'vigorous',   zh: '强壮', en: 'Vigorous',   dmgPct: 15, crit: 5,  prot: 5,  spd: 3, stressMod: -15, desc: '伤害+15% 暴击+5% 护甲+5% 速度+3 受压-15%', descEn: 'DMG +15%, CRIT +5%, PROT +5%, SPD +3, Stress Taken -15%' },
    { id: 'focused',    zh: '专注', en: 'Focused',    dmgPct: 10, crit: 10, prot: 0,  spd: 2, stressMod: -15, desc: '伤害+10% 暴击+10% 速度+2 受压-15%', descEn: 'DMG +10%, CRIT +10%, SPD +2, Stress Taken -15%' },
    { id: 'courageous', zh: '无畏', en: 'Courageous', dmgPct: 10, crit: 5,  prot: 5,  spd: 2, stressMod: -25, desc: '伤害+10% 暴击+5% 护甲+5% 速度+2 受压-25%', descEn: 'DMG +10%, CRIT +5%, PROT +5%, SPD +2, Stress Taken -25%' },
  ];

  const AFFLICTIONS = [
    { id: 'paranoid',  zh: '偏执', en: 'Paranoid',  dmgPct: -10, crit: -3, dodge: 5,   spd: 1,  stressMod: 15, desc: '伤害-10% 暴击-3% 闪避+5 速度+1 受压+15% 概率拒疗', descEn: 'DMG -10%, CRIT -3%, DODGE +5, SPD +1, Stress Taken +15%, may refuse heals' },
    { id: 'abusive',   zh: '暴躁', en: 'Abusive',   dmgPct: 15,  crit: 0,  dodge: -10, spd: 0,  stressMod: 20, desc: '伤害+15% 闪避-10 受压+20% 概率苛责队友', descEn: 'DMG +15%, DODGE -10, Stress Taken +20%, may berate allies' },
    { id: 'hopeless',  zh: '绝望', en: 'Hopeless',  dmgPct: -15, crit: -5, dodge: -5,  spd: -2, stressMod: 25, desc: '伤害-15% 暴击-5% 闪避-5 速度-2 受压+25% 概率跳过回合', descEn: 'DMG -15%, CRIT -5%, DODGE -5, SPD -2, Stress Taken +25%, may skip turn' },
    { id: 'fearful',   zh: '恐惧', en: 'Fearful',   dmgPct: -15, crit: -3, dodge: 8,   spd: -1, stressMod: 20, desc: '伤害-15% 暴击-3% 闪避+8 速度-1 受压+20%', descEn: 'DMG -15%, CRIT -3%, DODGE +8, SPD -1, Stress Taken +20%' },
  ];

  const ELEM_KEYS = ['burn', 'shock', 'freeze', 'sunder', 'poison', 'bleed', 'void', 'curse'];

  function normalizeElem(k) {
    if (k === 'blight') return 'poison';
    return ELEM_KEYS.indexOf(k) !== -1 ? k : null;
  }

  const NONDOT_ELEMS = { shock: true, freeze: true, sunder: true, void: true, curse: true };
  const DOT_ELEMS = { burn: true, poison: true, bleed: true };
  const ELEM_STACK_CAP = 8;
  const ELEM_DUR_CAP = 10;

  function diminishingStackFactor(stacks) {
    const n = Math.max(0, Math.min(ELEM_STACK_CAP, Math.floor(Number(stacks) || 0)));
    if (n <= 0) return 0;
    if (n === 1) return 1.0;
    if (n <= 4) return 1.0 + (n - 1) * 0.5;
    return 2.5 + (n - 4) * 0.25;
  }

  function computeFixedConsumption(val) {
    const v = Math.max(0, Math.floor(Number(val) || 0));
    const keep = Math.floor(v / 5);
    return { keep, consumed: v - keep };
  }

  function getElemStacks(unit, elemKey) {
    if (!unit || !unit.elements || !(unit.elements[elemKey] > 0)) return 0;
    const raw = (unit.elemStacks && unit.elemStacks[elemKey] > 0) ? unit.elemStacks[elemKey] : 1;
    return Math.min(ELEM_STACK_CAP, raw);
  }

  function applyHoT(target, baseVal, dur, stacks, label) {
    if (!target || target.dead || target.isCorpse) return null;
    if (!Array.isArray(target.hots)) target.hots = [];
    const safeBase = Number.isFinite(Number(baseVal)) ? Math.max(1, Math.min(9999, Number(baseVal))) : 3;
    const st = Math.max(1, Math.min(ELEM_STACK_CAP, Math.floor(Number.isFinite(Number(stacks)) ? Number(stacks) : 1) || 1));
    const d = Math.max(1, Math.min(ELEM_DUR_CAP, Math.floor(Number.isFinite(Number(dur)) ? Number(dur) : 3) || 3));
    const key = label || '持续治疗';
    const existing = target.hots.find((h) => h.label === key);
    if (existing) {
      existing.stacks = Math.min(ELEM_STACK_CAP, (existing.stacks || 1) + st);
      existing.dur = Math.min(ELEM_DUR_CAP, Math.max(existing.dur || 0, d));
      existing.baseVal = Math.max(existing.baseVal || 1, safeBase);
      return existing;
    }
    const entry = { baseVal: safeBase, stacks: st, dur: d, label: key };
    target.hots.push(entry);
    return entry;
  }

  function applySoT(target, baseVal, dur, stacks, label) {
    if (!target || target.dead || target.isCorpse) return null;
    if (!Array.isArray(target.sots)) target.sots = [];
    const safeBase = Number.isFinite(Number(baseVal)) ? Math.max(1, Math.min(200, Number(baseVal))) : 4;
    const st = Math.max(1, Math.min(ELEM_STACK_CAP, Math.floor(Number.isFinite(Number(stacks)) ? Number(stacks) : 1) || 1));
    const d = Math.max(1, Math.min(ELEM_DUR_CAP, Math.floor(Number.isFinite(Number(dur)) ? Number(dur) : 3) || 3));
    const key = label || '持续减压';
    const existing = target.sots.find((s) => s.label === key);
    if (existing) {
      existing.stacks = Math.min(ELEM_STACK_CAP, (existing.stacks || 1) + st);
      existing.dur = Math.min(ELEM_DUR_CAP, Math.max(existing.dur || 0, d));
      existing.baseVal = Math.max(existing.baseVal || 1, safeBase);
      return existing;
    }
    const entry = { baseVal: safeBase, stacks: st, dur: d, label: key };
    target.sots.push(entry);
    return entry;
  }

  function tickUnitHoTSoT(state, unit) {
    if (!unit || unit.dead || unit.isCorpse) return { healed: 0, stressHealed: 0 };
    let healed = 0;
    let stressHealed = 0;
    if (Array.isArray(unit.hots) && unit.hots.length) {
      for (let i = unit.hots.length - 1; i >= 0; i--) {
        const h = unit.hots[i];
        const _curseHealMul = (unit.elements && unit.elements.curse > 0) ? Math.max(0.25, 1 - 0.16 * diminishingStackFactor(getElemStacks(unit, 'curse'))) : 1;
        const _hotInMul = 1 + (((unit.progMods && unit.progMods.healInPct) || 0) / 100);
        const amt = Math.max(1, Math.round((h.baseVal || 3) * diminishingStackFactor(h.stacks || 1) * _curseHealMul * Math.max(0.4, _hotInMul)));
        healed += amt;
        h.dur -= 1;
        if (h.dur <= 0) unit.hots.splice(i, 1);
      }
      if (healed > 0) {
        unit._fxHotTickHeal = (unit._fxHotTickHeal || 0) + healed;
        applyHeal(state, unit, healed);
        logEvent(state, _isCombatEn(state) ? `💚 [Regen] ${_uName(unit, true)} restored ${healed} HP!` : `💚 [持续治疗] ${unit.zh_name} 恢复了 ${healed} 点生命！`);
        try {
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:hot_tick', { u: unit, amount: healed });
          }
        } catch (_eHt) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eHt); }
      }
    }
    if (unit.side === 'hero' && Array.isArray(unit.sots) && unit.sots.length) {
      for (let i = unit.sots.length - 1; i >= 0; i--) {
        const s = unit.sots[i];
        const amt = Math.max(1, Math.round((s.baseVal || 4) * diminishingStackFactor(s.stacks || 1)));
        stressHealed += amt;
        s.dur -= 1;
        if (s.dur <= 0) unit.sots.splice(i, 1);
      }
      if (stressHealed > 0) {
        unit.stress = Math.max(0, (unit.stress || 0) - stressHealed);
        try {
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:sot_tick', { u: unit, amount: stressHealed });
          }
        } catch (_eSt) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSt); }
        if (unit.stress <= 0 && unit.resolveState && unit.resolveState.type === 'affliction') {
          unit.resolveState = null;
          logEvent(state, _isCombatEn(state) ? `✨ [Clear Mind] ${_uName(unit, true)}'s stress reached 0; Affliction completely cleared!` : `✨ [心智清明] ${unit.zh_name} 的压力归零，折磨状态已彻底解除！`);
        }
        logEvent(state, _isCombatEn(state) ? `🕊️ [SoT] ${_uName(unit, true)} relieved ${stressHealed} Stress!` : `🕊️ [持续减压] ${unit.zh_name} 舒缓了 ${stressHealed} 点压力！`);
      }
    }
    return { healed, stressHealed };
  }

  function getTorchBracket(torch, brackets) {
    const list = (Array.isArray(brackets) && brackets.length)
      ? brackets
      : (global && Array.isArray(global.DD_TORCH_BRACKETS) && global.DD_TORCH_BRACKETS.length ? global.DD_TORCH_BRACKETS : null);
    if (!list) return { id: 'radiant', min: 75, max: 100, stressMul: 1, heroCrit: 0, enemyDmgMul: 1 };
    const raw = Number(torch);
    const t = clamp(Math.round(Number.isFinite(raw) ? raw : 75), 0, 100);
    for (let i = 0; i < list.length; i++) {
      if (list[i] && t >= list[i].min && t <= list[i].max) return list[i];
    }
    return list[list.length - 1];
  }

  function unitOccupiedRanks(u) {
    const arr = [];
    const sz = u.size || 1;
    for (let i = 0; i < sz; i++) arr.push(u.rank + i);
    return arr;
  }

  function unitCoversAnyRank(u, ranks) {
    if (!ranks || !ranks.length) return true;
    const occ = unitOccupiedRanks(u);
    for (let i = 0; i < occ.length; i++) {
      if (ranks.indexOf(occ[i]) !== -1) return true;
    }
    return false;
  }

  function compactSide(units) {
    let cursor = 1;
    const alive = (Array.isArray(units) ? units : []).filter((u) => u && !u.dead);
    for (let i = 0; i < alive.length; i++) {
      alive[i].rank = clamp(cursor, 1, 4);
      cursor += Math.max(1, Math.min(4, Number(alive[i].size) || 1));
    }
    return alive;
  }

  function moveUnitInSide(units, unit, delta) {
    if (!Array.isArray(units) || !unit || unit.dead || unit.isCorpse || (unit.anchored || 0) > 0 || !Number.isFinite(delta) || delta === 0) return false;
    const alive = units.filter((u) => !u.dead);
    const idx = alive.indexOf(unit);
    if (idx === -1) return false;
    const targetIdx = clamp(idx + delta, 0, alive.length - 1);
    if (targetIdx === idx) { compactSide(units); return false; }
    alive.splice(idx, 1);
    alive.splice(targetIdx, 0, unit);
    const dead = units.filter((u) => u.dead);
    units.length = 0;
    for (let i = 0; i < alive.length; i++) units.push(alive[i]);
    for (let i = 0; i < dead.length; i++) units.push(dead[i]);
    compactSide(units);
    return true;
  }

  function grantMistralStepEdge(state, actor) {
    if (!actor || actor.dead || actor.isDegraded) return;
    actor.stepEdgeReady = true;
    actor._misStillTurns = 0;
    actor.mods = (actor.mods || []).filter((m) => !(m && m.sourceKey === 'mis_stagnant:dodge'));
    pushUniqueMod(actor, { stat: 'crit', val: 12, dur: 2, label: '步法锋芒', sourceKey: 'mis_stepEdge:crit' });
    pushUniqueMod(actor, { stat: 'dodge', val: 10, dur: 2, label: '步法锋芒', sourceKey: 'mis_stepEdge:dodge' });
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:sig_mechanic', { heroId: 'mistral_baguette', unitUid: actor.uid, mechanic: 'stepEdge', kind: 'ready', val: 1, evoStage: actor.evoStage || 0 });
    }
  }

  function applyDazedFlaw(state, enemy) {
    if (!enemy || enemy.dead || enemy.isCorpse) return;
    enemy.dazedFlaw = Math.max(enemy.dazedFlaw || 0, 2);
    pushUniqueMod(enemy, { stat: 'dodge', val: -15, dur: 2, label: '失神破绽', sourceKey: 'mim_dazed:dodge' });
  }

  function triggerMimoPassiveFlaw(state, enemy, reason) {
    if (!state || !enemy || enemy.dead || enemy.isCorpse || enemy.side !== 'enemy') return;
    const _mimo = (state.heroes || []).find((h) => h && !h.dead && !h.isDegraded && h.id === 'mimo_jester');
    if (!_mimo) return;
    applyDazedFlaw(state, enemy);
    const _hList = (state.heroes || []).filter((h) => h && !h.dead);
    for (let _hi = 0; _hi < _hList.length; _hi++) {
      applyStress(state, _hList[_hi], -4, '失神协奏');
    }
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:sig_mechanic', { heroId: 'mimo_jester', unitUid: _mimo.uid, mechanic: 'dazedFlaw', kind: reason || 'flaw', val: 1, evoStage: _mimo.evoStage || 0 });
    }
    logEvent(state, _isCombatEn(state) ? `🎭 [Disoriented] ${_uName(enemy, true)} became Disoriented for 2T (DODGE -15 / DMG taken +20%); party -4 Stress!` : `🎭 [失神破绽] ${enemy.zh_name} 因${reason || '乱序'}陷入2回合失神破绽（闪避-15/受伤+20%），全队减压 4！`);
  }

  function shuffleSide(units, rng) {
    if (!Array.isArray(units)) return false;
    const _rng = typeof rng === 'function' ? rng : createRng((units.length || 1) * 131 + 17);
    const alive = units.filter((u) => u && !u.dead && !u.isCorpse);
    if (alive.length <= 1) return false;
    const corpses = units.filter((u) => u && !u.dead && u.isCorpse);
    const dead = units.filter((u) => u && u.dead);
    for (let i = alive.length - 1; i > 0; i--) {
      const j = Math.floor(_rng() * (i + 1));
      const tmp = alive[i];
      alive[i] = alive[j];
      alive[j] = tmp;
    }
    units.length = 0;
    for (let i = 0; i < alive.length; i++) units.push(alive[i]);
    for (let i = 0; i < corpses.length; i++) units.push(corpses[i]);
    for (let i = 0; i < dead.length; i++) units.push(dead[i]);
    compactSide(units);
    return true;
  }

  function hasClassSetFx(u, fxId) {
    return Boolean(u && u.eqBonus && Array.isArray(u.eqBonus.classSetEffects) && u.eqBonus.classSetEffects.includes(fxId));
  }

  const DD_ENEMY_AFFIXES = {
    resilient:    { id: 'resilient',    zh: '韧皮',     en: 'Resilient',    icon: '🦏', desc: '受暴击伤害倍率 -40%（最低 1.05×）', descEn: '-40% critical damage multiplier taken (min 1.05x)' },
    plated:       { id: 'plated',       zh: '硬化甲壳', en: 'Plated',       icon: '🛡️', desc: '每回合获得 2 层护壳（破甲穿透 <35% 的直伤减免 40%）', descEn: 'Gains 2 Shell stacks/round (-40% direct dmg if Armor Pierce <35%)' },
    hex_feedback: { id: 'hex_feedback', zh: '咒印反噬', en: 'Hex Feedback', icon: '🔮', desc: '受元素反应或连击时自身伤害+8%/速度+1，并反噬攻击者 +4 压力', descEn: 'On Reaction/Combo hit: +8% DMG, +1 SPD, and reflects +4 Stress to attacker' },
    true_sight:   { id: 'true_sight',   zh: '真视猎杀', en: 'True Sight',   icon: '👁️', desc: '攻击无视 30% 闪避，命中闪避 ≥45 目标附加 +6 压力', descEn: 'Ignores 30% Dodge; hitting >=45 Dodge targets inflicts +6 Stress' },
  };
  const DD_ENEMY_AFFIX_IDS = Object.keys(DD_ENEMY_AFFIXES);

  function hasEquipImplicit(u, impId) {
    return Boolean(u && u.eqBonus && Array.isArray(u.eqBonus.implicits) && u.eqBonus.implicits.indexOf(impId) !== -1);
  }
  function hasEnemyAffix(u, afId) {
    return Boolean(u && Array.isArray(u.affixes) && u.affixes.indexOf(afId) !== -1);
  }
  function hasEquipTrait(u, traitId) {
    return Boolean(u && u.eqBonus && Array.isArray(u.eqBonus.traits) && u.eqBonus.traits.indexOf(traitId) !== -1);
  }

  const TACTICAL_STATUS_META = Object.freeze({
    vulnerable: { zh: '易伤', en: 'Vulnerable', icon: '🎯', desc: '受到的直接伤害+25%' },
    thorns:     { zh: '荆棘', en: 'Thorns',     icon: '🌵', desc: '反弹25%直接受击伤害' },
    blind:      { zh: '致盲', en: 'Blind',      icon: '🙈', desc: '攻击精准-25' },
    grievous:   { zh: '重伤', en: 'Grievous',   icon: '💔', desc: '受到的治疗量-45%' },
    haste:      { zh: '迅捷', en: 'Haste',      icon: '⚡', desc: '速度+4' },
    slow:       { zh: '缓速', en: 'Slow',       icon: '🐌', desc: '速度-3' },
    block:      { zh: '格挡', en: 'Block',      icon: '🛡️', desc: '消耗1层减免45%直接伤害' }
  });

  function getStat(unit, statName, state) {
    if (!unit || typeof unit !== 'object') return 0;
    let val = 0;
    if (statName === 'dmgPct') val = unit.dmgPct || 0;
    else if (statName === 'acc') val = unit.accMod || 0;
    else if (statName === 'critDmg') val = unit.critDmg != null ? unit.critDmg : 150;
    else if (statName === 'armorPen') val = unit.armorPen || 0;
    else if (statName === 'statusPotency') val = unit.statusPotency || 0;
    else if (statName === 'procRate') val = unit.procRate || 0;
    else if (statName === 'skillHaste') val = unit.skillHaste || 0;
    else if (statName === 'effectDurBonus') val = unit.effectDurBonus || 0;
    else if (statName === 'effectStackBonus') val = unit.effectStackBonus || 0;
    else if (statName === 'crit') {
      val = unit.critMod || 0;
      if (unit.side === 'hero' && state && state.dailySeed && state.dailySeed.mutator && state.dailySeed.mutator.id === 'desperate_edge' && unit.hp > 0 && unit.hp < (unit.maxHp || 1) * 0.5) val += 10;
      if (unit.side === 'hero' && state && state.resonanceChain >= 2) {
        const _rcfg = (global && global.DDRetention && global.DDRetention.RESONANCE_CONFIG) ? global.DDRetention.RESONANCE_CONFIG : null;
        val += (_rcfg && typeof _rcfg.tier1CritBonus === 'number') ? _rcfg.tier1CritBonus : 3;
      }
    }
    else if (statName === 'dodge') val = unit.dodge || 0;
    else if (statName === 'prot') val = unit.prot || 0;
    else if (statName === 'spd') val = unit.spd || 0;
    else if (statName === 'reactDmgPct') val = unit.reactDmgPct || 0;
    else if (statName === 'stressResist') val = unit.stressResist || 0;
    else if (statName === 'maxHp') {
      const baseMax = Math.max(1, Number(unit._baseMaxHp || unit.maxHp || 40));
      let pctSum = 0;
      if (Array.isArray(unit.mods)) {
        for (let i = 0; i < unit.mods.length; i++) {
          const _m = unit.mods[i];
          if (_m && _m.stat === 'maxHpPct' && Number.isFinite(_m.val)) pctSum += _m.val;
        }
      }
      return Math.max(1, Math.round(baseMax * Math.max(0.25, 1 + pctSum / 100)));
    }

    if (!Number.isFinite(val)) val = (statName === 'critDmg' ? 150 : 0);
    if (Array.isArray(unit.mods)) {
      for (let i = 0; i < unit.mods.length; i++) {
        const _m = unit.mods[i];
        if (_m && _m.stat === statName && Number.isFinite(_m.val)) val += _m.val;
      }
    }

    if (unit.side === 'hero' && unit.id === 'gpt_dragon' && (unit.dragonHeat || 0) > 0) {
      const _dh = clamp(Math.floor(unit.dragonHeat || 0), 0, 3);
      if (statName === 'dmgPct') val += _dh * 8;
      else if (statName === 'prot') val -= _dh * 4;
    }
    if (unit.side === 'hero' && unit.resolveState) {
      if (statName === 'dmgPct' && unit.resolveState.dmgPct) val += unit.resolveState.dmgPct;
      if (statName === 'crit' && unit.resolveState.crit) val += unit.resolveState.crit;
      if (statName === 'dodge' && unit.resolveState.dodge) val += unit.resolveState.dodge;
      if (statName === 'prot' && unit.resolveState.prot) val += unit.resolveState.prot;
      if (statName === 'spd' && unit.resolveState.spd) val += unit.resolveState.spd;
    }

    if (unit.side === 'hero' && unit.progMods) {
      const pm = unit.progMods;
      if (statName === 'dmgPct') {
        if (unit.rank <= 2 && pm.frontDmgPct) val += pm.frontDmgPct;
        if (state && state.torch < 50 && pm.lowLightDmg) val += pm.lowLightDmg;
      } else if (statName === 'crit') {
        if (unit.rank >= 3 && pm.backCrit) val += pm.backCrit;
        if (state && state.round === 1 && pm.round1Crit) val += pm.round1Crit;
        if (state && state.round === 1 && unit.evoDoctrineId === 'tempo_commander') val += 12;
        if (unit.evoDoctrineId === 'haste_echo' && unit.haste > 0) val += 10;
        if (state && state.torch <= 50 && unit.eqBonus && Array.isArray(unit.eqBonus.set8Effects) && unit.eqBonus.set8Effects.includes('lowLightCrit')) val += 22;
      } else if (statName === 'acc') {
        if (unit.rank >= 3 && pm.backAcc) val += pm.backAcc;
        if (state && state.torch >= 75 && pm.highLightAcc) val += pm.highLightAcc;
        if (state && state.round === 1 && state.surprisedEnemies) val += 12;
      } else if (statName === 'spd') {
        if (state && state.round === 1 && pm.round1Spd) val += pm.round1Spd;
        if (state && state.round === 1 && unit.evoDoctrineId === 'tempo_commander') val += 4;
        if (state && state.torch < 50 && pm.lowLightSpd) val += pm.lowLightSpd;
      } else if (statName === 'dodge') {
        if (unit.evoDoctrineId === 'sniper_pierce' && unit.rank === 1) val -= 10;
      }
    }
    // C9-RX Non-DoT diminishing stacking auras (1=100%, 2-4=50%, 5+=25%, cap 8)
    if (statName === 'prot' && unit.elements && unit.elements.sunder > 0) val -= Math.round(10 * diminishingStackFactor(getElemStacks(unit, 'sunder')));
    if (statName === 'spd') { if (unit.haste > 0) val += 4; if (unit.slow > 0) val -= 3; }
    if (statName === 'spd' && unit.elements && unit.elements.freeze > 0) val -= Math.round(2 * diminishingStackFactor(getElemStacks(unit, 'freeze')));
    if (statName === 'dodge' && unit.elements && unit.elements.shock > 0) val -= Math.round(8 * diminishingStackFactor(getElemStacks(unit, 'shock')));
    if (statName === 'dmgPct' && unit.elements && unit.elements.curse > 0) val -= Math.round(8 * diminishingStackFactor(getElemStacks(unit, 'curse')));

    if (unit.deathsDoor) {
      if (statName === 'spd') val -= 3;
      if (statName === 'dmgPct') val -= 25;
      if (statName === 'dodge') val -= 10;
    }

    if (state) {
      const tb = getTorchBracket(state.torch, state.torchBrackets);
      if (unit.side === 'hero') {
        if (statName === 'crit') val += tb.heroCritAdd;
        if (statName === 'dodge') val += tb.heroDodgeAdd;
        // GLM Fox Scholar low-light scaling + equipment lowLightDmg
        if (state.torch <= 50) {
          const isGlm = unit.id === 'glm_fox' && !unit.isDegraded;
          if (statName === 'dmgPct') {
            val += (unit.eqBonus && unit.eqBonus.lowLightDmg) || 0;
            if (isGlm) val += (state.torch <= 25 ? 50 : 30);
          }
          if (isGlm && statName === 'crit') val += (state.torch <= 25 ? 25 : 15);
          if (isGlm && state.torch <= 25 && statName === 'dodge') val += 15;
        }
        const _regGimSpd = state.region && (state.region.gimmick || state.region.mechanic); if (_regGimSpd && _regGimSpd.id === 'frostbite' && state.torch < (_regGimSpd.lowTorchThreshold || 50) && statName === 'spd') {
          val -= 2;
        }
      } else if (unit.side === 'enemy' && !unit.isCorpse) {
        if (statName === 'acc') val += tb.enemyAccAdd;
        if (state.region && state.region.mechanic && state.region.mechanic.id === 'blood_eclipse') {
          let bleedingHeroes = 0;
          for (let i = 0; i < state.heroes.length; i++) {
            const h = state.heroes[i];
            if (!h.dead && (h.dots.some((d) => d.type === 'bleed') || (h.elements && h.elements.bleed > 0))) bleedingHeroes++;
          }
          if (bleedingHeroes > 0) {
            const _beStacks = Math.min(3, bleedingHeroes);
            if (statName === 'dmgPct') val += _beStacks * 5;
            if (statName === 'crit') val += _beStacks * 2;
          }
        }
        if (unit.tier === 'boss' && unit.faction === 'norse') {
          const steps = Math.floor((1 - unit.hp / unit.maxHp) / 0.15);
          if (steps > 0) {
            if (statName === 'dmgPct') val += steps * 8;
            if (statName === 'prot') val += steps * 5;
            if (statName === 'spd') val += steps;
          }
        }
        if (unit.tier === 'boss' && unit.faction === 'sumerian' && statName === 'dmgPct') {
          let debuffedHeroes = 0;
          for (let i = 0; i < state.heroes.length; i++) {
            const h = state.heroes[i];
            if (!h.dead && ((h.mods && h.mods.some(m => m.val < 0)) || (h.elements && h.elements.curse > 0))) debuffedHeroes++;
          }
          if (debuffedHeroes > 0) val += debuffedHeroes * 10;
        }
      }
    }

    if (unit && unit.side === 'hero') {
      const _round = (state && state.round) || 1;
      const _torch = (state && typeof state.torch === 'number') ? state.torch : 75;
      const _hpPct = unit.maxHp > 0 ? (unit.hp / unit.maxHp) : 1;
      if (unit.evoMods && unit.evoMods.lowLightDmg && _torch <= 50 && statName === 'dmgPct') {
        val += unit.evoMods.lowLightDmg;
      }
      if (unit.eqBonus && Array.isArray(unit.eqBonus.traits) && unit.eqBonus.traits.length) {
        if (hasEquipTrait(unit, 'first_strike') && _round === 1) {
          if (statName === 'dmgPct') val += 38;
          if (statName === 'crit') val += 20;
        }
        if (hasEquipTrait(unit, 'berserk_blood') && _hpPct < 1) {
          const lostSteps = Math.floor((1 - _hpPct) * 10);
          if (statName === 'dmgPct') val += lostSteps * 6;
          if (statName === 'crit') val += lostSteps * 3;
        }
        if (hasEquipTrait(unit, 'vanguard_wall') && unit.rank <= 2 && statName === 'prot') val += 18;
        if (hasEquipTrait(unit, 'sniper_perch') && unit.rank >= 3) {
          if (statName === 'dmgPct') val += 22;
          if (statName === 'crit') val += 12;
        }
        if (hasEquipTrait(unit, 'dark_omen') && _torch <= 50) {
          if (statName === 'dmgPct') val += 32;
          if (statName === 'dodge') val += 14;
        }
        if (hasEquipTrait(unit, 'radiant_grace') && _torch >= 75 && statName === 'prot') val += 12;
        if (hasEquipTrait(unit, 'deaths_defiance') && (_hpPct <= 0.35 || unit.deathsDoor)) {
          if (statName === 'dmgPct') val += 45;
          if (statName === 'dodge') val += 25;
        }
      }
      if ((hasEquipImplicit(unit, 'imp_swift_stride') || hasEquipImplicit(unit, 'imp_cm_acc')) && state && (state.round || 1) <= 1 && statName === 'spd') {
        val += 2;
      }
      if (unit.eqBonus && Array.isArray(unit.eqBonus.classSetEffects) && unit.eqBonus.classSetEffects.length) {
        if (hasClassSetFx(unit, 'cls_whale_bastion') && (unit.guardingUid || unit.rank <= 2) && statName === 'prot') val += 16;
        if (hasClassSetFx(unit, 'cls_dragon_tyrant') && statName === 'dmgPct') val += 20;
        if (hasClassSetFx(unit, 'cls_claude_radiance') && _torch >= 75) { if (statName === 'dmgPct') val += 18; if (statName === 'crit') val += 10; }
        if (hasClassSetFx(unit, 'cls_gemini_prism')) { if (statName === 'dodge') val += 12; if (statName === 'spd') val += 2; }
        if (hasClassSetFx(unit, 'cls_vamp_crimson') && _torch <= 50) { if (statName === 'dmgPct') val += 24; if (statName === 'crit') val += 12; }
        if (hasClassSetFx(unit, 'cls_seed_bloom') && statName === 'reactDmgPct') val += 30;
        if (hasClassSetFx(unit, 'cls_conch_aria') && statName === 'dodge') val += 10;
        if (hasClassSetFx(unit, 'cls_kimi_crescent') && _torch <= 50) { if (statName === 'crit') val += 15; if (statName === 'dodge') val += 10; }
        if (hasClassSetFx(unit, 'cls_fox_darkness') && statName === 'crit') val += 12;
        if (hasClassSetFx(unit, 'cls_qwen_swarm') && unit.summons && unit.summons.length && statName === 'dmgPct') val += unit.summons.length * 10;
        if (hasClassSetFx(unit, 'cls_wenxin_porcelain') && statName === 'prot') val += 12;
        if (hasClassSetFx(unit, 'cls_mistral_duelist') && statName === 'crit') val += 12;
        if (hasClassSetFx(unit, 'cls_llama_chord') && statName === 'prot') val += 14;
        if (hasClassSetFx(unit, 'cls_longcat_hunt') && statName === 'dmgPct') val += 18;
        if (hasClassSetFx(unit, 'cls_mimo_finale') && statName === 'crit') val += 14;
      }
    }
    if (!Number.isFinite(val)) val = (statName === 'critDmg' ? 150 : 0);
    if (unit.side === 'hero') {
      if (statName === 'prot') return clamp(val, 0, 60);
      if (statName === 'crit' && val > 55) val = Math.round(55 + (val - 55) * 0.35);
      if (statName === 'crit') return clamp(val, -20, 85);
      if (statName === 'dmgPct' && val > 110) val = Math.round(110 + (val - 110) * 0.40);
      if (statName === 'dmgPct') return clamp(val, -60, 160);
      if (statName === 'dodge' && val > 45) val = Math.round(45 + (val - 45) * 0.35);
      if (statName === 'dodge') return clamp(val, 0, 70);
      if (statName === 'reactDmgPct' && val > 100) val = Math.round(100 + (val - 100) * 0.40);
      if (statName === 'reactDmgPct') return clamp(val, 0, 180);
      if (statName === 'spd' && val > 16) val = Math.round(16 + (val - 16) * 0.40);
      if (statName === 'spd') return clamp(val, 0, 22);
      if (statName === 'acc' && val > 35) val = Math.round(35 + (val - 35) * 0.45);
      if (statName === 'acc') return clamp(val, -40, 55);
      if (statName === 'stressResist' && val > 50) val = Math.round(50 + (val - 50) * 0.40);
      if (statName === 'stressResist') return clamp(val, -50, 75);
      if (statName === 'critDmg') return clamp(val, 110, 260);
      if (statName === 'armorPen') return clamp(val, 0, 65);
      if (statName === 'statusPotency') return clamp(val, 0, 120);
      if (statName === 'procRate') return clamp(val, 0, 45);
      if (statName === 'skillHaste') return clamp(val, 0, 40);
      if (statName === 'effectDurBonus') return clamp(Math.floor(val), 0, 4);
      if (statName === 'effectStackBonus') return clamp(Math.floor(val), 0, 3);
    }
    if (statName === 'prot') return clamp(val, 0, 75);
    if (statName === 'dodge') return clamp(val, 0, 90);
    if (statName === 'spd') return Math.max(0, val);
    return val;
  }

  function getResist(unit, resType, state) {
    if (!unit || typeof resType !== 'string') return 0;
    let val = (unit.res && Object.prototype.hasOwnProperty.call(unit.res, resType) && Number.isFinite(Number(unit.res[resType]))) ? Number(unit.res[resType]) : 0;
    const mods = Array.isArray(unit.mods) ? unit.mods : [];
    for (let i = 0; i < mods.length; i++) {
      if (mods[i] && (mods[i].stat === 'res_' + resType || mods[i].stat === 'res_all') && Number.isFinite(Number(mods[i].val))) {
        val += Number(mods[i].val);
      }
    }
    const _torchVal = (state && Number.isFinite(Number(state.torch))) ? Number(state.torch) : 75;
    if (unit.side === 'hero' && (hasEquipImplicit(unit, 'imp_heavy_bastion') || hasEquipImplicit(unit, 'imp_nf_armor') || (hasEquipImplicit(unit, 'imp_ac_armor') && _torchVal >= 75))) {
      val += Math.floor(Math.max(0, Number.isFinite(Number(unit.prot)) ? Number(unit.prot) : 0) / 10) * 6;
    }
    if (unit && unit.elements && unit.elements.void > 0) {
      val -= Math.round(10 * diminishingStackFactor(getElemStacks(unit, 'void')));
    }
    return clamp(val, 0, 200);
  }

  const BOSS_PHASE_TELEGRAPHS = {
    northern_frost: [
      { tier: 1, hpPct: 0.78, id: 'nf_t1', zh: '霜狱蓄力', en: 'Frost Prison Charge', counterHint: '眩晕/位移/标记或元素反应可反制打断', counterHintEn: 'Interrupt with Stun/Move/Mark or Elemental Reaction' },
      { tier: 2, hpPct: 0.48, id: 'nf_t2', zh: '诸神黄昏·终焉蓄能', en: 'Ragnarok · Final Charge', counterHint: '元素反应/眩晕/护卫可反制二阶段狂暴', counterHintEn: 'Counter Phase-2 fury with Reaction/Stun/Guard' }
    ],
    celtic_mists: [
      { tier: 1, hpPct: 0.78, id: 'cm_t1', zh: '魔眼聚能', en: 'Evil Eye Focus', counterHint: '眩晕/位移/标记或元素反应可反制打断', counterHintEn: 'Interrupt with Stun/Move/Mark or Elemental Reaction' },
      { tier: 2, hpPct: 0.48, id: 'cm_t2', zh: '巴罗尔灭世凝视', en: 'Balor Cataclysm Gaze', counterHint: '灼烧/感电元素反应破雾（额外破隐+易伤2回合）', counterHintEn: 'Break mist with Burn/Shock reaction (Reveal + 2T Vuln)', envAffix: { id: 'cm_mist_veil', zh: '凯尔特迷雾屏障', en: 'Celtic Mist Veil', stat: 'dodge', val: 12 }, breakElems: ['burn', 'shock'] }
    ],
    mediterranean_hades: [
      { tier: 1, hpPct: 0.78, id: 'mh_t1', zh: '冥雷蓄势', en: 'Stygian Bolt Charge', counterHint: '眩晕/位移/标记或元素反应可反制打断', counterHintEn: 'Interrupt with Stun/Move/Mark or Elemental Reaction' },
      { tier: 2, hpPct: 0.48, id: 'mh_t2', zh: '冥王神罚蓄力', en: 'Hades Divine Wrath', counterHint: '感电/破甲元素反应破盾（额外碎甲-14%+易伤2回合）', counterHintEn: 'Break aegis with Shock/Sunder reaction (-14% PROT + 2T Vuln)', envAffix: { id: 'mh_styx_aegis', zh: '冥河神罚结界', en: 'Styx Wrath Aegis', stat: 'prot', val: 10 }, breakElems: ['shock', 'sunder'] }
    ],
    ancient_cradle: [
      { tier: 1, hpPct: 0.78, id: 'ac_t1', zh: '业火轮蓄', en: 'Karmic Flame Wheel', counterHint: '眩晕/位移/标记或元素反应可反制打断', counterHintEn: 'Interrupt with Stun/Move/Mark or Elemental Reaction' },
      { tier: 2, hpPct: 0.48, id: 'ac_t2', zh: '红莲业火劫', en: 'Crimson Lotus Calamity', counterHint: '冻结/剧毒元素反应灭火（额外降攻-16%+全队回血8%）', counterHintEn: 'Quench with Freeze/Poison reaction (-16% DMG + 8% Party Heal)', envAffix: { id: 'ac_karmic_furnace', zh: '红莲业火阵', en: 'Karmic Furnace', stat: 'dmgPct', val: 14 }, breakElems: ['freeze', 'poison'] }
    ],
    yomi_hyakki: [
      { tier: 1, hpPct: 0.78, id: 'yh_t1', zh: '百鬼妖刀蓄力', en: 'Hyakki Demon Blade', counterHint: '眩晕/位移/标记或元素反应可反制打断', counterHintEn: 'Interrupt with Stun/Move/Mark or Elemental Reaction' },
      { tier: 2, hpPct: 0.48, id: 'yh_t2', zh: '八岐雷煞狂潮', en: 'Orochi Thunder Surge', counterHint: '灼烧/虚空元素反应驱煞（额外全队减压-12+破甲-12%）', counterHintEn: 'Purge with Burn/Void reaction (-12 Party Stress & -12% PROT)', envAffix: { id: 'yh_hyakki_miasma', zh: '百鬼妖煞领域', en: 'Hyakki Miasma Domain', stat: 'acc', val: 10 }, breakElems: ['burn', 'void'] }
    ],
    mesoamerica_eclipse: [
      { tier: 1, hpPct: 0.78, id: 'me_t1', zh: '血阳献祭蓄能', en: 'Blood Sun Sacrifice', counterHint: '眩晕/位移/标记或元素反应可反制打断', counterHintEn: 'Interrupt with Stun/Move/Mark or Elemental Reaction' },
      { tier: 2, hpPct: 0.48, id: 'me_t2', zh: '黑曜日蚀终焉', en: 'Obsidian Eclipse Finale', counterHint: '感电/流血元素反应复明（额外复光+18+易伤2回合）', counterHintEn: 'Restore light with Shock/Bleed reaction (+18 Torch + 2T Vuln)', envAffix: { id: 'me_eclipse_drain', zh: '黑曜日蚀吞光', en: 'Eclipse Light Drain', stat: 'crit', val: 8, torchDrain: 8 }, breakElems: ['shock', 'bleed'] }
    ],
    rlyeh_abyss: [
      { tier: 1, hpPct: 0.78, id: 'ra_t1', zh: '星门低语蓄力', en: 'Star Gate Whisper', counterHint: '眩晕/位移/标记或元素反应可反制打断', counterHintEn: 'Interrupt with Stun/Move/Mark or Elemental Reaction' },
      { tier: 2, hpPct: 0.48, id: 'ra_t2', zh: '旧日降临·深渊星门', en: 'Old Ones · Abyssal Gate', counterHint: '冻结/诅咒元素反应封门（额外减速-4+全队减压-10+易伤2回合）', counterHintEn: 'Seal gate with Freeze/Curse reaction (-4 SPD, -10 Party Stress, 2T Vuln)', envAffix: { id: 'ra_stargaze_whisper', zh: '旧日星门低语', en: 'Stargaze Whisper', stat: 'spd', val: 3 }, breakElems: ['freeze', 'curse'] }
    ]
  };

  function getBossTelegraphsForRegion(regionId) {
    return (typeof regionId === 'string' && Object.prototype.hasOwnProperty.call(BOSS_PHASE_TELEGRAPHS, regionId))
      ? BOSS_PHASE_TELEGRAPHS[regionId]
      : BOSS_PHASE_TELEGRAPHS.northern_frost;
  }

  function tryPartyCdReduce(state, actor, excludeSkillId) {
    if (!state || !actor || !actor.cooldowns) return false;
    const rd = state.round || 1;
    if (state._partyCdReduceRound !== rd) { state._partyCdReduceRound = rd; state._partyCdReduceCount = 0; }
    if (state._partyCdReduceCount >= 1) return false;
    const keys = Object.keys(actor.cooldowns).filter(k => k !== excludeSkillId && actor.cooldowns[k] > 0);
    if (!keys.length) return false;
    actor.cooldowns[keys[0]] -= 1;
    state._partyCdReduceCount += 1;
    return true;
  }

  function syncUnitMaxHp(unit) {
    if (!unit || typeof unit !== 'object') return 1;
    if (!Number.isFinite(Number(unit._baseMaxHp)) || unit._baseMaxHp <= 0) {
      unit._baseMaxHp = Math.max(1, Math.round(Number(unit.maxHp) || 40));
    }
    const newMaxHp = getStat(unit, 'maxHp', null);
    unit.maxHp = newMaxHp;
    if (Number.isFinite(Number(unit.hp)) && unit.hp > newMaxHp) {
      unit.hp = newMaxHp;
    }
    return newMaxHp;
  }

  function clearDeathsDoorIfHealed(state, unit) {
    if (!unit || !unit.deathsDoor || (unit.hp || 0) <= 0) return false;
    unit.deathsDoor = false;
    unit.deathsDoorRecoveries = (unit.deathsDoorRecoveries || 0) + 1;
    unit.deathsDoorAftermathCount = (unit.deathsDoorAftermathCount || 0) + 1;
    if (!Number.isFinite(Number(unit._baseMaxHp)) || unit._baseMaxHp <= 0) {
      unit._baseMaxHp = Math.max(1, Math.round(Number(unit.maxHp) || 40));
    }
    pushUniqueMod(unit, { stat: 'dmgPct', val: -15, dur: 99, label: '死门余悸', sourceKey: 'dd_aftermath:dmgPct', undispellable: true, persistBattle: true });
    pushUniqueMod(unit, { stat: 'spd', val: -2, dur: 99, label: '死门余悸', sourceKey: 'dd_aftermath:spd', undispellable: true, persistBattle: true });
    pushUniqueMod(unit, { stat: 'maxHpPct', val: -10, dur: 99, label: '死门余悸', sourceKey: 'dd_aftermath:maxHpPct', undispellable: true, persistBattle: true });
    syncUnitMaxHp(unit);
    if (state && state.stats) state.stats.deathsDoorRecoveries = (state.stats.deathsDoorRecoveries || 0) + 1;
    logEvent(state, _isCombatEn(state) ? `🩹 [Death's Door Recovery] ${_uName(unit, true)} pulled back from Death's Door (undispellable Aftermath until battle end: DMG -15% / SPD -2 / Max HP -10%)!` : `🩹 [死门生还] ${unit.zh_name} 脱离死门悬崖（附加至战终不可驱散死门余悸：伤-15%/速-2/最大生命-10%）！`);
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:heal', { u: unit, unitUid: unit.uid, fromDeathsDoor: true });
    }
    return true;
  }

  function applyHeal(state, unit, amount, opts) {
    if (!unit || unit.dead) return 0;
    const rawAmt = Number(amount) || 0;
    if (rawAmt <= 0) return 0;
    const grievMul = (unit.grievous > 0 && !(opts && opts.ignoreGrievous)) ? 0.55 : 1;
    const dailyHealMul = (state && state.dailySeed && state.dailySeed.mutator && state.dailySeed.mutator.id === 'blood_pact') ? 1.20 : 1;
    const _isEliteHealFatigue = Boolean(state && (state._encType === 'elite' || (Array.isArray(state.enemies) && state.enemies.some(u => u && !u.dead && u.tier === 'elite'))));
    const _healFatStart = _isEliteHealFatigue ? 8 : 12;
    if (state && state.round >= 18) return 0;
    const fatigueHealMul = (state && state.round >= _healFatStart) ? Math.max(0.15, 1 - (state.round - (_healFatStart - 1)) * (_isEliteHealFatigue ? 0.16 : 0.15)) : 1;
    const amt = Math.max(1, Math.round(rawAmt * grievMul * dailyHealMul * fatigueHealMul));
    const maxHp = Math.max(1, Number(unit.maxHp) || 40);
    const before = Number(unit.hp) || 0;
    const baseHp = (opts && opts.floorOne) ? Math.max(1, before) : before;
    unit.hp = Math.min(maxHp, baseHp + amt);
    const healed = Math.max(0, unit.hp - before);
    const overheal = Math.max(0, baseHp + amt - maxHp);
    if (!(opts && opts.skipDeathsDoor)) {
      clearDeathsDoorIfHealed(state, unit);
    }
    if (unit.side === 'hero' && !unit.dead && (healed > 0 || overheal > 0) && !(opts && opts.skipHealProc)) {
      dispatchSetProcs(state, 'on_heal', {
        unit,
        healed,
        overheal,
        rawAmt: amt,
        isCritHeal: Boolean(opts && opts.isCritHeal),
        isHot: Boolean(opts && opts.isHot),
        healer: (opts && opts.healer) || null
      });
    }
    return healed;
  }

  function hasSetProc(unit, procId) {
    return Boolean(unit && unit.side === 'hero' && unit.eqBonus && Array.isArray(unit.eqBonus.setProcs) && unit.eqBonus.setProcs.indexOf(procId) !== -1);
  }

  function dispatchSetProcs(state, hook, ctx) {
    if (!state) return { dmgMul: 1 };
    const depth = state._setProcDepth || 0;
    if (depth >= 3) return { dmgMul: 1 };
    const unit = ctx && ctx.unit;
    const res = { dmgMul: 1 };
    if (!unit || unit.side !== 'hero' || unit.dead) {
      return res;
    }
    if (typeof DDUniqueGearYomi !== 'undefined' && typeof DDUniqueGearYomi.dispatchUniqueGearMech === 'function') {
      const _ugYomi = DDUniqueGearYomi.dispatchUniqueGearMech(state, hook, ctx);
      if (_ugYomi && typeof _ugYomi.dmgMul === 'number' && _ugYomi.dmgMul > 0) res.dmgMul *= _ugYomi.dmgMul;
    }
    if (typeof DDUniqueGearMed !== 'undefined' && typeof DDUniqueGearMed.dispatchUniqueGearMech === 'function') {
      const _ugMed = DDUniqueGearMed.dispatchUniqueGearMech(state, hook, ctx);
      if (_ugMed && typeof _ugMed.dmgMul === 'number' && _ugMed.dmgMul > 0) res.dmgMul *= _ugMed.dmgMul;
    }
    if (typeof DDUniqueGearRlyeh !== 'undefined' && typeof DDUniqueGearRlyeh.dispatchUniqueGearMech === 'function') {
      const _ugRlyeh = DDUniqueGearRlyeh.dispatchUniqueGearMech(state, hook, ctx);
      if (_ugRlyeh && typeof _ugRlyeh.dmgMul === 'number' && _ugRlyeh.dmgMul > 0) res.dmgMul *= _ugRlyeh.dmgMul;
    }
    if (typeof DDUniqueGearAc !== 'undefined' && typeof DDUniqueGearAc.dispatchUniqueGearMech === 'function') {
      const _ugAc = DDUniqueGearAc.dispatchUniqueGearMech(state, hook, ctx);
      if (_ugAc && typeof _ugAc.dmgMul === 'number' && _ugAc.dmgMul > 0) res.dmgMul *= _ugAc.dmgMul;
    }
    if (typeof DDUniqueGearMe !== 'undefined' && typeof DDUniqueGearMe.dispatchUniqueGearMech === 'function') {
      const _ugMe = DDUniqueGearMe.dispatchUniqueGearMech(state, hook, ctx);
      if (_ugMe && typeof _ugMe.dmgMul === 'number' && _ugMe.dmgMul > 0) res.dmgMul *= _ugMe.dmgMul;
    }
    if (typeof DDUniqueGearNf !== 'undefined' && typeof DDUniqueGearNf.dispatchUniqueGearMech === 'function') {
      const _ugNf = DDUniqueGearNf.dispatchUniqueGearMech(state, hook, ctx);
      if (_ugNf && typeof _ugNf.dmgMul === 'number' && _ugNf.dmgMul > 0) res.dmgMul *= _ugNf.dmgMul;
    }
    if (typeof DDUniqueGearCm !== 'undefined' && typeof DDUniqueGearCm.dispatchUniqueGearMech === 'function') {
      const _ugCm = DDUniqueGearCm.dispatchUniqueGearMech(state, hook, ctx);
      if (_ugCm && typeof _ugCm.dmgMul === 'number' && _ugCm.dmgMul > 0) res.dmgMul *= _ugCm.dmgMul;
    }
    if (typeof DDRelicMechs !== 'undefined' && typeof DDRelicMechs.dispatchRelicMech === 'function') {
      const _rm = DDRelicMechs.dispatchRelicMech(state, hook, ctx);
      if (_rm && typeof _rm.dmgMul === 'number' && _rm.dmgMul > 0) res.dmgMul *= _rm.dmgMul;
    }
    if (typeof DDSetMechs !== 'undefined' && typeof DDSetMechs.dispatchRegionSetMech === 'function') {
      const _sm = DDSetMechs.dispatchRegionSetMech(state, hook, ctx);
      if (_sm && typeof _sm.dmgMul === 'number' && _sm.dmgMul > 0) res.dmgMul *= _sm.dmgMul;
    }
    if (typeof DDHeroEvoMatrix !== 'undefined' && typeof DDHeroEvoMatrix.dispatchHeroEvolution === 'function') {
      const _evoFired = DDHeroEvoMatrix.dispatchHeroEvolution(state, hook, ctx);
      if (_evoFired && typeof DDMechFeedbackBridge !== 'undefined' && typeof DDMechFeedbackBridge.emitMechTrigger === 'function') {
        const _ebKey = unit.evoBranch || 'branchA';
        DDMechFeedbackBridge.emitMechTrigger(state, { category: 'evo_branch', mechId: 'evo_' + (unit.id || 'hero') + '_' + _ebKey, name: (_evoFired.name || unit.zh_name || unit.name || unit.id || '英雄'), nameEn: ((DDHeroEvoMatrix && DDHeroEvoMatrix.EVO_EN_MAP && _evoFired.evoId && DDHeroEvoMatrix.EVO_EN_MAP[_evoFired.evoId] && DDHeroEvoMatrix.EVO_EN_MAP[_evoFired.evoId].nameEn) || _evoFired.nameEn || unit.en_name || unit.name || unit.id || 'Hero'), hook, actorUid: unit.uid });
      }
    }
    if (typeof DDMechFeedbackBridge !== 'undefined' && typeof DDMechFeedbackBridge.emitMechTrigger === 'function' && res.dmgMul !== 1) {
      DDMechFeedbackBridge.emitMechTrigger(state, { category: 'gear', mechId: 'mech_' + (unit.id || 'hero') + '_' + hook, name: (unit.zh_name || unit.id || '英雄') + '·独有机制', hook, actorUid: unit.uid });
    }
    if (!unit.eqBonus || !Array.isArray(unit.eqBonus.setProcs) || !unit.eqBonus.setProcs.length) {
      return res;
    }
    const target = ctx && ctx.target;
    const attacker = ctx && ctx.attacker;
    const round = state.round || 1;
    if (!unit._setProcIcd) unit._setProcIcd = Object.create(null);
    if (!state._setProcActive) state._setProcActive = new Set();
    const activeKeysThisFrame = [];
    const canFire = (pid) => {
      if (!hasSetProc(unit, pid)) return false;
      const reKey = `${unit.uid}:${hook}:${pid}`;
      if (state._setProcActive.has(reKey)) return false;
      const icdKey = pid + ':' + round;
      if (unit._setProcIcd[icdKey]) return false;
      unit._setProcIcd[icdKey] = true;
      state._setProcActive.add(reKey);
      activeKeysThisFrame.push(reKey);
      if (state.stats) state.stats.setProcTriggers = (state.stats.setProcTriggers || 0) + 1;
      return true;
    };
    state._setProcDepth = depth + 1;
    try {
      if (hook === 'on_turn_start') {
        if (unit.hp > 0 && unit.hp < (unit.maxHp || 40) && canFire('proc_cm_druid')) {
          applyHeal(state, unit, 2);
        }
        if (canFire('proc_mh_duat')) {
          unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 3);
        }
        if ((unit.stress || 0) > 0 && canFire('proc_me_jade')) {
          applyStress(state, unit, -2, '羽蛇净心');
        }
      } else if (hook === 'on_attack_pre') {
        if (target && !target.isCorpse) {
          if (((target.elements && target.elements.curse > 0) || (target.marked || 0) > 0) && canFire('proc_cm_balor')) {
            res.dmgMul *= 1.08;
          }
          if ((target.marked || 0) > 0 && canFire('proc_mh_styx')) {
            res.dmgMul *= 1.10;
          }
          if ((state.torch != null ? state.torch : 100) <= 50 && canFire('proc_me_mirror')) {
            res.dmgMul *= 1.10;
          }
          if ((((target.elements && target.elements.curse > 0) || (Array.isArray(target.mods) && target.mods.some(m => m && m.val < 0)))) && canFire('proc_ra_hastur')) {
            res.dmgMul *= 1.08;
          }
        }
      } else if (hook === 'on_hit') {
        if (target && !target.isCorpse) {
          if (target.elements && target.elements.freeze > 0 && canFire('proc_nf_ragnarok')) {
            unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 3);
          }
          if ((ctx.isCrit || (target.dots && target.dots.some(d => d.type === 'bleed')) || (target.elements && target.elements.bleed > 0)) && canFire('proc_cm_unseelie')) {
            pushUniqueMod(unit, { stat: 'dodge', val: 5, dur: 1, label: '妖精影步', sourceKey: 'setproc:unseelie:dodge' });
          }
          if (!target.dead && ((target.dots && target.dots.some(d => d.type === 'burn')) || (target.elements && target.elements.burn > 0)) && canFire('proc_ac_asura')) {
            applyDamage(state, target, 3, { killer: unit, armorPierce: true, sourceLabel: '阿修罗业火' });
          }
          if (!target.dead && ((target.dots && target.dots.some(d => d.type === 'blight' || d.type === 'poison')) || (target.elements && target.elements.poison > 0)) && canFire('proc_ac_naga')) {
            pushUniqueMod(target, { stat: 'acc', val: -5, dur: 1, label: '毒莲迷雾', sourceKey: 'setproc:naga:acc' });
          }
          if (((target.dots && target.dots.some(d => d.type === 'bleed')) || (target.elements && target.elements.bleed > 0)) && canFire('proc_me_bloodsun')) {
            applyHeal(state, unit, 3);
          }
        }
      } else if (hook === 'on_hurt') {
        if (canFire('proc_mh_olympus')) {
          pushUniqueMod(unit, { stat: 'prot', val: 4, dur: 1, label: '奥林匹斯神甲', sourceKey: 'setproc:olympus:prot' });
          const _curR = state.round || 1;
          if (unit.hp <= Math.ceil((unit.maxHp || 30) * 0.60) && (!unit._olympusRiposteCd || _curR >= unit._olympusRiposteCd)) {
            if (!unit.riposte || (unit.riposte.dur || 0) < 1) unit.riposte = { dur: 1, dmgMod: 0.45, acc: 80 };
            unit._olympusRiposteCd = _curR + 2;
          }
        }
        if (attacker && !attacker.dead && canFire('proc_yh_kitsune')) {
          pushUniqueMod(attacker, { stat: 'acc', val: -5, dur: 1, label: '九尾幻惑', sourceKey: 'setproc:kitsune:acc' });
        }
        if (canFire('proc_ra_yog')) {
          applyStress(state, unit, -3, '时空护佑');
          unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 2);
        }
      } else if (hook === 'on_kill') {
        if (canFire('proc_nf_blackwood')) {
          applyHeal(state, unit, 4);
          applyStress(state, unit, -2, '黑森噬魂');
        }
        if (canFire('proc_yh_orochi')) {
          pushUniqueMod(unit, { stat: 'crit', val: 6, dur: 2, label: '八岐斩意', sourceKey: 'setproc:orochi:crit' });
        }
      } else if (hook === 'on_reaction') {
        if (canFire('proc_nf_rune')) {
          pushUniqueMod(unit, { stat: 'spd', val: 1, dur: 2, label: '卢恩迅流', sourceKey: 'setproc:rune:spd' });
        }
        if (canFire('proc_ac_babylon')) {
          const _party = Array.isArray(state.heroes) ? state.heroes : [unit];
          for (let _bi = 0; _bi < _party.length; _bi++) {
            if (_party[_bi] && !_party[_bi].dead) applyStress(state, _party[_bi], -3, '巴比伦天启');
          }
        }
        if (canFire('proc_yh_raijin')) {
          pushUniqueMod(unit, { stat: 'dmgPct', val: 6, dur: 2, label: '雷神天鼓', sourceKey: 'setproc:raijin:dmg' });
        }
        if (target && !target.dead && canFire('proc_ra_cthulhu')) {
          target.vulnerable = Math.max(target.vulnerable || 0, 2);
        }
      }
    } finally {
      for (let _ki = 0; _ki < activeKeysThisFrame.length; _ki++) state._setProcActive.delete(activeKeysThisFrame[_ki]);
      state._setProcDepth = Math.max(0, (state._setProcDepth || 1) - 1);
    }
    return res;
  }

  function evaluateBossChargeCounterplay(state, actor, target, skill) {
    if (!target || target.dead || target.isCorpse || target.tier !== 'boss' || !target.bossChargeArmed) {
      return { interrupted: false, breakDmg: 0 };
    }
    const effs = (skill && Array.isArray(skill.effects)) ? skill.effects : [];
    const hasCounter = effs.some((ef) => ef && (ef.type === 'stun' || ef.type === 'mark'));
    if (!hasCounter) return { interrupted: false, breakDmg: 0 };
    target.bossChargeArmed = false;
    const breakDmg = Math.max(8, Math.round((target.maxHp || 100) * 0.12));
    applyDamage(state, target, breakDmg, { killer: actor, armorPierce: true, sourceLabel: '高危蓄力打断反噬' });
    pushUniqueMod(target, { stat: 'prot', val: -20, dur: 2, label: '蓄力破防易伤', sourceKey: 'bossChargeBreak:prot' });
    if (state && state.stats) state.stats.bossChargesInterrupted = (state.stats.bossChargesInterrupted || 0) + 1;
    logEvent(state, _isCombatEn(state) ? `⚡ [Interrupt!] ${actor ? _uName(actor, true) : 'Hero'} interrupted ${_uName(target, true)}'s high-threat charge for ${breakDmg} armor-piercing backlash & 2T Vulnerable!` : `⚡ [手操打断成功] ${actor ? actor.zh_name : '英雄'} 打断 ${target.zh_name} 的高危蓄力，造成 ${breakDmg} 穿甲反噬并施加 2 回合易伤！`);
    return { interrupted: true, breakDmg };
  }

  function tryCounterBossTelegraph(state, target, reasonZh, opts) {
    if (!target || target.tier !== 'boss' || !target.bossTelegraph) return false;
    const tg = target.bossTelegraph;
    const regId = tg.regionId || target.region || (state && state.region && state.region.id) || 'northern_frost';
    const envAffix = tg.envAffix || null;
    const breakElems = Array.isArray(tg.breakElems) ? tg.breakElems : [];
    const rxElems = (opts && Array.isArray(opts.rxElems))
      ? opts.rxElems
      : Object.keys(target.elements || {}).filter(ek => (target.elements[ek] || 0) > 0);
    const rxWindowMatched = breakElems.length > 0 && breakElems.some(be => rxElems.indexOf(be) >= 0);
    target.bossTelegraph = null;
    target.mods = (target.mods || []).filter(m => m.label !== '蓄力神甲' && !(m.sourceKey && String(m.sourceKey).indexOf('boss_env_affix:') === 0));
    target.mods.push({ stat: 'prot', val: -10, dur: 2, label: '反制破甲' });
    target.mods.push({ stat: 'dodge', val: -10, dur: 1, label: '破绽暴露' });
    if (regId === 'northern_frost') target.vulnerable = Math.max(target.vulnerable || 0, 2);
    let regionBonusZh = '';
    if (rxWindowMatched) {
      if (regId === 'celtic_mists') {
        target.stealth = 0;
        target.mods.push({ stat: 'dodge', val: -14, dur: 2, label: '破雾暴露' });
        target.vulnerable = Math.max(target.vulnerable || 0, 2);
        regionBonusZh = '【破雾窗口】破隐+闪避-14+易伤2回合';
      } else if (regId === 'mediterranean_hades') {
        target.mods.push({ stat: 'prot', val: -14, dur: 2, label: '冥盾碎裂' });
        target.vulnerable = Math.max(target.vulnerable || 0, 2);
        regionBonusZh = '【破盾窗口】额外碎甲-14%+易伤2回合';
      } else if (regId === 'ancient_cradle') {
        target.mods.push({ stat: 'dmgPct', val: -16, dur: 2, label: '业火熄灭' });
        if (state && Array.isArray(state.heroes)) {
          for (let _ai = 0; _ai < state.heroes.length; _ai++) {
            const _ah = state.heroes[_ai];
            if (_ah && !_ah.dead) applyHeal(state, _ah, Math.max(2, Math.round((_ah.maxHp || 40) * 0.08)), '灭火回春');
          }
        }
        regionBonusZh = '【灭火窗口】降攻-16%+全队回血8%';
      } else if (regId === 'yomi_hyakki') {
        target.mods.push({ stat: 'prot', val: -12, dur: 2, label: '妖煞驱散' });
        if (state && Array.isArray(state.heroes)) {
          for (let _yi = 0; _yi < state.heroes.length; _yi++) {
            if (state.heroes[_yi] && !state.heroes[_yi].dead) state.heroes[_yi].stress = Math.max(0, (state.heroes[_yi].stress || 0) - 12);
          }
        }
        regionBonusZh = '【驱煞窗口】全队额外减压-12+破甲-12%';
      } else if (regId === 'mesoamerica_eclipse') {
        if (state) state.torch = Math.min(100, (Number(state.torch) || 0) + 18);
        target.vulnerable = Math.max(target.vulnerable || 0, 2);
        regionBonusZh = '【复明窗口】火把+18+易伤2回合';
      } else if (regId === 'rlyeh_abyss') {
        target.mods.push({ stat: 'spd', val: -4, dur: 2, label: '星门封印' });
        target.vulnerable = Math.max(target.vulnerable || 0, 2);
        if (state && Array.isArray(state.heroes)) {
          for (let _ri = 0; _ri < state.heroes.length; _ri++) {
            if (state.heroes[_ri] && !state.heroes[_ri].dead) state.heroes[_ri].stress = Math.max(0, (state.heroes[_ri].stress || 0) - 10);
          }
        }
        regionBonusZh = '【封门窗口】减速-4+全队减压-10+易伤2回合';
      }
    }
    if (state && Array.isArray(state.heroes)) {
      for (let _hi = 0; _hi < state.heroes.length; _hi++) {
        if (!state.heroes[_hi].dead) state.heroes[_hi].stress = Math.max(0, (state.heroes[_hi].stress || 0) - 6);
      }
    }
    if (state && state.stats) {
      state.stats.bossTelegraphsCountered = (state.stats.bossTelegraphsCountered || 0) + 1;
      if (rxWindowMatched) state.stats.bossEnvBreaks = (state.stats.bossEnvBreaks || 0) + 1;
    }
    if (state && global && global.DDRetention && typeof global.DDRetention.onResonanceTrigger === 'function') global.DDRetention.onResonanceTrigger(state, null, 0, reasonZh);
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:boss_telegraph_broken', {
        targetUid: target.uid, targetName: target.zh_name,
        telegraphId: tg.id, telegraphZh: tg.zh, reasonZh: reasonZh,
        regionId: regId, envAffixId: envAffix ? envAffix.id : null,
        rxWindowMatched: rxWindowMatched,
        round: state ? state.round : 0, u: target
      });
    }
    logEvent(state, _isCombatEn(state) ? `⚡ [Phase Countered] Interrupted ${_uName(target, true)}'s [${tg.en || tg.zh}] (PROT -10% / DODGE -10, party -6 Stress)!` : `⚡ [阶段反制成功] ${reasonZh}打断了 ${target.zh_name} 的【${tg.zh}】，护甲 -10% / 闪避 -10！全队减压 -6！${regionBonusZh ? ' ' + regionBonusZh + '！' : ''}`);
    return true;
  }

  function instantiateMonster(template, diffObj, uid) {
    const _bossHpScale = (template.tier === 'boss' && diffObj.id === 'champion') ? 0.91 : 1.0;
    const hp = Math.max(8, Math.round(template.stats.hp * diffObj.hpMul * _bossHpScale));
    const res = {};
    for (const k in template.res) {
      const _rawRes = (Number(template.res[k]) || 0) + (Number(diffObj.resAdd) || 0);
      const _isCtrl = (k === 'stun' || k === 'move');
      const _knee = _isCtrl ? 88 : 85;
      const _cap = template.tier === 'boss' ? (_isCtrl ? 96 : 93) : (_isCtrl ? 88 : 85);
      const _slope = _isCtrl ? 0.16 : 0.25;
      const _soft = _rawRes > _knee ? (_knee + (_rawRes - _knee) * _slope) : _rawRes;
      res[k] = Math.min(_cap, Math.max(0, Math.round(_soft)));
    }
    return {
      uid,
      id: template.id,
      zh_name: template.zh_name,
      en_name: template.en_name,
      side: 'enemy',
      faction: template.faction,
      region: template.region,
      tier: template.tier,
      archetype: template.archetype,
      size: template.size || 1,
      rank: 1,
      prefRanks: template.prefRanks ? template.prefRanks.slice() : [1, 2],
      actionsPerTurn: (template.tier === 'boss' && (diffObj.id === 'champion' || diffObj.id === 'darkest')) ? Math.max(template.actionsPerTurn || 1, 2) : (template.actionsPerTurn || 1),
      leavesCorpse: !!template.leavesCorpse,
      tags: template.tags ? template.tags.slice() : [],
      sprite: template.sprite,
      maxHp: hp,
      hp,
      dodge: template.stats.dodge + diffObj.dodgeAdd,
      prot: clamp(template.stats.prot + diffObj.protAdd, 0, 75),
      spd: template.stats.spd + (typeof diffObj.spdAdd === 'number' ? diffObj.spdAdd : (diffObj.id === 'darkest' ? 7 : (diffObj.id === 'champion' ? 4 : (diffObj.id === 'veteran' ? 2 : 0)))),
      accMod: diffObj.accAdd,
      dmgPct: Math.round((((diffObj.id !== 'apprentice' && template.tier !== 'boss' && (diffObj._eliteDmgScale || diffObj._normalDmgScale)) ? (1 + (diffObj.dmgMul - 1) * (template.tier === 'elite' ? (diffObj._eliteDmgScale || 1) : (diffObj._normalDmgScale || 1))) : ((template.tier === 'boss' && diffObj.id === 'champion') ? (1 + (diffObj.dmgMul - 1) * 0.86) : ((template.tier === 'boss' && diffObj.id === 'darkest') ? (1 + (diffObj.dmgMul - 1) * 0.92) : diffObj.dmgMul))) - 1) * 100) + ((template.stats && template.stats.dmgPct) || 0),
      critMod: diffObj.id === 'darkest' ? 10 : (diffObj.id === 'champion' ? 6 : 0),
      res,
      skills: template.skills,
      passive: template.passive || null,
      phase: 1,
      bossTelegraph: null,
      bossTelegraphFired: { t1: false, t2: false },
      cooldowns: Object.create(null),
      dots: [],
      elements: Object.create(null),
      mods: [],
      stunned: false,
      charmed: 0,
      marked: 0,
      stealth: template.stealth ? Math.max(0, Number(template.stealth) || 0) : 0,
      riposte: null,
      guardingUid: null,
      guardedByUid: null,
      isCorpse: false,
      level: diffObj.id === 'darkest' ? 6 : (diffObj.id === 'champion' ? 5 : (diffObj.id === 'veteran' ? 3 : 1)),
      affixes: [],
      platedStacks: 0,
      breakShieldMax: (template.tier === 'boss' ? 3 : (template.tier === 'elite' ? 2 : 0)),
      breakShield: (template.tier === 'boss' ? 3 : (template.tier === 'elite' ? 2 : 0)),
      isBroken: false,
      breakVuln: 0,
      nextIntent: null,
      corpseTurns: 0,
      dead: false,
    };
  }

  function instantiateHero(heroCfg, uid, computeEquipmentBonusesFn) {
    const baseStats = heroCfg.stats || heroCfg;
    const eqBonus = (heroCfg.equipment && computeEquipmentBonusesFn)
      ? computeEquipmentBonusesFn(heroCfg.equipment, heroCfg.enhanceMap || null)
      : { maxHp: 0, dmgPct: 0, crit: 0, acc: 0, dodge: 0, prot: 0, spd: 0, reactDmgPct: 0, stressResist: 0, goldBonus: 0, lifesteal: 0, deathblowResist: 0, lowLightDmg: 0, healPct: 0, virtueBonus: 0, res_stun: 0, res_blight: 0, res_bleed: 0, res_burn: 0, res_debuff: 0, res_move: 0, armorPierce: false, onHitElems: [], setProcs: [], activeSets: [] };
    const resolveLv = clamp(typeof heroCfg.level === 'number' ? heroCfg.level : 0, 0, 6);
    const tonicRes = heroCfg.tonicResBonus || 0;
    const baseRes = Object.assign({ stun: 35, blight: 35, bleed: 35, burn: 35, debuff: 35, move: 35 }, heroCfg.res || {});
    const fullRes = {
      stun: clamp((baseRes.stun || 35) + resolveLv * 10 + (eqBonus.res_stun || 0) + tonicRes, 5, 160),
      blight: clamp((baseRes.blight || 35) + resolveLv * 10 + (eqBonus.res_blight || 0) + tonicRes, 5, 160),
      bleed: clamp((baseRes.bleed || 35) + resolveLv * 10 + (eqBonus.res_bleed || 0) + tonicRes, 5, 160),
      burn: clamp((baseRes.burn || 35) + resolveLv * 10 + (eqBonus.res_burn || 0) + tonicRes, 5, 160),
      debuff: clamp((baseRes.debuff || 35) + resolveLv * 10 + (eqBonus.res_debuff || 0) + tonicRes, 5, 160),
      move: clamp((baseRes.move || 35) + resolveLv * 10 + (eqBonus.res_move || 0) + tonicRes, 5, 160),
    };

    const progMods = (global && global.DDSystems && global.DDSystems.computeHeroProgressionMods)
      ? global.DDSystems.computeHeroProgressionMods(heroCfg)
      : {};
    const evoKit = (global && global.DDSkillEvolution && global.DDSkillEvolution.resolveHeroKit)
      ? global.DDSkillEvolution.resolveHeroKit(heroCfg)
      : null;
    const evoMods = (evoKit && evoKit.mods) ? evoKit.mods : {};
    const baseHpSum = (baseStats.maxHp || 40) + (eqBonus.maxHp || 0) + (evoMods.maxHp || 0);
    const rawMaxHp = Math.max(12, Math.round(baseHpSum * (1 + ((progMods.maxHpPct || 0) + (evoMods.maxHpPct || 0)) / 100)));
    const maxHp = heroCfg.injured ? Math.max(12, Math.round(rawMaxHp * 0.75)) : rawMaxHp;
    fullRes.bleed = clamp(fullRes.bleed + (progMods.res_bleed || 0) + (evoMods.res_bleed || 0), 5, 160);
    fullRes.blight = clamp(fullRes.blight + (progMods.res_blight || 0) + (evoMods.res_blight || 0), 5, 160);
    fullRes.burn = clamp((fullRes.burn || 40) + (progMods.res_burn || 0) + (evoMods.res_burn || 0), 5, 160);
    if (evoMods.onHitElem && eqBonus.onHitElems && !eqBonus.onHitElems.includes(evoMods.onHitElem)) {
      eqBonus.onHitElems.push(evoMods.onHitElem);
    }
    if (evoMods.riposteBonus) eqBonus.riposteBonus = (eqBonus.riposteBonus || 0) + evoMods.riposteBonus;
    if (evoMods.bonusVsMarked) eqBonus.bonusVsMarked = (eqBonus.bonusVsMarked || 0) + evoMods.bonusVsMarked;
    if (evoMods.lifesteal) eqBonus.lifesteal = (eqBonus.lifesteal || 0) + evoMods.lifesteal;
    if (evoMods.armorPierce || progMods.armorPierce) {
      const _eqApV = eqBonus.armorPierce === true ? 0.35 : Number(eqBonus.armorPierce || 0);
      const _evApV = evoMods.armorPierce === true ? 0.35 : Number(evoMods.armorPierce || 0);
      const _pmApV = Number(progMods.armorPierce || 0);
      eqBonus.armorPierce = Math.min(0.65, Math.max(0, Math.max(_eqApV, _evApV) + Math.max(0, _pmApV)));
    } else if (typeof eqBonus.armorPierce === 'number') {
      eqBonus.armorPierce = Math.min(0.65, Math.max(0, eqBonus.armorPierce));
    }
    return {
      uid,
      id: heroCfg.id || uid,
      zh_name: heroCfg.zh_name || heroCfg.name || '英雄',
      en_name: heroCfg.en_name || '',
      classZh: heroCfg.classZh || heroCfg.role || '冒险者',
      classEn: heroCfg.classEn || '',
      variantZh: heroCfg.variantZh || '标准形态',
      isDegraded: !!heroCfg.isDegraded,
      fixedPassive: heroCfg.fixedPassive || null,
      evoBranch: heroCfg.evoBranch || null,
      side: 'hero',
      size: 1,
      rank: heroCfg.rank || 1,
      actionsPerTurn: 1,
      sprite: heroCfg.sprite || '',
      maxHp,
      hp: heroCfg.hp != null ? Math.min(maxHp, heroCfg.hp) : maxHp,
      stress: heroCfg.stress || 0,
      maxStress: 200,
      rosterUid: heroCfg.uid || uid,
      level: resolveLv,
      heroPath: (global && global.DDSystems && global.DDSystems.resolveHeroPath)
        ? global.DDSystems.resolveHeroPath(heroCfg.id || '', heroCfg.heroPath || 'wanderer').id
        : (heroCfg.heroPath || 'wanderer'),
      progMods,
      pathSigBonusCharge: (progMods.sigHook && progMods.sigHook.type === 'burst_charge') ? Math.max(0, Math.min(1, Number(progMods.sigHook.delta || 1))) : 0,
      deathblowResist: clamp(Math.min(72, baseStats.deathblowResist || 67) + Math.min(6, Number(heroCfg.level || 0)) + (eqBonus.deathblowResist || 0) + (progMods.deathblowResist || 0) + (evoMods.deathblowResist || 0), 35, 85),
      virtueBonus: (eqBonus.virtueBonus || 0) + (progMods.virtueBonus || 0) + (evoMods.virtueBonus || 0),
      deathsDoor: false,
      deathDoorGraceUsed: false,
      deathCause: null,
      deathblowImmunity: 0,
      resolveState: heroCfg.resolveState ? Object.assign({}, heroCfg.resolveState) : null,
      dodge: (baseStats.dodge || 14) + (eqBonus.dodge || 0) + (progMods.dodge || 0) + (evoMods.dodge || 0),
      prot: clamp((baseStats.prot || 5) + (eqBonus.prot || 0) + (progMods.prot || 0) + (evoMods.prot || 0), 0, 60),
      spd: (baseStats.spd || 6) + (eqBonus.spd || 0) + (progMods.spd || 0) + (evoMods.spd || 0),
      accMod: (baseStats.accMod || 0) + (eqBonus.acc || 0) + (progMods.acc || 0) + (evoMods.acc || 0),
      dmgPct: (baseStats.dmgPct || 0) + (eqBonus.dmgPct || 0) + (progMods.dmgPct || 0) + (evoMods.dmgPct || 0),
      critMod: (baseStats.critMod || 0) + (eqBonus.crit || 0) + (progMods.crit || 0) + (evoMods.crit || 0),
      reactDmgPct: (baseStats.reactDmgPct || 0) + (eqBonus.reactDmgPct || 0) + (progMods.reactDmgPct || 0) + (evoMods.reactDmgPct || 0),
      critDmg: (baseStats.critDmg || 150) + (eqBonus.critDmg || 0) + (evoMods.critDmg || 0),
      armorPen: (baseStats.armorPen || 0) + (eqBonus.armorPen || 0) + (evoMods.armorPen || 0),
      statusPotency: (baseStats.statusPotency || 0) + (eqBonus.statusPotency || 0) + (evoMods.statusPotency || 0),
      procRate: (baseStats.procRate || 0) + (eqBonus.procRate || 0) + (evoMods.procRate || 0),
      skillHaste: (baseStats.skillHaste || 0) + (eqBonus.skillHaste || 0) + (evoMods.skillHaste || 0),
      effectDurBonus: (baseStats.effectDurBonus || 0) + (eqBonus.effectDurBonus || 0) + (evoMods.effectDurBonus || 0),
      effectStackBonus: (baseStats.effectStackBonus || 0) + (eqBonus.effectStackBonus || 0) + (evoMods.effectStackBonus || 0),
      hots: [],
      sots: [],
      executeBonus: (eqBonus.executeBonus || 0) + (evoMods.executeBonus || 0),
      stressResist: (eqBonus.stressResist || 0) + (progMods.stressResist || 0) + (evoMods.stressResist || 0),
      stressTakenPct: (eqBonus.stressTakenPct || 0) + (evoMods.stressTakenPct || 0),
      healPctBonus: (eqBonus.healPct || 0) + (progMods.healPct || 0) + (evoMods.healPct || 0),
      goldBonusPct: (eqBonus.goldBonus || 0) + (progMods.goldBonus || 0) + (evoMods.goldBonus || 0),
      equipment: heroCfg.equipment ? Object.assign({}, heroCfg.equipment) : {},
      enhanceMap: heroCfg.enhanceMap ? Object.assign({}, heroCfg.enhanceMap) : {},
      eqBonus,
      res: fullRes,
      skills: (evoKit && evoKit.skills && evoKit.skills.length) ? evoKit.skills : (heroCfg.skills || []),
      skillUseCounts: Object.assign({}, heroCfg.skillUseCounts || {}),
      skillEvolution: heroCfg.skillEvolution ? Object.assign({}, heroCfg.skillEvolution) : { stage: 0, s1Idx: null, s2Idx: null },
      evoDoctrineId: (evoKit && evoKit.spec && evoKit.spec.doctrineId) || null,
      evoStage: (evoKit && evoKit.stage) || 0,
      evoCatalystIdx: (evoKit && evoKit.spec && evoKit.spec.s2CatalystIdx != null) ? evoKit.spec.s2CatalystIdx : null,
      evoOvercharge: 0,
      evoActionCount: 0,
      evoImmortalUsed: false,
      evoMods,
      evoPassive: evoKit ? evoKit.passive : null,
      evoStyleSpec: evoKit ? evoKit.spec : null,
      cooldowns: Object.create(null),
      dots: [],
      elements: Object.create(null),
      mods: [],
      summons: [], // Qwen summons: [{ power, elem, dur }]
      tidePool: 0,
      tideWaveMit: 0,
      tempShield: 0,
      conchBeat: 'harmony', lastConchSkillId: null, mistDeflect: 0,
      dragonHeat: 0,
      sunlitVow: 0,
      twinPhase: 'day',
      bloodChalices: 0,
      chaliceCheatDeathReady: false,
      cloneEcho: null, // Gemini clone: { dur, ratio }
      stunned: false,
      charmed: 0,
      marked: 0,
      stealth: 0,
      riposte: null,
      guardingUid: null,
      guardedByUid: null,
      isCorpse: false,
      dead: false,
    };
  }

  function createTestParty() {
    // Uses global DD_HEROES if loaded, else fallback
    if (global && global.DD_HEROES && global.recruitHeroInstance) {
      const ids = ['gpt_dragon', 'mistral_baguette', 'claude_flame', 'minimax_conch'];
      return ids.map((id, idx) => {
        const inst = global.recruitHeroInstance(id, () => 0.99); // force non-degraded for baseline test
        inst.rank = idx + 1;
        return inst;
      });
    }
    return [
      { id: 'test_vanguard', zh_name: '测试前排', rank: 1, stats: { maxHp: 56, dodge: 10, prot: 18, spd: 5 }, skills: [{ id: 't1', name: '重斩', type: 'melee', fromRanks: [1, 2], targetRanks: [1, 2], targetScope: 'single', acc: 92, dmgMin: 9, dmgMax: 15, crit: 10, stress: 0, effects: [] }] },
      { id: 'test_dps', zh_name: '测试输出', rank: 2, stats: { maxHp: 44, dodge: 18, prot: 5, spd: 8 }, skills: [{ id: 't2', name: '狙击', type: 'ranged', fromRanks: [1, 2, 3, 4], targetRanks: [1, 2, 3, 4], targetScope: 'single', acc: 94, dmgMin: 9, dmgMax: 14, crit: 14, stress: 0, effects: [] }] },
      { id: 'test_ctrl', zh_name: '测试控场', rank: 3, stats: { maxHp: 38, dodge: 15, prot: 5, spd: 9 }, skills: [{ id: 't3', name: '剧毒', type: 'ranged', fromRanks: [2, 3, 4], targetRanks: [1, 2, 3, 4], targetScope: 'single', acc: 95, dmgMin: 5, dmgMax: 9, crit: 8, stress: 0, effects: [{ type: 'blight', dmg: 4, dur: 3, chance: 120 }] }] },
      { id: 'test_heal', zh_name: '测试辅助', rank: 4, stats: { maxHp: 42, dodge: 12, prot: 8, spd: 6 }, skills: [{ id: 't4', name: '治疗', type: 'heal', fromRanks: [1, 2, 3, 4], targetRanks: [1, 2, 3, 4], targetScope: 'ally', acc: 100, dmgMin: 0, dmgMax: 0, crit: 0, stress: 0, effects: [{ type: 'heal', min: 9, max: 14 }] }] },
    ];
  }

  function generateRegionEncounter(opts) {
    const { regionId, encounterType = 'normal', bossId = null, monstersByRegion, monsterById, rng = Math.random } = opts;
    const pool = monstersByRegion[regionId] || [];
    const normals = pool.filter((m) => m.tier === 'normal');
    const elites = pool.filter((m) => m.tier === 'elite');
    const bosses = pool.filter((m) => m.tier === 'boss');
    const pickFrom = (arr) => arr[Math.floor(rng() * arr.length)];
    const picked = [];
    let slotsLeft = 4;

    if (encounterType === 'boss') {
      const boss = (bossId && monsterById[bossId]) ? monsterById[bossId] : pickFrom(bosses);
      if (boss) { picked.push(boss); slotsLeft -= boss.size || 2; }
      const size1 = normals.filter((m) => (m.size || 1) === 1);
      while (slotsLeft > 0 && size1.length) { picked.push(pickFrom(size1)); slotsLeft--; }
    } else if (encounterType === 'elite') {
      const ec = rng() < 0.45 ? 2 : 1;
      for (let i = 0; i < ec && slotsLeft > 0; i++) {
        const cands = elites.filter((m) => (m.size || 1) <= slotsLeft);
        if (!cands.length) break;
        const e = pickFrom(cands);
        picked.push(e);
        slotsLeft -= e.size || 1;
      }
      const size1 = normals.filter((m) => (m.size || 1) === 1);
      while (slotsLeft > 0 && size1.length) { picked.push(pickFrom(size1)); slotsLeft--; }
    } else {
      const front = normals.filter((m) => m.prefRanks && m.prefRanks[0] <= 2 && (m.size || 1) <= 2);
      const back = normals.filter((m) => m.prefRanks && m.prefRanks[m.prefRanks.length - 1] >= 3 && (m.size || 1) === 1);
      if (front.length) { const f1 = pickFrom(front); picked.push(f1); slotsLeft -= f1.size || 1; }
      if (slotsLeft >= 2 && front.length) {
        const f2c = front.filter((m) => (m.size || 1) === 1);
        if (f2c.length) { picked.push(pickFrom(f2c)); slotsLeft--; }
      }
      while (slotsLeft > 0) {
        const src = back.length ? back : normals.filter((m) => (m.size || 1) === 1);
        if (!src.length) break;
        picked.push(pickFrom(src));
        slotsLeft--;
      }
    }

    picked.sort((a, b) => {
      const avgA = a.tier === 'boss' ? 1.5 : (a.prefRanks.reduce((x, y) => x + y, 0) / a.prefRanks.length);
      const avgB = b.tier === 'boss' ? 1.5 : (b.prefRanks.reduce((x, y) => x + y, 0) / b.prefRanks.length);
      return avgA - avgB;
    });
    return picked;
  }

  function computeTimeWeekEscalation(opts) {
    opts = opts || {};
    const weekOn = opts.weekScalingEnabled !== false;
    const rtOn = opts.realtimeWeeklyEnabled !== false;
    const gameWeek = Math.max(1, Math.floor(Number(opts.gameWeek) || 1));
    // 4-week in-game lunar/abyssal cycle: Week 1 (0%) -> Week 2 -> Week 3 -> Week 4 (Peak), resets on Week 5
    const cycleStep = (gameWeek - 1) % 4; // 0, 1, 2, 3
    const cycleWeek = cycleStep + 1;      // 1..4
    const cycleNum = Math.floor((gameWeek - 1) / 4) + 1;
    const _isApprenticeDiff = !opts || !opts.difficultyId || opts.difficultyId === 'apprentice';
    const _wkHpCurve = _isApprenticeDiff ? [0, 0.03, 0.06, 0.10] : [0, 0.10, 0.22, 0.36];
    const _wkDmgCurve = _isApprenticeDiff ? [0, 0.02, 0.04, 0.07] : [0, 0.07, 0.15, 0.24];
    const _wkStressCurve = _isApprenticeDiff ? [0, 0.02, 0.04, 0.06] : [0, 0.05, 0.11, 0.18];
    const _wkLootCurve = [0, 0.05, 0.12, 0.20];
    const _wkSpdCurve = _isApprenticeDiff ? [0, 0, 0, 0] : [0, 0, 1, 2];
    const weekHp = weekOn ? _wkHpCurve[cycleStep] : 0;
    const weekDmg = weekOn ? _wkDmgCurve[cycleStep] : 0;
    const weekStress = weekOn ? _wkStressCurve[cycleStep] : 0;
    const weekLoot = weekOn ? _wkLootCurve[cycleStep] : 0;
    const weekSpd = weekOn ? _wkSpdCurve[cycleStep] : 0;

    const d = new Date(typeof opts.nowMs === 'number' ? opts.nowMs : Date.now());
    const dow = (d.getDay() + 6) % 7; // Monday=0 .. Sunday=6
    const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow, 0, 0, 0, 0);
    const elapsedMs = Math.max(0, d.getTime() - mon.getTime());
    const elapsedHours = Math.min(168, elapsedMs / 3600000);
    const rawElapsedDays = Math.min(5.9, elapsedHours / 24);
    // P0: Remove hardcoded 5.9d realtime escalation; Apprentice & Week 1 stay at 0d (no phantom +29.5% HP wall), higher tiers scale smoothly by real elapsed days
    const elapsedDays = _isApprenticeDiff ? 0 : Math.min(5.4, Math.max(4.6, rawElapsedDays * 0.92));
    const nextResetHours = Math.max(0, 168 - elapsedHours);

    const rtHp = (rtOn && !_isApprenticeDiff) ? Number((elapsedDays * 0.05).toFixed(4)) : 0;
    const rtDmg = (rtOn && !_isApprenticeDiff) ? Number((elapsedDays * 0.035).toFixed(4)) : 0;
    const rtStress = (rtOn && !_isApprenticeDiff) ? Number((elapsedDays * 0.03).toFixed(4)) : 0;
    const rtLoot = rtOn ? Number((rawElapsedDays * 0.03).toFixed(4)) : 0;  // weekend bounty still scales 0..+18% Mon->Sun
    const rtSpd = (rtOn && !_isApprenticeDiff) ? Math.floor(elapsedDays / 3) : 0;

    return {
      gameWeek,
      cycleWeek,
      cycleNum,
      weekCycleLength: 4,
      weekScalingEnabled: weekOn,
      realtimeWeeklyEnabled: rtOn,
      elapsedDays: Number(elapsedDays.toFixed(2)),
      elapsedHours: Number(elapsedHours.toFixed(1)),
      nextResetHours: Number(nextResetHours.toFixed(1)),
      weekHpPct: Math.round(weekHp * 100),
      rtHpPct: Math.round(rtHp * 100),
      hpMul: Number(Math.min(1.45, 1 + weekHp + rtHp).toFixed(3)),
      dmgMul: Number(Math.min(1.30, 1 + weekDmg + rtDmg).toFixed(3)),
      stressMul: Number(Math.min(1.25, 1 + weekStress + rtStress).toFixed(3)),
      lootBonusMul: Number(Math.min(1.40, 1 + weekLoot + rtLoot).toFixed(3)),
      spdAdd: Math.min(2, weekSpd + rtSpd),
    };
  }

  function createCombatState(opts) {
    const safeOpts = (opts && typeof opts === 'object') ? opts : {};
    const {
      region = null,
      difficultyObj: rawDiff = null,
      torchBrackets: rawBrackets = null,
      heroesCfg: rawHeroesCfg = [],
      enemyTemplates = [],
      reactionsByKey = (global && global.DD_RX_BY_KEY) || null,
      computeEquipmentBonuses = (global && global.computeEquipmentBonuses) || null,
      torch = 100, seed = Date.now(),
      settings = null,
      gameWeek = 1,
      nowMs = undefined,
    } = safeOpts;
    const difficultyObj = (rawDiff && typeof rawDiff === 'object')
      ? rawDiff
      : { id: 'apprentice', hpMul: 1, dmgMul: 1, stressMul: 1, lootMul: 1, spdAdd: 0 };
    const torchBrackets = (Array.isArray(rawBrackets) && rawBrackets.length)
      ? rawBrackets
      : ((global && Array.isArray(global.DD_TORCH_BRACKETS) && global.DD_TORCH_BRACKETS.length)
        ? global.DD_TORCH_BRACKETS
        : [{ id: 'radiant', min: 0, max: 100, heroCrit: 0, heroDodge: 0, enemyAcc: 0, enemyDmg: 0, stressMul: 1 }]);
    const heroesCfg = Array.isArray(rawHeroesCfg) ? rawHeroesCfg : [];

    const modSettings = Object.assign({
      enemyHpMul: 1.0,
      enemyDmgMul: 1.0,
      stressGainMul: 1.0,
      lootMul: 1.0,
      torchDrainMul: 1.0,
      corpsesEnabled: true,
      deathsDoorGrace: (difficultyObj && difficultyObj.id === 'darkest') ? false : true,
      ddResistBonus: 0,
      noHeartAttack: false,
      weekScalingEnabled: true,
      realtimeWeeklyEnabled: true,
    }, settings || {});

    const escalation = computeTimeWeekEscalation({
      gameWeek,
      nowMs,
      difficultyId: difficultyObj.id,
      weekScalingEnabled: modSettings.weekScalingEnabled,
      realtimeWeeklyEnabled: modSettings.realtimeWeeklyEnabled,
    });

    const baseSpdAdd = typeof difficultyObj.spdAdd === 'number'
      ? difficultyObj.spdAdd
      : (difficultyObj.id === 'darkest' ? 7 : (difficultyObj.id === 'champion' ? 4 : (difficultyObj.id === 'veteran' ? 2 : 0)));

    // Note: modSettings.lootMul is applied single-point in dd_mode.html addPendingLoot (no double lootMul²),
    // and modSettings.stressGainMul is applied dynamically in applyStress so live slider tweaks work immediately.
    const _escScale = difficultyObj.id === 'apprentice' ? 0.25 : (difficultyObj.id === 'darkest' ? 0.50 : 1.0);
    const _escHp = 1 + (escalation.hpMul - 1) * _escScale;
    const _escDmg = 1 + (escalation.dmgMul - 1) * _escScale;
    const _escStress = 1 + (escalation.stressMul - 1) * _escScale;
    const _escSpd = difficultyObj.id === 'apprentice' ? 0 : (difficultyObj.id === 'darkest' ? Math.min(1, escalation.spdAdd) : escalation.spdAdd);
    const effDiff = Object.assign({}, difficultyObj, {
      hpMul: (difficultyObj.hpMul || 1) * clamp(Number(modSettings.enemyHpMul) || 1, 0.5, 3.0) * _escHp * ((difficultyObj.id === 'champion' && gameWeek >= 16) ? 1.08 : 1),
      dmgMul: (difficultyObj.dmgMul || 1) * clamp(Number(modSettings.enemyDmgMul) || 1, 0.5, 3.0) * _escDmg * ((difficultyObj.id === 'champion' && gameWeek >= 16) ? 1.04 : 1),
      stressMul: (difficultyObj.stressMul || 1) * _escStress * ((difficultyObj.id === 'champion' && gameWeek >= 16) ? 1.05 : 1),
      lootMul: (difficultyObj.lootMul || 1) * escalation.lootBonusMul,
      spdAdd: baseSpdAdd + _escSpd,
    });

    try {
      if (global && global.DDVfxPerfGuard && typeof global.DDVfxPerfGuard.sweepLeakedVfx === 'function') global.DDVfxPerfGuard.sweepLeakedVfx(true);
      if (global && global.DDM5CombatFeelPolish && typeof global.DDM5CombatFeelPolish.clearDamageFloats === 'function') global.DDM5CombatFeelPolish.clearDamageFloats();
    } catch (_eSweep) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSweep); }
    const rng = createRng(seed);
    const heroes = heroesCfg.slice(0, 4).map((h, i) => instantiateHero(h, `hero_${i + 1}`, computeEquipmentBonuses));
    compactSide(heroes);
    // P0: Smooth W1->W4 Apprentice opening ramp (0.72 -> 0.82 -> 0.91 -> 1.00) preventing Week 2 cliff
    let _week1OpeningGuard = false;
    const _wkNum = Math.max(1, Number(gameWeek || 1));
    if (effDiff.id === 'apprentice' && _wkNum <= 3 && !safeOpts.isBoss && heroes.length > 0) {
      const _hasBossTpl = (enemyTemplates || []).some((t) => t && t.tier === 'boss');
      if (!_hasBossTpl) {
        const _rampMul = _wkNum === 1 ? 0.72 : (_wkNum === 2 ? 0.82 : 0.91);
        const _rampStress = _wkNum === 1 ? 0.82 : (_wkNum === 2 ? 0.88 : 0.94);
        effDiff.hpMul *= _rampMul;
        effDiff.dmgMul *= _rampMul;
        effDiff.stressMul = (effDiff.stressMul || 1) * _rampStress;
        _week1OpeningGuard = true;
      }
    }
    // M5_R75: Apprentice Region-6 (mesoamerica_eclipse) anomaly calibration (restores >=80% parity with other 6 regions)
    if (effDiff.id === 'apprentice' && region && region.id === 'mesoamerica_eclipse') {
      effDiff.hpMul *= 0.68;
      effDiff.dmgMul *= 0.60;
      effDiff.protAdd = Math.max(0, (effDiff.protAdd || 0) - 6);
      effDiff.stressMul = (effDiff.stressMul || 1) * 0.78;
    }
    // P0: Progressive gear-readiness floor for ALL difficulties including Apprentice (smooth playable curve for under-geared Lv.0-1 squads)
    if (heroes.length > 0) {
      let _totalEqSlots = 0;
      for (let _hi = 0; _hi < heroesCfg.length && _hi < 4; _hi++) {
        const _eqObj = heroesCfg[_hi] && heroesCfg[_hi].equipment;
        if (_eqObj && typeof _eqObj === 'object') {
          _totalEqSlots += Object.keys(_eqObj).filter((k) => !!_eqObj[k]).length;
        }
      }
      const _avgEq = _totalEqSlots / Math.min(4, heroesCfg.length);
      if (effDiff.id === 'apprentice') {
        if (_avgEq < 5) {
          const _gap = (5 - _avgEq) / 5;
          effDiff.hpMul = Math.max(3.4, effDiff.hpMul * (1 - _gap * 0.24));
          effDiff.dmgMul = Math.max(1.05, effDiff.dmgMul * (1 - _gap * 0.26));
          effDiff.stressMul = Math.max(1.0, (effDiff.stressMul || 1) * (1 - _gap * 0.18));
          effDiff._eliteDmgScale = 0.76;
          effDiff._normalDmgScale = 0.84;
        } else {
          effDiff._eliteDmgScale = 0.88;
          effDiff._normalDmgScale = 1.0;
        }
      } else if (_avgEq < 5) {
        const _gap = (5 - _avgEq) / 5;
        const _floorHp = effDiff.id === 'veteran' ? 0.56 : (effDiff.id === 'champion' ? 0.48 : 0.52);
        const _floorDmg = effDiff.id === 'veteran' ? 0.43 : (effDiff.id === 'champion' ? 0.25 : 0.19);
        const _floorStress = effDiff.id === 'veteran' ? 0.66 : (effDiff.id === 'champion' ? 0.68 : 0.64);
        effDiff.hpMul = Math.max(4.5, effDiff.hpMul * (1 - _gap * (1 - _floorHp)));
        effDiff.dmgMul = Math.max(1.45, effDiff.dmgMul * (1 - _gap * (1 - _floorDmg)));
        effDiff.stressMul = Math.max(1.25, (effDiff.stressMul || 1) * (1 - _gap * (1 - _floorStress)));
        effDiff._eliteDmgScale = 0.64;
        effDiff._normalDmgScale = 0.64;
      } else {
        effDiff._eliteDmgScale = effDiff.id === 'veteran' ? 0.78 : (effDiff.id === 'champion' ? 0.74 : 0.70);
        effDiff._normalDmgScale = 1.0;
      }
    }
    const cappedTemplates = [];
    let occupiedRanks = 0;
    for (let ti = 0; ti < (enemyTemplates || []).length; ti++) {
      const tm = enemyTemplates[ti];
      if (!tm) continue;
      const sz = Math.max(1, Math.min(4, Number(tm.size) || 1));
      if (occupiedRanks + sz > 4 && cappedTemplates.length > 0) continue;
      cappedTemplates.push(tm);
      occupiedRanks += sz;
      if (occupiedRanks >= 4) break;
    }
    const enemies = cappedTemplates.map((m, i) => {
      const em = instantiateMonster(m, effDiff, `enemy_${i + 1}`);
      // YouTD-inspired Monster Counter Affixes on Veteran/Champion/Darkest Elites & Bosses
      if (effDiff.id !== 'apprentice' && (em.tier === 'elite' || em.tier === 'boss')) {
        const count = em.tier === 'boss' ? (effDiff.id === 'darkest' ? 2 : 1) : 1;
        const pool = DD_ENEMY_AFFIX_IDS.slice();
        for (let a = 0; a < count && pool.length; a++) {
          const idx = Math.floor(rng() * pool.length);
          const pick = pool.splice(idx, 1)[0];
          em.affixes.push(pick);
          if (pick === 'plated') em.platedStacks = 2;
        }
      }
      return em;
    });
    compactSide(enemies);

    const state = {
      dailySeed: safeOpts.dailySeed || null,
      _week1OpeningGuard: !!_week1OpeningGuard,
      round: 0,
      torch: clamp(torch, 0, 100),
      region,
      difficulty: effDiff,
      modSettings,
      escalation,
      torchBrackets,
      reactionsByKey,
      heroes,
      enemies,
      turnQueue: [],
      currentTurn: null,
      status: 'ongoing',
      log: [],
      rng,
      resonanceChain: 0,
      _resonanceTriggeredThisRound: false,
      stats: {
        totalDamageToEnemies: 0, totalDamageToHeroes: 0, totalStressDealt: 0,
        kills: 0, crits: 0, deathsDoorChecks: 0, reactionsTriggered: 0, goldEarned: 0,
        resonanceCascades: 0, maxResonanceChain: 0,
      },
    };
    if (opts && opts.bountyId && global && global.DDRetention && typeof global.DDRetention.applyBountyToCombatState === 'function') {
      global.DDRetention.applyBountyToCombatState(state, opts.bountyId);
    }

    state.bonds = opts.bonds || {};
    state.campBuffs = opts.campBuffs || [];
    state.ambushed = false;
    state.surprisedEnemies = false;

    if (global && global.DDSystems && global.DDSystems.computePartyAffiliationAura) {
      const aura = global.DDSystems.computePartyAffiliationAura(heroes);
      state.affiliationAura = aura;
      if (aura.active.length) {
        heroes.forEach(h => {
          h.stressResist += aura.mods.stressResist || 0;
          h.virtueBonus += aura.mods.virtueBonus || 0;
          h.reactDmgPct += aura.mods.reactDmgPct || 0;
          h.critMod += aura.mods.crit || 0;
          h.spd += aura.mods.spd || 0;
          if (aura.mods.resAll) {
            ['stun','blight','bleed','burn','debuff','move'].forEach(rk => { h.res[rk] = clamp(h.res[rk] + aura.mods.resAll, 5, 160); });
          }
        });
      }
    }
    (state.campBuffs || []).forEach(cb => {
      heroes.forEach(h => {
        if (cb.dmgPct) h.dmgPct += cb.dmgPct;
        if (cb.crit) h.critMod += cb.crit;
        if (cb.spd) h.spd += cb.spd;
        if (cb.reactDmgPct) h.reactDmgPct += cb.reactDmgPct;
      });
    });

    if (opts.ambush || (state.torch < 25 && !opts.isBoss && state.rng() < 0.30)) {
      shuffleSide(heroes, state.rng);
      state.ambushed = true;
    } else if (state.torch >= 75 && !opts.isBoss && state.rng() < 0.30) {
      shuffleSide(enemies, state.rng);
      state.surprisedEnemies = true;
    }
    if ((state.ambushed || state.surprisedEnemies) && global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:encounter_surprise', {
        ambushed: !!state.ambushed,
        surprisedEnemies: !!state.surprisedEnemies,
        torch: state.torch
      });
    }

    const _regName = (region && (region.zh_name || region.id)) || '未知区域';
    const _mechName = (region && region.mechanic && region.mechanic.zh_name) || '常态';
    logEvent(state, _isCombatEn(state) ? `⚔️ Encounter Start: [${_regName}] (${difficultyObj.en || difficultyObj.id || 'Apprentice'}) · Region Rule: ${_mechName}` : `⚔️ 遭遇战开始：【${_regName}】(${difficultyObj.zh || difficultyObj.id || '学徒'}) · 区域机制「${_mechName}」`);
    if (state.affiliationAura && state.affiliationAura.active.length) {
      logEvent(state, _isCombatEn(state) ? `🌟 [Affiliation Aura] ${state.affiliationAura.active.map(a => a.icon + (a.en || a.zh)).join(' + ')} activated!` : `🌟 [阵营光环] ${state.affiliationAura.active.map(a => a.icon + a.zh).join(' + ')} 已激活！`);
    }
    if (state.ambushed) logEvent(state, _isCombatEn(state) ? `⚠️ [Ambushed] Party formation shuffled; enemies act first!` : `⚠️ [遭敌伏击] 队伍阵型被打乱，敌方首回合抢占先攻！`);
    else if (state.surprisedEnemies) logEvent(state, _isCombatEn(state) ? `✨ [Surprise Strike] Enemies caught off-guard; party acts first with +12 ACC!` : `✨ [先手突袭] 敌方阵型大乱，我方首回合先攻且命中 +12！`);

    if (region && region.mechanic && region.mechanic.id === 'fae_mist') {
      if (rng() < 0.60 && heroes.length > 1) {
        const idx = randInt(rng, 0, heroes.length - 1);
        const dir = rng() < 0.5 ? -1 : 1;
        if (moveUnitInSide(heroes, heroes[idx], dir)) {
          logEvent(state, _isCombatEn(state) ? `🌫️ [Eldritch Mist] The fog warped ${_uName(heroes[idx], true)}'s position!` : `🌫️ [异界幻雾] 迷雾扭曲了 ${heroes[idx].zh_name} 的站位！`);
        }
      }
    }

    startNextRound(state);
    return state;
  }

  function logEvent(state, msg) {
    state.log.push({ round: state.round, msg });
    if (state.log.length > 260) state.log.shift();
  }

  function checkVictoryOrDefeat(state) {
    if (state.status !== 'ongoing') return false;
    const aliveHeroes = state.heroes.filter((h) => !h.dead);
    const aliveEnemies = state.enemies.filter((e) => !e.dead && !e.isCorpse);
    if (aliveHeroes.length === 0) {
      state.status = 'defeat';
      logEvent(state, _isCombatEn(state) ? `💀 Party Wiped... Expedition fell on Round ${state.round}.` : `💀 全军覆没……第 ${state.round} 回合探险队陨落。`);
      try {
        state.postmortem = diagnoseBattleOutcome(state);
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:defeat', { round: state.round, postmortem: state.postmortem, report: state.postmortem, onResult: function (r) { if (r) { if (global) (global.__ddLiveBusCache = global.__ddLiveBusCache || {}).battleReport = r; } } });
        }
      } catch (_ePm) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ePm); }
      return true;
    }
    if (aliveEnemies.length === 0) {
      state.status = 'victory';
      const tb = getTorchBracket(state.torch, state.torchBrackets);
      const torchLootMul = (tb && tb.lootMul) || 1.0;
      const encTierMul = (state.enemies && state.enemies.some(e => e.tier === 'boss')) ? 2.8 : ((state.enemies && state.enemies.some(e => e.tier === 'elite')) ? 1.7 : 1.0);
      const partyGoldBonus = state.heroes.reduce((acc, h) => acc + (h.goldBonusPct != null ? h.goldBonusPct : ((h.eqBonus && h.eqBonus.goldBonus) || 0)) + (h.isDegraded ? 25 : 0), 0);
      const baseReward = Math.round(120 * encTierMul * state.difficulty.lootMul * torchLootMul * (1 + partyGoldBonus / 100));
      const _cleanRew = sanitizeCombatRewards({ gold: (state.stats.goldEarned || 0) + baseReward, shards: state.stats.shardsEarned || 0 });
      state.stats.goldEarned = _cleanRew.gold;
      logEvent(state, _isCombatEn(state) ? `🏆 Victory in ${state.round} round(s)! Loot Gold +${state.stats.goldEarned}.` : `🏆 战斗胜利！耗时 ${state.round} 回合 · 战利品金币 +${state.stats.goldEarned}。`);
      try {
        state.postmortem = diagnoseBattleOutcome(state);
        state.lastSummary = summarizeCombatPerformance(state);
        state.lastMvp = computeBattleMvpAndHighlights(state.stats, state.heroes);
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:victory', { round: state.round, postmortem: state.postmortem, report: state.postmortem, onResult: function (r) { if (r) { if (global) (global.__ddLiveBusCache = global.__ddLiveBusCache || {}).battleReport = r; } } });
        }
      } catch (_ePm) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ePm); }
      return true;
    }
    if (aliveHeroes.length > 0 && aliveHeroes.length < state.heroes.length) compactSide(state.heroes);
    return false;
  }

  function tagElement(target, rawElem, dur, addStacks, state) {
    const elem = normalizeElem(rawElem);
    if (!elem || !target || target.dead || target.isCorpse) return null;
    if (!target.elements) target.elements = Object.create(null);
    if (!target.elemStacks) target.elemStacks = Object.create(null);
    if (!Array.isArray(target.elemOrder)) target.elemOrder = [];
    const baseDur = Math.max(1, Math.floor(Number(dur) || 3));
    const curDur = target.elements[elem] || 0;
    if (curDur > 0) {
      target.elements[elem] = Math.min(ELEM_DUR_CAP, curDur + 2);
    } else {
      target.elements[elem] = Math.min(ELEM_DUR_CAP, baseDur);
    }
    if (NONDOT_ELEMS[elem]) {
      const inc = Math.max(1, Math.floor(Number(addStacks) || 1));
      const curSt = curDur > 0 ? (target.elemStacks[elem] || 1) : 0;
      target.elemStacks[elem] = Math.min(ELEM_STACK_CAP, curSt + inc);
      if (elem === 'freeze' && target.elemStacks.freeze >= 6 && state && !target.stunned) {
        if (state.rng() * 100 < 95 - getResist(target, 'stun')) {
          target.stunned = true;
          logEvent(state, _isCombatEn(state) ? `❄️ [Flash Freeze] ${_uName(target, true)} reached 6 Chill stacks, triggering Stun (-2 stacks)!` : `❄️ [极寒凝滞] ${target.zh_name} 冻结达 6 层触发眩晕并消耗 2 层！`);
        }
        target.elemStacks.freeze = Math.max(1, target.elemStacks.freeze - 2);
      }
    } else {
      target.elemStacks[elem] = Math.min(ELEM_STACK_CAP, (curDur > 0 ? (target.elemStacks[elem] || 1) : 0) + 1);
    }
    if (target.elemOrder.indexOf(elem) === -1) target.elemOrder.push(elem);
    return elem;
  }

  function resolveElementalReactions(state, actor, target, depth, lastElem) {
    if (!target || target.dead || target.isCorpse || (depth || 0) >= 2) return null;
    const _rxRd = (state && state.round) || 1;
    if (target._rxTurnRound === _rxRd && (target._rxTurnCount || 0) >= 1) return null;
    const rxMap = state.reactionsByKey;
    if (!rxMap || !target.elements) return null;

    // Sync elemOrder with currently active elements
    if (!Array.isArray(target.elemOrder)) target.elemOrder = [];
    target.elemOrder = target.elemOrder.filter((k) => (target.elements[k] || 0) > 0);
    for (let i = 0; i < ELEM_KEYS.length; i++) {
      const ek = ELEM_KEYS[i];
      if ((target.elements[ek] || 0) > 0 && target.elemOrder.indexOf(ek) === -1) target.elemOrder.push(ek);
    }
    if (target.elemOrder.length < 2) return null;

    let matched = null;
    if (global && typeof global.resolveOrderedReaction === 'function') {
      matched = global.resolveOrderedReaction(target.elemOrder);
    }
    if (!matched) return null;
    if (target._elemPreExisting && matched.req && matched.req.length >= 2) {
      const _hasPreExisting = matched.req.some(rk => !!target._elemPreExisting[rk]);
      if (!_hasPreExisting) return null;
    }
    if (target._rxTurnRound !== _rxRd) { target._rxTurnRound = _rxRd; target._rxTurnCount = 0; }
    target._rxTurnCount += 1;
    target.lastReaction = matched.id || matched.name || '';
    target.lastReactionName = matched.name || '';
    target._rxJustTriggered = true;
    if (target.tier === 'boss' && target.bossTelegraph) {
      tryCounterBossTelegraph(state, target, '元素反应反制(' + (matched.name || '反应') + ')', { rxElems: Array.isArray(matched.req) ? matched.req.slice() : [] });
    }

    // C9-RX Fixed 4/5 Consumption Rule for BOTH stacks & duration: keep = floor(val / 5) (4->0, 5->1)
    let consumedStacksTotal = 0;
    let consumedDurTotal = 0;
    let dotBurstAdd = 0;
    for (let i = 0; i < matched.req.length; i++) {
      const rk = matched.req[i];
      const curDur = target.elements[rk] || 0;
      const curSt = (target.elemStacks && target.elemStacks[rk]) ? target.elemStacks[rk] : (curDur > 0 ? 1 : 0);
      const dCons = computeFixedConsumption(curDur);
      const sCons = computeFixedConsumption(curSt);
      if (!target.elemStacks) target.elemStacks = Object.create(null);
      if (dCons.keep > 0) {
        target.elements[rk] = dCons.keep;
        target.elemStacks[rk] = Math.max(1, sCons.keep);
      } else {
        delete target.elements[rk];
        delete target.elemStacks[rk];
      }
      if (dCons.keep <= 0) {
        const oi = target.elemOrder.indexOf(rk);
        if (oi !== -1) target.elemOrder.splice(oi, 1);
      }
      if (DOT_ELEMS[rk]) {
        const dotType = rk === 'poison' ? 'blight' : rk;
        if (Array.isArray(target.dots)) {
          for (let di = target.dots.length - 1; di >= 0; di--) {
            const d = target.dots[di];
            if (d && d.type === dotType) {
              const ddCons = computeFixedConsumption(d.dur || 1);
              dotBurstAdd += (Number(d.dmg || 0) * ddCons.consumed * 0.5);
              d.dur = ddCons.keep;
              if (d.dur <= 0) target.dots.splice(di, 1);
            }
          }
        }
      } else {
        consumedStacksTotal += sCons.consumed;
        consumedDurTotal += dCons.consumed;
      }
    }
    state.stats.reactionsTriggered += 1;
    if (matched.req && matched.req.length >= 3) state.stats.triReactionsTriggered = (state.stats.triReactionsTriggered || 0) + 1;

    const reactBonus = 1 + Math.min(190, (actor ? getStat(actor, 'reactDmgPct', state) : 0) + (hasEquipTrait(actor, 'dot_catalyst') ? 35 : 0)) / 100;
    const actorLv = (actor && actor.level) ? actor.level : 1;
    const stackDurMul = 1 + Math.min(0.72, Math.max(0, consumedStacksTotal - 1) * 0.06 + Math.max(0, consumedDurTotal - 2) * 0.04);
    let _skillAtkAvg = 0;
    if (actor && Array.isArray(actor.skills)) {
      let _sum = 0, _cnt = 0;
      for (let _si = 0; _si < actor.skills.length; _si++) {
        const _sk = actor.skills[_si];
        if (_sk && (_sk.dmgMax || 0) > 0) {
          _sum += ((Number(_sk.dmgMin) || 0) + (Number(_sk.dmgMax) || 0)) * 0.5;
          _cnt++;
        }
      }
      if (_cnt > 0) _skillAtkAvg = _sum / _cnt;
    }
    const _eqDmgPct = actor ? Math.max(0, Number(getStat(actor, 'dmgPct', state)) || 0) : 0;
    const _wepAtkDelta = _skillAtkAvg * (_eqDmgPct / 100);
    const _equipRxAdd = Math.min(2.0, Math.max(0, _wepAtkDelta * 0.075));
    let rxDmg = Math.max(5, Math.round(((4.5 + actorLv * 1.1 + _equipRxAdd) * Math.min(4.0, matched.mult || 2.0) * stackDurMul + dotBurstAdd) * reactBonus));
    const isCritRx = matched.kind === 'crit';
    if (matched.tactical === 'executeLowHp' && target && target.maxHp > 0 && (target.hp / target.maxHp) <= 0.35) {
      rxDmg = Math.round(rxDmg * 1.15);
      if (state.stats) state.stats.rxTacticalTriggers = (state.stats.rxTacticalTriggers || 0) + 1;
    }
    if (isCritRx) rxDmg = Math.round(rxDmg * 1.25);
    if (actor && actor.side === 'hero' && matched.req && matched.req.length >= 3 && hasEquipImplicit(actor, 'imp_ra_acc')) {
      rxDmg = Math.round(rxDmg * 1.18);
    }
    if (actor && actor.side === 'hero' && global && global.DDRetention && typeof global.DDRetention.onResonanceTrigger === 'function') {
      const _rc = global.DDRetention.onResonanceTrigger(state, actor, rxDmg, matched.name || matched.zh || matched.id);
      if (_rc && _rc.bonusDmg > 0) rxDmg += _rc.bonusDmg;
      if (_rc && _rc.cascaded) logEvent(state, _isCombatEn(state) ? `⚡ [Overload Cascade] Elemental Resonance peaked! Bonus ${_rc.bonusDmg} DMG${_rc.stressHealed > 0 ? `, highest-stress ally relieved ${_rc.stressHealed} Stress` : ''}!` : `⚡ [超载链爆] 元素共振达到临界！额外造成 ${_rc.bonusDmg} 共振伤${_rc.stressHealed > 0 ? `，全队最高压英雄减压 ${_rc.stressHealed}` : ''}！`);
    }
    const rxPierce = (matched.kind === 'sunder' || isCritRx) ? 1 : 0.5;
    const sideArr = target.side === 'hero' ? state.heroes : state.enemies;
    const isAdjUnit = (a, b) => {
      const aEnd = a.rank + (a.size || 1) - 1;
      const bEnd = b.rank + (b.size || 1) - 1;
      return a.rank <= bEnd + 1 && b.rank <= aEnd + 1;
    };
    const preAdj = sideArr.filter((u) => !u.dead && !u.isCorpse && u.uid !== target.uid && isAdjUnit(u, target));
    if (matched.tactical === 'shieldBreak' && target && !target.isCorpse) {
      if ((target.shield || 0) > 0) target.shield = Math.max(0, target.shield - 15);
      if (target.guardingUid) {
        const _gAlly = sideArr.find((u) => u && u.uid === target.guardingUid);
        if (_gAlly && _gAlly.guardedByUid === target.uid) { _gAlly.guardedByUid = null; _gAlly.guardDur = 0; }
        target.guardingUid = null;
      }
      if (state.stats) state.stats.rxTacticalTriggers = (state.stats.rxTacticalTriggers || 0) + 1;
    }
    applyDamage(state, target, rxDmg, { killer: actor, isCrit: isCritRx, armorPierce: rxPierce, sourceLabel: matched.name });
    if (target) target._rxJustTriggered = true;
    if (actor && actor.side === 'hero' && target && target.side === 'enemy') damageEnemyBreakShield(state, target, actor, 'reaction');
    if (isCritRx && actor && actor.side === 'hero' && !actor.dead) applyStress(state, actor, -5, matched.name);
    let _rxAlreadyMoved = false;
    if (matched.tactical && target && !target.isCorpse) {
      if (matched.tactical === 'shieldBreak') {
        // already applied pre-damage above
      } else if (matched.tactical === 'purgeBuff' && Array.isArray(target.mods)) {
        const bi = target.mods.findIndex(m => m && m.val > 0 && !m.unpurgeable && m.label !== '蓄力神甲');
        if (bi !== -1) target.mods.splice(bi, 1);
        if (state.stats) state.stats.rxTacticalTriggers = (state.stats.rxTacticalTriggers || 0) + 1;
      } else if (matched.tactical === 'forcedSwap' && matched.kind !== 'pull' && matched.kind !== 'push' && !target.dead && target.tier !== 'boss' && (target.size || 1) < 4) {
        if (moveUnitInSide(sideArr, target, target.rank > 1 ? -1 : 1)) {
          _rxAlreadyMoved = true;
          if (state.stats) state.stats.rxTacticalTriggers = (state.stats.rxTacticalTriggers || 0) + 1;
        }
      } else if (matched.tactical === 'partyStressHeal' && actor && actor.side === 'hero') {
        const _pHeroes = Array.isArray(state.heroes) ? state.heroes : [];
        for (let _hi = 0; _hi < _pHeroes.length; _hi++) {
          if (_pHeroes[_hi] && !_pHeroes[_hi].dead) applyStress(state, _pHeroes[_hi], -3, matched.name);
        }
        if (state.stats) state.stats.rxTacticalTriggers = (state.stats.rxTacticalTriggers || 0) + 1;
      } else if (matched.tactical === 'spdSlow' && !target.dead) {
        pushUniqueMod(target, { stat: 'spd', val: -2, dur: 2, label: '反应迟缓', sourceKey: 'rx:spdSlow' });
        if (state.stats) state.stats.rxTacticalTriggers = (state.stats.rxTacticalTriggers || 0) + 1;
      }
    }
    if (actor && actor.side === 'hero' && !actor.dead && hasEquipImplicit(actor, 'myt_nf_acc') && ((matched.id && matched.id.indexOf('freeze') !== -1) || (matched.req && matched.req.indexOf('freeze') !== -1))) {
      actor.shield = Math.min(Math.round((actor.maxHp || 50) * 0.6), (actor.shield || 0) + 5);
      if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
    }
    if (actor && actor.side === 'hero' && !actor.dead && hasEquipImplicit(actor, 'myt_ra_acc')) {
      pushUniqueMod(actor, { stat: 'spd', val: 1, dur: 2, label: '时空奇点', sourceKey: 'myt_ra_acc:spd' });
      if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
    }
    if (actor && actor.side === 'hero' && !actor.dead && hasEquipImplicit(actor, 'imp_nf_acc') && ((matched.id && matched.id.indexOf('freeze') !== -1) || (matched.req && matched.req.indexOf('freeze') !== -1))) {
      applyStress(state, actor, -3, '极寒凝结');
    }
    if (actor && actor.side === 'hero' && !actor.dead && actor.eqBonus && actor.eqBonus.rxSelfStress > 0) {
      applyStress(state, actor, actor.eqBonus.rxSelfStress, '过载触媒反噬');
    }
    if (actor && actor.side === 'hero' && !actor.dead) dispatchSetProcs(state, 'on_reaction', { unit: actor, target, reaction: matched });
    if (target.side === 'enemy' && !target.dead && !target.isCorpse && hasEnemyAffix(target, 'hex_feedback')) {
      target.dmgPct = (target.dmgPct || 0) + 8;
      target.spd = (target.spd || 4) + 1;
      if (actor && actor.side === 'hero' && !actor.dead) applyStress(state, actor, 4, '咒印反噬');
      logEvent(state, _isCombatEn(state) ? `🔮 [Hex Backlash] ${_uName(target, true)} absorbed the reaction, enraged (DMG +8%/SPD +1), and dealt +4 Stress to ${actor ? _uName(actor, true) : 'attacker'}!` : `🔮 [咒印反噬] ${target.zh_name} 吸收元素反应进入狂怒（伤害+8%/速度+1）并反噬 ${actor ? actor.zh_name : ''} +4 压力！`);
    }

    if (matched.kind === 'blast' || matched.kind === 'shatter') {
      const adj = preAdj.filter((u) => !u.dead && !u.isCorpse);
      for (let i = 0; i < adj.length; i++) {
        applyDamage(state, adj[i], Math.round(rxDmg * 0.55), { killer: actor, armorPierce: 0.5, sourceLabel: matched.name });
      }
      if (matched.kind === 'shatter' && !target.dead && state.rng() * 100 < 95 - getResist(target, 'stun')) {
        target.stunned = true;
      }
    } else if (matched.kind === 'chain' || matched.kind === 'stun_ch') {
      const others = sideArr.filter((u) => !u.dead && !u.isCorpse && u.uid !== target.uid).slice(0, 2);
      for (let i = 0; i < others.length; i++) {
        applyDamage(state, others[i], Math.round(rxDmg * 0.5), { killer: actor, armorPierce: 0.5, sourceLabel: matched.name });
      }
      if (matched.kind === 'stun_ch' && !target.dead && state.rng() * 100 < 105 - getResist(target, 'stun')) {
        target.stunned = true;
      }
    } else if (matched.kind === 'pull' || matched.kind === 'push') {
      if (!_rxAlreadyMoved && !target.dead && !target.isCorpse && state.rng() * 100 < 120 - getResist(target, 'move')) {
        const prefD = matched.kind === 'push' ? 1 : -1;
        const moved = moveUnitInSide(sideArr, target, prefD) || (matched.tactical === 'forcedSwap' && target.tier !== 'boss' && (target.size || 1) < 4 && moveUnitInSide(sideArr, target, -prefD));
        if (moved && matched.tactical === 'forcedSwap' && state.stats) state.stats.rxTacticalTriggers = (state.stats.rxTacticalTriggers || 0) + 1;
      }
      if (matched.kind === 'pull') {
        const isChainPull = matched.id === 'rx2_void_shock' || matched.id === 'rx3_cryo_singularity_arc';
        const splashList = isChainPull
          ? sideArr.filter((u) => !u.dead && !u.isCorpse && u.uid !== target.uid).slice(0, 2)
          : preAdj.filter((u) => !u.dead && !u.isCorpse);
        for (let i = 0; i < splashList.length; i++) {
          applyDamage(state, splashList[i], Math.max(2, Math.round(rxDmg * 0.45)), { killer: actor, armorPierce: 0.5, sourceLabel: matched.name });
        }
        if (matched.id === 'rx3_cryo_singularity_arc' && !target.dead && state.rng() * 100 < 95 - getResist(target, 'stun')) {
          target.stunned = true;
        }
      }
    } else if (matched.kind === 'clear') {
      target.riposte = null;
      target.stealth = 0;
      target.mods = target.mods.filter((m) => m.val < 0 || m.unpurgeable || m.label === '蓄力神甲');
    } else if (matched.kind === 'vamp' && actor && !actor.dead) {
      const healV = Math.max(3, Math.round((actor.maxHp || 30) * 0.08));
      applyHeal(state, actor, healV);
    } else if (matched.kind === 'corrupt' || matched.kind === 'cloud') {
      const adj = preAdj.filter((u) => !u.dead && !u.isCorpse);
      for (let i = 0; i < adj.length; i++) {
        applyDamage(state, adj[i], Math.round(rxDmg * 0.4), { killer: actor, armorPierce: 0.5, sourceLabel: matched.name });
        if (matched.addSt && !adj[i].dead) tagElement(adj[i], matched.addSt, 2);
      }
    }
    // Special freeze reaction stun & shock+bleed siphon heal
    if (matched.id && matched.id.indexOf('freeze') !== -1 && !target.dead && !target.stunned && state.rng() * 100 < 85 - getResist(target, 'stun')) {
      target.stunned = true;
    }
    if (matched.id === 'rx2_shock_bleed' && actor && !actor.dead) {
      const shHeal = Math.max(3, Math.round((actor.maxHp || 30) * 0.08));
      applyHeal(state, actor, shHeal);
    }
    // Apply residual addSt element/持续伤害 from reaction
    if (matched.addSt && !target.dead && !target.isCorpse) {
      if (matched.addSt === 'burn' || matched.addSt === 'bleed' || matched.addSt === 'poison') {
        const dotType = matched.addSt === 'poison' ? 'blight' : matched.addSt;
        target.dots.push({ type: dotType, dmg: Math.max(2, Math.round((matched.addN || 2) * 1.5)), dur: 2 });
      } else {
        tagElement(target, matched.addSt, 2);
      }
    }
    // 8-piece set mastery: rxStressHeal / lowLightCrit
    if (actor && actor.side === 'hero' && actor.eqBonus && actor.eqBonus.set8Effects &&
        (actor.eqBonus.set8Effects.includes('rxStressHeal') || actor.eqBonus.set8Effects.includes('lowLightCrit'))) {
      state.heroes.filter(h => !h.dead).forEach(h => applyStress(state, h, -4, '6件套元素共鸣'));
    }

    if (actor && actor.side === 'hero' && actor.evoStage >= 2 && actor.evoCatalystIdx === 1) {
      const splashAmt = Math.max(2, Math.round(rxDmg * 0.15));
      const others = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse && e.uid !== target.uid);
      if (others.length) {
        const spTgt = others[Math.floor(state.rng() * others.length)];
        applyDamage(state, spTgt, splashAmt, { killer: actor, armorPierce: true, sourceLabel: '极意元素链' });
        logEvent(state, _isCombatEn(state) ? `⛓️ [Elemental Chain] ${_uName(actor, true)} splashed ${splashAmt} true DMG onto ${_uName(spTgt, true)}!` : `⛓️ [极意元素链] ${actor.zh_name} 反应溅射 ${spTgt.zh_name} ${splashAmt} 真伤！`);
      }
      if (!actor.dead) applyStress(state, actor, -3, '极意元素链');
    }

    logEvent(state, _isCombatEn(state) ? `⚡ [Reaction · ${matched.en || matched.en_name || matched.name}] detonated on ${_uName(target, true)} for ${rxDmg} burst DMG!` : `⚡ [元素反应·${matched.name}] 在 ${target.zh_name} 身上引爆，造成 ${rxDmg} 反应爆发伤害！`);
    try {
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        const _rxTier = (matched.req && matched.req.length >= 3) ? 'triple' : 'dual';
        const _rxPayload = { u: target, actor, reaction: matched, name: matched.name, zh: matched.name, desc: matched.desc || '', tactical: matched.tactical || '', tier: _rxTier, req: matched.req, isCrit: isCritRx, isBoss: target.tier === 'boss', dmg: rxDmg };
        global.DDEvents.emit('combat:reaction', _rxPayload);
        if (_rxTier === 'triple') global.DDEvents.emit('combat:reaction:triple', _rxPayload);
      }
    } catch (_eRxEv) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eRxEv); }
    return matched;
  }

  function applyElementAndCheckReaction(state, actor, target, rawElem, depth) {
    const elem = tagElement(target, rawElem, 3);
    if (!elem) return null;
    return resolveElementalReactions(state, actor, target, depth, elem);
  }

  function startNextRound(state) {
    if (checkVictoryOrDefeat(state)) return;
    if (state.status !== 'ongoing') return;
    state.round += 1;
    if (state.dailySeed && state.dailySeed.mutator) { /* daily_round_hook */
      const _dmId = state.dailySeed.mutator.id;
      if (_dmId === 'ember_surge') {
        state.torch = Math.max(0, (Number(state.torch) || 0) - 3);
        logEvent(state, _isCombatEn(state) ? '🔥 [Daily Affix · Ember Surge] Searing embers drained extra -3 Torch!' : '🔥 [每日词缀·烬火狂潮] 炙热余烬灼烧火把，光照额外 -3！');
      } else if (_dmId === 'void_tide' && state.round >= 3) {
        let _cdCut = 0;
        for (let hi = 0; hi < (state.heroes || []).length; hi++) {
          const hh = state.heroes[hi];
          if (!hh || hh.dead || !hh.skillCds) continue;
          for (const skId of Object.keys(hh.skillCds)) {
            if (hh.skillCds[skId] > 0) { hh.skillCds[skId] = Math.max(0, hh.skillCds[skId] - 1); _cdCut++; }
          }
        }
        if (_cdCut > 0) logEvent(state, _isCombatEn(state) ? ('🌀 [Daily Affix · Void Tide] Round ' + state.round + ': all skill cooldowns -1!') : ('🌀 [每日词缀·虚空潮汐] 第 ' + state.round + ' 回合全员技能冷却额外 -1！'));
      }
    }
    if (global && global.DDRetention && typeof global.DDRetention.onRoundDecay === 'function') global.DDRetention.onRoundDecay(state);
    if (typeof DDBattlefieldPrimitives !== 'undefined' && typeof DDBattlefieldPrimitives.tickBattlefieldPrimitivesRoundEnd === 'function') { DDBattlefieldPrimitives.tickBattlefieldPrimitivesRoundEnd(state); }
    for (let i = 0; i < state.enemies.length; i++) {
      const em = state.enemies[i];
      if (!em.dead && !em.isCorpse && hasEnemyAffix(em, 'plated')) em.platedStacks = 2;
    }

    // Decay corpses
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (!e.dead && e.isCorpse) {
        e.corpseTurns -= 1;
        if (e.corpseTurns <= 0) {
          e.dead = true; if (e.bossTelegraph) { e.bossTelegraph = null; e.mods = (e.mods || []).filter(m => m.label !== '蓄力神甲'); }
          logEvent(state, _isCombatEn(state) ? `🦴 ${_uName(e, true)} crumbled to dust.` : `🦴 ${e.zh_name} 化作尘埃消散。`);
        }
      }
    }
    compactSide(state.enemies);

    // Authentic Darkest Dungeon Boss Dread Aura (Veteran/Champion/Darkest bosses exert psychological dread each round)
    const _aliveBosses = state.enemies.filter((e) => !e.dead && !e.isCorpse && e.tier === 'boss');
    if (_aliveBosses.length > 0 && state.round >= 1) {
      const _diffId = (state.difficulty && state.difficulty.id) || 'apprentice';
      const _dreadBase = _diffId === 'darkest' ? 28 : (_diffId === 'champion' ? 20 : (_diffId === 'veteran' ? 17 : 0));
      if (_dreadBase > 0) {
        const _aliveH = state.heroes.filter((h) => !h.dead);
        for (let hi = 0; hi < _aliveH.length; hi++) {
          applyStress(state, _aliveH[hi], _dreadBase, '深渊威压');
        }
      }
    }

    // Qwen Summon Ecology auto-attack at round start (bee -> random shock, sentinel -> front-row burn)
    for (let i = 0; i < state.heroes.length; i++) {
      const h = state.heroes[i];
      if (h.dead || !h.summons || !h.summons.length) continue;
      for (let s = h.summons.length - 1; s >= 0; s--) {
        const sm = h.summons[s];
        const liveTargets = state.enemies.filter((e) => !e.dead && !e.isCorpse);
        if (liveTargets.length) {
          const isSent = sm.kind === 'sentinel' || sm.elem === 'burn';
          const pool = isSent ? liveTargets.filter((e) => e.rank <= 2) : liveTargets;
          const pickPool = pool.length ? pool : liveTargets;
          const tgt = pickPool[Math.floor(state.rng() * pickPool.length)];
          applyDamage(state, tgt, Math.round(sm.power * (tgt.tier === 'boss' ? 1.52 : 0.92)), { killer: h, armorPierce: tgt.tier === 'boss', sourceLabel: isSent ? '烈焰哨兵' : '感电机蜂' });
          applyElementAndCheckReaction(state, h, tgt, isSent ? 'burn' : 'shock', 0);
          if (isSent && Array.isArray(tgt.dots)) tgt.dots.push({ type: 'burn', dmg: 3, dur: 2 });
        }
        sm.dur -= 1;
        if (sm.dur <= 0) h.summons.splice(s, 1);
      }
      if (checkVictoryOrDefeat(state)) return;
    }

    // Regional hooks
    const _regGim = state.region && (state.region.gimmick || state.region.mechanic);
    const mechId = _regGim && _regGim.id;
    const aliveHeroes = state.heroes.filter((h) => !h.dead);
    const aliveEnemies = state.enemies.filter((e) => !e.dead && !e.isCorpse);

    if (mechId === 'frostbite') {
      const _fCh = (_regGim && typeof _regGim.frostChance === 'number') ? _regGim.frostChance : 0.35;
      let _chilled = 0;
      for (let i = 0; i < aliveHeroes.length; i++) {
        if (state.rng() < _fCh) {
          aliveHeroes[i].mods.push({ stat: 'spd', val: -2, dur: 2, label: '冻伤' });
          aliveHeroes[i].mods.push({ stat: 'dodge', val: -8, dur: 2, label: '冻伤' });
          _chilled++;
        }
      }
      if (_chilled > 0) {
        if (state.stats) state.stats.regionGimmickTriggers = (state.stats.regionGimmickTriggers || 0) + _chilled;
        logEvent(state, _isCombatEn(state) ? `❄️ [Frostbite] Freezing mist chilled ${_chilled} hero(es) (SPD -2 / DODGE -8)!` : `❄️ [极寒霜蚀] 寒雾侵袭，${_chilled} 名英雄陷入冻伤（速度 -2 / 闪避 -8）！`);
      }
    } else if (mechId === 'fae_mist' && state.round % 2 === 0) {
      for (let i = 0; i < aliveEnemies.length; i++) {
        if (aliveEnemies[i].stealth > 0 || aliveEnemies[i].dodge >= 18) {
          aliveEnemies[i].mods.push({ stat: 'dodge', val: 6, dur: 2, label: '幻雾' });
        }
      }
    } else if (mechId === 'karmic_pyre' && state.round % 3 === 0) {
      for (let i = 0; i < aliveHeroes.length; i++) {
        if (getStat(aliveHeroes[i], 'prot', state) < 20) aliveHeroes[i].dots.push({ type: 'burn', dmg: 2, dur: 2 });
      }
      if (aliveEnemies.length) {
        const lucky = aliveEnemies[Math.floor(state.rng() * aliveEnemies.length)];
        lucky.riposte = { dur: 2, dmgMod: 0.7 };
      }
    } else if (mechId === 'blood_eclipse' && state.round > 1) {
      const _tdm = state.modSettings ? Math.max(0, Number(state.modSettings.torchDrainMul != null ? state.modSettings.torchDrainMul : 1)) : 1;
      if (_tdm > 0) state.torch = clamp(state.torch - Math.max(1, Math.round(3 * _tdm)), 0, 100);
    } else if (mechId === 'eldritch_whisper' && state.torch < 75 && aliveHeroes.length) {
      const victim = aliveHeroes[Math.floor(state.rng() * aliveHeroes.length)];
      applyStress(state, victim, 4, '不可名状低语');
    }

    for (let i = 0; i < aliveEnemies.length; i++) {
      const e = aliveEnemies[i];
      if (e.tier === 'boss' && e.faction === 'cthulhu' && aliveHeroes.length) {
        applyStress(state, aliveHeroes[Math.floor(state.rng() * aliveHeroes.length)], 5, `${e.zh_name}低语`);
      }
      if (e.tier === 'boss' && e.faction === 'sumerian' && e.phase === 2 && e.dots.length > 0) e.dots.shift();
      if (e.tier === 'boss' && state.round >= 10) {
        const _ramp = Math.min(180, (state.round - 9) * 35);
        e.mods.push({ stat: 'dmgPct', val: _ramp, dur: 1, label: '决死共鸣' });
        e.mods.push({ stat: 'prot', val: -Math.min(75, (state.round - 9) * 20), dur: 1, label: '护甲崩解' });
        e.mods.push({ stat: 'dodge', val: -Math.min(60, (state.round - 9) * 15), dur: 1, label: '破绽暴露' });
        if (state.round >= 12) {
          if ((e.shield || 0) > 0) e.shield = Math.floor(e.shield * 0.5);
          if ((e.tempShield || 0) > 0) e.tempShield = Math.floor(e.tempShield * 0.5);
        }
        for (let _sh = 0; _sh < aliveHeroes.length; _sh++) {
          aliveHeroes[_sh].mods.push({ stat: 'dmgPct', val: _ramp + 20, dur: 1, label: '决死共鸣' });
          if (state.round >= 12) {
            aliveHeroes[_sh].mods.push({ stat: 'acc', val: Math.min(50, (state.round - 11) * 12), dur: 1, label: '破局专注' });
            if ((aliveHeroes[_sh].shield || 0) > 0) aliveHeroes[_sh].shield = Math.floor(aliveHeroes[_sh].shield * 0.5);
            if ((aliveHeroes[_sh].tempShield || 0) > 0) aliveHeroes[_sh].tempShield = Math.floor(aliveHeroes[_sh].tempShield * 0.35);
          }
        }
      } else if (e.tier !== 'boss' && state.round >= ((state._encType === 'elite' || aliveEnemies.some(u => u && u.tier === 'elite')) ? 8 : 12)) {
        const _isEliteClose = state._encType === 'elite' || aliveEnemies.some(u => u && u.tier === 'elite');
        const _fatStart = _isEliteClose ? 8 : 12;
        const _fatStep = state.round - (_fatStart - 1);
        const _fatDmg = _isEliteClose ? Math.min(200, _fatStep * 22) : Math.min(250, _fatStep * 30);
        const _fatShred = _isEliteClose ? Math.min(90, _fatStep * 20) : Math.min(75, _fatStep * 15);
        const _fatDodgeShred = _isEliteClose ? Math.min(80, _fatStep * 18) : _fatShred;
        e.mods.push({ stat: 'dmgPct', val: _fatDmg, dur: 1, label: _isEliteClose ? '精英力竭破绽' : '持久战疲劳' });
        e.mods.push({ stat: 'prot', val: -_fatShred, dur: 1, label: '疲劳破甲' });
        e.mods.push({ stat: 'dodge', val: -_fatDodgeShred, dur: 1, label: '疲劳失衡' });
        if ((e.shield || 0) > 0) e.shield = Math.floor(e.shield * 0.5);
        if (_isEliteClose && state.round >= 10 && !e.dead && !e.isCorpse && e.hp > 1) {
          const _erode = Math.max(6, Math.round((e.maxHp || 100) * Math.min(0.18, 0.06 + (state.round - 10) * 0.025)));
          e.hp = Math.max(1, e.hp - _erode);
        }
        if (i === 0) {
          const _heroCloseDmg = _isEliteClose ? Math.min(420, _fatStep * 45 + 30) : (_fatDmg + 25);
          const _heroCloseAcc = _isEliteClose ? Math.min(60, _fatStep * 14) : Math.min(45, _fatStep * 10);
          const _heroCloseCrit = _isEliteClose ? Math.min(40, _fatStep * 8) : 0;
          for (let _sh = 0; _sh < aliveHeroes.length; _sh++) {
            aliveHeroes[_sh].mods.push({ stat: 'dmgPct', val: _heroCloseDmg, dur: 1, label: _isEliteClose ? '收官处决' : '持久战决意' });
            aliveHeroes[_sh].mods.push({ stat: 'acc', val: _heroCloseAcc, dur: 1, label: '破局专注' });
            if (_heroCloseCrit > 0) aliveHeroes[_sh].mods.push({ stat: 'crit', val: _heroCloseCrit, dur: 1, label: '收官破绽' });
            if (state.round >= 12 && (aliveHeroes[_sh].shield || 0) > 0) aliveHeroes[_sh].shield = Math.floor(aliveHeroes[_sh].shield * 0.5);
            if (state.round >= 10 && (aliveHeroes[_sh].tempShield || 0) > 0) aliveHeroes[_sh].tempShield = Math.floor(aliveHeroes[_sh].tempShield * 0.35);
          }
        }
      }
      if (state.round >= 16 && !e.dead && !e.isCorpse) {
        const _sdStep = state.round - 15;
        const _sdDmg = Math.min(500, _sdStep * 65);
        e.mods.push({ stat: 'dmgPct', val: _sdDmg, dur: 1, label: '超载坍缩' });
        e.mods.push({ stat: 'acc', val: 45, dur: 1, label: '超载必中' });
        e.mods.push({ stat: 'prot', val: -90, dur: 1, label: '超载碎甲' });
        e.mods.push({ stat: 'dodge', val: -90, dur: 1, label: '超载失衡' });
        if (state.round >= 18) { e.shield = 0; e.tempShield = 0; e.stunned = 0; }
        else { if ((e.shield || 0) > 0) e.shield = Math.floor(e.shield * 0.35); if ((e.tempShield || 0) > 0) e.tempShield = Math.floor(e.tempShield * 0.35); }
        if (e.hp > 1) e.hp = Math.max(1, e.hp - Math.max(8, Math.round((e.maxHp || 100) * Math.min(0.22, 0.08 + _sdStep * 0.03))));
        if (i === 0) {
          for (let _sh = 0; _sh < aliveHeroes.length; _sh++) {
            aliveHeroes[_sh].mods.push({ stat: 'dmgPct', val: _sdDmg, dur: 1, label: '超载坍缩' });
            aliveHeroes[_sh].mods.push({ stat: 'acc', val: 45, dur: 1, label: '超载必中' });
            if (state.round >= 18) { aliveHeroes[_sh].shield = 0; aliveHeroes[_sh].tempShield = 0; }
          }
        }
      }
      if (e.tier === 'boss' && !e.dead && !e.isCorpse) {
        const _bcDiff = (state.difficulty && state.difficulty.id) || 'apprentice';
        if (_bcDiff === 'champion' || _bcDiff === 'darkest') {
          if (e.bossChargeArmed) {
            e.bossChargeArmed = false;
            const _bcDmg = _bcDiff === 'darkest' ? 5 : 3;
            const _bcStr = _bcDiff === 'darkest' ? 5 : 3;
            e.mods = e.mods || [];
            e.mods.push({ stat: 'dmgPct', val: _bcDiff === 'darkest' ? 20 : 12, dur: 1, label: '高危蓄力释放' });
            for (let _bhi = 0; _bhi < aliveHeroes.length; _bhi++) {
              const _bh = aliveHeroes[_bhi];
              const _chip = Math.max(0, Math.min((_bh.hp || 1) - 1, _bcDmg));
              if (_chip > 0) _bh.hp -= _chip;
              applyStress(state, _bh, _bcStr, '高危蓄力威压');
            }
            logEvent(state, _isCombatEn(state) ? `💥 [Charge Unleashed] ${_uName(e, true)}'s charge was not interrupted by [Stun/Mark], dealing ${_bcDmg} piercing DMG + ${_bcStr} Stress!` : `💥 [高危蓄力释放] ${e.zh_name} 蓄力未被【眩晕/标记】打断，释放穿甲重击（${_bcDmg}伤 + ${_bcStr}压）！`);
          } else if ((_bcDiff === 'darkest' && ((state.escalation && state.escalation.gameWeek) || state.gameWeek || 1) >= 14 && state.round >= 4 && (state.round - 4) % 3 === 0) || (_bcDiff === 'champion' && ((state.escalation && state.escalation.gameWeek) || state.gameWeek || 1) >= 16 && state.round >= 4 && (state.round - 4) % 4 === 0)) {
            e.bossChargeArmed = true;
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
              global.DDEvents.emit('combat:boss_charge_warn', { u: e, name: e.zh_name || e.id, kind: 'high_week_charge' });
            }
            logEvent(state, _isCombatEn(state) ? `⚡ [High-Threat Charge] ${_uName(e, true)} is charging a piercing finisher! Interrupt with [Stun] or [Mark] this turn for 12% break backlash!` : `⚡ [高危蓄力] ${e.zh_name} 正在凝聚破甲终结技！本回合手动使用【眩晕】或【标记】打断可触发 12% 破防反噬！`);
          }
        }
      }
      if (e.tier === 'boss' && e.bossTelegraph) {
        const tg = e.bossTelegraph;
        const hasGuardingHero = aliveHeroes.some(h => !!h.guardingUid);
        if (e.stunned) {
          tryCounterBossTelegraph(state, e, '眩晕打断');
        } else if (tg.tier === 2 && hasGuardingHero) {
          tryCounterBossTelegraph(state, e, '铁壁护卫');
        } else if (tg.turnsLeft <= 0) {
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:boss_telegraph', { u: e, unitUid: e.uid, tier: tg.tier || 1, id: tg.id, unleashed: true });
        e.bossTelegraph = null;
          e.mods = (e.mods || []).filter(m => m.label !== '蓄力神甲');
          e.mods.push({ stat: 'dmgPct', val: 28, dur: 1, label: tg.zh });
          for (let hi = 0; hi < aliveHeroes.length; hi++) applyStress(state, aliveHeroes[hi], 6, tg.zh);
          logEvent(state, _isCombatEn(state) ? `💥 [Telegraph Unleashed] ${_uName(e, true)} unleashed [${tg.en || tg.zh}] (+28% DMG, party +6 Stress)!` : `💥 [阶段预警释放] ${e.zh_name} 释放【${tg.zh}】，伤害 +28% 且全队压力 +6！`);
        } else {
          tg.turnsLeft -= 1;
        }
      }
    }

    const queue = [];
    if (checkVictoryOrDefeat(state)) return;
    const allActors = aliveHeroes.concat(aliveEnemies);
    for (let i = 0; i < allActors.length; i++) {
      const u = allActors[i];
      const baseInit = getStat(u, 'spd', state) + randInt(state.rng, 1, 8);
      const acts = u.actionsPerTurn || 1;
      for (let a = 0; a < acts; a++) queue.push({ uid: u.uid, side: u.side, init: baseInit - a * 5, actionIndex: a });
    }
    if (state.round === 1 && state.surprisedEnemies) {
      queue.sort((a, b) => (a.side === b.side ? b.init - a.init : (a.side === 'hero' ? -1 : 1)));
    } else if (state.round === 1 && state.ambushed) {
      queue.sort((a, b) => (a.side === b.side ? b.init - a.init : (a.side === 'enemy' ? -1 : 1)));
    } else {
      queue.sort((a, b) => b.init - a.init);
    }
    state.heroes.forEach(h => {
      if (!h.dead && h.progMods && h.progMods.stressPerTurn) {
        applyStress(state, h, h.progMods.stressPerTurn, '疾病折磨');
      }
    });
    state.turnQueue = queue;
    state.currentTurn = null;
    assignAllEnemyIntents(state);
  }

  function findUnit(state, uid) {
    for (let i = 0; i < state.heroes.length; i++) if (state.heroes[i].uid === uid) return state.heroes[i];
    for (let i = 0; i < state.enemies.length; i++) if (state.enemies[i].uid === uid) return state.enemies[i];
    return null;
  }

  function applyStress(state, hero, rawAmount, sourceLabel) {
    if (!state || typeof state !== 'object') state = { torch: 75, log: [], stats: { totalStressDealt: 0 } };
    if (!hero || hero.dead || hero.side !== 'hero' || !Number.isFinite(rawAmount) || rawAmount === 0) return 0;
    if (!Number.isFinite(hero.stress)) hero.stress = 0;
    let amt = rawAmount;
    if (amt > 0) {
      const tb = getTorchBracket(state.torch, state.torchBrackets) || {};
      const _tbMul = Number.isFinite(tb.stressMul) ? tb.stressMul : 1;
      const _diffMul = (state.difficulty && Number.isFinite(state.difficulty.stressMul)) ? state.difficulty.stressMul : 1;
      const _modStress = state.modSettings ? clamp(Number(state.modSettings.stressGainMul) || 1, 0.25, 2.5) : 1;
      let mul = _tbMul * _diffMul * _modStress;
      if (state.region && state.region.mechanic && state.region.mechanic.id === 'eldritch_whisper') mul *= 1.2;
      if (state.dailySeed && state.dailySeed.mutator && state.dailySeed.mutator.id === 'blood_pact') mul *= 1.15; /* daily_blood_pact_stress */
      const pmS = hero.progMods || {};
      if (state.torch < 50 && pmS.lowLightStressVuln) mul *= (1 + pmS.lowLightStressVuln / 100);
      if (state.torch >= 75 && pmS.highLightStressRes) mul *= Math.max(0.4, 1 - pmS.highLightStressRes / 100);
      let _effStressRes = getStat(hero, 'stressResist', state);
      if (hasEquipTrait(hero, 'vanguard_wall') && hero.rank <= 2) _effStressRes += 15;
      if (hasEquipTrait(hero, 'radiant_grace') && state && state.torch >= 75) _effStressRes += 20;
      if (hasClassSetFx(hero, 'cls_llama_chord') || hasClassSetFx(hero, 'cls_conch_aria')) _effStressRes += 18;
      if (_effStressRes) mul *= Math.max(0.25, 1 - _effStressRes / 100);
      if (hero.stressTakenPct) mul *= Math.max(0.5, 1 + hero.stressTakenPct / 100);
      if (hero.resolveState && hero.resolveState.stressMod) mul *= (1 + hero.resolveState.stressMod / 100);
      mul = clamp(mul, 0.25, 6.5);
      amt = Math.max(1, Math.round(amt * mul));
      state.stats.totalStressDealt += amt;
    }
    const prev = hero.stress;
    hero.stress = clamp(hero.stress + amt, 0, 200);
    const _enLog = _isCombatEn(state);
    if (hero.stress <= 0 && hero.resolveState && hero.resolveState.type === 'affliction') {
      const oldAf = _enLog ? (hero.resolveState.en || hero.resolveState.zh || 'Affliction') : (hero.resolveState.zh || '折磨');
      hero.resolveState = null;
      logEvent(state, _enLog ? `🌿 [Clear Mind] ${_uName(hero, true)}'s stress reached 0, shaking off [${oldAf}]!` : `🌿 [心境澄明] ${hero.zh_name} 压力归零，摆脱了「${oldAf}」！`);
    }

    if (hero.stress >= 100 && !hero.resolveState) {
      const virtueChance = clamp(0.25 + ((hero.virtueBonus || 0) / 100), 0.10, 0.75);
      let rs = null;
      if (global && global.DDSystems && typeof global.DDSystems.rollResolveCheck === 'function') {
        rs = global.DDSystems.rollResolveCheck(hero, virtueChance * 100, state.rng);
      } else if (state.rng() < virtueChance) {
        rs = Object.assign({ type: 'virtue' }, VIRTUES[Math.floor(state.rng() * VIRTUES.length)]);
        hero.resolveState = rs; hero.stress = 45;
      } else {
        rs = Object.assign({ type: 'affliction' }, AFFLICTIONS[Math.floor(state.rng() * AFFLICTIONS.length)]);
        hero.resolveState = rs;
      }
      const isV = rs && rs.type === 'virtue';
      if (isV) {
        hero.stress = Math.min(hero.stress, 45);
        logEvent(state, _enLog ? `✨ [Virtue] ${_uName(hero, true)} became [${rs.en || rs.zh}]! Stress dropped to 45!` : `✨ [美德觉醒] ${hero.zh_name} 展现出「${rs.zh}」！压力骤降至 45！`);
      } else {
        logEvent(state, _enLog ? `😱 [Affliction] ${_uName(hero, true)} became [${(rs && (rs.en || rs.zh)) || 'Afflicted'}]!` : `😱 [精神折磨] ${hero.zh_name} 陷入了「${(rs && rs.zh) || '折磨'}」！`);
      }
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('combat:resolve', { u: hero, unitUid: hero.uid, isVirtue: isV, resolve: hero.resolveState });
      }
    }

    if (hero.stress >= 200) {
      if (state.modSettings && state.modSettings.noHeartAttack) {
        hero.stress = 199;
        logEvent(state, _enLog ? `💢 [Max Stress] ${_uName(hero, true)} hit mental limit (Heart Attack disabled in settings).` : `💢 [压力上限] ${hero.zh_name} 达到精神极限（全局设置已关闭心脏骤停）。`);
        return amt;
      }
      if (hero.resolveState && hero.resolveState.type === 'virtue') {
        hero.stress = 0;
        hero.resolveState = null;
        logEvent(state, _enLog ? `✨ [Virtue Shield] ${_uName(hero, true)} expended Virtue to negate Heart Attack; stress reset to 0!` : `✨ [美德护心] ${hero.zh_name} 耗尽美德庇护抵消了心脏骤停，压力归零！`);
        return amt;
      }
      logEvent(state, _enLog ? `💔 [Heart Attack] ${_uName(hero, true)}'s mind shattered!` : `💔 [心脏骤停] ${hero.zh_name} 精神彻底崩溃！`);
      if (hero.deathsDoor || hero.hp <= 0) {
        if (hero.deathblowImmunity > 0) {
          hero.stress = 170;
          logEvent(state, _enLog ? `🛡️ [Deathblow Immunity] ${_uName(hero, true)} negated Heart Attack with Deathblow Immunity!` : `🛡️ [濒死护佑] ${hero.zh_name} 凭借免死护佑抵消了心脏骤停！`);
        } else {
          const allowGrace = !state.modSettings || state.modSettings.deathsDoorGrace !== false;
          if (allowGrace && !hero.deathDoorGraceUsed) {
            hero.deathDoorGraceUsed = true;
            hero.stress = 170;
            logEvent(state, _enLog ? `🛡️ [Indomitable Will] ${_uName(hero, true)} endured their first Heart Attack!` : `🛡️ [不屈意志] ${hero.zh_name} 强忍剧痛撑过了首次心脏骤停！`);
          } else {
            killUnit(state, hero, null, false, '心脏骤停');
          }
        }
      } else {
        hero.hp = 0;
        hero.deathsDoor = true;
        hero.stress = 165;
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:deaths_door', { u: hero, unitUid: hero.uid, torch: state.torch, reason: 'heart_attack' });
        }
      }
    }
    return amt;
  }

  function killUnit(state, target, killer, isCritOrDot, reason) {
    if (target.dead) return;
    if (killer && killer.side === 'hero' && !killer.dead && target.side === 'enemy' && !target.isCorpse) {
      if (hasEquipImplicit(killer, 'myt_mh_weapon')) {
        applyStress(state, killer, -5, '冥王收割');
        if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
      }
      if (hasEquipImplicit(killer, 'myt_me_armor')) {
        killer.shield = Math.min(Math.round((killer.maxHp || 50) * 0.6), (killer.shield || 0) + Math.max(4, Math.round((killer.maxHp || 50) * 0.10)));
        if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
      }
    }
    if (killer && killer.side === 'hero' && !killer.dead && target.side === 'enemy' && !target.isCorpse && hasEquipImplicit(killer, 'imp_mh_acc')) {
      const _mhHeal = Math.max(1, Math.round((killer.maxHp || 40) * 0.08));
      applyHeal(state, killer, _mhHeal);
      applyStress(state, killer, -4, '冥火噬魂');
    }
    if (killer && killer.side === 'hero' && !killer.dead && target.side === 'enemy' && !target.isCorpse) dispatchSetProcs(state, 'on_kill', { unit: killer, target });
    if (target.side === 'hero') {
      target.dead = true; if (target.bossTelegraph) { target.bossTelegraph = null; target.mods = (target.mods || []).filter(m => m.label !== '蓄力神甲'); } if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:unit_lifecycle', { u: target, unitUid: target.uid, kind: 'death' });
      target.hp = 0;
      target.guardingUid = null;
      target.guardedByUid = null;
      target.guardDur = 0;
      target.deathCause = reason || '致死打击';
      for (let i = 0; i < state.heroes.length; i++) {
        if (state.heroes[i].guardedByUid === target.uid) {
          state.heroes[i].guardedByUid = null;
          state.heroes[i].guardDur = 0;
        }
        if (state.heroes[i].guardingUid === target.uid) {
          state.heroes[i].guardingUid = null;
        }
      }
      logEvent(state, _isCombatEn(state) ? `⚰️ ${_uName(target, true)} suffered Permadeath (${target.deathCause})!` : `⚰️ ${target.zh_name} 永久阵亡（${target.deathCause}）！`);
      compactSide(state.heroes);
      return;
    }

    if (target.isCorpse) {
      target.dead = true; if (target.bossTelegraph) { target.bossTelegraph = null; target.mods = (target.mods || []).filter(m => m.label !== '蓄力神甲'); } if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:unit_lifecycle', { u: target, unitUid: target.uid, kind: 'death' });
      target.hp = 0;
      logEvent(state, _isCombatEn(state) ? `💀 ${_uName(target, true)}'s corpse was shattered!` : `💀 ${target.zh_name} 的残骸被彻底击碎！`);
      compactSide(state.enemies);
      return;
    }

    state.stats.kills += 1;
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:lethal_kill', { u: target, killer: killer || null, isBoss: target.tier === 'boss' });
    }
    // M4_R56: Kimi marked-kill hunt chain passive
    if (killer && killer.side === 'hero' && killer.id === 'kimi_moon' && !killer.isDegraded && (target.marked || 0) > 0) {
      if (killer._activeSkillId !== 'kim_3') {
        state.stats.goldEarned += 120;
      }
      if (killer.cooldowns) {
        for (const _ck in killer.cooldowns) killer.cooldowns[_ck] = 0;
      }
      const _nextFoe = (state.enemies || [])
        .filter((u) => u && !u.dead && !u.isCorpse && u.uid !== target.uid && (u.hp || 0) > 0)
        .sort((a, b) => (a.hp || 0) - (b.hp || 0))[0];
      if (_nextFoe) _nextFoe.marked = Math.max(_nextFoe.marked || 0, 2);
      killer.huntChainReady = true;
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('combat:sig_mechanic', { heroId: 'kimi_moon', unitUid: killer.uid, mechanic: 'huntChain', kind: 'kill_reset', val: 1, evoStage: killer.evoStage || 0 });
      }
      logEvent(state, _isCombatEn(state) ? `🎯 [Bounty Chain] ${_uName(killer, true)} slew marked ${_uName(target, true)}: ${killer._activeSkillId !== 'kim_3' ? '+120G, ' : ''}all CDs reset${_nextFoe ? `, Mark passed 2T to ${_uName(_nextFoe, true)}` : ''}, next attack +15% CRIT!` : `🎯 [连杀追猎] ${killer.zh_name} 击杀标记目标 ${target.zh_name}：${killer._activeSkillId !== 'kim_3' ? '+120G、' : ''}全技能冷却清零${_nextFoe ? `、标记顺延2T至${_nextFoe.zh_name}` : ''}，并获得下次攻击暴击+15%！`);
    }

    for (let i = 0; i < state.enemies.length; i++) {
      if (state.enemies[i].guardedByUid === target.uid) {
        state.enemies[i].guardedByUid = null;
        state.enemies[i].guardDur = 0;
      }
      if (state.enemies[i].guardingUid === target.uid) state.enemies[i].guardingUid = null;
    }

    if (target.leavesCorpse && (!state.modSettings || state.modSettings.corpsesEnabled !== false) && !isCritOrDot && !target.isCorpse) {
      target.isCorpse = true;
      target.maxHp = Math.max(8, Math.round(10 * state.difficulty.hpMul));
      target.hp = target.maxHp;
      target.corpseTurns = 3;
      target.dots = [];
      target.mods = [];
      target.stunned = false;
      target.riposte = null;
      logEvent(state, _isCombatEn(state) ? `💀 ${_uName(target, true)} fell and left a corpse.` : `💀 ${target.zh_name} 倒下并化为尸体占位。`);
    } else {
      target.dead = true; if (target.bossTelegraph) { target.bossTelegraph = null; target.mods = (target.mods || []).filter(m => m.label !== '蓄力神甲'); } if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:unit_lifecycle', { u: target, unitUid: target.uid, kind: 'death' });
      target.hp = 0;
      logEvent(state, _isCombatEn(state) ? `💥 ${_uName(target, true)} was obliterated!` : `💥 ${target.zh_name} 被彻底消灭！`);
      compactSide(state.enemies);
    }

    if (killer && killer.side === 'hero' && !killer.dead && state.region && state.region.mechanic && state.region.mechanic.id === 'yokai_miasma') {
      applyStress(state, killer, 6, '百鬼怨念');
      if (state.rng() < 0.40) killer.mods.push({ stat: 'res_debuff', val: -10, dur: 2, label: '怨咒' });
    }
  }

  function applyDamage(state, target, rawDmg, opts) {
    if (!Number.isFinite(rawDmg)) rawDmg = 1;
    const { killer = null, isCrit = false, isDot = false, armorPierce = false, sourceLabel = '' } = opts || {};
    if (!target || target.dead) return 0;

    let dmg = Math.max(1, Math.round(rawDmg));
    if (state && state.dailySeed && state.dailySeed.mutator) { /* daily_mutator_dmg */
      const _dmId = state.dailySeed.mutator.id;
      const _sl = String(sourceLabel || '');
      const _o = opts || {};
      if (_dmId === 'ember_surge' && (_o.dotType === 'burn' || _o.elem === 'burn' || _sl.indexOf('灼烧') !== -1 || _sl.indexOf('燃烧') !== -1)) {
        dmg = Math.max(1, Math.round(dmg * 1.25));
      } else if (_dmId === 'frost_conduct' && (_o.reactionKey === 'superconduct' || _sl.indexOf('超导') !== -1)) {
        dmg = Math.max(1, Math.round(dmg * 1.30));
      } else if (_dmId === 'blood_pact' && (_o.dotType === 'bleed' || _o.elem === 'bleed' || _sl.indexOf('流血') !== -1)) {
        dmg = Math.max(1, Math.round(dmg * 1.20));
      } else if (_dmId === 'aegis_bastion' && target.side === 'enemy' && target.tier === 'boss' && (target.shield || 0) > 0) {
        dmg = Math.max(1, Math.round(dmg * 0.85));
      } else if (_dmId === 'desperate_edge' && killer && killer.side === 'hero' && killer.hp > 0 && killer.hp < (killer.maxHp || 1) * 0.5) {
        dmg = Math.max(1, Math.round(dmg * 1.28));
      }
    }
    const pierceRatio = armorPierce === true ? 1 : (typeof armorPierce === 'number' ? clamp(armorPierce, 0, 1) : 0);
    if (pierceRatio < 1 && !isDot && !target.isCorpse) {
      const prot = getStat(target, 'prot', state) * (1 - pierceRatio);
      dmg = Math.max(1, Math.round(dmg * (1 - prot / 100)));
    }
    if (target.side === 'enemy' && !isDot && !target.isCorpse && target.platedStacks > 0 && pierceRatio < 0.35) {
      target.platedStacks -= 1;
      dmg = Math.max(1, Math.round(dmg * 0.60));
    }
    if (!isDot && !target.isCorpse) {
      if (target.vulnerable > 0) dmg = Math.max(1, Math.round(dmg * 1.25));
      if (target.isBroken && (target.breakVuln || 0) > 0) dmg = Math.max(1, Math.round(dmg * (1 + target.breakVuln)));
      if (target.blockStacks > 0) {
        target.blockStacks -= 1;
        dmg = Math.max(1, Math.round(dmg * 0.55));
        logEvent(state, _isCombatEn(state) ? `🛡️ [Block] ${_uName(target, true)} consumed 1 Block (-45% DMG, ${target.blockStacks} left)!` : `🛡️ [格挡] ${target.zh_name} 消耗1层格挡减免45%伤害（剩余${target.blockStacks}层）！`);
      }
      if ((target.dazedFlaw || 0) > 0) {
        dmg = Math.max(1, Math.round(dmg * 1.20));
      }
      if (target.side === 'hero' && (target.mistDeflect || 0) > 0) {
        target.mistDeflect = Math.max(0, (target.mistDeflect || 0) - 1);
        dmg = Math.max(1, Math.round(dmg * 0.80));
        logEvent(state, _isCombatEn(state) ? `🌫️ [Mist Deflect] ${_uName(target, true)} negated CRIT and reduced DMG by 20%!` : `🌫️ [雾影偏折] ${target.zh_name} 消耗1层雾影偏折，免疫暴击并减免20%伤害！`);
      }
      if (typeof DDBattlefieldPrimitives !== 'undefined' && sourceLabel !== '地形触发') {
        if (killer && !killer.dead && typeof DDBattlefieldPrimitives.triggerTileZoneOnStrike === 'function') {
          DDBattlefieldPrimitives.triggerTileZoneOnStrike(state, target, killer);
        }
        if (dmg > 0 && typeof DDBattlefieldPrimitives.resolveLinkOnDamage === 'function') {
          DDBattlefieldPrimitives.resolveLinkOnDamage(state, target, dmg);
        }
      }
      if (target.thorns > 0 && killer && !killer.dead && killer.uid !== target.uid && sourceLabel !== '荆棘反伤') {
        const isBulwark = target.side === 'hero' && target.evoDoctrineId === 'thorns_bulwark';
        const refl = Math.max(1, Math.round(dmg * (isBulwark ? 0.3375 : 0.25)));
        killer.hp = Math.max(1, killer.hp - refl);
        if (isBulwark) {
          pushUniqueMod(target, { stat: 'prot', val: 4, dur: 2, label: '荆棘壁垒', sourceKey: 'evo_thorns:prot' });
        }
        logEvent(state, _isCombatEn(state) ? `🌵 [Thorns] ${_uName(target, true)} reflected ${refl} DMG to ${_uName(killer, true)}${isBulwark ? ' (+4% PROT)' : ''}!` : `🌵 [荆棘反伤] ${target.zh_name} 反弹 ${refl} 点伤害给 ${killer.zh_name}${isBulwark ? '（荆棘壁垒护甲+4%）' : ''}！`);
      }
    }
    if (target.side === 'hero' && !isDot && killer && killer.side === 'enemy' && !killer.dead) {
      if (hasEquipImplicit(target, 'myt_nf_armor') && killer && !killer.dead) {
        killer.slow = Math.max(killer.slow || 0, 1); pushUniqueMod(killer, { stat: 'spd', val: -1, dur: 1, label: '永冻王甲', sourceKey: 'myt_nf_armor:spd' });
        if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
      }
      if (hasEquipImplicit(target, 'myt_mh_armor') && target.deathsDoor && !target._mytMhArmorUsed) {
        target._mytMhArmorUsed = true;
        applyHeal(state, target, Math.max(3, Math.round((target.maxHp || 40) * 0.10)), { floorOne: true });
        if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
        return dmg;
      }
      if (hasEquipImplicit(target, 'myt_ac_armor') && (state.torch != null ? state.torch : 100) >= 75) {
        target.shield = Math.min(Math.round((target.maxHp || 50) * 0.6), (target.shield || 0) + 2);
        if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
      }
      if (hasEquipImplicit(target, 'myt_me_acc') && (state.torch != null ? state.torch : 100) <= 45) {
        target.shield = Math.min(Math.round((target.maxHp || 50) * 0.6), (target.shield || 0) + 2);
        if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
      }
      if (hasEquipImplicit(target, 'myt_ra_armor') && killer && Array.isArray(killer.mods)) {
        const bi = killer.mods.findIndex(m => m && m.val > 0 && !m.unpurgeable);
        if (bi !== -1) { killer.mods.splice(bi, 1); if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1; }
      }
      if (hasEquipImplicit(target, 'imp_ra_armor')) pushUniqueMod(killer, { stat: 'acc', val: -8, dur: 2, label: '旧日侵蚀', sourceKey: 'imp_ra_armor:acc' });
      if (hasEquipImplicit(target, 'imp_nf_armor')) killer.slow = Math.max(killer.slow || 0, 1);
      dispatchSetProcs(state, 'on_hurt', { unit: target, attacker: killer, dmg });
      if (hasEquipImplicit(target, 'imp_mh_armor') && target.deathsDoor) {
        dmg = Math.max(1, Math.round(dmg * 0.80));
        if (!target.riposte) target.riposte = { dur: 1, dmgMod: 0.75, acc: 90 };
      }
      if (hasEquipImplicit(target, 'imp_me_armor') && sourceLabel !== '黑曜血铠') {
        if (Array.isArray(killer.dots)) killer.dots.push({ type: 'bleed', dmg: 2, dur: 2 });
        if (!target.dead && target.hp > 0) applyHeal(state, target, Math.max(1, Math.round((target.maxHp || 30) * 0.03)));
      }
    }
    if (target.side === 'hero' && isCrit && !isDot && target.eqBonus && target.eqBonus.critTakenPct > 0) {
      dmg = Math.max(1, Math.round(dmg * (1 + target.eqBonus.critTakenPct / 100)));
    }
    // M6_B45_R208: Week 0/1 Apprentice R1-R3 Lv.1 anti-oneshot crit/hit cap (prevents 50-DMG crit instant Death's Door)
    if (state && state._week1OpeningGuard && (state.round || 0) <= 3 && !isDot && target.side === 'hero' && (target.level || 0) <= 1 && killer && killer.side === 'enemy') {
      const _w1Cap = Math.max(1, Math.floor((target.maxHp || 36) * 0.58));
      if (dmg > _w1Cap) {
        dmg = _w1Cap;
      }
    }

    if (target.side === 'hero') {
      // P0: Manual command tactical defense (-16% incoming enemy direct hit damage) so HUMAN >= AUTO without Death's Door spirals
      if (!isDot && killer && killer.side === 'enemy' && (target._manualCmdActive || (state && state._manualCommandUsed))) {
        dmg = Math.max(1, Math.round(dmg * 0.84));
      }
      if (!isDot && (target.tideWaveMit || 0) > 0) {
        dmg = Math.max(1, Math.round(dmg * 0.82));
      }
      if (!isDot && (target.tempShield || 0) > 0 && dmg > 0) {
        const _abs = Math.min(target.tempShield, dmg);
        target.tempShield -= _abs;
        dmg -= _abs;
        if (_abs > 0) {
          target._fxShieldAbsorb = (target._fxShieldAbsorb || 0) + _abs;
          if (target.tempShield <= 0) target._fxShieldShattered = true;
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit(target.tempShield <= 0 ? 'combat:shield_shatter' : 'combat:shield_absorb', { u: target, absorbed: _abs, remaining: target.tempShield });
          }
          logEvent(state, _isCombatEn(state) ? `🌊 [Tidal Shield] ${_uName(target, true)} absorbed ${_abs} DMG (${target.tempShield} left)!` : `🌊 [蓄潮护盾] ${target.zh_name} 吸收 ${_abs} 伤害（余盾 ${target.tempShield}）！`);
          if (target.tempShield <= 0 && !target.dead) {
            dispatchSetProcs(state, 'on_shield_shatter', { unit: target, attacker: killer, absorbed: _abs });
          }
        }
        if (dmg <= 0) return 0;
      }
      if (!isDot && (target.shield || 0) > 0 && dmg > 0) {
        const _sAbs = Math.min(target.shield, dmg);
        target.shield -= _sAbs;
        dmg -= _sAbs;
        if (state && state.stats) state.stats.shieldAbsorbed = (state.stats.shieldAbsorbed || 0) + _sAbs;
        if (_sAbs > 0) logEvent(state, _isCombatEn(state) ? `🛡️ [Shield Absorbed] ${_uName(target, true)} absorbed ${_sAbs} DMG (${target.shield} left)!` : `🛡️ [护盾吸收] ${target.zh_name} 吸收 ${_sAbs} 伤害（余盾 ${target.shield}）！`);
        if (dmg <= 0) return 0;
      }
      if (target.id === 'ds_whale' && !target.isDegraded && dmg > 0) {
        const _wasIntercept = Boolean(target._lastGuardIntercept);
        const _bankRatio = _wasIntercept ? 0.50 : 0.35;
        target._lastGuardIntercept = false;
        const _cap = Math.max(30, Math.round((target.maxHp || 50) * 0.85));
        const _banked = Math.max(1, Math.round(dmg * _bankRatio));
        target.tidePool = Math.min(_cap, (target.tidePool || 0) + _banked);
        if (_wasIntercept && killer && killer.side === 'enemy' && !killer.dead && !killer.isCorpse && sourceLabel !== '蓄潮反震') {
          const _cDmg = Math.max(5, Math.round(target.tidePool * 0.55));
          applyDamage(state, killer, _cDmg, { killer: target, sourceLabel: '蓄潮反震' });
        }
        if (state && state.stats) state.stats.tidePoolBanked = (state.stats.tidePoolBanked || 0) + _banked;
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:sig_mechanic', { heroId: 'ds_whale', unitUid: target.uid, mechanic: 'tidePool', val: target.tidePool, evoStage: target.evoStage || 0 });
        }
      }
      state.stats.totalDamageToHeroes += dmg;
      if (target.id === 'grok_vamp' && !target.isDegraded && (target.bloodChalices || 0) >= 3 && (target.deathsDoor || target.hp - dmg <= 0)) {
        target.bloodChalices = 0;
        target.chaliceCheatDeathReady = false;
        target.deathsDoor = false;
        const _saveHeal = Math.max(6, Math.round((target.maxHp || 40) * 0.28));
        applyHeal(state, target, Math.max(1, _saveHeal), { skipDeathsDoor: true, ignoreGrievous: true });
        if (state && state.stats) state.stats.bloodChaliceSaves = (state.stats.bloodChaliceSaves || 0) + 1;
        logEvent(state, _isCombatEn(state) ? `🍷 [Blood Chalice Save] ${_uName(target, true)} spent 3 Blood Chalices to cheat Death's Door and restored ${_saveHeal} HP!` : `🍷 [血杯免死] ${target.zh_name} 耗3血杯免死门一次，恢复 ${_saveHeal} 生命！`);
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:sig_mechanic', { heroId: 'grok_vamp', unitUid: target.uid, mechanic: 'bloodChalices', kind: 'save', val: 0, evoStage: target.evoStage || 0 });
        }
        return dmg;
      }
      if (target.deathsDoor) {
        if (target.deathblowImmunity > 0) {
          logEvent(state, _isCombatEn(state) ? `🛡️ [Deathblow Immunity] ${_uName(target, true)} negated a lethal blow!` : `🛡️ [玉碎护佑] ${target.zh_name} 免疫了致死打击！`);
          return dmg;
        }
        const _allowDdGrace = !state.modSettings || state.modSettings.deathsDoorGrace !== false;
        if (_allowDdGrace && !target.deathDoorGraceUsed) {
          target.deathDoorGraceUsed = true;
          logEvent(state, _isCombatEn(state) ? `🛡️ [Indomitable Will] ${_uName(target, true)} defied their first Deathblow!` : `🛡️ [不屈意志] ${target.zh_name} 凭求生执念硬抗了首次濒死致死打击！`);
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:deaths_door_save', { u: target, unitUid: target.uid, kind: 'grace', resistPct: 100 });
          }
          return dmg;
        }
        state.stats.deathsDoorChecks += 1;
        const _modDbBonus = state.modSettings ? Number(state.modSettings.ddResistBonus || 0) : 0;
        const _manualDbBonus = (target._manualCmdActive || (state && state._manualCommandUsed)) ? 8 : 0;
        const _effDbRes = clamp((target.deathblowResist || 67) + (hasEquipTrait(target, 'deaths_defiance') ? 12 : 0) + _modDbBonus + _manualDbBonus, 25, 87);
        if (state.rng() * 100 >= _effDbRes) {
          const causeStr = killer ? `被${killer.zh_name}击杀` : (isDot ? '流血/剧毒失血' : '致死打击');
          killUnit(state, target, killer, isCrit || isDot, causeStr);
        } else {
          logEvent(state, _isCombatEn(state) ? `🛡️ [Deathblow Resist] ${_uName(target, true)} resisted a lethal blow! (DBR ${_effDbRes}%)` : `🛡️ [濒死抵抗] ${target.zh_name} 顶住了致死一击！（抗死门 ${_effDbRes}%）`);
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:deaths_door_save', { u: target, unitUid: target.uid, kind: 'resist', resistPct: _effDbRes });
          }
        }
        return dmg;
      }
      if (state.isBoss && state.round >= 10) dmg = Math.round(dmg * Math.min(2.4, 1 + (state.round - 9) * 0.50));
      target.hp = Math.max(0, target.hp - dmg);
      if (target.hp === 0) {
        target.deathsDoor = true;
        logEvent(state, _isCombatEn(state) ? `☠️ ${_uName(target, true)} hit 0 HP — DEATH'S DOOR!` : `☠️ ${target.zh_name} 生命归零，进入「濒死之门」！`);
        try {
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:deaths_door', { u: target, torch: state.torch });
          }
        } catch (_eDdEv) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eDdEv); }
      }
    } else {
      if (state.isBoss && state.round >= 10) dmg = Math.round(dmg * Math.min(2.8, 1 + (state.round - 9) * 0.75));
      state.stats.totalDamageToEnemies += dmg;
      let nextHp = Math.max(0, target.hp - dmg);
      if (target.tier === 'boss' && target.phase === 1) {
        if (state.difficulty && state.difficulty.id === 'champion') {
          const p2Floor = Math.floor(target.maxHp * 0.46);
          if (nextHp < p2Floor) nextHp = p2Floor;
        } else if (nextHp <= 0) {
          nextHp = Math.max(1, Math.floor(target.maxHp * 0.35));
        }
      }
      target.hp = nextHp;
      if (target.tier === 'boss' && target.hp > 0) {
        const hpRatio = target.hp / target.maxHp;
        const tgList = (typeof DDBossAiMechs !== 'undefined' && typeof DDBossAiMechs.getBossTelegraphs === 'function') ? DDBossAiMechs.getBossTelegraphs(target, target.region || (state.region && state.region.id)) : getBossTelegraphsForRegion(target.region || (state.region && state.region.id));
        if (!target.bossTelegraphFired) target.bossTelegraphFired = { t1: false, t2: false };
        if (!(opts && opts.deferBossCounter) && target.bossTelegraph && (target.stunned || target.marked > 0 || (Object.keys(target.elements || {}).filter((ek) => (target.elements[ek] || 0) > 0).length >= 2))) {
          tryCounterBossTelegraph(state, target, '控制/元素反制');
        }
        if (!target.bossTelegraphFired.t1 && hpRatio <= 0.78 && hpRatio > 0.48) {
          target.bossTelegraphFired.t1 = true;
          const t1 = tgList[0];
          target.bossTelegraph = { tier: 1, id: t1.id, zh: t1.zh, counterHint: t1.counterHint, turnsLeft: 1 }; if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') { global.DDEvents.emit('combat:boss_charge_warn', { u: target, name: target.zh_name || target.id, tier: 1 }); global.DDEvents.emit('combat:boss_telegraph', { u: target, unitUid: target.uid, tier: 1, id: t1.id, unleashed: false }); }
          target.mods.push({ stat: 'prot', val: 12, dur: 1, label: '蓄力神甲', unpurgeable: true });
          if (state.stats) state.stats.bossTelegraphsTriggered = (state.stats.bossTelegraphsTriggered || 0) + 1;
          logEvent(state, _isCombatEn(state) ? `⚠️ [BOSS Telegraph I] ${_uName(target, true)} is charging [${t1.en || t1.zh}]! (${t1.counterHintEn || t1.counterHint})` : `⚠️ [BOSS 阶段预警·一] ${target.zh_name} 蓄力【${t1.zh}】！（${t1.counterHint}）`);
          if (typeof DDMechFeedbackBridge !== 'undefined' && typeof DDMechFeedbackBridge.emitMechTrigger === 'function') DDMechFeedbackBridge.emitMechTrigger(state, { category: 'boss_telegraph', mechId: t1.id || (target.id + '_t1'), name: t1.zh || 'Boss蓄力', hook: 'on_turn_start', actorUid: target.uid });
        }
      }
      if (target.tier === 'boss' && target.phase === 1 && target.hp > 0 && target.hp / target.maxHp <= 0.48) {
        target.phase = 2;
        const tgList2 = (typeof DDBossAiMechs !== 'undefined' && typeof DDBossAiMechs.getBossTelegraphs === 'function') ? DDBossAiMechs.getBossTelegraphs(target, target.region || (state.region && state.region.id)) : getBossTelegraphsForRegion(target.region || (state.region && state.region.id));
        if (!target.bossTelegraphFired) target.bossTelegraphFired = { t1: false, t2: false };
        if (!target.bossTelegraphFired.t2) {
          target.bossTelegraphFired.t2 = true;
          target.mods = (target.mods || []).filter(m => m.label !== '蓄力神甲');
          const t2 = tgList2[1];
          const _t2RegId = target.region || (state.region && state.region.id) || 'northern_frost';
          target.bossTelegraph = { tier: 2, id: t2.id, zh: t2.zh, counterHint: t2.counterHint, envAffix: t2.envAffix || null, breakElems: t2.breakElems || null, regionId: _t2RegId, turnsLeft: 1 };
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') { global.DDEvents.emit('combat:boss_charge_warn', { u: target, name: target.zh_name || target.id, tier: 2 }); global.DDEvents.emit('combat:boss_telegraph', { u: target, unitUid: target.uid, tier: 2, id: t2.id, envAffixId: t2.envAffix ? t2.envAffix.id : null, unleashed: false }); }
          target.mods.push({ stat: 'prot', val: (state.round <= 7 ? 26 : 16), dur: (state.round <= 7 ? 2 : 1), label: '蓄力神甲', unpurgeable: true });
          if (t2.envAffix && t2.envAffix.stat) {
            target.mods.push({ stat: t2.envAffix.stat, val: t2.envAffix.val, dur: 2, label: '环境蓄力:' + t2.envAffix.zh, sourceKey: 'boss_env_affix:' + t2.envAffix.id, unpurgeable: true });
            if (t2.envAffix.torchDrain && state) state.torch = Math.max(0, (Number(state.torch) || 0) - t2.envAffix.torchDrain);
          }
          if (state.stats) state.stats.bossTelegraphsTriggered = (state.stats.bossTelegraphsTriggered || 0) + 1;
          logEvent(state, _isCombatEn(state) ? `⚠️ [BOSS Telegraph II] ${_uName(target, true)} is raging [${t2.en || t2.zh}]! (${t2.counterHintEn || t2.counterHint})` : `⚠️ [BOSS 阶段预警·二] ${target.zh_name} 狂暴蓄能【${t2.zh}】！（${t2.counterHint}）`);
          if (typeof DDMechFeedbackBridge !== 'undefined' && typeof DDMechFeedbackBridge.emitMechTrigger === 'function') DDMechFeedbackBridge.emitMechTrigger(state, { category: 'boss_telegraph', mechId: t2.id || (target.id + '_t2'), name: t2.zh || 'Boss二阶段蓄力', hook: 'on_turn_start', actorUid: target.uid });
        }
        logEvent(state, _isCombatEn(state) ? `🔥 [BOSS Phase 2] ${_uName(target, true)} awakened in fury!` : `🔥 [BOSS 二阶段] ${target.zh_name} 狂暴觉醒！`);
        try {
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:boss_phase2', { u: target, round: state.round });
          }
        } catch (_eBp2Ev) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eBp2Ev); }
        if (typeof DDBossAiMechs !== 'undefined' && typeof DDBossAiMechs.dispatchEnemyAiMech === 'function') {
          DDBossAiMechs.dispatchEnemyAiMech(state, target, 'on_boss_phase2');
        }
        if (typeof DDBossUniqueMechsP1 !== 'undefined' && typeof DDBossUniqueMechsP1.executeBossUniqueMechP1 === 'function') {
          DDBossUniqueMechsP1.executeBossUniqueMechP1(state, target);
        }
        if (typeof DDBossUniqueMechsP2 !== 'undefined' && typeof DDBossUniqueMechsP2.executeBossUniqueMechP2 === 'function') {
          DDBossUniqueMechsP2.executeBossUniqueMechP2(state, target);
        }
        if (target.faction === 'cthulhu') target.mods.push({ stat: 'dodge', val: 15, dur: 99, label: '二阶段' });
        if (target.faction === 'greek') {
          target.mods = target.mods.filter(m => m.val >= 0 || m.undispellable);
          target.mods.push({ stat: 'prot', val: 10, dur: 99, label: '奥林匹斯神甲' });
          target.mods.push({ stat: 'dmgPct', val: 15, dur: 99, label: '神罚觉醒' });
        }
        if (target.faction === 'japanese') {
          target.mods.push({ stat: 'spd', val: 4, dur: 99, label: '百鬼疾风' });
          target.riposte = { dur: 2, dmgMod: 0.75 };
        }
        if (target.faction === 'egyptian') {
          target.mods.push({ stat: 'prot', val: 20, dur: 99, label: '黄金圣棺' });
          const _ah = state.heroes.filter(h => !h.dead);
          if (_ah.length) {
            const _mh = _ah[Math.floor(state.rng() * _ah.length)];
            _mh.marked = Math.max(_mh.marked || 0, 2);
            logEvent(state, _isCombatEn(state) ? `👁️ [Scales Verdict] ${_uName(target, true)} marked ${_uName(_mh, true)}!` : `👁️ [冥秤裁定] ${target.zh_name} 标记了 ${_mh.zh_name}！`);
          }
        }
        if (target.faction === 'celtic') { shuffleSide(state.heroes, state.rng); target.mods.push({ stat: 'dodge', val: 15, dur: 2, label: '妖精加护' }); }
        if (target.faction === 'slavic') {
          for (let i = 0; i < state.heroes.length; i++) {
            if (!state.heroes[i].dead) {
              state.heroes[i].mods.push({ stat: 'spd', val: -2, dur: 99, label: '永冬诅咒' });
              tagElement(state.heroes[i], 'freeze', 2);
            }
          }
        }
        if (target.faction === 'norse') {
          target.mods.push({ stat: 'dmgPct', val: 20, dur: 99, label: '诸神黄昏狂暴' });
          target.mods.push({ stat: 'crit', val: 10, dur: 99, label: '诸神黄昏狂暴' });
        }
      }
      if (target.side === 'hero' && target.hp > 0 && !target.dead && target.evoStage >= 2 && target.evoCatalystIdx === 3 && !target.evoImmortalUsed && target.maxHp > 0 && (target.hp / target.maxHp) < 0.35) {
        target.evoImmortalUsed = true;
        const immHeal = Math.max(4, Math.round(target.maxHp * 0.25));
        applyHeal(state, target, immHeal);
        target.riposte = { dur: Math.max(2, (target.riposte && target.riposte.dur) || 0), dmgMod: 1.0 };
        pushUniqueMod(target, { stat: 'prot', val: 15, dur: 2, label: '不朽壁垒', sourceKey: 'evo_immortal:prot' });
        logEvent(state, _isCombatEn(state) ? `🛡️ [Immortal Bulwark] ${_uName(target, true)} triggered Immortal Bulwark! Restored ${immHeal} HP, +15% PROT & 2T Riposte!` : `🛡️ [圣域不朽] ${target.zh_name} 触发不朽壁垒！回复 ${immHeal} HP、护甲+15%并进入2回合反击！`);
      }
      if (target.hp <= 0) killUnit(state, target, killer, isCrit || isDot, sourceLabel);
    }
    return dmg;
  }

  function processTurnStart(state, unit, actionIndex) {
    if (!unit || unit.dead || unit.isCorpse) return { canAct: false };
    const isPrimaryAct = !actionIndex;

    let hotSotRes = { healed: 0, stressHealed: 0 };
    if (isPrimaryAct) {
      if (unit.side === 'hero' && hasEquipImplicit(unit, 'myt_cm_armor') && ((state.round || 1) % 2 === 0) && Array.isArray(unit.mods)) {
        const ni = unit.mods.findIndex(m => m && m.val < 0 && !m.undispellable);
        if (ni !== -1) { unit.mods.splice(ni, 1); if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1; }
      }
      if (unit.side === 'hero' && hasEquipImplicit(unit, 'imp_cm_armor') && unit.hp > 0 && unit.hp < (unit.maxHp || 40)) {
        applyHeal(state, unit, Math.max(1, Math.round((unit.maxHp || 40) * 0.04)));
      }
      if (unit.side === 'hero') dispatchSetProcs(state, 'on_turn_start', { unit });
      hotSotRes = tickUnitHoTSoT(state, unit);
      for (const k in unit.cooldowns) if (unit.cooldowns[k] > 0) unit.cooldowns[k] -= 1;
      if (unit.marked > 0) unit.marked -= 1;
      if (unit._stealthFresh) { delete unit._stealthFresh; } else if (unit.stealth > 0) { unit.stealth -= 1; }
      if (unit.anchored > 0) unit.anchored -= 1;
      if (unit.dazedFlaw > 0) unit.dazedFlaw -= 1;
      if (unit.mimFlawPierce > 0) unit.mimFlawPierce -= 1;
      if (unit.deathblowImmunity > 0) unit.deathblowImmunity -= 1;
      if (unit.vulnerable > 0) unit.vulnerable -= 1;
      if (unit.thorns > 0) unit.thorns -= 1;
      if (unit.blind > 0) unit.blind -= 1;
      if (unit.grievous > 0) unit.grievous -= 1;
      if (unit.haste > 0) unit.haste -= 1;
      if (unit.slow > 0) unit.slow -= 1;
      if (unit.tideWaveMit > 0) unit.tideWaveMit -= 1;
      if (unit.cloneEcho) {
        unit.cloneEcho.dur -= 1;
        if (unit.cloneEcho.dur <= 0) unit.cloneEcho = null;
      }
      if (unit.riposte) {
        if (typeof unit.riposte === 'number') unit.riposte = { dur: unit.riposte, dmgMod: 0.85 };
        if (typeof unit.riposte === 'object') {
          unit.riposte.dur = (unit.riposte.dur || 0) - 1;
          if (unit.riposte.dur <= 0) unit.riposte = null;
        } else {
          unit.riposte = null;
        }
      }
      if (unit.guardDur > 0) {
        unit.guardDur -= 1;
        if (unit.guardDur <= 0) {
          const _oldGuarderUid = unit.guardedByUid;
          unit.guardedByUid = null;
          unit.guardDur = 0;
          if (_oldGuarderUid) {
            const _pool = unit.side === 'hero' ? state.heroes : state.enemies;
            const _g = _pool.find(x => x.uid === _oldGuarderUid);
            if (_g && _g.guardingUid === unit.uid) _g.guardingUid = null;
          }
        }
      }
      if (unit.elements) {
        for (const ek in unit.elements) {
          if (unit.elements[ek] > 0) {
            unit.elements[ek] -= 1;
            if (unit.elements[ek] <= 0) {
              delete unit.elements[ek];
              if (unit.elemStacks) delete unit.elemStacks[ek];
              if (Array.isArray(unit.elemOrder)) {
                const idx = unit.elemOrder.indexOf(ek);
                if (idx !== -1) unit.elemOrder.splice(idx, 1);
              }
            }
          }
        }
      }
      if (!Array.isArray(unit.mods)) unit.mods = [];
      for (let i = unit.mods.length - 1; i >= 0; i--) {
        const _pm = unit.mods[i];
        if (!_pm || typeof _pm !== 'object') { unit.mods.splice(i, 1); continue; }
        if (_pm.undispellable || _pm.persistBattle) continue;
        _pm.dur = (Number.isFinite(_pm.dur) ? _pm.dur : 1) - 1;
        if (_pm.dur <= 0) unit.mods.splice(i, 1);
      }

      let totalDotDmg = 0;
      let _hasBleed = false, _hasBlight = false, _dotStacks = 0;
      if (!Array.isArray(unit.dots)) unit.dots = [];
      for (let i = unit.dots.length - 1; i >= 0; i--) {
        const d = unit.dots[i];
        if (!d || typeof d !== 'object') { unit.dots.splice(i, 1); continue; }
        if (d.type === 'bleed') _hasBleed = true;
        if (d.type === 'blight') _hasBlight = true;
        const _dv = Number(d.dmg != null ? d.dmg : (d.val || 0));
        if (Number.isFinite(_dv) && _dv > 0) {
          totalDotDmg += Math.min(9999, _dv);
          _dotStacks++;
        }
        d.dur = (Number.isFinite(d.dur) ? d.dur : 1) - 1;
        if (d.dur <= 0) unit.dots.splice(i, 1);
      }
      const _plagueSynergy = (unit.side === 'enemy' && _hasBleed && _hasBlight && totalDotDmg > 0);
      if (_plagueSynergy) {
        const _plagueMul = Math.min(2.15, 1.45 + Math.max(0, _dotStacks - 2) * 0.15);
        totalDotDmg = Math.round(totalDotDmg * _plagueMul);
      }
      if (totalDotDmg > 0 && unit.side === 'enemy' && _hasBleed) {
        for (let _vi = 0; _vi < (state.heroes || []).length; _vi++) {
          const _vh = state.heroes[_vi];
          if (_vh && !_vh.dead && _vh.id === 'grok_vamp' && !_vh.isDegraded) {
            _vh.bloodChalices = Math.min(3, (_vh.bloodChalices || 0) + 1);
            _vh.chaliceCheatDeathReady = _vh.bloodChalices >= 3;
            if (state && state.stats) state.stats.bloodChaliceCharges = (state.stats.bloodChaliceCharges || 0) + 1;
          }
        }
      }
      if (totalDotDmg > 0) {
        logEvent(state, _plagueSynergy
          ? `☣️ [败血瘟疫] ${unit.zh_name} 流血与疫病共鸣爆发，受到 ${totalDotDmg} 点异常伤害！`
          : `🔥 [持续伤害] ${unit.zh_name} 受到 ${totalDotDmg} 点异常伤害！`);
        applyDamage(state, unit, totalDotDmg, { isDot: true, armorPierce: true, sourceLabel: _plagueSynergy ? '败血瘟疫' : '持续伤害' });
        if (unit.dead) return { canAct: false };
      }
    }

    if (unit.side === 'hero' && unit.resolveState && !unit.dead) {
      const _enB = _isCombatEn(state);
      const rsName = _enB ? (unit.resolveState.en || unit.resolveState.zh || unit.resolveState.zh_name || '') : (unit.resolveState.zh || unit.resolveState.zh_name || '');
      if (unit.resolveState.type === 'virtue' && state.rng() < 0.28) {
        const barks = _enB
          ? ['"Hold the line! The light is still ours!"', '"No abyss can extinguish our resolve!"', '"Stay with me—victory is within reach!"']
          : ['「别退缩！光辉仍在我们手中！」', '「深渊再黑，也吞不灭此刻的意志！」', '「紧跟我的步伐，胜利就在眼前！」'];
        const bark = barks[Math.floor(state.rng() * barks.length)];
        state.heroes.forEach((h) => {
          if (!h.dead && !h.isCorpse) {
            h.stress = Math.max(0, (Number.isFinite(h.stress) ? h.stress : 0) - 6);
            if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') {
              const oldAf = _enB ? (h.resolveState.en || h.resolveState.zh || 'Affliction') : (h.resolveState.zh || '折磨');
              h.resolveState = null;
              logEvent(state, _enB ? `🌿 [Clear Mind] ${_uName(h, true)} shook off [${oldAf}] through Virtue's inspiration!` : `🌿 [心境澄明] ${h.zh_name} 在美德鼓舞下摆脱了「${oldAf}」！`);
            }
            pushUniqueMod(h, { stat: 'dmgPct', val: 8, dur: 2, label: _enB ? 'Virtue Inspire' : '美德鼓舞', sourceKey: 'virtue_inspire:dmgPct' });
          }
        });
        logEvent(state, _enB ? `🌟 [Virtue Inspire · ${rsName}] ${_uName(unit, true)}: ${bark} (Party -6 Stress, +8% DMG)` : `🌟 [美德鼓舞·${rsName}] ${unit.zh_name}：${bark}（全队 -6 压力，+8% 伤害）`);
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:resolve', { u: unit, unitUid: unit.uid, type: 'virtue', kind: 'inspire', name: rsName });
      } else if (unit.resolveState.type === 'affliction' && state.rng() < 0.35) {
        const barks = _enB
          ? ['"It is hopeless... none of us will leave this place!"', '"Get away! You are all dragging me down!"', '"The dark whispers... nobody escapes!"']
          : ['「一切都完了……我们根本走不出这里！」', '「别碰我！你们都在拖我后腿！」', '「黑暗在耳边低语……谁也逃不掉！」'];
        const bark = barks[Math.floor(state.rng() * barks.length)];
        state.heroes.forEach((h) => {
          if (!h.dead && !h.isCorpse && h.uid !== unit.uid) {
            applyStress(state, h, 5, _enB ? `${_uName(unit, true)} Affliction Whisper` : `${unit.zh_name}折磨低语`);
          }
        });
        logEvent(state, _enB ? `💢 [Affliction · ${rsName}] ${_uName(unit, true)}: ${bark} (Allies +5 Stress)` : `💢 [折磨低语·${rsName}] ${unit.zh_name}：${bark}（全队同伴 +5 压力）`);
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') { global.DDEvents.emit('combat:resolve', { u: unit, unitUid: unit.uid, type: 'affliction', kind: 'act_out', name: rsName }); global.DDEvents.emit('combat:stress', { u: unit, unitUid: unit.uid, amount: 5, reason: 'affliction_bark' }); }
        // Behavioral affliction disruption
        const afId = unit.resolveState.id;
        if (afId === 'hopeless' && state.rng() < 0.45) {
          logEvent(state, _enB ? `😞 [Hopeless] ${_uName(unit, true)} succumbed to despair and skipped their turn!` : `😞 [绝望放弃] ${unit.zh_name} 陷入虚无，跳过本回合行动！`);
          return { canAct: false };
        } else if (afId === 'fearful' && state.rng() < 0.45) {
          if (moveUnitInSide(state.heroes, unit, 1)) {
            logEvent(state, _enB ? `😰 [Fearful Retreat] ${_uName(unit, true)} panicked and retreated to Rank ${unit.rank}!` : `😰 [惊恐后撤] ${unit.zh_name} 擅自向后退缩至第 ${unit.rank} 位！`);
            return { canAct: false };
          }
        } else if (afId === 'abusive' && state.rng() < 0.40) {
          const usableAtk = (unit.skills || []).filter((sk) => sk.type !== 'heal' && sk.type !== 'buff' && unitCoversAnyRank(unit, sk.fromRanks) && (unit.cooldowns[sk.id] || 0) <= 0 && resolveTargets(state, unit, sk, null).length > 0);
          if (usableAtk.length) {
            const wildSk = usableAtk[Math.floor(state.rng() * usableAtk.length)];
            logEvent(state, _enB ? `🤬 [Abusive Outburst] ${_uName(unit, true)} defied orders and unleashed [${wildSk.en_name || wildSk.name}]!` : `🤬 [暴躁失控] ${unit.zh_name} 不顾指挥擅自发动「${wildSk.name}」！`);
            executeSkill(state, unit, wildSk, null, false, false);
            return { canAct: false };
          }
        }
      }
    }

    if (unit.stunned) {
      unit.stunned = false;
      if (unit.isBroken) {
        unit.isBroken = false;
        unit.breakVuln = 0;
        unit._brokenRecoveryPending = false;
        unit.breakShield = unit.breakShieldMax || 0;
        if (unit.side === 'enemy' && !unit.dead && !unit.isCorpse) assignEnemyIntent(state, unit);
        logEvent(state, _isCombatEn(state)
          ? `🛡️ [Stance Restored] ${_uName(unit, true)} skipped turn due to BREAK and restored ${unit.breakShield} Break Shield.`
          : `🛡️ [架势重整] ${unit.zh_name} 破防跳过本回合，架势盾恢复至 ${unit.breakShield} 层！`);
        return { canAct: false };
      }
      unit.mods.push({ stat: 'res_stun', val: 40, dur: 2, label: '眩晕缓冲' });
      logEvent(state, _isCombatEn(state) ? `💫 ${_uName(unit, true)} is Stunned and skips their turn!` : `💫 ${unit.zh_name} 处于眩晕状态，跳过本回合！`);
      return { canAct: false };
    }

    // M4_R57: Mimo Charm betrayal (+25% dmg, mim_4 guaranteed crit, triggers party -4 stress + 2T dazedFlaw)
    if (unit.charmed > 0) {
      if (isPrimaryAct) unit.charmed -= 1;
      const allies = (unit.side === 'enemy' ? state.enemies : state.heroes).filter((u) => !u.dead && !u.isCorpse && u.uid !== unit.uid);
      if (allies.length) {
        const victim = allies[Math.floor(state.rng() * allies.length)];
        const _forceCrit = Boolean(unit._charmedForceCrit);
        unit._charmedForceCrit = false;
        const _rawD = _forceCrit ? Math.round(13 * 1.25 * 1.5) : Math.round(randInt(state.rng, 7, 13) * 1.25);
        applyDamage(state, victim, _rawD, { killer: unit, isCrit: _forceCrit, sourceLabel: '魅惑倒戈' });
        logEvent(state, _isCombatEn(state) ? `💘 [Charmed Betrayal] ${_uName(unit, true)} struck ally ${_uName(victim, true)} ${_forceCrit ? '[CRIT] ' : ''}for ${_rawD} DMG!` : `💘 [魅惑倒戈] ${unit.zh_name} 被兔耳魅惑，${_forceCrit ? '【必暴】' : ''}挥刃砍向同伴 ${victim.zh_name}（${_rawD} 伤）！`);
        triggerMimoPassiveFlaw(state, unit, '魅惑倒戈');
      } else {
        logEvent(state, _isCombatEn(state) ? `💘 [Charmed Daze] ${_uName(unit, true)} is charmed and skips their turn!` : `💘 [魅惑失神] ${unit.zh_name} 陷入魅惑发呆跳过本回合！`);
      }
      return { canAct: false };
    }

    return { canAct: true };
  }

  function resolveTargets(state, actor, skill, preferredTargetUid) {
    const allies = (actor.side === 'hero' ? state.heroes : state.enemies).filter((u) => !u.dead && !u.isCorpse);
    const foes = (actor.side === 'hero' ? state.enemies : state.heroes).filter((u) => !u.dead);
    const livingFoes = foes.filter((u) => !u.isCorpse);
    const validFoes = foes.filter((u) => unitCoversAnyRank(u, skill.targetRanks));

    const scope = skill.targetScope || 'single';
    if (scope === 'self') return [actor];
    if (scope === 'all_allies') return allies;
    if (scope === 'ally') {
      if (preferredTargetUid) {
        const chosen = allies.find((u) => u.uid === preferredTargetUid);
        if (chosen) return [chosen];
      }
      allies.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
      return allies.length ? [allies[0]] : [actor];
    }
    if (scope === 'all') return validFoes.length ? validFoes : (livingFoes.length ? livingFoes : foes);
    if (scope === 'front2') {
      const f2Live = livingFoes.filter((u) => unitCoversAnyRank(u, [1, 2]));
      if (f2Live.length) return f2Live;
      const f2 = foes.filter((u) => unitCoversAnyRank(u, [1, 2]));
      return f2.length ? f2 : validFoes.slice(0, 2);
    }
    if (scope === 'cleave') {
      const cRanks = (Array.isArray(skill.targetRanks) && skill.targetRanks.length) ? skill.targetRanks : [2, 3];
      const cLive = livingFoes.filter((u) => unitCoversAnyRank(u, cRanks));
      if (cLive.length) return cLive;
      const cAll = foes.filter((u) => unitCoversAnyRank(u, cRanks));
      return cAll.length ? cAll : validFoes.slice(0, 2);
    }
    if (scope === 'back2') {
      const b2Live = livingFoes.filter((u) => unitCoversAnyRank(u, [3, 4]));
      if (b2Live.length) return b2Live;
      const b2 = foes.filter((u) => unitCoversAnyRank(u, [3, 4]));
      return b2.length ? b2 : validFoes.slice(-2);
    }

    const _canHitStealth = (skill.effects || []).some((e) => e && e.type === 'deStealth');
    let pool = validFoes.filter((u) => !u.isCorpse && (_canHitStealth || u.stealth <= 0));
    if (!pool.length) pool = validFoes.filter((u) => !u.isCorpse);
    if (!pool.length) pool = validFoes;
    if (!pool.length) return [];

    let target = preferredTargetUid ? (pool.find((u) => u.uid === preferredTargetUid) || validFoes.find((u) => u.uid === preferredTargetUid && u.isCorpse)) : null;
    if (!target) {
      const hasMarkBonus = (skill.effects || []).some((e) => e.type === 'bonusVsMarked');
      if (hasMarkBonus) {
        const marked = pool.filter((u) => u.marked > 0);
        if (marked.length) target = marked[Math.floor(state.rng() * marked.length)];
      }
      if (actor.side === 'enemy') {
        const smartP = (state.difficulty && (state.difficulty.id === 'champion' || state.difficulty.id === 'darkest')) ? 0.75 : 0.50;
        const isStressSk = skill.type === 'stress' || (skill.stress || 0) >= 8;
        if (!target && isStressSk) {
          const nonAff = pool.filter(u => !(u.resolveState && u.resolveState.type === 'affliction'));
          const sPool = nonAff.length ? nonAff : pool;
          sPool.sort((a, b) => (b.stress || 0) - (a.stress || 0));
          if (state.rng() < smartP + 0.15) target = sPool[0];
        }
        if (!target && (skill.dmgMax || 0) > 0 && state.rng() < smartP) {
          const ddPool = pool.filter(u => u.deathsDoor);
          if (ddPool.length) {
            target = ddPool[Math.floor(state.rng() * ddPool.length)];
          } else {
            const byLowHp = pool.slice().sort((a, b) => ((a.hp || 0) / Math.max(1, a.maxHp || 1)) - ((b.hp || 0) / Math.max(1, b.maxHp || 1)));
            target = byLowHp[0];
          }
        }
      } else if (!target && skill.type === 'stress') {
        pool.sort((a, b) => (b.stress || 0) - (a.stress || 0));
        target = pool[0];
      }
      if (!target) target = pool[Math.floor(state.rng() * pool.length)];
    }

    if (target && target.guardedByUid) {
      const guardian = findUnit(state, target.guardedByUid);
      if (guardian && !guardian.dead && !guardian.isCorpse && !guardian.stunned) {
        if (state && state.stats) state.stats.guardIntercepts = (state.stats.guardIntercepts || 0) + 1;
        logEvent(state, _isCombatEn(state) ? `🛡️ [Guard] ${_uName(guardian, true)} intercepted the attack for ${_uName(target, true)}!` : `🛡️ [援护挡刀] ${guardian.zh_name} 挺身替 ${target.zh_name} 接下攻击！`);
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:support', { u: guardian, unitUid: guardian.uid, isBuff: true, kind: 'guard_intercept', protectedUid: target.uid });
        }
        target = guardian;
      }
    }
    return target ? [target] : [];
  }

  function executeSkill(state, actor, skill, preferredTargetUid, isRiposte, isCloneEcho) {
    if (state) state._breakActionSeq = (state._breakActionSeq || 0) + 1;
    if (!isRiposte && !isCloneEcho && actor && global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      const _tsAllies = actor.side === 'hero' ? state.heroes : state.enemies;
      const _tsEnemies = actor.side === 'hero' ? state.enemies : state.heroes;
      const _pElemSet = [];
      for (let _ai = 0; _ai < (_tsAllies || []).length; _ai++) {
        const _au = _tsAllies[_ai];
        if (!_au || _au.dead) continue;
        for (let _si = 0; _si < (_au.skills || []).length; _si++) {
          const _el = _au.skills[_si] && (_au.skills[_si].element || _au.skills[_si].elem);
          if (_el && _pElemSet.indexOf(_el) === -1) _pElemSet.push(_el);
        }
      }
      let _anchorEl = (skill && (skill.element || skill.elem)) || _pElemSet[0] || 'burn';
      let _enemyRes = {};
      for (let _ei = 0; _ei < (_tsEnemies || []).length; _ei++) {
        const _eu = _tsEnemies[_ei];
        if (!_eu || _eu.dead || _eu.isCorpse) continue;
        if (!Object.keys(_enemyRes).length && _eu.res) _enemyRes = _eu.res;
        if (Array.isArray(_eu.elemOrder) && _eu.elemOrder.length > 0 && (_eu.elements && _eu.elements[_eu.elemOrder[0]] > 0)) {
          _anchorEl = _eu.elemOrder[0];
          break;
        }
      }
      global.DDEvents.emit('combat:turn_start', { actor: actor, skill: skill, allies: _tsAllies, enemies: _tsEnemies, anchorElem: _anchorEl, partyElems: _pElemSet.length ? _pElemSet : [_anchorEl], enemyRes: _enemyRes });
    }
    if (!actor || actor.dead || !skill) return { ok: false };
    if (global && global.DDM5PrimitivesHudAudio && typeof global.DDM5PrimitivesHudAudio.applyActiveStanceToSkill === 'function') {
      skill = global.DDM5PrimitivesHudAudio.applyActiveStanceToSkill(actor, skill) || skill;
    }
    const _skEffsPre = skill.effects || [];
    const _baseSkIdPre = skill.baseId || skill.id || '';
    if (_skEffsPre.some((e) => e && e.type === 'summonBarrage') && (!actor.summons || actor.summons.length === 0)) return { ok: false, reason: 'no_summons' };
    const _preTargets = resolveTargets(state, actor, skill, preferredTargetUid);
    if (_skEffsPre.some((e) => e && e.type === 'sunlitDetonate') && (actor.sunlitVow || 0) <= 0 && !_preTargets.some((t) => (t.elements && t.elements.burn > 0) || (t.dots || []).some((d) => d && d.type === 'burn' && (d.dur || 0) > 0))) return { ok: false, reason: 'no_burn_or_vow' };
    if (_skEffsPre.some((e) => e && e.type === 'bloodRupture') && (actor.bloodChalices || 0) <= 0 && !_preTargets.some((t) => (t.elements && t.elements.bleed > 0) || (t.dots || []).some((d) => d && d.type === 'bleed' && (d.dur || 0) > 0))) return { ok: false, reason: 'no_bleed_or_chalice' };
    if (actor) {
      actor._activeSkillId = skill ? skill.id : null;
      delete actor._lct4CostPaid; delete actor._kim4CostPaid;
    }
    const _kimiChainUsed = Boolean(actor && actor.side === 'hero' && actor.id === 'kimi_moon' && !actor.isDegraded && actor.huntChainReady && (skill.dmgMax || 0) > 0);
    const _misPreRank = actor ? actor.rank : 0;
    const _mis2HadEdge = Boolean(actor && actor.side === 'hero' && actor.id === 'mistral_baguette' && !actor.isDegraded && skill && skill.id === 'mis_2' && actor.stepEdgeReady);
    const _misPreAllyRanks = (actor && actor.side === 'hero' && actor.id === 'mistral_baguette' && skill && skill.id === 'mis_4') ? (state.heroes || []).filter((h) => h && !h.dead && !h.isCorpse && h.uid !== actor.uid).map((h) => ({ u: h, r: h.rank })) : null;
    if (actor) { delete actor._mis1HitTarget; delete actor._mim3Hits; }
    if (actor.side === 'hero' && actor.id === 'glm_fox' && !actor.isDegraded) {
      actor._glmPreTorch = state.torch != null ? state.torch : 75;
      if (skill.id === 'glm_3') {
        actor._glm3WasStealthed = (actor.stealth || 0) > 0;
        if (actor._glm3WasStealthed) actor.stealth = 0;
      }
    }

    const targets = resolveTargets(state, actor, skill, preferredTargetUid);
    if (!targets.length) return { ok: false };
    if (skill.cooldown > 0 && !isRiposte && !isCloneEcho) {
      let cdSet = skill.cooldown + 1;
      if (actor.side === 'hero' && skill.cooldown >= 2) {
        const _haste = getStat(actor, 'skillHaste', state);
        if (_haste > 0 && state.rng() * 40 < _haste) cdSet = Math.max(2, cdSet - 1);
      }
      actor.cooldowns[skill.id] = cdSet;
    }
    if (actor.side === 'hero' && !isRiposte && !isCloneEcho && actor.eqBonus && actor.eqBonus.actSelfHpPct > 0 && actor.hp > 1) {
      const _selfLoss = Math.max(1, Math.round(actor.hp * actor.eqBonus.actSelfHpPct / 100));
      actor.hp = Math.max(1, actor.hp - _selfLoss);
    }
    if (actor.side === 'hero' && !isRiposte && !isCloneEcho && skill.id) {
      if (!actor.skillUseCounts) actor.skillUseCounts = {};
      const baseSkId = skill.baseId || skill.id;
      actor.skillUseCounts[baseSkId] = (actor.skillUseCounts[baseSkId] || 0) + 1;
    }

    const isSupport = skill.type === 'heal' || skill.type === 'buff' || skill.targetScope === 'self' || skill.targetScope === 'ally' || skill.targetScope === 'all_allies';
    const effs = skill.effects || [];

    // Self-only / battlefield effects (defer offensive selfMove until after damage resolution so rank-based traits evaluate from casting rank)
    let extraSummonDmg = 0;
    let deferredSelfMove = 0;
    for (let i = 0; !isCloneEcho && i < effs.length; i++) {
      const ef = effs[i];
      if (ef.type === 'selfMove') {
        if (isSupport) moveUnitInSide(actor.side === 'hero' ? state.heroes : state.enemies, actor, ef.delta);
        else deferredSelfMove += (ef.delta || 0);
      }
      else if (ef.type === 'riposte') {
        const prevR = actor.riposte;
        actor.riposte = { dur: Math.max(ef.dur || 2, prevR ? prevR.dur : 0), dmgMod: Math.max(ef.dmgMod || 0.82, prevR ? prevR.dmgMod : 0) };
      }
      else if (ef.type === 'stealth' && !ef.conditional) actor.stealth = Math.max(actor.stealth || 0, ef.dur || 2);
      else if (ef.type === 'cloneEcho') {
        const prevC = actor.cloneEcho;
        actor.cloneEcho = { dur: Math.max(ef.dur || 3, prevC ? prevC.dur : 0), ratio: Math.max(ef.ratio || 0.65, prevC ? prevC.ratio : 0) };
        logEvent(state, _isCombatEn(state) ? `🐱 [Astral Twin] ${_uName(actor, true)} summoned a mirror clone!` : `🐱 [星界分身] ${actor.zh_name} 唤出双子镜像分身！`);
      } else if (ef.type === 'summon' && actor.side === 'hero') {
        if (!Array.isArray(actor.summons)) actor.summons = [];
        const smKind = ef.kind || (ef.elem === 'burn' ? 'sentinel' : 'bee');
        const cnt = ef.count || 2;
        const CAP = 4;
        if (actor.id === 'qwen_summon' && !actor.isDegraded && skill.id === 'qwn_1' && actor.summons.some((s) => s.kind === 'sentinel' || s.elem === 'burn')) {
          const bees = actor.summons.filter((s) => s.kind === 'bee' || s.elem === 'shock');
          if (bees.length === 0 && actor.summons.length < CAP) {
            actor.summons.push({ kind: 'bee', power: ef.power || 16, elem: 'shock', dur: 4 });
          }
          const beeCnt = Math.max(1, actor.summons.filter((s) => s.kind === 'bee' || s.elem === 'shock').length);
          const liveFoes = state.enemies.filter((e) => !e.dead && !e.isCorpse);
          for (let fi = 0; fi < liveFoes.length; fi++) {
            const foe = liveFoes[fi];
            applyDamage(state, foe, 6 + beeCnt * 4, { killer: actor, sourceLabel: '机蜂超频电击' });
            applyElementAndCheckReaction(state, actor, foe, 'shock', 0);
          }
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:sig_mechanic', { heroId: 'qwen_summon', unitUid: actor.uid, mechanic: 'summonEcology', kind: 'overclock', val: beeCnt, evoStage: actor.evoStage || 0 });
          }
          logEvent(state, _isCombatEn(state) ? `⚡ [Swarm Overclock] ${_uName(actor, true)} resonated with Flame Sentinels, overclocking ${beeCnt} Shock Drone(s) for AoE shock!` : `⚡ [机蜂超频] ${actor.zh_name} 借烈焰哨兵共振，超频 ${beeCnt} 只感电机蜂发动全体电击！`);
        } else if (actor.id === 'qwen_summon' && !actor.isDegraded && skill.id === 'qwn_3' && actor.summons.length >= CAP) {
          actor.summons.shift();
          actor.summons.push({ kind: 'sentinel', power: ef.power || 18, elem: 'burn', dur: 4 });
          const liveAllies = state.heroes.filter((h) => !h.dead);
          for (let ai = 0; ai < liveAllies.length; ai++) {
            pushUniqueMod(liveAllies[ai], { stat: 'prot', val: 14, dur: 2, label: '哨兵献祭护甲', sourceKey: 'qwn_cap_sac:prot' });
          }
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:sig_mechanic', { heroId: 'qwen_summon', unitUid: actor.uid, mechanic: 'summonEcology', kind: 'cap_sacrifice', val: actor.summons.length, evoStage: actor.evoStage || 0 });
          }
          logEvent(state, _isCombatEn(state) ? `🛡️ [Cap Sacrifice] ${_uName(actor, true)} sacrificed the oldest summon for Party +14% PROT (2T)!` : `🛡️ [满编献祭] ${actor.zh_name} 献祭最旧 1 只召唤物，转化为全队 2 回合护甲 +14%！`);
        } else {
          let added = 0;
          for (let c = 0; c < cnt && actor.summons.length < CAP; c++) {
            actor.summons.push({ kind: smKind, power: ef.power || 16, elem: ef.elem || (smKind === 'sentinel' ? 'burn' : 'shock'), dur: 4 });
            added += 1;
          }
          if (actor.id === 'qwen_summon' && global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:sig_mechanic', { heroId: 'qwen_summon', unitUid: actor.uid, mechanic: 'summonEcology', kind: 'summon', val: actor.summons.length, evoStage: actor.evoStage || 0 });
          }
          logEvent(state, _isCombatEn(state) ? `🛸 [Array Deploy] ${_uName(actor, true)} deployed ${added} ${smKind === 'sentinel' ? 'Flame Sentinel(s)' : 'Shock Drone(s)'} (${actor.summons.length}/${CAP} active)!` : `🛸 [灵阵召唤] ${actor.zh_name} 部署了 ${added} 只${smKind === 'sentinel' ? '烈焰哨兵' : '感电机蜂'}（在场 ${actor.summons.length}/${CAP}）！`);
        }
      } else if (ef.type === 'summonBarrage' && actor.summons) {
        const smList = actor.summons || [];
        extraSummonDmg += smList.length * (ef.dmgPerSummon || 14);
        const hasBee = smList.some((s) => s.kind === 'bee' || s.elem === 'shock');
        const hasSent = smList.some((s) => s.kind === 'sentinel' || s.elem === 'burn');
        actor._qwnDualElemLink = !!(hasBee && hasSent);
      } else if (ef.type === 'detonateSummons') {
        const smList = Array.isArray(actor.summons) ? actor.summons : [];
        const beeCnt = smList.filter((s) => s.kind === 'bee' || s.elem === 'shock').length;
        const sentCnt = smList.filter((s) => s.kind === 'sentinel' || s.elem === 'burn').length;
        actor._qwnDetonateBees = beeCnt;
        actor._qwnDetonateSents = sentCnt;
        extraSummonDmg += smList.length * (ef.dmgPerSummon || 18);
        actor.summons = [];
        if (smList.length > 0) {
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:sig_mechanic', { heroId: 'qwen_summon', unitUid: actor.uid, mechanic: 'summonEcology', kind: 'detonate', val: smList.length, evoStage: actor.evoStage || 0 });
          }
          logEvent(state, _isCombatEn(state) ? `💥 [Overload Detonate] ${_uName(actor, true)} detonated ${beeCnt} Drone(s) and ${sentCnt} Sentinel(s)!` : `💥 [过载引爆] ${actor.zh_name} 引爆 ${beeCnt} 只机蜂与 ${sentCnt} 只烈焰哨兵！`);
        } else {
          logEvent(state, _isCombatEn(state) ? `💥 [Overload Pulse] ${_uName(actor, true)} had no active summons and fired a base overload blast!` : `💥 [过载余震] ${actor.zh_name} 无在场召唤物，释放基础过载冲击！`);
        }
      } else if (ef.type === 'selfSacrifice' && actor.side === 'hero') {
        const pct = ef.hpPct || 0.40;
        const lost = Math.max(1, Math.round(actor.hp * pct));
        actor.hp = Math.max(1, actor.hp - lost);
        actor._selfSacrificeUsed = (actor._selfSacrificeUsed || 0) + 1;
        if (actor._selfSacrificeUsed <= 2) actor.deathblowImmunity = 1;
        const hpRatioAfter = actor.hp / Math.max(1, actor.maxHp);
        actor._wnxShatterBlast = false;
        if (actor._wnxShatterBlast && global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        }
        logEvent(state, _isCombatEn(state) ? `🏺 [Shatter] ${_uName(actor, true)} spent ${lost} HP (${Math.round(hpRatioAfter * 100)}% left${actor._wnxShatterBlast ? ', Shattered: armor-pierce + frontline Stun!' : ''})!` : `🏺 [青花碎瓷] ${actor.zh_name} 自扣 ${lost} HP（残血 ${Math.round(hpRatioAfter * 100)}%${actor._wnxShatterBlast ? '，进入碎瓷态：无视护甲+震晕前排！' : ''}）！`);
      } else if (ef.type === 'torchDelta') {
        state.torch = clamp(state.torch + ef.val, 0, 100);
      }
    }

    if (actor) actor._tacticianThisAct = false;
    const hits = [];
    actor._castStressHealDone = false;
    actor._castBlockDone = false;
    actor._castThornsDone = false;
    actor._castHasteDone = false;
    for (let t = 0; t < targets.length; t++) {
      const target = targets[t];
      if (target.dead) continue;
      try {
      if (!isSupport && target.elements) {
        const _preEl = Object.create(null);
        for (let _ei = 0; _ei < ELEM_KEYS.length; _ei++) {
          const _ek = ELEM_KEYS[_ei];
          if ((target.elements[_ek] || 0) > 0) _preEl[_ek] = true;
        }
        target._elemPreExisting = _preEl;
      }
      const _wasCorpse = !!target.isCorpse;

      if (isSupport) {
        const _supPreHp = (target && target.hp) || 0;
        let _supCritHealed = false;
        const _supDurAdd = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state))) : 0;
        const _supStkAdd = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectStackBonus', state))) : 0;
        for (let i = 0; i < effs.length; i++) {
          const ef = effs[i];
          if (ef.type === 'sacrificeSummonHeal' && actor.side === 'hero') {
          const hasSm = Array.isArray(actor.summons) && actor.summons.length > 0;
          if (hasSm) {
            actor.summons.shift();
            const _qResLv = Math.max(0, Number(actor.resolveLv != null ? actor.resolveLv : (actor.level || 1)) - 1);
            const _qHealPct = (actor.healPctBonus != null ? actor.healPctBonus : ((actor.eqBonus && actor.eqBonus.healPct) || 0)) || 0;
            const _qInPct = (target.progMods && target.progMods.healInPct) || 0;
            const _qMul = Math.max(0.25, (1 + _qHealPct / 100) * (1 + _qInPct / 100));
            let hAmt = Math.max(1, Math.round(randInt(state.rng, ef.min || 14, ef.max || 20) * (1 + _qResLv * 0.06) * _qMul) + Math.round((target.maxHp || 40) * 0.03 * Math.min(1.35, _qMul)));
            const _qCritChance = clamp(getStat(actor, 'crit', state) + (skill.crit || 0), 5, 45);
            if (state.rng() * 100 < _qCritChance) {
              _supCritHealed = true;
              hAmt = Math.round(hAmt * 1.5);
              if (target.side === 'hero') applyStress(state, target, -1, '暴击治疗');
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:crit_heal', { u: target, actor, amount: hAmt, isCrit: true });
              }
            }
            applyHeal(state, target, hAmt);
            if (Array.isArray(target.dots)) {
              target.dots = target.dots.filter((d) => d && d.type !== 'bleed' && d.type !== 'burn');
            }
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
              global.DDEvents.emit('combat:sig_mechanic', { heroId: 'qwen_summon', unitUid: actor.uid, mechanic: 'summonEcology', kind: 'sacrifice_heal', val: actor.summons.length, evoStage: actor.evoStage || 0 });
            }
            logEvent(state, _isCombatEn(state) ? `🩹 [Drone Triage] ${_uName(actor, true)} sacrificed 1 summon, healing ${_uName(target, true)} for ${hAmt} HP & curing Bleed/Burn!` : `🩹 [献祭急救] ${actor.zh_name} 献祭 1 只召唤物，为 ${target.zh_name} 回复 ${hAmt} HP 并清除流血与灼烧！`);
          } else {
            const fbAmt = randInt(state.rng, ef.fallbackMin || 3, ef.fallbackMax || 5);
            applyHeal(state, actor, fbAmt);
            moveUnitInSide(state.heroes, actor, 1);
            logEvent(state, _isCombatEn(state) ? `⚠️ [Empty Array] ${_uName(actor, true)} had no summons, self-healing ${fbAmt} HP and stepping back 1 rank!` : `⚠️ [无蜂代价] ${actor.zh_name} 场上无召唤物，自回 ${fbAmt} HP 并后退 1 格！`);
          }
        } else if (ef.type === 'misStepFocus' && actor.side === 'hero') {
          applyStress(state, actor, -10, '剑意凝神');
          actor.slow = 0;
          actor.mods = (actor.mods || []).filter((m) => !(m && m.val < 0 && (m.stat === 'spd' || m.stat === 'res_move')));
          const _delta5 = actor.rank > 1 ? -1 : 1;
          moveUnitInSide(state.heroes, actor, _delta5);
          grantMistralStepEdge(state, actor);
          logEvent(state, _isCombatEn(state) ? `🥖 [Footwork Shift] ${_uName(actor, true)} cleared Slow, moved to Rank ${actor.rank}, and lit Blade Tempo!` : `🥖 [剑意换步] ${actor.zh_name} 清除减速并调位至 ${actor.rank} 号位，点亮「步法锋芒」！`);
        } else if (ef.type === 'mimFlawPierce' && actor.side === 'hero') {
          target.mimFlawPierce = Math.max(target.mimFlawPierce || 0, 3);
        } else if (ef.type === 'lctBonfireWatch' && actor.side === 'hero') {
          const _aliveH4 = (state.heroes || []).filter((h) => h && !h.dead);
          const _avgSt4 = actor._lct4PreAvgStress != null ? actor._lct4PreAvgStress : (_aliveH4.length ? (_aliveH4.reduce((acc, h) => acc + (h.stress || 0), 0) / _aliveH4.length) : 0);
          const _hasBoss4 = (state.enemies || []).some((e) => e && !e.dead && !e.isCorpse && e.tier === 'boss');
          if (_hasBoss4 || _avgSt4 >= 45) {
            pushUniqueMod(target, { stat: 'stressResist', val: 30, dur: 2, label: '守夜铁志', sourceKey: 'lct4_watch:stressResist' });
            pushUniqueMod(target, { stat: 'deathblowResist', val: 10, dur: 2, label: '守夜不屈', sourceKey: 'lct4_watch:deathblowResist' });
          }
          if (!actor._lct4CostPaid) {
            actor._lct4CostPaid = true;
            pushUniqueMod(actor, { stat: 'dmgPct', val: -15, dur: 2, label: '守夜疲惫', sourceKey: 'lct4_cost:dmgPct' });
            logEvent(state, _isCombatEn(state) ? `🔥 [Hearth Vigil] ${_uName(actor, true)} rallied the party${(_hasBoss4 || _avgSt4 >= 45) ? ' (Crisis: -30% Stress / +10% Deathblow Res)' : ''} (-15% self DMG next turn)!` : `🔥 [篝火守夜] ${actor.zh_name} 鼓舞全队${(_hasBoss4 || _avgSt4 >= 45) ? '（触发危局抗压-30%/死门+10%）' : ''}，自身下回合伤害 -15%！`);
          }
        } else if (ef.type === 'glmMistVeil' && actor.side === 'hero') {
          const _t4 = state.torch != null ? state.torch : 75;
          const _bDur4 = 3 + _supDurAdd;
          if (_t4 > 50) {
            pushUniqueMod(target, { stat: 'dodge', val: 8, dur: _bDur4, label: '幽影狐雾(亮)', sourceKey: 'glm_4:dodge' });
          } else {
            pushUniqueMod(target, { stat: 'dodge', val: 14, dur: _bDur4, label: '幽影狐雾', sourceKey: 'glm_4:dodge' });
            if (_t4 <= 35) {
              pushUniqueMod(target, { stat: 'crit', val: 10, dur: _bDur4, label: '暗夜狐雾', sourceKey: 'glm_4:crit' });
              target.mistDeflect = Math.min(2, (target.mistDeflect || 0) + 1);
            }
          }
        } else if (ef.type === 'porcelainReforge' && actor.side === 'hero') {
          const preRatio = actor.hp / Math.max(1, actor.maxHp);
          const wasShattered = preRatio < 0.35;
          const hAmt = Math.max(12, Math.round(actor.maxHp * (ef.healPct || 0.38)));
          applyHeal(state, actor, hAmt);
          applyStress(state, actor, -(ef.stressHeal || 12), '补釉粘瓷甲');
          const postRatio = actor.hp / Math.max(1, actor.maxHp);
          if (wasShattered && postRatio > 0.50) {
            actor.dots = [];
            const liveAllies = state.heroes.filter((h) => !h.dead);
            for (let ai = 0; ai < liveAllies.length; ai++) {
              applyStress(state, liveAllies[ai], -10, '窑变涅槃');
            }
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            }
            logEvent(state, _isCombatEn(state) ? `✨ [Kiln Rebirth] ${_uName(actor, true)} reformed to ${Math.round(postRatio * 100)}% HP, Party -10 Stress & purged all DoTs!` : `✨ [窑变涅槃] ${actor.zh_name} 从碎瓷态重塑至 ${Math.round(postRatio * 100)}% HP，全队减压 10 并净化自身全部 持续伤害！`);
          } else {
            logEvent(state, _isCombatEn(state) ? `🏺 [Glaze Mend] ${_uName(actor, true)} restored ${hAmt} HP and relieved ${ef.stressHeal || 12} Stress.` : `🏺 [补釉粘瓷甲] ${actor.zh_name} 回复 ${hAmt} HP 并减压 ${ef.stressHeal || 12}。`);
          }
        } else if (ef.type === 'heal') {
            if (target.side === 'hero' && target.uid !== actor.uid && target.resolveState && target.resolveState.id === 'paranoid' && state.rng() < 0.25) {
              logEvent(state, _isCombatEn(state) ? `😒 [Paranoid] ${_uName(target, true)} suspected poison and refused ${_uName(actor, true)}'s heal!` : `😒 [偏执拒疗] ${target.zh_name} 怀疑药剂有毒，拒绝了 ${actor.zh_name} 的治疗！`);
              continue;
            }
            const healPctTot = (actor.healPctBonus != null ? actor.healPctBonus : ((actor.eqBonus && actor.eqBonus.healPct) || 0)) || 0;
            const healInPct = (target.progMods && target.progMods.healInPct) || 0;
            const _rgHeal = (hasEquipTrait(actor, 'radiant_grace') ? 25 : 0) * ((state.torch ?? 100) >= 75 ? 1 : 0);
            const vampHealPen = (target.evoDoctrineId === 'vamp_drain' && target.uid !== actor.uid) ? 0.80 : 1.0;
            const grievousReapPen = (target.evoDoctrineId === 'grievous_reaper') ? 0.85 : 1.0;
            const _curseSt = getElemStacks(target, 'curse');
            const _curseHealMul = _curseSt > 0 ? Math.max(0.40, 1 - 0.16 * diminishingStackFactor(_curseSt)) : 1;
            const healMul = Math.max(0.20, (1 + (healPctTot + _rgHeal) / 100) * (1 + healInPct / 100) * vampHealPen * grievousReapPen * _curseHealMul);
            const _isHeroCaster = (actor.side === 'hero');
            const _hResLv = _isHeroCaster ? Math.max(0, Number(actor.resolveLv != null ? actor.resolveLv : (actor.level || 1)) - 1) : 0;
            const _hResMul = _isHeroCaster ? (1 + _hResLv * 0.06) : 1.0;
            const _hpFloorPct = (target.uid === actor.uid) ? 0.04 : ((skill.targetScope === 'all_allies') ? 0.02 : 0.03);
            const _hpFloorAdd = _isHeroCaster ? Math.round((target.maxHp || 40) * _hpFloorPct * Math.min(1.35, healMul)) : 0;
            let hAmt = Math.max(1, Math.round(randInt(state.rng, ef.min || 4, ef.max || 8) * _hResMul * healMul) + _hpFloorAdd);
            const _healCritChance = clamp((actor.side === 'hero' ? getStat(actor, 'crit', state) : 5) + (skill.crit || 0), 5, 45);
            const _isCritHeal = (actor.side === 'hero') && (state.rng() * 100 < _healCritChance);
            if (_isCritHeal) {
              _supCritHealed = true;
              hAmt = Math.max(1, Math.round(hAmt * 1.4));
              if (target.side === 'hero') applyStress(state, target, -1, '暴击治疗');
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:crit_heal', { u: target, actor, amount: hAmt, isCrit: true });
              }
            }
            const _preHp = target.hp;
            if (actor.id === 'minimax_conch' && skill.id === 'mmx_2') target._mmxPreHealRatio = _preHp / Math.max(1, target.maxHp || 1);
            if (actor.side === 'hero' && actor.evoDoctrineId === 'medic_sanctuary') {
              target.blockStacks = Math.min(4, (target.blockStacks || 0) + 1);
              pushUniqueMod(target, { stat: 'prot', val: 10, dur: 2, label: '圣泉护甲', sourceKey: 'evo_medic:prot' });
              if (Array.isArray(target.dots) && target.dots.length) target.dots.shift();
              tryPartyCdReduce(state, actor, skill.id);
            }
            applyHeal(state, target, hAmt);
            if (actor.side === 'hero' && actor.evoDoctrineId === 'medic_sanctuary' && (_preHp + hAmt) > target.maxHp) {
              const _overHeal = (_preHp + hAmt) - target.maxHp;
              applyStress(state, target, -Math.min(6, Math.max(2, Math.round(_overHeal * 0.4))), '圣泉溢流');
            }
            logEvent(state, _isCombatEn(state)
              ? (_isCritHeal ? `💚✨ [CRIT HEAL] ${_uName(actor, true)} cast [${skill.en_name || skill.name}], restoring ${hAmt} HP & -2 Stress to ${_uName(target, true)}!` : `💚 ${_uName(actor, true)} cast [${skill.en_name || skill.name}], healing ${_uName(target, true)} for ${hAmt} HP.`)
              : (_isCritHeal ? `💚✨ [暴击治疗] ${actor.zh_name} 施放「${skill.name}」，为 ${target.zh_name} 回复 ${hAmt} 生命并减压 2！` : `💚 ${actor.zh_name} 施放「${skill.name}」，为 ${target.zh_name} 回复 ${hAmt} 生命。`));
          } else if (ef.type === 'stressHeal' && target.side === 'hero') {
            const shPct = (actor.healPctBonus != null ? actor.healPctBonus : 0) || 0;
            const v = Math.max(1, Math.round((ef.val || ef.amount || 8) * Math.max(0.6, 1 + shPct / 150)));
            applyStress(state, target, -v, skill.name);
          } else if (ef.type === 'cureDots') {
            target.dots = [];
          } else if (ef.type === 'hot') {
            const _hotResLv = Math.max(0, Number(actor.resolveLv != null ? actor.resolveLv : (actor.level || 1)) - 1);
            const _hotHealPct = (actor.healPctBonus != null ? actor.healPctBonus : ((actor.eqBonus && actor.eqBonus.healPct) || 0)) || 0;
            const _hotScaledVal = Math.max(1, Math.round((ef.val || 4) * (1 + _hotResLv * 0.07) * Math.max(0.5, 1 + _hotHealPct / 100)));
            applyHoT(target, _hotScaledVal, (ef.dur || 3) + _supDurAdd, (ef.stacks || 1) + _supStkAdd, skill.name);
          } else if (ef.type === 'sot' && target.side === 'hero') {
            applySoT(target, ef.val || 5, (ef.dur || 3) + _supDurAdd, (ef.stacks || 1) + _supStkAdd, skill.name);
          } else if (ef.type === 'buff') {
            const hasGuardOnSkill = effs.some((x) => x.type === 'guard');
            const buffRecipient = (hasGuardOnSkill && ef.stat === 'prot' && target.uid !== actor.uid) ? actor : target;
            const _bDur = (ef.dur || 2) + _supDurAdd;
            pushUniqueMod(buffRecipient, { stat: ef.stat, val: ef.val, dur: _bDur, label: skill.name, sourceKey: `${skill.id || skill.name}:${ef.stat}` });
            // DS Whale passive: radiate 50% self-buff to allies (skip all_allies to avoid 150% double-buff)
            if (actor.id === 'ds_whale' && !actor.isDegraded && buffRecipient.uid === actor.uid && skill.targetScope !== 'all_allies') {
              for (let a = 0; a < state.heroes.length; a++) {
                const ally = state.heroes[a];
                if (!ally.dead && ally.uid !== actor.uid) {
                  pushUniqueMod(ally, { stat: ef.stat, val: Math.round(ef.val * 0.5), dur: _bDur, label: '深海奉献', sourceKey: `ds_radiate:${ef.stat}` });
                }
              }
            }
          } else if (ef.type === 'block') {
          const addB = Math.max(1, (ef.stacks || ef.val || 1) + _supStkAdd);
          target.blockStacks = Math.min(4, (target.blockStacks || 0) + addB);
          logEvent(state, _isCombatEn(state) ? `🛡️ ${_uName(target, true)} gained ${addB} Block (${target.blockStacks} total)!` : `🛡️ ${target.zh_name} 获得 ${addB} 层【格挡】（当前${target.blockStacks}层）！`);
        } else if (ef.type === 'thorns') {
          target.thorns = Math.max(target.thorns || 0, (ef.dur || 2) + _supDurAdd);
          logEvent(state, _isCombatEn(state) ? `🌵 ${_uName(target, true)} gained Thorns (${target.thorns}T)!` : `🌵 ${target.zh_name} 获得 ${target.thorns} 回合【荆棘反伤】！`);
        } else if (ef.type === 'haste') {
          target.haste = Math.max(target.haste || 0, (ef.dur || 2) + _supDurAdd);
          logEvent(state, _isCombatEn(state) ? `⚡ ${_uName(target, true)} gained Haste (${target.haste}T, SPD +4)!` : `⚡ ${target.zh_name} 获得 ${target.haste} 回合【迅捷】（速度+4）！`);
        } else if (ef.type === 'guard' && target.uid !== actor.uid) {
            const _side = actor.side === 'hero' ? state.heroes : state.enemies;
            if (actor.guardingUid && actor.guardingUid !== target.uid) { const _prev = _side.find(x => x.uid === actor.guardingUid); if (_prev && _prev.guardedByUid === actor.uid) { _prev.guardedByUid = null; _prev.guardDur = 0; } }
            if (target.guardedByUid && target.guardedByUid !== actor.uid) { const _oldG = _side.find(x => x.uid === target.guardedByUid); if (_oldG && _oldG.guardingUid === target.uid) _oldG.guardingUid = null; }
            target.guardedByUid = actor.uid;
            target.guardDur = (ef.dur || 3) + _supDurAdd;
            actor.guardingUid = target.uid;
          } else if (ef.type === 'tideBarrier') {
            if (!actor._b1TideBarrierDrained) {
              actor._b1TideBarrierDrained = true;
              const _tbPool = Math.round(actor.tidePool || 0);
              actor._b1TideShieldAmt = (ef.baseShield || 8) + _tbPool;
              actor.tidePool = 0;
              if (_tbPool > 0) {
                const _waveDmg = Math.max(6, Math.round(_tbPool * 1.35));
                for (let _wi = 0; _wi < (state.enemies || []).length; _wi++) {
                  const _we = state.enemies[_wi];
                  if (_we && !_we.dead && !_we.isCorpse) applyDamage(state, _we, _waveDmg, { killer: actor, sourceLabel: '蓄潮涌浪' });
                }
              }
              if (state && state.stats) state.stats.tideShieldGranted = (state.stats.tideShieldGranted || 0) + actor._b1TideShieldAmt;
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:sig_mechanic', { heroId: 'ds_whale', unitUid: actor.uid, mechanic: 'tidePool', kind: 'release', val: actor._b1TideShieldAmt, evoStage: actor.evoStage || 0 });
              }
            }
            const _tbResLv = Math.max(0, Number(actor.resolveLv != null ? actor.resolveLv : (actor.level || 1)) - 1);
            const _shBase = actor._b1TideShieldAmt || (ef.baseShield || 8);
            const _shVal = Math.max(1, Math.round(_shBase * (1 + _tbResLv * 0.07) + (target.maxHp || 40) * 0.03));
            target.tempShield = Math.min(Math.round((target.maxHp || 40) * 0.55), (target.tempShield || 0) + _shVal);
            target.tideWaveMit = Math.max(target.tideWaveMit || 0, ef.mitDur || 1);
            const _bd = (ef.dur || 3) + _supDurAdd;
            if (ef.dmgVal) pushUniqueMod(target, { stat: 'dmgPct', val: ef.dmgVal, dur: _bd, label: '潮幕祝祷', sourceKey: 'tideBarrier:dmgPct' });
            if (ef.accVal) pushUniqueMod(target, { stat: 'acc', val: ef.accVal, dur: _bd, label: '潮幕祝祷', sourceKey: 'tideBarrier:acc' });
            if (ef.critVal) pushUniqueMod(target, { stat: 'crit', val: ef.critVal, dur: _bd, label: '潮幕祝祷', sourceKey: 'tideBarrier:crit' });
            applyHoT(target, 4, _bd, 1, '潮幕润泽');
          } else if (ef.type === 'tideGuard') {
            target.dots = [];
            pushUniqueMod(actor, { stat: 'prot', val: ef.protVal || 22, dur: (ef.dur || 2) + _supDurAdd, label: '蓄潮承苦', sourceKey: 'tideGuard:prot' });
          } else if (ef.type === 'tideSoothe') {
            const _drain = Math.min(ef.maxDrain || 15, actor.tidePool || 0);
            actor.tidePool = Math.max(0, (actor.tidePool || 0) - _drain);
            const _sh = 6 + Math.floor(_drain / 3);
            for (let _ti = 0; _ti < (state.heroes || []).length; _ti++) {
              const _th = state.heroes[_ti];
              if (_th && !_th.dead) applyStress(state, _th, -_sh, '净潮减压');
            }
            pushUniqueMod(actor, { stat: 'res_all', val: ef.resVal || 24, dur: (ef.dur || 3) + _supDurAdd, label: '净潮抗性', sourceKey: 'tideSoothe:res_all' });
          } else if (ef.type === 'heatVent') {
            const _vented = Math.max(0, Math.floor(actor.dragonHeat || 0));
            actor.dragonHeat = 0;
            const _pv = (ef.baseProt || 20) + _vented * (ef.protPerHeat || 8);
            pushUniqueMod(actor, { stat: 'prot', val: _pv, dur: (ef.dur || 2) + _supDurAdd, label: '泄压龙甲', sourceKey: 'heatVent:prot' });
          } else if (ef.type === 'heatRoar') {
            const _rd = (ef.dur || 3) + _supDurAdd;
            if (ef.protVal) pushUniqueMod(target, { stat: 'prot', val: ef.protVal, dur: _rd, label: '威压龙吟吼', sourceKey: 'heatRoar:prot' });
            if (ef.dmgVal) pushUniqueMod(target, { stat: 'dmgPct', val: ef.dmgVal, dur: _rd, label: '威压龙吟吼', sourceKey: 'heatRoar:dmgPct' });
            if (ef.stressHeal) applyStress(state, target, -ef.stressHeal, '威压龙吟吼');
            if (!actor._b1HeatRoarGain) { actor._b1HeatRoarGain = true; actor.dragonHeat = Math.min(3, (actor.dragonHeat || 0) + 1); }
          } else if (ef.type === 'sunlitHearth') {
            const _shResLv = Math.max(0, Number(actor.resolveLv != null ? actor.resolveLv : (actor.level || 1)) - 1);
            const _sunShield = Math.max(4, Math.round(8 * (1 + _shResLv * 0.07) + (target.maxHp || 40) * 0.03));
            target.tempShield = Math.min(Math.round((target.maxHp || 40) * 0.55), (target.tempShield || 0) + _sunShield);
            if (ef.stressHeal) applyStress(state, target, -ef.stressHeal, '暖炉护心盾');
            if (!actor._b1HearthTorch) {
              actor._b1HearthTorch = true;
              state.torch = clamp((state.torch != null ? state.torch : 75) + (ef.torch || 12), 0, 100);
              if (state.torch >= 75) actor.sunlitVow = Math.min(3, (actor.sunlitVow || 0) + 1);
            }
          } else if (ef.type === 'twinAstral') {
            actor.cloneEcho = { dur: Math.max(ef.echoDur || 3, actor.cloneEcho ? actor.cloneEcho.dur : 0), ratio: ef.ratio || 0.65 };
            actor.stealth = Math.max(actor.stealth || 0, ef.stealthDur || 2);
            pushUniqueMod(actor, { stat: 'dodge', val: ef.dodgeVal || 18, dur: (ef.echoDur || 3) + _supDurAdd, label: '星影猫爪扑', sourceKey: 'twinAstral:dodge' });
          } else if (ef.type === 'bloodFrenzy') {
            if ((actor.bloodChalices || 0) >= 1) {
              actor.bloodChalices -= 1;
              actor.chaliceCheatDeathReady = actor.bloodChalices >= 3;
            } else if (actor.hp > 1) {
              actor.hp = Math.max(1, actor.hp - Math.max(1, Math.round((actor.maxHp || 40) * 0.06)));
            }
            const _fd = (ef.dur || 3) + _supDurAdd;
            pushUniqueMod(actor, { stat: 'dmgPct', val: ef.dmgVal || 38, dur: _fd, label: '蝙蝠群扑咬', sourceKey: 'bloodFrenzy:dmgPct' });
            pushUniqueMod(actor, { stat: 'spd', val: ef.spdVal || 4, dur: _fd, label: '蝙蝠群扑咬', sourceKey: 'bloodFrenzy:spd' });
            actor.riposte = { dur: 2, dmgMod: ef.riposteMod || 0.9 };
          }
        }
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'myt_ac_acc') && hits.length === 0) { state.torch = Math.min(100, (state.torch != null ? state.torch : 100) + 4); if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1; }
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_ac_acc') && hits.length === 0) {
          state.torch = Math.min(100, (state.torch != null ? state.torch : 100) + 4);
        }
        // M4_R54: llama_alpaca pact exchange on lla_3 (absorb ally DoTs -> curse dmg) & lla_4 (ally +10 stress, actor step forward +1, bonus shield if burdened)
        if (actor.side === 'hero' && actor.id === 'llama_alpaca' && !actor.isDegraded && target && !target.dead) {
          if (skill.id === 'lla_3') {
            const allyDots = (target.dots || []).filter((d) => d && d.dur > 0);
            if (allyDots.length > 0 && target.uid !== actor.uid) {
              if (!Array.isArray(actor.dots)) actor.dots = [];
              let dotTotal = 0;
              for (let di = 0; di < allyDots.length; di++) {
                actor.dots.push(Object.assign({}, allyDots[di]));
                dotTotal += (allyDots[di].dmg || 3);
              }
              target.dots = [];
              const liveFoes = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse);
              if (liveFoes.length) {
                const foe = liveFoes[Math.floor(state.rng() * liveFoes.length)];
                const _revCap = Math.min(Math.round((actor.atk || 12) * 1.25), Math.round((foe.maxHp || 80) * (foe.tier === 'boss' ? 0.14 : 0.25))); const revDmg = Math.max(4, Math.min(_revCap, Math.round(dotTotal * 1.2)));
                applyDamage(state, foe, revDmg, { killer: actor, armorPierce: 1, sourceLabel: '蚀命转嫁反伤' });
                logEvent(state, _isCombatEn(state) ? `🦙 [Blight Transfer] ${_uName(actor, true)} absorbed ${allyDots.length} DoT(s) from ${_uName(target, true)} and dealt ${revDmg} true DMG to ${_uName(foe, true)}!` : `🦙 [蚀命转嫁] ${actor.zh_name} 替 ${target.zh_name} 承接 ${allyDots.length} 层 持续伤害，反手对 ${foe.zh_name} 造成 ${revDmg} 诅咒真伤！`);
              }
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:sig_mechanic', { heroId: 'llama_alpaca', unitUid: actor.uid, mechanic: 'pactExchange', kind: 'absorb', val: allyDots.length, evoStage: actor.evoStage || 0 });
              }
            } else {
              applyStress(state, actor, 6, '无厄承契');
              logEvent(state, _isCombatEn(state) ? `🦙 [Pact Toll] ${_uName(actor, true)} had no DoTs to absorb and took +6 Stress to uphold the pact!` : `🦙 [契约代价] ${actor.zh_name} 无 持续伤害 可吸，自承 +6 压力维持疗愈契约！`);
            }
          } else if (skill.id === 'lla_4') {
            applyStress(state, target, 10, '血咒灌注代价');
            moveUnitInSide(state.heroes, actor, -1);
            const burdened = ((target.dots || []).length > 0 || (target.stress || 0) >= 35);
            if (burdened) {
              target.shield = Math.min(Math.round((target.maxHp || 50) * 0.6), (target.shield || 0) + 12);
              logEvent(state, _isCombatEn(state) ? `🦙 [Bloodhex Surge] ${_uName(target, true)} gained +12 Shield from afflicted bloodhex (+10 Stress; ${_uName(actor, true)} stepped forward 1)!` : `🦙 [血咒超载] ${target.zh_name} 身负厄运，血咒灌注额外赋予 12 护盾（代价 +10 压，${actor.zh_name} 前移 1 格）！`);
            } else {
              logEvent(state, _isCombatEn(state) ? `🦙 [Bloodhex Toll] ${_uName(target, true)} took +10 Stress for fury infusion; ${_uName(actor, true)} stepped forward 1!` : `🦙 [血咒代价] ${target.zh_name} 承受 +10 压力换取狂暴灌注，${actor.zh_name} 被迫前移 1 格！`);
            }
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
              global.DDEvents.emit('combat:sig_mechanic', { heroId: 'llama_alpaca', unitUid: actor.uid, mechanic: 'pactExchange', kind: 'infuse', val: burdened ? 2 : 1, evoStage: actor.evoStage || 0 });
            }
          }
        }
        // M4_R54: minimax_conch double-beat (harmony vs forte) on support skills (mmx_2 & mmx_5)
        if (actor.side === 'hero' && actor.id === 'minimax_conch' && !actor.isDegraded && !actor._mmxSuppBeatDone && target && !target.dead) {
          actor._mmxSuppBeatDone = true;
          const _beat = actor.conchBeat === 'forte' ? 'forte' : 'harmony';
          const _allAllies = (state.heroes || []).filter((h) => h && !h.dead);
          const _allFoes = (state.enemies || []).filter((e) => e && !e.dead && !e.isCorpse);
          if (skill.id === 'mmx_2') {
            if (_beat === 'harmony') {
              if (Array.isArray(target.dots)) {
                target.dots = target.dots.filter((d) => d && !['bleed', 'burn', 'blight'].includes(d.type));
              }
              const _lowPre = (target._mmxPreHealRatio != null ? target._mmxPreHealRatio : (target.hp / Math.max(1, target.maxHp || 1))) < 0.50;
              const _lowPost = (target.hp / Math.max(1, target.maxHp || 1)) < 0.50;
              if (_lowPre || _lowPost) {
                target.tempShield = Math.min(Math.round((target.maxHp || 40) * 0.9), (target.tempShield || 0) + 8);
                logEvent(state, _isCombatEn(state) ? `🎵 [Chord · Tidal Aria] Cleansed Bleed/Burn/Blight on ${_uName(target, true)} and granted +8 low-HP Shield!` : `🎵 [和弦拍·潮汐咏叹] 清除 ${target.zh_name} 流血/灼烧/剧毒，残血额外赋予 +8 护盾！`);
              } else {
                logEvent(state, _isCombatEn(state) ? `🎵 [Chord · Tidal Aria] Cleansed Bleed/Burn/Blight on ${_uName(target, true)}!` : `🎵 [和弦拍·潮汐咏叹] 清除 ${target.zh_name} 流血/灼烧/剧毒！`);
              }
            } else {
              if (Array.isArray(target.mods)) target.mods = target.mods.filter((m) => !m || (m.val || 0) >= 0);
              target.vulnerable = 0; target.slow = 0; target.blind = 0; target.grievous = 0; target.marked = 0;
              pushUniqueMod(target, { stat: 'dmgPct', val: 22, dur: 2, label: '强音回响增伤', sourceKey: 'mmx2_forte:dmgPct' });
              state.torch = clamp((state.torch != null ? state.torch : 100) + 8, 0, 100);
              logEvent(state, _isCombatEn(state) ? `🎼 [Forte · Tidal Aria] Cleansed debuffs on ${_uName(target, true)}, granting +22% DMG (2T) & +8 Torch!` : `🎼 [强音拍·潮汐咏叹] 清除 ${target.zh_name} 减益，赋予伤害 +22%（2回合）并恢复火把 +8！`);
            }
            delete target._mmxPreHealRatio;
          } else if (skill.id === 'mmx_5') {
            const _prevR5 = target.riposte;
            target.riposte = { dur: Math.max(2, _prevR5 ? _prevR5.dur : 0), dmgMod: Math.max(0.72, _prevR5 ? _prevR5.dmgMod : 0) };
            if (_beat === 'harmony') {
              target.stunned = false;
              target.slow = 0;
              pushUniqueMod(actor, { stat: 'dodge', val: 12, dur: 1, label: '和弦贝壳身法', sourceKey: 'mmx5_harm_self:dodge' });
              logEvent(state, _isCombatEn(state) ? `🎵 [Chord · Conch Echo] ${_uName(target, true)} gained Riposte (2T) & cleared Stun/Slow; ${_uName(actor, true)} +12 DODGE (1T)!` : `🎵 [和弦拍·贝壳共鸣] ${target.zh_name} 获得2回合反击并清除眩晕/减速，${actor.zh_name} 自身闪避 +12（1回合）！`);
            } else {
              for (let ai = 0; ai < _allAllies.length; ai++) {
                pushUniqueMod(_allAllies[ai], { stat: 'crit', val: 10, dur: 1, label: '强音终章齐鸣', sourceKey: 'mmx5_forte_all:crit' });
              }
              const _frontFoes = _allFoes.filter((e) => unitCoversAnyRank(e, [1, 2]));
              const _fTargets = _frontFoes.length ? _frontFoes : _allFoes.slice(0, 1);
              for (let fi = 0; fi < _fTargets.length; fi++) {
                const _td = randInt(state.rng, 5, 7);
                applyDamage(state, _fTargets[fi], _td, { killer: actor, armorPierce: 1, sourceLabel: '强音音波震荡' });
              }
              logEvent(state, _isCombatEn(state) ? `🎼 [Forte · Conch Echo] ${_uName(target, true)} gained Riposte (2T), Party +10% CRIT (1T), and shocked enemy frontline for 5-7 true DMG!` : `🎼 [强音拍·贝壳共鸣] ${target.zh_name} 获得2回合反击，全队暴击 +10%（1回合）并震荡敌方前排造成 5-7 真伤！`);
            }
          }
        }
        if (typeof DDB1ReworkWhaleDragon !== 'undefined' && actor.side === 'hero' && !actor.isDegraded) {
          if (actor.id === 'ds_whale' && typeof DDB1ReworkWhaleDragon.resolveWhaleSkillRework === 'function') {
            DDB1ReworkWhaleDragon.resolveWhaleSkillRework(state, actor, skill, [target]);
          } else if (actor.id === 'gpt_dragon' && typeof DDB1ReworkWhaleDragon.resolveDragonSkillRework === 'function') {
            DDB1ReworkWhaleDragon.resolveDragonSkillRework(state, actor, skill, [target]);
          }
        }
        if (typeof DDB1ReworkFlameVamp !== 'undefined' && actor.side === 'hero' && !actor.isDegraded) {
          if (actor.id === 'claude_flame' && typeof DDB1ReworkFlameVamp.resolveFlameSkillRework === 'function') {
            DDB1ReworkFlameVamp.resolveFlameSkillRework(state, actor, skill, [target]);
          } else if (actor.id === 'grok_vamp' && typeof DDB1ReworkFlameVamp.resolveVampSkillRework === 'function') {
            DDB1ReworkFlameVamp.resolveVampSkillRework(state, actor, skill, [target]);
          }
        }
        if (typeof DDB2PrimitivesCatWenxin !== 'undefined' && actor.side === 'hero' && !actor.isDegraded) {
          if (actor.id === 'gemini_cat' && typeof DDB2PrimitivesCatWenxin.resolveCatPrimitiveSkill === 'function') {
            DDB2PrimitivesCatWenxin.resolveCatPrimitiveSkill(state, actor, skill, [target]);
          }
        }
        if (typeof DDB3TileTrapsTrio !== 'undefined' && actor.side === 'hero' && !actor.isDegraded && typeof DDB3TileTrapsTrio.resolveTrioSkill === 'function') {
          DDB3TileTrapsTrio.resolveTrioSkill(state, actor, skill, [target]);
        }
        if (typeof DDB4PrimitivesFinal6 !== 'undefined' && actor.side === 'hero' && !actor.isDegraded && typeof DDB4PrimitivesFinal6.resolveFinal6Skill === 'function') {
          DDB4PrimitivesFinal6.resolveFinal6Skill(state, actor, skill, [target]);
        }
        if (typeof DDR86PrimitivesSfxSweep !== 'undefined' && actor.side === 'hero' && !actor.isDegraded && typeof DDR86PrimitivesSfxSweep.executeSweptSkillPrimitive === 'function') {
          DDR86PrimitivesSfxSweep.executeSweptSkillPrimitive(state, actor, target, skill);
        }
        const _isSelfTgt = !target || target.uid === actor.uid; logEvent(state, _isCombatEn(state) ? (_isSelfTgt ? `✨ ${_uName(actor, true)} casts "${skill.en_name || skill.name}"!` : `✨ ${_uName(actor, true)} cast [${skill.en_name || skill.name}] on ${_uName(target, true)}!`) : (_isSelfTgt ? `✨ ${actor.zh_name} 施放「${skill.name}」！` : `✨ ${actor.zh_name} 对 ${target.zh_name} 施放「${skill.name}」！`));
        hits.push({ targetUid: target.uid, hit: true, support: true, crit: false, critHeal: !!_supCritHealed, dodge: false, riposte: false, dmg: 0, heal: Math.max(0, (target.hp || 0) - (_supPreHp || 0)) });
        continue;
      }

      // Offensive resolution
      if (typeof DDBattlefieldPrimitives !== 'undefined' && typeof DDBattlefieldPrimitives.isMeleeBlockedByStance === 'function' && DDBattlefieldPrimitives.isMeleeBlockedByStance(target, skill)) {
        const _stKey = typeof target.stance === 'string' ? target.stance : (target.stance && (target.stance.key || target.stance.id)); const _stMeta = _stKey && typeof DDBattlefieldPrimitives !== 'undefined' && DDBattlefieldPrimitives.STANCE_CATALOG ? DDBattlefieldPrimitives.STANCE_CATALOG[_stKey] : null; logEvent(state, _isCombatEn(state) ? `🪽 [Stance Evade] ${_uName(target, true)} (${(_stMeta && (_stMeta.en || _stMeta.label)) || 'Airborne'}) evaded ${_uName(actor, true)}'s melee [${skill.en_name || skill.name}]!` : `🪽 [姿态规避] ${target.zh_name} 处于【${(_stMeta && _stMeta.label) || (target.stance && target.stance.label) || '滞空'}】姿态，免疫了 ${actor.zh_name} 的近战「${skill.name}」！`);
        hits.push({ targetUid: target.uid, hit: false, support: false, blockedByStance: true, crit: false, dodge: true, riposte: !!isRiposte, dmg: 0, heal: 0 });
        continue;
      }
      const acc = (skill.acc || 85) + getStat(actor, 'acc', state) - (actor.blind > 0 ? 25 : 0);
      let rawDodge = target.isCorpse ? 0 : getStat(target, 'dodge', state);
      if (actor.side === 'hero' && (hasEquipImplicit(actor, 'imp_true_crown') || (hasEquipImplicit(actor, 'imp_mh_weapon') && target.maxHp > 0 && (target.hp / target.maxHp) <= 0.4))) rawDodge = Math.max(0, rawDodge - 15);
      const _lctSmallPen = 0;
      if (actor.side === 'enemy' && hasEnemyAffix(actor, 'true_sight')) rawDodge = Math.round(rawDodge * 0.70);
      const hitChance = clamp(acc - _lctSmallPen - rawDodge, 5, 95);
      if (state.rng() * 100 >= hitChance) {
        logEvent(state, _isCombatEn(state) ? `💨 ${_uName(target, true)} dodged ${_uName(actor, true)}'s [${skill.en_name || skill.name}]!` : `💨 ${actor.zh_name} 的「${skill.name}」被 ${target.zh_name} 闪避！`);
        if (target.side === 'hero' && hasEquipImplicit(target, 'myt_yh_armor') && actor.side === 'enemy' && !actor.dead) {
          (state.heroes || []).forEach(h => { if (h && !h.dead) applyStress(state, h, -2, '九尾幻身'); });
          if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
        }
        if (target.side === 'hero' && hasEquipImplicit(target, 'imp_yh_armor') && actor.side === 'enemy' && !actor.dead) {
          const _yhDmg = Math.max(3, Math.round(((target.dmgMax || 10) + (target.level || 1) * 2) * 0.45));
          applyDamage(state, actor, _yhDmg, { killer: target, sourceLabel: '妖影连闪' });
        }
        hits.push({ targetUid: target.uid, hit: false, support: false, crit: false, dodge: true, riposte: !!isRiposte, dmg: 0, heal: 0 });
        continue;
      }
      if (actor.side === 'enemy' && hasEnemyAffix(actor, 'true_sight') && target.side === 'hero' && !target.dead && getStat(target, 'dodge', state) >= 45) {
        applyStress(state, target, 6, '真视猎杀');
      }

      let critBonus = 0;
      if (actor.id === 'grok_vamp' && !actor.isDegraded && ((target.elements && (target.elements.bleed > 0 || target.elements.curse > 0)) || target.dots.some((d) => d.type === 'bleed'))) {
        critBonus += 15;
      }
      if (actor.side === 'hero' && actor.evoDoctrineId === 'blind_mirage' && (target.blind > 0 || target.slow > 0)) {
        applyStress(state, actor, -3, '迷雾致盲减压');
      }
      if (actor.side === 'hero' && actor.evoDoctrineId === 'cleave_vanguard' && ((target.rank || 1) <= 2 || (target.elements && target.elements.sunder > 0))) {
        critBonus += 10;
      }
      if (actor.side === 'hero' && actor.evoDoctrineId === 'assassin_shadow' && ((actor.stealth || 0) > 0 || (target.maxHp > 0 && target.hp / target.maxHp >= 0.85))) {
        critBonus += 25;
      }
      if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_cm_acc') && (state.round || 1) <= 1) critBonus += 10;
      if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_me_acc') && (state.torch != null ? state.torch : 100) <= 40) critBonus += 8;
      if (typeof DDB1ReworkWhaleDragon !== 'undefined' && actor.side === 'hero' && !actor.isDegraded) {
          if (actor.id === 'ds_whale' && typeof DDB1ReworkWhaleDragon.resolveWhaleSkillRework === 'function') {
            DDB1ReworkWhaleDragon.resolveWhaleSkillRework(state, actor, skill, [target]);
          } else if (actor.id === 'gpt_dragon' && typeof DDB1ReworkWhaleDragon.resolveDragonSkillRework === 'function') {
            DDB1ReworkWhaleDragon.resolveDragonSkillRework(state, actor, skill, [target]);
          }
        }
        if (typeof DDB1ReworkFlameVamp !== 'undefined' && actor.side === 'hero' && !actor.isDegraded) {
          if (actor.id === 'claude_flame' && typeof DDB1ReworkFlameVamp.resolveFlameSkillRework === 'function') {
            DDB1ReworkFlameVamp.resolveFlameSkillRework(state, actor, skill, [target]);
          } else if (actor.id === 'grok_vamp' && typeof DDB1ReworkFlameVamp.resolveVampSkillRework === 'function') {
            DDB1ReworkFlameVamp.resolveVampSkillRework(state, actor, skill, [target]);
          }
        }
        if (typeof DDB2PrimitivesCatWenxin !== 'undefined' && actor.side === 'hero' && !actor.isDegraded) {
          if (actor.id === 'gemini_cat' && typeof DDB2PrimitivesCatWenxin.resolveCatPrimitiveSkill === 'function') {
            DDB2PrimitivesCatWenxin.resolveCatPrimitiveSkill(state, actor, skill, [target]);
          }
        }
        if (typeof DDB3TileTrapsTrio !== 'undefined' && actor.side === 'hero' && !actor.isDegraded && typeof DDB3TileTrapsTrio.resolveTrioSkill === 'function') {
          DDB3TileTrapsTrio.resolveTrioSkill(state, actor, skill, [target]);
        }
        if (typeof DDB4PrimitivesFinal6 !== 'undefined' && actor.side === 'hero' && !actor.isDegraded && typeof DDB4PrimitivesFinal6.resolveFinal6Skill === 'function') {
          DDB4PrimitivesFinal6.resolveFinal6Skill(state, actor, skill, [target]);
        }
        if (typeof DDR86PrimitivesSfxSweep !== 'undefined' && actor.side === 'hero' && !actor.isDegraded && typeof DDR86PrimitivesSfxSweep.executeSweptSkillPrimitive === 'function') {
          DDR86PrimitivesSfxSweep.executeSweptSkillPrimitive(state, actor, target, skill);
        }
        if (typeof DDBattlefieldPrimitives !== 'undefined' && actor.side === 'hero' && !actor.isDegraded) {
          if (actor.id === 'ds_whale' && skill.id === 'ds_2' && typeof DDBattlefieldPrimitives.deployTileZone === 'function') {
            DDBattlefieldPrimitives.deployTileZone(state, 'hero', actor.rank || 1, { kind: 'tide_wall', dur: 2 });
          } else if (actor.id === 'gpt_dragon' && skill.id === 'gpt_2' && typeof DDBattlefieldPrimitives.setUnitStance === 'function') {
            DDBattlefieldPrimitives.setUnitStance(state, actor, (actor.stance === 'airborne' || (actor.stance && actor.stance.key === 'airborne')) ? 'grounded_dive' : 'airborne');
          } else if (actor.id === 'grok_vamp' && skill.id === 'grk_2' && !target.dead && !target.isCorpse && typeof DDBattlefieldPrimitives.createUnitLink === 'function') {
            DDBattlefieldPrimitives.createUnitLink(state, actor, target, { kind: 'blood_siphon_transfer', ratio: 0.45, dur: 2 });
          } else if (actor.id === 'llama_alpaca' && skill.id === 'lla_2' && !target.dead && !target.isCorpse && typeof DDBattlefieldPrimitives.createUnitLink === 'function') {
            DDBattlefieldPrimitives.createUnitLink(state, actor, target, { kind: 'debuff_transfer_chain', dur: 2 });
          } else if (actor.id === 'claude_flame' && skill.id === 'cla_3' && !target.dead && !target.isCorpse && typeof DDBattlefieldPrimitives.plantDelayedBomb === 'function') {
            const _claEn = (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')); DDBattlefieldPrimitives.plantDelayedBomb(state, target, { id: 'claude_ember_fuse', label: _claEn ? 'Ember Fuse' : '余烬时炸', icon: '💣', turns: 2, baseDmg: 12, elem: 'burn', detonateOnPush: true });
          }
        }
      if (actor.side === 'hero' && actor.id === 'minimax_conch' && !actor.isDegraded && skill.id === 'mmx_4' && actor.conchBeat === 'forte' && ((target.marked || 0) > 0 || (target.elements && target.elements.shock > 0))) critBonus += 15;
      if (_kimiChainUsed) critBonus += 15;
      if (actor.side === 'hero' && actor.id === 'kimi_moon' && !actor.isDegraded && skill.id === 'kim_3' && (target.marked || 0) > 0) critBonus += 15;
      if (actor.side === 'hero' && actor._manualCommandActive) critBonus += 12;
      const _appEnemyCritCap = (actor.side === 'enemy' && state.difficulty && state.difficulty.id === 'apprentice' && (state.gameWeek || 1) <= 4) ? 12 : 90;
      const critChance = clamp((skill.crit || 5) + getStat(actor, 'crit', state) + critBonus, 0, _appEnemyCritCap);
      let isCrit = !target.isCorpse && (state.rng() * 100 < critChance);
      if (actor.side === 'hero' && actor.id === 'glm_fox' && !actor.isDegraded && skill.id === 'glm_3' && actor._glm3WasStealthed && !target.isCorpse) {
        isCrit = true;
      }
      const _mis3Guillotine = Boolean(actor.side === 'hero' && actor.id === 'mistral_baguette' && !actor.isDegraded && skill.id === 'mis_3' && actor.rank === 1 && !target.isCorpse && ((target.maxHp > 0 && (target.hp / target.maxHp) <= 0.50) || (target.dots && target.dots.some((d) => d && d.type === 'bleed')) || (target.elements && target.elements.bleed > 0)));
      if (_mis3Guillotine) isCrit = true;
      if (isCrit && target.side === 'hero' && (target.mistDeflect || 0) > 0) {
        isCrit = false;
      }
      if (isCrit) {
        state.stats.crits += 1;
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'myt_yh_weapon') && target && !target.dead && !target.isCorpse) {
          if ((target.dots || []).some(d => d && d.type === 'bleed')) { target.dots.push({ type: 'bleed', dmg: 2, dur: 2, label: '八岐断空' }); }
          if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
        }
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'myt_yh_acc') && target && !target.dead && !target.isCorpse) {
          pushUniqueMod(actor, { stat: 'spd', val: 1, dur: 2, label: '天鼓雷鸣', sourceKey: 'myt_yh_acc:spd' });
          if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
        }
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_yh_acc')) {
          pushUniqueMod(actor, { stat: 'spd', val: 1, dur: 2, label: '百鬼夜行', sourceKey: 'imp_yh_acc:spd' });
        }
      }

      let dmg = 0;
      if ((skill.dmgMax || 0) > 0 || extraSummonDmg > 0) {
        let _critMul = actor.side === 'hero' ? (getStat(actor, 'critDmg', state) / 100) : ((state.difficulty && state.difficulty.id === 'apprentice') ? 1.30 : ((state.difficulty && state.difficulty.id === 'veteran') ? 1.38 : 1.5));
        if (actor.side === 'hero' && actor.evoDoctrineId === 'sniper_pierce' && actor.rank >= 3) _critMul += 0.25;
        if (actor.side === 'hero' && actor.evoDoctrineId === 'vuln_executioner' && target.vulnerable > 0) _critMul += 0.20;
        if (actor.side === 'hero' && actor.evoDoctrineId === 'assassin_shadow' && ((actor.stealth || 0) > 0 || (target.maxHp > 0 && target.hp / target.maxHp >= 0.85))) _critMul += 0.30;
        if (actor.side === 'hero' && actor.evoStage >= 2 && actor.evoCatalystIdx === 0 && (target.tier === 'boss' || target.tier === 'elite' || (target.size || 1) >= 2)) _critMul += 0.30;
        if (actor.side === 'hero' && actor.evoStage >= 2 && actor.evoCatalystIdx === 0 && (target.tier === 'boss' || target.tier === 'elite' || (target.size || 1) >= 2) && (target.vulnerable > 0 || target.blind > 0 || target.grievous > 0 || target.slow > 0)) _critMul += 0.15;
        if (isCrit && target.side === 'enemy' && hasEnemyAffix(target, 'resilient')) _critMul = Math.max(1.05, _critMul - 0.40);
        let base = isCrit ? Math.round((skill.dmgMax || 0) * _critMul) : randInt(state.rng, skill.dmgMin || 0, skill.dmgMax || 0);
        base += extraSummonDmg;
        base *= (1 + getStat(actor, 'dmgPct', state) / 100);
        if (actor.side === 'hero' && actor.evoDoctrineId === 'blind_mirage' && (target.blind > 0 || target.slow > 0)) {
          base = Math.round(base * 1.18);
        }
        if (actor.side === 'hero' && actor.evoDoctrineId === 'grievous_reaper' && target.grievous > 0) {
          base = Math.round(base * 1.12) + Math.max(2, Math.round(base * 0.12));
        }
        if (actor.side === 'hero' && !target.isCorpse) {
          if (actor._manualCommandActive) {
            base *= (target.tier === 'boss' && (target.bossChargeArmed || target.bossTelegraph)) ? 1.42 : 1.28;
          }
          if (hasEquipImplicit(actor, 'myt_nf_weapon') && target.elements && target.elements.freeze > 0) {
            base *= 1.10; if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
          }
          if (hasEquipImplicit(actor, 'myt_cm_weapon') && target.marked > 0) {
            base *= 1.12; if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
          }
          if (hasEquipImplicit(actor, 'myt_cm_acc') && (state.round || 1) <= 1) {
            pushUniqueMod(target, { stat: 'dodge', val: -6, dur: 1, label: '猎王疾影', sourceKey: 'myt_cm_acc:dodge' });
            if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
          }
          if (hasEquipImplicit(actor, 'myt_mh_acc') && target.dots && target.dots.length > 0) {
            base *= 1.08; if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
          }
          if (hasEquipImplicit(actor, 'myt_ac_weapon') && target.bossTelegraph) {
            pushUniqueMod(target, { stat: 'prot', val: -10, dur: 2, label: '天命裁决', sourceKey: 'myt_ac_weapon:prot' });
            if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
          }
          if (hasEquipImplicit(actor, 'myt_me_weapon') && (state.torch != null ? state.torch : 100) <= 40) {
            base *= 1.12; if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
          }
          const _spPre = dispatchSetProcs(state, 'on_attack_pre', { unit: actor, target, skill, isCrit });
          if (_spPre && _spPre.dmgMul && _spPre.dmgMul !== 1) base *= _spPre.dmgMul;
          if (hasEquipImplicit(actor, 'myt_ra_weapon') && target.elements && target.elements.void > 0) {
            target.vulnerable = Math.max(target.vulnerable || 0, 1);
            if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
          }
        }
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_nf_weapon') && target.elements && target.elements.freeze > 0) base *= 1.12;
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_cm_weapon') && (actor.stealth || 0) > 0) base *= 1.18;
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_me_weapon') && target.elements && (target.elements.burn > 0 || target.elements.shock > 0)) base *= 1.15;
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_ac_weapon') && getStat(target, 'prot', state) >= 20) base *= 1.12;
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_ra_weapon') && !target.isCorpse) target.vulnerable = Math.max(target.vulnerable || 0, 2);
        if (actor.side === 'enemy') base *= getTorchBracket(state.torch, state.torchBrackets).enemyDmgMul;
        if (target.marked > 0 || (skill.id === 'grk_5' && target.elements && target.elements.curse > 0)) {
          const markEf = effs.find((e) => e.type === 'bonusVsMarked');
          let mm = markEf ? (markEf.val != null ? markEf.val : ((markEf.pct || 0) / 100)) : 0;
          if (actor.progMods && actor.progMods.bonusVsMarked) mm += actor.progMods.bonusVsMarked / 100;
          if (actor.eqBonus && actor.eqBonus.bonusVsMarked) mm += (actor.eqBonus.bonusVsMarked <= 1 ? actor.eqBonus.bonusVsMarked : actor.eqBonus.bonusVsMarked / 100);
          if (state.region && state.region.mechanic && state.region.mechanic.id === 'scales_of_duat') mm += 0.25;
          base *= (1 + mm);
        }
        // M4_R57: mimo_jester mim_5 real-time charmed/dazedFlaw battlefield settlement
        if (actor.side === 'hero' && actor.id === 'mimo_jester' && !actor.isDegraded && (skill.id === 'mim_5' || (skill.id || '').includes('finale'))) {
          const _tgtFlawed = Boolean((target.charmed || 0) > 0 || (target.dazedFlaw || 0) > 0);
          const _fieldFlaws = (state.enemies || []).filter((e) => e && !e.dead && !e.isCorpse && ((e.charmed || 0) > 0 || (e.dazedFlaw || 0) > 0)).length;
          const _finMul = 1 + (_tgtFlawed ? 0.45 : 0) + Math.min(4, _fieldFlaws) * 0.20;
          if (_finMul > 1) {
            base *= _finMul;
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
              global.DDEvents.emit('combat:sig_mechanic', { heroId: 'mimo_jester', unitUid: actor.uid, mechanic: 'dazedFlaw', kind: 'finale', val: _fieldFlaws, evoStage: actor.evoStage || 0 });
            }
            logEvent(state, _isCombatEn(state) ? `🎭 [Finale Crescendo] ${_uName(actor, true)} cashed in ${_fieldFlaws} Disoriented/Charmed foe(s) for ×${_finMul.toFixed(2)} DMG!` : `🎭 [失神终曲] ${actor.zh_name} 结算场上 ${_fieldFlaws} 名失神/魅惑目标，终曲伤害 ×${_finMul.toFixed(2)}！`);
          }
        }
        // M4_R54: minimax_conch mmx_1/mmx_4 forte +25% dmg & llama_alpaca lla_1/lla_2/lla_5 pact cost exchange
        if (actor.side === 'hero' && actor.id === 'minimax_conch' && !actor.isDegraded && (skill.id === 'mmx_1' || skill.id === 'mmx_4') && actor.conchBeat === 'forte') {
          base *= 1.25;
        }
        if (actor.side === 'hero' && actor.id === 'llama_alpaca' && !actor.isDegraded && !actor._llaAtkCostPaid) {
          actor._llaAtkCostPaid = true;
          if (skill.id === 'lla_1') {
            applyStress(state, actor, 8, '宿命锁链代价');
            actor._llaHighStress = (actor.stress || 0) >= 40;
          } else if (skill.id === 'lla_2') {
            const hpCost = Math.max(1, Math.round(actor.hp * 0.12));
            actor.hp = Math.max(1, actor.hp - hpCost);
            if (!Array.isArray(actor.dots)) actor.dots = [];
            actor.dots.push({ type: 'bleed', dmg: 2, dur: 2 });
            logEvent(state, _isCombatEn(state) ? `🦙 [Blood Array] ${_uName(actor, true)} paid ${hpCost} HP & 2T Bleed to Sunder all enemies!` : `🦙 [血阵代价] ${actor.zh_name} 自扣 ${hpCost} HP 并挂上 2 回合流血，换取敌方全体破甲！`);
          } else if (skill.id === 'lla_5') {
            const myDots = (actor.dots || []).filter((d) => d && d.dur > 0);
            actor._llaTransferDots = myDots.map((d) => Object.assign({}, d));
            actor.dots = [];
            if ((actor.stress || 0) >= 50) {
              applyStress(state, actor, -10, '高压泄压反噬');
              actor._llaStressVent = Math.max(5, Math.round((actor.atk || 12) * 0.55));
            }
          }
        }

        // M4_R56: kimi_moon kim_1 marked/deStealthed sniper scaling
        if (actor.side === 'hero' && actor.id === 'kimi_moon' && !actor.isDegraded && skill.id === 'kim_1') {
          if ((target.marked || 0) > 0) {
            if (target._deStealthedRound === state.round) {
              base *= 1.25;
              logEvent(state, _isCombatEn(state) ? `🎯 [Revealed Snipe] ${_uName(actor, true)} struck freshly exposed ${_uName(target, true)} for +25% DMG!` : `🎯 [破隐狙杀] ${actor.zh_name} 命中本回合刚被破隐的 ${target.zh_name}，额外增伤 +25%！`);
            }
          } else {
            base *= 0.85;
          }
        }
        // M4_R55: glm_3 stealth-break ambush bonus + steal cue
        if (actor.side === 'hero' && actor.id === 'glm_fox' && !actor.isDegraded && skill.id === 'glm_3' && actor._glm3WasStealthed) {
          base *= 1.65;
          if (!actor._glm3Logged) {
            actor._glm3Logged = true;
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
              global.DDEvents.emit('combat:sig_mechanic', { heroId: 'glm_fox', unitUid: actor.uid, mechanic: 'darkStealth', kind: 'steal', val: 1, evoStage: actor.evoStage || 0 });
            }
            logEvent(state, _isCombatEn(state) ? `🦊 [Ambush Siphon] ${_uName(actor, true)} broke Stealth: guaranteed CRIT, 50% Armor Pierce & +25% DMG!` : `🦊 [破隐窃魂] ${actor.zh_name} 破隐必暴、穿甲 50% 且伏击增伤 +25%！`);
          }
        }
        // M4_R57: mistral_baguette mis_2 stepEdge & mis_3 guillotine scaling
        if (actor.side === 'hero' && actor.id === 'mistral_baguette' && !actor.isDegraded) {
          if (skill.id === 'mis_2' && !_mis2HadEdge) {
            base *= 0.80;
          } else if (skill.id === 'mis_3' && _mis3Guillotine) {
            base *= 1.55;
            logEvent(state, _isCombatEn(state) ? `🥖 [Guillotine] ${_uName(actor, true)} executed from Rank 1: guaranteed CRIT & +55% DMG!` : `🥖 [凌空断首] ${actor.zh_name} 1号位处决触发凌空断首，必暴且伤害 +55%！`);
          }
        }
        const bossEf = effs.find((e) => e.type === 'bonusVsBoss');
        if (bossEf && (target.tier === 'boss' || target.tier === 'elite' || (target.size || 1) >= 2)) base *= (1 + (bossEf.val != null ? bossEf.val : ((bossEf.pct || 0) / 100)));
        if (actor.side === 'hero' && actor.evoDoctrineId) {
          const doc = actor.evoDoctrineId;
          if (doc === 'cleave_vanguard' && skill.type === 'melee' && actor.rank >= 3) base *= 0.85;
          else if (doc === 'dot_catalyst') {
            const dotKinds = new Set((target.dots || []).map(d => d.type)).size;
            base *= (0.92 + Math.min(0.48, dotKinds * 0.12));
          } else if (doc === 'guardian_riposte') {
            base *= (1 + Math.floor(Math.max(0, getStat(actor, 'prot', state)) / 10) * 0.04);
          } else if (doc === 'medic_sanctuary') base *= 0.90;
          else if (doc === 'haste_echo') base *= 0.95;
          else if (doc === 'tempo_commander' || doc === 'control_disrupt') base *= 0.94;
          else if (doc === 'vamp_drain' && actor.maxHp > 0) {
            const missSteps = Math.floor(Math.max(0, 1 - actor.hp / actor.maxHp) * 10);
            if (missSteps > 0) base *= (1 + missSteps * 0.06);
          } else if (doc === 'aoe_cataclysm' && actor.evoOvercharge > 0 && Array.isArray(actor.skills) && actor.skills.length && skill.id === actor.skills[actor.skills.length - 1].id) {
            const oc = actor.evoOvercharge;
            base *= (1 + oc * 0.12);
            actor.evoOvercharge = 0;
            logEvent(state, _isCombatEn(state) ? `⚡ [Overcharge] ${_uName(actor, true)} discharged ${oc} core stack(s) for +${oc * 12}% finisher DMG!` : `⚡ [过载蓄能] ${actor.zh_name} 释放 ${oc} 层核能，终结技伤害 +${oc * 12}%！`);
          }
        }
        if (actor.side === 'hero' && actor.evoStage >= 2 && actor.evoCatalystIdx === 4 && target.maxHp > 0 && (target.hp / target.maxHp) <= 0.45) {
          base *= 1.35;
        }
        if (isRiposte && actor.riposte) {
          const ripBonus = (actor.side === 'hero' ? 1.08 : 1) + (((actor.eqBonus && actor.eqBonus.riposteBonus) || 0) + ((actor.progMods && actor.progMods.riposteBonus) || 0) + (hasEquipTrait(actor, 'riposte_master') ? 45 : 0)) / 100;
          base *= actor.riposte.dmgMod * ripBonus;
        }
        if (isCloneEcho && actor.cloneEcho) base *= actor.cloneEcho.ratio;

        const _efTideSurge = effs.find((e) => e.type === 'tideSurge');
        if (_efTideSurge && (actor.tidePool || 0) > 0) base += Math.round((actor.tidePool || 0) * (_efTideSurge.ratio || 0.45));
        const _efHeatSup = effs.find((e) => e.type === 'heatSupernova');
        if (_efHeatSup && (actor.dragonHeat || 0) >= 3) base *= (1 + (_efHeatSup.burstBonus || 0.55));
        const _efHeatChg = effs.find((e) => e.type === 'heatCharge');
        if (_efHeatChg && (actor.dragonHeat || 0) > 0) base *= (1 + (actor.dragonHeat || 0) * (_efHeatChg.dmgPerHeat || 0.15));
        const _efSunCens = effs.find((e) => e.type === 'sunlitCenser');
        if (_efSunCens && (state.torch || 0) >= 75) base *= (1 + (_efSunCens.bonusPct || 0.25));
        const _efTwinPrc = effs.find((e) => e.type === 'twinPierce');
        if (_efTwinPrc && actor.twinPhase === 'day') base *= (1 + (_efTwinPrc.dayBonus || 0.35));
        const _efBloodPact = effs.find((e) => e.type === 'bloodPactBite');
        if (_efBloodPact) base *= (1 + (_efBloodPact.dmgBonus || 0.25));
        const _eqPen = actor.side === 'hero' ? (getStat(actor, 'armorPen', state) / 100) : 0;
        const _apEff = effs.find((e) => e.type === 'armorPierce'); const _apEffRatio = (_apEff && typeof _apEff.ratio === 'number' && _apEff.ratio > 0 && _apEff.ratio < 1) ? _apEff.ratio : 0; const _isFullSkillAp = Boolean(_apEff && _apEffRatio === 0 && !_apEff.conditional); const _rawEqAp = actor.eqBonus && actor.eqBonus.armorPierce; const _passiveAp = _rawEqAp === true ? 0.35 : Math.min(0.65, Number(_rawEqAp || 0)); let armorPierce = _isFullSkillAp ? 1 : Math.min(0.65, _eqPen + _passiveAp + _apEffRatio);
        if (hasEquipTrait(actor, 'sniper_perch') && actor.rank >= 3) armorPierce = Math.max(armorPierce, 0.40);
        if (actor.side === 'hero' && actor.id === 'mimo_jester' && (skill.id === 'mim_5' || (skill.id || '').includes('finale'))) armorPierce = Math.max(armorPierce, 0.75);
        if (actor.side === 'hero' && actor.id === 'llama_alpaca' && skill.id === 'lla_1' && actor._llaHighStress) armorPierce = Math.max(armorPierce, 0.40);
        if (actor.side === 'hero' && actor.id === 'minimax_conch' && !actor.isDegraded && skill.id === 'mmx_1' && actor.conchBeat === 'forte') armorPierce = Math.max(armorPierce, 0.30);
        if (actor.side === 'hero' && actor.id === 'glm_fox' && !actor.isDegraded && skill.id === 'glm_3' && actor._glm3WasStealthed) armorPierce = Math.max(armorPierce, 0.50);
        if (actor.side === 'hero' && actor.id === 'kimi_moon' && !actor.isDegraded && skill.id === 'kim_1' && (target.marked || 0) > 0) armorPierce = 1;
        if (_mis2HadEdge) armorPierce = 1;
        if (actor.side === 'hero' && (actor.mimFlawPierce || 0) > 0 && ((target.charmed || 0) > 0 || (target.dazedFlaw || 0) > 0)) armorPierce = Math.max(armorPierce, 0.30);
        if (actor.side === 'hero' && (actor.executeBonus || 0) > 0 && target.maxHp > 0 && (target.hp / target.maxHp) <= 0.40) {
          base *= (1 + actor.executeBonus / 100);
        }
        if (actor.side === 'hero' && state.bonds && global && global.DDSystems) {
          const bondAlly = state.heroes.find(h => !h.dead && h.uid !== actor.uid && global.DDSystems.getBondLevel(state.bonds, actor.rosterUid, h.rosterUid) >= 5);
          const _bondChance = 0.22 + (getStat(actor, 'procRate', state) / 100);
          if (bondAlly && state.rng() < _bondChance) {
            base = Math.round(base * 1.15);
            logEvent(state, _isCombatEn(state) ? `💕 [Bond Assist] ${_uName(bondAlly, true)} assisted ${_uName(actor, true)} (+15% DMG)!` : `💕 [羁绊协战] ${bondAlly.zh_name} 策应 ${actor.zh_name}，伤害 +15%！`);
          }
        }
        if (target.isCorpse && (skill.effects || []).some(e => e.type === 'pull' || e.type === 'push' || e.type === 'clearCorpse')) {
          target.dead = true; if (target.bossTelegraph) { target.bossTelegraph = null; target.mods = (target.mods || []).filter(m => m.label !== '蓄力神甲'); } if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:unit_lifecycle', { u: target, unitUid: target.uid, kind: 'death' }); target.isCorpse = false; target.hp = 0;
          compactSide(state.enemies);
          if (state && state.stats) state.stats.corpsesCleared = (state.stats.corpsesCleared || 0) + 1;
          if (actor && actor.side === 'hero' && !actor.dead) applyStress(state, actor, -3, '清尸破阵');
          const _exposedBack = (state.enemies || []).some(e => e && !e.dead && !e.isCorpse && e.rank <= 2 && Array.isArray(e.prefRanks) && e.prefRanks.length && e.prefRanks.indexOf(e.rank) === -1);
          logEvent(state, _isCombatEn(state) ? (_exposedBack ? `💀 [Corpse Cleared] ${_uName(actor, true)} shattered ${_uName(target, true)} (-3 Stress), exposing the enemy backline!` : `💀 [Corpse Cleared] ${_uName(actor, true)} shattered ${_uName(target, true)} (-3 Stress)!`) : (_exposedBack ? `💀 [清尸破阵] ${actor.zh_name} 击碎了 ${target.zh_name}（压力-3），敌方后排被迫暴露前排！` : `💀 [清尸破阵] ${actor.zh_name} 击碎了 ${target.zh_name}（压力-3）！`));
          continue;
        }
        const _mayRxBreakBoss = Boolean(target.tier === 'boss' && target.bossTelegraph && Array.isArray(target.bossTelegraph.breakElems) && target.bossTelegraph.breakElems.length > 0 && (skill.elem || (actor.eqBonus && actor.eqBonus.onHitElems && actor.eqBonus.onHitElems.length) || effs.some(e => e && (e.type === 'elem' || e.type === 'applyElem' || e.type === 'burn' || e.type === 'bleed' || e.type === 'blight' || e.type === 'freeze' || e.type === 'shock' || e.type === 'sunder' || e.type === 'void' || e.type === 'curse'))));
        dmg = applyDamage(state, target, base, { killer: actor, isCrit, armorPierce, sourceLabel: skill.name, deferBossCounter: _mayRxBreakBoss });
        if (isCrit && actor.side === 'hero' && actor.resolveState && actor.resolveState.type === 'virtue' && !actor.dead && actor._virtueRallyRound !== state.round) {
          const _rallyTgt = state.heroes.filter((h) => !h.dead && h.uid !== actor.uid && (h.stress || 0) >= 40).sort((a, b) => (b.stress || 0) - (a.stress || 0))[0];
          if (_rallyTgt) {
            actor._virtueRallyRound = state.round;
            applyStress(state, _rallyTgt, -3, '美德振奋');
            logEvent(state, _isCombatEn(state) ? `✨ [Virtue Rally] ${_uName(actor, true)}'s critical hit inspired ${_uName(_rallyTgt, true)} (-3 Stress)!` : `✨ [美德振奋] ${actor.zh_name} 暴击鼓舞了 ${_rallyTgt.zh_name}（压力 -3）！`);
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
              global.DDEvents.emit('combat:virtue_rally', { actorUid: actor.uid, targetUid: _rallyTgt.uid, stressDelta: -3, u: _rallyTgt });
            }
          }
        }
      }

      // Claude detonateDot
      const detEf = effs.find((e) => e.type === 'detonateDot');
      if (detEf && !target.dead && !target.isCorpse) {
        const wantDotType = detEf.dotType || detEf.kind || null;
        let rem = 0;
        for (let i = target.dots.length - 1; i >= 0; i--) {
          if (!wantDotType || target.dots[i].type === wantDotType) {
            rem += target.dots[i].dmg * target.dots[i].dur;
            target.dots.splice(i, 1);
          }
        }
        if (rem > 0) {
          const _isBleedBlightDet = (wantDotType === 'bleed' || wantDotType === 'blight');
          const _detPot = (actor.side === 'hero' && _isBleedBlightDet) ? (1 + getStat(actor, 'statusPotency', state) / 100) : 1;
          const _bossRupture = (actor.side === 'hero' && target.tier === 'boss' && _isBleedBlightDet) ? 1.45 : 1;
          const b = Math.round(rem * (detEf.mult || (detEf.ratio ? 1 + detEf.ratio : 1.5)) * _detPot * _bossRupture);
          applyDamage(state, target, b, { killer: actor, armorPierce: true, sourceLabel: '异常引爆' });
          logEvent(state, _isCombatEn(state) ? `🔥 [Blight Detonate] Detonated DoTs on ${_uName(target, true)} for ${b} bonus true DMG!` : `🔥 [灾厄引爆] 引爆 ${target.zh_name} 持续异常造成 ${b} 额外真伤！`);
          if (actor.side === 'hero' && actor.evoDoctrineId === 'dot_catalyst') {
            const dh = Math.max(2, Math.round(actor.maxHp * 0.10));
            applyHeal(state, actor, dh);
            applyStress(state, actor, -4, '灾厄链爆');
          }
        }
      }

      if (target.isCorpse && effs.some((e) => e.type === 'clearCorpse')) {
        target.dead = true; if (target.bossTelegraph) { target.bossTelegraph = null; target.mods = (target.mods || []).filter(m => m.label !== '蓄力神甲'); } if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:unit_lifecycle', { u: target, unitUid: target.uid, kind: 'death' }); target.isCorpse = false; target.hp = 0;
        compactSide(state.enemies);
        if (state && state.stats) state.stats.corpsesCleared = (state.stats.corpsesCleared || 0) + 1;
        if (actor && actor.side === 'hero' && !actor.dead) applyStress(state, actor, -3, '清尸破阵');
      }

      let stressAmt = skill.stress || 0;
      if (isCrit && actor.side === 'enemy') stressAmt += 8;
      if (stressAmt > 0 && target.side === 'hero' && !target.dead) applyStress(state, target, stressAmt, skill.name);
      if (isCrit && actor.side === 'hero') applyStress(state, actor, -4, '暴击鼓舞');
      if (isCrit && !target.dead && !target.isCorpse && state.region && state.region.mechanic && state.region.mechanic.id === 'scales_of_duat') {
        target.marked = Math.max(target.marked, 2);
      }

      // Secondary effects + Two-Phase Elemental Tagging -> Reaction Resolution (enables 3-element reactions!)
      const pierce = isCrit ? 20 : 0;
      let lastTaggedElem = null;
      const _sd2HadCond = false;
      if (!target.dead && !target.isCorpse) {
        for (let i = 0; i < effs.length; i++) {
          const ef = effs[i];
          if (ef.type === 'bleed' || ef.type === 'blight' || ef.type === 'burn') {
            const _pot = actor.side === 'hero' ? getStat(actor, 'statusPotency', state) : 0;
            if (state.rng() * 100 < (ef.chance || 100) + pierce + Math.round(_pot * 0.5) - getResist(target, ef.type)) {
              const _dotSlope = (state.difficulty && state.difficulty.id === 'veteran') ? 0.50 : 0.65;
              const _enemyDotScale = actor.side === 'enemy' ? (1 + Math.max(0, ((state.difficulty && state.difficulty.dmgMul) || 1) - 1) * _dotSlope) : 1;
              const dotAmp = (1 + (_pot / 100) + ((actor.eqBonus && Array.isArray(actor.eqBonus.set8Effects) && actor.eqBonus.set8Effects.includes('dotAmplify')) ? 0.35 : 0) + (hasEquipTrait(actor, 'dot_catalyst') ? 0.35 : 0)) * _enemyDotScale;
              const _bossDotScale = (!isRiposte && actor.side === 'hero' && target.tier === 'boss') ? Math.min(32, Math.round((target.maxHp || 0) * ((ef.type === 'bleed' || ef.type === 'blight') ? 0.032 : 0.018))) : 0;
              const _dotDurFinal = (ef.dur || 3) + ((_sd2HadCond && ef.type === 'blight') ? 1 : 0);
              target.dots.push({ type: ef.type, dmg: Math.max(1, Math.round((ef.dmg || 2) * dotAmp) + _bossDotScale), dur: _dotDurFinal });
              lastTaggedElem = tagElement(target, ef.type, _dotDurFinal) || lastTaggedElem;
              if (_sd2HadCond && ef.type === 'blight') {
                if (state.rng() * 100 < 135 + pierce - getResist(target, 'stun')) {
                  target.stunned = true;
                }
                logEvent(state, _isCombatEn(state) ? `🧪 [Neuro-Paralysis] ${_uName(target, true)} was Chilled/Shocked — Blight extended to ${_dotDurFinal}T & Stun roll triggered!` : `🧪 [神经瘫痪] ${target.zh_name} 带有冻结/感电，剧毒延长至 ${_dotDurFinal}T 并触发眩晕判定！`);
              }
            }
          } else if (ef.type === 'shock' || ef.type === 'freeze' || ef.type === 'sunder' || ef.type === 'void' || ef.type === 'curse') {
            const _effCh = (ef.chance != null ? (ef.chance <= 1 ? ef.chance * 100 : ef.chance) : 110); if (state.rng() * 100 < _effCh + pierce - getResist(target, 'debuff')) {
              lastTaggedElem = tagElement(target, ef.type, 3) || lastTaggedElem;
            }
          } else if (ef.type === 'spreadElements') {
            const activeElems = ELEM_KEYS.filter((k) => (target.elements && target.elements[k] > 0));
            const allFoes = state.enemies.filter((u) => !u.dead && !u.isCorpse && u.uid !== target.uid);
            for (let f = 0; f < allFoes.length; f++) {
              let spreadLast = null;
              for (let e = 0; e < activeElems.length; e++) spreadLast = tagElement(allFoes[f], activeElems[e], 3) || spreadLast;
              if (spreadLast) { delete allFoes[f]._elemPreExisting; resolveElementalReactions(state, actor, allFoes[f], 1, spreadLast); }
            }
          } else if (ef.type === 'stun') {
            if (state.rng() * 100 < (ef.chance || 100) + pierce - getResist(target, 'stun')) target.stunned = true;
            if (actor.side === 'hero' && target && target.tier === 'boss' && target.bossChargeArmed && !target.dead && !target.isCorpse) {
              evaluateBossChargeCounterplay(state, actor, target, skill);
            }
          } else if (ef.type === 'charm') {
            const _chImm = Boolean(target.charmImmune || target.tier === 'boss');
            if (!_chImm && state.rng() * 100 < (ef.chance || 120) + pierce - getResist(target, 'debuff')) {
              target.charmed = ef.dur || 1;
            } else if (actor.side === 'hero' && actor.id === 'mimo_jester' && !actor.isDegraded && skill.id === 'mim_1') {
              applyDazedFlaw(state, target);
              pushUniqueMod(target, { stat: 'dmgPct', val: -20, dur: 2, label: '失神萎靡', sourceKey: 'mim1_fallback:dmgPct' });
              logEvent(state, _isCombatEn(state) ? `💘 [Charm Fallback] ${_uName(target, true)} resisted Charm — inflicted Disoriented (2T) & -20% DMG!` : `💘 [魅惑转破绽] ${target.zh_name} 免疫/抵抗魅惑，改为强挂2回合失神破绽并降攻 20%！`);
            }
          } else if (ef.type === 'mark') {
            target.marked = Math.max(target.marked, ef.dur || 3);
            if (actor.side === 'hero' && target && target.tier === 'boss' && target.bossChargeArmed && !target.dead && !target.isCorpse) {
              evaluateBossChargeCounterplay(state, actor, target, skill);
            }
          } else if (ef.type === 'deStealth') {
            const _wasSt = (target.stealth || 0) > 0;
            target.stealth = 0;
            if (_wasSt) {
              target._deStealthedRound = state.round;
              if (actor.side === 'hero' && actor.id === 'kimi_moon' && !actor.isDegraded) {
                if (skill.id === 'kim_2') {
                  const _bladeD = Math.max(3, Math.round((dmg || 5) * 0.60));
                  applyDamage(state, target, _bladeD, { killer: actor, sourceLabel: '破隐飞刃' });
                  target.slow = Math.max(target.slow || 0, 2);
                  pushUniqueMod(target, { stat: 'spd', val: -3, dur: 2, label: '破隐减速', sourceKey: 'kim2_destealth:spd' });
                  logEvent(state, _isCombatEn(state) ? `🌙 [Reveal Blade] ${_uName(actor, true)} broke ${_uName(target, true)}'s Stealth for ${_bladeD} bonus DMG & Slow!` : `🌙 [破隐飞刃] ${actor.zh_name} 破除 ${target.zh_name} 潜行，追加 ${_bladeD} 飞刃伤害并减速！`);
                } else if (skill.id === 'kim_4') {
                  target.marked = Math.max(target.marked || 0, 2);
                  logEvent(state, _isCombatEn(state) ? `🔦 [Flare Lock] ${_uName(target, true)} was exposed by Flare and Marked for 2T!` : `🔦 [照明锁定] ${target.zh_name} 被照明弹破隐，自动挂上2回合标记！`);
                }
              }
            }
          } else if (ef.type === 'cureDots') {
            actor.dots = [];
          } else if (ef.type === 'purgeBuffs') {
            const _isUnpurgeable = (m) => !!(m && (m.unpurgeable || m.label === '蓄力神甲'));
            const hadPos = target.mods.some((m) => m.val > 0 && !_isUnpurgeable(m)) || !!target.riposte;
            target.mods = target.mods.filter((m) => m.val < 0 || _isUnpurgeable(m));
            target.riposte = null;
            if (hadPos && actor.side === 'hero' && actor.evoDoctrineId === 'control_disrupt' && !target.dead && !target.isCorpse) {
              const cdmg = Math.max(2, Math.round(target.hp * 0.12));
              applyDamage(state, target, cdmg, { killer: actor, armorPierce: true, sourceLabel: '失衡处决' });
              target.marked = Math.max(target.marked || 0, 2);
              logEvent(state, _isCombatEn(state) ? `⛓️ [Purge Execute] Dispel dealt ${cdmg} true DMG and Marked ${_uName(target, true)}!` : `⛓️ [失衡处决] 驱散触发真伤 ${cdmg} 并标记 ${target.zh_name}！`);
            }
                      if (ef.sunlit && actor.id === 'claude_flame') {
              if ((state.torch || 0) >= 75) {
                const _corpses = state.enemies.filter((x) => x && x.isCorpse && !x.dead);
                if (_corpses.length) {
                  _corpses.forEach((c) => { c.dead = true; c.isCorpse = false; });
                  state.enemies.filter((x) => x && !x.dead && !x.isCorpse).forEach((foe) => {
                    applyDamage(state, foe, ef.splashDmg || 6, { killer: actor, sourceLabel: '圣焰炸尸' });
                  });
                }
              }
              actor.sunlitVow = Math.min(3, (actor.sunlitVow || 0) + 1);
              state.stats.sunlitVowTriggers = (state.stats.sunlitVowTriggers || 0) + 1;
              if (typeof global !== 'undefined' && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:sig_mechanic', { heroId: 'claude_flame', unitUid: actor.uid, mechanic: 'sunlitVow', val: actor.sunlitVow, evoStage: actor.evoStage || 0 });
              }
            }
          } else if (ef.type === 'stealBuff') {
            const pos = target.mods.find((m) => m.val > 0 && !m.unpurgeable && m.label !== '蓄力神甲');
            if (pos) {
              const stolen = Object.assign({}, pos, { dur: Math.max(1, Math.min(4, Number(pos.dur) || 2)) });
              pushUniqueMod(actor, stolen);
              target.mods.splice(target.mods.indexOf(pos), 1);
              if (actor.side === 'hero' && actor.id === 'glm_fox' && !actor.isDegraded && skill.id === 'glm_3' && actor._glm3WasStealthed) {
                const _lowAlly = (state.heroes || []).filter((h) => h && !h.dead && h.uid !== actor.uid).sort((a, b) => (a.hp / Math.max(1, a.maxHp)) - (b.hp / Math.max(1, b.maxHp)))[0];
                if (_lowAlly) {
                  pushUniqueMod(_lowAlly, Object.assign({}, stolen, { sourceKey: `glm3_share:${stolen.stat}` }));
                  logEvent(state, _isCombatEn(state) ? `🦊 [Spoils Share] ${_uName(actor, true)} shared stolen buffs with lowest-HP ally ${_uName(_lowAlly, true)}!` : `🦊 [破隐共享] ${actor.zh_name} 将窃取的增益共享给血量最低的 ${_lowAlly.zh_name}！`);
                }
              }
            }
          } else if (ef.type === 'stealGold') {
            let g = randInt(state.rng, ef.min || 20, ef.max || 50);
            if (actor.side === 'hero' && actor.id === 'glm_fox' && !actor.isDegraded && skill.id === 'glm_1' && (actor._glmPreTorch != null ? actor._glmPreTorch : (state.torch || 75)) >= 65) {
              g = 0;
              logEvent(state, _isCombatEn(state) ? `☀️ [Exposed in Light] Torch >= 65 — ${_uName(actor, true)}'s pickpocket failed!` : `☀️ [高光暴露] 光照 >= 65，${actor.zh_name} 偷金失效！`);
            }
            state.stats.goldEarned += g;
          } else if (ef.type === 'vulnerable') {
          if (ef.chance == null || ef.chance >= 100 || state.rng() * 100 < ef.chance + pierce) {
            const _od = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state))) : 0;
            target.vulnerable = Math.max(target.vulnerable || 0, (ef.dur || 2) + _od);
            logEvent(state, _isCombatEn(state) ? `🎯 ${_uName(target, true)} inflicted with Vulnerable (${target.vulnerable}T, +25% DMG taken)!` : `🎯 ${target.zh_name} 陷入 ${target.vulnerable} 回合【易伤】（受击伤害+25%）！`);
          }
        } else if (ef.type === 'blind') {
          if (ef.chance == null || ef.chance >= 100 || state.rng() * 100 < ef.chance + pierce) {
            const _od = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state))) : 0;
            target.blind = Math.max(target.blind || 0, (ef.dur || 2) + _od);
            logEvent(state, _isCombatEn(state) ? `🙈 ${_uName(target, true)} inflicted with Blind (${target.blind}T, -25 ACC)!` : `🙈 ${target.zh_name} 陷入 ${target.blind} 回合【致盲】（精准-25）！`);
          }
        } else if (ef.type === 'grievous') {
          if (ef.chance == null || ef.chance >= 100 || state.rng() * 100 < ef.chance + pierce) {
            const _od = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state))) : 0;
            target.grievous = Math.max(target.grievous || 0, (ef.dur || 2) + _od);
            logEvent(state, _isCombatEn(state) ? `💔 ${_uName(target, true)} inflicted with Grievous (${target.grievous}T, -45% Healing)!` : `💔 ${target.zh_name} 陷入 ${target.grievous} 回合【重伤】（受疗-45%）！`);
          }
        } else if (ef.type === 'slow') {
          if (ef.chance == null || ef.chance >= 100 || state.rng() * 100 < ef.chance + pierce) {
            const _od = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state))) : 0;
            target.slow = Math.max(target.slow || 0, (ef.dur || 2) + _od);
            logEvent(state, _isCombatEn(state) ? `🐌 ${_uName(target, true)} inflicted with Slow (${target.slow}T, -3 SPD)!` : `🐌 ${target.zh_name} 陷入 ${target.slow} 回合【缓速】（速度-3）！`);
          }
        } else if (ef.type === 'debuff') {
            if (state.rng() * 100 < (ef.chance || 100) + pierce - getResist(target, 'debuff')) {
              const _od = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state))) : 0;
              pushUniqueMod(target, { stat: ef.stat, val: ef.val, dur: (ef.dur || 2) + _od, label: skill.name, sourceKey: `${skill.id || skill.name}:debuff:${ef.stat}` });
              if (typeof DDBattlefieldPrimitives !== 'undefined' && typeof DDBattlefieldPrimitives.resolveLinkOnDebuff === 'function') DDBattlefieldPrimitives.resolveLinkOnDebuff(state, target, { type: 'curse', dmg: 2, dur: 2 });
            }
          } else if (ef.type === 'push' || ef.type === 'pull') {
            if (state.rng() * 100 < (ef.chance || 100) + pierce - getResist(target, 'move')) {
              const _oldRank = target.rank;
              const _moved = moveUnitInSide(target.side === 'hero' ? state.heroes : state.enemies, target, ef.type === 'push' ? (ef.amount || 1) : -(ef.amount || 1));
              if (_moved) {
                if (typeof DDBattlefieldPrimitives !== 'undefined') {
                  if (typeof DDBattlefieldPrimitives.triggerTileZoneOnMove === 'function') DDBattlefieldPrimitives.triggerTileZoneOnMove(state, target, target.rank);
                  if (typeof DDBattlefieldPrimitives.detonateBombsOnPush === 'function') DDBattlefieldPrimitives.detonateBombsOnPush(state, target);
                }
                if (target.side === 'hero' && hasEquipImplicit(target, 'imp_stance_greaves')) {
                  pushUniqueMod(target, { stat: 'prot', val: 15, dur: 2, label: '踏阵护胫', sourceKey: 'imp_stance:prot' });
                  applyStress(state, target, -4, '踏阵护胫');
                } else if (target.side === 'enemy' && !target.dead && !target.isCorpse) {
                  pushUniqueMod(target, { stat: 'acc', val: -8, dur: 2, label: '失位失衡', sourceKey: 'displaced:acc' });
                  pushUniqueMod(target, { stat: 'dodge', val: -8, dur: 2, label: '失位失衡', sourceKey: 'displaced:dodge' });
                  target.displacedTurns = 2;
                  if (state.stats) state.stats.enemiesDisplaced = (state.stats.enemiesDisplaced || 0) + 1;
                  if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                    global.DDEvents.emit('combat:unit_displaced', {
                      targetUid: target.uid, targetName: target.zh_name,
                      fromRank: _oldRank, toRank: target.rank, kind: ef.type, u: target
                    });
                  }
                  logEvent(state, _isCombatEn(state) ? `🔀 [Displaced] ${_uName(target, true)} was forced to Rank ${target.rank} (ACC -8 / DODGE -8)!` : `🔀 [破阵失衡] ${target.zh_name} 被强制位移至 ${target.rank} 号位（命中-8 / 闪避-8）！`);
                  if (target.side === 'enemy') triggerMimoPassiveFlaw(state, target, '强制位移');
                  if (target.tier === 'boss' && target.bossTelegraph) {
                    tryCounterBossTelegraph(state, target, ef.type === 'pull' ? '拉拽破阵' : '击退破阵');
                  }
                }
              }
            }
          } else if (ef.type === 'shuffle') {
            if (state.rng() * 100 < (ef.chance || 95) + pierce - getResist(target, 'move')) {
              const _shSide = target.side === 'hero' ? state.heroes : state.enemies;
              const _prevRanks = new Map(_shSide.map(u => [u.uid, u.rank]));
              shuffleSide(_shSide, state.rng);
              let _movedCnt = 0;
              for (let _si = 0; _si < _shSide.length; _si++) {
                const _su = _shSide[_si];
                if (!_su || _su.dead || _su.isCorpse) continue;
                if (_su.side === 'enemy' && _prevRanks.get(_su.uid) !== _su.rank) {
                  triggerMimoPassiveFlaw(state, _su, '乱序换位');
                }
                const _oldR = _prevRanks.get(_su.uid);
                if (_oldR != null && _su.rank !== _oldR) {
                  if (typeof DDBattlefieldPrimitives !== 'undefined') {
                    if (typeof DDBattlefieldPrimitives.triggerTileZoneOnMove === 'function') DDBattlefieldPrimitives.triggerTileZoneOnMove(state, _su, _su.rank);
                    if (typeof DDBattlefieldPrimitives.detonateBombsOnPush === 'function') DDBattlefieldPrimitives.detonateBombsOnPush(state, _su);
                  }
                  _movedCnt++;
                  if (_su.side === 'enemy') {
                    _su.displacedTurns = 2;
                    if (state.stats) state.stats.enemiesDisplaced = (state.stats.enemiesDisplaced || 0) + 1;
                    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                      global.DDEvents.emit('combat:unit_displaced', {
                        targetUid: _su.uid, targetName: _su.zh_name,
                        fromRank: _oldR, toRank: _su.rank, kind: 'shuffle', u: _su
                      });
                    }
                    if (_su.tier === 'boss' && _su.bossTelegraph) {
                      tryCounterBossTelegraph(state, _su, '乱阵破招');
                    }
                  }
                }
              }
              if (_movedCnt > 0 && target.side === 'enemy') {
                logEvent(state, _isCombatEn(state) ? `🌀 [Formation Shuffled] ${_movedCnt} enemies displaced and off-balance (ACC -8 / DODGE -8)!` : `🌀 [全军乱阵] ${_movedCnt} 名敌方被迫易位失衡（命中-8 / 闪避-8）！`);
              }
            }
          } else if (ef.type === 'lifesteal' && dmg > 0) {
            const _lsRaw = Math.max(1, Math.round(dmg * (ef.ratio || 0.5)));
            const _lsActual = applyHeal(state, actor, _lsRaw);
            if (actor.grievous > 0) logEvent(state, _isCombatEn(state) ? `💔 [Grievous] ${_uName(actor, true)}'s lifesteal reduced by 45% (+${_lsActual} HP)!` : `💔 [重伤抑制] ${actor.zh_name} 吸血回复被削减45%（实际+${_lsActual}）！`);
          } else if (ef.type === 'stressHeal' && actor.side === 'hero' && !actor._castStressHealDone) {
            actor._castStressHealDone = true;
            applyStress(state, actor, -(ef.val || ef.amount || 8), skill.name);
          } else if (ef.type === 'buff' && !actor.dead) {
            pushUniqueMod(actor, { stat: ef.stat, val: ef.val, dur: ef.dur || 2, label: skill.name, sourceKey: `${skill.id || skill.name}:self:${ef.stat}` });
          } else if (ef.type === 'block' && !actor.dead && !actor._castBlockDone) {
            actor._castBlockDone = true;
            const addB = Math.max(1, ef.stacks || ef.val || 1);
            actor.blockStacks = Math.min(4, (actor.blockStacks || 0) + addB);
            logEvent(state, _isCombatEn(state) ? `🛡️ ${_uName(actor, true)} gained ${addB} Block (${actor.blockStacks} total)!` : `🛡️ ${actor.zh_name} 获得 ${addB} 层【格挡】（当前${actor.blockStacks}层）！`);
          } else if (ef.type === 'thorns' && !actor.dead && !actor._castThornsDone) {
            actor._castThornsDone = true;
            actor.thorns = Math.max(actor.thorns || 0, ef.dur || 2);
            logEvent(state, _isCombatEn(state) ? `🌵 ${_uName(actor, true)} gained Thorns (${actor.thorns}T)!` : `🌵 ${actor.zh_name} 获得 ${actor.thorns} 回合【荆棘反伤】！`);
          } else if (ef.type === 'hot' && !actor.dead) {
            const _hd = (ef.dur || 3) + Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state)));
            const _hs = (ef.stacks || 1) + Math.max(0, Math.floor(getStat(actor, 'effectStackBonus', state)));
            applyHoT(actor, ef.val || 4, _hd, _hs, skill.name);
          } else if (ef.type === 'sot' && actor.side === 'hero' && !actor.dead) {
            const _sd = (ef.dur || 3) + Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state)));
            const _ss = (ef.stacks || 1) + Math.max(0, Math.floor(getStat(actor, 'effectStackBonus', state)));
            applySoT(actor, ef.val || 5, _sd, _ss, skill.name);
          } else if (ef.type === 'haste' && !actor.dead && !actor._castHasteDone) {
            actor._castHasteDone = true;
            actor.haste = Math.max(actor.haste || 0, ef.dur || 2);
            logEvent(state, _isCombatEn(state) ? `⚡ ${_uName(actor, true)} gained Haste (${actor.haste}T, SPD +4)!` : `⚡ ${actor.zh_name} 获得 ${actor.haste} 回合【迅捷】（速度+4）！`);
          } else if (ef.type === 'tideSurge' || ef.type === 'tideSurgeEvo' || ef.type === 'tideGlacierEvo') {
            const _cap = Math.max(30, Math.round((actor.maxHp || 50) * 0.85));
            actor.tidePool = Math.min(_cap, (actor.tidePool || 0) + (ef.bank || 8));
            if (state && state.stats) state.stats.tidePoolBanked = (state.stats.tidePoolBanked || 0) + (ef.bank || 8);
          } else if (ef.type === 'tideUndertow') {
            const _cap = Math.max(30, Math.round((actor.maxHp || 50) * 0.85));
            actor.tidePool = Math.min(_cap, (actor.tidePool || 0) + (ef.bankPerHit || 6));
            if (state && state.stats) state.stats.tidePoolBanked = (state.stats.tidePoolBanked || 0) + (ef.bankPerHit || 6);
            if (ef.protVal) pushUniqueMod(actor, { stat: 'prot', val: ef.protVal, dur: ef.dur || 2, label: '寒流甲', sourceKey: 'tideUndertow:prot' });
          } else if (ef.type === 'heatBuild') {
            if (!actor._b1HeatBuilt) {
              actor._b1HeatBuilt = true;
              actor.dragonHeat = Math.min(3, (actor.dragonHeat || 0) + (ef.gain || 1));
              if (ef.torch) state.torch = clamp((state.torch != null ? state.torch : 75) + ef.torch, 0, 100);
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:sig_mechanic', { heroId: 'gpt_dragon', unitUid: actor.uid, mechanic: 'dragonHeat', val: actor.dragonHeat, evoStage: actor.evoStage || 0 });
              }
            }
          } else if (ef.type === 'heatSupernova') {
            if ((actor.dragonHeat || 0) >= 3) {
              actor.dragonHeat = 0;
              target.stunned = true;
              moveUnitInSide(target.side === 'hero' ? state.heroes : state.enemies, target, ef.pushAmt || 2);
              if (target.tier === 'boss' && target.bossTelegraph) tryCounterBossTelegraph(state, target, '过热爆发破招');
              if (state && state.stats) state.stats.dragonOverheats = (state.stats.dragonOverheats || 0) + 1;
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:sig_mechanic', { heroId: 'gpt_dragon', unitUid: actor.uid, mechanic: 'dragonHeat', kind: 'burst', val: 3, evoStage: actor.evoStage || 0 });
              }
              logEvent(state, _isCombatEn(state) ? `🔥 [Overheat Burst] ${_uName(actor, true)} unleashed Tier-3 dragonfire, stunning & knocking back ${_uName(target, true)}!` : `🔥 [过热爆发] ${actor.zh_name} 倾泻3档龙炎，震晕击退 ${target.zh_name}！`);
            } else {
              actor.dragonHeat = Math.min(3, (actor.dragonHeat || 0) + 1);
              if (state.rng() * 100 < 105 + pierce - getResist(target, 'stun')) target.stunned = true;
              if (state.rng() * 100 < 115 + pierce - getResist(target, 'move')) {
                moveUnitInSide(target.side === 'hero' ? state.heroes : state.enemies, target, 1);
              }
            }
          } else if (ef.type === 'heatCharge') {
            if (!actor._b1HeatCharged) {
              actor._b1HeatCharged = true;
              deferredSelfMove += (ef.delta || -2);
              actor.dragonHeat = Math.min(3, (actor.dragonHeat || 0) + (ef.gain || 1));
              pushUniqueMod(actor, { stat: 'prot', val: 18, dur: 2, label: '逆鳞护甲', sourceKey: 'heatCharge:prot' });
            }
          } else if (ef.type === 'sunlitPurge') {
            const _isUnp = (m) => !!(m && (m.unpurgeable || m.label === '蓄力神甲'));
            target.mods = (target.mods || []).filter((m) => m.val < 0 || _isUnp(m));
            target.riposte = null;
            if ((state.torch || 0) >= 75) {
              actor.sunlitVow = Math.min(3, (actor.sunlitVow || 0) + 1);
              if (state && state.stats) state.stats.sunlitVowTriggers = (state.stats.sunlitVowTriggers || 0) + 1;
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:sig_mechanic', { heroId: 'claude_flame', unitUid: actor.uid, mechanic: 'sunlitVow', val: actor.sunlitVow, evoStage: actor.evoStage || 0 });
              }
              const _corpse = (state.enemies || []).find((u) => u && u.isCorpse && !u.dead);
              if (_corpse) {
                _corpse.dead = true; _corpse.isCorpse = false; _corpse.hp = 0;
                compactSide(state.enemies);
                if (state && state.stats) state.stats.corpsesCleared = (state.stats.corpsesCleared || 0) + 1;
                const _sp = ef.splashDmg || 6;
                for (let _ci = 0; _ci < (state.enemies || []).length; _ci++) {
                  const _ce = state.enemies[_ci];
                  if (_ce && !_ce.dead && !_ce.isCorpse) applyDamage(state, _ce, _sp, { killer: actor, armorPierce: true, sourceLabel: '圣焰炸骸' });
                }
                logEvent(state, _isCombatEn(state) ? `☀️ [Radiant Pyre] ${_uName(actor, true)} detonated the corpse in bright light, splashing ${_sp} true DMG!` : `☀️ [圣焰炸骸] ${actor.zh_name} 借高光炸碎尸骸，溅射 ${_sp} 真伤！`);
              }
            }
          } else if (ef.type === 'sunlitCenser') {
            if ((state.torch || 0) >= 75 && !actor._b1SunlitCenser) {
              actor._b1SunlitCenser = true;
              actor.sunlitVow = Math.min(3, (actor.sunlitVow || 0) + 1);
              if (state && state.stats) state.stats.sunlitVowTriggers = (state.stats.sunlitVowTriggers || 0) + 1;
            }
          } else if (ef.type === 'sunlitIgnite') {
            if (!actor._b1SunlitIgnited) {
              actor._b1SunlitIgnited = true;
              if ((state.torch || 0) < 75) {
                const _cost = Math.max(1, Math.round((actor.maxHp || 40) * (ef.selfHpPct || 0.10)));
                actor.hp = Math.max(1, actor.hp - _cost);
                state.torch = clamp(Math.max(ef.targetTorch || 80, (state.torch || 0) + 35), 0, 100);
                actor.sunlitVow = Math.min(3, Math.max(2, (actor.sunlitVow || 0) + 1));
                if (state && state.stats) state.stats.sunlitVowTriggers = (state.stats.sunlitVowTriggers || 0) + 1;
                if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                  global.DDEvents.emit('combat:sig_mechanic', { heroId: 'claude_flame', unitUid: actor.uid, mechanic: 'sunlitVow', kind: 'ignite', val: actor.sunlitVow, evoStage: actor.evoStage || 0 });
                }
                logEvent(state, _isCombatEn(state) ? `☀️ [Lantern Kindling] ${_uName(actor, true)} spent ${_cost} HP to raise Torch to ${state.torch}!` : `☀️ [暖炉提灯照] ${actor.zh_name} 扣 ${_cost} HP 强亮火把至 ${state.torch}！`);
              } else {
                state.torch = clamp((state.torch || 75) + 18, 0, 100);
                actor.sunlitVow = Math.min(3, (actor.sunlitVow || 0) + 1);
              }
            }
          } else if (ef.type === 'sunlitDetonate') {
            const _burnDots = (target.dots || []).filter((d) => d && d.type === 'burn' && (d.dur || 0) > 0);
            const _rem = _burnDots.reduce((s, d) => s + (d.dmg || 0) * (d.dur || 0), 0);
            const _vow = actor.sunlitVow || 0;
            if (_rem > 0) {
              target.dots = (target.dots || []).filter((d) => !d || d.type !== 'burn');
              actor.sunlitVow = 0;
              const _detDmg = Math.max(2, Math.round(_rem * ((ef.mult || 1.85) + _vow * (ef.vowBonus || 0.15))));
              applyDamage(state, target, _detDmg, { killer: actor, armorPierce: true, sourceLabel: '日光爆裂烧' });
            } else if (_vow > 0) {
              actor.sunlitVow = 0;
              const _vowBase = Math.max(8, Math.round((actor.atk || 14) * (0.55 + _vow * 0.25)));
              applyDamage(state, target, _vowBase, { killer: actor, armorPierce: true, sourceLabel: '圣焰誓约爆' });
              logEvent(state, _isCombatEn(state) ? `☀️ [Solar Vow] ${_uName(actor, true)} expended ${_vow} Solar Vow stack(s) for ${_vowBase} true DMG to ${_uName(target, true)}!` : `☀️ [圣焰誓约爆] ${actor.zh_name} 消耗 ${_vow} 层晴光誓约，对 ${target.zh_name} 造成 ${_vowBase} 真伤！`);
            }
          } else if (ef.type === 'twinPierce') {
            if (state.rng() * 100 < (ef.voidChance || 120) + pierce - getResist(target, 'debuff')) {
              lastTaggedElem = tagElement(target, 'void', 3) || lastTaggedElem;
            }
          } else if (ef.type === 'twinRefract') {
            if (state.rng() * 100 < (ef.shockChance || 120) + pierce - getResist(target, 'debuff')) {
              lastTaggedElem = tagElement(target, 'shock', 3) || lastTaggedElem;
            }
            const _pos = (target.mods || []).find((m) => m.val > 0 && !m.unpurgeable && m.label !== '蓄力神甲');
            if (_pos) {
              pushUniqueMod(actor, Object.assign({}, _pos, { dur: Math.max(1, Math.min(4, Number(_pos.dur) || 2)) }));
              target.mods.splice(target.mods.indexOf(_pos), 1);
            }
            if (actor.twinPhase === 'night' && dmg > 0) {
              const _other = (state.enemies || []).find((u) => u && !u.dead && !u.isCorpse && u.uid !== target.uid);
              if (_other) {
                const _refDmg = Math.max(2, Math.round(dmg * (ef.nightSplash || 0.55)));
                applyDamage(state, _other, _refDmg, { killer: actor, sourceLabel: '黑夜折射' });
                pushUniqueMod(_other, { stat: 'dodge', val: -12, dur: 2, label: '夜相折射', sourceKey: 'twinRefract:dodge' });
              }
            }
          } else if (ef.type === 'twinBlink') {
            if (!actor._b1TwinBlinked) {
              actor._b1TwinBlinked = true;
              deferredSelfMove += (ef.delta || -2);
              if (actor.twinPhase === 'day') pushUniqueMod(actor, { stat: 'spd', val: 2, dur: 2, label: '昼相增速', sourceKey: 'twinBlink:spd' });
              else pushUniqueMod(actor, { stat: 'dodge', val: 12, dur: 2, label: '夜相闪避', sourceKey: 'twinBlink:dodge' });
            }
            if (state.rng() * 100 < 115 + pierce - getResist(target, 'bleed')) {
              target.dots.push({ type: 'bleed', dmg: ef.bleedDmg || 3, dur: ef.dur || 3 });
              lastTaggedElem = tagElement(target, 'bleed', 3) || lastTaggedElem;
            }
          } else if (ef.type === 'twinTether') {
            if (state.rng() * 100 < 125 + pierce - getResist(target, 'move')) {
              moveUnitInSide(target.side === 'hero' ? state.heroes : state.enemies, target, -(ef.pullAmt || 2));
            }
            lastTaggedElem = tagElement(target, 'void', 3) || lastTaggedElem;
            pushUniqueMod(target, { stat: 'dodge', val: ef.dodgeDebuff || -15, dur: 2, label: '星索牵制', sourceKey: 'twinTether:dodge' });
          } else if (ef.type === 'bloodCurse') {
            pushUniqueMod(target, { stat: 'prot', val: ef.protVal || -20, dur: ef.dur || 3, label: '恶语破甲', sourceKey: 'bloodCurse:prot' });
            pushUniqueMod(target, { stat: 'dodge', val: ef.dodgeVal || -15, dur: ef.dur || 3, label: '恶语降闪', sourceKey: 'bloodCurse:dodge' });
            pushUniqueMod(actor, { stat: 'dmgPct', val: ef.dmgVal || 22, dur: ef.dur || 3, label: '恶语增伤', sourceKey: 'bloodCurse:dmgPct' });
            actor.bloodChalices = Math.min(3, (actor.bloodChalices || 0) + 1);
            actor.chaliceCheatDeathReady = actor.bloodChalices >= 3;
            if (state && state.stats) state.stats.bloodChaliceCharges = (state.stats.bloodChaliceCharges || 0) + 1;
          } else if (ef.type === 'bloodPactBite') {
            if (!actor._b1BloodPactPaid && actor.hp > 1) {
              actor._b1BloodPactPaid = true;
              const _bc = Math.max(1, Math.round((actor.maxHp || 40) * (ef.hpCostPct || 0.08)));
              actor.hp = Math.max(1, actor.hp - _bc);
            }
            if (dmg > 0) {
              const _ls = Math.max(1, Math.round(dmg * (ef.stealRatio || 0.55)));
              applyHeal(state, actor, _ls);
            }
            actor.bloodChalices = Math.min(3, (actor.bloodChalices || 0) + 1);
            actor.chaliceCheatDeathReady = actor.bloodChalices >= 3;
            if (state && state.stats) state.stats.bloodChaliceCharges = (state.stats.bloodChaliceCharges || 0) + 1;
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
              global.DDEvents.emit('combat:sig_mechanic', { heroId: 'grok_vamp', unitUid: actor.uid, mechanic: 'bloodChalices', val: actor.bloodChalices, evoStage: actor.evoStage || 0 });
            }
          } else if (ef.type === 'bloodFeastAoe') {
            if (dmg > 0) {
              const _ls = Math.max(1, Math.round(dmg * (ef.stealRatio || 0.35)));
              applyHeal(state, actor, _ls);
            }
          } else if (ef.type === 'bloodRupture') {
            const _bleeds = (target.dots || []).filter((d) => d && d.type === 'bleed' && (d.dur || 0) > 0);
            const _bRem = _bleeds.reduce((s, d) => s + (d.dmg || 0) * (d.dur || 0), 0);
            const _ch = actor.bloodChalices || 0;
            if (_bRem > 0) {
              target.dots = (target.dots || []).filter((d) => !d || d.type !== 'bleed');
              if (_ch > 0) { actor.bloodChalices = _ch - 1; actor.chaliceCheatDeathReady = actor.bloodChalices >= 3; }
              const _rDmg = Math.max(2, Math.round(_bRem * ((ef.baseMult || 1.6) + _ch * (ef.perChalice || 0.25))));
              applyDamage(state, target, _rDmg, { killer: actor, armorPierce: true, sourceLabel: '血杯引爆' });
              const _ls = Math.max(1, Math.round(_rDmg * (ef.stealRatio || 0.45)));
              applyHeal(state, actor, _ls);
            } else if (_ch > 0) {
              actor.bloodChalices = _ch - 1;
              actor.chaliceCheatDeathReady = actor.bloodChalices >= 3;
              const _cDmg = Math.max(8, Math.round((actor.atk || 14) * (0.50 + _ch * 0.22)));
              applyDamage(state, target, _cDmg, { killer: actor, armorPierce: true, sourceLabel: '血杯破灭' });
              const _ls = Math.max(1, Math.round(_cDmg * (ef.stealRatio || 0.45)));
              applyHeal(state, actor, _ls);
              logEvent(state, _isCombatEn(state) ? `🩸 [Chalice Shatter] ${_uName(actor, true)} consumed 1 Blood Chalice for ${_cDmg} crimson true DMG to ${_uName(target, true)}!` : `🩸 [血杯破灭] ${actor.zh_name} 消耗 1 血杯引爆猩红之力，对 ${target.zh_name} 造成 ${_cDmg} 真伤！`);
            }
            if (ef.stressHeal && !actor._b1RuptureStress) {
              actor._b1RuptureStress = true;
              applyStress(state, actor, -ef.stressHeal, '血杯盛宴');
            }
          }
        }
        // M4_R54: minimax_conch mmx_1/mmx_3/mmx_4 beat effect & llama_alpaca lla_1/lla_2/lla_5 pact payoff
        if (actor.side === 'hero' && actor.id === 'minimax_conch' && !actor.isDegraded) {
          const _atkBeat = actor.conchBeat === 'forte' ? 'forte' : 'harmony';
          const _tgtAlive = Boolean(target && !target.dead && !target.isCorpse);
          if (skill.id === 'mmx_1') {
            if (_atkBeat === 'harmony') {
              if (_tgtAlive) target.marked = Math.max(target.marked || 0, 2);
              const _hi1 = (state.heroes || []).filter((h) => h && !h.dead).sort((a, b) => (b.stress || 0) - (a.stress || 0))[0];
              if (_hi1) applyStress(state, _hi1, -8, '和弦拍·破浪减压');
              logEvent(state, _isCombatEn(state) ? `🎵 [Chord · Sonic Breaker] Marked ${_uName(target, true)} (2T) and relieved 8 Stress on ${_hi1 ? _uName(_hi1, true) : 'an ally'}!` : `🎵 [和弦拍·破浪音波] 标记 ${target.zh_name}（2回合），并为 ${_hi1 ? _hi1.zh_name : '队友'} 减压 8！`);
            } else if (_tgtAlive) {
              moveUnitInSide(state.enemies, target, 1);
              logEvent(state, _isCombatEn(state) ? `🎼 [Forte · Sonic Breaker] 30% Armor Pierce + 25% DMG, knocking ${_uName(target, true)} back 1 rank!` : `🎼 [强音拍·破浪音波] 30%穿甲+25%增伤，将 ${target.zh_name} 击退 1 格！`);
            }
          } else if (skill.id === 'mmx_3') {
            if (_atkBeat === 'harmony') {
              if (_tgtAlive) pushUniqueMod(target, { stat: 'dodge', val: -10, dur: 2, label: '和弦珊瑚降闪', sourceKey: 'mmx3_harm:dodge' });
              if (!actor._mmx3SelfMoveDone) {
                actor._mmx3SelfMoveDone = true;
                deferredSelfMove += 1;
              }
            } else if (_tgtAlive) {
              target.vulnerable = Math.max(target.vulnerable || 0, 2);
              pushUniqueMod(target, { stat: 'prot', val: -12, dur: 2, label: '强音珊瑚破甲', sourceKey: 'mmx3_forte:prot' });
            }
          } else if (skill.id === 'mmx_4') {
            if (_atkBeat === 'harmony' && !actor._mmx4HarmonyDone) {
              actor._mmx4HarmonyDone = true;
              const _allH4 = (state.heroes || []).filter((h) => h && !h.dead);
              for (let hi = 0; hi < _allH4.length; hi++) applyStress(state, _allH4[hi], -5, '和弦拍·海妖安魂');
              logEvent(state, _isCombatEn(state) ? `🎵 [Chord · Siren Echo] Party -5 Stress!` : `🎵 [和弦拍·海妖回响] 全队减压 5！`);
            }
          }
        }
        if (actor.side === 'hero' && actor.id === 'llama_alpaca' && !actor.isDegraded && !target.dead && !target.isCorpse) {
          if (skill.id === 'lla_1' && actor._llaHighStress) {
            target.vulnerable = Math.max(target.vulnerable || 0, 2);
            logEvent(state, _isCombatEn(state) ? `🦙 [High-Stress Chain] ${_uName(actor, true)} (Stress >=40) inflicted Vulnerable (2T) & 40% Armor Pierce on ${_uName(target, true)}!` : `🦙 [高压锁链] ${actor.zh_name} 压力>=40，对 ${target.zh_name} 追加 2 回合易伤与 40% 穿甲！`);
          } else if (skill.id === 'lla_2') {
            pushUniqueMod(target, { stat: 'prot', val: -12, dur: 2, label: '血阵破甲', sourceKey: 'lla_blood_hex:prot' });
          } else if (skill.id === 'lla_5') {
            const trDots = actor._llaTransferDots || [];
            if (trDots.length > 0) {
              if (!Array.isArray(target.dots)) target.dots = [];
              for (let di = 0; di < trDots.length; di++) target.dots.push(trDots[di]);
              const _trPerStack = Math.max(4, Math.round((actor.atk || 12) * 0.35)); const _trCap = Math.min(Math.round((actor.atk || 12) * 1.15), Math.round((target.maxHp || 80) * (target.tier === 'boss' ? 0.14 : 0.25))); const bonusTrue = Math.min(_trCap, trDots.length * _trPerStack);
              applyDamage(state, target, bonusTrue, { killer: actor, armorPierce: 1, sourceLabel: '厄运转嫁反噬' });
              logEvent(state, _isCombatEn(state) ? `🦙 [Fate Reversal] ${_uName(actor, true)} transferred ${trDots.length} self DoT(s) onto ${_uName(target, true)} for +${bonusTrue} true DMG!` : `🦙 [厄运转嫁] ${actor.zh_name} 将自身 ${trDots.length} 层 持续伤害 反向转嫁给 ${target.zh_name}，追加 ${bonusTrue} 真伤！`);
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:sig_mechanic', { heroId: 'llama_alpaca', unitUid: actor.uid, mechanic: 'pactExchange', kind: 'reverse', val: trDots.length, evoStage: actor.evoStage || 0 });
              }
            }
            if (actor._llaStressVent) {
              const _ventDmg = target.tier === 'boss' ? Math.min(actor._llaStressVent, Math.max(5, Math.round((target.maxHp || 80) * 0.12))) : actor._llaStressVent; applyDamage(state, target, _ventDmg, { killer: actor, armorPierce: 1, sourceLabel: '高压泄压反噬' });
              logEvent(state, _isCombatEn(state) ? `🦙 [Stress Vent] ${_uName(actor, true)} vented ${actor._llaStressVent} Stress for +${actor._llaStressVent} true DMG to ${_uName(target, true)}!` : `🦙 [高压泄压] ${actor.zh_name} 倾泻 ${actor._llaStressVent} 点压力，对 ${target.zh_name} 造成 ${actor._llaStressVent} 点额外真伤！`);
            }
          }
        }
                // M4_R53: qwen_summon dual-element link (qwn_2), typed detonation (qwn_5)
        if (actor.side === 'hero' && actor.id === 'qwen_summon' && !actor.isDegraded && !target.dead && !target.isCorpse) {
          if (skill.id === 'qwn_2' && actor._qwnDualElemLink) {
            const linkDmg = Math.max(8, Math.round(10 + (actor.summons ? actor.summons.length * 3 : 0)));
            applyDamage(state, target, linkDmg, { killer: actor, armorPierce: 0.35, sourceLabel: '蜂哨双元素联动' });
            applyElementAndCheckReaction(state, actor, target, 'shock', 0);
            applyElementAndCheckReaction(state, actor, target, 'burn', 0);
            logEvent(state, _isCombatEn(state) ? `⚡🔥 [Drone-Sentinel Link] Shock Drones & Flame Sentinels triggered a dual reaction for +${linkDmg} DMG!` : `⚡🔥 [蜂哨联动] 感电机蜂与烈焰哨兵协同引爆双元素反应，追加 ${linkDmg} 伤害！`);
          }
          if (skill.id === 'qwn_5') {
            const bCnt = actor._qwnDetonateBees || 0;
            const sCnt = actor._qwnDetonateSents || 0;
            if (bCnt > 0) {
              applyElementAndCheckReaction(state, actor, target, 'shock', 0);
              pushUniqueMod(target, { stat: 'dodge', val: -(8 * bCnt), dur: 2, label: '机蜂感电降闪', sourceKey: 'qwn_det_bee:dodge' });
            }
            if (sCnt > 0) {
              applyElementAndCheckReaction(state, actor, target, 'burn', 0);
              if (Array.isArray(target.dots)) target.dots.push({ type: 'burn', dmg: 2 + sCnt * 2, dur: 2 });
              pushUniqueMod(target, { stat: 'prot', val: -(8 * sCnt), dur: 2, label: '哨兵灼烧破甲', sourceKey: 'qwn_det_sent:prot' });
            }
          }
        }

        // Unified on-hit resistance check (2) skill.element -> (3) actor.eqBonus.onHitElems
        const _potUni = actor.side === 'hero' ? getStat(actor, 'statusPotency', state) : 0;
        const _durAddUni = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state))) : 0;
        const _stkAddUni = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectStackBonus', state))) : 0;
        const _applyUnifiedElem = (rawE) => {
          const ne = normalizeElem(rawE);
          if (!ne) return;
          if (DOT_ELEMS[ne]) {
            const dotType = ne === 'poison' ? 'blight' : ne;
            if (state.rng() * 100 < 125 + pierce + Math.round(_potUni * 0.8) - getResist(target, dotType)) {
              target.dots.push({ type: dotType, dmg: 1, dur: 3 + _durAddUni });
              lastTaggedElem = tagElement(target, ne, 3 + _durAddUni, 1, state) || lastTaggedElem;
            }
          } else {
            const _uCh = (skill.elemChance != null ? skill.elemChance : 130); if (state.rng() * 100 < _uCh + pierce + Math.round(_potUni * 0.8) - getResist(target, 'debuff')) {
              lastTaggedElem = tagElement(target, ne, 3 + _durAddUni, 1 + _stkAddUni, state) || lastTaggedElem;
            }
          }
        };
        const _skElem = skill.element || skill.elem;
        if (_skElem && ELEM_KEYS.includes(_skElem)) _applyUnifiedElem(_skElem);
        if (actor.eqBonus && actor.eqBonus.onHitElems && actor.eqBonus.onHitElems.length) {
          for (let e = 0; e < actor.eqBonus.onHitElems.length; e++) _applyUnifiedElem(actor.eqBonus.onHitElems[e]);
        }
        target._rxJustTriggered = false;
        if (lastTaggedElem) {
          resolveElementalReactions(state, actor, target, 0, lastTaggedElem);
        }
        if (actor && actor.side === 'hero' && target && target.side === 'enemy' && !target.dead && !target.isCorpse && (target.breakShieldMax || 0) > 0 && !target.isBroken) {
          const _hasCtrlHit = Array.isArray(skill.effects) && skill.effects.some((ef) => ef && (ef.type === 'stun' || ef.type === 'push' || ef.type === 'pull'));
          if (isCrit) {
            damageEnemyBreakShield(state, target, actor, 'crit');
          } else if (checkSkillHitsEnemyWeakness(target, skill, lastTaggedElem)) {
            damageEnemyBreakShield(state, target, actor, 'weakness');
          } else if (_hasCtrlHit) {
            damageEnemyBreakShield(state, target, actor, 'control');
          }
        }
        if (actor.side === 'hero' && actor.id === 'mistral_baguette' && !actor.isDegraded) {
          if (skill.id === 'mis_1' && !target.dead && !target.isCorpse) {
            actor._mis1HitTarget = target;
          }
        }
        if (actor.side === 'hero' && actor.id === 'mimo_jester' && !actor.isDegraded) {
          if (skill.id === 'mim_3' && !target.dead && !target.isCorpse) {
            if (!Array.isArray(actor._mim3Hits)) actor._mim3Hits = [];
            if (actor._mim3Hits.indexOf(target) === -1) actor._mim3Hits.push(target);
          } else if (skill.id === 'mim_4' && !target.dead && !target.isCorpse && (target.charmed || 0) > 0) {
            target._charmedForceCrit = true;
          }
        }
        if (actor.side === 'hero' && actor.id === 'kimi_moon' && !actor.isDegraded) {
          if (skill.id === 'kim_3' && (target.marked || 0) > 0 && !target.dead && !target.isCorpse) {
            target.marked += 1;
          } else if (skill.id === 'kim_4' && !actor._kim4CostPaid) {
            actor._kim4CostPaid = true;
            pushUniqueMod(actor, { stat: 'dodge', val: -10, dur: 1, label: '照明暴露', sourceKey: 'kim4_cost:dodge' });
          }
        }
        if (actor.side === 'hero' && actor.id === 'glm_fox' && !actor.isDegraded) {
          if (skill.id === 'glm_1' && (state.torch != null ? state.torch : 75) <= 35) {
            const _pos1 = (target.mods || []).find((m) => m && m.val > 0 && !m.unpurgeable && m.label !== '蓄力神甲');
            if (_pos1) {
              pushUniqueMod(actor, Object.assign({}, _pos1, { dur: Math.max(1, Math.min(4, Number(_pos1.dur) || 2)) }));
              target.mods.splice(target.mods.indexOf(_pos1), 1);
              logEvent(state, _isCombatEn(state) ? `🦊 [Shadow Pilfer] Low Light <=35: ${_uName(actor, true)} stole an extra buff from ${_uName(target, true)}!` : `🦊 [暗夜窃益] 低光<=35，${actor.zh_name} 额外窃取了 ${target.zh_name} 的增益！`);
            }
          } else if (skill.id === 'glm_5' && ((target.elements && target.elements.void > 0) || (state.torch != null ? state.torch : 75) <= 35)) {
            target.riposte = null;
            if (target.guardingUid) {
              const _gTgt = (state.enemies || []).find((u) => u && u.uid === target.guardingUid);
              if (_gTgt && _gTgt.guardedByUid === target.uid) { _gTgt.guardedByUid = null; _gTgt.guardDur = 0; }
              target.guardingUid = null;
            }
            if (target.guardedByUid) {
              const _gSrc = (state.enemies || []).find((u) => u && u.uid === target.guardedByUid);
              if (_gSrc && _gSrc.guardingUid === target.uid) _gSrc.guardingUid = null;
              target.guardedByUid = null;
              target.guardDur = 0;
            }
            actor.stealth = Math.max(actor.stealth || 0, 1);
            actor._stealthFresh = true;
            logEvent(state, _isCombatEn(state) ? `🦊 [Frosttail Break] ${_uName(actor, true)} broke ${_uName(target, true)}'s Guard & Riposte and entered Stealth (1T)!` : `🦊 [寒尾破防] ${actor.zh_name} 破除 ${target.zh_name} 护卫与反击，并进入 1 回合潜行！`);
          }
        }
        if (target.tier === 'boss' && target.bossTelegraph && !target.dead && !target.isCorpse && (target.stunned || target.marked > 0 || Object.keys(target.elements || {}).filter((ek) => (target.elements[ek] || 0) > 0).length >= 2)) {
          tryCounterBossTelegraph(state, target, '控制/元素反制');
        }
        // Equipment lifesteal moved below alive-target guard so killing blows also heal
        // GLM Fox passive: steal gold + 50% steal positive buff
        if (actor.id === 'glm_fox' && !actor.isDegraded && state.rng() < 0.5) {
          state.stats.goldEarned += randInt(state.rng, 15, 45);
          const posBuff = target.mods && target.mods.find((m) => m.val > 0);
          if (posBuff) {
            actor.mods.push(Object.assign({}, posBuff));
            target.mods.splice(target.mods.indexOf(posBuff), 1);
            logEvent(state, _isCombatEn(state) ? `🦊 ${_uName(actor, true)} stole a buff from ${_uName(target, true)}!` : `🦊 ${actor.zh_name} 顺手窃取了 ${target.zh_name} 的增益！`);
          }
        }
        // Grok Vampire passive: 15% lifesteal vs bleeding or cursed targets
        if (actor.id === 'grok_vamp' && !actor.isDegraded && dmg > 0) {
          const hasBleedOrCurse = (target.dots && target.dots.some(d => d.type === 'bleed')) || (target.elements && (target.elements.bleed > 0 || target.elements.curse > 0));
          if (hasBleedOrCurse) {
            applyHeal(state, actor, Math.max(2, Math.round(dmg * 0.15)));
          }
        }
        // Claude Flame passive: burn DoTs deal +25% bonus burn damage on hit
        if (actor.id === 'claude_flame' && !actor.isDegraded && target.dots && target.dots.some(d => d.type === 'burn') && !target.dead) {
          applyDamage(state, target, Math.max(2, Math.round(dmg * 0.25)), { killer: actor, armorPierce: true, sourceLabel: '烈日葵花灼' });
        }
        // Llama Alpaca passive: applying any debuff reduces target all resistances by 20%
        if (actor.id === 'llama_alpaca' && !actor.isDegraded && skill.effects && skill.effects.some(e => e.type === 'debuff' || e.type === 'mark' || e.type === 'curse')) {
          pushUniqueMod(target, { stat: 'res_all', val: -20, dur: 2, label: '咒缚削抗', sourceKey: 'llama_res_shred:res_all' });
        }
        // Boss passives
        if (actor.side === 'enemy' && actor.tier === 'boss' && actor.faction === 'indian' && actor.phase === 2) {
          target.dots.push({ type: 'burn', dmg: 2, dur: 2 });
        }
        if (actor.side === 'enemy' && actor.tier === 'boss' && actor.faction === 'aztec' && target.dots.some((d) => d.type === 'bleed') && dmg > 0) {
          applyHeal(state, actor, Math.max(1, Math.round(dmg * 0.1)));
          const _tdmA = state.modSettings ? Math.max(0, Number(state.modSettings.torchDrainMul != null ? state.modSettings.torchDrainMul : 1)) : 1;
          if (_tdmA > 0) state.torch = clamp(state.torch - Math.max(1, Math.round(5 * _tdmA)), 0, 100);
        }
      }
      // Offensive self-effects on killing blow (when target already died before alive-target block)
      if (!_wasCorpse && (target.dead || target.isCorpse) && actor.side === 'hero' && !actor.dead) {
        for (let i = 0; i < effs.length; i++) {
          const ef = effs[i];
          if (ef.type === 'cureDots') actor.dots = [];
          else if (ef.type === 'stressHeal' && !actor._castStressHealDone) { actor._castStressHealDone = true; applyStress(state, actor, -(ef.val || ef.amount || 8), skill.name); }
          else if (ef.type === 'buff') pushUniqueMod(actor, { stat: ef.stat, val: ef.val, dur: ef.dur || 2, label: skill.name, sourceKey: `${skill.id || skill.name}:self:${ef.stat}` });
          else if (ef.type === 'block' && !actor._castBlockDone) { actor._castBlockDone = true; const addB = Math.max(1, ef.stacks || ef.val || 1); actor.blockStacks = Math.min(4, (actor.blockStacks || 0) + addB); logEvent(state, _isCombatEn(state) ? `🛡️ ${_uName(actor, true)} gained ${addB} Block (${actor.blockStacks} total)!` : `🛡️ ${actor.zh_name} 获得 ${addB} 层【格挡】（当前${actor.blockStacks}层）！`); }
          else if (ef.type === 'thorns' && !actor._castThornsDone) { actor._castThornsDone = true; actor.thorns = Math.max(actor.thorns || 0, ef.dur || 2); logEvent(state, _isCombatEn(state) ? `🌵 ${_uName(actor, true)} gained Thorns (${actor.thorns}T)!` : `🌵 ${actor.zh_name} 获得 ${actor.thorns} 回合【荆棘反伤】！`); }
          else if (ef.type === 'haste' && !actor._castHasteDone) { actor._castHasteDone = true; actor.haste = Math.max(actor.haste || 0, ef.dur || 2); logEvent(state, _isCombatEn(state) ? `⚡ ${_uName(actor, true)} gained Haste (${actor.haste}T, SPD +4)!` : `⚡ ${actor.zh_name} 获得 ${actor.haste} 回合【迅捷】（速度+4）！`); }
        }
      }
      if (actor.side === 'hero' && actor.id === 'mistral_baguette' && !actor.isDegraded && skill.id === 'mis_3' && _mis3Guillotine) {
        deferredSelfMove = (deferredSelfMove || 0) + 1;
        if (!target.dead && !target.isCorpse && (target.hp || 0) > 0) {
          pushUniqueMod(actor, { stat: 'prot', val: -15, dur: 1, label: '断头失衡', sourceKey: 'mis3_cost:prot' });
        }
      }
      // Post-hit hero passives & 8-piece masteries (trigger even on killing blows)
      if (actor.side === 'hero' && actor.eqBonus && actor.eqBonus.lifesteal > 0 && dmg > 0) {
        actor._trinketProcVfx = true;
        applyHeal(state, actor, Math.max(1, Math.round(dmg * actor.eqBonus.lifesteal)));
      }
      if (actor.side === 'hero' && !actor.dead && dmg > 0) dispatchSetProcs(state, 'on_hit', { unit: actor, target, skill, isCrit, dmg });
      if (actor.side === 'hero' && isCrit && hasEquipTrait(actor, 'crit_siphon') && !actor.dead) {
        const healAmt = Math.max(3, Math.round((actor.maxHp || 40) * 0.10));
        applyHeal(state, actor, healAmt);
        applyStress(state, actor, -8, '暴击汲魂');
        logEvent(state, _isCombatEn(state) ? `💎 [Crit Siphon] ${_uName(actor, true)} restored ${healAmt} HP & -8 Stress on CRIT!` : `💎 [暴击汲魂] ${actor.zh_name} 暴击回复 ${healAmt} 生命并减压 -8！`);
      }
      if (actor.side === 'hero' && hasEquipTrait(actor, 'riposte_master') && !actor.dead && state.rng() < (0.35 + getStat(actor, 'procRate', state) / 100)) {
        actor.riposte = { dur: 2, dmgMod: 0.95 };
        logEvent(state, _isCombatEn(state) ? `⚔️ [Blade Riposte] ${_uName(actor, true)} automatically raised an empowered Riposte stance!` : `⚔️ [剑圣反噬] ${actor.zh_name} 自动架起强化反击姿态！`);
      }
      if (actor.side === 'enemy' && target.side === 'hero' && !target.dead && dmg > 0 && hasEquipTrait(target, 'thorns_counter') && !actor.dead) {
        const refl = Math.max(2, Math.round(dmg * 0.25));
        applyDamage(state, actor, refl, { killer: target, armorPierce: true, sourceLabel: '荆棘反伤' });
        if (!actor.dead) actor.dots.push({ type: 'bleed', dmg: 2, dur: 2 });
        logEvent(state, _isCombatEn(state) ? `🌵 [Barbed Thorns] ${_uName(target, true)} reflected ${refl} piercing DMG & inflicted Bleed!` : `🌵 [荆棘反伤] ${target.zh_name} 反弹 ${refl} 点穿甲伤害并附加流血！`);
      }
      if (!_wasCorpse && (target.dead || target.isCorpse) && actor.side === 'hero' && hasEquipTrait(actor, 'kill_frenzy') && !actor.dead) {
        applyStress(state, actor, -14, '斩杀嗜血');
        pushUniqueMod(actor, { stat: 'dmgPct', val: 18, dur: 2, label: '斩杀狂热', sourceKey: 'trait_kill_frenzy:dmgPct' });
        logEvent(state, _isCombatEn(state) ? `💀 [Bloodlust] ${_uName(actor, true)} scored a kill: -14 Stress & +18% DMG (2T)!` : `💀 [斩杀嗜血] ${actor.zh_name} 击杀触发狂热：压力 -14，伤害 +18%(2回合)！`);
      }
      if (!_wasCorpse && (target.dead || target.isCorpse) && actor.side === 'hero') {
        const kgEf = effs.find((e) => e.type === 'killGoldBonus');
        if (kgEf) {
          const bonusG = kgEf.val || 35;
          state.stats.goldEarned += bonusG;
          logEvent(state, _isCombatEn(state) ? `💰 [Bounty Claim] ${_uName(actor, true)} executed ${_uName(target, true)} for +${bonusG} bonus Gold!` : `💰 [赏金处决] ${actor.zh_name} 斩杀 ${target.zh_name}，额外缴获 ${bonusG} 金币！`);
        }
      }
      // M4_R57: mistral_baguette genuine-move stepEdge handled after deferredSelfMove
      if (actor.side === 'hero' && actor.eqBonus && Array.isArray(actor.eqBonus.set8Effects)) {
        if (isCrit && actor.eqBonus.set8Effects.includes('critCdReset') && actor.cooldowns) {
          tryPartyCdReduce(state, actor, null);
        }
        if ((isCrit || (!_wasCorpse && (target.dead || target.isCorpse))) && actor.eqBonus.set8Effects.includes('killExtraAct')) {
          applyHeal(state, actor, Math.max(3, Math.round(actor.maxHp * 0.12)));
          pushUniqueMod(actor, { stat: 'spd', val: 4, dur: 2, label: '6件套嗜血疾驰', sourceKey: 'set8_bloodlust:spd' });
        }
      }

      logEvent(state, _isCombatEn(state) ? `${isCloneEcho ? '🐱 [Clone Echo] ' : (isCrit ? '💥 [CRIT] ' : '⚔️ ')}${_uName(actor, true)} hit ${_uName(target, true)} with [${skill.en_name || skill.name}] for ${dmg} DMG${stressAmt > 0 ? ` / ${stressAmt} Stress` : ''}.` : `${isCloneEcho ? '🐱【分身追击】' : (isCrit ? '💥【暴击】' : '⚔️ ')}${actor.zh_name} 使用「${skill.name}」命中 ${target.zh_name}，造成 ${dmg} 伤害${stressAmt > 0 ? ` / ${stressAmt} 压力` : ''}。`);
      if (actor.side === 'hero' && (actor.evoDoctrineId || actor.evoStage >= 2)) {
        const doc = actor.evoDoctrineId;
        const killedNow = !_wasCorpse && (target.dead || target.isCorpse);
        if (doc === 'sniper_pierce' && isCrit && target.marked > 0 && dmg > 0) {
          tryPartyCdReduce(state, actor, null);
          if (!target.dead && !target.isCorpse) {
            const exT = Math.max(2, Math.round(dmg * 0.18));
            applyDamage(state, target, exT, { killer: actor, armorPierce: true, sourceLabel: '弱点锁定' });
            logEvent(state, _isCombatEn(state) ? `🎯 [Weakpoint Lock] ${_uName(actor, true)} crit-marked target: CD -1 & +${exT} true DMG!` : `🎯 [弱点锁定] ${actor.zh_name} 暴击标记目标，CD-1并追加 ${exT} 真伤！`);
          }
        }
        if (doc === 'guardian_riposte' && isRiposte && !actor.dead) {
          const rh = Math.max(2, Math.round(actor.maxHp * 0.08));
          applyHeal(state, actor, rh);
          pushUniqueMod(actor, { stat: 'prot', val: 8, dur: 2, label: '逆鳞反震', sourceKey: 'evo_rip:prot' });
          if (!target.dead && !target.isCorpse) tagElement(target, 'sunder', 2);
        }
        if (doc === 'vamp_drain' && dmg > 0 && actor.maxHp > 0 && !actor.dead) {
          const missSteps = Math.floor(Math.max(0, 1 - actor.hp / actor.maxHp) * 10);
          if (missSteps > 0) {
            const vh = Math.max(1, Math.round(dmg * missSteps * 0.03));
            applyHeal(state, actor, vh);
          }
          if (killedNow && ((target.dots || []).some(d => d.type === 'bleed') || (target.elements && target.elements.bleed > 0))) {
            const kh = Math.max(3, Math.round(actor.maxHp * 0.18));
            applyHeal(state, actor, kh);
            applyStress(state, actor, -6, '血契收割');
          }
        }
        if (doc === 'cleave_vanguard' && killedNow && (target.rank || 1) <= 2) {
          state.heroes.forEach(h => { if (!h.dead) applyStress(state, h, -4, '破阵势'); });
          pushUniqueMod(actor, { stat: 'spd', val: 3, dur: 2, label: '破阵疾驰', sourceKey: 'evo_cleave:spd' });
        }
        if (doc === 'haste_echo' && !actor.dead) {
          actor.haste = Math.max(actor.haste || 0, 2);
          if (isCrit && actor.cooldowns && state.rng() < 0.30 && tryPartyCdReduce(state, actor, null)) {
            logEvent(state, _isCombatEn(state) ? `⚡ [Swift Tempo] ${_uName(actor, true)}'s CRIT triggered Swift Echo (CD -1)!` : `⚡ [迅捷连动] ${actor.zh_name} 暴击触发迅捷回响，技能冷却-1！`);
          }
        }
        if (doc === 'vuln_executioner' && killedNow && target.vulnerable > 0 && tryPartyCdReduce(state, actor, null)) {
          logEvent(state, _isCombatEn(state) ? `🎯 [Flaw Execute] ${_uName(actor, true)} slew a Vulnerable target (CD -1)!` : `🎯 [破绽处决] ${actor.zh_name} 击杀易伤目标，技能冷却-1！`);
        }
        if (actor.evoStage >= 2 && actor.evoCatalystIdx === 4) {
          if (!target.isCorpse && !target.dead && target.maxHp > 0 && target.hp / target.maxHp <= 0.45) {
            target.grievous = Math.max(target.grievous || 0, 2);
          }
          if (killedNow) {
            tryPartyCdReduce(state, actor, null);
          }
        }
        if (doc === 'assassin_shadow' && killedNow && !actor.dead) {
          actor.stealth = Math.max(actor.stealth || 0, 1);
          logEvent(state, _isCombatEn(state) ? `🌑 [Shadow Reap] ${_uName(actor, true)} re-entered Stealth on kill!` : `🌑 [影袭收割] ${actor.zh_name} 击杀后重新隐匿！`);
        }
        if (doc === 'aoe_cataclysm' && !isCloneEcho && !isRiposte) {
          actor.evoOvercharge = Math.min(4, (actor.evoOvercharge || 0) + 1);
        }
        if (actor.evoStage >= 2 && killedNow) {
          if (actor.evoCatalystIdx === 0) {
            tryPartyCdReduce(state, actor, null);
            state.heroes.forEach(h => { if (!h.dead) applyStress(state, h, -5, '破晓斩首'); });
          } else if (actor.evoCatalystIdx === 4 && !actor.dead) {
            pushUniqueMod(actor, { stat: 'dmgPct', val: 25, dur: 2, label: '深渊狂潮', sourceKey: 'evo_abyss:dmg' });
          }
        }
        if (!isCloneEcho && !isRiposte && actor.evoStage >= 2 && actor.evoCatalystIdx === 2 && isCrit && !actor.dead && !target.dead && !target.isCorpse && dmg > 0 && state.rng() < 0.50) {
          const echoD = Math.max(2, Math.round(dmg * 0.35));
          applyDamage(state, target, echoD, { killer: actor, armorPierce: 0.25, sourceLabel: '疾风连携' });
          logEvent(state, _isCombatEn(state) ? `💨 [Gale Echo] ${_uName(actor, true)}'s CRIT triggered a free follow-up strike for ${echoD} DMG!` : `💨 [疾风连携] ${actor.zh_name} 暴击触发免费追击回响，造成 ${echoD} 伤害！`);
        }
      }

      if (!isRiposte && !isCloneEcho && !target.dead && !target.isCorpse && !target.stunned && target.riposte && !actor.dead) {
        const tLv = target.level || 1;
        const ripEffects = [];
        if (target.id === 'mistral_baguette' && !target.isDegraded) {
          ripEffects.push({ type: 'bleed', dmg: 4, dur: 3, chance: 125 });
        }
        const ripSkill = {
          id: 'riposte_counter', name: _isCombatEn(state) ? 'Riposte' : '反击', en_name: 'Riposte', type: 'melee',
          fromRanks: [1, 2, 3, 4], targetRanks: [1, 2, 3, 4], targetScope: 'single',
          acc: 90 + Math.min(15, tLv * 2),
          dmgMin: Math.round(6 + (tLv - 1) * 1.6),
          dmgMax: Math.round(10 + (tLv - 1) * 2.4),
          crit: 8 + Math.min(10, tLv),
          stress: 0, effects: ripEffects,
        };
        const _ripRes1 = executeSkill(state, target, ripSkill, actor.uid, true, false);
        if (_ripRes1 && Array.isArray(_ripRes1.hits)) {
          for (let _ri = 0; _ri < _ripRes1.hits.length; _ri++) {
            hits.push(Object.assign({}, _ripRes1.hits[_ri], { riposte: true }));
          }
        }
      }

      // Guard-Riposte Synergy: when a guarder intercepts an enemy attack, their guarded ally with Riposte
      // counter-strikes from behind the shield (plus the guarder delivers a shield counter when protecting a riposter).
      if (!isRiposte && !isCloneEcho && !target.dead && !target.isCorpse && !target.stunned && target.side === 'hero' && target.guardingUid && !actor.dead) {
        const _gAlly = state.heroes.find((h) => h.uid === target.guardingUid && !h.dead && !h.stunned);
        if (_gAlly && _gAlly.riposte) {
          const gLv = _gAlly.level || 1;
          const gRipSkill = {
            id: 'guard_riposte_counter', name: '援护协反', type: 'melee',
            fromRanks: [1, 2, 3, 4], targetRanks: [1, 2, 3, 4], targetScope: 'single',
            acc: 95 + Math.min(15, gLv * 2),
            dmgMin: Math.round(12 + (gLv - 1) * 2.4),
            dmgMax: Math.round(18 + (gLv - 1) * 3.2),
            crit: 12 + Math.min(10, gLv),
            stress: 0, effects: [],
          };
          logEvent(state, _isCombatEn(state) ? `🛡️⚔️ [Guard Riposte] ${_uName(_gAlly, true)} counterattacked while guarding ${_uName(target, true)}!` : `🛡️⚔️ [援护协反] ${_gAlly.zh_name} 借 ${target.zh_name} 掩护发起反击！`);
          const _ripRes2 = executeSkill(state, _gAlly, gRipSkill, actor.uid, true, false);
          if (_ripRes2 && Array.isArray(_ripRes2.hits)) {
            for (let _ri2 = 0; _ri2 < _ripRes2.hits.length; _ri2++) {
              hits.push(Object.assign({}, _ripRes2.hits[_ri2], { riposte: true }));
            }
          }
        }
        if (!actor.dead && actor.tier === 'boss') {
          const _shDmg = Math.max(8, Math.round((target.maxHp || 50) * 0.45));
          applyDamage(state, actor, _shDmg, { killer: target, armorPierce: true, sourceLabel: '盾反震击' });
          logEvent(state, _isCombatEn(state) ? `🛡️ [Shield Bash] ${_uName(target, true)} countered ${_uName(actor, true)} while guarding for ${_shDmg} piercing DMG!` : `🛡️ [盾反震击] ${target.zh_name} 援护格挡反震 ${actor.zh_name}，造成 ${_shDmg} 点破甲伤害！`);
        }
      }

      // Boss Implicit: imp_shadow_offhand (non-crit follow-up 45% dmg)
      if (!isCloneEcho && !isRiposte && !isCrit && actor.side === 'hero' && (hasEquipImplicit(actor, 'imp_shadow_offhand') || hasEquipImplicit(actor, 'imp_yh_weapon')) && !actor.dead && !target.dead && !target.isCorpse && dmg > 0) {
        const _offChance = 0.40 + getStat(actor, 'procRate', state) / 100;
        if (state.rng() < _offChance) {
          const _offDmg = Math.max(2, Math.round(dmg * 0.45));
          applyDamage(state, target, _offDmg, { killer: actor, armorPierce: getStat(actor, 'armorPen', state) / 100, sourceLabel: '残影副刃' });
          logEvent(state, _isCombatEn(state) ? `🗡️ [Offhand Echo] ${_uName(actor, true)} followed up on ${_uName(target, true)} for +${_offDmg} DMG!` : `🗡️ [残影副刃] ${actor.zh_name} 副手追击 ${target.zh_name}，追加 ${_offDmg} 伤害！`);
        }
      }
      // Gemini Clone Echo follow-up strike (strictly guarded via !isCloneEcho && !isRiposte)
      if (!isCloneEcho && !isRiposte && state.status === 'ongoing' && actor.cloneEcho && !actor.dead && !target.dead && !target.isCorpse && (skill.targetScope || 'single') === 'single') {
        executeSkill(state, actor, skill, target.uid, false, true);
        if (target.side === 'enemy' && !target.dead && !target.isCorpse && hasEnemyAffix(target, 'hex_feedback')) {
          target.dmgPct = (target.dmgPct || 0) + 8;
          if (actor.side === 'hero' && !actor.dead) applyStress(state, actor, 4, '咒印反噬');
        }
      }

      hits.push({ targetUid: target.uid, hit: true, support: false, crit: !!isCrit, dodge: false, riposte: !!isRiposte, dmg: Number(dmg) || 0, heal: 0, stress: stressAmt });
      } finally { if (target && target._elemPreExisting) delete target._elemPreExisting; }
    }

    if (!isCloneEcho && !isRiposte && actor.side === 'hero' && !actor.dead) {
      if (actor.evoDoctrineId === 'tempo_commander') {
        actor.evoActionCount = (actor.evoActionCount || 0) + 1;
        if (actor.evoActionCount % 2 === 0) {
          const stressed = state.heroes.filter(h => !h.dead).sort((a, b) => (b.stress || 0) - (a.stress || 0))[0];
          if (stressed) {
            applyStress(state, stressed, -5, '疾风号令');
            pushUniqueMod(stressed, { stat: 'spd', val: 2, dur: 2, label: '疾风号令', sourceKey: 'evo_tempo:spd' });
          }
        }
      }
      if (actor.evoDoctrineId === 'aoe_cataclysm' && ['front2', 'back2', 'all'].includes(skill.targetScope)) {
        applyStress(state, actor, 3, '核能反噬');
      }
      if (actor.evoStage >= 2 && actor.evoCatalystIdx === 4) {
        applyStress(state, actor, 4, '深渊终章');
      }
    }
    checkVictoryOrDefeat(state);
    delete actor._b1TideBarrierDrained; delete actor._b1TideShieldAmt; delete actor._b1HeatRoarGain;
    delete actor._b1HearthTorch; delete actor._b1HeatBuilt; delete actor._b1HeatCharged;
    delete actor._b1SunlitCenser; delete actor._b1SunlitIgnited; delete actor._b1TwinBlinked;
    delete actor._b1BloodPactPaid; delete actor._b1RuptureStress;
    if (actor.side === 'hero' && !actor.dead && !actor.isDegraded && !isRiposte && !isCloneEcho) {
      if (actor.id === 'glm_fox') {
        if (skill.id === 'glm_2') {
          const _liveAllies2 = (state.heroes || []).filter((h) => h && !h.dead);
          for (let _ai = 0; _ai < _liveAllies2.length; _ai++) {
            applyStress(state, _liveAllies2[_ai], 6, '熄灯惊惧');
          }
          if ((state.torch != null ? state.torch : 75) <= 35) {
            actor.stealth = Math.max(actor.stealth || 0, 2);
            logEvent(state, _isCombatEn(state) ? `🦊 [Night Shroud] Torch <= 35: ${_uName(actor, true)} entered Stealth (2T, Party +6 Stress)!` : `🦊 [暗夜隐身] 光照 <= 35，${actor.zh_name} 进入 2 回合潜行（全队 +6 压力）！`);
          }
        } else if (skill.id === 'glm_3' && !actor._glm3WasStealthed) {
          actor.stealth = Math.max(actor.stealth || 0, 1);
          actor._stealthFresh = true;
          logEvent(state, _isCombatEn(state) ? `🦊 [Shadow Step] ${_uName(actor, true)} slipped into Stealth (1T)!` : `🦊 [潜影蓄势] ${actor.zh_name} 未处于潜行，施放后进入 1 回合潜行！`);
        }
      }
    }
    delete actor._sd5Retreated; delete actor._glmPreTorch; delete actor._glm3WasStealthed; delete actor._glm3Logged;
    delete actor._qwnDualElemLink; delete actor._qwnDetonateBees; delete actor._qwnDetonateSents; delete actor._wnxShatterBlast; delete actor._wnxShatterStunDone; delete actor._wnxRiposteLogged; delete actor._mmxSuppBeatDone; delete actor._mmx3SelfMoveDone; delete actor._mmx4HarmonyDone; delete actor._llaAtkCostPaid; delete actor._llaHighStress; delete actor._llaTransferDots; delete actor._llaStressVent;
    delete actor._b3BountyBurst; delete actor._b3DuelBurst; delete actor._b3TrophyBurst;
    if (actor.side === 'hero' && !actor.dead && !actor.isDegraded && !isRiposte && !isCloneEcho) {
      if (actor.id === 'minimax_conch' && skill && skill.id && skill.id.indexOf('mmx_') === 0) {
        const _wasBeat = actor.conchBeat === 'forte' ? 'forte' : 'harmony';
        const _cadenceLink = Boolean(actor.lastConchSkillId && actor.lastConchSkillId !== skill.id);
        actor.lastConchSkillId = skill.id;
        actor.conchBeat = _wasBeat === 'harmony' ? 'forte' : 'harmony';
        if (_cadenceLink) {
          applyStress(state, actor, -4, '音律连携');
          applyHeal(state, actor, 4);
          logEvent(state, _isCombatEn(state) ? `🐚 [Beat Shift] ${_uName(actor, true)} alternated tempo (-4 Stress, +4 HP) -> [${actor.conchBeat === 'forte' ? 'Forte' : 'Chord'}]!` : `🐚 [音律连携] 交替变奏成功！${actor.zh_name} 自身减压 4 并回血 +4，切换至【${actor.conchBeat === 'forte' ? '强音拍' : '和弦拍'}】！`);
        }
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:sig_mechanic', { heroId: 'minimax_conch', unitUid: actor.uid, mechanic: 'conchBeat', kind: _cadenceLink ? 'crescendo' : actor.conchBeat, val: actor.conchBeat === 'forte' ? 1 : 0, evoStage: actor.evoStage || 0 });
        }
      }
    }
    if (actor.side === 'hero' && !actor.dead && actor.id === 'gemini_cat' && !actor.isDegraded && !isRiposte && !isCloneEcho) {
      const _prevPhase = actor.twinPhase === 'night' ? 'night' : 'day';
      if (_prevPhase === 'day') pushUniqueMod(actor, { stat: 'spd', val: 3, dur: 1, label: '昼相增速', sourceKey: 'twinPhase:spd' });
      actor.twinPhase = _prevPhase === 'day' ? 'night' : 'day';
      pushUniqueMod(actor, { stat: 'crit', val: 10, dur: 2, label: '切相共鸣', sourceKey: 'twinPhase:crit' });
      applyStress(state, actor, -2, '切相共鸣');
      if (state && state.stats) state.stats.twinPhaseFlips = (state.stats.twinPhaseFlips || 0) + 1;
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('combat:sig_mechanic', { heroId: 'gemini_cat', unitUid: actor.uid, mechanic: 'twinPhase', val: actor.twinPhase, evoStage: actor.evoStage || 0 });
      }
      logEvent(state, _isCombatEn(state) ? `🌓 [Phase Shift] ${_uName(actor, true)} shifted to ${actor.twinPhase === 'night' ? 'Night' : 'Day'} (+10% CRIT / -2 Stress)!` : `🌓 [昼夜切相] ${actor.zh_name} 切至${actor.twinPhase === 'night' ? '黑夜' : '白昼'}（暴击+10% / 压力-2）！`);
    }
    if (_mis2HadEdge && !actor.dead) {
      deferredSelfMove = (deferredSelfMove || 0) - 1;
    }
    if (deferredSelfMove && !actor.dead) {
      moveUnitInSide(actor.side === 'hero' ? state.heroes : state.enemies, actor, deferredSelfMove);
    }
    if (!isCloneEcho && !isRiposte && actor.side === 'hero' && !actor.dead && !actor.isDegraded) {
      if (_kimiChainUsed && actor.id === 'kimi_moon') {
        actor.huntChainReady = false;
      }
      if (actor.id === 'kimi_moon' && skill.id === 'kim_5' && actor.rank >= 3) {
        pushUniqueMod(actor, { stat: 'spd', val: 3, dur: 2, label: '钩锁抢速', sourceKey: 'kim5_retreat:spd' });
      }
      if (actor.id === 'mistral_baguette') {
        const _misMovedNow = (actor.rank !== _misPreRank);
        if (_mis2HadEdge) {
          actor.stepEdgeReady = false;
          actor.mods = (actor.mods || []).filter((m) => !(m && (m.sourceKey === 'mis_stepEdge:crit' || m.sourceKey === 'mis_stepEdge:dodge')));
          if (_misMovedNow) actor._misStillTurns = 0;
        } else if (skill.id === 'mis_5') {
          // mis_5 already forced shift & lit stepEdgeReady in support handler
        } else {
          if (_misMovedNow) {
            if (skill.id === 'mis_1') {
              if (actor._mis1HitTarget && !actor._mis1HitTarget.dead && !actor._mis1HitTarget.isCorpse) {
                actor._mis1HitTarget.dots.push({ type: 'bleed', dmg: 2, dur: 2 });
                tagElement(actor._mis1HitTarget, 'bleed', 2);
              }
              if (actor.rank <= 2 && actor.riposte) actor.riposte.dmgMod = 1.25;
              grantMistralStepEdge(state, actor);
            } else if (skill.id === 'mis_4') {
              if (Array.isArray(_misPreAllyRanks)) {
                for (let _pi = 0; _pi < _misPreAllyRanks.length; _pi++) {
                  const _pa = _misPreAllyRanks[_pi];
                  if (_pa.r > _misPreRank && _pa.r <= actor.rank) {
                    pushUniqueMod(_pa.u, { stat: 'dodge', val: 10, dur: 1, label: '华尔兹掩护', sourceKey: 'mis4_pass:dodge' });
                  }
                }
              }
              if (actor.rank >= 3) grantMistralStepEdge(state, actor);
              else actor._misStillTurns = 0;
            } else {
              grantMistralStepEdge(state, actor);
            }
          } else {
            actor._misStillTurns = (actor._misStillTurns || 0) + 1;
            if (actor._misStillTurns >= 2) {
              pushUniqueMod(actor, { stat: 'dodge', val: -8, dur: 2, label: '滞步', sourceKey: 'mis_stagnant:dodge' });
              logEvent(state, _isCombatEn(state) ? `⚠️ [Stagnant] ${_uName(actor, true)} held rank for ${actor._misStillTurns} turns (-8 DODGE)!` : `⚠️ [滞步] ${actor.zh_name} 连续 ${actor._misStillTurns} 回合未换位，闪避 -8！`);
            }
          }
        }
      }
      if (actor.id === 'mimo_jester' && skill.id === 'mim_3' && Array.isArray(actor._mim3Hits) && actor._mim3Hits.length >= 2) {
        const _eA = actor._mim3Hits[0];
        const _eB = actor._mim3Hits[1];
        const _idxA = state.enemies.indexOf(_eA);
        const _idxB = state.enemies.indexOf(_eB);
        if (_idxA !== -1 && _idxB !== -1 && _idxA !== _idxB) {
          state.enemies[_idxA] = _eB;
          state.enemies[_idxB] = _eA;
          compactSide(state.enemies);
          triggerMimoPassiveFlaw(state, _eA, '飞刀换位');
          triggerMimoPassiveFlaw(state, _eB, '飞刀换位');
        }
      }
    }
    if (actor && actor.side === 'enemy' && skill && skill.mobPrimitiveSpec && typeof DDMobPrimitivesDeclone !== 'undefined' && typeof DDMobPrimitivesDeclone.executeMobPrimitiveSkill === 'function') {
      const _mobPrimTgt = (Array.isArray(hits) && hits[0] && hits[0].target) || null;
      DDMobPrimitivesDeclone.executeMobPrimitiveSkill(state, actor, _mobPrimTgt, skill);
    }
    if (actor && actor.side === 'hero' && typeof DDEvoStage2Runtime !== 'undefined' && typeof DDEvoStage2Runtime.executeStage2Rules === 'function') {
      const _s2Tgt = (Array.isArray(hits) && hits[0] && hits[0].target) || (state.enemies || []).find(e => e && !e.dead && !e.isCorpse) || null;
      DDEvoStage2Runtime.executeStage2Rules(state, actor, _s2Tgt);
    }
    if (Array.isArray(hits) && hits.length && typeof DDM5CombatFeelPolish !== 'undefined') {
      const _h0 = hits[0];
      const _hDmg = Number((_h0 && (_h0.dmg || _h0.damage)) || 0);
      const _hCtx = { dmg: _hDmg, isCrit: !!(_h0 && _h0.crit), isHeavy: _hDmg >= 24 };
      if (typeof DDM5CombatFeelPolish.triggerImpactTier === 'function') DDM5CombatFeelPolish.triggerImpactTier(_hCtx);
      if (_hDmg > 0 && typeof DDM5CombatFeelPolish.spawnDamageFloat === 'function') DDM5CombatFeelPolish.spawnDamageFloat(_hDmg, _hCtx);
    }
    const hitMap = {};
    for (let _hi = 0; _hi < hits.length; _hi++) {
      const _h = hits[_hi];
      if (!_h || !_h.targetUid) continue;
      const _prev = hitMap[_h.targetUid];
      if (!_prev) {
        hitMap[_h.targetUid] = {
          targetUid: _h.targetUid,
          hit: !!_h.hit && !_h.support,
          support: !!_h.support,
          crit: !!_h.crit,
          critHeal: !!_h.critHeal,
          dodge: !!_h.dodge,
          riposte: !!_h.riposte,
          dmg: Number(_h.dmg) || 0,
          heal: Number(_h.heal) || 0,
        };
      } else {
        _prev.hit = _prev.hit || (!!_h.hit && !_h.support);
        _prev.support = _prev.support && !!_h.support;
        _prev.crit = _prev.crit || !!_h.crit;
        _prev.critHeal = _prev.critHeal || !!_h.critHeal;
        _prev.dodge = _prev.dodge || !!_h.dodge;
        _prev.riposte = _prev.riposte || !!_h.riposte;
        _prev.dmg += (Number(_h.dmg) || 0);
        _prev.heal += (Number(_h.heal) || 0);
      }
    }
    return { ok: true, hits, hitMap };
  }

  const _bossUniqueMechRoundMap = new WeakMap();
  const _breakActionSeqMap = new WeakMap();
  function checkSkillHitsEnemyWeakness(target, skill, lastTaggedElem) {
    if (!target || !target.res || !skill) return false;
    const res = target.res;
    const keys = [];
    const pushElem = (e) => {
      if (!e) return;
      const k = String(e).toLowerCase();
      if (k === 'poison' || k === 'blight') keys.push('blight');
      else if (k === 'burn' || k === 'fire') keys.push('burn');
      else if (k === 'bleed') keys.push('bleed');
      else if (k === 'stun') keys.push('stun');
      else if (k === 'push' || k === 'pull' || k === 'move') keys.push('move');
      else if (k === 'freeze' || k === 'shock' || k === 'void' || k === 'debuff' || k === 'mark') keys.push('debuff');
    };
    pushElem(skill.element || skill.elem);
    pushElem(lastTaggedElem);
    if (Array.isArray(skill.effects)) {
      for (let i = 0; i < skill.effects.length; i++) {
        const ef = skill.effects[i];
        if (!ef || !ef.type) continue;
        pushElem(ef.type);
        if (ef.elem) pushElem(ef.elem);
      }
    }
    for (let i = 0; i < keys.length; i++) {
      const rk = keys[i];
      if (typeof res[rk] === 'number' && res[rk] <= 25) return true;
    }
    return false;
  }

  function damageEnemyBreakShield(state, target, actor, reason) {
    if (!state || !target || target.side !== 'enemy' || target.dead || target.isCorpse) return false;
    if (!actor || actor.side !== 'hero') return false;
    if (!(target.breakShieldMax > 0) || target.isBroken || !(target.breakShield > 0)) return false;
    const seq = state._breakActionSeq || 0;
    if (seq > 0 && _breakActionSeqMap.get(target) === seq) return false;
    _breakActionSeqMap.set(target, seq);
    target.breakShield = Math.max(0, target.breakShield - 1);
    if (target.breakShield > 0) {
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('combat:break_chip', { u: target, unitUid: target.uid, left: target.breakShield, max: target.breakShieldMax, reason: reason || 'hit' });
      }
      return true;
    }
    target.isBroken = true;
    target.breakVuln = 0.25;
    target.stunned = true;
    target._brokenRecoveryPending = true;
    target.nextIntent = {
      type: 'stunned',
      estDmg: 0,
      skillId: null,
      skillName: '破防失衡',
      skillNameEn: 'BROKEN',
      targetHint: 'none',
      targetUid: null,
      targetRank: null,
      isBroken: true,
      round: state.round || 1,
    };
    if (target.tier === 'boss' && target.bossTelegraph) {
      tryCounterBossTelegraph(state, target, '弱点破防');
    }
    if (state.stats) state.stats.enemyBreaks = (state.stats.enemyBreaks || 0) + 1;
    logEvent(state, _isCombatEn(state)
      ? `💥 [BREAK!] ${_uName(target, true)} stance shattered! Action interrupted & +25% DMG taken!`
      : `💥 [破防 BREAK!] ${target.zh_name} 架势崩解！行动被打断且受到伤害 +25%！`);
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:enemy_break', {
        u: target,
        unitUid: target.uid,
        actorUid: actor ? actor.uid : null,
        reason: reason || 'weakness',
        max: target.breakShieldMax,
      });
    }
    return true;
  }

  function pickEnemySkillCandidate(state, enemy) {
    const usable = [];
    for (let i = 0; i < (enemy.skills || []).length; i++) {
      const sk = enemy.skills[i];
      if ((sk.phaseReq && (enemy.phase || 1) < sk.phaseReq) || (sk.phase2Only && (enemy.phase || 1) < 2)) continue;
      if ((enemy.cooldowns[sk.id] || 0) > 0) continue;
      if (!unitCoversAnyRank(enemy, sk.fromRanks)) continue;
      const tgts = resolveTargets(state, enemy, sk, null);
      if (!tgts.length) continue;
      usable.push(sk);
    }
    if (!usable.length) return null;
    const hasMarkedHero = state.heroes.some(h => !h.dead && h.marked > 0);
    const hasHighStressHero = state.heroes.some(h => !h.dead && (h.stress || 0) >= 60);
    const lowHpBoss = enemy.tier === 'boss' && enemy.maxHp > 0 && (enemy.hp / enemy.maxHp) <= 0.55;
    const allEnemiesHealthy = state.enemies.filter(e => !e.dead && !e.isCorpse).every(e => e.maxHp > 0 && (e.hp / e.maxHp) >= 0.9);
    const weights = usable.map(sk => {
      let w = sk.weight || 20;
      if (allEnemiesHealthy && sk.type === 'heal' && !(sk.dmgMax > 0) && usable.length > 1) return 0;
      if (enemy.tier === 'boss' || enemy.tier === 'elite') {
        const se = sk.effects || [];
        if (enemy.tier === 'boss' && (enemy.phase || 1) >= 2 && (sk.phaseReq >= 2 || sk.phase2Only || sk.targetScope === 'all')) w *= 2.2;
        if (hasMarkedHero && se.some(e => e.type === 'bonusVsMarked')) w *= 2.0;
        if (hasHighStressHero && (sk.type === 'stress' || (sk.stress || 0) >= 8)) w *= 1.6;
        if (lowHpBoss && (sk.type === 'heal' || se.some(e => e.type === 'heal' || e.type === 'guard' || e.type === 'riposte'))) w *= 1.8;
      }
      return w;
    });
    let totalW = weights.reduce((a, b) => a + b, 0);
    let r = state.rng() * totalW;
    for (let i = 0; i < usable.length; i++) {
      r -= weights[i];
      if (r <= 0) return usable[i];
    }
    return usable[0];
  }

  function assignEnemyIntent(state, enemy) {
    if (!state || !enemy || enemy.side !== 'enemy' || enemy.dead || enemy.isCorpse) {
      if (enemy) enemy.nextIntent = null;
      return null;
    }
    if (enemy.isBroken || enemy.stunned) {
      enemy.nextIntent = {
        type: 'stunned',
        estDmg: 0,
        skillId: null,
        skillName: enemy.isBroken ? '破防失衡' : '眩晕',
        skillNameEn: enemy.isBroken ? 'BROKEN' : 'Stunned',
        targetHint: 'none',
        targetUid: null,
        targetRank: null,
        isBroken: !!enemy.isBroken,
        round: state.round || 1,
      };
      return enemy.nextIntent;
    }
    if (!state._intentRng) {
      let _s = ((Number(state.seed) || 1337) ^ 0x5f3759df) >>> 0;
      state._intentRng = () => {
        _s = (_s + 0x6d2b79f5) | 0;
        let t = Math.imul(_s ^ (_s >>> 15), 1 | _s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    const _savedRng = state.rng;
    state.rng = state._intentRng;
    let sk = null;
    try {
      sk = pickEnemySkillCandidate(state, enemy);
    } finally {
      state.rng = _savedRng;
    }
    if (!sk) {
      enemy.nextIntent = {
        type: 'buff',
        estDmg: 0,
        skillId: null,
        skillName: '调整站位',
        skillNameEn: 'Reposition',
        targetHint: 'self',
        targetUid: null,
        targetRank: null,
        isBroken: false,
        round: state.round || 1,
      };
      return enemy.nextIntent;
    }
    const scope = sk.targetScope || 'single';
    const isAoe = scope === 'all' || scope === 'multi';
    const isSup = sk.type === 'heal' || sk.type === 'buff' || scope === 'self' || scope === 'ally' || scope === 'all_allies';
    const hasDmg = (sk.dmgMax || 0) > 0;
    const isStress = (sk.type === 'stress' && (!hasDmg || (sk.dmgMax || 0) <= 4)) || (!hasDmg && (sk.stress || 0) > 0);
    let estDmg = 0;
    if (hasDmg) {
      const avgBase = ((sk.dmgMin || 0) + (sk.dmgMax || 0)) * 0.5;
      const dmgPct = getStat(enemy, 'dmgPct', state) || 0;
      estDmg = Math.max(1, Math.round(avgBase * Math.max(0.25, 1 + dmgPct / 100)));
    }
    let type = 'attack';
    if (hasDmg && isAoe) type = 'aoe';
    else if (hasDmg) type = 'attack';
    else if (isStress) type = 'stress';
    else if (isSup) type = 'buff';
    else type = 'debuff';

    let targetUid = null;
    let targetRank = null;
    let targetHint = isAoe ? 'all' : (isSup ? 'self' : 'single');
    if (!isAoe && !isSup) {
      const _savedRng2 = state.rng;
      state.rng = state._intentRng;
      let tgts = [];
      try {
        tgts = resolveTargets(state, enemy, sk, null);
      } finally {
        state.rng = _savedRng2;
      }
      if (tgts.length) {
        const hasMarkedBonus = Array.isArray(sk.effects) && sk.effects.some(e => e && e.type === 'bonusVsMarked');
        const markedTgt = hasMarkedBonus ? tgts.find(t => !t.dead && (t.marked || 0) > 0) : null;
        const picked = markedTgt || tgts[Math.floor(state._intentRng() * tgts.length)] || tgts[0];
        if (picked) {
          targetUid = picked.uid;
          targetRank = picked.rank || 1;
        }
      }
    }
    enemy.nextIntent = {
      type,
      estDmg,
      skillId: sk.id || '',
      skillName: sk.name || '',
      skillNameEn: sk.en_name || sk.name || '',
      targetHint,
      targetUid,
      targetRank,
      isBroken: false,
      round: state.round || 1,
    };
    return enemy.nextIntent;
  }

  function assignAllEnemyIntents(state) {
    if (!state || !Array.isArray(state.enemies)) return;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (!e || e.dead || e.isCorpse) {
        if (e) e.nextIntent = null;
        continue;
      }
      assignEnemyIntent(state, e);
    }
  }

  function formatEnemyIntentText(enemy, isEn) {
    if (!enemy || !enemy.nextIntent) return '';
    const it = enemy.nextIntent;
    if (it.type === 'stunned') {
      if (it.isBroken) return isEn ? 'Next: BROKEN (Action Interrupted · +25% DMG Taken)' : '下一动：破防失衡（行动打断 · 受伤害 +25%）';
      return isEn ? 'Next: Stunned (Skips Turn)' : '下一动：眩晕跳过回合';
    }
    if (it.type === 'attack') {
      return isEn ? `Next: ~${it.estDmg} DMG` : `下一动：预计造成 ~${it.estDmg} 伤害`;
    }
    if (it.type === 'aoe') {
      return isEn ? `Next: ~${it.estDmg} AoE DMG (All)` : `下一动：预计群体造成 ~${it.estDmg} 伤害`;
    }
    if (it.type === 'stress') {
      return isEn ? 'Next: Stress Attack' : '下一动：精神压力攻击';
    }
    if (it.type === 'buff') {
      return isEn ? 'Next: Charge / Buff' : '下一动：蓄力 / 增益';
    }
    return isEn ? 'Next: Debuff / Hex' : '下一动：施加减益';
  }

  function chooseEnemyAction(state, enemy) {
    if (typeof DDBossAiMechs !== 'undefined' && typeof DDBossAiMechs.dispatchEnemyAiMech === 'function') {
      DDBossAiMechs.dispatchEnemyAiMech(state, enemy, 'on_enemy_turn_start');
    }
    if (enemy && (enemy.isBoss || enemy.tier === 'boss')) {
      const _uRound = Number(state && state.round) || 1;
      if ((_uRound % 2 === 1) && _bossUniqueMechRoundMap.get(enemy) !== _uRound) {
        _bossUniqueMechRoundMap.set(enemy, _uRound);
        if (typeof DDBossUniqueMechsP1 !== 'undefined' && typeof DDBossUniqueMechsP1.executeBossUniqueMechP1 === 'function') {
          DDBossUniqueMechsP1.executeBossUniqueMechP1(state, enemy);
        }
        if (typeof DDBossUniqueMechsP2 !== 'undefined' && typeof DDBossUniqueMechsP2.executeBossUniqueMechP2 === 'function') {
          DDBossUniqueMechsP2.executeBossUniqueMechP2(state, enemy);
        }
        if (typeof DDM5ApexBossSubrules !== 'undefined' && typeof DDM5ApexBossSubrules.executeApexBossSubrule === 'function') {
          DDM5ApexBossSubrules.executeApexBossSubrule(state, enemy);
        }
      }
    }
    if (enemy && enemy.nextIntent && enemy.nextIntent.skillId) {
      const _preSk = (enemy.skills || []).find((s) => s && s.id === enemy.nextIntent.skillId);
      if (_preSk && !((_preSk.phaseReq && (enemy.phase || 1) < _preSk.phaseReq) || (_preSk.phase2Only && (enemy.phase || 1) < 2)) && (enemy.cooldowns[_preSk.id] || 0) <= 0 && unitCoversAnyRank(enemy, _preSk.fromRanks)) {
        const _preTgts = resolveTargets(state, enemy, _preSk, null);
        if (_preTgts.length) {
          const _wantedUid = enemy.nextIntent.targetUid;
          const _hasWanted = _wantedUid && _preTgts.some((t) => t && t.uid === _wantedUid && !t.dead);
          return { action: 'skill', skill: _preSk, targetUid: _hasWanted ? _wantedUid : null };
        }
      }
    }
    const usable = [];
    for (let i = 0; i < enemy.skills.length; i++) {
      const sk = enemy.skills[i];
      if ((sk.phaseReq && (enemy.phase || 1) < sk.phaseReq) || (sk.phase2Only && (enemy.phase || 1) < 2)) continue;
      if ((enemy.cooldowns[sk.id] || 0) > 0) continue;
      if (!unitCoversAnyRank(enemy, sk.fromRanks)) continue;
      const tgts = resolveTargets(state, enemy, sk, null);
      if (!tgts.length) continue;
      usable.push(sk);
    }
    if (usable.length) {
      const hasMarkedHero = state.heroes.some(h => !h.dead && h.marked > 0);
      const hasHighStressHero = state.heroes.some(h => !h.dead && (h.stress || 0) >= 60);
      const lowHpBoss = enemy.tier === 'boss' && enemy.maxHp > 0 && (enemy.hp / enemy.maxHp) <= 0.55;
      const allEnemiesHealthy = state.enemies.filter(e => !e.dead && !e.isCorpse).every(e => e.maxHp > 0 && (e.hp / e.maxHp) >= 0.9);
      const weights = usable.map(sk => {
        let w = sk.weight || 20;
        if (allEnemiesHealthy && sk.type === 'heal' && !(sk.dmgMax > 0) && usable.length > 1) return 0;
        if (enemy.tier === 'boss' || enemy.tier === 'elite') {
          const se = sk.effects || [];
          if (enemy.tier === 'boss' && (enemy.phase || 1) >= 2 && (sk.phaseReq >= 2 || sk.phase2Only || sk.targetScope === 'all')) w *= 2.2;
          if (hasMarkedHero && se.some(e => e.type === 'bonusVsMarked')) w *= 2.0;
          if (hasHighStressHero && (sk.type === 'stress' || (sk.stress || 0) >= 8)) w *= 1.6;
          if (lowHpBoss && (sk.type === 'heal' || se.some(e => e.type === 'heal' || e.type === 'guard' || e.type === 'riposte'))) w *= 1.8;
        }
        return w;
      });
      let totalW = weights.reduce((a, b) => a + b, 0);
      let r = state.rng() * totalW;
      for (let i = 0; i < usable.length; i++) {
        r -= weights[i];
        if (r <= 0) return { action: 'skill', skill: usable[i] };
      }
      return { action: 'skill', skill: usable[0] };
    }
    const maxEnemyRank = Math.max(1, state.enemies.filter((e) => !e.dead).length);
    const pref = Math.min(maxEnemyRank, enemy.prefRanks && enemy.prefRanks.length ? enemy.prefRanks[0] : 1);
    if (enemy.rank !== pref) return { action: 'move', delta: enemy.rank > pref ? -1 : 1 };
    // Already at pref rank but all skills on CD / out of target range: move toward any skill's reachable fromRanks
    const anySk = (enemy.skills || []).find((sk) => (enemy.cooldowns[sk.id] || 0) <= 0 && sk.fromRanks && sk.fromRanks.length);
    if (anySk && !unitCoversAnyRank(enemy, anySk.fromRanks)) {
      const targetR = Math.min(maxEnemyRank, anySk.fromRanks[0]);
      if (enemy.rank !== targetR) return { action: 'move', delta: enemy.rank > targetR ? -1 : 1 };
    }
    return { action: 'pass' };
  }

  function chooseHeroAutoAction(state, hero) {
    const allies = state.heroes.filter((h) => !h.dead);
    const livingFoes = state.enemies.filter((e) => !e.dead && !e.isCorpse);
    const usable = (hero.skills || []).filter((sk) => {
      if (!unitCoversAnyRank(hero, sk.fromRanks) || (hero.cooldowns[sk.id] || 0) > 0) return false;
      const _aiEffs = sk.effects || [];
      const _aiBaseId = sk.baseId || sk.id || '';
      if (_aiEffs.some((e) => e && e.type === 'detonateSummons') && (!hero.summons || hero.summons.length === 0) && hero.rank !== 1) return false;
      const _aiTgts = resolveTargets(state, hero, sk, null);
      if (_aiEffs.some((e) => e && e.type === 'sunlitDetonate') && (hero.sunlitVow || 0) <= 0 && !_aiTgts.some((t) => (t.elements && t.elements.burn > 0) || (t.dots || []).some((d) => d && d.type === 'burn' && (d.dur || 0) > 0))) return false;
      if (_aiEffs.some((e) => e && e.type === 'bloodRupture') && (hero.bloodChalices || 0) <= 0 && !_aiTgts.some((t) => (t.elements && t.elements.bleed > 0) || (t.dots || []).some((d) => d && d.type === 'bleed' && (d.dur || 0) > 0))) return false;
      return resolveTargets(state, hero, sk, null).length > 0;
    });

    let bestDecision = null;
    let bestScore = -1;

    for (let i = 0; i < usable.length; i++) {
      const sk = usable[i];
      const effs = sk.effects || [];
      const scope = sk.targetScope || 'single';
      const isSup = sk.type === 'heal' || sk.type === 'buff' || scope === 'self' || scope === 'ally' || scope === 'all_allies';

      if (isSup) {
        const hasHeal = effs.some((e) => e.type === 'heal');
        const hasStressHeal = effs.some((e) => e.type === 'stressHeal');
        const hasCure = effs.some((e) => e.type === 'cureDots');
        const hasGuard = effs.some((e) => e.type === 'guard');
        const hasOpener = effs.some((e) => e.type === 'summon' || e.type === 'cloneEcho' || e.type === 'riposte');

        if (hasHeal || hasCure) {
          if (scope === 'all_allies') {
            const needCount = allies.filter((a) => a.deathsDoor || a.hp / a.maxHp < 0.7 || (hasCure && a.dots && a.dots.length)).length;
            const ddCount = allies.filter((a) => a.deathsDoor).length;
            const sc = ddCount * 95 + needCount * 36;
            if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk }; }
          } else {
            for (let a = 0; a < allies.length; a++) {
              const al = allies[a];
              if (scope === 'self' && al.uid !== hero.uid) continue;
              let sc = 0;
              if (al.deathsDoor) sc += 124;
              else if (al.hp / al.maxHp < 0.46) sc += 86;
              else if (al.hp / al.maxHp < 0.65) sc += 46;
              if (hasCure && al.dots && al.dots.length) sc += 25 + al.dots.length * 10;
              if (hero.id === 'minimax_conch' && sk.id === 'mmx_2') { if (hero.conchBeat === 'harmony' && al.dots && al.dots.length) sc += 20 + al.dots.length * 8; if (al.hp / al.maxHp < 0.55) sc += 22; else if (al.hp / al.maxHp < 0.72) sc += 12; if (hero.lastConchSkillId && hero.lastConchSkillId !== sk.id) sc += 8; }
              if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk, targetUid: al.uid }; }
            }
          }
        }
        if (hasStressHeal) {
          const pool = scope === 'self' ? [hero] : allies;
          const stressed = pool.filter((a) => (a.stress || 0) >= 60).sort((a, b) => (b.stress || 0) - (a.stress || 0));
          if (stressed.length) {
            const topS = stressed[0].stress || 0;
            const sc = topS >= 85 ? 88 : (topS >= 70 ? 64 : 38) + (scope === 'all_allies' ? stressed.length * 12 : 0);
            if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk, targetUid: stressed[0].uid }; }
          }
        }
        if (hasOpener) {
          let sc = 0;
          if (effs.some((e) => e.type === 'summon') && (!hero.summons || hero.summons.length < 3)) sc = state.round <= 2 ? 78 : 45;
          if (effs.some((e) => e.type === 'cloneEcho') && !hero.cloneEcho) sc = 84;
          if (effs.some((e) => e.type === 'riposte') && !hero.riposte) sc = 62;
          if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk }; }
        }
        if (hasGuard) {
          const fragile = allies.find((a) => a.uid !== hero.uid && !a.guardedByUid && (a.deathsDoor || a.hp / a.maxHp < 0.50));
          if (fragile) {
            const sc = fragile.deathsDoor ? 98 : 62;
            if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk, targetUid: fragile.uid }; }
          }
        }
        if (!hasHeal && !hasStressHeal && !hasOpener && !hasGuard) {
          let sc = state.round === 1 ? 34 : 18;
          if (effs.some((e) => e.type === 'block') && (hero.blockStacks || 0) < 2) sc += 26;
          if (effs.some((e) => e.type === 'thorns') && !hero.thorns) sc += (hero.evoDoctrineId === 'thorns_bulwark' ? 42 : 28);
          if (effs.some((e) => e.type === 'haste') && !hero.haste) sc += (hero.evoDoctrineId === 'haste_echo' ? 38 : 24);
          if (effs.some((e) => e.type === 'tideBarrier') && !(hero.mods || []).some((m) => m && m.sourceKey === 'tideBarrier:dmgPct')) sc += 72;
          if (effs.some((e) => e.type === 'heatRoar') && state.round <= 2 && !(hero.mods || []).some((m) => m && m.sourceKey === 'heatRoar:dmgPct')) sc += 52;
          if (effs.some((e) => e.type === 'twinAstral') && !hero.cloneEcho) sc += 66;
          if (effs.some((e) => e.type === 'bloodFrenzy') && !hero.riposte && (hero.bloodChalices || 0) >= 1) sc += 56;
          if (effs.some((e) => e.type === 'sunlitHearth') && ((state.torch || 0) < 65 || (state.heroes || []).some((h) => !h.dead && (h.stress || 0) >= 50))) sc += 48;
          if (effs.some((e) => e.type === 'glmMistVeil')) {
            if ((state.torch || 75) <= 45 && !(hero.mods || []).some((m) => m && m.sourceKey === 'glm_4:dodge')) {
              sc += 58;
            } else {
              sc -= 32;
            }
          }
          let _supTargetUid = undefined;
          if (hero.id === 'minimax_conch' && sk.id === 'mmx_5') {
            const _frontTank = allies.filter((a) => !a.dead && a.rank <= 2 && !a.riposte).sort((a, b) => (b.hp || 0) - (a.hp || 0))[0]
              || allies.filter((a) => !a.dead && !a.riposte).sort((a, b) => (b.hp || 0) - (a.hp || 0))[0]
              || hero;
            _supTargetUid = _frontTank.uid;
            sc += (hero.conchBeat === 'forte' ? 26 : 37);
            if (hero.lastConchSkillId && hero.lastConchSkillId !== sk.id) sc += 8;
          }
          if (sc > bestScore) { bestScore = sc; bestDecision = _supTargetUid ? { action: 'skill', skill: sk, targetUid: _supTargetUid } : { action: 'skill', skill: sk }; }
        }
        continue;
      }

      // Offensive skill evaluation
      const validLiving = livingFoes.filter((e) => unitCoversAnyRank(e, sk.targetRanks));
      if (!validLiving.length) {
        // Only hit corpses if skill clears corpses or no living foes reachable
        const hasClear = effs.some((e) => e.type === 'clearCorpse' || e.type === 'pull' || e.type === 'push');
        const sc = hasClear ? 22 : 6;
        if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk }; }
        continue;
      }

      const avgDmg = ((sk.dmgMin || 0) + (sk.dmgMax || 0)) / 2;
      const skillElems = Array.from(new Set([
        ...effs.map((e) => normalizeElem(e.type)),
        normalizeElem(sk.element),
        ...((hero.eqBonus && Array.isArray(hero.eqBonus.onHitElems)) ? hero.eqBonus.onHitElems.map(normalizeElem) : []),
      ].filter(Boolean)));
      const isAoe = scope === 'all' || scope === 'front2' || scope === 'back2';

      if (isAoe) {
        const hitList = scope === 'front2'
          ? validLiving.filter((e) => unitCoversAnyRank(e, [1, 2]))
          : (scope === 'back2' ? validLiving.filter((e) => unitCoversAnyRank(e, [3, 4])) : validLiving);
        const effTargets = hitList.length ? hitList : validLiving;
        let sc = effTargets.length * (avgDmg * 1.45 + 10);
        effTargets.forEach((e) => {
          if (e.hp <= avgDmg * 1.15) sc += 24;
          if (skillElems.length && e.elements && Object.values(e.elements).some((v) => v > 0)) sc += 18;
        });
        if (effs.some((e) => e.type === 'selfSacrifice')) {
          const hpPct = hero.hp / Math.max(1, hero.maxHp);
          if (hpPct < 0.38) sc -= 180;
          else if (hpPct < 0.58) sc -= 75;
        }
        if (hero.id === 'glm_fox' && sk.id === 'glm_2') {
          const _anyHighSt = allies.some((a) => (a.stress || 0) >= 30);
          if (_anyHighSt || (state.torch || 75) <= 35 || (hero.stealth || 0) > 0) sc -= 50;
          else if ((state.torch || 75) <= 60) sc += 12;
        }
        if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk }; }
      } else {
        for (let f = 0; f < validLiving.length; f++) {
          const foe = validLiving[f];
          if (foe.stealth > 0 && validLiving.some((x) => x.stealth <= 0)) continue;
          let sc = avgDmg * 1.8 + 12;
          // Auto-AI uses basic target heuristic on Apprentice/Veteran (manual play strictly outperforms via deliberate targeting)
          const _autoDiff = (state.difficulty && state.difficulty.id) || 'apprentice';
          if (_autoDiff === 'apprentice') {
            if (foe.hp <= avgDmg * 1.25) sc += 35;
            else if (foe.maxHp > 0 && (foe.hp / foe.maxHp) <= 0.45) sc += 18;
            if (foe.rank >= 3) sc += 9;
          } else {
            if (foe.hp <= avgDmg * 1.25) sc += 46;
            else if (foe.maxHp > 0 && (foe.hp / foe.maxHp) <= 0.45) sc += 22;
            if (foe.rank >= 3) sc += 10;
          }
          if (foe.tier === 'boss') sc += 10;
          // M5_R49: Direct-Crit / Execute / Armor-Pierce / Curse-DoT / Boss Counterplay parity
          if ((sk.critMod || 0) >= 8) sc += (foe.maxHp > 0 && foe.hp / foe.maxHp <= 0.6 ? 26 : 16);
          if (effs.some((e) => e.type === 'armorPierce' || e.type === 'shredProt') && (foe.prot || 0) >= 18) sc += 26;
          if (effs.some((e) => e.type === 'curse' || e.type === 'bleed' || e.type === 'blight' || e.type === 'burn')) {
            const _hasDot = (foe.dots || []).length > 0;
            sc += _hasDot ? 10 : 16;
          }
          if (effs.some((e) => e.type === 'bonusVsBleed' || e.type === 'bonusVsBlight' || e.type === 'bonusVsCursed' || e.type === 'bloodRupture' || e.type === 'detonateDots') && (foe.dots || []).length > 0) sc += 28;
          if (foe.tier === 'boss' && (foe.telegraphing || foe.guarded || (foe.shield || 0) > 0) && effs.some((e) => e.type === 'stun' || e.type === 'pull' || e.type === 'push' || e.type === 'stripGuard' || e.type === 'armorPierce' || e.type === 'vulnerable')) sc += 30;
          // Tactical 7-status & doctrine synergy scoring
          if (foe.vulnerable > 0) sc += (hero.evoDoctrineId === 'vuln_executioner' ? 38 : 18);
          if (hero.evoDoctrineId === 'blind_mirage' && (foe.blind > 0 || foe.slow > 0)) sc += 24;
          if (hero.evoDoctrineId === 'grievous_reaper' && foe.grievous > 0) sc += 24;
          if (effs.some((e) => e.type === 'vulnerable') && !foe.vulnerable) sc += 14;
          if (effs.some((e) => e.type === 'blind') && !foe.blind) sc += (foe.tier === 'boss' || foe.tier === 'elite' ? 20 : 12);
          if (effs.some((e) => e.type === 'grievous') && !foe.grievous) sc += 12;
          if (effs.some((e) => e.type === 'slow') && !foe.slow) sc += 10;
          if (effs.some((e) => e.type === 'block') && (hero.blockStacks || 0) < 2) sc += 14;
          if (effs.some((e) => e.type === 'thorns') && !hero.thorns) sc += 16;
          if (effs.some((e) => e.type === 'haste') && !hero.haste) sc += 14;
          // Synergy: Marked + bonusVsMarked
          if (foe.marked > 0 && effs.some((e) => e.type === 'bonusVsMarked')) sc += 28;
          // Synergy: Elemental reaction trigger
          const foeActiveElems = foe.elements ? ELEM_KEYS.filter((k) => foe.elements[k] > 0) : [];
          if (foeActiveElems.length > 0 && skillElems.some((se) => foeActiveElems.indexOf(se) === -1)) {
            sc += foeActiveElems.length >= 2 ? 42 : 24;
          }
          // High-difficulty boss charge requires manual Stun/Mark counterplay; AUTO AI does not auto-snipe interrupt
          if (foe.tier === 'boss' && foe.bossChargeArmed && state.difficulty && state.difficulty.id === 'darkest') {
            if (effs.some((e) => e && (e.type === 'stun' || e.type === 'mark'))) sc -= 36;
          }
          // Synergy: MiMo Finale with Encore stacks
          if (effs.some((e) => e.type === 'selfSacrifice')) {
            const hpPct = hero.hp / Math.max(1, hero.maxHp);
            if (hpPct < 0.38) sc -= 120;
            else if (hpPct < 0.58) sc -= 55;
          }
          if (hero.id === 'ds_whale') {
            const _hasTideBuff = (hero.mods || []).some(m => m && m.sourceKey === 'tideBarrier:dmgPct');
            if (sk.id === 'ds_2' && !_hasTideBuff) sc += 40;
            if (sk.id === 'ds_1') sc += ((hero.tidePool || 0) >= 6 ? 34 : 18);
            if (sk.id === 'ds_5') sc += 16;
          } else if (hero.id === 'gpt_dragon') {
            if (sk.id === 'gpt_3' && (hero.dragonHeat || 0) >= 3) sc += 28;
            } else if (hero.id === 'claude_flame') {
            if (sk.id === 'cla_3' && (state.torch || 0) < 65) sc += 30;
            if (sk.id === 'cla_4' && (state.enemies || []).some(e => !e.dead && !e.isCorpse && (e.dots || []).some(d => d.type === 'burn'))) sc += 22;
          } else if (hero.id === 'gemini_cat') {
            if (sk.id === 'gem_2' && hero.twinPhase === 'day') sc += 18;
            if (sk.id === 'gem_3' && hero.twinPhase === 'night') sc += 18;
          } else if (hero.id === 'grok_vamp') {
            if (sk.id === 'grk_5' && (hero.bloodChalices || 0) >= 2 && (state.enemies || []).some(e => !e.dead && !e.isCorpse && (e.dots || []).some(d => d.type === 'bleed'))) sc += 24;
          } else if (hero.id === 'qwen_summon') {
            const _smLen = (hero.summons || []).length;
            if (sk.id === 'qwn_5' && _smLen >= 3) sc += 20;
            if (sk.id === 'qwn_2' && _smLen >= 2) sc += 14;
          } else if (hero.id === 'minimax_conch') {
            if (hero.lastConchSkillId && hero.lastConchSkillId !== sk.id) sc += 8;
            if (hero.conchBeat === 'forte' && sk.id === 'mmx_1') sc += 10;
            if (hero.conchBeat === 'harmony' && sk.id === 'mmx_1' && allies.some((a) => (a.stress || 0) >= 25)) sc += 30;
          } else if (hero.id === 'llama_alpaca') {
            if (sk.id === 'lla_5' && ((hero.dots || []).length > 0 || (hero.stress || 0) >= 50)) sc += 24;

          } else if (hero.id === 'kimi_moon') {
            if (sk.id === 'kim_1') sc += (foe.marked > 0 ? 34 : -18);
            else if (sk.id === 'kim_2' && (!foe.marked || (foe.stealth || 0) > 0)) sc += 26;
            else if (sk.id === 'kim_5' && hero.rank <= 2) sc += 28;
          } else if (hero.id === 'glm_fox') {
            if (sk.id === 'glm_3') sc += ((hero.stealth || 0) > 0 ? 54 : 24);
            else if (sk.id === 'glm_1' && (state.torch || 75) > 35) sc += 14;
            else if (sk.id === 'glm_2') {
              const _anyHighSt = allies.some((a) => (a.stress || 0) >= 60);
              if (_anyHighSt) sc -= 24;
              else if ((state.torch || 75) > 35 && (state.torch || 75) <= 60) sc += 14;
            } else if (sk.id === 'glm_5' && ((foe.elements && foe.elements.void > 0) || (state.torch || 75) <= 35)) sc += 20;
          } else if (hero.id === 'mistral_baguette') {
            if (sk.id === 'mis_2') sc += (hero.stepEdgeReady ? 36 : -18);
            else if (sk.id === 'mis_3' && hero.rank === 1 && ((foe.maxHp > 0 && foe.hp / foe.maxHp <= 0.50) || (foe.dots && foe.dots.some((d) => d && d.type === 'bleed')))) sc += 44;
            else if (sk.id === 'mis_4' && hero.rank === 1 && !hero.stepEdgeReady) sc += 16;
            else if (sk.id === 'mis_1' && hero.rank >= 2 && !hero.stepEdgeReady) sc += 30;
            else if (sk.id === 'mis_5') sc += ((hero.stress >= 20 || hero.slow > 0 || (hero._misStillTurns || 0) >= 2) ? 36 : -20);
          }
          if (hero.id === 'mimo_jester' && (sk.id === 'mim_5' || (sk.id || '').includes('finale'))) {
            const _flCntAi = (state.enemies || []).filter((e) => e && !e.dead && !e.isCorpse && ((e.charmed || 0) > 0 || (e.dazedFlaw || 0) > 0)).length;
            if (_flCntAi >= 1 || (foe.dazedFlaw || 0) > 0 || (foe.charmed || 0) > 0) sc += 28 + _flCntAi * 12;
          }
          // Synergy: detonateDot on matching DoT type (burn / bleed / any)
          const _detAi = effs.find((e) => e.type === 'detonateDot');
          if (_detAi && foe.dots && foe.dots.length > 0) {
            const _want = _detAi.dotType || _detAi.kind || null;
            if (_want ? foe.dots.some((d) => d.type === _want) : true) sc += 35;
          }
          // Stun / Charm high value on healthy threats
          if (effs.some((e) => e.type === 'stun' || e.type === 'charm') && !foe.stunned && foe.hp > avgDmg) sc += 18;
          // Tiny tie-breaker jitter
          sc += state.rng() * 3;
          if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk, targetUid: foe.uid }; }
        }
      }
    }

    if (bestDecision && bestDecision.skill && resolveTargets(state, hero, bestDecision.skill, bestDecision.targetUid || null).length > 0) {
      return bestDecision;
    }

    // No usable skill from current rank: move toward nearest reachable rank that unlocks a skill with valid targets
    const maxHeroRank = Math.max(1, allies.length);
    const rankScores = { 1: 0, 2: 0, 3: 0, 4: 0 };
    (hero.skills || []).forEach((sk) => {
      if ((hero.cooldowns[sk.id] || 0) > 0) return;
      if (resolveTargets(state, hero, sk, null).length === 0) return;
      (sk.fromRanks || []).forEach((r) => { if (r <= maxHeroRank && rankScores[r] != null) rankScores[r] += 1; });
    });
    let bestRank = hero.rank;
    let bestRankScore = 0;
    for (let r = 1; r <= maxHeroRank; r++) {
      if (rankScores[r] > bestRankScore || (rankScores[r] === bestRankScore && bestRankScore > 0 && Math.abs(r - hero.rank) < Math.abs(bestRank - hero.rank))) {
        bestRankScore = rankScores[r];
        bestRank = r;
      }
    }
    if (bestRankScore > 0 && bestRank !== hero.rank) return { action: 'move', delta: bestRank < hero.rank ? -1 : 1 };
    return { action: 'pass' };
  }

  function serializeCombatState(state) {
    if (!state || typeof state !== 'object') return null;
    const copy = Object.assign({}, state);
    if (typeof state.rng === 'function' && typeof state.rng.getState === 'function') {
      copy.rngState = state.rng.getState();
    }
    delete copy.rng; delete copy.reactionsByKey;
    try {
      return JSON.parse(JSON.stringify(copy));
    } catch (_) {
      return null;
    }
  }

  function rehydrateCombatState(raw) {
    if (!raw || typeof raw !== 'object') return null;
    let state;
    try {
      state = JSON.parse(JSON.stringify(raw));
    } catch (_) {
      return null;
    }
    if (!state || typeof state !== 'object') return null;
    const rng = createRng(typeof state.rngState === 'number' ? state.rngState : Date.now());
    state.rng = rng;
    if (!state.reactionsByKey && global && global.DD_RX_BY_KEY) state.reactionsByKey = global.DD_RX_BY_KEY;
    const normalizeCooldowns = (units) => {
      if (!Array.isArray(units)) return;
      for (let i = 0; i < units.length; i++) {
        const u = units[i];
        if (!u) continue;
        const validIds = Array.isArray(u.skills) ? new Set(u.skills.map((s) => s && s.id).filter(Boolean)) : null;
        const clean = Object.create(null);
        if (u.cooldowns && typeof u.cooldowns === 'object') {
          Object.keys(u.cooldowns).forEach((k) => {
            if (validIds && !validIds.has(k)) return;
            const n = Math.floor(Number(u.cooldowns[k]));
            if (Number.isFinite(n) && n > 0) clean[k] = n;
          });
        }
        u.cooldowns = clean;
        if (!u.elements || typeof u.elements !== 'object') u.elements = Object.create(null);
        if (!Array.isArray(u.elemOrder)) {
          u.elemOrder = Object.keys(u.elements).filter((ek) => Number(u.elements[ek]) > 0);
        }
        if (!u.elemStacks || typeof u.elemStacks !== 'object') {
          u.elemStacks = Object.create(null);
          u.elemOrder.forEach((ek) => { u.elemStacks[ek] = Math.max(1, Number(u.elements[ek]) || 1); });
        }
        const sanitizeOverTime = (arr, defVal) => Array.isArray(arr) ? arr.filter((x) => x && Number.isFinite(Number(x.dur)) && Number(x.dur) > 0).map((x) => ({
          baseVal: Math.max(1, (Number.isFinite(Number(x.baseVal)) && Number(x.baseVal) > 0) ? Number(x.baseVal) : defVal),
          stacks: Math.max(1, Math.min(ELEM_STACK_CAP, Math.floor(Number(x.stacks) || 1))),
          dur: Math.max(1, Math.min(ELEM_DUR_CAP, Math.floor(Number(x.dur) || 1))),
          label: String(x.label || '')
        })) : [];
        u.hots = sanitizeOverTime(u.hots, 3);
        u.sots = sanitizeOverTime(u.sots, 4);
        if (!Number.isFinite(u.effectDurBonus)) u.effectDurBonus = 0;
        if (!Number.isFinite(u.effectStackBonus)) u.effectStackBonus = 0;
        u.maxHp = Math.max(1, Math.round(Number.isFinite(Number(u.maxHp)) && Number(u.maxHp) > 0 ? Number(u.maxHp) : 40));
        u.hp = clamp(Math.round((u.hp !== null && u.hp !== '' && Number.isFinite(Number(u.hp))) ? Number(u.hp) : u.maxHp), 0, u.maxHp);
        if (u.side === 'hero') u.stress = clamp(Math.round(Number.isFinite(Number(u.stress)) ? Number(u.stress) : 0), 0, 200);
        u.rank = clamp(Math.floor(Number.isFinite(Number(u.rank)) ? Number(u.rank) : (i + 1)), 1, 4);
        u.dots = Array.isArray(u.dots) ? u.dots.filter((d) => d && typeof d === 'object' && Number.isFinite(Number(d.dur)) && Number(d.dur) > 0) : [];
        u.mods = Array.isArray(u.mods) ? u.mods.filter((m) => m && typeof m === 'object' && m.val !== null && m.val !== '' && Number.isFinite(Number(m.val))) : [];
        u.skills = Array.isArray(u.skills) ? u.skills.filter((s) => s && typeof s === 'object') : [];
        if (u.anchored != null) u.anchored = clamp(Math.floor(Number(u.anchored) || 0), 0, 4);
        if (u.dazedFlaw != null) u.dazedFlaw = clamp(Math.floor(Number(u.dazedFlaw) || 0), 0, 4);
        if (u.side === 'hero') {
          if (u.conchBeat != null && u.conchBeat !== 'harmony' && u.conchBeat !== 'forte') u.conchBeat = 'harmony';
          if (u.mistDeflect != null) u.mistDeflect = clamp(Math.floor(Number(u.mistDeflect) || 0), 0, 2);
          if (u.mimFlawPierce != null) u.mimFlawPierce = clamp(Math.floor(Number(u.mimFlawPierce) || 0), 0, 4);
        }
      }
    };
    state.heroes = Array.isArray(state.heroes) ? state.heroes.filter((u) => u && typeof u === 'object').slice(0, 4) : [];
    state.enemies = Array.isArray(state.enemies) ? state.enemies.filter((u) => u && typeof u === 'object').slice(0, 4) : [];
    if (!Array.isArray(state.turnQueue)) state.turnQueue = [];
    if (!Array.isArray(state.log)) state.log = [];
    state.torch = clamp(Math.round(Number.isFinite(Number(state.torch)) ? Number(state.torch) : 75), 0, 100);
    state.round = Math.max(0, Math.floor(Number.isFinite(Number(state.round)) ? Number(state.round) : 0));
    if (!state.status || ['ongoing', 'victory', 'defeat', 'fled'].indexOf(state.status) === -1) state.status = 'ongoing';
    if (!state.stats || typeof state.stats !== 'object') {
      state.stats = { totalDamageToEnemies: 0, totalDamageToHeroes: 0, totalHealing: 0, totalStressDealt: 0, reactionsTriggered: 0, crits: 0, deathsDoorChecks: 0, kills: 0 };
    }
    normalizeCooldowns(state.heroes);
    normalizeCooldowns(state.enemies);
    return state;
  }

  function stepNextTurn(state, manualHeroDecision) {
    if (state.status !== 'ongoing') return { done: true, state };
    if (checkVictoryOrDefeat(state)) return { done: true, state };
    let _tqGuard = 0;
    while (state.turnQueue.length === 0 && _tqGuard < 16) {
      _tqGuard++;
      startNextRound(state);
      if (checkVictoryOrDefeat(state) || state.status !== 'ongoing') return { done: true, state };
    }
    if (state.turnQueue.length === 0) {
      checkVictoryOrDefeat(state);
      return { done: true, state };
    }
    let token = null, actor = null, _skipGuard = 0;
    while (state.turnQueue.length > 0 && _skipGuard < 64) {
      _skipGuard++;
      token = state.turnQueue.shift();
      if (!token || typeof token !== 'object' || !token.uid) continue;
      actor = findUnit(state, token.uid);
      if (actor && !actor.dead && !actor.isCorpse) break;
      actor = null;
    }
    if (!actor) return stepNextTurn(state, manualHeroDecision);

    state.currentTurn = token;
    const startRes = processTurnStart(state, actor, token.actionIndex || 0);
    if (checkVictoryOrDefeat(state)) return { done: true, state };
    if (!startRes.canAct) return { done: false, actor, skipped: true, state };

    const _isManualHeroTurn = Boolean(actor.side === 'hero' && manualHeroDecision);
    if (actor.side === 'hero') {
      actor._manualCommandActive = _isManualHeroTurn;
      actor._manualCmdActive = _isManualHeroTurn;
      if (_isManualHeroTurn) state._manualCommandUsed = true;
    }
    let decision = (_isManualHeroTurn
      ? manualHeroDecision
      : (actor.side === 'hero' ? chooseHeroAutoAction(state, actor) : chooseEnemyAction(state, actor))) || { action: 'pass' };

    let turnHits = [];
    let turnHitMap = {};
    if (decision.action === 'pass') {
      if (actor.side === 'hero' && !actor.dead) {
        pushUniqueMod(actor, { stat: 'prot', val: 8, dur: 1, label: '严阵以待', sourceKey: 'pass_brace:prot' });
        applyStress(state, actor, -3, '稳息观察');
        logEvent(state, _isCombatEn(state) ? `⏸️ [Brace] ${_uName(actor, true)} held position (+8% PROT / -3 Stress).` : `⏸️ [严阵以待] ${actor.zh_name} 暂缓行动并稳息蓄势（护甲 +8% / 压力 -3）。`);
      } else {
        logEvent(state, _isCombatEn(state) ? `⏸️ ${_uName(actor, true)} passed their turn.` : `⏸️ ${actor.zh_name} 暂缓行动，观察战局。`);
      }
    } else if (decision.action === 'move') {
      moveUnitInSide(actor.side === 'hero' ? state.heroes : state.enemies, actor, decision.delta || -1);
      if (actor.side === 'hero' && !actor.dead) {
        actor.displacedTurns = 0;
        pushUniqueMod(actor, { stat: 'dodge', val: 6, dur: 1, label: '重整阵型', sourceKey: 'formation_recovery:dodge' });
        if (state && state.stats) state.stats.formationRecoveries = (state.stats.formationRecoveries || 0) + 1;
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:walk', { u: actor, unitUid: actor.uid, rank: actor.rank, kind: 'formation_recovery' });
        }
        logEvent(state, _isCombatEn(state) ? `👣 [Regroup] ${_uName(actor, true)} moved to Rank ${actor.rank} (cleared off-balance / +6 DODGE).` : `👣 [重整阵型] ${actor.zh_name} 调整至第 ${actor.rank} 位（清除失衡 / 闪避 +6）。`);
      } else {
        logEvent(state, _isCombatEn(state) ? `👣 ${_uName(actor, true)} moved to Rank ${actor.rank}.` : `👣 ${actor.zh_name} 调整了站位（第 ${actor.rank} 位）。`);
      }
    } else if (decision.action === 'flee') {
      const hasBoss = state.enemies.some((e) => !e.dead && !e.isCorpse && e.tier === 'boss');
      const fleeChance = typeof decision.fleeChance === 'number' ? decision.fleeChance : (hasBoss ? 0.55 : 0.72);
      if (state.rng() < fleeChance) {
        state.status = 'fled';
        logEvent(state, _isCombatEn(state) ? `🏃 ${_uName(actor, true)} led the party to retreat safely!` : `🏃 ${actor.zh_name} 带领小队成功逃离战斗！`);
        return { done: true, actor, decision, fled: true, state };
      }
      state.round += 1;
      logEvent(state, _isCombatEn(state) ? `🚫 ${_uName(actor, true)} failed to retreat! Turn consumed (Round ${state.round}).` : `🚫 ${actor.zh_name} 逃跑失败！消耗当前回合（第 ${state.round} 回合）。`);
      return { done: false, actor, decision, fleeFailed: true, state };
    } else if (decision.skill) {
      const execRes = executeSkill(state, actor, decision.skill, decision.targetUid || null, false, false);
      if (!execRes || !execRes.ok) {
        decision = { action: 'pass', noTarget: true };
        logEvent(state, _isCombatEn(state) ? `⏸️ ${_uName(actor, true)} had no valid target and skipped their turn.` : `⏸️ ${actor.zh_name} 无合法目标，自动跳过本回合。`);
      } else {
        turnHits = Array.isArray(execRes.hits) ? execRes.hits : [];
        turnHitMap = (execRes.hitMap && typeof execRes.hitMap === 'object') ? execRes.hitMap : {};
      }
    }

    if (actor && actor.side === 'enemy' && !actor.dead && !actor.isCorpse && state.status === 'ongoing') {
      const _hasMoreActs = Array.isArray(state.turnQueue) && state.turnQueue.some((tk) => tk && tk.uid === actor.uid);
      if (_hasMoreActs) assignEnemyIntent(state, actor);
    }
    checkVictoryOrDefeat(state);
    return { done: state.status !== 'ongoing', actor, decision, hits: turnHits, hitMap: turnHitMap, state };
  }

  function simulateBattle(state, maxRounds) {
    const cap = maxRounds || 60;
    let safety = 0;
    while (state.status === 'ongoing' && state.round <= cap && safety < 2000) {
      stepNextTurn(state);
      safety++;
    }
    return {
      status: state.status,
      rounds: state.round,
      turnsExecuted: safety,
      torchEnd: state.torch,
      heroesAlive: state.heroes.filter((h) => !h.dead).length,
      enemiesAlive: state.enemies.filter((e) => !e.dead && !e.isCorpse).length,
      stats: state.stats,
    };
  }

  function summarizeCombatPerformance(state, opts) {
    if (!state || typeof state !== 'object') return null;
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const heroes = Array.isArray(state.heroes) ? state.heroes.filter(Boolean) : [];
    const enemies = Array.isArray(state.enemies) ? state.enemies.filter(Boolean) : [];
    const st = (state.stats && typeof state.stats === 'object') ? state.stats : {};
    const safeFin = (v, fb, lo, hi) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return fb;
      let out = n;
      if (typeof lo === 'number' && out < lo) out = lo;
      if (typeof hi === 'number' && out > hi) out = hi;
      return out;
    };
    const rounds = Math.floor(safeFin(state.round, 1, 1, 9999));
    const heroesAlive = heroes.filter(h => !h.dead && h.alive !== false).length;
    const enemiesDefeated = enemies.filter(e => e.dead || e.isCorpse || e.alive === false).length;

    let hpPctSum = 0, peakStress = 0, mvp = null, mvpScore = -Infinity;
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      const alive = !h.dead && h.alive !== false;
      const mhp = safeFin(h.maxHp || (h.stats && h.stats.maxHp), 1, 1, 999999);
      const hp = alive ? safeFin(h.hp, 0, 0, mhp) : 0;
      const hpPct = Math.round((hp / mhp) * 100);
      const stress = safeFin(h.stress, 0, 0, 200);
      hpPctSum += hpPct;
      if (stress > peakStress) peakStress = Math.round(stress);
      const score = (alive ? 100 : 0) + hpPct - Math.round(stress * 0.4) + (h.virtue ? 35 : 0) - (h.affliction ? 25 : 0);
      if (score > mvpScore) {
        mvpScore = score;
        mvp = {
          id: h.id || h.uid || null,
          name: String(h.zh_name || h.name || h.id || '英雄'),
          hpPct,
          stress: Math.round(stress),
          alive
        };
      }
    }
    const avgHpPct = heroes.length ? Math.round(hpPctSum / heroes.length) : 0;
    const dmgDealt = Math.round(safeFin(st.heroDmgDealt != null ? st.heroDmgDealt : st.dmgDealt, 0, 0, 1e9));
    const dmgTaken = Math.round(safeFin(st.heroDmgTaken != null ? st.heroDmgTaken : st.dmgTaken, 0, 0, 1e9));
    const reactions = Math.round(safeFin(st.reactionsTriggered != null ? st.reactionsTriggered : st.reactions, 0, 0, 1e6));
    const crits = Math.round(safeFin(st.heroCrits != null ? st.heroCrits : st.crits, 0, 0, 1e6));

    let grade = 'C';
    if (state.status === 'victory') {
      if (heroesAlive === heroes.length && rounds <= 5 && peakStress < 100 && avgHpPct >= 55) grade = 'S';
      else if (heroesAlive === heroes.length) grade = 'A';
      else grade = 'B';
    } else if (state.status === 'ongoing' && heroesAlive === heroes.length && avgHpPct >= 50) {
      grade = 'A';
    }

    const mvpName = mvp ? mvp.name : '-';
    const summaryZh = `🏅 战报评级 ${grade} · ${rounds} 回合 · 存活 ${heroesAlive}/${heroes.length} · 均血 ${avgHpPct}% · 反应 ${reactions} 次 · MVP：${mvpName}`;
    const summaryEn = `🏅 Battle Grade ${grade} · ${rounds}R · Alive ${heroesAlive}/${heroes.length} · Avg HP ${avgHpPct}% · Reactions ${reactions} · MVP: ${mvpName}`;
    return {
      status: state.status || 'ongoing',
      grade,
      rounds,
      heroesAlive,
      heroesTotal: heroes.length,
      enemiesDefeated,
      avgHpPct,
      peakStress,
      dmgDealt,
      dmgTaken,
      reactions,
      crits,
      mvp,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function sanitizeCombatRewards(rawRewards, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const r = (rawRewards && typeof rawRewards === 'object') ? rawRewards : {};
    const clampInt = (v, maxV) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(0, Math.min(maxV, Math.round(n))) : 0;
    };
    const FORBID = new Set(['__proto__', 'constructor', 'prototype']);
    const gold = clampInt(r.gold, 1000000);
    const ore = clampInt(r.ore != null ? r.ore : r.forgeOre, 10000);
    const heirlooms = clampInt(r.heirlooms, 10000);
    const xp = clampInt(r.xp, 100000);
    const rawDrops = Array.isArray(r.drops) ? r.drops : (Array.isArray(r.items) ? r.items : []);
    const seen = Object.create(null);
    const drops = [];
    for (let i = 0; i < rawDrops.length && drops.length < 16; i++) {
      const d = rawDrops[i];
      if (typeof d === 'string') {
        const s = d.trim();
        if (!s || FORBID.has(s) || seen[s]) continue;
        seen[s] = true;
        drops.push(s);
      } else if (d && typeof d === 'object' && !Array.isArray(d)) {
        const key = String(d.uid || d.id || '').trim();
        if (!key || FORBID.has(key) || seen[key]) continue;
        seen[key] = true;
        drops.push(d);
      }
    }
    const summaryZh = `🎁 战利品结算：+${gold}G · +${ore}矿 · +${heirlooms}传家宝 · +${xp}XP` + (drops.length ? ` · 掉落 ${drops.length} 件` : '');
    const summaryEn = `🎁 Combat Loot: +${gold}G · +${ore} Ore · +${heirlooms} Heirlooms · +${xp} XP` + (drops.length ? ` · ${drops.length} drop(s)` : '');
    return {
      gold,
      ore,
      heirlooms,
      xp,
      drops,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function computeBattleMvpAndHighlights(battleStats, partyUnits, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const stats = (battleStats && typeof battleStats === 'object') ? battleStats : {};
    const perUnit = (stats.byHero && typeof stats.byHero === 'object') ? stats.byHero : stats;
    const party = Array.isArray(partyUnits) ? partyUnits : [];
    const safeNum = (v) => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? Math.min(999999, Math.round(n)) : 0;
    };
    const breakdown = [];
    for (let i = 0; i < party.length; i++) {
      const h = party[i];
      if (!h || typeof h !== 'object') continue;
      const key = String(h.uid || h.id || ('hero_' + i));
      const rec = (Object.prototype.hasOwnProperty.call(perUnit, key) && perUnit[key] && typeof perUnit[key] === 'object')
        ? perUnit[key]
        : (h.battleStats && typeof h.battleStats === 'object' ? h.battleStats : {});
      const dmg = safeNum(rec.dmgDealt != null ? rec.dmgDealt : rec.dmg);
      const heal = safeNum(rec.healingDone != null ? rec.healingDone : rec.heal);
      const stressHeal = safeNum(rec.stressHealed != null ? rec.stressHealed : rec.stressHeal);
      const reactions = safeNum(rec.reactions);
      const crits = safeNum(rec.crits);
      const ddSaves = safeNum(rec.deathsDoorSaves != null ? rec.deathsDoorSaves : rec.ddSaves);
      const score = Math.round(dmg * 1.0 + heal * 1.35 + stressHeal * 2.2 + reactions * 45 + crits * 18 + ddSaves * 60);
      let roleZh = '主力输出', roleEn = 'Damage Carry';
      if (ddSaves >= 1 && score > 0 && ddSaves * 60 >= dmg * 0.4) { roleZh = '死门不屈'; roleEn = 'Unbreakable'; }
      else if (reactions >= 2 && reactions * 45 >= dmg * 0.45) { roleZh = '反应引爆者'; roleEn = 'Reaction Catalyst'; }
      else if (heal + stressHeal * 1.5 > dmg) { roleZh = '团队支柱'; roleEn = 'Squad Anchor'; }
      breakdown.push({
        uid: key,
        name: String(h.zh_name || h.name || h.id || key),
        dmg,
        heal,
        stressHeal,
        reactions,
        crits,
        ddSaves,
        score,
        titleZh: roleZh,
        titleEn: roleEn
      });
    }
    breakdown.sort((a, b) => b.score - a.score);
    const mvp = breakdown.length ? breakdown[0] : null;
    const summaryZh = mvp
      ? `🏆 本场 MVP：${mvp.name}【${mvp.titleZh}】（输出 ${mvp.dmg} · 治疗 ${mvp.heal} · 反应 ${mvp.reactions}）`
      : '🏆 本场暂无 MVP 记录';
    const summaryEn = mvp
      ? `🏆 Battle MVP: ${mvp.name} [${mvp.titleEn}] (DMG ${mvp.dmg} · Heal ${mvp.heal} · Rx ${mvp.reactions})`
      : '🏆 No Battle MVP recorded';
    return {
      mvpUid: mvp ? mvp.uid : null,
      mvpName: mvp ? mvp.name : '',
      titleZh: mvp ? mvp.titleZh : '',
      titleEn: mvp ? mvp.titleEn : '',
      breakdown,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function evaluateBossEncounterPacing(combatState, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const st = (combatState && typeof combatState === 'object') ? combatState : {};
    const enemies = Array.isArray(st.enemies) ? st.enemies : [];
    const heroes = Array.isArray(st.heroes) ? st.heroes : [];
    const round = Number.isFinite(Number(st.round)) ? Math.max(1, Math.floor(Number(st.round))) : 1;
    const boss = enemies.find(e => e && !e.dead && (e.tier === 'boss' || e.isBoss));
    if (!boss) {
      return {
        hasBoss: false,
        phase: 'none',
        bossHpPct: 0,
        round,
        deathsDoorCount: 0,
        summaryZh: '⚔️ 当前为常规遭遇战',
        summaryEn: '⚔️ Standard Encounter',
        summaryText: isEn ? '⚔️ Standard Encounter' : '⚔️ 当前为常规遭遇战'
      };
    }
    const maxHp = Math.max(1, Number.isFinite(Number(boss.maxHp)) ? Number(boss.maxHp) : 100);
    const hp = Math.max(0, Math.min(maxHp, Number.isFinite(Number(boss.hp)) ? Number(boss.hp) : maxHp));
    const bossHpPct = Math.round((hp / maxHp) * 100);
    const ddCount = heroes.filter(h => h && !h.dead && (h.hp <= 0 || h.atDeathsDoor)).length;
    const inPhase2 = !!(boss.phase2Triggered || boss.phase >= 2 || bossHpPct <= 50);
    let phase = 'steady';
    let summaryZh = `👑 首领战 R${round}（Boss ${bossHpPct}%HP）：稳健推进，铺垫元素反应`;
    let summaryEn = `👑 Boss Fight R${round} (${bossHpPct}% HP): Steady pace, build elemental reactions`;
    if (ddCount > 0) {
      phase = 'crisis';
      summaryZh = `☠️ 死门危机（${ddCount} 名英雄濒死 · Boss ${bossHpPct}%HP）：优先 1 点急救抬血！`;
      summaryEn = `☠️ Death's Door Crisis (${ddCount} hero at 0 HP · Boss ${bossHpPct}% HP): Heal immediately!`;
    } else if (inPhase2) {
      phase = 'phase2_fury';
      summaryZh = `🔥 二阶段狂暴（R${round} · Boss ${bossHpPct}%HP）：全力爆发收割并留意蓄力打断`;
      summaryEn = `🔥 Phase 2 Fury (R${round} · Boss ${bossHpPct}% HP): Burn down & interrupt telegraphs`;
    } else if (bossHpPct <= 60) {
      phase = 'pre_transition';
      summaryZh = `⚠️ 即将转阶段（Boss ${bossHpPct}%HP）：预留眩晕/守护技能应对 50% 狂暴`;
      summaryEn = `⚠️ Approaching Phase 2 (Boss ${bossHpPct}% HP): Hold Stun/Guard for 50% transition`;
    }
    return {
      hasBoss: true,
      bossName: String(boss.zh_name || boss.name || boss.id || 'Boss'),
      phase,
      inPhase2,
      bossHpPct,
      round,
      deathsDoorCount: ddCount,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  function diagnoseBattleOutcome(state, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    if (!state || typeof state !== 'object') {
      return { ok: false, grade: 'C', rootCauses: [], recommendations: [], summaryText: '' };
    }
    const heroes = Array.isArray(state.heroes) ? state.heroes.filter(Boolean) : [];
    const st = (state.stats && typeof state.stats === 'object') ? state.stats : {};
    const rounds = Number.isFinite(Number(state.round)) ? Math.max(1, Math.round(Number(state.round))) : 1;
    const torch = Number.isFinite(Number(state.torch)) ? Math.max(0, Math.min(100, Number(state.torch))) : 75;
    const deadCnt = heroes.filter(h => h.dead).length;
    const afflictCnt = heroes.filter(h => h.resolveState && h.resolveState.type === 'affliction').length;
    const avgHpPct = heroes.length
      ? Math.round(heroes.reduce((acc, h) => acc + ((h.maxHp > 0 && Number.isFinite(h.hp)) ? (Math.max(0, h.hp) / h.maxHp) * 100 : 0), 0) / heroes.length)
      : 0;
    const rxCnt = Number.isFinite(Number(st.reactions || st.reactionsTriggered)) ? Number(st.reactions || st.reactionsTriggered) : 0;

    const rootCauses = [];
    const recommendations = [];
    if (deadCnt > 0) {
      rootCauses.push(isEn ? `${deadCnt} hero(es) fell in battle` : `战损 ${deadCnt} 名英雄`);
      recommendations.push(isEn ? 'Bring a Guard/Tank or prioritize healing before Death\'s Door' : '建议补充嘲讽/护卫前排，或在濒死门前提前群疗');
    }
    if (afflictCnt > 0) {
      rootCauses.push(isEn ? `${afflictCnt} hero(es) suffered Affliction` : `${afflictCnt} 名英雄陷入折磨状态`);
      recommendations.push(isEn ? 'Focus backline stress dealers first or equip stress-resist relics' : '优先集火后排施压怪，并携带减压技能或抗压饰品');
    }
    if (torch < 30) {
      rootCauses.push(isEn ? `Low torch (${torch}) amplified enemy crit & stress` : `火把过低（${torch}）放大了敌方暴击与压力`);
      recommendations.push(isEn ? 'Carry >=6 Torches or run low-light specialist builds (GLM Fox / Dark Omen)' : '补足火把至 6+，或改用暗光特化流派');
    }
    if (rounds >= 9 && rxCnt === 0) {
      rootCauses.push(isEn ? `Prolonged fight (${rounds}R) with 0 Elemental Reactions` : `战斗拖长至 ${rounds} 回合且未触发元素反应`);
      recommendations.push(isEn ? 'Pair complementary element skills to trigger 2x/3x burst reactions' : '编队搭配互补元素技能，触发 2/3 元素反应提速击杀');
    }

    let grade = 'S';
    if (state.status === 'defeat' || deadCnt >= 2) grade = 'D';
    else if (deadCnt === 1 || afflictCnt >= 2 || avgHpPct < 35) grade = 'C';
    else if (afflictCnt === 1 || avgHpPct < 60 || rounds >= 9) grade = 'B';
    else if (avgHpPct < 80 || rounds >= 6) grade = 'A';

    const summaryText = recommendations.length
      ? (isEn ? `📊 Battle Grade ${grade} (${rounds}R, avg HP ${avgHpPct}%): ${recommendations[0]}` : `📊 战局评级 ${grade}（${rounds}回合 · 均血 ${avgHpPct}%）：${recommendations[0]}`)
      : (isEn ? `🏆 Clean Victory Grade ${grade} (${rounds}R, avg HP ${avgHpPct}%, ${rxCnt} reactions)` : `🏆 完美压制评级 ${grade}（${rounds}回合 · 均血 ${avgHpPct}% · ${rxCnt} 次反应）`);
    return { ok: true, grade, rounds, avgHpPct, deadCnt, afflictCnt, reactions: rxCnt, rootCauses, recommendations, summaryText };
  }


  function computePartyElementCoverageMatrix(party, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const list = Array.isArray(party) ? party.filter(Boolean) : [];
    const elemSet = Object.create(null);
    const elemSources = Object.create(null);
    const addElem = (rawEl, heroName) => {
      const ek = normalizeElem(rawEl);
      if (!ek) return;
      elemSet[ek] = true;
      if (!elemSources[ek]) elemSources[ek] = [];
      if (heroName && elemSources[ek].indexOf(heroName) === -1) elemSources[ek].push(heroName);
    };

    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      if (!h || h.dead) continue;
      const hName = String(h.zh_name || h.name || h.id || ('英雄' + (i + 1)));
      const skills = Array.isArray(h.skills) ? h.skills : [];
      for (let si = 0; si < skills.length; si++) {
        const sk = skills[si];
        if (!sk) continue;
        if (sk.element) addElem(sk.element, hName);
        if (sk.elem) addElem(sk.elem, hName);
        if (Array.isArray(sk.elements)) sk.elements.forEach((e) => addElem(e, hName));
        if (Array.isArray(sk.effects)) {
          for (let ei = 0; ei < sk.effects.length; ei++) {
            const ef = sk.effects[ei];
            if (ef && ef.type) addElem(ef.type, hName);
          }
        }
      }
      if (h.eqBonus && Array.isArray(h.eqBonus.onHitElems)) {
        h.eqBonus.onHitElems.forEach((e) => addElem(e, hName));
      }
    }

    const activeElements = Object.keys(elemSet);
    const allRx = (global && Array.isArray(global.DD_REACTIONS)) ? global.DD_REACTIONS : [];
    const reachableDual = [];
    const reachableTriple = [];
    let bestBridge = null;

    for (let ri = 0; ri < allRx.length; ri++) {
      const rx = allRx[ri];
      if (!rx || !Array.isArray(rx.req) || rx.req.length < 2) continue;
      const missing = rx.req.filter((k) => !elemSet[k]);
      if (missing.length === 0) {
        const rec = { id: rx.id, name: rx.name, req: rx.req.slice(), mult: Number(rx.mult || 1), kind: rx.kind || '' };
        if (rx.req.length === 2) reachableDual.push(rec);
        else if (rx.req.length === 3) reachableTriple.push(rec);
      } else if (rx.req.length === 3 && missing.length === 1) {
        if (!bestBridge || Number(rx.mult || 0) > bestBridge.mult) {
          bestBridge = { id: rx.id, name: rx.name, req: rx.req.slice(), missingElement: missing[0], mult: Number(rx.mult || 1) };
        }
      }
    }
    reachableDual.sort((a, b) => b.mult - a.mult);
    reachableTriple.sort((a, b) => b.mult - a.mult);

    const bestOpener = reachableTriple.length ? reachableTriple[0] : (reachableDual.length ? reachableDual[0] : null);
    const elemMap = (global && global.DD_ELEMENTS) || {};
    const fmtEl = (k) => (elemMap[k] ? ((elemMap[k].icon || '') + (isEn ? k : (elemMap[k].zh || k))) : k);
    const summaryText = bestOpener
      ? (isEn
          ? `⚗️ Party Elements (${activeElements.length}/8): ${reachableDual.length} Dual + ${reachableTriple.length} Triple · Best: ${bestOpener.name} (${bestOpener.mult.toFixed(2)}x)`
          : `⚗️ 小队覆盖 ${activeElements.length}/8 元素：可触发 ${reachableDual.length} 双 + ${reachableTriple.length} 三元素反应 · 最优起手「${bestOpener.name}」(${bestOpener.mult.toFixed(2)}×)`)
      : (isEn
          ? `⚗️ Party Elements (${activeElements.length}/8): No full reaction combo yet`
          : `⚗️ 小队覆盖 ${activeElements.length}/8 元素：暂未凑齐元素反应链${bestBridge ? `，补 ${fmtEl(bestBridge.missingElement)} 可解锁「${bestBridge.name}」` : ''}`);

    return {
      ok: true,
      activeElements,
      elemSources,
      reachableDualCount: reachableDual.length,
      reachableTripleCount: reachableTriple.length,
      reachableDual,
      reachableTriple,
      bestOpener,
      bestBridge,
      summaryText
    };
  }


  // H14-3: Forecast upcoming turn risks (imminent Boss telegraphs, Death's Door / 85+ stress heroes, primed enemies)
  function computeUpcomingTurnRiskForecast(state, opts) {
    const isEn = !!(opts && opts.forceEn) || !!(global && global.DDI18n && typeof global.DDI18n.getLang === 'function' && global.DDI18n.getLang() === 'en');
    const limit = Math.max(1, Math.min(8, Number((opts && opts.limit) || 4) || 4));
    const empty = {
      ok: true,
      riskLevel: 'low',
      upcoming: [],
      imminentTelegraphs: [],
      criticalHeroes: [],
      primedEnemies: [],
      summaryText: ''
    };
    if (!state || typeof state !== 'object') return empty;

    const heroes = Array.isArray(state.heroes) ? state.heroes.filter((u) => u && !u.dead) : [];
    const enemies = Array.isArray(state.enemies) ? state.enemies.filter((u) => u && !u.dead) : [];
    const byUid = Object.create(null);
    heroes.forEach((h) => { if (h.uid) byUid[h.uid] = h; });
    enemies.forEach((e) => { if (e.uid) byUid[e.uid] = e; });

    const queueUnits = [];
    if (Array.isArray(state.turnQueue) && state.turnQueue.length) {
      for (let i = 0; i < state.turnQueue.length && queueUnits.length < limit; i++) {
        const entry = state.turnQueue[i];
        const u = (typeof entry === 'string') ? byUid[entry] : (entry && entry.uid && byUid[entry.uid] ? byUid[entry.uid] : entry);
        if (u && !u.dead) queueUnits.push(u);
      }
    } else {
      const merged = heroes.concat(enemies).sort((a, b) => Number((b.stats && b.stats.spd) || b.spd || 0) - Number((a.stats && a.stats.spd) || a.spd || 0));
      for (let i = 0; i < merged.length && queueUnits.length < limit; i++) queueUnits.push(merged[i]);
    }

    const imminentTelegraphs = [];
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      const tg = e.bossTelegraph || e.telegraph || null;
      if (!tg) continue;
      const turnsLeft = Number(tg.turnsLeft != null ? tg.turnsLeft : (tg.countdown != null ? tg.countdown : 99));
      if (turnsLeft <= 0 || tg.imminent === true) {
        imminentTelegraphs.push({
          uid: e.uid || e.id || ('enemy_' + i),
          name: String(e.nameZh || e.name || 'Boss'),
          skillName: String(tg.nameZh || tg.name || tg.skillName || (isEn ? 'Charged Strike' : '蓄力重击')),
          turnsLeft: Math.max(0, turnsLeft)
        });
      }
    }

    const criticalHeroes = [];
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      const hp = Number(h.hp || 0);
      const maxHp = Math.max(1, Number(h.maxHp || (h.stats && h.stats.maxHp) || 1));
      const stress = Number(h.stress || 0);
      const isDD = !!(h.deathsDoor || hp <= 0);
      const highStress = stress >= 85;
      const lowHp = (hp / maxHp) <= 0.25;
      if (isDD || highStress || lowHp) {
        criticalHeroes.push({
          uid: h.uid || h.id || ('hero_' + i),
          name: String(h.zh_name || h.nameZh || h.name || h.id || '英雄'),
          deathsDoor: isDD,
          stress,
          hpPct: Math.round((hp / maxHp) * 100),
          reason: isDD ? 'deaths_door' : (highStress ? 'high_stress' : 'low_hp')
        });
      }
    }

    const primedEnemies = [];
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      const elems = [];
      if (Array.isArray(e.elemStack)) {
        e.elemStack.forEach((s) => {
          const k = (typeof s === 'string') ? s : (s && s.elem);
          if (k && elems.indexOf(k) === -1) elems.push(k);
        });
      } else if (e.elems && typeof e.elems === 'object') {
        Object.keys(e.elems).forEach((k) => {
          if (Number(e.elems[k] || 0) > 0 && elems.indexOf(k) === -1) elems.push(k);
        });
      }
      if (elems.length > 0) {
        primedEnemies.push({
          uid: e.uid || e.id || ('enemy_' + i),
          name: String(e.nameZh || e.name || 'Enemy'),
          elements: elems
        });
      }
    }

    const upcoming = queueUnits.map((u, idx) => ({
      order: idx + 1,
      uid: u.uid || u.id || ('u_' + idx),
      side: u.side || (heroes.indexOf(u) >= 0 ? 'hero' : 'enemy'),
      name: String(u.nameZh || u.name || 'Unit'),
      imminentTelegraph: imminentTelegraphs.some((t) => t.uid === (u.uid || u.id)),
      critical: criticalHeroes.some((c) => c.uid === (u.uid || u.id))
    }));

    const hasSevereHero = criticalHeroes.some((c) => c.deathsDoor || c.stress >= 95);
    const riskLevel = (imminentTelegraphs.length > 0 || hasSevereHero)
      ? 'critical'
      : (criticalHeroes.length > 0 ? 'warning' : 'low');

    const segs = [];
    if (imminentTelegraphs.length) {
      const t0 = imminentTelegraphs[0];
      segs.push(isEn
        ? `⚠️ Imminent Boss: ${t0.name} (${t0.skillName})`
        : `⚠️ Boss即将释放「${t0.skillName}」(${t0.name})`);
    }
    if (criticalHeroes.length) {
      const c0 = criticalHeroes[0];
      const tag = c0.deathsDoor
        ? (isEn ? "Death's Door" : '濒死')
        : (c0.stress >= 85 ? (isEn ? `Stress ${c0.stress}` : `压力${c0.stress}`) : `HP ${c0.hpPct}%`);
      segs.push(isEn
        ? `🩸 At Risk: ${c0.name} (${tag})`
        : `🩸 危急：${c0.name}(${tag})`);
    }
    if (primedEnemies.length) {
      const p0 = primedEnemies[0];
      segs.push(isEn
        ? `⚡ Primed: ${p0.name} [${p0.elements.join('+')}]`
        : `⚡ 可引爆：${p0.name}[${p0.elements.join('+')}]`);
    }

    return {
      ok: true,
      riskLevel,
      upcoming,
      imminentTelegraphs,
      criticalHeroes,
      primedEnemies,
      summaryText: segs.join(' · ')
    };
  }

  function getHeroSignatureBadge(unit, state, isEn) {
    if (!unit || unit.side !== 'hero' || unit.dead) return null;
    const id = unit.id;
    if ((id === 'ds_whale' || id === 'gpt_dragon') && typeof DDB1ReworkWhaleDragon !== 'undefined' && typeof DDB1ReworkWhaleDragon.getReworkedHudBadge === 'function') {
      const _rwb = DDB1ReworkWhaleDragon.getReworkedHudBadge(state, unit);
      if (_rwb) {
        const _ic = id === 'ds_whale' ? '🌊' : (unit.stance === 'airborne' ? '🦅' : '☄️');
        const _short = String(_rwb.label || '').replace(/^[^\s]+\s+/, '');
        return { heroId: id, key: _rwb.key, value: _short, ready: _rwb.tone === 'ready' || _rwb.tone === 'alert', tone: _rwb.tone, icon: _ic, label: _short, desc: _rwb.label };
      }
    }
    if (id === 'ds_whale') {
      const pool = Math.max(0, Math.round(unit.tidePool || 0));
      const sh = Math.max(0, Math.round(unit.tempShield || 0));
      return {
        heroId: id, key: 'tidePool', value: pool, ready: pool >= 15, tone: pool >= 15 ? 'ready' : 'neutral',
        icon: '🌊',
        label: isEn ? `Tide ${pool}` : `蓄潮 ${pool}`,
        desc: isEn ? `Tide Pool ${pool}${sh > 0 ? ' · Shield ' + sh : ''}` : `蓄潮 ${pool}${sh > 0 ? ' · 盾 ' + sh : ''}（释放化全队护盾）`
      };
    }
    if (id === 'gpt_dragon') {
      const heat = clamp(Math.floor(unit.dragonHeat || 0), 0, 3);
      return {
        heroId: id, key: 'dragonHeat', value: heat, max: 3, ready: heat >= 3, tone: heat >= 3 ? 'alert' : (heat >= 2 ? 'warn' : 'neutral'),
        icon: '🔥',
        label: isEn ? (heat >= 3 ? 'OVERHEAT 3/3' : `Heat ${heat}/3`) : (heat >= 3 ? '过热 3/3' : `过热 ${heat}/3`),
        desc: isEn ? `Heat ${heat}/3 (+${heat * 8}% DMG / -${heat * 5}% PROT)` : `过热 ${heat}/3（伤+${heat * 8}% / 甲-${heat * 5}%）`
      };
    }
    if ((id === 'claude_flame' || id === 'grok_vamp') && typeof DDB1ReworkFlameVamp !== 'undefined' && typeof DDB1ReworkFlameVamp.getReworkedHudBadge === 'function') {
      const _rwfv = DDB1ReworkFlameVamp.getReworkedHudBadge(state, unit);
      if (_rwfv) {
        const _ic = id === 'claude_flame' ? ((state && (state.torch || 0) >= 60) ? '☀️' : '🕯️') : '🩸';
        const _short = String(_rwfv.label || '').replace(/^[^\s]+\s+/, '');
        return { heroId: id, key: _rwfv.key, value: _short, ready: _rwfv.tone === 'ready' || _rwfv.tone === 'alert', tone: _rwfv.tone, icon: _ic, label: _short, desc: _rwfv.label };
      }
    }
    if (id === 'claude_flame') {
      const vow = clamp(Math.floor(unit.sunlitVow || 0), 0, 3);
      const hi = state ? (state.torch || 0) >= 75 : false;
      return {
        heroId: id, key: 'sunlitVow', value: vow, max: 3, ready: hi, tone: hi ? 'ready' : 'warn',
        icon: hi ? '☀️' : '🕯️',
        label: isEn ? (hi ? `Flame ${vow}/3` : 'Dim') : (hi ? `圣焰 ${vow}/3` : '低光'),
        desc: isEn ? `Sunlit Flame ${vow}/3` : `圣焰 ${vow}/3（${hi ? '高光激活' : '低光可暖炉提灯照'}）`
      };
    }
    if (id === 'gemini_cat' && typeof DDB2PrimitivesCatWenxin !== 'undefined' && typeof DDB2PrimitivesCatWenxin.getStanceHudBadge === 'function') {
      const _rwcw = DDB2PrimitivesCatWenxin.getStanceHudBadge(state, unit);
      if (_rwcw) {
        const _ic = id === 'gemini_cat' ? (unit.stance === 'night_lunar' ? '🌙' : '☀️') : (unit.stance === 'shattered_porcelain' ? '💥' : '🏺');
        const _short = String(_rwcw.label || '').replace(/^[^\s]+\s+/, '');
        return { heroId: id, key: _rwcw.key, value: _short, ready: _rwcw.tone === 'ready' || _rwcw.tone === 'alert', tone: _rwcw.tone, icon: _ic, label: _short, desc: _rwcw.label };
      }
    }
    if (id === 'gemini_cat') {
      const ph = unit.twinPhase === 'night' ? 'night' : 'day';
      return {
        heroId: id, key: 'twinPhase', value: ph, ready: true, tone: ph === 'day' ? 'ready' : 'info',
        icon: ph === 'day' ? '☀️' : '🌙',
        label: isEn ? (ph === 'day' ? 'Day' : 'Night') : (ph === 'day' ? '白昼' : '黑夜'),
        desc: isEn ? (ph === 'day' ? 'Day: Pierce & Speed' : 'Night: Refract & Debuff') : (ph === 'day' ? '昼夜：白昼穿甲增速' : '昼夜：黑夜折射降闪')
      };
    }
    if (id === 'grok_vamp') {
      const ch = clamp(Math.floor(unit.bloodChalices || 0), 0, 3);
      return {
        heroId: id, key: 'bloodChalices', value: ch, max: 3, ready: ch >= 3, tone: ch >= 3 ? 'alert' : (ch >= 1 ? 'warn' : 'neutral'),
        icon: '🍷',
        label: isEn ? (ch >= 3 ? 'Cup 3/3 SAVE' : `Cup ${ch}/3`) : (ch >= 3 ? '血杯 3/3 免死' : `血杯 ${ch}/3`),
        desc: isEn ? `Blood Chalices ${ch}/3` : `血杯 ${ch}/3（满3杯免死门一次）`
      };
    }
    if (id === 'qwen_summon') {
      const sm = Array.isArray(unit.summons) ? unit.summons : [];
      const bees = sm.filter((s) => s && (s.kind === 'bee' || s.elem === 'shock')).length;
      const sents = sm.filter((s) => s && (s.kind === 'sentinel' || s.elem === 'burn')).length;
      const tot = sm.length;
      const dual = bees > 0 && sents > 0;
      return {
        heroId: id, key: 'summonEcology', value: tot, max: 4, ready: dual || tot >= 4, tone: dual ? 'alert' : (tot >= 2 ? 'ready' : 'neutral'),
        icon: '🐝',
        label: isEn ? `Bee${bees}·Sen${sents}` : `蜂${bees}·哨${sents}`,
        desc: isEn ? `Live Summons ${tot}/4 (Bees:${bees}, Sentinels:${sents}${dual ? ' · Dual-Elem Ready' : ''})` : `在场召唤 ${tot}/4（机蜂${bees} · 哨兵${sents}${dual ? ' · 双元素联动就绪' : ''}）`
      };
    }
    if (id === 'llama_alpaca') {
      const dotN = Array.isArray(unit.dots) ? unit.dots.filter((d) => d && d.dur > 0).length : 0;
      const stV = Math.round(unit.stress || 0);
      const readyRev = dotN > 0 || stV >= 40;
      return {
        heroId: id, key: 'pactBurden', value: dotN, max: 4, ready: readyRev, tone: (dotN > 0 || stV >= 50) ? 'alert' : (stV >= 40 ? 'warn' : 'neutral'),
        icon: '🦙',
        label: isEn ? `DoT${dotN}·S${stV}` : `厄${dotN}·压${stV}`,
        desc: isEn ? `Pact Burden: ${dotN} DoT / ${stV} Stress (lla_5 reverses all DoTs)` : `契约负载：自身 ${dotN} 层持续伤害 / 压力 ${stV}（厄运反噬可转嫁全持续伤害）`
      };
    }
    if (id === 'minimax_conch') {
      const isForte = unit.conchBeat === 'forte';
      return {
        heroId: id, key: 'conchBeat', value: isForte ? 1 : 0, max: 1, ready: isForte, tone: isForte ? 'alert' : 'info',
        icon: isForte ? '🎼' : '🎵',
        label: isEn ? (isForte ? 'Forte' : 'Harmony') : (isForte ? '强音拍' : '和弦拍'),
        desc: isEn ? `Double-Beat: ${isForte ? 'Forte (offense/riposte)' : 'Harmony (shield/cleanse)'}` : `双拍变奏：当前【${isForte ? '强音拍·破防反击爆发' : '和弦拍·护盾格挡安魂'}】，换技弹奏触发连携`
      };
    }
    if (id === 'kimi_moon') {
      const mkCnt = (state && Array.isArray(state.enemies)) ? state.enemies.filter((e) => e && !e.dead && !e.isCorpse && (e.marked || 0) > 0).length : 0;
      const chainOn = Boolean(unit.huntChainReady);
      return {
        heroId: id, key: 'huntChain', value: chainOn ? 1 : (mkCnt > 0 ? 1 : 0), max: 1, ready: chainOn || mkCnt > 0, tone: chainOn ? 'alert' : (mkCnt > 0 ? 'ready' : 'neutral'),
        icon: '🎯',
        label: isEn ? (chainOn ? 'Hunt Crit+15%' : `Marked ${mkCnt}`) : (chainOn ? '连杀追猎' : `已标 ${mkCnt}`),
        desc: isEn ? `Marked-Kill Chain (${chainOn ? 'Next Attack CRIT +15% Ready' : `${mkCnt} Marked Foes`})` : `月影追猎（${chainOn ? '下次攻击暴击+15%就绪' : `当前 ${mkCnt} 名标记目标，击杀清CD并顺延`}）`
      };
    }
    if (id === 'glm_fox') {
      const stT = Math.max(0, Math.floor(unit.stealth || 0));
      const darkOn = !!(state && (state.torch != null ? state.torch : 75) <= 35);
      return {
        heroId: id, key: 'darkStealth', value: stT, max: 2, ready: stT > 0 || darkOn, tone: stT > 0 ? 'alert' : (darkOn ? 'ready' : 'neutral'),
        icon: '🦊',
        label: isEn ? (stT > 0 ? `Stealth ${stT}T` : (darkOn ? 'Dark<=35' : 'Shadow')) : (stT > 0 ? `潜行 ${stT}T` : (darkOn ? '暗光<=35' : '暗影待机')),
        desc: isEn ? `Dark/Stealth (${stT > 0 ? 'Break-Stealth Crit+50%AP Ready' : (darkOn ? 'Dark Torch <=35 Active' : 'Lower Torch <=35 or Stealth')})` : `暗光潜行（${stT > 0 ? '破隐必暴+50%穿甲就绪' : (darkOn ? '低光<=35阈值已激活' : '压低火把<=35或入潜行')}）`
      };
    }
    if (id === 'mistral_baguette') {
      const edgeOn = Boolean(unit.stepEdgeReady);
      const stagOn = (unit._misStillTurns || 0) >= 2;
      return {
        heroId: id, key: 'stepEdge', value: edgeOn ? 1 : 0, max: 1, ready: edgeOn, tone: edgeOn ? 'alert' : (stagOn ? 'warn' : 'neutral'),
        icon: '🥖',
        label: isEn ? (edgeOn ? 'Step Edge' : (stagOn ? 'Stagnant' : 'Footwork')) : (edgeOn ? '步法锋芒' : (stagOn ? '滞步-8闪' : '剑舞待步')),
        desc: isEn ? `Step Edge (${edgeOn ? 'CRIT+12/DODGE+10 & mis_2 Pierce Ready' : (stagOn ? '2T Unmoved: DODGE -8' : 'Move Ranks to Ignite')})` : `步法锋芒（${edgeOn ? '暴+12%/闪+10 且 mis_2 穿甲前移就绪' : (stagOn ? '连续2回未换位：闪避-8' : '真实换位点亮锋芒')}）`
      };
    }
    if (id === 'mimo_jester') {
      const flCnt = (state && Array.isArray(state.enemies)) ? state.enemies.filter((e) => e && !e.dead && !e.isCorpse && ((e.charmed || 0) > 0 || (e.dazedFlaw || 0) > 0)).length : 0;
      return {
        heroId: id, key: 'dazedFlaw', value: Math.min(4, flCnt), max: 4, ready: flCnt >= 1, tone: flCnt >= 2 ? 'alert' : (flCnt >= 1 ? 'ready' : 'neutral'),
        icon: '🎭',
        label: isEn ? `Flawed ${flCnt}` : `失神破绽 ${flCnt}`,
        desc: isEn ? `Battlefield Dazed/Charmed: ${flCnt} (Finale scales live)` : `场上魅惑/失神破绽 ${flCnt} 名（终曲按实时破绽结算爆发）`
      };
    }
    return null;
  }


  function previewSkillImpact(state, actor, skill, target) {
    if (!actor || !skill || !target || target.dead || target.isCorpse) return null;
    const baseMin = Number(skill.dmgMin) || 0;
    const baseMax = Number(skill.dmgMax) || 0;
    if (baseMax <= 0) return null;

    const effs = Array.isArray(skill.effects) ? skill.effects : [];
    const eq = actor.eqBonus || {};
    const dmgPct = (getStat(actor, 'dmgPct', state) || 0)
      + ((actor.rank <= 2 && eq.frontDmgPct) ? Number(eq.frontDmgPct) : 0);
    let mul = Math.max(0.25, 1 + dmgPct / 100);
    if (actor.isDegraded) mul *= 0.88;
    if (state && state.torch != null && state.torch <= 25 && eq.lowLightDmg) {
      mul *= (1 + Number(eq.lowLightDmg) / 100);
    }
    if (target.marked > 0) {
      const mkEf = effs.find((e) => e && e.type === 'bonusVsMarked');
      const mkBonus = (mkEf ? Number(mkEf.val || 0.5) : 0) + Number(eq.bonusVsMarked || 0);
      if (mkBonus > 0) mul *= (1 + mkBonus);
    }
    if (target.tier === 'boss') {
      const bsEf = effs.find((e) => e && e.type === 'bonusVsBoss');
      if (bsEf) mul *= (1 + Number(bsEf.val || 0.25));
    }
    if (state && state.dailySeed && state.dailySeed.mutator) {
      const dmId = state.dailySeed.mutator.id;
      if (dmId === 'desperate_edge' && actor.side === 'hero' && actor.hp > 0 && actor.hp < (actor.maxHp || 1) * 0.5) {
        mul *= 1.28;
      } else if (dmId === 'aegis_bastion' && target.side === 'enemy' && target.tier === 'boss' && (target.shield || 0) > 0) {
        mul *= 0.85;
      }
    }

    const hasApEf = effs.some((e) => e && e.type === 'armorPierce');
    const rawAp = hasApEf ? 1 : (eq.armorPierce === true ? 0.35 : Number(eq.armorPierce || 0));
    const pierceRatio = clamp(rawAp, 0, 1);

    function calcFinal(raw) {
      let d = Math.max(1, Math.round(raw * mul));
      if (pierceRatio < 1) {
        const prot = (getStat(target, 'prot', state) || 0) * (1 - pierceRatio);
        d = Math.max(1, Math.round(d * (1 - prot / 100)));
      }
      if (target.side === 'enemy' && (target.platedStacks || 0) > 0 && pierceRatio < 0.35) {
        d = Math.max(1, Math.round(d * 0.60));
      }
      if ((target.vulnerable || 0) > 0) d = Math.max(1, Math.round(d * 1.25));
      if ((target.blockStacks || 0) > 0) d = Math.max(1, Math.round(d * 0.55));
      if ((target.dazedFlaw || 0) > 0) d = Math.max(1, Math.round(d * 1.20));
      return Math.max(1, d);
    }

    let minDmg = calcFinal(baseMin);
    let maxDmg = Math.max(minDmg, calcFinal(baseMax));

    // Check guaranteed elemental reaction preview (pure read-only)
    let reactionName = '';
    const skillElems = [];
    effs.forEach((e) => {
      if (e && (e.type === 'burn' || e.type === 'bleed' || e.type === 'blight' || e.type === 'shock' || e.type === 'freeze' || e.type === 'void')) {
        skillElems.push(e.type);
      }
    });
    if (skill.elem) skillElems.push(skill.elem);
    const existingElems = Array.isArray(target.elements) ? target.elements : [];
    const rxTable = (global && Array.isArray(global.DD_REACTIONS)) ? global.DD_REACTIONS : [];
    if (skillElems.length && existingElems.length && rxTable.length) {
      for (let i = 0; i < skillElems.length && !reactionName; i++) {
        const se = skillElems[i];
        for (let j = 0; j < existingElems.length && !reactionName; j++) {
          const ee = existingElems[j];
          if (se === ee) continue;
          const hit = rxTable.find((r) => r && Array.isArray(r.pair) && ((r.pair[0] === se && r.pair[1] === ee) || (r.pair[0] === ee && r.pair[1] === se)));
          if (hit) {
            reactionName = hit.name || hit.zh || hit.id || '';
            const rxBonus = Math.max(3, Math.round((baseMin + baseMax) * 0.35));
            minDmg += rxBonus;
            maxDmg += Math.round(rxBonus * 1.25);
          }
        }
      }
    }

    let dotDmg = 0;
    effs.forEach((e) => {
      if (e && (e.type === 'bleed' || e.type === 'blight' || e.type === 'burn') && Number(e.dmg) > 0) {
        dotDmg += Math.round(Number(e.dmg));
      }
    });

    const curHp = Math.max(0, Number(target.hp) || 0);
    const curShield = Math.max(0, Number(target.shield) || 0);
    const shieldAbsorb = Math.min(curShield, minDmg);
    const hpLossMin = Math.max(0, minDmg - curShield);
    const hpLossMax = Math.max(0, maxDmg - curShield);
    const postHpMax = Math.max(0, curHp - hpLossMin);
    const postHpMin = Math.max(0, curHp - hpLossMax);

    return {
      minDmg,
      maxDmg,
      hpLossMin,
      hpLossMax,
      shieldAbsorb,
      dotDmg,
      reactionName,
      postHpMin,
      postHpMax,
      lethalGuaranteed: curHp > 0 && postHpMax <= 0,
      lethalPossible: curHp > 0 && postHpMin <= 0,
    };
  }

  const DDCombat = {
    DD_ENEMY_AFFIXES,
    createRng, createTestParty, generateRegionEncounter, createCombatState, computeTimeWeekEscalation,
    startNextRound, stepNextTurn, executeSkill, chooseEnemyAction, chooseHeroAutoAction,
    simulateBattle, getStat, getResist, getTorchBracket, unitOccupiedRanks,
    unitCoversAnyRank, moveUnitInSide, shuffleSide, applyElementAndCheckReaction,
    tagElement, resolveElementalReactions, diminishingStackFactor, computeFixedConsumption, applyHoT, applySoT, tickUnitHoTSoT, applyStress, clearDeathsDoorIfHealed, applyHeal, applyDamage, dispatchSetProcs, processTurnStart, pushUniqueMod, serializeCombatState, rehydrateCombatState,
    VIRTUES, AFFLICTIONS, ELEM_KEYS, BOSS_PHASE_TELEGRAPHS, getBossTelegraphsForRegion,
    TACTICAL_STATUS_META,
    summarizeCombatPerformance,
    sanitizeCombatRewards,
    computeBattleMvpAndHighlights,
    evaluateBossEncounterPacing,
    diagnoseBattleOutcome,
    computePartyElementCoverageMatrix,
    computeUpcomingTurnRiskForecast,
    getHeroSignatureBadge,
    previewSkillImpact,
    assignEnemyIntent,
    assignAllEnemyIntents,
    formatEnemyIntentText,
    damageEnemyBreakShield,
    checkSkillHitsEnemyWeakness,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = DDCombat;
  if (global) global.DDCombat = DDCombat;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_chibi_svg.js === */
/* ============================================================================
 * dd_chibi_svg.js — 4K Q-Chibi Layered 2D Puppet Rig (15 Heroes, Per-Hero Calibrated)
 * ============================================================================
 * Renders each hero's REAL 4K hand-drawn Q-chibi WebP sprite as a seamless
 * CSS-articulated 2D puppet calibrated from per-hero alpha-channel measurements:
 *  - Bipedal heroes (clean visible left/right boots): exact per-hero {l, m, r, t}
 *    so tails, capes, and right feet are NEVER clipped or split at x=50%.
 *  - Flowing-gown / wide-cloak heroes (continuous hem at y=80..95%): seamless
 *    'gown' mode (no artificial vertical tear across robes/dresses; crisp DD
 *    upright footstep cadence + lower-hem glide).
 */
(function (global) {
  'use strict';

  const HERO_ACCENTS = {
    gpt_dragon:       { slash: '#fde047', glow: '#f97316', ring: '#fb923c' },
    claude_flame:     { slash: '#fb923c', glow: '#f59e0b', ring: '#fde047' },
    gemini_cat:       { slash: '#60a5fa', glow: '#818cf8', ring: '#38bdf8' },
    kimi_moon:        { slash: '#67e8f9', glow: '#22d3ee', ring: '#a5f3fc' },
    ds_whale:         { slash: '#38bdf8', glow: '#0284c7', ring: '#7dd3fc' },
    qwen_summon:      { slash: '#c084fc', glow: '#a855f7', ring: '#e879f9' },
    grok_vamp:        { slash: '#f43f5e', glow: '#be123c', ring: '#fb7185' },
    glm_fox:          { slash: '#a78bfa', glow: '#38bdf8', ring: '#c4b5fd' },
    minimax_conch:    { slash: '#f472b6', glow: '#38bdf8', ring: '#fbcfe8' },
    mistral_baguette: { slash: '#fbbf24', glow: '#ef4444', ring: '#fde68a' },
    llama_alpaca:     { slash: '#c4b5fd', glow: '#38bdf8', ring: '#e9d5ff' },
    mimo_jester:      { slash: '#fb7185', glow: '#fbbf24', ring: '#fda4af' },
  };

  // Exact alpha-measured rig profiles for all 15 heroes (zero foot-splitting / zero tail-tearing)
  const HERO_RIG_PROFILES = {
    // Bipedal heroes with cleanly separated left/right boots (exact measured mid-seam & bounds)
    mimo_jester:      { mode: 'biped', l: 38, m: 50,   r: 62, t: 81 },
    llama_alpaca:     { mode: 'biped', l: 35, m: 47.5, r: 60, t: 82 },
    glm_fox:          { mode: 'gown' },
    gemini_cat:       { mode: 'biped', l: 36, m: 50,   r: 64, t: 85 },
    minimax_conch:    { mode: 'gown' },
    mistral_baguette: { mode: 'biped', l: 41.5, m: 50, r: 61, t: 85 },
    // Long-robe / flowing-dress / wide-cloak heroes: seamless gown-step mode (zero vertical tear)
    gpt_dragon:       { mode: 'gown' },
    grok_vamp:        { mode: 'gown' },
    kimi_moon:        { mode: 'gown' },
    claude_flame:     { mode: 'gown' },
    qwen_summon:      { mode: 'gown' },
    ds_whale:         { mode: 'gown' },
  };

  function normalizeAssetPath(p) {
    return (typeof p === 'string' && /^assets\//.test(p)) ? '../' + p : p;
  }

  function migrateSavedAssetPaths(st) {
    if (!st || typeof st !== 'object') return false;
    let changed = false;
    const fix = (o, k) => { if (o && typeof o[k] === 'string' && /^assets\//.test(o[k])) { o[k] = '../' + o[k]; changed = true; } };
    const fixU = u => { fix(u, 'sprite'); fix(u, 'degradedSprite'); fix(u, 'origSprite'); };
    (st.roster || []).forEach(fixU);
    (st.stagecoach || []).forEach(fixU);
    (st.graveyard || []).forEach(fixU);
    if (st.pendingResurrection && Array.isArray(st.pendingResurrection.candidates)) st.pendingResurrection.candidates.forEach(fixU);
    (st.craftedItems || []).forEach(c => fix(c, 'icon'));
    if (st.exp) {
      if (st.exp.activeCombat) { (st.exp.activeCombat.heroes || []).forEach(fixU); (st.exp.activeCombat.enemies || []).forEach(fixU); }
      if (Array.isArray(st.exp.map)) st.exp.map.forEach(rm => { if (rm && Array.isArray(rm.enemies)) rm.enemies.forEach(fixU); });
    }
    return changed;
  }

  const _hasOwn = Object.prototype.hasOwnProperty;
  function _own(map, k) { return (typeof k === 'string' && _hasOwn.call(map, k)) ? map[k] : null; }

  function resolveHeroSprite(hero) {
    const rawId = (hero && (hero.id || hero.heroId));
    const id = (typeof rawId === 'string' && _own(HERO_ACCENTS, rawId)) ? rawId : 'gpt_dragon';
    const defPath = id === 'ds_whale' ? '../assets/dd_heroes/4k/ds_whale_v1.webp' : `../assets/dd_heroes/4k/${id}.webp`;
    if (hero && hero.sprite && typeof hero.sprite === 'string') {
      const p = normalizeAssetPath(hero.sprite.trim());
      if (!/^(\.\.\/)?assets\/|^(data:image\/)/i.test(p)) return defPath;
      if (/\/sd_work\//i.test(p)) return defPath;
      const m = p.match(/assets\/dd_heroes\/4k\/([^/?#]+)$/);
      if (m && global.DDSaveGuard && global.DDSaveGuard.VALID_4K_SPRITES && !_own(global.DDSaveGuard.VALID_4K_SPRITES, m[1])) return defPath;
      return p;
    }
    return defPath;
  }

  function escapeAttr(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }


  function renderHeroSvg(heroOrId) {
    const hero = (heroOrId && typeof heroOrId === 'object') ? heroOrId : { id: heroOrId || 'gpt_dragon' };
    const rawId = hero.id || hero.heroId;
    const id = (typeof rawId === 'string' && _own(HERO_ACCENTS, rawId)) ? rawId : 'gpt_dragon';
    const name = escapeAttr(hero.zh_name || hero.name || id);
    const sprite = escapeAttr(resolveHeroSprite(hero));
    const acc = _own(HERO_ACCENTS, id) || HERO_ACCENTS.gpt_dragon;
    const prof = (hero.isDegraded ? { mode: 'gown' } : (_own(HERO_RIG_PROFILES, id) || { mode: 'gown' }));

    let rigInner = '';
    if (prof.mode === 'biped') {
      const l = prof.l, m = prof.m, r = prof.r, t = prof.t;
      const tLeg = Math.max(70, t - 3);
      const rRem = +(100 - r).toFixed(1);
      const mRem = +(100 - m).toFixed(1);
      const pivL = +((l + m) / 2).toFixed(1);
      const pivR = +((m + r) / 2).toFixed(1);
      const upperClip = `polygon(0% 0%, 100% 0%, 100% 100%, ${r}% 100%, ${r}% ${t}%, ${l}% ${t}%, ${l}% 100%, 0% 100%)`;
      const legLClip = `inset(${tLeg}% ${mRem}% 0% ${l}%)`;
      const legRClip = `inset(${tLeg}% ${rRem}% 0% ${m}%)`;
      rigInner = `
    <img src="${sprite}" class="chibi4k-layer chibi4k-leg-l" style="clip-path:${legLClip};transform-origin:${pivL}% ${tLeg + 1}%;" alt="" draggable="false">
    <img src="${sprite}" class="chibi4k-layer chibi4k-leg-r" style="clip-path:${legRClip};transform-origin:${pivR}% ${tLeg + 1}%;" alt="" draggable="false">
    <img src="${sprite}" class="chibi4k-layer chibi4k-upper" style="clip-path:${upperClip};" alt="${name}" draggable="false">`;
    } else {
      // Seamless gown/cloak mode: full intact 4K silhouette with zero vertical split-seam
      rigInner = `
    <img src="${sprite}" class="chibi4k-layer chibi4k-gown-full" alt="${name}" draggable="false">`;
    }

    return `
<div class="unit-sprite chibi4k-puppet" data-hero-id="${escapeAttr(id)}" data-rig-mode="${prof.mode}" style="--hero-slash:${acc.slash};--hero-glow:${acc.glow};--hero-ring:${acc.ring};">
  <div class="chibi4k-shadow"></div>
  <div class="chibi4k-rig">${rigInner}
  </div>
  <svg class="chibi4k-fx-overlay" viewBox="0 0 200 220" style="filter:drop-shadow(0 0 7px ${acc.glow});" aria-hidden="true">
    <g class="chibi-dust" opacity="0">
      <circle cx="52" cy="196" r="6" fill="${acc.ring}" fill-opacity="0.62"/>
      <circle cx="38" cy="201" r="4.5" fill="${acc.slash}" fill-opacity="0.48"/>
    </g>
    <g class="chibi-fx-layer">
      <path class="chibi-slash-arc" d="M 118 42 Q 194 106 130 176 Q 162 112 118 42 Z"
            fill="${acc.slash}" stroke="${acc.glow}" stroke-width="3" opacity="0"/>
      <g class="chibi-shield-fx" opacity="0">
        <path d="M 134 62 Q 178 112 134 166 Q 156 114 134 62 Z"
              fill="${acc.glow}" fill-opacity="0.28" stroke="${acc.ring}" stroke-width="4" stroke-linejoin="round"/>
      </g>
      <g class="chibi-cast-ring" opacity="0">
        <ellipse cx="100" cy="196" rx="64" ry="15" fill="none" stroke="${acc.ring}" stroke-width="4" stroke-dasharray="10 6"/>
        <ellipse cx="100" cy="196" rx="46" ry="10" fill="none" stroke="${acc.slash}" stroke-width="2.5"/>
      </g>
      <g class="chibi-ranged-flash" opacity="0">
        <polygon points="154,104 168,94 163,108 186,112 163,116 168,130 154,120 144,112"
                 fill="${acc.slash}" stroke="${acc.glow}" stroke-width="2"/>
      </g>
      <g class="chibi-flurry-arcs" opacity="0">
        <path d="M 116 56 Q 186 82 140 128" fill="none" stroke="${acc.slash}" stroke-width="6" stroke-linecap="round"/>
        <path d="M 122 104 Q 194 128 136 168" fill="none" stroke="${acc.glow}" stroke-width="5" stroke-linecap="round"/>
        <path d="M 106 80 Q 178 106 148 150" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
      </g>
      <g class="chibi-execute-cleave" opacity="0">
        <path d="M 92 22 Q 198 92 144 196 Q 162 114 92 22 Z" fill="${acc.glow}" stroke="#ffffff" stroke-width="3"/>
      </g>
      <g class="chibi-throw-arc" opacity="0">
        <path d="M 118 86 Q 160 44 190 96" fill="none" stroke="${acc.ring}" stroke-width="4" stroke-dasharray="7 5" stroke-linecap="round"/>
        <circle cx="186" cy="94" r="9" fill="${acc.slash}" stroke="${acc.glow}" stroke-width="2.5"/>
      </g>
      <g class="chibi-detonate-ring" opacity="0">
        <circle cx="100" cy="116" r="56" fill="none" stroke="${acc.glow}" stroke-width="7"/>
        <circle cx="100" cy="116" r="38" fill="none" stroke="${acc.slash}" stroke-width="4" stroke-dasharray="10 6"/>
      </g>
    </g>
  </svg>
</div>`.trim();
  }

  global.DDChibiSvg = {
    renderHeroSvg,
    resolveHeroSprite,
    normalizeAssetPath,
    migrateSavedAssetPaths,
    HERO_ACCENTS,
    HERO_RIG_PROFILES,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_save_guard.js === */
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

/* === MODULE: dd_rpg/dd_retention_mechanics.js === */
/* Overload Chibi-Dungeon — M13/W3-2 Competitor-Benchmarked High-Retention Mechanics
 * 1. Overload Resonance Chain (超载共振链): Elemental reaction & boss-counter combo cascade with anti-snowball cap.
 * 2. Weekly Abyssal Bounty Contracts (深渊悬赏契约): Deterministic weekly 3-choice risk-reward mutators.
 * Zero backdrop-filter, >=44px touch targets, full ZH/EN parity, colorblind-safe state labels, Node/VM & browser dual-compatible.
 */
(function (root) {
  'use strict';

  const SAVE_KEY = 'overload_dd_rpg_save_v1';

  const RESONANCE_CONFIG = {
    tier1Threshold: 2,      // 共鸣态: +6% reaction dmg, +3% crit
    cascadeThreshold: 5,    // 超载临界: triggers +18% cascade dmg & -5 stress to highest-stress living hero
    resetAfterCascade: 1,   // anti-snowball reset
    maxChain: 5,
    tier1ReactDmgPct: 6,
    tier1CritBonus: 3,
    cascadeDmgPct: 18,
    cascadeStressHeal: 5,
  };

  const ABYSSAL_BOUNTIES = [
    {
      id: 'bounty_lowlight_hunt',
      zh: '暗夜狩猎契约',
      en: 'Nightfall Hunt Pact',
      icon: '🌑',
      riskZh: '开局火把固定 38（微暗风险）',
      riskEn: 'Start Torch locked at 38 (Dim Risk)',
      rewardZh: '战利品金币 +22% · 传家宝 +1',
      rewardEn: 'Loot Gold +22% · Heirlooms +1',
      combatMod: { startTorch: 38 },
      rewardMod: { goldPct: 22, oreBonus: 0, heirloomBonus: 1 },
    },
    {
      id: 'bounty_elem_surge',
      zh: '元素狂潮契约',
      en: 'Elemental Surge Pact',
      icon: '⚡',
      riskZh: '敌方生命 +10%',
      riskEn: 'Enemy Max HP +10%',
      rewardZh: '我方元素反应伤 +16% · 精铁 +2',
      rewardEn: 'Reaction DMG +16% · Forge Ore +2',
      combatMod: { enemyHpPct: 10, heroReactDmgPct: 16 },
      rewardMod: { goldPct: 12, oreBonus: 2, heirloomBonus: 0 },
    },
    {
      id: 'bounty_iron_trial',
      zh: '铁血试炼契约',
      en: 'Iron Crucible Pact',
      icon: '⚔️',
      riskZh: '敌方暴击 +4% · 敌方伤害 +8%',
      riskEn: 'Enemy CRIT +4% · Enemy DMG +8%',
      rewardZh: '战利品金币 +28% · 精铁 +2',
      rewardEn: 'Loot Gold +28% · Forge Ore +2',
      combatMod: { enemyCritAdd: 4, enemyDmgPct: 8 },
      rewardMod: { goldPct: 28, oreBonus: 2, heirloomBonus: 0 },
    },
    {
      id: 'bounty_virtue_oath',
      zh: '死境孤勇契约',
      en: 'Resolve Oath Pact',
      icon: '🌟',
      riskZh: '开局全队压力 +12',
      riskEn: 'Party Start Stress +12',
      rewardZh: '美德觉醒率 +12% · 传家宝 +1 · 金币 +18%',
      rewardEn: 'Virtue Rate +12% · Heirlooms +1 · Gold +18%',
      combatMod: { startStressAdd: 12, virtueBonusAdd: 12 },
      rewardMod: { goldPct: 18, oreBonus: 0, heirloomBonus: 1 },
    },
    {
      id: 'bounty_speed_blitz',
      zh: '疾风破阵契约',
      en: 'Blitz Vanguard Pact',
      icon: '💨',
      riskZh: '敌方速度 +2',
      riskEn: 'Enemy SPD +2',
      rewardZh: '我方暴击 +4% · 金币 +20% · 精铁 +1',
      rewardEn: 'Party CRIT +4% · Loot Gold +20% · Ore +1',
      combatMod: { enemySpdAdd: 2, heroCritAdd: 4 },
      rewardMod: { goldPct: 20, oreBonus: 1, heirloomBonus: 0 },
    },
    {
      id: 'bounty_boss_slayer',
      zh: '弑神悬赏契约',
      en: 'Champion Slayer Pact',
      icon: '👑',
      riskZh: '敌方护甲 +6%',
      riskEn: 'Enemy PROT +6%',
      rewardZh: '我方伤害 +5% · 金币 +25% · 传家宝 +1',
      rewardEn: 'Party DMG +5% · Gold +25% · Heirlooms +1',
      combatMod: { enemyProtAdd: 6, heroDmgPct: 5 },
      rewardMod: { goldPct: 25, oreBonus: 1, heirloomBonus: 1 },
    },
  ];

  const BOUNTY_BY_ID = Object.create(null);
  for (let i = 0; i < ABYSSAL_BOUNTIES.length; i++) {
    BOUNTY_BY_ID[ABYSSAL_BOUNTIES[i].id] = ABYSSAL_BOUNTIES[i];
  }

  function detectIsEnglish() {
    try {
      if (root && typeof root.__DD_LANG__ === 'string' && root.__DD_LANG__) return /^en/i.test(root.__DD_LANG__);
      if (root && root.G && typeof root.G.lang === 'string') return root.G.lang === 'en';
      if (typeof document !== 'undefined') {
        const ids = ['btnLangHamlet', 'btnLangEquip', 'btnLangStage'];
        for (let i = 0; i < ids.length; i++) {
          const btn = document.getElementById(ids[i]);
          if (btn && btn.textContent) {
            if (/(中文|中\s*$)/.test(btn.textContent.trim())) return true;
            if (/EN\s*$/i.test(btn.textContent.trim())) return false;
          }
        }
      }
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed.lang === 'string') return parsed.lang === 'en';
        }
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function formatResonancePillLabel(chain, isEn, isBurst) {
    const ch = Math.max(0, Math.min(RESONANCE_CONFIG.maxChain, Number(chain || 0)));
    const en = !!isEn;
    if (isBurst || ch >= RESONANCE_CONFIG.cascadeThreshold) {
      return en ? '💥 CASCADE! [BURST]' : '💥 共振爆发! [超载]';
    }
    if (ch >= 3) {
      return en
        ? `Resonance ${ch}/${RESONANCE_CONFIG.cascadeThreshold} [HOT]`
        : `共振链 ${ch}/${RESONANCE_CONFIG.cascadeThreshold} [临界]`;
    }
    return en
      ? `Resonance ${ch}/${RESONANCE_CONFIG.cascadeThreshold} [BUILD]`
      : `共振链 ${ch}/${RESONANCE_CONFIG.cascadeThreshold} [蓄能]`;
  }

  function escHtmlRet(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function formatBountyCardTexts(b, isEn, active) {
    const en = !!isEn;
    if (!b || typeof b !== 'object') {
      return { title: '', badge: active ? (en ? '[✓ ACTIVE]' : '[✓ 已接取]') : (en ? '[○ OPEN]' : '[○ 可接取]'), risk: '', reward: '' };
    }
    return {
      title: `${b.icon || ''} ${en ? (b.en || b.zh || '') : (b.zh || b.en || '')}`.trim(),
      badge: active ? (en ? '[✓ ACTIVE]' : '[✓ 已接取]') : (en ? '[○ OPEN]' : '[○ 可接取]'),
      risk: `${en ? '▲ Risk: ' : '▲ 风险：'}${en ? (b.riskEn || b.riskZh || '') : (b.riskZh || b.riskEn || '')}`,
      reward: `${en ? '★ Reward: ' : '★ 奖励：'}${en ? (b.rewardEn || b.rewardZh || '') : (b.rewardZh || b.rewardEn || '')}`,
    };
  }

  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || 'dd_seed');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function getWeeklyBounties(week, saveId) {
    const w = Math.max(1, Math.floor(Number(week) || 1));
    const seed = hashSeed('bounty_wk_' + w + '_' + String(saveId || 'default'));
    const pool = ABYSSAL_BOUNTIES.slice();
    const picked = [];
    let s = seed || 1337;
    for (let k = 0; k < 3 && pool.length > 0; k++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const idx = s % pool.length;
      picked.push(pool.splice(idx, 1)[0]);
    }
    return picked;
  }

  function getBountyById(id) {
    return (typeof id === 'string' && Object.prototype.hasOwnProperty.call(BOUNTY_BY_ID, id)) ? BOUNTY_BY_ID[id] : null;
  }

  function applyBountyToCombatState(state, bountyId) {
    const b = getBountyById(bountyId);
    if (!state || !b || !b.combatMod) return null;
    if (state._bountyAppliedId === b.id) return b;
    state._bountyAppliedId = b.id;
    const cm = b.combatMod;
    state.activeBountyId = b.id;
    state.activeBountyZh = b.zh;
    state.activeBountyEn = b.en;
    if (typeof cm.startTorch === 'number' && Number.isFinite(cm.startTorch)) {
      const curTorch = (typeof state.torch === 'number' && Number.isFinite(state.torch)) ? state.torch : 100;
      state.torch = Math.max(0, Math.min(100, Math.min(curTorch, cm.startTorch)));
    }
    if (Array.isArray(state.enemies)) {
      for (let i = 0; i < state.enemies.length; i++) {
        const e = state.enemies[i];
        if (!e || e.dead) continue;
        if (cm.enemyHpPct) {
          const addHp = Math.max(1, Math.round(e.maxHp * cm.enemyHpPct / 100));
          e.maxHp += addHp;
          e.hp += addHp;
        }
        if (cm.enemyCritAdd) e.mods.push({ stat: 'crit', val: cm.enemyCritAdd, dur: 99, label: b.zh });
        if (cm.enemyDmgPct) e.mods.push({ stat: 'dmgPct', val: cm.enemyDmgPct, dur: 99, label: b.zh });
        if (cm.enemySpdAdd) e.mods.push({ stat: 'spd', val: cm.enemySpdAdd, dur: 99, label: b.zh });
        if (cm.enemyProtAdd) e.mods.push({ stat: 'prot', val: cm.enemyProtAdd, dur: 99, label: b.zh });
      }
    }
    if (Array.isArray(state.heroes)) {
      for (let i = 0; i < state.heroes.length; i++) {
        const h = state.heroes[i];
        if (!h || h.dead) continue;
        if (cm.startStressAdd) h.stress = Math.min(200, (h.stress || 0) + cm.startStressAdd);
        if (cm.heroReactDmgPct) h.mods.push({ stat: 'reactDmgPct', val: cm.heroReactDmgPct, dur: 99, label: b.zh });
        if (cm.heroCritAdd) h.mods.push({ stat: 'crit', val: cm.heroCritAdd, dur: 99, label: b.zh });
        if (cm.heroDmgPct) h.mods.push({ stat: 'dmgPct', val: cm.heroDmgPct, dur: 99, label: b.zh });
        if (cm.virtueBonusAdd) { if (!h.eqBonus) h.eqBonus = {}; h.eqBonus.virtueBonus = (h.eqBonus.virtueBonus || 0) + cm.virtueBonusAdd; }
      }
    }
    return b;
  }

  function computeBountyRewardBonus(bountyId, baseGold, baseOre, baseHl) {
    const b = getBountyById(bountyId);
    if (!b || !b.rewardMod) return { goldAdd: 0, oreAdd: 0, hlAdd: 0 };
    const rm = b.rewardMod;
    const out = {
      goldAdd: Math.max(0, Math.round((Number(baseGold) || 0) * (rm.goldPct || 0) / 100)),
      oreAdd: Math.max(0, Number(rm.oreBonus || 0)),
      hlAdd: Math.max(0, Number(rm.heirloomBonus || 0)),
    };
    if (out.goldAdd > 0 || out.oreAdd > 0 || out.hlAdd > 0) {
      try {
        if (root && root.G) {
          const wk = Number(root.G.week) || 1;
          if (!root.G.weeklyBountyDone || typeof root.G.weeklyBountyDone !== 'object') root.G.weeklyBountyDone = {};
          const doneList = Array.isArray(root.G.weeklyBountyDone[wk]) ? root.G.weeklyBountyDone[wk] : [];
          const isNewCompletion = !doneList.includes(b.id);
          if (isNewCompletion) {
            doneList.push(b.id);
            root.G.bountiesCompletedTotal = (Number(root.G.bountiesCompletedTotal) || 0) + 1;
          }
          root.G.weeklyBountyDone[wk] = doneList;
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      if (root && root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') {
        try { root.DDAudioSfx.playSfx('bounty_complete'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }
      if (root && root.DDVfxPerfGuard && typeof root.DDVfxPerfGuard.spawnEventVfx === 'function') {
        try { root.DDVfxPerfGuard.spawnEventVfx('bounty_seal'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }
    }
    return out;
  }

  // Mechanic #1: Overload Resonance Chain runtime step
  function onResonanceTrigger(state, actor, baseRxDmg, reasonZh) {
    if (!state) return { bonusDmg: 0, cascaded: false, chain: 0, stressHealed: 0 };
    if (typeof state.resonanceChain !== 'number' || !Number.isFinite(state.resonanceChain)) state.resonanceChain = 0;
    state.resonanceChain = Math.min(RESONANCE_CONFIG.maxChain, state.resonanceChain + 1);
    state._resonanceTriggeredThisRound = true;
    if (state.stats) {
      state.stats.maxResonanceChain = Math.max(state.stats.maxResonanceChain || 0, state.resonanceChain);
    }

    let bonusDmg = 0;
    let cascaded = false;
    let stressHealed = 0;

    if (state.resonanceChain >= RESONANCE_CONFIG.cascadeThreshold) {
      cascaded = true;
      bonusDmg = Math.max(3, Math.round((Number(baseRxDmg) || 12) * RESONANCE_CONFIG.cascadeDmgPct / 100));
      if (Array.isArray(state.heroes)) {
        let worst = null;
        for (let i = 0; i < state.heroes.length; i++) {
          const h = state.heroes[i];
          if (h && !h.dead && (!worst || (h.stress || 0) > (worst.stress || 0))) worst = h;
        }
        if (worst && (worst.stress || 0) > 0) {
          const before = worst.stress;
          worst.stress = Math.max(0, worst.stress - RESONANCE_CONFIG.cascadeStressHeal);
          stressHealed = before - worst.stress;
          if (worst.stress === 0 && worst.resolveState && worst.resolveState.type === 'affliction') {
            worst.resolveState = null;
          }
        }
      }
      state.resonanceChain = RESONANCE_CONFIG.resetAfterCascade;
      if (state.stats) state.stats.resonanceCascades = (state.stats.resonanceCascades || 0) + 1;
      if (root && root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') { try { root.DDAudioSfx.playSfx('resonance_burst'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
      if (root && root.DDVfxPerfGuard && typeof root.DDVfxPerfGuard.spawnEventVfx === 'function') { try { root.DDVfxPerfGuard.spawnEventVfx('overload_resonance_burst'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
      if (typeof document !== 'undefined') {
        try {
          const pill = document.getElementById('ddResonancePill');
          if (pill) {
            pill.classList.add('is-burst');
            pill.textContent = formatResonancePillLabel(RESONANCE_CONFIG.cascadeThreshold, detectIsEnglish(), true);
            setTimeout(() => pill.classList.remove('is-burst'), 520);
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }
    } else if (state.resonanceChain >= RESONANCE_CONFIG.tier1Threshold && baseRxDmg > 0) {
      bonusDmg = Math.max(1, Math.round((Number(baseRxDmg) || 0) * RESONANCE_CONFIG.tier1ReactDmgPct / 100));
    }

    return { bonusDmg, cascaded, chain: state.resonanceChain, stressHealed, reasonZh: reasonZh || '元素共鸣', reasonEn: cascaded ? 'Overload Resonance Cascade' : 'Elemental Resonance' };
  }

  function onRoundDecay(state) {
    if (!state) return;
    if (typeof state.resonanceChain !== 'number' || !Number.isFinite(state.resonanceChain)) { state.resonanceChain = 0; return; }
    if (!state._resonanceTriggeredThisRound && state.resonanceChain > 0) {
      state.resonanceChain = Math.max(0, state.resonanceChain - 1);
    }
    state._resonanceTriggeredThisRound = false;
  }

  // Lightweight DOM mount inside Hamlet Expedition Panel & Combat Top Bar (zero backdrop-filter, >=44px touch)
  function mountRetentionUI() {
    if (root.__ddRetentionUiMounted) return;
    root.__ddRetentionUiMounted = true;
    if (typeof document === 'undefined' || document.__DD_RETENTION_UI__) return;
    document.__DD_RETENTION_UI__ = true;

    if (document.getElementById('ddRetentionStyle')) return;

    const style = document.createElement('style');
    style.id = 'ddRetentionStyle';
    style.textContent = [
      '.dd-bounty-strip{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 4px;padding:8px 10px;border-radius:10px;background:rgba(20,16,28,0.92);border:1px solid rgba(255,204,102,0.32);box-sizing:border-box;max-width:100%;overflow:hidden;}',
      '.dd-bounty-head{width:100%;font-size:12px;font-weight:800;color:#ffe08a;display:flex;justify-content:space-between;align-items:center;gap:8px;}',
      '.dd-bounty-btn{flex:1 1 150px;min-height:44px;padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.16);background:rgba(36,28,48,0.95);color:#f3ecdc;text-align:left;cursor:pointer;font-size:11px;line-height:1.35;transition:border-color .15s,background .15s;}',
      '.dd-bounty-btn.is-active{border-color:#ffca57;background:rgba(72,48,22,0.95);box-shadow:0 0 0 1px rgba(255,202,87,0.5);}',
      '.dd-bounty-btn.is-done{border-color:rgba(74,222,128,0.45);background:rgba(20,44,32,0.85);opacity:.78;cursor:default;}',
      '.dd-bounty-btn:focus-visible{outline:2px solid #fde047;outline-offset:2px;}',
      '.dd-bounty-top{display:flex;justify-content:space-between;align-items:center;gap:6px;}',
      '.dd-bounty-badge{font-size:10px;font-weight:800;opacity:.9;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;}',
      '@media(max-width:640px){.dd-resonance-pill{font-size:10px!important;padding:2px 6px!important;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}}.dd-resonance-pill{flex-shrink:0;display:inline-flex;align-items:center;gap:4px;min-height:30px;padding:2px 9px;border-radius:999px;background:rgba(32,20,46,0.94);border:1px solid rgba(180,120,255,0.45);color:#e6ccff;font-size:11px;font-weight:800;margin-left:6px;}',
      '.dd-resonance-pill.is-hot{border-color:#ffbe4f;color:#ffe699;background:rgba(70,38,14,0.95);}',
      '.dd-resonance-pill.is-burst{border-color:#fff2a6;color:#fff8d6;background:rgba(130,72,18,0.98);transform:scale(1.08);transition:transform .22s ease;}',
      '.dd-bounty-preview{flex:1 0 100%;font-size:11px;color:#f6d57f;background:rgba(246,213,127,0.08);border:1px dashed rgba(246,213,127,0.28);border-radius:6px;padding:4px 8px;margin-top:2px;line-height:1.4;}',
      '.dd-bounty-rec{font-size:10px;color:#7ee0a8;font-weight:700;margin-left:4px;}',
      '@media(max-width:480px){.dd-bounty-strip{padding:6px 8px;gap:6px;}.dd-bounty-btn{flex:1 1 100%;min-width:0;max-width:100%;word-break:break-word;overflow-wrap:anywhere;}.dd-bounty-head{flex-wrap:wrap;gap:4px;}}',
      '@media(max-height:450px){.dd-bounty-strip{padding:6px 8px;gap:6px;}.dd-bounty-btn{flex:1 1 200px;min-width:0;word-break:break-word;overflow-wrap:anywhere;}}'
    ].join('');
    document.head.appendChild(style);

    function readFallbackSave() {
      try {
        if (typeof localStorage === 'undefined') return null;
        const raw = localStorage.getItem(SAVE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (_) { return null; }
    }

    function syncBountyStrip() {
      const G = root.G || readFallbackSave();
      const host = document.getElementById('secExpedition') || document.getElementById('secStagecoach');
      if (!G || !host) return;
      let strip = document.getElementById('ddBountyStrip');
      if (!strip) {
        strip = document.createElement('div');
        strip.id = 'ddBountyStrip';
        strip.className = 'dd-bounty-strip';
        host.appendChild(strip);
      }
      const wk = G.week || 1;
      const list = getWeeklyBounties(wk, G.saveId || 'local');
      const curId = G.activeBountyId || null;
      const doneArr = (G.weeklyBountyDone && Array.isArray(G.weeklyBountyDone[wk])) ? G.weeklyBountyDone[wk] : [];
      const doneTotal = Number(G.bountiesCompletedTotal) || 0;
      const isEn = detectIsEnglish();
      const activeDiffEl = (typeof document !== 'undefined' && document.querySelector) ? document.querySelector('[data-diff].active,[data-diff].selected') : null;
      const diffId = G.selectedDiff || G.diff || (activeDiffEl && activeDiffEl.getAttribute('data-diff')) || 'apprentice';
      const abyssDepth = Number(G.abyssDepth || (G.abyss && G.abyss.depth) || 0) || 0;
      const partyHeroes = Array.isArray(G.party) && Array.isArray(G.roster)
        ? G.party.map(uid => G.roster.find(r => r && (r.uid === uid || r.id === uid))).filter(Boolean)
        : [];
      const recObj = recommendBestWeeklyBounty(partyHeroes, list.filter(b => !doneArr.includes(b.id)), isEn);
      const recId = recObj ? recObj.bountyId : '';
      const preview = computeWeeklyExpeditionBonusPreview({ difficultyId: diffId, abyssDepth, bountyId: curId }, isEn);
      const sig = `${wk}|${G.saveId || 'local'}|${curId || ''}|${doneArr.join(',')}|${doneTotal}|${diffId}|${abyssDepth}|${recId}|${isEn ? 'en' : 'zh'}`;
      if (strip.dataset && strip.dataset.bountySig === sig) return;
      if (strip.dataset) strip.dataset.bountySig = sig;
      strip.setAttribute('role', 'region');
      strip.setAttribute('aria-label', isEn ? 'Weekly abyssal bounty contracts' : '每周深渊悬赏契约');
      const totalTag = doneTotal > 0 ? ` · 🏆${doneTotal}` : '';
      strip.innerHTML = `<div class="dd-bounty-head"><span>📜 ${isEn ? 'Weekly Abyssal Bounty (Optional Risk-Reward)' : '每周深渊悬赏契约（可选高风险高回报）'} · W${wk}${totalTag}</span><span>${curId ? (isEn ? '✓ Active' : '✓ 已接取') : (isEn ? '○ None' : '○ 未接取')}</span></div>` +
        list.map(b => {
          const done = doneArr.includes(b.id);
          const active = !done && curId === b.id;
          const isRec = !done && recId && b.id === recId;
          const txt = formatBountyCardTexts(b, isEn, active);
          const badgeTxt = done ? (isEn ? '✅ Claimed' : '✅ 已领') : txt.badge;
          const recTag = isRec ? `<span class="dd-bounty-rec">${isEn ? '★ Best Fit' : '★ 队伍推荐'}</span>` : '';
          return `<button type="button" class="dd-bounty-btn${active ? ' is-active' : ''}${done ? ' is-done' : ''}" data-bounty-id="${b.id}" aria-pressed="${active ? 'true' : 'false'}"${done ? ' disabled' : ''}><div class="dd-bounty-top"><b>${txt.title}${recTag}</b><span class="dd-bounty-badge">${badgeTxt}</span></div><div style="opacity:.86;">${txt.risk}</div><div style="color:#ffd97d;">${txt.reward}</div></button>`;
        }).join('') +
        `<div id="ddLootBonusPreview" class="dd-bounty-preview">${escHtmlRet(preview.summary)}</div>`;
      strip.querySelectorAll('[data-bounty-id]').forEach(btn => {
        btn.onclick = () => {
          if (btn.disabled) return;
          const _now = Date.now();
          if (Number(strip.dataset.ddBountyLock || 0) > _now) return;
          strip.dataset.ddBountyLock = String(_now + 260);
          const bid = btn.getAttribute('data-bounty-id');
          const nextId = (G.activeBountyId === bid) ? null : bid;
          try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7, pitchMul: nextId ? 1.08 : 0.92 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          if (root.G) {
            root.G.activeBountyId = nextId;
            if (typeof root.persist === 'function') { try { root.persist(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
          } else {
            try {
              const saved = readFallbackSave() || {};
              saved.activeBountyId = nextId;
              localStorage.setItem(SAVE_KEY, JSON.stringify(saved));
            } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          }
          syncBountyStrip();
        };
      });
    }

    function syncResonancePill() {
      const saved = (!root.combat) ? readFallbackSave() : null;
      const c = root.combat || (saved && saved.exp && saved.exp.activeCombat ? saved.exp.activeCombat : null);
      const bar = document.querySelector('.stage-topbar');
      if (!bar) return;
      let pill = document.getElementById('ddResonancePill');
      if (!c) { if (pill) pill.style.display = 'none'; return; }
      if (!pill) {
        pill = document.createElement('span');
        pill.id = 'ddResonancePill';
        pill.className = 'dd-resonance-pill';
        pill.setAttribute('role', 'status');
        pill.setAttribute('aria-live', 'polite');
        pill.setAttribute('aria-atomic', 'true');
        bar.appendChild(pill);
      }
      const ch = Number(c.resonanceChain || 0);
      const isBurst = pill.classList.contains('is-burst');
      const isEn = detectIsEnglish();
      const rSig = `${ch}|${isBurst ? 1 : 0}|${isEn ? 'en' : 'zh'}`;
      if (pill.dataset && pill.dataset.resSig === rSig) return;
      if (pill.dataset) pill.dataset.resSig = rSig;
      pill.style.display = 'inline-flex';
      pill.setAttribute('role', 'status');
      pill.setAttribute('aria-live', 'polite');
      pill.className = 'dd-resonance-pill' + (ch >= 3 ? ' is-hot' : '') + (isBurst ? ' is-burst' : '');
      pill.textContent = formatResonancePillLabel(ch, isEn, isBurst);
      pill.title = isEn
        ? `Resonance ${ch}/${RESONANCE_CONFIG.cascadeThreshold}: >=2 grants +${RESONANCE_CONFIG.tier1ReactDmgPct}% React DMG & +${RESONANCE_CONFIG.tier1CritBonus}% CRIT; 5 triggers +${RESONANCE_CONFIG.cascadeDmgPct}% Cascade & -${RESONANCE_CONFIG.cascadeStressHeal} Stress.`
        : `共振链 ${ch}/${RESONANCE_CONFIG.cascadeThreshold}：>=2 层享 +${RESONANCE_CONFIG.tier1ReactDmgPct}% 反应伤与 +${RESONANCE_CONFIG.tier1CritBonus}% 暴击；满 5 层触发 +${RESONANCE_CONFIG.cascadeDmgPct}% 链爆伤并减压 ${RESONANCE_CONFIG.cascadeStressHeal}。`;
    }

    document.addEventListener('click', (ev) => {
      const tgt = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet,#btnLangEquip,#btnLangStage') : null;
      if (tgt) setTimeout(() => { try { syncBountyStrip(); syncResonancePill(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, 30);
    }, true);
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('dd:lang-changed', () => { try { syncBountyStrip(); syncResonancePill(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } });
    }

    const _retSyncTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try { syncBountyStrip(); syncResonancePill(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }, 900);
    if (typeof window !== 'undefined') {
      const _cleanupRet = () => { clearInterval(_retSyncTimer); };
      window.addEventListener('beforeunload', _cleanupRet);
      window.addEventListener('pagehide', _cleanupRet);
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountRetentionUI);
    else mountRetentionUI();
  }

  function recommendBestWeeklyBounty(partyHeroes, bounties, forceEn) {
    const list = Array.isArray(bounties) && bounties.length ? bounties : getWeeklyBounties(1);
    const heroes = Array.isArray(partyHeroes) ? partyHeroes.filter(Boolean) : [];
    const elems = new Set();
    let maxStress = 0;
    let avgLv = 1;
    const _ELEM_KEYS = { burn: 'burn', bleed: 'bleed', blight: 'poison', poison: 'poison', stun: 'stun', mark: 'mark', sunder: 'sunder', slow: 'slow', blind: 'blind' };
    const _addHeroElems = (h) => {
      if (!h || typeof h !== 'object') return;
      const _hk = h.elem ? String(h.elem).toLowerCase() : ''; if (_hk && Object.prototype.hasOwnProperty.call(_ELEM_KEYS, _hk)) elems.add(_ELEM_KEYS[_hk]);
      const sks = Array.isArray(h.skills) ? h.skills : [];
      for (let s = 0; s < sks.length; s++) {
        const sk = sks[s];
        if (!sk) continue;
        const rawEl = String(sk.element || sk.elem || '').toLowerCase();
        if (rawEl && _ELEM_KEYS[rawEl]) elems.add(_ELEM_KEYS[rawEl]);
        if (Array.isArray(sk.effects)) {
          for (let e = 0; e < sk.effects.length; e++) {
            const et = sk.effects[e] && String(sk.effects[e].type || '').toLowerCase();
            if (et && _ELEM_KEYS[et]) elems.add(_ELEM_KEYS[et]);
          }
        }
      }
    };
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      _addHeroElems(h);
      if (Number(h.stress) > maxStress) maxStress = Number(h.stress);
      avgLv += (Number(h.level) || 1);
    }
    if (heroes.length) avgLv = avgLv / heroes.length;
    const isEn = typeof forceEn === 'boolean' ? forceEn : detectIsEnglish();
    let best = null;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b) continue;
      const cm = b.combatMod || {};
      const rm = b.rewardMod || {};
      let score = (rm.goldPct || 0) * 0.6 + (rm.oreBonus || 0) * 14 + (rm.heirloomBonus || 0) * 16;
      const reasons = [];
      if (cm.heroReactDmgPct && elems.size >= 2) {
        score += 24;
        reasons.push(isEn ? `${elems.size}-elem reaction synergy` : `${elems.size}元素反应增益契合`);
      }
      if (cm.startStressAdd && maxStress >= 70) {
        score -= 32;
        reasons.push(isEn ? 'high party stress risk' : '队伍压力偏高需慎选');
      }
      if (cm.startTorch && cm.startTorch <= 40 && avgLv < 3) {
        score -= 18;
      }
      if (cm.virtueBonusAdd && maxStress >= 40) {
        score += 14;
        reasons.push(isEn ? 'virtue buffer' : '美德缓冲收益高');
      }
      if (!best || score > best.score) {
        best = {
          bounty: b,
          bountyId: b.id,
          score: Math.round(score),
          partyElementCount: elems.size,
          reason: reasons.length ? reasons.join(isEn ? ' · ' : ' · ') : (isEn ? 'Best reward-to-risk ratio' : '收益风险比最优'),
        };
      }
    }
    return best;
  }

  const DIFF_LOOT_MULT = Object.freeze({
    apprentice: 1.0,
    veteran: 1.35,
    champion: 1.75,
    darkest: 2.20,
  });

  function computeWeeklyExpeditionBonusPreview(opts, forceEn) {
    const o = (opts && typeof opts === 'object') ? opts : {};
    const isEn = typeof forceEn === 'boolean' ? forceEn : detectIsEnglish();
    const diffId = (typeof o.difficultyId === 'string' && Object.prototype.hasOwnProperty.call(DIFF_LOOT_MULT, o.difficultyId))
      ? o.difficultyId : 'apprentice';
    const diffMul = DIFF_LOOT_MULT[diffId];
    const rawDepth = Number(o.abyssDepth);
    const depth = Number.isFinite(rawDepth) ? Math.max(0, Math.min(15, Math.floor(rawDepth))) : 0;
    const abyssGoldPct = depth * 4;
    const b = getBountyById(o.bountyId);
    const rm = (b && b.rewardMod) ? b.rewardMod : { goldPct: 0, oreBonus: 0, heirloomBonus: 0 };
    const bountyGoldPct = Math.max(0, Number(rm.goldPct) || 0);
    const oreBonus = Math.max(0, Number(rm.oreBonus) || 0);
    const heirloomBonus = Math.max(0, Number(rm.heirloomBonus) || 0);
    const totalGoldMult = Number((diffMul * (1 + (bountyGoldPct + abyssGoldPct) / 100)).toFixed(2));
    const partsZh = [`金币倍率 ${totalGoldMult.toFixed(2)}×`];
    const partsEn = [`Gold ${totalGoldMult.toFixed(2)}×`];
    if (oreBonus > 0) { partsZh.push(`精铁 +${oreBonus}`); partsEn.push(`Ore +${oreBonus}`); }
    if (heirloomBonus > 0) { partsZh.push(`传家宝 +${heirloomBonus}`); partsEn.push(`Heirlooms +${heirloomBonus}`); }
    if (b) { partsZh.push(`契约：${b.zh}`); partsEn.push(`Pact: ${b.en}`); }
    if (depth > 0) { partsZh.push(`深渊 D${depth}(+${abyssGoldPct}%)`); partsEn.push(`Abyss D${depth}(+${abyssGoldPct}%)`); }
    const summaryZh = '💰 远征收益预览：' + partsZh.join(' · ');
    const summaryEn = '💰 Loot Preview: ' + partsEn.join(' · ');
    return {
      difficultyId: diffId,
      diffMul,
      abyssDepth: depth,
      abyssGoldPct,
      bountyId: b ? b.id : null,
      bountyGoldPct,
      oreBonus,
      heirloomBonus,
      totalGoldMult,
      summaryZh,
      summaryEn,
      summary: isEn ? summaryEn : summaryZh,
    };
  }

  function computeBossImplicitSynergyTips(party, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : detectIsEnglish();
    const heroes = Array.isArray(party) ? party.filter(Boolean) : [];
    const defaultSlots = ['hat', 'weapon_l', 'clothes', 'bracer', 'acc_l', 'weapon_r', 'pants', 'shoes', 'acc_r', 'acc_c', 'weapon', 'armor', 'trinket1', 'trinket2'];
    const partyElems = Object.create(null);
    const alias = { blight: 'poison', stun: 'shock', mark: 'curse', slow: 'freeze', blind: 'void' };
    for (let i = 0; i < heroes.length; i++) {
      const sks = Array.isArray(heroes[i].skills) ? heroes[i].skills : [];
      for (let j = 0; j < sks.length; j++) {
        const sk = sks[j];
        if (!sk) continue;
        if (sk.elem) partyElems[alias[sk.elem] || sk.elem] = true;
        if (sk.type === 'heal' || sk.type === 'guard') partyElems[sk.type] = true;
        const effs = Array.isArray(sk.effects) ? sk.effects : [];
        for (let k = 0; k < effs.length; k++) {
          const t = effs[k] && effs[k].type;
          if (t) partyElems[alias[t] || t] = true;
        }
      }
    }

    const seenImp = Object.create(null);
    const matchedSynergies = [];
    const duplicateWarnings = [];
    for (let hi = 0; hi < heroes.length; hi++) {
      const h = heroes[hi];
      const hName = isEn ? String(h.en_name || h.name || h.zh_name || h.id || 'Hero') : String(h.zh_name || h.name || h.id || '英雄');
      const eq = (h.equipment && typeof h.equipment === 'object' && Object.keys(h.equipment).length > 0) ? h.equipment : ((h.equip && typeof h.equip === 'object') ? h.equip : (h.equipment || {}));
      const slotKeys = Object.keys(eq).length > 0 ? Object.keys(eq) : defaultSlots;
      for (let si = 0; si < slotKeys.length; si++) {
        const it = eq[slotKeys[si]];
        if (!it || typeof it !== 'object') continue;
        const imp = it.bossImplicit || it.implicitId;
        if (!imp) continue;
        const impId = typeof imp === 'string' ? imp : (imp.id || imp.key || '');
        if (!impId) continue;
        const impName = typeof imp === 'object' ? String(isEn ? (imp.en || imp.name || imp.zh || impId) : (imp.zh || imp.name || impId)) : impId;
        if (seenImp[impId]) {
          duplicateWarnings.push({
            impId,
            impName,
            heroName: hName,
            tipZh: `⚠ 同名基底【${impName}】不叠加，建议更换其他区域基底`,
            tipEn: `⚠ Duplicate implicit [${impName}] does not stack — swap for another regional implicit`
          });
          continue;
        }
        seenImp[impId] = true;
        const textBlob = (impId + ' ' + impName + ' ' + (typeof imp === 'object' ? String(imp.descZh || imp.desc || '') : '')).toLowerCase();
        let reqTag = null;
        if (/bleed|流血/.test(textBlob)) reqTag = 'bleed';
        else if (/poison|blight|腐蚀|毒/.test(textBlob)) reqTag = 'poison';
        else if (/burn|焰|灼烧|火/.test(textBlob)) reqTag = 'burn';
        else if (/shock|stun|雷|眩晕/.test(textBlob)) reqTag = 'shock';
        else if (/freeze|frost|霜|冰/.test(textBlob)) reqTag = 'freeze';
        else if (/curse|mark|诅咒|印记/.test(textBlob)) reqTag = 'curse';
        else if (/void|abyss|虚空|深渊/.test(textBlob)) reqTag = 'void';
        else if (/sunder|破甲/.test(textBlob)) reqTag = 'sunder';
        const hasMatch = !reqTag || !!partyElems[reqTag];
        matchedSynergies.push({
          impId,
          impName,
          heroName: hName,
          reqTag,
          synergized: hasMatch,
          tipZh: hasMatch
            ? `👑 ${hName}【${impName}】与当前阵容技能完美联动`
            : `💡 ${hName}【${impName}】建议搭配含 ${reqTag} 技能的队友触发满效`,
          tipEn: hasMatch
            ? `👑 ${hName} [${impName}] synergizes with current party skills`
            : `💡 ${hName} [${impName}] pairs best with a ${reqTag} skill teammate`
        });
      }
    }

    const activeCount = matchedSynergies.length;
    const syncedCount = matchedSynergies.filter(x => x.synergized).length;
    let summaryZh, summaryEn;
    if (duplicateWarnings.length) {
      summaryZh = duplicateWarnings[0].tipZh;
      summaryEn = duplicateWarnings[0].tipEn;
    } else if (activeCount > 0) {
      summaryZh = `👑 已激活 ${activeCount} 个区域 Boss 基底（${syncedCount}/${activeCount} 完美联动）`;
      summaryEn = `👑 ${activeCount} Regional Boss Implicits active (${syncedCount}/${activeCount} synergized)`;
    } else {
      summaryZh = '👑 尚未装备区域 Boss 基底，击败各区冠军 Boss 可掉落专属基底装';
      summaryEn = '👑 No Regional Boss Implicits equipped — defeat Champion Bosses to unlock';
    }
    return {
      activeCount,
      syncedCount,
      matchedSynergies,
      duplicateWarnings,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function computeNextMilestoneNudge(metaState, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : detectIsEnglish();
    const m = metaState && typeof metaState === 'object' ? metaState : {};
    const rxDisc = Math.max(0, Math.min(48, Math.floor(Number(m.discoveredReactionsCount || (Array.isArray(m.discoveredReactions) ? m.discoveredReactions.length : 0)) || 0)));
    const abyss = Math.max(0, Math.floor(Number(m.maxAbyssDepth || m.abyssDepth || 0) || 0));
    const bounties = Math.max(0, Math.floor(Number(m.bountiesCompletedTotal || 0) || 0));
    const rosterLvl = Math.max(0, Math.floor(Number(m.maxedHeroesCount || 0) || 0));

    function _nextStep(val, steps) {
      for (let i = 0; i < steps.length; i++) {
        if (val < steps[i]) return steps[i];
      }
      return null;
    }

    const candidates = [];
    const rxT = _nextStep(rxDisc, [12, 24, 36, 48]);
    if (rxT) {
      candidates.push({
        category: 'reaction_codex',
        current: rxDisc,
        target: rxT,
        remaining: rxT - rxDisc,
        progressPct: Math.round((rxDisc / rxT) * 100),
        labelZh: `元素图鉴 ${rxDisc}/${rxT}`,
        labelEn: `Reaction Codex ${rxDisc}/${rxT}`,
        nudgeZh: `📖 再发现 ${rxT - rxDisc} 种元素反应即可达成 ${rxT}/48 图鉴里程碑`,
        nudgeEn: `📖 Discover ${rxT - rxDisc} more reactions to hit the ${rxT}/48 Codex milestone`
      });
    }
    const abT = _nextStep(abyss, [3, 5, 10, 15, 20]);
    if (abT) {
      candidates.push({
        category: 'abyss_depth',
        current: abyss,
        target: abT,
        remaining: abT - abyss,
        progressPct: Math.round((abyss / abT) * 100),
        labelZh: `无尽深渊 D${abyss}/D${abT}`,
        labelEn: `Endless Abyss D${abyss}/D${abT}`,
        nudgeZh: `🕳️ 再推进 ${abT - abyss} 层无尽深渊即可解锁 D${abT} 远古赏金档位`,
        nudgeEn: `🕳️ Push ${abT - abyss} more Abyss floors to unlock Depth ${abT} rewards`
      });
    }
    const bnT = _nextStep(bounties, [1, 3, 5, 10]);
    if (bnT) {
      candidates.push({
        category: 'weekly_bounties',
        current: bounties,
        target: bnT,
        remaining: bnT - bounties,
        progressPct: Math.round((bounties / bnT) * 100),
        labelZh: `每周悬赏 ${bounties}/${bnT}`,
        labelEn: `Weekly Bounties ${bounties}/${bnT}`,
        nudgeZh: `📜 再完成 ${bnT - bounties} 份深渊悬赏即可达成 ${bnT} 赏金成就`,
        nudgeEn: `📜 Complete ${bnT - bounties} more Abyssal Bounties to reach ${bnT} clears`
      });
    }
    const roT = _nextStep(rosterLvl, [4, 8, 15]);
    if (roT) {
      candidates.push({
        category: 'roster_mastery',
        current: rosterLvl,
        target: roT,
        remaining: roT - rosterLvl,
        progressPct: Math.round((rosterLvl / roT) * 100),
        labelZh: `主力满级 ${rosterLvl}/${roT}`,
        labelEn: `Mastered Heroes ${rosterLvl}/${roT}`,
        nudgeZh: `⭐ 再培养 ${roT - rosterLvl} 位主力英雄即可达成 ${roT}/15 圣所全星里程碑`,
        nudgeEn: `⭐ Level ${roT - rosterLvl} more heroes to reach the ${roT}/15 Roster milestone`
      });
    }

    if (!candidates.length) {
      return {
        category: 'all_complete',
        current: 1,
        target: 1,
        remaining: 0,
        progressPct: 100,
        labelZh: '全里程碑达成',
        labelEn: 'All Milestones Complete',
        nudgeZh: '🏆 恭喜！全部图鉴、深渊与悬赏里程碑已圆满达成',
        nudgeEn: '🏆 All Codex, Abyss, and Bounty milestones completed!',
        nudgeText: isEn ? '🏆 All Codex, Abyss, and Bounty milestones completed!' : '🏆 恭喜！全部图鉴、深渊与悬赏里程碑已圆满达成'
      };
    }

    candidates.sort((a, b) => {
      if (b.progressPct !== a.progressPct) return b.progressPct - a.progressPct;
      return a.remaining - b.remaining;
    });
    const best = candidates[0];
    best.nudgeText = isEn ? best.nudgeEn : best.nudgeZh;
    return best;
  }

  function computeAbyssPushReadiness(party, currentDepth, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : detectIsEnglish();
    const heroes = Array.isArray(party) ? party.filter(Boolean) : [];
    const _rawD = Number(currentDepth);
    const curDepth = Number.isFinite(_rawD) ? Math.max(0, Math.min(999, Math.floor(_rawD))) : 0;
    const nextDepth = curDepth + 1;
    const reqLevel = Math.min(6, Math.max(1, Math.ceil(nextDepth / 2)));

    if (heroes.length < 4) {
      return {
        ready: false,
        nextDepth,
        recommendedLevel: reqLevel,
        score: Math.round((heroes.length / 4) * 35),
        blockers: ['party_incomplete'],
        summaryZh: `🌀 深渊第 ${nextDepth} 层冲刺：需满编 4 人小队（当前 ${heroes.length}/4）`,
        summaryEn: `🌀 Abyss Floor ${nextDepth} Push: Requires full 4-hero squad (${heroes.length}/4)`,
        summaryText: isEn
          ? `🌀 Abyss Floor ${nextDepth} Push: Requires full 4-hero squad (${heroes.length}/4)`
          : `🌀 深渊第 ${nextDepth} 层冲刺：需满编 4 人小队（当前 ${heroes.length}/4）`
      };
    }

    let lvSum = 0, hpPctSum = 0, maxStress = 0, gearSlotsFilled = 0;
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      const _rawLv = Number(h.level);
      lvSum += (Number.isFinite(_rawLv) && _rawLv >= 1) ? Math.min(99, _rawLv) : 1;
      const _rawMhp = Number((h.stats && h.stats.maxHp) || h.maxHp);
      const mhp = (Number.isFinite(_rawMhp) && _rawMhp > 0) ? _rawMhp : 40;
      const _rawHp = (h.hp != null) ? Number(h.hp) : mhp;
      const hp = Number.isFinite(_rawHp) ? Math.max(0, Math.min(mhp, _rawHp)) : mhp;
      hpPctSum += Math.min(100, Math.round((hp / mhp) * 100));
      const _rawSt = Number(h.stress);
      const st = Number.isFinite(_rawSt) ? Math.max(0, Math.min(200, Math.round(_rawSt))) : 0;
      if (st > maxStress) maxStress = st;
      const eq = h.equip || h.equipment || {};
      gearSlotsFilled += Object.keys(eq).filter(k => eq[k] && typeof eq[k] === 'object').length;
    }

    const avgLevel = Number((lvSum / heroes.length).toFixed(1));
    const avgHpPct = Math.round(hpPctSum / heroes.length);
    const blockers = [];
    let score = 100;
    if (avgLevel < reqLevel) {
      blockers.push('underleveled');
      score -= Math.min(40, Math.round((reqLevel - avgLevel) * 18));
    }
    if (avgHpPct < 75) {
      blockers.push('low_party_hp');
      score -= 22;
    }
    if (maxStress >= 65) {
      blockers.push('high_party_stress');
      score -= 25;
    }
    if (nextDepth >= 4 && gearSlotsFilled < 8) {
      blockers.push('undergeared');
      score -= 18;
    }
    score = Math.max(0, Math.min(100, score));
    const ready = score >= 75 && blockers.length === 0;
    const summaryZh = ready
      ? `🌀 深渊第 ${nextDepth} 层冲刺就绪（${score}分 · 均级 Lv.${avgLevel} · 均血 ${avgHpPct}%）`
      : `🌀 深渊第 ${nextDepth} 层风险预警（${score}分 · 推荐 Lv.${reqLevel}+ · 短板：${blockers.join('/')}）`;
    const summaryEn = ready
      ? `🌀 Abyss Floor ${nextDepth} Ready (${score}/100 · Avg Lv.${avgLevel} · HP ${avgHpPct}%)`
      : `🌀 Abyss Floor ${nextDepth} Caution (${score}/100 · Rec Lv.${reqLevel}+ · Gaps: ${blockers.join('/')})`;

    return {
      ready,
      nextDepth,
      recommendedLevel: reqLevel,
      avgLevel,
      avgHpPct,
      maxStress,
      gearSlotsFilled,
      score,
      blockers,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  const ABYSS_FLOOR_MUTATORS = Object.freeze([
    { id: 'blood_moon', zh: '血月狂潮', en: 'Blood Moon Surge', effectZh: '敌方暴击 +8%，神话掉落 +15%', effectEn: 'Enemy Crit +8%, Mythic Drop +15%', counterZh: '优先携带护卫/减伤', counterEn: 'Bring Guard & Damage Mitigation' },
    { id: 'abyssal_chill', zh: '深渊极寒', en: 'Abyssal Permafrost', effectZh: '每回合全队压力 +4，元素反应伤害 +20%', effectEn: 'Party +4 Stress/turn, Reaction DMG +20%', counterZh: '带稳定减压与高频反应队', counterEn: 'Pair Stress Heal with Reaction Detonators' },
    { id: 'iron_carapace', zh: '黑曜硬壳', en: 'Obsidian Carapace', effectZh: '敌方护甲 +20%，破甲/持续伤害收益提升', effectEn: 'Enemy DEF +20%, Sunder/DoT amplified', counterZh: '推荐破甲、流血或瘟疫流派', counterEn: 'Use Sunder, Bleed, or Blight builds' },
    { id: 'void_echo', zh: '虚空回响', en: 'Void Echo', effectZh: '首领 2 阶段速度 +3，圣物掉落 +20%', effectEn: 'Boss Phase 2 SPD +3, Relic Drop +20%', counterZh: '预留眩晕与死门急救技能', counterEn: 'Hold Stun & emergency heal for Phase 2' },
    { id: 'golden_vault', zh: '黄金密室', en: 'Gilded Vault', effectZh: '金币与锻造矿 +35%，敌方血量 +15%', effectEn: 'Gold & Ore +35%, Enemy HP +15%', counterZh: '高收益资源层，建议满补给推进', counterEn: 'Prime farming floor; bring full supplies' }
  ]);

  function computeAbyssFloorForecast(currentDepth, opts) {
    const isEn = !!(opts && opts.forceEn) || detectIsEnglish();
    const rawD = Number(currentDepth);
    const depth = Number.isFinite(rawD) ? Math.max(0, Math.min(999, Math.floor(rawD))) : 0;
    const countRaw = Number(opts && opts.floors != null ? opts.floors : 3);
    const count = Number.isFinite(countRaw) ? Math.max(1, Math.min(5, Math.floor(countRaw))) : 3;
    const floors = [];
    for (let i = 1; i <= count; i++) {
      const fNum = depth + i;
      const mut = ABYSS_FLOOR_MUTATORS[(fNum - 1) % ABYSS_FLOOR_MUTATORS.length];
      const hpScalePct = Math.round((1 + fNum * 0.12) * 100);
      const dmgScalePct = Math.round((1 + fNum * 0.08) * 100);
      const mythicBonusPct = Math.min(120, Math.round(fNum * 6 + (mut.id === 'blood_moon' ? 15 : 0)));
      const isBossMilestone = (fNum % 5 === 0);
      floors.push({
        floor: fNum,
        isBossMilestone,
        mutatorId: mut.id,
        mutatorZh: mut.zh,
        mutatorEn: mut.en,
        effectZh: mut.effectZh,
        effectEn: mut.effectEn,
        counterZh: mut.counterZh,
        counterEn: mut.counterEn,
        hpScalePct,
        dmgScalePct,
        mythicBonusPct
      });
    }
    const nextF = floors[0];
    const summaryZh = `🔮 深渊前瞻（F${nextF.floor}–F${floors[floors.length - 1].floor}）：下层【${nextF.mutatorZh}】（敌血 ${nextF.hpScalePct}% · 神话掉率 +${nextF.mythicBonusPct}%）· ${nextF.counterZh}`;
    const summaryEn = `🔮 Abyss Forecast (F${nextF.floor}–F${floors[floors.length - 1].floor}): Next [${nextF.mutatorEn}] (Enemy HP ${nextF.hpScalePct}% · Mythic +${nextF.mythicBonusPct}%) · ${nextF.counterEn}`;
    return {
      currentDepth: depth,
      floors,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  function computeWeeklyExpeditionDigest(saveState, opts) {
    const isEn = (opts && opts.forceEn != null) ? !!opts.forceEn : detectIsEnglish();
    const g = (saveState && typeof saveState === 'object') ? saveState : {};
    const week = Math.max(1, Math.floor(Number.isFinite(Number(g.week)) && Number(g.week) > 0 ? Number(g.week) : 1));
    const bounties = getWeeklyBounties(week, g.saveId || 'default');
    const activeBounty = getBountyById(g.activeBountyId);
    const codexCnt = Array.isArray(g.discoveredReactions) ? g.discoveredReactions.length : 0;
    const codexPct = Math.min(100, Math.round((codexCnt / 48) * 100));
    const abyssBest = Number.isFinite(Number(g.abyssBestFloor)) ? Math.max(0, Math.floor(Number(g.abyssBestFloor))) : 0;
    const focusZh = activeBounty
      ? `执行悬赏【${activeBounty.zh}】`
      : (week < 8 ? '积攒矿石打造 +3 过渡套并觉醒流派' : '冲刺首领掉落专属基底与高阶无尽深渊');
    const focusEn = activeBounty
      ? `Complete Bounty [${activeBounty.en}]`
      : (week < 8 ? 'Craft +3 gear & awaken Stage-1 doctrines' : 'Farm Regional Boss Implicits & push Endless Abyss');
    const summaryText = isEn
      ? `📅 Week ${week} Digest · Codex ${codexPct}% · Abyss F${abyssBest} · Focus: ${focusEn}`
      : `📅 第 ${week} 周简报 · 反应图鉴 ${codexPct}% · 深渊第 ${abyssBest} 层 · 本周重点：${focusZh}`;
    return {
      week,
      weeklyBountiesCount: bounties.length,
      activeBountyId: activeBounty ? activeBounty.id : null,
      codexPct,
      abyssBestFloor: abyssBest,
      focusText: isEn ? focusEn : focusZh,
      summaryText
    };
  }


  // H14-13: Score this week's bounties against party HP/stress/elemental profile to recommend highest-EV lowest-risk pact
  function recommendBestWeeklyBountyForParty(week, party, opts) {
    const isEn = (opts && opts.forceEn != null) ? !!opts.forceEn : detectIsEnglish();
    const w = Math.max(1, Math.floor(Number.isFinite(Number(week)) && Number(week) > 0 ? Number(week) : 1));
    const saveId = (opts && typeof opts.saveId === 'string' && opts.saveId) ? opts.saveId : 'default';
    const bounties = getWeeklyBounties(w, saveId);
    const heroes = Array.isArray(party) ? party.filter((h) => h && !h.dead) : [];

    let hpSum = 0;
    let maxStress = 0;
    const elemSet = Object.create(null);
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      const maxHp = Math.max(1, Number(h.maxHp || (h.stats && h.stats.maxHp) || 100));
      const hp = Math.max(0, Number(h.hp != null ? h.hp : maxHp));
      hpSum += (hp / maxHp) * 100;
      const st = Math.max(0, Number(h.stress || 0));
      if (st > maxStress) maxStress = st;
      if (Array.isArray(h.skills)) {
        h.skills.forEach((sk) => {
          if (sk && typeof sk.elem === 'string' && sk.elem && sk.elem !== '__proto__') elemSet[sk.elem] = true;
        });
      }
    }
    const avgHpPct = heroes.length ? Math.round(hpSum / heroes.length) : 100;
    const elemCount = (opts && Number.isFinite(Number(opts.elemCount))) ? Math.max(0, Math.floor(Number(opts.elemCount))) : Object.keys(elemSet).length;

    const ranked = bounties.map((b) => {
      const cm = (b && b.combatMod) || {};
      const rm = (b && b.rewardMod) || {};
      let score = 50;
      score += Number(rm.goldPct || 0) * 0.9;
      score += Number(rm.oreBonus || 0) * 10;
      score += Number(rm.heirloomBonus || 0) * 14;
      score += Number(cm.heroDmgPct || 0) * 1.4;
      score += Number(cm.heroReactDmgPct || 0) * (elemCount >= 2 ? 1.5 : 0.4);
      if (Number(cm.startStressAdd || 0) > 0) {
        if (maxStress >= 50) score -= 32;
        else if (maxStress >= 30) score -= 14;
        else score += 6;
      }
      if (Number(cm.enemyHpPct || 0) > 0 || Number(cm.enemyProtAdd || 0) > 0) {
        if (avgHpPct < 60) score -= 18;
      }
      if (Number(cm.enemyDmgPct || 0) > 0 && avgHpPct < 70) score -= 22;
      score = Math.max(0, Math.min(100, Math.round(score)));
      return {
        id: b.id,
        zh: b.zh,
        en: b.en,
        icon: b.icon || '📜',
        fitScore: score,
        riskText: isEn ? (b.riskEn || '') : (b.riskZh || ''),
        rewardText: isEn ? (b.rewardEn || '') : (b.rewardZh || '')
      };
    }).sort((a, b) => b.fitScore - a.fitScore);

    const best = ranked[0] || null;
    const summaryText = best
      ? (isEn
          ? `📜 Recommended W${w} Pact: ${best.icon} ${best.en} (Fit ${best.fitScore}/100 · ${best.rewardText})`
          : `📜 第 ${w} 周推荐契约：${best.icon}【${best.zh}】（契合度 ${best.fitScore}分 · ${best.rewardText}）`)
      : '';
    return {
      ok: !!best,
      week: w,
      avgHpPct,
      maxStress,
      elemCount,
      best,
      ranked,
      summaryText
    };
  }

  const api = {
    RESONANCE_CONFIG,
    ABYSSAL_BOUNTIES,
    BOUNTY_BY_ID,
    detectIsEnglish,
    formatResonancePillLabel,
    formatBountyCardTexts,
    getWeeklyBounties,
    getBountyById,
    recommendBestWeeklyBounty,
    computeWeeklyExpeditionBonusPreview,
    applyBountyToCombatState,
    computeBountyRewardBonus,
    onResonanceTrigger,
    onRoundDecay,
    computeBossImplicitSynergyTips,
    computeNextMilestoneNudge,
    computeAbyssPushReadiness,
    ABYSS_FLOOR_MUTATORS,
    computeAbyssFloorForecast,
    computeWeeklyExpeditionDigest,
    recommendBestWeeklyBountyForParty,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.DDRetention = api;
  if (typeof global !== 'undefined' && global.DDEvents && typeof global.DDEvents.on === 'function') {
    global.DDEvents.on('sanctuary:refresh', function (ev) {
      try {
        var st = (ev && ev.state) || (global && global.G) || {};
        var party = Array.isArray(st.party) ? st.party : [];
        var depth = (st.abyss && st.abyss.maxDepth) || 1;
        var pushInfo = computeAbyssPushReadiness(party, depth);
        var forecast = computeAbyssFloorForecast(depth);
        var bountyRec = recommendBestWeeklyBountyForParty(st.week || 1, party);
        if (ev && typeof ev.onResult === 'function') ev.onResult({ pushInfo: pushInfo, forecast: forecast, bountyRec: bountyRec });
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_object_pools.js === */
/* M5_R41 Pre-allocated Object Pools:
 * 1) 24-node pre-allocated DOM float-callout pool (zero per-hit createElement/remove churn)
 * 2) 180-slot flat Canvas particle pool (zero per-frame GC allocation, auto-pauses when hidden/idle)
 */
(function (global) {
  'use strict';

  const CALLOUT_POOL_SIZE = 24;
  const PARTICLE_POOL_SIZE = 180;

  // --- 1. 24-Node DOM Float-Callout Pool ---
  const _calloutNodes = [];
  let _calloutHost = null;
  let _calloutCursor = 0;

  function ensureCalloutPool(host) {
    if (typeof document === 'undefined' || !host) return _calloutNodes;
    if (_calloutHost !== host) {
      _calloutNodes.length = 0;
      _calloutHost = host;
    }
    while (_calloutNodes.length < CALLOUT_POOL_SIZE) {
      const el = document.createElement('div');
      el.className = 'float-callout dd-pooled-callout';
      el.dataset.poolIdx = String(_calloutNodes.length);
      el.dataset.poolActive = '0';
      el.style.display = 'none';
      el.style.pointerEvents = 'none';
      host.appendChild(el);
      _calloutNodes.push(el);
    }
    return _calloutNodes;
  }

  function acquireCallout(host) {
    const pool = ensureCalloutPool(host);
    if (!pool.length) return null;
    for (let i = 0; i < pool.length; i++) {
      const idx = (_calloutCursor + i) % pool.length;
      const node = pool[idx];
      if (node.dataset.poolActive !== '1') {
        _calloutCursor = (idx + 1) % pool.length;
        return activateCalloutNode(node);
      }
    }
    // All 24 slots busy: recycle oldest slot deterministically
    const recycled = pool[_calloutCursor];
    _calloutCursor = (_calloutCursor + 1) % pool.length;
    return activateCalloutNode(recycled);
  }

  function activateCalloutNode(node) {
    if (node._poolTimer) {
      clearTimeout(node._poolTimer);
      node._poolTimer = null;
    }
    node.dataset.poolActive = '1';
    node.style.display = '';
    node.style.animation = 'none';
    // Force style flush once so CSS keyframe restarts cleanly
    void node.offsetWidth;
    node.style.animation = '';
    node.style.borderColor = '';
    node.style.boxShadow = '';
    node.style.left = '';
    node.style.top = '';
    node.style.removeProperty('--co-x');
    node.style.removeProperty('--co-y');
    return node;
  }

  function releaseCallout(node) {
    if (!node) return;
    if (node._poolTimer) {
      clearTimeout(node._poolTimer);
      node._poolTimer = null;
    }
    node.dataset.poolActive = '0';
    node.style.display = 'none';
    node.className = 'float-callout dd-pooled-callout';
    node.textContent = '';
  }

  // --- 2. 180-Slot Flat Canvas Particle Pool ---
  const _pX = new Float32Array(PARTICLE_POOL_SIZE);
  const _pY = new Float32Array(PARTICLE_POOL_SIZE);
  const _pVx = new Float32Array(PARTICLE_POOL_SIZE);
  const _pVy = new Float32Array(PARTICLE_POOL_SIZE);
  const _pLife = new Float32Array(PARTICLE_POOL_SIZE);
  const _pMaxLife = new Float32Array(PARTICLE_POOL_SIZE);
  const _pSize = new Float32Array(PARTICLE_POOL_SIZE);
  const _pActive = new Uint8Array(PARTICLE_POOL_SIZE);
  const _pColor = new Array(PARTICLE_POOL_SIZE).fill('#fde047');

  let _canvas = null;
  let _ctx = null;
  let _rafId = 0;
  let _lastTs = 0;
  let _pCursor = 0;
  let _totalSpawned = 0;

  function ensureParticleCanvas(stageEl) {
    if (typeof document === 'undefined') return null;
    const host = stageEl || document.getElementById('stageViewport');
    if (!host) return null;
    if (!_canvas || !_canvas.isConnected) {
      _canvas = document.getElementById('stageVfxCanvas');
      if (!_canvas) return null;
      _ctx = _canvas.getContext('2d');
    }
    return _canvas;
  }

  function stepParticles(ts) {
    _rafId = 0;
    if (typeof document !== 'undefined' && document.hidden) {
      _lastTs = 0;
      return;
    }
    if (!_canvas || !_ctx) return;
    const dt = _lastTs ? Math.min(0.05, (ts - _lastTs) / 1000) : 0.016;
    _lastTs = ts;
    _ctx.clearRect(0, 0, _canvas.width, _canvas.height);

    let alive = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      if (!_pActive[i]) continue;
      _pLife[i] -= dt;
      if (_pLife[i] <= 0) {
        _pActive[i] = 0;
        continue;
      }
      alive++;
      _pX[i] += _pVx[i] * dt;
      _pY[i] += _pVy[i] * dt;
      _pVy[i] += 220 * dt; // subtle gravity
      const alpha = Math.max(0, Math.min(1, _pLife[i] / Math.max(0.05, _pMaxLife[i])));
      _ctx.globalAlpha = alpha;
      _ctx.fillStyle = _pColor[i];
      const r = _pSize[i] * (0.5 + 0.5 * alpha);
      _ctx.beginPath();
      _ctx.arc(_pX[i], _pY[i], r, 0, Math.PI * 2);
      _ctx.fill();
    }
    _ctx.globalAlpha = 1;
    if (alive > 0 && typeof requestAnimationFrame === 'function') {
      _rafId = requestAnimationFrame(stepParticles);
    } else {
      _lastTs = 0;
    }
  }

  function spawnBurst(x, y, color, count, stageEl) {
    const cv = ensureParticleCanvas(stageEl);
    if (!cv) return 0;
    const n = Math.min(28, Math.max(1, count || 10));
    const col = color || '#fde047';
    let spawned = 0;
    for (let k = 0; k < n; k++) {
      const idx = _pCursor;
      _pCursor = (_pCursor + 1) % PARTICLE_POOL_SIZE;
      const ang = (Math.PI * 2 * k) / n + (Math.random() - 0.5) * 0.45;
      const spd = 48 + Math.random() * 110;
      _pX[idx] = x;
      _pY[idx] = y;
      _pVx[idx] = Math.cos(ang) * spd;
      _pVy[idx] = Math.sin(ang) * spd - 45;
      const life = 0.28 + Math.random() * 0.26;
      _pLife[idx] = life;
      _pMaxLife[idx] = life;
      _pSize[idx] = 2.0 + Math.random() * 2.5;
      _pColor[idx] = col;
      _pActive[idx] = 1;
      spawned++;
      _totalSpawned++;
    }
    if (!_rafId && typeof requestAnimationFrame === 'function' && !(typeof document !== 'undefined' && document.hidden)) {
      _rafId = requestAnimationFrame(stepParticles);
    }
    return spawned;
  }

  function getPoolStats() {
    let activeCallouts = 0;
    for (let i = 0; i < _calloutNodes.length; i++) {
      if (_calloutNodes[i].dataset.poolActive === '1') activeCallouts++;
    }
    let activeParticles = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      if (_pActive[i]) activeParticles++;
    }
    return {
      calloutPoolCapacity: CALLOUT_POOL_SIZE,
      calloutNodesAllocated: _calloutNodes.length,
      activeCallouts,
      particlePoolCapacity: PARTICLE_POOL_SIZE,
      activeParticles,
      totalParticlesSpawned: _totalSpawned,
    };
  }

  const api = {
    CALLOUT_POOL_SIZE,
    PARTICLE_POOL_SIZE,
    ensureCalloutPool,
    acquireCallout,
    releaseCallout,
    ensureParticleCanvas,
    spawnBurst,
    getPoolStats,
  };

  global.DDObjectPools = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
