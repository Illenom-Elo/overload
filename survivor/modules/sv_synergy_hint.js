/**
 * Overload Survivor Mode — M14-C2 Level-Up Combo Synergy Hint (sv_synergy_hint.js)
 * Non-blocking enhancement for #levelOverlay: inspects owned weapons and
 * GAME_DATA.COMBO_SKILLS, highlighting any candidate weapon card that can fuse
 * with an already-owned weapon into one of the 48 combo artifacts.
 */
(function () {
  'use strict';

  const style = document.createElement('style');
  style.textContent = `
    .sv-synergy-chip {
      display: inline-block;
      margin: 4px 0 2px;
      padding: 3px 8px;
      border-radius: 10px;
      background: rgba(244, 114, 182, 0.16);
      border: 1px solid rgba(244, 114, 182, 0.55);
      color: #fbcfe8;
      font: 700 10.5px/1.3 system-ui, -apple-system, sans-serif;
      max-width: 100%;
      box-sizing: border-box;
      white-space: normal;
      word-break: break-word;
      overflow-wrap: anywhere;
    }

    @keyframes svSynergyPulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(244, 114, 182, 0.45); border-color: rgba(244, 114, 182, 0.7); }
      50% { box-shadow: 0 0 12px 2px rgba(250, 204, 21, 0.45); border-color: #fde047; }
    }
    .sv-synergy-chip.sv-synergy-pulse {
      animation: svSynergyPulse 1.8s ease-in-out infinite;
      background: linear-gradient(90deg, rgba(244, 114, 182, 0.24), rgba(250, 204, 21, 0.16));
    }
    .sv-lv4-combo-highlight {
      border-color: #fde047 !important;
      box-shadow: 0 0 14px rgba(250, 204, 21, 0.45) !important;
    }
    .sv-synergy-card-ready {
      border-color: #fde047 !important;
      box-shadow: 0 0 0 1px rgba(253, 224, 71, 0.55), 0 4px 16px rgba(250, 204, 21, 0.22) !important;
    }
    .sv-instant-fuse { border-color: #fde047 !important; background: rgba(250, 204, 21, 0.22) !important; color: #fef08a !important; }
    .sv-first-evo-crown { display: inline-block; margin: 2px 0 2px 4px; padding: 1px 6px; border-radius: 999px; background: rgba(250, 204, 21, 0.24); border: 1px solid rgba(250, 204, 21, 0.8); color: #fef08a; font: 800 10px/1.25 system-ui, sans-serif; white-space: nowrap; }
    .sv-lv5-fusion-glow {
      animation: svSynergyPulse 1.5s ease-in-out infinite;
      box-shadow: 0 0 10px rgba(250, 204, 21, 0.52);
    }
  `;
  document.head.appendChild(style);

  function getState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) {}
    return window.state || null;
  }

  function getGameData() {
    try {
      if (typeof GAME_DATA !== 'undefined' && GAME_DATA) return GAME_DATA;
    } catch (_) {}
    return window.GAME_DATA || null;
  }

  function annotateLevelChoices() {
    const ov = document.getElementById('levelOverlay');
    if (!ov || !ov.classList.contains('show')) return;
    const st = getState();
    const gd = getGameData();
    if (!st || !st.player || !gd || !gd.COMBO_SKILLS || !gd.WEAPONS) return;

    const rawW = st.player.weapons;
    const ownedIds = new Set(
      Array.isArray(rawW)
        ? rawW.map((w) => w && w.id).filter(Boolean)
        : (rawW && typeof rawW === 'object' ? Object.keys(rawW) : [])
    );
    if (ownedIds.size === 0) return;

    const combos = Object.values(gd.COMBO_SKILLS);
    const weaponsByName = {};
    const weaponsById = gd.WEAPONS;
    for (const w of Object.values(weaponsById)) {
      if (w && w.name) weaponsByName[w.name] = w;
    }

    const grid = ov.querySelector('.grid-3');
    if (grid && grid.parentNode) {
      let slotPill = ov.querySelector('#svSlotSummaryPill');
      if (!slotPill) {
        slotPill = document.createElement('div');
        slotPill.id = 'svSlotSummaryPill';
        slotPill.style.cssText = 'display:inline-flex;align-items:center;gap:6px;margin:2px 0 6px;padding:3px 10px;border-radius:999px;background:rgba(15,23,48,0.85);border:1px solid rgba(125,211,252,0.38);color:#bae6fd;font:700 11px/1.2 system-ui,sans-serif;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
        grid.parentNode.insertBefore(slotPill, grid);
      }
      const wCnt = ownedIds.size;
      const freeCnt = Math.max(0, 6 - wCnt);
      const comboCnt = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
      const wArrSlot = Array.isArray(rawW) ? rawW : (rawW && typeof rawW === 'object' ? Object.values(rawW) : []);
      const maxLvCnt = wArrSlot.filter((w) => (typeof w === 'number' ? w : Number(w && w.lv) || 1) >= 5).length;
      const fusedStar = (comboCnt > 0 && wCnt > 0 && maxLvCnt >= wCnt) ? ' ★' : '';
      const fullSlots = wCnt >= 6;
      slotPill.style.borderColor = fullSlots ? 'rgba(251,146,60,0.72)' : 'rgba(125,211,252,0.38)';
      slotPill.style.color = fullSlots ? '#fed7aa' : '#bae6fd';
      const sprintLv5 = (comboCnt >= 2 && maxLvCnt < wCnt) ? ' · 🔥冲刺全Lv.5满级' : '';
      slotPill.textContent = `武器槽位: ${wCnt}/6` + (freeCnt > 0 ? ` · 剩${freeCnt}空位` : ' · 满槽·优先融合进化') + (maxLvCnt > 0 ? ` · 满级${maxLvCnt}` : '') + ` · 已融合 ${comboCnt} 项${fusedStar}${sprintLv5}`;
    }
    const cards = ov.querySelectorAll('.grid-3 > .card, .choice-card, .level-card');
    let annotated = 0;
    let weaponCardCount = 0;
    let ownedUpgradeCardCount = 0;
    let hasMaxLvUpgradeCard = false;
    let maxSprintCount = 0;
    let instantFuseCount = 0;
    cards.forEach((card) => {
      if (card.querySelector('.sv-synergy-chip')) return;
      const text = card.innerText || '';
      // Match weapon name appearing in card title
      let matchedWeapon = null;
      for (const [wName, wObj] of Object.entries(weaponsByName)) {
        if (text.includes(wName)) {
          matchedWeapon = wObj;
          break;
        }
      }
      if (!matchedWeapon) return;
      weaponCardCount++;
      if (ownedIds.has(matchedWeapon.id)) ownedUpgradeCardCount++;

      // M58-C2: Full 6-slot focus hint
      if (ownedIds.size >= 6 && !ownedIds.has(matchedWeapon.id) && !card.querySelector('.sv-fullslot-chip')) {
        const fsChip = document.createElement('div');
        fsChip.className = 'sv-fullslot-chip';
        fsChip.style.cssText = 'display:inline-block;margin:2px 0 4px;padding:2px 7px;border-radius:999px;background:rgba(251,146,60,0.14);border:1px solid rgba(251,146,60,0.45);color:#fdba74;font:700 10.5px/1.2 system-ui,sans-serif;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
        fsChip.textContent = '🔒 槽位已满 · 建议升满已有武器';
        const hd = card.querySelector('.lv-card-head, .lv-card-title, h3, h4') || card.firstElementChild;
        if (hd && hd.parentNode === card) hd.insertAdjacentElement('afterend', fsChip);
        else card.insertBefore(fsChip, card.firstChild);
      }

      // M51-C2: Show compact current weapon level progress chip on owned weapon upgrade cards
      if (ownedIds.has(matchedWeapon.id) && !card.querySelector('.sv-lv-prog-chip')) {
        let curLv = 1;
        if (Array.isArray(rawW)) {
          const found = rawW.find((w) => w && w.id === matchedWeapon.id);
          if (found) curLv = Number(found.lv) || 1;
          if (curLv >= 4) hasMaxLvUpgradeCard = true;
        } else if (rawW && typeof rawW === 'object') {
          const v = rawW[matchedWeapon.id];
          curLv = typeof v === 'number' ? v : (Number(v && v.lv) || 1);
        }
        const lvChip = document.createElement('div');
        lvChip.className = 'sv-lv-prog-chip';
        const isMaxUnlock = curLv >= 4;
        if (curLv === 4) maxSprintCount++;
        lvChip.style.cssText = isMaxUnlock
          ? 'display:inline-flex;align-items:center;gap:4px;margin:2px 0 4px;padding:2px 7px;border-radius:999px;background:rgba(250,204,21,0.18);border:1px solid rgba(250,204,21,0.65);color:#fef08a;font:700 10.5px/1.2 system-ui,sans-serif;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'
          : 'display:inline-flex;align-items:center;gap:4px;margin:2px 0 4px;padding:2px 7px;border-radius:999px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.42);color:#bae6fd;font:700 10.5px/1.2 system-ui,sans-serif;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
        const activeSetLv = new Set(Array.isArray(st.activeCombos) ? st.activeCombos : []);
        const hasPendingCombo = curLv === 4 && combos.some((cb) => cb && !activeSetLv.has(cb.id) && Array.isArray(cb.req) && cb.req.includes(matchedWeapon.id) && cb.req.some((id) => id !== matchedWeapon.id && ownedIds.has(id)));
        const hasLv5Ready = curLv >= 5 && combos.some((cb) => cb && !activeSetLv.has(cb.id) && Array.isArray(cb.req) && cb.req.includes(matchedWeapon.id) && cb.req.some((id) => id !== matchedWeapon.id && ownedIds.has(id)));
        const instantFuse = hasLv5Ready && ownedIds.size >= 6;
        if (instantFuse) instantFuseCount++;
        const corePairReady = !instantFuse && ownedIds.size < 6 && combos.some((cb) => cb && !activeSetLv.has(cb.id) && Array.isArray(cb.req) && cb.req.includes(matchedWeapon.id) && cb.req.some((id) => id !== matchedWeapon.id && ownedIds.has(id)));
        const waitPair = curLv >= 5 && !hasLv5Ready && combos.some((cb) => cb && !activeSetLv.has(cb.id) && Array.isArray(cb.req) && cb.req.includes(matchedWeapon.id));
        const finalPushLv4 = hasPendingCombo && ownedIds.size >= 6;
        lvChip.classList.toggle('sv-lv5-fusion-glow', hasLv5Ready);
        lvChip.classList.toggle('sv-instant-fuse', instantFuse);
        lvChip.classList.toggle('sv-lv4-final-push', finalPushLv4);
        card.classList.toggle('sv-lv4-combo-highlight', hasPendingCombo);
        lvChip.textContent = instantFuse
          ? `⚡立即可融 · Lv.${curLv} → Lv.5`
          : (finalPushLv4 ? `🔥差1级进化·临门一脚 · Lv.${curLv} → Lv.5`
          : (corePairReady ? `🔥核心成型对 · Lv.${curLv}`
          : (waitPair ? `⏳待配对融合 · Lv.${curLv}`
          : (hasPendingCombo
          ? `🔥差1级进化 · Lv.${curLv} → Lv.5`
          : (isMaxUnlock ? `★ 已持有 Lv.${curLv} · 升满解锁融合` : `⬆ 已持有 Lv.${curLv} → Lv.${curLv + 1}`)))));
        const hd = card.querySelector('.lv-card-head, .lv-card-title, h3, h4') || card.firstElementChild;
        if (hd && hd.parentNode === card) hd.insertAdjacentElement('afterend', lvChip);
        else card.insertBefore(lvChip, card.firstChild);
      }

      for (const cb of combos) {
        if (!cb || !Array.isArray(cb.req) || cb.req.length < 2) continue;
        const [a, b] = cb.req;
        let partnerId = null;
        if (a === matchedWeapon.id && ownedIds.has(b)) partnerId = b;
        else if (b === matchedWeapon.id && ownedIds.has(a)) partnerId = a;
        if (partnerId) {
          const partnerName = (weaponsById[partnerId] && weaponsById[partnerId].name) || partnerId;
          const chip = document.createElement('div');
          chip.className = 'sv-synergy-chip';
          const readyNow = text.includes('★可立即融合') || ((Array.isArray(rawW) ? rawW.some((w) => w && w.id === partnerId && (w.lv || 1) >= 5) : Boolean(rawW && rawW[partnerId] >= 5)));
          card.classList.toggle('sv-synergy-card-ready', readyNow);
          if (readyNow) chip.classList.add('sv-synergy-pulse');
          chip.textContent = `${readyNow ? '🔥' : '✨'} 可与【${partnerName}】融合 → ${cb.name}`;
          const zeroCombos = !Array.isArray(st.activeCombos) || st.activeCombos.length === 0;
          if (readyNow && zeroCombos && !card.querySelector('.sv-first-evo-crown')) {
            const crown = document.createElement('span');
            crown.className = 'sv-first-evo-crown';
            crown.textContent = '👑首把超武';
            chip.appendChild(crown);
          }
          const head = card.querySelector('.lv-card-head, .lv-card-title, h3, h4') || card.firstElementChild;
          if (head && head.parentNode === card) {
            head.insertAdjacentElement('afterend', chip);
          } else {
            card.insertBefore(chip, card.firstChild);
          }
          annotated++;
          break;
        }
      }
    });
    let passiveHint = ov.querySelector('#svPassiveGapHint');
    if (cards.length > 0 && weaponCardCount === 0) {
      let gapText = '本轮纯被动 · 优先补强核心属性';
      const activeSet = new Set(Array.isArray(st.activeCombos) ? st.activeCombos : []);
      for (const cb of combos) {
        if (!cb || activeSet.has(cb.id) || !Array.isArray(cb.req) || cb.req.length < 2) continue;
        const [a, b] = cb.req;
        const hasA = ownedIds.has(a);
        const hasB = ownedIds.has(b);
        if (hasA !== hasB) {
          const missId = hasA ? b : a;
          const missName = (weaponsById[missId] && weaponsById[missId].name) || missId;
          gapText = `本轮纯被动 · 后续留意【${missName}】可合 ${cb.name}`;
          break;
        }
      }
      if (!passiveHint && grid && grid.parentNode) {
        passiveHint = document.createElement('div');
        passiveHint.id = 'svPassiveGapHint';
        passiveHint.style.cssText = 'margin:0 0 6px;padding:3px 10px;border-radius:999px;background:rgba(250,204,21,0.12);border:1px solid rgba(250,204,21,0.4);color:#fde68a;font:700 11px/1.25 system-ui,sans-serif;display:inline-block;';
        const anchor = ov.querySelector('#svSlotSummaryPill');
        if (anchor && anchor.parentNode === grid.parentNode) anchor.insertAdjacentElement('afterend', passiveHint);
        else grid.parentNode.insertBefore(passiveHint, grid);
      }
      if (passiveHint) passiveHint.textContent = gapText;
    } else if (passiveHint) {
      passiveHint.remove();
    }
    const freeSlots = Math.max(0, 6 - ownedIds.size);
    const readyCount = Array.from(cards).filter((c) => c.classList.contains('sv-synergy-card-ready')).length;
    const prioCount = Array.from(cards).filter((c) => c.classList.contains('sv-synergy-card-ready') || c.classList.contains('lv-card-prio')).length;
    if (grid && grid.parentNode) {
      const sp = ov.querySelector('#svSlotSummaryPill');
      if (sp) {
        if (freeSlots === 1 && annotated > 0 && !sp.textContent.includes('最后1槽留给融合')) {
          sp.textContent += ' · ⚡最后1槽留给融合';
        }
        if ((annotated >= 3 || prioCount >= 3) && !sp.textContent.includes('全优金池')) {
          sp.textContent += ' · 🌟全优金池';
        } else if ((annotated >= 2 || prioCount >= 2) && !sp.textContent.includes('双高优任选') && !sp.textContent.includes('全优金池')) {
          sp.textContent += ' · ✨双高优任选';
        }
        if (ownedIds.size >= 6 && cards.length > 0 && ownedUpgradeCardCount === cards.length && !sp.textContent.includes('全员直升')) {
          sp.textContent += ' · ⬆全员直升';
        }
        if (ownedIds.size < 6 && weaponCardCount > ownedUpgradeCardCount && !sp.textContent.includes('可扩编')) {
          sp.textContent += ' · ✨可扩编';
        }
        if (ownedIds.size < 6 && (prioCount >= 2 || annotated >= 2) && !sp.textContent.includes('双核机遇')) {
          sp.textContent += ' · ✦双核机遇';
        }
        if (ownedIds.size >= 6 && maxSprintCount >= 2 && !sp.textContent.includes('双线冲刺')) {
          sp.textContent += ' · 🔥双线冲刺';
        }
        if (instantFuseCount >= 2 && !sp.textContent.includes('双神齐发')) {
          sp.textContent += ' · ⚡双神齐发';
        }
        const activeCombosLen = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
        if (activeCombosLen >= 3 && (readyCount > 0 || maxSprintCount > 0) && !sp.textContent.includes('神装锦上添花')) {
          sp.textContent += ' · 👑神装锦上添花';
        }
        if (ownedIds.size >= 6 && instantFuseCount > 0 && !sp.textContent.includes('满槽直融')) {
          sp.textContent += ' · 🔥满槽直融';
        }
        const activeComboLen = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
        if (activeComboLen >= 2 && hasMaxLvUpgradeCard && !sp.textContent.includes('双超武成型')) {
          sp.textContent += ' · 👑双超武成型';
        }
        if (activeComboLen >= 3 && !sp.textContent.includes('三核满载')) {
          sp.textContent += ' · ⚡三核满载';
        }
        const dualLv5Ready = (() => {
          try {
            const recs = (typeof COMBO_RECIPES !== 'undefined' && Array.isArray(COMBO_RECIPES)) ? COMBO_RECIPES : [];
            const activeSet = new Set(Array.isArray(st.activeCombos) ? st.activeCombos : []);
            const lvMap = {};
            (Array.isArray(st.weapons) ? st.weapons : []).forEach((w) => { if (w && w.id) lvMap[w.id] = Number(w.lv || w.level || 1); });
            return recs.some((r) => r && !activeSet.has(r.id) && Array.isArray(r.requires) && r.requires.length >= 2 && (lvMap[r.requires[0]] || 0) >= 5 && (lvMap[r.requires[1]] || 0) >= 5);
          } catch (_) { return false; }
        })();
        if (dualLv5Ready && !sp.textContent.includes('双五待融')) {
          sp.textContent += ' · 🔥双五待融';
        }
        const wLenNow = Array.isArray(st.weapons) ? st.weapons.length : 0;
        if (activeComboLen === 0 && wLenNow >= 6 && !sp.textContent.includes('冲刺首融')) {
          sp.textContent += ' · ⚡冲刺首融';
        }
        if (ownedIds.size >= 6 && readyCount === 0 && maxSprintCount === 0 && instantFuseCount === 0 && !sp.textContent.includes('纯强化轮')) {
          sp.textContent += ' · ⚡纯强化轮';
        }
      }
    }
    return annotated;
  }

  const ov = document.getElementById('levelOverlay');
  let _synAnnotTimer = null;
  let _synAnnotRunning = false;
  function scheduleAnnotateLevelChoices() {
    if (_synAnnotRunning || _synAnnotTimer) return;
    _synAnnotTimer = setTimeout(() => {
      _synAnnotTimer = null;
      if (!ov || !ov.classList.contains('show')) return;
      _synAnnotRunning = true;
      try { annotateLevelChoices(); } finally { _synAnnotRunning = false; }
    }, 30);
  }
  if (ov && typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => {
      if (ov.classList.contains('show')) {
        scheduleAnnotateLevelChoices();
      }
    }).observe(ov, { attributes: true, attributeFilter: ['class'] });
    const lvChoices = document.getElementById('lvChoices');
    if (lvChoices) {
      new MutationObserver(() => {
        if (ov.classList.contains('show')) {
          scheduleAnnotateLevelChoices();
        }
      }).observe(lvChoices, { childList: true });
    }
  }

  window.__svSynergyHint = {
    synergyPulseReady: true,
    weaponLvProgressReady: true,
    slotSummaryReady: true,
    slotSummaryComboCountReady: true,
    fullSlotFocusHintReady: true,
    passiveRoundGapHintReady: true,
    readyFusionCardBorderReady: true,
    lv5UnlockBadgeReady: true,
    lv4NearFusionBadgeReady: true,
    slotSummaryMaxLvCountReady: true,
    slotSummaryFusedStarReady: true,
    lv4ComboHighlightReady: true,
    slotSummaryFullFusionCueReady: true,
    lv5FusionGlowReady: true,
    synergyInstantFuseTagReady: true,
    synergyCorePairTagReady: true,
    synergyWaitPairTagReady: true,
    synergyLastSlotWarnReady: true,
    synergyFirstEvoCrownReady: true,
    synergyMaxLvSprintCueReady: true,
    synergyMultiPrioCueReady: true,
    synergyAllUpgradeRoundCueReady: true,
    synergyTripleFusionRoundCueReady: true,
    synergyNewSlotUnlockTipReady: true,
    synergyDualFusionCrownedReady: true,
    synergyTripleCoreLoadedReady: true,
    synergyLv4FinalPushTagReady: true,
    synergyDualLv5ReadyTagReady: true,
    synergyFullSlotFirstFusionCueReady: true,
    synergyDualCoreChanceTagReady: true,
    synergyDualMaxSprintTagReady: true,
    synergyDoubleInstantFuseTagReady: true,
    synergyTripleFusedBonusTagReady: true,
    synergyFullSlotInstantFuseTagReady: true,
    synergyObserverStormGuardReady: true,
    synergyOneLvEvoSprintTagReady: true,
    synergyPureBuffRoundTagReady: true,
    annotate: annotateLevelChoices,
  };
})();
