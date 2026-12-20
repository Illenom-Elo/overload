/**
 * Overload Survivor Mode — M14-C2 Level-Up Combo Synergy Hint (sv_synergy_hint.js)
 * Non-blocking enhancement for #levelOverlay: inspects owned weapons and
 * GAME_DATA.COMBO_SKILLS, highlighting any candidate weapon card that can fuse
 * with an already-owned weapon into one of the 48 combo artifacts.
 */
(function () {
  'use strict';
  const _isEn = () => Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
  function _enName(zhName, enProp, fallback) {
    if (enProp && !/[\u4e00-\u9fff]/.test(enProp)) return enProp;
    if (window.__svI18n && typeof window.__svI18n.translateText === 'function' && zhName) {
      const tr = window.__svI18n.translateText(String(zhName));
      if (tr && !/[\u4e00-\u9fff]/.test(tr) && tr.indexOf('Combat Upgrade') === -1) return tr;
    }
    return fallback || 'Artifact';
  }
  // R368 BP-R368-2 [红队·减法]: Connected-node DOM cache for synergy hint lookups
  const _shElCache = Object.create(null);
  function _shGetEl(id) {
    const c = _shElCache[id];
    if (c && c.isConnected) return c;
    const el = document.getElementById(id);
    if (el && el.isConnected) _shElCache[id] = el;
    return el;
  }
  // M713 [红队·减法]: Fold module dynamic <style> tags into shared window.__svInjectCss
  function _svCss(css) {
    if (typeof window.__svInjectCss === 'function') { window.__svInjectCss(css); return; }
    const s = document.createElement('style'); s.textContent = css; (document.head || document.documentElement).appendChild(s);
  }

  // M644 + M705 [红队·减法]: Route node watch through shared window.__svObserveDom (-1 MO)
  const _synWatchers = new Map();
  function watchSynNode(el, obsOpts, cb) {
    if (!el || typeof cb !== 'function' || typeof window.__svObserveDom !== 'function') return;
    let entry = _synWatchers.get(el);
    if (!entry) {
      entry = { cbs: [] };
      window.__svObserveDom(el, obsOpts, function () {
        for (let i = 0; i < entry.cbs.length; i++) {
          try { entry.cbs[i](el); } catch (_) {}
        }
      });
      _synWatchers.set(el, entry);
    }
    entry.cbs.push(cb);
  }

  _svCss(`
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
    .sv-early-pair-ready {
      border-color: #38bdf8 !important;
      box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.65), 0 4px 16px rgba(250, 204, 21, 0.24) !important;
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
  `);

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
    const ov = _shGetEl('levelOverlay');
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
        slotPill.style.cssText = 'display:inline-flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin:2px 6px 6px 0;padding:4px 14px;border-radius:12px;background:rgba(15,23,48,0.85);border:1px solid rgba(125,211,252,0.38);color:#bae6fd;font:700 11px/1.35 system-ui,sans-serif;max-width:100%;box-sizing:border-box;white-space:normal;';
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
      const isEn = !!(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
      const sprintLv5 = (comboCnt >= 2 && maxLvCnt < wCnt) ? (isEn ? ' · 🔥Sprint All Lv.5' : ' · 🔥冲刺全Lv.5满级') : '';
      const fusedLabel = comboCnt > 0
        ? (isEn ? ` · ⚡Fused ×${comboCnt}${fusedStar}` : ` · ⚡超武×${comboCnt}${fusedStar}`)
        : (isEn ? ' · 0 Fused' : ' · 已融合 0 项');
      slotPill.style.whiteSpace = window.innerWidth <= 640 ? 'normal' : 'nowrap';
      slotPill.style.maxWidth = 'calc(100% - 8px)';
      slotPill.style.overflowWrap = 'anywhere';
      slotPill.textContent = isEn
        ? (`Weapons ${wCnt}/6` + (freeCnt > 0 ? ` · ${freeCnt} Free` : ' · Full') + (maxLvCnt > 0 ? ` · Max ${maxLvCnt}` : '') + fusedLabel + sprintLv5)
        : (`武器 ${wCnt}/6` + (freeCnt > 0 ? ` · 剩${freeCnt}位` : ' · 满槽') + (maxLvCnt > 0 ? ` · 满${maxLvCnt}` : '') + fusedLabel + sprintLv5);
      try {
        let fsBadge = _shGetEl('svFullSlotFusionBadge');
        if (freeCnt === 0) {
          if (!fsBadge && slotPill.parentNode) {
            fsBadge = document.createElement('span');
            fsBadge.id = 'svFullSlotFusionBadge';
            fsBadge.style.cssText = 'display:inline-flex;align-items:center;margin-left:6px;padding:1px 7px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font:700 10.5px/1.3 system-ui,sans-serif;white-space:nowrap;';
            slotPill.insertAdjacentElement('afterend', fsBadge);
          }
          if (fsBadge) {
            fsBadge.textContent = isEn ? '⚡ Full · Fuse Now' : '⚡ 满槽冲融合';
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
      compChip.textContent = isEn ? `Build ${buildCompPct}%` : `构筑成型 ${buildCompPct}%`;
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
        routeChip.textContent = isEn
          ? (bestOwned >= bestNeed ? `🔗Synergy Ready ${bestOwned}/${bestNeed}` : `🔗Core Synergy ${bestOwned}/${bestNeed}`)
          : (bestOwned >= bestNeed ? `🔗协同就绪 ${bestOwned}/${bestNeed}` : `🔗核心协同 ${bestOwned}/${bestNeed}`);
        if (bestName) routeChip.title = isEn ? `Top synergy route: ${bestName} (${bestOwned}/${bestNeed})` : `当前最高进度融合路线：${bestName} (${bestOwned}/${bestNeed})`;
        slotPill.appendChild(routeChip);
      } catch (_) {}
      // M474-C2: Active set-piece count micro-badge in level-up header (shown only when >=2 pieces, read-only)
      try {
        const gearsLv = (st && st.player && (st.player.equip || st.player.equippedGears)) || (st && st.equippedGears) || {};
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
            g4.style.pointerEvents = 'none'; const _en4 = Boolean(window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en'); g4.textContent = _en4 ? '🌟 Next Lv: Fusion Ready' : '🌟 下级满级·可融合';
            const hd4 = card.querySelector('.lv-card-head, .lv-card-title, h3, h4') || card.firstElementChild;
            if (hd4 && hd4.parentNode === card) hd4.insertAdjacentElement('afterend', g4);
          }
        } catch (_) {}
      }
      if (!matchedWeapon) {
        if ((needAoe || needBoss) && !card.querySelector('.sv-gap-fill-pill')) {
          const cardTxtG = card.textContent || '';
          const _enGap = _isEn();
          const gapMatch = (needAoe && /范围|清|爆|群|冷却|AoE|Area|CDR/i.test(cardTxtG)) ? (_enGap ? '🎯 Fill Gap · AoE' : '🎯 补齐短板·清杂')
            : ((needBoss && /暴击|伤害|攻速|穿|首领|Crit|DMG|Boss|Pierce/i.test(cardTxtG)) ? (_enGap ? '🎯 Fill Gap · Boss' : '🎯 补齐短板·破甲') : '');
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
            const _enFit = Boolean(window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en');
            const fitTag = (/范围|半径|爆|面积|AoE|Area/i.test(cTxtFit) && /范围|元素|雷|火|毒|冰/.test(ownedTagStr)) ? (_enFit ? '✨ Fits AoE Main' : '✨ 适配范围主武')
              : ((/弹道|穿透|分裂|数量|射|Pierce|Proj/i.test(cTxtFit) && /弹道|射线|枪|矛|光束|蜂/.test(ownedTagStr)) ? (_enFit ? '✨ Fits Proj Main' : '✨ 适配弹道主武')
              : ((/攻速|冷却|暴击|伤害|Crit|DMG|CDR/i.test(cTxtFit) && ownedIds.size >= 1) ? (_enFit ? '✨ Fits Main Build' : '✨ 适配当前主武') : ''));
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
          const _enD = Boolean(window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en');
          const isGoldEco = /黄金|金币|财阀|赏金|Gold|Coin|Tycoon/i.test(cTxtD);
          const dirLbl = isGoldEco ? (_enD ? '💰 Gold DMG' : '💰 经济增伤')
            : (/护盾|护甲|生命|回复|回血|吸血|减伤|复活|Shield|Armor|HP|Regen|Heal|Revive/i.test(cTxtD) ? (_enD ? '🛡️ Sustain' : '🛡生存续航')
            : (/闪避|冷却|迅捷|移速|冲刺|反射|加速|Dodge|CDR|Cooldown|Speed|Dash|Haste|Agility/i.test(cTxtD) ? (_enD ? '⚡ Mobility & CDR' : '⚡机动冷却')
            : (/范围|弹幕|散射|穿透|群|AoE|Spread|Pierce/i.test(cTxtD) ? (_enD ? '⚔️ AoE Clear' : '⚔️ 范围清杂')
            : (/暴击|伤害|攻速|首领|破甲|Crit|DMG|Sunder|Boss/i.test(cTxtD) ? (_enD ? '🎯 Single DPS' : '🎯 单体破甲') : ''))));
          if (dirLbl) {
            const dp = document.createElement('span');
            dp.className = 'sv-dps-dir-pill';
            dp.style.cssText = isGoldEco
              ? 'display:inline-flex;align-items:center;margin:2px 4px 2px 0;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.16);border:1px solid rgba(250,204,21,0.52);color:#fde047;font:600 10px/1.2 system-ui,sans-serif;'
              : 'display:inline-flex;align-items:center;margin:2px 4px 2px 0;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.42);color:#bae6fd;font:600 10px/1.2 system-ui,sans-serif;';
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
          gb.style.pointerEvents = 'none'; const _enG = Boolean(window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en'); gb.textContent = _enG ? (gapToMax === 1 ? '⚡ 1 Lv to Fusion!' : `🔥 ${gapToMax} Lv to Fusion`) : (gapToMax === 1 ? '⚡ 距超武仅差1级' : `🔥 距融合差${gapToMax}级`);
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
            cornerTxt = _isEn() ? '🆕 New Weapon' : '🆕 新武器'; cornerBg = 'rgba(14,165,233,0.22)'; cornerBd = 'rgba(56,189,248,0.65)'; cornerCol = '#bae6fd';
          } else if (curLvNow >= 4 && curLvNow < 8) {
            cornerTxt = _isEn() ? '⚡ Evo Path' : '⚡ 直通超武'; cornerBg = 'rgba(250,204,21,0.22)'; cornerBd = 'rgba(250,204,21,0.72)'; cornerCol = '#fef08a';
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
        fsChip.textContent = _isEn() ? '🔒 Slots Full · Max Owned First' : '🔒 槽位已满 · 建议升满已有武器';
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
        const _enLv = _isEn();
        lvChip.textContent = instantFuse
          ? (_enLv ? `⚡ Ready to Fuse · Lv.${curLv} → 5` : `⚡立即可融 · Lv.${curLv} → Lv.5`)
          : (finalPushLv4 ? (_enLv ? `🔥 1 Lv to Evo · Lv.${curLv} → 5` : `🔥差1级进化·临门一脚 · Lv.${curLv} → Lv.5`)
          : (corePairReady ? (_enLv ? `🔥 Core Pair · Lv.${curLv}` : `🔥核心成型对 · Lv.${curLv}`)
          : (waitPair ? (_enLv ? `⏳ Needs Partner · Lv.${curLv}` : `⏳待配对融合 · Lv.${curLv}`)
          : (hasPendingCombo
          ? (_enLv ? `🔥 1 Lv to Evo · Lv.${curLv} → 5` : `🔥差1级进化 · Lv.${curLv} → Lv.5`)
          : (isMaxUnlock ? (_enLv ? `★ Owned Lv.${curLv} · Max for Evo` : `★ 已持有 Lv.${curLv} · 升满解锁融合`) : (_enLv ? `⬆ Lv.${curLv} → Lv.${curLv + 1}` : `⬆ 已持有 Lv.${curLv} → Lv.${curLv + 1}`))))));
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
          const _enSyn = _isEn();
          const partnerLabel = _enSyn ? _enName(partnerName, weaponsById[partnerId] && weaponsById[partnerId].nameEn, 'Partner') : partnerName;
          const playerLvNow = Number((st && st.player && (st.player.lv || st.player.level)) || 1);
          const isEarlyOneStepPair = !ownedIds.has(matchedWeapon.id) && playerLvNow <= 6 && (!Array.isArray(st.activeCombos) || st.activeCombos.length === 0);
          if (isEarlyOneStepPair) {
            card.classList.add('sv-early-pair-ready');
            chip.classList.add('sv-synergy-pulse');
          }
          const progTag = readyNow
            ? (_enSyn ? ' · 2/2 Ready' : ' · 2/2就绪')
            : (isEarlyOneStepPair
              ? (_enSyn ? ' · 1/2→2/2 Pair' : ' · 差1步凑齐 1/2→2/2')
              : (_enSyn ? ` · ${Math.min(5, selfLvNow)}/5 + ${partnerLabel} Lv.${partnerLv}` : ` · 进度 ${Math.min(5, selfLvNow)}/5 + ${partnerName}Lv.${partnerLv}`));
          chip.textContent = _enSyn
            ? `${readyNow ? '🔥' : (isEarlyOneStepPair ? '⚡ 1-Step Pair → ' : '✨ Fuse → ')}${_enName(cb.name, cb.nameEn, 'Fusion Artifact')}${progTag}`
            : `${readyNow ? '🔥' : (isEarlyOneStepPair ? '⚡ 凑齐融合→' : '✨ 融合→')}${cb.name}${progTag}`;
          const zeroCombos = !Array.isArray(st.activeCombos) || st.activeCombos.length === 0;
          if (readyNow && zeroCombos && !card.querySelector('.sv-first-evo-crown')) {
            const crown = document.createElement('span');
            crown.className = 'sv-first-evo-crown';
            crown.textContent = _isEn() ? '👑 1st Fusion' : '👑首把超武';
            chip.appendChild(crown);
          }
          const head = card.querySelector('.lv-card-head, .lv-card-title, h3, h4') || card.firstElementChild;
          if (head && !head.querySelector('.sv-upgrade-match-badge')) {
            const mb = document.createElement('span');
            mb.className = 'sv-upgrade-match-badge' + (readyNow ? ' evo-now' : '');
            mb.textContent = _isEn() ? (readyNow ? '⚡ Evo Ready' : '✦ Core Match') : (readyNow ? '⚡可进化' : '✦契合主武');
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
      const _enGapH = _isEn();
      let gapText = _enGapH ? 'Passives Only · Boost Core Stats' : '本轮纯被动 · 优先补强核心属性';
      const activeSet = new Set(Array.isArray(st.activeCombos) ? st.activeCombos : []);
      for (const cb of combos) {
        if (!cb || activeSet.has(cb.id) || !Array.isArray(cb.req) || cb.req.length < 2) continue;
        const [a, b] = cb.req;
        const hasA = ownedIds.has(a);
        const hasB = ownedIds.has(b);
        if (hasA !== hasB) {
          const missId = hasA ? b : a;
          const missName = (weaponsById[missId] && weaponsById[missId].name) || missId;
          const missLabel = _enGapH ? _enName(missName, weaponsById[missId] && weaponsById[missId].nameEn, 'Partner') : missName;
          gapText = _enGapH ? `Passives Only · Watch for [${missLabel}] → ${_enName(cb.name, cb.nameEn, 'Fusion Artifact')}` : `本轮纯被动 · 后续留意【${missName}】可合 ${cb.name}`;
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
        sp.style.maxWidth = '100%';
        sp.style.overflowWrap = 'anywhere';
        const _enSp = _isEn();
        // R425 BP-R425-1 [蓝队·增值]: Closest Core Fusion Countdown inside existing #svSlotSummaryPill (0 new persistent combat DOM)
        try {
          const _pwMap = (st && st.player && st.player.weapons) || {};
          const _actSet = new Set(Array.isArray(st.activeCombos) ? st.activeCombos : []);
          let _bestCd = null;
          for (let ci = 0; ci < combos.length; ci++) {
            const cb = combos[ci];
            if (!cb || _actSet.has(cb.id) || !Array.isArray(cb.req) || cb.req.length < 2) continue;
            const [a, b] = cb.req;
            const hasA = ownedIds.has(a), hasB = ownedIds.has(b);
            if (!hasA && !hasB) continue;
            const lvA = hasA ? Math.max(1, Number((_pwMap[a] && _pwMap[a].lv) || 1)) : 0;
            const lvB = hasB ? Math.max(1, Number((_pwMap[b] && _pwMap[b].lv) || 1)) : 0;
            const lvGap = Math.max(0, 8 - lvA) + Math.max(0, 8 - lvB);
            const bothOwned = hasA && hasB;
            if (!_bestCd || (bothOwned && !_bestCd.bothOwned) || (bothOwned === _bestCd.bothOwned && lvGap < _bestCd.lvGap)) {
              _bestCd = { id: cb.id, name: cb.name, nameEn: _enName(cb.name, cb.nameEn, 'Fusion'), lvGap: lvGap, bothOwned: bothOwned };
            }
          }
          if (_bestCd) {
            sp.setAttribute('data-fusion-lv-gap', String(_bestCd.lvGap));
            const _cdTxt = _bestCd.lvGap === 0
              ? (_enSp ? ` · ⚡ ${_bestCd.nameEn} Ready!` : ` · ⚡${_bestCd.name}可融合`)
              : (_enSp ? ` · ⚡ ${_bestCd.lvGap} Lv to ${_bestCd.nameEn}` : ` · ⚡距${_bestCd.name}仅差${_bestCd.lvGap}级`);
            if (!sp.textContent.includes(_cdTxt.trim())) sp.textContent += _cdTxt;
          }
        } catch (_) {}
        // R425 [红队·减法]: Consolidated 9 sprawling ZH-only suffixes into 1 concise bilingual priority tag
        if (freeSlots === 1 && annotated > 0) {
          const _t1 = _enSp ? ' · ⚡Save Last Slot' : ' · ⚡最后1槽留给融合';
          if (!sp.textContent.includes(_t1.trim())) sp.textContent += _t1;
        } else if (instantFuseCount >= 2) {
          const _t2 = _enSp ? ' · ⚡Twin Fusion' : ' · ⚡双神齐发';
          if (!sp.textContent.includes(_t2.trim())) sp.textContent += _t2;
        } else if (annotated >= 3 || prioCount >= 3) {
          const _t3 = _enSp ? ' · 🌟Gold Pool' : ' · 🌟全优金池';
          if (!sp.textContent.includes(_t3.trim())) sp.textContent += _t3;
        } else if (annotated >= 2 || prioCount >= 2) {
          const _t4 = _enSp ? ' · ✨Dual Prio' : ' · ✨双高优任选';
          if (!sp.textContent.includes(_t4.trim())) sp.textContent += _t4;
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
        // M506-C2 & M512-C2: Read-only critRate & defense (damageReduction/dodge) micro-badges matching index.html:8678-8680 (never mutates vaultGears)
        try {
          const pStS = st && st.player && st.player.stats;
          if (pStS) {
            const crRaw = Number(pStS.critRate || 0);
            const crPct = Math.round(crRaw > 1 ? crRaw : crRaw * 100);
            if (crPct >= 1 && !sp.textContent.includes('🎯暴击')) {
              sp.textContent += ` · 🎯暴击${crPct}%`;
            }
            const drPct = Math.round(Number(pStS.damageReduction || 0) * 100);
            const dgPct = Math.round(Number(pStS.dodge || 0));
            if ((drPct >= 1 || dgPct >= 1) && !sp.textContent.includes('🛡减')) {
              sp.textContent += ` · 🛡减${drPct}%/闪${dgPct}%`;
            }
            const msVal = Math.round(Number(pStS.moveSpeed || 0));
            if (msVal >= 1 && !sp.textContent.includes('👟移速')) {
              sp.textContent += ` · 👟移速${msVal}`;
            }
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
            const _wSrc = (st.player && st.player.weapons) || st.weapons; (Array.isArray(_wSrc) ? _wSrc : Object.keys(_wSrc || {}).map((k) => Object.assign({ id: k }, _wSrc[k]))).forEach((w) => { if (w && w.id) lvMap[w.id] = Number(w.lv || w.level || 1); });
            return recs.some((r) => r && !activeSet.has(r.id) && Array.isArray(r.requires) && r.requires.length >= 2 && (lvMap[r.requires[0]] || 0) >= 5 && (lvMap[r.requires[1]] || 0) >= 5);
          } catch (_) { return false; }
        })();
        if (dualLv5Ready && !sp.textContent.includes('双五待融')) {
          sp.textContent += ' · 🔥双五待融';
        }
        const _wSrcLen = (st.player && st.player.weapons) || st.weapons; const wLenNow = Array.isArray(_wSrcLen) ? _wSrcLen.length : (_wSrcLen && typeof _wSrcLen === 'object' ? Object.keys(_wSrcLen).length : 0);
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
        if (!card || card.querySelector('.sv-role-pill, .sv-dps-dir-pill')) return;
        const txt = (card.innerText || card.textContent || '');
        if (!txt.trim()) return;
        const _enR = Boolean(window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en');
        let label = '', bg = '', bd = '', fg = '';
        if (/融合|超武|神器|进化|Fusion|Artifact/i.test(txt)) {
          label = _enR ? '⚡Fusion Evo' : '⚡超武质变'; bg = 'rgba(250,204,21,0.18)'; bd = 'rgba(250,204,21,0.65)'; fg = '#fef08a';
        } else if (/黄金|金币|财阀|赏金|Gold|Coin|Tycoon/i.test(txt)) {
          label = _enR ? '💰Gold DMG' : '💰经济增伤'; bg = 'rgba(250,204,21,0.18)'; bd = 'rgba(250,204,21,0.62)'; fg = '#fde047';
        } else if (/护盾|护甲|回血|回复|生命|吸血|减伤|复活|Shield|Armor|Heal|Regen|HP|Revive/i.test(txt)) {
          label = _enR ? '🛡Sustain' : '🛡生存续航'; bg = 'rgba(16,185,129,0.18)'; bd = 'rgba(52,211,153,0.6)'; fg = '#6ee7b7';
        } else if (/闪避|冷却|迅捷|移速|冲刺|反射|加速|Dodge|CDR|Cooldown|Speed|Dash|Haste|Agility/i.test(txt)) {
          label = _enR ? '⚡Mobility/CDR' : '⚡机动冷却'; bg = 'rgba(56,189,248,0.18)'; bd = 'rgba(125,211,252,0.62)'; fg = '#7dd3fc';
        } else if (/暴击|破甲|单体|斩杀|穿透|首领|Boss|Crit|Sunder|Pierce/i.test(txt)) {
          label = _enR ? '🎯Single DPS' : '🎯单体破甲'; bg = 'rgba(244,63,94,0.18)'; bd = 'rgba(251,113,133,0.6)'; fg = '#fda4af';
        } else if (/范围|连锁|弹射|清屏|数量|爆炸|旋风|光刃|电弧|冰|AoE|Chain|Arc|Frost|Nova/i.test(txt)) {
          label = _enR ? '🌊AoE Burst' : '🌊清杂爆发'; bg = 'rgba(56,189,248,0.18)'; bd = 'rgba(125,211,252,0.6)'; fg = '#bae6fd';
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
        const boxF = _shGetEl('lvChoices');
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
              pEl.textContent = _isEn() ? '✨ Completes Fusion' : '✨ 补齐融合';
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

  const ov = _shGetEl('levelOverlay');
  let _synAnnotTimer = null;
  let _synAnnotRunning = false;
  function scheduleAnnotateLevelChoices() {
    if (_synAnnotRunning || _synAnnotTimer) return;
    _synAnnotTimer = setTimeout(() => {
      _synAnnotTimer = null;
      if (!ov || !ov.classList.contains('show')) return;
      _synAnnotRunning = true;
      try {
        annotateLevelChoices();
        if (window.__svSynergyHint && typeof window.__svSynergyHint.annotateLevelSetSynergy === 'function') {
          window.__svSynergyHint.annotateLevelSetSynergy();
        }
      } finally { _synAnnotRunning = false; }
    }, 30);
  }
  if (ov) {
    const runLv = function () { if (ov.classList.contains('show')) scheduleAnnotateLevelChoices(); };
    watchSynNode(ov, { attributes: true, attributeFilter: ['class', 'style'] }, runLv);
    watchSynNode(_shGetEl('lvChoices'), { childList: true }, runLv);
  }


  // M434-C1: Annotate #marketOverlay shop cards matching owned weapon tags with read-only '🎯 流派核心' badge
  function annotateMarketCards() {
    try {
      const mv = _shGetEl('marketOverlay');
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
        pill.textContent = _isEn() ? '🎯 Build Core' : '🎯 流派核心';
        const hd = card.querySelector('h3, h4, .title, .name') || card.firstElementChild;
        if (hd && hd.parentNode === card) hd.insertAdjacentElement('afterend', pill);
      });
    } catch (_) {}
  }
  try {
    // M477-C2: Enforce >=40px mobile touch targets & single-line no-clip on #marketOverlay buttons/tabs
    _svCss('@media (max-width:640px),(max-height:460px){#marketOverlay.show .btn,#marketOverlay.show .tab-btn,#marketOverlay.show .ui-detail-toggle,#marketOverlay.show #btnNextStage{min-height:40px!important;white-space:nowrap;}}');
    // M481-C1: Enforce >=40px mobile touch targets & single-line no-clip on #overOverlay buttons
    _svCss('@media (max-width:640px),(max-height:460px){#overOverlay.show .btn,#overOverlay.show .pill-opt,#overOverlay.show #btnRestartOver,#overOverlay.show #btnCancelAutoRestart{min-height:40px!important;white-space:nowrap;}}');
    // M483-C2: Enforce >=40px mobile touch targets on #relicOverlay, #archiveOverlay, #buildOverlay, #metaOverlay
    _svCss('@media (max-width:640px),(max-height:460px){#relicOverlay.show .btn,#archiveOverlay.show .btn,#buildOverlay.show .btn,#metaOverlay.show .btn,#metaOverlay.show .tab-btn,#archiveOverlay.show .tab-btn{min-height:40px!important;white-space:nowrap;}}');
    // M486-C1: Enforce >=40px mobile touch targets on remaining overlays (14/14 full closure)
    _svCss('@media (max-width:640px),(max-height:460px){#challengeOverlay.show .btn,#curseOverlay.show .btn,#autoRulesOverlay.show .btn,#cloudSaveOverlay.show .btn,#ecoOverlay.show .btn,#autoRulesOverlay.show .pill-opt,#cloudSaveOverlay.show .pill-opt{min-height:40px!important;white-space:nowrap;}}');
    watchSynNode(_shGetEl('marketOverlay'), { attributes: true, attributeFilter: ['class', 'style'] }, function (el) {
      if (el.classList.contains('show')) setTimeout(annotateMarketCards, 60);
    });
  } catch (_) {}

  window.__svSynergyHint = { decorate: annotateLevelChoices, synergyCardAttrReady: true, synergyChoiceCountAttrReady: true, synergySlotFreeAttrReady: true, synergyMaxLvCountAttrReady: true, synergyEvoReadyCountAttrReady: true,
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
    synergyPureBuffRoundTagReady: true, slotSummaryWrapCleanReady: true, evoPassiveHintGuardReady: true, slotSummaryFusedCountReady: true, upgradeMatchBadgeReady: true, tacticalRolePillReady: true, fusionRecipeProgressBadgeReady: true, buildGapRecommendPillReady: true, buildCompletionProgressReady: true, dpsDirectionAndPreMaxGoldReady: true, slotChipSpacingCleanReady: true, evoGapBadgeReady: true, upgradeTagCountBadgeReady: true, upgradeCornerRoleBadgeReady: true, cornerBadgeNoCollisionReady: true, synergyInlineRouteProgressReady: true, passiveWeaponTagFitBadgeReady: true, lv4MaxFusionGoldBadgeReady: true, marketCoreFitBadgeReady: true, passiveFusionCompleteBadgeReady: true, fullSlotFusionSprintBadgeReady: true, levelupFusionGapBadgeReady: true, levelupSetPieceBadgeReady: true, marketMobileTouchGuardReady: true, overMobileTouchGuardReady: true, auxModalMobileTouchGuardReady: true, remainingModalTouchGuardReady: true, levelupRelicCountBadgeReady: true, levelupEssenceCountBadgeReady: true, levelupActiveSetBadgeReady: true, levelupCritRateBadgeReady: true, levelupDefenseBadgeReady: true, levelupMoveSpeedBadgeReady: true, annotateMarket: annotateMarketCards,
    levelCardOneAwayFusionReady: true,
    fusionCountdownPillReady: true,
    getClosestFusionCountdown: function (stOpt) {
      try {
        const st = stOpt || ((typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state);
        const gd = (typeof GAME_DATA !== 'undefined' && GAME_DATA) || window.GAME_DATA;
        if (!st || !st.player || !gd || !Array.isArray(gd.COMBO_SKILLS)) return null;
        const pw = st.player.weapons || {};
        const owned = new Set(Object.keys(pw));
        const act = new Set(Array.isArray(st.activeCombos) ? st.activeCombos : []);
        let best = null;
        for (let i = 0; i < gd.COMBO_SKILLS.length; i++) {
          const cb = gd.COMBO_SKILLS[i];
          if (!cb || act.has(cb.id) || !Array.isArray(cb.req) || cb.req.length < 2) continue;
          const [a, b] = cb.req;
          const hasA = owned.has(a), hasB = owned.has(b);
          if (!hasA && !hasB) continue;
          const lvA = hasA ? Math.max(1, Number((pw[a] && pw[a].lv) || 1)) : 0;
          const lvB = hasB ? Math.max(1, Number((pw[b] && pw[b].lv) || 1)) : 0;
          const lvGap = Math.max(0, 8 - lvA) + Math.max(0, 8 - lvB);
          const bothOwned = hasA && hasB;
          if (!best || (bothOwned && !best.bothOwned) || (bothOwned === best.bothOwned && lvGap < best.lvGap)) {
            const enLbl = _enName(cb.name, cb.nameEn, 'Fusion');
            best = {
              id: cb.id,
              name: cb.name,
              nameEn: enLbl,
              lvGap: lvGap,
              bothOwned: bothOwned,
              textZh: lvGap === 0 ? `⚡${cb.name}可融合` : `⚡距${cb.name}仅差${lvGap}级`,
              textEn: lvGap === 0 ? `⚡ ${enLbl} Ready!` : `⚡ ${lvGap} Lv to ${enLbl}`,
              zeroCombatDom: true
            };
          }
        }
        return best;
      } catch (_) { return null; }
    },
    rt275StrictFusionCardMatchReady: true,
    annotateOneAwayFusionCards: function (ownedIds) {
      try {
        document.querySelectorAll('#levelOverlay .sv-lvl-one-away-tag').forEach((el) => el.remove());
        const hint = window.__svBuildHud && window.__svBuildHud.getOneAwayFusionHint
          ? window.__svBuildHud.getOneAwayFusionHint(ownedIds)
          : null;
        if (!hint || !hint.missing) return { annotated: 0, hint: null };
        const cards = document.querySelectorAll('#levelOverlay .choice-card, #levelOverlay .card, #levelOverlay [data-choice-id], #levelOverlay [data-weapon]');
        let annotated = 0;
        const needLow = String(hint.missing).toLowerCase();
        const aliasMap = {
          pulse_repeater: ['pulse_repeater', '脉冲主炮', '脉冲'],
          arc_coil: ['arc_coil', '连锁电弧', '电弧'],
          plasma_orbit: ['plasma_orbit', '环绕光刃', '光刃'],
          frost_nova: ['frost_nova', '极寒', '冰核', '冻光束'],
          rail_sniper: ['rail_sniper', '磁轨', '狙击'],
          void_lance: ['void_lance', '虚空长枪', '虚空', '裂隙'],
          aegis_hammer: ['aegis_hammer', '圣盾战锤', '战锤'],
          solar_flare: ['solar_flare', '炽阳', '烈阳']
        };
        const tokens = aliasMap[needLow] || [needLow];
        for (let i = 0; i < cards.length; i++) {
          const c = cards[i];
          const txt = ((c.textContent || '') + ' ' + (c.dataset ? (c.dataset.id || c.dataset.choiceId || c.dataset.weapon || '') : '')).toLowerCase();
          if (tokens.some((tk) => txt.includes(tk))) {
            const tag = document.createElement('span');
            tag.className = 'sv-lvl-one-away-tag';
            tag.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.68);color:#fef08a;font:700 10.5px/1.25 system-ui,sans-serif;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:middle;';
            tag.textContent = (_isEn() ? '⚡ 1 Away · ' : '⚡差1件融合·') + (hint.target || hint.label || '');
            c.appendChild(tag);
            annotated++;
          }
        }
        return { annotated: annotated, hint: hint };
      } catch (_) { return { annotated: 0, hint: null }; }
    },
    levelSetSynergyMicroBadgeReady: true,
    annotateLevelSetSynergy: function (activeSets) {
      try {
        let rawSets = Array.isArray(activeSets) && activeSets.length ? activeSets.slice() : [];
        if (!rawSets.length) {
          const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
          const gearLists = [
            st && st.player && st.player.equip,
            st && st.player && st.player.equippedGears,
            st && st.player && st.player.gears,
            st && st.equippedGears,
            st && st.gears
          ];
          gearLists.forEach(function (gl) {
            if (!gl) return;
            const vals = Array.isArray(gl) ? gl : Object.values(gl);
            vals.forEach(function (g) {
              if (!g || typeof g !== 'object') return;
              if (g.setName) rawSets.push(g.setName);
              if (g.set) rawSets.push(g.set);
              if (g.setId) rawSets.push(g.setId);
            });
          });
        }
        const sets = Array.from(new Set(rawSets.map(function (s) { return String(s || '').trim().toLowerCase(); }).filter(function (s) { return s.length >= 2; })));
        if (!sets.length) return { annotated: 0, readOnly: true };
        const ov = _shGetEl('levelOverlay');
        if (!ov) return { annotated: 0, readOnly: true };
        ov.querySelectorAll('.sv-lvl-set-syn-badge').forEach(function (n) { n.remove(); });
        const cards = ov.querySelectorAll('#lvChoices > button, #lvChoices > div, .choice-card, .choice, .level-card, .upgrade-card, #levelChoices > button, #levelChoices > div');
        let annotated = 0;
        cards.forEach(function (c) {
          const txt = ((c.textContent || '') + ' ' + (c.dataset ? (c.dataset.set || c.dataset.tags || '') : '')).toLowerCase();
          if (sets.some(function (tk) { return txt.includes(tk); })) {
            const tag = document.createElement('span');
            tag.className = 'sv-lvl-set-syn-badge';
            tag.setAttribute('data-readonly', 'true');
            tag.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.22);border:1px solid rgba(52,211,153,0.72);color:#a7f3d0;font:700 10.5px/1.25 system-ui,sans-serif;white-space:nowrap;vertical-align:middle;';
            tag.textContent = _isEn() ? '🧩 Set Synergy' : '🧩套装协同';
            c.appendChild(tag);
            annotated++;
          }
        });
        return { annotated: annotated, readOnly: true };
      } catch (_) { return { annotated: 0, readOnly: true }; }
    },
    marketSynergyHighlightReady: true,
    annotateMarketSynergyCards: function (ownedWeapons) {
      try {
        const ov = _shGetEl('marketOverlay');
        const panel = ov ? ov.querySelector('.panel') : null;
        if (!panel) return { rendered: false, readOnly: true, matched: 0 };
        const st = window.__SV_STATE__ || window.state;
        const weapons = Array.isArray(ownedWeapons) && ownedWeapons.length ? ownedWeapons : (st && Array.isArray(st.weapons) ? st.weapons.map(function (w) { return String(w.name || w.id || ''); }) : ['磁轨炮', '脉冲主炮']);
        const tokens = weapons.map(function (w) { return String(w).toLowerCase(); }).filter(Boolean);
        let matched = 0;
        const cards = ov.querySelectorAll('.market-item, .shop-card, #marketGrid > div, #marketList > div, .item-card');
        cards.forEach(function (c) {
          const txt = (c.textContent || '').toLowerCase();
          const hit = tokens.some(function (tk) { return tk.length >= 2 && txt.includes(tk); }) || txt.includes('暴击') || txt.includes('攻速') || txt.includes('冷却');
          if (hit) {
            matched++;
            if (!c.querySelector('.sv-market-synergy-tag')) {
              const badge = document.createElement('span');
              badge.className = 'sv-market-synergy-tag';
              badge.setAttribute('data-readonly', 'true');
              badge.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.2);border:1px solid rgba(250,204,21,0.68);color:#fef08a;font:700 10.5px/1.25 system-ui,sans-serif;white-space:nowrap;';
              badge.textContent = _isEn() ? '⚡ Build Match' : '⚡流派共鸣';
              c.appendChild(badge);
            }
          }
        });
        // M729 [红队·减法]: Only render #svMarketSynergyBanner when matched > 0 (hide 0-match noise strip)
        let banner = _shGetEl('svMarketSynergyBanner');
        if (matched <= 0) {
          if (banner) banner.style.display = 'none';
        } else {
          if (!banner) {
            banner = document.createElement('div');
            banner.id = 'svMarketSynergyBanner';
            banner.setAttribute('data-readonly', 'true');
            banner.style.cssText = 'margin:6px 0 4px;padding:5px 10px;border-radius:8px;background:rgba(30,41,59,0.78);border:1px solid rgba(250,204,21,0.42);color:#fef08a;font:700 11.5px/1.35 system-ui,sans-serif;max-width:100%;box-sizing:border-box;';
            const head = panel.querySelector('.panel-head');
            if (head && head.nextSibling) panel.insertBefore(banner, head.nextSibling);
            else panel.appendChild(banner);
          }
          banner.style.display = 'block';
          banner.textContent = _isEn() ? ('⚡ Build Resonance · ' + matched + ' Matching Items') : ('⚡ 流派共鸣 · 命中 ' + matched + ' 件契合商品');
        }
        return { rendered: true, readOnly: true, matched: matched, weaponCount: tokens.length };
      } catch (_) { return { rendered: false, readOnly: true, matched: 0 }; }
    },
    pauseBuildDiagnosticReady: true,
    renderPauseBuildDiagnostic: function () {
      try {
        const ov = _shGetEl('pauseOverlay');
        const panel = ov ? (ov.querySelector('.panel') || ov.firstElementChild) : null;
        if (!panel) return { rendered: false, readOnly: true };
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const pl = st.player || {};
        const crit = Number(pl.crit || pl.critRate || 0);
        const spd = Number(pl.speed || pl.spd || 220);
        const hpRatio = (pl.maxHp > 0) ? (Number(pl.hp || 0) / Number(pl.maxHp)) : 1;
        let advice = _isEn() ? 'Balanced · Push main weapon fusion & 4pc set bonus' : '攻防均衡 · 优先推进主武器融合与套装 4 件质变';
        if (hpRatio < 0.45) advice = _isEn() ? 'Low HP · Add shield/DR or save Dash i-frames' : '生存偏紧 · 建议优先补护盾/减伤或留好冲刺无敌帧';
        else if (crit < 0.25) advice = _isEn() ? 'Low Crit · Pick Crit/Atk Speed on next level-up' : '暴击偏低 · 下次升级可优先拿暴击/攻速放大输出';
        else if (spd < 200) advice = _isEn() ? 'Low Speed · Boost Move Speed to weave bullet storms' : '机动偏慢 · 建议补移速以提升高密弹幕走位容错';
        // M729 [红队·减法]: Remove QA '只读诊断' jargon and nest #svPauseBuildDiagStrip inside #svPauseMoreStats when available
        let strip = _shGetEl('svPauseBuildDiagStrip');
        const moreHost = document.getElementById('svPauseMoreStats');
        if (!strip) {
          strip = document.createElement('div');
          strip.id = 'svPauseBuildDiagStrip';
          strip.setAttribute('data-readonly', 'true');
          strip.style.cssText = 'margin:4px 0 2px;padding:4px 9px;border-radius:8px;background:rgba(15,23,42,0.78);border:1px solid rgba(125,211,252,0.38);color:#e0f2fe;font:700 11px/1.35 system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;box-sizing:border-box;';
        }
        const buildBox = _shGetEl('pauseBuildPanel');
        if (moreHost) {
          if (strip.parentNode !== moreHost) moreHost.appendChild(strip);
        } else if (buildBox && buildBox.parentNode === panel) {
          if (strip.parentNode !== panel) buildBox.insertAdjacentElement('afterend', strip);
        } else if (!strip.parentNode) {
          panel.appendChild(strip);
        }
        strip.textContent = (_isEn() ? '🧭 Build Tip · ' : '🧭 构筑建议 · ') + advice;
        return { rendered: true, readOnly: true, advice: advice };
      } catch (_) { return { rendered: false, readOnly: true }; }
    },
    curseRiskRewardReady: true,
    annotateCurseRiskReward: function () {
      try {
        const ov = _shGetEl('curseOverlay');
        if (!ov) return { annotated: 0, readOnly: true };
        ov.querySelectorAll('.sv-curse-risk-badge').forEach(function (n) { n.remove(); });
        const cards = ov.querySelectorAll('#curseChoices > button, #curseChoices > div, .choice-card, .curse-card');
        let annotated = 0;
        cards.forEach(function (c) {
          const txt = (c.textContent || '');
          const isHighRisk = /暴伤|攻击|双倍|狂暴|极限|伤害|\+\d{2,}%/.test(txt);
          const tag = document.createElement('span');
          tag.className = 'sv-curse-risk-badge';
          tag.setAttribute('data-readonly', 'true');
          tag.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:' + (isHighRisk ? 'rgba(244,63,94,0.22)' : 'rgba(56,189,248,0.2)') + ';border:1px solid ' + (isHighRisk ? 'rgba(251,113,133,0.78)' : 'rgba(125,211,252,0.72)') + ';color:' + (isHighRisk ? '#fecdd3' : '#bae6fd') + ';font:700 10.5px/1.25 system-ui,sans-serif;white-space:nowrap;vertical-align:middle;';
          tag.textContent = _isEn() ? (isHighRisk ? '🔥 High Risk/Reward' : '⚖ Steady Gain') : (isHighRisk ? '🔥高风险高回报' : '⚖稳健收益');
          c.appendChild(tag);
          annotated++;
        });
        return { annotated: annotated, readOnly: true };
      } catch (_) { return { annotated: 0, readOnly: true }; }
    },
    relicCoreSynergyReady: true,
    annotateRelicWeaponSynergy: function (ownedWeapons) {
      try {
        const ov = _shGetEl('relicOverlay');
        if (!ov) return { annotated: 0, readOnly: true };
        ov.querySelectorAll('.sv-relic-weapon-syn-badge').forEach(function (n) { n.remove(); });
        let rawW = Array.isArray(ownedWeapons) && ownedWeapons.length ? ownedWeapons.slice() : [];
        if (!rawW.length) {
          const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
          const pw = st && st.player && st.player.weapons ? st.player.weapons : (st && st.weapons ? st.weapons : null);
          if (Array.isArray(pw)) {
            pw.forEach(function (w) { if (w) rawW.push(w.name || w.id || ''); });
          } else if (pw && typeof pw === 'object') {
            Object.keys(pw).forEach(function (k) {
              const def = (typeof GAME_DATA !== 'undefined' && GAME_DATA.WEAPONS && GAME_DATA.WEAPONS[k]) || null;
              rawW.push(def && def.name ? def.name : k);
            });
          }
        }
        const tokens = Array.from(new Set(rawW.map(function (w) { return String(w || '').trim().toLowerCase(); }).filter(function (w) { return w.length >= 2; })));
        if (!tokens.length) return { annotated: 0, readOnly: true };
        const cards = ov.querySelectorAll('#relicChoices > button, #relicChoices > div, .choice-card, .relic-card');
        let annotated = 0;
        cards.forEach(function (c) {
          const txt = ((c.textContent || '') + ' ' + (c.dataset ? (c.dataset.weapon || c.dataset.tags || '') : '')).toLowerCase();
          if (tokens.some(function (tk) { return txt.includes(tk); })) {
            const tag = document.createElement('span');
            tag.className = 'sv-relic-weapon-syn-badge';
            tag.setAttribute('data-readonly', 'true');
            tag.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(168,85,247,0.24);border:1px solid rgba(192,132,252,0.78);color:#e9d5ff;font:700 10.5px/1.25 system-ui,sans-serif;white-space:nowrap;vertical-align:middle;';
            tag.textContent = _isEn() ? '✨ Core Synergy' : '✨核心武器联动';
            c.appendChild(tag);
            annotated++;
          }
        });
        return { annotated: annotated, readOnly: true };
      } catch (_) { return { annotated: 0, readOnly: true }; }
    },
    annotate: annotateLevelChoices,
  };
  try {
    watchSynNode(_shGetEl('marketOverlay'), { attributes: true, attributeFilter: ['class', 'style'] }, function (el) {
      const cs = getComputedStyle(el);
      if (cs.display !== 'none' && cs.visibility !== 'hidden' && window.__svSynergyHint && window.__svSynergyHint.annotateMarketSynergyCards) {
        window.__svSynergyHint.annotateMarketSynergyCards();
      }
    });
    const rOv = _shGetEl('relicOverlay');
    const runRelicAnnot = function () {
      if (rOv && rOv.classList.contains('show') && window.__svSynergyHint && window.__svSynergyHint.annotateRelicWeaponSynergy) {
        window.__svSynergyHint.annotateRelicWeaponSynergy();
      }
    };
    watchSynNode(rOv, { attributes: true, attributeFilter: ['class', 'style'] }, runRelicAnnot);
    watchSynNode(document.getElementById('relicChoices'), { childList: true }, runRelicAnnot);
    const cOv = _shGetEl('curseOverlay');
    const runCurseAnnot = function () {
      if (cOv && cOv.classList.contains('show') && window.__svSynergyHint && window.__svSynergyHint.annotateCurseRiskReward) {
        window.__svSynergyHint.annotateCurseRiskReward();
      }
    };
    watchSynNode(cOv, { attributes: true, attributeFilter: ['class', 'style'] }, runCurseAnnot);
    watchSynNode(document.getElementById('curseChoices'), { childList: true }, runCurseAnnot);
    watchSynNode(_shGetEl('pauseOverlay'), { attributes: true, attributeFilter: ['class', 'style'] }, function (el) {
      if (el.classList.contains('show') && window.__svSynergyHint && window.__svSynergyHint.renderPauseBuildDiagnostic) {
        window.__svSynergyHint.renderPauseBuildDiagnostic();
      }
    });
  } catch (_) {}

  // M613: Level-up overlay (#levelOverlay) read-only "1 level away from weapon fusion" highlight badge
  try {
    window.SurvivorModules = window.SurvivorModules || {};
    window.SurvivorModules.synergyHint = window.SurvivorModules.synergyHint || {};
    window.SurvivorModules.synergyHint.oneAwayFusionBadgeReady = true;
    window.SurvivorModules.synergyHint.annotateLevelOneAwayFusion = function (mockNearNames) {
      try {
        const ov = _shGetEl('levelOverlay');
        if (!ov) return { annotated: 0, readOnly: true };
        ov.querySelectorAll('.sv-m613-oneaway-badge').forEach(function (n) { n.remove(); });
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const gdWep = (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.WEAPONS) ? GAME_DATA.WEAPONS : {};
        const nearSet = new Set(Array.isArray(mockNearNames) ? mockNearNames : []);
        if (!nearSet.size && st.player && st.player.weapons && typeof st.player.weapons === 'object') {
          Object.entries(st.player.weapons).forEach(function (kv) {
            const wid = kv[0], w = kv[1];
            const lv = Number((w && (w.lv || w.level)) || 0);
            if (lv >= 4 && lv < 6) {
              const nm = (gdWep[wid] && gdWep[wid].name) ? gdWep[wid].name : wid;
              if (nm) nearSet.add(nm);
            }
          });
        }
        const cards = ov.querySelectorAll('#lvChoices > button, #lvChoices > div, .choice-card');
        let annotated = 0;
        cards.forEach(function (c) {
          const txt = c.textContent || '';
          let hit = false;
          nearSet.forEach(function (nm) { if (nm && txt.includes(nm)) hit = true; });
          if (!hit) return;
          const b = document.createElement('span');
          b.className = 'sv-m613-oneaway-badge';
          b.setAttribute('data-readonly', 'true');
          b.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.78);color:#fef08a;font:700 10.5px/1.25 system-ui,sans-serif;white-space:nowrap;vertical-align:middle;';
          b.style.pointerEvents = 'none'; const _en613 = Boolean(window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en'); b.textContent = _en613 ? '⚡ 1 Lv to Fusion!' : '🔥临近满级融合';
          c.appendChild(b);
          annotated++;
        });
        return { annotated: annotated, readOnly: true };
      } catch (_) { return { annotated: 0, readOnly: true }; }
    };
    // M648 [蓝队·加法]: Reuse existing card border shimmer for 1-step-to-fusion picks (zero new DOM strips)
    _svCss('@keyframes svM648GoldSweep{0%,100%{box-shadow:0 0 0 1.5px rgba(250,204,21,0.58),0 0 12px rgba(250,204,21,0.22);}50%{box-shadow:0 0 0 2px rgba(250,204,21,0.92),0 0 18px rgba(56,189,248,0.34);}}#lvChoices .card.sv-m648-fusion-ready{border-color:rgba(250,204,21,0.85)!important;animation:svM648GoldSweep 2.1s ease-in-out infinite;}#lvChoices .card.sv-m671-synergy-route{border-left:3px solid rgba(56,189,248,0.92)!important;box-shadow:inset 3px 0 12px rgba(56,189,248,0.20);}');
    watchSynNode(_shGetEl('levelOverlay'), { attributes: true, attributeFilter: ['class', 'style'] }, function (el) {
      const cs = getComputedStyle(el);
      if (cs.display !== 'none' && cs.visibility !== 'hidden' && window.SurvivorModules && window.SurvivorModules.synergyHint) {
        window.SurvivorModules.synergyHint.annotateLevelOneAwayFusion();
        try {
          document.querySelectorAll('#lvChoices .card').forEach(function (card) {
            const hasOneAway = !!card.querySelector('.sv-m613-oneaway-badge, .sv-synergy-chip');
            card.classList.toggle('sv-m648-fusion-ready', hasOneAway);
            const txt = (card.textContent || '');
            const isSynRoute = !hasOneAway && /极寒|冻束|冰核|圣盾战锤|战锤|毒液|蚀毒/.test(txt);
            card.classList.toggle('sv-m671-synergy-route', isSynRoute);
          });
        } catch (_) {}
      }
    });
  } catch (_) {}

  // M624: Read-only set resonance light badge on #relicOverlay cards (zero gear/vault mutation)
  try {
    window.SurvivorModules = window.SurvivorModules || {};
    window.SurvivorModules.synergyHint = window.SurvivorModules.synergyHint || {};
    window.SurvivorModules.synergyHint.setResonanceBadgeReady = true;
    window.SurvivorModules.synergyHint.annotateSetResonanceBadge = function () {
      try {
        const ov = _shGetEl('relicOverlay');
        if (!ov) return { annotated: 0, readOnly: true };
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const eq = (st.player && st.player.equip && typeof st.player.equip === 'object') ? st.player.equip : {};
        const gdSets = (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.SETS) ? GAME_DATA.SETS : {};
        const activeNames = [];
        Object.keys(eq).forEach(function (slot) {
          const g = eq[slot];
          if (g && g.setId) {
            const nm = (gdSets[g.setId] && gdSets[g.setId].name) ? gdSets[g.setId].name : g.setId;
            if (nm && activeNames.indexOf(nm) === -1) activeNames.push(nm);
          }
        });
        const cards = ov.querySelectorAll('.choice-card, .card, button');
        let annotated = 0;
        cards.forEach(function (c) {
          if (!c || c.querySelector('.sv-m624-res-badge')) return;
          const txt = c.textContent || '';
          const matched = activeNames.some(function (nm) { return nm && txt.includes(nm); }) || txt.includes('套装');
          if (!matched) return;
          const b = document.createElement('span');
          b.className = 'sv-m624-res-badge';
          b.setAttribute('data-readonly', 'true');
          b.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.2);border:1px solid rgba(52,211,153,0.75);color:#a7f3d0;font:700 10.5px/1.25 system-ui,sans-serif;white-space:nowrap;vertical-align:middle;';
          b.textContent = _isEn() ? '✨ Set Resonance' : '✨套装共鸣';
          c.appendChild(b);
          annotated++;
        });
        return { annotated: annotated, readOnly: true, activeSetCount: activeNames.length };
      } catch (_) { return { annotated: 0, readOnly: true }; }
    };
    watchSynNode(_shGetEl('relicOverlay'), { attributes: true, attributeFilter: ['class', 'style'] }, function (el) {
      if (el.classList.contains('show') && window.SurvivorModules.synergyHint.annotateSetResonanceBadge) {
        window.SurvivorModules.synergyHint.annotateSetResonanceBadge();
      }
    });
  } catch (_) {}



  // M634: #levelOverlay read-only '🆕新槽位' micro-badge for new weapons when <6 weapon slots filled
  try {
    window.SurvivorModules = window.SurvivorModules || {};
    window.SurvivorModules.synergyHint = window.SurvivorModules.synergyHint || {};
    window.SurvivorModules.synergyHint.newWeaponSlotBadgeReady = true;
    window.SurvivorModules.synergyHint.annotateNewWeaponSlotBadge = function () {
      try {
        const ov = _shGetEl('levelOverlay');
        if (!ov) return { annotated: 0, readOnly: true, weaponSlots: 0 };
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const rawW = (st.player && st.player.weapons) ? st.player.weapons : {};
        const weaps = Array.isArray(rawW)
          ? rawW.filter(Boolean)
          : (typeof rawW === 'object' ? Object.keys(rawW).map(function (k) { return rawW[k]; }).filter(function (w) { return w && typeof w === 'object'; }) : []);
        if (weaps.length >= 6) return { annotated: 0, readOnly: true, weaponSlots: weaps.length };
        const ownedNames = weaps.map(function (w) { return (w && w.name) ? String(w.name) : ''; }).filter(Boolean);
        const cards = ov.querySelectorAll('.choice-card, .card');
        let annotated = 0;
        cards.forEach(function (c) {
          if (!c || c.querySelector('.sv-m634-newslot-badge')) return;
          const txt = c.textContent || '';
          const isNewWeapon = (txt.includes('新武器') || txt.includes('Lv.1') || txt.includes('解锁')) &&
            !txt.includes('融合') && !txt.includes('被动') &&
            !ownedNames.some(function (nm) { return nm && txt.includes(nm); });
          if (!isNewWeapon) return;
          const b = document.createElement('span');
          b.className = 'sv-m634-newslot-badge';
          b.setAttribute('data-readonly', 'true');
          b.style.cssText = 'display:inline-block;margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.18);border:1px solid rgba(56,189,248,0.7);color:#bae6fd;font:700 10.5px/1.25 system-ui,sans-serif;white-space:nowrap;vertical-align:middle;';
          b.textContent = _isEn() ? '🆕 New Slot' : '🆕新槽位';
          const titleEl = c.querySelector('.choice-title, .title, h3, h4, strong') || c;
          titleEl.appendChild(b);
          annotated++;
        });
        return { annotated: annotated, readOnly: true, weaponSlots: weaps.length };
      } catch (_) { return { annotated: 0, readOnly: true, weaponSlots: 0 }; }
    };
    watchSynNode(_shGetEl('levelOverlay'), { attributes: true, attributeFilter: ['class', 'style'] }, function (el) {
      if (el.classList.contains('show') && window.SurvivorModules.synergyHint.annotateNewWeaponSlotBadge) {
        window.SurvivorModules.synergyHint.annotateNewWeaponSlotBadge();
      }
    });
    // R410 [蓝队·增值]: Lv.4+ 1-step fusion preview helper (zero persistent combat DOM, full EN/ZH parity)
    window.SurvivorModules.synergyHint.getLv4FusionPreview = function (stOverride) {
      try {
        const st = stOverride || getState();
        const gd = getGameData();
        if (!st || !st.player || !gd || !gd.COMBO_SKILLS || !gd.WEAPONS) return { items: [], count: 0, zeroDom: true };
        const rawW = st.player.weapons || {};
        const owned = {};
        if (Array.isArray(rawW)) {
          rawW.forEach(function (w) { if (w && w.id) owned[w.id] = Number(w.lv) || 1; });
        } else if (typeof rawW === 'object') {
          Object.keys(rawW).forEach(function (k) {
            const w = rawW[k];
            if (w) owned[k] = typeof w === 'number' ? w : (Number(w.lv) || 1);
          });
        }
        const activeSet = new Set(Array.isArray(st.activeCombos) ? st.activeCombos : []);
        const isEn = _isEn();
        const items = [];
        Object.values(gd.COMBO_SKILLS).forEach(function (c) {
          if (!c || !c.id || activeSet.has(c.id)) return;
          const req = Array.isArray(c.weapons) ? c.weapons : (Array.isArray(c.req) ? c.req : []);
          if (req.length < 2) return;
          const have = req.filter(function (id) { return (owned[id] || 0) > 0; });
          const miss = req.filter(function (id) { return !(owned[id] > 0); });
          if (have.length === req.length - 1 && miss.length === 1 && have.some(function (id) { return (owned[id] || 0) >= 4; })) {
            const partner = gd.WEAPONS[miss[0]];
            const pName = partner ? _enName(partner.name) : miss[0];
            const cName = _enName(c.name || c.id, c.nameEn, String(c.id || 'Artifact').replace(/^combo_/, '').replace(/_/g, ' ').replace(/\b\w/g, function (m) { return m.toUpperCase(); }));
            items.push({
              comboId: c.id,
              partnerId: miss[0],
              label: isEn ? ('⚡ 1-Step Fusion: +' + pName + ' → ' + cName) : ('⚡ 差1步融合：+' + (partner ? partner.name : miss[0]) + ' → ' + (c.name || c.id))
            });
          }
        });
        return { items: items, count: items.length, lang: isEn ? 'en' : 'zh', zeroDom: true };
      } catch (_) { return { items: [], count: 0, zeroDom: true }; }
    };
    if (window.__svSynergyHint) window.__svSynergyHint.getLv4FusionPreview = window.SurvivorModules.synergyHint.getLv4FusionPreview;
  } catch (_) {}

})();
