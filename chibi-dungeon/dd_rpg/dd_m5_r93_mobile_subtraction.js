/* M5_B07D_R93: Mobile First-Screen Subtraction & First-3-Minutes Clean UX
 * Strictly mobile-scoped (<= 768px). Preserves 100% of features via 1-tap <details> folds
 * while removing information-wall clutter and duplicate docks from the first screen.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DD_M5_R93_SUBTRACTION_INIT__) return;
  window.__DD_M5_R93_SUBTRACTION_INIT__ = true;

  function isMobileViewport() {
    return window.innerWidth <= 768;
  }

  const FOLD_ICONS = {
    ddMobFacFold: '<svg class="dd-ui-svg dd-fold-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 20V9l4-3 4 3 4-3 4 3v11H4z" fill="#caa46a" stroke="#160f0d" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 20v-5h4v5" fill="#2d1e3e" stroke="#160f0d" stroke-width="1.5"/></svg>',
    ddMobRosterToolsFold: '<svg class="dd-ui-svg dd-fold-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="#f4b942" stroke="#160f0d" stroke-width="1.6"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" stroke="#d8c7eb" stroke-width="1.8" stroke-linecap="round"/></svg>',
    ddMobExpTelemetryFold: '<svg class="dd-ui-svg dd-fold-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 18V9h4v9H4zm6 0V5h4v13h-4zm6 0v-6h4v6h-4z" fill="#93c5fd" stroke="#160f0d" stroke-width="1.6" stroke-linejoin="round"/></svg>'
  };
  function setFoldSummaryHtml(sumEl, foldId, labelText) {
    if (!sumEl) return;
    sumEl.innerHTML = '<span style="display:inline-flex;align-items:center;min-width:0;">' + (FOLD_ICONS[foldId] || '') + '<span>' + labelText + '</span></span>';
  }
  function ensureFold(id, summaryText, parent, beforeNode) {
    let det = document.getElementById(id);
    if (!det) {
      det = document.createElement('details');
      det.id = id;
      det.className = 'dd-mob-fold';
      det.setAttribute('role', 'region');
      det.setAttribute('aria-label', summaryText);
      const sum = document.createElement('summary');
      sum.className = 'dd-mob-fold-sum';
      setFoldSummaryHtml(sum, id, summaryText);
      det.appendChild(sum);
      det.addEventListener('toggle', () => {
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('ui_click', { gainScale: 0.55, pitchMul: det.open ? 1.06 : 0.94 }); } catch (_) {}
      });
      const body = document.createElement('div');
      body.className = 'dd-mob-fold-body';
      det.appendChild(body);
      if (beforeNode && beforeNode.parentNode === parent) {
        parent.insertBefore(det, beforeNode);
      } else {
        parent.appendChild(det);
      }
    } else {
      det.setAttribute('aria-label', summaryText);
      const sum = det.querySelector('.dd-mob-fold-sum');
      if (sum && sum.textContent.trim() !== summaryText) setFoldSummaryHtml(sum, id, summaryText);
    }
    return det;
  }

  function moveIntoFold(el, foldId, summaryText, parent, beforeNode) {
    if (!el || !parent) return;
    const det = ensureFold(foldId, summaryText, parent, beforeNode);
    const body = det.querySelector('.dd-mob-fold-body');
    if (body && el.parentNode !== body) {
      body.appendChild(el);
    }
  }

  function syncQuickstartFooterClass() {
    const qs = document.getElementById('ddQuickStartCard');
    const sec = document.getElementById('secStagecoach');
    const hamlet = document.getElementById('hamletView');
    const qsVisible = !!(
      isMobileViewport() &&
      qs &&
      sec && !sec.classList.contains('hidden') &&
      hamlet && !hamlet.classList.contains('hidden') &&
      qs.offsetParent !== null &&
      qs.getBoundingClientRect().height > 20
    );
    if (document.body && document.body.classList) document.body.classList.toggle('dd-r93-qs-clean', qsVisible);
  }

  function applyMobileSubtraction() {
    syncQuickstartFooterClass();
    if (!isMobileViewport()) return;
    const _isEnMob = !!(window.DD_LANG === 'en' || window.__DD_LANG__ === 'en' || (document.documentElement && /^en/i.test(document.documentElement.lang || '')) || (document.getElementById('btnLangHamlet') && /中文/.test(document.getElementById('btnLangHamlet').textContent || '')));
    const _sFac = document.querySelector('#ddMobFacFold > summary');
    if (_sFac) setFoldSummaryHtml(_sFac, 'ddMobFacFold', _isEnMob ? 'Town Upgrades & Filters (Tap to expand)' : '城镇设施升级与招募筛选（点击展开）');
    const _sRt = document.querySelector('#ddMobRosterToolsFold > summary');
    if (_sRt) setFoldSummaryHtml(_sRt, 'ddMobRosterToolsFold', _isEnMob ? 'Party Presets & Roster Filters (Tap to expand)' : '编队预设与花名册筛选（点击展开）');
    const _sExp = document.querySelector('#ddMobExpTelemetryFold > summary');
    if (_sExp) setFoldSummaryHtml(_sExp, 'ddMobExpTelemetryFold', _isEnMob ? 'Power Rating, Achievements & Guide (Tap to expand)' : '战力评估、成就与新手进度（点击展开）');

    // 1. Stagecoach (#secStagecoach): fold Town Facilities + Party Presets/Roster Toolbar
    const secSc = document.getElementById('secStagecoach');
    if (secSc) {
      const scGrid = document.getElementById('stagecoachGrid');
      if (scGrid) {
        ['hamletFacilitiesBar', 'ddStagecoachAdvisorBar'].forEach((cid) => {
          const el = document.getElementById(cid);
          if (el && el.parentNode === secSc) {
            moveIntoFold(
              el,
              'ddMobFacFold',
              ((window.DD_LANG === 'en' || (document.getElementById('btnLangHamlet') && /中文/.test(document.getElementById('btnLangHamlet').textContent || ''))) ? 'Town Upgrades & Filters (Tap to expand)' : '城镇设施升级与招募筛选（点击展开）'),
              secSc,
              scGrid
            );
          }
        });
      }

      const rosterGrid = document.getElementById('rosterGrid');
      if (rosterGrid) {
        ['ddPartyPresetBar', 'ddRosterToolbar', 'ddPartyPresetsCard'].forEach((cid) => {
          const el = document.getElementById(cid);
          if (el && el.parentNode === secSc) {
            moveIntoFold(
              el,
              'ddMobRosterToolsFold',
              ((window.DD_LANG === 'en' || window.__DD_LANG === 'en' || (document.documentElement && /^en/i.test(document.documentElement.lang || '')) || (document.getElementById('btnLangHamlet') && /中文/.test(document.getElementById('btnLangHamlet').textContent || ''))) ? 'Party Presets & Roster Filters (Tap to expand)' : '编队预设与花名册筛选（点击展开）'),
              secSc,
              rosterGrid
            );
          }
        });
      }
    }

    // 2. Expedition (#secExpedition): bring Region Map + Supply Presets to Screen 1,
    //    fold secondary telemetry bars, and move Daily Seed hub below Region Map
    const secExp = document.getElementById('secExpedition');
    if (secExp) {
      const regionGrid = document.getElementById('regionMapGrid');
      const supplyBar = document.getElementById('ddSupplyPresetBar');
      const sectionBar = Array.from(secExp.children).find(
        (el) => el.classList && el.classList.contains('section-bar')
      );
      const anchorBefore = sectionBar || supplyBar || regionGrid;

      ['ddReadinessGuardBar', 'ddExpeditionReadinessHost', 'ddOnboardingHost', 'ddExpeditionIntelBar'].forEach((cid) => {
        const el = document.getElementById(cid);
        if (el && el.parentNode === secExp) {
          moveIntoFold(
            el,
            'ddMobExpTelemetryFold',
            ((window.DD_LANG === 'en' || window.__DD_LANG === 'en' || (document.documentElement && /^en/i.test(document.documentElement.lang || '')) || (document.getElementById('btnLangHamlet') && /中文/.test(document.getElementById('btnLangHamlet').textContent || ''))) ? 'Power Rating, Achievements & Guide (Tap to expand)' : '战力评估、成就与新手进度（点击展开）'),
            secExp,
            anchorBefore
          );
        }
      });

      // Place Daily Seed / Build Code hub cleanly right after regionMapGrid so dungeons appear on Screen 1
      const hubCard = document.getElementById('ddM5R39HubCard');
      if (hubCard && regionGrid && hubCard.parentNode === secExp && hubCard.compareDocumentPosition(regionGrid) & Node.DOCUMENT_POSITION_FOLLOWING) {
        if (regionGrid.nextSibling) {
          secExp.insertBefore(hubCard, regionGrid.nextSibling);
        } else {
          secExp.appendChild(hubCard);
        }
      }
    }
  }

  function scheduleApply() {
    if (scheduleApply._t) clearTimeout(scheduleApply._t);
    scheduleApply._t = setTimeout(applyMobileSubtraction, 60);
  }

  function boot() {
    applyMobileSubtraction();
    setTimeout(applyMobileSubtraction, 120);
    setTimeout(applyMobileSubtraction, 360);
    setTimeout(applyMobileSubtraction, 800);
    if (window.DDEvents && typeof window.DDEvents.on === 'function') {
      ['sanctuary:render', 'sanctuary:tab_change', 'hamlet:render', 'combat:start', 'combat:turn', 'ui:refresh'].forEach((evName) => {
        window.DDEvents.on(evName, () => {
          syncQuickstartFooterClass();
          scheduleApply();
        });
      });
    }
    window.addEventListener('resize', scheduleApply, { passive: true });
    window.addEventListener('dd:lang-changed', scheduleApply);
    document.addEventListener('click', (ev) => {
      const target = ev.target && ev.target.closest
        ? ev.target.closest('#btnLangHamlet, #btnLangDungeon, #btnExpandHamlet, #btnQuickStart, .nav-pill, .nav-tab, .q-btn, #tabStagecoach, #tabExpedition, #tabPrepHub, #tabBlacksmith, #tabTavern, #tabSanitarium, #tabCodex, #btnStartExpedition, .dd-supply-preset-btn, #btnQuickLaunch')
        : null;
      if (target) {
        syncQuickstartFooterClass();
        setTimeout(applyMobileSubtraction, 60);
        setTimeout(applyMobileSubtraction, 240);
      }
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.DDM5R93MobileSubtraction = { apply: applyMobileSubtraction };
})();
