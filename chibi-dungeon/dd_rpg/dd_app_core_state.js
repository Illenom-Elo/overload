/* M5_R41 Module 1/3: Core State, Hamlet UI, Blacksmith & Expedition Setup */
(function () {
  const SAVE_KEY = 'overload_dd_rpg_save_v1';

  // ===== BILINGUAL DICTIONARY (ZH / EN) =====
  const I18N = {
    zh: {
      appTitle: '无限超载 · Q版暗黑地牢',
      backOverload: '↩ 原版割草',
      tabStagecoach: '🐴 驿站马车',
      tabBlacksmith: '⚒️ 铁匠铺·10格打造',
      tabExpedition: '🗺️ 7大远征',
      tabResume: '返回地牢',
      glossaryBtn: '术语',
      langToggle: 'EN',
      coachHeader: w => `驿站马车 · 第 ${w} 周来客`,
      coachSub: '每周随机抵达 5 位冒险者，可自由招募入营或刷新下一周马车',
      refreshCoach: '刷新马车',
      resetSave: '🔄 重置',
      rosterHeader: n => `营地花名册（已招募 ${n} 人）`,
      hireBtn: '招募入营',
      coachEmpty: '本周马车来客已全部招募完毕，点击上方「刷新马车」迎接下一周冒险者。',
      inParty: '出战中',
      joinParty: '编入小队',
      goGear: '配装',
      dismiss: '解雇',
      unparty: '下阵',
      emptySlot: r => `第${r}位(空)`,
      quickLaunch: '选择区域出征',
      selectHero: '选择英雄：',
      autoEquip: '一键穿戴10格',
      allRegions: '全部 7 大区域',
      allSlots: '全部 10 部位',
      allSources: '全部出处',
      srcBoss: 'Boss 专属（每区20件）',
      srcElite: '精英掉落（每区15件）',
      srcNormal: '小怪掉落（每区15件）',
      activeSetsPrefix: '已激活套装：',
      noActiveSets: '尚未激活套装（同套装穿戴 2 / 4 / 6 件触发元素反应与属性加成）',
      unequip: '卸下',
      equipTo: nm => `装备给 ${nm}`,
      noVaultItems: '仓库暂无符合筛选的装备，可前往远征掉落或在铁匠铺锻造获取。',
      expTitle: '选择远征区域（走格子探索 + 4v4 画面对战）',
      expSub: '行前使用金币按需采购火把、食物、铁铲等补给（出发前减配原价退回），金币不足亦可零补给轻装出征',
      launchRegion: '率队进入地牢',
      diffs: { apprentice: '见习 (Apprentice)', veteran: '老兵 (Veteran)', champion: '冠军 (Champion)', darkest: '极暗 (Darkest)' },
      autoOff: '托管',
      autoOn: '托管中',
      mSkills: '技能',
      mMap: '走格子地图',
      mBag: '补给/战报',
      cSupplies: '补给',
      cLoot: '战利品',
      cLog: '战报',
      walkBack: '⬅ 后退',
      walkFwd: '前进走格',
      interact: '互动',
      actingNow: '当前行动',
      moveFwd: '前进',
      moveBack: '后退',
      tapTargetHint: '👆 请先选目标（点击上方高亮目标释放）',
      turnPrompt: nm => `轮到 ${nm}！点选技能再点上方高亮目标`,
      waitEnemy: '敌方行动结算中…',
      explorePrompt: nm => `查看：${nm}（可点补给疗伤，或切至地图走格子）`,
      roomNames: { start: '入口营地', normal: '前厅战室', treasure: '秘宝侧室', curio: '古代祭坛', peddler: '地牢游商', elite: '精英伏击', camp: '篝火密室', stairs: '深层阶梯', boss: '首领圣殿' },
      glossaryTitle: '📖 地牢与战斗术语说明',
      terms: [
        ['站位点（Rank 1–4 & 技能圆点）', '英雄从右到左为前排 1 号位至后排 4 号位；敌人从左到右为 1–4 号位。技能图标下方「金色圆点 → 红色/绿色圆点」分别代表该技能可释放站位与可命中的目标站位。'],
        ['火把光照（Torchlight 0–100）', '每走一格走廊基础消耗约 4 点光照（随区域与迷雾浮动，进入新房间消耗 4 点）。光照高时我方更安全、侦查率高；光照低（昏暗/幽影/永夜）时敌方更凶猛，但掉落与暴击更高（GLM 狐狸享有低亮额外加成）。点击顶部火把或按 T 可 +25 光照。'],
        ['压力 / 决心 / 死门（Stress & Death\'s Door）', '英雄压力满 100 时触发决心检定（美德增益或折磨减益），达 200 触发心脏病。生命归 0 时不会立刻阵亡，而是进入「死门」状态，再次受击才会进行致死检定。'],
        ['48 种元素反应（Elemental Reactions）', '完整继承《无限超载》8 元素体系（灼烧/冻结/感电/剧毒/流血/破甲/衰变/虚空）。敌方同时附着 2 种或 3 种元素时立即引爆双元素/三元素共鸣反应，触发元素伤害与控制效果。'],
        ['10 格装备、2/4/6 区域套装与职业圣物', '每位英雄可佩戴主副手/防具/饰品共 10 格装备（帽子与武器专注命中/伤害，不提供暴击率；暴击由护腕、饰品、套装与职业圣物提供）。怪物掉落装备作为淬炼强化素材；城镇铁匠铺可定向锻造区域 2/4/6 套装与职业先祖圣物，并支持锁词条洗练。'],
        ['走廊走格子（奇物 / 陷阱 / 瓦砾 / 扎营）', '通过键盘 A/D、底部步进条或地牢地图在房间与动态长度走廊（2–6 格）间移动。遇到奇物可用圣水/药草安全净化，遇到瓦砾可用铁铲无伤清除，篝火房间可扎营回血并减压。'],
        ['驿站马车（Stagecoach）', '参考暗黑地牢每周机制：马车每周随机带来 5 位冒险者，招募后编入 4 人小队即可出征；通关或点击「刷新马车」将推进一周并迎来新一批来客。'],
      ],
    },
    en: {
      appTitle: 'Overload · Chibi Dark Dungeon',
      backOverload: '↩ Main Mode',
      tabStagecoach: '🐴 Stagecoach',
      tabBlacksmith: '⚒️ Blacksmith · 10-Slot Forge',
      tabExpedition: '🗺️ 7 Regions',
      tabResume: 'Dungeon',
      glossaryBtn: 'Glossary',
      langToggle: '中文',
      coachHeader: w => `Stagecoach · Week ${w} Arrivals`,
      coachSub: '5 random recruits arrive each week. Hire them to your roster or advance to next week.',
      refreshCoach: 'Next Week',
      resetSave: '🔄 Reset',
      rosterHeader: n => `Estate Roster (${n} Heroes)`,
      hireBtn: 'Recruit',
      coachEmpty: 'All recruits hired this week. Tap "Next Week" to bring a fresh Stagecoach.',
      inParty: 'Active',
      joinParty: 'Add Party',
      goGear: 'Gear',
      dismiss: 'Dismiss',
      unparty: 'Remove',
      emptySlot: r => `Rank ${r} (Empty)`,
      quickLaunch: 'Embark Expedition',
      selectHero: 'Hero:',
      autoEquip: 'Auto-Equip 10',
      allRegions: 'All 7 Regions',
      allSlots: 'All 10 Slots',
      allSources: 'All Drop Sources',
      srcBoss: 'Boss Exclusive (20/Region)',
      srcElite: 'Elite Drops (15/Region)',
      srcNormal: 'Normal Drops (15/Region)',
      activeSetsPrefix: 'Active Sets: ',
      noActiveSets: 'No set bonus yet (equip 2 / 4 / 6 pieces from the same set for big bonuses).',
      unequip: 'Unequip',
      equipTo: nm => `Equip on ${nm}`,
      noVaultItems: 'No matching gear in vault. Explore dungeons or craft at the Forge.',
      expTitle: 'Choose Expedition Region (Grid Crawl + 4v4 Battle)',
      expSub: 'Purchase Torches, Food, Shovels & provisions with Gold before embarking (100% refund before departure; 0-supply barebones runs allowed).',
      launchRegion: 'Embark Dungeon',
      diffs: { apprentice: 'Apprentice', veteran: 'Veteran', champion: 'Champion', darkest: 'Darkest' },
      autoOff: 'Auto',
      autoOn: 'Auto ON',
      mSkills: 'Skills',
      mMap: 'Grid Map',
      mBag: 'Bag / Log',
      cSupplies: 'Bag',
      cLoot: 'Loot',
      cLog: 'Log',
      walkBack: '⬅ Back',
      walkFwd: 'Step Fwd ➡',
      interact: 'Interact',
      actingNow: 'Active Turn',
      moveFwd: 'Fwd',
      moveBack: 'Back',
      tapTargetHint: '👆 Select a highlighted target first',
      turnPrompt: nm => `${nm}'s turn! Pick a skill, then tap a glowing target.`,
      waitEnemy: 'Resolving enemy turn…',
      explorePrompt: nm => `Inspecting ${nm}. Use supplies or switch to Map to walk tiles.`,
      roomNames: { start: 'Entrance', normal: 'Hall Battle', treasure: 'Secret Vault', curio: 'Ancient Shrine', peddler: 'Dungeon Peddler', elite: 'Elite Ambush', camp: 'Campfire Room', stairs: 'Next Floor Stairs', boss: 'Boss Sanctum' },
      glossaryTitle: '📖 Dungeon & Combat Glossary',
      terms: [
        ['Rank Pips (Positions 1–4)', 'Heroes stand Rank 4 (back) to Rank 1 (front); enemies stand Rank 1 to 4. Under each skill, Gold dots show valid launch ranks and Red/Green dots show valid enemy/ally target ranks.'],
        ['Torchlight (0–100)', 'Walking each corridor tile drains ~4 Torch (varies by region/fog; entering a room drains 4). High light keeps combat safer; low light boosts enemy danger but increases loot & crits (GLM Fox gains low-light bonus). Tap Torch or press T for +25 light.'],
        ['Stress, Resolve & Death\'s Door', 'At 100 Stress a hero triggers a Resolve Test (Virtue or Affliction); 200 Stress causes a Heart Attack. Reaching 0 HP enters Death\'s Door instead of instant death until a Deathblow check fails.'],
        ['48 Elemental Reactions', 'Preserves all 48 Overload reactions across 8 elements (Burn, Freeze, Shock, Poison, Bleed, Sunder, Curse, Void). Combining 2 or 3 elements on a target triggers explosive Dual/Triple Resonances.'],
        ['10-Slot Gear, Crafted Sets & 12 Slot Aspects', 'Each hero equips 10 slots. Monster drops fuel +0→+5 Enhancement, while the Blacksmith Workbench crafts 2/4/6 regional sets and Class Relics with locked-stat Reforging and 12 slot-exclusive unique Aspects.'],
        ['Corridor Grid Walking (Curios / Traps / Obstacles)', 'Move tile-by-tile across variable-length corridors (2–6 tiles) between rooms using A/D, the corridor bar, or the Grid Map. Use Holy Water/Herbs to purify Curios and Shovels to clear Obstacles safely.'],
        ['Weekly Stagecoach', 'Just like Darkest Dungeon, 5 random recruits arrive at the Stagecoach each week. Hire heroes into your roster and advance the week or clear a Boss to refresh arrivals.'],
      ],
    },
  };

  const REGION_BG_MAP = {
    northern_frost:      { img: '../assets/dd_bg/bg_frost.webp',       filter: 'brightness(1.02) saturate(1.04)' },
    celtic_mists:        { img: '../assets/dd_bg/bg_celtic.webp',      filter: 'brightness(1.02) saturate(1.05)' },
    mediterranean_hades: { img: '../assets/dd_bg/bg_hades.webp',       filter: 'brightness(1.02) saturate(1.06)' },
    ancient_cradle:      { img: '../assets/dd_bg/bg_temple.webp',      filter: 'brightness(1.02) saturate(1.06)' },
    yomi_hyakki:         { img: '../assets/dd_bg/bg_yomi.webp',        filter: 'brightness(1.04) saturate(1.06)' },
    mesoamerica_eclipse: { img: '../assets/dd_bg/bg_mesoamerica.webp', filter: 'brightness(1.02) saturate(1.06)' },
    rlyeh_abyss:         { img: '../assets/dd_bg/bg_rlyeh.webp',       filter: 'brightness(1.00) saturate(1.08)' },
  };

  const SUPPLY_DEFS = [
    { id: 'torch',     icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2c2 2.5 3 4.5 3 6.5a3 3 0 0 1-6 0C5 6.5 6 4.5 8 2z"/><path d="M8 11.5v3"/></svg>', zh: '火把',   en: 'Torch',     descZh: '点燃火把 +25 光照', descEn: '+25 Torchlight' },
    { id: 'food',      icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6.5" cy="7.5" r="3.5"/><path d="M9.5 10l4 3.5"/></svg>', zh: '食物',   en: 'Food',      descZh: '选中英雄回血 22%',  descEn: 'Heal hero 22% HP' },
    { id: 'bandage',   icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5.5" width="11" height="5" rx="2"/><path d="M6.5 8h3M8 6.5v3"/></svg>', zh: '绷带',   en: 'Bandage',   descZh: '止血并回血 12%',    descEn: 'Cure Bleed +12% HP' },
    { id: 'antivenom', icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2h4M7 2v3l-3 7a1.5 1.5 0 0 0 1.4 2h5.2A1.5 1.5 0 0 0 12 12L9 5V2"/></svg>', zh: '解毒剂', en: 'Antivenom', descZh: '清除剧毒与灼烧',    descEn: 'Cure Blight/Burn' },
    { id: 'holywater', icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5C5.5 6 4.5 8 4.5 10a3.5 3.5 0 0 0 7 0c0-2-1-4-3.5-7.5z"/></svg>', zh: '圣水',   en: 'HolyWater', descZh: '减压 18 / 净化奇物', descEn: '-18 Stress / Purify' },
    { id: 'shovel',    icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l7-7M9.5 3.5l3 3-2 2-3-3zM3 13l2-2"/></svg>', zh: '铁铲',   en: 'Shovel',    descZh: '无伤清除走廊瓦砾',  descEn: 'Clear Obstacles' },
    { id: 'herbs',     icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 13c1-5 5-9 10-10-1 5-5 9-10 10z"/><path d="M3 13l5-5"/></svg>', zh: '药草',   en: 'Herbs',     descZh: '全队减压 8 / 净化', descEn: 'Party -8 Stress' },
    { id: 'key',       icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5.5" cy="8" r="2.5"/><path d="M8 8h6M12 8v2.5M14 8v2"/></svg>', zh: '万能钥匙', en: 'Skeleton Key', descZh: '无损开启奇物暗格', descEn: 'Unlock Curios' },
    { id: 'firewood',  icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l10-6M3 5l10 6"/></svg>', zh: '柴火',   en: 'Firewood',  descZh: '房间12点扎营休整',  descEn: '12-Pt Camp Respite' },
  ];

  const SKILL_ELEMENT_ICON = { burn: '🔥', fire: '🔥', freeze: '❄️', ice: '❄️', shock: '⚡', thunder: '⚡', poison: '☠️', bleed: '🩸', sunder: '🔨', void: '🌀', curse: '🔮', water: '💧', wind: '🌪️', nature: '🌿', light: '✨', dark: '🌑' };

  function rollStagecoachBatch(count, rosterOverride) {
    const activeRoster = Array.isArray(rosterOverride) ? rosterOverride : ((typeof G !== 'undefined' && G && Array.isArray(G.roster)) ? G.roster : []);
    const ownedIds = new Set(activeRoster.filter(Boolean).map(h => h.id));
    const pool = DD_HEROES.filter(h => h && !ownedIds.has(h.id));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    return pool.slice(0, Math.min(count || 5, pool.length)).map((h, idx) => {
      const inst = recruitHeroInstance(h.id, { preview: true });
      inst.coachId = 'sc_' + Date.now() + '_' + idx + '_' + Math.floor(Math.random() * 9999);
      inst.hp = inst.stats.maxHp;
      inst.stress = 0;
      return inst;
    });
  }

  const DEFAULT_MOD_SETTINGS = {
    enemyHpMul: 1.0,
    enemyDmgMul: 1.0,
    stressGainMul: 1.0,
    lootMul: 1.0,
    torchDrainMul: 1.0,
    corpsesEnabled: true,
    deathsDoorGrace: true,
    ddResistBonus: 0,
    combatSpeed: 1,
    noHeartAttack: false,
    weekScalingEnabled: true,
    realtimeWeeklyEnabled: true,
    sfxMuted: false,
  };
  const MOD_SETTING_PRESETS = {
    vanilla: Object.assign({}, DEFAULT_MOD_SETTINGS),
    bloodmoon: {
      enemyHpMul: 1.35, enemyDmgMul: 1.25, stressGainMul: 1.35, lootMul: 1.5,
      torchDrainMul: 1.4, corpsesEnabled: true, deathsDoorGrace: false,
      ddResistBonus: -10, combatSpeed: 1, noHeartAttack: false,
      weekScalingEnabled: true, realtimeWeeklyEnabled: true,
    },
    modfarm: {
      enemyHpMul: 0.8, enemyDmgMul: 0.8, stressGainMul: 0.6, lootMul: 1.25,
      torchDrainMul: 0.5, corpsesEnabled: false, deathsDoorGrace: true,
      ddResistBonus: 15, combatSpeed: 2, noHeartAttack: true,
      weekScalingEnabled: false, realtimeWeeklyEnabled: false,
    },
  };
  function sanitizeModSettings(raw) {
    const src = (raw && typeof raw === 'object') ? raw : {};
    const clamp = (v, lo, hi, def) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def;
    };
    const sp = Number(src.combatSpeed);
    return {
      enemyHpMul: Number(clamp(src.enemyHpMul, 0.5, 2.5, DEFAULT_MOD_SETTINGS.enemyHpMul).toFixed(2)),
      enemyDmgMul: Number(clamp(src.enemyDmgMul, 0.5, 2.5, DEFAULT_MOD_SETTINGS.enemyDmgMul).toFixed(2)),
      stressGainMul: Number(clamp(src.stressGainMul, 0.5, 2.0, DEFAULT_MOD_SETTINGS.stressGainMul).toFixed(2)),
      lootMul: Number(clamp(src.lootMul, 1.0, 3.0, DEFAULT_MOD_SETTINGS.lootMul).toFixed(2)),
      torchDrainMul: Number(clamp(src.torchDrainMul, 0.0, 2.0, DEFAULT_MOD_SETTINGS.torchDrainMul).toFixed(2)),
      corpsesEnabled: typeof src.corpsesEnabled === 'boolean' ? src.corpsesEnabled : DEFAULT_MOD_SETTINGS.corpsesEnabled,
      deathsDoorGrace: typeof src.deathsDoorGrace === 'boolean' ? src.deathsDoorGrace : DEFAULT_MOD_SETTINGS.deathsDoorGrace,
      ddResistBonus: Math.round(clamp(src.ddResistBonus, -20, 20, DEFAULT_MOD_SETTINGS.ddResistBonus)),
      combatSpeed: [1, 2, 4].includes(sp) ? sp : DEFAULT_MOD_SETTINGS.combatSpeed,
      noHeartAttack: typeof src.noHeartAttack === 'boolean' ? src.noHeartAttack : DEFAULT_MOD_SETTINGS.noHeartAttack,
      weekScalingEnabled: typeof src.weekScalingEnabled === 'boolean' ? src.weekScalingEnabled : DEFAULT_MOD_SETTINGS.weekScalingEnabled,
      realtimeWeeklyEnabled: typeof src.realtimeWeeklyEnabled === 'boolean' ? src.realtimeWeeklyEnabled : DEFAULT_MOD_SETTINGS.realtimeWeeklyEnabled,
      sfxMuted: (window.DDAudioSfx && typeof window.DDAudioSfx.isMuted === 'function') ? window.DDAudioSfx.isMuted() : (typeof src.sfxMuted === 'boolean' ? src.sfxMuted : DEFAULT_MOD_SETTINGS.sfxMuted),
    };
  }
  const HWM_KEY = 'overload_dd_hwm_v1';
  const SAVE_SALT = 'OVERLOAD_DD_IRONMAN_KEY_2026_V1';

  function genSaveId() {
    return 'dd_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  }
  function fnvHash(str) {
    let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 ^= c; h1 = Math.imul(h1, 0x01000193);
      h2 ^= (c + i); h2 = Math.imul(h2, 0x85ebca6b);
    }
    return ((h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0')).toUpperCase();
  }
  function computeSaveSigV1(st) {
    if (!st) return '';
    const rosterSig = (st.roster || []).map(h => {
      const qIds = [...(h.posQuirks || []), ...(h.negQuirks || []), ...(h.diseases || [])].join(',');
      const mIds = (h.memories || []).join(',');
      const eqSig = Object.entries(h.equipment || {}).sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>`${k}=${v||''}:${(h.enhanceMap||{})[k]||0}`).join(';');
      return `${h.uid}:${h.id}:${h.level}:${h.exp||0}:${h.hp}:${h.maxHp||0}:${h.stress}:${h.skillLv||1}:${h.heroPath||'w'}:${JSON.stringify(h.skillEvolution||null)}:${qIds}:${mIds}:${eqSig}`;
    }).join('|');
    const vaultSig = (st.vault || []).slice().sort().join(',');
    const craftedSig = (st.craftedItems || []).map(c =>
      `${c.id}:${c.enhanceLv||0}:${c.aspectId||''}:${c.runeId||''}:${c.traitId||''}:${JSON.stringify(c.stats||{})}`
    ).join('|');
    const expSig = st.exp
      ? `${st.exp.regionId}:${st.exp.floor}:${st.exp.torch}:${st.exp.pendingGold||0}:${st.exp.pendingOre||0}:${(st.exp.pendingItems||[]).length}:${JSON.stringify(st.exp.supplies||{})}`
      : 'hamlet';
    const raw = [
      SAVE_SALT, st.saveId || '', Number(st.saveSeq || 0), Number(st.week || 1),
      Number(st.gold || 0), Number(st.ironOre || 0), Number(st.heirlooms || 0), Number(st.bossRelics || 0),
      JSON.stringify(st.facilities || {}), rosterSig, vaultSig, craftedSig, expSig
    ].join('#');
    return `${fnvHash(raw)}-${fnvHash(raw.split('').reverse().join('') + SAVE_SALT)}`;
  }
  function computeSaveSig(st) {
    if (!st) return '';
    const fmtQ = arr => (arr || []).map(q => typeof q === 'string' ? q : `${q && q.id || ''}:${q && q.locked ? 1 : 0}`).join(',');
    const rosterSig = (st.roster || []).map(h => {
      const qIds = [fmtQ(h.posQuirks), fmtQ(h.negQuirks), fmtQ(h.diseases)].join('/');
      const mIds = (h.memories || []).map(m => typeof m === 'string' ? m : (m && m.id || '')).join(',');
      const eqSig = Object.entries(h.equipment || {}).sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>`${k}=${v||''}:${(h.enhanceMap||{})[k]||0}`).join(';');
      const stSig = h.stats ? `${h.stats.maxHp||h.stats.hp||0},${h.stats.spd||0},${h.stats.dmgMin||0},${h.stats.dmgMax||0},${h.stats.critMod||h.stats.crit||0}` : '';
      return `${h.uid}:${h.id}:${h.level}:${h.exp||0}:${h.hp}:${h.trainHp||0}:${h.trainSpd||0}:${h.stress}:${h.skillLv||1}:${h.heroPath||'w'}:${stSig}:${JSON.stringify(h.skillEvolution||null)}:${qIds}:${mIds}:${eqSig}`;
    }).join('|');
    const vaultSig = (st.vault || []).slice().sort().join(',');
    const craftedSig = (st.craftedItems || []).map(c =>
      `${c.id}:${c.enhanceLv||0}:${c.aspectId||''}:${c.runeId||''}:${c.traitId||''}:${JSON.stringify(c.stats||{})}`
    ).join('|');
    const pItems = st.exp && Array.isArray(st.exp.pendingItems) ? st.exp.pendingItems.slice().sort().join(',') : '';
    const expSig = st.exp
      ? `${st.exp.regionId}:${st.exp.floor}:${st.exp.torch}:${st.exp.pendingGold||0}:${st.exp.pendingOre||0}:${st.exp.pendingHeirlooms||0}:${st.exp.pendingBossRelics||0}:${pItems}:${JSON.stringify(st.exp.supplies||{})}`
      : 'hamlet';
    const gySig = (st.graveyard || []).map(g => g && g.uid || '').join(',');
    const rawV2 = [
      SAVE_SALT, 'v2', st.saveId || '', Number(st.saveSeq || 0), Number(st.week || 1),
      Number(st.gold || 0), Number(st.forgeOre || 0), Number(st.heirlooms || 0), Number(st.bossRelics || 0), Number(st.torches || 0),
      JSON.stringify(st.facilities || {}), rosterSig, vaultSig, craftedSig, expSig, gySig
    ].join('#');
    if (st._integrity && st._integrity.v === 2) {
      return `${fnvHash(rawV2)}-${fnvHash(rawV2.split('').reverse().join('') + SAVE_SALT)}`;
    }
    const setSig = JSON.stringify(sanitizeModSettings(st.settings));
    const partySig = (st.partyUids || []).join(',');
    const restSig = (st.restingUids || []).slice().sort().join(',');
    const bondSig = Object.entries(st.bonds || {}).sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>`${k}=${v}`).join(',');
    const rawV3 = rawV2 + '#v3#' + setSig + '#' + partySig + '#' + restSig + '#' + bondSig;
    if (st._integrity && st._integrity.v === 3) {
      return `${fnvHash(rawV3)}-${fnvHash(rawV3.split('').reverse().join('') + SAVE_SALT)}`;
    }
    const rosterMetaV4 = (st.roster || []).map(h => `${h.uid}:${h.zh_name||''}:${h.sprite||''}`).join('|');
    const craftedMetaV4 = (st.craftedItems || []).map(c => `${c.id}:${c.name||''}:${c.infusedSetId||''}:${c.corruptionId||''}`).join('|');
    const acObj = st.exp && st.exp.activeCombat;
    const combatSigV4 = acObj ? fnvHash(JSON.stringify({
      r: acObj.round || 1, t: acObj.torch || 0,
      h: (acObj.heroes || []).map(u => `${u.uid}:${u.hp}:${u.stress}:${u.dead?1:0}`),
      e: (acObj.enemies || []).map(u => `${u.uid}:${u.hp}:${u.dead?1:0}:${(u.affixes||[]).join(',')}`)
    })) : 'none';
    const gyMetaV4 = (st.graveyard || []).map(g => `${g&&g.uid||''}:${g&&g.zh_name||''}:${g&&g.cause||''}`).join('|');
    const restPaidV4 = JSON.stringify(st.restPaidGold || {});
    const pendResV4 = st.pendingResurrection && Array.isArray(st.pendingResurrection.candidates)
      ? `${st.pendingResurrection.week || 0}:${st.pendingResurrection.candidates.map(c => c && c.uid || '').join(',')}`
      : 'none';
    const expLootV4 = st.exp ? `${st.exp.lootGold||0}:${(st.exp.lootItems||[]).length}:${st.exp.battlesWon||0}` : 'none';
    const raw = rawV3 + '#v4#' + rosterMetaV4 + '#' + craftedMetaV4 + '#' + combatSigV4 + '#' + gyMetaV4 + '#' + restPaidV4 + '#' + pendResV4 + '#' + expLootV4 + '#' + (st._starterGearV2Granted ? 1 : 0);
    return `${fnvHash(raw)}-${fnvHash(raw.split('').reverse().join('') + SAVE_SALT)}`;
  }
  function readHwmMap() {
    try { const raw = localStorage.getItem(HWM_KEY); return raw ? JSON.parse(raw) : {}; } catch (e) { return {}; }
  }
  function writeHwmSeq(saveId, seq) {
    if (!saveId) return;
    try {
      const map = readHwmMap();
      if ((map[saveId] || 0) < seq) {
        map[saveId] = seq;
        localStorage.setItem(HWM_KEY, JSON.stringify(map));
      }
    } catch (e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(e); }
  }
  function loadSave() {
    try {
      localStorage.setItem('__dd_ls_probe__', '1'); localStorage.removeItem('__dd_ls_probe__'); } catch (_) {
      try { setTimeout(() => { if (typeof showBanner === 'function') showBanner(isEn() ? '⚠️ Browser storage is disabled (Private Mode/WebView). Progress will not persist after refresh.' : '⚠️ 检测到当前浏览器处于无痕模式或禁用了本地存储，刷新后进度无法保留，请切换普通窗口或导出存档备份！', true); }, 400); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        let parsed = JSON.parse(raw);
        let sigMismatch = false;
        if (parsed && parsed.saveId) {
          if (!parsed._integrity && Number(parsed.saveSeq || 0) > 0) sigMismatch = true;
          else if (parsed._integrity) {
            const _isig = typeof parsed._integrity === 'object' ? parsed._integrity.sig : parsed._integrity;
            const _iv = (typeof parsed._integrity === 'object' && parsed._integrity.v) || 1;
            const _expSig = _iv >= 2 ? computeSaveSig(parsed) : computeSaveSigV1(parsed);
            if (_isig && _isig !== _expSig) sigMismatch = true;
          }
          const _hwm = readHwmMap();
          const _localMax = Number(_hwm[parsed.saveId] || 0);
          if (_localMax > 0 && Number(parsed.saveSeq || 0) < _localMax) sigMismatch = true;
        }
        if (parsed && Array.isArray(parsed.roster) && parsed.roster.length > 0) {
          if (sigMismatch) {
            console.warn('[DD loadSave] Save signature/migration diff detected; repairing and re-signing instead of wiping.');
            if (window.DDSaveGuard && typeof DDSaveGuard.migrateAndRepairSave === 'function') {
              parsed = DDSaveGuard.migrateAndRepairSave(parsed).state || parsed;
            }
            parsed._tamperFlag = false;
            parsed.saveSeq = Math.max(Number(parsed.saveSeq || 0), Number(readHwmMap()[parsed.saveId] || 0)) + 1;
            parsed._integrity = { v: 4, id: parsed.saveId, seq: parsed.saveSeq, sig: '' };
            parsed._integrity.sig = computeSaveSig(parsed);
            try { localStorage.setItem(SAVE_KEY, JSON.stringify(parsed)); writeHwmSeq(parsed.saveId, parsed.saveSeq); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          }
          if (Array.isArray(parsed.graveyard) && parsed.graveyard.length > 30) parsed.graveyard = parsed.graveyard.slice(0, 30);
          if (parsed.exp && !parsed.exp.map) parsed.exp = null;
          if (!parsed.week) parsed.week = 1;
          if (!parsed.lang) parsed.lang = 'zh';
          if (typeof parsed.forgeOre !== 'number') parsed.forgeOre = 36;
          if (!Array.isArray(parsed.stagecoach)) parsed.stagecoach = rollStagecoachBatch(5, parsed.roster);
          else { const _own = new Set((parsed.roster || []).filter(Boolean).map(x => x.id)); parsed.stagecoach = parsed.stagecoach.filter(h => h && !_own.has(h.id)); }
          parsed.roster.forEach(r => { if (r.id === 'llama_alpaca') r.zh_name = 'Muse 羊驼娘'; if (r.id === 'claude_flame') r.zh_name = 'Claude 克劳德'; });
          return parsed;
        }
      }
    } catch (e) { console.warn('[DD loadSave] Failed to restore save:', e); }
    const starterIds = ['gpt_dragon', 'mistral_baguette', 'claude_flame', 'minimax_conch'];
    const roster = starterIds.map((id, i) => {
      const inst = recruitHeroInstance(id, () => 0.99);
      inst.uid = 'r_' + (i + 1);
      inst.hp = inst.stats.maxHp;
      inst.stress = 0;
      return inst;
    });
    const vault = [];
    for (let i = 0; i < 6; i++) vault.push(DD_EQUIP_BY_REGION.northern_frost[i].id);
    for (let i = 0; i < 6; i++) vault.push(DD_EQUIP_BY_REGION.celtic_mists[i + 20].id);
    return { saveId: 'dd_init_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8), saveSeq: 0, _starterGearV2Granted: true, gold: 820, forgeOre: 18, heirlooms: 8, bossRelics: 0, torches: 12, nextUid: 10, week: 1, lang: 'zh', facilities: { blacksmith: 1, guild: 1, sanitarium: 1, stagecoach: 1 }, craftedItems: [], bonds: {}, restingUids: [], graveyard: [], pendingResurrection: null, stagecoach: rollStagecoachBatch(5, roster), roster, partyUids: roster.map(r => r.uid), vault, exp: null };
  }

  let G = loadSave();
  if (G && G.exp && G.exp._defeated) { G.exp = null; }
  let combat = null;
  window.DDAppState = { get G() { return G; }, get combat() { return combat; } };
  let inspectHeroUid = null;
  let selectedSkillId = null;
  let animBusy = false; window.__ddAnimBusy = false;
  let autoMode = false; { const _ab = document.getElementById('btnAutoToggle'); if (_ab) { _ab.classList.remove('active'); _ab.textContent = I18N[G.lang || 'zh'].autoOff; } }
  let speedMult = 1;
  const _vfxParticles = [];
  const _ambientParticles = [];
  // [Hoisted DEFAULT_MOD_SETTINGS / sanitizeModSettings above loadSave()]
  function getModSettings() {
    G.settings = sanitizeModSettings(G.settings);
    return Object.assign({}, G.settings);
  }
  function applyExploreStress(hero, baseDelta) {
    if (!hero || !baseDelta) return 0;
    const ms = getModSettings();
    let delta = baseDelta;
    if (baseDelta > 0) {
      const b = computeEquipmentBonuses(hero.equipment, hero.enhanceMap);
      const sr = Math.min(55, Math.max(-50, (b.stressResist || 0) - (b.stressTakenPct || 0)));
      delta = Math.max(1, Math.round(baseDelta * ms.stressGainMul * (1 - sr / 100)));
    }
    const prev = hero.stress || 0;
    hero.stress = Math.max(0, Math.min(200, prev + delta));
    if (hero.stress <= 0 && hero.resolveState && hero.resolveState.type === 'affliction') hero.resolveState = null;
    if (prev < 100 && hero.stress >= 100 && !hero.resolveState && window.DDSystems && DDSystems.rollResolveCheck) {
      const res = getHeroResistances(hero);
      hero.resolveState = DDSystems.rollResolveCheck(hero, res.virtue || 25);
      if (hero.resolveState) {
        if (hero.resolveState.type === 'virtue') hero.stress = 45;
        const _rHeroNm = isEn() ? (hero.en_name || hero.zh_name) : hero.zh_name;
        const _rStNm = isEn() ? (hero.resolveState.en || hero.resolveState.zh) : hero.resolveState.zh;
        addExpLog(hero.resolveState.type === 'virtue'
          ? (isEn() ? `✨ ${_rHeroNm} gained Virtue [${_rStNm}]!` : `✨ ${_rHeroNm} 触发美德【${_rStNm}】！`)
          : (isEn() ? `😱 ${_rHeroNm} suffered Affliction [${_rStNm}]!` : `😱 ${_rHeroNm} 陷入折磨【${_rStNm}】！`));
      }
    }
    if (hero.stress >= 200 && !ms.noHeartAttack) {
      hero.hp = 1;
      hero.injured = true;
      hero.stress = 170;
      addExpLog(isEn() ? `💔 ${hero.en_name || hero.zh_name} suffered a Heart Attack! HP dropped to 1 & injured!` : `💔 ${hero.zh_name} 探索高压心脏骤停！生命骤降至 1 并负伤！`, `💔 ${hero.zh_name} 探索高压心脏骤停！生命骤降至 1 并负伤！`, `💔 ${hero.en_name || hero.zh_name} suffered a Heart Attack! HP dropped to 1 & injured!`);
      showBanner(isEn() ? `💔 ${hero.en_name || hero.zh_name} suffered a Heart Attack from max Stress!` : `💔 ${hero.zh_name} 压力爆表触发心脏骤停！`, true);
    }
    return delta;
  }
  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  }
  function formatSkillDescHtml(raw) {
    const esc = escapeHtml(String(raw || ''));
    const re = /(【[^】]+】)|(无视护甲|穿透护甲|护甲穿透|持续伤害|破隐|反潜|隐身|灼烧|冻结|冰冻|感电|超载|流血|衰变|眩晕|魅惑|标记|破绽|易伤|护盾|援护|反击|格挡|偏折|暴击|闪避|命中|护甲|压力|治疗|净化|驱散|击退|拉拽|拉扯|火把|暗光|高光|死门)|([+-]?\d+(?:\.\d+)?(?:%|点|回合|层|次|格|号位)?|[≤≥]\d+)/g;
    return esc.replace(re, (m, tag, kw, num) => {
      if (tag) return `<span class="sd-hl-tag">${tag}</span>`;
      if (kw) return `<span class="sd-hl-kw">${kw}</span>`;
      if (num) return `<span class="sd-hl-num">${num}</span>`;
      return m;
    });
  }
  window.DDFormatSkillDescHtml = formatSkillDescHtml;
  function getLiveEscalationInfo() {
    const ms = getModSettings();
    if (window.DDCombat && typeof DDCombat.computeTimeWeekEscalation === 'function') {
      return DDCombat.computeTimeWeekEscalation({
        gameWeek: G.week || 1,
        weekScalingEnabled: ms.weekScalingEnabled,
        realtimeWeeklyEnabled: ms.realtimeWeeklyEnabled,
      });
    }
    return { gameWeek: G.week || 1, weekHpPct: 0, rtHpPct: 0, hpMul: 1, dmgMul: 1, stressMul: 1, lootBonusMul: 1, spdAdd: 0, elapsedDays: 0, nextResetHours: 168 };
  }
  function applyModSettingsToRuntime() {
    const ms = getModSettings();
    G.settings = ms;
    const sp = [1, 2, 4].includes(Number(ms.combatSpeed)) ? Number(ms.combatSpeed) : 1;
    speedMult = sp;
    document.documentElement.style.setProperty('--anim-speed', String(speedMult));
    const sb = document.getElementById('btnSpeedToggle');
    if (sb) { sb.textContent = `${speedMult}×`; sb.classList.toggle('active', speedMult > 1); sb.setAttribute('aria-pressed', String(speedMult > 1)); sb.dataset.speed = String(speedMult); }
    if (combat) combat.modSettings = Object.assign({}, ms);
  }
  function renderSettingsModal() {
    const body = document.getElementById('settingsBody');
    if (!body) return;
    const ms = getModSettings();
    const isEn = (G.lang || window.__DD_LANG__ || (document.documentElement && document.documentElement.lang) || 'zh') === 'en';
    const titleEl = document.getElementById('settingsTitle');
    if (titleEl) titleEl.textContent = isEn ? 'Global Gameplay & Mod Settings' : '全局游戏设置 · 暗黑地牢 / Mod 规则';
    body.innerHTML = `
      <div class="settings-presets">
        <button class="settings-preset-btn" data-preset="vanilla">${isEn ? 'Vanilla Balance' : '原版平衡'}</button>
        <button class="settings-preset-btn preset-bloodmoon" data-preset="bloodmoon">${isEn ? 'Bloodmoon Hardcore' : '血月极暗 (硬核)'}</button>
        <button class="settings-preset-btn preset-mod" data-preset="modfarm">${isEn ? 'Relaxed Loot Mod' : '爽刷 Mod'}</button>
      </div>
      <div class="settings-section-title">${isEn ? 'NUMERIC MULTIPLIERS' : '数值倍率调整'}</div>
      <div class="settings-grid">
        <label class="setting-row">
          <div class="setting-row-top"><span>${isEn ? 'Enemy HP' : '敌人血量倍率'}</span><span class="setting-val" id="valEnemyHpMul">${ms.enemyHpMul.toFixed(2)}×</span></div>
          <input type="range" id="setEnemyHpMul" min="0.5" max="2.5" step="0.05" value="${ms.enemyHpMul}">
        </label>
        <label class="setting-row">
          <div class="setting-row-top"><span>${isEn ? 'Enemy Damage' : '敌人伤害倍率'}</span><span class="setting-val" id="valEnemyDmgMul">${ms.enemyDmgMul.toFixed(2)}×</span></div>
          <input type="range" id="setEnemyDmgMul" min="0.5" max="2.5" step="0.05" value="${ms.enemyDmgMul}">
        </label>
        <label class="setting-row">
          <div class="setting-row-top"><span>${isEn ? 'Stress Gain' : '压力获取倍率'}</span><span class="setting-val" id="valStressGainMul">${ms.stressGainMul.toFixed(2)}×</span></div>
          <input type="range" id="setStressGainMul" min="0.5" max="2.0" step="0.05" value="${ms.stressGainMul}">
        </label>
        <label class="setting-row">
          <div class="setting-row-top"><span>${isEn ? 'Gold & Ore Loot' : '金币与矿石掉落'}</span><span class="setting-val" id="valLootMul">${ms.lootMul.toFixed(2)}×</span></div>
          <input type="range" id="setLootMul" min="1.0" max="3.0" step="0.25" value="${ms.lootMul}">
        </label>
        <label class="setting-row">
          <div class="setting-row-top"><span>${isEn ? 'Torch Drain' : '火把衰减速度'}</span><span class="setting-val" id="valTorchDrainMul">${ms.torchDrainMul === 0 ? (isEn ? 'Infinite' : '0× 永亮') : ms.torchDrainMul.toFixed(2) + '×'}</span></div>
          <input type="range" id="setTorchDrainMul" min="0" max="2.0" step="0.25" value="${ms.torchDrainMul}">
        </label>
        <label class="setting-row">
          <div class="setting-row-top"><span>${isEn ? "Death's Door Resist" : '死门抗性修正'}</span><span class="setting-val" id="valDdResistBonus">${ms.ddResistBonus >= 0 ? '+' : ''}${ms.ddResistBonus}%</span></div>
          <input type="range" id="setDdResistBonus" min="-20" max="20" step="5" value="${ms.ddResistBonus}">
        </label>
      </div>
      <div class="settings-section-title">${isEn ? 'DARKEST DUNGEON & MOD RULES' : '暗黑地牢原版与 Mod 规则开关'}</div>
      <div class="settings-grid">
        <label class="setting-toggle-row">
          <div>${isEn ? 'Enemy Corpses' : '敌人尸体占位'}<small>${isEn ? 'Defeated enemies leave corpses blocking ranks' : '击败敌人后留下尸体占据阵位（DD经典开关）'}</small></div>
          <input type="checkbox" id="setCorpsesEnabled" ${ms.corpsesEnabled ? 'checked' : ''}>
        </label>
        <label class="setting-toggle-row">
          <div>${isEn ? "Death's Door Grace" : '首次濒死不屈保护'}<small>${isEn ? 'Disable for strict Bloodmoon deathblow checks' : '关闭后进入濒死即刻触发致死检定（血月硬核）'}</small></div>
          <input type="checkbox" id="setDeathsDoorGrace" ${ms.deathsDoorGrace ? 'checked' : ''}>
        </label>
        <label class="setting-toggle-row">
          <div>${isEn ? 'Disable Heart Attack' : '关闭 200 压力心脏骤停'}<small>${isEn ? 'Cap stress at 199 instead of instant collapse' : '压力上限锁在 199，防止满压触发心脏骤停'}</small></div>
          <input type="checkbox" id="setNoHeartAttack" ${ms.noHeartAttack ? 'checked' : ''}>
        </label>
        <label class="setting-toggle-row"><div>${isEn ? 'Mute All Audio (SFX & BGM)' : '静音全部音频（音效与原声音乐）'}<small>${isEn ? 'Silence combat foley SFX and Gothic dungeon BGM' : '开启后同步静音战斗拟音音效与哥特地牢原声音乐'}</small></div><input type="checkbox" id="setSfxMuted" ${(window.DDAudioSfx && typeof window.DDAudioSfx.isMuted === 'function' ? window.DDAudioSfx.isMuted() : ms.sfxMuted) ? 'checked' : ''}></label>
        <div class="setting-toggle-row">
          <div>${isEn ? 'Master Volume' : '全局主音量'} <b id="valMasterVolume">${Math.round(((window.DDAudioSfx && typeof window.DDAudioSfx.getMasterVolume === 'function') ? window.DDAudioSfx.getMasterVolume() : 1) * 100)}%</b><small>${isEn ? 'Overall volume for both SFX and Gothic BGM' : '统一控制拟音音效与原声音乐总音量'}</small></div>
          <input type="range" id="setMasterVolume" min="0" max="1" step="0.05" value="${(window.DDAudioSfx && typeof window.DDAudioSfx.getMasterVolume === 'function') ? window.DDAudioSfx.getMasterVolume() : 1}" style="width:118px;accent-color:var(--gold-hi);">
        </div>
        <div class="setting-toggle-row">
          <div>${isEn ? 'SFX Foley Volume' : '拟音音效音量'} <b id="valSfxVolume">${Math.round(((window.DDAudioSfx && typeof window.DDAudioSfx.getVolume === 'function') ? window.DDAudioSfx.getVolume() : 0.75) * 100)}%</b><small>${isEn ? 'Combat impacts, spells, traps & stone-crypt reverb' : '战斗打击、元素法术、机关陷阱与石室混响'}</small></div>
          <input type="range" id="setSfxVolume" min="0" max="1" step="0.05" value="${(window.DDAudioSfx && typeof window.DDAudioSfx.getVolume === 'function') ? window.DDAudioSfx.getVolume() : 0.75}" style="width:118px;accent-color:var(--gold-hi);">
        </div>
        <div class="setting-toggle-row">
          <div>${isEn ? 'Gothic BGM Volume' : '哥特原声音乐音量'} <b id="valBgmVolume">${Math.round(((window.DDAudioSfx && typeof window.DDAudioSfx.getBgmVolume === 'function') ? window.DDAudioSfx.getBgmVolume() : 0.9) * 100)}%</b><small>${isEn ? 'Dynamic explore ↔ combat orchestral crossfade' : '探索走廊与战斗曲目平滑交叉淡化'}</small></div>
          <input type="range" id="setBgmVolume" min="0" max="1" step="0.05" value="${(window.DDAudioSfx && typeof window.DDAudioSfx.getBgmVolume === 'function') ? window.DDAudioSfx.getBgmVolume() : 0.9}" style="width:118px;accent-color:var(--gold-hi);">
        </div>
        <div class="setting-toggle-row">
          <div>${isEn ? 'Default Combat Speed' : '默认战斗倍速'}<small>${isEn ? 'Animation & auto-battle pacing' : '全局战斗演出与托管速度'}</small></div>
          <div style="display:flex;gap:4px;">
            ${[1, 2, 4].map(sp => `<button class="q-btn ${Number(ms.combatSpeed) === sp ? 'q-btn-gold' : ''}" data-speed="${sp}" style="padding:4px 8px;font-size:11.5px;">${sp}×</button>`).join('')}
          </div>
        </div>
      </div>
      <div class="settings-section-title">${isEn ? 'TIME & WEEK ESCALATION (WEEKLY RESET)' : '周次与现实时间递进增压（现实周重置）'}</div>
      <div class="settings-grid">
        <label class="setting-toggle-row">
          <div>${isEn ? '4-Week In-Game Cycle' : '游戏内 4 周轮回增压'}<small>${isEn ? '4-week cycle (W1 0% → W4 Peak +36% HP / +24% DMG / +2 SPD / +20% Loot, resets W5)' : '每 4 游戏周为一轮回：W1(0%) → W4血月峰值(+36%血量/+24%伤害/+2速/+20%赏金)，第5周重置'}</small></div>
          <input type="checkbox" id="setWeekScalingEnabled" ${ms.weekScalingEnabled ? 'checked' : ''}>
        </label>
        <label class="setting-toggle-row">
          <div>${isEn ? 'Real-Time Weekly Surge' : '现实时间递进（每周一 00:00 重置）'}<small>${isEn ? 'Grows daily (+5% HP/day, +3% weekend loot) & resets every Monday 00:00' : '随本周现实时间逐日增强（最高+35%血量 / +21%周末赏金），每周一零点归零'}</small></div>
          <input type="checkbox" id="setRealtimeWeeklyEnabled" ${ms.realtimeWeeklyEnabled ? 'checked' : ''}>
        </label>
      </div>
      ${(() => {
        const esc = getLiveEscalationInfo();
        const resetD = Math.floor(esc.nextResetHours / 24);
        const resetH = Math.round(esc.nextResetHours % 24);
        return `<div class="settings-note">
          ${isEn
            ? `<b>Live Abyssal Surge:</b> Cycle ${esc.cycleNum || 1} W${esc.cycleWeek || 1}/4 (+${esc.weekHpPct}% HP) × Real-Time Day ${esc.elapsedDays.toFixed(1)} (+${esc.rtHpPct}% HP, resets in ${resetD}d ${resetH}h) → Total <b>${esc.hpMul.toFixed(2)}× HP / ${esc.dmgMul.toFixed(2)}× DMG / +${esc.spdAdd} SPD / ${esc.lootBonusMul.toFixed(2)}× Loot</b>.<br>Darkest (Lv.6) baseline: <b>${((DD_DIFFICULTIES.darkest||{}).hpMul||11.8).toFixed(2)}× HP / ${((DD_DIFFICULTIES.darkest||{}).dmgMul||4.85).toFixed(2)}× DMG / ${((DD_DIFFICULTIES.darkest||{}).stressMul||2.5).toFixed(2)}× Stress / +${(DD_DIFFICULTIES.darkest||{}).spdAdd||11} SPD</b>.`
            : `<b>当前实时增压：</b>游戏第 ${esc.cycleNum || 1} 轮回 · 第 ${esc.cycleWeek || 1}/4 周 (+${esc.weekHpPct}% 血量) × 现实本周第 ${esc.elapsedDays.toFixed(1)} 天 (+${esc.rtHpPct}% 血量 · 距下周一重置 ${resetD}天${resetH}时) → 合计 <b>${esc.hpMul.toFixed(2)}× 血量 / ${esc.dmgMul.toFixed(2)}× 伤害 / +${esc.spdAdd} 速度 / 赏金 ${esc.lootBonusMul.toFixed(2)}×</b>。<br>极暗难度 (Lv.6) 基础已加强至 <b>${((DD_DIFFICULTIES.darkest||{}).hpMul||11.8).toFixed(2)}× 血量 / ${((DD_DIFFICULTIES.darkest||{}).dmgMul||4.85).toFixed(2)}× 伤害 / ${((DD_DIFFICULTIES.darkest||{}).stressMul||2.5).toFixed(2)}× 压力 / +${(DD_DIFFICULTIES.darkest||{}).spdAdd||11} 速度</b>。`}
        </div>`;
      })()}
    `;
    body.querySelectorAll('[data-preset]').forEach(btn => {
      btn.onclick = () => {
        const key = btn.getAttribute('data-preset');
        G.settings = Object.assign({}, MOD_SETTING_PRESETS[key] || DEFAULT_MOD_SETTINGS);
        applyModSettingsToRuntime();
        persist();
        renderSettingsModal();
        showBanner(isEn ? `Applied preset: ${key}` : `已切换全局配置：${btn.textContent}`);
      };
    });
    const bindRange = (id, key, fmt) => {
      const el = document.getElementById(id);
      const valEl = document.getElementById('val' + id.slice(3));
      if (!el) return;
      el.oninput = () => {
        const v = Number(el.value);
        G.settings = Object.assign(getModSettings(), { [key]: v });
        if (valEl) valEl.textContent = fmt(v);
        applyModSettingsToRuntime();
        persist(false);
      };
    };
    bindRange('setEnemyHpMul', 'enemyHpMul', v => v.toFixed(2) + '×');
    bindRange('setEnemyDmgMul', 'enemyDmgMul', v => v.toFixed(2) + '×');
    bindRange('setStressGainMul', 'stressGainMul', v => v.toFixed(2) + '×');
    bindRange('setLootMul', 'lootMul', v => v.toFixed(2) + '×');
    bindRange('setTorchDrainMul', 'torchDrainMul', v => v === 0 ? (isEn ? 'Infinite' : '0× 永亮') : v.toFixed(2) + '×');
    bindRange('setDdResistBonus', 'ddResistBonus', v => (v >= 0 ? '+' : '') + v + '%');
    const bindToggle = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.onchange = () => {
        G.settings = Object.assign(getModSettings(), { [key]: !!el.checked });
        applyModSettingsToRuntime();
        persist();
        renderSettingsModal();
      };
    };
    bindToggle('setCorpsesEnabled', 'corpsesEnabled');
    bindToggle('setDeathsDoorGrace', 'deathsDoorGrace');
    bindToggle('setNoHeartAttack', 'noHeartAttack');
    bindToggle('setWeekScalingEnabled', 'weekScalingEnabled');
    bindToggle('setRealtimeWeeklyEnabled', 'realtimeWeeklyEnabled'); bindToggle('setSfxMuted', 'sfxMuted');
    const sfxMuteEl = document.getElementById('setSfxMuted');
    if (sfxMuteEl) {
      const prevMuteChange = sfxMuteEl.onchange;
      sfxMuteEl.onchange = () => {
        if (window.DDAudioSfx && typeof window.DDAudioSfx.setMuted === 'function') window.DDAudioSfx.setMuted(!!sfxMuteEl.checked);
        if (typeof prevMuteChange === 'function') prevMuteChange();
      };
    }
    if (window.DDEvents && typeof window.DDEvents.on === 'function') {
      window.DDEvents.on('audio:mute_changed', (ev) => {
        const m = !!(ev && ev.muted);
        if (sfxMuteEl && sfxMuteEl.checked !== m) sfxMuteEl.checked = m;
        if (state && state.settings) state.settings.sfxMuted = m;
      });
    }
    const masterVolEl = document.getElementById('setMasterVolume');
    if (masterVolEl) {
      masterVolEl.oninput = () => {
        const v = Number(masterVolEl.value);
        const valEl = document.getElementById('valMasterVolume');
        if (valEl) valEl.textContent = Math.round(v * 100) + '%';
        if (window.DDAudioSfx && typeof window.DDAudioSfx.unlockAudio === 'function') window.DDAudioSfx.unlockAudio();
        if (window.DDAudioSfx && typeof window.DDAudioSfx.setMasterVolume === 'function') window.DDAudioSfx.setMasterVolume(v);
      };
      masterVolEl.onchange = () => {
        if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('equip');
      };
    }
    const sfxVolEl = document.getElementById('setSfxVolume');
    if (sfxVolEl) {
      sfxVolEl.oninput = () => {
        const v = Number(sfxVolEl.value);
        const valEl = document.getElementById('valSfxVolume');
        if (valEl) valEl.textContent = Math.round(v * 100) + '%';
        if (window.DDAudioSfx && typeof window.DDAudioSfx.unlockAudio === 'function') window.DDAudioSfx.unlockAudio();
        if (window.DDAudioSfx && typeof window.DDAudioSfx.setVolume === 'function') window.DDAudioSfx.setVolume(v);
      };
      sfxVolEl.onchange = () => {
        if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('equip');
      };
    }
    const bgmVolEl = document.getElementById('setBgmVolume');
    if (bgmVolEl) {
      bgmVolEl.oninput = () => {
        const v = Number(bgmVolEl.value);
        const valEl = document.getElementById('valBgmVolume');
        if (valEl) valEl.textContent = Math.round(v * 100) + '%';
        if (window.DDAudioSfx && typeof window.DDAudioSfx.unlockAudio === 'function') window.DDAudioSfx.unlockAudio();
        if (window.DDAudioSfx && typeof window.DDAudioSfx.setBgmVolume === 'function') window.DDAudioSfx.setBgmVolume(v);
      };
      bgmVolEl.onchange = () => {
        if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('ui_click');
      };
    }
    body.querySelectorAll('[data-speed]').forEach(btn => {
      btn.onclick = () => {
        G.settings = Object.assign(getModSettings(), { combatSpeed: Number(btn.getAttribute('data-speed')) || 1 });
        applyModSettingsToRuntime();
        persist();
        renderSettingsModal();
      };
    });
    if (window.DDSettingsSaveSummary && typeof window.DDSettingsSaveSummary.mount === 'function') {
      window.DDSettingsSaveSummary.mount(G, getModSettings(), isEn);
    }
  }
  function openSettingsModal() {
    renderSettingsModal();
    const m = document.getElementById('settingsModal');
    if (m) m.classList.remove('hidden');
  }
  let bgScrollPx = 0;
  let walkAnimTimer = null;
  let bannerTimer = null;
  let mobileActiveCol = 'hudLeftCol';
  let dungeonSessionEpoch = 0;
  let armedAoeSkillId = null;
  const _bgPausedTimers = new Set();
  function scheduleSafe(fn, delayMs) {
    const ep = dungeonSessionEpoch, entry = { ep, fn, rem: Math.max(0, Number(delayMs) || 0), start: Date.now(), tid: null };
    const arm = () => { entry.start = Date.now(); entry.tid = setTimeout(() => { _bgPausedTimers.delete(entry); if (entry.ep !== dungeonSessionEpoch) return; entry.fn(); }, entry.rem); };
    _bgPausedTimers.add(entry); if (!document.hidden) arm(); return entry;
  }
  document.addEventListener('visibilitychange', () => {
    const now = Date.now();
    _bgPausedTimers.forEach((e) => {
      if (e.ep !== dungeonSessionEpoch) { if (e.tid) clearTimeout(e.tid); _bgPausedTimers.delete(e); return; }
      if (document.hidden) { if (e.tid) { clearTimeout(e.tid); e.tid = null; e.rem = Math.max(0, e.rem - (now - e.start)); } }
      else if (!e.tid) { e.start = now; e.tid = setTimeout(() => { _bgPausedTimers.delete(e); if (e.ep !== dungeonSessionEpoch) return; e.fn(); }, e.rem); }
    });
  });

  function T() { return I18N[G.lang === 'en' ? 'en' : 'zh']; }
  function isEn() { return G.lang === 'en'; }
  // [Hoisted HWM_KEY / SAVE_SALT / computeSaveSig above loadSave()]
  let _persistTimer = null;
  let _saveDirty = false;
  let _hamletRenderRev = 1;
  let _hamletActiveSecId = null;
  const _hamletTabRenderedRev = Object.create(null);
  function invalidateHamletTabs() { _hamletRenderRev++; }
  function persist(soft) {
    _saveDirty = true;
    _hamletRenderRev++; const _hg = document.getElementById('hudGold'); if (_hg) _hg.textContent = G.gold; const _eg = document.getElementById('eqScreenGold'); if (_eg) _eg.textContent = G.gold;
    if (soft) {
      if (_persistTimer) return;
      _persistTimer = setTimeout(() => { _persistTimer = null; persist(false); }, 1200);
      return;
    }
    if (_persistTimer) { clearTimeout(_persistTimer); _persistTimer = null; }
    try {
      if (!G.saveId) G.saveId = genSaveId();
      if (G.exp) {
        G.exp.activeCombat = (combat && combat.status === 'ongoing' && DDCombat.serializeCombatState)
          ? DDCombat.serializeCombatState(combat)
          : null;
      }
      G.saveSeq = Number(G.saveSeq || 0) + 1;
      G.settings = sanitizeModSettings(G.settings);
      if (G._tamperFlag) return;
      G._integrity = { v: 4, id: G.saveId, seq: G.saveSeq, sig: "" };
      G._integrity.sig = computeSaveSig(G);
      localStorage.setItem(SAVE_KEY, JSON.stringify(G, (k, v) => (k === 'icon' && typeof v === 'string' && v.startsWith('data:image/svg+xml')) ? '' : v));
      writeHwmSeq(G.saveId, G.saveSeq);
      _saveDirty = false;
    } catch (e) {
      if (e && (e.name === 'QuotaExceededError' || e.code === 22)) {
        try { showBanner(isEn() ? '⚠️ Browser storage is full. Salvage low-tier gear or export a save backup!' : '⚠️ 浏览器本地存储空间已满，请先清理低阶装备或导出存档备份！', true); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }
    }
  }
  function flushRealtimeSave() {
    if ((combat && combat.status === 'ongoing') || _saveDirty || _persistTimer) { try { persist(false); } catch (e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(e); } }
  }
  window.addEventListener('beforeunload', flushRealtimeSave);
  window.addEventListener('pagehide', flushRealtimeSave);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushRealtimeSave(); else if (window.__DD_WAKE_STAGE_RAF__) window.__DD_WAKE_STAGE_RAF__(); });

  function roomLabel(room) {
    const t = T();
    if (isEn()) return room.en || (t.roomNames && t.roomNames[room.type]) || room.zh;
    return (t.roomNames && t.roomNames[room.type]) || room.zh;
  }

  // ===== APPLY STATIC UI TRANSLATIONS =====
  function applyLanguageUI() {
    const t = T();
    try {
      window.__DD_LANG__ = isEn() ? 'en' : 'zh';
      document.documentElement.lang = isEn() ? 'en' : 'zh-CN';
    } catch (_) {}
    document.getElementById('txtAppTitle').textContent = t.appTitle;
    document.getElementById('tabStagecoach').textContent = isEn() ? 'Camp' : '营地';
    document.getElementById('tabBlacksmith').textContent = isEn() ? 'Forge' : '锻造';
    const _prepHubBtn = document.getElementById('tabPrepHub');
    if (_prepHubBtn) _prepHubBtn.textContent = isEn() ? 'Prep' : '整备';
    document.getElementById('tabGuild').textContent = isEn() ? 'Guild' : '冒险者公会';
    document.getElementById('tabTavern').textContent = isEn() ? 'Tavern & Abbey' : '酒馆与修道院';
    document.getElementById('tabSanitarium').textContent = isEn() ? 'Sanitarium' : '疗养院';
    document.getElementById('tabExpedition').textContent = isEn() ? 'Quest' : '远征';
    const _codexBtn = document.getElementById('tabCodex');
    if (_codexBtn) _codexBtn.textContent = isEn() ? 'Codex' : '图鉴';
    document.getElementById('tabResumeDungeon').textContent = t.tabResume;
    document.getElementById('btnGlossaryHamlet').textContent = t.glossaryBtn;
    document.getElementById('btnLangHamlet').textContent = t.langToggle;
    document.getElementById('btnLangStage').textContent = isEn() ? '中' : 'EN';
    document.getElementById('txtCoachSub').textContent = t.coachSub;
    document.getElementById('btnRefreshCoach').textContent = t.refreshCoach;
    document.getElementById('btnResetSave').textContent = t.resetSave;
    document.getElementById('txtSelectHero').textContent = t.selectHero;
    document.getElementById('btnAutoEquipSet').textContent = t.autoEquip;
    document.getElementById('txtExpTitle').textContent = t.expTitle;
    document.getElementById('txtExpSub').textContent = t.expSub;
    document.getElementById('btnQuickLaunch').textContent = t.quickLaunch;
    document.getElementById('mTabSkills').textContent = t.mSkills;
    document.getElementById('mTabMap').textContent = t.mMap;
    document.getElementById('mTabBag').textContent = t.mBag;
    document.getElementById('cTabSupplies').textContent = t.cSupplies;
    document.getElementById('cTabLoot').textContent = t.cLoot;
    document.getElementById('cTabLog').textContent = t.cLog;
    document.getElementById('btnWalkBack').textContent = t.walkBack;
    document.getElementById('btnWalkFwd').textContent = t.walkFwd;
    document.getElementById('btnInteractTile').textContent = t.interact;
    document.getElementById('btnAutoToggle').textContent = autoMode ? t.autoOn : t.autoOff;
    const _fullMapBtn = document.getElementById('btnOpenFullMap');
    if (_fullMapBtn) _fullMapBtn.textContent = isEn() ? 'Full Map' : '大图';
    const _drawerLogBtn = document.getElementById('btnStageDrawerLog');
    if (_drawerLogBtn) _drawerLogBtn.textContent = isEn() ? 'Log' : '战报';
    const _rG = document.getElementById('lblResGold'); if (_rG) _rG.textContent = isEn() ? 'G' : '金';
    const _rO = document.getElementById('lblResOre'); if (_rO) _rO.textContent = isEn() ? 'Ore' : '铁';
    const _rT = document.getElementById('lblResTorch'); if (_rT) _rT.textContent = isEn() ? 'Trc' : '炬';
    const _rV = document.getElementById('lblResVault'); if (_rV) _rV.textContent = isEn() ? 'Bag' : '仓';
    if (!window.__DD_EMOJI_SANITIZER_BOUND__) {
      window.__DD_EMOJI_SANITIZER_BOUND__ = true;
      const _EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu;
      const _cleanStr = (s) => {
        if (!s || !_EMOJI_RE.test(s)) return s;
        _EMOJI_RE.lastIndex = 0;
        const en = isEn();
        return s
          .replace(/🪙/g, en ? 'G' : '金')
          .replace(/🏺/g, en ? 'H' : '宝')
          .replace(/⚒️?/g, en ? 'Ore' : '铁')
          .replace(/💎/g, en ? 'Seal' : '印')
          .replace(_EMOJI_RE, '')
          .replace(/^[ \t]+(?=[\u4e00-\u9fffA-Za-z0-9\[])/, '')
          .replace(/ {2,}/g, ' ');
      };
      const _sweepNode = (rootNode) => {
        if (!rootNode) return;
        if (rootNode.nodeType === 3) {
          const v = rootNode.nodeValue;
          if (v && _EMOJI_RE.test(v)) {
            _EMOJI_RE.lastIndex = 0;
            const nv = _cleanStr(v);
            if (nv !== v) rootNode.nodeValue = nv;
          }
          return;
        }
        if (rootNode.nodeType !== 1) return;
        const tag = rootNode.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA' || tag === 'INPUT') return;
        const w = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = w.nextNode())) {
          const p = n.parentElement;
          if (!p || p.tagName === 'SCRIPT' || p.tagName === 'STYLE' || p.tagName === 'TEXTAREA') continue;
          const v = n.nodeValue;
          if (v && _EMOJI_RE.test(v)) {
            _EMOJI_RE.lastIndex = 0;
            const nv = _cleanStr(v);
            if (nv !== v) n.nodeValue = nv;
          }
        }
      };
      const _scheduleSweep = () => {
        try {
          if (document.body) _sweepNode(document.body);
        } catch (_) {}
      };
      if (document.body) _scheduleSweep();
      document.addEventListener('click', () => { setTimeout(_scheduleSweep, 40); setTimeout(_scheduleSweep, 180); }, true);
      window.__DD_SWEEP_EMOJIS__ = _scheduleSweep;
    }
    if (!window.__DD_RES_POPOVER_BOUND__) {
      window.__DD_RES_POPOVER_BOUND__ = true;
      const _closeResPop = () => { const p = document.getElementById('ddResInfoPop'); if (p) p.remove(); };
      const _openResPop = (target) => {
        const key = target && target.getAttribute('data-res-info');
        if (!key) return;
        const prev = document.getElementById('ddResInfoPop');
        if (prev && prev.dataset.key === key) { prev.remove(); return; }
        _closeResPop();
        const en = isEn();
        const infoMap = {
          brand: en
            ? { title: 'Overload · Chibi Dark Dungeon', val: 'Hamlet', earn: 'Recruit heroes, upgrade facilities, forge 10-slot gear & embark into 7 regions.', use: 'Tap any resource pill on the right to inspect its source and usage.' }
            : { title: '无限超载 · Q版暗黑地牢', val: '营地总览', earn: '在营地招募英雄、升级城镇设施、锻造 10 格套装并率队远征 7 大区域。', use: '点击右侧任意资源胶囊，可随时查看该资源的获取途径与用途。' },
          gold: en
            ? { title: 'Gold Coins', val: String(G.gold || 0), earn: 'Earned from dungeon rooms, Boss chests, selling surplus gear & quests.', use: 'Spent on hero recruitment, facility upgrades, skill training, Tavern rest & expedition supplies.' }
            : { title: '营地金币', val: String(G.gold || 0), earn: '地牢战斗、宝箱战利品、分解多余装备与远征结算获取。', use: '用于招募英雄、升级城镇设施、酒馆减压、购买远征补给与铁匠锻造。' },
          ore: en
            ? { title: 'Refined Forge Ore', val: String(G.forgeOre || 0), earn: 'Dropped by elites/Bosses, curio salvaging & dismantling spare gear.', use: 'Spent at the Blacksmith to craft regional sets, class relics & lock-reforge affixes.' }
            : { title: '精铁矿石', val: String(G.forgeOre || 0), earn: '精英怪/Boss 掉落、奇物探索及分解仓库闲置装备获取。', use: '用于铁匠铺定向锻造区域 2/4/6 套装、职业圣物与词条锁洗重铸。' },
          torch: en
            ? { title: 'Expedition Torches', val: String((G.supplies && G.supplies.torch) || 0), earn: 'Purchased with Gold on the Expedition screen before departure.', use: 'Restores +25 Torchlight inside dungeons for higher scouting & lower enemy crit.' }
            : { title: '远征火把', val: String((G.supplies && G.supplies.torch) || 0), earn: '出征前在「远征」页使用金币采购（出发前减配原价退回）。', use: '地牢探索时点燃恢复 +25 光照，提高侦查率并降低敌方伤害与压力。' },
          vault: en
            ? { title: 'Equipment Vault', val: String((G.vault || []).length), earn: 'Stores unequipped gear looted from dungeons or crafted at the Forge.', use: 'Equip 10-slot gear on heroes in Blacksmith, or salvage extras into Gold & Ore.' }
            : { title: '装备仓库', val: String((G.vault || []).length) + ' 件', earn: '存放地牢掉落与铁匠铺打造的未穿戴装备。', use: '前往「锻造」页给英雄穿戴 10 格套装，或分解冗余装备换取金币与精铁。' }
        };
        const info = infoMap[key];
        if (!info) return;
        const pop = document.createElement('div');
        pop.id = 'ddResInfoPop';
        pop.className = 'dd-res-info-pop';
        pop.dataset.key = key;
        pop.setAttribute('role', 'tooltip');
        pop.innerHTML =
          '<div class="dd-res-info-pop-head">' +
            '<span class="dd-res-info-pop-title">' + escapeHtml(info.title) + '</span>' +
            '<span class="dd-res-info-pop-val">' + escapeHtml(info.val) + '</span>' +
          '</div>' +
          '<div class="dd-res-info-pop-row"><b>' + (en ? 'Source: ' : '获取：') + '</b>' + escapeHtml(info.earn) + '</div>' +
          '<div class="dd-res-info-pop-row"><b>' + (en ? 'Usage: ' : '用途：') + '</b>' + escapeHtml(info.use) + '</div>';
        document.body.appendChild(pop);
        const rc = target.getBoundingClientRect();
        const pw = pop.offsetWidth || 280;
        const left = Math.max(8, Math.min(window.innerWidth - pw - 8, rc.left));
        const top = Math.min(window.innerHeight - (pop.offsetHeight || 120) - 8, rc.bottom + 6);
        pop.style.left = left + 'px';
        pop.style.top = top + 'px';
      };
      document.addEventListener('click', (ev) => {
        const pill = ev.target && ev.target.closest ? ev.target.closest('[data-res-info]') : null;
        if (pill) { ev.stopPropagation(); _openResPop(pill); return; }
        const pop = document.getElementById('ddResInfoPop');
        if (pop && !pop.contains(ev.target)) _closeResPop();
      });
      document.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') _closeResPop();
      });
    }
    const _facSum = document.querySelector('#ddMobFacFold > summary');
    if (_facSum) _facSum.innerHTML = '<span style="display:inline-flex;align-items:center;min-width:0;"><svg class="dd-ui-svg dd-fold-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 20V9l4-3 4 3 4-3 4 3v11H4z" fill="#caa46a" stroke="#160f0d" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 20v-5h4v5" fill="#2d1e3e" stroke="#160f0d" stroke-width="1.5"/></svg><span>' + (isEn() ? 'Town Upgrades & Filters (Tap to expand)' : '城镇设施升级与招募筛选（点击展开）') + '</span></span>';
    const _rtSum = document.querySelector('#ddMobRosterToolsFold > summary');
    if (_rtSum) _rtSum.innerHTML = '<span style="display:inline-flex;align-items:center;min-width:0;"><svg class="dd-ui-svg dd-fold-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="#f4b942" stroke="#160f0d" stroke-width="1.6"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3" stroke="#d8c7eb" stroke-width="1.8" stroke-linecap="round"/></svg><span>' + (isEn() ? 'Party Presets & Roster Filters (Tap to expand)' : '编队预设与花名册筛选（点击展开）') + '</span></span>';
    const _curLang = isEn() ? 'en' : 'zh';
    if (document.documentElement) document.documentElement.lang = _curLang === 'en' ? 'en' : 'zh-CN';
    window.DD_LANG = _curLang;
    window.__DD_LANG = _curLang;
    window.__DD_LANG__ = _curLang;
    try { localStorage.setItem('dd_lang', _curLang); localStorage.setItem('overload_dd_lang_v1', _curLang); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    if (window.DDEmbarkReadinessBanner && typeof window.DDEmbarkReadinessBanner.renderReadiness === 'function') window.DDEmbarkReadinessBanner.renderReadiness();
    if (typeof window.__DD_SWEEP_EMOJIS__ === 'function') setTimeout(window.__DD_SWEEP_EMOJIS__, 30);

    // Filters & Difficulty dropdowns
    const rf = document.getElementById('vaultRegionFilter');
    const _sfInit = loadSessionEquipFilters(); const prevR = rf.value || _sfInit.vRegion || 'all';
    rf.innerHTML = `<option value="all">${t.allRegions}</option>` + DD_REGIONS.map(r => `<option value="${r.id}">${isEn() ? (r.en_name || r.zh_name) : r.zh_name}</option>`).join('');
    rf.value = prevR;

    const SLOT_EN = { hat:'Headwear', weapon_l:'Main-Hand', weapon_r:'Off-Hand', clothes:'Armor', bracer:'Bracers', pants:'Leggings', shoes:'Boots', acc_l:'Left Ring', acc_r:'Right Amulet', acc_c:'Class Relic' };
    const sf = document.getElementById('vaultSlotFilter');
    const prevS = sf.value || _sfInit.vSlot || 'all';
    sf.innerHTML = `<option value="all">${t.allSlots}</option>` + DD_EQUIP_SLOTS.map(s => `<option value="${s.id}">${isEn() ? (SLOT_EN[s.id] || s.zh) : s.zh}</option>`).join('');
    sf.value = prevS;

    const srcf = document.getElementById('vaultSourceFilter');
    const prevSrc = srcf.value || _sfInit.vSource || 'all';
    srcf.innerHTML = `<option value="all">${t.allSources}</option>`
      + `<option value="crafted">${isEn() ? 'Town Crafted' : '城镇Q版镇锻'}</option>`
      + `<option value="class_relic">${isEn() ? 'Class Relics' : '职业先祖圣物'}</option>`
      + `<option value="boss">${t.srcBoss}</option><option value="elite">${t.srcElite}</option><option value="normal">${t.srcNormal}</option>`;
    srcf.value = prevSrc;

    // Sync Blacksmith & Equip Screen bilingual static controls
    const _setTxt = (id, zh, en) => { const el = document.getElementById(id); if (el) el.textContent = isEn() ? en : zh; };
    _setTxt('btnBsOpenEquip', '🛡️ 角色10格穿搭', '🛡️ 10-Slot Loadout');
    _setTxt('btnJumpBlacksmith', '⚒️ 前往铁匠铺工坊改造', '⚒️ Open Blacksmith Workbench');
    _setTxt('btnEqBatchSalvage', '♻️ 清理低阶', '♻️ Salvage Low-Tier');
    _setTxt('txtGuildTitle', '📜 冒险者公会 · 技能研修与双阶觉醒', '📜 Adventurer Guild · Skills & Awakening');
    _setTxt('txtBsSelectSlot', '🧩 选择锻造/改造部位（角色专属素材）', '🧩 Select Slot to Forge / Reforge (Hero-Specific Mats)');
    _setTxt('btnCopyLzSaveCode', '📋 复制短码', '📋 Copy Code');
    _setTxt('btnImportLzSaveCode', '🔑 短码导入', '🔑 Import Code');
    _setTxt('btnToggleIdbSnapshots', '🛡️ 3槽快照', '🛡️ 3 Snapshots');
    const _expFoldSum = document.querySelector('#ddMobExpTelemetryFold > summary');
    if (_expFoldSum) _expFoldSum.textContent = isEn() ? '📊 Power Check, Milestones & Tips (Tap to expand)' : '📊 战力评估、成就与新手进度（点击展开）';
    if (window.DDDailySeedAndShare && typeof window.DDDailySeedAndShare.mountExpeditionDailyHub === 'function') window.DDDailySeedAndShare.mountExpeditionDailyHub();
    _setTxt('txtVaultEquipLabel', '📦 铁匠铺库存穿戴：', '📦 Vault Gear Equip:');
    _setTxt('txtGuildSub', '参照《暗黑地牢》公会体系：提升英雄技能阶位（Lv.1 → Lv.5），强化技能伤害倍率、精准与治疗', 'Upgrade hero skill tiers (Lv.1 → Lv.5) to boost damage multipliers, accuracy, and healing.');
    _setTxt('txtTavernTitle', '🍺 酒馆与修道院 · 减压休养', '🍺 Tavern & Abbey · Stress Relief');
    _setTxt('txtTavernSub', '酒馆畅饮可立即降低 25 压力；安排修道院/营地周目休养，可在下一次远征结束后回满生命并降低 80 压力', 'Tavern drinks cut 25 stress immediately; Abbey/Camp rest restores full HP and cuts 80 stress after the next run.');
    _setTxt('txtSanitariumTitle', '🏥 疗养院 · 伤病治疗与抗性药剂', '🏥 Sanitarium · Healing & Tonics');
    _setTxt('txtSanitariumSub', '恢复生命并调配暗黑地牢抗性药剂，使英雄下次远征全抗性 +12%', 'Restore HP and brew resistance tonics granting +12% all resistances on the next expedition.');
    _setTxt('btnCloseFullMap', '关闭地图', 'Close Map');
    const mlSel = document.getElementById('mapLengthSelect');
    if (mlSel && mlSel.options.length >= 3) {
      mlSel.options[0].textContent = isEn() ? '1F Quick Skirmish' : '1层 轻装试炼';
      mlSel.options[1].textContent = isEn() ? '2F Standard Run' : '2层 标准远征';
      mlSel.options[2].textContent = isEn() ? '3F Deep Abyss' : '3层 深度绝境';
    }
    _setTxt('btnSettingsHamlet', '设置', 'Settings');
    _setTxt('btnExportSave', '导出', 'Export');
    _setTxt('btnImportSave', '导入', 'Import');
    _setTxt('btnMobWalkFwd', '➡ 前进', '➡ Advance');
    _setTxt('btnConfirmCancel', '取消', 'Cancel');
    _setTxt('btnConfirmOk', '确认执行', 'Confirm');
    _setTxt('confirmActionTitle', '⚠️ 确认操作', '⚠️ Confirm Action');
    _setTxt('settingsTitle', '⚙️ 全局游戏设置 · 暗黑地牢 / Mod 规则', '⚙️ Global Settings · Darkest Dungeon / Mod Rules');
    _setTxt('btnCloseEquipScreen', '↩ 返回', '↩ Back');
    _setTxt('eqTitleMain', '⚒️ 铁匠铺 · 10 格全身装备打造殿堂', '⚒️ Blacksmith · 10-Slot Full Loadout Forge');
    _setTxt('eqSubDesc', '左右手武器 · 帽子 · 衣服 · 裤子 · 鞋子 · 护腕 · 三饰品(左/右/奇物护符) · +0→+5 锻造强化与分解', 'Dual Weapons · Head · Armor · Greaves · Boots · Bracer · 3 Trinkets · +0→+5 Enhance & Salvage');
    _setTxt('btnOpenHotkeyOverlay', '⌨️ 快捷键', '⌨️ Keys');
    const _setAttr = (id, attr, zh, en) => { const el = document.getElementById(id); if (el) el.setAttribute(attr, isEn() ? en : zh); };
    _setAttr('btnSettingsHamlet', 'title', '全局难度与Mod规则设置', 'Global Difficulty & Mod Settings');
    _setAttr('btnGlossaryHamlet', 'title', '打开怪物图鉴与战斗词条百科', 'Open Bestiary & Combat Glossary');
    _setAttr('btnLangHamlet', 'title', '切换中文 / 英文界面', 'Switch Language (ZH / EN)');
    _setAttr('btnWalkBack', 'title', '[A / ←] 向后退回一格', '[A / ←] Step Back');
    _setAttr('btnWalkFwd', 'title', '[D / →] 向前探索一格', '[D / →] Advance Forward');
    _setAttr('btnInteractTile', 'title', '[Space] 与当前地格奇物或房间互动', '[Space] Interact with Curio or Room');
    _setAttr('btnOpenFullMap', 'title', '展开完整地牢拓扑大图', 'Expand Full Dungeon Map');
    _setAttr('btnCloseSettings', 'title', '关闭设置弹窗 [Esc]', 'Close Settings [Esc]');
    _setAttr('btnCloseGlossary', 'title', '关闭术语百科 [Esc]', 'Close Glossary [Esc]');
    _setAttr('btnResetSave', 'title', '清空当前存档并重新开始', 'Reset Save and Start Fresh');
    _setAttr('hamletMainNav', 'aria-label', '城镇主导航', 'Hamlet Main Navigation');
    _setAttr('btnExportSave', 'title', '导出存档 JSON', 'Export Save JSON');
    _setAttr('btnImportSave', 'title', '导入存档 JSON', 'Import Save JSON');
    _setAttr('btnCloseFullMap', 'title', '关闭地牢大图 [Esc]', 'Close Full Map [Esc]');
    _setAttr('btnCloseEquipScreen', 'title', '返回上一界面 [Esc]', 'Return to Previous Screen [Esc]');
    _setAttr('ddFeedbackFab', 'aria-label', '反馈与建议', 'Feedback & Suggestions');
    _setAttr('ddFeedbackCard', 'aria-label', '玩家反馈', 'Player Feedback');
    _setAttr('ddFeedbackText', 'placeholder', '哪里看不懂、不好看或卡住了？直接写下来，会自动进入修复队列（最多600字，Ctrl+Enter 提交）', 'Found a bug, visual glitch, or unclear rule? Share it here (up to 600 chars, Ctrl+Enter to submit)');
    const _setParentTitle = (childId, zh, en) => { const el = document.getElementById(childId); if (el && el.parentElement) el.parentElement.title = isEn() ? en : zh; };
    _setParentTitle('hudGold', '金币 · 招募、锻造、技能升级与补给通用货币', 'Gold · Currency for Forge, Guild & Supplies');
    _setParentTitle('hudOre', '星铁矿石 · 铁匠铺锻造与淬炼强化材料', 'Star-Iron Ore · Material for Blacksmith Forging & Enhancing');
    _setParentTitle('hudTorches', '火把储备 · 地牢探索维持光照增益', 'Torches · Maintain Light Bonuses in Dungeon Expeditions');
    _setParentTitle('hudVaultCount', '仓库装备数 · 当前可穿戴或作强化素材的装备', 'Vault Gear · Stored Equipment & Trinkets');
    _setParentTitle('eqScreenGold', '金币 · 锻造、强化与词条重铸货币', 'Gold · Currency for Forging, Enhancing & Reforging');
    _setParentTitle('eqScreenOre', '星铁矿石 · 铁匠铺锻造与强化材料', 'Star-Iron Ore · Material for Forging & Enhancing');
    _setAttr('hamletPrepSubnav', 'aria-label', '整备子设施', 'Prep Sub-Facilities');
    _setAttr('ddQuickStartCard', 'aria-label', '新手快速出征', 'Quick Start Expedition');
    _setAttr('btnDungeonEquip', 'title', '安全房间换装与升级', 'Safe-Room Equip & Upgrade');
    _setAttr('btnSettingsStage', 'title', '全局难度与Mod规则设置', 'Global Difficulty & Mod Settings');
    _setAttr('btnStageToolsMore', 'title', '更多地牢工具', 'More Dungeon Tools');
    _setAttr('btnStageToolsMore', 'aria-label', '更多地牢工具', 'More Dungeon Tools');
    _setAttr('hudTraitBar', 'title', '点击查看英雄完整被动、怪癖与技能详情', 'Click for hero passives, quirks & skill details');
    _setAttr('btnExportSave', 'title', '导出存档 JSON', 'Export Save JSON');
    _setAttr('btnImportSave', 'title', '导入存档 JSON', 'Import Save JSON');
    _setAttr('btnCopyLzSaveCode', 'title', '生成 LZ 压缩短存档码（OCDS1-...）', 'Generate LZ Short Save Code (OCDS1-...)');
    _setAttr('btnImportLzSaveCode', 'title', '粘贴 OCDS1-... 短码恢复存档', 'Paste OCDS1-... Short Code to Restore Save');
    _setAttr('btnToggleIdbSnapshots', 'title', '查看 IndexedDB 异步双写 3 槽自动快照', 'View IndexedDB 3-Slot Auto Snapshots');
    _setAttr('btnEqBatchSalvage', 'title', '一键分解仓库中所有未穿戴的优秀/精良低阶装备', 'Salvage all unequipped Uncommon/Rare low-tier gear');
    _setAttr('eqSearchInput', 'placeholder', '🔍 搜索装备/套装...', '🔍 Search gear / sets...');
    const _enav = document.querySelector('.estate-nav');
    if (_enav) _enav.setAttribute('aria-label', isEn() ? 'Hamlet Main Navigation' : '城镇主导航');
    document.querySelectorAll('.res-pill[title]').forEach(el => {
      const t = el.getAttribute('title') || '';
      if (/传家宝|Heirlooms/.test(t)) el.setAttribute('title', isEn() ? 'Heirlooms (for Set/Relic crafting & Guild upgrades)' : '传家宝（用于套装/圣物打造与公会进阶）');
      else if (/首领印记|Boss Marks/.test(t)) el.setAttribute('title', isEn() ? 'Boss Marks (dropped by region bosses for Ancestral Relics)' : '首领印记（击杀区域首领掉落，用于锻造职业专属先祖圣物）');
    });
    const _demoBtn = document.getElementById('btnPdDemoAll'); if (_demoBtn) _demoBtn.innerHTML = '<svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" style="display:inline-block;vertical-align:-1px;margin-right:2px"><path d="M4 2.5L13.5 8 4 13.5V2.5z"/></svg>' + (isEn() ? 'Demo All Skills' : '演示全部技能');
    _setTxt('btnEqInspectSkills', '📖 技能与被动', '📖 Skills & Passives');
    _setTxt('btnEqAutoWear', '⚡ 一键穿满10格', '⚡ Auto-Equip 10 Slots');
    _setTxt('btnEqUnequipAll', '🧹 全部卸下', '🧹 Unequip All');
    _setTxt('btnPdModeChibi', '✨ Q版可动', '✨ Chibi Rig');
    _setTxt('btnPdModePortrait', '🖼️ 4K立绘', '🖼️ 4K Portrait');
    _setTxt('pdDemoBannerName', '⚔️ 点击下方任意技能卡可实时演示专属Q版动作与特效', '⚔️ Tap any skill card below to preview live Chibi motion & VFX');
    _setTxt('pdForgeSlotTitle', '⚒️ 装备打造、淬炼强化与词条锁洗已整合至【铁匠铺工坊】', '⚒️ Forging, Enhancement & Locked Reforge are unified in the Blacksmith Workbench');
    _setTxt('pdForgeMilestoneHint', '💡 部位专属副属性分工（爆伤/破甲/元素反应/抗压），前往工坊按部位一键锻造与强化', '💡 Slot-specific affixes (Crit DMG / Armor Pen / Reaction / Stress Res) — open Workbench to forge & enhance');
    _setTxt('eqActiveSetsTitle', '✨ 已激活套装效果（职业专属 2 件套 · 区域 2 / 4 / 6 件套）', '✨ Active Set Bonuses (Class 2pc · Regional 2 / 4 / 6pc)');
    _setTxt('fullMapTitle', '🗺️ 全层深渊大地图（点击相邻绿色房间直接走格子前往）', '🗺️ Full Floor Abyssal Map (Tap adjacent green rooms to march)');
    const _tbEl = document.getElementById('stageTorchBracket');
    if (_tbEl && /^(炽耀|Radiant)$/.test((_tbEl.textContent || '').trim())) _tbEl.textContent = isEn() ? 'Radiant' : '炽耀';
    const _pdTitleEl = document.getElementById('pdHeroTitle');
    if (_pdTitleEl && /^(英雄|Hero)$/.test((_pdTitleEl.textContent || '').trim())) _pdTitleEl.textContent = isEn() ? 'Hero' : '英雄';
    const _fml = document.getElementById('fullMapLegend');
    if (_fml) {
      _fml.innerHTML = isEn()
        ? '<span>🚪 Entrance</span><span>⚔️ Battle</span><span>💀 Elite</span><span>🎁 Treasure</span><span>🏛️ Altar</span><span>🏕️ Camp</span><span>🛒 Peddler</span><span>⬇️ Stairs</span><span>👑 Boss</span>'
        : '<span>🚪 入口</span><span>⚔️ 遭遇战</span><span>💀 精英</span><span>🎁 秘宝宝库</span><span>🏛️ 祭坛</span><span>🏕️ 篝火</span><span>🛒 地牢游商</span><span>⬇️ 下层阶梯</span><span>👑 区域首领</span>';
    }
    const _vCnt = document.getElementById('eqVaultCountLabel');
    if (_vCnt) {
      const _vcN = (G && Array.isArray(G.vault)) ? G.vault.length : 0;
      _vCnt.textContent = isEn() ? `Vault: ${_vcN} items` : `仓库 ${_vcN} 件`;
    }
    const _sReg = document.getElementById('stageRegionName');
    if (_sReg && (!G || !G.exp)) _sReg.textContent = isEn() ? 'Dungeon Exploration' : '地牢探索';
    const _mLoc = document.getElementById('mapLocationLabel');
    if (_mLoc && (!G || !G.exp)) _mLoc.textContent = isEn() ? '🗺️ Dungeon Map' : '🗺️ 地牢地图';
    const _bNm = document.getElementById('bossHpName');
    if (_bNm && (!combat || !(combat.enemies || []).some(e => e && e.tier === 'boss'))) _bNm.textContent = isEn() ? '👑 Boss' : '👑 首领';
    if (window.DDGearCompareDelta && typeof window.DDGearCompareDelta.renderBlacksmithDeltaBar === 'function') {
      window.DDGearCompareDelta.renderBlacksmithDeltaBar();
    }
    const eqSearch = document.getElementById('eqSearchInput');
    if (eqSearch) { eqSearch.placeholder = isEn() ? '🔍 Search gear/sets...' : '🔍 搜索装备/套装...'; if (!eqSearch.value && _sfInit.q) eqSearch.value = _sfInit.q; }
    const eqSort = document.getElementById('eqSortSelect');
    if (eqSort) {
      const prevSort = eqSort.value || _sfInit.sort || 'rarity';
      eqSort.innerHTML = isEn()
        ? '<option value="rarity">⭐ By Rarity</option><option value="set">✨ By Set</option><option value="slot">🧩 By Slot</option>'
        : '<option value="rarity">⭐ 稀有度降序</option><option value="set">✨ 套装聚合</option><option value="slot">🧩 部位排序</option>';
      eqSort.value = prevSort;
    }
    const eqSrc = document.getElementById('eqSourceFilter');
    if (eqSrc) {
      const prevEqSrc = eqSrc.value || _sfInit.source || 'all';
      eqSrc.innerHTML = isEn()
        ? '<option value="all">All Sources</option><option value="crafted">Town Crafted</option><option value="class_relic">Class Relics</option><option value="boss">Boss Exclusive</option><option value="elite">Elite Drops</option><option value="normal">Normal Drops</option>'
        : '<option value="all">全部出处</option><option value="crafted">⚒️ 城镇Q版镇锻</option><option value="class_relic">👑 职业先祖圣物</option><option value="boss">👑 Boss 专属</option><option value="elite">⭐ 精英掉落</option><option value="normal">🗡️ 小怪掉落</option>';
      eqSrc.value = prevEqSrc;
    }
    const bsTabLabels = {
      forge: ['定向锻造 & 职业圣物', 'Forge & Class Relics'],
      enhance: ['淬炼强化 (+0→+5)', 'Enhance (+0→+5)'],
      reforge: ['词条锁洗重铸', 'Locked Reforge'],
      abyss: ['秘法注魂', 'Set Infuse'],
    };
    document.querySelectorAll('#bsWorkbenchTabs [data-bs-tab]').forEach(btn => {
      const pair = bsTabLabels[btn.dataset.bsTab];
      if (pair) btn.textContent = isEn() ? pair[1] : pair[0];
    });

    const df = document.getElementById('mapDiffSelect');
    const prevD = df.value || 'apprentice';
    df.innerHTML = Object.entries(t.diffs).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
    df.value = prevD;

    // Broadcast live language change to all modular UI polish widgets
    try {
      const _curLg = isEn() ? 'en' : 'zh';
      window.__DD_LANG__ = _curLg;
      if (document.documentElement) document.documentElement.lang = _curLg;
      window.dispatchEvent(new CustomEvent('dd:lang-changed', { detail: { lang: _curLg } }));
      const _smEl = document.getElementById('settingsModal');
      const _sbEl = document.getElementById('settingsBody');
      if (_smEl && (!_smEl.classList.contains('hidden') || (_sbEl && _sbEl.children.length > 0))) {
        renderSettingsModal();
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }

    // Glossary content
    document.getElementById('glossaryTitle').textContent = t.glossaryTitle;
    if (window.DDCodexBrowser && typeof window.DDCodexBrowser.mountCodex === 'function') {
      window.DDCodexBrowser.mountCodex(t.terms, isEn() ? 'en' : 'zh');
    } else {
      document.getElementById('glossaryBody').innerHTML = t.terms.map(([title, desc]) => `<div class="term-item"><b>${title}</b><div>${desc}</div></div>`).join('');
    }
  }

  function toggleLanguage() {
    try { const _nb = document.getElementById('narrationBanner'); if (_nb) { _nb.classList.remove('show'); _nb.textContent = ''; } } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    G.lang = G.lang === 'en' ? 'zh' : 'en';
    persist();
    applyLanguageUI(); if (window.DDEvents) DDEvents.emit('sanctuary:lang_change', { lang: G.lang });
    if (!document.getElementById('hamletView').classList.contains('hidden')) {
      invalidateHamletTabs();
      updateHamletHud();
      switchHamletTab(_hamletActiveSecId || 'secStagecoach');
    } else if (!document.getElementById('equipScreenView').classList.contains('hidden')) {
      renderEquipScreen();
    } else {
      renderDungeonAll();
    }
  }

  // ===== STAT CHINESE LABELS & HERO RPG PROGRESSION HELPERS =====
  const STAT_ZH = {
    dmgPct: '伤害%', crit: '暴击%', acc: '命中', maxHp: '生命', prot: '护甲%',
    dodge: '闪避', spd: '速度', reactDmgPct: '元素反应%', stressResist: '抗压%',
    stressTakenPct: '承压%', res_bleed: '流血抗%', res_blight: '瘟疫抗%', res_burn: '灼烧抗%',
    res_stun: '眩晕抗%', res_debuff: '减益抗%', res_move: '位移抗%', virtueBonus: '美德率%', lowLightCrit: '低亮暴击%',
    goldBonus: '金币%', healPct: '治疗%', lifesteal: '吸血', deathblowResist: '死门抗性%', lowLightDmg: '低亮增伤%',
    riposteBonus: '反击增伤%', bonusVsMarked: '对标记增伤%', armorPierce: '破甲穿透', executeBonus: '斩杀增伤%',
    critDmg: '爆伤%', armorPen: '破甲%', statusPotency: '异常效能%', procRate: '触发率%', skillHaste: '极速%',
    critTakenPct: '受暴增伤%', rxSelfStress: '反应自压', actSelfHpPct: '行动自损HP%', effectDurBonus: '效果持续回合', effectStackBonus: '效果叠层上限',
  };
  const STAT_EN = {
    dmgPct: 'DMG%', crit: 'CRIT%', acc: 'ACC', maxHp: 'Max HP', prot: 'PROT%',
    dodge: 'DODGE', spd: 'SPD', reactDmgPct: 'React DMG%', stressResist: 'Stress Res%',
    stressTakenPct: 'Stress Taken%', res_bleed: 'Bleed Res%', res_blight: 'Blight Res%', res_burn: 'Burn Res%',
    res_stun: 'Stun Res%', res_debuff: 'Debuff Res%', res_move: 'Move Res%', virtueBonus: 'Virtue%', lowLightCrit: 'Low-Light CRIT%',
    goldBonus: 'Gold%', healPct: 'Heal%', lifesteal: 'Lifesteal', deathblowResist: 'Deathblow Res%', lowLightDmg: 'Low-Light DMG%',
    riposteBonus: 'Riposte DMG%', bonusVsMarked: 'vs Marked%', armorPierce: 'Armor Pierce', executeBonus: 'Execute%',
    critDmg: 'CRIT DMG%', armorPen: 'Armor Pen%', statusPotency: 'Status Potency%', procRate: 'Proc Rate%', skillHaste: 'Haste%',
    critTakenPct: 'CRIT Taken%', rxSelfStress: 'React Self-Stress', actSelfHpPct: 'Action Self-HP%', effectDurBonus: 'Effect Dur', effectStackBonus: 'Max Stacks', onHitElem: 'Imbue Elem'
  };
  function formatStatsZh(st, item) {
    const mapExt = isEn()
      ? STAT_EN
      : Object.assign({ onHitElem: '附魔元素', stressTakenPct: '承压%', res_bleed: '流血抗', res_blight: '瘟疫抗', res_burn: '灼烧抗', res_stun: '眩晕抗' }, STAT_ZH);
    const LOWER_IS_BETTER = { stressTakenPct: 1, critTakenPct: 1, rxSelfStress: 1, actSelfHpPct: 1 };
    const rq = (item && typeof computeEquipRollQuality === 'function') ? computeEquipRollQuality(item) : null;
    const entries = Object.entries(st || {}).filter(([, v]) => v !== 0 && v !== '' && v != null);
    // Order gains first, negative trade-offs last (Darkest Dungeon Trinket Mod readability)
    entries.sort(([ka, va], [kb, vb]) => {
      const aNeg = (typeof va === 'number') && (LOWER_IS_BETTER[ka] ? va > 0 : va < 0);
      const bNeg = (typeof vb === 'number') && (LOWER_IS_BETTER[kb] ? vb > 0 : vb < 0);
      return Number(aNeg) - Number(bNeg);
    });
    return entries.map(([k, v]) => {
      const lbl = escapeHtml(mapExt[k] || k);
      if (typeof v !== 'number') return `<span class="dd-stat-pos">${lbl}:${escapeHtml(v)}</span>`;
      const isNeg = LOWER_IS_BETTER[k] ? (v > 0) : (v < 0);
      const dispVal = (k === 'lifesteal' && Math.abs(v) < 1) ? `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%` : `${v >= 0 ? '+' : ''}${v}`;
      const p = (!isNeg && rq && rq.stats && rq.stats[k]) ? ` (${rq.stats[k].pct}%)` : '';
      return `<span class="${isNeg ? 'dd-stat-neg' : 'dd-stat-pos'}">${lbl}${dispVal}${p}</span>`;
    }).join('<span class="dd-stat-sep"> · </span>');
  }
  function resolveSlotIcon(path) {
    return (typeof window.__DD_RESOLVE_ASSET__ === 'function') ? window.__DD_RESOLVE_ASSET__(path) : path;
  }
  const DD_RESOLVE_THRESHOLDS = [0, 180, 460, 880, 1480, 2280, 3300];
  const DD_RESOLVE_TITLES_ZH = ['Lv.0 新手', 'Lv.1 学徒', 'Lv.2 探索者', 'Lv.3 老兵', 'Lv.4 精英', 'Lv.5 冠军', 'Lv.6 传奇'];
  const DD_RESOLVE_TITLES_EN = ['Lv.0 Seeker', 'Lv.1 Apprentice', 'Lv.2 Explorer', 'Lv.3 Veteran', 'Lv.4 Champion', 'Lv.5 Master', 'Lv.6 Legend'];

  function getResolveTitle(lv) {
    const c = Math.max(0, Math.min(6, Number(lv) || 0));
    return isEn() ? DD_RESOLVE_TITLES_EN[c] : DD_RESOLVE_TITLES_ZH[c];
  }
  function getHeroMaxHp(h) {
    if (!h) return 30;
    const b = computeEquipmentBonuses(h.equipment, h.enhanceMap);
    const pm = (window.DDSystems && DDSystems.computeHeroProgressionMods) ? DDSystems.computeHeroProgressionMods(h) : { maxHpPct: 0 };
    const resolveHp = Math.min(6, Math.max(0, h.level || 0)) * 5;
    const _ekHp = (window.DDSkillEvolution && DDSkillEvolution.resolveHeroKit) ? (DDSkillEvolution.resolveHeroKit(h).mods || {}) : {};
    const base = (h.stats.maxHp || 30) + resolveHp + (h.trainHp || 0) + (b.maxHp || 0) + (_ekHp.maxHp || 0);
    const raw = Math.max(12, Math.round(base * (1 + (pm.maxHpPct || 0) / 100)));
    return h.injured ? Math.max(12, Math.round(raw * 0.75)) : raw;
  }
  function clampHeroHp(h) {
    if (!h) return;
    const mh = getHeroMaxHp(h);
    if (typeof h.hp === 'number' && h.hp > mh) h.hp = mh;
  }
  function getHeroEffectiveSpd(h) {
    if (!h) return 5;
    const b = computeEquipmentBonuses(h.equipment, h.enhanceMap);
    const pm = (window.DDSystems && DDSystems.computeHeroProgressionMods) ? DDSystems.computeHeroProgressionMods(h) : { spd: 0 };
    const _ekSpd = (window.DDSkillEvolution && DDSkillEvolution.resolveHeroKit) ? (DDSkillEvolution.resolveHeroKit(h).mods || {}) : {};
    return (h.stats.spd || 5) + (h.trainSpd || 0) + Math.floor(Math.min(6, Math.max(0, h.level || 0)) / 2) + (b.spd || 0) + (pm.spd || 0) + (_ekSpd.spd || 0);
  }
  function getHeroResistances(h) {
    const b = computeEquipmentBonuses(h.equipment, h.enhanceMap);
    const lv = Math.min(6, Math.max(0, h.level || 0));
    const tonic = h.tonicResBonus || 0;
    const pm = (window.DDSystems && DDSystems.computeHeroProgressionMods) ? DDSystems.computeHeroProgressionMods(h) : {};
    const base = h.res || { stun: 35, blight: 35, bleed: 35, burn: 35, debuff: 35, move: 35 };
    return {
      stun: Math.min(160, (base.stun || 35) + lv * 10 + (b.res_stun || 0) + tonic),
      blight: Math.min(160, (base.blight || 35) + lv * 10 + (b.res_blight || 0) + (pm.res_blight || 0) + tonic),
      bleed: Math.min(160, (base.bleed || 35) + lv * 10 + (b.res_bleed || 0) + (pm.res_bleed || 0) + tonic),
      burn: Math.min(160, (base.burn || 35) + lv * 10 + (b.res_burn || 0) + tonic),
      debuff: Math.min(160, (base.debuff || 35) + lv * 10 + (b.res_debuff || 0) + tonic),
      move: Math.min(160, (base.move || 35) + lv * 10 + (b.res_move || 0) + tonic),
      deathblow: Math.min(90, Math.max(35, (h.stats.deathblowResist || 75) + lv * 2 + (b.deathblowResist || 0) + (pm.deathblowResist || 0))),
      virtue: Math.min(75, 25 + (b.virtueBonus || 0) + (pm.virtueBonus || 0)),
    };
  }
  function ensureHeroRpgFields(h) {
    if (!h) return false;
    let migrated = false;
    if (typeof h.level !== 'number' || h.level > 6 || h.level < 0) {
      h.level = Math.max(0, Math.min(6, typeof h.level === 'number' ? h.level : 0));
      migrated = true;
    }
    if (typeof h.exp !== 'number') { h.exp = 0; migrated = true; }
    if (typeof h.skillLv !== 'number') { h.skillLv = 1; migrated = true; }
    if (!h.enhanceMap || typeof h.enhanceMap !== 'object') { h.enhanceMap = {}; migrated = true; }
    if (typeof h.tonicResBonus !== 'number') { h.tonicResBonus = 0; migrated = true; }
    if (typeof migrateHeroEquipment === 'function') {
      const prevKeys = h.equipment ? Object.keys(h.equipment) : [];
      const hasLegacy = prevKeys.some(k => !DD_SLOT_BY_ID[k]) || !('acc_c' in (h.equipment || {}));
      h.equipment = migrateHeroEquipment(h.equipment);
      if (hasLegacy) migrated = true;
    }
    if (!Array.isArray(h.posQuirks)) {
      h.posQuirks = [];
      if (window.DDSystems && DDSystems.rollRandomQuirk) {
        const q = DDSystems.rollRandomQuirk(DDSystems.DD_POS_QUIRKS, []);
        if (q) h.posQuirks.push({ id: q.id, locked: false });
      }
      migrated = true;
    }
    if (!Array.isArray(h.negQuirks)) { h.negQuirks = []; migrated = true; }
    if (!Array.isArray(h.diseases)) { h.diseases = []; migrated = true; }
    if (!h.heroPath) { h.heroPath = 'wanderer'; migrated = true; }
    if (!Array.isArray(h.unlockedPaths) || !h.unlockedPaths.includes('wanderer')) { h.unlockedPaths = ['wanderer']; migrated = true; }
    if (!Array.isArray(h.memories)) { h.memories = []; migrated = true; }
    if (typeof h.memorySlots !== 'number') { h.memorySlots = 0; migrated = true; }
    if (!h.skillUseCounts || typeof h.skillUseCounts !== 'object') { h.skillUseCounts = {}; migrated = true; }
    if (!h.skillEvolution || typeof h.skillEvolution !== 'object') { h.skillEvolution = { stage: 0, s1Idx: null, s2Idx: null }; migrated = true; }
    return migrated;
  }
  function expNeededForLevel(lv) {
    const c = Math.max(0, Math.min(5, Number(lv) || 0));
    return DD_RESOLVE_THRESHOLDS[c + 1] - DD_RESOLVE_THRESHOLDS[c];
  }
  function awardPartyExp(amount) {
    const leveled = [];
    G.partyUids.forEach(uid => {
      const h = G.roster.find(x => x.uid === uid);
      if (!h) return;
      ensureHeroRpgFields(h);
      if (h.level >= 6) return;
      h.exp += amount;
      while (h.level < 6 && h.exp >= expNeededForLevel(h.level)) {
        h.exp -= expNeededForLevel(h.level);
        h.level++;
        h.hp = Math.min(getHeroMaxHp(h), h.hp + 5);
        leveled.push(`${isEn() ? (h.en_name || h.zh_name) : h.zh_name} ${getResolveTitle(h.level)}`);
      }
      if (h.level >= 6) h.exp = 0;
    });
    if (leveled.length) showBanner(isEn() ? `🌟 Resolve Level Up! ${leveled.join(', ')}!` : `🌟 决心等级提升！${leveled.join('、')}！`);
  }

  let anyMigrated = Boolean(window.DDChibiSvg && DDChibiSvg.migrateSavedAssetPaths && DDChibiSvg.migrateSavedAssetPaths(G));
  if (typeof G.forgeOre !== 'number') { G.forgeOre = 36; anyMigrated = true; }
  if (typeof G.heirlooms !== 'number') { G.heirlooms = 14; anyMigrated = true; }
  if (typeof G.bossRelics !== 'number') { G.bossRelics = 0; anyMigrated = true; }
  if (!G.facilities || typeof G.facilities !== 'object') { G.facilities = { blacksmith: 1, guild: 1, sanitarium: 1, stagecoach: 1 }; anyMigrated = true; }
  if (!Array.isArray(G.craftedItems)) { G.craftedItems = []; anyMigrated = true; }
  if (!G.bonds || typeof G.bonds !== 'object') { G.bonds = {}; anyMigrated = true; }
  if (!Array.isArray(G.restingUids)) { G.restingUids = []; anyMigrated = true; }
  if (!Array.isArray(G.graveyard)) { G.graveyard = []; anyMigrated = true; }
  if (!G.saveId) { G.saveId = genSaveId(); anyMigrated = true; }
  if (typeof G.saveSeq !== 'number') { G.saveSeq = 0; anyMigrated = true; }
  if (typeof registerCraftedItems === 'function' && G.craftedItems.length) registerCraftedItems(G.craftedItems);
  G.roster.forEach(h => {
    if (ensureHeroRpgFields(h)) anyMigrated = true;
    const tpl = h && DD_HERO_BY_ID && DD_HERO_BY_ID[h.id];
    if (tpl) {
      if (tpl.fixedPassive && (!h.fixedPassive || h.fixedPassive.name !== tpl.fixedPassive.name || h.fixedPassive.desc !== tpl.fixedPassive.desc)) {
        h.fixedPassive = JSON.parse(JSON.stringify(tpl.fixedPassive));
        anyMigrated = true;
      }
      if (Array.isArray(h.skills) && Array.isArray(tpl.skills)) {
        const tplSkById = Object.create(null);
        tpl.skills.forEach(ts => { if (ts && ts.id) tplSkById[ts.id] = ts; });
        h.skills.forEach(sk => {
          const ts = sk && sk.id ? tplSkById[sk.id] : null;
          if (!ts) return;
          if (!sk.icon && ts.icon) { sk.icon = ts.icon; anyMigrated = true; }
          else if (ts.icon && sk.icon !== ts.icon) { sk.icon = ts.icon; anyMigrated = true; }
          if (ts.name && sk.name !== ts.name) { sk.name = ts.name; anyMigrated = true; }
          if (ts.en_name && sk.en_name !== ts.en_name) { sk.en_name = ts.en_name; anyMigrated = true; }
          if (!sk._evoRenamed && ts.name && sk.name !== ts.name) { sk.name = ts.name; anyMigrated = true; }
          if (!sk._evoRenamed && ts.desc && sk.desc !== ts.desc) { sk.desc = ts.desc; anyMigrated = true; }
        });
      }
    }
  });
  if (!G._starterGearV2Granted && G.vault.length <= 14) {
    ['northern_frost', 'celtic_mists'].forEach(rid => {
      for (let i = 0; i < 10; i++) {
        const it = DD_EQUIP_BY_REGION[rid] && DD_EQUIP_BY_REGION[rid][i];
        if (it && !G.vault.includes(it.id)) G.vault.push(it.id);
      }
    });
    G._starterGearV2Granted = true;
    anyMigrated = true;
  }
  if (anyMigrated) persist();

  let eqReturnView = 'hamlet';
  let eqSelectedHeroUid = null;
  let eqSelectedSlotId = null;
  let eqCatFilter = (typeof loadSessionEquipFilters === 'function' ? loadSessionEquipFilters().cat : 'all') || 'all';

  function syncCraftSetSelectByRegion() { /* Forging controls moved to #secBlacksmith */ }

  function openEquipScreen(heroUid, fromView) {
    eqReturnView = fromView || (document.getElementById('dungeonView').classList.contains('hidden') ? 'hamlet' : 'dungeon');
    if (heroUid && G.roster.some(h => h.uid === heroUid)) eqSelectedHeroUid = heroUid;
    else if (!eqSelectedHeroUid || !G.roster.some(h => h.uid === eqSelectedHeroUid)) eqSelectedHeroUid = (G.partyUids[0] || (G.roster[0] && G.roster[0].uid));
    eqSelectedSlotId = eqSelectedSlotId || 'weapon_l';
    G.roster.forEach(ensureHeroRpgFields);
    document.getElementById('hamletView').classList.add('hidden');
    document.getElementById('dungeonView').classList.add('hidden');
    document.getElementById('equipScreenView').classList.remove('hidden');
    const rf = document.getElementById('eqRegionFilter');
    if (rf && rf.options.length === 0) {
      const _openEn = isEn();
      rf.innerHTML = `<option value="all">${_openEn ? 'All 7 Regions' : '全部 7 大区域'}</option>` + DD_REGIONS.map(r => `<option value="${r.id}">${escapeHtml(_openEn ? (r.en_name || r.zh_name) : r.zh_name)}</option>`).join('');
      rf.dataset.lang = _openEn ? 'en' : 'zh';
    }
    const _ef = loadSessionEquipFilters(); eqCatFilter = _ef.cat || 'all'; if (rf && [...rf.options].some(o => o.value === _ef.region)) rf.value = _ef.region; const _esf = document.getElementById('eqSourceFilter'); if (_esf && [..._esf.options].some(o => o.value === _ef.source)) _esf.value = _ef.source; const _ess = document.getElementById('eqSortSelect'); if (_ess && [..._ess.options].some(o => o.value === _ef.sort)) _ess.value = _ef.sort; const _esq = document.getElementById('eqSearchInput'); if (_esq) _esq.value = _ef.q || ''; syncCraftSetSelectByRegion();
    renderEquipScreen();
  }

  function closeEquipScreen() {
    if (window._pdDemoAllTimer) { clearInterval(window._pdDemoAllTimer); window._pdDemoAllTimer = null; }
    if (window._pdDemoSingleTimer) { clearTimeout(window._pdDemoSingleTimer); window._pdDemoSingleTimer = null; }
    if (_eqSearchTimer) { clearTimeout(_eqSearchTimer); _eqSearchTimer = null; }
    document.getElementById('equipScreenView').classList.add('hidden');
    if (eqReturnView === 'dungeon' && G.exp) { showDungeon(); if (window.__DD_WAKE_STAGE_RAF__) window.__DD_WAKE_STAGE_RAF__(); }
    else if (eqReturnView === 'blacksmith') showHamlet('secBlacksmith');
    else showHamlet('secStagecoach');
  }

  function equipItemIntoSlot(hero, vaultIdx, targetSlotId) { if (window.DDEvents) { const _eqPrevId = G && G.vault && G.vault[vaultIdx]; DDEvents.emit('sanctuary:equip_preview', { hero, nextItem: (_eqPrevId && typeof DD_EQUIP_BY_ID === 'object' && DD_EQUIP_BY_ID[_eqPrevId]) || null, slot: targetSlotId, onResult: (r) => { (window.__ddLiveBusCache = window.__ddLiveBusCache || {}).equipPreview = r; } }); }
    const eqId = G.vault[vaultIdx];
    const it = DD_EQUIP_BY_ID[eqId];
    if (!it) return;
    if (it.heroRestrict && hero && it.heroRestrict !== hero.id) {
      showBanner(isEn() ? `🔒 [${it.en_name || it.name}] is exclusive to ${it.heroRestrict || it.heroRestrictZh} and cannot be equipped by this hero!` : `🔒 【${it.name}】为【${it.heroRestrictZh || it.heroRestrict}】职业专属圣物，当前英雄无法穿戴！`, true);
      return;
    }
    if (!canEquipInSlot(it, targetSlotId, hero ? hero.id : null)) return;
    ensureHeroRpgFields(hero);
    G.vault.splice(vaultIdx, 1);
    if (hero.equipment[targetSlotId]) { const _pid = hero.equipment[targetSlotId], _pit = DD_EQUIP_BY_ID[_pid]; if (_pit && (hero.enhanceMap[_pid] || 0) > (_pit.enhanceLv || 0)) _pit.enhanceLv = hero.enhanceMap[_pid]; G.vault.push(_pid); }
    hero.equipment[targetSlotId] = eqId; if ((it.enhanceLv || 0) > (hero.enhanceMap[eqId] || 0)) hero.enhanceMap[eqId] = it.enhanceLv; else if ((hero.enhanceMap[eqId] || 0) > (it.enhanceLv || 0)) it.enhanceLv = hero.enhanceMap[eqId];
    clampHeroHp(hero);
    eqSelectedSlotId = targetSlotId;
    try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('equip', { gainScale: 0.85 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    persist();
    renderEquipScreen();
  }

  function salvageVaultItem(vaultIdx) {
    const eqId = G.vault[vaultIdx];
    const it = DD_EQUIP_BY_ID[eqId];
    if (!it) return;
    const oreMap = { common: 1, uncommon: 1, rare: 1, epic: 2, legendary: 3, mythic: 4 };
    const goldMap = { common: 12, uncommon: 18, rare: 26, epic: 40, legendary: 65, mythic: 95 };
    const ore = oreMap[it.rarity] || 1;
    const gold = goldMap[it.rarity] || 18;
    G.vault.splice(vaultIdx, 1);
    if ((it.isCrafted || it.isInstance) && Array.isArray(G.craftedItems)) G.craftedItems = G.craftedItems.filter(c => c && c.id !== eqId);
    G.forgeOre = (G.forgeOre || 0) + ore;
    G.gold += gold;
    try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('chest_coin', { gainScale: 0.78 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    persist();
    renderEquipScreen();
  }

  function findMonsterDropSacrificeIdx() {
    const rOrder = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythic: 5 };
    let bestIdx = -1, bestRank = 999;
    for (let i = 0; i < G.vault.length; i++) {
      const it = DD_EQUIP_BY_ID[G.vault[i]];
      if (!it || it.isCrafted || it.infusedSetId || it.corruptionId) continue;
      const rk = rOrder[it.rarity] != null ? rOrder[it.rarity] : 2;
      if (rk < bestRank) { bestRank = rk; bestIdx = i; }
    }
    return bestIdx;
  }
  function countMonsterDropMaterials() {
    let n = 0;
    for (let i = 0; i < G.vault.length; i++) {
      const it = DD_EQUIP_BY_ID[G.vault[i]];
      if (it && !it.isCrafted && !it.infusedSetId && !it.corruptionId) n++;
    }
    return n;
  }
  function getBlacksmithMaxEnhance() {
    const lv = (G.facilities && G.facilities.blacksmith) || 1;
    return Math.min(5, lv);
  }
  function getCraftCost() {
    const bLv = (G.facilities && G.facilities.blacksmith) || 1;
    const wk = (G && G.week) || 1;
    const used = Math.max(0, Number((G && G._noviceCraftsUsed) || 0));
    if (wk <= 3 && used < 3) {
      return { gold: 90, ore: 5, heirlooms: 1, isNoviceDiscount: true, remaining: 3 - used };
    }
    return { gold: 240 + (bLv - 1) * 55, ore: 14 + (bLv - 1) * 4, heirlooms: 2, isNoviceDiscount: false, remaining: 0 };
  }
  function getClassRelicCraftCost() {
    return { gold: 320, ore: 18, heirlooms: 4, bossRelics: 1, reqBsLv: 2 };
  }

  function enhanceSelectedSlot(hero) {
    if (!hero || !eqSelectedSlotId) return;
    ensureHeroRpgFields(hero);
    const eqId = hero.equipment[eqSelectedSlotId];
    const eqIt = eqId ? DD_EQUIP_BY_ID[eqId] : null;
    if (!eqIt) return;
    if (!eqIt.isCrafted) {
      showBanner(isEn() ? '⚠️ Monster-drop gear cannot be enhanced! Only town-forged gear supports enhancement & set bonuses.' : '⚠️ 怪物掉落装备不可强化！仅城镇打造的【Q版镇锻】装备支持强化与套装效果。', true);
      return;
    }
    const maxEnh = getBlacksmithMaxEnhance();
    const curLv = Math.min(5, Math.max(0, Number(eqIt.enhanceLv != null ? eqIt.enhanceLv : (hero.enhanceMap[eqIt.id] || 0))));
    if (curLv >= maxEnh) {
      showBanner(isEn() ? `⚒️ Reached current Blacksmith cap (+${maxEnh}). Upgrade the Blacksmith first!` : `⚒️ 已达当前铁匠铺上限 (+${maxEnh})，请先升级城镇铁匠铺设施！`, true);
      return;
    }
    const goldCost = 100 + curLv * 85;
    const oreCost = curLv >= 2 ? (curLv - 1) * 4 : 0; // +3:4⚒️, +4:8⚒️, +5:12⚒️
    const matIdx = findMonsterDropSacrificeIdx();
    const useOreFallback = (matIdx === -1);
    const totalOreNeed = oreCost + (useOreFallback ? 8 : 0);
    if ((G.forgeOre || 0) < totalOreNeed) {
      showBanner(useOreFallback
        ? (isEn() ? `⚠️ No monster-drop fodder in Vault; Ore substitute requires ${totalOreNeed}⚒️!` : `⚠️ 仓库无怪物掉落素材，改用精铁替代强化需 ${totalOreNeed}⚒️ 精铁！`)
        : (isEn() ? `⚠️ Enhancing to +${curLv + 1} requires ${totalOreNeed}⚒️ Ore!` : `⚠️ 强化至 +${curLv + 1} 额外需要 ${totalOreNeed}⚒️ 精铁！`), true);
      return;
    }
    const enhOff = (window.DDSystems && typeof DDSystems.computeMaterialGoldOffset === 'function')
      ? DDSystems.computeMaterialGoldOffset(goldCost, 0, totalOreNeed, G)
      : { affordable: G.gold >= goldCost, goldPay: goldCost, extraHeirlooms: 0, extraOre: 0, offsetGold: 0, totalHeirlooms: 0, totalOre: totalOreNeed };
    if (!enhOff.affordable) {
      showBanner(isEn() ? `⚠️ Not enough Gold (need ${enhOff.goldPay}G, surplus materials can offset up to 50%)!` : `⚠️ 金币不足（仍需 ${enhOff.goldPay}G，盈余传家宝/精铁可自动抵扣最高 50%）！`, true);
      return;
    }
    const sacId = useOreFallback ? null : G.vault.splice(matIdx, 1)[0];
    const sacIt = sacId ? DD_EQUIP_BY_ID[sacId] : null;
    G.gold -= enhOff.goldPay;
    if (enhOff.totalOre > 0) G.forgeOre = (G.forgeOre || 0) - enhOff.totalOre;
    if (enhOff.totalHeirlooms > 0) G.heirlooms = (G.heirlooms || 0) - enhOff.totalHeirlooms;
    eqIt.enhanceLv = curLv + 1;
    hero.enhanceMap[eqIt.id] = curLv + 1;
    if (Array.isArray(G.craftedItems)) {
      const ci = G.craftedItems.find(x => x && x.id === eqIt.id);
      if (ci) ci.enhanceLv = curLv + 1;
    }
    hero.hp = Math.min(getHeroMaxHp(hero), hero.hp + 4);
    try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx((curLv + 1) >= 5 ? 'virtue_chime' : 'equip', { gainScale: 0.94 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    showBanner(isEn() ? `🔨 Enhanced [${eqIt.en_name || eqIt.name}] to +${curLv + 1} (cost ${goldCost}G${totalOreNeed > 0 ? ` + ${totalOreNeed}⚒️` : ''}${sacIt ? ` + fodder [${sacIt.en_name || sacIt.name}]` : ' (Ore substitute)'})` : `🔨 强化成功！【${eqIt.name}】升至 +${curLv + 1}（消耗 ${goldCost}G${totalOreNeed > 0 ? ` + ${totalOreNeed}⚒️` : ''}${sacIt ? ` + 素材「${sacIt.name}」` : '（精铁替代素材）'}）`);
    persist();
    if (!document.getElementById('equipScreenView').classList.contains('hidden')) renderEquipScreen();
  }

  function craftGearForSelectedSlot(hero) {
    const cc = getCraftCost();
    const goldCost = cc.gold, oreCost = cc.ore, hlCost = cc.heirlooms || 2;
    const crOff = (window.DDSystems && typeof DDSystems.computeMaterialGoldOffset === 'function')
      ? DDSystems.computeMaterialGoldOffset(goldCost, hlCost, oreCost, G)
      : { affordable: G.gold >= goldCost && (G.forgeOre || 0) >= oreCost && (G.heirlooms || 0) >= hlCost, goldPay: goldCost, extraHeirlooms: 0, extraOre: 0, offsetGold: 0, totalHeirlooms: hlCost, totalOre: oreCost };
    if (!crOff.affordable) {
      showBanner(isEn() ? `⚠️ Forging Set Gear requires ${crOff.goldPay}🪙 + ${crOff.totalOre}⚒️ + ${crOff.totalHeirlooms}🏺 Heirlooms!` : `⚠️ 打造套装装备需要 ${crOff.goldPay}🪙 + ${crOff.totalOre}⚒️ + ${crOff.totalHeirlooms}🏺 传家宝！`, true);
      return;
    }
    const slotId = (eqSelectedSlotId && DD_SLOT_BY_ID[eqSelectedSlotId]) ? eqSelectedSlotId : 'weapon_l';
    const rfEl = document.getElementById('eqRegionFilter');
    const rfVal = (rfEl && rfEl.value && rfEl.value !== 'all') ? rfEl.value : DD_REGIONS[Math.floor(Math.random() * DD_REGIONS.length)].id;
    const bLv = (G.facilities && G.facilities.blacksmith) || 1;
    const setSelEl = document.getElementById('bsCraftSetSelect');
    const chosenSetId = (setSelEl && setSelEl.value && setSelEl.value !== 'auto') ? setSelEl.value : null;
    const targetRegion = (chosenSetId && DD_SET_BY_ID[chosenSetId]) ? DD_SET_BY_ID[chosenSetId].region : rfVal;
    const crafted = (typeof craftTownEquipment === 'function')
      ? craftTownEquipment({ regionId: targetRegion, slotId, setId: chosenSetId, blacksmithLv: bLv, heroLevel: hero ? (hero.level || 0) : 0 })
      : null;
    if (!crafted) return;
    G.gold -= crOff.goldPay;
    G.forgeOre = (G.forgeOre || 0) - crOff.totalOre;
    G.heirlooms = (G.heirlooms || 0) - crOff.totalHeirlooms;
    if (cc.isNoviceDiscount) G._noviceCraftsUsed = Math.max(0, Number(G._noviceCraftsUsed || 0)) + 1;
    if (!Array.isArray(G.craftedItems)) G.craftedItems = [];
    G.craftedItems.push(crafted);
    const _autoEquipped = Boolean(hero && hero.equipment && !hero.equipment[slotId]);
    if (_autoEquipped) {
      hero.equipment[slotId] = crafted.id;
    } else {
      G.vault.unshift(crafted.id);
    }
    eqCatFilter = DD_SLOT_BY_ID[slotId].category;
    try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('equip', { gainScale: 0.96 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    showBanner(_autoEquipped
      ? (isEn() ? `⚒️ Forged & equipped [${crafted.en_name || crafted.name}] into [${DD_SLOT_BY_ID[slotId].en || DD_SLOT_BY_ID[slotId].zh}]!` : `⚒️ 打造并直接穿戴成功！【${crafted.name}】已装备至【${DD_SLOT_BY_ID[slotId].zh}】！`)
      : (isEn() ? `⚒️ Region Set Gear forged! [${crafted.en_name || crafted.name}] added to Vault!` : `⚒️ 区域套装锻造成功！【${crafted.name}】已入库（部位特色词条+套装共鸣）！`));
    persist();
    if (!document.getElementById('equipScreenView').classList.contains('hidden')) renderEquipScreen();
  }

  function craftClassRelicForHero(hero) {
    if (!hero || typeof craftClassRelicEquipment !== 'function' || typeof DD_CLASS_RELIC_BY_HERO === 'undefined') return;
    const cs = DD_CLASS_RELIC_BY_HERO[hero.id];
    if (!cs) { showBanner(isEn() ? '⚠️ Class Relic blueprint not found for this hero!' : '⚠️ 未找到该英雄的职业圣物图谱！', true); return; }
    const bLv = (G.facilities && G.facilities.blacksmith) || 1;
    const cost = getClassRelicCraftCost();
    if (bLv < cost.reqBsLv) {
      showBanner(isEn() ? `🔒 Forging Ancestral Class Relics requires Blacksmith Lv.${cost.reqBsLv}!` : `🔒 锻造职业专属先祖圣物需将城镇「铁匠铺」升级至 Lv.${cost.reqBsLv}！`, true);
      return;
    }
    const rlOff = (window.DDSystems && typeof DDSystems.computeMaterialGoldOffset === 'function')
      ? DDSystems.computeMaterialGoldOffset(cost.gold, cost.heirlooms, cost.ore, G)
      : { affordable: G.gold >= cost.gold && (G.forgeOre || 0) >= cost.ore && (G.heirlooms || 0) >= cost.heirlooms, goldPay: cost.gold, extraHeirlooms: 0, extraOre: 0, offsetGold: 0, totalHeirlooms: cost.heirlooms, totalOre: cost.ore };
    if (!rlOff.affordable || (G.bossRelics || 0) < cost.bossRelics) {
      showBanner(isEn() ? `⚠️ Requires ${rlOff.goldPay}🪙 + ${rlOff.totalOre}⚒️ + ${rlOff.totalHeirlooms}🏺 + ${cost.bossRelics}💎 Boss Seals (dropped by Region Bosses)!` : `⚠️ 需要 ${rlOff.goldPay}🪙 + ${rlOff.totalOre}⚒️ + ${rlOff.totalHeirlooms}🏺 + ${cost.bossRelics}💎 首领印记（讨伐区域首领掉落）！`, true);
      return;
    }
    // Smartly pick whichever of the 2 class pieces the hero doesn't own yet
    const ownedSlots = new Set();
    Object.values(hero.equipment || {}).forEach(eid => {
      const it = DD_EQUIP_BY_ID[eid];
      if (it && it.isClassRelic && it.heroRestrict === hero.id) ownedSlots.add(it.slot);
    });
    (G.vault || []).forEach(eid => {
      const it = DD_EQUIP_BY_ID[eid];
      if (it && it.isClassRelic && it.heroRestrict === hero.id) ownedSlots.add(it.slot);
    });
    if (ownedSlots.has('acc_c') && ownedSlots.has(cs.sigSlot)) {
      showBanner(isEn() ? `👑 ${hero.en_name || hero.zh_name} already owns both Ancestral Relics!` : `👑 ${hero.zh_name} 已集齐两件先祖圣物！`);
      return;
    }
    let targetSlot = 'acc_c';
    if ((eqSelectedSlotId === 'acc_c' || eqSelectedSlotId === cs.sigSlot) && !ownedSlots.has(eqSelectedSlotId)) targetSlot = eqSelectedSlotId;
    else if (ownedSlots.has('acc_c') && !ownedSlots.has(cs.sigSlot)) targetSlot = cs.sigSlot;
    else if (ownedSlots.has(cs.sigSlot) && !ownedSlots.has('acc_c')) targetSlot = 'acc_c';
    const crafted = craftClassRelicEquipment({ heroId: hero.id, slotId: targetSlot, blacksmithLv: bLv });
    if (!crafted) return;
    G.gold -= rlOff.goldPay;
    G.forgeOre = (G.forgeOre || 0) - rlOff.totalOre;
    G.heirlooms = (G.heirlooms || 0) - rlOff.totalHeirlooms;
    G.bossRelics -= cost.bossRelics;
    if (!Array.isArray(G.craftedItems)) G.craftedItems = [];
    G.craftedItems.push(crafted);
    G.vault.unshift(crafted.id);
    eqCatFilter = 'all';
    try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('relic_drop', { gainScale: 0.95 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    showBanner(isEn() ? `👑 Ancestral Class Relic forged: [${crafted.en_name || crafted.name}] (${cs.en || cs.zh} 2pc set) added to Vault!` : `👑 先祖职业圣物锻造成功！【${crafted.name}】（${cs.zh} 2件套组件）已入库！`);
    persist();
    if (!document.getElementById('equipScreenView').classList.contains('hidden')) renderEquipScreen();
  }

  function getEffectiveItemStats(it, enhanceMap) {
    if (!it || !it.stats) return {};
    const out = {};
    const enh = it.isCrafted ? Math.min(5, Math.max(0, Number(it.enhanceLv != null ? it.enhanceLv : ((enhanceMap && enhanceMap[it.id]) || 0)))) : 0;
    const mult = 1 + enh * 0.11;
    Object.entries(it.stats).forEach(([k, v]) => {
      out[k] = (typeof v !== 'number') ? v : ((v < 0 || k === 'stressTakenPct') ? v : (Math.abs(v) < 1 ? Number((v * mult).toFixed(2)) : Math.round(v * mult)));
    });
    if (it.isCrafted && enh >= 3 && typeof getEnhanceMilestoneBonus === 'function') {
      const ms3 = getEnhanceMilestoneBonus(it.slot, 3);
      Object.entries(ms3 || {}).forEach(([k, v]) => { if (typeof v === 'number') out[k] = (typeof out[k] === 'number' ? out[k] : 0) + v; else out[k] = v; });
      if (enh >= 5) {
        const ms5 = getEnhanceMilestoneBonus(it.slot, 5);
        Object.entries(ms5 || {}).forEach(([k, v]) => { if (typeof v === 'number') out[k] = (typeof out[k] === 'number' ? out[k] : 0) + v; else out[k] = v; });
      }
    }
    // Equipment Aspect Engraving removed
    return out;
  }

  /* Legacy enchantSelectedSlot removed: replaced by 4-Tab Blacksmith Aspect Engraving */

  const HERO_EQUIP_THEMES = {
    gpt_dragon:       { bg: '../assets/dd_eq_bg/eq_bg_gpt_dragon.webp',     accent: '#ffd166', border: '#e07a16', glow: 'rgba(255,158,34,0.48)',  header: 'linear-gradient(180deg, rgba(64,26,12,0.92), rgba(32,12,8,0.94))',   panel: 'linear-gradient(180deg, rgba(46,18,10,0.78), rgba(22,9,6,0.88))',   slot: 'rgba(38,15,9,0.84)',   emblem: '🐉', zh: '龙焰圣殿 · 黄金锻炉',   en: 'Dragon Flame Sanctum' },
    claude_flame:     { bg: '../assets/dd_eq_bg/eq_bg_claude_sunflower.webp', accent: '#fde047', border: '#d97706', glow: 'rgba(250,204,21,0.48)',  header: 'linear-gradient(180deg, rgba(68,36,12,0.92), rgba(34,18,8,0.94))',  panel: 'linear-gradient(180deg, rgba(48,24,10,0.78), rgba(24,12,6,0.88))',   slot: 'rgba(40,20,9,0.84)',   emblem: '🌻', zh: '辉阳向日葵圣堂 · 金焰礼坛', en: 'Sunlit Sunflower Sanctum' },
    ds_whale:         { bg: '../assets/dd_eq_bg/eq_bg_ds_whale.webp',        accent: '#7dd3fc', border: '#0284c7', glow: 'rgba(56,189,248,0.48)',  header: 'linear-gradient(180deg, rgba(10,36,64,0.92), rgba(7,20,38,0.94))',   panel: 'linear-gradient(180deg, rgba(8,28,52,0.78), rgba(5,16,32,0.88))',   slot: 'rgba(7,24,44,0.84)',   emblem: '🐋', zh: '深海星渊 · 潮汐圣堂',   en: 'Abyssal Tide Cathedral' },
    minimax_conch:    { bg: '../assets/dd_eq_bg/eq_bg_minimax_coral.webp',    accent: '#5eead4', border: '#0d9488', glow: 'rgba(45,212,191,0.48)',  header: 'linear-gradient(180deg, rgba(10,46,48,0.92), rgba(6,26,28,0.94))',   panel: 'linear-gradient(180deg, rgba(8,36,38,0.78), rgba(5,20,24,0.88))',   slot: 'rgba(7,30,34,0.84)',   emblem: '🐚', zh: '珊瑚海螺秘境 · 潮音回廊', en: 'Coral Echo Sanctuary' },
    kimi_moon:        { bg: '../assets/dd_eq_bg/eq_bg_kimi_moon.webp',        accent: '#d8b4fe', border: '#9333ea', glow: 'rgba(192,132,252,0.48)', header: 'linear-gradient(180deg, rgba(42,20,72,0.92), rgba(22,12,42,0.94))',  panel: 'linear-gradient(180deg, rgba(32,16,58,0.78), rgba(16,9,32,0.88))',  slot: 'rgba(26,14,48,0.84)',  emblem: '🌙', zh: '银月观星台 · 秘法回廊', en: 'Silver Moon Observatory' },
    qwen_summon:      { bg: '../assets/dd_eq_bg/eq_bg_qwen_astral.webp',      accent: '#a5b4fc', border: '#4f46e5', glow: 'rgba(129,140,248,0.48)', header: 'linear-gradient(180deg, rgba(24,26,76,0.92), rgba(14,14,46,0.94))',  panel: 'linear-gradient(180deg, rgba(18,20,60,0.78), rgba(10,12,36,0.88))', slot: 'rgba(16,18,50,0.84)',  emblem: '🛸', zh: '星穹蜂巢尖塔 · 矩阵星图', en: 'Astral Swarm Observatory' },
    gemini_cat:       { bg: '../assets/dd_eq_bg/eq_bg_gemini_prism.webp',     accent: '#f9a8d4', border: '#db2777', glow: 'rgba(244,114,182,0.48)', header: 'linear-gradient(180deg, rgba(58,18,56,0.92), rgba(30,10,34,0.94))',  panel: 'linear-gradient(180deg, rgba(44,14,44,0.78), rgba(22,8,26,0.88))',  slot: 'rgba(36,12,38,0.84)',  emblem: '🔮', zh: '双子星棱殿 · 幻彩镜台', en: 'Twin-Star Prism Dais' },
    grok_vamp:        { bg: '../assets/dd_eq_bg/eq_bg_grok_vamp.webp',   accent: '#fda4af', border: '#be123c', glow: 'rgba(244,63,94,0.50)',   header: 'linear-gradient(180deg, rgba(56,12,24,0.92), rgba(28,7,14,0.94))',   panel: 'linear-gradient(180deg, rgba(42,10,18,0.78), rgba(20,5,10,0.88))',  slot: 'rgba(34,8,16,0.84)',   emblem: '🦇', zh: '猩红古堡 · 永夜血厅',   en: 'Crimson Manor Hall' },
    mimo_jester:      { bg: '../assets/dd_eq_bg/eq_bg_mimo_theater.webp',     accent: '#fb7185', border: '#9f1239', glow: 'rgba(251,113,133,0.50)', header: 'linear-gradient(180deg, rgba(52,14,32,0.92), rgba(26,8,18,0.94))',   panel: 'linear-gradient(180deg, rgba(38,10,24,0.78), rgba(18,6,14,0.88))',  slot: 'rgba(32,9,20,0.84)',   emblem: '🎭', zh: '天鹅绒暗夜剧场 · 绯红帷幕', en: 'Nocturne Velvet Stage' },
    llama_alpaca:     { bg: '../assets/dd_eq_bg/eq_bg_llama_meadow.webp',     accent: '#bef264', border: '#65a30d', glow: 'rgba(163,230,53,0.46)',  header: 'linear-gradient(180deg, rgba(28,48,14,0.92), rgba(16,28,8,0.94))',   panel: 'linear-gradient(180deg, rgba(22,36,12,0.78), rgba(12,20,7,0.88))',  slot: 'rgba(18,30,10,0.84)',  emblem: '🦙', zh: '卢恩星光草原 · 游侠牧场', en: 'Starlit Runic Meadow' },
    glm_fox:          { bg: '../assets/dd_eq_bg/eq_bg_glm_lantern.webp',      accent: '#fdba74', border: '#c2410c', glow: 'rgba(251,146,60,0.48)',  header: 'linear-gradient(180deg, rgba(64,28,14,0.92), rgba(34,14,8,0.94))',   panel: 'linear-gradient(180deg, rgba(48,20,10,0.78), rgba(24,10,6,0.88))',  slot: 'rgba(38,16,9,0.84)',   emblem: '🦊', zh: '朱灯狐影竹院 · 幽火回廊', en: 'Foxfire Lantern Courtyard' },
    mistral_baguette: { bg: '../assets/dd_eq_bg/eq_bg_mistral_baguette.webp',  accent: '#fef08a', border: '#a16207', glow: 'rgba(250,204,21,0.48)',  header: 'linear-gradient(180deg, rgba(54,38,14,0.92), rgba(28,20,8,0.94))',   panel: 'linear-gradient(180deg, rgba(40,28,11,0.78), rgba(20,14,6,0.88))',  slot: 'rgba(34,24,10,0.84)',  emblem: '🥖', zh: '鎏金骑士庭院 · 烘炉圣堂', en: 'Gilded Hearth Courtyard' }
  };

  function applyHeroEquipTheme(hero) {
    const view = document.getElementById('equipScreenView');
    if (!view || !hero) return;
    const th = HERO_EQUIP_THEMES[hero.id] || HERO_EQUIP_THEMES.gpt_dragon;
    view.dataset.heroTheme = hero.id;
    view.style.setProperty('--eq-accent', th.accent);
    view.style.setProperty('--eq-border', th.border);
    view.style.setProperty('--eq-glow', th.glow);
    view.style.setProperty('--eq-header-bg', th.header);
    view.style.setProperty('--eq-panel-bg', th.panel);
    view.style.setProperty('--eq-slot-bg', th.slot);
    view.style.setProperty('--eq-bg-img', `url('${new URL(th.bg, location.href).href}')`);
    return th;
  }

  function renderEquipScreen() {
    if (window._pdDemoAllTimer) { clearInterval(window._pdDemoAllTimer); window._pdDemoAllTimer = null; }
    if (window._pdDemoSingleTimer) { clearTimeout(window._pdDemoSingleTimer); window._pdDemoSingleTimer = null; }
    const hero = G.roster.find(h => h.uid === eqSelectedHeroUid) || G.roster[0];
    if (!hero) {
      const tabsEl = document.getElementById('eqHeroTabs');
      const titleEl = document.getElementById('pdHeroTitle');
      const lvEl = document.getElementById('pdHeroLvText');
      if (tabsEl) tabsEl.innerHTML = `<div class="eq-empty-roster-bar" style="display:flex;align-items:center;gap:10px;padding:4px 8px;color:#fde68a;font-size:12px;font-weight:700;"><span>⚠️ ${isEn() ? 'No living heroes in roster — recruit at Stagecoach first.' : '当前名册暂无存活英雄，请先前往驿站招募英雄后再整备装备。'}</span><button class="q-btn q-btn-gold" id="btnEqGoStagecoach" style="padding:3px 10px;font-size:11.5px;">🏛️ ${isEn() ? 'Go Recruit' : '前往驿站招募'}</button></div>`;
      if (titleEl) titleEl.textContent = isEn() ? 'No Active Hero' : '暂无存活英雄';
      if (lvEl) lvEl.textContent = isEn() ? 'Recruit heroes at Stagecoach to equip gear' : '请先前往城镇驿站招募英雄';
      const goBtn = document.getElementById('btnEqGoStagecoach');
      if (goBtn) goBtn.onclick = () => { const cb = document.getElementById('btnCloseEquipScreen'); if (cb) cb.click(); const tb = document.getElementById('tabStagecoach'); if (tb) tb.click(); };
      return;
    }
    ensureHeroRpgFields(hero);
    document.getElementById('eqScreenGold').textContent = G.gold;
    document.getElementById('eqScreenOre').textContent = G.forgeOre || 0;
    const eqHlEl = document.getElementById('eqScreenHeirlooms'); if (eqHlEl) eqHlEl.textContent = G.heirlooms || 0;
    const eqBrEl = document.getElementById('eqScreenBossRelics'); if (eqBrEl) eqBrEl.textContent = G.bossRelics || 0;

    document.getElementById('eqHeroTabs').innerHTML = G.roster.map(h => {
      ensureHeroRpgFields(h);
      const eqCnt = Object.values(h.equipment).filter(Boolean).length;
      return `<button class="eq-hero-pill ${h.uid === hero.uid ? 'active' : ''}" data-eq-hero="${h.uid}">
        <img src="${escapeHtml(h.sprite)}" alt="${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}">
        <span>${escapeHtml(isEn() ? (h.en_name || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].en_name) || h.zh_name) : h.zh_name)} <small style="opacity:.85">Lv.${h.level} (${eqCnt}/10)</small></span>
      </button>`;
    }).join('');
    document.getElementById('eqHeroTabs').querySelectorAll('[data-eq-hero]').forEach(b => {
      b.onclick = () => { eqSelectedHeroUid = b.dataset.eqHero; renderEquipScreen(); };
    });

    const b = computeEquipmentBonuses(hero.equipment, hero.enhanceMap);
    const res = getHeroResistances(hero);
    const maxHpTotal = getHeroMaxHp(hero);
    const spdTotal = getHeroEffectiveSpd(hero);
    const pmEq = (window.DDSystems && DDSystems.computeHeroProgressionMods) ? DDSystems.computeHeroProgressionMods(hero) : {};
    const _ekEq = (window.DDSkillEvolution && DDSkillEvolution.resolveHeroKit) ? (DDSkillEvolution.resolveHeroKit(hero).mods || {}) : {};
    const protTotal = Math.min(60, Math.round((hero.stats.prot || 0) + b.prot + (pmEq.prot || 0) + (_ekEq.prot || 0)));
    const rawDodge = (hero.stats.dodge || 10) + b.dodge + (pmEq.dodge || 0) + (_ekEq.dodge || 0) + Math.floor(hero.level * 1.5);
    const dodgeTotal = rawDodge <= 45 ? Math.round(rawDodge) : Math.min(72, Math.round(45 + (rawDodge - 45) * 0.5));
    const rawCrit = Math.round((hero.stats.critMod || 0) + hero.level + b.crit + (pmEq.crit || 0) + (_ekEq.crit || 0));
    const critTotal = rawCrit <= 35 ? rawCrit : Math.min(65, Math.round(35 + (rawCrit - 35) * 0.5));
    const accTotal = (b.acc || 0) + (pmEq.acc || 0) + (_ekEq.acc || 0) + hero.level * 3;
    const critDmgTotal = Math.min(260, Math.round((hero.stats.critDmg || 150) + (b.critDmg || 0) + (_ekEq.critDmg || 0)));
    const armorPenTotal = Math.min(65, Math.round((hero.stats.armorPen || 0) + (b.armorPen || 0) + (_ekEq.armorPen || 0)));
    const statusPotTotal = Math.min(120, Math.round((hero.stats.statusPotency || 0) + (b.statusPotency || 0) + (_ekEq.statusPotency || 0)));
    const procRateTotal = Math.min(45, Math.round((hero.stats.procRate || 0) + (b.procRate || 0) + (_ekEq.procRate || 0)));
    const skillHasteTotal = Math.min(40, Math.round((hero.stats.skillHaste || 0) + (b.skillHaste || 0) + (_ekEq.skillHaste || 0)));
    const needExp = expNeededForLevel(hero.level);
    const en = isEn();

    document.getElementById('btnCloseEquipScreen').textContent = en ? '↩ Back' : '↩ 返回';
    const eqTh = applyHeroEquipTheme(hero);
    document.getElementById('eqTitleMain').textContent = en
      ? `${eqTh ? eqTh.emblem : '⚒️'} ${hero.en_name || hero.zh_name} · ${eqTh ? eqTh.en : '10-Slot Gear Forge'}`
      : `${eqTh ? eqTh.emblem : '⚒️'} ${hero.zh_name} · ${eqTh ? eqTh.zh : '10 格全身装备打造殿堂'}`;
    document.getElementById('eqSubDesc').textContent = en ? 'Weapons (L/R) · Hat · Clothes · Pants · Shoes · Bracer · 3 Accessories (L/R/Curio) · +0→+5 Forge' : '左右手武器 · 帽子 · 衣服 · 裤子 · 鞋子 · 护腕 · 三饰品(左/右/奇物护符) · +0→+5 锻造强化与分解';
    document.getElementById('btnEqAutoWear').textContent = en ? '⚡ Auto-Equip 10/10' : '⚡ 一键穿满10格';
    document.getElementById('btnEqUnequipAll').textContent = en ? '🧹 Unequip All' : '🧹 全部卸下';
    const pdImgEl = document.getElementById('pdHeroImg');
    const pdChibiWrap = document.getElementById('pdHeroChibiWrap');
    const btnChibi = document.getElementById('btnPdModeChibi');
    const btnPort = document.getElementById('btnPdModePortrait');
    if (typeof window._pdPreviewMode === 'undefined') window._pdPreviewMode = 'chibi';
    const hasChibiSvg = Boolean(window.DDChibiSvg && typeof DDChibiSvg.renderHeroSvg === 'function');
    const useChibi = hasChibiSvg && window._pdPreviewMode === 'chibi' && !hero.isDegraded;
    if (pdImgEl) {
      if (hero.sprite) {
        if (pdImgEl.getAttribute('src') !== hero.sprite) pdImgEl.src = hero.sprite;
        pdImgEl.classList.toggle('hidden', useChibi);
      } else {
        pdImgEl.removeAttribute('src');
        pdImgEl.classList.add('hidden');
      }
    }
    if (pdChibiWrap) {
      pdChibiWrap.classList.toggle('hidden', !useChibi);
      if (useChibi) {
        pdChibiWrap.innerHTML = DDChibiSvg.renderHeroSvg(hero);
      }
    }
    if (btnChibi && btnPort) {
      btnChibi.classList.toggle('active', useChibi);
      btnPort.classList.toggle('active', !useChibi);
      btnChibi.onclick = () => { window._pdPreviewMode = 'chibi'; renderEquipScreen(); };
      btnPort.onclick = () => { window._pdPreviewMode = 'portrait'; renderEquipScreen(); };
    }

    const _heroDef = (DD_HERO_BY_ID && DD_HERO_BY_ID[hero.id]) || {};
    const _heroName = en ? (hero.en_name || _heroDef.en_name || hero.zh_name) : hero.zh_name;
    const _heroClass = en ? (hero.classEn || _heroDef.classEn || hero.classZh) : hero.classZh;
    document.getElementById('pdHeroTitle').textContent = `${_heroName} · ${hero.isDegraded ? (en ? '⚠️Degraded SD' : '⚠️降智SD工作服') : _heroClass}`;
    document.getElementById('pdHeroLvText').textContent = hero.level >= 6
      ? (en ? `${getResolveTitle(6)} · MAX · Skill Lv.${hero.skillLv}/5` : `${getResolveTitle(6)}（满级） · 技能 Lv.${hero.skillLv}/5`)
      : (en ? `${getResolveTitle(hero.level)} · Skill Lv.${hero.skillLv}/5 · EXP ${hero.exp}/${needExp}` : `${getResolveTitle(hero.level)} · 技能阶位 Lv.${hero.skillLv}/5 · 决心经验 ${hero.exp}/${needExp}`);
    document.getElementById('pdHeroExpFill').style.width = hero.level >= 6 ? '100%' : `${Math.min(100, Math.round((hero.exp / needExp) * 100))}%`;

    document.getElementById('pdHeroStatGrid').innerHTML = en ? `
      <div class="pd-stat-cell st-hp">MAX HP<b>${maxHpTotal}</b></div>
      <div class="pd-stat-cell st-dmg">DMG<b>${getHeroDmgRange(hero)}</b></div>
      <div class="pd-stat-cell st-acc">ACC<b>+${accTotal}</b></div>
      <div class="pd-stat-cell st-crit" title="Raw ${rawCrit}% (soft 35% / cap 65%)">CRIT<b>${critTotal}%</b></div>
      <div class="pd-stat-cell st-dod" title="Raw ${Math.round(rawDodge)} (soft 45 / cap 72)">DODGE<b>${dodgeTotal}</b></div>
      <div class="pd-stat-cell st-prot">PROT<b>${protTotal}%</b></div>
      <div class="pd-stat-cell st-spd">SPD<b>${spdTotal}</b></div>
      <div class="pd-stat-cell st-vir">VIRTUE<b>${res.virtue}%</b></div>
      <div class="pd-stat-cell st-crit">CRIT DMG<b>${critDmgTotal}%</b></div>
      <div class="pd-stat-cell st-dmg">ARMOR PEN<b>${armorPenTotal}%</b></div>
      <div class="pd-stat-cell st-acc">POTENCY<b>+${statusPotTotal}%</b></div>
      <div class="pd-stat-cell st-vir">PROC<b>+${procRateTotal}%</b></div>
      <div class="pd-stat-cell st-spd">HASTE<b>${skillHasteTotal}%</b></div>` : `
      <div class="pd-stat-cell st-hp">生命上限<b>${maxHpTotal}</b></div>
      <div class="pd-stat-cell st-dmg">伤害区间<b>${getHeroDmgRange(hero)}</b></div>
      <div class="pd-stat-cell st-acc">精准修正<b>+${accTotal}</b></div>
      <div class="pd-stat-cell st-crit" title="原始 ${rawCrit}%（35%软上限 / 65%硬上限）">暴击率<b>${critTotal}%</b></div>
      <div class="pd-stat-cell st-dod" title="原始 ${Math.round(rawDodge)}（45软上限 / 72硬上限）">闪避<b>${dodgeTotal}</b></div>
      <div class="pd-stat-cell st-prot">护甲减伤<b>${protTotal}%</b></div>
      <div class="pd-stat-cell st-spd">速度<b>${spdTotal}</b></div>
      <div class="pd-stat-cell st-vir">美德率<b>${res.virtue}%</b></div>
      <div class="pd-stat-cell st-crit">暴击伤害<b>${critDmgTotal}%</b></div>
      <div class="pd-stat-cell st-dmg">护甲穿透<b>${armorPenTotal}%</b></div>
      <div class="pd-stat-cell st-acc">异常效能<b>+${statusPotTotal}%</b></div>
      <div class="pd-stat-cell st-vir">触发率<b>+${procRateTotal}%</b></div>
      <div class="pd-stat-cell st-spd">技能极速<b>${skillHasteTotal}%</b></div>`;

    document.getElementById('pdHeroResGrid').innerHTML = en ? `
      <div class="pd-res-cell">Stun<b>${res.stun}%</b></div>
      <div class="pd-res-cell">Blight<b>${res.blight}%</b></div>
      <div class="pd-res-cell">Bleed<b>${res.bleed}%</b></div>
      <div class="pd-res-cell">Burn<b>${res.burn}%</b></div>
      <div class="pd-res-cell">Debuff<b>${res.debuff}%</b></div>
      <div class="pd-res-cell">Move<b>${res.move}%</b></div>
      <div class="pd-res-cell db">Deathblow<b>${res.deathblow}%</b></div>` : `
      <div class="pd-res-cell">眩晕<b>${res.stun}%</b></div>
      <div class="pd-res-cell">瘟疫<b>${res.blight}%</b></div>
      <div class="pd-res-cell">流血<b>${res.bleed}%</b></div>
      <div class="pd-res-cell">灼烧<b>${res.burn}%</b></div>
      <div class="pd-res-cell">减益<b>${res.debuff}%</b></div>
      <div class="pd-res-cell">位移<b>${res.move}%</b></div>
      <div class="pd-res-cell db">死门<b>${res.deathblow}%</b></div>`;

    const selSlotObj = eqSelectedSlotId ? DD_SLOT_BY_ID[eqSelectedSlotId] : null;
    const selEqId = eqSelectedSlotId ? hero.equipment[eqSelectedSlotId] : null;
    const selIt = selEqId ? DD_EQUIP_BY_ID[selEqId] : null;
    const selEnh = (selIt && selIt.isCrafted) ? Math.min(5, Math.max(0, Number(selIt.enhanceLv != null ? selIt.enhanceLv : (hero.enhanceMap[selIt.id] || 0)))) : 0;
    const inDungeonEq = (eqReturnView === 'dungeon');
    const slotTitleEl = document.getElementById('pdForgeSlotTitle');
    const msHint = document.getElementById('pdForgeMilestoneHint');
    const btnJumpBs = document.getElementById('btnJumpBlacksmith');
    if (slotTitleEl) {
      const _slotLbl = selSlotObj ? (en ? (selSlotObj.en || selSlotObj.zh) : selSlotObj.zh) : '';
      if (selSlotObj && selIt) {
        const _selItName = en ? (selIt.nameEn || selIt.en_name || selIt.name) : selIt.name;
        slotTitleEl.textContent = en
          ? (selIt.isCrafted ? `⚒️ Selected [${_slotLbl}] ${_selItName} (+${selEnh})` : `💀 Selected [${_slotLbl}] ${_selItName} (Drop · Equip or Enhance Mat)`)
          : (selIt.isCrafted ? `⚒️ 已选【${selSlotObj.zh}】${selIt.name}（+${selEnh}）` : `💀 已选【${selSlotObj.zh}】${selIt.name}（怪物掉落 · 仅可穿戴或作强化素材）`);
      } else if (selSlotObj) {
        const hTh = (typeof DD_HERO_SLOT_THEMES !== 'undefined' && DD_HERO_SLOT_THEMES[hero.id]) ? DD_HERO_SLOT_THEMES[hero.id].styleZh : '角色专属';
        slotTitleEl.textContent = en
          ? `🧩 Selected [${_slotLbl}] Empty Slot — Equip from Vault or Forge at Blacksmith`
          : `🧩 已选【${selSlotObj.zh}】空槽位（${hTh}）— 可从右侧穿戴，或前往铁匠铺定向锻造`;
      } else {
        slotTitleEl.textContent = en ? '⚒️ Forge, Enhance & Locked Reforge are in [Blacksmith Workbench]' : '⚒️ 装备打造、强化与词条锁洗已集中至【铁匠铺工坊】';
      }
    }
    if (msHint) {
      const routeReadiness = (window.DDSanctuaryUX && typeof window.DDSanctuaryUX.computeThreeRouteReadiness === 'function') ? window.DDSanctuaryUX.computeThreeRouteReadiness(hero) : null;
      const routeStrip = routeReadiness ? `<div id="pdThreeRouteBar" style="margin-top:4px;font-size:10.5px;color:#cbd5e1;display:flex;flex-wrap:wrap;gap:6px;align-items:center;"><span style="color:#f5c542;font-weight:700;">${en ? '🧭 3-Route Readiness' : '🧭 三路线成型'}</span><span class="eq-rune-badge" style="border-color:${routeReadiness.recommendedRoute==='pure_set'?'#f5c542':'#475569'};">${en ? 'Pure Set' : '纯套装'} ${routeReadiness.routes.pure_set}%</span><span class="eq-rune-badge" style="border-color:${routeReadiness.recommendedRoute==='hybrid'?'#22d3ee':'#475569'};">${en ? 'Hybrid Cap' : '混搭天花板'} ${routeReadiness.routes.hybrid}%</span><span class="eq-rune-badge" style="border-color:${routeReadiness.recommendedRoute==='rainbow_mythic'?'#f472b6':'#475569'};">${en ? 'Multi-Region Mythic' : '多区神话'} ${routeReadiness.routes.rainbow_mythic}%</span>${en ? '' : `<span style="color:#94a3b8;">${escapeHtml(routeReadiness.tipZh)}</span>`}</div>` : '';
      if (selIt && selIt.isCrafted) {
        const msDesc = (typeof getEnhanceMilestoneDesc === 'function') ? getEnhanceMilestoneDesc(selIt.slot, selEnh) : '';
        msHint.innerHTML = (msDesc && !en ? `🌟 <b>里程碑：</b>${msDesc}` : (en ? '💡 Enhance to +3 / +5 at Blacksmith for Temper Resonance & Masterwork.' : '💡 前往铁匠铺强化至 +3 / +5 解锁淬火共鸣与宗师淬炼')) + routeStrip;
      } else {
        msHint.innerHTML = (en ? '💡 Blacksmith Workbench: Targeted Set/Relic Forge · +1~+5 Enhance · Locked Reforge.' : '💡 铁匠铺工坊支持：定向套装/职业圣物锻造 · +1~+5淬炼 · 词条锁洗重铸。') + routeStrip;
      }
    }
    if (btnJumpBs) {
      btnJumpBs.disabled = inDungeonEq;
      btnJumpBs.textContent = en ? (inDungeonEq ? '🏰 Return to Town for Forge' : `⚒️ Forge [${selSlotObj ? (selSlotObj.en || selSlotObj.zh) : 'Gear'}]`) : (inDungeonEq ? '🏰 需回城前往铁匠铺' : `⚒️ 去铁匠铺改造【${selSlotObj ? selSlotObj.zh : '装备'}】`);
      btnJumpBs.onclick = () => {
        if (inDungeonEq) return;
        window._bsSelectedHeroUid = hero.uid;
        window._bsSelectedSlotId = eqSelectedSlotId || 'weapon_l';
        closeEquipScreen();
        showHamlet('secBlacksmith');
      };
    }

    // Aligned L/R Weapons on Row 2 + Amulet (acc_c) elevated to Row 1!
    const leftIds = ['hat', 'weapon_l', 'clothes', 'pants', 'acc_l'];
    const rightIds = ['acc_c', 'weapon_r', 'bracer', 'shoes', 'acc_r'];
    function renderSlotBox(sid) {
      const sl = DD_SLOT_BY_ID[sid];
      const eqId = hero.equipment[sid];
      const it = eqId ? DD_EQUIP_BY_ID[eqId] : null;
      const enh = (it && it.isCrafted) ? Math.min(5, Math.max(0, Number(it.enhanceLv != null ? it.enhanceLv : (hero.enhanceMap[it.id] || 0)))) : 0;
      const isSel = eqSelectedSlotId === sid;
      const rCls = it ? `r-${it.rarity || 'common'}` : '';
      const traitDisp = it ? (en ? (it.traitEn || it.traitZh || '') : (it.traitZh || '')) : '';
      const traitTag = traitDisp ? `<span class="eq-rune-badge" style="background:#164e63;border-color:#22d3ee;color:#cffafe;">★${escapeHtml(traitDisp)}</span> ` : '';
      const slLabel = en ? (sl.en || sl.zh) : sl.zh;
      const itDispName = it ? (en ? (it.nameEn || it.en_name || it.name) : it.name) : '';
      const itSetDisp = it ? (en ? (it.setEn || it.setZh || '') : (it.setZh || '')) : '';
      const itInfusedDisp = it && it.infusedSetZh ? (en ? (it.infusedSetEn || it.infusedSetZh) : it.infusedSetZh) : '';
      const impTipObj = (it && it.implicitId && window.DDCombatTooltip && window.DDCombatTooltip.resolveBossImplicitTooltip) ? window.DDCombatTooltip.resolveBossImplicitTooltip(it) : null;
      const impTipTxt = impTipObj ? (en ? (impTipObj.descEn || impTipObj.descZh || '') : (impTipObj.descZh || '')) : '';
      const emptySub = (sid === 'acc_c' && typeof DD_CLASS_RELIC_BY_HERO !== 'undefined' && DD_CLASS_RELIC_BY_HERO[hero.id])
        ? (en ? `👑 ${escapeHtml(hero.en_name || DD_CLASS_RELIC_BY_HERO[hero.id].en || DD_CLASS_RELIC_BY_HERO[hero.id].zh)} Relic Slot` : `👑 ${DD_CLASS_RELIC_BY_HERO[hero.id].zh}圣物位`)
        : escapeHtml(en ? (sl.hintEn || sl.en || sl.hint || '') : (sl.hint || ''));
      const slotSubHtml = it
        ? (it.isCrafted
            ? `${it.isClassRelic ? `<span class="eq-class-relic-badge" data-set-id="${it.setId || ''}">${en ? '👑 Relic' : '👑圣物'}</span>` : `<span class="eq-crafted-badge" data-set-id="${it.setId || ''}">${en ? 'Forged' : 'Q版镇锻'}</span>`} ${traitTag}${escapeHtml(itSetDisp)}${itInfusedDisp ? ` <span class="eq-infuse-badge" data-set-id="${it.infusedSetId || ''}">🔮${escapeHtml(itInfusedDisp)}</span>` : ''}`
            : `<span class="eq-drop-badge">${en ? 'Drop' : '怪物掉落'}</span>${it.rollQualityPct != null ? ` <span class="eq-rune-badge" style="border-color:#f5c542;color:#fde68a;">🎲${it.rollQualityPct}%</span>` : ''}${it.implicitId ? ` <span class="eq-rune-badge" style="border-color:#c084fc;color:#e9d5ff;" title="${escapeHtml(impTipTxt)}">${en ? '👑 Implicit' : '👑基底'}</span>` : ''} ${itInfusedDisp ? `<span class="eq-infuse-badge" data-set-id="${it.infusedSetId || ''}">🔮${escapeHtml(itInfusedDisp)}</span>` : (itSetDisp ? `<span class="eq-crafted-badge" data-set-id="${it.setId || ''}">🎁${escapeHtml(itSetDisp)}</span>` : (en ? 'No Set' : '无套装'))}`)
        : emptySub;
      return `
        <div class="pd-slot ${it ? 'filled ' + rCls : ''} ${enh > 0 ? 'enh-tier-' + enh : ''} ${isSel ? 'selected-slot' : ''}" data-pd-slot="${sid}">
          <img class="pd-slot-ico ${it ? '' : 'placeholder'}" src="${it ? it.icon : (typeof getHeroSlotPlaceholder === 'function' ? getHeroSlotPlaceholder(hero.id, sid) : resolveSlotIcon(sl.icon))}" alt="${escapeHtml(slLabel)}">
          <div class="pd-slot-info">
            <div class="pd-slot-label">${escapeHtml(slLabel)}</div>
            <div class="pd-slot-name">${it ? escapeHtml(itDispName) : (en ? '(Empty)' : '（空槽位）')}</div>
            <div class="pd-slot-sub">${slotSubHtml}</div>
          </div>
          ${it ? `<button class="pd-unequip" data-pd-unequip="${sid}" title="${en ? 'Unequip' : '卸下'}" aria-label="Unequip"><svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>` : ''}
          ${(it && it.isCrafted && enh > 0) ? `<span class="pd-slot-enh">+${enh}</span>` : ''}${typeof renderLowDurabilityBadge === 'function' ? renderLowDurabilityBadge(it) : ''}
        </div>`;
    }
    document.getElementById('pdLeftSlots').innerHTML = leftIds.map(renderSlotBox).join('');
    document.getElementById('pdRightSlots').innerHTML = rightIds.map(renderSlotBox).join('');

    document.querySelectorAll('[data-pd-slot]').forEach(el => {
      el.onclick = (e) => {
        if (e.target && ((e.target.dataset && e.target.dataset.pdUnequip) || (e.target.closest && e.target.closest('[data-set-id]')))) return;
        const sid = el.dataset.pdSlot;
        eqSelectedSlotId = sid;
        eqCatFilter = DD_SLOT_BY_ID[sid].category; saveSessionEquipFilters({ cat: eqCatFilter });
        renderEquipScreen();
      };
    });
    document.querySelectorAll('[data-pd-unequip]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const sid = btn.dataset.pdUnequip;
        if (hero.equipment[sid]) { G.vault.push(hero.equipment[sid]); hero.equipment[sid] = null; clampHeroHp(hero); if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('ui_click'); }
        persist(); renderEquipScreen();
      };
    });

    document.getElementById('pdActiveSets').innerHTML = b.activeSets.length
      ? b.activeSets.map(s => {
          const maxTier = Math.max.apply(null, (s.tiers && s.tiers.length) ? s.tiers : [2]);
          const tierCls = s.isClassSet ? 'tier-gold' : (maxTier >= 6 ? 'tier-gold' : (maxTier >= 4 ? 'tier-silver' : 'tier-bronze'));
          const tierLbl = s.isClassSet ? (en ? 'RELIC 2p' : '圣物2件') : (maxTier >= 6 ? (en ? 'GOLD 6p' : '辉金6件') : (maxTier >= 4 ? (en ? 'SILVER 4p' : '秘银4件') : (en ? 'BRONZE 2p' : '古铜2件')));
          const sName = escapeHtml(en ? (s.en || s.zh) : s.zh);
          const sDesc = escapeHtml(en ? (s.descEn || s.desc || '') : (s.desc || ''));
          return `<div class="dd-set-tier-row"><span class="dd-set-tier-badge ${tierCls}">${s.isClassSet ? '👑' : '◆'} ${sName} · ${tierLbl} (${s.count}p)</span> <span class="dd-set-tier-desc">${sDesc}</span></div>`;
        }).join('')
      : (en ? 'No active sets (Region drops & forged gear activate 2/4/6pc bonuses; Class Relics activate 2pc)' : '尚未激活套装（区域掉落与镇锻装共享 2 / 4 / 6 件套激活；职业圣物 2 件激活专属质变）');

    const skillStripEl = document.getElementById('pdHeroSkillStrip');
    if (skillStripEl) {
      const evoKit = (window.DDSkillEvolution && DDSkillEvolution.resolveHeroKit) ? DDSkillEvolution.resolveHeroKit(hero) : null;
      const skillsToShow = (evoKit && evoKit.skills && evoKit.skills.length) ? evoKit.skills : (hero.skills || []);
      const evoStage = evoKit ? evoKit.stage : 0;
      const evoSpec = evoKit ? evoKit.spec : null;
      const evoPassive = evoKit ? evoKit.passive : null;
      const nextReq = evoStage === 0 ? 6 : 14;
      const counts = hero.skillUseCounts || {};
      const fpObj = (DD_HERO_BY_ID[hero.id] && DD_HERO_BY_ID[hero.id].fixedPassive) || hero.fixedPassive || null;
      const _pdEn = isEn();
      const pdQuirkChips = window.DDSystems ? [
        ...(hero.posQuirks || []).map(q => {
          const def = DDSystems.DD_QUIRK_BY_ID[q.id];
          return def ? `<span class="prog-pill prog-pos">${q.locked ? '🔒' : '★'}${escapeHtml(_pdEn ? (def.en || def.zh) : def.zh)}<span class="trait-pill-desc">(${escapeHtml(_pdEn ? (def.descEn || def.desc) : def.desc)})</span></span>` : '';
        }),
        ...(hero.negQuirks || []).map(q => {
          const def = DDSystems.DD_QUIRK_BY_ID[typeof q === 'string' ? q : q.id];
          return def ? `<span class="prog-pill prog-neg"><svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ${escapeHtml(_pdEn ? (def.en || def.zh) : def.zh)}<span class="trait-pill-desc">(${escapeHtml(_pdEn ? (def.descEn || def.desc) : def.desc)})</span></span>` : '';
        }),
        ...(hero.diseases || []).map(d => {
          const def = DDSystems.DD_QUIRK_BY_ID[typeof d === 'string' ? d : d.id];
          return def ? `<span class="prog-pill prog-dis">☣️${escapeHtml(_pdEn ? (def.en || def.zh) : def.zh)}<span class="trait-pill-desc">(${escapeHtml(_pdEn ? (def.descEn || def.desc) : def.desc)})</span></span>` : '';
        }),
      ].filter(Boolean).join('') : '';
      skillStripEl.innerHTML = `
        <div class="pd-skill-strip-head">
          <div style="font-size:12px;font-weight:900;color:var(--gold-hi);">
            ⚔️ ${_pdEn ? 'Active Skill Kit' : '当前流派技能组'} ${evoSpec ? `<span class="eq-class-relic-badge" style="margin-left:4px;">${_pdEn ? (evoSpec.stage === 2 ? 'Stage 2 Master' : 'Stage 1 Path') : (evoSpec.stage === 2 ? '二阶终极' : '一阶流派')} · ${escapeHtml(_pdEn ? (evoSpec.en || evoSpec.zh) : evoSpec.zh)}</span>` : (_pdEn ? '<span style="color:#a89ec9;font-weight:600;font-size:11px;">(Base Form · Cast skills in combat to unlock Stage 2 paths at the Guild)</span>' : '<span style="color:#a89ec9;font-weight:600;font-size:11px;">（基础形态 · 战斗施放技能累积熟练度后可于冒险者工会二阶进阶）</span>')}
          </div>
          ${evoKit && evoKit.kitSummary ? `<div style="font-size:10.5px;color:#fde68a;font-weight:700;">🔄 ${escapeHtml(_pdEn ? (evoKit.kitSummaryEn || evoKit.kitSummary) : evoKit.kitSummary)}</div>` : ''}
        </div>
        <div class="trait-inline-box" style="margin-bottom:8px;">
          ${fpObj ? `<div class="trait-fixed-line">🌟 <b>${_pdEn ? `Innate Passive [${escapeHtml(fpObj.en_name || fpObj.name)}]` : `原生被动【${escapeHtml(fpObj.name)}】`}</b>${_pdEn ? ': ' : '：'}${_pdEn ? escapeHtml(fpObj.en_desc || fpObj.desc) : formatSkillDescHtml(fpObj.desc)}</div>` : ''}
          ${evoPassive ? `<div class="trait-passive-line">✨ <b>${_pdEn ? `Path Passive [${escapeHtml(evoPassive.en || evoPassive.zh)}]` : `流派被动【${escapeHtml(evoPassive.zh)}】`}</b>${_pdEn ? ': ' : '：'}${_pdEn ? escapeHtml(evoPassive.descEn || evoPassive.desc) : formatSkillDescHtml(evoPassive.desc)}</div>` : ''}
          ${pdQuirkChips ? `<div class="trait-inline-row">${pdQuirkChips}</div>` : `<div style="font-size:10.5px;color:#a89ec9;">${_pdEn ? 'No quirks or diseases' : '当前无怪癖/疾病'}</div>`}
        </div>
        <div class="pd-skill-cards">
          ${skillsToShow.map((sk, idx) => {
            const baseId = sk.baseId || sk.id;
            const tplH = DD_HERO_BY_ID[hero.id];
            const tplS = tplH && Array.isArray(tplH.skills) ? tplH.skills.find(x => x && x.id === baseId) : null;
            const skTitle = _pdEn ? (sk.en_name || (tplS && tplS.en_name) || sk.name) : sk.name;
            const skDesc = _pdEn ? (sk.en_desc || (tplS && tplS.en_desc) || sk.desc || '') : (sk.desc || '');
            const skIcoHtml = (window.DDSkillIcons && typeof window.DDSkillIcons.renderSkillIcon === 'function')
              ? window.DDSkillIcons.renderSkillIcon(baseId, hero, sk.icon, 22)
              : '';
            const uses = Number(counts[baseId] || 0);
            const pct = evoStage >= 2 ? 100 : Math.min(100, Math.round((uses / nextReq) * 100));
            const dmgTxt = (sk.dmgMax > 0) ? (_pdEn ? `DMG ${sk.dmgMin}-${sk.dmgMax}` : `伤害 ${sk.dmgMin}-${sk.dmgMax}`) : (sk.type === 'heal' ? (_pdEn ? 'Heal' : '治疗') : (_pdEn ? 'Support' : '辅助'));
            const ranksTxt = (_pdEn ? 'Pos ' : '站位 ') + (sk.fromRanks || [1,2,3,4]).join('/');
            const evoTags = Array.isArray(sk.evoChanges) && sk.evoChanges.length
              ? `<div class="pd-sk-evo-tags">${sk.evoChanges.map(c => `<span class="pd-sk-evo-tag">${escapeHtml(c)}</span>`).join('')}</div>`
              : '';
            const pdRoleCls = (window.DDGetSkillRoleClass ? window.DDGetSkillRoleClass(sk) : '');
            const pdPips = (window.DDRenderRankPips ? window.DDRenderRankPips(sk) : ranksTxt);
            return `<div class="pd-sk-card ${pdRoleCls} ${evoStage === 2 ? 'evo-s2' : (evoStage === 1 ? 'evo-s1' : '')}" data-pd-demo-idx="${idx}" title="${_pdEn ? 'Click to preview skill animation & VFX on stage' : '点击在上方展示台实时演示该技能动作与特效'}">
              <div class="pd-sk-top">
                <div class="pd-sk-name" style="display:inline-flex;align-items:center;gap:5px;" title="${escapeHtml(skTitle)}">${skIcoHtml}<span>${escapeHtml(skTitle)}</span></div>
                <span class="pd-sk-demo-pill"><svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" style="display:inline-block;vertical-align:-1px;margin-right:2px"><path d="M4 2.5L13.5 8 4 13.5V2.5z"/></svg>${_pdEn ? 'Demo' : '演示'}</span>
              </div>
              <div class="pd-sk-meta"><span style="display:inline-flex;align-items:center;gap:5px;"><b>${dmgTxt}</b> ${pdPips}</span><span style="color:#d8b268;">${evoStage >= 2 ? (_pdEn ? 'Max · ' + uses : '满阶 · ' + uses) : (_pdEn ? uses + '/' + nextReq : '熟练 ' + uses + '/' + nextReq)}</span></div>
              ${evoTags}
              <div class="pd-sk-desc" title="${escapeHtml(skDesc)}">${_pdEn ? escapeHtml(skDesc) : formatSkillDescHtml(skDesc)}</div>
              <div class="pd-sk-bar"><i style="width:${pct}%"></i></div>
            </div>`;
          }).join('')}
        </div>`;

      const playPdSkillDemo = (skIdx) => {
        const sk = skillsToShow[skIdx];
        if (!sk) return;
        if (window._pdDemoSingleTimer) { clearTimeout(window._pdDemoSingleTimer); window._pdDemoSingleTimer = null; }
        const wrap = document.getElementById('pdHeroChibiWrap');
        const vfxLayer = document.getElementById('pdDemoVfxLayer');
        const banner = document.getElementById('pdDemoBanner');
        const bName = document.getElementById('pdDemoBannerName');
        const bMeta = document.getElementById('pdDemoBannerMeta');
        if (window._pdPreviewMode !== 'chibi' && window.DDChibiSvg && !hero.isDegraded) {
          window._pdPreviewMode = 'chibi';
          if (pdImgEl) pdImgEl.classList.add('hidden');
          if (wrap) { wrap.classList.remove('hidden'); wrap.innerHTML = DDChibiSvg.renderHeroSvg(hero); }
          if (btnChibi && btnPort) { btnChibi.classList.add('active'); btnPort.classList.remove('active'); }
        }
        skillStripEl.querySelectorAll('.pd-sk-card').forEach((c, i) => c.classList.toggle('demo-playing', i === skIdx));
        const spec = resolveHeroSkillAction(hero, sk);
        const motionToDemoCls = {
          rush: 'pd-demo-rush', slam: 'pd-demo-rush',
          flurry: 'pd-demo-flurry',
          execute: 'pd-demo-execute',
          ranged: 'pd-demo-ranged',
          throw: 'pd-demo-throw',
          cast: 'pd-demo-cast',
          support: 'pd-demo-heal', heal: 'pd-demo-heal',
          guard: 'pd-demo-guard',
          retreat: 'pd-demo-retreat',
          detonate: 'pd-demo-detonate',
        };
        const actCls = motionToDemoCls[spec.motion] || 'pd-demo-cast';
        const allDemoCls = ['pd-demo-rush','pd-demo-flurry','pd-demo-execute','pd-demo-ranged','pd-demo-throw','pd-demo-cast','pd-demo-heal','pd-demo-guard','pd-demo-retreat','pd-demo-detonate'];
        if (wrap) {
          wrap.classList.remove(...allDemoCls);
          void wrap.offsetWidth;
          wrap.classList.add(actCls);
        }
        if (vfxLayer) {
          const vfxUrl = resolveVfxPath(spec.vfx || 'vfx_slash');
          vfxLayer.innerHTML = `<img class="pd-demo-vfx-img" src="${vfxUrl}" alt="${escapeHtml(isEn() ? (sk.en_name || sk.name) : sk.name)}">`;
        }
        if (banner && bName && bMeta) {
          const _demoEn = isEn();
          const dmgLabel = (sk.dmgMax > 0) ? `${sk.dmgMin}-${sk.dmgMax} DMG` : (sk.type === 'heal' ? (_demoEn ? 'Heal / Cleanse' : '治疗/净化') : (_demoEn ? 'Tactical Buff' : '战术增益'));
          bName.textContent = `${_demoEn ? (sk.en_name || sk.name) : sk.name} · ${_demoEn ? (spec.labelEn || spec.labelZh) : spec.labelZh}`;
          bMeta.textContent = `${dmgLabel}${spec.elem ? ' · ' + spec.elem.toUpperCase() : ''}`;
          banner.classList.add('show');
        }
        window._pdDemoSingleTimer = setTimeout(() => {
          if (wrap) wrap.classList.remove(...allDemoCls);
          skillStripEl.querySelectorAll('.pd-sk-card').forEach(c => c.classList.remove('demo-playing'));
          if (vfxLayer) vfxLayer.innerHTML = '';
          if (banner) {
            banner.classList.remove('show');
            if (bName) bName.textContent = isEn() ? '⚔️ Tap any skill card below to preview Chibi motion & VFX' : '⚔️ 点击下方任意技能卡可实时演示专属Q版动作与特效';
            if (bMeta) bMeta.textContent = '';
          }
        }, 980);
      };

      skillStripEl.querySelectorAll('[data-pd-demo-idx]').forEach(card => {
        card.onclick = () => {
          if (window._pdDemoAllTimer) { clearInterval(window._pdDemoAllTimer); window._pdDemoAllTimer = null; }
          playPdSkillDemo(Number(card.dataset.pdDemoIdx));
        };
      });
      const btnDemoAll = document.getElementById('btnPdDemoAll');
      if (btnDemoAll) {
        btnDemoAll.onclick = () => {
          if (window._pdDemoAllTimer) { clearInterval(window._pdDemoAllTimer); window._pdDemoAllTimer = null; }
          let idx = 0;
          playPdSkillDemo(0);
          window._pdDemoAllTimer = setInterval(() => {
            idx += 1;
            if (idx >= skillsToShow.length) {
              clearInterval(window._pdDemoAllTimer);
              window._pdDemoAllTimer = null;
              return;
            }
            playPdSkillDemo(idx);
          }, 1100);
        };
      }
    }

    const _CAT_EN = { weapon: 'Weapons', hat: 'Hat', clothes: 'Armor', pants: 'Legs', shoes: 'Boots', bracer: 'Bracer', accessory: 'Accessories' };
    const catBar = document.getElementById('eqCatFilterBar');
    catBar.innerHTML = `<button class="cat-pill ${eqCatFilter === 'all' ? 'active' : ''}" data-eq-cat="all">${en ? '📦 All Slots' : '📦 全部部位'}</button>` +
      DD_EQUIP_CATEGORIES.map(c => `<button class="cat-pill ${eqCatFilter === c.id ? 'active' : ''}" data-eq-cat="${c.id}"><img src="${resolveSlotIcon(c.icon)}" alt="">${escapeHtml(en ? (c.en || _CAT_EN[c.id] || c.zh) : c.zh)}</button>`).join('');
    catBar.querySelectorAll('[data-eq-cat]').forEach(btn => {
      btn.onclick = () => { eqCatFilter = btn.dataset.eqCat; saveSessionEquipFilters({ cat: eqCatFilter }); renderEquipScreen(); };
    });

    const _curLangTag = en ? 'en' : 'zh';
    const _rfEl = document.getElementById('eqRegionFilter');
    if (_rfEl && _rfEl.dataset.lang !== _curLangTag) {
      const _prevRf = _rfEl.value || 'all';
      _rfEl.innerHTML = `<option value="all">${en ? 'All 7 Regions' : '全部 7 大区域'}</option>` + DD_REGIONS.map(r => `<option value="${r.id}">${escapeHtml(en ? (r.en_name || r.zh_name) : r.zh_name)}</option>`).join('');
      if ([..._rfEl.options].some(o => o.value === _prevRf)) _rfEl.value = _prevRf;
      _rfEl.dataset.lang = _curLangTag;
    }
    const _sortEl = document.getElementById('eqSortSelect');
    if (_sortEl && _sortEl.dataset.lang !== _curLangTag) {
      const _prevSort = _sortEl.value || 'rarity';
      _sortEl.innerHTML = en
        ? '<option value="rarity">⭐ Rarity</option><option value="set">✨ Set Group</option><option value="slot">🧩 By Slot</option>'
        : '<option value="rarity">⭐ 稀有度降序</option><option value="set">✨ 套装聚合</option><option value="slot">🧩 部位排序</option>';
      if ([..._sortEl.options].some(o => o.value === _prevSort)) _sortEl.value = _prevSort;
      _sortEl.dataset.lang = _curLangTag;
    }
    const _sfEl = document.getElementById('eqSourceFilter');
    if (_sfEl && _sfEl.dataset.lang !== _curLangTag) {
      const _prevSf = _sfEl.value || 'all';
      _sfEl.innerHTML = en
        ? '<option value="all">All Sources</option><option value="crafted">⚒️ Town Forged</option><option value="class_relic">👑 Class Relics</option><option value="boss">👑 Boss Drops</option><option value="elite">⭐ Elite Drops</option><option value="normal">🗡️ Mob Drops</option>'
        : '<option value="all">全部出处</option><option value="crafted">⚒️ 城镇Q版镇锻</option><option value="class_relic">👑 职业先祖圣物</option><option value="boss">👑 Boss 专属</option><option value="elite">⭐ 精英掉落</option><option value="normal">🗡️ 小怪掉落</option>';
      if ([..._sfEl.options].some(o => o.value === _prevSf)) _sfEl.value = _prevSf;
      _sfEl.dataset.lang = _curLangTag;
    }
    const _searchEl = document.getElementById('eqSearchInput');
    if (_searchEl) _searchEl.placeholder = en ? '🔍 Search gear / sets...' : '🔍 搜索装备/套装...';
    const _salvageBtn = document.getElementById('btnEqBatchSalvage');
    if (_salvageBtn) {
      _salvageBtn.textContent = en ? '♻️ Salvage Low' : '♻️ 清理低阶';
      _salvageBtn.title = en ? 'Salvage all unequipped Common/Rare gear in Vault' : '一键分解仓库中所有未穿戴的优秀/精良低阶装备';
    }
    const rf = (_rfEl && _rfEl.value) || 'all';
    const sf = (_sfEl && _sfEl.value) || 'all';
    const q = (_searchEl?.value || '').trim().toLowerCase();
    const filtered = G.vault.map((id, idx) => ({ idx, it: DD_EQUIP_BY_ID[id] })).filter(x => x.it).filter(({ it }) => {
      if (eqCatFilter !== 'all' && it.category !== eqCatFilter) return false;
      if (rf !== 'all' && it.region !== rf) return false;
      if (sf !== 'all' && (sf === 'crafted' ? !(it.dropSource === 'crafted' || it.isCrafted) : it.dropSource !== sf)) return false;
      if (q && !(it.name + ' ' + (it.nameEn || it.en_name || '') + ' ' + (it.setZh || '') + ' ' + (it.setEn || '') + ' ' + (it.slotZh || '') + ' ' + (it.slotEn || '') + ' ' + (it.subTypeZh || '')).toLowerCase().includes(q)) return false;
      return true;
    });
    const rRank = { mythic: 5, legendary: 4, epic: 3, rare: 2, uncommon: 1, common: 0 };
    const sortBy = document.getElementById('eqSortSelect')?.value || 'rarity';
    filtered.sort((a, b) => {
      if (sortBy === 'set') return (a.it.setId || '').localeCompare(b.it.setId || '') || ((rRank[b.it.rarity] || 0) - (rRank[a.it.rarity] || 0));
      if (sortBy === 'slot') return (a.it.slot || '').localeCompare(b.it.slot || '') || ((rRank[b.it.rarity] || 0) - (rRank[a.it.rarity] || 0));
      return ((b.it.isCrafted ? 1 : 0) - (a.it.isCrafted ? 1 : 0)) || ((rRank[b.it.rarity] || 0) - (rRank[a.it.rarity] || 0));
    });
    document.getElementById('eqVaultCountLabel').textContent = en ? `Showing ${filtered.length} / Vault ${G.vault.length}` : `筛选 ${filtered.length} / 仓库 ${G.vault.length} 件`;

    const eqGrid = document.getElementById('eqVaultGrid');
    const vaultSig = `${G.lang || 'zh'}|${hero.id}|${eqSelectedSlotId || ''}|${JSON.stringify(hero.equipment)}|${JSON.stringify(hero.enhanceMap || {})}|${filtered.map(({ idx, it }) => `${idx}:${it.id}:${it.enhanceLv || 0}:${it.durability ?? ''}`).join(',')}`;
    const _RARITY_EN = { common: 'Common', rare: 'Rare', epic: 'Epic', legend: 'Legendary', mythic: 'Mythic', relic: 'Relic' };
    const renderVaultCard = ({ idx, it }) => {
      const restrictedOut = Boolean(it.heroRestrict && it.heroRestrict !== hero.id);
      const itemDispName = en ? (it.nameEn || it.en_name || it.name) : it.name;
      const restrictHeroObj = it.heroRestrict && DD_HERO_BY_ID ? DD_HERO_BY_ID[it.heroRestrict] : null;
      const restrictLbl = en ? ((restrictHeroObj && restrictHeroObj.en_name) || it.heroRestrictEn || it.heroRestrict) : (it.heroRestrictZh || it.heroRestrict);
      const slotMeta = DD_SLOT_BY_ID[getCompatibleSlots(it)[0]] || {};
      const slotDisp = en ? (it.slotEn || slotMeta.en || slotMeta.zh || it.slotZh || '') : (it.slotZh || slotMeta.zh || '');
      const rarDisp = en ? (_RARITY_EN[it.rarity] || it.rarity || 'Common') : (it.rarityZh || it.rarity || '');
      const regObj = it.regionId && typeof DD_REGION_BY_ID !== 'undefined' ? DD_REGION_BY_ID[it.regionId] : null;
      const regDisp = en ? ((regObj && (regObj.short_en || regObj.en_name)) || it.regionEn || it.regionZh || '') : (it.regionZh || '');
      const setDisp = en ? (it.setEn || it.setZh || '') : (it.setZh || '');
      let btnsHtml = '';
      if (restrictedOut) {
        btnsHtml = `<button class="q-btn" disabled style="opacity:.75;">${en ? `🔒 ${escapeHtml(restrictLbl)} Only` : `🔒 仅限【${escapeHtml(restrictLbl)}】`}</button>`;
      } else if (it.category === 'weapon') {
        btnsHtml = en
          ? `<button class="q-btn q-btn-gold" data-wear="${idx}:weapon_l">L-Hand</button><button class="q-btn q-btn-mint" data-wear="${idx}:weapon_r">R-Hand</button>`
          : `<button class="q-btn q-btn-gold" data-wear="${idx}:weapon_l">左手</button><button class="q-btn q-btn-mint" data-wear="${idx}:weapon_r">右手</button>`;
      } else if (it.category === 'accessory') {
        btnsHtml = en
          ? `<button class="q-btn q-btn-gold" data-wear="${idx}:acc_l">Acc L</button><button class="q-btn q-btn-mint" data-wear="${idx}:acc_r">Acc R</button><button class="q-btn" data-wear="${idx}:acc_c">Curio</button>`
          : `<button class="q-btn q-btn-gold" data-wear="${idx}:acc_l">左饰</button><button class="q-btn q-btn-mint" data-wear="${idx}:acc_r">右饰</button><button class="q-btn" data-wear="${idx}:acc_c">奇物</button>`;
      } else {
        const sid = getCompatibleSlots(it)[0];
        const sLbl = en ? ((DD_SLOT_BY_ID[sid] && (DD_SLOT_BY_ID[sid].en || DD_SLOT_BY_ID[sid].zh)) || sid) : (DD_SLOT_BY_ID[sid] ? DD_SLOT_BY_ID[sid].zh : sid);
        btnsHtml = `<button class="q-btn q-btn-gold" data-wear="${idx}:${sid}">${en ? 'Equip · ' : '穿戴·'}${escapeHtml(sLbl)}</button>`;
      }
      btnsHtml += `<button class="q-btn q-btn-coral" style="flex:0 0 auto;padding:5px 7px;" data-salvage="${idx}" title="${en ? 'Salvage for Ore & Gold' : '分解为精铁与金币'}">♻️</button>`;
      return `
        <div class="eq-item-card r-${it.rarity || 'common'}">
          <div style="display:flex;gap:9px;align-items:center;">
            <div style="position:relative;flex-shrink:0;"><img src="${it.icon}" class="eq-icon" loading="lazy" decoding="async" alt="${escapeHtml(itemDispName)}">${typeof renderLowDurabilityBadge === 'function' ? renderLowDurabilityBadge(it) : ''}</div>
            <div style="min-width:0;flex:1">
              <div style="font-size:12px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(itemDispName)}</div>
              <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px;">
                <span class="eq-part-tag">${escapeHtml(slotDisp)}${(!en && it.subTypeZh) ? '·' + escapeHtml(it.subTypeZh) : ''}</span>
                <span class="tag t-${it.rarity}">${escapeHtml(rarDisp)}</span>${typeof renderEquipRollBadgeHtml === 'function' ? renderEquipRollBadgeHtml(it) : ''}
                ${it.isClassRelic ? `<span class="eq-class-relic-badge" data-set-id="${it.setId || ''}">👑 ${escapeHtml(restrictLbl)}${en ? ' Relic' : '专属'}${(it.enhanceLv || 0) > 0 ? ' +' + it.enhanceLv : ''}</span>` : (it.isCrafted ? `<span class="eq-crafted-badge" data-set-id="${it.setId || ''}">${en ? 'Forged Set' : 'Q版镇锻'}${(it.enhanceLv || 0) > 0 ? ' +' + it.enhanceLv : ''}${en ? '' : '·套装'}</span>` : (en ? '<span class="eq-drop-badge">Drop · Salvage</span>' : '<span class="eq-drop-badge">怪物掉落·强化素材</span>'))}
              </div>
              <div style="font-size:10px;color:#b6add4;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${(it.isCrafted || it.setId) && setDisp ? `${escapeHtml(setDisp)} · ${escapeHtml(regDisp)}` : `${en ? 'No Set' : '无套装'} · ${escapeHtml(regDisp)}`}</div>
            </div>
          </div>
          <div style="font-size:11px;color:#ffe599;font-weight:700;line-height:1.35;word-break:break-word;">${formatStatsZh(getEffectiveItemStats(it, hero.enhanceMap), it)}${(it.isCrafted && (it.enhanceLv || 0) >= 3) ? ` <span class="eq-ms-badge">+${it.enhanceLv}${en ? ' Milestone' : '里程碑'}</span>` : ''}</div>
          ${it.infusedSetZh ? `<div style="margin-top:2px;"><span class="eq-infuse-badge" data-set-id="${it.infusedSetId || ''}">${en ? '🔮 Infused · ' : '🔮 秘法注魂·'}${escapeHtml(en ? (it.infusedSetEn || it.infusedSetZh) : it.infusedSetZh)}</span></div>` : ''}
          ${it.implicitZh ? `<div class="eq-implicit-line"><b>${en ? '👑 Implicit · ' : '👑 固有·'}${escapeHtml(en ? (it.implicitEn || it.implicitZh) : it.implicitZh)}</b>${en ? ': ' : '：'}${escapeHtml(en ? (it.implicitDescEn || it.implicitDesc || '') : (it.implicitDesc || ''))}</div>` : ''}
          ${it.corruptionZh ? `<div class="eq-corrupt-line"><b>${en ? '☠️ Corrupt · ' : '☠️ 腐化·'}${escapeHtml(en ? (it.corruptionEn || it.corruptionZh) : it.corruptionZh)}</b>${en ? ': ' : '：'}${escapeHtml(en ? (it.corruptionDescEn || it.corruptionDesc || '') : (it.corruptionDesc || ''))}</div>` : ''}
          ${it.traitZh ? `<div style="font-size:10.5px;color:#67e8f9;background:rgba(22,78,99,0.45);border:1px solid rgba(34,211,238,0.45);border-radius:6px;padding:3px 6px;line-height:1.35;"><b>★ ${escapeHtml(en ? (it.traitEn || it.traitZh) : it.traitZh)}</b>${en ? ': ' : '：'}${escapeHtml(en ? (it.traitDescEn || it.traitDesc || '') : (it.traitDesc || ''))}</div>` : ''}
          ${it.tradeoffZh ? `<div class="eq-tradeoff-line">⚠️ ${escapeHtml(en ? (it.tradeoffEn || it.tradeoffZh) : it.tradeoffZh)}</div>` : ''}
          ${(() => {
            if (it.heroRestrict && it.heroRestrict !== hero.id) return `<div style="font-size:10px;color:#fda4af;">${en ? '⛔ Exclusive Class Relic (Cannot Equip)' : '⛔ 专属职业圣物（不可穿戴）'}</div>`;
            const cmpSlot = (eqSelectedSlotId && canEquipInSlot(it, eqSelectedSlotId, hero.id)) ? eqSelectedSlotId : getCompatibleSlots(it)[0];
            const curEq = cmpSlot && hero.equipment[cmpSlot] ? DD_EQUIP_BY_ID[hero.equipment[cmpSlot]] : null;
            const effNew = getEffectiveItemStats(it, hero.enhanceMap);
            let setHint = '';
            if (window.DDGearCompareDelta && typeof window.DDGearCompareDelta.computeSetProgressDelta === 'function') {
              const _sd = window.DDGearCompareDelta.computeSetProgressDelta(it, hero, cmpSlot, DD_EQUIP_BY_ID, DD_SET_BY_ID, en);
              if (_sd && _sd.html) setHint = ' ' + _sd.html;
            } else {
              const _effItemSet = it.infusedSetId || it.setId;
              if (_effItemSet) {
                const curCnt = Object.entries(hero.equipment || {}).filter(([sl, eid]) => sl !== cmpSlot && eid && DD_EQUIP_BY_ID[eid] && (DD_EQUIP_BY_ID[eid].infusedSetId || DD_EQUIP_BY_ID[eid].setId) === _effItemSet).length;
                const nextCnt = curCnt + 1;
                if (nextCnt === 2 || nextCnt === 4 || nextCnt === 6) setHint = ` <span style="color:#fde047;font-weight:800;">${en ? `★ ${curCnt}/${nextCnt} → ${nextCnt}/${nextCnt} ACTIVE!` : `★ ${curCnt}/${nextCnt} → ${nextCnt}/${nextCnt} 激活！`}</span>`;
              }
            }
            const cmpLbl = en ? ((DD_SLOT_BY_ID[cmpSlot] && (DD_SLOT_BY_ID[cmpSlot].en || DD_SLOT_BY_ID[cmpSlot].zh)) || '') : (DD_SLOT_BY_ID[cmpSlot]?.zh || '');
            if (!curEq) return `<div style="font-size:10px;color:#7ef5b8;">${en ? `✨ Compare ${escapeHtml(cmpLbl)}: Empty slot — ready to equip` : `✨ 对比 ${escapeHtml(cmpLbl)}：空槽可直接穿戴`}${setHint}</div>`;
            const effCur = getEffectiveItemStats(curEq, hero.enhanceMap);
            const keys = Array.from(new Set([...Object.keys(effNew), ...Object.keys(effCur)]));
            const LOWER_IS_BETTER = { stressTakenPct: 1, critTakenPct: 1, rxSelfStress: 1, actSelfHpPct: 1 };
            const diffs = keys.map(k => {
              const rawNew = effNew[k], rawCur = effCur[k];
              if (typeof rawNew === 'boolean' || typeof rawCur === 'boolean') return '';
              const nv = (rawNew == null || rawNew === '') ? 0 : Number(rawNew);
              const cv = (rawCur == null || rawCur === '') ? 0 : Number(rawCur);
              if (!Number.isFinite(nv) || !Number.isFinite(cv)) return '';
              const d = Math.round((nv - cv) * 100) / 100;
              if (!d) return '';
              const isGood = LOWER_IS_BETTER[k] ? d < 0 : d > 0;
              const col = isGood ? '#7ef5b8' : '#ff8a8a';
              const arrow = d > 0 ? '▲+' + d : '▼-' + Math.abs(d);
              return `<span style="color:${col}">${STAT_ZH[k] || k}${arrow}</span>`;
            }).filter(Boolean);
            return (window.DDSanctuaryUX && DDSanctuaryUX.renderEquipDeltaPillsHtml) ? DDSanctuaryUX.renderEquipDeltaPillsHtml(effNew, effCur, cmpLbl, setHint) : (diffs.length ? `<div style="font-size:10px;color:#c2b8e0;">${en ? 'vs Equipped' : '对比已穿'}(${escapeHtml(cmpLbl)})：${diffs.join(' · ')}${setHint}</div>` : `<div style="font-size:10px;color:#9d94bd;">${en ? 'vs Equipped: Even' : '对比已穿：属性持平'}${setHint}</div>`);
          })()}
          <div class="eq-equip-btns">${btnsHtml}</div>
        </div>`;
    };
    const emptyVaultHtml = `<div class="sub" style="padding:16px;color:#c2b8e0">${isEn() ? 'No matching gear in vault. Visit the Blacksmith Workbench to forge or explore dungeons for drops!' : '该部位暂无库存装备，可前往「铁匠铺工坊」定向锻造或进入地牢讨伐掉落！'}</div>`;
    renderChunkedVaultGrid(eqGrid, vaultSig, filtered, renderVaultCard, emptyVaultHtml, (wearVal) => {
      const [vIdx, sid] = wearVal.split(':');
      equipItemIntoSlot(hero, Number(vIdx), sid);
    }, (idx) => {
      const it = DD_EQUIP_BY_ID[G.vault[idx]];
      if (it && (it.rarity === 'mythic' || it.rarity === 'legendary' || (it.enhanceLv || 0) > 0)) {
        openConfirmModal(isEn() ? '♻️ Confirm High-Tier Salvage' : '♻️ 确认分解高阶装备', isEn() ? `Salvage [${it.en_name || it.name}] (${it.rarity}${(it.enhanceLv || 0) > 0 ? ' +' + it.enhanceLv : ''})? This cannot be undone.` : `确定要分解【${it.name}】(${it.rarityZh}${(it.enhanceLv || 0) > 0 ? ' +' + it.enhanceLv : ''}) 吗？分解后无法撤销。`, () => salvageVaultItem(idx));
      } else salvageVaultItem(idx);
    });
  }

  document.getElementById('btnCloseEquipScreen').onclick = closeEquipScreen;
  document.getElementById('eqRegionFilter').onchange = (e) => { saveSessionEquipFilters({ region: e.target.value || 'all' }); syncCraftSetSelectByRegion(); renderEquipScreen(); };
  document.getElementById('eqSourceFilter').onchange = (e) => { saveSessionEquipFilters({ source: e.target.value || 'all' }); renderEquipScreen(); };
  let _eqSearchTimer = null;
  document.getElementById('eqSearchInput').oninput = (e) => { saveSessionEquipFilters({ q: e.target.value || '' }); clearTimeout(_eqSearchTimer); _eqSearchTimer = setTimeout(renderEquipScreen, 120); };
  document.getElementById('eqSortSelect').onchange = (e) => { saveSessionEquipFilters({ sort: e.target.value || 'rarity' }); renderEquipScreen(); };
  document.getElementById('btnEqBatchSalvage').onclick = () => {
    const lowRarities = new Set(['common', 'uncommon', 'rare']);
    const eqIds = new Set(); (G.roster || []).forEach(h => Object.values((h && h.equipment) || {}).forEach(eid => { if (eid) eqIds.add(eid); }));
    let count = 0, goldSum = 0, oreSum = 0, reservedFodder = 0;
    const kept = [];
    G.vault.forEach(id => {
      const it = DD_EQUIP_BY_ID[id];
      if (it && !eqIds.has(id) && !it.locked && !it.isClassRelic && !it.heroRestrict && !it.isCrafted && !it.infusedSetId && !it.corruptionId && !(it.enhanceLv > 0) && lowRarities.has(it.rarity)) {
        if (reservedFodder < 5) { reservedFodder++; kept.push(id); return; }
        count++;
        goldSum += it.rarity === 'rare' ? 28 : 16;
        oreSum += 2;
      } else {
        kept.push(id);
      }
    });
    if (!count) { showBanner(isEn() ? 'No spare low-tier gear to salvage (equipped/locked/relic/enhanced/crafted gear & 5 fodder kept).' : '仓库中已无多余低阶装备可清理（已保护已穿戴/锁定/遗物/强化/锻造装及 5 件素材）'); return; }
    openConfirmModal(isEn() ? '♻️ Confirm Batch Salvage' : '♻️ 确认批量分解低阶装备', isEn() ? `Salvage ${count} unlocked low-tier items (${reservedFodder} fodder auto-kept; equipped/locked/relic/enhanced items protected) for +${goldSum}G and +${oreSum} Ore?` : `即将分解 ${count} 件低阶未锁定普通掉落装（自动保留 ${reservedFodder} 件强化素材，绝不误删已穿戴/锁定/职业遗物/已强化装备），预计获得 +${goldSum}G 与 +${oreSum} 精铁。确认执行？`, () => { G.vault = kept; G.gold += goldSum; G.forgeOre = (G.forgeOre || 0) + oreSum; persist(); renderEquipScreen(); showBanner(isEn() ? `♻️ Batch salvaged ${count} low-tier items (${reservedFodder} fodder kept): +${goldSum}G, +${oreSum} Ore!` : `♻️ 批量分解 ${count} 件低阶装备（保留 ${reservedFodder} 件素材），获得 +${goldSum}G 与 +${oreSum} 精铁！`); });
  };
  document.getElementById('btnEqAutoWear').onclick = () => {
    const hero = G.roster.find(h => h.uid === eqSelectedHeroUid);
    if (!hero) return;
    ensureHeroRpgFields(hero);
    const rScore = { mythic: 50, legendary: 40, epic: 30, rare: 20, uncommon: 10, common: 5 };
    const wornSets = {};
    Object.values(hero.equipment).forEach(id => { const it = DD_EQUIP_BY_ID[id]; if (it && it.setId) wornSets[it.setId] = (wornSets[it.setId] || 0) + 1; });
    let _autoWorn = 0;
    DD_EQUIP_SLOTS.forEach(sl => {
      const curId = hero.equipment[sl.id];
      const curIt = curId ? DD_EQUIP_BY_ID[curId] : null;
      const curScore = curIt ? ((curIt.isClassRelic ? 260 : 0) + (curIt.isCrafted ? 120 : 0) + ((curIt.enhanceLv || 0) * 18) + (rScore[curIt.rarity] || 0) + (curIt.isCrafted && curIt.setId && wornSets[curIt.setId] ? wornSets[curIt.setId] * 16 : 0)) : -1;
      let bestIdx = -1, bestVal = curScore;
      for (let i = 0; i < G.vault.length; i++) {
        const it = DD_EQUIP_BY_ID[G.vault[i]];
        if (!canEquipInSlot(it, sl.id, hero.id)) continue;
        const val = (it.isClassRelic ? 260 : 0) + (it.isCrafted ? 120 : 0) + ((it.enhanceLv || 0) * 18) + (rScore[it.rarity] || 0) + (it.isCrafted && it.setId && wornSets[it.setId] ? wornSets[it.setId] * 16 : 0);
        if (val > bestVal) { bestVal = val; bestIdx = i; }
      }
      if (bestIdx !== -1) {
        const picked = G.vault.splice(bestIdx, 1)[0];
        if (curId) {
          G.vault.push(curId);
          if (curIt && curIt.isCrafted && curIt.setId) wornSets[curIt.setId] = Math.max(0, (wornSets[curIt.setId] || 1) - 1);
        }
        hero.equipment[sl.id] = picked;
        _autoWorn++;
        const pit = DD_EQUIP_BY_ID[picked];
        if (pit && pit.isCrafted && pit.setId) wornSets[pit.setId] = (wornSets[pit.setId] || 0) + 1;
      }
    });
    if (_autoWorn > 0 && window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('equip');
    clampHeroHp(hero);
    persist(); renderEquipScreen();
  };
  document.getElementById('btnEqUnequipAll').onclick = () => {
    const hero = G.roster.find(h => h.uid === eqSelectedHeroUid);
    if (!hero) return;
    ensureHeroRpgFields(hero);
    let _removed = 0;
    DD_EQUIP_SLOTS.forEach(sl => {
      if (hero.equipment[sl.id]) { G.vault.push(hero.equipment[sl.id]); hero.equipment[sl.id] = null; _removed++; }
    });
    if (_removed > 0 && window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('ui_click');
    clampHeroHp(hero);
    persist(); renderEquipScreen();
  };
  // Forging controls moved to #secBlacksmith 4-Tab Workbench (see renderBlacksmith)
  const _btnBsOpenEq = document.getElementById('btnBsOpenEquip');
  if (_btnBsOpenEq) _btnBsOpenEq.onclick = () => openEquipScreen(window._bsSelectedHeroUid || document.getElementById('gearHeroSelect')?.value || G.roster[0]?.uid, 'blacksmith');
  document.getElementById('btnLangEquip').onclick = toggleLanguage;
  document.getElementById('btnDungeonEquip').onclick = () => {
    if (combat && combat.status === 'ongoing') { showBanner(isEn() ? '⚔️ Cannot swap gear during combat!' : '⚔️ 战斗中无法更换全身装备！请先结束当前战斗', true); return; }
    if (G.exp && G.exp.map && !G.exp.map.inRoom) { showBanner(isEn() ? '🛡️ Enter a safe room to swap gear or train!' : '🛡️ 走廊探索中无法换装，请先进入安全房间！', true); return; }
    openEquipScreen(inspectHeroUid || G.partyUids[0], 'dungeon');
  };
  document.getElementById('btnOpenFullMap').onclick = () => {
    if (!G.exp) return;
    document.getElementById('fullMapModal').classList.remove('hidden');
    renderFullMapModal();
  };
  const _fmm = document.getElementById('fullMapModal'); document.getElementById('btnCloseFullMap').onclick = () => _fmm.classList.add('hidden'); _fmm.addEventListener('click', e => { if (e.target === _fmm) _fmm.classList.add('hidden'); });

  function renderFullMapModal() {
    if (!G.exp) return;
    const map = G.exp.map;
    const fl = G.exp.floor || 1, tot = G.exp.totalFloors || 3;
    document.getElementById('fullMapTitle').textContent = isEn() ? `🗺️ ${DD_REGION_BY_ID[G.exp.regionId].en_name || DD_REGION_BY_ID[G.exp.regionId].zh_name} · Floor ${fl}/${tot} Map (${map.rooms.filter(r=>r.visited).length}/${map.rooms.length} Rooms)` : `🗺️ ${DD_REGION_BY_ID[G.exp.regionId].zh_name} · 第 ${fl}/${tot} 层深渊大地图（已探 ${map.rooms.filter(r=>r.visited).length}/${map.rooms.length} 房间）`;
    const svg = document.getElementById('fullMapSvg');
    svg.innerHTML = buildDungeonSvgMarkup(map, 540, 270, true);
    svg.querySelectorAll('[data-map-room]').forEach(g => {
      g.onclick = () => {
        document.getElementById('fullMapModal').classList.add('hidden');
        enterCorridorTo(Number(g.getAttribute('data-map-room')));
      };
    });
    if (window.DDFloorIntelHud && typeof window.DDFloorIntelHud.mountFloorIntel === 'function') {
      window.DDFloorIntelHud.mountFloorIntel(G.exp, isEn(), (rid) => {
        document.getElementById('fullMapModal').classList.add('hidden');
        enterCorridorTo(rid);
      });
    }
  }


  // ===== MOBILE HUD TAB SWITCHING =====
  function setMobileHudCol(colId) {
    mobileActiveCol = colId;
    ['hudLeftCol', 'hudCenterCol', 'hudRightCol'].forEach(id => document.getElementById(id).classList.toggle('mobile-active', id === colId));
    document.getElementById('mTabSkills').classList.toggle('active', colId === 'hudLeftCol');
    document.getElementById('mTabMap').classList.toggle('active', colId === 'hudRightCol');
    document.getElementById('mTabBag').classList.toggle('active', colId === 'hudCenterCol');
  }

  // ===== DUNGEON MAP GENERATOR =====
