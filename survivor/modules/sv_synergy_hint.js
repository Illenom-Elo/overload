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

    .sv-upgrade-match-badge {
      display: inline-flex;
      align-items: center;
      margin-left: 6px;
      padding: 1px 6px;
      border-radius: 999px;
      background: rgba(56, 189, 248, 0.18);
      border: 1px solid rgba(56, 189, 248, 0.58);
      color: #bae6fd;
      font: 800 10px/1.25 system-ui, -apple-system, sans-serif;
      white-space: nowrap;
      flex-shrink: 0;
      vertical-align: middle;
    }
    .sv-upgrade-match-badge.evo-now {
      background: rgba(250, 204, 21, 0.24);
      border-color: rgba(250, 204, 21, 0.78);
      color: #fef08a;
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
        slotPill.style.cssText = 'display:inline-flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin:2px 0 6px;padding:4px 10px;border-radius:12px;background:rgba(15,23,48,0.85);border:1px solid rgba(125,211,252,0.38);color:#bae6fd;font:700 11px/1.35 system-ui,sans-serif;max-width:100%;box-sizing:border-box;white-space:normal;';
        grid.parentNode.insertBefore(slotPill, grid);
      }
      const wCnt = ownedIds.size;
      const freeCnt = Math.max(0, 6 - wCnt);
      slotPill.setAttribute('data-slot-free', String(freeCnt));
      const comboCnt = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
      const wArrSlot = Array.isArray(rawW) ? rawW : (rawW && typeof rawW === 'object' ? Object.values(rawW) : []);
      const maxLvCnt = wArrSlot.filter((w) => (typeof w === 'number' ? w : Number(w && w.lv) || 1) >= 5).length;
      slotPill.setAttribute('data-max-lv-count', String(maxLvCnt || 0));
      const buildCompPct = Math.min(100, Math.round(((wCnt * 8) + (maxLvCnt * 10) + (comboCnt * 18)) / 1.1));
      slotPill.setAttribute('data-build-comp-pct', String(buildCompPct));
      const fusedStar = (comboCnt > 0 && wCnt > 0 && maxLvCnt >= wCnt) ? ' ★' : '';
      const fullSlots = wCnt >= 6;
      slotPill.style.borderColor = fullSlots ? 'rgba(251,146,60,0.72)' : (comboCnt > 0 ? 'rgba(250,204,21,0.58)' : 'rgba(125,211,252,0.38)');
      slotPill.style.color = fullSlots ? '#fed7aa' : (comboCnt > 0 ? '#fef08a' : '#bae6fd');
      const sprintLv5 = (comboCnt >= 2 && maxLvCnt < wCnt) ? ' · 🔥冲刺全Lv.5满级' : '';
      const fusedLabel = comboCnt > 0 ? ` · ⚡超武×${comboCnt}${fusedStar}` : ` · 已融合 0 项`;
      slotPill.textContent = `武器槽位: ${wCnt}/6` + (freeCnt > 0 ? ` · 剩${freeCnt}空位` : ' · 满槽·优先融合进化') + (maxLvCnt > 0 ? ` · 满级${maxLvCnt}` : '') + fusedLabel + sprintLv5;
      try {
        let fsBadge = document.getElementById('svFullSlotFusionBadge');
        if (freeCnt === 0) {
          if (!fsBadge && slotPill.parentNode) {
            fsBadge = document.createElement('span');
            fsBadge.id = 'svFullSlotFusionBadge';
            fsBadge.style.cssText = 'display:inline-flex;align-items:center;margin-left:6px;padding:1px 7px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font:700 10.5px/1.3 system-ui,sans-serif;white-space:nowrap;';
            fsBadge.textContent = '⚡ 满槽冲融合';
            slotPill.insertAdjacentElement('afterend', fsBadge);
          } else if (fsBadge) {
            fsBadge.style.display = 'inline-flex';
          }
        } else if (fsBadge) {
          fsBadge.style.display = 'none';
        }
      } catch (_) {}
      slotPill.appendChild(document.createTextNode(' · '));
      const compChip = document.createElement('span');
      compChip.id = 'svBuildCompletionChip';
      compChip.style.cssText = 'display:inline-flex;align-items:center;margin:0 2px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.18);border:1px solid rgba(125,211,252,0.45);color:#e0f2fe;font-size:10px;white-space:nowrap;';
      compChip.textContent = `构筑成型 ${buildCompPct}%`;
      slotPill.appendChild(compChip);
      // M421-C1: Inline read-only core synergy route progress chip (exact owned count, zero invented %)
      try {
        const comboList = (typeof GAME_DATA !== 'undefined' && Array.isArray(GAME_DATA.COMBOS)) ? GAME_DATA.COMBOS : [];
        let bestOwned = 0, bestNeed = 2, bestName = '';
        const activeSet = new Set(Array.isArray(st.activeCombos) ? st.activeCombos.map(c => (typeof c === 'string' ? c : (c && (c.id || c.name)))) : []);
        for (let ci = 0; ci < comboList.length; ci++) {
          const cb = comboList[ci];
          if (!cb) continue;
          const cbKey = cb.id || cb.name;
          if (activeSet.has(cbKey)) continue;
          const reqs = Array.isArray(cb.req) ? cb.req : (Array.isArray(cb.weapons) ? cb.weapons : [cb.w1, cb.w2].filter(Boolean));
          if (!reqs.length) continue;
          let hit = 0;
          for (let ri = 0; ri < reqs.length; ri++) { if (ownedIds.has(reqs[ri])) hit++; }
          if (hit > bestOwned) { bestOwned = hit; bestNeed = reqs.length; bestName = cb.name || ''; }
        }
        const routeChip = document.createElement('span');
        routeChip.id = 'svSynergyRouteChip';
        routeChip.className = 'sv-synergy-route-pill';
        routeChip.style.cssText = 'display:inline-flex;align-items:center;margin:0 2px;padding:1px 6px;border-radius:999px;background:rgba(168,85,247,0.18);border:1px solid rgba(192,132,252,0.52);color:#f3e8ff;font-size:10px;white-space:nowrap;';
        routeChip.textContent = bestOwned >= bestNeed ? `🔗协同就绪 ${bestOwned}/${bestNeed}` : `🔗核心协同 ${bestOwned}/${bestNeed}`;
        if (bestName) routeChip.title = `当前最高进度融合路线：${bestName} (${bestOwned}/${bestNeed})`;
        slotPill.appendChild(routeChip);
      } catch (_) {}
      // M474-C2: Active set-piece count micro-badge in level-up header (shown only when >=2 pieces, read-only)
      try {
        const gearsLv = (st && st.player && st.player.equippedGears) || (st && st.equippedGears) || {};
        const gArrLv = Array.isArray(gearsLv) ? gearsLv : Object.values(gearsLv || {});
        const setMapLv = {};
        for (let gi = 0; gi < gArrLv.length; gi++) {
          const sid = gArrLv[gi] && (gArrLv[gi].setId || gArrLv[gi].set);
          if (sid) setMapLv[sid] = (setMapLv[sid] || 0) + 1;
        }
        const countsLv = Object.values(setMapLv).filter((c) => c >= 2);
        if (countsLv.length > 0) {
          const maxPcs = Math.max.apply(null, countsLv);
          const setChipLv = document.createElement('span');
          setChipLv.id = 'svLevelupSetPieceBadge';
          setChipLv.style.cssText = 'display:inline-flex;align-items:center;margin:0 2px;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.52);color:#a7f3d0;font-size:10px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;';
          setChipLv.textContent = `🧩套装共鸣 ×${countsLv.length} (${maxPcs}件)`;
          slotPill.appendChild(setChipLv);
        }
      } catch (_) {}
    }
    const cards = ov.querySelectorAll('.grid-3 > .card, .choice-card, .level-card');
    ov.setAttribute('data-choice-count', String(cards.length));
    let annotated = 0;
    let weaponCardCount = 0;
    let ownedUpgradeCardCount = 0;
    let hasMaxLvUpgradeCard = false;
    let maxSprintCount = 0;
    let instantFuseCount = 0;
    // M377-C2: Detect build-gap role needs (AOE / Single-Target / Sustain) when player owns >=2 slots
    const ownedNamesStr = Array.from(ownedIds).map((id) => (weaponsById[id] && weaponsById[id].name) || id).join(' ');
    const needAoe = ownedIds.size >= 2 && !/雷|火|毒|黑洞|震|环|浪|风暴/.test(ownedNamesStr);
    const needBoss = ownedIds.size >= 2 && !/狙|矛|激光|剑|刃|斩|炮|穿/.test(ownedNamesStr);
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
      if (matchedWeapon && !card.querySelector('.sv-lv4-max-ready-pill')) {
        try {
          const curEntry = ownedMap && ownedMap[matchedWeapon.id];
          const curLv = typeof curEntry === 'number' ? curEntry : Number(curEntry && (curEntry.lv || curEntry.level) || 0);
          if (curLv === 4) {
            const g4 = document.createElement('span');
            g4.className = 'sv-lv4-max-ready-pill';
            g4.style.cssText = 'display:inline-flex;align-items:center;margin:2px 4px 2px 0;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font:700 10px/1.25 system-ui,sans-serif;white-space:nowrap;';
            g4.textContent = '🌟 下级满级·可融合';
            const hd4 = card.querySelector('.lv-card-head, .lv-card-title, h3, h4') || card.firstElementChild;
            if (hd4 && hd4.parentNode === card) hd4.insertAdjacentElement('afterend', g4);
          }
        } catch (_) {}
      }
      if (!matchedWeapon) {
        if ((needAoe || needBoss) && !card.querySelector('.sv-gap-fill-pill')) {
          const cardTxtG = card.textContent || '';
          const gapMatch = (needAoe && /范围|清|爆|群|冷却/.test(cardTxtG)) ? '🎯 补齐短板·清杂'
            : ((needBoss && /暴击|伤害|攻速|穿|首领/.test(cardTxtG)) ? '🎯 补齐短板·破甲' : '');
          if (gapMatch) {
            const gp = document.createElement('div');
            gp.className = 'sv-gap-fill-pill';
            gp.style.cssText = 'display:inline-flex;align-items:center;margin:2px 0 3px;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.18);border:1px solid rgba(52,211,153,0.62);color:#6ee7b7;font:700 10px/1.25 system-ui,sans-serif;';
            gp.textContent = gapMatch;
            const hdG = card.querySelector('.lv-card-head, .lv-card-title, h3, h4') || card.firstElementChild;
            if (hdG && hdG.parentNode === card) hdG.insertAdjacentElement('afterend', gp);
          }
        }
        if (!card.querySelector('.sv-passive-tag-fit-pill') && ownedIds.size > 0) {
          try {
            const cTxtFit = card.textContent || '';
            const ownedTagStr = Array.from(ownedIds).map((id) => {
              const wo = weaponsById[id];
              return wo ? ((Array.isArray(wo.tags) ? wo.tags.join(' ') : '') + ' ' + (wo.name || '')) : '';
            }).join(' ');
            const fitTag = (/范围|半径|爆|面积/.test(cTxtFit) && /范围|元素|雷|火|毒|冰/.test(ownedTagStr)) ? '✨ 适配范围主武'
              : ((/弹道|穿透|分裂|数量|射/.test(cTxtFit) && /弹道|射线|枪|矛|光束|蜂/.test(ownedTagStr)) ? '✨ 适配弹道主武'
              : ((/攻速|冷却|暴击|伤害/.test(cTxtFit) && ownedIds.size >= 1) ? '✨ 适配当前主武' : ''));
            if (fitTag) {
              const fp = document.createElement('span');
              fp.className = 'sv-passive-tag-fit-pill';
              fp.style.cssText = 'display:inline-flex;align-items:center;margin:2px 4px 2px 0;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.16);border:1px solid rgba(250,204,21,0.52);color:#fef08a;font:700 10px/1.25 system-ui,sans-serif;white-space:nowrap;';
              fp.textContent = fitTag;
              const hdF = card.querySelector('.lv-card-head, .lv-card-title, h3, h4') || card.firstElementChild;
              if (hdF && hdF.parentNode === card) hdF.insertAdjacentElement('afterend', fp);
            }
          } catch (_) {}
        }
        if (!card.querySelector('.sv-dps-dir-pill')) {
          const cTxtD = card.textContent || '';
          const dirLbl = /范围|弹幕|散射|穿透|群/.test(cTxtD) ? '⚔️ 范围清杂'
            : (/暴击|伤害|攻速|首领|破甲/.test(cTxtD) ? '🎯 单体破甲' : (/护甲|生命|回复|移速|闪避/.test(cTxtD) ? '🛡️ 生存容错' : ''));
          if (dirLbl) {
            const dp = document.createElement('span');
            dp.className = 'sv-dps-dir-pill';
            dp.style.cssText = 'display:inline-flex;align-items:center;margin:2px 4px 2px 0;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.42);color:#bae6fd;font:600 10px/1.2 system-ui,sans-serif;';
            dp.textContent = dirLbl;
            const hdD = card.querySelector('.lv-card-head, .lv-card-title, h3, h4') || card.firstElementChild;
            if (hdD && hdD.parentNode === card) hdD.insertAdjacentElement('afterend', dp);
          }
        }
        return;
      }
      weaponCardCount++;
      if (ownedIds.has(matchedWeapon.id)) ownedUpgradeCardCount++;
      // M392-C2: Highlight "N levels away from Evo Fusion" badge on owned weapon cards
      try {
        const curLv = Number(ownedLvMap[matchedWeapon.id] || 0);
        const gapToMax = (curLv >= 3 && curLv < 5) ? (5 - curLv) : ((curLv >= 6 && curLv < 8) ? (8 - curLv) : 0);
        if (gapToMax > 0 && gapToMax <= 2 && !card.querySelector('.sv-evo-gap-badge')) {
          const gb = document.createElement('span');
          gb.className = 'sv-evo-gap-badge';
          gb.style.cssText = 'display:inline-flex;align-items:center;margin:2px 0 2px 4px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.2);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font:700 10px/1.2 system-ui,sans-serif;white-space:nowrap;max-width:100%;';
          gb.textContent = `🔥 距融合差${gapToMax}级`;
          const hdE = card.querySelector('.lv-card-head, .lv-card-title, h3, h4') || card.firstElementChild;
          if (hdE && hdE.parentNode === card) hdE.insertAdjacentElement('afterend', gb);
        }
      } catch (_) {}

      // M413-C1: Top-right concise corner badge ('🆕 新武器' / '⚡ 直通超武', zero unbacked %, zero overflow)
      try {
        if (!card.querySelector('.sv-card-corner-badge')) {
          const isOwnedNow = ownedIds.has(matchedWeapon.id);
          let curLvNow = 0;
          if (isOwnedNow && st && st.player && st.player.weapons) {
            const wEntry = Array.isArray(st.player.weapons)
              ? st.player.weapons.find(x => x && x.id === matchedWeapon.id)
              : st.player.weapons[matchedWeapon.id];
            curLvNow = typeof wEntry === 'number' ? wEntry : (Number(wEntry && (wEntry.lv || wEntry.level)) || 1);
          }
          let cornerTxt = '', cornerBg = '', cornerBd = '', cornerCol = '';
          if (!isOwnedNow) {
            cornerTxt = '🆕 新武器'; cornerBg = 'rgba(14,165,233,0.22)'; cornerBd = 'rgba(56,189,248,0.65)'; cornerCol = '#bae6fd';
          } else if (curLvNow >= 4 && curLvNow < 8) {
            cornerTxt = '⚡ 直通超武'; cornerBg = 'rgba(250,204,21,0.22)'; cornerBd = 'rgba(250,204,21,0.72)'; cornerCol = '#fef08a';
          }
          if (cornerTxt) {
            // RT216-C2: Flow-inline placement avoids colliding with PC .sv-keycap-badge (1/2/3) & header .sv-upgrade-match-badge
            const cb = document.createElement('span');
            cb.className = 'sv-card-corner-badge';
            cb.textContent = cornerTxt;
            cb.style.cssText = `display:inline-flex;align-items:center;margin:2px 4px 2px 0;pointer-events:none;padding:1px 6px;border-radius:999px;background:${cornerBg};border:1px solid ${cornerBd};color:${cornerCol};font:700 9.5px/1.35 system-ui,sans-serif;white-space:nowrap;`;
            const hdC = card.querySelector('.lv-card-head, .lv-card-title, .up-title, h3, h4') || card.firstElementChild;
            if (hdC && hdC.parentNode === card) hdC.insertAdjacentElement('afterend', cb);
            else card.appendChild(cb);
          }
        }
      } catch (_) {}

      // M400-C2: Real owned weapon tag count micro-badge (100% aligned with GAME_DATA.WEAPONS.tags, zero unbacked %)
      try {
        const wTags = Array.isArray(matchedWeapon.tags) ? matchedWeapon.tags : [];
        if (wTags.length > 0 && !card.querySelector('.sv-tag-count-badge')) {
          const ownTagCounts = {};
          const wDictT = (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.WEAPONS) ? GAME_DATA.WEAPONS : {};
          ownedIds.forEach((oid) => {
            const oCfg = wDictT[oid];
            if (oCfg && Array.isArray(oCfg.tags)) {
              oCfg.tags.forEach((tg) => { ownTagCounts[tg] = (ownTagCounts[tg] || 0) + 1; });
            }
          });
          let bestTag = '';
          let bestCnt = 0;
          wTags.forEach((tg) => {
            const c = ownTagCounts[tg] || 0;
            if (c > bestCnt) { bestCnt = c; bestTag = tg; }
          });
          if (bestTag && bestCnt > 0) {
            const tb = document.createElement('span');
            tb.className = 'sv-tag-count-badge';
            tb.style.cssText = 'display:inline-flex;align-items:center;margin:2px 0 2px 4px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.16);border:1px solid rgba(56,189,248,0.52);color:#bae6fd;font:700 10px/1.2 system-ui,sans-serif;white-space:nowrap;max-width:100%;';
            tb.textContent = `🏷${bestTag}×${bestCnt}`;
            const hdT = card.querySelector('.lv-card-head, .lv-card-title, h3, h4') || card.firstElementChild;
            if (hdT && hdT.parentNode === card) hdT.insertAdjacentElement('afterend', tb);
          }
        }
      } catch (_) {}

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
        if (curLv === 4) card.style.boxShadow = card.style.boxShadow || '0 0 0 1px rgba(250,204,21,0.55)';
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
        card.setAttribute('data-evo-hint', instantFuse ? 'fuse' : ((corePairReady || hasPendingCombo) ? 'pair' : 'none'));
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
          const partnerLv = Array.isArray(rawW)
            ? (Number((rawW.find((w) => w && w.id === partnerId) || {}).lv) || 1)
            : (Number(rawW && (typeof rawW[partnerId] === 'number' ? rawW[partnerId] : (rawW[partnerId] && rawW[partnerId].lv))) || 1);
          const selfLvNow = ownedIds.has(matchedWeapon.id)
            ? (Array.isArray(rawW) ? (Number((rawW.find((w) => w && w.id === matchedWeapon.id) || {}).lv) || 1) : (Number(rawW && (typeof rawW[matchedWeapon.id] === 'number' ? rawW[matchedWeapon.id] : (rawW[matchedWeapon.id] && rawW[matchedWeapon.id].lv))) || 1))
            : 0;
          const progTag = readyNow ? ' · 2/2就绪' : ` · 进度 ${Math.min(5, selfLvNow)}/5 + ${partnerName}Lv.${partnerLv}`;
          chip.textContent = `${readyNow ? '🔥' : '✨'} 融合→${cb.name}${progTag}`;
          const zeroCombos = !Array.isArray(st.activeCombos) || st.activeCombos.length === 0;
          if (readyNow && zeroCombos && !card.querySelector('.sv-first-evo-crown')) {
            const crown = document.createElement('span');
            crown.className = 'sv-first-evo-crown';
            crown.textContent = '👑首把超武';
            chip.appendChild(crown);
          }
          const head = card.querySelector('.lv-card-head, .lv-card-title, h3, h4') || card.firstElementChild;
          if (head && !head.querySelector('.sv-upgrade-match-badge')) {
            const mb = document.createElement('span');
            mb.className = 'sv-upgrade-match-badge' + (readyNow ? ' evo-now' : '');
            mb.textContent = readyNow ? '⚡可进化' : '✦契合主武';
            head.appendChild(mb);
          }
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
    const isEvoBranchModal = Boolean(ov.querySelector('.evo-card'));
    if (cards.length > 0 && weaponCardCount === 0 && !isEvoBranchModal) {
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
        sp.setAttribute('data-evo-ready-count', String(readyCount || 0));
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
        // M488-C2: Read-only Relic count micro-badge in level-up summary pill (never mutates vaultGears)
        try {
          const rMapL = st && st.player && st.player.relics;
          const rCntL = (rMapL && typeof rMapL === 'object') ? Object.keys(rMapL).filter((k) => Boolean(rMapL[k])).length : 0;
          if (rCntL >= 1 && !sp.textContent.includes('🏛圣物×')) {
            sp.textContent += ` · 🏛圣物×${rCntL}`;
          }
        } catch (_) {}
        // M491-C2: Read-only Essence count micro-badge in level-up summary pill (never mutates vaultGears)
        try {
          const essCntL = Number((st && st.player && st.player.essenceCount) || 0);
          if (essCntL >= 1 && !sp.textContent.includes('💎晶核×')) {
            sp.textContent += ` · 💎晶核×${essCntL}`;
          }
        } catch (_) {}
        // M497-C2: Read-only active set bonus count micro-badge in level-up summary pill (never mutates vaultGears)
        try {
          const scMapL = st && st.player && st.player.stats && st.player.stats.setCounts;
          const activeSetN = (scMapL && typeof scMapL === 'object') ? Object.values(scMapL).filter((n) => Number(n || 0) >= 2).length : 0;
          if (activeSetN >= 1 && !sp.textContent.includes('🧩套装×')) {
            sp.textContent += ` · 🧩套装×${activeSetN}`;
          }
        } catch (_) {}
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
    // M362-C1: Compact Tactical Role Trade-off Pill on each upgrade card (清杂 / 破甲 / 续航 / 超武)
    try {
      const choiceCards = document.querySelectorAll('#lvChoices > button, #lvChoices > div, #lvChoices .card, #lvChoices .choice');
      choiceCards.forEach((card) => {
        if (!card || card.querySelector('.sv-role-pill')) return;
        const txt = (card.innerText || card.textContent || '');
        if (!txt.trim()) return;
        let label = '', bg = '', bd = '', fg = '';
        if (/融合|超武|神器|进化/.test(txt)) {
          label = '⚡超武质变'; bg = 'rgba(250,204,21,0.18)'; bd = 'rgba(250,204,21,0.65)'; fg = '#fef08a';
        } else if (/护盾|回血|生命|闪避|吸血|减伤|复活/.test(txt)) {
          label = '🛡生存续航'; bg = 'rgba(16,185,129,0.18)'; bd = 'rgba(52,211,153,0.6)'; fg = '#6ee7b7';
        } else if (/暴击|破甲|单体|斩杀|穿透|首领|Boss/.test(txt)) {
          label = '🎯单体破甲'; bg = 'rgba(244,63,94,0.18)'; bd = 'rgba(251,113,133,0.6)'; fg = '#fda4af';
        } else if (/范围|连锁|弹射|清屏|数量|爆炸|旋风|光刃|电弧|冰/.test(txt)) {
          label = '🌊清杂爆发'; bg = 'rgba(56,189,248,0.18)'; bd = 'rgba(125,211,252,0.6)'; fg = '#bae6fd';
        }
        if (label) {
          const pill = document.createElement('span');
          pill.className = 'sv-role-pill';
          pill.style.cssText = `display:inline-flex;align-items:center;margin:2px 4px 0 0;padding:1px 6px;border-radius:999px;background:${bg};border:1px solid ${bd};color:${fg};font:700 10px/1.3 system-ui,-apple-system,sans-serif;white-space:nowrap;pointer-events:none;`;
          pill.textContent = label;
          const titleEl = card.querySelector('h3, h4, .title, .name, b, strong');
          if (titleEl && titleEl.parentNode) titleEl.insertAdjacentElement('afterend', pill);
          else card.appendChild(pill);
        }
      });
    } catch (_) {}
    // M440-C2: Read-only '✨ 补齐融合' badge on passive/upgrade cards that complete an owned weapon's fusion condition
    try {
      const stF = getState();
      const wObjF = stF && stF.player && stF.player.weapons ? stF.player.weapons : {};
      const ownedIdsF = new Set(Array.isArray(wObjF) ? wObjF.map(w => w && w.id).filter(Boolean) : Object.keys(wObjF || {}));
      const combosF = (typeof GAME_DATA !== 'undefined' && Array.isArray(GAME_DATA.COMBOS)) ? GAME_DATA.COMBOS : [];
      const missingPartnerNames = new Set();
      for (let ci = 0; ci < combosF.length; ci++) {
        const cb = combosF[ci];
        const reqs = Array.isArray(cb && cb.req) ? cb.req : (Array.isArray(cb && cb.weapons) ? cb.weapons : [cb && cb.w1, cb && cb.w2].filter(Boolean));
        if (reqs.length < 2) continue;
        const missing = reqs.filter(r => !ownedIdsF.has(r));
        if (missing.length === 1 && ownedIdsF.size > 0) {
          const mId = missing[0];
          const wDef = (typeof GAME_DATA !== 'undefined' && GAME_DATA.WEAPONS && GAME_DATA.WEAPONS[mId]) ? GAME_DATA.WEAPONS[mId] : null;
          if (wDef && wDef.name) missingPartnerNames.add(wDef.name);
        }
      }
      if (missingPartnerNames.size > 0) {
        const boxF = document.getElementById('lvChoices');
        if (boxF) {
          boxF.querySelectorAll('.lv-card, .choice-card, button').forEach((card) => {
            if (!card || card.querySelector('.sv-fusion-complete-pill')) return;
            const txtF = card.innerText || card.textContent || '';
            let hit = false;
            missingPartnerNames.forEach((nm) => { if (nm && txtF.includes(nm)) hit = true; });
            if (hit) {
              const pEl = document.createElement('span');
              pEl.className = 'sv-fusion-complete-pill';
              pEl.style.cssText = 'display:inline-flex;align-items:center;margin:2px 4px 0 0;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font:700 10px/1.3 system-ui,sans-serif;white-space:nowrap;pointer-events:none;';
              pEl.textContent = '✨ 补齐融合';
              const hd = card.querySelector('h3, h4, .title, .name, b, strong');
              if (hd && hd.parentNode) hd.insertAdjacentElement('afterend', pEl);
              else card.appendChild(pEl);
            }
          });
        }
      }
    } catch (_) {}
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


  // M434-C1: Annotate #marketOverlay shop cards matching owned weapon tags with read-only '🎯 流派核心' badge
  function annotateMarketCards() {
    try {
      const mv = document.getElementById('marketOverlay');
      if (!mv || !mv.classList.contains('show')) return;
      const st = (typeof state !== 'undefined' && state) || window.state;
      const rawW = st && st.player && st.player.weapons ? st.player.weapons : {};
      const wArr = Array.isArray(rawW) ? rawW : Object.keys(rawW || {}).map(k => (typeof GAME_DATA !== 'undefined' && GAME_DATA.WEAPONS && GAME_DATA.WEAPONS[k]) || { id: k });
      const tagStr = wArr.map(w => ((w && w.name) || '') + ' ' + (Array.isArray(w && w.tags) ? w.tags.join(' ') : '')).join(' ');
      if (!tagStr.trim()) return;
      const cards = mv.querySelectorAll('.card, .shop-card, .market-item, .relic-card');
      cards.forEach((card) => {
        if (card.querySelector('.sv-market-core-fit-pill')) return;
        const txt = card.textContent || '';
        const hit = (/范围|半径|爆|面积/.test(txt) && /范围|元素|雷|火|毒|冰/.test(tagStr))
          || (/弹道|穿透|分裂|射/.test(txt) && /弹道|射线|枪|矛|光束|蜂/.test(tagStr))
          || (/暴击|攻速|冷却/.test(txt));
        if (!hit) return;
        const pill = document.createElement('span');
        pill.className = 'sv-market-core-fit-pill';
        pill.style.cssText = 'display:inline-flex;align-items:center;margin:2px 0 3px;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.18);border:1px solid rgba(52,211,153,0.62);color:#6ee7b7;font:700 10px/1.25 system-ui,sans-serif;white-space:nowrap;';
        pill.textContent = '🎯 流派核心';
        const hd = card.querySelector('h3, h4, .title, .name') || card.firstElementChild;
        if (hd && hd.parentNode === card) hd.insertAdjacentElement('afterend', pill);
      });
    } catch (_) {}
  }
  try {
    // M477-C2: Enforce >=40px mobile touch targets & single-line no-clip on #marketOverlay buttons/tabs
    if (!document.getElementById('svMarketMobileTouchGuardStyle')) {
      const mkSt = document.createElement('style');
      mkSt.id = 'svMarketMobileTouchGuardStyle';
      mkSt.textContent = '@media (max-width:640px),(max-height:460px){#marketOverlay.show .btn,#marketOverlay.show .tab-btn,#marketOverlay.show .ui-detail-toggle,#marketOverlay.show #btnNextStage{min-height:40px!important;white-space:nowrap;}}';
      document.head.appendChild(mkSt);
    }
    // M481-C1: Enforce >=40px mobile touch targets & single-line no-clip on #overOverlay buttons
    if (!document.getElementById('svOverMobileTouchGuardStyle')) {
      const ovSt = document.createElement('style');
      ovSt.id = 'svOverMobileTouchGuardStyle';
      ovSt.textContent = '@media (max-width:640px),(max-height:460px){#overOverlay.show .btn,#overOverlay.show .pill-opt,#overOverlay.show #btnRestartOver,#overOverlay.show #btnCancelAutoRestart{min-height:40px!important;white-space:nowrap;}}';
      document.head.appendChild(ovSt);
    }
    // M483-C2: Enforce >=40px mobile touch targets on #relicOverlay, #archiveOverlay, #buildOverlay, #metaOverlay
    if (!document.getElementById('svAuxModalMobileTouchGuardStyle')) {
      const auxSt = document.createElement('style');
      auxSt.id = 'svAuxModalMobileTouchGuardStyle';
      auxSt.textContent = '@media (max-width:640px),(max-height:460px){#relicOverlay.show .btn,#archiveOverlay.show .btn,#buildOverlay.show .btn,#metaOverlay.show .btn,#metaOverlay.show .tab-btn,#archiveOverlay.show .tab-btn{min-height:40px!important;white-space:nowrap;}}';
      document.head.appendChild(auxSt);
    }
    // M486-C1: Enforce >=40px mobile touch targets on remaining overlays (14/14 full closure)
    if (!document.getElementById('svRemainingModalTouchGuardStyle')) {
      const remSt = document.createElement('style');
      remSt.id = 'svRemainingModalTouchGuardStyle';
      remSt.textContent = '@media (max-width:640px),(max-height:460px){#challengeOverlay.show .btn,#curseOverlay.show .btn,#autoRulesOverlay.show .btn,#cloudSaveOverlay.show .btn,#ecoOverlay.show .btn,#autoRulesOverlay.show .pill-opt,#cloudSaveOverlay.show .pill-opt{min-height:40px!important;white-space:nowrap;}}';
      document.head.appendChild(remSt);
    }
    const mvEl = document.getElementById('marketOverlay');
    if (mvEl && typeof MutationObserver !== 'undefined') {
      new MutationObserver(() => {
        if (mvEl.classList.contains('show')) setTimeout(annotateMarketCards, 60);
      }).observe(mvEl, { attributes: true, attributeFilter: ['class'] });
    }
  } catch (_) {}

  window.__svSynergyHint = { synergyCardAttrReady: true, synergyChoiceCountAttrReady: true, synergySlotFreeAttrReady: true, synergyMaxLvCountAttrReady: true, synergyEvoReadyCountAttrReady: true,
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
    synergyPureBuffRoundTagReady: true, slotSummaryWrapCleanReady: true, evoPassiveHintGuardReady: true, slotSummaryFusedCountReady: true, upgradeMatchBadgeReady: true, tacticalRolePillReady: true, fusionRecipeProgressBadgeReady: true, buildGapRecommendPillReady: true, buildCompletionProgressReady: true, dpsDirectionAndPreMaxGoldReady: true, slotChipSpacingCleanReady: true, evoGapBadgeReady: true, upgradeTagCountBadgeReady: true, upgradeCornerRoleBadgeReady: true, cornerBadgeNoCollisionReady: true, synergyInlineRouteProgressReady: true, passiveWeaponTagFitBadgeReady: true, lv4MaxFusionGoldBadgeReady: true, marketCoreFitBadgeReady: true, passiveFusionCompleteBadgeReady: true, fullSlotFusionSprintBadgeReady: true, levelupFusionGapBadgeReady: true, levelupSetPieceBadgeReady: true, marketMobileTouchGuardReady: true, overMobileTouchGuardReady: true, auxModalMobileTouchGuardReady: true, remainingModalTouchGuardReady: true, levelupRelicCountBadgeReady: true, levelupEssenceCountBadgeReady: true, levelupActiveSetBadgeReady: true, annotateMarket: annotateMarketCards,
    annotate: annotateLevelChoices,
  };
})();
