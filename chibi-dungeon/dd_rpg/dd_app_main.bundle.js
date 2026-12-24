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
/* M5_R41 Module 2/3: Dungeon Map, Corridor & Combat Setup */
  function createDungeonMap(regionId, floorNum, totalFloors, dailySeedSpec) {
    const fl = floorNum || 1, tot = totalFloors || 3, reg = DD_REGION_BY_ID[regionId];
    const _mapRng = (dailySeedSpec && window.DDDailySeedAndShare && typeof window.DDDailySeedAndShare.createSeededRng === 'function')
      ? window.DDDailySeedAndShare.createSeededRng(dailySeedSpec.seedCode + ':MAP:F' + fl)
      : Math.random;
    const pickCurio = () => reg.curios[Math.floor(_mapRng() * reg.curios.length)];
    const rInt = (lo, hi) => lo + Math.floor(_mapRng() * (hi - lo + 1));
    const rFloat = (lo, hi) => lo + _mapRng() * (hi - lo);

    // 1. Procedural topology generator with 5 distinct archetypes & variable room distances
    const targetRooms = tot === 1 ? rInt(8, 10) : (tot === 2 ? rInt(10, 12) : rInt(11, 13));
    const ARCHETYPES = ['spine_branches', 'crossroads', 'ring_cloister', 'twin_wings', 'procedural_walk'];
    const topology = ARCHETYPES[Math.floor(_mapRng() * ARCHETYPES.length)];

    function segsIntersect(a, b, c, d) {
      if (a.id === c.id || a.id === d.id || b.id === c.id || b.id === d.id) return false;
      const ccw = (p1, p2, p3) => (p3.gy - p1.gy) * (p2.gx - p1.gx) > (p2.gy - p1.gy) * (p3.gx - p1.gx);
      return (ccw(a, c, d) !== ccw(b, c, d)) && (ccw(a, b, c) !== ccw(a, b, d));
    }

    function dist2d(a, b) {
      return Math.hypot((b.gx - a.gx), (b.gy - a.gy));
    }

    function buildProceduralGraph(arch, count) {
      const nodes = [];
      const edges = [];
      const edgeSet = new Set();
      const addNode = (gx, gy) => {
        const id = nodes.length;
        nodes.push({ id, gx: Number(gx.toFixed(2)), gy: Number(gy.toFixed(2)) });
        return id;
      };
      const hasEdge = (u, v) => edgeSet.has(u < v ? `${u}_${v}` : `${v}_${u}`);
      const addEdge = (u, v, checkCross) => {
        if (u === v || u < 0 || v < 0 || u >= nodes.length || v >= nodes.length || hasEdge(u, v)) return false;
        if (checkCross) {
          for (let i = 0; i < edges.length; i++) {
            const [eu, ev] = edges[i];
            if (segsIntersect(nodes[u], nodes[v], nodes[eu], nodes[ev])) return false;
          }
        }
        edgeSet.add(u < v ? `${u}_${v}` : `${v}_${u}`);
        edges.push([u, v]);
        return true;
      };
      const tooClose = (gx, gy, minSep) => nodes.some(n => Math.hypot(n.gx - gx, n.gy - gy) < minSep);
      const stepLens = [1.15, 1.55, 2.15, 2.75];
      const pickStep = (bias) => {
        if (bias === 'short') return rFloat(1.08, 1.32);
        if (bias === 'long') return rFloat(2.35, 3.05);
        return stepLens[Math.floor(_mapRng() * stepLens.length)] * rFloat(0.92, 1.08);
      };

      if (arch === 'spine_branches') {
        // Winding main spine with deliberately varied short/medium/long steps + asymmetric side wings
        const spineLen = Math.max(5, Math.min(7, count - 3));
        let cx = 0, cy = rFloat(1.4, 2.2);
        addNode(cx, cy);
        for (let i = 1; i < spineLen; i++) {
          const bias = i === 1 ? 'short' : (i % 2 === 0 ? 'long' : 'med');
          const dx = pickStep(bias);
          const dy = rFloat(-0.65, 0.65);
          cx += dx;
          cy = Math.max(0.5, Math.min(3.3, cy + dy));
          addNode(cx, cy);
          addEdge(i - 1, i, false);
        }
        let guard = 0;
        while (nodes.length < count && guard < 80) {
          guard++;
          const hostIdx = rInt(1, Math.min(nodes.length - 1, spineLen - 1));
          const host = nodes[hostIdx];
          const side = (_mapRng() < 0.5 ? -1 : 1);
          const distY = (_mapRng() < 0.45 ? rFloat(1.05, 1.32) : rFloat(1.75, 2.55));
          const nx = host.gx + rFloat(-0.45, 0.75);
          const ny = host.gy + side * distY;
          if (!tooClose(nx, ny, 1.02)) {
            const nid = addNode(nx, ny);
            addEdge(hostIdx, nid, true);
            if (nodes.length < count && _mapRng() < 0.45) {
              const nx2 = nx + pickStep(_mapRng() < 0.5 ? 'short' : 'long') * (_mapRng() < 0.7 ? 1 : -0.6);
              const ny2 = ny + rFloat(-0.35, 0.35);
              if (!tooClose(nx2, ny2, 1.02)) {
                const nid2 = addNode(nx2, ny2);
                addEdge(nid, nid2, true);
              }
            }
          }
        }
      } else if (arch === 'crossroads') {
        // West entrance -> Central Hub -> 3-4 arms of distinct lengths
        addNode(0, 2.0);
        const hubX = rFloat(1.15, 1.45);
        addNode(hubX, 2.0 + rFloat(-0.2, 0.2));
        addEdge(0, 1, false);
        const arms = [
          { dx: 1.0, dy: 0.0, len: rInt(2, 3), bias: 'long' },
          { dx: 0.25, dy: -1.0, len: rInt(1, 2), bias: 'short' },
          { dx: 0.35, dy: 1.0, len: rInt(1, 2), bias: 'med' },
          { dx: 0.85, dy: -0.55, len: 2, bias: 'med' },
          { dx: 0.85, dy: 0.55, len: 2, bias: 'long' },
        ];
        for (let a = 0; a < arms.length && nodes.length < count; a++) {
          let prev = 1;
          for (let s = 0; s < arms[a].len && nodes.length < count; s++) {
            const step = pickStep(s === 0 ? arms[a].bias : (s % 2 === 1 ? 'short' : 'long'));
            const p = nodes[prev];
            const nx = p.gx + arms[a].dx * step + rFloat(-0.2, 0.2);
            const ny = p.gy + arms[a].dy * step + rFloat(-0.2, 0.2);
            if (!tooClose(nx, ny, 1.02)) {
              const nid = addNode(nx, ny);
              addEdge(prev, nid, true);
              prev = nid;
            }
          }
        }
      } else if (arch === 'ring_cloister') {
        // Entrance -> Oval Cloister Ring (5-7 nodes with uneven spacing) + outer spurs
        const ringN = Math.min(7, Math.max(5, count - 3));
        const rx = rFloat(2.4, 3.2), ry = rFloat(1.45, 1.95);
        const cx = rx + rFloat(1.2, 1.6), cy = ry + 0.5;
        addNode(0, cy);
        const ringIds = [];
        for (let i = 0; i < ringN; i++) {
          const ang = Math.PI + (2 * Math.PI * i) / ringN + rFloat(-0.18, 0.18);
          const nx = cx + Math.cos(ang) * rx * rFloat(0.88, 1.12);
          const ny = cy + Math.sin(ang) * ry * rFloat(0.88, 1.12);
          ringIds.push(addNode(nx, ny));
        }
        addEdge(0, ringIds[0], false);
        for (let i = 0; i < ringIds.length; i++) {
          addEdge(ringIds[i], ringIds[(i + 1) % ringIds.length], false);
        }
        let guard = 0;
        while (nodes.length < count && guard < 60) {
          guard++;
          const host = nodes[ringIds[rInt(1, ringIds.length - 1)]];
          const vx = host.gx - cx, vy = host.gy - cy;
          const vlen = Math.hypot(vx, vy) || 1;
          const sp = pickStep(_mapRng() < 0.5 ? 'short' : 'long');
          const nx = host.gx + (vx / vlen) * sp;
          const ny = host.gy + (vy / vlen) * sp;
          if (!tooClose(nx, ny, 1.02)) {
            const nid = addNode(nx, ny);
            addEdge(host.id, nid, true);
          }
        }
      } else if (arch === 'twin_wings') {
        // Entrance splits into Upper Wing & Lower Wing at asymmetric distances, converging on far sanctum
        addNode(0, 1.8);
        const wingCount = Math.max(3, Math.floor((count - 2) / 2));
        const upper = [], lower = [];
        let ux = 0, lx = 0;
        for (let i = 0; i < wingCount && nodes.length < count - 1; i++) {
          ux += pickStep(i % 2 === 0 ? 'short' : 'long');
          const uy = rFloat(0.35, 0.95);
          const uid = addNode(ux, uy);
          upper.push(uid);
          addEdge(i === 0 ? 0 : upper[i - 1], uid, false);

          if (nodes.length < count - 1) {
            lx += pickStep(i % 2 === 0 ? 'long' : 'short');
            const ly = rFloat(2.65, 3.35);
            const lid = addNode(lx, ly);
            lower.push(lid);
            addEdge(i === 0 ? 0 : lower[i - 1], lid, false);
          }
        }
        const farX = Math.max(ux, lx) + pickStep('med');
        const endId = addNode(farX, 1.8 + rFloat(-0.25, 0.25));
        if (upper.length) addEdge(upper[upper.length - 1], endId, false);
        if (lower.length) addEdge(lower[lower.length - 1], endId, false);
        // Optional cross-bridge between wings
        if (upper.length >= 2 && lower.length >= 2) {
          addEdge(upper[1], lower[1], true);
        }
      } else {
        // procedural_walk: organic lattice growth with variable step lengths (1.1 to 2.9)
        addNode(0, 1.8);
        const dirs = [
          [1, 0], [1, 0], [1, -0.7], [1, 0.7], [0.2, -1], [0.2, 1], [-0.4, -0.9], [-0.4, 0.9]
        ];
        let guard = 0;
        while (nodes.length < count && guard < 180) {
          guard++;
          const host = nodes[Math.floor(_mapRng() * nodes.length)];
          const d = dirs[Math.floor(_mapRng() * dirs.length)];
          const dlen = Math.hypot(d[0], d[1]) || 1;
          const step = pickStep(_mapRng() < 0.35 ? 'short' : (_mapRng() < 0.65 ? 'long' : 'med'));
          const nx = host.gx + (d[0] / dlen) * step;
          const ny = host.gy + (d[1] / dlen) * step;
          if (nx < -0.5 || nx > 10.5 || ny < -0.2 || ny > 4.2) continue;
          if (!tooClose(nx, ny, 1.05)) {
            const nid = addNode(nx, ny);
            addEdge(host.id, nid, true);
          }
        }
      }

      // Fill any remaining nodes if target count not yet reached
      let fillGuard = 0;
      while (nodes.length < count && fillGuard < 120) {
        fillGuard++;
        const host = nodes[rInt(0, nodes.length - 1)];
        const ang = _mapRng() * Math.PI * 2;
        const step = pickStep(fillGuard % 2 === 0 ? 'short' : 'long');
        const nx = host.gx + Math.cos(ang) * step;
        const ny = host.gy + Math.sin(ang) * step;
        if (!tooClose(nx, ny, 1.02)) {
          const nid = addNode(nx, ny);
          addEdge(host.id, nid, true);
        }
      }

      // Add 1-2 extra non-crossing loop corridors between nearby rooms for tactical routing
      const extraLoops = rInt(1, 2);
      let addedLoops = 0;
      const candPairs = [];
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          if (hasEdge(i, j)) continue;
          const d = dist2d(nodes[i], nodes[j]);
          if (d >= 1.05 && d <= 2.95) candPairs.push({ u: i, v: j, d });
        }
      }
      for (let i = candPairs.length - 1; i > 0; i--) {
        const j = Math.floor(_mapRng() * (i + 1));
        [candPairs[i], candPairs[j]] = [candPairs[j], candPairs[i]];
      }
      for (let i = 0; i < candPairs.length && addedLoops < extraLoops; i++) {
        if (addEdge(candPairs[i].u, candPairs[i].v, true)) addedLoops++;
      }

      // Random vertical flip for extra visual variety
      if (_mapRng() < 0.5) {
        const maxY = Math.max(...nodes.map(n => n.gy));
        nodes.forEach(n => { n.gy = Number((maxY - n.gy).toFixed(2)); });
      }

      return { nodes, edges };
    }

    const { nodes: coords, edges: edgePairs } = buildProceduralGraph(topology, targetRooms);

    // 2. BFS from Room 0 to verify 100% connectivity & pick furthest room for Boss / Stairs
    const adjList = coords.map(() => []);
    edgePairs.forEach(([u, v]) => { adjList[u].push(v); adjList[v].push(u); });
    const bfsDist = new Array(coords.length).fill(-1);
    bfsDist[0] = 0;
    const q = [0];
    while (q.length) {
      const cur = q.shift();
      for (const nxt of adjList[cur]) {
        if (bfsDist[nxt] === -1) { bfsDist[nxt] = bfsDist[cur] + 1; q.push(nxt); }
      }
    }
    // Safety connect any unreachable node (should never happen, defensive guard)
    for (let i = 1; i < coords.length; i++) {
      if (bfsDist[i] === -1) {
        let best = 0, bestD = Infinity;
        for (let j = 0; j < coords.length; j++) {
          if (bfsDist[j] !== -1) {
            const d = dist2d(coords[i], coords[j]);
            if (d < bestD) { bestD = d; best = j; }
          }
        }
        edgePairs.push([best, i]);
        adjList[best].push(i); adjList[i].push(best);
        bfsDist[i] = bfsDist[best] + 1;
      }
    }
    let goalRoomId = coords.length - 1;
    let bestScore = -1;
    for (let i = 1; i < coords.length; i++) {
      const sc = bfsDist[i] * 100 + dist2d(coords[0], coords[i]);
      if (sc > bestScore) { bestScore = sc; goalRoomId = i; }
    }

    // 3. Assign room roles (Entrance at 0, Boss/Stairs at furthest goalRoomId, shuffled middle rooms)
    const isFinalFloor = fl >= tot;
    const startSpec = { type: 'start', zh: `第${fl}层入口`, en: `Floor ${fl} Entrance`, icon: '入', iconEn: 'IN', visited: true, cleared: true };
    const goalSpec = isFinalFloor
      ? { type: 'boss',   zh: '区域首领圣殿',    en: 'Boss Sanctum', icon: '王', iconEn: 'BS' }
      : { type: 'stairs', zh: `通往第${fl+1}层阶梯`, en: `Stairs to F${fl+1}`, icon: '⬇️' };
    const baseMidPool = [
      { type: 'normal',   zh: '前哨战室',   en: 'Outpost Chamber',   icon: '战', iconEn: 'BT' },
      { type: 'treasure', zh: '秘宝宝库',   en: 'Relic Vault',       icon: '宝', iconEn: 'TR' },
      { type: 'curio',    zh: '古代祭坛',   en: 'Ancient Altar',     icon: '祭', iconEn: 'AL' },
      { type: 'normal',   zh: '回廊交汇',   en: 'Corridor Junction', icon: '战', iconEn: 'BT' },
      { type: 'peddler',  zh: '地牢游商',   en: 'Dungeon Peddler',   icon: '商', iconEn: 'SH' },
      { type: 'elite',    zh: '精英伏击室', en: 'Elite Ambush',      icon: '危', iconEn: 'EL' },
      { type: 'camp',     zh: '篝火休整室', en: 'Campfire Rest',     icon: '营', iconEn: 'CP' },
      { type: 'normal',   zh: '中枢石厅',   en: 'Central Stone Hall',icon: '战', iconEn: 'BT' },
      { type: 'elite',    zh: '深渊守卫',   en: 'Abyssal Guard',     icon: '危', iconEn: 'EL' },
      { type: 'treasure', zh: '远古藏宝库', en: 'Ancient Treasury',  icon: '宝', iconEn: 'TR' },
      { type: 'curio',    zh: '幽影秘匣室', en: 'Shadow Reliquary',  icon: '祭', iconEn: 'AL' },
      { type: 'normal',   zh: '裂隙前厅',   en: 'Rift Antechamber',  icon: '战', iconEn: 'BT' },
    ];
    const midNeeded = Math.max(0, coords.length - 2);
    const midSpecs = baseMidPool.slice(0, midNeeded);
    if (dailySeedSpec && dailySeedSpec.mutator && dailySeedSpec.mutator.id === 'relic_feast') {
      const _nIdx = midSpecs.findIndex(r => r.type === 'normal');
      if (_nIdx !== -1) midSpecs[_nIdx] = { type: 'elite', zh: '秘宝精英室', en: 'Relic Elite Hall', icon: '危', iconEn: 'EL' };
    }
    for (let i = midSpecs.length - 1; i > 0; i--) {
      const j = Math.floor(_mapRng() * (i + 1));
      [midSpecs[i], midSpecs[j]] = [midSpecs[j], midSpecs[i]];
    }
    let midPtr = 0;
    const rooms = coords.map((c) => {
      const sp = c.id === 0 ? startSpec : (c.id === goalRoomId ? goalSpec : midSpecs[midPtr++ % midSpecs.length]);
      return {
        id: c.id, gx: c.gx, gy: c.gy,
        type: sp.type, zh: sp.zh, en: sp.en, icon: sp.icon, iconEn: sp.iconEn,
        visited: !!sp.visited, cleared: !!sp.cleared,
        curio: pickCurio(),
      };
    });

    const FLOOR_AFFIXES = [
      { id: 'bloodmoon', zh: '🩸 血月狂潮', en: '🩸 Bloodmoon Surge', desc: '全员伤害+15%，精英/首领掉率+30%', descEn: 'All DMG +15%, Elite/Boss drops +30%' },
      { id: 'fog',       zh: '🌫️ 幽雾迷宫', en: '🌫️ Shrouded Labyrinth', desc: '火把消耗+20%，全队暴击率+18%', descEn: 'Torch drain +20%, Party CRIT +18%' },
      { id: 'rift',      zh: '⚡ 超载裂隙', en: '⚡ Overload Rift', desc: '元素反应伤害+35%，敌方速度+2', descEn: 'Elemental Reactions +35%, Enemy SPD +2' },
      { id: 'greed',     zh: '👑 贪婪深渊', en: '👑 Abyss of Greed', desc: '金币收益+45%，敌方生命+15%', descEn: 'Gold gain +45%, Enemy HP +15%' },
    ];
    const affix = fl >= 2 ? FLOOR_AFFIXES[Math.floor(_mapRng() * FLOOR_AFFIXES.length)] : null;
    const nextAffix = !isFinalFloor ? FLOOR_AFFIXES[Math.floor(_mapRng() * FLOOR_AFFIXES.length)] : null;

    // 4. Distance-driven corridor tile count (2-6 tiles strictly correlated with room distance)
    const edgeDists = edgePairs.map(([u, v]) => dist2d(rooms[u], rooms[v]));
    const minEdgeD = Math.min(...edgeDists);
    const maxEdgeD = Math.max(...edgeDists);
    const spanD = Math.max(0.01, maxEdgeD - minEdgeD);

    function computeTileCountFromDist(d) {
      // Blend absolute geometric distance with relative rank within this floor so every map has 2-6 tile variety
      const norm = (d - minEdgeD) / spanD;
      let steps;
      if (d <= 1.32) steps = norm < 0.25 ? 2 : 3;
      else if (d <= 1.85) steps = norm < 0.45 ? 3 : 4;
      else if (d <= 2.45) steps = norm < 0.7 ? 4 : 5;
      else steps = norm > 0.8 ? 6 : 5;
      if (tot === 1) steps = Math.max(2, Math.min(5, steps));
      return Math.max(2, Math.min(6, steps));
    }

    const rawCounts = edgeDists.map(computeTileCountFromDist);
    // Guarantee visible in-map corridor length variety (>= 3 distinct lengths when >= 5 corridors exist)
    if (edgePairs.length >= 5 && new Set(rawCounts).size < 3) {
      const order = edgeDists.map((d, i) => ({ i, d })).sort((a, b) => a.d - b.d);
      rawCounts[order[0].i] = 2;
      rawCounts[order[Math.floor(order.length / 2)].i] = 4;
      rawCounts[order[order.length - 1].i] = tot === 1 ? 5 : 6;
    }

    const eventPool = ['battle', 'curio', 'trap', 'obstacle', 'battle', 'curio'];
    const _shortEntryPool = ['battle', 'curio', 'battle', 'trap', 'battle'];
    function rollCorridorTiles(edgeIdx, tileCount, touchesStart) {
      const out = new Array(tileCount).fill('empty');
      // Length-balanced event budget so short corridors don't chain-block & long corridors stay engaging
      const maxEvents = tileCount <= 2 ? 1 : (tileCount === 3 ? 1 : (tileCount === 4 ? 2 : (tileCount === 5 ? 2 : 3)));
      let placed = 0, obstacles = 0;
      for (let i = 0; i < tileCount; i++) {
        if (touchesStart && i === 0) { out[i] = 'empty'; continue; }
        if (tot === 1 && touchesStart && edgeIdx === 0 && i === 1) {
          out[i] = _shortEntryPool[(fl + Math.floor(_mapRng() * _shortEntryPool.length)) % _shortEntryPool.length];
          placed++;
          continue;
        }
        if (placed >= maxEvents) continue;
        // Spread events smoothly across corridor length
        const pEvent = tileCount <= 3 ? 0.55 : (tileCount === 4 ? 0.48 : 0.44);
        if (_mapRng() < pEvent) {
          let ev = eventPool[(edgeIdx * 3 + i * 5 + fl * 2 + Math.floor(_mapRng() * eventPool.length)) % eventPool.length];
          // Avoid back-to-back battles or multiple obstacles in one corridor
          if (ev === 'obstacle' && (obstacles >= 1 || tileCount <= 2)) ev = 'curio';
          if (ev === 'battle' && i > 0 && out[i - 1] === 'battle') ev = 'empty';
          if (ev !== 'empty') {
            out[i] = ev;
            placed++;
            if (ev === 'obstacle') obstacles++;
          }
        }
      }
      // Ensure non-start corridors of length >= 3 have at least 1 interactive tile
      if (!touchesStart && placed === 0 && tileCount >= 3) {
        const mid = Math.floor(tileCount / 2);
        out[mid] = _mapRng() < 0.5 ? 'curio' : 'battle';
      }
      return out;
    }

    const corridors = edgePairs.map(([from, to], idx) => {
      const tileCount = rawCounts[idx];
      const d = Number(edgeDists[idx].toFixed(2));
      const tiles = rollCorridorTiles(idx, tileCount, from === 0 || to === 0).map((t, ti) => ({
        idx: ti, type: t, resolved: t === 'empty', visited: false, scouted: ti === 0,
        curio: t === 'curio' ? pickCurio() : null,
      }));
      return { id: `c_${from}_${to}`, from, to, distance: d, tileCount: tiles.length, tiles };
    });

    return {
      rooms, corridors, topology, affix, nextAffix,
      inRoom: true, roomId: 0, corridorId: null, tileIdx: 0, dir: 1, destRoomId: null, originRoomId: 0,
    };
  }

  function getAdjacentLinks(map, roomId) {
    const out = [];
    map.corridors.forEach(c => {
      if (c.from === roomId) out.push({ corridor: c, targetRoomId: c.to, dir: 1 });
      else if (c.to === roomId) out.push({ corridor: c, targetRoomId: c.from, dir: -1 });
    });
    return out;
  }

  function showBanner(text, crimson = false) {
    const el = document.getElementById('narrationBanner');
    el.textContent = text;
    el.className = crimson ? 'show crimson' : 'show'; if (window.DDEvents) DDEvents.emit('banner:show', { text, crimson });
    if (bannerTimer) clearTimeout(bannerTimer);
    const dur = Math.max(2200, Math.min(4800, 1200 + String(text || '').length * 65));
    bannerTimer = setTimeout(() => { el.className = ''; }, dur);
  }

  // ===== HAMLET VIEWS =====
    function getHeroDmgRange(h) {
    const st = (h && h.stats) || h || {};
    let lo = 6, hi = 12;
    if (Array.isArray(st.dmg) && st.dmg.length >= 2) { lo = st.dmg[0]; hi = st.dmg[1]; }
    else if (typeof h.dmgMin === 'number' && typeof h.dmgMax === 'number') { lo = h.dmgMin; hi = h.dmgMax; }
    else {
      const base = Math.max(5, Math.round(((st.maxHp || 32) * 0.14) + ((st.spd || 5) * 0.6)));
      lo = base; hi = Math.round(base * 1.65);
    }
    if (h && h.equipment && typeof computeEquipmentBonuses === 'function') {
      const b = computeEquipmentBonuses(h.equipment, h.enhanceMap);
      const mult = 1 + ((b && b.dmgPct) ? b.dmgPct / 100 : 0);
      lo = Math.max(1, Math.round(lo * mult));
      hi = Math.max(lo + 1, Math.round(hi * mult));
    }
    if (h && h.isDegraded) { lo = Math.max(3, Math.round(lo * 0.72)); hi = Math.max(lo + 1, Math.round(hi * 0.72)); }
    return `${lo}-${hi}`;
  }

  function clearStageCalloutLayer() {
    const l = document.getElementById('stageCalloutLayer');
    if (l) l.innerHTML = '';
  }

  function resetDungeonRuntimeTimers() {
    dungeonSessionEpoch++;
    if (autoExploreTimer) { clearTimeout(autoExploreTimer); autoExploreTimer = null; }
    if (typeof walkAnimTimer !== 'undefined' && walkAnimTimer) { clearTimeout(walkAnimTimer); walkAnimTimer = null; }
    if (window._animWatchdog) { clearTimeout(window._animWatchdog); window._animWatchdog = null; }
    if (window._pdDemoAllTimer) { clearInterval(window._pdDemoAllTimer); window._pdDemoAllTimer = null; }
    if (window._pdDemoSingleTimer) { clearTimeout(window._pdDemoSingleTimer); window._pdDemoSingleTimer = null; }
    if (typeof _eqSearchTimer !== 'undefined' && _eqSearchTimer) { clearTimeout(_eqSearchTimer); _eqSearchTimer = null; }
    if (typeof _vfxParticles !== 'undefined' && Array.isArray(_vfxParticles)) _vfxParticles.length = 0;
    autoMode = false;
    animBusy = false; window.__ddAnimBusy = false; window._ddStepSeq = (window._ddStepSeq || 0) + 1; { const _sp0 = document.getElementById('actionSpotlight'), _fl0 = document.getElementById('combatFlashOverlay'); if (_sp0) _sp0.classList.remove('on','crit-vignette','stress-vignette'); if (_fl0) _fl0.className = ''; if (window.DDRigEngine && DDRigEngine.clearClashSpotlight) DDRigEngine.clearClashSpotlight(true); }
    window._pendingCombatStart = false;
    selectedSkillId = null;
    armedAoeSkillId = null;
    const _ab = document.getElementById('btnAutoToggle');
    if (_ab) { _ab.classList.remove('active'); _ab.textContent = I18N[G.lang || 'zh'].autoOff; }
  }

  function showHamlet(subTab) {
    if (window.DDAudioSfx && typeof window.DDAudioSfx.setBgmMode === 'function') window.DDAudioSfx.setBgmMode('explore', 1.4);
    clearStageCalloutLayer();
    try {
      const mth = document.getElementById('ddMechToastHost'); if (mth) mth.innerHTML = '';
      const ct = document.getElementById('ddCoachToast'); if (ct) ct.classList.remove('visible');
      if (typeof window._ddClearSettlementOverlay === 'function') window._ddClearSettlementOverlay();
      const shp = document.getElementById('ddStatusHoverPop'); if (shp) { shp.classList.remove('visible'); shp.setAttribute('aria-hidden', 'true'); }
      const tt = document.getElementById('ddTouchTooltip'); if (tt) tt.classList.remove('open');
      const bw = document.getElementById('bossHpBarWrap'); if (bw) bw.classList.add('hidden');
      const fs = document.getElementById('ddFormulaStrip'); if (fs) fs.classList.remove('visible');
      if (window.DDEvents && typeof window.DDEvents.emit === 'function') window.DDEvents.emit('ui:clear_dungeon_overlays', { reason: 'showHamlet' });
    } catch (_eClr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eClr); }
    resetDungeonRuntimeTimers(); if (!G.exp || !G.exp.map) renderDungeonGridMap();
    document.getElementById('dungeonView').classList.add('hidden');
    if (bannerTimer) { clearTimeout(bannerTimer); bannerTimer = null; }
    const _nb = document.getElementById('narrationBanner');
    if (_nb) { _nb.className = ''; _nb.textContent = ''; }
    document.getElementById('hamletView').classList.remove('hidden');
    document.getElementById('tabResumeDungeon').classList.toggle('hidden', !G.exp);
    invalidateHamletTabs();
    updateHamletHud();
    switchHamletTab(subTab || 'secStagecoach');
  }

  function showDungeon() {
    document.getElementById('hamletView').classList.add('hidden');
    document.getElementById('dungeonView').classList.remove('hidden');
    document.documentElement.style.setProperty('--anim-speed', String(speedMult));
    if (!combat && G.exp && G.exp.activeCombat && G.exp.activeCombat.status === 'ongoing' && DDCombat.rehydrateCombatState) {
      try {
        combat = DDCombat.rehydrateCombatState(G.exp.activeCombat);
        if (combat) {
          combat.reactionsByKey = DD_RX_BY_KEY;
          combat.modSettings = getModSettings();
          if (Array.isArray(combat.turnQueue)) {
            while (combat.turnQueue.length) {
              const _tok = combat.turnQueue[0];
              const _u = (combat.heroes || []).find(x => x.uid === _tok.uid) || (combat.enemies || []).find(x => x.uid === _tok.uid);
              if (!_u || _u.dead || _u.isCorpse) combat.turnQueue.shift();
              else break;
            }
          }
          const _resumedHero = (combat.turnQueue && combat.turnQueue.length)
            ? (combat.heroes || []).find(x => !x.dead && x.uid === combat.turnQueue[0].uid)
            : null;
          if (_resumedHero) {
            combat.currentTurn = combat.turnQueue[0];
            inspectHeroUid = _resumedHero.uid;
          } else if (Array.isArray(combat.heroes) && !combat.heroes.some(x => x.uid === inspectHeroUid)) {
            const _aliveH = combat.heroes.find(x => !x.dead) || combat.heroes[0];
            if (_aliveH) inspectHeroUid = _aliveH.uid;
          }
          selectedSkillId = null;
          armedAoeSkillId = null;
          showBanner(isEn() ? 'Resumed active battle!' : '已恢复中断中的战斗！');
          scheduleSafe(() => runUntilHeroTurnAnimated(), 260);
        }
      } catch (e) {
        combat = null;
        G.exp.activeCombat = null;
        showBanner(isEn() ? 'Saved battle state corrupted; returned to dungeon room.' : '战斗恢复状态异常，已安全退回房间！', true);
      }
    }
    setMobileHudCol(combat ? 'hudLeftCol' : 'hudRightCol');
    if (window.__DD_WAKE_STAGE_RAF__) window.__DD_WAKE_STAGE_RAF__();
    renderDungeonAll();
  }

  let _hamletLastPrepSecId = 'secGuild';
  function switchHamletTab(secId) {
    const map = { secStagecoach: 'tabStagecoach', secBlacksmith: 'tabBlacksmith', secGuild: 'tabGuild', secTavern: 'tabTavern', secSanitarium: 'tabSanitarium', secExpedition: 'tabExpedition' };
    const prepSecs = { secGuild: true, secTavern: true, secSanitarium: true };
    if (!map[secId]) return;
    const prepSub = document.getElementById('hamletPrepSubnav');
    const prepHub = document.getElementById('tabPrepHub');
    if (prepSecs[secId]) {
      _hamletLastPrepSecId = secId;
      if (prepSub) prepSub.classList.remove('hidden');
      if (prepHub) prepHub.classList.add('active');
    } else {
      if (prepSub) prepSub.classList.add('hidden');
      if (prepHub) prepHub.classList.remove('active');
    }
    if (window.DDSanctuaryEvoAdvisor && typeof window.DDSanctuaryEvoAdvisor.renderAdvisor === 'function') {
      window.DDSanctuaryEvoAdvisor.renderAdvisor(G);
    }
    if (_hamletActiveSecId === secId && _hamletTabRenderedRev[secId] === _hamletRenderRev) return;
    if (_hamletActiveSecId && _hamletActiveSecId !== secId) {
      const prevSec = document.getElementById(_hamletActiveSecId); if (prevSec) prevSec.classList.add('hidden');
      const prevTab = document.getElementById(map[_hamletActiveSecId]); if (prevTab) prevTab.classList.remove('active');
    } else if (!_hamletActiveSecId) {
      Object.keys(map).forEach(id => {
        if (id === secId) return;
        const el = document.getElementById(id); if (el) el.classList.add('hidden');
        const tb = document.getElementById(map[id]); if (tb) tb.classList.remove('active');
      });
    }
    const sec = document.getElementById(secId); if (sec) sec.classList.remove('hidden');
    const tab = document.getElementById(map[secId]); if (tab) tab.classList.add('active');
    _hamletActiveSecId = secId;
    if (secId === 'secExpedition' && window.DDExpeditionReadinessGuard && typeof window.DDExpeditionReadinessGuard.renderReadinessGuardBar === 'function') window.DDExpeditionReadinessGuard.renderReadinessGuardBar(G, { getMaxHpFn: getHeroMaxHp, onSwitchTab: switchHamletTab });
    if (_hamletTabRenderedRev[secId] === _hamletRenderRev) return;
    if (secId === 'secStagecoach') renderStagecoach();
    else if (secId === 'secBlacksmith') renderBlacksmith();
    else if (secId === 'secGuild') renderGuild();
    else if (secId === 'secTavern') renderTavern();
    else if (secId === 'secSanitarium') renderSanitarium();
    else if (secId === 'secExpedition') renderExpeditionSelect();
    _hamletTabRenderedRev[secId] = _hamletRenderRev;
  }

  function renderGuild() {
    const grid = document.getElementById('guildGrid'); if (!grid) return;
    if (window.DDGuildSquadUpgrade && typeof window.DDGuildSquadUpgrade.renderGuildSquadUpgradeBar === 'function') {
      window.DDGuildSquadUpgrade.renderGuildSquadUpgradeBar(G, {
        onUpgraded: (res) => {
          if (res && res.count > 0) {
            showBanner(isEn() ? `📜 Upgraded skill rank +1 for ${res.count} party hero(es) (cost ${res.spent}🪙).` : `📜 已为 ${res.count} 名出征英雄提升技能阶位 +1（花费 ${res.spent}🪙）。`);
            persist(); updateHamletHud(); renderGuild();
          }
        }
      });
    }
    if (window.DDSanctuaryUX && DDSanctuaryUX.renderGuildWorkbench) {
      DDSanctuaryUX.renderGuildWorkbench(grid, G, {
        ensureHeroRpgFields, getResolveTitle, escapeHtml, isEn,
        onReselect: () => renderGuild(),
      });
    }
    grid.querySelectorAll('[data-guild-up]').forEach(b => {
      b.onclick = () => {
        const h = G.roster.find(x => x.uid === b.dataset.guildUp);
        const curGLv = (G.facilities && G.facilities.guild) || 1;
        const gDisc = Math.max(0.5, 1 - (curGLv - 1) * 0.10);
        if (!h || h.skillLv >= curGLv) { showBanner(isEn() ? `📜 Upgrade the Guild to Lv.${h.skillLv + 1} to unlock higher skill ranks!` : `📜 需升级城镇「英雄公会」至 Lv.${h.skillLv + 1} 解锁更高技能阶位！`, true); return; }
        const cost = Math.round((150 + (h.skillLv - 1) * 90) * gDisc);
        if (G.gold < cost) return;
        G.gold -= cost; h.skillLv++;
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('buff', { gainScale: 0.88 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        persist(); updateHamletHud(); renderGuild();
      };
    });

    grid.querySelectorAll('[data-evo-branch]').forEach(b => {
      b.onclick = () => {
        if (!window.DDMechUiBridge || typeof DDMechUiBridge.selectHeroEvoBranch !== 'function') return;
        const [uid, branchKey] = String(b.dataset.evoBranch || '').split(':');
        const h = G.roster.find(x => x && (x.uid === uid || x.id === uid));
        if (!h) return;
        const res = DDMechUiBridge.selectHeroEvoBranch(h, branchKey);
        if (!res || !res.ok) return;
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.90 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `✨ [${h.en_name || h.zh_name || h.id}] switched evolution branch to [${res.evo.en_name || res.evo.name}]!` : `✨ 【${h.zh_name || h.id}】已切换机制进化分支：【${res.evo.name}】！`);
        persist(); updateHamletHud(); renderGuild();
      };
    });

    grid.querySelectorAll('[data-guild-evo]').forEach(b => {
      b.onclick = () => {
        if (!window.DDSkillEvolution) return;
        const [uid, idxStr, stageStr] = b.dataset.guildEvo.split(':');
        const idx = Number(idxStr), nextStage = Number(stageStr);
        const h = G.roster.find(x => x.uid === uid);
        if (!h) return;
        ensureHeroRpgFields(h);
        const curGLv = (G.facilities && G.facilities.guild) || 1;
        const evos = DDSkillEvolution.getAvailableEvolutions(h, curGLv);
        const ev = evos[idx];
        if (!ev || ev.nextStage !== nextStage || !ev.ready) {
          showBanner(isEn() ? 'Skill rank or Guild level does not meet promotion requirements!' : '技能熟练度或公会等级尚未达到进阶条件！', true);
          return;
        }
        if (G.gold < ev.cost.gold || (G.heirlooms || 0) < ev.cost.heirlooms) {
          showBanner(isEn() ? `Requires ${ev.cost.gold}🪙 + ${ev.cost.heirlooms}🏺 Heirlooms!` : `需要 ${ev.cost.gold}🪙 + ${ev.cost.heirlooms}🏺 传家宝！`, true);
          return;
        }
        G.gold -= ev.cost.gold;
        G.heirlooms -= ev.cost.heirlooms;
        if (nextStage === 1) {
          h.skillEvolution = { stage: 1, s1Idx: idx, s2Idx: null };
        } else {
          h.skillEvolution = { stage: 2, s1Idx: h.skillEvolution.s1Idx, s2Idx: idx };
        }
        const kit = DDSkillEvolution.resolveHeroKit(h);
        if (kit && kit.skills && kit.skills.length) h.skills = kit.skills;
        h.hp = Math.min(getHeroMaxHp(h), h.hp);
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx(nextStage >= 2 ? 'stage2_awaken' : 'virtue_chime', { gainScale: 0.96 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `👑 [${h.en_name || h.zh_name}] completed ${nextStage === 1 ? 'Tier-1' : 'Tier-2 Ultimate'} promotion! Unlocked [${kit.spec.en || kit.spec.zh}] & passive [${kit.passive.en || kit.passive.zh}]!` : `👑 【${h.zh_name}】在冒险者工会完成${nextStage === 1 ? '一阶' : '二阶终极'}进阶！习得【${kit.spec.zh}】与流派被动「${kit.passive.zh}」，全部5个技能风格已重构！`);
        persist(); updateHamletHud(); renderGuild();
      };
    });
    if (window.DDAbyssPrestige && typeof window.DDAbyssPrestige.renderAbyssPrestigePanel === 'function') {
      window.DDAbyssPrestige.renderAbyssPrestigePanel();
    }
  }

  function renderTavern() {
    const grid = document.getElementById('tavernGrid'); if (!grid) return;
    if (window.DDSquadRecoveryBar && typeof window.DDSquadRecoveryBar.renderTavernRecoveryBar === 'function') {
      window.DDSquadRecoveryBar.renderTavernRecoveryBar(G, {
        onRecovered: (res) => {
          if (res && res.count > 0) {
            showBanner(isEn() ? `🍺 Emergency Stress Relief -25 applied to ${res.count} hero(es) (cost ${res.spent}🪙).` : `🍺 已为 ${res.count} 名出征英雄应急减压 -25（花费 ${res.spent}🪙）。`);
            persist(); updateHamletHud(); renderTavern();
          }
        }
      });
    }
    const en = isEn();
    const sanLv = (G.facilities && G.facilities.sanitarium) || 1;
    const disc = Math.max(0.4, 1 - (sanLv - 1) * 0.12);
    const earlySafe = (Number(G.week) || 1) <= 5;
    const earlyFree = earlySafe && (Number(G.gold) || 0) < 260;
    const cDrink = earlyFree ? 0 : Math.round(90 * disc * (earlySafe ? 0.5 : 1));
    const cPray = earlyFree ? 0 : Math.round(120 * disc * (earlySafe ? 0.5 : 1));
    const earlyTag = earlyFree ? (en ? ' · 🛡️Free' : ' · 🛡️免单') : (earlySafe ? (en ? ' · 🛡️-50%' : ' · 🛡️新手半价') : '');
    grid.innerHTML = G.roster.map(h => {
      ensureHeroRpgFields(h);
      const st = h.stress || 0;
      return `<div class="facility-card">
        <div class="facility-head">
          <img src="${escapeHtml(h.sprite)}" alt="${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}">
          <div>
            <div style="font-size:13.5px;font-weight:900;color:var(--gold-hi)">${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}</div>
            <div class="c-sub">${getResolveTitle(h.level)} · ${en ? 'Stress' : '当前压力'} <b style="color:${st >= 80 ? '#ff6b6b' : '#b197fc'}">${st}/200</b></div>
          </div>
        </div>
        <div class="facility-btns">
          <button class="q-btn q-btn-gold" data-tav-drink="${h.uid}" ${(st <= 0 || h._drankWeek === G.week || G.gold < cDrink) ? 'disabled' : ''}>${h._drankWeek === G.week ? (en ? '✅ Ale Used This Week' : '✅ 本周已饮酒') : (en ? `🍺 Quick Ale -35 (${cDrink}🪙${earlyTag})` : `🍺 应急畅饮 -35压 (${cDrink}🪙${earlyTag})`)}</button>
          <button class="q-btn q-btn-mint" data-tav-pray="${h.uid}" ${((G.restingUids || []).includes(h.uid) || G.gold < cPray) ? 'disabled' : ''}>${(G.restingUids || []).includes(h.uid) ? (en ? '⛪ Resting This Week' : '🍺 周目休养中') : (en ? `⛪ Weekly Rest (${cPray}🪙${earlyTag})` : `⛪ 驻留修道院·周目清压 (${cPray}🪙${earlyTag})`)}</button>
        </div>
      </div>`;
    }).join('');
    grid.querySelectorAll('[data-tav-drink]').forEach(b => {
      b.onclick = () => {
        const h = G.roster.find(x => x.uid === b.dataset.tavDrink);
        if (!h || (h.stress || 0) <= 0 || h._drankWeek === G.week || G.gold < cDrink) return;
        G.gold -= cDrink; h.stress = Math.max(0, (h.stress || 0) - 35); if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') h.resolveState = null; h._drankWeek = G.week;
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('heal', { gainScale: 0.80 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `🍺 ${h.en_name || h.zh_name} had a quick ale (-35 Stress; 1/week).` : `🍺 ${h.zh_name} 应急小酌，压力 -35（每周限 1 次，深度清压请驻留周目休养）。`);
        persist(); updateHamletHud(); renderTavern();
      };
    });
    grid.querySelectorAll('[data-tav-pray]').forEach(b => {
      b.onclick = () => {
        const h = G.roster.find(x => x.uid === b.dataset.tavPray);
        const restMax = ((G.facilities && G.facilities.sanitarium) || 1) + 1;
        if (!Array.isArray(G.restingUids)) G.restingUids = [];
        if (!h || G.restingUids.includes(h.uid) || G.gold < cPray) return;
        if (G.restingUids.length >= restMax) { showBanner(isEn() ? `⛪ Rest slots full (${restMax} max) — upgrade Sanitarium!` : `⛪ 休养槽位已满（${restMax}人），请升级疗养院设施！`, true); return; }
        G.gold -= cPray;
        G.restingUids.push(h.uid);
        G.partyUids = G.partyUids.filter(u => u !== h.uid);
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('camp_rest', { gainScale: 0.78 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `⛪ ${h.en_name || h.zh_name} is resting at the Abbey (full HP, -80 Stress & cured next week). Rotate another hero in!` : `⛪ ${h.zh_name} 已驻留修道院（下周自动满血、压力 -80 并痊愈），请轮换其他英雄出征！`);
        persist(); updateHamletHud(); renderTavern();
      };
    });
    if (window.DDPrepWardPolish && typeof window.DDPrepWardPolish.enhanceTavernPanel === 'function') {
      window.DDPrepWardPolish.enhanceTavernPanel(G);
    }
  }


  // ===== UNIFIED CONFIRM MODAL & UNIT/SKILL DETAIL DRAWER =====
  let _confirmCb = null;
  function sanitizeConfirmModalHtml(rawHtml) {
    const ALLOWED_TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'BR', 'SPAN', 'DIV', 'P', 'SMALL', 'CODE', 'UL', 'OL', 'LI']);
    const s = String(rawHtml || '');
    if (typeof document === 'undefined' || !document.createElement) {
      return s.replace(/<[^>]*>/g, '');
    }
    const tpl = document.createElement('template');
    tpl.innerHTML = s;
    const walk = (node) => {
      const children = Array.from(node.childNodes || []);
      for (let i = 0; i < children.length; i++) {
        const ch = children[i];
        if (ch.nodeType === 1) {
          const tag = String(ch.tagName || '').toUpperCase();
          if (!ALLOWED_TAGS.has(tag)) {
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'SVG' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
              ch.remove();
            } else {
              const txt = document.createTextNode(ch.textContent || '');
              ch.replaceWith(txt);
            }
            continue;
          }
          const attrs = Array.from(ch.attributes || []);
          for (let a = 0; a < attrs.length; a++) {
            const an = String(attrs[a].name || '').toLowerCase();
            if (an !== 'class') ch.removeAttribute(attrs[a].name);
          }
          walk(ch);
        } else if (ch.nodeType === 8) {
          ch.remove();
        }
      }
    };
    walk(tpl.content);
    return tpl.innerHTML;
  }
  window.__DD_SANITIZE_CONFIRM_HTML__ = sanitizeConfirmModalHtml;
  let _confirmPrevFocus = null;
  function openConfirmModal(title, bodyHtml, onConfirm) {
    const modal = document.getElementById('confirmActionModal');
    if (!modal) { if (onConfirm) onConfirm(); return; }
    _confirmPrevFocus = (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.focus === 'function') ? document.activeElement : null;
    document.getElementById('confirmActionTitle').textContent = title || (isEn() ? '⚠️ Confirm Action' : '⚠️ 确认操作');
    document.getElementById('confirmActionBody').innerHTML = sanitizeConfirmModalHtml(bodyHtml);
    _confirmCb = onConfirm || null;
    modal.classList.remove('hidden');
    const cCancel = document.getElementById('btnConfirmCancel');
    if (cCancel && typeof cCancel.focus === 'function') {
      try { cCancel.focus(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
  }
  function closeConfirmModal() {
    const modal = document.getElementById('confirmActionModal');
    if (modal) modal.classList.add('hidden');
    _confirmCb = null;
    const prev = _confirmPrevFocus;
    _confirmPrevFocus = null;
    if (prev && prev.isConnected && prev.offsetParent !== null && typeof prev.focus === 'function') {
      try { prev.focus(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
  }
  window.openConfirmModal = openConfirmModal;
  window.closeConfirmModal = closeConfirmModal;
  {
    const cCancel = document.getElementById('btnConfirmCancel');
    const cOk = document.getElementById('btnConfirmOk');
    const cModal = document.getElementById('confirmActionModal');
    if (cCancel) cCancel.onclick = closeConfirmModal;
    if (cOk) cOk.onclick = () => { const fn = _confirmCb; closeConfirmModal(); if (fn) fn(); };
    if (cModal) cModal.onclick = (e) => { if (e.target.id === 'confirmActionModal') closeConfirmModal(); };
  }

  function formatRanksText(ranks) {
    if (!Array.isArray(ranks) || !ranks.length) return isEn() ? 'Any' : '任意';
    return ranks.map(r => 'R' + r).join('/');
  }
  function getSkillRoleClass(sk) {
    const effs = (sk && sk.effects) || [];
    const sc = (sk && sk.targetScope) || 'single';
    if (sk && (sk.type === 'heal' || effs.some(e => e && (e.type === 'heal' || e.type === 'hot' || e.type === 'sacrificeSummonHeal')))) return 'role-heal';
    if (sk && (sk.dmgMax || 0) > 0) return 'role-attack';
    if (sc === 'self' || sc === 'ally' || sc === 'all_allies' || (sk && sk.type === 'buff')) return 'role-buff';
    return 'role-control';
  }
  function renderDDRankPips(sk) {
    const fromSet = new Set(Array.isArray(sk.fromRanks) && sk.fromRanks.length ? sk.fromRanks : [1, 2, 3, 4]);
    const tgtSet = new Set(Array.isArray(sk.targetRanks) && sk.targetRanks.length ? sk.targetRanks : [1, 2, 3, 4]);
    const sc = sk.targetScope || 'single';
    const isAlly = sc === 'self' || sc === 'ally' || sc === 'all_allies';
    const isAoe = sc === 'all' || sc === 'front2' || sc === 'back2' || sc === 'all_allies';
    const fromPips = [4, 3, 2, 1].map(r => `<i class="dd-pip ${fromSet.has(r) ? 'on-from' : ''}"></i>`).join('');
    let tgtHtml = '';
    if (sc === 'self') {
      tgtHtml = `<span class="dd-pip-group"><i class="dd-pip on-ally" title="${isEn() ? 'Self' : '自身'}"></i></span>`;
    } else {
      const order = isAlly ? [4, 3, 2, 1] : [1, 2, 3, 4];
      const cls = isAlly ? 'on-ally' : 'on-enemy';
      tgtHtml = `<span class="dd-pip-group ${isAoe ? ('is-aoe ' + (isAlly ? 'is-ally' : 'is-enemy')) : ''}">${order.map(r => `<i class="dd-pip ${tgtSet.has(r) ? cls : ''}"></i>`).join('')}</span>`;
    }
    const tip = isEn()
      ? `Pos ${formatRanksText(sk.fromRanks)} -> Target ${formatRanksText(sk.targetRanks)}`
      : `施放位 ${formatRanksText(sk.fromRanks)} → 目标位 ${formatRanksText(sk.targetRanks)}`;
    return `<span class="dd-rank-matrix" title="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}"><span class="dd-pip-group">${fromPips}</span><span class="dd-pip-arrow">▸</span>${tgtHtml}</span>`;
  }
  function renderDDStatStrip(sk) {
    const _en = isEn();
    const effs = sk.effects || [];
    const cells = [];
    if ((sk.dmgMax || 0) > 0) cells.push({ k: _en ? 'DMG' : '伤害', v: `${sk.dmgMin}-${sk.dmgMax}`, c: 'v-dmg' });
    const healEf = effs.find(e => e && (e.type === 'heal' || e.type === 'sacrificeSummonHeal'));
    if (healEf) cells.push({ k: _en ? 'HEAL' : '治疗', v: `${healEf.min || 4}-${healEf.max || 8}`, c: 'v-heal' });
    if (sk.acc) cells.push({ k: _en ? 'ACC' : '精准', v: `${sk.acc}`, c: '' });
    if (sk.crit) cells.push({ k: _en ? 'CRIT' : '暴击', v: `+${sk.crit}%`, c: 'v-crit' });
    if (sk.stress) cells.push({ k: _en ? 'STR' : '压力', v: `+${sk.stress}`, c: 'v-str' });
    if (sk.cooldown) cells.push({ k: _en ? 'CD' : '冷却', v: _en ? `${sk.cooldown}T` : `${sk.cooldown}回`, c: 'v-cd' });
    const scopeMap = _en
      ? { single: 'Single', self: 'Self', ally: '1 Ally', all_allies: 'Party', all: 'All Foes', front2: 'Front 2', back2: 'Back 2' }
      : { single: '单体', self: '自身', ally: '友军', all_allies: '全队', all: '全体', front2: '前2位', back2: '后2位' };
    cells.push({ k: '', v: scopeMap[sk.targetScope || 'single'] || (sk.targetScope || 'single'), c: 'v-cd' });
    return `<div class="dd-stat-strip">${cells.map(it => `<span class="dd-stat-cell">${it.k ? `<span class="dd-stat-k">${it.k}</span>` : ''}<span class="dd-stat-v ${it.c}">${it.v}</span></span>`).join('')}</div>`;
  }
  window.DDRenderRankPips = renderDDRankPips;
  window.DDGetSkillRoleClass = getSkillRoleClass;
  window.DDOpenUnitDetailModal = (u, skId) => openUnitDetailModal(u, skId);
  function formatSkillEffectsSummary(sk) {
    const _en = isEn();
    const effs = sk.effects || [];
    const tags = [];
    if (sk.dmgMax > 0) tags.push(`${_en ? 'DMG' : '伤害'} ${sk.dmgMin}-${sk.dmgMax}`);
    if (sk.acc) tags.push(`${_en ? 'ACC' : '精准'} ${sk.acc}`);
    if (sk.crit) tags.push(`${_en ? '💥 CRIT' : '💥 暴击'} +${sk.crit}%`);
    if (sk.cooldown) tags.push(_en ? `⏳ CD ${sk.cooldown}T` : `⏳ 冷却 ${sk.cooldown}回合`);
    if (sk.stress) tags.push(`${_en ? '💢 Stress' : '💢 压力'} +${sk.stress}`);
    const scopeMap = _en
      ? { single: 'Single', self: 'Self', ally: '1 Ally', all_allies: 'All Allies', all: 'All Enemies', front2: 'Front 2', back2: 'Back 2' }
      : { single: '单体', self: '自身', ally: '单体友军', all_allies: '全体友军', all: '全体敌人', front2: '前排2人', back2: '后排2人' };
    tags.push(`📍 ${scopeMap[sk.targetScope || 'single'] || sk.targetScope}`);
    const efNames = _en ? {
      bleed: 'Bleed', blight: 'Blight', burn: 'Burn', shock: 'Shock', freeze: 'Freeze', sunder: 'Sunder', void: 'Void', curse: 'Curse',
      stun: 'Stun', charm: 'Charm', mark: 'Mark', riposte: 'Riposte', guard: 'Guard', stealth: 'Stealth', heal: 'Heal', stressHeal: 'Stress Heal',
      cureDots: 'Cleanse DoT', armorPierce: 'Armor Pierce', bonusVsMarked: 'vs Marked', bonusVsBoss: 'vs Boss', lifesteal: 'Lifesteal',
      summon: 'Summon', cloneEcho: 'Clone Echo', detonateDot: 'Detonate Burn', push: 'Push', pull: 'Pull', shuffle: 'Shuffle',
      selfMove: 'Move', killGoldBonus: 'Kill Bounty', stealGold: 'Steal Gold', stealBuff: 'Steal Buff', purgeBuffs: 'Purge Buffs'
    } : {
      bleed: '流血', blight: '剧毒', burn: '灼烧', shock: '感电', freeze: '冻结', sunder: '破甲', void: '虚空', curse: '诅咒',
      stun: '眩晕', charm: '魅惑', mark: '标记', riposte: '反击', guard: '援护', stealth: '潜行', heal: '治疗', stressHeal: '减压',
      cureDots: '净化DoT', armorPierce: '穿甲', bonusVsMarked: '对标记增伤', bonusVsBoss: '对首领增伤', lifesteal: '吸血',
      summon: '召唤', cloneEcho: '分身追击', detonateDot: '引爆灼烧', push: '击退', pull: '拉近', shuffle: '打乱阵型',
      selfMove: '位移', killGoldBonus: '斩杀赏金', stealGold: '窃金', stealBuff: '窃取增益', purgeBuffs: '驱散增益'
    };
    effs.forEach(ef => {
      const nm = efNames[ef.type];
      if (!nm) return;
      if (ef.type === 'heal') tags.push(`${_en ? '💚 Heal' : '💚 治疗'} ${ef.min || 4}-${ef.max || 8}`);
      else if (ef.type === 'stressHeal') tags.push(`${_en ? '✨ Stress' : '✨ 减压'} -${ef.val || 8}`);
      else if (ef.type === 'bonusVsMarked') tags.push(`${_en ? 'vs Marked' : '对标记'} +${Math.round((ef.val || 0.5) * 100)}%`);
      else if (ef.type === 'bleed' || ef.type === 'blight' || ef.type === 'burn') tags.push(`🔥 ${nm} ${ef.dmg || 2}${_en ? '/T×' : '/回合×'}${ef.dur || 3}`);
      else tags.push(`★ ${nm}`);
    });
    return tags;
  }

  function openUnitDetailModal(unit, focusSkillId) {
    try { const _hp = document.getElementById('ddStatusHoverPop'); if (_hp) { _hp.classList.remove('visible', 'show'); _hp.style.display = ''; } } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    const modal = document.getElementById('unitDetailModal');
    const box = document.getElementById('unitDetailContent');
    if (!modal || !box || !unit) return;
    const isEnemy = unit.side === 'enemy' || unit.tier != null;
    const st = unit.stats || unit;
    const maxHp = isEnemy ? (unit.maxHp || 30) : (unit.maxHp || getHeroMaxHp(unit));
    const curHp = unit.hp != null ? unit.hp : maxHp;
    const prefStr = Array.isArray(unit.prefRanks) && unit.prefRanks.length ? unit.prefRanks.map(r => 'R' + r).join(' / ') : (isEn() ? 'Any' : '任意');
    const fpObj = (DD_HERO_BY_ID[unit.id] && DD_HERO_BY_ID[unit.id].fixedPassive) || unit.fixedPassive || null;
    const passiveText = fpObj ? (isEn() ? `${(fpObj.en_name || fpObj.en || fpObj.name) ? (fpObj.en_name || fpObj.en || fpObj.name) + ': ' : ''}${fpObj.en_desc || fpObj.descEn || fpObj.desc || ''}` : `${fpObj.name ? fpObj.name + '：' : ''}${fpObj.desc || ''}`) : (isEn() ? (unit.passiveEn || (DD_HERO_BY_ID[unit.id] && DD_HERO_BY_ID[unit.id].passiveEn) || unit.passiveZh || (DD_HERO_BY_ID[unit.id] && DD_HERO_BY_ID[unit.id].passiveZh) || '') : (unit.passiveZh || (DD_HERO_BY_ID[unit.id] && DD_HERO_BY_ID[unit.id].passiveZh) || ''));
    const resObj = unit.res || st.res || {};
    const resHtml = Object.keys(resObj).length ? `
      <div class="dd-res-strip">
        <div class="dd-res-item"><span class="dd-res-k">${isEn() ? 'Stun' : '晕抗'}</span><span class="dd-res-v">${resObj.stun || 0}%</span></div>
        <div class="dd-res-item"><span class="dd-res-k">${isEn() ? 'Bleed' : '血抗'}</span><span class="dd-res-v">${resObj.bleed || 0}%</span></div>
        <div class="dd-res-item"><span class="dd-res-k">${isEn() ? 'Blight' : '毒抗'}</span><span class="dd-res-v">${resObj.blight || 0}%</span></div>
        <div class="dd-res-item"><span class="dd-res-k">${isEn() ? 'Burn' : '火抗'}</span><span class="dd-res-v">${resObj.burn || 0}%</span></div>
        <div class="dd-res-item"><span class="dd-res-k">${isEn() ? 'Debuff' : '弱抗'}</span><span class="dd-res-v">${resObj.debuff || 0}%</span></div>
        <div class="dd-res-item"><span class="dd-res-k">${isEn() ? 'Move' : '移抗'}</span><span class="dd-res-v">${resObj.move || 0}%</span></div>
      </div>` : '';
    const activeStatuses = collectUnitStatuses(unit);
    const statusHtml = activeStatuses.length ? `
      <div style="margin-bottom:10px;padding:8px 10px;border-radius:10px;background:rgba(16,10,30,0.85);border:1px solid #593e86;">
        <div style="font-size:11.5px;font-weight:900;color:#ffe082;margin-bottom:6px;">${isEn() ? `⚡ Active Statuses (${activeStatuses.length})` : `⚡ 当前激活状态（共 ${activeStatuses.length} 项）`}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${activeStatuses.map(s => { const _lbl = (isEn() ? s.en : s.zh) + (s.cnt > 0 ? ' · ' + s.cnt : ''); const _dsc = (isEn() ? s.descEn : s.descZh) || ''; return `<span class="detail-pill" tabindex="0" data-st-label="${escapeHtml(_lbl)}" data-st-desc="${escapeHtml(_dsc)}" style="display:inline-flex;align-items:center;gap:4px;">${s.icon ? `<span>${s.icon}</span>` : `<img src="${resolveVfxPath(s.vfx)}" style="width:16px;height:16px;object-fit:contain;">`}${escapeHtml(_lbl)}</span>`; }).join('')}
        </div>
      </div>` : '';
    let modalTraitsHtml = '';
    if (!isEnemy) {
      const mEvoKit = (window.DDSkillEvolution && DDSkillEvolution.resolveHeroKit) ? DDSkillEvolution.resolveHeroKit(unit) : null;
      const mEvoPassive = mEvoKit ? mEvoKit.passive : null;
      const mLines = [];
      if (mEvoPassive) {
        mLines.push(isEn() ? `<div class="trait-passive-line">✨ <b>Path Passive [${escapeHtml(mEvoPassive.en || mEvoPassive.zh)}]</b>: ${escapeHtml(mEvoPassive.descEn || mEvoPassive.desc)}${mEvoKit.kitSummary ? ` (${escapeHtml(mEvoKit.kitSummary)})` : ''}</div>` : `<div class="trait-passive-line">✨ <b>流派被动【${escapeHtml(mEvoPassive.zh)}】</b>：${escapeHtml(mEvoPassive.desc)}${mEvoKit.kitSummary ? `（${escapeHtml(mEvoKit.kitSummary)}）` : ''}</div>`);
      }
      if (unit.resolveState && (unit.resolveState.zh || unit.resolveState.en)) {
        const isV = unit.resolveState.type === 'virtue';
        const rName = isEn() ? (unit.resolveState.en || unit.resolveState.zh) : unit.resolveState.zh;
        const rDesc = isEn() ? (unit.resolveState.descEn || unit.resolveState.desc) : unit.resolveState.desc;
        mLines.push(`<div style="color:${isV ? '#7ef5b8' : '#fda4af'};font-size:11.5px;">${isV ? (isEn() ? '✨ <b>Virtue' : '✨ <b>美德状态') : (isEn() ? '😱 <b>Affliction' : '😱 <b>折磨状态')}${isEn() ? ' [' : '【'}${escapeHtml(rName)}${isEn() ? ']</b>' : '】</b>'}${rDesc ? (isEn() ? ': ' : '：') + escapeHtml(rDesc) : ''}</div>`);
      }
      const mPills = window.DDSystems ? [
        ...(unit.posQuirks || []).map(q => {
          const def = DDSystems.DD_QUIRK_BY_ID[q.id];
          if (!def) return '';
          const qNm = isEn() ? (def.en || def.zh) : def.zh;
          const qDs = isEn() ? (def.descEn || def.desc) : def.desc;
          return `<span class="prog-pill prog-pos">${q.locked ? '🔒' : '★'}${escapeHtml(qNm)}<span class="trait-pill-desc">(${escapeHtml(qDs)})</span></span>`;
        }),
        ...(unit.negQuirks || []).map(q => {
          const def = DDSystems.DD_QUIRK_BY_ID[typeof q === 'string' ? q : q.id];
          if (!def) return '';
          const qNm = isEn() ? (def.en || def.zh) : def.zh;
          const qDs = isEn() ? (def.descEn || def.desc) : def.desc;
          return `<span class="prog-pill prog-neg"><svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ${escapeHtml(qNm)}<span class="trait-pill-desc">(${escapeHtml(qDs)})</span></span>`;
        }),
        ...(unit.diseases || []).map(d => {
          const def = DDSystems.DD_QUIRK_BY_ID[typeof d === 'string' ? d : d.id];
          if (!def) return '';
          const dNm = isEn() ? (def.en || def.zh) : def.zh;
          const dDs = isEn() ? (def.descEn || def.desc) : def.desc;
          return `<span class="prog-pill prog-dis">☣️${escapeHtml(dNm)}<span class="trait-pill-desc">(${escapeHtml(dDs)})</span></span>`;
        }),
      ].filter(Boolean).join('') : '';
      if (mLines.length || mPills) {
        modalTraitsHtml = `<div class="trait-inline-box" style="margin-bottom:10px;">${mLines.join('')}${mPills ? `<div class="trait-inline-row">${mPills}</div>` : ''}</div>`;
      }
    } else if (Array.isArray(unit.affixes) && unit.affixes.length && window.DDCombat && DDCombat.DD_ENEMY_AFFIXES) {
      const afItems = unit.affixes.map(aid => {
        const af = DDCombat.DD_ENEMY_AFFIXES[aid];
        return af ? `<div style="font-size:11.5px;color:#fde68a;">${af.icon} <b>${escapeHtml(isEn() ? af.en : af.zh)}</b>${isEn() ? ': ' : '：'}${escapeHtml(isEn() ? (af.descEn || af.desc) : af.desc)}</div>` : '';
      }).filter(Boolean).join('');
      if (afItems) {
        modalTraitsHtml = `<div class="trait-inline-box" style="margin-bottom:10px;border-color:rgba(251,191,36,0.45);">${afItems}</div>`;
      }
    }
        const degradeBanner = (!isEnemy && unit.isDegraded) ? `
      <div style="margin-bottom:10px;padding:8px 10px;border-radius:10px;background:rgba(184,42,78,0.22);border:1.5px solid #e0526c;font-size:12px;color:#ffd0dc;">
        ${isEn() ? '⚠️ <b>Compute Throttled · Workwear</b>: Reduced HP/DMG with +25% Loot Gold. Visit the <b>🏥 Sanitarium</b> (400🪙) to Awaken Full Form & skills!' : '⚠️ <b>算力降频 · 工装态</b>：当前为降频状态（HP/伤害小幅受限，战利品金币 +25%）。可前往 <b>🏥 疗养院</b> 花费 400🪙 进行「算力觉醒」，恢复 4K 完整体与满额技能！'}
      </div>` : ((!isEnemy && (unit.awakened || unit.awakenedFromDegrade)) ? `<div style="margin-bottom:10px;padding:6px 10px;border-radius:10px;background:rgba(82,224,157,0.16);border:1.5px solid #4ad295;font-size:12px;color:#b8f3d4;">${isEn() ? '✨ <b>Awakened Full Form</b>: Awakened from throttled state — permanent +5% CRIT bonus!' : '✨ <b>觉醒完整体</b>：已从算力降频觉醒，永久获得暴击 +5% 加成！'}</div>` : '');

    const skillsHtml = (unit.skills || []).map(sk => {
      const isFocus = focusSkillId && sk.id === focusSkillId;
      const roleCls = getSkillRoleClass(sk);
      const pipMatrix = renderDDRankPips(sk);
      const statStrip = renderDDStatStrip(sk);
      return `
        <div class="detail-skill-card ${roleCls} ${isFocus ? 'highlight' : ''}">
          <div class="detail-skill-head">
            <div class="dd-sk-title-wrap">${(!isEnemy && window.DDSkillIcons && typeof window.DDSkillIcons.renderSkillIcon === 'function') ? window.DDSkillIcons.renderSkillIcon(sk, unit, sk.icon, 24) : ''}<span class="dd-sk-title-txt">${escapeHtml(isEn() ? (sk.en_name || sk.en || sk.nameEn || sk.name) : sk.name)}</span></div>
            ${pipMatrix}
          </div>
          ${statStrip}
          <div class="dd-sk-desc-body">${(() => { const _sd = isEn() ? (sk.en_desc || sk.descEn || sk.enDesc || sk.desc || 'No additional description') : (sk.desc || '无额外描述'); return window.DDFormatSkillDescHtml ? window.DDFormatSkillDescHtml(_sd) : escapeHtml(_sd); })()}</div>
        </div>`;
    }).join('');

    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <strong style="font-size:16px;color:#ffe799;"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px;margin-right:4px"><path d="M2.5 3.5h4a2 2 0 0 1 2 2v8a1.5 1.5 0 0 0-1.5-1.5h-4.5zM13.5 3.5h-4a2 2 0 0 0-2 2v8a1.5 1.5 0 0 1 1.5-1.5h4.5z"/></svg>${escapeHtml(isEn() ? (unit.en_name || unit.zh_name) : unit.zh_name)} · ${isEnemy ? (unit.tier === 'boss' ? (isEn() ? '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px;margin-right:3px"><path d="M2 12l1.2-6.5L6.5 8 8 4l1.5 4 3.3-2.5L14 12z"/></svg>Boss' : '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px;margin-right:3px"><path d="M2 12l1.2-6.5L6.5 8 8 4l1.5 4 3.3-2.5L14 12z"/></svg>首领') : (unit.tier === 'elite' ? (isEn() ? '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px;margin-right:3px"><path d="M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.2L8 11.4 4.3 13.4l.8-4.2L2 6.3l4.2-.5z"/></svg>Elite' : '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px;margin-right:3px"><path d="M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.2L8 11.4 4.3 13.4l.8-4.2L2 6.3l4.2-.5z"/></svg>精英') : (isEn() ? 'Enemy' : '敌方单位'))) : (isEn() ? (unit.classEn || unit.classZh || 'Adventurer') : (unit.classZh || '冒险者'))}</strong>
        <button class="q-btn q-btn-coral" id="btnCloseUnitDetail"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ${isEn() ? 'Close' : '关闭'}</button>
      </div>
      <div class="detail-hero-top">
        <img src="${escapeHtml(unit.sprite)}" class="detail-hero-img" alt="${escapeHtml(isEn() ? (unit.en_name || unit.zh_name) : unit.zh_name)}">
        <div style="flex:1;min-width:200px;">
          ${(() => {
            const bSpd = st.spd || unit.spd || 5, bDdg = st.dodge || unit.dodge || 0, bProt = st.prot || unit.prot || 0;
            const liveFn = (window.DDCombat && typeof DDCombat.getStat === 'function' && combat) ? (k, fb) => DDCombat.getStat(unit, k, combat) : (_, fb) => fb;
            const lSpd = liveFn('spd', bSpd), lDdg = liveFn('dodge', bDdg), lProt = liveFn('prot', bProt);
            const _uEn = isEn();
            const fmtS = (l, b, suf) => (l !== b ? `${l}${suf} <span style="color:#a7f3d0;font-weight:700;">(${_uEn ? 'Base ' : '基础'}${b}${suf})</span>` : `${l}${suf}`);
            return `<div style="font-size:12.5px;color:#e4daf8;margin-bottom:4px;">HP <b>${curHp}/${maxHp}</b> · ${_uEn ? 'SPD' : '速度'} <b>${fmtS(lSpd, bSpd, '')}</b> · ${_uEn ? 'DODGE' : '闪避'} <b>${fmtS(lDdg, bDdg, '')}</b> · ${_uEn ? 'PROT' : '护甲'} <b>${fmtS(lProt, bProt, '%')}</b>${!isEnemy ? ` · ${_uEn ? 'Stress' : '压力'} <b>${unit.stress || 0}/200</b>` : ''}</div>`;
          })()}
          <div style="font-size:12px;color:#b8f3d4;margin-bottom:4px;"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px;margin-right:3px"><circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2"/></svg>${isEn() ? 'Preferred Pos: ' : '推荐站位：'}<b>${prefStr}</b>${unit.rank ? (isEn() ? ` (Current R${unit.rank})` : `（当前 R${unit.rank}）`) : ''}</div>
          ${passiveText ? `<div style="font-size:12px;color:#ffd166;line-height:1.45;"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px;margin-right:3px"><path d="M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.2L8 11.4 4.3 13.4l.8-4.2L2 6.3l4.2-.5z"/></svg>${isEn() ? 'Innate Passive: ' : '专属被动：'}${passiveText}</div>` : ''}
        </div>
      </div>
      ${degradeBanner}
      ${modalTraitsHtml}
      ${(window.DDCombatTooltip && DDCombatTooltip.renderUnitDetailMechHtml) ? DDCombatTooltip.renderUnitDetailMechHtml(unit, isEn()) : ''}
      ${resHtml}
      ${statusHtml}
      <div style="font-size:13px;font-weight:900;color:#ffe799;margin-bottom:6px;"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px;margin-right:3px"><path d="M13 3L6.5 9.5M10 3h3v3M4.5 7.5l4 4M3 13l2.5-2.5"/></svg>${isEn() ? `Skill Details (${(unit.skills || []).length})` : `技能效果详情（${(unit.skills || []).length} 项）`}</div>
      ${skillsHtml || `<div class="c-sub">${isEn() ? 'No skill details available' : '暂无技能信息'}</div>`}
    `;
    modal.classList.remove('hidden');
    document.getElementById('btnCloseUnitDetail').onclick = () => modal.classList.add('hidden');
    modal.onclick = (e) => { if (e.target.id === 'unitDetailModal') modal.classList.add('hidden'); };
  }

  function renderSanitarium() {
    const grid = document.getElementById('sanitariumGrid'); if (!grid) return;
    if (window.DDSquadRecoveryBar && typeof window.DDSquadRecoveryBar.renderSanitariumRecoveryBar === 'function') {
      window.DDSquadRecoveryBar.renderSanitariumRecoveryBar(G, {
        getHeroMaxHp,
        onRecovered: (res) => {
          if (res && res.count > 0) {
            showBanner(isEn() ? `💉 Fully healed injuries & diseases for ${res.count} party hero(es) (cost ${res.spent}🪙).` : `💉 已为 ${res.count} 名出征英雄伤病全愈（花费 ${res.spent}🪙）。`);
            persist(); updateHamletHud(); renderSanitarium();
          }
        }
      });
    }
    const en = isEn();
    const sanLv = (G.facilities && G.facilities.sanitarium) || 1;
    const disc = Math.max(0.4, 1 - (sanLv - 1) * 0.12);
    const earlySafe = (Number(G.week) || 1) <= 3;
    const earlyFree = earlySafe && (Number(G.gold) || 0) < 260;
    const cHeal = earlyFree ? 0 : Math.round(100 * disc * (earlySafe ? 0.5 : 1));
    const cTonic = Math.round(180 * disc);
    const healTag = earlyFree ? (en ? ' · 🛡️Free' : ' · 🛡️免单') : (earlySafe ? (en ? ' · 🛡️-50%' : ' · 🛡️新手半价') : '');
    grid.innerHTML = G.roster.map(h => {
      ensureHeroRpgFields(h);
      const maxHp = getHeroMaxHp(h);
      const hasDisease = Array.isArray(h.diseases) && h.diseases.length > 0;
      const fullHp = h.hp >= maxHp && !h.injured && !hasDisease;
      const hasTonic = (h.tonicResBonus || 0) > 0;
      return `<div class="facility-card">
        <div class="facility-head">
          <img src="${escapeHtml(h.sprite)}" alt="${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}">
          <div>
            <div style="font-size:13.5px;font-weight:900;color:var(--gold-hi)">${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}</div>
            <div class="c-sub">HP ${h.hp}/${maxHp} · ${hasTonic ? (en ? '🧪 Tonic +12% RES' : '🧪 已服全抗性+12%药剂') : (en ? 'No Tonic' : '未服用抗性药剂')}</div>
          </div>
        </div>
        <div class="facility-btns">
          <button class="q-btn q-btn-mint" data-san-heal="${h.uid}" ${(fullHp || G.gold < cHeal) ? 'disabled' : ''}>${en ? `💉 Full Heal (${cHeal}🪙${healTag})` : `💉 伤病全愈 (${cHeal}🪙${healTag})`}</button>
          <button class="q-btn q-btn-gold" data-san-tonic="${h.uid}" ${(hasTonic || G.gold < cTonic) ? 'disabled' : ''}>${hasTonic ? (en ? '✅ Tonic Ready' : '✅ 药剂已生效') : (en ? `🧪 +12% RES Tonic (${cTonic}🪙)` : `🧪 抗性药剂+12% (${cTonic}🪙)`)}</button>
          ${h.isDegraded ? `<button class="q-btn q-btn-coral" data-san-awaken="${h.uid}" ${G.gold < 400 ? 'disabled' : ''}>${en ? '✨ Awaken Full Form (400🪙)' : '✨ 算力觉醒 · 恢复完整体 (400🪙)'}</button>` : ''}
        </div>
      </div>`;
    }).join('');
    grid.querySelectorAll('[data-san-heal]').forEach(b => {
      b.onclick = () => {
        const h = G.roster.find(x => x.uid === b.dataset.sanHeal);
        if (!h || G.gold < cHeal) return;
        G.gold -= cHeal; h.injured = false; h.diseases = []; h.hp = getHeroMaxHp(h);
        persist(); updateHamletHud(); renderSanitarium();
      };
    });
    grid.querySelectorAll('[data-san-tonic]').forEach(b => {
      b.onclick = () => {
        const h = G.roster.find(x => x.uid === b.dataset.sanTonic);
        if (!h || (h.tonicResBonus || 0) > 0 || G.gold < cTonic) return;
        G.gold -= cTonic; h.tonicResBonus = 12;
        persist(); updateHamletHud(); renderSanitarium();
      };
    });
    grid.querySelectorAll('[data-san-awaken]').forEach(b => {
      b.onclick = () => {
        const h = G.roster.find(x => x.uid === b.dataset.sanAwaken);
        if (!h || !h.isDegraded || G.gold < 400) return;
        G.gold -= 400;
        if (typeof awakenDegradedHero === 'function') awakenDegradedHero(h);
        h.hp = getHeroMaxHp(h);
        showBanner(isEn() ? `✨ [${h.en_name || h.zh_name}] Compute Awakening complete! Restored full 4K form & all skills, permanent +5% CRIT!` : `✨ 【${h.zh_name}】算力觉醒成功！恢复 4K 完整体与全部技能，永久暴击 +5%！`);
        persist(); updateHamletHud(); renderSanitarium(); renderStagecoach();
      };
    });
    if (window.DDPrepWardPolish && typeof window.DDPrepWardPolish.enhanceSanitariumPanel === 'function') {
      window.DDPrepWardPolish.enhanceSanitariumPanel(G, {
        onTonicApplied: (res) => {
          if (res && res.count > 0) {
            showBanner(isEn()
              ? `🧪 Applied +12% RES Tonic to ${res.count} party hero(es) (-${res.spent}🪙).`
              : `🧪 已为 ${res.count} 名出征英雄购入全抗性 +12% 药剂（花费 ${res.spent}🪙）。`);
            persist(); updateHamletHud(); renderSanitarium();
          }
        }
      });
    }
  }

  function updateHamletHud() {
    const t = T();
    const _hg = document.getElementById('hudGold'); if (_hg) _hg.textContent = G.gold; const _eg = document.getElementById('eqScreenGold'); if (_eg) _eg.textContent = G.gold;
    const oreEl = document.getElementById('hudOre'); if (oreEl) oreEl.textContent = G.forgeOre || 0;
    document.getElementById('hudTorches').textContent = G.torches;
    document.getElementById('hudVaultCount').textContent = G.vault.length;
    const dock = document.getElementById('partyDock');
    const dockSig = (G.lang || 'zh') + '|' + (G.partyUids || []).map((uid, i) => {
      const h = uid ? G.roster.find(x => x.uid === uid) : null;
      return h ? `${i}:${h.uid}:${h.zh_name}:${h.sprite}:${(h.prefRanks || []).join(',')}` : `${i}:-`;
    }).join('|');
    if (dock.dataset.dockSig === dockSig) {
      if (window.DDPartySynergyRankBar && typeof window.DDPartySynergyRankBar.renderPartySynergyBar === 'function') {
        window.DDPartySynergyRankBar.renderPartySynergyBar(G, {
          ddSystems: window.DDSystems,
          onSorted: (res) => {
            showBanner(isEn() ? `🎯 Auto-arranged optimal party ranks (${res.currentFitCount}→${res.optimalFitCount}/${res.partyCount} fit)!` : `🎯 已一键排布最优站位（${res.currentFitCount}→${res.optimalFitCount}/${res.partyCount} 契合）！`);
            persist(); updateHamletHud(); renderStagecoach();
          }
        });
      }
      return;
    }
    dock.dataset.dockSig = dockSig;
    let html = '';
    for (let rank = 4; rank >= 1; rank--) {
      const uid = G.partyUids[rank - 1];
      const h = uid ? G.roster.find(x => x.uid === uid) : null;
      if (!h) {
        html += `<div class="dock-slot"><div class="c-sub" style="color:var(--muted);width:100%;text-align:center">${t.emptySlot(rank)}</div></div>`;
      } else {
        const prefOk = !Array.isArray(h.prefRanks) || !h.prefRanks.length || h.prefRanks.includes(rank);
        const warnPill = prefOk ? '' : (isEn() ? `<span class="rank-warn-pill" title="Preferred Rank ${h.prefRanks.map(r=>'R'+r).join('/')}">⚠️Off-Rank</span>` : `<span class="rank-warn-pill" title="推荐站位 ${h.prefRanks.map(r=>'R'+r).join('/')}">⚠️错位</span>`);
        html += `
          <div class="dock-slot filled">
            <img src="${escapeHtml(h.sprite)}" alt="${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}" style="cursor:pointer" data-dock-inspect="${h.uid}" title="${isEn() ? 'Tap to inspect skills & stats' : '点击查看技能与属性'}">
            <div class="dock-meta">
              <div class="dock-name">R${rank} ${escapeHtml(isEn() ? (h.en_name || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].en_name) || h.zh_name) : h.zh_name)}${warnPill}</div>
              <div class="dock-btns">
                <button class="dock-mini-btn" data-swap="${rank-1}:${rank}" aria-label="Move Left"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;margin:auto"><path d="M10.5 3.5L6 8l4.5 4.5"/></svg></button>
                <button class="dock-mini-btn" data-swap="${rank-1}:${rank-2}" aria-label="Move Right"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;margin:auto"><path d="M5.5 3.5L10 8l-4.5 4.5"/></svg></button>
                <button class="dock-mini-btn" style="background:#b82a4e" data-unparty="${h.uid}" aria-label="Remove"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>
              </div>
            </div>
          </div>`;
      }
    }
    dock.innerHTML = html;
    dock.querySelectorAll('[data-swap]').forEach(b => {
      b.onclick = () => {
        const [a, c] = b.dataset.swap.split(':').map(Number);
        if (c < 0 || c >= G.partyUids.length) return;
        const tmp = G.partyUids[a]; G.partyUids[a] = G.partyUids[c]; G.partyUids[c] = tmp;
        persist(); updateHamletHud();
      };
    });
    dock.querySelectorAll('[data-dock-inspect]').forEach(img => {
      img.onclick = () => {
        const h = G.roster.find(x => x.uid === img.dataset.dockInspect);
        if (h) openUnitDetailModal(h);
      };
    });
    dock.querySelectorAll('[data-unparty]').forEach(b => {
      b.onclick = () => {
        G.partyUids = G.partyUids.filter(u => u !== b.dataset.unparty);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    window.__DD_PARTY_API__ = { getPartyUids: () => (G.partyUids || []).slice(), getRoster: () => G.roster || [], getRestingUids: () => G.restingUids || [], applyPartyUids: (uids) => { const seenH = new Set(); const dedup = []; (uids || []).forEach(u => { if (dedup.length >= 4) return; const h = (G.roster || []).find(x => x && x.uid === u); if (!h || seenH.has(h.id)) return; seenH.add(h.id); dedup.push(u); }); G.partyUids = dedup; persist(); updateHamletHud(); renderStagecoach(); } };
    if (window.DDEmbarkReadinessBanner && typeof window.DDEmbarkReadinessBanner.renderReadiness === 'function') {
      window.DDEmbarkReadinessBanner.renderReadiness(G);
    }
    if (window.DDSanctuaryEvoAdvisor && typeof window.DDSanctuaryEvoAdvisor.renderAdvisor === 'function') {
      window.DDSanctuaryEvoAdvisor.renderAdvisor(G);
    }
    if (window.DDPartySynergyRankBar && typeof window.DDPartySynergyRankBar.renderPartySynergyBar === 'function') {
      window.DDPartySynergyRankBar.renderPartySynergyBar(G, {
        ddSystems: window.DDSystems,
        onSorted: (res) => {
          showBanner(isEn() ? `🎯 Auto-arranged optimal party ranks (${res.currentFitCount}→${res.optimalFitCount}/${res.partyCount} fit)!` : `🎯 已一键排布最优站位（${res.currentFitCount}→${res.optimalFitCount}/${res.partyCount} 契合）！`);
          persist(); updateHamletHud(); renderStagecoach();
        }
      });
    } }

  function _ddUiSvg(k) {
    const M = {
      hp: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 20.5S4 15.2 4 9.2A4.5 4.5 0 0 1 12 6.4a4.5 4.5 0 0 1 8 2.8c0 6-8 11.3-8 11.3z" fill="#ef4444" stroke="#160f0d" stroke-width="1.8" stroke-linejoin="round"/></svg>',
      dmg: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 3l6 6-9.5 9.5-3.5 1.5 1.5-3.5L15 3z" fill="#cbd5e1" stroke="#160f0d" stroke-width="1.8" stroke-linejoin="round"/><path d="M6.5 13.5l4 4" stroke="#f4b942" stroke-width="2" stroke-linecap="round"/></svg>',
      spd: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13.5 2L5 13.5h6L10 22l9-12h-6l.5-8z" fill="#facc15" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/></svg>',
      gold: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#f4b942" stroke="#160f0d" stroke-width="1.8"/><circle cx="12" cy="12" r="4" stroke="#7c5012" stroke-width="1.5"/></svg>',
      heirloom: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 3h6l-1 4 4 4-2 9H8l-2-9 4-4-1-4z" fill="#c084fc" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/></svg>',
      ore: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 11h14l-2 4H7l-2-4zm3 4h8l1.5 5H6.5L8 15z" fill="#94a3b8" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/></svg>',
      castle: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 20V9l4-3 4 3 4-3 4 3v11H4z" fill="#caa46a" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/></svg>',
      tavern: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="7" width="11" height="13" rx="2" fill="#f59e0b" stroke="#160f0d" stroke-width="1.7"/><path d="M16 10h2.5a2.5 2.5 0 0 1 0 5H16" stroke="#fde68a" stroke-width="1.7"/></svg>',
      lock: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2" fill="#d4af37" stroke="#160f0d" stroke-width="1.7"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="#e2d4b7" stroke-width="1.7"/></svg>',
      stress: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#7c3aed" stroke="#160f0d" stroke-width="1.7"/><path d="M12 7v5l3 2" stroke="#f5d0fe" stroke-width="1.8" stroke-linecap="round"/></svg>',
      book: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3V4z" fill="#62be82" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/></svg>',
      star: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7L12 3z" fill="#fde047" stroke="#160f0d" stroke-width="1.6" stroke-linejoin="round"/></svg>',
      recruit: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10" cy="8" r="3.5" fill="#231916"/><path d="M3.5 19a6.5 6.5 0 0 1 13 0" fill="#231916"/><path d="M18 8v6M15 11h6" stroke="#231916" stroke-width="2.2" stroke-linecap="round"/></svg>'
    };
    return M[k] || '';
  }

  function renderHamletFacilitiesBar() {
    const bar = document.getElementById('hamletFacilitiesBar');
    if (!bar || !window.DDSystems) return;
    if (!G.facilities) G.facilities = { blacksmith: 1, guild: 1, sanitarium: 1, stagecoach: 1 };
    const partyHeroes = G.partyUids.map(u => G.roster.find(x => x.uid === u)).filter(Boolean);
    const aura = DDSystems.computePartyAffiliationAura(partyHeroes); if (window.DDEvents) DDEvents.emit('sanctuary:refresh', { state: G, onResult: (r) => { const c = (window.__ddLiveBusCache = window.__ddLiveBusCache || {}); c.sanctuary = Object.assign(c.sanctuary || {}, r || {}); } });
    const auraText = aura.active.length
      ? aura.active.map(a => isEn() ? `${a.svg || ''}${a.en || a.zh} (${a.auraDescEn || a.auraDesc})` : `${a.svg || ''}${a.zh}（${a.auraDesc}）`).join(' · ')
      : (isEn() ? 'Deploy 2+ heroes of the same faction to activate Faction Aura' : '同阵营上阵≥2人激活阵营光环');
    const restMax = (G.facilities.sanitarium || 1) + 1;
    bar.innerHTML = `
      <div class="hamlet-fac-head">
        <div style="font-weight:900;font-size:13.5px;color:#ffe799;">${isEn() ? `${_ddUiSvg('castle')}Hamlet Facilities · Week ${G.week || 1} · ${_ddUiSvg('heirloom')}Heirlooms ${G.heirlooms || 0} · ${_ddUiSvg('tavern')}Resting ${(G.restingUids || []).length}/${restMax} <span class="ironman-badge">${_ddUiSvg('lock')}Ironman Save #${G.saveSeq || 0}</span>` : `${_ddUiSvg('castle')}城镇设施升级 · 第 ${G.week || 1} 周 · ${_ddUiSvg('heirloom')}传家宝 ${G.heirlooms || 0} · ${_ddUiSvg('tavern')}周目休养 ${(G.restingUids || []).length}/${restMax} <span class="ironman-badge">${_ddUiSvg('lock')}实时铁人存档 #${G.saveSeq || 0}</span>`}</div>
        <div style="font-size:11.5px;color:#b8f3d4;">${_ddUiSvg('spd')}${isEn() ? 'Party Aura: ' : '小队光环：'}${auraText}</div>
      </div>
      <div class="hamlet-fac-grid">
        ${DDSystems.DD_FACILITIES.map(f => {
          const lv = G.facilities[f.id] || 1;
          const isMax = lv >= f.maxLv;
          const c = f.cost(lv);
          const off = (!isMax && DDSystems.computeMaterialGoldOffset)
            ? DDSystems.computeMaterialGoldOffset(c.gold, c.heirlooms, 0, G)
            : { affordable: !isMax && G.gold >= c.gold && (G.heirlooms || 0) >= c.heirlooms, goldPay: c.gold, extraHeirlooms: 0, extraOre: 0, offsetGold: 0, totalHeirlooms: c.heirlooms, totalOre: 0 };
          const canUp = !isMax && off.affordable;
          const fName = isEn() ? (f.en || f.zh) : f.zh;
          const fDesc = (isEn() && typeof f.descByLvEn === 'function') ? f.descByLvEn(lv) : f.descByLv(lv);
          const offsetTag = (off.offsetGold > 0)
            ? (isEn() ? ` · Mat Offset -${off.offsetGold}G` : ` · 材抵-${off.offsetGold}金`)
            : '';
          const costStr = isEn()
            ? `${off.goldPay}G + ${off.totalHeirlooms}H${off.totalOre > 0 ? ` + ${off.totalOre}Ore` : ''}${offsetTag}`
            : `${off.goldPay}金 + ${off.totalHeirlooms}宝${off.totalOre > 0 ? ` + ${off.totalOre}铁` : ''}${offsetTag}`;
          return `
            <div class="fac-card">
              <div class="fac-card-top"><span>${_ddUiSvg('castle')}${fName}</span><span>Lv.${lv}/${f.maxLv}</span></div>
              <div class="fac-card-desc">${fDesc}</div>
              <button class="q-btn ${canUp ? 'q-btn-gold' : ''}" style="margin-top:auto;padding:4px 8px;font-size:11px;" data-up-fac="${f.id}" ${canUp ? '' : 'disabled'}>
                ${isMax ? (isEn() ? 'Max Level' : '已满级') : (isEn() ? `Upgrade Lv.${lv + 1} (${costStr})` : `升至 Lv.${lv + 1} (${costStr})`)}
              </button>
            </div>`;
        }).join('')}
      </div>`;
    bar.querySelectorAll('[data-up-fac]').forEach(btn => {
      btn.onclick = () => {
        const fid = btn.dataset.upFac;
        const f = DDSystems.DD_FACILITIES.find(x => x.id === fid);
        if (!f) return;
        const lv = G.facilities[fid] || 1;
        if (lv >= f.maxLv) return;
        const c = f.cost(lv);
        const off = DDSystems.computeMaterialGoldOffset
          ? DDSystems.computeMaterialGoldOffset(c.gold, c.heirlooms, 0, G)
          : { affordable: G.gold >= c.gold && (G.heirlooms || 0) >= c.heirlooms, goldPay: c.gold, extraHeirlooms: 0, extraOre: 0, offsetGold: 0, totalHeirlooms: c.heirlooms, totalOre: 0 };
        if (!off.affordable) return;
        G.gold -= off.goldPay;
        G.heirlooms = (G.heirlooms || 0) - off.totalHeirlooms;
        if (off.totalOre > 0) G.forgeOre = (G.forgeOre || 0) - off.totalOre;
        G.facilities[fid] = lv + 1;
        const offNote = off.offsetGold > 0
          ? (isEn() ? ` (surplus materials offset ${off.offsetGold}🪙)` : `（盈余材料自动抵扣 ${off.offsetGold}🪙）`)
          : '';
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.90 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `🏰 [${f.en || f.zh}] upgraded to Lv.${lv + 1}!${offNote}` : `🏰 【${f.zh}】已升级至 Lv.${lv + 1}！${offNote}`);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    if (window.DDHamletFacilityPreview && typeof window.DDHamletFacilityPreview.enhanceHamletFacilities === 'function') {
      window.DDHamletFacilityPreview.enhanceHamletFacilities(G, { facilities: DDSystems.DD_FACILITIES });
    }
  }

  function renderStagecoach() {
    const t = T();
    renderHamletFacilitiesBar();
    document.getElementById('txtCoachHeader').textContent = t.coachHeader(G.week || 1);
    const _ownedHeroIds = new Set((G.roster || []).filter(Boolean).map(x => x.id));
    if (Array.isArray(G.stagecoach)) {
      const _filteredCoach = G.stagecoach.filter(h => h && !_ownedHeroIds.has(h.id));
      if (_filteredCoach.length !== G.stagecoach.length) { G.stagecoach = _filteredCoach; persist(true); }
    }
    const _livingRosterCnt = (G.roster || []).filter(Boolean).length;
    const _needFreeSlots = Math.max(0, 4 - _livingRosterCnt);
    if (_needFreeSlots > 0 && (!G.stagecoach || G.stagecoach.length < _needFreeSlots)) { G.stagecoach = rollStagecoachBatch(Math.max(4, _needFreeSlots), G.roster); persist(true); }
    const coach = G.stagecoach || [];
    const allRosterOwned = _ownedHeroIds.size >= DD_HEROES.length;
    const coachLv = (G.facilities && G.facilities.stagecoach) || 1;
    const baseHireCost = 160 + (coachLv - 1) * 55;
    const isEmergencyFree = _livingRosterCnt < 4;
    const hireCost = isEmergencyFree ? 0 : baseHireCost;
    document.getElementById('stagecoachGrid').innerHTML = coach.length ? coach.map((h, idx) => {
      const st = h.stats;
      const aff = window.DDSystems ? DDSystems.getHeroAffiliation(h.id) : null;
      const skTags = (h.skills || []).map(s => { const sNm = isEn() ? (s.en_name || s.nameEn || s.name) : s.name; return `<span class="q-tag qt-skill" data-coach-sk="${idx}:${s.id}" title="${isEn() ? `Tap to view [${sNm}] details` : `点击查看「${sNm}」详细效果`}">${sNm}</span>`; }).join('');
      const cantAfford = hireCost > 0 && G.gold < hireCost;
      const btnLabel = isEmergencyFree
        ? (isEn() ? `${_ddUiSvg('recruit')}Free Reinforcement (0G)` : `${_ddUiSvg('recruit')}免费援军（0金）`)
        : `${_ddUiSvg('recruit')}${t.hireBtn} (${hireCost}${isEn() ? 'G' : '金'})`;
      return `
        <div class="story-card">
          <div class="card-head">
            <img src="${escapeHtml(h.sprite)}" class="chibi-avatar" style="cursor:pointer" data-coach-inspect="${idx}" title="${isEn() ? 'Tap to inspect full skills & passives' : '点击查看完整技能与被动'}" alt="${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}">
            <div style="min-width:0;flex:1">
              <div class="hero-name" style="font-weight:900;font-size:14px;color:#fff5de">${escapeHtml(isEn() ? (h.en_name || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].en_name) || h.zh_name) : h.zh_name)} ${aff ? `<span class="prog-pill prog-aff">${aff.svg || ''}${isEn() ? (aff.en || aff.zh) : aff.zh}</span>` : ''}</div>
              <div class="c-sub" style="color:#d6b8ff">${isEn() ? `${h.classEn || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].classEn) || h.classZh} · Lv.${isEmergencyFree ? 0 : coachLv}${isEmergencyFree ? ' · Free' : ''}` : `${h.classZh} · ${isEmergencyFree ? '免费援军 Lv.0' : `起步 Lv.${coachLv}`}`}</div>
            </div>
          </div>
          <div class="hero-stat-pills">
            <span class="hero-stat-pill">${_ddUiSvg('hp')}HP ${st.maxHp}</span>
            <span class="hero-stat-pill">${_ddUiSvg('dmg')}DMG ${getHeroDmgRange(h)}</span>
            <span class="hero-stat-pill">${_ddUiSvg('spd')}SPD ${st.spd}</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:4px;">${skTags}</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">
            <button class="q-btn q-btn-gold" style="flex:1;min-width:120px;" data-hire-idx="${idx}" ${cantAfford ? 'disabled' : ''}>${btnLabel}</button>
            ${(function () {
              if (!window.DDAbyssPrestige || typeof window.DDAbyssPrestige.getVeteranRecruitSpec !== 'function') return '';
              const v2 = window.DDAbyssPrestige.getVeteranRecruitSpec(G, 2);
              const v3 = window.DDAbyssPrestige.getVeteranRecruitSpec(G, 3);
              let out = '';
              if (v2 && v2.unlocked) {
                out += `<button class="q-btn ${v2.affordable ? 'q-btn-mint' : ''}" style="font-size:12px;min-height:44px;padding:6px 10px;" data-hire-vet="${idx}:2" ${v2.affordable ? '' : 'disabled'} title="${isEn() ? 'Recruit Veteran Lv.2 using Heirlooms (0 Gold)' : '消耗传家宝直接征召 Lv.2 老兵（0 金币，防破产重练）'}">${isEn() ? 'Vet Lv.2 (6H)' : '老兵Lv.2 (6宝)'}</button>`;
              }
              if (v3 && v3.unlocked) {
                out += `<button class="q-btn ${v3.affordable ? 'q-btn-coral' : ''}" style="font-size:12px;min-height:44px;padding:6px 10px;" data-hire-vet="${idx}:3" ${v3.affordable ? '' : 'disabled'} title="${isEn() ? 'Recruit Veteran Lv.3 using Heirlooms (0 Gold)' : '消耗传家宝直接征召 Lv.3 老兵（0 金币，直通中期）'}">${isEn() ? 'Vet Lv.3 (12H)' : '老兵Lv.3 (12宝)'}</button>`;
              }
              return out;
            })()}
          </div>
        </div>`;
    }).join('') : `<div class="story-card"><div class="c-sub">${allRosterOwned ? (isEn() ? 'All 12 heroes are already alive in your Hamlet roster.' : '全员已在营地（12 名英雄均已存活在册，无重复角色可招募）。') : t.coachEmpty}</div></div>`;

    document.getElementById('stagecoachGrid').querySelectorAll('[data-hire-idx]').forEach(b => {
      b.onclick = () => {
        const curCoachLv = (G.facilities && G.facilities.stagecoach) || 1;
        const _curLivingCnt = (G.roster || []).filter(Boolean).length;
        const _isFreeReinforce = _curLivingCnt < 4;
        const reqCost = _isFreeReinforce ? 0 : (160 + (curCoachLv - 1) * 55);
        if (reqCost > 0 && G.gold < reqCost) {
          showBanner(isEn() ? `Recruiting this hero requires ${reqCost} Gold!` : `招募该英雄需要 ${reqCost} 金币！`, true);
          return;
        }
        const _hirePeek = G.stagecoach[Number(b.dataset.hireIdx)];
        if (!_hirePeek) return;
        if ((G.roster || []).some(x => x && x.id === _hirePeek.id)) {
          G.stagecoach = G.stagecoach.filter(x => x && x.id !== _hirePeek.id);
          showBanner(isEn() ? `${_hirePeek.en_name || _hirePeek.zh_name} is already alive in your roster!` : `【${_hirePeek.zh_name}】已在营地名册中，不可重复招募！`, true);
          persist(); renderStagecoach();
          return;
        }
        const hired = G.stagecoach.splice(Number(b.dataset.hireIdx), 1)[0];
        if (!hired) return;
        if (reqCost > 0) G.gold -= reqCost;
        hired.uid = 'r_' + (G.nextUid++);
        hired.level = _isFreeReinforce ? 0 : Math.min(6, curCoachLv);
        ensureHeroRpgFields(hired);
        if (window.DDSystems && coachLv >= 2) {
          const wantPos = Math.min(3, 1 + Math.floor(coachLv / 2));
          while (hired.posQuirks.length < wantPos) {
            const q = DDSystems.rollRandomQuirk(DDSystems.DD_POS_QUIRKS, hired.posQuirks.map(x => x.id));
            if (!q) break;
            hired.posQuirks.push({ id: q.id, locked: false });
          }
        }
        if (typeof applyRecruitmentDegradeRoll === 'function') {
          applyRecruitmentDegradeRoll(hired);
        }
        hired.hp = getHeroMaxHp(hired); hired.stress = 0;
        G.roster.push(hired);
        if (G.partyUids.length < 4) G.partyUids.push(hired.uid);
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx(hired.isDegraded ? 'trap_snap' : 'virtue_chime', { gainScale: 0.86 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (hired.isDegraded) {
          showBanner(isEn() ? `[Swapped!] ${hired.en_name || hired.zh_name} turned out to be a Work-Uniform Stand-in (+25% Gold)! Awaken at Sanitarium for 400G.` : `【入营露馅】${hired.zh_name} 招募入营后竟变成了【DS 穿工作服顶包】（金币 +25%）！可在疗养院 400G 觉醒恢复完整体！`, true);
        } else {
          showBanner(isEn() ? `🤝 Recruited [${hired.en_name || hired.zh_name}]! Tap portrait anytime to inspect skills.` : `🤝 已招募【${hired.zh_name}】入营！点击头像可随时查看技能详情。`);
        }
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    document.getElementById('stagecoachGrid').querySelectorAll('[data-hire-vet]').forEach(b => {
      b.onclick = () => {
        if (!window.DDAbyssPrestige || typeof window.DDAbyssPrestige.recruitVeteranHero !== 'function') return;
        const parts = String(b.dataset.hireVet || '').split(':');
        const idx = Number(parts[0]);
        const tierLv = Number(parts[1]) || 2;
        const peek = G.stagecoach[idx];
        if (!peek) return;
        if ((G.roster || []).some(x => x && x.id === peek.id)) {
          G.stagecoach = G.stagecoach.filter(x => x && x.id !== peek.id);
          showBanner(isEn() ? `${peek.en_name || peek.zh_name} is already alive in your roster!` : `【${peek.zh_name}】已在营地名册中，不可重复征召！`, true);
          persist(); renderStagecoach();
          return;
        }
        const spec = window.DDAbyssPrestige.getVeteranRecruitSpec(G, tierLv);
        if (!spec || !spec.affordable) {
          showBanner(isEn() ? `Need ${spec ? spec.heirlooms : 6} Heirlooms for Veteran recruit!` : `传家宝不足（需 ${spec ? spec.heirlooms : 6}🏺）！`, true);
          return;
        }
        const hired = G.stagecoach.splice(idx, 1)[0];
        if (!hired) return;
        const res = window.DDAbyssPrestige.recruitVeteranHero(G, hired, tierLv);
        if (!res.ok) { G.stagecoach.splice(idx, 0, hired); showBanner('' + res.reason, true); return; }
        hired.uid = 'r_' + (G.nextUid++);
        ensureHeroRpgFields(hired);
        if (window.DDSystems) {
          const wantPos = Math.min(3, res.quirks || 1);
          while (hired.posQuirks.length < wantPos) {
            const q = DDSystems.rollRandomQuirk(DDSystems.DD_POS_QUIRKS, hired.posQuirks.map(x => x.id));
            if (!q) break;
            hired.posQuirks.push({ id: q.id, locked: false });
          }
        }
        hired.hp = getHeroMaxHp(hired); hired.stress = 0;
        G.roster.push(hired);
        if (G.partyUids.length < 4) G.partyUids.push(hired.uid);
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.92 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn()
          ? `🎖️ Veteran ${hired.en_name || hired.zh_name} (Lv.${hired.level}) recruited for ${res.heirloomsSpent}🏺 (0 Gold)!`
          : `🎖️ 消耗 ${res.heirloomsSpent}🏺 征召老兵【${hired.zh_name}】(Lv.${hired.level} · 满血零压入营)！`);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    document.getElementById('stagecoachGrid').querySelectorAll('[data-coach-inspect]').forEach(el => {
      el.onclick = () => {
        const h = G.stagecoach[Number(el.dataset.coachInspect)];
        if (h) openUnitDetailModal(h);
      };
    });
    document.getElementById('stagecoachGrid').querySelectorAll('[data-coach-sk]').forEach(el => {
      el.onclick = () => {
        const [iStr, skId] = el.dataset.coachSk.split(':');
        const h = G.stagecoach[Number(iStr)];
        if (h) openUnitDetailModal(h, skId);
      };
    });
    if (window.DDStagecoachRecruitAdvisor && typeof window.DDStagecoachRecruitAdvisor.enhanceStagecoach === 'function') {
      window.DDStagecoachRecruitAdvisor.enhanceStagecoach(document.getElementById('stagecoachGrid'), G, {
        isEn: isEn(),
        hireCost,
        isEmergencyFree
      });
    }

    const sanLv = (G.facilities && G.facilities.sanitarium) || 1;
    const sanDisc = Math.max(0.4, 1 - (sanLv - 1) * 0.12);
    const lockCost = Math.round(140 * sanDisc);
    const remCost = Math.round(160 * sanDisc);
    const cureCost = Math.round(90 * sanDisc);
    const restMax = sanLv + 1;
    if (!Array.isArray(G.restingUids)) G.restingUids = [];

    document.getElementById('txtRosterHeader').textContent = t.rosterHeader(G.roster.length);
    if (window.DDRosterFilterBar && typeof window.DDRosterFilterBar.renderRosterToolbar === 'function') {
      window.DDRosterFilterBar.renderRosterToolbar(G, {
        getHeroMaxHp,
        onSquadFilled: (res) => {
          if (res && res.added > 0) {
            showBanner(isEn() ? `Auto-filled ${res.added} healthiest hero(es) (${res.partyCount}/4 in party).` : `已按健康度优先补齐 ${res.added} 名出征队员（当前 ${res.partyCount}/4 人）。`);
            persist(); updateHamletHud(); renderStagecoach();
          }
        },
        onFilterChange: () => renderStagecoach()
      });
    }
    document.getElementById('rosterGrid').innerHTML = G.roster.map(h => {
      ensureHeroRpgFields(h);
      const inParty = G.partyUids.includes(h.uid);
      const isResting = G.restingUids.includes(h.uid);
      const eqCnt = Object.values(h.equipment || {}).filter(Boolean).length;
      const aff = window.DDSystems ? DDSystems.getHeroAffiliation(h.id) : null;
      const evoKitCard = (window.DDSkillEvolution && DDSkillEvolution.resolveHeroKit) ? DDSkillEvolution.resolveHeroKit(h) : null;
      const curEvoSpec = evoKitCard ? evoKitCard.spec : null;
      const curEvoPassive = evoKitCard ? evoKitCard.passive : null;
      const pathHtml = `
        <div class="prog-row" style="align-items:center;">
          <span style="font-size:10.5px;font-weight:800;color:#d6b8ff;">🌟 ${isEn() ? 'Skill Path:' : '技能流派：'}</span>
          <span class="prog-pill ${curEvoSpec ? 'prog-pos' : 'prog-aff'}" title="${curEvoPassive ? curEvoPassive.desc : (isEn() ? 'Cast skills in combat to build mastery, then unlock Tier 1/2 awakenings at the Guild' : '战斗中多施放技能累积熟练度后于冒险者工会学习一阶/二阶进阶')}">${curEvoSpec ? `${curEvoSpec.stage === 2 ? (isEn() ? '👑T2' : '👑二阶') : (isEn() ? '★T1' : '★一阶')}·${isEn() ? (curEvoSpec.en || curEvoSpec.zh) : curEvoSpec.zh}` : (isEn() ? 'Base Form (0/2)' : '基础形态 (0/2阶)')}</span>
          ${curEvoPassive ? `<span class="prog-pill prog-mem" title="${curEvoPassive.desc}">✨${isEn() ? (curEvoPassive.en || curEvoPassive.zh) : curEvoPassive.zh}</span>` : ''}
          <button class="prog-mini-btn" style="padding:2px 7px;border-radius:8px;background:#5a3b8c;color:#ffe799;" data-goto-guild="${h.uid}">${isEn() ? '📜 Guild Rank' : '📜 公会进阶'}</button>
        </div>`;
      const fpCard = (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].fixedPassive) || h.fixedPassive || null;
      const passiveHtml = (fpCard || curEvoPassive) ? `
        <div class="trait-inline-box">
          ${fpCard ? (isEn() ? `<div class="trait-fixed-line">🌟 <b>Innate Passive [${escapeHtml(fpCard.en_name || fpCard.en || fpCard.name)}]</b>: ${escapeHtml(fpCard.en_desc || fpCard.descEn || fpCard.desc)}</div>` : `<div class="trait-fixed-line">🌟 <b>原生被动【${escapeHtml(fpCard.name)}】</b>：${escapeHtml(fpCard.desc)}</div>`) : ''}
          ${curEvoPassive ? (isEn() ? `<div class="trait-passive-line">✨ <b>Path Passive [${escapeHtml(curEvoPassive.en || curEvoPassive.zh)}]</b>: ${escapeHtml(curEvoPassive.descEn || curEvoPassive.desc)}</div>` : `<div class="trait-passive-line">✨ <b>流派被动【${escapeHtml(curEvoPassive.zh)}】</b>：${escapeHtml(curEvoPassive.desc)}</div>`) : ''}
        </div>` : '';
      const quirkPills = window.DDSystems ? [
        ...(h.posQuirks || []).map(q => {
          const def = DDSystems.DD_QUIRK_BY_ID[q.id]; if (!def) return '';
          const qNm = isEn() ? (def.en || def.name || def.zh) : def.zh;
          const qDesc = isEn() ? (def.descEn || def.desc) : def.desc;
          return `<span class="prog-pill prog-pos" title="${escapeHtml(qDesc)}">${q.locked ? '🔒' : '★'}${escapeHtml(qNm)}<span class="trait-pill-desc">(${escapeHtml(qDesc)})</span>${q.locked ? `<button class="prog-mini-btn" data-unlock-q="${h.uid}:${q.id}" title="${isEn() ? 'Unlock quirk (no refund)' : '解锁此怪癖（不退还金币）'}">${isEn() ? 'Unlock' : '解'}</button>` : `<button class="prog-mini-btn" data-lock-q="${h.uid}:${q.id}" title="${isEn() ? `Lock positive quirk (${lockCost}G, max 3)` : `锁定正面怪癖(${lockCost}G，上限3个)`}">${isEn() ? 'Lock' : '锁'}</button>`}</span>`;
        }),
        ...(h.negQuirks || []).map(q => {
          const def = DDSystems.DD_QUIRK_BY_ID[typeof q === 'string' ? q : q.id]; if (!def) return '';
          const qNm = isEn() ? (def.en || def.name || def.zh) : def.zh;
          const qDesc = isEn() ? (def.descEn || def.desc) : def.desc;
          return `<span class="prog-pill prog-neg" title="${escapeHtml(qDesc)}"><svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ${escapeHtml(qNm)}<span class="trait-pill-desc">(${escapeHtml(qDesc)})</span><button class="prog-mini-btn" data-rem-q="${h.uid}:${def.id}" title="${isEn() ? `Remove negative quirk (${remCost}G)` : `移除负面怪癖(${remCost}G)`}">${isEn() ? 'Purge' : '除'}</button></span>`;
        }),
        ...(h.diseases || []).map(d => {
          const def = DDSystems.DD_QUIRK_BY_ID[typeof d === 'string' ? d : d.id]; if (!def) return '';
          const dNm = isEn() ? (def.en || def.name || def.zh) : def.zh;
          const dDesc = isEn() ? (def.descEn || def.desc) : def.desc;
          return `<span class="prog-pill prog-dis" title="${escapeHtml(dDesc)}">☣️${escapeHtml(dNm)}<span class="trait-pill-desc">(${escapeHtml(dDesc)})</span><button class="prog-mini-btn" data-cure-d="${h.uid}:${def.id}" title="${isEn() ? `Cure disease (${cureCost}G)` : `治愈疾病(${cureCost}G)`}">${isEn() ? 'Cure' : '治'}</button></span>`;
        }),
      ].join('') : '';
      const memPills = window.DDSystems ? (h.memories || []).map(mid => {
        const def = DDSystems.DD_MEMORY_BY_ID[mid];
        if (!def) return '';
        const mNm = isEn() ? (def.en || def.name || def.zh) : def.zh;
        const mDesc = isEn() ? (def.descEn || def.desc) : def.desc;
        return `<span class="prog-pill prog-mem" title="${escapeHtml(mDesc)}">🧠${escapeHtml(mNm)}<span class="trait-pill-desc">(${escapeHtml(mDesc)})</span></span>`;
      }).join('') : '';
      const canInscribe = window.DDSystems && (h.memorySlots || 0) > (h.memories || []).length;
      const topBond = window.DDSystems ? G.partyUids.filter(u => u !== h.uid).map(u => {
        const lv = DDSystems.getBondLevel(G.bonds, h.uid, u);
        const mate = G.roster.find(x => x.uid === u);
        const mName = mate ? (isEn() ? (mate.en_name || (DD_HERO_BY_ID[mate.id] && DD_HERO_BY_ID[mate.id].en_name) || mate.zh_name) : mate.zh_name) : '';
        return (mate && lv !== 0) ? `${mName}(${lv > 0 ? '+' + lv : lv})` : '';
      }).filter(Boolean).slice(0, 2).join(' ') : '';

      return `
        <div class="story-card" style="${isResting ? 'opacity:0.86;border-color:#4ad295;' : ''}">
          <div class="card-head">
            <img src="${escapeHtml(h.sprite)}" class="chibi-avatar" style="cursor:pointer" data-roster-inspect="${h.uid}" title="${isEn() ? 'Tap to inspect skills & passives' : '点击查看技能与被动'}" alt="${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}">
            <div style="min-width:0;flex:1">
              <div style="font-weight:900;font-size:13.5px">${escapeHtml(isEn() ? (h.en_name || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].en_name) || h.zh_name) : h.zh_name)} ${inParty ? `<span class="q-tag qt-party">${t.inParty}</span>` : ''} ${h.isDegraded ? (isEn() ? '<span class="prog-pill prog-neg">Degraded</span>' : '<span class="prog-pill prog-neg">算力降频</span>') : ((h.awakened || h.awakenedFromDegrade) ? (isEn() ? '<span class="prog-pill prog-pos">Awakened</span>' : '<span class="prog-pill prog-pos">觉醒完整体</span>') : '')} ${isResting ? (isEn() ? '<span class="prog-pill prog-pos">Resting</span>' : '<span class="prog-pill prog-pos">周目休养中</span>') : ''} ${aff ? `<span class="prog-pill prog-aff">${aff.svg || ''}${isEn() ? (aff.en || aff.zh) : aff.zh}</span>` : ''}</div>
              <div class="c-sub">${isEn() ? `${h.classEn || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].classEn) || h.classZh} · Lv.${h.level} · Gear ${eqCnt}/10${curEvoSpec ? ` · ${curEvoSpec.en || curEvoSpec.zh}` : ''}` : `${h.classZh} · Lv.${h.level} · 装备 ${eqCnt}/10 ${curEvoSpec ? `· ${curEvoSpec.zh}` : ''}`}</div>
            </div>
          </div>
          <div class="hero-stat-pills">
            <span class="hero-stat-pill">${_ddUiSvg('hp')}HP ${h.hp}/${getHeroMaxHp(h)}</span>
            <span class="hero-stat-pill">${_ddUiSvg('stress')}${isEn() ? 'Stress' : '压力'} ${h.stress}/200</span>
            ${h.injured ? `<span class="hero-stat-pill" style="color:#fca5a5;">${isEn() ? 'Injured' : '重伤'}</span>` : ''}
            ${topBond ? `<span class="hero-stat-pill" style="color:#f9a8d4;">${topBond}</span>` : ''}
          </div>
          ${pathHtml}
          ${passiveHtml}
          ${(quirkPills || memPills) ? `<div class="prog-row">${quirkPills}${memPills}</div>` : ''}
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;">
            ${(!inParty && !isResting) ? `<button class="q-btn q-btn-mint" data-join="${h.uid}">${t.joinParty}</button>` : ''}
            <button class="q-btn q-btn-gold" data-roster-inspect="${h.uid}">${_ddUiSvg('book')}${isEn() ? 'Skills' : '技能'}</button>
            <button class="q-btn q-btn-cream" data-go-gear="${h.uid}">${t.goGear}</button>
            <button class="q-btn ${isResting ? 'q-btn-mint' : ''}" data-rest-toggle="${h.uid}">${_ddUiSvg('tavern')}${isEn() ? (isResting ? 'Cancel Rest' : `Tavern Rest(${Math.round(160 * sanDisc)}G)`) : (isResting ? '取消休养' : `周目休养(${Math.round(160 * sanDisc)}金)`)}</button>
            ${canInscribe ? `<button class="q-btn q-btn-gold" data-inscribe-mem="${h.uid}">${_ddUiSvg('star')}${isEn() ? 'Inscribe Memory(150G)' : '铭刻记忆(150金)'}</button>` : ''}
            <button class="q-btn" data-dismiss="${h.uid}">${t.dismiss}</button>
          </div>
        </div>`;
    }).join('');

    const rg = document.getElementById('rosterGrid');
    rg.querySelectorAll('[data-join]').forEach(b => {
      b.onclick = () => {
        if (G.partyUids.length >= 4) return;
        if ((G.restingUids || []).includes(b.dataset.join)) return;
        const cand = (G.roster || []).find(x => x && x.uid === b.dataset.join);
        if (!cand) return;
        const partyHeroIds = new Set(G.partyUids.map(u => { const m = (G.roster || []).find(x => x && x.uid === u); return m ? m.id : null; }).filter(Boolean));
        if (partyHeroIds.has(cand.id)) {
          showBanner(isEn() ? `${cand.en_name || cand.zh_name} is already in the active party!` : `【${cand.zh_name}】已在出战编队中，禁止同角色重复上阵！`, true);
          return;
        }
        G.partyUids.push(b.dataset.join);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    rg.querySelectorAll('[data-go-gear]').forEach(b => {
      b.onclick = () => openEquipScreen(b.dataset.goGear, 'hamlet');
    });
    rg.querySelectorAll('[data-roster-inspect]').forEach(el => {
      el.onclick = () => {
        const h = G.roster.find(x => x.uid === el.dataset.rosterInspect);
        if (h) openUnitDetailModal(h);
      };
    });
    rg.querySelectorAll('[data-rest-toggle]').forEach(b => {
      b.onclick = () => {
        const uid = b.dataset.restToggle;
        const _earlyRestSafe = (Number(G.week) || 1) <= 3;
        const restCost = (_earlyRestSafe && (Number(G.gold) || 0) < 260) ? 0 : Math.round(160 * sanDisc * (_earlyRestSafe ? 0.5 : 1));
        if (!Array.isArray(G.restingUids)) G.restingUids = [];
        if (!G.restPaidGold || typeof G.restPaidGold !== 'object') G.restPaidGold = {};
        if (G.restingUids.includes(uid)) {
          G.restingUids = G.restingUids.filter(u => u !== uid);
          const refund = Number(G.restPaidGold[uid] || 0);
          if (refund > 0) { G.gold += refund; delete G.restPaidGold[uid]; showBanner(isEn() ? `🍺 Cancelled rest and refunded ${refund}G!` : `🍺 已取消休养并全额退还 ${refund}G！`); }
          else { showBanner(isEn() ? '🍺 Cancelled weekly rest!' : '🍺 已取消周目休养！'); }
        } else {
          if (G.restingUids.length >= restMax) { showBanner(isEn() ? `🍺 Rest slots full (${restMax}). Upgrade facility for more slots!` : `🍺 疗养院/酒馆休养槽位已满（${restMax}人），请升级设施！`, true); return; }
          if (G.gold < restCost) { showBanner(isEn() ? `Weekly rest requires ${restCost} Gold!` : `安排周目休养需要 ${restCost} 金币！`, true); return; }
          G.gold -= restCost;
          G.restPaidGold[uid] = restCost;
          G.restingUids.push(uid);
          G.partyUids = G.partyUids.filter(u => u !== uid);
          try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('camp_rest', { gainScale: 0.78 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          showBanner(isEn() ? `🍺 Scheduled weekly rest for ${restCost}G (full HP, -80 Stress & cures after next expedition)!` : `🍺 已花费 ${restCost}G 安排周目休养（下一次远征结束自动满血、减压80并治愈重伤与疾病）！`);
        }
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    rg.querySelectorAll('[data-goto-guild]').forEach(b => {
      b.onclick = () => { showHamlet('secGuild'); };
    });
    rg.querySelectorAll('[data-lock-q]').forEach(b => {
      b.onclick = () => {
        const [uid, qid] = b.dataset.lockQ.split(':');
        const h = G.roster.find(x => x.uid === uid);
        if (!h) return;
        const lockedCnt = (h.posQuirks || []).filter(x => x && x.locked).length;
        if (lockedCnt >= 3) { showBanner(isEn() ? '🔒 Max 3 locked positive quirks per hero (unlock one first to free a slot)!' : '🔒 每名英雄最多同时锁定 3 个正面怪癖（可先点击「解」释放槽位）！', true); return; }
        if (G.gold < lockCost) { showBanner(isEn() ? `Locking a quirk requires ${lockCost} Gold!` : `锁定怪癖需要 ${lockCost} 金币！`, true); return; }
        const q = (h.posQuirks || []).find(x => x.id === qid);
        if (!q || q.locked) return;
        G.gold -= lockCost; q.locked = true;
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('buff', { gainScale: 0.82 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `🔒 Locked positive quirk (${lockedCnt + 1}/3)!` : `🔒 已锁定正面怪癖（${lockedCnt + 1}/3）！`);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    rg.querySelectorAll('[data-unlock-q]').forEach(b => {
      b.onclick = () => {
        const [uid, qid] = b.dataset.unlockQ.split(':');
        const h = G.roster.find(x => x.uid === uid);
        if (!h) return;
        const q = (h.posQuirks || []).find(x => x.id === qid);
        if (!q || !q.locked) return;
        q.locked = false;
        showBanner(isEn() ? '🔓 Unlocked positive quirk!' : '🔓 已解除正面怪癖锁定！');
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    rg.querySelectorAll('[data-rem-q]').forEach(b => {
      b.onclick = () => {
        const [uid, qid] = b.dataset.remQ.split(':');
        const h = G.roster.find(x => x.uid === uid);
        if (!h || G.gold < remCost) { showBanner(isEn() ? `Removing a negative quirk requires ${remCost} Gold!` : `移除负面怪癖需要 ${remCost} 金币！`, true); return; }
        G.gold -= remCost;
        h.negQuirks = (h.negQuirks || []).filter(x => (typeof x === 'string' ? x : x.id) !== qid);
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('heal', { gainScale: 0.82 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? '✨ Negative quirk removed!' : `✨ 负面怪癖已成功移除！`);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    rg.querySelectorAll('[data-cure-d]').forEach(b => {
      b.onclick = () => {
        const [uid, did] = b.dataset.cureD.split(':');
        const h = G.roster.find(x => x.uid === uid);
        if (!h || G.gold < cureCost) { showBanner(isEn() ? `Curing disease requires ${cureCost} Gold!` : `治愈疾病需要 ${cureCost} 金币！`, true); return; }
        G.gold -= cureCost;
        h.diseases = (h.diseases || []).filter(x => (typeof x === 'string' ? x : x.id) !== did);
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('heal', { gainScale: 0.85 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? '💊 Disease cured!' : `💊 疾病已治愈！`);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    rg.querySelectorAll('[data-inscribe-mem]').forEach(b => {
      b.onclick = () => {
        const h = G.roster.find(x => x.uid === b.dataset.inscribeMem);
        if (!h || !window.DDSystems) return;
        if (G.gold < 150) { showBanner(isEn() ? 'Engraving a Hero Memory requires 150 Gold!' : '铭刻英雄记忆需要 150 金币！', true); return; }
        const avail = DDSystems.DD_MEMORIES.filter(m => !(h.memories || []).includes(m.id));
        if (!avail.length) return;
        const pick = avail[Math.floor(Math.random() * avail.length)];
        G.gold -= 150;
        h.memories.push(pick.id);
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.92 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `🧠 ${h.en_name || h.zh_name} engraved permanent memory [${pick.en || pick.zh}] (${pick.descEn || pick.desc})! Lost upon death.` : `🧠 ${h.zh_name} 铭刻永久记忆【${pick.zh}】(${pick.desc})！阵亡后将清零。`);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    rg.querySelectorAll('[data-dismiss]').forEach(b => {
      b.onclick = () => {
        const uid = b.dataset.dismiss;
        const h = G.roster.find(x => x.uid === uid);
        if (!h) return;
        const eqCount = Object.values(h.equipment || {}).filter(Boolean).length;
        const hDisp = isEn() ? (h.en_name || h.zh_name) : h.zh_name;
        openConfirmModal(
          isEn() ? '⚠️ Confirm Dismiss Hero' : '⚠️ 确认遣散英雄',
          isEn() ? `Dismiss <b>${hDisp}</b> (Lv.${h.level})?${eqCount > 0 ? `<br><b>${eqCount} equipped item(s)</b> will be safely returned to the Vault.` : ''}` : `确定要遣散 <b>${h.zh_name}</b> (Lv.${h.level}) 吗？${eqCount > 0 ? `<br>其已穿戴的 <b>${eqCount} 件装备</b> 将自动卸下并退回仓库。` : ''}`,
          () => {
            if (h.equipment) {
              Object.keys(h.equipment).forEach(sk => {
                if (h.equipment[sk]) { G.vault.push(h.equipment[sk]); h.equipment[sk] = null; }
              });
            }
            G.partyUids = G.partyUids.filter(u => u !== uid);
            G.restingUids = (G.restingUids || []).filter(u => u !== uid);
            G.roster = G.roster.filter(x => x.uid !== uid);
            showBanner(isEn() ? `👋 Dismissed ${hDisp}${eqCount > 0 ? ` (${eqCount} item(s) returned to Vault)` : ''}.` : `👋 已遣散 ${h.zh_name}${eqCount > 0 ? `，${eqCount} 件装备已安全退回仓库` : ''}。`);
            persist(); updateHamletHud(); renderStagecoach();
          }
        );
      };
    });
    renderCampHeroPathsSection();
    renderGraveyardSection();
  }

  let _campPathHeroUid = null;
  function renderCampHeroPathsSection() {
    const box = document.getElementById('campHeroPathsSection');
    if (!box || !window.DDSystems || typeof DDSystems.getHeroPathsForHero !== 'function') return;
    if (!Array.isArray(G.roster) || !G.roster.length) {
      box.innerHTML = '';
      return;
    }
    if (!G.heroPaths || typeof G.heroPaths !== 'object' || Array.isArray(G.heroPaths)) G.heroPaths = {};
    let hero = G.roster.find(h => h && h.uid === _campPathHeroUid) || G.roster[0];
    if (!hero) { box.innerHTML = ''; return; }
    _campPathHeroUid = hero.uid;
    const paths = DDSystems.getHeroPathsForHero(hero.id);
    const curPath = DDSystems.resolveHeroPath ? DDSystems.resolveHeroPath(hero.id, hero.heroPath || G.heroPaths[hero.id] || 'wanderer').id : (hero.heroPath || 'wanderer');
    const heroOpts = G.roster.map(h => {
      const hNm = isEn() ? (h.en_name || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].en_name) || h.zh_name || h.id) : (h.zh_name || h.id);
      return `<option value="${escapeHtml(h.uid)}" ${h.uid === hero.uid ? 'selected' : ''}>${escapeHtml(hNm)} · Lv.${h.level || 0}</option>`;
    }).join('');
    const cardsHtml = paths.map(p => {
      const isAct = p.id === curPath;
      const pm = DDSystems.computeHeroProgressionMods(Object.assign({}, hero, { heroPath: p.id }));
      const baseStats = hero.stats || {};
      const estHp = Math.max(12, Math.round((baseStats.maxHp || 40) * (1 + (pm.maxHpPct || 0) / 100)));
      const estProt = Math.max(0, Math.min(60, (baseStats.prot || 5) + (pm.prot || 0)));
      const estSpd = (baseStats.spd || 5) + (pm.spd || 0);
      const estDodge = (baseStats.dodge || 10) + (pm.dodge || 0);
      const estDmg = (pm.dmgPct || 0);
      const estRx = (pm.reactDmgPct || 0);
      const sigBadge = (p.sigHook && p.sigHook.label) ? `<div class="camp-path-sig">★ ${escapeHtml(isEn() ? (p.sigHook.labelEn || p.sigHook.label) : p.sigHook.label)}</div>` : '';
      return `<button type="button" class="camp-path-card${isAct ? ' active' : ''}" data-camp-path-id="${escapeHtml(p.id)}" aria-pressed="${isAct ? 'true' : 'false'}">
        <div class="camp-path-head"><span>${p.icon || '🧭'} ${escapeHtml(isEn() ? (p.en || p.zh) : p.zh)}</span>${isAct ? `<span class="camp-path-tag">${isEn() ? 'Active' : '已启用'}</span>` : ''}</div>
        <div class="camp-path-desc">${escapeHtml(isEn() ? (p.descEn || p.desc || '') : (p.desc || ''))}</div>
        ${sigBadge}
        <div class="camp-path-preview">${isEn() ? `HP ${estHp} · DMG ${estDmg >= 0 ? '+' : ''}${estDmg}% · PROT ${estProt}% · SPD ${estSpd} · DODGE ${estDodge}${estRx ? ` · RXN+${estRx}%` : ''}` : `HP ${estHp} · 伤 ${estDmg >= 0 ? '+' : ''}${estDmg}% · 甲 ${estProt}% · 速 ${estSpd} · 闪 ${estDodge}${estRx ? ` · 反应+${estRx}%` : ''}`}</div>
      </button>`;
    }).join('');
    box.innerHTML = `<div class="camp-paths-bar">
      <div class="camp-paths-title">${isEn() ? '🧭 Hero Paths · Camp Spec Switcher' : '🧭 英雄道途 · 营地实时构筑切换'}</div>
      <select id="campPathHeroSelect" class="q-select" aria-label="${isEn() ? 'Select hero to switch path' : '选择切换道途的英雄'}">${heroOpts}</select>
    </div>
    <div class="camp-paths-grid">${cardsHtml}</div>`;
    const sel = document.getElementById('campPathHeroSelect');
    if (sel) {
      sel.onchange = () => {
        _campPathHeroUid = sel.value;
        renderCampHeroPathsSection();
      };
    }
    box.querySelectorAll('[data-camp-path-id]').forEach(btn => {
      btn.onclick = () => {
        const pid = btn.getAttribute('data-camp-path-id');
        if (!pid || !DDSystems.isValidHeroPath(hero.id, pid)) return;
        hero.heroPath = pid;
        G.heroPaths[hero.id] = pid;
        const pDef = DDSystems.resolveHeroPath(hero.id, pid);
        showBanner(isEn() ? `🧭 ${hero.en_name || hero.zh_name} switched Hero Path: ${pDef.en || pDef.zh}` : `🧭 ${hero.zh_name} 已切换道途：${pDef.zh}`);
        persist();
        renderCampHeroPathsSection();
      };
    });
    if (window.DDHeroPathDeltaStrip && typeof window.DDHeroPathDeltaStrip.enhanceCampHeroPaths === 'function') {
      window.DDHeroPathDeltaStrip.enhanceCampHeroPaths(G, { ddSystems: window.DDSystems });
    }
  }

  function renderGraveyardSection() {
    const box = document.getElementById('graveyardSection');
    if (!box) return;
    if (!Array.isArray(G.graveyard)) G.graveyard = [];
    const pr = G.pendingResurrection;
    let resHtml = '';
    if (pr && Array.isArray(pr.candidates) && pr.candidates.length) {
      resHtml = `
        <div class="resurrect-banner">
          <div style="display:flex;gap:12px;align-items:center;margin-bottom:8px;">
            <img src="${resolvePropPath('prop_resurrection')}" style="width:76px;height:76px;border-radius:12px;border:2px solid #f5b83d;box-shadow:0 0 18px rgba(94,234,212,0.45);object-fit:cover;" alt="resurrect">
            <div>
              <div style="font-weight:900;font-size:15px;color:#ffe799;">${isEn() ? '🕯️ From Beyond · Graveyard Resurrection!' : '🕯️ 彼岸回响 · 墓地复活奇遇！'}</div>
              <div class="prop-lore" style="margin:4px 0 0;">${isEn() ? '"Pale golden soulfire flickers atop the ancient headstones tonight as fallen comrades emerge from the mist — the rift holds only long enough to call one soul back."' : '“墓园深处的旧石碑在今夜亮起幽金色的魂火，迷雾中浮现出昔日战友模糊的轮廓——冥界裂隙仅能维持片刻，你只能将一位亡魂唤回尘世。”'}</div>
            </div>
          </div>
          <div class="grave-grid">
            ${pr.candidates.map(c => `
              <div class="grave-card" style="border-color:#f5b83d;">
                <img src="${escapeHtml(c.sprite)}" alt="${escapeHtml(isEn() ? (c.en_name || c.zh_name) : c.zh_name)}" style="filter:none;">
                <div style="min-width:0;flex:1">
                  <div style="font-weight:900;font-size:12.5px;color:#ffe799;">${escapeHtml(isEn() ? (c.en_name || c.zh_name) : c.zh_name)} · Lv.${c.level || 0}</div>
                  <div style="font-size:10.5px;color:#d6c9ef;">${escapeHtml(isEn() ? (c.classEn || c.classZh) : c.classZh)} · ${isEn() ? `Fallen Week ${c.weekDied}` : `第${c.weekDied}周陨落`}</div>
                  <button class="q-btn q-btn-gold" style="margin-top:4px;padding:3px 8px;font-size:11px;" data-resurrect-uid="${c.uid}">${isEn() ? '✨ Call Back' : '✨ 唤回尘世'}</button>
                </div>
              </div>
            `).join('')}
          </div>
          <div style="margin-top:8px;text-align:right;">
            <button class="q-btn" id="btnDeclineResurrect" style="font-size:11px;">${isEn() ? '🕯️ Let Them Rest (Decline)' : '🕯️ 令其安息（放弃本次复活）'}</button>
          </div>
        </div>`;
    }
    const _gEn = isEn();
    const listHtml = G.graveyard.length ? `
      <div class="grave-grid">
        ${G.graveyard.map((g, gIdx) => {
          const gName = _gEn ? (g.en_name || (DD_HERO_BY_ID[g.id] && DD_HERO_BY_ID[g.id].en_name) || g.zh_name) : g.zh_name;
          const gClass = _gEn ? (g.classEn || (DD_HERO_BY_ID[g.id] && DD_HERO_BY_ID[g.id].classEn) || g.classZh) : g.classZh;
          const gReg = _gEn ? (g.regionEn || g.regionZh || 'Abyss') : (g.regionZh || '未知深渊');
          const gCause = _gEn ? (g.causeEn || g.cause || 'Fallen in Abyss') : (g.cause || '深渊阵亡');
          return `
          <div class="grave-card">
            <img src="${escapeHtml(g.sprite)}" alt="${escapeHtml(gName)}">
            <div style="min-width:0;flex:1">
              <div style="font-weight:900;font-size:12.5px;color:#e6dbf7;">🪦 ${escapeHtml(gName)} <small style="opacity:.75">Lv.${g.level || 0}</small></div>
              <div style="font-size:10.5px;color:#b8acd4;">${escapeHtml(gClass)} · ${_gEn ? `Week ${g.weekDied || 1}` : `第 ${g.weekDied || 1} 周`} · ${escapeHtml(gReg)}</div>
              <div style="font-size:10.5px;color:#f59aaa;">${_gEn ? 'Cause: ' : '死因：'}${escapeHtml(gCause)}</div>
              <button type="button" class="q-btn" style="margin-top:6px;min-height:44px;padding:6px 10px;font-size:11.5px;" data-grave-card-idx="${gIdx}">${_gEn ? '🖼️ Memorial Card PNG' : '🖼️ 导出纪念卡 PNG'}</button>
            </div>
          </div>`;
        }).join('')}
      </div>` : `<div style="font-size:12px;color:#9d91b8;font-style:italic;">${_gEn ? 'The graveyard is quiet. May your torch burn bright so no hero falls past Death\'s Door.' : '墓园此刻寂静无声，尚无冒险者长眠于此。愿火把长明，无人倒在濒死之门后。'}</div>`;

    box.innerHTML = `
      ${resHtml}
      <div class="graveyard-head">
        <img src="${resolvePropPath('prop_graveyard')}" alt="graveyard">
        <div>
          <div style="font-weight:900;font-size:14.5px;color:#e8d6ff;">${_gEn ? `🪦 Hamlet Hero Graveyard (${G.graveyard.length} Fallen)` : `🪦 城镇英雄墓园（长眠 ${G.graveyard.length} 位）`}</div>
          <div style="font-size:11.5px;color:#bfb2db;">${_gEn ? 'Ironman permadeath: heroes slain past Death\'s Door rest here permanently. Victories carry a rare chance to trigger a Resurrection event.' : '铁人永久死亡机制：英雄在濒死之门阵亡后将永久入葬墓园（已铭刻记忆清空）。每次凯旋归来有小概率触发「彼岸回响」复活奇遇。'}</div>
        </div>
      </div>
      ${listHtml}`;

    const renderMemorialCanvas = (entry) => {
      const cv = document.createElement('canvas');
      cv.width = 720; cv.height = 960;
      const ctx = cv.getContext('2d');
      const bg = ctx.createLinearGradient(0, 0, 0, 960);
      bg.addColorStop(0, '#140e24'); bg.addColorStop(0.55, '#1d1433'); bg.addColorStop(1, '#0d0918');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 720, 960);
      ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 4; ctx.strokeRect(24, 24, 672, 912);
      ctx.strokeStyle = 'rgba(212,175,55,0.32)'; ctx.lineWidth = 1.5; ctx.strokeRect(38, 38, 644, 884);
      ctx.fillStyle = '#fde68a'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(isEn() ? 'IRONMAN GRAVEYARD MEMORIAL' : '无限超载 · 铁人墓园纪念碑', 360, 104);
      ctx.fillStyle = '#a78bfa'; ctx.font = '600 20px sans-serif';
      ctx.fillText(isEn() ? 'IN MEMORY OF THE FALLEN' : '深渊无情 · 铭记每一位倒在濒死之门后的勇者', 360, 144);
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(96, 184, 528, 340);
      ctx.strokeStyle = 'rgba(245,158,11,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(96, 184, 528, 340);
      const _enCv = isEn();
      const _cName = _enCv ? (entry.en_name || (DD_HERO_BY_ID[entry.id] && DD_HERO_BY_ID[entry.id].en_name) || entry.zh_name || 'Fallen Hero') : (entry.zh_name || '无名勇者');
      const _cClass = _enCv ? (entry.classEn || (DD_HERO_BY_ID[entry.id] && DD_HERO_BY_ID[entry.id].classEn) || entry.classZh || 'Adventurer') : (entry.classZh || '冒险者');
      const _cReg = _enCv ? (entry.regionEn || entry.regionZh || 'Abyss') : (entry.regionZh || '未知深渊');
      const _cCause = _enCv ? (entry.causeEn || entry.cause || 'Fallen in Abyss') : (entry.cause || '深渊阵亡');
      ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 42px sans-serif';
      ctx.fillText(_cName + ' · Lv.' + (entry.level || 0), 360, 270);
      ctx.fillStyle = '#c4b5fd'; ctx.font = '600 26px sans-serif';
      ctx.fillText(_cClass + (_enCv ? '  |  Fallen Week ' + (entry.weekDied || 1) : '  |  第 ' + (entry.weekDied || 1) + ' 周陨落'), 360, 326);
      ctx.fillStyle = '#93c5fd'; ctx.font = '600 24px sans-serif';
      ctx.fillText((_enCv ? 'Region: ' : '陨落之地：') + _cReg, 360, 382);
      ctx.fillStyle = '#fda4af'; ctx.font = 'bold 26px sans-serif';
      ctx.fillText((_enCv ? 'Fatal Cause: ' : '致命死因：') + _cCause, 360, 448);
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'italic 22px sans-serif';
      ctx.fillText(_enCv ? '"Torches fade, yet resolve endures in the abyss."' : '“火把终会燃尽，唯有战意永存深渊。”', 360, 620);
      ctx.fillStyle = '#94a3b8'; ctx.font = '600 20px sans-serif';
      ctx.fillText('OVERLOAD: CHIBI-DUNGEON  ·  dshwake.ltd/overload', 360, 886);
      return cv;
    };
    window.__ddRenderGraveyardMemorialCanvas = renderMemorialCanvas;
    box.querySelectorAll('[data-grave-card-idx]').forEach(btn => {
      btn.onclick = () => {
        const entry = G.graveyard[Number(btn.dataset.graveCardIdx)];
        if (!entry) return;
        const cv = renderMemorialCanvas(entry);
        const a = document.createElement('a');
        a.download = `memorial_${entry.id || 'hero'}_w${entry.weekDied || 1}.png`;
        a.href = cv.toDataURL('image/png');
        a.click();
        showBanner(isEn() ? `🖼️ Exported Ironman Memorial Card for ${entry.zh_name}!` : `🖼️ 已导出【${entry.zh_name}】铁人墓园纪念卡 PNG！`);
      };
    });
    box.querySelectorAll('[data-resurrect-uid]').forEach(btn => {
      btn.onclick = () => {
        const uid = btn.dataset.resurrectUid;
        const idx = G.graveyard.findIndex(g => g.uid === uid);
        if (idx === -1) return;
        const peekEntry = G.graveyard[idx];
        if (peekEntry && (G.roster || []).some(x => x && x.id === peekEntry.id)) {
          showBanner(isEn() ? `${peekEntry.en_name || peekEntry.zh_name} is already alive in your roster!` : `【${peekEntry.zh_name}】当前已在营地存活，无法重复复活！`, true);
          return;
        }
        const entry = G.graveyard.splice(idx, 1)[0];
        const revived = entry.snapshot ? JSON.parse(JSON.stringify(entry.snapshot)) : recruitHeroInstance(entry.id, () => 0.99);
        revived.uid = 'r_' + (G.nextUid++);
        revived.memories = [];
        revived.injured = false;
        ensureHeroRpgFields(revived);
        revived.hp = Math.max(1, Math.round(getHeroMaxHp(revived) * 0.55));
        revived.stress = 45;
        G.roster.push(revived);
        G.pendingResurrection = null;
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.95 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `🕯️ Beyond Echo! [${revived.en_name || revived.zh_name}] returned to Hamlet (Resolve Lv.${revived.level} kept)!` : `🕯️ 彼岸回响！【${revived.zh_name}】冲破冥雾重返营地（保留决心 Lv.${revived.level}）！`);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    const dec = document.getElementById('btnDeclineResurrect');
    if (dec) dec.onclick = () => {
      G.pendingResurrection = null;
      showBanner(isEn() ? '🕯️ The soul flame fades; the fallen rest in peace.' : '🕯️ 魂火缓缓熄灭，亡魂重归安宁。');
      persist(); renderStagecoach();
    };
    if (window.DDPartyPresets && typeof window.DDPartyPresets.renderPresetBar === 'function') window.DDPartyPresets.renderPresetBar();
  }

  function renderBlacksmith() {
    const t = T();
    const sel = document.getElementById('gearHeroSelect');
    const prev = window._bsSelectedHeroUid || sel.value;
    sel.innerHTML = G.roster.map(h => {
      const _hn = isEn() ? (h.en_name || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].en_name) || h.zh_name) : h.zh_name;
      const _hc = isEn() ? (h.classEn || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].classEn) || h.classZh) : h.classZh;
      return `<option value="${escapeHtml(h.uid)}">${escapeHtml(_hn)} (${escapeHtml(_hc)})</option>`;
    }).join('');
    if (prev && G.roster.some(h => h.uid === prev)) sel.value = prev;
    const hero = G.roster.find(h => h.uid === sel.value) || G.roster[0];
    if (!hero) return;
    ensureHeroRpgFields(hero);
    window._bsSelectedHeroUid = hero.uid;
    if (!window._bsSelectedSlotId || !DD_SLOT_BY_ID[window._bsSelectedSlotId]) window._bsSelectedSlotId = 'weapon_l';
    if (!window._bsActiveTab) window._bsActiveTab = 'forge';
    const selSlotId = window._bsSelectedSlotId;
    const selSlotObj = DD_SLOT_BY_ID[selSlotId];
    const bsLv = (G.facilities && G.facilities.blacksmith) || 1;
    const maxEnh = getBlacksmithMaxEnhance();
    const facInfo = document.getElementById('bsFacilityInfo');
    if (facInfo) facInfo.textContent = isEn()
      ? `Blacksmith Lv.${bsLv}/5 · Max Enhance +${maxEnh} · Ore ${G.forgeOre || 0}⚒️ · Heirlooms ${G.heirlooms || 0}🏺 · Boss Relics ${G.bossRelics || 0}💎`
      : `铁匠铺 Lv.${bsLv}/5 · 强化 +${maxEnh} · 精铁 ${G.forgeOre || 0}⚒️ · 传家宝 ${G.heirlooms || 0}🏺 · 首领印记 ${G.bossRelics || 0}💎`;

    const bonus = computeEquipmentBonuses(hero.equipment, hero.enhanceMap);
    const _bsEn = isEn();
    const _bsSlotName = (s) => _bsEn ? (s.en || s.zh) : s.zh;
    const _bsHeroName = _bsEn ? (hero.en_name || (DD_HERO_BY_ID[hero.id] && DD_HERO_BY_ID[hero.id].en_name) || hero.zh_name) : hero.zh_name;
    document.getElementById('heroActiveSets').innerHTML =
      (bonus.activeSets.length ? bonus.activeSets.map(s => `<b style="color:var(--gold-hi)">${_bsEn ? (s.en || s.name || s.zh) : s.zh}(${s.count}${_bsEn ? 'pc' : '件'})</b>`).join(' · ') : (_bsEn ? 'No active sets' : '尚未激活套装'));

    // Left 10-slot selector using character-matched placeholder art
    const slotOrder = ['hat', 'acc_c', 'weapon_l', 'weapon_r', 'clothes', 'bracer', 'pants', 'shoes', 'acc_l', 'acc_r'];
    document.getElementById('heroEquipSlots').innerHTML = slotOrder.map(sid => {
      const sl = DD_SLOT_BY_ID[sid];
      const eqId = hero.equipment && hero.equipment[sid];
      const it = eqId ? DD_EQUIP_BY_ID[eqId] : null;
      const enh = (it && it.isCrafted) ? Math.min(5, Math.max(0, Number(it.enhanceLv != null ? it.enhanceLv : (hero.enhanceMap[it.id] || 0)))) : 0;
      const phIcon = (typeof getHeroSlotPlaceholder === 'function') ? getHeroSlotPlaceholder(hero.id, sid) : resolveSlotIcon(sl.icon);
      return `<button type="button" class="bs-slot-card ${sid === selSlotId ? 'active' : ''}" data-bs-slot="${sid}">
        <div style="position:relative;flex-shrink:0;"><img src="${it ? it.icon : phIcon}" class="${it ? '' : 'placeholder'}" alt="${escapeHtml(isEn() ? (sl.en || sl.zh) : sl.zh)}">${typeof renderLowDurabilityBadge === 'function' ? renderLowDurabilityBadge(it) : ''}</div>
        <div style="min-width:0;flex:1;">
          <div style="font-size:11px;font-weight:900;color:${sid === selSlotId ? '#fef08a' : '#e4dcf7'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${_bsSlotName(sl)}${enh > 0 ? ` +${enh}` : ''}</div>
          <div style="font-size:10px;color:${it ? '#c4b5fd' : '#8e84b2'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${it ? escapeHtml(_bsEn ? (it.nameEn || it.en_name || it.name) : it.name) : (_bsEn ? '(Empty)' : '（空槽位）')}</div>
        </div>
      </button>`;
    }).join('');
    document.getElementById('heroEquipSlots').querySelectorAll('[data-bs-slot]').forEach(btn => {
      btn.onclick = () => { window._bsSelectedSlotId = btn.dataset.bsSlot; window._bsLockStatKey = null; renderBlacksmith(); };
    });
    if (window.DDGearCompareDelta && typeof window.DDGearCompareDelta.renderBlacksmithDeltaBar === 'function') {
      window.DDGearCompareDelta.renderBlacksmithDeltaBar(G);
    }

    // Workbench tabs
    const tabsEl = document.getElementById('bsWorkbenchTabs');
    if (tabsEl) {
      tabsEl.querySelectorAll('[data-bs-tab]').forEach(tb => {
        tb.classList.toggle('active', tb.dataset.bsTab === window._bsActiveTab);
        tb.onclick = () => { window._bsActiveTab = tb.dataset.bsTab; renderBlacksmith(); };
      });
    }

    if (window.DDBlacksmithBatchEnhance && typeof window.DDBlacksmithBatchEnhance.mount === 'function') {
      window.DDBlacksmithBatchEnhance.mount(G, hero, DD_EQUIP_BY_ID, getBlacksmithMaxEnhance(), getHeroMaxHp, isEn(), (res) => {
        if (res && res.upgraded > 0) {
          showBanner(isEn()
            ? `🔨 Batch Enhanced ${res.upgraded} crafted item(s) +1 (-${res.totalGold}G${res.totalOre ? ` -${res.totalOre}⚒️` : ''})`
            : `🔨 批量淬炼成功！${res.upgraded} 件镇锻装备全部 +1（消耗 ${res.totalGold}G${res.totalOre ? ` + ${res.totalOre}⚒️` : ''}${res.totalSac ? ` + ${res.totalSac} 掉落素材` : ''}）`);
          persist();
          updateHamletHud();
          renderBlacksmith();
        }
      });
    }
    const bodyEl = document.getElementById('bsWorkbenchBody');
    const selEqId = hero.equipment[selSlotId];
    const selIt = selEqId ? DD_EQUIP_BY_ID[selEqId] : null;
    const selEnh = (selIt && selIt.isCrafted) ? Math.min(5, Math.max(0, Number(selIt.enhanceLv != null ? selIt.enhanceLv : (hero.enhanceMap[selIt.id] || 0)))) : 0;
    const ccNow = getCraftCost();
    const rcNow = getClassRelicCraftCost();
    const csInfo = (typeof DD_CLASS_RELIC_BY_HERO !== 'undefined') ? DD_CLASS_RELIC_BY_HERO[hero.id] : null;

    function getUnlockedSetRegions() {
      const unlocked = new Set(['northern_frost']);
      if (G && G.exploredRegions && typeof G.exploredRegions === 'object') {
        Object.keys(G.exploredRegions).forEach(r => { if (G.exploredRegions[r]) unlocked.add(r); });
      }
      if (G && G.exp && G.exp.regionId) unlocked.add(G.exp.regionId);
      const checkItem = (idOrObj) => {
        const it = typeof idOrObj === 'string' ? DD_EQUIP_BY_ID[idOrObj] : idOrObj;
        if (it && it.region) unlocked.add(it.region);
      };
      if (G && Array.isArray(G.vault)) G.vault.forEach(checkItem);
      if (G && Array.isArray(G.roster)) {
        G.roster.forEach(h => {
          if (h && h.equipment) Object.values(h.equipment).forEach(checkItem);
        });
      }
      return unlocked;
    }
    const _unlockedRegs = getUnlockedSetRegions();
    const _buildRegionalSetOptions = (enFlag, includeAuto) => {
      const autoOpt = includeAuto ? `<option value="auto">${enFlag ? '🎲 Random Unlocked Set' : '🎲 随机已解锁区域套装'}</option>` : '';
      return autoOpt + DD_SETS.filter(s => !s.isClassSet).map(s => {
        const regId = s.region || '';
        const isOpen = _unlockedRegs.has(regId);
        const sNm = enFlag ? (s.en || s.name || s.zh) : s.zh;
        const rNm = enFlag ? (s.regionEn || regId) : (s.regionZh || regId);
        if (isOpen) return `<option value="${s.id}">${escapeHtml(sNm)} (${escapeHtml(rNm)})</option>`;
        return `<option value="${s.id}" disabled>🔒 ${escapeHtml(sNm)} (${enFlag ? 'Explore ' + escapeHtml(rNm) + ' to unlock' : '探索/通关「' + escapeHtml(rNm) + '」解锁'})</option>`;
      }).join('');
    };

    if (window._bsActiveTab === 'forge') {
      const _selSlotLabel = _bsSlotName(selSlotObj);
      const setsOpts = _buildRegionalSetOptions(_bsEn, true);
      const _ownAllRelic = Boolean(csInfo && Object.values(hero.equipment || {}).concat(G.vault || []).some(id => DD_EQUIP_BY_ID[id] && DD_EQUIP_BY_ID[id].isClassRelic && DD_EQUIP_BY_ID[id].heroRestrict === hero.id && DD_EQUIP_BY_ID[id].slot === 'acc_c') && Object.values(hero.equipment || {}).concat(G.vault || []).some(id => DD_EQUIP_BY_ID[id] && DD_EQUIP_BY_ID[id].isClassRelic && DD_EQUIP_BY_ID[id].heroRestrict === hero.id && DD_EQUIP_BY_ID[id].slot === csInfo.sigSlot));
      const canCraft = G.gold >= ccNow.gold && (G.forgeOre || 0) >= ccNow.ore && (G.heirlooms || 0) >= (ccNow.heirlooms || 1);
      const noviceBadgeHtml = ccNow.isNoviceDiscount
        ? `<div class="bs-novice-aid-badge" style="font-size:11.5px;font-weight:800;color:#6ee7b7;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.48);border-radius:8px;padding:5px 9px;margin-bottom:8px;">${_bsEn ? `🆓 Novice Forge Aid (${ccNow.remaining}/3 left · 90🪙+5⚒️+1🏺) — Gear up bare heroes fast!` : `🆓 新手首件锻造特惠（前3周余 ${ccNow.remaining}/3 次 · 仅需 90🪙+5⚒️+1🏺），快速配齐空槽英雄！`}</div>`
        : '';
      const canRelic = !_ownAllRelic && bsLv >= rcNow.reqBsLv && G.gold >= rcNow.gold && (G.forgeOre || 0) >= rcNow.ore && (G.heirlooms || 0) >= rcNow.heirlooms && (G.bossRelics || 0) >= rcNow.bossRelics;
      bodyEl.innerHTML = `
        ${noviceBadgeHtml}
        <div class="bs-flow-guide" style="font-size:11px;color:#bae6fd;background:rgba(14,116,144,0.22);border:1px solid rgba(56,189,248,0.4);border-radius:8px;padding:5px 9px;margin-bottom:8px;line-height:1.35;">${_bsEn ? '💡 <b>Quick Forge Flow</b>: Pick a slot → Forge unlocked regional set pieces (2/4/6pc mix-and-match) → Enhance or re-attune Boss drops freely.' : '💡 <b>工坊极速路线</b>：选英雄槽位 → 按已探索区域补件锻造（2/4/6件混搭质变）→ 强化 +3/+5 或给掉落装自由转套注魂'}</div>
        <div style="font-size:12.5px;font-weight:900;color:#fef08a;margin-bottom:6px;">${_bsEn ? `⚒️ Targeted Forge [${_selSlotLabel}] · Regional Set` : `⚒️ 定向锻造【${selSlotObj.zh}】· 区域蓝图套装`}</div>
        <div style="font-size:11px;color:#c7bee6;margin-bottom:8px;">${_bsEn ? 'Blueprints unlock as you explore each region (Northern Frost unlocked by default). 2pc core stats · 4pc Core Proc · 6pc Ultimate.' : '探索/通关新区域即解锁该区 3 套蓝图（极北霜林默认开放）。2件属性 · 4件核心机制 · 6件终极质变，自由混搭。'}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px;">
          <select id="bsCraftSetSelect" class="q-select" style="flex:1;min-width:180px;">${setsOpts}</select>
          <button class="q-btn q-btn-mint" id="btnBsCraftSlot" ${canCraft ? '' : 'disabled'}>${_bsEn ? `⚒️ ${!selIt ? 'Craft & Equip' : 'Forge'} [${_selSlotLabel}] (${ccNow.gold}🪙+${ccNow.ore}⚒️+${ccNow.heirlooms}🏺)` : `⚒️ ${!selIt ? '打造并直接穿戴' : '锻造'}【${selSlotObj.zh}】(${ccNow.gold}🪙+${ccNow.ore}⚒️+${ccNow.heirlooms}🏺)`}</button>
        </div>
        <div style="padding:10px 12px;border-radius:11px;background:rgba(124,45,18,0.28);border:1.5px solid rgba(245,158,11,0.55);">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            ${csInfo ? `<img src="${csInfo.icon}" style="width:42px;height:42px;border-radius:9px;border:1.5px solid #f59e0b;background:#160d26;" alt="${escapeHtml(_bsEn ? (_bsHeroName + ' Class Relic') : csInfo.zh)}">` : ''}
            <div style="flex:1;min-width:180px;">
              <div style="font-size:12.5px;font-weight:900;color:#fde047;">${_bsEn ? `👑 ${escapeHtml(_bsHeroName)} Class Relic` : `👑 ${escapeHtml(hero.zh_name)} 专属先祖圣物【${csInfo ? csInfo.zh : '职业圣物'}】`}</div>
              <div style="font-size:11px;color:#fed7aa;margin-top:2px;">${_bsEn ? '2-piece class relic unlocks signature high-risk, high-reward hero mechanics.' : (csInfo ? csInfo.desc : '2件套激活专属职业质变，含暗黑地牢式高风险高收益词条。')}</div>
            </div>
            <button class="q-btn q-btn-gold" id="btnBsCraftRelic" ${canRelic ? '' : 'disabled'}>
              ${_bsEn ? (bsLv < rcNow.reqBsLv ? `🔒 Needs Forge Lv.${rcNow.reqBsLv}` : _ownAllRelic ? '✅ 2/2 Relics Owned' : `👑 Forge Relic (${rcNow.gold}🪙+${rcNow.ore}⚒️+${rcNow.heirlooms}🏺+${rcNow.bossRelics}💎)`) : (bsLv < rcNow.reqBsLv ? `🔒 需铁匠铺 Lv.${rcNow.reqBsLv}` : _ownAllRelic ? '✅ 已集齐 2 件圣物' : `👑 锻造圣物 (${rcNow.gold}🪙+${rcNow.ore}⚒️+${rcNow.heirlooms}🏺+${rcNow.bossRelics}💎)`)}
            </button>
          </div>
        </div>
        <div style="margin-top:10px;padding:9px 12px;border-radius:10px;background:rgba(30,22,56,0.72);border:1px solid #4c3e7d;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div style="font-size:11px;color:#d8cef2;flex:1;min-width:190px;">${_bsEn ? '🏺 <b>Surplus Exchange</b>: Refine Heirlooms or liquidate surplus Heirlooms/Ore into Gold.' : '🏺 <b>工坊置换与变现</b>：精炼传家宝，或一键将溢出传家宝/精铁折现为金币。'}</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button class="q-btn q-btn-mint" id="btnBsSellHeirlooms" style="min-height:44px;" ${(G.heirlooms || 0) >= 5 ? '' : 'disabled'}>${_bsEn ? '🏺 5 Heirlooms → 350🪙' : '🏺 5传家宝→350🪙'}</button>
            <button class="q-btn q-btn-mint" id="btnBsSellOre" style="min-height:44px;" ${(G.forgeOre || 0) >= 15 ? '' : 'disabled'}>${_bsEn ? '⚒️ 15 Ore → 300🪙' : '⚒️ 15精铁→300🪙'}</button>
            <button class="q-btn q-btn-gold" id="btnBsBuyOre" style="min-height:44px;" title="${_bsEn ? `Gold: ${G.gold || 0} · Forge Ore: ${G.forgeOre || 0}` : `当前金币: ${G.gold || 0} · 精铁: ${G.forgeOre || 0}`}" ${(G.gold || 0) >= 320 ? '' : 'disabled'}>${_bsEn ? '🪙 320G → +15 Ore' : '🪙 320金→+15精铁'}</button>
            <button class="q-btn q-btn-cream" id="btnBsTradeHeirloom" ${(G.forgeOre || 0) >= 25 && G.gold >= 1200 ? '' : 'disabled'}>${_bsEn ? '🏺 Refine +5 Heirlooms' : '🏺 精炼 +5 传家宝'}</button>
          </div>
        </div>`;
      const bCraft = document.getElementById('btnBsCraftSlot');
      if (bCraft) bCraft.onclick = () => {
        let chosenSet = document.getElementById('bsCraftSetSelect')?.value || 'auto';
        if (chosenSet === 'auto') {
          const _openSets = DD_SETS.filter(s => s && !s.isClassSet && _unlockedRegs.has(s.region));
          if (_openSets.length) chosenSet = _openSets[Math.floor(Math.random() * _openSets.length)].id;
        }
        eqSelectedSlotId = selSlotId;
        window._bsOverrideCraftSet = chosenSet;
        craftGearForSelectedSlot(hero);
        window._bsOverrideCraftSet = null;
        updateHamletHud(); renderBlacksmith();
      };
      const bRelic = document.getElementById('btnBsCraftRelic');
      if (bRelic) bRelic.onclick = () => { craftClassRelicForHero(hero); updateHamletHud(); renderBlacksmith(); };
      const bSellH = document.getElementById('btnBsSellHeirlooms');
      if (bSellH) bSellH.onclick = () => {
        if (!window.DDAbyssPrestige || typeof window.DDAbyssPrestige.exchangeSurplusToGold !== 'function') return;
        const res = window.DDAbyssPrestige.exchangeSurplusToGold(G, 'heirlooms', 1);
        if (!res.ok) return;
        persist(); updateHamletHud(); renderBlacksmith();
        showBanner(isEn() ? `🏺 Exchanged ${res.spent} Heirlooms → +${res.goldGained}🪙!` : `🏺 传家宝变现完成！消耗 ${res.spent}🏺，获得 +${res.goldGained}🪙！`);
      };
      const bSellO = document.getElementById('btnBsSellOre');
      if (bSellO) bSellO.onclick = () => {
        if (!window.DDAbyssPrestige || typeof window.DDAbyssPrestige.exchangeSurplusToGold !== 'function') return;
        const res = window.DDAbyssPrestige.exchangeSurplusToGold(G, 'forgeOre', 1);
        if (!res.ok) return;
        persist(); updateHamletHud(); renderBlacksmith();
        showBanner(isEn() ? `⚒️ Exchanged ${res.spent} Ore → +${res.goldGained}🪙!` : `⚒️ 精铁变现完成！消耗 ${res.spent}⚒️，获得 +${res.goldGained}🪙！`);
      };
      const bBuyO = document.getElementById('btnBsBuyOre');
      if (bBuyO) bBuyO.onclick = () => {
        if (!window.DDAbyssPrestige || typeof window.DDAbyssPrestige.exchangeGoldToOre !== 'function') return;
        const res = window.DDAbyssPrestige.exchangeGoldToOre(G, 1);
        if (!res.ok) return;
        persist(); updateHamletHud(); renderBlacksmith();
        showBanner(isEn() ? `Bought +${res.oreGained} Forge Ore for ${res.spentGold}G!` : `精铁采购完成！消耗 ${res.spentGold} 金币，获得 +${res.oreGained} 精铁！`);
      };
      const bTrade = document.getElementById('btnBsTradeHeirloom');
      if (bTrade) bTrade.onclick = () => {
        if ((G.forgeOre || 0) < 25 || G.gold < 1200) return;
        G.forgeOre -= 25; G.gold -= 1200; G.heirlooms = (G.heirlooms || 0) + 5;
        persist(); updateHamletHud(); renderBlacksmith();
        showBanner(isEn() ? '🏺 Refined! Spent 25⚒️ + 1200🪙 for +5🏺 Heirlooms!' : '🏺 精炼完成！消耗 25⚒️ + 1200🪙，获得 +5🏺 传家宝！');
      };
    } else if (window._bsActiveTab === 'enhance') {
      const matCnt = countMonsterDropMaterials();
      const enhGold = 100 + selEnh * 85;
      const enhOreBase = selEnh >= 2 ? (selEnh - 1) * 4 : 0;
      const enhOreNeed = enhOreBase + (matCnt === 0 ? 8 : 0);
      if (!selIt || !selIt.isCrafted) {
        bodyEl.innerHTML = _bsEn ? `<div style="padding:14px;color:#c7bee6;font-size:12px;">💡 Current [${escapeHtml(_selSlotLabel)}] ${selIt ? `has monster-drop "${escapeHtml(selIt.nameEn || selIt.name)}" (infuse a set soul under Soul Infuse)` : 'is empty'}. Select an equipped <b>Town-Crafted</b> piece to temper +1→+5.</div>` : `<div style="padding:14px;color:#c7bee6;font-size:12px;">💡 当前【${selSlotObj.zh}】${selIt ? `穿戴的「${escapeHtml(selIt.name)}」为怪物掉落装备（可在「秘法注魂」中注入套装灵魂）` : '为空槽位'}。请先选择已穿戴的<b>城镇打造装备</b>进行 +1→+5 淬炼强化。</div>`;
      } else {
        const canEnh = selEnh < maxEnh && G.gold >= enhGold && (G.forgeOre || 0) >= enhOreNeed;
        const ms3 = getEnhanceMilestoneDesc(selIt.slot, 3);
        const ms5 = getEnhanceMilestoneDesc(selIt.slot, 5);
        bodyEl.innerHTML = `
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
            <img src="${selIt.icon}" style="width:44px;height:44px;border-radius:10px;border:1.5px solid var(--gold-hi);background:#120d26;" alt="${escapeHtml(isEn() ? (selIt.en_name || selIt.name) : selIt.name)}">
            <div>
              <div style="font-size:13px;font-weight:900;color:#fef08a;">${selIt.name} <span style="color:#7dd3fc;">+${selEnh} / +${maxEnh}</span></div>
              <div style="font-size:11px;color:#ffe599;margin-top:2px;">${formatStatsZh(getEffectiveItemStats(selIt, hero.enhanceMap))}</div>
            </div>
          </div>
          <div style="font-size:11px;color:#d8cef2;line-height:1.55;margin-bottom:10px;">
            <div>${selEnh >= 3 ? '✅' : '🔒'} <b>${isEn() ? '+3 Temper Milestone:' : '+3 淬火里程碑：'}</b> ${ms3}</div>
            <div>${selEnh >= 5 ? '✅' : '🔒'} <b>${isEn() ? '+5 Masterwork Milestone:' : '+5 宗师里程碑：'}</b> ${ms5.split('｜').pop() || ms5}</div>
          </div>
          <button class="q-btn q-btn-gold" id="btnBsEnhance" ${canEnh ? '' : 'disabled'}>
            ${selEnh >= maxEnh
              ? (selEnh >= 5 ? (isEn() ? '✅ Max Tier +5 Reached' : '✅ 已达满阶 +5') : (isEn() ? `🔒 Upgrade Blacksmith to Unlock +${selEnh + 1}` : `🔒 升级铁匠铺解锁 +${selEnh + 1}`))
              : (isEn()
                  ? `🔨 Temper +${selEnh}→+${selEnh + 1} (${enhGold}🪙${enhOreNeed > 0 ? `+${enhOreNeed}⚒️` : ''}${matCnt > 0 ? ` + 1 Drop Mat (${matCnt} owned)` : ' · Uses 8⚒️ if no mat'})`
                  : `🔨 淬炼强化 +${selEnh}→+${selEnh + 1} (${enhGold}🪙${enhOreNeed > 0 ? `+${enhOreNeed}⚒️` : ''}${matCnt > 0 ? ` + 1掉落素材(现${matCnt})` : ' · 无素材自动改用8⚒️'})`)}
          </button>`;
        const bEnh = document.getElementById('btnBsEnhance');
        if (bEnh) bEnh.onclick = () => { eqSelectedSlotId = selSlotId; enhanceSelectedSlot(hero); updateHamletHud(); renderBlacksmith(); };
      }
    } else if (window._bsActiveTab === 'reforge') {
      const _enRf = isEn();
      const _statDictRf = (_enRf && typeof STAT_EN !== 'undefined') ? STAT_EN : STAT_ZH;
      const _aspectDonors = selIt ? (G.vault || []).map((eid, vIdx) => ({ vIdx, eid, it: DD_EQUIP_BY_ID[eid] }))
        .filter(x => x.it && x.it.implicitId && x.it.slot === selIt.slot && x.it.id !== selIt.id) : [];
      const _canTransferAspect = Boolean(selIt && (selIt.rarity === 'legendary' || selIt.rarity === 'mythic') && _aspectDonors.length > 0 && G.gold >= 120 && (G.forgeOre || 0) >= 6 && typeof transferBossAspect === 'function');
      const _aspectBoxHtml = selIt ? `
        <div style="margin-top:10px;padding:10px;border-radius:10px;background:rgba(30,22,52,0.72);border:1px solid rgba(192,132,252,0.38);">
          <div style="font-size:12px;font-weight:900;color:#e9d5ff;margin-bottom:4px;">${_enRf ? '✨ Transfer Boss Aspect (Diablo 3 Style · 120🪙 + 6⚒️)' : '✨ 转移独特机制（暗黑3威能转移 · 120🪙 + 6⚒️）'}</div>
          <div style="font-size:11px;color:#c7bee6;margin-bottom:6px;">${_enRf ? 'Extract a Boss dark-trinket mechanism from a same-slot Vault item and imprint it losslessly onto this Legendary/Mythic item (consumes donor).' : '将仓库中淘汰的同槽位 Boss 暗黑独特机制无损转移至当前传说/神话装上（消耗原件，保留高白值与套装）。'}</div>
          ${(selIt.rarity === 'legendary' || selIt.rarity === 'mythic') ? (_aspectDonors.length ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <select id="bsAspectDonorSelect" class="q-select" style="flex:1;min-width:180px;">
                ${_aspectDonors.map(d => `<option value="${d.vIdx}">${escapeHtml(_enRf ? (d.it.en_name || d.it.name) : d.it.name)} · 👑${escapeHtml(_enRf ? (d.it.implicitEn || d.it.implicitZh || d.it.implicitId) : (d.it.implicitZh || d.it.implicitId))}</option>`).join('')}
              </select>
              <button class="q-btn q-btn-gold" id="btnBsTransferAspect" ${_canTransferAspect ? '' : 'disabled'}>✨ ${_enRf ? 'Transfer Aspect (120🪙+6⚒️)' : '转移独特机制 (120🪙+6⚒️)'}</button>
            </div>
          ` : `<div style="font-size:11px;color:#9d94bd;">${_enRf ? 'No same-slot Boss Aspect items in Vault yet.' : '仓库暂无同槽位带 Boss 独特机制的闲置装备。'}</div>`) : `<div style="font-size:11px;color:#9d94bd;">${_enRf ? 'Equip a Legendary or Mythic item to receive a transferred Boss Aspect.' : '请选中传说或神话品质装备作为威能接收载体。'}</div>`}
        </div>` : '';
      const _bindTransferAspect = () => {
        const bAsp = document.getElementById('btnBsTransferAspect');
        if (!bAsp) return;
        bAsp.onclick = () => {
          const selEl = document.getElementById('bsAspectDonorSelect');
          if (!selEl || !selIt || G.gold < 120 || (G.forgeOre || 0) < 6 || typeof transferBossAspect !== 'function') return;
          const vIdx = Number(selEl.value);
          const donorId = G.vault && G.vault[vIdx];
          const donorIt = donorId ? DD_EQUIP_BY_ID[donorId] : null;
          if (!donorIt) return;
          const res = transferBossAspect(donorIt, selIt);
          if (!res || res.error) { showBanner((res && res.error) || (_enRf ? '❌ Aspect transfer failed' : '❌ 机制转移失败'), true); return; }
          const outIt = res.item || selIt;
          if (outIt.id !== selIt.id) hero.equipment[selSlotId] = outIt.id;
          G.vault.splice(vIdx, 1);
          G.gold -= 120; G.forgeOre -= 6;
          if (!Array.isArray(G.craftedItems)) G.craftedItems = [];
          const _ci = G.craftedItems.findIndex(x => x && x.id === outIt.id);
          if (_ci === -1) G.craftedItems.push(outIt); else G.craftedItems[_ci] = outIt;
          clampHeroHp(hero);
          persist(); updateHamletHud(); renderBlacksmith();
          try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('relic_drop', { gainScale: 0.94 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          showBanner(_enRf ? `✨ Transferred Boss Aspect [${res.aspectEn}] onto [${outIt.en_name || outIt.name}]!` : `✨ 成功将独特机制【${res.aspectZh}】转移至【${outIt.name}】！`);
        };
      };

      if (!selIt) {
        bodyEl.innerHTML = _enRf
          ? `<div style="padding:14px;color:#c7bee6;font-size:12px;">💡 Equip an item in this slot to <b>Reforge Sub-Affixes</b> or <b>Transfer a Boss Aspect</b>.</div>`
          : `<div style="padding:14px;color:#c7bee6;font-size:12px;">💡 请先在该槽位穿戴装备，即可进行<b>副词条重铸/负面缓解</b>或<b>Boss 独特机制转移</b>。</div>`;
      } else if (!selIt.isCrafted) {
        const _canSubRf = Boolean((selIt.rarity === 'rare' || selIt.rarity === 'epic' || selIt.rarity === 'legendary' || selIt.rarity === 'mythic') && G.gold >= 60 && (G.forgeOre || 0) >= 3 && typeof reforgeHighTierSubAffix === 'function');
        const _hasNeg = Object.entries(selIt.stats || {}).some(([k, v]) => typeof v === 'number' && v <= -3 && k !== 'stressTakenPct');
        bodyEl.innerHTML = `
          <div style="font-size:12.5px;font-weight:900;color:#fef08a;margin-bottom:4px;">${_enRf ? `🎲 Sub-Affix Reforge · ${selIt.en_name || selIt.name} (Reforged ${selIt.reforgeCount || 0}×)` : `🎲 副词条重铸 / 负面缓解 · ${selIt.name}（已重铸 ${selIt.reforgeCount || 0} 次）`}</div>
          <div style="font-size:11px;color:#c7bee6;margin-bottom:8px;">${_hasNeg
            ? (_enRf ? 'This drop has a harsh drawback stat — Reforge will soften the worst drawback by ~45% (60🪙 + 3⚒️).' : '检测到较重负面词条——本次重铸将优先缓解最重负面词条约 45%（60🪙 + 3⚒️）。')
            : (_enRf ? 'Reroll or boost 1 secondary affix on Rare+ drops to finish near-perfect gear (60🪙 + 3⚒️).' : '重铸或强化 1 条副词条，拯救“90% 完美、差一条毕业”的高阶掉落装（60🪙 + 3⚒️）。')}</div>
          <button class="q-btn q-btn-mint" id="btnBsSubReforge" ${_canSubRf ? '' : 'disabled'}>🎲 ${_hasNeg ? (_enRf ? 'Mitigate Drawback (60🪙 + 3⚒️)' : '缓解负面词条 (60🪙 + 3⚒️)') : (_enRf ? 'Reforge Sub-Affix (60🪙 + 3⚒️)' : '重铸副词条 (60🪙 + 3⚒️)')}</button>
          ${_aspectBoxHtml}`;
        const bSub = document.getElementById('btnBsSubReforge');
        if (bSub) bSub.onclick = () => {
          if (G.gold < 60 || (G.forgeOre || 0) < 3 || typeof reforgeHighTierSubAffix !== 'function') return;
          const res = reforgeHighTierSubAffix(selIt);
          if (!res || res.error) { showBanner((res && res.error) || (_enRf ? '❌ Reforge failed' : '❌ 重铸失败'), true); return; }
          const outIt = res.item || selIt;
          if (outIt.id !== selIt.id) hero.equipment[selSlotId] = outIt.id;
          G.gold -= 60; G.forgeOre -= 3;
          if (!Array.isArray(G.craftedItems)) G.craftedItems = [];
          const _ci = G.craftedItems.findIndex(x => x && x.id === outIt.id);
          if (_ci === -1) G.craftedItems.push(outIt); else G.craftedItems[_ci] = outIt;
          clampHeroHp(hero);
          persist(); updateHamletHud(); renderBlacksmith();
          try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('equip', { gainScale: 0.88 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          const stNm = _statDictRf[res.statKey] || res.statKey;
          showBanner(res.kind === 'mitigate_neg'
            ? (_enRf ? `🎲 Drawback softened! ${stNm}: ${res.beforeVal} → ${res.afterVal}` : `🎲 负面词条已缓解！${stNm}：${res.beforeVal} → ${res.afterVal}`)
            : (_enRf ? `🎲 Sub-affix reforged! ${stNm} → +${res.afterVal}` : `🎲 副词条重铸成功！${stNm} → +${res.afterVal}`));
        };
        _bindTransferAspect();
      } else {
        const _rawLk = window._bsLockStatKey || null;
        const lockKey = (_rawLk && selIt.stats && typeof selIt.stats[_rawLk] === 'number' && selIt.stats[_rawLk] > 0) ? _rawLk : null;
        if (_rawLk && !lockKey) window._bsLockStatKey = null;
        const rfGold = lockKey ? 110 : 70;
        const rfOre = lockKey ? 6 : 4;
        const canRf = G.gold >= rfGold && (G.forgeOre || 0) >= rfOre;
        const _statDict = (isEn() && typeof STAT_EN !== 'undefined') ? STAT_EN : STAT_ZH;
        const statEntries = Object.entries(selIt.stats || {}).filter(([k, v]) => typeof v === 'number' && v > 0 && k !== 'stressTakenPct');
        bodyEl.innerHTML = `
          <div style="font-size:12.5px;font-weight:900;color:#fef08a;margin-bottom:4px;">${isEn() ? `🎲 Affix Lock & Reforge · ${selIt.en_name || selIt.name} (Reforged ${selIt.reforgeCount || 0}×)` : `🎲 词条锁洗重铸 · ${selIt.name}（已重铸 ${selIt.reforgeCount || 0} 次）`}</div>
          <div style="font-size:11px;color:#c7bee6;">${isEn() ? 'Tap any affix below to <b>lock it</b> during reforge (+40🪙 +2⚒️ lock cost; drawback & core anchor stats are protected):' : '点击下方任意词条可<b>锁定该词条</b>不被洗掉（锁定额外消耗 +40🪙 +2⚒️；负面平衡词条与基础锚点受系统保护）：'}</div>
          <div class="bs-affix-pills">
            ${statEntries.map(([k, v]) => `<button type="button" class="bs-affix-pill ${lockKey === k ? 'locked' : ''}" data-lock-stat="${k}">${lockKey === k ? '🔒 ' : '🔓 '}${_statDict[k] || k} +${v}</button>`).join('')}
          </div>
          <button class="q-btn q-btn-mint" id="btnBsReforge" ${canRf ? '' : 'disabled'}>
            🎲 ${lockKey ? (isEn() ? `Lock [${_statDict[lockKey] || lockKey}] & Reforge` : `锁定【${STAT_ZH[lockKey] || lockKey}】重铸`) : (isEn() ? 'Free Reforge Affixes' : '自由重铸词条')} (${rfGold}🪙 + ${rfOre}⚒️)
          </button>${_aspectBoxHtml}`;
        bodyEl.querySelectorAll('[data-lock-stat]').forEach(p => {
          p.onclick = () => {
            window._bsLockStatKey = (window._bsLockStatKey === p.dataset.lockStat) ? null : p.dataset.lockStat;
            renderBlacksmith();
          };
        });
        const bRf = document.getElementById('btnBsReforge');
        if (bRf) bRf.onclick = () => {
          if (G.gold < rfGold || (G.forgeOre || 0) < rfOre || typeof reforgeCraftedEquipment !== 'function') return;
          const _rfBefore = (window.DDBlacksmithReforgeDiff && typeof window.DDBlacksmithReforgeDiff.cloneNumericStats === 'function')
            ? window.DDBlacksmithReforgeDiff.cloneNumericStats(selIt.stats)
            : Object.assign({}, selIt.stats || {});
          const rfRes = reforgeCraftedEquipment(selIt, { lockStatKey: lockKey, blacksmithLv: bsLv });
          if (!rfRes || rfRes.error) { showBanner((rfRes && rfRes.error) || (isEn() ? '❌ Reforge failed; no resources spent' : '❌ 重铸失败，未扣除资源'), true); return; }
          if (window.DDBlacksmithReforgeDiff && typeof window.DDBlacksmithReforgeDiff.recordReforgeResult === 'function') {
            window.DDBlacksmithReforgeDiff.recordReforgeResult(selIt.id, _rfBefore, selIt.stats, lockKey, _statDict);
          }
          G.gold -= rfGold; G.forgeOre -= rfOre;
          const _ciIdx = (G.craftedItems || []).findIndex(x => x && x.id === selIt.id);
          if (_ciIdx !== -1) G.craftedItems[_ciIdx] = selIt;
          clampHeroHp(hero);
          persist(); updateHamletHud(); renderBlacksmith();
          try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('equip', { gainScale: 0.88 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          showBanner(isEn() ? `🎲 Reforge complete! ${lockKey ? `Locked [${_statDict[lockKey] || lockKey}]` : 'Affixes rerolled'}` : `🎲 重铸完成！${lockKey ? `已锁定【${STAT_ZH[lockKey] || lockKey}】` : '词条已刷新'}`);
        };
        _bindTransferAspect();
        if (window.DDBlacksmithReforgeDiff && typeof window.DDBlacksmithReforgeDiff.enhanceReforgePanel === 'function') {
          window.DDBlacksmithReforgeDiff.enhanceReforgePanel(G, selIt, lockKey, _statDict);
        }
      }
    } else if (window._bsActiveTab === 'abyss') {
      const setsOpts = _buildRegionalSetOptions(isEn(), false);
      const corrList = (typeof DD_ABYSSAL_CORRUPTIONS !== 'undefined')
        ? (selIt ? DD_ABYSSAL_CORRUPTIONS.filter(c => c.slots.includes(selIt.slot)) : DD_ABYSSAL_CORRUPTIONS)
        : [];
      const canInfuse = Boolean(selIt && !selIt.isCrafted && (selIt.rarity === 'mythic' || selIt.rarity === 'legendary') && typeof infuseSetOnDrop === 'function' && G.gold >= 280 && (G.forgeOre || 0) >= 12 && (G.heirlooms || 0) >= 2);
      bodyEl.innerHTML = `
        <div style="font-size:12.5px;font-weight:900;color:#a5f3fc;margin-bottom:6px;">${isEn() ? '🔮 Arcane Set Re-Attune (Re-assign Legendary/Mythic drops to any unlocked regional set · No cap)' : '🔮 秘法注魂 · 精准转套保底（为传说/神话掉落重塑已解锁区域套装 · 无件数上限）'}</div>
        <div style="font-size:11px;color:#c7bee6;margin-bottom:8px;">${isEn() ? 'Re-attune any Legendary/Mythic drop (including Boss trinkets) into your desired unlocked regional set to complete 2/4/6-piece builds.' : '可将任意传说/神话掉落（含 Boss 暗黑饰品）精准转为目标已解锁区域套装，快速凑齐 2+2+4 或 6 件终极质变。'}</div>
        ${selIt && (selIt.implicitZh || selIt.implicitEn) ? `<div class="eq-implicit-line" style="margin-bottom:8px;"><b>👑 ${isEn() ? 'Current Implicit · ' + escapeHtml(selIt.implicitEn || selIt.implicitZh) : '当前固有机制·' + escapeHtml(selIt.implicitZh)}</b>${isEn() ? ': ' : '：'}${escapeHtml((isEn() ? (selIt.implicitDescEn || selIt.implicitDesc) : selIt.implicitDesc) || '')}</div>` : ''}
        ${selIt && (selIt.corruptionZh || selIt.corruptionEn) ? `<div class="eq-corrupt-line" style="margin-bottom:8px;"><b>🕯️ ${isEn() ? 'Legacy Affix · ' + escapeHtml(selIt.corruptionEn || selIt.corruptionZh) : '遗留词条·' + escapeHtml(selIt.corruptionZh)}</b>${isEn() ? ': ' : '：'}${escapeHtml((isEn() ? (selIt.corruptionDescEn || selIt.corruptionDesc) : selIt.corruptionDesc) || '')}</div>` : ''}
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <select id="bsInfuseSetSelect" class="q-select" style="flex:1;min-width:180px;">${setsOpts}</select>
          <button class="q-btn q-btn-mint" id="btnBsInfuseSet" ${canInfuse ? '' : 'disabled'}>
            ${!selIt ? (isEn() ? 'Equip an item first' : '请先穿戴装备') : (selIt.isCrafted ? (isEn() ? 'Crafted gear already has a set' : '镇锻装自带套装') : ((selIt.rarity !== 'mythic' && selIt.rarity !== 'legendary') ? (isEn() ? 'Legendary/Mythic drops only' : '仅限传说/神话掉落') : (isEn() ? '🔮 Infuse Set Soul (280🪙+12⚒️+2🏺)' : '🔮 注入套装灵魂 (280🪙+12⚒️+2🏺)')))}
          </button>
        </div>`;
      const bInf = document.getElementById('btnBsInfuseSet');
      if (bInf) bInf.onclick = () => {
        const setId = document.getElementById('bsInfuseSetSelect')?.value;
        if (!selIt || !setId || G.gold < 280 || (G.forgeOre || 0) < 12 || (G.heirlooms || 0) < 2) return;
        const res = infuseSetOnDrop(selIt, setId);
        if (!res || res.error) { showBanner((res && res.error) || (isEn() ? '❌ Soul Infusion failed' : '❌ 注魂失败'), true); return; }
        const targetIt = res.item || selIt;
        if (targetIt.id !== selIt.id) hero.equipment[selSlotId] = targetIt.id;
        G.gold -= 280; G.forgeOre -= 12; G.heirlooms -= 2;
        if (!Array.isArray(G.craftedItems)) G.craftedItems = [];
        const _ci = G.craftedItems.findIndex(x => x && x.id === targetIt.id);
        if (_ci === -1) G.craftedItems.push(targetIt); else G.craftedItems[_ci] = targetIt;
        persist(); updateHamletHud(); renderBlacksmith();
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('relic_drop', { gainScale: 0.94 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `🔮 Soul Infusion succeeded! [${targetIt.en_name || targetIt.name}] infused with [${targetIt.infusedSetEn || targetIt.infusedSetZh}] set soul!` : `🔮 秘法注魂成功！【${targetIt.name}】已注入【${targetIt.infusedSetZh}】套装灵魂！`);
      };
    }

    if (window.DDVaultBatchSalvage && typeof window.DDVaultBatchSalvage.renderVaultSalvageBar === 'function') {
      window.DDVaultBatchSalvage.renderVaultSalvageBar(G, {
        eqById: DD_EQUIP_BY_ID,
        onSalvaged: (res) => {
          if (res && res.count > 0) {
            persist(); updateHamletHud(); renderBlacksmith();
            try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('chest_coin', { gainScale: 0.88 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
            showBanner(isEn() ? `♻️ Batch salvage complete! Salvaged ${res.count} spare item(s) for +${res.goldGain}G · +${res.oreGain} Ore!` : `♻️ 批量分解完成！共分解 ${res.count} 件闲置装备，获得 +${res.goldGain}G · +${res.oreGain} 精铁！`);
          }
        },
      });
    }
    // Bottom Warehouse quick-equip
    const rf = document.getElementById('vaultRegionFilter').value;
    const sf = document.getElementById('vaultSlotFilter').value;
    const srcf = document.getElementById('vaultSourceFilter').value;
    const items = G.vault.map((id, idx) => ({ idx, it: DD_EQUIP_BY_ID[id] })).filter(x => x.it).filter(({ it }) => {
      if (rf !== 'all' && it.region !== rf) return false;
      if (sf !== 'all' && it.slot !== sf) return false;
      if (srcf !== 'all' && (srcf === 'crafted' ? !(it.dropSource === 'crafted' || it.isCrafted) : it.dropSource !== srcf)) return false;
      return true;
    });
    const _bsRarEn = { mythic: 'Mythic', legendary: 'Legendary', epic: 'Epic', rare: 'Rare', uncommon: 'Uncommon', common: 'Common' };
    document.getElementById('vaultGrid').innerHTML = items.slice(0, 80).map(({ idx, it }) => {
      const _itName = _bsEn ? (it.nameEn || it.en_name || it.name) : it.name;
      const _rarLbl = _bsEn ? (_bsRarEn[it.rarity] || it.rarity || 'Common') : (it.rarityZh || it.rarity || '');
      const _slMeta = DD_SLOT_BY_ID[it.slot] || {};
      const _slLbl = _bsEn ? (it.slotEn || _slMeta.en || _slMeta.zh || it.slotZh || '') : (it.slotZh || _slMeta.zh || '');
      const _setLbl = _bsEn ? (it.setEn || it.setZh || '') : (it.setZh || '');
      const _infLbl = _bsEn ? (it.infusedSetEn || it.infusedSetZh || '') : (it.infusedSetZh || '');
      const _corrLbl = _bsEn ? (it.corruptionEn || it.corruptionZh || '') : (it.corruptionZh || '');
      const _srcSetLbl = it.isCrafted
        ? escapeHtml(_setLbl || (_bsEn ? 'Forged Set' : '城镇套装'))
        : (_infLbl
            ? ((_bsEn ? '🔮 Infused · ' : '🔮注灵·') + escapeHtml(_infLbl))
            : (_setLbl
                ? ((_bsEn ? '🎁 ' : '🎁') + escapeHtml(_setLbl))
                : (_bsEn ? 'Drop · No Set' : '怪物掉落·无套装')));
      const _compat = (typeof getCompatibleSlots === 'function') ? getCompatibleSlots(it).filter(s => canEquipInSlot(it, s, hero.id)) : [it.slot];
      const _cmpSlot = _compat.find(s => !hero.equipment[s]) || _compat[0] || it.slot;
      const _deltaHtml = (window.DDGearCompareDelta && typeof window.DDGearCompareDelta.renderDeltaBarHtml === 'function')
        ? window.DDGearCompareDelta.renderDeltaBarHtml(hero, it, _cmpSlot, { en: _bsEn, eqById: DD_EQUIP_BY_ID })
        : '';
      return `
      <div class="story-card">
        <div class="card-head">
          <img src="${escapeHtml(it.icon || '')}" class="eq-ico" loading="lazy" decoding="async" alt="${escapeHtml(_itName)}">
          <div style="min-width:0">
            <div style="font-size:12.5px;font-weight:800">${escapeHtml(_itName)}</div>
            <span class="q-tag qt-${escapeHtml(it.rarity)}">${escapeHtml(_rarLbl)}</span> <span class="c-sub">${escapeHtml(_slLbl)} · ${_srcSetLbl}</span>
            ${_infLbl ? ` <span class="eq-infuse-badge">🔮 ${escapeHtml(_infLbl)}</span>` : ''}${_corrLbl ? ` <span class="eq-corrupt-line" style="display:inline-block;padding:1px 5px;font-size:9.5px;">${escapeHtml(_corrLbl)}</span>` : ''}
          </div>
        </div>
        <div class="c-sub">${formatStatsZh(getEffectiveItemStats(it))}</div>
        ${_deltaHtml}
        <button class="q-btn q-btn-gold" data-equip-idx="${idx}">${t.equipTo(_bsHeroName)}</button>
      </div>`;
    }).join('') || `<div class="story-card"><div class="c-sub">${t.noVaultItems}</div></div>`;
    document.getElementById('vaultGrid').querySelectorAll('[data-equip-idx]').forEach(b => {
      b.onclick = () => {
        const idx = Number(b.dataset.equipIdx);
        const eqId = G.vault[idx];
        const it = DD_EQUIP_BY_ID[eqId];
        const compatSlots = getCompatibleSlots(it).filter(s => canEquipInSlot(it, s, hero.id));
        const targetSlot = compatSlots.find(s => !hero.equipment[s]) || compatSlots[0];
        if (!it || !targetSlot) { showBanner(isEn() ? '⛔ This item is restricted to its signature hero!' : '⛔ 该装备仅限专属英雄穿戴！', true); return; }
        G.vault.splice(idx, 1);
        if (hero.equipment[targetSlot]) G.vault.push(hero.equipment[targetSlot]);
        hero.equipment[targetSlot] = eqId;
        window._bsLockStatKey = null;
        clampHeroHp(hero);
        persist(); updateHamletHud(); renderBlacksmith();
      };
    });
  }

  // ===== PRE-EXPEDITION PAID PROVISIONING SHOP (Darkest Dungeon Style) =====
  const DD_PROVISION_CATALOG = [
    { key: 'torch',     icon: '🔥', zh: '火把', en: 'Torch',      price: 15, max: 16 },
    { key: 'food',      icon: '🍖', zh: '食物', en: 'Food',       price: 15, max: 16 },
    { key: 'shovel',    icon: '⛏️', zh: '铁铲', en: 'Shovel',     price: 25, max: 6  },
    { key: 'bandage',   icon: '🩹', zh: '绷带', en: 'Bandage',    price: 20, max: 6  },
    { key: 'antivenom', icon: '🧪', zh: '解毒', en: 'Antivenom',  price: 20, max: 6  },
    { key: 'holywater', icon: '💧', zh: '圣水', en: 'Holy Water', price: 20, max: 6  },
    { key: 'herbs',     icon: '🌿', zh: '药草', en: 'Herbs',      price: 20, max: 6  },
    { key: 'key',       icon: '🗝️', zh: '钥匙', en: 'Key',        price: 25, max: 6  },
  ];

  function ensureProvisionCart() {
    if (!G.provisionCart || typeof G.provisionCart !== 'object') {
      G.provisionCart = { torch: 0, food: 0, shovel: 0, bandage: 0, antivenom: 0, holywater: 0, herbs: 0, key: 0 };
    }
    DD_PROVISION_CATALOG.forEach(item => {
      const v = Number(G.provisionCart[item.key] || 0);
      G.provisionCart[item.key] = Number.isFinite(v) ? Math.max(0, Math.min(item.max, Math.floor(v))) : 0;
    });
    return G.provisionCart;
  }

  function getProvisionCartCost(cart) {
    const c = cart || ensureProvisionCart();
    return DD_PROVISION_CATALOG.reduce((sum, item) => sum + (Number(c[item.key] || 0) * item.price), 0);
  }

  function adjustProvisionItem(key, delta) {
    const item = DD_PROVISION_CATALOG.find(x => x.key === key);
    if (!item || !delta) return false;
    const cart = ensureProvisionCart();
    const cur = cart[key] || 0;
    if (delta > 0) {
      if (cur >= item.max) return false;
      if ((G.gold || 0) < item.price) {
        showBanner(isEn() ? `🪙 Need ${item.price}G to buy ${item.en}!` : `🪙 金币不足（需 ${item.price}G）无法继续加购${item.zh}！`, true);
        return false;
      }
      G.gold -= item.price;
      cart[key] = cur + 1;
    } else {
      if (cur <= 0) return false;
      cart[key] = cur - 1;
      G.gold = (G.gold || 0) + item.price;
    }
    persist();
    updateHamletHud();
    renderProvisionShop();
    try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('chest_coin', { gainScale: delta > 0 ? 0.80 : 0.62 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return true;
  }

  function refundProvisionCart() {
    const cart = ensureProvisionCart();
    const refund = getProvisionCartCost(cart);
    if (refund > 0) {
      G.gold = (G.gold || 0) + refund;
    }
    DD_PROVISION_CATALOG.forEach(item => { cart[item.key] = 0; });
    persist();
    updateHamletHud();
    renderProvisionShop();
    return refund;
  }

  function getProvisionPresetTarget(presetId) {
    const floors = Number((document.getElementById('mapLengthSelect') && document.getElementById('mapLengthSelect').value) || 1);
    const mul = floors === 3 ? 1.5 : (floors === 2 ? 1.25 : 1);
    if (presetId === 'basic') {
      return {
        torch: Math.round(4 * mul), food: Math.round(3 * mul),
        shovel: 1, bandage: 1, antivenom: 0, holywater: 0, herbs: 0, key: 0,
      };
    }
    return {
      torch: Math.round(6 * mul), food: Math.round(5 * mul),
      shovel: Math.round(2 * mul), bandage: Math.round(2 * mul),
      antivenom: 1, holywater: 1, herbs: 1, key: 1,
    };
  }

  function computePresetCost(target) {
    return DD_PROVISION_CATALOG.reduce((sum, item) => sum + ((target[item.key] || 0) * item.price), 0);
  }

  function applyProvisionPreset(presetId) {
    // Refund current cart first so presets are idempotent & predictable
    refundProvisionCart();
    const cart = ensureProvisionCart();
    const target = getProvisionPresetTarget(presetId);
    let spent = 0;
    let boughtItems = 0;
    // Buy in priority order (torch & food first, then shovel/bandage, etc.) up to affordable G.gold
    for (let i = 0; i < DD_PROVISION_CATALOG.length; i++) {
      const item = DD_PROVISION_CATALOG[i];
      const want = Math.min(item.max, Number(target[item.key] || 0));
      for (let q = 0; q < want; q++) {
        if ((G.gold || 0) >= item.price) {
          G.gold -= item.price;
          cart[item.key] = (cart[item.key] || 0) + 1;
          spent += item.price;
          boughtItems++;
        } else {
          break;
        }
      }
    }
    persist();
    updateHamletHud();
    renderProvisionShop();
    const label = presetId === 'basic'
      ? (isEn() ? 'Basic Kit' : '基础补给')
      : (isEn() ? 'Standard Kit' : '标准补给');
    if (boughtItems === 0) {
      showBanner(isEn() ? '🪙 Low Gold — you can still embark with 0 supplies!' : '🪙 金币不足，未能购入补给（仍可零补给轻装出征）！', true);
    } else {
      try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('chest_coin', { gainScale: 0.92 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      showBanner(isEn() ? `🎒 ${label} packed (${boughtItems} items · -${spent}G)` : `🎒 已一键购齐【${label}】（共 ${boughtItems} 件 · 花费 ${spent}G）`);
    }
  }

  window.DDApplyProvisionPreset = applyProvisionPreset;

  function renderProvisionShop() {
    const box = document.getElementById('ddProvisionShopBox');
    if (!box) return;
    const cart = ensureProvisionCart();
    const totalSpent = getProvisionCartCost(cart);
    const totalCount = DD_PROVISION_CATALOG.reduce((s, x) => s + (cart[x.key] || 0), 0);
    const floors = Number((document.getElementById('mapLengthSelect') && document.getElementById('mapLengthSelect').value) || 1);
    const basicCost = computePresetCost(getProvisionPresetTarget('basic'));
    const stdCost = computePresetCost(getProvisionPresetTarget('standard'));
    const en = isEn();

    box.innerHTML = `
      <div class="dd-prov-head">
        <div class="dd-prov-title">
          <b>🎒 ${en ? 'Pre-Expedition Provisioning' : '行前补给采购'}</b>
          <span class="dd-prov-meta">${en ? `Gold: <b>${G.gold || 0}G</b> · Packed: <b>${totalCount}</b> (${totalSpent}G) · 🔥 Firewood ×${floors} Free` : `当前余额 <b>${G.gold || 0}G</b> · 已购 <b>${totalCount}</b> 件（花费 ${totalSpent}G）· 营地柴火 ×${floors} 免费`}</span>
        </div>
        <div class="dd-prov-presets">
          <button type="button" class="q-btn dd-prov-preset-btn" data-prov-preset="basic">🎒 ${en ? `Basic (${basicCost}G)` : `基础补给 (${basicCost}G)`}</button>
          <button type="button" class="q-btn dd-prov-preset-btn dd-prov-preset-std" data-prov-preset="standard">⚔️ ${en ? `Standard (${stdCost}G)` : `标准补给 (${stdCost}G)`}</button>
          ${totalSpent > 0 ? `<button type="button" class="q-btn dd-prov-preset-btn dd-prov-preset-refund" data-prov-refund="1">↩️ ${en ? `Refund (${totalSpent}G)` : `清空退回 (${totalSpent}G)`}</button>` : ''}
        </div>
      </div>
      <div class="dd-prov-grid">
        ${DD_PROVISION_CATALOG.map(item => {
          const qty = cart[item.key] || 0;
          return `
            <div class="dd-prov-item${qty > 0 ? ' has-qty' : ''}">
              <div class="dd-prov-item-top">
                <span class="dd-prov-item-name">${item.icon} ${en ? item.en : item.zh}</span>
                <span class="dd-prov-item-price">${item.price}G</span>
              </div>
              <div class="dd-prov-ctrl">
                <button type="button" class="dd-prov-step" data-prov-key="${item.key}" data-prov-delta="-1" ${qty <= 0 ? 'disabled' : ''}>−</button>
                <span class="dd-prov-qty">${qty}</span>
                <button type="button" class="dd-prov-step" data-prov-key="${item.key}" data-prov-delta="1" ${qty >= item.max || (G.gold || 0) < item.price ? 'disabled' : ''}>+</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    box.querySelectorAll('[data-prov-preset]').forEach(btn => {
      btn.onclick = () => applyProvisionPreset(btn.dataset.provPreset);
    });
    const refBtn = box.querySelector('[data-prov-refund]');
    if (refBtn) refBtn.onclick = () => {
      const r = refundProvisionCart();
      if (r > 0) showBanner(en ? `↩️ Refunded ${r}G from provisions.` : `↩️ 已清空补给并原价退回 ${r}G。`);
    };
    box.querySelectorAll('[data-prov-key]').forEach(btn => {
      btn.onclick = () => adjustProvisionItem(btn.dataset.provKey, Number(btn.dataset.provDelta || 0));
    });
  }

  function renderExpeditionSelect() {
    renderProvisionShop();
    const _mlSel = document.getElementById('mapLengthSelect'); if (_mlSel && !_mlSel.dataset.provBound) { _mlSel.dataset.provBound = '1'; _mlSel.addEventListener('change', () => renderProvisionShop()); }
    if (window.DDSquadPowerGear && typeof window.DDSquadPowerGear.renderExpeditionPowerBar === 'function') {
      window.DDSquadPowerGear.renderExpeditionPowerBar(G, {
        eqById: DD_EQUIP_BY_ID, slots: DD_EQUIP_SLOTS, canEquipFn: canEquipInSlot,
        onApplied: (res) => {
          (G.partyUids || []).forEach(u => { const h = G.roster.find(x => x.uid === u); if (h) clampHeroHp(h); });
          persist(); updateHamletHud();
          if (res && res.slotsChanged > 0) showBanner(isEn() ? `Squad Auto-Equip complete! Updated ${res.slotsChanged} item(s) across ${res.heroesUpdated} hero(es), Power +${res.powerDelta} (${res.powerBefore} → ${res.powerAfter})` : `一键全队配装完成！更新 ${res.heroesUpdated} 人 ${res.slotsChanged} 件装备，小队战力 +${res.powerDelta}（${res.powerBefore} → ${res.powerAfter}）`);
          else showBanner(isEn() ? 'Active party is already wearing the best gear in Vault!' : '当前出战小队已穿戴仓库最优装备！');
        },
      });
    }
    if (window.DDExpeditionReadinessGuard && typeof window.DDExpeditionReadinessGuard.renderReadinessGuardBar === 'function') {
      window.DDExpeditionReadinessGuard.renderReadinessGuardBar(G, { getMaxHpFn: getHeroMaxHp, onSwitchTab: switchHamletTab });
    }
    if (window.DDExpeditionIntelBar && typeof window.DDExpeditionIntelBar.renderExpeditionIntelBar === 'function') {
      window.DDExpeditionIntelBar.renderExpeditionIntelBar(G, { difficulties: DD_DIFFICULTIES });
    }
    if (window.DDDailySeedAndShare && typeof window.DDDailySeedAndShare.mountExpeditionDailyHub === 'function') {
      window.DDDailySeedAndShare.mountExpeditionDailyHub();
    }
    const t = T();
    document.getElementById('regionMapGrid').innerHTML = DD_REGIONS.map(r => `
      <div class="story-card" style="border-top:5px solid ${r.themeColor};justify-content:space-between;">
        <div>
          <div style="font-size:15px;font-weight:900;color:#fff5de">${r.order}. ${isEn() ? (r.en_name || r.zh_name) : r.zh_name}</div>
          <div class="c-sub" style="margin:3px 0">${isEn() ? `${r.factions.join(' + ')} · ${r.counts.total} Monsters (${r.counts.boss} Boss) · 50 Gear` : `${r.factions.map(f => ({norse:'北欧',slavic:'斯拉夫',celtic:'凯尔特',greek:'希腊',egyptian:'古埃及',mesopotamian:'两河',sumerian:'苏美尔',indian:'古印度',hindu:'印度',japanese:'东瀛百鬼',aztec:'阿兹特克',cthulhu:'克苏鲁'}[f] || f)).join(' · ')} · ${r.counts.total} 怪物 (${r.counts.boss} 首领) · 50 装备`}</div>
          <div style="font-size:12px;color:#d7cbb4;line-height:1.45">${isEn() ? (r.loreEn || r.lore) : r.lore}</div>
          <div style="margin-top:6px;padding:6px 8px;background:rgba(44,35,66,0.92);border:1px solid #6f5838;border-radius:9px;font-size:11.5px;color:#efe5cf">
            <b>⚡ ${isEn() ? (r.mechanic.en_name || r.mechanic.zh_name) : r.mechanic.zh_name}: </b>${isEn() ? (r.mechanic.descEn || r.mechanic.desc) : r.mechanic.desc}
          </div>
        </div>
        <button class="q-btn q-btn-coral" data-launch="${r.id}">${t.launchRegion}</button>
      </div>
    `).join('');
    document.getElementById('regionMapGrid').querySelectorAll('[data-launch]').forEach(b => {
      b.onclick = () => launchExpedition(b.dataset.launch);
    });
    if (window.DDRegionCardIntel && typeof window.DDRegionCardIntel.enhanceRegionCards === 'function') {
      window.DDRegionCardIntel.enhanceRegionCards(G, { regions: DD_REGIONS, sets: DD_SETS, equipById: DD_EQUIP_BY_ID });
    }
  }

  // ===== EXPEDITION & COMBAT =====
  window.__DD_QUICK_LAUNCH__ = function() {
    try {
      const firstReg = (typeof DD_REGIONS !== 'undefined' && Array.isArray(DD_REGIONS) && DD_REGIONS[0] && DD_REGIONS[0].id)
        ? DD_REGIONS[0].id : 'nordic_forest';
      return launchExpedition(firstReg);
    } catch (_) { return false; }
  };
  function launchExpedition(regionId) {
    if (regionId) { if (!G.exploredRegions || typeof G.exploredRegions !== 'object') G.exploredRegions = {}; G.exploredRegions[regionId] = true; }
    try { const _ts = document.getElementById('ddTurnTacticalStrip'); if (_ts) { _ts.innerHTML = ''; _ts.style.display = 'none'; } } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    // Anti-softlock: auto-fill party if empty; if roster is completely wiped, issue free emergency recruits
    if (!Array.isArray(G.partyUids) || G.partyUids.length === 0) {
      if (!Array.isArray(G.roster) || G.roster.length === 0) {
        G.roster = ['gpt_dragon', 'mistral_baguette', 'claude_flame', 'minimax_conch'].map((id) => {
          const inst = recruitHeroInstance(id, () => 0.99);
          inst.uid = 'r_' + (G.nextUid++);
          inst.hp = inst.stats.maxHp; inst.stress = 0;
          return inst;
        });
      }
      const restingSet = new Set(G.restingUids || []);
      const avail = G.roster.filter(h => !restingSet.has(h.uid));
      const pickList = avail.length ? avail : G.roster;
      G.partyUids = pickList.slice(0, 4).map(h => h.uid);
    }
    if (G.partyUids.length === 0) return;
    resetDungeonRuntimeTimers();
    const diffId = document.getElementById('mapDiffSelect').value || 'apprentice';
    const totalFloors = Number((document.getElementById('mapLengthSelect') && document.getElementById('mapLengthSelect').value) || 3);
    const reg = DD_REGION_BY_ID[regionId];
    // Pre-expedition paid provisioning: carry exact supplies purchased in G.provisionCart (0-supply barebones allowed).
    const _cart = ensureProvisionCart();
    const _boughtCount = DD_PROVISION_CATALOG.reduce((s, item) => s + (_cart[item.key] || 0), 0);
    const _barebones = _boughtCount === 0;
    const _torchesSpent = (G.torches || 0) >= 2 ? 2 : 0;
    if (_torchesSpent > 0) G.torches -= _torchesSpent;
    const _supplies = {
      torch: _cart.torch || 0,
      food: _cart.food || 0,
      bandage: _cart.bandage || 0,
      antivenom: _cart.antivenom || 0,
      holywater: _cart.holywater || 0,
      shovel: _cart.shovel || 0,
      herbs: _cart.herbs || 0,
      key: _cart.key || 0,
      firewood: totalFloors,
    };
    // Lock & reset pre-expedition cart on embark
    DD_PROVISION_CATALOG.forEach(item => { _cart[item.key] = 0; });
    const _dailySeed = (window.DDDailySeedAndShare && typeof window.DDDailySeedAndShare.consumePendingDailySeed === 'function') ? window.DDDailySeedAndShare.consumePendingDailySeed() : null;
    G.exp = {
      regionId, diffId, floor: 1, totalFloors, dailySeed: _dailySeed, torch: (window.DDSanctuaryUX && window.DDSanctuaryUX.getSavedSupplyPresetId && window.DDSanctuaryUX.getSavedSupplyPresetId() === 'dark_loot') ? 70 : 100,
      torchesSpent: _torchesSpent, hasLeftEntry: false,
      map: createDungeonMap(regionId, 1, totalFloors, _dailySeed),
      supplies: _supplies,
      pendingHeirlooms: 0, campBuffs: [], activeCamp: null,
      battlesWon: 0, roomsExplored: 0,
      lootGold: 0, lootItems: [], creditedGold: 0, creditedOre: 0, creditedItems: [],
      log: [{ zh: `[远征] 踏入【${reg.zh_name}】第 1/${totalFloors} 层${_barebones ? '（零补给轻装出征）' : `（携带已购补给 ${_boughtCount} 件）`}，金币与装备掉落将实时入账！`, en: `[Expedition] Entered ${reg.en_name || reg.zh_name} Floor 1/${totalFloors} (${_barebones ? '0-supply barebones run' : `${_boughtCount} supplies packed`}). Gold & loot credit live!` }],
    };
    combat = null; inspectHeroUid = G.partyUids[0]; selectedSkillId = null; bgScrollPx = 0;
    persist();
    updateHamletHud();
    showDungeon();
    try {
      if (window.DDAudioSfx) {
        if (typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('door_open', { gainScale: 0.92 });
        if (typeof window.DDAudioSfx.setBgmMode === 'function') window.DDAudioSfx.setBgmMode('explore', 1.2);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    showBanner(_barebones
      ? (isEn() ? `🎒 Barebones run (0 supplies) — entered ${reg.en_name || reg.zh_name} F1/${totalFloors}!` : `🎒 零补给轻装踏入【${reg.zh_name}】第 1/${totalFloors} 层！`)
      : (isEn() ? `Entered ${reg.en_name || reg.zh_name} · Floor 1/${totalFloors} (${_boughtCount} supplies packed)!` : `踏入【${reg.zh_name}】第 1/${totalFloors} 层（携带 ${_boughtCount} 件补给）！`));
  }

  function addExpLog(msg, zhAlt, enAlt) {
    if (!G.exp) return;
    const entry = (zhAlt && enAlt) ? { zh: zhAlt, en: enAlt } : msg;
    G.exp.log.push(entry);
    if (G.exp.log.length > 80) G.exp.log.shift();
    if (window.DDEvents) DDEvents.emit('log:add', { msg: typeof entry === 'object' ? (isEn() ? entry.en : entry.zh) : entry });
  }

  function startStageCombat(encounterType, onWin, opts) {
    opts = opts || {};
    const exp = G.exp;
    const reg = DD_REGION_BY_ID[exp.regionId];
    const validPartyUids = G.partyUids.filter(uid => G.roster.some(x => x.uid === uid));
    G.partyUids = validPartyUids;
    const party = validPartyUids.map((uid, idx) => {
      const h = G.roster.find(x => x.uid === uid);
      ensureHeroRpgFields(h);
      const copy = JSON.parse(JSON.stringify(h));
      copy.rank = idx + 1;
      const lvBonus = Math.min(6, Math.max(0, h.level || 0));
      const skBonus = Math.max(0, (h.skillLv || 1) - 1);
      const sMult = 1 + skBonus * 0.10 + lvBonus * 0.05;
      const affix = exp.map && exp.map.affix;
      copy.stats = Object.assign({}, copy.stats);
      const rawMaxHp = (copy.stats.maxHp || 30) + lvBonus * 5 + (h.trainHp || 0);
      copy.stats.maxHp = rawMaxHp;
      copy.stats.spd = (copy.stats.spd || 5) + Math.floor(lvBonus / 2) + (h.trainSpd || 0) + (exp.dailySeed && exp.dailySeed.mutator && exp.dailySeed.mutator.id === 'gale_tempo' ? 2 : 0);
      if (affix && affix.id === 'fog') copy.stats.critMod = (copy.stats.critMod || 0) + 18;
      if (affix && affix.id === 'rift') copy.stats.reactDmgPct = (copy.stats.reactDmgPct || 0) + 35;
      if (affix && affix.id === 'bloodmoon') copy.stats.dmgPct = (copy.stats.dmgPct || 0) + 15;
      copy.stats.dodge = (copy.stats.dodge || 10) + Math.floor(lvBonus * 1.5);
      copy.stats.accMod = (copy.stats.accMod || 0) + lvBonus * 3;
      copy.stats.critMod = (copy.stats.critMod || 0) + lvBonus;
      if (Array.isArray(copy.skills)) {
        copy.skills.forEach(sk => {
          if (typeof sk.dmgMin === 'number' && sk.dmgMin > 0) sk.dmgMin = Math.round(sk.dmgMin * sMult);
          if (typeof sk.dmgMax === 'number' && sk.dmgMax > 0) sk.dmgMax = Math.round(sk.dmgMax * sMult);
          if (typeof sk.acc === 'number') sk.acc += skBonus * 3 + lvBonus * 2;
          if (typeof sk.crit === 'number') sk.crit += lvBonus;
          if (Array.isArray(sk.effects)) {
            sk.effects.forEach(ef => {
              if (ef && (ef.type === 'heal' || ef.type === 'stressHeal')) {
                if (typeof ef.min === 'number') ef.min = Math.round(ef.min * sMult);
                if (typeof ef.max === 'number') ef.max = Math.round(ef.max * sMult);
                if (typeof ef.val === 'number') ef.val = Math.round(ef.val * sMult);
              }
            });
          }
        });
        copy._skillsScaled = true;
      }
      if (window.DDAbyssPrestige && typeof window.DDAbyssPrestige.applyBonusesToHeroCopy === 'function') {
        window.DDAbyssPrestige.applyBonusesToHeroCopy(copy, G);
      }
      return copy;
    });
    const floorNum = exp.floor || 1;
    const affix = exp.map && exp.map.affix;
    const floorScale = (floorNum === 1 ? 1.0 : (floorNum === 2 ? 1.28 : 1.60)) * (affix && affix.id === 'greed' ? 1.15 : 1.0);
    const _dailyEncRng = (exp.dailySeed && window.DDDailySeedAndShare && typeof window.DDDailySeedAndShare.createSeededRng === 'function') ? window.DDDailySeedAndShare.createSeededRng(exp.dailySeed.seedCode + ':ENC:F' + floorNum + ':R' + (exp.map ? exp.map.roomId : 0) + ':' + (exp.battlesWon || 0) + ':' + encounterType) : Math.random;
    const enemies = DDCombat.generateRegionEncounter({
      regionId: exp.regionId, encounterType,
      monstersByRegion: DD_MONSTERS_BY_REGION, monsterById: DD_MONSTER_BY_ID, rng: _dailyEncRng,
    }).map(m => {
      const mc = JSON.parse(JSON.stringify(m));
      if (mc.stats) {
        mc.stats.hp = Math.round((mc.stats.hp || 20) * floorScale);
        mc.stats.dmgPct = (mc.stats.dmgPct || 0) + Math.round((floorScale - 1) * 70);
        if (affix && affix.id === 'rift') mc.stats.spd = (mc.stats.spd || 4) + 2;
        if (affix && affix.id === 'bloodmoon') mc.stats.dmgPct = (mc.stats.dmgPct || 0) + 15; if (exp.dailySeed && exp.dailySeed.mutator && exp.dailySeed.mutator.id === 'gale_tempo') mc.stats.critMod = (mc.stats.critMod || 0) + 8; if (exp.dailySeed && exp.dailySeed.mutator && exp.dailySeed.mutator.id === 'void_tide') mc.stats.dmgPct = (mc.stats.dmgPct || 0) + 12;
      }
      return mc;
    });
    combat = DDCombat.createCombatState({
      region: reg, difficultyObj: DD_DIFFICULTIES[exp.diffId], torchBrackets: DD_TORCH_BRACKETS,
      heroesCfg: party, enemyTemplates: enemies, reactionsByKey: DD_RX_BY_KEY,
      computeEquipmentBonuses, torch: exp.torch, dailySeed: exp.dailySeed || null, seed: (exp.dailySeed && window.DDDailySeedAndShare && typeof window.DDDailySeedAndShare.seedStrToUint32 === 'function') ? window.DDDailySeedAndShare.seedStrToUint32(exp.dailySeed.seedCode + ':CMB:F' + floorNum + ':R' + (exp.map ? exp.map.roomId : 0) + ':' + (exp.battlesWon || 0)) : (Date.now() & 0xfffffff),
      bonds: G.bonds || {}, campBuffs: exp.campBuffs || [],
      ambush: !!opts.forceAmbush, isBoss: encounterType === 'boss', bountyId: G.activeBountyId || null,
      settings: getModSettings(),
      gameWeek: G.week || 1,
    });
    if (window.DDAbyssPrestige && typeof window.DDAbyssPrestige.applyBonusesOnCombatStart === 'function') {
      window.DDAbyssPrestige.applyBonusesOnCombatStart(combat, G);
    }
    if (window.DDChangelogFunnel && typeof window.DDChangelogFunnel.recordEvent === 'function') window.DDChangelogFunnel.recordEvent('battle_start');
    if (encounterType === 'boss' && window.DDAudioKeyboardUX && typeof window.DDAudioKeyboardUX.playCombatCue === 'function') window.DDAudioKeyboardUX.playCombatCue('boss_phase');
    combat._encType = encounterType; if (exp.dailySeed && window.DDDailySeedAndShare && typeof window.DDDailySeedAndShare.applyDailyMutatorInit === 'function') window.DDDailySeedAndShare.applyDailyMutatorInit(combat, exp.dailySeed);
    combat._isAmbush = !!opts.forceAmbush;
    combat._onWin = onWin || null;
    animBusy = false; window.__ddAnimBusy = false; window._ddStepSeq = (window._ddStepSeq || 0) + 1; if (window.DDRigEngine && DDRigEngine.clearClashSpotlight) DDRigEngine.clearClashSpotlight(true);
    window._pendingCombatStart = false;
    if (window._animWatchdog) { clearTimeout(window._animWatchdog); window._animWatchdog = null; }
    selectedSkillId = null;
    armedAoeSkillId = null;
    setMobileHudCol('hudLeftCol');
    const surpMsg = combat.surprisedEnemies
      ? (isEn() ? 'Surprise Strike! Party acts first with +12 ACC on Round 1!' : '先制突袭！我方首轮全员先攻 +12 精准！')
      : (combat.ambushed ? (isEn() ? 'Ambushed! Party formation shuffled and enemies act first!' : '遭遇伏击夜袭！队形被打乱、敌方先攻！') : null);
    showBanner(surpMsg || (isEn()
      ? (encounterType === 'boss' ? 'Region Boss Appeared!' : 'Battle Start!')
      : (encounterType === 'boss' ? '区域首领现身！迎战最终之敌！' : '遭遇战！准备迎敌！')), true);
    persist();
    renderDungeonAll();
    scheduleSafe(() => runUntilHeroTurnAnimated(), 340);
  }

  const STATUS_VFX_MAP = {
    boss_charge: { icon: '⚡', zh: '高危蓄力', en: 'Charging', descZh: '首领正在蓄力终结技！手动使用【眩晕】或【标记】打断可触发12%破防反噬并施加2回合易伤。', descEn: 'Boss is charging a finisher! Manually interrupt with Stun or Mark for 12% Max HP break damage & 2-turn Vulnerable.', mode: 'crest', tone: 'neg', prio: 99 },
    deaths_door: { vfx: 'vfx_status_deaths_door', zh: '死门濒死', en: "Death's Door", mode: 'crest', tone: 'neg', prio: 100 },
    virtue:      { vfx: 'vfx_virtue',             zh: '美德觉醒', en: 'Virtue',       mode: 'crest', tone: 'pos', prio: 95 },
    affliction:  { vfx: 'vfx_affliction',         zh: '精神折磨', en: 'Affliction',   mode: 'crest', tone: 'neg', prio: 94 },
    stun:        { vfx: 'vfx_stun',               zh: '眩晕',     en: 'Stunned',      mode: 'crest', tone: 'ctrl', prio: 90 },
    charm:       { vfx: 'vfx_charm',              zh: '魅惑',     en: 'Charmed',      mode: 'crest', tone: 'ctrl', prio: 88 },
    stealth:     { vfx: 'vfx_status_stealth',     zh: '潜行隐匿', en: 'Stealth',      mode: 'mist', tone: 'pos', prio: 85 },
    riposte:     { vfx: 'vfx_status_riposte',     zh: '反击架势', en: 'Riposte',      mode: 'crest', tone: 'pos', prio: 82 },
    guard:       { vfx: 'vfx_guard',              zh: '援护守护', en: 'Guarded',      mode: 'shield', tone: 'pos', prio: 80 },
    mark:        { vfx: 'vfx_status_mark',        zh: '猎杀标记', en: 'Marked',       mode: 'crest', tone: 'neg', prio: 78 },
    burn:        { vfx: 'vfx_status_burn',        zh: '灼烧',     en: 'Burn',         mode: 'ring', tone: 'neg', prio: 74 },
    bleed:       { vfx: 'vfx_status_bleed',       zh: '流血',     en: 'Bleed',        mode: 'ring', tone: 'neg', prio: 73 },
    blight:      { vfx: 'vfx_status_blight',      zh: '瘟疫剧毒', en: 'Blight',       mode: 'ring', tone: 'neg', prio: 72 },
    freeze:      { vfx: 'vfx_status_freeze',      zh: '冰霜冻结', en: 'Freeze',       mode: 'ring', tone: 'ctrl', prio: 71 },
    shock:       { vfx: 'vfx_status_shock',       zh: '感电麻痹', en: 'Shock',        mode: 'ring', tone: 'ctrl', prio: 70 },
    sunder:      { vfx: 'vfx_status_sunder',      zh: '破甲碎盾', en: 'Sunder',       mode: 'crest', tone: 'neg', prio: 68 },
    void:        { vfx: 'vfx_void_rift',          zh: '虚空侵蚀', en: 'Void',         mode: 'ring', tone: 'neg', prio: 66 },
    curse:       { vfx: 'vfx_curse',              zh: '诅咒厄运', en: 'Curse',        mode: 'crest', tone: 'neg', prio: 65 },
    buff:        { vfx: 'vfx_status_buff',        zh: '增益强化', en: 'Buffed',       mode: 'crest', tone: 'pos', prio: 55 },
    debuff:      { vfx: 'vfx_status_debuff',      zh: '减益削弱', en: 'Debuffed',     mode: 'crest', tone: 'neg', prio: 54 },
    clone:       { vfx: 'vfx_clone_slash',        zh: '影分身',   en: 'Clone Echo',   mode: 'ring', tone: 'pos', prio: 52 },
    summon:      { vfx: 'vfx_summon',             zh: '召唤物',   en: 'Summons',      mode: 'ring', tone: 'pos', prio: 50 },
  };

  function collectUnitStatuses(u) {
    const list = [];
    if (!u || u.dead || u.isCorpse) return list;
    const add = (key, cnt) => {
      const cfg = STATUS_VFX_MAP[key];
      if (!cfg) return;
      const ex = list.find(x => x.key === key);
      if (ex) { ex.cnt = Math.max(ex.cnt || 0, cnt || 0); return; }
      list.push(Object.assign({ key, cnt: cnt || 0 }, cfg));
    };
    if (u.bossChargeArmed) add('boss_charge', 0);
    if (u.deathsDoor) add('deaths_door', 0);
    if (u.resolveState && u.resolveState.type === 'virtue') add('virtue', 0);
    if (u.resolveState && u.resolveState.type === 'affliction') add('affliction', 0);
    if (u.stunned) add('stun', 0);
    if (u.charmed > 0) add('charm', u.charmed);
    if (u.stealth > 0) add('stealth', u.stealth);
    if (u.riposte && u.riposte.dur > 0) add('riposte', u.riposte.dur);
    if (u.guardedByUid || u.guardingUid) add('guard', 0);
    if (u.marked > 0) add('mark', u.marked);
    const dotCounts = {};
    (u.dots || []).forEach(d => { dotCounts[d.type] = (dotCounts[d.type] || 0) + (d.dmg || 1); });
    if (dotCounts.burn > 0 || (u.elements && u.elements.burn > 0)) add('burn', dotCounts.burn || (u.elements && u.elements.burn) || 1);
    if (dotCounts.bleed > 0 || (u.elements && u.elements.bleed > 0)) add('bleed', dotCounts.bleed || (u.elements && u.elements.bleed) || 1);
    if (dotCounts.blight > 0 || (u.elements && (u.elements.poison > 0 || u.elements.blight > 0))) add('blight', dotCounts.blight || (u.elements && (u.elements.poison || u.elements.blight)) || 1);
    if (u.elements && u.elements.freeze > 0) add('freeze', u.elements.freeze);
    if (u.elements && u.elements.shock > 0) add('shock', u.elements.shock);
    if (u.elements && u.elements.sunder > 0) add('sunder', u.elements.sunder);
    if (u.elements && u.elements.void > 0) add('void', u.elements.void);
    if (u.elements && u.elements.curse > 0) add('curse', u.elements.curse);
    const posMods = (u.mods || []).filter(m => m.val > 0);
    const negMods = (u.mods || []).filter(m => m.val < 0);
    if (posMods.length > 0) add('buff', posMods.length);
    if (negMods.length > 0) add('debuff', negMods.length);
    if (u.cloneEcho) add('clone', 0);
    if (u.summons && u.summons.length) add('summon', u.summons.length);
    if (window.DDCombatTooltip && DDCombatTooltip.appendTacticalStatuses) DDCombatTooltip.appendTacticalStatuses(u, list);
    list.sort((a, b) => b.prio - a.prio);
    return list;
  }

  function snapshotUnits(st) {
    const snap = {};
    [...st.heroes, ...st.enemies].forEach(u => {
      const dots = { burn: 0, bleed: 0, blight: 0 };
      (u.dots || []).forEach(d => { if (dots[d.type] !== undefined) dots[d.type] += 1; });
      const elems = Object.assign({}, u.elements || {});
      const posMods = (u.mods || []).filter(m => m.val > 0).length;
      const negMods = (u.mods || []).filter(m => m.val < 0).length;
      snap[u.uid] = {
        hp: u.hp, stress: u.stress || 0, rank: u.rank, phase: u.phase || 1,
        dead: !!u.dead, isCorpse: !!u.isCorpse,
        stunned: !!u.stunned, charmed: u.charmed || 0,
        marked: u.marked || 0, stealth: u.stealth || 0,
        riposte: !!(u.riposte && u.riposte.dur > 0),
        guarded: !!(u.guardedByUid || u.guardingUid),
        deathsDoor: !!u.deathsDoor,
        resolveType: u.resolveState ? u.resolveState.type : null,
        tempShield: (u.tempShield || 0) + (u.shield || 0),
        hotCount: Array.isArray(u.hots) ? u.hots.reduce((acc, h) => acc + (h && h.dur > 0 ? (h.stacks || 1) : 0), 0) : 0,
        dots, elems, posMods, negMods,
      };
    });
    return snap;
  }
/* M5_R41 Module 3/3: Combat HUD, Callouts, Turn Loop & Boot */
  function spawnCallout(unitUid, text, cls) {
    if (typeof window !== 'undefined' && !window.__DD_SPAWN_CALLOUT__) window.__DD_SPAWN_CALLOUT__ = spawnCallout;
    const el = document.querySelector(`[data-unit-uid="${unitUid}"]`), liveRect = el && el.isConnected && el.getBoundingClientRect ? el.getBoundingClientRect() : null, _csCo = el && typeof getComputedStyle === 'function' ? getComputedStyle(el) : null;
    if (!liveRect || liveRect.width < 4 || liveRect.height < 4 || (_csCo && (_csCo.display === 'none' || _csCo.visibility === 'hidden' || parseFloat(_csCo.opacity) < 0.08))) return;
    const snap = getStageRectSnap(), layer = (snap && snap.layer) || document.getElementById('stageCalloutLayer'), vRect = (layer && layer.getBoundingClientRect) ? layer.getBoundingClientRect() : (snap ? snap.vRect : null), uRect = liveRect, useLayer = !!(layer && vRect && uRect && uRect.width > 0);
    const host = useLayer ? layer : el, cntMap = host._coCnt || (host._coCnt = Object.create(null));
    const existing = cntMap[unitUid] || 0; cntMap[unitUid] = existing + 1;
    const _usePool = !!(useLayer && window.DDObjectPools && typeof window.DDObjectPools.acquireCallout === 'function');
    const div = _usePool ? window.DDObjectPools.acquireCallout(host) : document.createElement('div');
    if (!div) return;
    div.className = `float-callout ${cls}` + (_usePool ? ' dd-pooled-callout' : '');
    div.dataset.forUid = String(unitUid);
    div.textContent = text; const _pup = el.querySelector('.chibi4k-puppet'); const _cSig = _pup && HERO_SIGNATURE_VFX[_pup.dataset.heroId]; if (_cSig && _cSig.colors) { div.style.borderColor = _cSig.colors[0]; div.style.boxShadow = `0 0 12px ${_cSig.colors[0]}66`; }
    if (window.DDEvents) { DDEvents.emit('vfx:callout', { el: div, unitUid: unitUid }); if (cls === 'heal') DDEvents.emit('combat:heal', {}); else if (cls === 'stress') DDEvents.emit('combat:stress', {}); }
    const ox = existing > 0 ? (existing % 2 === 1 ? 14 : -14) : 0, oy = existing > 0 ? (-existing * 22) : 0;
    if (!_usePool || div.parentNode !== host) host.appendChild(div);
    if (useLayer) {
      div.style.left = '0'; div.style.top = '0';
      const _rawW = Math.max(div.offsetWidth || 0, String(text || '').length * (cls === 'crit' ? 14 : 11) + 12);
      const _rawH = Math.max(div.offsetHeight || 0, cls === 'crit' ? 28 : 22);
      const _bw = Math.ceil(_rawW * 1.28) + 6;
      const _bh = Math.ceil(_rawH * 1.28) + 6;
      const _halfW = Math.ceil(_bw * 0.5);
      let _cx = Math.round(uRect.left - vRect.left + uRect.width * 0.5) + ox;
      _cx = Math.min(Math.max(_halfW + 4, _cx), Math.max(_halfW + 4, Math.floor(vRect.width - _halfW) - 4));
      const _tbEl = document.querySelector('#stageViewport .stage-topbar');
      const _tbFloor = Math.max(44, (_tbEl && _tbEl.getBoundingClientRect ? Math.ceil(_tbEl.getBoundingClientRect().bottom - vRect.top) + 4 : 54));
      let _cy = Math.max(_tbFloor, Math.round(uRect.top - vRect.top + uRect.height * 0.08) + oy);
      const _occ = [];
      const _liveNodes = host.querySelectorAll ? host.querySelectorAll('.float-callout') : [];
      for (let _i = 0; _i < _liveNodes.length; _i++) {
        const _o = _liveNodes[_i];
        if (_o === div || !_o.isConnected) continue;
        if (_o.style && _o.style.display === 'none') continue;
        if (_o._coBox) {
          _occ.push(_o._coBox);
        } else if (_o.getBoundingClientRect) {
          const _or = _o.getBoundingClientRect();
          if (_or.width > 1 && _or.height > 1) {
            _occ.push({
              l: _or.left - vRect.left - 3,
              r: _or.right - vRect.left + 3,
              t: _or.top - vRect.top - 3,
              b: _or.bottom - vRect.top + 3,
            });
          }
        }
      }
      const _hitsAny = (x, y) => {
        const l = x - _halfW, r = x + _halfW, t = y - 3, b = y + _bh;
        for (let _j = 0; _j < _occ.length; _j++) {
          const o = _occ[_j];
          if (!(r <= o.l || l >= o.r || b <= o.t || t >= o.b)) return true;
        }
        return false;
      };
      if (_occ.length && _hitsAny(_cx, _cy)) {
        let _placed = false;
        const _stepY = _bh + 4;
        for (let _k = 1; _k <= 10; _k++) {
          const _upY = _cy - _k * _stepY;
          if (_upY >= _tbFloor && !_hitsAny(_cx, _upY)) { _cy = _upY; _placed = true; break; }
          const _dnY = _cy + _k * _stepY;
          if (_dnY + _bh <= vRect.height - 4 && !_hitsAny(_cx, _dnY)) { _cy = _dnY; _placed = true; break; }
        }
        if (!_placed) {
          for (let _s = 1; _s <= 4 && !_placed; _s++) {
            for (const _dir of [-1, 1]) {
              const _tx = Math.min(Math.max(_halfW + 4, _cx + _dir * _s * (_bw * 0.55)), Math.max(_halfW + 4, Math.floor(vRect.width - _halfW) - 4));
              if (!_hitsAny(_tx, _cy)) { _cx = Math.round(_tx); _placed = true; break; }
            }
          }
        }
      }
      div._coBox = { l: _cx - _halfW, r: _cx + _halfW, t: _cy - 3, b: _cy + _bh };
      div.style.setProperty('--co-x', `${_cx}px`); div.style.setProperty('--co-y', `${_cy}px`);
    } else if (existing > 0) {
      div.style.setProperty('--co-x', `${ox}px`); div.style.setProperty('--co-y', `${oy}px`);
    }
    if (_usePool && useLayer && typeof window.DDObjectPools.spawnBurst === 'function') {
      const _pCol = (_cSig && _cSig.colors && _cSig.colors[0]) || (cls === 'heal' ? '#4ade80' : (cls === 'crit' ? '#fde047' : '#f8fafc'));
      const _bx = Math.min(Math.max(52, Math.round(uRect.left - vRect.left + uRect.width * 0.5)), Math.max(52, Math.round(vRect.width - 52)));
      const _by = Math.max(54, Math.round(uRect.top - vRect.top + uRect.height * 0.25));
      window.DDObjectPools.spawnBurst(_bx, _by, _pCol, cls === 'crit' ? 14 : 8, document.getElementById('stageViewport'));
    }
    const _coTimer = setTimeout(() => {
      div._coBox = null;
      if (_usePool) window.DDObjectPools.releaseCallout(div);
      else div.remove();
      cntMap[unitUid] = Math.max(0, (cntMap[unitUid] || 1) - 1);
    }, Math.round(1080 / Math.max(1, speedMult)));
    if (_usePool) div._poolTimer = _coTimer;
  }
  if (typeof window !== 'undefined') window.__DD_SPAWN_CALLOUT__ = spawnCallout;

  function resolveVfxPath(name) {
    const p = `../assets/dd_vfx/${name}.webp`;
    return (typeof window.__DD_RESOLVE_ASSET__ === 'function') ? window.__DD_RESOLVE_ASSET__(p) : p;
  }
  function resolvePropPath(name) {
    const p = `../assets/dd_props/${name}.webp`;
    return (typeof window.__DD_RESOLVE_ASSET__ === 'function') ? window.__DD_RESOLVE_ASSET__(p) : p;
  }
  function renderPropArtHtml(propName, altText, kind) {
    const k = kind || propName || 'corridor';
    const svgs = {
      curio: '<svg class="prop-art-svg-bg" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="gC" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/><stop offset="100%" stop-color="#141024" stop-opacity="0.95"/></radialGradient></defs><rect x="3" y="3" width="58" height="58" rx="12" fill="url(#gC)" stroke="#d4af37" stroke-width="2.2"/><path d="M22 50h20l-2-8H24z" fill="#475569" stroke="#cbd5e1" stroke-width="1.4"/><path d="M26 42l2-24 4-6 4 6 2 24z" fill="#1e293b" stroke="#7dd3fc" stroke-width="1.8"/><path d="M32 18v18M28 24l4 4 4-4M29 32h6" stroke="#bae6fd" stroke-width="1.8" stroke-linecap="round"/></svg>',
      obstacle: '<svg class="prop-art-svg-bg" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="12" fill="#1b1526" stroke="#b45309" stroke-width="2.2"/><polygon points="12,50 22,28 36,34 44,50" fill="#475569" stroke="#94a3b8" stroke-width="1.6"/><polygon points="30,50 40,22 54,40 52,50" fill="#334155" stroke="#cbd5e1" stroke-width="1.6"/><path d="M18 44l10-8 8 6" stroke="#f59e0b" stroke-width="1.6" fill="none"/></svg>',
      trap: '<svg class="prop-art-svg-bg" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="12" fill="#1c1122" stroke="#e11d48" stroke-width="2.2"/><circle cx="32" cy="34" r="15" fill="none" stroke="#f43f5e" stroke-width="2.4" stroke-dasharray="4 3"/><path d="M18 34h28M32 20v28M22 24l20 20M42 24L22 44" stroke="#fda4af" stroke-width="1.8" stroke-linecap="round"/></svg>',
      battle: '<svg class="prop-art-svg-bg" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="12" fill="#1f1022" stroke="#ef4444" stroke-width="2.2"/><path d="M18 46L44 18M46 46L20 18" stroke="#fde047" stroke-width="3" stroke-linecap="round"/><path d="M16 42l6 6M48 42l-6 6" stroke="#f87171" stroke-width="2.6" stroke-linecap="round"/></svg>',
      door: '<svg class="prop-art-svg-bg" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="12" fill="#191328" stroke="#d4af37" stroke-width="2.2"/><path d="M20 52V28a12 12 0 0 1 24 0v24z" fill="#2e2348" stroke="#fbbf24" stroke-width="2"/><circle cx="38" cy="38" r="2.4" fill="#fde047"/><path d="M32 16v36" stroke="#a78bfa" stroke-width="1.4" opacity="0.6"/></svg>',
      corridor: '<svg class="prop-art-svg-bg" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="gT" cx="50%" cy="35%" r="55%"><stop offset="0%" stop-color="#f59e0b" stop-opacity="0.5"/><stop offset="100%" stop-color="#141024" stop-opacity="0.96"/></radialGradient></defs><rect x="3" y="3" width="58" height="58" rx="12" fill="url(#gT)" stroke="#c084fc" stroke-width="2.2"/><path d="M18 52V24a14 14 0 0 1 28 0v28" fill="none" stroke="#94a3b8" stroke-width="2"/><path d="M32 22c3 5 5 8 5 11a5 5 0 0 1-10 0c0-3 2-6 5-11z" fill="#fbbf24" stroke="#fde68a" stroke-width="1.4"/><rect x="30" y="38" width="4" height="12" rx="1" fill="#92400e"/></svg>'
    };
    const svg = svgs[k] || svgs.corridor;
    return `<div class="prop-art-frame">${svg}<img class="prop-art-img" src="${resolvePropPath(propName)}" alt="${escapeHtml(altText || k)}" onerror="this.style.display='none'"></div>`;
  }

  const HERO_SIGNATURE_VFX = {
    ds_whale:         { vfx: 'vfx_hero_whale_tide',        shape: 'droplet',  colors: ['#38bdf8', '#e0f2fe', '#0284c7'], motion: 'cast',   elem: 'freeze' },
    gpt_dragon:       { vfx: 'vfx_hero_dragon_breath',     shape: 'ember',    colors: ['#fb923c', '#fde047', '#dc2626'], motion: 'slam',   elem: 'burn'   },
    claude_flame:     { vfx: 'vfx_hero_sunflower_flare',   shape: 'petal',    colors: ['#fde047', '#fb923c', '#fef9c3'], motion: 'cast',   elem: 'burn'   },
    gemini_cat:       { vfx: 'vfx_hero_twin_prism',        shape: 'star',     colors: ['#f472b6', '#c084fc', '#67e8f9'], motion: 'rush',   elem: 'shock'  },
    grok_vamp:        { vfx: 'vfx_hero_crimson_bats',      shape: 'bat',      colors: ['#f43f5e', '#9f1239', '#fda4af'], motion: 'ranged', elem: 'bleed'  },
    minimax_conch:    { vfx: 'vfx_hero_coral_aria',        shape: 'ring',     colors: ['#2dd4bf', '#99f6e4', '#38bdf8'], motion: 'support',elem: 'heal'   },
    kimi_moon:        { vfx: 'vfx_hero_lunar_crescent',    shape: 'crescent', colors: ['#d8b4fe', '#f5f3ff', '#9333ea'], motion: 'ranged', elem: 'sunder' },
    glm_fox:          { vfx: 'vfx_hero_foxfire_lantern',   shape: 'orb',      colors: ['#fb923c', '#c084fc', '#fef08a'], motion: 'cast',   elem: 'curse'  },
    qwen_summon:      { vfx: 'vfx_hero_astral_swarm',      shape: 'rune',     colors: ['#818cf8', '#38bdf8', '#e0e7ff'], motion: 'cast',   elem: 'shock'  },
    mistral_baguette: { vfx: 'vfx_hero_baguette_fencing',  shape: 'spark',    colors: ['#fde047', '#f59e0b', '#ffffff'], motion: 'rush',   elem: 'sunder' },
    llama_alpaca:     { vfx: 'vfx_hero_runic_chord',       shape: 'note',     colors: ['#a3e635', '#4ade80', '#fef08a'], motion: 'ranged', elem: 'shock'  },
    mimo_jester:      { vfx: 'vfx_hero_velvet_encore',     shape: 'heart',    colors: ['#fb7185', '#f472b6', '#fde047'], motion: 'cast',   elem: 'curse'  },
  };


  const BOSS_REGION_VFX = {
    northern_frost:      { vfx: 'vfx_boss_norse_ragnarok',   shape: 'shard',    colors: ['#38bdf8', '#e0f2fe', '#0284c7'], elem: 'freeze', zh: '诸神黄昏·霜狼裂空' },
    celtic_mists:        { vfx: 'vfx_boss_celtic_balor',     shape: 'orb',      colors: ['#34d399', '#a855f7', '#ecfdf5'], elem: 'curse',  zh: '巴罗尔魔眼·灾厄凝视' },
    mediterranean_hades: { vfx: 'vfx_boss_hades_judgement',  shape: 'spark',    colors: ['#fde047', '#38bdf8', '#6366f1'], elem: 'shock',  zh: '冥河神罚·天雷审判' },
    ancient_cradle:      { vfx: 'vfx_boss_asura_karma',      shape: 'ember',    colors: ['#fb7185', '#f59e0b', '#fef08a'], elem: 'burn',   zh: '阿修罗业火·红莲法轮' },
    yomi_hyakki:         { vfx: 'vfx_boss_yomi_orochi',      shape: 'crescent', colors: ['#f43f5e', '#c084fc', '#fda4af'], elem: 'bleed',  zh: '八岐百鬼·妖刀雷煞' },
    mesoamerica_eclipse: { vfx: 'vfx_boss_eclipse_sun',      shape: 'ring',     colors: ['#ef4444', '#fbbf24', '#7f1d1d'], elem: 'bleed',  zh: '血阳日蚀·黑曜献祭' },
    rlyeh_abyss:         { vfx: 'vfx_boss_cthulhu_abyss',    shape: 'prism',    colors: ['#2dd4bf', '#a855f7', '#38bdf8'], elem: 'void',   zh: '旧日降临·拉莱耶星门' },
  };

  // ===== HAND-CALIBRATED 75-SKILL Q-CHIBI ACTION & VFX MATRIX (15 HEROES x 5 SKILLS) =====
  // Every single hero skill maps to its exact physical Q-chibi motion (10 distinct animations) & matching WebP VFX,
  // shared identically by live dungeon combat AND the paper-doll skill demo!
  const HERO_SKILL_ACTION_MAP = {
    // 1. DS 鲸鱼女仆 (ds_whale)
    ds_1:  { motion: 'execute', vfx: 'vfx_hero_whale_tide',       elem: 'sunder', labelZh: '沧澜尾击' },
    ds_2:  { motion: 'heal',    vfx: 'vfx_status_buff',           elem: 'buff',   labelZh: '渊潮壁垒' },
    ds_3:  { motion: 'guard',   vfx: 'vfx_guard',                 elem: 'buff',   labelZh: '铁锚护誓' },
    ds_4:  { motion: 'heal',    vfx: 'vfx_heal',                  elem: 'heal',   labelZh: '海盐静茶' },
    ds_5:  { motion: 'rush',    vfx: 'vfx_ice',                   elem: 'freeze', labelZh: '深渊寒潮' },
    // 2. GPT 龙娘 (gpt_dragon)
    gpt_1: { motion: 'cast',    vfx: 'vfx_hero_dragon_breath',    elem: 'burn',   labelZh: '炽焰龙息' },
    gpt_2: { motion: 'guard',   vfx: 'vfx_guard',                 elem: 'buff',   labelZh: '龙鳞壁垒' },
    gpt_3: { motion: 'rush',    vfx: 'vfx_shield_bash',           elem: 'sunder', labelZh: '陨翼坠击' },
    gpt_4: { motion: 'heal',    vfx: 'vfx_status_buff',           elem: 'buff',   labelZh: '震狱龙啸' },
    gpt_5: { motion: 'rush',    vfx: 'vfx_shield_bash',           elem: 'sunder', labelZh: '破阵龙冲' },
    // 3. Claude 克劳德 (claude_flame)
    cla_1: { motion: 'cast',    vfx: 'vfx_hero_sunflower_flare',  elem: 'burn',   labelZh: '日冕裁决' },
    cla_2: { motion: 'cast',    vfx: 'vfx_fire',                  elem: 'burn',   labelZh: '阳炎花雨' },
    cla_3: { motion: 'cast',    vfx: 'vfx_light',                 elem: 'burn',   labelZh: '燃血圣灯' },
    cla_4: { motion: 'detonate',vfx: 'vfx_bomb',                  elem: 'burn',   labelZh: '耀斑焚狱' },
    cla_5: { motion: 'heal',    vfx: 'vfx_heal',                  elem: 'heal',   labelZh: '炽阳心盾' },
    // 4. Gemini 星辰猫娘 (gemini_cat)
    gem_1: { motion: 'retreat', vfx: 'vfx_status_stealth',        elem: 'void',   labelZh: '幻影分身' },
    gem_2: { motion: 'execute', vfx: 'vfx_hero_twin_prism',       elem: 'void',   labelZh: '破晓利爪' },
    gem_3: { motion: 'throw',   vfx: 'vfx_thunder',               elem: 'shock',  labelZh: '暗夜星雷' },
    gem_4: { motion: 'flurry',  vfx: 'vfx_clone_slash',           elem: 'bleed',  labelZh: '影步连斩' },
    gem_5: { motion: 'throw',   vfx: 'vfx_void_rift',             elem: 'void',   labelZh: '双星锁链' },
    // 5. Grok 吸血鬼 (grok_vamp)
    grk_1: { motion: 'cast',    vfx: 'vfx_curse',                 elem: 'curse',  labelZh: '蚀骨恶咒' },
    grk_2: { motion: 'rush',    vfx: 'vfx_vampire',               elem: 'bleed',  labelZh: '猩红噬咬' },
    grk_3: { motion: 'cast',    vfx: 'vfx_hero_crimson_bats',     elem: 'bleed',  labelZh: '血宴幕帘' },
    grk_4: { motion: 'guard',   vfx: 'vfx_status_riposte',        elem: 'buff',   labelZh: '沸血反击' },
    grk_5: { motion: 'execute', vfx: 'vfx_execute',               elem: 'bleed',  labelZh: '血杯爆裂' },
    // 7. MiniMax 海螺娘 (minimax_conch)
    mmx_1: { motion: 'heal',    vfx: 'vfx_hero_coral_aria',       elem: 'heal',   labelZh: '螺音穿刺' },
    mmx_2: { motion: 'heal',    vfx: 'vfx_status_cleanse',        elem: 'heal',   labelZh: '潮汐愈曲' },
    mmx_3: { motion: 'heal',    vfx: 'vfx_status_buff',           elem: 'buff',   labelZh: '珊瑚双斩' },
    mmx_4: { motion: 'cast',    vfx: 'vfx_conch',                 elem: 'freeze', labelZh: '塞壬寒歌' },
    mmx_5: { motion: 'guard',   vfx: 'vfx_guard',                 elem: 'buff',   labelZh: '螺壳共鸣' },
    // 8. Kimi 月亮女仆 (kimi_moon)
    kim_1: { motion: 'ranged',  vfx: 'vfx_hero_lunar_crescent',   elem: 'sunder', labelZh: '月轮狙杀' },
    kim_2: { motion: 'ranged',  vfx: 'vfx_status_mark',           elem: 'sunder', labelZh: '银月悬赏' },
    kim_3: { motion: 'ranged',  vfx: 'vfx_barrage',               elem: 'shock',  labelZh: '新月齐射' },
    kim_4: { motion: 'throw',   vfx: 'vfx_light',                 elem: 'light',  labelZh: '月辉照明' },
    kim_5: { motion: 'retreat', vfx: 'vfx_arrow',                 elem: 'sunder', labelZh: '银钩撤步' },
    // 9. GLM 狐狸 (glm_fox)
    glm_1: { motion: 'cast',    vfx: 'vfx_hero_foxfire_lantern',  elem: 'burn',   labelZh: '狐火暗卷' },
    glm_2: { motion: 'cast',    vfx: 'vfx_dark',                  elem: 'void',   labelZh: '熄灯匿影' },
    glm_3: { motion: 'cast',    vfx: 'vfx_curse',                 elem: 'curse',  labelZh: '九尾窃财' },
    glm_4: { motion: 'guard',   vfx: 'vfx_status_stealth',        elem: 'void',   labelZh: '妖雾迷踪' },
    glm_5: { motion: 'retreat', vfx: 'vfx_ice',                   elem: 'freeze', labelZh: '霜尾点穴' },
    // 10. qwen 千问大小姐 (qwen_summon)
    qwn_1: { motion: 'cast',    vfx: 'vfx_summon',                elem: 'shock',  labelZh: '电蜂出巢' },
    qwn_2: { motion: 'ranged',  vfx: 'vfx_hero_astral_swarm',     elem: 'shock',  labelZh: '机群集火' },
    qwn_3: { motion: 'cast',    vfx: 'vfx_summon',                elem: 'burn',   labelZh: '烈焰炮塔' },
    qwn_4: { motion: 'guard',   vfx: 'vfx_guard',                 elem: 'buff',   labelZh: '拆机急救' },
    qwn_5: { motion: 'detonate',vfx: 'vfx_bomb',                  elem: 'void',   labelZh: '蜂群殉爆' },
    // 12. Mistral 法棍猫猫 (mistral_baguette)
    mis_1: { motion: 'rush',    vfx: 'vfx_hero_baguette_fencing', elem: 'bleed',  labelZh: '剑锋突刺' },
    mis_2: { motion: 'flurry',  vfx: 'vfx_bleed_slash',           elem: 'bleed',  labelZh: '细剑连击' },
    mis_3: { motion: 'execute', vfx: 'vfx_execute',               elem: 'sunder', labelZh: '凌空断首' },
    mis_4: { motion: 'retreat', vfx: 'vfx_slash',                 elem: 'sunder', labelZh: '轻步回撤' },
    mis_5: { motion: 'guard',   vfx: 'vfx_status_buff',           elem: 'buff',   labelZh: '调息换步' },
    // 13. Muse 羊驼娘 (llama_alpaca)
    lla_1: { motion: 'cast',    vfx: 'vfx_push_pull',             elem: 'curse',  labelZh: '衰变锁链' },
    lla_2: { motion: 'cast',    vfx: 'vfx_hero_runic_chord',      elem: 'curse',  labelZh: '割血破抗' },
    lla_3: { motion: 'heal',    vfx: 'vfx_heal',                  elem: 'heal',   labelZh: '噬毒疗伤' },
    lla_4: { motion: 'heal',    vfx: 'vfx_status_buff',           elem: 'buff',   labelZh: '血咒增幅' },
    lla_5: { motion: 'cast',    vfx: 'vfx_poison_splash',         elem: 'poison', labelZh: '剧毒反噬' },
    // 15. MiMo 女仆兔娘 (mimo_jester)
    mim_1: { motion: 'cast',    vfx: 'vfx_charm',                 elem: 'curse',  labelZh: '魅惑飞吻' },
    mim_2: { motion: 'heal',    vfx: 'vfx_hero_velvet_encore',    elem: 'heal',   labelZh: '谐星安可' },
    mim_3: { motion: 'flurry',  vfx: 'vfx_bleed_slash',           elem: 'bleed',  labelZh: '连环飞刀' },
    mim_4: { motion: 'cast',    vfx: 'vfx_void_rift',             elem: 'void',   labelZh: '迷魂香雾' },
    mim_5: { motion: 'execute', vfx: 'vfx_execute',               elem: 'sunder', labelZh: '谢幕终爆' },
  };

  function resolveHeroSkillAction(hero, skill) {
    const baseKey = (skill && (skill.baseId || skill.id || '')).toLowerCase();
    if (HERO_SKILL_ACTION_MAP[baseKey]) return HERO_SKILL_ACTION_MAP[baseKey];
    const effs = (skill && Array.isArray(skill.effects)) ? skill.effects : [];
    const hasE = (t) => effs.some(e => e && e.type === t);
    if (hasE('selfSacrifice') || hasE('detonateSummons')) return { motion: 'detonate', vfx: 'vfx_bomb', elem: 'burn', labelZh: '💥 过载引爆' };
    if (hasE('guard') || (hasE('riposte') && !(skill && skill.dmgMax > 0))) return { motion: 'guard', vfx: 'vfx_guard', elem: 'buff', labelZh: '🛡️ 防御架势' };
    if (skill && skill.type === 'heal') return { motion: 'heal', vfx: 'vfx_heal', elem: 'heal', labelZh: '💚 疗愈祝祷' };
    if (skill && skill.type === 'buff') return { motion: 'heal', vfx: 'vfx_status_buff', elem: 'buff', labelZh: '✨ 战术增益' };
    if (skill && skill.type === 'ranged') return { motion: 'ranged', vfx: 'vfx_arrow', elem: 'sunder', labelZh: '🎯 远程射击' };
    return { motion: 'rush', vfx: 'vfx_slash', elem: 'sunder', labelZh: '⚔️ 近战劈斩' };
  }

  function pickSkillVfx(actor, skill) {
    const nm = (skill && (skill.name || skill.id) || '').toLowerCase();
    const sid = (skill && skill.id || '').toLowerCase();
    const aid = actor && (actor.id || '');
    const sig = HERO_SIGNATURE_VFX[aid] || null;
    const effs = (skill && Array.isArray(skill.effects)) ? skill.effects : [];
    const hasEff = (t) => effs.some(e => e && e.type === t);
    const el = (skill && skill.element) || (
      hasEff('burn') ? 'burn'
      : hasEff('freeze') ? 'freeze'
      : hasEff('shock') ? 'shock'
      : hasEff('blight') ? 'poison'
      : hasEff('bleed') ? 'bleed'
      : hasEff('sunder') ? 'sunder'
      : hasEff('void') ? 'void'
      : hasEff('curse') ? 'curse'
      : null
    );
    const isSup = skill && (skill.type === 'heal' || skill.type === 'buff' || skill.targetScope === 'self' || skill.targetScope === 'ally' || skill.targetScope === 'all_allies');
    const isRanged = skill && (skill.type === 'ranged' || skill.type === 'stress');
    const hasDmg = skill && ((skill.dmgMax || 0) > 0 || (skill.dmgMin || 0) > 0);
    const heroTag = sig ? aid : null;

    // 0. Boss Exclusive 5-Skill VFX Routing (each Boss skill type has its own signature VFX!)
    if (actor && actor.side === 'enemy' && actor.tier === 'boss') {
      const regKey = actor.region || (combat && combat.region && combat.region.id) || 'rlyeh_abyss';
      const bSig = BOSS_REGION_VFX[regKey] || BOSS_REGION_VFX.rlyeh_abyss;
      const isPhase2Ult = Boolean((skill && skill.phaseReq >= 2) || nm.includes('二阶段') || nm.includes('灭世'));
      if (isPhase2Ult) {
        return { vfx: bSig.vfx, motion: 'boss_ult', ranged: false, elem: el || bSig.elem, bossRegion: regKey, isBossVfx: true };
      }
      if (isSup || (!hasDmg && (hasEff('buff') || hasEff('riposte') || hasEff('guard'))) || nm.includes('祝祷') || nm.includes('架势') || nm.includes('神域')) {
        return { vfx: 'vfx_boss_skill_domain', motion: hasEff('guard') ? 'guard' : 'roar', ranged: false, elem: el || bSig.elem, bossRegion: regKey, isBossVfx: true };
      }
      if ((skill && skill.type === 'stress') || nm.includes('威压') || nm.includes('恐惧') || nm.includes('咆哮') || nm.includes('低语')) {
        return { vfx: 'vfx_boss_skill_dread', motion: 'roar', ranged: true, elem: el || 'curse', bossRegion: regKey, isBossVfx: true };
      }
      if (nm.includes('横扫') || (skill && (skill.targetScope === 'front2' || skill.targetScope === 'back2' || skill.targetScope === 'all'))) {
        return { vfx: 'vfx_boss_skill_sweep', motion: 'slam', ranged: false, elem: el || bSig.elem, bossRegion: regKey, isBossVfx: true };
      }
      return { vfx: 'vfx_boss_skill_cleave', motion: 'slam', ranged: false, elem: el || bSig.elem, bossRegion: regKey, isBossVfx: true };
    }

    // 1. Riposte counter-attack
    if (sid === 'riposte_counter' || nm === '反击') return { vfx: sig ? sig.vfx : 'vfx_riposte_slash', motion: 'rush', ranged: false, elem: el || 'sunder', heroId: heroTag };

    // 1.5 Exact 75-Skill Calibrated Q-Chibi Action & VFX (highest priority for hero skills, matches paper-doll demo 1-to-1!)
    if (actor && actor.side === 'hero' && skill) {
      const baseSkKey = (skill.baseId || skill.id || '').toLowerCase();
      const mapped = HERO_SKILL_ACTION_MAP[baseSkKey];
      if (mapped) {
        const isR = mapped.motion === 'ranged' || mapped.motion === 'throw' || (skill.type === 'ranged' && mapped.motion === 'cast');
        return { vfx: mapped.vfx, motion: mapped.motion, ranged: isR, elem: el || mapped.elem, heroId: heroTag };
      }
    }

    // 2. Support / Healing / Cleanse / Stress Heal / Guard / Riposte Stance / Stealth / Buff (fallback for non-mapped/monster skills)
    if (hasEff('guard') && !hasDmg) return { vfx: 'vfx_guard', motion: 'guard', ranged: false, elem: 'buff', heroId: heroTag };
    if (skill && skill.type === 'heal') return { vfx: (aid === 'minimax_conch' ? 'vfx_hero_coral_aria' : (hasEff('cureDots') ? 'vfx_status_cleanse' : 'vfx_heal')), motion: 'support', ranged: false, elem: 'heal', heroId: heroTag };
    if (hasEff('cureDots') && !hasDmg) return { vfx: 'vfx_status_cleanse', motion: 'support', ranged: false, elem: 'heal', heroId: heroTag };
    if (!hasDmg && (aid === 'minimax_conch' || nm.includes('海螺') || nm.includes('减压') || nm.includes('音') || hasEff('stressHeal'))) {
      return { vfx: (aid === 'minimax_conch' || nm.includes('海螺')) ? 'vfx_hero_coral_aria' : 'vfx_status_stress_heal', motion: 'support', ranged: false, elem: 'heal', heroId: heroTag };
    }
    if (hasEff('summonBarrage') || hasEff('detonateSummons')) return { vfx: aid === 'qwen_summon' ? 'vfx_hero_astral_swarm' : 'vfx_barrage', motion: 'ranged', ranged: true, elem: el || 'shock', heroId: heroTag };
    if (hasEff('summon') || (aid === 'qwen_summon' && (nm.includes('召唤') || nm.includes('机蜂') || isSup))) return { vfx: 'vfx_summon', motion: 'support', ranged: false, elem: 'shock', heroId: heroTag };
    if (hasEff('clearCorpse') && !hasDmg) return { vfx: 'vfx_corpse_clear', motion: 'cast', ranged: true, elem: 'light', heroId: heroTag };
    if (hasEff('riposte') && !hasDmg) return { vfx: 'vfx_status_riposte', motion: 'guard', ranged: false, elem: 'buff', heroId: heroTag };
    if (hasEff('stealth') && !hasDmg) return { vfx: 'vfx_status_stealth', motion: 'support', ranged: false, elem: 'void', heroId: heroTag };
    if (isSup && hasEff('buff')) return { vfx: sig && (aid === 'claude_flame' || aid === 'glm_fox') ? sig.vfx : 'vfx_status_buff', motion: 'support', ranged: false, elem: 'buff', heroId: heroTag };
    if (isSup || nm.includes('护盾') || nm.includes('援护')) return { vfx: 'vfx_guard', motion: 'guard', ranged: false, elem: 'buff', heroId: heroTag };

    // 3. Signature Hero Skill VFX (matched to each of the 15 Q-chibi hero models & themes)
    if (sig && actor && actor.side === 'hero') {
      const heroMotion = hasEff('selfSacrifice') ? 'slam'
        : (isRanged ? (sig.motion === 'cast' ? 'cast' : 'ranged') : sig.motion);
      if (aid === 'gpt_dragon' && (nm.includes('盾') || nm.includes('撞'))) return { vfx: 'vfx_shield_bash', motion: 'rush', ranged: false, elem: el || 'sunder', heroId: aid };
      return { vfx: sig.vfx, motion: heroMotion, ranged: isRanged || heroMotion === 'ranged', elem: el || sig.elem, heroId: aid };
    }
    if (hasEff('purgeBuffs') || hasEff('deStealth')) return { vfx: 'vfx_status_cleanse', motion: 'cast', ranged: true, elem: el || 'light' };
    if (hasEff('clearCorpse')) return { vfx: 'vfx_corpse_clear', motion: 'cast', ranged: true, elem: el || 'light' };

    // 3b. Boss Exclusive Region Signature VFX (all 100 Bosses across 7 regions!)
    if (actor && actor.side === 'enemy' && actor.tier === 'boss' && !isSup) {
      const regKey = actor.region || (combat && combat.region && combat.region.id) || 'rlyeh_abyss';
      const bSig = BOSS_REGION_VFX[regKey] || BOSS_REGION_VFX.rlyeh_abyss;
      const isAoeB = Boolean(skill && (skill.targetScope === 'all' || skill.targetScope === 'front2' || skill.targetScope === 'back2'));
      const bMotion = (skill && skill.type === 'stress' && !hasDmg) ? 'roar' : 'boss_ult';
      return { vfx: bSig.vfx, motion: bMotion, ranged: isRanged && !isAoeB, elem: el || bSig.elem, bossRegion: regKey, isBossVfx: true };
    }

    // 3c. High-priority enemy archetype & faction signature routing (before generic element fallback)
    if (actor && actor.side === 'enemy' && actor.tier !== 'boss' && !isSup) {
      const archPre = actor.archetype || '';
      if (actor.faction === 'cthulhu' || nm.includes('触手') || nm.includes('深渊')) {
        return { vfx: 'vfx_tentacle', motion: isRanged ? 'ranged' : 'cast', ranged: true, elem: el || 'void' };
      }
      if (archPre === 'ranged_marksman') {
        return { vfx: el === 'poison' ? 'vfx_poison_splash' : 'vfx_arrow', motion: 'ranged', ranged: true, elem: el || 'sunder' };
      }
    }

    // 4. Elemental & Status-Driven Attacks (now accurately reading skill.effects!)
    if (el === 'burn' || el === 'fire' || nm.includes('龙息') || nm.includes('焚典') || nm.includes('火') || nm.includes('炎')) return { vfx: 'vfx_fire', motion: 'cast', ranged: true, elem: 'burn' };
    if (el === 'freeze' || el === 'ice' || nm.includes('冰') || nm.includes('霜') || nm.includes('寒')) return { vfx: 'vfx_ice', motion: 'cast', ranged: true, elem: 'freeze' };
    if (el === 'shock' || el === 'thunder' || nm.includes('雷') || nm.includes('电') || nm.includes('霆')) return { vfx: 'vfx_thunder', motion: 'cast', ranged: true, elem: 'shock' };
    if (el === 'poison' || hasEff('blight') || nm.includes('毒') || nm.includes('疫') || nm.includes('瘴')) {
      return { vfx: (nm.includes('藤') || nm.includes('森') || nm.includes('荆')) ? 'vfx_nature' : 'vfx_poison_splash', motion: 'cast', ranged: true, elem: 'poison' };
    }
    if (el === 'bleed' || hasEff('bleed') || nm.includes('割裂') || nm.includes('血刃') || nm.includes('流血')) return { vfx: 'vfx_bleed_slash', motion: 'rush', ranged: isRanged, elem: 'bleed' };
    if (el === 'sunder' || hasEff('sunder') || nm.includes('破甲') || nm.includes('碎甲') || nm.includes('崩甲')) return { vfx: 'vfx_sunder', motion: 'slam', ranged: isRanged, elem: 'sunder' };
    if (el === 'void' || hasEff('void') || nm.includes('虚空') || nm.includes('裂隙') || nm.includes('坍缩')) return { vfx: 'vfx_void_rift', motion: 'cast', ranged: true, elem: 'void' };
    if (el === 'curse' || hasEff('curse') || aid === 'llama_alpaca' || nm.includes('咒') || nm.includes('诅') || nm.includes('恶语')) return { vfx: 'vfx_curse', motion: 'cast', ranged: true, elem: 'curse' };
    if (el === 'dark' || nm.includes('暗') || nm.includes('影')) return { vfx: 'vfx_dark', motion: 'cast', ranged: true, elem: 'void' };
    if (el === 'water' || nm.includes('潮') || nm.includes('水') || nm.includes('浪')) return { vfx: 'vfx_water', motion: 'cast', ranged: true, elem: 'freeze' };
    if (el === 'wind' || nm.includes('风') || nm.includes('岚')) return { vfx: 'vfx_wind', motion: 'cast', ranged: true, elem: 'shock' };
    if (el === 'light' || nm.includes('光') || nm.includes('圣')) return { vfx: 'vfx_light', motion: 'cast', ranged: true, elem: 'buff' };

    // 5. Tactical Attacks: Pierce / Mark / Push-Pull / Arrow / Shield Bash / Debuff
    if (hasEff('armorPierce') || hasEff('bonusVsMarked') || nm.includes('贯') || nm.includes('刺') || nm.includes('穿')) {
      return { vfx: (aid === 'kimi_moon' || nm.includes('箭') || nm.includes('狙')) ? 'vfx_arrow' : 'vfx_pierce', motion: isRanged ? 'cast' : 'rush', ranged: isRanged, elem: 'sunder' };
    }
    if (aid === 'kimi_moon' || nm.includes('狙') || nm.includes('箭') || nm.includes('射')) return { vfx: 'vfx_arrow', motion: 'cast', ranged: true, elem: 'sunder' };
    if (!hasDmg && hasEff('mark')) return { vfx: 'vfx_status_mark', motion: 'cast', ranged: true, elem: 'bleed' };
    if (!hasDmg && hasEff('debuff')) return { vfx: 'vfx_status_debuff', motion: 'cast', ranged: true, elem: 'curse' };
    if (hasEff('push') || hasEff('pull') || hasEff('shuffle')) return { vfx: 'vfx_push_pull', motion: isRanged ? 'cast' : 'slam', ranged: isRanged, elem: 'sunder' };
    if (nm.includes('盾') || nm.includes('撞') || aid === 'gpt_dragon') return { vfx: 'vfx_shield_bash', motion: 'rush', ranged: false, elem: 'sunder' };

    // 6. Enemy & Boss Full Action + Exclusive Boss VFX Routing
    if (actor && actor.side === 'enemy') {
      const arch = actor.archetype || '';
      const isAoe = Boolean(skill && (skill.targetScope === 'all' || skill.targetScope === 'front2' || skill.targetScope === 'back2'));
      if (actor.tier === 'boss') {
        const regKey = actor.region || (combat && combat.region && combat.region.id) || 'rlyeh_abyss';
        const bSig = BOSS_REGION_VFX[regKey] || BOSS_REGION_VFX.rlyeh_abyss;
        const bMotion = (skill && skill.type === 'stress' && !hasDmg) ? 'roar'
          : ((isAoe || (actor.phase || 1) >= 2 || hasEff('stun') || hasEff('shuffle')) ? 'boss_ult' : (isRanged ? 'cast' : 'boss_ult'));
        return { vfx: bSig.vfx, motion: bMotion, ranged: isRanged && !isAoe, elem: el || bSig.elem, bossRegion: regKey, isBossVfx: true };
      }
      if (hasEff('guard') || (arch === 'vanguard_tank' && !hasDmg)) {
        return { vfx: 'vfx_guard', motion: 'guard', ranged: false, elem: 'buff' };
      }
      if (skill && skill.type === 'stress') {
        return { vfx: 'vfx_curse', motion: 'roar', ranged: true, elem: el || 'curse' };
      }
      if (arch === 'stress_caster' || arch === 'hex_controller' || nm.includes('咒') || nm.includes('恐') || nm.includes('嚎')) {
        return { vfx: el === 'void' ? 'vfx_void_rift' : 'vfx_curse', motion: 'roar', ranged: true, elem: el || 'curse' };
      }
      if (arch === 'priest_buffer' && isSup) {
        return { vfx: 'vfx_status_buff', motion: 'support', ranged: false, elem: 'buff' };
      }
      if (arch === 'skirmisher_bleed' || arch === 'lifesteal_stalker') {
        return { vfx: hasEff('bleed') ? 'vfx_bleed_slash' : 'vfx_claw', motion: 'pounce', ranged: false, elem: el || 'bleed' };
      }
      if (arch === 'ranged_marksman') {
        return { vfx: el === 'poison' ? 'vfx_poison_splash' : 'vfx_arrow', motion: 'ranged', ranged: true, elem: el || 'sunder' };
      }
      if (arch === 'colossus_juggernaut' || arch === 'vanguard_tank' || isAoe) {
        return { vfx: el === 'sunder' ? 'vfx_sunder' : 'vfx_boss_slam', motion: 'slam', ranged: false, elem: el || 'sunder' };
      }
      if (arch === 'venom_blighter') {
        return { vfx: 'vfx_poison_splash', motion: isRanged ? 'ranged' : 'cast', ranged: true, elem: 'poison' };
      }
      if (arch === 'pyro_burner') {
        return { vfx: 'vfx_fire', motion: 'cast', ranged: true, elem: 'burn' };
      }
      if (actor.faction === 'cthulhu' || nm.includes('触手') || nm.includes('深渊')) {
        return { vfx: 'vfx_tentacle', motion: 'cast', ranged: true, elem: 'void' };
      }
      return { vfx: isRanged ? 'vfx_dark' : 'vfx_claw', motion: isRanged ? 'ranged' : 'rush', ranged: isRanged, elem: el || 'bleed' };
    }
    return { vfx: isRanged ? 'vfx_arrow' : 'vfx_slash', motion: isRanged ? 'cast' : 'rush', ranged: isRanged, elem: 'sunder' };
  }

  function spawnVfxBurst(unitUid, vfxName, variant, sideHint) {
    const el = vfxName ? document.querySelector(`[data-unit-uid="${unitUid}"]`) : null, liveRect = el && el.isConnected && el.getBoundingClientRect ? el.getBoundingClientRect() : null, _csVx = el && typeof getComputedStyle === 'function' ? getComputedStyle(el) : null;
    if (!liveRect || liveRect.width < 4 || liveRect.height < 4 || (_csVx && (_csVx.display === 'none' || _csVx.visibility === 'hidden' || parseFloat(_csVx.opacity) < 0.08))) return;
    const snap = getStageRectSnap(), layer = (snap && snap.layer) || document.getElementById('stageCalloutLayer'), vRect = (layer && layer.getBoundingClientRect) ? layer.getBoundingClientRect() : (snap ? snap.vRect : null), uRect = liveRect, useLayer = !!(layer && vRect && uRect && uRect.width > 0);
    const _vfxHost = useLayer ? layer : el, _activeForUnit = _vfxHost.querySelectorAll ? _vfxHost.querySelectorAll(`.vfx-img-burst[data-vfx-uid="${String(unitUid).replace(/"/g, '')}"]`) : [];
    if (_activeForUnit.length >= 2) { if (variant === 'status-burst' || variant === 'crit-overlay') return; try { if (_activeForUnit[0] && _activeForUnit[0].remove) _activeForUnit[0].remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
    const isTargetHero = el.classList.contains('hero-unit'), fromEnemy = sideHint ? (sideHint === 'enemy') : isTargetHero, isStatus = variant === 'status-burst', isCritOv = variant === 'crit-overlay', isBig = variant === true, isSoftRing = isTargetHero && (isStatus || /coral_aria|conch|heal|stress_heal|buff/i.test(String(vfxName)));
    const cls = (isBig ? ' big' : (typeof variant === 'string' && variant ? (' ' + variant) : '')) + (isSoftRing ? ' vfx-soft-ring' : '') + (!isStatus ? (fromEnemy ? ' vfx-from-enemy' : ' vfx-from-hero') : '');
    const img = document.createElement('img'); img.className = 'vfx-img-burst' + cls; img.setAttribute('data-vfx-uid', String(unitUid)); img.src = resolveVfxPath(vfxName);
    if (useLayer) {
      const spEl = el.querySelector('.chibi4k-puppet, .unit-sprite') || el, sRect = (spEl && spEl.getBoundingClientRect && spEl.getBoundingClientRect().height > 0) ? spEl.getBoundingClientRect() : uRect;
      const cx = Math.round(sRect.left - vRect.left + sRect.width * 0.5), unitBasis = Math.min(Math.max(sRect.height * 0.78, 56), 156), scaleMult = isBig ? 0.96 : (isCritOv ? 0.86 : (isStatus ? 0.62 : 0.78));
      const mobCap = vRect.width <= 600 ? Math.min(vRect.width * ((isBig || isCritOv) ? 0.24 : 0.20), (isBig || isCritOv) ? 106 : 90) : vRect.width * 0.22;
      const sz = Math.round(Math.max(44, Math.min(mobCap, vRect.height * 0.34, unitBasis * scaleMult))), tbEl = document.querySelector('#stageViewport .stage-topbar'), tbH = tbEl ? tbEl.getBoundingClientRect().height : 56;
      const cy = Math.round(Math.max(tbH + sz * 0.45, sRect.bottom - vRect.top - sRect.height * (isSoftRing ? 0.28 : 0.44)));
      img.style.left = `${cx}px`; img.style.top = `${cy}px`; img.style.width = `${sz}px`; img.style.height = `${sz}px`;
      if (!isStatus && (isBig || isCritOv || vfxName === 'vfx_reaction')) {
        const ring = document.createElement('div');
        const rSz = Math.round(sz * 0.72);
        ring.className = 'vfx-impact-ring' + (vfxName === 'vfx_reaction' ? ' rx-hit' : (fromEnemy ? ' enemy-hit' : '')); const _hSig = Object.values(HERO_SIGNATURE_VFX).find(x => x.vfx === vfxName); if (_hSig && _hSig.colors) { ring.style.borderColor = _hSig.colors[0]; ring.style.boxShadow = `0 0 18px ${_hSig.colors[0]}`; }
        ring.style.left = `${cx}px`;
        ring.style.top = `${cy}px`;
        ring.style.width = `${rSz}px`;
        ring.style.height = `${rSz}px`;
        layer.appendChild(ring);
        setTimeout(() => ring.remove(), Math.round(450 / Math.max(1, speedMult)));
      }
      if (!isStatus && window.DDVfxPerfGuard && typeof window.DDVfxPerfGuard.spawnComposite3LayerAccents === 'function') {
        const _hSig3 = Object.values(HERO_SIGNATURE_VFX).find(x => x.vfx === vfxName);
        const _col3 = (_hSig3 && _hSig3.colors && _hSig3.colors[0]) || (fromEnemy ? '#f43f5e' : '#facc15');
        window.DDVfxPerfGuard.spawnComposite3LayerAccents(layer, false, cx, cy, sz, _col3, speedMult);
      }
    }
    (useLayer ? layer : el).appendChild(img);
    setTimeout(() => img.remove(), Math.round((isStatus ? 720 : ((isBig || isCritOv) ? 1020 : 760)) / Math.max(1, speedMult)));
  }

  function spawnStatusVfxQueue(unitUid, vfxNames, baseDelay) {
    const uniq = [...new Set((vfxNames || []).filter(Boolean))].slice(0, 2);
    uniq.forEach((vn, idx) => {
      const wait = Math.round(((baseDelay || 0) + idx * 125) / speedMult);
      if (wait <= 0) spawnVfxBurst(unitUid, vn, 'status-burst');
      else scheduleSafe(() => spawnVfxBurst(unitUid, vn, 'status-burst'), wait);
    });
  }

  function spawnCastTag(unitUid, text, isEnemy) {
    try { const _nb = document.getElementById('narrationBanner'); if (_nb && _nb.classList.contains('show')) _nb.classList.remove('show'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    const snap = getStageRectSnap(), uEntry = snap && snap.units[unitUid];
    const el = (uEntry && uEntry.el) || document.querySelector(`[data-unit-uid="${unitUid}"]`);
    if (!el) return;
    const layer = snap ? snap.layer : document.getElementById('stageCalloutLayer');
    const vRect = snap ? snap.vRect : null, uRect = uEntry ? uEntry.rect : null;
    const useLayer = !!(layer && vRect && uRect && uRect.width > 0);
    const div = document.createElement('div');
    div.className = 'cast-skill-tag' + (isEnemy ? ' enemy' : '');
    div.textContent = text;
    try { window.__DD_LAST_CAST_LABEL__ = { text: String(text || ''), isEnemy: !!isEnemy, ts: Date.now() }; } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    if (useLayer) {
      const cx = Math.min(Math.max(64, Math.round(uRect.left - vRect.left + uRect.width * 0.5)), Math.max(64, Math.round(vRect.width - 64)));
      div.style.left = `${cx}px`;
      div.style.top = `${Math.max(8, Math.round(uRect.top - vRect.top - 28))}px`;
    }
    (useLayer ? layer : el).appendChild(div);
    setTimeout(() => div.remove(), Math.round(950 / Math.max(1, speedMult)));
  }

  const _vfxProjectiles = [];
  const _vfxSlashRibbons = [];
  const _vfxLightningBolts = [];
  let _impactFrameLinesUntil = 0;

  function _getVfxParticleScale() {
    try {
      if (window.DDVfxPerfGuard && typeof window.DDVfxPerfGuard.resolveVfxQualityTier === 'function') {
        const qt = window.DDVfxPerfGuard.resolveVfxQualityTier();
        if (qt && Number.isFinite(Number(qt.particleScale))) return Math.max(0.35, Math.min(1.2, Number(qt.particleScale)));
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return 1.0;
  }

  function spawnProjectileVfx(fromUid, toUid, vfxName, elem) {
    const vp = document.getElementById('stageViewport');
    const aEl = document.querySelector(`[data-unit-uid="${fromUid}"]`);
    const tEl = document.querySelector(`[data-unit-uid="${toUid}"]`);
    if (!vp || !aEl || !tEl) return;
    const vRect = vp.getBoundingClientRect();
    const aRect = aEl.getBoundingClientRect();
    const tRect = tEl.getBoundingClientRect();
    const sx = aRect.left - vRect.left + aRect.width * 0.5;
    const sy = aRect.top - vRect.top + aRect.height * 0.42;
    const ex = tRect.left - vRect.left + tRect.width * 0.5;
    const ey = tRect.top - vRect.top + tRect.height * 0.42;
    const arcLift = Math.max(26, Math.min(82, Math.abs(ex - sx) * 0.22));
    const cx = (sx + ex) * 0.5;
    const cy = Math.min(sy, ey) - arcLift;
    const cols = (elem && ELEM_COLORS[elem]) || ELEM_COLORS.fire || ['#fde047', '#fb923c'];
    const durMs = Math.max(95, Math.round(190 / Math.max(1, speedMult)));
    _vfxProjectiles.push({
      sx, sy, cx, cy, ex, ey,
      t: 0,
      durMs,
      color: cols[0],
      core: cols[1] || '#ffffff',
      trail: [],
      radius: Math.max(5, Math.min(11, vRect.width * 0.011)),
    });
    window._vfxNeedsClear = true;
    if (typeof window.__DD_WAKE_STAGE_RAF__ === 'function') window.__DD_WAKE_STAGE_RAF__();
  }

  function spawnSlashRibbon(targetUid, elem, goingLeft) {
    const vp = document.getElementById('stageViewport');
    const tEl = document.querySelector(`[data-unit-uid="${targetUid}"]`);
    if (!vp || !tEl) return;
    const vr = vp.getBoundingClientRect();
    const tr = tEl.getBoundingClientRect();
    const cols = (elem && ELEM_COLORS[elem]) || ['#fff3b0', '#f97316'];
    _vfxSlashRibbons.push({
      x: tr.left - vr.left + tr.width * 0.5,
      y: tr.top - vr.top + tr.height * 0.45,
      r: Math.max(28, Math.min(64, tr.height * 0.62)),
      startAng: goingLeft ? 0.55 : -2.55,
      endAng: goingLeft ? 2.65 : -0.45,
      life: 1.0,
      decay: 0.17,
      color: cols[0],
      core: cols[1] || '#ffffff',
    });
    window._vfxNeedsClear = true;
    if (typeof window.__DD_WAKE_STAGE_RAF__ === 'function') window.__DD_WAKE_STAGE_RAF__();
  }

  function _buildMidpointBolt(x1, y1, x2, y2, depth, disp) {
    if (depth <= 0) return [[x1, y1], [x2, y2]];
    const mx = (x1 + x2) * 0.5 + (Math.random() - 0.5) * disp;
    const my = (y1 + y2) * 0.5 + (Math.random() - 0.5) * disp;
    const left = _buildMidpointBolt(x1, y1, mx, my, depth - 1, disp * 0.55);
    const right = _buildMidpointBolt(mx, my, x2, y2, depth - 1, disp * 0.55);
    return left.slice(0, -1).concat(right);
  }

  function spawnForkedLightning(fromUid, toUid, color) {
    const vp = document.getElementById('stageViewport');
    const aEl = document.querySelector(`[data-unit-uid="${fromUid}"]`);
    const tEl = document.querySelector(`[data-unit-uid="${toUid}"]`);
    if (!vp || !tEl) return;
    const vr = vp.getBoundingClientRect();
    const tr = tEl.getBoundingClientRect();
    const ex = tr.left - vr.left + tr.width * 0.5;
    const ey = tr.top - vr.top + tr.height * 0.42;
    const sx = aEl ? (aEl.getBoundingClientRect().left - vr.left + aEl.getBoundingClientRect().width * 0.5) : ex;
    const sy = aEl ? (aEl.getBoundingClientRect().top - vr.top + aEl.getBoundingClientRect().height * 0.35) : Math.max(8, ey - 130);
    const branches = [];
    for (let m = 0; m < 2; m++) {
      const mainPts = _buildMidpointBolt(sx, sy, ex, ey, 4, 34);
      branches.push({ pts: mainPts, width: m === 0 ? 3.0 : 1.8 });
    }
    const basePts = branches[0].pts;
    for (let b = 0; b < 3; b++) {
      const idx = Math.max(2, Math.min(basePts.length - 3, Math.floor((basePts.length * (b + 1)) / 4)));
      const bp = basePts[idx];
      const fx = bp[0] + (Math.random() - 0.5) * 68;
      const fy = bp[1] + 24 + Math.random() * 44;
      branches.push({ pts: _buildMidpointBolt(bp[0], bp[1], fx, fy, 2, 16), width: 1.25 });
    }
    _vfxLightningBolts.push({ branches, color: color || '#38bdf8', life: 1.0, decay: 0.20 });
    window._vfxNeedsClear = true;
    if (typeof window.__DD_WAKE_STAGE_RAF__ === 'function') window.__DD_WAKE_STAGE_RAF__();
  }

  function spawnSpeedAfterimage(actorEl, goingLeft) {
    if (!actorEl || !actorEl.parentElement) return;
    const qScale = _getVfxParticleScale();
    const ghostCount = qScale < 0.65 ? 1 : 2;
    const existing = document.querySelectorAll('.dd-speed-ghost');
    if (existing.length >= 6) return;
    const sprite = actorEl.querySelector('.unit-sprite-wrap');
    if (!sprite) return;
    const vp = document.getElementById('stageViewport');
    if (!vp) return;
    const vr = vp.getBoundingClientRect();
    const sr = sprite.getBoundingClientRect();
    if (sr.width < 8 || sr.height < 8) return;
    for (let g = 0; g < ghostCount; g++) {
      if (document.querySelectorAll('.dd-speed-ghost').length >= 6) break;
      const clone = sprite.cloneNode(true);
      clone.className = 'dd-speed-ghost';
      clone.style.width = sr.width + 'px';
      clone.style.height = sr.height + 'px';
      clone.style.transform = `translate3d(${Math.round(sr.left - vr.left)}px, ${Math.round(sr.top - vr.top)}px, 0)`;
      vp.appendChild(clone);
      const dx = (goingLeft ? 1 : -1) * (18 + g * 16);
      requestAnimationFrame(() => {
        clone.style.transform = `translate3d(${Math.round(sr.left - vr.left + dx)}px, ${Math.round(sr.top - vr.top)}px, 0) scale(0.95)`;
        clone.style.opacity = '0';
      });
      setTimeout(() => { try { clone.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, 210);
    }
  }

  window.__DD_TRIGGER_IMPACT_FRAME__ = function () {
    _impactFrameLinesUntil = performance.now() + 60;
    window._vfxNeedsClear = true;
    if (typeof window.__DD_WAKE_STAGE_RAF__ === 'function') window.__DD_WAKE_STAGE_RAF__();
  };

  function executeSingleStepAnimated(manualDecision, doneCb) {
    if (!combat || combat.status !== 'ongoing' || animBusy) { if (doneCb) doneCb(); return; }
    animBusy = true; window.__ddAnimBusy = true; const _stepSeq = (window._ddStepSeq = (window._ddStepSeq || 0) + 1); if (window._ddWalkRaf) { cancelAnimationFrame(window._ddWalkRaf); window._ddWalkRaf = 0; }
    if (window._animWatchdog) { clearTimeout(window._animWatchdog); window._animWatchdog = null; }
    window._animWatchdog = scheduleSafe(() => {
      if (!animBusy) return;
      console.warn('[DDCombat Watchdog] Force-clearing stuck animBusy lock');
      animBusy = false; window.__ddAnimBusy = false;
      const _sp = document.getElementById('actionSpotlight');
      const _cm = document.getElementById('stageCamera');
      const _fl = document.getElementById('stageFloor');
      if (_sp) _sp.classList.remove('on', 'crit-vignette', 'stress-vignette');
      if (_cm) _cm.classList.remove('action-focus', 'clash-from-hero', 'clash-from-enemy', 'clash-heavy');
      if (_fl) _fl.classList.remove('dd-clash-active'); if (window.DDRigEngine && DDRigEngine.clearClashSpotlight) DDRigEngine.clearClashSpotlight(true);
      renderDungeonAll();
      if (combat && combat.status === 'ongoing') runUntilHeroTurnAnimated();
    }, Math.max(950, Math.round(2400 / Math.max(1, speedMult))));
    [...combat.heroes, ...combat.enemies].forEach(u => {
      if (!u) return;
      u._fxHotTickHeal = 0;
      u._fxShieldAbsorb = 0;
      u._fxShieldShattered = false;
      u._trinketProcVfx = false;
    });
    const beforeSnap = snapshotUnits(combat);
    const prevLogLen = combat.log.length;
    const prevRx = combat.stats.reactionsTriggered;
    let res;
    try {
      res = DDCombat.stepNextTurn(combat, manualDecision);
    } catch (err) {
      console.error('[DDCombat stepNextTurn error]', err);
      animBusy = false; window.__ddAnimBusy = false; if (window.DDRigEngine && DDRigEngine.clearClashSpotlight) DDRigEngine.clearClashSpotlight(true);
      if (window._animWatchdog) { clearTimeout(window._animWatchdog); window._animWatchdog = null; }
      renderDungeonAll();
      if (doneCb) doneCb();
      return;
    }
    persist();
    const newLogs = combat.log.slice(prevLogLen);
    newLogs.forEach(l => addExpLog(`[R${l.round}] ${l.msg}`));

    const actor = res && res.actor;
    const usedSkill = res && res.decision && res.decision.skill;
    const vfxSpec = pickSkillVfx(actor, usedSkill);
    const hits = [], heals = [], hotTicks = [], hotApplies = [], shieldGains = [], shieldAbsorbs = [], shieldShatters = [], trinketProcs = [], stresses = [], stressHeals = [], statusQueueMap = {};
    const killedUnits = [], clearedCorpses = [], movedUnits = [];
    const pushStVfx = (uid, vn) => {
      if (!statusQueueMap[uid]) statusQueueMap[uid] = [];
      statusQueueMap[uid].push(vn);
    };

    [...combat.heroes, ...combat.enemies].forEach(u => {
      const b = beforeSnap[u.uid]; if (!b) return;
      const _hotTickAmt = u._fxHotTickHeal || 0;
      if (u.hp < b.hp) hits.push({ u, val: b.hp - u.hp });
      else if (u.hp > b.hp) {
        const _hpGain = u.hp - b.hp;
        if (_hotTickAmt > 0 && _hpGain <= _hotTickAmt + 1 && (!usedSkill || res.skipped || (usedSkill.type !== 'heal' && !(usedSkill.effects || []).some(e => e.type === 'heal')))) {
          hotTicks.push({ u, val: _hpGain });
        } else {
          heals.push({ u, val: _hpGain });
        }
      } else if (_hotTickAmt > 0) {
        hotTicks.push({ u, val: _hotTickAmt });
      }
      const _curShield = (u.tempShield || 0) + (u.shield || 0);
      const _prevShield = b.tempShield || 0;
      if (_curShield > _prevShield) shieldGains.push({ u, val: _curShield - _prevShield });
      if ((u._fxShieldAbsorb || 0) > 0) {
        if (u._fxShieldShattered || _curShield <= 0) shieldShatters.push({ u, val: u._fxShieldAbsorb });
        else shieldAbsorbs.push({ u, val: u._fxShieldAbsorb });
      } else if (_prevShield > 0 && _curShield < _prevShield) {
        if (_curShield <= 0) shieldShatters.push({ u, val: _prevShield });
        else shieldAbsorbs.push({ u, val: _prevShield - _curShield });
      }
      const _curHotCnt = Array.isArray(u.hots) ? u.hots.reduce((acc, h) => acc + (h && h.dur > 0 ? (h.stacks || 1) : 0), 0) : 0;
      if (_curHotCnt > (b.hotCount || 0)) hotApplies.push(u);
      if (u._trinketProcVfx) trinketProcs.push(u);
      if ((u.stress || 0) > b.stress) stresses.push({ u, val: (u.stress || 0) - b.stress });
      else if ((u.stress || 0) < b.stress) stressHeals.push({ u, val: b.stress - (u.stress || 0) });

      if (!b.dead && !b.isCorpse && (u.dead || u.isCorpse)) killedUnits.push(u);
      if (b.isCorpse && u.dead) clearedCorpses.push(u);
      if (!u.dead && !b.dead && u.rank !== b.rank) movedUnits.push(u);
      if (u.side === 'enemy' && u.tier === 'boss' && (u.phase || 1) > (b.phase || 1)) {
        /* big burst handled at boss phase2 block */
        u._justEnteredPhase2 = true;
      }

      // Diff all combat statuses for dedicated status burst VFX
      if (u.deathsDoor && !b.deathsDoor) { pushStVfx(u.uid, 'vfx_status_deaths_door'); const _ddEl = document.querySelector(`[data-unit-uid="${u.uid}"]`); if (window.DDEvents) DDEvents.emit('combat:deaths_door', { el: _ddEl, u }); }
      if (u.resolveState && u.resolveState.type !== b.resolveType) {
        pushStVfx(u.uid, u.resolveState.type === 'virtue' ? 'vfx_virtue' : 'vfx_affliction'); const _rsEl = document.querySelector(`[data-unit-uid="${u.uid}"]`); if (window.DDEvents) DDEvents.emit('combat:resolve', { el: _rsEl, isVirtue: u.resolveState.type === 'virtue', u });
      }
      if (u.stunned && !b.stunned) pushStVfx(u.uid, 'vfx_stun');
      if ((u.charmed || 0) > b.charmed) pushStVfx(u.uid, 'vfx_charm');
      if ((u.marked || 0) > b.marked) pushStVfx(u.uid, 'vfx_status_mark');
      if ((u.stealth || 0) > b.stealth) pushStVfx(u.uid, 'vfx_status_stealth');
      if (u.riposte && u.riposte.dur > 0 && !b.riposte) pushStVfx(u.uid, 'vfx_status_riposte');
      if ((u.guardedByUid || u.guardingUid) && !b.guarded) pushStVfx(u.uid, 'vfx_guard');

      const curDots = { burn: 0, bleed: 0, blight: 0 };
      (u.dots || []).forEach(d => { if (curDots[d.type] !== undefined) curDots[d.type] += 1; });
      const curElems = u.elements || {};
      if (curDots.burn > b.dots.burn || (curElems.burn || 0) > (b.elems.burn || 0)) pushStVfx(u.uid, 'vfx_status_burn');
      if (curDots.bleed > b.dots.bleed || (curElems.bleed || 0) > (b.elems.bleed || 0)) pushStVfx(u.uid, 'vfx_status_bleed');
      if (curDots.blight > b.dots.blight || (curElems.poison || 0) > (b.elems.poison || 0)) pushStVfx(u.uid, 'vfx_status_blight');
      if ((curElems.freeze || 0) > (b.elems.freeze || 0)) pushStVfx(u.uid, 'vfx_status_freeze');
      if ((curElems.shock || 0) > (b.elems.shock || 0)) pushStVfx(u.uid, 'vfx_status_shock');
      if ((curElems.sunder || 0) > (b.elems.sunder || 0)) pushStVfx(u.uid, 'vfx_status_sunder');
      if ((curElems.void || 0) > (b.elems.void || 0)) pushStVfx(u.uid, 'vfx_void_rift');
      if ((curElems.curse || 0) > (b.elems.curse || 0)) pushStVfx(u.uid, 'vfx_curse');

      const curPos = (u.mods || []).filter(m => m.val > 0).length;
      const curNeg = (u.mods || []).filter(m => m.val < 0).length;
      if (curPos > b.posMods) pushStVfx(u.uid, 'vfx_status_buff');
      if (curNeg > b.negMods) pushStVfx(u.uid, 'vfx_status_debuff');

      // Cleanse / Purge / De-stealth detection
      const prevDotTotal = b.dots.burn + b.dots.bleed + b.dots.blight;
      const curDotTotal = curDots.burn + curDots.bleed + curDots.blight;
      if ((prevDotTotal > curDotTotal && usedSkill && Array.isArray(usedSkill.effects) && usedSkill.effects.some(e => e.type === 'cureDots'))
          || (b.stealth > 0 && (u.stealth || 0) === 0 && usedSkill && Array.isArray(usedSkill.effects) && usedSkill.effects.some(e => e.type === 'deStealth'))
          || (b.posMods > curPos && usedSkill && Array.isArray(usedSkill.effects) && usedSkill.effects.some(e => e.type === 'purgeBuffs'))) {
        pushStVfx(u.uid, 'vfx_status_cleanse');
      }
    });

    const ALL_ACT_ANIM_CLASSES = [
      'clash-attacker', 'clash-target',
      'act-rush-hero', 'act-rush-enemy', 'act-flurry-hero', 'act-execute-hero',
      'act-throw-hero', 'act-retreat-hero', 'act-detonate-hero',
      'act-cast-hero', 'act-cast-enemy', 'act-slam-hero', 'act-slam-enemy',
      'act-ranged-hero', 'act-ranged-enemy', 'act-guard-hero', 'act-guard-enemy',
      'act-pounce-enemy', 'act-roar-enemy', 'act-boss-ult-enemy', 'act-boss-phase2',
      'act-move-fwd', 'act-move-back', 'act-move-fwd-enemy', 'act-move-back-enemy',
      'act-support', 'act-melee', 'act-ranged', 'act-cast', 'act-leap',
      'act-heavy', 'act-heal', 'act-dodge', 'act-hurt-hero', 'act-death-hero',
      'hit-recoil', 'hit-recoil-crit', 'lunge-hero', 'lunge-enemy'
    ];
    const _lMsg = (l) => (typeof l === 'string' ? l : (l && l.msg) || '');
    const resHits = Array.isArray(res && res.hits) ? res.hits : [];
    const resHitMap = (res && res.hitMap && typeof res.hitMap === 'object') ? res.hitMap : {};
    const getTargetOutcome = (uid) => (uid && resHitMap[uid]) ? resHitMap[uid] : null;
    const _hasStructuredOffensive = resHits.some(h => h && !h.support);
    const _isSkillSupportOnly = Boolean(
      usedSkill && (usedSkill.type === 'buff' || usedSkill.type === 'heal'
        || usedSkill.targetScope === 'self' || usedSkill.targetScope === 'ally' || usedSkill.targetScope === 'all_allies')
    );
    const isPureSupportOrSelf = (hits.length === 0 && !_hasStructuredOffensive) || (_isSkillSupportOnly && hits.length === 0);
    const _hasEnemyHit = hits.length > 0 || resHits.some(h => h && !h.support && h.hit === true);
    const isCrit = isPureSupportOrSelf ? false
      : (resHits.length > 0
        ? resHits.some(h => h && !h.support && h.hit === true && h.crit === true)
        : (_hasEnemyHit && newLogs.some(l => /(?:【暴击】|\[CRIT\]|💥\s*暴击|💥\s*CRIT)/.test(_lMsg(l)))));
    const isDodge = isPureSupportOrSelf ? false
      : (resHits.length > 0
        ? resHits.some(h => h && !h.support && h.dodge === true)
        : (Boolean(usedSkill && (usedSkill.dmgMax || 0) > 0) && newLogs.some(l => /(?:闪避了|被\s*\S+\s*闪避！|dodged|evaded)/i.test(_lMsg(l)))));
    const isBondAssist = _hasEnemyHit && newLogs.some(l => _lMsg(l).includes('羁绊协战') || /Bond Assist/i.test(_lMsg(l)));
    const isRiposteHit = isPureSupportOrSelf ? false
      : (resHits.length > 0
        ? resHits.some(h => h && h.riposte === true && h.hit === true)
        : (_hasEnemyHit && newLogs.some(l => /(?:【反击】|\[Riposte\]|\[Guard Riposte\]|\[援护协反\])/.test(_lMsg(l)))));
    const isHeartAttack = newLogs.some(l => _lMsg(l).includes('心脏骤停') || /Heart Attack/i.test(_lMsg(l)));
    const triggeredRx = combat.stats.reactionsTriggered > prevRx;
    const cam = document.getElementById('stageCamera');
    const spot = document.getElementById('actionSpotlight');
    const floorEl = document.getElementById('stageFloor');
    const isHeavyMoment = isCrit || triggeredRx || vfxSpec.motion === 'slam' || isHeartAttack || (actor && actor.tier === 'boss');
    const clashSideCls = (actor && actor.side === 'enemy') ? 'clash-from-enemy' : 'clash-from-hero';
    const clashTargetUids = new Set([
      ...hits.map(x => x.u.uid),
      ...heals.map(x => x.u.uid),
      ...stresses.map(x => x.u.uid),
      ...stressHeals.map(x => x.u.uid),
      ...Object.keys(statusQueueMap),
      ...(res && res.decision && res.decision.targetUid ? [res.decision.targetUid] : []),
    ]);
    let appliedActCls = '';

    const applyClashFocusClasses = (replayActorAnim) => {
      if (!actor || res.skipped) return;
      if (floorEl) floorEl.classList.add('dd-clash-active');
      const aEl = document.querySelector(`[data-unit-uid="${actor.uid}"]`);
      if (aEl) {
        aEl.classList.add('clash-attacker');
        if (appliedActCls && replayActorAnim) {
          aEl.classList.remove(...ALL_ACT_ANIM_CLASSES);
          void aEl.offsetWidth;
          aEl.classList.add(appliedActCls); if (appliedActCls === 'act-support' && window.DDEvents) DDEvents.emit('combat:support', { el: aEl, isBuff: Boolean(vfxSpec && vfxSpec.motion !== 'heal') });
          if (appliedActCls !== 'act-support' && window.DDHeroMotionVfxOverhaul) {
            if (actor.side === 'hero' && typeof window.DDHeroMotionVfxOverhaul.triggerHeroAttackMotion === 'function') {
              window.DDHeroMotionVfxOverhaul.triggerHeroAttackMotion(aEl, actor.id);
            } else if (actor.side === 'enemy' && typeof window.DDHeroMotionVfxOverhaul.triggerEnemyAttackMotion === 'function') {
              window.DDHeroMotionVfxOverhaul.triggerEnemyAttackMotion(aEl, Boolean(actor.isBoss || actor.tier === 'boss'), Boolean(vfxSpec && (vfxSpec.motion === 'slam' || vfxSpec.motion === 'boss_ult')));
            }
          }
        }
      }
      let _firstTgtEl = null; clashTargetUids.forEach(uid => { const tEl = document.querySelector(`[data-unit-uid="${uid}"]`); if (tEl) { tEl.classList.add('clash-target'); if (!_firstTgtEl) _firstTgtEl = tEl; } }); if (window.DDEvents) DDEvents.emit('combat:clash:start', { attackerEl: aEl, targetEl: _firstTgtEl });
    };

    const isMoveAct = Boolean(res && res.decision && res.decision.action === 'move');
    if (res && (res.fleeFailed || res.fled)) {
      if (actor) spawnCastTag(actor.uid, res.fled ? (isEn() ? 'Escaped!' : '逃跑成功！') : (isEn() ? 'Flee Failed!' : '逃跑失败！'), false);
      showBanner(res.fled ? (isEn() ? '🏃 Escaped from battle!' : '🏃 成功脱离战斗！') : (isEn() ? `🚫 Flee failed! Turn consumed (R${combat.round}).` : `🚫 逃跑失败！已消耗本回合（R${combat.round}）`), !res.fled);
    } else if (actor && !res.skipped && isMoveAct) {
      const delta = res.decision.delta || -1;
      const isFwd = (actor.side === 'hero' ? delta < 0 : delta < 0);
      appliedActCls = actor.side === 'enemy'
        ? (isFwd ? 'act-move-fwd-enemy' : 'act-move-back-enemy')
        : (isFwd ? 'act-move-fwd' : 'act-move-back');
      const aEl = document.querySelector(`[data-unit-uid="${actor.uid}"]`);
      if (aEl) {
        aEl.classList.remove('act-move-fwd', 'act-move-back', 'act-move-fwd-enemy', 'act-move-back-enemy');
        void aEl.offsetWidth;
        aEl.classList.add(appliedActCls);
      }
      spawnCastTag(actor.uid, delta < 0 ? (isEn() ? 'Advance' : '前进换位') : (isEn() ? 'Retreat' : '后撤换位'), actor.side === 'enemy');
    } else if (actor && !res.skipped) {
      const sideKey = actor.side === 'hero' ? 'hero' : 'enemy';
      appliedActCls = (vfxSpec.motion === 'support' || vfxSpec.motion === 'heal') ? 'act-support'
        : (vfxSpec.motion === 'boss_ult' ? 'act-boss-ult-enemy'
        : (vfxSpec.motion === 'flurry' && sideKey === 'hero' ? 'act-flurry-hero'
        : (vfxSpec.motion === 'execute' && sideKey === 'hero' ? 'act-execute-hero'
        : (vfxSpec.motion === 'throw' && sideKey === 'hero' ? 'act-throw-hero'
        : (vfxSpec.motion === 'retreat' && sideKey === 'hero' ? 'act-retreat-hero'
        : (vfxSpec.motion === 'detonate' && sideKey === 'hero' ? 'act-detonate-hero'
        : (vfxSpec.motion === 'pounce' ? (sideKey === 'enemy' ? 'act-pounce-enemy' : 'act-rush-hero')
        : (vfxSpec.motion === 'roar' ? (sideKey === 'enemy' ? 'act-roar-enemy' : 'act-cast-hero')
        : (vfxSpec.motion === 'guard' ? (sideKey === 'hero' ? 'act-guard-hero' : 'act-guard-enemy')
        : (vfxSpec.motion === 'ranged' ? `act-ranged-${sideKey}`
        : (vfxSpec.motion === 'slam' ? `act-slam-${sideKey}`
        : (vfxSpec.motion === 'cast' ? `act-cast-${sideKey}` : `act-rush-${sideKey}`))))))))))));
      spot.classList.add('on');
      if (isCrit || isHeartAttack) spot.classList.add('crit-vignette');
      else if (stresses.length > 0 && hits.length === 0) spot.classList.add('stress-vignette');
      cam.classList.add('action-focus', clashSideCls);
      if (isHeavyMoment) cam.classList.add('clash-heavy');
      applyClashFocusClasses(true);
      if (usedSkill) {
        spawnCastTag(actor.uid, isEn() ? (usedSkill.en_name || usedSkill.en || usedSkill.nameEn || usedSkill.name) : usedSkill.name, actor.side === 'enemy');
      }
      if (vfxSpec.motion === 'rush' || vfxSpec.motion === 'flurry' || vfxSpec.motion === 'execute') {
        const _atkGhostEl = document.querySelector(`[data-unit-uid="${actor.uid}"]`);
        if (_atkGhostEl) spawnSpeedAfterimage(_atkGhostEl, actor.side === 'enemy');
      }
      if (vfxSpec.ranged && hits.length > 0) {
        hits.forEach(({ u }) => {
          spawnProjectileVfx(actor.uid, u.uid, vfxSpec.vfx, vfxSpec.elem);
          if (vfxSpec.elem === 'shock' || vfxSpec.elem === 'lightning') spawnForkedLightning(actor.uid, u.uid, '#38bdf8');
        });
      } else if (hits.length > 0 && (vfxSpec.motion === 'rush' || vfxSpec.motion === 'slam' || vfxSpec.motion === 'flurry' || vfxSpec.motion === 'execute')) {
        hits.forEach(({ u }) => {
          spawnSlashRibbon(u.uid, vfxSpec.elem, actor.side === 'enemy');
          if (vfxSpec.elem === 'shock' || vfxSpec.elem === 'lightning') spawnForkedLightning(actor.uid, u.uid, '#38bdf8');
        });
      } else if (vfxSpec.vfx === 'vfx_boss_skill_domain' && actor.side === 'enemy') {
        spawnVfxBurst(actor.uid, vfxSpec.vfx, true);
        if (vfxSpec.bossRegion) spawnCanvasElementVfx(actor.uid, vfxSpec.elem || 'buff', true, false, null, vfxSpec.bossRegion);
      } else if ((vfxSpec.motion === 'support' || vfxSpec.motion === 'guard') && hits.length === 0) {
        spawnVfxBurst(actor.uid, vfxSpec.vfx, 'status-burst');
        if (vfxSpec.heroId || vfxSpec.bossRegion) spawnCanvasElementVfx(actor.uid, vfxSpec.elem || 'buff', false, false, vfxSpec.heroId || null, vfxSpec.bossRegion || null);
      }
    }

    scheduleSafe(() => { try {
      if (!combat || window._ddStepSeq !== _stepSeq) return;
      const _hasNoCorpseKill = killedUnits.some(u => u && u.dead && !u.isCorpse);
      if (!_hasNoCorpseKill) {
        renderStageUnitsOnly();
        applyClashFocusClasses(false);
      } else {
        killedUnits.forEach(u => {
          const del = document.querySelector(`[data-unit-uid="${u.uid}"]`);
          if (del) {
            if (u.side === 'hero') del.classList.add('act-death-hero');
            else { del.style.transition = 'opacity 0.24s ease, transform 0.24s ease'; del.style.opacity = '0.25'; del.style.transform = 'scale(0.86)'; }
          }
        });
        scheduleSafe(() => { if (!animBusy || !combat || window._ddStepSeq !== _stepSeq) return; if (combat.status !== 'ongoing') { const _ef = document.getElementById('enemyFormation'), _bw = document.getElementById('bossHpBarWrap'); if (_ef) _ef.innerHTML = ''; if (_bw) _bw.classList.add('hidden'); return; } renderStageUnitsOnly(); applyClashFocusClasses(false); }, Math.round(440 / speedMult));
      }
      if (isHeavyMoment) {
        cam.classList.remove('shake');
        void cam.offsetWidth;
        cam.classList.add('shake');
        scheduleSafe(() => { cam.classList.remove('shake'); cam.style.transform = ''; }, Math.round(350 / speedMult));
      }
      if (isHeartAttack) showBanner(isEn() ? '💔 HEART ATTACK!' : '💔 心脏骤停！精神彻底崩溃！', true);
      else if (triggeredRx) showBanner(isEn() ? 'Elemental Resonance!' : '元素共鸣反应爆发！');
      else if (isCrit && actor && actor.side === 'hero') showBanner(isEn() ? '💥 CRITICAL HIT!' : '💥 致命一击！');
      else if (actor && actor.side === 'enemy' && actor.tier === 'boss' && usedSkill) {
        showBanner(isEn() ? `${actor.en_name || actor.zh_name} · ${usedSkill.en_name || usedSkill.nameEn || usedSkill.name}!` : `${actor.zh_name} · ${usedSkill.name}！`, true);
      }

      if (triggeredRx || isCrit || isHeartAttack || (stresses.length > 0 && hits.length === 0)) {
        const stageEl = document.getElementById('stageViewport');
        const flashEl = document.getElementById('combatFlashOverlay');
        if (stageEl && isCrit) { stageEl.classList.add('crit-zoom'); scheduleSafe(() => stageEl.classList.remove('crit-zoom'), Math.round(240 / speedMult)); }
        if (flashEl) {
          flashEl.className = triggeredRx ? 'flash-rx' : ((isCrit || isHeartAttack) ? 'flash-crit' : 'flash-stress');
          scheduleSafe(() => { flashEl.className = ''; }, Math.round(230 / speedMult));
        }
      }

      hits.forEach(({ u, val }) => {
        const el = document.querySelector(`[data-unit-uid="${u.uid}"]`), _hRect = el && el.isConnected && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (!_hRect || _hRect.width < 4 || _hRect.height < 4) return;
        const _tOut = getTargetOutcome(u.uid);
        const targetIsCrit = _tOut ? Boolean(_tOut.hit && !_tOut.support && _tOut.crit) : Boolean(isCrit && hits.length === 1);
        const targetIsRiposte = _tOut ? Boolean(_tOut.riposte && _tOut.hit) : Boolean(isRiposteHit && actor && u.uid === actor.uid);
        const recCls = targetIsCrit ? 'hit-recoil-crit' : 'hit-recoil';
        if (el && !u.dead && !u.isCorpse) {
          el.classList.remove('hit-recoil', 'hit-recoil-crit', 'act-hurt-hero');
          void el.offsetWidth;
          el.classList.add(recCls); if (window.DDEvents) { const _blk = Boolean((u.shield && u.shield > 0) || u.guardBy || u.guardedBy || (u.buffs && u.buffs.some(b => b && (b.type === 'prot' || b.type === 'guard' || b.type === 'shield')))); DDEvents.emit('combat:hit', { el, isCrit: targetIsCrit, isHeavy: !!(vfxSpec.motion === 'slam' || vfxSpec.isBossVfx), u, unit: u, blocked: _blk }); if (_blk && !targetIsCrit) DDEvents.emit('combat:block', { el, u, unit: u }); }
          if (u.side === 'hero') {
            el.classList.add('act-hurt-hero');
            scheduleSafe(() => el.classList.remove('act-hurt-hero'), Math.round(500 / speedMult));
          }
        }
        const isDotOnly = (!usedSkill || res.skipped) && actor && u.uid === actor.uid;
        if (isDotOnly) {
          const dotVfx = (u.dots && u.dots.some(d => d.type === 'burn')) ? 'vfx_status_burn'
            : ((u.dots && u.dots.some(d => d.type === 'bleed')) ? 'vfx_status_bleed' : 'vfx_status_blight');
          spawnVfxBurst(u.uid, dotVfx, 'status-burst');
        } else {
          const hitVfx = targetIsRiposte ? 'vfx_riposte_slash' : vfxSpec.vfx;
          spawnVfxBurst(u.uid, hitVfx, targetIsCrit || vfxSpec.motion === 'slam' || vfxSpec.isBossVfx);
          if (targetIsCrit) scheduleSafe(() => spawnVfxBurst(u.uid, 'vfx_crit_burst', 'crit-overlay'), Math.round(50 / speedMult));
          if (isBondAssist && actor && u.side !== actor.side) scheduleSafe(() => spawnVfxBurst(u.uid, 'vfx_bond_assist', 'status-burst'), Math.round(70 / speedMult));
        }
        spawnCanvasElementVfx(u.uid, vfxSpec.elem || (usedSkill && usedSkill.element), targetIsCrit || !!vfxSpec.isBossVfx, triggeredRx, vfxSpec.heroId || (actor && actor.side === 'hero' ? actor.id : null), vfxSpec.bossRegion || null);
        if (triggeredRx) spawnVfxBurst(u.uid, (window.DDVfxPerfGuard && DDVfxPerfGuard.resolveDetonateVfx) ? DDVfxPerfGuard.resolveDetonateVfx(vfxSpec.elem || (usedSkill && usedSkill.element)) : 'vfx_reaction', true);
        spawnCallout(u.uid, (targetIsCrit ? (isEn() ? 'CRIT! -' : '暴击! -') : '-') + val, targetIsCrit ? 'crit' : 'dmg'); try { const _huEl = document.querySelector(`[data-unit-uid="${u.uid}"]`); if (_huEl) { _huEl.classList.remove('dd-hit-flash'); void _huEl.offsetWidth; _huEl.classList.add('dd-hit-flash'); } if (targetIsCrit || val >= 20) { const _scEl = document.getElementById('stageCamera'); if (_scEl) { _scEl.classList.remove('dd-stage-shake'); void _scEl.offsetWidth; _scEl.classList.add('dd-stage-shake'); } } } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (triggeredRx && u._rxJustTriggered) { u._rxJustTriggered = false; const _rxLbl = u.lastReactionName ? ('⚡ ' + u.lastReactionName) : (isEn() ? '⚡ REACTION!' : '⚡ 元素反应!'); spawnCallout(u.uid, _rxLbl, 'rx'); }
      });

      killedUnits.forEach(u => { const _kEl = document.querySelector(`[data-unit-uid="${u.uid}"]`); if (window.DDEvents && _kEl) DDEvents.emit('combat:kill', { el: _kEl, u }); scheduleSafe(() => spawnVfxBurst(u.uid, 'vfx_execute', true), Math.round(65 / speedMult)); });
      clearedCorpses.forEach(u => spawnVfxBurst(u.uid, 'vfx_corpse_clear', false));
      combat.enemies.forEach(e => {
        if (e._justEnteredPhase2) {
          delete e._justEnteredPhase2;
          const bEl = document.querySelector(`[data-unit-uid="${e.uid}"]`);
          if (bEl) { bEl.classList.remove('act-boss-phase2'); void bEl.offsetWidth; bEl.classList.add('act-boss-phase2'); if (window.DDEvents) DDEvents.emit('combat:boss_phase2', { el: bEl, e }); }
          spawnVfxBurst(e.uid, 'vfx_boss_phase2_enrage', true);
          spawnCanvasElementVfx(e.uid, 'burn', true, true, null, e.region || null);
          showBanner(isEn() ? `[Boss Phase 2 Enrage] ${e.en_name || e.zh_name} unleashes Abyssal Might!` : `【首领狂暴二阶段】${e.zh_name} 觉醒释放深渊威压！`, true);
        }
      });
      movedUnits.forEach(u => {
        const b = beforeSnap[u.uid], mEl = document.querySelector(`[data-unit-uid="${u.uid}"]`);
        if (mEl && b) {
          const movedFwd = u.rank < b.rank, mCls = u.side === 'enemy' ? (movedFwd ? 'act-move-fwd-enemy' : 'act-move-back-enemy') : (movedFwd ? 'act-move-fwd' : 'act-move-back');
          mEl.classList.remove('act-move-fwd', 'act-move-back', 'act-move-fwd-enemy', 'act-move-back-enemy'); void mEl.offsetWidth; mEl.classList.add(mCls);
          if (window.DDEvents) DDEvents.emit('combat:unit_displaced', { el: mEl, targetUid: u.uid, fromRank: b.rank, toRank: u.rank });
          scheduleSafe(() => { const curEl = document.querySelector(`[data-unit-uid="${u.uid}"]`) || mEl; if (!curEl) return; curEl.classList.remove('act-move-fwd','act-move-back','act-move-fwd-enemy','act-move-back-enemy','walking-fwd','walking-back'); const _sf = document.getElementById('stageFloor'); if (_sf && combat && combat.status === 'ongoing') _sf.classList.remove('walking-fwd','walking-back'); if (curEl.style) { curEl.style.transform=''; curEl.style.left=''; curEl.style.top=''; curEl.style.transition=''; } if (window.DDPuppetJuice && window.DDPuppetJuice.resetUnitDrift) window.DDPuppetJuice.resetUnitDrift(curEl); if (typeof invalidateStageRectSnap === 'function') invalidateStageRectSnap(); }, Math.round(360 / Math.max(1, speedMult)));
        }
        if (!isMoveAct) pushStVfx(u.uid, 'vfx_push_pull');
      });

      const _hasTrinketHealLog = newLogs.some(l => /(?:瓷器重铸|暴击虹吸|吸血|饰品|套装|porcelainReforge|crit_siphon|vamp_drain|Lifesteal|Trinket)/i.test(_lMsg(l)));
      heals.forEach(({ u, val }) => {
        const _hOut = getTargetOutcome(u.uid);
        const _isCritHeal = Boolean(_hOut && _hOut.critHeal);
        spawnVfxBurst(u.uid, vfxSpec.vfx === 'vfx_hero_coral_aria' ? 'vfx_conch' : 'vfx_heal', _isCritHeal);
        spawnGothicSupportVfx(u.uid, _isCritHeal ? 'crit_heal' : 'heal');
        if (_hasTrinketHealLog || u._trinketProcVfx) spawnGothicSupportVfx(u.uid, 'trinket_proc');
        const _hlEl = document.querySelector(`[data-unit-uid="${u.uid}"]`);
        if (_hlEl) {
          _hlEl.classList.remove('dd-heal-pulse');
          void _hlEl.offsetWidth;
          _hlEl.classList.add('dd-heal-pulse');
          scheduleSafe(() => _hlEl.classList.remove('dd-heal-pulse'), Math.round(360 / speedMult));
        }
        spawnCallout(u.uid, (_isCritHeal ? (isEn() ? '✨ CRIT HEAL! +' : '✨ 暴击治疗! +') : '+') + val, _isCritHeal ? 'crit-heal' : 'heal');
      });

      hotApplies.forEach(u => {
        spawnGothicSupportVfx(u.uid, 'hot_apply');
      });

      hotTicks.forEach(({ u, val }) => {
        spawnGothicSupportVfx(u.uid, 'hot_tick');
        spawnCallout(u.uid, '+' + val, 'heal');
      });

      shieldGains.forEach(({ u, val }) => {
        spawnGothicSupportVfx(u.uid, 'shield_gain');
        if (_hasTrinketHealLog || u._trinketProcVfx) spawnGothicSupportVfx(u.uid, 'trinket_proc');
        spawnCallout(u.uid, (isEn() ? '🛡️ SHIELD +' : '🛡️ 护盾 +') + val, 'shield');
      });

      shieldAbsorbs.forEach(({ u }) => {
        spawnGothicSupportVfx(u.uid, 'shield_absorb');
      });

      shieldShatters.forEach(({ u }) => {
        spawnGothicSupportVfx(u.uid, 'shield_shatter');
      });

      trinketProcs.forEach(u => {
        if (!heals.some(h => h.u.uid === u.uid) && !shieldGains.some(s => s.u.uid === u.uid)) {
          spawnGothicSupportVfx(u.uid, 'trinket_proc');
        }
      });

      stressHeals.forEach(({ u, val }) => {
        spawnVfxBurst(u.uid, vfxSpec.vfx === 'vfx_hero_coral_aria' ? 'vfx_conch' : 'vfx_status_stress_heal', 'status-burst');
        spawnCallout(u.uid, (isEn() ? 'Stress -' : '压力 -') + val, 'heal');
      });

      stresses.forEach(({ u, val }) => {
        if (vfxSpec.isBossVfx && hits.length === 0) {
          spawnVfxBurst(u.uid, vfxSpec.vfx, true);
          spawnCanvasElementVfx(u.uid, vfxSpec.elem || 'curse', true, false, null, vfxSpec.bossRegion || null);
        }
        spawnVfxBurst(u.uid, isHeartAttack ? 'vfx_status_heart_attack' : (val >= 15 ? 'vfx_affliction' : 'vfx_curse'), isHeartAttack);
        spawnCallout(u.uid, (isEn() ? 'Stress +' : '压力 +') + val, 'stress');
      });

      Object.keys(statusQueueMap).forEach(uid => {
        const alreadyHit = hits.some(h => h.u.uid === uid);
        spawnStatusVfxQueue(uid, statusQueueMap[uid], alreadyHit ? 105 : 0);
      });

      const dodgedUids = (!isPureSupportOrSelf && isDodge)
        ? (resHits.length > 0
          ? resHits.filter(h => h && !h.support && h.dodge === true && h.targetUid).map(h => h.targetUid)
          : ((res && res.decision && res.decision.targetUid && res.decision.targetUid !== (actor && actor.uid)) ? [res.decision.targetUid] : []))
        : [];
      if (dodgedUids.length > 0 && actor && !res.skipped) {
        dodgedUids.forEach((dUid, dIdx) => {
          const tEl = document.querySelector(`[data-unit-uid="${dUid}"]`);
          if (tEl) { tEl.classList.add('act-dodge'); if (dIdx === 0 && window.DDEvents) DDEvents.emit('combat:dodge', { el: tEl }); }
          spawnVfxBurst(dUid, 'vfx_status_dodge', 'status-burst');
          spawnCallout(dUid, isEn() ? 'DODGE!' : '闪避！', 'dodge');
        });
      } else if (hits.length === 0 && heals.length === 0 && stresses.length === 0 && actor && !res.skipped && vfxSpec.motion === 'support') {
        spawnVfxBurst(actor.uid, vfxSpec.vfx, false);
      }
    } catch (_e) { console.error('[DDCombat Impact]', _e); animBusy = false; window.__ddAnimBusy = false; if (floorEl) floorEl.classList.remove('dd-clash-active'); if (window.DDRigEngine && DDRigEngine.clearClashSpotlight) DDRigEngine.clearClashSpotlight(true); } }, Math.round(245 / speedMult));

    const finishDelay = isHeavyMoment ? 760 : 640;
    scheduleSafe(() => { try { if (window._ddStepSeq !== _stepSeq) return;
      spot.classList.remove('on', 'crit-vignette', 'stress-vignette');
      cam.classList.remove('action-focus', 'clash-from-hero', 'clash-from-enemy', 'clash-heavy');
      if (window.DDEvents) DDEvents.emit('combat:clash:end', {}); if (floorEl) {
        floorEl.classList.remove('dd-clash-active');
        floorEl.querySelectorAll('.dd-unit').forEach(u => u.classList.remove(...ALL_ACT_ANIM_CLASSES));
      }
      animBusy = false; window.__ddAnimBusy = false;
      if (window._animWatchdog) { clearTimeout(window._animWatchdog); window._animWatchdog = null; }
      if (combat && combat.status !== 'ongoing') { const _ef = document.getElementById('enemyFormation'), _bw = document.getElementById('bossHpBarWrap'); if (_ef) _ef.innerHTML = ''; if (_bw) _bw.classList.add('hidden'); if (!combat._settled) handleCombatFinished(); }
      renderDungeonAll();
      if (combat && combat.status === 'victory' && autoMode) {
        scheduleSafe(scheduleAutoExploreStep, Math.round(320 / speedMult));
      } else if (combat && combat.status === 'defeat' && !document.getElementById('btnDefeatReturn')) {
        renderStageUnitsOnly();
      }
      if (doneCb) doneCb();
    } catch (_e) { console.error('[DDCombat Finish]', _e); } finally { animBusy = false; window.__ddAnimBusy = false; if (window._animWatchdog) { clearTimeout(window._animWatchdog); window._animWatchdog = null; } if (floorEl) floorEl.classList.remove('dd-clash-active'); if (window.DDRigEngine && DDRigEngine.clearClashSpotlight) DDRigEngine.clearClashSpotlight(true); } }, Math.round(finishDelay / speedMult));
  }

  function runUntilHeroTurnAnimated() {
    if (!combat || animBusy) return;
    if (combat.status !== 'ongoing') { if (!combat._settled) handleCombatFinished(); renderDungeonAll(); if (combat && combat.status === 'defeat' && !document.getElementById('btnDefeatReturn')) renderStageUnitsOnly(); return; }
    let guard = 0;
    while (combat.status === 'ongoing' && guard < 40) {
      if (combat.turnQueue.length === 0) { DDCombat.startNextRound(combat); guard++; continue; }
      const nextTok = combat.turnQueue[0];
      const nextActor = combat.heroes.find(h => h.uid === nextTok.uid) || combat.enemies.find(e => e.uid === nextTok.uid);
      if (!nextActor || nextActor.dead || nextActor.isCorpse) { combat.turnQueue.shift(); guard++; continue; }
      if (nextActor.side === 'hero' && !autoMode) {
        combat.currentTurn = nextTok;
        inspectHeroUid = nextActor.uid;
        renderDungeonAll();
        return;
      }
      if (autoMode) { selectedSkillId = null; armedAoeSkillId = null; } executeSingleStepAnimated(null, () => {
        if (combat && combat.status === 'ongoing') scheduleSafe(() => runUntilHeroTurnAnimated(), Math.round(110 / speedMult));
      });
      return;
    }
    if (combat && combat.status !== 'ongoing') { handleCombatFinished(); renderDungeonAll(); }
  }

  let autoExploreTimer = null;
  function scheduleAutoExploreStep() {
    if (autoExploreTimer) { clearTimeout(autoExploreTimer); autoExploreTimer = null; }
    if (!autoMode || !G.exp || document.getElementById('dungeonView').classList.contains('hidden')) return;
    if (window._pendingCombatStart) { autoExploreTimer = scheduleSafe(scheduleAutoExploreStep, 220); return; }
    if (combat && combat.status === 'ongoing') {
      if (typeof window._ddClearSettlementOverlay === 'function') window._ddClearSettlementOverlay(); if (animBusy) { autoExploreTimer = scheduleSafe(scheduleAutoExploreStep, 240); return; } runUntilHeroTurnAnimated(); return; }
    if (combat && combat.status === 'victory') {
      const closeBtn = document.getElementById('btnCloseVictory');
      if (closeBtn) { closeBtn.click(); }
      autoExploreTimer = scheduleSafe(scheduleAutoExploreStep, Math.round(450 / speedMult));
      return;
    }
    if (combat && combat.status === 'defeat') {
      autoMode = false;
      const _abD = document.getElementById('btnAutoToggle');
      if (_abD) { _abD.classList.remove('active'); _abD.textContent = I18N[G.lang || 'zh'].autoOff; }
      if (!combat._settled) handleCombatFinished();
      if (!document.getElementById('btnDefeatReturn')) renderStageUnitsOnly();
      return;
    }
    autoExploreTimer = scheduleSafe(() => {
      if (!autoMode || !G.exp || combat) return;
      const map = G.exp.map;
      // Auto supply maintenance (torch / food / stress)
      if ((G.exp.torch || 0) < 60 && (G.exp.supplies.torch || 0) > 0) {
        useSupply('torch'); scheduleAutoExploreStep(); return;
      }
      const partyHeroes = G.partyUids.map(uid => G.roster.find(x => x.uid === uid)).filter(Boolean);
      const lowHpHero = partyHeroes.slice().sort((a, b) => (a.hp / getHeroMaxHp(a)) - (b.hp / getHeroMaxHp(b)))[0];
      const lowHpRatio = lowHpHero ? (lowHpHero.hp / getHeroMaxHp(lowHpHero)) : 1;
      const foodStock = G.exp.supplies.food || 0;
      if (lowHpHero && ((lowHpRatio < 0.35 && foodStock > 0) || (lowHpRatio < 0.65 && foodStock > 4))) {
        useSupply('food', lowHpHero.uid); scheduleAutoExploreStep(); return;
      }
      const highStressHero = partyHeroes.slice().sort((a, b) => (b.stress || 0) - (a.stress || 0))[0];
      if (highStressHero && (highStressHero.stress || 0) >= 65) {
        if ((G.exp.supplies.herbs || 0) > 0) { useSupply('herbs'); scheduleAutoExploreStep(); return; }
        if ((G.exp.supplies.holywater || 0) > 0) { useSupply('holywater', highStressHero.uid); scheduleAutoExploreStep(); return; }
      }
      // Auto-camp smart priority: watch -> cureDisease -> heal -> stress -> buff
      if (G.exp.activeCamp) {
        const ac = G.exp.activeCamp;
        const _btns = [...document.querySelectorAll('#enemyFormation [data-camp-sk]:not([disabled])')];
        if (_btns.length && window.DDSystems) {
          const _needHeal = G.partyUids.some(u => { const hh = G.roster.find(x => x.uid === u); return hh && (hh.hp < getHeroMaxHp(hh) * 0.78 || hh.injured); });
          const _needStress = G.partyUids.some(u => { const hh = G.roster.find(x => x.uid === u); return hh && (hh.stress || 0) > 35; });
          const _needCure = G.partyUids.some(u => { const hh = G.roster.find(x => x.uid === u); return hh && (hh.diseases || []).length > 0; });
          const _score = btn => {
            const sk = DDSystems.DD_CAMP_SKILLS.find(x => x.id === btn.dataset.campSk);
            if (!sk) return 0;
            if (sk.preventAmbush && !ac.guarded) return 100;
            if (sk.cureDisease && _needCure) return 85;
            if ((sk.healPct || sk.cureInjury) && _needHeal) return 75;
            if (sk.stressHeal && _needStress) return 65;
            if (sk.buff) return 50;
            return 20;
          };
          _btns.sort((a, b) => _score(b) - _score(a));
          _btns[0].click();
          scheduleAutoExploreStep();
          return;
        }
        const endBtn = document.getElementById('btnFinishCamp');
        if (endBtn) { endBtn.click(); if (!combat && !window._pendingCombatStart) scheduleAutoExploreStep(); return; }
        return;
      }
      if (map.inRoom) {
        const room = map.rooms[map.roomId];
        // Pause cleanly at Peddler / Staircase so player can shop or descend deliberately
        if (room && (room.type === 'peddler' || room.type === 'stairs') && !room._autoPaused) {
          room._autoPaused = true;
          autoMode = false; { const _ab = document.getElementById('btnAutoToggle'); if (_ab) { _ab.classList.remove('active'); _ab.setAttribute('aria-pressed', 'false'); _ab.textContent = I18N[G.lang || 'zh'].autoOff; } }
          document.getElementById('btnAutoToggle').textContent = T().autoOff;
          showBanner(isEn() ? (room.type === 'peddler' ? 'Reached Dungeon Peddler — Auto paused for shopping!' : 'Reached Deep Stairs — Auto paused to prepare for descent!') : (room.type === 'peddler' ? '抵达地牢游商，托管已暂停供您选购！' : '抵达深层阶梯，托管已暂停供您整备下层！'));
          return;
        }
        // Auto-interact with chest / shrine / curio in current room
        const propBtn = document.querySelector('#enemyFormation .prop-actions button');
        const needCamp = G.partyUids.some(uid => { const hh = G.roster.find(x => x.uid === uid); return hh && (hh.hp < getHeroMaxHp(hh) * 0.68 || (hh.stress || 0) > 55); });
        if (room && room.type !== 'peddler' && room.type !== 'stairs' && propBtn && !propBtn.hasAttribute('data-enter-room') && !propBtn.id.includes('Equip') && (!propBtn.id.includes('Camp') || needCamp)) {
          propBtn.click();
          scheduleAutoExploreStep();
          return;
        }
        // BFS shortest path to nearest unvisited non-boss room, else boss room
        function findNextRoomStep(startId) {
          const wantBossOnly = !map.rooms.some(r => r.type !== 'boss' && !r.visited);
          const q = [[startId, null]];
          const seen = new Set([startId]);
          while (q.length) {
            const [cur, firstStep] = q.shift();
            const rObj = map.rooms[cur];
            if (cur !== startId && !rObj.visited && (wantBossOnly || rObj.type !== 'boss')) {
              return firstStep;
            }
            for (const lk of getAdjacentLinks(map, cur)) {
              if (!seen.has(lk.targetRoomId)) {
                seen.add(lk.targetRoomId);
                q.push([lk.targetRoomId, firstStep === null ? lk.targetRoomId : firstStep]);
              }
            }
          }
          // All rooms visited: navigate toward stairs if present, else stop cleanly
          const stairsRoom = map.rooms.find(r => r.type === 'stairs');
          if (stairsRoom && stairsRoom.id !== startId) {
            const sq = [[startId, null]];
            const sseen = new Set([startId]);
            while (sq.length) {
              const [cur, fs] = sq.shift();
              if (cur === stairsRoom.id) return fs;
              for (const lk of getAdjacentLinks(map, cur)) {
                if (!sseen.has(lk.targetRoomId)) {
                  sseen.add(lk.targetRoomId);
                  sq.push([lk.targetRoomId, fs === null ? lk.targetRoomId : fs]);
                }
              }
            }
          }
          return null;
        }
        const nextRoomId = findNextRoomStep(map.roomId);
        if (nextRoomId !== null && nextRoomId !== undefined) {
          enterCorridorTo(nextRoomId);
          scheduleAutoExploreStep();
        } else {
          autoMode = false;
          const _ab = document.getElementById('btnAutoToggle');
          if (_ab) { _ab.classList.remove('active'); _ab.setAttribute('aria-pressed', 'false'); _ab.textContent = T().autoOff; }
          showBanner(isEn() ? '🧭 Floor fully explored! Auto-explore paused.' : '🧭 本层房间已全部探索完毕，托管已暂停！');
        }
      } else {
        // In corridor: single-source-of-truth blocker handling FIRST (obstacle / battle / trap)
        const blk = getActiveCorridorBlocker(G.exp);
        if (blk && blk.kind === 'obstacle') {
          clearCurrentObstacle((G.exp.supplies.shovel || 0) > 0);
          if (!combat && !window._pendingCombatStart) scheduleAutoExploreStep();
          return;
        }
        if (blk && blk.kind === 'battle') {
          const bTile = blk.tile;
          window._pendingCombatStart = true;
          scheduleSafe(() => { window._pendingCombatStart = false; startStageCombat('normal', () => { bTile.resolved = true; }); }, 180);
          return;
        }
        // Only use matched curio supply, else touch/disarm/clear primary button
        const curioSupBtn = document.querySelector('#enemyFormation [data-curio-sup][data-curio-match="1"]');
        const curioSkipBtn = document.querySelector('#enemyFormation #btnCurioSkip');
        const _unsafeParty = G.partyUids.some(u => { const hh = G.roster.find(x => x.uid === u); return hh && (hh.hp < getHeroMaxHp(hh) * 0.55 || (hh.stress || 0) > 70); });
        const propBtn = curioSupBtn || (_unsafeParty && curioSkipBtn ? curioSkipBtn : document.querySelector('#enemyFormation #btnCurioTouch, #enemyFormation .prop-actions button:not([data-curio-sup])'));
        if (propBtn) { propBtn.click(); if (!combat && !window._pendingCombatStart) scheduleAutoExploreStep(); return; }
        walkForward();
        scheduleAutoExploreStep();
      }
    }, Math.round(520 / speedMult));
  }

  function addPendingLoot(gold, ore, itemId) {
    if (!G.exp) return;
    if (typeof G.exp.pendingGold !== 'number') G.exp.pendingGold = 0;
    if (typeof G.exp.pendingOre !== 'number') G.exp.pendingOre = 0;
    if (!Array.isArray(G.exp.pendingItems)) G.exp.pendingItems = [];
    if (typeof G.exp.creditedGold !== 'number') G.exp.creditedGold = 0;
    if (typeof G.exp.creditedOre !== 'number') G.exp.creditedOre = 0;
    if (!Array.isArray(G.exp.creditedItems)) G.exp.creditedItems = [];
    const _lm = getModSettings().lootMul || 1;
    const _sg = gold ? Math.max(1, Math.round(gold * _lm)) : 0;
    const _so = ore  ? Math.max(1, Math.round(ore * _lm)) : 0;
    // Real-time crediting: gold, ore & gear enter G.gold / G.forgeOre / G.vault immediately (zero double-credit on settlement)
    if (_sg) {
      G.gold = (G.gold || 0) + _sg;
      G.exp.creditedGold += _sg;
      G.exp.pendingGold += _sg;
      G.exp.lootGold = (G.exp.lootGold || 0) + _sg;
    }
    if (_so) {
      G.forgeOre = (G.forgeOre || 0) + _so;
      G.exp.creditedOre += _so;
      G.exp.pendingOre += _so;
      G.exp.lootOre = (G.exp.lootOre || 0) + _so;
    }
    if (itemId) {
      G.vault.push(itemId);
      G.exp.creditedItems.push(itemId);
      G.exp.pendingItems.push(itemId);
      G.exp.lootItems.push(itemId);
      const _instObj = DD_EQUIP_BY_ID[itemId];
      if (_instObj && _instObj.isInstance) {
        if (!Array.isArray(G.craftedItems)) G.craftedItems = [];
        if (!G.craftedItems.some(c => c && c.id === _instObj.id)) G.craftedItems.push(_instObj);
      }
    }
    if (typeof updateHamletHud === 'function') {
      try { updateHamletHud(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
  }
  function advanceWeekAndRecoverResting() {
    G.week = (G.week || 1) + 1;
    G.torches = Math.min(24, (G.torches || 0) + 4);
    G.stagecoach = rollStagecoachBatch(5);
    const restedNames = [];
    if (Array.isArray(G.restingUids) && G.restingUids.length) {
      G.restingUids.forEach(uid => {
        const h = G.roster.find(x => x.uid === uid);
        if (!h) return;
        h.injured = false;
        h.hp = getHeroMaxHp(h);
        h.stress = Math.max(0, (h.stress || 0) - 80);
        if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') h.resolveState = null;
        h.diseases = [];
        restedNames.push(isEn() ? (h.en_name || h.zh_name) : h.zh_name);
      });
      G.restingUids = [];
    }
    return restedNames;
  }

  function settleExpeditionLoot(ratio, reasonLabel) {
    if (!G.exp || G.exp._settled) return;
    G.exp._settled = true; if (ratio >= 1 && typeof playTaskCompleteSfx === 'function') playTaskCompleteSfx(getModSettings().sfxMuted); if (window.DDChangelogFunnel && typeof window.DDChangelogFunnel.recordEvent === 'function') window.DDChangelogFunnel.recordEvent('expedition_settled');
    const _abyssLootMul = (window.DDAbyssPrestige && typeof window.DDAbyssPrestige.computeCombatBonuses === 'function') ? window.DDAbyssPrestige.computeCombatBonuses(G).lootMul : 1.0; const _rfMul = ((G.exp.dailySeed && G.exp.dailySeed.mutator && G.exp.dailySeed.mutator.id === 'relic_feast') ? 1.45 : 1.0) * _abyssLootMul;
    const _bb = (ratio >= 1 && G.activeBountyId && window.DDRetention) ? window.DDRetention.computeBountyRewardBonus(G.activeBountyId, G.exp.pendingGold || 0, G.exp.pendingOre || 0, G.exp.pendingHeirlooms || 0) : { goldAdd: 0, oreAdd: 0, hlAdd: 0 }; const _clearStipend = (ratio >= 1 && (G.exp.battlesWon || 0) >= 1) ? (G.exp.diffId === 'darkest' ? 340 : (G.exp.diffId === 'champion' ? 260 : (G.exp.diffId === 'veteran' ? 260 : 160))) : 0; const _clearOreStipend = (ratio >= 1 && (G.exp.battlesWon || 0) >= 1) ? (G.exp.diffId === 'darkest' ? 12 : (G.exp.diffId === 'champion' ? 10 : (G.exp.diffId === 'veteran' ? 12 : 6))) : 0;
    const g = Math.round((G.exp.pendingGold || 0) * ratio * _rfMul) + _bb.goldAdd + _clearStipend;
    const o = ratio >= 1 ? ((G.exp.pendingOre || 0) + _bb.oreAdd + _clearOreStipend) : 0;
    const hl = ratio >= 1 ? (Math.round((G.exp.pendingHeirlooms || 0) * _rfMul) + _bb.hlAdd) : Math.floor((G.exp.pendingHeirlooms || 0) * 0.3); if (ratio >= 1 && G.activeBountyId) G.activeBountyId = null;
    const br = ratio >= 1 ? (G.exp.pendingBossRelics || 0) : 0;
    const items = ratio >= 1 ? (G.exp.pendingItems || []) : [];
    // Zero double-credit: only apply uncredited bonus delta (victory) or proportional loss delta (defeat/retreat).
    const _gAlready = Number(G.exp.creditedGold || 0);
    const _gDelta = g - _gAlready;
    if (_gDelta >= 0) G.gold = (G.gold || 0) + _gDelta;
    else G.gold = Math.max(0, (G.gold || 0) + _gDelta);

    const _oAlready = Number(G.exp.creditedOre || 0);
    const _oDelta = o - _oAlready;
    if (_oDelta >= 0) G.forgeOre = (G.forgeOre || 0) + _oDelta;
    else G.forgeOre = Math.max(0, (G.forgeOre || 0) + _oDelta);

    G.heirlooms = (G.heirlooms || 0) + hl;
    G.bossRelics = (G.bossRelics || 0) + br;

    const _creditedItems = Array.isArray(G.exp.creditedItems) ? G.exp.creditedItems.slice() : [];
    if (ratio >= 1) {
      // Zero item cloning: only push any legacy uncredited items
      if (items.length > _creditedItems.length) {
        items.slice(_creditedItems.length).forEach(id => G.vault.push(id));
      }
    } else {
      // On defeat/rout, forfeit unequipped run drops still sitting in Vault (never strip gear already equipped on heroes)
      _creditedItems.forEach(id => {
        const _vIdx = G.vault.lastIndexOf(id);
        if (_vIdx >= 0) G.vault.splice(_vIdx, 1);
      });
    }
    G.exp.pendingGold = 0; G.exp.creditedGold = 0;
    G.exp.pendingOre = 0; G.exp.creditedOre = 0;
    G.exp.pendingHeirlooms = 0; G.exp.pendingBossRelics = 0;
    G.exp.pendingItems = []; G.exp.creditedItems = [];
    const hasSubstantialProgress = (G.exp.battlesWon || 0) >= 1 || (G.exp.roomsExplored || 0) >= 2 || Boolean(G.exp.hasUsedSupplyOrCamp);
    if (G.restPaidGold && hasSubstantialProgress) G.restPaidGold = {};
    G.roster.forEach(h => { if (h && h.tonicResBonus) h.tonicResBonus = 0; });
    const restedNames = hasSubstantialProgress ? advanceWeekAndRecoverResting() : [];
    if (hasSubstantialProgress && ratio >= 1 && Array.isArray(G.graveyard) && G.graveyard.length > 0 && !G.pendingResurrection) {
      const resChance = G.graveyard.length >= 3 ? 0.20 : 0.14;
      if (Math.random() < resChance) {
        const _aliveIds = new Set((G.roster || []).filter(Boolean).map(h => h.id));
        const pool = G.graveyard.filter(g => g && !_aliveIds.has(g.id));
        const picks = [];
        while (pool.length && picks.length < 3) {
          picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
        }
        G.pendingResurrection = { week: G.week || 1, candidates: picks };
      }
    }
    let _earlyReliefG = 0;
    let _earlyReliefT = 0;
    const _isEarlyW13 = (Number(G.week) || 1) <= 3;
    if (ratio < 1 && _isEarlyW13) {
      if ((G.gold || 0) < 380) {
        _earlyReliefG = Math.min(260, 380 - (G.gold || 0));
        G.gold = (G.gold || 0) + _earlyReliefG;
      }
      if ((G.torches || 0) < 4) {
        _earlyReliefT = 4 - (G.torches || 0);
        G.torches = 4;
      }
    }
    const lostG = Math.max(0, Math.round((g / Math.max(0.01, ratio)) - g));
    const restNote = restedNames.length ? ` · 🍺 休养归队：${restedNames.join('、')}` : '';
    const reliefNote = (_earlyReliefG > 0 || _earlyReliefT > 0)
      ? (isEn() ? ` · 🛡️ W1–3 Guild Relief +${_earlyReliefG}G${_earlyReliefT > 0 ? ` +${_earlyReliefT}🔥` : ''}` : ` · 🛡️ 新手防破产补助 +${_earlyReliefG}G${_earlyReliefT > 0 ? ` +${_earlyReliefT}火把` : ''}`)
      : '';
    if (ratio >= 1) showBanner(isEn() ? `🏆 ${reasonLabel}! +${g}G (Loot) · +${o} Ore · +${hl} Heirlooms · ${items.length} Gear${restNote}` : `🏆 ${reasonLabel}！金币 +${g}G（战利品）· +${o} 精铁 · +${hl} 传家宝 · ${items.length} 件装备${restNote}`);
    else showBanner(isEn() ? `${reasonLabel}! +${g}G (Salvaged)${lostG > 0 ? ` / -${lostG}G (Retreat repair)` : ''} · +${hl} Heirlooms${reliefNote}${restNote}` : `${reasonLabel}！金币 +${g}G（抢救战利品）${lostG > 0 ? ` / -${lostG}G（撤退修理损耗）` : ''} · +${hl} 传家宝${reliefNote}${restNote}`, true);
  }

  function handleCombatFinished() {
    if (!combat || !G.exp || combat._settled) return;
    combat._settled = true; { const _ef = document.getElementById('enemyFormation'), _bw = document.getElementById('bossHpBarWrap'), _cl = document.getElementById('stageCalloutLayer'); if (_ef) _ef.innerHTML = ''; if (_bw) _bw.classList.add('hidden'); if (_cl) { _cl.innerHTML = ''; _cl._coCnt = Object.create(null); } if (typeof invalidateStageRectSnap === 'function') invalidateStageRectSnap(); if (window.DDRigEngine && DDRigEngine.clearClashSpotlight) DDRigEngine.clearClashSpotlight(true); }
    G.exp.torch = combat.torch;
    const fallenUids = [];
    const regName = (DD_REGION_BY_ID[G.exp.regionId] && (isEn() ? (DD_REGION_BY_ID[G.exp.regionId].en_name || DD_REGION_BY_ID[G.exp.regionId].zh_name) : DD_REGION_BY_ID[G.exp.regionId].zh_name)) || (isEn() ? 'The Abyss' : '深渊');
    if (G.exp) G.exp.activeCombat = null;
    for (let i = 0; i < G.partyUids.length; i++) {
      const rHero = G.roster.find(x => x.uid === G.partyUids[i]);
      const cHero = combat.heroes.find(h => h.rosterUid === G.partyUids[i]) || combat.heroes[i];
      if (rHero && cHero) {
        if (cHero.dead) {
          const _isCasualMode = (G.playMode === 'casual') || (typeof localStorage !== 'undefined' && localStorage.getItem('dd_play_mode_v3') === 'casual');
          if (_isCasualMode) {
            rHero.hp = Math.max(1, Math.round(getHeroMaxHp(rHero) * 0.35));
            rHero.stress = Math.min(40, cHero.stress || 0);
            rHero.resolveState = null;
            addExpLog(
              isEn()
                ? `🛡️ [Storybook Casual] ${rHero.en_name || rHero.zh_name} retreated safely to camp (35% HP, gear & level preserved).`
                : `🛡️ 【休闲绘本保护】${rHero.zh_name} 重伤撤回营地休养（保留全部装备与等级，无永久阵亡）！`,
              `🛡️ 【休闲绘本保护】${rHero.zh_name} 重伤撤回营地休养（保留全部装备与等级，无永久阵亡）！`,
              `🛡️ [Storybook Casual] ${rHero.en_name || rHero.zh_name} retreated safely to camp (35% HP, gear & level preserved).`
            );
            continue;
          }
          fallenUids.push(rHero.uid);
          if (!Array.isArray(G.graveyard)) G.graveyard = [];
          const snap = JSON.parse(JSON.stringify(rHero));
          snap.memories = [];
          if (rHero.equipment) {
            Object.keys(rHero.equipment).forEach(sid => {
              if (rHero.equipment[sid]) G.vault.push(rHero.equipment[sid]);
            });
            if (combat.status !== 'victory') {
              addExpLog(isEn() ? `🎒 [Apprentice Recovery] ${rHero.en_name || rHero.zh_name}'s equipped gear was recovered to the Hamlet Vault.` : `🎒 【学徒回收】${rHero.zh_name} 穿戴的装备已自动回收至营地仓库！`);
            }
          }
          snap.equipment = {};
          if (G.graveyard.length >= 30) G.graveyard.length = 29; G.graveyard.unshift({
            uid: rHero.uid, id: rHero.id, zh_name: rHero.zh_name, classZh: rHero.classZh,
            sprite: rHero.sprite, level: rHero.level || 0, weekDied: G.week || 1,
            regionZh: regName, cause: cHero.deathCause || '深渊阵亡', snapshot: snap,
          });
          addExpLog(isEn() ? `⚰️ [PERMADEATH] ${rHero.en_name || rHero.zh_name} (Lv.${rHero.level || 0}) fell in ${regName} and was laid to rest in the Graveyard!` : `⚰️ 【永久阵亡】${rHero.zh_name}（Lv.${rHero.level || 0}）陨落于${regName}（${cHero.deathCause || '阵亡'}），已安葬至城镇墓园！`, `⚰️ 【永久阵亡】${rHero.zh_name}（Lv.${rHero.level || 0}）陨落于${regName}（${cHero.deathCause || '阵亡'}），已安葬至城镇墓园！`, `⚰️ [PERMADEATH] ${rHero.en_name || rHero.zh_name} (Lv.${rHero.level || 0}) fell in ${regName} and was laid to rest in the Graveyard!`);
        } else {
          rHero.hp = Math.max(1, Math.min(getHeroMaxHp(rHero), cHero.hp));
          rHero.stress = Math.min(180, cHero.stress);
          rHero.resolveState = cHero.resolveState ? { ...cHero.resolveState } : null;
          if (cHero.skillUseCounts) {
            if (!rHero.skillUseCounts) rHero.skillUseCounts = {};
            Object.entries(cHero.skillUseCounts).forEach(([skId, cnt]) => {
              rHero.skillUseCounts[skId] = Math.max(Number(rHero.skillUseCounts[skId] || 0), Number(cnt || 0));
            });
          }
          // Disease contraction chance after harsh combat (low HP or blight)
          if (window.DDSystems && (cHero.hp < cHero.maxHp * 0.55 || (cHero.dots && cHero.dots.some(d => d.type === 'blight'))) && Math.random() < 0.14) {
            ensureHeroRpgFields(rHero);
            if (rHero.diseases.length < 3) {
              const dis = DDSystems.rollRandomQuirk(DDSystems.DD_DISEASES, rHero.diseases.map(x => typeof x === 'string' ? x : x.id));
              if (dis) { rHero.diseases.push({ id: dis.id }); addExpLog(isEn() ? `☣️ ${rHero.en_name || rHero.zh_name} contracted disease [${dis.en || dis.zh}] in battle!` : `☣️ ${rHero.zh_name} 在激战中感染了疾病【${dis.zh}】！`); }
            }
          }
        }
      }
    }
    if (fallenUids.length) {
      G.partyUids = G.partyUids.filter(u => !fallenUids.includes(u));
      G.roster = G.roster.filter(h => !fallenUids.includes(h.uid));
      G.restingUids = (G.restingUids || []).filter(u => !fallenUids.includes(u));
      showBanner(isEn() ? `⚰️ Permadeath! ${fallenUids.length} hero(es) laid to rest in the Graveyard!` : `⚰️ 永久阵亡！${fallenUids.length} 位英雄已安葬至城镇墓园！`, true);
    }
    if (combat.status === 'victory') {
      const _pendingGoldBefore = G.exp.pendingGold || 0;
      G.exp.battlesWon = (G.exp.battlesWon || 0) + 1; if (window.DDChangelogFunnel && typeof window.DDChangelogFunnel.recordEvent === 'function') window.DDChangelogFunnel.recordEvent('battle_win', { isBoss: combat._encType === 'boss' }); if (window.DDAudioKeyboardUX && typeof window.DDAudioKeyboardUX.playCombatCue === 'function') window.DDAudioKeyboardUX.playCombatCue('victory');
      const fl = G.exp.floor || 1;
      const affix = G.exp.map && G.exp.map.affix;
      const floorRewardMult = (fl === 1 ? 1.0 : (fl === 2 ? 1.25 : 1.55)) * (affix && affix.id === 'greed' ? 1.45 : 1.0);
      const diffMult = G.exp.diffId === 'darkest' ? 2.0 : (G.exp.diffId === 'champion' ? 1.55 : (G.exp.diffId === 'veteran' ? 1.25 : 1.0));
      const matDiffMult = 1 + (diffMult - 1) * 0.9;
      const isCorridorNormal = Boolean(G.exp && G.exp.map && !G.exp.map.inRoom && combat._encType === 'normal');
      const corrMult = isCorridorNormal ? 0.45 : 1.0;
      const goldDiffAdj = G.exp.diffId === 'apprentice' ? 1.91 : (G.exp.diffId === 'veteran' ? 1.71 : 1.53);
      const goldGain = Math.max(isCorridorNormal ? 18 : 30, Math.round((combat.stats.goldEarned || 90) * 0.34 * floorRewardMult * corrMult * goldDiffAdj));
      const baseExp = combat._encType === 'boss' ? 135 : (combat._encType === 'elite' ? 56 : 24);
      const expGain = Math.round(baseExp * diffMult * floorRewardMult);
      const baseOre = combat._encType === 'boss' ? 5 : (combat._encType === 'elite' ? 2 : (Math.random() < (isCorridorNormal ? 0.18 : 0.36) ? 1 : 0));
      const oreGain = baseOre > 0 ? Math.max(1, Math.round(baseOre * floorRewardMult * matDiffMult)) : 0;
      const _lootMul = Math.max(0.25, Number(getModSettings().lootMul || 1));
      const _hlBase = combat._encType === 'boss' ? 4 : (combat._encType === 'elite' ? 2 : (Math.random() < 0.45 ? 1 : 0));
      const hlGain = _hlBase > 0 ? Math.max(1, Math.round(_hlBase * (fl >= 2 ? 1.25 : 1) * matDiffMult * _lootMul)) : 0;
      G.exp.pendingHeirlooms = (G.exp.pendingHeirlooms || 0) + hlGain;
      addPendingLoot(goldGain, oreGain, null);
      awardPartyExp(expGain);
      // Update camp buffs duration
      if (Array.isArray(G.exp.campBuffs)) {
        G.exp.campBuffs.forEach(cb => { cb.battles = (cb.battles || 1) - 1; });
        G.exp.campBuffs = G.exp.campBuffs.filter(cb => cb.battles > 0);
      }
      // Update Hero Pair Bonds + Boss Memory Slot + Post-battle Quirk/Disease
      if (window.DDSystems) {
        if (!G.bonds) G.bonds = {};
        const aliveUids = combat.heroes.filter(h => !h.dead && h.rosterUid).map(h => h.rosterUid).filter(u => G.partyUids.includes(u));
        for (let a = 0; a < aliveUids.length; a++) {
          for (let b = a + 1; b < aliveUids.length; b++) {
            DDSystems.adjustBond(G.bonds, aliveUids[a], aliveUids[b], 1);
          }
        }
        if (combat._encType === 'boss') {
          aliveUids.forEach(uid => {
            const rh = G.roster.find(x => x.uid === uid);
            if (rh && (rh.memorySlots || 0) < 5) rh.memorySlots = (rh.memorySlots || 0) + 1;
          });
          const brGain = (G.exp.floor || 1) >= 3 ? 3 : ((G.exp.floor || 1) >= 2 ? 2 : 1);
          G.exp.pendingBossRelics = (G.exp.pendingBossRelics || 0) + brGain;
          addExpLog(isEn() ? `🧠 Region Boss slain! Surviving heroes unlocked +1 permanent [Hero Memory] slot & Loot Bag gained +${brGain}💎 [Boss Relics] (kept on safe extraction or clear)!` : `🧠 斩杀区域首领！生还英雄解锁 +1 永久【英雄记忆】槽位，战利品袋收入 +${brGain}💎【首领印记】（安全撤离或通关后带回城镇）！`);
          if (G.exp.diffId === 'champion' || G.exp.diffId === 'darkest') { G.championClears = (G.championClears || 0) + 1; addExpLog(isEn() ? `👑 Champion/Darkest Boss clear progress: ${G.championClears}/3 (at 3 clears, trigger Prestige Soft Reset at the Guild)!` : `👑 冠军/暗黑首领击杀进度：${G.championClears}/3（满3次可在冒险者工会触发荣耀软重置）！`); }
        }
        if (aliveUids.length && Math.random() < 0.24) {
          const rh = G.roster.find(x => x.uid === aliveUids[Math.floor(Math.random() * aliveUids.length)]);
          if (rh) {
            ensureHeroRpgFields(rh);
            if ((rh.stress || 0) >= 85 && Math.random() < 0.55) {
              const nq = DDSystems.rollRandomQuirk(DDSystems.DD_NEG_QUIRKS, rh.negQuirks.map(x => typeof x === 'string' ? x : x.id));
              if (nq) {
                if (rh.negQuirks.length >= 5) rh.negQuirks.shift();
                rh.negQuirks.push({ id: nq.id });
                addExpLog(isEn() ? `😰 ${rh.en_name || rh.zh_name} developed negative quirk [${nq.en || nq.zh}] under heavy stress!` : `😰 ${rh.zh_name} 因高压染上负面怪癖【${nq.zh}】！`);
              }
            } else {
              const pq = DDSystems.rollRandomQuirk(DDSystems.DD_POS_QUIRKS, rh.posQuirks.map(x => x.id));
              if (pq) {
                if (rh.posQuirks.length < 5) {
                  rh.posQuirks.push({ id: pq.id, locked: false });
                  addExpLog(isEn() ? `★ ${rh.en_name || rh.zh_name} gained positive quirk [${pq.en || pq.zh}]!` : `★ ${rh.zh_name} 领悟正面怪癖【${pq.zh}】！`);
                } else {
                  const unlockedIdxs = rh.posQuirks.map((q, i) => (q && !q.locked) ? i : -1).filter(i => i >= 0);
                  if (unlockedIdxs.length) {
                    const repIdx = unlockedIdxs[Math.floor(Math.random() * unlockedIdxs.length)];
                    rh.posQuirks[repIdx] = { id: pq.id, locked: false };
                    addExpLog(isEn() ? `★ ${rh.en_name || rh.zh_name} gained positive quirk [${pq.en || pq.zh}] (replaced an unlocked quirk)!` : `★ ${rh.zh_name} 领悟正面怪癖【${pq.zh}】（替换了未锁定怪癖）！`);
                  }
                }
              }
            }
          }
        }
      }
      addExpLog(isEn() ? `✨ [Floor ${fl}] Loot Bag +${goldGain}G · +${oreGain} Ore · +${hlGain}🏺 Heirlooms · Party +${expGain} EXP!` : `✨ [第${fl}层] 战利品袋 +${goldGain}G · +${oreGain}精铁 · +${hlGain}🏺传家宝 · 全队 +${expGain} EXP！`);
      const bossUnit = combat.enemies.find(e => e.tier === 'boss');
      const encType = combat._encType || 'normal';
      const baseDropChance = encType === 'boss' ? 1.0 : (encType === 'elite' ? 0.75 : 0.35);
      let dropRolls = 0;
      if (Math.random() < baseDropChance) dropRolls += 1;
      if ((G.week || 1) <= 2 && encType === 'normal' && (G.exp.battlesWon || 0) <= 2 && dropRolls === 0) {
        dropRolls = 1;
        addExpLog(isEn() ? '🎁 [Novice Drop Aid] Guaranteed early-week starter gear drop!' : '🎁 [新手启程保底] 前2周首战必掉基础过渡装备！');
      }
      if (encType === 'boss' && fl >= 2 && Math.random() < 0.40) dropRolls += 1;
      if (combat.torch < 25 && Math.random() < 0.18) dropRolls += 1;
      if (affix && affix.id === 'bloodmoon' && Math.random() < ((encType === 'elite' || encType === 'boss') ? 0.30 : 0.15)) dropRolls += 1;
      if (dropRolls === 0) {
        const bonusOre = encType === 'elite' ? 2 : 0;
        const bonusGold = encType === 'elite' ? 25 : 8;
        addPendingLoot(bonusGold, bonusOre, null);
        addExpLog(isEn() ? `⚒️ [Loot Salvage] Converted into expedition supplies${bonusOre > 0 ? ` +${bonusOre}⚒️ Ore ·` : ''} +${bonusGold}G` : `⚒️ [战利品折算] 未掉落杂装，转化为远征补给${bonusOre > 0 ? ` +${bonusOre}⚒️ 精铁 ·` : ''} +${bonusGold}G`, `⚒️ [战利品折算] 未掉落杂装，转化为远征补给${bonusOre > 0 ? ` +${bonusOre}⚒️ 精铁 ·` : ''} +${bonusGold}G`, `⚒️ [Loot Salvage] Converted into expedition supplies${bonusOre > 0 ? ` +${bonusOre}⚒️ Ore ·` : ''} +${bonusGold}G`);
      } else {
        for (let d = 0; d < dropRolls; d++) {
          const drop = rollLootDrop(G.exp.regionId, encType, bossUnit ? bossUnit.id : null);
          if (drop) { addPendingLoot(0, 0, drop.id); addExpLog(isEn() ? `🎁 [Loot] ${drop.en_name || drop.name}` : `🎁 [入袋] ${drop.name}`); }
        }
      }
      const _battleGoldAdded = Math.max(0, (G.exp.pendingGold || 0) - _pendingGoldBefore);
      if (combat._encType === 'boss' && fl >= (G.exp.totalFloors || 3)) {
        const _settledGold = G.exp.pendingGold || 0;
        settleExpeditionLoot(1.0, isEn() ? 'Expedition Triumph' : '远征凯旋');
        combat._goldSummary = { delta: _settledGold, loot: _settledGold, loss: 0, reasonZh: '战利品全额结算', reasonEn: 'Expedition Loot' };
      } else {
        combat._goldSummary = { delta: _battleGoldAdded, loot: _battleGoldAdded, loss: 0, reasonZh: '战利品入袋', reasonEn: 'Battle Loot' };
        showBanner(isEn() ? `🏆 Victory! +${_battleGoldAdded}G (Battle Loot)` : `🏆 胜利！+${_battleGoldAdded}G（战利品已入袋）`); if (typeof playTaskCompleteSfx === 'function') playTaskCompleteSfx(getModSettings().sfxMuted);
      }
      if (combat._onWin) {
        combat._onWin();
      } else if (G.exp && G.exp.map && !combat._isAmbush) {
        const mp = G.exp.map;
        if (mp.inRoom && mp.rooms[mp.roomId]) mp.rooms[mp.roomId].cleared = true;
        else if (!mp.inRoom) {
          const cc = mp.corridors.find(c => c.id === mp.corridorId);
          if (cc && cc.tiles && cc.tiles[mp.tileIdx]) cc.tiles[mp.tileIdx].resolved = true;
        }
      }
      if (autoMode) scheduleSafe(scheduleAutoExploreStep, Math.round(600 / speedMult));
    } else if (combat.status === 'defeat') {
      try {
        const _hs = Array.isArray(combat.heroes) ? combat.heroes : [];
        const _es = Array.isArray(combat.enemies) ? combat.enemies : [];
        window.__ddLastCombatDiag = {
          torch: typeof combat.torch === 'number' ? combat.torch : 100,
          bossChargeActive: _es.some(e => e && !e.dead && Boolean(e.bossTelegraph || e.bossChargeArmed)),
          dotDeaths: _hs.filter(h => h && (h.dead || h.hp <= 0) && /流血|灼烧|剧毒|中毒|bleed|burn|blight|dot/i.test(String(h.deathCause || ''))).length,
          stressDeaths: _hs.filter(h => h && ((h.stress || 0) >= 150 || /压力|心脏|崩溃|stress|heart/i.test(String(h.deathCause || '')))).length,
          regionZh: regName,
          week: (G && G.week) || 1,
          fallenNames: _hs.filter(h => h && h.dead).map(h => (isEn() ? (h.en_name || h.zh_name) : h.zh_name) || h.id)
        };
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      autoMode = false; { const _ab = document.getElementById('btnAutoToggle'); if (_ab) { _ab.classList.remove('active'); _ab.setAttribute('aria-pressed', 'false'); _ab.textContent = I18N[G.lang || 'zh'].autoOff; } }
      const _abTxt = document.getElementById('btnAutoToggle'); if (_abTxt) _abTxt.textContent = T().autoOff;
      const _pendingBeforeDefeat = G.exp ? (G.exp.pendingGold || 0) : 0;
      const _salvagedGold = Math.round(_pendingBeforeDefeat * 0.55);
      const _lostGold = Math.max(0, _pendingBeforeDefeat - _salvagedGold);
      settleExpeditionLoot(0.55, isEn() ? 'Party Defeated & Routed' : '小队团灭溃逃');
      let _reliefBonus = 0;
      if ((G.gold || 0) < 360) { _reliefBonus = Math.min(220, 360 - (G.gold || 0)); G.gold = (G.gold || 0) + _reliefBonus; }
      const _totalSalv = _salvagedGold + _reliefBonus;
      combat._goldSummary = { delta: _lostGold > 0 ? -_lostGold : _totalSalv, loot: _totalSalv, loss: _lostGold, reasonZh: _reliefBonus > 0 ? '撤退抢救+工会补助' : (_lostGold > 0 ? '撤退与修理损耗' : '战利品无损耗'), reasonEn: _reliefBonus > 0 ? 'Salvaged + Guild Relief' : (_lostGold > 0 ? 'Retreat & Repair Loss' : 'No Gold Loss') };
      if (G.exp) G.exp._defeated = true;
      const _nbDef = document.getElementById('narrationBanner'); if (_nbDef) _nbDef.classList.remove('show');
    } else if (combat.status === 'fled') { combat = null; setMobileHudCol('hudRightCol'); }
    persist();
  }

  // ===== CORRIDOR WALKING =====
  function triggerWalkAnim(dir) {
    const bg = document.getElementById('stageBg');
    const hf = document.getElementById('heroFormation');
    bgScrollPx += (dir > 0 ? -180 : 180);
    bg.style.backgroundPosition = `${bgScrollPx}px center`;
    hf.classList.remove('walking-fwd', 'walking-back');
    hf.classList.add(dir > 0 ? 'walking-fwd' : 'walking-back'); if (window.DDEvents) DDEvents.emit('combat:walk', { dir });
    if (walkAnimTimer) clearTimeout(walkAnimTimer);
    walkAnimTimer = setTimeout(() => hf.classList.remove('walking-fwd', 'walking-back'), 520);
  }

  function enterCorridorTo(targetRoomId) {
    if (!G.exp || combat || animBusy || window._pendingCombatStart) return;
    if (G.exp.activeCamp) { showBanner(isEn() ? '🏕️ Finish camping before leaving the room!' : '🏕️ 请先结束扎营入睡后再离开房间！', true); return; }
    G.exp.hasLeftEntry = true;
    const map = G.exp.map;
    if (!map.inRoom) return;
    const link = getAdjacentLinks(map, map.roomId).find(l => l.targetRoomId === targetRoomId);
    if (!link) return;
    map.inRoom = false; map.corridorId = link.corridor.id; map.dir = link.dir;
    map.originRoomId = map.roomId; map.destRoomId = targetRoomId;
    map.tileIdx = link.dir === 1 ? 0 : link.corridor.tiles.length - 1;
    stepOntoCorridorTile(1);
  }


  // === M6_B99_R262: Single-Source-of-Truth Corridor Blocker, Self-Healing & 4-Path Obstacle Clear ===
  function sanitizeCorridorState(exp) {
    if (!exp || !exp.map) return null;
    const map = exp.map;
    if (!Array.isArray(map.rooms)) map.rooms = [];
    if (!Array.isArray(map.corridors)) map.corridors = [];
    if (map.inRoom) return null;
    let corr = map.corridors.find(c => c && c.id === map.corridorId);
    if (!corr || !Array.isArray(corr.tiles) || !corr.tiles.length) {
      map.inRoom = true;
      map.corridorId = null;
      if (typeof map.roomId !== 'number' || !map.rooms[map.roomId]) map.roomId = 0;
      return null;
    }
    if (typeof map.tileIdx !== 'number' || !Number.isFinite(map.tileIdx)) map.tileIdx = 0;
    map.tileIdx = Math.max(0, Math.min(corr.tiles.length - 1, Math.floor(map.tileIdx)));
    const tile = corr.tiles[map.tileIdx];
    if (!tile || typeof tile !== 'object') {
      corr.tiles[map.tileIdx] = { idx: map.tileIdx, type: 'empty', resolved: true, visited: true, scouted: true };
      return { corr, tile: corr.tiles[map.tileIdx], kind: null };
    }
    if (typeof tile.resolved !== 'boolean') tile.resolved = Boolean(tile.resolved);
    if (tile.type === 'curio' && !tile.curio && !tile.resolved) {
      if (typeof DD_REGIONS !== 'undefined' && Array.isArray(DD_REGIONS)) {
        let foundCur = null;
        if (tile.curioId) {
          for (let ri = 0; ri < DD_REGIONS.length && !foundCur; ri++) {
            const cList = DD_REGIONS[ri] && DD_REGIONS[ri].curios;
            if (Array.isArray(cList)) foundCur = cList.find(c => c && c.id === tile.curioId) || null;
          }
        }
        if (!foundCur) {
          const curReg = DD_REGIONS.find(r => r && r.id === (exp && exp.regionId)) || DD_REGIONS[0];
          if (curReg && Array.isArray(curReg.curios) && curReg.curios.length > 0) foundCur = curReg.curios[0];
        }
        if (foundCur) tile.curio = foundCur;
      }
      if (!tile.curio) tile.resolved = true;
    }
    if (tile.type === 'empty' || tile.type === 'none' || !tile.type) {
      tile.type = 'empty';
      tile.resolved = true;
    }
    const kind = (!tile.resolved && (tile.type === 'obstacle' || tile.type === 'trap' || tile.type === 'battle'))
      ? tile.type : null;
    return { corr, tile, kind };
  }

  function getActiveCorridorBlocker(exp) {
    const st = sanitizeCorridorState(exp || G.exp);
    if (!st || !st.kind) return null;
    return st;
  }

  function getCorridorStepInfo(map) {
    if (!map || map.inRoom) return { step: 0, total: 0, corr: null };
    const corr = (map.corridors || []).find(c => c && c.id === map.corridorId) || null;
    const total = (corr && Array.isArray(corr.tiles) && corr.tiles.length) ? corr.tiles.length : 4;
    const idx = Math.max(0, Math.min(total - 1, Math.floor(Number(map.tileIdx || 0))));
    const step = (map.dir === -1) ? (total - idx) : (idx + 1);
    return { step, total, corr };
  }

  function clearCurrentObstacle(preferShovel) {
    if (!G.exp || combat || animBusy || window._pendingCombatStart) return false;
    const blk = getActiveCorridorBlocker(G.exp);
    if (!blk || blk.kind !== 'obstacle') return false;
    const exp = G.exp;
    const tile = blk.tile;
    const useShovel = Boolean(preferShovel) && (exp.supplies.shovel || 0) > 0;
    if (useShovel) {
      exp.supplies.shovel--;
      tile.resolved = true;
      exp.hasUsedSupplyOrCamp = true;
      showBanner(isEn() ? '⛏️ Obstacle cleared with Shovel!' : '⛏️ 铁铲清理完成，瓦砾已清除！');
      addExpLog(
        isEn() ? '⛏️ Cleared collapsed rubble using a Shovel.' : '⛏️ 使用铁铲无伤清除了走廊坍塌瓦砾。',
        '⛏️ 使用铁铲无伤清除了走廊坍塌瓦砾。',
        '⛏️ Cleared collapsed rubble using a Shovel.'
      );
    } else {
      tile.resolved = true;
      G.partyUids.forEach(uid => {
        const h = G.roster.find(x => x.uid === uid);
        if (h) {
          h.hp = Math.max(1, h.hp - Math.round(getHeroMaxHp(h) * 0.12));
          applyExploreStress(h, 10);
        }
      });
      showBanner(isEn() ? '💢 Cleared by hand: Hurt & +10 Stress!' : '💢 徒手清障：全队负伤且压力 +10！', true);
      addExpLog(
        isEn() ? '🖐️ Dug through rubble by hand (-12% HP & +10 Stress).' : '🖐️ 徒手扒开坍塌瓦砾（全队生命 -12% 且压力 +10）。',
        '🖐️ 徒手扒开坍塌瓦砾（全队生命 -12% 且压力 +10）。',
        '🖐️ Dug through rubble by hand (-12% HP & +10 Stress).'
      );
    }
    persist();
    renderDungeonAll();
    return true;
  }

  function walkForward() {
    if (!G.exp || combat || animBusy || window._pendingCombatStart) return;
    if (G.exp.activeCamp) { showBanner(isEn() ? '🏕️ Finish camping before moving!' : '🏕️ 请先结束扎营入睡后再前进！', true); return; }
    const map = G.exp.map;
    if (map.inRoom) {
      const links = getAdjacentLinks(map, map.roomId);
      const next = links.find(l => !map.rooms[l.targetRoomId].visited) || links.find(l => l.dir === 1) || links[0];
      if (next) enterCorridorTo(next.targetRoomId);
      return;
    }
    const st = sanitizeCorridorState(G.exp);
    if (!st) { renderDungeonAll(); return; }
    const corr = st.corr;
    if (st.kind === 'obstacle') {
      showBanner(isEn() ? '🧱 Path blocked by rubble! Use Shovel, Interact, or Dig by Hand to clear it!' : '🧱 前方被瓦砾阻挡，请点右侧清障、互动键或补给栏铁铲清理！', true);
      renderDungeonAll();
      return;
    }
    if (st.kind === 'trap') {
      showBanner(isEn() ? 'Unresolved trap ahead! Disarm or trigger it first!' : '前方有机关陷阱，请先拆除或触发后再前进！', true);
      renderDungeonAll();
      return;
    }
    if (st.kind === 'battle') {
      showBanner(isEn() ? 'Ambush blocks the corridor! Engaging enemies!' : '前方走廊有伏兵拦截，立即迎战！', true);
      const bTile = st.tile;
      window._pendingCombatStart = true;
      scheduleSafe(() => { window._pendingCombatStart = false; startStageCombat('normal', () => { bTile.resolved = true; }); }, 180);
      return;
    }
    const nextIdx = map.tileIdx + map.dir;
    if (nextIdx < 0 || nextIdx >= corr.tiles.length) { triggerWalkAnim(1); enterRoom(map.destRoomId); return; }
    map.tileIdx = nextIdx;
    stepOntoCorridorTile(1);
  }

  function walkBackward() {
    if (!G.exp || combat || animBusy || window._pendingCombatStart) return;
    if (G.exp.activeCamp) { showBanner(isEn() ? '🏕️ Finish camping before moving!' : '🏕️ 请先结束扎营入睡后再移动！', true); return; }
    const map = G.exp.map;
    if (map.inRoom) {
      const links = getAdjacentLinks(map, map.roomId);
      const back = links.find(l => l.dir === -1) || links[0];
      if (back) enterCorridorTo(back.targetRoomId);
      return;
    }
    const corr = map.corridors.find(c => c.id === map.corridorId);
    const prevIdx = map.tileIdx - map.dir;
    G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) applyExploreStress(h, 2); });
    if (prevIdx < 0 || prevIdx >= corr.tiles.length) { triggerWalkAnim(-1); enterRoom(map.originRoomId); return; }
    map.tileIdx = prevIdx;
    stepOntoCorridorTile(-1);
  }

  function stepOntoCorridorTile(dir) {
    const exp = G.exp, map = exp.map;
    const corr = map.corridors.find(c => c.id === map.corridorId);
    const tile = corr.tiles[map.tileIdx];
    tile.visited = true; tile.scouted = true;
    const ahead = corr.tiles[map.tileIdx + map.dir];
    if (ahead) ahead.scouted = true;
    const regMod = (DD_REGION_BY_ID[exp.regionId] && DD_REGION_BY_ID[exp.regionId].torchDrainMod) || 1.0;
    const fogMod = (map.affix && map.affix.id === 'fog') ? 1.2 : 1.0;
    { const _td = getModSettings().torchDrainMul; if (_td > 0) exp.torch = Math.max(0, exp.torch - Math.max(1, Math.round(Math.max(3, Math.round(3.8 * regMod * fogMod)) * _td))); }
    exp.stepsSinceHunger = (exp.stepsSinceHunger || 0) + 1;
    exp._floorHungerCount = exp._floorHungerCount || 0;
    if (exp.stepsSinceHunger >= 18 && exp._floorHungerCount < 2) {
      exp.stepsSinceHunger = 0;
      exp._floorHungerCount++;
      if ((exp.supplies.food || 0) >= 4) {
        exp.supplies.food -= 4;
        G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) h.hp = Math.min(getHeroMaxHp(h), h.hp + Math.max(3, Math.round(getHeroMaxHp(h) * 0.06))); });
        addExpLog(isEn() ? '🍖 [Hunger Check] Party consumed 4 Food to restore stamina and recover HP.' : '🍖 [饥饿检定] 小队消耗 4 份干粮补充体力并回复生命。');
      } else {
        G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) { h.hp = Math.max(1, h.hp - Math.round(getHeroMaxHp(h) * 0.12)); applyExploreStress(h, 12); } });
        addExpLog(isEn() ? '🍽️ [Starving] Not enough Food (need 4)! Party loses 12% HP and gains Stress!' : '🍽️ [饥饿折磨] 干粮不足（需 4 份），全队损失 12% 生命且压力上升！');
        showBanner(isEn() ? '🍽️ Starving! -12% HP & +Stress!' : '🍽️ 干粮耗尽遭遇饥饿！全队生命 -12% 且压力上升！', true);
      }
    }
    triggerWalkAnim(dir);
    if (!tile.resolved && tile.type === 'battle') {
      persist(); renderDungeonAll();
      window._pendingCombatStart = true;
      scheduleSafe(() => { window._pendingCombatStart = false; startStageCombat('normal', () => { tile.resolved = true; }); }, 360);
      return;
    }
    persist(false); renderDungeonAll();
  }

  function enterRoom(roomId) {
    clearStageCalloutLayer();
    const exp = G.exp, map = exp.map;
    map.inRoom = true; map.roomId = roomId; map.corridorId = null;
    const room = map.rooms[roomId];
    if (!room.visited && room.type !== 'start') exp.roomsExplored = (exp.roomsExplored || 0) + 1;
    room.visited = true;
    { const _td2 = getModSettings().torchDrainMul; if (_td2 > 0) exp.torch = Math.max(0, exp.torch - Math.max(1, Math.round(4 * _td2))); }
    if (room.type !== 'start') { try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('door_open', { gainScale: 0.72 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
    persist(); renderDungeonAll();
    if (!room.cleared && (room.type === 'normal' || room.type === 'elite' || room.type === 'boss')) {
      window._pendingCombatStart = true;
      scheduleSafe(() => { window._pendingCombatStart = false; startStageCombat(room.type, () => { room.cleared = true; }); }, 340);
    }
  }

  function useSupply(supId, targetUid) {
    if (!G.exp || animBusy || (combat && combat.status !== 'ongoing') || (G.exp.supplies[supId] || 0) <= 0) return; const _nS = Date.now(); if (window._ddSupLock && window._ddSupLock.id === supId && (_nS - window._ddSupLock.ts < 280)) return; window._ddSupLock = { id: supId, ts: _nS };
    const exp = G.exp;
    const pickUid = targetUid || inspectHeroUid;
    const hero = combat
      ? (combat.heroes.find(h => (h.uid === pickUid || h.rosterUid === pickUid) && !h.dead) || combat.heroes.find(h => !h.dead))
      : (G.roster.find(h => h.uid === pickUid) || G.roster.find(h => h.uid === G.partyUids[0]));
    if (supId === 'torch') {
      exp.supplies.torch--;
      if (combat) {
        combat.torch = Math.min(100, (Number(combat.torch) || 0) + 25);
        exp.torch = combat.torch;
      } else {
        exp.torch = Math.min(100, (Number(exp.torch) || 0) + 25);
      }
      showBanner(isEn() ? '+25 Torchlight!' : '点燃火把！光照 +25');
    } else if (supId === 'food' && hero) {
      exp.supplies.food--;
      const mh = combat ? (hero.maxHp || getHeroMaxHp(hero)) : getHeroMaxHp(hero);
      const heal = Math.max(8, Math.round(mh * 0.22));
      hero.hp = Math.min(mh, (Number(hero.hp) || 0) + heal);
      if (combat && hero.hp > 0) DDCombat.clearDeathsDoorIfHealed(combat, hero);
      scheduleSafe(() => spawnCallout(hero.uid, '+' + heal, 'heal'), 20);
    } else if (supId === 'bandage' && hero) {
      exp.supplies.bandage--;
      const mh = combat ? (hero.maxHp || getHeroMaxHp(hero)) : getHeroMaxHp(hero);
      const heal = Math.max(5, Math.round(mh * 0.12));
      hero.hp = Math.min(mh, (Number(hero.hp) || 0) + heal);
      if (combat && hero.hp > 0) DDCombat.clearDeathsDoorIfHealed(combat, hero);
      if (hero.dots) hero.dots = hero.dots.filter(d => d.type !== 'bleed');
      scheduleSafe(() => spawnCallout(hero.uid, '+' + heal, 'heal'), 20);
    } else if (supId === 'antivenom' && hero) {
      exp.supplies.antivenom--;
      if (hero.dots) hero.dots = hero.dots.filter(d => d.type !== 'blight' && d.type !== 'burn');
      scheduleSafe(() => spawnCallout(hero.uid, isEn() ? 'Cured!' : '已净化', 'heal'), 20);
    } else if (supId === 'holywater' && hero) {
      exp.supplies.holywater--;
      hero.stress = Math.max(0, (hero.stress || 0) - 18);
      if (hero.stress <= 0 && hero.resolveState && hero.resolveState.type === 'affliction') hero.resolveState = null;
      scheduleSafe(() => spawnCallout(hero.uid, isEn() ? 'Stress -18' : '压力 -18', 'heal'), 20);
    } else if (supId === 'herbs') {
      exp.supplies.herbs--;
      const list = combat ? combat.heroes : G.partyUids.map(u => G.roster.find(x => x.uid === u)).filter(Boolean);
      list.forEach(h => { h.stress = Math.max(0, (h.stress || 0) - 8); if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') h.resolveState = null; });
      showBanner(isEn() ? '🌿 Party Stress -8' : '🌿 全队压力 -8');
    } else if (supId === 'firewood' && !combat && exp.map.inRoom) {
      const _curRoom = exp.map.rooms && exp.map.rooms[exp.map.roomId];
      if (_curRoom && _curRoom.type === 'start') { showBanner(isEn() ? 'Cannot camp at the dungeon entrance!' : '无法在入口房间扎营，请深入探索后再点燃篝火！', true); return; }
      if (exp.activeCamp || (_curRoom && _curRoom.camped) || (exp.campedFloors && exp.campedFloors[exp.floor || 1])) { showBanner(isEn() ? 'Already camped on this floor or room!' : '本层/本房间已扎营过，无法连续生火叠加扎营！', true); return; }
      exp.supplies.firewood--; if (_curRoom) _curRoom.camped = true; exp.campedFloors = exp.campedFloors || {}; exp.campedFloors[exp.floor || 1] = true;
      exp.activeCamp = { points: 12, used: [], guarded: false, roomId: exp.map.roomId };
      showBanner(isEn() ? '🏕️ Campfire lit! 12 Respite Points granted (35% ambush risk without Night Watch).' : '🏕️ 点燃篝火！获得 12 点扎营休整点（未启用守夜警戒有 35% 概率触发夜间伏击！）');
    } else if (supId === 'shovel') {
      if (combat) { showBanner(isEn() ? '⛏️ Shovels are used in corridors to clear rubble.' : '⛏️ 铁铲用于在走廊清理坍塌瓦砾，战斗中无法使用。', true); return; }
      const blk = getActiveCorridorBlocker(exp);
      if (blk && blk.kind === 'obstacle') {
        clearCurrentObstacle(true);
        return;
      }
      showBanner(isEn() ? '⛏️ No collapsed rubble ahead to clear right now.' : '⛏️ 当前前方没有需要清理的瓦砾障碍。', true);
      return;
    } else { return; }
    if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') {
      var _supCue = supId === 'torch' ? 'torch_ignite'
        : (supId === 'firewood' ? 'camp_rest'
        : ((supId === 'holywater' || supId === 'herbs') ? 'virtue_chime' : 'heal'));
      window.DDAudioSfx.playSfx(_supCue, { gainScale: 0.90 });
    }
    exp.hasUsedSupplyOrCamp = true;
    persist(); renderDungeonAll();
  }

  // ===== RENDER DUNGEON =====
  function renderDungeonAll() {
    const exp = G.exp; if (!exp) return;
    sanitizeCorridorState(exp);
    const reg = DD_REGION_BY_ID[exp.regionId];
    const bgCfg = REGION_BG_MAP[exp.regionId] || REGION_BG_MAP.mediterranean_hades;
    const bgEl = document.getElementById('stageBg');
    if (bgEl.dataset.bgImg !== bgCfg.img) {
      bgEl.dataset.bgImg = bgCfg.img;
      bgEl.style.opacity = '0.25';
      const pre = new Image();
      pre.onload = () => {
        bgEl.style.backgroundImage = `url('${bgCfg.img}')`;
        bgEl.style.transition = 'opacity 0.28s ease';
        bgEl.style.opacity = '1';
      };
      pre.src = bgCfg.img;
      if (pre.complete) {
        bgEl.style.backgroundImage = `url('${bgCfg.img}')`;
        bgEl.style.opacity = '1';
      }
    }
    bgEl.style.filter = bgCfg.filter;
    const _vpBiome = document.getElementById('stageViewport');
    if (_vpBiome && _vpBiome.dataset.biome !== exp.regionId) _vpBiome.dataset.biome = exp.regionId;
    const _atmoEl = document.getElementById('stageAtmosphere');
    if (_atmoEl && _atmoEl.dataset.motesInit !== '1') {
      _atmoEl.dataset.motesInit = '1';
      const _frag = document.createDocumentFragment();
      for (let _mi = 0; _mi < 10; _mi++) {
        const _m = document.createElement('span');
        _m.className = 'dd-biome-mote';
        _m.style.left = (7 + _mi * 9.2) + '%';
        _m.style.top = (28 + ((_mi * 19) % 44)) + '%';
        _m.style.setProperty('--mote-dur', (5.4 + (_mi % 4) * 1.1) + 's');
        _m.style.setProperty('--mote-delay', (-_mi * 0.7) + 's');
        _m.style.setProperty('--mote-dx', ((_mi % 2 === 0 ? 1 : -1) * (12 + (_mi % 3) * 6)) + 'px');
        _frag.appendChild(_m);
      }
      _atmoEl.appendChild(_frag);
    }

    { const _camZ = document.getElementById('stageCamera'); const _isOng = Boolean(combat && combat.status === 'ongoing'); if (_camZ) { _camZ.classList.toggle('combat-zoom', _isOng); if (!_isOng) { _camZ.classList.remove('dd-spotlight-zoom', 'dd-spotlight-recover', 'dd-shake-light', 'dd-shake-heavy', 'dd-shake-crit', 'action-focus'); _camZ.style.removeProperty('--dd-zoom-scale'); _camZ.style.transform = ''; } } }
    try { window.__DD_LIVE_COMBAT__ = combat; window.__DD_RENDER_STAGE_ONLY__ = renderStageUnitsOnly; window.__DD_CORRIDOR_BLOCK_API__ = { sanitizeCorridorState, getActiveCorridorBlocker, clearCurrentObstacle, useSupply, walkForward }; } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }

    if (combat && typeof combat.torch === 'number') exp.torch = combat.torch;
    const torch = combat ? combat.torch : exp.torch;
    const tb = DDCombat.getTorchBracket(torch, DD_TORCH_BRACKETS);
    const _tValEl = document.getElementById('stageTorchVal');
    const _tBrEl = document.getElementById('stageTorchBracket');
    const _enHud = isEn();
    _tValEl.textContent = torch;
    _tBrEl.textContent = _enHud ? (tb.en || tb.zh) : tb.zh;
    const _dodgeSign = (tb.heroDodgeAdd || 0) >= 0 ? '+' : '';
    const _torchTip = _enHud
      ? `🔥 ${tb.en || tb.zh} · CRIT +${tb.heroCritAdd || 0}% · DODGE ${_dodgeSign}${tb.heroDodgeAdd || 0} · Enemy DMG ×${tb.enemyDmgMul || 1} · Stress ×${tb.stressMul || 1} · Loot ×${tb.lootMul || 1} (Press T to light)`
      : `🔥 ${tb.zh} · 暴击 +${tb.heroCritAdd || 0}% · 闪避 ${_dodgeSign}${tb.heroDodgeAdd || 0} · 敌伤 ×${tb.enemyDmgMul || 1} · 压力 ×${tb.stressMul || 1} · 战利品 ×${tb.lootMul || 1}（按 T 补光）`;
    _tBrEl.title = _torchTip;
    _tValEl.title = _torchTip;
    if (_tValEl.parentElement) _tValEl.parentElement.title = _torchTip;
    const _tPillEl = document.getElementById('btnStageTorch');
    if (_tPillEl) _tPillEl.title = _torchTip;
    const _stageBtnTips = [
      ['btnSpeedToggle', '切换战斗倍速（1× / 2× / 3×）', 'Toggle Battle Speed (1× / 2× / 3×)'],
      ['btnAutoToggle', '开启或关闭自动托管战斗', 'Toggle Auto-Battle'],
      ['btnGlossaryStage', '打开怪物图鉴与战斗词条百科', 'Open Bestiary & Combat Glossary'],
      ['btnLangStage', '切换中文 / 英文界面', 'Switch Language (ZH / EN)'],
      ['btnRetreatHamlet', '撤退并返回城镇圣殿', 'Retreat to Hamlet Sanctuary'],
    ];
    for (let _ti = 0; _ti < _stageBtnTips.length; _ti++) {
      const _el = document.getElementById(_stageBtnTips[_ti][0]);
      if (_el) {
        const _tipTxt = _enHud ? _stageBtnTips[_ti][2] : _stageBtnTips[_ti][1];
        if (_el.title !== _tipTxt) _el.title = _tipTxt;
      }
    }
    document.getElementById('stageTorchBag').textContent = exp.supplies.torch || 0;
    document.getElementById('stageTorchFill').style.width = `${Math.max(0, Math.min(100, torch))}%`;
    const darkAlpha = Math.max(0.04, (100 - torch) / 135);
    document.getElementById('torchDarkness').style.background =
      `radial-gradient(ellipse at 42% 56%, rgba(16,12,34,${(darkAlpha * 0.14).toFixed(2)}) 20%, rgba(12,8,28,${(0.28 + darkAlpha * 0.6).toFixed(2)}) 86%)`;

    const rName = isEn() ? (reg.short_en || reg.en_name || reg.zh_name) : reg.zh_name;
    const _ciHdr = getCorridorStepInfo(exp.map);
    const locTxt = combat ? `R${combat.round}` : (exp.map.inRoom ? roomLabel(exp.map.rooms[exp.map.roomId]) : `${_ciHdr.step}/${_ciHdr.total}`);
    document.getElementById('stageRegionName').textContent = `${rName} · ${locTxt}`;
    const _rMechEl = document.getElementById('stageRegionMech');
    const _rMechName = isEn() ? (reg.mechanic.en_name || reg.mechanic.zh_name) : reg.mechanic.zh_name;
    const _rMechDesc = isEn() ? (reg.mechanic.descEn || reg.mechanic.desc || '') : (reg.mechanic.desc || '');
    _rMechEl.textContent = `${_rMechName}`;
    _rMechEl.title = _rMechDesc ? `${_rMechName}: ${_rMechDesc}` : `${_rMechName}`;

    renderStageUnitsOnly();
    renderCorridorTrackBar();
    renderHudLeftPanel();
    renderHudCenterPanel();
    renderDungeonGridMap();
  }

  function getEnemyBreakPreviewState(target, skill) {
    if (!target || target.side === 'hero' || target.dead || target.isCorpse || !skill) return 0;
    if (!(target.breakShieldMax > 0) || target.isBroken || !(target.breakShield > 0)) return 0;
    const _hasCtrlHit = Array.isArray(skill.effects) && skill.effects.some((ef) => ef && (ef.type === 'stun' || ef.type === 'push' || ef.type === 'pull'));
    const _hitsWeak = Boolean(window.DDCombat && typeof DDCombat.checkSkillHitsEnemyWeakness === 'function' && DDCombat.checkSkillHitsEnemyWeakness(target, skill));
    if (!_hasCtrlHit && !_hitsWeak) return 0;
    return target.breakShield <= 1 ? 2 : 1;
  }

  function getSkillWeaknessBreakState(skill, isSup) {
    if (!combat || combat.status !== 'ongoing' || isSup || !skill) return 0;
    if (!window.DDCombat || typeof DDCombat.checkSkillHitsEnemyWeakness !== 'function' || typeof DDCombat.unitCoversAnyRank !== 'function') return 0;
    let best = 0;
    const enemies = Array.isArray(combat.enemies) ? combat.enemies : [];
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || e.dead || e.isCorpse) continue;
      if (!DDCombat.unitCoversAnyRank(e, skill.targetRanks)) continue;
      const st = getEnemyBreakPreviewState(e, skill);
      if (st > best) best = st;
      if (best >= 2) break;
    }
    return best;
  }

  function renderStageUnitsOnly() {
    if (typeof invalidateStageRectSnap === 'function') invalidateStageRectSnap(); const exp = G.exp; if (!exp && !(combat && combat.status === 'defeat')) return;
    const heroEl = document.getElementById('heroFormation');
    const enemyEl = document.getElementById('enemyFormation');
    const _sfEl = document.getElementById('stageFloor');
    if (_sfEl) _sfEl.classList.toggle('dd-explore-stance', !(combat && combat.status === 'ongoing'));
    const activeActor = (combat && combat.status === 'ongoing' && combat.turnQueue.length)
      ? combat.heroes.find(h => h.uid === combat.turnQueue[0].uid) : null;
    const selSkill = (activeActor && selectedSkillId) ? activeActor.skills.find(s => s.id === selectedSkillId) : null;
    const isSupSel = selSkill && (selSkill.type === 'heal' || selSkill.type === 'buff' || selSkill.targetScope === 'ally' || selSkill.targetScope === 'all_allies' || selSkill.targetScope === 'self');

    function renderEnemyIntentPillHtml(u) {
      if (!u || u.side === 'hero' || u.dead || u.isCorpse || !u.nextIntent) return '';
      const it = u.nextIntent;
      const en = isEn();
      let cls = 'dd-intent-pill intent-' + (it.type || 'attack');
      let svg = '';
      let txt = '';
      const _tRanks = Array.isArray(it.targetRanks) ? it.targetRanks : (it.skill && Array.isArray(it.skill.targetRanks) ? it.skill.targetRanks : []);
      const _isFrontOnly = _tRanks.length > 0 && _tRanks.every(r => r <= 2);
      const _isBackOnly = _tRanks.length > 0 && _tRanks.every(r => r >= 3);
      if (it.type === 'stunned') {
        svg = '<svg viewBox="0 0 16 16" class="dd-intent-svg" aria-hidden="true"><path d="M8 1.5l1.6 4.2 4.4.3-3.4 2.8 1.1 4.3L8 10.7 4.3 13.1l1.1-4.3L2 6l4.4-.3z" fill="currentColor"/></svg>';
        txt = it.isBroken ? (en ? 'BROKEN' : '已破防') : (en ? 'STUNNED' : '眩晕跳过');
        if (it.isBroken) cls += ' is-broken';
      } else if (it.type === 'attack') {
        svg = '<svg viewBox="0 0 16 16" class="dd-intent-svg" aria-hidden="true"><path d="M13.5 2.5L7.2 8.8l-1.5-1.5-1.2 1.2 1.4 1.4-2.6 2.6 1.2 1.2 2.6-2.6 1.4 1.4 1.2-1.2-1.5-1.5 6.3-6.3V2.5z" fill="currentColor"/></svg>';
        const _dmg = Math.max(1, it.estDmg || 1);
        if (_isFrontOnly) txt = en ? ('Front ' + _dmg + ' DMG') : ('前排 ' + _dmg + '伤');
        else if (_isBackOnly) txt = en ? ('Back ' + _dmg + ' DMG') : ('后排 ' + _dmg + '伤');
        else txt = en ? ('Single ' + _dmg + ' DMG') : ('单体 ' + _dmg + '伤');
      } else if (it.type === 'aoe') {
        svg = '<svg viewBox="0 0 16 16" class="dd-intent-svg" aria-hidden="true"><path d="M2 12.5L11.5 3h2v2L4 14.5H2v-2zm3.5 1.5L13 6.5l1.5 1.5L7 15.5 5.5 14zM2.5 5.5L6 2l1.5 1.5L4 7 2.5 5.5z" fill="currentColor"/></svg>';
        const _dmg = Math.max(1, it.estDmg || 1);
        txt = en ? ('All ' + _dmg) : ('全体 ' + _dmg + '伤');
      } else if (it.type === 'stress') {
        svg = '<svg viewBox="0 0 16 16" class="dd-intent-svg" aria-hidden="true"><path d="M8 3C4.2 3 1.5 8 1.5 8s2.7 5 6.5 5 6.5-5 6.5-5S11.8 3 8 3zm0 7.6A2.6 2.6 0 1 1 8 5.4a2.6 2.6 0 0 1 0 5.2zm0-3.9a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z" fill="currentColor"/></svg>';
        txt = en ? 'All Stress' : '全体压力';
      } else if (it.type === 'buff') {
        svg = '<svg viewBox="0 0 16 16" class="dd-intent-svg" aria-hidden="true"><path d="M8 1.5L2.5 3.8v4.1c0 3.3 2.3 5.8 5.5 6.6 3.2-.8 5.5-3.3 5.5-6.6V3.8L8 1.5z" fill="currentColor"/></svg>';
        const _isUlt = Boolean(u.bossTelegraph || u.bossChargeArmed || (it.skillName && /蓄|大|充|毁|狂|charge|ult/i.test(String(it.skillName))));
        txt = _isUlt ? (en ? '⚠️ ULT CHARGING' : '⚠️ 大招蓄力') : (en ? 'Self Guard' : '自身护甲');
      } else {
        svg = '<svg viewBox="0 0 16 16" class="dd-intent-svg" aria-hidden="true"><path d="M8 1.5l5.5 3.2v6.6L8 14.5l-5.5-3.2V4.7L8 1.5zm0 2.6L5 5.8v3.4l3 1.7 3-1.7V5.8L8 4.1z" fill="currentColor"/></svg>';
        txt = en ? 'All Curse' : '全体诅咒';
      }
      const _aliveH = (combat && Array.isArray(combat.heroes)) ? combat.heroes.filter(h => h && !h.dead) : [];
      const _minTargetHp = _aliveH.length ? Math.min(..._aliveH.map(h => Math.max(1, h.hp || h.maxHp || 40))) : 40;
      const _isLethalSurge = Boolean(
        ((it.type === 'attack' || it.type === 'aoe') && (Number(it.estDmg) || 0) >= _minTargetHp * 0.4) ||
        it.type === 'buff' || u.bossTelegraph || u.bossChargeArmed
      );
      if (_isLethalSurge) cls += ' intent-lethal-surge';
      const tip = (window.DDCombat && typeof DDCombat.formatEnemyIntentText === 'function')
        ? DDCombat.formatEnemyIntentText(u, en) : '';
      return `<div class="${cls}" title="${escapeHtml(tip)}" data-intent-type="${escapeHtml(it.type || 'attack')}"${_isLethalSurge ? ' data-lethal-surge="1"' : ''}>${svg}<span class="dd-intent-txt">${escapeHtml(txt)}</span></div>`;
    }

    function renderEnemyBreakBadgeHtml(u) {
      if (!u || u.side === 'hero' || u.dead || u.isCorpse || !(u.breakShieldMax > 0)) return '';
      const en = isEn();
      if (u.isBroken) {
        return `<span class="dd-break-badge is-broken" title="${escapeHtml(en ? 'BROKEN: Action Interrupted · +25% DMG Taken' : '破防状态：行动打断 · 受伤害 +25%')}">${en ? 'BRK' : '破'}</span>`;
      }
      const left = Math.max(0, Number(u.breakShield) || 0);
      const tip = en
        ? `Break Shield ${left}/${u.breakShieldMax}: Hit weakness, elemental reaction, crit, or control to break!`
        : `架势盾 ${left}/${u.breakShieldMax}：命中弱点/元素反应/暴击/控制可破防！`;
      return `<span class="dd-break-badge" title="${escapeHtml(tip)}" data-break-left="${left}"><svg viewBox="0 0 14 14" class="dd-break-svg" aria-hidden="true"><path d="M7 1L2 3v3.8c0 2.9 2.1 5.1 5 5.9 2.9-.8 5-3 5-5.9V3L7 1z" fill="currentColor"/></svg><b>${left}</b></span>`;
    }

    function unitHtml(u, isHero) {
      const mh = isHero ? (u.maxHp || getHeroMaxHp(u)) : (u.maxHp || (u.stats && u.stats.maxHp) || 40);
      const hpPct = Math.max(0, Math.min(100, Math.round((u.hp / Math.max(1, mh)) * 100)));
      const st = u.stress || 0;
      const sz = Math.min(4, u.size || 1);
      let cls = `dd-unit ${isHero ? 'hero-unit' : 'enemy-unit'}`;
      if (sz >= 2) cls += ` span-${sz}`;
      if (u.tier === 'boss') {
        cls += ' boss-unit';
        if ((u.phase || 1) >= 2) cls += ' boss-phase2';
      }
      if (!isHero && !u.dead && !u.isCorpse) {
        const arch = u.archetype || '';
        if (arch === 'stress_caster' || arch === 'hex_controller' || arch === 'priest_buffer') cls += ' enemy-arch-hover';
        else if (arch === 'skirmisher_bleed' || arch === 'lifesteal_stalker' || arch === 'ranged_marksman') cls += ' enemy-arch-stalk';
        else if (arch === 'colossus_juggernaut' || arch === 'vanguard_tank' || arch === 'apex_boss' || u.tier === 'boss') cls += ' enemy-arch-colossus';
        else cls += ' enemy-arch-prowl';
      }
      if (u.isCorpse) cls += ' corpse';
      const _ddoorWrapCls = (u.deathsDoor && !u.dead) ? ' ddoor-tremble' : '';
      if (u.resolveState && u.resolveState.type === 'virtue') cls += ' dd-virtue-aura';
      if (u.resolveState && u.resolveState.type === 'affliction') cls += ' dd-afflict-aura';
      if (activeActor && activeActor.uid === u.uid) cls += ' active-turn';
      if (isHero && inspectHeroUid === u.uid) cls += ' selected-inspect';

      if (!u.dead && !u.isCorpse) {
        if (hpPct <= 15 || u.deathsDoor) cls += ' hp-critical hp-low';
        else if (hpPct <= 35) cls += ' hp-low';
      }
      let arrow = '';
      if (combat && combat.status === 'ongoing' && selSkill) {
        if (isHero && !u.dead && DDCombat.unitCoversAnyRank(u, selSkill.fromRanks)) {
          cls += ' rank-cast-valid';
        }
        if (!isSupSel && !isHero && !u.dead && DDCombat.unitCoversAnyRank(u, selSkill.targetRanks)) {
          cls += ' targetable'; arrow = '<div class="target-arrow enemy">▼</div>';
        } else if (isSupSel && isHero && !u.dead && (selSkill.targetScope !== 'self' || (activeActor && u.uid === activeActor.uid))) {
          cls += ' ally-targetable'; arrow = '<div class="target-arrow ally">▼</div>';
        }
      }
      let stressHtml = '';
      if (isHero) {
        let p = '';
        for (let i = 1; i <= 10; i++) p += `<span class="spip ${st >= 100 + i * 10 ? 'over' : (st >= i * 10 ? 'filled' : '')}"></span>`;
        const stHighCls = st >= 70 ? 'stress-high stress-crit' : 'stress-quiet';
        const crackIco = st >= 70 ? '<span class="dd-stress-crack" aria-hidden="true">⚡</span>' : '';
        stressHtml = `<div class="dd-stress-pips ${stHighCls}" data-stress="${st}">${p}${crackIco}</div>`;
      } else { stressHtml = '<div class="dd-stress-pips dd-stress-spacer" aria-hidden="true"></div>'; }
      const activeStatuses = collectUnitStatuses(u);
      if (u.stealth > 0) cls += ' has-stealth';
      if (((u.tempShield || 0) + (u.shield || 0)) > 0 && !u.dead && !u.isCorpse) cls += ' has-temp-shield';
      let auraHtml = '';
      if (activeStatuses.length > 0) {
        const primaryAura = activeStatuses[0];
        auraHtml += `<img src="${resolveVfxPath(primaryAura.vfx)}" class="unit-status-aura aura-${primaryAura.mode}" alt="${escapeHtml(isEn() ? (primaryAura.en || primaryAura.zh) : primaryAura.zh)}">`;
        const secondaryAura = activeStatuses.find((s, idx) => idx > 0 && s.mode !== primaryAura.mode);
        if (secondaryAura) {
          auraHtml += `<img src="${resolveVfxPath(secondaryAura.vfx)}" class="unit-status-aura aura-${secondaryAura.mode}" alt="${escapeHtml(isEn() ? (secondaryAura.en || secondaryAura.zh) : secondaryAura.zh)}">`;
        }
      }
      const buildHpPreviewParts = (u, isTargetEnemy) => {
        if (!isTargetEnemy || !combat || combat.status !== 'ongoing' || !activeActor || !selSkill || isSupSel || !window.DDCombat || typeof DDCombat.previewSkillImpact !== 'function') {
          return { barHtml: '', tagHtml: '', preview: null };
        }
        const pv = DDCombat.previewSkillImpact(combat, activeActor, selSkill, u);
        if (!pv) return { barHtml: '', tagHtml: '', preview: null };
        const mh = Math.max(1, u.maxHp || 1);
        const curPct = Math.max(0, Math.min(100, (u.hp / mh) * 100));
        const postMinPct = Math.max(0, Math.min(curPct, (pv.postHpMin / mh) * 100));
        const lossW = Math.max(0, curPct - postMinPct);
        const barHtml = lossW > 0
          ? `<div class="dd-hp-preview-loss${pv.lethalGuaranteed ? ' is-lethal' : ''}" style="left:${postMinPct.toFixed(1)}%;width:${lossW.toFixed(1)}%"></div>`
          : '';
        const dmgTxt = pv.minDmg === pv.maxDmg ? `-${pv.minDmg}` : `-${pv.minDmg}~${pv.maxDmg}`;
        let label = dmgTxt;
        if (pv.lethalGuaranteed) label = isEn() ? `💀 Lethal (${dmgTxt})` : `💀 斩杀 ${dmgTxt}`;
        else if (pv.lethalPossible) label = isEn() ? `💀 Kill? ${dmgTxt}` : `💀 可斩 ${dmgTxt}`;
        if (pv.shieldAbsorb > 0) label += ` 🛡️${pv.shieldAbsorb}`;
        if (pv.dotDmg > 0) label += isEn() ? ` +${pv.dotDmg}/rd` : ` +${pv.dotDmg}/回`;
        if (pv.reactionName) label += ` ⚡${escapeHtml(pv.reactionName)}`;
        const brkSt = getEnemyBreakPreviewState(u, selSkill);
        if (brkSt === 2) label += isEn() ? ' 💥BREAK!' : ' 💥破防!';
        else if (brkSt === 1) label += isEn() ? ' ⚡WK' : ' ⚡弱点';
        const tagCls = (pv.lethalGuaranteed ? ' is-lethal' : (pv.lethalPossible ? ' is-possible' : '')) + (brkSt === 2 ? ' is-break-ready' : '');
        const tagHtml = `<div class="dd-hp-preview-tag${tagCls}" data-preview-min="${pv.minDmg}" data-preview-max="${pv.maxDmg}" data-break-preview="${brkSt}">${label}</div>`;
        return { barHtml, tagHtml, preview: pv };
      };

      const visibleStatuses = activeStatuses.slice(0, 3);
      const overflowCount = activeStatuses.length - visibleStatuses.length;
      const statusBadgesHtml = visibleStatuses.map(s => {
        const lbl = isEn() ? s.en : s.zh;
        const cntTag = s.cnt > 0 ? `<span class="st-cnt">${s.cnt}</span>` : '';
        const ic = s.icon ? `<span class="st-emoji-ic">${s.icon}</span>` : (s.vfx ? `<img src="${resolveVfxPath(s.vfx)}" alt="${lbl}" onerror="this.outerHTML='<span class=st-emoji-ic>★</span>'">` : '<span class="st-emoji-ic">★</span>'); const ds = isEn() ? (s.descEn || '') : (s.descZh || ''); return `<span class="st-vfx-badge st-${s.tone}" data-st-label="${lbl}${s.cnt > 0 ? ' (' + s.cnt + ')' : ''}" data-st-desc="${ds}" title="${lbl}${ds ? '：' + ds : ''}">${ic}${cntTag}</span>`;
      }).join('') + (overflowCount > 0 ? `<span class="st-vfx-more" title="${activeStatuses.slice(3).map(s => isEn() ? s.en : s.zh).join(' / ')}">+${overflowCount}</span>` : '');

      const intentPillHtml = (!isHero && !u.dead && !u.isCorpse) ? renderEnemyIntentPillHtml(u) : '';
      const breakBadgeHtml = (!isHero && !u.dead && !u.isCorpse) ? renderEnemyBreakBadgeHtml(u) : '';
      const hasStCls = visibleStatuses.length > 0 ? ' has-statuses' : '';
      return `<div class="${cls}" data-unit-uid="${u.uid}">${arrow}<div class="unit-sprite-wrap${_ddoorWrapCls}${hasStCls}">${intentPillHtml}<div class="unit-statuses">${statusBadgesHtml}</div>${!isHero && !u.isCorpse ? '<div class="enemy-backdrop-glow" aria-hidden="true"></div>' : ''}${auraHtml}${(isHero && !u.isCorpse && window.DDChibiSvg) ? window.DDChibiSvg.renderHeroSvg(u) : `<img src="${u.isCorpse ? resolvePropPath('prop_corpse') : escapeHtml(u.sprite)}" class="unit-sprite" alt="${escapeHtml(u.zh_name)}">`}</div><div class="unit-pedestal"></div>${(() => { const _pv = buildHpPreviewParts(u, cls.includes('targetable') && !isHero); return `<div class="unit-bars">${_pv.tagHtml}<div class="u-name-tag">${escapeHtml(isEn() ? (u.en_name || u.zh_name) : u.zh_name)}</div><div class="dd-hp-row">${breakBadgeHtml}<div class="dd-hp-bar"><div class="dd-hp-trail" style="width:${hpPct}%"></div><div class="dd-hp-fill" style="width:${hpPct}%"></div>${_pv.barHtml}</div>${(!u.dead && !u.isCorpse && hpPct <= 35) ? `<span class="dd-hp-crit-num">${(hpPct <= 15 || u.deathsDoor) ? '<span class="dd-hp-dd-ico" aria-hidden="true">💀</span>' : ''}${Math.max(0, Math.round(u.hp))}</span>` : ''}</div>${stressHtml}</div>`; })()}<div class="unit-footer-badges">${(!isHero && Array.isArray(u.affixes) && u.affixes.length && window.DDCombat && DDCombat.DD_ENEMY_AFFIXES) ? `<div class="enemy-affix-row">${u.affixes.map(aid => { const af = DDCombat.DD_ENEMY_AFFIXES[aid]; return af ? `<span class="enemy-affix-badge" title="${escapeHtml(af.desc)}">${af.icon}${escapeHtml(isEn() ? af.en : af.zh)}</span>` : ''; }).join('')}</div>` : ''}${isHero && window.DDCombatTooltip && window.DDCombatTooltip.renderHeroSignatureBadgeHtml ? `<div class="u-sig-mech-row">${window.DDCombatTooltip.renderHeroSignatureBadgeHtml(u, combat, isEn())}</div>` : ''}${(window.DDBattlefieldPrimitives && combat) ? `<div class="u-bf-prim-row">` + (window.DDBattlefieldPrimitives.renderTileZoneBadgeHtml(combat, isHero ? 'hero' : 'enemy', u.rank) || '') + (window.DDBattlefieldPrimitives.renderUnitStanceBadgeHtml(u) || '') + (window.DDBattlefieldPrimitives.renderDelayedBombsBadgeHtml(u) || '') + (window.DDBattlefieldPrimitives.renderUnitLinksBadgeHtml(combat, u) || '') + `</div>` : ''}</div></div>`;
    }

    const heroes = combat
      ? combat.heroes.filter(u => !u.dead).sort((a, b) => b.rank - a.rank)
      : G.partyUids.map((uid, idx) => { const h = G.roster.find(x => x.uid === uid); return h ? Object.assign({ rank: idx + 1, maxHp: getHeroMaxHp(h) }, h) : null; }).filter(Boolean).sort((a, b) => b.rank - a.rank);
    const patchFormationInPlace = (container, units, isHeroSide) => {
      const existing = Array.from(container.children);
      const _curLang = G.lang || 'zh';
      const sameOrder = container.dataset.lang === _curLang && existing.length === units.length && existing.every((el, idx) =>
        el.dataset && el.dataset.unitUid === units[idx].uid &&
        el.classList.contains('corpse') === Boolean(units[idx].isCorpse)
      );
      if (!sameOrder) {
        container.dataset.lang = _curLang;
        container.innerHTML = units.map(u => unitHtml(u, isHeroSide)).join('');
        return;
      }
      units.forEach((u, idx) => {
        const el = existing[idx];
        const mh = u.maxHp || getHeroMaxHp(u) || 1;
        const hpPct = Math.max(0, Math.min(100, Math.round((u.hp / Math.max(1, mh)) * 100)));
        const fill = el.querySelector('.dd-hp-fill');
        const trail = el.querySelector('.dd-hp-trail');
        if (fill) fill.style.width = `${hpPct}%`;
        if (trail) trail.style.width = `${hpPct}%`;
        const isActive = Boolean(combat && combat.status === 'ongoing' && activeActor && activeActor.uid === u.uid);
        el.classList.toggle('active-turn', isActive);
        el.classList.remove('ddoor-tremble');
        const _ddSw = el.querySelector('.unit-sprite-wrap');
        if (_ddSw) {
          _ddSw.classList.toggle('ddoor-tremble', Boolean(u.deathsDoor && !u.dead));
          if (!u.dead && !u.isCorpse && !el.classList.contains('clash-attacker') && !el.classList.contains('clash-target') && !_ddSw.classList.contains('dd-keypose-active')) {
            if (el.style && el.style.opacity && el.style.opacity !== '1') el.style.opacity = '';
            if (el.style && el.style.visibility === 'hidden') el.style.visibility = '';
            if (_ddSw.style && _ddSw.style.opacity === '0') _ddSw.style.opacity = '';
            const _sImgs = _ddSw.querySelectorAll('img:not(.dd-rig-keypose-overlay):not(.dd-rig-walk-frame)');
            for (let _si = 0; _si < _sImgs.length; _si++) {
              if (_sImgs[_si].style && _sImgs[_si].style.opacity === '0') _sImgs[_si].style.opacity = '';
              if (_sImgs[_si].style && _sImgs[_si].style.visibility === 'hidden') _sImgs[_si].style.visibility = '';
            }
          }
        }
        el.classList.toggle('has-stealth', Boolean(u.stealth > 0));
        el.classList.toggle('dd-virtue-aura', Boolean(u.resolveState && u.resolveState.type === 'virtue'));
        el.classList.toggle('dd-afflict-aura', Boolean(u.resolveState && u.resolveState.type === 'affliction'));
        el.classList.toggle('boss-phase2', Boolean(u.tier === 'boss' && (u.phase || 1) >= 2));
        el.classList.toggle('selected-inspect', Boolean(isHeroSide && inspectHeroUid === u.uid));
        const inOngoing = Boolean(combat && combat.status === 'ongoing' && selSkill);
        const isEnTarget = Boolean(inOngoing && !isSupSel && !isHeroSide && !u.dead && DDCombat.unitCoversAnyRank(u, selSkill.targetRanks));
        const isAlTarget = Boolean(inOngoing && isSupSel && isHeroSide && !u.dead && (selSkill.targetScope !== 'self' || (activeActor && u.uid === activeActor.uid)));
        const isLowHp = !u.dead && !u.isCorpse && hpPct <= 35;
        const isCritHp = !u.dead && !u.isCorpse && (hpPct <= 15 || Boolean(u.deathsDoor));
        el.classList.toggle('hp-low', isLowHp);
        el.classList.toggle('hp-critical', isCritHp);
        const _hpRowEl = el.querySelector('.dd-hp-row');
        if (_hpRowEl) {
          let _critNum = _hpRowEl.querySelector('.dd-hp-crit-num');
          if (isLowHp) {
            const _hHtml = `${isCritHp ? '<span class="dd-hp-dd-ico" aria-hidden="true">💀</span>' : ''}${Math.max(0, Math.round(u.hp))}`;
            if (!_critNum) { _hpRowEl.insertAdjacentHTML('beforeend', `<span class="dd-hp-crit-num">${_hHtml}</span>`); }
            else if (_critNum.innerHTML !== _hHtml) { _critNum.innerHTML = _hHtml; }
          } else if (_critNum) {
            _critNum.remove();
          }
        }
        const _stEl = el.querySelector('.dd-stress-pips');
        if (_stEl && isHeroSide) {
          const _stV = u.stress || 0;
          _stEl.classList.toggle('stress-high', _stV >= 70);
          _stEl.classList.toggle('stress-crit', _stV >= 70);
          _stEl.classList.toggle('stress-quiet', _stV < 70);
          const _crk = _stEl.querySelector('.dd-stress-crack');
          if (_stV >= 70 && !_crk) _stEl.insertAdjacentHTML('beforeend', '<span class="dd-stress-crack" aria-hidden="true">⚡</span>');
          else if (_stV < 70 && _crk) _crk.remove();
        }
        const isRankCastValid = Boolean(inOngoing && isHeroSide && !u.dead && DDCombat.unitCoversAnyRank(u, selSkill.fromRanks));
        el.classList.toggle('rank-cast-valid', isRankCastValid);
        el.classList.toggle('targetable', isEnTarget);
        el.classList.toggle('ally-targetable', isAlTarget);
        if (isEnTarget || isAlTarget) {
          el.setAttribute('role', 'button');
          el.setAttribute('tabindex', '0');
        } else {
          el.removeAttribute('role');
          el.removeAttribute('tabindex');
        }
        const existingArrow = el.querySelector('.target-arrow');
        if (isEnTarget || isAlTarget) {
          const arrowCls = isEnTarget ? 'target-arrow enemy' : 'target-arrow ally';
          if (!existingArrow) el.insertAdjacentHTML('afterbegin', `<div class="${arrowCls}">▼</div>`);
          else { existingArrow.className = arrowCls; existingArrow.textContent = '▼'; }
        } else if (existingArrow) {
          existingArrow.remove();
        }
        const _hpBar = el.querySelector('.dd-hp-bar');
        const _uBars = el.querySelector('.unit-bars');
        if (_hpBar) _hpBar.querySelectorAll('.dd-hp-preview-loss').forEach(n => n.remove());
        if (_uBars) _uBars.querySelectorAll('.dd-hp-preview-tag').forEach(n => n.remove());
        if (isEnTarget && !isHeroSide && activeActor && selSkill && !isSupSel && window.DDCombat && typeof DDCombat.previewSkillImpact === 'function') {
          const _pv = DDCombat.previewSkillImpact(combat, activeActor, selSkill, u);
          if (_pv && _hpBar && _uBars) {
            const _mh = Math.max(1, u.maxHp || 1);
            const _curP = Math.max(0, Math.min(100, (u.hp / _mh) * 100));
            const _postP = Math.max(0, Math.min(_curP, (_pv.postHpMin / _mh) * 100));
            const _lossW = Math.max(0, _curP - _postP);
            if (_lossW > 0) _hpBar.insertAdjacentHTML('beforeend', `<div class="dd-hp-preview-loss${_pv.lethalGuaranteed ? ' is-lethal' : ''}" style="left:${_postP.toFixed(1)}%;width:${_lossW.toFixed(1)}%"></div>`);
            const _dmgTxt = _pv.minDmg === _pv.maxDmg ? `-${_pv.minDmg}` : `-${_pv.minDmg}~${_pv.maxDmg}`;
            let _lbl = _dmgTxt;
            if (_pv.lethalGuaranteed) _lbl = isEn() ? `💀 Lethal (${_dmgTxt})` : `💀 斩杀 ${_dmgTxt}`;
            else if (_pv.lethalPossible) _lbl = isEn() ? `💀 Kill? ${_dmgTxt}` : `💀 可斩 ${_dmgTxt}`;
            if (_pv.shieldAbsorb > 0) _lbl += ` 🛡️${_pv.shieldAbsorb}`;
            if (_pv.dotDmg > 0) _lbl += isEn() ? ` +${_pv.dotDmg}/rd` : ` +${_pv.dotDmg}/回`;
            if (_pv.reactionName) _lbl += ` ⚡${escapeHtml(_pv.reactionName)}`;
            const _brkSt = getEnemyBreakPreviewState(u, selSkill);
            if (_brkSt === 2) _lbl += isEn() ? ' 💥BREAK!' : ' 💥破防!';
            else if (_brkSt === 1) _lbl += isEn() ? ' ⚡WK' : ' ⚡弱点';
            const _tCls = (_pv.lethalGuaranteed ? ' is-lethal' : (_pv.lethalPossible ? ' is-possible' : '')) + (_brkSt === 2 ? ' is-break-ready' : '');
            _uBars.insertAdjacentHTML('afterbegin', `<div class="dd-hp-preview-tag${_tCls}" data-preview-min="${_pv.minDmg}" data-preview-max="${_pv.maxDmg}" data-break-preview="${_brkSt}">${_lbl}</div>`);
          }
        }
        if (isHeroSide) {
          const sigEl = el.querySelector('.u-sig-mech-row');
          if (sigEl && window.DDCombatTooltip && window.DDCombatTooltip.renderHeroSignatureBadgeHtml) sigEl.innerHTML = window.DDCombatTooltip.renderHeroSignatureBadgeHtml(u, combat, isEn());
          const pipsEl = el.querySelector('.dd-stress-pips');
          if (pipsEl) {
            const st = u.stress || 0;
            pipsEl.classList.toggle('stress-crit', st >= 80);
            const pips = pipsEl.children;
            for (let pi = 0; pi < pips.length; pi++) {
              const i1 = pi + 1;
              pips[pi].className = 'spip ' + (st >= 100 + i1 * 10 ? 'over' : (st >= i1 * 10 ? 'filled' : ''));
            }
          }
        }
                const bfpEl = el.querySelector('.u-bf-prim-row');
        if (bfpEl && window.DDBattlefieldPrimitives && combat) {
          bfpEl.innerHTML =
            (window.DDBattlefieldPrimitives.renderTileZoneBadgeHtml(combat, isHeroSide ? 'hero' : 'enemy', u.rank) || '') +
            (window.DDBattlefieldPrimitives.renderUnitStanceBadgeHtml(u) || '') +
            (window.DDBattlefieldPrimitives.renderDelayedBombsBadgeHtml(u) || '') +
            (window.DDBattlefieldPrimitives.renderUnitLinksBadgeHtml(combat, u) || '');
        }
        const activeStatuses = collectUnitStatuses(u);
        const _swForIntent = el.querySelector('.unit-sprite-wrap');
        if (_swForIntent) {
          _swForIntent.classList.toggle('has-statuses', activeStatuses.length > 0);
          if (!isHeroSide) {
            const _oldInt = _swForIntent.querySelector('.dd-intent-pill');
            const _intSig = u.nextIntent ? `${isEn() ? 1 : 0}|${u.nextIntent.type}|${u.nextIntent.estDmg}|${u.nextIntent.isBroken ? 1 : 0}` : '';
            if (el.dataset.intSig !== _intSig) {
              el.dataset.intSig = _intSig;
              if (_oldInt) _oldInt.remove();
              const _newIntHtml = renderEnemyIntentPillHtml(u);
              if (_newIntHtml) _swForIntent.insertAdjacentHTML('afterbegin', _newIntHtml);
            }
          }
        }
        if (!isHeroSide) {
          const _hpRow = el.querySelector('.dd-hp-row');
          if (_hpRow) {
            const _brkSig = `${isEn() ? 1 : 0}|${u.breakShieldMax || 0}|${u.breakShield || 0}|${u.isBroken ? 1 : 0}`;
            if (el.dataset.brkSig !== _brkSig) {
              el.dataset.brkSig = _brkSig;
              const _oldBrk = _hpRow.querySelector('.dd-break-badge');
              if (_oldBrk) _oldBrk.remove();
              const _newBrkHtml = renderEnemyBreakBadgeHtml(u);
              if (_newBrkHtml) _hpRow.insertAdjacentHTML('afterbegin', _newBrkHtml);
            }
          }
        }
        const stSig = (isEn() ? '1' : '0') + '|' + activeStatuses.map(s => `${s.vfx}:${s.cnt}:${s.mode}:${s.tone}`).join(',');
        if (el.dataset.stSig === stSig) return;
        el.dataset.stSig = stSig;
        const stBox = el.querySelector('.unit-statuses');
        if (stBox) {
          const vis = activeStatuses.slice(0, 4);
          const ov = activeStatuses.length - vis.length;
          stBox.innerHTML = vis.map(s => {
            const lbl = isEn() ? s.en : s.zh;
            const cntTag = s.cnt > 0 ? `<span class="st-cnt">${s.cnt}</span>` : '';
            return `<span class="st-vfx-badge st-${s.tone}" title="${lbl}${s.cnt > 0 ? ' (' + s.cnt + ')' : ''}"><img src="${resolveVfxPath(s.vfx)}" alt="${lbl}">${cntTag}</span>`;
          }).join('') + (ov > 0 ? `<span class="st-vfx-more">+${ov}</span>` : '');
        }
        const wrap = el.querySelector('.unit-sprite-wrap');
        if (wrap) {
          wrap.querySelectorAll('.unit-status-aura').forEach(a => a.remove());
          if (activeStatuses.length > 0) {
            const primaryAura = activeStatuses[0];
            wrap.insertAdjacentHTML('afterbegin', `<img src="${resolveVfxPath(primaryAura.vfx)}" class="unit-status-aura aura-${primaryAura.mode}" alt="${escapeHtml(isEn() ? (primaryAura.en || primaryAura.zh) : primaryAura.zh)}">`);
            const secondaryAura = activeStatuses.find((s, sIdx) => sIdx > 0 && s.mode !== primaryAura.mode);
            if (secondaryAura) {
              wrap.insertAdjacentHTML('afterbegin', `<img src="${resolveVfxPath(secondaryAura.vfx)}" class="unit-status-aura aura-${secondaryAura.mode}" alt="${escapeHtml(isEn() ? (secondaryAura.en || secondaryAura.zh) : secondaryAura.zh)}">`);
            }
          }
        }
      });
    };
    patchFormationInPlace(heroEl, heroes, true); if (window.DDEvents) DDEvents.emit('stage:rendered', { heroEl });

    if (window.DDTurnOrderStatusUX && typeof window.DDTurnOrderStatusUX.renderTurnOrderStrip === 'function') window.DDTurnOrderStatusUX.renderTurnOrderStrip(combat);
    const bossWrap = document.getElementById('bossHpBarWrap');
    if (combat && combat.status === 'ongoing') {
      const aliveEnemies = combat.enemies.filter(u => !u.dead).sort((a, b) => a.rank - b.rank);
      patchFormationInPlace(enemyEl, aliveEnemies, false);
      const bossU = combat.enemies.find(u => !u.dead && !u.isCorpse && u.tier === 'boss');
      if (bossWrap && bossU) {
        bossWrap.classList.remove('hidden');
        const _bossDispName = isEn() ? (bossU.en_name || bossU.zh_name) : bossU.zh_name;
        const _bossPhaseTag = (bossU.phase || 1) >= 2 ? (isEn() ? ' [P2]' : '【二阶段】') : '';
        document.getElementById('bossHpName').textContent = `👑 ${_bossDispName}${_bossPhaseTag}`;
        const _bossBrkTxt = (bossU.breakShieldMax > 0) ? (bossU.isBroken ? (isEn() ? ' · 💥BREAK!' : ' · 💥破防!') : ` · 🛡️${bossU.breakShield}/${bossU.breakShieldMax}`) : '';
        document.getElementById('bossHpVal').textContent = `${bossU.hp} / ${bossU.maxHp}${_bossBrkTxt}`;
        const _bPct = Math.max(0, Math.min(100, Math.round((bossU.hp / Math.max(1, bossU.maxHp)) * 100)));
        const _bFill = document.getElementById('bossHpFill');
        _bFill.style.width = `${_bPct}%`;
        const _bTrack = _bFill.parentElement;
        if (_bTrack) _bTrack.querySelectorAll('.dd-hp-preview-loss').forEach(n => n.remove());
        const _oldBTag = document.getElementById('bossHpPreviewTag');
        if (_oldBTag) _oldBTag.remove();
        const _bossTargetable = Boolean(activeActor && selSkill && !isSupSel && DDCombat.unitCoversAnyRank(bossU, selSkill.targetRanks) && typeof DDCombat.previewSkillImpact === 'function');
        if (_bossTargetable) {
          const _bpv = DDCombat.previewSkillImpact(combat, activeActor, selSkill, bossU);
          if (_bpv) {
            const _bmh = Math.max(1, bossU.maxHp || 1);
            const _bCur = Math.max(0, Math.min(100, (bossU.hp / _bmh) * 100));
            const _bPost = Math.max(0, Math.min(_bCur, (_bpv.postHpMin / _bmh) * 100));
            const _bLoss = Math.max(0, _bCur - _bPost);
            if (_bTrack && _bLoss > 0) {
              _bTrack.insertAdjacentHTML('beforeend', `<div class="dd-hp-preview-loss${_bpv.lethalGuaranteed ? ' is-lethal' : ''}" style="left:${_bPost.toFixed(1)}%;width:${_bLoss.toFixed(1)}%"></div>`);
            }
            const _bDmgTxt = _bpv.minDmg === _bpv.maxDmg ? `-${_bpv.minDmg}` : `-${_bpv.minDmg}~${_bpv.maxDmg}`;
            let _bLbl = _bpv.lethalGuaranteed ? (isEn() ? `💀 Lethal ${_bDmgTxt}` : `💀 斩杀 ${_bDmgTxt}`) : (_bpv.lethalPossible ? (isEn() ? `💀 Kill? ${_bDmgTxt}` : `💀 可斩 ${_bDmgTxt}`) : _bDmgTxt);
            const _bBrkSt = getEnemyBreakPreviewState(bossU, selSkill);
            if (_bBrkSt === 2) _bLbl += isEn() ? ' 💥BREAK!' : ' 💥破防!';
            else if (_bBrkSt === 1) _bLbl += isEn() ? ' ⚡WK' : ' ⚡弱点';
            const _bValEl = document.getElementById('bossHpVal');
            if (_bValEl) _bValEl.insertAdjacentHTML('afterend', `<span id="bossHpPreviewTag" class="dd-boss-hp-preview-tag${_bpv.lethalGuaranteed ? ' is-lethal' : ''}${_bBrkSt === 2 ? ' is-break-ready' : ''}" data-break-preview="${_bBrkSt}">${_bLbl}</span>`);
          }
        }
      } else if (bossWrap) { bossWrap.classList.add('hidden'); }
      try { const _staleOv = document.getElementById('ddSettlementOverlay'); if (_staleOv && _staleOv.parentNode) _staleOv.parentNode.removeChild(_staleOv); if (document.body) document.body.classList.remove('dd-settlement-open'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    } else {
      if (bossWrap) bossWrap.classList.add('hidden');
      try { const _ts2 = document.getElementById('ddTurnTacticalStrip'); if (_ts2) { _ts2.innerHTML = ''; _ts2.style.display = 'none'; } } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      const _clearHoverPopoversForSettlement = () => {
        try {
          if (window.DDCombatTooltip && typeof window.DDCombatTooltip.hideStatusPopover === 'function') window.DDCombatTooltip.hideStatusPopover(true);
          document.querySelectorAll('#ddStatusHoverPop, .dd-touch-tip, .dd-torch-intel-pop, #ddTouchTooltip').forEach(el => {
            el.classList.remove('visible', 'show', 'open');
            el.setAttribute('aria-hidden', 'true');
            el.style.display = 'none';
          });
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      };
      const _clearSettlementOverlay = () => {
        try {
          const old = document.getElementById('ddSettlementOverlay');
          if (old && old.parentNode) old.parentNode.removeChild(old);
          if (document.body) document.body.classList.remove('dd-settlement-open');
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      };
      window._ddClearSettlementOverlay = _clearSettlementOverlay;
      const _mountSettlementOverlay = (innerHtml) => {
        _clearHoverPopoversForSettlement();
        let ov = document.getElementById('ddSettlementOverlay');
        if (!ov) {
          ov = document.createElement('div');
          ov.id = 'ddSettlementOverlay';
          ov.className = 'corridor-prop-box dd-settlement-modal';
          ov.setAttribute('role', 'dialog');
          ov.setAttribute('aria-modal', 'true');
        }
        if (ov.parentNode !== document.body) document.body.appendChild(ov);
        if (document.body) document.body.classList.add('dd-settlement-open');
        ov.innerHTML = innerHtml;
        return ov;
      };
      if (combat && combat.status === 'victory') {
      try { document.querySelectorAll('.dd-r91-link-beam,.dd-r91-tile-wave,.dd-r91-stage2-burst,.dd-r91-stance-flash,.dd-r91-bomb-blast,.vfx-img-burst').forEach(el => el.remove()); const _fs = document.getElementById('ddFormulaStrip'); if (_fs) { _fs.innerHTML = ''; } } catch (_eClr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eClr); }
      const isBoss = combat._encType === 'boss';
      if (isBoss) {
        _vfxParticles.length = 0;
        const nb = document.getElementById('narrationBanner');
        if (nb) nb.classList.remove('show');
      }
      const _nbV = document.getElementById('narrationBanner'); if (_nbV) _nbV.classList.remove('show');
      enemyEl.innerHTML = '';
      const _ovV = _mountSettlementOverlay(`<div class="prop-card" style="${isBoss ? 'border:2.5px solid #ffd166;box-shadow:0 0 32px rgba(255,209,102,0.45),0 14px 36px rgba(0,0,0,0.88);' : ''}">
        <div class="prop-card-body">
          ${isBoss ? `<img class="prop-art-img" src="${resolvePropPath('prop_expedition_victory')}" style="width:240px;height:135px;border-radius:12px;border:2px solid #ffd166;" alt="victory">` : `<div class="prop-icon-big">🏆</div>`}
          <div class="prop-title">${isBoss ? (isEn() ? '👑 Boss Slain!' : '👑 区域 Boss 讨伐大捷！') : (isEn() ? 'Victory!' : '战斗大捷！')}</div>
          ${(() => {
            const gs = combat._goldSummary || { delta: 0, reasonZh: '战利品', reasonEn: 'Loot' };
            const sign = gs.delta >= 0 ? '+' : '-';
            const col = gs.delta >= 0 ? '#7ef5b8' : '#ff8a8a';
            const bg = gs.delta >= 0 ? 'rgba(126,245,184,0.14)' : 'rgba(255,138,138,0.14)';
            const bd = gs.delta >= 0 ? 'rgba(126,245,184,0.45)' : 'rgba(255,138,138,0.45)';
            return `<div class="settlement-gold-delta" data-gold-delta="${sign}${Math.abs(gs.delta)}" style="margin:6px 0 4px;padding:4px 10px;border-radius:8px;background:${bg};border:1px solid ${bd};font-size:12px;font-weight:900;color:${col};">🪙 ${sign}${Math.abs(gs.delta)}G（${isEn() ? gs.reasonEn : gs.reasonZh}）<span style="color:#d6cef2;font-weight:600;margin-left:6px;">${isEn() ? 'Total' : '当前'} ${G.gold}G</span></div>`;
          })()}
          <div class="prop-desc">${isBoss ? (isEn() ? 'Boss defeated! All loot and heirlooms have been settled back to the Hamlet!' : '首领已伏诛！全部战利品与传家宝已全额结算带回城镇！') : (isEn() ? 'Loot added to the Pending Bag (extract safely or slay the Boss to keep).' : '战利品已收入待结算袋（安全撤离或斩杀首领后带回）')}</div>
        </div>
        <div class="prop-actions"><button class="q-btn q-btn-gold" id="btnCloseVictory" style="min-height:48px;min-width:148px;">${isBoss ? (isEn() ? '🏰 Return' : '🏰 凯旋回城') : (isEn() ? '➡ Continue' : '➡ 继续探索')}</button></div>
      </div>`);
      document.getElementById('btnCloseVictory').onclick = (ev) => {
        const _bv = ev && ev.currentTarget; if (animBusy || (_bv && _bv._clicked)) return; if (_bv) { _bv._clicked = true; _bv.disabled = true; }
        _clearSettlementOverlay();
        if (window._ddWalkRaf) { cancelAnimationFrame(window._ddWalkRaf); window._ddWalkRaf = 0; }
        if (combat && !combat._settled) handleCombatFinished();
        if (isBoss) { G.exp = null; combat = null; persist(); showHamlet('secStagecoach'); }
        else { combat = null; setMobileHudCol('hudRightCol'); renderDungeonAll(); }
      };
      if (window.DDVictoryMvpSummary && typeof window.DDVictoryMvpSummary.injectVictoryCard === 'function') {
        window.DDVictoryMvpSummary.injectVictoryCard(_ovV);
      }
    } else if (combat && combat.status === 'defeat') {
      const _nbD = document.getElementById('narrationBanner'); if (_nbD) _nbD.classList.remove('show');
      try {
        document.querySelectorAll('#ddMechToastHost .dd-mech-toast, .dd-mech-toast-host .dd-mech-toast, .dd-primitive-callout, .dd-ambush-banner, #ddStoryboardBanner, #ddResonancePill, #ddOverheatPill').forEach(el => {
          if (el.id === 'ddResonancePill' || el.id === 'ddOverheatPill') el.style.display = 'none';
          else el.remove();
        });
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      enemyEl.innerHTML = '';
      const _ovD = _mountSettlementOverlay(`<div class="prop-card">
        <div class="prop-card-body">
          <div class="prop-icon-big">💀</div>
          <div class="prop-title">${isEn() ? 'Retreated' : '远征受挫'}</div>
          ${(() => {
            const gs = combat._goldSummary || { delta: 0, loot: 0, loss: 0, reasonZh: '撤退与修理损耗', reasonEn: 'Retreat & Repair' };
            const sign = gs.delta < 0 ? '-' : '+';
            const col = gs.delta < 0 ? '#ff8a8a' : '#7ef5b8';
            const bg = gs.delta < 0 ? 'rgba(255,138,138,0.14)' : 'rgba(126,245,184,0.14)';
            const bd = gs.delta < 0 ? 'rgba(255,138,138,0.45)' : 'rgba(126,245,184,0.45)';
            const salvNote = gs.loss > 0 && gs.loot > 0 ? ` · <span style="color:#7ef5b8;">+${gs.loot}G（${isEn() ? 'Salvaged' : '抢救战利品'}）</span>` : '';
            return `<div class="settlement-gold-delta" data-gold-delta="${sign}${Math.abs(gs.delta)}" style="margin:6px 0 4px;padding:4px 10px;border-radius:8px;background:${bg};border:1px solid ${bd};font-size:12px;font-weight:900;color:${col};">🪙 ${sign}${Math.abs(gs.delta)}G（${isEn() ? gs.reasonEn : gs.reasonZh}）${salvNote}<span style="color:#d6cef2;font-weight:600;margin-left:6px;">${isEn() ? 'Total' : '当前'} ${G.gold}G</span></div>`;
          })()}
        </div>
        <div class="prop-actions"><button class="q-btn q-btn-coral" id="btnDefeatReturn" style="min-height:48px;min-width:148px;">${isEn() ? '🏰 Hamlet' : '🏰 返回城镇'}</button></div>
      </div>`);
      document.getElementById('btnDefeatReturn').onclick = () => { _clearSettlementOverlay(); if (combat && !combat._settled) handleCombatFinished(); G.exp = null; combat = null; persist(); showHamlet('secStagecoach'); };
      if (window.DDCombatTacticalPreview && typeof window.DDCombatTacticalPreview.injectDefeatAdvisor === 'function') {
        window.DDCombatTacticalPreview.injectDefeatAdvisor(_ovD);
      }
      } else {
        _clearSettlementOverlay();
        renderExplorationProp(enemyEl);
      }
    }

    heroEl.querySelectorAll('.dd-unit').forEach(el => {
      el.onclick = () => {
        const uid = el.dataset.unitUid;
        if (combat && combat.status === 'ongoing' && el.classList.contains('ally-targetable') && activeActor && selSkill && !animBusy) {
          selectedSkillId = null;
          armedAoeSkillId = null;
          executeSingleStepAnimated({ action: 'skill', skill: selSkill, targetUid: uid }, () => runUntilHeroTurnAnimated());
          return;
        }
        inspectHeroUid = uid;
        renderDungeonAll();
      };
      el.ondblclick = () => {
        const uObj = heroes.find(x => x.uid === el.dataset.unitUid);
        if (uObj) openUnitDetailModal(uObj);
      };
    });
    enemyEl.querySelectorAll('.dd-unit').forEach(el => {
      el.onclick = () => {
        const uid = el.dataset.unitUid;
        if (el.classList.contains('targetable') && activeActor && selSkill && !animBusy) {
          selectedSkillId = null;
          armedAoeSkillId = null;
          executeSingleStepAnimated({ action: 'skill', skill: selSkill, targetUid: uid }, () => runUntilHeroTurnAnimated());
          return;
        }
        if (combat && combat.status === 'ongoing' && activeActor && selSkill && !animBusy) {
          const msg = isEn() ? 'Invalid target — select a highlighted target first' : '该目标不在射程内，请先选上方高亮合法目标';
          const descEl = document.getElementById('hudSkillDesc');
          if (descEl) { const _skN = isEn() ? (selSkill.en_name || selSkill.en || selSkill.nameEn || selSkill.name) : selSkill.name; const _skD = isEn() ? (selSkill.en_desc || selSkill.descEn || selSkill.enDesc || selSkill.desc || '') : (selSkill.desc || ''); descEl.innerHTML = `<span><b style="color:var(--gold-hi)">${escapeHtml(_skN)}</b>${isEn() ? ': ' : '：'}${window.DDFormatSkillDescHtml ? window.DDFormatSkillDescHtml(_skD) : escapeHtml(_skD)}</span><span style="color:#ff99ac;white-space:nowrap">⚠️ ${msg}</span>`; }
          showBanner(`${msg}`, true);
          return;
        }
        const eObj = combat && combat.enemies.find(x => x.uid === uid);
        if (eObj && !eObj.isCorpse) openUnitDetailModal(eObj);
      };
    });
    const mwf = document.getElementById('mobileWalkFloat');
    if (mwf) {
      const _hasInteractiveProp = !!document.querySelector('#enemyFormation .prop-card .prop-actions button');
      const _inCamp = !!(G.exp && G.exp.activeCamp);
      mwf.classList.toggle('show-mobile', !(combat && combat.status === 'ongoing') && !_inCamp && !_hasInteractiveProp);
    }
  }

  function renderExplorationProp(container) { try { const _fs = document.getElementById('ddFormulaStrip'); if (_fs) { _fs.innerHTML = ''; } } catch (_eF) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eF); }
    const exp = G.exp, map = exp.map;
    if (map.inRoom) {
      const room = map.rooms[map.roomId];
      const links = getAdjacentLinks(map, room.id);
      if (exp.activeCamp && window.DDSystems) {
        const ac = exp.activeCamp;
        container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card" style="max-width:620px;width:96%;">
          <img class="prop-art-img" src="${resolvePropPath('prop_camp')}" alt="camp" style="width:74px;height:74px;">
          <div class="prop-title">${isEn() ? `🏕️ Campfire · Respite: ${ac.points} / 12 ${ac.guarded ? '· 👁️ Night Watch Active' : '· ⚠️ Unguarded (35% Ambush)'}` : `🏕️ 篝火扎营 · 剩余休整点：${ac.points} / 12 ${ac.guarded ? '· 👁️ 已守夜防伏击' : '· ⚠️ 未守夜(35%夜袭)'}`}</div>
          <div class="prop-lore">${isEn() ? '"Crackling flames hold back the watching dark. Spend your 12 Respite Points wisely — without a watch, claws strike in the night."' : '“跃动的柴火暂时逼退了石墙外窥伺的阴影。分配这来之不易的 12 点休整时光——若无人守夜，黑夜中的利爪随时可能扑来。”'}</div>
          <div class="camp-skill-grid">
            ${DDSystems.DD_CAMP_SKILLS.map(sk => {
              const used = ac.used.includes(sk.id);
              const dis = used || ac.points < sk.cost;
              const _skName = isEn() ? (sk.en || sk.zh) : sk.zh;
              const _skDesc = isEn() ? (sk.descEn || sk.desc || '') : (sk.desc || '');
              return `<button class="camp-skill-btn" data-camp-sk="${sk.id}" ${dis ? 'disabled' : ''}>
                <div style="font-weight:900;color:#ffe799;">${sk.icon} ${_skName}${isEn() ? ` (${sk.cost} pts)` : `（${sk.cost}点）`}${used ? ' ✅' : ''}</div>
                <div style="opacity:.94;margin-top:3px;font-size:12.5px;line-height:1.48;">${isEn() ? escapeHtml(_skDesc) : (window.DDFormatSkillDescHtml ? window.DDFormatSkillDescHtml(_skDesc) : escapeHtml(_skDesc))}</div>
              </button>`;
            }).join('')}
          </div>
          <div class="prop-actions">
            <button class="q-btn q-btn-gold" id="btnFinishCamp">${isEn() ? '🌙 Finish Camp & Continue' : '🌙 结束扎营并入睡，继续前进'}</button>
          </div>
        </div></div>`;
        container.querySelectorAll('[data-camp-sk]').forEach(btn => {
          btn.onclick = () => {
            const sk = DDSystems.DD_CAMP_SKILLS.find(x => x.id === btn.dataset.campSk);
            if (!exp.activeCamp || !sk || ac.points < sk.cost || ac.used.includes(sk.id)) return;
            ac.points -= sk.cost;
            ac.used.push(sk.id);
            exp.hasUsedSupplyOrCamp = true;
            if (sk.preventAmbush) ac.guarded = true;
            if (sk.torch) exp.torch = Math.min(100, (exp.torch || 0) + sk.torch);
            G.partyUids.forEach(uid => {
              const h = G.roster.find(x => x.uid === uid);
              if (!h) return;
              if (sk.cureInjury) h.injured = false;
              if (sk.healPct) h.hp = Math.min(getHeroMaxHp(h), h.hp + Math.round(getHeroMaxHp(h) * sk.healPct));
              if (sk.stressHeal) { h.stress = Math.max(0, (h.stress || 0) - sk.stressHeal); if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') h.resolveState = null; }
              if (sk.cureDisease) h.diseases = [];
            });
            if (sk.bondDelta) {
              if (!G.bonds) G.bonds = {};
              for (let a = 0; a < G.partyUids.length; a++) {
                for (let b = a + 1; b < G.partyUids.length; b++) DDSystems.adjustBond(G.bonds, G.partyUids[a], G.partyUids[b], sk.bondDelta);
              }
            }
            if (sk.buff) {
              if (!Array.isArray(exp.campBuffs)) exp.campBuffs = [];
              exp.campBuffs = exp.campBuffs.filter(b => b._skId !== sk.id); exp.campBuffs.push(Object.assign({ _skId: sk.id }, sk.buff));
            }
            showBanner(isEn() ? `${sk.icon} Used Camp Skill [${sk.en || sk.zh}]!` : `${sk.icon} 施放扎营技能【${sk.zh}】！`);
            persist(); renderDungeonAll();
          };
        });
        document.getElementById('btnFinishCamp').onclick = () => {
          if (!exp.activeCamp) return; const wasGuarded = ac.guarded;
          exp.activeCamp = null;
          exp.torch = Math.max(exp.torch || 0, 75);
          if (!wasGuarded && Math.random() < 0.35) {
            exp.torch = 20;
            addExpLog(isEn() ? '⚠️ No Night Watch posted! Ambushed in the dark!' : '⚠️ 未布置守夜警戒！夜间遭到怪物伏击！');
            persist();
            startStageCombat('normal', () => {}, { forceAmbush: true });
            return;
          }
          showBanner(wasGuarded ? (isEn() ? '🌙 Night Watch kept the camp safe! Buffs active.' : '🌙 守夜平安度过黑夜！扎营增益已生效。') : (isEn() ? '🌙 Rested safely; party is ready to march!' : '🌙 安然入眠，全队恢复整备完毕！'));
          persist(); renderDungeonAll();
        };
        if (window.DDCampfireTriageAdvisor && typeof window.DDCampfireTriageAdvisor.enhanceCampfireCard === 'function') {
          window.DDCampfireTriageAdvisor.enhanceCampfireCard(container, G, {
            campSkills: DDSystems.DD_CAMP_SKILLS,
            getHeroMaxHp,
            onApplyPlan: (ids) => {
              let applied = 0;
              for (const sid of ids) {
                const sk = DDSystems.DD_CAMP_SKILLS.find(x => x.id === sid);
                if (!exp.activeCamp || !sk || ac.points < sk.cost || ac.used.includes(sk.id)) continue;
                ac.points -= sk.cost;
                ac.used.push(sk.id);
                exp.hasUsedSupplyOrCamp = true;
                if (sk.preventAmbush) ac.guarded = true;
                if (sk.torch) exp.torch = Math.min(100, (exp.torch || 0) + sk.torch);
                G.partyUids.forEach(uid => {
                  const h = G.roster.find(x => x.uid === uid);
                  if (!h) return;
                  if (sk.cureInjury) h.injured = false;
                  if (sk.healPct) h.hp = Math.min(getHeroMaxHp(h), h.hp + Math.round(getHeroMaxHp(h) * sk.healPct));
                  if (sk.stressHeal) { h.stress = Math.max(0, (h.stress || 0) - sk.stressHeal); if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') h.resolveState = null; }
                  if (sk.cureDisease) h.diseases = [];
                });
                if (sk.bondDelta) {
                  if (!G.bonds) G.bonds = {};
                  for (let a = 0; a < G.partyUids.length; a++) {
                    for (let b = a + 1; b < G.partyUids.length; b++) DDSystems.adjustBond(G.bonds, G.partyUids[a], G.partyUids[b], sk.bondDelta);
                  }
                }
                if (sk.buff) {
                  if (!Array.isArray(exp.campBuffs)) exp.campBuffs = [];
                  exp.campBuffs = exp.campBuffs.filter(b => b._skId !== sk.id); exp.campBuffs.push(Object.assign({ _skId: sk.id }, sk.buff));
                }
                applied++;
              }
              if (applied > 0) {
                showBanner(isEn() ? `Applied ${applied} recommended camp skill(s)!` : `已一键执行 ${applied} 项推荐扎营技能！`);
                persist(); renderDungeonAll();
              }
            }
          });
        }
        return;
      }
            if (room.type === 'peddler') {
        const _pBtn = (k, cost, qty, cls, label, cap) => { const used = (room._bought && room._bought[k]) || 0, sold = used >= cap, tail = sold ? (isEn() ? 'Sold Out' : '已售罄') : (cap === 1 ? (isEn() ? `${cost}🪙·Max 1` : `${cost}🪙·限1次`) : `${cost}🪙·${cap - used}/${cap}`); return `<button class="q-btn ${cls}${sold ? ' is-sold-out' : ''}" data-buy="${k}:${cost}:${qty}" ${sold ? 'data-sold-out="1" aria-disabled="true" disabled' : ''}>${label} (${tail})</button>`; };
        container.innerHTML = `
          <div class="corridor-prop-box"><div class="prop-card">
            <img class="prop-art-img" src="${resolvePropPath('prop_merchant')}" alt="peddler">
            <div class="prop-title">${isEn() ? `🛒 Lantern Peddler (Gold: ${G.gold} 🪙)` : `🛒 提灯游商密室（持有 ${G.gold} 🪙）`}</div>
            <div class="prop-lore">${isEn() ? '"Eyes gleam beneath a lantern-lit hood; his clinking vials and rations are the only honest lifeline in the abyss."' : '“兜帽下的双眼在昏黄提灯中微微发亮，他背囊里叮当作响的药瓶与干粮，是深渊里唯一明码标价的生机。”'}</div>
            <div class="prop-desc">${isEn() ? 'Restock Torches, Food, Shovels, Skeleton Keys, and Firewood before descending.' : '补充火把、干粮、铁铲、万能钥匙与扎营柴火，为深入下层做好万全准备。'}</div>
            <div class="prop-actions">
              ${_pBtn('torch', 45, 3, 'q-btn-gold', isEn() ? '🔥 Torch×3' : '🔥 火把×3', 3)}
              ${_pBtn('food', 40, 4, 'q-btn-mint', isEn() ? '🍖 Food×4' : '🍖 食物×4', 3)}
              ${_pBtn('shovel', 50, 2, '', isEn() ? '⛏️ Shovel×2' : '⛏️ 铁铲×2', 3)}
              ${_pBtn('key', 180, 2, 'q-btn-gold', isEn() ? '🗝️ Key×2' : '🗝️ 钥匙×2', 1)}
              ${_pBtn('firewood', 160, 1, '', isEn() ? '🪵 Firewood×1' : '🪵 柴火×1', 1)}
              <button class="q-btn q-btn-cream" id="btnPeddlerEquip">${isEn() ? '🛡️ Equip' : '🛡️ 整备换装'}</button><button class="q-btn q-btn-gold" id="btnPeddlerLeave">${isEn() ? '➡ Continue' : '➡ 离开继续'}</button>
            </div>
          </div></div>`;
        container.querySelectorAll('[data-buy]').forEach(b => {
          b.onclick = () => {
            if (b.disabled || b.dataset.soldOut === '1' || !b.dataset.buy || !exp || !exp.supplies) return;
            const [k, cost, qty] = b.dataset.buy.split(':');
            if (!room._bought) room._bought = {};
            const _cap = (k === 'firewood' || k === 'key') ? 1 : 3;
            if ((room._bought[k] || 0) >= _cap) { b.disabled = true; b.dataset.soldOut = '1'; b.classList.add('is-sold-out'); return; }
            if (G.gold < Number(cost)) { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.6 }); showBanner(isEn() ? '🪙 Not enough gold!' : '🪙 金币不足！', true); return; }
            G.gold -= Number(cost);
            exp.supplies[k] = (exp.supplies[k] || 0) + Number(qty);
            room._bought[k] = (room._bought[k] || 0) + 1;
            if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('bounty_complete', { gainScale: 0.72 });
            showBanner(isEn() ? '🛒 Supply purchased!' : '🛒 购入补给成功！');
            persist(); updateHamletHud(); renderDungeonAll();
          };
        });
        document.getElementById('btnPeddlerEquip').onclick = () => openEquipScreen(inspectHeroUid || G.partyUids[0], 'dungeon');
        const lvBtn = document.getElementById('btnPeddlerLeave');
        if (lvBtn) lvBtn.onclick = () => walkForward();
        if (window.DDStairsAndPeddlerAdvisor && typeof window.DDStairsAndPeddlerAdvisor.enhancePeddlerCard === 'function') {
          window.DDStairsAndPeddlerAdvisor.enhancePeddlerCard(container, G, exp, { isEn: isEn() });
        }
        return;
      }
      if (room.type === 'stairs') {
        const nextFl = (exp.floor || 1) + 1;
        const previewAffix = exp.map.nextAffix;
        const pGold = exp.pendingGold || 0, pItems = (exp.pendingItems || []).length;
        container.innerHTML = `
          <div class="corridor-prop-box"><div class="prop-card">
            <img class="prop-art-img" src="${resolvePropPath('prop_stairs')}" alt="stairs">
            <div class="prop-title">${isEn() ? `⬇️ Abyssal Stairs to Floor ${nextFl}/${exp.totalFloors || 3}` : `⬇️ 通往第 ${nextFl}/${exp.totalFloors || 3} 层深渊阶梯`}</div>
            <div class="prop-lore">${isEn() ? '“Spiral stone steps vanish into violet-gold mist as a damp gale carries a distant roar. Turn back now with full spoils, or descend into the unknown.”' : '“螺旋石阶没入紫金色的幽暗雾海，潮湿的阴风夹杂着低沉咆哮扑面而来。此刻转身可满载而归，踏下石阶则生死未卜。”'}</div>
            <div class="prop-desc">${isEn() ? `Current Loot Bag: <b>${pGold}G · ${pItems} Gear</b>.` : `当前战利品袋：<b>${pGold}G · ${pItems} 件装备</b>。`}${previewAffix ? `<br><span style="color:#ffd166">${isEn() ? `Next Floor Affix: ${previewAffix.en || previewAffix.zh} (${previewAffix.descEn || previewAffix.desc})` : `下层突变预告：${previewAffix.zh}（${previewAffix.desc}）`}</span>` : ''}</div>
            <div class="prop-actions">
              <button class="q-btn q-btn-gold" id="btnDescendFloor">${isEn() ? `⬇️ Descend to Floor ${nextFl}` : `⬇️ 贪入第 ${nextFl} 层`}</button>
              <button class="q-btn q-btn-mint" id="btnSafeExtract">${isEn() ? '🏕️ Safe Extract (Keep 100%)' : '🏕️ 安全撤离(带走100%)'}</button>
              <button class="q-btn" id="btnStairEquip">${isEn() ? '🛡️ Equip' : '🛡️ 整备换装'}</button>
            </div>
          </div></div>`;
        document.getElementById('btnDescendFloor').onclick = () => {
          exp.floor = nextFl;
          exp.map = createDungeonMap(exp.regionId, nextFl, exp.totalFloors || 3, exp.dailySeed);
          if (previewAffix) exp.map.affix = previewAffix;
          exp.torch = Math.min(100, exp.torch + 25);
          exp._floorHungerCount = 0;
          exp.supplies.food = (exp.supplies.food || 0) + 4;
          exp.supplies.torch = (exp.supplies.torch || 0) + 3;
          exp.supplies.shovel = (exp.supplies.shovel || 0) + 2;
          addExpLog(isEn() ? `[Depths] Descended to Floor ${nextFl}/${exp.totalFloors || 3}! Stairway crate: +4🍖 +3🔥 +2⛏️.${exp.map.affix ? ' Affix: ' + (exp.map.affix.en || exp.map.affix.zh) : ''}` : `[深层] 深入第 ${nextFl}/${exp.totalFloors || 3} 层！阶梯补给箱：+4🍖 +3🔥 +2⛏️。${exp.map.affix ? '突变词缀：' + exp.map.affix.zh : ''}`);
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('door_open', { gainScale: 0.90 });
          showBanner(isEn() ? `⬇️ Descended to Floor ${nextFl} (+4🍖 +3+2⛏️)!${exp.map.affix ? ' ' + (exp.map.affix.en || exp.map.affix.zh) : ''}` : `⬇️ 深入第 ${nextFl} 层（补给 +4🍖 +3+2⛏️）！${exp.map.affix ? exp.map.affix.zh : ''}`);
          persist(); renderDungeonAll();
        };
        document.getElementById('btnSafeExtract').onclick = () => {
          resetDungeonRuntimeTimers();
          settleExpeditionLoot(1.0, isEn() ? 'Safe Retreat' : '安全撤离');
          G.exp = null; combat = null;
          persist(); showHamlet('secStagecoach');
        };
        document.getElementById('btnStairEquip').onclick = () => openEquipScreen(inspectHeroUid || G.partyUids[0], 'dungeon');
        if (window.DDStairsAndPeddlerAdvisor && typeof window.DDStairsAndPeddlerAdvisor.enhanceStairsCard === 'function') {
          window.DDStairsAndPeddlerAdvisor.enhanceStairsCard(container, G, exp, {
            isEn: isEn(),
            getHeroMaxHp,
            onQuickEat: (hero) => {
              if (!hero || !exp.supplies || (exp.supplies.food || 0) <= 0) return;
              exp.supplies.food -= 1;
              exp.hasUsedSupplyOrCamp = true;
              const maxHp = getHeroMaxHp(hero);
              const gain = Math.max(4, Math.round(maxHp * 0.25));
              hero.hp = Math.min(maxHp, (hero.hp || 0) + gain);
              try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('heal', { gainScale: 0.78 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
              showBanner(isEn() ? `🍖 ${hero.en_name || hero.zh_name} ate rations at the stairs (+${gain} HP)!` : `🍖 ${hero.zh_name} 阶梯补粮恢复 +${gain} HP！`);
              persist(); renderDungeonAll();
            }
          });
        }
        return;
      }
      if (room.type === 'curio' && !room.cleared) {
        container.innerHTML = `
          <div class="corridor-prop-box"><div class="prop-card">
            <img class="prop-art-img" src="${resolvePropPath((exp.regionId === 'rlyeh_abyss' || exp.regionId === 'mesoamerica_eclipse') ? 'prop_eldrich_totem' : 'prop_altar_mythic')}" alt="shrine">
            <div class="prop-title">${isEn() ? `🏛️ Ancient Altar: ${room.curio ? (room.curio.en_name || room.curio.zh_name) : 'Ancient Stele'}` : `🏛️ 古代祭坛：${room.curio ? room.curio.zh_name : '远古石碑'}`}</div>
            <div class="prop-lore">${isEn() ? '“Faint ancient radiance lingers upon the weathered stone altar—a lone lantern in endless dark awaiting a devout offering.”' : '“斑驳的石坛上仍残留着微弱的古老神辉，在无尽黑暗中宛若一盏孤灯，等待着虔诚的旅人献上敬意。”'}</div>
            <div class="prop-desc">${isEn() ? 'Pray and offer tribute to grant party Resolve EXP, Heirlooms, and blessed loot (added to your Loot Bag).' : '献礼祈祷可获得全队决心经验、传家宝与神佑战利品（收入待结算战利品袋）。'}</div>
            <div class="prop-actions">
              <button class="q-btn q-btn-gold" id="btnPrayShrine">${isEn() ? '✨ Pray at Altar (+EXP & Loot)' : '✨ 献礼祈祷（+EXP & 战利品）'}</button>
            </div>
          </div></div>`;
        document.getElementById('btnPrayShrine').onclick = () => {
          room.cleared = true;
          const drop = Math.random() < 0.45 ? rollLootDrop(exp.regionId, 'normal', null) : null;
          const shOre = drop ? 2 : 5, shGold = drop ? 75 : 110;
          addPendingLoot(shGold, shOre, drop ? drop.id : null);
          exp.pendingHeirlooms = (exp.pendingHeirlooms || 0) + 1;
          awardPartyExp(70);
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.85 });
          showBanner(isEn() ? `✨ Altar Blessing! Party +70 EXP, Loot Bag +${shGold}G / +${shOre}⚒️ / +1🏺${drop ? ' / ' + (drop.nameEn || drop.name) : ''}` : `✨ 祭坛赐福！全队 +70 EXP、战利品袋 +${shGold}G / +${shOre}⚒️ / +1🏺${drop ? ' / ' + drop.name : ''}`);
          persist(); renderDungeonAll();
        };
        return;
      }

      if (room.type === 'treasure' && !room.cleared) {
        container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
          <img class="prop-art-img" src="${resolvePropPath('prop_chest')}" alt="chest">
          <div class="prop-title">${isEn() ? 'Secret Treasure Chest' : '秘宝侧室宝箱'}</div>
          <div class="prop-lore">${isEn() ? '“An iron-bound carved chest rests in the chamber corner, glints of cold steel and old-era gold gleaming through the keyhole.”' : '“一只包铁雕花木箱静静卧在石室角落，锁孔缝隙间隐约透出冷冽的金属光泽与旧时代金币的微芒。”'}</div>
          <div class="prop-actions"><button class="q-btn q-btn-gold" id="btnOpenChest">${isEn() ? '🗝️ Open Chest' : '🗝️ 开启宝箱'}</button></div>
        </div></div>`;
        document.getElementById('btnOpenChest').onclick = () => {
          room.cleared = true;
          const drop = Math.random() < 0.80 ? rollLootDrop(exp.regionId, 'elite', null) : null;
          const chOre = drop ? 2 : 4, chGold = drop ? 65 : 105;
          addPendingLoot(chGold, chOre, drop ? drop.id : null);
          exp.pendingHeirlooms = (exp.pendingHeirlooms || 0) + 1;
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('relic_drop', { gainScale: 0.9 });
          showBanner(isEn() ? `🎁 Treasure +${chGold}G +${chOre} Ore +1🏺 added to Loot Bag!` : `🎁 战利品袋收入${drop ? '【' + drop.name + '】+ ' : '锻造精铁秘宝 '}+${chGold}G +${chOre}⚒️ +1🏺！`);
          persist(); renderDungeonAll();
        };
        return;
      }
      if (room.type === 'camp' && !room.cleared) {
        container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
          <div class="prop-camp-art-wrap" style="width:92px;height:92px;margin:0 auto 6px;border-radius:14px;background:radial-gradient(circle at 50% 62%, rgba(251,146,60,0.42), rgba(124,45,18,0.28) 55%, rgba(22,16,42,0.92) 100%);border:1.5px solid rgba(251,191,36,0.52);display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;"><img class="prop-art-img" src="${resolvePropPath('prop_camp')}" alt="camp" style="width:100%;height:100%;object-fit:contain;margin:0;" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"><span style="display:none;font-size:44px;line-height:1;filter:drop-shadow(0 0 12px rgba(251,146,60,0.85));">🔥</span></div>
          <div class="prop-title">${isEn() ? 'Campfire Room' : '篝火密室（12点扎营休整）'}</div>
          <div class="prop-desc">${isEn() ? '12 Respite Points: Guard vs Night Ambush, Feast, Song, Sharpen.' : '获得 12 点扎营休整点，自由搭配守夜防伏击、炊事回血、歌谣羁绊与战前磨刃！'}</div>
          <div class="prop-actions"><button class="q-btn q-btn-mint" id="btnRoomCamp">${isEn() ? '🔥 Start 12-Pt Camp' : '🔥 开启 12 点扎营'}</button></div>
        </div></div>`;
        document.getElementById('btnRoomCamp').onclick = () => { if (exp.activeCamp) return;
          room.cleared = true; room.camped = true; exp.hasUsedSupplyOrCamp = true;
          exp.activeCamp = { points: 12, used: [], guarded: false, roomId: room.id };
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('camp_rest', { gainScale: 0.85 });
          persist(); renderDungeonAll();
        };
        return;
      }
      container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
        <img class="prop-art-img" src="${resolvePropPath(room.type === 'boss' ? 'prop_boss_door' : 'prop_room_door')}" alt="room">
        <div class="prop-title">${roomLabel(room)}</div>
        <div class="prop-actions">${links.map(l => {
          const tr = map.rooms[l.targetRoomId];
          return `<button class="q-btn q-btn-gold" data-enter-room="${tr.id}">[${roomGlyph(tr)}] ${roomLabel(tr)}</button>`;
        }).join('')}</div>
      </div></div>`;
      container.querySelectorAll('[data-enter-room]').forEach(b => { b.onclick = () => enterCorridorTo(Number(b.dataset.enterRoom)); });
      return;
    }

    const _cst = sanitizeCorridorState(exp);
    if (!_cst) { renderExplorationProp(container); return; }
    const corr = _cst.corr;
    const tile = _cst.tile;
    if (!tile.resolved && tile.type === 'curio') {
      if (window.DDEvents) DDEvents.emit('explore:curio_inspect', { curio: tile.curio, supplies: G && G.supplies, onResult: (r) => { (window.__ddLiveBusCache = window.__ddLiveBusCache || {}).curioInspect = r; } });
      const _curioPrefs = (window.DDSystems && DDSystems.getCurioPreferredSupplies) ? DDSystems.getCurioPreferredSupplies(tile.curio) : [];
      const supPairs = [
        ['holywater', 'holy_water'],
        ['key', 'skeleton_key'],
        ['herbs', 'herb'],
        ['torch', 'torch'],
        ['bandage', 'bandage'],
      ].filter(([sid, ikey]) => (exp.supplies[sid] || 0) > 0 || _curioPrefs.includes(ikey));
      const supBtns = (window.DDSystems ? supPairs.map(([sid, ikey]) => {
        const inter = DDSystems.DD_CURIO_SUPPLY_INTERACTIONS[ikey];
        const qty = exp.supplies[sid] || 0;
        const _memRec = (G && G.curioMemory && tile.curio && tile.curio.id && Object.prototype.hasOwnProperty.call(G.curioMemory, tile.curio.id)) ? G.curioMemory[tile.curio.id] : null;
        const _memBadge = (_memRec && _memRec.optimal === ikey) ? (isEn() ? ' ✓Known' : ' ✓已记忆') : ((_memRec && Array.isArray(_memRec.wrongTried) && _memRec.wrongTried.includes(ikey)) ? (isEn() ? ' ✗Backfired' : ' ✗曾反噬') : '');
        const _m = (_curioPrefs.includes(ikey) && qty > 0) ? ' data-curio-match="1"' : '';
        const _recBadge = _memBadge || (_curioPrefs.includes(ikey) ? (isEn() ? ' ★Match' : ' ★推荐') : '');
        const _iLabel = (isEn() && inter && inter.en) ? inter.en : (inter ? inter.zh : '');
        const _iDesc = (isEn() && inter && inter.effectDescEn) ? inter.effectDescEn : (inter ? inter.effectDesc : '');
        if (!inter) return '';
        if (qty <= 0) {
          const missTxt = isEn() ? `Need:${_iLabel}` : `缺:${_iLabel}`;
          return `<button class="q-btn curio-sup-btn is-missing-supply" disabled aria-disabled="true"><span>${escapeHtml(_iLabel)}(0)</span><span class="dd-curio-missing-badge">${escapeHtml(missTxt)}</span></button>`;
        }
        return `<button class="q-btn q-btn-gold curio-sup-btn" data-curio-sup="${sid}:${ikey}"${_m}><span>${escapeHtml(_iLabel)}(${qty})${_recBadge}</span><small>${escapeHtml(_iDesc)}</small></button>`;
      }).join('') : '');
      container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
        ${renderPropArtHtml((exp.regionId === 'rlyeh_abyss' || exp.regionId === 'mesoamerica_eclipse') ? 'prop_eldrich_totem' : (exp.regionId === 'celtic_mists' || exp.regionId === 'ancient_cradle' ? 'prop_altar_mythic' : 'prop_curio'), 'curio', 'curio')}
        <div class="prop-title">🏛️ ${(isEn() && tile.curio.en_name) ? tile.curio.en_name : tile.curio.zh_name}</div>
        <div class="prop-lore">${isEn() ? '“A strange relic stands along the shadowed corridor. Bare-handed meddling risks curses or injury, yet the right provision often turns peril into rich spoils.”' : '“幽暗走廊边静立着一处奇异遗物。贸然徒手触碰可能招致诅咒或暗伤，但若用对补给道具，往往能化险为夷、收获厚礼。”'}</div>
        <div class="prop-desc">${(isEn() && tile.curio.en_desc) ? tile.curio.en_desc : (tile.curio.desc || tile.curio.zh_desc || '')}</div>
        <div class="prop-actions">
          ${supBtns}
          <button class="q-btn q-btn-cream" id="btnCurioTouch">${isEn() ? '✋ Touch' : '✋ 徒手调查'}</button>
          <button class="q-btn" id="btnCurioSkip">${isEn() ? 'Skip' : '绕过'}</button>
        </div>
      </div></div>`;
      container.querySelectorAll('[data-curio-sup]').forEach(btn => {
        btn.onclick = () => {
          const [sid, ikey] = btn.dataset.curioSup.split(':');
          if (tile.resolved || (exp.supplies[sid] || 0) <= 0 || !window.DDSystems) return;
          exp.supplies[sid]--;
          tile.resolved = true;
          if (!G.curioMemory || typeof G.curioMemory !== 'object') G.curioMemory = {};
          const res = DDSystems.resolveCurioSupplyOutcome
            ? DDSystems.resolveCurioSupplyOutcome(tile.curio, ikey, G.curioMemory, isEn())
            : DDSystems.DD_CURIO_SUPPLY_INTERACTIONS[ikey].apply({});
          if (res.torchDelta) exp.torch = Math.max(0, Math.min(100, (exp.torch || 0) + res.torchDelta));
          if (res.hpPct && res.hpPct < 0) G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) h.hp = Math.max(1, h.hp + Math.round(getHeroMaxHp(h) * res.hpPct)); });
          if (res.heirlooms) exp.pendingHeirlooms = (exp.pendingHeirlooms || 0) + res.heirlooms;
          let drop = null;
          if (res.guaranteedLoot) drop = rollLootDrop(exp.regionId, 'elite', null);
          addPendingLoot(res.gold || 0, res.ore || 0, drop ? drop.id : null);
          G.partyUids.forEach(uid => {
            const h = G.roster.find(x => x.uid === uid);
            if (!h) return;
            ensureHeroRpgFields(h);
            if (res.stressDelta) { h.stress = Math.max(0, Math.min(200, (h.stress || 0) + res.stressDelta)); if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') h.resolveState = null; }
            if (res.healPct) h.hp = Math.min(getHeroMaxHp(h), h.hp + Math.round(getHeroMaxHp(h) * res.healPct));
            if (res.cureDisease) h.diseases = [];
          });
          if (res.grantPosQuirk && Math.random() < res.grantPosQuirk) {
            const h = G.roster.find(x => x.uid === G.partyUids[Math.floor(Math.random() * G.partyUids.length)]);
            if (h) {
              const pq = DDSystems.rollRandomQuirk(DDSystems.DD_POS_QUIRKS, h.posQuirks.map(x => x.id));
              if (pq) {
                if (h.posQuirks.length < 5) h.posQuirks.push({ id: pq.id, locked: false });
                else {
                  const unlockedIdxs = h.posQuirks.map((q, i) => (q && !q.locked) ? i : -1).filter(i => i >= 0);
                  if (unlockedIdxs.length) h.posQuirks[unlockedIdxs[Math.floor(Math.random() * unlockedIdxs.length)]] = { id: pq.id, locked: false };
                }
              }
            }
          }
          if (res.removeNegQuirk && Math.random() < res.removeNegQuirk) {
            const h = G.roster.find(x => G.partyUids.includes(x.uid) && (x.negQuirks || []).length > 0);
            if (h) {
              const removed = h.negQuirks.shift();
              const qId = typeof removed === 'string' ? removed : (removed && removed.id);
              const qDef = window.DDSystems && DDSystems.DD_QUIRK_BY_ID && DDSystems.DD_QUIRK_BY_ID[qId];
              addExpLog(isEn() ? `✨ Sacred flame purged negative quirk [${qDef ? (qDef.en || qDef.zh) : qId}] from ${h.en_name || h.zh_name}!` : `✨ 圣火净化了 ${h.zh_name} 的负面怪癖【${qDef ? qDef.zh : qId}】！`);
            }
          }
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx(res.backlash ? 'affliction_toll' : (drop ? 'relic_drop' : 'virtue_chime'), { gainScale: 0.85 });
          const _curioResMsg = isEn() ? (res.msgEn || res.msg) : (res.msgZh || res.msg);
          showBanner(_curioResMsg + (drop ? (isEn() ? ` Obtained [${drop.en_name || drop.name}]!` : ` 获得【${drop.name}】！`) : ''));
          addExpLog(_curioResMsg);
          persist(); renderDungeonAll();
        };
      });
      document.getElementById('btnCurioTouch').onclick = () => {
        if (tile.resolved) return; tile.resolved = true;
        const outcomes = (tile.curio && tile.curio.outcomes) || ['loot', 'stress'];
        const pick = outcomes[Math.floor(Math.random() * outcomes.length)];
        const txtOut = String(pick);
        const eff = (typeof DD_CURIO_OUTCOME_EFFECTS !== 'undefined' && DD_CURIO_OUTCOME_EFFECTS[txtOut]) || null;
        if (eff) {
          if (eff.hpPct) G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) h.hp = Math.max(1, h.hp + Math.round(getHeroMaxHp(h) * eff.hpPct)); });
          if (eff.healPct) G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) h.hp = Math.min(getHeroMaxHp(h), h.hp + Math.round(getHeroMaxHp(h) * eff.healPct)); });
          if (eff.stress) G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) applyExploreStress(h, eff.stress); });
          if (eff.cureDisease) G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) h.diseases = []; });
          if (eff.removeNegQuirk) {
            const h = G.roster.find(x => G.partyUids.includes(x.uid) && (x.negQuirks || []).length > 0);
            if (h) { const rem = h.negQuirks.shift(); addExpLog(isEn() ? `✨ Curio purged a negative quirk from ${h.en_name || h.zh_name}!` : `✨ 奇物净化了 ${h.zh_name} 的一项负面怪癖！`); }
          }
          if (typeof eff.torchSet === 'number') exp.torch = Math.max(0, Math.min(100, eff.torchSet));
          if (eff.torch) exp.torch = Math.max(0, Math.min(100, (exp.torch || 0) + eff.torch));
          if (eff.buff) { if (!Array.isArray(exp.campBuffs)) exp.campBuffs = []; exp.campBuffs.push(Object.assign({ battles: 2, label: txtOut }, eff.buff)); }
          if (eff.scout && exp.map && Array.isArray(exp.map.rooms)) {
            exp.map.rooms.forEach(r => { r.scouted = true; });
            (exp.map.corridors || []).forEach(c => (c.tiles || []).forEach(tt => { tt.scouted = true; }));
          }
          if (eff.shuffle && G.partyUids.length > 1) {
            for (let i = G.partyUids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [G.partyUids[i], G.partyUids[j]] = [G.partyUids[j], G.partyUids[i]]; }
          }
          if (eff.supplies) {
            Object.entries(eff.supplies).forEach(([sk, sv]) => { exp.supplies[sk] = (exp.supplies[sk] || 0) + sv; });
          }
          if (eff.heirlooms) exp.pendingHeirlooms = (exp.pendingHeirlooms || 0) + eff.heirlooms;
          let drop = null;
          if (eff.loot) {
            drop = Math.random() < (eff.loot === 'elite' ? 0.65 : 0.40) ? rollLootDrop(exp.regionId, eff.loot === 'elite' ? 'elite' : 'normal', null) : null;
          }
          const cGold = eff.gold || (eff.loot ? (drop ? 30 : 48) : 0);
          const cOre = (eff.loot === 'elite' && !drop) ? 1 : 0;
          if (cGold || cOre || drop) addPendingLoot(cGold, cOre, drop ? drop.id : null);
          const txtOutEn = (eff && eff.en) ? eff.en : txtOut;
          addExpLog(isEn() ? `🗿 [Curio · ${tile.curio ? (tile.curio.en_name || tile.curio.zh_name) : 'Unknown'}] ${txtOutEn}${drop ? ' · Got ' + (drop.en_name || drop.name) : ''}` : `🗿 [奇物·${tile.curio ? tile.curio.zh_name : '未知'}] ${txtOut}${drop ? ' · 获 ' + drop.name : ''}`);
          const isBad = Boolean(eff.ambush || eff.hpPct < 0 || eff.stress > 0 || eff.torch < 0 || eff.torchSet === 0);
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx(isBad ? 'affliction_toll' : (drop ? 'relic_drop' : 'bounty_complete'), { gainScale: 0.82 });
          showBanner(isEn() ? `${isBad ? '😱' : '✨'} Curio [${txtOutEn}]${drop ? ' · Got ' + (drop.en_name || drop.name) : ''}!` : `${isBad ? '😱' : '✨'} 奇物触发【${txtOut}】${drop ? ' · 获 ' + drop.name : ''}！`, isBad);
          persist();
          if (eff.ambush) {
            startStageCombat(eff.ambush === 'elite' ? 'elite' : 'normal', () => {}, { forceAmbush: true });
            return;
          }
          renderDungeonAll();
          return;
        }
        const drop = Math.random() < 0.35 ? rollLootDrop(exp.regionId, 'normal', null) : null;
        addPendingLoot(drop ? 28 : 45, 0, drop ? drop.id : null);
        const txtOutEn2 = (eff && eff.en) ? eff.en : txtOut;
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx(drop ? 'relic_drop' : 'chest_coin', { gainScale: 0.84 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `🎁 Curio reward (${txtOutEn2})${drop ? ' & ' + (drop.en_name || drop.name) : ''}!` : `🎁 奇物收获（${txtOut}）${drop ? ' & ' + drop.name : ''}！`);
        persist(); renderDungeonAll();
      };
      document.getElementById('btnCurioSkip').onclick = () => { if (tile.resolved) return; tile.resolved = true; persist(); renderDungeonAll(); };
      return;
    }

    if (!tile.resolved && tile.type === 'obstacle') {
      const hasS = (exp.supplies.shovel || 0) > 0;
      container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
        ${renderPropArtHtml('prop_obstacle', 'obstacle', 'obstacle')}
        <div class="prop-title">${isEn() ? 'Collapsed Rubble' : '🧱 坍塌瓦砾堆'}</div>
        <div class="prop-lore">${isEn() ? '“A crumbling stone arch has collapsed across the passage. A shovel clears it safely, while digging by hand bruises the party and shakes morale.”' : '“年久失修的石拱轰然坠落，碎石与腐木彻底封死了去路。用铁铲可安然清障，徒手扒开则会划伤双手并令士气受挫。”'}</div>
        <div class="prop-actions">
          ${hasS ? `<button class="q-btn q-btn-gold" id="btnUseShovel">${isEn() ? '⛏️ Use Shovel' : '⛏️ 铁铲清理'}</button>` : ''}
          <button class="q-btn q-btn-coral" id="btnDigHand">${isEn() ? '🖐️ Dig by Hand' : '🖐️ 徒手挖掘'}</button>
        </div>
      </div></div>`;
      const sb = document.getElementById('btnUseShovel');
      if (sb) sb.onclick = () => clearCurrentObstacle(true);
      const dh = document.getElementById('btnDigHand');
      if (dh) dh.onclick = () => clearCurrentObstacle(false);
      if (window.DDCorridorHazardIntel && typeof window.DDCorridorHazardIntel.enhanceObstacleCard === 'function') {
        window.DDCorridorHazardIntel.enhanceObstacleCard(container, G, exp, { isEn: isEn(), getHeroMaxHp });
      }
      return;
    }

    if (!tile.resolved && tile.type === 'trap') {
      container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
        ${renderPropArtHtml('prop_trap', 'trap', 'trap')}
        <div class="prop-title">${isEn() ? 'Floor Trap' : '隐蔽机关陷阱'}</div>
        <div class="prop-lore">${isEn() ? '“Flickering torchlight reveals taut brass wire and poisoned barbs between the flagstones. Disarming steadies morale; failure springs the barbs.”' : '“火把摇曳的余光映出石板缝隙中紧绷的铜丝与毒刺。屏住呼吸尝试拆除，成功可振奋士气，失手则必遭毒刺重创。”'}</div>
        <div class="prop-actions"><button class="q-btn q-btn-gold" id="btnDisarmTrap">${isEn() ? 'Disarm' : '尝试拆除'}</button></div>
      </div></div>`;
      document.getElementById('btnDisarmTrap').onclick = () => {
        tile.resolved = true;
        const h = G.roster.find(x => x.uid === G.partyUids[0]);
        if (Math.random() < 0.7) { G.partyUids.forEach(uid => { const m = G.roster.find(x => x.uid === uid); if (m) { m.stress = Math.max(0, (m.stress || 0) - 10); if (m.stress <= 0 && m.resolveState && m.resolveState.type === 'affliction') m.resolveState = null; } }); if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('dodge', { pitchMul: 1.15, gainScale: 0.8 }); showBanner(isEn() ? '🔧 Disarmed! Party -10 Stress' : '🔧 拆除成功！全队士气振奋，压力 -10'); }
        else {
          let disMsg = '';
          let disMsgEn = '';
          if (h) {
            h.hp = Math.max(1, h.hp - Math.round(getHeroMaxHp(h) * 0.15));
            applyExploreStress(h, 12);
            if (window.DDSystems && Math.random() < 0.30) {
              ensureHeroRpgFields(h);
              const dis = DDSystems.rollRandomQuirk(DDSystems.DD_DISEASES, h.diseases.map(x => typeof x === 'string' ? x : x.id));
              if (dis && h.diseases.length < 3) {
                h.diseases.push({ id: dis.id });
                disMsg = ` 并感染【${dis.zh}】！`;
                disMsgEn = ` & contracted [${dis.en || dis.zh}]!`;
              }
            }
          }
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('trap_snap', { gainScale: 0.92 });
          showBanner(isEn() ? `💥 Trap Sprung! Hurt & +12 Stress${disMsgEn}` : `💥 踩中毒刺陷阱！负伤且压力 +12${disMsg}`, true);
        }
        persist(); renderDungeonAll();
      };
      if (window.DDCorridorHazardIntel && typeof window.DDCorridorHazardIntel.enhanceTrapCard === 'function') {
        window.DDCorridorHazardIntel.enhanceTrapCard(container, G, { isEn: isEn(), getHeroMaxHp });
      }
      return;
    }

    if (!tile.resolved && tile.type === 'battle') {
      container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
        ${renderPropArtHtml('prop_boss_door', 'battle', 'battle')}
        <div class="prop-title">${isEn() ? '⚔️ Corridor Ambush' : '⚔️ 走廊伏兵拦截'}</div>
        <div class="prop-lore">${isEn() ? '“Hostile silhouettes bar the narrow passage ahead. Ready your weapons and break through.”' : '“阴影中的敌群封死了狭窄走廊。整备队列，击溃拦路伏兵后方可继续前进。”'}</div>
        <div class="prop-actions"><button class="q-btn q-btn-coral" id="btnEngageCorridorBattle">${isEn() ? '⚔️ Engage Battle' : '⚔️ 立即迎战'}</button></div>
      </div></div>`;
      const eb = document.getElementById('btnEngageCorridorBattle');
      if (eb) eb.onclick = () => {
        if (combat || window._pendingCombatStart) return;
        window._pendingCombatStart = true;
        scheduleSafe(() => { window._pendingCombatStart = false; startStageCombat('normal', () => { tile.resolved = true; }); }, 160);
      };
      return;
    }

    const isLast = (map.tileIdx + map.dir < 0 || map.tileIdx + map.dir >= corr.tiles.length);
    const destRoom = map.rooms[map.destRoomId];
    container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
      ${renderPropArtHtml(isLast ? (destRoom.type === 'boss' ? 'prop_boss_door' : 'prop_room_door') : 'prop_supplies', isLast ? 'door' : 'corridor', isLast ? 'door' : 'corridor')}
      <div class="prop-title">${isLast ? roomLabel(destRoom) : (isEn() ? 'Shadowed Corridor' : '幽暗石廊')}</div>
      <div class="prop-lore">${isLast ? (isEn() ? '“A heavy stone door blocks the way ahead, unknown drafts seeping through its seams. Grip your weapons and step into the next chamber.”' : '“沉重的石门横亘在前，门缝中透出未知的气息。握紧武器，推门步入下一个命运节点。”') : (isEn() ? '“Damp flagstones echo with heavy footsteps while unseen eyes whisper just beyond the torchlight.”' : '“潮湿的石砖回荡着沉重的脚步声，火把光芒之外仿佛有无数双眼睛在暗处低语。”')}</div>
      <div class="prop-actions"><button class="q-btn q-btn-gold" id="btnStageStepFwd">${isLast ? (isEn() ? '🚪 Enter Room' : '🚪 推门进入') : T().walkFwd}</button></div>
    </div></div>`;
    document.getElementById('btnStageStepFwd').onclick = walkForward;
  }

  const _ROOM_GLYPH_EN = { start: 'IN', boss: 'BS', stairs: 'ST', normal: 'BT', treasure: 'TR', curio: 'AL', peddler: 'SH', elite: 'EL', camp: 'CP' };
  const _ROOM_GLYPH_ZH = { start: '入', boss: '王', stairs: '阶', normal: '战', treasure: '宝', curio: '祭', peddler: '商', elite: '危', camp: '营' };
  function roomGlyph(r) {
    if (!r) return '';
    if (isEn()) return r.iconEn || _ROOM_GLYPH_EN[r.type] || 'RM';
    return r.icon || _ROOM_GLYPH_ZH[r.type] || '房';
  }

  function renderCorridorTrackBar() {
    const bar = document.getElementById('corridorTrackBar');
    if (!G.exp || (combat && combat.status === 'ongoing')) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    const map = G.exp.map;
    if (map.inRoom) {
      const r = map.rooms[map.roomId];
      bar.innerHTML = `<span class="ctile ctile-room curr">${roomLabel(r)}</span>`;
      return;
    }
    const corr = map.corridors.find(c => c.id === map.corridorId);
    const ordered = map.dir === 1 ? corr.tiles : [...corr.tiles].reverse();
    const ico = t => t.resolved ? '·' : (isEn() ? (t.type === 'battle' ? 'B' : t.type === 'curio' ? 'C' : t.type === 'trap' ? 'T' : t.type === 'obstacle' ? 'O' : '·') : (t.type === 'battle' ? '战' : t.type === 'curio' ? '祭' : t.type === 'trap' ? '陷' : t.type === 'obstacle' ? '障' : '·'));
    let html = `<span class="ctile ctile-room">${roomGlyph(map.rooms[map.originRoomId])}</span>`;
    ordered.forEach(t => {
      const isCurr = t.idx === map.tileIdx, isNext = t.idx === map.tileIdx + map.dir;
      html += `<div class="ctile ${isCurr ? 'curr' : (t.visited ? 'visited' : '')} ${isNext ? 'next-step' : ''}" data-tile-idx="${t.idx}">${t.scouted || t.visited ? ico(t) : '?'}</div>`;
    });
    html += `<span class="ctile ctile-room" id="btnTrackEnterDest">${roomGlyph(map.rooms[map.destRoomId])}</span>`;
    bar.innerHTML = html;
    bar.querySelectorAll('.ctile.next-step').forEach(el => { el.onclick = walkForward; });
    const db = document.getElementById('btnTrackEnterDest'); if (db) db.onclick = walkForward;
    if (window.DDCorridorHazardIntel && typeof window.DDCorridorHazardIntel.enhanceCorridorTrackBar === 'function') {
      window.DDCorridorHazardIntel.enhanceCorridorTrackBar(bar, map, { isEn: isEn(), roomLabelFn: roomLabel });
    }
  }

  function renderPips(ranks, cls, reverse) {
    let s = '<span class="pip-grp">';
    if (reverse) { for (let r = 4; r >= 1; r--) s += `<span class="dpip ${(ranks && ranks.indexOf(r) !== -1) ? cls : ''}"></span>`; }
    else { for (let r = 1; r <= 4; r++) s += `<span class="dpip ${(ranks && ranks.indexOf(r) !== -1) ? cls : ''}"></span>`; }
    return s + '</span>';
  }

  function renderHudLeftPanel() {
    const t = T();
    const activeActor = (combat && combat.status === 'ongoing' && combat.turnQueue.length)
      ? combat.heroes.find(h => h.uid === combat.turnQueue[0].uid) : null;
    let h = activeActor || (combat ? (combat.heroes.find(x => x.uid === inspectHeroUid) || combat.heroes[0])
      : (G.roster.find(x => x.uid === inspectHeroUid) || G.roster.find(x => x.uid === G.partyUids[0])));
    if (!h) return;

    const portEl = document.getElementById('hudHeroPortrait');
    if (portEl) {
      const portSrc = (window.DDChibiSvg && typeof window.DDChibiSvg.resolveHeroSprite === 'function')
        ? window.DDChibiSvg.resolveHeroSprite(h) : h.sprite;
      if (portSrc) {
        if (portEl.getAttribute('src') !== portSrc) portEl.src = portSrc;
        portEl.classList.remove('hidden');
      } else {
        portEl.removeAttribute('src');
        portEl.classList.add('hidden');
      }
    }
    portEl.style.cursor = 'pointer';
    portEl.title = isEn() ? 'Click to inspect hero skills & details' : '点击查看英雄完整技能与被动详情';
    portEl.onclick = () => openUnitDetailModal(h);
    document.getElementById('hudHeroName').textContent = isEn() ? `${h.en_name || h.zh_name} · ${h.classEn || h.classZh}` : `${h.zh_name} · ${h.classZh}`;
    document.getElementById('hudHeroBadge').innerHTML = (activeActor && activeActor.uid === h.uid) ? `<span class="q-tag qt-party">${t.actingNow}</span>` : '';

    const st = h.stats || h;
    const eqB = computeEquipmentBonuses(h.equipment, h.enhanceMap || null);
    const progM = (window.DDSystems && DDSystems.computeHeroProgressionMods) ? DDSystems.computeHeroProgressionMods(h) : {};
    const mh = combat ? (h.maxHp || st.maxHp) : getHeroMaxHp(h);
    const spdVal = combat ? Math.round(DDCombat.getStat(h, 'spd', combat)) : Math.round((st.spd || 5) + (eqB.spd || 0) + (progM.spd || 0));
    const dmg = Array.isArray(st.dmg) ? `${getHeroDmgRange(h)}` : `${h.dmgMin || 6}-${h.dmgMax || 12}`;
    document.getElementById('hudHeroStats').innerHTML =
      `<span>HP <b>${Math.min(mh, h.hp)}/${mh}</b></span><span>Stress <b>${h.stress || 0}</b></span><span>DMG <b>${dmg}</b></span><span>SPD <b>${spdVal}</b></span><span>CRIT <b>${combat ? Math.round(DDCombat.getStat(h, 'crit', combat)) : Math.round((st.crit || 8) + (h.level || 0) + (eqB.crit || 0))}%</b></span>`;

    const traitBar = document.getElementById('hudTraitBar');
    if (traitBar) {
      const chips = [];
      if (h.resolveState && (h.resolveState.zh || h.resolveState.en)) {
        const isV = h.resolveState.type === 'virtue';
        const rNm = isEn() ? (h.resolveState.en || h.resolveState.zh) : h.resolveState.zh;
        const rRawDesc = isEn() ? (h.resolveState.descEn || h.resolveState.desc) : h.resolveState.desc;
        const rDesc = rRawDesc ? `·${rRawDesc}` : '';
        const _rFull = `${isV ? (isEn() ? 'Virtue' : '美德') : (isEn() ? 'Affliction' : '折磨')}·${rNm}${rDesc}`; chips.push(`<span class="hud-trait-chip ${isV ? 'is-virtue' : 'is-affliction'}" title="${escapeHtml(_rFull)}">${escapeHtml(_rFull)}</span>`);
      }
      const hudFp = (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].fixedPassive) || h.fixedPassive || null;
      if (combat && window.DDCombatTooltip && typeof window.DDCombatTooltip.renderHeroSignatureBadgeHtml === 'function') {
        const sigStateHtml = window.DDCombatTooltip.renderHeroSignatureBadgeHtml(h, combat, isEn());
        if (sigStateHtml) chips.push(`<span class="hud-trait-chip is-sig-live">${sigStateHtml}</span>`);
      }
      if (hudFp) {
        const _fpName = isEn() ? (hudFp.en_name || hudFp.name) : hudFp.name;
        const _fpDesc = isEn() ? (hudFp.en_desc || hudFp.desc) : hudFp.desc;
        chips.push(`<span class="hud-trait-chip is-fixed" title="${escapeHtml(_fpName + (isEn() ? ': ' : '：') + _fpDesc)}">${escapeHtml(_fpName)}${isEn() ? ': ' : '：'}${isEn() ? escapeHtml(_fpDesc) : (window.DDFormatSkillDescHtml ? window.DDFormatSkillDescHtml(_fpDesc) : escapeHtml(_fpDesc))}</span>`);
      }
      const hudEvo = (window.DDSkillEvolution && DDSkillEvolution.resolveHeroKit) ? DDSkillEvolution.resolveHeroKit(h) : null;
      if (hudEvo && hudEvo.passive) {
        chips.push(`<span class="hud-trait-chip is-evo" title="${escapeHtml(hudEvo.passive.zh + '：' + hudEvo.passive.desc)}">${escapeHtml(hudEvo.passive.zh)}：${window.DDFormatSkillDescHtml ? window.DDFormatSkillDescHtml(hudEvo.passive.desc) : escapeHtml(hudEvo.passive.desc)}</span>`);
      }
      if (window.DDSystems) {
        (h.posQuirks || []).forEach(q => {
          const def = DDSystems.DD_QUIRK_BY_ID[q.id];
          if (def) chips.push(`<span class="hud-trait-chip is-pos">★ ${escapeHtml(isEn() ? (def.en || def.zh) : def.zh)}(${escapeHtml(isEn() ? (def.descEn || def.desc) : def.desc)})</span>`);
        });
        (h.negQuirks || []).forEach(q => {
          const def = DDSystems.DD_QUIRK_BY_ID[typeof q === 'string' ? q : q.id];
          if (def) chips.push(`<span class="hud-trait-chip is-neg"><svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ${escapeHtml(isEn() ? (def.en || def.zh) : def.zh)}(${escapeHtml(isEn() ? (def.descEn || def.desc) : def.desc)})</span>`);
        });
        (h.diseases || []).forEach(d => {
          const def = DDSystems.DD_QUIRK_BY_ID[typeof d === 'string' ? d : d.id];
          if (def) chips.push(`<span class="hud-trait-chip is-neg">${escapeHtml(isEn() ? (def.en || def.zh) : def.zh)}(${escapeHtml(isEn() ? (def.descEn || def.desc) : def.desc)})</span>`);
        });
      }
      traitBar.innerHTML = chips.length ? chips.join('') : `<span style="color:#9a8ec2;font-size:10px;">${isEn() ? 'Tap to inspect hero passives & status' : '点击查看英雄被动与状态详情'}</span>`;
      traitBar.onclick = () => openUnitDetailModal(h);
    }

    const eqMap = h.equipment || {};
    const enhMap = h.enhanceMap || {};
    document.getElementById('hudHeroGear').innerHTML = DD_EQUIP_SLOTS.map(sl => {
      const id = eqMap[sl.id];
      const it = id ? DD_EQUIP_BY_ID[id] : null;
      const elv = it && it.isCrafted ? (enhMap[id] || it.enhanceLv || 0) : 0;
      const eCls = elv > 0 ? ` enh-${Math.min(5, elv)}` : '';
      const dWarn = (typeof renderLowDurabilityBadge === 'function') ? renderLowDurabilityBadge(it) : ''; return it ? (dWarn ? `<span style="position:relative;display:inline-flex;"><img src="${it.icon}" class="hud-gear-mini${eCls}" title="${escapeHtml(it.name)}${elv > 0 ? ' +' + elv : ''}">${dWarn}</span>` : `<img src="${it.icon}" class="hud-gear-mini${eCls}" title="${escapeHtml(it.name)}${elv > 0 ? ' +' + elv : ''}">`) : `<div class="hud-gear-mini"></div>`;
    }).join('');

    const canAct = Boolean(activeActor && activeActor.uid === h.uid && combat.status === 'ongoing' && !animBusy);
    const hasValidTarget = (sk) => {
      if (!combat || combat.status !== 'ongoing') return true;
      const sup = sk.type === 'heal' || sk.type === 'buff' || sk.targetScope === 'self' || sk.targetScope === 'ally' || sk.targetScope === 'all_allies';
      if (sup) return combat.heroes.some(u => !u.dead && (sk.targetScope !== 'self' || u.uid === h.uid));
      if (sk.targetScope === 'all') return combat.enemies.some(u => !u.dead);
      const ranks = sk.targetScope === 'front2' ? [1, 2] : (sk.targetScope === 'back2' ? [3, 4] : sk.targetRanks);
      return combat.enemies.some(u => !u.dead && DDCombat.unitCoversAnyRank(u, ranks));
    };
    const row = document.getElementById('hudSkillRow');
    const _skillSpecs = h.skills.map((sk, _skIdx) => {
      const cd = Math.max(0, Math.floor(Number((h.cooldowns && h.cooldowns[sk.id]) || 0)) || 0);
      const inRank = !combat || DDCombat.unitCoversAnyRank(h, sk.fromRanks);
      const usable = canAct && inRank && cd <= 0 && hasValidTarget(sk);
      const isSup = sk.type === 'heal' || sk.type === 'buff' || sk.targetScope === 'self' || sk.targetScope === 'ally' || sk.targetScope === 'all_allies';
      const tplHero = DD_HERO_BY_ID[h.id];
      const tplSk = tplHero && Array.isArray(tplHero.skills) ? tplHero.skills.find(x => x && x.id === sk.id) : null;
      const ico = sk.icon || (tplSk && tplSk.icon) || (sk.element && SKILL_ELEMENT_ICON[sk.element]) || (isSup ? '🛡️' : '⚔️');
      const icoHtml = (window.DDSkillIcons && typeof window.DDSkillIcons.renderSkillIcon === 'function') ? window.DDSkillIcons.renderSkillIcon(sk, h, ico, 30) : ico;
      const dmgStr = (sk.dmgMax > 0) ? `${sk.dmgMin}-${sk.dmgMax}` : (isSup ? (isEn() ? 'Support' : '辅助') : (isEn() ? 'Control' : '控制'));
      const cdBadge = cd > 0
        ? `<span class="sk-cd-badge" data-cd="${cd}" title="${isEn() ? `Cooldown: ${cd}T left` : `冷却中：剩余 ${cd} 回合`}">${isEn() ? `${cd}t` : `${cd}回`}</span>`
        : ((canAct && !inRank) ? `<span class="sk-cd-badge is-rank">${isEn() ? 'Rank' : '站位'}</span>` : (sk.cooldown ? `<span class="sk-cd-meta" title="${isEn() ? `Cooldown: ${sk.cooldown}T` : `冷却：${sk.cooldown} 回合`}">${isEn() ? `${sk.cooldown}t` : `${sk.cooldown}回`}</span>` : ''));
      const isSel = cd <= 0 && (selectedSkillId === sk.id || armedAoeSkillId === sk.id);
      const nmHtml = isEn() ? escapeHtml(sk.en_name || (tplSk && tplSk.en_name) || sk.name) : (window.DDBattlefieldPrimitives && typeof window.DDBattlefieldPrimitives.transformSkillForStance === 'function' ? (window.DDBattlefieldPrimitives.transformSkillForStance(h, sk).displayName || sk.name) : sk.name);
      const pipsHtml = `${renderPips(sk.fromRanks, 'f', true)}→${renderPips(sk.targetRanks, isSup ? 'a' : 't')}`;
      const weakState = (usable && cd <= 0 && !isSup) ? getSkillWeaknessBreakState(sk, isSup) : 0;
      const weakBadge = weakState === 2
        ? `<span class="sk-weak-badge is-break-ready" title="${isEn() ? 'Hits enemy weakness — triggers immediate Break!' : '命中敌方弱点——可立即触发破防！'}">${isEn() ? '💥BRK' : '💥破'}</span>`
        : (weakState === 1 ? `<span class="sk-weak-badge" title="${isEn() ? 'Hits enemy weakness — chips Break Shield' : '命中敌方弱点——削减架势盾'}">${isEn() ? '⚡WK' : '⚡弱'}</span>` : '');
      const cls = `dd-skill-btn ${isSel ? 'selected' : ''} ${usable ? '' : 'is-unusable'} ${cd > 0 ? 'on-cd' : ''} ${weakState === 2 ? 'has-break-ready' : (weakState === 1 ? 'has-weak-hit' : '')}`.trim();
      const bodyHtml = `<div class="sk-top-row"><div class="sk-ico">${icoHtml}</div>${weakBadge}${cdBadge}</div><div class="sk-nm">${nmHtml}</div><div class="sk-dmg">${dmgStr}</div><div class="sk-pips-row">${pipsHtml}</div>`;
      const _plainNm = isEn() ? (sk.en_name || (tplSk && tplSk.en_name) || sk.name) : sk.name;
      const _skTitle = `[${_skIdx + 1}] ${_plainNm} · ${dmgStr}`;
      return { sk, cd, usable, cls, bodyHtml, hotkey: String(_skIdx + 1), title: _skTitle, sig: `${h.uid}|${sk.id}|${cd}|${inRank ? 1 : 0}|${canAct ? 1 : 0}|${dmgStr}|${nmHtml}|${isEn() ? 1 : 0}|w${weakState}` };
    });
    const _existingBtns = row.querySelectorAll('.dd-skill-btn');
    const _reuseSkillNodes = _existingBtns.length === _skillSpecs.length && !!row.querySelector('#btnHudMoveFwd') && !!row.querySelector('#btnHudFlee');
    if (_reuseSkillNodes) {
      for (let _si = 0; _si < _skillSpecs.length; _si++) {
        const _sp = _skillSpecs[_si];
        const _b = _existingBtns[_si];
        if (_b.className !== _sp.cls) _b.className = _sp.cls;
        if (_b.dataset.sk !== _sp.sk.id) _b.dataset.sk = _sp.sk.id;
        const _uStr = _sp.usable ? '1' : '0';
        if (_b.dataset.usable !== _uStr) _b.dataset.usable = _uStr;
        const _cStr = String(_sp.cd);
        if (_b.dataset.cd !== _cStr) _b.dataset.cd = _cStr;
        if (_b.dataset.hotkey !== _sp.hotkey) _b.dataset.hotkey = _sp.hotkey;
        if (_b.title !== _sp.title) _b.title = _sp.title;
        if (_b.dataset.skSig !== _sp.sig) {
          _b.dataset.skSig = _sp.sig;
          _b.innerHTML = _sp.bodyHtml;
        }
      }
      const _mf = document.getElementById('btnHudMoveFwd'), _mb = document.getElementById('btnHudMoveBack'), _ps = document.getElementById('btnHudPass'), _fl = document.getElementById('btnHudFlee');
      const _aliveCnt = combat ? combat.heroes.filter(x => !x.dead).length : 4;
      const _enU = isEn();
      if (_mf) { _mf.disabled = !(canAct && (!combat || h.rank > 1)); _mf.title = _enU ? '[E] Move Forward 1 Rank' : '[E] 前进 1 格'; const _sp = _mf.querySelectorAll('span')[1]; if (_sp && _sp.textContent !== t.moveFwd) _sp.textContent = t.moveFwd; }
      if (_mb) { _mb.disabled = !(canAct && (!combat || h.rank < _aliveCnt)); _mb.title = _enU ? '[Q] Move Back 1 Rank' : '[Q] 后撤 1 格'; const _sp = _mb.querySelectorAll('span')[1]; if (_sp && _sp.textContent !== t.moveBack) _sp.textContent = t.moveBack; }
      if (_ps) { _ps.disabled = !canAct; _ps.title = _enU ? '[P] Pass Turn' : '[P] 跳过本回合'; const _pTxt = _enU ? 'Pass' : '跳过'; const _sp = _ps.querySelectorAll('span')[1]; if (_sp && _sp.textContent !== _pTxt) _sp.textContent = _pTxt; }
      if (_fl) { _fl.disabled = !canAct; _fl.title = _enU ? 'Attempt to Flee Battle' : '尝试撤离当前战斗'; const _fTxt = _enU ? 'Flee' : '逃跑'; const _sp = _fl.querySelectorAll('span')[1]; if (_sp && _sp.textContent !== _fTxt) _sp.textContent = _fTxt; }
    } else {
      row.innerHTML = _skillSpecs.map(_sp => `<button class="${_sp.cls}" style="position:relative" data-sk="${_sp.sk.id}" data-hotkey="${_sp.hotkey}" title="${escapeHtml(_sp.title)}" data-usable="${_sp.usable ? '1' : '0'}" data-cd="${_sp.cd}" data-sk-sig="${escapeHtml(_sp.sig)}">${_sp.bodyHtml}</button>`).join('') + `
        <button class="dd-util-btn" id="btnHudMoveFwd" title="${isEn() ? '[E] Move Forward 1 Rank' : '[E] 前进 1 格'}" ${(canAct && (!combat || h.rank > 1)) ? '' : 'disabled'}><span>${(window.DDSkillIcons && window.DDSkillIcons.renderActionIcon) ? window.DDSkillIcons.renderActionIcon('move_fwd', 18) : '➡'}</span><span>${t.moveFwd}</span></button>
        <button class="dd-util-btn" id="btnHudMoveBack" title="${isEn() ? '[Q] Move Back 1 Rank' : '[Q] 后撤 1 格'}" ${(canAct && (!combat || h.rank < combat.heroes.filter(x => !x.dead).length)) ? '' : 'disabled'}><span>${(window.DDSkillIcons && window.DDSkillIcons.renderActionIcon) ? window.DDSkillIcons.renderActionIcon('move_back', 18) : '⬅'}</span><span>${t.moveBack}</span></button>
        <button class="dd-util-btn" id="btnHudPass" title="${isEn() ? '[P] Pass Turn' : '[P] 跳过本回合'}" ${canAct ? '' : 'disabled'}><span>${(window.DDSkillIcons && window.DDSkillIcons.renderActionIcon) ? window.DDSkillIcons.renderActionIcon('pass', 18) : '⏸'}</span><span>${isEn() ? 'Pass' : '跳过'}</span></button><button class="dd-util-btn dd-util-flee" id="btnHudFlee" title="${isEn() ? 'Attempt to Flee Battle' : '尝试撤离当前战斗'}" style="margin-left:8px;border-color:rgba(244,63,94,0.55);" ${canAct ? '' : 'disabled'}><span>${(window.DDSkillIcons && window.DDSkillIcons.renderActionIcon) ? window.DDSkillIcons.renderActionIcon('flee', 18) : '🏃'}</span><span>${isEn() ? 'Flee' : '逃跑'}</span></button>`;
    }

    const descEl = document.getElementById('hudSkillDesc');
    const _skShortHud = (s) => {
      if (!s) return '';
      const _tplH = DD_HERO_BY_ID[h.id];
      const _tplS = _tplH && Array.isArray(_tplH.skills) ? _tplH.skills.find(x => x && x.id === s.id) : null;
      const _enMode = isEn();
      const _sName = _enMode ? (s.en_name || (_tplS && _tplS.en_name) || s.name) : s.name;
      const _sDesc = _enMode ? (s.en_desc || (_tplS && _tplS.en_desc) || s.desc || '') : (s.desc || '');
      const bits = [];
      if (s.dmgMax > 0) bits.push(_enMode ? `DMG ${s.dmgMin}-${s.dmgMax}` : `伤害 ${s.dmgMin}-${s.dmgMax}`);
      if (s.crit >= 10) bits.push(_enMode ? `CRIT +${s.crit}%` : `暴击 +${s.crit}%`);
      if (s.cooldown > 0) bits.push(_enMode ? `CD ${s.cooldown}T` : `冷却 ${s.cooldown}回合`);
      const meta = bits.length ? `<span class="sd-hl-meta">[${bits.join(' · ')}]</span>` : '';
      const _isSupS = (s.type === 'heal' || s.type === 'buff' || s.targetScope === 'ally' || s.targetScope === 'all_allies' || s.targetScope === 'self');
      const _wSt = getSkillWeaknessBreakState(s, _isSupS);
      const _wMeta = _wSt === 2
        ? `<span class="sd-hl-meta sd-hl-break">${_enMode ? '[💥 Break Ready!]' : '[💥 可立即破防!]'}</span>`
        : (_wSt === 1 ? `<span class="sd-hl-meta sd-hl-weak">${_enMode ? '[⚡ Hits Weakness]' : '[⚡ 命中弱点·削盾]'}</span>` : '');
      const descHtml = _enMode ? escapeHtml(_sDesc) : (window.DDFormatSkillDescHtml ? window.DDFormatSkillDescHtml(_sDesc) : escapeHtml(_sDesc));
      return `<span><b style="color:var(--gold-hi)">${escapeHtml(_sName)}</b> ${meta}${_wMeta}${descHtml}</span>`;
    };
    if (armedAoeSkillId) {
      const aObj = h.skills.find(x => x.id === armedAoeSkillId);
      if (aObj) descEl.innerHTML = `${_skShortHud(aObj)}<span style="color:#ffd166;white-space:nowrap;font-weight:800">${isEn() ? '⚡ Tap again!' : '⚡ 再点施放'}</span>`;
    } else if (selectedSkillId) {
      const sObj = h.skills.find(x => x.id === selectedSkillId);
      if (sObj) descEl.innerHTML = `${_skShortHud(sObj)}<span style="color:#ff99ac;white-space:nowrap">${t.tapTargetHint}</span>`;
    } else if (canAct) { const _fsT = document.getElementById('ddFormulaStrip'); if (_fsT) { _fsT.innerHTML = ''; } const _anyUsable = row.querySelector('[data-usable="1"]'); descEl.textContent = _anyUsable ? t.turnPrompt(isEn() ? (h.en_name || h.zh_name) : h.zh_name) : (isEn() ? '⚠️ No usable skills at this rank — Move or Pass turn.' : '⚠️ 当前站位无可用技能 — 请点击前进/后撤换位或跳过回合。'); }
    else descEl.textContent = (combat && combat.status === 'ongoing') ? t.waitEnemy : ((combat && combat.status === 'victory') ? (isEn() ? '🏆 Battle Victory!' : '🏆 战斗胜利！请领取战利品或继续探索') : t.explorePrompt(isEn() ? (h.en_name || h.zh_name) : h.zh_name));

    row.querySelectorAll('[data-sk]').forEach(btn => {
      const sk = h.skills.find(x => x.id === btn.dataset.sk);
      btn.onmouseenter = () => { if (sk) descEl.innerHTML = _skShortHud(sk); };
      btn.onclick = () => {
        if (!sk) return;
        const cd = Math.max(0, Math.floor(Number((h.cooldowns && h.cooldowns[sk.id]) || 0)) || 0);
        const inRank = !combat || DDCombat.unitCoversAnyRank(h, sk.fromRanks);
        const hasTarget = hasValidTarget(sk);
        if (btn.dataset.usable !== '1') {
          let reason = isEn() ? 'Not in active combat turn' : '当前不在该英雄的战斗行动回合';
          if (canAct && cd > 0) reason = isEn() ? `Cooldown: ${cd}T left` : `技能冷却中（剩余 ${cd} 回合）`;
          else if (canAct && !inRank) reason = isEn() ? `Requires rank ${sk.fromRanks.join('/')}` : `站位不符（需站位 ${(sk.fromRanks || []).join('/')} 号位）`;
          else if (canAct && !hasTarget) reason = isEn() ? 'No valid target in range — select another skill' : '当前射程内无合法目标，请先选有效目标或切换技能';
          descEl.innerHTML = `${_skShortHud(sk)}<span style="color:#ff99ac;white-space:nowrap">⚠️ ${reason}</span>`;
          showBanner(`${reason}`, true);
          return;
        }
        const isInstantScope = (sk.targetScope === 'self' || sk.targetScope === 'all_allies' || sk.targetScope === 'all' || sk.targetScope === 'front2' || sk.targetScope === 'back2');
        if (isInstantScope) {
          if (armedAoeSkillId === sk.id) {
            armedAoeSkillId = null;
            selectedSkillId = null;
            executeSingleStepAnimated({ action: 'skill', skill: sk }, () => runUntilHeroTurnAnimated());
          } else {
            selectedSkillId = null;
            armedAoeSkillId = sk.id;
            renderDungeonAll();
          }
        } else if (selectedSkillId === sk.id) {
          armedAoeSkillId = null; selectedSkillId = null;
          const hint = isEn() ? 'Skill selection canceled' : '已取消技能选中';
          descEl.innerHTML = `<span><b style="color:var(--gold-hi)">${sk.name}</b>: ${hint}</span>`;
          renderDungeonAll();
        } else {
          armedAoeSkillId = null;
          selectedSkillId = sk.id;
          renderDungeonAll();
        }
      };
    });
    const mf = document.getElementById('btnHudMoveFwd'), mb = document.getElementById('btnHudMoveBack'), fl = document.getElementById('btnHudFlee');
    if (mf) mf.onclick = () => { if (canAct) executeSingleStepAnimated({ action: 'move', delta: -1 }, () => runUntilHeroTurnAnimated()); };
    if (mb) mb.onclick = () => { if (canAct) executeSingleStepAnimated({ action: 'move', delta: 1 }, () => runUntilHeroTurnAnimated()); };
    const ps = document.getElementById('btnHudPass'); if (ps) ps.onclick = () => { if (canAct) executeSingleStepAnimated({ action: 'pass' }, () => runUntilHeroTurnAnimated()); }; if (fl) fl.onclick = () => { if (canAct) executeSingleStepAnimated({ action: 'flee' }, () => runUntilHeroTurnAnimated()); };
    if (window.DDCombatTacticalPreview && typeof window.DDCombatTacticalPreview.refreshSkillPreview === 'function') {
      window.DDCombatTacticalPreview.refreshSkillPreview();
    }
  }

  function renderHudCenterPanel() {
    const exp = G.exp; if (!exp) return;
    const supEl = document.getElementById('cPaneSupplies');
    const _supHeroes = combat
      ? combat.heroes
      : G.partyUids.map(uid => G.roster.find(h => h.uid === uid)).filter(Boolean);
    const _supHeroSig = _supHeroes.map(h => `${h.rosterUid || h.uid}:${Math.round(h.hp || 0)}:${Math.round(h.stress || 0)}`).join('|');
    const _supTorch = Math.round(Number(combat ? combat.torch : exp.torch) || 0);
    const supSig = `${isEn() ? '1' : '0'}|${inspectHeroUid || ''}|${_supTorch}|${_supHeroSig}|` + SUPPLY_DEFS.map(s => exp.supplies[s.id] || 0).join(',');
    if (supEl.dataset.supSig !== supSig) {
      supEl.dataset.supSig = supSig;
      supEl.innerHTML = SUPPLY_DEFS.map(s => {
        const cnt = exp.supplies[s.id] || 0;
        return `<div class="supply-item ${cnt <= 0 ? 'empty' : ''}" role="button" tabindex="${cnt > 0 ? '0' : '-1'}" aria-disabled="${cnt <= 0 ? 'true' : 'false'}" data-sup="${s.id}" title="${isEn() ? s.descEn : s.descZh}">
          <span class="s-cnt">${cnt}</span><span class="s-ico">${s.icon}</span><span class="s-nm">${isEn() ? s.en : s.zh}</span><span class="s-desc">${isEn() ? s.descEn : s.descZh}</span>
        </div>`;
      }).join('');
      supEl.querySelectorAll('[data-sup]').forEach(el => {
        el.onclick = () => useSupply(el.dataset.sup);
        el.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); useSupply(el.dataset.sup); } };
      });
      if (window.DDSupplyTriageBar && typeof window.DDSupplyTriageBar.mountSupplyTriage === 'function') {
        const _expView = combat ? Object.assign({}, exp, { torch: combat.torch }) : exp;
        window.DDSupplyTriageBar.mountSupplyTriage(supEl, _expView, _supHeroes, inspectHeroUid, getHeroMaxHp, isEn(), (uid) => {
          inspectHeroUid = uid;
          supEl.dataset.supSig = '';
          renderHudCenterPanel();
        });
      }
    }
    const lootEl = document.getElementById('cPaneLoot');
    const _lootRooms = (exp.map && Array.isArray(exp.map.rooms)) ? exp.map.rooms : (Array.isArray(exp.rooms) ? exp.rooms : []); const _lootVisitedCnt = _lootRooms.filter(r => r && r.visited).length;
    const _partyHeroesForLoot = (G.partyUids || []).map(uid => G.roster.find(x => x.uid === uid)).filter(Boolean);
    const _eqSig = _partyHeroesForLoot.map(h => Object.values(h.equipment || {}).join(',')).join(';');
    const lootSig = `${exp.lootGold}|${G.gold || 0}|${exp.lootOre || 0}|${exp.lootHeirlooms || 0}|${exp.floor || 1}|${_lootVisitedCnt}|${G.lang}|${combat ? 1 : 0}|${_eqSig}|${exp.lootItems.length}:${exp.lootItems[exp.lootItems.length - 1] || ''}`;
    if (lootEl.dataset.lootSig !== lootSig) {
      lootEl.dataset.lootSig = lootSig;
      if (window.DDDungeonLootSummary && typeof window.DDDungeonLootSummary.renderLootPaneHtml === 'function') {
        const _setsById = {};
        if (typeof DD_SETS !== 'undefined' && Array.isArray(DD_SETS)) {
          DD_SETS.forEach(st => { if (st && st.id) _setsById[st.id] = st; });
        }
        lootEl.innerHTML = window.DDDungeonLootSummary.renderLootPaneHtml(exp, DD_EQUIP_BY_ID, isEn(), {
          partyHeroes: _partyHeroesForLoot,
          inCombat: Boolean(combat),
          vault: G.vault || [],
          liveGold: G.gold || 0,
          canEquipFn: typeof canEquipInSlot === 'function' ? canEquipInSlot : null,
          setsById: _setsById,
        });
        window.DDDungeonLootSummary.syncLootTabBadge(exp, isEn());
        if (!lootEl.dataset.lootClickBound) {
          lootEl.dataset.lootClickBound = '1';
          lootEl.addEventListener('click', (ev) => {
            const pickBtn = ev.target.closest('[data-loot-equip-hero]');
            if (pickBtn) {
              ev.stopPropagation();
              if (combat) {
                showBanner(isEn() ? 'Equip is available right after combat!' : '战斗中无法换装，脱战后可立即穿戴！', true);
                return;
              }
              const hUid = pickBtn.dataset.lootEquipHero;
              const eqId = pickBtn.dataset.lootEquipItem;
              const hero = G.roster.find(x => x.uid === hUid);
              const it = DD_EQUIP_BY_ID[eqId];
              const vIdx = (G.vault || []).indexOf(eqId);
              if (!hero || !it || vIdx < 0) return;
              const compatSlots = (typeof getCompatibleSlots === 'function')
                ? getCompatibleSlots(it).filter(s => canEquipInSlot(it, s, hero.id))
                : [it.slot];
              const targetSlot = compatSlots.find(s => !(hero.equipment && hero.equipment[s])) || compatSlots[0];
              if (!targetSlot || (typeof canEquipInSlot === 'function' && !canEquipInSlot(it, targetSlot, hero.id))) {
                showBanner(isEn() ? '⛔ This gear is restricted to its signature hero!' : '⛔ 该装备仅限专属英雄穿戴！', true);
                return;
              }
              if (typeof ensureHeroRpgFields === 'function') ensureHeroRpgFields(hero);
              if (!hero.equipment) hero.equipment = {};
              G.vault.splice(vIdx, 1);
              if (hero.equipment[targetSlot]) {
                G.vault.push(hero.equipment[targetSlot]);
              }
              hero.equipment[targetSlot] = eqId;
              if (hero.enhanceMap) {
                if ((it.enhanceLv || 0) > (hero.enhanceMap[eqId] || 0)) hero.enhanceMap[eqId] = it.enhanceLv;
                else if ((hero.enhanceMap[eqId] || 0) > (it.enhanceLv || 0)) it.enhanceLv = hero.enhanceMap[eqId];
              }
              if (typeof clampHeroHp === 'function') clampHeroHp(hero);
              persist();
              if (typeof updateHamletHud === 'function') updateHamletHud();
              lootEl.dataset.lootSig = '';
              renderDungeonAll();
              const hLabel = isEn() ? (hero.en_name || hero.name) : (hero.zh_name || hero.name);
              const iLabel = isEn() ? (it.en_name || it.name) : it.name;
              showBanner(isEn() ? `${hLabel} equipped [${iLabel}] in real time!` : `${hLabel} 已实时穿戴【${iLabel}】！`);
              return;
            }
            const toggleBtn = ev.target.closest('[data-loot-equip-toggle]');
            if (toggleBtn) {
              ev.stopPropagation();
              if (combat || toggleBtn.dataset.lootInCombat === '1') {
                showBanner(isEn() ? 'Equip is available right after combat!' : '战斗中无法换装，脱战后可立即穿戴！', true);
                return;
              }
              const rowIdx = toggleBtn.dataset.lootEquipToggle;
              const picker = lootEl.querySelector(`[data-loot-picker-for="${rowIdx}"]`);
              if (picker) {
                const willOpen = !picker.classList.contains('open');
                lootEl.querySelectorAll('.dd-loot-hero-picker.open').forEach(el => el.classList.remove('open'));
                if (willOpen) picker.classList.add('open');
              }
              return;
            }
            const expTrigger = ev.target.closest('[data-loot-expand]');
            if (expTrigger) {
              const rowIdx = expTrigger.dataset.lootExpand;
              const detail = lootEl.querySelector(`[data-loot-detail-for="${rowIdx}"]`);
              if (detail) detail.classList.toggle('open');
            }
          });
        }
      } else {
        lootEl.innerHTML = [`<div>🪙 <b style="color:var(--gold-hi)">+${exp.lootGold}G</b></div>`]
          .concat(exp.lootItems.map(id => { const it = DD_EQUIP_BY_ID[id]; return it ? `<div>🎁 <b>${escapeHtml(it.name)}</b> (${escapeHtml(it.setZh || '')})</div>` : ''; })).join('');
      }
    }
    const logEl = document.getElementById('cPaneLog');
    const logSig = (G.lang || 'zh') + ':' + exp.log.length + ':' + (typeof exp.log[exp.log.length - 1] === 'object' ? JSON.stringify(exp.log[exp.log.length - 1]) : (exp.log[exp.log.length - 1] || ''));
    if (logEl.dataset.logSig === logSig) return;
    logEl.dataset.logSig = logSig;
    const _translateLogLine = (entry, toEn) => {
      if (entry && typeof entry === 'object') {
        return toEn ? (entry.en || entry.zh || '') : (entry.zh || entry.en || '');
      }
      let s = String(entry || '');
      if (!toEn || !/[\u4e00-\u9fff]/.test(s)) return s;
      // Lazily build cached ZH->EN lookup maps for heroes, monsters, skills, 48 reactions, and sets
      if (!window.__ddLogEnDictCache) {
        const dyn = new Map();
        const add = (zh, en) => {
          if (zh && en && typeof zh === 'string' && typeof en === 'string' && /[\u4e00-\u9fff]/.test(zh)) {
            if (!dyn.has(zh)) dyn.set(zh, en);
          }
        };
        if (typeof DD_HEROES !== 'undefined' && Array.isArray(DD_HEROES)) {
          DD_HEROES.forEach(hh => {
            if (!hh) return;
            add(hh.zh_name, hh.en_name);
            if (Array.isArray(hh.skills)) hh.skills.forEach(sk => sk && add(sk.name, sk.en_name || sk.nameEn));
          });
        }
        if (typeof DD_MONSTERS !== 'undefined' && Array.isArray(DD_MONSTERS)) {
          DD_MONSTERS.forEach(mm => {
            if (!mm) return;
            add(mm.zh_name, mm.en_name);
            if (Array.isArray(mm.skills)) mm.skills.forEach(sk => sk && add(sk.name, sk.en_name || sk.nameEn));
          });
        }
        if (typeof DD_REACTIONS !== 'undefined' && Array.isArray(DD_REACTIONS)) {
          DD_REACTIONS.forEach(rx => rx && add(rx.name || rx.zh, rx.en || rx.en_name));
        }
        if (typeof DD_EQUIPMENT_SETS !== 'undefined' && DD_EQUIPMENT_SETS && typeof DD_EQUIPMENT_SETS === 'object') {
          Object.values(DD_EQUIPMENT_SETS).forEach(st => st && add(st.zh || st.name, st.en || st.en_name));
        }
        if (typeof DD_REGIONS !== 'undefined' && Array.isArray(DD_REGIONS)) {
          DD_REGIONS.forEach(rg => rg && add(rg.zh_name || rg.name, rg.en_name || rg.short_en));
        }
        window.__ddLogEnDictCache = Array.from(dyn.entries()).sort((a, b) => b[0].length - a[0].length);
      }
      // First apply structured regex patterns for fluent English combat sentences
      s = s.replace(/[【\[]持续伤害[】\]]\s*(.+?)\s*受到\s*(\d+)\s*点异常伤害[！!]?/g, '[DoT] $1 took $2 DoT DMG!');
      s = s.replace(/[【\[]举盾掩护[】\]]\s*(.+?)\s*为残血同伴撑起\s*\+?(\d+)\s*护盾[！!]?/g, '[Shield Cover] $1 granted wounded ally +$2 Shield!');
      s = s.replace(/[【\[]蓄潮护盾[】\]]\s*(.+?)\s*吸收\s*(\d+)\s*伤害\s*[（(]余盾\s*(\d+)[）)][！!]?/g, '[Tide Shield] $1 absorbed $2 DMG ($3 left)!');
      s = s.replace(/[【\[]暴击治疗[】\]]/g, '[CRIT Heal]');
      s = s.replace(/[【\[]族群狂怒[】\]]\s*(.+?)\s*见同伴倒下提速\s*([+\d]+)\s*\/\s*增伤\s*([+\d%]+)[！!]?/g, '[Pack Fury] $1 enraged by fallen ally: SPD $2 / DMG $3!');
      s = s.replace(/[【\[]噬尸狂化[】\]]\s*(.+?)\s*吞食尸体回血\s*([+\d]+)\s*且增伤\s*([+\d%]+)[！!]?/g, '[Corpse Feast] $1 devoured a corpse: HP $2 & DMG $3!');
      s = s.replace(/[【\[]强音拍·破浪音波[】\]]\s*(\d+%?)穿甲\+(\d+%?)增伤[，,]\s*将\s*(.+?)\s*击退\s*(\d+)\s*格[！!]?/g, '[Forte · Wave Lance] $1 Armor Pen +$2 DMG, knocked $3 back $4 rank!');
      s = s.replace(/[【\[]和弦拍·潮汐咏叹[】\]]\s*清除\s*(.+?)\s*流血\/灼烧\/枯萎[，,]\s*残血额外赋予\s*([+\d]+)\s*护盾[！!]?/g, '[Chord · Tidal Hymn] cleansed $1\'s DoTs & granted $2 bonus Shield!');
      s = s.replace(/[【\[]和弦拍·海妖回响[】\]]\s*全队减压\s*(\d+)[！!]?/g, '[Chord · Siren Echo] Party Stress -$1!');
      s = s.replace(/[【\[]强音拍·贝壳共鸣[】\]]\s*(.+?)\s*获得\s*(\d+)\s*回合反击[，,]\s*全队暴击\s*([+\d%]+)\s*[（(](\d+)回合[）)]\s*并震荡敌方前排造成\s*([\d\-]+)\s*真伤[！!]?/g, '[Forte · Shell Resonance] $1 gained $2T Riposte, Party CRIT $3 ($4T) & shocked enemy front for $5 True DMG!');
      s = s.replace(/[【\[]扰阵冲撞[】\]]\s*(.+?)\s*撞退前排英雄\s*(\d+)\s*格[！!]?/g, '[Disrupt Charge] $1 knocked front hero back $2 rank!');
      s = s.replace(/[【\[]超载链爆[】\]]\s*元素共振达到临界[！!]\s*额外造成\s*(\d+)\s*共振伤[，,]\s*全队最高压英雄减压\s*(\d+)[！!]?/g, '[Overload Chain] Elemental resonance critical! +$1 resonance DMG & highest-stress hero -$2 Stress!');
      s = s.replace(/处于\s*(眩晕|冻结|惊恐|失神)\s*状态[，,]?\s*跳过本回合[！!]?/g, (_, st) => `is ${({ '眩晕': 'Stunned', '冻结': 'Frozen', '惊恐': 'Panicked', '失神': 'Dazed' }[st] || st)} and skipped turn!`);
      s = s.replace(/[【\[]凌空断首[】\]]\s*(.+?)\s*(\d+)号位处决触发凌空断首[，,]\s*必暴且伤害\s*([+\d%]+)[！!]?/g, '[Sky Guillotine] $1 executed from Rank $2: guaranteed CRIT & DMG $3!');
      s = s.replace(/(\d+)号位处决触发/g, 'Rank $1 execute triggered ');
      s = s.replace(/必暴且/g, 'guaranteed CRIT & ');
      s = s.replace(/[【\[]强音拍·潮汐咏叹[】\]]\s*清除\s*(.+?)\s*减益[，,]\s*赋予\s*伤害\s*([+\d%]+)\s*[（(](\d+)回合[）)]并恢复火把\s*([+\d]+)[！!]?/g, '[Forte · Tidal Hymn] cleansed $1\'s debuffs, granted $2 DMG ($3T) & Torch $4!');
      s = s.replace(/[【\[]和弦拍·贝壳共鸣[】\]]\s*(.+?)\s*获得(\d+)回合反击并清除眩晕\/减速[，,]\s*(.+?)\s*自身闪避\s*([+\d]+)\s*[（(](\d+)回合[）)][！!]?/g, '[Chord · Shell Resonance] $1 gained $2T Riposte & cleansed Stun/Slow; $3 gained $4 DODGE ($5T)!');
      s = s.replace(/[【\[]音律连携[】\]]\s*交替变奏成功[！!]\s*(.+?)\s*自身减压\s*(\d+)\s*并回血\s*([+\d]+)[，,]\s*切换至[【\[](和弦拍|强音拍)[】\]][！!]?/g, (_, who, st, hp, mode) => `[Tempo Link] Tempo shift! ${who} -${st} Stress & ${hp} HP, switched to [${mode === '和弦拍' ? 'Chord' : 'Forte'}]!`);
      s = s.replace(/战斗胜利[！!]\s*耗时\s*(\d+)\s*回合\s*·\s*战利品金币\s*([+\d]+)[。.]?/g, 'Victory! $1 rounds · Loot $2G.');
      s = s.replace(/战斗失败[！!。.]?/g, 'Defeat!');
      s = s.replace(/[【\[]元素反应·([^】\]]+)[】\]]\s*在\s*(.+?)\s*身上引爆[，,]\s*造成\s*(\d+)\s*反应爆发伤害[！!]?/g, '[Reaction · $1] detonated on $2 for $3 burst DMG!');
      s = s.replace(/(^|\s)([^\s\]]+(?:\s+[^\s的]+)?)\s*的「([^」]+)」被\s*(.+?)\s*闪避[！!]?/g, '$1$2\'s "$3" was DODGED by $4!');
      s = s.replace(/(^|\s)([^\s\]]+(?:\s+[^\s的]+)?)\s*的「([^」]+)」被\s*(.+?)\s*抵抗[！!]?/g, '$1$2\'s "$3" was RESISTED by $4!');
      s = s.replace(/(.+?)\s*倒下并化为尸体占位[。.]?/g, '$1 fell and left a corpse.');
      s = s.replace(/(.+?)\s*被彻底消灭[！!。.]?/g, '$1 was completely destroyed!');
      s = s.replace(/(.+?)\s*被彻底击碎消散[！!。.]?/g, '$1 was shattered and destroyed!');
      s = s.replace(/\[持续(?:治疗|healed)\]\s*(.+?)\s*(?:恢复了?|回复了?|restored了?)\s*(\d+)\s*(?:点?生命|HP)[！!。.]?/gi, '[Regen] $1 restored $2 HP!');
      s = s.replace(/\[持续(?:减压|Calm)\]\s*(.+?)\s*(?:减压|缓解了?|relieved)\s*(\d+)\s*(?:点?压力|Stress)[！!。.]?/gi, '[Calm] $1 relieved $2 Stress!');
      s = s.replace(/(.+?)\s*(?:获得了?|获得)\s*(\d+)\s*(?:点?护盾|Shield)[！!。.]?/g, '$1 gained $2 Shield!');
      s = s.replace(/(.+?)\s*带领(?:小队|Party)\s*成功逃离战斗[！!。.]?/gi, '$1 led the party to retreat safely!');
      s = s.replace(/标记\s*(.+?)\s*[（(](\d+)\s*(?:回合|T)[）)][，,]?\s*(?:并为|&\s*为)\s*(.+?)\s*(?:减压|Stress\s*-\s*)\s*(\d+)[！!。.]?/gi, 'Marked $1 ($2T) & relieved $4 Stress on $3!');
      s = s.replace(/([A-Za-z]+)\s*了\b/g, '$1');
      s = s.replace(/为\s*(.+?)\s*恢复了?\s*(\d+)\s*点?生命[，,。.]?\s*并减压\s*(\d+)[！!]?/g, 'restored $2 HP to $1 & -$3 Stress!');
      s = s.replace(/为\s*(.+?)\s*回复了?\s*(\d+)\s*点?生命[，,。.]?\s*并减压\s*(\d+)[！!]?/g, 'restored $2 HP to $1 & -$3 Stress!');
      s = s.replace(/为\s*(.+?)\s*恢复了?\s*(\d+)\s*点?生命[。.]?/g, 'restored $2 HP to $1.');
      s = s.replace(/为\s*(.+?)\s*回复了?\s*(\d+)\s*点?生命[。.]?/g, 'restored $2 HP to $1.');
      s = s.replace(/并减压\s*(\d+)[！!]?/g, ' & -$1 Stress!');
      s = s.replace(/使用「([^」]+)」命中\s*/g, 'used "$1" on ');
      s = s.replace(/施放「([^」]+)」命中\s*/g, 'cast "$1" on ');
      s = s.replace(/使用「([^」]+)」/g, 'used "$1"');
      s = s.replace(/施放「([^」]+)」/g, 'cast "$1"');
      // Replace cached entity/skill/reaction/set names (longest first)
      const cache = window.__ddLogEnDictCache;
      for (let i = 0; i < cache.length; i++) {
        if (s.indexOf(cache[i][0]) >= 0) s = s.split(cache[i][0]).join(cache[i][1]);
      }
      if (!/[\u4e00-\u9fff]/.test(s)) return s;
      const pairs = [
        ['【永久阵亡】', '[PERMADEATH] '], ['[战利品折算]', '[Loot Salvage]'], ['[入袋]', '[Loot]'],
        ['[奇物·', '[Curio · '], ['[饥饿检定]', '[Hunger Check]'], ['[饥饿折磨]', '[Starving]'],
        ['[新手启程保底]', '[Novice Drop Aid]'], ['未掉落杂装，转化为远征补给', 'Converted salvage into expedition supplies'],
        ['【持续伤害】', '[DoT]'], ['【举盾掩护】', '[Shield Cover]'], ['【弱点击破】', '[BREAK]'],
        ['【破防】', '[BREAK]'], ['【套装触发】', '[Set Proc]'], ['【区域魂】', '[Set Soul]'],
        ['点异常伤害', ' DoT DMG'], ['反应爆发伤害', ' Reaction burst DMG'], ['点真实伤害', ' True DMG'],
        ['倒下并化为尸体占位', ' fell and left a corpse'], ['为残血同伴撑起', ' granted wounded ally '],
        ['身上引爆', ' detonated'], ['陷入死门', ' hit Death\'s Door'], ['抵抗死门', ' resisted Deathblow'],
        ['跳过本回合', ' skipped turn'], ['精铁', 'Ore'], ['传家宝', 'Heirlooms'],
        ['命中', ' hit '], ['受到', ' took '], ['使用', ' used '], ['施放', ' cast '],
        ['对', ' on '], ['造成', ' dealt '], ['点伤害', ' DMG'], ['伤害', ' DMG'],
        ['暴击！', 'CRIT! '], ['暴击', 'CRIT'], ['未命中', 'MISS'], ['闪避', 'DODGE'],
        ['持续治疗', 'Regen'], ['持续减压', 'Calm'], ['恢复了', 'restored'], ['回复了', 'restored'], ['点生命', ' HP'],
        ['生命', 'HP'], ['标记', 'Marked'],
        ['减压', 'Stress -'], ['压力', 'Stress'], ['灼烧', 'Burn'], ['流血', 'Bleed'],
        ['枯萎', 'Blight'], ['剧毒', 'Blight'], ['冻结', 'Freeze'], ['感电', 'Shock'],
        ['眩晕', 'Stun'], ['护盾', 'Shield'], ['反击', 'Riposte'], ['援护', 'Guard'],
        ['击杀', 'slain'], ['阵亡', 'fallen'], ['陨落于', 'fell in '], ['已安葬至城镇墓园！', 'laid to rest in the Graveyard!'],
        ['触发元素反应', 'triggered Reaction'], ['元素反应', 'Reaction'], ['过载', 'Overload'],
        ['融化', 'Melt'], ['蒸发', 'Vaporize'], ['超导', 'Superconduct'], ['绽放', 'Bloom'],
        ['扩散', 'Swirl'], ['结晶', 'Crystallize'], ['瓦砾', 'rubble'], ['铁铲', 'Shovel'],
        ['探索高压心脏骤停！生命骤降至 1 并负伤！', ' suffered a Heart Attack from high stress! HP dropped to 1 & injured!'],
        ['全队', 'Party '], ['小队', 'Party '], ['干粮', 'Food'], ['火把', 'Torch'],
        ['在 ', 'on '], ['的', '\'s '], ['被', 'by '],
        ['和弦拍·海妖回响', 'Chord · Siren Echo'], ['和弦拍·潮汐咏叹', 'Chord · Tidal Hymn'],
        ['和弦拍·破浪音波', 'Chord · Wave Lance'], ['和弦拍·贝壳共鸣', 'Chord · Shell Resonance'],
        ['强音拍·潮汐咏叹', 'Forte · Tidal Hymn'], ['强音拍·破浪音波', 'Forte · Wave Lance'],
        ['强音拍·贝壳共鸣', 'Forte · Shell Resonance'], ['强音拍·破防反击爆发', 'Forte · Break Counter Burst'],
        ['和弦拍·护盾格挡安魂', 'Chord · Aegis Requiem'], ['凌空断首', 'Sky Guillotine'],
        ['残影副刃', 'Afterimage Blade'], ['寒尾破防', 'Frost Tail Break'], ['援护挡刀', 'Guard Intercept'],
        ['援护协反', 'Guard Counter'], ['护盾吸收', 'Shield Absorb'], ['持续减压', 'Stress HoT'],
        ['持续治疗', 'Heal HoT'], ['暴击汲魂', 'Crit Soul Siphon'], ['圣域不朽', 'Immortal Sanctuary'],
        ['星界分身', 'Astral Clone'], ['分身追击', 'Clone Follow-Up'], ['极寒凝滞', 'Deep Freeze'],
        ['极寒霜蚀', 'Frostbite'], ['机蜂超频', 'Drone Overclock'], ['无蜂代价', 'No-Drone Cost'],
        ['影袭收割', 'Shadow Reap'], ['潜影蓄势', 'Shadow Charge'], ['暗夜隐身', 'Night Stealth'],
        ['暗夜窃益', 'Buff Steal'], ['剑圣反噬', 'Blademaster Backlash'], ['剑意换步', 'Sword Step'],
        ['失衡处决', 'Stagger Execute'], ['弱点锁定', 'Weakpoint Lock'], ['先手突袭', 'Ambush'],
        ['死门生还', 'Death\'s Door Survived'], ['濒死抵抗', 'Deathblow Resisted'], ['濒死护佑', 'Near-Death Ward'],
        ['手操打断成功', 'Manual Interrupt!'], ['心脏骤停', 'Heart Attack'], ['不屈意志', 'Iron Will'],
        ['心智清明', 'Clear Mind'], ['心境澄明', 'Serene Mind'], ['压力上限', 'Max Stress'],
        ['斩杀嗜血', 'Execution Bloodlust'], ['清尸破阵', 'Corpse Clear'], ['昼夜切相', 'Day/Night Shift'],
        ['暖炉提灯照', 'Hearth Lantern'], ['极意元素链', 'Elemental Chain'], ['架势重整', 'Stance Reset'],
        ['姿态规避', 'Stance Evade'], ['契约代价', 'Pact Cost'], ['咒印反噬', 'Hex Backlash'],
        ['厄运转嫁', 'Hex Transfer'], ['冥秤裁定', 'Scale Judgment'], ['圣焰炸骸', 'Sacred Corpse Blast'],
        ['圣焰誓约爆', 'Sacred Oath Detonation'], ['异界幻雾', 'Eldritch Mist'], ['灵阵召唤', 'Spirit Summon'],
        ['灾厄引爆', 'Calamity Detonation'], ['照明锁定', 'Torch Lock'], ['献祭急救', 'Sacrifice Triage'],
        ['满编献祭', 'Full-Party Sacrifice'], ['偏执拒疗', 'Paranoid Refusal'], ['暴躁失控', 'Irrational Outburst'],
        ['惊恐后撤', 'Fearful Retreat'], ['严阵以待', 'Brace'], ['全军乱阵', 'Party Shuffled'],
        ['扰阵冲撞', 'Disrupt Charge'], ['玉碎护佑', 'Jade Shatter Ward'], ['疾风连携', 'Gale Link'],
        ['盾反震击', 'Shield Counter Shock'], ['破绽处决', 'Expose Execute'], ['破阵失衡', 'Formation Stagger'],
        ['破隐共享', 'Unstealth Share'], ['破隐狙杀', 'Unstealth Snipe'], ['破隐窃魂', 'Unstealth Siphon'],
        ['破隐飞刃', 'Unstealth Dagger'], ['神经瘫痪', 'Neural Paralysis'], ['窑变涅槃', 'Kiln Nirvana'],
        ['篝火守夜', 'Campfire Watch'], ['精神折磨', 'Affliction'], ['绝望放弃', 'Hopeless Pass'],
        ['羁绊协战', 'Bond Assist'], ['美德护心', 'Virtue Shield'], ['美德振奋', 'Virtue Rally'],
        ['美德觉醒', 'Virtue Awakened'], ['荆棘反伤', 'Thorns Reflect'], ['蚀命转嫁', 'Life Drain Transfer'],
        ['蜂哨联动', 'Drone Whistle Link'], ['血咒代价', 'Blood Hex Cost'], ['血咒超载', 'Blood Hex Overload'],
        ['血杯免死', 'Chalice Death Ward'], ['血杯破灭', 'Chalice Shattered'], ['血阵代价', 'Blood Array Cost'],
        ['补釉粘瓷甲', 'Glaze Porcelain Armor'], ['败血瘟疫', 'Septic Plague'], ['赏金处决', 'Bounty Execute'],
        ['超载链爆', 'Overload Chain'], ['迅捷连动', 'Swift Extra Turn'], ['过热爆发', 'Overheat Burst'],
        ['过载余震', 'Overload Aftershock'], ['过载引爆', 'Overload Detonate'], ['过载蓄能', 'Overload Charge'],
        ['连杀追猎', 'Kill Streak Hunt'], ['遭敌伏击', 'Ambushed!'], ['重伤抑制', 'Grievous Wound'],
        ['重整阵型', 'Regroup'], ['阵营光环', 'Faction Aura'], ['阶段反制成功', 'Phase Countered!'],
        ['阶段预警释放', 'Phase Telegraph Fired'], ['雾影偏折', 'Mist Deflect'], ['青花碎瓷', 'Porcelain Shards'],
        ['高光暴露', 'Spotlight Expose'], ['高危蓄力释放', 'Charged Blast Released'], ['高危蓄力', 'High-Threat Charge'],
        ['高压泄压', 'Stress Vent'], ['高压锁链', 'High-Stress Chain'], ['魅惑倒戈', 'Charmed Betrayal'],
        ['魅惑失神', 'Charmed Daze'], ['魅惑转破绽', 'Charm Expose'],
        ['撞退前排英雄', ' knocked front hero back '], ['震荡敌方前排', ' shocked enemy front '],
        ['敌方前排', 'enemy front'], ['敌方后排', 'enemy back'], ['我方前排', 'ally front'], ['我方后排', 'ally back'],
        ['前排英雄', 'front hero'], ['后排英雄', 'back hero'], ['前排', 'front'], ['后排', 'back'],
        ['敌方', 'enemy '], ['我方', 'ally '], ['英雄', 'hero'], ['目标', 'target'], ['自身', 'self'],
        ['获得', ' gained '], ['震荡', ' shocked '], ['真伤', ' True DMG'], ['击退', ' knocked back '],
        ['撞退', ' knocked back '], ['拉扯', ' pulled '], ['护甲', 'ARM'], ['速度', 'SPD'], ['免伤', 'DMG Red'],
        ['必暴', 'Guaranteed CRIT'], ['触发', ' triggered '], ['吸收', ' absorbed '], ['余盾', 'Shield left '],
        ['号位', ' Rank '], ['处决', ' execute '], ['额外', ' bonus '], ['清除', ' cleansed '],
        ['残血', 'low-HP '], ['赋予', ' granted '], ['回合', 'T'], ['格', ' rank'],
        ['且', ' & '], ['并', ' & '], ['点', ' '],
        ['「', '"'], ['」', '"'], ['（', ' ('], ['）', ')'], ['【', '['], ['】', ']'], ['：', ': '], ['，', ', '], ['。', '.'], ['！', '!'], ['、', ', ']
      ];
      for (let i = 0; i < pairs.length; i++) {
        if (s.indexOf(pairs[i][0]) >= 0) s = s.split(pairs[i][0]).join(pairs[i][1]);
      }
      return s.replace(/\s{2,}/g, ' ').replace(/\s+([,\.!?:\)])/g, '$1').trim();
    };
    const _logEn = isEn();
    logEl.innerHTML = exp.log.slice(-40).map(l => {
      const s = _translateLogLine(l, _logEn);
      const cls = /反应|暴击|CRIT|美德|Reaction|Virtue/i.test(s) ? 'log-rx'
        : (/治疗|回复|减压|净化|援护|护盾|Heal|Restore|Stress\s*-|Purify|Guard|Shield/i.test(s) ? 'log-heal'
        : (/压力\s*\+|折磨|心脏骤停|阵亡|诅咒|Stress\s*\+|Afflict|Heart Attack|Fallen|Curse/i.test(s) ? 'log-stress'
        : (/战利品|入袋|精铁|传家宝|EXP|Loot|Ore|Heirloom/i.test(s) ? 'log-loot'
        : (/造成|灼烧|流血|枯萎|伤|dmg|Burn|Bleed|Blight/i.test(s) ? 'log-dmg' : ''))));
      return `<div class="${cls}">${escapeHtml(s)}</div>`;
    }).join('');
    if (window.DDCombatUxSpeedLog && typeof window.DDCombatUxSpeedLog.enhanceLogPane === 'function') window.DDCombatUxSpeedLog.enhanceLogPane(logEl);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function buildRoomVectorBadge(type, x, y, r, color) {
    const s = (r * 0.56);
    const sw = (r >= 16 ? 1.8 : 1.45);
    const c = color || '#e7cfa0';
    switch (type) {
      case 'start':
        return `<path d="M${(x - s*0.72).toFixed(1)} ${(y + s*0.78).toFixed(1)} V${(y - s*0.1).toFixed(1)} A${(s*0.72).toFixed(1)} ${(s*0.72).toFixed(1)} 0 0 1 ${(x + s*0.72).toFixed(1)} ${(y - s*0.1).toFixed(1)} V${(y + s*0.78).toFixed(1)} M${(x - s*0.95).toFixed(1)} ${(y + s*0.78).toFixed(1)} H${(x + s*0.95).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
      case 'boss':
        return `<path d="M${(x - s*0.85).toFixed(1)} ${(y + s*0.62).toFixed(1)} L${(x - s*0.92).toFixed(1)} ${(y - s*0.42).toFixed(1)} L${(x - s*0.36).toFixed(1)} ${(y + s*0.08).toFixed(1)} L${x.toFixed(1)} ${(y - s*0.72).toFixed(1)} L${(x + s*0.36).toFixed(1)} ${(y + s*0.08).toFixed(1)} L${(x + s*0.92).toFixed(1)} ${(y - s*0.42).toFixed(1)} L${(x + s*0.85).toFixed(1)} ${(y + s*0.62).toFixed(1)} Z" fill="${c}" stroke="#120c16" stroke-width="0.9" stroke-linejoin="round"/>`;
      case 'treasure':
        return `<rect x="${(x - s*0.82).toFixed(1)}" y="${(y - s*0.42).toFixed(1)}" width="${(s*1.64).toFixed(1)}" height="${(s*1.12).toFixed(1)}" rx="1.6" fill="none" stroke="${c}" stroke-width="${sw}"/><path d="M${(x - s*0.82).toFixed(1)} ${(y + s*0.05).toFixed(1)} H${(x + s*0.82).toFixed(1)}" stroke="${c}" stroke-width="${sw}"/><rect x="${(x - s*0.18).toFixed(1)}" y="${(y - s*0.12).toFixed(1)}" width="${(s*0.36).toFixed(1)}" height="${(s*0.44).toFixed(1)}" rx="0.8" fill="${c}"/>`;
      case 'curio':
        return `<path d="M${(x - s*0.65).toFixed(1)} ${(y - s*0.62).toFixed(1)} H${(x + s*0.65).toFixed(1)} L${(x + s*0.35).toFixed(1)} ${(y + s*0.12).toFixed(1)} H${(x - s*0.35).toFixed(1)} Z M${x.toFixed(1)} ${(y + s*0.12).toFixed(1)} V${(y + s*0.68).toFixed(1)} M${(x - s*0.52).toFixed(1)} ${(y + s*0.68).toFixed(1)} H${(x + s*0.52).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
      case 'peddler':
        return `<path d="M${(x - s*0.35).toFixed(1)} ${(y - s*0.72).toFixed(1)} L${(x + s*0.35).toFixed(1)} ${(y - s*0.72).toFixed(1)} L${(x + s*0.2).toFixed(1)} ${(y - s*0.32).toFixed(1)} C${(x + s*0.82).toFixed(1)} ${(y - s*0.1).toFixed(1)} ${(x + s*0.82).toFixed(1)} ${(y + s*0.72).toFixed(1)} ${x.toFixed(1)} ${(y + s*0.72).toFixed(1)} C${(x - s*0.82).toFixed(1)} ${(y + s*0.72).toFixed(1)} ${(x - s*0.82).toFixed(1)} ${(y - s*0.1).toFixed(1)} ${(x - s*0.2).toFixed(1)} ${(y - s*0.32).toFixed(1)} Z" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linejoin="round"/><circle cx="${x.toFixed(1)}" cy="${(y + s*0.22).toFixed(1)}" r="${(s*0.18).toFixed(1)}" fill="${c}"/>`;
      case 'camp':
        return `<path d="M${x.toFixed(1)} ${(y - s*0.82).toFixed(1)} C${(x + s*0.68).toFixed(1)} ${(y - s*0.12).toFixed(1)} ${(x + s*0.62).toFixed(1)} ${(y + s*0.56).toFixed(1)} ${x.toFixed(1)} ${(y + s*0.72).toFixed(1)} C${(x - s*0.62).toFixed(1)} ${(y + s*0.56).toFixed(1)} ${(x - s*0.68).toFixed(1)} ${(y - s*0.12).toFixed(1)} ${x.toFixed(1)} ${(y - s*0.82).toFixed(1)} Z" fill="${c}" opacity="0.9"/>`;
      case 'stairs':
        return `<path d="M${(x - s*0.75).toFixed(1)} ${(y + s*0.65).toFixed(1)} H${(x - s*0.25).toFixed(1)} V${(y + s*0.2).toFixed(1)} H${(x + s*0.25).toFixed(1)} V${(y - s*0.25).toFixed(1)} H${(x + s*0.75).toFixed(1)} V${(y - s*0.68).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
      case 'elite':
        return `<path d="M${(x - s*0.72).toFixed(1)} ${(y - s*0.72).toFixed(1)} L${(x + s*0.72).toFixed(1)} ${(y + s*0.72).toFixed(1)} M${(x + s*0.72).toFixed(1)} ${(y - s*0.72).toFixed(1)} L${(x - s*0.72).toFixed(1)} ${(y + s*0.72).toFixed(1)}" stroke="${c}" stroke-width="${(sw + 0.35).toFixed(2)}" stroke-linecap="round"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(s*0.28).toFixed(1)}" fill="${c}"/>`;
      default: // normal combat: crossed blades
        return `<path d="M${(x - s*0.68).toFixed(1)} ${(y - s*0.68).toFixed(1)} L${(x + s*0.68).toFixed(1)} ${(y + s*0.68).toFixed(1)} M${(x + s*0.68).toFixed(1)} ${(y - s*0.68).toFixed(1)} L${(x - s*0.68).toFixed(1)} ${(y + s*0.68).toFixed(1)} M${(x - s*0.56).toFixed(1)} ${(y + s*0.2).toFixed(1)} L${(x - s*0.2).toFixed(1)} ${(y + s*0.56).toFixed(1)} M${(x + s*0.56).toFixed(1)} ${(y + s*0.2).toFixed(1)} L${(x + s*0.2).toFixed(1)} ${(y + s*0.56).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"/>`;
    }
  }

  function buildDungeonSvgMarkup(map, W, H, large) {
    const padX = large ? 44 : 20, padY = large ? 38 : 14;
    const rooms = Array.isArray(map.rooms) ? map.rooms : [];
    const xs = rooms.map(r => Number(r.gx || 0)), ys = rooms.map(r => Number(r.gy || 0));
    const minX = xs.length ? Math.min(...xs) : 0, maxX = xs.length ? Math.max(...xs) : 5;
    const minY = ys.length ? Math.min(...ys) : 0, maxY = ys.length ? Math.max(...ys) : 2;
    const spanX = Math.max(0.6, maxX - minX), spanY = Math.max(0.6, maxY - minY);
    const availW = Math.max(60, W - padX * 2), availH = Math.max(40, H - padY * 2);
    const baseScale = Math.min(availW / spanX, availH / spanY);
    const scaleX = Math.min(availW / spanX, baseScale * (large ? 1.85 : 2.85));
    const scaleY = Math.min(availH / spanY, baseScale * 1.15);
    const usedW = spanX * scaleX, usedH = spanY * scaleY;
    const offX = padX + (availW - usedW) / 2, offY = padY + (availH - usedH) / 2;
    const nodeR = large ? 19 : 12.4;
    const tileR = large ? 4.6 : 2.7;

    // Precompute room coordinates with deterministic non-overlap separation pass
    const posById = new Map();
    const pts = rooms.map(r => ({
      id: r.id,
      x: offX + (Number(r.gx || 0) - minX) * scaleX,
      y: offY + (Number(r.gy || 0) - minY) * scaleY,
    }));
    const minDist = nodeR * (large ? 2.8 : 2.55);
    for (let iter = 0; iter < 8; iter++) {
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          let dx = pts[j].x - pts[i].x, dy = pts[j].y - pts[i].y;
          let d = Math.hypot(dx, dy) || 0.01;
          if (d < minDist) {
            const push = (minDist - d) * 0.52;
            const ux = dx / d, uy = dy / d;
            pts[i].x -= ux * push; pts[i].y -= uy * push;
            pts[j].x += ux * push; pts[j].y += uy * push;
          }
        }
      }
      for (let i = 0; i < pts.length; i++) {
        pts[i].x = Math.max(padX, Math.min(W - padX, pts[i].x));
        pts[i].y = Math.max(padY, Math.min(H - padY, pts[i].y));
      }
    }
    pts.forEach(p => posById.set(p.id, { x: Number(p.x.toFixed(1)), y: Number(p.y.toFixed(1)) }));
    const xy = r => posById.get(r.id) || { x: W / 2, y: H / 2 };

    // Dark smoky gothic cartography watermark (subtle gold-ash compass & borders)
    let out = `<g opacity="0.18" fill="none" stroke="#b69362" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
      <rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="8" stroke-dasharray="3 4" opacity="0.45"/>
      <circle cx="${W - 18}" cy="18" r="8" stroke-dasharray="2 2"/>
      <path d="M${W - 18} 8 L${W - 16} 18 L${W - 18} 28 L${W - 20} 18 Z"/>
      <path d="M12 ${H - 12} L28 ${H - 22} L42 ${H - 15} L58 ${H - 24} L72 ${H - 12}" opacity="0.5"/>
    </g>`;

    let lanternPos = null;
    (map.corridors || []).forEach((c, cIdx) => {
      const rA = rooms[c.from], rB = rooms[c.to];
      if (!rA || !rB) return;
      const a = xy(rA), b = xy(rB);
      const dx = b.x - a.x, dy = b.y - a.y;
      const segLen = Math.hypot(dx, dy) || 1;
      const inset = Math.min(segLen * 0.34, nodeR + tileR + (large ? 5 : 3.5));
      const sx = a.x + (dx / segLen) * inset, sy = a.y + (dy / segLen) * inset;
      const ex = b.x - (dx / segLen) * inset, ey = b.y - (dy / segLen) * inset;
      const bend = ((cIdx % 2 === 0 ? 1 : -1) * Math.min(large ? 10 : 6, segLen * 0.1));
      const nx = -dy / segLen, ny = dx / segLen;
      const cx = (sx + ex) / 2 + nx * bend, cy = (sy + ey) / 2 + ny * bend;
      const isCorrActive = !map.inRoom && map.corridorId === c.id;
      const corrExplored = Boolean(rA.visited || rB.visited || isCorrActive);
      const lineStroke = isCorrActive ? '#f4b942' : (corrExplored ? '#9c7b4e' : '#4a3f5c');
      out += `<path d="M${a.x} ${a.y} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x} ${b.y}" fill="none" stroke="${lineStroke}" stroke-width="${isCorrActive ? (large ? 3 : 2.3) : (large ? 2.4 : 1.7)}" stroke-dasharray="${isCorrActive ? 'none' : (large ? '5 4' : '3.5 3')}" stroke-linecap="round" opacity="${isCorrActive ? 0.95 : (corrExplored ? 0.85 : 0.65)}" />`;
      const tiles = Array.isArray(c.tiles) ? c.tiles : [];
      const usableLen = Math.hypot(ex - sx, ey - sy);
      tiles.forEach((t, idx) => {
        const f = tiles.length === 1 ? 0.5 : (idx + 0.5) / tiles.length;
        const u = 1 - f;
        const tx = u * u * sx + 2 * u * f * cx + f * f * ex;
        const ty = u * u * sy + 2 * u * f * cy + f * f * ey;
        const here = isCorrActive && map.tileIdx === idx;
        if (!here && usableLen < tiles.length * (tileR * 2.1) && idx % 2 === 1) return;
        let fill = t.visited ? '#9c7a48' : '#2d243a', stroke = '#120d18';
        if (!t.resolved && (t.scouted || t.visited)) {
          if (t.type === 'battle') fill = '#e0525e';
          else if (t.type === 'curio') fill = '#a78bfa';
          else if (t.type === 'trap') fill = '#f59e0b';
          else if (t.type === 'obstacle') fill = '#947762';
        }
        if (here) {
          lanternPos = { x: tx, y: ty };
          out += `<circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="${(tileR + 3.4).toFixed(1)}" fill="#f4b942" opacity="0.28"/>`;
          fill = '#fde047'; stroke = '#120d18';
        }
        out += `<circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="${(here ? tileR + 1.4 : tileR).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="${here ? 1.8 : 1}" />`;
      });
    });

    const adj = map.inRoom ? getAdjacentLinks(map, map.roomId).map(l => l.targetRoomId) : [];
    map.rooms.forEach(r => {
      const p = xy(r), here = map.inRoom && map.roomId === r.id, canGo = !combat && map.inRoom && adj.includes(r.id);
      const isBoss = (r.type === 'boss' || r.type === 'stairs');
      if (here) lanternPos = { x: p.x, y: p.y };
      const fill = here ? '#3a2912' : (isBoss ? '#381520' : (r.visited ? '#2e241c' : (canGo ? '#202b27' : '#1b1625')));
      const stroke = here ? '#f4b942' : (canGo ? '#4ade80' : (isBoss ? '#e0525e' : (r.visited ? '#b89052' : '#4e4260')));
      const iconColor = here ? '#fde68a' : (isBoss ? '#fda4af' : (canGo ? '#86efac' : (r.visited ? '#e2c590' : '#8a7e9e')));
      const titleTxt = escapeHtml(isEn() ? (r.en || roomLabel(r)) : (r.zh || roomLabel(r)));
      out += `<g data-map-room="${r.id}" style="cursor:${canGo ? 'pointer' : 'default'}">
        <title>${titleTxt}</title>
        ${here ? `<rect x="${(p.x - nodeR - 3).toFixed(1)}" y="${(p.y - nodeR - 3).toFixed(1)}" width="${((nodeR + 3) * 2).toFixed(1)}" height="${((nodeR + 3) * 2).toFixed(1)}" rx="${large ? 10 : 7.5}" fill="none" stroke="#f4b942" stroke-width="1.5" opacity="0.65"/>` : ''}
        <rect x="${(p.x - nodeR).toFixed(1)}" y="${(p.y - nodeR).toFixed(1)}" width="${(nodeR * 2).toFixed(1)}" height="${(nodeR * 2).toFixed(1)}" rx="${large ? 8 : 5.5}" fill="${fill}" stroke="${stroke}" stroke-width="${here || canGo || isBoss ? 2.1 : 1.5}" />
        ${buildRoomVectorBadge(r.type, p.x, p.y, nodeR, iconColor)}
        ${large ? `<text x="${p.x}" y="${(p.y + nodeR + 13).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="#e8dcc8">${titleTxt}</text>` : ''}
      </g>`;
    });

    if (lanternPos) {
      const lx = lanternPos.x.toFixed(1), ly = Math.max(large ? 16 : 12, lanternPos.y - nodeR - 1).toFixed(1);
      out += `<g transform="translate(${lx},${ly})"><g class="dd-map-lantern">
        <circle cx="0" cy="-5" r="7" fill="#f4b942" opacity="0.34"/>
        <path d="M-3.5 -9 L3.5 -9 L4.2 -2 L-4.2 -2 Z" fill="#f4b942" stroke="#120c16" stroke-width="1.4" stroke-linejoin="round"/>
        <circle cx="0" cy="-5.5" r="1.5" fill="#fffbeb"/>
      </g></g>`;
    }
    return out;
  }

  function renderDungeonGridMap() {
    const svg = document.getElementById('dungeonMapSvg'), fsvg = document.getElementById('fullMapSvg'), fm = document.getElementById('fullMapModal');
    const exp = G.exp;
    if (!exp || !exp.map) { if (svg) { svg.innerHTML = ''; delete svg.dataset.mapKey; } if (fsvg) fsvg.innerHTML = ''; ['corridorTrackBar','mapLocationLabel','mapProgressLabel'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = ''; }); return; }
    const map = exp.map;
    const fl = exp.floor || 1, tot = exp.totalFloors || 3;
    const inBossFight = combat && combat.status === 'ongoing' && combat._encType === 'boss';
    document.getElementById('mapLocationLabel').textContent = inBossFight
      ? (isEn() ? `F${fl}/${tot} · Boss Fight` : `F${fl}/${tot} · 首领决战`)
      : (map.inRoom ? `F${fl}/${tot} · ${roomLabel(map.rooms[map.roomId])}` : (() => { const _ci = getCorridorStepInfo(map); return isEn() ? `F${fl}/${tot} · Corridor ${_ci.step}/${_ci.total}` : `F${fl}/${tot} · 走廊 ${_ci.step}/${_ci.total}`; })());
    updateTorchVignette(combat ? combat.torch : exp.torch);
    document.getElementById('mapProgressLabel').textContent = `${map.rooms.filter(r => r.visited).length}/${map.rooms.length}`;
    svg.setAttribute('viewBox', '0 0 360 106'); svg.dataset.mapKey = `${exp.regionId || ''}:${fl}:${map.inRoom ? 'r' + map.roomId : 'c' + map.corridorId + ':' + map.tileIdx}`;
    svg.innerHTML = buildDungeonSvgMarkup(map, 360, 106, false);
    svg.querySelectorAll('[data-map-room]').forEach(g => { g.onclick = () => enterCorridorTo(Number(g.getAttribute('data-map-room'))); });
    if (fm && !fm.classList.contains('hidden')) renderFullMapModal(); else if (fsvg) fsvg.innerHTML = '';
    const inB = Boolean(combat || animBusy || window._pendingCombatStart);
    document.getElementById('btnWalkBack').disabled = inB;
    document.getElementById('btnWalkFwd').disabled = inB;
    document.getElementById('btnInteractTile').disabled = inB;
  }

  // ===== WIRING =====
  document.getElementById('tabStagecoach').onclick = () => switchHamletTab('secStagecoach');
  document.getElementById('tabBlacksmith').onclick = () => switchHamletTab('secBlacksmith');
  const _tabPrepHubEl = document.getElementById('tabPrepHub');
  if (_tabPrepHubEl) _tabPrepHubEl.onclick = () => switchHamletTab(_hamletLastPrepSecId || 'secGuild');
  document.getElementById('tabGuild').onclick = () => switchHamletTab('secGuild');
  document.getElementById('tabTavern').onclick = () => switchHamletTab('secTavern');
  document.getElementById('tabSanitarium').onclick = () => switchHamletTab('secSanitarium');
  document.getElementById('tabExpedition').onclick = () => switchHamletTab('secExpedition');
  const _tabCodexEl = document.getElementById('tabCodex');
  if (_tabCodexEl) _tabCodexEl.onclick = () => { const gBtn = document.getElementById('btnGlossaryHamlet'); if (gBtn) gBtn.click(); };
  document.getElementById('tabResumeDungeon').onclick = () => showDungeon();
  document.getElementById('btnQuickLaunch').onclick = () => switchHamletTab('secExpedition');
  document.getElementById('btnLangHamlet').onclick = toggleLanguage;
  document.getElementById('btnLangStage').onclick = toggleLanguage;
  document.getElementById('btnGlossaryHamlet').onclick = () => document.getElementById('glossaryModal').classList.remove('hidden');
  document.getElementById('btnGlossaryStage').onclick = () => document.getElementById('glossaryModal').classList.remove('hidden');
  document.getElementById('btnCloseGlossary').onclick = () => document.getElementById('glossaryModal').classList.add('hidden');
  document.getElementById('btnSettingsHamlet').onclick = openSettingsModal;
  document.getElementById('btnSettingsStage').onclick = openSettingsModal;
  document.getElementById('btnCloseSettings').onclick = () => document.getElementById('settingsModal').classList.add('hidden');
  document.getElementById('settingsModal').onclick = (e) => { if (e.target && e.target.id === 'settingsModal') e.target.classList.add('hidden'); };
  applyModSettingsToRuntime();
  document.getElementById('glossaryModal').onclick = e => { if (e.target.id === 'glossaryModal') document.getElementById('glossaryModal').classList.add('hidden'); };

  document.getElementById('btnRefreshCoach').onclick = () => {
    if (G.gold < 80) { showBanner(isEn() ? 'Emergency Stagecoach refresh requires 80 Gold!' : '紧急加派驿站马车需要 80 金币！', true); return; }
    G.gold -= 80; updateHamletHud();
    G.stagecoach = rollStagecoachBatch(5);
    showBanner(isEn() ? '🐴 Spent 80G to summon fresh recruits (weekly rest timer unaffected).' : '🐴 已花费 80G 召来新一批冒险者（不跳过周目休养计时）。');
    persist(); renderStagecoach();
  };
  function validateAndImportSaveObject(parsed) {
    if (!parsed || !Array.isArray(parsed.roster)) {
      return { ok: false, msg: isEn() ? '❌ Invalid save format. Import cancelled.' : '❌ 存档文件格式无效，未导入！' };
    }
    const integ = parsed._integrity;
    if (!integ || !integ.sig || !parsed.saveId || typeof parsed.saveSeq !== 'number') {
      return { ok: false, msg: isEn() ? '⛔ Missing anti-SL integrity key. Unverified save rejected.' : '⛔ 缺少防 SL 完整性密钥，拒绝导入非认证存档！' };
    }
    const expectedSig = (integ.v >= 2) ? computeSaveSig(parsed) : computeSaveSigV1(parsed);
    if (integ.sig !== expectedSig || integ.id !== parsed.saveId || integ.seq !== parsed.saveSeq) {
      return { ok: false, msg: isEn() ? '⛔ Save integrity check failed: tampering detected.' : '⛔ 存档密钥校验失败：检测到数据篡改，已拦截！' };
    }
    const hwm = readHwmMap();
    const localMax = Number(hwm[parsed.saveId] || 0);
    if (localMax > 0 && parsed.saveSeq <= localMax) {
      return { ok: false, msg: isEn() ? `⛔ Anti-SL blocked rollback (seq #${parsed.saveSeq} ≤ local #${localMax}).` : `⛔ 防 SL 拦截：禁止同源存档覆盖/回档（导入序号 #${parsed.saveSeq} ≤ 本机最高序号 #${localMax}）！` };
    }
    if (G.saveId && G.saveId !== parsed.saveId && Number(G.saveSeq || 0) > 3) {
      return { ok: false, msg: isEn() ? '⛔ Cross-device import cannot overwrite an active profile. Reset local save first.' : '⛔ 允许跨设备转移，但不允许覆盖已有进度！请在新设备导入或先重置本机存档。' };
    }
    parsed.roster = parsed.roster.filter(h => h && typeof h === 'object' && typeof h.uid === 'string' && typeof h.id === 'string');
    if (parsed.roster.length === 0) return { ok: false, msg: isEn() ? '❌ Save file has no valid hero roster. Import cancelled.' : '❌ 存档缺少有效英雄数据，导入已取消！' };
    if (!Array.isArray(parsed.vault)) parsed.vault = [];
    parsed.vault = parsed.vault.filter(id => typeof id === 'string');
    if (!Array.isArray(parsed.partyUids)) parsed.partyUids = [];
    const rosterUidSet = new Set(parsed.roster.map(h => h.uid));
    parsed.partyUids = parsed.partyUids.filter(u => typeof u === 'string' && rosterUidSet.has(u)).slice(0, 4);
    if (!Number.isFinite(Number(parsed.gold))) parsed.gold = 0;
    if (!Number.isFinite(Number(parsed.forgeOre))) parsed.forgeOre = 0;
    if (!Number.isFinite(Number(parsed.torches))) parsed.torches = 0;
    if (typeof parsed.heirlooms !== 'number' || !Number.isFinite(parsed.heirlooms)) parsed.heirlooms = 14;
    if (typeof parsed.bossRelics !== 'number' || !Number.isFinite(parsed.bossRelics)) parsed.bossRelics = 0;
    parsed.settings = sanitizeModSettings(parsed.settings);
    if (!parsed.facilities || typeof parsed.facilities !== 'object') parsed.facilities = { blacksmith: 1, guild: 1, sanitarium: 1, stagecoach: 1 };
    ['blacksmith', 'guild', 'sanitarium', 'stagecoach'].forEach(fk => { parsed.facilities[fk] = Math.max(1, Math.min(5, Number(parsed.facilities[fk]) || 1)); });
    if (!Array.isArray(parsed.craftedItems)) parsed.craftedItems = [];
    parsed.craftedItems = parsed.craftedItems.filter(c => c && typeof c === 'object' && typeof c.id === 'string');
    parsed.craftedItems.forEach(c => { if (typeof c.name === 'string') c.name = c.name.slice(0, 48); });
    parsed.roster.forEach(h => {
      if (typeof h.zh_name === 'string') h.zh_name = h.zh_name.slice(0, 32);
      if (typeof h.sprite === 'string' && !/^(?:\.\.\/)?assets\/[a-zA-Z0-9_\-/.]+\.(png|jpg|jpeg|webp|svg)$/i.test(h.sprite)) h.sprite = '';
    });
    if (!parsed.bonds || typeof parsed.bonds !== 'object') parsed.bonds = {};
    if (!Array.isArray(parsed.restingUids)) parsed.restingUids = [];
    parsed.restingUids = parsed.restingUids.filter(u => typeof u === 'string' && rosterUidSet.has(u));
    if (!Array.isArray(parsed.graveyard)) parsed.graveyard = [];
    parsed.graveyard = parsed.graveyard.filter(g => g && typeof g === 'object').slice(0, 30);
    parsed.graveyard.forEach(g => {
      if (typeof g.zh_name === 'string') g.zh_name = g.zh_name.slice(0, 32);
      if (typeof g.classZh === 'string') g.classZh = g.classZh.slice(0, 24);
      if (typeof g.regionZh === 'string') g.regionZh = g.regionZh.slice(0, 32);
      if (typeof g.cause === 'string') g.cause = g.cause.slice(0, 64);
      if (typeof g.sprite === 'string' && !/^(?:\.\.\/)?assets\/[a-zA-Z0-9_\-/.]+\.(png|jpg|jpeg|webp|svg)$/i.test(g.sprite)) g.sprite = '';
    });
    if (parsed.pendingResurrection && typeof parsed.pendingResurrection === 'object') {
      const _cands = Array.isArray(parsed.pendingResurrection.candidates) ? parsed.pendingResurrection.candidates : (Array.isArray(parsed.pendingResurrection) ? parsed.pendingResurrection : []);
      const _cleanCands = _cands.filter(g => g && typeof g === 'object').slice(0, 3).map(g => {
        if (typeof g.zh_name === 'string') g.zh_name = g.zh_name.slice(0, 32);
        if (typeof g.classZh === 'string') g.classZh = g.classZh.slice(0, 24);
        if (typeof g.cause === 'string') g.cause = g.cause.slice(0, 64);
        if (typeof g.sprite === 'string' && !/^(?:\.\.\/)?assets\/[a-zA-Z0-9_\-/.]+\.(png|jpg|jpeg|webp|svg)$/i.test(g.sprite)) g.sprite = '';
        return g;
      });
      parsed.pendingResurrection = _cleanCands.length ? { week: Number(parsed.pendingResurrection.week) || Number(parsed.week) || 1, candidates: _cleanCands } : null;
    } else {
      parsed.pendingResurrection = null;
    }
    if (window.DDChibiSvg && DDChibiSvg.migrateSavedAssetPaths) DDChibiSvg.migrateSavedAssetPaths(parsed); if (typeof registerCraftedItems === 'function') registerCraftedItems(parsed.craftedItems || []);
    parsed.roster.forEach(ensureHeroRpgFields);
    // Upgrade v1/v2/v3 -> v4 AFTER all normalization mutations so signature stays valid
    parsed._integrity = { v: 4, id: parsed.saveId, seq: parsed.saveSeq, sig: '' };
    parsed._integrity.sig = computeSaveSig(parsed);
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(parsed, (k, v) => (k === 'icon' && typeof v === 'string' && v.startsWith('data:image/svg+xml')) ? '' : v));
    } catch (e) {
      return { ok: false, msg: isEn() ? '❌ Browser storage write failed (quota or permission). Import cancelled.' : '❌ 浏览器存储写入失败（空间不足或无权限），导入已取消！' };
    }
    writeHwmSeq(parsed.saveId, parsed.saveSeq);
    if (_persistTimer) { clearTimeout(_persistTimer); _persistTimer = null; }
    resetDungeonRuntimeTimers(); G = loadSave(); combat = null;
    if (typeof registerCraftedItems === 'function') registerCraftedItems(G.craftedItems || []);
    window._bsSelectedHeroUid = null; window._bsLockStatKey = null; eqSelectedHeroUid = null; bgScrollPx = 0; const _fmImp = document.getElementById('fullMapModal'); if (_fmImp) _fmImp.classList.add('hidden');
    if (window._pdDemoSingleTimer) { clearTimeout(window._pdDemoSingleTimer); window._pdDemoSingleTimer = null; } applyModSettingsToRuntime(); applyLanguageUI();
    if (G.exp && G.exp.map) showDungeon(); else { renderDungeonGridMap(); showHamlet('secStagecoach'); }
    return { ok: true, msg: `✅ 防 SL 密钥验证通过！存档已安全转移至本机（序号 #${parsed.saveSeq}）。` };
  }
  window.__DD_VALIDATE_IMPORT__ = validateAndImportSaveObject;
  window.__DD_GET_SAVE_SNAPSHOT__ = () => { persist(); return JSON.parse(JSON.stringify(G)); };
  window.__DD_M5_R37_API__ = {
    getLiveCombat: () => combat, getGameState: () => G,
    launchQuickFirstBattle: () => { const lenSel = document.getElementById('mapLengthSelect'); if (lenSel) lenSel.value = '1'; const diffSel = document.getElementById('mapDiffSelect'); if (diffSel) diffSel.value = 'apprentice'; const regId = (typeof DD_REGIONS !== 'undefined' && DD_REGIONS[0] && DD_REGIONS[0].id) ? DD_REGIONS[0].id : 'ruins'; launchExpedition(regId); if (G.exp && G.exp.map) { const links = getAdjacentLinks(G.exp.map, G.exp.map.roomId); const nxt = links.find(l => !G.exp.map.rooms[l.targetRoomId].visited) || links[0]; if (nxt && nxt.corridor && nxt.corridor.tiles.length) { const ti = nxt.dir === 1 ? 0 : nxt.corridor.tiles.length - 1; nxt.corridor.tiles[ti].type = 'battle'; nxt.corridor.tiles[ti].resolved = false; } } scheduleSafe(() => { walkForward(); }, 60); return true; }
  };

  document.getElementById('btnExportSave').onclick = () => {
    persist();
    let _expJson = null;
    if (window.DDEvents && typeof window.DDEvents.emit === 'function') {
      window.DDEvents.emit('save:export_request', { state: G, onResult: (r) => {
        if (r && r.snapshot) {
          (window.__ddLiveBusCache = window.__ddLiveBusCache || {}).lastExport = r.snapshot;
          if (typeof r.snapshot.json === 'string' && r.snapshot.json.length > 2) _expJson = r.snapshot.json;
        }
      } });
    }
    const jsonStr = _expJson || JSON.stringify(G, (k, v) => (k === 'icon' && typeof v === 'string' && v.startsWith('data:image/svg+xml')) ? undefined : v, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `overload_dd_save_w${G.week || 1}_seq${G.saveSeq}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showBanner(isEn() ? `💾 Exported anti-SL transfer save (Seq #${G.saveSeq} · cross-device transfer only, no rollback)!` : `💾 已导出带防 SL 密钥的转移存档（序号 #${G.saveSeq} · 仅允许跨设备转移，禁止覆盖回档）！`);
  };
  let _saveImportGuardFailed = false;
  if (window.DDEvents && typeof window.DDEvents.on === 'function') {
    window.DDEvents.on('audio:play', (ev) => {
      try { if (ev && ev.cueKey && window.DDAudio && typeof window.DDAudio.playSfx === 'function') window.DDAudio.playSfx(ev.cueKey, ev); } catch (_eAudio) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eAudio); }
    });
    const _pushUnifiedMechToast = (dedupText, buildNode, ttlMs) => {
      if (typeof document === 'undefined') return;
      const _dvT = document.getElementById('dungeonView');
      if (!_dvT || _dvT.classList.contains('hidden')) return;
      let host = document.getElementById('ddMechToastHost');
      if (!host) {
        host = document.createElement('div');
        host.id = 'ddMechToastHost';
        host.className = 'dd-mech-toast-host';
        document.body.appendChild(host);
      }
      const normKey = String(dedupText || '').replace(/\s+/g, ' ').trim();
      const nowMs = Date.now();
      const maxVisible = (typeof window !== 'undefined' && window.innerWidth <= 960) ? 1 : 2;
      if (normKey) {
        const existing = Array.from(host.children).find((el) => {
          if (!el || !el.getAttribute) return false;
          const k = el.getAttribute('data-toast-key') || '';
          const ts = Number(el.getAttribute('data-toast-ts') || 0);
          return k === normKey && (nowMs - ts <= 2400);
        });
        if (existing) {
          const nextCnt = (Number(existing.getAttribute('data-toast-cnt') || 1) || 1) + 1;
          existing.setAttribute('data-toast-cnt', String(nextCnt));
          existing.setAttribute('data-toast-ts', String(nowMs));
          let badge = existing.querySelector('.dd-mech-toast-cnt');
          if (!badge) {
            badge = document.createElement('span');
            badge.className = 'dd-mech-toast-cnt';
            existing.appendChild(badge);
          }
          badge.textContent = '×' + nextCnt;
          if (existing._rmTimer) clearTimeout(existing._rmTimer);
          existing._rmTimer = setTimeout(() => { try { if (existing.parentNode) existing.parentNode.removeChild(existing); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); } }, ttlMs || 2000);
          return;
        }
      }
      const node = buildNode();
      if (!node) return;
      if (normKey) node.setAttribute('data-toast-key', normKey);
      node.setAttribute('data-toast-cnt', '1');
      node.setAttribute('data-toast-ts', String(nowMs));
      host.appendChild(node);
      while (host.children.length > maxVisible) {
        const first = host.firstElementChild;
        if (first && first._rmTimer) clearTimeout(first._rmTimer);
        host.removeChild(first);
      }
      node._rmTimer = setTimeout(() => { try { if (node.parentNode) node.parentNode.removeChild(node); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); } }, ttlMs || 2000);
    };
    window.DDEvents.on('ui:mech_toast', (payload) => {
      try {
        if (!payload || !payload.html) return;
        const key = (payload.categoryZh || '') + ' ' + (payload.name || '') + ' ' + (payload.hookZh || '');
        _pushUnifiedMechToast(key, () => {
          const wrap = document.createElement('div');
          wrap.innerHTML = payload.html;
          return wrap.firstElementChild;
        }, 2100);
      } catch (_eToast) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eToast); }
    });
    window.DDEvents.on('combat:boss_unique_mech', (ev) => {
      try {
        if (ev && (ev.nameZh || ev.nameEn) && typeof window.DDEvents.emit === 'function') {
          const en = isEn();
          const nm = en ? (ev.nameEn || ev.nameZh) : (ev.nameZh || ev.nameEn);
          const tg = en ? (ev.telegraphEn || ev.telegraphZh || '') : (ev.telegraphZh || ev.telegraphEn || '');
          const cp = en ? (ev.counterplayEn || ev.counterplayZh || '') : (ev.counterplayZh || ev.counterplayEn || '');
          const txt = en
            ? `👑 ${nm}${tg ? ': ' + tg : ''}${cp ? ' · Counter: ' + cp : ''}`
            : `👑 ${nm}：${tg}${cp ? ' · 应对：' + cp : ''}`;
          window.DDEvents.emit('ui:primitive_callout', { cueKey: 'boss_unique_' + String(ev.mechId || ''), tier: 'high', text: txt });
        }
      } catch (_eBossToast) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eBossToast); }
    });
    window.DDEvents.on('ui:impact_tier_triggered', (sp) => { try { if (sp && sp.tier) (window.__ddLiveBusCache = window.__ddLiveBusCache || {}).lastImpactTier = sp.tier; } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); } });
    window.DDEvents.on('combat:tile_zone_triggered', (ev) => { try { if (ev && ev.zoneKind && typeof window.DDEvents.emit === 'function') { const en = isEn(); const txt = en ? ('⚡ Tile Zone: ' + (ev.labelEn || ev.zoneKind || 'Tactical Zone')) : ((window.DDM5PrimitivesHudAudio && DDM5PrimitivesHudAudio.formatTileZoneCalloutZh) ? DDM5PrimitivesHudAudio.formatTileZoneCalloutZh(ev) : ('⚡ 格区触发：' + (ev.label || '战术格区'))); window.DDEvents.emit('ui:primitive_callout', { cueKey: 'zone_' + ev.zoneKind, tier: 'medium', text: txt }); } } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); } });
    const _setProcThrottleMap = Object.create(null);
    window.DDEvents.on('combat:break_chip', (ev) => {
      try {
        if (ev && ev.unitUid && !ev.broken) {
          const d = Number(ev.delta || 1);
          const rem = typeof ev.left === 'number' ? ev.left : (typeof ev.breakShield === 'number' ? ev.breakShield : null);
          const mx = typeof ev.max === 'number' ? ev.max : (typeof ev.maxBreakShield === 'number' ? ev.maxBreakShield : null);
          const prog = (rem !== null && mx !== null) ? ` (${rem}/${mx})` : '';
          spawnCallout(ev.unitUid, isEn() ? `🛡️ Break -${d}${prog}` : `🛡️ 破防 -${d}${prog}`, 'break-chip');
        }
        renderCombatHUD();
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    });
  window.DDEvents.on('combat:set_proc', (ev) => {
      try {
        if (!ev || !ev.unitUid) return;
        const nowTs = Date.now();
        const thKey = String(ev.unitUid) + ':' + String(ev.setId || '');
        if (_setProcThrottleMap[thKey] && (nowTs - _setProcThrottleMap[thKey]) < 1200) return;
        _setProcThrottleMap[thKey] = nowTs;
        const en = isEn();
        const tierNum = Number(ev.tier) || 2;
        const tierCls = tierNum >= 6 ? 'set-gold' : (tierNum >= 4 ? 'set-silver' : 'set-bronze');
        const sNm = en ? (ev.nameEn || ev.nameZh || '') : (ev.nameZh || ev.nameEn || '');
        const fxTxt = en ? (ev.effectEn || ev.effectZh || '') : (ev.effectZh || ev.effectEn || '');
        const label = en
          ? `${ev.icon || '✨'} [${sNm} ${tierNum}pc]${fxTxt ? ' ' + fxTxt : ''}`
          : `${ev.icon || '✨'} [${sNm}·${tierNum}件]${fxTxt ? ' ' + fxTxt : ''}`;
        spawnCallout(ev.unitUid, label, tierCls);
        spawnGothicSupportVfx(ev.unitUid, 'trinket_proc');
      } catch (_eSetProc) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSetProc); }
    });
    window.DDEvents.on('combat:enemy_break', (ev) => {
      try {
        if (!ev || !ev.unitUid) return;
        spawnGothicSupportVfx(ev.unitUid, 'break_shatter');
        spawnCallout(ev.unitUid, isEn() ? 'BREAK!' : '破防!', 'break');
        if (window.DDAudio && typeof window.DDAudio.playSfx === 'function') window.DDAudio.playSfx('break_shatter');
      } catch (_eBrk) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eBrk); }
    });
    window.DDEvents.on('combat:stage2_awaken', (ev) => { try { if (ev && ev.stage2Id && typeof window.DDEvents.emit === 'function') { const en = isEn(); const txt = en ? ('✨ Stage-2 Awakening: ' + (ev.nameEn || ev.stage2Id || 'Awakened')) : ((window.DDM5PrimitivesHudAudio && DDM5PrimitivesHudAudio.formatStage2AwakenCalloutZh) ? DDM5PrimitivesHudAudio.formatStage2AwakenCalloutZh(ev) : ('✨ 二阶觉醒：' + (ev.nameZh || '终极觉醒'))); window.DDEvents.emit('ui:primitive_callout', { cueKey: 'stage2_' + ev.stage2Id, tier: 'high', text: txt }); } } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); } });
    window.DDEvents.on('ui:primitive_callout', (c) => {
      try {
        if (!c || !c.text) return;
        _pushUnifiedMechToast(String(c.text), () => {
          const node = document.createElement('div');
          node.className = 'dd-mech-toast dd-primitive-callout tier-' + String(c.tier || 'medium');
          node.setAttribute('data-primitive-cue', String(c.cueKey || ''));
          node.textContent = String(c.text);
          return node;
        }, 1900);
      } catch (_ePrimCallout) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ePrimCallout); }
    });
    window.DDEvents.on('save:import_done', (ev) => {
      if (ev && !ev.ok && ev.error && typeof showBanner === 'function') {
        _saveImportGuardFailed = true;
        showBanner((isEn() ? 'Save validation error: ' : '存档校验异常：') + String(isEn() ? (ev.errorEn || (window.DDSaveGuard && DDSaveGuard.formatSaveErrorEn ? DDSaveGuard.formatSaveErrorEn(ev.error) : (ev.errorText || ev.error))) : (ev.errorZh || (window.DDSaveGuard && DDSaveGuard.formatSaveError ? DDSaveGuard.formatSaveError(ev.error) : (window.DDSaveGuard && DDSaveGuard.formatSaveErrorZh ? DDSaveGuard.formatSaveErrorZh(ev.error) : ev.error)))), true);
      } else if (ev && ev.ok && typeof updateHamletHud === 'function') {
        _saveImportGuardFailed = false;
        updateHamletHud();
      }
    });
  }
  document.getElementById('btnImportSave').onclick = () => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => {
      const file = inp.files && inp.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          openConfirmModal(
            isEn() ? '📥 Overwrite Current Save?' : '📥 确认导入并覆盖当前存档？',
            isEn() ? 'Importing this JSON save will overwrite your current campaign progress.' : '导入该 JSON 存档将覆盖当前营地与远征进度，确认继续？',
            () => {
              _saveImportGuardFailed = false;
              if (window.DDEvents && typeof window.DDEvents.emit === 'function') window.DDEvents.emit('save:import_request', { raw: JSON.stringify(parsed) });
              const res = validateAndImportSaveObject(parsed);
              if (!_saveImportGuardFailed) showBanner(res.msg, !res.ok);
            }
          );
        } catch (err) {
          showBanner(isEn() ? '❌ Save JSON parse failed; existing progress unchanged.' : '❌ 存档 JSON 解析失败，未覆盖现有进度', true);
        }
      };
      reader.readAsText(file);
    };
    inp.click();
  };
  document.getElementById('btnResetSave').onclick = () => {
    openConfirmModal(
      isEn() ? '🔄 Reset Ironman Save?' : '🔄 确定彻底重置铁人存档？',
      isEn() ? 'All heroes, graveyard, forged gear and campaign progress will be permanently cleared.' : '当前所有英雄、墓园记录、镇锻装备与远征进度将被永久清空并开启全新周目。',
      () => {
        if (_persistTimer) { clearTimeout(_persistTimer); _persistTimer = null; }
        resetDungeonRuntimeTimers();
        try { localStorage.removeItem(SAVE_KEY); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        G = loadSave(); combat = null;
        window._bsSelectedHeroUid = null; window._bsLockStatKey = null; eqSelectedHeroUid = null;
        if (typeof DD_EQUIP_BY_ID === 'object') { Object.keys(DD_EQUIP_BY_ID).forEach(k => { if (DD_EQUIP_BY_ID[k] && DD_EQUIP_BY_ID[k].isCrafted) delete DD_EQUIP_BY_ID[k]; }); }
        bgScrollPx = 0;
        const _fmRst = document.getElementById('fullMapModal'); if (_fmRst) _fmRst.classList.add('hidden');
        const _smRst = document.getElementById('settingsModal'); if (_smRst) _smRst.classList.add('hidden');
        applyModSettingsToRuntime(); applyLanguageUI(); renderDungeonGridMap(); showHamlet('secStagecoach');
        showBanner(isEn() ? '🔄 Started a fresh Ironman campaign!' : '🔄 已开启全新铁人周目！');
      }
    );
  };

  document.getElementById('gearHeroSelect').onchange = () => {
    window._bsSelectedHeroUid = document.getElementById('gearHeroSelect').value;
    window._bsLockStatKey = null;
    renderBlacksmith();
  };
  document.getElementById('vaultRegionFilter').onchange = (e) => { saveSessionEquipFilters({ vRegion: e.target.value || 'all' }); renderBlacksmith(); };
  document.getElementById('vaultSlotFilter').onchange = (e) => { saveSessionEquipFilters({ vSlot: e.target.value || 'all' }); renderBlacksmith(); };
  document.getElementById('vaultSourceFilter').onchange = (e) => { saveSessionEquipFilters({ vSource: e.target.value || 'all' }); renderBlacksmith(); };
  document.getElementById('btnAutoEquipSet').onclick = () => {
    const targetUid = window._bsSelectedHeroUid || document.getElementById('gearHeroSelect').value;
    const hero = G.roster.find(h => h.uid === targetUid);
    if (!hero) return;
    const rScore = { mythic: 50, legendary: 40, epic: 30, rare: 20, uncommon: 10, common: 5 };
    const scoreIt = (it) => it ? ((it.isClassRelic ? 260 : 0) + (it.isCrafted ? 120 : 0) + ((it.enhanceLv || 0) * 18) + (rScore[it.rarity] || 0)) : -1;
    let _bsAutoWorn = 0;
    DD_EQUIP_SLOTS.forEach(sl => {
      const curId = hero.equipment[sl.id];
      let bestIdx = -1, bestVal = scoreIt(curId ? DD_EQUIP_BY_ID[curId] : null);
      for (let i = 0; i < G.vault.length; i++) {
        const it = DD_EQUIP_BY_ID[G.vault[i]];
        if (!canEquipInSlot(it, sl.id, hero.id)) continue;
        const v = scoreIt(it);
        if (v > bestVal) { bestVal = v; bestIdx = i; }
      }
      if (bestIdx !== -1) {
        const eqId = G.vault.splice(bestIdx, 1)[0];
        if (curId) G.vault.push(curId);
        hero.equipment[sl.id] = eqId;
        _bsAutoWorn++;
      }
    });
    if (_bsAutoWorn > 0 && window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('equip');
    window._bsLockStatKey = null;
    clampHeroHp(hero);
    persist(); updateHamletHud(); renderBlacksmith();
  };

  document.getElementById('btnStageTorch').onclick = () => useSupply('torch');
  document.getElementById('btnWalkFwd').onclick = walkForward;
  document.getElementById('btnWalkBack').onclick = walkBackward;
  document.getElementById('btnInteractTile').onclick = () => {
    if (!G.exp || combat || animBusy || window._pendingCombatStart) return;
    const blk = getActiveCorridorBlocker(G.exp);
    if (blk && blk.kind === 'obstacle') {
      clearCurrentObstacle((G.exp.supplies.shovel || 0) > 0);
      return;
    }
    if (blk && blk.kind === 'battle') {
      const bTile = blk.tile;
      window._pendingCombatStart = true;
      scheduleSafe(() => { window._pendingCombatStart = false; startStageCombat('normal', () => { bTile.resolved = true; }); }, 160);
      return;
    }
    const primaryPropBtn = document.querySelector('#enemyFormation .prop-actions button:not(#btnStageStepFwd)');
    if (primaryPropBtn && !combat) { primaryPropBtn.click(); return; }
    walkForward();
  };
  document.getElementById('btnSpeedToggle').onclick = () => {
    speedMult = speedMult === 1 ? 2 : (speedMult === 2 ? 4 : 1);
    G.settings = Object.assign(getModSettings(), { combatSpeed: speedMult });
    if (window.DDCombatUxSpeedLog && typeof window.DDCombatUxSpeedLog.saveSpeed === 'function') window.DDCombatUxSpeedLog.saveSpeed(speedMult);
    document.documentElement.style.setProperty('--anim-speed', String(speedMult));
    const sb = document.getElementById('btnSpeedToggle'); sb.textContent = `${speedMult}×`; sb.classList.toggle('active', speedMult > 1); sb.setAttribute('aria-pressed', String(speedMult > 1)); sb.dataset.speed = String(speedMult); sb.classList.remove('speed-flash'); void sb.offsetWidth; sb.classList.add('speed-flash'); clearTimeout(sb._flashTimer); sb._flashTimer = setTimeout(() => sb.classList.remove('speed-flash'), 400);
    if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('ui_click', { gainScale: 0.72 });
    persist(false);
  };
  document.getElementById('btnAutoToggle').onclick = () => {
    autoMode = !autoMode;
    const _atb = document.getElementById('btnAutoToggle'); _atb.textContent = autoMode ? T().autoOn : T().autoOff; _atb.classList.toggle('active', autoMode); _atb.setAttribute('aria-pressed', String(autoMode));
    if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('ui_click', { gainScale: 0.72 });
    if (autoMode) {
      selectedSkillId = null; armedAoeSkillId = null; if (combat && combat.status === 'ongoing') { if (animBusy) scheduleAutoExploreStep(); else runUntilHeroTurnAnimated(); }
      else scheduleAutoExploreStep();
    } else if (autoExploreTimer) {
      clearTimeout(autoExploreTimer); autoExploreTimer = null;
    }
  };
  document.getElementById('btnRetreatHamlet').onclick = () => {
    if (!G.exp) { showHamlet('secStagecoach'); return; }
    if (G.exp._settled) { G.exp = null; combat = null; persist(); showHamlet('secStagecoach'); return; }
    if (autoMode) {
      autoMode = false;
      if (autoExploreTimer) { clearTimeout(autoExploreTimer); autoExploreTimer = null; }
      const _ab = document.getElementById('btnAutoToggle');
      if (_ab) { _ab.classList.remove('active'); _ab.setAttribute('aria-pressed', 'false'); _ab.textContent = T().autoOff; }
    }
    const calcSafe = () => Boolean(G.exp && G.exp.map && G.exp.map.inRoom && (G.exp.map.rooms[G.exp.map.roomId]?.type === 'start' || G.exp.map.rooms[G.exp.map.roomId]?.type === 'stairs') && !combat && !G.exp.activeCamp);
    const calcZero = (safe) => Boolean(safe && G.exp && (G.exp.floor || 1) === 1 && !(G.exp.battlesWon > 0) && !(G.exp.roomsExplored > 0) && !G.exp.hasLeftEntry && !G.exp.hasUsedSupplyOrCamp && !G.exp.activeCamp);
    const inSafePreview = calcSafe();
    const isZeroPreview = calcZero(inSafePreview);
    const earlyRetreatSafe = (Number(G.week) || 1) <= 3;
    openConfirmModal(
      isZeroPreview ? (isEn() ? '🏕️ Cancel Expedition?' : '🏕️ 取消本次远征？') : (inSafePreview ? (isEn() ? '🏕️ Safe Extract?' : '🏕️ 安全撤离回城？') : (isEn() ? '🏳️ Emergency Retreat?' : '🏳️ 确认紧急撤退？')),
      isZeroPreview
        ? (isEn() ? 'No rooms or battles explored yet. Canceling returns 2 torches without advancing the week.' : '尚未离开入口营地或经历战斗，取消远征将退还 2 支火把，不会推进周数或触发休养。')
        : (inSafePreview
          ? (isEn() ? 'You are at a safe room and will bring back 100% of your loot bag.' : '当前位于安全节点，可 100% 带回战利品袋中的所有金币、精铁、传家宝与装备。')
          : (earlyRetreatSafe
            ? (isEn() ? '🛡️ W1–3 Newcomer Safeguard: Emergency retreat salvages 65% of pending gold, halves retreat stress, and triggers Guild Anti-Bankruptcy relief up to 380G + 4 torches.' : '🛡️ 新手保底（第1–3周）：紧急撤退可抢救 65% 金币、撤退压力减半；回城若低于 380G 将获公会防破产补助并补足 4 支火把。')
            : (isEn() ? 'Retreating mid-dungeon forfeits 70% of pending gold and all unsettled gear! Combat casualties and damage remain permanent.' : '半途强退仅能抢救出 30% 金币与传家宝，未结算装备将遗失深渊，且战斗中的伤亡与压力将永久保留！'))),
      () => {
        if (!G.exp || G.exp._settled) { showHamlet('secStagecoach'); return; }
        const inSafeEntry = calcSafe();
        const isZeroProgressCancel = calcZero(inSafeEntry);
        resetDungeonRuntimeTimers();
        // Sync active combat casualties/HP/stress back to G.roster (prevents ironman flee exploit)
        if (combat && Array.isArray(combat.heroes)) {
          const regName = (DD_REGION_BY_ID[G.exp.regionId] && (isEn() ? (DD_REGION_BY_ID[G.exp.regionId].en_name || DD_REGION_BY_ID[G.exp.regionId].zh_name) : DD_REGION_BY_ID[G.exp.regionId].zh_name)) || (isEn() ? 'The Abyss' : '深渊');
          const fallenUids = [];
          for (let i = 0; i < G.partyUids.length; i++) {
            const rHero = G.roster.find(x => x.uid === G.partyUids[i]);
            const cHero = combat.heroes.find(h => h.rosterUid === G.partyUids[i]) || combat.heroes[i];
            if (!rHero || !cHero) continue;
            if (cHero.dead) {
              fallenUids.push(rHero.uid);
              const snap = JSON.parse(JSON.stringify(rHero));
              Object.values(rHero.equipment || {}).forEach(eid => { if (eid) G.vault.push(eid); });
              snap.equipment = {};
              if (!Array.isArray(G.graveyard)) G.graveyard = [];
              G.graveyard.unshift({
                uid: rHero.uid, id: rHero.id, zh_name: rHero.zh_name, classZh: rHero.classZh,
                sprite: rHero.sprite, level: rHero.level || 0, weekDied: G.week || 1,
                regionZh: regName, cause: cHero.deathCause || '强退战殁', snapshot: snap,
              });
              if (G.graveyard.length > 30) G.graveyard = G.graveyard.slice(0, 30);
            } else {
              rHero.hp = Math.max(1, Math.min(getHeroMaxHp(rHero), Math.round(cHero.hp)));
              rHero.stress = Math.max(0, Math.min(200, Math.round(cHero.stress || 0)));
              rHero.resolveState = cHero.resolveState ? { ...cHero.resolveState } : null;
              if (cHero.deathsDoor) rHero.injured = true;
              if (cHero.skillUseCounts) {
                if (!rHero.skillUseCounts) rHero.skillUseCounts = {};
                Object.entries(cHero.skillUseCounts).forEach(([skId, cnt]) => {
                  rHero.skillUseCounts[skId] = Math.max(Number(rHero.skillUseCounts[skId] || 0), Number(cnt || 0));
                });
              }
            }
          }
          if (fallenUids.length) {
            G.roster = G.roster.filter(h => !fallenUids.includes(h.uid));
            G.partyUids = G.partyUids.filter(u => !fallenUids.includes(u));
            G.restingUids = (G.restingUids || []).filter(u => !fallenUids.includes(u));
          }
        }
        if (isZeroProgressCancel) {
          G.exp._settled = true;
          const refundT = Math.max(0, Number(G.exp.torchesSpent || 0));
          if (refundT > 0) G.torches = Math.min(24, (G.torches || 0) + refundT);
          showBanner(isEn()
            ? `🏕️ Expedition canceled (${refundT} torches refunded, week unchanged).`
            : `🏕️ 尚未深入探索，已取消远征${refundT > 0 ? `并退还 ${refundT} 支火把` : ''}（周数与休养进度不变）。`);
        } else {
          const _w13Ret = (Number(G.week) || 1) <= 3;
          if (!inSafeEntry) {
            const _baseRetS = (G.exp && G.exp.activeCamp && !G.exp.activeCamp.guarded) ? 25 : 15;
            const _retS = _w13Ret ? Math.round(_baseRetS * 0.5) : _baseRetS;
            G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) h.stress = Math.min(200, (h.stress || 0) + _retS); });
          }
          settleExpeditionLoot(inSafeEntry ? 1.0 : (_w13Ret ? 0.65 : 0.30), inSafeEntry ? '安全撤离' : (_w13Ret ? '新手保底撤退' : '紧急强退'));
        }
        G.exp = null; combat = null; persist();
        showHamlet('secStagecoach');
      }
    );
  };
  const btnMobBack = document.getElementById('btnMobWalkBack');
  const btnMobFwd = document.getElementById('btnMobWalkFwd');
  if (btnMobBack) btnMobBack.onclick = walkBackward;
  if (btnMobFwd) btnMobFwd.onclick = walkForward;
  const btnEqSkills = document.getElementById('btnEqInspectSkills');
  if (btnEqSkills) btnEqSkills.onclick = () => {
    const h = G.roster.find(x => x.uid === eqSelectedHeroUid) || G.roster[0];
    if (h) openUnitDetailModal(h);
  };

  document.getElementById('mTabSkills').onclick = () => setMobileHudCol('hudLeftCol');
  document.getElementById('mTabMap').onclick = () => setMobileHudCol('hudRightCol');
  document.getElementById('mTabBag').onclick = () => setMobileHudCol('hudCenterCol');

  function setCenterTab(tab) {
    ['cPaneSupplies', 'cPaneLoot', 'cPaneLog', 'ddLogFilterBar'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.add('hidden'); });
    ['cTabSupplies', 'cTabLoot', 'cTabLog'].forEach(id => { const el = document.getElementById(id); if (el) { el.classList.remove('active'); el.setAttribute('aria-selected', 'false'); } });
    if (tab === 'supplies') { document.getElementById('cPaneSupplies').classList.remove('hidden'); const el = document.getElementById('cTabSupplies'); el.classList.add('active'); el.setAttribute('aria-selected', 'true'); }
    if (tab === 'loot') { document.getElementById('cPaneLoot').classList.remove('hidden'); const el = document.getElementById('cTabLoot'); el.classList.add('active'); el.setAttribute('aria-selected', 'true'); }
    if (tab === 'log') { const lg = document.getElementById('cPaneLog'); const fb = document.getElementById('ddLogFilterBar'); lg.classList.remove('hidden'); if (fb) fb.classList.remove('hidden'); const el = document.getElementById('cTabLog'); el.classList.add('active'); el.setAttribute('aria-selected', 'true'); if (window.DDCombatUxSpeedLog && typeof window.DDCombatUxSpeedLog.enhanceLogPane === 'function') window.DDCombatUxSpeedLog.enhanceLogPane(lg); lg.scrollTop = lg.scrollHeight; }
  }
  document.getElementById('cTabSupplies').onclick = () => setCenterTab('supplies');
  document.getElementById('cTabLoot').onclick = () => setCenterTab('loot');
  document.getElementById('cTabLog').onclick = () => setCenterTab('log');
  (() => {
    const tipSel = '.hud-trait-chip, .trait-pill, .hud-gear-mini, .pd-slot-ico, .pd-slot[title], .eq-slot[title], .eq-item-card img[title], .st-vfx-badge, .q-tag, .enemy-affix-badge';
    let tipBox = null, tipTarget = null;
    const closeTip = () => { if (tipBox) tipBox.classList.remove('open'); tipTarget = null; };
    document.addEventListener('click', (e) => {
      if (tipBox && tipBox.classList.contains('open') && tipBox.contains(e.target)) { closeTip(); e.stopPropagation(); return; }
      const el = e.target && e.target.closest ? e.target.closest(tipSel) : null;
      if (!el) { closeTip(); return; }
      const txt = (el.getAttribute('title') || (el.parentElement && el.parentElement.getAttribute('title')) || el.getAttribute('alt') || el.textContent || '').trim();
      if (!txt) { closeTip(); return; }
      if (window.innerWidth <= 900 && el.classList.contains('hud-trait-chip')) e.stopPropagation();
      if (tipTarget === el && tipBox && tipBox.classList.contains('open')) { closeTip(); return; }
      if (!tipBox) {
        tipBox = document.createElement('div');
        tipBox.id = 'ddTouchTooltip';
        tipBox.className = 'dd-touch-tip';
        tipBox.setAttribute('role', 'status');
        document.body.appendChild(tipBox);
      }
      tipBox.textContent = txt;
      tipBox.classList.add('open');
      tipTarget = el;
    }, true);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTip(); });
  })();
  (() => {
    const parseGoldCost = (el) => {
      if (!el) return 0;
      const ds = el.dataset || {};
      const raw = Number(ds.cost || ds.price || ds.gold || 0);
      if (raw > 0) return raw;
      const m = String(el.textContent || '').match(/(?:🪙\s*(\d+)|(\d+)\s*(?:🪙|G\b|金币))/i);
      return m ? Number(m[1] || m[2] || 0) : 0;
    };
    const isBuyAction = (btn) => {
      if (!btn || btn.tagName !== 'BUTTON') return false;
      const txt = String(btn.textContent || '');
      if (/(购买|买|打造|锻造|强化|升级|招募|雇佣|阶位|补给|Buy|Purchase|Craft|Forge|Upgrade|Hire|🪙|\d+\s*G\b)/i.test(txt)) return true;
      return Object.keys(btn.dataset || {}).some(k => /(buy|shop|craft|forge|guild|sup|hire|upg|trinket|nomad|prov)/i.test(k));
    };
    document.addEventListener('click', (e) => {
      if (typeof G === 'undefined' || !G || typeof G.gold !== 'number') return;
      let btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn && (e.clientX || e.clientY) && document.elementsFromPoint) {
        btn = document.elementsFromPoint(e.clientX, e.clientY).find(n => n.tagName === 'BUTTON' && n.disabled) || null;
      }
      if (btn && (btn.dataset.soldOut === '1' || btn.classList.contains('is-sold-out') || /售罄|sold\s*out/i.test(btn.textContent || ''))) { e.preventDefault(); e.stopPropagation(); return; }
      if (!btn || btn.id === 'btnBsSellHeirlooms' || btn.id === 'btnBsSellOre' || btn.hasAttribute('data-abyss-ex') || btn.hasAttribute('data-abyss-up') || btn.hasAttribute('data-hire-vet')) return;
      if (!isBuyAction(btn)) return;
      const cost = parseGoldCost(btn) || parseGoldCost(btn.closest('.q-card, .eq-item-card, .shop-item, .bs-item, .supply-row'));
      if (cost > 0 && G.gold < cost) {
        e.preventDefault(); e.stopPropagation();
        const msg = (typeof isEn === 'function' && isEn()) ? `Not enough gold (need ${cost}G, have ${G.gold}G)` : `金币不足（需要 ${cost}🪙，当前 ${G.gold}🪙）`;
        if (typeof showBanner === 'function') showBanner(`${msg}`, true);
      } else { const _t = Date.now(); if (Number(btn.dataset.ddBuyLock || 0) > _t) { e.preventDefault(); e.stopPropagation(); return; } btn.dataset.ddBuyLock = String(_t + 260); }
    }, true);
  })();

  window.addEventListener('keydown', e => {
    const _isEditEl = (el) => Boolean(el && (el.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/i.test(el.tagName || '') || (el.closest && el.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]'))));
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || _isEditEl(e.target) || _isEditEl(document.activeElement)) return;
    if (e.key === 'Escape') {
      const _stopEsc = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      const cModal = document.getElementById('confirmActionModal');
      if (cModal && !cModal.classList.contains('hidden')) { closeConfirmModal(); _stopEsc(); return; }
      const hkModal = document.getElementById('ddHotkeyOverlay');
      if (hkModal && !hkModal.classList.contains('hidden')) { hkModal.classList.add('hidden'); hkModal.style.display = 'none'; _stopEsc(); return; }
      const clModal = document.getElementById('ddChangelogFunnelModal');
      if (clModal && !clModal.classList.contains('hidden')) { if (window.DDChangelogFunnel && typeof window.DDChangelogFunnel.closeModal === 'function') window.DDChangelogFunnel.closeModal(); else clModal.classList.add('hidden'); _stopEsc(); return; }
      const shModal = document.getElementById('ddShareCardModal');
      if (shModal && !shModal.classList.contains('hidden') && shModal.style.display !== 'none') { shModal.classList.add('hidden'); shModal.style.display = 'none'; _stopEsc(); return; }
      const fbModal = document.getElementById('ddFeedbackModal');
      if (fbModal && fbModal.classList.contains('open')) { fbModal.classList.remove('open'); _stopEsc(); return; }
      const uModal = document.getElementById('unitDetailModal');
      if (uModal && !uModal.classList.contains('hidden')) { uModal.classList.add('hidden'); _stopEsc(); return; }
      const fmModal = document.getElementById('fullMapModal');
      if (fmModal && !fmModal.classList.contains('hidden')) { fmModal.classList.add('hidden'); _stopEsc(); return; }
      const stModal = document.getElementById('settingsModal');
      if (stModal && !stModal.classList.contains('hidden')) { stModal.classList.add('hidden'); _stopEsc(); return; }
      const glModal = document.getElementById('glossaryModal');
      if (glModal && !glModal.classList.contains('hidden')) { glModal.classList.add('hidden'); _stopEsc(); return; }
      const eqView = document.getElementById('equipScreenView');
      if (eqView && !eqView.classList.contains('hidden')) { closeEquipScreen(); _stopEsc(); return; }
      if (selectedSkillId || armedAoeSkillId) { selectedSkillId = null; armedAoeSkillId = null; renderDungeonAll(); _stopEsc(); return; }
      return;
    }
    const anyModalOpen = ['confirmActionModal','ddHotkeyOverlay','ddChangelogFunnelModal','ddShareCardModal','unitDetailModal','fullMapModal','glossaryModal','settingsModal','equipScreenView','battleReportModal','ddFeedbackModal']
      .some(id => { const el = document.getElementById(id); return el && (id === 'ddFeedbackModal' ? el.classList.contains('open') : (!el.classList.contains('hidden') && el.style.display !== 'none')); });
    if (anyModalOpen) return;
    if (document.getElementById('dungeonView').classList.contains('hidden')) return;
    const isMoveKey = (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight' || e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'w' || e.key === 'W' || e.key === 's' || e.key === 'S');
    if (animBusy || window._pendingCombatStart || (combat && combat.status !== 'ongoing')) {
      if (isMoveKey || e.key === ' ' || e.key === 't' || e.key === 'T') e.preventDefault();
      return;
    }
    if (combat && combat.status === 'ongoing') {
      if (e.key >= '1' && e.key <= '5') {
        if (e.defaultPrevented) return;
        const btns = document.querySelectorAll('#hudSkillRow [data-sk]');
        const idx = Number(e.key) - 1;
        if (btns[idx] && btns[idx].dataset.usable === '1') btns[idx].click();
      } else if (e.key === 'e' || e.key === 'E') {
        const mf = document.getElementById('btnHudMoveFwd'); if (mf && !mf.disabled) mf.click();
      } else if (e.key === 'q' || e.key === 'Q') {
        const mb = document.getElementById('btnHudMoveBack'); if (mb && !mb.disabled) mb.click();
      } else if (e.key === 'p' || e.key === 'P') {
        const ps = document.getElementById('btnHudPass'); if (ps && !ps.disabled) ps.click();
      } else if (e.key === 't' || e.key === 'T') {
        if (e.defaultPrevented) return;
        useSupply('torch');
      } else if (selectedSkillId && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'a' || e.key === 'A' || e.key === 'd' || e.key === 'D' || e.key === 'Tab')) {
        const targets = Array.from(document.querySelectorAll('.dd-unit.targetable, .dd-unit.ally-targetable'))
          .sort((u1, u2) => u1.getBoundingClientRect().left - u2.getBoundingClientRect().left);
        if (targets.length > 0) {
          e.preventDefault();
          const step = (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || (e.key === 'Tab' && e.shiftKey)) ? -1 : 1;
          const curIdx = targets.indexOf(document.activeElement);
          const nextIdx = curIdx === -1 ? (step > 0 ? 0 : targets.length - 1) : (curIdx + step + targets.length) % targets.length;
          const nextEl = targets[nextIdx];
          nextEl.focus();
          if (typeof nextEl.scrollIntoView === 'function') nextEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          try { nextEl.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false })); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('ui_click', { gainScale: 0.55 });
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (armedAoeSkillId) {
          e.preventDefault();
          const aBtn = document.querySelector(`#hudSkillRow [data-sk="${armedAoeSkillId}"]`);
          if (aBtn && aBtn.dataset.usable === '1') aBtn.click();
        } else if (selectedSkillId) {
          e.preventDefault();
          const act = document.activeElement;
          let tgt = (act && act.classList && (act.classList.contains('targetable') || act.classList.contains('ally-targetable'))) ? act : null;
          if (!tgt) {
            const enTargets = Array.from(document.querySelectorAll('#enemyFormation .dd-unit.targetable'));
            tgt = enTargets.find(n => n.querySelector('.dd-hp-preview-tag.is-break-ready, .dd-hp-preview-tag.is-lethal'))
              || enTargets[0]
              || document.querySelector('#heroFormation .dd-unit.ally-targetable');
          }
          if (tgt) tgt.click();
        }
      }
      return;
    }
    if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight' || e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
      const goFwd = (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight');
      if (!window._ddWalkRaf) window._ddWalkRaf = requestAnimationFrame(() => { window._ddWalkRaf = 0; goFwd ? walkForward() : walkBackward(); });
    }
    else if (e.key === 't' || e.key === 'T') { if (!e.defaultPrevented) useSupply('torch'); }
    else if (e.key === ' ') {
      e.preventDefault();
      const b = document.getElementById('btnInteractTile'); if (b) b.click();
    }
  });


  applyModSettingsToRuntime();
  applyLanguageUI();
  if (G.exp && G.exp.map) showDungeon();
  else showHamlet('secStagecoach');

  // ===== WAVE 7: AMBIENT SCENE PARTICLES, TORCH VIGNETTE & 8-ELEMENT CANVAS VFX =====
  function updateTorchVignette(torch) {
    const tv = document.getElementById('torchVignetteOverlay');
    const v = Number(torch ?? 100);
    const tp = document.getElementById('btnStageTorch');
    if (tp) tp.classList.toggle('torch-low-pulse', v <= 25);
    if (!tv) return;
    tv.className = '';
    if (v <= 0) tv.classList.add('torch-blackout');
    else if (v <= 25) tv.classList.add('torch-dark');
    else if (v <= 50) tv.classList.add('torch-shadowy');
    else if (v <= 75) tv.classList.add('torch-dim');
  }

  const ELEM_COLORS = {
    burn: ['#ff6b35', '#ffd166'],
    shock: ['#38bdf8', '#fde047'],
    freeze: ['#7dd3fc', '#e0f2fe'],
    sunder: ['#f59e0b', '#fef08a'],
    poison: ['#4ade80', '#a3e635'],
    bleed: ['#ef4444', '#991b1b'],
    void: ['#c084fc', '#4c1d95'],
    curse: ['#f43f5e', '#7e22ce'],
    heal: ['#34d399', '#a7f3d0'],
    buff: ['#fbbf24', '#fef08a'],
    light: ['#fef08a', '#ffffff'],
  };

  function spawnCanvasElementVfx(targetUid, elem, isCrit, isRx, heroId, bossRegion) {
    const cv = document.getElementById('stageVfxCanvas');
    const st = document.getElementById('stageViewport');
    const uEl = document.querySelector(`[data-unit-uid="${targetUid}"]`);
    if (!cv || !st || !uEl) return;
    const sr = st.getBoundingClientRect();
    const ur = uEl.getBoundingClientRect();
    const cx = ur.left - sr.left + ur.width * 0.5;
    const cy = ur.top - sr.top + ur.height * 0.45;
    const sig = (heroId && typeof HERO_SIGNATURE_VFX !== 'undefined') ? HERO_SIGNATURE_VFX[heroId]
      : ((bossRegion && typeof BOSS_REGION_VFX !== 'undefined') ? BOSS_REGION_VFX[bossRegion] : null);
    const cols = (sig && sig.colors) || ELEM_COLORS[elem] || ['#ffe082', '#ff7043'];
    const shape = (sig && sig.shape) || 'streak';
    const vScale = Math.min(1, Math.max(0.56, sr.width / 960));
    const qScale = _getVfxParticleScale();
    const count = Math.max(4, Math.round((isRx ? 26 : (isCrit ? 20 : 14)) * (0.72 + 0.28 * vScale) * qScale));
    const isHeroTgt = uEl.classList.contains('hero-unit') || !!(uEl.closest && uEl.closest('#heroLine'));
    const coneCenter = isHeroTgt ? Math.PI : 0;
    const coneHalf = (38 * Math.PI) / 180;
    const isAdditive = !!(isCrit || isRx || elem === 'fire' || elem === 'burn' || elem === 'shock' || elem === 'light' || elem === 'buff');
    const floorY = Math.min(sr.height - 6, ur.bottom - sr.top);
    for (let i = 0; i < count; i++) {
      const ang = (i % 4 === 0) ? ((Math.PI * 2 * i) / count) : (coneCenter + (Math.random() * 2 - 1) * coneHalf);
      const spd = ((isRx ? 4.8 : 3.2) + Math.random() * 3.4) * vScale;
      const isMicro = i % 3 === 2;
      _vfxParticles.push({
        x: cx + (Math.random() - 0.5) * 10 * vScale,
        y: cy + (Math.random() - 0.5) * 10 * vScale,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.1 * vScale,
        gravity: 0.16 * vScale,
        floorY: floorY,
        additive: isAdditive,
        r: ((isRx ? 5.2 : 3.8) + Math.random() * 2.6) * vScale * (isMicro ? 0.55 : 1),
        life: 1.0,
        decay: (isMicro ? 0.042 : 0.030) + Math.random() * 0.016,
        color: cols[i % cols.length],
        shape: (isRx && i === 0) ? 'ring' : shape,
        rot: ang,
        vScale: vScale,
        ring: (isRx && i === 0) || (shape === 'ring' && i < 2)
      });
    }
  }

  // M6_B112_R275: Darkest Dungeon Gothic Trinket-Mod VFX for Heal, Crit Heal, Shield (Gain/Absorb/Shatter), HoT & Trinket Procs
  function spawnGothicSupportVfx(targetUid, mode) {
    const cv = document.getElementById('stageVfxCanvas');
    const st = document.getElementById('stageViewport');
    const uEl = document.querySelector(`[data-unit-uid="${targetUid}"]`);
    if (!cv || !st || !uEl) return;
    const sr = st.getBoundingClientRect();
    const ur = uEl.getBoundingClientRect();
    if (ur.width < 4 || ur.height < 4) return;
    const cx = ur.left - sr.left + ur.width * 0.5;
    const floorY = Math.min(sr.height - 6, ur.bottom - sr.top);
    const bodyY = ur.top - sr.top + ur.height * 0.54;
    const vScale = Math.min(1, Math.max(0.58, sr.width / 960));
    const qScale = _getVfxParticleScale();
    const wake = () => {
      window._vfxNeedsClear = true;
      if (typeof window.__DD_WAKE_STAGE_RAF__ === 'function') window.__DD_WAKE_STAGE_RAF__();
    };

    if (mode === 'heal' || mode === 'crit_heal') {
      const isCritH = (mode === 'crit_heal');
      // Foot-anchored vertical sacred pillar
      _vfxParticles.push({
        x: cx, y: floorY, vx: 0, vy: 0, gravity: 0, additive: true,
        r: (isCritH ? 26 : 18) * vScale, h: Math.min(ur.height * 1.18, (isCritH ? 128 : 96) * vScale),
        life: 1.0, decay: isCritH ? 0.030 : 0.038,
        color: isCritH ? '#fde68a' : '#6ee7b7',
        color2: isCritH ? '#34d399' : '#d4af37',
        shape: 'sacred_beam', vScale
      });
      // Rising gothic crosses
      const crossCnt = Math.max(4, Math.round((isCritH ? 12 : 7) * qScale));
      for (let i = 0; i < crossCnt; i++) {
        _vfxParticles.push({
          x: cx + (Math.random() - 0.5) * Math.min(44, ur.width * 0.72),
          y: floorY - Math.random() * ur.height * 0.45,
          vx: (Math.random() - 0.5) * 0.45 * vScale,
          vy: -(1.15 + Math.random() * (isCritH ? 1.55 : 1.0)) * vScale,
          gravity: -0.02 * vScale, additive: true,
          r: ((isCritH ? 5.0 : 3.8) + Math.random() * 1.6) * vScale,
          life: 1.0, decay: 0.028 + Math.random() * 0.014,
          color: (i % 3 === 0) ? '#fde68a' : '#4ade80',
          shape: 'cross', vScale
        });
      }
      if (isCritH) {
        // Dual expanding sacred halos + radiating golden feather-rays
        for (let hIdx = 0; hIdx < 2; hIdx++) {
          _vfxParticles.push({
            x: cx, y: bodyY, vx: 0, vy: 0, gravity: 0, additive: true,
            r: (24 + hIdx * 14) * vScale, life: 1.0, decay: 0.032 + hIdx * 0.008,
            color: hIdx === 0 ? '#fde68a' : '#34d399',
            shape: 'sacred_halo', ring: false, vScale
          });
        }
        const rayCnt = Math.max(6, Math.round(10 * qScale));
        for (let rIdx = 0; rIdx < rayCnt; rIdx++) {
          const ang = (Math.PI * 2 * rIdx) / rayCnt;
          const spd = (2.4 + Math.random() * 1.6) * vScale;
          _vfxParticles.push({
            x: cx, y: bodyY, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.4 * vScale,
            gravity: 0, additive: true, r: 4.2 * vScale, life: 1.0, decay: 0.040,
            color: (rIdx % 2 === 0) ? '#fef08a' : '#6ee7b7',
            shape: 'star', rot: ang, vScale
          });
        }
      }
      wake();
    } else if (mode === 'shield_gain') {
      // Gothic hexagonal rune dome
      _vfxParticles.push({
        x: cx, y: bodyY, vx: 0, vy: 0, gravity: 0, additive: true,
        r: Math.max(24, Math.min(46, ur.width * 0.56)) * vScale,
        life: 1.0, decay: 0.028,
        color: '#7dd3fc', color2: '#fbbf24',
        shape: 'hex_dome', vScale
      });
      const moteCnt = Math.max(4, Math.round(6 * qScale));
      for (let i = 0; i < moteCnt; i++) {
        const ang = (Math.PI * 2 * i) / moteCnt;
        _vfxParticles.push({
          x: cx + Math.cos(ang) * 26 * vScale,
          y: bodyY + Math.sin(ang) * 24 * vScale,
          vx: Math.cos(ang) * 0.65 * vScale, vy: Math.sin(ang) * 0.65 * vScale,
          gravity: 0, additive: true, r: 3.4 * vScale, life: 1.0, decay: 0.036,
          color: (i % 2 === 0) ? '#bae6fd' : '#fde68a',
          shape: 'rune', rot: ang, vScale
        });
      }
      wake();
    } else if (mode === 'shield_absorb') {
      // Icy-blue/gold impact ripple + deflective sparks
      _vfxParticles.push({
        x: cx, y: bodyY, vx: 0, vy: 0, gravity: 0, additive: true,
        r: 22 * vScale, life: 1.0, decay: 0.048,
        color: '#7dd3fc', color2: '#fbbf24',
        shape: 'sacred_halo', vScale
      });
      const spCnt = Math.max(4, Math.round(6 * qScale));
      for (let i = 0; i < spCnt; i++) {
        const ang = (Math.PI * 2 * i) / spCnt + (Math.random() - 0.5) * 0.4;
        const spd = (2.6 + Math.random() * 1.8) * vScale;
        _vfxParticles.push({
          x: cx, y: bodyY, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          gravity: 0.08 * vScale, floorY, additive: true,
          r: 3.2 * vScale, life: 1.0, decay: 0.046,
          color: (i % 2 === 0) ? '#93c5fd' : '#fde68a',
          shape: 'shard', rot: ang, vScale
        });
      }
      wake();
    } else if (mode === 'shield_shatter') {
      // Bursting icy-blue & gold rune shards with floor bounce
      const shCnt = Math.max(6, Math.round(12 * qScale));
      for (let i = 0; i < shCnt; i++) {
        const ang = (Math.PI * 2 * i) / shCnt + (Math.random() - 0.5) * 0.35;
        const spd = (3.2 + Math.random() * 2.4) * vScale;
        _vfxParticles.push({
          x: cx + (Math.random() - 0.5) * 14 * vScale,
          y: bodyY + (Math.random() - 0.5) * 14 * vScale,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1.4 * vScale,
          gravity: 0.22 * vScale, floorY, additive: true,
          r: (4.4 + Math.random() * 2.0) * vScale, life: 1.0, decay: 0.032 + Math.random() * 0.014,
          color: (i % 3 === 0) ? '#fbbf24' : '#7dd3fc',
          shape: 'shard', rot: ang, vScale
        });
      }
      wake();
    } else if (mode === 'hot_apply') {
      // Spiraling upward emerald healing ribbon
      const ribCnt = Math.max(5, Math.round(9 * qScale));
      for (let i = 0; i < ribCnt; i++) {
        const phase = (Math.PI * 2 * i) / ribCnt;
        _vfxParticles.push({
          x: cx + Math.cos(phase) * 20 * vScale,
          y: floorY - i * 5 * vScale,
          vx: Math.sin(phase) * 0.9 * vScale,
          vy: -(1.5 + (i % 3) * 0.35) * vScale,
          gravity: -0.015 * vScale, additive: true,
          r: 3.4 * vScale, life: 1.0, decay: 0.034,
          color: (i % 2 === 0) ? '#34d399' : '#a7f3d0',
          shape: 'petal', rot: phase, vScale
        });
      }
      wake();
    } else if (mode === 'hot_tick') {
      // Fast, lightweight rising emerald motes (never delays combat rhythm)
      const tkCnt = Math.max(3, Math.round(5 * qScale));
      for (let i = 0; i < tkCnt; i++) {
        _vfxParticles.push({
          x: cx + (Math.random() - 0.5) * Math.min(34, ur.width * 0.6),
          y: floorY - Math.random() * ur.height * 0.35,
          vx: (Math.random() - 0.5) * 0.35 * vScale,
          vy: -(1.3 + Math.random() * 0.9) * vScale,
          gravity: 0, additive: true,
          r: 3.0 * vScale, life: 1.0, decay: 0.048,
          color: (i % 2 === 0) ? '#4ade80' : '#bbf7d0',
          shape: 'cross', vScale
        });
      }
      wake();
    } else if (mode === 'break_shatter') {
      // Gold-blue concentric shatter shockwaves + angular shard burst
      _vfxParticles.push({
        x: cx, y: bodyY, vx: 0, vy: 0, gravity: 0, additive: true,
        r: 18 * vScale, life: 1.0, decay: 0.036,
        color: '#fbbf24', shape: 'ring', ring: true, vScale
      });
      _vfxParticles.push({
        x: cx, y: bodyY, vx: 0, vy: 0, gravity: 0, additive: true,
        r: 12 * vScale, life: 1.0, decay: 0.028,
        color: '#38bdf8', shape: 'ring', ring: true, vScale
      });
      const brkCnt = Math.max(10, Math.round(18 * qScale));
      const brkCols = ['#fbbf24', '#fef08a', '#38bdf8', '#7dd3fc'];
      for (let i = 0; i < brkCnt; i++) {
        const ang = (Math.PI * 2 * i) / brkCnt + (Math.random() - 0.5) * 0.25;
        const spd = (3.4 + Math.random() * 3.8) * vScale;
        _vfxParticles.push({
          x: cx + (Math.random() - 0.5) * 10 * vScale,
          y: bodyY + (Math.random() - 0.5) * 10 * vScale,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.4 * vScale,
          gravity: 0.18 * vScale, floorY, additive: true,
          r: (3.8 + Math.random() * 2.8) * vScale,
          life: 1.0, decay: 0.030 + Math.random() * 0.015,
          color: brkCols[i % brkCols.length],
          shape: (i % 3 === 0) ? 'star' : 'streak',
          rot: ang, vScale
        });
      }
      wake();
    } else if (mode === 'trinket_proc') {
      // Crisp antique-gold trinket diamond glint
      _vfxParticles.push({
        x: cx, y: ur.top - sr.top + ur.height * 0.18,
        vx: 0, vy: -0.45 * vScale, gravity: 0, additive: true,
        r: 7.2 * vScale, life: 1.0, decay: 0.044,
        color: '#fde68a', shape: 'star', rot: 0, vScale
      });
      wake();
    }
  }

  document.addEventListener('error', (e) => {
    const t = e && e.target; if (t && t.tagName === 'IMG' && !t.dataset.assetRetried && /^assets\//.test(t.getAttribute('src') || '')) { t.dataset.assetRetried = '1'; t.src = '../' + t.getAttribute('src'); return; }
    if (t && t.tagName === 'IMG' && !t.dataset.fallbackApplied) {
      t.dataset.fallbackApplied = '1';
      if (t.classList.contains('vfx-img-burst') || t.classList.contains('vfx-projectile') || t.classList.contains('unit-status-aura')) {
        t.style.display = 'none';
      } else {
        t.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" rx="10" fill="#1e1633"/><text x="32" y="38" text-anchor="middle" font-size="22" fill="#8e7cc3">?</text></svg>');
        t.style.opacity = '0.65';
      }
    }
  }, true);

  (function startStageCanvasLoops() {
    let lastRegion = null, lastTime = performance.now(), lastAmbTime = 0, rafId = null, cw = 0, ch = 0;
    const dv = document.getElementById('dungeonView'), eqv = document.getElementById('equipScreenView');
    const st = document.getElementById('stageViewport'), amb = document.getElementById('stageAmbientCanvas'), vfx = document.getElementById('stageVfxCanvas');
    const actx = amb && amb.getContext('2d'), vctx = vfx && vfx.getContext('2d');
    const syncSize = () => { if (!st) return; cw = st.clientWidth || 1280; ch = st.clientHeight || 420; };
    window.addEventListener('resize', syncSize, { passive: true });
    function wakeRaf() {
      if (rafId !== null || document.hidden || !dv || dv.classList.contains('hidden') || (eqv && !eqv.classList.contains('hidden'))) return;
      syncSize(); lastTime = performance.now(); lastAmbTime = lastTime; rafId = requestAnimationFrame(tick);
    }
    window.__DD_WAKE_STAGE_RAF__ = wakeRaf;
    function tick(now) {
      rafId = null;
      if (document.hidden || !dv || dv.classList.contains('hidden') || (eqv && !eqv.classList.contains('hidden'))) return;
      const tNow = now || performance.now();
      const dt = Math.min(2.5, Math.max(0.25, (tNow - lastTime) / 16.667));
      lastTime = tNow;
      const _liveCb = (typeof combat !== 'undefined' && combat) || window.__DD_LIVE_COMBAT__ || null;
      const _hasPrimOverlay = !!(_liveCb && ((Array.isArray(_liveCb.unitLinks) && _liveCb.unitLinks.length > 0) || (_liveCb.tileZones && (Object.keys(_liveCb.tileZones.hero || {}).length > 0 || Object.keys(_liveCb.tileZones.enemy || {}).length > 0))));
      const hasVfx = _vfxParticles.length > 0 || _vfxProjectiles.length > 0 || _vfxSlashRibbons.length > 0 || _vfxLightningBolts.length > 0 || _hasPrimOverlay || (tNow < _impactFrameLinesUntil) || window._vfxNeedsClear;
      const drawAmbient = (tNow - lastAmbTime) >= 48;
      if (drawAmbient || hasVfx) {
        if (st && amb && vfx && actx && vctx) {
          if (!cw || !ch) syncSize();
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5), w = cw, h = ch;
          const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
          if (amb.width !== bw || amb.height !== bh) { amb.width = bw; amb.height = bh; }
          if (vfx.width !== bw || vfx.height !== bh) { vfx.width = bw; vfx.height = bh; }
          if (drawAmbient) {
          const ambDt = lastAmbTime > 0 ? Math.min(4.0, Math.max(0.5, (tNow - lastAmbTime) / 16.667)) : 1.0;
          lastAmbTime = tNow;
          const regId = (typeof G !== 'undefined' && G.exp && G.exp.regionId) || 'northern_frost';
          if (regId !== lastRegion) { _ambientParticles.length = 0; lastRegion = regId; }
          actx.setTransform(dpr, 0, 0, dpr, 0, 0);
          actx.clearRect(0, 0, w, h);
          while (_ambientParticles.length < 34) {
            _ambientParticles.push({
              x: Math.random() * w, y: Math.random() * h,
              s: 1.4 + Math.random() * 2.6,
              vy: (regId === 'northern_frost' || regId === 'yomi_hyakki') ? (0.4 + Math.random() * 0.7) : -(0.25 + Math.random() * 0.55),
              vx: (Math.random() - 0.5) * 0.45,
              a: 0.25 + Math.random() * 0.45
            });
          }
          const regTint = {
            northern_frost: 'rgba(186,230,253,',
            celtic_mists: 'rgba(110,231,183,',
            yomi_hyakki: 'rgba(167,243,208,',
            mediterranean_hades: 'rgba(251,146,60,',
            ancient_cradle: 'rgba(253,224,71,',
            mesoamerica_eclipse: 'rgba(248,113,113,',
            rlyeh_abyss: 'rgba(192,132,252,'
          }[regId] || 'rgba(255,255,255,';
          for (const p of _ambientParticles) {
            p.x += p.vx * ambDt; p.y += p.vy * ambDt;
            if (p.y > h + 8) { p.y = -6; p.x = Math.random() * w; }
            if (p.y < -8) { p.y = h + 6; p.x = Math.random() * w; }
            if (p.x > w + 8) p.x = -6;
            if (p.x < -8) p.x = w + 6;
            actx.fillStyle = regTint + p.a + ')';
            actx.beginPath();
            actx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
            actx.fill();
          }
          }
          if (hasVfx) {
            vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            vctx.clearRect(0, 0, w, h);
            vctx.globalCompositeOperation = 'source-over';
            window._vfxNeedsClear = _vfxParticles.length > 0 || _vfxProjectiles.length > 0 || _vfxSlashRibbons.length > 0 || _vfxLightningBolts.length > 0 || _hasPrimOverlay || (tNow < _impactFrameLinesUntil);
            // P1-4: Real-coordinate Canvas battlefield primitives (tileZones ground ellipses + unitLinks beams)
            if (_hasPrimOverlay && st) {
              const _vr = st.getBoundingClientRect();
              if (_liveCb.tileZones) {
                const _sides = ['hero', 'enemy'];
                for (let _si = 0; _si < _sides.length; _si++) {
                  const _sd = _sides[_si];
                  const _zm = _liveCb.tileZones[_sd];
                  if (!_zm) continue;
                  const _uList = _sd === 'hero' ? (_liveCb.heroes || []) : (_liveCb.enemies || []);
                  for (let _rk = 1; _rk <= 4; _rk++) {
                    const _zObj = _zm[_rk] || _zm[String(_rk)];
                    if (!_zObj) continue;
                    const _u = _uList.find(x => x && !x.dead && Number(x.rank) === _rk);
                    const _uEl = _u && document.querySelector(`[data-unit-uid="${_u.uid}"]`);
                    if (!_uEl) continue;
                    const _ur = _uEl.getBoundingClientRect();
                    const _zx = _ur.left - _vr.left + _ur.width * 0.5;
                    const _zy = _ur.bottom - _vr.top - 4;
                    const _pulse = 0.72 + 0.22 * Math.sin(tNow * 0.005 + _rk);
                    vctx.save();
                    vctx.globalAlpha = 0.42 * _pulse;
                    vctx.strokeStyle = /frost|ice/i.test(String(_zObj.kind || '')) ? '#7dd3fc' : (/poison|bog|miasma/i.test(String(_zObj.kind || '')) ? '#4ade80' : '#fb923c');
                    vctx.lineWidth = 2.0;
                    vctx.beginPath();
                    vctx.ellipse(_zx, _zy, Math.max(18, _ur.width * 0.46), 7, 0, 0, Math.PI * 2);
                    vctx.stroke();
                    vctx.restore();
                  }
                }
              }
              if (Array.isArray(_liveCb.unitLinks) && _liveCb.unitLinks.length > 0) {
                vctx.save();
                vctx.globalCompositeOperation = 'lighter';
                for (let _li = 0; _li < _liveCb.unitLinks.length; _li++) {
                  const _lk = _liveCb.unitLinks[_li];
                  if (!_lk) continue;
                  const _elA = document.querySelector(`[data-unit-uid="${_lk.fromUid || _lk.aUid || ''}"]`);
                  const _elB = document.querySelector(`[data-unit-uid="${_lk.toUid || _lk.bUid || ''}"]`);
                  if (!_elA || !_elB) continue;
                  const _rA = _elA.getBoundingClientRect(), _rB = _elB.getBoundingClientRect();
                  const _x1 = _rA.left - _vr.left + _rA.width * 0.5, _y1 = _rA.top - _vr.top + _rA.height * 0.48;
                  const _x2 = _rB.left - _vr.left + _rB.width * 0.5, _y2 = _rB.top - _vr.top + _rB.height * 0.48;
                  const _grad = vctx.createLinearGradient(_x1, _y1, _x2, _y2);
                  _grad.addColorStop(0, '#f43f5e'); _grad.addColorStop(0.5, '#fde047'); _grad.addColorStop(1, '#38bdf8');
                  vctx.globalAlpha = 0.65 + 0.25 * Math.sin(tNow * 0.008 + _li);
                  vctx.strokeStyle = _grad; vctx.lineWidth = 2.5;
                  vctx.beginPath();
                  vctx.moveTo(_x1, _y1);
                  vctx.quadraticCurveTo((_x1 + _x2) * 0.5, Math.min(_y1, _y2) - 16 * Math.sin(tNow * 0.006 + _li), _x2, _y2);
                  vctx.stroke();
                }
                vctx.globalCompositeOperation = 'source-over';
                vctx.restore();
              }
            }
          if (_vfxParticles.length > 90) _vfxParticles.splice(0, _vfxParticles.length - 90);
          const _spdMul = Math.max(1, typeof speedMult === 'number' ? speedMult : 1);
          for (let i = _vfxParticles.length - 1; i >= 0; i--) {
            const vp = _vfxParticles[i];
            if (vp.gravity) vp.vy += vp.gravity * dt * _spdMul;
            vp.x += vp.vx * dt * _spdMul; vp.y += vp.vy * dt * _spdMul; vp.life -= vp.decay * dt * _spdMul;
            if (vp.floorY && vp.y > vp.floorY && vp.vy > 0) { vp.y = vp.floorY; vp.vy *= -0.38; vp.vx *= 0.82; }
            vctx.globalCompositeOperation = vp.additive ? 'lighter' : 'source-over';
            if (vp.life <= 0) { const _last = _vfxParticles.length - 1; if (i !== _last) _vfxParticles[i] = _vfxParticles[_last]; _vfxParticles.pop(); continue; }
            vctx.globalAlpha = Math.max(0, vp.life);
            const sz = Math.max(2, vp.r * vp.life * 1.15);
            if (vp.shape === 'sacred_beam') {
              const _bh = (vp.h || 96) * (0.45 + 0.55 * (1 - vp.life * 0.45));
              const _bw = (vp.r || 18) * (0.65 + 0.35 * vp.life);
              const _bg = vctx.createLinearGradient(vp.x, vp.y, vp.x, vp.y - _bh);
              _bg.addColorStop(0, vp.color2 || '#d4af37');
              _bg.addColorStop(0.55, vp.color || '#6ee7b7');
              _bg.addColorStop(1, 'rgba(255,255,255,0)');
              vctx.save();
              vctx.globalAlpha = Math.max(0, vp.life * 0.52);
              vctx.fillStyle = _bg;
              vctx.beginPath();
              vctx.moveTo(vp.x - _bw, vp.y);
              vctx.lineTo(vp.x - _bw * 0.55, vp.y - _bh);
              vctx.lineTo(vp.x + _bw * 0.55, vp.y - _bh);
              vctx.lineTo(vp.x + _bw, vp.y);
              vctx.closePath();
              vctx.fill();
              vctx.restore();
            } else if (vp.shape === 'cross') {
              vctx.save();
              vctx.translate(vp.x, vp.y);
              vctx.strokeStyle = vp.color || '#4ade80';
              vctx.lineWidth = Math.max(1.6, sz * 0.42);
              vctx.lineCap = 'round';
              vctx.beginPath();
              vctx.moveTo(-sz * 1.15, 0); vctx.lineTo(sz * 1.15, 0);
              vctx.moveTo(0, -sz * 1.15); vctx.lineTo(0, sz * 1.15);
              vctx.stroke();
              vctx.restore();
            } else if (vp.shape === 'sacred_halo') {
              const _hr = (vp.r || 24) * (0.55 + (1 - vp.life) * 1.35);
              vctx.save();
              vctx.strokeStyle = vp.color || '#fde68a';
              vctx.lineWidth = Math.max(1.8, 3.0 * vp.life * (vp.vScale || 1));
              vctx.beginPath();
              vctx.arc(vp.x, vp.y, _hr, 0, Math.PI * 2);
              vctx.stroke();
              vctx.restore();
            } else if (vp.shape === 'hex_dome') {
              const _dr = (vp.r || 32) * (0.78 + (1 - vp.life) * 0.32);
              vctx.save();
              vctx.translate(vp.x, vp.y);
              vctx.strokeStyle = vp.color || '#7dd3fc';
              vctx.lineWidth = Math.max(1.8, 2.8 * vp.life * (vp.vScale || 1));
              vctx.beginPath();
              for (let hk = 0; hk < 6; hk++) {
                const ha = -Math.PI / 2 + (hk * Math.PI) / 3;
                const hx = Math.cos(ha) * _dr;
                const hy = Math.sin(ha) * _dr * 1.08;
                if (hk === 0) vctx.moveTo(hx, hy); else vctx.lineTo(hx, hy);
              }
              vctx.closePath();
              vctx.stroke();
              vctx.strokeStyle = vp.color2 || '#fbbf24';
              vctx.lineWidth = Math.max(1.1, 1.4 * vp.life);
              vctx.beginPath();
              vctx.arc(0, 0, _dr * 0.84, 0, Math.PI * 2);
              vctx.stroke();
              vctx.restore();
            } else if (vp.ring) {
              vctx.strokeStyle = vp.color;
              vctx.lineWidth = 3.2 * (vp.vScale || 1);
              vctx.beginPath();
              vctx.arc(vp.x, vp.y, (1 - vp.life) * 88 * (vp.vScale || 1), 0, Math.PI * 2);
              vctx.stroke();
            } else if (vp.shape === 'petal' || vp.shape === 'droplet') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate(vp.rot || 0);
              vctx.fillStyle = vp.color;
              vctx.beginPath();
              vctx.ellipse(0, 0, sz * 1.45, sz * 0.7, 0, 0, Math.PI * 2);
              vctx.fill();
              vctx.restore();
            } else if (vp.shape === 'crescent') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate(vp.rot || 0);
              vctx.strokeStyle = vp.color; vctx.lineWidth = Math.max(2, sz * 0.55); vctx.lineCap = 'round';
              vctx.beginPath(); vctx.arc(0, 0, sz * 1.35, -0.9, 0.9); vctx.stroke();
              vctx.restore();
            } else if (vp.shape === 'star' || vp.shape === 'spark' || vp.shape === 'rune') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate((vp.rot || 0) + (1 - vp.life) * 3);
              vctx.fillStyle = vp.color;
              vctx.beginPath();
              for (let k = 0; k < 4; k++) {
                const a = k * Math.PI * 0.5;
                vctx.lineTo(Math.cos(a) * sz * 1.6, Math.sin(a) * sz * 1.6);
                vctx.lineTo(Math.cos(a + Math.PI * 0.25) * sz * 0.45, Math.sin(a + Math.PI * 0.25) * sz * 0.45);
              }
              vctx.closePath(); vctx.fill();
              vctx.restore();
            } else if (vp.shape === 'shard' || vp.shape === 'prism') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate((vp.rot || 0) + (1 - vp.life) * 4);
              vctx.fillStyle = vp.color;
              vctx.beginPath();
              vctx.moveTo(0, -sz * 1.5); vctx.lineTo(sz * 0.95, 0); vctx.lineTo(0, sz * 1.5); vctx.lineTo(-sz * 0.95, 0);
              vctx.closePath(); vctx.fill();
              vctx.restore();
            } else if (vp.shape === 'ember') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate(vp.rot || 0);
              vctx.fillStyle = vp.color;
              vctx.beginPath();
              vctx.moveTo(0, -sz * 1.55); vctx.quadraticCurveTo(sz * 0.9, -sz * 0.2, 0, sz * 1.15);
              vctx.quadraticCurveTo(-sz * 0.9, -sz * 0.2, 0, -sz * 1.55);
              vctx.fill();
              vctx.fillStyle = '#fff3b0';
              vctx.beginPath(); vctx.arc(0, sz * 0.1, sz * 0.42, 0, Math.PI * 2); vctx.fill();
              vctx.restore();
            } else if (vp.shape === 'bat') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate(vp.rot || 0);
              vctx.fillStyle = vp.color;
              vctx.beginPath();
              vctx.moveTo(0, sz * 0.35);
              vctx.quadraticCurveTo(-sz * 0.9, -sz * 1.1, -sz * 1.75, sz * 0.15);
              vctx.quadraticCurveTo(-sz * 0.8, sz * 0.1, 0, sz * 0.75);
              vctx.quadraticCurveTo(sz * 0.8, sz * 0.1, sz * 1.75, sz * 0.15);
              vctx.quadraticCurveTo(sz * 0.9, -sz * 1.1, 0, sz * 0.35);
              vctx.fill();
              vctx.restore();
            } else if (vp.shape === 'note') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate((vp.rot || 0) * 0.35);
              vctx.fillStyle = vp.color; vctx.strokeStyle = vp.color; vctx.lineWidth = Math.max(1.5, sz * 0.28);
              vctx.beginPath(); vctx.ellipse(-sz * 0.25, sz * 0.65, sz * 0.65, sz * 0.46, -0.35, 0, Math.PI * 2); vctx.fill();
              vctx.beginPath(); vctx.moveTo(sz * 0.25, sz * 0.55); vctx.lineTo(sz * 0.25, -sz * 1.25); vctx.lineTo(sz * 1.1, -sz * 0.9); vctx.stroke();
              vctx.restore();
            } else if (vp.shape === 'claw') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate(vp.rot || -0.6);
              vctx.strokeStyle = vp.color; vctx.lineWidth = Math.max(1.8, sz * 0.36); vctx.lineCap = 'round';
              for (let c = -1; c <= 1; c++) {
                vctx.beginPath();
                vctx.moveTo(-sz * 1.4, c * sz * 0.65);
                vctx.quadraticCurveTo(0, c * sz * 0.65 - sz * 0.35, sz * 1.4, c * sz * 0.65);
                vctx.stroke();
              }
              vctx.restore();
            } else if (vp.shape === 'heart') {
              vctx.save(); vctx.translate(vp.x, vp.y);
              vctx.fillStyle = vp.color;
              vctx.beginPath();
              vctx.moveTo(0, sz * 1.05);
              vctx.bezierCurveTo(-sz * 1.4, sz * 0.2, -sz * 1.35, -sz * 1.1, 0, -sz * 0.35);
              vctx.bezierCurveTo(sz * 1.35, -sz * 1.1, sz * 1.4, sz * 0.2, 0, sz * 1.05);
              vctx.fill();
              vctx.restore();
            } else if (vp.shape === 'orb') {
              vctx.fillStyle = vp.color;
              vctx.beginPath(); vctx.arc(vp.x, vp.y, sz * 1.05, 0, Math.PI * 2); vctx.fill();
              vctx.fillStyle = '#ffffff';
              vctx.beginPath(); vctx.arc(vp.x - sz * 0.25, vp.y - sz * 0.25, sz * 0.4, 0, Math.PI * 2); vctx.fill();
            } else {
              vctx.strokeStyle = vp.color;
              vctx.lineWidth = Math.max(1.5, vp.r * vp.life * 0.75);
              vctx.lineCap = 'round';
              vctx.beginPath();
              vctx.moveTo(vp.x, vp.y);
              vctx.lineTo(vp.x - vp.vx * 2.4, vp.y - vp.vy * 2.4);
              vctx.stroke();
              vctx.fillStyle = '#ffffff';
              vctx.beginPath();
              vctx.arc(vp.x, vp.y, Math.max(1, vp.r * vp.life * 0.45), 0, Math.PI * 2);
              vctx.fill();
            }
          }
            // P0-2: Additive Canvas Bezier projectiles, tapered slash ribbons, forked lightning & impact speed-lines
            if (_vfxProjectiles.length > 0 || _vfxSlashRibbons.length > 0 || _vfxLightningBolts.length > 0 || tNow < _impactFrameLinesUntil) {
              vctx.globalCompositeOperation = 'lighter';
              for (let pi = _vfxProjectiles.length - 1; pi >= 0; pi--) {
                const pr = _vfxProjectiles[pi];
                pr.t += (16.667 * dt) / Math.max(40, pr.durMs);
                if (pr.t >= 1) { _vfxProjectiles.splice(pi, 1); continue; }
                const inv = 1 - pr.t;
                const px = inv * inv * pr.sx + 2 * inv * pr.t * pr.cx + pr.t * pr.t * pr.ex;
                const py = inv * inv * pr.sy + 2 * inv * pr.t * pr.cy + pr.t * pr.t * pr.ey;
                pr.trail.push([px, py]);
                if (pr.trail.length > 6) pr.trail.shift();
                if (pr.trail.length >= 2) {
                  for (let ti = 1; ti < pr.trail.length; ti++) {
                    vctx.globalAlpha = (ti / pr.trail.length) * 0.85;
                    vctx.strokeStyle = pr.color;
                    vctx.lineWidth = Math.max(1.5, pr.radius * (ti / pr.trail.length) * 1.45);
                    vctx.lineCap = 'round';
                    vctx.beginPath();
                    vctx.moveTo(pr.trail[ti - 1][0], pr.trail[ti - 1][1]);
                    vctx.lineTo(pr.trail[ti][0], pr.trail[ti][1]);
                    vctx.stroke();
                  }
                }
                vctx.globalAlpha = 1;
                vctx.fillStyle = pr.core;
                vctx.beginPath(); vctx.arc(px, py, pr.radius * 0.72, 0, Math.PI * 2); vctx.fill();
              }
              for (let si = _vfxSlashRibbons.length - 1; si >= 0; si--) {
                const sl = _vfxSlashRibbons[si];
                sl.life -= sl.decay * dt * _spdMul;
                if (sl.life <= 0) { _vfxSlashRibbons.splice(si, 1); continue; }
                vctx.globalAlpha = Math.max(0, sl.life);
                vctx.strokeStyle = sl.color;
                vctx.lineWidth = Math.max(2, 10 * sl.life);
                vctx.lineCap = 'round';
                vctx.beginPath();
                vctx.arc(sl.x, sl.y, sl.r, sl.startAng, sl.endAng);
                vctx.stroke();
                vctx.strokeStyle = sl.core;
                vctx.lineWidth = Math.max(1, 3.8 * sl.life);
                vctx.beginPath();
                vctx.arc(sl.x, sl.y, sl.r, sl.startAng, sl.endAng);
                vctx.stroke();
              }
              for (let li = _vfxLightningBolts.length - 1; li >= 0; li--) {
                const lb = _vfxLightningBolts[li];
                lb.life -= lb.decay * dt * _spdMul;
                if (lb.life <= 0) { _vfxLightningBolts.splice(li, 1); continue; }
                for (let bi = 0; bi < lb.branches.length; bi++) {
                  const br = lb.branches[bi];
                  if (!br.pts || br.pts.length < 2) continue;
                  vctx.globalAlpha = Math.max(0, lb.life);
                  vctx.strokeStyle = lb.color;
                  vctx.lineWidth = br.width * lb.life;
                  vctx.lineCap = 'round';
                  vctx.beginPath();
                  vctx.moveTo(br.pts[0][0], br.pts[0][1]);
                  for (let k = 1; k < br.pts.length; k++) vctx.lineTo(br.pts[k][0], br.pts[k][1]);
                  vctx.stroke();
                }
              }
              if (tNow < _impactFrameLinesUntil) {
                vctx.globalAlpha = 0.75;
                vctx.strokeStyle = '#ffffff';
                vctx.lineWidth = 2;
                const icx = w * 0.5, icy = h * 0.46;
                for (let r = 0; r < 14; r++) {
                  const ra = (Math.PI * 2 * r) / 14;
                  vctx.beginPath();
                  vctx.moveTo(icx + Math.cos(ra) * 70, icy + Math.sin(ra) * 40);
                  vctx.lineTo(icx + Math.cos(ra) * Math.max(w, h) * 0.65, icy + Math.sin(ra) * Math.max(w, h) * 0.55);
                  vctx.stroke();
                }
              }
            }
            vctx.globalCompositeOperation = 'source-over';
            vctx.globalAlpha = 1;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    }
    wakeRaf();
  })();
})();
