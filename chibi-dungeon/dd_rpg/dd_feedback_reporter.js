/* Overload Chibi-Dungeon Lightweight Player Feedback & Error Reporter (M14/W3-2 Whitelist + Rate-Limit + PII Guard + Full ZH/EN & Keyboard A11y) */
(function (root) {
  'use strict';
  const hasWindow = typeof window !== 'undefined';
  const hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_FEEDBACK_INIT__) return;
  if (hasWindow) window.__DD_FEEDBACK_INIT__ = true;

  const SAVE_KEY = 'overload_dd_rpg_save_v1';
  const ENDPOINT = '/overload/api/feedback';
  const MAX_AUTO_PER_SESSION = 3;
  const MAX_MANUAL_PER_WINDOW = 5;
  const MANUAL_COOLDOWN_MS = 15000;
  const AUTO_COOLDOWN_MS = 5000;
  const WINDOW_MS = 3600000;
  const MAX_PAYLOAD_BYTES = 1800;

  const ALLOWED_KINDS = Object.freeze(['auto_error', 'player_feedback', 'telemetry_ping']);
  const ALLOWED_CATEGORIES = Object.freeze(['视觉/界面', '文案/引导', '战斗/数值', 'Bug/卡顿', 'Bug/自动捕获', '其他建议', 'telemetry']);
  const ALLOWED_CONTEXT_KEYS = Object.freeze(['url', 'viewport', 'dpr', 'touch', 'week', 'region', 'rosterLen', 'screen', 'busAudioUnlocked', 'busSaveHealthScore', 'busSanctuaryKeys', 'busHasCurio', 'busHasEquipPrev', 'busHasBattleAar', 'busLastExportBytes']);

  const UI_I18N = {
    zh: {
      fabText: '💬 反馈',
      fabAria: '反馈与建议',
      dialogAria: '玩家反馈',
      title: '反馈与体验建议',
      placeholder: '哪里看不懂、不好看或卡住了？直接写下来，会自动进入修复队列（最多600字，Ctrl+Enter 快捷提交）',
      cancel: '取消',
      send: '提交反馈',
      minLen: '请至少输入 2 个字再提交。',
      sending: '正在提交…',
      sent: '已收到，感谢反馈！',
      rateLimited: '提交太频繁，请稍后再试。',
      failed: '提交失败，请稍后重试。',
      cats: {
        '视觉/界面': '视觉/界面',
        '文案/引导': '文案/引导',
        '战斗/数值': '战斗/数值',
        'Bug/卡顿': 'Bug/卡顿',
        '其他建议': '其他建议',
      }
    },
    en: {
      fabText: '💬 Feedback',
      fabAria: 'Player Feedback & Bug Report',
      dialogAria: 'Player Feedback',
      title: 'Feedback & Bug Report',
      placeholder: 'Spotted a bug, confusing text, or balance issue? Write it here (max 600 chars, Ctrl+Enter to send)',
      cancel: 'Cancel',
      send: 'Submit',
      minLen: 'Please enter at least 2 characters.',
      sending: 'Submitting…',
      sent: 'Received — thank you for your feedback!',
      rateLimited: 'Too many submissions. Please wait a moment.',
      failed: 'Submission failed. Please try again later.',
      cats: {
        '视觉/界面': 'Visual / UI',
        '文案/引导': 'Text / Guide',
        '战斗/数值': 'Combat / Balance',
        'Bug/卡顿': 'Bug / Lag',
        '其他建议': 'Other',
      }
    }
  };

  function detectIsEnglish() {
    try {
      if (root && typeof root.__DD_LANG__ === 'string' && root.__DD_LANG__) return /^en/i.test(root.__DD_LANG__);
      if (root && root.G && typeof root.G.lang === 'string' && root.G.lang) return /^en/i.test(root.G.lang);
      if (hasDoc && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (hasDoc) {
        const ids = ['btnLangHamlet', 'btnLangEquip', 'btnLangStage'];
        for (let i = 0; i < ids.length; i++) {
          const btn = document.getElementById(ids[i]);
          if (btn && btn.textContent) {
            if (/(中文|中\s*$)/.test(btn.textContent.trim())) return true;
            if (/EN\s*$/i.test(btn.textContent.trim())) return false;
          }
        }
      }
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed.lang === 'string') return parsed.lang === 'en';
        }
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function getUiStrings(forceEn) {
    const en = (typeof forceEn === 'boolean') ? forceEn : detectIsEnglish();
    return en ? UI_I18N.en : UI_I18N.zh;
  }

  const recentErrors = [];
  const sentAutoFingerprints = new Set();
  const rateState = { autoCount: 0, lastAutoAt: 0, manualTimes: [], lastManualAt: 0 };

  function scrubPII(str, maxLen) {
    let s = String(str == null ? '' : str);
    s = s.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[redacted-email]');
    s = s.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[redacted-ip]');
    s = s.replace(/\bBearer\s+[A-Za-z0-9._-]{10,}/gi, 'Bearer [redacted-token]');
    s = s.replace(/\b(?:sk|ghp|gho|AIza)[A-Za-z0-9_-]{12,}\b/g, '[redacted-key]');
    s = s.replace(/(?:\+?\d[\d\s-]{8,}\d)/g, '[redacted-phone]');
    s = s.replace(/\?[^\s#]{1,200}/g, '');
    return s.slice(0, maxLen || 600);
  }

  function sanitizePayload(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const kind = ALLOWED_KINDS.includes(raw.kind) ? raw.kind : null;
    if (!kind) return null;
    const category = ALLOWED_CATEGORIES.includes(raw.category) ? raw.category : '其他建议';
    const out = {
      game: 'chibi-dungeon',
      kind,
      category,
      message: scrubPII(raw.message || '', 600).trim(),
    };
    if (raw.detail) {
      out.detail = scrubPII(raw.detail, 400);
    } else if (root && root.G && typeof root.G === 'object') {
      const _cLive = root.G.combat || (root.G.exp && root.G.exp.activeCombat) || null;
      out.detail = scrubPII(buildCompactDiagnosticBrief(root.G, _cLive).brief, 400);
    }
    if (raw.fingerprint) out.fingerprint = scrubPII(raw.fingerprint, 140);
    if (Array.isArray(raw.recentErrors)) {
      out.recentErrors = raw.recentErrors.slice(-5).map(e => scrubPII(e, 220));
    }
    if (raw.context && typeof raw.context === 'object') {
      const ctxOut = {};
      for (let i = 0; i < ALLOWED_CONTEXT_KEYS.length; i++) {
        const k = ALLOWED_CONTEXT_KEYS[i];
        if (Object.prototype.hasOwnProperty.call(raw.context, k) && raw.context[k] !== undefined) {
          const v = raw.context[k];
          ctxOut[k] = typeof v === 'string' ? scrubPII(v, 120) : ((typeof v === 'number' && Number.isFinite(v)) || typeof v === 'boolean' || v === null ? v : null);
        }
      }
      out.context = ctxOut;
    }
    if (!out.message || out.message.length < 2) return null;
    const utf8Bytes = (s) => {
      if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s).length;
      try { return unescape(encodeURIComponent(s)).length; } catch (_) { return String(s).length * 3; }
    };
    const trimToUtf8Bytes = (s, maxB) => {
      let str = String(s || '');
      if (utf8Bytes(str) <= maxB) return str;
      let lo = 0, hi = str.length;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (utf8Bytes(str.slice(0, mid)) <= maxB) lo = mid; else hi = mid - 1;
      }
      return str.slice(0, lo);
    };
    if (utf8Bytes(JSON.stringify(out)) > MAX_PAYLOAD_BYTES) {
      if (out.recentErrors && out.recentErrors.length > 2) out.recentErrors = out.recentErrors.slice(-2);
      if (out.detail) out.detail = trimToUtf8Bytes(out.detail, 240);
      if (out.message) out.message = trimToUtf8Bytes(out.message, 360);
    }
    if (utf8Bytes(JSON.stringify(out)) > MAX_PAYLOAD_BYTES && out.recentErrors) {
      out.recentErrors = [];
    }
    if (utf8Bytes(JSON.stringify(out)) > MAX_PAYLOAD_BYTES && out.detail) {
      out.detail = '';
    }
    if (utf8Bytes(JSON.stringify(out)) > MAX_PAYLOAD_BYTES && out.message) {
      const overhead = utf8Bytes(JSON.stringify(Object.assign({}, out, { message: '' })));
      const budget = Math.max(12, MAX_PAYLOAD_BYTES - overhead - 8);
      out.message = trimToUtf8Bytes(out.message, budget);
    }
    return out;
  }

  function checkRateLimit(kind, nowMs, bucket) {
    const now = (typeof nowMs === 'number' && Number.isFinite(nowMs)) ? nowMs : Date.now();
    const st = bucket || rateState;
    if (kind === 'auto_error') {
      if (st.autoCount >= MAX_AUTO_PER_SESSION) return { allowed: false, reason: 'auto_session_cap' };
      if (st.lastAutoAt && (now - st.lastAutoAt) < AUTO_COOLDOWN_MS) return { allowed: false, reason: 'auto_cooldown' };
      st.autoCount += 1;
      st.lastAutoAt = now;
      return { allowed: true };
    }
    if (kind === 'player_feedback' || kind === 'telemetry_ping') {
      if (st.lastManualAt && (now - st.lastManualAt) < MANUAL_COOLDOWN_MS) return { allowed: false, reason: 'manual_cooldown' };
      st.manualTimes = (st.manualTimes || []).filter(t => (now - t) < WINDOW_MS);
      if (st.manualTimes.length >= MAX_MANUAL_PER_WINDOW) return { allowed: false, reason: 'hourly_cap' };
      st.manualTimes.push(now);
      st.lastManualAt = now;
      return { allowed: true };
    }
    return { allowed: false, reason: 'invalid_kind' };
  }

  function isLocalPreview() {
    if (!hasWindow || !window.location) return true;
    const h = window.location.hostname || '';
    return window.location.protocol === 'file:' || h === '127.0.0.1' || h === 'localhost';
  }

  function safeContext() {
    let week = null, region = null, rosterLen = null, screen = null;
    try {
      if (hasWindow && window.G) {
        week = typeof window.G.week === 'number' ? window.G.week : null;
        region = window.G.selectedRegion || window.G.currentRegion || null;
        rosterLen = Array.isArray(window.G.roster) ? window.G.roster.length : null;
      }
      if (hasDoc) {
        const activeScreen = ['dungeonView', 'equipScreenView', 'hamletView'].map(id => document.getElementById(id)).find(el => el && !el.classList.contains('hidden')) || null;
        if (activeScreen && activeScreen.id) screen = activeScreen.id;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return {
      url: scrubPII(hasWindow && window.location ? window.location.pathname : '', 120),
      viewport: hasWindow ? (window.innerWidth + 'x' + window.innerHeight) : '0x0',
      dpr: hasWindow ? Number(window.devicePixelRatio || 1).toFixed(2) : '1.00',
      touch: hasWindow ? (('ontouchstart' in window) || (navigator && navigator.maxTouchPoints > 0)) : false,
      week: week,
      region: region,
      rosterLen: rosterLen,
      screen: screen,
      busAudioUnlocked: !!(root && root.__ddLiveBusCache && root.__ddLiveBusCache.audioStatus && root.__ddLiveBusCache.audioStatus.unlocked),
      busSaveHealthScore: (function () { const sh = root && root.__ddLiveBusCache ? root.__ddLiveBusCache.saveHealth : null; if (!sh) return null; const v = (sh.health && typeof sh.health.score === 'number') ? sh.health.score : (typeof sh.score === 'number' ? sh.score : (typeof sh.capacityPct === 'number' ? (100 - Math.min(100, Math.max(0, Math.round(sh.capacityPct)))) : (sh.status === 'healthy' ? 100 : 50))); return (typeof v === 'number' && Number.isFinite(v)) ? v : null; })(),
      busSanctuaryKeys: (root && root.__ddLiveBusCache && root.__ddLiveBusCache.sanctuary && typeof root.__ddLiveBusCache.sanctuary === 'object') ? Object.keys(root.__ddLiveBusCache.sanctuary).length : 0,
      busHasCurio: !!(root && root.__ddLiveBusCache && root.__ddLiveBusCache.curioInspect),
      busHasEquipPrev: !!(root && root.__ddLiveBusCache && root.__ddLiveBusCache.equipPreview),
      busHasBattleAar: !!(root && root.__ddLiveBusCache && root.__ddLiveBusCache.battleReport),
      busLastExportBytes: (function () {
        const le = root && root.__ddLiveBusCache ? root.__ddLiveBusCache.lastExport : null;
        if (!le) return 0;
        if (typeof le === 'string') return le.length;
        try { return JSON.stringify(le).length; } catch (_) { return 0; }
      })()
    };
  }

  function postFeedback(rawPayload) {
    const clean = sanitizePayload(rawPayload);
    if (!clean) return Promise.resolve({ ok: false, rejected: 'whitelist_failed' });
    const rl = checkRateLimit(clean.kind, Date.now());
    if (!rl.allowed) return Promise.resolve({ ok: false, rateLimited: rl.reason });
    if (isLocalPreview()) return Promise.resolve({ ok: true, localSkipped: true, sanitized: clean });
    return fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(clean),
      keepalive: true
    }).then(function (r) {
      return r.json().catch(function () { return { ok: r.ok }; }).then(function (data) {
        if (!r.ok) {
          return Object.assign({}, data && typeof data === 'object' ? data : {}, {
            ok: false,
            status: r.status,
            error: (data && data.error) ? data.error : ('http_' + r.status)
          });
        }
        return data;
      });
    }).catch(function () { return { ok: false, offline: true }; });
  }

  function recordAndReportAutoError(type, message, detail) {
    const msg = scrubPII(message || 'unknown', 260);
    const det = scrubPII(detail || '', 400);
    const entry = '[' + type + '] ' + msg + (det ? ' :: ' + det : '');
    recentErrors.push(entry);
    if (recentErrors.length > 8) recentErrors.shift();

    const fp = type + '|' + msg.slice(0, 100);
    if (sentAutoFingerprints.has(fp)) return;
    if (sentAutoFingerprints.size >= 100) sentAutoFingerprints.clear();
    sentAutoFingerprints.add(fp);

    postFeedback({
      kind: 'auto_error',
      category: 'Bug/自动捕获',
      message: msg,
      detail: det,
      fingerprint: fp,
      context: safeContext()
    });
  }

  if (hasWindow && typeof window.addEventListener === 'function') {
    window.addEventListener('error', function (ev) {
      if (ev && ev.target && ev.target.tagName === 'IMG') {
        const src = ev.target.getAttribute('src') || ev.target.currentSrc || '';
        if (src && !src.startsWith('data:')) {
          recordAndReportAutoError('img_404', 'Image failed to load: ' + src.slice(0, 140), '');
        }
        return;
      }
      if (ev && ev.message) {
        recordAndReportAutoError('js_error', ev.message, (ev.filename || '') + ':' + (ev.lineno || 0) + ':' + (ev.colno || 0));
      }
    }, true);

    window.addEventListener('unhandledrejection', function (ev) {
      const r = ev && ev.reason;
      const msg = r && r.message ? r.message : String(r || 'unhandled_rejection');
      recordAndReportAutoError('promise_rejection', msg, r && r.stack ? String(r.stack).slice(0, 300) : '');
    });
  }

  function ensureTopUtilBar() {
    var bar = document.getElementById('ddSettingsUtilBar');
    if (bar) return bar;
    if (!document.getElementById('ddSettingsUtilBarStyle')) {
      var st = document.createElement('style');
      st.id = 'ddSettingsUtilBarStyle';
      st.textContent =
        '#ddSettingsUtilBar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 14px;background:rgba(15,11,26,0.88);border-bottom:1px solid rgba(167,139,250,0.25);box-sizing:border-box;width:100%;}';
      document.head.appendChild(st);
    }
    bar = document.createElement('div');
    bar.id = 'ddSettingsUtilBar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Quick Tools');
    var sBody = document.getElementById('settingsBody');
    if (sBody && sBody.parentNode) sBody.parentNode.insertBefore(bar, sBody);
    else document.body.appendChild(bar);
    return bar;
  }

  function injectUI() {
    if (!hasDoc || document.getElementById('ddFeedbackFab')) return;
    if (document.getElementById('ddFeedbackStyle')) return;
    const style = document.createElement('style');
    style.id = 'ddFeedbackStyle';
    style.textContent =
      '#ddFeedbackFab{position:static;min-width:40px;min-height:36px;padding:0 11px;border-radius:999px;border:1px solid rgba(212,175,55,0.55);background:rgba(24,20,34,0.95);color:#f3e5b8;font:700 12px/1 system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:5px;box-shadow:0 2px 8px rgba(0,0,0,0.35);white-space:nowrap;}' +
      '#ddFeedbackFab:active{transform:scale(0.96);}' +
      '#ddFeedbackModal{position:fixed;inset:0;z-index:9950;background:rgba(8,7,12,0.82);display:none;align-items:center;justify-content:center;padding:16px;}' +
      '#ddFeedbackModal.open{display:flex;}' +
      '#ddFeedbackCard{width:min(420px,100%);background:#17141f;border:1px solid rgba(212,175,55,0.5);border-radius:14px;padding:16px;color:#f4efe2;font-family:system-ui,sans-serif;box-shadow:0 16px 40px rgba(0,0,0,0.65);}' +
      '#ddFeedbackCard h3{margin:0 0 10px;font-size:16px;color:#f3d27a;}' +
      '#ddFeedbackCats{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;}' +
      '.dd-fb-cat{min-height:44px;padding:4px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.18);background:#242030;color:#dfd7c5;font-size:12px;cursor:pointer;}' +
      '.dd-fb-cat.active{border-color:#f3d27a;background:#3a2f1d;color:#fff2c6;font-weight:700;}' +
      '#ddFeedbackText{width:100%;box-sizing:border-box;min-height:96px;border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:#0f0d15;color:#fff;padding:10px;font-size:13px;resize:vertical;}' +
      '#ddFeedbackStatus{min-height:18px;font-size:12px;color:#a9d89c;margin:8px 0 4px;}' +
      '#ddFeedbackActions{display:flex;justify-content:flex-end;gap:8px;margin-top:8px;}' +
      '#ddFeedbackActions button{min-height:44px;padding:0 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);cursor:pointer;font-size:13px;}' +
      '#ddFeedbackCancel{background:#252130;color:#d6d0c4;}' +
      '#ddFeedbackSend{background:#c99b32;border-color:#f3d27a;color:#141008;font-weight:700;}' +
      '#ddFeedbackFab:focus-visible,.dd-fb-cat:focus-visible,#ddFeedbackCancel:focus-visible,#ddFeedbackSend:focus-visible{outline:2px solid #fde047;outline-offset:2px;}';
    document.head.appendChild(style);

    const fab = document.createElement('button');
    fab.id = 'ddFeedbackFab';
    fab.type = 'button';

    const modal = document.createElement('div');
    modal.id = 'ddFeedbackModal';
    modal.innerHTML =
      '<div id="ddFeedbackCard" role="dialog" aria-modal="true">' +
      '<h3 id="ddFeedbackTitle"></h3>' +
      '<div id="ddFeedbackCats">' +
      '<button type="button" class="dd-fb-cat active" data-cat="视觉/界面" aria-pressed="true"></button>' +
      '<button type="button" class="dd-fb-cat" data-cat="文案/引导" aria-pressed="false"></button>' +
      '<button type="button" class="dd-fb-cat" data-cat="战斗/数值" aria-pressed="false"></button>' +
      '<button type="button" class="dd-fb-cat" data-cat="Bug/卡顿" aria-pressed="false"></button>' +
      '<button type="button" class="dd-fb-cat" data-cat="其他建议" aria-pressed="false"></button>' +
      '</div>' +
      '<textarea id="ddFeedbackText" maxlength="600"></textarea>' +
      '<div id="ddFeedbackStatus" role="status" aria-live="polite"></div>' +
      '<div id="ddFeedbackActions">' +
      '<button type="button" id="ddFeedbackCancel"></button>' +
      '<button type="button" id="ddFeedbackSend"></button>' +
      '</div></div>';

    ensureTopUtilBar().appendChild(fab);
    document.body.appendChild(modal);

    let selectedCat = '视觉/界面';
    const cardEl = modal.querySelector('#ddFeedbackCard');
    const titleEl = modal.querySelector('#ddFeedbackTitle');
    const statusEl = modal.querySelector('#ddFeedbackStatus');
    const textEl = modal.querySelector('#ddFeedbackText');
    const cancelBtn = modal.querySelector('#ddFeedbackCancel');
    const sendBtn = modal.querySelector('#ddFeedbackSend');
    if (!cancelBtn || !sendBtn || !textEl || !statusEl) return;

    function syncFeedbackLang() {
      const tr = getUiStrings();
      fab.setAttribute('aria-label', tr.fabAria);
      fab.textContent = tr.fabText;
      if (cardEl) cardEl.setAttribute('aria-label', tr.dialogAria);
      if (titleEl) titleEl.textContent = tr.title;
      if (textEl) textEl.placeholder = tr.placeholder;
      if (cancelBtn) cancelBtn.textContent = tr.cancel;
      if (sendBtn) sendBtn.textContent = tr.send;
      modal.querySelectorAll('.dd-fb-cat').forEach(function (btn) {
        const key = btn.getAttribute('data-cat') || '其他建议';
        const isAct = btn.classList.contains('active');
        btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
        btn.textContent = (isAct ? '✓ ' : '') + (tr.cats[key] || key);
      });
    }

    syncFeedbackLang();

    modal.querySelectorAll('.dd-fb-cat').forEach(function (btn) {
      btn.addEventListener('click', function () {
        modal.querySelectorAll('.dd-fb-cat').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        selectedCat = btn.getAttribute('data-cat') || '其他建议';
        syncFeedbackLang();
      });
    });

    function closeModal() {
      modal.classList.remove('open');
      try { fab.focus(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }

    fab.addEventListener('click', function () {
      var sm = document.getElementById('settingsModal'); if (sm) sm.classList.add('hidden');
      syncFeedbackLang();
      statusEl.textContent = '';
      modal.classList.add('open');
      setTimeout(function () { try { textEl.focus(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, 50);
    });
    cancelBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    document.addEventListener('keydown', function (ev) {
      if (ev && ev.key === 'Escape' && modal.classList.contains('open')) {
        closeModal();
      }
    });

    document.addEventListener('click', function (ev) {
      const tgt = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet,#btnLangEquip,#btnLangStage') : null;
      if (tgt) setTimeout(syncFeedbackLang, 30);
    }, true);
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('dd:lang-changed', syncFeedbackLang);
    }
    if (root && root.DDEvents && typeof root.DDEvents.on === 'function') {
      root.DDEvents.on('sanctuary:lang_change', syncFeedbackLang);
    }

    function submitFeedback() {
      const tr = getUiStrings();
      const text = String(textEl.value || '').trim();
      if (text.length < 2) {
        statusEl.style.color = '#f5a97f';
        statusEl.textContent = tr.minLen;
        return;
      }
      sendBtn.disabled = true;
      statusEl.style.color = '#e6d8a8';
      statusEl.textContent = tr.sending;
      const _liveG = (root && root.G) ? root.G : null;
      const _liveC = (_liveG && (_liveG.combat || (_liveG.exp && _liveG.exp.activeCombat))) || null;
      postFeedback({
        kind: 'player_feedback',
        category: selectedCat,
        message: text,
        detail: buildCompactDiagnosticBrief(_liveG, _liveC).brief,
        recentErrors: recentErrors.slice(-5),
        context: safeContext()
      }).then(function (res) {
        sendBtn.disabled = false;
        const trNow = getUiStrings();
        if (res && res.ok) {
          textEl.value = '';
          statusEl.style.color = '#a9d89c';
          statusEl.textContent = trNow.sent;
          setTimeout(closeModal, 900);
        } else if (res && res.rateLimited) {
          statusEl.style.color = '#f5a97f';
          statusEl.textContent = trNow.rateLimited;
        } else {
          statusEl.style.color = '#f5a97f';
          statusEl.textContent = trNow.failed;
        }
      });
    }

    sendBtn.addEventListener('click', submitFeedback);
    textEl.addEventListener('keydown', function (ev) {
      if (ev && (ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') {
        ev.preventDefault();
        submitFeedback();
      }
    });
  }

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectUI);
    else injectUI();
  }

  function buildDiagnosticReportSummary(gameState, opts) {
    const isEn = !!(opts && opts.forceEn) || detectIsEnglish();
    const g = (gameState && typeof gameState === 'object') ? gameState : {};
    const safeInt = (v, maxV) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(0, Math.min(maxV, Math.floor(n))) : 0;
    };
    const week = safeInt(g.week != null ? g.week : 1, 9999);
    const abyssDepth = safeInt(g.abyssMaxDepth, 999);
    const rosterCount = Array.isArray(g.roster) ? g.roster.length : 0;
    const rxCount = Array.isArray(g.discoveredReactions) ? g.discoveredReactions.length : 0;
    const region = typeof g.regionId === 'string' ? scrubPII(g.regionId).slice(0, 40) : 'town';
    const vfxTier = (root && root.DDVfxPerfGuard && typeof root.DDVfxPerfGuard.resolveVfxQualityTier === 'function')
      ? root.DDVfxPerfGuard.resolveVfxQualityTier().tier
      : 'high';
    const audioDiag = (root && root.DDAudioSfx && typeof root.DDAudioSfx.getAudioDiagnostics === 'function')
      ? root.DDAudioSfx.getAudioDiagnostics()
      : null;
    const payload = {
      game: 'chibi-dungeon',
      week,
      region,
      abyssDepth,
      rosterCount,
      discoveredReactions: rxCount,
      vfxTier,
      sfxCueCount: audioDiag ? audioDiag.cueCount : 0,
      sfxMuted: audioDiag ? !!audioDiag.muted : false
    };
    const summaryZh = `🩺 诊断快照：周目 W${week} · 区域 ${region} · 深渊 F${abyssDepth} · 图鉴 ${rxCount}/48 · VFX ${vfxTier}`;
    const summaryEn = `🩺 Diagnostics: W${week} · Region ${region} · Abyss F${abyssDepth} · Codex ${rxCount}/48 · VFX ${vfxTier}`;
    return {
      payload,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  function buildCompactDiagnosticBrief(saveState, combatState, opts) {
    const g = (saveState && typeof saveState === 'object') ? saveState : {};
    const c = (combatState && typeof combatState === 'object') ? combatState : null;
    const week = Number.isFinite(Number(g.week)) && Number(g.week) > 0 ? Math.floor(Number(g.week)) : 1;
    const partySize = Array.isArray(g.roster) ? g.roster.filter(Boolean).length : 0;
    const regionId = (c && typeof c.regionId === 'string') ? scrubPII(c.regionId).slice(0, 32) : ((g.exp && typeof g.exp.regionId === 'string') ? scrubPII(g.exp.regionId).slice(0, 32) : 'sanctuary');
    const round = (c && Number.isFinite(Number(c.round))) ? Math.max(1, Math.floor(Number(c.round))) : 0;
    const torch = (c && Number.isFinite(Number(c.torch))) ? Math.max(0, Math.min(100, Math.round(Number(c.torch)))) : 100;
    let saveHealthScore = null;
    if (root && root.DDSaveGuard && typeof root.DDSaveGuard.computeSaveIntegrityChecklist === 'function') {
      try {
        const chk = root.DDSaveGuard.computeSaveIntegrityChecklist(g);
        if (chk && Number.isFinite(Number(chk.score))) saveHealthScore = Math.round(Number(chk.score));
      } catch (_) { saveHealthScore = null; }
    }
    let combatRisk = 'none';
    if (c && root && root.DDCombat && typeof root.DDCombat.computeUpcomingTurnRiskForecast === 'function') {
      try {
        const rf = root.DDCombat.computeUpcomingTurnRiskForecast(c, opts);
        if (rf && rf.riskLevel) combatRisk = String(rf.riskLevel);
      } catch (_) { combatRisk = 'none'; }
    }
    const extra = [
      saveHealthScore != null ? ('save=' + saveHealthScore + '%') : '',
      combatRisk !== 'none' ? ('risk=' + combatRisk) : ''
    ].filter(Boolean).join(' | ');
    const line = `game=chibi-dungeon | W${week} | ${regionId} | party=${partySize}${round ? (' | R' + round + ' T' + torch) : ''}${extra ? (' | ' + extra) : ''}`;
    return { game: 'chibi-dungeon', week, regionId, partySize, round, torch, saveHealthScore, combatRisk, brief: scrubPII(line) };
  }

  const guardApi = {
    ALLOWED_KINDS,
    ALLOWED_CATEGORIES,
    ALLOWED_CONTEXT_KEYS,
    MAX_AUTO_PER_SESSION,
    MAX_MANUAL_PER_WINDOW,
    MANUAL_COOLDOWN_MS,
    AUTO_COOLDOWN_MS,
    MAX_PAYLOAD_BYTES,
    UI_I18N,
    detectIsEnglish,
    getUiStrings,
    scrubPII,
    safeContext,
    sanitizePayload,
    postFeedback,
    checkRateLimit,
    buildDiagnosticReportSummary,
    buildCompactDiagnosticBrief,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = guardApi;
  if (root) { root.DDTelemetryGuard = guardApi; root.DDFeedback = guardApi; }
})(typeof window !== 'undefined' ? window : globalThis);
