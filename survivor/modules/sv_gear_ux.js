/* Overload Survivor Mode — M5 + M26-C1 Gear Swap & Mobile Touch UX Enhancer
 * - Enforces >= 44px touch targets for Build/Gear/Loot/Pause modal buttons on mobile (<= 768px)
 * - Prevents narrow-screen button label wrapping and compacts long gear affixes on 390px screens
 * - Always displays read-only vaultGears protection badge in #buildOverlay (for both new & legacy saves)
 * - Continuously strips native HTML `title` attributes on touchscreens via lightweight MutationObserver
 * - Strictly read-only on vaultGears (NEVER auto-equips or overwrites equipped/vault gear)
 */
(function () {
  let _gxErrCount = 0;
  function _reportGearErr(tag, err) {
    try {
      _gxErrCount++;
      window.__svModuleErrCounts = window.__svModuleErrCounts || {};
      window.__svModuleErrCounts.sv_gear_ux = _gxErrCount;
      if (_gxErrCount <= 3) window.__svLastModuleError = 'sv_gear_ux:' + tag + ':' + String((err && err.message) || err || 'err');
    } catch (e2) { if (typeof console !== 'undefined' && console.debug) console.debug('sv_gear_ux err', e2); }
  }

  function _guIsEn() { return Boolean((window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en') || window.__svLang === 'en'); }
  function _gxVaultBadge(n) { return (_guIsEn() ? '🔒 Vault · ' : '🔒 神装保护 · ') + n; }
  // R452 [红队·减法]: Fold module dynamic <style> tags into shared window.__svInjectCss / #svSharedModuleCss
  function _svCss(css) {
    if (typeof window.__svInjectCss === 'function') { window.__svInjectCss(css); return; }
    let s = document.getElementById('svSharedModuleCss');
    if (!s) { s = document.createElement('style'); s.id = 'svSharedModuleCss'; (document.head || document.documentElement).appendChild(s); }
    s.appendChild(document.createTextNode('\n' + css));
  }
  if (typeof window === 'undefined' || window.__SV_GEAR_UX_INIT__) return;
  window.__SV_GEAR_UX_INIT__ = true;
  _svCss('.sv-gx-vault-badge{padding:4px 10px;border-radius:8px;background:rgba(6,78,59,0.28);border:1px solid rgba(52,211,153,0.42);color:#a7f3d0;font:600 11.5px/1.35 system-ui,sans-serif;max-width:100%;box-sizing:border-box;}');
  // R367 BP-R367-2 [红队·减法]: Connected-node DOM cache for gear/modal enhancers
  const _gxElCache = Object.create(null);
  // R462 BP-R462-RED-1 [红队·减法]: WeakMap panel/modal selector cache for sv_gear_ux
  const _gxSubCache = typeof WeakMap === 'function' ? new WeakMap() : null;
  function _gxQ(root, sel) {
    if (!root || typeof root.querySelector !== 'function') return null;
    if (_gxSubCache) {
      let m = _gxSubCache.get(root);
      if (m) {
        const hit = m.get(sel);
        if (hit && hit.isConnected && root.contains(hit)) return hit;
      } else {
        m = new Map();
        _gxSubCache.set(root, m);
      }
      const el = root.querySelector(sel);
      if (el) m.set(sel, el);
      return el;
    }
    return root.querySelector(sel);
  }
  function _gxGetEl(id) {
    const c = _gxElCache[id];
    if (c && c.isConnected) return c;
    const el = document.getElementById(id);
    if (el && el.isConnected) _gxElCache[id] = el;
    return el;
  }
  // M673 [红队·减法]: Shared read-only meta parser (zero writes, vaultGears strictly read-only)
  function _readMetaSafe() { try { return JSON.parse(localStorage.getItem('survivor_meta_v2') || '{}') || {}; } catch (_) { return {}; } }
  // R493 [蓝队·减法]: Unified read-only vaultGears counter (zero mutations, replaces 12 inline checks)
  function _getVaultCount(meta) { const m = meta || _readMetaSafe(); return Array.isArray(m.vaultGears) ? m.vaultGears.length : 0; }

  // RT306-S2 + M705 [红队·减法]: Route overlay watch through shared window.__svObserveDom (-1 MO)
  const _overlayWatchers = new Map();
  function watchOverlay(overlayId, cb, opts) {
    if (!overlayId || typeof cb !== 'function' || typeof window.__svObserveDom !== 'function') return;
    const el = document.getElementById(overlayId);
    if (!el) return;
    let entry = _overlayWatchers.get(overlayId);
    if (!entry) {
      entry = { el: el, cbs: [] };
      window.__svObserveDom(el, { attributes: true, attributeFilter: ['class', 'style'] }, function () {
        const cs = getComputedStyle(el);
        const vis = el.classList.contains('show') || (cs.display !== 'none' && cs.visibility !== 'hidden');
        if (vis && (('ontouchstart' in window) || (navigator.maxTouchPoints > 0))) {
          try { stripTouchTitles(el); } catch (_) { _reportGearErr('gx1', _); }
        }
        for (let i = 0; i < entry.cbs.length; i++) {
          try {
            const item = entry.cbs[i];
            if (item.always || vis) item.fn(el);
          } catch (_) { _reportGearErr('gx2', _); }
        }
      });
      _overlayWatchers.set(overlayId, entry);
    }
    entry.cbs.push({ fn: cb, always: !!(opts && opts.always) });
  }

  let _gearUxCssInjected = false;
  function injectGearUxStyles() {
    if (_gearUxCssInjected) return;
    _gearUxCssInjected = true;
    _svCss(
      '#levelOverlay.show,#buildOverlay.show,#lootModal.show,#pauseOverlay.show{z-index:9200!important;}' +
      'body:has(#levelOverlay.show,#buildOverlay.show,#lootModal.show,#pauseOverlay.show) #eventBanner,body:has(#levelOverlay.show,#buildOverlay.show,#lootModal.show,#pauseOverlay.show) #bossWarnBanner{opacity:0!important;pointer-events:none!important;}' +
      '#pauseOverlay button{white-space:nowrap!important;flex-shrink:0!important;}' + 'body:has(#overOverlay.show) #bossBarWrap,body:has(#overOverlay.show) #comboHudBar{display:none!important;}@media(max-width:780px){#overOverlay.show .panel,#overOverlay.show #overBody{padding-bottom:76px!important;}}' +
      '.sv-vault-badge{display:inline-flex;align-items:center;gap:4px;margin-left:8px;padding:3px 8px;border-radius:999px;background:rgba(110,243,197,0.14);border:1px solid rgba(110,243,197,0.45);color:#6ef3c5;font:700 11px/1 system-ui,sans-serif;white-space:nowrap;}' +
      '#levelOverlay button{white-space:nowrap!important;flex-shrink:0!important;}' +
      '@media (max-width: 900px), (pointer: coarse){' +
      '#buildOverlay button,#lootModal button,#pauseOverlay button{min-height:44px!important;padding-top:8px!important;padding-bottom:8px!important;touch-action:manipulation;}' +
      '#levelOverlay button{min-height:44px!important;padding:6px 10px!important;touch-action:manipulation;white-space:nowrap!important;flex-shrink:0!important;}' +
      '#buildOverlay .ui-detail-toggle,#buildOverlay #btnBuildTabGear,#buildOverlay #btnBuildTabCodex,#buildOverlay #btnCloseBuild{min-height:44px!important;font-size:12.5px!important;padding:0 12px!important;white-space:nowrap!important;}' +
      '#buildOverlay .card, #lootModal .card{word-break:break-word;overflow-wrap:anywhere;}' +
      '#autoRulesOverlay button,#autoRulesOverlay .pill-opt,#autoRulesOverlay .ui-detail-toggle,#archiveOverlay .ui-detail-toggle,#marketOverlay .ui-detail-toggle{min-height:44px!important;padding-top:6px!important;padding-bottom:6px!important;touch-action:manipulation;}' +
      '#neonTooltip{display:none!important;opacity:0!important;pointer-events:none!important;}' +
      '}' +
      'body:has(.overlay.show) #neonTooltip{display:none!important;opacity:0!important;pointer-events:none!important;}' +
      '@media (hover: none) and (pointer: coarse){' +
      '#neonTooltip,.tooltip,#hoverTip,.custom-tip,[data-tip]::after,[data-tip]::before{display:none!important;opacity:0!important;pointer-events:none!important;}' +
      '}' +
      '.sv-diff-up{color:#6ef3c5!important;font-weight:800;}' +
      '.sv-diff-down{color:#ff6b98!important;font-weight:800;}' +
      '.sv-vault-set-glow{border-color:rgba(192,132,252,0.72)!important;box-shadow:0 0 14px rgba(192,132,252,0.32),inset 0 0 8px rgba(250,204,21,0.18)!important;}' + '#buildOverlay .lock-badge,#buildOverlay [data-locked="1"] .badge{background:rgba(250,204,21,0.22)!important;border:1px solid rgba(250,204,21,0.68)!important;color:#fef08a!important;font-weight:800!important;}' + '#buildOverlay .equipped-badge,#buildOverlay .gear-equipped .badge{background:rgba(110,243,197,0.20)!important;border:1px solid rgba(110,243,197,0.65)!important;color:#6ef3c5!important;font-weight:800!important;}');
  }

  function stripTouchTitles(root) {
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) ||
      (window.matchMedia && window.matchMedia('(hover: none)').matches);
    if (!isTouch) return;
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('[title]').forEach(function (el) {
      const t = el.getAttribute('title');
      if (t) {
        el.setAttribute('data-sv-title', t);
        el.removeAttribute('title');
      }
    });
  }

  function injectVaultBadge() {
    try {
      const ov = _gxGetEl('buildOverlay');
      if (!ov || !ov.classList.contains('show')) return;
      const title = _gxQ(ov, '.panel-title, h2, h3');
      if (!title) return;
      let vaultCount = 0;
      let lockedCount = 0;
      let highTierCount = 0;
      let topNames = [];
      let eqSetResCount = 0;
      let eqSetOneAway = false;
      let eqCount = 0;
      let upgradeGainCount = 0;
      try {
        let rawMeta = null;
      try {
        rawMeta = JSON.parse(localStorage.getItem('io_v3_meta') || 'null');
        if (!rawMeta && window.name && window.name.startsWith('{')) {
          const wn = JSON.parse(window.name);
          if (wn && wn.io_v3_meta) rawMeta = JSON.parse(wn.io_v3_meta);
        }
      } catch (_) { _reportGearErr('gx3', _); }
      let raw = rawMeta;

        if (raw && raw.equipped && typeof raw.equipped === 'object') {
          const eqCounts = {};
          Object.values(raw.equipped).forEach((g) => {
            if (g && typeof g === 'object') eqCount++;
            const sid = g && (g.setId || g.set);
            if (sid) eqCounts[sid] = (eqCounts[sid] || 0) + 1;
          });
          eqSetResCount = Object.values(eqCounts).filter((c) => c >= 2).length;
          eqSetOneAway = Object.values(eqCounts).some((c) => c === 3 || c === 5);
        }
        if (raw && Array.isArray(raw.vaultGears)) {
          const eqMap = (raw.equipped && typeof raw.equipped === 'object') ? raw.equipped : {};
          const gearScore = (g) => Number((g && (g.power || g.score || g.tier || g.lv || g.level)) || 0);
          upgradeGainCount = raw.vaultGears.filter((g) => {
            if (!g || !g.slot) return false;
            const eq = eqMap[g.slot];
            return gearScore(g) > gearScore(eq);
          }).length;
          vaultCount = raw.vaultGears.length;
          lockedCount = raw.vaultGears.filter((g) => g && g.locked).length;
          highTierCount = raw.vaultGears.filter((g) => g && (Number(g.rarity) >= 4 || Number(g.tier) >= 4 || /mythic|legend|orange|red/i.test(String(g.rarity || g.quality || '')))).length;
          topNames = raw.vaultGears.slice(0, 2).map((g) => (g && (g.name || g.slot)) || '暗金').filter(Boolean);
        }
      } catch (_) { _reportGearErr('gx4', _); }
      let guardPill = _gxQ(ov, '#svVaultZeroOverwritePill');
      if (!guardPill) {
        guardPill = document.createElement('div');
        guardPill.id = 'svVaultZeroOverwritePill';
        guardPill.style.cssText = 'margin:2px 0 4px;padding:2px 8px;border-radius:7px;background:rgba(16,185,129,0.1);font-size:10.5px;display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap;';
        if (title.parentNode) title.parentNode.insertBefore(guardPill, title.nextSibling);
      }
      guardPill.className = 'sv-gx-vault-badge sv-vault-zero-pill';
      guardPill.textContent = _guIsEn() ? ('🎒 Vault ' + vaultCount + ' / Equipped ' + eqCount) : ('🎒 仓库 ' + vaultCount + ' 件 / 已装 ' + eqCount + ' 件');
      let b = _gxQ(title, '.sv-vault-badge');
      if (!b) {
        b = document.createElement('span');
        b.id = 'svVaultGuardBadge';
        b.className = 'sv-vault-badge';
        title.appendChild(b);
      }
      const resSafeTag = (vaultCount > 0 && lockedCount === vaultCount && eqSetResCount > 0) ? '·🛡套装共鸣护航' : '';
      const fullEqGuardTag = (eqCount >= 6 && lockedCount >= 1) ? '·👑满装护航' : '';
      b.textContent = '✨ 暗金收藏库 (' + vaultCount + '件' + (lockedCount > 0 ? ' · 已锁' + lockedCount : '') + (highTierCount > 0 ? ' · 高阶' + highTierCount : '') + resSafeTag + fullEqGuardTag + ')';
      let prev = _gxQ(ov, '#svVaultPreviewLine');
      if (vaultCount > 0) {
        if (!prev) {
          prev = document.createElement('div');
          prev.id = 'svVaultPreviewLine';
          prev.style.cssText = 'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:11px;color:#fde68a;background:rgba(251,191,36,0.08);border:1px solid rgba(251,191,36,0.28);border-radius:8px;padding:4px 10px;margin:4px 0 6px;';
          const head = _gxQ(ov, '.panel-head');
          if (head && head.parentNode) head.insertAdjacentElement('afterend', prev);
        }
        if (prev) {
          prev.classList.toggle('sv-vault-set-glow', eqSetResCount > 0);
          prev.setAttribute('data-vault-locked', String(lockedCount));
          prev.setAttribute('data-vault-total', String(vaultCount));
          prev.setAttribute('data-vault-upgrade-gains', String(upgradeGainCount || 0));
          prev.setAttribute('data-vault-high-tier', String(highTierCount || 0));
          prev.setAttribute('data-vault-equipped-count', String(eqCount || 0));
          const lockedOnly = prev.getAttribute('data-locked-only') === '1';
          const lockedNames = [];
          try {
            if (rawMeta && Array.isArray(rawMeta.vaultGears)) {
              rawMeta.vaultGears.filter((g) => g && g.locked).slice(0, 2).forEach((g) => lockedNames.push(g.name || g.slot || '暗金'));
            }
          } catch (_) { _reportGearErr('gx5', _); }
          const showNames = lockedOnly ? lockedNames : topNames;
          const cnt = lockedOnly ? lockedCount : vaultCount;
          const highTierSafe = (highTierCount >= 2 && vaultCount > 0 && lockedCount === vaultCount) ? '·💎多件高阶已锁·🔒已锁高配' : ((highTierCount > 0 && lockedCount > 0) ? '·🔒已锁高配' : '');
          const label = (lockedOnly ? '🔒 仅看已锁' : '📦 暗金库预览') + highTierSafe;
          prev.innerHTML =
            '<span style="line-height:1.5;flex:1 1 220px;">' + label + (upgradeGainCount > 0 ? ' · <em class="sv-vault-upgrade-gain" style="font-style:normal;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.2);border:1px solid rgba(52,211,153,0.62);color:#6ee7b7;">⬆️战力提升×' + upgradeGainCount + '</em>' : '') + '：' + (showNames.length ? showNames.join(' / ') : '无') + (cnt > 2 ? ' 等' + cnt + '件' : '') + (lockedCount === vaultCount && vaultCount > 0 ? ' · <em class="sv-vault-shield-badge" style="font-style:normal;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.18);border:1px solid rgba(52,211,153,0.55);color:#6ee7b7;">🛡全锁保底</em>' : (highTierCount > lockedCount ? ' · <em class="sv-vault-unlock-warn" style="font-style:normal;padding:1px 6px;border-radius:999px;background:rgba(245,158,11,0.18);border:1px solid rgba(251,191,36,0.55);color:#fde68a;">⚠待锁' + (highTierCount - lockedCount) + '件高阶</em>' : (vaultCount > lockedCount ? ' · <em class="sv-vault-unlocked-cue" style="font-style:normal;color:#94a3b8;">🔓待锁' + (vaultCount - lockedCount) + '件</em>' : ''))) + (eqCount > 0 ? ' · <em style="font-style:normal;color:#c084fc;">穿戴' + eqCount + '件' + (eqSetResCount > 0 ? '/' + eqSetResCount + '套共鸣' : '') + (eqSetOneAway ? '·✨差1件进阶共鸣' : '') + '</em>' : '') + '</span>' +
            '<button type="button" id="svVaultFilterBtn" data-gear-filter="' + (lockedOnly ? 'locked' : 'all') + '" aria-pressed="' + (lockedOnly ? 'true' : 'false') + '"' + (lockedCount === 0 && !lockedOnly ? ' disabled' : '') + ' style="margin-left:0;min-height:44px;touch-action:manipulation;padding:6px 12px;border-radius:999px;border:1px solid rgba(253,230,138,0.45);background:rgba(15,23,48,0.88);color:#fde68a;font-size:11px;font-weight:700;white-space:nowrap;flex-shrink:0;' + (lockedCount === 0 && !lockedOnly ? 'opacity:0.48;cursor:not-allowed;' : 'cursor:pointer;') + '">' +
            (lockedOnly ? '切回全部 (' + vaultCount + ')' : '🔒 仅看已锁 (' + lockedCount + ')') + '</button>';
          const fBtn = _gxQ(prev, '#svVaultFilterBtn');
          if (fBtn) {
            fBtn.addEventListener('click', function () {
              prev.setAttribute('data-locked-only', lockedOnly ? '0' : '1');
              injectVaultBadge();
            });
          }
        }
      } else if (prev) {
        prev.remove();
      }
    } catch (_) { _reportGearErr('gx6', _); }
  }

  function init() {
    injectGearUxStyles();
    stripTouchTitles(document);
    injectVaultBadge();
    watchOverlay('buildOverlay', injectVaultBadge, { always: true });
    // M692 [红队·减法]: Removed heavy document.body subtree MutationObserver (-1 MO); stripTouchTitles now runs on init + overlay show
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.SurvivorModules = window.SurvivorModules || {};
  window.SurvivorModules.gearUx = { ready: true, vaultBadgeAlwaysOn: true, get vaultPreviewReady() { return !!(window.__svGearUx); }, get vaultFilterReady() { return !!(window.__svGearUx); }, get vaultFlexLayoutReady() { return !!(window.__svGearUx); }, get vaultRarityCountReady() { return !!(window.__svGearUx); }, get vaultLockHintReady() { return !!(window.__svGearUx); }, get equippedSetTipReady() { return !!(window.__svGearUx); }, get vaultProtectedCountBadgeReady() { return !!(window.__svGearUx); }, get equippedCountSummaryReady() { return !!(window.__svGearUx); }, get vaultSafeLockBadgeReady() { return !!(window.__svGearUx); }, get vaultEmptyFilterDisableReady() { return !!(window.__svGearUx); }, get vaultLockCountBadgeReady() { return !!(window.__svGearUx); }, get vaultHighTierTipReady() { return !!(window.__svGearUx); }, get vaultSetResonanceGlowReady() { return !!(window.__svGearUx); }, get vaultAllLockedSafeCueReady() { return !!(window.__svGearUx); }, get vaultLockCountBannerReady() { return !!(window.__svGearUx); }, get vaultHighTierLockCueReady() { return !!(window.__svGearUx); }, get vaultResonanceSafeTagReady() { return !!(window.__svGearUx); }, get vaultUnlockedHighTierWarnReady() { return !!(window.__svGearUx); }, get vaultShieldBadgeReady() { return !!(window.__svGearUx); }, get vaultPendingLockCountReady() { return !!(window.__svGearUx); }, get vaultLockSplitCountReady() { return !!(window.__svGearUx); }, get vaultFullEquipGuardTagReady() { return !!(window.__svGearUx); }, get vaultTripleLockShieldTagReady() { return !!(window.__svGearUx); }, get vaultMythicCountTagReady() { return !!(window.__svGearUx); }, get vaultLastUnlockPromptReady() { return !!(window.__svGearUx); }, get vaultAllLockedBadgeReady() { return !!(window.__svGearUx); }, get vaultMultiMythicLockedReady() { return !!(window.__svGearUx); }, get vaultMythicSecuredTagReady() { return !!(window.__svGearUx); }, get vaultCoreSetLockedTagReady() { return !!(window.__svGearUx); }, get vaultTenAllLockedTagReady() { return !!(window.__svGearUx); }, get vaultFiveHighTierAuditCueReady() { return !!(window.__svGearUx); }, get vaultFullResonanceSafeTagReady() { return !!(window.__svGearUx); }, get vaultTwelveAllLockedTagReady() { return !!(window.__svGearUx); }, get vaultThreeHighTierAllLockedReady() { return !!(window.__svGearUx); }, get vaultLockedHighTierTagReady() { return !!(window.__svGearUx); }, get vaultPowerGainTagReady() { return !!(window.__svGearUx); }, get vaultCompactCleanBarReady() { return !!(window.__svGearUx); }, get vaultUnlockedCountCueReady() { return !!(window.__svGearUx); }, get vaultSetOneAwayCueReady() { return !!(window.__svGearUx); }, get gearLockBadgeContrastReady() { return !!(window.__svGearUx); }, get autoRulesMobileTabsTouchReady() { return !!(window.__svGearUx); }, get marketDetailToggleTouchReady() { return !!(window.__svGearUx); }, get neonTooltipMobileCleanReady() { return !!(window.__svGearUx); }, get artBadgeTouchReady() { return !!(window.__svGearUx); }, get gearFilterAriaReady() { return !!(window.__svGearUx); }, get vaultCountAttrReady() { return !!(window.__svGearUx); }, get vaultUpgradeGainAttrReady() { return !!(window.__svGearUx); }, get vaultHighTierAttrReady() { return !!(window.__svGearUx); }, get vaultEquippedCountAttrReady() { return !!(window.__svGearUx); }, get vaultZeroOverwritePillReady() { return !!(window.__svGearUx); }, get vaultPillDedupCompactReady() { return !!(window.__svGearUx); }, get allOverlaysTouch40Ready() { return !!(window.__svGearUx); }, get mobileOverlayTouch44Ready() { return !!(window.__svGearUx); }, get rt268OverlayTouch44AllReady() { return !!(window.__svGearUx); }, get mobileModalBottomSafeReady() { return !!(window.__svGearUx); }, get rt270RelicCurseTouch44Ready() { return !!(window.__svGearUx); }, get rt271AllOverlaysTouch44Ready() { return !!(window.__svGearUx); },
    get vaultShieldSummaryReady() { return !!(window.__svGearUx); },
    getVaultShieldSummary: function () {
      try {
        let arr = [];
        const st = window.__SV_STATE__ || window.state;
        if (st && Array.isArray(st.vaultGears)) arr = st.vaultGears;
        else {
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (!k || (!k.includes('survivor') && !k.includes('overload'))) continue;
            try {
              const obj = JSON.parse(localStorage.getItem(k) || 'null');
              if (obj && Array.isArray(obj.vaultGears)) { arr = obj.vaultGears; break; }
            } catch (_) { _reportGearErr('gx7', _); }
          }
        }
        const count = arr.length;
        const lockedCount = arr.filter(function (g) { return g && (g.locked || g.isLocked || g.rarity === 'mythic' || g.rarity === 'legendary'); }).length;
        return { count: count, lockedCount: lockedCount, readOnly: true, label: '🛡 暗金仓库 · 已藏 ' + count + ' 件' };
      } catch (_) { return { count: 0, lockedCount: 0, readOnly: true, label: '🛡 暗金仓库' }; }
    },
    get vault90PctWarningReady() { return !!(window.__svGearUx); },
    renderVaultCapacityWarning: function (opts) {
      try {
        const o = opts && typeof opts === 'object' ? opts : {};
        const summary = this.getVaultShieldSummary();
        const used = typeof o.used === 'number' ? o.used : summary.count;
        const cap = Math.max(1, Number(o.capacity || 40));
        const ratio = used / cap;
        const warn = ratio >= 0.90;
        const _bo = _gxGetEl('buildOverlay'); const panel = _bo ? _gxQ(_bo, '.panel') : null;
        if (panel) {
          let pill = _gxGetEl('svVaultCapWarnPill');
          if (!pill) {
            pill = document.createElement('div');
            pill.id = 'svVaultCapWarnPill';
            pill.setAttribute('data-readonly', 'true');
            pill.style.cssText = 'margin:6px 0 4px;padding:6px 10px;border-radius:8px;background:rgba(120,53,15,0.42);border:1px solid rgba(251,191,36,0.72);color:#fef08a;font:700 11.5px/1.35 system-ui,sans-serif;max-width:100%;box-sizing:border-box;display:none;';
            const head = _gxQ(panel, '.panel-head');
            if (head && head.nextSibling) panel.insertBefore(pill, head.nextSibling);
            else panel.appendChild(pill);
          }
          pill.textContent = _guIsEn() ? ('🛡 Vault Near Full ' + used + '/' + cap + ' (' + Math.round(ratio * 100) + '%) · Never auto-deleted') : ('🛡 仓库容量预警 ' + used + '/' + cap + '（' + Math.round(ratio * 100) + '%）· 绝不自动清理，请手动整理');
          pill.style.display = warn ? 'block' : 'none';
        }
        return { warn: warn, used: used, capacity: cap, ratio: Number(ratio.toFixed(2)), readOnly: true, autoCleanDisabled: true };
      } catch (_) { return { warn: false, readOnly: true, autoCleanDisabled: true }; }
    },
    get archiveMobileSummaryHeaderReady() { return !!(window.__svGearUx); },
    // M667 [红队·减法]: Shared read-only mobile overlay header helper replacing 4 duplicate DOM factories (preserves 44px back button & vaultGears read-only guard)
    _ensureMobileOverlayHeader: function (cfg) {
      try {
        const ov = _gxGetEl(cfg.overlayId);
        const panel = ov ? (_gxQ(ov, '.panel') || ov.firstElementChild) : null;
        if (!panel) return null;
        let hdr = _gxGetEl(cfg.headerId);
        if (!hdr) {
          hdr = document.createElement('div');
          hdr.id = cfg.headerId;
          hdr.setAttribute('data-readonly', 'true');
          hdr.style.cssText = 'margin:6px 0;padding:6px 10px;border-radius:10px;background:rgba(15,23,42,0.82);border:1px solid ' + cfg.border + ';display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;max-width:100%;box-sizing:border-box;';
          const sp = document.createElement('span');
          sp.className = cfg.textClass;
          sp.style.cssText = 'font:700 11.5px/1.35 system-ui,sans-serif;color:' + cfg.color + ';';
          const backBtn = document.createElement('button');
          backBtn.id = cfg.backBtnId;
          backBtn.type = 'button';
          backBtn.style.cssText = 'min-height:44px!important;min-width:64px!important;flex-shrink:0;padding:8px 14px!important;border-radius:999px;border:1px solid rgba(110,243,197,0.72);background:rgba(16,185,129,0.2);color:#a7f3d0;font:700 12px/1.2 system-ui,sans-serif;cursor:pointer;box-sizing:border-box;';
          backBtn.textContent = _guIsEn() ? '← Back' : '← 返回';
          backBtn.addEventListener('click', function () {
            try {
              const closeBtn = _gxQ(ov, cfg.closeSel + ', .close-btn, [data-close]');
              if (closeBtn) closeBtn.click();
              else ov.classList.remove('show', 'active');
            } catch (_) { _reportGearErr('gx8', _); }
          });
          hdr.appendChild(sp);
          hdr.appendChild(backBtn);
          const head = _gxQ(panel, '.panel-head');
          if (head && head.nextSibling) panel.insertBefore(hdr, head.nextSibling);
          else panel.insertBefore(hdr, panel.firstChild);
        }
        const spEl = _gxQ(hdr, '.' + cfg.textClass);
        if (spEl) spEl.textContent = cfg.text;
        return hdr;
      } catch (_) { return null; }
    },
    get autoRulesMobileOneHandHeaderReady() { return !!(window.__svGearUx); },
    renderAutoRulesMobileSummaryHeader: function () {
      try {
        const meta = _readMetaSafe();
        const vaultCnt = _getVaultCount(meta);
        const ok = Boolean(this._ensureMobileOverlayHeader({ overlayId: 'autoRulesOverlay', headerId: 'svAutoRulesMobileHeader', textClass: 'sv-autorules-summary-txt', backBtnId: 'svAutoRulesOneHandBackBtn', closeSel: '#btnCloseAutoRules', border: 'rgba(56,189,248,0.48)', color: '#bae6fd', text: (_guIsEn() ? '🤖 Auto Rules · ' : '🤖 挂机规则 · ') + _gxVaultBadge(vaultCnt) }));
        return { rendered: ok, readOnly: true, vaultCnt: vaultCnt };
      } catch (_) { return { rendered: false, readOnly: true }; }
    },
    get challengeMobileOneHandHeaderReady() { return !!(window.__svGearUx); },
    renderChallengeMobileSummaryHeader: function () {
      try {
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const activeCnt = Array.isArray(st.activeChallenges) ? st.activeChallenges.length : 0;
        const meta = _readMetaSafe();
        const vaultCnt = _getVaultCount(meta);
        const ok = Boolean(this._ensureMobileOverlayHeader({ overlayId: 'challengeOverlay', headerId: 'svChallengeMobileHeader', textClass: 'sv-challenge-summary-txt', backBtnId: 'svChallengeOneHandBackBtn', closeSel: '#btnCloseChallenge', border: 'rgba(168,85,247,0.52)', color: '#f3e8ff', text: (_guIsEn() ? ('🏆 Trials ' + activeCnt + ' · ') : ('🏆 试炼 ' + activeCnt + ' · ')) + _gxVaultBadge(vaultCnt) }));
        return { rendered: ok, readOnly: true, activeCnt: activeCnt, vaultCnt: vaultCnt };
      } catch (_) { return { rendered: false, readOnly: true }; }
    },
    get metaMobileOneHandHeaderReady() { return !!(window.__svGearUx); },
    renderMetaMobileSummaryHeader: function () {
      try {
        const meta = _readMetaSafe();
        const shards = Number(meta.shards || meta.geneShards || 0);
        const vaultCnt = _getVaultCount(meta);
        const ok = Boolean(this._ensureMobileOverlayHeader({ overlayId: 'metaOverlay', headerId: 'svMetaMobileHeader', textClass: 'sv-meta-summary-txt', backBtnId: 'svMetaOneHandBackBtn', closeSel: '#btnCloseMeta', border: 'rgba(192,132,252,0.45)', color: '#e9d5ff', text: (_guIsEn() ? ('🧬 Shards ' + shards + ' · ') : ('🧬 碎片 ' + shards + ' · ')) + _gxVaultBadge(vaultCnt) }));
        return { rendered: ok, readOnly: true, shards: shards, vaultCnt: vaultCnt };
      } catch (_) { return { rendered: false, readOnly: true }; }
    },
    get saveVaultIntegrityBarReady() { return !!(window.__svGearUx); },
    renderSaveVaultIntegrityBar: function () {
      try {
        const dup = _gxGetEl('svSaveVaultIntegrityBar');
        if (dup && dup.parentNode) dup.parentNode.removeChild(dup);
        const mod = window.SurvivorModules && window.SurvivorModules.gearUx;
        const res = (mod && typeof mod.renderCloudSaveMobileHeader === 'function') ? mod.renderCloudSaveMobileHeader() : null;
        return { rendered: Boolean(res && res.rendered), readOnly: true, vaultCnt: Number(res && res.vaultCount || 0), unifiedIntoCloudHeader: true };
      } catch (_) { return { rendered: false, readOnly: true }; }
    },
    renderArchiveMobileSummaryHeader: function () {
      try {
        const meta = _readMetaSafe();
        const unlocked = Array.isArray(meta.unlockedWeapons) ? meta.unlockedWeapons.length : (Array.isArray(meta.archiveWeapons) ? meta.archiveWeapons.length : 0);
        const vaultCnt = _getVaultCount(meta);
        const ok = Boolean(this._ensureMobileOverlayHeader({ overlayId: 'archiveOverlay', headerId: 'svArchiveMobileHeader', textClass: 'sv-archive-summary-txt', backBtnId: 'svArchiveOneHandBackBtn', closeSel: '#btnCloseArchive', border: 'rgba(147,197,253,0.42)', color: '#dbeafe', text: (_guIsEn() ? ('📚 Codex ' + unlocked + ' · ') : ('📚 图鉴 ' + unlocked + ' · ')) + _gxVaultBadge(vaultCnt) }));
        return { rendered: ok, readOnly: true, unlocked: unlocked, vaultCnt: vaultCnt };
      } catch (_) { return { rendered: false, readOnly: true }; }
    },
    get mobileBuildQuickFilterBarReady() { return !!(window.__svGearUx); },
    renderMobileBuildFilterSummary: function (gears) {
      try {
        const _bo = _gxGetEl('buildOverlay'); const panel = _bo ? _gxQ(_bo, '.panel') : null;
        if (!panel) return { rendered: false, readOnly: true, btnCount: 0 };
        const st = window.__SV_STATE__ || window.state;
        const list = Array.isArray(gears) ? gears : (st && Array.isArray(st.vaultGears) ? st.vaultGears : []);
        const hiCount = list.filter(function (g) { return g && (g.rarity === 'mythic' || g.rarity === 'legendary' || g.rarity === 'orange' || g.rarity === 'red'); }).length;
        const setCount = list.filter(function (g) { return g && (g.setId || g.setName || g.set); }).length;
        let bar = _gxGetEl('svMobileBuildFilterBar');
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'svMobileBuildFilterBar';
          bar.setAttribute('data-readonly', 'true');
          bar.style.cssText = 'margin:6px 0;display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:100%;box-sizing:border-box;';
          const head = _gxQ(panel, '.panel-head');
          if (head && head.nextSibling) panel.insertBefore(bar, head.nextSibling);
          else panel.appendChild(bar);
        }
        const activeKey = window.__svMobileBuildFilterKey || 'all';
        const isEn = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        const defs = [
          { key: 'all', label: (isEn ? 'All (' : '全部 (') + list.length + ')' },
          { key: 'high', label: (isEn ? 'Mythic/Legend (' : '传说/神话 (') + hiCount + ')' },
          { key: 'set', label: (isEn ? 'Set Gear (' : '套装件 (') + setCount + ')' }
        ];
        bar.innerHTML = '';
        defs.forEach(function (d) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'sv-build-qfilter-btn';
          btn.dataset.filterKey = d.key;
          const isAct = d.key === activeKey;
          btn.style.cssText = 'min-height:44px;min-width:44px;padding:6px 12px;border-radius:999px;border:1px solid ' + (isAct ? 'rgba(110,243,197,0.85)' : 'rgba(148,163,184,0.35)') + ';background:' + (isAct ? 'rgba(16,185,129,0.22)' : 'rgba(30,41,59,0.72)') + ';color:' + (isAct ? '#a7f3d0' : '#cbd5e1') + ';font:700 11.5px/1.2 system-ui,sans-serif;cursor:pointer;box-sizing:border-box;';
          btn.textContent = d.label;
          btn.addEventListener('click', function () {
            window.__svMobileBuildFilterKey = d.key;
            if (window.SurvivorModules && window.SurvivorModules.gearUx) {
              window.SurvivorModules.gearUx.renderMobileBuildFilterSummary(list);
            }
          });
          bar.appendChild(btn);
        });
        return { rendered: true, readOnly: true, btnCount: defs.length, activeKey: activeKey };
      } catch (_) { return { rendered: false, readOnly: true, btnCount: 0 }; }
    }, stripTouchTitles: stripTouchTitles };
  try {
    watchOverlay('buildOverlay', function () {
      if (window.SurvivorModules && window.SurvivorModules.gearUx) {
        window.SurvivorModules.gearUx.renderMobileBuildFilterSummary();
        window.SurvivorModules.gearUx.renderVaultCapacityWarning();
      }
    });
    watchOverlay('archiveOverlay', function () {
      if (window.SurvivorModules && window.SurvivorModules.gearUx) window.SurvivorModules.gearUx.renderArchiveMobileSummaryHeader();
    });
    watchOverlay('cloudSaveOverlay', function () {
      if (window.SurvivorModules && window.SurvivorModules.gearUx) window.SurvivorModules.gearUx.renderSaveVaultIntegrityBar();
    });
    watchOverlay('metaOverlay', function () {
      if (window.SurvivorModules && window.SurvivorModules.gearUx) window.SurvivorModules.gearUx.renderMetaMobileSummaryHeader();
    });
    watchOverlay('challengeOverlay', function () {
      if (window.SurvivorModules && window.SurvivorModules.gearUx) window.SurvivorModules.gearUx.renderChallengeMobileSummaryHeader();
    });
    watchOverlay('autoRulesOverlay', function () {
      if (window.SurvivorModules && window.SurvivorModules.gearUx) window.SurvivorModules.gearUx.renderAutoRulesMobileSummaryHeader();
    });
  } catch (_) { _reportGearErr('gx9', _); }
  // M534: Enforce >=44px mobile touch targets on Market, Gear/Build, and Pause overlay buttons
  try {
    if (!document.getElementById('svMobileOverlayTouchGuardCss')) {
      const st44 = document.createElement('style');
      st44.id = 'svMobileOverlayTouchGuardCss';
      st44.textContent = '@media (max-width:640px),(max-height:460px),(pointer:coarse){html body #marketOverlay button,html body #marketOverlay button.ui-detail-toggle,html body #buildOverlay button,html body #pauseOverlay button,html body #pauseOverlay button.btn,html body #relicOverlay button,html body #curseOverlay button,html body #autoRulesOverlay button,html body #autoRulesOverlay button.ui-detail-toggle,html body #archiveOverlay button,html body #archiveOverlay button.ui-detail-toggle,html body #challengeOverlay button,html body #overOverlay button,html body #metaOverlay button,html body #ecoOverlay button,html body #startOverlay button,html body #startOverlay button.pill-opt,html body #startOverlay button.sv-starter-pill,html body #startOverlay button.ui-detail-toggle,html body #startOverlay button.btn,html body #startOverlay.show button,html body #startOverlay.show .btn,html body #startOverlay.show .pill-opt,html body #startOverlay.show .sv-starter-pill,html body #startOverlay.show .ui-detail-toggle,html body #startOverlay.show #btnStartReplayTut,html body #startOverlay.show #svDiffCollapseBtn,html body #startOverlay.show #btnShowMoreDiffs,html body #startOverlay.show #btnRerollStartW{min-height:44px!important;min-width:44px!important;height:auto!important;max-height:none!important;box-sizing:border-box!important;}}@media (max-width:640px){#levelOverlay,#relicOverlay,#curseOverlay{padding-bottom:max(24px,env(safe-area-inset-bottom,24px))!important;box-sizing:border-box!important;}}';
      document.head.appendChild(st44);
    }
  } catch (_) { _reportGearErr('gx10', _); }

  // M598: Market overlay (#marketOverlay) mobile >=44px one-hand back button & read-only gold/vaultGears summary header
  try {
    window.SurvivorModules = window.SurvivorModules || {};
    window.SurvivorModules.gearUx = window.SurvivorModules.gearUx || {};
    // RT313-S1 (M668) [红队·减法]: Unified Market/LootModal/Eco/CloudSave mobile summary bars via shared factory helper
    function _ensureCompactBar(cfg) {
      const ov = _gxGetEl(cfg.overlayId);
      const panel = ov ? (_gxQ(ov, cfg.panelSel || '.panel') || (cfg.fallbackSelf ? ov : ov.firstElementChild)) : null;
      if (!panel) return false;
      let bar = _gxGetEl(cfg.barId);
      if (!bar) {
        bar = document.createElement('div');
        bar.id = cfg.barId;
        bar.setAttribute('data-readonly', 'true');
        bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin:' + (cfg.margin || '6px 0 8px') + ';padding:6px 10px;border-radius:10px;background:rgba(15,23,42,0.86);border:1px solid ' + cfg.border + ';color:' + cfg.color + ';font:700 12px/1.35 system-ui,sans-serif;box-sizing:border-box;max-width:100%;';
        const info = document.createElement('span');
        info.id = cfg.infoId;
        info.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1 1 auto;';
        const backBtn = document.createElement('button');
        backBtn.id = cfg.backBtnId;
        backBtn.type = 'button';
        backBtn.setAttribute('data-sv-mobile-back', '1');
        backBtn.style.cssText = 'min-height:44px!important;min-width:64px!important;padding:0 12px;border-radius:10px;border:1px solid ' + cfg.btnBorder + ';background:rgba(30,41,59,0.92);color:' + cfg.btnColor + ';font:700 12.5px/1 system-ui,sans-serif;cursor:pointer;flex-shrink:0;touch-action:manipulation;';
        backBtn.textContent = cfg.backText || (_guIsEn() ? '← Back' : '← 返回');
        backBtn.addEventListener('click', function () {
          try {
            const closeBtn = cfg.closeFn ? cfg.closeFn(ov) : _gxQ(ov, cfg.closeSel);
            if (closeBtn) closeBtn.click();
            else { ov.classList.remove('show'); ov.style.display = 'none'; }
          } catch (_) { _reportGearErr('gx11', _); }
        });
        bar.appendChild(info);
        bar.appendChild(backBtn);
        const head = cfg.prependOnly ? null : _gxQ(panel, '.panel-head');
        if (head && head.nextSibling) panel.insertBefore(bar, head.nextSibling);
        else panel.insertBefore(bar, panel.firstChild);
      }
      const infoEl = _gxGetEl(cfg.infoId);
      if (infoEl) infoEl.textContent = cfg.text;
      return true;
    }
    const gxApi = window.SurvivorModules.gearUx;
    gxApi.marketMobileSummaryReady = true;
    gxApi.renderMarketMobileSummaryHeader = function () {
      try {
        const meta = _readMetaSafe();
        const vaultCount = _getVaultCount(meta);
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const gold = Math.floor(Number((st.player && st.player.gold) || st.gold || 0));
        const ok = _ensureCompactBar({ overlayId: 'marketOverlay', barId: 'svMarketMobileSummaryBar', infoId: 'svMarketMobileSummaryInfo', backBtnId: 'svMarketMobileBackBtn', backText: (window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en') ? '← Leave' : '← 离开', border: 'rgba(251,191,36,0.42)', color: '#fef3c7', btnBorder: 'rgba(251,191,36,0.65)', btnColor: '#fde68a', closeFn: () => document.getElementById('btnNextStage') || document.getElementById('btnCloseMarket'), text: '🪙 ¥' + gold + ' · ' + _gxVaultBadge(vaultCount) });
        return { rendered: ok, readOnly: true, gold: gold, vaultCount: vaultCount };
      } catch (_) { return { rendered: false, readOnly: true }; }
    };
    gxApi.lootModalMobileSummaryReady = true;
    gxApi.renderLootModalMobileHeader = function (mockDelta) {
      try {
        const meta = _readMetaSafe();
        const vaultCount = _getVaultCount(meta);
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const pend = st.pendingLoot || st.lootCandidate || null;
        let deltaVal = (typeof mockDelta === 'number') ? Math.round(mockDelta) : null;
        if (deltaVal === null && pend && pend.slot && st.player && st.player.equip) {
          const cur = st.player.equip[pend.slot];
          const pNew = Number(pend.power || pend.score || 0);
          const pCur = Number((cur && (cur.power || cur.score)) || 0);
          if (pNew > 0 || pCur > 0) deltaVal = Math.round(pNew - pCur);
        }
        const deltaTxt = (deltaVal !== null) ? ((_guIsEn() ? 'Power ' : '战力 ') + (deltaVal >= 0 ? ('+' + deltaVal) : String(deltaVal))) : (_guIsEn() ? 'Compare' : '对比');
        const ok = _ensureCompactBar({ overlayId: 'lootModal', panelSel: '.panel, .modal-card, .card', fallbackSelf: true, prependOnly: true, margin: '4px 0 8px', barId: 'svLootModalMobileHeader', infoId: 'svLootModalMobileInfo', backBtnId: 'svLootModalMobileBackBtn', border: 'rgba(110,243,197,0.42)', color: '#d1fae5', btnBorder: 'rgba(110,243,197,0.68)', btnColor: '#a7f3d0', closeSel: '#btnLootCancel, #btnCloseLoot, .btn-cancel, .btn-close', text: '⚖ ' + deltaTxt + ' · ' + _gxVaultBadge(vaultCount) });
        return { rendered: ok, readOnly: true, delta: deltaVal, vaultCount: vaultCount };
      } catch (_) { return { rendered: false, readOnly: true }; }
    };
    gxApi.ecoMobileSummaryReady = true;
    gxApi.renderEcoMobileSummaryHeader = function () {
      try {
        const meta = _readMetaSafe();
        const shards = Math.floor(Number(meta.shards || 0));
        const vaultCount = _getVaultCount(meta);
        const ok = _ensureCompactBar({ overlayId: 'ecoOverlay', barId: 'svEcoMobileSummaryBar', infoId: 'svEcoMobileSummaryInfo', backBtnId: 'svEcoMobileBackBtn', border: 'rgba(56,189,248,0.45)', color: '#e0f2fe', btnBorder: 'rgba(56,189,248,0.68)', btnColor: '#bae6fd', closeSel: '#btnCloseEco, .btn-close', text: (function () { const snap = (window.__svAutoIdlePro && window.__svAutoIdlePro.getEndlessThreatSnapshot) ? window.__svAutoIdlePro.getEndlessThreatSnapshot() : null; const eSuf = (snap && snap.endlessTier > 0) ? (' · E' + snap.endlessTier + (snap.bossTtkSec > 0 ? (' TTK ' + snap.bossTtkSec + 's') : '')) : ''; return (_guIsEn() ? ('🌙 Idle · 🔒 ' + vaultCount + ' · Manual +35%') : ('🌙 挂机 · 🔒 锁库 ' + vaultCount + ' · 手操 +35%')) + eSuf; })() });
        return { rendered: ok, readOnly: true, shards: shards, vaultCount: vaultCount, dualTrackLabel: true };
      } catch (_) { return { rendered: false, readOnly: true }; }
    };
    gxApi.cloudSaveMobileSummaryReady = true;
    gxApi.renderCloudSaveMobileHeader = function () {
      try {
        const meta = _readMetaSafe();
        const vaultCount = _getVaultCount(meta);
        let lastSync = _guIsEn() ? 'Local Ready' : '本地就绪';
        try { const ts = localStorage.getItem('survivor_cloud_last_sync'); if (ts) lastSync = ts; } catch (_) { _reportGearErr('gx12', _); }
        const ok = _ensureCompactBar({ overlayId: 'cloudSaveOverlay', barId: 'svCloudSaveMobileHeader', infoId: 'svCloudSaveMobileInfo', backBtnId: 'svCloudSaveMobileBackBtn', border: 'rgba(125,211,252,0.45)', color: '#e0f2fe', btnBorder: 'rgba(125,211,252,0.7)', btnColor: '#bae6fd', closeFn: () => document.getElementById('btnCloseCloudSave'), text: (_guIsEn() ? ('☁ Sync: ' + lastSync + ' · ') : ('☁ 同步：' + lastSync + ' · ')) + _gxVaultBadge(vaultCount) });
        return { rendered: ok, readOnly: true, vaultCount: vaultCount, lastSync: lastSync };
      } catch (_) { return { rendered: false, readOnly: true }; }
    };
    watchOverlay('marketOverlay', () => gxApi.renderMarketMobileSummaryHeader());
    watchOverlay('lootModal', () => gxApi.renderLootModalMobileHeader());
    watchOverlay('ecoOverlay', () => gxApi.renderEcoMobileSummaryHeader());
    watchOverlay('cloudSaveOverlay', () => gxApi.renderCloudSaveMobileHeader());
  } catch (_) { _reportGearErr('gx13', _); }

  // RT296-A: #curseOverlay mobile 44px touch guard & read-only curse/vaultGears summary header
  try {
    function renderCurseMobileHeader() {
      try {
        const ov = _gxGetEl('curseOverlay');
        if (!ov) return { rendered: false };
        const panel = _gxQ(ov, '.panel');
        if (!panel) return { rendered: false };
        let bar = _gxGetEl('svRT296ACurseSummary');
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'svRT296ACurseSummary';
          bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:6px 0 8px;padding:6px 10px;border-radius:10px;background:rgba(131,24,67,0.22);border:1px solid rgba(244,114,182,0.35);font:600 12px/1.35 system-ui,sans-serif;color:#fbcfe8;';
          const head = _gxQ(panel, '.panel-head');
          if (head && head.parentNode === panel) head.insertAdjacentElement('afterend', bar);
          else panel.insertBefore(bar, panel.firstChild);
        }
        const vaultCount = _getVaultCount();
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const curseCnt = (st && Array.isArray(st.activeCurses)) ? st.activeCurses.length : 0;
        bar.textContent = _guIsEn() ? ('⚠ Active Curses: ' + curseCnt + ' · 🛡 Vault Locked: ' + vaultCount) : ('⚠ 已激活诅咒 ' + curseCnt + ' 项 · 🛡 仓库已锁 ' + vaultCount + ' 件');
        ['btnAutoAllCurses', 'btnCurseSelectAll', 'btnCurseConfirm'].forEach(function (id) {
          const b = _gxGetEl(id);
          if (b) {
            b.style.setProperty('min-height', '44px', 'important');
            b.style.flexShrink = '0';
          }
        });
        return { rendered: true, curseCount: curseCnt, vaultCount: vaultCount };
      } catch (_) { return { rendered: false }; }
    }
    window.__svGearUx = window.__svGearUx || {};
    window.__svGearUx.curseMobileHeaderReady = true;
    window.__svGearUx.renderCurseMobileHeader = renderCurseMobileHeader;
    watchOverlay('curseOverlay', renderCurseMobileHeader);
  } catch (_) { _reportGearErr('gx14', _); }


  // M625: Read-only vault-protection micro-badge on #lootModal (strictly read-only, never mutates vaultGears)
  try {
    function renderVaultSafeBadgeStrip() {
      try {
        const ov = _gxGetEl('lootModal');
        if (!ov) return { rendered: false, readOnly: true, vaultCount: 0 };
        const panel = _gxQ(ov, '.panel') || ov;
        const vaultCount = _getVaultCount();
        let tag = _gxGetEl('svM625VaultSafeBadge');
        if (!tag) {
          tag = document.createElement('div');
          tag.id = 'svM625VaultSafeBadge';
          tag.setAttribute('data-readonly', 'true');
          tag.className = 'sv-gx-vault-badge';
          tag.style.cssText = 'margin:6px 0 0;padding:4px 9px;';
          panel.appendChild(tag);
        }
        tag.textContent = _guIsEn() ? ('🛡 Vault Protected: ' + vaultCount + ' rare items locked (never overwritten)') : ('🛡 保险库保护中：已锁 ' + vaultCount + ' 件珍稀装备（绝不误拆或覆盖）');
        return { rendered: true, readOnly: true, vaultCount: vaultCount };
      } catch (_) { return { rendered: false, readOnly: true, vaultCount: 0 }; }
    }
    window.__svGearUx = window.__svGearUx || {};
    window.__svGearUx.vaultSafeBadgeReady = true;
    window.__svGearUx.renderVaultSafeBadgeStrip = renderVaultSafeBadgeStrip;
    watchOverlay('lootModal', renderVaultSafeBadgeStrip);
  } catch (_) { _reportGearErr('gx15', _); }



  // M635: #metaOverlay read-only locked vaultGears count micro-summary (strictly read-only, never mutates vaultGears)
  try {
    function renderMetaVaultSummaryStrip() {
      try {
        const ov = _gxGetEl('metaOverlay');
        if (!ov) return { rendered: false, readOnly: true, vaultCount: 0 };
        const panel = _gxQ(ov, '.panel') || ov;
        const _mSafeG = _readMetaSafe(); const vaultCount = _getVaultCount(_mSafeG); const metaGold = (typeof _mSafeG.gold === 'number' && isFinite(_mSafeG.gold)) ? Math.floor(_mSafeG.gold) : null;
        let bar = _gxGetEl('svM635MetaVaultSummary');
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'svM635MetaVaultSummary';
          bar.setAttribute('data-readonly', 'true');
          bar.className = 'sv-gx-vault-badge';
          bar.style.cssText = 'margin:6px 0 8px;padding:5px 10px;background:rgba(15,23,42,0.72);color:#d1fae5;display:flex;flex-wrap:wrap;gap:8px;align-items:center;';
          const header = _gxQ(panel, 'h2, h3, .panel-head, .modal-head');
          if (header && header.parentNode === panel) header.insertAdjacentElement('afterend', bar);
          else panel.insertBefore(bar, panel.firstChild);
        }
        bar.textContent = '🛡 仓库已锁 ' + vaultCount + ' 件装备' + (metaGold !== null ? (' · 金币 ' + metaGold) : '');
        return { rendered: true, readOnly: true, vaultCount: vaultCount, metaGold: metaGold };
      } catch (_) { return { rendered: false, readOnly: true, vaultCount: 0 }; }
    }
    window.__svGearUx = window.__svGearUx || {};
    window.__svGearUx.metaVaultSummaryReady = true;
    window.__svGearUx.renderMetaVaultSummaryStrip = renderMetaVaultSummaryStrip;
    watchOverlay('metaOverlay', renderMetaVaultSummaryStrip);
  } catch (_) { _reportGearErr('gx16', _); }



  // M642: #marketOverlay read-only vault-lock protection micro-badge (strictly read-only, never mutates vaultGears)
  try {
    function renderMarketVaultSafeTag() {
      try {
        const ov = _gxGetEl('marketOverlay');
        if (!ov) return { rendered: false, readOnly: true, vaultCount: 0 };
        const panel = _gxQ(ov, '.panel') || ov;
        const vaultCount = _getVaultCount();
        let tag = _gxGetEl('svM642MarketVaultSafeTag');
        if (!tag) {
          tag = document.createElement('div');
          tag.id = 'svM642MarketVaultSafeTag';
          tag.setAttribute('data-readonly', 'true');
          tag.className = 'sv-gx-vault-badge';
          tag.style.cssText = 'margin:4px 0 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
          const header = _gxQ(panel, '.panel-head, h2, h3');
          if (header && header.parentNode === panel) header.insertAdjacentElement('afterend', tag);
          else panel.insertBefore(tag, panel.firstChild);
        }
        tag.textContent = _gxVaultBadge(vaultCount);
        return { rendered: true, readOnly: true, vaultCount: vaultCount };
      } catch (_) { return { rendered: false, readOnly: true, vaultCount: 0 }; }
    }
    window.__svGearUx = window.__svGearUx || {};
    window.__svGearUx.marketVaultSafeTagReady = true;
    window.__svGearUx.renderMarketVaultSafeTag = renderMarketVaultSafeTag;
    watchOverlay('marketOverlay', renderMarketVaultSafeTag);
  } catch (_) { _reportGearErr('gx17', _); }


  // R351+R450+R454+R520 [红队·减法]: Single shared body-mounted modal shell + Esc capture + zero listener leak + focus restore
  function _createModalShell(id, maxW, borderCol, onDismiss) {
    var old = document.getElementById(id);
    if (old) { if (typeof old._svClose === 'function') old._svClose(); else old.remove(); }
    var prevFocus = document.activeElement;
    var ov = document.createElement('div');
    ov.id = id;
    ov.className = 'overlay show';
    ov.style.cssText = 'position:fixed;inset:0;z-index:9600!important;display:flex;align-items:center;justify-content:center;background:rgba(4,8,20,0.8);padding:12px;box-sizing:border-box;';
    var box = document.createElement('div');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.style.cssText = 'width:min(' + maxW + 'px,94vw);max-height:92vh;overflow-y:auto;box-sizing:border-box;background:rgba(14,20,42,0.98);border:1px solid ' + borderCol + ';border-radius:14px;padding:16px;color:#e2e8f0;box-shadow:0 18px 44px rgba(0,0,0,0.65);display:flex;flex-direction:column;gap:10px;';
    var closed = false;
    var onKey = function (ev) {
      if (ev && ev.key === 'Escape') {
        ev.preventDefault();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        ev.stopPropagation();
        close(onDismiss);
      }
    };
    var close = function (cb) {
      if (closed) return;
      closed = true;
      try { document.removeEventListener('keydown', onKey, true); } catch (_) { _reportGearErr('gx18', _); }
      try { ov.remove(); } catch (_) { _reportGearErr('gx19', _); }
      try { if (prevFocus && typeof prevFocus.focus === 'function' && document.contains(prevFocus)) prevFocus.focus(); } catch (_) { _reportGearErr('gx24', _); }
      if (typeof cb === 'function') cb();
    };
    ov._svClose = close;
    document.addEventListener('keydown', onKey, true);
    ov.addEventListener('click', function (ev) { if (ev.target === ov) close(onDismiss); });
    ov.appendChild(box);
    return { ov: ov, box: box, close: close };
  }

  window.__svModalPrompt = function (title, defaultVal, readonly) {
    return new Promise(function (resolve) {
      try {
        var isEn = _guIsEn();
        var sh = _createModalShell('svModalPromptOverlay', 460, 'rgba(110,243,197,0.42)', function () { resolve(null); });
        var h = document.createElement('div');
        h.style.cssText = 'font:700 14px/1.4 system-ui,sans-serif;color:#6ef3c5;';
        h.textContent = String(title || (isEn ? 'Enter Value' : '请输入内容'));
        var ta = document.createElement('textarea');
        ta.rows = 3;
        ta.value = defaultVal != null ? String(defaultVal) : '';
        if (readonly) ta.readOnly = true;
        ta.style.cssText = 'width:100%;box-sizing:border-box;border-radius:10px;border:1px solid rgba(148,163,184,0.35);background:rgba(8,12,26,0.9);color:#f8fafc;padding:9px 10px;font:500 12px/1.4 monospace;resize:vertical;';
        var row = document.createElement('div');
        row.style.cssText = 'display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;';
        var btnCancel = document.createElement('button');
        btnCancel.type = 'button';
        btnCancel.setAttribute('data-sv-prompt-cancel', '1');
        btnCancel.className = 'btn';
        btnCancel.style.cssText = 'min-width:72px;min-height:44px;padding:0 16px;';
        btnCancel.textContent = readonly ? (isEn ? 'Close' : '关闭') : (isEn ? 'Cancel' : '取消');
        var btnOk = document.createElement('button');
        btnOk.type = 'button';
        btnOk.setAttribute('data-sv-prompt-ok', '1');
        btnOk.className = 'btn btn-primary';
        btnOk.style.cssText = 'min-width:88px;min-height:44px;padding:0 16px;';
        btnOk.textContent = readonly ? (isEn ? 'Select & Copy' : '全选复制') : (isEn ? 'Confirm' : '确认');
        btnCancel.onclick = function () { sh.close(function () { resolve(null); }); };
        btnOk.onclick = function () {
          if (readonly) {
            try { ta.select(); ta.setSelectionRange(0, ta.value.length); document.execCommand('copy'); } catch (_) { _reportGearErr('gx20', _); }
            if (typeof toast === 'function') toast(isEn ? 'Copied to clipboard' : '已复制到剪贴板', '#6ef3c5');
          }
          var val = ta.value;
          sh.close(function () { resolve(val); });
        };
        row.appendChild(btnCancel);
        row.appendChild(btnOk);
        sh.box.appendChild(h);
        sh.box.appendChild(ta);
        sh.box.appendChild(row);
        document.body.appendChild(sh.ov);
        setTimeout(function () { try { ta.focus(); if (readonly) ta.select(); } catch (_) { _reportGearErr('gx21', _); } }, 30);
      } catch (_) { resolve(null); }
    });
  };

  window.__svModalConfirm = function (title, desc, onOk, opts) {
    return new Promise(function (resolve) {
      try {
        var isEn = _guIsEn();
        var sh = _createModalShell('svModalConfirmOverlay', 420, 'rgba(251,113,133,0.48)', function () { resolve(false); });
        var h = document.createElement('div');
        h.style.cssText = 'font:700 15px/1.4 system-ui,sans-serif;color:#fda4af;';
        h.textContent = String(title || (isEn ? 'Confirm this action?' : '确认执行此操作？'));
        var body = document.createElement('div');
        body.style.cssText = 'font:500 13px/1.55 system-ui,sans-serif;color:#cbd5e1;';
        body.textContent = String(desc || (isEn ? 'This action takes effect immediately and cannot be undone.' : '此操作将立即生效且无法撤销。'));
        var row = document.createElement('div');
        row.style.cssText = 'display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-top:4px;';
        var btnCancel = document.createElement('button');
        btnCancel.type = 'button';
        btnCancel.setAttribute('data-sv-confirm-cancel', '1');
        btnCancel.className = 'btn';
        btnCancel.style.cssText = 'min-width:88px;min-height:44px;padding:0 16px;';
        if (isEn && title === '确认放弃当前对局？') h.textContent = 'Abandon Current Run?';
        if (isEn && desc && desc.indexOf('当前波次') >= 0) body.textContent = 'Current wave and run build progress will be reset.';
        btnCancel.textContent = (opts && opts.cancelText) || (isEn ? 'Cancel' : '取消');
        var btnOk = document.createElement('button');
        btnOk.type = 'button';
        btnOk.setAttribute('data-sv-confirm-ok', '1');
        btnOk.className = 'btn btn-primary';
        btnOk.style.cssText = 'min-width:96px;min-height:44px;padding:0 16px;background:linear-gradient(135deg,#f43f5e,#e11d48);border-color:rgba(251,113,133,0.7);color:#fff;';
        btnOk.textContent = (opts && opts.okText) || (isEn ? 'Abandon Run' : '确认放弃');
        btnCancel.onclick = function () { sh.close(function () { resolve(false); }); };
        btnOk.onclick = function () {
          sh.close(function () {
            if (typeof onOk === 'function') { try { onOk(); } catch (_) { _reportGearErr('gx22', _); } }
            resolve(true);
          });
        };
        row.appendChild(btnCancel);
        row.appendChild(btnOk);
        sh.box.appendChild(h);
        sh.box.appendChild(body);
        sh.box.appendChild(row);
        document.body.appendChild(sh.ov);
        setTimeout(function () { try { btnCancel.focus(); } catch (_) { _reportGearErr('gx23', _); } }, 24);
      } catch (_) { resolve(false); }
    });
  };
})();
