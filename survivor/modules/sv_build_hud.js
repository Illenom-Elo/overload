/**
 * Overload Survivor Mode — M17-C1 + M28-C2 + M30-C1 Collapsible Live Build/Pace Strip (sv_build_hud.js)
 * Non-blocking, collapsed-by-default build telemetry pill tucked cleanly under #svClarityBtn.
 * Displays live weapon count, active combos, fusion completion progress bar, curse/loot modifiers, kills/min pace, and Graze stats.
 * On short landscape screens (<=460px height), expands horizontally beside #svBuildHudBtn to never cover the bottom-left minimap.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__SV_BUILD_HUD_INIT__) return;
  window.__SV_BUILD_HUD_INIT__ = true;

  let expanded = false;
  try { expanded = sessionStorage.getItem('sv_build_hud_open') === '1'; } catch (_) {}

  const style = document.createElement('style');
  style.textContent = `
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
      backdrop-filter: blur(6px);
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
      backdrop-filter: blur(6px);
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
      #svBuildHudBtn { min-height: 40px; padding: 6px 12px; }
    }
  `;
  document.head.appendChild(style);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'svBuildHudBtn';
  btn.textContent = '📊 构筑';
  document.body.appendChild(btn);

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
    } catch (_) {}
    return window.state || null;
  }

  function syncHud() {
    try {
      const st = getState();
      const inCombat = Boolean(st && st.mode === 'play' && !document.querySelector('.overlay.show'));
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
        const allMax = wCntBtn >= 6 && activeW.every((w) => (w.lv || w.level || 1) >= 5);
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
      } catch (_) {}
      const oneLvTag = pendingFuse ? ' · ✨待合超武' : (oneLvAway ? ' · 🔧差1级融合' : '');
      let resCountBtn = 0;
      try {
        const gObjBtn = st.player && st.player.gear ? st.player.gear : {};
        const sCountsBtn = {};
        Object.values(gObjBtn).forEach((g) => {
          const sid = g && (g.setId || g.set);
          if (sid) sCountsBtn[sid] = (sCountsBtn[sid] || 0) + 1;
        });
        resCountBtn = Object.values(sCountsBtn).filter((c) => c >= 2).length;
      } catch (_) {}
      const evoTag = comboBadgeCnt > 0 ? (!expanded ? (' · ⚡超武×' + comboBadgeCnt) : (' · 融合' + comboBadgeCnt)) : '';
      const setCollapseTag = (!expanded && resCountBtn > 0) ? ' · ✦共鸣' : '';
      btn.textContent = '📊 构筑' + evoTag + setCollapseTag + oneLvTag + (finePtr ? ' [B]' : '');

      const clarity = document.getElementById('svClarityBtn');
      if (clarity) {
        const cr = clarity.getBoundingClientRect();
        if (cr.width > 0 && cr.height > 0) {
          const topPx = Math.round(cr.bottom + 8);
          btn.style.top = topPx + 'px';
          const br = btn.getBoundingClientRect();
          if (window.innerHeight <= 460 && br.width > 0) {
            panel.style.left = Math.max(114, Math.round(br.right + 8)) + 'px';
            panel.style.top = Math.max(58, Math.round(cr.top)) + 'px';
          } else {
            panel.style.left = Math.round(cr.left) + 'px';
            panel.style.top = (topPx + Math.round(br.height || 40) + 6) + 'px';
          }
        }
      }

      if (expanded) {
        panel.classList.add('open');
        const wObj = st.player && st.player.weapons ? st.player.weapons : {};
        const wVals = Array.isArray(wObj) ? wObj : Object.values(wObj);
        const wCount = wVals.length;
        const lvSum = wVals.reduce((acc, w) => acc + (Number(w && w.lv) || 1), 0);
        const allWeaponsMaxLv = wCount >= 6 && wVals.every((w) => (Number(w && (w.lv || w.level)) || 1) >= 5);
        const coreWeaponMaxLv = !allWeaponsMaxLv && wCount > 0 && wVals.some((w) => (Number(w && (w.lv || w.level)) || 1) >= 5);
        const combos = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
        const fusionPct = Math.min(100, Math.round(((combos * 3 + lvSum) / 18) * 100));
        const curses = Array.isArray(st.activeCurses) ? st.activeCurses.length : 0;
        const lootMult = Number(st.stageMods && st.stageMods.lootMult) || 1;
        const kills = Number(st.kills) || 0;
        const mins = Math.max(0.1, (Number(st.time) || 0) / 60);
        const kpm = Math.round(kills / mins);
        const gearObj = st.player && st.player.gear ? st.player.gear : {};
        const setCounts = {};
        Object.values(gearObj).forEach((g) => {
          const sid = g && (g.setId || g.set);
          if (sid) setCounts[sid] = (setCounts[sid] || 0) + 1;
        });
        const resCount = Object.values(setCounts).filter((c) => c >= 2).length;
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
                gapTxt = '🔥 双件齐 · 冲Lv.5融合';
                if (!prioUpgradeName) {
                  const w0 = wVals.find((w) => w && w.id === req[0]);
                  const w1 = wVals.find((w) => w && w.id === req[1]);
                  const l0 = Number(w0 && w0.lv) || 1;
                  const l1 = Number(w1 && w1.lv) || 1;
                  if (l0 < 5 || l1 < 5) {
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
                const nearPct = Math.min(99, Math.round((ownLv / 5) * 100));
                gapTxt = '缺 ' + ((wDict[miss] && wDict[miss].name) || miss) + (combos === 0 ? ' (' + nearPct + '%)' : '');
              }
            }
          }
        } catch (_) {}
        possibleCombos = Math.max(combos, possibleCombos);
        const fusionRatePct = possibleCombos > 0 ? Math.round((combos / possibleCombos) * 100) : 0;
        const graze = window.__svGraze ? window.__svGraze.getStats() : { totalGrazes: 0, totalActivations: 0 };
        const phaseLbl = (window.__svFunnel && typeof window.__svFunnel.getRunPhaseLabel === 'function') ? window.__svFunnel.getRunPhaseLabel() : '';
        const phaseChip = phaseLbl ? `<span class="sv-hud-phase-chip" style="margin-right:4px;padding:0 5px;border-radius:999px;background:rgba(56,189,248,0.16);border:1px solid rgba(125,211,252,0.45);color:#bae6fd;font-size:10px;">${phaseLbl}</span>` : '';
        panel.innerHTML =
          (phaseChip ? `<div style="display:flex;align-items:center;gap:4px;">${phaseChip}<span style="color:#94a3b8;font-size:10px;">阶段节奏</span></div>` : '') +
          `<div class="sv-build-head-row" style="display:flex;flex-wrap:wrap;align-items:center;gap:4px;overflow-wrap:anywhere;max-width:100%;">武器: <b style="color:#7dd3fc">${wCount}/6</b> (总Lv.${lvSum}${wCount > 0 ? '·顶Lv.' + wVals.reduce((m, w) => Math.max(m, Number(w && w.lv) || 1), 1) : ''})${(wCount > 0 && (lvSum / wCount) >= 4.0) ? ' <span class="sv-hud-highavglv-tag" style="margin-left:3px;padding:0 5px;border-radius:999px;background:rgba(56,189,248,0.2);border:1px solid rgba(56,189,248,0.6);color:#bae6fd;font-size:10px;">⚡全员高阶</span>' : ''}${allWeaponsMaxLv ? ' <span class="sv-all-maxlv-badge" style="margin-left:3px;padding:0 5px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.68);color:#fef08a;font-size:10px;">👑全满级</span>' : (coreWeaponMaxLv ? ' <span class="sv-core-maxlv-badge" style="margin-left:3px;padding:0 5px;border-radius:999px;background:rgba(250,204,21,0.18);border:1px solid rgba(250,204,21,0.55);color:#fde68a;font-size:10px;">👑满级核心</span>' : '')} · 融合: <b style="color:#f472b6">${combos}</b>${possibleCombos > 0 ? ` <span style="color:#94a3b8">(${combos}/${possibleCombos} · ${fusionRatePct}%)</span>` : ''}${combos >= 3 ? ' <span class="sv-fusion-form-badge sv-triple-combo-badge" style="margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(250,204,21,0.24);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font-size:10px;">👑三神成型</span>' : (combos > 0 ? ' <span class="sv-fusion-form-badge" style="margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(245,158,11,0.18);border:1px solid rgba(251,191,36,0.55);color:#fde68a;font-size:10px;">⚡超武已成型</span>' : '')}${(wCount >= 6 && combos >= 1) ? ' <span class="sv-hud-fullslot-fusion" style="margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(16,185,129,0.22);border:1px solid rgba(52,211,153,0.68);color:#6ee7b7;font-size:10px;">⚡神装成型</span>' : ''}${(wCount >= 6 && combos >= 2) ? ' <span class="sv-hud-dual-fused-ready" style="margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.68);color:#fef08a;font-size:10px;">🌟双超成型</span>' : ''}${((Number(st && st.time) || 0) >= 120 && wCount <= 4) ? ' <span class="sv-hud-open-slot-cue" style="margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(56,189,248,0.18);border:1px solid rgba(56,189,248,0.55);color:#bae6fd;font-size:10px;">➕可补武器位</span>' : ''}${((Number(st && st.time) || 0) >= 1080) ? ' <span class="sv-hud-endgame-sprint" style="margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.68);color:#fef08a;font-size:10px;">🏁终局冲刺</span>' : ''}${(combos >= 2 && st && st.bossSpawned && !st.bossDefeated) ? ' <span class="sv-hud-dualfusion-boss" style="margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(244,63,94,0.22);border:1px solid rgba(251,113,133,0.68);color:#fda4af;font-size:10px;">⚔双核迎Boss</span>' : ''}${(combos >= 3 && !allWeaponsMaxLv) ? ' <span class="sv-hud-triple-maxsprint" style="margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(56,189,248,0.2);border:1px solid rgba(56,189,248,0.62);color:#bae6fd;font-size:10px;">⚡冲刺全满级</span>' : ''}${(allWeaponsMaxLv && combos >= 2) ? ' <span class="sv-hud-ultimate-form" style="margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(250,204,21,0.24);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font-size:10px;">💎终极完全体</span>' : ''}${(wCount >= 6 && allWeaponsMaxLv && Number(st && st.kills) >= 3000) ? ' <span class="sv-hud-3k-master" style="margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(244,114,182,0.22);border:1px solid rgba(244,114,182,0.68);color:#fbcfe8;font-size:10px;">⚔三千割草霸主</span>' : ''}${(combos >= 3 && st && st.player && Number(st.player.maxHp) > 0 && (Number(st.player.hp) / Number(st.player.maxHp)) >= 0.85) ? ' <span class="sv-hud-triple-ironwall" style="margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(56,189,248,0.22);border:1px solid rgba(56,189,248,0.68);color:#bae6fd;font-size:10px;">🛡神装铁壁</span>' : ''}${(possibleCombos > 0 && combos >= possibleCombos) ? ' <span class="sv-all-fused-badge sv-crown-fused-badge" style="margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.68);color:#fef08a;font-size:10px;">' + (wCount >= 6 ? '👑满编神装' : '★全融合达成') + '</span>' : ''}${(() => {
          try {
            const ac = Array.isArray(st.activeCombos) ? st.activeCombos : [];
            if (!ac.length) return '';
            const gd = (typeof GAME_DATA !== 'undefined' && GAME_DATA) ? GAME_DATA : null;
            const cDict = (gd && (gd.COMBOS || gd.COMBO_SKILLS)) || {};
            const names = ac.slice(0, 2).map((id) => '🟢✓' + ((cDict[id] && cDict[id].name) || id)).filter(Boolean);
            return names.length ? ' <span style="color:#f9a8d4">(' + names.join('·') + ')</span>' : '';
          } catch (_) { return ''; }
        })()}</div>` +
          `<div class="sv-fusion-bar-track"><div class="sv-fusion-bar-fill" style="width:${fusionPct}%"></div></div>` +
          `<div>诅咒: <b style="color:#fb7185">${curses}层</b> · 掉宝 <b style="color:#a7f3d0">x${lootMult.toFixed(1)}</b></div>` +
          `<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px">套装: <b style="color:#c084fc">${setTxt}</b>${resCount >= 2 ? ' <span class="sv-hud-multiset-glow" style="padding:0 5px;border-radius:999px;background:rgba(192,132,252,0.28);border:1px solid rgba(232,121,249,0.72);color:#f5d0fe;font-size:10px;box-shadow:0 0 8px rgba(192,132,252,0.45);">✦多套共鸣</span>' : (resCount > 0 ? ' <span class="sv-hud-set-badge" style="padding:0 4px;border-radius:999px;background:rgba(192,132,252,0.2);border:1px solid rgba(192,132,252,0.5);color:#e9d5ff;font-size:10px;">✦共鸣</span>' : '')} · <span style="color:#fcd34d">${gapTxt}</span></div>` +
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
            return `<div>Boss进度: <b style="color:#ff9ab8">${bTxt}</b></div>` + nextFusRow + prioRow;
          })();
      }
    } catch (_) {}
  }

  setInterval(syncHud, 400);

  window.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key !== 'b' && e.key !== 'B') return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    const st = (typeof state !== 'undefined' && state) ? state : window.state;
    if (!st || st.mode !== 'play' || document.querySelector('.overlay.show')) return;
    expanded = !expanded;
    try { sessionStorage.setItem('sv_build_hud_open', expanded ? '1' : '0'); } catch (_) {}
    syncHud();
    e.preventDefault();
  });

  window.__svBuildHud = {
    ready: true,
    buildHudFusionBar: true,
    curseModSummary: true,
    setResonanceSummary: true,
    fusionGapHintReady: true,
    activeCombosNamedReady: true,
    hotkeyBReady: true,
    bossCountdownReady: true,
    buildHudAllFusedBadgeReady: true,
    buildHudSetTagReady: true,
    buildHudPairReadyLvHint: true,
    totalWeaponLvReady: true,
    fusionCompletionRateReady: true,
    nearFusionPctReady: true,
    buildBtnComboBadgeReady: true,
    bossLiveHpPctReady: true,
    xpPeakHudReady: true,
    dmgOptHudReady: true,
    nextFusionHintRowReady: true,
    buildBtnHotkeyHintReady: true,
    maxWeaponLvHudReady: true,
    buildHudUpgradePriorityReady: true,
    buildHudMaxFusionCrownReady: true,
    buildHudFusionFormBadgeReady: true,
    buildBtnOneLvAwayBadgeReady: true,
    buildHudMaxSetCrownReady: true,
    buildHudComboActiveDotReady: true,
    buildHudPendingFuseTagReady: true,
    buildHudPhaseChipReady: true,
    buildHudEvoCountReady: true,
    buildHudCollapseSetTagReady: true,
    buildHudAllMaxLvTagReady: true,
    buildHudMultiSetGlowReady: true,
    buildHudCoreWeaponMaxCueReady: true,
    buildHudTripleComboBadgeReady: true,
    buildHudHighDensitySteadyTagReady: true,
    buildHudThousandMergeTagReady: true,
    buildHudHighKpmGlowReady: true,
    buildHudHighAvgLvTagReady: true,
    buildHudFullSlotFusionTagReady: true,
    buildHudDualFusionBossTagReady: true,
    buildHudTripleFusionMaxSprintReady: true,
    buildHudMobileOverflowGuardReady: true,
    buildHudUltimateFormTagReady: true,
    buildHudThreeKMasterTagReady: true,
    buildHudTripleFusedIronwallTagReady: true,
    buildHudDualFusedReadyTagReady: true,
    buildHudOpenSlotCueReady: true,
    buildHudEndgameSprintTagReady: true,
    buildHudHeaderFlexWrapGuardReady: true,
    mobileCompactHotkeyCleanReady: true,
    toggle() {
      expanded = !expanded;
      try { sessionStorage.setItem('sv_build_hud_open', expanded ? '1' : '0'); } catch (_) {}
      syncHud();
      return expanded;
    },
  };
})();
