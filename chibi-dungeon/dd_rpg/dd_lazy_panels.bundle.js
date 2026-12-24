/* === MODULE: dd_rpg/dd_feedback_reporter.js === */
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

/* === MODULE: dd_rpg/dd_sanctuary_ux.js === */
/* Overload Chibi-Dungeon — M11/W3-2 6 Zero-Flicker Sanctuary Themes, Bilingual Parity & Accessible <=2-Tap Mobile UX
 * External zero-line mount for index.html. Zero backdrop-filter. Zero blocking modals.
 * - 6 Sanctuary Themes applied synchronously via CSS variables (0 flicker, localStorage persisted)
 * - Compact 1-tap theme switcher pill bar (<=2 taps, >=44px touch targets, safe-area thumb-zone)
 * - Full ZH/EN live toggle parity + keyboard focus-visible/Escape/ARIA accessibility
 */
(function (global) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DD_SANCTUARY_UX_LOADED__) return;
  window.__DD_SANCTUARY_UX_LOADED__ = true;

  var THEME_KEY = 'overload_dd_sanctuary_theme_v1';
  var SAVE_KEY = 'overload_dd_rpg_save_v1';

  var SANCTUARY_THEMES = [
    { id: 'crypt',     zh: '暗黑墓穴', en: 'Crypt',     icon: '🕯️', bg: '#0f0c1d', card: '#1a152e', gold: '#facc15', accent: '#a78bfa' },
    { id: 'cathedral', zh: '绯红圣堂', en: 'Cathedral', icon: '🩸', bg: '#190b14', card: '#291220', gold: '#fda4af', accent: '#f43f5e' },
    { id: 'astral',    zh: '星穹秘殿', en: 'Astral',    icon: '✨', bg: '#091124', card: '#111d3a', gold: '#7dd3fc', accent: '#38bdf8' },
    { id: 'weald',     zh: '幽翠密林', en: 'Weald',     icon: '🌿', bg: '#0b1914', card: '#132820', gold: '#86efac', accent: '#22c55e' },
    { id: 'cove',      zh: '深渊海窟', en: 'Cove',      icon: '🌊', bg: '#081822', card: '#102736', gold: '#67e8f9', accent: '#06b6d4' },
    { id: 'sunspire',  zh: '辉金日塔', en: 'Sunspire',  icon: '☀️', bg: '#1b1409', card: '#2b200f', gold: '#fde047', accent: '#f59e0b' }
  ];

  function getSavedThemeId() {
    try {
      var id = localStorage.getItem(THEME_KEY);
      for (var i = 0; i < SANCTUARY_THEMES.length; i++) {
        if (SANCTUARY_THEMES[i].id === id) return id;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return 'crypt';
  }

  function applyTheme(themeId) {
    var chosen = SANCTUARY_THEMES[0];
    for (var i = 0; i < SANCTUARY_THEMES.length; i++) {
      if (SANCTUARY_THEMES[i].id === themeId) {
        chosen = SANCTUARY_THEMES[i];
        break;
      }
    }
    try {
      var root = document.documentElement;
      if (root && root.style) {
        root.setAttribute('data-sanctuary-theme', chosen.id);
        root.style.setProperty('--dd-sanctuary-bg', chosen.bg);
        root.style.setProperty('--dd-sanctuary-card', chosen.card);
        root.style.setProperty('--dd-sanctuary-gold', chosen.gold);
        root.style.setProperty('--dd-sanctuary-accent', chosen.accent);
      }
      localStorage.setItem(THEME_KEY, chosen.id);
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return chosen;
  }

  // Apply synchronously before paint to guarantee 0 flicker
  var currentTheme = applyTheme(getSavedThemeId());

  function isEnglish() {
    try {
      if (typeof localStorage !== 'undefined') {
        var _lsLang = localStorage.getItem('overload_dd_lang') || localStorage.getItem('dd_lang');
        if (_lsLang === 'en') return true;
        if (_lsLang === 'zh') return false;
      }
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en') return true;
      if (global && global.G && typeof global.G.lang === 'string') {
        return global.G.lang === 'en';
      }
      var ids = ['btnLangHamlet', 'btnLangEquip', 'btnLangStage'];
      for (var i = 0; i < ids.length; i++) {
        var btn = document.getElementById(ids[i]);
        if (btn && btn.textContent) {
          if (/(中文|中\s*$)/.test(btn.textContent.trim())) return true;
          if (/EN\s*$/i.test(btn.textContent.trim())) return false;
        }
      }
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed.lang === 'string') return parsed.lang === 'en';
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function injectStyles() {
    if (document.getElementById('ddSanctuaryUxStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddSanctuaryUxStyle';
    style.textContent =
      'html[data-sanctuary-theme]:not([data-sanctuary-theme="crypt"]) body{background-color:var(--dd-sanctuary-bg)!important;}' +
      'html[data-sanctuary-theme]:not([data-sanctuary-theme="crypt"]) .facility-card,' +
      'html[data-sanctuary-theme]:not([data-sanctuary-theme="crypt"]) .q-card{background-color:var(--dd-sanctuary-card)!important;border-color:color-mix(in srgb,var(--dd-sanctuary-accent) 42%,transparent)!important;}' +
      '#ddThemeDock{position:relative;z-index:8896;display:inline-flex;align-items:center;gap:4px;}' +
      '#ddThemeToggle{min-width:40px;min-height:36px;padding:0 11px;border-radius:999px;border:1px solid var(--dd-sanctuary-accent,#a78bfa);' +
      'background:#171327;color:var(--dd-sanctuary-gold,#fde047);font:700 12px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,0.35);white-space:nowrap;}' +
      '#ddThemeTray{display:none;position:static;flex-wrap:wrap;gap:4px;padding:6px;margin-top:4px;border-radius:10px;background:#141024;border:1px solid rgba(255,255,255,0.22);width:100%;box-sizing:border-box;}' +
      '.dd-set-preview-card{margin-top:8px;padding:8px 10px;border-radius:10px;background:rgba(20,15,38,0.86);border:1px solid rgba(253,224,71,0.34);font-size:11.5px;line-height:1.45;color:#e9e2ff;}' +
      '.dd-set-preview-head{display:flex;justify-content:space-between;align-items:center;gap:6px;font-weight:800;color:#fde68a;margin-bottom:4px;}' +
      '.dd-set-tier-row{padding:2px 0;color:#d6cef2;}.dd-set-tier-row.active{color:#86efac;font-weight:700;}.dd-set-tier-row.dim{color:#8f85b0;opacity:0.8;}' +
      '#ddPaperdollSetStrip{margin:8px 0 6px;display:flex;flex-direction:column;gap:6px;}' +
      '#btnStageToolsMore{display:none;}' +
      '@media (max-width:600px){.hamlet-header{padding:5px 8px !important;gap:4px !important;}.hamlet-header .brand-title,.hamlet-header h1,#txtAppTitle{font-size:14px !important;line-height:1.2 !important;}.hamlet-header .res-pill{padding:2px 7px !important;font-size:11px !important;}.hamlet-header .q-btn:not(#btnHamletToolsMenu){min-height:32px !important;padding:4px 8px !important;font-size:11px !important;}.hamlet-footer{padding:6px 8px max(6px,env(safe-area-inset-bottom)) !important;gap:5px !important;}.party-dock{gap:4px !important;}.dock-slot{padding:4px !important;min-height:0 !important;}.recruit-card,.roster-card{padding:8px 10px !important;gap:6px !important;}.stage-topbar{padding:4px 6px !important;gap:4px !important;flex-wrap:wrap !important;}.stage-tools{gap:4px !important;flex-wrap:wrap !important;}.stage-tools .q-btn{min-height:32px !important;padding:4px 7px !important;font-size:11px !important;}#btnStageToolsMore{display:inline-flex !important;align-items:center;justify-content:center;}.stage-tools:not(.dd-tools-expanded) #btnGlossaryStage,.stage-tools:not(.dd-tools-expanded) #btnLangStage,.stage-tools:not(.dd-tools-expanded) #btnDungeonEquip{display:none !important;}}' +
      '#ddThemeTray.open{display:flex;}' +
      '.dd-theme-chip{min-width:44px;min-height:44px;padding:0 10px;border-radius:9px;border:1px solid rgba(255,255,255,0.15);background:#221c38;color:#eee8ff;font:700 11.5px/1 system-ui,sans-serif;cursor:pointer;}' +
      '.dd-theme-chip.active{border-color:#fde047;background:#332854;color:#fde047;}' +
      '#ddThemeToggle:focus-visible,.dd-theme-chip:focus-visible,.dd-supply-preset-btn:focus-visible,.dd-party-btn:focus-visible,.dd-party-save-btn:focus-visible{outline:2px solid #fde047;outline-offset:2px;}' +
      '.dd-supply-preset-bar,.dd-party-preset-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:8px 0;padding:7px 10px;background:rgba(15,12,29,0.75);border:1px solid rgba(167,139,250,0.28);border-radius:10px;box-sizing:border-box;max-width:100%;}' +
      '.dd-supply-preset-btn,.dd-party-btn{min-height:38px;padding:5px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.16);background:rgba(30,24,52,0.9);color:#e2dcf7;font-size:11.5px;font-weight:700;cursor:pointer;transition:transform .12s,border-color .12s;}' +
      '.dd-supply-preset-btn.active,.dd-party-btn.has-data{border-color:var(--gold,#facc15);background:rgba(250,204,21,0.16);color:#fef08a;}' +
      '.dd-supply-preset-hint{font-size:11px;color:#c7bee6;margin-left:4px;}.dd-party-slot-wrap{display:inline-flex;align-items:center;gap:3px;}' +
      '.dd-party-save-btn{min-height:38px;min-width:38px;padding:5px 8px;border-radius:8px;border:1px solid rgba(125,211,252,0.35);background:rgba(14,32,56,0.88);color:#7dd3fc;font-size:11.5px;cursor:pointer;}' +
      '.dd-party-msg{font-size:11px;color:#86efac;margin-left:4px;}' +
      'button:disabled,.q-btn:disabled,.dd-supply-preset-btn:disabled,.dd-party-btn:disabled{opacity:.86;filter:grayscale(.18);cursor:not-allowed;}' +
      '#ddGuildGlobalGuide{margin:0 0 10px;padding:8px 12px;border-radius:10px;background:rgba(46,31,18,0.72);border:1px solid rgba(250,204,21,0.34);color:#fde68a;font-size:12px;line-height:1.5;}' +
      '#ddGuildGlobalGuide summary{cursor:pointer;font-weight:800;list-style:none;}' +
      '#ddGuildGlobalGuide[open] summary{margin-bottom:6px;}' +
      '.guild-evo-card .facility-head{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:8px 10px!important;}' +
      '.guild-evo-card .facility-head>div{flex:1 1 165px!important;min-width:155px!important;word-break:keep-all!important;overflow-wrap:break-word!important;}' +
      '.guild-evo-card .facility-head>button{flex:0 0 auto!important;white-space:nowrap!important;margin-left:auto!important;}' +
      'details.guild-kit-diff{margin-top:4px;padding:4px 8px;border-radius:8px;background:rgba(15,12,30,0.65);border:1px solid rgba(255,255,255,0.08);}' +
      'details.guild-kit-diff summary{outline:none;user-select:none;font-size:10.5px;}' +
      '@media (max-width:768px){.dd-supply-preset-btn,.dd-party-btn,.dd-party-save-btn{min-height:44px;min-width:44px;padding:8px 10px;}}';
    style.textContent += '#guildGrid.guild-wb-host{display:block !important;}' +
      '.guild-hero-strip{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;padding:8px 10px;border-radius:12px;background:rgba(16,12,30,0.88);border:1px solid rgba(139,92,246,0.35);}' +
      '.guild-hero-tab{display:inline-flex;align-items:center;gap:8px;padding:6px 10px;border-radius:10px;background:rgba(32,24,54,0.85);border:1px solid rgba(167,139,250,0.28);color:#e9e3ff;cursor:pointer;transition:border-color .15s,background .15s;text-align:left;}' +
      '.guild-hero-tab:hover{border-color:#fde047;background:rgba(48,36,80,0.95);}' +
      '.guild-hero-tab.active{border-color:#facc15;background:linear-gradient(135deg,rgba(76,48,118,0.95),rgba(42,26,74,0.95));box-shadow:0 0 0 1px rgba(250,204,21,0.45);}' +
      '.guild-hero-tab img{width:34px;height:34px;border-radius:8px;object-fit:contain;background:rgba(10,8,20,0.7);flex-shrink:0;}' +
      '.guild-hero-tab .ght-name{font-size:12.5px;font-weight:800;color:#fff4d6;white-space:nowrap;}' +
      '.guild-hero-tab .ght-meta{font-size:10.5px;color:#b8add9;white-space:nowrap;}' +
      '.guild-wb-main{background:rgba(20,14,36,0.94);border:1px solid rgba(167,139,250,0.4);border-radius:14px;padding:14px 16px;}' +
      '.guild-hero-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding-bottom:12px;border-bottom:1px solid rgba(167,139,250,0.25);}' +
      '.guild-hero-banner img{width:62px;height:62px;border-radius:12px;object-fit:contain;background:rgba(12,8,24,0.85);border:1px solid rgba(250,204,21,0.4);flex-shrink:0;}' +
      '.guild-hero-banner .ghb-info{flex:1;min-width:220px;}' +
      '.guild-hero-banner .ghb-title{font-size:16px;font-weight:900;color:#fde68a;display:flex;align-items:center;gap:8px;flex-wrap:wrap;}' +
      '.guild-hero-banner .ghb-sub{font-size:12px;color:#cfc5ec;margin-top:3px;}' +
      '.guild-hero-banner .ghb-cur{margin-top:6px;padding:6px 10px;border-radius:8px;background:rgba(46,31,78,0.75);border-left:3px solid #facc15;font-size:11.5px;color:#ede9fe;line-height:1.45;}' +
      '.guild-branch-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;margin-top:14px;}' +
      '.guild-branch-card{display:flex;flex-direction:column;gap:8px;padding:12px 13px;border-radius:12px;background:rgba(28,20,48,0.92);border:1px solid rgba(167,139,250,0.28);}' +
      '.guild-branch-card.ready{border-color:rgba(74,222,128,0.65);box-shadow:0 0 12px rgba(74,222,128,0.12);}' +
      '.guild-bc-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;}' +
      '.guild-bc-title{font-size:13.5px;font-weight:900;color:#fff4d6;line-height:1.3;}' +
      '.guild-role-pill{display:inline-block;padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:800;color:#0e0918;margin-left:6px;vertical-align:middle;}' +
      '.guild-mech-loop{font-size:11.5px;color:#fef08a;background:rgba(250,204,21,0.08);border-left:2px solid #facc15;padding:5px 8px;border-radius:6px;line-height:1.4;}' +
      '.guild-status-row{display:flex;gap:5px;flex-wrap:wrap;align-items:center;}' +
      '.guild-st-chip{font-size:10.5px;padding:2px 7px;border-radius:999px;background:rgba(99,102,241,0.22);border:1px solid rgba(165,180,252,0.4);color:#e0e7ff;font-weight:700;}' +
      '.guild-mech-tradeoff{font-size:11px;color:#fca5a5;line-height:1.35;}' +
      '.guild-mech-synergy{font-size:11px;color:#67e8f9;background:rgba(34,211,238,0.08);padding:4px 8px;border-radius:6px;line-height:1.35;}' +
      '.guild-wb-foot{margin-top:10px;font-size:11.5px;color:#a89ec9;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;}' + '@media (max-width:640px){.guild-hero-strip{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:10px;}.guild-branch-grid,.facility-grid{grid-template-columns:1fr !important;}}';
    document.head.appendChild(style);
  }

  var _refreshCallbacks = [];
  function registerRefresh(fn) {
    if (typeof fn === 'function') _refreshCallbacks.push(fn);
  }
  function refreshLanguage() {
    for (var i = 0; i < _refreshCallbacks.length; i++) {
      try { _refreshCallbacks[i](); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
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

  function init() {
    if (global.__ddSanctuaryUxInit) return;
    global.__ddSanctuaryUxInit = true;
    try {
      injectStyles();
      var dock = document.createElement('div');
      dock.id = 'ddThemeDock';

      var toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.id = 'ddThemeToggle';
      toggle.setAttribute('aria-expanded', 'false');

      var tray = document.createElement('div');
      tray.id = 'ddThemeTray';
      tray.setAttribute('role', 'group');

      dock.appendChild(toggle);
      dock.appendChild(tray);
      ensureTopUtilBar().appendChild(dock);

      function renderDock() {
        var en = isEnglish();
        toggle.textContent = currentTheme.icon + ' ' + (en ? 'Theme' : '圣殿');
        toggle.setAttribute('aria-label', en ? 'Switch Sanctuary Theme' : '切换圣殿主题');
        tray.setAttribute('aria-label', en ? 'Sanctuary Themes' : '圣殿主题列表');
        var _dockSig = (en ? 'en' : 'zh') + '|' + currentTheme.id;
        if (tray.getAttribute('data-dock-sig') === _dockSig) return;
        tray.setAttribute('data-dock-sig', _dockSig);
        tray.innerHTML = '';
        for (var i = 0; i < SANCTUARY_THEMES.length; i++) {
          (function (t) {
            var b = document.createElement('button');
            b.type = 'button';
            var isAct = t.id === currentTheme.id;
            b.className = 'dd-theme-chip' + (isAct ? ' active' : '');
            b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
            b.textContent = (isAct ? '✓ ' : '') + t.icon + ' ' + (en ? t.en : t.zh);
            b.onclick = function () {
              currentTheme = applyTheme(t.id);
              tray.classList.remove('open');
              toggle.setAttribute('aria-expanded', 'false');
              renderDock();
            };
            tray.appendChild(b);
          })(SANCTUARY_THEMES[i]);
        }
      }

      toggle.onclick = function () {
        var open = tray.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      };

      document.addEventListener('keydown', function (ev) {
        if (ev && ev.key === 'Escape' && tray.classList.contains('open')) {
          tray.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
          try { toggle.focus(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      });

      document.addEventListener('click', function (ev) {
        var tgt = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet,#btnLangEquip,#btnLangStage') : null;
        if (tgt) setTimeout(refreshLanguage, 30);
      }, true);

      registerRefresh(renderDock);
      renderDock();
      (function initGuildGlobalGuide() {
        var sec = document.getElementById('secGuild');
        var grid = document.getElementById('guildGrid');
        if (!sec || !grid || document.getElementById('ddGuildGlobalGuide')) return;
        var det = document.createElement('details');
        det.id = 'ddGuildGlobalGuide';
        function renderGuide() {
          var en = isEnglish();
          var sig = en ? 'en' : 'zh';
          if (det.getAttribute('data-guide-sig') === sig) return;
          det.setAttribute('data-guide-sig', sig);
          det.innerHTML = en
            ? '<summary>📜 Skill Mastery & 2-Tier Doctrine Evolution Guide (Click to expand)</summary><div>Cast core skills in battle to build mastery. Unlock Tier-1 (5 full-kit branches) and Tier-2 (25 ultimate doctrines + signature passives) right here.</div>'
            : '<summary>📜 冒险者公会 · 技能熟练度与二阶流派进阶说明（点击展开）</summary><div>在战斗中施放核心技能累积熟练度，达成条件后即可解锁 <b>一阶（5分支全套重构）→ 二阶（5×5=25种终极流派+专属被动）</b>。下方各分支默认收起5技明细，点击即可展开核对。</div>';
        }
        renderGuide();
        sec.insertBefore(det, grid);
        registerRefresh(renderGuide);
      })();
      initSupplyPresets();
      initPartyPresets();
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  var SUPPLY_PRESET_KEY = 'overload_dd_supply_preset_v1';
  var SUPPLY_PRESETS = [
    {
      id: 'balanced',
      icon: '⚖️',
      zh: '均衡标准',
      en: 'Balanced',
      hintZh: '全能均衡配给（常规推图）',
      hintEn: 'Balanced standard kit for general runs',
      deltas: {}
    },
    {
      id: 'dark_loot',
      icon: '🌑',
      zh: '暗火高爆',
      en: 'Dark Loot',
      hintZh: '火把-4 · 钥匙+2 · 圣水+2 · 绷带+1（低光高爆高掉率）',
      hintEn: 'Torch-4 · Key+2 · HolyWater+2 · Bandage+1 (high-crit loot rush)',
      deltas: { torch: -4, key: 2, holywater: 2, bandage: 1 }
    },
    {
      id: 'sustain',
      icon: '🛡️',
      zh: '长途续航',
      en: 'Endurance',
      hintZh: '食物+4 · 药草+2 · 绷带+2 · 柴火+1 · 钥匙-1（稳血稳压）',
      hintEn: 'Food+4 · Herbs+2 · Bandage+2 · Firewood+1 · Key-1 (safe sustain)',
      deltas: { food: 4, herbs: 2, bandage: 2, firewood: 1, key: -1 }
    }
  ];

  function getSavedSupplyPresetId() {
    try {
      var id = localStorage.getItem(SUPPLY_PRESET_KEY);
      for (var i = 0; i < SUPPLY_PRESETS.length; i++) {
        if (SUPPLY_PRESETS[i].id === id) return id;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return 'balanced';
  }

  function setSavedSupplyPresetId(id) {
    for (var i = 0; i < SUPPLY_PRESETS.length; i++) {
      if (SUPPLY_PRESETS[i].id === id) {
        try { localStorage.setItem(SUPPLY_PRESET_KEY, id); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        return SUPPLY_PRESETS[i];
      }
    }
    return SUPPLY_PRESETS[0];
  }

  function applySupplyPresetToSupplies(supplies, presetId) {
    if (!supplies || typeof supplies !== 'object') return supplies;
    var preset = SUPPLY_PRESETS[0];
    for (var i = 0; i < SUPPLY_PRESETS.length; i++) {
      if (SUPPLY_PRESETS[i].id === presetId) { preset = SUPPLY_PRESETS[i]; break; }
    }
    var deltas = preset.deltas || {};
    var out = Object.assign({}, supplies);
    var keys = Object.keys(deltas);
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k];
      var baseVal = typeof out[key] === 'number' ? out[key] : 0;
      out[key] = Math.max(0, baseVal + deltas[key]);
    }
    return out;
  }

  function initSupplyPresets() {
    try {
      var sec = document.getElementById('secExpedition');
      if (!sec || document.getElementById('ddSupplyPresetBar')) return;

      var bar = document.createElement('div');
      bar.id = 'ddSupplyPresetBar';
      bar.className = 'dd-supply-preset-bar';
      var currentPresetId = getSavedSupplyPresetId();

      function renderPresetBar() {
        var en = isEnglish();
        var lenSel = document.getElementById('mapLengthSelect');
        var fl = lenSel ? Math.max(1, Math.min(3, parseInt(lenSel.value, 10) || 1)) : 1;
        var base = { torch: 9 * fl, food: 8 * fl, bandage: 3 * fl, antivenom: 3 * fl, holywater: 3 * fl, shovel: 3 * fl, herbs: 3 * fl, key: 2 * fl, firewood: fl };
        var adj = applySupplyPresetToSupplies(base, currentPresetId);
        var activeObj = SUPPLY_PRESETS[0];
        var _preSig = (en ? 'en' : 'zh') + '|' + fl + '|' + currentPresetId;
        if (bar.getAttribute('data-preset-sig') === _preSig) return;
        bar.setAttribute('data-preset-sig', _preSig);
        bar.innerHTML = '';
        var lbl = document.createElement('span');
        lbl.style.cssText = 'font-size:11.5px;font-weight:800;color:#fde047;';
        lbl.textContent = en ? '🎒 Supply Preset:' : '🎒 出征补给预设：';
        bar.appendChild(lbl);

        for (var i = 0; i < SUPPLY_PRESETS.length; i++) {
          (function (pr) {
            var isAct = pr.id === currentPresetId;
            if (isAct) activeObj = pr;
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'dd-supply-preset-btn' + (isAct ? ' active' : '');
            btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
            btn.textContent = (isAct ? '✓ ' : '') + pr.icon + ' ' + (en ? pr.en : pr.zh);
            btn.onclick = function () {
              var _now = Date.now();
              if (Number(bar.getAttribute('data-dd-preset-lock') || 0) > _now) return;
              bar.setAttribute('data-dd-preset-lock', String(_now + 260));
              currentPresetId = pr.id;
              setSavedSupplyPresetId(pr.id);
              if (typeof window.DDApplyProvisionPreset === 'function') { try { window.DDApplyProvisionPreset(pr.id === 'basic' ? 'basic' : 'standard'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
              renderPresetBar();
            };
            bar.appendChild(btn);
          })(SUPPLY_PRESETS[i]);
        }

        var hint = document.createElement('span');
        hint.className = 'dd-supply-preset-hint';
        hint.textContent = en ? activeObj.hintEn : activeObj.hintZh;
        bar.appendChild(hint);

        var sub = document.getElementById('txtExpSub');
        if (sub) {
          sub.textContent = en
            ? (fl + '-Floor (' + activeObj.en + '): Torch×' + adj.torch + ' · Food×' + adj.food + ' · Bandage×' + adj.bandage + ' · HolyWater×' + adj.holywater + ' · Herbs×' + adj.herbs + ' · Key×' + adj.key + ' · Firewood×' + adj.firewood)
            : ('出征按 ' + fl + ' 层【' + activeObj.zh + '】配发：火把×' + adj.torch + ' · 食物×' + adj.food + ' · 绷带×' + adj.bandage + ' · 圣水×' + adj.holywater + ' · 药草×' + adj.herbs + ' · 钥匙×' + adj.key + ' · 柴火×' + adj.firewood);
        }
      }

      var secBar = sec.querySelector('.section-bar');
      if (secBar && secBar.parentNode) {
        secBar.parentNode.insertBefore(bar, secBar.nextSibling);
      } else {
        sec.insertBefore(bar, sec.firstChild);
      }
      var lenSel = document.getElementById('mapLengthSelect');
      if (lenSel && (!lenSel.dataset || !lenSel.dataset.ddPresetBound)) { if (lenSel.dataset) lenSel.dataset.ddPresetBound = '1'; lenSel.addEventListener('change', renderPresetBar); }
      registerRefresh(renderPresetBar);
      renderPresetBar();

    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  var PARTY_PRESET_KEY = 'overload_dd_party_presets_v1';
  var PARTY_SLOT_META = [
    { idx: 0, icon: '⚔️', zh: '编队 1', en: 'Squad 1' },
    { idx: 1, icon: '🛡️', zh: '编队 2', en: 'Squad 2' },
    { idx: 2, icon: '🔥', zh: '编队 3', en: 'Squad 3' }
  ];

  function getPartyPresets() {
    try {
      var raw = localStorage.getItem(PARTY_PRESET_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return [parsed[0] || null, parsed[1] || null, parsed[2] || null];
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return [null, null, null];
  }

  function savePartyPreset(slotIdx, uids, names) {
    if (slotIdx < 0 || slotIdx > 2 || !Array.isArray(uids) || uids.length === 0) return null;
    var list = getPartyPresets();
    list[slotIdx] = {
      uids: uids.slice(0, 4),
      names: Array.isArray(names) ? names.slice(0, 4) : [],
      savedAt: Date.now()
    };
    try { localStorage.setItem(PARTY_PRESET_KEY, JSON.stringify(list)); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return list[slotIdx];
  }

  function resolveValidPartyUids(savedUids, roster, restingUids) {
    if (!Array.isArray(savedUids) || !Array.isArray(roster)) return [];
    var restSet = {};
    if (Array.isArray(restingUids)) {
      for (var r = 0; r < restingUids.length; r++) restSet[restingUids[r]] = true;
    }
    var validMap = {};
    for (var i = 0; i < roster.length; i++) {
      if (roster[i] && roster[i].uid && !restSet[roster[i].uid]) validMap[roster[i].uid] = true;
    }
    var out = [];
    for (var j = 0; j < savedUids.length && out.length < 4; j++) {
      var u = savedUids[j];
      if (validMap[u] && out.indexOf(u) === -1) out.push(u);
    }
    return out;
  }

  function loadPartyPreset(slotIdx, api) {
    var list = getPartyPresets();
    var preset = list[slotIdx];
    if (!preset || !Array.isArray(preset.uids) || !preset.uids.length) return { ok: false, reason: 'empty' };
    var bridge = api || window.__DD_PARTY_API__;
    if (!bridge || typeof bridge.applyPartyUids !== 'function') return { ok: false, reason: 'no_bridge' };
    var valid = resolveValidPartyUids(preset.uids, bridge.getRoster ? bridge.getRoster() : [], bridge.getRestingUids ? bridge.getRestingUids() : []);
    if (!valid.length) return { ok: false, reason: 'no_valid_heroes' };
    bridge.applyPartyUids(valid);
    return { ok: true, uids: valid, dropped: preset.uids.length - valid.length };
  }

  function initPartyPresets() {
    try {
      var rosterGrid = document.getElementById('rosterGrid');
      if (!rosterGrid || document.getElementById('ddPartyPresetBar')) return;

      var bar = document.createElement('div');
      bar.id = 'ddPartyPresetBar';
      bar.className = 'dd-party-preset-bar';
      var statusText = '';

      function renderPartyBar() {
        var en = isEnglish();
        var presets = getPartyPresets();
        var _ptySig = (en ? 'en' : 'zh') + '|' + JSON.stringify(presets) + '|' + statusText;
        if (bar.getAttribute('data-party-sig') === _ptySig) return;
        bar.setAttribute('data-party-sig', _ptySig);
        bar.innerHTML = '';
        var lbl = document.createElement('span');
        lbl.style.cssText = 'font-size:11.5px;font-weight:800;color:#fde047;';
        lbl.textContent = en ? '⚡ Party Presets (1-Tap):' : '⚡ 快捷编队预设（1步切换）：';
        bar.appendChild(lbl);

        for (var i = 0; i < PARTY_SLOT_META.length; i++) {
          (function (meta) {
            var wrap = document.createElement('span');
            wrap.className = 'dd-party-slot-wrap';
            var pr = presets[meta.idx];
            var loadBtn = document.createElement('button');
            loadBtn.type = 'button';
            loadBtn.className = 'dd-party-btn' + (pr ? ' has-data' : '');
            var countLabel = pr
              ? (en ? (' (' + pr.uids.length + ')') : (' (' + pr.uids.length + '人)'))
              : (en ? ' (Empty)' : ' (空)');
            loadBtn.textContent = meta.icon + ' ' + (en ? meta.en : meta.zh) + countLabel;
            loadBtn.title = pr && pr.names && pr.names.length ? pr.names.join(' / ') : (en ? 'Tap to save current squad' : '点击载入或保存当前编队');
            loadBtn.onclick = function () {
              var _now = Date.now();
              if (Number(loadBtn.getAttribute('data-dd-party-lock') || 0) > _now) return;
              loadBtn.setAttribute('data-dd-party-lock', String(_now + 260));
              var bridge = window.__DD_PARTY_API__;
              if (!pr) {
                if (bridge) {
                  var cur = bridge.getPartyUids();
                  var ros = bridge.getRoster();
                  var nms = cur.map(function (u) { var h = ros.find(function (x) { return x && x.uid === u; }); return h ? (h.zh_name || h.name || u) : u; });
                  savePartyPreset(meta.idx, cur, nms);
                  statusText = en ? ('Saved ' + meta.en) : ('已保存 ' + meta.zh);
                  renderPartyBar();
                }
                return;
              }
              var res = loadPartyPreset(meta.idx, bridge);
              statusText = res.ok
                ? (en ? ('Loaded ' + meta.en + ' (' + res.uids.length + ')') : ('已切换 ' + meta.zh + '（' + res.uids.length + '人）'))
                : (en ? 'No available heroes in preset' : '预设中无可用上阵英雄');
              renderPartyBar();
            };

            var saveBtn = document.createElement('button');
            saveBtn.type = 'button';
            saveBtn.className = 'dd-party-save-btn';
            saveBtn.textContent = '💾';
            saveBtn.setAttribute('aria-label', en ? ('Save current party to ' + meta.en) : ('保存当前出征编队至' + meta.zh));
            saveBtn.title = en ? ('Save current party to ' + meta.en) : ('保存当前出征编队至' + meta.zh);
            saveBtn.onclick = function () {
              var bridge = window.__DD_PARTY_API__;
              if (!bridge) return;
              var cur = bridge.getPartyUids();
              if (!cur.length) return;
              var ros = bridge.getRoster();
              var nms = cur.map(function (u) { var h = ros.find(function (x) { return x && x.uid === u; }); return h ? (h.zh_name || h.name || u) : u; });
              savePartyPreset(meta.idx, cur, nms);
              statusText = en ? ('Saved to ' + meta.en) : ('已存入' + meta.zh);
              renderPartyBar();
            };

            wrap.appendChild(loadBtn);
            wrap.appendChild(saveBtn);
            bar.appendChild(wrap);
          })(PARTY_SLOT_META[i]);
        }

        if (statusText) {
          var msg = document.createElement('span');
          msg.className = 'dd-party-msg';
          msg.setAttribute('role', 'status');
          msg.setAttribute('aria-live', 'polite');
          msg.textContent = statusText;
          bar.appendChild(msg);
        }
      }

      rosterGrid.parentNode.insertBefore(bar, rosterGrid);
      registerRefresh(renderPartyBar);
      renderPartyBar();
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  
  var _selectedGuildHeroUid = null;
  var _lastGuildCtx = null;
  var _guildRefreshBound = false;
  var _STATUS_CHIP_MAP = {
    vulnerable: '🎯 易伤 +25%承伤',
    thorns:     '🌵 荆棘 25%反伤',
    blind:      '🙈 致盲 -25精准',
    grievous:   '💔 重伤 -45%受疗',
    haste:      '⚡ 迅捷 +4速度',
    slow:       '🐌 缓速 -3速度',
    block:      '🛡️ 格挡 -45%伤'
  };
  var _STATUS_CHIP_MAP_EN = {
    vulnerable: '🎯 Vulnerable +25% Taken',
    thorns:     '🌵 Thorns 25% Reflect',
    blind:      '🙈 Blind -25 ACC',
    grievous:   '💔 Grievous -45% Heal',
    haste:      '⚡ Haste +4 SPD',
    slow:       '🐌 Slow -3 SPD',
    block:      '🛡️ Block -45% DMG'
  };

  function renderGuildWorkbench(grid, G, helpers) {
    if (!grid || !G || !Array.isArray(G.roster) || !G.roster.length) return false;
    _lastGuildCtx = { grid: grid, G: G, helpers: helpers };
    if (!_guildRefreshBound) {
      _guildRefreshBound = true;
      registerRefresh(function () {
        if (_lastGuildCtx && _lastGuildCtx.grid && _lastGuildCtx.grid.isConnected !== false) {
          if (_lastGuildCtx.helpers && typeof _lastGuildCtx.helpers.onReselect === 'function') {
            _lastGuildCtx.helpers.onReselect();
          } else {
            renderGuildWorkbench(_lastGuildCtx.grid, _lastGuildCtx.G, _lastGuildCtx.helpers);
          }
        }
      });
    }
    grid.classList.add('guild-wb-host');
    var en = isEnglish();
    var chipMap = en ? _STATUS_CHIP_MAP_EN : _STATUS_CHIP_MAP;
    var esc = (helpers && helpers.escapeHtml) || function (s) { return String(s || ''); };
    var ensureRpg = (helpers && helpers.ensureHeroRpgFields) || function () {};
    var getTitle = (helpers && helpers.getResolveTitle) || function (lv) { return 'Lv.' + (lv || 1); };
    var guildLv = (G.facilities && G.facilities.guild) || 1;
    var guildDisc = Math.max(0.5, 1 - (guildLv - 1) * 0.10);
    var partyList = (Array.isArray(G.partyUids) && G.partyUids.length)
      ? G.partyUids
      : (Array.isArray(G.party) && G.party.length ? G.party : []);
    var partySet = {};
    for (var pi = 0; pi < partyList.length; pi++) {
      if (partyList[pi]) partySet[partyList[pi]] = true;
    }

    var selected = G.roster.find(function (x) { return x && x.uid === _selectedGuildHeroUid; });
    if (!selected) {
      var partyFirst = partyList.length ? G.roster.find(function (x) { return x && x.uid === partyList[0]; }) : null;
      selected = partyFirst || G.roster[0];
      _selectedGuildHeroUid = selected ? selected.uid : null;
    }

    var stripHtml = '<div class="guild-hero-strip">' + G.roster.map(function (h) {
      ensureRpg(h);
      var evoKit = (global.DDSkillEvolution && global.DDSkillEvolution.resolveHeroKit) ? global.DDSkillEvolution.resolveHeroKit(h) : null;
      var st = evoKit ? evoKit.stage : 0;
      var stTag = en
        ? (st === 2 ? '👑S2' : (st === 1 ? '🌟S1' : '⚔️Base'))
        : (st === 2 ? '👑二阶' : (st === 1 ? '🌟一阶' : '⚔️基础'));
      var hEvos = (global.DDSkillEvolution && global.DDSkillEvolution.getAvailableEvolutions) ? global.DDSkillEvolution.getAvailableEvolutions(h, guildLv) : [];
      var hasReady = hEvos.some(function (ev) { return ev.nextStage > 0 && ev.ready && G.gold >= ev.cost.gold && (G.heirlooms || 0) >= ev.cost.heirlooms; });
      var isAct = selected && h.uid === selected.uid;
      var inParty = !!partySet[h.uid];
      var readyBadge = hasReady ? (' <span style="color:#4ade80;font-size:10px;">' + (en ? '●Ready' : '●可进阶') + '</span>') : '';
      var partyBadge = inParty ? (' <span style="color:#38bdf8;font-size:10px;">' + (en ? '🛡️Party' : '🛡️出战') + '</span>') : '';
      return '<button type="button" class="guild-hero-tab' + (isAct ? ' active' : '') + '" data-guild-select="' + esc(h.uid) + '">' +
        '<img src="' + esc(h.sprite) + '" alt="' + esc((en ? (h.en_name || h.zh_name) : h.zh_name)) + '">' +
        '<div><div class="ght-name">' + esc((en ? (h.en_name || h.zh_name) : h.zh_name)) + partyBadge + readyBadge + '</div><div class="ght-meta">' + stTag + ' · Lv.' + (h.skillLv || 1) + '</div></div>' +
      '</button>';
    }).join('') + '</div>';

    var h = selected;
    ensureRpg(h);
    var cost = Math.round((150 + ((h.skillLv || 1) - 1) * 90) * guildDisc);
    var maxed = (h.skillLv || 1) >= guildLv;
    var evoKit = (global.DDSkillEvolution && global.DDSkillEvolution.resolveHeroKit) ? global.DDSkillEvolution.resolveHeroKit(h) : null;
    var evos = (global.DDSkillEvolution && global.DDSkillEvolution.getAvailableEvolutions) ? global.DDSkillEvolution.getAvailableEvolutions(h, guildLv) : [];
    var stage = evoKit ? evoKit.stage : 0;
    var spec = evoKit ? evoKit.spec : null;
    var passive = evoKit ? evoKit.passive : null;
    var nextStageLabel = en
      ? (stage === 0 ? 'Stage 1 Doctrine (5 Distinct Branches)' : (stage === 1 ? 'Stage 2 Mastery (Doctrine Synergy)' : 'Stage 2 Mastery Complete'))
      : (stage === 0 ? '一阶流派进阶（5大独立分支）' : (stage === 1 ? '二阶终极蜕变（流派联动觉醒）' : '已达二阶终极流派'));

    var stagePillTxt = en
      ? (stage === 2 ? '👑 Stage 2 Master' : (stage === 1 ? '🌟 Stage 1 Spec' : '⚔️ Base Form'))
      : (stage === 2 ? '👑 二阶大师' : (stage === 1 ? '🌟 一阶流派' : '⚔️ 基础形态'));
    var subStatsTxt = en
      ? (esc(getTitle(h.level)) + ' · Skill Tier Lv.' + (h.skillLv || 1) + '/5 · DMG +' + (((h.skillLv || 1) - 1) * 10) + '% · ACC +' + (((h.skillLv || 1) - 1) * 3))
      : (esc(getTitle(h.level)) + ' · 技能阶位 Lv.' + (h.skillLv || 1) + '/5 · 伤害+' + (((h.skillLv || 1) - 1) * 10) + '% · 精准+' + (((h.skillLv || 1) - 1) * 3));
    var curSpecHtml = spec
      ? (en
          ? '<div class="ghb-cur"><b>Active Spec: [' + esc(spec.en || spec.tagEn || spec.zh) + ']</b> · Passive "' + esc(passive ? (passive.en || passive.zh) : '') + '": ' + esc(passive ? (passive.descEn || passive.desc) : '') + '</div>'
          : '<div class="ghb-cur"><b>当前流派：【' + esc(spec.zh) + '】</b> · 被动「' + esc(passive ? passive.zh : '') + '」：' + esc(passive ? passive.desc : '') + '</div>')
      : '';
    var upBtnTxt = en
      ? ((h.skillLv || 1) >= 5 ? '✅ Max Tier' : (maxed ? '🔒 Req. Guild Lv.' + ((h.skillLv || 1) + 1) : '⬆️ Upgrade Skill Tier (' + cost + '🪙)'))
      : ((h.skillLv || 1) >= 5 ? '✅ 阶位已满' : (maxed ? '🔒 需公会 Lv.' + ((h.skillLv || 1) + 1) : '⬆️ 升级技能阶位 (' + cost + '🪙)'));

    var bannerHtml = '<div class="guild-hero-banner">' +
      '<img src="' + esc(h.sprite) + '" alt="' + esc(en ? (h.en_name || (en ? (h.en_name || h.zh_name) : h.zh_name)) : (en ? (h.en_name || h.zh_name) : h.zh_name)) + '">' +
      '<div class="ghb-info">' +
        '<div class="ghb-title"><span>' + esc(en ? (h.en_name || (en ? (h.en_name || h.zh_name) : h.zh_name)) : (en ? (h.en_name || h.zh_name) : h.zh_name)) + '</span>' +
        '<span class="guild-role-pill" style="background:' + (stage === 2 ? '#facc15' : (stage === 1 ? '#38bdf8' : '#cbd5e1')) + ';">' + stagePillTxt + '</span></div>' +
        '<div class="ghb-sub">' + subStatsTxt + '</div>' +
        curSpecHtml +
      '</div>' +
      '<button class="q-btn q-btn-gold" style="padding:7px 13px;font-size:12px;white-space:nowrap;" data-guild-up="' + esc(h.uid) + '"' + ((maxed || G.gold < cost) ? ' disabled' : '') + '>' +
        upBtnTxt +
      '</button>' +
    '</div>';

    var cardsHtml = '';
    if (stage === 2 && evos.length && evos[0].previewSpec) {
      var mSpec = evos[0].previewSpec;
      var mHook = mSpec.branchHook || null;
      var mRoleTxt = mHook ? (en ? (mHook.roleTagEn || mHook.roleTag) : mHook.roleTag) : '';
      var mRole = mHook ? '<span class="guild-role-pill" style="background:' + esc(mHook.roleColor || '#facc15') + ';">' + esc(mRoleTxt) + '</span>' : '';
      var mStArr = mHook ? (en && Array.isArray(mHook.tacticalStatusesEn) && mHook.tacticalStatusesEn.length ? mHook.tacticalStatusesEn : mHook.tacticalStatuses) : [];
      var mChips = (Array.isArray(mStArr) && mStArr.length)
        ? '<div class="guild-status-row">' + mStArr.map(function (stKey) { return '<span class="guild-st-chip">' + esc(chipMap[stKey] || stKey) + '</span>'; }).join('') + '</div>'
        : '';
      var mLoopTxt = mHook ? (en ? (mHook.loopShortEn || mHook.loopShort) : mHook.loopShort) : '';
      var mTradeTxt = mHook ? (en ? (mHook.tradeoffShortEn || mHook.tradeoffShort) : mHook.tradeoffShort) : '';
      var mLoop = mLoopTxt ? '<div class="guild-mech-loop">' + esc(mLoopTxt) + '</div>' : '';
      var mSyn = mHook && mHook.s2Synergy ? '<div class="guild-mech-synergy">✨ ' + esc(mHook.s2Synergy) + '</div>' : '';
      var mTrade = mTradeTxt ? '<div class="guild-mech-tradeoff">⚠️ ' + esc(mTradeTxt) + '</div>' : '';
      var mKitSum = evos[0].kitPreview ? (en ? (evos[0].kitPreview.summaryEn || 'Stage 2 Full 5-Skill Overhaul') : (evos[0].kitPreview.summaryText || '二阶完全体5技重构总览')) : '';
      var mKit = (evos[0].kitPreview && evos[0].kitPreview.items && evos[0].kitPreview.items.length)
        ? '<details class="guild-kit-diff" open><summary style="color:#fde68a;font-weight:800;cursor:pointer;">👑 ' + esc(mKitSum) + '</summary>' +
          evos[0].kitPreview.items.filter(function (it) { return it.changes && it.changes.length; }).slice(0, 5).map(function (it) {
            var _skIco = (global.DDSkillIcons && typeof global.DDSkillIcons.renderSkillIcon === 'function' && (it.skillId || it.id))
              ? global.DDSkillIcons.renderSkillIcon(it.skillId || it.id, h, '', 18)
              : '• ';
            return '<div class="guild-kit-diff-item"><span style="color:#a5f3fc;display:inline-flex;align-items:center;gap:4px;">' + _skIco + esc(en ? (it.baseNameEn || it.baseName) : it.baseName) + '</span><span>→ ' + esc(it.changes.join(' · ')) + '</span></div>';
          }).join('') + '</details>'
        : '';
      cardsHtml = '<div class="guild-branch-card ready" style="border-color:rgba(250,204,21,0.55);">' +
        '<div class="guild-bc-head"><div class="guild-bc-title">👑 ' + esc(en ? (mSpec.en || mSpec.zh) : mSpec.zh) + mRole + '</div><span class="guild-role-pill" style="background:#facc15;color:#140e24;">' + (en ? '✅ Stage 2 Mastered' : '✅ 已达二阶完全体') + '</span></div>' +
        mLoop + mChips + mSyn + mTrade + mKit + '</div>';
    } else cardsHtml = '<div class="guild-branch-grid">' + evos.map(function (ev) {
      var pSpec = ev.previewSpec;
      var hook = pSpec && pSpec.branchHook ? pSpec.branchHook : null;
      var cGold = ev.cost.gold, cHl = ev.cost.heirlooms;
      var canAfford = G.gold >= cGold && (G.heirlooms || 0) >= cHl;
      var canLearn = ev.nextStage > 0 && ev.ready && canAfford;
      var btnTxt = en ? '✅ Mastered' : '✅ 已终极进阶';
      if (ev.nextStage > 0) {
        if (!ev.guildOk) btnTxt = (en ? '🔒 Req. Guild Lv.' : '🔒 需公会 Lv.') + ev.cost.guildLv;
        else if (ev.uses < ev.reqUses) btnTxt = (en ? 'Casts ' : '施放 ') + ev.uses + '/' + ev.reqUses;
        else btnTxt = (en ? ('✨ Unlock S' + ev.nextStage) : ('✨ 习得' + (ev.nextStage === 1 ? '一阶' : '二阶'))) + ' (' + cGold + '🪙+' + cHl + '🏺)';
      }
      var roleTagTxt = hook ? (en ? (hook.roleTagEn || hook.roleTag) : hook.roleTag) : '';
      var rolePill = hook ? '<span class="guild-role-pill" style="background:' + esc(hook.roleColor || '#fde047') + ';">' + esc(roleTagTxt) + '</span>' : '';
      var stArr = hook ? (en && Array.isArray(hook.tacticalStatusesEn) && hook.tacticalStatusesEn.length ? hook.tacticalStatusesEn : hook.tacticalStatuses) : [];
      var statusChips = (Array.isArray(stArr) && stArr.length)
        ? '<div class="guild-status-row">' + stArr.map(function (stKey) {
            return '<span class="guild-st-chip">' + esc(chipMap[stKey] || stKey) + '</span>';
          }).join('') + '</div>'
        : '';
      var buildCard = (ev.nextStage > 0 && global.DDSkillEvolution && typeof global.DDSkillEvolution.getDoctrineBuildCard === 'function')
        ? global.DDSkillEvolution.getDoctrineBuildCard(
            h.id || h.heroId || '',
            ev.nextStage === 1 ? ev.idx : (h.evoStage1Idx != null ? h.evoStage1Idx : 0),
            ev.nextStage === 2 ? ev.idx : null,
            { forceEn: en }
          )
        : null;
      var buildTipHtml = (buildCard && buildCard.ok && buildCard.summaryText)
        ? '<div class="guild-build-tip" style="font-size:11px;color:#cbd5e1;margin:3px 0 4px;line-height:1.4;">' + esc(buildCard.summaryText) + '</div>'
        : '';
      var loopTxt = hook ? (en ? (hook.loopShortEn || hook.loopShort) : hook.loopShort) : '';
      var tradeTxt = hook ? (en ? (hook.tradeoffShortEn || hook.tradeoffShort) : hook.tradeoffShort) : '';
      var loopHtml = loopTxt ? '<div class="guild-mech-loop">' + esc(loopTxt) + '</div>' : '';
      var synHtml = hook && hook.s2Synergy ? '<div class="guild-mech-synergy">✨ ' + esc(hook.s2Synergy) + '</div>' : '';
      var tradeHtml = tradeTxt ? '<div class="guild-mech-tradeoff">⚠️ ' + esc(tradeTxt) + '</div>' : '';
      var diffClosed = en ? ' (Click to expand 5-skill diff)' : '（点击展开5技重构明细）';
      var diffOpen = en ? ' (Click to collapse)' : '（点击收起）';
      var diffHtml = (ev.nextStage > 0 && ev.kitPreview && ev.kitPreview.items && ev.kitPreview.items.length)
        ? '<details class="guild-kit-diff"><summary style="color:#fde68a;font-weight:800;cursor:pointer;">🔄 ' + esc(en ? (ev.kitPreview.summaryEn || ev.kitPreview.summaryText) : ev.kitPreview.summaryText) + '<span class="gk-hint-closed">' + diffClosed + '</span><span class="gk-hint-open">' + diffOpen + '</span></summary>' +
          ev.kitPreview.items.filter(function (it) { return it.changes && it.changes.length; }).slice(0, 5).map(function (it) {
            var _skIco = (global.DDSkillIcons && typeof global.DDSkillIcons.renderSkillIcon === 'function' && (it.skillId || it.id))
              ? global.DDSkillIcons.renderSkillIcon(it.skillId || it.id, h, '', 18)
              : '• ';
            return '<div class="guild-kit-diff-item"><span style="color:#a5f3fc;display:inline-flex;align-items:center;gap:4px;">' + _skIco + esc(en ? (it.baseNameEn || it.baseName) : it.baseName) + '</span><span>→ ' + esc(it.changes.join(' · ')) + '</span></div>';
          }).join('') + '</details>'
        : '';

      return '<div class="guild-branch-card' + (canLearn ? ' ready' : '') + '">' +
        '<div class="guild-bc-head">' +
          '<div><div class="guild-bc-title">' + esc(ev.nextStage > 0 && pSpec ? (en ? (pSpec.en || pSpec.zh) : pSpec.zh) : ev.skillName) + rolePill + '</div>' +
          '<div style="font-size:11px;color:#93c5fd;margin-top:2px;display:inline-flex;align-items:center;gap:4px;">' + ((global.DDSkillIcons && typeof global.DDSkillIcons.renderSkillIcon === 'function' && h.skills && h.skills[ev.idx] && h.skills[ev.idx].id) ? global.DDSkillIcons.renderSkillIcon(h.skills[ev.idx].id, h, '', 16) : '') + (en ? 'Trigger Skill: ' : '触发技：') + esc(en && h.skills && h.skills[ev.idx] && h.skills[ev.idx].en_name ? h.skills[ev.idx].en_name : ev.skillName) + ' (' + ev.uses + '/' + ev.reqUses + ')</div></div>' +
          '<button class="q-btn ' + (canLearn ? 'q-btn-mint' : '') + '" style="min-height:44px;padding:6px 12px;font-size:12px;white-space:nowrap;" data-guild-evo="' + esc(h.uid) + ':' + ev.idx + ':' + ev.nextStage + '"' + (canLearn ? '' : ' disabled') + '>' + btnTxt + '</button>' +
        '</div>' +
        buildTipHtml + loopHtml + statusChips + synHtml + tradeHtml +
        '<div class="pd-sk-bar"><i style="width:' + ev.pct + '%"></i></div>' +
        diffHtml +
      '</div>';
    }).join('') + '</div>';

    var footHtml = en
      ? '<div class="guild-wb-foot"><span>Current Tier: ' + nextStageLabel + '</span><span>Heirlooms ' + (G.heirlooms || 0) + '🏺 · Guild Lv.' + guildLv + '/5</span></div>'
      : '<div class="guild-wb-foot"><span>当前阶段：' + nextStageLabel + '</span><span>传家宝 ' + (G.heirlooms || 0) + '🏺 · 公会 Lv.' + guildLv + '/5</span></div>';
    var evoRec = (global.DDSkillEvolution && typeof global.DDSkillEvolution.recommendNextEvolutionTarget === 'function')
      ? global.DDSkillEvolution.recommendNextEvolutionTarget(h, guildLv)
      : null;
    var evoRecHtml = (evoRec && evoRec.summaryZh)
      ? '<div id="guildEvoNextHint" style="margin:0 0 8px 0;padding:6px 10px;border-radius:8px;background:rgba(30,24,52,0.85);border:1px solid ' + (evoRec.ready ? '#4ade80' : 'rgba(250,204,21,0.35)') + ';font-size:11.5px;color:' + (evoRec.ready ? '#86efac' : '#fde68a') + ';font-weight:700;">' + esc(en ? (evoRec.summaryEn || evoRec.summaryZh) : evoRec.summaryZh) + '</div>'
      : '';
    var evoMatrixHtml = (global.DDMechUiBridge && typeof global.DDMechUiBridge.renderHeroEvoMatrixPanelHtml === 'function')
      ? ('<div class="dd-guild-evo-matrix-section" style="margin:8px 0;">' +
           '<div style="font-size:12px;font-weight:800;color:#fde68a;margin-bottom:4px;">' + (en ? '⚡ Hero Mechanic Evolution Matrix (Select Active Branch)' : '⚡ 英雄机制进化矩阵（二选一非数值规则改写）') + '</div>' +
           global.DDMechUiBridge.renderHeroEvoMatrixPanelHtml(h) +
         '</div>')
      : '';
    grid.innerHTML = stripHtml + '<div class="guild-wb-main">' + bannerHtml + evoRecHtml + evoMatrixHtml + cardsHtml + footHtml + '</div>';
    if (helpers && typeof helpers.onSelectEvoBranch === 'function') {
      grid.querySelectorAll('[data-evo-branch]').forEach(function (eb) {
        eb.onclick = function () { helpers.onSelectEvoBranch(eb.getAttribute('data-evo-branch')); };
      });
    }

    grid.querySelectorAll('[data-guild-select]').forEach(function (btn) {
      btn.onclick = function () {
        _selectedGuildHeroUid = btn.getAttribute('data-guild-select');
        if (helpers && typeof helpers.onReselect === 'function') helpers.onReselect();
      };
    });
    return true;
  }

  function getSelectedGuildHeroUid() {
    return _selectedGuildHeroUid;
  }


  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function parseSetTiers(s) {
    if (!s) return [];
    var raw = String(s.desc || '').trim();
    if (!raw) return [];
    var segs = raw.split(/[·|；;]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var out = [];
    for (var i = 0; i < segs.length; i++) {
      var m = segs[i].match(/^(\d+)\s*件[：:]?\s*(.*)$/);
      if (m) out.push({ count: parseInt(m[1], 10), text: segs[i] });
      else out.push({ count: i === 0 ? 2 : (i === 1 ? 4 : 6), text: segs[i] });
    }
    return out;
  }

  function formatSetPreviewHtml(setId, equippedCount) {
    var db = (typeof window !== 'undefined' && window.DD_SET_BY_ID) ? window.DD_SET_BY_ID : null;
    if (!db || !setId || setId === 'auto' || !db[setId]) return '';
    var s = db[setId];
    var tiers = parseSetTiers(s);
    var cnt = typeof equippedCount === 'number' ? equippedCount : -1;
    var maxTier = tiers.length ? tiers[tiers.length - 1].count : 2;
    var rows = tiers.map(function (t) {
      var cls = cnt >= 0 ? (cnt >= t.count ? 'active' : 'dim') : '';
      var mark = cnt >= 0 ? (cnt >= t.count ? '✓ ' : '○ ') : '★ ';
      var rowTxt = (global.DDM5TooltipHighlightPolish && typeof global.DDM5TooltipHighlightPolish.highlightKeywordsHtml === 'function')
        ? global.DDM5TooltipHighlightPolish.highlightKeywordsHtml(t.text)
        : escHtml(t.text);
      return '<div class="dd-set-tier-row ' + cls + '">' + mark + rowTxt + '</div>';
    }).join('');
    var badge = cnt >= 0 ? ('<span>' + cnt + '/' + maxTier + '</span>') : (s.regionZh ? ('<span>' + escHtml(s.regionZh) + '</span>') : '');
    var r11SetHtml = (global.DDM5TooltipHighlightPolish)
      ? (s.heroId && typeof global.DDM5TooltipHighlightPolish.renderConciseRelicSummaryHtml === 'function'
          ? global.DDM5TooltipHighlightPolish.renderConciseRelicSummaryHtml(s)
          : (typeof global.DDM5TooltipHighlightPolish.renderConciseSetSummaryHtml === 'function'
              ? global.DDM5TooltipHighlightPolish.renderConciseSetSummaryHtml(s)
              : ''))
      : '';
    return '<div class="dd-set-preview-card" data-set-id="' + escHtml(s.id) + '">' +
      '<div class="dd-set-preview-head"><span>🛡️ ' + escHtml(s.zh || s.id) + '</span>' + badge + '</div>' +
      (rows || r11SetHtml || ('<div class="dd-set-tier-row">' + escHtml(s.desc || '') + '</div>')) +
      ((global.DDMechUiBridge && typeof global.DDMechUiBridge.renderSetOrRelicMechHtml === 'function')
        ? global.DDMechUiBridge.renderSetOrRelicMechHtml(s.id, cnt >= 0 ? cnt : null)
        : '') +
      '</div>';
  }

  function renderSetPreviewCard(setId, hostEl, equippedCount) {
    if (!hostEl) return false;
    var html = formatSetPreviewHtml(setId, equippedCount);
    hostEl.innerHTML = html;
    hostEl.style.display = html ? 'block' : 'none';
    return !!html;
  }

  function syncBlacksmithSetPreviews() {
    var pairs = [
      ['bsCraftSetSelect', 'ddBsCraftSetPreview'],
      ['bsInfuseSetSelect', 'ddBsInfuseSetPreview']
    ];
    for (var i = 0; i < pairs.length; i++) {
      var sel = document.getElementById(pairs[i][0]);
      if (!sel || !sel.parentNode) continue;
      var box = document.getElementById(pairs[i][1]);
      if (!box) {
        box = document.createElement('div');
        box.id = pairs[i][1];
        sel.parentNode.insertBefore(box, sel.nextSibling);
      }
      renderSetPreviewCard(sel.value, box);
    }
  }

  function syncPaperdollSetProgress() {
    var eqView = document.getElementById('equipScreenView');
    if (!eqView || eqView.classList.contains('hidden')) return;
    var anchor = document.getElementById('pdHeroResGrid');
    if (!anchor || !anchor.parentNode) return;
    var strip = document.getElementById('ddPaperdollSetStrip');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'ddPaperdollSetStrip';
      anchor.parentNode.insertBefore(strip, anchor.nextSibling);
    }
    var counts = {};
    var badges = eqView.querySelectorAll('#pdLeftSlots [data-set-id], #pdRightSlots [data-set-id]');
    for (var i = 0; i < badges.length; i++) {
      var sid = badges[i].getAttribute('data-set-id');
      if (typeof sid === 'string' && sid && window.DD_SET_BY_ID && Object.prototype.hasOwnProperty.call(window.DD_SET_BY_ID, sid) && window.DD_SET_BY_ID[sid]) {
        counts[sid] = (counts[sid] || 0) + 1;
      }
    }
    var sids = Object.keys(counts);
    if (!sids.length) { strip.innerHTML = ''; strip.style.display = 'none'; return; }
    strip.style.display = 'flex';
    strip.innerHTML = sids.map(function (sid) {
      return formatSetPreviewHtml(sid, counts[sid]);
    }).join('');
  }

  function mountStageToolsMoreButton() {
    var tools = document.querySelector('#dungeonView .stage-tools');
    if (!tools || document.getElementById('btnStageToolsMore')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnStageToolsMore';
    btn.className = 'q-btn q-btn-dark';
    btn.textContent = '⋯';
    var _moreLbl = isEnglish() ? 'More Dungeon Tools' : '更多地牢工具';
    btn.title = _moreLbl;
    btn.setAttribute('aria-label', _moreLbl);
    btn.setAttribute('aria-expanded', 'false');
    btn.onclick = function () {
      var open = tools.classList.toggle('dd-tools-expanded');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.innerHTML = open ? '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>' : '...';
    };
    var retreat = document.getElementById('btnRetreatHamlet');
    if (retreat && retreat.parentNode === tools) tools.insertBefore(btn, retreat);
    else tools.appendChild(btn);
  }


  /* ==================== C9-RX: 48 Elemental Reactions Codex & Multi-Element Rules Card ==================== */
  var _rxCodexState = { tab: 'glossary', tier: 'all', anchor: 'all', elements: [], query: '' };

  var RX_ELEM_EN = {
    burn: 'Burn',
    shock: 'Shock',
    freeze: 'Freeze',
    sunder: 'Sunder',
    poison: 'Poison',
    bleed: 'Bleed',
    void: 'Void',
    curse: 'Curse'
  };

  function _escRx(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectRxCodexStyles() {
    if (typeof document === 'undefined' || document.getElementById('ddRxCodexStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddRxCodexStyles';
    st.textContent = [
      '.dd-glossary-tabs{display:flex;gap:8px;padding:8px 14px 0;border-bottom:1px solid rgba(198,162,92,0.22);background:rgba(16,13,18,0.85);flex-wrap:wrap;}',
      '.dd-glossary-tab{border:1px solid rgba(198,162,92,0.34);border-bottom:none;border-radius:8px 8px 0 0;background:rgba(30,24,34,0.88);color:#c7b99e;padding:6px 12px;font-size:12.5px;font-weight:700;cursor:pointer;transition:background .15s,color .15s;}',
      '.dd-glossary-tab.active{background:linear-gradient(180deg,rgba(198,162,92,0.26),rgba(42,32,22,0.94));color:#fff2cc;border-color:#e5b963;}',
      '.dd-rx-panel{padding:12px 14px 16px;overflow-y:auto;max-height:72vh;display:none;flex-direction:column;gap:10px;}',
      '.dd-rx-panel.active{display:flex;}',
      '.dd-rx-rules-card{border:1px solid rgba(229,185,99,0.42);border-radius:10px;background:linear-gradient(135deg,rgba(36,27,40,0.94),rgba(20,16,24,0.96));padding:10px 12px;color:#eee3cf;font-size:12px;line-height:1.55;}',
      '.dd-rx-rules-title{font-size:13px;font-weight:800;color:#f6d483;margin-bottom:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.dd-rx-rules-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:6px 12px;}',
      '.dd-rx-rule-item{background:rgba(0,0,0,0.26);border-left:3px solid #e5b963;padding:5px 8px;border-radius:4px;}',
      '.dd-rx-filter-bar{display:flex;flex-direction:column;gap:8px;padding:8px 10px;border-radius:8px;background:rgba(18,15,22,0.84);border:1px solid rgba(255,255,255,0.09);}',
      '.dd-rx-tier-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.dd-rx-tier-group{display:flex;gap:6px;flex-wrap:wrap;}',
      '.dd-rx-elem-row{display:flex;gap:6px;flex-wrap:wrap;}',
      '.dd-rx-pill{border:1px solid rgba(255,255,255,0.16);border-radius:999px;background:rgba(32,28,40,0.9);color:#d7ccb8;padding:4px 9px;font-size:11.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:4px;}',
      '.dd-rx-pill.active{border-color:#f6d483;background:rgba(229,185,99,0.24);color:#fff7dc;}',
      '.dd-rx-count{font-size:12px;font-weight:800;color:#f6d483;}',
      '.dd-rx-grid{display:grid;grid-template-columns:1fr;gap:8px;}',
      '@media(min-width:680px){.dd-rx-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}',
      '.dd-rx-card{border:1px solid rgba(255,255,255,0.12);border-left:4px solid var(--rx-col,#f59e0b);border-radius:8px;background:rgba(24,20,30,0.92);padding:8px 10px;display:flex;flex-direction:column;gap:5px;}',
      '.dd-rx-card-head{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;}',
      '.dd-rx-disc-tag{font-size:10px;padding:1px 5px;border-radius:999px;background:rgba(148,163,184,0.16);color:#94a3b8;font-weight:700;margin-left:4px;}',
      '.dd-rx-disc-tag.ok{background:rgba(34,197,94,0.2);color:#86efac;border:1px solid rgba(74,222,128,0.45);}',
      '.dd-rx-name{font-size:13px;font-weight:800;color:#fff6df;}',
      '.dd-rx-tier-badge{font-size:10.5px;font-weight:800;padding:2px 6px;border-radius:999px;background:rgba(255,255,255,0.1);color:#fde68a;}',
      '.dd-rx-tier-badge.triple{background:rgba(168,85,247,0.28);color:#f3d5ff;border:1px solid rgba(192,132,252,0.45);}',
      '.dd-rx-formula{display:flex;align-items:center;gap:4px;flex-wrap:wrap;font-size:11px;}',
      '.dd-rx-echip{padding:2px 6px;border-radius:5px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);color:#f4ead5;font-weight:700;}',
      '.dd-rx-desc{font-size:11.5px;color:#cfc4b2;line-height:1.45;}',
      '.dd-rx-meta{font-size:10.5px;color:#9ea3b8;display:flex;gap:8px;flex-wrap:wrap;}'
    ].join('');
    document.head.appendChild(st);
  }

  function filterReactions(opts) {
    var list = (global && Array.isArray(global.DD_REACTIONS)) ? global.DD_REACTIONS : [];
    var o = opts || {};
    var tier = o.tier || 'all';
    var elems = Array.isArray(o.elements) ? o.elements.filter(Boolean) : [];
    var q = String(o.query || '').trim().toLowerCase();
    var elemMap = (global && global.DD_ELEMENTS) || {};
    var discMode = o.discovery || 'all';
    var discArr = Array.isArray(o.discoveredList)
      ? o.discoveredList
      : ((global && global.G && Array.isArray(global.G.discoveredReactions)) ? global.G.discoveredReactions : []);
    var discMap = {};
    for (var di = 0; di < discArr.length; di++) { if (discArr[di]) discMap[String(discArr[di])] = 1; }
    return list.filter(function (rx) {
      if (!rx || !Array.isArray(rx.req)) return false;
      if (discMode === 'discovered' && !(discMap[rx.id] || discMap[rx.name])) return false;
      if (discMode === 'undiscovered' && (discMap[rx.id] || discMap[rx.name])) return false;
      if (o.anchor && o.anchor !== 'all' && rx.anchor !== o.anchor) return false;
      if (tier === 'dual' && rx.req.length !== 2) return false;
      if (tier === 'triple' && rx.req.length !== 3) return false;
      for (var i = 0; i < elems.length; i++) {
        if (rx.req.indexOf(elems[i]) === -1) return false;
      }
      if (q) {
        var hay = (rx.name || '') + ' ' + (rx.en || '') + ' ' + (rx.desc || '') + ' ' + (rx.descEn || '') + ' ' + (rx.id || '') + ' ' + rx.req.map(function (k) {
          var meta = elemMap[k];
          return k + ' ' + (meta ? meta.name : '') + ' ' + (RX_ELEM_EN[k] || '');
        }).join(' ');
        if (hay.toLowerCase().indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function computePartyReachableReactions(partyHeroes, opts) {
    var o = opts || {};
    var allRx = Array.isArray(o.reactions) ? o.reactions : ((global && Array.isArray(global.DD_REACTIONS)) ? global.DD_REACTIONS : []);
    var heroes = Array.isArray(partyHeroes) ? partyHeroes : [];
    var elemSet = Object.create(null);
    var partyElements = [];
    var addEl = function (e) {
      if (typeof e === 'string' && e && !elemSet[e]) { elemSet[e] = 1; partyElements.push(e); }
    };
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      if (!h) continue;
      var _rxAlias = { burn: 'burn', bleed: 'bleed', blight: 'poison', poison: 'poison', stun: 'shock', shock: 'shock', mark: 'curse', curse: 'curse', sunder: 'sunder', slow: 'freeze', freeze: 'freeze', blind: 'void', void: 'void', stress: 'curse' };
      if (Array.isArray(h.skills)) {
        for (var si = 0; si < h.skills.length; si++) {
          var sk = h.skills[si];
          if (!sk) continue;
          if (sk.element) addEl(_rxAlias[String(sk.element).toLowerCase()] || sk.element);
          if (sk.elem) addEl(_rxAlias[String(sk.elem).toLowerCase()] || sk.elem);
          if (Array.isArray(sk.elements)) sk.elements.forEach(function (x) { addEl(_rxAlias[String(x || '').toLowerCase()] || x); });
          if (Array.isArray(sk.effects)) {
            for (var ei = 0; ei < sk.effects.length; ei++) {
              var et = sk.effects[ei] && String(sk.effects[ei].type || '').toLowerCase();
              if (et && _rxAlias[et]) addEl(_rxAlias[et]);
            }
          }
        }
      }
      if (h.eqBonus && Array.isArray(h.eqBonus.onHitElems)) h.eqBonus.onHitElems.forEach(addEl);
      if (Array.isArray(h.onHitElems)) h.onHitElems.forEach(addEl);
    }
    var dualReachable = [];
    var tripleReachable = [];
    var missingForNextTriple = [];
    for (var ri = 0; ri < allRx.length; ri++) {
      var rx = allRx[ri];
      if (!rx || !Array.isArray(rx.req) || rx.req.length < 2) continue;
      var missing = [];
      for (var k = 0; k < rx.req.length; k++) {
        if (!elemSet[rx.req[k]]) missing.push(rx.req[k]);
      }
      if (missing.length === 0) {
        if (rx.req.length === 2) dualReachable.push(rx);
        else if (rx.req.length === 3) tripleReachable.push(rx);
      } else if (rx.req.length === 3 && missing.length === 1 && missingForNextTriple.length < 3) {
        missingForNextTriple.push({ reaction: rx, missingElement: missing[0] });
      }
    }
    return {
      partyElements: partyElements,
      dualReachable: dualReachable,
      tripleReachable: tripleReachable,
      missingForNextTriple: missingForNextTriple
    };
  }

  function renderReactionCodexHtml(state) {
    var st = state || _rxCodexState;
    var en = isEnglish();
    var allRx = (global && Array.isArray(global.DD_REACTIONS)) ? global.DD_REACTIONS : [];
    var elemMap = (global && global.DD_ELEMENTS) || {};
    var elemKeys = Object.keys(elemMap);
    var filtered = filterReactions(st);
    var dualCount = allRx.filter(function (r) { return r && r.req && r.req.length === 2; }).length;
    var tripleCount = allRx.filter(function (r) { return r && r.req && r.req.length === 3; }).length;
    var _discList = (global && global.G && Array.isArray(global.G.discoveredReactions)) ? global.G.discoveredReactions : [];
    var _discSet = {};
    for (var _di = 0; _di < _discList.length; _di++) { if (_discList[_di]) _discSet[String(_discList[_di])] = 1; }
    var discCount = allRx.filter(function (r) { return r && (_discSet[r.id] || _discSet[r.name]); }).length;

    var rulesHtml = '<div class="dd-rx-rules-card">' +
      '<div class="dd-rx-rules-title">' +
        '<span>' + (en ? '⚗️ Multi-Element Reaction Rules (8 Elements · 48 Combos)' : '⚗️ 多元素反应核心规则（8 元素 · 48 种反应）') + '</span>' +
        '<span class="dd-rx-disc-counter" style="font-size:11px;color:#86efac;font-weight:800;">' + (en ? ('Discovered ' + discCount + '/' + allRx.length + ' · ' + dualCount + ' Dual + ' + tripleCount + ' Triple') : ('已探索 ' + discCount + '/' + allRx.length + ' · ' + dualCount + ' 双元素 + ' + tripleCount + ' 三元素终极')) + '</span>' +
      '</div>' +
      '<div class="dd-rx-rules-grid">' +
        '<div class="dd-rx-rule-item">' + (en
          ? '<strong>1. Strict Attachment Order (8×6=48):</strong> First element is the Anchor (3 Dual + 3 Triple per anchor). Single-hit order: Skill Effects → Skill Element → Gear On-Hit.'
          : '<strong>1. 严格先手顺序（8先手×6=48）：</strong>首个附着元素为先手锚点（各含3双+3三元素）；单次命中顺序：技能效果→技能元素→装备附魔。') + '</div>' +
        '<div class="dd-rx-rule-item">' + (en
          ? '<strong>2. Non-DoT Diminishing Stacks (Cap 8 / 10T):</strong> Stack 1=100%, Stacks 2–4=+50%/st, Stacks 5–8=+25%/st (Sunder PROT-10%, Freeze SPD-2/6st Stun, Shock DODGE-8, Void Res-10%, Curse DMG-8%).'
          : '<strong>2. 非DoT递减叠层（上限8层/10回合）：</strong>1层100%｜2–4层每层+50%｜5–8层每层+25%（破甲甲-10%、冻结速-2/6层眩晕、感电闪-8、虚空全抗-10%、衰变伤-8%）。') + '</div>' +
        '<div class="dd-rx-rule-item">' + (en
          ? '<strong>3. Fixed 4/5 Consumption (4→0, 5→1):</strong> Always keep floor(val/5) for both stacks & duration. Consumed DoT adds 50% remaining dmg; consumed non-DoT scales up to +72%.'
          : '<strong>3. 固定4/5消耗（4→0、5→1）：</strong>层数与回合均固定保留 floor(值/5)；消耗DoT转化50%残余伤害，消耗非DoT层数/回合最高增幅+72%。') + '</div>' +
      '</div>' +
    '</div>';

    var _partyList = [];
    if (global && global.G && Array.isArray(global.G.roster) && Array.isArray(global.G.partyUids)) {
      _partyList = global.G.partyUids.map(function (uid) {
        return global.G.roster.find(function (h) { return h && h.uid === uid; });
      }).filter(Boolean);
    }
    var _pm = computePartyReachableReactions(_partyList);
    if (_pm.partyElements.length > 0) {
      var _nextTip = '';
      if (_pm.missingForNextTriple.length > 0) {
        var _m0 = _pm.missingForNextTriple[0];
        var _mElName = en ? (RX_ELEM_EN[_m0.missingElement] || _m0.missingElement) : ((elemMap[_m0.missingElement] && elemMap[_m0.missingElement].name) || _m0.missingElement);
        _nextTip = en
          ? (' · Add <strong>' + _escRx(_mElName) + '</strong> to unlock Triple <strong>' + _escRx(_m0.reaction.en || _m0.reaction.name) + '</strong>')
          : (' · 再补 <strong>' + _escRx(_mElName) + '</strong> 可解锁三元素终极「<strong>' + _escRx(_m0.reaction.name) + '</strong>」');
      }
      rulesHtml += '<div class="dd-rx-party-match" style="margin-top:8px;padding:7px 10px;border-radius:8px;background:rgba(56,189,248,0.10);border:1px solid rgba(56,189,248,0.28);font-size:11.5px;color:#e0f2fe;">' +
        (en
          ? ('⚔️ Current Party Reachable: <strong>' + _pm.dualReachable.length + ' Dual</strong> + <strong>' + _pm.tripleReachable.length + ' Triple</strong>' + _nextTip)
          : ('⚔️ 当前小队可触发：<strong>' + _pm.dualReachable.length + ' 种双元素</strong> + <strong>' + _pm.tripleReachable.length + ' 种三元素</strong>' + _nextTip)) +
      '</div>';
    }
    if (typeof global.computeCodexMasteryStats === 'function') {
      var _mast = global.computeCodexMasteryStats(_partyList, _discSet, { forceEn: en });
      if (_mast && _mast.summaryText) {
        rulesHtml += '<div class="dd-rx-mastery-bar" style="margin-top:6px;padding:6px 10px;border-radius:8px;background:rgba(168,85,247,0.12);border:1px solid rgba(192,132,252,0.32);font-size:11.5px;color:#f3e8ff;">' + _escRx(_mast.summaryText) + '</div>';
      }
    }

    var tierBtns = [
      { id: 'all', label: en ? ('All (' + allRx.length + ')') : ('全部 (' + allRx.length + ')') },
      { id: 'dual', label: en ? ('Dual 2-Elem (' + dualCount + ')') : ('双元素 (' + dualCount + ')') },
      { id: 'triple', label: en ? ('Triple Ultimate (' + tripleCount + ')') : ('三元素终极 (' + tripleCount + ')') }
    ].map(function (t) {
      return '<button type="button" class="dd-rx-pill' + (st.tier === t.id ? ' active' : '') + '" data-rx-tier="' + t.id + '">' + _escRx(t.label) + '</button>';
    }).join('');

    var curAnchor = st.anchor || 'all';
    var elemBtns = '<button type="button" class="dd-rx-pill' + (curAnchor === 'all' ? ' active' : '') + '" data-rx-anchor="all">' + (en ? 'All Anchors (8)' : '全部先手 (8)') + '</button>' + elemKeys.map(function (k) {
      var m = elemMap[k] || {};
      var active = curAnchor === k;
      var lbl = (m.icon || '') + (en ? ((RX_ELEM_EN[k] || k) + ' Anchor') : ((m.zh || m.name || k) + '先手'));
      return '<button type="button" class="dd-rx-pill' + (active ? ' active' : '') + '" data-rx-anchor="' + _escRx(k) + '" style="border-color:' + _escRx(active ? '#f6d483' : (m.color || 'rgba(255,255,255,0.2)')) + ';">' + _escRx(lbl) + '</button>';
    }).join('');

    var curDisc = st.discovery || 'all';
    var discBtns = [
      { id: 'all', label: en ? 'All Status' : '全部状态' },
      { id: 'discovered', label: en ? ('✅ Discovered (' + discCount + ')') : ('✅ 已探索 (' + discCount + ')') },
      { id: 'undiscovered', label: en ? ('○ Unseen (' + (allRx.length - discCount) + ')') : ('○ 未探索 (' + (allRx.length - discCount) + ')') }
    ].map(function (d) {
      return '<button type="button" class="dd-rx-pill' + (curDisc === d.id ? ' active' : '') + '" data-rx-disc="' + d.id + '">' + _escRx(d.label) + '</button>';
    }).join('');
    var clearBtn = (st.tier !== 'all' || curDisc !== 'all' || (st.anchor && st.anchor !== 'all') || (st.elements && st.elements.length))
      ? '<button type="button" class="dd-rx-pill" data-rx-reset="1">' + (en ? 'Reset' : '重置筛选') + '</button>'
      : '';

    var filterHtml = '<div class="dd-rx-filter-bar">' +
      '<div class="dd-rx-tier-row">' +
        '<div class="dd-rx-tier-group">' + tierBtns + discBtns + clearBtn + '</div>' +
        '<span class="dd-rx-count">' + (en ? ('Showing ' + filtered.length + ' / ' + allRx.length) : ('当前显示 ' + filtered.length + ' / ' + allRx.length)) + '</span>' +
      '</div>' +
      '<div class="dd-rx-elem-row">' + elemBtns + '</div>' +
    '</div>';

    var cardsHtml = filtered.length ? filtered.map(function (rx) {
      var isTriple = rx.req.length === 3;
      var formula = rx.req.map(function (k) {
        var m = elemMap[k] || {};
        var lbl = (m.icon || '') + (en ? (RX_ELEM_EN[k] || k) : (m.zh || m.name || k));
        return '<span class="dd-rx-echip" style="border-color:' + _escRx(m.color || 'rgba(255,255,255,0.2)') + ';">' + _escRx(lbl) + '</span>';
      }).join('<span style="color:#94a3b8;font-weight:800;">+</span>');
      var multStr = Number(rx.mult || 1).toFixed(2) + '×';
      var tierLabel = isTriple ? (en ? ('Triple ' + multStr) : ('三元素 ' + multStr)) : (en ? ('Dual ' + multStr) : ('双元素 ' + multStr));
      var addMeta = rx.addSt ? ((elemMap[rx.addSt] ? ((elemMap[rx.addSt].icon || '') + (en ? (RX_ELEM_EN[rx.addSt] || rx.addSt) : elemMap[rx.addSt].name)) : rx.addSt) + ' ×' + (rx.addN || 1)) : '';
      var metaParts = [];
      if (rx.rad && rx.rad > 0) metaParts.push((en ? 'AoE R' : '溅射半径 ') + rx.rad);
      if (addMeta) metaParts.push((en ? 'Inflicts: ' : '附加: ') + addMeta);
      var isDisc = Boolean(_discSet[rx.id] || _discSet[rx.name]);
      var discBadge = isDisc
        ? '<span class="dd-rx-disc-tag ok">' + (en ? '✅ Discovered' : '✅ 已探索') + '</span>'
        : '<span class="dd-rx-disc-tag">' + (en ? '○ Unseen' : '○ 未探索') + '</span>';
      return '<div class="dd-rx-card' + (isDisc ? ' discovered' : '') + '" style="--rx-col:' + _escRx(rx.color || '#f59e0b') + ';">' +
        '<div class="dd-rx-card-head">' +
          '<span class="dd-rx-name">' + _escRx(en ? (rx.en || rx.name) : rx.name) + ' ' + discBadge + '</span>' +
          '<span class="dd-rx-tier-badge' + (isTriple ? ' triple' : '') + '">' + _escRx(tierLabel) + '</span>' +
        '</div>' +
        '<div class="dd-rx-formula">' + formula + '</div>' +
        '<div class="dd-rx-desc">' + _escRx(en ? (rx.descEn || rx.desc || '') : (rx.desc || '')) + '</div>' +
        (metaParts.length ? '<div class="dd-rx-meta">' + metaParts.map(function (p) { return '<span>• ' + _escRx(p) + '</span>'; }).join('') + '</div>' : '') +
      '</div>';
    }).join('') : '<div style="padding:18px;text-align:center;color:#94a3b8;font-size:12.5px;">' + (en ? 'No matching reactions for selected elements (max 3 elements).' : '当前元素组合无对应反应（最多同时选择 3 种元素）。') + '</div>';

    return rulesHtml + filterHtml + '<div class="dd-rx-grid">' + cardsHtml + '</div>';
  }

  function renderM5TacticsCodexHtml(en) {
    var parts = [];
    // 1. Live Coverage Strip from DDMechUiBridge
    var cov = (global && global.DDMechUiBridge && typeof global.DDMechUiBridge.getCoverageSummary === 'function')
      ? global.DDMechUiBridge.getCoverageSummary() : null;
    if (cov) {
      parts.push(
        '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;padding:8px 10px;border-radius:8px;background:rgba(15,23,42,0.86);border:1px solid rgba(250,204,21,0.34);font-size:11.5px;color:#fde68a;">' +
          '<span>⚔️ ' + (en ? 'Unique Gear' : '区域专属装备') + ' <b>' + escHtml(cov.gears || 140) + '</b></span>' +
          '<span>· 🏺 ' + (en ? 'Class Relics' : '职业圣契') + ' <b>' + escHtml(cov.relics || 15) + '</b></span>' +
          '<span>· 🛡️ ' + (en ? 'Set Mechs' : '套装机制') + ' <b>' + escHtml(cov.sets || 42) + '</b></span>' +
          '<span>· 👑 ' + (en ? 'Boss Archetypes' : '首领原型') + ' <b>' + escHtml(cov.bosses || 28) + '</b></span>' +
        '</div>'
      );
    }

    // 2. 6 Core M5 Tactical Primitives from DDCombatTooltip.KEYWORD_GLOSSARY
    var kwList = (global && global.DDCombatTooltip && Array.isArray(global.DDCombatTooltip.KEYWORD_GLOSSARY))
      ? global.DDCombatTooltip.KEYWORD_GLOSSARY : [];
    var m5Targets = ['滞空姿态', '战场格区', '延迟雷 / 延时炸弹', '双单位连携', '战斗姿态', '二阶段质变觉醒'];
    var m5Cards = [];
    for (var i = 0; i < m5Targets.length; i++) {
      var targetZh = m5Targets[i];
      var found = kwList.find(function (x) { return x && x.zh === targetZh; });
      if (found) {
        m5Cards.push(
          '<div class="dd-m5-codex-card" style="padding:7px 9px;border-radius:7px;background:rgba(20,27,45,0.88);border:1px solid rgba(56,189,248,0.34);">' +
            '<div style="font-weight:800;color:#7dd3fc;font-size:12px;margin-bottom:2px;">★ ' + escHtml(en ? found.en : found.zh) + '</div>' +
            '<div style="font-size:11.5px;color:#e2e8f0;line-height:1.4;">' + escHtml(en ? found.descEn : found.descZh) + '</div>' +
          '</div>'
        );
      }
    }
    if (m5Cards.length) {
      parts.push(
        '<div style="font-weight:800;color:#fde047;font-size:13px;margin:4px 0 6px;">' + (en ? '⚡ Battlefield Primitives & Stage-2 Awakening' : '⚡ 六大核心战场原语与二阶质变') + '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:7px;margin-bottom:12px;">' + m5Cards.join('') + '</div>'
      );
    }

    // 3. 7 Apex Boss Independent Subrules from DDM5ApexBossSubrules.APEX_BOSS_SUBRULES
    var apexMap = (global && global.DDM5ApexBossSubrules && global.DDM5ApexBossSubrules.APEX_BOSS_SUBRULES) || null;
    if (apexMap) {
      var regionZh = Object.assign({
        rlyeh_abyss: '拉莱耶深渊',
        northern_frost: '极北霜林',
        mediterranean_hades: '冥府地中海',
        ancient_cradle: '古文明摇篮',
        celtic_mists: '凯尔特迷雾',
        yomi_hyakki: '黄泉百鬼',
        mesoamerica_eclipse: '中美洲日蚀'
      }, (global && global.DDMechUiBridge && global.DDMechUiBridge.REGION_ZH) || {});
      var regionEn = {
        rlyeh_abyss: "R'lyeh Abyss",
        northern_frost: 'Northern Frost',
        mediterranean_hades: 'Mediterranean Hades',
        ancient_cradle: 'Ancient Cradle',
        celtic_mists: 'Celtic Mists',
        yomi_hyakki: 'Yomi Hyakki',
        mesoamerica_eclipse: 'Mesoamerica Eclipse'
      };
      var apexIds = Object.keys(apexMap);
      var apexCards = apexIds.map(function (bid) {
        var sp = apexMap[bid];
        var regLabel = en ? (regionEn[sp.region] || sp.region || '') : (regionZh[sp.region] || sp.region || '');
        var titleTxt = en ? (sp.titleEn || sp.titleZh) : sp.titleZh;
        var ruleTxt = en ? (sp.ruleEn || sp.ruleZh) : sp.ruleZh;
        var counterTxt = en ? (sp.counterEn || sp.counterZh) : sp.counterZh;
        return (
          '<div class="dd-m5-codex-card" style="padding:7px 9px;border-radius:7px;background:rgba(30,14,24,0.9);border:1px solid rgba(248,113,113,0.4);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:3px;">' +
              '<strong style="color:#fde68a;font-size:12px;">👑 ' + escHtml(titleTxt) + '</strong>' +
              '<span style="font-size:10.5px;color:#fca5a5;">' + escHtml(regLabel) + '</span>' +
            '</div>' +
            '<div style="font-size:11.5px;color:#f1f5f9;line-height:1.38;">' + escHtml(ruleTxt) + '</div>' +
            '<div style="font-size:11px;color:#86efac;margin-top:2px;">' + (en ? '💡 Counter: ' : '💡 反制：') + escHtml(counterTxt) + '</div>' +
          '</div>'
        );
      });
      parts.push(
        '<div style="font-weight:800;color:#fca5a5;font-size:13px;margin:4px 0 6px;">' + (en ? '👑 7 Apex Boss Independent Subrules' : '👑 七大区域关底首领独立子规则速查') + '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;">' + apexCards.join('') + '</div>'
      );
    }

    return '<div class="dd-m5-tactics-codex" data-m5-tactics-codex="1" style="padding:10px 14px 14px;">' + parts.join('') + '</div>';
  }

  function mountReactionCodex(defaultTab) {
    if (typeof document === 'undefined') return false;
    injectRxCodexStyles();
    var modal = document.getElementById('glossaryModal');
    var body = document.getElementById('glossaryBody');
    if (!modal || !body || !body.parentNode) return false;
    var sheet = body.parentNode;
    var tabs = document.getElementById('ddGlossaryTabs');
    var panel = document.getElementById('ddRxCodexPanel');
    var en = isEnglish();
    if (!tabs) {
      tabs = document.createElement('div');
      tabs.id = 'ddGlossaryTabs';
      tabs.className = 'dd-glossary-tabs';
      sheet.insertBefore(tabs, body);
      tabs.addEventListener('click', function (ev) {
        var btn = ev && ev.target && ev.target.closest ? ev.target.closest('[data-glossary-tab]') : null;
        if (!btn) return;
        _rxCodexState.tab = btn.getAttribute('data-glossary-tab') || 'glossary';
        mountReactionCodex(_rxCodexState.tab);
      });
    }
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'ddRxCodexPanel';
      panel.className = 'dd-rx-panel';
      sheet.appendChild(panel);
      panel.addEventListener('click', function (ev) {
        var t = ev && ev.target && ev.target.closest ? ev.target.closest('[data-rx-tier],[data-rx-disc],[data-rx-anchor],[data-rx-elem],[data-rx-reset]') : null;
        if (!t) return;
        if (t.hasAttribute('data-rx-reset')) {
          _rxCodexState.tier = 'all'; _rxCodexState.discovery = 'all';
          _rxCodexState.anchor = 'all';
          _rxCodexState.elements = [];
        } else if (t.hasAttribute('data-rx-anchor')) {
          _rxCodexState.anchor = t.getAttribute('data-rx-anchor') || 'all';
        } else if (t.hasAttribute('data-rx-disc')) {
          _rxCodexState.discovery = t.getAttribute('data-rx-disc') || 'all';
        } else if (t.hasAttribute('data-rx-tier')) {
          _rxCodexState.tier = t.getAttribute('data-rx-tier') || 'all';
        } else if (t.hasAttribute('data-rx-elem')) {
          var ek = t.getAttribute('data-rx-elem');
          var idx = _rxCodexState.elements.indexOf(ek);
          if (idx !== -1) _rxCodexState.elements.splice(idx, 1);
          else {
            if (_rxCodexState.elements.length >= 3) _rxCodexState.elements.shift();
            _rxCodexState.elements.push(ek);
          }
        }
        panel.innerHTML = renderReactionCodexHtml(_rxCodexState);
      });
    }
    if (defaultTab === 'glossary' || defaultTab === 'reactions' || defaultTab === 'm5_mechs') _rxCodexState.tab = defaultTab;
    var curTab = _rxCodexState.tab;
    var isRx = curTab === 'reactions';
    var isM5 = curTab === 'm5_mechs';
    tabs.innerHTML =
      '<button type="button" class="dd-glossary-tab' + (!isRx && !isM5 ? ' active' : '') + '" data-glossary-tab="glossary">' + (en ? '📖 Combat Glossary' : '📖 基础术语说明') + '</button>' +
      '<button type="button" class="dd-glossary-tab' + (isRx ? ' active' : '') + '" data-glossary-tab="reactions">' + (en ? '⚗️ 48 Elemental Reactions' : '⚗️ 48 元素反应图鉴') + '</button>' +
      '<button type="button" class="dd-glossary-tab' + (isM5 ? ' active' : '') + '" data-glossary-tab="m5_mechs">' + (en ? '⚔️ Tactics & Apex Bosses' : '⚔️ 战术原语与关底律') + '</button>';
    body.style.display = (isRx || isM5) ? 'none' : '';
    if (isRx) {
      panel.classList.add('active');
      panel.innerHTML = renderReactionCodexHtml(_rxCodexState);
    } else if (isM5) {
      panel.classList.add('active');
      panel.innerHTML = renderM5TacticsCodexHtml(en);
    } else {
      panel.classList.remove('active');
    }
    return true;
  }


  /* ==================== C9-1: Expedition Pre-Flight Readiness Strip ==================== */
  function computeExpeditionReadiness(gameState) {
    var g = gameState || (global && global.DDAppState && global.DDAppState.G) || (global && global.G) || null;
    var roster = (g && Array.isArray(g.roster)) ? g.roster : [];
    var partyUids = (g && Array.isArray(g.partyUids) && g.partyUids.length) ? g.partyUids : ((g && Array.isArray(g.party)) ? g.party : []);
    var active = [];
    for (var i = 0; i < partyUids.length; i++) {
      for (var j = 0; j < roster.length; j++) {
        if (roster[j] && roster[j].uid === partyUids[i]) { active.push(roster[j]); break; }
      }
    }
    var lowHp = 0, highStress = 0;
    for (var k = 0; k < active.length; k++) {
      var h = active[k];
      var maxHp = Math.max(1, Number((h.stats && h.stats.maxHp) || h.maxHp || 40));
      var hp = Number(h.hp != null ? h.hp : maxHp);
      var stress = Number(h.stress || 0);
      if ((hp / maxHp) < 0.65) lowHp++;
      if (stress >= 60) highStress++;
    }
    var sup = (g && g.supplies && typeof g.supplies === 'object') ? g.supplies : {};
    var food = Number(sup.food != null ? sup.food : ((g && g.exp && g.exp.food != null) ? g.exp.food : ((g && g.food != null) ? g.food : 6)));
    var torch = Number(sup.torch != null ? sup.torch : ((g && g.torches != null) ? g.torches : ((g && g.exp && g.exp.torches != null) ? g.exp.torches : 0)));
    var warnings = [];
    if (active.length < 4) warnings.push('party_incomplete');
    if (lowHp > 0) warnings.push('low_hp');
    if (highStress > 0) warnings.push('high_stress');
    if (food <= 0 || torch <= 0) warnings.push('low_supplies');
    return {
      ready: warnings.length === 0,
      partyCount: active.length,
      lowHpCount: lowHp,
      highStressCount: highStress,
      food: food,
      torch: torch,
      warnings: warnings
    };
  }

  function renderReadinessStripHtml(readiness, forceEn) {
    var r = readiness || computeExpeditionReadiness();
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var pills = [];
    pills.push('<span class="dd-ready-pill ' + (r.partyCount >= 4 ? 'ok' : 'warn') + '">' +
      (en ? ('👥 Squad ' + r.partyCount + '/4') : ('👥 编队 ' + r.partyCount + '/4')) + '</span>');
    if (r.lowHpCount > 0) {
      pills.push('<span class="dd-ready-pill warn">' + (en ? ('❤️ ' + r.lowHpCount + ' Low HP') : ('❤️ ' + r.lowHpCount + ' 名残血')) + '</span>');
    }
    if (r.highStressCount > 0) {
      pills.push('<span class="dd-ready-pill warn">' + (en ? ('🧠 ' + r.highStressCount + ' High Stress') : ('🧠 ' + r.highStressCount + ' 名高压')) + '</span>');
    }
    if (r.food <= 0 || r.torch <= 0) {
      pills.push('<span class="dd-ready-pill warn">' + (en ? ('🎒 Supplies: 🍖' + r.food + ' 🔥' + r.torch) : ('🎒 补给不足: 🍖' + r.food + ' 🔥' + r.torch)) + '</span>');
    }
    if (r.ready) {
      pills.push('<span class="dd-ready-pill ok">' + (en ? '✅ Ready to Embark' : '✅ 状态完备可出征') + '</span>');
    }
    return '<div class="dd-ready-strip">' + pills.join('') + '</div>';
  }

  function syncExpeditionReadinessStrip() {
    if (typeof document === 'undefined') return false;
    if (!document.getElementById('ddReadyStripStyle')) {
      var st = document.createElement('style');
      st.id = 'ddReadyStripStyle';
      st.textContent = '.dd-ready-strip{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 10px;margin:6px 0;border-radius:8px;background:rgba(18,15,24,0.86);border:1px solid rgba(198,162,92,0.28);font-size:11.5px;font-weight:700;}.dd-ready-pill{padding:2px 8px;border-radius:999px;border:1px solid rgba(255,255,255,0.14);}.dd-ready-pill.ok{background:rgba(34,197,94,0.18);border-color:rgba(74,222,128,0.45);color:#bbf7d0;}.dd-ready-pill.warn{background:rgba(245,158,11,0.2);border-color:rgba(251,191,36,0.55);color:#fde68a;}.dd-synergy-strip,.dd-meta-codex,.dd-respite-plan{display:flex;flex-wrap:wrap;gap:5px;align-items:center;padding:4px 8px;margin:4px 0 0;border-radius:7px;background:rgba(16,13,24,0.84);border:1px solid rgba(167,139,250,0.28);font-size:10.5px;line-height:1.3;color:#e4ddf5;}.dd-syn-tier,.dd-mc-rank,.dd-rp-title{font-weight:900;color:#fde68a;white-space:nowrap;}.dd-synergy-strip.tier-S .dd-syn-tier{color:#86efac;}.dd-mc-pill{padding:1px 6px;border-radius:999px;background:rgba(255,255,255,0.07);color:#cbd5e1;font-weight:700;}.dd-respite-plan.warn{border-color:rgba(251,191,36,0.5);background:rgba(36,22,14,0.88);}';
      document.head.appendChild(st);
    }
    var sec = document.getElementById('secExpedition');
    if (!sec) return false;
    var host = document.getElementById('ddExpeditionReadinessHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 'ddExpeditionReadinessHost';
      sec.insertBefore(host, sec.firstChild);
    }
    var _gNow = global.G || {};
    var _pUids = Array.isArray(_gNow.partyUids) ? _gNow.partyUids : (Array.isArray(_gNow.party) ? _gNow.party : []);
    var _pHeroes = _pUids.map(function (uid) { return (_gNow.roster || []).find(function (h) { return h && h.uid === uid; }); }).filter(Boolean);
    var _synHtml = (_pHeroes.length ? renderSquadSynergyHtml(computeSquadSynergySummary(_pHeroes)) : '') +
      (_pHeroes.length && global.DDBuildSynergyRadar && typeof global.DDBuildSynergyRadar.renderSquadSynergyRadarHtml === 'function'
        ? global.DDBuildSynergyRadar.renderSquadSynergyRadarHtml(_pHeroes)
        : '');
    var _metaHtml = renderMetaCollectionHtml(computeMetaCollectionProgress(_gNow));
    var _selReg = (global.G && (global.G.selectedRegion || (global.G.exp && global.G.exp.regionId))) || '';
    var _mAdvice = _selReg ? computeRegionMatchupAdvice(_pHeroes, _selReg) : null;
    var _matchupHtml = _mAdvice ? renderRegionMatchupHtml(_mAdvice) : '';
    var _swapAdv = (_pHeroes.length && Array.isArray(_gNow.roster)) ? suggestRosterSwapForRegion(_pHeroes, _gNow.roster, _selReg) : null;
    var _swapHtml = (_swapAdv && _swapAdv.shouldSwap && _swapAdv.summaryText)
      ? '<div class="dd-swap-tip" style="margin:4px 0 0;padding:4px 8px;border-radius:7px;background:rgba(16,32,24,0.84);border:1px solid rgba(74,222,128,0.34);font-size:10.5px;color:#bbf7d0;">' + escHtml(_swapAdv.summaryText) + '</div>'
      : '';
    var _supLoad = _selReg ? computeSmartSupplyLoadout(_selReg, (_gNow.selectedDifficulty || 'apprentice'), (_gNow.selectedLength || 'short'), (_gNow.gold != null ? _gNow.gold : 9999)) : null;
    var _supHtml = (_supLoad && _supLoad.summaryText)
      ? '<div class="dd-smart-supply-tip" style="margin:4px 0 0;padding:4px 8px;border-radius:7px;background:rgba(20,24,36,0.84);border:1px solid rgba(56,189,248,0.30);font-size:10.5px;color:#bae6fd;">' + escHtml(_supLoad.summaryText) + '</div>'
      : '';
    var _nudge = (global.DDRetention && typeof global.DDRetention.computeNextMilestoneNudge === 'function')
      ? global.DDRetention.computeNextMilestoneNudge({
          discoveredReactions: _gNow.discoveredReactions || [],
          maxAbyssDepth: _gNow.maxAbyssDepth || _gNow.abyssDepth || 0,
          bountiesCompletedTotal: _gNow.bountiesCompletedTotal || 0,
          maxedHeroesCount: (_gNow.roster || []).filter(function (h) { return h && Number(h.level || 1) >= 5; }).length
        })
      : null;
    var _nudgeHtml = (_nudge && _nudge.nudgeText)
      ? '<div class="dd-milestone-nudge" style="margin:4px 0 0;padding:4px 8px;border-radius:7px;background:rgba(30,20,42,0.84);border:1px solid rgba(192,132,252,0.30);font-size:10.5px;color:#e9d5ff;">' + escHtml(_nudge.nudgeText) + '</div>'
      : '';
    var _formAdv = (_pHeroes.length >= 2 && typeof global.computeOptimalFormationOrder === 'function')
      ? global.computeOptimalFormationOrder(_pHeroes)
      : null;
    var _formHtml = (_formAdv && _formAdv.shouldReorder && _formAdv.summaryText)
      ? '<div class="dd-formation-tip" style="margin:4px 0 0;padding:4px 8px;border-radius:7px;background:rgba(40,26,14,0.88);border:1px solid rgba(251,191,36,0.45);font-size:10.5px;color:#fde68a;">' + escHtml(_formAdv.summaryText) + '</div>'
      : '';
    var _scorecard = (_pHeroes.length && typeof computePreEmbarkScorecard === 'function')
      ? computePreEmbarkScorecard(_pHeroes, _gNow, _selReg)
      : null;
    var _scoreHtml = (_scorecard && _scorecard.summaryText)
      ? '<div class="dd-embark-scorecard" style="margin:4px 0 0;padding:4px 8px;border-radius:7px;background:rgba(24,20,38,0.88);border:1px solid rgba(129,140,248,0.42);font-size:10.5px;color:#c7d2fe;">' + escHtml(_scorecard.summaryText) + '</div>'
      : '';
    var _scout = (_selReg && typeof global.scoutRegionBestiaryProfile === 'function' && Array.isArray(global.DD_MONSTERS))
      ? global.scoutRegionBestiaryProfile(_selReg, global.DD_MONSTERS)
      : null;
    var _scoutHtml = (_scout && _scout.summaryText)
      ? '<div class="dd-region-scout-tip" style="margin:4px 0 0;padding:4px 8px;border-radius:7px;background:rgba(16,28,36,0.88);border:1px solid rgba(56,189,248,0.38);font-size:10.5px;color:#bae6fd;">' + escHtml(_scout.summaryText) + '</div>'
      : '';
    var _elemCov = (_pHeroes.length && global.DDCombat && typeof global.DDCombat.computePartyElementCoverageMatrix === 'function')
      ? global.DDCombat.computePartyElementCoverageMatrix(_pHeroes)
      : null;
    var _elemCovHtml = (_elemCov && _elemCov.summaryText)
      ? '<div class="dd-elem-cov-strip" style="margin:4px 0 0;padding:4px 8px;border-radius:7px;background:rgba(22,18,38,0.88);border:1px solid rgba(56,189,248,0.34);font-size:10.5px;color:#bae6fd;">' + escHtml(_elemCov.summaryText) + '</div>'
      : '';
    var _bossEn = isEnglish();
    var _bossDossier = (_selReg && typeof global.getRegionBossDossier === 'function') ? global.getRegionBossDossier(_selReg, { forceEn: _bossEn }) : null;
    var _bossCard = (_bossDossier && typeof renderBossDossierHtml === 'function') ? renderBossDossierHtml(_bossDossier, { forceEn: _bossEn }) : '';
    var _bossWrapHtml = _bossCard
      ? '<details class="dd-boss-dossier-wrap" style="margin:4px 0 0;font-size:10.5px;color:#fde68a;"><summary style="cursor:pointer;font-weight:800;">' + (isEnglish() ? '💀 Regional Boss Dossier & Exclusive Implicits' : '💀 区域首领档案与专属底材（点击展开）') + '</summary>' + _bossCard + '</details>'
      : '';
    var _weeklyCard = (typeof renderWeeklyDigestAndMilestonesHtml === 'function') ? renderWeeklyDigestAndMilestonesHtml(_gNow) : '';
    var _weeklyWrapHtml = _weeklyCard
      ? '<details class="dd-weekly-wrap" style="margin:4px 0 0;font-size:10.5px;color:#86efac;"><summary style="cursor:pointer;font-weight:800;">' + (isEnglish() ? '🗓️ Weekly Progress & Mastery Milestones' : '🗓️ 每周征程与里程碑总览（点击展开）') + '</summary>' + _weeklyCard + '</details>'
      : '';
    host.innerHTML = renderReadinessStripHtml(computeExpeditionReadiness()) + _scoreHtml + _elemCovHtml + _scoutHtml + _synHtml + _matchupHtml + _formHtml + _swapHtml + _supHtml + _nudgeHtml + _metaHtml + _bossWrapHtml + _weeklyWrapHtml;
    if (!document.getElementById('ddC9MobileStyle')) {
      var mst = document.createElement('style');
      mst.id = 'ddC9MobileStyle';
      mst.textContent = '.dd-ob-strip{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 10px;margin:4px 0 6px;border-radius:8px;background:rgba(16,14,26,0.88);border:1px solid rgba(125,211,252,0.34);font-size:11px;}.dd-ob-title{font-weight:900;color:#7dd3fc;white-space:nowrap;}.dd-ob-steps{display:flex;flex-wrap:wrap;gap:5px;flex:1;}.dd-ob-step{padding:2px 7px;border-radius:999px;background:rgba(255,255,255,0.06);color:#e2dcf2;}.dd-ob-step.done{background:rgba(34,197,94,0.18);color:#86efac;}.dd-ob-close{background:transparent;border:1px solid rgba(255,255,255,0.2);color:#cbd5e1;border-radius:6px;padding:2px 7px;font-size:10.5px;cursor:pointer;}@media(max-width:900px){.dd-ob-close,.eq-equip-btns button,.curio-sup-btn{min-height:44px;}}';
      document.head.appendChild(mst);
    }
    var obHost = document.getElementById('ddOnboardingHost');
    if (!obHost && sec) {
      obHost = document.createElement('div');
      obHost.id = 'ddOnboardingHost';
      sec.insertBefore(obHost, host.nextSibling);
    }
    if (obHost) {
      var obHtml = renderOnboardingStripHtml(getOnboardingChecklist());
      obHost.innerHTML = obHtml;
      obHost.style.display = obHtml ? '' : 'none';
      var dBtn = obHost.querySelector ? obHost.querySelector('[data-ob-dismiss]') : null;
      if (dBtn) dBtn.onclick = dismissOnboarding;
    }
    return true;
  }


  // ===== C7-1: TORCHLIGHT TENSION & CURIO RISK-REWARD HELPER =====
  var TORCH_TENSION_TIERS = [
    { id: 'radiant', min: 76, zh: '炽明火光', en: 'Radiant Light', lootBonusPct: 0, enemyCritPct: 0, stressPct: 0, level: 'calm', color: '#fde68a',
      zhDesc: '侦察提升 · 常规战利品 · 压力平稳', enDesc: 'High Scout · Standard Loot · Calm Stress' },
    { id: 'dim', min: 51, zh: '微暗余晖', en: 'Dim Glow', lootBonusPct: 10, enemyCritPct: 3, stressPct: 10, level: 'watchful', color: '#fcd34d',
      zhDesc: '战利品+10% · 敌暴击+3% · 压力+10%', enDesc: 'Loot +10% · Enemy Crit +3% · Stress +10%' },
    { id: 'shadowy', min: 26, zh: '幽影逼近', en: 'Shadowy Dread', lootBonusPct: 25, enemyCritPct: 6, stressPct: 22, level: 'tense', color: '#fb923c',
      zhDesc: '战利品+25% · 敌暴击+6% · 压力+22%', enDesc: 'Loot +25% · Enemy Crit +6% · Stress +22%' },
    { id: 'dark', min: 1, zh: '深渊暗夜', en: 'Pitch Dark', lootBonusPct: 45, enemyCritPct: 10, stressPct: 35, level: 'critical', color: '#f87171',
      zhDesc: '战利品+45% · 敌暴击+10% · 压力+35%', enDesc: 'Loot +45% · Enemy Crit +10% · Stress +35%' },
    { id: 'blackout', min: -999, zh: '熄火绝境', en: 'Blackout Abyss', lootBonusPct: 65, enemyCritPct: 15, stressPct: 50, level: 'critical', color: '#ef4444',
      zhDesc: '极高掉落+65% · 敌暴击+15% · 压力+50%', enDesc: 'Max Loot +65% · Enemy Crit +15% · Stress +50%' }
  ];

  var SUPPLY_KEY_TO_BAG = {
    holy_water: { bagKey: 'holywater', zh: '圣水', en: 'Holy Water' },
    skeleton_key: { bagKey: 'key', zh: '万能钥匙', en: 'Skeleton Key' },
    herb: { bagKey: 'herbs', zh: '药草', en: 'Medicinal Herbs' },
    torch: { bagKey: 'torch', zh: '火把', en: 'Torch' },
    bandage: { bagKey: 'bandage', zh: '绷带', en: 'Bandage' }
  };

  function getTorchTensionSpec(torch, avgStress, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var t = Math.max(0, Math.min(100, Number(torch == null ? 100 : torch)));
    var st = Math.max(0, Math.min(200, Number(avgStress || 0)));
    var tier = TORCH_TENSION_TIERS[TORCH_TENSION_TIERS.length - 1];
    for (var i = 0; i < TORCH_TENSION_TIERS.length; i++) {
      if (t >= TORCH_TENSION_TIERS[i].min) { tier = TORCH_TENSION_TIERS[i]; break; }
    }
    var stressAlert = st >= 75 ? 'critical' : (st >= 45 ? 'tense' : 'calm');
    var combinedLevel = (tier.level === 'critical' || stressAlert === 'critical')
      ? 'critical'
      : ((tier.level === 'tense' || stressAlert === 'tense') ? 'tense' : tier.level);
    return {
      torch: Math.round(t),
      avgStress: Math.round(st),
      tierId: tier.id,
      label: en ? tier.en : tier.zh,
      desc: en ? tier.enDesc : tier.zhDesc,
      lootBonusPct: tier.lootBonusPct,
      enemyCritPct: tier.enemyCritPct,
      stressPct: tier.stressPct,
      tensionLevel: combinedLevel,
      color: tier.color,
      recommendTorch: t <= 50
    };
  }

  function renderTorchTensionPillHtml(torch, avgStress, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var spec = getTorchTensionSpec(torch, avgStress, en);
    var icon = spec.tensionLevel === 'critical' ? '🔥⚠️' : (spec.tensionLevel === 'tense' ? '🕯️' : '🔆');
    var tip = spec.recommendTorch
      ? (en ? ' · Consider lighting a Torch or embrace high-loot risk' : ' · 可点燃火把稳压或搏高掉落')
      : '';
    return '<div class="dd-tension-pill lvl-' + spec.tensionLevel + '" data-torch-tier="' + spec.tierId + '" title="' + escHtml(spec.desc + tip) + '">' +
      '<span class="dd-tp-head" style="color:' + spec.color + '">' + icon + ' ' + escHtml(spec.label) + ' (' + spec.torch + ')</span>' +
      '<span class="dd-tp-meta">' + escHtml(spec.desc) + '</span>' +
      '</div>';
  }

  function getCurioRiskHint(curio, supplies, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var bag = (supplies && typeof supplies === 'object') ? supplies : {};
    var prefs = [];
    if (global.DDSystems && typeof global.DDSystems.getCurioPreferredSupplies === 'function' && curio) {
      prefs = global.DDSystems.getCurioPreferredSupplies(curio) || [];
    } else if (curio && Array.isArray(curio.preferredSupplies)) {
      prefs = curio.preferredSupplies.slice();
    }
    var owned = [];
    var missing = [];
    for (var i = 0; i < prefs.length; i++) {
      var p = prefs[i];
      var meta = SUPPLY_KEY_TO_BAG[p] || { bagKey: p, zh: p, en: p };
      var cnt = Number(bag[meta.bagKey] || bag[p] || 0);
      var entry = { id: p, bagKey: meta.bagKey, label: en ? meta.en : meta.zh, count: cnt };
      if (cnt > 0) owned.push(entry);
      else missing.push(entry);
    }
    var riskLevel = owned.length > 0 ? 'safe_match' : (prefs.length > 0 ? 'missing_supply' : 'unknown');
    var summary = '';
    if (riskLevel === 'safe_match') {
      var names = owned.map(function (x) { return x.label + '(' + x.count + ')'; }).join(' / ');
      summary = en
        ? ('Safe Match Ready: Use ' + names + ' for guaranteed reward; bare-handed touch risks traps or stress.')
        : ('稳妥化解就绪：使用【' + names + '】可保底获益；徒手触碰存在暗伤/增压风险。');
    } else if (riskLevel === 'missing_supply') {
      var mNames = missing.map(function (x) { return x.label; }).join(' / ');
      summary = en
        ? ('High Risk Bare-Handed: Best countered with ' + mNames + ' (not in bag). Skip safely or gamble.')
        : ('徒手高风险：此类奇物克制补给为【' + mNames + '】（当前缺货），可绕过保稳或搏概率收益。');
    } else {
      summary = en
        ? 'Uncertain Curio: Bare-handed touch has mixed odds of loot or stress.'
        : '未知奇物：徒手调查收益与风险并存，可结合队伍压力决定是否绕过。';
    }
    var badgeHtml = '<div class="dd-curio-risk-banner risk-' + riskLevel + '">' +
      '<span class="dd-cr-tag">' + (riskLevel === 'safe_match' ? (en ? '✅ Safe Supply Match' : '✅ 补给稳妥化解') : (en ? '⚠️ Risk-Reward Alert' : '⚠️ 风险收益提示')) + '</span>' +
      '<span class="dd-cr-msg">' + escHtml(summary) + '</span></div>';
    return {
      riskLevel: riskLevel,
      preferredIds: prefs,
      matchedOwned: owned,
      missingRecommended: missing,
      summary: summary,
      badgeHtml: badgeHtml
    };
  }

  function syncDungeonTensionHud() {
    if (typeof document === 'undefined') return false;
    if (!document.getElementById('ddC7TensionStyle')) {
      var st = document.createElement('style');
      st.id = 'ddC7TensionStyle';
      st.textContent = '.dd-tension-pill{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;padding:3px 9px;border-radius:999px;background:rgba(16,12,24,0.88);border:1px solid rgba(198,162,92,0.34);font-size:11px;line-height:1.25;margin-left:6px;}.dd-tension-pill.lvl-tense{border-color:rgba(251,146,60,0.65);}.dd-tension-pill.lvl-critical{border-color:rgba(248,113,113,0.85);background:rgba(48,12,18,0.9);}.dd-tp-head{font-weight:800;}.dd-tp-meta{color:#d7cee8;font-size:10.5px;}.dd-torch-tension-sub{font-size:11px;line-height:1.15;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px;opacity:0.95;}@media(max-width:900px){.dd-torch-tension-sub{max-width:128px;font-size:8.5px;}}.dd-curio-risk-banner{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0 8px;padding:6px 9px;border-radius:8px;font-size:11px;line-height:1.35;background:rgba(22,16,32,0.86);border:1px solid rgba(251,191,36,0.45);color:#fde68a;}.dd-curio-risk-banner.risk-safe_match{border-color:rgba(74,222,128,0.55);color:#bbf7d0;background:rgba(14,34,26,0.84);}.dd-cr-tag{font-weight:900;white-space:nowrap;}.dd-cr-msg{color:#e7e1f4;}';
      document.head.appendChild(st);
    }
    var g = global.G;
    if (!g || !g.exp) return false;
    var active = (g.partyUids || []).map(function (uid) {
      return (g.roster || []).find(function (h) { return h && h.uid === uid; });
    }).filter(Boolean);
    var avgStress = active.length
      ? active.reduce(function (s, h) { return s + Number(h.stress || 0); }, 0) / active.length
      : 0;
    var torchAnchor = document.getElementById('btnStageTorch') || document.getElementById('stageTorchBag') || document.querySelector('.torch-pill');
    if (torchAnchor) {
      var tSpec = getTorchTensionSpec(g.exp.torch, avgStress);
      if (torchAnchor.setAttribute) {
        torchAnchor.setAttribute('data-torch-tension', tSpec.tensionLevel);
        torchAnchor.setAttribute('title', tSpec.label + ' (' + tSpec.torch + ') · ' + tSpec.desc);
      }
      var torchHost = document.getElementById('ddTorchTensionHost');
      if (!torchHost) {
        torchHost = document.createElement('div');
        torchHost.id = 'ddTorchTensionHost';
        torchHost.className = 'dd-torch-tension-sub';
        torchAnchor.appendChild(torchHost);
      }
      var _retAdv = (global.DDSystems && typeof global.DDSystems.computeDungeonRetreatAdvisor === 'function')
        ? global.DDSystems.computeDungeonRetreatAdvisor(g.exp, active)
        : null;
      var _retTag = (_retAdv && _retAdv.action)
        ? (' · <span class="dd-retreat-tag act-' + escHtml(_retAdv.action) + '">' + escHtml(_retAdv.action === 'EXTRACT_NOW' ? (isEnglish() ? '🏃Extract' : '🏃建议撤退') : (_retAdv.action === 'CAMP_FIRST' ? (isEnglish() ? '⛺Camp' : '⛺先扎营') : (isEnglish() ? '⚔️Push' : '⚔️可推进'))) + '</span>')
        : '';
      if (_retAdv && _retAdv.reason && torchAnchor.setAttribute) {
        torchAnchor.setAttribute('data-retreat-action', _retAdv.action || '');
      }
      torchHost.innerHTML = '<span class="dd-tts-lvl lvl-' + tSpec.tensionLevel + '" style="color:' + tSpec.color + '">' + escHtml(tSpec.desc) + '</span>' + _retTag;
    }
    var propCard = document.querySelector('.corridor-prop-box .prop-card');
    if (propCard && document.getElementById('btnCurioTouch') && !propCard.querySelector('.dd-curio-risk-banner')) {
      var map = g.exp.map;
      var corr = map && map.corridors ? map.corridors.find(function (c) { return c.id === map.corridorId; }) : null;
      var tile = corr && corr.tiles ? corr.tiles[map.tileIdx] : null;
      if (tile && tile.curio) {
        var hint = getCurioRiskHint(tile.curio, g.exp.supplies);
        var descEl = propCard.querySelector('.prop-desc');
        if (descEl) {
          var _bHtml = String(hint.badgeHtml || '').replace(/(\d+%\s*[^·，,、<>]{1,10})/g, '<span class="dd-curio-prob-badge">$1</span>');
          descEl.insertAdjacentHTML('afterend', _bHtml);
        }
      }
    }
    if (propCard && !propCard.querySelector('.dd-respite-plan')) {
      var rPlan = computeRespiteRecoveryPlan(active, g.exp.supplies, g.exp.torch);
      if (rPlan.needsRespite) {
        propCard.insertAdjacentHTML('beforeend', renderRespitePlanHtml(rPlan));
      }
    }
    return true;
  }


  // ===== C8-1: GEAR COMPARISON DELTA PILLS =====
  var EQUIP_LOWER_IS_BETTER = {
    stressTakenPct: 1,
    critTakenPct: 1,
    rxSelfStress: 1,
    actSelfHpPct: 1
  };

  var EQUIP_STAT_LABELS = {
    atk: ['攻击', 'ATK'],
    def: ['护甲', 'DEF'],
    hp: ['生命', 'HP'],
    maxHp: ['生命上限', 'MaxHP'],
    spd: ['速度', 'SPD'],
    crit: ['暴击', 'CRIT'],
    dodge: ['闪避', 'DODGE'],
    acc: ['命中', 'ACC'],
    healPower: ['治疗强度', 'HEAL'],
    stressResist: ['抗压', 'STR-RES'],
    stressTakenPct: ['受压', 'STR-IN'],
    critTakenPct: ['被暴击', 'CRIT-IN'],
    effectDurBonus: ['效果回合', 'EFF-DUR'],
    effectStackBonus: ['叠层上限', 'MAX-STK'],
    hotBonusPct: ['持续治疗', 'HoT%'],
    shieldBonusPct: ['护盾效能', 'SHD%'],
    prot: ['减伤', 'PROT'],
    dmgPct: ['伤害%', 'DMG%'],
    statusPotency: ['异常效能', 'POTENCY'],
    critDmg: ['暴击伤害', 'CRIT-DMG'],
    armorPen: ['护甲穿透', 'ARMOR-PEN'],
    lifesteal: ['生命偷取', 'LIFESTEAL'],
    skillHaste: ['技能极速', 'HASTE'],
    procRate: ['触发率', 'PROC%'],
    res_bleed: ['流血抗性', 'BLEED-RES'],
    res_blight: ['瘟疫抗性', 'BLIGHT-RES'],
    res_burn: ['灼烧抗性', 'BURN-RES'],
    res_stun: ['眩晕抗性', 'STUN-RES'],
    res_debuff: ['减益抗性', 'DEBUFF-RES'],
    res_move: ['位移抗性', 'MOVE-RES'],
    res_death: ['死门抗性', 'DD-RES'],
    deathblowResist: ['死门抗性', 'DD-RES'],
    executeBonus: ['斩杀增伤', 'EXEC%'],
    bonusVsMarked: ['对标记增伤', 'MARKED%'],
    armorPierce: ['破甲穿透', 'PIERCE'],
    goldBonus: ['金币加成', 'GOLD%'],
    healPct: ['治疗效果', 'HEAL%'],
    lowLightCrit: ['低亮暴击', 'DARK-CRIT'],
    lowLightDmg: ['低亮增伤', 'DARK-DMG'],
    reactDmgPct: ['反应伤害', 'REACT%'],
    riposteBonus: ['反击增伤', 'RIPOSTE%'],
    virtueBonus: ['美德率', 'VIRTUE%'],
    onHitElem: ['命中附魔', 'IMBUE']
  };

  function ensureEquipDeltaStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddC8EquipDeltaStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddC8EquipDeltaStyle';
    st.textContent = '.dd-eq-cmp{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:3px;font-size:10px;line-height:1.3;}.dd-eq-verdict{padding:1px 6px;border-radius:999px;font-weight:800;border:1px solid rgba(255,255,255,0.16);}.dd-eq-verdict.v-upgrade{background:rgba(34,197,94,0.18);border-color:rgba(74,222,128,0.5);color:#86efac;}.dd-eq-verdict.v-tradeoff{background:rgba(245,158,11,0.18);border-color:rgba(251,191,36,0.5);color:#fde68a;}.dd-eq-verdict.v-downgrade{background:rgba(239,68,68,0.18);border-color:rgba(248,113,113,0.5);color:#fca5a5;}.dd-eq-verdict.v-equal{background:rgba(148,163,184,0.15);border-color:rgba(148,163,184,0.35);color:#cbd5e1;}.dd-eq-dpill{padding:1px 5px;border-radius:6px;font-weight:700;white-space:nowrap;}.dd-eq-dpill.good{background:rgba(20,83,45,0.52);color:#86efac;border:1px solid rgba(74,222,128,0.38);}.dd-eq-dpill.bad{background:rgba(127,29,29,0.52);color:#fca5a5;border:1px solid rgba(248,113,113,0.38);}';
    document.head.appendChild(st);
  }

  function computeEquipComparisonDeltas(candidateStats, currentStats, opts) {
    var en = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var statZh = (opts && opts.statZhMap) || global.STAT_ZH || {};
    var effNew = (candidateStats && typeof candidateStats === 'object') ? candidateStats : {};
    var effCur = (currentStats && typeof currentStats === 'object') ? currentStats : {};
    var keySet = {};
    Object.keys(effNew).forEach(function (k) { keySet[k] = 1; });
    Object.keys(effCur).forEach(function (k) { keySet[k] = 1; });
    var deltas = [];
    var gainCount = 0;
    var lossCount = 0;
    Object.keys(keySet).forEach(function (k) {
      var rawNew = effNew[k];
      var rawCur = effCur[k];
      if (typeof rawNew === 'boolean' || typeof rawCur === 'boolean') return;
      var nv = (rawNew == null || rawNew === '') ? 0 : Number(rawNew);
      var cv = (rawCur == null || rawCur === '') ? 0 : Number(rawCur);
      if (!Number.isFinite(nv) || !Number.isFinite(cv)) return;
      var d = Math.round((nv - cv) * 100) / 100;
      if (!d) return;
      var isGood = EQUIP_LOWER_IS_BETTER[k] ? (d < 0) : (d > 0);
      if (isGood) gainCount++; else lossCount++;
      var lblPair = EQUIP_STAT_LABELS[k];
      var label = en ? (lblPair ? lblPair[1] : k) : (lblPair ? lblPair[0] : (statZh[k] || k));
      var arrow = d > 0 ? ('▲+' + d) : ('▼-' + Math.abs(d));
      deltas.push({ key: k, label: label, delta: d, isGood: isGood, text: label + ' ' + arrow });
    });
    var verdict = 'equal';
    if (gainCount > 0 && lossCount === 0) verdict = 'upgrade';
    else if (lossCount > 0 && gainCount === 0) verdict = 'downgrade';
    else if (gainCount > 0 && lossCount > 0) verdict = 'tradeoff';
    return {
      verdict: verdict,
      gainCount: gainCount,
      lossCount: lossCount,
      deltas: deltas
    };
  }

  var GEAR_SCORE_WEIGHTS = {
    atk: 1.5, dmgPct: 0.6, crit: 1.2, spd: 2.0, acc: 0.8,
    def: 1.4, prot: 1.3, dodge: 1.1, hp: 0.35, maxHp: 0.35,
    healPower: 1.4, stressResist: 0.9,
    effectDurBonus: 6.0, effectStackBonus: 8.0, hotBonusPct: 0.5, shieldBonusPct: 0.5,
    stressTakenPct: 0.8, critTakenPct: 1.0
  };

  function scoreGearUpgradeForHero(candidateStats, currentStats, completesSetTier) {
    var cmp = computeEquipComparisonDeltas(candidateStats, currentStats);
    var score = completesSetTier ? 12 : 0;
    for (var i = 0; i < cmp.deltas.length; i++) {
      var d = cmp.deltas[i];
      var w = GEAR_SCORE_WEIGHTS[d.key] || 1.0;
      score += (d.isGood ? 1 : -1) * Math.abs(d.delta) * w;
    }
    score = Math.round(score * 10) / 10;
    return {
      score: score,
      recommended: score >= 5,
      tagZh: score >= 5 ? '★ 推荐换装' : '',
      tagEn: score >= 5 ? '★ Recommended' : ''
    };
  }

  function renderEquipDeltaPillsHtml(candidateStats, currentStats, slotLabel, setHintHtml, forceEn) {
    ensureEquipDeltaStyle();
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var cmp = computeEquipComparisonDeltas(candidateStats, currentStats, { forceEn: en });
    var _completesSet = Boolean(setHintHtml && String(setHintHtml).indexOf('凑齐') !== -1);
    var _rec = scoreGearUpgradeForHero(candidateStats, currentStats, _completesSet);
    var _recBadge = _rec.recommended ? '<span class="dd-eq-verdict v-upgrade">' + (en ? _rec.tagEn : _rec.tagZh) + '</span>' : '';
    var vLabels = en
      ? { upgrade: '⬆ Upgrade', tradeoff: '⚖ Tradeoff', downgrade: '⬇ Weaker', equal: '＝ Even' }
      : { upgrade: '⬆ 明显提升', tradeoff: '⚖ 词条取舍', downgrade: '⬇ 综合偏弱', equal: '＝ 属性持平' };
    var slotPrefix = slotLabel ? (en ? ('vs ' + escHtml(slotLabel) + ': ') : ('对比已穿(' + escHtml(slotLabel) + ')')) : '';
    var pills = cmp.deltas.map(function (d) {
      return '<span class="dd-eq-dpill ' + (d.isGood ? 'good' : 'bad') + '">' + escHtml(d.text) + '</span>';
    }).join('');
    return '<div class="dd-eq-cmp">' +
      (slotPrefix ? '<span style="color:#c2b8e0;">' + slotPrefix + '</span>' : '') +
      '<span class="dd-eq-verdict v-' + cmp.verdict + '">' + vLabels[cmp.verdict] + '</span>' +
      _recBadge +
      pills + (setHintHtml || '') +
      '</div>';
  }


  // ===== C9-2: FIRST-3-MINUTE ONBOARDING & ONE-HANDED MOBILE ERGONOMICS =====
  var ONBOARDING_DISMISS_KEY = 'dd_c9_onboarding_dismissed_v1';

  function isOnboardingDismissed() {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(ONBOARDING_DISMISS_KEY) === '1';
    } catch (e) { return false; }
  }

  function dismissOnboarding() {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(ONBOARDING_DISMISS_KEY, '1');
    } catch (e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(e); }
    if (typeof document !== 'undefined') {
      var host = document.getElementById('ddOnboardingHost');
      if (host) host.style.display = 'none';
    }
    return true;
  }

  function getOnboardingChecklist(state, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var g = state || (global.DDAppState && global.DDAppState.G) || global.G || {};
    var party = Array.isArray(g.partyUids) ? g.partyUids : (Array.isArray(g.party) ? g.party : []);
    var sup = (g.supplies && typeof g.supplies === 'object') ? g.supplies : {};
    var roster = Array.isArray(g.roster) ? g.roster : [];
    var hasEquip = roster.some(function (h) {
      return h && h.equipment && Object.keys(h.equipment).some(function (k) { return Boolean(h.equipment[k]); });
    });
    var clearedRuns = Number(g.totalClears || (g.stats && g.stats.runsCleared) || 0);
    var inExp = Boolean(g.exp);
    var steps = [
      { id: 'squad_4', done: party.length >= 4, label: en ? 'Form 4-Hero Squad' : '编齐 4 人小队', tip: en ? 'Pick 4 heroes in Barracks' : '在兵营选满 4 名英雄' },
      { id: 'supplies_stocked', done: Number(sup.food != null ? sup.food : ((g.exp && g.exp.food != null) ? g.exp.food : 6)) >= 2 && Number(sup.torch != null ? sup.torch : (g.torches || 0)) >= 2, label: en ? 'Stock Food & Torches' : '备齐干粮与火把', tip: en ? 'Use 1-tap Supply Preset' : '一键应用补给预设' },
      { id: 'first_equip', done: hasEquip, label: en ? 'Equip or Forge Gear' : '穿戴或锻造装备', tip: en ? 'Check green ▲+ delta badges' : '查看绿色 ▲+ 提升徽章' },
      { id: 'first_expedition', done: inExp || clearedRuns > 0, label: en ? 'Embark on First Run' : '开启首次地牢远征', tip: en ? 'Trigger 48 elemental reactions' : '在战斗中触发 48 种元素反应' }
    ];
    var completedCount = steps.filter(function (s) { return s.done; }).length;
    return {
      completedCount: completedCount,
      totalCount: steps.length,
      allDone: completedCount === steps.length,
      dismissed: isOnboardingDismissed(),
      steps: steps
    };
  }

  function renderOnboardingStripHtml(checklist, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var cl = checklist || getOnboardingChecklist(null, en);
    if (cl.allDone || cl.dismissed) return '';
    var items = cl.steps.map(function (s) {
      return '<span class="dd-ob-step ' + (s.done ? 'done' : 'todo') + '" title="' + escHtml(s.tip) + '">' +
        (s.done ? '✅ ' : '○ ') + escHtml(s.label) + '</span>';
    }).join('');
    return '<div class="dd-ob-strip" data-ob-progress="' + cl.completedCount + '/' + cl.totalCount + '">' +
      '<span class="dd-ob-title">' + (en ? ('🧭 Quick Start ' + cl.completedCount + '/' + cl.totalCount) : ('🧭 新手启程 ' + cl.completedCount + '/' + cl.totalCount)) + '</span>' +
      '<div class="dd-ob-steps">' + items + '</div>' +
      '<button type="button" class="dd-ob-close" data-ob-dismiss="1" aria-label="dismiss">' + (en ? 'Hide' : '隐藏') + '</button>' +
      '</div>';
  }


  // ===== C10-1: ENDLESS / ABYSS ENDGAME CHALLENGE TIER TELEMETRY =====
  var ABYSS_CHALLENGE_TIERS = [
    { id: 'abyss_1', minDepth: 1, zh: '深渊入口', en: 'Abyss Threshold', rewardMul: 1.15, enemyHpMul: 1.1, enemyDmgMul: 1.05, stressPressurePct: 10,
      zhMod: '掉落×1.15 · 敌生命×1.10 · 压力+10%', enMod: 'Loot ×1.15 · Enemy HP ×1.10 · Stress +10%' },
    { id: 'abyss_2', minDepth: 3, zh: '裂隙深潜', en: 'Rift Descent', rewardMul: 1.35, enemyHpMul: 1.25, enemyDmgMul: 1.15, stressPressurePct: 20,
      zhMod: '掉落×1.35 · 敌生命×1.25 · 精英增援', enMod: 'Loot ×1.35 · Enemy HP ×1.25 · Elite Surge' },
    { id: 'abyss_3', minDepth: 6, zh: '虚空回响', en: 'Void Resonance', rewardMul: 1.65, enemyHpMul: 1.45, enemyDmgMul: 1.28, stressPressurePct: 30,
      zhMod: '掉落×1.65 · 双元素词缀敌群 · 压力+30%', enMod: 'Loot ×1.65 · Dual-Elem Foes · Stress +30%' },
    { id: 'abyss_4', minDepth: 10, zh: '灾厄无尽', en: 'Calamity Endless', rewardMul: 2.0, enemyHpMul: 1.7, enemyDmgMul: 1.42, stressPressurePct: 42,
      zhMod: '掉落×2.00 · 首领二阶段强化 · 传奇掉率飙升', enMod: 'Loot ×2.00 · Empowered Boss P2 · Mythic Surge' },
    { id: 'abyss_5', minDepth: 15, zh: '终焉神殿', en: 'Apex Sanctum', rewardMul: 2.5, enemyHpMul: 2.0, enemyDmgMul: 1.6, stressPressurePct: 55,
      zhMod: '掉落×2.50 · 终焉无尽试炼 · 满阶遗物保底', enMod: 'Loot ×2.50 · Apex Endless Trial · Relic Pity' }
  ];

  function getAbyssChallengeTier(depth, clears, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var d = Math.max(0, Math.floor(Number(depth) || 0));
    var c = Math.max(0, Math.floor(Number(clears) || 0));
    var effectiveDepth = Math.max(d, c > 0 ? 1 : 0);
    var active = ABYSS_CHALLENGE_TIERS[0];
    var nextTier = null;
    for (var i = 0; i < ABYSS_CHALLENGE_TIERS.length; i++) {
      if (effectiveDepth >= ABYSS_CHALLENGE_TIERS[i].minDepth) {
        active = ABYSS_CHALLENGE_TIERS[i];
        nextTier = ABYSS_CHALLENGE_TIERS[i + 1] || null;
      }
    }
    return {
      depth: d,
      clears: c,
      unlocked: effectiveDepth >= 1,
      tierId: active.id,
      label: en ? active.en : active.zh,
      modText: en ? active.enMod : active.zhMod,
      rewardMul: active.rewardMul,
      enemyHpMul: active.enemyHpMul,
      enemyDmgMul: active.enemyDmgMul,
      stressPressurePct: active.stressPressurePct,
      nextDepth: nextTier ? nextTier.minDepth : null,
      nextLabel: nextTier ? (en ? nextTier.en : nextTier.zh) : null
    };
  }

  function renderAbyssMilestoneBadgeHtml(depth, clears, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var info = getAbyssChallengeTier(depth, clears, en);
    var nextTxt = info.nextDepth
      ? (en ? (' · Next: Depth ' + info.nextDepth + ' (' + info.nextLabel + ')') : (' · 下一阶: 第' + info.nextDepth + '层(' + info.nextLabel + ')'))
      : (en ? ' · MAX APEX TIER' : ' · 已达终焉满阶');
    return '<div class="dd-abyss-badge" data-abyss-tier="' + info.tierId + '">' +
      '<span class="dd-ab-name">🌀 ' + escHtml(info.label) + ' (D' + info.depth + ')</span>' +
      '<span class="dd-ab-mod">' + escHtml(info.modText + nextTxt) + '</span>' +
      '</div>';
  }


  // ===== C7-2: RESPITE / CAMPFIRE RECOVERY PLANNER =====
  function computeRespiteRecoveryPlan(partyHeroes, supplies, torch, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var heroes = Array.isArray(partyHeroes) ? partyHeroes.filter(Boolean) : [];
    var bag = (supplies && typeof supplies === 'object') ? supplies : {};
    var curTorch = Math.max(0, Math.min(100, Number(torch == null ? 100 : torch)));
    var food = Math.max(0, Math.floor(Number(bag.food || 0)));
    var torches = Math.max(0, Math.floor(Number(bag.torch || 0)));
    var herbs = Math.max(0, Math.floor(Number(bag.herbs || 0)));
    var lowHpHeroes = 0;
    var highStressHeroes = 0;
    var diseasedHeroes = 0;
    var totalStress = 0;
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      var maxHp = Math.max(1, Number((h.stats && h.stats.maxHp) || h.maxHp || 50));
      var hp = Number(h.hp == null ? maxHp : h.hp);
      var st = Number(h.stress || 0);
      totalStress += st;
      if ((hp / maxHp) < 0.7) lowHpHeroes++;
      if (st >= 55) highStressHeroes++;
      if (Array.isArray(h.diseases) && h.diseases.length > 0) diseasedHeroes++;
    }
    var avgStress = heroes.length ? Math.round(totalStress / heroes.length) : 0;
    var recFood = (lowHpHeroes > 0 || highStressHeroes > 0) ? Math.min(food, Math.max(2, heroes.length)) : 0;
    var recTorch = (curTorch <= 50 && torches > 0) ? Math.min(torches, curTorch <= 25 ? 2 : 1) : 0;
    var recHerbs = (diseasedHeroes > 0 && herbs > 0) ? Math.min(herbs, diseasedHeroes) : 0;
    var projectedTorch = Math.min(100, curTorch + recTorch * 25);
    var projectedStressDrop = recFood >= heroes.length && heroes.length > 0 ? 12 : (recFood > 0 ? 6 : 0);
    var actions = [];
    if (recFood > 0) actions.push(en ? ('Spend ' + recFood + ' Food (+HP & -' + projectedStressDrop + ' Stress)') : ('消耗 ' + recFood + ' 份干粮（回血并降压 -' + projectedStressDrop + '）'));
    if (recTorch > 0) actions.push(en ? ('Light ' + recTorch + ' Torch (' + curTorch + '→' + projectedTorch + ')') : ('点燃 ' + recTorch + ' 支火把（亮度 ' + curTorch + '→' + projectedTorch + '）'));
    if (recHerbs > 0) actions.push(en ? ('Use ' + recHerbs + ' Herbs (Cleanse Disease)') : ('使用 ' + recHerbs + ' 份药草（净化疾病）'));
    if (!actions.length) actions.push(en ? 'Party stable — conserve supplies for deeper rooms' : '队伍状态稳健，建议保留补给应对深层房间');
    return {
      lowHpHeroes: lowHpHeroes,
      highStressHeroes: highStressHeroes,
      diseasedHeroes: diseasedHeroes,
      avgStress: avgStress,
      recommendedFood: recFood,
      recommendedTorch: recTorch,
      recommendedHerbs: recHerbs,
      projectedTorch: projectedTorch,
      projectedStressDrop: projectedStressDrop,
      needsRespite: (lowHpHeroes > 0 || highStressHeroes > 0 || curTorch <= 50 || diseasedHeroes > 0),
      actions: actions
    };
  }

  function renderRespitePlanHtml(plan, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var p = (plan && typeof plan === 'object') ? plan : computeRespiteRecoveryPlan([], {}, 100, en);
    var cls = p.needsRespite ? 'warn' : 'ok';
    var acts = Array.isArray(p.actions) ? p.actions : [];
    return '<div class="dd-respite-plan ' + cls + '">' +
      '<span class="dd-rp-title">' + (en ? '🏕️ Respite Advice: ' : '🏕️ 扎营休整建议：') + '</span>' +
      '<span class="dd-rp-body">' + escHtml(acts.join(' · ')) + '</span>' +
      '</div>';
  }


  // ===== C8-2: SQUAD ELEMENTAL SYNERGY & 48-REACTION COVERAGE ADVISOR =====
  var VALID_ELEM_SET = { burn: 1, shock: 1, freeze: 1, sunder: 1, poison: 1, bleed: 1, void: 1, curse: 1 };

  function computeSquadSynergySummary(partyHeroes, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var heroes = Array.isArray(partyHeroes) ? partyHeroes.filter(Boolean) : [];
    var elemMap = {};
    var hasHealer = false;
    var hasStressRelief = false;
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      var skills = Array.isArray(h.skills) ? h.skills : [];
      if (!skills.length && global.DD_HERO_BY_ID && typeof h.id === 'string' && h.id && Object.prototype.hasOwnProperty.call(global.DD_HERO_BY_ID, h.id) && global.DD_HERO_BY_ID[h.id]) {
        skills = global.DD_HERO_BY_ID[h.id].skills || [];
      }
      for (var j = 0; j < skills.length; j++) {
        var sk = skills[j];
        if (!sk) continue;
        if (sk.element && VALID_ELEM_SET[sk.element]) elemMap[sk.element] = 1;
        if (sk.type === 'heal' || sk.healMin > 0 || sk.healMax > 0) hasHealer = true;
        if (sk.stressHeal > 0) hasStressRelief = true;
        var efs = Array.isArray(sk.effects) ? sk.effects : [];
        for (var k = 0; k < efs.length; k++) {
          var ef = efs[k];
          if (!ef) continue;
          var _efAlias = { burn: 'burn', bleed: 'bleed', blight: 'poison', poison: 'poison', stun: 'shock', shock: 'shock', mark: 'curse', curse: 'curse', sunder: 'sunder', slow: 'freeze', freeze: 'freeze', blind: 'void', void: 'void', stress: 'curse' };
          var _efEl = ef.element ? (_efAlias[String(ef.element).toLowerCase()] || ef.element) : '';
          var _efTy = ef.type ? String(ef.type).toLowerCase() : '';
          var _efMapped = _efTy && _efAlias[_efTy] ? _efAlias[_efTy] : _efTy;
          if (_efEl && VALID_ELEM_SET[_efEl]) elemMap[_efEl] = 1;
          if (_efMapped && VALID_ELEM_SET[_efMapped]) elemMap[_efMapped] = 1;
          if (_efTy === 'hot' || _efTy === 'heal' || _efTy === 'healall') hasHealer = true;
          if (_efTy === 'sot' || _efTy === 'stress_heal' || _efTy === 'stressheal' || (_efTy === 'stress' && Number(ef.val) < 0)) hasStressRelief = true;
        }
      }
    }
    var elements = Object.keys(elemMap);
    var rxList = Array.isArray(global.DD_REACTIONS) ? global.DD_REACTIONS : [];
    var duals = [];
    var triples = [];
    for (var r = 0; r < rxList.length; r++) {
      var rx = rxList[r];
      var reqs = Array.isArray(rx && rx.req) ? rx.req : (Array.isArray(rx && rx.elems) ? rx.elems : []);
      if (reqs.length < 2) continue;
      var ok = reqs.every(function (e) { return Boolean(elemMap[e]); });
      if (!ok) continue;
      if (reqs.length === 2) duals.push(rx);
      else if (reqs.length >= 3) triples.push(rx);
    }
    var score = duals.length * 2 + triples.length * 4 + (hasHealer ? 4 : 0) + (hasStressRelief ? 3 : 0);
    var synergyTier = score >= 16 ? 'S' : (score >= 10 ? 'A' : (score >= 5 ? 'B' : 'C'));
    var topReactions = triples.slice(0, 2).concat(duals.slice(0, 3)).map(function (x) { return en ? (x.en || x.name) : x.name; });
    var advice = '';
    if (elements.length < 2) {
      advice = en ? 'Add a second elemental hero to unlock Dual/Triple reactions' : '建议补入第二种元素英雄以激活双/三元素反应连携';
    } else if (!hasHealer) {
      advice = en ? 'Strong elemental core — consider a HoT/Healer hero for sustain' : '元素连携良好，建议搭配持续治疗/奶妈提升续航';
    } else if (!hasStressRelief) {
      advice = en ? 'Balanced squad — pack extra Torches/Herbs or a SoT hero for stress' : '攻防均衡，深层建议搭配持续减压英雄或备足火把';
    } else {
      advice = en ? ('Synergy Ready: ' + duals.length + ' Dual + ' + triples.length + ' Triple reactions online') : ('连携完备：已激活 ' + duals.length + ' 种双元素 + ' + triples.length + ' 种三元素反应');
    }
    return {
      elements: elements,
      dualCount: duals.length,
      tripleCount: triples.length,
      topReactions: topReactions,
      hasHealer: hasHealer,
      hasStressRelief: hasStressRelief,
      synergyTier: synergyTier,
      advice: advice
    };
  }

  function renderSquadSynergyHtml(summary, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var s = (summary && typeof summary === 'object') ? summary : computeSquadSynergySummary([], en);
    var topRx = Array.isArray(s.topReactions) ? s.topReactions : [];
    var rxPreview = topRx.length ? (' · ⚡ ' + topRx.join(' / ')) : '';
    var comboHint = '';
    try {
      var planner = global && typeof global.planPartyReactionCombos === 'function' ? global.planPartyReactionCombos : null;
      var pHeroes = (global.G && Array.isArray(global.G.party) && Array.isArray(global.G.roster))
        ? global.G.party.map(function (uid) { return global.G.roster.find(function (h) { return h && (h.uid === uid || h.id === uid); }); }).filter(Boolean)
        : [];
      var planned = (planner && pHeroes.length >= 2) ? planner(pHeroes, 1) : [];
      if (planned && planned.length && planned[0].chainTextZh) {
        comboHint = '<div class="dd-syn-combo" style="width:100%;margin-top:3px;font-size:10.5px;color:#fde68a;">🧭 ' + escHtml((en ? 'Top Combo: ' : '推荐连招：') + planned[0].chainTextZh) + '</div>';
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    var safeTier = escHtml(String(s.synergyTier || 'C'));
    return '<div class="dd-synergy-strip tier-' + safeTier + '">' +
      '<span class="dd-syn-tier">' + (en ? ('Synergy ' + safeTier) : ('连携评级 ' + safeTier)) + '</span>' +
      '<span class="dd-syn-meta">' + escHtml(String(s.advice || '') + rxPreview) + '</span>' +
      comboHint +
      '</div>';
  }


  // ===== C9-3: SAFE QUICK-ACTION KEYBINDING & ERGONOMICS =====
  function resolveQuickActionKeybinding(key, ctx) {
    var c = ctx || {};
    if (c.isTyping || c.ctrlKey || c.metaKey || c.altKey) return null;
    var k = String(key || '').toLowerCase();
    if (k === '1' || k === '2' || k === '3' || k === '4') {
      return { action: 'skill_slot', index: Number(k) - 1 };
    }
    if (k === 't') return { action: 'light_torch' };
    if (k === 'c') return { action: 'toggle_rx_codex' };
    if (k === 'escape') return { action: 'close_modal' };
    return null;
  }

  function bindQuickActionShortcuts() {
    if (typeof document === 'undefined' || global.__ddC9ShortcutsBound) return false;
    global.__ddC9ShortcutsBound = true;
    document.addEventListener('keydown', function (ev) {
      var tag = ev && ev.target && ev.target.tagName ? String(ev.target.tagName).toUpperCase() : '';
      var isTyping = (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(ev && ev.target && ev.target.isContentEditable));
      var act = resolveQuickActionKeybinding(ev && ev.key, {
        isTyping: isTyping,
        ctrlKey: Boolean(ev && ev.ctrlKey),
        metaKey: Boolean(ev && ev.metaKey),
        altKey: Boolean(ev && ev.altKey)
      });
      if (!act) return;
      var _hasOpenModal = function (excludeId) {
        var mids = ['confirmActionModal', 'ddHotkeyOverlay', 'ddChangelogFunnelModal', 'ddShareCardModal', 'ddFeedbackModal', 'unitDetailModal', 'glossaryModal', 'settingsModal', 'fullMapModal', 'equipScreenView', 'battleReportModal'];
        for (var i = 0; i < mids.length; i++) {
          if (excludeId && mids[i] === excludeId) continue;
          var el = document.getElementById(mids[i]);
          if (!el || !el.classList) continue;
          if (mids[i] === 'ddFeedbackModal') { if (el.classList.contains('open')) return true; }
          else if (!el.classList.contains('hidden') && el.style.display !== 'none') return true;
        }
        return false;
      };
      if (act.action === 'light_torch') {
        if ((ev && ev.defaultPrevented) || _hasOpenModal()) return;
        var tb = document.getElementById('btnStageTorch');
        if (tb && tb.offsetParent !== null) { tb.click(); if (ev && typeof ev.preventDefault === 'function') ev.preventDefault(); }
      } else if (act.action === 'toggle_rx_codex') {
        var gm = document.getElementById('glossaryModal');
        if (gm && !gm.classList.contains('hidden')) {
          gm.classList.add('hidden');
          if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
        } else if (!_hasOpenModal('glossaryModal')) {
          var _gStage = document.getElementById('btnGlossaryStage');
          var _gHamlet = document.getElementById('btnGlossaryHamlet');
          var btn = (_gStage && _gStage.offsetParent !== null) ? _gStage : (_gHamlet && _gHamlet.offsetParent !== null ? _gHamlet : null);
          if (btn) { btn.click(); if (ev && typeof ev.preventDefault === 'function') ev.preventDefault(); }
        }
      } else if (act.action === 'skill_slot') {
        if ((ev && ev.defaultPrevented) || _hasOpenModal()) return;
        var skBtns = document.querySelectorAll('#hudSkillRow [data-sk]');
        var skBtn = skBtns && skBtns[act.index];
        if (skBtn && !skBtn.disabled && skBtn.dataset.usable !== '0') { skBtn.click(); if (ev && typeof ev.preventDefault === 'function') ev.preventDefault(); }
      } else if (act.action === 'close_modal') {
        if (ev && ev.defaultPrevented) return;
        var _cm = document.getElementById('confirmActionModal');
        if (_cm && !_cm.classList.contains('hidden')) {
          if (typeof window.closeConfirmModal === 'function') window.closeConfirmModal();
          else _cm.classList.add('hidden');
          if (ev) { ev.preventDefault(); ev.stopImmediatePropagation(); }
          return;
        }
        var modalIds = ['unitDetailModal', 'glossaryModal', 'settingsModal', 'fullMapModal'];
        for (var mi = 0; mi < modalIds.length; mi++) {
          var mEl = document.getElementById(modalIds[mi]);
          if (mEl && mEl.classList && !mEl.classList.contains('hidden')) {
            mEl.classList.add('hidden');
            break;
          }
        }
      }
    });
    return true;
  }


  // ===== C10-2: META-COLLECTION CODEX PROGRESS =====
  function computeMetaCollectionProgress(state, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var g = state || global.G || {};
    var roster = Array.isArray(g.roster) ? g.roster : [];
    var heroIds = {};
    for (var i = 0; i < roster.length; i++) {
      if (roster[i] && roster[i].id) heroIds[roster[i].id] = 1;
    }
    var heroesUnlocked = Math.min(15, Object.keys(heroIds).length);
    var setIds = {};
    var vault = Array.isArray(g.vault) ? g.vault : [];
    var equipDb = global.DD_EQUIP_BY_ID || {};
    for (var v = 0; v < vault.length; v++) {
      var it = typeof vault[v] === 'string' ? equipDb[vault[v]] : vault[v];
      if (it && it.setId) setIds[it.setId] = 1;
    }
    for (var r = 0; r < roster.length; r++) {
      var eq = roster[r] && roster[r].equipment;
      if (!eq) continue;
      Object.keys(eq).forEach(function (sl) {
        var eItem = typeof eq[sl] === 'string' ? equipDb[eq[sl]] : eq[sl];
        if (eItem && eItem.setId) setIds[eItem.setId] = 1;
      });
    }
    if (Array.isArray(g.discoveredSets)) {
      g.discoveredSets.forEach(function (sid) { if (sid) setIds[sid] = 1; });
    }
    var setsCollected = Math.min(36, Object.keys(setIds).length);
    function _sInt(v, defV, minV, maxV) {
      if (v === null || v === undefined || v === '') return defV;
      var n = Number(v);
      if (!Number.isFinite(n)) return defV;
      var i = Math.floor(n);
      if (i < minV) return minV;
      if (maxV !== undefined && i > maxV) return maxV;
      return i;
    }
    var rxDiscovered = Array.isArray(g.discoveredReactions)
      ? Math.min(48, new Set(g.discoveredReactions).size)
      : _sInt(g.reactionsDiscoveredCount, 0, 0, 48);
    var abyssDepth = _sInt((g.abyssMaxDepth !== undefined && g.abyssMaxDepth !== null) ? g.abyssMaxDepth : (g.stats && g.stats.abyssMaxDepth), 0, 0, 15);
    var pct = Math.round(((heroesUnlocked / 15) + (setsCollected / 36) + (rxDiscovered / 48) + (abyssDepth / 15)) / 4 * 100);
    var rankLabel = en
      ? (pct >= 90 ? 'Apex Grandmaster' : (pct >= 65 ? 'Abyss Conqueror' : (pct >= 40 ? 'Elemental Savant' : (pct >= 15 ? 'Dungeon Veteran' : 'Apprentice Delver'))))
      : (pct >= 90 ? '终焉宗师' : (pct >= 65 ? '深渊征服者' : (pct >= 40 ? '元素秘术师' : (pct >= 15 ? '地牢老兵' : '见习探险家'))));
    return {
      heroes: { current: heroesUnlocked, total: 15 },
      sets: { current: setsCollected, total: 36 },
      reactions: { current: rxDiscovered, total: 48 },
      abyssDepth: { current: abyssDepth, total: 15 },
      completionPct: pct,
      rankLabel: rankLabel
    };
  }

  function renderMetaCollectionHtml(progress, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var p = progress || computeMetaCollectionProgress(null, en);
    return '<div class="dd-meta-codex" data-meta-pct="' + p.completionPct + '">' +
      '<span class="dd-mc-rank">🏆 ' + escHtml(p.rankLabel) + ' (' + p.completionPct + '%)</span>' +
      '<span class="dd-mc-pill">' + (en ? 'Heroes ' : '英雄 ') + p.heroes.current + '/15</span>' +
      '<span class="dd-mc-pill">' + (en ? 'Sets ' : '套装 ') + p.sets.current + '/' + ((global.DDSetMechs && global.DDSetMechs.REGION_SET_MECHS) ? (Object.keys(global.DDSetMechs.REGION_SET_MECHS).length * 2) : 42) + '</span>' +
      '<span class="dd-mc-pill">' + (en ? 'Reactions ' : '反应 ') + p.reactions.current + '/48</span>' +
      '<span class="dd-mc-pill">' + (en ? 'Abyss D' : '深渊 D') + p.abyssDepth.current + '/15</span>' +
      '</div>';
  }


  // ===== C10-3: EXPEDITION AFTER-ACTION SUMMARY & NEXT-TIER PREVIEW =====
  function _safeBoundedInt(val, defVal, minVal, maxVal) {
    if (val === null || val === undefined || val === '') return defVal;
    var n = Number(val);
    if (!Number.isFinite(n)) return defVal;
    var i = Math.floor(n);
    if (i < minVal) return minVal;
    if (maxVal !== undefined && i > maxVal) return maxVal;
    return i;
  }

  function recordAbyssDepthProgress(depth) {
    var g = global.G;
    if (!g || typeof g !== 'object') return 0;
    var d = _safeBoundedInt(depth, 0, 0, 99);
    var prev = _safeBoundedInt(g.abyssMaxDepth, 0, 0, 99);
    if (d > prev) g.abyssMaxDepth = d;
    return Math.max(prev, d);
  }

  function buildExpeditionAfterActionSummary(runStats, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var r = (runStats && typeof runStats === 'object') ? runStats : {};
    var victory = Boolean(r.victory);
    var gold = _safeBoundedInt(r.gold, 0, 0, 9999999);
    var ore = _safeBoundedInt(r.ore, 0, 0, 9999999);
    var heirlooms = _safeBoundedInt(r.heirlooms, 0, 0, 9999999);
    var reactions = _safeBoundedInt(r.reactionsTriggered, 0, 0, 9999);
    var deaths = _safeBoundedInt(r.deaths, 0, 0, 4);
    var depth = _safeBoundedInt(r.abyssDepth, 0, 0, 99);
    var clears = _safeBoundedInt(r.clears, victory ? 1 : 0, 0, 9999);
    var abyss = getAbyssChallengeTier(depth, clears, en);
    var score = (victory ? 50 : 15) + Math.min(25, reactions * 3) + Math.min(20, depth * 2) - deaths * 18;
    var grade = score >= 80 ? 'S' : (score >= 60 ? 'A' : (score >= 40 ? 'B' : 'C'));
    var headline = victory
      ? (en ? ('🏆 Expedition Cleared · Grade ' + grade) : ('🏆 远征凯旋 · 战绩评级 ' + grade))
      : (en ? ('🛡️ Tactical Retreat · Grade ' + grade) : ('🛡️ 战略撤退 · 战绩评级 ' + grade));
    return {
      victory: victory,
      grade: grade,
      headline: headline,
      gold: gold,
      ore: ore,
      heirlooms: heirlooms,
      reactionsTriggered: reactions,
      deaths: deaths,
      abyssTier: abyss
    };
  }

  function renderAfterActionSummaryHtml(summary, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var s = (summary && typeof summary === 'object') ? summary : buildExpeditionAfterActionSummary({}, en);
    var ab = (s.abyssTier && typeof s.abyssTier === 'object') ? s.abyssTier : { depth: 0, clears: 0 };
    var safeGrade = escHtml(String(s.grade || 'B'));
    var gVal = Number.isFinite(Number(s.gold)) ? Math.round(Number(s.gold)) : 0;
    var oVal = Number.isFinite(Number(s.ore)) ? Math.round(Number(s.ore)) : 0;
    var hVal = Number.isFinite(Number(s.heirlooms)) ? Math.round(Number(s.heirlooms)) : 0;
    var rxVal = Number.isFinite(Number(s.reactionsTriggered)) ? Math.round(Number(s.reactionsTriggered)) : 0;
    return '<div class="dd-after-action" data-grade="' + safeGrade + '">' +
      '<div class="dd-aa-head">' + escHtml(String(s.headline || '')) + '</div>' +
      '<div class="dd-aa-stats">' +
        '<span>💰 ' + gVal + 'G</span>' +
        '<span>⚒️ ' + oVal + '</span>' +
        '<span>🏛️ ' + hVal + '</span>' +
        '<span>⚡ ' + (en ? (rxVal + ' Reactions') : ('触发反应 ' + rxVal + ' 次')) + '</span>' +
      '</div>' +
      renderAbyssMilestoneBadgeHtml(ab.depth || 0, ab.clears || 0, en) +
    '</div>';
  }

  function syncSetPreviews() {
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
    syncBlacksmithSetPreviews();
    syncPaperdollSetProgress();
    mountStageToolsMoreButton();
    mountReactionCodex();
    syncExpeditionReadinessStrip();
    bindQuickActionShortcuts();
  }

  function recordDiscoveredReaction(rxKey) {
    var g = global.G;
    if (!g || typeof g !== 'object') return false;
    var key = rxKey ? String(rxKey).trim() : '';
    if (!key) return false;
    if (!Array.isArray(g.discoveredReactions)) g.discoveredReactions = [];
    if (g.discoveredReactions.indexOf(key) === -1 && g.discoveredReactions.length < 48) {
      g.discoveredReactions.push(key);
      return true;
    }
    return false;
  }

  if (global.DDEvents && typeof global.DDEvents.on === 'function') {
    global.DDEvents.on('stage:rendered', function () { syncDungeonTensionHud(); });
    global.DDEvents.on('combat:walk', function () { setTimeout(syncDungeonTensionHud, 40); });
    global.DDEvents.on('combat:stress', function () { syncDungeonTensionHud(); });
    global.DDEvents.on('log:add', function () { syncDungeonTensionHud(); });
    global.DDEvents.on('combat:reaction', function (p) { if (p && (p.rxId || p.name || (p.u && p.u.lastReaction))) recordDiscoveredReaction(p.rxId || p.name || p.u.lastReaction); });
    global.DDEvents.on('banner:show', function (p) { if (global.G && global.G.exp && global.G.exp.abyssDepth) recordAbyssDepthProgress(global.G.exp.abyssDepth); });
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('change', function (ev) {
      var t = ev && ev.target;
      if (t && (t.id === 'bsCraftSetSelect' || t.id === 'bsInfuseSetSelect')) syncBlacksmithSetPreviews();
    }, true);
    document.addEventListener('click', function (ev) {
      var t = ev && ev.target && ev.target.closest ? ev.target.closest('.nav-pill, .bs-tab-btn, [data-bs-hero], [data-eq-hero], [data-pd-slot], [data-pd-unequip], [data-wear], .eq-equip-btns button, #btnBsOpenEquip, #btnAutoEquipSet, #btnEqUnequipAll, #btnBsCraft, #btnBsInfuse, #btnDungeonEquip, #btnQuickLaunch, #btnGlossaryHamlet, #btnGlossaryStage') : null;
      if (t) setTimeout(syncSetPreviews, 30);
    }, true);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(syncSetPreviews, 80); });
    else setTimeout(syncSetPreviews, 80);
  }

  function computeSupplyRunwayForecast(expState, forceEn) {
    var s = (expState && typeof expState === 'object') ? expState : {};
    var rem = _safeBoundedInt(s.remainingRooms, 0, 0, 999);
    var food = _safeBoundedInt(s.food, 0, 0, 999);
    var torches = _safeBoundedInt(s.torches, 0, 0, 999);
    var torch = _safeBoundedInt(s.torch, 75, 0, 100);
    var alive = _safeBoundedInt(s.partyAlive, 4, 1, 4);
    var diff = String(s.difficultyId || 'apprentice');
    var drainPerRoom = diff === 'darkest' ? 16 : (diff === 'champion' ? 14 : 11);
    var totalLight = torch + torches * 25;
    var torchRunwayRooms = Math.floor(totalLight / drainPerRoom);
    var foodRunwayRooms = Math.floor((food / alive) * 3);
    var minRunway = Math.min(torchRunwayRooms, foodRunwayRooms);
    var riskLevel = 'safe';
    if ((torch <= 25 && torches <= 0) || (rem > 0 && minRunway < Math.max(1, Math.ceil(rem * 0.5)))) {
      riskLevel = 'critical';
    } else if (rem > 0 && minRunway < rem) {
      riskLevel = 'tight';
    }
    var recommendRetreat = riskLevel === 'critical' && rem >= 2;
    var summaryZh = riskLevel === 'critical'
      ? ('⚠️ 补给告急：火把续航 ' + torchRunwayRooms + ' 房 / 食物续航 ' + foodRunwayRooms + ' 房（剩余 ' + rem + ' 房），建议优先撤退或扎营！')
      : (riskLevel === 'tight'
        ? ('🕯️ 补给偏紧：火把续航 ' + torchRunwayRooms + ' 房 / 食物续航 ' + foodRunwayRooms + ' 房（剩余 ' + rem + ' 房），注意控光。')
        : ('✅ 补给充裕：火把续航 ' + torchRunwayRooms + ' 房 / 食物续航 ' + foodRunwayRooms + ' 房，可稳步推进。'));
    var summaryEn = riskLevel === 'critical'
      ? ('⚠️ Critical supplies: Torch ' + torchRunwayRooms + ' rm / Food ' + foodRunwayRooms + ' rm (' + rem + ' left). Consider camp or retreat!')
      : (riskLevel === 'tight'
        ? ('🕯️ Tight supplies: Torch ' + torchRunwayRooms + ' rm / Food ' + foodRunwayRooms + ' rm (' + rem + ' left).')
        : ('✅ Supplies healthy: Torch ' + torchRunwayRooms + ' rm / Food ' + foodRunwayRooms + ' rm.'));
    return {
      remainingRooms: rem,
      torchRunwayRooms: torchRunwayRooms,
      foodRunwayRooms: foodRunwayRooms,
      riskLevel: riskLevel,
      recommendRetreat: recommendRetreat,
      summaryZh: summaryZh,
      summaryEn: summaryEn
    };
  }

  function diagnosePartyBuildGaps(partyHeroes, forceEn) {
    var heroes = Array.isArray(partyHeroes) ? partyHeroes.filter(Boolean) : [];
    var hasHeal = false, hasStressHeal = false, hasFrontline = false, hasBacklineReach = false;
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      var st = h.stats || {};
      if ((Number(st.maxHp) || 0) >= 46 || (Number(st.prot) || 0) >= 10) hasFrontline = true;
      var sks = Array.isArray(h.skills) ? h.skills : [];
      for (var j = 0; j < sks.length; j++) {
        var sk = sks[j];
        if (!sk) continue;
        if (sk.type === 'heal' || (Number(sk.healMin) || 0) > 0 || sk.hot) hasHeal = true;
        if ((Number(sk.stressHeal) || 0) > 0 || sk.sot) hasStressHeal = true;
        if (sk.guard || sk.taunt) hasFrontline = true;
        var isOffense = (sk.type === 'attack' || sk.type === 'melee' || sk.type === 'ranged' || (Number(sk.dmgMax) || 0) > 0);
        if (isOffense && Array.isArray(sk.targetRanks) && (sk.targetRanks.indexOf(3) !== -1 || sk.targetRanks.indexOf(4) !== -1)) {
          hasBacklineReach = true;
        }
        if (Array.isArray(sk.effects)) {
          for (var ei = 0; ei < sk.effects.length; ei++) {
            var ef = sk.effects[ei];
            var et = ef && String(ef.type || '').toLowerCase();
            if (et === 'heal' || et === 'hot' || et === 'healall') hasHeal = true;
            if (et === 'stressheal' || et === 'sot' || et === 'stress_heal' || (et === 'stress' && Number(ef.val) < 0)) hasStressHeal = true;
            if (et === 'guard' || et === 'taunt' || et === 'riposte') hasFrontline = true;
          }
        }
      }
    }
    var covered = [];
    var gaps = [];
    var tipsZh = [];
    var tipsEn = [];
    if (hasHeal) covered.push('heal');
    else { gaps.push('heal'); tipsZh.push('缺少治疗续航（建议编入海螺牧师/种子德鲁伊等回血位）'); tipsEn.push('Missing HP sustain (add a healer or HoT hero)'); }
    if (hasStressHeal) covered.push('stress_heal');
    else { gaps.push('stress_heal'); tipsZh.push('缺少减压手段（高难长图易折磨，建议补入吟游/减压位）'); tipsEn.push('Missing stress heal (high risk of affliction)'); }
    if (hasFrontline) covered.push('frontline');
    else { gaps.push('frontline'); tipsZh.push('前排坦度偏薄（建议配置高血/高甲或守护坦克）'); tipsEn.push('Thin frontline (add a tank or guard hero)'); }
    if (hasBacklineReach) covered.push('backline_reach');
    else { gaps.push('backline_reach'); tipsZh.push('缺乏 3/4 号位后排切杀手段（敌方压力怪难以及时清理）'); tipsEn.push('No rank 3-4 reach (enemy backline stress dealers unchecked)'); }
    var score = Math.round((covered.length / 4) * 100);
    return {
      score: score,
      covered: covered,
      gaps: gaps,
      readyForChampion: heroes.length >= 4 && gaps.length === 0,
      tipsZh: tipsZh,
      tipsEn: tipsEn
    };
  }

  var _MATCHUP_RES_META = {
    bleed:  { zh: '🩸流血', en: 'Bleed' },
    blight: { zh: '☠️剧毒', en: 'Blight' },
    burn:   { zh: '🔥灼烧', en: 'Burn' },
    stun:   { zh: '💫眩晕', en: 'Stun' },
    debuff: { zh: '🔮减益', en: 'Debuff' },
    move:   { zh: '💨位移', en: 'Move' }
  };

  function computeRegionMatchupAdvice(partyHeroes, regionId, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var byReg = (typeof global !== 'undefined' && global.DD_MONSTERS_BY_REGION && typeof global.DD_MONSTERS_BY_REGION === 'object')
      ? global.DD_MONSTERS_BY_REGION : null;
    var rid = (typeof regionId === 'string' && byReg && Object.prototype.hasOwnProperty.call(byReg, regionId)) ? regionId : '';
    var mobs = rid ? byReg[rid] : [];
    if (!Array.isArray(mobs) || !mobs.length) return null;

    var keys = ['bleed', 'blight', 'burn', 'stun', 'debuff', 'move'];
    var sums = { bleed: 0, blight: 0, burn: 0, stun: 0, debuff: 0, move: 0 };
    var cnt = 0;
    for (var i = 0; i < mobs.length; i++) {
      var m = mobs[i];
      if (!m || !m.res || typeof m.res !== 'object') continue;
      cnt++;
      for (var k = 0; k < keys.length; k++) {
        var rk = keys[k];
        var v = Number(m.res[rk]);
        sums[rk] += Number.isFinite(v) ? v : 35;
      }
    }
    if (!cnt) return null;
    var avgRes = {};
    var sortedRes = [];
    for (var k2 = 0; k2 < keys.length; k2++) {
      var rk2 = keys[k2];
      avgRes[rk2] = Math.round(sums[rk2] / cnt);
      sortedRes.push({ key: rk2, val: avgRes[rk2] });
    }
    sortedRes.sort(function (a, b) { return a.val - b.val; });
    var regionWeakest = sortedRes.slice(0, 2);

    var partyChannels = Object.create(null);
    var heroes = Array.isArray(partyHeroes) ? partyHeroes.filter(Boolean) : [];
    for (var hi = 0; hi < heroes.length; hi++) {
      var sks = Array.isArray(heroes[hi].skills) ? heroes[hi].skills : [];
      for (var si = 0; si < sks.length; si++) {
        var sk = sks[si];
        if (!sk) continue;
        var el = String(sk.element || sk.elem || '').toLowerCase();
        if (el === 'bleed' || sk.bleed) partyChannels.bleed = true;
        if (el === 'poison' || el === 'blight' || sk.blight || sk.poison) partyChannels.blight = true;
        if (el === 'burn' || el === 'fire' || sk.burn) partyChannels.burn = true;
        if (sk.stun || sk.stunChance) partyChannels.stun = true;
        if (el === 'curse' || el === 'sunder' || sk.debuff) partyChannels.debuff = true;
        if (sk.push || sk.pull || sk.shuffle) partyChannels.move = true;
        if (Array.isArray(sk.effects)) {
          for (var ei = 0; ei < sk.effects.length; ei++) {
            var et = sk.effects[ei] && String(sk.effects[ei].type || '').toLowerCase();
            if (et === 'bleed') partyChannels.bleed = true;
            else if (et === 'poison' || et === 'blight') partyChannels.blight = true;
            else if (et === 'burn' || et === 'fire') partyChannels.burn = true;
            else if (et === 'stun') partyChannels.stun = true;
            else if (et === 'curse' || et === 'sunder' || et === 'debuff') partyChannels.debuff = true;
            else if (et === 'push' || et === 'pull' || et === 'shuffle') partyChannels.move = true;
          }
        }
      }
    }

    var exploited = [];
    var resisted = [];
    for (var k3 = 0; k3 < keys.length; k3++) {
      var ch = keys[k3];
      if (!partyChannels[ch]) continue;
      if (avgRes[ch] <= 35) exploited.push({ key: ch, avgRes: avgRes[ch] });
      else if (avgRes[ch] >= 55) resisted.push({ key: ch, avgRes: avgRes[ch] });
    }
    var grade = (resisted.length > 0 && exploited.length === 0) ? 'resisted'
      : (exploited.length > 0 ? 'advantaged' : 'neutral');

    var fmtList = function (arr, isE) {
      return arr.map(function (x) {
        var meta = _MATCHUP_RES_META[x.key] || { zh: x.key, en: x.key };
        return (isE ? meta.en : meta.zh) + '(' + (x.avgRes != null ? x.avgRes : x.val) + '%)';
      }).join(' / ');
    };
    var tipZh = grade === 'advantaged'
      ? ('🎯 区域克制优势：队伍命中弱抗 ' + fmtList(exploited, false) + (resisted.length ? (' · 注意高抗 ' + fmtList(resisted, false)) : ''))
      : (grade === 'resisted'
        ? ('⚠️ 区域高抗预警：队伍主力被抵抗 ' + fmtList(resisted, false) + ' · 建议改带 ' + fmtList(regionWeakest, false))
        : ('🧭 区域抗性参考：本区最弱抗性为 ' + fmtList(regionWeakest, false)));
    var tipEn = grade === 'advantaged'
      ? ('🎯 Matchup Advantage: Exploits ' + fmtList(exploited, true) + (resisted.length ? (' · Watch resisted ' + fmtList(resisted, true)) : ''))
      : (grade === 'resisted'
        ? ('⚠️ High Resistance Warning: Resisted ' + fmtList(resisted, true) + ' · Bring ' + fmtList(regionWeakest, true))
        : ('🧭 Region Intel: Weakest resists are ' + fmtList(regionWeakest, true)));

    return {
      regionId: rid,
      monsterCount: cnt,
      avgRes: avgRes,
      regionWeakest: regionWeakest,
      exploitedWeaknesses: exploited,
      resistedWarnings: resisted,
      grade: grade,
      tipZh: tipZh,
      tipEn: tipEn,
      tip: en ? tipEn : tipZh
    };
  }

  function renderRegionMatchupHtml(matchup, forceEn) {
    if (!matchup || !matchup.tip) return '';
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var color = matchup.grade === 'advantaged' ? '#86efac' : (matchup.grade === 'resisted' ? '#fca5a5' : '#bae6fd');
    var border = matchup.grade === 'advantaged' ? 'rgba(74,222,128,0.42)' : (matchup.grade === 'resisted' ? 'rgba(248,113,113,0.45)' : 'rgba(56,189,248,0.38)');
    return '<div class="dd-region-matchup-strip" data-matchup-grade="' + matchup.grade + '" style="margin-top:4px;padding:4px 8px;border-radius:8px;background:rgba(15,12,30,0.78);border:1px solid ' + border + ';color:' + color + ';font-size:11px;line-height:1.4;">' +
      escHtml(en ? matchup.tipEn : matchup.tipZh) +
      '</div>';
  }

  var _ALL_10_SLOTS = ['weapon_l', 'weapon_r', 'hat', 'clothes', 'pants', 'shoes', 'bracer', 'acc_l', 'acc_r', 'acc_c'];
  var _SLOT_LABELS_ZH = {
    weapon_l: '主手武器', weapon_r: '副手护具', hat: '头饰', clothes: '胸甲', pants: '护腿',
    shoes: '战靴', bracer: '护腕', acc_l: '左戒', acc_r: '右佩', acc_c: '核心护符'
  };

  function recommendNextGearUpgradeStep(hero, vaultItems, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var eqById = (typeof global !== 'undefined' && global.DD_EQUIP_BY_ID) ? global.DD_EQUIP_BY_ID : {};
    var eqMap = (hero && hero.equipment && typeof hero.equipment === 'object') ? hero.equipment : {};
    var enhMap = (hero && hero.enhanceMap && typeof hero.enhanceMap === 'object') ? hero.enhanceMap : {};
    var vault = Array.isArray(vaultItems) ? vaultItems : ((global.G && Array.isArray(global.G.vault)) ? global.G.vault : []);

    var resolveItem = function (raw) {
      if (!raw) return null;
      if (typeof raw === 'string') return Object.prototype.hasOwnProperty.call(eqById, raw) ? eqById[raw] : null;
      return (typeof raw === 'object') ? raw : null;
    };

    var emptySlots = [];
    var impCounts = Object.create(null);
    var dupImpId = null;
    var lowCraft3 = null;
    var lowCraft5 = null;
    var infusedCnt = 0;
    var infusableBoss = null;

    for (var i = 0; i < _ALL_10_SLOTS.length; i++) {
      var sl = _ALL_10_SLOTS[i];
      var it = resolveItem(eqMap[sl]);
      if (!it) {
        emptySlots.push(sl);
        continue;
      }
      if (it.implicitId) {
        impCounts[it.implicitId] = (impCounts[it.implicitId] || 0) + 1;
        if (impCounts[it.implicitId] >= 2 && !dupImpId) dupImpId = it.implicitId;
      }
      if (it.isCrafted) {
        var lv = _safeBoundedInt(it.enhanceLv != null ? it.enhanceLv : enhMap[it.id], 0, 0, 5);
        if (lv < 3 && !lowCraft3) lowCraft3 = { slot: sl, lv: lv };
        else if (lv < 5 && !lowCraft5) lowCraft5 = { slot: sl, lv: lv };
      } else if (!it.isClassRelic) {
        if (it.infusedSetId) infusedCnt++;
        else if ((it.rarity === 'mythic' || it.rarity === 'legendary') && !infusableBoss) infusableBoss = { slot: sl, name: it.zh || it.name || sl };
      }
    }

    if (emptySlots.length > 0) {
      var firstEmpty = emptySlots[0];
      var vaultMatch = null;
      for (var v = 0; v < vault.length; v++) {
        var vit = resolveItem(vault[v]);
        if (vit && vit.slot === firstEmpty && (!vit.heroRestrict || !hero || vit.heroRestrict === hero.id)) {
          vaultMatch = vit;
          break;
        }
      }
      var slZh = _SLOT_LABELS_ZH[firstEmpty] || firstEmpty;
      if (vaultMatch) {
        return {
          action: 'equip_empty',
          slot: firstEmpty,
          textZh: '仓库已有「' + slZh + '」闲置装备，建议立刻穿戴补齐空槽',
          textEn: 'Equip available ' + firstEmpty + ' gear from vault to fill empty slot'
        };
      }
      return {
        action: 'fill_empty',
        slot: firstEmpty,
        textZh: '「' + slZh + '」槽位为空（共缺 ' + emptySlots.length + ' 槽），建议铁匠铺定向镇锻补齐',
        textEn: 'Forge or loot ' + firstEmpty + ' (' + emptySlots.length + ' empty slots)'
      };
    }

    if (dupImpId) {
      return {
        action: 'dedupe_implicit',
        implicitId: dupImpId,
        textZh: '检测到重复 Boss 原生基底（同基底不叠加），建议换装其他区域 Boss 掉落',
        textEn: 'Duplicate regional Boss implicit detected (non-stacking) — swap one for another region'
      };
    }

    if (lowCraft3) {
      var s3 = _SLOT_LABELS_ZH[lowCraft3.slot] || lowCraft3.slot;
      return {
        action: 'enhance_to_3',
        slot: lowCraft3.slot,
        textZh: '优先将镇锻「' + s3 + '」(+' + lowCraft3.lv + ') 强化至 +3 解锁淬火共鸣里程碑',
        textEn: 'Upgrade crafted ' + lowCraft3.slot + ' (+' + lowCraft3.lv + ') to +3 milestone'
      };
    }

    if (infusableBoss && infusedCnt < 2) {
      var sb = _SLOT_LABELS_ZH[infusableBoss.slot] || infusableBoss.slot;
      return {
        action: 'soul_infuse',
        slot: infusableBoss.slot,
        textZh: '可对「' + sb + '」Boss 散件进行 🔮 秘法注魂（已注魂 ' + infusedCnt + '/2）以激活高阶套装',
        textEn: 'Soul-Infuse Boss ' + infusableBoss.slot + ' (' + infusedCnt + '/2 used) to bridge set bonus'
      };
    }

    if (lowCraft5) {
      var s5 = _SLOT_LABELS_ZH[lowCraft5.slot] || lowCraft5.slot;
      return {
        action: 'enhance_to_5',
        slot: lowCraft5.slot,
        textZh: '冲刺将镇锻「' + s5 + '」(+' + lowCraft5.lv + ') 强化至 +5 解锁宗师淬炼天花板',
        textEn: 'Masterwork crafted ' + lowCraft5.slot + ' (+' + lowCraft5.lv + ') to +5 ceiling'
      };
    }

    return {
      action: 'endgame_complete',
      slot: null,
      textZh: '10 槽配装已达毕业水准，可挑战至暗/深渊高阶并追求 95%+ 满roll词条',
      textEn: 'All 10 slots endgame-ready — push Darkest/Abyss for 95%+ top rolls'
    };
  }

  function computeThreeRouteReadiness(hero) {
    var eqById = (typeof global !== 'undefined' && global.DD_EQUIP_BY_ID) ? global.DD_EQUIP_BY_ID : {};
    var eqMap = (hero && hero.equipment && typeof hero.equipment === 'object') ? hero.equipment : {};
    var craftedCount = 0, infusedCount = 0, classRelicCount = 0, mythicCount = 0;
    var uniqueImplicits = Object.create(null);
    var uniqueImpCount = 0;
    for (var sl in eqMap) {
      if (!Object.prototype.hasOwnProperty.call(eqMap, sl)) continue;
      var raw = eqMap[sl];
      var it = (typeof raw === 'string' && Object.prototype.hasOwnProperty.call(eqById, raw)) ? eqById[raw] : raw;
      if (!it || typeof it !== 'object') continue;
      if (it.isClassRelic) classRelicCount++;
      else if (it.isCrafted) craftedCount++;
      else {
        if (it.infusedSetId) infusedCount++;
        if (it.rarity === 'mythic') mythicCount++;
      }
      if (it.implicitId && !uniqueImplicits[it.implicitId]) {
        uniqueImplicits[it.implicitId] = true;
        uniqueImpCount++;
      }
    }
    var purePct = Math.min(100, Math.round((craftedCount / 8) * 100));
    var hybridPct = Math.min(100, Math.round(((Math.min(6, craftedCount) + Math.min(2, infusedCount) + Math.min(2, classRelicCount)) / 10) * 100));
    var rainbowPct = Math.min(100, Math.round(((Math.min(8, mythicCount) + Math.min(4, uniqueImpCount)) / 12) * 100));
    var bestRoute = 'pure_set';
    if (hybridPct >= purePct && hybridPct >= rainbowPct) bestRoute = 'hybrid';
    else if (rainbowPct > purePct && rainbowPct > hybridPct) bestRoute = 'rainbow_mythic';
    var baseTipZh = bestRoute === 'hybrid'
      ? '推荐走「6件镇锻+2秘法注魂+2职业圣物」混搭天花板路线'
      : (bestRoute === 'rainbow_mythic'
        ? '推荐走「多区域神话散件」路线，叠满不同区域原生基底机制'
        : '推荐走「2+4/6件区域混搭套装」路线，稳步强化至+3/+5里程碑');
    var nextStep = recommendNextGearUpgradeStep(hero, global.G && global.G.vault, false);
    var tipZh = baseTipZh + (nextStep && nextStep.textZh ? (' · 下一步：' + nextStep.textZh) : '');
    return {
      craftedCount: craftedCount,
      infusedCount: infusedCount,
      classRelicCount: classRelicCount,
      mythicCount: mythicCount,
      uniqueImplicitCount: uniqueImpCount,
      routes: { pure_set: purePct, hybrid: hybridPct, rainbow_mythic: rainbowPct },
      recommendedRoute: bestRoute,
      nextStep: nextStep,
      tipZh: tipZh
    };
  }

  function suggestRosterSwapForRegion(partyHeroes, benchRoster, regionId, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var party = Array.isArray(partyHeroes) ? partyHeroes.filter(Boolean) : [];
    var partyIds = Object.create(null);
    for (var pi = 0; pi < party.length; pi++) {
      var pid = party[pi].uid || party[pi].id;
      if (pid) partyIds[String(pid)] = true;
    }
    var bench = (Array.isArray(benchRoster) ? benchRoster : []).filter(function (b) {
      if (!b || typeof b !== 'object' || b.dead) return false;
      if ((Number(b.stress) || 0) >= 90) return false;
      var bid = b.uid || b.id;
      if (bid && partyIds[String(bid)]) return false;
      return true;
    });
    if (!bench.length) {
      return { shouldSwap: false, deltaScore: 0, summaryText: '' };
    }

    var evalSquad = function (sq) {
      var diag = diagnosePartyBuildGaps(sq, en);
      var mu = regionId ? computeRegionMatchupAdvice(sq, regionId, en) : null;
      var rx = computePartyReachableReactions(sq);
      var muPts = !mu ? 0 : (mu.status === 'advantaged' ? 18 : (mu.status === 'resisted' ? -20 : 0));
      var rxPts = Math.min(36, (rx.tripleReachable ? rx.tripleReachable.length : 0) * 4 + (rx.dualReachable ? rx.dualReachable.length : 0));
      var sizePts = Math.min(4, sq.length) * 15;
      return {
        total: (diag ? diag.score : 0) + muPts + rxPts + sizePts,
        diag: diag,
        mu: mu,
        rx: rx
      };
    };

    var base = evalSquad(party);
    var best = null;
    for (var bi = 0; bi < bench.length; bi++) {
      var cand = bench[bi];
      if (party.length < 4) {
        var nextAdd = party.concat([cand]);
        var evAdd = evalSquad(nextAdd);
        var dAdd = evAdd.total - base.total;
        if (!best || dAdd > best.deltaScore) {
          best = { action: 'add', cand: cand, rep: null, deltaScore: dAdd, ev: evAdd };
        }
      } else {
        for (var si = 0; si < party.length; si++) {
          var nextSw = party.slice();
          nextSw[si] = cand;
          var evSw = evalSquad(nextSw);
          var dSw = evSw.total - base.total;
          if (!best || dSw > best.deltaScore) {
            best = { action: 'swap', cand: cand, rep: party[si], deltaScore: dSw, ev: evSw };
          }
        }
      }
    }

    if (!best || best.deltaScore < 12) {
      return { shouldSwap: false, deltaScore: best ? best.deltaScore : 0, summaryText: '' };
    }
    var cName = best.cand.zh || best.cand.name || best.cand.id || '英雄';
    var rName = best.rep ? (best.rep.zh || best.rep.name || best.rep.id || '英雄') : null;
    var reasonsZh = [], reasonsEn = [];
    if (best.ev.diag && base.diag && best.ev.diag.score > base.diag.score) {
      reasonsZh.push('补齐队伍职能短板');
      reasonsEn.push('fills party role gap');
    }
    if (best.ev.mu && base.mu && best.ev.mu.status !== base.mu.status && best.ev.mu.status === 'advantaged') {
      reasonsZh.push('强化区域抗性克制');
      reasonsEn.push('exploits region weakness');
    }
    if (best.ev.rx && base.rx && best.ev.rx.tripleReachable.length > base.rx.tripleReachable.length) {
      reasonsZh.push('新增' + (best.ev.rx.tripleReachable.length - base.rx.tripleReachable.length) + '组三元素终极反应');
      reasonsEn.push('unlocks +' + (best.ev.rx.tripleReachable.length - base.rx.tripleReachable.length) + ' triple reactions');
    }
    if (!reasonsZh.length) {
      reasonsZh.push('综合战力评分 +' + best.deltaScore);
      reasonsEn.push('squad synergy +' + best.deltaScore);
    }
    var reasonZh = reasonsZh.join(' · ');
    var reasonEn = reasonsEn.join(' · ');
    var sumZh = best.action === 'add'
      ? ('💡 编队建议：补入「' + cName + '」（' + reasonZh + '）')
      : ('💡 换人建议：用「' + cName + '」替换「' + rName + '」（' + reasonZh + '）');
    var sumEn = best.action === 'add'
      ? ('💡 Squad Tip: Add ' + cName + ' (' + reasonEn + ')')
      : ('💡 Swap Tip: ' + cName + ' for ' + rName + ' (' + reasonEn + ')');
    return {
      shouldSwap: true,
      action: best.action,
      benchHeroId: best.cand.uid || best.cand.id || null,
      benchHeroName: cName,
      replaceHeroId: best.rep ? (best.rep.uid || best.rep.id || null) : null,
      replaceHeroName: rName,
      deltaScore: best.deltaScore,
      reasonZh: reasonZh,
      reasonEn: reasonEn,
      summaryText: en ? sumEn : sumZh
    };
  }

  var SUPPLY_UNIT_PRICES = Object.freeze({
    food: 75,
    torch: 75,
    bandage: 150,
    antivenom: 150,
    holy_water: 150,
    laudanum: 100,
    shovel: 250,
    key: 200
  });

  var REGION_SUPPLY_BIAS = Object.freeze({
    rlyeh_abyss: {
      extras: { holy_water: 2, laudanum: 2 },
      zh: '拉莱耶深渊高压力+异界古物，建议多带圣水与镇静剂',
      en: "R'lyeh Abyss has high stress & eldritch curios — pack Holy Water & Laudanum"
    },
    northern_frost: {
      extras: { food: 4, torch: 2, shovel: 1 },
      zh: '北境寒霜饥饿与暗度消耗快，建议多带干粮与火把',
      en: 'Northern Frost drains hunger & light faster — pack extra Food & Torches'
    },
    mediterranean_hades: {
      extras: { holy_water: 2, key: 2 },
      zh: '冥界神殿诅咒与秘藏多，建议多带圣水与万能钥匙',
      en: 'Hades Sanctum has curses & locked relics — pack Holy Water & Skeleton Keys'
    },
    ancient_cradle: {
      extras: { antivenom: 2, shovel: 2 },
      zh: '古文明遗迹流沙塌方与毒雾多，建议多带解毒剂与铁铲',
      en: 'Ancient Cradle has cave-ins & venom — pack Antivenom & Shovels'
    },
    celtic_mists: {
      extras: { antivenom: 3, bandage: 1 },
      zh: '凯尔特迷雾腐蚀剧毒密集，建议优先补足解毒剂',
      en: 'Celtic Mists is heavy on Blight — prioritize Antivenom'
    },
    yomi_hyakki: {
      extras: { bandage: 3, laudanum: 1 },
      zh: '黄泉百鬼高频流血与怨念，建议多带绷带与镇静剂',
      en: 'Yomi Hyakki inflicts Bleed & Stress — pack Bandages & Laudanum'
    },
    mesoamerica_eclipse: {
      extras: { torch: 3, bandage: 2 },
      zh: '日蚀祭坛火把衰减与献祭流血高，建议补足火把与绷带',
      en: 'Mesoamerica Eclipse drains light & bleeds — pack Torches & Bandages'
    }
  });

  function computeSmartSupplyLoadout(regionId, difficultyId, lengthId, goldBudget, opts) {
    var en = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var len = (lengthId === 'long' || lengthId === 'medium') ? lengthId : 'short';
    var diff = (difficultyId === 'darkest' || difficultyId === 'champion' || difficultyId === 'veteran') ? difficultyId : 'apprentice';
    var baseMap = {
      short:  { food: 8,  torch: 6,  bandage: 1, antivenom: 1, holy_water: 1, laudanum: 0, shovel: 1, key: 1 },
      medium: { food: 12, torch: 10, bandage: 2, antivenom: 2, holy_water: 1, laudanum: 1, shovel: 2, key: 2 },
      long:   { food: 16, torch: 14, bandage: 3, antivenom: 3, holy_water: 2, laudanum: 2, shovel: 3, key: 2 }
    };
    var qty = Object.assign({}, baseMap[len]);
    var diffBoost = diff === 'darkest' ? 2 : (diff === 'champion' ? 1 : 0);
    if (diffBoost > 0) {
      qty.torch += diffBoost * 2;
      qty.food += diffBoost * 2;
      qty.laudanum += diffBoost;
    }
    var regKey = (typeof regionId === 'string' && Object.prototype.hasOwnProperty.call(REGION_SUPPLY_BIAS, regionId)) ? regionId : null;
    var regMeta = regKey ? REGION_SUPPLY_BIAS[regKey] : null;
    if (regMeta && regMeta.extras) {
      var eKeys = Object.keys(regMeta.extras);
      for (var i = 0; i < eKeys.length; i++) {
        var ek = eKeys[i];
        qty[ek] = (qty[ek] || 0) + regMeta.extras[ek];
      }
    }
    function _calcCost(q) {
      var sum = 0;
      var ks = Object.keys(SUPPLY_UNIT_PRICES);
      for (var k = 0; k < ks.length; k++) {
        sum += Math.max(0, Math.floor(Number(q[ks[k]]) || 0)) * SUPPLY_UNIT_PRICES[ks[k]];
      }
      return sum;
    }
    var idealCost = _calcCost(qty);
    var hasBudget = Number.isFinite(Number(goldBudget)) && Number(goldBudget) >= 0;
    var budget = hasBudget ? Math.floor(Number(goldBudget)) : Infinity;
    var trimmed = false;
    // Trim lowest-priority supplies first when over budget
    var trimOrder = ['key', 'laudanum', 'holy_water', 'shovel', 'antivenom', 'bandage', 'torch', 'food'];
    var guard = 0;
    while (_calcCost(qty) > budget && guard < 200) {
      guard++;
      var reduced = false;
      for (var ti = 0; ti < trimOrder.length; ti++) {
        var tk = trimOrder[ti];
        if (qty[tk] > 0) {
          qty[tk]--;
          trimmed = true;
          reduced = true;
          break;
        }
      }
      if (!reduced) break;
    }
    var totalCost = _calcCost(qty);
    var labelsZh = { food: '干粮', torch: '火把', bandage: '绷带', antivenom: '解毒', holy_water: '圣水', laudanum: '镇静', shovel: '铁铲', key: '钥匙' };
    var labelsEn = { food: 'Food', torch: 'Torch', bandage: 'Bandage', antivenom: 'Antivenom', holy_water: 'HolyWater', laudanum: 'Laudanum', shovel: 'Shovel', key: 'Key' };
    var order = ['food', 'torch', 'bandage', 'antivenom', 'holy_water', 'laudanum', 'shovel', 'key'];
    var items = [];
    for (var oi = 0; oi < order.length; oi++) {
      var id = order[oi];
      if (qty[id] > 0) {
        items.push({ id: id, qty: qty[id], unitCost: SUPPLY_UNIT_PRICES[id], cost: qty[id] * SUPPLY_UNIT_PRICES[id], labelZh: labelsZh[id], labelEn: labelsEn[id] });
      }
    }
    var affordability = !trimmed ? 'full' : (totalCost > 0 ? 'budget_trimmed' : 'insufficient');
    var topStrZh = items.slice(0, 4).map(function (it) { return it.labelZh + '×' + it.qty; }).join(' ');
    var topStrEn = items.slice(0, 4).map(function (it) { return it.labelEn + '×' + it.qty; }).join(' ');
    var summaryZh = '🎒 推荐补给(' + totalCost + 'G' + (trimmed ? '/预算精简' : '') + ')：' + (topStrZh || '预算不足');
    var summaryEn = '🎒 Recommended Supplies (' + totalCost + 'G' + (trimmed ? ', trimmed' : '') + '): ' + (topStrEn || 'Low Gold');
    return {
      regionId: regKey || 'generic',
      difficultyId: diff,
      lengthId: len,
      items: items,
      quantities: qty,
      idealCost: idealCost,
      totalCost: totalCost,
      budgetLeft: hasBudget ? Math.max(0, budget - totalCost) : null,
      affordability: affordability,
      regionReasonZh: regMeta ? regMeta.zh : '常规远征配置：优先保障火把与干粮续航',
      regionReasonEn: regMeta ? regMeta.en : 'Standard loadout: prioritize Torch & Food sustain',
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: en ? summaryEn : summaryZh
    };
  }

  function computeBlacksmithCraftAdvisor(party, vault, resources, regionId, opts) {
    var en = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var heroes = Array.isArray(party) ? party.filter(Boolean) : [];
    var bag = Array.isArray(vault) ? vault.filter(Boolean) : [];
    var res = resources && typeof resources === 'object' ? resources : {};
    var _rawBsG = Number(res.gold);
    var _rawBsO = Number(res.ore);
    var gold = Number.isFinite(_rawBsG) ? Math.max(0, Math.min(1e9, _rawBsG)) : 0;
    var ore = Number.isFinite(_rawBsO) ? Math.max(0, Math.min(1e6, _rawBsO)) : 0;
    var legacySlots = ['weapon', 'armor', 'trinket1', 'trinket2'];
    var modernSlots = ['weapon_l', 'clothes', 'hat', 'bracer', 'weapon_r', 'pants', 'shoes', 'acc_l', 'acc_r', 'acc_c'];
    var slotLabels = {
      hat: ['头盔', 'Helm'], weapon_l: ['主手武器', 'Main Weapon'], clothes: ['胸甲', 'Armor'],
      bracer: ['护腕', 'Bracer'], acc_l: ['左饰品', 'Left Charm'], weapon_r: ['副手武器', 'Off-Hand'],
      pants: ['护腿', 'Greaves'], shoes: ['战靴', 'Boots'], acc_r: ['右饰品', 'Right Charm'],
      acc_c: ['核心圣物', 'Core Relic'], weapon: ['武器', 'Weapon'], armor: ['护甲', 'Armor'],
      trinket1: ['饰品1', 'Trinket 1'], trinket2: ['饰品2', 'Trinket 2']
    };
    var rarRank = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5, mythic: 6 };
    var actions = [];

    // 1. Free 0-gold upgrades sitting in vault
    for (var hi = 0; hi < heroes.length; hi++) {
      var h = heroes[hi];
      var hNameZh = String(h.zh_name || h.name || h.id || '英雄');
      var hNameEn = String(h.en_name || h.name || h.zh_name || h.id || 'Hero');
      var hName = en ? hNameEn : hNameZh;
      var eq = (h.equipment && typeof h.equipment === 'object' && Object.keys(h.equipment).length > 0) ? h.equipment : ((h.equip && typeof h.equip === 'object') ? h.equip : (h.equipment || {}));
      for (var bi = 0; bi < bag.length; bi++) {
        var cand = bag[bi];
        if (!cand || !cand.slot) continue;
        var curSlotItem = eq[cand.slot] || null;
        var sc = scoreGearUpgradeForHero(cand.stats || cand, (curSlotItem && (curSlotItem.stats || curSlotItem)) || {}, false);
        if (sc && Number(sc.score) >= 5) {
          actions.push({
            type: 'equip_from_vault',
            heroId: h.id || h.uid || null,
            heroName: hName,
            slot: cand.slot,
            itemName: String(en ? (cand.en || cand.name || cand.zh || cand.id || 'Gear') : (cand.zh || cand.name || cand.id || 'Gear')),
            goldCost: 0,
            oreCost: 0,
            affordable: true,
            roiScore: 1000 + Number(sc.score) * 10,
            reasonZh: '✨ 免费换装：给 ' + hNameZh + ' 换上仓库【' + (cand.zh || cand.name || cand.id) + '】(+战力 ' + Math.round(sc.score) + ')',
            reasonEn: '✨ Free Upgrade: Equip [' + (cand.en || cand.name || cand.id) + '] on ' + hNameEn + ' (+' + Math.round(sc.score) + ' score)'
          });
        }
      }

      // 2. Enhance equipped Legendary/Mythic/Epic gear below +5
      var isLegacyEq = !!(eq.weapon || eq.armor || eq.trinket1 || eq.trinket2) && !eq.weapon_l && !eq.clothes && !eq.hat;
      var slots = isLegacyEq ? legacySlots : modernSlots;
      var enhMap = h.enhanceMap || {};
      for (var si = 0; si < slots.length; si++) {
        var sl = slots[si];
        var slLbl = slotLabels[sl] || [sl, sl];
        var cur = eq[sl];
        if (cur && typeof cur === 'object') {
          var rr = rarRank[String(cur.rarity || 'common').toLowerCase()] || 1;
          var lvl = Math.max(0, Math.min(10, Math.floor(Number(enhMap[sl] || cur.enhance || 0))));
          if (rr >= 4 && lvl < 5) {
            var gCost = 100 * (lvl + 1);
            var oCost = 4 * (lvl + 1);
            var canAfford = gold >= gCost && ore >= oCost;
            var gain = rr * 6;
            actions.push({
              type: 'enhance_gear',
              heroId: h.id || h.uid || null,
              heroName: hName,
              slot: sl,
              itemName: String(en ? (cur.en || cur.name || cur.zh || cur.id || slLbl[1]) : (cur.zh || cur.name || cur.id || slLbl[0])),
              currentLevel: lvl,
              goldCost: gCost,
              oreCost: oCost,
              affordable: canAfford,
              roiScore: (canAfford ? 500 : 120) + Math.round((gain / Math.max(50, gCost)) * 1000),
              reasonZh: '⚒️ 强化主力：' + hNameZh + ' 的【' + (cur.zh || cur.name || slLbl[0]) + '】+' + lvl + '→+' + (lvl + 1) + ' (' + gCost + 'G/' + oCost + '精铁)',
              reasonEn: '⚒️ Enhance: ' + hNameEn + "'s [" + (cur.en || cur.name || slLbl[1]) + '] +' + lvl + '→+' + (lvl + 1) + ' (' + gCost + 'G/' + oCost + ' Ore)'
            });
          }
        } else {
          // 3. Craft to fill empty slot (base 240G + 14 Ore)
          var cGold = 240;
          var cOre = 14;
          var cAfford = gold >= cGold && ore >= cOre;
          actions.push({
            type: 'craft_region_gear',
            heroId: h.id || h.uid || null,
            heroName: hName,
            slot: sl,
            regionId: typeof regionId === 'string' ? regionId : null,
            goldCost: cGold,
            oreCost: cOre,
            affordable: cAfford,
            roiScore: (cAfford ? 650 : 180) + ((sl === 'weapon' || sl === 'weapon_l' || sl === 'weapon_r') ? 80 : 40),
            reasonZh: '🔨 补齐空位：为 ' + hNameZh + ' 打造' + slLbl[0] + '槽位装备 (' + cGold + 'G/' + cOre + '精铁)',
            reasonEn: '🔨 Fill Empty Slot: Craft ' + slLbl[1] + ' for ' + hNameEn + ' (' + cGold + 'G/' + cOre + ' Ore)'
          });
        }
      }
    }

    actions.sort(function (a, b) {
      if (a.affordable !== b.affordable) return a.affordable ? -1 : 1;
      return b.roiScore - a.roiScore;
    });
    var top = actions.slice(0, 5);
    var best = top[0] || null;
    var affordableCount = actions.filter(function (a) { return a.affordable; }).length;
    var sumZh = best ? best.reasonZh : '✅ 当前出征装备已全部齐备，可攒精铁冲击高阶区域基底';
    var sumEn = best ? best.reasonEn : '✅ Party gear is solid — save Ore for high-tier regional implicits';
    return {
      bestAction: best,
      actions: top,
      affordableCount: affordableCount,
      summaryZh: sumZh,
      summaryEn: sumEn,
      summaryText: en ? sumEn : sumZh
    };
  }

  function computePreEmbarkScorecard(party, state, regionId, opts) {
    var en = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var heroes = Array.isArray(party) ? party.filter(Boolean).slice(0, 4) : [];
    var st = (state && typeof state === 'object') ? state : {};
    var reg = typeof regionId === 'string' ? regionId : (st.selectedRegion || '');

    // 1. Party size & HP/Stress health (max 30)
    var hpStressScore = 0;
    var lowHp = 0, hiStress = 0;
    if (heroes.length >= 4) hpStressScore += 14;
    else hpStressScore += heroes.length * 3;
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      var hp = Number(h.hp != null ? h.hp : (h.maxHp || 1));
      var mhp = Math.max(1, Number(h.maxHp || (h.stats && h.stats.maxHp) || 1));
      if (hp / mhp < 0.65) lowHp++;
      if (Number(h.stress || 0) >= 80) hiStress++;
    }
    hpStressScore += Math.max(0, 16 - lowHp * 5 - hiStress * 5);

    // 2. Squad elemental synergy (max 25)
    var syn = computeSquadSynergySummary(heroes);
    var synScore = syn && syn.tier === 'S' ? 25 : (syn && syn.tier === 'A' ? 20 : (syn && syn.tier === 'B' ? 14 : 8));

    // 3. Formation usability (max 20)
    var formAdv = (heroes.length >= 2 && typeof global.computeOptimalFormationOrder === 'function')
      ? global.computeOptimalFormationOrder(heroes, { forceEn: en })
      : null;
    var formScore = (!formAdv || !formAdv.shouldReorder) ? 20 : Math.max(6, 20 - (formAdv.mispositioned ? formAdv.mispositioned.length * 6 : 6));

    // 4. Supply readiness (max 15)
    var sup = st.supplies || {};
    var food = Number(sup.food || 0), torch = Number(sup.torch || 0);
    var supScore = (food >= 8 ? 8 : Math.round((food / 8) * 8)) + (torch >= 6 ? 7 : Math.round((torch / 6) * 7));

    // 5. Boss Implicits / Gear polish bonus (max 10)
    var impRes = (global.DDRetention && typeof global.DDRetention.computeBossImplicitSynergyTips === 'function')
      ? global.DDRetention.computeBossImplicitSynergyTips(heroes, { forceEn: en })
      : null;
    var impScore = impRes ? Math.min(10, impRes.syncedCount * 4 + (impRes.activeCount > 0 ? 2 : 0)) : 5;

    var total = Math.max(0, Math.min(100, hpStressScore + synScore + formScore + supScore + impScore));
    var grade = total >= 82 ? 'S' : (total >= 68 ? 'A' : (total >= 50 ? 'B' : 'C'));

    var topActionZh = '✅ 阵容、站位与补给均已就绪，可直接启程';
    var topActionEn = '✅ Squad, formation & supplies are ready — embark!';
    if (heroes.length < 4) {
      topActionZh = '👥 编队未满 4 人，建议先在酒馆补齐阵容';
      topActionEn = '👥 Party under 4 heroes — recruit before embarking';
    } else if (lowHp > 0 || hiStress > 0) {
      topActionZh = '🏥 队内存在残血/高压英雄，建议先休整或轮换替补';
      topActionEn = '🏥 Low HP or High Stress detected — rest or swap heroes';
    } else if (formAdv && formAdv.shouldReorder) {
      topActionZh = formAdv.summaryZh;
      topActionEn = formAdv.summaryEn;
    } else if (supScore < 12) {
      var load = computeSmartSupplyLoadout(reg, st.selectedDifficulty || 'apprentice', st.selectedLength || 'short', st.gold != null ? st.gold : 9999, { forceEn: en });
      topActionZh = load.summaryZh;
      topActionEn = load.summaryEn;
    }

    var summaryZh = '📋 出征综合评级 ' + grade + ' (' + total + '/100) · ' + topActionZh;
    var summaryEn = '📋 Pre-Embark Rating ' + grade + ' (' + total + '/100) · ' + topActionEn;
    return {
      score: total,
      grade: grade,
      breakdown: {
        hpStress: hpStressScore,
        squadSynergy: synScore,
        formationUsability: formScore,
        supplyReadiness: supScore,
        bossImplicits: impScore
      },
      topActionZh: topActionZh,
      topActionEn: topActionEn,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: en ? summaryEn : summaryZh
    };
  }

  function computeTavernRecoverySchedule(roster, partyUids, gold, opts) {
    var list = Array.isArray(roster) ? roster.filter(Boolean) : [];
    var pSet = Object.create(null);
    if (Array.isArray(partyUids)) {
      for (var pi = 0; pi < partyUids.length; pi++) {
        if (partyUids[pi]) pSet[String(partyUids[pi])] = true;
      }
    }
    var _rawGold = Number(gold);
    var budget = Number.isFinite(_rawGold) ? Math.max(0, Math.min(1e9, Math.floor(_rawGold))) : 0;
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var _rawSlots = Number(opts && opts.maxSlots);
    var maxSlots = Number.isFinite(_rawSlots) ? Math.max(1, Math.min(4, Math.floor(_rawSlots))) : 3;

    var candidates = [];
    var healthyBench = [];
    for (var i = 0; i < list.length; i++) {
      var h = list[i];
      var uid = String(h.uid || h.id || ('hero_' + i));
      var inParty = !!pSet[uid];
      var _rawMhp = Number((h.stats && h.stats.maxHp) || h.maxHp);
      var mhp = (Number.isFinite(_rawMhp) && _rawMhp > 0) ? _rawMhp : 40;
      var _rawHp = (h.hp != null) ? Number(h.hp) : mhp;
      var hp = Number.isFinite(_rawHp) ? Math.max(0, Math.min(mhp, _rawHp)) : mhp;
      var hpPct = Math.round((hp / mhp) * 100);
      var _rawSt = Number(h.stress);
      var stress = Number.isFinite(_rawSt) ? Math.max(0, Math.min(200, Math.round(_rawSt))) : 0;
      var afflicted = !!(h.affliction || (h.resolveState && h.resolveState.type === 'affliction') || stress >= 100);
      var name = String(h.zh_name || h.name || h.id || uid);

      if (!inParty && !afflicted && stress < 45 && hpPct >= 75) {
        healthyBench.push({ uid: uid, name: name, stress: stress, hpPct: hpPct, level: Number(h.level || 1) });
      }
      if (!afflicted && stress < 50 && hpPct >= 70) continue;

      var urgency = 0;
      if (afflicted) urgency += 100;
      else if (stress >= 80) urgency += 70;
      else if (stress >= 50) urgency += 40;
      if (hpPct < 50) urgency += 35;
      else if (hpPct < 70) urgency += 15;
      if (inParty) urgency += 15;

      var facility = (afflicted || stress >= 80)
        ? { id: 'abbey_penance', cost: 220, labelZh: '修道院深层减压', labelEn: 'Abbey Penance' }
        : (stress >= 50)
          ? { id: 'tavern_ale', cost: 120, labelZh: '酒馆舒压小酌', labelEn: 'Tavern Ale' }
          : { id: 'sanitarium_rest', cost: 90, labelZh: '疗养院休整回血', labelEn: 'Sanitarium Rest' };

      candidates.push({
        uid: uid,
        name: name,
        inParty: inParty,
        stress: stress,
        hpPct: hpPct,
        afflicted: afflicted,
        urgency: urgency,
        facilityId: facility.id,
        facilityLabelZh: facility.labelZh,
        facilityLabelEn: facility.labelEn,
        cost: facility.cost
      });
    }

    candidates.sort(function (a, b) { return b.urgency - a.urgency || b.stress - a.stress; });
    healthyBench.sort(function (a, b) { return a.stress - b.stress || b.hpPct - a.hpPct || b.level - a.level; });

    var remGold = budget;
    var schedule = [];
    var totalCost = 0;
    var affordableCount = 0;
    for (var ci = 0; ci < candidates.length && schedule.length < maxSlots; ci++) {
      var c = candidates[ci];
      var canAfford = remGold >= c.cost;
      if (canAfford) {
        remGold -= c.cost;
        totalCost += c.cost;
        affordableCount++;
      }
      schedule.push(Object.assign({}, c, { affordable: canAfford }));
    }

    var swapSuggestions = [];
    var usedBench = Object.create(null);
    for (var si = 0; si < schedule.length; si++) {
      var item = schedule[si];
      if (!item.inParty) continue;
      if (!item.afflicted && item.stress < 75 && item.hpPct >= 50) continue;
      for (var bi = 0; bi < healthyBench.length; bi++) {
        var b = healthyBench[bi];
        if (usedBench[b.uid]) continue;
        usedBench[b.uid] = true;
        swapSuggestions.push({
          outUid: item.uid,
          outName: item.name,
          inUid: b.uid,
          inName: b.name,
          reasonZh: '建议轮换：' + item.name + '（压力' + item.stress + '）→ 替补 ' + b.name + '（压力' + b.stress + '）',
          reasonEn: 'Swap: ' + item.name + ' (Stress ' + item.stress + ') -> Bench ' + b.name + ' (Stress ' + b.stress + ')'
        });
        break;
      }
    }

    var needsRecovery = schedule.length > 0;
    var summaryZh = !needsRecovery
      ? '🍺 酒馆/修道院排班：全员状态良好，无需休整轮换'
      : ('🍺 休整排班 ' + affordableCount + '/' + schedule.length + ' 席（预算 ' + totalCost + 'G）：首推 ' + schedule[0].name + ' → ' + schedule[0].facilityLabelZh + (swapSuggestions.length ? (' · ' + swapSuggestions[0].reasonZh) : ''));
    var summaryEn = !needsRecovery
      ? '🍺 Recovery Schedule: Roster healthy, no downtime needed'
      : ('🍺 Recovery ' + affordableCount + '/' + schedule.length + ' slot(s) (' + totalCost + 'G): First ' + schedule[0].name + ' -> ' + schedule[0].facilityLabelEn + (swapSuggestions.length ? (' · ' + swapSuggestions[0].reasonEn) : ''));

    return {
      needsRecovery: needsRecovery,
      totalCost: totalCost,
      remainingGold: remGold,
      affordableCount: affordableCount,
      schedule: schedule,
      swapSuggestions: swapSuggestions,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function validateSanctuaryUiState(gameState, opts) {
    var g = (gameState && typeof gameState === 'object') ? gameState : null;
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    if (!g) {
      return {
        valid: false,
        issues: ['missing_state'],
        deadInParty: [],
        orphanPartyUids: [],
        duplicatePartyUids: [],
        summaryZh: '⚠️ 圣所状态缺失，已回退至安全默认视图',
        summaryEn: '⚠️ Sanctuary state missing — using safe fallback view',
        summaryText: isEn ? '⚠️ Sanctuary state missing — using safe fallback view' : '⚠️ 圣所状态缺失，已回退至安全默认视图'
      };
    }
    var issues = [];
    var roster = Array.isArray(g.roster) ? g.roster.filter(Boolean) : [];
    var byUid = Object.create(null);
    for (var i = 0; i < roster.length; i++) {
      if (roster[i] && typeof roster[i].uid === 'string' && roster[i].uid) {
        byUid[roster[i].uid] = roster[i];
      }
    }
    var rawParty = Array.isArray(g.partyUids) ? g.partyUids : (Array.isArray(g.party) ? g.party : []);
    var seen = Object.create(null);
    var deadInParty = [];
    var orphanPartyUids = [];
    var duplicatePartyUids = [];
    for (var pi = 0; pi < rawParty.length; pi++) {
      var uid = rawParty[pi];
      if (typeof uid !== 'string' || !uid || !byUid[uid]) {
        orphanPartyUids.push(String(uid));
        continue;
      }
      if (seen[uid]) {
        duplicatePartyUids.push(uid);
        continue;
      }
      seen[uid] = true;
      var h = byUid[uid];
      if (h.dead || h.alive === false) deadInParty.push(uid);
    }
    if (orphanPartyUids.length) issues.push('orphan_party_uid');
    if (duplicatePartyUids.length) issues.push('duplicate_party_uid');
    if (deadInParty.length) issues.push('dead_hero_in_party');

    var resChecks = [g.gold, (g.forgeOre !== undefined ? g.forgeOre : g.ore), g.heirlooms];
    for (var ri = 0; ri < resChecks.length; ri++) {
      var rv = resChecks[ri];
      if (rv !== undefined && (!Number.isFinite(Number(rv)) || Number(rv) < 0)) {
        issues.push('invalid_resource_value');
        break;
      }
    }

    var valid = issues.length === 0;
    var summaryZh = valid
      ? '✅ 圣所编队与资源状态校验通过'
      : ('⚠️ 圣所状态异常（' + issues.join(', ') + '），建议自动修正编队与资源');
    var summaryEn = valid
      ? '✅ Sanctuary roster & resource state valid'
      : ('⚠️ Sanctuary state issues (' + issues.join(', ') + ') — auto-repair recommended');
    return {
      valid: valid,
      issues: issues,
      deadInParty: deadInParty,
      orphanPartyUids: orphanPartyUids,
      duplicatePartyUids: duplicatePartyUids,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function computeEquipSwapDeltaPreview(hero, candidateItem, currentItem, opts) {
    var isEn = !!(opts && opts.forceEn) || isEnglish();
    var h = (hero && typeof hero === 'object') ? hero : {};
    var cand = (candidateItem && typeof candidateItem === 'object') ? candidateItem : null;
    var curr = (currentItem && typeof currentItem === 'object') ? currentItem : null;
    var STAT_KEYS = ['atk', 'dmgPct', 'hp', 'spd', 'crit', 'def', 'res', 'dodge', 'healPct'];
    var deltas = {};
    var netScore = 0;
    var cStats = (cand && cand.stats && typeof cand.stats === 'object') ? cand.stats : {};
    var oStats = (curr && curr.stats && typeof curr.stats === 'object') ? curr.stats : {};
    for (var i = 0; i < STAT_KEYS.length; i++) {
      var k = STAT_KEYS[i];
      var cv = Number(Object.prototype.hasOwnProperty.call(cStats, k) ? cStats[k] : 0);
      var ov = Number(Object.prototype.hasOwnProperty.call(oStats, k) ? oStats[k] : 0);
      var d = (Number.isFinite(cv) ? cv : 0) - (Number.isFinite(ov) ? ov : 0);
      if (d !== 0) {
        deltas[k] = Math.round(d * 100) / 100;
        netScore += d * (k === 'hp' ? 0.35 : (k === 'spd' ? 3.0 : (k === 'crit' ? 2.2 : 1.5)));
      }
    }

    // Collect currently equipped items (excluding the slot being replaced)
    var slotKey = (cand && cand.slot) || (curr && curr.slot) || '';
    var eqObj = (h.equipment && typeof h.equipment === 'object') ? h.equipment : (h.equip && typeof h.equip === 'object' ? h.equip : {});
    var setCountsBefore = Object.create(null);
    var setCountsAfter = Object.create(null);
    var implicitCountsAfter = Object.create(null);
    var infusedAfter = 0;

    var slotKeys = Object.keys(eqObj);
    for (var s = 0; s < slotKeys.length; s++) {
      var sk = slotKeys[s];
      var it = eqObj[sk];
      if (!it || typeof it !== 'object') continue;
      if (it.setId && typeof it.setId === 'string') {
        setCountsBefore[it.setId] = (setCountsBefore[it.setId] || 0) + 1;
      }
      var eff = (sk === slotKey && cand) ? cand : it;
      if (eff.setId && typeof eff.setId === 'string') {
        setCountsAfter[eff.setId] = (setCountsAfter[eff.setId] || 0) + 1;
      }
      var impId = eff.implicitId || (eff.implicit && eff.implicit.id) || null;
      if (impId && typeof impId === 'string') {
        implicitCountsAfter[impId] = (implicitCountsAfter[impId] || 0) + 1;
      }
      if (eff.soulInfused || eff.infused) infusedAfter++;
    }
    if (cand && (!slotKey || !Object.prototype.hasOwnProperty.call(eqObj, slotKey))) {
      if (cand.setId && typeof cand.setId === 'string') {
        setCountsAfter[cand.setId] = (setCountsAfter[cand.setId] || 0) + 1;
      }
      var cImp = cand.implicitId || (cand.implicit && cand.implicit.id) || null;
      if (cImp && typeof cImp === 'string') {
        implicitCountsAfter[cImp] = (implicitCountsAfter[cImp] || 0) + 1;
      }
      if (cand.soulInfused || cand.infused) infusedAfter++;
    }

    var BREAKPOINTS = [2, 4, 6, 8];
    var breakpointsGained = [];
    var breakpointsLost = [];
    var allSets = Object.keys(setCountsBefore).concat(Object.keys(setCountsAfter));
    var seenSets = Object.create(null);
    for (var b = 0; b < allSets.length; b++) {
      var sid = allSets[b];
      if (seenSets[sid]) continue;
      seenSets[sid] = true;
      var bef = setCountsBefore[sid] || 0;
      var aft = setCountsAfter[sid] || 0;
      for (var bp = 0; bp < BREAKPOINTS.length; bp++) {
        var t = BREAKPOINTS[bp];
        if (bef < t && aft >= t) breakpointsGained.push(sid + ':' + t + 'pc');
        if (bef >= t && aft < t) breakpointsLost.push(sid + ':' + t + 'pc');
      }
    }

    var warningsZh = [];
    var warningsEn = [];
    if (breakpointsLost.length) {
      warningsZh.push('⚠️ 将失去套装阈值：' + breakpointsLost.join(', '));
      warningsEn.push('⚠️ Loses set threshold: ' + breakpointsLost.join(', '));
    }
    var candImp = cand && (cand.implicitId || (cand.implicit && cand.implicit.id)) || null;
    if (candImp && (implicitCountsAfter[candImp] || 0) > 1) {
      warningsZh.push('⚠️ 同名首领隐式词条不叠加（' + candImp + '）');
      warningsEn.push('⚠️ Duplicate Boss implicit does not stack (' + candImp + ')');
    }
    if (infusedAfter > 2) {
      warningsZh.push('⚠️ 超出单英雄秘法注魂上限（最多 2 件）');
      warningsEn.push('⚠️ Exceeds Soul Infuse cap (max 2 per hero)');
    }

    var verdict = (warningsZh.length && netScore < 15) ? 'caution' : (netScore > 0 || breakpointsGained.length ? 'upgrade' : (netScore < 0 ? 'downgrade' : 'sidegrade'));
    var vZh = verdict === 'upgrade' ? '推荐换装' : (verdict === 'caution' ? '注意阈值/词条冲突' : (verdict === 'downgrade' ? '战力下降' : '平替'));
    var vEn = verdict === 'upgrade' ? 'Recommended Upgrade' : (verdict === 'caution' ? 'Caution: Threshold/Implicit Conflict' : (verdict === 'downgrade' ? 'Downgrade' : 'Sidegrade'));
    var summaryZh = '⚖️ 换装评估：' + vZh + (breakpointsGained.length ? (' · 激活 ' + breakpointsGained.join(', ')) : '') + (warningsZh.length ? (' · ' + warningsZh[0]) : '');
    var summaryEn = '⚖️ Swap Eval: ' + vEn + (breakpointsGained.length ? (' · Activates ' + breakpointsGained.join(', ')) : '') + (warningsEn.length ? (' · ' + warningsEn[0]) : '');
    return {
      verdict: verdict,
      netScore: Math.round(netScore * 10) / 10,
      deltas: deltas,
      breakpointsGained: breakpointsGained,
      breakpointsLost: breakpointsLost,
      infusedAfter: infusedAfter,
      warningsZh: warningsZh,
      warningsEn: warningsEn,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function buildRecommendedPartyForExpedition(roster, regionId, difficultyId, opts) {
    var isEn = !!(opts && opts.forceEn) || isEnglish();
    var list = Array.isArray(roster) ? roster.filter(function (h) { return h && typeof h === 'object' && !h.dead; }) : [];
    var diff = String(difficultyId || 'veteran').toLowerCase();
    var rid = String(regionId || 'northern_frost');
    if (!list.length) {
      return {
        regionId: rid,
        difficultyId: diff,
        partyUids: [],
        partyNames: [],
        hasSustain: false,
        hasTank: false,
        distinctElements: 0,
        summaryZh: '🧭 一键配队：暂无可用存活英雄',
        summaryEn: '🧭 Auto-Party: No living heroes available',
        summaryText: isEn ? '🧭 Auto-Party: No living heroes available' : '🧭 一键配队：暂无可用存活英雄'
      };
    }

    var analyze = function (h) {
      var skills = Array.isArray(h.skills) ? h.skills : [];
      var hasHeal = false, hasGuard = false, elems = [];
      for (var i = 0; i < skills.length; i++) {
        var sk = skills[i];
        if (!sk) continue;
        if (sk.heal || sk.stressHeal || sk.hot || sk.sot) hasHeal = true;
        if (sk.guard || sk.riposte || sk.taunt) hasGuard = true;
        var ek = sk.elem || sk.element;
        if (ek && elems.indexOf(ek) === -1) elems.push(ek);
      }
      var hp = Number.isFinite(Number(h.hp)) ? Number(h.hp) : 100;
      var mhp = Math.max(1, Number.isFinite(Number(h.maxHp)) ? Number(h.maxHp) : 100);
      var st = Number.isFinite(Number(h.stress)) ? Math.max(0, Number(h.stress)) : 0;
      var lv = Number.isFinite(Number(h.level)) ? Math.max(1, Number(h.level)) : 1;
      var baseScore = lv * 10 + (hp / mhp) * 35 - st * 0.45 + elems.length * 4;
      return { h: h, uid: String(h.uid || h.id), name: String(h.zh_name || h.name || h.id || '英雄'), hasHeal: hasHeal, hasGuard: hasGuard, elems: elems, baseScore: baseScore };
    };

    var pool = list.map(analyze).sort(function (a, b) { return b.baseScore - a.baseScore; });
    var chosen = [];
    var usedUid = Object.create(null);
    var pick = function (pred) {
      for (var i = 0; i < pool.length; i++) {
        if (!usedUid[pool[i].uid] && pred(pool[i])) {
          usedUid[pool[i].uid] = true;
          chosen.push(pool[i]);
          return true;
        }
      }
      return false;
    };

    // 1. Frontline Tank/Guard, 2. Sustain/Stress Healer, 3-4. Maximize element diversity & score
    pick(function (x) { return x.hasGuard; });
    pick(function (x) { return x.hasHeal; });
    while (chosen.length < 4 && chosen.length < pool.length) {
      var curElems = Object.create(null);
      for (var c = 0; c < chosen.length; c++) {
        for (var e = 0; e < chosen[c].elems.length; e++) curElems[chosen[c].elems[e]] = true;
      }
      var bestIdx = -1, bestVal = -1e9;
      for (var i = 0; i < pool.length; i++) {
        if (usedUid[pool[i].uid]) continue;
        var newElemBonus = 0;
        for (var j = 0; j < pool[i].elems.length; j++) {
          if (!curElems[pool[i].elems[j]]) newElemBonus += 14;
        }
        var val = pool[i].baseScore + newElemBonus;
        if (val > bestVal) { bestVal = val; bestIdx = i; }
      }
      if (bestIdx < 0) break;
      usedUid[pool[bestIdx].uid] = true;
      chosen.push(pool[bestIdx]);
    }

    var allE = Object.create(null);
    var hasSustain = false, hasTank = false;
    for (var k = 0; k < chosen.length; k++) {
      if (chosen[k].hasHeal) hasSustain = true;
      if (chosen[k].hasGuard) hasTank = true;
      for (var m = 0; m < chosen[k].elems.length; m++) allE[chosen[k].elems[m]] = true;
    }
    var distinctElements = Object.keys(allE).length;
    var partyUids = chosen.map(function (x) { return x.uid; });
    var partyNames = chosen.map(function (x) { return x.name; });
    var summaryZh = '🧭 一键推荐阵容（' + partyNames.join(' · ') + '）：' + distinctElements + ' 元素' + (hasTank ? ' · 含护卫' : '') + (hasSustain ? ' · 含续航' : '');
    var summaryEn = '🧭 Auto-Party (' + partyNames.join(' · ') + '): ' + distinctElements + ' elems' + (hasTank ? ' · Tank' : '') + (hasSustain ? ' · Sustain' : '');
    return {
      regionId: rid,
      difficultyId: diff,
      partyUids: partyUids,
      partyNames: partyNames,
      hasSustain: hasSustain,
      hasTank: hasTank,
      distinctElements: distinctElements,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function computeCompleteExpeditionBriefing(party, regionId, difficultyId, opts) {
    var isEn = !!(opts && opts.forceEn) || isEnglish();
    var list = Array.isArray(party) ? party.filter(function (h) { return h && typeof h === 'object' && !h.dead; }) : [];
    var rid = String(regionId || 'northern_frost');
    var diff = String(difficultyId || 'veteran');
    var synergy = (global.DDSkillEvolution && typeof global.DDSkillEvolution.computePartyDoctrineSynergyMatrix === 'function')
      ? global.DDSkillEvolution.computePartyDoctrineSynergyMatrix(list, opts)
      : null;
    var loot = (typeof global.summarizeRegionLootProfile === 'function')
      ? global.summarizeRegionLootProfile(rid, opts)
      : null;
    var camp = (typeof global.computeOptimalCampPlan === 'function')
      ? global.computeOptimalCampPlan(list, 12, opts)
      : null;
    var score = synergy ? synergy.score : (list.length >= 4 ? 70 : 40);
    var grade = score >= 85 ? 'S' : (score >= 70 ? 'A' : (score >= 52 ? 'B' : 'C'));
    var summaryZh = '📋 远征战前简报 [' + grade + ']：' + (synergy ? synergy.summaryZh : ('编队 ' + list.length + ' 人')) + (loot && loot.ok ? (' · ' + loot.summaryZh) : '');
    var summaryEn = '📋 Expedition Briefing [' + grade + ']: ' + (synergy ? synergy.summaryEn : ('Party ' + list.length)) + (loot && loot.ok ? (' · ' + loot.summaryEn) : '');
    return {
      regionId: rid,
      difficultyId: diff,
      partySize: list.length,
      score: score,
      grade: grade,
      synergy: synergy,
      lootProfile: loot,
      campPlan: camp,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  function _escH13(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function renderEquipCompareHtml(candidateItem, equippedItem, hero, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    if (!candidateItem || typeof candidateItem !== 'object') return '';
    var cName = _escH13(candidateItem.zh_name || candidateItem.name || candidateItem.id || (isEn ? 'Candidate' : '新装备'));
    var eName = equippedItem && typeof equippedItem === 'object'
      ? _escH13(equippedItem.zh_name || equippedItem.name || equippedItem.id || (isEn ? 'Equipped' : '当前装备'))
      : (isEn ? 'Empty Slot' : '空槽位');
    var cStats = (candidateItem.stats && typeof candidateItem.stats === 'object') ? candidateItem.stats : {};
    var eStats = (equippedItem && equippedItem.stats && typeof equippedItem.stats === 'object') ? equippedItem.stats : {};
    var statLabels = { dmgPct: isEn ? 'DMG%' : '伤害%', crit: isEn ? 'CRIT' : '暴击', acc: isEn ? 'ACC' : '精准', spd: isEn ? 'SPD' : '速度', dodge: isEn ? 'DODGE' : '闪避', prot: isEn ? 'PROT' : '护甲', maxHp: isEn ? 'HP' : '生命', stressResist: isEn ? 'STR-RES' : '抗压' };
    var keys = Object.keys(Object.assign({}, eStats, cStats));
    var deltaHtml = [];
    var netScore = 0;
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      var cv = Number(cStats[k]); var ev = Number(eStats[k]);
      cv = Number.isFinite(cv) ? cv : 0;
      ev = Number.isFinite(ev) ? ev : 0;
      var diff = Math.round((cv - ev) * 10) / 10;
      if (diff === 0) continue;
      netScore += diff;
      var lbl = _escH13(statLabels[k] || k);
      var cls = diff > 0 ? 'eq-delta-pos' : 'eq-delta-neg';
      deltaHtml.push('<span class="' + cls + '">' + lbl + ' ' + (diff > 0 ? '+' : '') + diff + '</span>');
    }
    var warnings = [];
    var heroEq = (hero && hero.equipment && typeof hero.equipment === 'object') ? hero.equipment : ((hero && hero.equip && typeof hero.equip === 'object') ? hero.equip : {});
    var candImp = typeof candidateItem.implicitId === 'string' ? candidateItem.implicitId : '';
    if (candImp) {
      var eqSlots = Object.keys(heroEq);
      for (var s = 0; s < eqSlots.length; s++) {
        var sl = eqSlots[s];
        var other = heroEq[sl];
        if (!other || other === equippedItem || sl === candidateItem.slot) continue;
        if (other.implicitId === candImp) {
          warnings.push(isEn ? '⚠️ Duplicate Boss Implicit (non-stacking)' : '⚠️ 同区首领基底重复（不叠加）');
          break;
        }
      }
    }
    var infusedCount = 0;
    var slotsAll = Object.keys(heroEq);
    for (var j = 0; j < slotsAll.length; j++) {
      var it = heroEq[slotsAll[j]];
      if (it && it !== equippedItem && it.soulInfused) infusedCount++;
    }
    if (candidateItem.soulInfused && infusedCount >= 2) {
      warnings.push(isEn ? '⚠️ Exceeds 2/hero Soul Infuse cap' : '⚠️ 超出单英雄 2 件秘法注魂上限');
    }
    var rq = (typeof global.computeEquipRollQuality === 'function') ? global.computeEquipRollQuality(candidateItem) : null;
    var rqBadge = (rq && Number.isFinite(rq.overallPct))
      ? ('<span class="eq-roll-badge tier-' + _escH13(rq.tier || 'muted') + '">' + Math.round(rq.overallPct) + '%</span>')
      : '';
    var verdict = netScore > 0
      ? (isEn ? '▲ Upgrade' : '▲ 推荐换装')
      : (netScore < 0 ? (isEn ? '▼ Downgrade' : '▼ 保留现装') : (isEn ? '＝ Sidegrade' : '＝ 数值持平'));
    var warnHtml = warnings.length
      ? ('<div class="eq-cmp-warn">' + warnings.map(_escH13).join(' · ') + '</div>')
      : '';
    return '<div class="dd-equip-compare-card" data-verdict="' + (netScore > 0 ? 'up' : (netScore < 0 ? 'down' : 'even')) + '">' +
      '<div class="eq-cmp-head"><strong>' + cName + '</strong> ' + rqBadge + ' <span class="eq-cmp-vs">vs ' + eName + '</span> <span class="eq-cmp-verdict">' + _escH13(verdict) + '</span></div>' +
      '<div class="eq-cmp-deltas">' + (deltaHtml.length ? deltaHtml.join(' ') : ('<span>' + (isEn ? 'No stat delta' : '无基础数值差') + '</span>')) + '</div>' +
      ((global.DDMechUiBridge && typeof global.DDMechUiBridge.renderGearMechBadgeHtml === 'function')
        ? global.DDMechUiBridge.renderGearMechBadgeHtml(candidateItem)
        : '') +
      ((candidateItem.setId && global.DDMechUiBridge && typeof global.DDMechUiBridge.renderSetOrRelicMechHtml === 'function')
        ? global.DDMechUiBridge.renderSetOrRelicMechHtml(candidateItem.setId, null)
        : '') +
      ((global.DDM5TooltipHighlightPolish && typeof global.DDM5TooltipHighlightPolish.formatConciseTooltipHtml === 'function' && (candidateItem.specialDesc || candidateItem.desc))
        ? '<div class="eq-cmp-desc">' + global.DDM5TooltipHighlightPolish.formatConciseTooltipHtml(candidateItem.specialDesc || candidateItem.desc, { maxLen: 36 }) + '</div>'
        : '') +
      warnHtml +
      '</div>';
  }

  function evaluateExpeditionReadiness(party, regionId, difficulty, supplies, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var list = Array.isArray(party) ? party.filter(function (h) { return h && typeof h === 'object'; }) : [];
    var diff = typeof difficulty === 'string' ? difficulty : 'apprentice';
    var sup = (supplies && typeof supplies === 'object') ? supplies : {};
    var issues = [];
    var score = 100;

    if (list.length < 4) {
      score -= 35;
      issues.push({ level: 'danger', code: 'party_short', text: isEn ? ('Party incomplete (' + list.length + '/4)') : ('出征队伍未满编（' + list.length + '/4 人）') });
    }
    var highStress = 0, lowDur = 0, emptySlots = 0, dupImps = 0;
    for (var i = 0; i < list.length; i++) {
      var h = list[i];
      var stVal = Number.isFinite(Number(h.stress)) ? Number(h.stress) : 0;
      if (stVal >= 60) highStress++;
      var eq = (h.equipment && typeof h.equipment === 'object') ? h.equipment : ((h.equip && typeof h.equip === 'object') ? h.equip : {});
      var seenImp = Object.create(null);
      if (!eq.weapon_l && !eq.weapon_r && !eq.weapon) emptySlots++;
      if (!eq.clothes && !eq.armor) emptySlots++;
      var eqKeys = Object.keys(eq);
      for (var k = 0; k < eqKeys.length; k++) {
        var it = eq[eqKeys[k]];
        if (!it || typeof it !== 'object') continue;
        if (typeof global.getEquipDurabilityRatio === 'function') {
          var ratio = global.getEquipDurabilityRatio(it);
          if (Number.isFinite(ratio) && ratio <= 0.25) lowDur++;
        }
        if (typeof it.implicitId === 'string' && it.implicitId) {
          if (seenImp[it.implicitId]) dupImps++;
          seenImp[it.implicitId] = true;
        }
      }
    }
    if (highStress > 0) {
      score -= Math.min(30, highStress * 12);
      issues.push({ level: highStress >= 2 ? 'danger' : 'warn', code: 'high_stress', text: isEn ? (highStress + ' hero(es) >=60 stress — visit Tavern') : (highStress + ' 名英雄压力 ≥60，建议先去酒馆减压') });
    }
    if (lowDur > 0) {
      score -= Math.min(20, lowDur * 8);
      issues.push({ level: 'warn', code: 'low_durability', text: isEn ? (lowDur + ' gear piece(s) <=25% durability — repair at Blacksmith') : (lowDur + ' 件装备耐久 ≤25%，建议铁匠铺修理') });
    }
    if (emptySlots > 0) {
      score -= Math.min(20, emptySlots * 6);
      issues.push({ level: 'warn', code: 'empty_core_slots', text: isEn ? (emptySlots + ' empty weapon/armor slot(s)') : ('存在 ' + emptySlots + ' 个武器/护甲空槽位') });
    }
    if (dupImps > 0) {
      score -= Math.min(15, dupImps * 8);
      issues.push({ level: 'warn', code: 'dup_implicit', text: isEn ? (dupImps + ' duplicate Boss implicit(s) wasted') : ('有 ' + dupImps + ' 处同区首领基底重复未叠加') });
    }
    var minTorch = diff === 'apprentice' ? 4 : 6;
    var minFood = diff === 'apprentice' ? 6 : 8;
    var torchCnt = Number.isFinite(Number(sup.torch)) ? Number(sup.torch) : 0;
    var foodCnt = Number.isFinite(Number(sup.food)) ? Number(sup.food) : 0;
    if (torchCnt < minTorch || foodCnt < minFood) {
      score -= 15;
      issues.push({ level: 'warn', code: 'low_supplies', text: isEn ? ('Low supplies (Torch ' + torchCnt + '/' + minTorch + ', Food ' + foodCnt + '/' + minFood + ')') : ('补给偏少（火把 ' + torchCnt + '/' + minTorch + '，食物 ' + foodCnt + '/' + minFood + '）') });
    }

    score = Math.max(0, Math.min(100, Math.round(score)));
    var status = score >= 80 ? 'READY' : (score >= 55 ? 'WARN' : 'DANGER');
    var summaryText = status === 'READY'
      ? (isEn ? ('✅ Ready to Embark (' + score + '/100)') : ('✅ 整备就绪（评分 ' + score + '/100）'))
      : ((status === 'DANGER' ? '🚨 ' : '⚠️ ') + (issues[0] ? issues[0].text : ''));
    return { status: status, score: score, regionId: typeof regionId === 'string' ? regionId : '', difficulty: diff, issues: issues, summaryText: summaryText };
  }

  function renderExpeditionReadinessHtml(report, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    if (!report || typeof report !== 'object') return '';
    var st = _escH13(report.status || 'WARN');
    var sc = Number.isFinite(Number(report.score)) ? Math.round(Number(report.score)) : 0;
    var issues = Array.isArray(report.issues) ? report.issues.filter(Boolean) : [];
    var itemsHtml = issues.length
      ? ('<ul class="dd-ready-list">' + issues.slice(0, 4).map(function (it) {
          return '<li class="ready-' + _escH13(it.level || 'warn') + '">' + _escH13(it.text || '') + '</li>';
        }).join('') + '</ul>')
      : ('<div class="dd-ready-ok">' + (isEn ? 'All systems green — safe to embark.' : '全队状态、耐久与补给均达标，可直接出征。') + '</div>');
    return '<div class="dd-readiness-card status-' + st.toLowerCase() + '" data-score="' + sc + '">' +
      '<div class="dd-ready-head"><strong>' + _escH13(report.summaryText || '') + '</strong></div>' +
      itemsHtml +
      '</div>';
  }


  function renderBossDossierHtml(dossier, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    if (!dossier || typeof dossier !== 'object' || !dossier.ok) return '';
    var bosses = Array.isArray(dossier.bosses) ? dossier.bosses : [];
    var imps = Array.isArray(dossier.bossImplicits) ? dossier.bossImplicits : [];
    var bossLine = bosses.map(function (b) {
      var nm = _escH13(isEn ? (b.nameEn || b.nameZh || b.id) : (b.nameZh || b.nameEn || b.id));
      var wk = Array.isArray(b.weakestResists) && b.weakestResists.length
        ? (' (' + (isEn ? 'Weak: ' : '弱点：') + b.weakestResists.map(function (w) { return _escH13(w.key) + ' ' + w.val + '%'; }).join(', ') + ')')
        : '';
      return '<span class="dossier-boss-chip">👑 ' + nm + wk + '</span>';
    }).join(' ');
    var impLine = imps.map(function (im) {
      return '<span class="dossier-imp-chip">★ ' + _escH13(isEn ? (im.nameEn || im.nameZh || im.id) : (im.nameZh || im.id)) + '</span>';
    }).join(' ');
    return '<div class="dd-boss-dossier-card" data-region="' + _escH13(dossier.regionId || '') + '">' +
      '<div class="dossier-head"><strong>' + _escH13(dossier.summaryText || '') + '</strong></div>' +
      '<div class="dossier-bosses">' + bossLine + '</div>' +
      '<div class="dossier-implicits">' + impLine + '</div>' +
      '</div>';
  }

  function syncEmbarkReadinessBanner(party, regionId, difficulty, supplies, opts) {
    var rep = evaluateExpeditionReadiness(party, regionId, difficulty, supplies, opts);
    var html = renderExpeditionReadinessHtml(rep, opts);
    if (typeof document !== 'undefined' && document && typeof document.getElementById === 'function') {
      var host = document.getElementById('ddEmbarkReadinessHost');
      if (!host && typeof document.createElement === 'function') {
        var parentBar = document.getElementById('hamletFacilitiesBar');
        if (parentBar && parentBar.appendChild) {
          host = document.createElement('div');
          host.id = 'ddEmbarkReadinessHost';
          host.style.cssText = 'margin-top:6px;';
          parentBar.appendChild(host);
        }
      }
      if (host) host.innerHTML = html;
    }
    return rep;
  }


  function renderWeeklyDigestAndMilestonesHtml(saveState, opts) {
    var o = opts || {};
    var en = (typeof o.forceEn === 'boolean') ? o.forceEn : isEnglish();
    var st = (saveState && typeof saveState === 'object') ? saveState : ((global && global.G) || {});
    var digest = (global && global.DDRetention && typeof global.DDRetention.computeWeeklyExpeditionDigest === 'function')
      ? global.DDRetention.computeWeeklyExpeditionDigest(st, { forceEn: en })
      : null;
    var ms = (global && global.DDOnboardCoach && typeof global.DDOnboardCoach.computeProgressionMilestones === 'function')
      ? global.DDOnboardCoach.computeProgressionMilestones(st, { forceEn: en })
      : null;
    var roster = Array.isArray(st.roster) ? st.roster : [];
    var roleBal = (global && typeof global.evaluateRosterRoleBalance === 'function')
      ? global.evaluateRosterRoleBalance(roster, { forceEn: en })
      : null;

    var weekNum = (digest && Number.isFinite(Number(digest.week))) ? Number(digest.week) : Math.max(1, Number(st.week || 1));
    var pct = (ms && Number.isFinite(Number(ms.pct))) ? Math.max(0, Math.min(100, Math.round(Number(ms.pct)))) : 0;
    var doneCnt = (ms && Number.isFinite(Number(ms.completedCount))) ? Number(ms.completedCount) : 0;
    var totalCnt = (ms && Number.isFinite(Number(ms.totalCount))) ? Number(ms.totalCount) : 6;
    var nextGoal = (ms && ms.nextMilestone && (ms.nextMilestone.title || ms.nextMilestone.label))
      ? String(ms.nextMilestone.title || ms.nextMilestone.label)
      : (en ? 'All Milestones Complete' : '全里程碑已达成');
    var focusLine = (digest && digest.summaryText)
      ? String(digest.summaryText)
      : (en ? ('Week ' + weekNum + ' Sanctuary Active') : ('第 ' + weekNum + ' 周据点整备中'));
    var roleLine = (roleBal && roleBal.summaryText)
      ? '<div class="dd-wdm-role" style="margin-top:4px;font-size:11px;color:#cbd5e1;">' + escHtml(roleBal.summaryText) + '</div>'
      : '';

    return '<div class="dd-weekly-digest-card" data-week="' + escHtml(weekNum) + '" data-milestone-pct="' + escHtml(pct) + '" ' +
      'style="padding:8px 10px;border-radius:10px;background:rgba(18,15,26,0.92);border:1px solid rgba(229,185,99,0.34);color:#f3ead8;font-size:11.5px;line-height:1.45;max-width:100%;box-sizing:border-box;">' +
      '<div class="dd-wdm-head" style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:4px;">' +
        '<strong style="color:#fde68a;">' + escHtml(en ? ('🗓️ Week ' + weekNum + ' Progress') : ('🗓️ 第 ' + weekNum + ' 周征程总览')) + '</strong>' +
        '<span class="dd-wdm-badge" style="padding:1px 7px;border-radius:999px;background:rgba(74,222,128,0.16);border:1px solid rgba(74,222,128,0.4);color:#86efac;font-weight:800;font-size:10.5px;">' +
          escHtml((en ? 'Mastery ' : '里程碑 ') + doneCnt + '/' + totalCnt + ' (' + pct + '%)') +
        '</span>' +
      '</div>' +
      '<div class="dd-wdm-focus" style="color:#e2d9c5;">' + escHtml(focusLine) + '</div>' +
      '<div class="dd-wdm-bar" style="height:5px;margin:5px 0;border-radius:999px;background:rgba(255,255,255,0.1);overflow:hidden;">' +
        '<div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#f59e0b,#4ade80);"></div>' +
      '</div>' +
      '<div class="dd-wdm-next" style="font-size:11px;color:#93c5fd;">' + escHtml((en ? 'Next Goal: ' : '下阶段目标：') + nextGoal) + '</div>' +
      roleLine +
    '</div>';
  }


  function renderLootUpgradeBannerHtml(droppedItems, roster, opts) {
    var o = opts || {};
    var en = (typeof o.forceEn === 'boolean') ? o.forceEn : isEnglish();
    if (typeof global.detectRosterUpgrades !== 'function') return '';
    var drops = Array.isArray(droppedItems) ? droppedItems : [];
    var up = global.detectRosterUpgrades(drops, Array.isArray(roster) ? roster : [], { forceEn: en });
    if (!up || !Array.isArray(up.upgrades) || !up.upgrades.length) return '';
    var rows = up.upgrades.slice(0, 3).map(function (u) {
      var origItem = drops.find(function (d) { return d && d.id && d.id === u.itemId; }) || {};
      var rollVal = Number.isFinite(Number(origItem.rollPct)) ? Number(origItem.rollPct) : Number(u.rollPct || 0);
      var badge = (global.DDEquipSvg && typeof global.DDEquipSvg.renderEquipTierFrameBadge === 'function')
        ? global.DDEquipSvg.renderEquipTierFrameBadge(origItem.rarity || 'rare', rollVal, { hasImplicit: !!(origItem.implicit || origItem.bossImplicit) })
        : '';
      return '<div class="dd-loot-upg-row" style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;padding:3px 0;border-top:1px solid rgba(255,255,255,0.08);">' +
        '<span>⬆️ <b>' + escHtml(u.heroName || u.heroId || '') + '</b> · ' + escHtml(u.itemName || origItem.zh_name || origItem.zh || origItem.name || u.itemId || '') + ' ' + badge + '</span>' +
        '<span style="color:#86efac;font-weight:800;">+' + escHtml(Math.round(Number(u.scoreDelta || 0) * 10) / 10) + '</span>' +
      '</div>';
    }).join('');
    return '<div class="dd-loot-upg-banner" style="margin:6px 0;padding:7px 9px;border-radius:9px;background:rgba(16,32,24,0.92);border:1px solid rgba(74,222,128,0.42);font-size:11.5px;color:#e2f8ec;">' +
      '<div style="font-weight:800;color:#86efac;margin-bottom:3px;">' + escHtml(en ? ('✨ Gear Upgrades Found (' + up.upgrades.length + ')') : ('✨ 发现可提升装备（' + up.upgrades.length + ' 件）')) + '</div>' +
      rows +
    '</div>';
  }

  function renderPostBattleReportHtml(combatState, opts) {
    var o = opts || {};
    var en = (typeof o.forceEn === 'boolean') ? o.forceEn : isEnglish();
    var pm = (combatState && combatState.postmortem && combatState.postmortem.ok)
      ? combatState.postmortem
      : ((global.DDCombat && typeof global.DDCombat.diagnoseBattleOutcome === 'function') ? global.DDCombat.diagnoseBattleOutcome(combatState, { forceEn: en }) : null);
    if (!pm || !pm.ok) return '';
    var col = pm.grade === 'S' ? '#4ade80' : (pm.grade === 'A' ? '#38bdf8' : (pm.grade === 'B' ? '#fde047' : '#f87171'));
    var tips = Array.isArray(pm.recommendations) && pm.recommendations.length
      ? '<div class="dd-pbr-tip" style="margin-top:4px;font-size:11px;color:#fde68a;">💡 ' + escHtml(pm.recommendations[0]) + '</div>'
      : '';
    return '<div class="dd-post-battle-report" data-grade="' + escHtml(pm.grade) + '" style="margin:6px 0;padding:8px 10px;border-radius:9px;background:rgba(18,15,26,0.92);border:1px solid ' + col + ';font-size:11.5px;color:#f3ead8;">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
        '<strong style="color:' + col + ';">' + escHtml((en ? 'Battle Grade ' : '战局评级 ') + pm.grade) + '</strong>' +
        '<span style="font-size:10.5px;color:#cbd5e1;">' + escHtml(pm.rounds + 'R · HP ' + pm.avgHpPct + '% · ⚡' + pm.reactions) + '</span>' +
      '</div>' +
      '<div style="margin-top:3px;">' + escHtml(pm.summaryText || '') + '</div>' +
      tips +
    '</div>';
  }


  // H14-7: XSS-safe mobile-friendly Best-in-Slot upgrade plan card with roll-quality badges
  function renderBestInSlotPlanHtml(plan, opts) {
    var en = !!(opts && opts.forceEn) || isEnglish();
    if (!plan || !plan.ok || !Array.isArray(plan.recommendations) || !plan.recommendations.length) {
      var emptyMsg = (plan && plan.summaryText) || (en ? '✅ Current loadout is already optimal' : '✅ 当前配装已达仓库最优');
      return '<div class="dd-bis-plan dd-bis-empty" style="margin:6px 0;padding:7px 10px;border-radius:8px;background:rgba(15,23,42,0.86);border:1px solid rgba(56,189,248,0.32);font-size:11.5px;color:#cbd5e1;">' +
        escHtml(emptyMsg) + '</div>';
    }
    var rows = plan.recommendations.slice(0, 6).map(function (rec) {
      var badge = (global.DDEquipSvg && typeof global.DDEquipSvg.renderEquipTierFrameBadge === 'function')
        ? global.DDEquipSvg.renderEquipTierFrameBadge(rec.rarity || 'rare', rec.rollPct || 50, { hasImplicit: !!rec.bossImplicit })
        : null;
      var badgeHtml = (badge && badge.html)
        ? badge.html
        : '<span style="padding:1px 5px;border-radius:4px;background:rgba(250,204,21,0.16);color:#fde047;font-size:10px;">' + escHtml(String(rec.rollPct || 50) + '%') + '</span>';
      var infTag = rec.soulInfused
        ? '<span style="padding:1px 5px;border-radius:4px;background:rgba(168,85,247,0.22);color:#d8b4fe;font-size:10px;">' + (en ? 'Soul' : '魂注') + '</span>'
        : '';
      var impTag = rec.bossImplicit
        ? '<span style="padding:1px 5px;border-radius:4px;background:rgba(244,63,94,0.2);color:#fda4af;font-size:10px;">👑</span>'
        : '';
      return '<div class="dd-bis-row" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;padding:4px 0;border-top:1px solid rgba(148,163,184,0.16);">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;min-width:0;">' +
          '<span style="color:#94a3b8;font-size:10.5px;">[' + escHtml(rec.slot || '') + ']</span>' +
          '<strong style="color:#f8fafc;">' + escHtml(rec.recommendedItemName || rec.recommendedItemId || '') + '</strong>' +
          badgeHtml + infTag + impTag +
        '</div>' +
        '<span style="color:#4ade80;font-weight:700;white-space:nowrap;">+' + escHtml(String(rec.scoreDelta || 0)) + '</span>' +
      '</div>';
    }).join('');
    return '<div class="dd-bis-plan" data-upgrades="' + escHtml(String(plan.upgradeCount || plan.recommendations.length)) + '" style="margin:6px 0;padding:8px 10px;border-radius:9px;background:rgba(15,23,42,0.92);border:1px solid rgba(74,222,128,0.42);font-size:11.5px;color:#e2e8f0;">' +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">' +
        '<strong style="color:#86efac;">' + escHtml(plan.summaryText || '') + '</strong>' +
        '<span style="font-size:10.5px;color:#cbd5e1;">' + escHtml((en ? 'Infused ' : '魂注 ') + (plan.soulInfusedCount || 0) + '/2') + '</span>' +
      '</div>' +
      rows +
    '</div>';
  }


  // H14-11: XSS-safe combined campfire respite plan + party doctrine synergy tactical brief card
  function renderCampPlanAndDoctrineBriefHtml(campPlan, doctrineMatrix, opts) {
    var en = !!(opts && opts.forceEn) || isEnglish();
    var cp = (campPlan && typeof campPlan === 'object') ? campPlan : null;
    var dm = (doctrineMatrix && typeof doctrineMatrix === 'object') ? doctrineMatrix : null;
    if (!cp && !dm) return '';
    var campHtml = '';
    if (cp && cp.summaryText) {
      var actPills = Array.isArray(cp.actions)
        ? cp.actions.slice(0, 5).map(function (a) {
            return '<span style="padding:2px 6px;border-radius:5px;background:rgba(251,191,36,0.15);border:1px solid rgba(251,191,36,0.35);color:#fde68a;font-size:10.5px;">' +
              escHtml((a.icon || '🔥') + (a.zh || a.id || '') + '(' + (a.cost || 0) + ')') + '</span>';
          }).join('')
        : '';
      var ambBadge = cp.ambushPrevented
        ? '<span style="padding:1px 6px;border-radius:4px;background:rgba(74,222,128,0.18);color:#86efac;font-size:10px;">' + (en ? '🛡️ No Ambush' : '🛡️ 防伏击') + '</span>'
        : '<span style="padding:1px 6px;border-radius:4px;background:rgba(248,113,113,0.2);color:#fca5a5;font-size:10px;">' + (en ? '⚠️ Ambush Risk' : '⚠️ 有伏击风险') + '</span>';
      campHtml = '<div class="dd-camp-plan-sec" style="margin-bottom:5px;">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">' +
          '<strong style="color:#fcd34d;">' + escHtml(cp.summaryText) + '</strong>' + ambBadge +
        '</div>' +
        (actPills ? '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px;">' + actPills + '</div>' : '') +
      '</div>';
    }
    var docHtml = '';
    if (dm && (dm.summaryText || dm.summaryZh)) {
      var docTitle = en ? (dm.summaryEn || dm.summaryText || '') : (dm.summaryZh || dm.summaryText || '');
      var tipsList = en ? (dm.tipsEn || []) : (dm.tipsZh || []);
      var tipRow = (Array.isArray(tipsList) && tipsList.length)
        ? '<div style="margin-top:3px;color:#93c5fd;font-size:10.5px;">💡 ' + escHtml(tipsList[0]) + '</div>'
        : '';
      docHtml = '<div class="dd-doctrine-brief-sec" style="' + (campHtml ? 'padding-top:5px;border-top:1px solid rgba(148,163,184,0.18);' : '') + '">' +
        '<div style="color:#e2e8f0;font-weight:600;">' + escHtml(docTitle) + '</div>' +
        tipRow +
      '</div>';
    }
    return '<div class="dd-camp-doctrine-brief" style="margin:6px 0;padding:8px 10px;border-radius:9px;background:rgba(15,23,42,0.92);border:1px solid rgba(125,211,252,0.34);font-size:11.5px;color:#e2e8f0;">' +
      campHtml + docHtml +
    '</div>';
  }

  global.DDSanctuaryUX = {
    SANCTUARY_THEMES: SANCTUARY_THEMES,
    SUPPLY_PRESETS: SUPPLY_PRESETS,
    PARTY_SLOT_META: PARTY_SLOT_META,
    isEnglish: isEnglish,
    refreshLanguage: refreshLanguage,
    applyTheme: applyTheme,
    getSavedThemeId: getSavedThemeId,
    getSavedSupplyPresetId: getSavedSupplyPresetId,
    setSavedSupplyPresetId: setSavedSupplyPresetId,
    applySupplyPresetToSupplies: applySupplyPresetToSupplies,
    getPartyPresets: getPartyPresets,
    savePartyPreset: savePartyPreset,
    loadPartyPreset: loadPartyPreset,
    resolveValidPartyUids: resolveValidPartyUids,
    renderGuildWorkbench: renderGuildWorkbench,
    getSelectedGuildHeroUid: getSelectedGuildHeroUid,
    formatSetPreviewHtml: formatSetPreviewHtml,
    renderSetPreviewCard: renderSetPreviewCard,
    syncSetPreviews: syncSetPreviews,
    filterReactions: filterReactions,
    renderReactionCodexHtml: renderReactionCodexHtml,
    mountReactionCodex: mountReactionCodex,
    renderM5TacticsCodexHtml: renderM5TacticsCodexHtml,
    computeExpeditionReadiness: computeExpeditionReadiness,
    renderReadinessStripHtml: renderReadinessStripHtml,
    syncExpeditionReadinessStrip: syncExpeditionReadinessStrip,
    getTorchTensionSpec: getTorchTensionSpec,
    renderTorchTensionPillHtml: renderTorchTensionPillHtml,
    getCurioRiskHint: getCurioRiskHint,
    syncDungeonTensionHud: syncDungeonTensionHud,
    computeEquipComparisonDeltas: computeEquipComparisonDeltas,
    renderEquipDeltaPillsHtml: renderEquipDeltaPillsHtml,
    scoreGearUpgradeForHero: scoreGearUpgradeForHero,
    getOnboardingChecklist: getOnboardingChecklist,
    renderOnboardingStripHtml: renderOnboardingStripHtml,
    dismissOnboarding: dismissOnboarding,
    ABYSS_CHALLENGE_TIERS: ABYSS_CHALLENGE_TIERS,
    getAbyssChallengeTier: getAbyssChallengeTier,
    renderAbyssMilestoneBadgeHtml: renderAbyssMilestoneBadgeHtml,
    computeRespiteRecoveryPlan: computeRespiteRecoveryPlan,
    renderRespitePlanHtml: renderRespitePlanHtml,
    computeSquadSynergySummary: computeSquadSynergySummary,
    renderSquadSynergyHtml: renderSquadSynergyHtml,
    resolveQuickActionKeybinding: resolveQuickActionKeybinding,
    bindQuickActionShortcuts: bindQuickActionShortcuts,
    computeMetaCollectionProgress: computeMetaCollectionProgress,
    renderMetaCollectionHtml: renderMetaCollectionHtml,
    recordDiscoveredReaction: recordDiscoveredReaction,
    buildExpeditionAfterActionSummary: buildExpeditionAfterActionSummary,
    renderAfterActionSummaryHtml: renderAfterActionSummaryHtml,
    recordAbyssDepthProgress: recordAbyssDepthProgress,
    computePartyReachableReactions: computePartyReachableReactions,
    computeSupplyRunwayForecast: computeSupplyRunwayForecast,
    diagnosePartyBuildGaps: diagnosePartyBuildGaps,
    computeRegionMatchupAdvice: computeRegionMatchupAdvice,
    renderRegionMatchupHtml: renderRegionMatchupHtml,
    recommendNextGearUpgradeStep: recommendNextGearUpgradeStep,
    computeThreeRouteReadiness: computeThreeRouteReadiness,
    suggestRosterSwapForRegion: suggestRosterSwapForRegion,
    computeSmartSupplyLoadout: computeSmartSupplyLoadout,
    computeBlacksmithCraftAdvisor: computeBlacksmithCraftAdvisor,
    computePreEmbarkScorecard: computePreEmbarkScorecard,
    computeTavernRecoverySchedule: computeTavernRecoverySchedule,
    validateSanctuaryUiState: validateSanctuaryUiState,
    computeEquipSwapDeltaPreview: computeEquipSwapDeltaPreview,
    buildRecommendedPartyForExpedition: buildRecommendedPartyForExpedition,
    computeCompleteExpeditionBriefing: computeCompleteExpeditionBriefing,
    renderEquipCompareHtml: renderEquipCompareHtml,
    evaluateExpeditionReadiness: evaluateExpeditionReadiness,
    renderExpeditionReadinessHtml: renderExpeditionReadinessHtml,
    renderBossDossierHtml: renderBossDossierHtml,
    syncEmbarkReadinessBanner: syncEmbarkReadinessBanner,
    renderWeeklyDigestAndMilestonesHtml: renderWeeklyDigestAndMilestonesHtml,
    renderLootUpgradeBannerHtml: renderLootUpgradeBannerHtml,
    renderPostBattleReportHtml: renderPostBattleReportHtml,
    renderBestInSlotPlanHtml: renderBestInSlotPlanHtml,
    renderCampPlanAndDoctrineBriefHtml: renderCampPlanAndDoctrineBriefHtml
  };

  if (global && global.DDEvents && typeof global.DDEvents.on === 'function') {
    global.DDEvents.on('sanctuary:lang_change', function (ev) {
      try {
        refreshLanguage();
        if (ev && ev.dismissOnboarding) dismissOnboarding();
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
    global.DDEvents.on('sanctuary:refresh', function (ev) {
      try {
        var st = (ev && ev.state) || (global && global.DDState) || {};
        var heroUid = getSelectedGuildHeroUid();
        syncSetPreviews(st, heroUid);
        var uiCheck = validateSanctuaryUiState(st);
        var supply = computeSupplyRunwayForecast(st, ev && ev.regionId);
        var craft = computeBlacksmithCraftAdvisor(st, ev && ev.bsLv);
        var tavern = computeTavernRecoverySchedule(st);
        var recParty = buildRecommendedPartyForExpedition(st, ev && ev.regionId);
        var briefing = computeCompleteExpeditionBriefing(st, ev && ev.regionId, ev && ev.diffId);
        var torchHtml = renderTorchTensionPillHtml(st && st.torch);
        var bisHtml = renderBestInSlotPlanHtml(st, heroUid);
        var campHtml = renderCampPlanAndDoctrineBriefHtml(st, ev && ev.regionId);
        syncEmbarkReadinessBanner(st, ev && ev.regionId, ev && ev.diffId);
        if (ev && typeof ev.onResult === 'function') {
          ev.onResult({
            heroUid: heroUid, uiCheck: uiCheck, supply: supply, craft: craft,
            tavern: tavern, recParty: recParty, briefing: briefing,
            torchHtml: torchHtml, bisHtml: bisHtml, campHtml: campHtml
          });
        }
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
    global.DDEvents.on('sanctuary:equip_preview', function (ev) {
      try {
        var delta = computeEquipSwapDeltaPreview(ev && ev.hero, ev && ev.nextItem, ev && ev.slot);
        var cmpHtml = renderEquipCompareHtml(ev && ev.curItem, ev && ev.nextItem);
        var lootHtml = renderLootUpgradeBannerHtml(ev && ev.hero, ev && ev.lootItems);
        if (ev && typeof ev.onResult === 'function') ev.onResult({ delta: delta, cmpHtml: cmpHtml, lootHtml: lootHtml });
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
    var _onBattleDone = function (ev) {
      try {
        var aarHtml = renderAfterActionSummaryHtml(ev && ev.report);
        var postHtml = renderPostBattleReportHtml(ev && ev.report);
        if (ev && typeof ev.onResult === 'function') ev.onResult({ aarHtml: aarHtml, postHtml: postHtml });
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    };
    global.DDEvents.on('combat:victory', _onBattleDone);
    global.DDEvents.on('combat:defeat', _onBattleDone);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_daily_seed_and_share.js === */
/* Overload Chibi-Dungeon — M5_R39
 * 1) UTC Daily Fixed-Seed Challenge (Mulberry32 deterministic PRNG + 8 tactical mutators)
 * 2) OCD1-... Build Share Code (encode / checksum-verified decode / 1-click apply)
 * 3) Canvas 9:16 Battle Report Poster 1-Click PNG Export
 */
(function (global) {
  'use strict';
  if (typeof window === 'undefined' && typeof globalThis === 'undefined') return;
  var root = typeof window !== 'undefined' ? window : globalThis;
  if (root.__DD_M5_R39_LOADED__) return;
  root.__DD_M5_R39_LOADED__ = true;

  var DAILY_REC_KEY = 'dd_m5r39_daily_records_v1';
  var BUILD_PREFIX = 'OCD1-';

  var DAILY_MUTATORS = [
    { id: 'ember_surge', nameZh: '🔥 烬火狂潮', nameEn: 'Ember Surge', descZh: '全员灼烧伤害 +25%，每回合火把光照额外 -3', descEn: '+25% Burn DMG, -3 extra Torch/turn' },
    { id: 'frost_conduct', nameZh: '❄️ 极寒超导', nameEn: 'Frost Conduct', descZh: '冻结与感电触发超导伤害 +30%，敌方首回合护盾 +15%', descEn: '+30% Superconduct DMG, +15% Enemy T1 Shield' },
    { id: 'gale_tempo', nameZh: '⚡ 疾风连携', nameEn: 'Gale Tempo', descZh: '全队速度 +2，敌方暴击率 +8%', descEn: 'Party SPD +2, Enemy CRIT +8%' },
    { id: 'blood_pact', nameZh: '🩸 血月契约', nameEn: 'Blood Pact', descZh: '流血与治疗效果 +20%，压力获取 +15%', descEn: '+20% Bleed/Heal, +15% Stress taken' },
    { id: 'aegis_bastion', nameZh: '🛡️ 圣盾壁垒', nameEn: 'Aegis Bastion', descZh: '开局全队护盾 +18%，Boss 破盾前减伤 +15%', descEn: '+18% Start Shield, Boss +15% DR until broken' },
    { id: 'void_tide', nameZh: '🌀 虚空潮汐', nameEn: 'Void Tide', descZh: '第 3 回合起全员技能冷却 -1，敌方攻击 +12%', descEn: 'T3+ Skill CD -1, Enemy ATK +12%' },
    { id: 'relic_feast', nameZh: '💎 秘宝狂欢', nameEn: 'Relic Feast', descZh: '金币与传家宝掉落 +45%，精英遭遇率提升', descEn: '+45% Gold/Heirloom loot, more Elites' },
    { id: 'desperate_edge', nameZh: '⚔️ 绝境反击', nameEn: 'Desperate Edge', descZh: '生命低于 50% 时伤害 +28% 且暴击 +10%', descEn: 'Below 50% HP: +28% DMG & +10% CRIT' }
  ];

  var DEFAULT_REGIONS = [
    { id: 'northern_frost', zh_name: '极北霜林·黑森冰原', en_name: 'Northern Frost · Blackwood Wastes' },
    { id: 'celtic_mists', zh_name: '迷雾荒原·翡翠异界', en_name: 'Celtic Mists · Emerald Otherworld' },
    { id: 'mediterranean_hades', zh_name: '冥河神殿·地中海废土', en_name: 'Styx Sanctum · Mediterranean Ruins' },
    { id: 'ancient_cradle', zh_name: '两河圣域·须弥魔狱', en_name: 'Ancient Cradle · Sumerian Abyss' },
    { id: 'yomi_hyakki', zh_name: '逢魔东瀛·黄泉百鬼', en_name: 'Yomi Hyakki · Twilight Isles' },
    { id: 'mesoamerica_eclipse', zh_name: '日蚀神庙·米克特兰死界', en_name: 'Eclipse Temple · Mictlan Underworld' },
    { id: 'rlyeh_abyss', zh_name: '拉莱耶深渊·极暗禁区', en_name: "R'lyeh Abyss · Darkest Rift" }
  ];

  var DEFAULT_HEROES = [
    { id: 'gpt_dragon', zh_name: 'GPT 龙娘', en_name: 'GPT Dragon', classZh: '前排 · 防御龙', classEn: 'Frontline · Tank' },
    { id: 'mistral_baguette', zh_name: 'Mistral 法棍猫猫', en_name: 'Mistral Baguette', classZh: '剑士', classEn: 'Duelist' },
    { id: 'claude_flame', zh_name: 'Claude 克劳德', en_name: 'Claude Flame', classZh: '火焰 · 魔法师', classEn: 'Pyromancer' },
    { id: 'minimax_conch', zh_name: 'MiniMax 海螺娘', en_name: 'MiniMax Conch', classZh: '减压 · 辅助', classEn: 'Support · Bard' },
    { id: 'qwen_alch', zh_name: 'Qwen 炼金猫猫', en_name: 'Qwen Alchemist', classZh: '炼金 · 瘟疫', classEn: 'Alchemist · Blight' },
    { id: 'grok_vamp', zh_name: 'Grok 血族领主', en_name: 'Grok Vampire', classZh: '吸血 · 突袭', classEn: 'Vampire · Raider' },
    { id: 'gemini_cat', zh_name: 'Gemini 星猫刺客', en_name: 'Gemini Star Cat', classZh: '连击 · 暴击', classEn: 'Assassin · Crit' },
    { id: 'ds_whale', zh_name: 'DeepSeek 深渊鲸', en_name: 'DeepSeek Whale', classZh: '重装 · 护盾', classEn: 'Heavy · Shield' }
  ];

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fnv1a32(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  function fnv1aHex(str) {
    return fnv1a32(str).toString(16).padStart(8, '0');
  }

  // Deterministic Mulberry32 PRNG
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getUtcDateKey(dateObj) {
    var d = dateObj instanceof Date ? dateObj : new Date();
    var y = d.getUTCFullYear();
    var m = String(d.getUTCMonth() + 1).padStart(2, '0');
    var day = String(d.getUTCDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function getDailyChallengeSpec(dateKeyOpt) {
    var dateKey = (typeof dateKeyOpt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateKeyOpt))
      ? dateKeyOpt
      : getUtcDateKey();
    var seedInt = fnv1a32('OVERLOAD_DD_DAILY_V1_' + dateKey);
    var rng = mulberry32(seedInt);

    var regions = (Array.isArray(root.DD_REGIONS) && root.DD_REGIONS.length) ? root.DD_REGIONS : DEFAULT_REGIONS;
    var heroes = (Array.isArray(root.DD_HEROES) && root.DD_HEROES.length) ? root.DD_HEROES : DEFAULT_HEROES;

    var region = regions[Math.floor(rng() * regions.length)];
    var mutator = DAILY_MUTATORS[Math.floor(rng() * DAILY_MUTATORS.length)];
    var diffId = rng() < 0.55 ? 'veteran' : 'champion';
    var diffZh = diffId === 'champion' ? '冠军试炼' : '老兵征途';
    var diffEn = diffId === 'champion' ? 'Champion Trial' : 'Veteran Quest';

    // Pick 4 distinct featured heroes deterministically
    var pool = heroes.slice();
    var squad = [];
    for (var i = 0; i < 4 && pool.length > 0; i++) {
      var idx = Math.floor(rng() * pool.length);
      var pick = pool.splice(idx, 1)[0];
      squad.push({ id: pick.id, zh_name: pick.zh_name || pick.name || pick.id, en_name: pick.en_name || pick.name_en || pick.zh_name || pick.id, classZh: pick.classZh || '', classEn: pick.classEn || '' });
    }

    var compactDate = dateKey.replace(/-/g, '');
    return {
      dateKey: dateKey,
      seedInt: seedInt,
      seedCode: 'DAILY-' + compactDate + '-' + seedInt.toString(16).padStart(8, '0').toUpperCase(),
      regionId: region.id,
      regionNameZh: region.zh_name || region.name || region.id,
      regionNameEn: region.en_name || region.zh_name || region.name || region.id,
      diffId: diffId,
      diffZh: diffZh,
      diffEn: diffEn,
      mutator: mutator,
      featuredSquad: squad
    };
  }

  function bytesToBase64Url(str) {
    var utf8 = unescape(encodeURIComponent(str));
    var b64 = (typeof btoa === 'function') ? btoa(utf8) : Buffer.from(str, 'utf8').toString('base64');
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToStr(b64u) {
    var clean = String(b64u || '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    while (clean.length % 4) clean += '=';
    if (typeof atob === 'function') return decodeURIComponent(escape(atob(clean)));
    return Buffer.from(clean, 'base64').toString('utf8');
  }

  function getLiveGameState() {
    try {
      if (root.__DD_M5_R37_API__ && typeof root.__DD_M5_R37_API__.getGameState === 'function') {
        return root.__DD_M5_R37_API__.getGameState();
      }
      if (typeof root.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
        return root.__DD_GET_SAVE_SNAPSHOT__();
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return null;
  }

  function encodeBuildShareCode(stateOpt) {
    var g = stateOpt || getLiveGameState();
    if (!g || !Array.isArray(g.roster)) {
      return { ok: false, error: isDailyEn() ? 'No active squad state available' : '当前无可用小队状态' };
    }
    var uids = Array.isArray(g.partyUids) && g.partyUids.length
      ? g.partyUids
      : g.roster.slice(0, 4).map(function (h) { return h.uid; });

    var party = [];
    var heroNames = [];
    for (var i = 0; i < uids.length && party.length < 4; i++) {
      var h = g.roster.find(function (x) { return x.uid === uids[i]; });
      if (!h) continue;
      var eqList = [];
      if (h.equipment && typeof h.equipment === 'object') {
        Object.keys(h.equipment).forEach(function (slot) {
          var item = h.equipment[slot];
          if (typeof item === 'string' && item) eqList.push(item);
          else if (item && typeof item === 'object' && item.id) eqList.push(item.id);
        });
      }
      party.push({
        id: h.id || 'gpt_dragon',
        lv: Number(h.level) || 1,
        p: h.heroPath || 'wanderer',
        e: h.evoBranch || '',
        q: eqList.slice(0, 6)
      });
      heroNames.push(isDailyEn() ? (h.en_name || h.name_en || h.zh_name || h.id) : (h.zh_name || h.id));
    }
    if (!party.length) return { ok: false, error: isDailyEn() ? 'Party is empty; cannot generate build code' : '队伍为空，无法生成构筑码' };

    var payload = {
      v: 1,
      w: Number(g.week) || 1,
      d: (g.exp && g.exp.dailySeed && g.exp.dailySeed.dateKey) ? g.exp.dailySeed.dateKey : getUtcDateKey(),
      r: (g.exp && g.exp.regionId) || 'ruins',
      p: party
    };
    var b64 = bytesToBase64Url(JSON.stringify(payload));
    var chk = fnv1aHex(b64);
    var code = BUILD_PREFIX + chk + '-' + b64;
    return {
      ok: true,
      code: code,
      heroNames: heroNames,
      summaryZh: isDailyEn() ? ('4-Hero Build: ' + heroNames.join(' / ') + ' (Week ' + payload.w + ')') : ('4人构筑：' + heroNames.join(' / ') + '（第 ' + payload.w + ' 周）')
    };
  }

  function decodeBuildShareCode(codeStr) {
    var raw = String(codeStr || '').trim();
    if (!raw || raw.indexOf(BUILD_PREFIX) !== 0) {
      return { ok: false, error: isDailyEn() ? 'Invalid build code format (must start with OCD1-)' : '构筑码格式无效（需以 OCD1- 开头）' };
    }
    var rest = raw.slice(BUILD_PREFIX.length);
    var dash = rest.indexOf('-');
    if (dash !== 8) return { ok: false, error: isDailyEn() ? 'Build code checksum header corrupted' : '构筑码校验头损坏' };
    var chk = rest.slice(0, 8);
    var b64 = rest.slice(9).replace(/\s+/g, '');
    if (fnv1aHex(b64) !== chk) {
      return { ok: false, error: isDailyEn() ? 'Build code checksum mismatch; please copy the full code' : '构筑码校验和不匹配，请检查是否复制完整' };
    }
    try {
      var parsed = JSON.parse(base64UrlToStr(b64));
      if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.p) || !parsed.p.length) {
        return { ok: false, error: isDailyEn() ? 'Incomplete build code payload' : '构筑码数据结构不完整' };
      }
      var cleanParty = parsed.p.slice(0, 4).map(function (m) {
        return {
          id: String(m.id || 'gpt_dragon').replace(/[^a-z0-9_]/gi, ''),
          lv: Math.max(0, Math.min(6, Number(m.lv) || 1)),
          p: String(m.p || 'wanderer').replace(/[^a-z0-9_]/gi, ''),
          e: (m.e === 'branchA' || m.e === 'branchB') ? m.e : '',
          q: Array.isArray(m.q) ? m.q.slice(0, 6).map(function (x) { return String(x).slice(0, 48); }) : []
        };
      });
      var byId = root.DD_HERO_BY_ID || {};
      var names = cleanParty.map(function (m) {
        return isDailyEn() ? ((byId[m.id] && (byId[m.id].en_name || byId[m.id].name_en || byId[m.id].zh_name)) || m.id) : ((byId[m.id] && byId[m.id].zh_name) || m.id);
      });
      return {
        ok: true,
        build: { v: 1, w: Number(parsed.w) || 1, d: String(parsed.d || ''), r: String(parsed.r || 'ruins'), p: cleanParty },
        heroNames: names,
        summaryZh: (isDailyEn() ? 'Decoded Build: ' : '已解析构筑：') + names.join(' / ')
      };
    } catch (err) {
      return { ok: false, error: (isDailyEn() ? 'Build code decode failed: ' : '构筑码解析失败：') + String(err && err.message || err) };
    }
  }

  function applyBuildShareCode(codeStr) {
    var dec = decodeBuildShareCode(codeStr);
    if (!dec.ok) return dec;
    var g = getLiveGameState();
    if (!g || !Array.isArray(g.roster)) return { ok: false, error: isDailyEn() ? 'Game state not ready yet' : '游戏状态尚未就绪' };

    var newUids = [];
    var matchedCount = 0;
    dec.build.p.forEach(function (entry) {
      var hero = g.roster.find(function (h) { return h.id === entry.id && newUids.indexOf(h.uid) === -1; });
      if (hero) {
        if (entry.p) hero.heroPath = entry.p;
        if (entry.e) hero.evoBranch = entry.e;
        newUids.push(hero.uid);
        matchedCount++;
      }
    });
    if (newUids.length && root.__DD_PARTY_API__ && typeof root.__DD_PARTY_API__.applyPartyUids === 'function') {
      // Fill remaining slots from existing roster so squad stays 4 if available
      g.roster.forEach(function (h) {
        if (newUids.length < 4 && newUids.indexOf(h.uid) === -1) newUids.push(h.uid);
      });
      root.__DD_PARTY_API__.applyPartyUids(newUids);
    }
    return {
      ok: true,
      matchedCount: matchedCount,
      heroNames: dec.heroNames,
      summaryZh: isDailyEn() ? ('✅ Build imported (' + matchedCount + '/' + dec.build.p.length + ' roster heroes matched): ' + dec.heroNames.join(' / ')) : ('✅ 已导入构筑（匹配 ' + matchedCount + '/' + dec.build.p.length + ' 名在营英雄）：' + dec.heroNames.join(' / '))
    };
  }

  // Pure Client-Side Canvas 9:16 Battle Report Poster (540x960 crisp PNG)
  function renderBattleReportCardCanvas(opts) {
    if (typeof document === 'undefined') return null;
    opts = opts || {};
    var W = 540, H = 960;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;

    var daily = opts.daily || getDailyChallengeSpec();
    var g = opts.state || getLiveGameState() || {};
    var buildRes = encodeBuildShareCode(g);
    var buildCode = buildRes.ok ? buildRes.code : (BUILD_PREFIX + 'DEMO0000-V1');

    // 1. Dark-fantasy obsidian gradient background
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1d1438');
    bg.addColorStop(0.45, '#120c24');
    bg.addColorStop(1, '#0b0816');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle diagonal arcane grid
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.07)';
    ctx.lineWidth = 1;
    for (var gx = -H; gx < W + H; gx += 36) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx + H * 0.4, H);
      ctx.stroke();
    }

    // Outer gold frame
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(26, 26, W - 52, H - 52);

    var _en = isDailyEn();
    // 2. Header Banner
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(_en ? '⚔️ Overload · Chibi-Dungeon' : '⚔️ 无限超载 · Q版暗黑地牢', 44, 78);

    ctx.fillStyle = '#c4b5fd';
    ctx.font = '600 14.5px system-ui, -apple-system, sans-serif';
    ctx.fillText((_en ? 'UTC Daily Seed Report · ' : 'UTC 每日固定种子战报 · ') + daily.dateKey + ' · ' + daily.seedCode, 44, 108);

    // Divider
    ctx.fillStyle = 'rgba(251, 191, 36, 0.38)';
    ctx.fillRect(44, 126, W - 88, 2);

    // 3. Daily Mutator Highlight Box
    ctx.fillStyle = 'rgba(251, 191, 36, 0.11)';
    ctx.fillRect(44, 146, W - 88, 92);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(44, 146, W - 88, 92);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
    ctx.fillText((_en ? ('Mutator: ' + (daily.mutator.nameEn || daily.mutator.nameZh) + '  [' + daily.diffEn + ']') : ('今日词缀：' + daily.mutator.nameZh + '  [' + daily.diffZh + ']')), 60, 178);
    ctx.fillStyle = '#f3e8ff';
    ctx.font = '500 14px system-ui, -apple-system, sans-serif';
    ctx.fillText((_en ? ('Region: ' + daily.regionNameEn) : ('区域：' + daily.regionNameZh)), 60, 204);
    ctx.fillStyle = '#d8b4fe';
    ctx.fillText(_en ? (daily.mutator.descEn || daily.mutator.descZh) : daily.mutator.descZh, 60, 226);

    // 4. KPI Stats Row (3 cards)
    var kpis = _en ? [
      { label: 'WEEK', val: 'Week ' + (g.week || 1) },
      { label: 'TREASURY', val: '🪙 ' + (g.gold || 650) },
      { label: 'ROSTER', val: (Array.isArray(g.roster) ? g.roster.length : 4) + ' Heroes' }
    ] : [
      { label: '当前周数', val: '第 ' + (g.week || 1) + ' 周' },
      { label: '军资储备', val: '🪙 ' + (g.gold || 650) },
      { label: '在营英雄', val: (Array.isArray(g.roster) ? g.roster.length : 4) + ' 位' }
    ];
    for (var k = 0; k < kpis.length; k++) {
      var kx = 44 + k * 154;
      ctx.fillStyle = 'rgba(139, 92, 246, 0.14)';
      ctx.fillRect(kx, 258, 142, 74);
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.38)';
      ctx.strokeRect(kx, 258, 142, 74);
      ctx.fillStyle = '#c4b5fd';
      ctx.font = '600 13px system-ui, -apple-system, sans-serif';
      ctx.fillText(kpis[k].label, kx + 14, 284);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 21px system-ui, -apple-system, sans-serif';
      ctx.fillText(kpis[k].val, kx + 14, 316);
    }

    // 5. Active 4-Hero Vanguard Squad Section
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(_en ? '🛡️ 4-Hero Expedition Vanguard' : '🛡️ 4 人远征出战编队与流派', 44, 372);

    var uids = Array.isArray(g.partyUids) && g.partyUids.length ? g.partyUids : [];
    var squad = uids.map(function (u) {
      return Array.isArray(g.roster) ? g.roster.find(function (x) { return x.uid === u; }) : null;
    }).filter(Boolean);
    if (!squad.length) squad = daily.featuredSquad;

    for (var s = 0; s < 4; s++) {
      var hy = 390 + s * 86;
      var hero = squad[s] || { zh_name: '待命位', en_name: 'Open Slot', classZh: '自由编队', classEn: 'Flex Slot' };
      ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
      ctx.fillRect(44, hy, W - 88, 74);
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
      ctx.strokeRect(44, hy, W - 88, 74);

      // Rank badge
      ctx.fillStyle = '#4c1d95';
      ctx.fillRect(56, hy + 15, 44, 44);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
      ctx.fillText('R' + (s + 1), 67, hy + 43);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
      ctx.fillText(_en ? (hero.en_name || hero.name_en || hero.zh_name || hero.id || 'Hero') : (hero.zh_name || hero.id || '英雄'), 114, hy + 34);

      ctx.fillStyle = '#a5b4fc';
      ctx.font = '500 13px system-ui, -apple-system, sans-serif';
      var subLine = (_en ? (hero.classEn || hero.classZh || 'Vanguard') : (hero.classZh || '远征先锋')) +
        (hero.level != null ? (' · Lv.' + hero.level) : '') +
        (hero.evoBranch ? (_en ? (' · Evo: ' + (hero.evoBranch === 'branchA' ? 'Path A' : 'Path B')) : (' · 质变:' + (hero.evoBranch === 'branchA' ? '分支A' : '分支B'))) : '');
      ctx.fillText(subLine, 114, hy + 56);
    }

    // 6. Build Share Code & Deterministic Visual Fingerprint Grid
    ctx.fillStyle = 'rgba(15, 10, 30, 0.92)';
    ctx.fillRect(44, 754, W - 88, 152);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.strokeRect(44, 754, W - 88, 152);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(_en ? '🔗 Build Share Code (1-Click Import in Expedition)' : '🔗 构筑分享码（游戏内“远征”一键导入）', 60, 784);

    ctx.fillStyle = '#e9d5ff';
    ctx.font = '600 12px monospace';
    var shortDisplay = buildCode.length > 42 ? (buildCode.slice(0, 42) + '...') : buildCode;
    ctx.fillText(shortDisplay, 60, 812);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 12.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(_en ? 'Copy seed & build code to race today\'s UTC board!' : '扫描/复制同款种子与构筑，挑战今日 UTC 榜单！', 60, 844);
    ctx.fillText(_en ? 'Overload · Chibi Dark Dungeon · 9:16 Run Card' : 'Overload · Chibi Dark Dungeon · 9:16 战报长图', 60, 872);

    // Deterministic 7x7 geometric visual fingerprint matrix on bottom-right
    var fpRng = mulberry32(fnv1a32(buildCode));
    var cell = 11;
    var ox = W - 44 - 16 - 7 * cell;
    var oy = 796;
    ctx.fillStyle = '#1e1638';
    ctx.fillRect(ox - 4, oy - 4, 7 * cell + 8, 7 * cell + 8);
    for (var gy = 0; gy < 7; gy++) {
      for (var gx2 = 0; gx2 < 7; gx2++) {
        if (fpRng() > 0.45) {
          ctx.fillStyle = (gx2 + gy) % 2 === 0 ? '#fbbf24' : '#a78bfa';
          ctx.fillRect(ox + gx2 * cell + 1, oy + gy * cell + 1, cell - 2, cell - 2);
        }
      }
    }

    return canvas;
  }

  function openShareCardModal() {
    if (typeof document === 'undefined') return false;
    var daily = getDailyChallengeSpec();
    var canvas = renderBattleReportCardCanvas({ daily: daily });
    if (!canvas) return false;
    var dataUrl = canvas.toDataURL('image/png');

    var modal = document.getElementById('ddShareCardModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'ddShareCardModal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:10950;background:rgba(6,4,14,0.82);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;';
      document.body.appendChild(modal);
    }
    var _en = isDailyEn();
    modal.style.display = 'flex';
    modal.innerHTML =
      '<div style="max-width:400px;width:100%;max-height:92dvh;overflow-y:auto;background:#16102b;border:1.5px solid rgba(251,191,36,0.65);border-radius:16px;padding:14px;color:#f8f5ff;box-sizing:border-box;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">' +
          '<strong style="color:#fde68a;font-size:15px;">' + (_en ? '📸 9:16 Battle Report Card' : '📸 9:16 战报分享长图') + '</strong>' +
          '<button type="button" id="btnCloseShareCard" class="q-btn q-btn-coral" aria-label="' + (_en ? 'Close battle report card' : '关闭战报长图') + '" title="' + (_en ? 'Close battle report card' : '关闭战报长图') + '" style="min-width:44px;min-height:44px;"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>' +
        '</div>' +
        '<img id="ddShareCardImg" src="' + dataUrl + '" alt="' + (_en ? '9:16 Battle Report Card' : '9:16 战报长图') + '" style="width:100%;height:auto;border-radius:10px;border:1px solid rgba(167,139,250,0.4);display:block;margin-bottom:10px;">' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<a id="btnDownloadSharePng" href="' + dataUrl + '" download="overload_dd_report_' + daily.dateKey.replace(/-/g, '') + '.png" class="q-btn q-btn-gold" style="flex:1 1 160px;text-align:center;text-decoration:none;min-height:44px;display:inline-flex;align-items:center;justify-content:center;">' + (_en ? '💾 Download PNG Card' : '💾 下载 PNG 战报图') + '</a>' +
          '<button type="button" id="btnCopyCodeFromModal" class="q-btn" style="flex:1 1 130px;min-height:44px;">' + (_en ? '🔗 Copy Build Code' : '🔗 复制构筑码') + '</button>' +
        '</div>' +
      '</div>';

    var btnClose = document.getElementById('btnCloseShareCard');
    if (btnClose) btnClose.onclick = function () { try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.65 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } modal.style.display = 'none'; };
    modal.onclick = function (e) { if (e.target === modal) modal.style.display = 'none'; };

    var btnCopy = document.getElementById('btnCopyCodeFromModal');
    if (btnCopy) {
      btnCopy.onclick = function () {
        var enc = encodeBuildShareCode();
        if (enc.ok) copyTextSafe(enc.code);
        try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { pitchMul: enc.ok ? 1.08 : 0.72, gainScale: 0.7 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        btnCopy.textContent = enc.ok ? (_en ? '✅ Copied OCD1' : '✅ 已复制 OCD1') : (_en ? '❌ Export Failed' : '❌ 生成失败');
      };
    }
    return { ok: true, width: canvas.width, height: canvas.height, dataUrlLen: dataUrl.length };
  }


  var _pendingDailySeed = null;

  function seedStrToUint32(seedStr) {
    return fnv1a32(String(seedStr || 'OCD-DEFAULT')) >>> 0;
  }

  function createSeededRng(seedStr) {
    return mulberry32(seedStrToUint32(seedStr));
  }

  function armPendingDailySeed(spec) {
    _pendingDailySeed = spec || null;
    return _pendingDailySeed;
  }

  function consumePendingDailySeed() {
    var s = _pendingDailySeed;
    _pendingDailySeed = null;
    return s;
  }

  function applyDailyMutatorInit(combatState, dailySeed) {
    if (!combatState || !dailySeed || !dailySeed.mutator) return { applied: false };
    var mid = dailySeed.mutator.id;
    combatState.dailySeed = dailySeed;
    var summary = [];
    if (mid === 'frost_conduct' && Array.isArray(combatState.enemies)) {
      combatState.enemies.forEach(function (e) {
        if (!e || e.dead) return;
        var sh = Math.max(1, Math.round((e.maxHp || 20) * 0.15));
        e.shield = (e.shield || 0) + sh;
      });
      summary.push('敌方首回合护盾+15%');
    } else if (mid === 'aegis_bastion' && Array.isArray(combatState.heroes)) {
      combatState.heroes.forEach(function (h) {
        if (!h || h.dead) return;
        var sh = Math.max(1, Math.round((h.maxHp || 30) * 0.18));
        h.shield = (h.shield || 0) + sh;
      });
      summary.push('全队开局护盾+18%');
    } else if (mid === 'gale_tempo') {
      summary.push('全队速度+2/敌暴击+8%');
    } else if (mid === 'void_tide') {
      summary.push('敌方攻击+12%/T3+技能冷却-1');
    } else if (mid === 'ember_surge') {
      summary.push('灼烧+25%/每回合火把-3');
    } else if (mid === 'blood_pact') {
      summary.push('流血与治疗+20%/压力+15%');
    } else if (mid === 'relic_feast') {
      summary.push('金币与传家宝+45%/精英遭遇提升');
    } else if (mid === 'desperate_edge') {
      summary.push('生命<50%伤害+28%/暴击+10%');
    }
    if (Array.isArray(combatState.log)) {
      var _mEn = isDailyEn();
      combatState.log.push(_mEn
        ? ('📅 [Daily Seed ' + dailySeed.seedCode + '] ' + (dailySeed.mutator.nameEn || dailySeed.mutator.nameZh) + ' active: ' + (dailySeed.mutator.descEn || dailySeed.mutator.descZh))
        : ('📅 [每日种子 ' + dailySeed.seedCode + '] ' + dailySeed.mutator.nameZh + ' 生效：' + (summary.join('，') || dailySeed.mutator.descZh)));
    }
    return { applied: true, mutatorId: mid, summary: summary };
  }

  function launchDailyChallenge() {
    var spec = getDailyChallengeSpec();
    try {
      var recs = JSON.parse(localStorage.getItem(DAILY_REC_KEY) || '{}');
      recs[spec.dateKey] = { seedCode: spec.seedCode, attempts: ((recs[spec.dateKey] && recs[spec.dateKey].attempts) || 0) + 1, lastTs: Date.now() };
      localStorage.setItem(DAILY_REC_KEY, JSON.stringify(recs));
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }

    var diffSel = document.getElementById('mapDiffSelect');
    if (diffSel) diffSel.value = spec.diffId;
    var launchBtn = document.querySelector('#regionMapGrid [data-launch="' + spec.regionId + '"]') ||
      document.querySelector('#regionMapGrid [data-launch]');
    if (launchBtn) {
      armPendingDailySeed(spec);
      launchBtn.click();
      var g = getLiveGameState();
      if (g && g.exp && !g.exp.dailySeed) {
        g.exp.dailySeed = spec;
      }
      return { ok: true, spec: spec };
    }
    return { ok: false, spec: spec };
  }

  function copyTextSafe(text) {
    var fallback = function () {
      try {
        if (typeof document === 'undefined') return;
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    };
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).catch(fallback);
      } else {
        fallback();
      }
    } catch (_) { fallback(); }
  }

  function isDailyEn() {
    try {
      if (root && typeof root.__DD_LANG__ === 'string' && root.__DD_LANG__) return /^en/i.test(root.__DD_LANG__);
      if (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) return true;
      var st = getLiveGameState();
      if (st && /^en/i.test(st.lang || '')) return true;
      if (root.G && /^en/i.test(root.G.lang || '')) return true;
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function mountExpeditionDailyHub() {
    if (typeof document === 'undefined') return;
    var secExp = document.getElementById('secExpedition');
    if (!secExp) return;

    var _en = isDailyEn();
    var spec = getDailyChallengeSpec();
    var existing = document.getElementById('ddM5R39HubCard');
    var card = existing || document.createElement('div');
    card.id = 'ddM5R39HubCard';
    card.style.cssText = 'margin:8px 0 12px;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,#1d1438 0%,#120d24 100%);border:1.5px solid rgba(251,191,36,0.52);color:#f5f0ff;';
    card.innerHTML =
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
        '<div>' +
          '<div style="font-size:14.5px;font-weight:900;color:#fde68a;">' + (_en ? ('📅 UTC Daily Fixed-Seed Challenge · ' + escHtml(spec.dateKey)) : ('📅 UTC 每日固定种子挑战 · ' + escHtml(spec.dateKey))) + '</div>' +
          '<div style="font-size:12px;color:#d8ccf0;margin-top:2px;">' + (_en ? ('Seed <b>' + escHtml(spec.seedCode) + '</b> · Region: ' + escHtml(spec.regionNameEn) + ' (' + escHtml(spec.diffEn) + ') · ' + escHtml(spec.mutator.nameEn || spec.mutator.nameZh) + ' (' + escHtml(spec.mutator.descEn || spec.mutator.descZh) + ')') : ('种子 <b>' + escHtml(spec.seedCode) + '</b> · 区域：' + escHtml(spec.regionNameZh) + '（' + escHtml(spec.diffZh) + '）· ' + escHtml(spec.mutator.nameZh) + '（' + escHtml(spec.mutator.descZh) + '）')) + '</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
        '<button type="button" id="btnLaunchDailySeed" class="q-btn q-btn-coral" style="min-height:44px;">' + (_en ? '⚔️ Start Daily Seed Run' : '⚔️ 开启今日固定种子挑战') + '</button>' +
        '<button type="button" id="btnCopyBuildCode" class="q-btn q-btn-gold" style="min-height:44px;">' + (_en ? '🔗 Copy Build Code (OCD1)' : '🔗 复制构筑码 (OCD1)') + '</button>' +
        '<button type="button" id="btnImportBuildCode" class="q-btn" style="min-height:44px;">' + (_en ? '📥 Import Build Code' : '📥 导入构筑码') + '</button>' +
        '<button type="button" id="btnExportShareCard" class="q-btn" style="min-height:44px;">' + (_en ? '📸 Export 9:16 Run Card' : '📸 生成 9:16 战报长图') + '</button>' +
      '</div>' +
      '<div id="ddM5R39InlineBox" style="display:none;margin-top:8px;padding:8px 10px;border-radius:10px;background:#100b1e;border:1px solid rgba(167,139,250,0.4);font-size:12px;"></div>';

    if (!existing) {
      var grid = document.getElementById('regionMapGrid');
      if (grid && grid.parentNode === secExp) secExp.insertBefore(card, grid);
      else secExp.appendChild(card);
    }

    var box = document.getElementById('ddM5R39InlineBox');
    document.getElementById('btnLaunchDailySeed').onclick = function () {
      try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('door_open', { gainScale: 0.78 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      return launchDailyChallenge();
    };
    document.getElementById('btnExportShareCard').onclick = function () {
      try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      return openShareCardModal();
    };

    document.getElementById('btnCopyBuildCode').onclick = function () {
      var enc = encodeBuildShareCode();
      box.style.display = 'block';
      if (!enc.ok) {
        try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.6 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        box.innerHTML = '<span style="color:#fca5a5;">❌ ' + escHtml(enc.error) + '</span>';
        return;
      }
      try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { pitchMul: 1.08, gainScale: 0.72 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      copyTextSafe(enc.code);
      var encSummary = isDailyEn()
        ? (enc.summaryEn || ('Build code exported (' + ((enc.payload && enc.payload.party && enc.payload.party.length) || 4) + ' heroes)'))
        : enc.summaryZh;
      box.innerHTML =
        '<div style="color:#fde68a;font-weight:800;margin-bottom:4px;">✅ ' + escHtml(encSummary) + '</div>' +
        '<input id="ddBuildCodeOut" type="text" readonly aria-label="' + (isDailyEn() ? 'Exported build share code' : '已导出的构筑分享码') + '" style="width:100%;box-sizing:border-box;background:#0a0714;color:#e9d5ff;border:1px solid rgba(167,139,250,0.4);border-radius:6px;padding:6px;font-family:monospace;font-size:11px;user-select:text;-webkit-user-select:text;">';
      var out = document.getElementById('ddBuildCodeOut');
      if (out) { out.value = enc.code; out.select(); }
    };

    document.getElementById('btnImportBuildCode').onclick = function () {
      try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.68 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      box.style.display = 'block';
      box.innerHTML =
        '<div style="color:#fde68a;font-weight:800;margin-bottom:4px;">' + (isDailyEn() ? '📥 Paste OCD1-... Build Share Code:' : '📥 粘贴 OCD1-... 构筑分享码：') + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<input id="ddBuildCodeIn" type="text" placeholder="OCD1-..." aria-label="' + (isDailyEn() ? 'Build share code' : '构筑分享码') + '" style="flex:1 1 200px;background:#0a0714;color:#f8f5ff;border:1px solid rgba(167,139,250,0.45);border-radius:6px;padding:6px;font-family:monospace;font-size:11px;user-select:text;-webkit-user-select:text;">' +
          '<button type="button" id="btnApplyBuildCode" class="q-btn q-btn-gold" style="min-height:44px;">' + (isDailyEn() ? '✅ Apply Build' : '✅ 一键应用构筑') + '</button>' +
        '</div>' +
        '<div id="ddBuildImportStatus" style="margin-top:4px;color:#cbd5e1;"></div>';
      var applyBtn = document.getElementById('btnApplyBuildCode');
      if (applyBtn) {
        applyBtn.onclick = function () {
          var inp = document.getElementById('ddBuildCodeIn');
          var st = document.getElementById('ddBuildImportStatus');
          var res = applyBuildShareCode(inp ? inp.value : '');
          try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx(res.ok ? 'equip' : 'ui_click', res.ok ? { gainScale: 0.78 } : { pitchMul: 0.72, gainScale: 0.6 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          if (st) {
            st.style.color = res.ok ? '#86efac' : '#fca5a5';
            var resMsg = isDailyEn()
              ? (res.summaryEn || ('Applied build (' + (res.matchedCount || 0) + ' heroes matched)'))
              : res.summaryZh;
            st.textContent = res.ok ? ('✅ ' + resMsg) : ('❌ ' + res.error);
          }
        };
      }
    };
  }

  root.DDDailySeedAndShare = {
    DAILY_MUTATORS: DAILY_MUTATORS,
    mulberry32: mulberry32,
    getUtcDateKey: getUtcDateKey,
    getDailyChallengeSpec: getDailyChallengeSpec,
    encodeBuildShareCode: encodeBuildShareCode,
    decodeBuildShareCode: decodeBuildShareCode,
    applyBuildShareCode: applyBuildShareCode,
    renderBattleReportCardCanvas: renderBattleReportCardCanvas,
    openShareCardModal: openShareCardModal,
    launchDailyChallenge: launchDailyChallenge,
    seedStrToUint32: seedStrToUint32,
    createSeededRng: createSeededRng,
    armPendingDailySeed: armPendingDailySeed,
    consumePendingDailySeed: consumePendingDailySeed,
    applyDailyMutatorInit: applyDailyMutatorInit,
    mountExpeditionDailyHub: mountExpeditionDailyHub
  };

  if (typeof document !== 'undefined') {
    var boot = function () {
      mountExpeditionDailyHub();
      ['btnLangHamlet', 'btnLangStage', 'tabExpedition'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) {
          el.addEventListener('click', function () {
            if (typeof setTimeout === 'function') setTimeout(mountExpeditionDailyHub, 50);
            else mountExpeditionDailyHub();
          });
        }
      });
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('dd:lang-changed', function () { mountExpeditionDailyHub(); });
      }
    };
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', function () {
        if (typeof setTimeout === 'function') setTimeout(boot, 100); else boot();
      });
    } else if (typeof setTimeout === 'function') {
      setTimeout(boot, 100);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_vault_batch_salvage.js === */
/* ============================================================================
   M5_R51: Blacksmith Vault Batch-Salvage & Rarity Quick-Filter
   - Safe deterministic batch-salvage of spare Common/Rare/Epic vault items
     into Gold + Forge Ore with automatic protection for Legendary/Mythic,
     Class Relics, Infused Sets, and Enhanced Crafted items.
   - Renders #ddVaultSalvageBar right above #vaultGrid in #secBlacksmith.
   - Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
   ============================================================================ */
(function (global) {
  'use strict';

  var TIER_ORDER = { common: 1, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythic: 5 };
  var SALVAGE_TABLE = {
    common:   { gold: 25,  ore: 1 },
    uncommon: { gold: 30,  ore: 1 },
    rare:     { gold: 55,  ore: 2 },
    epic:     { gold: 110, ore: 4 },
  };

  function isProtectedItem(it) {
    if (!it) return true;
    var r = String(it.rarity || 'common').toLowerCase();
    if (r === 'legendary' || r === 'mythic') return true;
    if (it.isClassRelic || it.heroRestrict) return true;
    if (it.infusedSetId || it.corruptionId) return true;
    if (it.isCrafted && Number(it.enhanceLv || 0) >= 1) return true;
    return false;
  }

  function getItemSalvageValue(it) {
    if (!it || isProtectedItem(it)) return { gold: 0, ore: 0, eligible: false };
    var r = String(it.rarity || 'common').toLowerCase();
    var row = SALVAGE_TABLE[r];
    if (!row) return { gold: 0, ore: 0, eligible: false };
    return { gold: row.gold, ore: row.ore, eligible: true };
  }

  function previewBatchSalvage(G, eqById, maxTier) {
    var out = { count: 0, goldGain: 0, oreGain: 0, indices: [], protectedSkipped: 0 };
    if (!G || !Array.isArray(G.vault) || !eqById) return out;
    var maxOrd = TIER_ORDER[String(maxTier || 'rare').toLowerCase()] || 2;
    if (maxOrd > 3) maxOrd = 3; // Never allow legendary/mythic batch salvage

    for (var i = 0; i < G.vault.length; i++) {
      var it = eqById[G.vault[i]];
      if (!it) continue;
      if (isProtectedItem(it)) {
        out.protectedSkipped++;
        continue;
      }
      var ord = TIER_ORDER[String(it.rarity || 'common').toLowerCase()] || 99;
      if (ord <= maxOrd) {
        var val = getItemSalvageValue(it);
        if (val.eligible) {
          out.count++;
          out.goldGain += val.gold;
          out.oreGain += val.ore;
          out.indices.push(i);
        }
      }
    }
    return out;
  }

  function executeBatchSalvage(G, eqById, maxTier) {
    var prev = previewBatchSalvage(G, eqById, maxTier);
    if (!prev.count) return { count: 0, goldGain: 0, oreGain: 0 };
    for (var k = prev.indices.length - 1; k >= 0; k--) {
      G.vault.splice(prev.indices[k], 1);
    }
    G.gold = (G.gold || 0) + prev.goldGain;
    G.forgeOre = (G.forgeOre || 0) + prev.oreGain;
    return { count: prev.count, goldGain: prev.goldGain, oreGain: prev.oreGain };
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddVaultSalvageStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddVaultSalvageStyle';
    st.textContent =
      '#ddVaultSalvageBar{margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:rgba(24,18,44,0.92);border:1.5px solid rgba(167,139,250,0.42);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}' +
      '#ddVaultSalvageBar .dd-vs-info{flex:1 1 220px;min-width:0;font-size:12px;color:#e9d5ff;line-height:1.4;}' +
      '#ddVaultSalvageBar .dd-vs-sub{font-size:11px;color:#c4b5fd;margin-top:2px;}' +
      '#ddVaultSalvageBar .dd-vs-ctrl{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}' +
      '#ddVaultSalvageBar select{min-height:44px;padding:6px 10px;border-radius:10px;background:#1a1333;color:#fef3c7;border:1.5px solid rgba(251,191,36,0.5);font-size:12px;font-weight:700;}' +
      '#ddVaultSalvageBar #btnBatchSalvageVault{min-height:44px;min-width:132px;padding:6px 14px;border-radius:10px;font-size:12.5px;font-weight:800;cursor:pointer;border:1.5px solid #fbbf24;background:linear-gradient(180deg,#6d4a1b,#472d0e);color:#fef08a;white-space:nowrap;}' +
      '#ddVaultSalvageBar #btnBatchSalvageVault:disabled{opacity:0.45;cursor:not-allowed;}';
    document.head.appendChild(st);
  }

  function renderVaultSalvageBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('vaultGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var eqById = o.eqById || global.DD_EQUIP_BY_ID || {};
    var isEn = Boolean((G && G.lang === 'en') || ((!G || !G.lang) && global.__DD_LANG__ === 'en'));
    var tier = global._ddSalvageMaxTier || 'rare';

    var bar = document.getElementById('ddVaultSalvageBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddVaultSalvageBar';
      grid.parentNode.insertBefore(bar, grid);
    }
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-live', 'polite');
    bar.setAttribute('aria-label', isEn ? 'Batch salvage spare vault gear' : '仓库闲置装备一键批量分解');

    var prev = previewBatchSalvage(G, eqById, tier);
    bar.dataset.salvageCount = String(prev.count);
    bar.innerHTML =
      '<div class="dd-vs-info">' +
        '<div><b>♻️ ' + (isEn ? 'Batch Salvage Spare Gear' : '仓库一键批量分解') + '</b> · ' +
          (prev.count > 0
            ? (isEn
                ? ('<b>' + prev.count + '</b> items → <b style="color:#fde047">+' + prev.goldGain + 'G</b> & <b style="color:#7dd3fc">+' + prev.oreGain + ' Ore</b>')
                : ('可分解 <b style="color:#fde047">' + prev.count + ' 件</b> → <b style="color:#fde047">+' + prev.goldGain + 'G</b> · <b style="color:#7dd3fc">+' + prev.oreGain + ' 精铁</b>'))
            : (isEn ? 'No eligible spare items in this tier' : '当前档位暂无可分解闲置装备')) +
        '</div>' +
        '<div class="dd-vs-sub">🔒 ' + (isEn ? 'Auto-protected: Legendary/Mythic, Class Relics, Infused & Enhanced gear' : '自动锁定保护：传说/神话、专属遗物、注灵与已强化装备（绝不误拆）') + '</div>' +
      '</div>' +
      '<div class="dd-vs-ctrl">' +
        '<select id="ddSalvageTierSel" aria-label="' + (isEn ? 'Salvage Tier' : '分解品质档位') + '">' +
          '<option value="common"' + (tier === 'common' ? ' selected' : '') + '>' + (isEn ? 'Common only' : '仅分解普通装') + '</option>' +
          '<option value="rare"' + (tier === 'rare' ? ' selected' : '') + '>' + (isEn ? 'Rare & below' : '稀有及以下') + '</option>' +
          '<option value="epic"' + (tier === 'epic' ? ' selected' : '') + '>' + (isEn ? 'Epic & below' : '史诗及以下') + '</option>' +
        '</select>' +
        '<button type="button" id="btnBatchSalvageVault" aria-label="' + (isEn ? ('Batch salvage ' + prev.count + ' spare items') : ('一键批量分解 ' + prev.count + ' 件闲置装备')) + '"' + (prev.count > 0 ? '' : ' disabled') + '>' +
          (isEn ? ('♻️ Salvage (' + prev.count + ')') : ('♻️ 一键分解 (' + prev.count + ')')) +
        '</button>' +
      '</div>';

    var sel = document.getElementById('ddSalvageTierSel');
    if (sel) {
      sel.onchange = function () {
        global._ddSalvageMaxTier = sel.value;
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.65 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        renderVaultSalvageBar(G, o);
      };
    }
    var btn = document.getElementById('btnBatchSalvageVault');
    if (btn) {
      btn.onclick = function () {
        var runSalvage = function () {
          var res = executeBatchSalvage(G, eqById, global._ddSalvageMaxTier || 'rare');
          if (res && res.count > 0) {
            try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('chest_coin', { gainScale: 0.82 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          }
          if (typeof o.onSalvaged === 'function') o.onSalvaged(res);
        };
        if (typeof global.openConfirmModal === 'function') {
          global.openConfirmModal(
            isEn ? '♻️ Confirm Batch Vault Salvage?' : '♻️ 确认批量分解仓库低阶装备？',
            isEn ? ('Salvage ' + prev.count + ' unprotected low-tier items for +' + prev.goldGain + 'G and +' + prev.oreGain + ' Ore?') : ('即将批量分解 ' + prev.count + ' 件未保护装备，预计获得 +' + prev.goldGain + '🪙 与 +' + prev.oreGain + ' 精铁，确认执行？'),
            runSalvage
          );
        } else {
          runSalvage();
        }
      };
    }
    if (typeof window !== 'undefined' && window.addEventListener && !global.__ddVaultSalvageLangBound) {
      global.__ddVaultSalvageLangBound = true;
      window.addEventListener('dd:lang-changed', function () {
        if (document.getElementById('vaultGrid')) {
          renderVaultSalvageBar((global.DDAppState && global.DDAppState.G) || G, o);
        }
      });
    }
    return prev;
  }

  global.DDVaultBatchSalvage = {
    isProtectedItem: isProtectedItem,
    getItemSalvageValue: getItemSalvageValue,
    previewBatchSalvage: previewBatchSalvage,
    executeBatchSalvage: executeBatchSalvage,
    renderVaultSalvageBar: renderVaultSalvageBar,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_codex_quick_search.js === */
/**
 * Overload: Chibi-Dungeon — M5_R56 Codex Quick Search & Multi-Tab Filter Bar
 * Mounts #ddCodexSearchBar inside #glossaryModal to filter Combat Glossary terms,
 * 48 Elemental Reactions, and M5 Tactics / 7 Apex Boss subrules in real time.
 * Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddCodexQuickSearchStyles';
  var BAR_ID = 'ddCodexSearchBar';
  var INPUT_ID = 'ddCodexSearchInput';
  var CLEAR_ID = 'btnCodexSearchClear';
  var COUNT_ID = 'ddCodexSearchCount';
  var EMPTY_ID = 'ddCodexSearchEmpty';

  var _state = {
    query: '',
    lastStats: { tab: 'glossary', visible: 0, total: 0, query: '' }
  };

  function isEnglish() {
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined') {
        if (document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
        var bh = document.getElementById('btnLangHamlet');
        if (bh && /中文/.test(bh.textContent || '')) return true;
        var bs = document.getElementById('btnLangStage');
        if (bs && /中/.test(bs.textContent || '')) return true;
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  function tokenizeQuery(query) {
    var raw = String(query == null ? '' : query).trim().toLowerCase();
    if (!raw) return [];
    return raw.split(/\s+/).filter(Boolean);
  }

  function filterTextMatch(text, query) {
    var tokens = tokenizeQuery(query);
    if (!tokens.length) return true;
    var hay = String(text == null ? '' : text).toLowerCase();
    for (var i = 0; i < tokens.length; i++) {
      if (hay.indexOf(tokens[i]) === -1) return false;
    }
    return true;
  }

  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '#' + BAR_ID + '{display:flex;flex-direction:column;gap:6px;padding:8px 14px;background:rgba(15,23,42,0.92);border-bottom:1px solid rgba(250,204,21,0.22);box-sizing:border-box;max-width:100%;}',
      '.dd-codex-search-row{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;}',
      '#' + INPUT_ID + '{flex:1 1 160px;min-width:0;min-height:44px;padding:8px 12px;border-radius:10px;border:1px solid rgba(250,204,21,0.38);background:rgba(9,13,24,0.94);color:#f8fafc;font-size:13px;line-height:1.3;box-sizing:border-box;outline:none;}',
      '#' + INPUT_ID + ':focus{border-color:#facc15;box-shadow:0 0 0 2px rgba(250,204,21,0.22);}',
      '#' + INPUT_ID + '::placeholder{color:#94a3b8;}',
      '#' + CLEAR_ID + '{flex:0 0 auto;min-height:44px;min-width:68px;padding:0 12px;border-radius:10px;border:1px solid rgba(248,113,113,0.45);background:rgba(127,29,29,0.55);color:#fecaca;font-size:12.5px;font-weight:700;cursor:pointer;box-sizing:border-box;white-space:nowrap;}',
      '#' + CLEAR_ID + ':hover{background:rgba(153,27,27,0.78);color:#fff;}',
      '#' + CLEAR_ID + '[data-empty="1"]{opacity:0.55;}',
      '.dd-codex-search-meta{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;font-size:11.5px;color:#cbd5e1;}',
      '#' + COUNT_ID + '{color:#fde68a;font-weight:700;}',
      '#' + EMPTY_ID + '{display:none;padding:8px 10px;border-radius:8px;background:rgba(127,29,29,0.28);border:1px dashed rgba(248,113,113,0.48);color:#fecaca;font-size:12px;line-height:1.4;}',
      '#' + EMPTY_ID + '.visible{display:block;}'
    ].join('');
    document.head.appendChild(st);
  }

  function getActiveTab() {
    if (typeof document === 'undefined') return 'glossary';
    var activeBtn = document.querySelector('#ddGlossaryTabs .dd-glossary-tab.active');
    if (activeBtn && activeBtn.getAttribute) {
      var t = activeBtn.getAttribute('data-glossary-tab');
      if (t) return t;
    }
    var panel = document.getElementById('ddRxCodexPanel');
    if (panel && panel.classList && panel.classList.contains('active')) {
      return panel.querySelector('.dd-rx-card') ? 'reactions' : 'm5_mechs';
    }
    return 'glossary';
  }

  function getTargetCards(tab) {
    if (typeof document === 'undefined') return [];
    var nodeList = null;
    if (tab === 'reactions') {
      nodeList = document.querySelectorAll('#ddRxCodexPanel .dd-rx-card');
    } else if (tab === 'm5_mechs') {
      nodeList = document.querySelectorAll('#ddRxCodexPanel .dd-m5-codex-card');
    } else {
      nodeList = document.querySelectorAll('#glossaryBody .term-item');
    }
    return nodeList ? Array.prototype.slice.call(nodeList) : [];
  }

  function updateCopyLabels() {
    if (typeof document === 'undefined') return;
    var en = isEnglish();
    var input = document.getElementById(INPUT_ID);
    var clearBtn = document.getElementById(CLEAR_ID);
    if (input) {
      input.setAttribute('placeholder', en
        ? '🔍 Search terms, reactions, bosses...'
        : '🔍 搜索术语 / 反应 / 首领...');
      input.setAttribute('aria-label', en ? 'Search Codex entries' : '搜索图鉴条目');
    }
    if (clearBtn) {
      clearBtn.innerHTML = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ' + (en ? 'Clear' : '清空');
    }
  }

  function mount() {
    if (typeof document === 'undefined') return false;
    var modal = document.getElementById('glossaryModal');
    var body = document.getElementById('glossaryBody');
    if (!modal || !body || !body.parentNode) return false;
    injectStyles();
    var sheet = body.parentNode;
    var bar = document.getElementById(BAR_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = BAR_ID;
      bar.setAttribute('role', 'search');

      var row = document.createElement('div');
      row.className = 'dd-codex-search-row';

      var input = document.createElement('input');
      input.id = INPUT_ID;
      input.type = 'search';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.value = _state.query;

      var clearBtn = document.createElement('button');
      clearBtn.id = CLEAR_ID;
      clearBtn.type = 'button';

      row.appendChild(input);
      row.appendChild(clearBtn);

      var meta = document.createElement('div');
      meta.className = 'dd-codex-search-meta';
      var countEl = document.createElement('span');
      countEl.id = COUNT_ID;
      meta.appendChild(countEl);

      var emptyEl = document.createElement('div');
      emptyEl.id = EMPTY_ID;

      bar.appendChild(row);
      bar.appendChild(meta);
      bar.appendChild(emptyEl);

      var tabs = document.getElementById('ddGlossaryTabs');
      if (tabs && tabs.parentNode === sheet && tabs.nextSibling) {
        sheet.insertBefore(bar, tabs.nextSibling);
      } else {
        sheet.insertBefore(bar, body);
      }

      input.addEventListener('input', function () {
        _state.query = input.value || '';
        applyFilter();
      });

      input.addEventListener('keydown', function (ev) {
        if (!ev || ev.key !== 'Escape') return;
        ev.preventDefault();
        ev.stopPropagation();
        if (input.value) {
          clearQuery();
        } else {
          input.blur();
          var gm = document.getElementById('glossaryModal');
          if (gm && !gm.classList.contains('hidden')) gm.classList.add('hidden');
        }
      });

      clearBtn.addEventListener('click', function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.62 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        clearQuery();
      });
    } else {
      // Ensure search bar stays right below #ddGlossaryTabs if tabs were mounted later
      var tabsNow = document.getElementById('ddGlossaryTabs');
      if (tabsNow && tabsNow.parentNode === sheet && bar.previousSibling !== tabsNow) {
        sheet.insertBefore(bar, tabsNow.nextSibling);
      }
    }
    updateCopyLabels();
    if (body.children && body.children.length > 0) applyFilter();
    return true;
  }

  function applyFilter() {
    if (typeof document === 'undefined') return _state.lastStats;
    var en = isEnglish();
    var tab = getActiveTab();
    var cards = getTargetCards(tab);
    var q = String(_state.query || '').trim();
    var visible = 0;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var hit = !q || filterTextMatch(card.textContent || '', q);
      card.style.display = hit ? '' : 'none';
      if (hit) visible++;
    }
    var stats = { tab: tab, visible: visible, total: cards.length, query: q };
    _state.lastStats = stats;

    var countEl = document.getElementById(COUNT_ID);
    var emptyEl = document.getElementById(EMPTY_ID);
    var clearBtn = document.getElementById(CLEAR_ID);
    var tabLabel = tab === 'reactions'
      ? (en ? 'Elemental Reactions' : '元素反应')
      : (tab === 'm5_mechs'
        ? (en ? 'Tactics & Apex Bosses' : '战术原语与关底首领')
        : (en ? 'Combat Glossary' : '基础术语'));

    if (countEl) {
      if (q) {
        countEl.textContent = en
          ? (tabLabel + ': ' + visible + ' / ' + cards.length + ' matches')
          : (tabLabel + '：匹配 ' + visible + ' / ' + cards.length + ' 项');
      } else {
        countEl.textContent = en
          ? (tabLabel + ': ' + cards.length + ' entries')
          : (tabLabel + '：共 ' + cards.length + ' 项');
      }
    }
    if (clearBtn) {
      clearBtn.setAttribute('data-empty', q ? '0' : '1');
    }
    if (emptyEl) {
      if (q && cards.length > 0 && visible === 0) {
        emptyEl.textContent = en
          ? ('No matches for "' + q + '" in ' + tabLabel + '. Try clearing the filter or switching tabs above.')
          : ('当前「' + tabLabel + '」未找到包含「' + q + '」的条目，可点「清空」或切换上方其他图鉴标签继续查找。');
        emptyEl.classList.add('visible');
      } else {
        emptyEl.textContent = '';
        emptyEl.classList.remove('visible');
      }
    }
    return stats;
  }

  function setQuery(q) {
    _state.query = String(q == null ? '' : q);
    if (typeof document !== 'undefined') {
      var input = document.getElementById(INPUT_ID);
      if (input && input.value !== _state.query) input.value = _state.query;
    }
    return applyFilter();
  }

  function clearQuery() {
    return setQuery('');
  }

  function getQuery() {
    return _state.query;
  }

  function getStats() {
    return Object.assign({}, _state.lastStats);
  }

  function sync() {
    if (!mount()) return _state.lastStats;
    return applyFilter();
  }

  function initBindings() {
    if (typeof document === 'undefined') return;
    if (global.DDEvents && typeof global.DDEvents.on === 'function') {
      global.DDEvents.on('sanctuary:lang_change', function () { sync(); });
    }
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('dd:lang-changed', function () { sync(); });
    }
    document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest
        ? ev.target.closest('#btnGlossaryHamlet, #btnGlossaryStage, #btnGlossaryDungeon, #tabCodex, .dd-glossary-tab, [data-codex-tab]')
        : null;
      if (t) {
        setTimeout(sync, 40);
        setTimeout(sync, 180);
      }
    }, true);
    document.addEventListener('keydown', function (ev) {
      if (!ev || ev.isComposing || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.key !== '/' || ev.shiftKey) return;
      var gm = document.getElementById('glossaryModal');
      if (!gm || gm.classList.contains('hidden')) return;
      var tgt = ev.target;
      var tag = tgt && tgt.tagName ? tgt.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tgt && tgt.isContentEditable)) return;
      var inp = document.getElementById(INPUT_ID);
      if (inp && inp.offsetParent !== null) {
        ev.preventDefault();
        inp.focus();
        if (typeof inp.select === 'function') inp.select();
      }
    });
    var runInit = function () {
      sync();
      setTimeout(sync, 150);
      setTimeout(sync, 450);
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', runInit, { once: true });
    } else {
      runInit();
    }
  }

  global.DDCodexQuickSearch = {
    version: 'm5_r56',
    tokenizeQuery: tokenizeQuery,
    filterTextMatch: filterTextMatch,
    mount: mount,
    sync: sync,
    applyFilter: applyFilter,
    setQuery: setQuery,
    clearQuery: clearQuery,
    getQuery: getQuery,
    getStats: getStats
  };

  initBindings();
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_dungeon_loot_summary.js === */
// Dungeon Live Loot Haul Summary — Full Stats, Affixes, Tap-to-Expand & Real-Time Equip (ZH/EN)
(function (global) {
  'use strict';

  const RARITY_ORDER = ['mythic', 'legendary', 'epic', 'rare', 'uncommon', 'common'];
  const RARITY_META = {
    mythic:    { zh: '神话', en: 'Mythic',    color: '#ff6b6b', bg: 'rgba(255,107,107,0.16)', val: 260 },
    legendary: { zh: '传说', en: 'Legendary', color: '#f5b041', bg: 'rgba(245,176,65,0.16)',  val: 170 },
    epic:      { zh: '史诗', en: 'Epic',      color: '#c084fc', bg: 'rgba(192,132,252,0.16)', val: 95  },
    rare:      { zh: '精良', en: 'Rare',      color: '#60a5fa', bg: 'rgba(96,165,250,0.16)',  val: 45  },
    uncommon:  { zh: '优秀', en: 'Uncommon',  color: '#4ade80', bg: 'rgba(74,222,128,0.15)',  val: 22  },
    common:    { zh: '普通', en: 'Common',    color: '#cbd5e1', bg: 'rgba(203,213,225,0.12)', val: 10  },
  };

  const SLOT_LABEL = {
    hat:      { zh: '帽子',   en: 'Hat' },
    weapon_l: { zh: '主手',   en: 'L-Wpn' },
    weapon_r: { zh: '副手',   en: 'R-Wpn' },
    clothes:  { zh: '护甲',   en: 'Armor' },
    bracer:   { zh: '护腕',   en: 'Bracer' },
    pants:    { zh: '腿甲',   en: 'Pants' },
    boots:    { zh: '战靴',   en: 'Boots' },
    earring:  { zh: '耳坠',   en: 'Earring' },
    acc_l:    { zh: '左饰',   en: 'L-Acc' },
    acc_r:    { zh: '右饰',   en: 'R-Acc' },
  };

  const STAT_META = {
    maxHp:           { zh: '生命',     en: 'HP',        pct: false },
    dmgPct:          { zh: '伤害',     en: 'DMG',       pct: true  },
    crit:            { zh: '暴击',     en: 'CRIT',      pct: true  },
    acc:             { zh: '命中',     en: 'ACC',       pct: false },
    prot:            { zh: '护甲',     en: 'PROT',      pct: true  },
    dodge:           { zh: '闪避',     en: 'DODGE',     pct: false },
    spd:             { zh: '速度',     en: 'SPD',       pct: false },
    reactDmgPct:     { zh: '反应伤',   en: 'React',     pct: true  },
    stressResist:    { zh: '抗压',     en: 'StressRes', pct: true  },
    stressTakenPct:  { zh: '承压',     en: 'StressIn',  pct: true  },
    healPct:         { zh: '治疗',     en: 'Heal',      pct: true  },
    lifesteal:       { zh: '吸血',     en: 'Leech',     pct: true  },
    deathblowResist: { zh: '死门抗',   en: 'DBRes',     pct: true  },
    goldBonus:       { zh: '金币',     en: 'Gold',      pct: true  },
    virtueBonus:     { zh: '美德',     en: 'Virtue',    pct: true  },
    lowLightCrit:    { zh: '暗暴',     en: 'DarkCrit',  pct: true  },
    lowLightDmg:     { zh: '暗伤',     en: 'DarkDMG',   pct: true  },
    riposteBonus:    { zh: '反击',     en: 'Riposte',   pct: true  },
    res_bleed:       { zh: '流血抗',   en: 'BleedRes',  pct: true  },
    res_blight:      { zh: '瘟疫抗',   en: 'BlightRes', pct: true  },
    res_burn:        { zh: '灼烧抗',   en: 'BurnRes',   pct: true  },
    res_stun:        { zh: '眩晕抗',   en: 'StunRes',   pct: true  },
    res_debuff:      { zh: '减益抗',   en: 'DebuffRes', pct: true  },
    res_move:        { zh: '位移抗',   en: 'MoveRes',   pct: true  },
    skillHaste:      { zh: '技能急速', en: 'Haste',     pct: true  },
    armorPen:        { zh: '穿甲',     en: 'ArmorPen',  pct: true  },
    critDmgPct:      { zh: '暴伤',     en: 'CritDMG',   pct: true  },
    procRate:        { zh: '触发率',   en: 'Proc',      pct: true  },
    dotDmgPct:       { zh: '持续伤',   en: 'DoT',       pct: true  },
    debuffChance:    { zh: '减益率',   en: 'Debuff',    pct: true  },
    stunChance:      { zh: '眩晕率',   en: 'Stun',      pct: true  },
    bleedChance:     { zh: '流血率',   en: 'Bleed',     pct: true  },
    blightChance:    { zh: '瘟疫率',   en: 'Blight',    pct: true  },
    burnChance:      { zh: '灼烧率',   en: 'Burn',      pct: true  },
    dmgMin:          { zh: '最小攻',   en: 'MinDMG',    pct: false },
    dmgMax:          { zh: '最大攻',   en: 'MaxDMG',    pct: false },
    stressHealPct:   { zh: '减压',     en: 'DeStress',  pct: true  },
    scoutChance:     { zh: '侦查率',   en: 'Scout',     pct: true  },
    trapDisarm:      { zh: '拆陷',     en: 'Trap',      pct: true  },
    critDmg:         { zh: '爆伤',     en: 'CritDMG',   pct: true  },
    statusPotency:   { zh: '异常效能', en: 'Potency',   pct: true  },
    executeBonus:    { zh: '斩杀',     en: 'Execute',   pct: true  },
    bonusVsMarked:   { zh: '标记增伤', en: 'vsMarked',  pct: true  },
    armorPierce:     { zh: '破甲穿透', en: 'Pierce',    pct: false },
    stressTakenPct:  { zh: '承压',     en: 'StressTkn', pct: true,  negWhenPos: true },
    critTakenPct:    { zh: '受暴增伤', en: 'CritTkn',   pct: true,  negWhenPos: true },
    rxSelfStress:    { zh: '反应自压', en: 'RxStress',  pct: false, negWhenPos: true },
    actSelfHpPct:    { zh: '行动自损', en: 'ActSelfHP', pct: true,  negWhenPos: true },
    effectDurBonus:  { zh: '效果回合', en: 'EffDur',    pct: false },
    effectStackBonus:{ zh: '效果叠层', en: 'Stacks',    pct: false },
    onHitElem:       { zh: '命中附魔', en: 'Imbue',     pct: false },
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function formatStatChipsRich(statsObj, isEn) {
    if (!statsObj || typeof statsObj !== 'object') return [];
    const out = [];
    const keys = Object.keys(statsObj);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = Number(statsObj[k]);
      if (!Number.isFinite(v) || v === 0) continue;
      const m = STAT_META[k];
      const lbl = m ? (isEn ? m.en : m.zh) : k;
      const isNeg = (m && m.negWhenPos) ? (v > 0) : (v < 0);
      const dispNum = (k === 'lifesteal' && Math.abs(v) < 1) ? Math.round(v * 100) : v;
      const sign = dispNum > 0 ? '+' : '';
      const unit = ((m && m.pct) || (k === 'lifesteal' && Math.abs(v) < 1)) ? '%' : '';
      out.push({ text: `${lbl} ${sign}${dispNum}${unit}`, isNeg });
    }
    out.sort((a, b) => Number(a.isNeg) - Number(b.isNeg));
    return out;
  }

  function formatStatChips(statsObj, isEn) {
    return formatStatChipsRich(statsObj, isEn).map(x => x.text);
  }

  function computeHaulSummary(exp, eqById) {
    const safeExp = exp || {};
    const items = Array.isArray(safeExp.lootItems) ? safeExp.lootItems : [];
    const counts = { mythic: 0, legendary: 0, epic: 0, rare: 0, uncommon: 0, common: 0 };
    let estItemGold = 0;
    const resolved = [];
    for (let i = 0; i < items.length; i++) {
      const id = items[i];
      const it = (eqById && eqById[id]) ? eqById[id] : null;
      const r = (it && it.rarity && counts[it.rarity] !== undefined) ? it.rarity : 'common';
      counts[r]++;
      const meta = RARITY_META[r] || RARITY_META.common;
      const val = (it && Number.isFinite(it.sellGold)) ? it.sellGold : meta.val;
      estItemGold += val;
      resolved.push({ id, it, rarity: r, meta, val, idx: i });
    }
    const rooms = (safeExp.map && Array.isArray(safeExp.map.rooms))
      ? safeExp.map.rooms
      : (Array.isArray(safeExp.rooms) ? safeExp.rooms : []);
    const visitedRooms = rooms.filter(r => r && r.visited).length;
    const totalRooms = rooms.length || 12;
    const gold = Number(safeExp.lootGold || 0);
    const ore = Number(safeExp.lootOre || 0);
    const heirlooms = Number(safeExp.lootHeirlooms || safeExp.pendingHeirlooms || 0);
    return {
      gold,
      ore,
      heirlooms,
      itemCount: items.length,
      estItemGold,
      totalEstGold: gold + estItemGold,
      counts,
      resolved,
      floor: Number(safeExp.floor || 1),
      visitedRooms,
      totalRooms,
    };
  }

  function findEquippedOwner(itemId, partyHeroes) {
    if (!itemId || !Array.isArray(partyHeroes)) return null;
    for (let i = 0; i < partyHeroes.length; i++) {
      const h = partyHeroes[i];
      if (!h || !h.equipment) continue;
      const slots = Object.keys(h.equipment);
      for (let j = 0; j < slots.length; j++) {
        if (h.equipment[slots[j]] === itemId) {
          return { hero: h, slotId: slots[j] };
        }
      }
    }
    return null;
  }

  function renderLootPaneHtml(exp, eqById, isEn, opts) {
    const s = computeHaulSummary(exp, eqById);
    const o = opts || {};
    const partyHeroes = Array.isArray(o.partyHeroes) ? o.partyHeroes : [];
    const inCombat = Boolean(o.inCombat);
    const vault = Array.isArray(o.vault) ? o.vault : [];
    const liveGold = Number.isFinite(o.liveGold) ? o.liveGold : null;
    const canEquipFn = typeof o.canEquipFn === 'function' ? o.canEquipFn : null;
    const setsById = o.setsById || {};

    const breakdownBadges = RARITY_ORDER
      .filter(r => s.counts[r] > 0)
      .map(r => {
        const m = RARITY_META[r];
        return `<span class="dd-loot-chip" style="border-color:${m.color};background:${m.bg};color:${m.color};">${isEn ? m.en : m.zh} ×${s.counts[r]}</span>`;
      }).join('');

    const liveCredTag = isEn ? 'Live Credited' : '已实时入账';
    const liveBalPill = liveGold !== null
      ? `<span class="dd-loot-pill dd-loot-bal">💰 ${isEn ? 'Bal' : '余额'} ${liveGold}G</span>`
      : '';

    const summaryCard = `
      <div class="dd-loot-summary-card" id="ddLootSummaryCard" role="region" aria-label="${esc(isEn ? 'Expedition loot summary' : '本次远征战利品摘要')}">
        <div class="dd-loot-summary-row">
          <span class="dd-loot-pill dd-loot-gold">🪙 +${s.gold}G <em class="dd-loot-live-tag">${liveCredTag}</em></span>
          ${liveBalPill}
          <span class="dd-loot-pill dd-loot-items">📦 ${isEn ? `${s.itemCount} Gear` : `装备 ${s.itemCount} 件`}</span>
          <span class="dd-loot-pill dd-loot-est">💰 ${isEn ? `Haul ≈ ${s.totalEstGold}G` : `总估值 ≈ ${s.totalEstGold}G`}</span>
        </div>
        <div class="dd-loot-summary-row dd-loot-summary-sub">
          ${s.ore > 0 ? `<span class="dd-loot-pill">⚒️ +${s.ore}</span>` : ''}
          ${s.heirlooms > 0 ? `<span class="dd-loot-pill">🏛️ +${s.heirlooms}</span>` : ''}
          <span class="dd-loot-pill">🗺️ ${isEn ? `F${s.floor} · ${s.visitedRooms}/${s.totalRooms} Rooms` : `第${s.floor}层 · ${s.visitedRooms}/${s.totalRooms}房`}</span>
        </div>
        ${breakdownBadges ? `<div class="dd-loot-rarity-bar">${breakdownBadges}</div>` : ''}
      </div>
    `;

    if (s.resolved.length === 0) {
      return summaryCard + `<div class="dd-loot-empty">${isEn ? 'No gear looted yet — defeats, chests, and curios credit Gold & Gear in real time.' : '尚未拾取装备——战斗掉落、宝箱与奇物的金币和装备都会实时入账，可随时穿戴或消费。'}</div>`;
    }

    const sorted = s.resolved.slice().sort((a, b) => {
      const ra = RARITY_ORDER.indexOf(a.rarity);
      const rb = RARITY_ORDER.indexOf(b.rarity);
      if (ra !== rb) return ra - rb;
      return b.idx - a.idx;
    });

    const listHtml = sorted.map((entry, rowIdx) => {
      const it = entry.it;
      const name = it ? (isEn ? (it.en_name || it.enName || it.nameEn || it.id) : (it.name || it.id)) : entry.id;
      const slotInfo = it && it.slot ? (SLOT_LABEL[it.slot] || { zh: it.slotZh || it.slot, en: it.slot }) : null;
      const slotTxt = slotInfo ? (isEn ? slotInfo.en : slotInfo.zh) : '';
      const statChips = it ? formatStatChipsRich(it.stats, isEn) : [];
      const statsLine = statChips.length
        ? statChips.map(st => `<span class="dd-loot-stat-chip ${st.isNeg ? 'dd-loot-stat-neg' : 'dd-loot-stat-pos'}">${esc(st.text)}</span>`).join('')
        : `<span class="dd-loot-stat-chip dd-loot-stat-muted">${isEn ? 'Utility Relic' : '特殊圣物'}</span>`;

      // Extra sub-line: set / infusedSet / uniqueMech / implicit / heroRestrict
      const subParts = [];
      const setId = it && (it.infusedSetId || it.setId);
      const setObj = setId && setsById[setId] ? setsById[setId] : null;
      const setLabel = setObj
        ? (isEn ? (setObj.en_name || setObj.nameEn || setObj.zh_name || setObj.name) : (setObj.zh_name || setObj.name))
        : (it && (isEn ? (it.setEn || it.setZh) : it.setZh));
      if (setLabel) subParts.push(`<span class="dd-loot-sub-tag dd-loot-sub-set">★ ${isEn ? 'Set' : '套装'}: ${esc(setLabel)}</span>`);
      const mechTxt = it && (isEn ? (it.mechEn || it.uniqueMechEn || it.traitEn || '') : (it.mechZh || it.uniqueMech || it.traitZh));
      if (mechTxt) subParts.push(`<span class="dd-loot-sub-tag dd-loot-sub-mech">⚡ ${esc(mechTxt)}</span>`);
      const impTxt = it && (isEn ? (it.implicitEn || it.affixEn || '') : (it.implicitZh || it.affixZh));
      if (impTxt) subParts.push(`<span class="dd-loot-sub-tag dd-loot-sub-imp">◈ ${esc(impTxt)}</span>`);
      const restrictTxt = it && (isEn ? (it.heroRestrict || it.heroRestrictZh) : (it.heroRestrictZh || it.heroRestrict));
      if (restrictTxt) subParts.push(`<span class="dd-loot-sub-tag dd-loot-sub-res">🔒 ${isEn ? 'Only' : '专属'}: ${esc(restrictTxt)}</span>`);
      let deltaLineHtml = '';
      if (it && !findEquippedOwner(entry.id, partyHeroes) && partyHeroes.length > 0 && global.DDGearCompareDelta && typeof global.DDGearCompareDelta.compareItemsWithSet === 'function') {
        const refHero = partyHeroes.find(h => h && (!it.heroRestrict || it.heroRestrict === h.id)) || partyHeroes[0];
        if (refHero && it.slot) {
          const cmp = global.DDGearCompareDelta.compareItemsWithSet(it, refHero, it.slot, o.eqById || global.DD_EQUIP_BY_ID, setsById, isEn);
          if (cmp && ((cmp.deltas && cmp.deltas.length) || cmp.setDeltaHtml)) {
            const hNm = isEn ? (refHero.en_name || refHero.name || refHero.id) : (refHero.zh_name || refHero.name || refHero.id);
            const dChips = (cmp.deltas || []).map(d => `<span class="dd-loot-delta-chip ${d.cls === 'is-up' ? 'is-up' : 'is-down'}">${esc(d.text)}</span>`).join('');
            deltaLineHtml = `<div class="dd-loot-delta-row"><span class="dd-loot-delta-who">${isEn ? 'vs ' : '对比 '}${esc(hNm)}:</span>${dChips}${cmp.setDeltaHtml ? `<span class="dd-loot-delta-set">${cmp.setDeltaHtml}</span>` : ''}</div>`;
          }
        }
      }

      const owner = findEquippedOwner(entry.id, partyHeroes);
      const inVault = vault.indexOf(entry.id) >= 0;
      const ownerHeroName = owner
        ? (isEn ? (owner.hero.en_name || owner.hero.name || owner.hero.id) : (owner.hero.zh_name || owner.hero.name || owner.hero.id))
        : '';

      let actionBtnHtml = '';
      if (owner) {
        actionBtnHtml = `<span class="dd-loot-equipped-tag" title="${esc(ownerHeroName)}">✅ ${isEn ? 'Equipped' : '已装备'} · ${esc(ownerHeroName)}</span>`;
      } else if (inVault && partyHeroes.length > 0) {
        const cls = inCombat ? 'dd-loot-equip-btn dd-loot-equip-locked' : 'dd-loot-equip-btn';
        const lbl = isEn ? 'Equip' : '穿戴';
        const eqAria = isEn ? ('Equip ' + name) : ('穿戴 ' + name);
        actionBtnHtml = `<button type="button" class="${cls}" aria-label="${esc(eqAria)}" data-loot-equip-toggle="${rowIdx}" data-loot-item-id="${esc(entry.id)}" data-loot-in-combat="${inCombat ? '1' : '0'}">🛡️ ${lbl}</button>`;
      }

      // Build inline 4-hero quick-equip picker
      let heroPickerHtml = '';
      if (!owner && inVault && partyHeroes.length > 0 && it) {
        const heroBtns = partyHeroes.map(h => {
          const hName = isEn ? (h.en_name || h.name || h.id) : (h.zh_name || h.name || h.id);
          const compat = !canEquipFn || canEquipFn(it, it.slot, h.id);
          const curId = h.equipment ? h.equipment[it.slot] : null;
          const curIt = curId && eqById ? eqById[curId] : null;
          const curLbl = curIt ? (isEn ? (curIt.en_name || curIt.name) : curIt.name) : (isEn ? 'Empty' : '空槽');
          return `<button type="button" class="dd-loot-hero-pick-btn${compat ? '' : ' disabled'}" ${compat ? '' : 'disabled'} data-loot-equip-hero="${esc(h.uid)}" data-loot-equip-item="${esc(entry.id)}"><b>${esc(hName)}</b><small>${esc(curLbl)}</small></button>`;
        }).join('');
        const pickerAria = isEn ? ('Choose hero to equip ' + name) : ('选择穿戴英雄：' + name);
        heroPickerHtml = `<div class="dd-loot-hero-picker" role="group" aria-label="${esc(pickerAria)}" data-loot-picker-for="${rowIdx}">${heroBtns}</div>`;
      }

      // Expandable detail drawer
      const srcLine = it && (isEn ? (it.bossEn || '') : it.bossZh)
        ? (isEn ? `Drop: ${it.bossEn || (isEn ? (it.bossEn || '') : it.bossZh)}` : `掉落来源：${(isEn ? (it.bossEn || '') : it.bossZh)}`)
        : (it && it.regionZh ? (isEn ? `Region: ${it.regionEn || it.regionZh}` : `出产区域：${it.regionZh}`) : '');
      const setDetail = setObj
        ? (isEn
            ? [setObj.bonus2En || setObj.b2En, setObj.bonus4En || setObj.b4En].filter(Boolean).join(' · ')
            : [setObj.bonus2Zh || setObj.b2Zh, setObj.bonus4Zh || setObj.b4Zh].filter(Boolean).join(' · '))
        : '';
      const detailHtml = `
        <div class="dd-loot-detail" data-loot-detail-for="${rowIdx}">
          ${srcLine ? `<div>📍 ${esc(srcLine)}</div>` : ''}
          ${setDetail ? `<div>★ ${esc(setDetail)}</div>` : ''}
          <div>💰 ${isEn ? `Est. Value: ≈${entry.val}G · Real-time in Vault` : `参考估值：≈${entry.val}G · 已实时进入仓库，脱战可随时穿戴`}</div>
        </div>
      `;

      return `
        <div class="dd-loot-card" style="border-left-color:${entry.meta.color};" data-loot-card="${rowIdx}">
          <div class="dd-loot-card-head" data-loot-expand="${rowIdx}">
            <span class="dd-loot-rtag" style="color:${entry.meta.color};background:${entry.meta.bg};">${isEn ? entry.meta.en : entry.meta.zh}</span>
            ${slotTxt ? `<span class="dd-loot-slot-badge">${esc(slotTxt)}</span>` : ''}
            <span class="dd-loot-name" title="${esc(name)}">${esc(name)}</span>
            <span class="dd-loot-val">≈${entry.val}G</span>
          </div>
          <div class="dd-loot-stats-row" data-loot-expand="${rowIdx}">
            <div class="dd-loot-stats-chips">${statsLine}</div>
            ${actionBtnHtml ? `<div class="dd-loot-card-act">${actionBtnHtml}</div>` : ''}
          </div>
          ${deltaLineHtml}
          ${subParts.length ? `<div class="dd-loot-sub-row" data-loot-expand="${rowIdx}">${subParts.join('')}</div>` : ''}
          ${heroPickerHtml}
          ${detailHtml}
        </div>
      `;
    }).join('');

    return `${summaryCard}<div class="dd-loot-list" role="list" aria-label="${esc(isEn ? 'Looted gear list' : '已拾取装备列表')}">${listHtml}</div>`;
  }

  function syncLootTabBadge(exp, isEn) {
    const btn = document.querySelector('#cSubTabBar .c-subtab[data-ctab="loot"]');
    if (!btn) return;
    const n = (exp && Array.isArray(exp.lootItems)) ? exp.lootItems.length : 0;
    const base = isEn ? '🎁 Loot' : '🎁 战利品';
    btn.textContent = n > 0 ? `${base} (${n})` : base;
    btn.setAttribute('aria-label', isEn ? (n > 0 ? `Expedition loot (${n} items)` : 'Expedition loot') : (n > 0 ? `远征战利品（${n}件）` : '远征战利品'));
  }

  global.DDDungeonLootSummary = {
    computeHaulSummary,
    renderLootPaneHtml,
    syncLootTabBadge,
    formatStatChips,
    RARITY_META,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_settings_save_summary.js === */
/**
 * Overload: Chibi-Dungeon — M5_R60 Settings Save Health Snapshot & Active Mod Impact Summary Bar
 * Mounts #ddSettingsSaveSummaryBar inside #settingsModal showing live save progress,
 * storage footprint (KB), classified Mod/Difficulty rule profile, and a >=44px 1-tap
 * Copy Save JSON backup button for mobile/desktop players.
 * Zero MutationObserver, zero backdrop-filter, zero system emojis, live ZH/EN sync, mobile-safe layout.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddSettingsSaveSummaryStyles';
  var BAR_ID = 'ddSettingsSaveSummaryBar';
  var COPY_BTN_ID = 'btnQuickCopySaveJson';
  var STATUS_ID = 'ddCopySaveStatus';
  var SAVE_KEY = 'overload_dd_rpg_save_v1';
  var _lastMountState = null;
  var _langListenerBound = false;

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolveIsEn(explicitIsEn, gState) {
    if (typeof explicitIsEn === 'boolean') return explicitIsEn;
    if (gState && typeof gState.lang === 'string' && gState.lang) return /^en/i.test(gState.lang);
    if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
    if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) {
      return /^en/i.test(document.documentElement.lang);
    }
    return false;
  }

  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '#' + BAR_ID + '{display:flex;flex-direction:column;gap:6px;padding:8px 14px;background:rgba(15,23,42,0.92);border-bottom:1px solid rgba(250,204,21,0.24);box-sizing:border-box;max-width:100%;}',
      '.dd-ss-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}',
      '.dd-ss-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:700;background:rgba(30,41,59,0.9);border:1px solid rgba(148,163,184,0.28);color:#e2e8f0;white-space:nowrap;}',
      '.dd-ss-chip.gold{color:#fde047;border-color:rgba(250,204,21,0.42);}',
      '.dd-ss-chip.vanilla{color:#86efac;border-color:rgba(74,222,128,0.45);}',
      '.dd-ss-chip.bloodmoon{color:#fda4af;border-color:rgba(244,63,94,0.5);background:rgba(136,19,55,0.35);}',
      '.dd-ss-chip.modfarm{color:#7dd3fc;border-color:rgba(56,189,248,0.48);background:rgba(12,74,110,0.35);}',
      '.dd-ss-chip.custom{color:#f5d0fe;border-color:rgba(192,132,252,0.45);}',
      '.dd-ss-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}',
      '.dd-ss-muls{font-size:11px;color:#cbd5e1;font-weight:600;}',
      '#' + COPY_BTN_ID + '{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:44px;padding:0 12px;border-radius:9px;border:1px solid rgba(250,204,21,0.48);background:rgba(113,63,18,0.42);color:#fef08a;font-size:12px;font-weight:800;cursor:pointer;box-sizing:border-box;white-space:nowrap;}',
      '#' + COPY_BTN_ID + ':hover{background:rgba(133,77,14,0.68);color:#fff;}',
      '#' + STATUS_ID + '{font-size:11px;font-weight:700;color:#86efac;}'
    ].join('');
    document.head.appendChild(st);
  }

  function classifyModProfile(ms) {
    var m = ms || {};
    var hp = Number(m.enemyHpMul != null ? m.enemyHpMul : 1);
    var dmg = Number(m.enemyDmgMul != null ? m.enemyDmgMul : 1);
    var str = Number(m.stressGainMul != null ? m.stressGainMul : 1);
    var loot = Number(m.lootMul != null ? m.lootMul : 1);
    var torch = Number(m.torchDrainMul != null ? m.torchDrainMul : 1);

    var isVanilla = Math.abs(hp - 1) < 0.01 && Math.abs(dmg - 1) < 0.01 && Math.abs(str - 1) < 0.01 && Math.abs(loot - 1) < 0.01 && Math.abs(torch - 1) < 0.01 && m.deathsDoorGrace !== false && !m.noHeartAttack;
    if (isVanilla) return { id: 'vanilla', zh: '原版平衡', en: 'Vanilla Balance' };

    if (hp >= 1.15 || dmg >= 1.15 || str >= 1.15 || m.deathsDoorGrace === false) {
      return { id: 'bloodmoon', zh: '血月硬核', en: 'Bloodmoon Hardcore' };
    }
    if (loot >= 1.25 || hp <= 0.9 || dmg <= 0.9 || torch === 0 || m.noHeartAttack) {
      return { id: 'modfarm', zh: '爽刷福利', en: 'Relaxed Loot Mod' };
    }
    return { id: 'custom', zh: '自定义规则', en: 'Custom Rules' };
  }

  function readRawSave(overrideStr) {
    if (typeof overrideStr === 'string') return overrideStr;
    try {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(SAVE_KEY) || '';
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return '';
  }

  function computeSaveSnapshot(gState, ms, rawSaveOverride) {
    var g = gState || {};
    var m = ms || {};
    var raw = readRawSave(rawSaveOverride);
    var bytes = raw ? raw.length : 0;
    var saveKb = Math.round((bytes / 1024) * 10) / 10;
    return {
      week: Math.max(1, Number(g.week || 1)),
      rosterCount: Array.isArray(g.roster) ? g.roster.length : 0,
      vaultCount: Array.isArray(g.vault) ? g.vault.length : 0,
      gold: Math.max(0, Math.round(Number(g.gold || 0))),
      ore: Math.max(0, Math.round(Number((g.forgeOre != null ? g.forgeOre : g.ore) || 0))),
      heirlooms: Math.max(0, Math.round(Number(g.heirlooms || 0))),
      saveBytes: bytes,
      saveKb: saveKb,
      profile: classifyModProfile(m),
      enemyHpMul: Number(m.enemyHpMul != null ? m.enemyHpMul : 1),
      enemyDmgMul: Number(m.enemyDmgMul != null ? m.enemyDmgMul : 1),
      lootMul: Number(m.lootMul != null ? m.lootMul : 1)
    };
  }

  function renderSummaryHtml(snap, isEn) {
    var en = !!isEn;
    var prof = snap.profile || { id: 'vanilla', zh: '原版平衡', en: 'Vanilla Balance' };
    var mulText = en
      ? ('HP ' + snap.enemyHpMul.toFixed(2) + '× · DMG ' + snap.enemyDmgMul.toFixed(2) + '× · Loot ' + snap.lootMul.toFixed(2) + '×')
      : ('敌血 ' + snap.enemyHpMul.toFixed(2) + '× · 敌伤 ' + snap.enemyDmgMul.toFixed(2) + '× · 掉率 ' + snap.lootMul.toFixed(2) + '×');

    return (
      '<div class="dd-ss-row">' +
        '<span class="dd-ss-chip">' + (en ? ('Week ' + snap.week) : ('第 ' + snap.week + ' 周')) + '</span>' +
        '<span class="dd-ss-chip">' + (en ? (snap.rosterCount + ' Heroes') : (snap.rosterCount + ' 名英雄')) + '</span>' +
        '<span class="dd-ss-chip">' + (en ? (snap.vaultCount + ' Vault') : ('仓库 ' + snap.vaultCount + ' 件')) + '</span>' +
        '<span class="dd-ss-chip gold">' + (en ? (snap.gold + 'G') : ('金 ' + snap.gold)) + '</span>' +
        '<span class="dd-ss-chip">' + (en ? ('Ore ' + snap.ore) : ('铁 ' + snap.ore)) + '</span>' +
        '<span class="dd-ss-chip">' + (en ? ('Crest ' + snap.heirlooms) : ('宝 ' + snap.heirlooms)) + '</span>' +
        '<span class="dd-ss-chip">' + snap.saveKb.toFixed(1) + ' KB</span>' +
      '</div>' +
      '<div class="dd-ss-foot">' +
        '<div class="dd-ss-row">' +
          '<span class="dd-ss-chip ' + escHtml(prof.id) + '">' + escHtml(en ? prof.en : prof.zh) + '</span>' +
          '<span class="dd-ss-muls">' + escHtml(mulText) + '</span>' +
          '<span id="' + STATUS_ID + '" aria-live="polite"></span>' +
        '</div>' +
        '<button type="button" id="' + COPY_BTN_ID + '" aria-label="' + (en ? 'Copy save JSON backup' : '一键复制存档备份') + '" title="' + (en ? 'Copy save JSON backup' : '一键复制存档备份') + '">' + (en ? 'Copy Save JSON' : '一键复制存档') + '</button>' +
      '</div>'
    );
  }

  function ensureLangListener() {
    if (_langListenerBound || typeof window === 'undefined' || !window.addEventListener) return;
    _langListenerBound = true;
    window.addEventListener('dd:lang-changed', function (ev) {
      if (!_lastMountState) return;
      var bar = typeof document !== 'undefined' ? document.getElementById(BAR_ID) : null;
      if (!bar) return;
      var lg = ev && ev.detail && ev.detail.lang ? ev.detail.lang : (global.__DD_LANG__ || 'zh');
      mount(_lastMountState.gState, _lastMountState.ms, /^en/i.test(String(lg)));
    });
  }

  function mount(gState, ms, isEn) {
    if (typeof document === 'undefined') return null;
    var modal = document.getElementById('settingsModal');
    var body = document.getElementById('settingsBody');
    if (!modal || !body || !body.parentNode) return null;
    injectStyles();
    ensureLangListener();

    var en = resolveIsEn(isEn, gState);
    _lastMountState = { gState: gState, ms: ms };

    var sheet = body.parentNode;
    var bar = document.getElementById(BAR_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = BAR_ID;
      sheet.insertBefore(bar, body);
    }

    var snap = computeSaveSnapshot(gState, ms);
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', en ? 'Save snapshot and active rule summary' : '存档概览与当前规则状态');
    bar.innerHTML = renderSummaryHtml(snap, en);

    var copyBtn = document.getElementById(COPY_BTN_ID);
    if (copyBtn) {
      copyBtn.onclick = function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7, pitchMul: 1.08 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        var raw = readRawSave() || JSON.stringify(gState || {});
        var kb = (raw.length / 1024).toFixed(1);
        var statusEl = document.getElementById(STATUS_ID);
        var doneMsg = en ? ('Copied (' + kb + ' KB)') : ('已复制 (' + kb + ' KB)');
        var fallbackCopy = function (text) {
          try {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
          } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        };
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(raw).catch(function () { fallbackCopy(raw); });
          } else {
            fallbackCopy(raw);
          }
        } catch (_) { fallbackCopy(raw); }
        if (statusEl) statusEl.textContent = doneMsg;
      };
    }
    return snap;
  }

  global.DDSettingsSaveSummary = {
    version: 'm5_r60',
    classifyModProfile: classifyModProfile,
    computeSaveSnapshot: computeSaveSnapshot,
    renderSummaryHtml: renderSummaryHtml,
    mount: mount
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_blacksmith_batch_enhance.js === */
/**
 * Overload: Chibi-Dungeon — M5_R61 Blacksmith One-Tap Hero Gear Batch-Enhance (+1 All) Bar
 * Mounts #ddBsBatchEnhanceBar inside #bsCraftPanel showing equipped crafted gear count,
 * eligible upgradeable items (< maxEnh), exact gold/ore/sacrifice preview, and a >=44px
 * 1-tap batch +1 enhance button using the exact enhanceSelectedSlot cost & persistence rules.
 * Zero MutationObserver, zero backdrop-filter, mobile-safe layout.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddBsBatchEnhanceStyles';
  var BAR_ID = 'ddBsBatchEnhanceBar';
  var BTN_ID = 'btnBsBatchEnhanceAll';

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '#' + BAR_ID + '{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;margin:8px 0;border-radius:9px;background:rgba(15,23,42,0.9);border:1px solid rgba(250,204,21,0.3);box-sizing:border-box;max-width:100%;}',
      '.dd-bs-be-info{display:flex;flex-wrap:wrap;align-items:center;gap:6px;flex:1 1 220px;min-width:0;max-width:100%;}',
      '.dd-bs-be-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:700;background:rgba(30,41,59,0.9);border:1px solid rgba(148,163,184,0.28);color:#e2e8f0;max-width:100%;white-space:normal;line-height:1.3;}',
      '.dd-bs-be-chip.gold{color:#fde047;border-color:rgba(250,204,21,0.45);}',
      '.dd-bs-be-chip.ok{color:#86efac;border-color:rgba(74,222,128,0.45);}',
      '.dd-bs-be-chip.warn{color:#fca5a5;border-color:rgba(248,113,113,0.45);}',
      '#' + BTN_ID + '{flex:0 0 auto;min-height:44px;padding:0 14px;border-radius:9px;border:1px solid rgba(250,204,21,0.55);background:linear-gradient(135deg,rgba(180,83,9,0.88),rgba(146,64,14,0.92));color:#fef08a;font-size:12.5px;font-weight:900;cursor:pointer;box-sizing:border-box;white-space:nowrap;}',
      '#' + BTN_ID + ':hover:not(:disabled){filter:brightness(1.12);}',
      '#' + BTN_ID + ':disabled{opacity:0.86;cursor:not-allowed;filter:none;}'
    ].join('');
    document.head.appendChild(st);
  }

  function countVaultMonsterDrops(vault, equipById) {
    var list = Array.isArray(vault) ? vault : [];
    var db = equipById || {};
    var cnt = 0;
    for (var i = 0; i < list.length; i++) {
      var it = db[list[i]];
      if (it && !it.isCrafted) cnt++;
    }
    return cnt;
  }

  function findFirstMonsterDropIdx(vault, equipById) {
    var list = Array.isArray(vault) ? vault : [];
    var db = equipById || {};
    for (var i = 0; i < list.length; i++) {
      var it = db[list[i]];
      if (it && !it.isCrafted) return i;
    }
    return -1;
  }

  function computeBatchEnhancePlan(gState, hero, equipById, maxEnh) {
    var g = gState || {};
    var h = hero || {};
    var db = equipById || (global && global.DD_EQUIP_BY_ID) || {};
    var cap = Math.min(5, Math.max(0, Number(maxEnh || 0)));
    var eqMap = (h && h.equipment && typeof h.equipment === 'object') ? h.equipment : {};
    var enhMap = (h && h.enhanceMap && typeof h.enhanceMap === 'object') ? h.enhanceMap : {};

    var craftedCount = 0;
    var candidates = [];
    var seenIds = {};
    var slots = Object.keys(eqMap);
    for (var i = 0; i < slots.length; i++) {
      var eqId = eqMap[slots[i]];
      if (!eqId || seenIds[eqId]) continue;
      seenIds[eqId] = true;
      var it = db[eqId];
      if (!it || !it.isCrafted) continue;
      craftedCount++;
      var curLv = Math.min(5, Math.max(0, Number(it.enhanceLv != null ? it.enhanceLv : (enhMap[it.id] || 0))));
      if (curLv < cap) {
        candidates.push({
          slot: slots[i],
          id: it.id,
          name: it.name || it.id,
          curLv: curLv,
          nextLv: curLv + 1,
          goldCost: 100 + curLv * 85,
          baseOreCost: curLv >= 2 ? (curLv - 1) * 4 : 0
        });
      }
    }

    // Upgrade lowest enhanceLv first for balanced power curve
    candidates.sort(function (a, b) {
      if (a.curLv !== b.curLv) return a.curLv - b.curLv;
      return String(a.slot).localeCompare(String(b.slot));
    });

    var remGold = Math.max(0, Number(g.gold || 0));
    var remOre = Math.max(0, Number(g.forgeOre || 0));
    var remDrops = countVaultMonsterDrops(g.vault, db);

    var affordable = [];
    var totalGold = 0;
    var totalOre = 0;
    var totalSac = 0;

    for (var ci = 0; ci < candidates.length; ci++) {
      var c = candidates[ci];
      var useFallback = remDrops <= 0;
      var oreNeed = c.baseOreCost + (useFallback ? 8 : 0);
      if (remGold >= c.goldCost && remOre >= oreNeed) {
        remGold -= c.goldCost;
        remOre -= oreNeed;
        if (!useFallback) {
          remDrops -= 1;
          totalSac += 1;
        }
        totalGold += c.goldCost;
        totalOre += oreNeed;
        affordable.push(Object.assign({}, c, { oreNeed: oreNeed, useFallback: useFallback }));
      }
    }

    return {
      maxEnh: cap,
      craftedCount: craftedCount,
      eligibleCount: candidates.length,
      affordableCount: affordable.length,
      totalGold: totalGold,
      totalOre: totalOre,
      totalSac: totalSac,
      affordable: affordable
    };
  }

  function executeBatchEnhance(gState, hero, equipById, maxEnh, getHeroMaxHpFn) {
    var plan = computeBatchEnhancePlan(gState, hero, equipById, maxEnh);
    if (!plan.affordableCount) return { upgraded: 0, totalGold: 0, totalOre: 0, totalSac: 0 };

    var g = gState;
    var db = equipById || (global && global.DD_EQUIP_BY_ID) || {};
    if (!hero.enhanceMap || typeof hero.enhanceMap !== 'object') hero.enhanceMap = {};

    var upgraded = 0;
    var spentGold = 0;
    var spentOre = 0;
    var spentSac = 0;

    for (var i = 0; i < plan.affordable.length; i++) {
      var step = plan.affordable[i];
      var it = db[step.id];
      if (!it || !it.isCrafted) continue;
      var curLv = Math.min(5, Math.max(0, Number(it.enhanceLv != null ? it.enhanceLv : (hero.enhanceMap[it.id] || 0))));
      if (curLv >= plan.maxEnh) continue;

      var goldCost = 100 + curLv * 85;
      var baseOre = curLv >= 2 ? (curLv - 1) * 4 : 0;
      var matIdx = findFirstMonsterDropIdx(g.vault, db);
      var useFallback = (matIdx === -1);
      var oreNeed = baseOre + (useFallback ? 8 : 0);

      if ((g.gold || 0) < goldCost || (g.forgeOre || 0) < oreNeed) break;

      if (!useFallback) {
        g.vault.splice(matIdx, 1);
        spentSac++;
      }
      g.gold -= goldCost;
      spentGold += goldCost;
      if (oreNeed > 0) {
        g.forgeOre = (g.forgeOre || 0) - oreNeed;
        spentOre += oreNeed;
      }

      it.enhanceLv = curLv + 1;
      hero.enhanceMap[it.id] = curLv + 1;
      if (Array.isArray(g.craftedItems)) {
        var ci = g.craftedItems.find(function (x) { return x && x.id === it.id; });
        if (ci) ci.enhanceLv = curLv + 1;
      }
      if (typeof getHeroMaxHpFn === 'function') {
        hero.hp = Math.min(getHeroMaxHpFn(hero), Number(hero.hp || 0) + 4);
      }
      upgraded++;
    }

    return { upgraded: upgraded, totalGold: spentGold, totalOre: spentOre, totalSac: spentSac };
  }

  function renderBarHtml(plan, isEn) {
    var en = !!isEn;
    var chips = [
      '<span class="dd-bs-be-chip">🔨 ' + (en
        ? ('Crafted ' + plan.craftedCount + ' · Upgradable ' + plan.eligibleCount + ' (Cap +' + plan.maxEnh + ')')
        : ('已穿镇锻 ' + plan.craftedCount + ' 件 · 可淬炼 ' + plan.eligibleCount + ' 件 (上限 +' + plan.maxEnh + ')')) + '</span>'
    ];

    if (plan.affordableCount > 0) {
      var costParts = [plan.totalGold + 'G'];
      if (plan.totalOre > 0) costParts.push(plan.totalOre + '⚒️');
      if (plan.totalSac > 0) costParts.push(plan.totalSac + (en ? ' Drop Mat' : ' 掉落素材'));
      chips.push('<span class="dd-bs-be-chip gold">💰 ' + (en ? 'Cost: ' : '合计：') + escHtml(costParts.join(' + ')) + '</span>');
    } else if (plan.craftedCount === 0) {
      chips.push('<span class="dd-bs-be-chip">' + (en ? 'Craft town gear to enable +1~+5 enhance' : '穿戴城镇打造的镇锻装备后可批量淬炼') + '</span>');
    } else if (plan.eligibleCount === 0) {
      chips.push('<span class="dd-bs-be-chip ok">' + (en ? ('✅ All crafted gear at +' + plan.maxEnh + ' cap') : ('✅ 全身镇锻已满当前上限 +' + plan.maxEnh)) + '</span>');
    } else {
      chips.push('<span class="dd-bs-be-chip warn">' + (en ? '⚠️ Insufficient Gold/Ore for +1' : '⚠️ 金币或精铁不足，暂无法批量强化') + '</span>');
    }

    var btnLabel = plan.affordableCount > 0
      ? (en ? ('⚡ Enhance All +1 (' + plan.affordableCount + ')') : ('⚡ 一键全套+1 (' + plan.affordableCount + '件)'))
      : (en ? '⚡ Enhance All +1' : '⚡ 一键全套+1');
    var btnAria = plan.affordableCount > 0
      ? (en ? ('Batch enhance ' + plan.affordableCount + ' crafted items +1') : ('一键批量强化 ' + plan.affordableCount + ' 件镇锻装备 +1'))
      : (en ? 'Batch enhance all crafted gear +1 (unavailable)' : '一键全套强化（当前不可用）');

    return (
      '<div class="dd-bs-be-info">' + chips.join('') + '</div>' +
      '<button type="button" id="' + BTN_ID + '" aria-label="' + escHtml(btnAria) + '" title="' + escHtml(btnAria) + '"' + (plan.affordableCount <= 0 ? ' disabled' : '') + '>' + escHtml(btnLabel) + '</button>'
    );
  }

  function mount(gState, hero, equipById, maxEnh, getHeroMaxHpFn, isEn, onAfterEnhance) {
    if (typeof document === 'undefined') return null;
    var panel = document.getElementById('bsCraftPanel');
    var body = document.getElementById('bsWorkbenchBody');
    if (!panel || !body || !body.parentNode) return null;
    injectStyles();

    var bar = document.getElementById(BAR_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = BAR_ID;
      panel.insertBefore(bar, body);
    }

    var plan = computeBatchEnhancePlan(gState, hero, equipById, maxEnh);
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', isEn ? 'Blacksmith batch enhance' : '铁匠批量强化');
    bar.innerHTML = renderBarHtml(plan, isEn);

    var btn = document.getElementById(BTN_ID);
    if (btn && plan.affordableCount > 0) {
      btn.onclick = function () {
        var res = executeBatchEnhance(gState, hero, equipById, maxEnh, getHeroMaxHpFn);
        try {
          if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
            if (res && res.upgraded > 0) global.DDAudioSfx.playSfx('equip', { gainScale: 0.86, pitchMul: 1.06 });
            else global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.6 });
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (typeof onAfterEnhance === 'function') onAfterEnhance(res);
      };
    }
    return plan;
  }

  global.DDBlacksmithBatchEnhance = {
    version: 'm5_r61',
    computeBatchEnhancePlan: computeBatchEnhancePlan,
    executeBatchEnhance: executeBatchEnhance,
    renderBarHtml: renderBarHtml,
    mount: mount
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_campfire_triage_advisor.js === */
/* M5_R66: Dungeon Campfire Squad Triage Strip & One-Tap Smart Camp Plan
 * Enriches the active campfire card inside renderExplorationProp() when exp.activeCamp is open:
 *   1. Shows live squad triage pills (avg/min HP%, max Stress, Torch, Injured/Diseased counts)
 *   2. Computes a need-ranked camp skill plan fitting within remaining ac.points (prevent ambush,
 *      cure disease/injury, heal low HP, relieve high stress, boost torch/offense)
 *   3. Highlights recommended .camp-skill-btn cards and offers a 44px one-tap "⚡ 一键执行推荐扎营" CTA
 *   4. Ensures campfire skill buttons and #btnFinishCamp meet >=44px mobile touch targets
 * Zero backdrop-filter, zero MutationObserver, 100% pure-function unit-testable.
 */
(function (root) {
  'use strict';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getMaxHpSafe(hero, getHeroMaxHpFn) {
    if (typeof getHeroMaxHpFn === 'function') {
      var v = Number(getHeroMaxHpFn(hero));
      if (isFinite(v) && v > 0) return v;
    }
    var s = hero && hero.stats && Number(hero.stats.maxHp);
    if (isFinite(s) && s > 0) return s;
    return Math.max(1, Number(hero && hero.maxHp) || 50);
  }

  function computeCampTriagePlan(state, campSkills, opts) {
    opts = opts || {};
    var g = state || {};
    var exp = g.exp || {};
    var ac = exp.activeCamp || { points: 0, used: [], guarded: false };
    var skills = Array.isArray(campSkills) ? campSkills : [];
    var roster = Array.isArray(g.roster) ? g.roster : [];
    var partyUids = Array.isArray(g.partyUids) ? g.partyUids : [];
    var party = partyUids.map(function (u) {
      return roster.find(function (h) { return h && h.uid === u; });
    }).filter(Boolean);

    var sumHpPct = 0;
    var minHpPct = 100;
    var maxStress = 0;
    var injuredCount = 0;
    var diseasedCount = 0;

    for (var i = 0; i < party.length; i++) {
      var h = party[i];
      var mhp = getMaxHpSafe(h, opts.getHeroMaxHp);
      var hp = Math.max(0, Number(h.hp) || 0);
      var pct = Math.round((hp / mhp) * 100);
      sumHpPct += pct;
      if (pct < minHpPct) minHpPct = pct;
      var st = Math.max(0, Number(h.stress) || 0);
      if (st > maxStress) maxStress = st;
      if (h.injured) injuredCount++;
      if (Array.isArray(h.diseases) && h.diseases.length > 0) diseasedCount++;
    }
    var avgHpPct = party.length ? Math.round(sumHpPct / party.length) : 100;
    if (!party.length) minHpPct = 100;
    var torch = Math.max(0, Math.min(100, Math.round(Number(exp.torch) || 0)));

    var usedSet = {};
    var usedArr = Array.isArray(ac.used) ? ac.used : [];
    for (var u = 0; u < usedArr.length; u++) usedSet[usedArr[u]] = true;

    var scored = [];
    for (var s = 0; s < skills.length; s++) {
      var sk = skills[s];
      if (!sk || !sk.id || usedSet[sk.id]) continue;
      var score = 10;
      if (sk.preventAmbush) {
        score = ac.guarded ? 1 : 100;
      } else if (sk.cureDisease) {
        score = diseasedCount > 0 ? 92 : (minHpPct < 60 ? 52 : 18);
      } else if (sk.healPct && sk.cureInjury) {
        score = (injuredCount > 0 || minHpPct < 65) ? 88 : (avgHpPct < 88 ? 62 : 22);
      } else if (sk.stressHeal) {
        score = maxStress >= 55 ? 86 : (maxStress >= 25 ? 68 : 34);
      } else if (sk.torch) {
        score = torch < 55 ? 80 : 58;
      } else if (sk.buff && sk.buff.dmgPct) {
        score = 64;
      }
      scored.push({ sk: sk, score: score });
    }
    scored.sort(function (a, b) { return b.score - a.score; });

    var budget = Math.max(0, Number(ac.points) || 0);
    var recSkills = [];
    var totalCost = 0;
    for (var k = 0; k < scored.length; k++) {
      var item = scored[k];
      var cost = Math.max(0, Number(item.sk.cost) || 0);
      if (cost <= budget) {
        recSkills.push(item.sk);
        budget -= cost;
        totalCost += cost;
      }
    }

    return {
      partyCount: party.length,
      avgHpPct: avgHpPct,
      minHpPct: minHpPct,
      maxStress: maxStress,
      injuredCount: injuredCount,
      diseasedCount: diseasedCount,
      torch: torch,
      pointsLeft: Math.max(0, Number(ac.points) || 0),
      guarded: Boolean(ac.guarded),
      recommendedSkills: recSkills,
      recommendedIds: recSkills.map(function (x) { return x.id; }),
      totalCost: totalCost,
      remainingPointsAfter: budget,
    };
  }

  function buildCampTriageHtml(plan, lang) {
    var en = lang === 'en';
    var hpCls = plan.minHpPct < 65 ? 'dd-ct-warn' : 'dd-ct-ok';
    var stCls = plan.maxStress >= 55 ? 'dd-ct-warn' : 'dd-ct-ok';
    var torchCls = plan.torch < 55 ? 'dd-ct-warn' : 'dd-ct-ok';

    var extraPills = '';
    if (plan.injuredCount > 0) {
      extraPills += '<span class="dd-ct-pill dd-ct-danger">🩹 ' + (en ? ('Injured ' + plan.injuredCount) : ('重伤 ' + plan.injuredCount + '人')) + '</span>';
    }
    if (plan.diseasedCount > 0) {
      extraPills += '<span class="dd-ct-pill dd-ct-danger">🦠 ' + (en ? ('Diseased ' + plan.diseasedCount) : ('染病 ' + plan.diseasedCount + '人')) + '</span>';
    }

    var recHtml = '';
    if (plan.recommendedSkills.length > 0) {
      var names = plan.recommendedSkills.map(function (sk) {
        return (sk.icon || '✨') + ' ' + escHtml(en ? (sk.en || sk.zh || sk.id) : (sk.zh || sk.id));
      }).join(' + ');
      recHtml =
        '<div class="dd-ct-plan-row">' +
          '<div class="dd-ct-plan-txt">💡 ' + (en ? 'Suggested: ' : '推荐方案：') + names +
            ' <span class="dd-ct-cost">(' + plan.totalCost + '/' + plan.pointsLeft + (en ? ' pts)' : '点)') + '</span></div>' +
          '<button type="button" id="btnApplySmartCampPlan" class="q-btn q-btn-gold dd-ct-btn" aria-label="' +
            escHtml(en ? ('Apply ' + plan.recommendedSkills.length + ' recommended camp skills') : ('一键执行 ' + plan.recommendedSkills.length + ' 项推荐扎营技能')) +
            '" title="' + escHtml(en ? ('Apply ' + plan.recommendedSkills.length + ' recommended camp skills') : ('一键执行 ' + plan.recommendedSkills.length + ' 项推荐扎营技能')) + '">⚡ ' +
            (en ? ('Apply Smart Camp (' + plan.recommendedSkills.length + ')') : ('一键智能扎营 (' + plan.recommendedSkills.length + '项)')) +
          '</button>' +
        '</div>';
    } else {
      recHtml =
        '<div class="dd-ct-done">' +
          (plan.guarded
            ? (en ? '✅ Camp points spent & watch guarded — safe to rest.' : '✅ 休整点已充分分配且已守夜，可安心入睡。')
            : (en ? '⚠️ Points spent (unguarded: 35% ambush risk).' : '⚠️ 休整点已耗尽（未守夜，存在 35% 夜袭风险）。')) +
        '</div>';
    }

    return (
      '<div id="ddCampTriageBar" class="dd-ct-bar" role="region" aria-label="' + escHtml(en ? 'Campfire triage advisor' : '营火休整建议条') + '">' +
        '<div class="dd-ct-pills">' +
          '<span class="dd-ct-pill ' + hpCls + '">❤️ ' + (en ? 'Avg HP ' : '均血 ') + plan.avgHpPct + '% (' + (en ? 'Min ' : '最低 ') + plan.minHpPct + '%)</span>' +
          '<span class="dd-ct-pill ' + stCls + '">🧠 ' + (en ? 'Max Stress ' : '最高压 ') + plan.maxStress + '</span>' +
          '<span class="dd-ct-pill ' + torchCls + '">🔥 ' + (en ? 'Torch ' : '光照 ') + plan.torch + '</span>' +
          extraPills +
        '</div>' +
        recHtml +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddCampTriageStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddCampTriageStyles';
    st.textContent = [
      '.dd-ct-bar{margin:6px 0 8px;padding:7px 8px;background:rgba(20,16,34,0.94);border:1px solid rgba(212,175,92,0.5);border-radius:10px;display:flex;flex-direction:column;gap:6px;text-align:left;box-sizing:border-box;max-width:100%;overflow:hidden;}',
      '.dd-ct-pills{display:flex;flex-wrap:wrap;gap:5px;align-items:center;}',
      '.dd-ct-pill{display:inline-flex;align-items:center;padding:2px 6px;border-radius:999px;font-size:10.5px;font-weight:800;max-width:100%;box-sizing:border-box;}',
      '.dd-ct-ok{background:rgba(24,78,56,0.92);border:1px solid rgba(92,214,158,0.62);color:#c8ffe4;}',
      '.dd-ct-warn{background:rgba(92,56,20,0.94);border:1px solid rgba(244,182,78,0.68);color:#ffe4a8;}',
      '.dd-ct-danger{background:rgba(104,28,36,0.94);border:1px solid rgba(240,114,114,0.68);color:#ffd2d2;}',
      '.dd-ct-plan-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:7px;}',
      '.dd-ct-plan-txt{font-size:11.5px;color:#f5ebd4;line-height:1.4;flex:1 1 200px;}',
      '.dd-ct-cost{color:#ffd875;font-weight:800;}',
      '.dd-ct-btn{min-height:44px !important;padding:6px 10px !important;font-size:11.5px !important;font-weight:900 !important;box-sizing:border-box !important;max-width:100% !important;white-space:normal !important;line-height:1.25 !important;}',
      '.dd-ct-done{font-size:11.5px;font-weight:800;color:#b8f3d4;}',
      '.camp-skill-btn.dd-camp-rec{border-color:#f5c556 !important;box-shadow:0 0 0 1px rgba(245,197,86,0.45);}',
      '.camp-skill-btn,#btnFinishCamp{min-height:44px !important;}',
      '@media (max-width:520px){.dd-ct-btn{width:100%;}}',
    ].join('');
    document.head.appendChild(st);
  }

  function enhanceCampfireCard(container, state, opts) {
    if (typeof document === 'undefined' || !container) return null;
    opts = opts || {};
    var grid = container.querySelector('.camp-skill-grid');
    if (!grid || !grid.parentNode) return null;
    injectStyles();

    var campSkills = Array.isArray(opts.campSkills)
      ? opts.campSkills
      : ((root.DDSystems && Array.isArray(root.DDSystems.DD_CAMP_SKILLS)) ? root.DDSystems.DD_CAMP_SKILLS : []);
    var plan = computeCampTriagePlan(state, campSkills, opts);
    var lang = ((state && state.lang === 'en') || root.__DD_LANG__ === 'en') ? 'en' : 'zh';

    var prev = container.querySelector('#ddCampTriageBar');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var wrap = document.createElement('div');
    wrap.innerHTML = buildCampTriageHtml(plan, lang);
    if (wrap.firstElementChild) {
      grid.parentNode.insertBefore(wrap.firstElementChild, grid);
    }

    // Highlight recommended skill cards
    var recMap = {};
    for (var i = 0; i < plan.recommendedIds.length; i++) recMap[plan.recommendedIds[i]] = true;
    grid.querySelectorAll('[data-camp-sk]').forEach(function (btn) {
      var sid = btn.getAttribute('data-camp-sk');
      if (recMap[sid]) btn.classList.add('dd-camp-rec');
      else btn.classList.remove('dd-camp-rec');
    });

    var applyBtn = container.querySelector('#btnApplySmartCampPlan');
    if (applyBtn && plan.recommendedIds.length > 0) {
      applyBtn.onclick = function () {
        try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('camp_rest', { gainScale: 0.84 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (typeof opts.onApplyPlan === 'function') {
          opts.onApplyPlan(plan.recommendedIds.slice());
        }
      };
    }
    return plan;
  }

  var api = {
    computeCampTriagePlan: computeCampTriagePlan,
    buildCampTriageHtml: buildCampTriageHtml,
    enhanceCampfireCard: enhanceCampfireCard,
  };

  root.DDCampfireTriageAdvisor = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_blacksmith_reforge_diff.js === */
/* M5_R67: Blacksmith Affix Reforge Before/After Diff Strip, Affordable Rolls Counter & 44px Lock Pills
 * Enriches the 'reforge' sub-tab inside renderBlacksmith():
 *   1. Shows exact remaining affordable reforge count (or exact gold/ore shortage) for free vs locked mode
 *   2. Snapshots item affixes before reforge and displays color-coded before/after diff chips
 *      (🔒 locked, 📈 increased, 📉 decreased, 🆕 newly rolled, ❌ replaced) immediately after reforge
 *   3. Upgrades .bs-affix-pill and #btnBsReforge to >=44px mobile touch targets
 * Zero backdrop-filter, zero MutationObserver, 100% pure-function unit-testable.
 */
(function (root) {
  'use strict';

  var _lastDiffByItem = {};
  var STAT_EN = {
    maxHp: 'Max HP', maxHpPct: 'HP%', dmgPct: 'DMG%', crit: 'CRIT%', acc: 'ACC',
    spd: 'SPD', prot: 'PROT%', dodge: 'DODGE', healPct: 'HEAL%', reactDmgPct: 'React DMG%',
    bleedRes: 'Bleed Res', blightRes: 'Blight Res', stunRes: 'Stun Res', moveRes: 'Move Res',
    debuffRes: 'Debuff Res', deathBlowRes: 'Deathblow Res', stressRes: 'Stress Res',
    dotDmgPct: 'DoT DMG%', shieldPct: 'Shield%', statusPotency: 'Status Potency%', procRate: 'Proc Rate%',
    critDmg: 'Crit DMG%', armorPen: 'Armor Pen%', armorPierce: 'Armor Pierce', skillHaste: 'Skill Haste%',
    executeBonus: 'Execute DMG%', bonusVsMarked: 'vs Marked%', riposteBonus: 'Riposte DMG%', lifesteal: 'Lifesteal%',
    lowLightCrit: 'Low-Light CRIT%', lowLightDmg: 'Low-Light DMG%', effectDurBonus: 'Effect Dur', effectStackBonus: 'Max Stacks',
    deathblowResist: 'Deathblow Res%', stressResist: 'Stress Res%', goldBonus: 'Gold%', virtueBonus: 'Virtue%',
    res_bleed: 'Bleed Res%', res_blight: 'Blight Res%', res_burn: 'Burn Res%', res_stun: 'Stun Res%', res_debuff: 'Debuff Res%', res_move: 'Move Res%', onHitElem: 'Imbue Elem'
  };

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cloneNumericStats(stats) {
    var out = {};
    if (!stats || typeof stats !== 'object') return out;
    var keys = Object.keys(stats);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === 'stressTakenPct') continue;
      var v = stats[k];
      if (typeof v === 'number' && isFinite(v) && v > 0) out[k] = v;
    }
    return out;
  }

  function computeReforgeBudget(state, lockKey) {
    var gold = Math.max(0, Number(state && state.gold) || 0);
    var ore = Math.max(0, Number(state && state.forgeOre) || 0);
    var locked = Boolean(lockKey);
    var rfGold = locked ? 110 : 70;
    var rfOre = locked ? 6 : 4;
    var maxRolls = Math.min(Math.floor(gold / rfGold), Math.floor(ore / rfOre));
    var needGold = Math.max(0, rfGold - gold);
    var needOre = Math.max(0, rfOre - ore);
    return {
      locked: locked,
      rfGold: rfGold,
      rfOre: rfOre,
      maxRolls: maxRolls,
      canAfford: maxRolls >= 1,
      needGold: needGold,
      needOre: needOre,
    };
  }

  function computeReforgeDiff(beforeStats, afterStats, lockStatKey, statZhMap) {
    var before = cloneNumericStats(beforeStats);
    var after = cloneNumericStats(afterStats);
    var zh = statZhMap || {};
    var keySet = {};
    Object.keys(before).forEach(function (k) { keySet[k] = true; });
    Object.keys(after).forEach(function (k) { keySet[k] = true; });
    var keys = Object.keys(keySet);

    var entries = [];
    var improvedCount = 0;
    var droppedCount = 0;
    var addedCount = 0;
    var removedCount = 0;

    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var b = before[k] || 0;
      var a = after[k] || 0;
      var name = zh[k] || k;
      if (k === lockStatKey && b > 0 && a > 0) {
        entries.push({ key: k, kind: 'locked', name: name, before: b, after: a, delta: a - b });
      } else if (b === 0 && a > 0) {
        addedCount++;
        entries.push({ key: k, kind: 'added', name: name, before: 0, after: a, delta: a });
      } else if (b > 0 && a === 0) {
        removedCount++;
        entries.push({ key: k, kind: 'removed', name: name, before: b, after: 0, delta: -b });
      } else if (a > b) {
        improvedCount++;
        entries.push({ key: k, kind: 'up', name: name, before: b, after: a, delta: a - b });
      } else if (a < b) {
        droppedCount++;
        entries.push({ key: k, kind: 'down', name: name, before: b, after: a, delta: a - b });
      } else if (a > 0) {
        entries.push({ key: k, kind: 'same', name: name, before: b, after: a, delta: 0 });
      }
    }

    var order = { locked: 1, up: 2, added: 3, same: 4, down: 5, removed: 6 };
    entries.sort(function (x, y) { return (order[x.kind] || 9) - (order[y.kind] || 9); });

    return {
      entries: entries,
      improvedCount: improvedCount,
      droppedCount: droppedCount,
      addedCount: addedCount,
      removedCount: removedCount,
    };
  }

  function recordReforgeResult(itemId, beforeStats, afterStats, lockStatKey, statZhMap) {
    if (!itemId) return null;
    var diff = computeReforgeDiff(beforeStats, afterStats, lockStatKey, statZhMap);
    diff.itemId = itemId;
    _lastDiffByItem[itemId] = diff;
    return diff;
  }

  function getLastReforgeDiff(itemId) {
    return (itemId && _lastDiffByItem[itemId]) ? _lastDiffByItem[itemId] : null;
  }

  function buildReforgePanelHtml(budget, lastDiff, lang) {
    var en = lang === 'en';
    var rollCls = budget.canAfford ? 'dd-rf-ok' : 'dd-rf-short';
    var rollTxt = '';
    if (budget.canAfford) {
      rollTxt = en
        ? ('🎲 ' + budget.maxRolls + ' Reforges Affordable')
        : ('🎲 当前余额可重铸 ' + budget.maxRolls + ' 次');
    } else {
      var parts = [];
      if (budget.needGold > 0) parts.push(budget.needGold + '🪙');
      if (budget.needOre > 0) parts.push(budget.needOre + '⚒️');
      rollTxt = (en ? '⚠️ Need ' : '⚠️ 资源不足：差 ') + parts.join(' + ');
    }
    var modeTxt = budget.locked
      ? (en ? ('🔒 1 Affix Locked (' + budget.rfGold + '🪙+' + budget.rfOre + '⚒️)') : ('🔒 锁词条模式 (' + budget.rfGold + '🪙+' + budget.rfOre + '⚒️)'))
      : (en ? ('🔓 Free Reforge (' + budget.rfGold + '🪙+' + budget.rfOre + '⚒️)') : ('🔓 自由重铸模式 (' + budget.rfGold + '🪙+' + budget.rfOre + '⚒️)'));

    var diffHtml = '';
    if (lastDiff && Array.isArray(lastDiff.entries) && lastDiff.entries.length > 0) {
      var chips = lastDiff.entries.map(function (e) {
        var dispName = en ? (STAT_EN[e.key] || e.key) : e.name;
        if (e.kind === 'locked') {
          return '<span class="dd-rf-chip dd-rf-c-lock">🔒 ' + escHtml(dispName) + ' +' + e.after + '</span>';
        }
        if (e.kind === 'up') {
          return '<span class="dd-rf-chip dd-rf-c-pos">📈 ' + escHtml(dispName) + ' ' + e.before + '→' + e.after + ' (+' + e.delta + ')</span>';
        }
        if (e.kind === 'added') {
          return '<span class="dd-rf-chip dd-rf-c-pos">🆕 ' + escHtml(dispName) + ' +' + e.after + '</span>';
        }
        if (e.kind === 'down') {
          return '<span class="dd-rf-chip dd-rf-c-neg">📉 ' + escHtml(dispName) + ' ' + e.before + '→' + e.after + ' (' + e.delta + ')</span>';
        }
        if (e.kind === 'removed') {
          return '<span class="dd-rf-chip dd-rf-c-neg">❌ ' + escHtml(dispName) + ' -' + e.before + '</span>';
        }
        return '<span class="dd-rf-chip dd-rf-c-eq">＝ ' + escHtml(dispName) + ' +' + e.after + '</span>';
      }).join('');
      diffHtml =
        '<div id="ddBsReforgeDiffBox" class="dd-rf-diff-box" role="status" aria-live="polite" aria-label="' + escHtml(en ? 'Last reforge affix changes' : '本次重铸词条变化') + '">' +
          '<div class="dd-rf-diff-title">✨ ' + (en ? 'Last Reforge Changes:' : '本次重铸词条变化：') + '</div>' +
          '<div class="dd-rf-diff-chips">' + chips + '</div>' +
        '</div>';
    }

    return (
      '<div id="ddBsReforgeEnhWrap" class="dd-rf-wrap" role="region" aria-label="' + escHtml(en ? 'Affix reforge budget and diff' : '词条重铸预算与变化') + '">' +
        '<div id="ddBsReforgeBudgetBar" class="dd-rf-budget">' +
          '<span class="dd-rf-pill ' + rollCls + '">' + rollTxt + '</span>' +
          '<span class="dd-rf-pill dd-rf-mode">' + modeTxt + '</span>' +
        '</div>' +
        diffHtml +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddBsReforgeDiffStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddBsReforgeDiffStyles';
    st.textContent = [
      '.dd-rf-wrap{margin-top:8px;display:flex;flex-direction:column;gap:7px;}',
      '.dd-rf-budget{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}',
      '.dd-rf-pill{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:800;}',
      '.dd-rf-ok{background:rgba(22,82,58,0.92);border:1px solid rgba(92,218,162,0.65);color:#c8ffe4;}',
      '.dd-rf-short{background:rgba(94,48,24,0.94);border:1px solid rgba(244,174,78,0.68);color:#ffe4a8;}',
      '.dd-rf-mode{background:rgba(48,38,76,0.94);border:1px solid rgba(154,132,190,0.48);color:#efe6ff;}',
      '.dd-rf-diff-box{padding:8px 9px;background:rgba(18,14,32,0.94);border:1px solid rgba(212,175,92,0.52);border-radius:10px;display:flex;flex-direction:column;gap:5px;}',
      '.dd-rf-diff-title{font-size:11.5px;font-weight:900;color:#ffe494;}',
      '.dd-rf-diff-chips{display:flex;flex-wrap:wrap;gap:5px;}',
      '.dd-rf-chip{display:inline-flex;align-items:center;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:800;}',
      '.dd-rf-c-lock{background:rgba(76,58,24,0.92);border:1px solid rgba(245,197,86,0.65);color:#fff0be;}',
      '.dd-rf-c-pos{background:rgba(22,82,58,0.92);border:1px solid rgba(92,218,162,0.62);color:#c8ffe4;}',
      '.dd-rf-c-neg{background:rgba(96,30,36,0.92);border:1px solid rgba(238,118,118,0.62);color:#ffd2d2;}',
      '.dd-rf-c-eq{background:rgba(44,36,66,0.9);border:1px solid rgba(144,128,176,0.42);color:#d7cee9;}',
      '#bsWorkbenchBody .bs-affix-pill{min-height:44px !important;padding:6px 10px !important;display:inline-flex;align-items:center;}',
      '#btnBsReforge{min-height:44px !important;width:100%;}',
    ].join('');
    document.head.appendChild(st);
  }

  function enhanceReforgePanel(state, selIt, lockKey, statZhMap) {
    if (typeof document === 'undefined' || !selIt || !selIt.isCrafted) return null;
    var bodyEl = document.getElementById('bsWorkbenchBody');
    if (!bodyEl) return null;
    injectStyles();

    var prev = bodyEl.querySelector('#ddBsReforgeEnhWrap');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var budget = computeReforgeBudget(state, lockKey);
    var lastDiff = getLastReforgeDiff(selIt.id);
    var lang = ((state && state.lang === 'en') || ((!state || !state.lang) && root.__DD_LANG__ === 'en')) ? 'en' : 'zh';

    var wrap = document.createElement('div');
    wrap.innerHTML = buildReforgePanelHtml(budget, lastDiff, lang);
    if (wrap.firstElementChild) {
      bodyEl.appendChild(wrap.firstElementChild);
    }
    return { budget: budget, lastDiff: lastDiff };
  }

  var api = {
    cloneNumericStats: cloneNumericStats,
    computeReforgeBudget: computeReforgeBudget,
    computeReforgeDiff: computeReforgeDiff,
    recordReforgeResult: recordReforgeResult,
    getLastReforgeDiff: getLastReforgeDiff,
    buildReforgePanelHtml: buildReforgePanelHtml,
    enhanceReforgePanel: enhanceReforgePanel,
  };

  root.DDBlacksmithReforgeDiff = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_prep_ward_polish.js === */
/* M5_R68: Sanitarium One-Tap Squad Resistance Tonic (+12% RES),
 * Tavern Weekly Rest Capacity & Stress Risk Triage Strip, Party-First Badges & 44px Facility Touch Targets.
 * Zero backdrop-filter, zero MutationObserver, 100% pure-function unit-testable.
 */
(function (root) {
  'use strict';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getSanitariumLevel(state) {
    return Math.max(1, Number(state && state.facilities && state.facilities.sanitarium) || 1);
  }

  function getSanitariumDiscount(state) {
    var sanLv = getSanitariumLevel(state);
    return Math.max(0.4, 1 - (sanLv - 1) * 0.12);
  }

  function getActivePartyHeroes(state) {
    if (!state || !Array.isArray(state.roster)) return [];
    var uids = Array.isArray(state.partyUids) ? state.partyUids : [];
    var out = [];
    for (var i = 0; i < uids.length; i++) {
      var u = uids[i];
      if (!u) continue;
      for (var j = 0; j < state.roster.length; j++) {
        if (state.roster[j] && state.roster[j].uid === u) {
          out.push(state.roster[j]);
          break;
        }
      }
    }
    return out;
  }

  function computeSquadTonicPlan(state) {
    var party = getActivePartyHeroes(state);
    var disc = getSanitariumDiscount(state);
    var unitCost = Math.round(180 * disc);
    var gold = Math.max(0, Number(state && state.gold) || 0);
    var needHeroes = [];
    var readyCount = 0;
    for (var i = 0; i < party.length; i++) {
      var h = party[i];
      if ((Number(h.tonicResBonus) || 0) > 0) {
        readyCount++;
      } else {
        needHeroes.push(h);
      }
    }
    var totalCost = needHeroes.length * unitCost;
    var affordableCount = unitCost > 0 ? Math.min(needHeroes.length, Math.floor(gold / unitCost)) : needHeroes.length;
    var affordableCost = affordableCount * unitCost;
    var goldShort = needHeroes.length > 0 ? Math.max(0, unitCost - gold) : 0;
    return {
      sanLv: getSanitariumLevel(state),
      unitCost: unitCost,
      partyCount: party.length,
      readyCount: readyCount,
      needCount: needHeroes.length,
      needUids: needHeroes.map(function (h) { return h.uid; }),
      totalCost: totalCost,
      affordableCount: affordableCount,
      affordableCost: affordableCost,
      goldShort: goldShort,
      allReady: party.length > 0 && needHeroes.length === 0,
    };
  }

  function executeSquadTonicAll(state) {
    var plan = computeSquadTonicPlan(state);
    if (!plan.affordableCount || plan.affordableCount <= 0) {
      return { count: 0, spent: 0, remaining: plan.needCount };
    }
    var party = getActivePartyHeroes(state);
    var applied = 0;
    var spent = 0;
    for (var i = 0; i < party.length && applied < plan.affordableCount; i++) {
      var h = party[i];
      if ((Number(h.tonicResBonus) || 0) > 0) continue;
      if ((Number(state.gold) || 0) < plan.unitCost) break;
      state.gold -= plan.unitCost;
      h.tonicResBonus = 12;
      applied++;
      spent += plan.unitCost;
    }
    return {
      count: applied,
      spent: spent,
      remaining: Math.max(0, plan.needCount - applied),
    };
  }

  function computeTavernRestSummary(state) {
    var sanLv = getSanitariumLevel(state);
    var restMax = sanLv + 1;
    var restingUids = Array.isArray(state && state.restingUids) ? state.restingUids : [];
    var roster = Array.isArray(state && state.roster) ? state.roster : [];
    var useEnNames = Boolean((state && state.lang === 'en') || root.__DD_LANG__ === 'en');
    var restingNames = [];
    for (var i = 0; i < restingUids.length; i++) {
      for (var j = 0; j < roster.length; j++) {
        if (roster[j] && roster[j].uid === restingUids[i]) {
          restingNames.push(useEnNames ? (roster[j].en_name || roster[j].zh_name || roster[j].id || restingUids[i]) : (roster[j].zh_name || roster[j].id || restingUids[i]));
          break;
        }
      }
    }
    var party = getActivePartyHeroes(state);
    var highStressCount = 0;
    var midStressCount = 0;
    var maxPartyStress = 0;
    for (var k = 0; k < party.length; k++) {
      var st = Math.max(0, Number(party[k].stress) || 0);
      if (st > maxPartyStress) maxPartyStress = st;
      if (st >= 80) highStressCount++;
      else if (st >= 40) midStressCount++;
    }
    return {
      sanLv: sanLv,
      restUsed: restingUids.length,
      restMax: restMax,
      restFree: Math.max(0, restMax - restingUids.length),
      restingNames: restingNames,
      partyCount: party.length,
      highStressCount: highStressCount,
      midStressCount: midStressCount,
      maxPartyStress: maxPartyStress,
    };
  }

  function buildSanitariumTonicHtml(plan, lang) {
    var en = lang === 'en';
    var statusCls = plan.allReady ? 'dd-pw-ok' : (plan.affordableCount > 0 ? 'dd-pw-info' : 'dd-pw-warn');
    var statusTxt = '';
    if (plan.partyCount === 0) {
      statusTxt = en ? '🧪 No active party selected' : '🧪 当前尚未编入出征小队';
    } else if (plan.allReady) {
      statusTxt = en
        ? ('✅ Squad Tonic Ready (' + plan.readyCount + '/' + plan.partyCount + ' +12% RES)')
        : ('✅ 出征小队全员已服药 (' + plan.readyCount + '/' + plan.partyCount + ' · 全抗性+12%)');
    } else {
      statusTxt = en
        ? ('🧪 Party Tonic: ' + plan.readyCount + '/' + plan.partyCount + ' Ready · ' + plan.unitCost + '🪙/hero')
        : ('🧪 出征全抗药剂：' + plan.readyCount + '/' + plan.partyCount + ' 已服 · 单价 ' + plan.unitCost + '🪙');
    }

    var btnLabel = '';
    if (plan.allReady) {
      btnLabel = en ? '✅ All Party +12% RES Ready' : '✅ 全队 +12% 全抗药剂已就绪';
    } else if (plan.partyCount === 0) {
      btnLabel = en ? '🧪 Squad Tonic (Select Party)' : '🧪 一键全队抗性药剂（请先编队）';
    } else if (plan.affordableCount === 0) {
      btnLabel = en
        ? ('⚠️ Need ' + plan.goldShort + '🪙 more for 1 Tonic')
        : ('⚠️ 金币不足：差 ' + plan.goldShort + '🪙 购入首瓶药剂');
    } else if (plan.affordableCount < plan.needCount) {
      btnLabel = en
        ? ('🧪 Tonic ' + plan.affordableCount + '/' + plan.needCount + ' Heroes (' + plan.affordableCost + '🪙)')
        : ('🧪 购入 ' + plan.affordableCount + '/' + plan.needCount + ' 名英雄抗性药剂 (' + plan.affordableCost + '🪙)');
    } else {
      btnLabel = en
        ? ('🧪 Squad +12% RES Tonic ×' + plan.affordableCount + ' (' + plan.affordableCost + '🪙)')
        : ('🧪 一键全队 +12% 抗性药剂 ×' + plan.affordableCount + ' (' + plan.affordableCost + '🪙)');
    }

    var btnAria = en ? 'Buy +12% resistance tonic for active squad' : '一键为出征小队购入 +12% 全抗药剂';
    return (
      '<div id="ddSanitariumTonicBar" class="dd-pw-bar" role="region" aria-label="' + escHtml(en ? 'Sanitarium squad resistance tonic' : '疗养院小队全抗药剂条') + '">' +
        '<div class="dd-pw-meta">' +
          '<span class="dd-pw-pill ' + statusCls + '">' + statusTxt + '</span>' +
          '<span class="dd-pw-pill dd-pw-sub">' + (en ? ('🏥 Ward Lv.' + plan.sanLv) : ('🏥 疗养院 Lv.' + plan.sanLv + ' 折扣已计入')) + '</span>' +
        '</div>' +
        '<button type="button" id="btnSquadTonicAll" class="dd-pw-btn" aria-label="' + escHtml(btnAria) + '" title="' + escHtml(btnAria) + '"' + (plan.affordableCount > 0 ? '' : ' disabled') + '>' + btnLabel + '</button>' +
      '</div>'
    );
  }

  function buildTavernRestHtml(summary, lang) {
    var en = lang === 'en';
    var slotCls = summary.restFree > 0 ? 'dd-pw-ok' : 'dd-pw-warn';
    var slotTxt = en
      ? ('⛪ Abbey Rest Slots: ' + summary.restUsed + '/' + summary.restMax + ' (' + summary.restFree + ' free)')
      : ('⛪ 修道院周目休养槽位：' + summary.restUsed + '/' + summary.restMax + '（剩余 ' + summary.restFree + ' 席）');

    var stressCls = summary.highStressCount > 0 ? 'dd-pw-danger' : (summary.midStressCount > 0 ? 'dd-pw-warn' : 'dd-pw-ok');
    var stressTxt = '';
    if (summary.highStressCount > 0) {
      stressTxt = en
        ? ('🔴 ' + summary.highStressCount + ' Party Hero(es) High Stress (Peak ' + summary.maxPartyStress + ')')
        : ('🔴 出征队 ' + summary.highStressCount + ' 人高压警戒（峰值 ' + summary.maxPartyStress + '/200）');
    } else if (summary.midStressCount > 0) {
      stressTxt = en
        ? ('🟡 ' + summary.midStressCount + ' Party Hero(es) Moderate Stress (Peak ' + summary.maxPartyStress + ')')
        : ('🟡 出征队 ' + summary.midStressCount + ' 人中度压力（峰值 ' + summary.maxPartyStress + '/200）');
    } else {
      stressTxt = en
        ? ('🟢 Party Stress Stable (Peak ' + summary.maxPartyStress + ')')
        : ('🟢 出征小队心智平稳（峰值 ' + summary.maxPartyStress + '/200）');
    }

    var restingLine = summary.restingNames.length > 0
      ? ('<div class="dd-pw-note">' + (en ? '⛪ Resting: ' : '⛪ 本周驻留休养：') + escHtml(summary.restingNames.join(' · ')) + '</div>')
      : '';

    return (
      '<div id="ddTavernRestStrip" class="dd-pw-bar" role="region" aria-label="' + escHtml(en ? 'Tavern rest capacity and stress summary' : '酒馆休养槽位与压力概览') + '">' +
        '<div class="dd-pw-meta">' +
          '<span class="dd-pw-pill ' + slotCls + '">' + slotTxt + '</span>' +
          '<span class="dd-pw-pill ' + stressCls + '">' + stressTxt + '</span>' +
        '</div>' +
        restingLine +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddPrepWardPolishStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddPrepWardPolishStyles';
    st.textContent = [
      '.dd-pw-bar{margin:0 0 10px 0;padding:9px 11px;border-radius:12px;background:rgba(24,18,44,0.94);border:1px solid rgba(154,132,190,0.46);display:flex;flex-direction:column;gap:8px;}',
      '.dd-pw-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}',
      '.dd-pw-pill{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:800;line-height:1.25;}',
      '.dd-pw-ok{background:rgba(20,82,58,0.92);border:1px solid rgba(86,216,158,0.62);color:#c8ffe4;}',
      '.dd-pw-info{background:rgba(34,54,104,0.92);border:1px solid rgba(114,174,248,0.62);color:#d7ecff;}',
      '.dd-pw-warn{background:rgba(96,54,22,0.94);border:1px solid rgba(244,178,78,0.66);color:#ffe7b0;}',
      '.dd-pw-danger{background:rgba(104,28,36,0.94);border:1px solid rgba(244,114,114,0.68);color:#ffd4d4;}',
      '.dd-pw-sub{background:rgba(46,36,74,0.9);border:1px solid rgba(146,128,184,0.44);color:#e4daf8;}',
      '.dd-pw-note{font-size:11.5px;color:#d6ccf2;font-weight:700;}',
      '.dd-pw-btn{min-height:44px;width:100%;padding:8px 12px;border-radius:10px;border:1.5px solid rgba(245,197,86,0.75);background:linear-gradient(180deg,#d99a2b,#a86d14);color:#1b1004;font-size:13px;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}',
      '.dd-pw-btn:disabled{opacity:0.55;cursor:not-allowed;background:rgba(52,44,74,0.85);border-color:rgba(130,118,162,0.42);color:#bcb3d6;}',
      '.dd-pw-party-tag{display:inline-flex;align-items:center;margin-left:5px;padding:1px 6px;border-radius:999px;font-size:10px;font-weight:900;background:rgba(76,56,22,0.95);border:1px solid rgba(245,197,86,0.65);color:#ffe89c;vertical-align:middle;}',
      '.dd-pw-party-card{order:-1;border-color:rgba(245,197,86,0.58) !important;}',
      '#sanitariumGrid .facility-btns .q-btn, #tavernGrid .facility-btns .q-btn{min-height:44px !important;}',
    ].join('');
    document.head.appendChild(st);
  }

  function tagPartyCards(gridEl, state, btnAttr) {
    if (!gridEl || !state) return;
    var partySet = {};
    var uids = Array.isArray(state.partyUids) ? state.partyUids : [];
    for (var i = 0; i < uids.length; i++) {
      if (uids[i]) partySet[uids[i]] = true;
    }
    var en = (state.lang === 'en') || (root.__DD_LANG__ === 'en');
    var cards = gridEl.querySelectorAll('.facility-card');
    for (var c = 0; c < cards.length; c++) {
      var card = cards[c];
      var btn = card.querySelector('[' + btnAttr + ']');
      var uid = btn ? btn.getAttribute(btnAttr) : null;
      if (uid && partySet[uid]) {
        card.classList.add('dd-pw-party-card');
        var titleEl = card.querySelector('.facility-head > div > div:first-child');
        if (titleEl && !titleEl.querySelector('.dd-pw-party-tag')) {
          var badge = document.createElement('span');
          badge.className = 'dd-pw-party-tag';
          badge.textContent = en ? '⚔️ Party' : '⚔️ 出征中';
          titleEl.appendChild(badge);
        }
      }
    }
  }

  function enhanceSanitariumPanel(state, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('sanitariumGrid');
    if (!grid || !grid.parentNode) return null;
    injectStyles();

    var prev = document.getElementById('ddSanitariumTonicBar');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var plan = computeSquadTonicPlan(state);
    var lang = ((state && state.lang === 'en') || root.__DD_LANG__ === 'en') ? 'en' : 'zh';
    var wrap = document.createElement('div');
    wrap.innerHTML = buildSanitariumTonicHtml(plan, lang);
    if (wrap.firstElementChild) {
      grid.parentNode.insertBefore(wrap.firstElementChild, grid);
    }

    var btn = document.getElementById('btnSquadTonicAll');
    if (btn) {
      btn.onclick = function () {
        var res = executeSquadTonicAll(state);
        try {
          if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') {
            if (res && res.count > 0) root.DDAudioSfx.playSfx('heal', { gainScale: 0.82, pitchMul: 1.08 });
            else root.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.6 });
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (opts && typeof opts.onTonicApplied === 'function') {
          opts.onTonicApplied(res);
        }
      };
    }

    tagPartyCards(grid, state, 'data-san-tonic');
    return plan;
  }

  function enhanceTavernPanel(state) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('tavernGrid');
    if (!grid || !grid.parentNode) return null;
    injectStyles();

    var prev = document.getElementById('ddTavernRestStrip');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var summary = computeTavernRestSummary(state);
    var lang = ((state && state.lang === 'en') || root.__DD_LANG__ === 'en') ? 'en' : 'zh';
    var wrap = document.createElement('div');
    wrap.innerHTML = buildTavernRestHtml(summary, lang);
    if (wrap.firstElementChild) {
      grid.parentNode.insertBefore(wrap.firstElementChild, grid);
    }

    tagPartyCards(grid, state, 'data-tav-drink');
    return summary;
  }

  var api = {
    getSanitariumLevel: getSanitariumLevel,
    getSanitariumDiscount: getSanitariumDiscount,
    computeSquadTonicPlan: computeSquadTonicPlan,
    executeSquadTonicAll: executeSquadTonicAll,
    computeTavernRestSummary: computeTavernRestSummary,
    buildSanitariumTonicHtml: buildSanitariumTonicHtml,
    buildTavernRestHtml: buildTavernRestHtml,
    enhanceSanitariumPanel: enhanceSanitariumPanel,
    enhanceTavernPanel: enhanceTavernPanel,
  };

  root.DDPrepWardPolish = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_codex_browser.js === */
/* M5_R69: Interactive 4-Tab Codex Browser (Terms / Equipment Sets / Class Relics / Boss Compendium)
 * Upgrades #glossaryModal (#tabCodex / #btnGlossaryHamlet) with:
 *   - 4x 44px category tabs: Terms, Equipment Sets (all DD_SETS), Class Relics (15), Boss Compendium (all bosses)
 *   - Live keyword search (#ddCodexSearch) with instant result counter & clear button
 *   - 44px mobile touch controls (#btnCloseGlossary, tabs, search input)
 * Zero backdrop-filter, zero MutationObserver, defer-safe, 100% pure-function unit-testable.
 */
(function (root) {
  'use strict';

  var _activeTab = 'terms';
  var _query = '';
  var _cachedTerms = [];

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normStr(s) {
    return String(s == null ? '' : s).toLowerCase().trim();
  }

  function collectCodexData(src) {
    var s = src || root || {};
    var regionMap = {};
    var en = !!(s.en || (s.lang === 'en') || (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) || (root && root.G && root.G.lang === 'en'));
    var _cdxTitle = function (slug) {
      return String(slug || '').replace(/^(set_cls_|set_|boss_)/i, '').split('_').filter(Boolean)
        .map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ');
    };
    var regions = Array.isArray(s.DD_REGIONS) ? s.DD_REGIONS : [];
    for (var r = 0; r < regions.length; r++) {
      if (regions[r] && regions[r].id) {
        regionMap[regions[r].id] = en
          ? (regions[r].en_name || regions[r].name || _cdxTitle(regions[r].id))
          : (regions[r].zh_name || regions[r].en_name || regions[r].id);
      }
    }

    var terms = Array.isArray(s.terms) ? s.terms.map(function (pair) {
      return {
        title: String((pair && pair[0]) || ''),
        desc: String((pair && pair[1]) || ''),
        tags: [],
      };
    }) : [];

    var rawSets = Array.isArray(s.DD_SETS) ? s.DD_SETS : [];
    var setBridge = root && root.DDMechUiBridge && typeof root.DDMechUiBridge.getSetMechMeta === 'function' ? root.DDMechUiBridge : null;
    var sets = rawSets.filter(Boolean).map(function (it) {
      var tags = [];
      if (en) {
        if (it.region && regionMap[it.region]) tags.push(regionMap[it.region]);
        else if (it.isClassSet) tags.push('Class Exclusive');
      } else {
        if (it.regionZh) tags.push(it.regionZh);
        else if (it.isClassSet) tags.push('职业专属');
      }
      if (it.elem) tags.push(String(it.elem).toUpperCase());
      var sm = en && setBridge && it.id ? setBridge.getSetMechMeta(it.id) : null;
      var descEn = it.descEn || (sm && ((sm.p4 && sm.p4.descEn) || (sm.p6 && sm.p6.descEn))) || (it.desc && !/[一-鿿]/.test(it.desc) ? it.desc : 'Regional set bonus & 4p/6p tactical mechanics.');
      return {
        id: it.id || '',
        title: en ? (it.en || (sm && sm.p4 && sm.p4.nameEn) || _cdxTitle(it.id) || 'Set') : (it.zh || it.en || it.id || '套装'),
        desc: en ? descEn : (it.desc || ''),
        tags: tags,
      };
    });

    var relicObj = (s.DD_CLASS_RELIC_BY_HERO && typeof s.DD_CLASS_RELIC_BY_HERO === 'object') ? s.DD_CLASS_RELIC_BY_HERO : {};
    var relicBridge = root && root.DDMechUiBridge && typeof root.DDMechUiBridge.getRelicMechMeta === 'function' ? root.DDMechUiBridge : null;
    var relicKeys = Object.keys(relicObj);
    var relics = relicKeys.map(function (k) {
      var it = relicObj[k] || {};
      var rm = en && relicBridge ? relicBridge.getRelicMechMeta(it.setId || ('set_cls_' + k)) : null;
      var pieces = [];
      if (en) {
        if (it.amuletNameEn) pieces.push('Amulet: ' + it.amuletNameEn);
        if (it.sigNameEn) pieces.push('Signet: ' + it.sigNameEn);
      } else {
        if (it.amuletName) pieces.push('护符：' + it.amuletName);
        if (it.sigName) pieces.push('信物：' + it.sigName);
      }
      var desc = en
        ? ((pieces.length ? (pieces.join(' · ') + ' — ') : '') + ((rm && rm.descEn) || it.descEn || '2-Piece activates hero class relic keystone.'))
        : ((pieces.length ? (pieces.join(' · ') + ' — ') : '') + (it.desc || '2件套激活英雄专属质变机制。'));
      var tags = [];
      if (en) {
        if (it.heroEn || k) tags.push(it.heroEn || _cdxTitle(k));
      } else if (it.heroZh) {
        tags.push(it.heroZh);
      }
      if (it.elem) tags.push(String(it.elem).toUpperCase());
      return {
        id: it.setId || k,
        title: en ? ((rm && rm.nameEn) || it.en || _cdxTitle(k)) : (it.zh || k),
        desc: desc,
        tags: tags,
      };
    });

    var rawMonsters = Array.isArray(s.DD_MONSTERS) ? s.DD_MONSTERS : [];
    var bosses = rawMonsters.filter(function (m) {
      return m && (m.tier === 'boss' || m.isBoss || m.archetype === 'apex_boss');
    }).map(function (m) {
      var regName = regionMap[m.region] || (en ? _cdxTitle(m.region) : (m.factionZh || m.region || ''));
      var tags = [];
      if (regName) tags.push(regName);
      if (en) {
        if (m.archetype) tags.push(_cdxTitle(m.archetype));
        if (m.actionsPerTurn && m.actionsPerTurn > 1) tags.push(m.actionsPerTurn + ' Act/Turn');
      } else {
        if (m.archetypeZh) tags.push(m.archetypeZh);
        if (m.actionsPerTurn && m.actionsPerTurn > 1) tags.push(m.actionsPerTurn + '动/回合');
      }
      var skNames = Array.isArray(m.skills)
        ? m.skills.slice(0, 3).map(function (sk) {
            if (!sk) return '';
            if (en) return sk.en || (sk.name && !/[一-鿿]/.test(sk.name) ? sk.name : _cdxTitle(sk.id));
            return sk.zh || sk.name || sk.id;
          }).filter(Boolean)
        : [];
      var desc = en
        ? (skNames.length ? ('Signature Skills: ' + skNames.join(' / ')) : (regName || 'Region Boss'))
        : ((m.en_name ? (m.en_name + ' · ') : '') + (skNames.length ? ('代表技能：' + skNames.join(' / ')) : (m.factionZh || '区域首领')));
      return {
        id: m.id || '',
        title: en ? (m.en_name || _cdxTitle(m.id) || 'Boss') : (m.zh_name || m.en_name || m.id || 'Boss'),
        desc: desc,
        tags: tags,
      };
    });

    var rawEq = Array.isArray(s.DD_EQUIPMENT) ? s.DD_EQUIPMENT : (Array.isArray(root.DD_EQUIPMENT) ? root.DD_EQUIPMENT : []);
    var gBridge = root && root.DDMechUiBridge && typeof root.DDMechUiBridge.getGearMechMeta === 'function' ? root.DDMechUiBridge : null;
    var CDX_STAT_LABELS = {
      dmgPct: ['伤害', 'DMG', '%'], maxHp: ['生命', 'HP', ''], maxHpPct: ['最大生命', 'Max HP', '%'],
      acc: ['命中', 'ACC', ''], crit: ['暴击', 'CRIT', '%'], critDmg: ['爆伤', 'Crit DMG', '%'],
      spd: ['速度', 'SPD', ''], dodge: ['闪避', 'DODGE', ''], prot: ['护甲', 'PROT', '%'],
      armorPen: ['破甲', 'Armor Pen', '%'], armorPierce: ['破甲穿透', 'Armor Pierce', ''],
      reactDmgPct: ['反应伤害', 'Reaction DMG', '%'], healPct: ['治疗效果', 'Heal', '%'],
      stressResist: ['抗压', 'Stress Res', '%'], stressTakenPct: ['受压', 'Stress Taken', '%'],
      bleedDmg: ['流血', 'Bleed', ''], blightDmg: ['枯萎', 'Blight', ''], burnDmg: ['灼烧', 'Burn', ''],
      res_stun: ['晕抗', 'Stun Res', '%'], res_bleed: ['血抗', 'Bleed Res', '%'],
      res_blight: ['毒抗', 'Blight Res', '%'], res_burn: ['灼抗', 'Burn Res', '%'],
      res_debuff: ['弱抗', 'Debuff Res', '%'], res_move: ['移抗', 'Move Res', '%'],
      deathblowResist: ['死门抗性', 'Deathblow Res', '%'], goldBonus: ['金币', 'Gold', '%'],
      virtueBonus: ['美德率', 'Virtue', '%'], statusPotency: ['异常效能', 'Status Potency', '%'],
      procRate: ['触发概率', 'Proc Rate', '%'], skillHaste: ['技能极速', 'Skill Haste', '%'],
      executeBonus: ['斩杀增伤', 'Execute DMG', '%'], bonusVsMarked: ['对标记增伤', 'vs Marked', '%'],
      riposteBonus: ['反击增伤', 'Riposte DMG', '%'], lifesteal: ['吸血', 'Lifesteal', '%'],
      lowLightCrit: ['低亮暴击', 'Low-Light CRIT', '%'], lowLightDmg: ['低亮增伤', 'Low-Light DMG', '%'],
      effectDurBonus: ['效果持续', 'Effect Dur', ''], effectStackBonus: ['效果叠层', 'Effect Stacks', ''],
      onHitElem: ['命中附魔', 'Imbue Elem', ''], critTakenPct: ['受暴增伤', 'CRIT Taken', '%'],
      rxSelfStress: ['反应自压', 'React Self-Stress', ''], actSelfHpPct: ['行动自损HP', 'Action Self-HP', '%']
    };
    var CDX_SLOT_EN = {
      weapon_l: 'Main-Hand', weapon_r: 'Off-Hand', hat: 'Headwear', clothes: 'Armor',
      pants: 'Greaves', shoes: 'Boots', bracer: 'Bracers', acc_l: 'Left Ring',
      acc_r: 'Right Amulet', acc_c: 'Core Relic'
    };
    var stripEm = function (s) { return String(s || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').trim(); };
    var bossDrops = rawEq.filter(function (e) { return e && e.dropSource === 'boss'; }).map(function (it) {
      var rNm = (it.region && regionMap[it.region]) ? regionMap[it.region] : (en ? (it.regionEn || it.region || '') : (it.regionZh || it.region || ''));
      var rTag = it.rarity === 'mythic' ? (en ? 'Mythic' : '神话') : (en ? 'Legendary' : '传说');
      var statsTxt = Object.keys(it.stats || {}).map(function (k) {
        var rawV = it.stats[k];
        var meta = CDX_STAT_LABELS[k] || [k, k, ''];
        var lbl = en ? meta[1] : meta[0];
        if (typeof rawV === 'string' && rawV.trim()) return lbl + ' ' + rawV;
        var v = Number(rawV);
        if (!Number.isFinite(v) || v === 0) return '';
        var dispV = (k === 'lifesteal' && Math.abs(v) < 1) ? Math.round(v * 100) : v;
        var suffix = meta[2];
        if (k === 'effectDurBonus') suffix = en ? 't' : '回合';
        if (k === 'effectStackBonus') suffix = en ? 'x' : '层';
        return lbl + ' ' + (dispV > 0 ? '+' : '') + dispV + suffix;
      }).filter(Boolean).join(' · ');
      var impNm = stripEm(en ? (it.implicitEn || '') : (it.implicitZh || ''));
      var impTxt = en ? (impNm + (it.implicitDescEn ? (': ' + it.implicitDescEn) : '')) : (impNm + (it.implicitDesc ? ('：' + it.implicitDesc) : ''));
      var gm = gBridge ? gBridge.getGearMechMeta(it) : null;
      var hkRaw = gm ? (en ? (gm.hookEn || gm.hook) : (gm.hookZh || gm.hook)) : '';
      var hk = (gm && /^on_/i.test(String(hkRaw)) && typeof gBridge.hookLabel === 'function') ? gBridge.hookLabel(hkRaw) : hkRaw;
      var mechTxt = gm ? ('[' + hk + '] ' + (en ? (gm.nameEn || gm.name) : (gm.name || gm.nameEn)) + ': ' + (en ? (gm.descEn || gm.descZh) : (gm.descZh || gm.descEn))) : '';
      return {
        id: it.id || '',
        region: it.region || '',
        title: en ? (it.en_name || it.name || it.id) : (it.name || it.en_name || it.id),
        desc: [statsTxt, impTxt, mechTxt].filter(Boolean).join(' | '),
        tags: [rTag, rNm, en ? (CDX_SLOT_EN[it.slot] || it.slot || '') : (it.slotZh || it.slot || '')].filter(Boolean),
      };
    });

    return {
      terms: terms,
      sets: sets,
      relics: relics,
      bosses: bosses,
      bossDrops: bossDrops,
    };
  }

  function filterCodexItems(items, query, limit) {
    var arr = Array.isArray(items) ? items : [];
    var q = normStr(query);
    var matched = !q ? arr : arr.filter(function (it) {
      var hay = normStr(it.title + ' ' + it.desc + ' ' + (Array.isArray(it.tags) ? it.tags.join(' ') : ''));
      return hay.indexOf(q) !== -1;
    });
    var cap = (typeof limit === 'number' && limit > 0) ? limit : matched.length;
    return {
      total: arr.length,
      matchedCount: matched.length,
      items: matched.slice(0, cap),
      truncated: matched.length > cap,
    };
  }

  function buildCodexListHtml(filtered, lang) {
    var en = lang === 'en';
    if (!filtered.items.length) {
      return '<div class="dd-cdx-empty">' + (en ? 'No matching entries found.' : '未检索到匹配词条，请尝试更短的关键词。') + '</div>';
    }
    var rows = filtered.items.map(function (it) {
      var tagsHtml = (it.tags && it.tags.length)
        ? ('<div class="dd-cdx-tags">' + it.tags.map(function (t) { return '<span class="dd-cdx-tag">' + escHtml(t) + '</span>'; }).join('') + '</div>')
        : '';
      return (
        '<div class="term-item dd-cdx-card">' +
          '<div class="dd-cdx-card-head"><b>' + escHtml(it.title) + '</b>' + tagsHtml + '</div>' +
          '<div class="dd-cdx-desc">' + escHtml(it.desc) + '</div>' +
        '</div>'
      );
    }).join('');
    if (filtered.truncated) {
      rows += '<div class="dd-cdx-more">' +
        (en
          ? ('Showing ' + filtered.items.length + ' of ' + filtered.matchedCount + ' — type in search to narrow down.')
          : ('当前展示前 ' + filtered.items.length + ' / ' + filtered.matchedCount + ' 项，输入关键词可精准筛选。')) +
      '</div>';
    }
    return rows;
  }

  function buildCodexShellHtml(data, activeTab, query, lang) {
    var en = lang === 'en';
    var tabs = [
      { id: 'terms', label: (en ? '📚 Terms' : '📚 术语') + ' (' + data.terms.length + ')' },
      { id: 'sets', label: (en ? '🛡️ Sets' : '🛡️ 套装') + ' (' + data.sets.length + ')' },
      { id: 'relics', label: (en ? '👑 Relics' : '👑 圣物') + ' (' + data.relics.length + ')' },
      { id: 'bosses', label: (en ? '👹 Bosses' : '👹 首领') + ' (' + data.bosses.length + ')' },
      { id: 'bossDrops', label: (en ? 'Boss Drops' : 'Boss掉落') + ' (' + (data.bossDrops ? data.bossDrops.length : 0) + ')' },
    ];
    var list = data[activeTab] || data.terms || [];
    var limit = (activeTab === 'bosses' && !normStr(query)) ? 30 : 80;
    var filtered = filterCodexItems(list, query, limit);
    var countTxt = en
      ? ('Showing ' + filtered.items.length + ' / ' + filtered.matchedCount)
      : ('显示 ' + filtered.items.length + ' / ' + filtered.matchedCount + ' 项');

    return (
      '<div id="ddCodexBrowser" class="dd-cdx-wrap">' +
        '<div class="dd-cdx-tabs" role="tablist" aria-label="' + escHtml(en ? 'Codex categories' : '图鉴分类') + '">' +
          tabs.map(function (t) {
            var isAct = t.id === activeTab;
            var active = isAct ? ' active' : '';
            return '<button type="button" role="tab" aria-selected="' + (isAct ? 'true' : 'false') + '" class="dd-cdx-tab' + active + '" data-cdx-tab="' + t.id + '">' + escHtml(t.label) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="dd-cdx-search-row">' +
          '<input id="ddCodexSearch" class="dd-cdx-input" type="search" aria-label="' + escHtml(en ? 'Search codex entries' : '搜索图鉴词条') + '" value="' + escHtml(query) + '" placeholder="' + (en ? 'Search terms, sets, relics, bosses...' : '搜索术语、套装名、圣物或首领...') + '">' +
          '<span id="ddCodexCount" class="dd-cdx-count">' + countTxt + '</span>' +
        '</div>' +
        '<div id="ddCodexList" class="dd-cdx-list">' + buildCodexListHtml(filtered, lang) + '</div>' +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddCodexBrowserStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddCodexBrowserStyles';
    st.textContent = [
      '#btnCloseGlossary{min-height:44px !important;min-width:44px !important;}',
      '.dd-cdx-wrap{display:flex;flex-direction:column;gap:8px;}',
      '.dd-cdx-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}',
      '@media(min-width:600px){.dd-cdx-tabs{grid-template-columns:repeat(4,minmax(0,1fr));}}',
      '.dd-cdx-tab{min-height:44px;padding:6px 8px;border-radius:10px;border:1px solid rgba(154,132,190,0.45);background:rgba(34,26,58,0.92);color:#e4daf8;font-size:12px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-align:center;}',
      '.dd-cdx-tab.active{background:linear-gradient(180deg,#d99a2b,#a86d14);border-color:rgba(255,224,130,0.85);color:#1a0f04;}',
      '.dd-cdx-search-row{display:flex;gap:6px;align-items:center;}',
      '.dd-cdx-input{flex:1;min-width:0;min-height:44px;padding:8px 11px;border-radius:10px;border:1px solid rgba(154,132,190,0.52);background:rgba(18,14,32,0.95);color:#f5f0ff;font-size:13px;font-weight:700;outline:none;}',
      '.dd-cdx-input:focus{border-color:#f5c556;}',
      '.dd-cdx-count{flex-shrink:0;padding:4px 8px;border-radius:999px;background:rgba(44,36,70,0.9);border:1px solid rgba(154,132,190,0.4);color:#d7cee9;font-size:11px;font-weight:800;}',
      '.dd-cdx-list{display:flex;flex-direction:column;gap:7px;}',
      '.dd-cdx-card{padding:9px 10px !important;border-radius:10px;background:rgba(24,18,44,0.92);border:1px solid rgba(146,126,184,0.38);}',
      '.dd-cdx-card-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:5px;margin-bottom:4px;}',
      '.dd-cdx-tags{display:flex;flex-wrap:wrap;gap:4px;}',
      '.dd-cdx-tag{padding:1px 6px;border-radius:999px;background:rgba(66,50,104,0.92);border:1px solid rgba(176,154,218,0.48);color:#ffe89c;font-size:10.5px;font-weight:800;}',
      '.dd-cdx-desc{font-size:12px;line-height:1.45;color:#dfd6f5;}',
      '.dd-cdx-empty,.dd-cdx-more{padding:10px;border-radius:10px;text-align:center;font-size:12px;font-weight:700;color:#c7bee6;background:rgba(28,22,48,0.85);}',
    ].join('');
    document.head.appendChild(st);
  }

  function extractExistingTermsFromDom(bodyEl) {
    if (!bodyEl) return [];
    var nodes = bodyEl.querySelectorAll('.term-item');
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var b = nodes[i].querySelector('b');
      var d = nodes[i].querySelector('div');
      if (b) {
        out.push([b.textContent || '', d ? (d.textContent || '') : '']);
      }
    }
    return out;
  }

  function mountCodex(termsPairs, lang) {
    if (typeof document === 'undefined') return null;
    var bodyEl = document.getElementById('glossaryBody');
    if (!bodyEl) return null;
    injectStyles();

    if (Array.isArray(termsPairs) && termsPairs.length > 0) {
      _cachedTerms = termsPairs.slice();
    } else if (_cachedTerms.length === 0 && !bodyEl.querySelector('#ddCodexBrowser')) {
      _cachedTerms = extractExistingTermsFromDom(bodyEl);
    }

    var resolvedLang = lang === 'en' ? 'en' : 'zh';
    var data = collectCodexData({
      lang: resolvedLang,
      en: resolvedLang === 'en',
      terms: _cachedTerms,
      DD_SETS: root.DD_SETS,
      DD_CLASS_RELIC_BY_HERO: root.DD_CLASS_RELIC_BY_HERO,
      DD_MONSTERS: root.DD_MONSTERS,
      DD_REGIONS: root.DD_REGIONS,
      DD_EQUIPMENT: root.DD_EQUIPMENT,
    });

    bodyEl.innerHTML = buildCodexShellHtml(data, _activeTab, _query, resolvedLang);

    function rerenderListOnly() {
      var listEl = document.getElementById('ddCodexList');
      var cntEl = document.getElementById('ddCodexCount');
      if (!listEl) return;
      var list = data[_activeTab] || data.terms || [];
      var limit = (_activeTab === 'bossDrops') ? 140 : ((_activeTab === 'bosses' && !normStr(_query)) ? 30 : 80);
      var filtered = filterCodexItems(list, _query, limit);
      listEl.innerHTML = buildCodexListHtml(filtered, resolvedLang);
      if (cntEl) {
        cntEl.textContent = resolvedLang === 'en'
          ? ('Showing ' + filtered.items.length + ' / ' + filtered.matchedCount)
          : ('显示 ' + filtered.items.length + ' / ' + filtered.matchedCount + ' 项');
      }
    }

    var tabBtns = bodyEl.querySelectorAll('[data-cdx-tab]');
    for (var i = 0; i < tabBtns.length; i++) {
      (function (btn) {
        btn.onclick = function () {
          try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.66 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          _activeTab = btn.getAttribute('data-cdx-tab') || 'terms';
          for (var j = 0; j < tabBtns.length; j++) {
            var isAct = tabBtns[j] === btn;
            tabBtns[j].classList.toggle('active', isAct);
            tabBtns[j].setAttribute('aria-selected', isAct ? 'true' : 'false');
          }
          rerenderListOnly();
        };
      })(tabBtns[i]);
    }

    var modalEl = document.getElementById('glossaryModal');
    var outerInp = modalEl ? modalEl.querySelector('input:not(#ddCodexSearch)') : null;
    var innerRow = bodyEl.querySelector('.dd-cdx-search-row');
    var inp = document.getElementById('ddCodexSearch');
    if (outerInp && innerRow) {
      // Reuse the single outer glossary search bar to avoid duplicate search boxes on mobile
      if (inp) inp.style.display = 'none';
      innerRow.style.justifyContent = 'flex-end';
      _query = outerInp.value || '';
      rerenderListOnly();
      if (!outerInp._ddCdxBound) {
        outerInp._ddCdxBound = true;
        outerInp.addEventListener('input', function () {
          _query = outerInp.value || '';
          rerenderListOnly();
        });
        var clearBtn = outerInp.parentNode ? outerInp.parentNode.querySelector('button') : null;
        if (clearBtn) {
          clearBtn.addEventListener('click', function () {
            setTimeout(function () {
              _query = outerInp.value || '';
              rerenderListOnly();
            }, 0);
          });
        }
      }
    } else if (inp) {
      inp.oninput = function () {
        _query = inp.value || '';
        rerenderListOnly();
      };
    }

    return data;
  }

  var api = {
    collectCodexData: collectCodexData,
    filterCodexItems: filterCodexItems,
    buildCodexListHtml: buildCodexListHtml,
    buildCodexShellHtml: buildCodexShellHtml,
    mountCodex: mountCodex,
  };

  root.DDCodexBrowser = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  // Defer-safe self-bootstrap when loaded after applyLanguageUI()
  if (typeof document !== 'undefined') {
    var boot = function () {
      var bodyEl = document.getElementById('glossaryBody');
      if (bodyEl && !bodyEl.querySelector('#ddCodexBrowser')) {
        mountCodex(null, root.__DD_LANG__ === 'en' ? 'en' : 'zh');
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      setTimeout(boot, 0);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_stagecoach_recruit_advisor.js === */
/* Overload Chibi-Dungeon — M5_R70 Stagecoach Recruit Advisor
 * Pure-data recruit fit scoring against real DD_HEROES/DD_REACTIONS + ownership/role/synergy chips + live filter bar.
 */
(function (root) {
  'use strict';

  const STYLE_ID = 'dd-m5-r70-stagecoach-advisor-style';
  let activeFilter = 'all'; // 'all' | 'unowned' | 'gap'

  const ELEM_META = {
    burn: { icon: '🔥', zh: '灼烧', en: 'Burn' },
    freeze: { icon: '❄️', zh: '霜冻', en: 'Freeze' },
    shock: { icon: '⚡', zh: '感电', en: 'Shock' },
    poison: { icon: '☠️', zh: '剧毒', en: 'Poison' },
    bleed: { icon: '🩸', zh: '流血', en: 'Bleed' },
    sunder: { icon: '🛡️', zh: '破甲', en: 'Sunder' },
    void: { icon: '🌌', zh: '虚空', en: 'Void' },
    curse: { icon: '🕯️', zh: '诅咒', en: 'Curse' },
    radiant: { icon: '✨', zh: '圣辉', en: 'Radiant' },
    tide: { icon: '🌊', zh: '潮涌', en: 'Tide' },
    fire: { icon: '🔥', zh: '火', en: 'Fire' },
    water: { icon: '💧', zh: '水', en: 'Water' },
    ice: { icon: '❄️', zh: '冰', en: 'Ice' },
    lightning: { icon: '⚡', zh: '雷', en: 'Bolt' },
    wind: { icon: '🌪️', zh: '风', en: 'Wind' },
    phys: { icon: '⚔️', zh: '物理', en: 'Phys' }
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
      body.dd-m5r37-onboarding #ddStagecoachAdvisorBar {
        display: none !important;
      }
      @media (max-width: 960px) and (max-height: 500px) { #ddStagecoachAdvisorBar, .dd-coach-fit-strip { display: none !important; } }
      @media (max-width: 420px) { .dd-coach-fit-strip { display: none !important; } }
      .dd-coach-advisor-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin: 8px 0 10px;
        padding: 9px 11px;
        border-radius: 10px;
        background: rgba(24, 19, 36, 0.92);
        border: 1px solid rgba(255, 214, 112, 0.34);
        box-sizing: border-box;
        max-width: 100%;
      }
      .dd-coach-adv-summary {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: #f4ead6;
        min-width: 0;
        flex: 1 1 200px;
      }
      .dd-coach-adv-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        background: rgba(255, 255, 255, 0.08);
        color: #efe2c6;
        white-space: nowrap;
      }
      .dd-coach-adv-pill.is-top {
        background: rgba(255, 206, 86, 0.18);
        border: 1px solid rgba(255, 206, 86, 0.48);
        color: #ffe28a;
        white-space: normal;
      }
      .dd-coach-adv-filters {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .dd-coach-filter-btn {
        min-height: 44px;
        padding: 6px 10px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.18);
        background: rgba(34, 28, 48, 0.92);
        color: #dfd3bd;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .dd-coach-filter-btn.is-active {
        background: rgba(255, 205, 86, 0.22);
        border-color: rgba(255, 205, 86, 0.72);
        color: #fff0ba;
      }
      .story-card.is-coach-top-pick {
        border-color: rgba(255, 208, 92, 0.78) !important;
        box-shadow: 0 0 0 1px rgba(255, 208, 92, 0.35), 0 6px 16px rgba(0, 0, 0, 0.32);
      }
      .dd-coach-fit-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin: 6px 0 4px;
      }
      .dd-coach-chip {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 7px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 700;
        line-height: 1.35;
        background: rgba(255, 255, 255, 0.08);
        color: #e6dbc5;
      }
      .dd-coach-chip.is-new {
        background: rgba(74, 222, 128, 0.18);
        border: 1px solid rgba(74, 222, 128, 0.45);
        color: #a7f3c0;
      }
      .dd-coach-chip.is-owned {
        background: rgba(148, 163, 184, 0.16);
        color: #cbd5e1;
      }
      .dd-coach-chip.is-top-badge {
        background: rgba(255, 204, 77, 0.24);
        border: 1px solid rgba(255, 204, 77, 0.6);
        color: #ffe38d;
      }
      .dd-coach-chip.is-gap {
        background: rgba(125, 211, 252, 0.18);
        border: 1px solid rgba(125, 211, 252, 0.45);
        color: #bae6fd;
      }
      .dd-coach-chip.is-syn {
        background: rgba(192, 132, 252, 0.2);
        border: 1px solid rgba(192, 132, 252, 0.45);
        color: #e9d5ff;
      }
    `;
    document.head.appendChild(st);
  }

  function getHeroElements(hero) {
    const out = [];
    const seen = new Set();
    const pushEl = function (el) {
      if (el && el !== 'phys' && !seen.has(el)) {
        seen.add(el);
        out.push(el);
      }
    };
    if (hero && hero.element) pushEl(hero.element);
    if (hero && hero.elem) pushEl(hero.elem);
    const skills = Array.isArray(hero && hero.skills) ? hero.skills : [];
    for (let i = 0; i < skills.length; i++) {
      const sk = skills[i] || {};
      if (sk.element) pushEl(sk.element);
      if (sk.elem) pushEl(sk.elem);
      const effs = Array.isArray(sk.effects) ? sk.effects : [];
      for (let j = 0; j < effs.length; j++) {
        if (effs[j] && effs[j].element) pushEl(effs[j].element);
      }
    }
    return out;
  }

  function inferHeroRoleAndRanks(hero) {
    const skills = Array.isArray(hero && hero.skills) ? hero.skills : [];
    let hasHeal = false;
    let hasStressHeal = false;
    let hasGuard = false;
    let frontVotes = 0;
    let backVotes = 0;

    for (let i = 0; i < skills.length; i++) {
      const sk = skills[i] || {};
      const effs = Array.isArray(sk.effects) ? sk.effects : [];
      const text = (sk.name || '') + (sk.desc || '');
      if (sk.heal || sk.healPct || sk.type === 'heal' || effs.some(function (e) { return e && /heal|regen|lifesteal/i.test(e.type || ''); }) || /治|疗|愈|回血|heal/i.test(text)) {
        hasHeal = true;
      }
      if (sk.stressHeal || sk.stressDown || effs.some(function (e) { return e && /stress.*heal|calm|inspire/i.test(e.type || ''); }) || /减压|鼓舞|安抚|纾解|stress/i.test(text)) {
        hasStressHeal = true;
      }
      if (sk.guard || sk.taunt || sk.shield || effs.some(function (e) { return e && /guard|taunt|shield|prot|block/i.test(e.type || ''); }) || /护盾|援护|嘲讽|防御|守护|guard|taunt/i.test(text)) {
        hasGuard = true;
      }
      const ranks = Array.isArray(sk.fromRanks) ? sk.fromRanks : [];
      for (let r = 0; r < ranks.length; r++) {
        if (ranks[r] <= 2) frontVotes++;
        else backVotes++;
      }
    }

    const classStr = String((hero && hero.classZh) || '');
    if (/治疗|奶|圣职|医/i.test(classStr)) hasHeal = true;
    if (/减压|吟游|安抚/i.test(classStr)) hasStressHeal = true;
    if (/前排|防御|坦克|盾/i.test(classStr)) hasGuard = true;

    const maxHp = Number(hero && hero.stats && hero.stats.maxHp) || 0;
    let role = 'dps';
    let roleZh = '⚔️ 输出';
    let roleEn = '⚔️ DPS';
    if (hasHeal) {
      role = 'healer';
      roleZh = '💚 治疗';
      roleEn = '💚 Healer';
    } else if (hasStressHeal) {
      role = 'stress';
      roleZh = '🕯️ 减压';
      roleEn = '🕯️ Stress';
    } else if (hasGuard || (frontVotes > backVotes && maxHp >= 44)) {
      role = 'tank';
      roleZh = '🛡️ 前排';
      roleEn = '🛡️ Front';
    }

    let prefLine = 'flex';
    let rankLabelZh = '1-4位';
    let rankLabelEn = 'R1-4';
    const prefRanks = Array.isArray(hero && hero.prefRanks) && hero.prefRanks.length ? hero.prefRanks : null;
    if (prefRanks) {
      const minR = Math.min.apply(null, prefRanks);
      const maxR = Math.max.apply(null, prefRanks);
      if (maxR <= 2) {
        prefLine = 'front';
        rankLabelZh = minR + '-' + maxR + '前排';
        rankLabelEn = 'R' + minR + '-' + maxR + ' Front';
      } else if (minR >= 3) {
        prefLine = 'back';
        rankLabelZh = minR + '-' + maxR + '后排';
        rankLabelEn = 'R' + minR + '-' + maxR + ' Back';
      } else {
        prefLine = 'flex';
        rankLabelZh = minR + '-' + maxR + '位';
        rankLabelEn = 'R' + minR + '-' + maxR;
      }
    } else if (frontVotes >= backVotes + 2) {
      prefLine = 'front';
      rankLabelZh = '1-2前排';
      rankLabelEn = 'R1-2 Front';
    } else if (backVotes >= frontVotes + 2) {
      prefLine = 'back';
      rankLabelZh = '3-4后排';
      rankLabelEn = 'R3-4 Back';
    }

    const elements = getHeroElements(hero);
    return {
      role,
      roleZh,
      roleEn,
      hasHeal,
      hasStressHeal,
      hasGuard,
      prefLine,
      rankLabelZh,
      rankLabelEn,
      elements,
      elem: elements[0] || 'phys'
    };
  }

  function countNewReactions(candidateElems, partyElems, reactionsList) {
    const cElems = Array.isArray(candidateElems) ? candidateElems : [];
    const pSet = new Set(Array.isArray(partyElems) ? partyElems : []);
    const novelElems = cElems.filter(function (e) { return e && e !== 'phys' && !pSet.has(e); });
    if (novelElems.length === 0 || pSet.size === 0) return 0;

    const tbl = reactionsList || (typeof root !== 'undefined' && root.DD_REACTIONS) || null;
    if (Array.isArray(tbl)) {
      const unlocked = new Set();
      for (let i = 0; i < tbl.length; i++) {
        const rx = tbl[i];
        const req = Array.isArray(rx && rx.req) ? rx.req : [];
        if (req.length !== 2) continue;
        const a = req[0], b = req[1];
        const alreadyHave = pSet.has(a) && pSet.has(b);
        if (alreadyHave) continue;
        const combinedHasA = pSet.has(a) || novelElems.includes(a);
        const combinedHasB = pSet.has(b) || novelElems.includes(b);
        if (combinedHasA && combinedHasB) {
          unlocked.add(rx.id || (a + '+' + b));
        }
      }
      return unlocked.size;
    }

    // Fallback when DD_REACTIONS not loaded in unit tests
    return novelElems.length * pSet.size;
  }

  function computeSquadGapProfile(G) {
    const roster = Array.isArray(G && G.roster) ? G.roster : [];
    const partyUids = Array.isArray(G && G.partyUids) ? G.partyUids : [];
    const ownedById = {};
    for (let i = 0; i < roster.length; i++) {
      const id = roster[i] && roster[i].id;
      if (id) ownedById[id] = (ownedById[id] || 0) + 1;
    }

    const party = partyUids
      .map(function (uid) { return roster.find(function (h) { return h && h.uid === uid; }); })
      .filter(Boolean);

    let hasHealer = false;
    let hasStress = false;
    let hasFront = false;
    const partyElems = new Set();

    for (let i = 0; i < party.length; i++) {
      const info = inferHeroRoleAndRanks(party[i]);
      if (info.hasHeal) hasHealer = true;
      if (info.hasStressHeal) hasStress = true;
      if (info.role === 'tank' || info.prefLine === 'front') hasFront = true;
      for (let j = 0; j < info.elements.length; j++) {
        partyElems.add(info.elements[j]);
      }
    }

    return {
      ownedById,
      uniqueOwnedCount: Object.keys(ownedById).length,
      partySize: party.length,
      partyElems: Array.from(partyElems),
      needHealer: !hasHealer,
      needStress: !hasStress,
      needFrontline: !hasFront
    };
  }

  function evaluateCoachCandidate(hero, G, opts) {
    const profile = (opts && opts.profile) || computeSquadGapProfile(G);
    const info = inferHeroRoleAndRanks(hero);
    const ownedCount = (hero && hero.id && profile.ownedById[hero.id]) || 0;
    const isUnowned = ownedCount === 0;

    const reactionsList = (opts && opts.reactionsList) || (typeof root !== 'undefined' && root.DD_REACTIONS) || null;
    const newReactionCount = countNewReactions(info.elements, profile.partyElems, reactionsList);

    const gapTagsZh = [];
    const gapTagsEn = [];
    if (profile.needHealer && info.hasHeal) {
      gapTagsZh.push('补治疗');
      gapTagsEn.push('Fills Heal');
    }
    if (profile.needStress && info.hasStressHeal) {
      gapTagsZh.push('补减压');
      gapTagsEn.push('Fills Stress');
    }
    if (profile.needFrontline && (info.role === 'tank' || info.prefLine === 'front')) {
      gapTagsZh.push('补前排');
      gapTagsEn.push('Fills Front');
    }

    const fillsGap = gapTagsZh.length > 0 || newReactionCount > 0;
    let score = 0;
    if (isUnowned) score += 40;
    score += gapTagsZh.length * 25;
    score += Math.min(30, newReactionCount * 8);
    score += Math.min(15, Math.round((Number(hero && hero.stats && hero.stats.spd) || 0) * 1.2));

    const reasonsZh = [];
    const reasonsEn = [];
    if (isUnowned) {
      reasonsZh.push('未拥有');
      reasonsEn.push('New Hero');
    }
    for (let i = 0; i < gapTagsZh.length; i++) {
      reasonsZh.push(gapTagsZh[i]);
      reasonsEn.push(gapTagsEn[i]);
    }
    if (newReactionCount > 0) {
      reasonsZh.push('+' + newReactionCount + '反应');
      reasonsEn.push('+' + newReactionCount + ' Rx');
    }
    if (reasonsZh.length === 0) {
      reasonsZh.push(info.roleZh.replace(/^\S+\s*/, ''));
      reasonsEn.push(info.roleEn.replace(/^\S+\s*/, ''));
    }

    return {
      heroId: hero && hero.id,
      zhName: (hero && hero.zh_name) || '',
      enName: (hero && (hero.en_name || hero.zh_name)) || '',
      ownedCount,
      isUnowned,
      info,
      newReactionCount,
      gapTagsZh,
      gapTagsEn,
      fillsGap,
      score,
      reasonsZh,
      reasonsEn
    };
  }

  function rankStagecoachCandidates(G, opts) {
    const coach = Array.isArray(G && G.stagecoach) ? G.stagecoach : [];
    const profile = computeSquadGapProfile(G);
    const items = coach.map(function (h, idx) {
      const ev = evaluateCoachCandidate(h, G, Object.assign({ profile }, opts || {}));
      ev.idx = idx;
      return ev;
    });

    let bestIdx = -1;
    let bestScore = -1;
    let unownedCount = 0;
    let gapFillCount = 0;
    for (let i = 0; i < items.length; i++) {
      if (items[i].isUnowned) unownedCount++;
      if (items[i].fillsGap) gapFillCount++;
      if (items[i].score > bestScore) {
        bestScore = items[i].score;
        bestIdx = i;
      }
    }

    return {
      profile,
      items,
      bestIdx,
      bestItem: bestIdx >= 0 ? items[bestIdx] : null,
      total: items.length,
      unownedCount,
      gapFillCount
    };
  }

  function applyFilterToGrid(gridEl, ranked) {
    if (!gridEl) return;
    const cards = gridEl.querySelectorAll('.story-card');
    cards.forEach(function (card, idx) {
      const ev = ranked.items[idx];
      if (!ev) return;
      let visible = true;
      if (activeFilter === 'unowned') visible = ev.isUnowned;
      else if (activeFilter === 'gap') visible = ev.fillsGap;
      card.style.display = visible ? '' : 'none';
    });
  }

  function enhanceStagecoach(gridEl, G, opts) {
    if (typeof document === 'undefined' || !gridEl || !G) return null;
    injectStyles();

    const isEn = Boolean(opts && opts.isEn);
    const ranked = rankStagecoachCandidates(G, opts);

    if (activeFilter === 'unowned' && ranked.unownedCount === 0) activeFilter = 'all';
    if (activeFilter === 'gap' && ranked.gapFillCount === 0) activeFilter = 'all';

    let bar = document.getElementById('ddStagecoachAdvisorBar');
    if (ranked.total === 0) {
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
      return ranked;
    }

    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddStagecoachAdvisorBar';
      bar.className = 'dd-coach-advisor-bar';
      bar.setAttribute('role', 'region');
      gridEl.parentNode.insertBefore(bar, gridEl);
    }
    bar.setAttribute('aria-label', isEn ? 'Stagecoach recruit advisor' : '驿站招募建议条');

    const totalPool = (typeof root !== 'undefined' && Array.isArray(root.DD_HEROES) && root.DD_HEROES.length) || 15;
    const hireCost = Number(opts && opts.hireCost) || 0;
    const isEmergencyFree = Boolean(opts && opts.isEmergencyFree);
    const costText = isEmergencyFree
      ? (isEn ? '🆓 Emergency Free' : '🆓 应急免费')
      : (isEn ? ('🪙 ' + hireCost + 'G') : ('🪙 招募费 ' + hireCost + 'G'));

    const top = ranked.bestItem;
    const topText = top
      ? (isEn
        ? ('⭐ Top Pick: ' + esc(top.enName) + ' · ' + esc(top.reasonsEn.slice(0, 3).join(' / ')))
        : ('⭐ 推荐招募：' + esc(top.zhName) + ' · ' + esc(top.reasonsZh.slice(0, 3).join(' / '))))
      : '';

    const filters = [
      { id: 'all', label: isEn ? ('All (' + ranked.total + ')') : ('全部 (' + ranked.total + ')') },
      { id: 'unowned', label: isEn ? ('✨ New (' + ranked.unownedCount + ')') : ('✨ 未拥有 (' + ranked.unownedCount + ')') },
      { id: 'gap', label: isEn ? ('🎯 Synergy (' + ranked.gapFillCount + ')') : ('🎯 补缺口 (' + ranked.gapFillCount + ')') }
    ];

    bar.innerHTML =
      '<div class="dd-coach-adv-summary">' +
        '<span class="dd-coach-adv-pill">' +
          (isEn ? ('Roster ' + ranked.profile.uniqueOwnedCount + '/' + totalPool) : ('图鉴收集 ' + ranked.profile.uniqueOwnedCount + '/' + totalPool)) +
        '</span>' +
        '<span class="dd-coach-adv-pill">' + costText + '</span>' +
        (topText ? '<span class="dd-coach-adv-pill is-top">' + topText + '</span>' : '') +
      '</div>' +
      '<div class="dd-coach-adv-filters" role="group" aria-label="' + (isEn ? 'Recruit filter' : '招募筛选') + '">' +
        filters.map(function (f) {
          const on = activeFilter === f.id;
          return '<button type="button" class="dd-coach-filter-btn' + (on ? ' is-active' : '') + '" data-coach-filter="' + f.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + f.label + '</button>';
        }).join('') +
      '</div>';

    bar.querySelectorAll('[data-coach-filter]').forEach(function (btn) {
      btn.onclick = function () {
        try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.65 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        activeFilter = btn.dataset.coachFilter || 'all';
        bar.querySelectorAll('[data-coach-filter]').forEach(function (b) {
          const isAct = b.dataset.coachFilter === activeFilter;
          b.classList.toggle('is-active', isAct);
          b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
        });
        applyFilterToGrid(gridEl, ranked);
      };
    });

    const cards = gridEl.querySelectorAll('.story-card');
    cards.forEach(function (card, idx) {
      const ev = ranked.items[idx];
      if (!ev) return;
      card.dataset.coachUnowned = ev.isUnowned ? '1' : '0';
      card.dataset.coachGap = ev.fillsGap ? '1' : '0';
      const isTop = idx === ranked.bestIdx;
      card.classList.toggle('is-coach-top-pick', isTop);

      const oldStrip = card.querySelector('.dd-coach-fit-strip');
      if (oldStrip) oldStrip.remove();

      const em = ELEM_META[ev.info.elem] || ELEM_META.phys;
      const chips = [];
      if (isTop) {
        chips.push('<span class="dd-coach-chip is-top-badge">' + (isEn ? '⭐ Top Pick' : '⭐ 推荐') + '</span>');
      }
      if (ev.isUnowned) {
        chips.push('<span class="dd-coach-chip is-new">' + (isEn ? '✨ New' : '✨ 未拥有') + '</span>');
      } else {
        chips.push('<span class="dd-coach-chip is-owned">' + (isEn ? ('Owned ×' + ev.ownedCount) : ('已有 ×' + ev.ownedCount)) + '</span>');
      }
      chips.push('<span class="dd-coach-chip">' + (isEn ? ev.info.roleEn : ev.info.roleZh) + ' · ' + (isEn ? ev.info.rankLabelEn : ev.info.rankLabelZh) + '</span>');
      chips.push('<span class="dd-coach-chip">' + em.icon + (isEn ? em.en : em.zh) + '</span>');
      if (ev.newReactionCount > 0) {
        chips.push('<span class="dd-coach-chip is-syn">⚡ +' + ev.newReactionCount + (isEn ? ' Rx' : '反应') + '</span>');
      }
      const gapTags = isEn ? ev.gapTagsEn : ev.gapTagsZh;
      for (let g = 0; g < gapTags.length; g++) {
        chips.push('<span class="dd-coach-chip is-gap">🎯 ' + esc(gapTags[g]) + '</span>');
      }

      const strip = document.createElement('div');
      strip.className = 'dd-coach-fit-strip';
      strip.innerHTML = chips.join('');

      const hireBtn = card.querySelector('[data-hire-idx]');
      if (hireBtn && hireBtn.parentNode === card) {
        card.insertBefore(strip, hireBtn);
      } else {
        card.appendChild(strip);
      }
    });

    applyFilterToGrid(gridEl, ranked);
    return ranked;
  }

  function resetFilter() {
    activeFilter = 'all';
  }

  const api = {
    getHeroElements,
    inferHeroRoleAndRanks,
    countNewReactions,
    computeSquadGapProfile,
    evaluateCoachCandidate,
    rankStagecoachCandidates,
    enhanceStagecoach,
    resetFilter
  };

  root.DDStagecoachRecruitAdvisor = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_stairs_and_peddler_advisor.js === */
/* Overload Chibi-Dungeon — M5_R71 Abyss Stairs Risk Advisor & Peddler Stock Bar
 * Pure-data descent readiness assessment (Safe / Caution / Extract) + 1-tap stair ration heal + peddler live inventory shortage bar.
 */
(function (root) {
  'use strict';

  const STYLE_ID = 'dd-m5-r71-stairs-peddler-style';

  const PEDDLER_KEYS = [
    { id: 'torch', icon: '🔥', zh: '火把', en: 'Torch', lowAt: 3 },
    { id: 'food', icon: '🍖', zh: '食物', en: 'Food', lowAt: 4 },
    { id: 'shovel', icon: '⛏️', zh: '铁铲', en: 'Shovel', lowAt: 1 },
    { id: 'key', icon: '🗝️', zh: '钥匙', en: 'Key', lowAt: 1 },
    { id: 'firewood', icon: '🪵', zh: '柴火', en: 'Wood', lowAt: 1 }
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
      .dd-stairs-advisor {
        margin: 8px 0 10px;
        padding: 9px 11px;
        border-radius: 10px;
        background: rgba(18, 15, 30, 0.9);
        border: 1px solid rgba(255, 214, 112, 0.34);
        text-align: left;
        box-sizing: border-box;
      }
      .dd-stairs-advisor.is-safe { border-color: rgba(74, 222, 128, 0.52); }
      .dd-stairs-advisor.is-caution { border-color: rgba(251, 191, 36, 0.62); }
      .dd-stairs-advisor.is-extract { border-color: rgba(248, 113, 113, 0.72); }
      .dd-stairs-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 6px;
      }
      .dd-stairs-verdict {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 800;
      }
      .dd-stairs-advisor.is-safe .dd-stairs-verdict {
        background: rgba(74, 222, 128, 0.18);
        color: #a7f3c0;
      }
      .dd-stairs-advisor.is-caution .dd-stairs-verdict {
        background: rgba(251, 191, 36, 0.2);
        color: #fde68a;
      }
      .dd-stairs-advisor.is-extract .dd-stairs-verdict {
        background: rgba(248, 113, 113, 0.22);
        color: #fecaca;
      }
      .dd-stairs-metrics {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        margin-bottom: 6px;
      }
      .dd-stairs-chip {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 7px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 700;
        background: rgba(255, 255, 255, 0.08);
        color: #ece1cb;
      }
      .dd-stairs-chip.is-warn {
        background: rgba(248, 113, 113, 0.2);
        color: #fecaca;
      }
      .dd-stairs-chip.is-bonus {
        background: rgba(56, 189, 248, 0.16);
        color: #bae6fd;
      }
      .dd-stairs-quick-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        margin-top: 6px;
      }
      .dd-stairs-quick-btn {
        min-height: 44px;
        padding: 6px 12px;
        border-radius: 8px;
        border: 1px solid rgba(74, 222, 128, 0.55);
        background: rgba(22, 78, 52, 0.72);
        color: #d1fae5;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }
      .dd-peddler-stock {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 5px;
        margin: 6px 0 10px;
        padding: 7px 9px;
        border-radius: 9px;
        background: rgba(18, 15, 30, 0.85);
        border: 1px solid rgba(255, 214, 112, 0.28);
      }
      .dd-peddler-chip {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 7px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 700;
        background: rgba(255, 255, 255, 0.08);
        color: #eadfc8;
      }
      .dd-peddler-chip.is-low {
        background: rgba(251, 146, 60, 0.22);
        border: 1px solid rgba(251, 146, 60, 0.58);
        color: #fed7aa;
      }
      .q-btn.dd-peddler-need {
        box-shadow: 0 0 0 1.5px rgba(251, 191, 36, 0.75);
      }
      .q-btn.dd-stairs-rec-btn {
        box-shadow: 0 0 0 2px rgba(255, 224, 128, 0.85);
      }
    `;
    document.head.appendChild(st);
  }

  function resolveMaxHp(hero, getHeroMaxHp) {
    if (typeof getHeroMaxHp === 'function') {
      const v = Number(getHeroMaxHp(hero));
      if (v > 0) return v;
    }
    return Math.max(1, Number((hero && hero.maxHp) || (hero && hero.stats && hero.stats.maxHp) || 30));
  }

  function assessDescentReadiness(G, exp, getHeroMaxHp) {
    const roster = Array.isArray(G && G.roster) ? G.roster : [];
    const partyUids = Array.isArray(G && G.partyUids) ? G.partyUids : [];
    const party = partyUids
      .map(function (uid) { return roster.find(function (h) { return h && h.uid === uid; }); })
      .filter(Boolean);

    let sumHpPct = 0;
    let minHpPct = 100;
    let lowHpHero = null;
    let maxStress = 0;
    let highStressHero = null;
    let afflictedCount = 0;
    let injuredCount = 0;

    for (let i = 0; i < party.length; i++) {
      const h = party[i];
      const maxHp = resolveMaxHp(h, getHeroMaxHp);
      const hp = Math.max(0, Number(h.hp != null ? h.hp : maxHp));
      const pct = Math.round((hp / maxHp) * 100);
      sumHpPct += pct;
      if (pct < minHpPct) {
        minHpPct = pct;
        lowHpHero = h;
      }
      const st = Math.max(0, Math.round(Number(h.stress || 0)));
      if (st > maxStress) {
        maxStress = st;
        highStressHero = h;
      }
      if (h.resolveState && h.resolveState.type === 'affliction') afflictedCount++;
      if (h.injured) injuredCount++;
    }

    const avgHpPct = party.length ? Math.round(sumHpPct / party.length) : 100;
    const sup = (exp && exp.supplies) || {};
    const food = Number(sup.food || 0);
    const torch = Math.round(Number((exp && exp.torch) || 0));
    const lootSummary = {
      gold: Number((exp && (exp.pendingGold != null ? exp.pendingGold : exp.lootGold)) || 0),
      ore: Number((exp && (exp.pendingOre != null ? exp.pendingOre : exp.lootOre)) || 0),
      heirlooms: Number((exp && (exp.pendingHeirlooms != null ? exp.pendingHeirlooms : exp.lootHeirlooms)) || 0),
      items: Array.isArray(exp && exp.pendingItems)
        ? exp.pendingItems.length
        : (Array.isArray(exp && exp.lootItems) ? exp.lootItems.length : 0)
    };

    let verdict = 'safe';
    const reasonsZh = [];
    const reasonsEn = [];

    if (minHpPct < 45 || maxStress >= 80 || afflictedCount > 0 || injuredCount > 0) {
      verdict = 'extract';
      if (minHpPct < 45 && lowHpHero) {
        reasonsZh.push((lowHpHero.zh_name || '队员') + ' 血量仅 ' + minHpPct + '%');
        reasonsEn.push((lowHpHero.en_name || lowHpHero.zh_name || 'Hero') + ' at ' + minHpPct + '% HP');
      }
      if (maxStress >= 80 && highStressHero) {
        reasonsZh.push((highStressHero.zh_name || '队员') + ' 压力 ' + maxStress);
        reasonsEn.push((highStressHero.en_name || highStressHero.zh_name || 'Hero') + ' Stress ' + maxStress);
      }
      if (afflictedCount > 0) {
        reasonsZh.push(afflictedCount + '人折磨');
        reasonsEn.push(afflictedCount + ' Afflicted');
      }
      if (injuredCount > 0) {
        reasonsZh.push(injuredCount + '人重伤');
        reasonsEn.push(injuredCount + ' Injured');
      }
    } else if (avgHpPct < 70 || minHpPct < 60 || maxStress >= 55) {
      verdict = 'caution';
      if (avgHpPct < 70) {
        reasonsZh.push('全队均血 ' + avgHpPct + '%');
        reasonsEn.push('Avg HP ' + avgHpPct + '%');
      }
      if (maxStress >= 55) {
        reasonsZh.push('最高压力 ' + maxStress);
        reasonsEn.push('Peak Stress ' + maxStress);
      }
    } else {
      reasonsZh.push('全队均血 ' + avgHpPct + '% · 压力可控');
      reasonsEn.push('Avg HP ' + avgHpPct + '% · Stress steady');
    }

    const canQuickEat = food > 0 && minHpPct < 85 && Boolean(lowHpHero);

    return {
      verdict,
      partyCount: party.length,
      avgHpPct,
      minHpPct,
      lowHpHero,
      maxStress,
      highStressHero,
      afflictedCount,
      injuredCount,
      torch,
      food,
      lootSummary,
      reasonsZh,
      reasonsEn,
      canQuickEat
    };
  }

  function summarizePeddlerInventory(exp) {
    const sup = (exp && exp.supplies) || {};
    const items = PEDDLER_KEYS.map(function (k) {
      const qty = Number(sup[k.id] || 0);
      return {
        id: k.id,
        icon: k.icon,
        zh: k.zh,
        en: k.en,
        qty,
        low: qty < k.lowAt
      };
    });
    return {
      items,
      lowIds: items.filter(function (x) { return x.low; }).map(function (x) { return x.id; })
    };
  }

  function enhanceStairsCard(container, G, exp, opts) {
    if (typeof document === 'undefined' || !container || !G || !exp) return null;
    injectStyles();

    const isEn = Boolean(opts && opts.isEn);
    const getHeroMaxHp = opts && opts.getHeroMaxHp;
    const assessment = assessDescentReadiness(G, exp, getHeroMaxHp);
    const card = container.querySelector('.prop-card');
    if (!card) return assessment;

    const old = card.querySelector('#ddStairsAdvisorBox');
    if (old) old.remove();

    const verdictLabel = assessment.verdict === 'safe'
      ? (isEn ? '🟢 Safe to Descend' : '🟢 续航充沛 · 推荐贪层')
      : (assessment.verdict === 'caution'
        ? (isEn ? '🟡 Caution — Prep First' : '🟡 状态偏紧 · 建议先补给/换装')
        : (isEn ? '🔴 High Risk — Safe Extract Advised' : '🔴 风险偏高 · 强烈建议安全撤离'));

    const nextTorch = Math.min(100, assessment.torch + 25);
    const lootAtStake = assessment.lootSummary.gold + 'G · ' + assessment.lootSummary.ore + '⚒️ · ' + assessment.lootSummary.heirlooms + '🏺 · ' + assessment.lootSummary.items + (isEn ? ' Gear' : '件装备');

    const box = document.createElement('div');
    box.id = 'ddStairsAdvisorBox';
    box.className = 'dd-stairs-advisor is-' + assessment.verdict;
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', isEn ? 'Stairs descent risk advisor' : '阶梯下探风险评估');
    box.innerHTML =
      '<div class="dd-stairs-head">' +
        '<span class="dd-stairs-verdict">' + verdictLabel + '</span>' +
        '<span class="dd-stairs-chip">' + esc((isEn ? assessment.reasonsEn : assessment.reasonsZh).slice(0, 2).join(' · ')) + '</span>' +
      '</div>' +
      '<div class="dd-stairs-metrics">' +
        '<span class="dd-stairs-chip' + (assessment.minHpPct < 55 ? ' is-warn' : '') + '">❤️ ' + (isEn ? 'Avg ' : '均血 ') + assessment.avgHpPct + '% (' + (isEn ? 'Min ' : '最低 ') + assessment.minHpPct + '%)</span>' +
        '<span class="dd-stairs-chip' + (assessment.maxStress >= 65 ? ' is-warn' : '') + '">🕯️ ' + (isEn ? 'Max Stress ' : '最高压力 ') + assessment.maxStress + '</span>' +
        '<span class="dd-stairs-chip is-bonus">📦 ' + (isEn ? 'Descent Bonus: ' : '下层补给箱：') + '+4🍖 +3🔥 +2⛏️ (🔥→' + nextTorch + ')</span>' +
        '<span class="dd-stairs-chip">💰 ' + (isEn ? 'At Stake: ' : '撤离保底：') + lootAtStake + '</span>' +
      '</div>' +
      (assessment.canQuickEat && typeof (opts && opts.onQuickEat) === 'function'
        ? '<div class="dd-stairs-quick-row"><button type="button" class="dd-stairs-quick-btn" id="btnStairsQuickEat" aria-label="' +
          esc(isEn ? ('Quick feed ' + (assessment.lowHpHero.en_name || assessment.lowHpHero.zh_name)) : ('阶梯补粮回血：' + assessment.lowHpHero.zh_name)) + '">🍖 ' +
            (isEn
              ? ('Quick Feed ' + esc(assessment.lowHpHero.en_name || assessment.lowHpHero.zh_name) + ' (-1 Food)')
              : ('阶梯补粮回血：' + esc(assessment.lowHpHero.zh_name) + '（消耗1🍖，余' + assessment.food + '）')) +
          '</button></div>'
        : '');

    const actions = card.querySelector('.prop-actions');
    if (actions && actions.parentNode === card) {
      card.insertBefore(box, actions);
    } else {
      card.appendChild(box);
    }

    const descendBtn = card.querySelector('#btnDescendFloor');
    const extractBtn = card.querySelector('#btnSafeExtract');
    if (descendBtn) descendBtn.classList.toggle('dd-stairs-rec-btn', assessment.verdict === 'safe');
    if (extractBtn) extractBtn.classList.toggle('dd-stairs-rec-btn', assessment.verdict === 'extract');

    const eatBtn = box.querySelector('#btnStairsQuickEat');
    if (eatBtn && typeof (opts && opts.onQuickEat) === 'function') {
      eatBtn.onclick = function () {
        try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('heal', { gainScale: 0.8 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        opts.onQuickEat(assessment.lowHpHero);
      };
    }

    return assessment;
  }

  function enhancePeddlerCard(container, G, exp, opts) {
    if (typeof document === 'undefined' || !container || !exp) return null;
    injectStyles();

    const isEn = Boolean(opts && opts.isEn);
    const inv = summarizePeddlerInventory(exp);
    const card = container.querySelector('.prop-card');
    if (!card) return inv;

    const old = card.querySelector('#ddPeddlerStockBar');
    if (old) old.remove();

    const bar = document.createElement('div');
    bar.id = 'ddPeddlerStockBar';
    bar.className = 'dd-peddler-stock';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', isEn ? 'Peddler supply stock summary' : '地牢行商补给库存概览');
    bar.innerHTML = inv.items.map(function (it) {
      return '<span class="dd-peddler-chip' + (it.low ? ' is-low' : '') + '" data-peddler-stock="' + it.id + '">' +
        it.icon + (isEn ? it.en : it.zh) + ' ×' + it.qty + (it.low ? (isEn ? ' (Low)' : ' 偏少') : '') +
      '</span>';
    }).join('');

    const actions = card.querySelector('.prop-actions');
    if (actions && actions.parentNode === card) {
      card.insertBefore(bar, actions);
    } else {
      card.appendChild(bar);
    }

    card.querySelectorAll('[data-buy]').forEach(function (btn) {
      const k = String(btn.dataset.buy || '').split(':')[0];
      btn.classList.toggle('dd-peddler-need', !btn.disabled && inv.lowIds.includes(k));
    });

    return inv;
  }

  const api = {
    assessDescentReadiness,
    summarizePeddlerInventory,
    enhanceStairsCard,
    enhancePeddlerCard
  };

  root.DDStairsAndPeddlerAdvisor = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_corridor_hazard_intel.js === */
/* Overload Chibi-Dungeon — M5_R72 Corridor Hazard & Track Intel
 * Pure-data consequence previews for Collapsed Rubble (obstacle), Floor Trap (trap), and Corridor Track progress pill.
 */
(function (root) {
  'use strict';

  const STYLE_ID = 'dd-m5-r72-corridor-hazard-style';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
      .dd-hazard-intel {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 5px;
        margin: 6px 0 10px;
        padding: 8px 10px;
        border-radius: 9px;
        background: rgba(18, 15, 30, 0.88);
        border: 1px solid rgba(255, 214, 112, 0.3);
        box-sizing: border-box;
      }
      .dd-hazard-chip {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 7px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 700;
        background: rgba(255, 255, 255, 0.08);
        color: #ede2cc;
      }
      .dd-hazard-chip.is-ok {
        background: rgba(74, 222, 128, 0.18);
        border: 1px solid rgba(74, 222, 128, 0.45);
        color: #a7f3c0;
      }
      .dd-hazard-chip.is-warn {
        background: rgba(251, 146, 60, 0.2);
        border: 1px solid rgba(251, 146, 60, 0.5);
        color: #fed7aa;
      }
      .dd-hazard-chip.is-danger {
        background: rgba(248, 113, 113, 0.22);
        border: 1px solid rgba(248, 113, 113, 0.58);
        color: #fecaca;
      }
      .q-btn.dd-hazard-rec {
        box-shadow: 0 0 0 2px rgba(255, 224, 128, 0.85);
      }
      .dd-corridor-progress-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-left: 6px;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        background: rgba(35, 26, 21, 0.12);
        border: 1px solid rgba(90, 66, 49, 0.48);
        color: #231a15;
        white-space: nowrap;
      }
    `;
    document.head.appendChild(st);
  }

  function resolveMaxHp(hero, getHeroMaxHp) {
    if (typeof getHeroMaxHp === 'function') {
      const v = Number(getHeroMaxHp(hero));
      if (v > 0) return v;
    }
    return Math.max(1, Number((hero && hero.maxHp) || (hero && hero.stats && hero.stats.maxHp) || 30));
  }

  function analyzeObstacleImpact(G, exp, getHeroMaxHp) {
    const shovels = Number((exp && exp.supplies && exp.supplies.shovel) || 0);
    const roster = Array.isArray(G && G.roster) ? G.roster : [];
    const partyUids = Array.isArray(G && G.partyUids) ? G.partyUids : [];
    const party = partyUids
      .map(function (uid) { return roster.find(function (h) { return h && h.uid === uid; }); })
      .filter(Boolean);

    let totalHpLoss = 0;
    let maxHeroLoss = 0;
    const atRiskHeroes = [];
    const atRiskHeroesEn = [];

    for (let i = 0; i < party.length; i++) {
      const h = party[i];
      const maxHp = resolveMaxHp(h, getHeroMaxHp);
      const hp = Math.max(1, Number(h.hp != null ? h.hp : maxHp));
      const loss = Math.round(maxHp * 0.12);
      const afterHp = Math.max(1, hp - loss);
      const afterPct = Math.round((afterHp / maxHp) * 100);
      const afterStress = Math.round(Number(h.stress || 0)) + 10;
      totalHpLoss += loss;
      if (loss > maxHeroLoss) maxHeroLoss = loss;
      if (afterPct < 35 || afterStress >= 80) {
        atRiskHeroes.push(h.zh_name || h.en_name || 'Hero');
        atRiskHeroesEn.push(h.en_name || h.name || h.zh_name || 'Hero');
      }
    }

    return {
      shovels,
      recommendShovel: shovels > 0,
      totalHpLoss,
      maxHeroLoss,
      stressGain: 10,
      atRiskHeroes,
      atRiskHeroesEn
    };
  }

  function analyzeTrapOdds(G, getHeroMaxHp) {
    const roster = Array.isArray(G && G.roster) ? G.roster : [];
    const frontUid = Array.isArray(G && G.partyUids) ? G.partyUids[0] : null;
    const front = roster.find(function (h) { return h && h.uid === frontUid; }) || null;
    const frontMaxHp = resolveMaxHp(front, getHeroMaxHp);
    const frontHp = Math.max(1, Number((front && front.hp != null) ? front.hp : frontMaxHp));
    const frontHpLoss = Math.round(frontMaxHp * 0.15);
    const frontStress = Math.round(Number((front && front.stress) || 0));
    const afterPct = Math.round((Math.max(1, frontHp - frontHpLoss) / frontMaxHp) * 100);
    const dangerFlag = afterPct < 40 || (frontStress + 12) >= 80;

    return {
      frontHeroName: (front && front.zh_name) || '1号位',
      frontHeroNameEn: (front && (front.en_name || front.zh_name)) || 'Rank 1',
      frontHp,
      frontMaxHp,
      frontHpLoss,
      frontStress,
      successPct: 70,
      failPct: 30,
      stressReward: 10,
      stressPenalty: 12,
      diseasePct: 30,
      dangerFlag
    };
  }

  function summarizeCorridorProgress(map, roomLabelFn) {
    if (!map || map.inRoom) {
      return { inRoom: true, stepsRemaining: 0, totalTiles: 0, scoutedHazards: 0, destLabel: '', destIcon: '' };
    }
    const corr = (Array.isArray(map.corridors) ? map.corridors : []).find(function (c) { return c && c.id === map.corridorId; });
    const tiles = (corr && Array.isArray(corr.tiles)) ? corr.tiles : [];
    const totalTiles = tiles.length;
    const dir = map.dir === -1 ? -1 : 1;
    const tileIdx = Number(map.tileIdx || 0);
    const stepsRemaining = dir === 1 ? Math.max(0, totalTiles - tileIdx) : Math.max(0, tileIdx + 1);

    let scoutedHazards = 0;
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      if (!t || t.resolved) continue;
      const ahead = dir === 1 ? (t.idx > tileIdx) : (t.idx < tileIdx);
      if (ahead && t.scouted && (t.type === 'battle' || t.type === 'trap' || t.type === 'obstacle')) {
        scoutedHazards++;
      }
    }

    const destRoom = Array.isArray(map.rooms) ? map.rooms[map.destRoomId] : null;
    const destIcon = (destRoom && destRoom.icon) || '🚪';
    const destLabel = destRoom
      ? (typeof roomLabelFn === 'function' ? roomLabelFn(destRoom) : (destRoom.type || 'Room'))
      : '';

    return {
      inRoom: false,
      stepsRemaining,
      totalTiles,
      scoutedHazards,
      destLabel,
      destIcon
    };
  }

  function enhanceObstacleCard(container, G, exp, opts) {
    if (typeof document === 'undefined' || !container || !G || !exp) return null;
    injectStyles();
    const isEn = (opts && typeof opts.isEn === 'boolean') ? opts.isEn : Boolean((G && G.lang === 'en') || root.__DD_LANG__ === 'en');
    const info = analyzeObstacleImpact(G, exp, opts && opts.getHeroMaxHp);
    const card = container.querySelector('.prop-card');
    if (!card) return info;

    const old = card.querySelector('#ddObstacleIntelStrip');
    if (old) old.remove();

    const strip = document.createElement('div');
    strip.id = 'ddObstacleIntelStrip';
    strip.className = 'dd-hazard-intel';
    strip.setAttribute('role', 'status');
    strip.setAttribute('aria-live', 'polite');
    strip.setAttribute('aria-label', isEn ? 'Obstacle shovel and hand-dig impact intel' : '路障铁铲与徒手清理代价情报');
    const chips = [];
    if (info.recommendShovel) {
      chips.push('<span class="dd-hazard-chip is-ok">⛏️ ' + (isEn ? ('Shovels: ' + info.shovels + ' (Zero Loss)') : ('铁铲库存 ×' + info.shovels + ' · 零伤清理')) + '</span>');
    } else {
      chips.push('<span class="dd-hazard-chip is-danger">⛏️ ' + (isEn ? 'No Shovels Left' : '无铁铲库存') + '</span>');
    }
    chips.push('<span class="dd-hazard-chip is-warn">🖐️ ' + (isEn ? ('Hand Dig: -12% HP (~' + info.totalHpLoss + ') & +10 Stress') : ('徒手代价：全队 -12% 生命（共约-' + info.totalHpLoss + ') · 压力 +10')) + '</span>');
    if (info.atRiskHeroes.length > 0) {
      const riskEn = (Array.isArray(info.atRiskHeroesEn) && info.atRiskHeroesEn.length) ? info.atRiskHeroesEn : info.atRiskHeroes;
      chips.push('<span class="dd-hazard-chip is-danger">' + (isEn ? ('At Risk: ' + esc(riskEn.join(', '))) : ('高危预警：' + esc(info.atRiskHeroes.join('、')))) + '</span>');
    }
    strip.innerHTML = chips.join('');

    const actions = card.querySelector('.prop-actions');
    if (actions && actions.parentNode === card) card.insertBefore(strip, actions);
    else card.appendChild(strip);

    const sb = card.querySelector('#btnUseShovel');
    if (sb) sb.classList.toggle('dd-hazard-rec', info.recommendShovel);
    return info;
  }

  function enhanceTrapCard(container, G, opts) {
    if (typeof document === 'undefined' || !container || !G) return null;
    injectStyles();
    const isEn = (opts && typeof opts.isEn === 'boolean') ? opts.isEn : Boolean((G && G.lang === 'en') || root.__DD_LANG__ === 'en');
    const info = analyzeTrapOdds(G, opts && opts.getHeroMaxHp);
    const card = container.querySelector('.prop-card');
    if (!card) return info;

    const old = card.querySelector('#ddTrapIntelStrip');
    if (old) old.remove();

    const strip = document.createElement('div');
    strip.id = 'ddTrapIntelStrip';
    strip.className = 'dd-hazard-intel';
    strip.setAttribute('role', 'status');
    strip.setAttribute('aria-live', 'polite');
    strip.setAttribute('aria-label', isEn ? 'Trap disarm odds and failure impact intel' : '陷阱拆除概率与失手代价情报');
    const heroNm = esc(isEn ? info.frontHeroNameEn : info.frontHeroName);
    strip.innerHTML =
      '<span class="dd-hazard-chip is-ok">' + (isEn ? '70% Disarm: Party -10 Stress' : '70% 拆除：全队压力 -10') + '</span>' +
      '<span class="dd-hazard-chip ' + (info.dangerFlag ? 'is-danger' : 'is-warn') + '">' +
        (isEn
          ? ('30% Fail: ' + heroNm + ' -' + info.frontHpLoss + ' HP · +12 Stress · 30% Disease')
          : ('30% 失手：' + heroNm + ' -' + info.frontHpLoss + ' HP · 压力 +12 · 30% 染病')) +
      '</span>';

    const actions = card.querySelector('.prop-actions');
    if (actions && actions.parentNode === card) card.insertBefore(strip, actions);
    else card.appendChild(strip);
    return info;
  }

  function enhanceCorridorTrackBar(barEl, map, opts) {
    if (typeof document === 'undefined' || !barEl || !map || map.inRoom) return null;
    injectStyles();
    const isEn = (opts && typeof opts.isEn === 'boolean') ? opts.isEn : Boolean(root.__DD_LANG__ === 'en');
    const info = summarizeCorridorProgress(map, opts && opts.roomLabelFn);
    if (info.inRoom) return info;

    const old = barEl.querySelector('#ddCorridorProgressPill');
    if (old) old.remove();

    const pill = document.createElement('span');
    pill.id = 'ddCorridorProgressPill';
    pill.className = 'dd-corridor-progress-pill';
    pill.setAttribute('role', 'status');
    pill.setAttribute('aria-live', 'polite');
    pill.setAttribute('aria-label', isEn ? 'Corridor steps remaining to next room' : '走廊距下个房间剩余步数');
    const _torchVal = (root.G && root.G.exp && typeof root.G.exp.torch === 'number') ? root.G.exp.torch : 100;
    const _tTier = _torchVal > 75 ? (isEn ? 'Radiant' : '炽耀')
      : (_torchVal > 50 ? (isEn ? 'Dim' : '微光')
      : (_torchVal > 25 ? (isEn ? 'Shadowy' : '幽暗') : (isEn ? 'Blackout' : '漆黑')));
    const _ambPct = _torchVal > 75 ? 5 : (_torchVal > 50 ? 15 : (_torchVal > 25 ? 25 : 40));
    pill.textContent = isEn
      ? ('' + _tTier + ' · Ambush ' + _ambPct + '% → ' + info.destIcon + info.stepsRemaining + 's')
      : ('' + _tTier + ' · 奇袭 ' + _ambPct + '% → ' + info.destIcon + info.stepsRemaining + '步');
    barEl.appendChild(pill);
    return info;
  }

  const api = {
    analyzeObstacleImpact,
    analyzeTrapOdds,
    summarizeCorridorProgress,
    enhanceObstacleCard,
    enhanceTrapCard,
    enhanceCorridorTrackBar
  };

  root.DDCorridorHazardIntel = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_victory_mvp_summary.js === */
/* M5_R77: Victory Battle Telemetry & MVP Summary Card (Standalone Additive UI Module) */
(function (global) {
  'use strict';
  if (global.__DD_VICTORY_MVP_SUMMARY_V1__) return;
  global.__DD_VICTORY_MVP_SUMMARY_V1__ = true;

  var stats = {
    hits: 0,
    crits: 0,
    kills: 0,
    heals: 0,
    deathsDoor: 0,
    virtues: 0,
    afflictions: 0,
    breaks: 0,
    setProcs: 0,
    actorHits: Object.create(null)
  };
  var lastAttackerName = '';

  function resetStats() {
    stats.hits = 0;
    stats.crits = 0;
    stats.kills = 0;
    stats.heals = 0;
    stats.deathsDoor = 0;
    stats.virtues = 0;
    stats.afflictions = 0;
    stats.breaks = 0;
    stats.setProcs = 0;
    stats.actorHits = Object.create(null);
    lastAttackerName = '';
  }

  function isEn() {
    try {
      if (typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global.DDI18n && typeof global.DDI18n.getLang === 'function') return /^en/i.test(String(global.DDI18n.getLang() || ''));
      if (global.G && global.G.lang) return String(global.G.lang).toLowerCase().indexOf('en') === 0;
      if (typeof global.DD_LANG === 'string') return /^en/i.test(global.DD_LANG);
      if (typeof global.__DD_LANG === 'string') return /^en/i.test(global.__DD_LANG);
      if (typeof document !== 'undefined') {
        var dl = document.documentElement && document.documentElement.lang;
        if (dl) return /^en/i.test(dl);
        var langBtn = document.getElementById('btnLangHamlet') || document.getElementById('btnLangStage');
        if (langBtn && /中文/.test(langBtn.textContent || '')) return true;
      }
      if (global.localStorage) {
        var saved = global.localStorage.getItem('dd_lang') || global.localStorage.getItem('overload_dd_lang_v1');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function resolveUnitName(el) {
    if (!el || typeof el.querySelector !== 'function') return '';
    var nmEl = el.querySelector('.unit-name, .u-name, .hero-name');
    return nmEl ? (nmEl.textContent || '').trim() : '';
  }

  function bindEventBus() {
    if (!global.DDEvents || typeof global.DDEvents.on !== 'function') return;
    global.DDEvents.on('combat:clash:start', function (ev) {
      if (ev && ev.attackerEl) {
        var nm = resolveUnitName(ev.attackerEl);
        if (nm) lastAttackerName = nm;
      }
    });
    global.DDEvents.on('combat:hit', function (ev) {
      stats.hits++;
      if (ev && ev.isCrit) stats.crits++;
      if (lastAttackerName) {
        stats.actorHits[lastAttackerName] = (stats.actorHits[lastAttackerName] || 0) + (ev && ev.isCrit ? 2 : 1);
      }
    });
    global.DDEvents.on('combat:kill', function () {
      stats.kills++;
      if (lastAttackerName) {
        stats.actorHits[lastAttackerName] = (stats.actorHits[lastAttackerName] || 0) + 3;
      }
    });
    global.DDEvents.on('combat:heal', function () {
      stats.heals++;
    });
    global.DDEvents.on('combat:deaths_door', function () {
      stats.deathsDoor++;
    });
    global.DDEvents.on('combat:resolve', function (ev) {
      if (ev && ev.isVirtue) stats.virtues++;
      else stats.afflictions++;
    });
    global.DDEvents.on('combat:enemy_break', function () {
      stats.breaks++;
      if (lastAttackerName) {
        stats.actorHits[lastAttackerName] = (stats.actorHits[lastAttackerName] || 0) + 3;
      }
    });
    global.DDEvents.on('combat:set_proc', function () {
      stats.setProcs++;
    });
    global.DDEvents.on('combat:walk', function () {
      // Reset telemetry cleanly when transitioning to next corridor room
      if (stats.hits > 0 || stats.kills > 0) resetStats();
    });
  }

  function computeSummary(customStats) {
    var s = customStats || stats;
    var actorMap = s.actorHits || {};
    var mvpName = '';
    var mvpScore = 0;
    var keys = Object.keys(actorMap);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (actorMap[k] > mvpScore) {
        mvpScore = actorMap[k];
        mvpName = k;
      }
    }
    if (!mvpName && typeof document !== 'undefined') {
      var firstAlive = document.querySelector('#heroFormation .dd-unit:not(.dead):not(.is-dead)');
      mvpName = resolveUnitName(firstAlive);
    }
    var grade = 'A';
    if ((s.deathsDoor || 0) === 0 && (s.afflictions || 0) === 0 && ((s.crits || 0) >= 2 || (s.kills || 0) >= 2 || (s.breaks || 0) >= 1)) {
      grade = 'S';
    } else if ((s.deathsDoor || 0) >= 2 || (s.afflictions || 0) >= 2) {
      grade = 'B';
    }
    return {
      grade: grade,
      mvpName: mvpName || (isEn() ? 'Vanguard Squad' : '先锋小队'),
      hits: s.hits || 0,
      crits: s.crits || 0,
      kills: s.kills || 0,
      heals: s.heals || 0,
      deathsDoor: s.deathsDoor || 0,
      breaks: s.breaks || 0,
      setProcs: s.setProcs || 0
    };
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R77VictoryMvpStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddM5R77VictoryMvpStyle';
    st.textContent = [
      '.dd-victory-mvp-card{margin:8px 0 6px;padding:8px 10px;border-radius:10px;background:rgba(18,14,38,0.88);border:1px solid rgba(255,209,102,0.42);text-align:left;font-size:11.5px;line-height:1.4;color:#f3eeff;box-sizing:border-box;max-width:100%;}',
      '.dd-vmvp-head{display:flex;flex-wrap:nowrap;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;}',
      '.dd-vmvp-mvp{font-weight:900;color:#fde68a;font-size:11.5px;min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dd-vmvp-grade{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;white-space:nowrap;min-width:30px;height:20px;padding:0 6px;border-radius:6px;font-weight:900;font-size:11px;line-height:1;}',
      '.dd-vmvp-grade.is-S{background:rgba(251,191,36,0.24);color:#fde68a;border:1px solid rgba(251,191,36,0.6);}',
      '.dd-vmvp-grade.is-A{background:rgba(56,189,248,0.2);color:#bae6fd;border:1px solid rgba(56,189,248,0.5);}',
      '.dd-vmvp-grade.is-B{background:rgba(167,139,250,0.2);color:#ddd6fe;border:1px solid rgba(167,139,250,0.5);}',
      '.dd-vmvp-pills{display:flex;flex-wrap:wrap;gap:4px;}',
      '.dd-vmvp-pill{display:inline-flex;align-items:center;padding:2px 6px;border-radius:6px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.14);font-size:10.5px;font-weight:700;color:#e0d8fa;white-space:nowrap;}',
      '.dd-vmvp-nudge{margin-top:6px;padding:5px 8px;border-radius:7px;background:rgba(16,185,129,0.14);border:1px solid rgba(52,211,153,0.42);color:#a7f3d0;font-size:11px;line-height:1.35;font-weight:700;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function computeNextStepNudge(saveObj, en) {
    var g = saveObj;
    if (!g && typeof global !== 'undefined' && global.localStorage) {
      try { g = JSON.parse(global.localStorage.getItem('overload_dd_rpg_save_v1') || 'null'); } catch (_) { g = null; }
    }
    if (!g || typeof g !== 'object') return '';
    var wk = Number(g.week || 1);
    var used = Math.max(0, Number(g._noviceCraftsUsed || 0));
    if (wk <= 3 && used < 3 && Number(g.forgeOre || 0) >= 5 && Number(g.gold || 0) >= 90) {
      var rem = 3 - used;
      return en
        ? ('⚒️ Next Step: ' + rem + '/3 Novice Forge Aid crafts ready at Blacksmith — gear up bare slots!')
        : ('⚒️ 回城推荐：铁匠铺尚有 ' + rem + '/3 次新手特惠锻造可用，优先补齐空槽装备！');
    }
    var roster = Array.isArray(g.roster) ? g.roster : [];
    var partyUids = Array.isArray(g.partyUids) ? g.partyUids : [];
    var highStress = roster.some(function (h) {
      return h && (!partyUids.length || partyUids.indexOf(h.uid) !== -1) && Number(h.stress || 0) >= 65;
    });
    if (highStress) {
      return en
        ? '🍺 Next Step: High-stress hero (>=65) in squad — rest at Tavern or Abbey upon return.'
        : '🍺 回城推荐：小队已有高压力英雄（≥65），凯旋后建议前往酒馆或修道院减压。';
    }
    if (Number(g.heirlooms || 0) >= 2 && Number(g.gold || 0) >= 240) {
      return en
        ? '✨ Next Step: Enough resources to forge/enhance gear at Blacksmith or unlock Sanctuary evolutions.'
        : '✨ 回城推荐：资源充裕，可前往铁匠铺锻造强化或圣殿解锁技能进阶。';
    }
    return '';
  }

  function injectVictoryCard(root, customStats) {
    if (typeof document === 'undefined') return false;
    var host = (root || document).querySelector('.dd-settlement-modal .prop-card');
    if (!host) return false;
    if (!host.querySelector('#btnCloseVictory')) return false;
    if (host.querySelector('.dd-victory-mvp-card')) return true;
    ensureStyle();
    var en = isEn();
    var sum = computeSummary(customStats);
    var card = document.createElement('div');
    card.className = 'dd-victory-mvp-card';
    card.setAttribute('role', 'region');
    card.setAttribute('aria-label', en ? 'Combat victory MVP summary' : '战斗胜利 MVP 与结算摘要');
    card.innerHTML =
      '<div class="dd-vmvp-head">' +
        '<span class="dd-vmvp-mvp">🏅 MVP · ' + sum.mvpName + '</span>' +
        '<span class="dd-vmvp-grade is-' + sum.grade + '">' + (en ? sum.grade : (sum.grade + '级')) + '</span>' +
      '</div>' +
      '<div class="dd-vmvp-pills">' +
        '<span class="dd-vmvp-pill">⚔️ ' + (en ? 'Hits ' : '命中 ') + sum.hits + '</span>' +
        '<span class="dd-vmvp-pill">💥 ' + (en ? 'Crits ' : '暴击 ') + sum.crits + '</span>' +
        '<span class="dd-vmvp-pill">☠️ ' + (en ? 'Kills ' : '击杀 ') + sum.kills + '</span>' +
        '<span class="dd-vmvp-pill">💚 ' + (en ? 'Heals ' : '治疗 ') + sum.heals + '</span>' +
        (sum.breaks > 0 ? ('<span class="dd-vmvp-pill">🛡️ ' + (en ? 'Breaks ' : '破防 ') + sum.breaks + '</span>') : '') +
        (sum.setProcs > 0 ? ('<span class="dd-vmvp-pill">✨ ' + (en ? 'Set Procs ' : '套装触发 ') + sum.setProcs + '</span>') : '') +
        (sum.deathsDoor > 0 ? ('<span class="dd-vmvp-pill">🕯️ ' + (en ? 'DD Saves ' : '死门抢救 ') + sum.deathsDoor + '</span>') : '') +
      '</div>' + (function () { var n = computeNextStepNudge(null, en); return n ? ('<div class="dd-vmvp-nudge">' + n + '</div>') : ''; })();
    var bodyWrap = host.querySelector('.prop-card-body');
    var actions = host.querySelector('.prop-actions');
    if (bodyWrap) bodyWrap.appendChild(card);
    else if (actions) host.insertBefore(card, actions);
    else host.appendChild(card);
    return true;
  }

  function boot() {
    bindEventBus();
    if (typeof document === 'undefined') return;
    ensureStyle();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }

  var api = {
    version: 'm5_r77_v1',
    getStats: function () { return Object.assign({}, stats); },
    resetStats: resetStats,
    computeSummary: computeSummary,
    computeNextStepNudge: computeNextStepNudge,
    injectVictoryCard: injectVictoryCard
  };
  global.DDVictoryMvpSummary = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_sanctuary_evo_advisor.js === */
/* M5_R80: Sanctuary Evolution Progress & Squad Unspent-Evo Advisor (Standalone Additive Module) */
(function (global) {
  'use strict';
  if (global.__DD_SANCTUARY_EVO_ADVISOR_V1__) return;
  global.__DD_SANCTUARY_EVO_ADVISOR_V1__ = true;

  function isEn() {
    try {
      if (typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global.DDI18n && typeof global.DDI18n.getLang === 'function') return /^en/i.test(String(global.DDI18n.getLang() || ''));
      if (global.G && global.G.lang) return String(global.G.lang).toLowerCase().indexOf('en') === 0;
      if (typeof global.DD_LANG === 'string') return /^en/i.test(global.DD_LANG);
      if (typeof global.__DD_LANG === 'string') return /^en/i.test(global.__DD_LANG);
      if (typeof document !== 'undefined') {
        var dl = document.documentElement && document.documentElement.lang;
        if (dl) return /^en/i.test(dl);
        var langBtn = document.getElementById('btnLangHamlet') || document.getElementById('btnLangStage');
        if (langBtn && /中文/.test(langBtn.textContent || '')) return true;
      }
      if (global.localStorage) {
        var saved = global.localStorage.getItem('dd_lang') || global.localStorage.getItem('overload_dd_lang_v1');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function hasHeroEvolution(u) {
    if (!u || typeof u !== 'object') return false;
    if (u.evoBranch) return true;
    if (u.evoBranches && typeof u.evoBranches === 'object' && Object.keys(u.evoBranches).length > 0) return true;
    if (u.skillEvolution && typeof u.skillEvolution === 'object') {
      var vals = Object.values(u.skillEvolution);
      for (var i = 0; i < vals.length; i++) {
        if (vals[i] && (typeof vals[i] === 'string' || (typeof vals[i] === 'object' && Object.keys(vals[i]).length > 0))) {
          return true;
        }
      }
    }
    return false;
  }

  function analyzeSquadEvo(saveSnap) {
    var snap = saveSnap;
    if (!snap && typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
      try { snap = global.__DD_GET_SAVE_SNAPSHOT__(); } catch (_) { snap = null; }
    }
    var pids = (snap && Array.isArray(snap.partyUids)) ? snap.partyUids : ((snap && Array.isArray(snap.party)) ? snap.party : []);
    var roster = (snap && Array.isArray(snap.roster)) ? snap.roster : [];
    var party = [];
    for (var i = 0; i < pids.length; i++) {
      var pid = pids[i];
      var found = roster.find(function (u) { return u && (u.uid === pid || u.id === pid); });
      if (found) party.push(found);
    }
    var evolved = 0;
    var pending = [];
    for (var j = 0; j < party.length; j++) {
      var h = party[j];
      if (hasHeroEvolution(h)) {
        evolved++;
      } else {
        pending.push({
          uid: h.uid || h.id,
          name: h.zh_name || h.name || h.id || ('Hero#' + (j + 1)),
          nameEn: h.en_name || h.enName || h.name || h.id || ('Hero#' + (j + 1)),
          level: Math.max(1, Number(h.level) || 1)
        });
      }
    }
    pending.sort(function (a, b) { return b.level - a.level; });
    return {
      total: party.length,
      evolved: evolved,
      pendingCount: pending.length,
      topPending: pending.length ? pending[0] : null
    };
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R80SanctuaryEvoStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddM5R80SanctuaryEvoStyle';
    st.textContent = [
      '#tabPrepHub{position:relative;}',
      '.dd-evo-tab-dot{position:absolute;top:2px;right:4px;min-width:14px;height:14px;padding:0 3px;border-radius:999px;background:linear-gradient(135deg,#f59e0b,#ef4444);color:#fff;font-size:9px;font-weight:900;line-height:14px;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,0.5);pointer-events:none;}',
      '.dd-sanctuary-evo-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin:4px 8px 6px;padding:6px 10px;border-radius:10px;background:rgba(20,14,42,0.9);border:1px solid rgba(251,191,36,0.4);font-size:11px;line-height:1.3;color:#f3eeff;box-sizing:border-box;max-width:calc(100% - 16px);}',
      '.dd-sanctuary-evo-bar.is-hidden{display:none;}',
      '.dd-se-badge{display:inline-flex;align-items:center;padding:2px 6px;border-radius:6px;font-weight:800;white-space:nowrap;}',
      '.dd-se-badge.is-prog{background:rgba(251,191,36,0.18);color:#fde68a;border:1px solid rgba(251,191,36,0.45);}',
      '.dd-se-badge.is-done{background:rgba(52,211,153,0.18);color:#a7f3d0;border:1px solid rgba(52,211,153,0.45);}',
      '.dd-se-hint{color:#ddd6fe;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1 1 140px;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function renderAdvisor(customSnap) {
    if (typeof document === 'undefined') return null;
    ensureStyle();
    var info = analyzeSquadEvo(customSnap);
    var en = isEn();

    var tab = document.getElementById('tabPrepHub');
    if (tab) {
      var dot = tab.querySelector('.dd-evo-tab-dot');
      if (info.pendingCount > 0) {
        if (!dot) {
          dot = document.createElement('span');
          dot.className = 'dd-evo-tab-dot';
          dot.setAttribute('aria-hidden', 'true');
          tab.appendChild(dot);
        }
        dot.textContent = String(info.pendingCount);
      } else if (dot) {
        dot.remove();
      }
    }

    var subnav = document.getElementById('hamletPrepSubnav');
    if (subnav && subnav.parentNode) {
      var bar = document.getElementById('ddSanctuaryEvoAdvisorBar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'ddSanctuaryEvoAdvisorBar';
        bar.className = 'dd-sanctuary-evo-bar';
        subnav.parentNode.insertBefore(bar, subnav.nextSibling);
      }
      bar.setAttribute('role', 'status');
      bar.setAttribute('aria-live', 'polite');
      bar.setAttribute('aria-label', en ? 'Squad sanctuary evolution progress advisor' : '出战小队圣殿进化进度建议');
      var hidden = subnav.classList.contains('hidden');
      bar.className = 'dd-sanctuary-evo-bar' + (hidden ? ' is-hidden' : '');
      if (!hidden) {
        var progCls = info.pendingCount === 0 && info.total > 0 ? 'is-done' : 'is-prog';
        var progTxt = en
          ? ('✨ Evo ' + info.evolved + '/' + info.total)
          : ('✨ 队伍进化 ' + info.evolved + '/' + info.total);
        var hintTxt = info.topPending
          ? (en
            ? ('Priority: ' + (info.topPending.nameEn || info.topPending.name) + ' (Lv.' + info.topPending.level + ')')
            : ('优先圣殿进化：' + info.topPending.name + '（Lv.' + info.topPending.level + '）'))
          : (en ? 'All squad heroes evolved!' : '当前小队全员已激活圣殿进化！');
        bar.innerHTML =
          '<span class="dd-se-badge ' + progCls + '">' + progTxt + '</span>' +
          '<span class="dd-se-hint">' + hintTxt + '</span>';
      }
    }
    return info;
  }

  function boot() {
    if (typeof document === 'undefined') return;
    ensureStyle();
    renderAdvisor();
    if (typeof window !== 'undefined' && window.addEventListener && !global.__ddSanctuaryEvoLangBound) {
      global.__ddSanctuaryEvoLangBound = true;
      window.addEventListener('dd:lang-changed', function () { renderAdvisor(); });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }

  var api = {
    version: 'm5_r80_v1',
    hasHeroEvolution: hasHeroEvolution,
    analyzeSquadEvo: analyzeSquadEvo,
    renderAdvisor: renderAdvisor
  };
  global.DDSanctuaryEvoAdvisor = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_gear_compare_delta.js === */
/* M5_R81: Blacksmith Selected-Hero Gear Gap & Vault Item Delta Comparator (Standalone Additive Module) */
(function (global) {
  'use strict';
  if (global.__DD_GEAR_COMPARE_DELTA_V1__) return;
  global.__DD_GEAR_COMPARE_DELTA_V1__ = true;

  var STAT_META = [
    { key: 'maxHp', zh: '生命', en: 'HP' },
    { key: 'dmgPct', zh: '伤害%', en: 'DMG%' },
    { key: 'crit', zh: '暴击', en: 'CRIT' },
    { key: 'acc', zh: '命中', en: 'ACC' },
    { key: 'dodge', zh: '闪避', en: 'DODGE' },
    { key: 'prot', zh: '护甲', en: 'PROT' },
    { key: 'spd', zh: '速度', en: 'SPD' },
    { key: 'reactDmgPct', zh: '反应%', en: 'React%' },
    { key: 'healPct', zh: '治疗%', en: 'Heal%' },
    { key: 'stressResist', zh: '抗压', en: 'StrRes' },
    { key: 'lifesteal', zh: '吸血', en: 'Leech' },
    { key: 'atk', zh: '攻', en: 'ATK' },
    { key: 'hp', zh: '血', en: 'HP' },
    { key: 'def', zh: '防', en: 'DEF' },
    { key: 'statusPotency', zh: '异常效能%', en: 'Potency%' },
    { key: 'procRate', zh: '触发概率%', en: 'Proc%' },
    { key: 'critDmg', zh: '爆伤%', en: 'CritDMG%' },
    { key: 'armorPen', zh: '破甲%', en: 'ArmorPen%' },
    { key: 'armorPierce', zh: '破甲穿透', en: 'Pierce' },
    { key: 'skillHaste', zh: '极速%', en: 'Haste%' },
    { key: 'executeBonus', zh: '斩杀%', en: 'Execute%' },
    { key: 'bonusVsMarked', zh: '标记增伤%', en: 'vsMarked%' },
    { key: 'riposteBonus', zh: '反击%', en: 'Riposte%' },
    { key: 'lowLightCrit', zh: '低亮暴击%', en: 'DarkCrit%' },
    { key: 'lowLightDmg', zh: '低亮增伤%', en: 'DarkDMG%' },
    { key: 'deathblowResist', zh: '死门抗%', en: 'DBRes%' },
    { key: 'virtueBonus', zh: '美德%', en: 'Virtue%' },
    { key: 'goldBonus', zh: '金币%', en: 'Gold%' },
    { key: 'effectDurBonus', zh: '效果回合', en: 'EffDur' },
    { key: 'effectStackBonus', zh: '效果叠层', en: 'Stacks' },
    { key: 'res_bleed', zh: '流血抗%', en: 'BleedRes%' },
    { key: 'res_blight', zh: '瘟疫抗%', en: 'BlightRes%' },
    { key: 'res_burn', zh: '灼烧抗%', en: 'BurnRes%' },
    { key: 'res_stun', zh: '眩晕抗%', en: 'StunRes%' },
    { key: 'res_debuff', zh: '减益抗%', en: 'DebuffRes%' },
    { key: 'res_move', zh: '位移抗%', en: 'MoveRes%' }
  ];

  var SLOT_ZH = {
    hat: '帽饰', weapon_l: '主手', weapon_r: '副手', clothes: '上衣', pants: '下装',
    bracer: '护腕', shoes: '战靴', acc_l: '左饰', acc_r: '右饰', acc_c: '核心圣物',
    weapon: '武器', offhand: '副手', helm: '头盔', armor: '护甲',
    gloves: '护手', boots: '战靴', ring: '戒指', amulet: '护符', trinket: '饰品', relic: '圣物'
  };
  var SLOT_EN = {
    hat: 'Hat', weapon_l: 'Left Weapon', weapon_r: 'Right Weapon', clothes: 'Armor', pants: 'Greaves',
    bracer: 'Bracer', shoes: 'Boots', acc_l: 'Left Ring', acc_r: 'Right Ring', acc_c: 'Relic',
    weapon: 'Weapon', offhand: 'Offhand', helm: 'Helm', armor: 'Armor',
    gloves: 'Gloves', boots: 'Boots', ring: 'Ring', amulet: 'Amulet', trinket: 'Trinket', relic: 'Relic'
  };

  function isEn() {
    try {
      if (typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global.DDI18n && typeof global.DDI18n.getLang === 'function') return /^en/i.test(String(global.DDI18n.getLang() || ''));
      if (global.G && global.G.lang) return String(global.G.lang).toLowerCase().indexOf('en') === 0;
      if (typeof global.DD_LANG === 'string') return /^en/i.test(global.DD_LANG);
      if (typeof global.__DD_LANG === 'string') return /^en/i.test(global.__DD_LANG);
      if (typeof document !== 'undefined') {
        var dl = document.documentElement && document.documentElement.lang;
        if (dl) return /^en/i.test(dl);
        var langBtn = document.getElementById('btnLangHamlet') || document.getElementById('btnLangStage');
        if (langBtn && /中文/.test(langBtn.textContent || '')) return true;
      }
      if (global.localStorage) {
        var saved = global.localStorage.getItem('dd_lang') || global.localStorage.getItem('overload_dd_lang_v1');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function extractStats(item) {
    var out = Object.create(null);
    if (!item || typeof item !== 'object') return out;
    var src = item.stats || item.bonuses || item;
    for (var i = 0; i < STAT_META.length; i++) {
      var k = STAT_META[i].key;
      var v = Number(src[k]);
      if (!isNaN(v) && v !== 0) out[k] = v;
    }
    return out;
  }

  function compareItems(candidate, current, en) {
    if (!candidate) return { isUpgrade: false, emptySlot: false, deltas: [] };
    if (!current) {
      return {
        isUpgrade: true,
        emptySlot: true,
        deltas: [{ key: 'slot', delta: 1, text: en ? '✨ Empty Slot Fit' : '✨ 空槽直装', cls: 'is-up' }]
      };
    }
    var a = extractStats(candidate);
    var b = extractStats(current);
    var deltas = [];
    var score = 0;
    for (var i = 0; i < STAT_META.length; i++) {
      var m = STAT_META[i];
      var d = (a[m.key] || 0) - (b[m.key] || 0);
      if (d !== 0) {
        score += d;
        deltas.push({
          key: m.key,
          delta: d,
          text: (d > 0 ? '▲ ' : '▼ ') + (en ? m.en : m.zh) + (d > 0 ? '+' : '') + d,
          cls: d > 0 ? 'is-up' : 'is-down'
        });
      }
    }
    return { isUpgrade: score > 0, emptySlot: false, deltas: deltas.slice(0, 4) };
  }

  function computeSetProgressDelta(candidate, hero, cmpSlot, eqById, setsById, en) {
    if (!candidate || !hero || !hero.equipment) return { html: '', text: '', activatesTier: 0 };
    var eqMap = hero.equipment;
    var resolveItem = function (eid) {
      if (!eid) return null;
      if (typeof eid === 'object') return eid;
      return (eqById && eqById[eid]) || (global.DD_EQUIP_BY_ID && global.DD_EQUIP_BY_ID[eid]) || null;
    };
    var resolveSetName = function (sid, fallbackIt) {
      var sObj = (setsById && setsById[sid]) || (global.DD_SET_BY_ID && global.DD_SET_BY_ID[sid]) || null;
      if (sObj) return en ? (sObj.en || sObj.nameEn || sObj.zh || sid) : (sObj.zh || sObj.name || sid);
      if (fallbackIt) return en ? (fallbackIt.infusedSetEn || fallbackIt.setEn || fallbackIt.setZh || sid) : (fallbackIt.infusedSetZh || fallbackIt.setZh || sid);
      return sid;
    };
    var candSetId = candidate.infusedSetId || candidate.setId || null;
    var curIt = cmpSlot ? resolveItem(eqMap[cmpSlot]) : null;
    var curSetId = curIt ? (curIt.infusedSetId || curIt.setId || null) : null;
    var parts = [];
    var activatesTier = 0;
    if (candSetId && candSetId !== curSetId) {
      var beforeCnt = 0;
      Object.keys(eqMap).forEach(function (sl) {
        if (sl === cmpSlot) return;
        var it = resolveItem(eqMap[sl]);
        if (it && (it.infusedSetId || it.setId) === candSetId) beforeCnt++;
      });
      var afterCnt = beforeCnt + 1;
      var sName = resolveSetName(candSetId, candidate);
      var targetTier = afterCnt <= 2 ? 2 : (afterCnt <= 4 ? 4 : 6);
      if (afterCnt === 2 || afterCnt === 4 || afterCnt === 6) {
        activatesTier = afterCnt;
        var tierTag = afterCnt === 6 ? (en ? 'ULTIMATE ACTIVE!' : '终极质变激活！') : (afterCnt === 4 ? (en ? 'CORE PROC ACTIVE!' : '核心机制激活！') : (en ? 'ACTIVE!' : '激活！'));
        parts.push({ cls: 'is-up', txt: '★ ' + sName + ' ' + beforeCnt + '/' + targetTier + ' → ' + afterCnt + '/' + targetTier + ' ' + tierTag });
      } else if (afterCnt < 6) {
        parts.push({ cls: 'is-mid', txt: '🎁 ' + sName + ' ' + beforeCnt + '/' + targetTier + ' → ' + afterCnt + '/' + targetTier });
      }
    }
    if (curSetId && curSetId !== candSetId) {
      var cBefore = 0;
      Object.keys(eqMap).forEach(function (sl) {
        var it = resolveItem(eqMap[sl]);
        if (it && (it.infusedSetId || it.setId) === curSetId) cBefore++;
      });
      var cAfter = Math.max(0, cBefore - 1);
      if (cBefore === 2 || cBefore === 4 || cBefore === 6) {
        var lostName = resolveSetName(curSetId, curIt);
        parts.push({ cls: 'is-down', txt: '▼ ' + lostName + ' ' + cBefore + '/' + cBefore + ' → ' + cAfter + '/' + cBefore });
      }
    }
    var html = parts.map(function (p) {
      var col = p.cls === 'is-up' ? '#fde047' : (p.cls === 'is-down' ? '#fda4af' : '#a5f3fc');
      return '<span style="color:' + col + ';font-weight:800;">' + p.txt + '</span>';
    }).join(' · ');
    return { html: html, text: parts.map(function (p) { return p.txt; }).join(' · '), activatesTier: activatesTier };
  }

  function compareItemsWithSet(candidate, hero, cmpSlot, eqById, setsById, forceEn) {
    var en = typeof forceEn === 'boolean' ? forceEn : isEn();
    var eqMap = (hero && hero.equipment) ? hero.equipment : {};
    var curRaw = cmpSlot ? eqMap[cmpSlot] : null;
    var curIt = (curRaw && typeof curRaw === 'object') ? curRaw : ((curRaw && eqById && eqById[curRaw]) || (curRaw && global.DD_EQUIP_BY_ID && global.DD_EQUIP_BY_ID[curRaw]) || null);
    var statRes = compareItems(candidate, curIt, en);
    var setRes = computeSetProgressDelta(candidate, hero, cmpSlot, eqById, setsById, en);
    return {
      isUpgrade: statRes.isUpgrade || setRes.activatesTier > 0,
      emptySlot: statRes.emptySlot,
      deltas: statRes.deltas,
      setDeltaHtml: setRes.html,
      setDeltaText: setRes.text,
      activatesTier: setRes.activatesTier
    };
  }


  function analyzeHeroGear(heroObj, en) {
    if (!heroObj || typeof heroObj !== 'object') {
      return { heroName: en ? 'Party Hero' : '出征英雄', filled: 0, totalSlots: 10, lowestEnhanceSlot: null, emptySlots: [] };
    }
    var eq = heroObj.equipment && typeof heroObj.equipment === 'object' ? heroObj.equipment : {};
    var keys = Object.keys(eq);
    var totalSlots = Math.max(10, keys.length || 10);
    var filled = 0;
    var emptySlots = [];
    var lowest = null;
    for (var i = 0; i < keys.length; i++) {
      var slot = keys[i];
      var it = eq[slot];
      if (it) {
        filled++;
        var elv = Math.max(0, Number(it.enhance || it.enhanceLv || 0) || 0);
        if (!lowest || elv < lowest.elv) {
          lowest = { slot: slot, label: en ? (SLOT_EN[slot] || slot) : (SLOT_ZH[slot] || slot), elv: elv };
        }
      } else {
        emptySlots.push(en ? (SLOT_EN[slot] || slot) : (SLOT_ZH[slot] || slot));
      }
    }
    return {
      heroName: en ? (heroObj.en_name || (global.DD_HERO_BY_ID && global.DD_HERO_BY_ID[heroObj.id] && global.DD_HERO_BY_ID[heroObj.id].en_name) || heroObj.name || heroObj.zh_name || heroObj.id || 'Hero') : (heroObj.zh_name || heroObj.name || heroObj.id || 'Hero'),
      filled: filled,
      totalSlots: totalSlots,
      lowestEnhanceSlot: lowest,
      emptySlots: emptySlots
    };
  }

  function getSelectedHero(customSnap) {
    var snap = customSnap;
    if (!snap && typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
      try { snap = global.__DD_GET_SAVE_SNAPSHOT__(); } catch (_) { snap = null; }
    }
    if (!snap || !Array.isArray(snap.roster) || !snap.roster.length) return null;
    var sel = (typeof document !== 'undefined') ? document.getElementById('gearHeroSelect') : null;
    var uid = sel ? sel.value : '';
    if (uid) {
      var found = snap.roster.find(function (u) { return u && (u.uid === uid || u.id === uid); });
      if (found) return found;
    }
    var pids = Array.isArray(snap.partyUids) ? snap.partyUids : [];
    if (pids.length) {
      var lead = snap.roster.find(function (u) { return u && (u.uid === pids[0] || u.id === pids[0]); });
      if (lead) return lead;
    }
    return snap.roster[0];
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R81GearDeltaStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddM5R81GearDeltaStyle';
    st.textContent = [
      '.dd-gear-delta-bar{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin:6px 0 4px;padding:5px 8px;border-radius:8px;background:rgba(16,12,32,0.88);border:1px solid rgba(56,189,248,0.34);font-size:11px;line-height:1.3;color:#e8e3ff;box-sizing:border-box;max-width:100%;}',
      '.dd-gd-pill{display:inline-flex;align-items:center;padding:2px 6px;border-radius:6px;font-weight:800;white-space:nowrap;}',
      '.dd-gd-pill.is-up{background:rgba(52,211,153,0.18);color:#a7f3d0;border:1px solid rgba(52,211,153,0.45);}',
      '.dd-gd-pill.is-down{background:rgba(248,113,113,0.18);color:#fecaca;border:1px solid rgba(248,113,113,0.45);}',
      '.dd-gd-pill.is-info{background:rgba(56,189,248,0.16);color:#bae6fd;border:1px solid rgba(56,189,248,0.38);}',
      '.dd-gd-pill.is-warn{background:rgba(251,191,36,0.18);color:#fde68a;border:1px solid rgba(251,191,36,0.45);}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function renderBlacksmithDeltaBar(customSnap) {
    if (typeof document === 'undefined') return null;
    var anchor = document.getElementById('heroActiveSets');
    if (!anchor || !anchor.parentNode) return null;
    ensureStyle();
    var en = isEn();
    var hero = getSelectedHero(customSnap);
    var info = analyzeHeroGear(hero, en);
    var bar = document.getElementById('ddGearCompareDeltaBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddGearCompareDeltaBar';
      bar.className = 'dd-gear-delta-bar';
      anchor.parentNode.insertBefore(bar, anchor.nextSibling);
    }
    bar.setAttribute('role', 'status');
    bar.setAttribute('aria-live', 'polite');
    bar.setAttribute('aria-label', en ? 'Hero gear slot summary and upgrade priority' : '英雄装备槽位与强化优先级摘要');
    var pills = [];
    var safeHeroName = info.heroName || (en ? 'Party Hero' : '出征英雄');
    pills.push({
      cls: info.filled >= 6 ? 'is-up' : 'is-info',
      txt: en
        ? ('🛡️ ' + safeHeroName + ' · Equipped ' + info.filled + '/' + info.totalSlots + ' Slots')
        : ('🛡️ ' + safeHeroName + ' · 已穿 ' + info.filled + '/' + info.totalSlots + ' 槽')
    });
    if (info.emptySlots.length > 0) {
      pills.push({
        cls: 'is-warn',
        txt: en
          ? ('Empty: ' + info.emptySlots.slice(0, 2).join('/'))
          : ('优先补槽：' + info.emptySlots.slice(0, 2).join('/'))
      });
    } else if (info.lowestEnhanceSlot) {
      pills.push({
        cls: 'is-info',
        txt: en
          ? ('Lowest: ' + info.lowestEnhanceSlot.label + ' +' + info.lowestEnhanceSlot.elv)
          : ('优先强化：' + info.lowestEnhanceSlot.label + ' +' + info.lowestEnhanceSlot.elv)
      });
    } else {
      pills.push({
        cls: 'is-warn',
        txt: en ? 'Tip: Forge starter weapon/armor first' : '建议：优先锻造武器/护甲填满基础槽位'
      });
    }
    bar.innerHTML = pills.map(function (p) {
      return '<span class="dd-gd-pill ' + p.cls + '">' + p.txt + '</span>';
    }).join('');
    return info;
  }

  function boot() {
    if (typeof document === 'undefined') return;
    ensureStyle();
    renderBlacksmithDeltaBar();
    var sel = document.getElementById('gearHeroSelect');
    if (sel && !sel.__ddGearDeltaBound) {
      sel.__ddGearDeltaBound = true;
      sel.addEventListener('change', function () { renderBlacksmithDeltaBar(); });
    }
    if (!global.__ddGearDeltaLangBound) {
      global.__ddGearDeltaLangBound = true;
      document.addEventListener('click', function (ev) {
        var t = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet, #btnLangStage, [data-sec="secBlacksmith"], [data-bs-tab]') : null;
        if (t) setTimeout(function () { renderBlacksmithDeltaBar(); }, 30);
      }, true);
      if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('dd:lang-changed', function () { renderBlacksmithDeltaBar(); });
      }
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }

  var api = {
    version: 'm5_r81_v1',
    compareItems: compareItems,
    computeSetProgressDelta: computeSetProgressDelta,
    compareItemsWithSet: compareItemsWithSet,
    analyzeHeroGear: analyzeHeroGear,
    renderBlacksmithDeltaBar: renderBlacksmithDeltaBar
  };
  global.DDGearCompareDelta = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_abyss_prestige.js === */
/* M5_R42: Abyssal Uncapped Resource Sink & Post-Champion-3 Prestige Soft-Reset Legacy Talents */
(function (global) {
  'use strict';

  function isEnLang() {
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function diminishTier(lv, baseRate, softCap) {
    const n = Math.max(0, Math.floor(Number(lv) || 0));
    if (n <= 0) return 0;
    const t1 = Math.min(n, 5) * baseRate;
    const t2 = Math.max(0, Math.min(n - 5, 5)) * (baseRate * 0.5);
    const t3 = Math.max(0, n - 10) * (baseRate * 0.25);
    return Math.min(softCap, Math.round(t1 + t2 + t3));
  }

  const ABYSS_SINKS = [
    {
      id: 'abyss_might',
      icon: '⚔️',
      nameZh: '深渊锋刃',
      nameEn: 'Abyssal Edge',
      descZh: '每级全队伤害 +2% · 破甲 +1%（6级起递减，软上限 +20%/+10%）',
      descEn: 'Party DMG +2% · Armor Pen +1% per Lv (diminishes Lv.6+, cap +20%/+10%)',
      cost(lv) {
        return {
          gold: Math.round(600 * Math.pow(1.28, lv)),
          forgeOre: Math.round(12 * Math.pow(1.22, lv)),
          heirlooms: 0,
        };
      },
      bonus(lv) {
        return { dmgPct: diminishTier(lv, 2, 20), armorPenAdd: diminishTier(lv, 1, 10) };
      },
    },
    {
      id: 'abyss_vital',
      icon: '❤️',
      nameZh: '深渊血契',
      nameEn: 'Abyssal Bloodpact',
      descZh: '每级全队最大生命 +3% · 压力抗性 +1%（6级起递减，软上限 +30%/+12%）',
      descEn: 'Party Max HP +3% · Stress Res +1% per Lv (diminishes Lv.6+, cap +30%/+12%)',
      cost(lv) {
        return {
          gold: Math.round(550 * Math.pow(1.28, lv)),
          forgeOre: 0,
          heirlooms: Math.round(4 * Math.pow(1.20, lv)),
        };
      },
      bonus(lv) {
        return { maxHpPct: diminishTier(lv, 3, 30), stressResAdd: diminishTier(lv, 1, 12) };
      },
    },
    {
      id: 'abyss_tempo',
      icon: '⚡',
      nameZh: '深渊疾影',
      nameEn: 'Abyssal Swiftshadow',
      descZh: '每级全队暴击 +1.5% · 元素反应伤 +3%（6级起递减，软上限 +12%/+30%）',
      descEn: 'Party CRIT +1.5% · Reaction DMG +3% per Lv (diminishes Lv.6+, cap +12%/+30%)',
      cost(lv) {
        return {
          gold: Math.round(650 * Math.pow(1.28, lv)),
          forgeOre: Math.round(10 * Math.pow(1.22, lv)),
          heirlooms: Math.round(3 * Math.pow(1.18, lv)),
        };
      },
      bonus(lv) {
        return { critAdd: diminishTier(lv, 1.5, 12), reactDmgPct: diminishTier(lv, 3, 30) };
      },
    },
    {
      id: 'abyss_fortune',
      icon: '💎',
      nameZh: '深渊聚宝',
      nameEn: 'Abyssal Treasury',
      descZh: '每级远征金币与传家宝收益 +4%（6级起递减，软上限 +40%）',
      descEn: 'Expedition Gold & Heirlooms +4% per Lv (diminishes Lv.6+, cap +40%)',
      cost(lv) {
        return {
          gold: Math.round(700 * Math.pow(1.30, lv)),
          forgeOre: 0,
          heirlooms: Math.round(5 * Math.pow(1.22, lv)),
        };
      },
      bonus(lv) {
        return { lootPct: diminishTier(lv, 4, 40) };
      },
    },
  ];

  const LEGACY_TALENTS = [
    { id: 'ancestral_blood', icon: '🩸', nameZh: '先祖血脉', nameEn: 'Ancestral Blood', maxLv: 5, costPerLv: 1, descZh: '每级全队最大生命 +6%', descEn: 'Party Max HP +6% per Lv' },
    { id: 'abyss_pierce', icon: '🗡️', nameZh: '深渊破壁', nameEn: 'Abyssal Pierce', maxLv: 5, costPerLv: 1, descZh: '每级全队伤害 +5% · 暴击 +2%', descEn: 'Party DMG +5% · CRIT +2% per Lv' },
    { id: 'first_strike_momentum', icon: '⚡', nameZh: '初战蓄势', nameEn: 'First-Strike Momentum', maxLv: 3, costPerLv: 2, descZh: '每级全队速度 +1 · 精准 +4', descEn: 'Party SPD +1 · ACC +4 per Lv' },
    { id: 'eternal_sanctity', icon: '🛡️', nameZh: '永恒镇定', nameEn: 'Eternal Sanctity', maxLv: 5, costPerLv: 1, descZh: '每级压力抗性 +5% · 开局护盾 +4%', descEn: 'Stress Res +5% · Start Shield +4% per Lv' },
    { id: 'guild_dividend', icon: '👑', nameZh: '公会红利', nameEn: 'Guild Dividend', maxLv: 5, costPerLv: 1, descZh: '每级远征金币与传家宝 +10%', descEn: 'Expedition Gold & Heirlooms +10% per Lv' },
  ];

  const PRESTIGE_REQ_CLEARS = 3;

  // Blue-Team 90+ D3 Economy: Surplus Heirlooms/Ore -> Gold & Abyssal Forge Direct Offset + Veteran Stagecoach Recruit
  const SURPLUS_EXCHANGE_RATES = {
    heirlooms: { cost: 5, gold: 350, icon: '🏺', zh: '传家宝', en: 'Heirlooms' },
    forgeOre:  { cost: 15, gold: 300, icon: '⚒️', zh: '精铁', en: 'Ore' },
  };
  const FORGE_OFFSET_RATES = {
    heirloomGoldValue: 75,
    oreGoldValue: 22,
  };
  const VETERAN_RECRUIT_TIERS = {
    2: { level: 2, heirlooms: 6, minWeek: 4, minCoachLv: 2, quirks: 1, zh: '老兵 Lv.2', en: 'Veteran Lv.2' },
    3: { level: 3, heirlooms: 12, minWeek: 10, minCoachLv: 3, quirks: 2, zh: '老兵 Lv.3', en: 'Veteran Lv.3' },
  };

  function exchangeSurplusToGold(G, resourceType, batches) {
    ensureState(G);
    const rate = SURPLUS_EXCHANGE_RATES[resourceType];
    const n = Math.max(1, Math.floor(Number(batches) || 1));
    if (!G || !rate) return { ok: false, reason: isEnLang() ? 'Invalid resource type' : '无效资源类型' };
    const need = rate.cost * n;
    const have = Math.max(0, Number(G[resourceType]) || 0);
    if (have < need) return { ok: false, reason: isEnLang() ? ('Not enough ' + (rate.en || rate.zh)) : (rate.zh + '不足'), need: need, have: have };
    G[resourceType] = have - need;
    const gain = rate.gold * n;
    G.gold = Math.max(0, Number(G.gold) || 0) + gain;
    return { ok: true, resourceType: resourceType, spent: need, goldGained: gain, batches: n };
  }

  function exchangeGoldToOre(G, batches) {
    ensureState(G);
    const n = Math.max(1, Math.floor(Number(batches) || 1));
    const need = 320 * n;
    const have = Math.max(0, Number(G && G.gold) || 0);
    if (!G || have < need) return { ok: false, reason: isEnLang() ? 'Not enough Gold' : '金币不足', need: need, have: have };
    G.gold = have - need;
    const gain = 15 * n;
    G.forgeOre = Math.max(0, Number(G.forgeOre) || 0) + gain;
    return { ok: true, goldSpent: need, oreGained: gain, batches: n };
  }

  function computeAbyssUpgradePlan(G, sinkId) {
    ensureState(G);
    const spec = getSinkSpec(sinkId);
    if (!G || !spec) return { ok: false, reason: isEnLang() ? 'Invalid Abyss Forge slot' : '无效熔炉槽位' };
    const lv = Number(G.abyssForge[sinkId]) || 0;
    const c = spec.cost(lv);
    const haveGold = Math.max(0, Number(G.gold) || 0);
    const haveOre = Math.max(0, Number(G.forgeOre) || 0);
    const haveH = Math.max(0, Number(G.heirlooms) || 0);
    if (haveGold >= c.gold && haveOre >= c.forgeOre && haveH >= c.heirlooms) {
      return { ok: true, baseCost: c, goldSpent: c.gold, oreSpent: c.forgeOre, heirloomsSpent: c.heirlooms, offsetGold: 0, offsetHeirlooms: 0, offsetOre: 0, usedOffset: false };
    }
    const H_VAL = FORGE_OFFSET_RATES.heirloomGoldValue; // 75G
    const O_VAL = FORGE_OFFSET_RATES.oreGoldValue;      // 22G
    // Allow Heirlooms <-> Ore mutual offset and Heirlooms/Ore -> Gold offset, without draining operational Gold below 600G when compensating missing materials
    let goldSpent = Math.min(haveGold, c.gold);
    let oreSpent = Math.min(haveOre, c.forgeOre);
    let heirloomsSpent = Math.min(haveH, c.heirlooms);
    let remOre = haveOre - oreSpent;
    let remH = haveH - heirloomsSpent;

    const missingMat = (c.forgeOre - oreSpent) > 0 || (c.heirlooms - heirloomsSpent) > 0;
    if (missingMat && haveGold < c.gold) {
      return { ok: false, reason: isEnLang() ? 'Insufficient base materials' : '基础材料不足', baseCost: c, goldSpent: c.gold, oreSpent: c.forgeOre, heirloomsSpent: c.heirlooms, offsetGold: 0, offsetHeirlooms: 0, offsetOre: 0, usedOffset: false };
    }

    let shortfallVal = (c.gold - goldSpent) + (c.forgeOre - oreSpent) * O_VAL + (c.heirlooms - heirloomsSpent) * H_VAL;
    let offsetHeirlooms = 0;
    let offsetOre = 0;

    if (shortfallVal > 0 && remH > 0) {
      const useH = Math.min(remH, Math.ceil(shortfallVal / H_VAL));
      heirloomsSpent += useH;
      remH -= useH;
      offsetHeirlooms = useH;
      shortfallVal = Math.max(0, shortfallVal - useH * H_VAL);
    }
    if (shortfallVal > 0 && remOre > 0) {
      const useO = Math.min(remOre, Math.ceil(shortfallVal / O_VAL));
      oreSpent += useO;
      remOre -= useO;
      offsetOre = useO;
      shortfallVal = Math.max(0, shortfallVal - useO * O_VAL);
    }
    if (shortfallVal > 0) {
      return { ok: false, reason: isEnLang() ? 'Insufficient resources (including Heirloom/Ore offset)' : '资源不足（含传家宝/精铁直抵）', baseCost: c, goldSpent: goldSpent, oreSpent: oreSpent, heirloomsSpent: heirloomsSpent, offsetGold: 0, offsetHeirlooms: offsetHeirlooms, offsetOre: offsetOre, usedOffset: true };
    }
    return {
      ok: true,
      baseCost: c,
      goldSpent: goldSpent,
      oreSpent: oreSpent,
      heirloomsSpent: heirloomsSpent,
      offsetGold: Math.max(0, c.gold - goldSpent),
      offsetHeirlooms: offsetHeirlooms,
      offsetOre: offsetOre,
      usedOffset: true,
    };
  }

  function getVeteranRecruitSpec(G, tierLv) {
    const spec = VETERAN_RECRUIT_TIERS[Number(tierLv)];
    if (!spec) return null;
    const week = (G && Number(G.week)) || 1;
    const coachLv = (G && G.facilities && Number(G.facilities.stagecoach)) || 1;
    const hasGrave = !!(G && Array.isArray(G.graveyard) && G.graveyard.length > 0);
    const hasChamp = !!(G && Number(G.championClears) > 0);
    const unlocked = (spec.level === 2)
      ? (week >= spec.minWeek || coachLv >= spec.minCoachLv || hasGrave)
      : (week >= spec.minWeek || coachLv >= spec.minCoachLv || hasChamp);
    const affordable = unlocked && ((G && Number(G.heirlooms)) || 0) >= spec.heirlooms;
    return Object.assign({}, spec, { unlocked: unlocked, affordable: affordable });
  }

  function recruitVeteranHero(G, hero, tierLv) {
    ensureState(G);
    const spec = getVeteranRecruitSpec(G, tierLv);
    if (!G || !hero || !spec) return { ok: false, reason: isEnLang() ? 'Invalid veteran recruit tier' : '无效老兵征召档位' };
    if (Array.isArray(G.roster) && G.roster.some(function (x) { return x && x.id === hero.id; })) return { ok: false, reason: isEnLang() ? 'Hero is already in your roster' : '该英雄已在营地名册中，不可重复征召' };
    if (!spec.unlocked) return { ok: false, reason: isEnLang() ? ((spec.en || spec.zh) + ' not yet unlocked') : ('尚未解锁 ' + spec.zh) };
    if ((G.heirlooms || 0) < spec.heirlooms) return { ok: false, reason: isEnLang() ? 'Not enough Heirlooms' : '传家宝不足', need: spec.heirlooms };
    G.heirlooms = Math.max(0, (G.heirlooms || 0) - spec.heirlooms);
    hero.level = Math.max(Number(hero.level) || 1, spec.level);
    hero.skillLevel = Math.max(Number(hero.skillLevel) || 1, spec.level);
    hero.stress = 0;
    if (hero.stats && Number.isFinite(hero.stats.maxHp)) {
      hero.hp = hero.stats.maxHp;
    }
    return { ok: true, level: hero.level, heirloomsSpent: spec.heirlooms, quirks: spec.quirks };
  }

  function ensureState(G) {
    if (!G || typeof G !== 'object') return null;
    if (!G.abyssForge || typeof G.abyssForge !== 'object') {
      G.abyssForge = { abyss_might: 0, abyss_vital: 0, abyss_tempo: 0, abyss_fortune: 0 };
    }
    ABYSS_SINKS.forEach(function (s) {
      if (!Number.isFinite(G.abyssForge[s.id]) || G.abyssForge[s.id] < 0) G.abyssForge[s.id] = 0;
    });
    if (!Number.isFinite(G.championClears) || G.championClears < 0) G.championClears = 0;
    if (!G.prestige || typeof G.prestige !== 'object') {
      G.prestige = { rank: 0, points: 0, totalEarned: 0, talents: {} };
    }
    if (!G.prestige.talents || typeof G.prestige.talents !== 'object') G.prestige.talents = {};
    LEGACY_TALENTS.forEach(function (t) {
      if (!Number.isFinite(G.prestige.talents[t.id]) || G.prestige.talents[t.id] < 0) G.prestige.talents[t.id] = 0;
    });
    return G;
  }

  function getSinkSpec(sinkId) {
    return ABYSS_SINKS.find(function (s) { return s.id === sinkId; }) || null;
  }

  function getTalentSpec(talentId) {
    return LEGACY_TALENTS.find(function (t) { return t.id === talentId; }) || null;
  }

  function computeSinkNextDelta(spec, lv) {
    if (!spec || typeof spec.bonus !== 'function') {
      return { cur: {}, next: {}, deltas: {}, atCap: false };
    }
    const curLv = Math.max(0, Math.floor(Number(lv) || 0));
    const cur = spec.bonus(curLv) || {};
    const next = spec.bonus(curLv + 1) || {};
    const deltas = {};
    let hasGain = false;
    Object.keys(next).forEach(function (k) {
      const d = (Number(next[k]) || 0) - (Number(cur[k]) || 0);
      deltas[k] = d;
      if (d > 0) hasGain = true;
    });
    return { cur: cur, next: next, deltas: deltas, atCap: !hasGain };
  }

  function formatSinkDeltaLabel(spec, lv, en) {
    const info = computeSinkNextDelta(spec, lv);
    const labelMap = en
      ? { dmgPct: 'DMG', armorPenAdd: 'Pen', maxHpPct: 'HP', stressResAdd: 'StressRes', critAdd: 'CRIT', reactDmgPct: 'React', lootPct: 'Loot' }
      : { dmgPct: '伤害', armorPenAdd: '破甲', maxHpPct: '生命', stressResAdd: '抗压', critAdd: '暴击', reactDmgPct: '反应伤', lootPct: '收益' };
    const curParts = [];
    const deltaParts = [];
    Object.keys(info.next).forEach(function (k) {
      const lbl = labelMap[k] || k;
      const curVal = Number(info.cur[k]) || 0;
      const dVal = Number(info.deltas[k]) || 0;
      curParts.push(lbl + '+' + curVal + '%');
      if (dVal > 0) deltaParts.push(lbl + '+' + dVal + '%');
    });
    if (info.atCap) {
      return en
        ? ('Now: ' + curParts.join(' · ') + ' · Soft Cap MAX')
        : ('当前：' + curParts.join(' · ') + ' · 已达软上限');
    }
    return en
      ? ('Now: ' + curParts.join(' · ') + ' → Next: ' + deltaParts.join(' · '))
      : ('当前：' + curParts.join(' · ') + ' → 下级：' + deltaParts.join(' · '));
  }

  let _lastActionFeedback = '';

  function getTotalAbyssLevels(G) {
    if (!G || !G.abyssForge) return 0;
    return ABYSS_SINKS.reduce(function (acc, s) { return acc + (Number(G.abyssForge[s.id]) || 0); }, 0);
  }

  function upgradeAbyssSink(G, sinkId) {
    ensureState(G);
    const spec = getSinkSpec(sinkId);
    if (!G || !spec) return { ok: false, reason: isEnLang() ? 'Invalid Abyss Forge slot' : '无效熔炉槽位' };
    const lv = Number(G.abyssForge[sinkId]) || 0;
    const plan = computeAbyssUpgradePlan(G, sinkId);
    if (!plan.ok) {
      return { ok: false, reason: plan.reason || (isEnLang() ? 'Insufficient resources' : '资源不足'), cost: plan.baseCost, plan: plan };
    }
    G.gold = Math.max(0, (G.gold || 0) - plan.goldSpent);
    G.forgeOre = Math.max(0, (G.forgeOre || 0) - plan.oreSpent);
    G.heirlooms = Math.max(0, (G.heirlooms || 0) - plan.heirloomsSpent);
    G.abyssForge[sinkId] = lv + 1;
    return { ok: true, sinkId: sinkId, newLevel: lv + 1, cost: plan.baseCost, plan: plan };
  }

  function computePrestigeReward(G) {
    ensureState(G);
    if (!G) return 0;
    const clears = Math.max(0, Number(G.championClears) || 0);
    const abyssSum = getTotalAbyssLevels(G);
    return 3 + Math.floor(clears / 2) + Math.floor(abyssSum / 5);
  }

  function canPrestige(G) {
    ensureState(G);
    return !!(G && (G.championClears || 0) >= PRESTIGE_REQ_CLEARS);
  }

  function performPrestigeReset(G) {
    ensureState(G);
    if (!canPrestige(G)) {
      return { ok: false, reason: isEnLang() ? ('Defeat at least ' + PRESTIGE_REQ_CLEARS + ' Champion/Darkest Bosses first') : ('需先击败至少 ' + PRESTIGE_REQ_CLEARS + ' 名冠军/暗黑难度首领') };
    }
    const rewardPts = computePrestigeReward(G);
    G.prestige.rank = (G.prestige.rank || 0) + 1;
    if (global.DDChangelogFunnel && typeof global.DDChangelogFunnel.recordEvent === 'function') global.DDChangelogFunnel.recordEvent('prestige_reset');
    G.prestige.points = (G.prestige.points || 0) + rewardPts;
    G.prestige.totalEarned = (G.prestige.totalEarned || 0) + rewardPts;

    // Soft reset campaign progression while preserving prestige, talents, codex & evo unlocks
    G.week = 1;
    G.gold = 650 + G.prestige.rank * 250;
    G.forgeOre = 18 + G.prestige.rank * 6;
    G.heirlooms = 12 + G.prestige.rank * 4;
    G.bossRelics = 0;
    G.vault = [];
    G.exp = null;
    G.championClears = 0;
    ABYSS_SINKS.forEach(function (s) { G.abyssForge[s.id] = 0; });

    // Soft-reset roster levels/stress while keeping heroes playable (zero softlock)
    if (Array.isArray(G.roster)) {
      G.roster.forEach(function (h) {
        if (!h) return;
        h.level = 0;
        h.xp = 0;
        h.stress = 0;
        if (h.stats && Number.isFinite(h.stats.maxHp)) h.hp = h.stats.maxHp;
        h.equipment = {};
        h.equips = {};
      });
    }
    G.restingUids = [];
    return { ok: true, newRank: G.prestige.rank, pointsGained: rewardPts, totalPoints: G.prestige.points };
  }

  function upgradeLegacyTalent(G, talentId) {
    ensureState(G);
    const spec = getTalentSpec(talentId);
    if (!G || !spec) return { ok: false, reason: isEnLang() ? 'Invalid Legacy Talent' : '无效传承天赋' };
    const lv = Number(G.prestige.talents[talentId]) || 0;
    if (lv >= spec.maxLv) return { ok: false, reason: isEnLang() ? 'Max level reached' : '已达满级' };
    if ((G.prestige.points || 0) < spec.costPerLv) return { ok: false, reason: isEnLang() ? 'Not enough Legacy Seals' : '荣耀印记不足' };
    G.prestige.points -= spec.costPerLv;
    G.prestige.talents[talentId] = lv + 1;
    return { ok: true, talentId: talentId, newLevel: lv + 1, remainingPoints: G.prestige.points };
  }

  function computeCombatBonuses(G) {
    ensureState(G);
    const out = {
      maxHpPct: 0,
      dmgPct: 0,
      critAdd: 0,
      spdAdd: 0,
      accAdd: 0,
      armorPenAdd: 0,
      reactDmgPct: 0,
      stressResAdd: 0,
      startShieldPct: 0,
      lootPct: 0,
      lootMul: 1.0,
    };
    if (!G) return out;
    ABYSS_SINKS.forEach(function (s) {
      const lv = Number(G.abyssForge[s.id]) || 0;
      if (lv <= 0) return;
      const b = s.bonus(lv);
      Object.keys(b).forEach(function (k) { out[k] = (out[k] || 0) + b[k]; });
    });
    const t = G.prestige.talents || {};
    out.maxHpPct += (t.ancestral_blood || 0) * 6;
    out.dmgPct += (t.abyss_pierce || 0) * 5;
    out.critAdd += (t.abyss_pierce || 0) * 2;
    out.spdAdd += (t.first_strike_momentum || 0) * 1;
    out.accAdd += (t.first_strike_momentum || 0) * 4;
    out.stressResAdd += (t.eternal_sanctity || 0) * 5;
    out.startShieldPct += (t.eternal_sanctity || 0) * 4;
    out.lootPct += (t.guild_dividend || 0) * 10;
    out.lootMul = +(1 + out.lootPct / 100).toFixed(4);
    return out;
  }

  function applyBonusesToHeroCopy(copy, G) {
    if (!copy || !copy.stats || !G) return null;
    const b = computeCombatBonuses(G);
    if (b.maxHpPct > 0) {
      const mul = 1 + b.maxHpPct / 100;
      copy.stats.maxHp = Math.max(1, Math.round((copy.stats.maxHp || 30) * mul));
      if (Number.isFinite(copy.hp)) copy.hp = Math.min(copy.stats.maxHp, Math.round(copy.hp * mul));
    }
    if (b.dmgPct > 0) copy.stats.dmgPct = (copy.stats.dmgPct || 0) + b.dmgPct;
    if (b.critAdd > 0) copy.stats.critMod = (copy.stats.critMod || 0) + b.critAdd;
    if (b.spdAdd > 0) copy.stats.spd = (copy.stats.spd || 5) + b.spdAdd;
    if (b.accAdd > 0) copy.stats.accMod = (copy.stats.accMod || 0) + b.accAdd;
    if (b.armorPenAdd > 0) copy.stats.armorPen = (copy.stats.armorPen || 0) + b.armorPenAdd;
    if (b.reactDmgPct > 0) copy.stats.reactDmgPct = (copy.stats.reactDmgPct || 0) + b.reactDmgPct;
    if (b.stressResAdd > 0) copy.stats.stressResist = (copy.stats.stressResist || 0) + b.stressResAdd;
    return b;
  }

  function applyBonusesOnCombatStart(combatState, G) {
    if (!combatState || !G) return null;
    const b = computeCombatBonuses(G);
    if (b.startShieldPct > 0 && Array.isArray(combatState.heroes)) {
      combatState.heroes.forEach(function (h) {
        if (!h || h.dead) return;
        const sh = Math.max(1, Math.round((h.maxHp || 30) * (b.startShieldPct / 100)));
        h.shield = (h.shield || 0) + sh;
      });
    }
    const totalLv = getTotalAbyssLevels(G);
    if ((totalLv > 0 || (G.prestige && G.prestige.rank > 0)) && Array.isArray(combatState.log)) {
      const _enLog = isEnLang();
      combatState.log.push(
        _enLog
          ? ('🔥 [Abyssal Forge Lv.' + totalLv + ' / Prestige ' + ((G.prestige && G.prestige.rank) || 0) + '] DMG+' + b.dmgPct + '% · HP+' + b.maxHpPct + '% · CRIT+' + b.critAdd + '% · Loot×' + b.lootMul)
          : ('🔥 [深渊熔炉 Lv.' + totalLv + ' / 荣耀阶级 ' + ((G.prestige && G.prestige.rank) || 0) + '] 伤害+' + b.dmgPct + '% · 生命+' + b.maxHpPct + '% · 暴击+' + b.critAdd + '% · 收益×' + b.lootMul)
      );
    }
    return b;
  }

  function getLiveG() {
    if (global.__DD_M5_R37_API__ && typeof global.__DD_M5_R37_API__.getGameState === 'function') {
      return global.__DD_M5_R37_API__.getGameState();
    }
    return null;
  }

  function persistLive() {
    if (global.__DD_M5_R37_API__ && typeof global.__DD_M5_R37_API__.persist === 'function') {
      global.__DD_M5_R37_API__.persist();
    }
    if (typeof global.renderAll === 'function') global.renderAll();
  }

  function renderAbyssPrestigePanel() {
    if (typeof document === 'undefined') return;
    const secGuild = document.getElementById('secGuild');
    if (!secGuild) return;
    const G = getLiveG();
    if (!G) return;
    ensureState(G);

    let card = document.getElementById('ddM5R42AbyssPrestigeCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'ddM5R42AbyssPrestigeCard';
      card.style.cssText = 'margin:14px 0 8px;padding:14px;border-radius:14px;background:linear-gradient(135deg,#1b1236 0%,#120d26 100%);border:1.5px solid rgba(168,85,247,0.52);color:#f5f0ff;';
      secGuild.appendChild(card);
    }
    const en = isEnLang();
    const b = computeCombatBonuses(G);
    const ready = canPrestige(G);
    const rew = computePrestigeReward(G);

    const sinksHtml = ABYSS_SINKS.map(function (s) {
      const lv = G.abyssForge[s.id] || 0;
      const plan = computeAbyssUpgradePlan(G, s.id);
      const deltaInfo = computeSinkNextDelta(s, lv);
      const deltaLabel = formatSinkDeltaLabel(s, lv, en);
      const c = plan.baseCost || s.cost(lv);
      const afford = !!plan.ok && !deltaInfo.atCap;
      const isOffset = afford && (!!plan.usedOffset || plan.offsetGold > 0);
      const costParts = [];
      if (isOffset) {
        if (plan.goldSpent > 0) costParts.push(plan.goldSpent + '🪙');
        if (plan.oreSpent > 0) costParts.push(plan.oreSpent + '⚒️');
        if (plan.heirloomsSpent > 0) costParts.push(plan.heirloomsSpent + '🏺');
      } else {
        costParts.push(c.gold + '🪙');
        if (c.forgeOre > 0) costParts.push(c.forgeOre + '⚒️');
        if (c.heirlooms > 0) costParts.push(c.heirlooms + '🏺');
      }
      const btnText = deltaInfo.atCap
        ? (en ? 'Soft Cap MAX' : '已达软上限')
        : ((en ? (isOffset ? 'Offset (' : 'Upgrade (') : (isOffset ? '直抵强化 (' : '强化 (')) + costParts.join('+') + ')');
      return (
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.10);">' +
          '<div style="min-width:170px;flex:1;">' +
            '<div style="font-weight:800;font-size:13px;color:#fde68a;">' + s.icon + ' ' + (en ? (s.nameEn || s.nameZh) : s.nameZh) + ' <span style="color:#c4b5fd;">Lv.' + lv + '</span></div>' +
            '<div style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">' + (en ? (s.descEn || s.descZh) : s.descZh) + '</div>' +
            '<div style="font-size:11px;color:' + (deltaInfo.atCap ? '#86efac' : '#a5f3fc') + ';margin-top:3px;font-weight:700;">' + deltaLabel + '</div>' +
          '</div>' +
          '<button type="button" class="q-btn ' + (afford ? 'q-btn-gold' : '') + '" data-abyss-up="' + s.id + '" style="min-height:44px;min-width:118px;font-size:12px;"' + (deltaInfo.atCap ? ' disabled' : '') + '>' + btnText + '</button>' +
        '</div>'
      );
    }).join('');

    const talentsHtml = LEGACY_TALENTS.map(function (t) {
      const lv = G.prestige.talents[t.id] || 0;
      const maxed = lv >= t.maxLv;
      const afford = !maxed && (G.prestige.points || 0) >= t.costPerLv;
      return (
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid rgba(250,204,21,0.22);">' +
          '<div style="min-width:170px;flex:1;">' +
            '<div style="font-weight:800;font-size:12.5px;color:#fef08a;">' + t.icon + ' ' + (en ? (t.nameEn || t.nameZh) : t.nameZh) + ' (' + lv + '/' + t.maxLv + ')</div>' +
            '<div style="font-size:11.5px;color:#cbd5e1;">' + (en ? (t.descEn || t.descZh) : t.descZh) + '</div>' +
          '</div>' +
          '<button type="button" class="q-btn ' + (afford ? 'q-btn-coral' : '') + '" data-legacy-up="' + t.id + '" style="min-height:44px;min-width:104px;font-size:12px;"' + (maxed ? ' disabled' : '') + '>' +
            (maxed ? (en ? 'MAX' : '已满级') : ((en ? 'Upgrade (' : '升级 (') + t.costPerLv + '👑)')) +
          '</button>' +
        '</div>'
      );
    }).join('');

    const curGold = Math.max(0, Math.floor(Number(G.gold) || 0));
    const curOre = Math.max(0, Math.floor(Number(G.forgeOre) || 0));
    const curHeirlooms = Math.max(0, Math.floor(Number(G.heirlooms) || 0));
    const canH5 = curHeirlooms >= 25;
    const canO5 = curOre >= 75;
    const feedbackHtml = _lastActionFeedback
      ? '<div id="ddAbyssActionFeedback" style="margin-bottom:8px;padding:6px 10px;border-radius:8px;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.42);font-size:12px;color:#d1fae5;font-weight:700;">' + _lastActionFeedback + '</div>'
      : '';

    card.innerHTML =
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">' +
        '<div>' +
          '<div style="font-size:15px;font-weight:900;color:#e9d5ff;">' + (en ? '🔥 Abyssal Forge & 👑 Prestige (Surplus Heirlooms/Ore Offset Gold)' : '🔥 深渊无尽熔炉 & 👑 荣耀传承（支持溢出传家宝/精铁直抵金币）') + '</div>' +
          '<div style="font-size:12px;color:#cbd5e1;margin-top:2px;">' + (en ? ('Total Bonus: DMG+' + b.dmgPct + '% · HP+' + b.maxHpPct + '% · CRIT+' + b.critAdd + '% · SPD+' + b.spdAdd + ' · Loot×' + b.lootMul) : ('当前总加成：伤害+' + b.dmgPct + '% · 生命+' + b.maxHpPct + '% · 暴击+' + b.critAdd + '% · 速度+' + b.spdAdd + ' · 收益×' + b.lootMul)) + '</div>' +
          '<div id="ddAbyssStockBar" style="font-size:11.5px;color:#fde68a;margin-top:3px;font-weight:700;">' + (en ? ('Vault Stock: ' + curGold + '🪙 · ' + curOre + '⚒️ · ' + curHeirlooms + '🏺') : ('当前库存：' + curGold + '🪙 · ' + curOre + '⚒️ · ' + curHeirlooms + '🏺')) + '</div>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
          '<button type="button" class="q-btn ' + (curHeirlooms >= 5 ? 'q-btn-mint' : '') + '" data-abyss-ex="heirlooms" data-abyss-batches="1" style="min-height:44px;font-size:12px;padding:6px 12px;"' + (curHeirlooms >= 5 ? '' : ' disabled') + '>' + (en ? '🏺 5→350🪙' : '🏺 5传家宝→350🪙') + '</button>' +
          '<button type="button" class="q-btn ' + (canH5 ? 'q-btn-mint' : '') + '" data-abyss-ex="heirlooms" data-abyss-batches="5" style="min-height:44px;font-size:12px;padding:6px 12px;"' + (canH5 ? '' : ' disabled') + '>' + (en ? '🏺 ×5 (25→1750🪙)' : '🏺 ×5 (25→1750🪙)') + '</button>' +
          '<button type="button" class="q-btn ' + (curOre >= 15 ? 'q-btn-mint' : '') + '" data-abyss-ex="forgeOre" data-abyss-batches="1" style="min-height:44px;font-size:12px;padding:6px 12px;"' + (curOre >= 15 ? '' : ' disabled') + '>' + (en ? '⚒️ 15→300🪙' : '⚒️ 15精铁→300🪙') + '</button>' +
          '<button type="button" class="q-btn ' + (canO5 ? 'q-btn-mint' : '') + '" data-abyss-ex="forgeOre" data-abyss-batches="5" style="min-height:44px;font-size:12px;padding:6px 12px;"' + (canO5 ? '' : ' disabled') + '>' + (en ? '⚒️ ×5 (75→1500🪙)' : '⚒️ ×5 (75→1500🪙)') + '</button>' +
        '</div>' +
      '</div>' +
      feedbackHtml +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px;margin-bottom:12px;">' + sinksHtml + '</div>' +
      '<div style="padding:10px 12px;border-radius:12px;background:rgba(88,28,135,0.26);border:1px solid rgba(250,204,21,0.38);">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
          '<div>' +
            '<div style="font-weight:900;font-size:13.5px;color:#fde047;">' + (en ? ('👑 Prestige Rank ' + G.prestige.rank + ' · Legacy Seals: ' + G.prestige.points) : ('👑 荣耀阶级 ' + G.prestige.rank + ' · 可用荣耀印记：' + G.prestige.points)) + '</div>' +
            '<div style="font-size:11.5px;color:#e2e8f0;margin-top:2px;">' + (en ? ('Champion/Darkest Boss Clears: ' + G.championClears + '/' + PRESTIGE_REQ_CLEARS + ' (Soft-resets campaign & vault, keeps Legacy Talents permanently and grants +' + rew + ' Seals)') : ('冠军/暗黑首领击杀进度：' + G.championClears + '/' + PRESTIGE_REQ_CLEARS + '（达标后软重置周目与仓库，永久保留传承天赋并获得 +' + rew + ' 荣耀印记）')) + '</div>' +
          '</div>' +
          '<button type="button" id="btnTriggerPrestigeReset" class="q-btn ' + (ready ? 'q-btn-coral' : '') + '" style="min-height:44px;min-width:152px;font-size:12.5px;"' + (ready ? '' : ' disabled') + '>' + (en ? ('👑 Prestige Reset (+' + rew + ' Seals)') : ('👑 荣耀软重置 (+' + rew + '印记)')) + '</button>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:7px;">' + talentsHtml + '</div>' +
      '</div>';

    card.querySelectorAll('[data-abyss-ex]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const rType = btn.getAttribute('data-abyss-ex');
        const batches = Math.max(1, parseInt(btn.getAttribute('data-abyss-batches') || '1', 10) || 1);
        const res = exchangeSurplusToGold(G, rType, batches);
        if (res.ok) {
          const spec = SURPLUS_EXCHANGE_RATES[rType];
          _lastActionFeedback = isEnLang()
            ? ('Converted ' + res.spent + (spec ? spec.icon : '') + ' → +' + res.goldGained + '🪙')
            : ('已兑换 ' + res.spent + (spec ? spec.icon : '') + ' → +' + res.goldGained + '🪙');
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('chest_coin', { gainScale: 0.8 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          persistLive();
        } else {
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.55 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
        renderAbyssPrestigePanel();
      });
    });
    card.querySelectorAll('[data-abyss-up]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const sinkId = btn.getAttribute('data-abyss-up');
        const res = upgradeAbyssSink(G, sinkId);
        if (res.ok) {
          const spec = getSinkSpec(sinkId);
          const sName = spec ? (isEnLang() ? (spec.nameEn || spec.nameZh) : spec.nameZh) : sinkId;
          _lastActionFeedback = isEnLang()
            ? ('Upgraded ' + sName + ' to Lv.' + res.level + (res.usedOffset ? ' (Surplus Offset)' : ''))
            : ('已强化 ' + sName + ' 至 Lv.' + res.level + (res.usedOffset ? '（溢出材料直抵）' : ''));
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('bounty_complete', { gainScale: 0.78 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          persistLive();
        } else {
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.55 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
        renderAbyssPrestigePanel();
      });
    });
    card.querySelectorAll('[data-legacy-up]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const tid = btn.getAttribute('data-legacy-up');
        const res = upgradeLegacyTalent(G, tid);
        if (res.ok) {
          const spec = getTalentSpec(tid);
          const tName = spec ? (isEnLang() ? (spec.nameEn || spec.nameZh) : spec.nameZh) : tid;
          _lastActionFeedback = isEnLang()
            ? ('Unlocked ' + tName + ' Lv.' + res.level)
            : ('已升级传承天赋 ' + tName + ' Lv.' + res.level);
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.82 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          persistLive();
        } else {
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.55 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
        renderAbyssPrestigePanel();
      });
    });
    const resetBtn = card.querySelector('#btnTriggerPrestigeReset');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        const runReset = function () {
          const res = performPrestigeReset(G);
          if (res.ok) {
            try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.9 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
            persistLive();
          }
          renderAbyssPrestigePanel();
        };
        if (typeof global.openConfirmModal === 'function') {
          global.openConfirmModal(
            en ? '👑 Confirm Prestige Soft-Reset?' : '👑 确认执行荣耀软重置？',
            en ? 'Campaign progress and vault will be soft-reset while keeping Legacy Talents and granting Legacy Seals.' : '将软重置当前周目进度与仓库，永久保留传承天赋并获得荣耀印记，确认执行？',
            runReset
          );
        } else {
          runReset();
        }
      });
    }
  }

  function boot() {
    if (typeof document === 'undefined') return;
    renderAbyssPrestigePanel();
    const guildTab = document.querySelector('[data-sec="secGuild"], #tabGuild');
    if (guildTab) {
      guildTab.addEventListener('click', function () {
        if (typeof setTimeout === 'function') setTimeout(renderAbyssPrestigePanel, 40);
      });
    }
    ['btnLangHamlet', 'btnLangStage'].forEach(function (id) {
      const langBtn = document.getElementById(id);
      if (langBtn) {
        langBtn.addEventListener('click', function () {
          _lastActionFeedback = '';
          if (typeof setTimeout === 'function') setTimeout(renderAbyssPrestigePanel, 60);
        });
      }
    });
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('dd:lang-changed', function () {
        _lastActionFeedback = '';
        renderAbyssPrestigePanel();
      });
    }

  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  }

  const api = {
    ABYSS_SINKS: ABYSS_SINKS,
    LEGACY_TALENTS: LEGACY_TALENTS,
    PRESTIGE_REQ_CLEARS: PRESTIGE_REQ_CLEARS,
    ensureState: ensureState,
    SURPLUS_EXCHANGE_RATES: SURPLUS_EXCHANGE_RATES,
    FORGE_OFFSET_RATES: FORGE_OFFSET_RATES,
    VETERAN_RECRUIT_TIERS: VETERAN_RECRUIT_TIERS,
    exchangeSurplusToGold: exchangeSurplusToGold, exchangeGoldToOre,
    computeAbyssUpgradePlan: computeAbyssUpgradePlan,
    computeSinkNextDelta: computeSinkNextDelta,
    formatSinkDeltaLabel: formatSinkDeltaLabel,
    getVeteranRecruitSpec: getVeteranRecruitSpec,
    recruitVeteranHero: recruitVeteranHero,
    upgradeAbyssSink: upgradeAbyssSink,
    computePrestigeReward: computePrestigeReward,
    canPrestige: canPrestige,
    performPrestigeReset: performPrestigeReset,
    upgradeLegacyTalent: upgradeLegacyTalent,
    computeCombatBonuses: computeCombatBonuses,
    applyBonusesToHeroCopy: applyBonusesToHeroCopy,
    applyBonusesOnCombatStart: applyBonusesOnCombatStart,
    renderAbyssPrestigePanel: renderAbyssPrestigePanel,
  };

  global.DDAbyssPrestige = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_changelog_and_funnel.js === */
/* M5_R43 + M6_B18_R181: Bilingual Version Changelog Modal & 100% Local Anonymous Funnel Stats Panel */
(function (global) {
  'use strict';

  const CURRENT_VERSION = 'v6.0';
  const LS_SEEN_VER = 'dd_last_seen_ver_v1';
  const LS_FUNNEL = 'dd_local_funnel_v1';
  const SESSION_BOOT_TS = Date.now();

  function _isCfEn() {
    try {
      if (global && global.__DD_LANG__ === 'en') return true;
      if (global && global.G && global.G.lang === 'en') return true;
      if (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) return true;
      if (typeof localStorage !== 'undefined' && (localStorage.getItem('overload_dd_lang_v1') === 'en' || localStorage.getItem('dd_lang') === 'en')) return true;
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  const CHANGELOG_ENTRIES = [
    {
      version: 'v6.0',
      tag: '最新',
      tagEn: 'Latest',
      titleZh: '暗黑地牢哥特重绘、60 技能重命名与战斗定格/音效升级',
      titleEn: 'Darkest Dungeon Gothic Icons, 60 Skills, Freeze-Frame & SFX Remaster',
      itemsZh: [
        '全面去 Emoji 化：为 12 英雄 × 60 技能、姿态胶囊与 4 项基础行动钮重绘统一暗黑地牢暗金手绘风 SVG 图标。',
        '重构全部 60 个技能的中英文暗黑战斗命名，并支持老存档自动热同步。',
        '升级英雄与怪物平等的暗黑地牢战斗定格与姿态切换，并重制暴击重低音、闪避破风与格挡金属交锋音效。',
        '完成 1,440 周长线数值与营地正现金流平衡修复，以及深渊熔炉、图鉴、战利品与日常面板全量英文同步。'
      ],
      itemsEn: [
        'Zero-Emoji Gothic Icons: unified dark-gold hand-drawn SVG icons for all 12 heroes x 60 skills, stance pills, and 4 base action buttons.',
        'Renamed all 60 combat skills with crisp Darkest Dungeon ZH/EN titles and automatic legacy save hot-sync.',
        'Upgraded Hero & Monster freeze-frame clash choreography with remastered CRIT bass drop, dodge air-whoosh, and metallic shield-block SFX.',
        'Completed 1,440-week balance & positive cashflow overhaul plus full EN parity across Abyss Forge, Codex, Loot Summary, and Daily Hub.'
      ]
    },
    {
      version: 'v5.43',
      tag: '历史',
      tagEn: 'Archive',
      titleZh: '版本更新日志 & 本地匿名漏斗统计 + 三端视觉复检',
      titleEn: 'Changelog Modal, Local Anonymous Funnel & 3-Viewport QA',
      itemsZh: [
        '新增版本更新日志弹窗与新版本未读提示，方便随时查阅迭代内容。',
        '新增 100% 本地离线匿名漏斗统计面板（零网络上报），记录首战耗时与 5 步转化里程碑，支持一键清空。',
        '完成竖屏手机（390×844）、横屏手机（844×390）与桌面端（1280×800）三端全流程实机视觉复检。',
      ],
      itemsEn: [
        'Added version changelog modal with unread badge so patch notes are always one tap away.',
        'Added 100% offline local funnel stats (zero network calls) tracking time-to-first-battle and 5 core milestones with one-click reset.',
        'Verified full gameplay across mobile portrait (390×844), mobile landscape (844×390), and desktop (1280×800).',
      ],
    },
    {
      version: 'v5.42',
      tag: '终局循环',
      tagEn: 'Endgame',
      titleZh: '深渊熔炉无上限消耗 & 冠军 3 通荣耀软重置',
      titleEn: 'Uncapped Abyss Forge Sinks & 3-Clear Prestige Soft Reset',
      itemsZh: [
        '冒险者工会新增 4 项无上限深渊熔炉强化（深渊锋刃/血契/疾影/聚宝），指数消耗冗余金币、精铁与传家宝。',
        '击败冠军/暗黑首领满 3 次可触发荣耀软重置，永久保留并解锁 5 项先祖传承天赋。',
      ],
      itemsEn: [
        'Added 4 uncapped Abyss Forge upgrades in the Guild to sink surplus Gold, Ore, and Heirlooms.',
        'Clear Champion/Darkest Bosses 3 times to unlock Prestige Soft Reset and 5 permanent Legacy talents.',
      ],
    },
    {
      version: 'v5.41',
      tag: '性能架构',
      tagEn: 'Perf',
      titleZh: '零 GC 浮字/粒子对象池 & 主入口模块解耦',
      titleEn: 'Zero-GC Float/Particle Pools & Modular App Split',
      itemsZh: [
        '24 节点预分配 DOM 浮字池与 180 槽位扁平 Canvas 粒子池上线，切后台/空闲自动暂停。',
        '主入口 index.html 从 7,172 行精简至 442 行，核心状态、地牢地图与战斗 HUD 彻底解耦。',
      ],
      itemsEn: [
        'Shipped 24-node DOM floating-text pool and 180-slot Canvas particle pool with automatic background pause.',
        'Slimmed index.html from 7,172 lines to 442 lines by decoupling core state, dungeon map, and combat HUD.',
      ],
    },
    {
      version: 'v5.40',
      tag: '加载提速',
      tagEn: 'Speed',
      titleZh: '脚本打包、背景图重压缩与 WebP 图标图集合并',
      titleEn: 'Script Bundling, Background Compression & WebP Atlases',
      itemsZh: [
        '首屏同步脚本合并至 5 个以内请求，5 张超大图压缩至 220KB 以内，446 张散碎图标合并为 10 张 WebP 图集。',
      ],
      itemsEn: [
        'Consolidated startup scripts to <=5 bundles, compressed hero backdrops under 220KB, and packed 446 icons into 10 WebP atlases.',
      ],
    },
    {
      version: 'v5.39',
      tag: '每日挑战',
      tagEn: 'Daily',
      titleZh: '确定性每日种子、8 套战术词缀与战报长图分享',
      titleEn: 'Deterministic Daily Seed, 8 Tactical Mutators & Share Cards',
      itemsZh: [
        '接入 Mulberry32 确定性随机数驱动同日同图同遭遇，8 套每日词缀全部接入真实战斗结算。',
        '支持 OCD1 构筑分享码与 540×960 战报长图导出。',
      ],
      itemsEn: [
        'Powered shared daily runs via Mulberry32 PRNG with 8 combat-active tactical mutators.',
        'Added OCD1 build share codes and 540×960 battle report image export.',
      ],
    },
    {
      version: 'v5.38',
      tag: '离线安全',
      tagEn: 'Offline',
      titleZh: 'PWA 离线缓存、IndexedDB 三槽位快照与 LZ77 存档码',
      titleEn: 'PWA Offline Cache, 3-Slot IndexedDB Snapshots & LZ77 Codes',
      itemsZh: [
        'Service Worker 完整预缓存启动资源与图集，支持断网游玩与三槽位历史快照回滚。',
      ],
      itemsEn: [
        'Service Worker precaches startup assets and atlases for full offline play with 3-slot snapshot rollback.',
      ],
    },
    {
      version: 'v5.37',
      tag: '首屏体验',
      tagEn: 'Onboarding',
      titleZh: '新档渐进解锁、1 键 3 秒进首战与长按详情抽屉',
      titleEn: 'Progressive Unlock, 1-Tap First Battle & Long-Press Drawer',
      itemsZh: [
        '首屏按钮精简至 12 个以内，新增 1 键直达首战与 350ms 长按悬浮详情抽屉。',
      ],
      itemsEn: [
        'Streamlined first-screen controls to <=12 actions with 1-tap battle entry and a 350ms long-press detail drawer.',
      ],
    },
    {
      version: 'v5.36',
      tag: '触控手感',
      tagEn: 'Touch UX',
      titleZh: '移动端 44px 实体热区、防误触保护与 120Hz 帧率适配',
      titleEn: '44px Mobile Hit Targets, Mistap Guards & 120Hz Timing Fix',
      itemsZh: [
        '全界面按钮物理热区不小于 44×44px 且零重叠，切后台自动静音暂停，修复高刷屏动画倍速问题。',
      ],
      itemsEn: [
        'Enforced >=44×44px zero-overlap touch targets, auto-mute on tab hide, and delta-time normalization for 120Hz displays.',
      ],
    },
  ];

  function defaultFunnel() {
    return {
      sessions: 0,
      firstBattleSessions: 0,
      firstBattleTotalMs: 0,
      battlesStarted: 0,
      battlesWon: 0,
      bossesSlain: 0,
      expeditionsSettled: 0,
      prestigeResets: 0,
      lastUpdatedAt: 0,
    };
  }

  let _memStore = Object.create(null);
  let _sessionFirstBattleRecorded = false;

  function safeGet(key) {
    try {
      if (global.localStorage) return global.localStorage.getItem(key);
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return _memStore[key] || null;
  }

  function safeSet(key, val) {
    _memStore[key] = String(val);
    try {
      if (global.localStorage) global.localStorage.setItem(key, String(val));
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function loadFunnel() {
    const base = defaultFunnel();
    try {
      const raw = safeGet(LS_FUNNEL);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      Object.keys(base).forEach(function (k) {
        if (Number.isFinite(Number(parsed[k])) && Number(parsed[k]) >= 0) {
          base[k] = Number(parsed[k]);
        }
      });
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return base;
  }

  function saveFunnel(data) {
    data.lastUpdatedAt = Date.now();
    safeSet(LS_FUNNEL, JSON.stringify(data));
    return data;
  }

  function recordEvent(eventName, meta) {
    const f = loadFunnel();
    if (eventName === 'session_start') {
      f.sessions += 1;
    } else if (eventName === 'battle_start') {
      f.battlesStarted += 1;
      if (!_sessionFirstBattleRecorded) {
        _sessionFirstBattleRecorded = true;
        f.firstBattleSessions += 1;
        const elapsed = Math.max(100, Math.min(300000, (meta && Number(meta.elapsedMs)) || (Date.now() - SESSION_BOOT_TS)));
        f.firstBattleTotalMs += elapsed;
      }
    } else if (eventName === 'battle_win') {
      f.battlesWon += 1;
      if (meta && meta.isBoss) f.bossesSlain += 1;
    } else if (eventName === 'expedition_settled') {
      f.expeditionsSettled += 1;
    } else if (eventName === 'prestige_reset') {
      f.prestigeResets += 1;
    }
    return saveFunnel(f);
  }

  function resetFunnel() {
    _sessionFirstBattleRecorded = false;
    return saveFunnel(defaultFunnel());
  }

  function getFunnelSummary() {
    const f = loadFunnel();
    const denom = Math.max(1, f.sessions);
    const avgFirstBattleMs = f.firstBattleSessions > 0
      ? Math.round(f.firstBattleTotalMs / f.firstBattleSessions)
      : 0;
    const pct = function (num) {
      return Math.min(100, Math.round((num / denom) * 100));
    };
    return {
      raw: f,
      avgFirstBattleMs: avgFirstBattleMs,
      steps: [
        { id: 'sessions', labelZh: '启动会话', labelEn: 'Sessions Started', count: f.sessions, ratePct: f.sessions > 0 ? 100 : 0 },
        { id: 'first_battle', labelZh: '首战开打', labelEn: 'First Battle Entered', count: f.firstBattleSessions, ratePct: pct(f.firstBattleSessions) },
        { id: 'battle_win', labelZh: '战斗获胜', labelEn: 'Battles Won', count: f.battlesWon, ratePct: pct(Math.min(f.sessions, f.battlesWon)) },
        { id: 'boss_slain', labelZh: '斩杀首领', labelEn: 'Bosses Slain', count: f.bossesSlain, ratePct: pct(Math.min(f.sessions, f.bossesSlain)) },
        { id: 'prestige', labelZh: '荣耀转生', labelEn: 'Prestige Resets', count: f.prestigeResets, ratePct: pct(Math.min(f.sessions, f.prestigeResets)) },
      ],
    };
  }

  function hasUnreadChangelog() {
    return safeGet(LS_SEEN_VER) !== CURRENT_VERSION;
  }

  function markChangelogSeen() {
    safeSet(LS_SEEN_VER, CURRENT_VERSION);
    updateBadgeVisual();
  }

  function updateBadgeVisual() {
    if (typeof document === 'undefined') return;
    const btn = document.getElementById('btnOpenChangelogFunnel');
    if (!btn) return;
    const en = _isCfEn();
    const unread = hasUnreadChangelog();
    const lbl = en ? '📜 Log/Stats' : '📜 日志/统计';
    btn.innerHTML = unread
      ? lbl + ' <span style="display:inline-block;padding:1px 5px;border-radius:99px;background:#f43f5e;color:#fff;font-size:10px;font-weight:900;margin-left:3px;">NEW</span>'
      : lbl + ' (' + CURRENT_VERSION + ')';
  }

  let _activeTab = 'changelog';

  function renderModalContent() {
    if (typeof document === 'undefined') return;
    const en = _isCfEn();
    const body = document.getElementById('ddChangelogFunnelBody');
    const tabLog = document.getElementById('ddTabChangelog');
    const tabFun = document.getElementById('ddTabFunnel');
    const titleEl = document.getElementById('ddChangelogModalTitle');
    if (!body) return;

    if (titleEl) {
      titleEl.textContent = en
        ? ('📜 Changelog & Local Stats (' + CURRENT_VERSION + ')')
        : ('📜 版本日志 & 本地漏斗 (' + CURRENT_VERSION + ')');
    }
    if (tabLog) {
      tabLog.className = 'q-btn ' + (_activeTab === 'changelog' ? 'q-btn-gold' : '');
      tabLog.textContent = en ? '📜 Changelog' : '📜 更新日志';
      tabLog.setAttribute('aria-selected', _activeTab === 'changelog' ? 'true' : 'false');
    }
    if (tabFun) {
      tabFun.className = 'q-btn ' + (_activeTab === 'funnel' ? 'q-btn-gold' : '');
      tabFun.textContent = en ? '📊 Local Funnel' : '📊 本地漏斗统计';
      tabFun.setAttribute('aria-selected', _activeTab === 'funnel' ? 'true' : 'false');
    }
    const closeBtnNow = document.getElementById('btnCloseChangelogFunnel');
    if (closeBtnNow) {
      closeBtnNow.setAttribute('aria-label', en ? 'Close' : '关闭');
      closeBtnNow.setAttribute('title', en ? 'Close' : '关闭');
    }

    if (_activeTab === 'changelog') {
      body.innerHTML = CHANGELOG_ENTRIES.map(function (entry) {
        const list = en ? (entry.itemsEn || entry.itemsZh) : entry.itemsZh;
        const lis = list.map(function (t) {
          return '<li style="margin:4px 0;line-height:1.45;color:#e2e8f0;">' + t + '</li>';
        }).join('');
        return (
          '<div style="padding:11px 12px;margin-bottom:10px;border-radius:12px;background:rgba(255,255,255,0.05);border:1px solid rgba(168,85,247,0.34);">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
              '<span style="padding:2px 8px;border-radius:99px;background:#7c3aed;color:#fff;font-weight:900;font-size:11.5px;">' + entry.version + '</span>' +
              '<span style="padding:2px 7px;border-radius:99px;background:rgba(250,204,21,0.18);color:#fde047;font-weight:800;font-size:11px;">' + (en ? (entry.tagEn || entry.tag) : entry.tag) + '</span>' +
              '<strong style="font-size:13.5px;color:#fff;">' + (en ? (entry.titleEn || entry.titleZh) : entry.titleZh) + '</strong>' +
            '</div>' +
            '<ul style="margin:0;padding-left:18px;font-size:12px;">' + lis + '</ul>' +
          '</div>'
        );
      }).join('');
    } else {
      const sum = getFunnelSummary();
      const f = sum.raw;
      const avgSec = sum.avgFirstBattleMs > 0 ? (sum.avgFirstBattleMs / 1000).toFixed(1) + 's' : (en ? 'N/A' : '暂无');
      const bars = sum.steps.map(function (st) {
        return (
          '<div style="margin-bottom:9px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:12px;color:#e2e8f0;margin-bottom:4px;">' +
              '<span>' + (en ? (st.labelEn || st.labelZh) : st.labelZh) + '</span>' +
              '<span style="font-weight:800;color:#fde68a;">' + st.count + (en ? ' (' : ' 次 (') + st.ratePct + '%)</span>' +
            '</div>' +
            '<div style="height:10px;border-radius:99px;background:rgba(255,255,255,0.10);overflow:hidden;">' +
              '<div style="height:100%;width:' + st.ratePct + '%;background:linear-gradient(90deg,#8b5cf6,#ec4899);border-radius:99px;"></div>' +
            '</div>' +
          '</div>'
        );
      }).join('');
      body.innerHTML =
        '<div style="padding:10px 12px;border-radius:12px;background:rgba(16,185,129,0.12);border:1px solid rgba(52,211,153,0.35);font-size:12px;color:#a7f3d0;margin-bottom:12px;">' +
          (en
            ? '🔒 100% Local Anonymous Stats: stored only in your browser localStorage — zero network requests, zero tracking.'
            : '🔒 100% 本地匿名统计：仅保存在当前浏览器 localStorage，零网络请求、零隐私上报。') +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:12px;">' +
          '<div style="padding:9px;border-radius:10px;background:rgba(255,255,255,0.05);text-align:center;"><div style="font-size:11px;color:#cbd5e1;">' + (en ? 'Avg Time to 1st Battle' : '平均进首战耗时') + '</div><div style="font-size:16px;font-weight:900;color:#fde047;">' + avgSec + '</div></div>' +
          '<div style="padding:9px;border-radius:10px;background:rgba(255,255,255,0.05);text-align:center;"><div style="font-size:11px;color:#cbd5e1;">' + (en ? 'Total Battles' : '累计战斗场次') + '</div><div style="font-size:16px;font-weight:900;color:#93c5fd;">' + f.battlesStarted + '</div></div>' +
          '<div style="padding:9px;border-radius:10px;background:rgba(255,255,255,0.05);text-align:center;"><div style="font-size:11px;color:#cbd5e1;">' + (en ? 'Expeditions Settled' : '远征结算次数') + '</div><div style="font-size:16px;font-weight:900;color:#86efac;">' + f.expeditionsSettled + '</div></div>' +
        '</div>' +
        '<div style="padding:11px 12px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);margin-bottom:12px;">' +
          '<div style="font-weight:900;font-size:13px;color:#f5f0ff;margin-bottom:8px;">' + (en ? '📊 5-Step Core Funnel' : '📊 5 步核心转化漏斗') + '</div>' +
          bars +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end;">' +
          '<button type="button" id="btnResetLocalFunnel" class="q-btn q-btn-coral" style="min-height:44px;min-width:136px;font-size:12.5px;">' + (en ? '🗑️ Clear Local Stats' : '🗑️ 清空本地统计') + '</button>' +
        '</div>';

      const resetBtn = document.getElementById('btnResetLocalFunnel');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.68 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          const isEnNow = _isCfEn();
          const doReset = function () {
            resetFunnel();
            renderModalContent();
          };
          if (typeof global.openConfirmModal === 'function') {
            global.openConfirmModal(
              isEnNow ? '🗑️ Clear Local Telemetry?' : '🗑️ 确认清空本地统计？',
              isEnNow
                ? 'This clears local funnel counters (battles, expeditions, sessions). Your game save is unaffected.'
                : '将清空本地游玩转化统计（战斗场次、远征结算与会话计数），不影响游戏存档。',
              doReset
            );
          } else {
            doReset();
          }
        });
      }
    }
  }

  function ensureModalDom() {
    if (typeof document === 'undefined') return null;
    let modal = document.getElementById('ddChangelogFunnelModal');
    if (modal) return modal;

    const en = _isCfEn();
    modal = document.createElement('div');
    modal.id = 'ddChangelogFunnelModal';
    modal.className = 'modal-backdrop hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'ddChangelogModalTitle');
    modal.style.cssText = 'position:fixed;inset:0;z-index:1200;background:rgba(8,6,18,0.82);display:flex;align-items:center;justify-content:center;padding:12px;';
    modal.innerHTML =
      '<div style="width:min(560px,96vw);max-height:86vh;display:flex;flex-direction:column;border-radius:16px;background:linear-gradient(160deg,#1a1233 0%,#100b22 100%);border:1.5px solid rgba(168,85,247,0.55);color:#f8fafc;overflow:hidden;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 14px;border-bottom:1px solid rgba(255,255,255,0.12);">' +
          '<strong id="ddChangelogModalTitle" style="font-size:15px;color:#fde68a;">' + (en ? ('📜 Changelog & Local Stats (' + CURRENT_VERSION + ')') : ('📜 版本日志 & 本地漏斗 (' + CURRENT_VERSION + ')')) + '</strong>' +
          '<button type="button" id="btnCloseChangelogFunnel" class="q-btn q-btn-coral" aria-label="' + (en ? 'Close' : '关闭') + '" title="' + (en ? 'Close' : '关闭') + '" style="min-height:44px;min-width:44px;padding:0 12px;"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>' +
        '</div>' +
        '<div role="tablist" style="display:flex;gap:8px;padding:10px 14px 6px;">' +
          '<button type="button" role="tab" aria-selected="true" id="ddTabChangelog" class="q-btn q-btn-gold" style="min-height:44px;flex:1;font-size:12.5px;">' + (en ? '📜 Changelog' : '📜 更新日志') + '</button>' +
          '<button type="button" role="tab" aria-selected="false" id="ddTabFunnel" class="q-btn" style="min-height:44px;flex:1;font-size:12.5px;">' + (en ? '📊 Local Funnel' : '📊 本地漏斗统计') + '</button>' +
        '</div>' +
        '<div id="ddChangelogFunnelBody" style="padding:10px 14px 14px;overflow-y:auto;flex:1;"></div>' +
      '</div>';
    document.body.appendChild(modal);

    document.getElementById('btnCloseChangelogFunnel').addEventListener('click', function () {
      try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.62 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      closeModal();
    });
    document.getElementById('ddTabChangelog').addEventListener('click', function () {
      try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.65 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      _activeTab = 'changelog';
      renderModalContent();
    });
    document.getElementById('ddTabFunnel').addEventListener('click', function () {
      try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.65 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      _activeTab = 'funnel';
      renderModalContent();
    });
    modal.addEventListener('click', function (ev) {
      if (ev.target === modal) closeModal();
    });
    return modal;
  }

  function openModal(tab) {
    if (tab === 'changelog' || tab === 'funnel') _activeTab = tab;
    const modal = ensureModalDom();
    if (!modal) return;
    markChangelogSeen();
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    renderModalContent();
  }

  function closeModal() {
    if (typeof document === 'undefined') return;
    const modal = document.getElementById('ddChangelogFunnelModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.style.display = 'none';
    }
  }

  function mountSettingsEntryButton() {
    if (typeof document === 'undefined') return;
    const bar = document.getElementById('settingsSaveActions');
    if (!bar || document.getElementById('btnOpenChangelogFunnel')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnOpenChangelogFunnel';
    btn.className = 'q-btn q-btn-gold';
    btn.style.cssText = 'min-height:44px;min-width:124px;font-size:12px;';
    btn.addEventListener('click', function () {
      try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      openModal('changelog');
    });
    bar.appendChild(btn);
    updateBadgeVisual();
  }

  function boot() {
    recordEvent('session_start');
    if (typeof document !== 'undefined') {
      mountSettingsEntryButton();
      ['btnLangHamlet', 'btnLangStage', 'btnLangEquip'].forEach(function (id) {
        const langBtn = document.getElementById(id);
        if (langBtn) {
          langBtn.addEventListener('click', function () {
            if (typeof setTimeout === 'function') setTimeout(updateBadgeVisual, 60);
          });
        }
      });
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('sanctuary:lang_change', function () {
          updateBadgeVisual();
        });
      }
      if (typeof global.addEventListener === 'function') {
        global.addEventListener('dd:lang-changed', function () {
          updateBadgeVisual();
          const m = document.getElementById('ddChangelogFunnelModal');
          if (m && !m.classList.contains('hidden')) renderModalContent();
        });
      }
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  }

  const api = {
    CURRENT_VERSION: CURRENT_VERSION,
    CHANGELOG_ENTRIES: CHANGELOG_ENTRIES,
    loadFunnel: loadFunnel,
    recordEvent: recordEvent,
    resetFunnel: resetFunnel,
    getFunnelSummary: getFunnelSummary,
    hasUnreadChangelog: hasUnreadChangelog,
    markChangelogSeen: markChangelogSeen,
    openModal: openModal,
    closeModal: closeModal,
  };

  global.DDChangelogFunnel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
