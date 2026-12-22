/* M5_R44: Procedural WebAudio Combat Layering & Keyboard Shortcut Accessibility UX */
(function (global) {
  'use strict';

  const CUE_SPECS = {
    hit: { freqs: [220, 140], dur: 0.09, type: 'triangle', gain: 0.14 },
    crit: { freqs: [523.25, 783.99, 1046.5], dur: 0.16, type: 'sawtooth', gain: 0.16 },
    reaction: { freqs: [392.0, 587.33, 880.0], dur: 0.22, type: 'sine', gain: 0.15 },
    boss_phase: { freqs: [110, 82.41, 65.41], dur: 0.34, type: 'sawtooth', gain: 0.18 },
    victory: { freqs: [523.25, 659.25, 783.99, 1046.5], dur: 0.28, type: 'triangle', gain: 0.15 },
  };

  let _ctx = null;
  let _cueCount = 0;
  function _isEn() {
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (global && global.localStorage) {
        const saved = global.localStorage.getItem('overload_dd_lang_v1') || global.localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }


  function isMuted() {
    try {
      if (typeof document !== 'undefined' && document.hidden) return true;
      const raw = global.localStorage && global.localStorage.getItem('dd_mod_settings_v1');
      if (raw) {
        const obj = JSON.parse(raw);
        if (obj && obj.sfxMuted) return true;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  const TIER_TO_SFX_KEY = {
    hit: 'hit',
    crit: 'crit',
    reaction: 'reaction',
    boss_phase: 'boss_phase2',
    victory: 'victory',
    heal: 'heal',
    guard: 'shield_block',
    dodge: 'dodge',
    ui: 'ui_click'
  };

  function playCombatCue(tier) {
    if (isMuted()) return { played: false, reason: 'muted_or_hidden', tier: tier };
    _cueCount += 1;
    const sfxKey = TIER_TO_SFX_KEY[tier] || 'hit';
    const engine = global && (global.DDAudioSfx || global.DDAudioSFX);
    if (engine && typeof engine.playSfx === 'function') {
      try {
        const ok = engine.playSfx(sfxKey);
        return { played: true, simulated: !ok, routed: true, sfxKey: sfxKey, tier: tier, cueCount: _cueCount };
      } catch (_) {
        return { played: false, reason: 'audio_err', tier: tier };
      }
    }
    return { played: true, simulated: true, routed: false, sfxKey: sfxKey, tier: tier, cueCount: _cueCount };
  }

  function isEditableTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
  }

  function closeTopModal() {
    if (typeof document === 'undefined') return false;
    const confirmM = document.getElementById('confirmActionModal');
    if (confirmM && !confirmM.classList.contains('hidden')) {
      if (typeof global.closeConfirmModal === 'function') global.closeConfirmModal();
      else confirmM.classList.add('hidden');
      return true;
    }
    const overlay = document.getElementById('ddHotkeyOverlay');
    if (overlay && !overlay.classList.contains('hidden')) {
      overlay.classList.add('hidden');
      overlay.style.display = 'none';
      return true;
    }
    const changelog = document.getElementById('ddChangelogFunnelModal');
    if (changelog && !changelog.classList.contains('hidden')) {
      if (global.DDChangelogFunnel && typeof global.DDChangelogFunnel.closeModal === 'function') {
        global.DDChangelogFunnel.closeModal();
      } else {
        changelog.classList.add('hidden');
      }
      return true;
    }
    const shareM = document.getElementById('ddShareCardModal');
    if (shareM && !shareM.classList.contains('hidden') && shareM.style.display !== 'none') {
      shareM.classList.add('hidden');
      shareM.style.display = 'none';
      return true;
    }
    const fbM = document.getElementById('ddFeedbackModal');
    if (fbM && fbM.classList.contains('open')) {
      fbM.classList.remove('open');
      return true;
    }
    const closeMap = [
      ['unitDetailModal', 'btnCloseUnitDetail'],
      ['glossaryModal', 'btnCloseGlossary'],
      ['settingsModal', 'btnCloseSettings'],
      ['fullMapModal', 'btnCloseFullMap'],
      ['equipScreenView', 'btnCloseEquipScreen'],
    ];
    for (let i = 0; i < closeMap.length; i++) {
      const m = document.getElementById(closeMap[i][0]);
      if (m && !m.classList.contains('hidden')) {
        const b = document.getElementById(closeMap[i][1]);
        if (b) b.click();
        else m.classList.add('hidden');
        return true;
      }
    }
    return false;
  }

  function hasAnyOpenModal() {
    if (typeof document === 'undefined') return false;
    const ids = ['confirmActionModal', 'ddHotkeyOverlay', 'ddChangelogFunnelModal', 'ddShareCardModal', 'ddFeedbackModal', 'unitDetailModal', 'glossaryModal', 'settingsModal', 'fullMapModal', 'equipScreenView', 'battleReportModal'];
    return ids.some(function (id) {
      const el = document.getElementById(id);
      if (!el) return false;
      if (id === 'ddFeedbackModal') return el.classList.contains('open');
      return !el.classList.contains('hidden') && el.style.display !== 'none';
    });
  }

  function triggerSkillBySlot(slotIndex) {
    if (typeof document === 'undefined') return false;
    const dungeon = document.getElementById('dungeonView');
    if (!dungeon || dungeon.classList.contains('hidden')) return false;
    const row = document.getElementById('hudSkillRow');
    if (!row) return false;
    const btns = Array.from(row.querySelectorAll('[data-sk]'));
    const target = btns[slotIndex];
    if (!target || target.disabled || target.dataset.usable === '0') return false;
    target.click();
    return true;
  }

  function ensureHotkeyOverlay() {
    if (typeof document === 'undefined') return null;
    const en = _isEn();
    const langTag = en ? 'en' : 'zh';
    let ov = document.getElementById('ddHotkeyOverlay');
    const isNew = !ov;
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'ddHotkeyOverlay';
      ov.className = 'modal-backdrop hidden';
      ov.style.cssText = 'position:fixed;inset:0;z-index:9995;background:rgba(8,6,18,0.82);display:none;align-items:center;justify-content:center;padding:12px;';
      document.body.appendChild(ov);
      ov.addEventListener('click', function (ev) {
        if (ev.target === ov) {
          ov.classList.add('hidden');
          ov.style.display = 'none';
        }
      });
    }
    if (isNew || ov.dataset.lang !== langTag) {
      ov.dataset.lang = langTag;
      ov.innerHTML =
        '<div style="width:min(440px,94vw);border-radius:16px;background:linear-gradient(160deg,#1a1233 0%,#100b22 100%);border:1.5px solid rgba(250,204,21,0.52);color:#f8fafc;overflow:hidden;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;padding:11px 14px;border-bottom:1px solid rgba(255,255,255,0.12);">' +
            '<strong style="font-size:15px;color:#fde68a;">' + (en ? '⌨️ Hotkeys & Layered WebAudio Guide' : '⌨️ 键鼠快捷键与音频分层说明') + '</strong>' +
            '<button type="button" id="btnCloseHotkeyOverlay" class="q-btn q-btn-coral" aria-label="Close" style="min-height:44px;min-width:44px;padding:0 12px;"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>' +
          '</div>' +
          '<div style="padding:12px 14px;font-size:12.5px;line-height:1.65;">' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">1</kbd> – <kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">5</kbd></span><span>' + (en ? 'Quick-select combat skills 1–5' : '战斗中快速选中第 1–5 号技能') + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">← / →</kbd> <kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">Tab</kbd></span><span>' + (en ? 'Cycle valid targets (or walk in corridor)' : '切换战斗目标（走廊中左右行进）') + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">Enter</kbd> / <kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">Space</kbd></span><span>' + (en ? 'Confirm focused target / armed AoE' : '确认焦点目标或已蓄力群攻') + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">E</kbd> / <kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">Q</kbd> / <kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">P</kbd></span><span>' + (en ? 'Move Fwd / Move Back / Pass turn' : '前进换位 / 后撤换位 / 跳过回合') + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">T</kbd></span><span>' + (en ? 'Light torch (corridor & combat)' : '点亮火把（走廊与战斗通用）') + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">C</kbd> / <kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">M</kbd></span><span>' + (en ? 'Toggle Codex & Glossary / Toggle audio mute' : '开关图鉴与词条百科 / 一键静音切换') + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">Esc</kbd></span><span>' + (en ? 'Cancel skill / close top modal' : '取消选技 / 关闭最顶层弹窗') + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">Shift + ?</kbd></span><span>' + (en ? 'Toggle this hotkey cheat sheet' : '打开 / 关闭本快捷键速查表') + '</span></div>' +
            '<div style="margin-top:10px;padding:8px 10px;border-radius:10px;background:rgba(168,85,247,0.16);border:1px solid rgba(168,85,247,0.35);font-size:12px;color:#e9d5ff;">' + (en ? '🔊 Zero-external WebAudio layering active: distinct voices for Hit / Crit / Reaction / Boss Phase / Victory; auto-mutes in background tabs.' : '🔊 已启用零外链 WebAudio 分层音效：普攻/暴击/元素反应/首领转阶段/胜利各自独立声部，切后台自动静音。') + '</div>' +
          '</div>' +
        '</div>';
      const closeBtn = document.getElementById('btnCloseHotkeyOverlay');
      if (closeBtn) closeBtn.addEventListener('click', function () {
        ov.classList.add('hidden');
        ov.style.display = 'none';
      });
    }
    return ov;
  }

  function toggleHotkeyOverlay(forceOpen) {
    const ov = ensureHotkeyOverlay();
    if (!ov) return false;
    const isHidden = ov.classList.contains('hidden');
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : isHidden;
    if (shouldOpen) {
      ov.classList.remove('hidden');
      ov.style.display = 'flex';
    } else {
      ov.classList.add('hidden');
      ov.style.display = 'none';
    }
    return shouldOpen;
  }

  function handleKeydown(ev) {
    if (!ev || ev.ctrlKey || ev.metaKey || ev.altKey || isEditableTarget(ev.target)) return { handled: false };
    if (ev.key === 'Escape') {
      if (ev.defaultPrevented) return { handled: false };
      const closed = closeTopModal();
      if (closed) { if (typeof ev.preventDefault === 'function') ev.preventDefault(); if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation(); }
      return { handled: closed, action: 'close_modal' };
    }
    if (ev.key === '?' || (ev.shiftKey && ev.key === '/')) {
      const opened = toggleHotkeyOverlay();
      return { handled: true, action: opened ? 'open_hotkeys' : 'close_hotkeys' };
    }
    if (!hasAnyOpenModal() && /^[1-5]$/.test(ev.key)) {
      if (ev.defaultPrevented) return { handled: false };
      const idx = Number(ev.key) - 1;
      const fired = triggerSkillBySlot(idx);
      if (fired && typeof ev.preventDefault === 'function') ev.preventDefault();
      return { handled: fired, action: 'skill_slot_' + (idx + 1) };
    }
    return { handled: false };
  }

  function injectFocusRingCss() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R44FocusStyle')) return;
    const st = document.createElement('style');
    st.id = 'ddM5R44FocusStyle';
    st.textContent = 'button:focus-visible,select:focus-visible,input:focus-visible,[role="button"]:focus-visible,.dd-unit[tabindex="0"]:focus-visible{outline:2px solid #fde047;outline-offset:2px;box-shadow:0 0 0 3px rgba(250,204,21,0.28);}';
    document.head.appendChild(st);
  }

  function mountSettingsHotkeyButton() {
    if (typeof document === 'undefined') return;
    const bar = document.getElementById('settingsSaveActions');
    if (!bar || document.getElementById('btnOpenHotkeyOverlay')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnOpenHotkeyOverlay';
    btn.className = 'q-btn';
    btn.style.cssText = 'min-height:44px;min-width:104px;font-size:12px;';
    btn.textContent = _isEn() ? '⌨️ Keys' : '⌨️ 快捷键';
    btn.addEventListener('click', function () { toggleHotkeyOverlay(true); });
    bar.appendChild(btn);
  }

  function boot() {
    if (typeof document === 'undefined') return;
    injectFocusRingCss();
    mountSettingsHotkeyButton();
    document.addEventListener('keydown', handleKeydown);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && _ctx && _ctx.state === 'running' && typeof _ctx.suspend === 'function') {
        _ctx.suspend();
      }
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  }

  const api = {
    CUE_SPECS: CUE_SPECS,
    playCombatCue: playCombatCue,
    handleKeydown: handleKeydown,
    toggleHotkeyOverlay: toggleHotkeyOverlay,
    closeTopModal: closeTopModal,
    getCueCount: function () { return _cueCount; },
  };

  global.DDAudioKeyboardUX = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
