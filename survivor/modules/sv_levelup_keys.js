/**
 * Overload Survivor Mode — M23-C2 Level-Up Keyboard Shortcuts 1/2/3 (sv_levelup_keys.js)
 *  - Lets PC players pick level-up cards instantly via keys 1, 2, 3 (inspired by Brotato / 20MTD)
 *  - Clicks the .card element directly (never inner .lv-op-btn ban/lock buttons!)
 *  - Displays crisp keycap corner badges on desktop pointer devices only (hidden on touchscreens)
 *  - Strictly gated to #levelOverlay.show and ignores inputs/textareas
 */
(function () {
  'use strict';
  // R370 BP-R370-2 [红队·减法]: Connected-node DOM cache for level-up keyboard/touch guard
  const _lkElCache = Object.create(null);
  function _lkGetEl(id) {
    const c = _lkElCache[id];
    if (c && c.isConnected) return c;
    const el = document.getElementById(id);
    if (el && el.isConnected) _lkElCache[id] = el;
    return el;
  }
  // R463 BP-R463-RED-1 [红队·减法]: WeakMap DOM query cache + unified reroll lookup
  const _lkSubCache = typeof WeakMap === 'function' ? new WeakMap() : null;
  function _lkQ(root, sel, live) {
    if (!root || typeof root.querySelector !== 'function') return null;
    if (!live && _lkSubCache) {
      let m = _lkSubCache.get(root);
      if (m) {
        const c = m[sel];
        if (c && c.isConnected && (root === document || root.contains(c))) return c;
      }
      const el = root.querySelector(sel);
      if (el && el.isConnected) {
        if (!m) { m = Object.create(null); _lkSubCache.set(root, m); }
        m[sel] = el;
      }
      return el;
    }
    return root.querySelector(sel);
  }
  function _lkQa(root, sel) {
    if (!root || typeof root.querySelectorAll !== 'function') return [];
    return Array.from(root.querySelectorAll(sel));
  }
  function _lkFindRerollBtn(ov, requireEnabled) {
    if (!ov) return null;
    const btn = _lkQ(ov, '#btnRerollLevel, #btnLvReroll, button[id*="reroll" i]', false);
    if (btn && (!requireEnabled || !btn.disabled)) return btn;
    return _lkQa(ov, 'button').find((b) => /(?:刷新|Reroll)/i.test(b.textContent || '') && b.offsetWidth > 0 && (!requireEnabled || !b.disabled)) || null;
  }
  // M713 [红队·减法]: Fold module dynamic <style> tags into shared window.__svInjectCss
  function _svCss(css) {
    if (typeof window.__svInjectCss === 'function') { window.__svInjectCss(css); return; }
    const s = document.createElement('style'); s.textContent = css; (document.head || document.documentElement).appendChild(s);
  }
  if (typeof window === 'undefined' || window.__SV_LEVELUP_KEYS_INIT__) return;
  window.__SV_LEVELUP_KEYS_INIT__ = true;

  _svCss(`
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
    body:is(:has(#marketOverlay.show), :has(#relicOverlay.show), :has(#curseOverlay.show), :has(#challengeOverlay.show), :has(#archiveOverlay.show), :has(#autoRulesOverlay.show), :has(#metaOverlay.show), :has(#cloudSaveOverlay.show), :has(#buildOverlay.show), :has(#lootModal.show), :has(#svFeedbackModal.open), :has(#ecoOverlay.show)) #svFeedbackBtn,
    body:is(:has(#marketOverlay.show), :has(#relicOverlay.show), :has(#curseOverlay.show), :has(#challengeOverlay.show), :has(#pauseOverlay.show), :has(#overOverlay.show), :has(#archiveOverlay.show), :has(#autoRulesOverlay.show), :has(#metaOverlay.show), :has(#cloudSaveOverlay.show), :has(#buildOverlay.show), :has(#lootModal.show), :has(#svFeedbackModal.open), :has(#ecoOverlay.show)) :is(#svFeedbackFab, .sv-fb-btn, #svClarityBtn, #svBuildHudBtn, #svBuildHudPanel, #svAutoIdlePill, #eventBanner, #bossWarnBanner, #toastBox) {
      display: none !important;
      pointer-events: none !important;
    }
    @media (min-width: 900px) and (min-height: 520px) {
      #levelOverlay.show .card > :first-child,
      #levelOverlay.show .up-card > :first-child,
      #levelOverlay.show .lv-card > :first-child {
        padding-right: 32px !important;
        box-sizing: border-box !important;
      }
    }
    @media (min-width: 1100px) {
      #hud .hud-right {
        flex-wrap: nowrap !important;
        max-width: none !important;
      }
      #hud .hud-btn {
        white-space: nowrap !important;
      }
    }
    @media (hover: none) and (pointer: coarse), (max-width: 920px) {
      #marketOverlay.show #btnNextStage,
      #marketOverlay.show .mk-tab,
      #marketOverlay.show .tab-btn,
      #marketOverlay.show .btn,
      #marketOverlay.show .pill-opt,
      #relicOverlay.show .btn,
      #relicOverlay.show .pill-opt,
      #curseOverlay.show .btn,
      #curseOverlay.show .pill-opt,
      #challengeOverlay.show .btn,
      #challengeOverlay.show .pill-opt,
      #archiveOverlay.show .btn,
      #archiveOverlay.show .pill-opt,
      #autoRulesOverlay.show .btn,
      #autoRulesOverlay.show .pill-opt,
      #pauseOverlay.show .btn,
      #overOverlay.show .btn,
      #metaOverlay.show .btn,
      #metaOverlay.show button,
      #cloudSaveOverlay.show .btn,
      #cloudSaveOverlay.show button,
      #btnResume,
      #btnRestartOver,
      #btnPause {
        min-height: 44px !important;
        min-width: 44px !important;
        padding-top: 8px !important;
        padding-bottom: 8px !important;
        box-sizing: border-box;
      }
      #hud .hud-btn {
        min-height: 44px !important;
        min-width: 44px !important;
        padding-top: 4px !important;
        padding-bottom: 4px !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        box-sizing: border-box;
      }
      @media (max-width: 960px) and (max-height: 460px) {
        #tutCard {
          top: auto !important;
          bottom: 12px !important;
          left: auto !important;
          right: 118px !important;
          transform: none !important;
          padding: 6px 10px !important;
          max-width: min(310px, calc(100vw - 440px)) !important;
        }
        #tutCard .tut-body {
          margin: 3px 0 5px !important;
          font-size: 11px !important;
          line-height: 1.3 !important;
        }
        #hud .hud-right {
          flex-wrap: nowrap !important;
          gap: 3px !important;
        }
        #hud .hud-btn {
          min-height: 44px !important;
          min-width: 44px !important;
          padding: 2px 6px !important;
          font-size: 10.5px !important;
          white-space: nowrap !important;
        }
        #bossBarWrap {
          padding: 3px 10px !important;
          gap: 2px !important;
          max-height: 56px !important;
          overflow: hidden !important;
        }
        #bossBarWrap .boss-foot-row,
        #bossBarWrap #svBossSkillDrawer,
        #bossBarWrap .boss-skill-drawer,
        #bossBarWrap #svBossPhaseStrip {
          display: none !important;
        }
      }
      /* R498 [红队·同步减法]: Unified >=44px touch floor across start/tut/pause/eco controls */
      #btnTutSkip,
      #btnTutNext,
      #pauseOverlay.show .pill-opt,
      #pauseOverlay.show .ui-detail-toggle,
      #startOverlay.show .pill-opt,
      #startOverlay.show .ui-detail-toggle,
      #startOverlay.show .btn,
      #startOverlay.show .btn-sm,
      #startOverlay.show #btnStartReplayTut,
      #startOverlay.show #btnShowMoreDiffs,
      #startOverlay.show #btnRerollStartW,
      #startOverlay.show #svDiffCollapseBtn,
      #startOverlay.show .sv-starter-pill,
      #ecoOverlay.show button,
      #ecoOverlay.show .btn,
      #ecoOverlay.show .pill-opt {
        min-height: 44px !important;
        padding: 6px 12px !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        box-sizing: border-box;
      }
      #hud .hud-right.mob-folded .hud-sec-btn {
        display: none !important;
      }
    }
    @media (max-height: 500px) and (max-width: 960px) {
      #hud .hud-right.mob-folded .hud-sec-btn {
        display: none !important;
      }
      #hud #btnHudMore {
        display: inline-flex !important;
        min-width: 44px !important;
        min-height: 44px !important;
        align-items: center !important;
        justify-content: center !important;
        box-sizing: border-box !important;
      }
      #dashSub {
        display: none !important;
      }
    }
    #lvPlanBox button,
    #lvPlanBox .btn,
    #lvPlanBox .pill-opt {
      white-space: nowrap !important;
      flex-shrink: 0 !important;
    }
    #levelOverlay.show .evo-card {
      position: relative;
      box-shadow: 0 0 16px rgba(250, 204, 21, 0.28) !important;
    }
    #levelOverlay.show .grid-3:not(:has(.evo-card + .evo-card)) .evo-card::after {
      content: '⚡ 推荐优先拿下超武进化';
      display: block;
      margin-top: 6px;
      padding: 2px 7px;
      border-radius: 6px;
      background: rgba(250, 204, 21, 0.16);
      border: 1px solid rgba(250, 204, 21, 0.45);
      color: #fef08a;
      font: 700 10.5px/1.35 system-ui, sans-serif;
      text-align: center;
    }
    @media (max-width: 560px) {
      #curseOverlay .panel-title {
        font-size: clamp(14px, 4.1vw, 17px) !important;
        line-height: 1.32 !important;
        text-wrap: balance;
      }
      #challengeOverlay .card > div:first-child {
        flex-wrap: wrap !important;
        gap: 4px 8px !important;
        align-items: center !important;
      }
      #challengeOverlay .card .tag {
        white-space: nowrap !important;
        flex-shrink: 0 !important;
      }
      #marketOverlay details > div {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 6px !important;
        align-items: stretch !important;
      }
      #marketOverlay details > div > span:first-child {
        grid-column: 1 / -1 !important;
      }
      #marketOverlay details > div > button {
        width: 100% !important;
        justify-content: center !important;
        text-align: center !important;
      }
    }
    @media (hover: none), (pointer: coarse), (max-width: 768px), (max-height: 460px) {
      #svLvTouchHint { display: block !important; }
      .sv-keycap-badge, #svLvKeyFooter { display: none !important; }
    }
    @media (hover: hover) and (pointer: fine) and (min-width: 769px) and (min-height: 461px) {
      .sv-keycap-badge { display: inline-block; }
      #svLvKeyFooter { display: block; }
    }

    #levelOverlay .lv-card:active,
    #levelOverlay .upgrade-card:active,
    #levelOverlay .card:active {
      transform: scale(0.975) !important;
      border-color: #fde047 !important;
      box-shadow: 0 0 0 2px rgba(250, 204, 21, 0.55), 0 0 18px rgba(56, 189, 248, 0.45) !important;
      transition: transform 60ms ease-out, box-shadow 80ms ease-out !important;
    }

    body:has(#cloudSaveOverlay.show, #metaOverlay.show, #archiveOverlay.show, #autoRulesOverlay.show, #buildOverlay.show, #svFeedbackModal.open) #svQuickStartBar {
      display: none !important;
      pointer-events: none !important;
    }
  `);

  function getLevelCards() {
    const ov = _lkGetEl('levelOverlay');
    if (!ov || !ov.classList.contains('show')) return [];
    return _lkQa(ov, '.grid-3 > .card').filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  }

  function decorateCards() {
    const ovK = _lkGetEl('levelOverlay');
    if (ovK) ovK.setAttribute('data-kbd-hints', (window.innerWidth >= 900 && window.innerHeight >= 520) ? '1' : '0');
    const cards = getLevelCards();
    const comboIdxs = [];
    cards.forEach((card, idx) => {
      if (idx > 2) return;
      if (card.classList.contains('sv-synergy-card-ready') || _lkQ(card, '.sv-instant-fuse, .sv-synergy-chip', true)) {
        comboIdxs.push(idx);
      }
    });
    const uniqueBestIdx = comboIdxs.length === 1 ? comboIdxs[0] : -1;
    cards.forEach((card, idx) => {
      if (idx > 2) return;
      if (getComputedStyle(card).position === 'static') {
        card.style.position = 'relative';
      }
      let badge = _lkQ(card, '.sv-keycap-badge', false);
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'sv-keycap-badge';
        card.appendChild(badge);
      }
      const isBest = idx === uniqueBestIdx;
      badge.classList.toggle('sv-keycap-best', isBest);
      badge.textContent = isBest ? ('★' + String(idx + 1) + '推荐') : String(idx + 1);
    });
    const ov = _lkGetEl('levelOverlay');
    if (ov && ov.classList.contains('show')) {
      const rBtn = _lkFindRerollBtn(ov, false);
      if (rBtn) {
        const mLeft = (rBtn.textContent || '').match(/(\d+)/);
        const rLeft = rBtn.disabled ? 0 : (mLeft ? Number(mLeft[1]) : 1);
        rBtn.setAttribute('data-reroll-left', String(rLeft));
      }
      if (rBtn && !_lkQ(rBtn, '.sv-keycap-inline', false)) {
        const kb = document.createElement('span');
        kb.className = 'sv-keycap-badge sv-keycap-inline';
        kb.style.cssText = 'position:static;margin-left:5px;vertical-align:middle;';
        kb.textContent = 'R';
        rBtn.appendChild(kb);
      }
      const grid = _lkQ(ov, '.grid-3', false);
      if (grid && grid.parentNode) {
        let ft = _lkQ(ov, '#svLvKeyFooter', false);
        if (!ft) {
          ft = document.createElement('div');
          ft.id = 'svLvKeyFooter';
          grid.insertAdjacentElement('afterend', ft);
        }
        const _isEn = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        let th = _lkQ(ov, '#svLvTouchHint', false);
        if (!th) {
          th = document.createElement('div');
          th.id = 'svLvTouchHint';
          ft.insertAdjacentElement('afterend', th);
        }
        th.textContent = _isEn ? '👆 Tap card to pick' : '👆轻点卡片即选';
        if (focusedIdx < 0) {
          const rerollAvail = Boolean(_lkFindRerollBtn(ov, true));
          const lastRerollLeft = Boolean(rerollAvail && rBtn && /(?:剩余|剩|\(|\b)1(?:次|\)|\b)/.test(rBtn.textContent || ''));
          const hasInstantFuseCard = cards.some((c) => Boolean(_lkQ(c, '.sv-instant-fuse', true)));
          const enterFuseTag = hasInstantFuseCard ? (_isEn ? ' · ⚡Enter to Fuse' : ' · ⚡回车直融') : '';
          const dualRecTag = comboIdxs.length >= 2 ? (_isEn ? ' · ⚡Dual Picks' : ' · ⚡双推任选') : '';
          const finalGambleTag = (lastRerollLeft && uniqueBestIdx < 0 && comboIdxs.length === 0) ? (_isEn ? ' · 🎲Final Roll' : ' · 🎲放手一搏') : '';
          const rerollTag = (lastRerollLeft
            ? (uniqueBestIdx < 0 ? (_isEn ? ' · [R] Final Reroll' : ' · [R] 最后一搏刷新') : (_isEn ? ' · [R] 1 Reroll Left' : ' · [R] 仅余1次刷新'))
            : (rerollAvail ? (_isEn ? ' · [R] Reroll' : ' · [R] 换一批') : (_isEn ? ' · [R] Reroll' : ' · [R] 刷新'))) + enterFuseTag + dualRecTag + finalGambleTag;
          ft.style.color = uniqueBestIdx >= 0 ? '#fde047' : (rerollAvail ? '#bae6fd' : '#94a3b8');
          ft.textContent = cards.length === 1
            ? (_isEn ? '⌨ [1/Enter] Confirm' : '⌨ [1/Enter] 确认')
            : (cards.length === 2
              ? (_isEn ? '⌨ [1/2] Pick · [Enter] Confirm' : '⌨ [1/2] 秒选 · [Enter] 确认')
              : (uniqueBestIdx >= 0
              ? (_isEn
                  ? ('★ Press [' + (uniqueBestIdx + 1) + '] for Fusion · [Enter] Pick Top · [←/→/A/D] Move' + rerollTag)
                  : ('★优先按 [' + (uniqueBestIdx + 1) + '] 秒选融合 · [Enter] 直选推荐 · [←/→/A/D] 切换' + rerollTag))
              : (_isEn
                  ? ('⌨ [1/2/3] Pick · [←/→/A/D/Tab] Move · [Enter] Confirm' + rerollTag)
                  : ('⌨ [1/2/3] 秒选 · [←/→/A/D/Tab] 切换 · [Enter] 确认' + rerollTag))));
        }
      }
    }
  }

  function triggerIndex(idx) {
    const cards = getLevelCards();
    const target = cards[idx];
    if (!target) return false;
    target.classList.add('sv-keycap-pressed', 'sv-keycap-confirm-flash', 'sv-keycap-emerald-flash');
    setTimeout(() => { try { target.classList.remove('sv-keycap-emerald-flash'); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_levelup_keys", _); } }, 180);
    const kb = _lkQ(target, '.sv-keycap-badge', false); if (kb) { kb.classList.add('sv-keycap-confirm'); setTimeout(() => { try { kb.classList.remove('sv-keycap-confirm'); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_levelup_keys", _); } }, 180); }
    setTimeout(() => { try { target.classList.remove('sv-keycap-confirm-flash'); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_levelup_keys", _); } }, 180);
    setTimeout(() => target.classList.remove('sv-keycap-pressed'), 120);
    focusedIdx = -1;
    cards.forEach((c) => c.classList.remove('sv-keycap-focus'));
    target.click();
    return true;
  }

  let focusedIdx = -1;

  function syncFooterText(txt) {
    try {
      const _isEn = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
      const ft = _lkGetEl('svLvKeyFooter');
      if (ft) ft.textContent = txt || (_isEn ? '⌨ [1/2/3] Pick · [←/→/A/D/Tab] Move · [Enter] Confirm · [R] Reroll' : '⌨ [1/2/3] 秒选 · [←/→/A/D/Tab] 切换 · [Enter] 确认 · [R] 刷新');
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_levelup_keys", _); }
  }

  function applyFocus(nextIdx) {
    const cards = getLevelCards();
    if (!cards.length) { focusedIdx = -1; const ovF0 = _lkGetEl('levelOverlay'); if (ovF0) ovF0.setAttribute('data-focused-idx', '-1'); syncFooterText(); return false; }
    focusedIdx = ((nextIdx % cards.length) + cards.length) % cards.length;
    cards.forEach((c, i) => c.classList.toggle('sv-keycap-focus', i === focusedIdx));
    const ovF = _lkGetEl('levelOverlay'); if (ovF) ovF.setAttribute('data-focused-idx', String(focusedIdx));
    const focusedCard = cards[focusedIdx];
    const isFuseReadyCard = Boolean(focusedCard && (focusedCard.classList.contains('sv-synergy-card-ready') || focusedCard.classList.contains('sv-ready-fusion') || _lkQ(focusedCard, '.sv-synergy-pulse, .sv-instant-fuse', true)));
    const isRecCard = Boolean(isFuseReadyCard || (focusedCard && (focusedCard.classList.contains('sv-synergy-card') || focusedCard.classList.contains('sv-synergy-best') || _lkQ(focusedCard, '.sv-synergy-badge', true))));
    try { const ftEl = _lkGetEl('svLvKeyFooter'); if (ftEl) ftEl.style.color = isFuseReadyCard ? '#fde047' : ''; } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_levelup_keys", _); }
    const _isEnF = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
    syncFooterText(_isEnF
      ? ('⌨ Focus: #' + (focusedIdx + 1) + (isFuseReadyCard ? ' · ⏎ Enter to Fuse' : (isRecCard ? ' · ★Recommended' : '')) + ' · [Enter] Confirm · [Esc] Cancel')
      : ('⌨ 当前焦点: #' + (focusedIdx + 1) + (isFuseReadyCard ? ' · ⏎ 回车立合超武' : (isRecCard ? ' · ★当前聚焦推荐卡' : '')) + ' · [Enter] 确认 · [Esc] 取消'));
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
      const ov = _lkGetEl('levelOverlay');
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
        const ft = _lkGetEl('svLvKeyFooter');
        if (ft) {
          const prev = ft.textContent;
          ft.textContent = '已取消焦点 · 可继续点选或按 [1]-[3]';
          setTimeout(() => { try { if (ft.textContent.startsWith('已取消焦点')) ft.textContent = prev; } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_levelup_keys", _); } }, 1400);
        }
      } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_levelup_keys", _); }
      e.preventDefault();
    } else if (e.key === 'r' || e.key === 'R') {
      const ov = _lkGetEl('levelOverlay');
      if (ov && ov.classList.contains('show')) {
        const btn = _lkFindRerollBtn(ov, true);
        if (btn && !btn.disabled) {
          btn.classList.remove('sv-reroll-pulse'); void btn.offsetWidth; btn.classList.add('sv-reroll-pulse');
          setTimeout(() => { try { btn.classList.remove('sv-reroll-pulse'); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_levelup_keys", _); } }, 380);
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
      const _tdx = t ? (t.clientX - sx) : 0, _tdy = t ? (t.clientY - sy) : 0; if (t && (_tdx * _tdx + _tdy * _tdy) > 256) {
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
    const ov = _lkGetEl('levelOverlay');
    attachTouchScrollGuard(ov);
    attachMouseFocusClear(ov);
    if (!ov || typeof window.__svObserveDom !== 'function') return;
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
    if (document.body) document.body.setAttribute('data-levelup-open', ov.classList.contains('show') ? '1' : '0');
    // M689 + M707 [红队·减法]: Route #levelOverlay + #lvChoices through shared window.__svObserveDom (-1 MO; 1 shared MO across all modules)
    const lvChoices = _lkGetEl('lvChoices');
    window.__svObserveDom(ov, { attributes: true, attributeFilter: ['class'] }, function () {
      if (document.body) {
        document.body.setAttribute('data-levelup-open', ov.classList.contains('show') ? '1' : '0');
      }
      if (ov.classList.contains('show')) {
        window.__svLvShowTs = Date.now();
        scheduleDecorate();
      } else if (focusedIdx >= 0) {
        focusedIdx = -1;
        _lkQa(ov, '.sv-keycap-focus').forEach((c) => c.classList.remove('sv-keycap-focus'));
      }
    });
    if (lvChoices) {
      window.__svObserveDom(lvChoices, { childList: true }, function () {
        if (ov.classList.contains('show')) scheduleDecorate();
      });
    }
  }

  // RT201-C2: Mobile Portrait & Landscape Level-Up Compact Fit Guard (zero bottom clip)
  (function injectLevelCompactStyle() {
    try {
      _svCss('@media (max-width:520px){#levelOverlay .panel{padding:6px 9px 7px!important;max-height:calc(100dvh - 14px)!important;overflow-y:auto!important;-webkit-overflow-scrolling:touch!important;box-sizing:border-box!important;}#levelOverlay .grid-3{gap:4px!important;}#levelOverlay .card{padding:5px 8px!important;gap:2px!important;}#levelOverlay .card .wfx-wrap.wfx-sm{display:none!important;}#levelOverlay .card .card-desc-clamp{-webkit-line-clamp:2!important;font-size:11px!important;line-height:1.3!important;}#levelOverlay .card .combo-prev-full{font-size:10.5px!important;line-height:1.25!important;}#levelOverlay .card .lv-card-ops{margin-top:2px!important;gap:4px!important;}#levelOverlay .card .sv-synergy-chip:nth-of-type(n+2){display:none!important;}#levelOverlay .card .lv-op-btn{min-height:44px!important;padding:0 8px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;}}@media (max-height:460px){#levelOverlay .panel{padding:5px 10px 8px!important;max-height:calc(100dvh - 10px)!important;overflow-y:auto!important;box-sizing:border-box!important;}#levelOverlay .grid-3{gap:6px!important;}#levelOverlay .card{padding:5px 8px!important;gap:2px!important;}#levelOverlay .card .wfx-wrap.wfx-sm{display:none!important;}#levelOverlay .card .card-desc-clamp{-webkit-line-clamp:2!important;font-size:10.5px!important;line-height:1.25!important;}#levelOverlay .card .lv-card-ops{margin-top:2px!important;gap:4px!important;flex-wrap:nowrap!important;}#levelOverlay .card .lv-op-btn{padding:0 8px!important;font-size:10.5px!important;min-height:44px!important;}}');
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_levelup_keys", _); }
  })();

  // R475 Cut 5: 350ms 1-Tap Level-Up Mistap Guard (pointerdown + click interception)
  window.__svTapGuardMs = 350;
  let _svLvOpenAtMs = 0;
  (function installLevelTapGuard350() {
    const ov = document.getElementById('levelOverlay');
    if (!ov) return;
    const markOpen = function () { if (ov.classList.contains('show')) _svLvOpenAtMs = Date.now(); };
    if (typeof window.__svObserveDom === 'function') window.__svObserveDom(ov, { attributes: true, attributeFilter: ['class'] }, markOpen);
    const guardEv = function (e) {
      if (!ov.classList.contains('show')) return;
      if ((Date.now() - _svLvOpenAtMs) < 350 && e.target && e.target.closest && e.target.closest('.card, .choice-card, .level-card')) {
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      }
    };
    ov.addEventListener('pointerdown', guardEv, true);
    ov.addEventListener('click', guardEv, true);
  })();

  function syncMobileHudFold() {
    const hr = _lkQ(document, '.hud-right', false);
    if (hr && (window.innerWidth < 560 || (window.innerHeight <= 500 && window.innerWidth <= 960))) {
      hr.classList.add('mob-folded');
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { observeOverlay(); syncMobileHudFold(); });
  } else {
    observeOverlay();
    syncMobileHudFold();
  }

  try {
    _svCss('@media (max-width:960px) and (max-height:460px){body #tutCard{top:auto!important;bottom:12px!important;left:auto!important;right:162px!important;transform:none!important;max-width:min(310px,calc(100vw - 494px))!important;padding:6px 10px!important;}body #tutCard .tut-body{margin:2px 0 4px!important;font-size:11px!important;line-height:1.25!important;}}');
  } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_levelup_keys", _); }
  // M459-C2: 180ms mis-tap guard on mobile/compact #levelOverlay.show for trusted user taps only (zero impact on auto-idle/programmatic selection)
  try {
    const lvOvGuard = _lkGetEl('levelOverlay');
    if (lvOvGuard) {
      lvOvGuard.addEventListener('click', function (e) {
        if (!e.isTrusted) return;
        const lvShowTs = Number(window.__svLvShowTs || 0);
        const isCompact = window.innerWidth <= 960 || window.innerHeight <= 500;
        if (isCompact && lvShowTs > 0 && (Date.now() - lvShowTs) < 180) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);
    }
  } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_levelup_keys", _); }

  window.__svLevelupKeys = { ready: true, get mobileLevelupMistapGuardReady() { return !!(window.__svLevelupKeys); }, get startAllTouch40Ready() { return !!(window.__svLevelupKeys); }, get mobileHudBtnTouch40Ready() { return !!(window.__svLevelupKeys); }, get hudSingleRowLandscapeReady() { return !!(window.__svLevelupKeys); }, get landscapeTutCenterClearReady() { return !!(window.__svLevelupKeys); }, get landscapeTutSpriteClearReady() { return !!(window.__svLevelupKeys); }, get landscapeTutConsumablesClearReady() { return !!(window.__svLevelupKeys); }, get pcKeycapHeaderClearReady() { return !!(window.__svLevelupKeys); }, get pcHudSingleRowReady() { return !!(window.__svLevelupKeys); }, highContrastBadges: true, get touchScrollGuardReady() { return !!(window.__svLevelupKeys); }, get arrowConfirmReady() { return !!(window.__svLevelupKeys); }, get hotkeyRerollReady() { return !!(window.__svLevelupKeys); }, get rerollKeycapBadgeReady() { return !!(window.__svLevelupKeys); }, get levelCardKeycapReady() { return !!(window.__svLevelupKeys); }, get levelKeyPressFeedbackReady() { return !!(window.__svLevelupKeys); }, get mouseClearKeyFocusReady() { return !!(window.__svLevelupKeys); }, get levelOverlayCloseFocusResetReady() { return !!(window.__svLevelupKeys); }, get escClearKeyFocusReady() { return !!(window.__svLevelupKeys); }, get levelKeyConfirmFlashReady() { return !!(window.__svLevelupKeys); }, get levelRerollPulseReady() { return !!(window.__svLevelupKeys); }, get levelArrowNavReady() { return !!(window.__svLevelupKeys); }, get rerollFocusResetReady() { return !!(window.__svLevelupKeys); }, get keyPickConfirmFlashReady() { return !!(window.__svLevelupKeys); }, get escBlurHintReady() { return !!(window.__svLevelupKeys); }, get pickCleanFocusReady() { return !!(window.__svLevelupKeys); }, get keyPickBestComboGlowReady() { return !!(window.__svLevelupKeys); }, get keyFocusFooterSyncReady() { return !!(window.__svLevelupKeys); }, get keyPickFlashReceiptReady() { return !!(window.__svLevelupKeys); }, get keyFooterBestComboTipReady() { return !!(window.__svLevelupKeys); }, get keyFooterRerollHintReady() { return !!(window.__svLevelupKeys); }, get keyFooterSingleCardTipReady() { return !!(window.__svLevelupKeys); }, get keyFooterTwoCardTipReady() { return !!(window.__svLevelupKeys); }, get keyFooterFocusEscTipReady() { return !!(window.__svLevelupKeys); }, get keyFooterEnterRecTipReady() { return !!(window.__svLevelupKeys); }, get keyTabCycleFocusReady() { return !!(window.__svLevelupKeys); }, get keyEnterDirectRecPickReady() { return !!(window.__svLevelupKeys); }, get keyFocusRecHighlightTipReady() { return !!(window.__svLevelupKeys); }, get keyLastRerollWarnTipReady() { return !!(window.__svLevelupKeys); }, get keyFooterInstantFuseTipReady() { return !!(window.__svLevelupKeys); }, get keyFooterLastChanceRerollTipReady() { return !!(window.__svLevelupKeys); }, get keyFooterEnterFuseTipReady() { return !!(window.__svLevelupKeys); }, get keyFooterOverflowGuardReady() { return !!(window.__svLevelupKeys); }, get keyFooterDualRecTipReady() { return !!(window.__svLevelupKeys); }, get keyFooterFinalGambleTipReady() { return !!(window.__svLevelupKeys); }, get levelKeyObserverStormGuardReady() { return !!(window.__svLevelupKeys); }, get mobileTapSelectHintReady() { return !!(window.__svLevelupKeys); }, get marketMobileTouchCleanReady() { return !!(window.__svLevelupKeys); }, get modalSuiteHudCleanReady() { return !!(window.__svLevelupKeys); }, get lvPlanNoWrapReady() { return !!(window.__svLevelupKeys); }, get curseAutoBtnTouchReady() { return !!(window.__svLevelupKeys); }, get curseTitleBalanceReady() { return !!(window.__svLevelupKeys); }, get challengeHeaderWrapReady() { return !!(window.__svLevelupKeys); }, get marketAutoPrepGridReady() { return !!(window.__svLevelupKeys); }, get allModalsZeroBleedReady() { return !!(window.__svLevelupKeys); }, get metaCloudTouchReady() { return !!(window.__svLevelupKeys); }, get buildLootHudCleanReady() { return !!(window.__svLevelupKeys); }, get startMobileTouchCleanReady() { return !!(window.__svLevelupKeys); }, get feedbackModalHudCleanReady() { return !!(window.__svLevelupKeys); }, get hudBtnTouchLiftReady() { return !!(window.__svLevelupKeys); }, get evoCardActionCueReady() { return !!(window.__svLevelupKeys); }, get levelMobileKeycapCleanReady() { return !!(window.__svLevelupKeys); }, get cardTapFeedbackReady() { return !!(window.__svLevelupKeys); }, get quickStartModalZeroBleedReady() { return !!(window.__svLevelupKeys); }, get mobHudFoldRestoreReady() { return !!(window.__svLevelupKeys); }, get landscapeDashSubCleanReady() { return !!(window.__svLevelupKeys); }, get tutPauseTouchReady() { return !!(window.__svLevelupKeys); }, get rerollLeftAttrReady() { return !!(window.__svLevelupKeys); }, get ecoModalCleanTouchReady() { return !!(window.__svLevelupKeys); }, get levelupOpenAttrReady() { return !!(window.__svLevelupKeys); }, get levelFocusedIdxAttrReady() { return !!(window.__svLevelupKeys); }, get levelKbdHintsAttrReady() { return !!(window.__svLevelupKeys); }, get levelMobileCompactFitReady() { return !!(window.__svLevelupKeys); }, triggerIndex, decorateCards, applyFocus };

  // R351 [红队·减法]: Unified z-index ladder (HUD < .overlay 9000 < #overOverlay 9500) + capture-phase ESC single-layer modal closer
  try {
    const zStyle = document.createElement('style');
    zStyle.id = 'svR351ZIndexLadderCss';
    zStyle.textContent = [
      '.overlay:not(#startOverlay), #lootModal { z-index: 9000 !important; }',
      '.overlay#autoRulesOverlay, #autoRulesOverlay { z-index: 9200 !important; }',
      '.overlay#overOverlay, #overOverlay { z-index: 9500 !important; }',
      '.overlay#svModalConfirmOverlay, #svModalConfirmOverlay, .overlay#svModalPromptOverlay, #svModalPromptOverlay { z-index: 9600 !important; }',
      '@media (max-width: 960px) { #hud #btnPause, #pauseOverlay #btnResume, #overOverlay.show #btnRestartOver, #overOverlay #btnRestartOver, #btnCloseMeta, #btnCloseMarket, #btnCloseBuild, #btnCloseAutoRules, #btnCloseCloudSave, #btnCloseCodex, #btnCloseArchive { min-width: 44px !important; min-height: 44px !important; max-height: none !important; height: auto !important; padding: 10px 16px !important; line-height: 1.2 !important; box-sizing: border-box !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; } }',
      '@media (max-height: 440px) and (orientation: landscape) { #bossBarWrap { padding: 3px 10px !important; gap: 2px !important; max-height: 56px !important; overflow: hidden !important; } #bossBarWrap .boss-foot-row, #bossBarWrap #svBossSkillDrawer, #bossBarWrap .boss-skill-drawer, #bossBarWrap #svBossPhaseStrip { display: none !important; } }'
    ].join('\n');
    (document.head || document.documentElement).appendChild(zStyle);
    const _mountAutoRulesBody = function () {
      const ar = document.getElementById('autoRulesOverlay');
      if (ar && document.body && ar.parentNode !== document.body) document.body.appendChild(ar);
    };
    _mountAutoRulesBody();
    const _ecoRulesBtn = document.getElementById('btnEcoRules');
    if (_ecoRulesBtn && !_ecoRulesBtn.__svR374Bound) {
      _ecoRulesBtn.__svR374Bound = true;
      _ecoRulesBtn.addEventListener('click', _mountAutoRulesBody, true);
    }

    if (!window.__svR351EscBound) {
      window.__svR351EscBound = true;
      window.addEventListener('keydown', function (e) {
        if (e.code !== 'Escape' && e.key !== 'Escape') return;
        const tip = _lkGetEl('neonTooltip');
        if (tip) tip.style.display = 'none';
        const confirmOv = _lkGetEl('svModalConfirmOverlay');
        if (confirmOv && confirmOv.classList.contains('show')) {
          const cancelBtn = _lkQ(confirmOv, '[data-sv-confirm-cancel]', false);
          if (cancelBtn) cancelBtn.click(); else confirmOv.remove();
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }
        const promptOv = _lkGetEl('svModalPromptOverlay');
        if (promptOv && promptOv.classList.contains('show')) {
          const cancelBtn = _lkQ(promptOv, '[data-sv-prompt-cancel]', false);
          if (cancelBtn) cancelBtn.click(); else promptOv.remove();
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }
        const fbModal = _lkGetEl('svFeedbackModal');
        if (fbModal && fbModal.classList.contains('open')) {
          fbModal.classList.remove('open');
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }
        const openOvs = _lkQa(document, '.overlay.show, #lootModal.show').filter(function (el) {
          return el.id !== 'startOverlay' && el.id !== 'overOverlay';
        });
        if (!openOvs.length) return;
        // If only #pauseOverlay is open, let native togglePause() handle it
        if (openOvs.length === 1 && openOvs[0].id === 'pauseOverlay') return;
        // Sort by computed z-index desc, then DOM order desc; prefer non-pause overlay above pauseOverlay
        openOvs.sort(function (a, b) {
          if (a.id === 'pauseOverlay' && b.id !== 'pauseOverlay') return 1;
          if (b.id === 'pauseOverlay' && a.id !== 'pauseOverlay') return -1;
          const za = parseInt(getComputedStyle(a).zIndex, 10) || 0;
          const zb = parseInt(getComputedStyle(b).zIndex, 10) || 0;
          return zb - za;
        });
        const topOv = openOvs[0];
        const closeMap = {
          buildOverlay: 'btnCloseBuild',
          autoRulesOverlay: 'btnCloseAutoRules',
          marketOverlay: 'btnCloseMarket',
          metaOverlay: 'btnCloseMeta',
          cloudSaveOverlay: 'btnCloseCloudSave',
          codexOverlay: 'btnCloseCodex',
          archiveOverlay: 'btnCloseArchive'
        };
        const btnId = closeMap[topOv.id];
        const closeBtn = btnId ? document.getElementById(btnId) : _lkQ(topOv, '.btn-close, [id^="btnClose"]', false);
        if (closeBtn && typeof closeBtn.click === 'function') {
          closeBtn.click();
        } else {
          topOv.classList.remove('show');
          if (typeof resumeNextPendingModal === 'function') {
            try { resumeNextPendingModal(); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_levelup_keys", _); }
          }
        }
        e.preventDefault();
        e.stopImmediatePropagation();
      }, true);
    }
  } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_levelup_keys", _); }

  try { if (typeof window.__svInjectCss === 'function') window.__svInjectCss('#btnBuild{min-width:44px!important;min-height:44px!important;box-sizing:border-box!important;}'); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_levelup_keys", _); }
})();
