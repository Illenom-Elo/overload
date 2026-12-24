/* M6_B196_R360: Mobile UX & 60fps Guard — 320ms Long-Press Parchment Bubble, 360px Target Cycle (‹/› + Swipe), Short-Screen Expand */
(function (global) {
  'use strict';
  if (typeof document === 'undefined' || global.__DD_M6_MOBILE_UX_INIT__) return;
  global.__DD_M6_MOBILE_UX_INIT__ = true;

  const LONG_PRESS_MS = 320;
  let _lpTimer = null;
  let _lpStartX = 0;
  let _lpStartY = 0;
  let _lpFired = false;
  let _swipeStartX = 0;
  let _swipeStartY = 0;
  let _focusIdx = -1;

  function _isEn() {
    return Boolean(global.G && global.G.lang === 'en');
  }

  function _getBubble() {
    let el = document.getElementById('ddLongPressBubble');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ddLongPressBubble';
      el.className = 'dd-lp-bubble hidden';
      el.setAttribute('role', 'tooltip');
      document.body.appendChild(el);
    }
    return el;
  }

  function _hideBubble() {
    const el = document.getElementById('ddLongPressBubble');
    if (el) el.classList.add('hidden');
  }

  function _showBubbleAt(anchor, title, body) {
    if (!anchor || (!title && !body)) return;
    const legacy = document.querySelector('.dd-lp-backdrop.open, .dd-lp-sheet.open');
    if (legacy) legacy.classList.remove('open');
    const b = _getBubble();
    b.innerHTML = `<div class="dd-lp-title">${title || ''}</div>${body ? `<div class="dd-lp-body">${body}</div>` : ''}`;
    b.classList.remove('hidden');
    const r = anchor.getBoundingClientRect();
    const bw = Math.min(260, window.innerWidth - 20);
    const left = Math.max(10, Math.min(window.innerWidth - bw - 10, r.left + r.width / 2 - bw / 2));
    const top = r.top > 110 ? Math.max(10, r.top - b.offsetHeight - 10) : Math.min(window.innerHeight - b.offsetHeight - 10, r.bottom + 8);
    b.style.left = `${Math.round(left)}px`;
    b.style.top = `${Math.round(top)}px`;
  }

  function _extractInspectInfo(target) {
    const badge = target.closest('.st-vfx-badge');
    if (badge) {
      const lbl = badge.getAttribute('data-st-label') || badge.getAttribute('title') || '';
      const desc = badge.getAttribute('data-st-desc') || '';
      return { anchor: badge, title: lbl, body: desc || (_isEn() ? 'Active combat status.' : '当前生效中的战斗状态。') };
    }
    const intent = target.closest('.dd-intent-pill, .enemy-intent-pill');
    if (intent) {
      const tip = intent.getAttribute('title') || intent.textContent || '';
      return { anchor: intent, title: _isEn() ? 'Enemy Intent' : '敌方意图', body: tip };
    }
    const unit = target.closest('.dd-unit');
    if (unit) {
      const nm = (unit.querySelector('.u-name-tag') && unit.querySelector('.u-name-tag').textContent) || (_isEn() ? 'Unit' : '单位');
      const hpEl = unit.querySelector('.dd-hp-fill');
      const hpPct = hpEl ? (hpEl.style.width || '') : '';
      const intentEl = unit.querySelector('.dd-intent-pill, .enemy-intent-pill');
      const intentTxt = intentEl ? intentEl.textContent.trim() : '';
      const parts = [];
      if (hpPct) parts.push((_isEn() ? 'HP: ' : '生命: ') + hpPct);
      if (intentTxt) parts.push((_isEn() ? 'Intent: ' : '意图: ') + intentTxt);
      parts.push(_isEn() ? 'Tap to target · Long-press to inspect' : '短按锁定目标 · 长按查看状态');
      return { anchor: unit, title: nm, body: parts.join(' · ') };
    }
    return null;
  }

  function _clearLpTimer() {
    if (_lpTimer) {
      clearTimeout(_lpTimer);
      _lpTimer = null;
    }
  }

  function _onPointerDown(e) {
    _lpFired = false;
    const bubble = document.getElementById('ddLongPressBubble');
    if (bubble && !bubble.classList.contains('hidden') && !bubble.contains(e.target)) {
      _hideBubble();
    }
    const info = _extractInspectInfo(e.target);
    if (!info) return;
    _lpStartX = e.clientX || 0;
    _lpStartY = e.clientY || 0;
    _clearLpTimer();
    _lpTimer = setTimeout(() => {
      _lpFired = true;
      _showBubbleAt(info.anchor, info.title, info.body);
    }, LONG_PRESS_MS);
  }

  function _onPointerMove(e) {
    if (!_lpTimer) return;
    const dx = Math.abs((e.clientX || 0) - _lpStartX);
    const dy = Math.abs((e.clientY || 0) - _lpStartY);
    if (dx > 10 || dy > 10) _clearLpTimer();
  }

  function _onPointerEnd() {
    _clearLpTimer();
  }

  function _onClickCapture(e) {
    if (_lpFired) {
      e.preventDefault();
      e.stopPropagation();
      _lpFired = false;
    }
  }

  // === 360px Narrow-Screen Target Cycle (‹ / ›) + Stage Swipe ===
  function _getTargetableUnits() {
    const enemies = Array.from(document.querySelectorAll('#enemyFormation .dd-unit.targetable'));
    if (enemies.length) return enemies;
    const liveEnemies = Array.from(document.querySelectorAll('#enemyFormation .dd-unit:not(.is-dead):not(.is-corpse)'));
    if (liveEnemies.length) return liveEnemies;
    return Array.from(document.querySelectorAll('#heroFormation .dd-unit.targetable'));
  }

  function _cycleTarget(delta) {
    const list = _getTargetableUnits();
    if (!list.length) return;
    list.forEach(u => u.classList.remove('dd-tgt-focus'));
    _focusIdx = ((_focusIdx < 0 ? 0 : _focusIdx + delta) + list.length) % list.length;
    const picked = list[_focusIdx];
    picked.classList.add('dd-tgt-focus');
    const nmEl = picked.querySelector('.u-name-tag');
    const label = document.getElementById('ddTargetCycleLbl');
    if (label) label.textContent = nmEl ? nmEl.textContent.trim().slice(0, 8) : `#${_focusIdx + 1}`;
  }

  function _confirmFocusedTarget() {
    const list = _getTargetableUnits();
    if (!list.length) return;
    const picked = list[_focusIdx >= 0 && _focusIdx < list.length ? _focusIdx : 0];
    if (picked) {
      picked.classList.remove('dd-tgt-focus');
      picked.click();
    }
  }

  function _ensureTargetCycleBar() {
    const tray = document.querySelector('.skill-tray-wrap');
    if (!tray || document.getElementById('ddTargetCycleBar')) return;
    const bar = document.createElement('div');
    bar.id = 'ddTargetCycleBar';
    bar.className = 'dd-tgt-cycle-bar';
    bar.innerHTML =
      '<button type="button" class="q-btn tap-target-compact dd-tgt-btn" id="btnTargetPrev" aria-label="Previous Target">‹</button>' +
      '<button type="button" class="q-btn tap-target-compact dd-tgt-confirm" id="btnTargetConfirm"><span id="ddTargetCycleLbl"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" style="vertical-align:-2px"><circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 1v3M8 12v3M1 8h3M12 8h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></span></button>' +
      '<button type="button" class="q-btn tap-target-compact dd-tgt-btn" id="btnTargetNext" aria-label="Next Target">›</button>';
    tray.appendChild(bar);
    bar.querySelector('#btnTargetPrev').addEventListener('click', () => _cycleTarget(-1));
    bar.querySelector('#btnTargetNext').addEventListener('click', () => _cycleTarget(1));
    bar.querySelector('#btnTargetConfirm').addEventListener('click', _confirmFocusedTarget);
  }

  function _bindShortScreenExpand() {
    const desc = document.getElementById('hudSkillDesc');
    if (desc && !desc.dataset.m6ExpandBound) {
      desc.dataset.m6ExpandBound = '1';
      desc.addEventListener('click', () => {
        desc.classList.toggle('is-expanded');
      });
    }
  }

  function _bindStageSwipe() {
    const stage = document.getElementById('stageViewport');
    if (!stage || stage.dataset.m6SwipeBound) return;
    stage.dataset.m6SwipeBound = '1';
    stage.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches.length === 1) {
        _swipeStartX = e.touches[0].clientX;
        _swipeStartY = e.touches[0].clientY;
      }
    }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      if (!e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - _swipeStartX;
      const dy = e.changedTouches[0].clientY - _swipeStartY;
      if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        _cycleTarget(dx > 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  function _init() {
    _ensureTargetCycleBar();
    _bindShortScreenExpand();
    _bindStageSwipe();
  }

  document.addEventListener('pointerdown', _onPointerDown, { passive: true });
  document.addEventListener('pointermove', _onPointerMove, { passive: true });
  document.addEventListener('pointerup', _onPointerEnd, { passive: true });
  document.addEventListener('pointercancel', _onPointerEnd, { passive: true });
  document.addEventListener('click', _onClickCapture, true);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _init, { once: true });
  } else {
    _init();
  }

  window.addEventListener('pagehide', () => {
    _clearLpTimer();
    _hideBubble();
  });

  global.DDM6MobileUx = { cycleTarget: _cycleTarget, confirmFocusedTarget: _confirmFocusedTarget, hideBubble: _hideBubble };
})(typeof window !== 'undefined' ? window : globalThis);
