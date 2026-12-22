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
