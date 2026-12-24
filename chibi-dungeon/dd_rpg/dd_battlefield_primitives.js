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
