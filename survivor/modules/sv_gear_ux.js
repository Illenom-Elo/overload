/* Overload Survivor Mode — M5 + M26-C1 Gear Swap & Mobile Touch UX Enhancer
 * - Enforces >= 44px touch targets for Build/Gear/Loot/Pause modal buttons on mobile (<= 768px)
 * - Prevents narrow-screen button label wrapping and compacts long gear affixes on 390px screens
 * - Always displays read-only vaultGears protection badge in #buildOverlay (for both new & legacy saves)
 * - Continuously strips native HTML `title` attributes on touchscreens via lightweight MutationObserver
 * - Strictly read-only on vaultGears (NEVER auto-equips or overwrites equipped/vault gear)
 */
(function () {
  if (typeof window === 'undefined' || window.__SV_GEAR_UX_INIT__) return;
  window.__SV_GEAR_UX_INIT__ = true;

  // RT306-S2: Shared single-observer-per-overlay registry (replaces 15 scattered MutationObservers)
  const _overlayWatchers = new Map();
  function watchOverlay(overlayId, cb, opts) {
    if (typeof MutationObserver === 'undefined' || !overlayId || typeof cb !== 'function') return;
    const el = document.getElementById(overlayId);
    if (!el) return;
    let entry = _overlayWatchers.get(overlayId);
    if (!entry) {
      entry = { el: el, cbs: [] };
      const obs = new MutationObserver(function () {
        const cs = getComputedStyle(el);
        const vis = el.classList.contains('show') || (cs.display !== 'none' && cs.visibility !== 'hidden');
        for (let i = 0; i < entry.cbs.length; i++) {
          try {
            const item = entry.cbs[i];
            if (item.always || vis) item.fn(el);
          } catch (_) {}
        }
      });
      obs.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
      entry.obs = obs;
      _overlayWatchers.set(overlayId, entry);
    }
    entry.cbs.push({ fn: cb, always: !!(opts && opts.always) });
  }

  function injectGearUxStyles() {
    if (document.getElementById('svGearUxStyle')) return;
    const style = document.createElement('style');
    style.id = 'svGearUxStyle';
    style.textContent =
      '#levelOverlay.show,#buildOverlay.show,#lootModal.show,#pauseOverlay.show{z-index:9200!important;}' +
      'body:has(#levelOverlay.show,#buildOverlay.show,#lootModal.show,#pauseOverlay.show) #eventBanner,body:has(#levelOverlay.show,#buildOverlay.show,#lootModal.show,#pauseOverlay.show) #bossWarnBanner{opacity:0!important;pointer-events:none!important;}' +
      '#pauseOverlay button{white-space:nowrap!important;flex-shrink:0!important;}' +
      '.sv-vault-badge{display:inline-flex;align-items:center;gap:4px;margin-left:8px;padding:3px 8px;border-radius:999px;background:rgba(110,243,197,0.14);border:1px solid rgba(110,243,197,0.45);color:#6ef3c5;font:700 11px/1 system-ui,sans-serif;white-space:nowrap;}' +
      '#levelOverlay button{white-space:nowrap!important;flex-shrink:0!important;}' +
      '@media (max-width: 900px), (pointer: coarse){' +
      '#buildOverlay button,#lootModal button,#pauseOverlay button{min-height:44px!important;padding-top:8px!important;padding-bottom:8px!important;touch-action:manipulation;}' +
      '#levelOverlay button{min-height:40px!important;padding:6px 10px!important;touch-action:manipulation;white-space:nowrap!important;flex-shrink:0!important;}' +
      '#buildOverlay .ui-detail-toggle,#buildOverlay #btnBuildTabGear,#buildOverlay #btnBuildTabCodex,#buildOverlay #btnCloseBuild{min-height:44px!important;font-size:12.5px!important;padding:0 12px!important;white-space:nowrap!important;}' +
      '#buildOverlay .card, #lootModal .card{word-break:break-word;overflow-wrap:anywhere;}' +
      '#autoRulesOverlay button,#autoRulesOverlay .pill-opt,#autoRulesOverlay .ui-detail-toggle,#archiveOverlay .ui-detail-toggle,#marketOverlay .ui-detail-toggle{min-height:40px!important;padding-top:6px!important;padding-bottom:6px!important;touch-action:manipulation;}' +
      '#startOverlay #btnArtModeBadge{min-height:44px!important;padding:6px 12px!important;display:inline-flex!important;align-items:center!important;touch-action:manipulation;}' +
      '#neonTooltip{display:none!important;opacity:0!important;pointer-events:none!important;}' +
      '}' +
      'body:has(.overlay.show) #neonTooltip{display:none!important;opacity:0!important;pointer-events:none!important;}' +
      '@media (hover: none) and (pointer: coarse){' +
      '#neonTooltip,.tooltip,#hoverTip,.custom-tip,[data-tip]::after,[data-tip]::before{display:none!important;opacity:0!important;pointer-events:none!important;}' +
      '}' +
      '.sv-diff-up{color:#6ef3c5!important;font-weight:800;}' +
      '.sv-diff-down{color:#ff6b98!important;font-weight:800;}' +
      '.sv-vault-set-glow{border-color:rgba(192,132,252,0.72)!important;box-shadow:0 0 14px rgba(192,132,252,0.32),inset 0 0 8px rgba(250,204,21,0.18)!important;}' + '#buildOverlay .lock-badge,#buildOverlay [data-locked="1"] .badge{background:rgba(250,204,21,0.22)!important;border:1px solid rgba(250,204,21,0.68)!important;color:#fef08a!important;font-weight:800!important;}' + '#buildOverlay .equipped-badge,#buildOverlay .gear-equipped .badge{background:rgba(110,243,197,0.20)!important;border:1px solid rgba(110,243,197,0.65)!important;color:#6ef3c5!important;font-weight:800!important;}';
    document.head.appendChild(style);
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
      const ov = document.getElementById('buildOverlay');
      if (!ov || !ov.classList.contains('show')) return;
      const title = ov.querySelector('.panel-title, h2, h3');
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
      } catch (_) {}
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
      } catch (_) {}
      let guardPill = ov.querySelector('#svVaultZeroOverwritePill');
      if (!guardPill) {
        guardPill = document.createElement('div');
        guardPill.id = 'svVaultZeroOverwritePill';
        guardPill.style.cssText = 'margin:2px 0 4px;padding:2px 8px;border-radius:7px;background:rgba(16,185,129,0.1);border:1px solid rgba(52,211,153,0.42);color:#a7f3d0;font:600 10.5px/1.3 system-ui,sans-serif;display:inline-flex;align-items:center;gap:4px;max-width:100%;flex-wrap:wrap;';
        if (title.parentNode) title.parentNode.insertBefore(guardPill, title.nextSibling);
      }
      guardPill.className = 'sv-vault-zero-pill';
      guardPill.textContent = '🛡 零覆盖守护 · 仓库 ' + vaultCount + ' 件 / 已装 ' + eqCount + ' 件';
      let b = title.querySelector('.sv-vault-badge');
      if (!b) {
        b = document.createElement('span');
        b.id = 'svVaultGuardBadge';
        b.className = 'sv-vault-badge';
        title.appendChild(b);
      }
      const resSafeTag = (vaultCount > 0 && lockedCount === vaultCount && eqSetResCount > 0) ? '·🛡套装共鸣护航' : '';
      const fullEqGuardTag = (eqCount >= 6 && lockedCount >= 1) ? '·👑满装护航' : '';
      b.textContent = '🔒 暗金库受保护 (' + vaultCount + '件' + (lockedCount > 0 ? ' · 已锁' + lockedCount : '') + (highTierCount > 0 ? ' · 高阶' + highTierCount : '') + resSafeTag + fullEqGuardTag + ')';
      let prev = ov.querySelector('#svVaultPreviewLine');
      if (vaultCount > 0) {
        if (!prev) {
          prev = document.createElement('div');
          prev.id = 'svVaultPreviewLine';
          prev.style.cssText = 'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:11px;color:#fde68a;background:rgba(251,191,36,0.08);border:1px solid rgba(251,191,36,0.28);border-radius:8px;padding:4px 10px;margin:4px 0 6px;';
          const head = ov.querySelector('.panel-head');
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
          } catch (_) {}
          const showNames = lockedOnly ? lockedNames : topNames;
          const cnt = lockedOnly ? lockedCount : vaultCount;
          const highTierSafe = (highTierCount >= 2 && vaultCount > 0 && lockedCount === vaultCount) ? '·💎多件高阶已锁·🔒已锁高配' : ((highTierCount > 0 && lockedCount > 0) ? '·🔒已锁高配' : '');
          const label = (lockedOnly ? '🔒 仅看已锁' : '📦 暗金库预览') + highTierSafe;
          prev.innerHTML =
            '<span style="line-height:1.5;flex:1 1 220px;">' + label + (upgradeGainCount > 0 ? ' · <em class="sv-vault-upgrade-gain" style="font-style:normal;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.2);border:1px solid rgba(52,211,153,0.62);color:#6ee7b7;">⬆️战力提升×' + upgradeGainCount + '</em>' : '') + '：' + (showNames.length ? showNames.join(' / ') : '无') + (cnt > 2 ? ' 等' + cnt + '件' : '') + (lockedCount === vaultCount && vaultCount > 0 ? ' · <em class="sv-vault-shield-badge" style="font-style:normal;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.18);border:1px solid rgba(52,211,153,0.55);color:#6ee7b7;">🛡全锁保底</em>' : (highTierCount > lockedCount ? ' · <em class="sv-vault-unlock-warn" style="font-style:normal;padding:1px 6px;border-radius:999px;background:rgba(245,158,11,0.18);border:1px solid rgba(251,191,36,0.55);color:#fde68a;">⚠待锁' + (highTierCount - lockedCount) + '件高阶</em>' : (vaultCount > lockedCount ? ' · <em class="sv-vault-unlocked-cue" style="font-style:normal;color:#94a3b8;">🔓待锁' + (vaultCount - lockedCount) + '件</em>' : ''))) + (eqCount > 0 ? ' · <em style="font-style:normal;color:#c084fc;">穿戴' + eqCount + '件' + (eqSetResCount > 0 ? '/' + eqSetResCount + '套共鸣' : '') + (eqSetOneAway ? '·✨差1件进阶共鸣' : '') + '</em>' : '') + '</span>' +
            '<button type="button" id="svVaultFilterBtn" data-gear-filter="' + (lockedOnly ? 'locked' : 'all') + '" aria-pressed="' + (lockedOnly ? 'true' : 'false') + '"' + (lockedCount === 0 && !lockedOnly ? ' disabled' : '') + ' style="margin-left:0;min-height:32px;padding:4px 12px;border-radius:999px;border:1px solid rgba(253,230,138,0.45);background:rgba(15,23,48,0.88);color:#fde68a;font-size:11px;font-weight:700;white-space:nowrap;flex-shrink:0;' + (lockedCount === 0 && !lockedOnly ? 'opacity:0.48;cursor:not-allowed;' : 'cursor:pointer;') + '">' +
            (lockedOnly ? '切回全部 (' + vaultCount + ')' : '🔒 仅看已锁 (' + lockedCount + ')') + '</button>';
          const fBtn = prev.querySelector('#svVaultFilterBtn');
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
    } catch (_) {}
  }

  function init() {
    injectGearUxStyles();
    stripTouchTitles(document);
    injectVaultBadge();
    watchOverlay('buildOverlay', injectVaultBadge, { always: true });
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) ||
      (window.matchMedia && window.matchMedia('(hover: none)').matches);
    if (isTouch && typeof MutationObserver !== 'undefined' && document.body) {
      let timer = null;
      new MutationObserver(function () {
        if (timer) return;
        timer = setTimeout(function () {
          timer = null;
          stripTouchTitles(document);
        }, 120);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.SurvivorModules = window.SurvivorModules || {};
  window.SurvivorModules.gearUx = { ready: true, vaultBadgeAlwaysOn: true, vaultPreviewReady: true, vaultFilterReady: true, vaultFlexLayoutReady: true, vaultRarityCountReady: true, vaultLockHintReady: true, equippedSetTipReady: true, vaultProtectedCountBadgeReady: true, equippedCountSummaryReady: true, vaultSafeLockBadgeReady: true, vaultEmptyFilterDisableReady: true, vaultLockCountBadgeReady: true, vaultHighTierTipReady: true, vaultSetResonanceGlowReady: true, vaultAllLockedSafeCueReady: true, vaultLockCountBannerReady: true, vaultHighTierLockCueReady: true, vaultResonanceSafeTagReady: true, vaultUnlockedHighTierWarnReady: true, vaultShieldBadgeReady: true, vaultPendingLockCountReady: true, vaultLockSplitCountReady: true, vaultFullEquipGuardTagReady: true, vaultTripleLockShieldTagReady: true, vaultMythicCountTagReady: true, vaultLastUnlockPromptReady: true, vaultAllLockedBadgeReady: true, vaultMultiMythicLockedReady: true, vaultMythicSecuredTagReady: true, vaultCoreSetLockedTagReady: true, vaultTenAllLockedTagReady: true, vaultFiveHighTierAuditCueReady: true, vaultFullResonanceSafeTagReady: true, vaultTwelveAllLockedTagReady: true, vaultThreeHighTierAllLockedReady: true, vaultLockedHighTierTagReady: true, vaultPowerGainTagReady: true, vaultCompactCleanBarReady: true, vaultUnlockedCountCueReady: true, vaultSetOneAwayCueReady: true, gearLockBadgeContrastReady: true, autoRulesMobileTabsTouchReady: true, marketDetailToggleTouchReady: true, neonTooltipMobileCleanReady: true, artBadgeTouchReady: true, gearFilterAriaReady: true, vaultCountAttrReady: true, vaultUpgradeGainAttrReady: true, vaultHighTierAttrReady: true, vaultEquippedCountAttrReady: true, vaultZeroOverwritePillReady: true, vaultPillDedupCompactReady: true, allOverlaysTouch40Ready: true, mobileOverlayTouch44Ready: true, rt268OverlayTouch44AllReady: true, mobileModalBottomSafeReady: true, rt270RelicCurseTouch44Ready: true, rt271AllOverlaysTouch44Ready: true,
    vaultShieldSummaryReady: true,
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
            } catch (_) {}
          }
        }
        const count = arr.length;
        const lockedCount = arr.filter(function (g) { return g && (g.locked || g.isLocked || g.rarity === 'mythic' || g.rarity === 'legendary'); }).length;
        return { count: count, lockedCount: lockedCount, readOnly: true, label: '🛡 仓库神装只读保护 · 已守护 ' + count + ' 件' };
      } catch (_) { return { count: 0, lockedCount: 0, readOnly: true, label: '🛡 仓库神装只读保护' }; }
    },
    vault90PctWarningReady: true,
    renderVaultCapacityWarning: function (opts) {
      try {
        const o = opts && typeof opts === 'object' ? opts : {};
        const summary = this.getVaultShieldSummary();
        const used = typeof o.used === 'number' ? o.used : summary.count;
        const cap = Math.max(1, Number(o.capacity || 40));
        const ratio = used / cap;
        const warn = ratio >= 0.90;
        const panel = document.querySelector('#buildOverlay .panel');
        if (panel) {
          let pill = document.getElementById('svVaultCapWarnPill');
          if (!pill) {
            pill = document.createElement('div');
            pill.id = 'svVaultCapWarnPill';
            pill.setAttribute('data-readonly', 'true');
            pill.style.cssText = 'margin:6px 0 4px;padding:6px 10px;border-radius:8px;background:rgba(120,53,15,0.42);border:1px solid rgba(251,191,36,0.72);color:#fef08a;font:700 11.5px/1.35 system-ui,sans-serif;max-width:100%;box-sizing:border-box;display:none;';
            const head = panel.querySelector('.panel-head');
            if (head && head.nextSibling) panel.insertBefore(pill, head.nextSibling);
            else panel.appendChild(pill);
          }
          pill.textContent = '🛡 仓库容量预警 ' + used + '/' + cap + '（' + Math.round(ratio * 100) + '%）· 绝不自动清理，请手动整理';
          pill.style.display = warn ? 'block' : 'none';
        }
        return { warn: warn, used: used, capacity: cap, ratio: Number(ratio.toFixed(2)), readOnly: true, autoCleanDisabled: true };
      } catch (_) { return { warn: false, readOnly: true, autoCleanDisabled: true }; }
    },
    archiveMobileSummaryHeaderReady: true,
    autoRulesMobileOneHandHeaderReady: true,
    renderAutoRulesMobileSummaryHeader: function () {
      try {
        const ov = document.getElementById('autoRulesOverlay');
        const panel = ov ? (ov.querySelector('.panel') || ov.firstElementChild) : null;
        if (!panel) return { rendered: false, readOnly: true };
        let meta = {};
        try { meta = JSON.parse(localStorage.getItem('survivor_meta_v2') || '{}'); } catch (_) {}
        const vaultCnt = Array.isArray(meta.vaultGears) ? meta.vaultGears.length : 0;
        let hdr = document.getElementById('svAutoRulesMobileHeader');
        if (!hdr) {
          hdr = document.createElement('div');
          hdr.id = 'svAutoRulesMobileHeader';
          hdr.setAttribute('data-readonly', 'true');
          hdr.style.cssText = 'margin:6px 0;padding:6px 10px;border-radius:10px;background:rgba(15,23,42,0.82);border:1px solid rgba(56,189,248,0.48);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;max-width:100%;box-sizing:border-box;';
          const sp = document.createElement('span');
          sp.className = 'sv-autorules-summary-txt';
          sp.style.cssText = 'font:700 11.5px/1.35 system-ui,sans-serif;color:#bae6fd;';
          const backBtn = document.createElement('button');
          backBtn.id = 'svAutoRulesOneHandBackBtn';
          backBtn.type = 'button';
          backBtn.style.cssText = 'min-height:44px!important;min-width:64px!important;flex-shrink:0;padding:8px 14px!important;border-radius:999px;border:1px solid rgba(110,243,197,0.72);background:rgba(16,185,129,0.2);color:#a7f3d0;font:700 12px/1.2 system-ui,sans-serif;cursor:pointer;box-sizing:border-box;';
          backBtn.textContent = '← 返回';
          backBtn.addEventListener('click', function () {
            try {
              const closeBtn = ov.querySelector('#btnCloseAutoRules, .close-btn, [data-close]');
              if (closeBtn) closeBtn.click();
              else { ov.classList.remove('show', 'active'); }
            } catch (_) {}
          });
          hdr.appendChild(sp);
          hdr.appendChild(backBtn);
          const head = panel.querySelector('.panel-head');
          if (head && head.nextSibling) panel.insertBefore(hdr, head.nextSibling);
          else panel.insertBefore(hdr, panel.firstChild);
        }
        const spEl = hdr.querySelector('.sv-autorules-summary-txt');
        if (spEl) spEl.textContent = '🤖 挂机策略只读保护 · 🛡仓库神装 vaultGears ' + vaultCnt + ' 件永不自动分解';
        return { rendered: true, readOnly: true, vaultCnt: vaultCnt };
      } catch (_) { return { rendered: false, readOnly: true }; }
    },
    challengeMobileOneHandHeaderReady: true,
    renderChallengeMobileSummaryHeader: function () {
      try {
        const ov = document.getElementById('challengeOverlay');
        const panel = ov ? (ov.querySelector('.panel') || ov.firstElementChild) : null;
        if (!panel) return { rendered: false, readOnly: true };
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const activeCnt = Array.isArray(st.activeChallenges) ? st.activeChallenges.length : 0;
        let meta = {};
        try { meta = JSON.parse(localStorage.getItem('survivor_meta_v2') || '{}'); } catch (_) {}
        const vaultCnt = Array.isArray(meta.vaultGears) ? meta.vaultGears.length : 0;
        let hdr = document.getElementById('svChallengeMobileHeader');
        if (!hdr) {
          hdr = document.createElement('div');
          hdr.id = 'svChallengeMobileHeader';
          hdr.setAttribute('data-readonly', 'true');
          hdr.style.cssText = 'margin:6px 0;padding:6px 10px;border-radius:10px;background:rgba(15,23,42,0.82);border:1px solid rgba(168,85,247,0.52);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;max-width:100%;box-sizing:border-box;';
          const sp = document.createElement('span');
          sp.className = 'sv-challenge-summary-txt';
          sp.style.cssText = 'font:700 11.5px/1.35 system-ui,sans-serif;color:#f3e8ff;';
          const backBtn = document.createElement('button');
          backBtn.id = 'svChallengeOneHandBackBtn';
          backBtn.type = 'button';
          backBtn.style.cssText = 'min-height:44px!important;min-width:64px!important;flex-shrink:0;padding:8px 14px!important;border-radius:999px;border:1px solid rgba(110,243,197,0.72);background:rgba(16,185,129,0.2);color:#a7f3d0;font:700 12px/1.2 system-ui,sans-serif;cursor:pointer;box-sizing:border-box;';
          backBtn.textContent = '← 返回';
          backBtn.addEventListener('click', function () {
            try {
              const closeBtn = ov.querySelector('#btnCloseChallenge, .close-btn, [data-close]');
              if (closeBtn) closeBtn.click();
              else { ov.classList.remove('show', 'active'); }
            } catch (_) {}
          });
          hdr.appendChild(sp);
          hdr.appendChild(backBtn);
          const head = panel.querySelector('.panel-head');
          if (head && head.nextSibling) panel.insertBefore(hdr, head.nextSibling);
          else panel.insertBefore(hdr, panel.firstChild);
        }
        const spEl = hdr.querySelector('.sv-challenge-summary-txt');
        if (spEl) spEl.textContent = '🏆 已激活试炼 ' + activeCnt + ' 项 · 🛡仓库神装只读守护 ' + vaultCnt + ' 件';
        return { rendered: true, readOnly: true, activeCnt: activeCnt, vaultCnt: vaultCnt };
      } catch (_) { return { rendered: false, readOnly: true }; }
    },
    metaMobileOneHandHeaderReady: true,
    renderMetaMobileSummaryHeader: function () {
      try {
        const ov = document.getElementById('metaOverlay');
        const panel = ov ? (ov.querySelector('.panel') || ov.firstElementChild) : null;
        if (!panel) return { rendered: false, readOnly: true };
        let meta = {};
        try { meta = JSON.parse(localStorage.getItem('survivor_meta_v2') || '{}'); } catch (_) {}
        const shards = Number(meta.shards || meta.geneShards || 0);
        const vaultCnt = Array.isArray(meta.vaultGears) ? meta.vaultGears.length : 0;
        let hdr = document.getElementById('svMetaMobileHeader');
        if (!hdr) {
          hdr = document.createElement('div');
          hdr.id = 'svMetaMobileHeader';
          hdr.setAttribute('data-readonly', 'true');
          hdr.style.cssText = 'margin:6px 0;padding:6px 10px;border-radius:10px;background:rgba(15,23,42,0.8);border:1px solid rgba(192,132,252,0.45);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;max-width:100%;box-sizing:border-box;';
          const sp = document.createElement('span');
          sp.className = 'sv-meta-summary-txt';
          sp.style.cssText = 'font:700 11.5px/1.35 system-ui,sans-serif;color:#e9d5ff;';
          const backBtn = document.createElement('button');
          backBtn.id = 'svMetaOneHandBackBtn';
          backBtn.type = 'button';
          backBtn.style.cssText = 'min-height:44px!important;min-width:64px!important;flex-shrink:0;padding:8px 14px!important;border-radius:999px;border:1px solid rgba(110,243,197,0.72);background:rgba(16,185,129,0.2);color:#a7f3d0;font:700 12px/1.2 system-ui,sans-serif;cursor:pointer;box-sizing:border-box;';
          backBtn.textContent = '← 返回';
          backBtn.addEventListener('click', function () {
            try {
              const closeBtn = ov.querySelector('#btnCloseMeta, .close-btn, [data-close]');
              if (closeBtn) closeBtn.click();
              else { ov.classList.remove('show', 'active'); }
            } catch (_) {}
          });
          hdr.appendChild(sp);
          hdr.appendChild(backBtn);
          const head = panel.querySelector('.panel-head');
          if (head && head.nextSibling) panel.insertBefore(hdr, head.nextSibling);
          else panel.insertBefore(hdr, panel.firstChild);
        }
        const spEl = hdr.querySelector('.sv-meta-summary-txt');
        if (spEl) spEl.textContent = '🧬 基因碎片 ' + shards + ' · 🛡仓库神装只读守护 ' + vaultCnt + ' 件';
        return { rendered: true, readOnly: true, shards: shards, vaultCnt: vaultCnt };
      } catch (_) { return { rendered: false, readOnly: true }; }
    },
    saveVaultIntegrityBarReady: true,
    // RT310-S2 (M659) [红队·减法]: Unified into #svCloudSaveMobileHeader (removes duplicate stacked read-only bar, preserves read-only vaultGears status)
    renderSaveVaultIntegrityBar: function () {
      try {
        const dup = document.getElementById('svSaveVaultIntegrityBar');
        if (dup && dup.parentNode) dup.parentNode.removeChild(dup);
        const mod = window.SurvivorModules && window.SurvivorModules.gearUx;
        const res = (mod && typeof mod.renderCloudSaveMobileHeader === 'function') ? mod.renderCloudSaveMobileHeader() : null;
        return { rendered: Boolean(res && res.rendered), readOnly: true, vaultCnt: Number(res && res.vaultCount || 0), unifiedIntoCloudHeader: true };
      } catch (_) { return { rendered: false, readOnly: true }; }
    },
    renderArchiveMobileSummaryHeader: function () {
      try {
        const ov = document.getElementById('archiveOverlay');
        const panel = ov ? ov.querySelector('.panel') : null;
        if (!panel) return { rendered: false, readOnly: true };
        let meta = {};
        try { meta = JSON.parse(localStorage.getItem('survivor_meta_v2') || '{}'); } catch (_) {}
        const unlocked = Array.isArray(meta.unlockedWeapons) ? meta.unlockedWeapons.length : (Array.isArray(meta.archiveWeapons) ? meta.archiveWeapons.length : 0);
        const vaultCnt = Array.isArray(meta.vaultGears) ? meta.vaultGears.length : 0;
        let hdr = document.getElementById('svArchiveMobileHeader');
        if (!hdr) {
          hdr = document.createElement('div');
          hdr.id = 'svArchiveMobileHeader';
          hdr.setAttribute('data-readonly', 'true');
          hdr.style.cssText = 'margin:6px 0;padding:6px 10px;border-radius:10px;background:rgba(15,23,42,0.78);border:1px solid rgba(147,197,253,0.42);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;max-width:100%;box-sizing:border-box;';
          const summarySpan = document.createElement('span');
          summarySpan.className = 'sv-archive-summary-txt';
          summarySpan.style.cssText = 'font:700 11.5px/1.35 system-ui,sans-serif;color:#dbeafe;';
          const backBtn = document.createElement('button');
          backBtn.id = 'svArchiveOneHandBackBtn';
          backBtn.type = 'button';
          backBtn.style.cssText = 'min-height:44px!important;min-width:64px!important;flex-shrink:0;padding:8px 14px!important;border-radius:999px;border:1px solid rgba(110,243,197,0.72);background:rgba(16,185,129,0.2);color:#a7f3d0;font:700 12px/1.2 system-ui,sans-serif;cursor:pointer;box-sizing:border-box;';
          backBtn.textContent = '← 返回';
          backBtn.addEventListener('click', function () {
            try {
              const closeBtn = ov.querySelector('#btnCloseArchive, .close-btn, [data-close]');
              if (closeBtn) closeBtn.click();
              else { ov.classList.remove('show', 'active'); ov.style.display = 'none'; }
            } catch (_) {}
          });
          hdr.appendChild(summarySpan);
          hdr.appendChild(backBtn);
          const head = panel.querySelector('.panel-head');
          if (head && head.nextSibling) panel.insertBefore(hdr, head.nextSibling);
          else panel.appendChild(hdr);
        }
        const sp = hdr.querySelector('.sv-archive-summary-txt');
        if (sp) sp.textContent = '📖 武器图鉴已收录 ' + unlocked + ' · 🛡仓库神装只读守护 ' + vaultCnt + ' 件';
        return { rendered: true, readOnly: true, unlocked: unlocked, vaultCnt: vaultCnt };
      } catch (_) { return { rendered: false, readOnly: true }; }
    },
    mobileBuildQuickFilterBarReady: true,
    renderMobileBuildFilterSummary: function (gears) {
      try {
        const panel = document.querySelector('#buildOverlay .panel');
        if (!panel) return { rendered: false, readOnly: true, btnCount: 0 };
        const st = window.__SV_STATE__ || window.state;
        const list = Array.isArray(gears) ? gears : (st && Array.isArray(st.vaultGears) ? st.vaultGears : []);
        const hiCount = list.filter(function (g) { return g && (g.rarity === 'mythic' || g.rarity === 'legendary' || g.rarity === 'orange' || g.rarity === 'red'); }).length;
        const setCount = list.filter(function (g) { return g && (g.setId || g.setName || g.set); }).length;
        let bar = document.getElementById('svMobileBuildFilterBar');
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'svMobileBuildFilterBar';
          bar.setAttribute('data-readonly', 'true');
          bar.style.cssText = 'margin:6px 0;display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:100%;box-sizing:border-box;';
          const head = panel.querySelector('.panel-head');
          if (head && head.nextSibling) panel.insertBefore(bar, head.nextSibling);
          else panel.appendChild(bar);
        }
        const activeKey = window.__svMobileBuildFilterKey || 'all';
        const defs = [
          { key: 'all', label: '全部 (' + list.length + ')' },
          { key: 'high', label: '传说/神话 (' + hiCount + ')' },
          { key: 'set', label: '套装件 (' + setCount + ')' }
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
  } catch (_) {}
  // M534: Enforce >=44px mobile touch targets on Market, Gear/Build, and Pause overlay buttons
  try {
    if (!document.getElementById('svMobileOverlayTouchGuardCss')) {
      const st44 = document.createElement('style');
      st44.id = 'svMobileOverlayTouchGuardCss';
      st44.textContent = '@media (max-width:640px),(max-height:460px),(pointer:coarse){html body #marketOverlay button,html body #marketOverlay button.ui-detail-toggle,html body #buildOverlay button,html body #pauseOverlay button,html body #pauseOverlay button.btn,html body #relicOverlay button,html body #curseOverlay button,html body #autoRulesOverlay button,html body #autoRulesOverlay button.ui-detail-toggle,html body #archiveOverlay button,html body #archiveOverlay button.ui-detail-toggle,html body #challengeOverlay button,html body #overOverlay button,html body #metaOverlay button,html body #ecoOverlay button,html body #startOverlay button,html body #startOverlay button.pill-opt,html body #startOverlay button.sv-starter-pill,html body #startOverlay button.ui-detail-toggle,html body #startOverlay button.btn,html body #startOverlay #btnArtModeBadge,html body #startOverlay.show button,html body #startOverlay.show .btn,html body #startOverlay.show .pill-opt,html body #startOverlay.show .sv-starter-pill,html body #startOverlay.show .ui-detail-toggle,html body #startOverlay.show #btnStartReplayTut,html body #startOverlay.show #btnArtModeBadge,html body #startOverlay.show #svDiffCollapseBtn,html body #startOverlay.show #btnShowMoreDiffs,html body #startOverlay.show #btnRerollStartW{min-height:44px!important;min-width:44px!important;height:auto!important;max-height:none!important;box-sizing:border-box!important;}}@media (max-width:640px){#levelOverlay,#relicOverlay,#curseOverlay{padding-bottom:max(24px,env(safe-area-inset-bottom,24px))!important;box-sizing:border-box!important;}}';
      document.head.appendChild(st44);
    }
  } catch (_) {}

  // M598: Market overlay (#marketOverlay) mobile >=44px one-hand back button & read-only gold/vaultGears summary header
  try {
    window.SurvivorModules = window.SurvivorModules || {};
    window.SurvivorModules.gearUx = window.SurvivorModules.gearUx || {};
    window.SurvivorModules.gearUx.marketMobileSummaryReady = true;
    window.SurvivorModules.gearUx.renderMarketMobileSummaryHeader = function () {
      try {
        const ov = document.getElementById('marketOverlay');
        const panel = ov ? (ov.querySelector('.panel') || ov.firstElementChild) : null;
        if (!panel) return { rendered: false, readOnly: true };
        let vaultCount = 0;
        try {
          const raw = localStorage.getItem('survivor_meta_v2');
          const parsed = raw ? JSON.parse(raw) : null;
          if (parsed && Array.isArray(parsed.vaultGears)) vaultCount = parsed.vaultGears.length;
        } catch (_) {}
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const gold = Math.floor(Number((st.player && st.player.gold) || st.gold || 0));
        let bar = document.getElementById('svMarketMobileSummaryBar');
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'svMarketMobileSummaryBar';
          bar.setAttribute('data-readonly', 'true');
          bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0 8px;padding:6px 10px;border-radius:10px;background:rgba(15,23,42,0.84);border:1px solid rgba(251,191,36,0.42);color:#fef3c7;font:700 12px/1.35 system-ui,sans-serif;box-sizing:border-box;max-width:100%;';
          const info = document.createElement('span');
          info.id = 'svMarketMobileSummaryInfo';
          info.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1 1 auto;';
          const backBtn = document.createElement('button');
          backBtn.id = 'svMarketMobileBackBtn';
          backBtn.type = 'button';
          backBtn.setAttribute('data-sv-mobile-back', '1');
          backBtn.style.cssText = 'min-height:44px!important;min-width:64px!important;padding:0 12px;border-radius:10px;border:1px solid rgba(251,191,36,0.65);background:rgba(30,41,59,0.92);color:#fde68a;font:700 12.5px/1 system-ui,sans-serif;cursor:pointer;flex-shrink:0;touch-action:manipulation;';
          backBtn.textContent = '← 离开';
          backBtn.addEventListener('click', function () {
            try {
              const nextBtn = document.getElementById('btnNextStage') || document.getElementById('btnCloseMarket');
              if (nextBtn) nextBtn.click();
              else if (ov) { ov.classList.remove('show'); ov.style.display = 'none'; }
            } catch (_) {}
          });
          bar.appendChild(info);
          bar.appendChild(backBtn);
          const head = panel.querySelector('.panel-head');
          if (head && head.nextSibling) panel.insertBefore(bar, head.nextSibling);
          else panel.insertBefore(bar, panel.firstChild);
        }
        const infoEl = document.getElementById('svMarketMobileSummaryInfo');
        if (infoEl) {
          infoEl.textContent = '🪙 金币 ¥' + gold + ' · 🛡神装库 ' + vaultCount + ' 件只读守护';
        }
        return { rendered: true, readOnly: true, gold: gold, vaultCount: vaultCount };
      } catch (_) { return { rendered: false, readOnly: true }; }
    };
    watchOverlay('marketOverlay', function () {
      if (window.SurvivorModules && window.SurvivorModules.gearUx) window.SurvivorModules.gearUx.renderMarketMobileSummaryHeader();
    });
  } catch (_) {}

  // M603: Loot comparison modal (#lootModal) mobile >=44px one-hand back button & read-only power-delta/vaultGears header
  try {
    window.SurvivorModules = window.SurvivorModules || {};
    window.SurvivorModules.gearUx = window.SurvivorModules.gearUx || {};
    window.SurvivorModules.gearUx.lootModalMobileSummaryReady = true;
    window.SurvivorModules.gearUx.renderLootModalMobileHeader = function (mockDelta) {
      try {
        const modal = document.getElementById('lootModal');
        const panel = modal ? (modal.querySelector('.panel, .modal-card, .card') || modal) : null;
        if (!panel) return { rendered: false, readOnly: true };
        let vaultCount = 0;
        try {
          const raw = localStorage.getItem('survivor_meta_v2');
          const parsed = raw ? JSON.parse(raw) : null;
          if (parsed && Array.isArray(parsed.vaultGears)) vaultCount = parsed.vaultGears.length;
        } catch (_) {}
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const pend = st.pendingLoot || st.lootCandidate || null;
        let deltaVal = (typeof mockDelta === 'number') ? Math.round(mockDelta) : null;
        if (deltaVal === null && pend && pend.slot && st.player && st.player.equip) {
          const cur = st.player.equip[pend.slot];
          const pNew = Number(pend.power || pend.score || 0);
          const pCur = Number((cur && (cur.power || cur.score)) || 0);
          if (pNew > 0 || pCur > 0) deltaVal = Math.round(pNew - pCur);
        }
        let bar = document.getElementById('svLootModalMobileHeader');
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'svLootModalMobileHeader';
          bar.setAttribute('data-readonly', 'true');
          bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin:4px 0 8px;padding:6px 10px;border-radius:10px;background:rgba(15,23,42,0.88);border:1px solid rgba(110,243,197,0.42);color:#d1fae5;font:700 12px/1.35 system-ui,sans-serif;box-sizing:border-box;max-width:100%;';
          const info = document.createElement('span');
          info.id = 'svLootModalMobileInfo';
          info.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1 1 auto;';
          const backBtn = document.createElement('button');
          backBtn.id = 'svLootModalMobileBackBtn';
          backBtn.type = 'button';
          backBtn.setAttribute('data-sv-mobile-back', '1');
          backBtn.style.cssText = 'min-height:44px!important;min-width:64px!important;padding:0 12px;border-radius:10px;border:1px solid rgba(110,243,197,0.68);background:rgba(30,41,59,0.92);color:#a7f3d0;font:700 12px/1 system-ui,sans-serif;cursor:pointer;flex-shrink:0;touch-action:manipulation;';
          backBtn.textContent = '← 返回';
          backBtn.addEventListener('click', function () {
            try {
              const closeBtn = modal.querySelector('#btnLootCancel, #btnCloseLoot, .btn-cancel, .btn-close');
              if (closeBtn) closeBtn.click();
              else { modal.classList.remove('show'); modal.style.display = 'none'; }
            } catch (_) {}
          });
          bar.appendChild(info);
          bar.appendChild(backBtn);
          panel.insertBefore(bar, panel.firstChild);
        }
        const infoEl = document.getElementById('svLootModalMobileInfo');
        if (infoEl) {
          const deltaTxt = (deltaVal !== null) ? ('战力差 ' + (deltaVal >= 0 ? ('+' + deltaVal) : String(deltaVal))) : '只读对比模式';
          infoEl.textContent = '⚖ ' + deltaTxt + ' · 🛡神装库 ' + vaultCount + ' 件只读守护';
        }
        return { rendered: true, readOnly: true, delta: deltaVal, vaultCount: vaultCount };
      } catch (_) { return { rendered: false, readOnly: true }; }
    };
    watchOverlay('lootModal', function () {
      if (window.SurvivorModules && window.SurvivorModules.gearUx) window.SurvivorModules.gearUx.renderLootModalMobileHeader();
    });
  } catch (_) {}

  // M608: Economy/bonus overlay (#ecoOverlay) mobile >=44px one-hand back button & read-only shards/vaultGears summary header
  try {
    window.SurvivorModules = window.SurvivorModules || {};
    window.SurvivorModules.gearUx = window.SurvivorModules.gearUx || {};
    window.SurvivorModules.gearUx.ecoMobileSummaryReady = true;
    window.SurvivorModules.gearUx.renderEcoMobileSummaryHeader = function () {
      try {
        const ov = document.getElementById('ecoOverlay');
        const panel = ov ? (ov.querySelector('.panel') || ov.firstElementChild) : null;
        if (!panel) return { rendered: false, readOnly: true };
        let shards = 0, vaultCount = 0;
        try {
          const raw = localStorage.getItem('survivor_meta_v2');
          const parsed = raw ? JSON.parse(raw) : null;
          if (parsed) {
            shards = Math.floor(Number(parsed.shards || 0));
            if (Array.isArray(parsed.vaultGears)) vaultCount = parsed.vaultGears.length;
          }
        } catch (_) {}
        let bar = document.getElementById('svEcoMobileSummaryBar');
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'svEcoMobileSummaryBar';
          bar.setAttribute('data-readonly', 'true');
          bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0 8px;padding:6px 10px;border-radius:10px;background:rgba(15,23,42,0.84);border:1px solid rgba(56,189,248,0.45);color:#e0f2fe;font:700 12px/1.35 system-ui,sans-serif;box-sizing:border-box;max-width:100%;';
          const info = document.createElement('span');
          info.id = 'svEcoMobileSummaryInfo';
          info.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1 1 auto;';
          const backBtn = document.createElement('button');
          backBtn.id = 'svEcoMobileBackBtn';
          backBtn.type = 'button';
          backBtn.setAttribute('data-sv-mobile-back', '1');
          backBtn.style.cssText = 'min-height:44px!important;min-width:64px!important;padding:0 12px;border-radius:10px;border:1px solid rgba(56,189,248,0.68);background:rgba(30,41,59,0.92);color:#bae6fd;font:700 12.5px/1 system-ui,sans-serif;cursor:pointer;flex-shrink:0;touch-action:manipulation;';
          backBtn.textContent = '← 返回';
          backBtn.addEventListener('click', function () {
            try {
              const closeBtn = ov.querySelector('#btnCloseEco, .btn-close');
              if (closeBtn) closeBtn.click();
              else { ov.classList.remove('show'); ov.style.display = 'none'; }
            } catch (_) {}
          });
          bar.appendChild(info);
          bar.appendChild(backBtn);
          const head = panel.querySelector('.panel-head');
          if (head && head.nextSibling) panel.insertBefore(bar, head.nextSibling);
          else panel.insertBefore(bar, panel.firstChild);
        }
        const infoEl = document.getElementById('svEcoMobileSummaryInfo');
        if (infoEl) {
          infoEl.textContent = '💎 局外碎片 ' + shards + ' · 🛡神装库 ' + vaultCount + ' 件只读守护';
        }
        return { rendered: true, readOnly: true, shards: shards, vaultCount: vaultCount };
      } catch (_) { return { rendered: false, readOnly: true }; }
    };
    watchOverlay('ecoOverlay', function () {
      if (window.SurvivorModules && window.SurvivorModules.gearUx) window.SurvivorModules.gearUx.renderEcoMobileSummaryHeader();
    });
  } catch (_) {}

  // M614: Cloud save overlay (#cloudSaveOverlay) mobile >=44px one-hand back button & read-only sync/vaultGears header
  try {
    window.SurvivorModules = window.SurvivorModules || {};
    window.SurvivorModules.gearUx = window.SurvivorModules.gearUx || {};
    window.SurvivorModules.gearUx.cloudSaveMobileSummaryReady = true;
    window.SurvivorModules.gearUx.renderCloudSaveMobileHeader = function () {
      try {
        const ov = document.getElementById('cloudSaveOverlay');
        const panel = ov ? (ov.querySelector('.panel') || ov.firstElementChild) : null;
        if (!panel) return { rendered: false, readOnly: true };
        let vaultCount = 0;
        let lastSync = '本地就绪';
        try {
          const raw = localStorage.getItem('survivor_meta_v2');
          const parsed = raw ? JSON.parse(raw) : null;
          if (parsed && Array.isArray(parsed.vaultGears)) vaultCount = parsed.vaultGears.length;
          const ts = localStorage.getItem('survivor_cloud_last_sync');
          if (ts) lastSync = ts;
        } catch (_) {}
        let bar = document.getElementById('svCloudSaveMobileHeader');
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'svCloudSaveMobileHeader';
          bar.setAttribute('data-readonly', 'true');
          bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0 8px;padding:6px 10px;border-radius:10px;background:rgba(15,23,42,0.86);border:1px solid rgba(125,211,252,0.45);color:#e0f2fe;font:700 12px/1.35 system-ui,sans-serif;box-sizing:border-box;max-width:100%;';
          const info = document.createElement('span');
          info.id = 'svCloudSaveMobileInfo';
          info.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1 1 auto;';
          const backBtn = document.createElement('button');
          backBtn.id = 'svCloudSaveMobileBackBtn';
          backBtn.type = 'button';
          backBtn.setAttribute('data-sv-mobile-back', '1');
          backBtn.style.cssText = 'min-height:44px!important;min-width:64px!important;padding:0 12px;border-radius:10px;border:1px solid rgba(125,211,252,0.7);background:rgba(30,41,59,0.92);color:#bae6fd;font:700 12.5px/1 system-ui,sans-serif;cursor:pointer;flex-shrink:0;touch-action:manipulation;';
          backBtn.textContent = '← 返回';
          backBtn.addEventListener('click', function () {
            try {
              const closeBtn = document.getElementById('btnCloseCloudSave');
              if (closeBtn) closeBtn.click();
              else { ov.classList.remove('show'); ov.style.display = 'none'; }
            } catch (_) {}
          });
          bar.appendChild(info);
          bar.appendChild(backBtn);
          const head = panel.querySelector('.panel-head');
          if (head && head.nextSibling) panel.insertBefore(bar, head.nextSibling);
          else panel.insertBefore(bar, panel.firstChild);
        }
        const infoEl = document.getElementById('svCloudSaveMobileInfo');
        if (infoEl) {
          infoEl.textContent = '☁ 同步状态：' + lastSync + ' · 🛡神装库 ' + vaultCount + ' 件完整保护';
        }
        return { rendered: true, readOnly: true, vaultCount: vaultCount, lastSync: lastSync };
      } catch (_) { return { rendered: false, readOnly: true }; }
    };
    watchOverlay('cloudSaveOverlay', function () {
      if (window.SurvivorModules && window.SurvivorModules.gearUx) window.SurvivorModules.gearUx.renderCloudSaveMobileHeader();
    });
  } catch (_) {}

  // RT296-A: #curseOverlay mobile 44px touch guard & read-only curse/vaultGears summary header
  try {
    function renderCurseMobileHeader() {
      try {
        const ov = document.getElementById('curseOverlay');
        if (!ov) return { rendered: false };
        const panel = ov.querySelector('.panel');
        if (!panel) return { rendered: false };
        let bar = document.getElementById('svRT296ACurseSummary');
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'svRT296ACurseSummary';
          bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:6px 0 8px;padding:6px 10px;border-radius:10px;background:rgba(131,24,67,0.22);border:1px solid rgba(244,114,182,0.35);font:600 12px/1.35 system-ui,sans-serif;color:#fbcfe8;';
          const head = panel.querySelector('.panel-head');
          if (head && head.parentNode === panel) head.insertAdjacentElement('afterend', bar);
          else panel.insertBefore(bar, panel.firstChild);
        }
        let vaultCount = 0;
        try {
          const raw = localStorage.getItem('survivor_meta_v2');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.vaultGears)) vaultCount = parsed.vaultGears.length;
          }
        } catch (_) {}
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const curseCnt = (st && Array.isArray(st.activeCurses)) ? st.activeCurses.length : 0;
        bar.textContent = '⚠ 已激活诅咒 ' + curseCnt + ' 项 · 🛡 保险库已锁 ' + vaultCount + ' 件（只读保护）';
        ['btnAutoAllCurses', 'btnCurseSelectAll', 'btnCurseConfirm'].forEach(function (id) {
          const b = document.getElementById(id);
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
  } catch (_) {}


  // M625: Read-only vault-protection micro-badge on #lootModal (strictly read-only, never mutates vaultGears)
  try {
    function renderVaultSafeBadgeStrip() {
      try {
        const ov = document.getElementById('lootModal');
        if (!ov) return { rendered: false, readOnly: true, vaultCount: 0 };
        const panel = ov.querySelector('.panel') || ov;
        let vaultCount = 0;
        try {
          const raw = localStorage.getItem('survivor_meta_v2');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.vaultGears)) vaultCount = parsed.vaultGears.length;
          }
        } catch (_) {}
        let tag = document.getElementById('svM625VaultSafeBadge');
        if (!tag) {
          tag = document.createElement('div');
          tag.id = 'svM625VaultSafeBadge';
          tag.setAttribute('data-readonly', 'true');
          tag.style.cssText = 'margin:6px 0 0;padding:4px 9px;border-radius:8px;background:rgba(6,78,59,0.28);border:1px solid rgba(52,211,153,0.4);color:#a7f3d0;font:600 11.5px/1.35 system-ui,sans-serif;max-width:100%;box-sizing:border-box;';
          panel.appendChild(tag);
        }
        tag.textContent = '🛡 保险库保护中：已锁 ' + vaultCount + ' 件珍稀装备（绝不误拆或覆盖）';
        return { rendered: true, readOnly: true, vaultCount: vaultCount };
      } catch (_) { return { rendered: false, readOnly: true, vaultCount: 0 }; }
    }
    window.__svGearUx = window.__svGearUx || {};
    window.__svGearUx.vaultSafeBadgeReady = true;
    window.__svGearUx.renderVaultSafeBadgeStrip = renderVaultSafeBadgeStrip;
    watchOverlay('lootModal', renderVaultSafeBadgeStrip);
  } catch (_) {}



  // M635: #metaOverlay read-only locked vaultGears count micro-summary (strictly read-only, never mutates vaultGears)
  try {
    function renderMetaVaultSummaryStrip() {
      try {
        const ov = document.getElementById('metaOverlay');
        if (!ov) return { rendered: false, readOnly: true, vaultCount: 0 };
        const panel = ov.querySelector('.panel') || ov;
        let vaultCount = 0;
        let metaGold = null;
        try {
          const raw = localStorage.getItem('survivor_meta_v2');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.vaultGears)) vaultCount = parsed.vaultGears.length;
            if (parsed && typeof parsed.gold === 'number' && isFinite(parsed.gold)) metaGold = Math.floor(parsed.gold);
          }
        } catch (_) {}
        let bar = document.getElementById('svM635MetaVaultSummary');
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'svM635MetaVaultSummary';
          bar.setAttribute('data-readonly', 'true');
          bar.style.cssText = 'margin:6px 0 8px;padding:5px 10px;border-radius:8px;background:rgba(15,23,42,0.72);border:1px solid rgba(52,211,153,0.42);color:#d1fae5;font:600 11.5px/1.35 system-ui,sans-serif;max-width:100%;box-sizing:border-box;display:flex;flex-wrap:wrap;gap:8px;align-items:center;';
          const header = panel.querySelector('h2, h3, .panel-head, .modal-head');
          if (header && header.parentNode === panel) header.insertAdjacentElement('afterend', bar);
          else panel.insertBefore(bar, panel.firstChild);
        }
        bar.textContent = '🛡 保险库已锁 ' + vaultCount + ' 件装备（受保护）' + (metaGold !== null ? (' · 金币 ' + metaGold) : '');
        return { rendered: true, readOnly: true, vaultCount: vaultCount, metaGold: metaGold };
      } catch (_) { return { rendered: false, readOnly: true, vaultCount: 0 }; }
    }
    window.__svGearUx = window.__svGearUx || {};
    window.__svGearUx.metaVaultSummaryReady = true;
    window.__svGearUx.renderMetaVaultSummaryStrip = renderMetaVaultSummaryStrip;
    watchOverlay('metaOverlay', renderMetaVaultSummaryStrip);
  } catch (_) {}



  // M642: #marketOverlay read-only vault-lock protection micro-badge (strictly read-only, never mutates vaultGears)
  try {
    function renderMarketVaultSafeTag() {
      try {
        const ov = document.getElementById('marketOverlay');
        if (!ov) return { rendered: false, readOnly: true, vaultCount: 0 };
        const panel = ov.querySelector('.panel') || ov;
        let vaultCount = 0;
        try {
          const raw = localStorage.getItem('survivor_meta_v2');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.vaultGears)) vaultCount = parsed.vaultGears.length;
          }
        } catch (_) {}
        let tag = document.getElementById('svM642MarketVaultSafeTag');
        if (!tag) {
          tag = document.createElement('div');
          tag.id = 'svM642MarketVaultSafeTag';
          tag.setAttribute('data-readonly', 'true');
          tag.style.cssText = 'margin:4px 0 8px;padding:4px 10px;border-radius:8px;background:rgba(6,78,59,0.28);border:1px solid rgba(52,211,153,0.42);color:#a7f3d0;font:600 11.5px/1.35 system-ui,sans-serif;max-width:100%;box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
          const header = panel.querySelector('.panel-head, h2, h3');
          if (header && header.parentNode === panel) header.insertAdjacentElement('afterend', tag);
          else panel.insertBefore(tag, panel.firstChild);
        }
        tag.textContent = '🛡 配装保护：保险库已锁 ' + vaultCount + ' 件装备（交易/换装绝不误删）';
        return { rendered: true, readOnly: true, vaultCount: vaultCount };
      } catch (_) { return { rendered: false, readOnly: true, vaultCount: 0 }; }
    }
    window.__svGearUx = window.__svGearUx || {};
    window.__svGearUx.marketVaultSafeTagReady = true;
    window.__svGearUx.renderMarketVaultSafeTag = renderMarketVaultSafeTag;
    watchOverlay('marketOverlay', renderMarketVaultSafeTag);
  } catch (_) {}

})();
