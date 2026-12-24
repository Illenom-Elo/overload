/**
 * Overload: Chibi-Dungeon — M5_R60 Settings Save Health Snapshot & Active Mod Impact Summary Bar
 * Mounts #ddSettingsSaveSummaryBar inside #settingsModal showing live save progress,
 * storage footprint (KB), classified Mod/Difficulty rule profile, and a >=44px 1-tap
 * Copy Save JSON backup button for mobile/desktop players.
 * Zero MutationObserver, zero backdrop-filter, zero system emojis, live ZH/EN sync, mobile-safe layout.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddSettingsSaveSummaryStyles';
  var BAR_ID = 'ddSettingsSaveSummaryBar';
  var COPY_BTN_ID = 'btnQuickCopySaveJson';
  var STATUS_ID = 'ddCopySaveStatus';
  var SAVE_KEY = 'overload_dd_rpg_save_v1';
  var _lastMountState = null;
  var _langListenerBound = false;

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolveIsEn(explicitIsEn, gState) {
    if (typeof explicitIsEn === 'boolean') return explicitIsEn;
    if (gState && typeof gState.lang === 'string' && gState.lang) return /^en/i.test(gState.lang);
    if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
    if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) {
      return /^en/i.test(document.documentElement.lang);
    }
    return false;
  }

  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '#' + BAR_ID + '{display:flex;flex-direction:column;gap:6px;padding:8px 14px;background:rgba(15,23,42,0.92);border-bottom:1px solid rgba(250,204,21,0.24);box-sizing:border-box;max-width:100%;}',
      '.dd-ss-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}',
      '.dd-ss-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:700;background:rgba(30,41,59,0.9);border:1px solid rgba(148,163,184,0.28);color:#e2e8f0;white-space:nowrap;}',
      '.dd-ss-chip.gold{color:#fde047;border-color:rgba(250,204,21,0.42);}',
      '.dd-ss-chip.vanilla{color:#86efac;border-color:rgba(74,222,128,0.45);}',
      '.dd-ss-chip.bloodmoon{color:#fda4af;border-color:rgba(244,63,94,0.5);background:rgba(136,19,55,0.35);}',
      '.dd-ss-chip.modfarm{color:#7dd3fc;border-color:rgba(56,189,248,0.48);background:rgba(12,74,110,0.35);}',
      '.dd-ss-chip.custom{color:#f5d0fe;border-color:rgba(192,132,252,0.45);}',
      '.dd-ss-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}',
      '.dd-ss-muls{font-size:11px;color:#cbd5e1;font-weight:600;}',
      '#' + COPY_BTN_ID + '{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:44px;padding:0 12px;border-radius:9px;border:1px solid rgba(250,204,21,0.48);background:rgba(113,63,18,0.42);color:#fef08a;font-size:12px;font-weight:800;cursor:pointer;box-sizing:border-box;white-space:nowrap;}',
      '#' + COPY_BTN_ID + ':hover{background:rgba(133,77,14,0.68);color:#fff;}',
      '#' + STATUS_ID + '{font-size:11px;font-weight:700;color:#86efac;}'
    ].join('');
    document.head.appendChild(st);
  }

  function classifyModProfile(ms) {
    var m = ms || {};
    var hp = Number(m.enemyHpMul != null ? m.enemyHpMul : 1);
    var dmg = Number(m.enemyDmgMul != null ? m.enemyDmgMul : 1);
    var str = Number(m.stressGainMul != null ? m.stressGainMul : 1);
    var loot = Number(m.lootMul != null ? m.lootMul : 1);
    var torch = Number(m.torchDrainMul != null ? m.torchDrainMul : 1);

    var isVanilla = Math.abs(hp - 1) < 0.01 && Math.abs(dmg - 1) < 0.01 && Math.abs(str - 1) < 0.01 && Math.abs(loot - 1) < 0.01 && Math.abs(torch - 1) < 0.01 && m.deathsDoorGrace !== false && !m.noHeartAttack;
    if (isVanilla) return { id: 'vanilla', zh: '原版平衡', en: 'Vanilla Balance' };

    if (hp >= 1.15 || dmg >= 1.15 || str >= 1.15 || m.deathsDoorGrace === false) {
      return { id: 'bloodmoon', zh: '血月硬核', en: 'Bloodmoon Hardcore' };
    }
    if (loot >= 1.25 || hp <= 0.9 || dmg <= 0.9 || torch === 0 || m.noHeartAttack) {
      return { id: 'modfarm', zh: '爽刷福利', en: 'Relaxed Loot Mod' };
    }
    return { id: 'custom', zh: '自定义规则', en: 'Custom Rules' };
  }

  function readRawSave(overrideStr) {
    if (typeof overrideStr === 'string') return overrideStr;
    try {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(SAVE_KEY) || '';
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return '';
  }

  function computeSaveSnapshot(gState, ms, rawSaveOverride) {
    var g = gState || {};
    var m = ms || {};
    var raw = readRawSave(rawSaveOverride);
    var bytes = raw ? raw.length : 0;
    var saveKb = Math.round((bytes / 1024) * 10) / 10;
    return {
      week: Math.max(1, Number(g.week || 1)),
      rosterCount: Array.isArray(g.roster) ? g.roster.length : 0,
      vaultCount: Array.isArray(g.vault) ? g.vault.length : 0,
      gold: Math.max(0, Math.round(Number(g.gold || 0))),
      ore: Math.max(0, Math.round(Number((g.forgeOre != null ? g.forgeOre : g.ore) || 0))),
      heirlooms: Math.max(0, Math.round(Number(g.heirlooms || 0))),
      saveBytes: bytes,
      saveKb: saveKb,
      profile: classifyModProfile(m),
      enemyHpMul: Number(m.enemyHpMul != null ? m.enemyHpMul : 1),
      enemyDmgMul: Number(m.enemyDmgMul != null ? m.enemyDmgMul : 1),
      lootMul: Number(m.lootMul != null ? m.lootMul : 1)
    };
  }

  function renderSummaryHtml(snap, isEn) {
    var en = !!isEn;
    var prof = snap.profile || { id: 'vanilla', zh: '原版平衡', en: 'Vanilla Balance' };
    var mulText = en
      ? ('HP ' + snap.enemyHpMul.toFixed(2) + '× · DMG ' + snap.enemyDmgMul.toFixed(2) + '× · Loot ' + snap.lootMul.toFixed(2) + '×')
      : ('敌血 ' + snap.enemyHpMul.toFixed(2) + '× · 敌伤 ' + snap.enemyDmgMul.toFixed(2) + '× · 掉率 ' + snap.lootMul.toFixed(2) + '×');

    return (
      '<div class="dd-ss-row">' +
        '<span class="dd-ss-chip">' + (en ? ('Week ' + snap.week) : ('第 ' + snap.week + ' 周')) + '</span>' +
        '<span class="dd-ss-chip">' + (en ? (snap.rosterCount + ' Heroes') : (snap.rosterCount + ' 名英雄')) + '</span>' +
        '<span class="dd-ss-chip">' + (en ? (snap.vaultCount + ' Vault') : ('仓库 ' + snap.vaultCount + ' 件')) + '</span>' +
        '<span class="dd-ss-chip gold">' + (en ? (snap.gold + 'G') : ('金 ' + snap.gold)) + '</span>' +
        '<span class="dd-ss-chip">' + (en ? ('Ore ' + snap.ore) : ('铁 ' + snap.ore)) + '</span>' +
        '<span class="dd-ss-chip">' + (en ? ('Crest ' + snap.heirlooms) : ('宝 ' + snap.heirlooms)) + '</span>' +
        '<span class="dd-ss-chip">' + snap.saveKb.toFixed(1) + ' KB</span>' +
      '</div>' +
      '<div class="dd-ss-foot">' +
        '<div class="dd-ss-row">' +
          '<span class="dd-ss-chip ' + escHtml(prof.id) + '">' + escHtml(en ? prof.en : prof.zh) + '</span>' +
          '<span class="dd-ss-muls">' + escHtml(mulText) + '</span>' +
          '<span id="' + STATUS_ID + '" aria-live="polite"></span>' +
        '</div>' +
        '<button type="button" id="' + COPY_BTN_ID + '" aria-label="' + (en ? 'Copy save JSON backup' : '一键复制存档备份') + '" title="' + (en ? 'Copy save JSON backup' : '一键复制存档备份') + '">' + (en ? 'Copy Save JSON' : '一键复制存档') + '</button>' +
      '</div>'
    );
  }

  function ensureLangListener() {
    if (_langListenerBound || typeof window === 'undefined' || !window.addEventListener) return;
    _langListenerBound = true;
    window.addEventListener('dd:lang-changed', function (ev) {
      if (!_lastMountState) return;
      var bar = typeof document !== 'undefined' ? document.getElementById(BAR_ID) : null;
      if (!bar) return;
      var lg = ev && ev.detail && ev.detail.lang ? ev.detail.lang : (global.__DD_LANG__ || 'zh');
      mount(_lastMountState.gState, _lastMountState.ms, /^en/i.test(String(lg)));
    });
  }

  function mount(gState, ms, isEn) {
    if (typeof document === 'undefined') return null;
    var modal = document.getElementById('settingsModal');
    var body = document.getElementById('settingsBody');
    if (!modal || !body || !body.parentNode) return null;
    injectStyles();
    ensureLangListener();

    var en = resolveIsEn(isEn, gState);
    _lastMountState = { gState: gState, ms: ms };

    var sheet = body.parentNode;
    var bar = document.getElementById(BAR_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = BAR_ID;
      sheet.insertBefore(bar, body);
    }

    var snap = computeSaveSnapshot(gState, ms);
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', en ? 'Save snapshot and active rule summary' : '存档概览与当前规则状态');
    bar.innerHTML = renderSummaryHtml(snap, en);

    var copyBtn = document.getElementById(COPY_BTN_ID);
    if (copyBtn) {
      copyBtn.onclick = function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7, pitchMul: 1.08 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        var raw = readRawSave() || JSON.stringify(gState || {});
        var kb = (raw.length / 1024).toFixed(1);
        var statusEl = document.getElementById(STATUS_ID);
        var doneMsg = en ? ('Copied (' + kb + ' KB)') : ('已复制 (' + kb + ' KB)');
        var fallbackCopy = function (text) {
          try {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
          } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        };
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(raw).catch(function () { fallbackCopy(raw); });
          } else {
            fallbackCopy(raw);
          }
        } catch (_) { fallbackCopy(raw); }
        if (statusEl) statusEl.textContent = doneMsg;
      };
    }
    return snap;
  }

  global.DDSettingsSaveSummary = {
    version: 'm5_r60',
    classifyModProfile: classifyModProfile,
    computeSaveSnapshot: computeSaveSnapshot,
    renderSummaryHtml: renderSummaryHtml,
    mount: mount
  };
})(typeof window !== 'undefined' ? window : globalThis);
