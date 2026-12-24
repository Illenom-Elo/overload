/* M6_B199_R363: Unified PC Keyboard/Mouse Dispatcher + Debounced Aged-Parchment Tooltip + Crisis Auto-Wake */
(function (global) {
  'use strict';
  if (typeof document === 'undefined' || global.__DD_DESKTOP_V3_INIT__) return;
  global.__DD_DESKTOP_V3_INIT__ = true;

  const SHOW_DELAY_MS = 300;
  const HIDE_DELAY_MS = 80;
  const VIEWPORT_MARGIN = 16;

  let _showTimer = null;
  let _hideTimer = null;
  let _activeAnchor = null;
  let _kbdTargetIdx = -1;
  let _tipShowCount = 0;

  function _isEn() {
    return Boolean(global.G && global.G.lang === 'en');
  }

  function _isEditableTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
  }

  function _hasOpenModal() {
    const modals = document.querySelectorAll('.modal-backdrop, .dd-modal, #unitDetailModal, #glossaryModal, #settingsModal, #provisionModal');
    for (let i = 0; i < modals.length; i++) {
      const m = modals[i];
      if (!m || m.classList.contains('hidden')) continue;
      const st = getComputedStyle(m);
      if (st.display !== 'none' && st.visibility !== 'hidden' && parseFloat(st.opacity || '1') > 0.05) {
        return true;
      }
    }
    return false;
  }

  function _isFinePointer() {
    if (typeof window !== 'undefined' && window.innerWidth < 900) return false;
    if (global.matchMedia && global.matchMedia('(pointer: coarse)').matches) return false;
    return Boolean(global.matchMedia && global.matchMedia('(hover: hover) and (pointer: fine)').matches);
  }

  // === Debounced Aged-Parchment Hover/Focus Tooltip ===
  function _getTipEl() {
    let el = document.getElementById('ddDesktopHoverTip');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ddDesktopHoverTip';
      el.className = 'hidden';
      el.setAttribute('role', 'tooltip');
      document.body.appendChild(el);
    }
    return el;
  }

  function _clearTipTimers() {
    if (_showTimer) { clearTimeout(_showTimer); _showTimer = null; }
    if (_hideTimer) { clearTimeout(_hideTimer); _hideTimer = null; }
  }

  function _hideTipNow() {
    _clearTipTimers();
    _activeAnchor = null;
    const el = document.getElementById('ddDesktopHoverTip');
    if (el) el.classList.add('hidden');
  }

  function _extractTipData(el) {
    if (!el) return null;
    const badge = el.closest('.st-vfx-badge, .dd-intent-pill');
    if (badge) {
      const title = badge.getAttribute('data-st-label') || (_isEn() ? 'Status / Intent' : '状态 / 意图');
      const body = badge.getAttribute('data-st-desc') || badge.getAttribute('title') || badge.textContent.trim();
      return { anchor: badge, title, body };
    }
    const unit = el.closest('.dd-unit');
    if (unit) {
      const nm = (unit.querySelector('.u-name-tag') && unit.querySelector('.u-name-tag').textContent.trim()) || (_isEn() ? 'Unit' : '单位');
      const hpEl = unit.querySelector('.dd-hp-fill');
      const hpPct = hpEl ? (hpEl.style.width || '') : '';
      const intentEl = unit.querySelector('.dd-intent-pill');
      const intentTxt = intentEl ? (intentEl.getAttribute('title') || intentEl.textContent.trim()) : '';
      const parts = [];
      if (hpPct) parts.push((_isEn() ? 'HP ' : '生命 ') + hpPct);
      if (intentTxt) parts.push(intentTxt);
      parts.push(_isEn() ? 'Right-click: Full Details' : '右键查看完整详情');
      return { anchor: unit, title: nm, body: parts.join(' · ') };
    }
    return null;
  }

  function _positionAndShowTip(anchor, title, body) {
    if (!_isFinePointer()) { _hideTipNow(); return; }
    const _shp = document.getElementById('ddStatusHoverPop');
    if (_shp) { _shp.classList.remove('visible', 'show'); }
    const tip = _getTipEl();
    tip.innerHTML = `<div class="dd-dtip-title">${title}</div><div class="dd-dtip-body">${body}</div>`;
    tip.classList.remove('hidden');
    _tipShowCount++;
    const ar = anchor.getBoundingClientRect();
    const tw = tip.offsetWidth || 220;
    const th = tip.offsetHeight || 64;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // Place above anchor (never covering adjacent unit HP bars or intents); flip below if near top edge
    let left = ar.left + ar.width / 2 - tw / 2;
    left = Math.max(VIEWPORT_MARGIN, Math.min(vw - tw - VIEWPORT_MARGIN, left));
    let top = ar.top - th - 14;
    if (top < VIEWPORT_MARGIN) {
      top = Math.min(vh - th - VIEWPORT_MARGIN, ar.bottom + 14);
    }
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }

  let _lastMoveTs = 0;
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    _lastMoveTs = Date.now();
    const t = e.target && e.target.closest ? e.target.closest('.dd-unit, .st-vfx-badge, .dd-intent-pill') : null;
    if (!t && _showTimer) { clearTimeout(_showTimer); _showTimer = null; _activeAnchor = null; }
  }, true);

  function _scheduleTipShow(target) {
    if (!_isFinePointer() || _hasOpenModal()) return;
    // DD-P0-01: Mutual exclusion — enemy units & status badges are rendered by #ddStatusHoverPop
    if (target && target.closest && target.closest('#stageFloor .dd-unit:not(.hero-unit), #stageFloor .boss-unit, .st-vfx-badge[data-st-label], [data-st-label]')) {
      _hideTipNow();
      return;
    }
    const _shpActive = document.getElementById('ddStatusHoverPop');
    if (_shpActive && _shpActive.classList.contains('visible')) { _hideTipNow(); return; }
    const info = _extractTipData(target);
    if (!info) return;
    if (_hideTimer) { clearTimeout(_hideTimer); _hideTimer = null; }
    if (_activeAnchor === info.anchor && _showTimer) return;
    if (_showTimer) { clearTimeout(_showTimer); _showTimer = null; }
    _activeAnchor = info.anchor;
    const scheduledAt = Date.now();
    _showTimer = setTimeout(() => {
      _showTimer = null;
      if (Date.now() - _lastMoveTs < SHOW_DELAY_MS - 40 && _lastMoveTs > scheduledAt) return;
      if (_activeAnchor === info.anchor && document.body.contains(info.anchor) && !_hasOpenModal()) {
        _positionAndShowTip(info.anchor, info.title, info.body);
      }
    }, SHOW_DELAY_MS);
  }

  function _scheduleTipHide() {
    if (_showTimer) { clearTimeout(_showTimer); _showTimer = null; }
    _activeAnchor = null;
    if (_hideTimer) clearTimeout(_hideTimer);
    _hideTimer = setTimeout(() => {
      _hideTimer = null;
      const el = document.getElementById('ddDesktopHoverTip');
      if (el) el.classList.add('hidden');
    }, HIDE_DELAY_MS);
  }

  if (typeof window !== 'undefined') window.addEventListener('resize', _hideTipNow);
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    const t = e.target && e.target.closest ? e.target.closest('.dd-unit, .st-vfx-badge, .dd-intent-pill') : null;
    if (t) _scheduleTipShow(t);
  }, true);

  document.addEventListener('pointerout', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    const from = e.target && e.target.closest ? e.target.closest('.dd-unit, .st-vfx-badge, .dd-intent-pill') : null;
    if (from && (!e.relatedTarget || !from.contains(e.relatedTarget))) {
      _scheduleTipHide();
    }
  }, true);

  document.addEventListener('focusin', (e) => {
    const t = e.target && e.target.closest ? e.target.closest('.dd-unit, .st-vfx-badge, .dd-intent-pill') : null;
    if (t) _scheduleTipShow(t);
  }, true);

  document.addEventListener('focusout', (e) => {
    const t = e.target && e.target.closest ? e.target.closest('.dd-unit, .st-vfx-badge, .dd-intent-pill') : null;
    if (t) _scheduleTipHide();
  }, true);

  // === Unified PC Keyboard & Right-Click Dispatcher (Capture Phase for Modal/Input Isolation) ===
  function _getTargetableUnits() {
    return Array.from(document.querySelectorAll('.dd-unit.targetable, .dd-unit.ally-targetable'));
  }

  function _cycleTarget(dir) {
    const list = _getTargetableUnits();
    if (!list.length) return false;
    list.forEach(u => u.classList.remove('dd-kbd-target-focus'));
    _kbdTargetIdx = (_kbdTargetIdx + dir + list.length) % list.length;
    list[_kbdTargetIdx].classList.add('dd-kbd-target-focus');
    return true;
  }

  document.addEventListener('keydown', (ev) => {
    if (!ev || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const key = ev.key;

    // 1. Strict Input / Editable Isolation
    if (_isEditableTarget(ev.target)) {
      if (key === 'Escape') { ev.target.blur(); _hideTipNow(); }
      return;
    }

    // 2. Escape always closes tooltip or top modal, or cancels selected skill
    if (key === 'Escape') {
      _hideTipNow();
      if (_hasOpenModal()) {
        // Respect top-most modal stacking: if #confirmModal (z=2500) is open above #settingsModal, close ONLY #confirmModal
        const confirmOpen = document.querySelector('#confirmActionModal:not(.hidden), #confirmModal:not(.hidden), .dd-confirm-modal:not(.hidden)');
        if (confirmOpen) {
          const cancelBtn = confirmOpen.querySelector('#btnConfirmCancel, #btnConfirmNo, .confirm-cancel, [data-action="cancel"]');
          if (cancelBtn) {
            cancelBtn.click();
            ev.preventDefault();
            ev.stopImmediatePropagation();
          }
          return;
        }
        const closeBtn = document.querySelector('#unitDetailModal:not(.hidden) .q-btn-coral, #glossaryModal:not(.hidden) #btnCloseGlossary, #settingsModal:not(.hidden) #btnCloseSettings');
        if (closeBtn) closeBtn.click();
        ev.preventDefault();
        ev.stopImmediatePropagation();
        return;
      }
      // Clear target focus & cancel selected skill
      document.querySelectorAll('.dd-kbd-target-focus').forEach(u => u.classList.remove('dd-kbd-target-focus'));
      _kbdTargetIdx = -1;
      return;
    }

    // 3. Strict Modal Isolation: block Space / 1-5 / Q / E from leaking to battle or scrolling page
    if (_hasOpenModal()) {
      if (key === ' ' || /^[1-5qQeE]$/.test(key)) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
      return;
    }

    const dungeonEl = document.getElementById('dungeonView');
    const inDungeon = Boolean(dungeonEl && !dungeonEl.classList.contains('hidden') && getComputedStyle(dungeonEl).display !== 'none');

    // C: Toggle Glossary
    if (key === 'c' || key === 'C') {
      const btn = document.getElementById(inDungeon ? 'btnGlossaryStage' : 'btnGlossaryHamlet');
      if (btn) { btn.click(); ev.preventDefault(); ev.stopImmediatePropagation(); }
      return;
    }
    // M: Toggle Mute
    if (key === 'm' || key === 'M') {
      const btn = document.getElementById(inDungeon ? 'btnQuickMuteStage' : 'btnQuickMuteHamlet');
      if (btn) { btn.click(); ev.preventDefault(); ev.stopImmediatePropagation(); }
      return;
    }

    if (!inDungeon) return;

    // 1-5: Select Skill
    if (/^[1-5]$/.test(key)) {
      const idx = Number(key) - 1;
      const btns = document.querySelectorAll('#hudSkillRow .dd-skill-btn');
      if (btns[idx]) {
        btns[idx].click();
        _kbdTargetIdx = -1;
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
      return;
    }

    // Q / E: Cycle valid combat targets
    if (key === 'q' || key === 'Q' || key === 'e' || key === 'E') {
      const dir = (key === 'q' || key === 'Q') ? -1 : 1;
      if (_cycleTarget(dir)) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
      return;
    }

    // Space: Confirm attack on focused target (prevent page scroll!)
    if (key === ' ') {
      ev.preventDefault();
      const list = _getTargetableUnits();
      if (list.length) {
        const chosen = list[Math.max(0, Math.min(list.length - 1, _kbdTargetIdx < 0 ? 0 : _kbdTargetIdx))];
        if (chosen) chosen.click();
        ev.stopImmediatePropagation();
      }
    }
  }, true);

  // Right-click on .dd-unit opens #unitDetailModal; right-click blank cancels focus/tooltip
  document.addEventListener('contextmenu', (ev) => {
    const unit = ev.target && ev.target.closest ? ev.target.closest('.dd-unit') : null;
    if (unit) {
      ev.preventDefault();
      _hideTipNow();
      const port = document.getElementById('hudHeroPortrait');
      const uid = unit.getAttribute('data-unit-uid');
      if (uid && global.G && typeof global.openUnitDetailModal === 'function') {
        const all = (global.combat ? [...(global.combat.heroes || []), ...(global.combat.enemies || [])] : (global.G.roster || []));
        const found = all.find(x => x && x.uid === uid);
        if (found) { global.openUnitDetailModal(found); return; }
      }
      if (port) port.click();
      return;
    }
    const dungeonEl = document.getElementById('dungeonView');
    if (dungeonEl && dungeonEl.contains(ev.target)) {
      ev.preventDefault();
      _hideTipNow();
      document.querySelectorAll('.dd-kbd-target-focus').forEach(u => u.classList.remove('dd-kbd-target-focus'));
      _kbdTargetIdx = -1;
    }
  }, true);

  // === Crisis Auto-Wake for Center Supply Col & Right Minimap + Missing Supply Curio Badge ===
  function _syncDesktopCrisisWake() {
    const center = document.getElementById('hudCenterCol');
    const right = document.getElementById('hudRightCol');
    const G = global.G;
    if (!center || !G || !G.exp) return;

    const heroes = (global.combat && Array.isArray(global.combat.heroes))
      ? global.combat.heroes.filter(h => h && !h.dead)
      : (Array.isArray(G.partyUids) ? G.partyUids.map(uid => (G.roster || []).find(x => x && x.uid === uid)).filter(Boolean) : []);

    let hasBleed = false, hasBlight = false, hasLowHp = false;
    heroes.forEach(h => {
      const mh = Math.max(1, h.maxHp || (h.stats && h.stats.maxHp) || 40);
      if ((h.hp || 0) / mh < 0.35) hasLowHp = true;
      const dots = h.dots || [];
      dots.forEach(d => {
        if (d && d.type === 'bleed') hasBleed = true;
        if (d && (d.type === 'blight' || d.type === 'poison')) hasBlight = true;
      });
    });
    const lowTorch = typeof G.exp.torch === 'number' && G.exp.torch < 40;
    const anyCrisis = hasBleed || hasBlight || hasLowHp || lowTorch;
    center.classList.toggle('has-crisis-wake', anyCrisis);

    const btns = center.querySelectorAll('[data-supply], .supply-btn, button');
    btns.forEach(b => {
      const key = (b.getAttribute('data-supply') || b.id || b.textContent || '').toLowerCase();
      const wake = (hasBleed && (key.includes('bandage') || key.includes('绷带')))
        || (hasBlight && (key.includes('antivenom') || key.includes('解毒')))
        || (hasLowHp && (key.includes('food') || key.includes('食物') || key.includes('干粮')))
        || (lowTorch && (key.includes('torch') || key.includes('火把')));
      b.classList.toggle('supply-crisis-awake', Boolean(wake));
    });

    if (right && G.exp.map && Array.isArray(G.exp.map.rooms)) {
      const map = G.exp.map;
      const hasHazardAdj = map.rooms.some(r => r && !r.cleared && (r.type === 'boss' || r.type === 'elite' || r.type === 'trap'));
      right.classList.toggle('map-hazard-awake', hasHazardAdj);
    }
  }

  setInterval(_syncDesktopCrisisWake, 900);

  global.DDDesktopInputV3 = {
    getTipShowCount: () => _tipShowCount,
    resetTipShowCount: () => { _tipShowCount = 0; },
    syncCrisisWake: _syncDesktopCrisisWake,
    hideTip: _hideTipNow
  };

  // M6_B203_R367: Stamp [1]-[5] PC keyboard shortcut keycaps on #hudSkillRow buttons (CSS hides on touch devices)
  function _stampSkillKeycaps() {
    const bar = document.getElementById('hudSkillRow');
    if (!bar) return;
    const btns = Array.from(bar.querySelectorAll('button.skill-btn, button[data-skill-id], button')).slice(0, 5);
    btns.forEach((btn, idx) => {
      let cap = btn.querySelector('.dd-kbd-cap');
      if (!cap) {
        cap = document.createElement('span');
        cap.className = 'dd-kbd-cap';
        cap.setAttribute('aria-hidden', 'true');
        btn.appendChild(cap);
      }
      cap.textContent = String(idx + 1);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _stampSkillKeycaps);
  } else {
    _stampSkillKeycaps();
  }
  if (window.DDEvents && typeof window.DDEvents.on === 'function') {
    ['combat:turn_start', 'combat:skill_selected', 'combat:hud_render', 'sanctuary:lang_change'].forEach((ev) => {
      window.DDEvents.on(ev, _stampSkillKeycaps);
    });
  }
  setInterval(_stampSkillKeycaps, 900);


  // M6_B204_R368: Compact PC keyboard shortcut legend inside .skill-tray-wrap (hidden on touch/narrow viewports)
  function _syncDesktopShortcutLegend() {
    const tray = document.querySelector('#hudPanel .skill-tray-wrap');
    if (!tray) return;
    let strip = document.getElementById('ddDesktopKbdLegend');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'ddDesktopKbdLegend';
      strip.className = 'dd-desktop-kbd-legend';
      strip.setAttribute('aria-hidden', 'true');
      tray.appendChild(strip);
    }
    const en = (typeof window.__DD_LANG__ === 'string' && window.__DD_LANG__ === 'en') ||
      (document.documentElement && /^en/i.test(document.documentElement.lang || ''));
    strip.textContent = en
      ? '[1-5] Skill · [Q/E] Target · [Space] Confirm · [Esc] Cancel'
      : '[1-5] 技能 · [Q/E] 切目标 · [Space] 确认 · [Esc] 取消';
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _syncDesktopShortcutLegend);
  } else {
    _syncDesktopShortcutLegend();
  }
  if (window.DDEvents && typeof window.DDEvents.on === 'function') {
    window.DDEvents.on('sanctuary:lang_change', _syncDesktopShortcutLegend);
  }

})(typeof window !== 'undefined' ? window : globalThis);
