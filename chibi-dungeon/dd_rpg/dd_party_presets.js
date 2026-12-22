/* M5_R46: 3-Slot Party Preset Loadouts with 1-Tap Swap */
(function (global) {
  'use strict';

  const LS_PRESETS_KEY = 'dd_party_presets_v1';
  const MAX_SLOTS = 3;
  const DEFAULT_NAMES = ['预设一 · 攻坚队', '预设二 · 速刷队', '预设三 · 备战组'];
  const DEFAULT_NAMES_EN = ['Preset 1 · Boss Push', 'Preset 2 · Speed Farm', 'Preset 3 · Reserve'];
  function _isEn() {
    try {
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && global.DDI18n && typeof global.DDI18n.getLang === 'function') return /^en/i.test(String(global.DDI18n.getLang() || ''));
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (global && global.localStorage) {
        const saved = global.localStorage.getItem('overload_dd_lang_v1') || global.localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }


  let _mem = Object.create(null);

  function safeGet(k) {
    try { if (global.localStorage) return global.localStorage.getItem(k); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return _mem[k] || null;
  }

  function safeSet(k, v) {
    _mem[k] = String(v);
    try { if (global.localStorage) global.localStorage.setItem(k, String(v)); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function emptySlots() {
    return [null, null, null];
  }

  function loadPresets() {
    try {
      const raw = safeGet(LS_PRESETS_KEY);
      if (!raw) return emptySlots();
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return emptySlots();
      return [0, 1, 2].map(function (i) {
        const s = arr[i];
        if (!s || !Array.isArray(s.uids) || s.uids.length === 0) return null;
        return {
          name: String(s.name || DEFAULT_NAMES[i]).slice(0, 24),
          uids: s.uids.slice(0, 4).map(String),
          names: Array.isArray(s.names) ? s.names.slice(0, 4).map(String) : [],
          savedAt: Number(s.savedAt) || 0,
        };
      });
    } catch (_) {
      return emptySlots();
    }
  }

  function savePresets(slots) {
    const clean = [0, 1, 2].map(function (i) { return (slots && slots[i]) || null; });
    safeSet(LS_PRESETS_KEY, JSON.stringify(clean));
    return clean;
  }

  function getPartyApi(overrideApi) {
    return overrideApi || global.__DD_PARTY_API__ || null;
  }

  function saveCurrentToSlot(slotIdx, overrideApi, customName) {
    const idx = Number(slotIdx);
    if (idx < 0 || idx >= MAX_SLOTS) return { ok: false, reason: 'invalid_slot' };
    const api = getPartyApi(overrideApi);
    if (!api || typeof api.getPartyUids !== 'function') return { ok: false, reason: 'no_party_api' };
    const uids = (api.getPartyUids() || []).slice(0, 4);
    if (!uids.length) return { ok: false, reason: 'empty_party' };
    const roster = typeof api.getRoster === 'function' ? (api.getRoster() || []) : [];
    const names = uids.map(function (u) {
      const h = roster.find(function (x) { return x && x.uid === u; });
      return h ? (_isEn() ? (h.en_name || h.zh_name || h.id || u) : (h.zh_name || h.id || u)) : u;
    });
    const slots = loadPresets();
    slots[idx] = {
      name: String(customName || (slots[idx] && slots[idx].name) || (_isEn() ? DEFAULT_NAMES_EN[idx] : DEFAULT_NAMES[idx])).slice(0, 24),
      uids: uids,
      names: names,
      savedAt: Date.now(),
    };
    savePresets(slots);
    return { ok: true, slot: slots[idx] };
  }

  function applySlotToParty(slotIdx, overrideApi) {
    const idx = Number(slotIdx);
    if (idx < 0 || idx >= MAX_SLOTS) return { ok: false, reason: 'invalid_slot' };
    const api = getPartyApi(overrideApi);
    if (!api || typeof api.applyPartyUids !== 'function') return { ok: false, reason: 'no_party_api' };
    const slots = loadPresets();
    const slot = slots[idx];
    if (!slot || !Array.isArray(slot.uids) || !slot.uids.length) return { ok: false, reason: 'empty_slot' };

    const roster = typeof api.getRoster === 'function' ? (api.getRoster() || []) : [];
    const resting = new Set(typeof api.getRestingUids === 'function' ? (api.getRestingUids() || []) : []);
    const validSet = new Set(roster.map(function (h) { return h && h.uid; }).filter(Boolean));
    const validUids = slot.uids.filter(function (u) { return validSet.has(u) && !resting.has(u); });
    if (!validUids.length) return { ok: false, reason: 'no_available_heroes' };

    api.applyPartyUids(validUids.slice(0, 4));
    return {
      ok: true,
      appliedCount: validUids.length,
      skippedCount: slot.uids.length - validUids.length,
      appliedUids: validUids.slice(0, 4),
    };
  }

  function clearSlot(slotIdx) {
    const idx = Number(slotIdx);
    if (idx < 0 || idx >= MAX_SLOTS) return { ok: false };
    const slots = loadPresets();
    slots[idx] = null;
    savePresets(slots);
    return { ok: true };
  }

  function renderPresetBar() {
    if (typeof document === 'undefined') return null;
    const sec = document.getElementById('secStagecoach');
    const rosterGrid = document.getElementById('rosterGrid');
    if (!sec || !rosterGrid) return null;

    let card = document.getElementById('ddPartyPresetsCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'ddPartyPresetsCard';
      card.style.cssText = 'margin:10px 0 12px;padding:12px;border-radius:14px;background:linear-gradient(135deg,#1b1438 0%,#120d26 100%);border:1.5px solid rgba(250,204,21,0.34);color:#f5f0ff;';
      sec.insertBefore(card, rosterGrid);
    }

    if (!document.getElementById('ddPartyPresetsOnboardingStyle')) {
      const st = document.createElement('style');
      st.id = 'ddPartyPresetsOnboardingStyle';
      st.textContent = 'body.dd-m5r37-onboarding #ddPartyPresetsCard { display: none !important; }';
      (document.head || document.documentElement).appendChild(st);
    }
    const G = global.__DD_M5_R37_API__ && typeof global.__DD_M5_R37_API__.getGameState === 'function'
      ? global.__DD_M5_R37_API__.getGameState()
      : null;
    const isOnboardingNew = Boolean(
      (document.body && document.body.classList && document.body.classList.contains('dd-m5r37-onboarding')) ||
      (G && G.onboarding && Number(G.onboarding.stage || 0) < 2)
    );
    card.style.display = isOnboardingNew ? 'none' : '';

    const en = _isEn();
    card.setAttribute('role', 'region');
    card.setAttribute('aria-label', en ? 'Party formation presets' : '出战阵容预设栏');
    if (typeof window !== 'undefined' && window.addEventListener && !global.__ddPartyPresetsLangBound) {
      global.__ddPartyPresetsLangBound = true;
      window.addEventListener('dd:lang-changed', function () {
        if (document.getElementById('secStagecoach') && document.getElementById('rosterGrid')) {
          renderPresetBar();
        }
      });
    }
    const slots = loadPresets();
    const rowsHtml = [0, 1, 2].map(function (i) {
      const s = slots[i];
      const defName = en ? DEFAULT_NAMES_EN[i] : DEFAULT_NAMES[i];
      const dispName = s ? (en && DEFAULT_NAMES.indexOf(s.name) >= 0 ? DEFAULT_NAMES_EN[DEFAULT_NAMES.indexOf(s.name)] : s.name) : defName;
      const members = s ? (s.names && s.names.length ? s.names.join(' · ') : (en ? s.uids.length + ' hero(es)' : s.uids.length + ' 名英雄')) : (en ? 'Empty slot (save current party in 1 tap)' : '空槽位（可将当前出战小队一键存入）');
      return (
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.10);">' +
          '<div style="min-width:170px;flex:1;">' +
            '<div style="font-weight:800;font-size:13px;color:#fde68a;">' + dispName + '</div>' +
            '<div style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">' + members + '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="q-btn" data-preset-save="' + i + '" style="min-height:44px;min-width:66px;font-size:12px;">' + (en ? '💾 Save' : '💾 存入') + '</button>' +
            '<button type="button" class="q-btn ' + (s ? 'q-btn-gold' : '') + '" data-preset-apply="' + i + '" style="min-height:44px;min-width:86px;font-size:12px;"' + (s ? '' : ' disabled') + '>' + (en ? '⚔️ Deploy' : '⚔️ 一键上阵') + '</button>' +
            (s ? '<button type="button" class="q-btn q-btn-coral" data-preset-clear="' + i + '" aria-label="' + (en ? ('Clear preset #' + (i + 1)) : ('清空预设 #' + (i + 1))) + '" title="' + (en ? ('Clear preset #' + (i + 1)) : ('清空预设 #' + (i + 1))) + '" style="min-height:44px;min-width:56px;font-size:12px;"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>' : '') +
          '</div>' +
        '</div>'
      );
    }).join('');

    card.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
        '<strong style="font-size:13.5px;color:#fde047;">' + (en ? '🛡️ 4-Hero Party Presets (3-Slot 1-Tap Swap)' : '🛡️ 4 人出战阵容预设（3 槽位一键切换）') + '</strong>' +
      '</div>' +
      '<div style="display:grid;gap:8px;">' + rowsHtml + '</div>';

    card.querySelectorAll('[data-preset-save]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const idx = Number(btn.getAttribute('data-preset-save'));
        const curSlots = loadPresets();
        const doSave = function () {
          const res = saveCurrentToSlot(idx);
          if (res && res.ok) { try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.72 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
          renderPresetBar();
        };
        if (curSlots[idx] && typeof global.openConfirmModal === 'function') {
          global.openConfirmModal(
            en ? '💾 Overwrite Party Preset?' : '💾 确认覆盖已有阵容预设？',
            en ? ('Overwrite preset slot #' + (idx + 1) + ' with your current party?') : ('槽位 #' + (idx + 1) + ' 已有阵容预设，确认用当前出战小队覆盖？'),
            doSave
          );
        } else {
          doSave();
        }
      });
    });
    card.querySelectorAll('[data-preset-apply]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const res = applySlotToParty(Number(btn.getAttribute('data-preset-apply')));
        if (res && res.ok) { try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('equip', { gainScale: 0.78 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
        renderPresetBar();
      });
    });
    card.querySelectorAll('[data-preset-clear]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const idx = Number(btn.getAttribute('data-preset-clear'));
        const doClear = function () {
          const res = clearSlot(idx);
          if (res && res.ok) { try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.85, gainScale: 0.65 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
          renderPresetBar();
        };
        if (typeof global.openConfirmModal === 'function') {
          global.openConfirmModal(
            en ? '🗑️ Clear Party Preset?' : '🗑️ 确认清空该阵容预设？',
            en ? ('Clear saved party preset slot #' + (idx + 1) + '?') : ('确认清空阵容预设槽位 #' + (idx + 1) + '？'),
            doClear
          );
        } else {
          doClear();
        }
      });
    });
    return card;
  }

  const api = {
    MAX_SLOTS: MAX_SLOTS,
    loadPresets: loadPresets,
    saveCurrentToSlot: saveCurrentToSlot,
    applySlotToParty: applySlotToParty,
    clearSlot: clearSlot,
    renderPresetBar: renderPresetBar,
  };

  global.DDPartyPresets = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
