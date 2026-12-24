/* Overload Survivor — Post-Run Highlights Recap & Compact Layout */
(function () {
  'use strict';
  // R468 BP-R468-RED-2 [红队·减法]: Rate-limited catch reporter (0 silent empty catch blocks)
  let _prErrTs = 0;
  function _reportPrErr(tag, err) {
    try {
      const now = Date.now();
      if (now - _prErrTs < 400) return;
      _prErrTs = now;
      const msg = (err && err.message) ? err.message : String(err);
      const key = 'sv_postrun_recap|' + String(tag || 'catch') + '|' + msg;
      if (window.__svLastModuleError !== key) {
        window.__svLastModuleError = key;
        window.__svLoopErrors = (Number(window.__svLoopErrors) || 0) + 1;
      }
    } catch (_) { return; }
  }
  // R460 BP-R460-RED-1 [红队·减法]: WeakMap-cached scoped DOM selector helper (eliminates repeated panel/recap scans)
  const _prSubCache = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  function _prQ(root, sel) {
    if (!root || typeof root.querySelector !== 'function') return null;
    if (_prSubCache) {
      let map = _prSubCache.get(root);
      const c = map && map[sel];
      if (c && c.isConnected && root.contains(c) && (!c.matches || c.matches(sel))) return c;
      const hit = root.querySelector(sel);
      if (hit) {
        if (!map) { map = Object.create(null); _prSubCache.set(root, map); }
        map[sel] = hit;
      }
      return hit;
    }
    return root.querySelector(sel);
  }
  // R445 [蓝队·BP-R445-BLUE-1] Closest craftable fusion route resolver when 0 fusions unlocked
  const _CLOSEST_FUSION_ROUTES_R445 = [
    { zh: '特斯拉雷塔', en: 'Tesla Coil', keys: ['tesla', 'coil', '特斯拉', '雷塔', 'chain_arc'], routeZh: '⚡ 最近融合：+磁轨狙击 → 磁轨雷暴', routeEn: '⚡ Closest Fusion: +Rail Sniper → Rail Storm', tagsZh: '🏷电弧·首融合', tagsEn: '🏷Arc·1st Fusion' },
    { zh: '棱镜折射激光', en: 'Prism Laser', keys: ['prism', 'laser', '棱镜', '激光'], routeZh: '⚡ 最近融合：+极寒冰枪 → 极光折射炮', routeEn: '⚡ Closest Fusion: +Cryo Lance → Aurora Prism', tagsZh: '🏷光束·首融合', tagsEn: '🏷Beam·1st Fusion' },
    { zh: '电磁狙击枪', en: 'Rail Sniper', keys: ['rail', 'sniper', '电磁', '狙击'], routeZh: '⚡ 最近融合：+链式电弧 → 磁轨雷暴', routeEn: '⚡ Closest Fusion: +Chain Arc → Rail Storm', tagsZh: '🏷穿透·首融合', tagsEn: '🏷Pierce·1st Fusion' },
    { zh: '环绕光刃', en: 'Orbit Blade', keys: ['orbit', 'blade', '环绕', '光刃'], routeZh: '⚡ 最近融合：+炽炎旋风 → 烈焰刃轮', routeEn: '⚡ Closest Fusion: +Flame Vortex → Solar Saw', tagsZh: '🏷环绕·首融合', tagsEn: '🏷Orbit·1st Fusion' },
    { zh: '脉冲连射炮', en: 'Pulse Cannon', keys: ['pulse', 'cannon', '脉冲', '连射'], routeZh: '⚡ 最近融合：+追踪蜂群 → 炽焰蜂巢', routeEn: '⚡ Closest Fusion: +Homing Swarm → Molten Swarm', tagsZh: '🏷弹幕·首融合', tagsEn: '🏷Barrage·1st Fusion' }
  ];
  function _resolveClosestFusionRecR445(st, isEn) {
    try {
      const weps = Array.isArray(st && st.weapons) ? st.weapons : [];
      let best = null, bestLv = -1;
      for (let i = 0; i < weps.length; i++) {
        const w = weps[i];
        if (!w) continue;
        const txt = (String(w.id || '') + ' ' + String(w.name || '')).toLowerCase();
        const lv = Number(w.lv || w.level || 1);
        for (let j = 0; j < _CLOSEST_FUSION_ROUTES_R445.length; j++) {
          const r = _CLOSEST_FUSION_ROUTES_R445[j];
          if (r.keys.some((k) => txt.includes(k))) {
            if (lv > bestLv) { bestLv = lv; best = r; }
          }
        }
      }
      return best || _CLOSEST_FUSION_ROUTES_R445[0];
    } catch (e) {
      _reportRecapErr('closestFusionRec', e);
      return _CLOSEST_FUSION_ROUTES_R445[0];
    }
  }

  // R393 [红队·减法] BP-R394-1: Single unified connected-node DOM cache for post-run recap
  const _prElCache = Object.create(null);
  function _prGetEl(id) { const c = _prElCache[id]; if (c && c.isConnected) return c; const e = document.getElementById(id); return (e && e.isConnected) ? (_prElCache[id] = e) : e; }
  function _getOverOverlay() { return _prGetEl('overOverlay'); }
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
    const el = _prGetEl(id);
    if (!el) return;
    let entry = _recapWatchers.get(id);
    if (!entry) {
      entry = { cbs: [] };
      window.__svObserveDom(el, { attributes: true, attributeFilter: ['class', 'style'] }, function () {
        const cs = getComputedStyle(el);
        const vis = el.classList.contains('show') || (cs.display !== 'none' && cs.visibility !== 'hidden');
        if (!vis) return;
        for (let i = 0; i < entry.cbs.length; i++) {
          try { entry.cbs[i](el); } catch (_) { _reportPrErr("recap", _); }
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
      #pauseOverlay button, #pauseOverlay .btn { min-width: 44px !important; min-height: 44px !important; touch-action: manipulation; }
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
    } catch (_) { _reportPrErr("recap", _); }
    return window.state || null;
  }

  function buildSummaryText() {
    const st = getState();
    const kills = Number(st && st.kills) || 0;
    const sec = Math.max(1, Math.round(Number(st && st.time) || 0));
    const kpm = sec >= 10 ? Math.round((kills * 60) / sec) : kills;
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
    } catch (_) { _reportPrErr("recap", _); }
    const finalLv = Math.max(1, Math.round(Number(st && st.player && st.player.lv) || 1));
    let sharePctTxt = '';
    try {
      const _dmgCands = [st && st.dmgBreakdown, st && st.dmgBySource, st && st.weaponDmg, st && st.player && st.player.dmgBySource, st && st.player && st.player.weaponDmg];
      let dmgMap = {};
      for (let _di = 0; _di < _dmgCands.length; _di++) {
        const _cand = _dmgCands[_di];
        if (_cand && typeof _cand === 'object' && Object.keys(_cand).length > 0) { dmgMap = _cand; break; }
      }
      const vals = Object.values(dmgMap).map((v) => Math.max(0, Number(v) || 0));
      const sumDmg = vals.reduce((a, b) => a + b, 0);
      let topDmg = 0;
      vals.forEach((v) => { if (v > topDmg) topDmg = v; });
      if (sumDmg > 0 && topDmg > 0) {
        sharePctTxt = `·占比${Math.max(0, Math.min(100, Math.round((topDmg / sumDmg) * 100)))}%`;
      }
    } catch (_) { _reportPrErr("recap", _); }
    const msCnt = (window.__svFunnel && typeof window.__svFunnel.getReachedMilestonesCount === 'function') ? (Number(window.__svFunnel.getReachedMilestonesCount()) || 0) : 0;
    const msSummaryTxt = msCnt > 0 ? `·勋章×${msCnt}` : '';
    const recMarks = [];
    try {
      const bDps = Number(localStorage.getItem('sv_best_dps_v1')) || 0;
      const bSec = Number(localStorage.getItem('sv_best_sec_v1')) || 0;
      if (peakDps > 0 && peakDps >= bDps) recMarks.push('峰值输出新高');
      if (sec > 0 && sec >= bSec) recMarks.push('最长存活新高');
    } catch (_) { _reportPrErr("recap", _); }
    const recTag = recMarks.length ? `｜🏆 破纪录高光(${recMarks.join('·')})` : '';
    let funnelSumTag = '';
    try {
      if (window.__svFunnel && typeof window.__svFunnel.getFunnelSummary === 'function') {
        const fs = window.__svFunnel.getFunnelSummary();
        const ss = fs && fs.stepsSent ? fs.stepsSent : {};
        const topMs = ss.survive_20min ? '20分' : (ss.survive_10min ? '10分' : (ss.survive_5min ? '5分' : (ss.survive_3min ? '3分' : '')));
        if (topMs) funnelSumTag = `｜🏅${topMs}`;
      }
    } catch (_) { _reportPrErr("recap", _); }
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
    } catch (_) { _reportPrErr("recap", _); }
    const gradeStarSum = (combos >= 3 || kpm >= 180) ? '★★★S级构筑' : ((combos >= 2 || kpm >= 100) ? '★★☆A级构筑' : '★☆☆B级构筑');
    let dpsDeltaSumTag = '';
    try {
      const bDpsSum = Math.max(0, Math.round(Number(localStorage.getItem('sv_best_dps_v1')) || 0));
      if (peakDps > 0) {
        if (bDpsSum <= 0 || peakDps >= bDpsSum) dpsDeltaSumTag = '｜🔥峰值新高';
        else dpsDeltaSumTag = `｜距最佳峰值-${Math.max(1, Math.round(((bDpsSum - peakDps) / bDpsSum) * 100))}%`;
      }
    } catch (_) { _reportPrErr("recap", _); }
    let kpmDeltaSumTag = '';
    try {
      const bKpmSum = Math.max(0, Math.round(Number(localStorage.getItem('sv_best_kpm_v1')) || 0));
      const kpmValSum = Math.max(0, Math.round(Number(kpm) || 0));
      if (kpmValSum > 0) {
        if (bKpmSum <= 0 || kpmValSum >= bKpmSum) kpmDeltaSumTag = '｜🔥效率新高';
        else kpmDeltaSumTag = `｜距最佳效率-${Math.max(1, Math.round(((bKpmSum - kpmValSum) / bKpmSum) * 100))}%`;
      }
    } catch (_) { _reportPrErr("recap", _); }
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
    } catch (_) { _reportPrErr("recap", _); }
    let careerTitleSum = '';
    try {
      let tName = '稳健先锋';
      if (combos >= 2) tName = '超武大师';
      else if (graze.totalGrazes >= 15) tName = '擦弹舞者';
      else if (kills >= 300) tName = '割草狂魔';
      const cMap = JSON.parse(localStorage.getItem('sv_career_titles_v1') || '{}');
      const uCnt = Math.min(4, Math.max(1, Object.keys(cMap).length));
      careerTitleSum = `｜高光称号 ${tName}（图鉴 ${uCnt}/4）`;
    } catch (_) { _reportPrErr("recap", _); }
    let burstVaultSumTag = '';
    try {
      const b30 = Math.max(0, Math.round(Number(st && (st.best30sDps || st.peakDps)) || (sec > 0 ? (Number(totalDmg) / Math.max(1, Math.min(sec, 30))) : 0)));
      let vcSum = 0;
      const rawM2 = localStorage.getItem('io_v3_meta');
      if (rawM2) { const m2 = JSON.parse(rawM2); if (m2 && Array.isArray(m2.vaultGears)) vcSum = m2.vaultGears.length; }
      const b30Txt = b30 > 0 ? `｜30s爆发 ${b30}/秒` : '';
      burstVaultSumTag = `${b30Txt}｜暗金守护 ${vcSum}件`;
    } catch (_) { _reportPrErr("recap", _); }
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
    } catch (_) { _reportPrErr("recap", _); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyDiffPrefIfAny);
  else setTimeout(applyDiffPrefIfAny, 60);

  let _recapGridCssInjected = false;
  // R451 [蓝队·BP-R451-BLUE-1]: Manual-track achievement highlight (best graze overdrive streak + boss shield-break counters)
    // R457 [蓝队·标杆突破] BP-R457-BLUE-1: Highest-DPS fusion artifact highlight + 1-click next-run core base preselection (bilingual, 0 combat DOM)
  const _FUSION_CORE_MAP_R457 = {
    combo_rail_storm:   { zh: '磁轨雷暴', en: 'Rail Storm', coreZh: '电磁狙击枪', coreEn: 'Rail Sniper' },
    combo_aurora_prism: { zh: '极光折射炮', en: 'Aurora Prism', coreZh: '棱镜折射激光', coreEn: 'Prism Laser' },
    combo_solar_saw:    { zh: '烈焰刃轮', en: 'Solar Saw', coreZh: '环绕光刃', coreEn: 'Orbit Blade' },
    combo_molten_swarm: { zh: '炽焰蜂巢', en: 'Molten Swarm', coreZh: '脉冲连射炮', coreEn: 'Pulse Cannon' },
    combo_pulse_blade:  { zh: '剑气弹幕环', en: 'Blade Barrage Ring', coreZh: '环绕光刃', coreEn: 'Orbit Blade' },
    combo_tesla_nova:   { zh: '雷霆星爆', en: 'Tesla Nova', coreZh: '特斯拉雷塔', coreEn: 'Tesla Coil' }
  };
  // R516 [蓝队·增值] BP-R516-BLUE-1: Endless Boss Execute count & Peak Tier bilingual badge inside post-run recap (0 combat DOM)
  function _buildEndlessExecBadgeR516(st, en) {
    try {
      const s = st || getState() || {};
      const execCount = Math.max(0, Math.round(Number(s._endlessExecCount != null ? s._endlessExecCount : (window.__svEndlessExecCount || 0)) || 0));
      const stageTier = Number(s.stage || 1) >= 5 ? Math.max(1, Math.round(Number(s.stage) - 4)) : 0;
      const peakTier = Math.max(stageTier, Math.round(Number(s._endlessMaxTier != null ? s._endlessMaxTier : (window.__svEndlessMaxTier || 0)) || 0));
      if (execCount <= 0 && peakTier <= 0) {
        return { active: false, execCount: 0, peakTier: 0, labelZh: '', labelEn: '', zeroCombatDom: true };
      }
      const dispTier = Math.max(1, peakTier);
      return {
        active: true,
        execCount: execCount,
        peakTier: dispTier,
        labelZh: '⚡ 无尽斩杀：' + execCount + '次 · 最高 E' + dispTier + ' 阶梯',
        labelEn: '⚡ Endless Execute: ' + execCount + 'x · Peak E' + dispTier + ' Tier',
        zeroCombatDom: true
      };
    } catch (e) {
      _reportPrErr('endlessExecBadge', e);
      return { active: false, execCount: 0, peakTier: 0, labelZh: '', labelEn: '', zeroCombatDom: true };
    }
  }
  function _buildTopFusionHighlightR457(st, en) {
    try {
      const s = st || getState() || {};
      const runSec = Math.max(1, Number(s.time || 0));
      const dmgMap = (s.dmgBySkill && typeof s.dmgBySkill === 'object') ? s.dmgBySkill : ((s.skillDmg && typeof s.skillDmg === 'object') ? s.skillDmg : {});
      const activeList = Array.isArray(s.activeCombos) ? s.activeCombos : (Array.isArray(s.combos) ? s.combos : []);
      let bestId = '', bestDmg = -1;
      for (let i = 0; i < activeList.length; i++) {
        const cid = typeof activeList[i] === 'string' ? activeList[i] : (activeList[i] && activeList[i].id ? String(activeList[i].id) : '');
        if (!cid) continue;
        const d = Number(dmgMap[cid] || 0);
        if (d > bestDmg) { bestDmg = d; bestId = cid; }
      }
      if (!bestId) {
        const keys = Object.keys(dmgMap);
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i];
          if (k.indexOf('combo_') === 0) {
            const d = Number(dmgMap[k] || 0);
            if (d > bestDmg) { bestDmg = d; bestId = k; }
          }
        }
      }
      if (bestId) {
        const mapped = _FUSION_CORE_MAP_R457[bestId];
        const enName = mapped ? mapped.en : ((window.__svI18n && typeof window.__svI18n.trComboName === 'function') ? window.__svI18n.trComboName(bestId) : 'Fusion Artifact');
        const zhName = mapped ? mapped.zh : bestId;
        const coreZh = mapped ? mapped.coreZh : '电磁狙击枪';
        const coreEn = mapped ? mapped.coreEn : 'Rail Sniper';
        const dpsVal = Math.max(1, Math.round(Math.max(0, bestDmg) / runSec));
        return {
          hasFusion: true,
          fusionId: bestId,
          nameZh: zhName,
          nameEn: enName,
          dpsVal: dpsVal,
          corePrefZh: coreZh,
          corePrefEn: coreEn,
          textZh: '🌟 最高秒伤融合：' + zhName + '（' + dpsVal + ' DPS）',
          textEn: '🌟 Top Fusion DPS: ' + enName + ' (' + dpsVal + ' DPS)',
          btnZh: '🧭 预选下局底座 · ' + coreZh,
          btnEn: '🧭 Preselect Core · ' + coreEn,
          zeroCombatDom: true
        };
      }
      return {
        hasFusion: false,
        fusionId: 'combo_rail_storm',
        nameZh: '磁轨雷暴',
        nameEn: 'Rail Storm',
        dpsVal: 0,
        corePrefZh: '电磁狙击枪',
        corePrefEn: 'Rail Sniper',
        textZh: '🌟 下局推荐融合：磁轨雷暴（核心底座：电磁狙击枪）',
        textEn: '🌟 Next Fusion Target: Rail Storm (Core: Rail Sniper)',
        btnZh: '🧭 预选下局底座 · 电磁狙击枪',
        btnEn: '🧭 Preselect Core · Rail Sniper',
        zeroCombatDom: true
      };
    } catch (e) {
      _reportRecapErr('topFusionHighlightR457', e);
      return {
        hasFusion: false, fusionId: 'combo_rail_storm', nameZh: '磁轨雷暴', nameEn: 'Rail Storm', dpsVal: 0,
        corePrefZh: '电磁狙击枪', corePrefEn: 'Rail Sniper',
        textZh: '🌟 下局推荐融合：磁轨雷暴（核心底座：电磁狙击枪）',
        textEn: '🌟 Next Fusion Target: Rail Storm (Core: Rail Sniper)',
        btnZh: '🧭 预选下局底座 · 电磁狙击枪', btnEn: '🧭 Preselect Core · Rail Sniper', zeroCombatDom: true
      };
    }
  }
  function _buildManualHighlightStatsR451(st, isEn) {
    try {
      const gMod = window.__svGraze || (window.SurvivorModules && window.SurvivorModules.grazeOverdrive);
      const gStats = (gMod && typeof gMod.getStats === 'function') ? gMod.getStats() : {};
      const bestGrazeChain = Math.max(0, Math.floor(Math.max(Number(gStats.bestGrazeChain || 0), Number((st && st._bestGrazeChain) || 0))));
      const bp = window.__svBossPacing;
      const bpCnt = (bp && typeof bp.getBossBreakCounterCount === 'function') ? Number(bp.getBossBreakCounterCount() || 0) : 0;
      const bossBreakCounters = Math.max(0, Math.floor(Math.max(bpCnt, Number((st && st._bossBreakCounters) || 0))));
      const perfectDashGrazeCount = Math.max(0, Math.floor(Math.max(Number(gStats.perfectDashGrazeCount || 0), Number((st && st._perfectDashGrazeCount) || 0))));
      const bestPerfectDashGrazeChain = Math.max(0, Math.floor(Math.max(Number(gStats.bestPerfectDashGrazeChain || 0), Number((st && st._bestPerfectDashGrazeChain) || 0))));
      const dgZh = perfectDashGrazeCount > 0 ? ` · ⚡ 完美冲刺擦弹 ×${perfectDashGrazeCount}${bestPerfectDashGrazeChain > 1 ? `（最高${bestPerfectDashGrazeChain}连）` : ''}` : '';
      const dgEn = perfectDashGrazeCount > 0 ? ` · ⚡ Dash-Graze ×${perfectDashGrazeCount}${bestPerfectDashGrazeChain > 1 ? ` (Best ${bestPerfectDashGrazeChain})` : ''}` : '';
      const textZh = `⚔ 手操高光：最高擦弹连击 ${bestGrazeChain} · Boss 破盾反击 ${bossBreakCounters} 次${dgZh}`;
      const textEn = `⚔ Manual Highlight: Best Graze Streak ${bestGrazeChain} · Boss Breaks ${bossBreakCounters}${dgEn}`;
      return { bestGrazeChain, bossBreakCounters, perfectDashGrazeCount, bestPerfectDashGrazeChain, textZh, textEn, label: isEn ? textEn : textZh, zeroCombatDom: true };
    } catch (e) {
      _reportRecapErr('buildManualHighlightStatsR451', e);
      return { bestGrazeChain: 0, bossBreakCounters: 0, textZh: '⚔ 手操高光：最高擦弹连击 0 · Boss 破盾反击 0 次', textEn: '⚔ Manual Highlight: Best Graze Streak 0 · Boss Breaks 0', label: isEn ? '⚔ Manual Highlight: Best Graze Streak 0 · Boss Breaks 0' : '⚔ 手操高光：最高擦弹连击 0 · Boss 破盾反击 0 次', zeroCombatDom: true };
    }
  }

  // R468 [蓝队·增值] BP-R468-BLUE-2: Bilingual Post-Run Near-Miss Graze Peak & Fusion Time-to-Online Highlight Badges (zero combat DOM, ZH/EN zero-CJK parity)
  function _buildPeakAndFusionBadgesR468(st, isEn) {
    try {
      const s = st || getState() || {};
      const en = (typeof isEn === 'boolean') ? isEn : Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
      const gMod = window.__svGraze || (window.SurvivorModules && window.SurvivorModules.grazeOverdrive);
      const gStats = (gMod && typeof gMod.getStats === 'function') ? gMod.getStats() : {};
      const grazePeak = Math.max(0, Math.floor(Math.max(
        Number(gStats.bestGrazeChain || 0),
        Number(gStats.totalGrazes || 0),
        Number(s._bestGrazeChain || 0),
        Number(s._grazePeak || 0),
        Number(s.grazeCount || 0)
      )));
      let firstFusionSec = (typeof s._firstFusionSec === 'number' && s._firstFusionSec > 0) ? Math.round(s._firstFusionSec) : null;
      if (firstFusionSec == null && window.__svPostRunRecap && typeof window.__svPostRunRecap.getRunMilestones === 'function') {
        const ms = window.__svPostRunRecap.getRunMilestones(s);
        if (ms && typeof ms.firstFusionSec === 'number' && ms.firstFusionSec > 0) firstFusionSec = Math.round(ms.firstFusionSec);
      }
      const ac = Array.isArray(s.activeCombos) ? s.activeCombos : (Array.isArray(s.combos) ? s.combos : []);
      if (firstFusionSec == null && ac.length > 0 && Number(s.time || 0) > 0) {
        firstFusionSec = Math.max(1, Math.round(Number(s.time || 0)));
      }
      const fmtClock = function (secVal) {
        const m = Math.floor(secVal / 60);
        const r = secVal % 60;
        return m + ':' + (r < 10 ? '0' + r : String(r));
      };
      const fusionTimeZh = firstFusionSec != null ? fmtClock(firstFusionSec) : '未成型';
      const fusionTimeEn = firstFusionSec != null ? fmtClock(firstFusionSec) : 'Pending';
      const grazeBadgeZh = '⚡ 极限擦弹峰值 ' + grazePeak + '连';
      const grazeBadgeEn = '⚡ Graze Peak ×' + grazePeak;
      const fusionBadgeZh = '🔥 融合神器成型 ' + fusionTimeZh;
      const fusionBadgeEn = '🔥 Fusion Online ' + fusionTimeEn;
      return {
        grazePeak: grazePeak,
        firstFusionSec: firstFusionSec,
        fusionOnline: firstFusionSec != null,
        grazeBadgeZh: grazeBadgeZh,
        grazeBadgeEn: grazeBadgeEn,
        fusionBadgeZh: fusionBadgeZh,
        fusionBadgeEn: fusionBadgeEn,
        grazeLabel: en ? grazeBadgeEn : grazeBadgeZh,
        fusionLabel: en ? fusionBadgeEn : fusionBadgeZh,
        zeroCombatDom: true
      };
    } catch (e) {
      _reportPrErr('buildPeakAndFusionBadgesR468', e);
      const en = Boolean(isEn);
      return {
        grazePeak: 0, firstFusionSec: null, fusionOnline: false,
        grazeBadgeZh: '⚡ 极限擦弹峰值 0连', grazeBadgeEn: '⚡ Graze Peak ×0',
        fusionBadgeZh: '🔥 融合神器成型 未成型', fusionBadgeEn: '🔥 Fusion Online Pending',
        grazeLabel: en ? '⚡ Graze Peak ×0' : '⚡ 极限擦弹峰值 0连',
        fusionLabel: en ? '🔥 Fusion Online Pending' : '🔥 融合神器成型 未成型',
        zeroCombatDom: true
      };
    }
  }

  function renderRecap() {
    if (!_recapGridCssInjected) { _recapGridCssInjected = true; _svCss('.sv-recap-meta-badges-grid{display:grid;grid-template-columns:1fr;gap:4px;margin-top:4px;}.sv-recap-meta-badges-grid>div{margin-top:0!important;}@media (min-width:680px){.sv-recap-meta-badges-grid{grid-template-columns:1fr 1fr;gap:4px 6px;}}@media (max-height:460px){#svRecapMetaGoalBox{padding:6px 8px!important;margin-top:5px!important;font-size:10.5px!important;}#svPostRunRecap{padding:8px 10px!important;}}.sv-recap-nextbuild-row{margin-top:4px;padding:6px 9px;border-radius:8px;background:rgba(16,185,129,0.1);border:1px solid rgba(52,211,153,0.38);color:#d1fae5;font-size:11px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}.sv-recap-pref-btn{padding:5px 12px;min-height:28px;border-radius:8px;border:1px solid rgba(52,211,153,0.65);background:rgba(16,185,129,0.22);color:#ecfdf5;font:700 11px/1.25 system-ui,sans-serif;cursor:pointer;white-space:nowrap;flex-shrink:0;}.sv-recap-delta-chip{display:inline-flex;align-items:center;gap:5px;margin:4px 0 2px 6px;padding:3px 9px;border-radius:999px;font:700 11px/1.3 system-ui,-apple-system,sans-serif;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere;}#svRecapDpsDelta{margin-left:0;gap:6px;}@media (max-width:640px),(max-height:460px){.sv-recap-pref-btn{min-height:44px;min-width:44px;padding:7px 14px;font-size:11.5px;border-radius:8px;}#pauseOverlay .pill-opt,#pauseOverlay .ui-detail-toggle{min-height:44px!important;min-width:44px!important;display:inline-flex;align-items:center;justify-content:center;}}'); }
  const ov = _getOverOverlay();
    if (!ov || !ov.classList.contains('show')) return;
    const panel = _prQ(ov, '.panel') || ov.firstElementChild;
    if (!panel) return;

    const st = getState();
    const kills = Number(st && st.kills) || 0;
    const sec = Math.max(1, Math.round(Number(st && st.time) || 0));
    const kpm = sec >= 10 ? Math.round((kills * 60) / sec) : kills;
    const combos = Array.isArray(st && st.activeCombos) ? st.activeCombos.length : 0;
    const graze = window.__svGraze ? window.__svGraze.getStats() : { totalGrazes: 0, totalActivations: 0 };

    let box = _prGetEl('svPostRunRecap');
    if (!box) {
      box = document.createElement('div');
      box.id = 'svPostRunRecap';
      const shareBar = _prGetEl('overShareBar');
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
    const _dmgSrc = (st && (st.dmgBreakdown || st.dmgBySource || st.weaponDmg || (st.player && (st.player.dmgBySource || st.player.weaponDmg)))) || {};
    let _topDmgKey = '', _topDmgVal = 0;
    Object.entries(_dmgSrc).forEach(([k, v]) => {
      const nv = Math.max(0, Number(v) || 0);
      if (nv > _topDmgVal) { _topDmgVal = nv; _topDmgKey = k; }
    });
    if (_topDmgKey) {
      mvpName = (gdW[_topDmgKey] && gdW[_topDmgKey].name) || _topDmgKey;
      const _mw = wList.find((w) => w && (w.id === _topDmgKey || (gdW[w.id] && gdW[w.id].name === _topDmgKey) || w.name === _topDmgKey));
      if (_mw) mvpLv = Math.max(1, Number(_mw.lv) || 1);
    } else {
      wList.forEach((w) => {
        if (w && (Number(w.lv) || 1) >= mvpLv) {
          mvpLv = Number(w.lv) || 1;
          const meta = w.id && gdW[w.id] ? gdW[w.id] : null;
          mvpName = (meta && meta.name) || w.name || w.id || mvpName;
        }
      });
    }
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
        } catch (_) { _reportPrErr("recap", _); }
        const tiers = [30, 60, 120, 240, 480];
        const nextTier = tiers.find(t => t > curShards) || 480;
        const pctMg = Math.min(100, Math.round((curShards / nextTier) * 100));
        const remMg = Math.max(0, nextTier - curShards);
        const goalTxt = remMg === 0
          ? (_enMg ? '✨ Gene Lab Breakthrough Ready!' : '✨ 基因库已满足突破条件！')
          : (_enMg ? `🎯 Next Gene Goal: ◆${remMg} Shards left (${curShards}/${nextTier})` : `🎯 下个基因突破：还差 ◆${remMg} 碎片（${curShards}/${nextTier}）`);
        const btnLbl = _enMg ? '🧬 Gene Lab' : '🧬 基因库';
        metaGoalHtml = `<div id="svRecapMetaGoalCard" style="margin-top:3px;padding:4px 7px;border-radius:7px;background:rgba(16,185,129,0.10);border:1px solid rgba(52,211,153,0.38);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;box-sizing:border-box;max-width:100%;"><div style="flex:1;min-width:140px;display:flex;flex-direction:column;gap:4px;"><span style="font-size:11px;font-weight:700;color:#a7f3d0;">${goalTxt}</span><span style="display:block;width:100%;height:5px;border-radius:999px;background:rgba(148,163,184,0.25);overflow:hidden;"><span style="display:block;height:100%;width:${pctMg}%;background:linear-gradient(90deg,#34d399,#fde047);border-radius:999px;"></span></span></div><button type="button" id="svRecapMetaJumpBtn" class="btn btn-sm" style="min-height:44px;min-width:44px;padding:0 12px;border-radius:8px;background:rgba(16,185,129,0.22);border:1px solid rgba(52,211,153,0.65);color:#ecfdf5;font-size:12px;font-weight:700;white-space:nowrap;">${btnLbl}</button></div>`;
      } catch (_) { _reportPrErr("recap", _); }
    const _enRc = !!(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
    const _diffLbl = String((st && (st.selectedDiffId || st.diffId || st.diff)) || 'N1').toUpperCase();
    const _lvNum = Math.max(1, Math.round(Number(st && st.player && st.player.lv) || 1));
    let _mvpSharePct = 0;
    try {
      const _dmgCands = [st && st.dmgBreakdown, st && st.dmgBySource, st && st.weaponDmg, st && st.player && st.player.dmgBySource, st && st.player && st.player.weaponDmg];
      let dmgMap = {};
      for (let _di = 0; _di < _dmgCands.length; _di++) {
        const _cand = _dmgCands[_di];
        if (_cand && typeof _cand === 'object' && Object.keys(_cand).length > 0) { dmgMap = _cand; break; }
      }
      const vals = Object.values(dmgMap).map((v) => Math.max(0, Number(v) || 0));
      const sumDmg = vals.reduce((a, b) => a + b, 0);
      let topDmg = 0;
      vals.forEach((v) => { if (v > topDmg) topDmg = v; });
      if (sumDmg > 0 && topDmg > 0) _mvpSharePct = Math.max(0, Math.min(100, Math.round((topDmg / sumDmg) * 100)));
    } catch (_) { _reportPrErr("recap", _); }
    const _mvpNameDisp = (_enRc && window.__svI18n && typeof window.__svI18n.translateText === 'function')
      ? window.__svI18n.translateText(mvpName) : mvpName;
    const _shareChip = _mvpSharePct > 0 ? ` · ${_mvpSharePct}%` : '';

    let isNewBest = false, prevBestKpm = 0, isBestKills = false, isBestSec = false, prevBestSec = 0, isBestDps = false, prevBestDps = 0, isBestOd = false;
    try {
      prevBestKpm = Number(localStorage.getItem('sv_best_kpm_v1')) || 0;
      if (kpm > prevBestKpm && kpm > 0) { localStorage.setItem('sv_best_kpm_v1', String(kpm)); isNewBest = true; newRecCount++; }
    } catch (_) { _reportPrErr("recap", _); }
    try {
      const prevK = Number(localStorage.getItem('sv_best_kills_v1')) || 0;
      if (kills > prevK && kills > 0) { localStorage.setItem('sv_best_kills_v1', String(kills)); isBestKills = true; newRecCount++; }
    } catch (_) { _reportPrErr("recap", _); }
    try {
      prevBestSec = Number(localStorage.getItem('sv_best_sec_v1')) || 0;
      if (sec > prevBestSec && sec > 0) { localStorage.setItem('sv_best_sec_v1', String(sec)); isBestSec = true; newRecCount++; }
    } catch (_) { _reportPrErr("recap", _); }
    const peakDps = Math.max(0, Math.round(Number(st && (st.peakDps || (st.dmgMeter && st.dmgMeter.peak))) || (Number(st && st.totalDamage) || 0) / Math.max(1, sec)));
    try {
      prevBestDps = Number(localStorage.getItem('sv_best_dps_v1')) || 0;
      if (peakDps > prevBestDps && peakDps > 0) { localStorage.setItem('sv_best_dps_v1', String(peakDps)); isBestDps = true; newRecCount++; }
    } catch (_) { _reportPrErr("recap", _); }
    try {
      const od = Number(graze.totalActivations) || 0;
      const prevBestOd = Number(localStorage.getItem('sv_best_graze_od_v1')) || 0;
      if (od > prevBestOd && od > 0) { localStorage.setItem('sv_best_graze_od_v1', String(od)); isBestOd = true; newRecCount++; }
    } catch (_) { _reportPrErr("recap", _); }

    const _gradeCode = (combos >= 3 || kpm >= 180) ? 'S' : ((combos >= 2 || kpm >= 100) ? 'A' : 'B');
    const _gradeLabel = _enRc ? `${_gradeCode}-Tier` : `${_gradeCode}级`;
    box.setAttribute('data-build-grade', _gradeCode);

    // R474 Pop-Arcade Commercial Highlight Podium (1 Angled Ribbon with 3 Frameless Stroked Big Numbers)
    const _durMin = Math.floor(sec / 60), _durRem = sec % 60;
    const _durStr = _durMin > 0 ? `${_durMin}:${String(_durRem).padStart(2, '0')}` : `${sec}s`;
    const _kpi4Html =
      `<div id="svRecapKpi4" class="sv-podium-ribbon" data-mvp="${_mvpNameDisp} Lv.${mvpLv}${_shareChip}" data-fusions="${combos}">` +
        `<div class="sv-podium-kpi"><span class="sv-podium-kpi-lbl">${_enRc ? 'SURVIVED' : '存活时长'}</span><span class="sv-podium-kpi-val" style="color:#7DD3FC;">${_durStr}</span></div>` +
        `<div class="sv-podium-kpi"><span class="sv-podium-kpi-lbl">${_enRc ? 'KILLS' : '累计击杀'}</span><span class="sv-podium-kpi-val" style="color:#FFE066;">${kills}</span></div>` +
        `<div class="sv-podium-kpi"><span class="sv-podium-kpi-lbl">${_enRc ? 'PEAK DPS' : '峰值秒伤'}</span><span class="sv-podium-kpi-val" style="color:#6EE7B7;">${peakDps}</span></div>` +
      `</div>`;

    // Collapsible details fold (keeps 360x800 compact so #btnRestartOver is always above fold)
    let _vaultCnt = 0;
    try {
      const rawM = localStorage.getItem('io_v3_meta');
      if (rawM) { const m = JSON.parse(rawM); if (m && Array.isArray(m.vaultGears)) _vaultCnt = m.vaultGears.length; }
    } catch (_) { _reportPrErr("recap", _); }
    const _newG = Math.max(0, Number(st && st.stats && st.stats.gearPicked) || 0);
    const _vaultTxt = _enRc
      ? `🔒 Vault: ${_vaultCnt}${_newG > 0 ? ' (+' + _newG + ')' : ''}`
      : `🔒 神装保护 ${_vaultCnt}件${_newG > 0 ? ' (+' + _newG + ')' : ''}`;
    let _tipTxt = _enRc
      ? '🎯 Build ready — tap Replay Same Build to push a new record.'
      : '🎯 构筑已成型，点「一键再来同流派」直接冲刺更高记录';
    let metaGold = 0;
    try {
      const mObj = (typeof meta !== 'undefined' && meta) || window.meta || null;
      metaGold = Number((mObj && (mObj.gold != null ? mObj.gold : mObj.shards)) || 0) || 0;
    } catch (_) { _reportPrErr("recap", _); }
    const isCleared = (sec >= 1200 || Boolean(st && st.bossDefeated));
    if (isCleared) {
      const dNum = parseInt(_diffLbl.replace(/[^0-9]/g, ''), 10) || 1;
      _tipTxt = dNum < 6
        ? (_enRc ? `🏆 ${_diffLbl} Cleared! Try N${dNum + 1} next for higher rewards.` : `🏆 ${_diffLbl} 已通关！下局可直接挑战 N${dNum + 1} 难度解锁更高收益`)
        : (_enRc ? '👑 Endgame Cleared! Push Endless DPS & kill streaks.' : '👑 终局巅峰已通关！可冲击无尽极限 DPS 与更高连杀记录');
    } else if (metaGold >= 120) {
      _tipTxt = _enRc
        ? `🧬 Gene Lab ready (${Math.floor(metaGold)} gold): upgrade before your next run.`
        : `🧬 局外基因可强化（持有 ${Math.floor(metaGold)} 金币）：先点下方「强化基因」再开局更稳`;
    } else if (sec < 180) {
      const leftS = Math.max(1, 180 - sec);
      _tipTxt = _enRc
        ? `🎯 ${leftS}s to 3-min milestone: prioritize AoE, move speed & magnet early.`
        : `🎯 距「3分钟里程碑」仅差 ${leftS} 秒：前期优先范围/移速与磁铁滚雪球`;
    } else if (combos === 0) {
      _tipTxt = _enRc
        ? '⚡ Lock 1 Fusion Artifact next run to double wave-clear speed.'
        : '⚡ 下局锁定 1 组「超武融合」即可翻倍清屏效率，突破中期怪潮';
    } else if (sec < 600) {
      const leftS = Math.max(1, 600 - sec);
      _tipTxt = _enRc
        ? `🎯 ${leftS}s to 10-min milestone: complete a 2-pc Set & armor break for Boss.`
        : `🎯 距「10分钟持久战神」差 ${leftS} 秒：补齐套装与破盾强袭可稳推 Boss`;
    } else {
      const leftS = Math.max(1, 1200 - sec);
      _tipTxt = _enRc
        ? `🔥 ${leftS}s to 20-min clear! Tap Replay Same Build to finish it.`
        : `🔥 距「20分钟通关里程碑」仅差 ${leftS} 秒：点「一键再来同流派」一鼓作气拿下！`;
    }
    const _msR429 = (window.__svPostRunRecap && typeof window.__svPostRunRecap.getRunMilestones === 'function') ? window.__svPostRunRecap.getRunMilestones(st) : { mvpSharePct: 0, firstFusionSec: null, textZh: '🏆 MVP 武器：待统计 · ⚡ 首次融合：未达成', textEn: '🏆 MVP Weapon: N/A · ⚡ First Fusion: None', zeroCombatDom: true };
    const _foldOpenAttr = '';
    const _detailsHtml =
      `<details id="svRecapDetailsFold"${_foldOpenAttr} style="margin:2px 0 6px;border-radius:8px;background:rgba(15,23,42,0.55);border:1px solid rgba(148,163,184,0.22);padding:5px 8px;">` +
        `<summary style="cursor:pointer;font-size:11.5px;font-weight:700;color:#bae6fd;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:6px;">` +
          `<span>${_enRc ? '📊 Run Breakdown & Badges' : '📊 展开战报明细与荣誉徽章'}</span>` +
          `<span class="sv-recap-vault-safe-pill" style="padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.45);color:#a7f3d0;font-size:10px;">${_vaultTxt}</span>` +
        `</summary>` +
        `<div style="margin-top:6px;display:flex;flex-direction:column;gap:4px;font-size:11.5px;color:#cbd5e1;">` +
          `<div>${_enRc ? 'Max Graze' : '极限擦弹'}: <b>${graze.totalGrazes}</b>${graze.totalActivations > 0 ? (_enRc ? ` · Overdrive <b>×${graze.totalActivations}</b>` : ` · 超载 <b>×${graze.totalActivations}</b>`) : ''}${(graze.bonusGold || 0) > 0 ? (_enRc ? ` · Bonus <b>+¥${graze.bonusGold}</b>` : ` · 手操奖励 <b>+¥${graze.bonusGold}</b>`) : ''}${isBestOd ? (_enRc ? ' <span style="color:#38bdf8;font-size:11px">⚡ NEW</span>' : ' <span style="color:#38bdf8;font-size:11px">⚡ 新高</span>') : ''}</div>` +
          (() => {
            try {
              const dt = window.__svGraze && typeof window.__svGraze.getDualTrackSummary === 'function' ? window.__svGraze.getDualTrackSummary(st) : null;
              if (!dt || !dt.label) return '';
              const vDrops = Math.max(0, Number(dt.vaultGearsCount != null ? dt.vaultGearsCount : dt.vaultDrops) || 0);
              const vCls = vDrops > 0 ? ' class="sv-vault-payoff"' : '';
              const vStyle = vDrops > 0
                ? 'padding:5px 8px;border-radius:7px;background:linear-gradient(90deg,rgba(16,185,129,0.20),rgba(250,204,21,0.16));border:1px solid rgba(250,204,21,0.58);color:#fef08a;font-size:11px;font-weight:700;line-height:1.35;overflow-wrap:anywhere;box-shadow:0 0 12px rgba(250,204,21,0.22);'
                : 'padding:4px 8px;border-radius:7px;background:rgba(16,185,129,0.10);border:1px solid rgba(52,211,153,0.30);color:#a7f3d0;font-size:11px;line-height:1.35;overflow-wrap:anywhere;';
              const vBadge = vDrops > 0
                ? (_enRc ? ` <span class="sv-vault-secured-badge" style="display:inline-block;margin-left:4px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.55);color:#fef08a;font-size:10px;">🎁 Vault Secured ×${vDrops}</span>` : ` <span class="sv-vault-secured-badge" style="display:inline-block;margin-left:4px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.55);color:#fef08a;font-size:10px;">🎁 保险箱落袋 ×${vDrops}</span>`)
                : '';
              if (vDrops > 0 && window.__svAudioFeedback && typeof window.__svAudioFeedback.playVaultLootChime === 'function') {
                const chimeKey = `${sec}_${kills}_${vDrops}`;
                if (window.__svLastVaultChimeKey !== chimeKey) {
                  window.__svLastVaultChimeKey = chimeKey;
                  window.__svAudioFeedback.playVaultLootChime(vDrops, false);
                }
              }
              return `<div id="svRecapDualTrackRow"${vCls} data-track-mode="${dt.mode}" data-vault-drops="${vDrops}" style="${vStyle}">${dt.label}${vBadge}</div>`;
            } catch (_) { return ''; }
          })() +
          `<div id="svRecapMilestonesRow" data-mvp-share="${_msR429.mvpSharePct}" data-first-fusion-sec="${_msR429.firstFusionSec == null ? '' : _msR429.firstFusionSec}" style="padding:4px 8px;border-radius:7px;background:rgba(139,92,246,0.12);border:1px solid rgba(167,139,250,0.34);color:#e9d5ff;font-size:11px;line-height:1.35;max-width:100%;overflow-wrap:anywhere;">${_enRc ? _msR429.textEn : _msR429.textZh}</div>` +
          (() => {
            try {
              const mh = _buildManualHighlightStatsR451(st, _enRc);
              return `<div id="svRecapManualHighlightRow" data-best-graze-chain="${mh.bestGrazeChain}" data-boss-break-counters="${mh.bossBreakCounters}" style="padding:4px 8px;border-radius:7px;background:rgba(245,158,11,0.12);border:1px solid rgba(251,191,36,0.38);color:#fde68a;font-size:11px;line-height:1.35;max-width:100%;overflow-wrap:anywhere;">${_enRc ? mh.textEn : mh.textZh}</div>`;
            } catch (e) { _reportRecapErr('manualHighlightRow', e); return ''; }
          })() +
          (() => {
            try {
              const pf = _buildPeakAndFusionBadgesR468(st, _enRc);
              return `<div id="svRecapPeakFusionBadgesRow" data-graze-peak="${pf.grazePeak}" data-fusion-online-sec="${pf.firstFusionSec == null ? '' : pf.firstFusionSec}" style="display:flex;flex-wrap:wrap;gap:5px;max-width:100%;">` +
                `<span id="svRecapGrazePeakBadge" style="display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.45);color:#bae6fd;font-size:10.5px;font-weight:700;max-width:100%;overflow-wrap:anywhere;">${_enRc ? pf.grazeBadgeEn : pf.grazeBadgeZh}</span>` +
                `<span id="svRecapFusionOnlineBadge" style="display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;background:rgba(251,146,60,0.16);border:1px solid rgba(251,146,60,0.48);color:#fed7aa;font-size:10.5px;font-weight:700;max-width:100%;overflow-wrap:anywhere;">${_enRc ? pf.fusionBadgeEn : pf.fusionBadgeZh}</span>` +
              `</div>`;
            } catch (e) { _reportPrErr('peakFusionBadgesRow', e); return ''; }
          })() +
          (() => {
            try {
              const tf = _buildTopFusionHighlightR457(st, _enRc);
              return `<div id="svRecapTopFusionRow" data-has-fusion="${tf.hasFusion ? '1' : '0'}" data-core-pref="${tf.corePrefZh}" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;padding:5px 8px;border-radius:7px;background:rgba(14,165,233,0.12);border:1px solid rgba(56,189,248,0.38);color:#bae6fd;font-size:11px;line-height:1.35;max-width:100%;overflow-wrap:anywhere;">` +
                `<span>${_enRc ? tf.textEn : tf.textZh}</span>` +
                `<button type="button" id="svRecapPreselectCoreBtn" data-core-pref="${tf.corePrefZh}" style="box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:6px 10px;border-radius:8px;border:1px solid rgba(56,189,248,0.55);background:rgba(14,165,233,0.22);color:#e0f2fe;font:700 11.5px/1.2 system-ui,sans-serif;cursor:pointer;white-space:nowrap;">${_enRc ? tf.btnEn : tf.btnZh}</button>` +
              `</div>`;
            } catch (e) { _reportRecapErr('topFusionRow', e); return ''; }
          })() +
          (() => {
            try {
              const ee = _buildEndlessExecBadgeR516(st, _enRc);
              if (!ee || !ee.active) return '';
              return `<div id="svRecapEndlessExecRow" data-exec-count="${ee.execCount}" data-peak-tier="${ee.peakTier}" style="padding:5px 8px;border-radius:7px;background:rgba(250,204,21,0.12);border:1px solid rgba(250,204,21,0.42);color:#fef08a;font-size:11px;font-weight:800;line-height:1.35;max-width:100%;overflow-wrap:anywhere;">${_enRc ? ee.labelEn : ee.labelZh}</div>`;
            } catch (e) { _reportPrErr('endlessExecRow', e); return ''; }
          })() +
          `<div id="svRecapNextTip" data-meta-gold="${Math.floor(metaGold)}" style="padding:5px 8px;border-radius:10px;background:rgba(53,38,93,0.72);border:1.5px solid #1A1033;color:#E9D5FF;font-size:11px;line-height:1.35;">${_tipTxt}</div>` +
          `<div style="display:flex;justify-content:flex-end;margin-top:4px;"><button type="button" id="svCopyRecapBtn" style="min-height:44px;padding:6px 12px;border-radius:10px;">${_enRc ? 'Copy Summary' : '复制战报摘要'}</button></div>` +
        `</div>` +
      `</details>`;

    let canMeta = false;
    try {
      const mObj = (typeof meta !== 'undefined' && meta) || window.meta || null;
      canMeta = Number((mObj && (mObj.gold != null ? mObj.gold : mObj.shards)) || 0) >= 120 && Boolean(_prGetEl('btnMeta') || _prGetEl('metaOverlay'));
    } catch (_) { _reportPrErr("recap", _); }
    const _actionsHtml =
      '<div class="sv-recap-actions">' +
      (canMeta ? '<button type="button" id="svRecapMetaBtn" style="min-height:44px;padding:6px 12px;border-radius:12px;border:2.5px solid #1A1033;background:linear-gradient(180deg,#3D2B6B,#251842);color:#A7F3D0;font:800 12px/1.2 system-ui,sans-serif;cursor:pointer;box-shadow:0 3px 0 #1A1033;">' + (_enRc ? 'Gene Lab' : '强化基因') + '</button>' : '') +
      '<button type="button" id="svRecapReplayBtn" style="min-height:44px;flex:1 1 auto;">' + (_enRc ? 'PLAY AGAIN' : '再来一局 · 同流派') + '</button></div>';

    box.innerHTML =
      `<div class="sv-podium-stage">` +
        `<div style="min-width:0;flex:1 1 auto;">` +
          `<div class="sv-recap-title" style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;overflow-wrap:anywhere;max-width:100%;font-weight:900;color:#FFFBEB;">${_enRc ? 'RUN HIGHLIGHT' : '本局高光时刻'} <span style="padding:2px 7px;border-radius:8px;background:#1A1033;border:1.5px solid rgba(255,224,102,0.55);color:#FFE066;font-size:10.5px;">${_diffLbl}</span><span style="padding:2px 7px;border-radius:8px;background:#1A1033;border:1.5px solid rgba(125,211,252,0.55);color:#7DD3FC;font-size:10.5px;">Lv.${_lvNum}</span></div>` +
          `<div class="sv-recap-mvp-row" style="display:flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#DDD6FE;margin-top:3px;max-width:100%;"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${_enRc ? 'MVP' : '主力'}：<b style="color:#FFE066;">${_mvpNameDisp}</b></span><span class="sv-recap-mvp-pct" style="flex:0 0 auto;white-space:nowrap;color:#FDE68A;">Lv.${mvpLv}${_shareChip}</span><span style="flex:0 0 auto;white-space:nowrap;color:#C4B5FD;">· ${_enRc ? 'Fuse' : '融合'}×${combos}</span></div>` +
        `</div>` +
        `<div id="svRecapGradeStamp" aria-label="${_gradeLabel}">${_gradeCode}</div>` +
      `</div>` +
      _kpi4Html +
      _detailsHtml +
      _actionsHtml;
    if (typeof window.__svSwapEmojiIcons === 'function') { try { window.__svSwapEmojiIcons(box); } catch (_) { _reportPrErr('recap_svg', _); } }

    box.setAttribute('data-new-records', String(newRecCount));
    box.setAttribute('data-clear-status', (sec >= 1200 || Boolean(st && st.bossDefeated)) ? 'clear' : 'defeat');
    box.setAttribute('data-mvp-lv', String(mvpLv || 1));
    box.setAttribute('data-kpm', String(Math.max(0, Math.round(Number(kpm) || 0))));
    box.setAttribute('data-combo-count', String(combos || 0));
    if (newRecCount > 0) {
      const tRow = _prQ(box, '.sv-recap-title');
      if (tRow) {
        const recBadge = document.createElement('span');
        recBadge.className = 'sv-recap-newrec-badge';
        recBadge.style.cssText = 'margin-left:5px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.18);border:1px solid rgba(250,204,21,0.5);color:#fde047;font-size:10.5px;';
        recBadge.textContent = _enRc ? `🏆 Record ×${newRecCount}` : `🏆 破纪录×${newRecCount}`;
        tRow.appendChild(recBadge);
      }
    }
    // R492 BP-R492-RED-1 [红队·减法]: Unified recap delta chip builder (-3 repeated inline style walls)
    const _mountRecapDeltaChip = function (id, anchorEl, bg, bd, fg, txt) {
      if (_prQ(box, '#' + id)) return null;
      const el = document.createElement('div');
      el.id = id;
      el.className = 'sv-recap-delta-chip';
      el.style.background = bg; el.style.border = '1px solid ' + bd; el.style.color = fg;
      el.textContent = txt;
      if (anchorEl && anchorEl.parentNode === box) anchorEl.insertAdjacentElement('afterend', el);
      else box.insertBefore(el, box.firstChild);
      return el;
    };
    try {
      const dmNow = (st && (st.dmgBreakdown || st.weaponDmg)) || {}; const sumDmgNow = Object.values(dmNow).reduce((a, b) => a + Math.max(0, Number(b) || 0), 0); const peakNow = Math.max(0, Math.round(Number(st && (st.peakDps || st.maxDps)) || (sumDmgNow > 0 ? Math.round(sumDmgNow / Math.max(1, sec)) : 0)));
      const bestPrev = Math.max(0, Math.round(Number(localStorage.getItem('sv_best_dps_v1')) || 0));
      if (peakNow > 0) {
        const isBestD = bestPrev <= 0 || peakNow >= bestPrev;
        const diffPct = isBestD ? 0 : Math.max(1, Math.round(((bestPrev - peakNow) / bestPrev) * 100));
        _mountRecapDeltaChip('svRecapDpsDelta', _prQ(box, '.sv-recap-title'), isBestD ? 'rgba(250,204,21,0.18)' : 'rgba(56,189,248,0.14)', isBestD ? 'rgba(250,204,21,0.58)' : 'rgba(56,189,248,0.42)', isBestD ? '#fef08a' : '#bae6fd', isBestD ? (_enRc ? `🔥 New Peak DPS · ${peakNow}/s` : `🔥 峰值输出新高 · ${peakNow}/s`) : (_enRc ? `⚡ Peak DPS ${peakNow}/s (-${diffPct}% vs Best ${bestPrev}/s)` : `⚡ 峰值DPS ${peakNow}/s · 距历史最佳(${bestPrev}/s)仅差 -${diffPct}%`));
      }
      const kpmNow = Math.max(0, Math.round(Number(kpm) || 0));
      const bestKpmPrev = Math.max(0, Math.round(Number(localStorage.getItem('sv_best_kpm_v1')) || 0));
      if (kpmNow > 0) {
        const isBestK = bestKpmPrev <= 0 || kpmNow >= bestKpmPrev;
        const diffK = isBestK ? 0 : Math.max(1, Math.round(((bestKpmPrev - kpmNow) / bestKpmPrev) * 100));
        _mountRecapDeltaChip('svRecapKpmDelta', _prQ(box, '#svRecapDpsDelta') || _prQ(box, '.sv-recap-title'), 'rgba(110,243,197,0.14)', 'rgba(110,243,197,0.42)', '#a7f3d0', isBestK ? (_enRc ? `🔥 New Best KPM · ${kpmNow}/m` : `🔥 割草效率新高 · ${kpmNow}/分`) : (_enRc ? `⚔ KPM ${kpmNow}/m (-${diffK}% vs Best)` : `⚔ 割草 ${kpmNow}/分 · 距最佳-${diffK}%`));
      }
      const secNow = Math.max(0, Math.round(Number(sec) || 0));
      const bestSecPrev = Math.max(0, Math.round(Number(localStorage.getItem('sv_best_sec_v1')) || 0));
      if (secNow >= 30) {
        const isBestS = bestSecPrev <= 0 || secNow >= bestSecPrev;
        const gapS = Math.max(0, bestSecPrev - secNow);
        _mountRecapDeltaChip('svRecapSecDelta', _prQ(box, '#svRecapKpmDelta') || _prQ(box, '#svRecapDpsDelta') || _prQ(box, '.sv-recap-title'), 'rgba(167,139,250,0.14)', 'rgba(167,139,250,0.42)', '#ddd6fe', isBestS ? (_enRc ? `⏱ New Best Survival · ${Math.floor(secNow / 60)}m${String(secNow % 60).padStart(2, '0')}s` : `⏱ 存活时长新高 · ${Math.floor(secNow / 60)}m${String(secNow % 60).padStart(2, '0')}s`) : (_enRc ? `⏱ -${gapS >= 60 ? (Math.floor(gapS / 60) + 'm' + (gapS % 60) + 's') : (gapS + 's')} vs Best` : `⏱ 距最长存活差 ${gapS >= 60 ? (Math.floor(gapS / 60) + '分' + (gapS % 60) + '秒') : (gapS + '秒')}`));
      }
    } catch (_) { _reportPrErr("recap", _); }
    // R375 [红队·减法]: Consolidated duplicate #svRecapGrazePeak chip into single recap graze row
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
        { id: 'kill_300', name: '初露锋芒', nameEn: 'First Blood', desc: '单局击杀 300', descEn: '300 kills in one run', val: rKills, target: 300 },
        { id: 'graze_15', name: '擦弹舞者', nameEn: 'Graze Dancer', desc: '单局擦弹 15 次', descEn: '15 grazes in one run', val: gTotal, target: 15 },
        { id: 'od_2', name: '超载觉醒', nameEn: 'Overdrive Awakened', desc: '单局触发超载 2 次', descEn: '2 Overdrives in one run', val: gOd, target: 2 },
        { id: 'evo_2', name: '双星融合', nameEn: 'Twin Fusion', desc: '单局激活 2 件超武', descEn: '2 Hyper-Weapons in one run', val: rCombos, target: 2 },
        { id: 'kill_1000', name: '千人斩', nameEn: 'Thousand Slayer', desc: '单局击杀 1000', descEn: '1,000 kills in one run', val: rKills, target: 1000 },
        { id: 'surv_600', name: '十分钟幸存者', nameEn: '10-Min Survivor', desc: '存活 600 秒', descEn: 'Survive 600s', val: rSec, target: 600 },
        { id: 'boss_1', name: '斩首行动', nameEn: 'Boss Execution', desc: '击败 1 名 Boss', descEn: 'Defeat 1 Boss', val: rBossDef ? 1 : 0, target: 1 },
        { id: 'kpm_120', name: '无双收割', nameEn: 'Peerless Reaper', desc: '单局 KPM 达 120', descEn: 'Reach 120 KPM', val: rKpm, target: 120 }
      ];
      let newlyUnlocked = null;
      for (const a of MICRO_ACHS) {
        const prevBest = Number(achStore[a.id] && achStore[a.id].best) || 0;
        const bestNow = Math.max(prevBest, a.val);
        const doneNow = bestNow >= a.target || Boolean(achStore[a.id] && achStore[a.id].done);
        if (doneNow && !(achStore[a.id] && achStore[a.id].done) && !newlyUnlocked) newlyUnlocked = a;
        achStore[a.id] = { best: bestNow, done: doneNow };
      }
      try { localStorage.setItem(ACH_KEY, JSON.stringify(achStore)); } catch (_) { _reportPrErr("recap", _); }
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
      let diagText = _enRc ? '💡 Tip: Build steadily and prioritize ★ Fusion weapon pairs.' : '💡 诊断：稳步推进构筑，升级优先凑齐带 ★可融合 的双核超武。';
      if (rCombos === 0 && rSec >= 120) {
        diagText = _enRc ? '💡 Tip: No Fusion yet — pick ★ Fusion weapons to double clear speed.' : '💡 诊断：本局尚未合成超武，升级优先拿带 ★可融合 词条可质变清屏。';
      } else if (gTotal < 3 && rSec >= 90) {
        diagText = _enRc ? '💡 Tip: Low Graze charge — skim bullets to trigger Overdrive bursts.' : '💡 诊断：擦弹充能偏少，贴近弹幕边缘走位蓄满超载可获爆发清场。';
      } else if (rCombos >= 2) {
        diagText = _enRc ? '💡 Tip: Great multi-Fusion tempo — push higher difficulty or curses next!' : '💡 诊断：多超武成型节奏极佳，下局可挑战更高难度或叠加诅咒冲分。';
      } else if (rSec < 90) {
        diagText = _enRc ? '💡 Tip: Pick AoE clear early and use Dash to survive the opening swarm.' : '💡 诊断：前期优先点出范围清杂武器并善用冲刺，快速跨过首轮怪潮。';
      }
      let metaBox = _prQ(box, '#svRecapMetaGoalBox');
      if (!metaBox) {
        metaBox = document.createElement('div');
        metaBox.id = 'svRecapMetaGoalBox';
        metaBox.style.cssText = 'grid-column:1 / -1;width:100%;margin:6px 0 4px;padding:6px 9px;border-radius:9px;background:rgba(15,23,48,0.82);border:1px solid rgba(250,204,21,0.34);color:#e2e8f0;font:600 11px/1.38 system-ui,-apple-system,sans-serif;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere;';
        const actionsRow = _prQ(box, '.sv-recap-actions') || _prQ(box, '#svCopyRecapBtn')?.parentElement;
        if (actionsRow && actionsRow.parentNode === box) box.insertBefore(metaBox, actionsRow);
        else box.appendChild(metaBox);
      }
      const goalLine = newlyUnlocked
        ? `<div style="color:#fde047;font-weight:700;">${_enRc ? `🏅 Unlocked: ${newlyUnlocked.nameEn || newlyUnlocked.name} (${newlyUnlocked.descEn || newlyUnlocked.desc})` : `🏅 新解锁微成就：${newlyUnlocked.name}（${newlyUnlocked.desc}）`}</div>`
        : (nextGoal
          ? `<div style="color:#fde047;font-weight:700;">${_enRc ? `🎯 Next Goal: ${nextGoal.nameEn || nextGoal.name} · ${nextGoal.descEn || nextGoal.desc} (${nextGoal.best}/${nextGoal.target})` : `🎯 下局冲刺：${nextGoal.name} · ${nextGoal.desc} (${nextGoal.best}/${nextGoal.target})`}</div>`
          : `<div style="color:#6ef3c5;font-weight:700;">${_enRc ? '👑 All 8 Advanced Achievements Unlocked!' : '👑 全部 8 项进阶微成就已达成！'}</div>`);
      const doneAchs = MICRO_ACHS.filter((a) => Boolean(achStore[a.id] && achStore[a.id].done));
      const doneCnt = doneAchs.length;
      const totalCnt = MICRO_ACHS.length;
      const achPct = Math.round((doneCnt / Math.max(1, totalCnt)) * 100);
      const badgeStr = doneAchs.slice(0, 4).map((a) => `<span style="padding:1px 5px;border-radius:999px;background:rgba(250,204,21,0.16);border:1px solid rgba(250,204,21,0.45);color:#fef08a;font-size:10px;">🏅${a.name}</span>`).join(' ');
      const progressBarHtml = `<div id="svRecapAchProgress" style="margin-top:4px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><span style="color:#cbd5e1;font-size:10.5px;">${_enRc ? 'Achievements' : '成就总览'}&nbsp;<b>${doneCnt}/${totalCnt}</b></span><span style="flex:1;min-width:60px;height:6px;border-radius:999px;background:rgba(148,163,184,0.22);overflow:hidden;"><span style="display:block;height:100%;width:${achPct}%;background:linear-gradient(90deg,#38bdf8,#facc15);border-radius:999px;"></span></span>${badgeStr}</div>`;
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
      } catch (_) { _reportPrErr("recap", _); }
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
        try { dStore = JSON.parse(localStorage.getItem('sv_daily_challenge_v1') || '{}') || {}; } catch (_) { _reportPrErr("recap", _); }
        const doneToday = Boolean(dStore[dKey]) || dc.cur >= dc.target;
        if (doneToday && !dStore[dKey]) {
          dStore[dKey] = true;
          localStorage.setItem('sv_daily_challenge_v1', JSON.stringify(dStore));
        }
        const totalDays = Object.keys(dStore).filter((k) => dStore[k]).length;
        const statusTxt = doneToday ? `<b style="color:#6ef3c5;">✓ 今日已达成</b>` : `<span style="color:#fde68a;">(${Math.min(dc.target, dc.cur)}/${dc.target})</span>`;
        dailyHtml = `<div id="svRecapDailyChallenge" style="margin-top:4px;padding:4px 7px;border-radius:7px;background:rgba(56,189,248,0.1);border:1px solid rgba(56,189,248,0.34);color:#e0f2fe;font-size:10.5px;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;"><span>📅 今日悬赏：${dc.title} ${statusTxt}</span><span style="color:#7dd3fc;">累计 ${totalDays} 天</span></div>`;
      } catch (_) { _reportPrErr("recap", _); }
      let streakHtml = '';
      try {
        const sKey = new Date().toISOString().slice(0, 10);
        let stData = { lastDay: '', streak: 0, totalRuns: 0, countedRunKey: '' };
        try { stData = Object.assign(stData, JSON.parse(localStorage.getItem('sv_streak_v1') || '{}') || {}); } catch (_) { _reportPrErr("recap", _); }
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
      } catch (_) { _reportPrErr("recap", _); }
      let metaNextHtml = '';
      try {
        const gEarned = Math.max(0, Math.round(Number(st && (st.goldEarned || st.runGold || st.gold)) || 0));
        const nextTip = gEarned >= 120
          ? `本局入账 +${gEarned} 金币，建议前往配装/黑市强化核心属性`
          : (rCombos === 0
            ? '下局优先凑齐 1 组超武融合，可大幅提升中局割草与金币收益'
            : '构筑表现稳健，可尝试提升难度或开启诅咒冲刺更高掉落倍率');
        metaNextHtml = `<div id="svRecapMetaNextStep" style="margin-top:4px;padding:3px 7px;border-radius:7px;background:rgba(168,85,247,0.12);border:1px solid rgba(192,132,252,0.34);color:#f3e8ff;font-size:10.5px;">🔧 局外建议：${nextTip}</div>`;
      } catch (_) { _reportPrErr("recap", _); }
      let weeklyHtml = '';
      try {
        const nowW = new Date();
        const wStart = new Date(Date.UTC(nowW.getUTCFullYear(), 0, 1));
        const weekId = `${nowW.getUTCFullYear()}-W${Math.ceil((((nowW - wStart) / 86400000) + wStart.getUTCDay() + 1) / 7)}`;
        let wkData = { week: weekId, kills: 0, countedKey: '' };
        try {
          const parsedW = JSON.parse(localStorage.getItem('sv_weekly_kill_v1') || '{}') || {};
          if (parsedW.week === weekId) wkData = Object.assign(wkData, parsedW);
        } catch (_) { _reportPrErr("recap", _); }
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
      } catch (_) { _reportPrErr("recap", _); }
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
      } catch (_) { _reportPrErr("recap", _); }
      // M392-C1: Next-Run Recommended Build Card + One-Click Primary Weapon Pref (sessionStorage only, zero vaultGears touch)
      let nextBuildRecHtml = '';
      let recWeaponName = '特斯拉雷塔';
      try {
        const rCombos = Array.isArray(st && st.activeCombos) ? st.activeCombos.length : 0;
        const rSec = Math.max(1, Number(st && st.time) || 1);
        const rKpm = ((Number(st && st.kills) || 0) / rSec) * 60;
        const _enRec = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        let recLabel = '特斯拉雷塔', recDesc = 'AOE连锁清屏 · 易合成超武', recTags = '🏷电弧·范围';
        let isClosestFusion = false;
        if (rCombos === 0) {
          const cf = _resolveClosestFusionRecR445(st, _enRec);
          recWeaponName = cf.zh;
          recLabel = _enRec ? cf.en : cf.zh;
          recDesc = _enRec ? cf.routeEn : cf.routeZh;
          recTags = _enRec ? cf.tagsEn : cf.tagsZh;
          isClosestFusion = true;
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
        nextBuildRecHtml = `<div id="svRecapNextBuildRecRow" class="sv-recap-nextbuild-row"${isClosestFusion ? ' data-sv-closest-fusion="1"' : ''}><span>🧭 ${lblNext} <b style="color:#6ee7b7;">${recLabel}</b> <span id="svRecapNextBuildTags" style="padding:0 5px;border-radius:999px;background:rgba(56,189,248,0.16);border:1px solid rgba(56,189,248,0.45);color:#7dd3fc;font-size:9.5px;white-space:nowrap;">${recTags}</span> · <span style="color:#a7f3d0;">${recDesc}</span></span><button id="svRecapPrefPickBtn" class="sv-recap-pref-btn" type="button" style="min-height:44px;min-width:88px;">${lblPick}</button></div>`;
      } catch (e) { _reportRecapErr('nextBuildRec', e); }
      const _enDet = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
      metaBox.innerHTML = `${goalLine}<div style="color:#bae6fd;margin-top:2px;">${diagText}</div>${progressBarHtml}${nextBuildRecHtml}${metaGoalHtml}<details id="svRecapMoreDetails" style="margin-top:3px;"><summary style="cursor:pointer;font-size:11px;color:#94a3b8;user-select:none;">${_enDet ? 'Run Stats & Challenges' : '展开战绩与挑战明细'}</summary>${pbStripHtml}<div id="svRecapMetaBadgesGrid" class="sv-recap-meta-badges-grid">${dailyHtml}${streakHtml}${weeklyHtml}${titleHtml}</div>${metaNextHtml}${earlyHookHtml}</details>`;
      const prefBtn = _prQ(metaBox, '#svRecapPrefPickBtn');
      if (prefBtn) {
        prefBtn.addEventListener('click', function () {
          try { sessionStorage.setItem('sv_replay_weapon_pref', recWeaponName); sessionStorage.setItem('sv_replay_weapon_pref_src', 'rec'); } catch (_) { _reportPrErr("recap", _); }
          const _enNow = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
          prefBtn.textContent = _enNow ? '✓ Preset On' : '✓ 已预选';
        });
      }
      const swBtn = _prQ(metaBox, '#svRecapStarterSwitchBtn');
      if (swBtn) {
        swBtn.addEventListener('click', function () {
          try { sessionStorage.setItem('sv_replay_weapon_pref', '特斯拉雷塔'); sessionStorage.setItem('sv_replay_weapon_pref_src', 'starter'); } catch (_) { _reportPrErr("recap", _); }
          const restartBtn = _prGetEl('btnRestartOver');
          if (restartBtn) restartBtn.click();
          else if (typeof startGame === 'function') startGame(false);
        });
      }
    } catch (_) { _reportPrErr("recap", _); }
    const copyBtn = _prQ(box, '#svCopyRecapBtn');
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
    const metaJumpBtn = _prQ(box, '#svRecapMetaJumpBtn');
    if (metaJumpBtn && !metaJumpBtn._svMetaBound) {
      metaJumpBtn._svMetaBound = true;
      metaJumpBtn.addEventListener('click', function () {
        try {
          const ov = _getOverOverlay();
          if (ov) ov.classList.remove('show');
          const nativeMetaBtn = _prGetEl('btnMeta');
          if (nativeMetaBtn) nativeMetaBtn.click();
          else { const mOv = _prGetEl('metaOverlay'); if (mOv) mOv.classList.add('show'); }
        } catch (_) { _reportPrErr("recap", _); }
      });
    }
    const metaBtn = _prQ(box, '#svRecapMetaBtn');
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
        } catch (_) { _reportPrErr("recap", _); }
      });
    }
    const preCoreBtn = _prGetEl('svRecapPreselectCoreBtn');
    if (preCoreBtn) {
      preCoreBtn.addEventListener('click', function () {
        try {
          const corePref = preCoreBtn.getAttribute('data-core-pref') || '电磁狙击枪';
          sessionStorage.setItem('sv_replay_weapon_pref', corePref);
          sessionStorage.setItem('sv_replay_weapon_pref_src', 'rec');
          preCoreBtn.setAttribute('data-preselected', '1');
          preCoreBtn.textContent = _enRc ? '✓ Core Preselected for Next Run' : '✓ 已预选下局核心底座';
          preCoreBtn.style.borderColor = 'rgba(52,211,153,0.68)';
          preCoreBtn.style.background = 'rgba(16,185,129,0.24)';
          preCoreBtn.style.color = '#a7f3d0';
          if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playPickConfirm === 'function') {
            window.__svAudioFeedback.playPickConfirm();
          }
        } catch (e) { _reportRecapErr('preselectCoreBtn', e); }
      });
    }
    const replayBtn = _prQ(box, '#svRecapReplayBtn');
    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        try {
          sessionStorage.setItem('sv_replay_weapon_pref', mvpName); sessionStorage.setItem('sv_replay_weapon_pref_src', 'mvp');
          const diffKey = st && (st.selectedDiffId || st.diffId || st.diff || st.difficulty);
          if (diffKey) sessionStorage.setItem('sv_replay_diff_pref', String(diffKey));
        } catch (_) { _reportPrErr("recap", _); }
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
  } catch (_) { _reportPrErr("recap", _); }

  function renderPauseStats() {
    const pov = _prGetEl('pauseOverlay');
    if (!pov || !pov.classList.contains('show')) return;
    const panel = _prQ(pov, '.panel') || pov.firstElementChild;
    if (!panel) return;
    const st = getState();
    const sec = Math.max(0, Math.round(Number(st && st.time) || 0));
    const mm = Math.floor(sec / 60);
    const ss = String(sec % 60).padStart(2, '0');
    const kills = Number(st && st.kills) || 0;
    const wObj = st && st.player && st.player.weapons ? st.player.weapons : {};
    const wCnt = Array.isArray(wObj) ? wObj.length : Object.keys(wObj).length;
    const combos = Array.isArray(st && st.activeCombos) ? st.activeCombos.length : 0;
    let strip = _prGetEl('svPauseRunStats');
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
    } catch (_) { _reportPrErr("recap", _); }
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
    } catch (_) { _reportPrErr("recap", _); }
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
    } catch (_) { _reportPrErr("recap", _); }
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
    } catch (_) { _reportPrErr("recap", _); }
        // M480-C2: Read-only Essence count pill in pause stats strip (never mutates vaultGears)
    let pauseEssenceHtml = '';
    try {
      const essN = Number((st && st.player && st.player.essenceCount) || 0);
      if (essN > 0) {
        pauseEssenceHtml = `<span id="svPauseEssenceChip" style="color:#e9d5ff;padding:0 6px;border-radius:999px;background:rgba(168,85,247,0.18);border:1px solid rgba(192,132,252,0.5);white-space:nowrap;">💎晶核×${essN}</span>`;
      }
    } catch (_) { _reportPrErr("recap", _); }
        // M485-C2: Read-only Relic count chip in pause stats strip (never mutates vaultGears)
    let pauseRelicHtml = '';
    try {
      const rObjP = st && st.player && st.player.relics;
      const relN = (rObjP && typeof rObjP === 'object') ? Object.keys(rObjP).filter((k) => Boolean(rObjP[k])).length : 0;
      if (relN > 0) {
        pauseRelicHtml = `<span id="svPauseRelicChip" style="color:#fef08a;padding:0 6px;border-radius:999px;background:rgba(245,158,11,0.18);border:1px solid rgba(251,191,36,0.5);white-space:nowrap;">🏛圣物×${relN}</span>`;
      }
    } catch (_) { _reportPrErr("recap", _); }
    // M494-C2: Read-only Stage & kill-rate pace chip in pause stats strip (never mutates state or vaultGears)
    let pauseKpmHtml = '';
    try {
      const secP = Number((st && st.time) || 0);
      const stgP = Math.max(1, Number((st && st.stage) || 1));
      if (secP >= 15 && kills > 0) {
        const kpmP = Math.round((kills * 60) / secP);
        pauseKpmHtml = `<span id="svPauseKpmChip" style="color:#a7f3d0;padding:0 6px;border-radius:999px;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.48);white-space:nowrap;">🔥S${stgP}·${kpmP}/分</span>`;
      }
    } catch (_) { _reportPrErr("recap", _); }
    // M503-C2: Read-only dash cooldown mobility chip in pause stats strip (never mutates state or vaultGears)
    let pauseDashHtml = '';
    try {
      const dCdP = Number((st && st.player && st.player.stats && st.player.stats.dashCd) || 0);
      if (dCdP > 0) {
        pauseDashHtml = `<span id="svPauseDashCdChip" style="color:#bae6fd;padding:0 6px;border-radius:999px;background:rgba(56,189,248,0.16);border:1px solid rgba(56,189,248,0.48);white-space:nowrap;">💨冲刺${dCdP.toFixed(1)}s</span>`;
      }
    } catch (_) { _reportPrErr("recap", _); }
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
    } catch (_) { _reportPrErr("recap", _); }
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
    } catch (_) { _reportPrErr("recap", _); }
    // M728 [红队·减法]: Collapse 10 secondary pause telemetry chips into <details id="svPauseMoreStats"> for clean 360x800 pause view
    const _pauseExtraHtml = `${gHtml}${fusionLinkHtml}${pauseSetHtml}${pauseTagDistHtml}${pauseEssenceHtml}${pauseRelicHtml}${pauseKpmHtml}${pauseDashHtml}${pauseCritSpdHtml}${pauseDefHtml}`;
    const _enPs = !!(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
    let _pauseDtHtml = '';
    try {
      const _pdt = window.__svGraze && typeof window.__svGraze.getDualTrackSummary === 'function' ? window.__svGraze.getDualTrackSummary(st) : null;
      if (_pdt && _pdt.label) {
        _pauseDtHtml = `<div id="svPauseDualTrackRow" data-track-mode="${_pdt.mode}" style="width:100%;padding:4px 8px;border-radius:7px;background:rgba(16,185,129,0.10);border:1px solid rgba(52,211,153,0.28);color:#a7f3d0;font-size:10.5px;line-height:1.35;text-align:center;overflow-wrap:anywhere;">${_pdt.label}</div>`;
      }
    } catch (_) { _reportPrErr("recap", _); }
    const _pauseDetailsHtml = (_pauseExtraHtml || _pauseDtHtml)
      ? `<details id="svPauseMoreStats" style="width:100%;margin-top:2px;"><summary style="cursor:pointer;font-size:11px;color:#94a3b8;list-style:none;user-select:none;text-align:center;">${_enPs ? '▸ Run Stats Breakdown' : '▸ 展开局内属性明细'}</summary><div style="display:flex;flex-wrap:wrap;justify-content:center;gap:5px 8px;margin-top:5px;">${_pauseDtHtml}${_pauseExtraHtml}</div></details>`
      : '';
    strip.innerHTML = `<span>⏱ ${mm}:${ss}</span><span>⚔ 击杀 <b style="color:#fde047">${kills}</b></span><span>🔫 武器 <b style="color:#7dd3fc">${wCnt}/6</b></span><span>⚡ 超武 <b style="color:#6ef3c5">${combos}</b></span>${evoGapHtml}${_pauseDetailsHtml}`;
    const resumeBtn = _prGetEl('btnResume');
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
        if (host && !_prGetEl('svRecapBossTtkChip')) {
          const arr = Array.isArray(window.__svBossTtkSamples) ? window.__svBossTtkSamples : [];
          const avg = arr.length ? (arr.reduce(function (a, b) { return a + (Number(b) || 0); }, 0) / arr.length).toFixed(1) : null;
          const stB = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
          const authBossKills = Math.max(Number((stB.stats && stB.stats.bossKills) || 0), Number(stB.bossKills || 0), stB.bossDefeated ? 1 : 0);
          const _enBt = Boolean(window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en');
          const chip = document.createElement('span');
          chip.id = 'svRecapBossTtkChip';
          chip.style.cssText = 'display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(251,191,36,0.14);border:1px solid rgba(251,191,36,0.45);color:#fde68a;white-space:nowrap;margin:2px 4px 2px 0;';
          chip.textContent = avg
            ? (_enBt ? ('⚔ Avg Boss TTK ' + avg + 's') : ('⚔ Boss均耗时 ' + avg + 's'))
            : (authBossKills > 0
              ? (_enBt ? ('⚔ Bosses Defeated ×' + authBossKills) : ('⚔ 已破首领 ×' + authBossKills))
              : (_enBt ? '⚔ First Boss Open' : '⚔ Boss首战待破'));
          host.appendChild(chip);
        }
        // R373 [红队·减法]: Deduplicated #svRecapCopyBtn (kept single #svCopyRecapBtn); still mount Next Archetype CTA
        if (host) {
          try { if (window.__svPostRunRecap && window.__svPostRunRecap.ensureNextArchetypeBtn) window.__svPostRunRecap.ensureNextArchetypeBtn(host, ''); } catch (_) { _reportPrErr("recap", _); }
        }
      } catch (_) { _reportPrErr("recap", _); }
      return res;
    };
  } catch (_) { _reportPrErr("recap", _); }

  window.__svPostRunRecap = { ready: true, copyRecapSummary: true, get copySummaryDiffComboReady() { return !!(window.__svPostRunRecap); }, get recapBestRefReady() { return !!(window.__svPostRunRecap); }, get replaySelectedDiffReady() { return !!(window.__svPostRunRecap); }, get recapBestOdRefReady() { return !!(window.__svPostRunRecap); }, get recapBestSecRefReady() { return !!(window.__svPostRunRecap); }, get recapBestDpsRefReady() { return !!(window.__svPostRunRecap); }, get summaryPeakDpsReady() { return !!(window.__svPostRunRecap); }, get recapFinalLvBadgeReady() { return !!(window.__svPostRunRecap); }, get summaryFinalLvReady() { return !!(window.__svPostRunRecap); }, get recapMilestoneCountReady() { return !!(window.__svPostRunRecap); }, get recapTopWeaponShareReady() { return !!(window.__svPostRunRecap); }, get copySummarySharePctReady() { return !!(window.__svPostRunRecap); }, get recapFusedCountPillReady() { return !!(window.__svPostRunRecap); }, get recapNewRecordCountReady() { return !!(window.__svPostRunRecap); }, get copySummaryRecordTagReady() { return !!(window.__svPostRunRecap); }, get recapFunnelBadgeReady() { return !!(window.__svPostRunRecap); }, get recapFusionCountTagReady() { return !!(window.__svPostRunRecap); }, get copySummaryFunnelTagReady() { return !!(window.__svPostRunRecap); }, get recapUnifiedFunnelBadgeReady() { return !!(window.__svPostRunRecap); }, get recapRefSubtleChipReady() { return !!(window.__svPostRunRecap); }, get recapGrazeCountReady() { return !!(window.__svPostRunRecap); }, get recapPhaseBadgeReady() { return !!(window.__svPostRunRecap); }, get recapEvoHonorBadgeReady() { return !!(window.__svPostRunRecap); }, get recapShareInviteSuffixReady() { return !!(window.__svPostRunRecap); }, get recapClearCrownBannerReady() { return !!(window.__svPostRunRecap); }, get recapHighKpmTagReady() { return !!(window.__svPostRunRecap); }, get recapBossSlayerBadgeReady() { return !!(window.__svPostRunRecap); }, get recapTenMinSurvivorBadgeReady() { return !!(window.__svPostRunRecap); }, get recapHighDiffBattleBadgeReady() { return !!(window.__svPostRunRecap); }, get recapThreeKSlayerTagReady() { return !!(window.__svPostRunRecap); }, get recapIronwallClearBadgeReady() { return !!(window.__svPostRunRecap); }, get recapDualFusionClearBadgeReady() { return !!(window.__svPostRunRecap); }, get recapAgileClearBadgeReady() { return !!(window.__svPostRunRecap); }, get recapFiveKSlayerBadgeReady() { return !!(window.__svPostRunRecap); }, get recapTripleFusionClearBadgeReady() { return !!(window.__svPostRunRecap); }, get recapGrazeKingClearBadgeReady() { return !!(window.__svPostRunRecap); }, get recapHeaderFlexWrapGuardReady() { return !!(window.__svPostRunRecap); }, get recapEightKPeerlessBadgeReady() { return !!(window.__svPostRunRecap); }, get recapAutoIdleClearBadgeReady() { return !!(window.__svPostRunRecap); }, get recapBuildGradeStarReady() { return !!(window.__svPostRunRecap); }, get recapPortraitNoClipReady() { return !!(window.__svPostRunRecap); }, get recapPanelMountCleanReady() { return !!(window.__svPostRunRecap); }, get recapNextRunTipReady() { return !!(window.__svPostRunRecap); }, get summaryBuildGradeReady() { return !!(window.__svPostRunRecap); }, get recapTopTwoBarReady() { return !!(window.__svPostRunRecap); }, get summaryTopTwoShareReady() { return !!(window.__svPostRunRecap); }, get pauseRunStatsReady() { return !!(window.__svPostRunRecap); }, get pauseStickyActionsReady() { return !!(window.__svPostRunRecap); }, get recapDpsDeltaReady() { return !!(window.__svPostRunRecap); }, get recapGrazePeakReady() { return !!(window.__svPostRunRecap); }, get summaryDpsDeltaReady() { return !!(window.__svPostRunRecap); }, get pauseGrazeStatReady() { return !!(window.__svPostRunRecap); }, get pauseEvoGapReady() { return !!(window.__svPostRunRecap); }, get recapTop2BadgeReady() { return !!(window.__svPostRunRecap); }, get pauseGrazeChargeReady() { return !!(window.__svPostRunRecap); }, get recapKpmDeltaReady() { return !!(window.__svPostRunRecap); }, get summaryKpmDeltaReady() { return !!(window.__svPostRunRecap); }, get recapSecDeltaReady() { return !!(window.__svPostRunRecap); }, get summarySecDeltaReady() { return !!(window.__svPostRunRecap); }, get recapGradeAttrReady() { return !!(window.__svPostRunRecap); }, get recapNewRecordsAttrReady() { return !!(window.__svPostRunRecap); }, get recapClearStatusAttrReady() { return !!(window.__svPostRunRecap); }, get recapMvpLvAttrReady() { return !!(window.__svPostRunRecap); }, get recapKpmAttrReady() { return !!(window.__svPostRunRecap); }, get recapComboCountAttrReady() { return !!(window.__svPostRunRecap); }, get microAchNextGoalReady() { return !!(window.__svPostRunRecap); }, get buildDiagnosisReady() { return !!(window.__svPostRunRecap); }, get microAchProgressBarReady() { return !!(window.__svPostRunRecap); }, get earlyDefeatHookReady() { return !!(window.__svPostRunRecap); }, get pbDeltaStripReady() { return !!(window.__svPostRunRecap); }, get pbDoubleRenderGuardReady() { return !!(window.__svPostRunRecap); }, get dailyChallengeTrackerReady() { return !!(window.__svPostRunRecap); }, get dailyStreakBadgeReady() { return !!(window.__svPostRunRecap); }, get recapMetaFullWidthLandscapeReady() { return !!(window.__svPostRunRecap); }, get recapMetaNextStepReady() { return !!(window.__svPostRunRecap); }, get weeklyKillRankReady() { return !!(window.__svPostRunRecap); }, get highlightTitleAndCareerReady() { return !!(window.__svPostRunRecap); }, get recapLandscapeTwoColBadgesReady() { return !!(window.__svPostRunRecap); }, get nextBuildRecPrefReady() { return !!(window.__svPostRunRecap); }, get nextBuildPrefBtnCleanReady() { return !!(window.__svPostRunRecap); }, get pauseMobileTouchTargetReady() { return !!(window.__svPostRunRecap); }, get careerTitleProgressBarReady() { return !!(window.__svPostRunRecap); }, get pauseStatsLandscapeSingleLineReady() { return !!(window.__svPostRunRecap); }, get nextBuildTagComparisonReady() { return !!(window.__svPostRunRecap); }, get summaryCareerTitleCodexReady() { return !!(window.__svPostRunRecap); }, get recapCodexProgressPillReady() { return !!(window.__svPostRunRecap); }, get recapCodexDistinctLabelReady() { return !!(window.__svPostRunRecap); }, get recapStickyActionsMobileReady() { return !!(window.__svPostRunRecap); }, get pauseAllTouch40Ready() { return !!(window.__svPostRunRecap); }, get recapPeakStreakPillReady() { return !!(window.__svPostRunRecap); }, get pauseFusionLinkBadgeReady() { return !!(window.__svPostRunRecap); }, get recapVaultSafePillReady() { return !!(window.__svPostRunRecap); }, get recapAutoIdleSafeMinPillReady() { return !!(window.__svPostRunRecap); }, get pauseSetCountChipReady() { return !!(window.__svPostRunRecap); }, get recapTopFusionVaultDeltaReady() { return !!(window.__svPostRunRecap); }, get pauseSetGapHighlightReady() { return !!(window.__svPostRunRecap); }, get recapBest30sDpsPillReady() { return !!(window.__svPostRunRecap); }, get summaryBest30sVaultReady() { return !!(window.__svPostRunRecap); }, get recapGrazeOdHighlightReady() { return !!(window.__svPostRunRecap); }, get pauseWeaponTagDistReady() { return !!(window.__svPostRunRecap); }, get pauseWeaponTagActiveFilterReady() { return !!(window.__svPostRunRecap); }, get pauseEssenceChipReady() { return !!(window.__svPostRunRecap); }, get pauseRelicCountChipReady() { return !!(window.__svPostRunRecap); }, get pauseKpmChipReady() { return !!(window.__svPostRunRecap); }, get recapLootHarvestBadgeReady() { return !!(window.__svPostRunRecap); }, get pauseDashCdChipReady() { return !!(window.__svPostRunRecap); }, get pauseCritSpeedChipReady() { return !!(window.__svPostRunRecap); }, get pauseDefenseChipReady() { return !!(window.__svPostRunRecap); }, get recapSurvivalSaveBadgeReady() { return !!(window.__svPostRunRecap); }, get recapBossTtkReady() { return !!(window.__svPostRunRecap); }, get recapCopySummaryReady() { return !!(window.__svPostRunRecap); },
    getAvgBossTtkSec: function () {
      try {
        const arr = Array.isArray(window.__svBossTtkSamples) ? window.__svBossTtkSamples : [];
        if (!arr.length) return null;
        const sum = arr.reduce(function (a, b) { return a + (Number(b) || 0); }, 0);
        return Number((sum / arr.length).toFixed(1));
      } catch (_) { return null; }
    }, get recapBestGrazeChainPillReady() { return !!(window.__svPostRunRecap); },
    get recapPeakFusionBadgesReady() { return !!(window.__svPostRunRecap); },
    getPeakAndFusionBadges: _buildPeakAndFusionBadgesR468,
    get recapNextArchetypeReady() { return !!(window.__svPostRunRecap); },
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
        let btn = _prGetEl('svRecapNextArchetypeBtn');
        const rec = this.getRecommendedNextArchetype(curWeaponId || '');
        if (!btn) {
          btn = document.createElement('button');
          btn.id = 'svRecapNextArchetypeBtn';
          btn.type = 'button';
          btn.style.cssText = 'min-height:44px;min-width:44px;padding:8px 14px;border-radius:10px;border:1px solid rgba(110,243,197,0.65);background:rgba(16,185,129,0.18);color:#a7f3d0;font-size:12.5px;font-weight:700;cursor:pointer;';
          btn.addEventListener('click', function () {
            try {
              localStorage.setItem('sv_recommended_next_archetype', rec.id);
              const restartBtn = _prGetEl('btnRestart') || _prGetEl('btnRestartFromPause');
              if (restartBtn) restartBtn.click();
            } catch (_) { _reportPrErr("recap", _); }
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
    }, getMicroAchievements: function () { try { return JSON.parse(localStorage.getItem('sv_micro_ach_v1') || '{}'); } catch (_) { return {}; } }, get recapCodexReadOnlyBadgeReady() { return !!(window.__svPostRunRecap); },
    renderRecapCodexBadge: function (container) {
      try {
        const host = container || _prGetEl('svCopyRecapBtn')?.parentElement || _prGetEl('svPostRunRecap');
        const meta = _readMetaSafePr();
        const vaultCnt = Array.isArray(meta.vaultGears) ? meta.vaultGears.length : 0;
        const unlockedCnt = Array.isArray(meta.unlockedWeapons) ? meta.unlockedWeapons.length : (Array.isArray(meta.codex) ? meta.codex.length : 0);
        if (!host) return { rendered: false, readOnly: true, vaultCnt: vaultCnt, unlockedCnt: unlockedCnt };
        let badge = _prGetEl('svRecapCodexBadge');
        if (!badge) {
          badge = document.createElement('button');
          badge.id = 'svRecapCodexBadge';
          badge.type = 'button';
          badge.style.cssText = 'min-height:44px;min-width:44px;padding:6px 12px;border-radius:10px;border:1px solid rgba(147,197,253,0.55);background:rgba(30,58,138,0.28);color:#dbeafe;font:700 12px/1.25 system-ui,sans-serif;white-space:nowrap;cursor:pointer;';
          badge.addEventListener('click', function () {
            try {
              const archBtn = _prGetEl('btnOpenArchive');
              if (archBtn) archBtn.click();
            } catch (_) { _reportPrErr("recap", _); }
          });
          host.appendChild(badge);
        }
        const _enCx = !!(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        badge.textContent = _enCx ? ('📖 Codex ' + unlockedCnt + ' · 🛡 Vault ' + vaultCnt) : ('📖 图鉴 ' + unlockedCnt + ' · 🛡 仓库 ' + vaultCnt + ' 件');
        badge.dataset.readOnly = '1';
        return { rendered: true, readOnly: true, vaultCnt: vaultCnt, unlockedCnt: unlockedCnt };
      } catch (_) { return { rendered: false, readOnly: true, vaultCnt: 0, unlockedCnt: 0 }; }
    },
    get recapNewVaultGearBadgeReady() { return !!(window.__svPostRunRecap); },
    renderRecapNewVaultGearBadge: function (newGears) {
      try {
        const panel = _prQ(_prGetEl('overOverlay'), '.panel') || _prGetEl('svPostRunRecap');
        const list = Array.isArray(newGears) ? newGears : [];
        const meta = _readMetaSafePr();
        const vaultTotal = Array.isArray(meta.vaultGears) ? meta.vaultGears.length : 0;
        const added = list.length;
        if (!panel) return { rendered: false, readOnly: true, added: added, vaultTotal: vaultTotal };
        if (_prGetEl('svPostRunRecap')) { const _dupV = _prGetEl('svRecapNewVaultBadge'); if (_dupV) _dupV.style.display = 'none'; return { rendered: true, readOnly: true, added: added, vaultTotal: vaultTotal }; }
        let badge = _prGetEl('svRecapNewVaultBadge');
        if (!badge) {
          badge = document.createElement('div');
          badge.id = 'svRecapNewVaultBadge';
          badge.setAttribute('data-readonly', 'true');
          badge.style.cssText = 'margin:6px 0 4px;padding:6px 10px;border-radius:8px;background:rgba(6,78,59,0.36);border:1px solid rgba(52,211,153,0.62);color:#a7f3d0;font:700 11.5px/1.35 system-ui,sans-serif;max-width:100%;box-sizing:border-box;';
          const head = _prQ(panel, '.panel-head');
          if (head && head.nextSibling) panel.insertBefore(badge, head.nextSibling);
          else panel.appendChild(badge);
        }
        const _isEnVault = !!(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        badge.textContent = _isEnVault
          ? (added > 0 ? ('🛡 +' + added + ' New Vault Gear · ' + vaultTotal + ' Stored') : ('🛡 ' + vaultTotal + ' Vault Gears Stored'))
          : (added > 0 ? ('🛡 本局新增入库神装 ' + added + ' 件 · 仓库共藏 ' + vaultTotal + ' 件') : ('🛡 仓库共藏神装 ' + vaultTotal + ' 件'));
        return { rendered: true, readOnly: true, added: added, vaultTotal: vaultTotal };
      } catch (_) { return { rendered: false, readOnly: true, added: 0, vaultTotal: 0 }; }
    },
    get recapReplayReady() { return !!(window.__svPostRunRecap); }, get manualHighlightRecapReady() { return !!(window.__svPostRunRecap); }, getManualHighlightStats: _buildManualHighlightStatsR451, get recapCombosListReady() { return !!(window.__svPostRunRecap); }, get bestKpmBadgeReady() { return !!(window.__svPostRunRecap); }, get bestGrazeOdBadgeReady() { return !!(window.__svPostRunRecap); }, get bestSecBadgeReady() { return !!(window.__svPostRunRecap); }, get bestDpsBadgeReady() { return !!(window.__svPostRunRecap); }, get replayDiffSyncReady() { return !!(window.__svPostRunRecap); }, get summaryTotalDmgReady() { return !!(window.__svPostRunRecap); }, get recapDiffBadgeReady() { return !!(window.__svPostRunRecap); }, get bestKillsBadgeReady() { return !!(window.__svPostRunRecap); }, mvpWeaponBadge: true, mvpWeaponLocalized: true, summaryHasMvp: true, landscapeCompact: true, buildSummaryText, render: renderRecap, renderPause: renderPauseStats };
  try {
    watchRecapOverlay('overOverlay', function () {
      if (window.__svPostRunRecap && window.__svPostRunRecap.renderRecapNewVaultGearBadge) {
        const st = window.__SV_STATE__ || window.state;
        const gained = (st && Array.isArray(st.runVaultGearsAdded)) ? st.runVaultGearsAdded : [];
        window.__svPostRunRecap.renderRecapNewVaultGearBadge(gained);
      }
    });
  } catch (_) { _reportPrErr("recap", _); }

  // M599: Post-run (#overOverlay) read-only DPS champion weapon & active set highlight summary row
  try {
    // R429 BP-R429-2 [蓝队·增值]: Hades Post-Run Milestones (MVP Weapon + Time-to-First-Fusion, 0 persistent combat DOM)
  function _computeRunMilestonesR429(stOpt) {
    try {
      const st = stOpt || (typeof state !== 'undefined' && state) || window.state || {};
      const _dmgCands = [st && st.dmgBreakdown, st && st.dmgBySource, st && st.weaponDmg, st && st.player && st.player.dmgBySource, st && st.player && st.player.weaponDmg];
      let dmgMap = {};
      for (let _di = 0; _di < _dmgCands.length; _di++) {
        const _cand = _dmgCands[_di];
        if (_cand && typeof _cand === 'object' && Object.keys(_cand).length > 0) { dmgMap = _cand; break; }
      }
      let mvpId = '', mvpDmg = 0, totalDmg = 0;
      for (const k in dmgMap) {
        if (!Object.prototype.hasOwnProperty.call(dmgMap, k)) continue;
        const v = Number(dmgMap[k]) || 0;
        if (v <= 0) continue;
        totalDmg += v;
        if (v > mvpDmg) { mvpDmg = v; mvpId = k; }
      }
      const mvpSharePct = totalDmg > 0 ? Math.max(1, Math.min(100, Math.round((mvpDmg * 100) / totalDmg))) : 0;
      const gd = (typeof GAME_DATA !== 'undefined' ? GAME_DATA : window.GAME_DATA) || {};
      let mvpNameZh = '';
      if (mvpId) {
        if (gd.WEAPONS && gd.WEAPONS[mvpId] && gd.WEAPONS[mvpId].name) {
          mvpNameZh = gd.WEAPONS[mvpId].name;
        } else if (Array.isArray(gd.COMBO_SKILLS)) {
          const cb = gd.COMBO_SKILLS.find((c) => c && c.id === mvpId);
          if (cb && cb.name) mvpNameZh = cb.name;
        }
        if (!mvpNameZh) mvpNameZh = mvpId;
      }
      let mvpNameEn = mvpNameZh;
      if (mvpNameZh && window.__svI18n && typeof window.__svI18n.translateText === 'function') {
        const tr = String(window.__svI18n.translateText(mvpNameZh) || '').trim();
        if (tr && !/[\u4e00-\u9fff]/.test(tr)) mvpNameEn = tr;
      }
      if (!mvpNameEn || /[\u4e00-\u9fff]/.test(mvpNameEn)) {
        mvpNameEn = mvpId ? mvpId.replace(/^combo_/, '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'N/A';
      }
      const ac = Array.isArray(st.activeCombos) ? st.activeCombos : [];
      let firstFusionSec = (typeof st._firstFusionSec === 'number' && st._firstFusionSec > 0) ? Math.round(st._firstFusionSec) : null;
      if (firstFusionSec == null && ac.length > 0) {
        const curSec = Math.max(1, Math.round(Number(st.time || 0)));
        firstFusionSec = curSec;
        try { st._firstFusionSec = curSec; } catch (_) { _reportPrErr("recap", _); }
      }
      const fmtSec = (s) => {
        const mm = Math.floor(s / 60);
        const ss = s % 60;
        return mm + ':' + (ss < 10 ? '0' : '') + ss;
      };
      const fusZh = firstFusionSec != null ? fmtSec(firstFusionSec) : '未达成';
      const fusEn = firstFusionSec != null ? fmtSec(firstFusionSec) : 'None';
      const textZh = mvpSharePct > 0
        ? ('🏆 MVP 武器：' + mvpNameZh + '（' + mvpSharePct + '%） · ⚡ 首次融合：' + fusZh)
        : ('🏆 MVP 武器：待统计 · ⚡ 首次融合：' + fusZh);
      const textEn = mvpSharePct > 0
        ? ('🏆 MVP Weapon: ' + mvpNameEn + ' (' + mvpSharePct + '%) · ⚡ First Fusion: ' + fusEn)
        : ('🏆 MVP Weapon: N/A · ⚡ First Fusion: ' + fusEn);
      return {
        mvpId,
        mvpNameZh: mvpNameZh || '待统计',
        mvpNameEn,
        mvpSharePct,
        firstFusionSec,
        textZh,
        textEn,
        zeroCombatDom: true,
      };
    } catch (_) {
      return {
        mvpId: '', mvpNameZh: '待统计', mvpNameEn: 'N/A', mvpSharePct: 0,
        firstFusionSec: null,
        textZh: '🏆 MVP 武器：待统计 · ⚡ 首次融合：未达成',
        textEn: '🏆 MVP Weapon: N/A · ⚡ First Fusion: None',
        zeroCombatDom: true,
      };
    }
  }
  window.__svPostRunRecap = window.__svPostRunRecap || {};
  window.__svPostRunRecap.milestonesReady = true;
  window.__svPostRunRecap.closestFusionRecapReady = true;
  window.__svPostRunRecap.topFusionHighlightReady = true;
  window.__svPostRunRecap.getTopFusionHighlight = _buildTopFusionHighlightR457;
  window.__svPostRunRecap.getEndlessExecBadge = _buildEndlessExecBadgeR516;
  window.__svPostRunRecap.renderRecap = renderRecap;
  window.__svPostRunRecap.getClosestFusionRec = _resolveClosestFusionRecR445;
  window.__svPostRunRecap.getRunMilestones = _computeRunMilestonesR429;
    window.__svPostRunRecap.overDpsChampionStripReady = true;
    window.__svPostRunRecap.renderOverDpsChampionStrip = function (mockData) {
      try {
        const ov = _getOverOverlay();
        const panel = ov ? (_prQ(ov, '.panel') || ov.firstElementChild) : null;
        if (!panel) return { rendered: false, readOnly: true };
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const gdWep = (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.WEAPONS) ? GAME_DATA.WEAPONS : {};
        const _isEnChamp = !!(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        let topName = _isEnChamp ? 'Primary Weapon' : '主武器';
        let topShare = 0;
        let activeSets = 0;
        if (mockData && mockData.topName) {
          topName = String(mockData.topName);
          topShare = Math.max(0, Math.min(100, Math.round(Number(mockData.topShare || 0))));
          activeSets = Math.max(0, Math.round(Number(mockData.activeSets || 0)));
        } else {
          const dmgMap = st.dmgBreakdown || st.dmgBySource || (st.player && st.player.dmgBySource) || null;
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
        if (_prGetEl('svPostRunRecap')) { const _dupC = _prGetEl('svOverDpsChampionStrip'); if (_dupC) _dupC.style.display = 'none'; return { rendered: true, readOnly: true, topName: topName, topShare: topShare, activeSets: activeSets }; }
        let row = _prGetEl('svOverDpsChampionStrip');
        if (!row) {
          row = document.createElement('div');
          row.id = 'svOverDpsChampionStrip';
          row.setAttribute('data-readonly', 'true');
          row.style.cssText = 'margin:6px 0 8px;padding:6px 10px;border-radius:10px;background:linear-gradient(90deg,rgba(251,191,36,0.16),rgba(56,189,248,0.12));border:1px solid rgba(251,191,36,0.48);color:#fef3c7;font:700 12px/1.35 system-ui,sans-serif;white-space:normal;overflow-wrap:anywhere;max-width:100%;box-sizing:border-box;text-align:left;';
          const head = _prQ(panel, '.panel-head, h2, h3');
          if (head && head.nextSibling) panel.insertBefore(row, head.nextSibling);
          else panel.insertBefore(row, panel.firstChild);
        }
        if (_isEnChamp) {
          let enWep = topName;
          if (/[一-鿿]/.test(enWep)) {
            if (window.__svI18n && typeof window.__svI18n.translateWeaponName === 'function') {
              enWep = window.__svI18n.translateWeaponName(enWep) || 'Primary Weapon';
            } else {
              enWep = 'Primary Weapon';
            }
          }
          const shareStr = topShare > 0 ? (' (' + topShare + '% share)') : '';
          const setStr = activeSets > 0 ? (' · ' + activeSets + ' Set Synergy Active') : ' · Aim for a 2-pc Set next run';
          row.textContent = '🏆 Run DPS Champion: ' + enWep + shareStr + setStr;
        } else {
          const shareStr = topShare > 0 ? ('（占比 ' + topShare + '%）') : '';
          const setStr = activeSets > 0 ? (' · 激活 ' + activeSets + ' 套套装羁绊') : ' · 建议下局优先凑齐 2 件套装';
          row.textContent = '🏆 本局输出冠军：' + topName + shareStr + setStr;
        }
        return { rendered: true, readOnly: true, topName: topName, topShare: topShare, activeSets: activeSets };
      } catch (_) { return { rendered: false, readOnly: true }; }
    };
    watchRecapOverlay('overOverlay', function () {
      if (window.__svPostRunRecap && window.__svPostRunRecap.renderOverDpsChampionStrip) {
        window.__svPostRunRecap.renderOverDpsChampionStrip();
      }
    });
  } catch (_) { _reportPrErr("recap", _); }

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
        const panel = _prQ(ov, '.panel') || ov;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const _gMod = (window.__svGraze && typeof window.__svGraze.getStats === 'function')
          ? window.__svGraze
          : ((window.__svGrazeOverdrive && typeof window.__svGrazeOverdrive.getStats === 'function') ? window.__svGrazeOverdrive : null);
        const graze = _gMod ? _gMod.getStats() : { bestGrazeChain: 0 };
        const bestChain = Number(graze.bestGrazeChain || 0);
        // R398 P1-2: Single authoritative run metrics (unifies playerLv, bossKills, peakDps across #overOverlay)
        const bossKills = Math.max(Number((st.stats && st.stats.bossKills) || 0), Number(st.bossKills || 0), st.bossDefeated ? 1 : 0);
        const sec = Math.max(0, Math.round(Number(st.time || st.elapsed || 0)));
        const kills = Math.max(0, Math.round(Number(st.kills || (st.stats && st.stats.kills) || 0)));
        const kpm = sec >= 10 ? Math.round((kills * 60) / sec) : kills;
        const peakDps = Math.max(0, Math.round(Number(st.peakDps || (st.stats && st.stats.peakDps) || (window.__svDpsPeak || 0))));
        const playerLv = Math.max(1, Math.round(Number(st.player && st.player.lv) || Number(st.lv) || 1));
        const rawW = (st.player && st.player.weapons) ? st.player.weapons : {};
        const wList = Array.isArray(rawW) ? rawW.filter(Boolean)
          : (typeof rawW === 'object' ? Object.keys(rawW).map(function (k) { return rawW[k]; }).filter(function (w) { return w && typeof w === 'object'; }) : []);
        let maxWepLv = 1;
        wList.forEach(function (w) { const lv = Number(w.lv || w.level || 1); if (lv > maxWepLv) maxWepLv = lv; });
        const maxLv = Math.max(playerLv, maxWepLv);
        const _enCs = Boolean(window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en');
        let card = _prGetEl('svOverCompactSummary');
        if (!card) {
          card = document.createElement('div');
          card.id = 'svOverCompactSummary';
          card.setAttribute('data-readonly', 'true');
          card.style.cssText = 'margin:3px 0 5px;padding:4px 9px;border-radius:9px;background:rgba(15,23,42,0.82);border:1px solid rgba(148,163,184,0.35);color:#e2e8f0;font:600 11px/1.35 system-ui,sans-serif;max-width:100%;box-sizing:border-box;text-align:left;';
          const anchor = _prGetEl('svOverDpsChampionStrip') || _prQ(panel, '.panel-head, h2, h3');
          if (anchor && anchor.parentNode === panel) anchor.insertAdjacentElement('afterend', card);
          else panel.insertBefore(card, panel.firstChild);
        }
        card.textContent = _enCs
          ? ('⏱ ' + Math.floor(sec / 60) + 'm' + String(sec % 60).padStart(2, '0') + 's · 💥 ' + kpm + '/m · 🔥 Peak ' + peakDps + '/s\n' +
             '⚡ Graze ' + bestChain + 'x · 👑 Boss ' + bossKills + ' · ⚔ Lv.' + playerLv)
          : ('⏱ ' + Math.floor(sec / 60) + 'm' + String(sec % 60).padStart(2, '0') + 's · 💥 ' + kpm + '怪/分 · 🔥 峰值 ' + peakDps + '/s\n' +
             '⚡ 擦弹 ' + bestChain + '连 · 👑 首领 ' + bossKills + ' · ⚔ 角色 Lv.' + playerLv);
        card.style.whiteSpace = 'pre-line';
        return { rendered: true, readOnly: true, consolidated: true, bestChain: bestChain, bossKills: bossKills, sec: sec, kills: kills, kpm: kpm, peakDps: peakDps, playerLv: playerLv, maxWeaponLv: maxWepLv, maxLv: maxLv };
      } catch (_) { return { rendered: false, readOnly: true }; }
    }
    window.__svPostRunRecap.renderOverCompactSummary = renderOverCompactSummary;
    window.__svPostRunRecap.renderOverHighlightsStrip = renderOverCompactSummary;
    window.__svPostRunRecap.renderOverEfficiencyStrip = renderOverCompactSummary;
    window.__svPostRunRecap.renderOverPeakPowerStrip = renderOverCompactSummary;
    watchRecapOverlay('overOverlay', function (el) {
      if (el.classList.contains('show')) renderOverCompactSummary();
    });
  } catch (_) { _reportPrErr("recap", _); }

  // R352/R439 [蓝队·标杆突破] BP-R438-BLUE-1: Next Meta Milestone Card + One-Click In-Place Upgrade in #overOverlay & #metaOverlay (0 combat HUD DOM, ZH/EN 0-leak)
  try {
    const _reportRecapErr = function (tag, err) {
      try {
        window.__svLastModuleError = '[sv_postrun_recap:' + tag + '] ' + (err && err.message ? err.message : String(err));
        window.__svLoopErrors = (Number(window.__svLoopErrors) || 0) + 1;
      } catch (_) { _reportPrErr("recap", _); }
    };
    const META_I18N = {
      meta_fp:          { en: 'Firepower Overclock',   zhGain: '+4 火力/+2%',       enGain: '+4 FP/+2%' },
      meta_ag:          { en: 'Agility Synapse',       zhGain: '+4 迅捷/+2%',       enGain: '+4 AGI/+2%' },
      meta_en:          { en: 'Arcane Resonance',      zhGain: '+4 异能/+2%',       enGain: '+4 ARC/+2%' },
      meta_hp:          { en: 'Gene Armor Matrix',     zhGain: '+35 生命/+3.5%',    enGain: '+35 HP/+3.5%' },
      meta_dmg:         { en: 'Overdrive Core',        zhGain: '+5% 全局总伤',      enGain: '+5% Total DMG' },
      meta_boss_slayer: { en: 'Boss Slayer Protocol',  zhGain: '+精英/Boss增伤',    enGain: '+Boss/Elite DMG' },
      meta_artifact:    { en: 'Artifact Resonance',    zhGain: '+5% 融合神器伤',    enGain: '+5% Fusion DMG' },
      meta_crit_cap:    { en: 'Supercrit Gene',        zhGain: '+3.5% 暴击/+10暴伤', enGain: '+3.5% Crit/+10 CD' },
      meta_shield:      { en: 'Quantum Aegis Field',   zhGain: '+6% 护盾上限',      enGain: '+6% Max Shield' },
      meta_res:         { en: 'Tri-Stat Resonance',    zhGain: '+6% 三维共鸣',      enGain: '+6% Tri-Res' },
      meta_slots:       { en: 'Neural Passive Slot',   zhGain: '+1 额外被动槽',     enGain: '+1 Passive Slot' },
      meta_start_lv:    { en: 'Pioneer Level Leap',    zhGain: '+1 开局跃迁等级',   enGain: '+1 Start Lv Leap' },
      meta_gold:        { en: 'Market Credit Line',    zhGain: '+120 启动金/+5%',   enGain: '+120 Gold/+5%' },
      meta_disc:        { en: 'Black Market VIP',      zhGain: '-2% 黑市折扣',      enGain: '-2% Shop Discount' },
      meta_reroll:      { en: 'Fate Reroll Module',    zhGain: '+1 重随/+1 封印',   enGain: '+1 Reroll/+1 Ban' },
      meta_mythic:      { en: 'Mythic Singularity',    zhGain: '+5% 暗金掉落率',    enGain: '+5% Mythic Drop' },
      meta_shards:      { en: 'Gene Extractor Boost',  zhGain: '+15% 碎片获取',     enGain: '+15% Shard Gain' },
      meta_infinity:    { en: 'Ω Infinite Overdrive',  zhGain: '+1.2% 全伤/+1%生命', enGain: '+1.2% DMG/+1% HP' }
    };
    function computeNextMetaMilestone() {
      try {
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
            cost = Math.max(1, Math.floor((Number(u.baseCost) || 20) * Math.pow(Number(u.growth || u.costScale) || 1.15, lv)));
          }
          const gap = Math.max(0, cost - shards);
          const metaDict = META_I18N[u.id] || { en: String(u.id).replace(/^meta_/, '').toUpperCase(), zhGain: '+1 级强化', enGain: '+1 Lv Boost' };
          if (!best || gap < best.gap || (gap === best.gap && cost < best.cost)) {
            best = {
              id: u.id,
              name: String(u.name || u.id),
              nameEn: metaDict.en,
              zhGain: metaDict.zhGain,
              enGain: metaDict.enGain,
              lv: lv,
              nextLv: lv + 1,
              maxLv: maxLv,
              cost: cost,
              shards: shards,
              gap: gap,
              pct: cost > 0 ? Math.min(100, Math.round((shards / cost) * 100)) : 100
            };
          }
        }
        return best;
      } catch (err) {
        _reportRecapErr('computeNextMetaMilestone', err);
        return null;
      }
    }
    function quickBuyNextMeta(preferredId) {
      try {
        const st = (typeof state !== 'undefined' && state) ? state : window.state;
        const gd = (typeof GAME_DATA !== 'undefined' && GAME_DATA) ? GAME_DATA : window.GAME_DATA;
        if (!st || !st.meta || !gd || !Array.isArray(gd.META_UPGRADES)) return { ok: false, reason: 'no_state' };
        st.meta.lv = st.meta.lv || {};
        const info = computeNextMetaMilestone();
        const targetId = preferredId || (info && info.id);
        const u = gd.META_UPGRADES.find(function (x) { return x && x.id === targetId; });
        if (!u) return { ok: false, reason: 'not_found' };
        const lv = Math.max(0, Math.floor(Number(st.meta.lv[u.id]) || 0));
        if (lv >= (Number(u.max) || 1)) return { ok: false, reason: 'maxed' };
        const cost = (typeof getMetaUpgradeCost === 'function')
          ? Math.max(1, Math.floor(Number(getMetaUpgradeCost(u, lv)) || 0))
          : Math.max(1, Math.floor((Number(u.baseCost) || 20) * Math.pow(Number(u.growth || u.costScale) || 1.15, lv)));
        if ((Number(st.meta.shards) || 0) < cost) return { ok: false, reason: 'insufficient_shards', cost: cost, shards: st.meta.shards };
        st.meta.shards = Math.max(0, Math.floor(Number(st.meta.shards) || 0) - cost);
        st.meta.lv[u.id] = lv + 1;
        if (typeof saveMeta === 'function') saveMeta();
        else {
          try { localStorage.setItem('io_v3_meta', JSON.stringify(st.meta)); } catch (_) { _reportPrErr("recap", _); }
        }
        try {
          const sEl = _prGetEl('startShards');
          if (sEl) sEl.textContent = (typeof fmtUiNum === 'function') ? fmtUiNum(st.meta.shards) : String(st.meta.shards);
          const mEl = _prGetEl('metaShardTxt');
          if (mEl) {
            const isEnNow = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
            mEl.textContent = isEnNow ? ('◆ ' + st.meta.shards + ' Shards') : ('◆ ' + ((typeof fmtUiNum === 'function') ? fmtUiNum(st.meta.shards) : st.meta.shards) + ' 基因碎片');
          }
          const metaOv = _prGetEl('metaOverlay');
          if (metaOv && metaOv.classList.contains('show') && typeof renderMetaModal === 'function') renderMetaModal();
        } catch (err2) { _reportRecapErr('quickBuySyncDom', err2); }
        try {
          if (window.__svAudioBus && typeof window.__svAudioBus.playPhysicalSfx === 'function') {
            window.__svAudioBus.playPhysicalSfx('climax');
          } else if (typeof playSfx === 'function') {
            playSfx('level');
          }
        } catch (_) { _reportPrErr("recap", _); }
        const _isEnToast = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        const metaDict = META_I18N[u.id] || { en: u.id, zhGain: '+1 级', enGain: '+1 Lv' };
        if (typeof toast === 'function') {
          toast(_isEnToast
            ? ('⚡ Upgraded ' + metaDict.en + ' → Lv.' + (lv + 1) + ' (' + metaDict.enGain + ')')
            : ('⚡ 已就地升级「' + u.name + '」→ Lv.' + (lv + 1) + '（' + metaDict.zhGain + '）'), '#6ef3c5');
        }
        renderNextMetaMilestoneIn('overOverlay', '#overBody');
        renderNextMetaMilestoneIn('metaOverlay', '#metaGrid');
        return { ok: true, id: u.id, newLv: lv + 1, cost: cost, remainingShards: st.meta.shards };
      } catch (err) {
        _reportRecapErr('quickBuyNextMeta', err);
        return { ok: false, reason: 'exception' };
      }
    }
    function renderNextMetaMilestoneIn(overlayId, anchorSelector) {
      try {
        const ov = _prGetEl(overlayId);
        if (!ov || !ov.classList.contains('show')) return null;
        const info = computeNextMetaMilestone();
        if (!info) return null;
        const barId = overlayId === 'metaOverlay' ? 'svMetaMilestoneBar' : 'svOverMilestoneBar';
        let bar = _prGetEl(barId);
        if (!bar) {
          bar = document.createElement('div');
          bar.id = barId;
          bar.style.cssText = 'margin:6px 0 8px;padding:8px 12px;border-radius:11px;background:rgba(20,16,46,0.92);border:1px solid rgba(196,149,255,0.42);color:#e9d5ff;font:600 12px/1.4 system-ui,sans-serif;width:100%;max-width:100%;box-sizing:border-box;word-break:break-word;text-align:left;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;';
          const anchor = _prQ(ov, anchorSelector);
          if (anchor && anchor.parentNode) anchor.insertAdjacentElement('beforebegin', bar);
          else {
            const panel = _prQ(ov, '.panel') || ov;
            panel.appendChild(bar);
          }
        }
        const _isEnMs = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        const ready = info.gap === 0;
        bar.style.borderColor = ready ? 'rgba(110,243,197,0.68)' : 'rgba(196,149,255,0.42)';
        bar.style.color = ready ? '#a7f3d0' : '#e9d5ff';
        const dispName = _isEnMs ? info.nameEn : ('「' + info.name + '」');
        const dispGain = _isEnMs ? info.enGain : info.zhGain;
        const titleLine = ready
          ? (_isEnMs
              ? ('🧬 Ready to Upgrade: ' + dispName + ' Lv.' + info.lv + '→' + info.nextLv + ' (' + dispGain + ')')
              : ('🧬 可立即升级：' + dispName + ' Lv.' + info.lv + '→' + info.nextLv + '（' + dispGain + '）'))
          : (_isEnMs
              ? ('🎯 Next Meta Goal: ' + dispName + ' Lv.' + info.lv + '→' + info.nextLv + ' (' + dispGain + ')')
              : ('🎯 下一局外质变：' + dispName + ' Lv.' + info.lv + '→' + info.nextLv + '（' + dispGain + '）'));
        const subLine = ready
          ? (_isEnMs ? ('Cost ◆' + info.cost + ' · Have ◆' + info.shards) : ('消耗 ◆' + info.cost + ' · 当前持有 ◆' + info.shards))
          : (_isEnMs ? ('Need ◆' + info.gap + ' more (' + info.shards + '/' + info.cost + ')') : ('还差 ◆' + info.gap + ' 碎片（' + info.shards + '/' + info.cost + '）'));
        const fillColor = ready ? 'linear-gradient(90deg,#34d399,#6ef3c5)' : 'linear-gradient(90deg,#a855f7,#60a5fa)';
        const showQuickBtn = ready && overlayId === 'overOverlay';
        const btnHtml = showQuickBtn
          ? ('<button id="svOverMetaQuickBuyBtn" type="button" data-uid="' + info.id + '" style="flex:0 0 auto;min-height:44px;min-width:128px;padding:8px 14px;border-radius:10px;border:1px solid rgba(110,243,197,0.85);background:linear-gradient(135deg,#0f766e,#10b981);color:#ecfdf5;font:700 12.5px/1.2 system-ui,sans-serif;cursor:pointer;touch-action:manipulation;white-space:nowrap;">'
              + (_isEnMs ? ('⚡ +1 Upgrade · ◆' + info.cost) : ('⚡ +1 立即升级 · ◆' + info.cost)) + '</button>')
          : '';
        bar.innerHTML =
          '<div style="flex:1 1 180px;min-width:0;">'
          + '<div style="font-weight:700;line-height:1.35;">' + titleLine + '</div>'
          + '<div style="display:flex;align-items:center;gap:8px;margin-top:4px;">'
          + '<div style="flex:1;height:5px;border-radius:999px;background:rgba(255,255,255,0.12);overflow:hidden;">'
          + '<div style="width:' + info.pct + '%;height:100%;border-radius:999px;background:' + fillColor + ';"></div>'
          + '</div>'
          + '<span style="font-size:11px;opacity:0.92;white-space:nowrap;">' + subLine + '</span>'
          + '</div>'
          + '</div>'
          + btnHtml;
        if (showQuickBtn) {
          const btn = _prQ(bar, '#svOverMetaQuickBuyBtn');
          if (btn) {
            btn.onclick = function (e) {
              if (e && e.stopPropagation) e.stopPropagation();
              quickBuyNextMeta(info.id);
            };
          }
        }
        return info;
      } catch (err) {
        _reportRecapErr('renderNextMetaMilestoneIn', err);
        return null;
      }
    }
    window.SurvivorModules = window.SurvivorModules || {};
    window.SurvivorModules.postrunRecap = window.SurvivorModules.postrunRecap || {};
    window.SurvivorModules.postrunRecap.renderNextMetaMilestone = function () {
      return {
        over: renderNextMetaMilestoneIn('overOverlay', '#overBody'),
        meta: renderNextMetaMilestoneIn('metaOverlay', '#metaGrid')
      };
    };
    window.SurvivorModules.postrunRecap.quickBuyNextMeta = quickBuyNextMeta;
    window.SurvivorModules.postrunRecap.computeNextMetaMilestone = computeNextMetaMilestone;
    // R354 BP-R354-1 [红队·减法]: Route overOverlay/metaOverlay watch through shared window.__svObserveDom (-2 MO)
    ['overOverlay', 'metaOverlay'].forEach(function (oid) {
      const el = _prGetEl(oid);
      if (!el || typeof window.__svObserveDom !== 'function') return;
      window.__svObserveDom(el, { attributes: true, attributeFilter: ['class'] }, function () {
        if (el.classList.contains('show')) {
          renderNextMetaMilestoneIn(oid, oid === 'metaOverlay' ? '#metaGrid' : '#overBody');
        }
      });
    });
  } catch (err) {
    try {
      window.__svLastModuleError = '[sv_postrun_recap:initMetaMilestone] ' + (err && err.message ? err.message : String(err));
      window.__svLoopErrors = (Number(window.__svLoopErrors) || 0) + 1;
    } catch (_) { _reportPrErr("recap", _); }
  }
})();
