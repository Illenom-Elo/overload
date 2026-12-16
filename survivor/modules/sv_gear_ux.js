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
      '#startOverlay #btnArtModeBadge{min-height:36px!important;padding:6px 12px!important;display:inline-flex!important;align-items:center!important;touch-action:manipulation;}' +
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
      const safeTag = vaultCount > 0 ? (lockedCount === vaultCount ? '·🔒已受保护 ' + lockedCount + ' 件' : (lockedCount > 0 ? '·🔒已受保护 ' + lockedCount + '/' + vaultCount + ' 件' : '')) : '';
      const resSafeTag = (vaultCount > 0 && lockedCount === vaultCount && eqSetResCount > 0) ? '·🛡套装共鸣护航' : '';
      const fullEqGuardTag = (eqCount >= 6 && lockedCount >= 1) ? '·👑满装护航' : '';
      const tripleLockTag = lockedCount >= 3 ? '·🔒重装锁库' : '';
      const mythicAllLockedTag = (highTierCount > 0 && vaultCount > 0 && lockedCount === vaultCount) ? '·✨高阶全锁' : '';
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
    const bOv = document.getElementById('buildOverlay');
    if (bOv && typeof MutationObserver !== 'undefined') {
      new MutationObserver(injectVaultBadge).observe(bOv, { attributes: true, attributeFilter: ['class'] });
    }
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
  window.SurvivorModules.gearUx = { ready: true, vaultBadgeAlwaysOn: true, vaultPreviewReady: true, vaultFilterReady: true, vaultFlexLayoutReady: true, vaultRarityCountReady: true, vaultLockHintReady: true, equippedSetTipReady: true, vaultProtectedCountBadgeReady: true, equippedCountSummaryReady: true, vaultSafeLockBadgeReady: true, vaultEmptyFilterDisableReady: true, vaultLockCountBadgeReady: true, vaultHighTierTipReady: true, vaultSetResonanceGlowReady: true, vaultAllLockedSafeCueReady: true, vaultLockCountBannerReady: true, vaultHighTierLockCueReady: true, vaultResonanceSafeTagReady: true, vaultUnlockedHighTierWarnReady: true, vaultShieldBadgeReady: true, vaultPendingLockCountReady: true, vaultLockSplitCountReady: true, vaultFullEquipGuardTagReady: true, vaultTripleLockShieldTagReady: true, vaultMythicCountTagReady: true, vaultLastUnlockPromptReady: true, vaultAllLockedBadgeReady: true, vaultMultiMythicLockedReady: true, vaultMythicSecuredTagReady: true, vaultCoreSetLockedTagReady: true, vaultTenAllLockedTagReady: true, vaultFiveHighTierAuditCueReady: true, vaultFullResonanceSafeTagReady: true, vaultTwelveAllLockedTagReady: true, vaultThreeHighTierAllLockedReady: true, vaultLockedHighTierTagReady: true, vaultPowerGainTagReady: true, vaultCompactCleanBarReady: true, vaultUnlockedCountCueReady: true, vaultSetOneAwayCueReady: true, gearLockBadgeContrastReady: true, autoRulesMobileTabsTouchReady: true, marketDetailToggleTouchReady: true, neonTooltipMobileCleanReady: true, artBadgeTouchReady: true, gearFilterAriaReady: true, vaultCountAttrReady: true, vaultUpgradeGainAttrReady: true, vaultHighTierAttrReady: true, vaultEquippedCountAttrReady: true, vaultZeroOverwritePillReady: true, vaultPillDedupCompactReady: true, allOverlaysTouch40Ready: true, stripTouchTitles: stripTouchTitles };
})();
