/**
 * Overload Survivor Mode — M18-C1 + M29-C1 + M30-C2 Post-Run Highlights Recap & Compact Landscape Layout (sv_postrun_recap.js)
 * Injects a compact, non-blocking highlights card inside #overOverlay when a run ends
 * (showing kills/min pace, graze overdrive stats, active combos, and 1-tap share summary copy)
 * while enforcing >=44px mobile touch targets and compact landscape spacing so restart is immediately reachable.
 */
(function () {
  'use strict';
  // R361 BP-R361-2 [红队·减法]: Single cached #overOverlay lookup
  let _cachedOverOv = null;
  function _getOverOverlay() { return (_cachedOverOv && _cachedOverOv.isConnected) ? _cachedOverOv : (_cachedOverOv = document.getElementById('overOverlay')); }
  // R368 [红队·减法]: Connected-node DOM cache for post-run recap lookups
  const _prElCache = Object.create(null);
  function _prGetEl(id) {
    const c = _prElCache[id];
    if (c && c.isConnected) return c;
    const el = document.getElementById(id);
    if (el && el.isConnected) _prElCache[id] = el;
    return el;
  }
  // M713 [红队·减法]: Fold module dynamic <style> tags into shared window.__svInjectCss
  function _svCss(css) {
    if (typeof window.__svInjectCss === 'function') { window.__svInjectCss(css); return; }
    const s = document.createElement('style'); s.textContent = css; (document.head || document.documentElement).appendChild(s);
  }
  if (typeof window === 'undefined' || window.__SV_POSTRUN_RECAP_INIT__) return;
  window.__SV_POSTRUN_RECAP_INIT__ = true;
  function _readMetaSafePr() { try { return JSON.parse(localStorage.getItem('survivor_meta_v2') || '{}') || {}; } catch (_) { return {}; } }

  // M645 + M704 [红队·减法]: Route overlay watch through shared window.__svObserveDom (-1 MO)
  const _recapWatchers = new Map();
  function watchRecapOverlay(id, cb) {
    if (!id || typeof cb !== 'function' || typeof window.__svObserveDom !== 'function') return;
    const el = document.getElementById(id);
    if (!el) return;
    let entry = _recapWatchers.get(id);
    if (!entry) {
      entry = { cbs: [] };
      window.__svObserveDom(el, { attributes: true, attributeFilter: ['class', 'style'] }, function () {
        const cs = getComputedStyle(el);
        const vis = el.classList.contains('show') || (cs.display !== 'none' && cs.visibility !== 'hidden');
        if (!vis) return;
        for (let i = 0; i < entry.cbs.length; i++) {
          try { entry.cbs[i](el); } catch (_) {}
        }
      });
      _recapWatchers.set(id, entry);
    }
    entry.cbs.push(cb);
  }

  _svCss(`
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
      flex: 1 1 100%;
      width: 100%;
      max-width: calc(100vw - 44px);
      min-width: 0;
      box-sizing: border-box;
      overflow: hidden;
    }
    #overOverlay .panel, #overOverlay .panel > div {
      max-width: 100%;
      min-width: 0;
      box-sizing: border-box;
    }
    @media (max-width: 560px) {
      #svPostRunRecap {
        grid-template-columns: minmax(0, 1fr);
      }
      .sv-recap-actions {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    #svPostRunRecap > div { min-width: 0; overflow-wrap: anywhere; }
    #svPostRunRecap .sv-recap-title {
      grid-column: 1 / -1;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 6px;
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
      min-width: 0;
      max-width: 100%;
      box-sizing: border-box;
      white-space: normal;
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
      #pauseOverlay button, #pauseOverlay .btn { min-width: 40px !important; min-height: 40px !important; touch-action: manipulation; }
    }
    @media (max-width: 900px), (max-height: 520px) {
      /* M679 [红队·减法]: Normal-flow actions prevent sticky bar from overlapping micro-achievement text on 360px screens */
      #overOverlay #svPostRunRecap { overflow: visible !important; }
      #overOverlay .sv-recap-actions {
        position: static !important;
        padding: 6px 0 2px !important;
        margin: 8px 0 4px !important;
      }
    }
    @media (max-height: 460px) {
      #svPostRunRecap { margin: 6px 0; padding: 6px 10px; gap: 4px 8px; font-size: 11px; }
      #svCopyRecapBtn { margin-top: 2px; padding: 6px 10px; }
    }

    @media (max-width: 900px), (max-height: 760px) {
      #pauseOverlay .panel { padding-bottom: 0 !important; }
      #pauseOverlay .sv-pause-sticky-actions {
        position: sticky !important;
        bottom: 0 !important;
        z-index: 8 !important;
        background: linear-gradient(180deg, rgba(13, 18, 38, 0.90) 0%, rgba(13, 18, 38, 0.98) 28%) !important;
        backdrop-filter: blur(8px);
        border-top: 1px solid rgba(148, 163, 184, 0.24);
        padding: 8px 6px 10px !important;
        margin: 8px -12px 0 !important;
        gap: 6px !important;
      }
      #pauseOverlay .sv-pause-sticky-actions .btn {
        padding: 7px 11px !important;
        font-size: 12px !important;
        min-height: 36px !important;
      }
    }
    @media (max-height: 460px) {
      #pauseOverlay .sv-pause-sticky-actions {
        padding: 6px 4px 8px !important;
        gap: 5px !important;
      }
      #pauseOverlay .sv-pause-sticky-actions .btn {
        padding: 5px 9px !important;
        font-size: 11.5px !important;
        min-height: 34px !important;
      }
    }
  `);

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
        const cNames = ac.map((c) => { const cid = (c && typeof c === 'object') ? (c.id || c.name || '') : c; return (c && typeof c === 'object' && c.name) || (gdC[cid] && gdC[cid].name) || (typeof cid === 'string' ? cid : ''); }).filter(Boolean);
        if (cNames.length) comboDetail = `(${cNames.slice(0, 3).join('·')}${cNames.length > 3 ? '等' : ''})`;
      }
    } catch (_) {}
    const finalLv = Math.max(1, Math.round(Number(st && st.player && st.player.lv) || 1));
    let sharePctTxt = '';
    try {
      const dmgMap = (st && (st.dmgBreakdown || st.weaponDmg || (st.player && st.player.weaponDmg))) || {};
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
    let top2SumTxt = '';
    try {
      const dmSum = (st && (st.dmgBreakdown || st.weaponDmg || (st.player && st.player.weaponDmg))) || {};
      const gdWSum = (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.WEAPONS) ? GAME_DATA.WEAPONS : {};
      const eSum = Object.entries(dmSum)
        .map(([id, v]) => ({ name: (gdWSum[id] && gdWSum[id].name) || id, dmg: Math.max(0, Number(v) || 0) }))
        .filter((x) => x.dmg > 0)
        .sort((a, b) => b.dmg - a.dmg);
      const tSum = eSum.reduce((a, b) => a + b.dmg, 0);
      if (eSum.length >= 2 && tSum > 0) {
        const q1 = Math.max(1, Math.round((eSum[0].dmg / tSum) * 100));
        const q2 = Math.max(1, Math.round((eSum[1].dmg / tSum) * 100));
        top2SumTxt = `｜双核 ${eSum[0].name}${q1}%/${eSum[1].name}${q2}%`;
      }
    } catch (_) {}
    const gradeStarSum = (combos >= 3 || kpm >= 180) ? '★★★S级构筑' : ((combos >= 2 || kpm >= 100) ? '★★☆A级构筑' : '★☆☆B级构筑');
    let dpsDeltaSumTag = '';
    try {
      const bDpsSum = Math.max(0, Math.round(Number(localStorage.getItem('sv_best_dps_v1')) || 0));
      if (peakDps > 0) {
        if (bDpsSum <= 0 || peakDps >= bDpsSum) dpsDeltaSumTag = '｜🔥峰值新高';
        else dpsDeltaSumTag = `｜距最佳峰值-${Math.max(1, Math.round(((bDpsSum - peakDps) / bDpsSum) * 100))}%`;
      }
    } catch (_) {}
    let kpmDeltaSumTag = '';
    try {
      const bKpmSum = Math.max(0, Math.round(Number(localStorage.getItem('sv_best_kpm_v1')) || 0));
      const kpmValSum = Math.max(0, Math.round(Number(kpm) || 0));
      if (kpmValSum > 0) {
        if (bKpmSum <= 0 || kpmValSum >= bKpmSum) kpmDeltaSumTag = '｜🔥效率新高';
        else kpmDeltaSumTag = `｜距最佳效率-${Math.max(1, Math.round(((bKpmSum - kpmValSum) / bKpmSum) * 100))}%`;
      }
    } catch (_) {}
    let secDeltaSumTag = '';
    try {
      const bSecSum = Math.max(0, Math.round(Number(localStorage.getItem('sv_best_sec_v1')) || 0));
      if (sec >= 30) {
        if (bSecSum <= 0 || sec >= bSecSum) secDeltaSumTag = '｜⏱存活新高';
        else {
          const diffS = Math.max(1, bSecSum - sec);
          const dStr = diffS >= 60 ? `${Math.floor(diffS / 60)}分${diffS % 60}秒` : `${diffS}秒`;
          secDeltaSumTag = `｜距最长存活-${dStr}`;
        }
      }
    } catch (_) {}
    let careerTitleSum = '';
    try {
      let tName = '稳健先锋';
      if (combos >= 2) tName = '超武大师';
      else if (graze.totalGrazes >= 15) tName = '擦弹舞者';
      else if (kills >= 300) tName = '割草狂魔';
      const cMap = JSON.parse(localStorage.getItem('sv_career_titles_v1') || '{}');
      const uCnt = Math.min(4, Math.max(1, Object.keys(cMap).length));
      careerTitleSum = `｜高光称号 ${tName}（图鉴 ${uCnt}/4）`;
    } catch (_) {}
    let burstVaultSumTag = '';
    try {
      const b30 = Math.max(0, Math.round(Number(st && (st.best30sDps || st.peakDps)) || (sec > 0 ? (Number(totalDmg) / Math.max(1, Math.min(sec, 30))) : 0)));
      let vcSum = 0;
      const rawM2 = localStorage.getItem('io_v3_meta');
      if (rawM2) { const m2 = JSON.parse(rawM2); if (m2 && Array.isArray(m2.vaultGears)) vcSum = m2.vaultGears.length; }
      const b30Txt = b30 > 0 ? `｜30s爆发 ${b30}/秒` : '';
      burstVaultSumTag = `${b30Txt}｜暗金守护 ${vcSum}件`;
    } catch (_) {}
    const inviteSuffix = recMarks.length ? '｜欢迎挑战同流派' : '';
    return `《无限超载》弹幕生存战报 [${diffTag} · Lv.${finalLv} · ${gradeStarSum}]：主力 ${mvpName}(Lv.${mvpLv}${sharePctTxt})${top2SumTxt}｜坚持 ${minStr}${secDeltaSumTag}${msSummaryTxt}${funnelSumTag}${fiveKSlayerSum}${tripleFusionClearSum}${grazeKingClearSum}${eightKPeerlessSum}${autoIdleClearSum}｜总伤害 ${totalDmg}｜峰值 ${peakDps}/秒${dpsDeltaSumTag}｜割草效率 ${kpm}/分${kpmDeltaSumTag}｜激活融合 ${combos} 项${comboDetail}｜极限擦弹 ${graze.totalGrazes} 次（超载 ${graze.totalActivations} 次）${careerTitleSum}${burstVaultSumTag}${recTag}${inviteSuffix}`;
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

  let _recapGridCssInjected = false;
  function renderRecap() {
    if (!_recapGridCssInjected) { _recapGridCssInjected = true; _svCss('.sv-recap-meta-badges-grid{display:grid;grid-template-columns:1fr;gap:4px;margin-top:4px;}.sv-recap-meta-badges-grid>div{margin-top:0!important;}@media (min-width:680px){.sv-recap-meta-badges-grid{grid-template-columns:1fr 1fr;gap:4px 6px;}}@media (max-height:460px){#svRecapMetaGoalBox{padding:6px 8px!important;margin-top:5px!important;font-size:10.5px!important;}#svPostRunRecap{padding:8px 10px!important;}}.sv-recap-nextbuild-row{margin-top:4px;padding:6px 9px;border-radius:8px;background:rgba(16,185,129,0.1);border:1px solid rgba(52,211,153,0.38);color:#d1fae5;font-size:11px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}.sv-recap-pref-btn{padding:5px 12px;min-height:28px;border-radius:8px;border:1px solid rgba(52,211,153,0.65);background:rgba(16,185,129,0.22);color:#ecfdf5;font:700 11px/1.25 system-ui,sans-serif;cursor:pointer;white-space:nowrap;flex-shrink:0;}@media (max-width:640px),(max-height:460px){.sv-recap-pref-btn{min-height:40px;padding:7px 14px;font-size:11.5px;border-radius:8px;}#pauseOverlay .pill-opt,#pauseOverlay .ui-detail-toggle{min-height:40px!important;display:inline-flex;align-items:center;justify-content:center;}}'); }
  const ov = _getOverOverlay();
    if (!ov || !ov.classList.contains('show')) return;
    const panel = ov.querySelector('.panel') || ov.firstElementChild;
    if (!panel) return;

    const st = getState();
    const kills = Number(st && st.kills) || 0;
    const sec = Math.max(1, Math.round(Number(st && st.time) || 0));
    const kpm = Math.round(kills / Math.max(0.1, sec / 60));
    const combos = Array.isArray(st && st.activeCombos) ? st.activeCombos.length : 0;
    const graze = window.__svGraze ? window.__svGraze.getStats() : { totalGrazes: 0, totalActivations: 0 };

    let box = _prGetEl('svPostRunRecap');
    if (!box) {
      box = document.createElement('div');
      box.id = 'svPostRunRecap';
      const shareBar = document.getElementById('overShareBar');
      if (shareBar && shareBar.parentNode === panel) {
        panel.insertBefore(box, shareBar);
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
      // R370 BP-R370-1 [蓝队·加法]: Bilingual 'Next Meta Breakthrough' shard progress bar & >=44px Gene Lab CTA (read-only, zero vaultGears touch)
      let metaGoalHtml = '';
      try {
        const _enMg = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        let curShards = 0;
        try {
          const rawM = localStorage.getItem('overload_survivor_meta_v1') || localStorage.getItem('sv_meta_v1') || '{}';
          const mData = JSON.parse(rawM);
          curShards = Math.max(0, Number(mData.shards != null ? mData.shards : (mData.gold != null ? mData.gold : 0)) || 0);
        } catch (_) {}
        const tiers = [30, 60, 120, 240, 480];
        const nextTier = tiers.find(t => t > curShards) || 480;
        const pctMg = Math.min(100, Math.round((curShards / nextTier) * 100));
        const remMg = Math.max(0, nextTier - curShards);
        const goalTxt = remMg === 0
          ? (_enMg ? '✨ Gene Lab Breakthrough Ready!' : '✨ 基因库已满足突破条件！')
          : (_enMg ? `🎯 Next Gene Goal: ◆${remMg} Shards left (${curShards}/${nextTier})` : `🎯 下个基因突破：还差 ◆${remMg} 碎片（${curShards}/${nextTier}）`);
        const btnLbl = _enMg ? '🧬 Gene Lab' : '🧬 基因库';
        metaGoalHtml = `<div id="svRecapMetaGoalCard" style="margin-top:5px;padding:6px 8px;border-radius:8px;background:rgba(16,185,129,0.10);border:1px solid rgba(52,211,153,0.38);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;box-sizing:border-box;max-width:100%;"><div style="flex:1;min-width:140px;display:flex;flex-direction:column;gap:4px;"><span style="font-size:11px;font-weight:700;color:#a7f3d0;">${goalTxt}</span><span style="display:block;width:100%;height:5px;border-radius:999px;background:rgba(148,163,184,0.25);overflow:hidden;"><span style="display:block;height:100%;width:${pctMg}%;background:linear-gradient(90deg,#34d399,#fde047);border-radius:999px;"></span></span></div><button type="button" id="svRecapMetaJumpBtn" class="btn btn-sm" style="min-height:44px;min-width:44px;padding:0 12px;border-radius:8px;background:rgba(16,185,129,0.22);border:1px solid rgba(52,211,153,0.65);color:#ecfdf5;font-size:12px;font-weight:700;white-space:nowrap;">${btnLbl}</button></div>`;
      } catch (_) {}
    box.innerHTML =
      `<div class="sv-recap-title" style="display:flex;flex-wrap:wrap;align-items:center;gap:4px;overflow-wrap:anywhere;max-width:100%;">⚡ 本局超载高光复盘 <span style="margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(110,243,197,0.16);border:1px solid rgba(110,243,197,0.4);color:#6ef3c5;font-size:10.5px;">${String((st && (st.selectedDiffId || st.diffId || st.diff)) || 'N1').toUpperCase()}</span><span style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.16);border:1px solid rgba(56,189,248,0.4);color:#7dd3fc;font-size:10.5px;">Lv.${Math.max(1, Math.round(Number(st && st.player && st.player.lv) || 1))}</span>${(() => { try { const ph = (window.__svFunnel && typeof window.__svFunnel.getRunPhaseLabel === 'function') ? window.__svFunnel.getRunPhaseLabel() : ''; return ph ? `<span class="sv-recap-phase-badge" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(192,132,252,0.16);border:1px solid rgba(192,132,252,0.45);color:#e9d5ff;font-size:10.5px;">${ph}</span>` : ''; } catch (_) { return ''; } })()}${combos > 0 ? `<span class="sv-recap-evo-honor" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.18);border:1px solid rgba(250,204,21,0.55);color:#fef08a;font-size:10.5px;">⚡超武成型×${combos}</span>` : ''}${(sec >= 1200 || Boolean(st && st.bossDefeated)) ? '<span class="sv-recap-clear-crown" style="margin-left:5px;padding:1px 7px;border-radius:999px;background:linear-gradient(90deg,rgba(16,185,129,0.28),rgba(250,204,21,0.28));border:1px solid rgba(250,204,21,0.68);color:#fef08a;font-size:10.5px;">🏆通关达成</span>' : ''}${((sec >= 1200 || Boolean(st && st.bossDefeated)) && st && st.player && Number(st.player.maxHp) > 0 && (Number(st.player.hp) / Number(st.player.maxHp)) >= 0.8) ? '<span class="sv-recap-ironwall-clear" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.2);border:1px solid rgba(56,189,248,0.62);color:#bae6fd;font-size:10.5px;">🛡铁壁通关</span>' : ''}${((sec >= 1200 || Boolean(st && st.bossDefeated)) && combos >= 2) ? '<span class="sv-recap-dual-fusion-clear" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.24);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font-size:10.5px;">⚡双神通关</span>' : ''}${((sec >= 1200 || Boolean(st && st.bossDefeated)) && ((window.__svGraze && typeof window.__svGraze.getStats === 'function' && Number(window.__svGraze.getStats().totalGrazes) >= 50) || Number(st && st.totalGrazes) >= 50)) ? '<span class="sv-recap-agile-clear" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(34,211,238,0.22);border:1px solid rgba(34,211,238,0.68);color:#a5f3fc;font-size:10.5px;">💎灵巧通关</span>' : ''}${Boolean(st && st.bossDefeated) ? '<span class="sv-recap-boss-slayer" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(244,63,94,0.22);border:1px solid rgba(251,113,133,0.65);color:#fecdd3;font-size:10.5px;">⚔Boss猎手</span>' : ''}${((/^N[3-6]/.test(String((st && (st.selectedDiffId || st.diffId || st.diff)) || 'N1').toUpperCase()) && (sec >= 1200 || Boolean(st && st.bossDefeated))) || sec >= 900) ? '<span class="sv-recap-highdiff-battle" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(249,115,22,0.22);border:1px solid rgba(251,146,60,0.65);color:#fed7aa;font-size:10.5px;">🔥高难鏖战</span>' : ''}${(kills >= 5000 && (sec >= 1200 || Boolean(st && st.bossDefeated))) ? '<span class="sv-recap-5k-slayer" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.24);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font-size:10.5px;">👑五千斩神</span>' : ''}${(combos >= 3 && (sec >= 1200 || Boolean(st && st.bossDefeated))) ? '<span class="sv-recap-triple-fusion-clear" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(244,114,182,0.22);border:1px solid rgba(244,114,182,0.68);color:#fbcfe8;font-size:10.5px;">👑三神制霸</span>' : ''}${(graze.totalGrazes >= 80 && (sec >= 1200 || Boolean(st && st.bossDefeated))) ? '<span class="sv-recap-graze-king" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.22);border:1px solid rgba(56,189,248,0.68);color:#bae6fd;font-size:10.5px;">💨百弹身法王</span>' : ''}${(kills >= 8000 && (sec >= 1200 || Boolean(st && st.bossDefeated))) ? '<span class="sv-recap-8k-peerless" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:linear-gradient(90deg,rgba(250,204,21,0.28),rgba(244,114,182,0.28));border:1px solid rgba(250,204,21,0.72);color:#fef08a;font-size:10.5px;">🏆八千无双</span>' : ''}${((sec >= 1200 || Boolean(st && st.bossDefeated)) && ((window.SurvivorModules && window.SurvivorModules.autoIdlePro && typeof window.SurvivorModules.autoIdlePro.getAutoPickedCount === 'function' && Number(window.SurvivorModules.autoIdlePro.getAutoPickedCount()) >= 10))) ? '<span class="sv-recap-autoidle-clear" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(52,211,153,0.22);border:1px solid rgba(52,211,153,0.68);color:#a7f3d0;font-size:10.5px;">🤖全自动通关</span>' : ''}${(() => { try { const totalW = (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.WEAPONS) ? Object.keys(GAME_DATA.WEAPONS).length : 24; let unlockedW = 0; const svRaw = localStorage.getItem('overload_save_v1') || localStorage.getItem('sv_save_v1'); if (svRaw) { const sv = JSON.parse(svRaw); const uw = (sv && (sv.unlockedWeapons || (sv.codex && sv.codex.weapons))); if (Array.isArray(uw)) unlockedW = uw.length; else if (uw && typeof uw === 'object') unlockedW = Object.keys(uw).length; } const runW = (st && st.player && st.player.weapons) ? (Array.isArray(st.player.weapons) ? st.player.weapons.length : Object.keys(st.player.weapons).length) : 0; const shown = Math.min(totalW, Math.max(unlockedW, runW, 1)); return `<span class="sv-recap-codex-pill" title="已解锁武器图鉴 ${shown}/${totalW}" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(99,102,241,0.2);border:1px solid rgba(129,140,248,0.62);color:#c7d2fe;font-size:10.5px;">📖武库 ${shown}/${totalW}</span>`; } catch (_) { return ''; } })()}${(() => { try { const pk = Math.max(0, Math.round(Number((st && (st.bestKillStreak || st.maxKillStreak || st.maxCombo)) || kills || 0))); return `<span class="sv-recap-streak-pill" title="本局最高连斩波峰（只读）" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(249,115,22,0.18);border:1px solid rgba(251,146,60,0.58);color:#fed7aa;font-size:10.5px;">🔥连斩峰值 ${pk}</span>`; } catch (_) { return ''; } })()}${(() => { try { let vc = 0; const rawM = localStorage.getItem('io_v3_meta'); if (rawM) { const m = JSON.parse(rawM); if (m && Array.isArray(m.vaultGears)) vc = m.vaultGears.length; } const newG = Math.max(0, Number(st && st.stats && st.stats.gearPicked) || 0); const deltaTxt = newG > 0 ? ` (+${newG})` : ''; const topFused = (Array.isArray(st && st.activeCombos) && st.activeCombos.length) ? (st.activeCombos[st.activeCombos.length - 1].name || st.activeCombos[st.activeCombos.length - 1].id || '') : ''; const fusedTag = topFused ? `<span class="sv-recap-top-fusion-pill" title="本局最高阶融合超武徽记" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.2);border:1px solid rgba(250,204,21,0.62);color:#fef08a;font-size:10.5px;">👑${topFused}</span>` : ''; return `${fusedTag}<span class="sv-recap-vault-safe-pill" title="暗金仓库只读保护中，本局零覆盖" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.55);color:#a7f3d0;font-size:10.5px;">🔒暗金守护 ${vc}件${deltaTxt}</span>`; } catch (_) { return ''; } })()}${(() => { try { const ai = window.SurvivorModules && window.SurvivorModules.autoIdlePro; const used = Boolean((ai && typeof ai.wasIdleEnabledThisRun === 'function' && ai.wasIdleEnabledThisRun()) || (st && (st.autoIdle || st.autoIdleEnabled))); if (!used) return ''; const mins = (ai && typeof ai.getSafeIdleMinutes === 'function') ? Number(ai.getSafeIdleMinutes()) || 0 : 0; const minTxt = mins >= 1 ? mins.toFixed(1) : (mins > 0 ? '<1' : '0.0'); return `<span class="sv-recap-idle-safe-pill" title="本局自动挂机安全运行分钟数（只读）" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.16);border:1px solid rgba(125,211,252,0.55);color:#bae6fd;font-size:10.5px;">🤖挂机安全 ${minTxt}分</span>`; } catch (_) { return ''; } })()}${(() => { try { const gs = window.__svGraze && typeof window.__svGraze.getStats === 'function' ? window.__svGraze.getStats() : null; const bc = Number(gs && gs.bestGrazeChain) || 0; if (bc < 3) return ''; return `<span class="sv-recap-graze-chain-pill" title="本局最高连续无伤擦弹波峰（只读）" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(34,211,238,0.18);border:1px solid rgba(103,232,249,0.58);color:#a5f3fc;font-size:10.5px;">⚡连擦峰值 ${bc}</span>`; } catch (_) { return ''; } })()}${(() => { try { const burst30 = Math.max(0, Math.round(Number(st && (st.best30sDps || st.peakDps)) || (sec > 0 ? (Number(st && st.stats && st.stats.totalDmg || 0) / Math.max(1, Math.min(sec, 30))) : 0))); if (burst30 <= 0) return ''; const prev30 = Number(localStorage.getItem('sv_best30s_dps_v1') || 0) || 0; const isNew30 = burst30 > prev30; if (isNew30) { try { localStorage.setItem('sv_best30s_dps_v1', String(burst30)); } catch (_) {} } const tag30 = isNew30 ? ' 🏆新高' : (prev30 > 0 ? ` (史高${prev30})` : ''); return `<span class="sv-recap-best30s-dps-pill" title="本局最佳30秒爆发DPS（独立键只读保护）" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(251,146,60,0.18);border:1px solid rgba(251,146,60,0.58);color:#fed7aa;font-size:10.5px;">⚡30s爆发 ${burst30}/秒${tag30}</span>`; } catch (_) { return ''; } })()}${(() => { try { const acts = Number(graze && graze.totalActivations) || 0; const gTot = Number(graze && graze.totalGrazes) || 0; if (acts < 1 && gTot < 10) return ''; const gLabel = acts >= 1 ? `🌀擦弹过载 ×${acts}` : `🌀身法擦弹 ${gTot}次`; return `<span class="sv-recap-graze-od-pill" title="本局身法擦弹与过载触发统计（只读）" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.18);border:1px solid rgba(56,189,248,0.58);color:#bae6fd;font-size:10.5px;">${gLabel}</span>`; } catch (_) { return ''; } })()}${(() => { try { const revCnt = (window.__svCombatVfx && typeof window.__svCombatVfx.getReviveSaves === 'function') ? Number(window.__svCombatVfx.getReviveSaves()) || 0 : 0; const bcS = Number((graze && graze.bestGrazeChain) || 0); if (revCnt < 1 && bcS < 5) return ''; const svTxt = revCnt >= 1 ? `✨绝境保命×${revCnt}` : `✨极限连擦×${bcS}`; return `<span class="sv-recap-survival-badge" title="本局保命与高阶身法高光（只读，不修改仓库）" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.18);border:1px solid rgba(250,204,21,0.58);color:#fef08a;font-size:10.5px;">${svTxt}</span>`; } catch (_) { return ''; } })()}${(() => { try { const essR = Number((st && st.player && st.player.essenceCount) || 0); const rObjR = st && st.player && st.player.relics; const relR = (rObjR && typeof rObjR === 'object') ? Object.keys(rObjR).filter((k) => Boolean(rObjR[k])).length : 0; if (essR < 1 && relR < 1) return ''; const partsR = []; if (essR >= 1) partsR.push(`💎晶核×${essR}`); if (relR >= 1) partsR.push(`🏛圣物×${relR}`); return `<span class="sv-recap-loot-harvest-badge" title="本局晶核与圣物收获（只读，零写入仓库）" style="margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(168,85,247,0.18);border:1px solid rgba(192,132,252,0.55);color:#e9d5ff;font-size:10.5px;">${partsR.join('·')}</span>`; } catch (_) { return ''; } })()}</div>` +
      (() => {
        let shareStr = '';
        try {
          const dmgMap = (st && (st.dmgBreakdown || st.weaponDmg || (st.player && st.player.weaponDmg))) || {};
          const vals = Object.values(dmgMap).map((v) => Math.max(0, Number(v) || 0));
          const sumDmg = vals.reduce((a, b) => a + b, 0);
          let topDmg = 0;
          vals.forEach((v) => { if (v > topDmg) topDmg = v; });
          if (sumDmg > 0 && topDmg > 0) {
            const pct = Math.max(0, Math.min(100, Math.round((topDmg / sumDmg) * 100)));
            shareStr = ` <span style="color:#94a3b8;font-size:11px">· 占比 ${pct}%</span>`;
          }
        } catch (_) {}
        let top2Html = '';
        try {
          const dmgMap2 = (st && (st.dmgBreakdown || st.weaponDmg || (st.player && st.player.weaponDmg))) || {};
          const entries = Object.entries(dmgMap2)
            .map(([id, v]) => ({ id, dmg: Math.max(0, Number(v) || 0), name: (gdW[id] && gdW[id].name) || id }))
            .filter((x) => x.dmg > 0)
            .sort((a, b) => b.dmg - a.dmg);
          const tot2 = entries.reduce((a, b) => a + b.dmg, 0);
          if (entries.length >= 2 && tot2 > 0) {
            const p1 = Math.max(1, Math.round((entries[0].dmg / tot2) * 100));
            const p2 = Math.max(1, Math.round((entries[1].dmg / tot2) * 100));
            const dualSum = Math.min(100, p1 + p2);
            top2Html = `<div id="svRecapTop2Bar" data-top2-share="${p1}/${p2}" style="grid-column:1/-1;display:flex;flex-direction:column;gap:3px;padding:4px 8px;border-radius:7px;background:rgba(15,23,42,0.72);border:1px solid rgba(148,163,184,0.22);font-size:11px;">` +
              `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;color:#cbd5e1;"><span>🥇 ${entries[0].name} <b style="color:#fde047">${p1}%</b></span><span>🥈 ${entries[1].name} <b style="color:#7dd3fc">${p2}%</b></span><span class="sv-top2-badge" style="padding:1px 5px;border-radius:999px;background:rgba(250,204,21,0.14);border:1px solid rgba(250,204,21,0.35);color:#fef08a;font-size:10px;">⚡ 双核 ${dualSum}%</span></div>` +
              `<div style="display:flex;height:5px;border-radius:999px;overflow:hidden;background:rgba(148,163,184,0.18);"><span style="width:${p1}%;background:linear-gradient(90deg,#facc15,#fb923c);"></span><span style="width:${p2}%;background:linear-gradient(90deg,#38bdf8,#818cf8);"></span></div>` +
              `</div>`;
          } else if (entries.length === 1 && tot2 > 0) {
            top2Html = `<div id="svRecapTop2Bar" data-top2-share="100/0" style="grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:6px;padding:4px 8px;border-radius:7px;background:rgba(15,23,42,0.72);border:1px solid rgba(250,204,21,0.28);font-size:11px;color:#cbd5e1;"><span>🥇 ${entries[0].name} <b style="color:#fde047">100%</b></span><span class="sv-top2-badge" style="padding:1px 5px;border-radius:999px;background:rgba(250,204,21,0.14);border:1px solid rgba(250,204,21,0.35);color:#fef08a;font-size:10px;">👑 单核主宰</span></div>`;
          }
        } catch (_) {}
        return `<div>核心主力: <b style="color:#fde047">🏆 ${mvpName} (Lv.${mvpLv})</b>${shareStr}</div>` + top2Html;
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
        box.setAttribute('data-build-grade', (combos >= 3 || kpm >= 180) ? 'S' : ((combos >= 2 || kpm >= 100) ? 'A' : 'B'));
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
            const names = ac.map((c) => { const cid = (c && typeof c === 'object') ? (c.id || c.name || '') : c; return (c && typeof c === 'object' && c.name) || (gdC[cid] && gdC[cid].name) || (typeof cid === 'string' ? cid : ''); }).filter(Boolean);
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
      (() => {
        // M688 [蓝队·加法]: Compute concrete next progression milestone + meta-upgrade readiness (read-only)
        let metaGold = 0;
        try {
          const mObj = (typeof meta !== 'undefined' && meta) || window.meta || null;
          metaGold = Number((mObj && (mObj.gold != null ? mObj.gold : mObj.shards)) || 0) || 0;
        } catch (_) {}
        const curDiffId = String((st && st.selectedDiffId) || 'n1').toUpperCase();
        const isCleared = (sec >= 1200 || Boolean(st && st.bossDefeated));
        let tip = '🎯 构筑已成型，点「一键再来同流派」直接冲刺更高记录';
        if (isCleared) {
          const dNum = parseInt(curDiffId.replace(/[^0-9]/g, ''), 10) || 1;
          tip = dNum < 6
            ? `🏆 ${curDiffId} 已通关！下局可直接挑战 N${dNum + 1} 难度解锁更高收益`
            : '👑 终局巅峰已通关！可冲击无尽极限 DPS 与更高连杀记录';
        } else if (metaGold >= 120) {
          tip = `🧬 局外基因可强化（持有 ${Math.floor(metaGold)} 金币）：先点下方「强化基因」再开局更稳`;
        } else if (sec < 180) {
          tip = `🎯 距「3分钟里程碑」仅差 ${Math.max(1, 180 - sec)} 秒：前期优先范围/移速与磁铁滚雪球`;
        } else if (combos === 0) {
          tip = '⚡ 下局锁定 1 组「超武融合」即可翻倍清屏效率，突破中期怪潮';
        } else if (sec < 600) {
          tip = `🎯 距「10分钟持久战神」差 ${Math.max(1, 600 - sec)} 秒：补齐套装与破盾强袭可稳推 Boss`;
        } else {
          tip = `🔥 距「20分钟通关里程碑」仅差 ${Math.max(1, 1200 - sec)} 秒：点「一键再来同流派」一鼓作气拿下！`;
        }
        return `<div id="svRecapNextTip" data-meta-gold="${Math.floor(metaGold)}" style="grid-column:1/-1;margin-top:2px;padding:5px 8px;border-radius:7px;background:rgba(56,189,248,0.10);border:1px solid rgba(125,211,252,0.28);color:#bae6fd;font-size:11.5px;line-height:1.35;">${tip}</div>`;
      })() +
      (() => {
        let canMeta = false;
        try {
          const mObj = (typeof meta !== 'undefined' && meta) || window.meta || null;
          canMeta = Number((mObj && (mObj.gold != null ? mObj.gold : mObj.shards)) || 0) >= 120 && Boolean(_prGetEl('btnMeta') || _prGetEl('metaOverlay'));
        } catch (_) {}
        const _enAct = !!(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        return '<div class="sv-recap-actions"><button type="button" id="svCopyRecapBtn">' + (_enAct ? '📋 Copy Summary' : '📋 复制战报摘要') + '</button>' +
          (canMeta ? '<button type="button" id="svRecapMetaBtn" style="min-height:44px;padding:6px 10px;border-radius:9px;border:1px solid rgba(110,243,197,0.5);background:rgba(16,185,129,0.18);color:#6ef3c5;font:700 12px/1.2 system-ui,sans-serif;cursor:pointer;">' + (_enAct ? '🧬 Gene Lab' : '🧬 强化基因') + '</button>' : '') +
          '<button type="button" id="svRecapReplayBtn">' + (_enAct ? '⚡ Replay Same Build' : '⚡ 一键再来同流派') + '</button></div>';
      })();

    box.setAttribute('data-new-records', String(newRecCount));
    box.setAttribute('data-clear-status', (sec >= 1200 || Boolean(st && st.bossDefeated)) ? 'clear' : 'defeat');
    box.setAttribute('data-mvp-lv', String(mvpLv || 1));
    box.setAttribute('data-kpm', String(Math.max(0, Math.round(Number(kpm) || 0))));
    box.setAttribute('data-combo-count', String(combos || 0));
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
    try {
      const dmNow = (st && (st.dmgBreakdown || st.weaponDmg)) || {}; const sumDmgNow = Object.values(dmNow).reduce((a, b) => a + Math.max(0, Number(b) || 0), 0); const peakNow = Math.max(0, Math.round(Number(st && (st.peakDps || st.maxDps)) || (sumDmgNow > 0 ? Math.round(sumDmgNow / Math.max(1, sec)) : 0)));
      const bestPrev = Math.max(0, Math.round(Number(localStorage.getItem('sv_best_dps_v1')) || 0));
      if (peakNow > 0 && !box.querySelector('#svRecapDpsDelta')) {
        const deltaChip = document.createElement('div');
        deltaChip.id = 'svRecapDpsDelta';
        deltaChip.style.cssText = 'display:inline-flex;align-items:center;gap:6px;margin:4px 0 2px;padding:3px 9px;border-radius:999px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.42);color:#bae6fd;font:700 11px/1.3 system-ui,-apple-system,sans-serif;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere;';
        if (bestPrev <= 0 || peakNow >= bestPrev) {
          deltaChip.style.background = 'rgba(250,204,21,0.18)';
          deltaChip.style.borderColor = 'rgba(250,204,21,0.58)';
          deltaChip.style.color = '#fef08a';
          deltaChip.textContent = `🔥 峰值输出新高 · ${peakNow}/s`;
        } else {
          const diffPct = Math.max(1, Math.round(((bestPrev - peakNow) / bestPrev) * 100));
          deltaChip.textContent = `⚡ 峰值DPS ${peakNow}/s · 距历史最佳(${bestPrev}/s)仅差 -${diffPct}%`;
        }
        const tRow = box.querySelector('.sv-recap-title');
        if (tRow && tRow.parentNode === box) tRow.insertAdjacentElement('afterend', deltaChip);
        else box.insertBefore(deltaChip, box.firstChild);
      }
    } catch (_) {}
    try {
      const kpmNow = Math.max(0, Math.round(Number(kpm) || 0));
      const bestKpmPrev = Math.max(0, Math.round(Number(localStorage.getItem('sv_best_kpm_v1')) || 0));
      if (kpmNow > 0 && !box.querySelector('#svRecapKpmDelta')) {
        const kChip = document.createElement('div');
        kChip.id = 'svRecapKpmDelta';
        kChip.style.cssText = 'display:inline-flex;align-items:center;gap:5px;margin:4px 0 2px 6px;padding:3px 9px;border-radius:999px;background:rgba(110,243,197,0.14);border:1px solid rgba(110,243,197,0.42);color:#a7f3d0;font:700 11px/1.3 system-ui,-apple-system,sans-serif;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere;';
        if (bestKpmPrev <= 0 || kpmNow >= bestKpmPrev) {
          kChip.textContent = `🔥 割草效率新高 · ${kpmNow}/分`;
        } else {
          const diffK = Math.max(1, Math.round(((bestKpmPrev - kpmNow) / bestKpmPrev) * 100));
          kChip.textContent = `⚔ 割草 ${kpmNow}/分 · 距最佳-${diffK}%`;
        }
        const dpsNode = box.querySelector('#svRecapDpsDelta') || box.querySelector('.sv-recap-title');
        if (dpsNode && dpsNode.parentNode === box) dpsNode.insertAdjacentElement('afterend', kChip);
        else box.insertBefore(kChip, box.firstChild);
      }
    } catch (_) {}
    try {
      const secNow = Math.max(0, Math.round(Number(sec) || 0));
      const bestSecPrev = Math.max(0, Math.round(Number(localStorage.getItem('sv_best_sec_v1')) || 0));
      if (secNow >= 30 && !box.querySelector('#svRecapSecDelta')) {
        const sChip = document.createElement('div');
        sChip.id = 'svRecapSecDelta';
        sChip.style.cssText = 'display:inline-flex;align-items:center;gap:5px;margin:4px 0 2px 6px;padding:3px 9px;border-radius:999px;background:rgba(167,139,250,0.14);border:1px solid rgba(167,139,250,0.42);color:#ddd6fe;font:700 11px/1.3 system-ui,-apple-system,sans-serif;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere;';
        if (bestSecPrev <= 0 || secNow >= bestSecPrev) {
          sChip.textContent = `⏱ 存活时长新高 · ${Math.floor(secNow / 60)}m${String(secNow % 60).padStart(2, '0')}s`;
        } else {
          const gapS = bestSecPrev - secNow;
          sChip.textContent = `⏱ 距最长存活差 ${gapS >= 60 ? (Math.floor(gapS / 60) + '分' + (gapS % 60) + '秒') : (gapS + '秒')}`;
        }
        const anchorNode = box.querySelector('#svRecapKpmDelta') || box.querySelector('#svRecapDpsDelta') || box.querySelector('.sv-recap-title');
        if (anchorNode && anchorNode.parentNode === box) anchorNode.insertAdjacentElement('afterend', sChip);
        else box.insertBefore(sChip, box.firstChild);
      }
    } catch (_) {}
    try {
      const gCnt = Math.max(0, Number(graze && graze.totalGrazes) || 0);
      const gAct = Math.max(0, Number(graze && graze.totalActivations) || 0);
      if (gCnt > 0 && !box.querySelector('#svRecapGrazePeak')) {
        const gChip = document.createElement('div');
        gChip.id = 'svRecapGrazePeak';
        gChip.style.cssText = 'display:inline-flex;align-items:center;gap:6px;margin:3px 0 2px;padding:3px 9px;border-radius:999px;background:rgba(34,211,238,0.14);border:1px solid rgba(34,211,238,0.45);color:#a5f3fc;font:700 11px/1.3 system-ui,-apple-system,sans-serif;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere;';
        gChip.textContent = `💨 极限擦弹 ${gCnt} 次 · 触发超载 ${gAct} 次`;
        const dpsNode = box.querySelector('#svRecapDpsDelta') || box.querySelector('.sv-recap-title');
        if (dpsNode && dpsNode.parentNode === box) dpsNode.insertAdjacentElement('afterend', gChip);
        else box.insertBefore(gChip, box.firstChild);
      }
    } catch (_) {}
    // M356-C2: Micro-Achievement Next-Run Goal & 1-Line Tailored Build Diagnosis (never touches vaultGears)
    try {
      const ACH_KEY = 'sv_micro_ach_v1';
      let achStore = {};
      try { achStore = JSON.parse(localStorage.getItem(ACH_KEY) || '{}') || {}; } catch (_) { achStore = {}; }
      const rSec = Math.max(0, Math.round(Number(st && st.time) || 0));
      const rKills = Number(st && st.kills) || 0;
      const rCombos = Array.isArray(st && st.activeCombos) ? st.activeCombos.length : 0;
      const rKpm = rSec >= 15 ? Math.round((rKills / (rSec / 60))) : 0;
      const rBossDef = Boolean(st && st.bossDefeated);
      const rGraze = window.__svGraze && typeof window.__svGraze.getStats === 'function' ? window.__svGraze.getStats() : { totalGrazes: 0, totalActivations: 0 };
      const gTotal = Number(rGraze && rGraze.totalGrazes) || 0;
      const gOd = Number(rGraze && rGraze.totalActivations) || 0;
      const MICRO_ACHS = [
        { id: 'kill_300', name: '初露锋芒', desc: '单局击杀 300', val: rKills, target: 300 },
        { id: 'graze_15', name: '擦弹舞者', desc: '单局擦弹 15 次', val: gTotal, target: 15 },
        { id: 'od_2', name: '超载觉醒', desc: '单局触发超载 2 次', val: gOd, target: 2 },
        { id: 'evo_2', name: '双星融合', desc: '单局激活 2 件超武', val: rCombos, target: 2 },
        { id: 'kill_1000', name: '千人斩', desc: '单局击杀 1000', val: rKills, target: 1000 },
        { id: 'surv_600', name: '十分钟幸存者', desc: '存活 600 秒', val: rSec, target: 600 },
        { id: 'boss_1', name: '斩首行动', desc: '击败 1 名 Boss', val: rBossDef ? 1 : 0, target: 1 },
        { id: 'kpm_120', name: '无双收割', desc: '单局 KPM 达 120', val: rKpm, target: 120 }
      ];
      let newlyUnlocked = null;
      for (const a of MICRO_ACHS) {
        const prevBest = Number(achStore[a.id] && achStore[a.id].best) || 0;
        const bestNow = Math.max(prevBest, a.val);
        const doneNow = bestNow >= a.target || Boolean(achStore[a.id] && achStore[a.id].done);
        if (doneNow && !(achStore[a.id] && achStore[a.id].done) && !newlyUnlocked) newlyUnlocked = a;
        achStore[a.id] = { best: bestNow, done: doneNow };
      }
      try { localStorage.setItem(ACH_KEY, JSON.stringify(achStore)); } catch (_) {}
      // Pick closest incomplete micro-achievement
      let nextGoal = null;
      let bestRatio = -1;
      for (const a of MICRO_ACHS) {
        const rec = achStore[a.id] || { best: 0, done: false };
        if (rec.done) continue;
        const ratio = Math.min(0.99, (rec.best || 0) / a.target);
        if (ratio > bestRatio) {
          bestRatio = ratio;
          nextGoal = { ...a, best: rec.best || 0, pct: Math.round(ratio * 100) };
        }
      }
      // 1-line data-driven build diagnosis
      let diagText = '💡 诊断：稳步推进构筑，升级优先凑齐带 ★可融合 的双核超武。';
      if (rCombos === 0 && rSec >= 120) {
        diagText = '💡 诊断：本局尚未合成超武，升级优先拿带 ★可融合 词条可质变清屏。';
      } else if (gTotal < 3 && rSec >= 90) {
        diagText = '💡 诊断：擦弹充能偏少，贴近弹幕边缘走位蓄满超载可获爆发清场。';
      } else if (rCombos >= 2) {
        diagText = '💡 诊断：多超武成型节奏极佳，下局可挑战更高难度或叠加诅咒冲分。';
      } else if (rSec < 90) {
        diagText = '💡 诊断：前期优先点出范围清杂武器并善用冲刺，快速跨过首轮怪潮。';
      }
      let metaBox = box.querySelector('#svRecapMetaGoalBox');
      if (!metaBox) {
        metaBox = document.createElement('div');
        metaBox.id = 'svRecapMetaGoalBox';
        metaBox.style.cssText = 'grid-column:1 / -1;width:100%;margin:6px 0 4px;padding:6px 9px;border-radius:9px;background:rgba(15,23,48,0.82);border:1px solid rgba(250,204,21,0.34);color:#e2e8f0;font:600 11px/1.38 system-ui,-apple-system,sans-serif;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere;';
        const actionsRow = box.querySelector('.sv-recap-actions') || box.querySelector('#svCopyRecapBtn')?.parentElement;
        if (actionsRow && actionsRow.parentNode === box) box.insertBefore(metaBox, actionsRow);
        else box.appendChild(metaBox);
      }
      const goalLine = newlyUnlocked
        ? `<div style="color:#fde047;font-weight:700;">🏅 新解锁微成就：${newlyUnlocked.name}（${newlyUnlocked.desc}）</div>`
        : (nextGoal
          ? `<div style="color:#fde047;font-weight:700;">🎯 下局冲刺：${nextGoal.name} · ${nextGoal.desc} (${nextGoal.best}/${nextGoal.target})</div>`
          : `<div style="color:#6ef3c5;font-weight:700;">👑 全部 8 项进阶微成就已达成！</div>`);
      const doneAchs = MICRO_ACHS.filter((a) => Boolean(achStore[a.id] && achStore[a.id].done));
      const doneCnt = doneAchs.length;
      const totalCnt = MICRO_ACHS.length;
      const achPct = Math.round((doneCnt / Math.max(1, totalCnt)) * 100);
      const badgeStr = doneAchs.slice(0, 4).map((a) => `<span style="padding:1px 5px;border-radius:999px;background:rgba(250,204,21,0.16);border:1px solid rgba(250,204,21,0.45);color:#fef08a;font-size:10px;">🏅${a.name}</span>`).join(' ');
      const progressBarHtml = `<div id="svRecapAchProgress" style="margin-top:4px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><span style="color:#cbd5e1;font-size:10.5px;">成就总览 <b>${doneCnt}/${totalCnt}</b></span><span style="flex:1;min-width:60px;height:6px;border-radius:999px;background:rgba(148,163,184,0.22);overflow:hidden;"><span style="display:block;height:100%;width:${achPct}%;background:linear-gradient(90deg,#38bdf8,#facc15);border-radius:999px;"></span></span>${badgeStr}</div>`;
      let earlyHookHtml = '';
      if (!st?.bossDefeated && rSec < 180) {
        const gapSec = Math.max(5, 180 - Math.round(rSec));
        earlyHookHtml = `<div id="svEarlyDefeatHook" style="margin-top:5px;padding:5px 7px;border-radius:8px;background:rgba(16,185,129,0.12);border:1px solid rgba(52,211,153,0.42);display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;"><span style="color:#a7f3d0;font-size:10.5px;">🔥 仅差 <b>${gapSec}秒</b> 突破 3 分钟首波考验！</span><button type="button" id="svRecapStarterSwitchBtn" style="min-height:32px;padding:4px 9px;border-radius:8px;border:1px solid rgba(110,243,197,0.65);background:rgba(16,185,129,0.24);color:#ecfdf5;font:700 11px/1.2 system-ui,sans-serif;cursor:pointer;white-space:nowrap;">⚡ 换用新手稳过流派</button></div>`;
      }
      let pbStripHtml = '';
      try {
        const curKillsN = Number(st && st.kills) || 0;
        const curSecN = Math.round(rSec);
        const runPbKey = `${curSecN}_${curKillsN}_${st && st.stage ? st.stage : 1}`;
        if (!window.__svLastRunPbSnap || window.__svLastRunPbSnap.key !== runPbKey) {
          const prevSec0 = Number(localStorage.getItem('sv_pb_sec_v1') || 0);
          const prevKills0 = Number(localStorage.getItem('sv_pb_kills_v1') || 0);
          window.__svLastRunPbSnap = { key: runPbKey, dSec: curSecN - prevSec0, dKills: curKillsN - prevKills0 };
          if (curSecN > prevSec0) localStorage.setItem('sv_pb_sec_v1', String(curSecN));
          if (curKillsN > prevKills0) localStorage.setItem('sv_pb_kills_v1', String(curKillsN));
        }
        const dSec = window.__svLastRunPbSnap.dSec;
        const dKills = window.__svLastRunPbSnap.dKills;
        const secPill = dSec >= 0 ? `<span style="color:#6ef3c5;">⏱ 存活 +${dSec}s 新纪录</span>` : `<span style="color:#94a3b8;">⏱ 距纪录 ${dSec}s</span>`;
        const killPill = dKills >= 0 ? `<span style="color:#fde047;">⚔ 击杀 +${dKills} 新纪录</span>` : `<span style="color:#94a3b8;">⚔ 距纪录 ${dKills}</span>`;
        pbStripHtml = `<div id="svRecapPbDeltaStrip" style="margin-top:4px;display:flex;flex-wrap:wrap;gap:6px 10px;font-size:10.5px;border-top:1px dashed rgba(148,163,184,0.22);padding-top:4px;">${secPill}${killPill}</div>`;
      } catch (_) {}
      let dailyHtml = '';
      try {
        const dKey = new Date().toISOString().slice(0, 10);
        const dailyPool = [
          { id: 'd_kill', title: '单局击杀 300 怪', cur: Number(st && st.kills) || 0, target: 300 },
          { id: 'd_surv', title: '存活突破 5 分钟', cur: Math.round(rSec), target: 300 },
          { id: 'd_graze', title: '单局触发 2 次擦弹超载', cur: Number(gOd) || 0, target: 2 },
          { id: 'd_combo', title: '合成 1 把超武融合', cur: Number(rCombos) || 0, target: 1 },
        ];
        const dayIdx = dKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % dailyPool.length;
        const dc = dailyPool[dayIdx];
        let dStore = {};
        try { dStore = JSON.parse(localStorage.getItem('sv_daily_challenge_v1') || '{}') || {}; } catch (_) {}
        const doneToday = Boolean(dStore[dKey]) || dc.cur >= dc.target;
        if (doneToday && !dStore[dKey]) {
          dStore[dKey] = true;
          localStorage.setItem('sv_daily_challenge_v1', JSON.stringify(dStore));
        }
        const totalDays = Object.keys(dStore).filter((k) => dStore[k]).length;
        const statusTxt = doneToday ? `<b style="color:#6ef3c5;">✓ 今日已达成</b>` : `<span style="color:#fde68a;">(${Math.min(dc.target, dc.cur)}/${dc.target})</span>`;
        dailyHtml = `<div id="svRecapDailyChallenge" style="margin-top:4px;padding:4px 7px;border-radius:7px;background:rgba(56,189,248,0.1);border:1px solid rgba(56,189,248,0.34);color:#e0f2fe;font-size:10.5px;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;"><span>📅 今日悬赏：${dc.title} ${statusTxt}</span><span style="color:#7dd3fc;">累计 ${totalDays} 天</span></div>`;
      } catch (_) {}
      let streakHtml = '';
      try {
        const sKey = new Date().toISOString().slice(0, 10);
        let stData = { lastDay: '', streak: 0, totalRuns: 0, countedRunKey: '' };
        try { stData = Object.assign(stData, JSON.parse(localStorage.getItem('sv_streak_v1') || '{}') || {}); } catch (_) {}
        const runTag = `${Math.round(rSec)}_${Number(st && st.kills) || 0}_${sKey}`;
        if (stData.countedRunKey !== runTag) {
          stData.totalRuns = (Number(stData.totalRuns) || 0) + 1;
          stData.countedRunKey = runTag;
          if (stData.lastDay !== sKey) {
            const prevD = stData.lastDay ? new Date(stData.lastDay + 'T00:00:00Z').getTime() : 0;
            const curD = new Date(sKey + 'T00:00:00Z').getTime();
            const diffDays = prevD ? Math.round((curD - prevD) / 86400000) : 0;
            stData.streak = diffDays === 1 ? (Number(stData.streak) || 0) + 1 : 1;
            stData.lastDay = sKey;
          }
          localStorage.setItem('sv_streak_v1', JSON.stringify(stData));
        }
        const sDays = Math.max(1, Number(stData.streak) || 1);
        const tRuns = Math.max(1, Number(stData.totalRuns) || 1);
        const tierLabel = tRuns >= 25 ? '👑 百战老兵' : (tRuns >= 10 ? '🏅 进阶猎手' : (tRuns >= 3 ? '⚡ 稳健新锐' : '🌱 初阵启航'));
        streakHtml = `<div id="svRecapStreakBadge" style="margin-top:4px;padding:3px 7px;border-radius:7px;background:rgba(249,115,22,0.1);border:1px solid rgba(251,146,60,0.34);color:#ffedd5;font-size:10.5px;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;"><span>🔥 连续出战 <b>${sDays}</b> 天 · 累计 <b>${tRuns}</b> 局</span><span style="color:#fdba74;font-weight:700;">${tierLabel}</span></div>`;
      } catch (_) {}
      let metaNextHtml = '';
      try {
        const gEarned = Math.max(0, Math.round(Number(st && (st.goldEarned || st.runGold || st.gold)) || 0));
        const nextTip = gEarned >= 120
          ? `本局入账 +${gEarned} 金币，建议前往配装/黑市强化核心属性`
          : (rCombos === 0
            ? '下局优先凑齐 1 组超武融合，可大幅提升中局割草与金币收益'
            : '构筑表现稳健，可尝试提升难度或开启诅咒冲刺更高掉落倍率');
        metaNextHtml = `<div id="svRecapMetaNextStep" style="margin-top:4px;padding:3px 7px;border-radius:7px;background:rgba(168,85,247,0.12);border:1px solid rgba(192,132,252,0.34);color:#f3e8ff;font-size:10.5px;">🔧 局外建议：${nextTip}</div>`;
      } catch (_) {}
      let weeklyHtml = '';
      try {
        const nowW = new Date();
        const wStart = new Date(Date.UTC(nowW.getUTCFullYear(), 0, 1));
        const weekId = `${nowW.getUTCFullYear()}-W${Math.ceil((((nowW - wStart) / 86400000) + wStart.getUTCDay() + 1) / 7)}`;
        let wkData = { week: weekId, kills: 0, countedKey: '' };
        try {
          const parsedW = JSON.parse(localStorage.getItem('sv_weekly_kill_v1') || '{}') || {};
          if (parsedW.week === weekId) wkData = Object.assign(wkData, parsedW);
        } catch (_) {}
        const wRunKey = `${Math.round(rSec)}_${Number(st && st.kills) || 0}_${weekId}`;
        if (wkData.countedKey !== wRunKey) {
          wkData.kills = (Number(wkData.kills) || 0) + (Number(st && st.kills) || 0);
          wkData.countedKey = wRunKey;
          localStorage.setItem('sv_weekly_kill_v1', JSON.stringify(wkData));
        }
        const wkK = Number(wkData.kills) || 0;
        const wkNext = wkK >= 8000 ? 8000 : (wkK >= 3000 ? 8000 : (wkK >= 1000 ? 3000 : 1000));
        const wkTier = wkK >= 8000 ? '👑 星耀超载' : (wkK >= 3000 ? '🥇 黄金主宰' : (wkK >= 1000 ? '🥈 白银收割' : '🥉 青铜猎手'));
        const wkPct = Math.min(100, Math.round((wkK / wkNext) * 100));
        weeklyHtml = `<div id="svRecapWeeklyRankBar" style="margin-top:4px;padding:3px 7px;border-radius:7px;background:rgba(14,165,233,0.09);border:1px solid rgba(56,189,248,0.3);color:#e0f2fe;font-size:10.5px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><span>🏆 本周段位 <b style="color:#fde047;">${wkTier}</b></span><span style="flex:1;min-width:50px;height:5px;border-radius:999px;background:rgba(148,163,184,0.22);overflow:hidden;"><span style="display:block;height:100%;width:${wkPct}%;background:linear-gradient(90deg,#38bdf8,#facc15);border-radius:999px;"></span></span><span style="color:#7dd3fc;">${wkK}/${wkNext}</span></div>`;
      } catch (_) {}
      // M389-C1: Single-Run Highlight Title Medal + Career First-Unlock Record (isolated key sv_career_titles_v1, zero vaultGears touch)
      let titleHtml = '';
      try {
        const tKills = Number(st && st.kills) || 0;
        const tCombos = Array.isArray(st && st.activeCombos) ? st.activeCombos.length : 0;
        const gInfo = (window.__svGraze && typeof window.__svGraze.getStats === 'function') ? window.__svGraze.getStats() : { totalGrazes: 0 };
        const tGraze = Number(gInfo && gInfo.totalGrazes) || 0;
        let titleKey = 'vanguard', titleName = '🛡️ 稳健先锋', titleColor = '#93c5fd';
        if (tCombos >= 2) { titleKey = 'evo_master'; titleName = '👑 超武大师'; titleColor = '#fde047'; }
        else if (tGraze >= 15) { titleKey = 'graze_dancer'; titleName = '💨 擦弹舞者'; titleColor = '#67e8f9'; }
        else if (tKills >= 300) { titleKey = 'horde_reaper'; titleName = '⚡ 割草狂魔'; titleColor = '#fb923c'; }
        const careerMap = JSON.parse(localStorage.getItem('sv_career_titles_v1') || '{}');
        const isFirst = !careerMap[titleKey];
        if (isFirst) {
          careerMap[titleKey] = Date.now();
          localStorage.setItem('sv_career_titles_v1', JSON.stringify(careerMap));
        }
        const unlockedCnt = Math.min(4, Object.keys(careerMap).length);
        const codexPct = Math.round((unlockedCnt / 4) * 100);
        const codexDefs = [
          { k: 'vanguard', n: '🛡️ 稳健先锋' },
          { k: 'horde_reaper', n: '⚡ 割草狂魔' },
          { k: 'graze_dancer', n: '💨 擦弹舞者' },
          { k: 'evo_master', n: '👑 超武大师' },
        ];
        const nextMissing = codexDefs.find(d => !careerMap[d.k]);
        const nextHint = nextMissing ? `下个：${nextMissing.n}` : '✨全称号达成';
        const firstTag = isFirst ? ' <span style="padding:0 4px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.65);color:#fef08a;font-size:9.5px;">✨生涯首达</span>' : '';
        titleHtml = `<div id="svRecapHighlightTitleRow" style="margin-top:4px;padding:4px 7px;border-radius:7px;background:rgba(99,102,241,0.12);border:1px solid rgba(129,140,248,0.35);color:#e0e7ff;font-size:10.5px;display:flex;flex-direction:column;gap:4px;box-sizing:border-box;max-width:100%;"><div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;"><span>🏅 本局高光 <b style="color:${titleColor};">${titleName}</b>${firstTag}</span><span style="color:#a5b4fc;white-space:nowrap;">图鉴 ${unlockedCnt}/4</span></div><div id="svRecapCareerTitleBar" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:10px;color:#c7d2fe;"><span style="flex:1;min-width:64px;height:5px;border-radius:999px;background:rgba(148,163,184,0.24);overflow:hidden;"><span style="display:block;height:100%;width:${codexPct}%;background:linear-gradient(90deg,#818cf8,#facc15);border-radius:999px;transition:width .25s ease;"></span></span><span style="color:#fde68a;white-space:nowrap;">${nextHint}</span></div></div>`;
      } catch (_) {}
      // M392-C1: Next-Run Recommended Build Card + One-Click Primary Weapon Pref (sessionStorage only, zero vaultGears touch)
      let nextBuildRecHtml = '';
      let recWeaponName = '特斯拉雷塔';
      try {
        const rCombos = Array.isArray(st && st.activeCombos) ? st.activeCombos.length : 0;
        const rSec = Math.max(1, Number(st && st.time) || 1);
        const rKpm = ((Number(st && st.kills) || 0) / rSec) * 60;
        const _enRec = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        let recLabel = '特斯拉雷塔', recDesc = 'AOE连锁清屏 · 易合成超武', recTags = '🏷电弧·范围';
        if (rCombos === 0) {
          recWeaponName = '特斯拉雷塔';
          recLabel = _enRec ? 'Tesla Coil' : '特斯拉雷塔';
          recDesc = _enRec ? 'Steady AOE clear · Fast first fusion' : 'AOE清屏稳健 · 冲刺首把超武';
          recTags = _enRec ? '🏷Arc·AOE' : '🏷电弧·范围';
        } else if (rKpm < 90) {
          recWeaponName = '棱镜折射激光';
          recLabel = _enRec ? 'Prism Laser' : '棱镜折射激光';
          recDesc = _enRec ? 'High-speed chain beam · Boost KPM' : '高速折射连锁 · 拉升割草效率';
          recTags = _enRec ? '🏷Beam·Chain' : '🏷光束·连锁';
        } else {
          recWeaponName = '电磁狙击枪';
          recLabel = _enRec ? 'Rail Sniper' : '电磁狙击枪';
          recDesc = _enRec ? 'High-burst pierce · Melt enraged Boss' : '高伤单体破甲 · 速杀狂暴Boss';
          recTags = _enRec ? '🏷Pierce·Boss' : '🏷穿透·破甲';
        }
        const curPref = sessionStorage.getItem('sv_replay_weapon_pref') || '';
        const isPicked = curPref === recWeaponName;
        const lblNext = _enRec ? 'Next Build' : '下局推荐';
        const lblPick = _enRec ? (isPicked ? '✓ Preset On' : 'One-Tap Preset') : (isPicked ? '✓ 已预选' : '一键预选');
        nextBuildRecHtml = `<div id="svRecapNextBuildRecRow" class="sv-recap-nextbuild-row"><span>🧭 ${lblNext} <b style="color:#6ee7b7;">${recLabel}</b> <span id="svRecapNextBuildTags" style="padding:0 5px;border-radius:999px;background:rgba(56,189,248,0.16);border:1px solid rgba(56,189,248,0.45);color:#7dd3fc;font-size:9.5px;white-space:nowrap;">${recTags}</span> · <span style="color:#a7f3d0;">${recDesc}</span></span><button id="svRecapPrefPickBtn" class="sv-recap-pref-btn" type="button">${lblPick}</button></div>`;
      } catch (_) {}
      const _enDet = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
      metaBox.innerHTML = `${goalLine}<div style="color:#bae6fd;margin-top:2px;">${diagText}</div>${progressBarHtml}${nextBuildRecHtml}${metaGoalHtml}<details id="svRecapMoreDetails" style="margin-top:5px;"><summary style="cursor:pointer;font-size:11px;color:#94a3b8;user-select:none;">${_enDet ? '▸ Run Stats & Challenges' : '▸ 展开战绩与挑战明细'}</summary>${pbStripHtml}<div id="svRecapMetaBadgesGrid" class="sv-recap-meta-badges-grid">${dailyHtml}${streakHtml}${weeklyHtml}${titleHtml}</div>${metaNextHtml}${earlyHookHtml}</details>`;
      const prefBtn = metaBox.querySelector('#svRecapPrefPickBtn');
      if (prefBtn) {
        prefBtn.addEventListener('click', function () {
          try { sessionStorage.setItem('sv_replay_weapon_pref', recWeaponName); sessionStorage.setItem('sv_replay_weapon_pref_src', 'rec'); } catch (_) {}
          const _enNow = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
          prefBtn.textContent = _enNow ? '✓ Preset On' : '✓ 已预选';
        });
      }
      const swBtn = metaBox.querySelector('#svRecapStarterSwitchBtn');
      if (swBtn) {
        swBtn.addEventListener('click', function () {
          try { sessionStorage.setItem('sv_replay_weapon_pref', '特斯拉雷塔'); sessionStorage.setItem('sv_replay_weapon_pref_src', 'starter'); } catch (_) {}
          const restartBtn = _prGetEl('btnRestartOver');
          if (restartBtn) restartBtn.click();
          else if (typeof startGame === 'function') startGame(false);
        });
      }
    } catch (_) {}
    const copyBtn = box.querySelector('#svCopyRecapBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        const text = buildSummaryText();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(() => {});
        }
        copyBtn.textContent = (window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en') ? '✓ Copied Summary' : '✓ 已复制战报摘要';
        setTimeout(() => {
          copyBtn.textContent = (window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en') ? '📋 Copy Summary' : '📋 复制战报摘要';
        }, 1800);
      });
    }
    const metaJumpBtn = box.querySelector('#svRecapMetaJumpBtn');
    if (metaJumpBtn && !metaJumpBtn._svMetaBound) {
      metaJumpBtn._svMetaBound = true;
      metaJumpBtn.addEventListener('click', function () {
        try {
          const ov = _getOverOverlay();
          if (ov) ov.classList.remove('show');
          const nativeMetaBtn = _prGetEl('btnMeta');
          if (nativeMetaBtn) nativeMetaBtn.click();
          else { const mOv = _prGetEl('metaOverlay'); if (mOv) mOv.classList.add('show'); }
        } catch (_) {}
      });
    }
    const metaBtn = box.querySelector('#svRecapMetaBtn');
    if (metaBtn && !metaBtn._svMetaBound) {
      metaBtn._svMetaBound = true;
      metaBtn.addEventListener('click', function () {
        try {
          const ov = _getOverOverlay();
          if (ov) ov.classList.remove('show');
          const nativeMetaBtn = _prGetEl('btnMeta');
          if (nativeMetaBtn) nativeMetaBtn.click();
          else {
            const mOv = _prGetEl('metaOverlay');
            if (mOv) mOv.classList.add('show');
          }
        } catch (_) {}
      });
    }
    const replayBtn = box.querySelector('#svRecapReplayBtn');
    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        try {
          sessionStorage.setItem('sv_replay_weapon_pref', mvpName); sessionStorage.setItem('sv_replay_weapon_pref_src', 'mvp');
          const diffKey = st && (st.selectedDiffId || st.diffId || st.diff || st.difficulty);
          if (diffKey) sessionStorage.setItem('sv_replay_diff_pref', String(diffKey));
        } catch (_) {}
        const restartBtn = _prGetEl('btnRestartOver');
        if (restartBtn) restartBtn.click();
        else if (typeof startGame === 'function') startGame(false);
      });
    }
  }

  watchRecapOverlay('overOverlay', function (el) { if (el.classList.contains('show')) renderRecap(); });

  // M410-C1: Landscape (max-height:460px) single-line compact #svPauseRunStats so buttons never get pushed down
  try {
    _svCss('@media (max-height:460px){#svPauseRunStats{flex-wrap:nowrap!important;overflow-x:auto!important;white-space:nowrap!important;justify-content:flex-start!important;padding:3px 8px!important;margin:4px 0!important;font-size:10.5px!important;gap:6px 8px!important;scrollbar-width:none;}}');
  } catch (_) {}

  function renderPauseStats() {
    const pov = _prGetEl('pauseOverlay');
    if (!pov || !pov.classList.contains('show')) return;
    const panel = pov.querySelector('.panel') || pov.firstElementChild;
    if (!panel) return;
    const st = getState();
    const sec = Math.max(0, Math.round(Number(st && st.time) || 0));
    const mm = Math.floor(sec / 60);
    const ss = String(sec % 60).padStart(2, '0');
    const kills = Number(st && st.kills) || 0;
    const wObj = st && st.player && st.player.weapons ? st.player.weapons : {};
    const wCnt = Array.isArray(wObj) ? wObj.length : Object.keys(wObj).length;
    const combos = Array.isArray(st && st.activeCombos) ? st.activeCombos.length : 0;
    let strip = document.getElementById('svPauseRunStats');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'svPauseRunStats';
      strip.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:center;gap:6px 10px;margin:8px 0 6px;padding:6px 10px;border-radius:9px;background:rgba(15,23,48,0.82);border:1px solid rgba(125,211,252,0.3);color:#cbd5e1;font:700 11.5px/1.35 system-ui,-apple-system,sans-serif;max-width:100%;box-sizing:border-box;';
      const buildBox = _prGetEl('pauseBuildPanel');
      if (buildBox && buildBox.parentNode === panel) panel.insertBefore(strip, buildBox);
      else panel.appendChild(strip);
    }
    const gStat = window.__svGraze && typeof window.__svGraze.getStats === 'function' ? window.__svGraze.getStats() : { totalGrazes: 0, totalActivations: 0, charge: 0 };
    const gChargePct = Math.min(100, Math.max(0, Math.round(Number(gStat.charge) || 0)));
    const gChargeHtml = (gChargePct >= 50 && !(Number(gStat.overdriveLeft) > 0)) ? `<span id="svPauseGrazeCharge" style="color:#a5f3fc;">⚡ 蓄能 <b>${gChargePct}%</b></span>` : '';
    const gHtml = ((gStat.totalActivations > 0) ? `<span>💨 超载 <b style="color:#a5f3fc">${gStat.totalActivations}</b></span>` : ((gStat.totalGrazes > 0) ? `<span>💨 擦弹 <b style="color:#a5f3fc">${gStat.totalGrazes}</b></span>` : '')) + gChargeHtml;
    let evoGapHtml = '';
    try {
      const wList = Array.isArray(wObj) ? wObj : Object.values(wObj);
      let minGap = 99;
      for (const w of wList) {
        const lv = Number(w && (w.lv || w.level)) || 0;
        if (lv > 0 && lv < 8 && !w.evolved && !w.fused) {
          const g = 8 - lv;
          if (g < minGap) minGap = g;
        }
      }
      if (minGap > 0 && minGap <= 2) {
        evoGapHtml = `<span id="svPauseEvoGap" style="color:#fef08a;">✨ 距超武差 <b>${minGap}</b> 级</span>`;
      }
    } catch (_) {}
    let fusionLinkHtml = '';
    try {
      if (combos > 0) {
        fusionLinkHtml = `<span id="svPauseFusionLinkChip" style="color:#fef08a;padding:0 6px;border-radius:999px;background:rgba(250,204,21,0.16);border:1px solid rgba(250,204,21,0.45);">⚡超武联动 ×${combos}</span>`;
      } else {
        const ownedSetP = new Set(Array.isArray(wObj) ? wObj.map(x => x && x.id).filter(Boolean) : Object.keys(wObj || {}));
        const cbListP = (typeof GAME_DATA !== 'undefined' && Array.isArray(GAME_DATA.COMBOS)) ? GAME_DATA.COMBOS : [];
        let bestHitP = 0, bestReqP = 2;
        for (let ci = 0; ci < cbListP.length; ci++) {
          const cb = cbListP[ci];
          const reqs = Array.isArray(cb && cb.req) ? cb.req : (Array.isArray(cb && cb.weapons) ? cb.weapons : [cb && cb.w1, cb && cb.w2].filter(Boolean));
          if (!reqs.length) continue;
          let h = 0;
          for (let ri = 0; ri < reqs.length; ri++) { if (ownedSetP.has(reqs[ri])) h++; }
          if (h > bestHitP) { bestHitP = h; bestReqP = reqs.length; }
        }
        fusionLinkHtml = `<span id="svPauseFusionLinkChip" style="color:#e9d5ff;padding:0 6px;border-radius:999px;background:rgba(168,85,247,0.16);border:1px solid rgba(192,132,252,0.45);">🔗融合进度 ${bestHitP}/${bestReqP}</span>`;
      }
    } catch (_) {}
    let pauseSetHtml = '';
    try {
      const gearsP = (st && st.player && st.player.equippedGears) || (st && st.equippedGears) || {};
      const gValsP = Array.isArray(gearsP) ? gearsP : Object.values(gearsP || {});
      const sCntP = {};
      for (let gi = 0; gi < gValsP.length; gi++) {
        const g = gValsP[gi];
        const sid = g && (g.setId || g.set);
        if (sid) sCntP[sid] = (sCntP[sid] || 0) + 1;
      }
      const setCounts = Object.values(sCntP);
      const actSetsP = setCounts.filter((c) => c >= 2).length;
      const nearGapP = setCounts.some((c) => c === 1 || c === 3 || c === 5);
      const gapTagP = nearGapP ? ' · <b style="color:#fef08a;">差1件共鸣</b>' : '';
      pauseSetHtml = `<span id="svPauseSetCountChip" style="color:#e9d5ff;padding:0 6px;border-radius:999px;background:rgba(168,85,247,0.16);border:1px solid ${nearGapP ? 'rgba(250,204,21,0.65)' : 'rgba(192,132,252,0.45)'};">🧩套装 ×${actSetsP}${gapTagP}</span>`;
    } catch (_) {}
    let pauseTagDistHtml = '';
    try {
      const wEntriesP = Array.isArray(wObj) ? wObj.map((w, idx) => [w && (w.id || w.key || String(idx)), w]) : Object.entries(wObj || {});
      const gdWeapons = (typeof GAME_DATA !== 'undefined' && GAME_DATA.WEAPONS) ? GAME_DATA.WEAPONS : {};
      const tagMapP = {};
      for (let wi = 0; wi < wEntriesP.length; wi++) {
        const wid = wEntriesP[wi][0];
        const w = wEntriesP[wi][1];
        if (!w || w.mergedInto) continue;
        const wDef = (w && Array.isArray(w.tags) && w.tags.length) ? w : (wid && gdWeapons[wid] ? gdWeapons[wid] : (w.id && gdWeapons[w.id] ? gdWeapons[w.id] : null));
        const tags = (wDef && Array.isArray(wDef.tags)) ? wDef.tags : [];
        for (let ti = 0; ti < tags.length; ti++) {
          const tg = tags[ti];
          if (tg) tagMapP[tg] = (tagMapP[tg] || 0) + 1;
        }
      }
      const topTagsP = Object.entries(tagMapP).sort((a, b) => b[1] - a[1]).slice(0, 2);
      if (topTagsP.length > 0) {
        const tagTxtP = topTagsP.map(([k, v]) => `${k}×${v}`).join('·');
        pauseTagDistHtml = `<span id="svPauseTagDistChip" style="color:#bae6fd;padding:0 6px;border-radius:999px;background:rgba(14,165,233,0.16);border:1px solid rgba(56,189,248,0.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:140px;">🏷${tagTxtP}</span>`;
      }
    } catch (_) {}
        // M480-C2: Read-only Essence count pill in pause stats strip (never mutates vaultGears)
    let pauseEssenceHtml = '';
    try {
      const essN = Number((st && st.player && st.player.essenceCount) || 0);
      if (essN > 0) {
        pauseEssenceHtml = `<span id="svPauseEssenceChip" style="color:#e9d5ff;padding:0 6px;border-radius:999px;background:rgba(168,85,247,0.18);border:1px solid rgba(192,132,252,0.5);white-space:nowrap;">💎晶核×${essN}</span>`;
      }
    } catch (_) {}
        // M485-C2: Read-only Relic count chip in pause stats strip (never mutates vaultGears)
    let pauseRelicHtml = '';
    try {
      const rObjP = st && st.player && st.player.relics;
      const relN = (rObjP && typeof rObjP === 'object') ? Object.keys(rObjP).filter((k) => Boolean(rObjP[k])).length : 0;
      if (relN > 0) {
        pauseRelicHtml = `<span id="svPauseRelicChip" style="color:#fef08a;padding:0 6px;border-radius:999px;background:rgba(245,158,11,0.18);border:1px solid rgba(251,191,36,0.5);white-space:nowrap;">🏛圣物×${relN}</span>`;
      }
    } catch (_) {}
    // M494-C2: Read-only Stage & kill-rate pace chip in pause stats strip (never mutates state or vaultGears)
    let pauseKpmHtml = '';
    try {
      const secP = Number((st && st.time) || 0);
      const stgP = Math.max(1, Number((st && st.stage) || 1));
      if (secP >= 15 && kills > 0) {
        const kpmP = Math.round((kills * 60) / secP);
        pauseKpmHtml = `<span id="svPauseKpmChip" style="color:#a7f3d0;padding:0 6px;border-radius:999px;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.48);white-space:nowrap;">🔥S${stgP}·${kpmP}/分</span>`;
      }
    } catch (_) {}
    // M503-C2: Read-only dash cooldown mobility chip in pause stats strip (never mutates state or vaultGears)
    let pauseDashHtml = '';
    try {
      const dCdP = Number((st && st.player && st.player.stats && st.player.stats.dashCd) || 0);
      if (dCdP > 0) {
        pauseDashHtml = `<span id="svPauseDashCdChip" style="color:#bae6fd;padding:0 6px;border-radius:999px;background:rgba(56,189,248,0.16);border:1px solid rgba(56,189,248,0.48);white-space:nowrap;">💨冲刺${dCdP.toFixed(1)}s</span>`;
      }
    } catch (_) {}
    // M509-C2: Read-only critRate & moveSpeed combat micro-chip in pause stats strip (never mutates state or vaultGears)
    let pauseCritSpdHtml = '';
    try {
      const pSt = st && st.player && st.player.stats;
      if (pSt) {
        const _crRawP = Number(pSt.critRate || 0); const crP = Math.round(_crRawP > 1 ? _crRawP : _crRawP * 100);
        const msP = Math.round(Number(pSt.moveSpeed || 0));
        if (crP > 0 || msP > 0) {
          pauseCritSpdHtml = `<span id="svPauseCritSpeedChip" style="color:#fde68a;padding:0 6px;border-radius:999px;background:rgba(245,158,11,0.14);border:1px solid rgba(251,191,36,0.45);white-space:nowrap;">🎯暴${crP}%·👟${msP}</span>`;
        }
      }
    } catch (_) {}
    // M515-C2: Read-only pause defense chip (damageReduction% / dodge%, never mutates state or vaultGears)
    let pauseDefHtml = '';
    try {
      const pStD = st && st.player && st.player.stats;
      if (pStD) {
        const drP = Math.round(Number(pStD.damageReduction || 0) * 100);
        const dgP = Math.round(Number(pStD.dodge || 0));
        if (drP > 0 || dgP > 0) {
          pauseDefHtml = `<span id="svPauseDefenseChip" style="color:#a5f3fc;padding:0 6px;border-radius:999px;background:rgba(6,182,212,0.14);border:1px solid rgba(34,211,238,0.45);white-space:nowrap;">🛡减${drP}%/闪${dgP}%</span>`;
        }
      }
    } catch (_) {}
    // M728 [红队·减法]: Collapse 10 secondary pause telemetry chips into <details id="svPauseMoreStats"> for clean 360x800 pause view
    const _pauseExtraHtml = `${gHtml}${fusionLinkHtml}${pauseSetHtml}${pauseTagDistHtml}${pauseEssenceHtml}${pauseRelicHtml}${pauseKpmHtml}${pauseDashHtml}${pauseCritSpdHtml}${pauseDefHtml}`;
    const _pauseDetailsHtml = _pauseExtraHtml
      ? `<details id="svPauseMoreStats" style="width:100%;margin-top:2px;"><summary style="cursor:pointer;font-size:11px;color:#94a3b8;list-style:none;user-select:none;text-align:center;">▸ 展开局内属性明细</summary><div style="display:flex;flex-wrap:wrap;justify-content:center;gap:5px 8px;margin-top:5px;">${_pauseExtraHtml}</div></details>`
      : '';
    strip.innerHTML = `<span>⏱ ${mm}:${ss}</span><span>⚔ 击杀 <b style="color:#fde047">${kills}</b></span><span>🔫 武器 <b style="color:#7dd3fc">${wCnt}/6</b></span><span>⚡ 超武 <b style="color:#6ef3c5">${combos}</b></span>${evoGapHtml}${_pauseDetailsHtml}`;
    const resumeBtn = document.getElementById('btnResume');
    if (resumeBtn && resumeBtn.parentElement) resumeBtn.parentElement.classList.add('sv-pause-sticky-actions');
  }
  watchRecapOverlay('pauseOverlay', function (el) { if (el.classList.contains('show')) renderPauseStats(); });

  // M531: Inject compact Boss Avg TTK badge into recap badge row on render
  try {
    const _origRenderRecapM531 = renderRecap;
    renderRecap = function () {
      const res = _origRenderRecapM531.apply(this, arguments);
      try {
        const host = _prGetEl('svRecapBadges') || _prGetEl('svPostRunRecap');
        if (host && !document.getElementById('svRecapBossTtkChip')) {
          const arr = Array.isArray(window.__svBossTtkSamples) ? window.__svBossTtkSamples : [];
          const avg = arr.length ? (arr.reduce(function (a, b) { return a + (Number(b) || 0); }, 0) / arr.length).toFixed(1) : null;
          const chip = document.createElement('span');
          chip.id = 'svRecapBossTtkChip';
          chip.style.cssText = 'display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(251,191,36,0.14);border:1px solid rgba(251,191,36,0.45);color:#fde68a;white-space:nowrap;margin:2px 4px 2px 0;';
          chip.textContent = avg ? ('⚔ Boss均耗时 ' + avg + 's') : '⚔ Boss首战待破';
          host.appendChild(chip);
        }
        // R373 [红队·减法]: Deduplicated #svRecapCopyBtn (kept single #svCopyRecapBtn); still mount Next Archetype CTA
        if (host) {
          try { if (window.__svPostRunRecap && window.__svPostRunRecap.ensureNextArchetypeBtn) window.__svPostRunRecap.ensureNextArchetypeBtn(host, ''); } catch (_) {}
        }
      } catch (_) {}
      return res;
    };
  } catch (_) {}

  window.__svPostRunRecap = { ready: true, copyRecapSummary: true, copySummaryDiffComboReady: true, recapBestRefReady: true, replaySelectedDiffReady: true, recapBestOdRefReady: true, recapBestSecRefReady: true, recapBestDpsRefReady: true, summaryPeakDpsReady: true, recapFinalLvBadgeReady: true, summaryFinalLvReady: true, recapMilestoneCountReady: true, recapTopWeaponShareReady: true, copySummarySharePctReady: true, recapFusedCountPillReady: true, recapNewRecordCountReady: true, copySummaryRecordTagReady: true, recapFunnelBadgeReady: true, recapFusionCountTagReady: true, copySummaryFunnelTagReady: true, recapUnifiedFunnelBadgeReady: true, recapRefSubtleChipReady: true, recapGrazeCountReady: true, recapPhaseBadgeReady: true, recapEvoHonorBadgeReady: true, recapShareInviteSuffixReady: true, recapClearCrownBannerReady: true, recapHighKpmTagReady: true, recapBossSlayerBadgeReady: true, recapTenMinSurvivorBadgeReady: true, recapHighDiffBattleBadgeReady: true, recapThreeKSlayerTagReady: true, recapIronwallClearBadgeReady: true, recapDualFusionClearBadgeReady: true, recapAgileClearBadgeReady: true, recapFiveKSlayerBadgeReady: true, recapTripleFusionClearBadgeReady: true, recapGrazeKingClearBadgeReady: true, recapHeaderFlexWrapGuardReady: true, recapEightKPeerlessBadgeReady: true, recapAutoIdleClearBadgeReady: true, recapBuildGradeStarReady: true, recapPortraitNoClipReady: true, recapPanelMountCleanReady: true, recapNextRunTipReady: true, summaryBuildGradeReady: true, recapTopTwoBarReady: true, summaryTopTwoShareReady: true, pauseRunStatsReady: true, pauseStickyActionsReady: true, recapDpsDeltaReady: true, recapGrazePeakReady: true, summaryDpsDeltaReady: true, pauseGrazeStatReady: true, pauseEvoGapReady: true, recapTop2BadgeReady: true, pauseGrazeChargeReady: true, recapKpmDeltaReady: true, summaryKpmDeltaReady: true, recapSecDeltaReady: true, summarySecDeltaReady: true, recapGradeAttrReady: true, recapNewRecordsAttrReady: true, recapClearStatusAttrReady: true, recapMvpLvAttrReady: true, recapKpmAttrReady: true, recapComboCountAttrReady: true, microAchNextGoalReady: true, buildDiagnosisReady: true, microAchProgressBarReady: true, earlyDefeatHookReady: true, pbDeltaStripReady: true, pbDoubleRenderGuardReady: true, dailyChallengeTrackerReady: true, dailyStreakBadgeReady: true, recapMetaFullWidthLandscapeReady: true, recapMetaNextStepReady: true, weeklyKillRankReady: true, highlightTitleAndCareerReady: true, recapLandscapeTwoColBadgesReady: true, nextBuildRecPrefReady: true, nextBuildPrefBtnCleanReady: true, pauseMobileTouchTargetReady: true, careerTitleProgressBarReady: true, pauseStatsLandscapeSingleLineReady: true, nextBuildTagComparisonReady: true, summaryCareerTitleCodexReady: true, recapCodexProgressPillReady: true, recapCodexDistinctLabelReady: true, recapStickyActionsMobileReady: true, pauseAllTouch40Ready: true, recapPeakStreakPillReady: true, pauseFusionLinkBadgeReady: true, recapVaultSafePillReady: true, recapAutoIdleSafeMinPillReady: true, pauseSetCountChipReady: true, recapTopFusionVaultDeltaReady: true, pauseSetGapHighlightReady: true, recapBest30sDpsPillReady: true, summaryBest30sVaultReady: true, recapGrazeOdHighlightReady: true, pauseWeaponTagDistReady: true, pauseWeaponTagActiveFilterReady: true, pauseEssenceChipReady: true, pauseRelicCountChipReady: true, pauseKpmChipReady: true, recapLootHarvestBadgeReady: true, pauseDashCdChipReady: true, pauseCritSpeedChipReady: true, pauseDefenseChipReady: true, recapSurvivalSaveBadgeReady: true, recapBossTtkReady: true, recapCopySummaryReady: true,
    getAvgBossTtkSec: function () {
      try {
        const arr = Array.isArray(window.__svBossTtkSamples) ? window.__svBossTtkSamples : [];
        if (!arr.length) return null;
        const sum = arr.reduce(function (a, b) { return a + (Number(b) || 0); }, 0);
        return Number((sum / arr.length).toFixed(1));
      } catch (_) { return null; }
    }, recapBestGrazeChainPillReady: true,
    recapNextArchetypeReady: true,
    getRecommendedNextArchetype: function (curId) {
      const pool = [
        { id: 'rail_sniper', label: '电磁狙击流', labelEn: 'Railgun Sniper', desc: '高穿透远程清屏' },
        { id: 'plasma_orbit', label: '星环护体流', labelEn: 'Plasma Orbit', desc: '近身环绕割草' },
        { id: 'aegis_hammer', label: '雷盾反击流', labelEn: 'Aegis Counter', desc: '硬抗弹幕反杀' },
        { id: 'pulse_repeater', label: '脉冲速射流', labelEn: 'Pulse Repeater', desc: '高射速均衡开荒' }
      ];
      for (let i = 0; i < pool.length; i++) {
        if (pool[i].id !== curId) return pool[i];
      }
      return pool[0];
    },
    ensureNextArchetypeBtn: function (container, curWeaponId) {
      try {
        const host = container || _prGetEl('svCopyRecapBtn')?.parentElement || _prGetEl('svPostRunRecap');
        if (!host) return false;
        let btn = document.getElementById('svRecapNextArchetypeBtn');
        const rec = this.getRecommendedNextArchetype(curWeaponId || '');
        if (!btn) {
          btn = document.createElement('button');
          btn.id = 'svRecapNextArchetypeBtn';
          btn.type = 'button';
          btn.style.cssText = 'min-height:44px;min-width:44px;padding:8px 14px;border-radius:10px;border:1px solid rgba(110,243,197,0.65);background:rgba(16,185,129,0.18);color:#a7f3d0;font-size:12.5px;font-weight:700;cursor:pointer;';
          btn.addEventListener('click', function () {
            try {
              localStorage.setItem('sv_recommended_next_archetype', rec.id);
              const restartBtn = document.getElementById('btnRestart') || document.getElementById('btnRestartFromPause');
              if (restartBtn) restartBtn.click();
            } catch (_) {}
          });
          host.appendChild(btn);
        }
        const _enNx = !!(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        btn.textContent = _enNx ? ('🚀 Next Run: ' + (rec.labelEn || rec.id)) : ('🚀 下局试玩：' + rec.label);
        btn.dataset.labelZh = '🚀 下局试玩：' + rec.label;
        btn.dataset.labelEn = '🚀 Next Run: ' + (rec.labelEn || rec.id);
        btn.dataset.archetype = rec.id;
        return true;
      } catch (_) { return false; }
    }, getMicroAchievements: function () { try { return JSON.parse(localStorage.getItem('sv_micro_ach_v1') || '{}'); } catch (_) { return {}; } }, recapCodexReadOnlyBadgeReady: true,
    renderRecapCodexBadge: function (container) {
      try {
        const host = container || _prGetEl('svCopyRecapBtn')?.parentElement || _prGetEl('svPostRunRecap');
        const meta = _readMetaSafePr();
        const vaultCnt = Array.isArray(meta.vaultGears) ? meta.vaultGears.length : 0;
        const unlockedCnt = Array.isArray(meta.unlockedWeapons) ? meta.unlockedWeapons.length : (Array.isArray(meta.codex) ? meta.codex.length : 0);
        if (!host) return { rendered: false, readOnly: true, vaultCnt: vaultCnt, unlockedCnt: unlockedCnt };
        let badge = document.getElementById('svRecapCodexBadge');
        if (!badge) {
          badge = document.createElement('button');
          badge.id = 'svRecapCodexBadge';
          badge.type = 'button';
          badge.style.cssText = 'min-height:44px;min-width:44px;padding:6px 12px;border-radius:10px;border:1px solid rgba(147,197,253,0.55);background:rgba(30,58,138,0.28);color:#dbeafe;font:700 12px/1.25 system-ui,sans-serif;white-space:nowrap;cursor:pointer;';
          badge.addEventListener('click', function () {
            try {
              const archBtn = _prGetEl('btnOpenArchive');
              if (archBtn) archBtn.click();
            } catch (_) {}
          });
          host.appendChild(badge);
        }
        const _enCx = !!(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        badge.textContent = _enCx ? ('📖 Codex ' + unlockedCnt + ' · 🛡 Vault ' + vaultCnt) : ('📖 图鉴 ' + unlockedCnt + ' · 🛡 仓库 ' + vaultCnt + ' 件');
        badge.dataset.readOnly = '1';
        return { rendered: true, readOnly: true, vaultCnt: vaultCnt, unlockedCnt: unlockedCnt };
      } catch (_) { return { rendered: false, readOnly: true, vaultCnt: 0, unlockedCnt: 0 }; }
    },
    recapNewVaultGearBadgeReady: true,
    renderRecapNewVaultGearBadge: function (newGears) {
      try {
        const panel = document.querySelector('#overOverlay .panel') || _prGetEl('svPostRunRecap');
        const list = Array.isArray(newGears) ? newGears : [];
        const meta = _readMetaSafePr();
        const vaultTotal = Array.isArray(meta.vaultGears) ? meta.vaultGears.length : 0;
        const added = list.length;
        if (!panel) return { rendered: false, readOnly: true, added: added, vaultTotal: vaultTotal };
        let badge = document.getElementById('svRecapNewVaultBadge');
        if (!badge) {
          badge = document.createElement('div');
          badge.id = 'svRecapNewVaultBadge';
          badge.setAttribute('data-readonly', 'true');
          badge.style.cssText = 'margin:6px 0 4px;padding:6px 10px;border-radius:8px;background:rgba(6,78,59,0.36);border:1px solid rgba(52,211,153,0.62);color:#a7f3d0;font:700 11.5px/1.35 system-ui,sans-serif;max-width:100%;box-sizing:border-box;';
          const head = panel.querySelector('.panel-head');
          if (head && head.nextSibling) panel.insertBefore(badge, head.nextSibling);
          else panel.appendChild(badge);
        }
        badge.textContent = added > 0
          ? ('🛡 本局新增入库神装 ' + added + ' 件 · 仓库共藏 ' + vaultTotal + ' 件')
          : ('🛡 仓库共藏神装 ' + vaultTotal + ' 件');
        return { rendered: true, readOnly: true, added: added, vaultTotal: vaultTotal };
      } catch (_) { return { rendered: false, readOnly: true, added: 0, vaultTotal: 0 }; }
    },
    recapReplayReady: true, recapCombosListReady: true, bestKpmBadgeReady: true, bestGrazeOdBadgeReady: true, bestSecBadgeReady: true, bestDpsBadgeReady: true, replayDiffSyncReady: true, summaryTotalDmgReady: true, recapDiffBadgeReady: true, bestKillsBadgeReady: true, mvpWeaponBadge: true, mvpWeaponLocalized: true, summaryHasMvp: true, landscapeCompact: true, buildSummaryText, render: renderRecap };
  try {
    watchRecapOverlay('overOverlay', function () {
      if (window.__svPostRunRecap && window.__svPostRunRecap.renderRecapNewVaultGearBadge) {
        const st = window.__SV_STATE__ || window.state;
        const gained = (st && Array.isArray(st.runVaultGearsAdded)) ? st.runVaultGearsAdded : [];
        window.__svPostRunRecap.renderRecapNewVaultGearBadge(gained);
      }
    });
  } catch (_) {}

  // M599: Post-run (#overOverlay) read-only DPS champion weapon & active set highlight summary row
  try {
    window.__svPostRunRecap = window.__svPostRunRecap || {};
    window.__svPostRunRecap.overDpsChampionStripReady = true;
    window.__svPostRunRecap.renderOverDpsChampionStrip = function (mockData) {
      try {
        const ov = _getOverOverlay();
        const panel = ov ? (ov.querySelector('.panel') || ov.firstElementChild) : null;
        if (!panel) return { rendered: false, readOnly: true };
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const gdWep = (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.WEAPONS) ? GAME_DATA.WEAPONS : {};
        let topName = '主武器';
        let topShare = 0;
        let activeSets = 0;
        if (mockData && mockData.topName) {
          topName = String(mockData.topName);
          topShare = Math.max(0, Math.min(100, Math.round(Number(mockData.topShare || 0))));
          activeSets = Math.max(0, Math.round(Number(mockData.activeSets || 0)));
        } else {
          const dmgMap = st.dmgBySource || (st.player && st.player.dmgBySource) || null;
          if (dmgMap && typeof dmgMap === 'object') {
            let total = 0, bestVal = 0, bestKey = '';
            Object.entries(dmgMap).forEach(function (kv) {
              const v = Number(kv[1] || 0);
              if (v > 0) {
                total += v;
                if (v > bestVal) { bestVal = v; bestKey = kv[0]; }
              }
            });
            if (bestKey) {
              topName = (gdWep[bestKey] && gdWep[bestKey].name) ? gdWep[bestKey].name : bestKey;
              topShare = total > 0 ? Math.round((bestVal / total) * 100) : 0;
            }
          } else if (st.player && st.player.weapons && typeof st.player.weapons === 'object') {
            const entries = Object.entries(st.player.weapons);
            if (entries.length) {
              entries.sort(function (a, b) { return Number((b[1] && b[1].lv) || 1) - Number((a[1] && a[1].lv) || 1); });
              const wid = entries[0][0];
              topName = (gdWep[wid] && gdWep[wid].name) ? gdWep[wid].name : wid;
            }
          }
          const eq = (st.player && st.player.equip && typeof st.player.equip === 'object') ? st.player.equip : {};
          const setCounts = {};
          Object.values(eq).forEach(function (g) {
            if (g && g.set) setCounts[g.set] = (setCounts[g.set] || 0) + 1;
          });
          Object.values(setCounts).forEach(function (cnt) { if (cnt >= 2) activeSets++; });
        }
        let row = document.getElementById('svOverDpsChampionStrip');
        if (!row) {
          row = document.createElement('div');
          row.id = 'svOverDpsChampionStrip';
          row.setAttribute('data-readonly', 'true');
          row.style.cssText = 'margin:6px 0 8px;padding:6px 10px;border-radius:10px;background:linear-gradient(90deg,rgba(251,191,36,0.16),rgba(56,189,248,0.12));border:1px solid rgba(251,191,36,0.48);color:#fef3c7;font:700 12px/1.35 system-ui,sans-serif;white-space:normal;overflow-wrap:anywhere;max-width:100%;box-sizing:border-box;text-align:left;';
          const head = panel.querySelector('.panel-head, h2, h3');
          if (head && head.nextSibling) panel.insertBefore(row, head.nextSibling);
          else panel.insertBefore(row, panel.firstChild);
        }
        const shareStr = topShare > 0 ? ('（占比 ' + topShare + '%）') : '';
        const setStr = activeSets > 0 ? (' · 激活 ' + activeSets + ' 套套装羁绊') : ' · 建议下局优先凑齐 2 件套装';
        row.textContent = '🏆 本局输出冠军：' + topName + shareStr + setStr;
        return { rendered: true, readOnly: true, topName: topName, topShare: topShare, activeSets: activeSets };
      } catch (_) { return { rendered: false, readOnly: true }; }
    };
    watchRecapOverlay('overOverlay', function () {
      if (window.__svPostRunRecap && window.__svPostRunRecap.renderOverDpsChampionStrip) {
        window.__svPostRunRecap.renderOverDpsChampionStrip();
      }
    });
  } catch (_) {}

  // M650 [红队·减法]: Consolidate 3 stacked #overOverlay strips (M619/M630/M639) into 1 compact 2-row card
  try {
    window.__svPostRunRecap = window.__svPostRunRecap || {};
    window.__svPostRunRecap.overCompactSummaryReady = true;
    window.__svPostRunRecap.overHighlightsStripReady = true;
    window.__svPostRunRecap.overEfficiencyStripReady = true;
    window.__svPostRunRecap.overPeakPowerStripReady = true;
    function renderOverCompactSummary() {
      try {
        const ov = _getOverOverlay();
        if (!ov) return { rendered: false, readOnly: true };
        const panel = ov.querySelector('.panel') || ov;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const _gMod = (window.__svGraze && typeof window.__svGraze.getStats === 'function')
          ? window.__svGraze
          : ((window.__svGrazeOverdrive && typeof window.__svGrazeOverdrive.getStats === 'function') ? window.__svGrazeOverdrive : null);
        const graze = _gMod ? _gMod.getStats() : { bestGrazeChain: 0 };
        const bestChain = Number(graze.bestGrazeChain || 0);
        const bossKills = Number((st.stats && st.stats.bossKills) || st.bossKills || 0);
        const sec = Math.max(0, Math.round(Number(st.time || st.elapsed || 0)));
        const kills = Math.max(0, Math.round(Number(st.kills || (st.stats && st.stats.kills) || 0)));
        const kpm = sec >= 10 ? Math.round((kills * 60) / sec) : kills;
        const peakDps = Math.max(0, Math.round(Number(st.peakDps || (st.stats && st.stats.peakDps) || (window.__svDpsPeak || 0))));
        const rawW = (st.player && st.player.weapons) ? st.player.weapons : {};
        const wList = Array.isArray(rawW) ? rawW.filter(Boolean)
          : (typeof rawW === 'object' ? Object.keys(rawW).map(function (k) { return rawW[k]; }).filter(function (w) { return w && typeof w === 'object'; }) : []);
        let maxLv = 1;
        wList.forEach(function (w) { const lv = Number(w.lv || w.level || 1); if (lv > maxLv) maxLv = lv; });
        let card = document.getElementById('svOverCompactSummary');
        if (!card) {
          card = document.createElement('div');
          card.id = 'svOverCompactSummary';
          card.setAttribute('data-readonly', 'true');
          card.style.cssText = 'margin:4px 0 8px;padding:6px 10px;border-radius:10px;background:rgba(15,23,42,0.82);border:1px solid rgba(148,163,184,0.35);color:#e2e8f0;font:600 11.5px/1.45 system-ui,sans-serif;max-width:100%;box-sizing:border-box;text-align:left;';
          const anchor = document.getElementById('svOverDpsChampionStrip') || panel.querySelector('.panel-head, h2, h3');
          if (anchor && anchor.parentNode === panel) anchor.insertAdjacentElement('afterend', card);
          else panel.insertBefore(card, panel.firstChild);
        }
        card.textContent =
          '⏱ ' + Math.floor(sec / 60) + 'm' + String(sec % 60).padStart(2, '0') + 's · 💥 ' + kpm + '怪/分 · 🔥 峰值 ' + peakDps + '/s\n' +
          '⚡ 擦弹 ' + bestChain + '连 · 👑 首领 ' + bossKills + ' · ⚔ 最高 Lv.' + maxLv;
        card.style.whiteSpace = 'pre-line';
        return { rendered: true, readOnly: true, consolidated: true, bestChain: bestChain, bossKills: bossKills, sec: sec, kills: kills, kpm: kpm, peakDps: peakDps, maxWeaponLv: maxLv };
      } catch (_) { return { rendered: false, readOnly: true }; }
    }
    window.__svPostRunRecap.renderOverCompactSummary = renderOverCompactSummary;
    window.__svPostRunRecap.renderOverHighlightsStrip = renderOverCompactSummary;
    window.__svPostRunRecap.renderOverEfficiencyStrip = renderOverCompactSummary;
    window.__svPostRunRecap.renderOverPeakPowerStrip = renderOverCompactSummary;
    watchRecapOverlay('overOverlay', function (el) {
      if (el.classList.contains('show')) renderOverCompactSummary();
    });
  } catch (_) {}

  // R352 [蓝队·加法] BP-R352-2: Next Meta Milestone Gap Preview in #overOverlay & #metaOverlay (zero timers, zero start-screen bloat)
  try {
    function computeNextMetaMilestone() {
      const st = (typeof state !== 'undefined' && state) ? state : window.state;
      const gd = (typeof GAME_DATA !== 'undefined' && GAME_DATA) ? GAME_DATA : window.GAME_DATA;
      if (!st || !st.meta || !gd || !Array.isArray(gd.META_UPGRADES)) return null;
      const shards = Math.max(0, Math.floor(Number(st.meta.shards) || 0));
      const lvMap = (st.meta.lv && typeof st.meta.lv === 'object') ? st.meta.lv : {};
      let best = null;
      for (let i = 0; i < gd.META_UPGRADES.length; i++) {
        const u = gd.META_UPGRADES[i];
        if (!u || !u.id) continue;
        const lv = Math.max(0, Math.floor(Number(lvMap[u.id]) || 0));
        const maxLv = Number(u.max) || 1;
        if (lv >= maxLv) continue;
        let cost = 0;
        if (typeof getMetaUpgradeCost === 'function') {
          cost = Math.max(1, Math.floor(Number(getMetaUpgradeCost(u, lv)) || 0));
        } else {
          cost = Math.max(1, Math.floor((Number(u.baseCost) || 20) * Math.pow(Number(u.costScale) || 1.35, lv)));
        }
        const gap = Math.max(0, cost - shards);
        if (!best || gap < best.gap || (gap === best.gap && cost < best.cost)) {
          best = { id: u.id, name: String(u.name || u.id), lv: lv, nextLv: lv + 1, cost: cost, shards: shards, gap: gap };
        }
      }
      return best;
    }
    function renderNextMetaMilestoneIn(overlayId, anchorSelector) {
      try {
        const ov = document.getElementById(overlayId);
        if (!ov || !ov.classList.contains('show')) return null;
        const info = computeNextMetaMilestone();
        if (!info) return null;
        const barId = overlayId === 'metaOverlay' ? 'svMetaMilestoneBar' : 'svOverMilestoneBar';
        let bar = document.getElementById(barId);
        if (!bar) {
          bar = document.createElement('div');
          bar.id = barId;
          bar.style.cssText = 'margin:6px 0 8px;padding:6px 11px;border-radius:10px;background:rgba(20,16,46,0.88);border:1px solid rgba(196,149,255,0.42);color:#e9d5ff;font:600 12px/1.4 system-ui,sans-serif;max-width:100%;box-sizing:border-box;word-break:break-word;text-align:left;';
          const anchor = ov.querySelector(anchorSelector);
          if (anchor && anchor.parentNode) anchor.insertAdjacentElement('beforebegin', bar);
          else {
            const panel = ov.querySelector('.panel') || ov;
            panel.appendChild(bar);
          }
        }
        const _isEnMs = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        if (info.gap === 0) {
          bar.style.borderColor = 'rgba(110,243,197,0.62)';
          bar.style.color = '#a7f3d0';
          bar.textContent = _isEnMs
            ? ('🧬 Gene Lab Upgrade Ready: ' + info.name + ' Lv.' + info.lv + '→' + info.nextLv + ' (Cost ◆' + info.cost + ' · Have ◆' + info.shards + ')')
            : ('🧬 基因库可立即升级：「' + info.name + '」Lv.' + info.lv + '→' + info.nextLv + '（消耗 ◆' + info.cost + ' · 当前 ◆' + info.shards + '）');
        } else {
          bar.style.borderColor = 'rgba(196,149,255,0.42)';
          bar.style.color = '#e9d5ff';
          bar.textContent = _isEnMs
            ? ('🎯 Next Meta Goal: ' + info.name + ' Lv.' + info.lv + '→' + info.nextLv + ' — ◆' + info.gap + ' Shards needed (' + info.shards + '/' + info.cost + ')')
            : ('🎯 下一局外目标：「' + info.name + '」Lv.' + info.lv + '→' + info.nextLv + '，还差 ◆' + info.gap + ' 基因碎片（' + info.shards + '/' + info.cost + '）');
        }
        return info;
      } catch (_) { return null; }
    }
    window.SurvivorModules = window.SurvivorModules || {};
    window.SurvivorModules.postrunRecap = window.SurvivorModules.postrunRecap || {};
    window.SurvivorModules.postrunRecap.renderNextMetaMilestone = function () {
      return {
        over: renderNextMetaMilestoneIn('overOverlay', '#overBody'),
        meta: renderNextMetaMilestoneIn('metaOverlay', '#metaGrid')
      };
    };
    // R354 BP-R354-1 [红队·减法]: Route overOverlay/metaOverlay watch through shared window.__svObserveDom (-2 MO)
    ['overOverlay', 'metaOverlay'].forEach(function (oid) {
      const el = document.getElementById(oid);
      if (!el || typeof window.__svObserveDom !== 'function') return;
      window.__svObserveDom(el, { attributes: true, attributeFilter: ['class'] }, function () {
        if (el.classList.contains('show')) {
          renderNextMetaMilestoneIn(oid, oid === 'metaOverlay' ? '#metaGrid' : '#overBody');
        }
      });
    });
  } catch (_) {}
})();
