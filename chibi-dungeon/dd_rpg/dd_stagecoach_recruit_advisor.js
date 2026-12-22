/* Overload Chibi-Dungeon — M5_R70 Stagecoach Recruit Advisor
 * Pure-data recruit fit scoring against real DD_HEROES/DD_REACTIONS + ownership/role/synergy chips + live filter bar.
 */
(function (root) {
  'use strict';

  const STYLE_ID = 'dd-m5-r70-stagecoach-advisor-style';
  let activeFilter = 'all'; // 'all' | 'unowned' | 'gap'

  const ELEM_META = {
    burn: { icon: '🔥', zh: '灼烧', en: 'Burn' },
    freeze: { icon: '❄️', zh: '霜冻', en: 'Freeze' },
    shock: { icon: '⚡', zh: '感电', en: 'Shock' },
    poison: { icon: '☠️', zh: '剧毒', en: 'Poison' },
    bleed: { icon: '🩸', zh: '流血', en: 'Bleed' },
    sunder: { icon: '🛡️', zh: '破甲', en: 'Sunder' },
    void: { icon: '🌌', zh: '虚空', en: 'Void' },
    curse: { icon: '🕯️', zh: '诅咒', en: 'Curse' },
    radiant: { icon: '✨', zh: '圣辉', en: 'Radiant' },
    tide: { icon: '🌊', zh: '潮涌', en: 'Tide' },
    fire: { icon: '🔥', zh: '火', en: 'Fire' },
    water: { icon: '💧', zh: '水', en: 'Water' },
    ice: { icon: '❄️', zh: '冰', en: 'Ice' },
    lightning: { icon: '⚡', zh: '雷', en: 'Bolt' },
    wind: { icon: '🌪️', zh: '风', en: 'Wind' },
    phys: { icon: '⚔️', zh: '物理', en: 'Phys' }
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
      body.dd-m5r37-onboarding #ddStagecoachAdvisorBar {
        display: none !important;
      }
      @media (max-width: 960px) and (max-height: 500px) { #ddStagecoachAdvisorBar, .dd-coach-fit-strip { display: none !important; } }
      @media (max-width: 420px) { .dd-coach-fit-strip { display: none !important; } }
      .dd-coach-advisor-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin: 8px 0 10px;
        padding: 9px 11px;
        border-radius: 10px;
        background: rgba(24, 19, 36, 0.92);
        border: 1px solid rgba(255, 214, 112, 0.34);
        box-sizing: border-box;
        max-width: 100%;
      }
      .dd-coach-adv-summary {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: #f4ead6;
        min-width: 0;
        flex: 1 1 200px;
      }
      .dd-coach-adv-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        background: rgba(255, 255, 255, 0.08);
        color: #efe2c6;
        white-space: nowrap;
      }
      .dd-coach-adv-pill.is-top {
        background: rgba(255, 206, 86, 0.18);
        border: 1px solid rgba(255, 206, 86, 0.48);
        color: #ffe28a;
        white-space: normal;
      }
      .dd-coach-adv-filters {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .dd-coach-filter-btn {
        min-height: 44px;
        padding: 6px 10px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.18);
        background: rgba(34, 28, 48, 0.92);
        color: #dfd3bd;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .dd-coach-filter-btn.is-active {
        background: rgba(255, 205, 86, 0.22);
        border-color: rgba(255, 205, 86, 0.72);
        color: #fff0ba;
      }
      .story-card.is-coach-top-pick {
        border-color: rgba(255, 208, 92, 0.78) !important;
        box-shadow: 0 0 0 1px rgba(255, 208, 92, 0.35), 0 6px 16px rgba(0, 0, 0, 0.32);
      }
      .dd-coach-fit-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin: 6px 0 4px;
      }
      .dd-coach-chip {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 7px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 700;
        line-height: 1.35;
        background: rgba(255, 255, 255, 0.08);
        color: #e6dbc5;
      }
      .dd-coach-chip.is-new {
        background: rgba(74, 222, 128, 0.18);
        border: 1px solid rgba(74, 222, 128, 0.45);
        color: #a7f3c0;
      }
      .dd-coach-chip.is-owned {
        background: rgba(148, 163, 184, 0.16);
        color: #cbd5e1;
      }
      .dd-coach-chip.is-top-badge {
        background: rgba(255, 204, 77, 0.24);
        border: 1px solid rgba(255, 204, 77, 0.6);
        color: #ffe38d;
      }
      .dd-coach-chip.is-gap {
        background: rgba(125, 211, 252, 0.18);
        border: 1px solid rgba(125, 211, 252, 0.45);
        color: #bae6fd;
      }
      .dd-coach-chip.is-syn {
        background: rgba(192, 132, 252, 0.2);
        border: 1px solid rgba(192, 132, 252, 0.45);
        color: #e9d5ff;
      }
    `;
    document.head.appendChild(st);
  }

  function getHeroElements(hero) {
    const out = [];
    const seen = new Set();
    const pushEl = function (el) {
      if (el && el !== 'phys' && !seen.has(el)) {
        seen.add(el);
        out.push(el);
      }
    };
    if (hero && hero.element) pushEl(hero.element);
    if (hero && hero.elem) pushEl(hero.elem);
    const skills = Array.isArray(hero && hero.skills) ? hero.skills : [];
    for (let i = 0; i < skills.length; i++) {
      const sk = skills[i] || {};
      if (sk.element) pushEl(sk.element);
      if (sk.elem) pushEl(sk.elem);
      const effs = Array.isArray(sk.effects) ? sk.effects : [];
      for (let j = 0; j < effs.length; j++) {
        if (effs[j] && effs[j].element) pushEl(effs[j].element);
      }
    }
    return out;
  }

  function inferHeroRoleAndRanks(hero) {
    const skills = Array.isArray(hero && hero.skills) ? hero.skills : [];
    let hasHeal = false;
    let hasStressHeal = false;
    let hasGuard = false;
    let frontVotes = 0;
    let backVotes = 0;

    for (let i = 0; i < skills.length; i++) {
      const sk = skills[i] || {};
      const effs = Array.isArray(sk.effects) ? sk.effects : [];
      const text = (sk.name || '') + (sk.desc || '');
      if (sk.heal || sk.healPct || sk.type === 'heal' || effs.some(function (e) { return e && /heal|regen|lifesteal/i.test(e.type || ''); }) || /治|疗|愈|回血|heal/i.test(text)) {
        hasHeal = true;
      }
      if (sk.stressHeal || sk.stressDown || effs.some(function (e) { return e && /stress.*heal|calm|inspire/i.test(e.type || ''); }) || /减压|鼓舞|安抚|纾解|stress/i.test(text)) {
        hasStressHeal = true;
      }
      if (sk.guard || sk.taunt || sk.shield || effs.some(function (e) { return e && /guard|taunt|shield|prot|block/i.test(e.type || ''); }) || /护盾|援护|嘲讽|防御|守护|guard|taunt/i.test(text)) {
        hasGuard = true;
      }
      const ranks = Array.isArray(sk.fromRanks) ? sk.fromRanks : [];
      for (let r = 0; r < ranks.length; r++) {
        if (ranks[r] <= 2) frontVotes++;
        else backVotes++;
      }
    }

    const classStr = String((hero && hero.classZh) || '');
    if (/治疗|奶|圣职|医/i.test(classStr)) hasHeal = true;
    if (/减压|吟游|安抚/i.test(classStr)) hasStressHeal = true;
    if (/前排|防御|坦克|盾/i.test(classStr)) hasGuard = true;

    const maxHp = Number(hero && hero.stats && hero.stats.maxHp) || 0;
    let role = 'dps';
    let roleZh = '⚔️ 输出';
    let roleEn = '⚔️ DPS';
    if (hasHeal) {
      role = 'healer';
      roleZh = '💚 治疗';
      roleEn = '💚 Healer';
    } else if (hasStressHeal) {
      role = 'stress';
      roleZh = '🕯️ 减压';
      roleEn = '🕯️ Stress';
    } else if (hasGuard || (frontVotes > backVotes && maxHp >= 44)) {
      role = 'tank';
      roleZh = '🛡️ 前排';
      roleEn = '🛡️ Front';
    }

    let prefLine = 'flex';
    let rankLabelZh = '1-4位';
    let rankLabelEn = 'R1-4';
    const prefRanks = Array.isArray(hero && hero.prefRanks) && hero.prefRanks.length ? hero.prefRanks : null;
    if (prefRanks) {
      const minR = Math.min.apply(null, prefRanks);
      const maxR = Math.max.apply(null, prefRanks);
      if (maxR <= 2) {
        prefLine = 'front';
        rankLabelZh = minR + '-' + maxR + '前排';
        rankLabelEn = 'R' + minR + '-' + maxR + ' Front';
      } else if (minR >= 3) {
        prefLine = 'back';
        rankLabelZh = minR + '-' + maxR + '后排';
        rankLabelEn = 'R' + minR + '-' + maxR + ' Back';
      } else {
        prefLine = 'flex';
        rankLabelZh = minR + '-' + maxR + '位';
        rankLabelEn = 'R' + minR + '-' + maxR;
      }
    } else if (frontVotes >= backVotes + 2) {
      prefLine = 'front';
      rankLabelZh = '1-2前排';
      rankLabelEn = 'R1-2 Front';
    } else if (backVotes >= frontVotes + 2) {
      prefLine = 'back';
      rankLabelZh = '3-4后排';
      rankLabelEn = 'R3-4 Back';
    }

    const elements = getHeroElements(hero);
    return {
      role,
      roleZh,
      roleEn,
      hasHeal,
      hasStressHeal,
      hasGuard,
      prefLine,
      rankLabelZh,
      rankLabelEn,
      elements,
      elem: elements[0] || 'phys'
    };
  }

  function countNewReactions(candidateElems, partyElems, reactionsList) {
    const cElems = Array.isArray(candidateElems) ? candidateElems : [];
    const pSet = new Set(Array.isArray(partyElems) ? partyElems : []);
    const novelElems = cElems.filter(function (e) { return e && e !== 'phys' && !pSet.has(e); });
    if (novelElems.length === 0 || pSet.size === 0) return 0;

    const tbl = reactionsList || (typeof root !== 'undefined' && root.DD_REACTIONS) || null;
    if (Array.isArray(tbl)) {
      const unlocked = new Set();
      for (let i = 0; i < tbl.length; i++) {
        const rx = tbl[i];
        const req = Array.isArray(rx && rx.req) ? rx.req : [];
        if (req.length !== 2) continue;
        const a = req[0], b = req[1];
        const alreadyHave = pSet.has(a) && pSet.has(b);
        if (alreadyHave) continue;
        const combinedHasA = pSet.has(a) || novelElems.includes(a);
        const combinedHasB = pSet.has(b) || novelElems.includes(b);
        if (combinedHasA && combinedHasB) {
          unlocked.add(rx.id || (a + '+' + b));
        }
      }
      return unlocked.size;
    }

    // Fallback when DD_REACTIONS not loaded in unit tests
    return novelElems.length * pSet.size;
  }

  function computeSquadGapProfile(G) {
    const roster = Array.isArray(G && G.roster) ? G.roster : [];
    const partyUids = Array.isArray(G && G.partyUids) ? G.partyUids : [];
    const ownedById = {};
    for (let i = 0; i < roster.length; i++) {
      const id = roster[i] && roster[i].id;
      if (id) ownedById[id] = (ownedById[id] || 0) + 1;
    }

    const party = partyUids
      .map(function (uid) { return roster.find(function (h) { return h && h.uid === uid; }); })
      .filter(Boolean);

    let hasHealer = false;
    let hasStress = false;
    let hasFront = false;
    const partyElems = new Set();

    for (let i = 0; i < party.length; i++) {
      const info = inferHeroRoleAndRanks(party[i]);
      if (info.hasHeal) hasHealer = true;
      if (info.hasStressHeal) hasStress = true;
      if (info.role === 'tank' || info.prefLine === 'front') hasFront = true;
      for (let j = 0; j < info.elements.length; j++) {
        partyElems.add(info.elements[j]);
      }
    }

    return {
      ownedById,
      uniqueOwnedCount: Object.keys(ownedById).length,
      partySize: party.length,
      partyElems: Array.from(partyElems),
      needHealer: !hasHealer,
      needStress: !hasStress,
      needFrontline: !hasFront
    };
  }

  function evaluateCoachCandidate(hero, G, opts) {
    const profile = (opts && opts.profile) || computeSquadGapProfile(G);
    const info = inferHeroRoleAndRanks(hero);
    const ownedCount = (hero && hero.id && profile.ownedById[hero.id]) || 0;
    const isUnowned = ownedCount === 0;

    const reactionsList = (opts && opts.reactionsList) || (typeof root !== 'undefined' && root.DD_REACTIONS) || null;
    const newReactionCount = countNewReactions(info.elements, profile.partyElems, reactionsList);

    const gapTagsZh = [];
    const gapTagsEn = [];
    if (profile.needHealer && info.hasHeal) {
      gapTagsZh.push('补治疗');
      gapTagsEn.push('Fills Heal');
    }
    if (profile.needStress && info.hasStressHeal) {
      gapTagsZh.push('补减压');
      gapTagsEn.push('Fills Stress');
    }
    if (profile.needFrontline && (info.role === 'tank' || info.prefLine === 'front')) {
      gapTagsZh.push('补前排');
      gapTagsEn.push('Fills Front');
    }

    const fillsGap = gapTagsZh.length > 0 || newReactionCount > 0;
    let score = 0;
    if (isUnowned) score += 40;
    score += gapTagsZh.length * 25;
    score += Math.min(30, newReactionCount * 8);
    score += Math.min(15, Math.round((Number(hero && hero.stats && hero.stats.spd) || 0) * 1.2));

    const reasonsZh = [];
    const reasonsEn = [];
    if (isUnowned) {
      reasonsZh.push('未拥有');
      reasonsEn.push('New Hero');
    }
    for (let i = 0; i < gapTagsZh.length; i++) {
      reasonsZh.push(gapTagsZh[i]);
      reasonsEn.push(gapTagsEn[i]);
    }
    if (newReactionCount > 0) {
      reasonsZh.push('+' + newReactionCount + '反应');
      reasonsEn.push('+' + newReactionCount + ' Rx');
    }
    if (reasonsZh.length === 0) {
      reasonsZh.push(info.roleZh.replace(/^\S+\s*/, ''));
      reasonsEn.push(info.roleEn.replace(/^\S+\s*/, ''));
    }

    return {
      heroId: hero && hero.id,
      zhName: (hero && hero.zh_name) || '',
      enName: (hero && (hero.en_name || hero.zh_name)) || '',
      ownedCount,
      isUnowned,
      info,
      newReactionCount,
      gapTagsZh,
      gapTagsEn,
      fillsGap,
      score,
      reasonsZh,
      reasonsEn
    };
  }

  function rankStagecoachCandidates(G, opts) {
    const coach = Array.isArray(G && G.stagecoach) ? G.stagecoach : [];
    const profile = computeSquadGapProfile(G);
    const items = coach.map(function (h, idx) {
      const ev = evaluateCoachCandidate(h, G, Object.assign({ profile }, opts || {}));
      ev.idx = idx;
      return ev;
    });

    let bestIdx = -1;
    let bestScore = -1;
    let unownedCount = 0;
    let gapFillCount = 0;
    for (let i = 0; i < items.length; i++) {
      if (items[i].isUnowned) unownedCount++;
      if (items[i].fillsGap) gapFillCount++;
      if (items[i].score > bestScore) {
        bestScore = items[i].score;
        bestIdx = i;
      }
    }

    return {
      profile,
      items,
      bestIdx,
      bestItem: bestIdx >= 0 ? items[bestIdx] : null,
      total: items.length,
      unownedCount,
      gapFillCount
    };
  }

  function applyFilterToGrid(gridEl, ranked) {
    if (!gridEl) return;
    const cards = gridEl.querySelectorAll('.story-card');
    cards.forEach(function (card, idx) {
      const ev = ranked.items[idx];
      if (!ev) return;
      let visible = true;
      if (activeFilter === 'unowned') visible = ev.isUnowned;
      else if (activeFilter === 'gap') visible = ev.fillsGap;
      card.style.display = visible ? '' : 'none';
    });
  }

  function enhanceStagecoach(gridEl, G, opts) {
    if (typeof document === 'undefined' || !gridEl || !G) return null;
    injectStyles();

    const isEn = Boolean(opts && opts.isEn);
    const ranked = rankStagecoachCandidates(G, opts);

    if (activeFilter === 'unowned' && ranked.unownedCount === 0) activeFilter = 'all';
    if (activeFilter === 'gap' && ranked.gapFillCount === 0) activeFilter = 'all';

    let bar = document.getElementById('ddStagecoachAdvisorBar');
    if (ranked.total === 0) {
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
      return ranked;
    }

    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddStagecoachAdvisorBar';
      bar.className = 'dd-coach-advisor-bar';
      bar.setAttribute('role', 'region');
      gridEl.parentNode.insertBefore(bar, gridEl);
    }
    bar.setAttribute('aria-label', isEn ? 'Stagecoach recruit advisor' : '驿站招募建议条');

    const totalPool = (typeof root !== 'undefined' && Array.isArray(root.DD_HEROES) && root.DD_HEROES.length) || 15;
    const hireCost = Number(opts && opts.hireCost) || 0;
    const isEmergencyFree = Boolean(opts && opts.isEmergencyFree);
    const costText = isEmergencyFree
      ? (isEn ? '🆓 Emergency Free' : '🆓 应急免费')
      : (isEn ? ('🪙 ' + hireCost + 'G') : ('🪙 招募费 ' + hireCost + 'G'));

    const top = ranked.bestItem;
    const topText = top
      ? (isEn
        ? ('⭐ Top Pick: ' + esc(top.enName) + ' · ' + esc(top.reasonsEn.slice(0, 3).join(' / ')))
        : ('⭐ 推荐招募：' + esc(top.zhName) + ' · ' + esc(top.reasonsZh.slice(0, 3).join(' / '))))
      : '';

    const filters = [
      { id: 'all', label: isEn ? ('All (' + ranked.total + ')') : ('全部 (' + ranked.total + ')') },
      { id: 'unowned', label: isEn ? ('✨ New (' + ranked.unownedCount + ')') : ('✨ 未拥有 (' + ranked.unownedCount + ')') },
      { id: 'gap', label: isEn ? ('🎯 Synergy (' + ranked.gapFillCount + ')') : ('🎯 补缺口 (' + ranked.gapFillCount + ')') }
    ];

    bar.innerHTML =
      '<div class="dd-coach-adv-summary">' +
        '<span class="dd-coach-adv-pill">' +
          (isEn ? ('Roster ' + ranked.profile.uniqueOwnedCount + '/' + totalPool) : ('图鉴收集 ' + ranked.profile.uniqueOwnedCount + '/' + totalPool)) +
        '</span>' +
        '<span class="dd-coach-adv-pill">' + costText + '</span>' +
        (topText ? '<span class="dd-coach-adv-pill is-top">' + topText + '</span>' : '') +
      '</div>' +
      '<div class="dd-coach-adv-filters" role="group" aria-label="' + (isEn ? 'Recruit filter' : '招募筛选') + '">' +
        filters.map(function (f) {
          const on = activeFilter === f.id;
          return '<button type="button" class="dd-coach-filter-btn' + (on ? ' is-active' : '') + '" data-coach-filter="' + f.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + f.label + '</button>';
        }).join('') +
      '</div>';

    bar.querySelectorAll('[data-coach-filter]').forEach(function (btn) {
      btn.onclick = function () {
        try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.65 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        activeFilter = btn.dataset.coachFilter || 'all';
        bar.querySelectorAll('[data-coach-filter]').forEach(function (b) {
          const isAct = b.dataset.coachFilter === activeFilter;
          b.classList.toggle('is-active', isAct);
          b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
        });
        applyFilterToGrid(gridEl, ranked);
      };
    });

    const cards = gridEl.querySelectorAll('.story-card');
    cards.forEach(function (card, idx) {
      const ev = ranked.items[idx];
      if (!ev) return;
      card.dataset.coachUnowned = ev.isUnowned ? '1' : '0';
      card.dataset.coachGap = ev.fillsGap ? '1' : '0';
      const isTop = idx === ranked.bestIdx;
      card.classList.toggle('is-coach-top-pick', isTop);

      const oldStrip = card.querySelector('.dd-coach-fit-strip');
      if (oldStrip) oldStrip.remove();

      const em = ELEM_META[ev.info.elem] || ELEM_META.phys;
      const chips = [];
      if (isTop) {
        chips.push('<span class="dd-coach-chip is-top-badge">' + (isEn ? '⭐ Top Pick' : '⭐ 推荐') + '</span>');
      }
      if (ev.isUnowned) {
        chips.push('<span class="dd-coach-chip is-new">' + (isEn ? '✨ New' : '✨ 未拥有') + '</span>');
      } else {
        chips.push('<span class="dd-coach-chip is-owned">' + (isEn ? ('Owned ×' + ev.ownedCount) : ('已有 ×' + ev.ownedCount)) + '</span>');
      }
      chips.push('<span class="dd-coach-chip">' + (isEn ? ev.info.roleEn : ev.info.roleZh) + ' · ' + (isEn ? ev.info.rankLabelEn : ev.info.rankLabelZh) + '</span>');
      chips.push('<span class="dd-coach-chip">' + em.icon + (isEn ? em.en : em.zh) + '</span>');
      if (ev.newReactionCount > 0) {
        chips.push('<span class="dd-coach-chip is-syn">⚡ +' + ev.newReactionCount + (isEn ? ' Rx' : '反应') + '</span>');
      }
      const gapTags = isEn ? ev.gapTagsEn : ev.gapTagsZh;
      for (let g = 0; g < gapTags.length; g++) {
        chips.push('<span class="dd-coach-chip is-gap">🎯 ' + esc(gapTags[g]) + '</span>');
      }

      const strip = document.createElement('div');
      strip.className = 'dd-coach-fit-strip';
      strip.innerHTML = chips.join('');

      const hireBtn = card.querySelector('[data-hire-idx]');
      if (hireBtn && hireBtn.parentNode === card) {
        card.insertBefore(strip, hireBtn);
      } else {
        card.appendChild(strip);
      }
    });

    applyFilterToGrid(gridEl, ranked);
    return ranked;
  }

  function resetFilter() {
    activeFilter = 'all';
  }

  const api = {
    getHeroElements,
    inferHeroRoleAndRanks,
    countNewReactions,
    computeSquadGapProfile,
    evaluateCoachCandidate,
    rankStagecoachCandidates,
    enhanceStagecoach,
    resetFilter
  };

  root.DDStagecoachRecruitAdvisor = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
