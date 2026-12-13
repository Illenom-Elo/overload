/**
 * Overload Survivor Mode — M23-C2 Level-Up Keyboard Shortcuts 1/2/3 (sv_levelup_keys.js)
 *  - Lets PC players pick level-up cards instantly via keys 1, 2, 3 (inspired by Brotato / 20MTD)
 *  - Clicks the .card element directly (never inner .lv-op-btn ban/lock buttons!)
 *  - Displays crisp keycap corner badges on desktop pointer devices only (hidden on touchscreens)
 *  - Strictly gated to #levelOverlay.show and ignores inputs/textareas
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__SV_LEVELUP_KEYS_INIT__) return;
  window.__SV_LEVELUP_KEYS_INIT__ = true;

  const style = document.createElement('style');
  style.textContent = `
    .sv-keycap-badge {
      display: none;
      position: absolute;
      top: 8px;
      right: 8px;
      min-width: 22px;
      height: 22px;
      padding: 0 5px;
      border-radius: 5px;
      background: rgba(7, 19, 38, 0.94);
      border: 1.5px solid #6ef3c5;
      color: #e6fff7;
      font: 800 11px/19px ui-monospace, SFMono-Regular, monospace;
      box-shadow: 0 0 8px rgba(110, 243, 197, 0.35);
      text-align: center;
      pointer-events: none;
      z-index: 5;
    }
    .sv-keycap-badge.sv-keycap-confirm {
      background: #6ef3c5 !important;
      color: #06131f !important;
      transform: scale(1.18);
      box-shadow: 0 0 12px rgba(110, 243, 197, 0.85);
    }
    .sv-keycap-badge.sv-keycap-best {
      background: rgba(66, 42, 6, 0.96);
      border-color: #fde047;
      color: #fef08a;
      box-shadow: 0 0 12px rgba(250, 204, 21, 0.65);
    }
    .sv-keycap-focus {
      outline: 2px solid #6ef3c5 !important;
      outline-offset: 2px;
      box-shadow: 0 0 18px rgba(110, 243, 197, 0.45) !important;
    }
    @keyframes svRerollPulse {
      0% { transform: scale(1); box-shadow: 0 0 0 rgba(110,243,197,0); }
      50% { transform: scale(1.06); box-shadow: 0 0 14px rgba(110,243,197,0.75); }
      100% { transform: scale(1); box-shadow: 0 0 0 rgba(110,243,197,0); }
    }
    .sv-reroll-pulse { animation: svRerollPulse 0.35s ease-out 1; }
    .sv-keycap-confirm-flash {
      border-color: #fde047 !important;
      box-shadow: 0 0 18px rgba(250, 204, 21, 0.72) !important;
      transition: box-shadow 0.18s ease-out;
    }
    .sv-keycap-emerald-flash { border-color: #34d399 !important; box-shadow: 0 0 20px rgba(16, 185, 129, 0.85) !important; transition: box-shadow 0.18s ease-out; }
    .sv-keycap-pressed {
      transform: scale(0.97);
      box-shadow: 0 0 22px rgba(110, 243, 197, 0.72) !important;
      transition: transform 120ms ease, box-shadow 120ms ease;
    }
    #svLvKeyFooter {
      display: none;
      margin-top: 8px;
      max-width: 100%;
      box-sizing: border-box;
      padding: 0 6px;
      overflow-wrap: anywhere;
      text-align: center;
      font: 600 11px/1.35 system-ui, -apple-system, sans-serif;
      color: #94a3b8;
    }
    #svLvTouchHint {
      display: none;
      margin-top: 6px;
      max-width: 100%;
      box-sizing: border-box;
      padding: 0 6px;
      text-align: center;
      font: 600 11px/1.3 system-ui, -apple-system, sans-serif;
      color: #94a3b8;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    @media (hover: none), (pointer: coarse) {
      #svLvTouchHint { display: block; }
    }
    @media (hover: hover) and (pointer: fine) {
      .sv-keycap-badge { display: inline-block; }
      #svLvKeyFooter { display: block; }
    }
  `;
  document.head.appendChild(style);

  function getLevelCards() {
    const ov = document.getElementById('levelOverlay');
    if (!ov || !ov.classList.contains('show')) return [];
    return Array.from(ov.querySelectorAll('.grid-3 > .card')).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  }

  function decorateCards() {
    const cards = getLevelCards();
    const comboIdxs = [];
    cards.forEach((card, idx) => {
      if (idx > 2) return;
      if (card.classList.contains('sv-synergy-card-ready') || card.querySelector('.sv-instant-fuse, .sv-synergy-chip')) {
        comboIdxs.push(idx);
      }
    });
    const uniqueBestIdx = comboIdxs.length === 1 ? comboIdxs[0] : -1;
    cards.forEach((card, idx) => {
      if (idx > 2) return;
      if (getComputedStyle(card).position === 'static') {
        card.style.position = 'relative';
      }
      let badge = card.querySelector('.sv-keycap-badge');
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'sv-keycap-badge';
        card.appendChild(badge);
      }
      const isBest = idx === uniqueBestIdx;
      badge.classList.toggle('sv-keycap-best', isBest);
      badge.textContent = isBest ? ('★' + String(idx + 1) + '推荐') : String(idx + 1);
    });
    const ov = document.getElementById('levelOverlay');
    if (ov && ov.classList.contains('show')) {
      const rBtn = ov.querySelector('#btnRerollLevel, #btnLvReroll, button[id*="reroll" i]') ||
        Array.from(ov.querySelectorAll('button')).find((b) => (b.textContent || '').includes('刷新') && b.offsetWidth > 0);
      if (rBtn && !rBtn.querySelector('.sv-keycap-inline')) {
        const kb = document.createElement('span');
        kb.className = 'sv-keycap-badge sv-keycap-inline';
        kb.style.cssText = 'position:static;margin-left:5px;vertical-align:middle;';
        kb.textContent = 'R';
        rBtn.appendChild(kb);
      }
      const grid = ov.querySelector('.grid-3');
      if (grid && grid.parentNode) {
        let ft = ov.querySelector('#svLvKeyFooter');
        if (!ft) {
          ft = document.createElement('div');
          ft.id = 'svLvKeyFooter';
          grid.insertAdjacentElement('afterend', ft);
        }
        let th = ov.querySelector('#svLvTouchHint');
        if (!th) {
          th = document.createElement('div');
          th.id = 'svLvTouchHint';
          th.textContent = '👆轻点卡片即选';
          ft.insertAdjacentElement('afterend', th);
        }
        if (focusedIdx < 0) {
          const rerollAvail = Boolean(ov.querySelector('#btnRerollLevel:not(:disabled), #btnLvReroll:not(:disabled)') || Array.from(ov.querySelectorAll('button')).some((b) => (b.textContent || '').includes('刷新') && !b.disabled && b.offsetWidth > 0));
          const lastRerollLeft = Boolean(rerollAvail && rBtn && /(?:剩余|剩|\(|\b)1(?:次|\)|\b)/.test(rBtn.textContent || ''));
          const hasInstantFuseCard = cards.some((c) => Boolean(c.querySelector('.sv-instant-fuse')));
          const enterFuseTag = hasInstantFuseCard ? ' · ⚡回车直融' : '';
          const dualRecTag = comboIdxs.length >= 2 ? ' · ⚡双推任选' : '';
          const finalGambleTag = (lastRerollLeft && uniqueBestIdx < 0 && comboIdxs.length === 0) ? ' · 🎲放手一搏' : '';
          const rerollTag = (lastRerollLeft ? (uniqueBestIdx < 0 ? ' · [R] 最后一搏刷新' : ' · [R] 仅余1次刷新') : (rerollAvail ? ' · [R] 换一批' : ' · [R] 刷新')) + enterFuseTag + dualRecTag + finalGambleTag;
          ft.style.color = uniqueBestIdx >= 0 ? '#fde047' : (rerollAvail ? '#bae6fd' : '#94a3b8');
          ft.textContent = cards.length === 1
            ? '⌨ [1/Enter] 确认'
            : (cards.length === 2
              ? '⌨ [1/2] 秒选 · [Enter] 确认'
              : (uniqueBestIdx >= 0
              ? ('★优先按 [' + (uniqueBestIdx + 1) + '] 秒选融合 · [Enter] 直选推荐 · [←/→/A/D] 切换' + rerollTag)
              : ('⌨ [1/2/3] 秒选 · [←/→/Tab] 切换 · [Enter] 确认' + rerollTag)));
        }
      }
    }
  }

  function triggerIndex(idx) {
    const cards = getLevelCards();
    const target = cards[idx];
    if (!target) return false;
    target.classList.add('sv-keycap-pressed', 'sv-keycap-confirm-flash', 'sv-keycap-emerald-flash');
    setTimeout(() => { try { target.classList.remove('sv-keycap-emerald-flash'); } catch (_) {} }, 180);
    const kb = target.querySelector('.sv-keycap-badge'); if (kb) { kb.classList.add('sv-keycap-confirm'); setTimeout(() => { try { kb.classList.remove('sv-keycap-confirm'); } catch (_) {} }, 180); }
    setTimeout(() => { try { target.classList.remove('sv-keycap-confirm-flash'); } catch (_) {} }, 180);
    setTimeout(() => target.classList.remove('sv-keycap-pressed'), 120);
    focusedIdx = -1;
    cards.forEach((c) => c.classList.remove('sv-keycap-focus'));
    target.click();
    return true;
  }

  let focusedIdx = -1;

  function syncFooterText(txt) {
    try {
      const ft = document.getElementById('svLvKeyFooter');
      if (ft) ft.textContent = txt || '⌨ [1/2/3] 秒选 · [←/→/A/D] 切换 · [Enter] 确认 · [R] 刷新';
    } catch (_) {}
  }

  function applyFocus(nextIdx) {
    const cards = getLevelCards();
    if (!cards.length) { focusedIdx = -1; syncFooterText(); return false; }
    focusedIdx = ((nextIdx % cards.length) + cards.length) % cards.length;
    cards.forEach((c, i) => c.classList.toggle('sv-keycap-focus', i === focusedIdx));
    const focusedCard = cards[focusedIdx];
    const isFuseReadyCard = Boolean(focusedCard && (focusedCard.classList.contains('sv-synergy-card-ready') || focusedCard.classList.contains('sv-ready-fusion') || focusedCard.querySelector('.sv-synergy-pulse, .sv-instant-fuse')));
    const isRecCard = Boolean(isFuseReadyCard || (focusedCard && (focusedCard.classList.contains('sv-synergy-card') || focusedCard.classList.contains('sv-synergy-best') || focusedCard.querySelector('.sv-synergy-badge'))));
    try { const ftEl = document.getElementById('svLvKeyFooter'); if (ftEl) ftEl.style.color = isFuseReadyCard ? '#fde047' : ''; } catch (_) {}
    syncFooterText('⌨ 当前焦点: #' + (focusedIdx + 1) + (isFuseReadyCard ? ' · ⏎ 回车立合超武' : (isRecCard ? ' · ★当前聚焦推荐卡' : '')) + ' · [Enter] 确认 · [Esc] 取消');
    return true;
  }

  window.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    const cards = getLevelCards();
    if (!cards.length) return;
    if (e.key === '1' || e.key === '2' || e.key === '3') {
      const idx = parseInt(e.key, 10) - 1;
      if (triggerIndex(idx)) {
        focusedIdx = -1;
        e.preventDefault();
      }
    } else if (e.key === 'Tab' && cards.length >= 2) {
      const ov = document.getElementById('levelOverlay');
      if (ov && ov.classList.contains('show')) {
        const next = focusedIdx < 0 ? 0 : (e.shiftKey ? focusedIdx - 1 : focusedIdx + 1);
        if (applyFocus(next)) e.preventDefault();
      }
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      if (applyFocus(focusedIdx < 0 ? 0 : focusedIdx + 1)) e.preventDefault();
    } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      if (applyFocus(focusedIdx < 0 ? cards.length - 1 : focusedIdx - 1)) e.preventDefault();
    } else if ((e.key === 'Enter' || e.key === ' ') && focusedIdx >= 0 && focusedIdx < cards.length) {
      if (triggerIndex(focusedIdx)) {
        focusedIdx = -1;
        e.preventDefault();
      }
    } else if (e.key === 'Enter' && focusedIdx < 0) {
      const recCards = cards.filter((c) => c.classList && (c.classList.contains('sv-synergy-card-ready') || c.classList.contains('lv-card-prio')));
      if (recCards.length === 1) {
        const recIdx = cards.indexOf(recCards[0]);
        if (recIdx >= 0 && triggerIndex(recIdx)) {
          focusedIdx = -1;
          e.preventDefault();
        }
      }
    } else if (e.key === 'Escape' && focusedIdx >= 0) {
      focusedIdx = -1;
      cards.forEach((c) => c.classList.remove('sv-keycap-focus'));
      try {
        const ft = document.getElementById('svLvKeyFooter');
        if (ft) {
          const prev = ft.textContent;
          ft.textContent = '已取消焦点 · 可继续点选或按 [1]-[3]';
          setTimeout(() => { try { if (ft.textContent.startsWith('已取消焦点')) ft.textContent = prev; } catch (_) {} }, 1400);
        }
      } catch (_) {}
      e.preventDefault();
    } else if (e.key === 'r' || e.key === 'R') {
      const ov = document.getElementById('levelOverlay');
      if (ov && ov.classList.contains('show')) {
        const btn = ov.querySelector('#btnRerollLevel, #btnLvReroll, button[id*="reroll" i]') ||
          Array.from(ov.querySelectorAll('button')).find((b) => (b.textContent || '').includes('刷新') && !b.disabled && b.offsetWidth > 0);
        if (btn && !btn.disabled) {
          btn.classList.remove('sv-reroll-pulse'); void btn.offsetWidth; btn.classList.add('sv-reroll-pulse');
          setTimeout(() => { try { btn.classList.remove('sv-reroll-pulse'); } catch (_) {} }, 380);
          btn.click();
          focusedIdx = -1;
          cards.forEach((c) => c.classList.remove('sv-keycap-focus'));
          e.preventDefault();
        }
      }
    }
  });

  function attachTouchScrollGuard(ov) {
    if (!ov || ov.__svTouchGuardBound) return;
    ov.__svTouchGuardBound = true;
    let sx = 0, sy = 0, draggedUntil = 0;
    ov.addEventListener('touchstart', function (e) {
      const t = e.touches && e.touches[0];
      if (t) { sx = t.clientX; sy = t.clientY; }
    }, { passive: true });
    ov.addEventListener('touchmove', function (e) {
      const t = e.touches && e.touches[0];
      if (t && Math.hypot(t.clientX - sx, t.clientY - sy) > 16) {
        draggedUntil = Date.now() + 220;
      }
    }, { passive: true });
    ov.addEventListener('click', function (e) {
      if (Date.now() < draggedUntil) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    }, true);
  }

  function attachMouseFocusClear(ov) {
    if (!ov || ov.__svMouseFocusClearBound) return;
    ov.__svMouseFocusClearBound = true;
    ov.addEventListener('pointerover', function (e) {
      if (e.pointerType === 'touch' || focusedIdx < 0) return;
      const card = e.target && e.target.closest ? e.target.closest('.grid-3 > .card') : null;
      if (!card) return;
      focusedIdx = -1;
      getLevelCards().forEach((c) => c.classList.remove('sv-keycap-focus'));
    }, { passive: true });
  }

  function observeOverlay() {
    const ov = document.getElementById('levelOverlay');
    attachTouchScrollGuard(ov);
    attachMouseFocusClear(ov);
    if (!ov || typeof MutationObserver === 'undefined') return;
    let _decorRafPending = false;
    let _decorRunning = false;
    function scheduleDecorate() {
      if (_decorRunning || _decorRafPending) return;
      _decorRafPending = true;
      requestAnimationFrame(function () {
        _decorRafPending = false;
        if (!ov.classList.contains('show')) return;
        _decorRunning = true;
        try { decorateCards(); } finally { _decorRunning = false; }
      });
    }
    new MutationObserver(function () {
      if (ov.classList.contains('show')) {
        scheduleDecorate();
      } else if (focusedIdx >= 0) {
        focusedIdx = -1;
        ov.querySelectorAll('.sv-keycap-focus').forEach((c) => c.classList.remove('sv-keycap-focus'));
      }
    }).observe(ov, { attributes: true, attributeFilter: ['class'] });
    const lvChoices = document.getElementById('lvChoices');
    if (lvChoices) {
      new MutationObserver(function () {
        if (ov.classList.contains('show')) {
          scheduleDecorate();
        }
      }).observe(lvChoices, { childList: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', observeOverlay);
  } else {
    observeOverlay();
  }

  window.__svLevelupKeys = { ready: true, highContrastBadges: true, touchScrollGuardReady: true, arrowConfirmReady: true, hotkeyRerollReady: true, rerollKeycapBadgeReady: true, levelCardKeycapReady: true, levelKeyPressFeedbackReady: true, mouseClearKeyFocusReady: true, levelOverlayCloseFocusResetReady: true, escClearKeyFocusReady: true, levelKeyConfirmFlashReady: true, levelRerollPulseReady: true, levelArrowNavReady: true, rerollFocusResetReady: true, keyPickConfirmFlashReady: true, escBlurHintReady: true, pickCleanFocusReady: true, keyPickBestComboGlowReady: true, keyFocusFooterSyncReady: true, keyPickFlashReceiptReady: true, keyFooterBestComboTipReady: true, keyFooterRerollHintReady: true, keyFooterSingleCardTipReady: true, keyFooterTwoCardTipReady: true, keyFooterFocusEscTipReady: true, keyFooterEnterRecTipReady: true, keyTabCycleFocusReady: true, keyEnterDirectRecPickReady: true, keyFocusRecHighlightTipReady: true, keyLastRerollWarnTipReady: true, keyFooterInstantFuseTipReady: true, keyFooterLastChanceRerollTipReady: true, keyFooterEnterFuseTipReady: true, keyFooterOverflowGuardReady: true, keyFooterDualRecTipReady: true, keyFooterFinalGambleTipReady: true, levelKeyObserverStormGuardReady: true, mobileTapSelectHintReady: true, triggerIndex, decorateCards, applyFocus };
})();
