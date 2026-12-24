/**
 * Overload Survivor Mode — M14-C2 Level-Up Combo Synergy Hint (sv_synergy_hint.js)
 * Non-blocking enhancement for #levelOverlay: inspects owned weapons and
 * GAME_DATA.COMBO_SKILLS, highlighting any candidate weapon card that can fuse
 * with an already-owned weapon into one of the 48 combo artifacts.
 */
(function () {
  'use strict';
  // R506 [红队·减法] BP-R506-RED-1: Shared inline badge style builder collapsing 8 repeated pill cssText strings
  function _synBadgeStyle(bg, bd, fg, extra) {
    return 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:' + bg + ';border:1px solid ' + bd + ';color:' + fg + ';font:700 10.5px/1.25 system-ui,sans-serif;white-space:nowrap;' + (extra || 'vertical-align:middle;');
  }
  // R519 [红队·减法] BP-R519-RED-1: Shared inline-flex pill style with single-line ellipsis safety for ZH/EN
  function _synFlexPillStyle(bg, bd, fg, margin) {
    return 'display:inline-flex;align-items:center;margin:' + (margin || '2px 4px 2px 0') + ';padding:1px 6px;border-radius:999px;background:' + bg + ';border:1px solid ' + bd + ';color:' + fg + ';font:700 10px/1.25 system-ui,sans-serif;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;';
  }
  var _synErrCount = 0;
  function _reportSynErr(tag, e) {
    _synErrCount++;
    try {
      var msg = 'sv_synergy_hint:' + tag + ':' + (e && e.message ? e.message : String(e || 'err'));
      if (_synErrCount <= 6) {
        if (!window.__svModuleErrCounts) window.__svModuleErrCounts = {};
        window.__svModuleErrCounts.sv_synergy_hint = _synErrCount;
        window.__svLastModuleError = msg;
      }
    } catch (_ignored) {
      return;
    }
  }
  function _synQsa(sel) { return document.querySelectorAll(sel); }
  function _fuseReqLv() { return Number(window.__SV_FUSION_REQ_LV || 8); }
  // R461 BP-R461-RED-1 [红队·减法]: WeakMap panel/card selector cache for sv_synergy_hint
  const _synSubCache = typeof WeakMap === 'function' ? new WeakMap() : null;
  function _synQ(root, sel) {
    if (!root || typeof root.querySelector !== 'function') return null;
    if (_synSubCache) {
      let m = _synSubCache.get(root);
      if (m) {
        const hit = m.get(sel);
        if (hit && hit.isConnected && root.contains(hit)) return hit;
      } else {
        m = new Map();
        _synSubCache.set(root, m);
      }
      const el = root.querySelector(sel);
      if (el) m.set(sel, el);
      return el;
    }
    return root.querySelector(sel);
  }
  function _synQa(root, sel) {
    if (!root || typeof root.querySelectorAll !== 'function') return [];
    return root.querySelectorAll(sel);
  }
  const _isEn = () => Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
  const _synHead = (c) => _synQ(c, '.lv-card-head, .lv-card-title, .up-title, h3, h4') || (c && c.firstElementChild);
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
          try { entry.cbs[i](el); } catch (_) { _reportSynErr('c1', _); }
        }
      });
      _synWatchers.set(el, entry);
    }
    entry.cbs.push(cb);
  }

  _svCss(`
    .grid-3 > .card .sv-lv4-max-ready-pill, .choice-card .sv-lv4-max-ready-pill, .level-card .sv-lv4-max-ready-pill,
      .grid-3 > .card .sv-gap-fill-pill, .choice-card .sv-gap-fill-pill, .level-card .sv-gap-fill-pill,
      .grid-3 > .card .sv-m613-oneaway-badge, .choice-card .sv-m613-oneaway-badge, .level-card .sv-m613-oneaway-badge,
      .grid-3 > .card .sv-owned-lv-chip ~ .sv-synergy-chip, .choice-card .sv-owned-lv-chip ~ .sv-synergy-chip, .level-card .sv-owned-lv-chip ~ .sv-synergy-chip,
      #svFullSlotFusionBadge { display: none !important; }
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
    } catch (_) { _reportSynErr('c2', _); }
    return window.state || null;
  }

  function getGameData() {
    try {
      if (typeof GAME_DATA !== 'undefined' && GAME_DATA) return GAME_DATA;
    } catch (_) { _reportSynErr('c3', _); }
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

    const grid = _synQ(ov, '.grid-3');
    if (grid && grid.parentNode) {
      let slotToggle = _synQ(ov, '#svSlotDetailsBtn');
      if (!slotToggle) {
        slotToggle = document.createElement('button');
        slotToggle.id = 'svSlotDetailsBtn';
        slotToggle.type = 'button';
        slotToggle.setAttribute('aria-expanded', 'false');
        slotToggle.innerHTML = (typeof window.__svUiIcon === 'function' ? window.__svUiIcon('list', 12) : '') + '<span>详情</span>';
        slotToggle.addEventListener('click', function (ev) {
          ev.stopPropagation();
          const sp = _synQ(ov, '#svSlotSummaryPill');
          if (!sp) return;
          const open = sp.getAttribute('data-expanded') === '1';
          sp.setAttribute('data-expanded', open ? '0' : '1');
          sp.style.display = open ? 'none' : 'inline-flex';
          slotToggle.setAttribute('aria-expanded', open ? 'false' : 'true');
        });
        grid.parentNode.insertBefore(slotToggle, grid);
      }
      let slotPill = _synQ(ov, '#svSlotSummaryPill');
      if (!slotPill) {
        slotPill = document.createElement('div');
        slotPill.id = 'svSlotSummaryPill';
        slotPill.setAttribute('data-expanded', '0');
        slotPill.style.cssText = 'display:none;flex-wrap:wrap;align-items:center;gap:4px 6px;margin:2px 6px 6px 0;padding:5px 12px;background:rgba(12,16,34,0.94);border:1px solid rgba(125,211,252,0.42);color:#bae6fd;font:700 11px/1.35 system-ui,sans-serif;max-width:100%;box-sizing:border-box;white-space:normal;';
        grid.parentNode.insertBefore(slotPill, grid);
      }
      if (slotToggle) {
        const _enTog = _isEn();
        slotToggle.innerHTML = (typeof window.__svUiIcon === 'function' ? window.__svUiIcon('list', 12) : '') + '<span>' + (_enTog ? 'Details' : '构筑详情') + ' ' + ownedIds.size + '/6</span>';
      }
      const wCnt = ownedIds.size;
      const freeCnt = Math.max(0, 6 - wCnt);
      slotPill.setAttribute('data-slot-free', String(freeCnt));
      const comboCnt = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
      const wArrSlot = Array.isArray(rawW) ? rawW : (rawW && typeof rawW === 'object' ? Object.values(rawW) : []);
      const maxLvCnt = wArrSlot.filter((w) => (typeof w === 'number' ? w : Number(w && w.lv) || 1) >= _fuseReqLv()).length;
      slotPill.setAttribute('data-max-lv-count', String(maxLvCnt || 0));
      const buildCompPct = Math.min(100, Math.round(((wCnt * 8) + (maxLvCnt * 10) + (comboCnt * 18)) / 1.1));
      slotPill.setAttribute('data-build-comp-pct', String(buildCompPct));
      const fusedStar = (comboCnt > 0 && wCnt > 0 && maxLvCnt >= wCnt) ? ' ★' : '';
      const fullSlots = wCnt >= 6;
      slotPill.style.borderColor = fullSlots ? 'rgba(251,146,60,0.72)' : (comboCnt > 0 ? 'rgba(250,204,21,0.58)' : 'rgba(125,211,252,0.38)');
      slotPill.style.color = fullSlots ? '#fed7aa' : (comboCnt > 0 ? '#fef08a' : '#bae6fd');
      const isEn = _isEn();
      const sprintLv5 = (comboCnt >= 2 && maxLvCnt < wCnt) ? (isEn ? (' · 🔥Sprint All Lv.' + _fuseReqLv()) : (' · 🔥冲刺全Lv.' + _fuseReqLv() + '满级')) : '';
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
            fsBadge.style.cssText = _synFlexPillStyle('rgba(250,204,21,0.22)', 'rgba(250,204,21,0.72)', '#fef08a', '0 0 0 6px');
            slotPill.insertAdjacentElement('afterend', fsBadge);
          }
          if (fsBadge) {
            fsBadge.textContent = isEn ? '⚡ Full · Fuse Now' : '⚡ 满槽冲融合';
            fsBadge.style.display = 'inline-flex';
          }
        } else if (fsBadge) {
          fsBadge.style.display = 'none';
        }
      } catch (_) { _reportSynErr('c4', _); }
      slotPill.appendChild(document.createTextNode(' · '));
      const compChip = document.createElement('span');
      compChip.id = 'svBuildCompletionChip';
      compChip.style.cssText = _synFlexPillStyle('rgba(56,189,248,0.18)', 'rgba(125,211,252,0.45)', '#e0f2fe', '0 2px');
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
        routeChip.style.cssText = _synFlexPillStyle('rgba(168,85,247,0.18)', 'rgba(192,132,252,0.52)', '#f3e8ff', '0 2px');
        routeChip.textContent = isEn
          ? (bestOwned >= bestNeed ? `🔗Synergy Ready ${bestOwned}/${bestNeed}` : `🔗Core Synergy ${bestOwned}/${bestNeed}`)
          : (bestOwned >= bestNeed ? `🔗协同就绪 ${bestOwned}/${bestNeed}` : `🔗核心协同 ${bestOwned}/${bestNeed}`);
        if (bestName) routeChip.title = isEn ? `Top synergy route: ${bestName} (${bestOwned}/${bestNeed})` : `当前最高进度融合路线：${bestName} (${bestOwned}/${bestNeed})`;
        slotPill.appendChild(routeChip);
      } catch (_) { _reportSynErr('c5', _); }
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
          setChipLv.style.cssText = _synFlexPillStyle('rgba(16,185,129,0.16)', 'rgba(52,211,153,0.52)', '#a7f3d0', '0 2px');
          setChipLv.textContent = isEn ? `🧩Set ×${countsLv.length} (${maxPcs}pc)` : `🧩套装共鸣 ×${countsLv.length} (${maxPcs}件)`;
          slotPill.appendChild(setChipLv);
        }
      } catch (_) { _reportSynErr('c6', _); }
    }
    const cards = _synQa(ov, '.grid-3 > .card, .choice-card, .level-card');
    ov.setAttribute('data-choice-count', String(cards.length));
    if (cards.length > 0 && window.__svAudioBus && typeof window.__svAudioBus.playPhysicalSfx === 'function') { const _nowD = Date.now(); if (_nowD - (window.__svLastCardDealMs || 0) > 400) { window.__svLastCardDealMs = _nowD; [0, 75, 150].slice(0, cards.length).forEach(function (ms) { setTimeout(function () { window.__svAudioBus.playPhysicalSfx('card_deal'); }, ms); }); } }
    if (typeof window.__svSwapEmojiIcons === 'function') { setTimeout(function () { window.__svSwapEmojiIcons(ov); }, 0); }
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
    const _getOwnedWeaponLv = (wid) => {
      if (!wid || !rawW) return 0;
      if (Array.isArray(rawW)) {
        const hit = rawW.find((w) => w && (w.id === wid || w.key === wid));
        return hit ? (Number(hit.lv || hit.level) || 1) : 0;
      }
      if (typeof rawW === 'object') {
        const v = rawW[wid];
        return typeof v === 'number' ? v : (v ? (Number(v.lv || v.level) || 1) : 0);
      }
      return 0;
    };
    const _matchCardWeapon = (card, text) => {
      const dsWid = card && card.dataset && (card.dataset.wid || card.dataset.weaponId);
      if (dsWid && weaponsById[dsWid]) return weaponsById[dsWid];
      for (const [wName, wObj] of Object.entries(weaponsByName)) {
        if (wName && text.includes(wName)) return wObj;
      }
      const lowTxt = String(text || '').toLowerCase();
      for (const wObj of Object.values(weaponsById)) {
        if (!wObj) continue;
        const en = wObj.nameEn && String(wObj.nameEn).trim();
        if (en && en.length >= 3 && lowTxt.includes(en.toLowerCase())) return wObj;
      }
      return null;
    };
    cards.forEach((card) => {
      try { card.classList.add('sv-pop-card-deal'); } catch (_) { _reportSynErr('c_pop', _); }
      const text = card.innerText || '';
      const matchedWeapon = _matchCardWeapon(card, text);
      if (_synQ(card, '.sv-synergy-chip')) {
        if (matchedWeapon) {
          weaponCardCount++;
          if (ownedIds.has(matchedWeapon.id)) ownedUpgradeCardCount++;
        }
        return;
      }
      if (matchedWeapon && !_synQ(card, '.sv-lv4-max-ready-pill')) {
        try {
          const _ws4 = st && st.player && st.player.weapons;
          const curEntry = Array.isArray(_ws4)
            ? _ws4.find((w) => w && (w.id === matchedWeapon.id || w.key === matchedWeapon.id))
            : (_ws4 && typeof _ws4 === 'object' ? _ws4[matchedWeapon.id] : null);
          const curLv = typeof curEntry === 'number' ? curEntry : Number(curEntry && (curEntry.lv || curEntry.level) || 0);
          if (!_synQ(card, '.sv-star-pips')) {
            const pipWrap = document.createElement('div');
            pipWrap.className = 'sv-star-pips';
            pipWrap.setAttribute('data-cur-lv', String(curLv));
            const maxPips = 6;
            const filled = Math.max(0, Math.min(maxPips, curLv));
            for (let pi = 0; pi < maxPips; pi++) {
              const dot = document.createElement('span');
              dot.className = 'sv-star-pip' + (pi < filled ? ' filled' : (pi === filled && filled < maxPips ? ' next' : ''));
              pipWrap.appendChild(dot);
            }
            const hdPip = _synHead(card);
            if (hdPip && hdPip.parentNode === card) hdPip.insertAdjacentElement('afterend', pipWrap);
          }
          if (curLv >= 4) {
            card.classList.add('sv-evo-featured');
          }
          if (curLv === 4) {
            const g4 = document.createElement('span');
            g4.className = 'sv-lv4-max-ready-pill';
            g4.style.cssText = _synFlexPillStyle('rgba(250,204,21,0.22)', 'rgba(250,204,21,0.72)', '#fef08a');
            g4.style.pointerEvents = 'none'; const _en4 = _isEn(); g4.textContent = _en4 ? '🌟 Next Lv: Fusion Ready' : '🌟 下级满级·可融合';
            const hd4 = _synHead(card);
            if (hd4 && hd4.parentNode === card) hd4.insertAdjacentElement('afterend', g4);
          }
        } catch (_) { _reportSynErr('c7', _); }
      }
      if (!matchedWeapon) {
        if ((needAoe || needBoss) && !_synQ(card, '.sv-gap-fill-pill')) {
          const cardTxtG = card.textContent || '';
          const _enGap = _isEn();
          const gapMatch = (needAoe && /范围|清|爆|群|冷却|AoE|Area|CDR/i.test(cardTxtG)) ? (_enGap ? '🎯 Fill Gap · AoE' : '🎯 补齐短板·清杂')
            : ((needBoss && /暴击|伤害|攻速|穿|首领|Crit|DMG|Boss|Pierce/i.test(cardTxtG)) ? (_enGap ? '🎯 Fill Gap · Boss' : '🎯 补齐短板·破甲') : '');
          if (gapMatch) {
            const gp = document.createElement('div');
            gp.className = 'sv-gap-fill-pill';
            gp.style.cssText = _synFlexPillStyle('rgba(16,185,129,0.18)', 'rgba(52,211,153,0.62)', '#6ee7b7', '2px 0 3px');
            gp.textContent = gapMatch;
            const hdG = _synHead(card);
            if (hdG && hdG.parentNode === card) hdG.insertAdjacentElement('afterend', gp);
          }
        }
        if (!_synQ(card, '.sv-passive-tag-fit-pill') && ownedIds.size > 0) {
          try {
            const cTxtFit = card.textContent || '';
            const ownedTagStr = Array.from(ownedIds).map((id) => {
              const wo = weaponsById[id];
              return wo ? ((Array.isArray(wo.tags) ? wo.tags.join(' ') : '') + ' ' + (wo.name || '')) : '';
            }).join(' ');
            const _enFit = _isEn();
            const fitTag = (/范围|半径|爆|面积|AoE|Area/i.test(cTxtFit) && /范围|元素|雷|火|毒|冰/.test(ownedTagStr)) ? (_enFit ? '✨ Fits AoE Main' : '✨ 适配范围主武')
              : ((/弹道|穿透|分裂|数量|射|Pierce|Proj/i.test(cTxtFit) && /弹道|射线|枪|矛|光束|蜂/.test(ownedTagStr)) ? (_enFit ? '✨ Fits Proj Main' : '✨ 适配弹道主武')
              : ((/攻速|冷却|暴击|伤害|Crit|DMG|CDR/i.test(cTxtFit) && ownedIds.size >= 1) ? (_enFit ? '✨ Fits Main Build' : '✨ 适配当前主武') : ''));
            if (fitTag) {
              const fp = document.createElement('span');
              fp.className = 'sv-passive-tag-fit-pill';
              fp.style.cssText = _synFlexPillStyle('rgba(250,204,21,0.16)', 'rgba(250,204,21,0.52)', '#fef08a');
              fp.textContent = fitTag;
              const hdF = _synHead(card);
              if (hdF && hdF.parentNode === card) hdF.insertAdjacentElement('afterend', fp);
            }
          } catch (_) { _reportSynErr('c8', _); }
        }
        if (!_synQ(card, '.sv-dps-dir-pill')) {
          const cTxtD = card.textContent || '';
          const _enD = _isEn();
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
            const hdD = _synHead(card);
            if (hdD && hdD.parentNode === card) hdD.insertAdjacentElement('afterend', dp);
          }
        }
        return;
      }
      weaponCardCount++;
      if (ownedIds.has(matchedWeapon.id)) ownedUpgradeCardCount++;
      // M392-C2: Highlight "N levels away from Evo Fusion" badge on owned weapon cards
      try {
        let curLv = 0;
        if (st && st.player && st.player.weapons) {
          const _wLv = Array.isArray(st.player.weapons)
            ? st.player.weapons.find(x => x && x.id === matchedWeapon.id)
            : st.player.weapons[matchedWeapon.id];
          curLv = Number((_wLv && (_wLv.lv || _wLv.level)) || 0);
        }
        const gapToMax = (curLv >= 3 && curLv < 5) ? (5 - curLv) : ((curLv >= 6 && curLv < 8) ? (8 - curLv) : 0);
        if (gapToMax > 0 && gapToMax <= 2 && !_synQ(card, '.sv-evo-gap-badge')) {
          const gb = document.createElement('span');
          gb.className = 'sv-evo-gap-badge';
          gb.style.cssText = 'display:inline-flex;align-items:center;margin:2px 0 2px 4px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.2);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font:700 10px/1.2 system-ui,sans-serif;white-space:nowrap;max-width:100%;';
          gb.style.pointerEvents = 'none'; const _enG = _isEn(); gb.textContent = _enG ? (gapToMax === 1 ? '⚡ 1 Lv to Fusion!' : `🔥 ${gapToMax} Lv to Fusion`) : (gapToMax === 1 ? '⚡ 距超武仅差1级' : `🔥 距融合差${gapToMax}级`);
          const hdE = _synHead(card);
          if (hdE && hdE.parentNode === card) hdE.insertAdjacentElement('afterend', gb);
        }
      } catch (_) { _reportSynErr('c9', _); }

      // M413-C1: Top-right concise corner badge ('🆕 新武器' / '⚡ 直通超武', zero unbacked %, zero overflow)
      try {
        if (!_synQ(card, '.sv-card-corner-badge')) {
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
            const hdC = _synHead(card);
            if (hdC && hdC.parentNode === card) hdC.insertAdjacentElement('afterend', cb);
            else card.appendChild(cb);
          }
        }
      } catch (_) { _reportSynErr('c10', _); }

      // M400-C2: Real owned weapon tag count micro-badge (100% aligned with GAME_DATA.WEAPONS.tags, zero unbacked %)
      try {
        const wTags = Array.isArray(matchedWeapon.tags) ? matchedWeapon.tags : [];
        if (wTags.length > 0 && !_synQ(card, '.sv-tag-count-badge')) {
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
            const hdT = _synHead(card);
            if (hdT && hdT.parentNode === card) hdT.insertAdjacentElement('afterend', tb);
          }
        }
      } catch (_) { _reportSynErr('c11', _); }

      // M58-C2: Full 6-slot focus hint
      if (ownedIds.size >= 6 && !ownedIds.has(matchedWeapon.id) && !_synQ(card, '.sv-fullslot-chip')) {
        const fsChip = document.createElement('div');
        fsChip.className = 'sv-fullslot-chip';
        fsChip.style.cssText = 'display:inline-block;margin:2px 0 4px;padding:2px 7px;border-radius:999px;background:rgba(251,146,60,0.14);border:1px solid rgba(251,146,60,0.45);color:#fdba74;font:700 10.5px/1.2 system-ui,sans-serif;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
        fsChip.textContent = _isEn() ? '🔒 Slots Full · Max Owned First' : '🔒 槽位已满 · 建议升满已有武器';
        const hd = _synHead(card);
        if (hd && hd.parentNode === card) hd.insertAdjacentElement('afterend', fsChip);
        else card.insertBefore(fsChip, card.firstChild);
      }

      // M51-C2: Show compact current weapon level progress chip on owned weapon upgrade cards
      if (ownedIds.has(matchedWeapon.id) && !_synQ(card, '.sv-lv-prog-chip')) {
        const curLv = _getOwnedWeaponLv(matchedWeapon.id) || 1;
        if (curLv >= 4) hasMaxLvUpgradeCard = true;
        const lvChip = document.createElement('div');
        lvChip.className = 'sv-lv-prog-chip';
        const isMaxUnlock = curLv >= 4;
        if (curLv === 4) maxSprintCount++;
        if (curLv === 4) card.style.boxShadow = card.style.boxShadow || '0 0 0 1px rgba(250,204,21,0.55)';
        lvChip.style.cssText = isMaxUnlock
          ? 'display:inline-flex;align-items:center;gap:4px;margin:2px 0 4px;padding:2px 7px;border-radius:999px;background:rgba(250,204,21,0.18);border:1px solid rgba(250,204,21,0.65);color:#fef08a;font:700 10.5px/1.2 system-ui,sans-serif;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'
          : 'display:inline-flex;align-items:center;gap:4px;margin:2px 0 4px;padding:2px 7px;border-radius:999px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.42);color:#bae6fd;font:700 10.5px/1.2 system-ui,sans-serif;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
        const activeSetLv = new Set(Array.isArray(st.activeCombos) ? st.activeCombos : []);
        const hasPendingCombo = curLv === (_fuseReqLv() - 1) && combos.some((cb) => cb && !activeSetLv.has(cb.id) && Array.isArray(cb.req) && cb.req.includes(matchedWeapon.id) && cb.req.some((id) => id !== matchedWeapon.id && ownedIds.has(id)));
        const hasLv5Ready = curLv >= _fuseReqLv() && combos.some((cb) => cb && !activeSetLv.has(cb.id) && Array.isArray(cb.req) && cb.req.includes(matchedWeapon.id) && cb.req.some((id) => id !== matchedWeapon.id && ownedIds.has(id)));
        const instantFuse = hasLv5Ready && ownedIds.size >= 6;
        if (instantFuse) instantFuseCount++;
        const corePairReady = !instantFuse && ownedIds.size < 6 && combos.some((cb) => cb && !activeSetLv.has(cb.id) && Array.isArray(cb.req) && cb.req.includes(matchedWeapon.id) && cb.req.some((id) => id !== matchedWeapon.id && ownedIds.has(id)));
        const waitPair = curLv >= _fuseReqLv() && !hasLv5Ready && combos.some((cb) => cb && !activeSetLv.has(cb.id) && Array.isArray(cb.req) && cb.req.includes(matchedWeapon.id));
        const finalPushLv4 = hasPendingCombo && ownedIds.size >= 6;
        lvChip.classList.toggle('sv-lv5-fusion-glow', hasLv5Ready);
        lvChip.classList.toggle('sv-instant-fuse', instantFuse);
        lvChip.classList.toggle('sv-lv4-final-push', finalPushLv4);
        card.classList.toggle('sv-lv4-combo-highlight', hasPendingCombo);
        card.setAttribute('data-evo-hint', instantFuse ? 'fuse' : ((corePairReady || hasPendingCombo) ? 'pair' : 'none'));
        const _enLv = _isEn();
        const _fReqLv = _fuseReqLv(); const _lvStep = curLv >= _fReqLv ? 'MAX' : (`Lv.${curLv} → ${curLv + 1 >= _fReqLv ? 'MAX' : ('Lv.' + (curLv + 1))}`);
        lvChip.textContent = instantFuse
          ? (_enLv ? `Fuse Ready · ${_lvStep}` : `可进化 · ${_lvStep}`)
          : (finalPushLv4 ? (_enLv ? `1 Lv to Evo · ${_lvStep}` : `差1级进化 · ${_lvStep}`)
          : (corePairReady ? (_enLv ? `Core Pair · Lv.${curLv}` : `核心羁绊 · Lv.${curLv}`)
          : (waitPair ? (_enLv ? `Needs Partner · Lv.${curLv}` : `待配对 · Lv.${curLv}`)
          : (hasPendingCombo
          ? (_enLv ? `Evo Ready · ${_lvStep}` : `可进化 · ${_lvStep}`)
          : (isMaxUnlock ? (_enLv ? `Lv.${curLv} · Max Evo` : `Lv.${curLv} · 满级解锁`) : (`${_lvStep}`))))));
        const hd = _synHead(card);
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
          const _fReqNow = _fuseReqLv();
          const partnerLv = _getOwnedWeaponLv(partnerId) || 1;
          const selfLvNow = ownedIds.has(matchedWeapon.id) ? (_getOwnedWeaponLv(matchedWeapon.id) || 1) : 0;
          const readyNow = Boolean(ownedIds.has(matchedWeapon.id) && partnerLv >= _fReqNow && (selfLvNow + 1) >= _fReqNow);
          card.classList.toggle('sv-synergy-card-ready', readyNow);
          if (readyNow) chip.classList.add('sv-synergy-pulse');
          const _enSyn = _isEn();
          const partnerLabel = _enSyn ? _enName(partnerName, weaponsById[partnerId] && weaponsById[partnerId].nameEn, 'Partner') : partnerName;
          const playerLvNow = Number((st && st.player && (st.player.lv || st.player.level)) || 1);
          const isEarlyOneStepPair = !ownedIds.has(matchedWeapon.id) && playerLvNow <= 6 && (!Array.isArray(st.activeCombos) || st.activeCombos.length === 0);
          if (isEarlyOneStepPair) {
            card.classList.add('sv-early-pair-ready');
            chip.classList.add('sv-synergy-pulse');
            const _epKey = String((st && (st.runId || st.stage)) || 1);
            if (window.__svEarlyPairChimeKey !== _epKey && window.__svAudioFeedback && typeof window.__svAudioFeedback.playEarlyPairAssembledChime === 'function') {
              window.__svEarlyPairChimeKey = _epKey;
              window.__svAudioFeedback.playEarlyPairAssembledChime();
            }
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
          if (readyNow && zeroCombos && !_synQ(card, '.sv-first-evo-crown')) {
            const crown = document.createElement('span');
            crown.className = 'sv-first-evo-crown';
            crown.textContent = _isEn() ? '👑 1st Fusion' : '👑首把超武';
            chip.appendChild(crown);
          }
          const head = _synHead(card);
          if (head && !_synQ(head, '.sv-upgrade-match-badge')) {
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
    let passiveHint = _synQ(ov, '#svPassiveGapHint');
    const isEvoBranchModal = Boolean(_synQ(ov, '.evo-card'));
    if (cards.length > 0 && weaponCardCount === 0 && !isEvoBranchModal) {
      const _enGapH = _isEn();
      const _slotsFull6 = ownedIds.size >= 6;
      const _gapPrefix = _slotsFull6
        ? (_enGapH ? 'Passives Only · ' : '本轮纯被动 · ')
        : (_enGapH ? 'Synergy Tip · ' : '配装提示 · ');
      let gapText = _slotsFull6
        ? (_enGapH ? 'Passives Only · Boost Core Stats' : '本轮纯被动 · 优先补强核心属性')
        : (_enGapH ? 'Boost Core Stats' : '优先补强核心属性');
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
          gapText = _enGapH
            ? `${_gapPrefix}Watch for [${missLabel}] → ${_enName(cb.name, cb.nameEn, 'Fusion Artifact')}`
            : `${_gapPrefix}后续留意【${missName}】可合 ${cb.name}`;
          break;
        }
      }
      if (!passiveHint && grid && grid.parentNode) {
        passiveHint = document.createElement('div');
        passiveHint.id = 'svPassiveGapHint';
        passiveHint.style.cssText = 'margin:0 0 6px;padding:3px 10px;border-radius:999px;background:rgba(250,204,21,0.12);border:1px solid rgba(250,204,21,0.4);color:#fde68a;font:700 11px/1.25 system-ui,sans-serif;display:inline-block;';
        const anchor = _synQ(ov, '#svSlotSummaryPill');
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
      const sp = _synQ(ov, '#svSlotSummaryPill');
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
              if (bothOwned && Number(st.time || 0) <= 300) {
                st._r479PairSparked = st._r479PairSparked || Object.create(null);
                if (!st._r479PairSparked[cb.id]) {
                  st._r479PairSparked[cb.id] = true;
                  if (typeof window.__svTriggerFusionPairPulse === 'function') window.__svTriggerFusionPairPulse();
                }
              }
            }
          }
          if (_bestCd) {
            sp.setAttribute('data-fusion-lv-gap', String(_bestCd.lvGap));
            const _cdTxt = _bestCd.lvGap === 0
              ? (_enSp ? ` · ⚡ ${_bestCd.nameEn} Ready!` : ` · ⚡${_bestCd.name}可融合`)
              : (_enSp ? ` · ⚡ ${_bestCd.lvGap} Lv to ${_bestCd.nameEn}` : ` · ⚡距${_bestCd.name}仅差${_bestCd.lvGap}级`);
            if (!sp.textContent.includes(_cdTxt.trim())) sp.textContent += _cdTxt;
          }
        } catch (_) { _reportSynErr('c12', _); }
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
        } catch (_) { _reportSynErr('c13', _); }
        // M491-C2: Read-only Essence count micro-badge in level-up summary pill (never mutates vaultGears)
        try {
          const essCntL = Number((st && st.player && st.player.essenceCount) || 0);
          if (essCntL >= 1 && !sp.textContent.includes('💎晶核×')) {
            sp.textContent += ` · 💎晶核×${essCntL}`;
          }
        } catch (_) { _reportSynErr('c14', _); }
        // M497-C2: Read-only active set bonus count micro-badge in level-up summary pill (never mutates vaultGears)
        try {
          const scMapL = st && st.player && st.player.stats && st.player.stats.setCounts;
          const activeSetN = (scMapL && typeof scMapL === 'object') ? Object.values(scMapL).filter((n) => Number(n || 0) >= 2).length : 0;
          const _enSp485 = _isEn();
          const _setTok = _enSp485 ? '🧩Set×' : '🧩套装×';
          if (activeSetN >= 1 && !sp.textContent.includes(_setTok)) {
            sp.textContent += ` · ${_setTok}${activeSetN}`;
          }
        } catch (_) { _reportSynErr('c15', _); }
        // M506-C2 & M512-C2: Read-only critRate & defense (damageReduction/dodge) micro-badges matching index.html:8678-8680 (never mutates vaultGears)
        try {
          const _enStat485 = _isEn();
          const pStS = st && st.player && st.player.stats;
          if (pStS) {
            const crRaw = Number(pStS.critRate || 0);
            const crPct = Math.round(crRaw > 1 ? crRaw : crRaw * 100);
            const _crTok = _enStat485 ? '🎯Crit ' : '🎯暴击';
            if (crPct >= 1 && !sp.textContent.includes(_crTok)) {
              sp.textContent += ` · ${_crTok}${crPct}%`;
            }
            const drPct = Math.round(Number(pStS.damageReduction || 0) * 100);
            const dgPct = Math.round(Number(pStS.dodge || 0));
            const _defTok = _enStat485 ? '🛡DR ' : '🛡减';
            if ((drPct >= 1 || dgPct >= 1) && !sp.textContent.includes(_defTok)) {
              sp.textContent += _enStat485 ? ` · 🛡DR ${drPct}%/Ev ${dgPct}%` : ` · 🛡减${drPct}%/闪${dgPct}%`;
            }
            const msVal = Math.round(Number(pStS.moveSpeed || 0));
            const _msTok = _enStat485 ? '👟SPD ' : '👟移速';
            if (msVal >= 1 && !sp.textContent.includes(_msTok)) {
              sp.textContent += ` · ${_msTok}${msVal}`;
            }
          }
        } catch (_) { _reportSynErr('c16', _); }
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
            const _fReqD = _fuseReqLv(); return recs.some((r) => r && !activeSet.has(r.id) && Array.isArray(r.requires) && r.requires.length >= 2 && (lvMap[r.requires[0]] || 0) >= _fReqD && (lvMap[r.requires[1]] || 0) >= _fReqD);
          } catch (_) { return false; }
        })();
        if (dualLv5Ready && !sp.textContent.includes('双八待融')) {
          sp.textContent += ' · 🔥双八待融';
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
      const choiceCards = _synQsa('#lvChoices > button, #lvChoices > div, #lvChoices .card, #lvChoices .choice');
      choiceCards.forEach((card) => {
        if (!card || _synQ(card, '.sv-role-pill, .sv-dps-dir-pill')) return;
        const txt = (card.innerText || card.textContent || '');
        if (!txt.trim()) return;
        const _enR = _isEn();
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
          const titleEl = _synQ(card, 'h3, h4, .title, .name, b, strong');
          if (titleEl && titleEl.parentNode) titleEl.insertAdjacentElement('afterend', pill);
          else card.appendChild(pill);
        }
      });
    } catch (_) { _reportSynErr('c17', _); }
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
          _synQa(boxF, '.lv-card, .choice-card, button').forEach((card) => {
            if (!card || _synQ(card, '.sv-fusion-complete-pill')) return;
            const txtF = card.innerText || card.textContent || '';
            let hit = false;
            missingPartnerNames.forEach((nm) => { if (nm && txtF.includes(nm)) hit = true; });
            if (hit) {
              const pEl = document.createElement('span');
              pEl.className = 'sv-fusion-complete-pill';
              pEl.style.cssText = 'display:inline-flex;align-items:center;margin:2px 4px 0 0;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font:700 10px/1.3 system-ui,sans-serif;white-space:nowrap;pointer-events:none;';
              pEl.textContent = _isEn() ? '✨ Completes Fusion' : '✨ 补齐融合';
              const hd = _synQ(card, 'h3, h4, .title, .name, b, strong');
              if (hd && hd.parentNode) hd.insertAdjacentElement('afterend', pEl);
              else card.appendChild(pEl);
            }
          });
        }
      }
    } catch (_) { _reportSynErr('c18', _); }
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
      const cards = _synQa(mv, '.card, .shop-card, .market-item, .relic-card');
      cards.forEach((card) => {
        if (_synQ(card, '.sv-market-core-fit-pill')) return;
        const txt = card.textContent || '';
        const hit = (/范围|半径|爆|面积/.test(txt) && /范围|元素|雷|火|毒|冰/.test(tagStr))
          || (/弹道|穿透|分裂|射/.test(txt) && /弹道|射线|枪|矛|光束|蜂/.test(tagStr))
          || (/暴击|攻速|冷却/.test(txt));
        if (!hit) return;
        const pill = document.createElement('span');
        pill.className = 'sv-market-core-fit-pill';
        pill.style.cssText = 'display:inline-flex;align-items:center;margin:2px 0 3px;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.18);border:1px solid rgba(52,211,153,0.62);color:#6ee7b7;font:700 10px/1.25 system-ui,sans-serif;white-space:nowrap;';
        pill.textContent = _isEn() ? '🎯 Build Core' : '🎯 流派核心';
        const hd = _synQ(card, 'h3, h4, .title, .name') || card.firstElementChild;
        if (hd && hd.parentNode === card) hd.insertAdjacentElement('afterend', pill);
      });
    } catch (_) { _reportSynErr('c19', _); }
  }
  try {
    // R497 [蓝队·同步减法]: Unified 4 duplicate mobile overlay button rules (14/14 overlays) into 1 >=44px touch-floor rule
    _svCss('@media (max-width:640px),(max-height:460px){#marketOverlay.show :is(.btn,.tab-btn,.ui-detail-toggle,#btnNextStage),#overOverlay.show :is(.btn,.pill-opt,#btnRestartOver,#btnCancelAutoRestart),#relicOverlay.show .btn,#archiveOverlay.show :is(.btn,.tab-btn),#buildOverlay.show .btn,#metaOverlay.show :is(.btn,.tab-btn),#challengeOverlay.show .btn,#curseOverlay.show .btn,#autoRulesOverlay.show :is(.btn,.pill-opt),#cloudSaveOverlay.show :is(.btn,.pill-opt),#ecoOverlay.show .btn{min-height:44px!important;white-space:nowrap;}}');
    watchSynNode(_shGetEl('marketOverlay'), { attributes: true, attributeFilter: ['class', 'style'] }, function (el) {
      if (el.classList.contains('show')) setTimeout(annotateMarketCards, 60);
    });
  } catch (_) { _reportSynErr('c20', _); }

  window.__svSynergyHint = { decorate: annotateLevelChoices, get synergyCardAttrReady() { return !!(window.__svSynergyHint); }, get synergyChoiceCountAttrReady() { return !!(window.__svSynergyHint); }, get synergySlotFreeAttrReady() { return !!(window.__svSynergyHint); }, get synergyMaxLvCountAttrReady() { return !!(window.__svSynergyHint); }, get synergyEvoReadyCountAttrReady() { return !!(window.__svSynergyHint); },
    get synergyPulseReady() { return !!(window.__svSynergyHint); },
    get weaponLvProgressReady() { return !!(window.__svSynergyHint); },
    get slotSummaryReady() { return !!(window.__svSynergyHint); },
    get slotSummaryComboCountReady() { return !!(window.__svSynergyHint); },
    get fullSlotFocusHintReady() { return !!(window.__svSynergyHint); },
    get passiveRoundGapHintReady() { return !!(window.__svSynergyHint); },
    get readyFusionCardBorderReady() { return !!(window.__svSynergyHint); },
    get lv5UnlockBadgeReady() { return !!(window.__svSynergyHint); },
    get lv4NearFusionBadgeReady() { return !!(window.__svSynergyHint); },
    get slotSummaryMaxLvCountReady() { return !!(window.__svSynergyHint); },
    get slotSummaryFusedStarReady() { return !!(window.__svSynergyHint); },
    get lv4ComboHighlightReady() { return !!(window.__svSynergyHint); },
    get slotSummaryFullFusionCueReady() { return !!(window.__svSynergyHint); },
    get lv5FusionGlowReady() { return !!(window.__svSynergyHint); },
    get synergyInstantFuseTagReady() { return !!(window.__svSynergyHint); },
    get synergyCorePairTagReady() { return !!(window.__svSynergyHint); },
    get synergyWaitPairTagReady() { return !!(window.__svSynergyHint); },
    get synergyLastSlotWarnReady() { return !!(window.__svSynergyHint); },
    get synergyFirstEvoCrownReady() { return !!(window.__svSynergyHint); },
    get synergyMaxLvSprintCueReady() { return !!(window.__svSynergyHint); },
    get synergyMultiPrioCueReady() { return !!(window.__svSynergyHint); },
    get synergyAllUpgradeRoundCueReady() { return !!(window.__svSynergyHint); },
    get synergyTripleFusionRoundCueReady() { return !!(window.__svSynergyHint); },
    get synergyNewSlotUnlockTipReady() { return !!(window.__svSynergyHint); },
    get synergyDualFusionCrownedReady() { return !!(window.__svSynergyHint); },
    get synergyTripleCoreLoadedReady() { return !!(window.__svSynergyHint); },
    get synergyLv4FinalPushTagReady() { return !!(window.__svSynergyHint); },
    get synergyDualLv5ReadyTagReady() { return !!(window.__svSynergyHint); },
    get synergyFullSlotFirstFusionCueReady() { return !!(window.__svSynergyHint); },
    get synergyDualCoreChanceTagReady() { return !!(window.__svSynergyHint); },
    get synergyDualMaxSprintTagReady() { return !!(window.__svSynergyHint); },
    get synergyDoubleInstantFuseTagReady() { return !!(window.__svSynergyHint); },
    get synergyTripleFusedBonusTagReady() { return !!(window.__svSynergyHint); },
    get synergyFullSlotInstantFuseTagReady() { return !!(window.__svSynergyHint); },
    get synergyObserverStormGuardReady() { return !!(window.__svSynergyHint); },
    get synergyOneLvEvoSprintTagReady() { return !!(window.__svSynergyHint); },
    get synergyPureBuffRoundTagReady() { return !!(window.__svSynergyHint); }, get slotSummaryWrapCleanReady() { return !!(window.__svSynergyHint); }, get evoPassiveHintGuardReady() { return !!(window.__svSynergyHint); }, get slotSummaryFusedCountReady() { return !!(window.__svSynergyHint); }, get upgradeMatchBadgeReady() { return !!(window.__svSynergyHint); }, get tacticalRolePillReady() { return !!(window.__svSynergyHint); }, get fusionRecipeProgressBadgeReady() { return !!(window.__svSynergyHint); }, get buildGapRecommendPillReady() { return !!(window.__svSynergyHint); }, get buildCompletionProgressReady() { return !!(window.__svSynergyHint); }, get dpsDirectionAndPreMaxGoldReady() { return !!(window.__svSynergyHint); }, get slotChipSpacingCleanReady() { return !!(window.__svSynergyHint); }, get evoGapBadgeReady() { return !!(window.__svSynergyHint); }, get upgradeTagCountBadgeReady() { return !!(window.__svSynergyHint); }, get upgradeCornerRoleBadgeReady() { return !!(window.__svSynergyHint); }, get cornerBadgeNoCollisionReady() { return !!(window.__svSynergyHint); }, get synergyInlineRouteProgressReady() { return !!(window.__svSynergyHint); }, get passiveWeaponTagFitBadgeReady() { return !!(window.__svSynergyHint); }, get lv4MaxFusionGoldBadgeReady() { return !!(window.__svSynergyHint); }, get marketCoreFitBadgeReady() { return !!(window.__svSynergyHint); }, get passiveFusionCompleteBadgeReady() { return !!(window.__svSynergyHint); }, get fullSlotFusionSprintBadgeReady() { return !!(window.__svSynergyHint); }, get levelupFusionGapBadgeReady() { return !!(window.__svSynergyHint); }, get levelupSetPieceBadgeReady() { return !!(window.__svSynergyHint); }, get marketMobileTouchGuardReady() { return !!(window.__svSynergyHint); }, get overMobileTouchGuardReady() { return !!(window.__svSynergyHint); }, get auxModalMobileTouchGuardReady() { return !!(window.__svSynergyHint); }, get remainingModalTouchGuardReady() { return !!(window.__svSynergyHint); }, get levelupRelicCountBadgeReady() { return !!(window.__svSynergyHint); }, get levelupEssenceCountBadgeReady() { return !!(window.__svSynergyHint); }, get levelupActiveSetBadgeReady() { return !!(window.__svSynergyHint); }, get levelupCritRateBadgeReady() { return !!(window.__svSynergyHint); }, get levelupDefenseBadgeReady() { return !!(window.__svSynergyHint); }, get levelupMoveSpeedBadgeReady() { return !!(window.__svSynergyHint); }, annotateMarket: annotateMarketCards,
    get levelCardOneAwayFusionReady() { return !!(window.__svSynergyHint); },
    get fusionCountdownPillReady() { return !!(window.__svSynergyHint); },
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
    get rt275StrictFusionCardMatchReady() { return !!(window.__svSynergyHint); },
    annotateOneAwayFusionCards: function (ownedIds) {
      try {
        _synQsa('#levelOverlay .sv-lvl-one-away-tag').forEach((el) => el.remove());
        const hint = window.__svBuildHud && window.__svBuildHud.getOneAwayFusionHint
          ? window.__svBuildHud.getOneAwayFusionHint(ownedIds)
          : null;
        if (!hint || !hint.missing) return { annotated: 0, hint: null };
        const cards = _synQsa('#levelOverlay .choice-card, #levelOverlay .card, #levelOverlay [data-choice-id], #levelOverlay [data-weapon]');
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
            tag.style.cssText = _synBadgeStyle('rgba(250,204,21,0.22)', 'rgba(250,204,21,0.68)', '#fef08a', 'max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:middle;');
            tag.textContent = (_isEn() ? '⚡ 1 Away · ' : '⚡差1件融合·') + (hint.target || hint.label || '');
            c.appendChild(tag);
            annotated++;
          }
        }
        return { annotated: annotated, hint: hint };
      } catch (_) { return { annotated: 0, hint: null }; }
    },
    get levelSetSynergyMicroBadgeReady() { return !!(window.__svSynergyHint); },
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
        _synQa(ov, '.sv-lvl-set-syn-badge').forEach(function (n) { n.remove(); });
        const cards = _synQa(ov, '#lvChoices > button, #lvChoices > div, .choice-card, .choice, .level-card, .upgrade-card, #levelChoices > button, #levelChoices > div');
        let annotated = 0;
        cards.forEach(function (c) {
          const txt = ((c.textContent || '') + ' ' + (c.dataset ? (c.dataset.set || c.dataset.tags || '') : '')).toLowerCase();
          if (sets.some(function (tk) { return txt.includes(tk); })) {
            const tag = document.createElement('span');
            tag.className = 'sv-lvl-set-syn-badge';
            tag.setAttribute('data-readonly', 'true');
            tag.style.cssText = _synBadgeStyle('rgba(16,185,129,0.22)', 'rgba(52,211,153,0.72)', '#a7f3d0');
            tag.textContent = _isEn() ? '🧩 Set Synergy' : '🧩套装协同';
            c.appendChild(tag);
            annotated++;
          }
        });
        return { annotated: annotated, readOnly: true };
      } catch (_) { return { annotated: 0, readOnly: true }; }
    },
    get marketSynergyHighlightReady() { return !!(window.__svSynergyHint); },
    annotateMarketSynergyCards: function (ownedWeapons) {
      try {
        const ov = _shGetEl('marketOverlay');
        const panel = ov ? _synQ(ov, '.panel') : null;
        if (!panel) return { rendered: false, readOnly: true, matched: 0 };
        const st = window.__SV_STATE__ || window.state;
        const weapons = Array.isArray(ownedWeapons) && ownedWeapons.length ? ownedWeapons : (st && Array.isArray(st.weapons) ? st.weapons.map(function (w) { return String(w.name || w.id || ''); }) : ['磁轨炮', '脉冲主炮']);
        const tokens = weapons.map(function (w) { return String(w).toLowerCase(); }).filter(Boolean);
        let matched = 0;
        const cards = _synQa(ov, '.market-item, .shop-card, #marketGrid > div, #marketList > div, .item-card');
        cards.forEach(function (c) {
          const txt = (c.textContent || '').toLowerCase();
          const hit = tokens.some(function (tk) { return tk.length >= 2 && txt.includes(tk); }) || txt.includes('暴击') || txt.includes('攻速') || txt.includes('冷却');
          if (hit) {
            matched++;
            if (!_synQ(c, '.sv-market-synergy-tag')) {
              const badge = document.createElement('span');
              badge.className = 'sv-market-synergy-tag';
              badge.setAttribute('data-readonly', 'true');
              badge.style.cssText = _synBadgeStyle('rgba(250,204,21,0.2)', 'rgba(250,204,21,0.68)', '#fef08a', ' ');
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
            const head = _synQ(panel, '.panel-head');
            if (head && head.nextSibling) panel.insertBefore(banner, head.nextSibling);
            else panel.appendChild(banner);
          }
          banner.style.display = 'block';
          banner.textContent = _isEn() ? ('⚡ Build Resonance · ' + matched + ' Matching Items') : ('⚡ 流派共鸣 · 命中 ' + matched + ' 件契合商品');
        }
        return { rendered: true, readOnly: true, matched: matched, weaponCount: tokens.length };
      } catch (_) { return { rendered: false, readOnly: true, matched: 0 }; }
    },
    get pauseBuildDiagnosticReady() { return !!(window.__svSynergyHint); },
    renderPauseBuildDiagnostic: function () {
      try {
        const ov = _shGetEl('pauseOverlay');
        const panel = ov ? (_synQ(ov, '.panel') || ov.firstElementChild) : null;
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
    get curseRiskRewardReady() { return !!(window.__svSynergyHint); },
    annotateCurseRiskReward: function () {
      try {
        const ov = _shGetEl('curseOverlay');
        if (!ov) return { annotated: 0, readOnly: true };
        _synQa(ov, '.sv-curse-risk-badge').forEach(function (n) { n.remove(); });
        const cards = _synQa(ov, '#curseChoices > button, #curseChoices > div, .choice-card, .curse-card');
        let annotated = 0;
        cards.forEach(function (c) {
          const txt = (c.textContent || '');
          const isHighRisk = /暴伤|攻击|双倍|狂暴|极限|伤害|\+\d{2,}%/.test(txt);
          const tag = document.createElement('span');
          tag.className = 'sv-curse-risk-badge';
          tag.setAttribute('data-readonly', 'true');
          tag.style.cssText = _synBadgeStyle(isHighRisk ? 'rgba(244,63,94,0.22)' : 'rgba(56,189,248,0.2)', isHighRisk ? 'rgba(251,113,133,0.78)' : 'rgba(125,211,252,0.72)', isHighRisk ? '#fecdd3' : '#bae6fd');
          tag.textContent = _isEn() ? (isHighRisk ? '🔥 High Risk/Reward' : '⚖ Steady Gain') : (isHighRisk ? '🔥高风险高回报' : '⚖稳健收益');
          c.appendChild(tag);
          annotated++;
        });
        return { annotated: annotated, readOnly: true };
      } catch (_) { return { annotated: 0, readOnly: true }; }
    },
    get relicCoreSynergyReady() { return !!(window.__svSynergyHint); },
    annotateRelicWeaponSynergy: function (ownedWeapons) {
      try {
        const ov = _shGetEl('relicOverlay');
        if (!ov) return { annotated: 0, readOnly: true };
        _synQa(ov, '.sv-relic-weapon-syn-badge').forEach(function (n) { n.remove(); });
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
        const cards = _synQa(ov, '#relicChoices > button, #relicChoices > div, .choice-card, .relic-card');
        let annotated = 0;
        cards.forEach(function (c) {
          const txt = ((c.textContent || '') + ' ' + (c.dataset ? (c.dataset.weapon || c.dataset.tags || '') : '')).toLowerCase();
          if (tokens.some(function (tk) { return txt.includes(tk); })) {
            const tag = document.createElement('span');
            tag.className = 'sv-relic-weapon-syn-badge';
            tag.setAttribute('data-readonly', 'true');
            tag.style.cssText = _synBadgeStyle('rgba(168,85,247,0.24)', 'rgba(192,132,252,0.78)', '#e9d5ff');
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
  } catch (_) { _reportSynErr('c21', _); }

  // M613: Level-up overlay (#levelOverlay) read-only "1 level away from weapon fusion" highlight badge
  try {
    window.SurvivorModules = window.SurvivorModules || {};
    window.SurvivorModules.synergyHint = window.SurvivorModules.synergyHint || {};
    window.SurvivorModules.synergyHint.oneAwayFusionBadgeReady = true;
    window.SurvivorModules.synergyHint.annotateLevelOneAwayFusion = function (mockNearNames) {
      try {
        const ov = _shGetEl('levelOverlay');
        if (!ov) return { annotated: 0, readOnly: true };
        _synQa(ov, '.sv-m613-oneaway-badge').forEach(function (n) { n.remove(); });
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
        const cards = _synQa(ov, '#lvChoices > button, #lvChoices > div, .choice-card');
        let annotated = 0;
        cards.forEach(function (c) {
          const txt = c.textContent || '';
          let hit = false;
          nearSet.forEach(function (nm) { if (nm && txt.includes(nm)) hit = true; });
          if (!hit) return;
          const b = document.createElement('span');
          b.className = 'sv-m613-oneaway-badge';
          b.setAttribute('data-readonly', 'true');
          b.style.cssText = _synBadgeStyle('rgba(250,204,21,0.22)', 'rgba(250,204,21,0.78)', '#fef08a');
          b.style.pointerEvents = 'none'; const _en613 = _isEn(); b.textContent = _en613 ? '⚡ 1 Lv to Fusion!' : '🔥临近满级融合';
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
          _synQsa('#lvChoices .card').forEach(function (card) {
            const hasOneAway = !!_synQ(card, '.sv-m613-oneaway-badge, .sv-synergy-chip');
            card.classList.toggle('sv-m648-fusion-ready', hasOneAway);
            const txt = (card.textContent || '');
            const isSynRoute = !hasOneAway && /极寒|冻束|冰核|圣盾战锤|战锤|毒液|蚀毒/.test(txt);
            card.classList.toggle('sv-m671-synergy-route', isSynRoute);
          });
        } catch (_) { _reportSynErr('c22', _); }
      }
    });
  } catch (_) { _reportSynErr('c23', _); }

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
        const cards = _synQa(ov, '.choice-card, .card, button');
        let annotated = 0;
        cards.forEach(function (c) {
          if (!c || _synQ(c, '.sv-m624-res-badge')) return;
          const txt = c.textContent || '';
          const matched = activeNames.some(function (nm) { return nm && txt.includes(nm); }) || txt.includes('套装');
          if (!matched) return;
          const b = document.createElement('span');
          b.className = 'sv-m624-res-badge';
          b.setAttribute('data-readonly', 'true');
          b.style.cssText = _synBadgeStyle('rgba(16,185,129,0.2)', 'rgba(52,211,153,0.75)', '#a7f3d0');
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
  } catch (_) { _reportSynErr('c24', _); }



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
        const cards = _synQa(ov, '.choice-card, .card');
        let annotated = 0;
        cards.forEach(function (c) {
          if (!c || _synQ(c, '.sv-m634-newslot-badge')) return;
          const txt = c.textContent || '';
          const isNewWeapon = (txt.includes('新武器') || txt.includes('Lv.1') || txt.includes('解锁')) &&
            !txt.includes('融合') && !txt.includes('被动') &&
            !ownedNames.some(function (nm) { return nm && txt.includes(nm); });
          if (!isNewWeapon) return;
          const b = document.createElement('span');
          b.className = 'sv-m634-newslot-badge';
          b.setAttribute('data-readonly', 'true');
          b.style.cssText = _synBadgeStyle('rgba(56,189,248,0.18)', 'rgba(56,189,248,0.7)', '#bae6fd', 'margin-left:5px;vertical-align:middle;');
          b.textContent = _isEn() ? '🆕 New Slot' : '🆕新槽位';
          const titleEl = _synQ(c, '.choice-title, .title, h3, h4, strong') || c;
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
  } catch (_) { _reportSynErr('c25', _); }


  // R478 Pain Point 1: Lite Mode single mutually-exclusive badge (★可融合 > 🎯流派核心 > 🆕新武器) + <=16-char plain effect + <=28-char card cap
  try {
    function _r478StripNoise(s) {
      return String(s || '').replace(/\s+/g, ' ').replace(/[（(][^）)]{3,}[）)]/g, '').trim();
    }
    const _R482_WEAPON_LITE_DESC = {
      pulse_cannon: { zh: '高速脉冲连发', en: 'Rapid pulse fire' },
      orbit_blade: { zh: '环身光刃割草', en: 'Orbiting blades' },
      chain_arc: { zh: '连锁雷电弹跳', en: 'Bouncing lightning' },
      seeker_swarm: { zh: '蜂群追踪打击', en: 'Homing micro-drones' },
      void_hole: { zh: '引力黑洞聚怪', en: 'Gravity well pull' },
      float_turret: { zh: '浮游炮自动打', en: 'Auto-fire turrets' },
      blood_reaver: { zh: '吸血挥砍狂暴', en: 'Lifesteal cleave' },
      prism_laser: { zh: '棱镜穿透激光', en: 'Refracting laser' },
      frost_nova_orb: { zh: '寒冰新星冻结', en: 'Freezing frost nova' },
      venom_spitter: { zh: '毒池腐蚀融甲', en: 'Corrosive venom pool' },
      chrono_lance: { zh: '量子光矛穿刺', en: 'Piercing chrono lance' },
      gravity_mortar: { zh: '重炮震荡聚怪', en: 'Heavy gravity mortar' },
      phantom_chakram: { zh: '相位星轮往返', en: 'Returning phase disc' },
      nova_shotgun: { zh: '扇形近距散射', en: 'Spread fusion blast' },
      rail_sniper: { zh: '蓄力全屏磁轨', en: 'Piercing rail sniper' },
      flame_thrower: { zh: '扇形烈焰灼烧', en: 'Cone inferno burn' },
      tesla_coil: { zh: '雷塔高压电击', en: 'High-volt tesla coil' },
      cryo_beam: { zh: '极寒射线冰封', en: 'Chilling cryo beam' },
      void_scythe: { zh: '虚空死神大镰', en: 'Wide void scythe' },
      nanite_cloud: { zh: '纳米蚀云追踪', en: 'Tracking nanite cloud' },
      ion_cannon: { zh: '天基离子轰炸', en: 'Orbital ion strike' },
      plasma_nova: { zh: '等离子星环爆', en: 'Expanding plasma ring' },
      aegis_hammer: { zh: '圣盾锤震退敌', en: 'Knockback aegis slam' },
      singularity_cannon: { zh: '奇点引爆塌缩', en: 'Collapsing void blast' }
    };
    const _R486_PASSIVE_LITE_DESC = {
      p_fp: { zh: '火力与暴伤提升', en: 'Firepower & Crit DMG up', ic: '⚔', col: '#fb7185' },
      p_ag: { zh: '迅捷与闪避提升', en: 'Agility & Dodge up', ic: '👟', col: '#38bdf8' },
      p_en: { zh: '异能与异常增伤', en: 'Energy & Status DMG up', ic: '🔮', col: '#c084fc' },
      p_dodgec: { zh: '闪避转暴击冲刺增伤', en: 'Dodge-to-Crit & Dash burst', ic: '👟', col: '#38bdf8' },
      p_shk_cd: { zh: '暴击感电缩冲刺冷却', en: 'Crit Shock & Dash CDR', ic: '⚡', col: '#facc15' },
      p_shatter: { zh: '碎冰爆炸伤害+45%', en: 'Shatter blast +45% DMG', ic: '❄', col: '#67e8f9' },
      p_sunder: { zh: '攻击破甲满层加暴伤', en: 'Armor Sunder & Crit DMG', ic: '⚔', col: '#fb923c' },
      p_vital: { zh: '最大生命大幅提升', en: 'Max HP boost', ic: '🛡', col: '#4ade80' },
      p_multi_el: { zh: '每类异常全伤+10%', en: '+10% DMG per status type', ic: '🔮', col: '#c084fc' },
      p_burn_spr: { zh: '灼烧死亡引爆传染', en: 'Burn explodes on kill', ic: '🔥', col: '#f97316' },
      p_execute: { zh: '残血斩杀回护盾', en: 'Execute low-HP & shield', ic: '⚔', col: '#f43f5e' },
      p_shd_ov: { zh: '持盾三围与反应+20%', en: 'Shielded: +20% stats', ic: '🛡', col: '#38bdf8' },
      p_pierce_d: { zh: '穿透增伤与首领加成', en: 'Pierce & Boss DMG up', ic: '🎯', col: '#fb7185' },
      p_boss_sl: { zh: '精英首领增伤+22%', en: '+22% Elite & Boss DMG', ic: '⚔', col: '#f43f5e' },
      p_en_to_ag: { zh: '异能转迅捷三维共鸣', en: 'Energy-to-Agility boost', ic: '🔮', col: '#a78bfa' },
      p_fp_to_sh: { zh: '击杀定时充能护盾', en: 'Auto-charge shield on kill', ic: '🛡', col: '#38bdf8' },
      p_venom: { zh: '攻击附毒灼烧增伤', en: 'Poison & Burn on hit', ic: '☣', col: '#4ade80' },
      p_bleed: { zh: '攻击流血衰变增伤', en: 'Bleed & Decay on hit', ic: '🩸', col: '#fb7185' },
      p_combo_a: { zh: '融合神器伤害+30%', en: 'Fusion skill DMG +30%', ic: '★', col: '#facc15' },
      p_myth_ec: { zh: '暗金装备全三围加成', en: 'Mythic gear stats up', ic: '★', col: '#fbbf24' },
      p_aegis_pl: { zh: '全局减伤与生命提升', en: 'Damage reduction & Max HP', ic: '🛡', col: '#60a5fa' },
      p_regen_na: { zh: '持续回血与护盾上限', en: 'HP regen & Max Shield', ic: '🛡', col: '#4ade80' },
      p_last_st: { zh: '残血触发大盾清弹', en: 'Low-HP shield & clear', ic: '🛡', col: '#38bdf8' },
      p_iron_sk: { zh: '受击减伤引爆反震', en: 'On-hit DR & Void shock', ic: '🛡', col: '#94a3b8' },
      p_dash_shd: { zh: '冲刺回盾清弹冰爆', en: 'Dash shield & bullet clear', ic: '👟', col: '#67e8f9' },
      p_vamp_au: { zh: '定时范围吸血回盾', en: 'Periodic AoE lifesteal', ic: '🩸', col: '#f43f5e' },
      p_adapt_ar: { zh: '全局减伤反应减冷却', en: 'Global DR & Reaction CDR', ic: '🛡', col: '#60a5fa' },
      p_shd_bulwark: { zh: '护盾上限与持盾减伤', en: 'Max Shield & Shield DR', ic: '🛡', col: '#38bdf8' },
      p_shd_surge: { zh: '持盾全伤+24%暴击回盾', en: 'Shielded: +24% DMG & Crit', ic: '⚡', col: '#facc15' },
      p_shd_thorns: { zh: '持盾增伤受击高压反震', en: 'Shield DMG & shock thorns', ic: '⚡', col: '#38bdf8' },
      p_shd_leech: { zh: '击杀回盾持盾加攻速', en: 'Kill shield & Shield ASPD', ic: '🛡', col: '#4ade80' },
      p_status_cap: { zh: '全异常上限+2层', en: 'Max status stacks +2', ic: '🔮', col: '#c084fc' },
      p_dot_res: { zh: '冰火附伤与持续减伤', en: 'Frost/Burn & DoT resist', ic: '❄', col: '#67e8f9' },
      p_shd_barrier: { zh: '每6秒回盾清弹催化', en: '6s Shield & bullet clear', ic: '🛡', col: '#38bdf8' },
      p_second_wind: { zh: '受击回血回盾加攻速', en: 'On-hit heal & ASPD surge', ic: '🛡', col: '#4ade80' },
      p_over_crit: { zh: '暴击与暴伤评级提升', en: 'Crit Rate & Crit DMG up', ic: '🎯', col: '#facc15' },
      p_shd_regen: { zh: '持续回盾与减伤评级', en: 'Shield regen & global DR', ic: '🛡', col: '#38bdf8' },
      p_armor_shred: { zh: '无视护甲破甲增伤', en: 'Armor pierce & Sunder DMG', ic: '⚔', col: '#fb923c' },
      p_thorns_aura: { zh: '受击反伤触发冰雷', en: 'Thorns Freeze+Shock arc', ic: '⚡', col: '#67e8f9' },
      p_elem_master: { zh: '异常与反应伤+22%', en: 'Status & reaction +22%', ic: '🔮', col: '#c084fc' },
      p_berserk_pulse: { zh: '常驻攻速残血狂暴', en: 'ASPD up & Low-HP berserk', ic: '🔥', col: '#f43f5e' },
      p_boss_shred: { zh: '首领叠层易伤破甲', en: 'Stack Boss vuln & shred', ic: '🎯', col: '#fb7185' },
      p_crit_echo: { zh: '暴击追击感电雷弧', en: 'Crit triggers lightning', ic: '⚡', col: '#facc15' },
      p_summon_sync: { zh: '召唤与炮台伤+16%', en: 'Summon & turret +16% DMG', ic: '🌀', col: '#38bdf8' },
      p_cd_surge: { zh: '冷却与冲刺加速', en: 'Skill & Dash CDR boost', ic: '⚡', col: '#67e8f9' },
      p_gold_power: { zh: '金币+25%囤钱增伤', en: '+25% Gold & Gold-to-DMG', ic: '💰', col: '#fbbf24' },
      p_frost_vuln: { zh: '攻击冻结冰冻易伤', en: 'Freeze on hit & +28% vuln', ic: '❄', col: '#67e8f9' },
      p_react_amp: { zh: '元素反应伤+28%', en: 'Elemental reaction +28%', ic: '🔮', col: '#c084fc' }
    };
    window.__svGetLiteWeaponDesc = function (wid, isEn) {
      const e = wid && _R482_WEAPON_LITE_DESC[wid];
      if (!e) return '';
      return isEn ? e.en : e.zh;
    };
    window.__svGetLitePassiveDesc = function (pid, isEn) {
      const e = pid && _R486_PASSIVE_LITE_DESC[pid];
      if (!e) return '';
      return isEn ? e.en : e.zh;
    };
    function _r478CompactDesc(raw, maxLen, wid, isEn) {
      const mapped = wid ? (window.__svGetLiteWeaponDesc(wid, isEn) || window.__svGetLitePassiveDesc(wid, isEn)) : '';
      if (mapped && (isEn || mapped.length <= maxLen)) return mapped;
      let cleaned = _r478StripNoise(raw)
        .replace(/^【[^】]+】/, '')
        .replace(/\[([^\]]+)\]/g, '$1')
        .replace(/\[[^\]]*$/g, '')
        .replace(/【[^】]*$/g, '')
        .trim();
      const firstSeg = cleaned.split(/[；;。!！\n]/)[0].trim() || cleaned;
      if (firstSeg.length <= maxLen) return firstSeg;
      const clause = firstSeg.split(/[，,且]/)[0].trim();
      if (clause.length >= 4 && clause.length <= maxLen) return clause;
      let cut = firstSeg.slice(0, Math.max(4, maxLen - 1)).trim();
      cut = cut.replace(/[\[\]【】()（）、，,·:：\-+]+$/, '').trim();
      if (/^[A-Za-z0-9\s.,+%/:–-]+$/.test(cut) && /\s/.test(cut)) {
        const sp = cut.lastIndexOf(' ');
        if (sp >= 4) cut = cut.slice(0, sp).trim();
      }
      return cut + '…';
    }
    function _r478EnforceLiteCards() {
      const lvOv = document.getElementById('levelOverlay');
      if (!lvOv || !lvOv.classList.contains('show')) return;
      const box = document.getElementById('lvChoices');
      if (!box) return;
      const isCompact = document.body.classList.contains('ui-compact');
      const isEn = _isEn();
      const cards = box.children;
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        if (!card || !card.classList || !card.classList.contains('card')) continue;
        // 1) Collect priority for mutually-exclusive corner badge: ★可融合 > 🎯流派核心 > 🆕新武器
        // R481: Only true Lv.8+ fusion-ready or 1-step evo cards get ★可融合; never Lv.1 unowned pairs
        const hasFus = Boolean(card.classList.contains('sv-synergy-card-ready') || _synQ(card, '.sv-upgrade-match-badge.evo-now, .sv-m613-oneaway-badge, .sv-fusion-complete-pill'));
        const hasCore = Boolean(card.classList.contains('plan-hit') || _synQ(card, '.sv-m624-res-badge, .sv-upgrade-match-badge, .sv-passive-tag-fit-pill, .sv-market-core-fit-pill'));
        const hasNew = Boolean(_synQ(card, '.sv-m634-newslot-badge'));
        const microSel = '.sv-synergy-chip, .sv-upgrade-match-badge, .sv-m624-res-badge, .sv-m634-newslot-badge, .sv-owned-lv-chip, .sv-lv4-max-ready-pill, .sv-gap-fill-pill, .sv-m613-oneaway-badge, .sv-card-corner-badge, .sv-evo-gap-badge, .sv-fusion-complete-pill, .sv-lv-prog-chip, .sv-lvl-set-syn-badge, .sv-passive-tag-fit-pill, .sv-relic-weapon-syn-badge, .sv-role-pill, .sv-synergy-route-pill, .sv-tag-count-badge, .sv-dps-dir-pill, .sv-fullslot-chip';
        const micros = _synQa(card, microSel);
        for (let m = 0; m < micros.length; m++) {
          micros[m].style.display = 'none';
        }
        let sole = _synQ(card, '.sv-r478-sole-badge');
        const head = _synQ(card, '.lv-card-head') || card.firstElementChild;
        // R483 BP-R482-BLUE-1: Pop Arcade die-cut white-border sticker icon on level-up cards
        if (head && !_synQ(head, '.sv-r483-sticker-icon')) {
          const titleEl = _synQ(head, '.lv-card-title');
          const wid = (card.dataset && card.dataset.wid) || '';
          const wCfg = wid && typeof GAME_DATA !== 'undefined' && GAME_DATA.WEAPONS && GAME_DATA.WEAPONS[wid];
          const pMeta = !wCfg && wid ? _R486_PASSIVE_LITE_DESC[wid] : null;
          const iconGlyph = (wCfg && wCfg.icon) || (pMeta && pMeta.ic) || (titleEl && titleEl.textContent && titleEl.textContent.match(/[🔥⚡❄☣🎯➤◉🔱⬡❖★⚔🛡🌀☀☄🔨⚛]/u) ? titleEl.textContent.match(/[🔥⚡❄☣🎯➤◉🔱⬡❖★⚔🛡🌀☀☄🔨⚛]/u)[0] : '⚡');
          const accent = (wCfg && wCfg.color) || (pMeta && pMeta.col) || (titleEl && titleEl.style && titleEl.style.color) || '#38bdf8';
          const sticker = document.createElement('span');
          sticker.className = 'sv-r483-sticker-icon';
          sticker.setAttribute('aria-hidden', 'true');
          sticker.style.background = 'radial-gradient(circle at 32% 28%, ' + accent + '55 0%, #1e1640 78%)';
          sticker.style.color = accent;
          sticker.textContent = iconGlyph;
          head.style.alignItems = 'center';
          head.insertBefore(sticker, head.firstChild);
        }
        const badgeText = hasFus ? (isEn ? '★Fusion' : '★可融合') : (hasCore ? (isEn ? '🎯Core' : '🎯流派核心') : (hasNew ? (isEn ? '🆕New' : '🆕新武器') : ''));
        if (badgeText && head) {
          if (!sole) {
            sole = document.createElement('span');
            sole.className = 'sv-r478-sole-badge';
            sole.style.cssText = 'display:inline-flex;align-items:center;padding:2px 6px;border-radius:8px;font-size:10px;font-weight:800;white-space:nowrap;background:rgba(255,202,40,0.2);border:1.5px solid #FFCA28;color:#FFE066;flex-shrink:0;';
            head.appendChild(sole);
          }
          sole.textContent = badgeText;
          sole.style.display = 'inline-flex';
        } else if (sole) {
          sole.style.display = 'none';
        }
        // 2) R481: Filter noise tags instead of blind tt.slice(0,4); compact description cleanly <=16 chars
        const tags = _synQa(card, '.tag-row .tag');
        let tagLen = 0;
        let shownTags = 0;
        for (let t = 0; t < tags.length; t++) {
          if (tags[t].dataset.r478FullTag) {
            tags[t].textContent = tags[t].dataset.r478FullTag;
          }
          const rawTag = (tags[t].textContent || '').trim();
          const isNoiseTag = /^(被动槽|⚠暂不配对|Passive\s*Slot|⚠\s*No\s*Pair)/i.test(rawTag);
          if (isCompact) {
            if (isNoiseTag || shownTags >= 2) {
              tags[t].style.display = 'none';
            } else {
              tags[t].style.display = '';
              shownTags++;
              tagLen += rawTag.replace(/\s+/g, '').length;
            }
          } else {
            tags[t].style.display = '';
          }
        }
        const descEl = _synQ(card, '.card-desc-clamp');
        if (descEl) {
          if (!descEl.dataset.r478FullDesc) descEl.dataset.r478FullDesc = (descEl.textContent || '').trim();
          if (isCompact) {
            const titleEl = _synQ(card, '.lv-card-title');
            const titleLen = (titleEl ? (titleEl.textContent || '').replace(/\s+/g, '') : '').length;
            const badgeLen = badgeText ? badgeText.replace(/\s+/g, '').length : 0;
            const budget = Math.min(16, Math.max(6, 28 - titleLen - badgeLen - Math.min(8, tagLen)));
            descEl.textContent = _r478CompactDesc(descEl.dataset.r478FullDesc, budget, card.dataset.wid || '', isEn);
            descEl.style.whiteSpace = 'nowrap';
            descEl.style.overflow = 'hidden';
            descEl.style.textOverflow = 'ellipsis';
          } else {
            descEl.textContent = descEl.dataset.r478FullDesc;
            descEl.style.whiteSpace = '';
          }
        }
      }
    }
    _svCss('#lvChoices .card{transition:transform .12s cubic-bezier(.22,1,.36,1),box-shadow .12s ease,border-color .14s ease;}'
      + '#lvChoices .card:active{transform:translateY(2px) scale(0.985)!important;border-color:#FFE066!important;box-shadow:0 1px 0 #1a1033,0 0 14px rgba(255,224,102,0.36)!important;}'
      + '#lvChoices .card:hover .sv-r483-sticker-icon,#lvChoices .card:active .sv-r483-sticker-icon{transform:scale(1.06) rotate(-3deg);}'
      + 'body.sv-eco-mode #lvChoices .card,body.sv-eco-mode #lvChoices .card .sv-r483-sticker-icon{transition:none!important;transform:none!important;}');
    window.__svEnforceR478LiteCards = _r478EnforceLiteCards;
    watchSynNode(_shGetEl('levelOverlay'), { attributes: true, attributeFilter: ['class', 'style'] }, _r478EnforceLiteCards);
    watchSynNode(_shGetEl('lvChoices'), { childList: true }, function () {
      _r478EnforceLiteCards();
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(_r478EnforceLiteCards);
    });
  } catch (e478) { _reportSynErr('r478', e478); }

})();
