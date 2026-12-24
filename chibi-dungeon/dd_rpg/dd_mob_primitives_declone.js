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
