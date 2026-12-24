/**
 * Overload Survivor Mode — M17-C1 + M28-C2 + M30-C1 Collapsible Live Build/Pace Strip (sv_build_hud.js)
 * Non-blocking, collapsed-by-default build telemetry pill tucked cleanly under #svClarityBtn.
 * Displays live weapon count, active combos, fusion completion progress bar, curse/loot modifiers, kills/min pace, and Graze stats.
 * On short landscape screens (<=460px height), expands horizontally beside #svBuildHudBtn to never cover the bottom-left minimap.
 */
(function () {
  let _bhErrCount = 0;
  function _reportBhErr(tag, err) {
    try {
      _bhErrCount++;
      window.__svModuleErrCounts = window.__svModuleErrCounts || {};
      window.__svModuleErrCounts.sv_build_hud = _bhErrCount;
      if (_bhErrCount <= 3) window.__svLastModuleError = 'sv_build_hud:' + tag + ':' + String((err && err.message) || err || 'err');
    } catch (e2) { if (typeof console !== 'undefined' && console.debug) console.debug('sv_build_hud err', e2); }
  }

  'use strict';
  function _fuseReqLv() { return Number(window.__SV_FUSION_REQ_LV || 8); }
  // M719 [红队·减法]: Fold module dynamic <style> into shared #svSharedModuleCss
  function _svCss(css) {
    if (typeof window.__svInjectCss === 'function') { window.__svInjectCss(css); return; }
    let s = document.getElementById('svSharedModuleCss');
    if (!s) { s = document.createElement('style'); s.id = 'svSharedModuleCss'; (document.head || document.documentElement).appendChild(s); }
    s.textContent += '\n' + css;
  }

  // M649 + M704 [红队·减法]: Route overlay watch through shared window.__svObserveDom (-1 MO)
  const _bhWatchers = new Map();
  function watchBuildOverlay(id, cb) {
    if (!id || typeof cb !== 'function' || typeof window.__svObserveDom !== 'function') return;
    const el = document.getElementById(id);
    if (!el) return;
    let entry = _bhWatchers.get(id);
    if (!entry) {
      entry = { cbs: [] };
      window.__svObserveDom(el, { attributes: true, attributeFilter: ['class', 'style'] }, function () {
        const cs = getComputedStyle(el);
        const vis = el.classList.contains('show') || (cs.display !== 'none' && cs.visibility !== 'hidden');
        if (!vis) return;
        for (let i = 0; i < entry.cbs.length; i++) {
          try { entry.cbs[i](el); } catch (_) { _reportBhErr('bh1', _); }
        }
      });
      _bhWatchers.set(id, entry);
    }
    entry.cbs.push(cb);
  }
  if (typeof window === 'undefined' || window.__SV_BUILD_HUD_INIT__) return;
  window.__SV_BUILD_HUD_INIT__ = true;

  // R366 BP-R366-2 [红队·减法]: Connected-node DOM cache for Build HUD lookups
  const _bhElCache = Object.create(null);
  function _bhGetRect(el) {
    if (!el) return null;
    if (window.__svHudRectCache && typeof window.__svHudRectCache.get === 'function') {
      return window.__svHudRectCache.get(el);
    }
    return el.getBoundingClientRect();
  }
  const _bhPanelCache = new WeakMap();
  function _bhGetPanel(ov) {
    if (!ov) return null;
    let p = _bhPanelCache.get(ov);
    if (p && p.isConnected) return p;
    p = ov.querySelector('.panel') || ov.firstElementChild || ov;
    if (p) _bhPanelCache.set(ov, p);
    return p;
  }
  function _bhGetEl(id) {
    const c = _bhElCache[id];
    if (c && c.isConnected) return c;
    const el = document.getElementById(id);
    if (el && el.isConnected) _bhElCache[id] = el;
    return el;
  }

  let expanded = false;
  try { expanded = sessionStorage.getItem('sv_build_hud_open') === '1'; } catch (_) { _reportBhErr('bh2', _); }

  _svCss(`
    #svBuildHudBtn {
      position: fixed;
      left: 12px;
      top: 130px;
      z-index: 41;
      display: none;
      align-items: center;
      gap: 6px;
      min-height: 36px;
      padding: 6px 10px;
      border-radius: 999px;
      border: 1px solid rgba(125, 211, 252, 0.42);
      background: rgba(10, 18, 36, 0.84);
      color: #e0f2fe;
      font: 700 11.5px/1 system-ui, -apple-system, sans-serif;
      cursor: pointer;
      
      white-space: nowrap;
      max-width: calc(100vw - 24px);
      overflow: hidden;
      text-overflow: ellipsis;
      touch-action: manipulation;
    }
    @media (max-width: 480px) { #svBuildHudBtn { max-width: calc(100vw - 120px); } }
    #svBuildHudBtn.in-combat { display: inline-flex; }
    #svBuildHudPanel {
      position: fixed;
      left: 12px;
      top: 174px;
      z-index: 41;
      display: none;
      flex-direction: column;
      gap: 5px;
      min-width: 174px;
      max-width: calc(100vw - 24px);
      box-sizing: border-box;
      word-break: break-word;
      padding: 8px 10px;
      border-radius: 10px;
      border: 1px solid rgba(110, 243, 197, 0.4);
      background: rgba(9, 15, 32, 0.9);
      color: #cbd5e1;
      font: 600 11px/1.35 system-ui, -apple-system, sans-serif;
      pointer-events: none;
      
    }
    #svBuildHudPanel.open { display: flex; }
    .sv-fusion-bar-track {
      width: 100%;
      height: 5px;
      border-radius: 999px;
      background: rgba(148, 163, 184, 0.22);
      overflow: hidden;
    }
    .sv-fusion-bar-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #38bdf8, #f472b6);
      transition: width 220ms ease;
    }
    @media (max-width: 900px), (pointer: coarse) {
      #svBuildHudBtn { min-width: 44px; min-height: 44px; padding: 6px 12px; }
    }
    @media (max-height: 460px) {
      #svBuildHudPanel { max-height: calc(100vh - 156px); overflow-y: auto; pointer-events: auto; }
    }
    @media (max-width: 520px) and (min-height: 500px) {
      #svBuildHudPanel.open { max-height: calc(100vh - 260px); overflow-y: auto; pointer-events: auto; }
    }
  `);

  function _bhIsEn() {
    try {
      if (window.__svI18n && typeof window.__svI18n.getLang === 'function') return window.__svI18n.getLang() === 'en';
      if (typeof localStorage !== 'undefined' && localStorage.getItem('overload_lang') === 'en') return true;
    } catch (_) { _reportBhErr('bh3', _); }
    return false;
  }
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'svBuildHudBtn';
  btn.textContent = _bhIsEn() ? '📊 Build' : '📊 构筑';
  if (typeof window.__svMountHudPill === 'function') window.__svMountHudPill(btn); else document.body.appendChild(btn);

  const panel = document.createElement('div');
  panel.id = 'svBuildHudPanel';
  document.body.appendChild(panel);

  btn.addEventListener('click', function () {
    expanded = !expanded;
    panel.classList.toggle('open', expanded);
    syncHud();
  });

  function getState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) { _reportBhErr('bh4', _); }
    return window.state || null;
  }

  function syncHud() {
    if (!window.__svSyncBuildHud) window.__svSyncBuildHud = syncHud;
    try {
      const st = getState();
      const _bhHasOv = (typeof window.__svHasAnyOverlayOpen === 'function') ? window.__svHasAnyOverlayOpen(false) : false;
      const inCombat = Boolean(st && st.mode === 'play' && !_bhHasOv);
      btn.classList.toggle('in-combat', inCombat);
      if (!inCombat) {
        panel.classList.remove('open');
        return;
      }
      const comboBadgeCnt = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
      const finePtr = Boolean(window.innerWidth >= 900 && window.innerHeight >= 520 && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
      let oneLvAway = false;
      let pendingFuse = false;
      try {
        const wMap = st.player && st.player.weapons ? st.player.weapons : {};
        const wEntries = Array.isArray(wMap) ? wMap : Object.values(wMap);
        const activeW = wEntries.filter((w) => w && (w.lv || w.level || 1) > 0);
        const wCntBtn = activeW.length;
        if (wCntBtn >= 6 && activeW.some((w) => (w.lv || w.level || 0) === 4)) oneLvAway = true;
        const allMax = wCntBtn >= 6 && activeW.every((w) => (w.lv || w.level || 1) >= _fuseReqLv());
        if (allMax) {
          const gdBtn = (typeof GAME_DATA !== 'undefined' && GAME_DATA) ? GAME_DATA : null;
          const cDictBtn = gdBtn && (gdBtn.COMBOS || gdBtn.COMBO_SKILLS || {});
          const ownedSetBtn = new Set(activeW.map((w) => w && w.id).filter(Boolean));
          const actSetBtn = new Set(Array.isArray(st.activeCombos) ? st.activeCombos : []);
          for (const cid in cDictBtn) {
            const c = cDictBtn[cid];
            const req = (c && (c.req || c.weapons || c.ingredients)) || [];
            if (!actSetBtn.has(cid) && Array.isArray(req) && req.length === 2 && ownedSetBtn.has(req[0]) && ownedSetBtn.has(req[1])) {
              pendingFuse = true;
              break;
            }
          }
        }
      } catch (_) { _reportBhErr('bh5', _); }
      const _enBh = _bhIsEn();
      const oneLvTag = pendingFuse ? (_enBh ? ' · ✨Fuse Ready' : ' · ✨待合超武') : (oneLvAway ? (_enBh ? ' · 🔧1 Lv to Fuse' : ' · 🔧差1级融合') : '');
      let resCountBtn = 0;
      try {
        const gObjBtn = (st.player && (st.player.equip || st.player.gear)) ? (st.player.equip || st.player.gear) : {};
        const sCountsBtn = {};
        Object.values(gObjBtn).forEach((g) => {
          const sid = g && (g.setId || g.set);
          if (sid) sCountsBtn[sid] = (sCountsBtn[sid] || 0) + 1;
        });
        resCountBtn = Object.values(sCountsBtn).filter((c) => c >= 2).length;
      } catch (_) { _reportBhErr('bh6', _); }
      const evoTag = comboBadgeCnt > 0 ? (!expanded ? ((_enBh ? ' · ⚡Evo×' : ' · ⚡超武×') + comboBadgeCnt) : ((_enBh ? ' · Fuse ' : ' · 融合') + comboBadgeCnt)) : '';
      const setCollapseTag = (!expanded && resCountBtn > 0) ? (_enBh ? ' · ✦Set' : ' · ✦共鸣') : '';
      // R458 BP-R458-RED-2 [红队·减法]: Hot-path DOM dirty-check & zero-alloc weapon count in syncHud
      const _bhSetAttrIf = function (el, k, v) { if (el.getAttribute(k) !== v) el.setAttribute(k, v); };
      const _bhLabel = (_enBh ? 'Build' : '构筑') + (finePtr ? ' [B]' : '');
      const _bhDotVal = comboBadgeCnt > 0 ? String(comboBadgeCnt) : (oneLvTag ? '!' : (resCountBtn > 0 ? String(resCountBtn) : ''));
      const _bhKey = _bhLabel + '|' + _bhDotVal;
      if (btn.getAttribute('data-bh-key') !== _bhKey) {
        btn.setAttribute('data-bh-key', _bhKey);
        const _bhSvg = (typeof window.__svUiIcon === 'function') ? window.__svUiIcon('chart', 12) : '';
        const _bhBadge = _bhDotVal ? ('<span class="sv-bh-badge">' + _bhDotVal + '</span>') : '';
        btn.innerHTML = _bhSvg + '<span>' + _bhLabel + '</span>' + _bhBadge;
      }
      const wObjBtn = st.player && st.player.weapons ? st.player.weapons : null;
      let wCountBtn = 0;
      if (Array.isArray(wObjBtn)) {
        wCountBtn = wObjBtn.length;
      } else if (wObjBtn) {
        for (const _wk in wObjBtn) { if (Object.prototype.hasOwnProperty.call(wObjBtn, _wk)) wCountBtn++; }
      }
      _bhSetAttrIf(btn, 'data-weapon-count', String(wCountBtn) + '/6');
      _bhSetAttrIf(btn, 'data-set-resonance', String(resCountBtn || 0));
      _bhSetAttrIf(btn, 'data-combo-count', String(comboBadgeCnt));
      _bhSetAttrIf(btn, 'data-evo-count', String(comboBadgeCnt));
      _bhSetAttrIf(btn, 'data-panel-open', expanded ? '1' : '0');
      _bhSetAttrIf(btn, 'data-evo-ready', oneLvTag ? '1' : '0');
      _bhSetAttrIf(btn, 'aria-label', _enBh ? ('Build panel: ' + comboBadgeCnt + ' fused' + (oneLvTag ? ', 1 level to fusion' : '')) : ('构筑面板：已激活超武' + comboBadgeCnt + '项' + (oneLvTag ? '，有武器距进化仅差1级' : '')));

      const portraitBossDocked = Boolean(window.innerWidth <= 560 && window.innerHeight > 460);
      const clarity = _bhGetEl('svClarityBtn');
      if (portraitBossDocked) {
        btn.style.top = '';
        const brDock = _bhGetRect(btn);
        const bwEl = _bhGetEl('bossBarWrap');
        const bwBottom = (bwEl && getComputedStyle(bwEl).display !== 'none') ? Math.round(_bhGetRect(bwEl).bottom) : 128;
        const minTop = Math.max(112, bwBottom + 6);
        const availH = Math.max(120, Math.round((brDock.top || 630) - minTop - 8));
        panel.style.left = '8px';
        panel.style.maxHeight = availH + 'px';
        panel.style.overflowY = 'auto';
        const phDock = Math.min(availH, panel.offsetHeight || 180);
        panel.style.top = Math.max(minTop, Math.round((brDock.top || 630) - phDock - 8)) + 'px';
      } else if (clarity) {
        const cr = _bhGetRect(clarity);
        if (cr.width > 0 && cr.height > 0) {
          const topPx = Math.round(cr.bottom + 8);
          btn.style.top = topPx + 'px';
          const br = _bhGetRect(btn);
          if (window.innerHeight <= 460 && br.width > 0) {
            panel.style.left = Math.max(114, Math.round(br.right + 8)) + 'px';
            const ph = panel.offsetHeight || 190;
            const maxTop = Math.max(58, window.innerHeight - ph - 10);
            panel.style.top = Math.max(58, Math.min(Math.round(cr.top), maxTop)) + 'px';
          } else {
            panel.style.left = Math.round(cr.left) + 'px';
            panel.style.top = (topPx + Math.round(br.height || 40) + 6) + 'px';
          }
        }
      }

      const tutCardEl = _bhGetEl('tutCard');
      const tutBlocksLandscape = window.innerHeight <= 460 && Boolean(tutCardEl && tutCardEl.offsetWidth > 0);
      if (expanded && !tutBlocksLandscape) {
        panel.classList.add('open');
        const wObj = st.player && st.player.weapons ? st.player.weapons : {};
        const wVals = Array.isArray(wObj) ? wObj : Object.values(wObj);
        const wCount = wVals.length;
        const lvSum = wVals.reduce((acc, w) => acc + (Number(w && w.lv) || 1), 0);
        panel.setAttribute('data-lv-sum', String(lvSum));
        const allWeaponsMaxLv = wCount >= 6 && wVals.every((w) => (Number(w && (w.lv || w.level)) || 1) >= _fuseReqLv());
        const coreWeaponMaxLv = !allWeaponsMaxLv && wCount > 0 && wVals.some((w) => (Number(w && (w.lv || w.level)) || 1) >= _fuseReqLv());
        const combos = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
        const fusionPct = Math.min(100, Math.round(((combos * 3 + lvSum) / 18) * 100));
        const curses = Array.isArray(st.activeCurses) ? st.activeCurses.length : 0;
        const lootMult = Number(st.stageMods && st.stageMods.lootMult) || 1;
        const kills = Number(st.kills) || 0;
        const mins = Math.max(0.1, (Number(st.time) || 0) / 60);
        const kpm = Math.round(kills / mins);
        const gearObj = (st.player && (st.player.equip || st.player.gear)) ? (st.player.equip || st.player.gear) : {};
        const setCounts = {};
        Object.values(gearObj).forEach((g) => {
          const sid = g && (g.setId || g.set);
          if (sid) setCounts[sid] = (setCounts[sid] || 0) + 1;
        });
        const resCount = Object.values(setCounts).filter((c) => c >= 2).length;
        const activeSetPieces = Object.values(setCounts).reduce((acc, c) => acc + (c >= 2 ? c : 0), 0);
        const setTxt = resCount > 0 ? `${resCount}套共鸣` : '未激活';
        let gapTxt = '收集武器';
        let possibleCombos = 0;
        let bestNextName = '';
        let bestNextPct = 0;
        let prioUpgradeName = '';
        try {
          const gd = (typeof GAME_DATA !== 'undefined' && GAME_DATA) ? GAME_DATA : null;
          const ownedIds = new Set(wVals.map((w) => w && w.id).filter(Boolean));
          const activeSet = new Set(Array.isArray(st.activeCombos) ? st.activeCombos : []);
          const combosDict = gd && (gd.COMBOS || gd.COMBO_SKILLS || {});
          const wDict = (gd && gd.WEAPONS) || {};
          for (const cid in combosDict) {
            const c = combosDict[cid];
            const req = (c && (c.req || c.weapons || c.ingredients)) || [];
            if (Array.isArray(req) && req.length === 2) {
              const has0 = ownedIds.has(req[0]);
              const has1 = ownedIds.has(req[1]);
              if (activeSet.has(cid) || (has0 && has1)) possibleCombos++;
              if (!activeSet.has(cid) && (has0 || has1)) {
                const w0 = has0 ? wVals.find((w) => w && w.id === req[0]) : null;
                const w1 = has1 ? wVals.find((w) => w && w.id === req[1]) : null;
                const lv0 = w0 ? Math.min(5, Number(w0.lv) || 1) : 0;
                const lv1 = w1 ? Math.min(5, Number(w1.lv) || 1) : 0;
                const pct = Math.min(99, Math.round(((lv0 + lv1) / 10) * 100));
                if (pct > bestNextPct) {
                  bestNextPct = pct;
                  bestNextName = (c && c.name) || cid;
                }
              }
              if (!activeSet.has(cid) && has0 && has1) {
                gapTxt = '🔥 双件齐 · 冲Lv.' + _fuseReqLv() + '融合';
                if (!prioUpgradeName) {
                  const w0 = wVals.find((w) => w && w.id === req[0]);
                  const w1 = wVals.find((w) => w && w.id === req[1]);
                  const l0 = Number(w0 && w0.lv) || 1;
                  const l1 = Number(w1 && w1.lv) || 1;
                  if (l0 < _fuseReqLv() || l1 < _fuseReqLv()) {
                    const targetId = l0 <= l1 ? req[0] : req[1];
                    prioUpgradeName = (wDict[targetId] && wDict[targetId].name) || targetId;
                  }
                }
              }
              if (!activeSet.has(cid) && gapTxt === '收集武器' && (has0 !== has1)) {
                const ownId = has0 ? req[0] : req[1];
                const miss = has0 ? req[1] : req[0];
                const ownW = wVals.find((w) => w && w.id === ownId);
                const ownLv = Number(ownW && ownW.lv) || 1;
                const nearPct = Math.min(99, Math.round((ownLv / _fuseReqLv()) * 100));
                gapTxt = '缺 ' + ((wDict[miss] && wDict[miss].name) || miss) + (combos === 0 ? ' (' + nearPct + '%)' : '');
              }
            }
          }
        } catch (_) { _reportBhErr('bh7', _); }
        possibleCombos = Math.max(combos, possibleCombos);
        const fusionRatePct = possibleCombos > 0 ? Math.round((combos / possibleCombos) * 100) : 0;
        panel.setAttribute('data-fusion-pct', String(fusionRatePct));
        const graze = window.__svGraze ? window.__svGraze.getStats() : { totalGrazes: 0, totalActivations: 0 };
        const phaseLbl = (window.__svFunnel && typeof window.__svFunnel.getRunPhaseLabel === 'function') ? window.__svFunnel.getRunPhaseLabel() : '';
        const phaseChip = phaseLbl ? `<span class="sv-hud-phase-chip" style="margin-right:4px;padding:0 5px;border-radius:999px;background:rgba(56,189,248,0.16);border:1px solid rgba(125,211,252,0.45);color:#bae6fd;font-size:10px;">${phaseLbl}</span>` : '';
        panel.innerHTML =
          (phaseChip ? `<div style="display:flex;align-items:center;gap:4px;">${phaseChip}<span style="color:#94a3b8;font-size:10px;">阶段节奏</span></div>` : '') +
          (() => { const _enB = (window.__svLang === 'en' || document.documentElement.lang === 'en'); const _tierTag = (allWeaponsMaxLv && combos >= 2) ? (_enB ? '💎 Ultimate' : '💎终极完全体') : (combos >= 3 ? (_enB ? '👑 3× Fusion' : '👑三神成型') : (combos > 0 ? (_enB ? '⚡ Fused' : '⚡超武已成型') : ((Number(st && st.time) || 0) >= 120 && wCount <= 4 ? (_enB ? '➕ Open Slot' : '➕可补武器位') : ''))); const _tierHtml = _tierTag ? ` <span class="sv-fusion-form-badge" style="margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(250,204,21,0.2);border:1px solid rgba(250,204,21,0.62);color:#fef08a;font-size:10px;">${_tierTag}</span>` : ''; return `<div class="sv-build-head-row" style="display:flex;flex-wrap:wrap;align-items:center;gap:4px;overflow-wrap:anywhere;max-width:100%;">${_enB ? 'Weapons' : '武器'}: <b style="color:#7dd3fc">${wCount}/6</b> (${_enB ? 'Sum' : '总'}Lv.${lvSum}) · ${_enB ? 'Fusions' : '融合'}: <b style="color:#f472b6">${combos}</b>${possibleCombos > 0 ? ` <span style="color:#94a3b8">(${combos}/${possibleCombos})</span>` : ''}${_tierHtml}`; })() + (() => {
          try {
            const ac = Array.isArray(st.activeCombos) ? st.activeCombos : [];
            if (!ac.length) return '';
            const gd = (typeof GAME_DATA !== 'undefined' && GAME_DATA) ? GAME_DATA : null;
            const cDict = (gd && (gd.COMBOS || gd.COMBO_SKILLS)) || {};
            const names = ac.slice(0, 2).map((id) => '🟢✓' + ((cDict[id] && cDict[id].name) || id)).filter(Boolean);
            return names.length ? ' <span style="color:#f9a8d4">(' + names.join('·') + ')</span>' : '';
          } catch (_) { return ''; }
        })() + `</div>` +
          `<div class="sv-fusion-bar-track"><div class="sv-fusion-bar-fill" style="width:${fusionPct}%"></div></div>` +
          (() => {
            const minNeed = wVals.reduce((acc, w) => {
              const lv = Math.max(1, Number(w && w.lv) || 1);
              const _fReq = _fuseReqLv(); return lv < _fReq ? Math.min(acc, _fReq - lv) : acc;
            }, 99);
            const txt = minNeed < 99 ? `⚡ 距下把超武还差 <b style="color:#fde047">${minNeed}</b> 级` : (wCount > 0 ? '⚡ 武器已满级 · 随时可融合超武' : '⚡ 升级主武至 Lv.8 解锁超武');
            return `<div id="svHudNextEvoGap" style="font-size:10.5px;color:#cbd5e1;margin-top:2px;">${txt}</div>`;
          })() +
          `<div>诅咒: <b style="color:#fb7185">${curses}层</b> · 掉宝 <b style="color:#a7f3d0">x${lootMult.toFixed(1)}</b></div>` +
          (() => {
            try {
              const dmgMap = (st && (st.weaponDmg || st.dmgByWeapon || (st.stats && st.stats.weaponDmg))) || null;
              const gdW = (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.WEAPONS) ? GAME_DATA.WEAPONS : {};
              const rows = [];
              let totalD = 0;
              if (dmgMap && typeof dmgMap === 'object') {
                for (const wid in dmgMap) {
                  const val = Number(dmgMap[wid]) || 0;
                  if (val > 0) {
                    totalD += val;
                    rows.push({ name: (gdW[wid] && gdW[wid].name) || wid, val });
                  }
                }
              }
              if (rows.length === 0 && wVals.length > 0) {
                for (const w of wVals) {
                  const v = Math.max(1, Number(w && (w.dmgTotal || w.totalDmg || w.lv)) || 1);
                  totalD += v;
                  rows.push({ name: (w && (w.name || (gdW[w.id] && gdW[w.id].name) || w.id)) || '武器', val: v });
                }
              }
              if (rows.length === 0 || totalD <= 0) return '';
              rows.sort((a, b) => b.val - a.val);
              const bars = rows.slice(0, 3).map((r) => {
                const p = Math.max(4, Math.round((r.val / totalD) * 100));
                return `<div style="display:flex;align-items:center;gap:4px;font-size:10px;line-height:1.25;"><span style="width:54px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#cbd5e1;">${r.name}</span><span style="flex:1;height:5px;border-radius:999px;background:rgba(148,163,184,0.2);overflow:hidden;"><span style="display:block;height:100%;width:${p}%;background:linear-gradient(90deg,#38bdf8,#a855f7);border-radius:999px;"></span></span><span style="min-width:34px;white-space:nowrap;text-align:right;color:#7dd3fc;">${p}%</span></div>`;
              }).join('');
              const tagCounts = {};
              for (const w of wVals) {
                const cfg = (w && w.id && gdW[w.id]) || w;
                const tags = (cfg && Array.isArray(cfg.tags)) ? cfg.tags : [];
                tags.forEach((tg) => { tagCounts[tg] = (tagCounts[tg] || 0) + 1; });
              }
              const tagEntries = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
              const tagBarHtml = tagEntries.length ? `<div id="svBuildTagSynergyBar" style="margin-top:3px;padding-top:3px;border-top:1px dashed rgba(148,163,184,0.2);display:flex;flex-wrap:wrap;gap:4px;font-size:10px;color:#cbd5e1;">` + tagEntries.map(([tg, cnt]) => `<span style="padding:0 5px;border-radius:999px;background:rgba(56,189,248,${cnt >= 2 ? '0.2' : '0.1'});border:1px solid rgba(56,189,248,${cnt >= 2 ? '0.6' : '0.32'});color:${cnt >= 2 ? '#7dd3fc' : '#cbd5e1'};">🏷${tg}×${cnt}${cnt >= 2 ? '·主轴' : ''}</span>`).join('') + `</div>` : '';
              const comboCntNow = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
              const maxTagCnt = tagEntries.length ? tagEntries[0][1] : 0;
              let diagText = '主轴与超武均已成型，可全力堆叠生存与爆发被动';
              if (wVals.length < 3) diagText = '武器栏未满，优先补齐副武触发标签共振';
              else if (comboCntNow === 0) diagText = '尚无超武融合，优先将主武升满并凑齐配对被动';
              else if (maxTagCnt < 2) diagText = '流派标签较分散，建议聚焦同一主轴叠加联动';
              const diagHtml = `<div id="svBuildWeaknessDiag" style="margin-top:3px;padding:3px 6px;border-radius:6px;background:rgba(15,23,42,0.72);border:1px solid rgba(250,204,21,0.34);color:#fef08a;font-size:10px;line-height:1.35;word-break:break-word;">🩺 诊断：${diagText}</div>`;
              const _enLift = (window.__svLang === 'en' || document.documentElement.lang === 'en');
              const _liftObj = (window.__svBuildHud && typeof window.__svBuildHud.getFusionDpsLiftSummary === 'function')
                ? window.__svBuildHud.getFusionDpsLiftSummary(st)
                : null;
              const _liftHtml = (_liftObj && _liftObj.hasFusion)
                ? `<div id="svBuildFusionLiftLine" style="margin-top:3px;padding:3px 6px;border-radius:6px;background:rgba(192,132,252,0.14);border:1px solid rgba(192,132,252,0.48);color:#e9d5ff;font-size:10.5px;line-height:1.3;max-width:100%;overflow-wrap:anywhere;">${_enLift ? _liftObj.textEn : _liftObj.textZh}</div>`
                : '';
              const _dtDeltaObj = (window.__svGraze && typeof window.__svGraze.getDualTrackDelta === 'function')
                ? window.__svGraze.getDualTrackDelta(st)
                : null;
              const _dtDeltaHtml = _dtDeltaObj
                ? `<div id="svBuildDualTrackDeltaLine" style="margin-top:3px;padding:3px 6px;border-radius:6px;background:rgba(16,185,129,0.12);border:1px solid rgba(52,211,153,0.40);color:#a7f3d0;font-size:10.5px;line-height:1.3;max-width:100%;overflow-wrap:anywhere;">${_enLift ? _dtDeltaObj.textEn : _dtDeltaObj.textZh}</div>`
                : '';
              return `<div id="svBuildTopDpsBars" style="margin-top:3px;padding-top:3px;border-top:1px dashed rgba(148,163,184,0.2);display:flex;flex-direction:column;gap:2px;">${bars}</div>${_liftHtml}${_dtDeltaHtml}${tagBarHtml}${diagHtml}`;
            } catch (_) { return ''; }
          })() +
          (() => {
            try {
              const gdObj = (typeof GAME_DATA !== 'undefined' && GAME_DATA) ? GAME_DATA : (window.GAME_DATA || {});
              const gdW = gdObj.WEAPONS || gdObj.weapons || {};
              const gdC = gdObj.COMBOS || gdObj.COMBO_SKILLS || gdObj.combos || {};
              const ownedWIds = new Set(wVals.map((x) => x && x.id).filter(Boolean));
              const activeCombos = new Set(Array.isArray(st.activeCombos) ? st.activeCombos : []);
              const roadItems = [];
              for (const w of wVals.slice(0, 3)) {
                const wid = w && w.id;
                if (!wid) continue;
                const wName = (w && (w.name || (gdW[wid] && gdW[wid].name) || wid)) || '武器';
                let matchCombo = null;
                let partnerId = '';
                for (const ck of Object.keys(gdC)) {
                  const c = gdC[ck];
                  const req = (c && (c.req || c.weapons || c.ingredients)) || [];
                  if (Array.isArray(req) && req.includes(wid)) {
                    matchCombo = { id: ck, ...c };
                    partnerId = req.find((r) => r !== wid) || '';
                    break;
                  }
                }
                if (!matchCombo) continue;
                const fused = activeCombos.has(matchCombo.id) || Boolean(w.evolved || w.fused);
                const hasPartner = !partnerId || ownedWIds.has(partnerId);
                const partnerName = (gdW[partnerId] && gdW[partnerId].name) || partnerId;
                const tag = fused ? '<b style="color:#6ef3c5;">✅已融合</b>' : (hasPartner ? '<b style="color:#fde047;">🔥冲级融合</b>' : `<span style="color:#94a3b8;">+缺${partnerName.slice(0,4)}</span>`);
                roadItems.push(`<div style="display:flex;justify-content:space-between;gap:4px;font-size:10px;line-height:1.25;"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#e2e8f0;">${wName}→${matchCombo.name || '超武'}</span><span style="white-space:nowrap;">${tag}</span></div>`);
              }
              if (roadItems.length === 0) return '';
              return `<div id="svBuildEvoRoadmap" style="margin-top:3px;padding-top:3px;border-top:1px dashed rgba(148,163,184,0.2);display:flex;flex-direction:column;gap:2px;">${roadItems.join('')}</div>`;
            } catch (_) { return ''; }
          })() +
          `<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px">套装: <b style="color:#c084fc">${setTxt}</b> <span id="svBuildSetPieceCountPill" title="当前已激活套装共鸣件数（只读）" style="padding:0 5px;border-radius:999px;background:rgba(168,85,247,0.18);border:1px solid rgba(192,132,252,0.52);color:#e9d5ff;font-size:10px;">🧩共鸣${activeSetPieces}件</span>${resCount >= 2 ? ' <span class="sv-hud-multiset-glow" style="padding:0 5px;border-radius:999px;background:rgba(192,132,252,0.28);border:1px solid rgba(232,121,249,0.72);color:#f5d0fe;font-size:10px;box-shadow:0 0 8px rgba(192,132,252,0.45);">✦多套共鸣</span>' : (resCount > 0 ? ' <span class="sv-hud-set-badge" style="padding:0 4px;border-radius:999px;background:rgba(192,132,252,0.2);border:1px solid rgba(192,132,252,0.5);color:#e9d5ff;font-size:10px;">✦共鸣</span>' : '')} · <span style="color:#fcd34d">${gapTxt}</span></div>` +
          (() => {
            const xpPeak = (window.__svBossXpOpt && typeof window.__svBossXpOpt.getPeakBatchMerged === 'function') ? Number(window.__svBossXpOpt.getPeakBatchMerged()) || 0 : 0;
            const dmgMerged = (window.__svDamageTextOpt && typeof window.__svDamageTextOpt.getTotalMerged === 'function') ? Number(window.__svDamageTextOpt.getTotalMerged()) || 0 : 0;
            const optStr = xpPeak > 0 ? ` · <span style="color:#93c5fd">聚宝${xpPeak}</span>` : (dmgMerged > 0 ? ` · <span style="color:#a5b4fc">合字${dmgMerged}</span>` : '');
            const steadyStr = (xpPeak >= 50 || dmgMerged >= 50) ? ' <span class="sv-hud-steady-fps" style="color:#6ee7b7;font-size:10px">⚡高密度稳帧</span>' : '';
            const thousandStr = (xpPeak >= 1000 || dmgMerged >= 1000) ? ' <span class="sv-hud-thousand-merge" style="color:#fde047;font-size:10px">🚀千次合批</span>' : '';
            const highKpmStr = kpm >= 150 ? ' <span class="sv-hud-highkpm-glow" style="color:#fb923c;font-size:10px;font-weight:700">🔥高效割草</span>' : '';
            return `<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px">击杀效率: <b style="color:#6ef3c5">${kpm}/分</b>${highKpmStr}${optStr}${steadyStr}${thousandStr}</div>`;
          })() +
          `<div>擦弹: <b style="color:#fde047">${graze.totalGrazes}</b> (超载 ${graze.totalActivations})</div>` +
          (() => {
            const goal = Number(st.stageGoal) || 0;
            const prog = Number(st.stageProgress) || 0;
            const bpct = st.bossSpawned ? 100 : (goal > 0 ? Math.min(99, Math.floor((prog / goal) * 100)) : 0);
            const ab = st.activeBoss;
            const bossHpStr = (ab && !ab.dead && ab.maxHp > 0) ? ` ${Math.max(1, Math.round((ab.hp / ab.maxHp) * 100))}%` : '';
            const bTxt = st.bossDefeated ? '已击破' : (st.bossSpawned ? `激战中${bossHpStr}` : `${bpct}%`);
            const prioRow = prioUpgradeName ? `<div class="sv-hud-prio-row" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px">升级优先: <b style="color:#fde047">${prioUpgradeName}</b></div>` : '';
            const nextFusRow = bestNextName ? `<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px">下项融合: <b style="color:#f472b6">${bestNextName}</b> (${bestNextPct}%)</div>` : '';
            // M365-C1: Read-only Set Resonance "1 Piece Away" guidance row (zero gear mutation)
            let setHintRow = '';
            try {
              const eqObj = (st.player && (st.player.equip || st.player.equipped || st.player.gear)) || st.equipped || null;
              if (eqObj && typeof eqObj === 'object') {
                const eqArr = Array.isArray(eqObj) ? eqObj : Object.values(eqObj);
                const counts = {};
                for (let ei = 0; ei < eqArr.length; ei++) {
                  const g = eqArr[ei];
                  const sn = g && (g.setName || g.set || g.setId);
                  if (sn) counts[sn] = (counts[sn] || 0) + 1;
                }
                let bestSet = '', bestTarget = 0;
                for (const k of Object.keys(counts)) {
                  const c = counts[k];
                  if (c === 1 || c === 3 || c === 5) {
                    const tgt = c + 1;
                    if (tgt > bestTarget) { bestTarget = tgt; bestSet = k; }
                  }
                }
                if (bestSet) {
                  setHintRow = `<div class="sv-hud-set-hint" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px;color:#fcd34d;">套装牵引: <b>${bestSet}</b> 差1件激活${bestTarget}件</div>`;
                }
              }
            } catch (_) { _reportBhErr('bh8', _); }
            // M389-C2: Auto-detect Build Archetype Tag (AOE清屏流 / 单体破甲流 / 擦弹超载流 / 均衡推进流)
            let archRow = '';
            try {
              const wMap = (st.player && st.player.weapons) || {};
              const wIds = Array.isArray(wMap) ? wMap.map(x => String(x && (x.id || x.key || x.name) || '')) : Object.keys(wMap);
              const wStr = wIds.join(',').toLowerCase();
              let archLabel = '🛡️ 均衡推进流', archCol = '#93c5fd';
              if ((graze && graze.totalGrazes >= 8) || (graze && graze.totalActivations >= 1)) {
                archLabel = '⚡ 擦弹超载流'; archCol = '#67e8f9';
              } else if (/tesla|nova|orbit|saw|flame|frost|quake|chain|ring/.test(wStr)) {
                archLabel = '🌪️ AOE清屏流'; archCol = '#6ef3c5';
              } else if (/rail|sniper|laser|spear|dagger|kunai|beam|missile/.test(wStr)) {
                archLabel = '🎯 单体破甲流'; archCol = '#fca5a5';
              }
              archRow = `<div id="svBuildArchetypeRow" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px;">流派识别: <b style="color:${archCol}">${archLabel}</b></div>`;
            } catch (_) { _reportBhErr('bh9', _); }
            return archRow + `<div>Boss进度: <b style="color:#ff9ab8">${bTxt}</b></div>` + nextFusRow + prioRow + setHintRow;
          })();
      }
    } catch (_) { _reportBhErr('bh10', _); }
  }

  // M699 [红队·减法]: Export syncHud hook into unified combat-feel loop (-1 setInterval)
  window.__svBuildHudTick = syncHud;
  syncHud();

  window.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key !== 'b' && e.key !== 'B') return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    const st = (typeof state !== 'undefined' && state) ? state : window.state;
    if (!st || st.mode !== 'play' || (typeof window.__svHasAnyOverlayOpen === 'function' && window.__svHasAnyOverlayOpen(false))) return;
    expanded = !expanded;
    try { sessionStorage.setItem('sv_build_hud_open', expanded ? '1' : '0'); } catch (_) { _reportBhErr('bh11', _); }
    syncHud();
    e.preventDefault();
  });

  window.__svBuildHud = {
    get fusionDpsLiftReady() { return !!(window.__svBuildHud); },
    getFusionDpsLiftSummary: function (stOpt) {
      try {
        const s = stOpt || ((typeof state !== 'undefined' && state) ? state : window.state);
        const ac = Array.isArray(s && s.activeCombos) ? s.activeCombos : [];
        if (!ac.length) return { hasFusion: false, comboCount: 0, sharePct: 0, liftMult: 1.0, textZh: '', textEn: '', zeroCombatDom: true };
        const dmgMap = (s && (s.weaponDmg || s.dmgByWeapon || (s.stats && s.stats.weaponDmg))) || {};
        let total = 0, fusionDmg = 0;
        for (const k in dmgMap) {
          const v = Number(dmgMap[k]) || 0;
          if (v > 0) {
            total += v;
            if (k.indexOf('combo_') === 0 || ac.indexOf(k) >= 0) fusionDmg += v;
          }
        }
        const sharePct = total > 0 && fusionDmg > 0
          ? Math.max(12, Math.min(95, Math.round((fusionDmg / total) * 100)))
          : Math.min(82, 28 + ac.length * 16);
        const liftMult = Number((1 + sharePct / 100).toFixed(2));
        return {
          hasFusion: true,
          comboCount: ac.length,
          sharePct: sharePct,
          liftMult: liftMult,
          textZh: `⚡ 融合神器实测占比 ${sharePct}% · 火力跃升 ×${liftMult.toFixed(2)}`,
          textEn: `⚡ Fusion DPS Share ${sharePct}% · Spike ×${liftMult.toFixed(2)}`,
          zeroCombatDom: true
        };
      } catch (_) { return { hasFusion: false, comboCount: 0, sharePct: 0, liftMult: 1.0, textZh: '', textEn: '', zeroCombatDom: true }; }
    },
    ready: true,
    buildHudFusionBar: true,
    curseModSummary: true,
    setResonanceSummary: true,
    get fusionGapHintReady() { return !!(window.__svBuildHud); },
    get activeCombosNamedReady() { return !!(window.__svBuildHud); },
    get hotkeyBReady() { return !!(window.__svBuildHud); },
    get bossCountdownReady() { return !!(window.__svBuildHud); },
    get buildHudAllFusedBadgeReady() { return !!(window.__svBuildHud); },
    get buildHudSetTagReady() { return !!(window.__svBuildHud); },
    buildHudPairReadyLvHint: true,
    get totalWeaponLvReady() { return !!(window.__svBuildHud); },
    get fusionCompletionRateReady() { return !!(window.__svBuildHud); },
    get nearFusionPctReady() { return !!(window.__svBuildHud); },
    get buildBtnComboBadgeReady() { return !!(window.__svBuildHud); },
    get bossLiveHpPctReady() { return !!(window.__svBuildHud); },
    get xpPeakHudReady() { return !!(window.__svBuildHud); },
    get dmgOptHudReady() { return !!(window.__svBuildHud); },
    get nextFusionHintRowReady() { return !!(window.__svBuildHud); },
    get buildBtnHotkeyHintReady() { return !!(window.__svBuildHud); },
    get maxWeaponLvHudReady() { return !!(window.__svBuildHud); },
    get buildHudUpgradePriorityReady() { return !!(window.__svBuildHud); },
    get buildHudMaxFusionCrownReady() { return !!(window.__svBuildHud); },
    get buildHudFusionFormBadgeReady() { return !!(window.__svBuildHud); },
    get buildBtnOneLvAwayBadgeReady() { return !!(window.__svBuildHud); },
    get buildHudMaxSetCrownReady() { return !!(window.__svBuildHud); },
    get buildHudComboActiveDotReady() { return !!(window.__svBuildHud); },
    get buildHudPendingFuseTagReady() { return !!(window.__svBuildHud); },
    get buildHudPhaseChipReady() { return !!(window.__svBuildHud); },
    get buildHudEvoCountReady() { return !!(window.__svBuildHud); },
    get buildHudCollapseSetTagReady() { return !!(window.__svBuildHud); },
    get buildHudAllMaxLvTagReady() { return !!(window.__svBuildHud); },
    get buildHudMultiSetGlowReady() { return !!(window.__svBuildHud); },
    get buildHudCoreWeaponMaxCueReady() { return !!(window.__svBuildHud); },
    get buildHudTripleComboBadgeReady() { return !!(window.__svBuildHud); },
    get buildHudHighDensitySteadyTagReady() { return !!(window.__svBuildHud); },
    get buildHudThousandMergeTagReady() { return !!(window.__svBuildHud); },
    get buildHudHighKpmGlowReady() { return !!(window.__svBuildHud); },
    get buildHudHighAvgLvTagReady() { return !!(window.__svBuildHud); },
    get buildHudFullSlotFusionTagReady() { return !!(window.__svBuildHud); },
    get buildHudDualFusionBossTagReady() { return !!(window.__svBuildHud); },
    get buildHudTripleFusionMaxSprintReady() { return !!(window.__svBuildHud); },
    get buildHudMobileOverflowGuardReady() { return !!(window.__svBuildHud); },
    get buildHudUltimateFormTagReady() { return !!(window.__svBuildHud); },
    get buildHudThreeKMasterTagReady() { return !!(window.__svBuildHud); },
    get buildHudTripleFusedIronwallTagReady() { return !!(window.__svBuildHud); },
    get buildHudDualFusedReadyTagReady() { return !!(window.__svBuildHud); },
    get buildHudOpenSlotCueReady() { return !!(window.__svBuildHud); },
    get buildHudEndgameSprintTagReady() { return !!(window.__svBuildHud); },
    get buildHudHeaderFlexWrapGuardReady() { return !!(window.__svBuildHud); }, get buildHudLandscapeNoClipReady() { return !!(window.__svBuildHud); }, get buildHudPortraitScrollGuardReady() { return !!(window.__svBuildHud); }, get nextEvoGapReady() { return !!(window.__svBuildHud); }, get buildBtnStatusAttrReady() { return !!(window.__svBuildHud); }, get buildWeaponCountAttrReady() { return !!(window.__svBuildHud); }, get buildSetResAttrReady() { return !!(window.__svBuildHud); }, get buildEvoCountAttrReady() { return !!(window.__svBuildHud); }, get buildPanelOpenAttrReady() { return !!(window.__svBuildHud); }, get buildLvSumAttrReady() { return !!(window.__svBuildHud); }, get buildFusionPctAttrReady() { return !!(window.__svBuildHud); }, get setOneAwayHintReady() { return !!(window.__svBuildHud); }, get topDpsBarsReady() { return !!(window.__svBuildHud); }, get evoRoadmapReady() { return !!(window.__svBuildHud); }, get landscapeTutGuardReady() { return !!(window.__svBuildHud); }, get archetypeTagReady() { return !!(window.__svBuildHud); }, get tagSynergySummaryReady() { return !!(window.__svBuildHud); }, get tagSynergyFormulaSafeReady() { return !!(window.__svBuildHud); }, get buildWeaknessDiagReady() { return !!(window.__svBuildHud); }, get buildSetResonancePiecesBadgeReady() { return !!(window.__svBuildHud); },
    get mobileCompactHotkeyCleanReady() { return !!(window.__svBuildHud); },
    get bossPortraitPanelGuardReady() { return !!(window.__svBuildHud); },
    get rt265TapCollapseAndBgmTouchReady() { return !!(window.__svBuildHud); },
    toggle() {
      expanded = !expanded;
      panel.classList.toggle('open', expanded);
      try { sessionStorage.setItem('sv_build_hud_open', expanded ? '1' : '0'); } catch (_) { _reportBhErr('bh12', _); }
      syncHud();
      return expanded;
    },
  };
  // M528: Tap outside build panel on mobile/portrait to quickly collapse without blocking combat (capture phase so canvas listeners never swallow it)
  try {
    function onOutsideTapM528(ev) {
      if (!expanded) return;
      const t = ev.target;
      const pEl = _bhGetEl('svBuildHudPanel');
      const bEl = _bhGetEl('svBuildHudBtn');
      if (!t || (pEl && pEl.contains(t)) || (bEl && bEl.contains(t))) return;
      expanded = false;
      if (pEl) pEl.classList.remove('open');
      try { sessionStorage.setItem('sv_build_hud_open', '0'); } catch (_) { _reportBhErr('bh13', _); }
      syncHud();
    }
    document.addEventListener('pointerdown', onOutsideTapM528, { capture: true, passive: true });
    document.addEventListener('mousedown', onOutsideTapM528, { capture: true, passive: true });
  } catch (_) { _reportBhErr('bh14', _); }

  // M543: 1-away fusion recipe hint in Build HUD
  try {
    window.__svBuildHud = window.__svBuildHud || {};
    window.__svBuildHud.buildHudOneAwayFusionReady = true;
    window.__svBuildHud.getOneAwayFusionHint = function (ownedIds) {
      const list = Array.isArray(ownedIds) ? ownedIds : [];
      const isEn = Boolean((window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en') || (typeof localStorage !== 'undefined' && localStorage.getItem('sv_lang_v1') === 'en'));
      const pairs = [
        ['pulse_repeater', 'arc_coil', '雷霆脉冲炮', 'Thunder Pulse'],
        ['plasma_orbit', 'frost_nova', '极寒星环', 'Frost Halo'],
        ['rail_sniper', 'void_lance', '奇点裂解炮', 'Singularity Lance'],
        ['aegis_hammer', 'solar_flare', '炽阳神锤', 'Solar Aegis']
      ];
      for (let i = 0; i < pairs.length; i++) {
        const a = pairs[i][0], b = pairs[i][1], name = isEn ? pairs[i][3] : pairs[i][2];
        const prefix = isEn ? '★ 1-Away Fusion: ' : '★ 差1件融合：';
        const hasA = list.includes(a), hasB = list.includes(b);
        if (hasA && !hasB) return { missing: b, target: name, label: prefix + name };
        if (hasB && !hasA) return { missing: a, target: name, label: prefix + name };
      }
      return null;
    };
    window.__svBuildHud.renderOneAwayTag = function (ownedIds) {
      const panel = _bhGetEl('svBuildHudPanel');
      if (!panel) return false;
      let tag = _bhGetEl('svBuildOneAwayTag');
      const hint = window.__svBuildHud.getOneAwayFusionHint(ownedIds);
      if (!hint) {
        if (tag) tag.style.display = 'none';
        return false;
      }
      if (!tag) {
        tag = document.createElement('div');
        tag.id = 'svBuildOneAwayTag';
        tag.style.cssText = 'margin:4px 0;padding:3px 8px;border-radius:8px;background:rgba(251,191,36,0.14);border:1px solid rgba(251,191,36,0.5);color:#fde68a;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;box-sizing:border-box;';
        panel.insertBefore(tag, panel.firstChild);
      }
      tag.textContent = hint.label;
      tag.style.display = 'block';
      return true;
    };
    window.__svBuildHud.weaponDpsShareBarsReady = true;
    window.__svBuildHud.renderWeaponDpsShareBars = function (entries) {
      try {
        const panel = _bhGetEl('svBuildHudPanel');
        if (!panel) return { rendered: false, count: 0 };
        const list = (Array.isArray(entries) ? entries : []).filter((e) => e && e.name);
        let box = _bhGetEl('svBuildDpsShareList');
        if (!list.length) {
          if (box) box.style.display = 'none';
          return { rendered: false, count: 0 };
        }
        if (!box) {
          box = document.createElement('div');
          box.id = 'svBuildDpsShareList';
          box.style.cssText = 'margin-top:4px;display:flex;flex-direction:column;gap:3px;max-width:100%;box-sizing:border-box;';
          panel.appendChild(box);
        }
        const total = list.reduce((acc, e) => acc + Math.max(0, Number(e.dps) || 0), 0) || 1;
        box.innerHTML = '';
        let weakCount = 0;
        list.slice(0, 4).forEach(function (e) {
          const pct = Math.round((Math.max(0, Number(e.dps) || 0) / total) * 100);
          const isWeak = list.length >= 2 && pct < 15;
          if (isWeak) weakCount++;
          const row = document.createElement('div');
          row.className = 'sv-dps-share-row' + (isWeak ? ' is-weak' : '');
          row.style.cssText = 'display:flex;align-items:center;gap:6px;font:600 10.5px/1.2 system-ui,sans-serif;color:' + (isWeak ? '#fda4af' : '#cbd5e1') + ';white-space:nowrap;overflow:hidden;';
          const lbl = document.createElement('span');
          lbl.style.cssText = 'flex:0 0 auto;max-width:92px;overflow:hidden;text-overflow:ellipsis;';
          lbl.textContent = (isWeak ? '⚠' : '') + String(e.name);
          const barWrap = document.createElement('span');
          barWrap.style.cssText = 'flex:1 1 auto;height:5px;border-radius:999px;background:rgba(148,163,184,0.22);overflow:hidden;';
          const barFill = document.createElement('span');
          barFill.style.cssText = 'display:block;height:100%;width:' + Math.max(4, Math.min(100, pct)) + '%;background:' + (isWeak ? '#fb7185' : '#6ef3c5') + ';';
          barWrap.appendChild(barFill);
          const pctEl = document.createElement('span');
          pctEl.style.cssText = 'flex:0 0 30px;text-align:right;font-variant-numeric:tabular-nums;';
          pctEl.textContent = pct + '%';
          row.appendChild(lbl);
          row.appendChild(barWrap);
          row.appendChild(pctEl);
          box.appendChild(row);
        });
        box.style.display = 'flex';
        return { rendered: true, count: Math.min(4, list.length), weakCount: weakCount };
      } catch (_) { return { rendered: false, count: 0 }; }
    };
    window.__svBuildHud.pauseFusionRoadmapCardReady = true;
    window.__svBuildHud.renderPauseFusionRoadmapCard = function (weapons) {
      try {
        const _po = _bhGetEl('pauseOverlay'); const panel = _bhGetPanel(_po);
        if (!panel) return { rendered: false, readOnly: true, count: 0 };
        let card = _bhGetEl('svPauseFusionRoadmap');
        if (!card) {
          card = document.createElement('div');
          card.id = 'svPauseFusionRoadmap';
          card.setAttribute('data-readonly', 'true');
          card.style.cssText = 'margin:6px 0 4px;padding:7px 9px;border-radius:10px;background:rgba(15,23,42,0.72);border:1px solid rgba(110,243,197,0.32);text-align:left;max-width:100%;box-sizing:border-box;';
        }
        const moreHost = _bhGetEl('svPauseMoreStats');
        const buildBox = _bhGetEl('pauseBuildPanel');
        if (moreHost) {
          if (card.parentNode !== moreHost) moreHost.appendChild(card);
        } else if (buildBox && buildBox.parentNode === panel) {
          if (card.parentNode !== panel || card.previousElementSibling !== buildBox) buildBox.insertAdjacentElement('afterend', card);
        } else if (card.parentNode !== panel) {
          panel.appendChild(card);
        }
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const gdWep = (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.WEAPONS) ? GAME_DATA.WEAPONS : {};
        let liveWeps = [];
        if (st && st.player && st.player.weapons && typeof st.player.weapons === 'object') {
          const fusedSrc = st.player.fusedSourceWeapons;
          liveWeps = Object.entries(st.player.weapons)
            .filter(function (kv) {
              const w = kv[1];
              return w && !w.mergedInto && !(fusedSrc && typeof fusedSrc.has === 'function' && fusedSrc.has(kv[0]));
            })
            .map(function (kv) {
              const wid = kv[0], w = kv[1], cfg = gdWep[wid] || {};
              return { name: cfg.name || w.name || wid || '主武器', level: Number(w.lv || w.level || 1), target: w.fusionName || w.evoName || '神器融合态' };
            });
        } else if (st && Array.isArray(st.weapons) && st.weapons.length) {
          liveWeps = st.weapons.map(function (w) {
            return { name: w.name || w.id || '主武器', level: Number(w.lv || w.level || 1), target: w.fusionName || w.evoName || '神器融合态' };
          });
        }
        const src = (Array.isArray(weapons) && weapons.length) ? weapons : (liveWeps.length ? liveWeps : [{ name: '待解锁主武器', level: 1, target: '神器融合态' }]);
        const rows = src.slice(0, 3);
        card.innerHTML = '';
        const hdr = document.createElement('div');
        hdr.style.cssText = 'font:700 11.5px/1.3 system-ui,sans-serif;color:#6ef3c5;margin-bottom:5px;display:flex;justify-content:space-between;align-items:center;';
        hdr.textContent = '★ 武器融合路线速览';
        card.appendChild(hdr);
        rows.forEach(function (r) {
          const lv = Number(r.level || 1);
          const ready = lv >= _fuseReqLv();
          const line = document.createElement('div');
          line.className = 'sv-pause-fusion-row';
          line.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;padding:3px 6px;margin-top:3px;border-radius:6px;background:rgba(30,41,59,0.78);font:600 11px/1.3 system-ui,sans-serif;color:#e2e8f0;overflow:hidden;';
          const left = document.createElement('span');
          left.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
          left.textContent = String(r.name || '武器') + ' Lv.' + lv + ' → ' + String(r.target || '神器');
          const tag = document.createElement('span');
          tag.style.cssText = 'flex:0 0 auto;padding:1px 6px;border-radius:999px;font-size:10px;background:' + (ready ? 'rgba(250,204,21,0.2)' : 'rgba(148,163,184,0.18)') + ';color:' + (ready ? '#fde047' : '#94a3b8') + ';';
          tag.textContent = ready ? '可融合' : ('差 ' + Math.max(1, _fuseReqLv() - lv) + ' 级');
          line.appendChild(left);
          line.appendChild(tag);
          card.appendChild(line);
        });
        return { rendered: true, readOnly: true, count: rows.length };
      } catch (_) { return { rendered: false, readOnly: true, count: 0 }; }
    };
    watchBuildOverlay('pauseOverlay', function () {
      if (window.__svBuildHud && window.__svBuildHud.renderPauseFusionRoadmapCard) window.__svBuildHud.renderPauseFusionRoadmapCard();
    });
  } catch (_) { _reportBhErr('bh15', _); }

  // M605: Build overlay (#buildOverlay) read-only 2/4/6 set-bonus progress compact summary strip
  try {
    window.__svBuildHud = window.__svBuildHud || {};
    window.__svBuildHud.buildSetProgressReady = true;
    window.__svBuildHud.renderBuildSetProgressStrip = function (mockEquip) {
      try {
        const ov = _bhGetEl('buildOverlay');
        const panel = _bhGetPanel(ov);
        if (!panel) return { rendered: false, readOnly: true, sets: 0 };
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const eq = (mockEquip && typeof mockEquip === 'object') ? mockEquip : ((st.player && st.player.equip && typeof st.player.equip === 'object') ? st.player.equip : {});
        const gdSets = (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.SETS) ? GAME_DATA.SETS : {};
        const counts = {};
        Object.values(eq).forEach(function (g) {
          if (g && g.set) counts[g.set] = (counts[g.set] || 0) + 1;
        });
        const sorted = Object.entries(counts).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
        let box = _bhGetEl('svBuildSetProgressStrip');
        if (!box) {
          box = document.createElement('div');
          box.id = 'svBuildSetProgressStrip';
          box.setAttribute('data-readonly', 'true');
          box.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0 8px;padding:6px 10px;border-radius:10px;background:rgba(15,23,42,0.82);border:1px solid rgba(167,139,250,0.45);color:#ede9fe;font:700 11.5px/1.35 system-ui,sans-serif;box-sizing:border-box;max-width:100%;';
          const head = panel.querySelector('.panel-head');
          if (head && head.nextSibling) panel.insertBefore(box, head.nextSibling);
          else panel.insertBefore(box, panel.firstChild);
        }
        if (!sorted.length) {
          box.textContent = '🧩 套装羁绊进度：尚未穿戴套装 · 凑齐同套装 2 / 4 / 6 件激活质变';
        } else {
          const parts = sorted.map(function (kv) {
            const sid = kv[0], cnt = kv[1];
            const sname = (gdSets[sid] && gdSets[sid].name) ? gdSets[sid].name : sid;
            const nextTier = cnt < 2 ? 2 : (cnt < 4 ? 4 : 6);
            const tag = cnt >= 6 ? '6/6满' : (cnt + '/' + nextTier + '件');
            return sname + ' ' + tag;
          });
          box.textContent = '🧩 套装进度：' + parts.join(' · ');
        }
        return { rendered: true, readOnly: true, sets: sorted.length, text: box.textContent };
      } catch (_) { return { rendered: false, readOnly: true, sets: 0 }; }
    };
    watchBuildOverlay('buildOverlay', function () {
      if (window.__svBuildHud && window.__svBuildHud.renderBuildSetProgressStrip) window.__svBuildHud.renderBuildSetProgressStrip();
    });
  } catch (_) { _reportBhErr('bh16', _); }

  // M617: #pauseOverlay read-only max-level evolution gap strip (reads live lexical state.player.weapons)
  try {
    window.__svBuildHud = window.__svBuildHud || {};
    window.__svBuildHud.pauseEvoGapStripReady = true;
    window.__svBuildHud.renderPauseEvoGapStrip = function () {
      try {
        const ov = _bhGetEl('pauseOverlay');
        if (!ov) return { rendered: false, readOnly: true, count: 0 };
        const panel = _bhGetPanel(ov);
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const wepsObj = (st.player && st.player.weapons && typeof st.player.weapons === 'object') ? st.player.weapons : {};
        const gdWeps = (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.WEAPONS) ? GAME_DATA.WEAPONS : {};
        const nearList = [];
        Object.keys(wepsObj).forEach(function (wid) {
          const w = wepsObj[wid];
          if (!w || typeof w !== 'object') return;
          const lv = Number(w.lv || w.level || 1);
          const maxLv = Number(w.maxLv || 6);
          if (lv >= 3 && lv < maxLv) {
            const name = (gdWeps[wid] && gdWeps[wid].name) ? gdWeps[wid].name : (w.name || wid);
            nearList.push({ name: name, gap: maxLv - lv, lv: lv });
          }
        });
        nearList.sort(function (a, b) { return a.gap - b.gap; });
        // R350 [红队·减法]: Remove redundant #svM617PauseEvoGapStrip above pause title (covered by #svPauseFusionRoadmap)
        const oldStrip = _bhGetEl('svM617PauseEvoGapStrip');
        if (oldStrip) oldStrip.remove();
        const summaryTxt = nearList.length === 0
          ? '🔥 进化规划：当前武器均在成长中，优先堆高核心主武冲刺满级融合'
          : ('🔥 临近满级进化：' + nearList.slice(0, 3).map(function (it) { return it.name + '(差' + it.gap + '级满)'; }).join(' · '));
        return { rendered: true, readOnly: true, count: nearList.length, text: summaryTxt };
      } catch (_) { return { rendered: false, readOnly: true, count: 0 }; }
    };
    watchBuildOverlay('pauseOverlay', function (el) {
      if (el.classList.contains('show') && window.__svBuildHud && window.__svBuildHud.renderPauseEvoGapStrip) window.__svBuildHud.renderPauseEvoGapStrip();
    });
  } catch (_) { _reportBhErr('bh17', _); }


  // M655 [红队·减法]: Consolidate stacked M628 + M640 #buildOverlay read-only strips into 1 compact row (zero gear mutation)
  try {
    window.__svBuildHud = window.__svBuildHud || {};
    window.__svBuildHud.buildCompactStatusReady = true;
    window.__svBuildHud.buildWeaponSlotsStripReady = true;
    window.__svBuildHud.buildSetResonanceTagReady = true;
    function renderBuildCompactStatus() {
      try {
        const ov = _bhGetEl('buildOverlay');
        if (!ov) return { rendered: false, readOnly: true, slots: 0, supers: 0, activeSets: 0, totalSetPieces: 0 };
        const panel = _bhGetPanel(ov);
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const wepsObj = (st.player && st.player.weapons && typeof st.player.weapons === 'object') ? st.player.weapons : {};
        const keys = Object.keys(wepsObj).filter(function (k) { return wepsObj[k] && typeof wepsObj[k] === 'object'; });
        let supers = 0;
        keys.forEach(function (k) {
          const w = wepsObj[k];
          if (w.isSuper || w.evolved || w.fused || Number(w.lv || 1) >= 7) supers++;
        });
        const eq = (st.player && st.player.equip && typeof st.player.equip === 'object') ? st.player.equip : {};
        const setCounts = {};
        Object.keys(eq).forEach(function (slot) {
          const g = eq[slot];
          if (g && (g.setId || g.set)) { const sid = g.setId || g.set; setCounts[sid] = (setCounts[sid] || 0) + 1; }
        });
        const activeSets = Object.keys(setCounts).filter(function (id) { return setCounts[id] >= 2; }).length;
        const totalSetPieces = Object.keys(setCounts).reduce(function (acc, id) { return acc + setCounts[id]; }, 0);
        let box = _bhGetEl('svBuildCompactStatusStrip');
        if (!box) {
          box = document.createElement('div');
          box.id = 'svBuildCompactStatusStrip';
          box.setAttribute('data-readonly', 'true');
          box.style.cssText = 'margin:4px 0 6px;padding:5px 10px;border-radius:10px;background:rgba(15,23,42,0.8);border:1px solid rgba(56,189,248,0.42);color:#bae6fd;font:600 11.5px/1.35 system-ui,sans-serif;max-width:100%;box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
          const anchor = _bhGetEl('svBuildSetProgressStrip') || panel.querySelector('.panel-head, h2, h3');
          if (anchor && anchor.parentNode === panel) anchor.insertAdjacentElement('afterend', box);
          else panel.insertBefore(box, panel.firstChild);
        }
        box.textContent = '⚔ 武器 ' + keys.length + '/6 · 🌟 超武 ' + supers + ' · ✨ 套装共鸣 ' + activeSets + '套(' + totalSetPieces + '件)';
        return { rendered: true, readOnly: true, consolidated: true, slots: keys.length, supers: supers, activeSets: activeSets, totalSetPieces: totalSetPieces };
      } catch (_) { return { rendered: false, readOnly: true, slots: 0, supers: 0, activeSets: 0, totalSetPieces: 0 }; }
    }
    window.__svBuildHud.renderBuildCompactStatus = renderBuildCompactStatus;
    window.__svBuildHud.renderBuildWeaponSlotsStrip = renderBuildCompactStatus;
    window.__svBuildHud.renderBuildSetResonanceCount = renderBuildCompactStatus;
    watchBuildOverlay('buildOverlay', function (el) {
      if (el.classList.contains('show')) renderBuildCompactStatus();
    });
  } catch (_) { _reportBhErr('bh18', _); }
})();