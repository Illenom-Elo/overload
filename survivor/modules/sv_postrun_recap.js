/**
 * Overload Survivor Mode — M18-C1 + M29-C1 + M30-C2 Post-Run Highlights Recap & Compact Landscape Layout (sv_postrun_recap.js)
 * Injects a compact, non-blocking highlights card inside #overOverlay when a run ends
 * (showing kills/min pace, graze overdrive stats, active combos, and 1-tap share summary copy)
 * while enforcing >=44px mobile touch targets and compact landscape spacing so restart is immediately reachable.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__SV_POSTRUN_RECAP_INIT__) return;
  window.__SV_POSTRUN_RECAP_INIT__ = true;

  const style = document.createElement('style');
  style.textContent = `
    #svPostRunRecap {
      margin: 10px 0;
      padding: 10px 12px;
      border-radius: 10px;
      background: rgba(15, 23, 48, 0.85);
      border: 1px solid rgba(110, 243, 197, 0.38);
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px 10px;
      font: 600 12px/1.35 system-ui, -apple-system, sans-serif;
      color: #e2e8f0;
    }
    #svPostRunRecap .sv-recap-title {
      grid-column: 1 / -1;
      font-size: 12px;
      font-weight: 800;
      color: #6ef3c5;
      letter-spacing: 0.3px;
    }
    #svPostRunRecap b { color: #fde047; }
    .sv-recap-actions {
      grid-column: 1 / -1;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      margin-top: 4px;
    }
    #svCopyRecapBtn, #svRecapReplayBtn {
      min-height: 44px;
      padding: 8px 10px;
      border-radius: 8px;
      font: 700 12px/1.2 system-ui, -apple-system, sans-serif;
      cursor: pointer;
      white-space: nowrap;
      touch-action: manipulation;
    }
    #svCopyRecapBtn {
      border: 1px solid rgba(125, 211, 252, 0.45);
      background: rgba(23, 32, 66, 0.9);
      color: #bae6fd;
    }
    #svRecapReplayBtn {
      border: 1px solid rgba(110, 243, 197, 0.65);
      background: linear-gradient(90deg, rgba(16, 62, 58, 0.95), rgba(14, 52, 82, 0.95));
      color: #6ef3c5;
    }
    @media (max-width: 900px), (pointer: coarse) {
      #overOverlay button { min-height: 44px !important; touch-action: manipulation; }
    }
    @media (max-height: 460px) {
      #svPostRunRecap { margin: 6px 0; padding: 6px 10px; gap: 4px 8px; font-size: 11px; }
      #svCopyRecapBtn { margin-top: 2px; padding: 6px 10px; }
    }
  `;
  document.head.appendChild(style);

  function getState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) {}
    return window.state || null;
  }

  function buildSummaryText() {
    const st = getState();
    const kills = Number(st && st.kills) || 0;
    const sec = Math.max(1, Math.round(Number(st && st.time) || 0));
    const kpm = Math.round(kills / Math.max(0.1, sec / 60));
    const combos = Array.isArray(st && st.activeCombos) ? st.activeCombos.length : 0;
    const graze = window.__svGraze ? window.__svGraze.getStats() : { totalGrazes: 0, totalActivations: 0 };
    const wObj = st && st.player && st.player.weapons ? st.player.weapons : {};
    const wList = Array.isArray(wObj) ? wObj : Object.values(wObj);
    const gdW = (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.WEAPONS) ? GAME_DATA.WEAPONS : {};
    let mvpName = '初始主武';
    let mvpLv = 1;
    wList.forEach((w) => {
      if (w && (Number(w.lv) || 1) >= mvpLv) {
        mvpLv = Number(w.lv) || 1;
        const meta = w.id && gdW[w.id] ? gdW[w.id] : null;
        mvpName = (meta && meta.name) || w.name || mvpName;
      }
    });
    const totalDmg = Math.max(0, Math.round(Number(st && st.totalDamage) || 0));
    const peakDps = Math.max(0, Math.round(Number(st && (st.peakDps || (st.dmgMeter && st.dmgMeter.peak))) || totalDmg / sec));
    const minStr = sec >= 60 ? `${Math.floor(sec / 60)}分${sec % 60}秒` : `${sec}秒`;
    const diffTag = String((st && (st.selectedDiffId || st.diffId || st.diff)) || 'N1').toUpperCase();
    let comboDetail = '';
    try {
      const ac = Array.isArray(st && st.activeCombos) ? st.activeCombos : [];
      if (ac.length) {
        const gdC = (typeof GAME_DATA !== 'undefined' && GAME_DATA && (GAME_DATA.COMBO_SKILLS || GAME_DATA.COMBOS)) || {};
        const cNames = ac.map((id) => (gdC[id] && gdC[id].name) || id).filter(Boolean);
        if (cNames.length) comboDetail = `(${cNames.slice(0, 3).join('·')}${cNames.length > 3 ? '等' : ''})`;
      }
    } catch (_) {}
    const finalLv = Math.max(1, Math.round(Number(st && st.player && st.player.lv) || 1));
    let sharePctTxt = '';
    try {
      const dmgMap = (st && (st.weaponDmg || (st.player && st.player.weaponDmg))) || {};
      const vals = Object.values(dmgMap).map((v) => Math.max(0, Number(v) || 0));
      const sumDmg = vals.reduce((a, b) => a + b, 0);
      let topDmg = 0;
      vals.forEach((v) => { if (v > topDmg) topDmg = v; });
      if (sumDmg > 0 && topDmg > 0) {
        sharePctTxt = `·占比${Math.max(0, Math.min(100, Math.round((topDmg / sumDmg) * 100)))}%`;
      }
    } catch (_) {}
    const msCnt = (window.__svFunnel && typeof window.__svFunnel.getReachedMilestonesCount === 'function') ? (Number(window.__svFunnel.getReachedMilestonesCount()) || 0) : 0;
    const msSummaryTxt = msCnt > 0 ? `·勋章×${msCnt}` : '';
    const recMarks = [];
    try {
      const bDps = Number(localStorage.getItem('sv_best_dps_v1')) || 0;
      const bSec = Number(localStorage.getItem('sv_best_sec_v1')) || 0;
      if (peakDps > 0 && peakDps >= bDps) recMarks.push('峰值输出新高');
      if (sec > 0 && sec >= bSec) recMarks.push('最长存活新高');
    } catch (_) {}
    const recTag = recMarks.length ? `｜🏆 破纪录高光(${recMarks.join('·')})` : '';
    let funnelSumTag = '';
    try {
      if (window.__svFunnel && typeof window.__svFunnel.getFunnelSummary === 'function') {
        const fs = window.__svFunnel.getFunnelSummary();
        const ss = fs && fs.stepsSent ? fs.stepsSent : {};
        const topMs = ss.survive_20min ? '20分' : (ss.survive_10min ? '10分' : (ss.survive_5min ? '5分' : (ss.survive_3min ? '3分' : '')));
        if (topMs) funnelSumTag = `｜🏅${topMs}`;
      }
    } catch (_) {}
    const isClearedSum = sec >= 1200 || Boolean(st && st.bossDefeated);
    const fiveKSlayerSum = (kills >= 5000 && isClearedSum) ? '｜👑五千斩神' : '';
    const tripleFusionClearSum = (combos >= 3 && isClearedSum) ? '｜👑三神制霸' : '';
    const grazeKingClearSum = (graze.totalGrazes >= 80 && isClearedSum) ? '｜💨百弹身法王' : '';
    const eightKPeerlessSum = (kills >= 8000 && isClearedSum) ? '｜🏆八千无双' : '';
    const autoPickCntSum = (window.SurvivorModules && window.SurvivorModules.autoIdlePro && typeof window.SurvivorModules.autoIdlePro.getAutoPickedCount === 'function') ? Number(window.SurvivorModules.autoIdlePro.getAutoPickedCount()) || 0 : 0;
    const autoIdleClearSum = (isClearedSum && autoPickCntSum >= 10) ? '｜🤖全自动通关' : '';
    const inviteSuffix = recMarks.length ? '｜欢迎挑战同流派' : '';
    return `《无限超载》弹幕生存战报 [${diffTag} · Lv.${finalLv}]：主力 ${mvpName}(Lv.${mvpLv}${sharePctTxt})｜坚持 ${minStr}${msSummaryTxt}${funnelSumTag}${fiveKSlayerSum}${tripleFusionClearSum}${grazeKingClearSum}${eightKPeerlessSum}${autoIdleClearSum}｜总伤害 ${totalDmg}｜峰值 ${peakDps}/秒｜割草效率 ${kpm}/分｜激活融合 ${combos} 项${comboDetail}｜极限擦弹 ${graze.totalGrazes} 次（超载 ${graze.totalActivations} 次）${recTag}${inviteSuffix}`;
  }

  function applyDiffPrefIfAny() {
    try {
      const dp = sessionStorage.getItem('sv_replay_diff_pref');
      if (!dp) return;
      const cards = document.querySelectorAll('#startDiffGrid > div, #startDiffGrid .card, #diffGrid > div, .diff-card, [data-diff]');
      for (const c of cards) {
        const key = (c.getAttribute('data-diff') || c.innerText || '');
        if (key && key.includes(dp)) {
          if (typeof c.click === 'function') c.click();
          sessionStorage.removeItem('sv_replay_diff_pref');
          break;
        }
      }
    } catch (_) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyDiffPrefIfAny);
  else setTimeout(applyDiffPrefIfAny, 60);

  function renderRecap() {
    const ov = document.getElementById('overOverlay');
    if (!ov || !ov.classList.contains('show')) return;
    const panel = ov.querySelector('.panel') || ov.firstElementChild;
    if (!panel) return;

    const st = getState();
    const kills = Number(st && st.kills) || 0;
    const sec = Math.max(1, Math.round(Number(st && st.time) || 0));
    const kpm = Math.round(kills / Math.max(0.1, sec / 60));
    const combos = Array.isArray(st && st.activeCombos) ? st.activeCombos.length : 0;
    const graze = window.__svGraze ? window.__svGraze.getStats() : { totalGrazes: 0, totalActivations: 0 };

    let box = document.getElementById('svPostRunRecap');
    if (!box) {
      box = document.createElement('div');
      box.id = 'svPostRunRecap';
      const restartBtn = document.getElementById('btnRestartOver');
      if (restartBtn && restartBtn.parentNode) {
        restartBtn.parentNode.insertBefore(box, restartBtn);
      } else {
        panel.appendChild(box);
      }
    }
    const wObj = st && st.player && st.player.weapons ? st.player.weapons : {};
    const wList = Array.isArray(wObj) ? wObj : Object.values(wObj);
    const gdW = (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.WEAPONS) ? GAME_DATA.WEAPONS : {};
    let mvpName = '初始主武';
    let mvpLv = 1;
    wList.forEach((w) => {
      if (w && (Number(w.lv) || 1) >= mvpLv) {
        mvpLv = Number(w.lv) || 1;
        const meta = w.id && gdW[w.id] ? gdW[w.id] : null;
        mvpName = (meta && meta.name) || w.name || w.id || mvpName;
      }
    });
    let newRecCount = 0;
    box.innerHTML =
      `<div class="sv-recap-title" style="display:flex;flex-wrap:wrap;align-items:center;gap:4px;overflow-wrap:anywhere;max-width:100%;">⚡ 本局超载高光复盘 <span style="margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(110,243,197,0.16);border:1px solid rgba(110,243,197,0.4);color:#6ef3c5;font-size:10.5px;">${String((st && (st.selectedDiffId || st.diffId || st.diff)) || 'N1').toUpperCase()}</span><span style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.16);border:1px solid rgba(56,189,248,0.4);color:#7dd3fc;font-size:10.5px;">Lv.${Math.max(1, Math.round(Number(st && st.player && st.player.lv) || 1))}</span>${(() => { try { const ph = (window.__svFunnel && typeof window.__svFunnel.getRunPhaseLabel === 'function') ? window.__svFunnel.getRunPhaseLabel() : ''; return ph ? `<span class="sv-recap-phase-badge" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(192,132,252,0.16);border:1px solid rgba(192,132,252,0.45);color:#e9d5ff;font-size:10.5px;">${ph}</span>` : ''; } catch (_) { return ''; } })()}${combos > 0 ? `<span class="sv-recap-evo-honor" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.18);border:1px solid rgba(250,204,21,0.55);color:#fef08a;font-size:10.5px;">⚡超武成型×${combos}</span>` : ''}${(sec >= 1200 || Boolean(st && st.bossDefeated)) ? '<span class="sv-recap-clear-crown" style="margin-left:5px;padding:1px 7px;border-radius:999px;background:linear-gradient(90deg,rgba(16,185,129,0.28),rgba(250,204,21,0.28));border:1px solid rgba(250,204,21,0.68);color:#fef08a;font-size:10.5px;">🏆通关达成</span>' : ''}${((sec >= 1200 || Boolean(st && st.bossDefeated)) && st && st.player && Number(st.player.maxHp) > 0 && (Number(st.player.hp) / Number(st.player.maxHp)) >= 0.8) ? '<span class="sv-recap-ironwall-clear" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.2);border:1px solid rgba(56,189,248,0.62);color:#bae6fd;font-size:10.5px;">🛡铁壁通关</span>' : ''}${((sec >= 1200 || Boolean(st && st.bossDefeated)) && combos >= 2) ? '<span class="sv-recap-dual-fusion-clear" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.24);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font-size:10.5px;">⚡双神通关</span>' : ''}${((sec >= 1200 || Boolean(st && st.bossDefeated)) && ((window.__svGraze && typeof window.__svGraze.getStats === 'function' && Number(window.__svGraze.getStats().totalGrazes) >= 50) || Number(st && st.totalGrazes) >= 50)) ? '<span class="sv-recap-agile-clear" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(34,211,238,0.22);border:1px solid rgba(34,211,238,0.68);color:#a5f3fc;font-size:10.5px;">💎灵巧通关</span>' : ''}${Boolean(st && st.bossDefeated) ? '<span class="sv-recap-boss-slayer" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(244,63,94,0.22);border:1px solid rgba(251,113,133,0.65);color:#fecdd3;font-size:10.5px;">⚔Boss猎手</span>' : ''}${((/^N[3-6]/.test(String((st && (st.selectedDiffId || st.diffId || st.diff)) || 'N1').toUpperCase()) && (sec >= 1200 || Boolean(st && st.bossDefeated))) || sec >= 900) ? '<span class="sv-recap-highdiff-battle" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(249,115,22,0.22);border:1px solid rgba(251,146,60,0.65);color:#fed7aa;font-size:10.5px;">🔥高难鏖战</span>' : ''}${(kills >= 5000 && (sec >= 1200 || Boolean(st && st.bossDefeated))) ? '<span class="sv-recap-5k-slayer" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.24);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font-size:10.5px;">👑五千斩神</span>' : ''}${(combos >= 3 && (sec >= 1200 || Boolean(st && st.bossDefeated))) ? '<span class="sv-recap-triple-fusion-clear" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(244,114,182,0.22);border:1px solid rgba(244,114,182,0.68);color:#fbcfe8;font-size:10.5px;">👑三神制霸</span>' : ''}${(graze.totalGrazes >= 80 && (sec >= 1200 || Boolean(st && st.bossDefeated))) ? '<span class="sv-recap-graze-king" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.22);border:1px solid rgba(56,189,248,0.68);color:#bae6fd;font-size:10.5px;">💨百弹身法王</span>' : ''}${(kills >= 8000 && (sec >= 1200 || Boolean(st && st.bossDefeated))) ? '<span class="sv-recap-8k-peerless" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:linear-gradient(90deg,rgba(250,204,21,0.28),rgba(244,114,182,0.28));border:1px solid rgba(250,204,21,0.72);color:#fef08a;font-size:10.5px;">🏆八千无双</span>' : ''}${((sec >= 1200 || Boolean(st && st.bossDefeated)) && ((window.SurvivorModules && window.SurvivorModules.autoIdlePro && typeof window.SurvivorModules.autoIdlePro.getAutoPickedCount === 'function' && Number(window.SurvivorModules.autoIdlePro.getAutoPickedCount()) >= 10))) ? '<span class="sv-recap-autoidle-clear" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(52,211,153,0.22);border:1px solid rgba(52,211,153,0.68);color:#a7f3d0;font-size:10.5px;">🤖全自动通关</span>' : ''}</div>` +
      (() => {
        let shareStr = '';
        try {
          const dmgMap = (st && (st.weaponDmg || (st.player && st.player.weaponDmg))) || {};
          const vals = Object.values(dmgMap).map((v) => Math.max(0, Number(v) || 0));
          const sumDmg = vals.reduce((a, b) => a + b, 0);
          let topDmg = 0;
          vals.forEach((v) => { if (v > topDmg) topDmg = v; });
          if (sumDmg > 0 && topDmg > 0) {
            const pct = Math.max(0, Math.min(100, Math.round((topDmg / sumDmg) * 100)));
            shareStr = ` <span style="color:#94a3b8;font-size:11px">· 占比 ${pct}%</span>`;
          }
        } catch (_) {}
        return `<div>核心主力: <b style="color:#fde047">🏆 ${mvpName} (Lv.${mvpLv})</b>${shareStr}</div>`;
      })() +
      (() => {
        let isNewBest = false;
        let prevBestKpm = 0;
        try {
          prevBestKpm = Number(localStorage.getItem('sv_best_kpm_v1')) || 0;
          if (kpm > prevBestKpm && kpm > 0) {
            localStorage.setItem('sv_best_kpm_v1', String(kpm));
            isNewBest = true;
            newRecCount++;
          }
        } catch (_) {}
        let isBestKills = false;
        try {
          const prevK = Number(localStorage.getItem('sv_best_kills_v1')) || 0;
          if (kills > prevK && kills > 0) {
            localStorage.setItem('sv_best_kills_v1', String(kills));
            isBestKills = true;
            newRecCount++;
          }
        } catch (_) {}
        const bestRefTxt = (!(isNewBest || isBestKills) && prevBestKpm > 0) ? ` <span class="sv-recap-ref-chip" style="color:#94a3b8;font-size:11px;padding:1px 6px;border-radius:999px;background:rgba(148,163,184,0.12);">最佳 ${prevBestKpm}/分</span>` : '';
        const highKpmTag = kpm >= 120 ? ' <span class="sv-recap-highkpm-tag" style="color:#fb923c;font-size:11px;font-weight:700">🔥高效割草</span>' : '';
        const threeKTag = kills >= 3000 ? ' <span class="sv-recap-3k-tag" style="color:#f472b6;font-size:11px;font-weight:700">⚔三千破阵</span>' : '';
        const gradeStar = (combos >= 3 || kpm >= 180) ? '★★★ S级构筑' : ((combos >= 2 || kpm >= 100) ? '★★☆ A级构筑' : '★☆☆ B级构筑');
        return `<div>割草效率: <b>${kpm}/分</b> · 击杀 <b>${kills}</b> <span class="sv-recap-build-grade" style="margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(250,204,21,0.18);border:1px solid rgba(250,204,21,0.52);color:#fef08a;font-size:10.5px;font-weight:700;">${gradeStar}</span>${threeKTag}${highKpmTag}${(isNewBest || isBestKills) ? ' <span style="color:#6ef3c5;font-size:11px">🏆 新纪录</span>' : bestRefTxt}</div>`;
      })() +
      (() => {
        let isBestSec = false;
        let prevBestSec = 0;
        try {
          prevBestSec = Number(localStorage.getItem('sv_best_sec_v1')) || 0;
          if (sec > prevBestSec && sec > 0) {
            localStorage.setItem('sv_best_sec_v1', String(sec));
            isBestSec = true;
            newRecCount++;
          }
        } catch (_) {}
        const bestSecRef = (!isBestSec && prevBestSec > 0) ? ` <span style="color:#94a3b8;font-size:11px">(最长 ${prevBestSec}秒)</span>` : '';
        const msCnt = (window.__svFunnel && typeof window.__svFunnel.getReachedMilestonesCount === 'function') ? Number(window.__svFunnel.getReachedMilestonesCount()) || 0 : 0;
        const msTag = msCnt > 0 ? ` <span style="color:#fde68a;font-size:11px">🏅×${msCnt}</span>` : '';
        const tenMinTag = sec >= 600 ? ' <span class="sv-recap-tenmin-tag" style="color:#38bdf8;font-size:11px;font-weight:700">⏱持久战神</span>' : '';
        return `<div>存活时长: <b>${sec} 秒</b>${tenMinTag}${isBestSec ? ' <span style="color:#fde047;font-size:11px">🏆 最长</span>' : bestSecRef}${msTag}</div>`;
      })() +
      (() => {
        let comboNamesStr = '';
        try {
          const ac = Array.isArray(st && st.activeCombos) ? st.activeCombos : [];
          if (ac.length) {
            const gdC = (typeof GAME_DATA !== 'undefined' && GAME_DATA && (GAME_DATA.COMBO_SKILLS || GAME_DATA.COMBOS)) || {};
            const names = ac.map((id) => (gdC[id] && gdC[id].name) || id).filter(Boolean);
            if (names.length) comboNamesStr = ' <span style="color:#f9a8d4;font-size:11px">(' + names.slice(0, 2).join('·') + (names.length > 2 ? '等' : '') + ')</span>';
          }
        } catch (_) {}
        return `<div>激活融合: <b>${combos} 项</b>${comboNamesStr}</div>`;
      })() +
      (() => {
        const peakDps = Math.max(0, Math.round(Number(st && (st.peakDps || (st.dmgMeter && st.dmgMeter.peak))) || (Number(st && st.totalDamage) || 0) / sec));
        let isBestDps = false;
        let prevBestDps = 0;
        try {
          prevBestDps = Number(localStorage.getItem('sv_best_dps_v1')) || 0;
          if (peakDps > prevBestDps && peakDps > 0) {
            localStorage.setItem('sv_best_dps_v1', String(peakDps));
            isBestDps = true;
            newRecCount++;
          }
        } catch (_) {}
        const bestDpsRef = (!isBestDps && prevBestDps > 0) ? ` <span style="color:#94a3b8;font-size:11px">(最高 ${prevBestDps}/秒)</span>` : '';
        return `<div>峰值输出: <b>${peakDps}/秒</b>${isBestDps ? ' <span style="color:#fb923c;font-size:11px">🔥 破纪录</span>' : bestDpsRef}</div>`;
      })() +
      (() => {
        try {
          if (window.__svFunnel && typeof window.__svFunnel.getFunnelSummary === 'function') {
            const fs = window.__svFunnel.getFunnelSummary();
            const ss = fs && fs.stepsSent ? fs.stepsSent : {};
            const labels = [];
            if (ss.survive_3min) labels.push('3分');
            if (ss.survive_5min) labels.push('5分');
            if (ss.survive_10min) labels.push('10分');
            if (ss.survive_20min) labels.push('20分');
            const unifiedTag = (typeof window.__svFunnel.getFunnelBadgeText === 'function') ? window.__svFunnel.getFunnelBadgeText() : '';
            if (labels.length) return `<div>生存阶梯: <b style="color:#6ef3c5">${unifiedTag || ('🏅 ' + labels.join('·'))}</b></div>`;
          }
        } catch (_) {}
        return '';
      })() +
      (combos > 0 ? `<div class="sv-recap-fusion-tag">超武成型: <b style="color:#fde047">⚡超武成型×${combos}</b></div>` : '') +
      (graze.totalActivations > 0 ? `<div class="sv-recap-graze-tag">超载爆发: <b style="color:#38bdf8">⚡超载×${graze.totalActivations}</b></div>` : '') +
      `<div>极限擦弹: <b>${graze.totalGrazes} 次</b></div>` +
      (() => {
        let isBestOd = false;
        let prevBestOd = 0;
        try {
          const od = Number(graze.totalActivations) || 0;
          prevBestOd = Number(localStorage.getItem('sv_best_graze_od_v1')) || 0;
          if (od > prevBestOd && od > 0) {
            localStorage.setItem('sv_best_graze_od_v1', String(od));
            isBestOd = true;
            newRecCount++;
          }
        } catch (_) {}
        const bestOdRef = (!isBestOd && prevBestOd > 0) ? ` <span style="color:#94a3b8;font-size:11px">(最佳 ${prevBestOd}次)</span>` : '';
        return `<div>擦弹超载: <b>${graze.totalActivations} 次</b>${isBestOd ? ' <span style="color:#38bdf8;font-size:11px">⚡ 新高</span>' : bestOdRef}</div>`;
      })() +
      '<div class="sv-recap-actions"><button type="button" id="svCopyRecapBtn">📋 复制战报摘要</button><button type="button" id="svRecapReplayBtn">⚡ 一键再来同流派</button></div>';

    if (newRecCount > 0) {
      const tRow = box.querySelector('.sv-recap-title');
      if (tRow) {
        const recBadge = document.createElement('span');
        recBadge.className = 'sv-recap-newrec-badge';
        recBadge.style.cssText = 'margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.18);border:1px solid rgba(250,204,21,0.5);color:#fde047;font-size:10.5px;';
        recBadge.textContent = `🏆 破纪录×${newRecCount}`;
        tRow.appendChild(recBadge);
      }
    }
    const copyBtn = box.querySelector('#svCopyRecapBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        const text = buildSummaryText();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(() => {});
        }
        copyBtn.textContent = '✓ 已复制战报摘要';
        setTimeout(() => {
          copyBtn.textContent = '📋 复制战报摘要';
        }, 1800);
      });
    }
    const replayBtn = box.querySelector('#svRecapReplayBtn');
    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        try {
          sessionStorage.setItem('sv_replay_weapon_pref', mvpName);
          const diffKey = st && (st.selectedDiffId || st.diffId || st.diff || st.difficulty);
          if (diffKey) sessionStorage.setItem('sv_replay_diff_pref', String(diffKey));
        } catch (_) {}
        const restartBtn = document.getElementById('btnRestartOver');
        if (restartBtn) restartBtn.click();
        else if (typeof startGame === 'function') startGame(false);
      });
    }
  }

  const ov = document.getElementById('overOverlay');
  if (ov && typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => {
      if (ov.classList.contains('show')) renderRecap();
    }).observe(ov, { attributes: true, attributeFilter: ['class'] });
  }

  window.__svPostRunRecap = { ready: true, copyRecapSummary: true, copySummaryDiffComboReady: true, recapBestRefReady: true, replaySelectedDiffReady: true, recapBestOdRefReady: true, recapBestSecRefReady: true, recapBestDpsRefReady: true, summaryPeakDpsReady: true, recapFinalLvBadgeReady: true, summaryFinalLvReady: true, recapMilestoneCountReady: true, recapTopWeaponShareReady: true, copySummarySharePctReady: true, recapFusedCountPillReady: true, recapNewRecordCountReady: true, copySummaryRecordTagReady: true, recapFunnelBadgeReady: true, recapFusionCountTagReady: true, copySummaryFunnelTagReady: true, recapUnifiedFunnelBadgeReady: true, recapRefSubtleChipReady: true, recapGrazeCountReady: true, recapPhaseBadgeReady: true, recapEvoHonorBadgeReady: true, recapShareInviteSuffixReady: true, recapClearCrownBannerReady: true, recapHighKpmTagReady: true, recapBossSlayerBadgeReady: true, recapTenMinSurvivorBadgeReady: true, recapHighDiffBattleBadgeReady: true, recapThreeKSlayerTagReady: true, recapIronwallClearBadgeReady: true, recapDualFusionClearBadgeReady: true, recapAgileClearBadgeReady: true, recapFiveKSlayerBadgeReady: true, recapTripleFusionClearBadgeReady: true, recapGrazeKingClearBadgeReady: true, recapHeaderFlexWrapGuardReady: true, recapEightKPeerlessBadgeReady: true, recapAutoIdleClearBadgeReady: true, recapBuildGradeStarReady: true, recapReplayReady: true, recapCombosListReady: true, bestKpmBadgeReady: true, bestGrazeOdBadgeReady: true, bestSecBadgeReady: true, bestDpsBadgeReady: true, replayDiffSyncReady: true, summaryTotalDmgReady: true, recapDiffBadgeReady: true, bestKillsBadgeReady: true, mvpWeaponBadge: true, mvpWeaponLocalized: true, summaryHasMvp: true, landscapeCompact: true, buildSummaryText, render: renderRecap };
})();
