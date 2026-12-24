// Dungeon Live Loot Haul Summary — Full Stats, Affixes, Tap-to-Expand & Real-Time Equip (ZH/EN)
(function (global) {
  'use strict';

  const RARITY_ORDER = ['mythic', 'legendary', 'epic', 'rare', 'uncommon', 'common'];
  const RARITY_META = {
    mythic:    { zh: '神话', en: 'Mythic',    color: '#ff6b6b', bg: 'rgba(255,107,107,0.16)', val: 260 },
    legendary: { zh: '传说', en: 'Legendary', color: '#f5b041', bg: 'rgba(245,176,65,0.16)',  val: 170 },
    epic:      { zh: '史诗', en: 'Epic',      color: '#c084fc', bg: 'rgba(192,132,252,0.16)', val: 95  },
    rare:      { zh: '精良', en: 'Rare',      color: '#60a5fa', bg: 'rgba(96,165,250,0.16)',  val: 45  },
    uncommon:  { zh: '优秀', en: 'Uncommon',  color: '#4ade80', bg: 'rgba(74,222,128,0.15)',  val: 22  },
    common:    { zh: '普通', en: 'Common',    color: '#cbd5e1', bg: 'rgba(203,213,225,0.12)', val: 10  },
  };

  const SLOT_LABEL = {
    hat:      { zh: '帽子',   en: 'Hat' },
    weapon_l: { zh: '主手',   en: 'L-Wpn' },
    weapon_r: { zh: '副手',   en: 'R-Wpn' },
    clothes:  { zh: '护甲',   en: 'Armor' },
    bracer:   { zh: '护腕',   en: 'Bracer' },
    pants:    { zh: '腿甲',   en: 'Pants' },
    boots:    { zh: '战靴',   en: 'Boots' },
    earring:  { zh: '耳坠',   en: 'Earring' },
    acc_l:    { zh: '左饰',   en: 'L-Acc' },
    acc_r:    { zh: '右饰',   en: 'R-Acc' },
  };

  const STAT_META = {
    maxHp:           { zh: '生命',     en: 'HP',        pct: false },
    dmgPct:          { zh: '伤害',     en: 'DMG',       pct: true  },
    crit:            { zh: '暴击',     en: 'CRIT',      pct: true  },
    acc:             { zh: '命中',     en: 'ACC',       pct: false },
    prot:            { zh: '护甲',     en: 'PROT',      pct: true  },
    dodge:           { zh: '闪避',     en: 'DODGE',     pct: false },
    spd:             { zh: '速度',     en: 'SPD',       pct: false },
    reactDmgPct:     { zh: '反应伤',   en: 'React',     pct: true  },
    stressResist:    { zh: '抗压',     en: 'StressRes', pct: true  },
    stressTakenPct:  { zh: '承压',     en: 'StressIn',  pct: true  },
    healPct:         { zh: '治疗',     en: 'Heal',      pct: true  },
    lifesteal:       { zh: '吸血',     en: 'Leech',     pct: true  },
    deathblowResist: { zh: '死门抗',   en: 'DBRes',     pct: true  },
    goldBonus:       { zh: '金币',     en: 'Gold',      pct: true  },
    virtueBonus:     { zh: '美德',     en: 'Virtue',    pct: true  },
    lowLightCrit:    { zh: '暗暴',     en: 'DarkCrit',  pct: true  },
    lowLightDmg:     { zh: '暗伤',     en: 'DarkDMG',   pct: true  },
    riposteBonus:    { zh: '反击',     en: 'Riposte',   pct: true  },
    res_bleed:       { zh: '流血抗',   en: 'BleedRes',  pct: true  },
    res_blight:      { zh: '瘟疫抗',   en: 'BlightRes', pct: true  },
    res_burn:        { zh: '灼烧抗',   en: 'BurnRes',   pct: true  },
    res_stun:        { zh: '眩晕抗',   en: 'StunRes',   pct: true  },
    res_debuff:      { zh: '减益抗',   en: 'DebuffRes', pct: true  },
    res_move:        { zh: '位移抗',   en: 'MoveRes',   pct: true  },
    skillHaste:      { zh: '技能急速', en: 'Haste',     pct: true  },
    armorPen:        { zh: '穿甲',     en: 'ArmorPen',  pct: true  },
    critDmgPct:      { zh: '暴伤',     en: 'CritDMG',   pct: true  },
    procRate:        { zh: '触发率',   en: 'Proc',      pct: true  },
    dotDmgPct:       { zh: '持续伤',   en: 'DoT',       pct: true  },
    debuffChance:    { zh: '减益率',   en: 'Debuff',    pct: true  },
    stunChance:      { zh: '眩晕率',   en: 'Stun',      pct: true  },
    bleedChance:     { zh: '流血率',   en: 'Bleed',     pct: true  },
    blightChance:    { zh: '瘟疫率',   en: 'Blight',    pct: true  },
    burnChance:      { zh: '灼烧率',   en: 'Burn',      pct: true  },
    dmgMin:          { zh: '最小攻',   en: 'MinDMG',    pct: false },
    dmgMax:          { zh: '最大攻',   en: 'MaxDMG',    pct: false },
    stressHealPct:   { zh: '减压',     en: 'DeStress',  pct: true  },
    scoutChance:     { zh: '侦查率',   en: 'Scout',     pct: true  },
    trapDisarm:      { zh: '拆陷',     en: 'Trap',      pct: true  },
    critDmg:         { zh: '爆伤',     en: 'CritDMG',   pct: true  },
    statusPotency:   { zh: '异常效能', en: 'Potency',   pct: true  },
    executeBonus:    { zh: '斩杀',     en: 'Execute',   pct: true  },
    bonusVsMarked:   { zh: '标记增伤', en: 'vsMarked',  pct: true  },
    armorPierce:     { zh: '破甲穿透', en: 'Pierce',    pct: false },
    stressTakenPct:  { zh: '承压',     en: 'StressTkn', pct: true,  negWhenPos: true },
    critTakenPct:    { zh: '受暴增伤', en: 'CritTkn',   pct: true,  negWhenPos: true },
    rxSelfStress:    { zh: '反应自压', en: 'RxStress',  pct: false, negWhenPos: true },
    actSelfHpPct:    { zh: '行动自损', en: 'ActSelfHP', pct: true,  negWhenPos: true },
    effectDurBonus:  { zh: '效果回合', en: 'EffDur',    pct: false },
    effectStackBonus:{ zh: '效果叠层', en: 'Stacks',    pct: false },
    onHitElem:       { zh: '命中附魔', en: 'Imbue',     pct: false },
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function formatStatChipsRich(statsObj, isEn) {
    if (!statsObj || typeof statsObj !== 'object') return [];
    const out = [];
    const keys = Object.keys(statsObj);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = Number(statsObj[k]);
      if (!Number.isFinite(v) || v === 0) continue;
      const m = STAT_META[k];
      const lbl = m ? (isEn ? m.en : m.zh) : k;
      const isNeg = (m && m.negWhenPos) ? (v > 0) : (v < 0);
      const dispNum = (k === 'lifesteal' && Math.abs(v) < 1) ? Math.round(v * 100) : v;
      const sign = dispNum > 0 ? '+' : '';
      const unit = ((m && m.pct) || (k === 'lifesteal' && Math.abs(v) < 1)) ? '%' : '';
      out.push({ text: `${lbl} ${sign}${dispNum}${unit}`, isNeg });
    }
    out.sort((a, b) => Number(a.isNeg) - Number(b.isNeg));
    return out;
  }

  function formatStatChips(statsObj, isEn) {
    return formatStatChipsRich(statsObj, isEn).map(x => x.text);
  }

  function computeHaulSummary(exp, eqById) {
    const safeExp = exp || {};
    const items = Array.isArray(safeExp.lootItems) ? safeExp.lootItems : [];
    const counts = { mythic: 0, legendary: 0, epic: 0, rare: 0, uncommon: 0, common: 0 };
    let estItemGold = 0;
    const resolved = [];
    for (let i = 0; i < items.length; i++) {
      const id = items[i];
      const it = (eqById && eqById[id]) ? eqById[id] : null;
      const r = (it && it.rarity && counts[it.rarity] !== undefined) ? it.rarity : 'common';
      counts[r]++;
      const meta = RARITY_META[r] || RARITY_META.common;
      const val = (it && Number.isFinite(it.sellGold)) ? it.sellGold : meta.val;
      estItemGold += val;
      resolved.push({ id, it, rarity: r, meta, val, idx: i });
    }
    const rooms = (safeExp.map && Array.isArray(safeExp.map.rooms))
      ? safeExp.map.rooms
      : (Array.isArray(safeExp.rooms) ? safeExp.rooms : []);
    const visitedRooms = rooms.filter(r => r && r.visited).length;
    const totalRooms = rooms.length || 12;
    const gold = Number(safeExp.lootGold || 0);
    const ore = Number(safeExp.lootOre || 0);
    const heirlooms = Number(safeExp.lootHeirlooms || safeExp.pendingHeirlooms || 0);
    return {
      gold,
      ore,
      heirlooms,
      itemCount: items.length,
      estItemGold,
      totalEstGold: gold + estItemGold,
      counts,
      resolved,
      floor: Number(safeExp.floor || 1),
      visitedRooms,
      totalRooms,
    };
  }

  function findEquippedOwner(itemId, partyHeroes) {
    if (!itemId || !Array.isArray(partyHeroes)) return null;
    for (let i = 0; i < partyHeroes.length; i++) {
      const h = partyHeroes[i];
      if (!h || !h.equipment) continue;
      const slots = Object.keys(h.equipment);
      for (let j = 0; j < slots.length; j++) {
        if (h.equipment[slots[j]] === itemId) {
          return { hero: h, slotId: slots[j] };
        }
      }
    }
    return null;
  }

  function renderLootPaneHtml(exp, eqById, isEn, opts) {
    const s = computeHaulSummary(exp, eqById);
    const o = opts || {};
    const partyHeroes = Array.isArray(o.partyHeroes) ? o.partyHeroes : [];
    const inCombat = Boolean(o.inCombat);
    const vault = Array.isArray(o.vault) ? o.vault : [];
    const liveGold = Number.isFinite(o.liveGold) ? o.liveGold : null;
    const canEquipFn = typeof o.canEquipFn === 'function' ? o.canEquipFn : null;
    const setsById = o.setsById || {};

    const breakdownBadges = RARITY_ORDER
      .filter(r => s.counts[r] > 0)
      .map(r => {
        const m = RARITY_META[r];
        return `<span class="dd-loot-chip" style="border-color:${m.color};background:${m.bg};color:${m.color};">${isEn ? m.en : m.zh} ×${s.counts[r]}</span>`;
      }).join('');

    const liveCredTag = isEn ? 'Live Credited' : '已实时入账';
    const liveBalPill = liveGold !== null
      ? `<span class="dd-loot-pill dd-loot-bal">💰 ${isEn ? 'Bal' : '余额'} ${liveGold}G</span>`
      : '';

    const summaryCard = `
      <div class="dd-loot-summary-card" id="ddLootSummaryCard" role="region" aria-label="${esc(isEn ? 'Expedition loot summary' : '本次远征战利品摘要')}">
        <div class="dd-loot-summary-row">
          <span class="dd-loot-pill dd-loot-gold">🪙 +${s.gold}G <em class="dd-loot-live-tag">${liveCredTag}</em></span>
          ${liveBalPill}
          <span class="dd-loot-pill dd-loot-items">📦 ${isEn ? `${s.itemCount} Gear` : `装备 ${s.itemCount} 件`}</span>
          <span class="dd-loot-pill dd-loot-est">💰 ${isEn ? `Haul ≈ ${s.totalEstGold}G` : `总估值 ≈ ${s.totalEstGold}G`}</span>
        </div>
        <div class="dd-loot-summary-row dd-loot-summary-sub">
          ${s.ore > 0 ? `<span class="dd-loot-pill">⚒️ +${s.ore}</span>` : ''}
          ${s.heirlooms > 0 ? `<span class="dd-loot-pill">🏛️ +${s.heirlooms}</span>` : ''}
          <span class="dd-loot-pill">🗺️ ${isEn ? `F${s.floor} · ${s.visitedRooms}/${s.totalRooms} Rooms` : `第${s.floor}层 · ${s.visitedRooms}/${s.totalRooms}房`}</span>
        </div>
        ${breakdownBadges ? `<div class="dd-loot-rarity-bar">${breakdownBadges}</div>` : ''}
      </div>
    `;

    if (s.resolved.length === 0) {
      return summaryCard + `<div class="dd-loot-empty">${isEn ? 'No gear looted yet — defeats, chests, and curios credit Gold & Gear in real time.' : '尚未拾取装备——战斗掉落、宝箱与奇物的金币和装备都会实时入账，可随时穿戴或消费。'}</div>`;
    }

    const sorted = s.resolved.slice().sort((a, b) => {
      const ra = RARITY_ORDER.indexOf(a.rarity);
      const rb = RARITY_ORDER.indexOf(b.rarity);
      if (ra !== rb) return ra - rb;
      return b.idx - a.idx;
    });

    const listHtml = sorted.map((entry, rowIdx) => {
      const it = entry.it;
      const name = it ? (isEn ? (it.en_name || it.enName || it.nameEn || it.id) : (it.name || it.id)) : entry.id;
      const slotInfo = it && it.slot ? (SLOT_LABEL[it.slot] || { zh: it.slotZh || it.slot, en: it.slot }) : null;
      const slotTxt = slotInfo ? (isEn ? slotInfo.en : slotInfo.zh) : '';
      const statChips = it ? formatStatChipsRich(it.stats, isEn) : [];
      const statsLine = statChips.length
        ? statChips.map(st => `<span class="dd-loot-stat-chip ${st.isNeg ? 'dd-loot-stat-neg' : 'dd-loot-stat-pos'}">${esc(st.text)}</span>`).join('')
        : `<span class="dd-loot-stat-chip dd-loot-stat-muted">${isEn ? 'Utility Relic' : '特殊圣物'}</span>`;

      // Extra sub-line: set / infusedSet / uniqueMech / implicit / heroRestrict
      const subParts = [];
      const setId = it && (it.infusedSetId || it.setId);
      const setObj = setId && setsById[setId] ? setsById[setId] : null;
      const setLabel = setObj
        ? (isEn ? (setObj.en_name || setObj.nameEn || setObj.zh_name || setObj.name) : (setObj.zh_name || setObj.name))
        : (it && (isEn ? (it.setEn || it.setZh) : it.setZh));
      if (setLabel) subParts.push(`<span class="dd-loot-sub-tag dd-loot-sub-set">★ ${isEn ? 'Set' : '套装'}: ${esc(setLabel)}</span>`);
      const mechTxt = it && (isEn ? (it.mechEn || it.uniqueMechEn || it.traitEn || '') : (it.mechZh || it.uniqueMech || it.traitZh));
      if (mechTxt) subParts.push(`<span class="dd-loot-sub-tag dd-loot-sub-mech">⚡ ${esc(mechTxt)}</span>`);
      const impTxt = it && (isEn ? (it.implicitEn || it.affixEn || '') : (it.implicitZh || it.affixZh));
      if (impTxt) subParts.push(`<span class="dd-loot-sub-tag dd-loot-sub-imp">◈ ${esc(impTxt)}</span>`);
      const restrictTxt = it && (isEn ? (it.heroRestrict || it.heroRestrictZh) : (it.heroRestrictZh || it.heroRestrict));
      if (restrictTxt) subParts.push(`<span class="dd-loot-sub-tag dd-loot-sub-res">🔒 ${isEn ? 'Only' : '专属'}: ${esc(restrictTxt)}</span>`);
      let deltaLineHtml = '';
      if (it && !findEquippedOwner(entry.id, partyHeroes) && partyHeroes.length > 0 && global.DDGearCompareDelta && typeof global.DDGearCompareDelta.compareItemsWithSet === 'function') {
        const refHero = partyHeroes.find(h => h && (!it.heroRestrict || it.heroRestrict === h.id)) || partyHeroes[0];
        if (refHero && it.slot) {
          const cmp = global.DDGearCompareDelta.compareItemsWithSet(it, refHero, it.slot, o.eqById || global.DD_EQUIP_BY_ID, setsById, isEn);
          if (cmp && ((cmp.deltas && cmp.deltas.length) || cmp.setDeltaHtml)) {
            const hNm = isEn ? (refHero.en_name || refHero.name || refHero.id) : (refHero.zh_name || refHero.name || refHero.id);
            const dChips = (cmp.deltas || []).map(d => `<span class="dd-loot-delta-chip ${d.cls === 'is-up' ? 'is-up' : 'is-down'}">${esc(d.text)}</span>`).join('');
            deltaLineHtml = `<div class="dd-loot-delta-row"><span class="dd-loot-delta-who">${isEn ? 'vs ' : '对比 '}${esc(hNm)}:</span>${dChips}${cmp.setDeltaHtml ? `<span class="dd-loot-delta-set">${cmp.setDeltaHtml}</span>` : ''}</div>`;
          }
        }
      }

      const owner = findEquippedOwner(entry.id, partyHeroes);
      const inVault = vault.indexOf(entry.id) >= 0;
      const ownerHeroName = owner
        ? (isEn ? (owner.hero.en_name || owner.hero.name || owner.hero.id) : (owner.hero.zh_name || owner.hero.name || owner.hero.id))
        : '';

      let actionBtnHtml = '';
      if (owner) {
        actionBtnHtml = `<span class="dd-loot-equipped-tag" title="${esc(ownerHeroName)}">✅ ${isEn ? 'Equipped' : '已装备'} · ${esc(ownerHeroName)}</span>`;
      } else if (inVault && partyHeroes.length > 0) {
        const cls = inCombat ? 'dd-loot-equip-btn dd-loot-equip-locked' : 'dd-loot-equip-btn';
        const lbl = isEn ? 'Equip' : '穿戴';
        const eqAria = isEn ? ('Equip ' + name) : ('穿戴 ' + name);
        actionBtnHtml = `<button type="button" class="${cls}" aria-label="${esc(eqAria)}" data-loot-equip-toggle="${rowIdx}" data-loot-item-id="${esc(entry.id)}" data-loot-in-combat="${inCombat ? '1' : '0'}">🛡️ ${lbl}</button>`;
      }

      // Build inline 4-hero quick-equip picker
      let heroPickerHtml = '';
      if (!owner && inVault && partyHeroes.length > 0 && it) {
        const heroBtns = partyHeroes.map(h => {
          const hName = isEn ? (h.en_name || h.name || h.id) : (h.zh_name || h.name || h.id);
          const compat = !canEquipFn || canEquipFn(it, it.slot, h.id);
          const curId = h.equipment ? h.equipment[it.slot] : null;
          const curIt = curId && eqById ? eqById[curId] : null;
          const curLbl = curIt ? (isEn ? (curIt.en_name || curIt.name) : curIt.name) : (isEn ? 'Empty' : '空槽');
          return `<button type="button" class="dd-loot-hero-pick-btn${compat ? '' : ' disabled'}" ${compat ? '' : 'disabled'} data-loot-equip-hero="${esc(h.uid)}" data-loot-equip-item="${esc(entry.id)}"><b>${esc(hName)}</b><small>${esc(curLbl)}</small></button>`;
        }).join('');
        const pickerAria = isEn ? ('Choose hero to equip ' + name) : ('选择穿戴英雄：' + name);
        heroPickerHtml = `<div class="dd-loot-hero-picker" role="group" aria-label="${esc(pickerAria)}" data-loot-picker-for="${rowIdx}">${heroBtns}</div>`;
      }

      // Expandable detail drawer
      const srcLine = it && (isEn ? (it.bossEn || '') : it.bossZh)
        ? (isEn ? `Drop: ${it.bossEn || (isEn ? (it.bossEn || '') : it.bossZh)}` : `掉落来源：${(isEn ? (it.bossEn || '') : it.bossZh)}`)
        : (it && it.regionZh ? (isEn ? `Region: ${it.regionEn || it.regionZh}` : `出产区域：${it.regionZh}`) : '');
      const setDetail = setObj
        ? (isEn
            ? [setObj.bonus2En || setObj.b2En, setObj.bonus4En || setObj.b4En].filter(Boolean).join(' · ')
            : [setObj.bonus2Zh || setObj.b2Zh, setObj.bonus4Zh || setObj.b4Zh].filter(Boolean).join(' · '))
        : '';
      const detailHtml = `
        <div class="dd-loot-detail" data-loot-detail-for="${rowIdx}">
          ${srcLine ? `<div>📍 ${esc(srcLine)}</div>` : ''}
          ${setDetail ? `<div>★ ${esc(setDetail)}</div>` : ''}
          <div>💰 ${isEn ? `Est. Value: ≈${entry.val}G · Real-time in Vault` : `参考估值：≈${entry.val}G · 已实时进入仓库，脱战可随时穿戴`}</div>
        </div>
      `;

      return `
        <div class="dd-loot-card" style="border-left-color:${entry.meta.color};" data-loot-card="${rowIdx}">
          <div class="dd-loot-card-head" data-loot-expand="${rowIdx}">
            <span class="dd-loot-rtag" style="color:${entry.meta.color};background:${entry.meta.bg};">${isEn ? entry.meta.en : entry.meta.zh}</span>
            ${slotTxt ? `<span class="dd-loot-slot-badge">${esc(slotTxt)}</span>` : ''}
            <span class="dd-loot-name" title="${esc(name)}">${esc(name)}</span>
            <span class="dd-loot-val">≈${entry.val}G</span>
          </div>
          <div class="dd-loot-stats-row" data-loot-expand="${rowIdx}">
            <div class="dd-loot-stats-chips">${statsLine}</div>
            ${actionBtnHtml ? `<div class="dd-loot-card-act">${actionBtnHtml}</div>` : ''}
          </div>
          ${deltaLineHtml}
          ${subParts.length ? `<div class="dd-loot-sub-row" data-loot-expand="${rowIdx}">${subParts.join('')}</div>` : ''}
          ${heroPickerHtml}
          ${detailHtml}
        </div>
      `;
    }).join('');

    return `${summaryCard}<div class="dd-loot-list" role="list" aria-label="${esc(isEn ? 'Looted gear list' : '已拾取装备列表')}">${listHtml}</div>`;
  }

  function syncLootTabBadge(exp, isEn) {
    const btn = document.querySelector('#cSubTabBar .c-subtab[data-ctab="loot"]');
    if (!btn) return;
    const n = (exp && Array.isArray(exp.lootItems)) ? exp.lootItems.length : 0;
    const base = isEn ? '🎁 Loot' : '🎁 战利品';
    btn.textContent = n > 0 ? `${base} (${n})` : base;
    btn.setAttribute('aria-label', isEn ? (n > 0 ? `Expedition loot (${n} items)` : 'Expedition loot') : (n > 0 ? `远征战利品（${n}件）` : '远征战利品'));
  }

  global.DDDungeonLootSummary = {
    computeHaulSummary,
    renderLootPaneHtml,
    syncLootTabBadge,
    formatStatChips,
    RARITY_META,
  };
})(typeof window !== 'undefined' ? window : globalThis);
