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
      if (root && root.G && typeof root.G.lang === 'string') return root.G.lang === 'en';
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
    } catch (_) {}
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
    } catch (_) {}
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
      try { fab.focus(); } catch (_) {}
    }

    fab.addEventListener('click', function () {
      var sm = document.getElementById('settingsModal'); if (sm) sm.classList.add('hidden');
      syncFeedbackLang();
      statusEl.textContent = '';
      modal.classList.add('open');
      setTimeout(function () { try { textEl.focus(); } catch (_) {} }, 50);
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

/* === MODULE: dd_rpg/dd_onboarding_coach.js === */
/* Overload Chibi-Dungeon — M12/W3-POST First-3-Minute Contextual Onboarding Coach
 * Non-blocking, zero backdrop-filter, >=44px touch targets, bilingual ZH/EN.
 * Guides new players through: (1) Party & Ranks, (2) Skill Rank Pips & Reposition,
 * (3) Stress 100/200 & Death's Door, (4) Skill Mastery & 2-Stage Branch Awakening,
 * (5) Overload Resonance Chain & Weekly Abyssal Bounties (W3-POST),
 * plus live 1-line contextual micro-hints on disabled Rank skills, Misaligned pills, Resonance & Bounties.
 */
(function (global) {
  'use strict';
  var hasWindow = typeof window !== 'undefined';
  var hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_ONBOARD_COACH_LOADED__) return;
  if (hasWindow) window.__DD_ONBOARD_COACH_LOADED__ = true;

  var STORAGE_KEY = 'overload_dd_onboard_v1';

  var STEPS = [
    {
      id: 'party_ranks',
      badgeZh: '新手速览 1/6 · 站位编队',
      badgeEn: 'Guide 1/6 · Party & Ranks',
      titleZh: '前排 R1 → 后排 R4：先看「⚠️错位」再出征',
      titleEn: 'Front R1 → Back R4: Check Misaligned Heroes',
      bodyZh: '小队从右到左依次为前排 1 号位至后排 4 号位。前排坦克站 R1/R2、远程/辅助站 R3/R4，点击卡片可快速调整站位，准备好就点「⚔️ 出征远征」。',
      bodyEn: 'Your 4-hero line runs Rank 1 (front-right) to Rank 4 (back-left). Keep tanks in R1–R2 and ranged/support in R3–R4, then tap Embark Expedition.'
    },
    {
      id: 'combat_pips',
      badgeZh: '新手速览 2/6 · 技能圆点',
      badgeEn: 'Guide 2/6 · Skill Rank Pips',
      titleZh: '金点 = 释放站位 · 红/绿点 = 可打/可奶目标',
      titleEn: 'Gold Dots = Launch Ranks · Red/Green = Targets',
      bodyZh: '每个技能下方的金色圆点代表英雄必须站的位置，红色/绿色圆点代表可命中的敌人或队友。若技能标着「站位」变灰，点「前进/后退」换位即可释放！',
      bodyEn: 'Gold dots under a skill show where the hero must stand; Red/Green dots show valid enemy/ally targets. If a skill shows "Rank", tap Move Fwd/Back first.'
    },
    {
      id: 'stress_dd',
      badgeZh: '新手速览 3/6 · 压力与死门',
      badgeEn: 'Guide 3/6 · Stress & Death\'s Door',
      titleZh: '压力 100 触发决心 · 0 血进入「死门」不秒死',
      titleEn: '100 Stress = Resolve Test · 0 HP = Death\'s Door',
      bodyZh: '压力满 100 会触发决心检定（随机觉醒美德强增益或折磨减益），达 200 才触发心脏骤停。HP 归 0 时先进入「死门」状态，及时抬血或回城酒馆/修道院即可救回。',
      bodyEn: 'At 100 Stress a hero rolls Resolve (Virtue buff or Affliction); 200 Stress causes Heart Attack. Reaching 0 HP enters Death\'s Door instead of instant death—heal them back up!'
    },
    {
      id: 'branch_awaken',
      badgeZh: '新手速览 4/6 · 流派觉醒',
      badgeEn: 'Guide 4/6 · Branch Awakening',
      titleZh: '战斗攒技能熟练度 → 公会解锁 5→25 流派重构',
      titleEn: 'Build Skill Mastery → Unlock 5→25 Branches',
      bodyZh: '战斗中频繁施放核心技能会自动累积熟练度。回城后打开「📜 冒险者公会」，达标即可习得一阶（5分支整组重构）与二阶（25种终极流派 + 专属被动）！',
      bodyEn: 'Casting core skills in combat builds Mastery automatically. Visit the Adventurer Guild in town to unlock Stage 1 (5 full-kit branches) and Stage 2 (25 master builds + passives).'
    },
    {
      id: 'resonance_bounty',
      badgeZh: '新手速览 5/6 · 共振链与周悬赏',
      badgeEn: 'Guide 5/6 · Resonance & Bounties',
      titleZh: '叠满 5 层共振触发连锁爆发 · 接周悬赏领矿石',
      titleEn: 'Stack 5 Resonance for Chain Burst · Claim Bounties',
      bodyZh: '连续触发元素反应可累积「超载共振链」，叠至 5 层自动引爆全队增伤与减压；回城在「🗺️ 7大远征」勾选每周深渊悬赏，通关即领额外锻造矿石与金币！',
      bodyEn: 'Chaining elemental reactions builds Overload Resonance; at 5 stacks it unleashes a party burst & stress relief. Pick Weekly Abyssal Bounties in Expeditions for bonus Forge Ore & Gold!'
    },
    {
      id: 'eq_pyramid_implicits',
      badgeZh: '新手速览 6/6 · 双轨装备与首领基底',
      badgeEn: 'Guide 6/6 · Gear Pyramid & Implicits',
      titleZh: '镇锻套装强化 + 首领掉落基底 = 三大终局路线',
      titleEn: 'Crafted Sets + Boss Implicits = 3 Endgame Routes',
      bodyZh: '城镇铁匠铺打造并强化至 +3/+5 激活套装与淬炼里程碑；7 大区域首领掉落自带 21 种专属「首领基底」与动态品质分，可自由走纯套装、6+2+2 混搭天花板或多区神话散件路线！',
      bodyEn: 'Forge & enhance town gear to +3/+5 for set milestones; 7 Regional Bosses drop gear with 21 unique Boss Implicits & dynamic roll %, enabling Pure Set, 6+2+2 Hybrid, or Rainbow Mythic builds!'
    }
  ];

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            step: Math.max(0, Math.min(STEPS.length - 1, Number(parsed.step) || 0)),
            dismissed: !!parsed.dismissed,
            seen: parsed.seen && typeof parsed.seen === 'object' ? parsed.seen : {}
          };
        }
      }
    } catch (_) {}
    return { step: 0, dismissed: true, seen: {} };
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (_) {}
  }

  function isEnglish() {
    try {
      if (hasDoc) {
        var ids = ['btnLangHamlet', 'btnLangStage', 'btnLangEquip', 'btnLangToggle'];
        for (var i = 0; i < ids.length; i++) {
          var btn = document.getElementById(ids[i]);
          if (btn && /中文|ZH/i.test(btn.textContent || '')) return true;
        }
      }
      if (typeof localStorage !== 'undefined') {
        var rawSave = localStorage.getItem('overload_dd_rpg_save_v1');
        if (rawSave && rawSave.indexOf('"lang":"en"') !== -1) return true;
      }
    } catch (_) {}
    return false;
  }

  function injectStyles() {
    if (!hasDoc || document.getElementById('ddOnboardCoachStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddOnboardCoachStyle';
    style.textContent =
      '#ddCoachCard{position:fixed;top:66px;right:14px;left:auto;bottom:auto;z-index:8890;width:min(312px,calc(100vw - 28px));' +
      'background:#161326;border:1.5px solid rgba(250,204,21,0.58);border-radius:14px;padding:11px 13px;' +
      'color:#efe9ff;font:500 12.5px/1.48 system-ui,-apple-system,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,0.58);}' +
      '#ddCoachCard.hidden{display:none!important;}' +
      '#ddCoachTop{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;}' +
      '#ddCoachBadge{font-size:11px;font-weight:800;color:#fde047;letter-spacing:0.2px;}' +
      '#ddCoachSkip{min-width:44px;min-height:44px;margin:-10px -8px -10px 0;padding:0 10px;border:none;' +
      'background:transparent;color:#a89ec9;font-size:12px;font-weight:700;cursor:pointer;border-radius:10px;}' +
      '#ddCoachSkip:hover{color:#fff;background:rgba(255,255,255,0.08);}' +
      '#ddCoachTitle{font-size:13px;font-weight:900;color:#fff7d6;margin-bottom:4px;}' +
      '#ddCoachBody{font-size:12px;color:#d6cef0;margin-bottom:9px;}' +
      '#ddCoachFoot{display:flex;align-items:center;justify-content:space-between;gap:8px;}' +
      '#ddCoachDots{display:flex;gap:5px;align-items:center;}' +
      '.dd-coach-dot{width:8px;height:8px;border-radius:999px;background:rgba(255,255,255,0.22);border:none;padding:0;cursor:pointer;}' +
      '.dd-coach-dot.active{width:18px;background:#facc15;}' +
      '#ddCoachBtns{display:flex;gap:6px;}' +
      '.dd-coach-btn{min-width:44px;min-height:44px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.18);' +
      'background:#262040;color:#f3eeff;font:700 12px/1 system-ui,sans-serif;cursor:pointer;}' +
      '.dd-coach-btn.primary{background:#facc15;color:#1a132c;border-color:#fde047;}' +
      '#ddCoachReopen{position:static;min-width:40px;min-height:36px;padding:0 11px;' +
      'border-radius:999px;border:1px solid rgba(167,139,250,0.55);background:#171327;color:#ddd6fe;' +
      'font:700 12px/1 system-ui,sans-serif;cursor:pointer;display:none;align-items:center;gap:5px;box-shadow:0 2px 8px rgba(0,0,0,0.35);white-space:nowrap;}' +
      '#ddCoachReopen.visible{display:inline-flex;}' +
      '#ddCoachToast{position:fixed;left:50%;top:56px;transform:translateX(-50%);z-index:8910;max-width:min(420px,calc(100vw - 24px));' +
      'background:#1b1530;border:1.5px solid #facc15;border-radius:999px;padding:7px 14px;color:#fef08a;' +
      'font:700 12px/1.35 system-ui,-apple-system,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,0.55);pointer-events:none;opacity:0;transition:opacity 0.2s ease;}' +
      '#ddCoachToast.show{opacity:1;}' +
      '@media (max-width:640px){#ddCoachCard{left:8px;right:8px;top:auto;bottom:max(10px,env(safe-area-inset-bottom));width:auto;padding:9px 11px;}#ddCoachTitle{font-size:12.5px;}#ddCoachBody{font-size:11.5px;margin-bottom:7px;}}' +
      '@media (max-height:450px){#ddCoachCard{left:8px;right:auto;top:auto;bottom:8px;width:min(300px,calc(100vw - 16px));max-height:150px;overflow-y:auto;padding:8px 10px;}}' +
      '@media (prefers-reduced-motion:reduce){#ddCoachToast{transition:none!important;}}';
    document.head.appendChild(style);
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
    if (global.__ddOnboardingCoachInit) return;
    global.__ddOnboardingCoachInit = true;
    if (!hasDoc) return;
    try {
      injectStyles();
      var state = loadState();

      var card = document.createElement('aside');
      card.id = 'ddCoachCard';
      card.setAttribute('aria-live', 'polite');
      card.innerHTML =
        '<div id="ddCoachTop">' +
          '<span id="ddCoachBadge"></span>' +
          '<button type="button" id="ddCoachSkip"></button>' +
        '</div>' +
        '<div id="ddCoachTitle"></div>' +
        '<div id="ddCoachBody"></div>' +
        '<div id="ddCoachFoot">' +
          '<div id="ddCoachDots"></div>' +
          '<div id="ddCoachBtns">' +
            '<button type="button" class="dd-coach-btn" id="ddCoachPrev"></button>' +
            '<button type="button" class="dd-coach-btn primary" id="ddCoachNext"></button>' +
          '</div>' +
        '</div>';

      var reopen = document.createElement('button');
      reopen.type = 'button';
      reopen.id = 'ddCoachReopen';

      var toast = document.createElement('div');
      toast.id = 'ddCoachToast';
      toast.setAttribute('role', 'status');

      document.body.appendChild(card);
      ensureTopUtilBar().appendChild(reopen);
      document.body.appendChild(toast);

      var toastTimer = null;
      function showMicroHint(zh, en) {
        toast.textContent = isEnglish() ? en : zh;
        toast.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
          toast.classList.remove('show');
        }, 3200);
      }

      var elBadge = document.getElementById('ddCoachBadge');
      var elSkip = document.getElementById('ddCoachSkip');
      var elTitle = document.getElementById('ddCoachTitle');
      var elBody = document.getElementById('ddCoachBody');
      var elDots = document.getElementById('ddCoachDots');
      var elPrev = document.getElementById('ddCoachPrev');
      var elNext = document.getElementById('ddCoachNext');

      function render() {
        var en = isEnglish();
        var s = STEPS[state.step] || STEPS[0];
        elBadge.textContent = en ? s.badgeEn : s.badgeZh;
        elSkip.textContent = en ? 'Skip' : '跳过';
        elTitle.textContent = en ? s.titleEn : s.titleZh;
        elBody.textContent = en ? s.bodyEn : s.bodyZh;
        elPrev.textContent = en ? 'Back' : '上一步';
        elPrev.style.display = state.step > 0 ? '' : 'none';
        elNext.textContent = state.step < STEPS.length - 1
          ? (en ? 'Next →' : '下一步 →')
          : (en ? 'Got it ✓' : '我懂了 ✓');
        reopen.textContent = en ? '💡 Tips' : '💡 引导';

        var _dotSig = String(state.step) + '|' + String(STEPS.length);
        if (elDots.getAttribute('data-coach-sig') !== _dotSig) {
          elDots.setAttribute('data-coach-sig', _dotSig);
          elDots.innerHTML = '';
        for (var i = 0; i < STEPS.length; i++) {
          (function (idx) {
            var d = document.createElement('button');
            d.type = 'button';
            d.className = 'dd-coach-dot' + (idx === state.step ? ' active' : '');
            d.setAttribute('aria-label', 'Step ' + (idx + 1));
            d.onclick = function () {
              state.step = idx;
              saveState(state);
              render();
            };
            elDots.appendChild(d);
          })(i);
        }
        }

        if (state.dismissed) {
          card.classList.add('hidden');
          reopen.classList.add('visible');
        } else {
          card.classList.remove('hidden');
          reopen.classList.remove('visible');
        }
      }

      elSkip.onclick = function () {
        state.dismissed = true;
        saveState(state);
        render();
      };

      elPrev.onclick = function () {
        if (state.step > 0) {
          state.step -= 1;
          saveState(state);
          render();
        }
      };

      elNext.onclick = function () {
        if (state.step < STEPS.length - 1) {
          state.seen[STEPS[state.step].id] = true;
          state.step += 1;
        } else {
          state.seen[STEPS[state.step].id] = true;
          state.dismissed = true;
        }
        saveState(state);
        render();
      };

      reopen.onclick = function () {
        var sm = document.getElementById('settingsModal'); if (sm) sm.classList.add('hidden');
        state.dismissed = false;
        saveState(state);
        render();
      };

      // Live contextual micro-hints (Ranks, Misaligned, Resonance Chain & Weekly Bounties)
      document.addEventListener('click', function (ev) {
        try {
          var tgt = ev && ev.target;
          if (!tgt || !tgt.closest) return;
          if (tgt.closest('.sk-cd-badge.is-rank')) {
            showMicroHint(
              '💡 站位不符：点「前进 / 后退」调整至技能下方金色圆点标示的站位即可释放！',
              '💡 Rank mismatch: tap Move Fwd/Back to match the Gold rank dots under this skill!'
            );
          } else if (tgt.closest('.rank-warn-pill')) {
            showMicroHint(
              '💡 英雄错位：将该英雄换到推荐站位（R1-R2前排 / R3-R4后排）可解锁全部核心技能！',
              '💡 Misaligned: swap this hero to their preferred ranks (R1–R2 front / R3–R4 back)!'
            );
          } else if (tgt.closest('.dd-resonance-pill')) {
            showMicroHint(
              '⚡ 超载共振链：连续触发元素反应叠至 5 层，自动爆发全队增伤并缓解压力！',
              '⚡ Overload Resonance: chain elemental reactions to 5 stacks for an automatic party burst & stress relief!'
            );
          } else if (tgt.closest('.dd-bounty-btn')) {
            showMicroHint(
              '📜 每周深渊悬赏：完成当前悬赏目标可领取额外锻造矿石与金币！',
              '📜 Weekly Abyssal Bounty: complete the active contract to earn bonus Forge Ore & Gold!'
            );
          }
        } catch (_) {}
      }, true);

      var lastLang = isEnglish();
      var _coachTickBusy = false;
      var timer = setInterval(function () {
        if (_coachTickBusy || (typeof document !== 'undefined' && document.hidden)) return;
        _coachTickBusy = true;
        try {
          var curLang = isEnglish();
          if (curLang !== lastLang) {
            lastLang = curLang;
            render();
          }
          if (state.dismissed) return;
          var dungeonEl = document.getElementById('dungeonView');
          var inDungeon = !!(dungeonEl && !dungeonEl.classList.contains('hidden'));
          var guildSec = document.getElementById('tabGuild');
          var inGuild = !!(guildSec && guildSec.classList.contains('active'));

          if (inDungeon && state.step === 0 && !state.seen.combat_pips) {
            state.seen.party_ranks = true;
            state.step = 1;
            saveState(state);
            render();
          } else if (inDungeon && state.step === 1 && !state.seen.stress_dd) {
            var stressFill = document.querySelector('.stress-fill, .u-stress-fill, [data-stress-fill], .unit-bars .bar-stress');
            if (stressFill && parseFloat(stressFill.style.width || '0') > 0) {
              state.seen.combat_pips = true;
              state.step = 2;
              saveState(state);
              render();
            }
          } else if (inGuild && state.step < 3 && !state.seen.branch_awaken) {
            state.step = 3;
            saveState(state);
            render();
          }
        } catch (_) {} finally { _coachTickBusy = false; }
      }, 900);

      var _sessionTipsSeen = Object.create(null);
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('combat:boss_phase2', function () {
          var t = resolveContextualTip('first_boss_phase2', { seenMap: _sessionTipsSeen });
          if (t) showMicroHint(t.titleZh + '：' + t.bodyZh, t.titleEn + ': ' + t.bodyEn);
        });
        global.DDEvents.on('combat:deaths_door', function () {
          var t = resolveContextualTip('first_deaths_door', { seenMap: _sessionTipsSeen });
          if (t) showMicroHint(t.titleZh + '：' + t.bodyZh, t.titleEn + ': ' + t.bodyEn);
        });
      }

      var _cleanupCoach = function () {
        clearInterval(timer);
        if (toastTimer) clearTimeout(toastTimer);
      };
      window.addEventListener('beforeunload', _cleanupCoach);
      window.addEventListener('pagehide', _cleanupCoach);

      render();
    } catch (_) {}
  }

  var CONTEXTUAL_PRO_TIPS = Object.freeze({
    first_veteran: {
      id: 'first_veteran',
      titleZh: '老兵难度进阶提示',
      titleEn: 'Veteran Tier Tip',
      bodyZh: '老兵起敌人抗性与压力伤害显著提升，出征前建议强化主力武器至 +2 并带齐区域解控补给。',
      bodyEn: 'Veteran enemies hit harder on stress & resists — enhance key weapons to +2 and pack regional cures.'
    },
    first_champion: {
      id: 'first_champion',
      titleZh: '冠军难度与 Boss 基底',
      titleEn: 'Champion & Boss Implicits',
      bodyZh: '冠军区 Boss 拥有二阶段蓄力与专属区域基底掉落，建议编入至少 1 名护卫/打断与 1 名稳定减压英雄。',
      bodyEn: 'Champion Bosses telegraph Phase 2 and drop Regional Implicits — bring a Guard/Stun and a Stress Healer.'
    },
    first_boss_phase2: {
      id: 'first_boss_phase2',
      titleZh: '⚠ Boss 二阶段蓄力反制',
      titleEn: '⚠ Boss Phase-2 Counter',
      bodyZh: 'Boss 亮起蓄力预警时，优先使用眩晕/守护/破甲打断或减伤，避免全队吃满爆发进入死门。',
      bodyEn: 'When a Boss telegraphs Phase 2, prioritize Stun, Guard, or Sunder to mitigate the burst.'
    },
    first_triple_reaction: {
      id: 'first_triple_reaction',
      titleZh: '⚡ 三元素终极反应触发！',
      titleEn: '⚡ Triple Reaction Triggered!',
      bodyZh: '先手锚点元素决定反应分支；打开右上「元素图鉴」可查看本队可触发的全部 48 种反应配方。',
      bodyEn: 'Your anchor element steers the branch — check the Reaction Codex for all 48 Dual & Triple formulas.'
    },
    first_boss_implicit: {
      id: 'first_boss_implicit',
      titleZh: '👑 区域 Boss 专属基底',
      titleEn: '👑 Regional Boss Implicit',
      bodyZh: '同名区域基底全队仅生效 1 次（不叠加），混搭不同大区的 Boss 基底可最大化阵容协同。',
      bodyEn: 'Identical Regional Boss Implicits do not stack — mix implicits from different regions for peak synergy.'
    },
    first_deaths_door: {
      id: 'first_deaths_door',
      titleZh: '☠ 死门急救法则',
      titleEn: "☠ Death's Door Rule",
      bodyZh: '生命归零后不会立刻阵亡，但再次受击有致死检定；任何 1 点治疗即可立刻脱离死门状态！',
      bodyEn: "At 0 HP a hero enters Death's Door — any 1 HP heal immediately lifts them out of lethal danger!"
    },
    low_torch_darkness: {
      id: 'low_torch_darkness',
      titleZh: '🕯 低火把暗境风险与收益',
      titleEn: '🕯 Low-Torch Risk & Reward',
      bodyZh: '火把低于 25 会提升暴击与战利品掉落，但压力与敌方伤害同步飙升，注意随时补火或准备决意检定。',
      bodyEn: 'Below 25 Torch boosts crit & loot, but enemy damage and stress surge — relight or brace for Resolve.'
    },
    dual_route_gear_pyramid: {
      id: 'dual_route_gear_pyramid',
      titleZh: '⚒️ 双轨装备金字塔指南',
      titleEn: '⚒️ Dual-Route Gear Pyramid',
      bodyZh: '城镇锻造 +5 拥有最高基础白字并直接凑套装，Boss 神话自带独特区域基底；6件套+2件秘法注魂+2圣物为混搭天花板。',
      bodyEn: 'Crafted +5 offers peak base stats & set count, while Boss Mythics carry unique Regional Implicits. Mix 6pc + 2 Infused + 2 Relics for endgame ceiling.'
    },
    soul_infuse_cap_rule: {
      id: 'soul_infuse_cap_rule',
      titleZh: '🔮 秘法注魂上限（每英雄 2 件）',
      titleEn: '🔮 Soul Infuse Cap (2 per Hero)',
      bodyZh: '每位英雄最多穿戴 2 件秘法注魂装备，但 Boss 原生掉落件数不限；换装前留意套装阈值与同名基底不叠加规则。',
      bodyEn: 'Each hero can equip up to 2 Soul-Infused items (unlimited native Boss drops); watch set breakpoints & non-stacking implicits.'
    },
    high_party_stress_recovery: {
      id: 'high_party_stress_recovery',
      titleZh: '🍺 高压休整与疗养院排程',
      titleEn: '🍺 High-Stress Tavern & Sanitarium Plan',
      bodyZh: '英雄压力超过 65 极易在远征中触发折磨，出征前优先安排酒馆减压或在营地使用减压技能。',
      bodyEn: 'Heroes above 65 Stress risk Affliction mid-run — schedule Tavern relief or camp stress-heal before embarking.'
    }
  });

  function resolveContextualTip(eventType, opts) {
    if (typeof eventType !== 'string' || !Object.prototype.hasOwnProperty.call(CONTEXTUAL_PRO_TIPS, eventType)) {
      return null;
    }
    var seen = (opts && opts.seenMap && typeof opts.seenMap === 'object') ? opts.seenMap : null;
    if (seen && seen[eventType]) return null;
    if (seen) seen[eventType] = true;
    var spec = CONTEXTUAL_PRO_TIPS[eventType];
    var en = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    return {
      id: spec.id,
      title: en ? spec.titleEn : spec.titleZh,
      body: en ? spec.bodyEn : spec.bodyZh,
      titleZh: spec.titleZh,
      titleEn: spec.titleEn,
      bodyZh: spec.bodyZh,
      bodyEn: spec.bodyEn
    };
  }

  function evaluateNextCoachingNudge(gameState, opts) {
    var g = (gameState && typeof gameState === 'object') ? gameState : {};
    var seen = (opts && opts.seenMap && typeof opts.seenMap === 'object') ? opts.seenMap : null;
    var week = Number(g.week);
    if (!Number.isFinite(week)) week = 1;
    var party = Array.isArray(g.party) ? g.party : [];
    var maxStress = 0;
    var hasBossDrop = false;
    for (var i = 0; i < party.length; i++) {
      var h = party[i];
      if (!h || typeof h !== 'object') continue;
      var st = Number(h.stress);
      if (Number.isFinite(st) && st > maxStress) maxStress = st;
      var eq = (h.equipment && typeof h.equipment === 'object') ? h.equipment : {};
      var keys = Object.keys(eq);
      for (var k = 0; k < keys.length; k++) {
        var it = eq[keys[k]];
        if (it && (it.implicitId || it.rarity === 'mythic' || it.rarity === 'legendary')) hasBossDrop = true;
      }
    }
    var candidates = [];
    if (maxStress >= 65) candidates.push('high_party_stress_recovery');
    if (hasBossDrop) candidates.push('soul_infuse_cap_rule');
    if (week >= 8) candidates.push('dual_route_gear_pyramid');
    if (g.hasTripleReady) candidates.push('first_triple_reaction');
    for (var c = 0; c < candidates.length; c++) {
      var tip = resolveContextualTip(candidates[c], opts);
      if (tip) return tip;
    }
    return null;
  }


  function computeProgressionMilestones(saveState, opts) {
    var en = (opts && opts.forceEn != null) ? !!opts.forceEn : isEnglish();
    var g = (saveState && typeof saveState === 'object') ? saveState : {};
    var roster = Array.isArray(g.roster) ? g.roster.filter(Boolean) : [];
    var hasFullSquad = roster.length >= 4;
    var hasDoctrine = roster.some(function (h) { return h && h.skillEvolution && Number(h.skillEvolution.stage) >= 1; });
    var hasBossImp = roster.some(function (h) {
      if (!h || !h.equip || typeof h.equip !== 'object') return false;
      return Object.keys(h.equip).some(function (k) { return h.equip[k] && h.equip[k].implicitId; });
    });
    var hasSet4 = roster.some(function (h) {
      if (!h || !h.equip || typeof h.equip !== 'object') return false;
      var counts = Object.create(null);
      Object.keys(h.equip).forEach(function (k) {
        var it = h.equip[k];
        if (it && typeof it.setId === 'string' && it.setId) counts[it.setId] = (counts[it.setId] || 0) + 1;
      });
      return Object.keys(counts).some(function (sid) { return counts[sid] >= 4; });
    });
    var codex = Array.isArray(g.discoveredReactions) ? g.discoveredReactions : [];
    var hasTripleRx = codex.some(function (id) { return typeof id === 'string' && id.indexOf('rx3_') === 0; });
    var abyssFloor = Number.isFinite(Number(g.abyssBestFloor)) ? Math.max(0, Math.floor(Number(g.abyssBestFloor))) : 0;
    var hasEndgame = abyssFloor >= 1 || Number(g.week || 1) >= 15;

    var items = [
      { id: 'full_squad', done: hasFullSquad, label: en ? 'Recruit 4-Hero Full Party' : '组建 4 人满编出征队' },
      { id: 'first_doctrine', done: hasDoctrine, label: en ? 'Awaken First Skill Doctrine' : '觉醒首个一阶技能流派' },
      { id: 'first_4pc_set', done: hasSet4, label: en ? 'Activate a 4-Piece Region Set' : '激活首个区域 4 件套装效果' },
      { id: 'first_boss_implicit', done: hasBossImp, label: en ? 'Equip a Regional Boss Implicit' : '穿戴首件区域首领专属基底装备' },
      { id: 'first_triple_rx', done: hasTripleRx, label: en ? 'Discover a 3-Element Reaction' : '图鉴解锁首个三元素爆发反应' },
      { id: 'endgame_abyss', done: hasEndgame, label: en ? 'Reach Champion / Endless Abyss' : '踏入冠军难度或无尽深渊' }
    ];
    var doneCount = items.filter(function (x) { return x.done; }).length;
    var pct = Math.round((doneCount / items.length) * 100);
    var nextGoal = items.find(function (x) { return !x.done; }) || null;
    var summaryText = nextGoal
      ? (en ? ('🧭 Mastery ' + doneCount + '/' + items.length + ' (' + pct + '%) · Next: ' + nextGoal.label) : ('🧭 冒险里程碑 ' + doneCount + '/' + items.length + '（' + pct + '%）· 下一步：' + nextGoal.label))
      : (en ? '🏆 All 6 Expedition Mastery Milestones Complete!' : '🏆 全部 6 项冒险精通里程碑已达成！');
    return { doneCount: doneCount, total: items.length, pct: pct, nextGoal: nextGoal, items: items, summaryText: summaryText };
  }

  var api = {
    STEPS: STEPS,
    CONTEXTUAL_PRO_TIPS: CONTEXTUAL_PRO_TIPS,
    isEnglish: isEnglish,
    resolveContextualTip: resolveContextualTip,
    evaluateNextCoachingNudge: evaluateNextCoachingNudge,
    computeProgressionMilestones: computeProgressionMilestones
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDOnboardCoach = api;

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_puppet_juice.js === */
/* Overload Chibi-Dungeon — M04 Full Puppet Lifecycle, Bespoke 15-Hero Curves, Crit Flash/Scale, Kill Afterimage & 0 Drift
 * External zero-line mount for index.html. Zero backdrop-filter.
 * - 15/15 bespoke hero motion curves & timing multipliers (--hero-curve, --hero-dur-mul)
 * - Complete DOM lifecycle: attack / cast / hit / crit (flash + scale) / death (kill afterimage) / virtue & affliction awakening
 * - 3-tier hit-stop & camera shake (Light 32ms / Heavy 64ms / Crit 92ms)
 * - Automatic animationend & failsafe transform/opacity/filter drift guard (0.00px & 0 opacity drift)
 */
(function (global) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DD_PUPPET_JUICE_LOADED__) return;
  window.__DD_PUPPET_JUICE_LOADED__ = true;

  var HERO_CURVES = {
    gpt_dragon:       { archetype: 'heavy_slam',   curve: 'cubic-bezier(0.22, 0.88, 0.24, 1.04)', durMul: 1.12, glow: '#f97316' },
    claude_flame:     { archetype: 'solar_arc',    curve: 'cubic-bezier(0.18, 0.90, 0.22, 1.02)', durMul: 1.00, glow: '#f59e0b' },
    gemini_cat:       { archetype: 'twin_pounce',  curve: 'cubic-bezier(0.10, 0.98, 0.18, 1.04)', durMul: 0.86, glow: '#818cf8' },
    kimi_moon:        { archetype: 'lunar_glide',  curve: 'cubic-bezier(0.20, 0.84, 0.28, 1.00)', durMul: 0.94, glow: '#22d3ee' },
    ds_whale:         { archetype: 'tidal_swell',  curve: 'cubic-bezier(0.25, 0.86, 0.26, 1.05)', durMul: 1.14, glow: '#0284c7' },
    qwen_summon:      { archetype: 'astral_pulse', curve: 'cubic-bezier(0.16, 0.88, 0.30, 1.00)', durMul: 0.98, glow: '#a855f7' },
    grok_vamp:        { archetype: 'crimson_dash', curve: 'cubic-bezier(0.08, 0.98, 0.16, 1.02)', durMul: 0.84, glow: '#be123c' },
    glm_fox:          { archetype: 'lantern_step', curve: 'cubic-bezier(0.14, 0.92, 0.26, 1.03)', durMul: 0.92, glow: '#38bdf8' },
    wenxin_antique:   { archetype: 'porcelain_arc',curve: 'cubic-bezier(0.20, 0.88, 0.28, 1.00)', durMul: 1.04, glow: '#f59e0b' },
    sd_seed:          { archetype: 'bloom_spring', curve: 'cubic-bezier(0.18, 0.94, 0.24, 1.06)', durMul: 0.96, glow: '#22c55e' },
    minimax_conch:    { archetype: 'aria_wave',    curve: 'cubic-bezier(0.22, 0.82, 0.30, 1.00)', durMul: 1.02, glow: '#f472b6' },
    mistral_baguette: { archetype: 'fencing_snap', curve: 'cubic-bezier(0.09, 0.98, 0.15, 1.02)', durMul: 0.85, glow: '#ef4444' },
    llama_alpaca:     { archetype: 'runic_hop',    curve: 'cubic-bezier(0.16, 0.94, 0.22, 1.05)', durMul: 0.95, glow: '#38bdf8' },
    mimo_jester:      { archetype: 'jester_flip',  curve: 'cubic-bezier(0.12, 0.98, 0.20, 1.08)', durMul: 0.86, glow: '#fbbf24' },
    longcat_hunter:   { archetype: 'claw_lunge',   curve: 'cubic-bezier(0.10, 0.96, 0.18, 1.03)', durMul: 0.88, glow: '#f59e0b' }
  };

  var HITSTOP_TIERS = {
    light: { freezeMs: 32, shakeCls: 'dd-shake-light', shakeMs: 150 },
    heavy: { freezeMs: 64, shakeCls: 'dd-shake-heavy', shakeMs: 250 },
    crit:  { freezeMs: 92, shakeCls: 'dd-shake-crit',  shakeMs: 340 }
  };

  var LIFECYCLE_EVENTS = ['attack', 'cast', 'hit', 'crit', 'death', 'virtue', 'affliction'];

  function getSpeedMult() {
    try {
      var raw = getComputedStyle(document.documentElement).getPropertyValue('--anim-speed');
      var v = parseFloat(raw);
      return (v && v > 0) ? v : 1;
    } catch (_) {
      return 1;
    }
  }

  function injectStyles() {
    if (document.getElementById('ddPuppetJuiceStyle')) return;
    var heroRules = '';
    var ids = Object.keys(HERO_CURVES);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var p = HERO_CURVES[id];
      heroRules +=
        '.chibi4k-puppet[data-hero-id="' + id + '"]{--hero-curve:' + p.curve + ';--hero-dur-mul:' + p.durMul + ';--hero-glow:' + p.glow + ';}' +
        '.dd-unit:has(.chibi4k-puppet[data-hero-id="' + id + '"]){--hero-curve:' + p.curve + ';--hero-dur-mul:' + p.durMul + ';--hero-glow:' + p.glow + ';}';
    }

    var css =
      heroRules +
      '.dd-unit.act-rush-hero,.dd-unit.act-cast-hero,.dd-unit.act-slam-hero,.dd-unit.act-ranged-hero,.dd-unit.act-guard-hero{' +
        'animation-timing-function:var(--hero-curve,cubic-bezier(0.16,1,0.3,1))!important;' +
        'animation-duration:calc(0.60s * var(--hero-dur-mul,1) / var(--anim-speed,1))!important;' +
      '}' +
      '.dd-hitstop-freeze,.dd-hitstop-freeze *{animation-play-state:paused!important;}' +
      '@keyframes ddShakeLight{0%,100%{transform:translate3d(0,0,0)}30%{transform:translate3d(-2px,1px,0)}65%{transform:translate3d(2px,-1px,0)}}' +
      '@keyframes ddShakeHeavy{0%,100%{transform:translate3d(0,0,0)}22%{transform:translate3d(-5px,2px,0)}52%{transform:translate3d(5px,-2px,0)}78%{transform:translate3d(-3px,1px,0)}}' +
      '@keyframes ddShakeCrit{0%,100%{transform:translate3d(0,0,0)}18%{transform:translate3d(-8px,3px,0) rotate(-0.4deg)}42%{transform:translate3d(8px,-3px,0) rotate(0.4deg)}68%{transform:translate3d(-5px,2px,0)}85%{transform:translate3d(3px,-1px,0)}}' +
      '@keyframes ddCritFlashScale{0%{filter:brightness(1)}22%{filter:brightness(1.85) saturate(1.35) drop-shadow(0 0 18px #fde047)}60%{filter:brightness(1.25)}100%{filter:brightness(1)}}' +
      '@keyframes ddKillAfterimage{0%{opacity:0.72;transform:translate3d(0,0,0) scale(1.04);filter:brightness(1.5) saturate(0.4)}100%{opacity:0;transform:translate3d(26px,-18px,0) scale(1.18);filter:brightness(0.6) saturate(0)}}' +
      '@keyframes ddVirtueAwaken{0%{transform:translate3d(0,0,0) scale(1);filter:brightness(1)}35%{transform:translate3d(0,-14px,0) scale(1.12);filter:brightness(1.65) drop-shadow(0 0 22px #facc15)}100%{transform:translate3d(0,0,0) scale(1);filter:brightness(1)}}' +
      '@keyframes ddAfflictShudder{0%,100%{transform:translate3d(0,0,0) scale(1);filter:brightness(1)}25%{transform:translate3d(-6px,2px,0) scale(0.96);filter:brightness(0.75) drop-shadow(0 0 16px #f43f5e)}60%{transform:translate3d(6px,-2px,0) scale(0.97);filter:brightness(0.82) drop-shadow(0 0 14px #9f1239)}}' +
      '#stageCamera.dd-shake-light{animation:ddShakeLight calc(0.15s / var(--anim-speed,1)) ease-out;}' +
      '#stageCamera.dd-shake-heavy{animation:ddShakeHeavy calc(0.25s / var(--anim-speed,1)) cubic-bezier(0.36,0.07,0.19,0.97);}' +
      '#stageCamera.dd-shake-crit{animation:ddShakeCrit calc(0.34s / var(--anim-speed,1)) cubic-bezier(0.36,0.07,0.19,0.97);}' +
      '.dd-unit.dd-crit-flash{animation:ddCritFlashScale calc(0.32s / var(--anim-speed,1)) cubic-bezier(0.16,1,0.3,1);}' +
      '.dd-unit.dd-virtue-awaken{animation:ddVirtueAwaken calc(0.56s / var(--anim-speed,1)) cubic-bezier(0.18,0.92,0.24,1.02);}' +
      '.dd-unit.dd-afflict-shudder{animation:ddAfflictShudder calc(0.48s / var(--anim-speed,1)) ease-in-out;}' +
      '.dd-kill-afterimage{position:absolute;inset:0;pointer-events:none;z-index:46;animation:ddKillAfterimage calc(0.38s / var(--anim-speed,1)) ease-out forwards;}' +
      '@keyframes ddCueShield{0%,100%{filter:brightness(1)}40%{filter:brightness(1.45) drop-shadow(0 0 14px #38bdf8)}}' +
      '@keyframes ddCueBreak{0%,100%{transform:translate3d(0,0,0);filter:brightness(1)}30%{transform:translate3d(-4px,0,0);filter:brightness(1.6) drop-shadow(0 0 14px #fb923c)}70%{transform:translate3d(4px,0,0);filter:brightness(1.25)}}' +
      '@keyframes ddCueBleed{0%,100%{filter:brightness(1)}45%{filter:brightness(1.15) drop-shadow(0 0 14px #e11d48)}}' +
      '@keyframes ddCueBlight{0%,100%{filter:brightness(1)}45%{filter:brightness(1.2) drop-shadow(0 0 14px #84cc16)}}' +
      '.dd-unit.dd-cue-shield{animation:ddCueShield calc(0.34s / var(--anim-speed,1)) ease-out;}' +
      '.dd-unit.dd-cue-break{animation:ddCueBreak calc(0.36s / var(--anim-speed,1)) ease-out;}' +
      '.dd-unit.dd-cue-bleed{animation:ddCueBleed calc(0.38s / var(--anim-speed,1)) ease-out;}' +
      '.dd-unit.dd-cue-blight{animation:ddCueBlight calc(0.38s / var(--anim-speed,1)) ease-out;}' +
      '@keyframes ddVigFlash{0%{opacity:0}25%{opacity:0.88}100%{opacity:0}}' +
      '#ddImpactVignette{position:absolute;inset:0;pointer-events:none;z-index:26;opacity:0;}' +
      '#ddImpactVignette.vig-crit{background:radial-gradient(ellipse at center,transparent 56%,rgba(250,204,21,0.34) 100%);animation:ddVigFlash calc(0.26s / var(--anim-speed,1)) ease-out;}' +
      '#ddImpactVignette.vig-hurt{background:radial-gradient(ellipse at center,transparent 58%,rgba(225,29,72,0.36) 100%);animation:ddVigFlash calc(0.28s / var(--anim-speed,1)) ease-out;}' +
      '#ddImpactVignette.vig-virtue{background:radial-gradient(ellipse at center,transparent 54%,rgba(250,204,21,0.38) 100%);animation:ddVigFlash calc(0.36s / var(--anim-speed,1)) ease-out;}' +
      '@keyframes ddDeathsDoorPulse{0%,100%{transform:scale(1);filter:brightness(1)}30%{transform:scale(1.06);filter:brightness(0.72) drop-shadow(0 0 18px #dc2626)}65%{transform:scale(0.98);filter:brightness(0.84) drop-shadow(0 0 10px #991b1b)}}' +
      '.dd-unit.dd-deathsdoor-pulse{animation:ddDeathsDoorPulse calc(0.52s / var(--anim-speed,1)) ease-in-out;}' +
      '@media (prefers-reduced-motion:reduce){#stageCamera.dd-shake-light,#stageCamera.dd-shake-heavy,#stageCamera.dd-shake-crit,.dd-unit.dd-crit-flash,.dd-unit.dd-virtue-awaken,.dd-unit.dd-afflict-shudder,.dd-unit.dd-deathsdoor-pulse,.dd-kill-afterimage,.dd-unit.dd-cue-shield,.dd-unit.dd-cue-break,.dd-unit.dd-cue-bleed,.dd-unit.dd-cue-blight,#ddImpactVignette.vig-crit,#ddImpactVignette.vig-hurt,#ddImpactVignette.vig-virtue{animation:none!important;}}';

    var style = document.createElement('style');
    style.id = 'ddPuppetJuiceStyle';
    style.textContent = css;
    document.head.appendChild(style);
  }

  var shakeTimer = null;
  function triggerTieredImpact(tier, targetEl) {
    var spec = (typeof tier === 'string' && Object.prototype.hasOwnProperty.call(HITSTOP_TIERS, tier)) ? HITSTOP_TIERS[tier] : HITSTOP_TIERS.light;
    var spd = getSpeedMult();
    var freezeMs = Math.max(16, Math.round(spec.freezeMs / spd));
    var shakeMs = Math.max(80, Math.round(spec.shakeMs / spd));

    if (targetEl && targetEl.classList) {
      if (targetEl._ddHitstopTimer) { clearTimeout(targetEl._ddHitstopTimer); targetEl._ddHitstopTimer = null; }
      targetEl.classList.add('dd-hitstop-freeze');
      if (tier === 'crit') {
        targetEl.classList.remove('dd-crit-flash');
        void targetEl.offsetWidth;
        targetEl.classList.add('dd-crit-flash');
        scheduleDriftReset(targetEl, 360);
      }
      targetEl._ddHitstopTimer = setTimeout(function () {
        targetEl._ddHitstopTimer = null;
        try { targetEl.classList.remove('dd-hitstop-freeze'); } catch (_) {}
      }, freezeMs);
    }

    var cam = document.getElementById('stageCamera');
    if (cam && cam.classList) {
      cam.classList.remove('dd-shake-light', 'dd-shake-heavy', 'dd-shake-crit');
      void cam.offsetWidth;
      cam.classList.add(spec.shakeCls);
      if (shakeTimer) clearTimeout(shakeTimer);
      shakeTimer = setTimeout(function () {
        try {
          cam.classList.remove('dd-shake-light', 'dd-shake-heavy', 'dd-shake-crit');
          if (!cam.classList.contains('action-focus')) cam.style.transform = '';
        } catch (_) {}
      }, shakeMs);
    }
  }

  function spawnKillAfterimage(unitEl) {
    if (!unitEl || !unitEl.parentNode) return null;
    try {
      var ghost = document.createElement('div');
      ghost.className = 'dd-kill-afterimage';
      ghost.setAttribute('data-vfx-ts', String(Date.now()));
      if (unitEl.innerHTML) {
        var img = unitEl.querySelector && unitEl.querySelector('img');
        if (img && img.src) {
          var gImg = document.createElement('img');
          gImg.src = img.src;
          gImg.alt = '';
          gImg.style.cssText = 'width:100%;height:100%;object-fit:contain;pointer-events:none;';
          ghost.appendChild(gImg);
        }
      }
      unitEl.appendChild(ghost);
      var lifeMs = Math.max(140, Math.round(400 / getSpeedMult()));
      setTimeout(function () {
        try { if (ghost.parentNode) ghost.remove(); } catch (_) {}
      }, lifeMs);
      return ghost;
    } catch (_) {
      return null;
    }
  }

  var STATUS_CUE_MAP = { shield: 'dd-cue-shield', break: 'dd-cue-break', bleed: 'dd-cue-bleed', blight: 'dd-cue-blight' };
  function triggerStatusCue(unitEl, cueType) {
    if (!unitEl || !unitEl.classList) return false;
    var cls = (typeof cueType === 'string' && Object.prototype.hasOwnProperty.call(STATUS_CUE_MAP, cueType)) ? STATUS_CUE_MAP[cueType] : null;
    if (!cls) return false;
    unitEl.classList.remove('dd-cue-shield', 'dd-cue-break', 'dd-cue-bleed', 'dd-cue-blight');
    void unitEl.offsetWidth;
    unitEl.classList.add(cls);
    scheduleDriftReset(unitEl, 420);
    return true;
  }

  var _vigTimer = null;
  function triggerImpactVignette(kind) {
    try {
      var vp = document.getElementById('stageViewport');
      if (!vp) return false;
      var vig = document.getElementById('ddImpactVignette');
      if (!vig) {
        vig = document.createElement('div');
        vig.id = 'ddImpactVignette';
        vig.setAttribute('aria-hidden', 'true');
        vp.appendChild(vig);
      }
      vig.classList.remove('vig-crit', 'vig-hurt', 'vig-virtue');
      void vig.offsetWidth;
      vig.classList.add(kind === 'crit' ? 'vig-crit' : (kind === 'virtue' ? 'vig-virtue' : 'vig-hurt'));
      if (_vigTimer) clearTimeout(_vigTimer);
      _vigTimer = setTimeout(function () {
        try { vig.classList.remove('vig-crit', 'vig-hurt', 'vig-virtue'); } catch (_) {}
      }, Math.max(120, Math.round(300 / getSpeedMult())));
      return true;
    } catch (_) { return false; }
  }

  function resolveStatusCueFromUnit(u) {
    if (!u || typeof u !== 'object') return null;
    var st = u.statuses;
    var dots = Array.isArray(u.dots) ? u.dots : [];
    var elems = (u.elemStacks && typeof u.elemStacks === 'object') ? u.elemStacks : (u.elements && typeof u.elements === 'object' ? u.elements : null);
    var has = function (k) {
      if (st) {
        if (Array.isArray(st) && st.some(function (x) { return x && (x.id === k || x.type === k || x === k); })) return true;
        if (!Array.isArray(st) && Object.prototype.hasOwnProperty.call(st, k) && st[k] && (st[k] > 0 || st[k].turns > 0 || st[k].stacks > 0)) return true;
      }
      if (dots.some(function (d) { return d && d.type === k && (d.dur === undefined || d.dur > 0); })) return true;
      if (elems && Object.prototype.hasOwnProperty.call(elems, k) && Number(elems[k]) > 0) return true;
      return false;
    };
    if (Number(u.vulnerable) > 0 || has('vuln') || has('vulnerable') || has('armor_break') || has('sunder')) return 'break';
    if (has('bleed')) return 'bleed';
    if (has('blight') || has('poison')) return 'blight';
    if (Number(u.blockStacks || u.block) > 0 || has('block') || has('shield')) return 'shield';
    return null;
  }

  function triggerResolveAwakening(unitEl, isVirtue) {
    if (!unitEl || !unitEl.classList) return false;
    var cls = isVirtue ? 'dd-virtue-awaken' : 'dd-afflict-shudder';
    unitEl.classList.remove('dd-virtue-awaken', 'dd-afflict-shudder');
    void unitEl.offsetWidth;
    unitEl.classList.add(cls);
    scheduleDriftReset(unitEl, isVirtue ? 580 : 500);
    return true;
  }

  var TRANSIENT_CLASSES = [
    'hit-recoil', 'hit-recoil-crit', 'act-hurt-hero', 'act-dodge',
    'act-rush-hero', 'act-cast-hero', 'act-slam-hero', 'act-ranged-hero',
    'act-guard-hero', 'act-rush-enemy', 'act-cast-enemy', 'act-slam-enemy',
    'act-ranged-enemy', 'act-guard-enemy', 'act-pounce-enemy', 'act-roar-enemy',
    'act-move-fwd', 'act-move-back', 'act-move-fwd-enemy', 'act-move-back-enemy', 'walking-fwd', 'walking-back', 'clash-attacker', 'clash-target', 'clash-dim',
    'act-flurry-hero', 'act-execute-hero', 'act-throw-hero', 'act-retreat-hero',
    'act-detonate-hero', 'act-boss-ult-enemy', 'act-boss-phase2', 'act-support',
    'dd-crit-flash', 'dd-virtue-awaken', 'dd-afflict-shudder', 'dd-hitstop-freeze',
    'dd-cue-shield', 'dd-cue-break', 'dd-cue-bleed', 'dd-cue-blight'
  ];

  function scheduleDriftReset(el, baseMs) {
    if (!el) return;
    if (el._ddDriftTimer) { clearTimeout(el._ddDriftTimer); el._ddDriftTimer = null; }
    var dur = Math.max(160, Math.round(baseMs / getSpeedMult()));
    el._ddDriftTimer = setTimeout(function () { el._ddDriftTimer = null; resetUnitDrift(el); }, dur);
  }

  function resetUnitDrift(el) {
    if (!el || !el.classList) return;
    if (el.classList.contains('corpse') || el.classList.contains('act-death-hero')) return;
    for (var i = 0; i < TRANSIENT_CLASSES.length; i++) {
      el.classList.remove(TRANSIENT_CLASSES[i]);
    }
    if (el.className && typeof el.className === 'string' && el.className.indexOf('dd-hero-atk-') !== -1) {
      el.className = el.className.replace(/\bdd-hero-atk-[a-z0-9_]+\b/g, '').replace(/\s{2,}/g, ' ').trim();
    }
    if (el.style) {
      if (el.style.transform) el.style.transform = '';
      if (el.style.left) el.style.left = '';
      if (el.style.top) el.style.top = '';
      if (el.style.transition) el.style.transition = '';
      if (el.style.opacity) el.style.opacity = '';
      if (el.style.filter) el.style.filter = '';
    }
    if (el.querySelectorAll) {
      var sf = typeof document !== 'undefined' && document.getElementById('stageFloor');
      if (sf && sf.classList) { sf.classList.remove('walking-fwd', 'walking-back'); }
      var wls = el.querySelectorAll('.dd-rig-walk-layer');
      for (var wi = 0; wi < wls.length; wi++) { if (wls[wi] && wls[wi].style) wls[wi].style.opacity = ''; }
      var stBars = el.querySelectorAll('.unit-statuses');
      for (var sti = 0; sti < stBars.length; sti++) { if (stBars[sti] && stBars[sti].style) { stBars[sti].style.top = ''; stBars[sti].style.bottom = ''; stBars[sti].style.transform = ''; } }
      var sub = el.querySelectorAll('.unit-sprite-wrap, .chibi4k-puppet, .chibi4k-rig, .unit-sprite');
      for (var si = 0; si < sub.length; si++) {
        if (sub[si] && sub[si].style) {
          if (sub[si].style.transform) sub[si].style.transform = '';
          if (sub[si].style.left) sub[si].style.left = '';
          if (sub[si].style.top) sub[si].style.top = '';
        }
      }
    }
  }

  function triggerLifecycle(unitEl, kind) {
    if (!unitEl || !unitEl.classList) return false;
    if (kind === 'attack') {
      unitEl.classList.add('act-rush-hero');
      scheduleDriftReset(unitEl, 620);
      return true;
    }
    if (kind === 'cast') {
      unitEl.classList.add('act-cast-hero');
      scheduleDriftReset(unitEl, 620);
      return true;
    }
    if (kind === 'hit') {
      unitEl.classList.add('hit-recoil');
      triggerTieredImpact('heavy', unitEl);
      scheduleDriftReset(unitEl, 620);
      return true;
    }
    if (kind === 'crit') {
      unitEl.classList.add('hit-recoil-crit');
      triggerTieredImpact('crit', unitEl);
      scheduleDriftReset(unitEl, 720);
      return true;
    }
    if (kind === 'death') {
      spawnKillAfterimage(unitEl);
      return true;
    }
    if (kind === 'virtue') return triggerResolveAwakening(unitEl, true);
    if (kind === 'affliction') return triggerResolveAwakening(unitEl, false);
    return false;
  }

  function resolveReactionJuiceSpec(rxOrUnit) {
    var key = '';
    if (typeof rxOrUnit === 'string') key = rxOrUnit;
    else if (rxOrUnit && typeof rxOrUnit === 'object') {
      key = String(rxOrUnit.rxId || rxOrUnit.id || rxOrUnit.lastReaction || (rxOrUnit.u && rxOrUnit.u.lastReaction) || '');
    }
    var isTriple = key.indexOf('rx3_') === 0;
    return {
      tier: isTriple ? 'triple' : 'dual',
      impactTier: isTriple ? 'crit' : 'heavy',
      vignette: isTriple ? 'crit' : null
    };
  }

  function init() {
    if (typeof window !== 'undefined' && window.__ddPuppetJuiceInit) return;
    if (typeof window !== 'undefined') window.__ddPuppetJuiceInit = true;
    try {
      injectStyles();

      document.addEventListener('animationend', function (ev) {
        try {
          var el = ev && ev.target;
          if (!el || !el.classList) return;
          if (el.classList.contains('dd-unit')) {
            if (
              el.classList.contains('hit-recoil') ||
              el.classList.contains('hit-recoil-crit') ||
              el.classList.contains('act-dodge') ||
              el.classList.contains('dd-crit-flash') ||
              el.classList.contains('dd-virtue-awaken') ||
              el.classList.contains('dd-afflict-shudder') ||
              el.classList.contains('dd-cue-shield') ||
              el.classList.contains('dd-cue-break') ||
              el.classList.contains('dd-cue-bleed') ||
              el.classList.contains('dd-cue-blight')
            ) {
              resetUnitDrift(el);
            }
          }
        } catch (_) {}
      }, true);

      // Explicit DDEvents subscription (zero MutationObserver microtask starvation)
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('combat:support', function (ev) {
          if (ev && ev.el && ev.isBuff) triggerStatusCue(ev.el, 'shield');
        });
        global.DDEvents.on('combat:unit_lifecycle', function (ev) {
          if (ev && ev.el) triggerLifecycle(ev.el, ev.kind || 'spawn');
        });
        global.DDEvents.on('combat:boss_phase2', function (ev) {
          try { triggerBossPhase2Drama(ev || {}); } catch (_e) {}
          triggerTieredImpact('heavy', ev && ev.el ? ev.el : null);
        });
        global.DDEvents.on('combat:hit', function (ev) {
          var el = ev && ev.el;
          if (!el) return;
          var autoCue = resolveStatusCueFromUnit(ev && ev.u);
          if (autoCue) triggerStatusCue(el, autoCue);
          if (ev.isCrit) {
            triggerTieredImpact('crit', el);
            triggerImpactVignette('crit');
            scheduleDriftReset(el, 720);
          } else {
            var cam = document.getElementById('stageCamera');
            var isHeavy = !!(ev.isHeavy || (cam && cam.classList && cam.classList.contains('clash-heavy')));
            triggerTieredImpact(isHeavy ? 'heavy' : 'light', el);
            if (el.classList && el.classList.contains('hero-unit')) triggerImpactVignette('hurt');
            scheduleDriftReset(el, 620);
          }
        });
        global.DDEvents.on('combat:kill', function (ev) {
          var el = ev && ev.el;
          if (el && !el.getAttribute('data-afterimage-fired')) {
            el.setAttribute('data-afterimage-fired', '1');
            spawnKillAfterimage(el);
          }
        });
        global.DDEvents.on('combat:reaction', function (ev) {
          try { var _mt = computeComboMomentumTier((ev && ev.combo) || 1, (ev && ev.reactionCount) || 1); if (ev && ev.el && _mt) ev.el.dataset.momentumTier = String(_mt.tier || ''); } catch (_e) {}
          var spec = resolveReactionJuiceSpec(ev);
          var tgtEl = (ev && ev.el) || null;
          if (!tgtEl && ev && ev.u && ev.u.uid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.u.uid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) tgtEl = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) {}
          }
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          var rxTier = (ev && (ev.tier === 'triple' || (ev.req && ev.req.length >= 3))) ? 'triple' : 'dual';
          var feel = computeReactionImpactFeel(rxTier, !!(ev && ev.isCrit), !!(ev && (ev.isBoss || (ev.u && ev.u.tier === 'boss'))), { reducedMotion: reduced });
          var camEl = (typeof document !== 'undefined') ? document.getElementById('stageCamera') : null;
          if (camEl && camEl.style && camEl.style.setProperty) {
            camEl.style.setProperty('--dd-rx-shake', feel.shakePx + 'px');
            camEl.style.setProperty('--dd-rx-stop', feel.hitStopMs + 'ms');
          }
          if (!reduced) {
            triggerTieredImpact(spec.impactTier, tgtEl);
            if (spec.vignette) triggerImpactVignette(spec.vignette);
          }
        });
                global.DDEvents.on('combat:resolve', function (ev) {
          var el = (ev && ev.el) || null;
          if (!el && ev && ev.unitUid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.unitUid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) el = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) {}
          }
          if (el) triggerResolveAwakening(el, !!ev.isVirtue);
        });
        global.DDEvents.on('combat:virtue_rally', function (ev) {
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) triggerImpactVignette('virtue');
        });
        global.DDEvents.on('combat:deaths_door_save', function (ev) {
          var tgtEl = (ev && ev.el) || null;
          if (!tgtEl && ev && ev.unitUid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.unitUid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) tgtEl = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) {}
          }
          try { var _sv = resolveDeathsDoorSaveSpec(ev || {}); if (tgtEl && tgtEl.dataset && _sv) tgtEl.dataset.ddSave = String(_sv.label || 'SAVE'); } catch (_e) {}
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) {
            triggerTieredImpact('heavy', tgtEl);
            triggerImpactVignette('virtue');
            if (tgtEl) scheduleDriftReset(tgtEl, 640);
          }
        });
        global.DDEvents.on('combat:boss_telegraph_broken', function (ev) {
          var tgtEl = (ev && ev.el) || null;
          if (!tgtEl && ev && ev.targetUid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.targetUid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) tgtEl = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) {}
          }
          if (tgtEl && tgtEl.dataset) tgtEl.dataset.telegraphBroken = String((ev && ev.telegraphId) || '1');
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) {
            triggerTieredImpact('crit', tgtEl);
            triggerImpactVignette('virtue');
            if (tgtEl) scheduleDriftReset(tgtEl, 680);
          }
        });
        global.DDEvents.on('combat:boss_telegraph', function (ev) {
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) triggerImpactVignette('hurt');
        });
        global.DDEvents.on('combat:unit_displaced', function (ev) {
          var tgtEl = (ev && ev.el) || null;
          if (!tgtEl && ev && ev.targetUid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.targetUid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) tgtEl = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) {}
          }
          if (tgtEl && tgtEl.dataset) tgtEl.dataset.displaced = String((ev && ev.toRank) || '1');
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) {
            triggerTieredImpact('light', tgtEl);
            if (tgtEl) scheduleDriftReset(tgtEl, 480);
          } else if (tgtEl) {
            resetUnitDrift(tgtEl);
          }
        });
        global.DDEvents.on('combat:deaths_door', function (ev) {
          try { var _ds = resolveDeathsDoorSaveSpec(ev || {}); if (ev && ev.el && _ds) ev.el.dataset.ddSave = String(_ds.label || ''); } catch (_e) {}
          var el = ev && ev.el;
          var cue = resolveCriticalDangerCue((ev && ev.u) || { deathsDoor: true }, ev && ev.torch);
          if (el && el.classList && cue.pulseCls) {
            el.classList.remove('dd-deathsdoor-pulse');
            void el.offsetWidth;
            el.classList.add(cue.pulseCls);
            scheduleDriftReset(el, 620);
          }
          if (cue.shakeTier) triggerTieredImpact(cue.shakeTier, el || null);
          if (cue.vignette) triggerImpactVignette(cue.vignette);
        });
      }
    } catch (_) {}
  }

  function resolveCriticalDangerCue(unit, torch) {
    var u = unit || null;
    if (u && !u.dead && (u.deathsDoor || (typeof u.hp === 'number' && u.hp <= 0))) {
      return { level: 'deaths_door', vignette: 'hurt', pulseCls: 'dd-deathsdoor-pulse', shakeTier: 'heavy' };
    }
    if (u && !u.dead && typeof u.stress === 'number' && u.stress >= 165) {
      return { level: 'heart_attack_risk', vignette: 'hurt', pulseCls: 'dd-afflict-shudder', shakeTier: 'light' };
    }
    if (typeof torch === 'number' && Number.isFinite(torch) && torch <= 25) {
      return { level: 'torch_blackout', vignette: 'hurt', pulseCls: '', shakeTier: 'light' };
    }
    return { level: 'safe', vignette: '', pulseCls: '', shakeTier: '' };
  }

  function computeComboMomentumTier(comboCount, reactionCount, opts) {
    var rawC = Number(comboCount);
    var rawR = Number(reactionCount);
    var combo = Number.isFinite(rawC) ? Math.max(0, Math.min(999, Math.floor(rawC))) : 0;
    var rx = Number.isFinite(rawR) ? Math.max(0, Math.min(999, Math.floor(rawR))) : 0;
    var isEn = !!(opts && opts.forceEn);
    var score = combo + rx * 2;
    var tier = 'calm';
    var color = '#94a3b8';
    var intensity = 1.0;
    var impactTier = 'light';
    var labelZh = '平稳节奏';
    var labelEn = 'Steady Pace';
    if (score >= 9) {
      tier = 'cataclysm';
      color = '#f43f5e';
      intensity = 1.45;
      impactTier = 'heavy';
      labelZh = '灾变超载';
      labelEn = 'Cataclysm Overdrive';
    } else if (score >= 5) {
      tier = 'overdrive';
      color = '#f59e0b';
      intensity = 1.28;
      impactTier = 'heavy';
      labelZh = '元素过载';
      labelEn = 'Elemental Overdrive';
    } else if (score >= 2) {
      tier = 'rising';
      color = '#38bdf8';
      intensity = 1.12;
      impactTier = 'light';
      labelZh = '连击升温';
      labelEn = 'Momentum Rising';
    }
    var badgeZh = '⚡ ' + labelZh + '（连击 ' + combo + ' · 反应 ' + rx + '）';
    var badgeEn = '⚡ ' + labelEn + ' (Combo ' + combo + ' · Rx ' + rx + ')';
    return {
      tier: tier,
      score: score,
      comboCount: combo,
      reactionCount: rx,
      color: color,
      intensity: intensity,
      impactTier: impactTier,
      labelZh: labelZh,
      labelEn: labelEn,
      badgeZh: badgeZh,
      badgeEn: badgeEn,
      badgeText: isEn ? badgeEn : badgeZh
    };
  }

  function resolveBossPhase2DramaSpec(payload, opts) {
    var p = (payload && typeof payload === 'object') ? payload : {};
    var isEn = !!(opts && opts.forceEn);
    var tier = 'high';
    if (global.DDVfxPerfGuard && typeof global.DDVfxPerfGuard.resolveVfxQualityTier === 'function') {
      try { tier = global.DDVfxPerfGuard.resolveVfxQualityTier(opts || {}).tier || 'high'; } catch (_) {}
    }
    var bossName = String(p.bossName || p.name || (isEn ? 'Boss' : '首领')).slice(0, 48);
    var allowShake = tier !== 'reduced' && tier !== 'low';
    return {
      bossName: bossName,
      qualityTier: tier,
      vignette: 'hurt',
      shakeTier: allowShake ? 'heavy' : 'none',
      hitstopMs: tier === 'reduced' ? 0 : (tier === 'low' ? 35 : 70),
      auraColor: '#dc2626',
      bannerZh: '🔥 ' + bossName + ' 进入二阶段狂暴！',
      bannerEn: '🔥 ' + bossName + ' enters Phase 2 Fury!',
      bannerText: isEn ? ('🔥 ' + bossName + ' enters Phase 2 Fury!') : ('🔥 ' + bossName + ' 进入二阶段狂暴！')
    };
  }

  function triggerBossPhase2Drama(payload, opts) {
    var spec = resolveBossPhase2DramaSpec(payload, opts);
    try {
      if (spec.vignette && typeof triggerImpactVignette === 'function') triggerImpactVignette(spec.vignette);
      if (spec.shakeTier !== 'none' && typeof triggerTieredImpact === 'function') triggerTieredImpact(spec.shakeTier);
    } catch (_) {}
    return spec;
  }

  function resolveDeathsDoorSaveSpec(payload, opts) {
    var p = (payload && typeof payload === 'object') ? payload : {};
    var isEn = !!(opts && opts.forceEn);
    var heroName = String(p.heroName || p.name || (isEn ? 'Hero' : '英雄')).slice(0, 48);
    return {
      heroName: heroName,
      vignette: 'virtue',
      pulseCls: 'dd-resolve-virtue',
      bannerZh: '✨ ' + heroName + ' 死门生还！意志不屈！',
      bannerEn: '✨ ' + heroName + ' resisted Death\'s Door!',
      bannerText: isEn ? ('✨ ' + heroName + ' resisted Death\'s Door!') : ('✨ ' + heroName + ' 死门生还！意志不屈！')
    };
  }


  function computeReactionImpactFeel(rxTier, isCrit, isBoss, opts) {
    var reduced = !!(opts && opts.reducedMotion);
    var tier = (rxTier === 'triple' || rxTier === 'dual') ? rxTier : 'hit';
    var baseStop = tier === 'triple' ? 88 : (tier === 'dual' ? 52 : (isCrit ? 36 : 0));
    var baseShake = tier === 'triple' ? 8 : (tier === 'dual' ? 5 : (isCrit ? 3 : 0));
    if (isBoss && baseStop > 0) baseStop = Math.min(100, baseStop + 10);
    if (isBoss && baseShake > 0) baseShake = Math.min(10, baseShake + 1);
    if (reduced) {
      return { tier: tier, hitStopMs: Math.min(20, Math.round(baseStop * 0.25)), shakePx: 0, flashAlpha: 0, flashColor: 'transparent', reducedMotion: true };
    }
    var color = tier === 'triple' ? '#ffd166' : (tier === 'dual' ? '#7bdff2' : (isCrit ? '#ff6b6b' : '#ffffff'));
    var alpha = tier === 'triple' ? 0.28 : (tier === 'dual' ? 0.18 : (isCrit ? 0.14 : 0));
    return { tier: tier, hitStopMs: baseStop, shakePx: baseShake, flashAlpha: alpha, flashColor: color, reducedMotion: false };
  }

  global.DDPuppetJuice = {
    HERO_CURVES: HERO_CURVES,
    HITSTOP_TIERS: HITSTOP_TIERS,
    LIFECYCLE_EVENTS: LIFECYCLE_EVENTS,
    triggerTieredImpact: triggerTieredImpact,
    spawnKillAfterimage: spawnKillAfterimage,
    triggerResolveAwakening: triggerResolveAwakening,
    triggerLifecycle: triggerLifecycle,
    triggerStatusCue: triggerStatusCue,
    triggerImpactVignette: triggerImpactVignette,
    resolveStatusCueFromUnit: resolveStatusCueFromUnit,
    resetUnitDrift: resetUnitDrift,
    resolveReactionJuiceSpec: resolveReactionJuiceSpec,
    resolveCriticalDangerCue: resolveCriticalDangerCue,
    computeComboMomentumTier: computeComboMomentumTier,
    resolveBossPhase2DramaSpec: resolveBossPhase2DramaSpec,
    triggerBossPhase2Drama: triggerBossPhase2Drama,
    resolveDeathsDoorSaveSpec: resolveDeathsDoorSaveSpec,
    computeReactionImpactFeel: computeReactionImpactFeel
  };

  var _cleanupJuice = function () { if (shakeTimer) { clearTimeout(shakeTimer); shakeTimer = null; } if (_vigTimer) { clearTimeout(_vigTimer); _vigTimer = null; } };
  if (typeof window.addEventListener === 'function') { window.addEventListener('beforeunload', _cleanupJuice); window.addEventListener('pagehide', _cleanupJuice); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_vfx_perf_guard.js === */
/* Overload Chibi-Dungeon — M05/W3-3/W3-POST/W4-4 Banana 3.0 VFX Matrix, Live SFX Pairing, 0% Occlusion & M03 Perf/Leak Guard
 * External zero-line mount for index.html. Zero backdrop-filter.
 * - Routes Elemental Resonance Detonations & W3-3/W4-4 Combat & Town Event Bursts to 512x512 Banana 3.0 WebP assets
 *   (burn, shock, blight/poison, bleed, freeze/ice, armor_sunder, resonance_cascade, bounty_seal,
 *    telegraph_counter, telegraph_unleashed, deaths_door_survive, camp_rest, ambush_alert, relic_forge, crit_execute)
 * - Bilingual ZH/EN live channel auto-triggering (#narrationBanner, #cPaneLog, #stageCalloutLayer) paired with Gate-6 DDAudioSfx cues
 * - Visible-host resolution: dungeon VFX mount on visible #stageViewport, town/forge VFX mount as fixed viewport overlay (never inside hidden #dungeonView)
 * - Strict Z-index layering: dungeon VFX bursts (z:48-50) sit below HP/stress bars (z:70), Boss HP bar (z:78), and callouts (z:88)
 * - Per-event 650ms anti-spam cooldown + automatic VFX DOM leak sweeper (TTL 1800ms -> 0 leaked nodes)
 * - Dual-viewport (390x844 portrait & 844x390 landscape) 0px horizontal overflow + >=44x44px touch target floor
 */
(function (global) {
  'use strict';
  var hasWindow = typeof window !== 'undefined';
  var hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_VFX_PERF_GUARD_LOADED__) return;
  if (hasWindow) window.__DD_VFX_PERF_GUARD_LOADED__ = true;

  var VFX_SELECTORS = '.vfx-img-burst, .vfx-impact-ring, .vfx-projectile, .cast-tag, .callout, .dd-callout, .dd-kill-afterimage, .dd-m5-float-num, .dd-sig-vfx';
  var _activeSigVfxNodes = [];
  var MAX_ACTIVE_SIG_VFX = 16;
  var _cachedAnimSpeed = { val: 1, ts: 0 };
  var MAX_TTL_MS = 1800;
  var EVENT_COOLDOWN_MS = 650;
  var lastEventTs = {};
  var lastBannerSig = '';
  var lastLogSig = '';

  var TOUCH_TARGET_SELECTORS = [
    '.q-btn', '.tab-btn', '.nav-tab', '.sk-btn', '.dd-skill-btn', '.dd-util-btn', '.bs-tab-btn',
    '.supply-btn', '.supply-item', '.corridor-btn', '.move-btn', '.m-hud-tab', '.mini-tab',
    '.eq-slot', '.eq-slot button', '.pd-slot',
    '#btnCloseGlossary', '#btnCloseSettings', '#btnCloseEquipScreen', '#btnCloseFullMap',
    '.dd-party-btn', '.dd-party-save-btn', '.dd-supply-preset-btn', '.dd-theme-toggle', '.dd-theme-chip', '.dd-bounty-btn'
  ];

  var DETONATE_VFX_MAP = {
    burn: 'vfx_detonate_burn',
    fire: 'vfx_detonate_burn',
    shock: 'vfx_detonate_shock',
    thunder: 'vfx_detonate_shock',
    blight: 'vfx_detonate_blight',
    poison: 'vfx_detonate_blight',
    bleed: 'vfx_detonate_bleed',
    freeze: 'vfx_detonate_freeze',
    ice: 'vfx_detonate_freeze',
    sunder: 'vfx_armor_sunder'
  };

  var EVENT_VFX_MAP = {
    resonance_cascade: 'vfx_resonance_cascade',
    bounty_seal: 'vfx_bounty_seal',
    telegraph_counter: 'vfx_telegraph_counter',
    telegraph_unleashed: 'vfx_telegraph_unleashed',
    deaths_door_survive: 'vfx_deaths_door_survive',
    armor_sunder: 'vfx_armor_sunder',
    camp_rest: 'vfx_camp_rest',
    ambush_alert: 'vfx_ambush_alert',
    relic_forge: 'vfx_relic_forge',
    crit_execute: 'vfx_crit_execute',
    trap_spring: 'vfx_trap_spring',
    curio_treasure: 'vfx_curio_treasure',
    bleed_blight_tick: 'vfx_bleed_blight_tick',
    victory_banner: 'vfx_victory_banner',
    stun_stars: 'vfx_stun_stars',
    guard_aegis: 'vfx_guard_aegis',
    boss_charge_omen: 'vfx_boss_charge_omen',
    retreat_smoke: 'vfx_retreat_smoke',
    stress_heal_halo: 'vfx_stress_heal_halo',
    torch_snuff_dark: 'vfx_torch_snuff_dark',
    torch_relight_flame: 'vfx_torch_relight_flame',
    boss_phase2_enrage: 'vfx_boss_phase2_enrage',
    deathblow_skull: 'vfx_deathblow_skull',
    scout_reveal: 'vfx_scout_reveal',
    hunger_check: 'vfx_hunger_check',
    sanctuary_upgrade: 'vfx_sanctuary_upgrade',
    overload_resonance_burst: 'vfx_overload_resonance_burst',
    relic_drop_legendary: 'vfx_relic_drop_legendary',
    party_wipe_eclipse: 'vfx_party_wipe_eclipse',
    hero_levelup_crest: 'vfx_hero_levelup_crest',
    debuff_mark_hex: 'vfx_debuff_mark_hex'
  };

  var EVENT_SFX_MAP = {
    resonance_cascade: 'resonance_burst',
    bounty_seal: 'bounty_complete',
    telegraph_counter: 'reaction',
    telegraph_unleashed: 'stress',
    deaths_door_survive: 'deaths_door',
    armor_sunder: 'crit',
    camp_rest: 'heal',
    ambush_alert: 'stress',
    relic_forge: 'forge',
    crit_execute: 'crit',
    trap_spring: 'hit',
    curio_treasure: 'bounty_complete',
    bleed_blight_tick: 'hit',
    victory_banner: 'victory',
    stun_stars: 'hit',
    guard_aegis: 'equip',
    boss_charge_omen: 'stress',
    retreat_smoke: 'dodge',
    stress_heal_halo: 'heal',
    torch_snuff_dark: 'stress',
    torch_relight_flame: 'heal',
    boss_phase2_enrage: 'boss_phase2',
    deathblow_skull: 'deaths_door',
    scout_reveal: 'bounty_complete',
    hunger_check: 'stress',
    sanctuary_upgrade: 'forge',
    overload_resonance_burst: 'resonance_burst',
    relic_drop_legendary: 'bounty_complete',
    party_wipe_eclipse: 'deaths_door',
    hero_levelup_crest: 'victory',
    debuff_mark_hex: 'stress'
  };

  function _hasOwn(obj, key) {
    return !!(obj && Object.prototype.hasOwnProperty.call(obj, key));
  }

  function resolveDetonateVfx(elem) {
    var k = String(elem || '').toLowerCase();
    return _hasOwn(DETONATE_VFX_MAP, k) ? DETONATE_VFX_MAP[k] : 'vfx_reaction';
  }

  function resolveEventVfx(eventKey) {
    var k = String(eventKey || '').toLowerCase();
    return _hasOwn(EVENT_VFX_MAP, k) ? EVENT_VFX_MAP[k] : null;
  }

  function playPairedSfx(eventKey) {
    try {
      var k = String(eventKey || '').toLowerCase();
      var sfxKey = _hasOwn(EVENT_SFX_MAP, k) ? EVENT_SFX_MAP[k] : null;
      if (sfxKey && global && global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
        return global.DDAudioSfx.playSfx(sfxKey);
      }
    } catch (_) {}
    return false;
  }

  function isElementVisible(el) {
    if (!el) return false;
    if (el.classList && el.classList.contains('hidden')) return false;
    try {
      if (hasWindow && window.getComputedStyle) {
        var st = window.getComputedStyle(el);
        if (st && (st.display === 'none' || st.visibility === 'hidden')) return false;
      }
    } catch (_) {}
    return true;
  }

  function resolveVisibleVfxHost(hostEl) {
    if (!hasDoc) return { host: null, fixed: false };
    if (hostEl && isElementVisible(hostEl)) return { host: hostEl, fixed: false };
    var dungeonView = document.getElementById('dungeonView');
    if (dungeonView && isElementVisible(dungeonView)) {
      var vp = document.getElementById('stageViewport');
      return { host: (vp && isElementVisible(vp)) ? vp : dungeonView, fixed: false };
    }
    return { host: document.body, fixed: true };
  }

  function spawnEventVfx(eventKey, hostEl) {
    var k = String(eventKey || '').toLowerCase();
    var name = resolveEventVfx(k);
    if (!name) return null;
    var spd = 1;
    if (hasDoc && typeof getComputedStyle === 'function') {
      try { var _sv = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--anim-speed')); if (isFinite(_sv) && _sv >= 1 && _sv <= 4) spd = _sv; } catch (_) {}
    }
    var now = Date.now();
    var coolMs = Math.max(140, Math.round(EVENT_COOLDOWN_MS / spd));
    if (lastEventTs[k] && (now - lastEventTs[k]) < coolMs) return null;
    lastEventTs[k] = now;

    playPairedSfx(k);
    if (!hasDoc) return { eventKey: k, asset: '../assets/dd_vfx/' + name + '.webp' };
    try {
      var target = resolveVisibleVfxHost(hostEl);
      var host = target.host;
      if (!host) return null;
      var img = document.createElement('img');
      img.className = 'vfx-img-burst big dd-event-vfx';
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      img.setAttribute('data-vfx-event', k);
      img.setAttribute('data-vfx-ts', String(now));
      img.onerror = function () { try { if (img && img.remove) img.remove(); } catch (_) {} };

      img.src = '../assets/dd_vfx/' + name + '.webp';
      var hRect = (host && host.getBoundingClientRect) ? host.getBoundingClientRect() : null;
      var hW = (hRect && hRect.width > 40) ? hRect.width : (window.innerWidth || 960);
      var hH = (hRect && hRect.height > 40) ? hRect.height : (window.innerHeight || 540);
      var topPad = 0;
      try {
        var tb = document.querySelector('.stage-topbar');
        if (tb && tb.getBoundingClientRect && hRect) {
          var tbR = tb.getBoundingClientRect();
          if (tbR.bottom > hRect.top && tbR.top < hRect.bottom) topPad = Math.max(0, Math.round(tbR.bottom - hRect.top));
        }
      } catch (_) {}
      var safeH = Math.max(80, hH - topPad);
      var sz = Math.round(Math.max(108, Math.min(184, Math.min(hW * 0.42, safeH * 0.58))));
      var cy = Math.round(topPad + safeH * 0.46);
      var posCss = target.fixed ? ('position:fixed;left:50%;top:' + Math.max(Math.round(sz * 0.55) + 8, Math.round((window.innerHeight || 540) * 0.46)) + 'px;z-index:210;') : ('position:absolute;left:50%;top:' + Math.max(Math.round(topPad + sz * 0.52), cy) + 'px;z-index:50;');
      img.style.cssText = posCss + 'width:' + sz + 'px;height:' + sz + 'px;transform:translate(-50%,-50%);pointer-events:none;object-fit:contain;animation:ddEventVfxPop calc(0.68s / var(--anim-speed,1)) ease-out forwards;';
      try {
        var activeVfx = document.querySelectorAll('.dd-event-vfx');
        if (activeVfx && activeVfx.length >= 3) {
          for (var ai = 0; ai <= activeVfx.length - 3; ai++) {
            try { if (activeVfx[ai] && activeVfx[ai].remove) activeVfx[ai].remove(); } catch (_) {}
          }
        }
      } catch (_) {}
      host.appendChild(img);
      setTimeout(function () { try { if (img && img.remove) img.remove(); } catch (_) {} }, Math.max(200, Math.round(720 / spd)));
      return img;
    } catch (_) {
      return null;
    }
  }

  function injectStyles() {
    if (!hasDoc || document.getElementById('ddVfxPerfGuardStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddVfxPerfGuardStyle';
    var touchGroup = TOUCH_TARGET_SELECTORS.join(',');
    style.textContent =
      '@keyframes ddEventVfxPop{0%{opacity:0;transform:translate(-50%,-50%) scale(.45);}24%{opacity:1;transform:translate(-50%,-50%) scale(1.08);}100%{opacity:0;transform:translate(-50%,-50%) scale(1.22);}}' +
      '.vfx-img-burst,.vfx-impact-ring,.vfx-projectile{pointer-events:none!important;z-index:48!important;}' +
      '.vfx-img-burst.big,.vfx-img-burst.crit-overlay{z-index:50!important;transform-origin:50% 42%!important;}' +
      '.vfx-img-burst.dd-event-vfx{pointer-events:none!important;}' +
      '.unit-bars,.dd-unit-bars,.dd-hp-bar,.dd-stress-bar,.unit-meta,.unit-name{position:relative;z-index:70!important;}' +
      '#bossHpBarWrap{z-index:92!important;}' +
      '.callout,.dd-callout,.float-callout,.cast-tag{z-index:82!important;pointer-events:none!important;}' +
      '@media (max-width:900px) and (min-height:451px){' +
        'html,body,#hamletView,#dungeonView,#equipScreenView{max-width:100vw!important;overflow-x:hidden!important;}' +
        touchGroup + '{min-height:44px;min-width:44px;box-sizing:border-box;}' +
        '#dungeonTopBar .q-btn,.top-bar .q-btn,#hamletTopBar .q-btn{min-height:32px!important;min-width:32px!important;padding:4px 8px!important;}' +
        '#btnCloseGlossary,#btnCloseSettings,#btnCloseEquipScreen,#btnCloseFullMap{padding:8px 14px!important;}' +
        '#btnHudPass,#btnHudMoveFwd,#btnHudMoveBack,#btnHudFlee{min-height:40px;min-width:40px;flex-shrink:0;}' +
        '#btnHudFlee{margin-left:8px!important;}' +
        '#settingsModal,#glossaryModal,#fullMapModal,#unitDetailModal,#confirmActionModal,#battleReportModal,#ddFeedbackModal{padding:8px!important;box-sizing:border-box!important;max-width:100vw!important;overflow-x:hidden!important;}' +
        '#settingsModal>* ,#glossaryModal>* ,#fullMapModal>* ,#unitDetailModal>* ,#confirmActionModal>* ,#battleReportModal>* ,#ddFeedbackModal>*{max-width:calc(100vw - 16px)!important;max-height:calc(100dvh - 16px)!important;overflow-y:auto!important;overflow-x:hidden!important;box-sizing:border-box!important;}' +
      '}' +
      '@media (max-width:420px){' +
        '#stageFloor .team-side{gap:2px!important;}' +
        '#stageFloor .dd-unit{width:clamp(48px,11.6vw,64px)!important;}' +
        '.stage-topbar{z-index:30!important;}#bossHpBarWrap{top:104px!important;}' +
      '}' +
      '@media (max-height:450px){' +
        'html,body,#hamletView,#dungeonView,#equipScreenView{max-width:100vw!important;overflow-x:hidden!important;}' +
        '#dungeonTopBar .q-btn,.top-bar .q-btn{min-height:44px!important;min-width:44px!important;padding:4px 8px!important;}' +
        '#hudSkillRow .dd-skill-btn,#hudSkillRow .dd-util-btn,#btnHudPass,#btnHudMoveFwd,#btnHudMoveBack,#btnHudFlee{min-height:44px!important;min-width:44px!important;padding:4px 6px!important;flex-shrink:1!important;}' +
        '#btnHudFlee{margin-left:6px!important;}' +
      '}' +
      '@media (prefers-reduced-motion:reduce){.dd-event-vfx,.vfx-img-burst,.vfx-impact-ring,.vfx-projectile{animation-duration:0.01ms!important;transition-duration:0.01ms!important;}}';
    document.head.appendChild(style);
  }

  function sweepLeakedVfx(forceAll) {
    if (!hasDoc) return 0;
    var removed = 0;
    try {
      var now = Date.now();
      var nodes = document.querySelectorAll(VFX_SELECTORS);
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        var ts = Number(el.getAttribute('data-vfx-ts') || '0');
        if (!ts) {
          el.setAttribute('data-vfx-ts', String(now));
          if (forceAll) {
            el.remove();
            removed++;
          }
        } else if (forceAll || (now - ts) >= MAX_TTL_MS) {
          el.remove();
          removed++;
        }
      }
    } catch (_) {}
    return removed;
  }

  function matchLogEventKey(text) {
    if (!text) return null;
    if (/阶段预警释放|telegraph.*unleashed|phase.*unleashed/i.test(text)) return 'telegraph_unleashed';
    if (/预警打断|反制成功|铁壁护卫|telegraph.*counter|countered.*telegraph/i.test(text)) return 'telegraph_counter';
    if (/死门不屈|死门存活|death'?s?\s*door.*(resist|surviv)/i.test(text)) return 'deaths_door_survive';
    if (/护甲崩解|破甲碎盾|armor\s*sunder|sundered/i.test(text)) return 'armor_sunder';
    if (/超载共振.*5层|5\/5.*共振|超载满爆|共振满层|overload\s*resonance\s*burst|5\/5\s*cascade/i.test(text)) return 'overload_resonance_burst';
    if (/共振链爆|超载共振.*爆发|resonance\s*(cascade|burst)/i.test(text)) return 'resonance_cascade';
    if (/悬赏完成|深渊悬赏.*达成|bounty\s*complete/i.test(text)) return 'bounty_seal';
    if (/施放扎营技能|守夜平安|安然入眠|扎营休整|营火回复|camp\s*rest|campfire\s*heal/i.test(text)) return 'camp_rest';
    if (/夜间遭到怪物伏击|未布置守夜警戒|夜袭|伏击|突袭警报|night\s*ambush|ambushed!/i.test(text)) return 'ambush_alert';
    if (/强化成功|锻造成功|强化至\+|遗物淬炼|forged|enhanced\s*\+/i.test(text)) return 'relic_forge';
    if (/暴击处决|绝杀暴击|暴击.*(击杀|击败)|critical\s*(execut|kill|slay)|executed!/i.test(text)) return 'crit_execute';
    if (/机关陷阱|触发陷阱|踩中陷阱|trap\s*(spring|sprung|trigger|hit)|unresolved\s*trap/i.test(text)) return 'trap_spring';
    if (/奇物收获|奇物触发|奇物净化|宝箱开启|寻宝|curio\s*(treasure|loot|reward)|treasure\s*chest/i.test(text)) return 'curio_treasure';
    if (/流血伤害|剧毒伤害|瘟疫跳伤|流血\s*-\d+|剧毒\s*-\d+|bleed\s*(tick|dmg)|blight\s*(tick|dmg)|poison\s*tick/i.test(text)) return 'bleed_blight_tick';
    if (/战斗胜利|大获全胜|首领已倒下|凯旋|victory!|battle\s*won|boss\s*defeated/i.test(text)) return 'victory_banner';
    if (/眩晕|晕眩|震晕|stunned!|dazed!/i.test(text)) return 'stun_stars';
    if (/护卫反击|援护|反击姿态|架盾|guarded!|riposte!/i.test(text)) return 'guard_aegis';
    if (/首领狂暴二阶段|觉醒释放深渊威压|蓄力预警|boss\s*charge|phase\s*2\s*awak/i.test(text)) return 'boss_charge_omen';
    if (/成功脱离战斗|撤退修理损耗|战略撤退|escaped\s*from\s*battle|retreated!/i.test(text)) return 'retreat_smoke';
    if (/压力恢复|减压|理智恢复|压力\s*-\d+|安抚|振奋减压|stress\s*(heal|relie|reduc|-\d+)|sanity\s*restor/i.test(text)) return 'stress_heal_halo';
    if (/火把熄灭|陷入漆黑|完全黑暗|光照归零|torch\s*(snuff|extinguish|out)|pitch\s*black/i.test(text)) return 'torch_snuff_dark';
    if (/点燃火把|重燃火把|光照\s*\+\d+|\+\d+\s*torchlight|torch\s*relit/i.test(text)) return 'torch_relight_flame';
    if (/狂暴二阶段|进入二阶段|深渊狂暴|phase\s*2\s*enrag|boss\s*enrag/i.test(text)) return 'boss_phase2_enrage';
    if (/致死打击|死门陨落|英勇阵亡|deathblow!?|slain\s*at\s*death'?s?\s*door/i.test(text)) return 'deathblow_skull';
    if (/侦查成功|侦察成功|前路已揭示|地图已侦查|发觉前方|scout(ed|ing)?\s*(success|reveal|map)/i.test(text)) return 'scout_reveal';
    if (/饥饿检定|腹中饥饿|干粮消耗|需要进食|hunger\s*(check|pang)|starving/i.test(text)) return 'hunger_check';
    if (/圣所升级|建筑升级|铁匠铺升级|酒馆升级|修道院升级|马车升级|sanctuary\s*upgrad|facility\s*upgrad|building\s*upgrad/i.test(text)) return 'sanctuary_upgrade';
    if (/传说遗物|神话遗物|获得传说|掉落传说|传奇装备|legendary\s*(relic|drop|loot|item)|mythic\s*relic/i.test(text)) return 'relic_drop_legendary';
    if (/全军覆没|全队阵亡|小队全灭|团灭|远征失败|party\s*(wiped|wipe|defeated)|expedition\s*failed/i.test(text)) return 'party_wipe_eclipse';
    if (/决心等级提升|英雄升级|升至\s*Lv\.?\d+|等级提升|level\s*up!?|resolve\s*level\s*up/i.test(text)) return 'hero_levelup_crest';
    if (/被标记|猎杀标记|施加诅咒|陷入虚弱|破防标记|marked!|hexed!|cursed\s*mark/i.test(text)) return 'debuff_mark_hex';
    return null;
  }

  function maybeTriggerLogEventVfx(text) {
    var key = matchLogEventKey(text);
    if (!key) return null;
    return spawnEventVfx(key);
  }

  function checkBannerChannel() {
    if (!hasDoc) return;
    var banner = document.getElementById('narrationBanner');
    if (!banner || !banner.classList || !banner.classList.contains('show')) return;
    var txt = (banner.textContent || '').trim();
    if (!txt || txt === lastBannerSig) return;
    lastBannerSig = txt;
    maybeTriggerLogEventVfx(txt);
  }

  function checkLogPaneChannel() {
    if (!hasDoc) return;
    var pane = document.getElementById('cPaneLog');
    if (!pane) return;
    var sig = (pane.dataset && pane.dataset.logSig) || String(pane.childElementCount);
    if (!sig || sig === lastLogSig) return;
    lastLogSig = sig;
    var lastNode = pane.lastElementChild;
    var txt = lastNode ? (lastNode.textContent || '') : (pane.textContent || '');
    maybeTriggerLogEventVfx(txt);
  }

  var TACTICAL_CRESCENDOS = Object.freeze({
    boss_phase2: {
      id: 'boss_phase2',
      vfxKey: 'telegraph_unleashed',
      sfxKey: 'boss_roar',
      color: '#ef4444',
      labelZh: '⚠ BOSS 二阶段狂暴蓄力！',
      labelEn: '⚠ BOSS PHASE 2 UNLEASHED!',
      holdMs: 780
    },
    triple_reaction: {
      id: 'triple_reaction',
      vfxKey: 'rx_triple_burst',
      sfxKey: 'rx_triple',
      color: '#a855f7',
      labelZh: '⚡ 三元素终极反应引爆！',
      labelEn: '⚡ TRIPLE REACTION DETONATED!',
      holdMs: 820
    },
    deaths_door_save: {
      id: 'deaths_door_save',
      vfxKey: 'heal_burst',
      sfxKey: 'heal',
      color: '#22c55e',
      labelZh: '💚 死门逆转急救！',
      labelEn: "💚 DEATH'S DOOR SAVED!",
      holdMs: 680
    },
    virtue_awakening: {
      id: 'virtue_awakening',
      vfxKey: 'virtue_burst',
      sfxKey: 'virtue',
      color: '#f59e0b',
      labelZh: '✨ 决意觉醒 · 士气高涨！',
      labelEn: '✨ VIRTUE AWAKENED!',
      holdMs: 860
    }
  });

  function resolveCrescendoSpec(kind) {
    if (typeof kind !== 'string' || !Object.prototype.hasOwnProperty.call(TACTICAL_CRESCENDOS, kind)) return null;
    return TACTICAL_CRESCENDOS[kind];
  }

  function triggerTacticalCrescendo(kind, detail) {
    var spec = resolveCrescendoSpec(kind);
    if (!spec) return null;
    var spawnedVfx = false;
    try {
      if (hasDoc && typeof spawnEventVfx === 'function') {
        spawnedVfx = !!spawnEventVfx(spec.vfxKey);
      }
    } catch (_) {}
    var playedSfx = false;
    try {
      if (global && global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
        var _curVoices = (typeof global.DDAudioSfx.getActiveVoices === 'function') ? global.DDAudioSfx.getActiveVoices() : 0;
        if (_curVoices < 12) global.DDAudioSfx.playSfx(spec.sfxKey);
        playedSfx = true;
      } else if (global && global.DDAudioSfx && typeof global.DDAudioSfx.play === 'function') {
        global.DDAudioSfx.play(spec.sfxKey);
        playedSfx = true;
      }
    } catch (_) {}
    var customTitle = (detail && typeof detail.label === 'string' && detail.label.trim()) ? detail.label.trim() : null;
    return {
      kind: spec.id,
      vfxKey: spec.vfxKey,
      sfxKey: spec.sfxKey,
      color: spec.color,
      labelZh: customTitle || spec.labelZh,
      labelEn: customTitle || spec.labelEn,
      holdMs: spec.holdMs,
      spawnedVfx: spawnedVfx,
      playedSfx: playedSfx
    };
  }

  function init() {
    if (global && global.DDEvents && typeof global.DDEvents.on === 'function' && !init._sigBound) {
      init._sigBound = true;
      global.DDEvents.on('combat:sig_mechanic', function (p) { if (p && p.heroId) spawnHeroSigVfx(p.heroId, p); });
    }
    if (global.__ddVfxPerfGuardInit) return;
    global.__ddVfxPerfGuardInit = true;
    if (!hasDoc) return;
    try {
      injectStyles();

      // Explicit DDEvents subscription (zero MutationObserver)
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('vfx:callout', function (ev) {
          if (ev && ev.el) applyCalloutLaneOffset(ev.el, ev.unitUid || 'u', Date.now(), ev.opts);
        });
        global.DDEvents.on('perf:frame_samples', function (ev) {
          if (ev && Array.isArray(ev.samples)) evaluateFrameBudgetHealth(ev.samples, ev.opts);
        });
        global.DDEvents.on('banner:show', function (ev) {
          var txt = ev && ev.text ? String(ev.text).trim() : '';
          if (txt && txt !== lastBannerSig) { lastBannerSig = txt; maybeTriggerLogEventVfx(txt); }
        });
        global.DDEvents.on('log:add', function (ev) {
          var txt = ev && ev.msg ? String(ev.msg).trim() : '';
          if (txt) maybeTriggerLogEventVfx(txt);
        });
        global.DDEvents.on('combat:hit', function (ev) {
          if (ev && ev.isCrit) spawnEventVfx('crit_execute');
        });
        global.DDEvents.on('combat:boss_phase2', function (ev) {
          triggerTacticalCrescendo('boss_phase2', ev);
        });
        global.DDEvents.on('combat:boss_telegraph_broken', function (ev) {
          triggerTacticalCrescendo('boss_telegraph_broken', ev);
        });
        global.DDEvents.on('combat:reaction:triple', function (ev) {
          triggerTacticalCrescendo('triple_reaction', ev);
        });
        global.DDEvents.on('combat:deaths_door_save', function (ev) {
          triggerTacticalCrescendo('deaths_door_save', ev);
        });
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) sweepLeakedVfx(true);
      });

      var _lastTickMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      var _frameSamples = [];
      var sweepTimer = setInterval(function () {
        if (typeof document !== 'undefined' && document.hidden) return;
        sweepLeakedVfx(false);
        var nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        _frameSamples.push(Math.max(1, Math.min(200, (nowMs - _lastTickMs) / 60)));
        _lastTickMs = nowMs;
        if (_frameSamples.length >= 6) {
          if (global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('perf:frame_samples', { samples: _frameSamples.slice() });
          }
          _frameSamples.length = 0;
        }
      }, 1000);
      var _cleanupVfx = function () {
        clearInterval(sweepTimer);
        sweepLeakedVfx(true);
      };
      window.addEventListener('beforeunload', _cleanupVfx);
      window.addEventListener('pagehide', _cleanupVfx);
    } catch (_) {}
  }

  function resolveVfxQualityTier(opts) {
    var o = (opts && typeof opts === 'object') ? opts : {};
    var reduced = false;
    if (typeof o.reducedMotion === 'boolean') {
      reduced = o.reducedMotion;
    } else if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      try { reduced = !!window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}
    }
    if (reduced) {
      return { tier: 'reduced', maxConcurrentNodes: 2, allowScreenShake: false, allowCrescendo: false, particleScale: 0.25 };
    }
    var cores = Number(o.hardwareConcurrency != null ? o.hardwareConcurrency : (typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : 8));
    var mem = Number(o.deviceMemory != null ? o.deviceMemory : (typeof navigator !== 'undefined' ? navigator.deviceMemory : 8));
    var active = Number(o.activeNodes != null ? o.activeNodes : 0);
    if (!Number.isFinite(cores) || cores <= 0) cores = 4;
    if (!Number.isFinite(mem) || mem <= 0) mem = 4;
    if (!Number.isFinite(active) || active < 0) active = 0;

    if (cores <= 2 || mem <= 2 || active >= 18) {
      return { tier: 'low', maxConcurrentNodes: 6, allowScreenShake: false, allowCrescendo: true, particleScale: 0.55 };
    }
    if (cores <= 4 || mem <= 4 || active >= 10) {
      return { tier: 'medium', maxConcurrentNodes: 10, allowScreenShake: true, allowCrescendo: true, particleScale: 0.8 };
    }
    return { tier: 'high', maxConcurrentNodes: 16, allowScreenShake: true, allowCrescendo: true, particleScale: 1.0 };
  }

  function evaluateFrameBudgetHealth(frameSamplesMs, opts) {
    var isEn = !!(opts && opts.forceEn);
    var samples = Array.isArray(frameSamplesMs)
      ? frameSamplesMs.map(Number).filter(function (v) { return Number.isFinite(v) && v > 0 && v < 1000; })
      : [];
    if (!samples.length) {
      return {
        sampleCount: 0,
        avgMs: 16.7,
        p95Ms: 16.7,
        avgFps: 60,
        droppedPct: 0,
        recommendedTier: 'high',
        shouldStepDown: false,
        summaryZh: '🎞️ 帧率预算：稳定 60 FPS（高画质）',
        summaryEn: '🎞️ Frame Budget: Stable 60 FPS (High)',
        summaryText: isEn ? '🎞️ Frame Budget: Stable 60 FPS (High)' : '🎞️ 帧率预算：稳定 60 FPS（高画质）'
      };
    }
    var sorted = samples.slice().sort(function (a, b) { return a - b; });
    var sum = 0, dropped = 0;
    for (var i = 0; i < sorted.length; i++) {
      sum += sorted[i];
      if (sorted[i] > 22) dropped++;
    }
    var avgMs = Math.round((sum / sorted.length) * 10) / 10;
    var p95Ms = Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] * 10) / 10;
    var avgFps = Math.min(120, Math.max(1, Math.round(1000 / Math.max(1, avgMs))));
    var droppedPct = Math.round((dropped / sorted.length) * 100);
    var recommendedTier = (p95Ms >= 36 || droppedPct >= 30) ? 'low' : ((p95Ms >= 24 || droppedPct >= 15) ? 'medium' : 'high');
    var shouldStepDown = recommendedTier !== 'high';
    var summaryZh = '🎞️ 帧率预算：均 ' + avgFps + ' FPS（p95 ' + p95Ms + 'ms · 掉帧 ' + droppedPct + '%）· 建议档位 ' + recommendedTier;
    var summaryEn = '🎞️ Frame Budget: Avg ' + avgFps + ' FPS (p95 ' + p95Ms + 'ms · Drops ' + droppedPct + '%) · Tier: ' + recommendedTier;
    return {
      sampleCount: sorted.length,
      avgMs: avgMs,
      p95Ms: p95Ms,
      avgFps: avgFps,
      droppedPct: droppedPct,
      recommendedTier: recommendedTier,
      shouldStepDown: shouldStepDown,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  var _calloutLaneMap = Object.create(null);
  function allocateCalloutLane(unitUid, nowMs, opts) {
    var uid = (typeof unitUid === 'string' && unitUid && unitUid !== '__proto__' && unitUid !== 'constructor') ? unitUid : '_global';
    var t = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var maxLanes = (opts && Number.isFinite(Number(opts.maxLanes))) ? Math.max(2, Math.min(6, Math.floor(Number(opts.maxLanes)))) : 4;
    var stepPx = (opts && Number.isFinite(Number(opts.stepPx))) ? Math.max(12, Math.min(40, Math.round(Number(opts.stepPx)))) : 22;
    var decayMs = (opts && Number.isFinite(Number(opts.decayMs))) ? Math.max(200, Math.min(2000, Math.round(Number(opts.decayMs)))) : 650;
    var mapKeys = Object.keys(_calloutLaneMap);
    if (mapKeys.length > 64) {
      for (var mk = 0; mk < mapKeys.length; mk++) {
        var arr = _calloutLaneMap[mapKeys[mk]];
        if (!Array.isArray(arr) || arr.every(function (ts) { return (t - ts) >= decayMs * 2; })) {
          delete _calloutLaneMap[mapKeys[mk]];
        }
      }
    }
    var slots = _calloutLaneMap[uid];
    if (!Array.isArray(slots) || slots.length !== maxLanes) {
      slots = new Array(maxLanes).fill(0);
      _calloutLaneMap[uid] = slots;
    }
    var chosen = 0;
    var oldestTime = Infinity;
    for (var i = 0; i < maxLanes; i++) {
      if (t - slots[i] >= decayMs) {
        chosen = i;
        break;
      }
      if (slots[i] < oldestTime) {
        oldestTime = slots[i];
        chosen = i;
      }
    }
    slots[chosen] = t;
    return { lane: chosen, offsetY: -chosen * stepPx, offsetX: (chosen % 2 === 0 ? -1 : 1) * Math.min(18, chosen * 6) };
  }


  var HERO_SIG_VFX_PRESETS = Object.freeze({
    ds_whale:         { id: 'sig_tide',     shape: 'ripple_ring',    color: '#18b6d4', evoColor: '#67e8f9', maxSizePx: 42, durationMs: 420 },
    gpt_dragon:       { id: 'sig_heat',     shape: 'ember_burst',    color: '#ff5a1f', evoColor: '#fde047', maxSizePx: 44, durationMs: 440 },
    claude_flame:     { id: 'sig_sunlit',   shape: 'solar_halo',     color: '#f5c542', evoColor: '#fff7cc', maxSizePx: 40, durationMs: 400 },
    gemini_cat:       { id: 'sig_twin',     shape: 'eclipse_arc',    color: '#8b7bff', evoColor: '#ffd166', maxSizePx: 40, durationMs: 380 },
    grok_vamp:        { id: 'sig_chalice',  shape: 'crimson_drop',   color: '#d91e41', evoColor: '#fb7185', maxSizePx: 38, durationMs: 420 },
    qwen_summon:      { id: 'sig_swarm',    shape: 'hex_ring',       color: '#6366f1', evoColor: '#a5b4fc', maxSizePx: 42, durationMs: 410 },
    sd_seed:          { id: 'sig_catalyst', shape: 'alch_ring',      color: '#a855f7', evoColor: '#e9d5ff', maxSizePx: 42, durationMs: 400 },
    llama_alpaca:     { id: 'sig_hexpact',  shape: 'rune_halo',      color: '#14b8a6', evoColor: '#99f6e4', maxSizePx: 40, durationMs: 420 },
    wenxin_antique:   { id: 'sig_kiln',     shape: 'porcelain_ring', color: '#3b82f6', evoColor: '#93c5fd', maxSizePx: 42, durationMs: 430 },
    minimax_conch:    { id: 'sig_conch',    shape: 'sonar_wave',     color: '#fb923c', evoColor: '#fed7aa', maxSizePx: 42, durationMs: 420 },
    kimi_moon:        { id: 'sig_bounty',   shape: 'lunar_cross',    color: '#e2e8f0', evoColor: '#f8fafc', maxSizePx: 40, durationMs: 390 },
    glm_fox:          { id: 'sig_fox',      shape: 'fox_flame',      color: '#38bdf8', evoColor: '#bae6fd', maxSizePx: 40, durationMs: 400 },
    mistral_baguette: { id: 'sig_tempo',    shape: 'rapier_arc',     color: '#f59e0b', evoColor: '#fef08a', maxSizePx: 40, durationMs: 380 },
    longcat_hunter:   { id: 'sig_trophy',   shape: 'hunter_sigil',   color: '#84cc16', evoColor: '#d9f99d', maxSizePx: 42, durationMs: 410 },
    mimo_jester:      { id: 'sig_encore',   shape: 'curtain_star',   color: '#ec4899', evoColor: '#fbcfe8', maxSizePx: 44, durationMs: 430 }
  });

  function spawnHeroSigVfx(heroId, opts) {
    var spec = Object.prototype.hasOwnProperty.call(HERO_SIG_VFX_PRESETS, heroId) ? HERO_SIG_VFX_PRESETS[heroId] : null;
    if (!spec) return { ok: false, reason: 'unknown_hero' };
    var evo = (opts && Number(opts.evoStage) > 0) ? Number(opts.evoStage) : 0;
    var color = evo > 0 ? spec.evoColor : spec.color;
    var accent = evo > 0 ? spec.color : spec.evoColor;
    var sizePx = Math.min(44, spec.maxSizePx);
    var spd = 1;
    var _nowSpd = Date.now();
    if (_nowSpd - _cachedAnimSpeed.ts < 500) {
      spd = _cachedAnimSpeed.val;
    } else if (hasDoc && typeof getComputedStyle === 'function') {
      try {
        var _sv = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--anim-speed'));
        if (isFinite(_sv) && _sv >= 1 && _sv <= 4) spd = _sv;
        _cachedAnimSpeed.val = spd;
        _cachedAnimSpeed.ts = _nowSpd;
      } catch (_) {}
    }
    var durMs = Math.max(160, Math.round(spec.durationMs / spd));
    if (!hasDoc) return { ok: true, id: spec.id, shape: spec.shape, color: color, accent: accent, sizePx: sizePx, durationMs: durMs, evo: evo };
    var dvCheck = document.getElementById('dungeonView');
    if (dvCheck && !isElementVisible(dvCheck)) {
      return { ok: true, id: spec.id, shape: spec.shape, color: color, accent: accent, sizePx: sizePx, durationMs: durMs, evo: evo, skippedHidden: true };
    }
    var host = (opts && opts.unitUid) ? document.querySelector('[data-unit-uid="' + opts.unitUid + '"] .unit-pedestal') : null;
    if (!host) { var _rv = resolveVisibleVfxHost(); host = _rv && _rv.host; }
    if (!host || typeof host.appendChild !== 'function') return { ok: true, id: spec.id, shape: spec.shape, color: color, accent: accent, sizePx: sizePx, durationMs: durMs, evo: evo };
    while (_activeSigVfxNodes.length >= MAX_ACTIVE_SIG_VFX) {
      var _oldSig = _activeSigVfxNodes.shift();
      if (_oldSig && _oldSig.parentNode) _oldSig.parentNode.removeChild(_oldSig);
    }
    var el = document.createElement('div');
    el.className = 'dd-sig-vfx dd-sig-' + spec.shape;
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('data-vfx-ts', String(Date.now()));
    el.setAttribute('data-evo', String(evo));
    el.setAttribute('data-sig-hero', heroId);
    if (el.style && el.style.setProperty) {
      el.style.setProperty('--sig-color', color);
      el.style.setProperty('--sig-accent', accent);
      el.style.setProperty('--sig-size', sizePx + 'px');
      el.style.setProperty('--sig-dur', durMs + 'ms');
    }
    host.appendChild(el);
    _activeSigVfxNodes.push(el);
    setTimeout(function () {
      var _idx = _activeSigVfxNodes.indexOf(el);
      if (_idx >= 0) _activeSigVfxNodes.splice(_idx, 1);
      if (el.parentNode) el.parentNode.removeChild(el);
    }, durMs + 40);
    return { ok: true, id: spec.id, shape: spec.shape, color: color, accent: accent, sizePx: sizePx, durationMs: durMs, evo: evo };
  }

  var api = {
    DETONATE_VFX_MAP: DETONATE_VFX_MAP,
    EVENT_VFX_MAP: EVENT_VFX_MAP,
    EVENT_SFX_MAP: EVENT_SFX_MAP,
    resolveDetonateVfx: resolveDetonateVfx,
    resolveEventVfx: resolveEventVfx,
    resolveVisibleVfxHost: resolveVisibleVfxHost,
    matchLogEventKey: matchLogEventKey,
    maybeTriggerLogEventVfx: maybeTriggerLogEventVfx,
    spawnEventVfx: spawnEventVfx,
    sweepLeakedVfx: sweepLeakedVfx,
    TACTICAL_CRESCENDOS: TACTICAL_CRESCENDOS,
    resolveCrescendoSpec: resolveCrescendoSpec,
    triggerTacticalCrescendo: triggerTacticalCrescendo,
    resolveVfxQualityTier: resolveVfxQualityTier,
    evaluateFrameBudgetHealth: evaluateFrameBudgetHealth,
    HERO_SIG_VFX_PRESETS: HERO_SIG_VFX_PRESETS,
    spawnHeroSigVfx: spawnHeroSigVfx,
    allocateCalloutLane: allocateCalloutLane,
    applyCalloutLaneOffset: function applyCalloutLaneOffset(el, unitUid, nowMs, opts) {
      var res = allocateCalloutLane(unitUid, nowMs, opts);
      if (el && el.style && el.style.setProperty) {
        el.style.setProperty('--co-x', res.offsetX + 'px');
        el.style.setProperty('--co-y', res.offsetY + 'px');
        el.style.setProperty('--dd-callout-dx', res.offsetX + 'px');
        el.style.setProperty('--dd-callout-dy', res.offsetY + 'px');
      }
      return res;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDVfxPerfGuard = api;

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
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
    } catch (_) {}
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
    } catch (_) {}
    return chosen;
  }

  // Apply synchronously before paint to guarantee 0 flicker
  var currentTheme = applyTheme(getSavedThemeId());

  function isEnglish() {
    try {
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
    } catch (_) {}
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
      '@media (max-width:600px){.hamlet-header{padding:5px 8px !important;gap:4px !important;}.hamlet-header .brand-title,.hamlet-header h1,#txtAppTitle{font-size:14px !important;line-height:1.2 !important;}.hamlet-header .res-pill{padding:2px 7px !important;font-size:11px !important;}.hamlet-header .q-btn{min-height:32px !important;padding:4px 8px !important;font-size:11px !important;}.hamlet-footer{padding:6px 8px max(6px,env(safe-area-inset-bottom)) !important;gap:5px !important;}.party-dock{gap:4px !important;}.dock-slot{padding:4px !important;min-height:0 !important;}.recruit-card,.roster-card{padding:8px 10px !important;gap:6px !important;}.stage-topbar{padding:4px 6px !important;gap:4px !important;flex-wrap:wrap !important;}.stage-tools{gap:4px !important;flex-wrap:wrap !important;}.stage-tools .q-btn{min-height:32px !important;padding:4px 7px !important;font-size:11px !important;}#btnStageToolsMore{display:inline-flex !important;align-items:center;justify-content:center;}.stage-tools:not(.dd-tools-expanded) #btnGlossaryStage,.stage-tools:not(.dd-tools-expanded) #btnLangStage,.stage-tools:not(.dd-tools-expanded) #btnDungeonEquip{display:none !important;}}' +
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
      'button:disabled,.q-btn:disabled,.dd-supply-preset-btn:disabled,.dd-party-btn:disabled{opacity:.48!important;filter:grayscale(.42);cursor:not-allowed!important;}' +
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
      try { _refreshCallbacks[i](); } catch (_) {}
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
          try { toggle.focus(); } catch (_) {}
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
    } catch (_) {}
  }

  var SUPPLY_PRESET_KEY = 'overload_dd_supply_preset_v1';
  var SUPPLY_PRESETS = [
    {
      id: 'balanced',
      icon: '⚖️',
      zh: '均衡标准',
      en: 'Balanced',
      hintZh: '全能均衡配给（适合常规推图）',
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
    } catch (_) {}
    return 'balanced';
  }

  function setSavedSupplyPresetId(id) {
    for (var i = 0; i < SUPPLY_PRESETS.length; i++) {
      if (SUPPLY_PRESETS[i].id === id) {
        try { localStorage.setItem(SUPPLY_PRESET_KEY, id); } catch (_) {}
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

    } catch (_) {}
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
    } catch (_) {}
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
    try { localStorage.setItem(PARTY_PRESET_KEY, JSON.stringify(list)); } catch (_) {}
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
    } catch (_) {}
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
        '<img src="' + esc(h.sprite) + '" alt="' + esc(h.zh_name) + '">' +
        '<div><div class="ght-name">' + esc(h.zh_name) + partyBadge + readyBadge + '</div><div class="ght-meta">' + stTag + ' · Lv.' + (h.skillLv || 1) + '</div></div>' +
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
          ? '<div class="ghb-cur"><b>Active Spec: [' + esc(spec.zh) + ']</b> · Passive "' + esc(passive ? passive.zh : '') + '": ' + esc(passive ? passive.desc : '') + '</div>'
          : '<div class="ghb-cur"><b>当前流派：【' + esc(spec.zh) + '】</b> · 被动「' + esc(passive ? passive.zh : '') + '」：' + esc(passive ? passive.desc : '') + '</div>')
      : '';
    var upBtnTxt = en
      ? ((h.skillLv || 1) >= 5 ? '✅ Max Tier' : (maxed ? '🔒 Req. Guild Lv.' + ((h.skillLv || 1) + 1) : '⬆️ Upgrade Skill Tier (' + cost + '🪙)'))
      : ((h.skillLv || 1) >= 5 ? '✅ 阶位已满' : (maxed ? '🔒 需公会 Lv.' + ((h.skillLv || 1) + 1) : '⬆️ 升级技能阶位 (' + cost + '🪙)'));

    var bannerHtml = '<div class="guild-hero-banner">' +
      '<img src="' + esc(h.sprite) + '" alt="' + esc(h.zh_name) + '">' +
      '<div class="ghb-info">' +
        '<div class="ghb-title"><span>' + esc(h.zh_name) + '</span>' +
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
      var mRole = mHook ? '<span class="guild-role-pill" style="background:' + esc(mHook.roleColor || '#facc15') + ';">' + esc(mHook.roleTag) + '</span>' : '';
      var mChips = (mHook && Array.isArray(mHook.tacticalStatuses) && mHook.tacticalStatuses.length)
        ? '<div class="guild-status-row">' + mHook.tacticalStatuses.map(function (stKey) { return '<span class="guild-st-chip">' + esc(chipMap[stKey] || stKey) + '</span>'; }).join('') + '</div>'
        : '';
      var mLoop = mHook && mHook.loopShort ? '<div class="guild-mech-loop">' + esc(mHook.loopShort) + '</div>' : '';
      var mSyn = mHook && mHook.s2Synergy ? '<div class="guild-mech-synergy">✨ ' + esc(mHook.s2Synergy) + '</div>' : '';
      var mTrade = mHook && mHook.tradeoffShort ? '<div class="guild-mech-tradeoff">⚠️ ' + esc(mHook.tradeoffShort) + '</div>' : '';
      var mKit = (evos[0].kitPreview && evos[0].kitPreview.items && evos[0].kitPreview.items.length)
        ? '<details class="guild-kit-diff" open><summary style="color:#fde68a;font-weight:800;cursor:pointer;">👑 ' + esc(evos[0].kitPreview.summaryText || (en ? 'Stage 2 Full 5-Skill Overhaul' : '二阶完全体5技重构总览')) + '</summary>' +
          evos[0].kitPreview.items.filter(function (it) { return it.changes && it.changes.length; }).slice(0, 5).map(function (it) {
            return '<div class="guild-kit-diff-item"><span style="color:#a5f3fc;">• ' + esc(it.baseName) + '</span><span>→ ' + esc(it.changes.join(' · ')) + '</span></div>';
          }).join('') + '</details>'
        : '';
      cardsHtml = '<div class="guild-branch-card ready" style="border-color:rgba(250,204,21,0.55);">' +
        '<div class="guild-bc-head"><div class="guild-bc-title">👑 ' + esc(mSpec.zh) + mRole + '</div><span class="guild-role-pill" style="background:#facc15;color:#140e24;">' + (en ? '✅ Stage 2 Mastered' : '✅ 已达二阶完全体') + '</span></div>' +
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
      var rolePill = hook ? '<span class="guild-role-pill" style="background:' + esc(hook.roleColor || '#fde047') + ';">' + esc(hook.roleTag) + '</span>' : '';
      var statusChips = (hook && Array.isArray(hook.tacticalStatuses) && hook.tacticalStatuses.length)
        ? '<div class="guild-status-row">' + hook.tacticalStatuses.map(function (stKey) {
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
      var loopHtml = hook && hook.loopShort ? '<div class="guild-mech-loop">' + esc(hook.loopShort) + '</div>' : '';
      var synHtml = hook && hook.s2Synergy ? '<div class="guild-mech-synergy">✨ ' + esc(hook.s2Synergy) + '</div>' : '';
      var tradeHtml = hook && hook.tradeoffShort ? '<div class="guild-mech-tradeoff">⚠️ ' + esc(hook.tradeoffShort) + '</div>' : '';
      var diffClosed = en ? ' (Click to expand 5-skill diff)' : '（点击展开5技重构明细）';
      var diffOpen = en ? ' (Click to collapse)' : '（点击收起）';
      var diffHtml = (ev.nextStage > 0 && ev.kitPreview && ev.kitPreview.items && ev.kitPreview.items.length)
        ? '<details class="guild-kit-diff"><summary style="color:#fde68a;font-weight:800;cursor:pointer;">🔄 ' + esc(ev.kitPreview.summaryText) + '<span class="gk-hint-closed">' + diffClosed + '</span><span class="gk-hint-open">' + diffOpen + '</span></summary>' +
          ev.kitPreview.items.filter(function (it) { return it.changes && it.changes.length; }).slice(0, 5).map(function (it) {
            return '<div class="guild-kit-diff-item"><span style="color:#a5f3fc;">• ' + esc(it.baseName) + '</span><span>→ ' + esc(it.changes.join(' · ')) + '</span></div>';
          }).join('') + '</details>'
        : '';

      return '<div class="guild-branch-card' + (canLearn ? ' ready' : '') + '">' +
        '<div class="guild-bc-head">' +
          '<div><div class="guild-bc-title">' + esc(ev.nextStage > 0 && pSpec ? pSpec.zh : ev.skillName) + rolePill + '</div>' +
          '<div style="font-size:11px;color:#93c5fd;margin-top:2px;">' + (en ? 'Trigger Skill: ' : '触发技：') + esc(ev.skillName) + ' (' + ev.uses + '/' + ev.reqUses + ')</div></div>' +
          '<button class="q-btn ' + (canLearn ? 'q-btn-mint' : '') + '" style="padding:4px 9px;font-size:11px;white-space:nowrap;" data-guild-evo="' + esc(h.uid) + ':' + ev.idx + ':' + ev.nextStage + '"' + (canLearn ? '' : ' disabled') + '>' + btnTxt + '</button>' +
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
      ? '<div id="guildEvoNextHint" style="margin:0 0 8px 0;padding:6px 10px;border-radius:8px;background:rgba(30,24,52,0.85);border:1px solid ' + (evoRec.ready ? '#4ade80' : 'rgba(250,204,21,0.35)') + ';font-size:11.5px;color:' + (evoRec.ready ? '#86efac' : '#fde68a') + ';font-weight:700;">' + esc(evoRec.summaryZh) + '</div>'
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
      var mark = cnt >= 0 ? (cnt >= t.count ? '✓ ' : '○ ') : '✦ ';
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
    btn.title = '更多地牢工具';
    btn.setAttribute('aria-label', '更多地牢工具');
    btn.setAttribute('aria-expanded', 'false');
    btn.onclick = function () {
      var open = tools.classList.toggle('dd-tools-expanded');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? '✕' : '⋯';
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
        var hay = (rx.name || '') + ' ' + (rx.desc || '') + ' ' + (rx.id || '') + ' ' + rx.req.map(function (k) {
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
          ? (' · Add <strong>' + _escRx(_mElName) + '</strong> to unlock Triple <strong>' + _escRx(_m0.reaction.name) + '</strong>')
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
          '<span class="dd-rx-name">' + _escRx(rx.name) + ' ' + discBadge + '</span>' +
          '<span class="dd-rx-tier-badge' + (isTriple ? ' triple' : '') + '">' + _escRx(tierLabel) + '</span>' +
        '</div>' +
        '<div class="dd-rx-formula">' + formula + '</div>' +
        '<div class="dd-rx-desc">' + _escRx(rx.desc || '') + '</div>' +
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
            '<div style="font-weight:800;color:#7dd3fc;font-size:12px;margin-bottom:2px;">✦ ' + escHtml(en ? found.en : found.zh) + '</div>' +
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
      var apexIds = Object.keys(apexMap);
      var apexCards = apexIds.map(function (bid) {
        var sp = apexMap[bid];
        var regLabel = regionZh[sp.region] || sp.region || '';
        return (
          '<div class="dd-m5-codex-card" style="padding:7px 9px;border-radius:7px;background:rgba(30,14,24,0.9);border:1px solid rgba(248,113,113,0.4);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:3px;">' +
              '<strong style="color:#fde68a;font-size:12px;">👑 ' + escHtml(sp.titleZh) + '</strong>' +
              '<span style="font-size:10.5px;color:#fca5a5;">' + escHtml(regLabel) + '</span>' +
            '</div>' +
            '<div style="font-size:11.5px;color:#f1f5f9;line-height:1.38;">' + escHtml(sp.ruleZh) + '</div>' +
            '<div style="font-size:11px;color:#86efac;margin-top:2px;">💡 反制：' + escHtml(sp.counterZh) + '</div>' +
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
    var _bossDossier = (_selReg && typeof global.getRegionBossDossier === 'function') ? global.getRegionBossDossier(_selReg) : null;
    var _bossCard = (_bossDossier && typeof renderBossDossierHtml === 'function') ? renderBossDossierHtml(_bossDossier) : '';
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
      st.textContent = '.dd-tension-pill{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;padding:3px 9px;border-radius:999px;background:rgba(16,12,24,0.88);border:1px solid rgba(198,162,92,0.34);font-size:11px;line-height:1.25;margin-left:6px;}.dd-tension-pill.lvl-tense{border-color:rgba(251,146,60,0.65);}.dd-tension-pill.lvl-critical{border-color:rgba(248,113,113,0.85);background:rgba(48,12,18,0.9);}.dd-tp-head{font-weight:800;}.dd-tp-meta{color:#d7cee8;font-size:10.5px;}.dd-torch-tension-sub{font-size:9.5px;line-height:1.15;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px;opacity:0.95;}@media(max-width:900px){.dd-torch-tension-sub{max-width:128px;font-size:8.5px;}}.dd-curio-risk-banner{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0 8px;padding:6px 9px;border-radius:8px;font-size:11px;line-height:1.35;background:rgba(22,16,32,0.86);border:1px solid rgba(251,191,36,0.45);color:#fde68a;}.dd-curio-risk-banner.risk-safe_match{border-color:rgba(74,222,128,0.55);color:#bbf7d0;background:rgba(14,34,26,0.84);}.dd-cr-tag{font-weight:900;white-space:nowrap;}.dd-cr-msg{color:#e7e1f4;}';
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
        if (descEl) descEl.insertAdjacentHTML('afterend', hint.badgeHtml);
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
    res_death: ['死门抗性', 'DD-RES']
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
    } catch (e) {}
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
    } catch (_) {}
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
      if (act.action === 'light_torch') {
        var tb = document.getElementById('btnStageTorch');
        if (tb && tb.offsetParent !== null) tb.click();
      } else if (act.action === 'toggle_rx_codex') {
        var btn = document.getElementById('btnGlossaryStage') || document.getElementById('btnGlossaryHamlet');
        if (btn && btn.offsetParent !== null) btn.click();
      } else if (act.action === 'skill_slot') {
        var skBtns = document.querySelectorAll('#hudSkillRow [data-sk]:not([disabled])');
        if (skBtns && skBtns[act.index]) skBtns[act.index].click();
      } else if (act.action === 'close_modal') {
        var modalIds = ['confirmActionModal', 'unitDetailModal', 'glossaryModal', 'settingsModal', 'fullMapModal'];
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
        : '推荐走「8件区域镇锻套装」路线，稳步强化至+3/+5里程碑');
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
      en: 'Yomi Hyakki inflicts heavy Bleed & dread — pack Bandages & Laudanum'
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
    var slots = ['weapon', 'armor', 'trinket1', 'trinket2'];
    var rarRank = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5, mythic: 6 };
    var actions = [];

    // 1. Free 0-gold upgrades sitting in vault
    for (var hi = 0; hi < heroes.length; hi++) {
      var h = heroes[hi];
      var hName = String(h.zh_name || h.name || h.id || '英雄');
      for (var bi = 0; bi < bag.length; bi++) {
        var cand = bag[bi];
        if (!cand || !cand.slot) continue;
        var curSlotItem = (h.equip || h.equipment || {})[cand.slot] || null;
        var sc = scoreGearUpgradeForHero(cand.stats || cand, (curSlotItem && (curSlotItem.stats || curSlotItem)) || {}, false);
        if (sc && Number(sc.score) >= 5) {
          actions.push({
            type: 'equip_from_vault',
            heroId: h.id || h.uid || null,
            heroName: hName,
            slot: cand.slot,
            itemName: String(cand.zh || cand.name || cand.id || 'Gear'),
            goldCost: 0,
            oreCost: 0,
            affordable: true,
            roiScore: 1000 + Number(sc.score) * 10,
            reasonZh: '✨ 免费换装：给 ' + hName + ' 换上仓库【' + (cand.zh || cand.name || cand.id) + '】(+战力 ' + Math.round(sc.score) + ')',
            reasonEn: '✨ Free Upgrade: Equip [' + (cand.en || cand.name || cand.id) + '] on ' + hName + ' (+' + Math.round(sc.score) + ' score)'
          });
        }
      }

      // 2. Enhance equipped Legendary/Mythic/Epic gear below +5
      var eq = h.equip || h.equipment || {};
      var enhMap = h.enhanceMap || {};
      for (var si = 0; si < slots.length; si++) {
        var sl = slots[si];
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
              itemName: String(cur.zh || cur.name || cur.id || sl),
              currentLevel: lvl,
              goldCost: gCost,
              oreCost: oCost,
              affordable: canAfford,
              roiScore: (canAfford ? 500 : 120) + Math.round((gain / Math.max(50, gCost)) * 1000),
              reasonZh: '⚒️ 强化主力：' + hName + ' 的【' + (cur.zh || cur.name || sl) + '】+' + lvl + '→+' + (lvl + 1) + ' (' + gCost + 'G/' + oCost + '精铁)',
              reasonEn: '⚒️ Enhance: ' + hName + "'s [" + (cur.en || cur.name || sl) + '] +' + lvl + '→+' + (lvl + 1) + ' (' + gCost + 'G/' + oCost + ' Ore)'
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
            roiScore: (cAfford ? 650 : 180) + (sl === 'weapon' ? 80 : 40),
            reasonZh: '🔨 补齐空位：为 ' + hName + ' 打造 ' + sl + ' 槽位装备 (' + cGold + 'G/' + cOre + '精铁)',
            reasonEn: '🔨 Fill Empty Slot: Craft ' + sl + ' for ' + hName + ' (' + cGold + 'G/' + cOre + ' Ore)'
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
    var isEn = !!(opts && opts.forceEn);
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
    var heroEq = (hero && hero.equip && typeof hero.equip === 'object') ? hero.equip : {};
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
    var isEn = !!(opts && opts.forceEn);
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
      var eq = (h.equip && typeof h.equip === 'object') ? h.equip : {};
      var seenImp = Object.create(null);
      var coreSlots = ['weapon', 'armor'];
      for (var cs = 0; cs < coreSlots.length; cs++) {
        if (!eq[coreSlots[cs]]) emptySlots++;
      }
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
    var isEn = !!(opts && opts.forceEn);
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
    var isEn = !!(opts && opts.forceEn);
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
      return '<span class="dossier-imp-chip">✦ ' + _escH13(im.nameZh || im.id) + '</span>';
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
      } catch (_e) {}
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
      } catch (_e) {}
    });
    global.DDEvents.on('sanctuary:equip_preview', function (ev) {
      try {
        var delta = computeEquipSwapDeltaPreview(ev && ev.hero, ev && ev.nextItem, ev && ev.slot);
        var cmpHtml = renderEquipCompareHtml(ev && ev.curItem, ev && ev.nextItem);
        var lootHtml = renderLootUpgradeBannerHtml(ev && ev.hero, ev && ev.lootItems);
        if (ev && typeof ev.onResult === 'function') ev.onResult({ delta: delta, cmpHtml: cmpHtml, lootHtml: lootHtml });
      } catch (_e) {}
    });
    var _onBattleDone = function (ev) {
      try {
        var aarHtml = renderAfterActionSummaryHtml(ev && ev.report);
        var postHtml = renderPostBattleReportHtml(ev && ev.report);
        if (ev && typeof ev.onResult === 'function') ev.onResult({ aarHtml: aarHtml, postHtml: postHtml });
      } catch (_e) {}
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

/* === MODULE: dd_rpg/dd_combat_tooltip.js === */
/* Overload Chibi-Dungeon — M12/W3-2 In-Combat Real Affix & Damage Formula Inspector
 * External zero-line mount for index.html. Zero backdrop-filter. Zero blocking modals.
 * Displays live computed damage/heal formula, rank/crit/acc, element combo hint,
 * and active Stage-1/Stage-2 branch doctrine + quirk/path affixes with full ZH/EN parity,
 * colorblind-safe prefixes, and keyboard focusin + 1-5 shortcut ergonomics.
 */
(function (global) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DD_COMBAT_TOOLTIP_LOADED__) return;
  window.__DD_COMBAT_TOOLTIP_LOADED__ = true;

  var SAVE_KEY = 'overload_dd_rpg_save_v1';

  var ELEM_LABELS_ZH = {
    burn: '🔥灼烧', fire: '🔥灼烧',
    freeze: '❄️冻结', ice: '❄️冻结',
    shock: '⚡感电', thunder: '⚡感电',
    poison: '☠️剧毒', blight: '☠️剧毒',
    bleed: '🩸流血',
    sunder: '🔨破甲',
    curse: '🔮衰变(诅咒)',
    void: '🌀虚空'
  };

  var ELEM_LABELS_EN = {
    burn: '🔥 Burn', fire: '🔥 Burn',
    freeze: '❄️ Freeze', ice: '❄️ Freeze',
    shock: '⚡ Shock', thunder: '⚡ Shock',
    poison: '☠️ Blight', blight: '☠️ Blight',
    bleed: '🩸 Bleed',
    sunder: '🔨 Sunder',
    curse: '🔮 Curse',
    void: '🌀 Void'
  };

  var _lastSkillId = null;

  function isEnglish() {
    try {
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
    } catch (_) {}
    return false;
  }

  function injectStyles() {
    if (document.getElementById('ddCombatTooltipStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddCombatTooltipStyle';
    style.textContent =
      '#ddFormulaStrip{display:none;margin:4px 0 2px;padding:6px 10px;border-radius:10px;' +
      'background:#151126;border:1px solid rgba(167,139,250,0.45);color:#e7e0ff;' +
      'font:500 11.5px/1.42 system-ui,-apple-system,sans-serif;box-sizing:border-box;max-width:100%;}' +
      '#ddFormulaStrip.visible{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;}' +
      '.dd-fm-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:999px;' +
      'background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);font-size:11px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;}' +
      '.dd-fm-chip.dmg{border-color:rgba(250,204,21,0.45);color:#fde68a;font-weight:700;}' +
      '.dd-fm-chip.heal{border-color:rgba(74,222,128,0.45);color:#86efac;font-weight:700;}' +
      '.dd-fm-chip.branch{border-color:rgba(192,132,252,0.5);color:#e9d5ff;}' +
      '.dd-fm-chip.elem{border-color:rgba(56,189,248,0.45);color:#bae6fd;}' +
      '.dd-fm-chip.implicit{border-color:rgba(251,191,36,0.58);background:rgba(120,53,15,0.34);color:#fde68a;font-weight:700;}' +
      '#hudSkillRow [data-sk]:focus-visible{outline:2px solid #fde047;outline-offset:2px;}' +
      '.dd-unit.targetable{filter:drop-shadow(0 0 10px rgba(248,113,113,0.72));}' +
      '.dd-unit.ally-targetable{filter:drop-shadow(0 0 10px rgba(74,222,128,0.72));}' +
      '.dd-skill-btn.selected{box-shadow:0 0 0 2px #fde047,0 4px 12px rgba(250,204,21,0.38)!important;}';
    style.textContent += '.st-vfx-badge .st-emoji-ic{font-size:13px;line-height:1;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;}' +
    '#ddStatusHoverPop{position:fixed;z-index:10500;max-width:min(280px,calc(100vw - 16px));padding:8px 11px;border-radius:10px;background:#161028;border:1.5px solid rgba(250,204,21,0.72);color:#f8f5ff;font:600 12px/1.45 system-ui,-apple-system,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,0.78);pointer-events:auto;display:none;}#ddStatusHoverPop.visible{display:block;}#ddStatusHoverPop b{color:#fde047;font-size:12.5px;display:block;margin-bottom:3px;}#ddStatusHoverPop .dd-stp-desc{color:#e2dcf7;font-weight:500;font-size:11.5px;white-space:pre-line;}.st-vfx-badge,#unitDetailModal .detail-pill{cursor:help;}' +
    '#ddStatusHoverPop.visible{opacity:1;transform:translateY(0);}' +
    '#ddStatusHoverPop .dd-stp-desc{color:#d8ccf0;font-size:11px;margin-top:2px;}';
    style.textContent += '@keyframes ddTelePulse{0%,100%{filter:drop-shadow(0 0 8px rgba(245,158,11,0.55))}50%{filter:drop-shadow(0 0 16px rgba(239,68,68,0.92))}}' +
      '.dd-unit[data-telegraph="1"],.dd-unit.act-telegraph,.dd-unit.act-boss-phase2{animation:ddTelePulse 1.05s ease-in-out infinite;}' +
      '.dd-fm-chip.dd-telegraph-counter-chip{border-color:rgba(248,113,113,0.72);background:rgba(127,29,29,0.55);color:#fecaca;font-weight:700;}' +
      '@media (prefers-reduced-motion:reduce){.dd-unit[data-telegraph="1"],.dd-unit.act-telegraph,.dd-unit.act-boss-phase2{animation:none!important;}}';
    document.head.appendChild(style);
  }

  function _getLiveCombatState() {
    var g = global && global.G;
    if (g) {
      if (g.combat && typeof g.combat === 'object') return g.combat;
      if (g.exp && g.exp.activeCombat && typeof g.exp.activeCombat === 'object') return g.exp.activeCombat;
    }
    try {
      var raw = (typeof localStorage !== 'undefined' && localStorage.getItem) ? localStorage.getItem(SAVE_KEY) : null;
      if (raw) {
        var save = JSON.parse(raw);
        if (save && save.exp && save.exp.activeCombat) return save.exp.activeCombat;
      }
    } catch (_e) {}
    return null;
  }

  function findActiveHeroAndSkill(skillId) {
    try {
      var liveCs = _getLiveCombatState();
      var liveHeroes = (liveCs && Array.isArray(liveCs.heroes)) ? liveCs.heroes : ((global && global.G && Array.isArray(global.G.roster)) ? global.G.roster : null);
      if (liveHeroes) {
        for (var li = 0; li < liveHeroes.length; li++) {
          var lh = liveHeroes[li];
          var lskills = (lh && Array.isArray(lh.skills)) ? lh.skills : [];
          for (var lj = 0; lj < lskills.length; lj++) {
            if (lskills[lj] && lskills[lj].id === skillId) return { hero: lh, skill: lskills[lj] };
          }
        }
      }
      var raw = (typeof localStorage !== 'undefined' && localStorage.getItem) ? localStorage.getItem(SAVE_KEY) : null;
      if (raw) {
        var save = JSON.parse(raw);
        var roster = (save && Array.isArray(save.roster)) ? save.roster : [];
        var activeList = (save && save.exp && save.exp.activeCombat && Array.isArray(save.exp.activeCombat.heroes))
          ? save.exp.activeCombat.heroes
          : roster;
        for (var i = 0; i < activeList.length; i++) {
          var h = activeList[i];
          var skills = (h && Array.isArray(h.skills)) ? h.skills : [];
          for (var j = 0; j < skills.length; j++) {
            if (skills[j] && skills[j].id === skillId) {
              return { hero: h, skill: skills[j] };
            }
          }
        }
      }
      var db = global.DD_HEROES || [];
      for (var k = 0; k < db.length; k++) {
        var dh = db[k];
        var dsk = (dh && Array.isArray(dh.skills)) ? dh.skills : [];
        for (var m = 0; m < dsk.length; m++) {
          if (dsk[m] && dsk[m].id === skillId) return { hero: dh, skill: dsk[m] };
        }
      }
    } catch (_) {}
    return null;
  }


  var ELEM_CANON = {
    burn: 'burn', fire: 'burn',
    freeze: 'freeze', ice: 'freeze',
    shock: 'shock', thunder: 'shock',
    poison: 'poison', blight: 'poison',
    bleed: 'bleed',
    sunder: 'sunder', armor_break: 'sunder',
    curse: 'curse',
    void: 'void'
  };

  function _extractSkillCanonElems(skill) {
    var out = [];
    if (!skill || typeof skill !== 'object') return out;
    var push = function (raw) {
      if (typeof raw !== 'string' || !raw) return;
      var k = raw.toLowerCase();
      var c = Object.prototype.hasOwnProperty.call(ELEM_CANON, k) ? ELEM_CANON[k] : null;
      if (c && out.indexOf(c) === -1) out.push(c);
    };
    push(skill.element);
    push(skill.elem);
    if (Array.isArray(skill.effects)) {
      for (var i = 0; i < skill.effects.length; i++) {
        var ef = skill.effects[i];
        if (ef && typeof ef === 'object') { push(ef.type); push(ef.elem); push(ef.element); }
      }
    }
    return out;
  }

  function resolveSkillReactionPreview(skill, enemies, forceEn) {
    var skElems = _extractSkillCanonElems(skill);
    if (!skElems.length) return null;
    var rxList = (global && Array.isArray(global.DD_REACTIONS)) ? global.DD_REACTIONS : [];
    if (!rxList.length) return null;
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var foeList = Array.isArray(enemies) ? enemies : (
      (global.G && global.G.expedition && global.G.expedition.combat && Array.isArray(global.G.expedition.combat.enemies))
        ? global.G.expedition.combat.enemies
        : []
    );
    var best = null;
    for (var i = 0; i < foeList.length; i++) {
      var foe = foeList[i];
      if (!foe || foe.dead || (typeof foe.hp === 'number' && foe.hp <= 0)) continue;
      if (Array.isArray(foe.elemOrder) && foe.elemOrder.length && global && typeof global.resolveOrderedReaction === 'function') {
        var ord = foe.elemOrder.slice();
        for (var se = 0; se < skElems.length; se++) {
          if (ord.indexOf(skElems[se]) === -1) ord.push(skElems[se]);
        }
        var ordMatch = global.resolveOrderedReaction(ord);
        if (ordMatch && (!best || ordMatch.req.length > best.req.length || (ordMatch.req.length === best.req.length && (ordMatch.mult || 0) > (best.mult || 0)))) {
          best = ordMatch;
          continue;
        }
      }
      var marks = Object.create(null);
      for (var se2 = 0; se2 < skElems.length; se2++) marks[skElems[se2]] = true;
      var _lookupCanon = function (rawKey) {
        if (!rawKey) return null;
        var lk = String(rawKey).toLowerCase();
        return Object.prototype.hasOwnProperty.call(ELEM_CANON, lk) ? ELEM_CANON[lk] : null;
      };
      var addFrom = function (src) {
        if (!src) return;
        if (Array.isArray(src)) {
          for (var k = 0; k < src.length; k++) {
            var item = src[k];
            if (item && typeof item === 'object' && typeof item.dur === 'number' && item.dur <= 0) continue;
            var key = typeof item === 'string' ? item : (item && (item.id || item.type || item.elem));
            var c = _lookupCanon(key);
            if (c) marks[c] = true;
          }
        } else if (typeof src === 'object') {
          var ks = Object.keys(src);
          for (var j = 0; j < ks.length; j++) {
            var v = src[ks[j]];
            if (v && (v === true || v > 0 || (typeof v === 'object' && (v.turns > 0 || v.stacks > 0 || v.dur > 0)))) {
              var c2 = _lookupCanon(ks[j]);
              if (c2) marks[c2] = true;
            }
          }
        }
      };
      addFrom(foe.statuses);
      addFrom(foe.elements);
      addFrom(foe.elemStacks);
      addFrom(foe.dots);
      addFrom(foe.marks);
      if (Object.keys(marks).length < 2) continue;

      for (var r = 0; r < rxList.length; r++) {
        var rx = rxList[r];
        if (!rx || !Array.isArray(rx.req) || !skElems.some(function (el) { return rx.req.indexOf(el) !== -1; })) continue;
        var ok = true;
        for (var q = 0; q < rx.req.length; q++) {
          if (!marks[rx.req[q]]) { ok = false; break; }
        }
        if (!ok) continue;
        // Triple-over-dual priority, then highest multiplier
        if (!best || rx.req.length > best.req.length || (rx.req.length === best.req.length && (rx.mult || 0) > (best.mult || 0))) {
          best = rx;
        }
      }
    }
    if (!best) return null;
    var isTriple = best.req.length === 3;
    var multTxt = Number(best.mult || 1).toFixed(2) + '×';
    return {
      id: best.id,
      name: best.name,
      tier: isTriple ? 'triple' : 'dual',
      mult: best.mult,
      req: best.req.slice(),
      text: en
        ? ('⚗️ [' + (isTriple ? 'TRIPLE RX' : 'RX READY') + '] ' + best.name + ' (' + multTxt + ')')
        : ('⚗️ [' + (isTriple ? '三元素终极预告' : '可引爆反应') + '] ' + best.name + '（' + multTxt + '）')
    };
  }

  function computeSkillFormula(hero, sk, forceEn) {
    if (!sk || typeof sk !== 'object') return [];
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var fin = function (v, dft, lo, hi) {
      var n = Number(v);
      if (!Number.isFinite(n)) return dft;
      if (lo != null && n < lo) n = lo;
      if (hi != null && n > hi) n = hi;
      return n;
    };
    var skillLv = Math.max(1, Math.floor(fin(hero && hero.skillLv, 1, 1, 99)));
    var lvDmgPct = (skillLv - 1) * 10;
    var lvAccAdd = (skillLv - 1) * 3;

    var prog = (global.DDSystems && global.DDSystems.computeHeroProgressionMods)
      ? global.DDSystems.computeHeroProgressionMods(hero)
      : {};
    var evoKit = (global.DDSkillEvolution && global.DDSkillEvolution.resolveHeroKit)
      ? global.DDSkillEvolution.resolveHeroKit(hero)
      : null;
    var evoMods = (evoKit && evoKit.passive && evoKit.passive.mods) ? evoKit.passive.mods : {};

    var totalDmgPct = lvDmgPct + fin(prog.dmgPct, 0, -90, 500) + fin(evoMods.dmgPct, 0, -90, 500);
    var _liveCombat = (global.G && global.G.expedition && global.G.expedition.combat) ? global.G.expedition.combat : null;
    var _resCrit = (_liveCombat && Number(_liveCombat.resonanceChain || 0) >= 2)
      ? ((global.DDRetention && global.DDRetention.RESONANCE_CONFIG && typeof global.DDRetention.RESONANCE_CONFIG.tier1CritBonus === 'number') ? global.DDRetention.RESONANCE_CONFIG.tier1CritBonus : 3)
      : 0;
    var _torchCrit = 0;
    if (_liveCombat && global.DDSystems && typeof global.DDSystems.getTorchTier === 'function') {
      try {
        var _tt = global.DDSystems.getTorchTier(Number(_liveCombat.torch != null ? _liveCombat.torch : 75));
        if (_tt && typeof _tt.heroCrit === 'number') _torchCrit = _tt.heroCrit;
        else if (_tt && typeof _tt.crit === 'number') _torchCrit = _tt.crit;
      } catch (_) {}
    }
    var totalCrit = Math.round(fin(sk.crit, 0, -50, 100) + fin(prog.crit, 0, -50, 100) + fin(evoMods.crit, 0, -50, 100) + fin(_resCrit, 0, 0, 50) + fin(_torchCrit, 0, -50, 50));
    var totalAcc = Math.round(fin(sk.acc, 85, 0, 200) + lvAccAdd + fin(prog.acc, 0, -50, 100) + fin(evoMods.acc, 0, -50, 100));
    var totalHealPct = fin(prog.healPct, 0, -90, 500) + fin(evoMods.healPct, 0, -90, 500);

    var chips = [];
    var safeDmgMax = fin(sk.dmgMax, 0, 0, 99999);
    var safeDmgMin = fin(sk.dmgMin, safeDmgMax > 0 ? 1 : 0, 0, safeDmgMax || 99999);
    if (safeDmgMax > 0) {
      var mul = Math.max(0.2, 1 + totalDmgPct / 100);
      var estMin = Math.max(1, Math.round(Math.max(1, safeDmgMin) * mul));
      var estMax = Math.max(estMin, Math.round(Number(sk.dmgMax || 1) * mul));
      chips.push({
        cls: 'dmg',
        text: en
          ? ('📐 [DMG] ' + safeDmgMin + '–' + safeDmgMax + ' × ' + mul.toFixed(2) + ' ≈ ' + estMin + '–' + estMax + ' (ACC ' + totalAcc + ' · CRIT +' + totalCrit + '%)')
          : ('📐 [伤害] 基础 ' + safeDmgMin + '–' + safeDmgMax + ' × ' + mul.toFixed(2) + ' ≈ ' + estMin + '–' + estMax + '（精准 ' + totalAcc + ' · 暴击 +' + totalCrit + '%）')
      });
    } else if (sk.healMin || sk.healMax || sk.type === 'heal') {
      var hMul = Math.max(0.5, 1 + totalHealPct / 100);
      var hMin = Math.round(Number(sk.healMin || 6) * hMul);
      var hMax = Math.round(Number(sk.healMax || sk.healMin || 10) * hMul);
      chips.push({
        cls: 'heal',
        text: en
          ? ('💚 [HEAL] ' + hMin + '–' + hMax + ' (Bonus +' + totalHealPct + '%)')
          : ('💚 [治疗] ' + hMin + '–' + hMax + '（治疗加成 +' + totalHealPct + '%）')
      });
    } else {
      chips.push({
        cls: 'heal',
        text: en
          ? ('🛡️ [UTIL] Control / Buff (ACC ' + totalAcc + ')')
          : ('🛡️ [战术] 增益/控制（基础精准 ' + totalAcc + '）')
      });
    }

    var elemMap = en ? ELEM_LABELS_EN : ELEM_LABELS_ZH;
    var skCanonEls = _extractSkillCanonElems(sk).filter(function (k) { return !!elemMap[k]; });
    if (skCanonEls.length) {
      var elStr = skCanonEls.map(function (k) { return elemMap[k]; }).join(' + ');
      chips.push({
        cls: 'elem',
        text: en
          ? ('[ELEM] ' + elStr + ' · Pair w/ 2nd elem for Resonance')
          : ('[元素] ' + elStr + ' · 叠第2元素立即引爆共鸣')
      });
    }

    if (evoKit && evoKit.spec) {
      var specLabel = en ? (evoKit.spec.en || evoKit.spec.zh) : evoKit.spec.zh;
      var hk = evoKit.spec.branchHook || null;
      var cardKey = (hero && hero.id && typeof evoKit.branchIdx === 'number') ? (hero.id + '_' + evoKit.branchIdx) : '';
      var uniqCard = (global.DDSkillEvolution && global.DDSkillEvolution.HERO_STAGE1_UNIQUE_CARDS && cardKey)
        ? global.DDSkillEvolution.HERO_STAGE1_UNIQUE_CARDS[cardKey] : null;
      var loopLabel = (hk && hk.loopShort) ? hk.loopShort : (uniqCard ? uniqCard.loopShort : '');
      var tradeLabel = (hk && hk.tradeoffShort) ? hk.tradeoffShort : (uniqCard ? uniqCard.tradeoffShort : '');
      if (tradeLabel) loopLabel = loopLabel ? (loopLabel + ' · ' + tradeLabel) : tradeLabel;
      chips.push({
        cls: 'branch',
        text: '🌟 ' + specLabel + (loopLabel ? (' · ' + String(loopLabel).split(/[；;]/)[0]) : '')
      });
    }

    if (hero && hero.resolveState && (hero.resolveState.zh || hero.resolveState.en)) {
      var isVirtue = hero.resolveState.type === 'virtue';
      var rsName = en ? (hero.resolveState.en || hero.resolveState.zh) : hero.resolveState.zh;
      var rsDesc = en ? (hero.resolveState.descEn || hero.resolveState.desc || '') : (hero.resolveState.desc || '');
      chips.push({
        cls: 'branch',
        text: (isVirtue ? '✨ [+] ' : '💢 [!] ') + rsName + (rsDesc ? (': ' + rsDesc) : '')
      });
    }

    var _cdSt = [];
    if (sk.cooldown > 0) _cdSt.push(en ? ('⏳ CD ' + sk.cooldown) : ('⏳ 冷却 ' + sk.cooldown + ' 回合'));
    var _efs = Array.isArray(sk.effects) ? sk.effects : [];
    var _stMap = en
      ? { vulnerable: '🎯 Vulnerable', thorns: '🌵 Thorns', blind: '🙈 Blind', grievous: '💔 Grievous', haste: '⚡ Haste', slow: '🐌 Slow', block: '🛡️ Block', burn: '🔥 Burn', shock: '⚡ Shock', sunder: '🔨 Sunder', bleed: '🩸 Bleed', blight: '☠️ Blight', freeze: '❄️ Freeze', stun: '💫 Stun', mark: '🎯 Mark', void: '🌀 Void', curse: '🔮 Curse' }
      : { vulnerable: '🎯 易伤', thorns: '🌵 荆棘', blind: '🙈 致盲', grievous: '💔 重伤', haste: '⚡ 迅捷', slow: '🐌 缓速', block: '🛡️ 格挡', burn: '🔥 灼烧', shock: '⚡ 感电', sunder: '🔨 破甲', bleed: '🩸 流血', blight: '☠️ 中毒', freeze: '❄️ 冰冻', stun: '💫 眩晕', mark: '🎯 印记', void: '🌀 虚空', curse: '🔮 诅咒' };
    for (var ei = 0; ei < _efs.length; ei++) {
      var et = _efs[ei] && _efs[ei].type;
      if (et && _stMap[et] && _cdSt.indexOf(_stMap[et]) === -1) _cdSt.push(_stMap[et]);
    }
    if (_cdSt.length) chips.push({ cls: 'elem', text: _cdSt.join(' · ') });

    var rxPrev = resolveSkillReactionPreview(sk, null, en);
    if (rxPrev) chips.push({ cls: rxPrev.tier === 'triple' ? 'branch' : 'dmg', text: rxPrev.text });
    var impSum = formatUnitActiveImplicitsSummary(hero, en);
    if (impSum && impSum.text) {
      chips.push({ cls: 'implicit', text: impSum.text });
    }
    return chips;
  }

  function ensureStrip() {
    var existing = document.getElementById('ddFormulaStrip');
    if (existing) return existing;
    var descEl = document.getElementById('hudSkillDesc');
    if (!descEl || !descEl.parentNode) return null;
    var strip = document.createElement('div');
    strip.id = 'ddFormulaStrip';
    strip.setAttribute('role', 'status');
    strip.setAttribute('aria-live', 'polite');
    descEl.parentNode.insertBefore(strip, descEl.nextSibling);
    return strip;
  }

  function renderForSkill(skillId) {
    _lastSkillId = skillId;
    var strip = ensureStrip();
    if (!strip) return;
    var found = findActiveHeroAndSkill(skillId);
    if (!found) {
      strip.classList.remove('visible');
      return;
    }
    var chips = computeSkillFormula(found.hero, found.skill);
    strip.innerHTML = '';
    var _zhSan = function (s) {
      if (isEnglish() || !s) return s;
      return String(s).replace(/\+\s*(shock|burn|sunder|freeze|bleed|blight|poison|void|curse)\b/gi, function (_, k) {
        var m = { shock: '⚡感电', burn: '🔥灼烧', sunder: '🔨破甲', freeze: '❄️冰冻', bleed: '🩸流血', blight: '☠️中毒', poison: '☠️中毒', void: '🌀虚空', curse: '🔮诅咒' };
        return '+ ' + (m[k.toLowerCase()] || k);
      });
    };
    for (var i = 0; i < chips.length; i++) {
      if (chips[i] && chips[i].text) chips[i].text = _zhSan(chips[i].text);
      var sp = document.createElement('span');
      sp.className = 'dd-fm-chip ' + chips[i].cls;
      sp.textContent = chips[i].text;
      strip.appendChild(sp);
    }
    try {
      var _cs = _getLiveCombatState();
      var _enemies = (_cs && Array.isArray(_cs.enemies)) ? _cs.enemies.filter(function (e) { return e && !e.dead && !e.isCorpse; }) : [];
      var _bestRx = null;
      for (var _ei = 0; _ei < _enemies.length; _ei++) {
        var _pv = computeSkillHoverReactionPreview(found.skill, _enemies[_ei]);
        if (_pv && _pv.willTrigger) { _bestRx = _pv; break; }
        if (!_bestRx && _pv && (_pv.badgeText || _pv.hintText)) _bestRx = _pv;
      }
      var _rxTxt = _bestRx ? (_bestRx.badgeText || _bestRx.hintText || '') : '';
      if (_rxTxt) {
        var _rxSp = document.createElement('span');
        _rxSp.className = 'dd-fm-chip ' + (_bestRx.willTrigger ? 'rx-trigger' : 'rx-prime');
        _rxSp.textContent = _rxTxt;
        strip.appendChild(_rxSp);
      }
    } catch (_eRx) {}
    strip.classList.add('visible');
  }


  var TACTICAL_STATUS_HUD = Object.freeze({
    vulnerable: { key: 'vulnerable', icon: '🎯', vfx: 'vfx_status_debuff', zh: '易伤', en: 'Vulnerable', descZh: '受到的直接伤害 +25%', descEn: '+25% direct damage taken', mode: 'crest', tone: 'neg', prio: 79 },
    thorns:     { key: 'thorns',     icon: '🌵', vfx: 'vfx_status_riposte', zh: '荆棘', en: 'Thorns',     descZh: '受击时反弹 25% 直接伤害', descEn: 'Reflects 25% direct damage', mode: 'shield', tone: 'pos', prio: 77 },
    blind:      { key: 'blind',      icon: '🙈', vfx: 'vfx_status_debuff', zh: '致盲', en: 'Blind',      descZh: '攻击精准 -25', descEn: '-25 Accuracy on attacks', mode: 'crest', tone: 'ctrl', prio: 76 },
    grievous:   { key: 'grievous',   icon: '💔', vfx: 'vfx_status_bleed',  zh: '重伤', en: 'Grievous',   descZh: '受到的治疗量 -45%', descEn: '-45% healing received', mode: 'ring', tone: 'neg', prio: 75 },
    block:      { key: 'block',      icon: '🛡️', vfx: 'vfx_guard',         zh: '格挡', en: 'Block',      descZh: '消耗 1 层抵消 45% 直接伤害', descEn: 'Consumes 1 stack to cut direct dmg by 45%', mode: 'shield', tone: 'pos', prio: 81 },
    haste:      { key: 'haste',      icon: '⚡', vfx: 'vfx_status_buff',   zh: '迅捷', en: 'Haste',      descZh: '速度 +4', descEn: '+4 Speed', mode: 'crest', tone: 'pos', prio: 64 },
    slow:       { key: 'slow',       icon: '🐌', vfx: 'vfx_status_debuff', zh: '缓速', en: 'Slow',       descZh: '速度 -3', descEn: '-3 Speed', mode: 'crest', tone: 'ctrl', prio: 63 },
    hot:        { key: 'hot',        icon: '💚', vfx: 'vfx_status_buff',   zh: '持续治疗', en: 'Regen (HoT)', descZh: '每回合行动前按递减叠层恢复生命值', descEn: 'Restores HP at turn start with diminishing stack scaling', mode: 'ring', tone: 'pos', prio: 74 },
    sot:        { key: 'sot',        icon: '🕊️', vfx: 'vfx_status_buff',   zh: '持续减压', en: 'Calm (SoT)',  descZh: '每回合行动前按递减叠层舒缓压力，归零可解除折磨', descEn: 'Relieves stress at turn start; clears Affliction at 0 stress', mode: 'ring', tone: 'pos', prio: 73 }
  });

  var STAT_NAME_ZH = {
    dmg: '伤害', dmgPct: '伤害%', acc: '精准', crit: '暴击%', dodge: '闪避', prot: '护甲%',
    spd: '速度', maxHp: '生命上限', healPct: '治疗%', stressTakenPct: '承压%'
  };
  var STAT_NAME_EN = {
    dmg: 'DMG', dmgPct: 'DMG%', acc: 'ACC', crit: 'CRIT%', dodge: 'Dodge', prot: 'PROT%',
    spd: 'SPD', maxHp: 'Max HP', healPct: 'Heal%', stressTakenPct: 'Stress Taken%'
  };

  var STATUS_GLOSSARY = Object.freeze({
    deaths_door: { zh: '死门濒死', en: "Death's Door", descZh: '生命归零仍未阵亡，再受直接伤害将触发致死检定。', descEn: 'At 0 HP; any further direct damage triggers a Deathblow check.' },
    virtue:      { zh: '美德觉醒', en: 'Virtue',       descZh: '压力满值后意志爆发，获得强力正向光环并降低承压。', descEn: 'Resolve tested positively; grants strong aura bonuses and stress relief.' },
    affliction:  { zh: '精神折磨', en: 'Affliction',   descZh: '压力过载陷入负面心理状态，可能影响属性或触发异常行为。', descEn: 'Overwhelmed by stress; suffers penalties and erratic behavior.' },
    stun:        { zh: '眩晕',     en: 'Stunned',      descZh: '跳过下一次行动回合，解除后获得临时抗晕缓冲。', descEn: 'Skips next turn; gains brief stun resistance afterward.' },
    charm:       { zh: '魅惑',     en: 'Charmed',      descZh: '心智受控，行动可能转向友军或跳过常规输出。', descEn: 'Mind-controlled; may turn against allies or lose control.' },
    stealth:     { zh: '潜行隐匿', en: 'Stealth',      descZh: '免疫敌方单体直接锁定（群体技能与反潜技能仍可命中）。', descEn: 'Cannot be directly targeted by single-target enemy skills (AoE still hits).' },
    riposte:     { zh: '反击架势', en: 'Riposte',      descZh: '受到敌方直接攻击时立即自动反击造成伤害。', descEn: 'Automatically counterattacks when hit by direct enemy attacks.' },
    guard:       { zh: '援护守护', en: 'Guarded',      descZh: '由守护者代为承受指向目标的单体直接攻击。', descEn: 'Protector intercepts incoming single-target direct attacks.' },
    mark:        { zh: '猎杀标记', en: 'Marked',       descZh: '成为集火目标，触发「对标记增伤」类技能的额外倍率。', descEn: 'Marked for focus fire; takes bonus damage from anti-mark skills.' },
    burn:        { zh: '灼烧',     en: 'Burn',         descZh: '每回合行动前受到持续火焰伤害，可触发元素引爆与反应。', descEn: 'Takes fire damage over time before acting; fuels elemental combos.' },
    bleed:       { zh: '流血',     en: 'Bleed',        descZh: '每回合行动前受到持续物理流血伤害（无视护甲）。', descEn: 'Takes bleed damage over time before acting (ignores PROT).' },
    blight:      { zh: '瘟疫剧毒', en: 'Blight',       descZh: '每回合行动前受到持续剧毒伤害，可叠加多层。', descEn: 'Takes blight poison damage over time; stacks across turns.' },
    freeze:      { zh: '冰霜冻结', en: 'Freeze',       descZh: '附着冰霜元素，降低行动节奏并可触发碎冰/超导反应。', descEn: 'Frost element aura; slows tempo and primes Shatter/Superconduct.' },
    shock:       { zh: '感电麻痹', en: 'Shock',        descZh: '附着雷电元素，易与火/冰/虚空触发连锁元素爆发。', descEn: 'Lightning aura; chains elemental reactions with Fire/Ice/Void.' },
    sunder:      { zh: '破甲碎盾', en: 'Sunder',       descZh: '削弱目标护甲防护，提升后续物理与直伤穿透收益。', descEn: 'Shreds target armor mitigation, boosting follow-up direct hits.' },
    void:        { zh: '虚空侵蚀', en: 'Void',         descZh: '附着虚空元素，可触发高额虚空坍缩与暗影反应。', descEn: 'Void aura; primes high-burst Void Collapse reactions.' },
    curse:       { zh: '诅咒厄运', en: 'Curse',        descZh: '附着诅咒印记，放大负面状态收益并削弱生存能力。', descEn: 'Curse mark amplifying debuffs and weakening survivability.' },
    buff:        { zh: '增益强化', en: 'Buffed',       descZh: '当前拥有正向属性增益效果。', descEn: 'Active positive stat modifiers.' },
    debuff:      { zh: '减益削弱', en: 'Debuffed',     descZh: '当前受到负向属性削弱效果。', descEn: 'Active negative stat penalties.' },
    clone:       { zh: '影分身',   en: 'Clone Echo',   descZh: '激活镜像分身期间，单体攻击自动追加一次额外分身连击并独立附着元素。', descEn: 'While active, single-target attacks trigger an extra clone follow-up hit.' },
    summon:      { zh: '召唤物',   en: 'Summons',      descZh: '场上存在协同作战的召唤单位，协助输出或分担火力。', descEn: 'Active summoned units assisting in combat.' },
    vulnerable:  TACTICAL_STATUS_HUD.vulnerable,
    thorns:      TACTICAL_STATUS_HUD.thorns,
    blind:       TACTICAL_STATUS_HUD.blind,
    grievous:    TACTICAL_STATUS_HUD.grievous,
    block:       TACTICAL_STATUS_HUD.block,
    haste:       TACTICAL_STATUS_HUD.haste,
    slow:        TACTICAL_STATUS_HUD.slow,
    hot:         TACTICAL_STATUS_HUD.hot,
    sot:         TACTICAL_STATUS_HUD.sot
  });

  var KEYWORD_GLOSSARY = [
    { match: ['分身追击', '影分身', 'Clone Echo'], zh: '分身追击', en: 'Clone Echo', descZh: '召唤镜像分身，持续期间单体攻击自动追加分身连击并独立触发元素附着。', descEn: 'Summons a mirror clone that follows up single-target attacks with bonus hits.' },
    { match: ['潜行隐匿', '潜行', 'Stealth'], zh: '潜行隐匿', en: 'Stealth', descZh: '进入隐匿状态，免疫敌方单体直接锁定（群体技能与反潜技能仍可命中）。', descEn: 'Immune to single-target enemy targeting (AoE and anti-stealth still hit).' },
    { match: ['穿甲', 'Armor Pierce'], zh: '无视护甲（穿甲）', en: 'Armor Pierce', descZh: '本次攻击无视目标护甲（PROT）减伤比例，对高甲重装怪与首领收益极高。', descEn: 'Ignores target Armor (PROT) damage reduction; strong vs armored elites/bosses.' },
    { match: ['虚空侵蚀', '虚空', 'Void'], zh: '虚空元素', en: 'Void Element', descZh: '为目标附着「虚空」元素，可与雷/火/冰等元素触发高额虚空坍缩反应。', descEn: 'Applies Void element to trigger high-damage Void Collapse reactions.' },
    { match: ['破甲碎盾', '破甲', 'Sunder'], zh: '破甲', en: 'Sunder', descZh: '削弱目标护甲防护，让全队后续直接伤害大幅提升。', descEn: 'Reduces target armor mitigation for stronger follow-up hits.' },
    { match: ['冰霜冻结', '冻结', 'Freeze'], zh: '冻结', en: 'Freeze', descZh: '附着冰霜元素，压制目标节奏并可与物理/雷/火触发元素反应。', descEn: 'Applies Frost element to slow tempo and trigger elemental combos.' },
    { match: ['感电麻痹', '感电', 'Shock'], zh: '感电', en: 'Shock', descZh: '附着雷电元素，易与其他元素连锁触发感电爆发。', descEn: 'Applies Lightning element for chained elemental burst reactions.' },
    { match: ['灼烧', 'Burn'], zh: '灼烧', en: 'Burn', descZh: '每回合行动前造成持续火焰伤害，可被「引爆灼烧」立即结算。', descEn: 'Fire DoT before target acts; can be detonated early.' },
    { match: ['流血', 'Bleed'], zh: '流血', en: 'Bleed', descZh: '每回合行动前造成持续流血伤害，无视护甲减免。', descEn: 'Bleed DoT before target acts; bypasses PROT.' },
    { match: ['瘟疫剧毒', '剧毒', 'Blight'], zh: '剧毒 / 瘟疫', en: 'Blight', descZh: '每回合行动前造成持续毒素伤害，可多层叠加。', descEn: 'Poison DoT before target acts; stacks over multiple turns.' },
    { match: ['衰变', 'Decay'], zh: '衰变', en: 'Decay', descZh: '持续侵蚀目标生命与恢复效率，压制高回复敌人。', descEn: 'Erodes vitality and recovery efficiency over time.' },
    { match: ['诅咒厄运', '诅咒', 'Curse'], zh: '诅咒', en: 'Curse', descZh: '附着诅咒印记，削弱目标抗性并强化负面状态联动。', descEn: 'Applies Curse mark weakening defenses and empowering debuff combos.' },
    { match: ['眩晕', 'Stun'], zh: '眩晕', en: 'Stun', descZh: '使目标跳过下一次行动回合（受目标晕抗影响）。', descEn: 'Target skips its next turn (checked against Stun Resist).' },
    { match: ['魅惑', 'Charm'], zh: '魅惑', en: 'Charm', descZh: '干扰目标心智，使其失控或转向攻击敌方同伴。', descEn: 'Charms target into erratic actions or attacking its own side.' },
    { match: ['对标记', '猎杀标记', '标记', 'Marked', 'Mark'], zh: '标记 / 对标记增伤', en: 'Mark / Bonus vs Marked', descZh: '标记目标成为集火核心，触发「对标记增伤」技能的高额额外伤害。', descEn: 'Marks target to trigger bonus damage multipliers on anti-mark skills.' },
    { match: ['反击架势', '反击', 'Riposte'], zh: '反击架势', en: 'Riposte', descZh: '受到敌方直接攻击时立即自动反击还手。', descEn: 'Automatically strikes back when hit by direct attacks.' },
    { match: ['援护守护', '援护', 'Guarded', 'Guard'], zh: '援护守护', en: 'Guard', descZh: '代替受保护队友承受敌方单体直接攻击。', descEn: 'Intercepts incoming single-target direct attacks for the guarded ally.' },
    { match: ['吸血', 'Lifesteal'], zh: '吸血', en: 'Lifesteal', descZh: '按本次造成伤害的比例回复自身生命（受「重伤」-45%抑制）。', descEn: 'Restores HP based on damage dealt (reduced by 45% under Grievous).' },
    { match: ['净化DoT', '净化', 'Cure'], zh: '净化持续伤害', en: 'Cure DoTs', descZh: '立即清除目标身上的流血、剧毒与灼烧效果。', descEn: 'Cleanses active Bleed, Blight, and Burn effects.' },
    { match: ['驱散增益', '驱散', 'Purge'], zh: '驱散增益', en: 'Purge Buffs', descZh: '移除目标身上激活的正向属性增益效果。', descEn: 'Strips active positive stat buffs from the target.' },
    { match: ['窃取增益', 'Steal Buff'], zh: '窃取增益', en: 'Steal Buff', descZh: '剥离目标的一项正向增益并转移至自身。', descEn: 'Steals an active positive buff from the target to self.' },
    { match: ['引爆灼烧', 'Detonate'], zh: '引爆持续伤害', en: 'Detonate DoT', descZh: '立即提前结算目标剩余的持续伤害并造成爆发输出。', descEn: 'Instantly detonates remaining DoT ticks for burst damage.' },
    { match: ['对首领增伤', 'Boss'], zh: '对首领增伤', en: 'Bonus vs Boss', descZh: '攻击精英或首领单位时获得额外伤害倍率加成。', descEn: 'Deals bonus damage multiplier against Elite and Boss foes.' },
    { match: ['易伤', 'Vulnerable'], zh: '易伤', en: 'Vulnerable', descZh: '受到的直接伤害 +25%，并触发破甲易伤流派斩杀联动。', descEn: '+25% direct damage taken; triggers executioner doctrine bonuses.' },
    { match: ['荆棘', 'Thorns'], zh: '荆棘反伤', en: 'Thorns', descZh: '受到直接攻击时反弹 25% 伤害给攻击者（荆棘壁垒流派额外+35%反伤与护甲）。', descEn: 'Reflects 25% direct damage back to attacker (enhanced by Thorns Bulwark).' },
    { match: ['致盲', 'Blind'], zh: '致盲', en: 'Blind', descZh: '攻击精准 -25，大幅提高目标攻击落空概率。', descEn: '-25 Accuracy on attacks, greatly increasing miss chance.' },
    { match: ['重伤', 'Grievous'], zh: '重伤', en: 'Grievous', descZh: '受到的治疗与吸血回复量 -45%，强力克制高回血与吸血怪。', descEn: '-45% healing and lifesteal received; counters regen/vampire foes.' },
    { match: ['格挡', 'Block'], zh: '格挡盾层', en: 'Block', descZh: '受到直接伤害时自动消耗 1 层，减免 45% 本次伤害（最多叠 4 层）。', descEn: 'Consumes 1 stack on hit to cut direct damage by 45% (max 4 stacks).' },
    { match: ['迅捷', 'Haste'], zh: '迅捷', en: 'Haste', descZh: '速度 +4，抢占回合先手并触发疾风流派追击收益。', descEn: '+4 Speed for earlier turn order and haste-doctrine synergy.' },
    { match: ['缓速', '迟缓', 'Slow'], zh: '缓速 / 迟缓', en: 'Slow', descZh: '速度 -3，延后目标出手顺序并触发致盲幻影增伤。', descEn: '-3 Speed, delaying target turn order and enabling mirage combos.' },
    { match: ['击退', 'Push'], zh: '击退', en: 'Push', descZh: '将目标向后排推动，打乱敌方近战站位。', descEn: 'Pushes target backward to disrupt enemy frontline ranks.' },
    { match: ['拉近', 'Pull'], zh: '拉近', en: 'Pull', descZh: '将后排目标拉至前排，使其暴露在近战火力下。', descEn: 'Pulls backline target forward into melee range.' },
    { match: ['打乱阵型', 'Shuffle'], zh: '打乱阵型', en: 'Shuffle', descZh: '随机重排敌方全体站位，瘫痪依赖固定站位的技能。', descEn: 'Randomizes enemy ranks to disrupt rank-locked skills.' },
    { match: ['召唤', 'Summon'], zh: '召唤', en: 'Summon', descZh: '召唤协助单位加入战斗，提供额外火力或战术效果。', descEn: 'Summons an allied unit to assist in combat.' },
    { match: ['斩杀赏金', '窃金', 'Gold'], zh: '赏金 / 窃金', en: 'Bounty / Steal Gold', descZh: '命中或击杀目标时额外掠夺金币收益。', descEn: 'Grants bonus gold on hit or kill.' },
    { match: ['增益强化', 'Buffed'], zh: '增益强化', en: 'Buffed', descZh: '当前激活正向属性增益，提升作战能力。', descEn: 'Active positive stat modifiers.' },
    { match: ['减益削弱', 'Debuffed'], zh: '减益削弱', en: 'Debuffed', descZh: '当前受到负向属性削弱。', descEn: 'Active negative stat penalties.' },
    { match: ['位移', 'Self Move'], zh: '自身位移', en: 'Self Reposition', descZh: '施放后调整自身在队伍中的前后站位，便于衔接下一回合技能。', descEn: 'Repositions the caster across party ranks to set up follow-up skills.' },
    { match: ['治疗', 'Heal'], zh: '生命治疗', en: 'Healing', descZh: '回复目标生命值（受施法者治疗加成与目标「重伤」-45%影响）。', descEn: 'Restores target HP (scaled by Heal% and reduced 45% by Grievous).' },
    { match: ['减压', 'Stress Heal'], zh: '压力恢复', en: 'Stress Relief', descZh: '降低目标压力值，预防 100 压力崩溃与 200 压力心脏病。', descEn: 'Reduces target stress to prevent 100-stress affliction and heart attacks.' },
    { match: ['伤害', 'DMG'], zh: '技能基础伤害', en: 'Base Damage', descZh: '技能基础伤害区间，实际伤害会叠加英雄攻击加成、暴击倍率、易伤与护甲减免。', descEn: 'Base skill damage range before ATK/DMG%, crit, Vulnerable, and PROT.' },
    { match: ['精准', 'ACC'], zh: '技能精准', en: 'Accuracy (ACC)', descZh: '命中率 = 技能精准 + 命中加成 - 目标闪避；「致盲」会降低 25 点精准。', descEn: 'Hit chance = Skill ACC + bonuses - target Dodge (Blind applies -25 ACC).' },
    { match: ['暴击', 'CRIT'], zh: '暴击率加成', en: 'Crit Chance', descZh: '暴击造成高额倍率伤害并顺带恢复全队少量压力。', descEn: 'Critical hits deal boosted damage and relieve party stress.' },
    { match: ['冷却', 'CD'], zh: '技能冷却', en: 'Cooldown', descZh: '施放后需等待指定回合数方可再次使用该技能。', descEn: 'Number of turns before this skill can be cast again.' },
    { match: ['压力', 'Stress'], zh: '压力影响', en: 'Stress Impact', descZh: '对目标或自身施加的压力变化；满 100 触发折磨/美德检定。', descEn: 'Stress change applied; reaching 100 triggers an Affliction/Virtue check.' },
    { match: ['全体敌人', '前排2人', '后排2人', 'All Foes', 'Front 2', 'Back 2'], zh: '群体目标范围', en: 'Multi-Target Scope', descZh: '同时命中范围内多名敌人，可穿透「潜行」限制。', descEn: 'Hits multiple enemies at once and bypasses single-target Stealth.' },
    { match: ['全体友军', '单体友军', 'All Allies', 'Ally'], zh: '友军目标范围', en: 'Ally Target Scope', descZh: '作用于指定友军或全队，用于治疗、护盾、增益或减压。', descEn: 'Targets an ally or the whole party for heals, shields, buffs, or stress relief.' },
    { match: ['滞空', '高空俯冲', 'Airborne'], zh: '滞空姿态', en: 'Airborne Stance', descZh: '进入空中姿态，免疫敌方近战直接锁定并强化俯冲/吐息变招。', descEn: 'Aerial stance that blocks enemy melee attacks and empowers dive/breath skills.' },
    { match: ['格区', '战术格区', '潮阵', '熔岩格', 'Tile Zone'], zh: '战场格区', en: 'Battlefield Tile Zone', descZh: '铺设在指定站位上的持续地面效果，单位滞留、移动或出招时自动触发。', descEn: 'Persistent floor effect on a rank that triggers on stay, move, or strike.' },
    { match: ['延迟雷', '延时炸弹', '定时炸弹', 'Delayed Bomb'], zh: '延迟雷 / 延时炸弹', en: 'Delayed Bomb', descZh: '附着在目标身上的倒计时炸弹，回合归零自动爆裂，或被推拉位移提前引爆。', descEn: 'Countdown bomb on a target; detonates at 0T or immediately when pushed/pulled.' },
    { match: ['连携', '灵魂链接', '双单位连携', 'Unit Link'], zh: '双单位连携', en: 'Unit Link', descZh: '将两名单位绑定为连携状态，按规则传导伤害、护盾或负面效果。', descEn: 'Binds two units together to share damage, shields, or debuffs.' },
    { match: ['姿态', '架势切换', 'Stance'], zh: '战斗姿态', en: 'Combat Stance', descZh: '切换单位专属姿态以改变技能形态或获得特殊防御特性（如滞空/反制架势）。', descEn: 'Shifts unit stance to transform skills or grant defensive traits.' },
    { match: ['二阶段质变', '二阶觉醒', '质变分支', 'Stage-2'], zh: '二阶段质变觉醒', en: 'Stage-2 Awakening', descZh: '在圣殿解锁的技能二阶质变或英雄分支机制，在特定战场条件触发质变效果。', descEn: 'Sanctuary Stage-2 skill or hero branch awakening triggered under tactical conditions.' },
    { match: ['单体', '自身', 'Single', 'Self'], zh: '技能作用范围', en: 'Target Scope', descZh: '限定技能作用于单个目标或施法者自身。', descEn: 'Restricts this skill to a single target or the caster.' }
  ];

  function formatModsBreakdown(mods, positive, en) {
    if (!Array.isArray(mods) || !mods.length) return '';
    var map = en ? STAT_NAME_EN : STAT_NAME_ZH;
    var items = [];
    for (var i = 0; i < mods.length; i++) {
      var m = mods[i];
      if (!m || typeof m.val !== 'number') continue;
      if (positive ? m.val <= 0 : m.val >= 0) continue;
      var sName = map[m.stat] || m.stat || (en ? 'Stat' : '属性');
      var sign = m.val > 0 ? '+' : '';
      var durTxt = (m.dur > 0) ? (en ? (' (' + m.dur + 'T)') : (' (剩' + m.dur + '回合)')) : '';
      var src = m.label ? (en ? (' [' + m.label + ']') : (' [' + m.label + ']')) : '';
      items.push(sName + ' ' + sign + m.val + durTxt + src);
    }
    return items.join('\n');
  }

  function appendTacticalStatuses(u, list) {
    if (!u || !Array.isArray(list)) return list;
    var keys = ['block', 'vulnerable', 'thorns', 'blind', 'grievous', 'haste', 'slow'];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var cnt = (k === 'block') ? (u.blockStacks || u.block || 0) : (u[k] || 0);
      if (cnt > 0) {
        var meta = TACTICAL_STATUS_HUD[k];
        if (meta && !list.some(function (x) { return x.key === k; })) {
          list.push(Object.assign({ cnt: cnt }, meta));
        }
      }
    }
    if (Array.isArray(u.hots) && u.hots.length && !list.some(function (x) { return x.key === 'hot'; })) {
      var hotStacks = u.hots.reduce(function (s, h) { return s + Math.max(1, Number(h.stacks || 1)); }, 0);
      var hotDescZh = u.hots.map(function (h) { return (h.label || '持续治疗') + ' ×' + (h.stacks || 1) + ' (剩' + (h.dur || 1) + '回合)'; }).join('\n');
      var hotDescEn = u.hots.map(function (h) { return (h.label || 'HoT') + ' x' + (h.stacks || 1) + ' (' + (h.dur || 1) + 'T)'; }).join('\n');
      list.push(Object.assign({}, TACTICAL_STATUS_HUD.hot, { cnt: hotStacks, descZh: hotDescZh, descEn: hotDescEn }));
    }
    if (Array.isArray(u.sots) && u.sots.length && !list.some(function (x) { return x.key === 'sot'; })) {
      var sotStacks = u.sots.reduce(function (s, h) { return s + Math.max(1, Number(h.stacks || 1)); }, 0);
      var sotDescZh = u.sots.map(function (h) { return (h.label || '持续减压') + ' ×' + (h.stacks || 1) + ' (剩' + (h.dur || 1) + '回合)'; }).join('\n');
      var sotDescEn = u.sots.map(function (h) { return (h.label || 'SoT') + ' x' + (h.stacks || 1) + ' (' + (h.dur || 1) + 'T)'; }).join('\n');
      list.push(Object.assign({}, TACTICAL_STATUS_HUD.sot, { cnt: sotStacks, descZh: sotDescZh, descEn: sotDescEn }));
    }
        // Enrich all active statuses with glossary descriptions + exact buff/debuff modifier details
    for (var j = 0; j < list.length; j++) {
      var st = list[j];
      if (!st || !st.key) continue;
      if (st.key === 'buff') {
        var bZh = formatModsBreakdown(u.mods, true, false);
        var bEn = formatModsBreakdown(u.mods, true, true);
        st.descZh = bZh || STATUS_GLOSSARY.buff.descZh;
        st.descEn = bEn || STATUS_GLOSSARY.buff.descEn;
      } else if (st.key === 'debuff') {
        var dZh = formatModsBreakdown(u.mods, false, false);
        var dEn = formatModsBreakdown(u.mods, false, true);
        st.descZh = dZh || STATUS_GLOSSARY.debuff.descZh;
        st.descEn = dEn || STATUS_GLOSSARY.debuff.descEn;
      } else if (!st.descZh || !st.descEn) {
        var g = (typeof st.key === 'string' && Object.prototype.hasOwnProperty.call(STATUS_GLOSSARY, st.key)) ? STATUS_GLOSSARY[st.key] : null;
        if (g) {
          if (!st.descZh) st.descZh = g.descZh;
          if (!st.descEn) st.descEn = g.descEn;
        }
      }
      var _ek = st.key === 'blight' ? 'poison' : st.key;
      if (u.elemStacks && u.elemStacks[_ek] > 0) {
        var _stCnt = Math.min(8, Math.max(1, Math.floor(Number(u.elemStacks[_ek]) || 1)));
        var _effMul = _stCnt <= 1 ? 1 : (_stCnt <= 4 ? (1 + (_stCnt - 1) * 0.5) : (2.5 + (_stCnt - 4) * 0.25));
        var _isAnc = Array.isArray(u.elemOrder) && u.elemOrder[0] === _ek;
        var _zhAdd = '（当前 ' + _stCnt + ' 层 · 递减生效 ' + _effMul + '×' + (_isAnc ? ' · ★先手锚点' : '') + '）';
        var _enAdd = ' (' + _stCnt + ' stacks · ' + _effMul + 'x eff' + (_isAnc ? ' · ★Anchor' : '') + ')';
        if (st.descZh && st.descZh.indexOf('递减生效') === -1) st.descZh += _zhAdd;
        if (st.descEn && st.descEn.indexOf('stacks ·') === -1) st.descEn += _enAdd;
      }
    }
    return list;
  }

  function resolveSetTooltip(setIdOrText) {
    var db = (typeof window !== 'undefined' && window.DD_SET_BY_ID) ? window.DD_SET_BY_ID : null;
    if (!db || !setIdOrText) return null;
    var s = db[setIdOrText];
    if (!s) {
      var keys = Object.keys(db);
      for (var i = 0; i < keys.length; i++) {
        var cand = db[keys[i]];
        if (cand && cand.zh && setIdOrText.indexOf(cand.zh) !== -1) { s = cand; break; }
      }
    }
    if (!s) return null;
    var title = '🛡️ ' + (s.zh || s.id) + (s.regionZh ? ' · ' + s.regionZh : '');
    var desc = s.desc || '';
    if (!desc) {
      var parts = [];
      if (s.b2) parts.push('2件：已激活属性加成');
      if (s.b4) parts.push('4件：中阶套装共鸣');
      if (s.b6) parts.push('6件：终极套装特效');
      desc = parts.join(' | ');
    }
    var mechHtml = (global.DDMechUiBridge && typeof global.DDMechUiBridge.renderSetOrRelicMechHtml === 'function')
      ? global.DDMechUiBridge.renderSetOrRelicMechHtml(s.id, null)
      : '';
    if (global.DDM5TooltipHighlightPolish) {
      var _r11Html = s.heroId && typeof global.DDM5TooltipHighlightPolish.renderConciseRelicSummaryHtml === 'function'
        ? global.DDM5TooltipHighlightPolish.renderConciseRelicSummaryHtml(s)
        : (typeof global.DDM5TooltipHighlightPolish.renderConciseSetSummaryHtml === 'function'
          ? global.DDM5TooltipHighlightPolish.renderConciseSetSummaryHtml(s)
          : '');
      if (_r11Html) mechHtml = _r11Html + mechHtml;
    }
    if (global.DDMechUiBridge) {
      var _enTt = isEnglish();
      var _rm = typeof global.DDMechUiBridge.getRelicMechMeta === 'function' ? global.DDMechUiBridge.getRelicMechMeta(s.id) : null;
      var _sm = !_rm && typeof global.DDMechUiBridge.getSetMechMeta === 'function' ? global.DDMechUiBridge.getSetMechMeta(s.id) : null;
      if (_rm) desc += _enTt ? (' | [Class Relic · ' + _rm.hookZh + '] ' + _rm.name) : (' | 【职业圣契·' + _rm.hookZh + '】' + _rm.name);
      else if (_sm) {
        if (_sm.p4) {
          desc += _enTt
            ? (' | [4p Mech · ' + _sm.p4.hookZh + '] ' + (_sm.p4.nameZh || '4p Tactical Effect') + (_sm.p4.descZh ? ' (' + _sm.p4.descZh + ')' : ''))
            : (' | 【4件机制·' + _sm.p4.hookZh + '】' + (_sm.p4.nameZh || '四件套战术特效') + (_sm.p4.descZh ? '（' + _sm.p4.descZh + '）' : ''));
        }
        if (_sm.p6) {
          desc += _enTt
            ? (' | [6p Keystone · ' + _sm.p6.hookZh + '] ' + (_sm.p6.nameZh || '6p Keystone Decree') + (_sm.p6.descZh ? ' (' + _sm.p6.descZh + ')' : ''))
            : (' | 【6件基石·' + _sm.p6.hookZh + '】' + (_sm.p6.nameZh || '六件套基石律令') + (_sm.p6.descZh ? '（' + _sm.p6.descZh + '）' : ''));
        }
      }
    }
    return { label: title, desc: desc, mechHtml: mechHtml };
  }

  function resolvePillTooltip(el) {
    if (!el || typeof el.getAttribute !== 'function') return null;
    var setId = el.getAttribute('data-set-id') || '';
    if (setId) {
      var stInfo = resolveSetTooltip(setId);
      if (stInfo) return stInfo;
    }
    var hotUnitUid = el.getAttribute('data-hot-unit-uid') || '';
    if (hotUnitUid) {
      var _csH = _getLiveCombatState();
      var _poolH = _csH ? (Array.isArray(_csH.heroes) ? _csH.heroes : []).concat(Array.isArray(_csH.enemies) ? _csH.enemies : []) : [];
      var _uH = _poolH.find(function (x) { return x && x.uid === hotUnitUid; }) || null;
      if (_uH) {
        var _fc = computeUnitHoTSoTForecast(_uH, { forceEn: isEnglish() });
        if (_fc && _fc.summaryText) {
          return { label: (isEnglish() ? (_uH.en_name || _uH.zh_name || 'Regen / HoT') : (_uH.zh_name || '持续恢复')), desc: _fc.summaryText };
        }
      }
    }
    var affixId = el.getAttribute('data-affix-id') || '';
    var enemyUid = el.getAttribute('data-enemy-uid') || '';
    if (affixId || enemyUid) {
      var _csP = _getLiveCombatState();
      var _enObj = null;
      if (enemyUid && _csP && Array.isArray(_csP.enemies)) {
        _enObj = _csP.enemies.find(function (u) { return u && u.uid === enemyUid; }) || null;
      }
      if (!_enObj && affixId) _enObj = { affixes: [affixId] };
      if (_enObj) {
        var _afTip = resolveEnemyAffixCounterTooltip(_enObj);
        if (_afTip && _afTip.summaryText) {
          return {
            label: (_enObj.zh_name || affixId || '词缀反制'),
            desc: _afTip.summaryText
          };
        }
      }
    }
    if (el.classList && el.classList.contains('dd-unit') && !el.classList.contains('hero-unit')) {
      var liveC = (global.DDAppState && global.DDAppState.combat) || (global.G && global.G.expedition && global.G.expedition.combat) || global.combat || null;
      var uid = el.getAttribute('data-unit-uid') || '';
      var eid = el.getAttribute('data-enemy-id') || el.getAttribute('data-unit-id') || '';
      var enemy = null;
      if (liveC && Array.isArray(liveC.enemies)) {
        enemy = liveC.enemies.find(function (u) {
          return u && !u.dead && !u.isCorpse && ((uid && u.uid === uid) || (eid && (u.id === eid || u.templateId === eid)));
        }) || (el.classList.contains('boss-unit') ? liveC.enemies.find(function (u) { return u && !u.dead && !u.isCorpse && (u.isBoss || u.tier === 'boss'); }) : null);
      }
      if (enemy) {
        var apexHtml = (global.DDM5ApexBossSubrules && typeof global.DDM5ApexBossSubrules.renderApexBossSubruleTooltipHtml === 'function')
          ? global.DDM5ApexBossSubrules.renderApexBossSubruleTooltipHtml(enemy) : '';
        var cpHtml = (global.DDM5CombatFeelPolish && typeof global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml === 'function')
          ? global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml(enemy) : '';
        var primHtml = (global.DDM5PrimitivesHudAudio && typeof global.DDM5PrimitivesHudAudio.renderUnitPrimitivesTooltipHtml === 'function')
          ? global.DDM5PrimitivesHudAudio.renderUnitPrimitivesTooltipHtml(liveC, enemy) : '';
        var titleStr = (enemy.isBoss || enemy.tier === 'boss' ? '👑 ' : '⚔️ ') + (enemy.zh_name || enemy.name || enemy.id || '敌方单位') +
          '  HP ' + Math.max(0, Math.round(enemy.hp || 0)) + '/' + Math.max(1, Math.round(enemy.maxHp || 1));
        var richHtml = apexHtml + cpHtml + primHtml;
        if (richHtml) return { label: titleStr, desc: '', html: richHtml };
        var wk = formatEnemyWeaknessSummary(enemy);
        return { label: titleStr, desc: (wk && wk.summaryText) ? wk.summaryText : '点击查看完整属性与技能详情' };
      }
    }
    var lbl = el.getAttribute('data-st-label') || '';
    var desc = el.getAttribute('data-st-desc') || '';
    if (lbl || desc) return { label: lbl, desc: desc };
    var rawText = (el.textContent || '').trim();
    if (!rawText) return null;
    var en = isEnglish();
    for (var i = 0; i < KEYWORD_GLOSSARY.length; i++) {
      var item = KEYWORD_GLOSSARY[i];
      for (var k = 0; k < item.match.length; k++) {
        if (rawText.indexOf(item.match[k]) !== -1) {
          return {
            label: en ? item.en : item.zh,
            desc: en ? item.descEn : item.descZh
          };
        }
      }
    }
    var setMatch = resolveSetTooltip(rawText);
    if (setMatch) return setMatch;
    var titleAttr = el.getAttribute('title') || '';
    if (titleAttr) return { label: rawText, desc: titleAttr };
    return null;
  }

  var _stPopEl = null;
  var _stPopPinnedEl = null;
  function ensureStatusPopover() {
    if (_stPopEl && document.body.contains(_stPopEl)) return _stPopEl;
    _stPopEl = document.getElementById('ddStatusHoverPop');
    if (!_stPopEl) {
      _stPopEl = document.createElement('div');
      _stPopEl.id = 'ddStatusHoverPop';
      _stPopEl.setAttribute('role', 'tooltip');
      document.body.appendChild(_stPopEl);
    }
    return _stPopEl;
  }

  function showStatusPopover(badgeEl, pin) {
    if (!badgeEl) return;
    var info = resolvePillTooltip(badgeEl);
    if (!info || (!info.label && !info.desc && !info.html)) return;
    var pop = ensureStatusPopover();
    pop.textContent = '';
    pop.style.maxHeight = 'calc(100dvh - 20px)';
    pop.style.overflowY = 'auto';
    if (info.label) {
      var b = document.createElement('b');
      b.textContent = info.label;
      pop.appendChild(b);
    }
    if (info.desc) {
      var d = document.createElement('div');
      d.className = 'dd-stp-desc';
      d.textContent = info.desc;
      pop.appendChild(d);
    }
    if (info.html) {
      var h = document.createElement('div');
      h.className = 'dd-stp-rich';
      h.innerHTML = info.html;
      pop.appendChild(h);
    }
    pop.classList.add('visible');
    if (pin) _stPopPinnedEl = badgeEl;
    var rect = badgeEl.getBoundingClientRect ? badgeEl.getBoundingClientRect() : { left: 16, top: 80, bottom: 100, width: 60 };
    var vw = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 390;
    var vh = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 844;
    var popW = pop.offsetWidth || 260;
    var popH = pop.offsetHeight || 64;
    var left = Math.max(8, Math.min(vw - popW - 8, rect.left + rect.width / 2 - popW / 2));
    var top = rect.top - popH - 8;
    if (top < 8) top = rect.bottom + 8;
    if (top + popH > vh - 8) top = Math.max(8, vh - popH - 8);
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(Math.max(8, top)) + 'px';
  }

  function hideStatusPopover(force) {
    if (!force && _stPopPinnedEl) return;
    _stPopPinnedEl = null;
    if (_stPopEl) _stPopEl.classList.remove('visible');
  }

  function findTooltipTarget(node) {
    if (!node || !node.closest) return null;
    return node.closest('.st-vfx-badge[data-st-label], #unitDetailModal .detail-pill, [data-st-label], [data-set-id], .eq-crafted-badge, .eq-class-relic-badge, .eq-infuse-badge, #stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse), #stageFloor .boss-unit:not(.dead):not(.corpse)');
  }

  var TELEGRAPH_COUNTERS = Object.freeze({
    boss_phase2: {
      zh: '👑 首领二阶段狂暴：优先破甲/减伤，留爆发技能斩杀',
      en: '👑 Boss Phase 2 Enrage: Prioritize Guard/Mitigation & Burst'
    },
    telegraph_charge: {
      zh: '⚠️ 蓄力预警：可眩晕/位移打断，或提前举盾减伤',
      en: '⚠️ Telegraph Charge: Stun, Displace, or Guard now!'
    },
    backline_caster: {
      zh: '🎯 后排威胁：拉拽至前排或点杀，阻断压力/毒伤循环',
      en: '🎯 Backline Threat: Pull forward or snipe to stop stress/DOT'
    },
    frontline_cleave: {
      zh: '🛡️ 前排重击：推后错位或开格挡/闪避化解劈砍',
      en: '🛡️ Frontline Cleave: Knockback or Guard/Dodge to mitigate'
    }
  });


  var RESIST_META_C6 = {
    burn:   { icon: '🔥', zh: '灼烧', en: 'Burn' },
    bleed:  { icon: '🩸', zh: '流血', en: 'Bleed' },
    blight: { icon: '☠️', zh: '剧毒', en: 'Blight' },
    stun:   { icon: '⚡', zh: '眩晕', en: 'Stun' },
    debuff: { icon: '🔮', zh: '减益', en: 'Debuff' },
    move:   { icon: '💨', zh: '位移', en: 'Move' }
  };

  function formatEnemyWeaknessSummary(enemy, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    if (!enemy || typeof enemy !== 'object') return { weaknesses: [], strengths: [], summaryText: '' };
    var res = enemy.res || enemy.resists || enemy.resist || {};
    var entries = Object.keys(RESIST_META_C6).map(function (k) {
      var raw = res[k];
      if (raw === undefined && k === 'blight' && res.poison !== undefined) raw = res.poison;
      var val = Number.isFinite(Number(raw)) ? Math.round(Number(raw)) : 30;
      var m = RESIST_META_C6[k];
      return { key: k, val: val, label: m.icon + (en ? m.en : m.zh) + '(' + val + '%)' };
    });
    entries.sort(function (a, b) { return a.val - b.val; });
    var weaknesses = entries.filter(function (e) { return e.val <= 40; }).slice(0, 2);
    var strengths = entries.filter(function (e) { return e.val >= 75; }).reverse().slice(0, 2);
    var parts = [];
    if (weaknesses.length) {
      parts.push((en ? '🎯 Weak: ' : '🎯 弱点：') + weaknesses.map(function (x) { return x.label; }).join(' / '));
    }
    if (strengths.length) {
      parts.push((en ? '🛡️ High Res: ' : '🛡️ 高抗：') + strengths.map(function (x) { return x.label; }).join(' / '));
    }
    return {
      weaknesses: weaknesses,
      strengths: strengths,
      summaryText: parts.join(' · ')
    };
  }

  function formatBossPhaseReadinessSummary(enemy, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    if (!enemy || typeof enemy !== 'object') return null;
    var isBoss = !!(enemy.isBoss || enemy.tier === 'boss' || enemy.role === 'boss' || (enemy.id && String(enemy.id).indexOf('boss') !== -1));
    if (!isBoss) return null;
    var maxHp = Math.max(1, Number(enemy.maxHp || enemy.hp || (enemy.stats && enemy.stats.hp) || 1));
    var curHp = Math.max(0, Number(enemy.hp != null ? enemy.hp : maxHp));
    var hpPct = Math.round((curHp / maxHp) * 100);
    var p2Threshold = Math.max(20, Math.min(75, Number(enemy.phase2HpPct || 50)));
    var inPhase2 = !!(enemy.phase2 || enemy.bossPhase === 2 || hpPct <= p2Threshold);
    var nearPhase2 = !inPhase2 && (hpPct - p2Threshold <= 15);
    var wk = formatEnemyWeaknessSummary(enemy, en);
    var phaseTag;
    if (inPhase2) {
      phaseTag = en ? ('🔥 BOSS P2 ACTIVE (' + hpPct + '% HP)') : ('🔥 Boss二阶段已激活（' + hpPct + '%血）');
    } else if (nearPhase2) {
      phaseTag = en
        ? ('⚠️ Near P2 (' + hpPct + '%→' + p2Threshold + '%): Shield/Heal before pushing!')
        : ('⚠️ 濒临二阶段（' + hpPct + '%→' + p2Threshold + '%）：先补护盾/减压再压血！');
    } else {
      phaseTag = en
        ? ('👑 BOSS P1 (' + hpPct + '% HP · P2 @ ' + p2Threshold + '%)')
        : ('👑 Boss一阶段（' + hpPct + '%血 · ' + p2Threshold + '%触发二阶段）');
    }
    var uMech = null;
    if (enemy && enemy.id) {
      if (global.DDBossUniqueMechsP1 && typeof global.DDBossUniqueMechsP1.getBossUniqueMechP1 === 'function') {
        uMech = global.DDBossUniqueMechsP1.getBossUniqueMechP1(enemy.id);
      }
      if (!uMech && global.DDBossUniqueMechsP2 && typeof global.DDBossUniqueMechsP2.getBossUniqueMechP2 === 'function') {
        uMech = global.DDBossUniqueMechsP2.getBossUniqueMechP2(enemy.id);
      }
    }
    var fullText = wk && wk.summaryText ? (phaseTag + ' · ' + wk.summaryText) : phaseTag;
    if (uMech && uMech.nameZh) {
      fullText += ' · ' + (uMech.icon || '👑') + ' ' + uMech.nameZh + (uMech.counterplayZh ? ('（应对：' + uMech.counterplayZh + '）') : '');
    }
    return {
      isBoss: true,
      uniqueMech: uMech,
      hpPct: hpPct,
      phase2ThresholdPct: p2Threshold,
      phase: inPhase2 ? 2 : 1,
      nearPhase2: nearPhase2,
      weaknesses: wk ? wk.weaknesses : [],
      strengths: wk ? wk.strengths : [],
      text: fullText,
      telegraphPreviewHtml: ((global.DDMechUiBridge && typeof global.DDMechUiBridge.renderBossTelegraphPreviewHtml === 'function')
        ? global.DDMechUiBridge.renderBossTelegraphPreviewHtml(enemy, enemy.region || enemy.regionId || '')
        : '') + ((global.DDM5CombatFeelPolish && typeof global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml === 'function')
        ? global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml(enemy)
        : '') + ((global.DDM5PrimitivesHudAudio && typeof global.DDM5PrimitivesHudAudio.renderUnitPrimitivesTooltipHtml === 'function')
        ? global.DDM5PrimitivesHudAudio.renderUnitPrimitivesTooltipHtml((global.DDAppState && global.DDAppState.combat) || null, enemy)
        : '') + ((global.DDM5ApexBossSubrules && typeof global.DDM5ApexBossSubrules.renderApexBossSubruleTooltipHtml === 'function')
        ? global.DDM5ApexBossSubrules.renderApexBossSubruleTooltipHtml(enemy)
        : '')
    };
  }

  function resolveEnemyTelegraphHint(unitOrEl, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    if (!unitOrEl) return null;
    var isPhase2 = false, isTele = false, pos = -1, isBoss = false;
    if (unitOrEl.classList && typeof unitOrEl.getAttribute === 'function') {
      isPhase2 = unitOrEl.classList.contains('act-boss-phase2') || unitOrEl.getAttribute('data-boss-phase') === '2';
      isTele = unitOrEl.classList.contains('act-telegraph') || unitOrEl.getAttribute('data-telegraph') === '1';
      isBoss = unitOrEl.classList.contains('boss-unit') || unitOrEl.getAttribute('data-is-boss') === '1';
      var pAttr = unitOrEl.getAttribute('data-pos');
      if (pAttr !== null && pAttr !== '') pos = parseInt(pAttr, 10);
    } else if (typeof unitOrEl === 'object') {
      isPhase2 = !!(unitOrEl.phase2 || unitOrEl.bossPhase === 2);
      isTele = !!(unitOrEl.telegraph || unitOrEl.charging || unitOrEl.intent === 'telegraph');
      isBoss = !!unitOrEl.isBoss;
      if (typeof unitOrEl.pos === 'number') pos = unitOrEl.pos;
    }
    var key = null;
    if (isPhase2) key = 'boss_phase2';
    else if (isTele) key = 'telegraph_charge';
    else if (pos >= 2) key = 'backline_caster';
    else if (isBoss || pos === 0 || pos === 1) key = 'frontline_cleave';
    if (!key) return null;
    var spec = (typeof key === 'string' && Object.prototype.hasOwnProperty.call(TELEGRAPH_COUNTERS, key)) ? TELEGRAPH_COUNTERS[key] : null; if (!spec) return null;
    return { key: key, text: en ? spec.en : spec.zh };
  }

  function syncTelegraphCounterStrip() {
    try {
      var strip = document.getElementById('ddFormulaStrip');
      if (!strip) return false;
      var existing = strip.querySelector('.dd-telegraph-counter-chip');
      var teleEl = document.querySelector('#stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse)[data-telegraph="1"], #stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse).act-telegraph, #stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse).act-boss-phase2');
      if (!teleEl) {
        if (existing && existing.remove) existing.remove();
        return false;
      }
      var hint = resolveEnemyTelegraphHint(teleEl);
      if (!hint) return false;
      if (!existing) {
        existing = document.createElement('span');
        existing.className = 'dd-fm-chip dd-telegraph-counter-chip';
        strip.appendChild(existing);
      }
      existing.textContent = hint.text;
      try {
        var liveC = (global.DDAppState && global.DDAppState.combat) || (global.G && global.G.expedition && global.G.expedition.combat) || global.combat || null;
        var bossUnit = (liveC && Array.isArray(liveC.enemies))
          ? liveC.enemies.find(function (u) { return u && !u.dead && !u.isCorpse && (u.isBoss || u.tier === 'boss'); })
          : null;
        var bpChip = strip.querySelector('.dd-boss-phase-chip');
        var bpInfo = bossUnit ? formatBossPhaseReadinessSummary(bossUnit) : null;
        if (bpInfo && bpInfo.text) {
          if (!bpChip) {
            bpChip = document.createElement('span');
            bpChip.className = 'dd-fm-chip dd-boss-phase-chip';
            strip.appendChild(bpChip);
          }
          bpChip.textContent = bpInfo.text;
          var bossPrevEl = strip.querySelector('.dd-boss-mech-preview');
          if (bossPrevEl && bossPrevEl.remove) bossPrevEl.remove();
        } else if (bpChip && bpChip.remove) {
          bpChip.remove();
        }
      } catch (_) {}
      strip.classList.add('visible');
      return true;
    } catch (_) { return false; }
  }

  function init() {
    if (global.__ddCombatTooltipInit) return;
    global.__ddCombatTooltipInit = true;
    try {
      injectStyles();
      function handleSkillTarget(ev) {
        var _lc = (global.DDAppState && global.DDAppState.combat) || null;
        var _curAct = _lc && (_lc.activeActor || (typeof _lc.turnIdx === 'number' && Array.isArray(_lc.turnQueue) ? _lc.turnQueue[_lc.turnIdx] : null));
        if (_curAct && _curAct.side === 'enemy') return;
        var btn = ev && ev.target && ev.target.closest ? ev.target.closest('#hudSkillRow [data-sk]') : null;
        if (btn && btn.disabled) return;
        if (btn && btn.dataset && btn.dataset.sk) renderForSkill(btn.dataset.sk);
      }
      document.addEventListener('mouseover', handleSkillTarget, true);
      document.addEventListener('click', handleSkillTarget, true);
      document.addEventListener('focusin', handleSkillTarget, true);

      // Desktop hover & focus
      document.addEventListener('mouseover', function (ev) {
        var b = findTooltipTarget(ev && ev.target);
        if (b) showStatusPopover(b, false);
        else if (!_stPopPinnedEl) hideStatusPopover(false);
      }, true);
      document.addEventListener('focusin', function (ev) {
        var b = findTooltipTarget(ev && ev.target);
        if (b) showStatusPopover(b, false);
      }, true);

      // Mobile tap & desktop click toggle + click-outside dismiss
      document.addEventListener('click', function (ev) {
        var tgt = ev && ev.target;
        if (_stPopEl && tgt && _stPopEl.contains && _stPopEl.contains(tgt)) return;
        var b = findTooltipTarget(tgt);
        if (b) {
          if (_stPopPinnedEl === b && _stPopEl && _stPopEl.classList.contains('visible')) {
            hideStatusPopover(true);
          } else {
            showStatusPopover(b, true);
          }
          return;
        }
        hideStatusPopover(true);
      }, true);
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('ui:clear_dungeon_overlays', function () {
          try { hideStatusPopover(true); var fs = document.getElementById('ddFormulaStrip'); if (fs) fs.classList.remove('visible'); } catch (_) {}
        });
      }

      document.addEventListener('keydown', function (ev) {
        if (ev && ev.key === 'Escape') hideStatusPopover(true);
      }, true);
      document.addEventListener('scroll', function () { hideStatusPopover(true); }, true);

      // Keyboard 1-5 skill focus/select ergonomics when in Dungeon view
      document.addEventListener('keydown', function (ev) {
        if (!ev || ev.ctrlKey || ev.metaKey || ev.altKey) return;
        var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (!/^[1-5]$/.test(ev.key)) return;
        var dv = document.getElementById('dungeonView');
        if (!dv || dv.classList.contains('hidden')) return;
        var btns = document.querySelectorAll('#hudSkillRow [data-sk]');
        var idx = parseInt(ev.key, 10) - 1;
        if (btns && btns[idx] && !btns[idx].disabled) {
          try { btns[idx].focus(); } catch (_) {}
          if (btns[idx].dataset && btns[idx].dataset.sk) renderForSkill(btns[idx].dataset.sk);
        }
      });

      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('stage:rendered', function () { syncTelegraphCounterStrip(); });
        global.DDEvents.on('combat:boss_phase2', function () { syncTelegraphCounterStrip(); });
        global.DDEvents.on('combat:turn_start', function (ev) {
          if (!ev || !ev.actor) return;
          try {
            syncTurnTacticalStrip(ev.actor, ev.allies || [], ev.enemies || [], { forceEn: !!ev.forceEn });
            var _sk0 = ev.skill || (ev.actor.skills && ev.actor.skills[0]);
            if (_sk0 && ev.enemies && ev.enemies.length) {
              var _rec = recommendBestTargetForSkill(_sk0, ev.enemies, !!ev.forceEn);
              var _tgt = (_rec && _rec.target) || ev.enemies[0];
              computeReactionChainPreview(ev.actor, _sk0, _tgt, ev.allies || []);
              if (_tgt && _tgt.elements) {
                var _ek = Object.keys(_tgt.elements).find(function (k) { return _tgt.elements[k] > 0; });
                if (_ek) formatAnchorNextTriggerHint(_ek, !!ev.forceEn);
              }
            }
          } catch (_e) {}
        });
      }

      // Live re-render active formula strip on language toggle
      document.addEventListener('click', function (ev) {
        var tgt = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet,#btnLangEquip,#btnLangStage') : null;
        if (tgt && _lastSkillId) setTimeout(function () { renderForSkill(_lastSkillId); }, 30);
      }, true);
    } catch (_) {}
  }

  function recommendBestTargetForSkill(skill, enemies, forceEn) {
    if (!skill || !Array.isArray(enemies) || enemies.length === 0) return null;
    var en = typeof forceEn === 'boolean' ? forceEn : isEnglish();
    var targetRanks = Array.isArray(skill.targetRanks) ? skill.targetRanks : null;
    var best = null;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.dead || e.isCorpse || (typeof e.hp === 'number' && e.hp <= 0)) continue;
      if (targetRanks && typeof e.rank === 'number' && targetRanks.indexOf(e.rank) === -1) continue;
      var score = 0;
      var tags = [];
      var reasonsZh = [];
      var reasonsEn = [];
      var rxPrev = resolveSkillReactionPreview(skill, [e], en);
      if (rxPrev && rxPrev.tier === 'triple') {
        score += 50;
        tags.push('triple_rx');
        reasonsZh.push('触发三元素终极反应');
        reasonsEn.push('Triggers Triple Reaction');
      } else if (rxPrev && rxPrev.tier === 'dual') {
        score += 28;
        tags.push('dual_rx');
        reasonsZh.push('触发双元素反应');
        reasonsEn.push('Triggers Dual Reaction');
      }
      if (e.telegraph || e.bossTelegraph) {
        var _skEffs = Array.isArray(skill.effects) ? skill.effects : [];
        var _canCounterTg = _skEffs.some(function (ef) {
          return ef && (ef.type === 'stun' || ef.type === 'pull' || ef.type === 'push' || ef.type === 'mark' || ef.type === 'shuffle');
        }) || !!(rxPrev && (rxPrev.tier === 'dual' || rxPrev.tier === 'triple'));
        if (_canCounterTg) {
          score += 38;
          tags.push('telegraph_counter');
          var _tgZh = (e.bossTelegraph && e.bossTelegraph.zh) ? ('【' + e.bossTelegraph.zh + '】') : '蓄力预告';
          reasonsZh.push('⚡ 可直接反制' + _tgZh);
          reasonsEn.push('⚡ Directly Counters Telegraph');
        } else {
          score += 16;
          tags.push('telegraph');
          reasonsZh.push('蓄力目标集火');
          reasonsEn.push('Focus Telegraph Target');
        }
      }
      var maxHp = (e.maxHp || (e.stats && e.stats.maxHp) || 1);
      if ((e.marked && e.marked > 0) || (typeof e.hp === 'number' && e.hp / maxHp <= 0.30)) {
        score += 15;
        tags.push('execute');
        reasonsZh.push('残血/标记集火');
        reasonsEn.push('Execute / Marked');
      }
      var _dispEffs = Array.isArray(skill.effects) ? skill.effects : [];
      var _hasPull = _dispEffs.some(function (ef) { return ef && ef.type === 'pull'; });
      var _hasPush = _dispEffs.some(function (ef) { return ef && ef.type === 'push'; });
      if ((_hasPull && typeof e.rank === 'number' && e.rank >= 3) || (_hasPush && typeof e.rank === 'number' && e.rank <= 2)) {
        score += 14;
        tags.push('displace');
        reasonsZh.push(_hasPull ? '🔀 拉拽后排破阵（命中/闪避-8）' : '🔀 击退前排破阵（命中/闪避-8）');
        reasonsEn.push(_hasPull ? '🔀 Pull Backline (Disrupt -8 ACC/DODGE)' : '🔀 Push Frontline (Disrupt -8 ACC/DODGE)');
      }
      var wk = formatEnemyWeaknessSummary(e, en);
      var skEls = _extractSkillCanonElems(skill).map(function (k) { return k === 'poison' ? 'blight' : k; });
      if (wk && Array.isArray(wk.weaknesses) && skEls.length && wk.weaknesses.some(function (w) { return skEls.indexOf(w.key) !== -1; })) {
        score += 10;
        tags.push('weakness');
        reasonsZh.push('克制目标弱抗');
        reasonsEn.push('Exploits Weakness');
      }
      var uid = e.uid || e.id || ('e_' + i);
      if (!best || score > best.score) {
        best = {
          bestTargetUid: uid,
          score: score,
          tags: tags,
          reasonZh: reasonsZh.length ? reasonsZh.join(' · ') : '常规最优目标',
          reasonEn: reasonsEn.length ? reasonsEn.join(' · ') : 'Best available target'
        };
      }
    }
    return best;
  }

  function _lookupImplicitDefLocal(impId) {
    if (typeof impId !== 'string' || !impId) return null;
    var mdb = (typeof global !== 'undefined' && global.DD_MYTHIC_IMPLICIT_BY_ID) ? global.DD_MYTHIC_IMPLICIT_BY_ID : null;
    if (mdb && Object.prototype.hasOwnProperty.call(mdb, impId)) return mdb[impId];
    var ldb = (typeof global !== 'undefined' && global.DD_IMPLICIT_BY_ID) ? global.DD_IMPLICIT_BY_ID : null;
    if (ldb && Object.prototype.hasOwnProperty.call(ldb, impId)) return ldb[impId];
    return null;
  }

  function resolveBossImplicitTooltip(impOrItem, forceEn) {
    if (global.DDMechUiBridge && typeof global.DDMechUiBridge.getGearMechMeta === 'function') {
      var _gm = global.DDMechUiBridge.getGearMechMeta(impOrItem);
      if (_gm) {
        return {
          id: _gm.uniqueMechId,
          label: '【独有机制 · ' + _gm.hookZh + '】' + _gm.name,
          desc: _gm.regionZh + ' · ' + _gm.name,
          badgeHtml: global.DDMechUiBridge.renderGearMechBadgeHtml(impOrItem)
        };
      }
    }
    var impId = (impOrItem && typeof impOrItem === 'object') ? impOrItem.implicitId : impOrItem;
    var im = _lookupImplicitDefLocal(impId);
    if (!im) return null;
    var isMythic = String(im.id || '').indexOf('myt_') === 0;
    var roleZh = im.role === 'weapon' ? '武器位' : (im.role === 'accessory' ? '饰品位' : '防具位');
    var roleEn = im.role === 'weapon' ? 'Weapon' : (im.role === 'accessory' ? 'Accessory' : 'Armor');
    var kindZh = isMythic ? '神话词条' : '原生基底';
    var kindEn = isMythic ? 'Mythic Implicit' : 'Implicit';
    var descZh = (im.desc || '') + '（同基底不叠加，多区域混搭可叠加不同机制）';
    var descEn = (im.desc || '') + ' [Non-stacking per hero]';
    return {
      id: im.id,
      region: im.region || '',
      role: im.role || '',
      isMythic: isMythic,
      label: forceEn ? ((im.icon || '') + ' ' + im.zh + ' (' + roleEn + ' ' + kindEn + ')') : ((im.icon || '') + ' ' + im.zh + ' · ' + roleZh + kindZh),
      desc: forceEn ? descEn : descZh,
      descZh: descZh
    };
  }

  function formatUnitActiveImplicitsSummary(unit, forceEn) {
    if (!unit || typeof unit !== 'object') return null;
    var eqById = (typeof global !== 'undefined' && global.DD_EQUIP_BY_ID) ? global.DD_EQUIP_BY_ID : {};
    var seen = Object.create(null);
    var ids = [];
    var pushId = function (id) {
      if (typeof id === 'string' && id && !seen[id] && _lookupImplicitDefLocal(id)) {
        seen[id] = true;
        ids.push(id);
      }
    };
    if (unit.eqBonus && Array.isArray(unit.eqBonus.implicits)) {
      for (var i = 0; i < unit.eqBonus.implicits.length; i++) pushId(unit.eqBonus.implicits[i]);
    }
    if (unit.equipment && typeof unit.equipment === 'object') {
      var slots = Object.keys(unit.equipment);
      for (var s = 0; s < slots.length; s++) {
        var raw = unit.equipment[slots[s]];
        var it = (typeof raw === 'string' && Object.prototype.hasOwnProperty.call(eqById, raw)) ? eqById[raw] : raw;
        if (it && typeof it === 'object' && it.implicitId) pushId(it.implicitId);
      }
    }
    if (!ids.length) return null;
    var isEn = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var items = ids.map(function (id) {
      var im = _lookupImplicitDefLocal(id);
      return { id: im.id, region: im.region || '', role: im.role || '', icon: im.icon || '👑', zh: im.zh || im.id, desc: im.desc || '' };
    });
    var preview = items.slice(0, 3).map(function (x) { return x.icon + x.zh; }).join(' · ');
    var extra = items.length > 3 ? (' +' + (items.length - 3)) : '';
    return {
      count: items.length,
      ids: ids,
      items: items,
      text: isEn
        ? ('👑 Implicits (' + items.length + '): ' + preview + extra)
        : ('👑 区域基底(' + items.length + '): ' + preview + extra)
    };
  }

  function formatAnchorNextTriggerHint(anchorElem, forceEn) {
    if (typeof anchorElem !== 'string' || !anchorElem) return null;
    var getHints = (typeof global !== 'undefined' && typeof global.getAnchorTriggerHints === 'function') ? global.getAnchorTriggerHints : null;
    if (!getHints) return null;
    var h = getHints(anchorElem);
    if (!h || !h.dual || !h.dual.length) return null;
    var isEn = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var map = isEn ? ELEM_LABELS_EN : ELEM_LABELS_ZH;
    var anchorLbl = (map && Object.prototype.hasOwnProperty.call(map, anchorElem)) ? map[anchorElem] : anchorElem;
    var dualParts = h.dual.map(function (d) {
      var tl = (map && Object.prototype.hasOwnProperty.call(map, d.trigger)) ? map[d.trigger] : d.trigger;
      return isEn ? (tl + ' (' + d.mult + 'x)') : (tl + '→' + d.name);
    });
    return {
      anchor: anchorElem,
      dualTriggers: h.dual.map(function (d) { return d.trigger; }),
      tripleCount: h.triple ? h.triple.length : 0,
      text: isEn
        ? ('Anchor [' + anchorLbl + '] → Dual: ' + dualParts.join(' / ') + ' (+' + (h.triple ? h.triple.length : 0) + ' Triples)')
        : ('先手【' + anchorLbl + '】→ 接 ' + dualParts.join(' / ') + '（另有' + (h.triple ? h.triple.length : 0) + '组三元素终极）')
    };
  }

  function computeSurvivalTriageBanner(allies, opts) {
    var list = Array.isArray(allies) ? allies.filter(function (u) { return u && u.alive !== false; }) : [];
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var deathsDoor = [];
    var criticalHp = [];
    var highStress = [];
    var resolveRisk = [];
    for (var i = 0; i < list.length; i++) {
      var u = list[i];
      var nm = String(u.zh_name || u.name || u.id || (isEn ? 'Hero' : '英雄'));
      var hp = Number(u.hp);
      var maxHp = Math.max(1, Number(u.maxHp || (u.stats && u.stats.maxHp) || 1));
      var stress = Number(u.stress || 0);
      if (Number.isFinite(hp) && hp <= 0) deathsDoor.push(nm);
      else if (Number.isFinite(hp) && (hp / maxHp) <= 0.25) criticalHp.push(nm);
      if (Number.isFinite(stress) && stress >= 150) highStress.push(nm);
      else if (Number.isFinite(stress) && stress >= 82 && !u.resolveState) resolveRisk.push(nm);
    }
    var torchVal = (opts && typeof opts.torch === 'number' && Number.isFinite(opts.torch)) ? opts.torch : null;
    var lowTorch = (torchVal !== null && torchVal <= 25);
    var severity = 'ok';
    var partsZh = [];
    var partsEn = [];
    if (deathsDoor.length) {
      severity = 'critical';
      partsZh.push('☠ 死门急救：' + deathsDoor.join('、'));
      partsEn.push("☠ Death's Door: " + deathsDoor.join(', '));
    }
    if (criticalHp.length) {
      if (severity !== 'critical') severity = 'warn';
      partsZh.push('🩸 残血警戒：' + criticalHp.join('、'));
      partsEn.push('🩸 Low HP: ' + criticalHp.join(', '));
    }
    if (highStress.length) {
      if (severity === 'ok') severity = 'warn';
      partsZh.push('🧠 崩溃临界：' + highStress.join('、'));
      partsEn.push('🧠 Stress Critical: ' + highStress.join(', '));
    }
    if (resolveRisk.length) {
      if (severity === 'ok') severity = 'warn';
      partsZh.push('⚡ 折磨临爆：' + resolveRisk.join('、'));
      partsEn.push('⚡ Resolve Check Soon: ' + resolveRisk.join(', '));
    }
    if (lowTorch) {
      if (severity === 'ok') severity = 'warn';
      partsZh.push('🕯 漆黑高压（火把 ' + Math.round(torchVal) + ' · 敌伤+15%/压力+35%）');
      partsEn.push('🕯 Pitch Black (Torch ' + Math.round(torchVal) + ' · +15% Foe DMG/+35% Stress)');
    }
    var textZh = partsZh.length ? partsZh.join(' · ') : '✅ 全队血线与理智稳定';
    var textEn = partsEn.length ? partsEn.join(' · ') : '✅ Party HP & sanity stable';
    return {
      severity: severity,
      deathsDoor: deathsDoor,
      criticalHp: criticalHp,
      highStress: highStress,
      resolveRisk: resolveRisk,
      lowTorch: lowTorch,
      textZh: textZh,
      textEn: textEn,
      text: isEn ? textEn : textZh
    };
  }

  function computeTurnTacticalHint(actor, allies, enemies, opts) {
    if (!actor || !Array.isArray(actor.skills) || !actor.skills.length) return null;
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var aliveAllies = Array.isArray(allies) ? allies.filter(function (u) { return u && u.alive !== false; }) : [];
    var aliveFoes = Array.isArray(enemies) ? enemies.filter(function (u) { return u && u.alive !== false; }) : [];
    var allSkills = actor.skills.filter(function (s) { return s && s.id; });
    if (!allSkills.length) return null;
    var skills = (typeof actor.rank === 'number')
      ? allSkills.filter(function (s) { return !Array.isArray(s.fromRanks) || s.fromRanks.indexOf(actor.rank) !== -1; })
      : allSkills;
    if (!skills.length) {
      var prefTxt = (Array.isArray(actor.prefRanks) && actor.prefRanks.length) ? ('（推荐 ' + actor.prefRanks.join('/') + ' 号位）') : '';
      return {
        priority: 'reposition',
        skillId: null,
        skillName: isEn ? 'Move' : '换位',
        targetUid: actor.uid || actor.id || null,
        targetName: String(actor.zh_name || actor.name || actor.id || ''),
        reasonZh: '🔄 当前 ' + actor.rank + ' 号位无可用技能 · 优先【换位】归位' + prefTxt,
        reasonEn: '🔄 Out of position (Rank ' + actor.rank + ') · Reposition to restore skills',
        text: isEn
          ? ('🔄 Out of position (Rank ' + actor.rank + ') · Reposition to restore skills')
          : ('🔄 当前 ' + actor.rank + ' 号位无可用技能 · 优先【换位】归位' + prefTxt)
      };
    }

    function _hasEff(sk, types) {
      if (!sk) return false;
      if (types.indexOf(sk.type) !== -1) return true;
      var effs = Array.isArray(sk.effects) ? sk.effects : [];
      for (var i = 0; i < effs.length; i++) {
        if (effs[i] && types.indexOf(effs[i].type) !== -1) return true;
      }
      return false;
    }

    // Priority 1: Death's Door or critical HP <= 28% ally rescue
    var urgentAlly = null;
    for (var ai = 0; ai < aliveAllies.length; ai++) {
      var a = aliveAllies[ai];
      var hp = Number(a.hp);
      var mhp = Math.max(1, Number(a.maxHp || (a.stats && a.stats.maxHp) || 1));
      if (Number.isFinite(hp) && (hp <= 0 || hp / mhp <= 0.28)) {
        if (!urgentAlly || hp < Number(urgentAlly.hp)) urgentAlly = a;
      }
    }
    if (urgentAlly) {
      var healSk = skills.find(function (s) { return _hasEff(s, ['heal', 'healAll', 'hot', 'guard']); });
      if (healSk) {
        var an = String(urgentAlly.zh_name || urgentAlly.name || urgentAlly.id || '队友');
        var sn = isEn ? (healSk.en || healSk.name || healSk.id) : (healSk.zh || healSk.name || healSk.id);
        return {
          priority: 'rescue',
          skillId: healSk.id,
          skillName: sn,
          targetUid: urgentAlly.uid || urgentAlly.id || null,
          targetName: an,
          reasonZh: '🛡 优先用「' + sn + '」急救濒危队友 ' + an,
          reasonEn: '🛡 Rescue ' + an + ' with ' + sn,
          text: isEn ? ('🛡 Rescue ' + an + ' with ' + sn) : ('🛡 优先用「' + sn + '」急救濒危队友 ' + an)
        };
      }
    }

    // Priority 2: Preemptive stress relief (>=82 before 100 Resolve Check, or >=150 before 200 Heart Attack)
    var stressedAlly = aliveAllies.find(function (u) {
      var st = Number(u.stress || 0);
      return (!u.resolveState && st >= 82) || st >= 150;
    });
    if (stressedAlly) {
      var calmSk = skills.find(function (s) { return _hasEff(s, ['stressHeal', 'sot']); });
      if (calmSk) {
        var cn = String(stressedAlly.zh_name || stressedAlly.name || stressedAlly.id || '队友');
        var csn = isEn ? (calmSk.en || calmSk.name || calmSk.id) : (calmSk.zh || calmSk.name || calmSk.id);
        return {
          priority: 'stress_relief',
          skillId: calmSk.id,
          skillName: csn,
          targetUid: stressedAlly.uid || stressedAlly.id || null,
          targetName: cn,
          reasonZh: '🧠 用「' + csn + '」稳住高压队友 ' + cn,
          reasonEn: '🧠 Calm high-stress ' + cn + ' with ' + csn,
          text: isEn ? ('🧠 Calm high-stress ' + cn + ' with ' + csn) : ('🧠 用「' + csn + '」稳住高压队友 ' + cn)
        };
      }
    }

    // Priority 3: Interrupt telegraphing / Phase-2 Boss
    var teleFoe = aliveFoes.find(function (e) { return !!(e.telegraph || e.bossTelegraph || e.charging || (Number(e.bossPhase || 1) >= 2)); });
    if (teleFoe) {
      var cntSk = skills.find(function (s) { return _hasEff(s, ['stun', 'pull', 'push', 'guard', 'blind', 'mark', 'sunder']); });
      if (cntSk) {
        var fn = String(teleFoe.zh_name || teleFoe.name || teleFoe.id || '强敌');
        var fsn = isEn ? (cntSk.en || cntSk.name || cntSk.id) : (cntSk.zh || cntSk.name || cntSk.id);
        return {
          priority: 'counter_telegraph',
          skillId: cntSk.id,
          skillName: fsn,
          targetUid: teleFoe.uid || teleFoe.id || null,
          targetName: fn,
          reasonZh: '⚠ 用「' + fsn + '」反制蓄力目标 ' + fn,
          reasonEn: '⚠ Counter telegraphing ' + fn + ' with ' + fsn,
          text: isEn ? ('⚠ Counter telegraphing ' + fn + ' with ' + fsn) : ('⚠ 用「' + fsn + '」反制蓄力目标 ' + fn)
        };
      }
    }

    // Priority 3.5: Relight torch in Pitch Black (<= 25) if hero has a torchDelta skill
    if (opts && typeof opts.torch === 'number' && opts.torch <= 25) {
      var torchSk = skills.find(function (s) { return _hasEff(s, ['torchDelta']); });
      if (torchSk) {
        var tsn = isEn ? (torchSk.en || torchSk.name || torchSk.id) : (torchSk.zh || torchSk.name || torchSk.id);
        return {
          priority: 'torch_relight',
          skillId: torchSk.id,
          skillName: tsn,
          targetUid: actor.uid || actor.id || null,
          targetName: String(actor.zh_name || actor.name || actor.id || ''),
          reasonZh: '🕯 漆黑高压（火把 ' + Math.round(opts.torch) + '）· 用「' + tsn + '」补火稳住压力',
          reasonEn: '🕯 Pitch Black (Torch ' + Math.round(opts.torch) + ') · Cast ' + tsn + ' to restore light',
          text: isEn
            ? ('🕯 Pitch Black (Torch ' + Math.round(opts.torch) + ') · Cast ' + tsn + ' to restore light')
            : ('🕯 漆黑高压（火把 ' + Math.round(opts.torch) + '）· 用「' + tsn + '」补火稳住压力')
        };
      }
    }

    // Priority 4: Detonate Triple or Dual elemental reaction on alive enemies
    var bestRx = null;
    for (var si = 0; si < skills.length; si++) {
      var rxP = resolveSkillReactionPreview(skills[si], aliveFoes, isEn);
      if (rxP) {
        var score = (rxP.tier === 'triple' ? 100 : 50) + Number(rxP.mult || 1) * 10;
        if (!bestRx || score > bestRx.score) {
          bestRx = { skill: skills[si], rx: rxP, score: score };
        }
      }
    }
    if (bestRx) {
      var rsn = isEn ? (bestRx.skill.en || bestRx.skill.name || bestRx.skill.id) : (bestRx.skill.zh || bestRx.skill.name || bestRx.skill.id);
      var rxName = bestRx.rx.name || bestRx.rx.id || 'Reaction';
      var tierTagZh = bestRx.rx.tier === 'triple' ? '三元素终极' : '双元素';
      var tierTagEn = bestRx.rx.tier === 'triple' ? 'Triple' : 'Dual';
      var tgtFoe = aliveFoes[0] || null;
      return {
        priority: bestRx.rx.tier === 'triple' ? 'triple_reaction' : 'dual_reaction',
        skillId: bestRx.skill.id,
        skillName: rsn,
        reactionId: bestRx.rx.id || null,
        reactionName: rxName,
        targetUid: tgtFoe ? (tgtFoe.uid || tgtFoe.id || null) : null,
        targetName: tgtFoe ? String(tgtFoe.zh_name || tgtFoe.name || tgtFoe.id || '') : '',
        reasonZh: '⚡ 施放「' + rsn + '」引爆' + tierTagZh + '【' + rxName + '】',
        reasonEn: '⚡ Cast ' + rsn + ' to trigger ' + tierTagEn + ' [' + rxName + ']',
        text: isEn ? ('⚡ Cast ' + rsn + ' to trigger ' + tierTagEn + ' [' + rxName + ']') : ('⚡ 施放「' + rsn + '」引爆' + tierTagZh + '【' + rxName + '】')
      };
    }

    // Priority 5: Focus fire lowest HP alive enemy
    if (aliveFoes.length) {
      var atkSk = skills.find(function (s) { return s.type !== 'heal' && s.type !== 'buff' && s.type !== 'guard'; }) || skills[0];
      var lowFoe = aliveFoes.slice().sort(function (a, b) { return (Number(a.hp) || 0) - (Number(b.hp) || 0); })[0];
      var asn = isEn ? (atkSk.en || atkSk.name || atkSk.id) : (atkSk.zh || atkSk.name || atkSk.id);
      var lfn = String(lowFoe.zh_name || lowFoe.name || lowFoe.id || '目标');
      return {
        priority: 'focus_fire',
        skillId: atkSk.id,
        skillName: asn,
        targetUid: lowFoe.uid || lowFoe.id || null,
        targetName: lfn,
        reasonZh: '🎯 用「' + asn + '」集火压低 ' + lfn,
        reasonEn: '🎯 Focus ' + lfn + ' with ' + asn,
        text: isEn ? ('🎯 Focus ' + lfn + ' with ' + asn) : ('🎯 用「' + asn + '」集火压低 ' + lfn)
      };
    }
    return null;
  }

  function computeEncounterThreatPriority(enemies, opts) {
    var list = Array.isArray(enemies) ? enemies : [];
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var alive = list.filter(function (e) {
      return e && !e.dead && !e.isCorpse && e.alive !== false && (Number(e.hp) > 0 || e.hp === undefined);
    });
    if (!alive.length) {
      return {
        count: 0,
        topTarget: null,
        ranked: [],
        summaryZh: '✅ 场上暂无存活敌方威胁',
        summaryEn: '✅ No active enemy threats',
        summaryText: isEn ? '✅ No active enemy threats' : '✅ 场上暂无存活敌方威胁'
      };
    }

    var ranked = alive.map(function (e, idx) {
      var score = 20;
      var tagsZh = [];
      var tagsEn = [];
      var isBoss = !!(e.isBoss || e.tier === 'boss');
      var isElite = !!(e.isElite || e.tier === 'elite');
      var isPhase2 = !!(e.phase2 || e.bossPhase === 2);
      var isTele = !!(e.telegraph || e.charging || e.intent === 'telegraph' || e.telegraphSkill);
      var arch = String(e.archetype || e.role || '').toLowerCase();
      var _rawMhp = Number(e.maxHp || (e.stats && e.stats.maxHp) || e.hp);
      var mhp = (Number.isFinite(_rawMhp) && _rawMhp > 0) ? _rawMhp : 1;
      var _rawHp = (e.hp !== undefined) ? Number(e.hp) : mhp;
      var hp = Number.isFinite(_rawHp) ? Math.max(0, Math.min(mhp, _rawHp)) : mhp;
      var hpPct = Math.round((hp / mhp) * 100);
      var isStunned = !!(e.stunned || (Array.isArray(e.statuses) && e.statuses.some(function (s) { return s && (s.type === 'stun' || s.id === 'stun'); })));

      if (isBoss) { score += 90; tagsZh.push('Boss'); tagsEn.push('Boss'); }
      if (isPhase2) { score += 35; tagsZh.push('二阶段'); tagsEn.push('P2'); }
      if (isTele) { score += 75; tagsZh.push('蓄力预警'); tagsEn.push('Telegraph'); }
      if (arch.indexOf('stress') >= 0 || arch.indexOf('caster') >= 0) {
        score += 55; tagsZh.push('压力施法'); tagsEn.push('Stress Caster');
      } else if (arch.indexOf('heal') >= 0 || arch.indexOf('support') >= 0) {
        score += 48; tagsZh.push('治疗辅助'); tagsEn.push('Healer');
      } else if (arch.indexOf('blight') >= 0 || arch.indexOf('marksman') >= 0 || arch.indexOf('ranged') >= 0 || arch.indexOf('backline') >= 0) {
        score += 38; tagsZh.push('后排输出'); tagsEn.push('Backline DPS');
      } else if (isElite) {
        score += 25; tagsZh.push('精英'); tagsEn.push('Elite');
      } else {
        score += 15;
      }

      if (hpPct <= 35) { score += 30; tagsZh.push('可斩杀'); tagsEn.push('Execute'); }
      else if (hpPct <= 60) { score += 12; }
      if (isStunned) { score -= 20; tagsZh.push('已眩晕'); tagsEn.push('Stunned'); }

      return {
        uid: e.uid || e.id || ('enemy_' + idx),
        name: String(e.zh_name || e.name || e.id || ('Enemy ' + (idx + 1))),
        rank: Number(e.rank || (idx + 1)),
        hpPct: hpPct,
        score: score,
        tagsZh: tagsZh,
        tagsEn: tagsEn
      };
    });

    ranked.sort(function (a, b) { return b.score - a.score || a.hpPct - b.hpPct; });
    var top = ranked[0];
    var topReasonZh = top.tagsZh.length ? ('（' + top.tagsZh.slice(0, 2).join('/') + '）') : '';
    var topReasonEn = top.tagsEn.length ? (' (' + top.tagsEn.slice(0, 2).join('/') + ')') : '';
    var summaryZh = '🎯 优先集火：' + top.name + topReasonZh + ' [' + top.hpPct + '%HP]';
    var summaryEn = '🎯 Focus First: ' + top.name + topReasonEn + ' [' + top.hpPct + '% HP]';
    return {
      count: ranked.length,
      topTarget: top,
      ranked: ranked,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function syncTurnTacticalStrip(actor, allies, enemies, opts) {
    if (typeof document === 'undefined') return null;
    if (actor && actor.side === 'enemy') {
      try { var _fsEn = document.getElementById('ddFormulaStrip'); if (_fsEn) _fsEn.innerHTML = ''; } catch (_) {}
    }
    var _aliveEn = Array.isArray(enemies) ? enemies.filter(function (e) { return e && !e.dead && !e.isCorpse && (e.hp == null || e.hp > 0); }) : [];
    if (!_aliveEn.length) {
      var _oldHost = document.getElementById('ddTurnTacticalStrip');
      if (_oldHost) { _oldHost.innerHTML = ''; _oldHost.style.display = 'none'; }
      return null;
    }
    var hint = computeTurnTacticalHint(actor, allies, enemies, opts);
    var triage = computeSurvivalTriageBanner(allies, opts);
    var host = document.getElementById('ddTurnTacticalStrip');
    if (!host) {
      var anchor = document.getElementById('hudCenterCol') || document.getElementById('hudPanel') || document.body;
      if (!anchor || !anchor.appendChild) return { hint: hint, triage: triage, mounted: false };
      host = document.createElement('div');
      host.id = 'ddTurnTacticalStrip';
      host.setAttribute('role', 'status');
      host.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:5px 10px;margin:4px 0;border-radius:8px;background:rgba(15,18,28,0.88);border:1px solid rgba(148,163,184,0.28);font-size:11.5px;color:#e2e8f0;';
      anchor.appendChild(host);
    }
    if (host && host.style && host.style.display === 'none') host.style.display = 'flex';
    var threat = computeEncounterThreatPriority(enemies, opts);
    var initiative = computeInitiativeOrderPreview(allies, enemies, opts);
    var bossPace = (global.DDCombat && typeof global.DDCombat.evaluateBossEncounterPacing === 'function')
      ? global.DDCombat.evaluateBossEncounterPacing({ heroes: allies, enemies: enemies, round: (opts && opts.round) || 1 }, opts)
      : null;
    var riskForecast = (global.DDCombat && typeof global.DDCombat.computeUpcomingTurnRiskForecast === 'function')
      ? global.DDCombat.computeUpcomingTurnRiskForecast({
          heroes: allies,
          enemies: enemies,
          turnQueue: (opts && opts.turnQueue) || null,
          round: (opts && opts.round) || 1
        }, opts)
      : null;
    var parts = [];
    var _ddHero = (Array.isArray(allies) ? allies : []).find(function (h) {
      return h && !h.dead && !h.isCorpse && (h.deathsDoor || (h.hp || 0) <= 0);
    });
    if (_ddHero) {
      var _isEnDd = !!(opts && opts.forceEn);
      var _ddName = _isEnDd ? (_ddHero.en_name || _ddHero.zh_name || 'Hero') : (_ddHero.zh_name || _ddHero.en_name || '英雄');
      parts.push(_isEnDd
        ? ('☠️ DEATH\'S DOOR: Heal ' + _ddName + ' NOW!')
        : ('☠️ 死门急救: 立即治疗 ' + _ddName + '！'));
    }
    var _haHero = (Array.isArray(allies) ? allies : []).find(function (h) {
      return h && !h.dead && !h.isCorpse && (h.stress || 0) >= 165;
    });
    if (_haHero) {
      var _isEnHa = !!(opts && opts.forceEn);
      var _haName = _isEnHa ? (_haHero.en_name || _haHero.zh_name || 'Hero') : (_haHero.zh_name || _haHero.en_name || '英雄');
      parts.push(_isEnHa
        ? ('💔 HEART ATTACK RISK: ' + _haName + ' (' + Math.round(_haHero.stress || 0) + '/200)')
        : ('💔 心脏病发临界: ' + _haName + ' (' + Math.round(_haHero.stress || 0) + '/200)'));
    }
    if (riskForecast && riskForecast.riskLevel === 'critical' && riskForecast.summaryText) parts.push(riskForecast.summaryText);
    if (triage && triage.severity !== 'ok' && triage.text) parts.push(triage.text);
    if (bossPace && bossPace.hasBoss && bossPace.phase !== 'steady' && bossPace.summaryText) parts.push(bossPace.summaryText);
    if (riskForecast && riskForecast.riskLevel === 'warning' && riskForecast.summaryText) parts.push(riskForecast.summaryText);
    if (initiative && initiative.fastInterruptors && initiative.fastInterruptors.length && initiative.summaryText) parts.push(initiative.summaryText);
    else if (threat && threat.count >= 2 && threat.summaryText) parts.push(threat.summaryText);
    var _oopEnemy = (Array.isArray(enemies) ? enemies : []).find(function (e) {
      if (!e || e.dead || e.isCorpse) return false;
      if ((e.displacedTurns || 0) > 0) return true;
      return Array.isArray(e.prefRanks) && e.prefRanks.length > 0 && e.prefRanks.indexOf(e.rank) === -1;
    });
    if (_oopEnemy) {
      var _isEnOop = !!(opts && opts.forceEn);
      var _oopName = _isEnOop ? (_oopEnemy.en_name || _oopEnemy.zh_name || 'Enemy') : (_oopEnemy.zh_name || _oopEnemy.en_name || '敌方');
      parts.push(_isEnOop
        ? ('🔀 OUT OF POS: ' + _oopName + '(R' + (_oopEnemy.rank || 1) + ') -8 ACC/-8 DODGE')
        : ('🔀 失位破绽: ' + _oopName + '(R' + (_oopEnemy.rank || 1) + ') 命中/闪避-8'));
    }
    var _execEnemy = (Array.isArray(enemies) ? enemies : []).find(function (e) {
      return e && !e.dead && !e.isCorpse && (e.maxHp || 0) > 0 && ((e.hp || 0) / e.maxHp) <= 0.25 && (e.hp || 0) > 0;
    });
    if (_execEnemy) {
      var _isEnEx = !!(opts && opts.forceEn);
      var _exName = _isEnEx ? (_execEnemy.en_name || _execEnemy.zh_name || 'Enemy') : (_execEnemy.zh_name || _execEnemy.en_name || '敌方');
      parts.push(_isEnEx
        ? ('🎯 FINISH OFF: ' + _exName + ' (' + Math.ceil(_execEnemy.hp || 1) + ' HP)')
        : ('🎯 斩杀窗口: 集火 ' + _exName + ' (' + Math.ceil(_execEnemy.hp || 1) + ' HP)'));
    }
    var _isEnH19 = !!(opts && opts.forceEn);
    var _liveEnemies = (Array.isArray(enemies) ? enemies : []).filter(function (e) { return e && !e.dead && !e.isCorpse; });
    var _doomedEnemy = _liveEnemies.find(function (e) {
      if (!Array.isArray(e.dots) || !e.dots.length || (e.hp || 0) <= 0) return false;
      var tick = e.dots.reduce(function (s, d) { return s + ((d && (d.dur || 0) > 0) ? (Number(d.dmg) || 0) : 0); }, 0);
      return tick >= (e.hp || 0);
    });
    if (_doomedEnemy) {
      var _dn = _isEnH19 ? (_doomedEnemy.en_name || _doomedEnemy.zh_name || 'Enemy') : (_doomedEnemy.zh_name || _doomedEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('☠️ DOOMED: ' + _dn + ' dies to DOT (switch target)') : ('☠️ 毒火必死: ' + _dn + '(下回合跳死，可转火)'));
    }
    var _ripEnemy = _liveEnemies.find(function (e) { return e.riposte && (e.riposte.turns || 0) > 0; });
    if (_ripEnemy) {
      var _rn = _isEnH19 ? (_ripEnemy.en_name || _ripEnemy.zh_name || 'Enemy') : (_ripEnemy.zh_name || _ripEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('⚔️ RIPOSTE ACTIVE: ' + _rn + ' will counterattack') : ('⚔️ 反击警戒: ' + _rn + '(攻击将遭反击)'));
    }
    var _stEnemy = _liveEnemies.find(function (e) { return (e.stealth || 0) > 0; });
    if (_stEnemy) {
      var _sn = _isEnH19 ? (_stEnemy.en_name || _stEnemy.zh_name || 'Enemy') : (_stEnemy.zh_name || _stEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('👁️ STEALTHED: ' + _sn + ' (use AoE/destealth)') : ('👁️ 潜行目标: ' + _sn + '(需反隐或群体技)'));
    }
    var _mkEnemy = _liveEnemies.find(function (e) { return (e.marked || 0) > 0; });
    var _hasMarkSkill = actor && Array.isArray(actor.skills) && actor.skills.some(function (sk) {
      return sk && Array.isArray(sk.effects) && sk.effects.some(function (ef) { return ef && ef.type === 'bonusVsMarked'; });
    });
    if (_mkEnemy && _hasMarkSkill) {
      var _mn = _isEnH19 ? (_mkEnemy.en_name || _mkEnemy.zh_name || 'Enemy') : (_mkEnemy.zh_name || _mkEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('🎯 MARKED TARGET: ' + _mn + ' (bonus dmg ready)') : ('🎯 印记破甲: ' + _mn + '(触发印记增伤)'));
    }
    var _triRxEnemy = _liveEnemies.find(function (e) {
      if (!e.elements || typeof e.elements !== 'object') return false;
      return Object.keys(e.elements).filter(function (k) { return (e.elements[k] || 0) > 0; }).length >= 2;
    });
    if (_triRxEnemy) {
      var _tn = _isEnH19 ? (_triRxEnemy.en_name || _triRxEnemy.zh_name || 'Enemy') : (_triRxEnemy.zh_name || _triRxEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('⚡ TRIPLE RX READY: ' + _tn + ' (2 elements primed)') : ('⚡ 三元引爆就绪: ' + _tn + '(已有2层元素，补第3元素触发三元反应)'));
    }
    var _regObj = opts && opts.region;
    var _regGimObj = _regObj && (_regObj.gimmick || _regObj.mechanic);
    if (_regGimObj && _regGimObj.id === 'frostbite' && (opts && typeof opts.torch === 'number' ? opts.torch : 60) < (_regGimObj.lowTorchThreshold || 50)) {
      parts.push(_isEnH19 ? '❄️ FROSTBITE: Low torch (-2 SPD party, raise torch!)' : '❄️ 极寒霜蚀: 低光全队速-2，建议提光破寒');
    }
    var _tgBoss = _liveEnemies.find(function (e) { return e && (e.tier === 'boss' || e.isBoss) && e.bossTelegraph; });
    if (_tgBoss && _tgBoss.bossTelegraph) {
      var _tbn = _isEnH19 ? (_tgBoss.en_name || _tgBoss.zh_name || 'Boss') : (_tgBoss.zh_name || _tgBoss.en_name || 'Boss');
      var _tgn = _tgBoss.bossTelegraph.zh || _tgBoss.bossTelegraph.id || '蓄力';
      parts.push(_isEnH19
        ? ('⚡ TELEGRAPH: ' + _tbn + ' · ' + _tgn + ' (stun/move to expose!)')
        : ('⚡ 蓄力预警: ' + _tbn + ' · ' + _tgn + '（眩晕/位移打断→破绽易伤）'));
    }
    var _p2Boss = _liveEnemies.find(function (e) {
      if (!(e.tier === 'boss' || e.isBoss) || (e.phase || 1) >= 2 || !(e.maxHp > 0)) return false;
      var r = (e.hp || 0) / e.maxHp;
      return r > 0.50 && r <= 0.62;
    });
    if (_p2Boss) {
      var _bn = _isEnH19 ? (_p2Boss.en_name || _p2Boss.zh_name || 'Boss') : (_p2Boss.zh_name || _p2Boss.en_name || 'Boss');
      parts.push(_isEnH19 ? ('🔥 PHASE 2 IMMINENT: ' + _bn + ' (hold stun/move counter)') : ('🔥 Boss二阶段临界: ' + _bn + '(即将蓄力，预留控制/位移反制)'));
    }
    var _curHeroB1 = (actor && !actor.dead) ? actor : null;
    if (_curHeroB1 && global.DDCombat && typeof global.DDCombat.getHeroSignatureBadge === 'function') {
      var _sbB1 = global.DDCombat.getHeroSignatureBadge(_curHeroB1, { heroes: allies, enemies: enemies, torch: (opts && opts.torch) || 60 }, _isEnH19);
      if (_sbB1 && _sbB1.ready) parts.push(_sbB1.icon + ' ' + _sbB1.label);
    }
    if (hint && hint.text) parts.push(hint.text);
    host.textContent = parts.join('  |  ');
    host.style.display = parts.length ? 'flex' : 'none';
    if (host.dataset && riskForecast) host.dataset.riskLevel = riskForecast.riskLevel || 'low';
    return { hint: hint, triage: triage, threat: threat, initiative: initiative, bossPace: bossPace, riskForecast: riskForecast, mounted: true, text: host.textContent };
  }

  function computeReactionChainPreview(actor, skill, target, allies, opts) {
    var isEn = !!(opts && opts.forceEn) || isEnglish();
    var resolveRx = (global.DDReactions && typeof global.DDReactions.resolveOrderedReaction === 'function')
      ? global.DDReactions.resolveOrderedReaction
      : (typeof global.resolveOrderedReaction === 'function' ? global.resolveOrderedReaction : null);
    var ELEM_NORM = { fire: 'burn', burn: 'burn', ice: 'freeze', freeze: 'freeze', thunder: 'shock', shock: 'shock', blight: 'poison', poison: 'poison', sunder: 'bleed', bleed: 'bleed', void: 'curse', curse: 'curse' };
    var normElem = function (e) {
      var k = String(e || '').toLowerCase();
      if (global.DD_ELEMENTS && Object.prototype.hasOwnProperty.call(global.DD_ELEMENTS, k)) return k;
      var mapped = Object.prototype.hasOwnProperty.call(ELEM_NORM, k) ? ELEM_NORM[k] : null;
      if (mapped && (!global.DD_ELEMENTS || Object.prototype.hasOwnProperty.call(global.DD_ELEMENTS, mapped))) return mapped;
      return Object.prototype.hasOwnProperty.call(ELEM_LABELS_ZH, k) ? k : null;
    };
    var empty = {
      willTrigger: false,
      tier: 'none',
      reactionId: null,
      reactionNameZh: '',
      reactionNameEn: '',
      existingElems: [],
      skillElem: null,
      tripleFollowUps: [],
      summaryZh: '',
      summaryEn: '',
      summaryText: ''
    };
    if (!skill || !target || target.dead) return empty;
    var skillElem = skill.elem || skill.element || (Array.isArray(skill.tags) ? skill.tags.find(function (t) { return ELEM_LABELS_ZH && Object.prototype.hasOwnProperty.call(ELEM_LABELS_ZH, t); }) : null);
    skillElem = normElem(skillElem);
    if (!skillElem) return empty;

    var existing = [];
    if (Array.isArray(target.elemStack)) {
      for (var i = 0; i < target.elemStack.length; i++) {
        var e = target.elemStack[i];
        var ek = (typeof e === 'string') ? e : (e && e.elem);
        var nek = normElem(ek);
        if (nek && existing.indexOf(nek) === -1) existing.push(nek);
      }
    } else if (target.elems && typeof target.elems === 'object') {
      var keys = Object.keys(target.elems);
      for (var j = 0; j < keys.length; j++) {
        var nek2 = normElem(keys[j]);
        if (target.elems[keys[j]] > 0 && nek2 && existing.indexOf(nek2) === -1) existing.push(nek2);
      }
    }
    var seq = existing.slice();
    if (seq.indexOf(skillElem) === -1) seq.push(skillElem);

    var resolved = null;
    if (seq.length >= 2 && resolveRx) {
      try { resolved = resolveRx(seq); } catch (_) { resolved = null; }
    }
    var tier = 'prime';
    var rxId = null, rxZh = '', rxEn = '';
    if (resolved) {
      tier = (seq.length >= 3 || resolved.tier === 3 || resolved.isTriple) ? 'triple' : 'dual';
      rxId = resolved.id || resolved.key || null;
      rxZh = String(resolved.zh || resolved.nameZh || resolved.name || rxId || '');
      rxEn = String(resolved.en || resolved.nameEn || resolved.name || rxId || '');
    }

    var followUps = [];
    if (seq.length === 2 && Array.isArray(allies) && resolveRx) {
      for (var a = 0; a < allies.length; a++) {
        var mate = allies[a];
        if (!mate || mate.dead || (actor && mate.uid && actor.uid && mate.uid === actor.uid)) continue;
        var skills = Array.isArray(mate.skills) ? mate.skills : [];
        for (var s = 0; s < skills.length; s++) {
          var sk = skills[s];
          var me = normElem(sk && (sk.elem || sk.element));
          if (!me || seq.indexOf(me) !== -1) continue;
          try {
            var tri = resolveRx(seq.concat([me]));
            if (tri) {
              followUps.push({
                heroName: String(mate.zh_name || mate.name || mate.id || 'Ally'),
                skillName: String(sk.zh_name || sk.name || sk.id || ''),
                elem: me,
                tripleId: tri.id || tri.key || null,
                tripleNameZh: String(tri.zh || tri.nameZh || tri.name || ''),
                tripleNameEn: String(tri.en || tri.nameEn || tri.name || '')
              });
              break;
            }
          } catch (_) {}
        }
      }
    }

    var elemZh = ELEM_LABELS_ZH[skillElem] || skillElem;
    var elemEn = ELEM_LABELS_EN[skillElem] || skillElem;
    var summaryZh = '';
    var summaryEn = '';
    if (tier === 'triple') {
      summaryZh = '🌟 触发三重反应【' + rxZh + '】';
      summaryEn = '🌟 Triggers Triple Reaction [' + rxEn + ']';
    } else if (tier === 'dual') {
      summaryZh = '⚡ 触发双重反应【' + rxZh + '】' + (followUps.length ? (' · 下步可接 ' + followUps[0].heroName + ' 触发三重【' + followUps[0].tripleNameZh + '】') : '');
      summaryEn = '⚡ Triggers Dual Reaction [' + rxEn + ']' + (followUps.length ? (' · Follow-up: ' + followUps[0].heroName + ' -> [' + followUps[0].tripleNameEn + ']') : '');
    } else {
      summaryZh = '🔸 挂载元素【' + elemZh + '】' + (followUps.length ? (' · 下步可接 ' + followUps[0].heroName + ' 触发三重【' + followUps[0].tripleNameZh + '】') : '（等待下个元素触发反应）');
      summaryEn = '🔸 Primes [' + elemEn + ']' + (followUps.length ? (' · Follow-up: ' + followUps[0].heroName + ' -> [' + followUps[0].tripleNameEn + ']') : ' (ready for follow-up reaction)');
    }
    return {
      willTrigger: tier === 'dual' || tier === 'triple',
      tier: tier,
      reactionId: rxId,
      reactionNameZh: rxZh,
      reactionNameEn: rxEn,
      existingElems: existing,
      skillElem: skillElem,
      tripleFollowUps: followUps,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function computeInitiativeOrderPreview(allies, enemies, opts) {
    var isEn = !!(opts && opts.forceEn) || isEnglish();
    var list = [];
    var pushSide = function (arr, side) {
      if (!Array.isArray(arr)) return;
      for (var i = 0; i < arr.length; i++) {
        var u = arr[i];
        if (!u || typeof u !== 'object' || u.dead) continue;
        var rawSpd = (u.stats && u.stats.spd != null) ? u.stats.spd : (u.spd != null ? u.spd : 5);
        var spd = Number.isFinite(Number(rawSpd)) ? Math.max(0, Math.min(99, Number(rawSpd))) : 5;
        list.push({
          uid: String(u.uid || u.id || (side + '_' + i)),
          name: String(u.zh_name || u.name || u.id || 'Unit'),
          side: side,
          spd: spd,
          isTelegraphing: !!(u.telegraph || u.chargingSkill || u.nextTelegraph)
        });
      }
    };
    pushSide(allies, 'ally');
    pushSide(enemies, 'enemy');
    list.sort(function (a, b) { return b.spd - a.spd || (a.side === 'ally' ? -1 : 1); });

    var enemiesBeforeFirstAlly = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].side === 'ally') break;
      enemiesBeforeFirstAlly++;
    }
    var fastInterruptors = [];
    var teleIdx = -1;
    for (var j = 0; j < list.length; j++) {
      if (list[j].side === 'enemy' && list[j].isTelegraphing) { teleIdx = j; break; }
    }
    if (teleIdx > 0) {
      for (var k = 0; k < teleIdx; k++) {
        if (list[k].side === 'ally') fastInterruptors.push(list[k].name);
      }
    }
    var orderZh = list.slice(0, 4).map(function (x) { return (x.side === 'ally' ? '🟢' : '🔴') + x.name + '(' + x.spd + ')'; }).join(' → ');
    var orderEn = list.slice(0, 4).map(function (x) { return (x.side === 'ally' ? '🟢' : '🔴') + x.name + '(' + x.spd + ')'; }).join(' -> ');
    var summaryZh = '⏱️ 行动序预览：' + (orderZh || '无存活单位') + (fastInterruptors.length ? (' · 可抢先打断：' + fastInterruptors[0]) : '');
    var summaryEn = '⏱️ Initiative Order: ' + (orderEn || 'No living units') + (fastInterruptors.length ? (' · Can interrupt first: ' + fastInterruptors[0]) : '');
    return {
      order: list,
      enemiesBeforeFirstAlly: enemiesBeforeFirstAlly,
      fastInterruptors: fastInterruptors,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  var AFFIX_COUNTER_TIPS = {
    resilient: {
      zh: '韧皮（暴伤-40%）：改用持续流血/中毒/元素反应绕开暴击减免',
      en: 'Resilient (-40% crit dmg): Pivot to DoTs or Elemental Reactions'
    },
    plated: {
      zh: '硬化甲壳（每回合2层护壳）：优先破甲/高穿甲技或元素反应破壳',
      en: 'Plated (2 shells/turn): Strip with Sunder, >=35% Armor Pen, or Reactions'
    },
    hex_feedback: {
      zh: '咒印反噬（受反应/连击反噬+4压）：用高单发直伤点杀，避免高频刮痧',
      en: 'Hex Feedback (+4 stress on combo): Burst with heavy single-hit nukes'
    },
    true_sight: {
      zh: '真视猎杀（无视30%闪避且命中高闪+6压）：改用护盾/格挡/减伤替代堆闪避',
      en: 'True Sight (ignores 30% dodge): Use Guard/Block/PROT instead of Dodge'
    }
  };

  function resolveEnemyAffixCounterTooltip(enemy, opts) {
    var isEn = !!(opts && opts.forceEn);
    if (!enemy || typeof enemy !== 'object') {
      return { ok: false, affixes: [], tips: [], weakestRes: null, bossWarning: '', summaryText: '' };
    }
    var rawAff = Array.isArray(enemy.affixes) ? enemy.affixes : [];
    var affixes = [];
    var tips = [];
    for (var i = 0; i < rawAff.length; i++) {
      var aid = typeof rawAff[i] === 'string' ? rawAff[i] : '';
      if (aid && Object.prototype.hasOwnProperty.call(AFFIX_COUNTER_TIPS, aid)) {
        affixes.push(aid);
        tips.push(isEn ? AFFIX_COUNTER_TIPS[aid].en : AFFIX_COUNTER_TIPS[aid].zh);
      }
    }
    var resMap = (enemy.res && typeof enemy.res === 'object') ? enemy.res : {};
    var resKeys = ['bleed', 'blight', 'burn', 'stun', 'move'];
    var resNamesZh = { bleed: '流血', blight: '中毒', burn: '灼烧', stun: '眩晕', move: '位移' };
    var weakestRes = null;
    var minVal = Infinity;
    for (var r = 0; r < resKeys.length; r++) {
      var rk = resKeys[r];
      if (!Object.prototype.hasOwnProperty.call(resMap, rk)) continue;
      var rv = Number(resMap[rk]);
      if (Number.isFinite(rv) && rv < minVal) {
        minVal = rv;
        weakestRes = { key: rk, val: Math.round(rv), labelZh: resNamesZh[rk] || rk };
      }
    }
    var hp = Number.isFinite(Number(enemy.hp)) ? Number(enemy.hp) : 0;
    var maxHp = Number.isFinite(Number(enemy.maxHp)) && Number(enemy.maxHp) > 0 ? Number(enemy.maxHp) : 1;
    var hpPct = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));
    var bossWarning = '';
    if (enemy.tier === 'boss') {
      if (hpPct <= 55 && hpPct > 45) {
        bossWarning = isEn ? '⚠️ Boss near 50% Phase-2 threshold — hold Guard/Heal!' : '⚠️ 首领逼近 50% 二阶段阈值，建议预留护盾/群疗！';
      } else if (hpPct <= 50) {
        bossWarning = isEn ? '🔥 Boss Phase-2 Enraged — prioritize burst & cleanse!' : '🔥 首领已入二阶段狂暴，优先集火斩杀与清异常！';
      }
    }
    var parts = [];
    if (bossWarning) parts.push(bossWarning);
    if (tips.length) parts.push(tips[0]);
    if (weakestRes) {
      parts.push(isEn
        ? ('🎯 Weakest Resist: ' + weakestRes.key + ' (' + weakestRes.val + '%)')
        : ('🎯 最低抗性：' + weakestRes.labelZh + ' (' + weakestRes.val + '%)'));
    }
    return {
      ok: true,
      affixes: affixes,
      tips: tips,
      weakestRes: weakestRes,
      hpPct: hpPct,
      bossWarning: bossWarning,
      summaryText: parts.join(' · ')
    };
  }

  function computeSkillHoverReactionPreview(skill, target, opts) {
    var isEn = !!(opts && opts.forceEn);
    if (!skill || typeof skill !== 'object' || !target || typeof target !== 'object') {
      return { willTrigger: false, reaction: null, incomingElem: null, activeElems: [], badgeText: '', hintText: '' };
    }
    var validElems = { burn: 1, shock: 1, freeze: 1, sunder: 1, poison: 1, bleed: 1, void: 1, curse: 1 };
    var norm = function (k) {
      if (k === 'blight') return 'poison';
      return (typeof k === 'string' && Object.prototype.hasOwnProperty.call(validElems, k)) ? k : null;
    };
    var incomingElem = norm(skill.elem || skill.element);
    if (!incomingElem && Array.isArray(skill.effects)) {
      for (var i = 0; i < skill.effects.length; i++) {
        var ef = skill.effects[i];
        if (!ef || typeof ef !== 'object') continue;
        var cand = norm(ef.elem || ef.element || ef.type);
        if (cand) { incomingElem = cand; break; }
      }
    }
    var activeElems = [];
    if (Array.isArray(target.elemOrder)) {
      for (var j = 0; j < target.elemOrder.length; j++) {
        var ek = norm(target.elemOrder[j]);
        if (ek && activeElems.indexOf(ek) === -1) activeElems.push(ek);
      }
    } else if (target.elements && typeof target.elements === 'object') {
      var ekeys = Object.keys(target.elements);
      for (var m = 0; m < ekeys.length; m++) {
        var ek2 = norm(ekeys[m]);
        if (ek2 && Number(target.elements[ekeys[m]]) > 0 && activeElems.indexOf(ek2) === -1) activeElems.push(ek2);
      }
    }
    if (!incomingElem) {
      return { willTrigger: false, reaction: null, incomingElem: null, activeElems: activeElems, badgeText: '', hintText: '' };
    }
    var seq = activeElems.slice();
    if (seq.indexOf(incomingElem) === -1) seq.push(incomingElem);
    var rx = null;
    if (seq.length >= 2 && typeof global.resolveOrderedReaction === 'function') {
      rx = global.resolveOrderedReaction(seq);
    }
    if (rx && typeof rx === 'object') {
      var tier = (Array.isArray(rx.req) && rx.req.length >= 3) ? 'triple' : 'dual';
      var rName = isEn ? (rx.en || rx.name || rx.id || 'Reaction') : (rx.name || rx.zh || rx.id || '元素反应');
      var badgeText = (tier === 'triple' ? '💥💥 ' : '⚡ ') + rName;
      var _elZhMap = { burn: '灼烧', fire: '灼烧', shock: '感电', thunder: '感电', freeze: '冰冻', ice: '冰冻', sunder: '破甲', bleed: '流血', poison: '中毒', blight: '中毒', void: '虚空', curse: '诅咒' };
      var seqZh = seq.map(function (k) { return _elZhMap[k] || k; });
      var hintText = isEn
        ? ('Triggers ' + (tier === 'triple' ? '3-Elem ' : '2-Elem ') + rName + ' [' + seq.join('→') + ']')
        : ('立即触发' + (tier === 'triple' ? '三元素爆发' : '双元素反应') + '【' + rName + '】(' + seqZh.join('→') + ')');
      return { willTrigger: true, tier: tier, reaction: rx, incomingElem: incomingElem, activeElems: activeElems, badgeText: badgeText, hintText: hintText };
    }
    var _pZhMap = { burn: '灼烧', fire: '灼烧', shock: '感电', thunder: '感电', freeze: '冰冻', ice: '冰冻', sunder: '破甲', bleed: '流血', poison: '中毒', blight: '中毒', void: '虚空', curse: '诅咒' };
    var incZh = _pZhMap[incomingElem] || incomingElem;
    var primeHint = isEn
      ? ('Primes [' + incomingElem + '] aura for next-turn reaction')
      : ('挂上【' + incZh + '】元素印记，下回合可衔接元素反应');
    return { willTrigger: false, tier: 'prime', reaction: null, incomingElem: incomingElem, activeElems: activeElems, badgeText: '✦ ' + (isEn ? incomingElem : incZh), hintText: primeHint };
  }


  function _dimFactor(stacks) {
    var s = Math.max(1, Math.min(8, Math.floor(Number(stacks) || 1)));
    if (s <= 1) return 1.0;
    if (s <= 4) return 1.0 + (s - 1) * 0.5;
    return 2.5 + (s - 4) * 0.25;
  }

  function computeUnitHoTSoTForecast(unit, opts) {
    var isEn = !!(opts && opts.forceEn);
    if (!unit || typeof unit !== 'object') {
      return { ok: false, nextHeal: 0, nextStressHeal: 0, hotTurns: 0, sotTurns: 0, summaryText: '' };
    }
    var hots = Array.isArray(unit.hots) ? unit.hots : [];
    var sots = Array.isArray(unit.sots) ? unit.sots : [];
    var curseSt = (unit.elements && unit.elements.curse > 0) ? Math.max(1, Number((unit.elemStacks && unit.elemStacks.curse) || 1)) : 0;
    var curseMul = curseSt > 0 ? Math.max(0.25, 1 - 0.16 * _dimFactor(curseSt)) : 1;
    var grievMul = (Number(unit.grievous || 0) > 0) ? 0.55 : 1;

    var nextHeal = 0, hotTurns = 0;
    for (var i = 0; i < hots.length; i++) {
      var h = hots[i];
      if (!h || Number(h.dur || 0) <= 0) continue;
      nextHeal += Math.max(1, Math.round((Number(h.baseVal) || 3) * _dimFactor(h.stacks || 1) * grievMul * curseMul));
      hotTurns = Math.max(hotTurns, Math.floor(Number(h.dur) || 0));
    }
    var nextStressHeal = 0, sotTurns = 0;
    for (var j = 0; j < sots.length; j++) {
      var s = sots[j];
      if (!s || Number(s.dur || 0) <= 0) continue;
      nextStressHeal += Math.max(1, Math.round((Number(s.baseVal) || 4) * _dimFactor(s.stacks || 1)));
      sotTurns = Math.max(sotTurns, Math.floor(Number(s.dur) || 0));
    }
    var parts = [];
    if (nextHeal > 0) {
      parts.push(isEn ? ('💚 Regen +' + nextHeal + ' HP/T (' + hotTurns + 'T' + (grievMul < 1 ? ', Grievous -45%' : '') + ')') : ('💚 下回合回血 +' + nextHeal + '（剩' + hotTurns + '回合' + (grievMul < 1 ? '·重伤-45%' : '') + '）'));
    }
    if (nextStressHeal > 0) {
      parts.push(isEn ? ('🕊️ Calm -' + nextStressHeal + ' Stress/T (' + sotTurns + 'T)') : ('🕊️ 下回合减压 -' + nextStressHeal + '（剩' + sotTurns + '回合）'));
    }
    return {
      ok: true,
      nextHeal: nextHeal,
      nextStressHeal: nextStressHeal,
      hotTurns: hotTurns,
      sotTurns: sotTurns,
      grievousReduced: grievMul < 1,
      curseReduced: curseMul < 1,
      summaryText: parts.join(' · ')
    };
  }


  function escHtml(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function renderUnitDetailMechHtml(unit, forceEn) {
    if (!unit || typeof unit !== 'object') return '';
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var isEnemy = unit.side === 'enemy' || unit.tier != null;
    var blocks = [];

    if (!isEnemy) {
      var evoObj = (unit.skillEvolution && typeof unit.skillEvolution === 'object') ? unit.skillEvolution : {};
      var s1Idx = (typeof evoObj.s1Idx === 'number') ? evoObj.s1Idx : -1;
      var s2Idx = (typeof evoObj.s2Idx === 'number') ? evoObj.s2Idx : -1;
      var uCard = (s1Idx >= 0 && global.DDSkillEvolution && typeof global.DDSkillEvolution.getUniqueStage1Card === 'function')
        ? global.DDSkillEvolution.getUniqueStage1Card(unit.id, s1Idx) : null;
      var tShort = (uCard && uCard.tradeoffShort) || '';
      var s2List = (s2Idx >= 0 && global.DDSkillEvolution && typeof global.DDSkillEvolution.getHeroStage2List === 'function')
        ? (global.DDSkillEvolution.getHeroStage2List(unit.id) || []) : [];
      var s2Aw = (s2Idx >= 0 && s2List[s2Idx]) ? s2List[s2Idx] : null;
      var s2Syn = (s2Aw && (s2Aw.synergyHook || s2Aw.desc)) || '';
      if (tShort) {
        blocks.push('<div style="margin-top:4px;font-size:11.5px;color:#fbbf24;">⚠️ <b>' + escHtml(en ? 'Branch Tradeoff' : '流派代价') + '</b>：' + escHtml(tShort) + '</div>');
      }
      if (s2Aw && s2Aw.zh) {
        blocks.push('<div style="margin-top:4px;font-size:11.5px;color:#34d399;">🌟 <b>' + escHtml(en ? 'Stage-2 Awakening' : '二阶觉醒') + '【' + escHtml(s2Aw.zh) + '】</b>' + (s2Syn ? '：' + escHtml(s2Syn) : '') + '</div>');
      }
      var impSum = formatUnitActiveImplicitsSummary(unit, en);
      if (impSum) {
        blocks.push('<div style="margin-top:4px;font-size:11px;color:#fde68a;">👑 <b>' + escHtml(en ? 'Boss Mythic Implicits' : '神话隐含词缀') + '</b>：' + escHtml(impSum) + '</div>');
      }
      var eqMap = (unit.equips && typeof unit.equips === 'object') ? unit.equips : null;
      if (eqMap && global.DDMechUiBridge && typeof global.DDMechUiBridge.renderSetOrRelicMechHtml === 'function') {
        try {
          var setCnt = {};
          var eqVals = Object.keys(eqMap);
          for (var ei = 0; ei < eqVals.length; ei++) {
            var eqItem = eqMap[eqVals[ei]];
            if (eqItem && eqItem.setId) setCnt[eqItem.setId] = (setCnt[eqItem.setId] || 0) + 1;
          }
          var sIds = Object.keys(setCnt);
          for (var si = 0; si < sIds.length; si++) {
            var sid = sIds[si];
            if (setCnt[sid] >= 2) {
              var mHtml = global.DDMechUiBridge.renderSetOrRelicMechHtml(sid, null);
              if (mHtml) blocks.push('<div style="margin-top:4px;font-size:11px;color:#a5f3fc;">' + mHtml + '</div>');
            }
          }
        } catch (_eS) {}
      }
      var clsKey = unit.id ? ('set_cls_' + unit.id) : '';
      var clsSpec = (clsKey && global.DDRelicMechs && global.DDRelicMechs.CLASS_RELIC_MECHS && global.DDRelicMechs.CLASS_RELIC_MECHS[clsKey]) || null;
      if (clsSpec && clsSpec.name && eqMap && Object.keys(eqMap).some(function (k) { return eqMap[k] && eqMap[k].setId === clsKey; })) {
        var relicDesc = clsSpec.descZh || clsSpec.desc || '';
        var relicCost = clsSpec.costZh ? (' · 代价：' + clsSpec.costZh) : '';
        if (relicDesc) {
          blocks.push('<div style="margin-top:4px;font-size:11px;color:#c4b5fd;">🏺 <b>' + escHtml(clsSpec.name) + '</b>：' + escHtml(relicDesc + relicCost) + '</div>');
        } else if (global.DDMechUiBridge && typeof global.DDMechUiBridge.renderSetOrRelicMechHtml === 'function') {
          var rHtml = global.DDMechUiBridge.renderSetOrRelicMechHtml(clsKey, null);
          if (rHtml) blocks.push('<div style="margin-top:4px;font-size:11px;color:#c4b5fd;">' + rHtml + '</div>');
        }
      }
    } else {
      if (global.DDM5CombatFeelPolish && typeof global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml === 'function') {
        var cp = global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml(unit);
        if (cp) blocks.push('<div style="margin-bottom:6px;">' + cp + '</div>');
      }
      var isBossUnit = !!(unit.isBoss || unit.tier === 'boss' || /_b\d+$/.test(String(unit.id || unit.bossId || '')));
      if (isBossUnit && global.DDMechUiBridge && typeof global.DDMechUiBridge.renderBossTelegraphPreviewHtml === 'function') {
        try {
          var btHtml = global.DDMechUiBridge.renderBossTelegraphPreviewHtml(unit, unit.region || unit.regionId || '');
          if (btHtml) blocks.push('<div style="margin-top:4px;">' + btHtml + '</div>');
        } catch (_eB) {}
      }
    }

    if (unit.stance && global.DDBattlefieldPrimitives && typeof global.DDBattlefieldPrimitives.renderUnitStanceBadgeHtml === 'function') {
      var stBadge = global.DDBattlefieldPrimitives.renderUnitStanceBadgeHtml(unit);
      if (stBadge) blocks.push('<div style="margin-top:5px;">' + stBadge + '</div>');
    }

    if (!blocks.length) return '';
    return '<div class="trait-inline-box dd-unit-detail-mech-box" style="margin-bottom:10px;border-color:rgba(250,204,21,0.38);">' + blocks.join('') + '</div>';
  }

  function renderHeroSignatureBadgeHtml(u, combat, isEn) {
    var _ce = global.DDCombat || (typeof window !== 'undefined' && window.DDCombat);
    if (!u || !_ce || typeof _ce.getHeroSignatureBadge !== 'function') return '';
    var b = _ce.getHeroSignatureBadge(u, combat, Boolean(isEn));
    if (!b) return '';
    var safeLbl = String(b.label || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    var safeDesc = String(b.desc || '').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    return '<span class="u-sig-badge sig-' + b.tone + '" data-st-label="' + safeLbl + '" data-st-desc="' + safeDesc + '" title="' + safeDesc + '">' + b.icon + ' ' + safeLbl + '</span>';
  }

  global.DDCombatTooltip = {
    isEnglish: isEnglish,
    ELEM_LABELS_ZH: ELEM_LABELS_ZH,
    ELEM_LABELS_EN: ELEM_LABELS_EN,
    STATUS_GLOSSARY: STATUS_GLOSSARY,
    KEYWORD_GLOSSARY: KEYWORD_GLOSSARY,
    computeSkillFormula: computeSkillFormula,
    renderForSkill: renderForSkill,
    TACTICAL_STATUS_HUD: TACTICAL_STATUS_HUD,
    appendTacticalStatuses: appendTacticalStatuses,
    resolvePillTooltip: resolvePillTooltip,
    resolveSetTooltip: resolveSetTooltip,
    showStatusPopover: showStatusPopover,
    hideStatusPopover: hideStatusPopover,
    TELEGRAPH_COUNTERS: TELEGRAPH_COUNTERS,
    resolveEnemyTelegraphHint: resolveEnemyTelegraphHint,
    syncTelegraphCounterStrip: syncTelegraphCounterStrip,
    resolveSkillReactionPreview: resolveSkillReactionPreview,
    formatEnemyWeaknessSummary: formatEnemyWeaknessSummary,
    recommendBestTargetForSkill: recommendBestTargetForSkill,
    resolveBossImplicitTooltip: resolveBossImplicitTooltip,
    formatAnchorNextTriggerHint: formatAnchorNextTriggerHint,
    formatUnitActiveImplicitsSummary: formatUnitActiveImplicitsSummary,
    formatBossPhaseReadinessSummary: formatBossPhaseReadinessSummary,
    computeSurvivalTriageBanner: computeSurvivalTriageBanner,
    computeTurnTacticalHint: computeTurnTacticalHint,
    syncTurnTacticalStrip: syncTurnTacticalStrip,
    renderHeroSignatureBadgeHtml: renderHeroSignatureBadgeHtml,
    computeEncounterThreatPriority: computeEncounterThreatPriority,
    computeReactionChainPreview: computeReactionChainPreview,
    computeInitiativeOrderPreview: computeInitiativeOrderPreview,
    resolveEnemyAffixCounterTooltip: resolveEnemyAffixCounterTooltip,
    computeSkillHoverReactionPreview: computeSkillHoverReactionPreview,
    computeUnitHoTSoTForecast: computeUnitHoTSoTForecast,
    renderUnitDetailMechHtml: renderUnitDetailMechHtml
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_audio_sfx.js === */
/* Overload Chibi-Dungeon — M06 Procedural WebAudio SFX Engine (Gate 6: Anti-Clip <=0.85, Cooldown >=60ms, Max Voices <=4, iOS Unlock)
 * External zero-line mount for index.html. Zero external audio assets required.
 * - Full combat & town SFX coverage: hit, crit, heal, stress, deaths_door, reaction, dodge,
 *   forge, equip, ui_click, victory, resonance_burst, bounty_complete
 * - Master DynamicsCompressorNode + GainNode capped at <= 0.85 peak (anti-clip under multi-hit AoE)
 * - Per-category cooldown >= 65ms, max concurrent voices <= 4, first-user-gesture AudioContext.resume() unlock
 * - 100% synced with game sfxMuted setting & localStorage persistence
 */
(function (global) {
  'use strict';
  var hasWindow = typeof window !== 'undefined';
  var hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_AUDIO_SFX_LOADED__) return;
  if (hasWindow) window.__DD_AUDIO_SFX_LOADED__ = true;

  var MAX_PEAK_GAIN = 0.82;          // Strictly <= 0.85 anti-clip invariant
  var CATEGORY_COOLDOWN_MS = 65;     // Strictly >= 60ms per-category anti-spam guard (Gate 6)
  var MAX_CONCURRENT_VOICES = 4;     // Strictly <= 4 concurrent voices cap (Gate 6)
  var MUTE_FALLBACK_KEY = 'overload_dd_sfx_muted_v1';
  var VOLUME_STORAGE_KEY = 'overload_dd_sfx_vol_v1';
  var ctx = null;
  var masterBus = null;
  var masterGain = null;
  var cachedVolume = null;
  var lastPlayTs = Object.create(null);
  var activeVoices = 0;
  var gestureUnlocked = false;

  function isMuted() {
    try {
      if (hasDoc) {
        var el = document.getElementById('setSfxMuted');
        if (el && typeof el.checked === 'boolean') return el.checked;
      }
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.settings && typeof parsed.settings.sfxMuted === 'boolean') {
            return parsed.settings.sfxMuted;
          }
        }
        return localStorage.getItem(MUTE_FALLBACK_KEY) === '1';
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  function setMuted(flag) {
    var muted = !!flag;
    try {
      if (global && global.G) {
        if (!global.G.settings || typeof global.G.settings !== 'object') global.G.settings = {};
        global.G.settings.sfxMuted = muted;
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MUTE_FALLBACK_KEY, muted ? '1' : '0');
        var raw = localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && !parsed._integrity) {
            if (!parsed.settings || typeof parsed.settings !== 'object') parsed.settings = {};
            parsed.settings.sfxMuted = muted;
            localStorage.setItem('overload_dd_rpg_save_v1', JSON.stringify(parsed));
          }
        }
      }
    } catch (_) {}
  }

  function getVolume() {
    if (cachedVolume !== null) return cachedVolume;
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(VOLUME_STORAGE_KEY);
        if (raw !== null && raw !== '') {
          var n = Number(raw);
          if (Number.isFinite(n)) {
            cachedVolume = Math.max(0, Math.min(1, n));
            return cachedVolume;
          }
        }
      }
    } catch (_) {}
    cachedVolume = 1;
    return cachedVolume;
  }

  function setVolume(vol) {
    var n = Number(vol);
    if (!Number.isFinite(n)) return getVolume();
    cachedVolume = Math.max(0, Math.min(1, Number(n.toFixed(2))));
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(VOLUME_STORAGE_KEY, String(cachedVolume));
      }
      if (masterGain && ctx && ctx.state !== 'closed') {
        masterGain.gain.setValueAtTime(MAX_PEAK_GAIN * cachedVolume, ctx.currentTime);
      }
    } catch (_) {}
    return cachedVolume;
  }

  function ensureBus() {
    var AC = global && (global.AudioContext || global.webkitAudioContext);
    if (!AC) return null;
    if (ctx && ctx.state === 'closed') {
      ctx = null;
      masterBus = null;
    }
    if (!ctx) {
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor ? ctx.createDynamicsCompressor() : null;
      var gain = ctx.createGain();
      masterGain = gain;
      gain.gain.setValueAtTime(MAX_PEAK_GAIN * getVolume(), ctx.currentTime);
      if (comp) {
        comp.threshold.setValueAtTime(-8, ctx.currentTime);
        comp.knee.setValueAtTime(12, ctx.currentTime);
        comp.ratio.setValueAtTime(12, ctx.currentTime);
        comp.attack.setValueAtTime(0.003, ctx.currentTime);
        comp.release.setValueAtTime(0.12, ctx.currentTime);
        comp.connect(gain);
        gain.connect(ctx.destination);
        masterBus = comp;
      } else {
        gain.connect(ctx.destination);
        masterBus = gain;
      }
    }
    if ((ctx.state === 'suspended' || ctx.state === 'interrupted') && typeof ctx.resume === 'function') {
      try {
        var p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (_) {}
    }
    return masterBus;
  }

  function unlockAudio() {
    gestureUnlocked = true;
    var bus = ensureBus();
    return !!bus;
  }

  function tone(freqStart, freqEnd, dur, type, vol, delay) {
    if (activeVoices >= MAX_CONCURRENT_VOICES) return false;
    var bus = ensureBus();
    if (!bus || !ctx) return false;
    activeVoices += 1;
    var released = false;
    function releaseVoice() {
      if (released) return;
      released = true;
      activeVoices = Math.max(0, activeVoices - 1);
    }
    try {
      var safeDelay = Math.max(0, Number.isFinite(delay) ? delay : 0);
      var safeDur = Math.max(0.025, Number.isFinite(dur) ? dur : 0.08);
      var safeStart = Math.max(40, Number.isFinite(freqStart) ? freqStart : 220);
      var safeEnd = Number.isFinite(freqEnd) ? Math.max(40, freqEnd) : 0;
      var now = ctx.currentTime + safeDelay;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      var safeVol = Math.min(0.42, Math.max(0.01, Number.isFinite(vol) ? vol : 0.16));
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(safeStart, now);
      if (safeEnd && safeEnd !== safeStart) {
        osc.frequency.exponentialRampToValueAtTime(safeEnd, now + safeDur);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(safeVol, now + Math.min(0.01, safeDur * 0.4));
      g.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);
      osc.connect(g);
      g.connect(bus);
      if ('onended' in osc) osc.onended = releaseVoice;
      setTimeout(releaseVoice, Math.ceil((safeDelay + safeDur + 0.06) * 1000));
      osc.start(now);
      osc.stop(now + safeDur + 0.02);
      return true;
    } catch (_) {
      releaseVoice();
      return false;
    }
  }

  var SFX_LIBRARY = {
    hit:             function () { tone(190, 72, 0.11, 'sawtooth', 0.18, 0); tone(110, 52, 0.09, 'triangle', 0.16, 0.01); playImpactNoiseSynth(1.0); },
    crit:            function () { tone(520, 140, 0.18, 'sawtooth', 0.22, 0); tone(880, 440, 0.14, 'square', 0.14, 0.02); tone(95, 42, 0.22, 'triangle', 0.24, 0.03); playImpactNoiseSynth(1.4); },
    heal:            function () { tone(523.25, 659.25, 0.16, 'sine', 0.14, 0); tone(659.25, 783.99, 0.20, 'sine', 0.14, 0.07); },
    stress:          function () { tone(233.08, 220.0, 0.24, 'sawtooth', 0.13, 0); tone(246.94, 210.0, 0.26, 'triangle', 0.12, 0.02); },
    deaths_door:     function () { tone(78, 52, 0.28, 'sine', 0.26, 0); tone(74, 48, 0.30, 'sine', 0.22, 0.22); },
    boss_phase2:     function () { tone(110, 55, 0.34, 'sawtooth', 0.18, 0); tone(82.41, 41.2, 0.38, 'triangle', 0.20, 0.12); },
    reaction:        function () { tone(392, 784, 0.16, 'triangle', 0.18, 0); tone(587.33, 1174.66, 0.18, 'sine', 0.16, 0.05); },
    dodge:           function () { tone(420, 760, 0.09, 'sine', 0.10, 0); },
    forge:           function () { tone(980, 720, 0.18, 'triangle', 0.18, 0); tone(1480, 1120, 0.14, 'sine', 0.12, 0.03); },
    equip:           function () { tone(340, 480, 0.07, 'triangle', 0.11, 0); },
    ui_click:        function () { tone(620, 480, 0.045, 'sine', 0.07, 0); },
    victory:         function () { tone(523.25, 523.25, 0.14, 'triangle', 0.15, 0); tone(659.25, 659.25, 0.14, 'triangle', 0.15, 0.09); tone(783.99, 1046.5, 0.24, 'triangle', 0.17, 0.18); },
    resonance_burst: function () { tone(440, 880, 0.16, 'triangle', 0.18, 0); tone(659.25, 1318.5, 0.18, 'sine', 0.16, 0.04); tone(880, 1760, 0.20, 'sine', 0.14, 0.09); },
    bounty_complete: function () { tone(587.33, 587.33, 0.13, 'triangle', 0.15, 0); tone(783.99, 783.99, 0.14, 'triangle', 0.16, 0.08); tone(1174.66, 1567.98, 0.26, 'sine', 0.17, 0.16); },
    shield_block:    function () { tone(640, 960, 0.10, 'triangle', 0.15, 0); tone(320, 240, 0.12, 'sine', 0.14, 0.02); },
    armor_break:     function () { tone(1280, 260, 0.16, 'sawtooth', 0.20, 0); tone(420, 110, 0.18, 'square', 0.14, 0.03); },
    bleed:           function () { tone(260, 130, 0.14, 'sawtooth', 0.13, 0); },
    blight:          function () { tone(340, 560, 0.10, 'triangle', 0.12, 0); tone(520, 210, 0.14, 'sine', 0.12, 0.06); },
    stun:            function () { tone(920, 660, 0.14, 'sine', 0.14, 0); tone(660, 520, 0.12, 'triangle', 0.11, 0.06); },
    telegraph_warn:  function () { tone(196, 146.83, 0.22, 'sawtooth', 0.15, 0); tone(146.83, 110, 0.24, 'triangle', 0.16, 0.09); },
    virtue_chime:    function () { tone(523.25, 659.25, 0.18, 'sine', 0.16, 0); tone(783.99, 1046.5, 0.24, 'triangle', 0.16, 0.08); },
    affliction_toll: function () { tone(155.56, 116.54, 0.28, 'sawtooth', 0.16, 0); tone(110, 82.41, 0.30, 'triangle', 0.17, 0.10); },
    boss_roar:       function () { tone(130.81, 65.41, 0.32, 'sawtooth', 0.18, 0); tone(98.0, 55.0, 0.34, 'triangle', 0.18, 0.08); },
    rx_triple:       function () { tone(440, 880, 0.14, 'triangle', 0.16, 0); tone(659.25, 1318.5, 0.18, 'sine', 0.17, 0.06); tone(880, 1760, 0.22, 'sine', 0.15, 0.12); },
    virtue:          function () { tone(523.25, 659.25, 0.18, 'sine', 0.16, 0); tone(783.99, 1046.5, 0.24, 'triangle', 0.16, 0.08); },
    deaths_door_save: function () { tone(392.0, 523.25, 0.16, 'triangle', 0.16, 0); tone(659.25, 1046.5, 0.24, 'sine', 0.17, 0.08); },
    relic_drop:      function () { tone(659.25, 880.0, 0.14, 'sine', 0.15, 0); tone(987.77, 1318.5, 0.18, 'triangle', 0.16, 0.07); tone(1318.5, 1760.0, 0.24, 'sine', 0.15, 0.15); },
    camp_rest:       function () { tone(293.66, 329.63, 0.22, 'sine', 0.11, 0); tone(440.0, 392.0, 0.26, 'triangle', 0.10, 0.12); },
    tile_zone_deploy:  function () { tone(165, 220, 0.14, 'triangle', 0.14, 0); tone(330, 495, 0.16, 'sine', 0.12, 0.05); },
    tile_zone_trigger: function () { tone(480, 310, 0.11, 'sawtooth', 0.13, 0); tone(720, 960, 0.12, 'triangle', 0.11, 0.04); },
    bomb_detonate:     function () { tone(140, 38, 0.24, 'sawtooth', 0.22, 0); tone(85, 32, 0.26, 'triangle', 0.20, 0.03); playImpactNoiseSynth(1.35); },
    unit_link_bind:    function () { tone(587.33, 440, 0.12, 'triangle', 0.13, 0); tone(880, 1174.66, 0.16, 'sine', 0.12, 0.05); },
    stance_shift:      function () { tone(310, 620, 0.10, 'sine', 0.12, 0); tone(620, 780, 0.09, 'triangle', 0.10, 0.04); },
    stage2_awaken:     function () { tone(392.0, 523.25, 0.14, 'triangle', 0.16, 0); tone(659.25, 783.99, 0.16, 'sine', 0.16, 0.06); tone(1046.5, 1318.5, 0.26, 'sine', 0.18, 0.12); },
    boss_unique_mech:  function () { tone(98.0, 55.0, 0.30, 'sawtooth', 0.18, 0); tone(220.0, 146.83, 0.24, 'square', 0.12, 0.07); playImpactNoiseSynth(1.1); },
    reaction_thermal:  function () { tone(330, 880, 0.16, 'sawtooth', 0.17, 0); tone(659.25, 1318.5, 0.18, 'triangle', 0.16, 0.04); tone(140, 62, 0.20, 'triangle', 0.18, 0.02); playImpactNoiseSynth(1.15); },
    reaction_arcane:   function () { tone(293.66, 587.33, 0.18, 'sine', 0.16, 0); tone(440.0, 880.0, 0.20, 'triangle', 0.15, 0.05); tone(110.0, 73.42, 0.24, 'sine', 0.18, 0.02); },
    boss_charge_warn:  function () { tone(146.83, 293.66, 0.26, 'sawtooth', 0.20, 0); tone(155.56, 311.13, 0.26, 'square', 0.13, 0.05); tone(73.42, 55.0, 0.32, 'triangle', 0.22, 0.10); },
    lethal_execute:    function () { tone(784.0, 220.0, 0.18, 'sawtooth', 0.22, 0); tone(1046.5, 1567.98, 0.22, 'triangle', 0.16, 0.05); tone(82.41, 41.2, 0.28, 'triangle', 0.24, 0.02); playImpactNoiseSynth(1.5); }
  };

  function resolveAudioCueForLog(msg) {
    var m = msg ? String(msg) : '';
    if (!m) return null;
    if (/蓄力|预告|Telegraph|意图/i.test(m)) return 'telegraph_warn';
    if (/共鸣爆发|元素反应|Resonance|Reaction/i.test(m)) return 'resonance_burst';
    if (/悬赏完成|Bounty Complete/i.test(m)) return 'bounty_complete';
    if (/破甲|易伤|护盾破碎|Armor Break|Vuln/i.test(m)) return 'armor_break';
    if (/流血|Bleed/i.test(m)) return 'bleed';
    if (/瘟疫|中毒|腐蚀|Blight/i.test(m)) return 'blight';
    if (/眩晕|Stun/i.test(m)) return 'stun';
    if (/格挡|护盾|Guard|Shield|Block/i.test(m)) return 'shield_block';
    if (/心智清明|折磨状态已彻底解除|Affliction Cleared/i.test(m)) return 'virtue_chime';
    if (/持续治疗|持续减压|Regen|Calm \(SoT\)/i.test(m)) return 'heal';
    if (/死门生还|抵抗死亡|Death's Door Resist|Resisted Death/i.test(m)) return 'deaths_door_save';
    if (/神话|圣物|Relic|Mythic Drop|Boss Drop/i.test(m)) return 'relic_drop';
    if (/扎营|营火|Campfire|Respite/i.test(m)) return 'camp_rest';
    return null;
  }


  function playImpactNoiseSynth(intensity) {
    try {
      var bus = ensureBus();
      if (!bus || !ctx || isMuted()) return false;
      var now = ctx.currentTime;
      var amp = intensity >= 1.3 ? 1.4 : (intensity || 1.0);
      var dur = amp >= 1.3 ? 0.11 : 0.07;
      var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(amp >= 1.3 ? 1150 : 780, now);
      flt.Q.setValueAtTime(1.1, now);
      var g = ctx.createGain();
      var peak = Math.min(0.28, 0.14 * amp * getVolume());
      g.gain.setValueAtTime(Math.max(0.002, peak), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt); flt.connect(g); g.connect(bus);
      src.start(now); src.stop(now + dur);
      return true;
    } catch (_) {
      return false;
    }
  }

  var SFX_ALIASES = {
    buff: 'virtue_chime',
    telegraph: 'telegraph_warn',
    sig_burst: 'stage2_awaken',
    block: 'shield_block',
    kill: 'crit',
    charge: 'resonance_burst'
  };
  function resolveSfxKey(name) {
    if (typeof name !== 'string' || !name) return '';
    if (Object.prototype.hasOwnProperty.call(SFX_LIBRARY, name)) return name;
    if (SFX_ALIASES[name]) return SFX_ALIASES[name];
    if (name.indexOf('boss_unique_') === 0) return 'boss_unique_mech';
    if (name.indexOf('stage2_') === 0) return 'stage2_awaken';
    if (name.indexOf('zone_') === 0 || name.indexOf('tile_') === 0) return 'tile_zone_trigger';
    if (name.indexOf('stance_') === 0) return 'stance_shift';
    if (name.indexOf('link_') === 0) return 'unit_link_bind';
    if (name.indexOf('bomb_') === 0) return 'bomb_detonate';
    return name;
  }
  function playSfx(name) {
    name = resolveSfxKey(name);
    if (isMuted()) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    var key = (typeof name === 'string') ? name : '';
    if (!key || !Object.prototype.hasOwnProperty.call(SFX_LIBRARY, key)) return false;
    var fn = SFX_LIBRARY[key];
    if (typeof fn !== 'function') return false;
    var nowMs = Date.now();
    // Gate 6: Per-category cooldown throttling (>= 60ms) to prevent stacking buzz
    if (lastPlayTs[name] && (nowMs - lastPlayTs[name]) < CATEGORY_COOLDOWN_MS) return false;
    if (activeVoices >= MAX_CONCURRENT_VOICES) return false;
    lastPlayTs[name] = nowMs;
    try {
      fn();
      return true;
    } catch (_) {
      return false;
    }
  }

  function init() {
    if (global.__ddAudioSfxInit) return;
    global.__ddAudioSfxInit = true;
    if (!hasDoc) return;
    try {
      // Gate 6: First-user-gesture AudioContext.resume() unlock for iOS/Safari
      var unlockOpts = { once: true, capture: true, passive: true };
      var _onGestureUnlock = function () {
        unlockAudio();
        if (global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('audio:unlock', {});
          global.DDEvents.emit('audio:status', { onResult: function (st) { if (global) (global.__ddLiveBusCache = global.__ddLiveBusCache || {}).audioStatus = st; } });
        }
      };
      document.addEventListener('pointerdown', _onGestureUnlock, unlockOpts);
      document.addEventListener('touchstart', _onGestureUnlock, unlockOpts);
      document.addEventListener('keydown', _onGestureUnlock, unlockOpts);
      document.addEventListener('click', _onGestureUnlock, unlockOpts);
      var _pauseBgAudio = function () {
        if (ctx && ctx.state === 'running' && typeof ctx.suspend === 'function') {
          try { ctx.suspend().catch(function () {}); } catch (_) {}
        }
      };
      var _resumeBgAudio = function () {
        if (!document.hidden && !isMuted() && ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted') && typeof ctx.resume === 'function') {
          try { ctx.resume().catch(function () {}); } catch (_) {}
        }
      };
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) _pauseBgAudio(); else _resumeBgAudio();
      });
      if (global && typeof global.addEventListener === 'function') {
        global.addEventListener('blur', _pauseBgAudio);
        global.addEventListener('focus', _resumeBgAudio);
      }

      // Sync mute & volume toggle changes
      document.addEventListener('change', function (ev) {
        if (ev && ev.target && ev.target.id === 'setSfxMuted') {
          setMuted(!!ev.target.checked);
          if (global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('audio:status', { onResult: function (st) { if (global) (global.__ddLiveBusCache = global.__ddLiveBusCache || {}).audioStatus = st; } });
        } else if (ev && ev.target && ev.target.id === 'setSfxVolume') {
          if (global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('audio:set_volume', { volume: Number(ev.target.value) });
        }
      }, true);

      // UI / Town / Forge / Equip tactile SFX
      document.addEventListener('click', function (ev) {
        var t = ev && ev.target && ev.target.closest ? ev.target.closest('button') : null;
        if (!t || t.disabled) return;
        if (t.hasAttribute('data-forge') || /锻造|淬炼|洗练|Forge|Enhance/i.test(t.textContent || '')) {
          playSfx('forge');
        } else if (t.hasAttribute('data-equip') || /穿戴|卸下|Equip/i.test(t.textContent || '')) {
          playSfx('equip');
        } else {
          playSfx('ui_click');
        }
      }, true);

      // Combat event SFX via explicit DDEvents bus (zero MutationObserver)
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('combat:hit', function (ev) { playSfx(ev && ev.isCrit ? 'crit' : 'hit'); });
        global.DDEvents.on('combat:dodge', function () { playSfx('dodge'); });
        global.DDEvents.on('combat:reaction', function (ev) {
          if (ev && ev.tier === 'triple') { playSfx('rx_triple'); return; }
          var reqStr = (ev && Array.isArray(ev.req)) ? ev.req.join(',') : String((ev && ev.name) || '');
          if (/burn|fire|frost|ice|shock|lightning|熔|超载|超导|感电|蒸|冻结/i.test(reqStr)) {
            playSfx('reaction_thermal');
          } else if (/shadow|void|holy|blight|bleed|blood|暗|圣|蚀|毒|血/i.test(reqStr)) {
            playSfx('reaction_arcane');
          } else {
            var _sel = selectCombatAudioCue('reaction_dual', ev);
            playSfx(_sel.cueKey);
          }
        });
        global.DDEvents.on('combat:boss_charge_warn', function () { playSfx('boss_charge_warn'); });
        global.DDEvents.on('combat:lethal_kill', function (ev) { playSfx((ev && ev.isBoss) ? 'lethal_execute' : 'lethal_execute'); });
        global.DDEvents.on('combat:reaction:triple', function (ev) {
          var _sel = selectCombatAudioCue('reaction_triple', ev);
          playSfx(_sel.cueKey);
        });
        global.DDEvents.on('combat:mythic_drop', function (ev) { playSfx(selectCombatAudioCue('mythic_drop', ev).cueKey); });
        global.DDEvents.on('combat:defeat', function () { playSfx(Object.prototype.hasOwnProperty.call(SFX_LIBRARY, 'defeat') ? 'defeat' : 'affliction_toll'); });
        global.DDEvents.on('combat:hot_tick', function (ev) { playSfx(selectCombatAudioCue('hot_tick', ev).cueKey); });
        global.DDEvents.on('combat:sot_tick', function (ev) { playSfx(selectCombatAudioCue('sot_tick', ev).cueKey); });
        global.DDEvents.on('combat:deaths_door_save', function () { playSfx('deaths_door_save'); });
        global.DDEvents.on('combat:heal', function () { playSfx('heal'); });
        global.DDEvents.on('combat:stress', function () { playSfx('stress'); });
        global.DDEvents.on('combat:deaths_door', function () { playSfx('deaths_door'); });
        global.DDEvents.on('combat:boss_phase2', function () { playSfx('boss_phase2'); });
        global.DDEvents.on('combat:support', function (ev) { playSfx(ev && ev.isBuff ? 'shield_block' : 'heal'); });
        global.DDEvents.on('combat:resolve', function (ev) { playSfx(ev && ev.isVirtue ? 'virtue_chime' : 'affliction_toll'); });
        global.DDEvents.on('combat:victory', function () { playSfx('victory'); });
        global.DDEvents.on('combat:boss_telegraph_broken', function () { playSfx(Object.prototype.hasOwnProperty.call(SFX_LIBRARY, 'reaction_triple') ? 'reaction_triple' : 'virtue_chime'); });
        global.DDEvents.on('combat:unit_displaced', function () { playSfx('dodge'); });
        global.DDEvents.on('combat:virtue_rally', function () { playSfx('virtue_chime'); });
        global.DDEvents.on('combat:encounter_surprise', function (ev) { playSfx(ev && ev.ambushed ? 'affliction_toll' : 'virtue_chime'); });
        global.DDEvents.on('log:add', function (ev) {
          var cue = resolveAudioCueForLog(ev && ev.msg);
          if (cue) playSfx(cue);
        });
      }
    } catch (_) {}
  }


  var HERO_SIG_AUDIO_CUES = Object.freeze({
    ds_whale:         { cueKey: 'shield_block',    burstKey: 'heal',            pitchMul: 0.78, label: '蓄潮共鸣' },
    gpt_dragon:       { cueKey: 'crit',            burstKey: 'boss_roar',       pitchMul: 1.12, label: '过热爆燃' },
    claude_flame:     { cueKey: 'virtue',          burstKey: 'rx_triple',       pitchMul: 1.24, label: '圣焰钟鸣' },
    gemini_cat:       { cueKey: 'rx_triple',       burstKey: 'reaction',        pitchMul: 1.32, label: '昼夜星闪' },
    grok_vamp:        { cueKey: 'bleed',           burstKey: 'crit',            pitchMul: 0.92, label: '血杯沸腾' },
    qwen_summon:      { cueKey: 'reaction',        burstKey: 'resonance_burst', pitchMul: 1.18, label: '蜂哨生态' },
    sd_seed:          { cueKey: 'blight',          burstKey: 'armor_break',     pitchMul: 1.08, label: '催化引爆' },
    llama_alpaca:     { cueKey: 'stress',          burstKey: 'virtue_chime',    pitchMul: 0.96, label: '咒契代价' },
    wenxin_antique:   { cueKey: 'forge',           burstKey: 'armor_break',     pitchMul: 1.04, label: '瓷裂三态' },
    minimax_conch:    { cueKey: 'camp_rest',       burstKey: 'heal',            pitchMul: 1.14, label: '双拍变奏' },
    kimi_moon:        { cueKey: 'bounty_complete', burstKey: 'crit',            pitchMul: 1.22, label: '赏金锁定' },
    glm_fox:          { cueKey: 'dodge',           burstKey: 'relic_drop',      pitchMul: 1.16, label: '九尾狐火' },
    mistral_baguette: { cueKey: 'equip',           burstKey: 'crit',            pitchMul: 1.26, label: '剑舞连拍' },
    longcat_hunter:   { cueKey: 'stun',            burstKey: 'armor_break',     pitchMul: 0.86, label: '巨兽猎印' },
    mimo_jester:      { cueKey: 'virtue',          burstKey: 'resonance_burst', pitchMul: 1.28, label: '谢幕安可' }
  });

  var SIG_BURST_KINDS = Object.freeze({ burst: 1, discharge: 1, detonate: 1, snipe: 1, steal: 1, execute: 1, pierce: 1, finale: 1, peak: 1, infuse: 1, release: 1, crescendo: 1, ignite: 1, save: 1 });

  function selectHeroSignatureAudioCue(heroId, kind) {
    var entry = (typeof heroId === 'string' && Object.prototype.hasOwnProperty.call(HERO_SIG_AUDIO_CUES, heroId))
      ? HERO_SIG_AUDIO_CUES[heroId] : null;
    if (!entry) return { heroId: String(heroId || ''), cueKey: 'buff', pitchMul: 1.0, ok: false };
    var want = (typeof kind === 'string' && Object.prototype.hasOwnProperty.call(SIG_BURST_KINDS, kind)) ? entry.burstKey : entry.cueKey;
    var chosen = Object.prototype.hasOwnProperty.call(SFX_LIBRARY, want) ? want : 'buff';
    return { heroId: heroId, cueKey: chosen, pitchMul: entry.pitchMul, label: entry.label, ok: true };
  }

  var COMBAT_EVENT_CUE_MAP = {
    boss_phase2: ['boss_phase2', 'boss_roar', 'crit', 'hit'],
    deaths_door_save: ['deaths_door_save', 'virtue', 'heal', 'buff'],
    reaction_triple: ['rx_triple', 'reaction_triple', 'reaction', 'crit'],
    reaction_dual: ['rx_dual', 'reaction_dual', 'reaction', 'hit'],
    crit_kill: ['crit', 'kill', 'hit'],
    virtue: ['virtue_chime', 'virtue', 'buff', 'heal'],
    affliction: ['affliction_toll', 'affliction', 'stress', 'debuff'],
    mythic_drop: ['mythic_drop', 'loot_epic', 'loot', 'victory'],
    hot_tick: ['hot_tick', 'heal', 'buff'],
    sot_tick: ['sot_tick', 'stress_heal', 'heal'],
    guard_block: ['shield_block', 'guard', 'block', 'shield', 'buff']
  };

  function selectCombatAudioCue(eventType, ctx) {
    var ev = (typeof eventType === 'string' && Object.prototype.hasOwnProperty.call(COMBAT_EVENT_CUE_MAP, eventType))
      ? eventType : '';
    var cands = ev ? COMBAT_EVENT_CUE_MAP[ev] : ['hit'];
    var chosen = null;
    for (var i = 0; i < cands.length; i++) {
      if (Object.prototype.hasOwnProperty.call(SFX_LIBRARY, cands[i])) {
        chosen = cands[i];
        break;
      }
    }
    if (!chosen) {
      var allKeys = Object.keys(SFX_LIBRARY);
      chosen = allKeys.length ? allKeys[0] : 'hit';
    }
    var intensity = (ctx && ctx.isBoss) ? 1.0 : ((ctx && ctx.isCrit) ? 0.92 : 0.8);
    return { eventType: ev || 'generic', cueKey: chosen, gainScale: Math.min(1.0, Math.max(0.2, intensity)) };
  }

  var api = {
    MAX_PEAK_GAIN: MAX_PEAK_GAIN,
    CATEGORY_COOLDOWN_MS: CATEGORY_COOLDOWN_MS,
    MAX_CONCURRENT_VOICES: MAX_CONCURRENT_VOICES,
    SFX_KEYS: Object.keys(SFX_LIBRARY),
    playSfx: playSfx,
    resolveSfxKey: resolveSfxKey,
    play: playSfx,
    resolveAudioCueForLog: resolveAudioCueForLog,
    isMuted: isMuted,
    setMuted: setMuted,
    getVolume: getVolume,
    setVolume: setVolume,
    unlockAudio: unlockAudio,
    isGestureUnlocked: function () { return gestureUnlocked; },
    getActiveVoices: function () { return activeVoices; },
    getAudioDiagnostics: function () {
      return {
        muted: isMuted(),
        volume: getVolume(),
        cueCount: Object.keys(SFX_LIBRARY).length,
        activeVoices: activeVoices,
        maxVoices: MAX_CONCURRENT_VOICES,
        peakGainCap: MAX_PEAK_GAIN,
        cooldownMs: CATEGORY_COOLDOWN_MS,
        gestureUnlocked: gestureUnlocked
      };
    },
    selectCombatAudioCue: selectCombatAudioCue,
    HERO_SIG_AUDIO_CUES: HERO_SIG_AUDIO_CUES,
    selectHeroSignatureAudioCue: selectHeroSignatureAudioCue
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) { global.DDAudioSfx = api; global.DDAudioSFX = api; }
  if (global && global.DDEvents && typeof global.DDEvents.on === 'function') {
    global.DDEvents.on('audio:set_volume', function (ev) {
      try { api.setVolume(ev && ev.volume); } catch (_e) {}
    });
    global.DDEvents.on('audio:unlock', function () {
      try {
        if (!api.isGestureUnlocked()) api.unlockAudio();
      } catch (_e) {}
    });
    global.DDEvents.on('combat:sig_mechanic', function (ev) {
      try {
        if (!ev || !ev.heroId) return;
        var cue = selectHeroSignatureAudioCue(ev.heroId, ev.kind);
        if (cue && cue.ok) playSfx(cue.cueKey, { gainScale: (ev.kind && Object.prototype.hasOwnProperty.call(SIG_BURST_KINDS, ev.kind)) ? 0.92 : 0.72 });
      } catch (_e) {}
    });
    global.DDEvents.on('audio:status', function (ev) {
      try {
        var statusObj = { unlocked: api.isGestureUnlocked(), voices: api.getActiveVoices() };
        if (ev && typeof ev.onResult === 'function') ev.onResult(statusObj);
      } catch (err) {
        if (typeof console !== 'undefined' && console && console.error) console.error('[DDAudioSfx] audio:status failed:', err);
      }
    });
  }

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_dd_rig_engine.js === */
/* Overload Chibi-Dungeon — Authentic Darkest Dungeon Key-Pose Swap & Spotlight Clash Engine
 * External zero-line mount for index.html (0 net lines added, 0 backdrop-filter, dd_chibi_svg.js <= 200).
 * - 15/15 Heroes: dedicated hand-inked transparent WebP clash key-pose + hurt/guard/support/resolve frame swap
 * - 500/500 Monsters: 7 region Champion Boss key-poses + 4 monster archetype attack/hurt/telegraph frame swaps
 * - Stage-scoped Spotlight Clash backdrop + 1x/2x/4x speed-synchronized timers & anti-freeze watchdogs
 */
(function (global) {
  'use strict';
  var hasWindow = typeof window !== 'undefined';
  var hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_RIG_ENGINE_LOADED__) return;
  if (hasWindow) window.__DD_RIG_ENGINE_LOADED__ = true;
  var _hasOwn = Object.prototype.hasOwnProperty;
  function _own(map, k) { return (map && typeof k === 'string' && _hasOwn.call(map, k)) ? map[k] : null; }

  var RIG_ASSETS = Object.freeze({
    iron_crown:                   '../assets/dd_heroes/rig_parts/dd_fx_iron_crown.webp',
    virtue_halo:                  '../assets/dd_heroes/rig_parts/dd_fx_virtue_halo.webp',
    comic_slash:                  '../assets/dd_heroes/rig_parts/dd_fx_comic_slash.webp',
    comic_spell_burst:            '../assets/dd_heroes/rig_parts/dd_fx_comic_spell_burst.webp',
    comic_boss_smash:             '../assets/dd_heroes/rig_parts/dd_fx_comic_boss_smash.webp',
    comic_heal_aura:              '../assets/dd_heroes/rig_parts/dd_fx_comic_heal_aura.webp',
    boss_colossus_slam:           '../assets/dd_monsters/rig_parts/pose_boss_colossus_slam.webp',
    // All 15/15 Hero bespoke clash key-poses + 3 archetype fallbacks + 1 hurt guard
    pose_gpt_dragon_attack:       '../assets/dd_heroes/rig_parts/pose_gpt_dragon_attack.webp',
    pose_ds_whale_cast:           '../assets/dd_heroes/rig_parts/pose_ds_whale_cast.webp',
    pose_glm_fox_cast:            '../assets/dd_heroes/rig_parts/pose_glm_fox_cast.webp',
    pose_minimax_conch_cast:      '../assets/dd_heroes/rig_parts/pose_minimax_conch_cast.webp',
    pose_claude_flame_clash:      '../assets/dd_heroes/rig_parts/pose_claude_flame_clash.webp',
    pose_gemini_cat_clash:        '../assets/dd_heroes/rig_parts/pose_gemini_cat_clash.webp',
    pose_qwen_summon_clash:       '../assets/dd_heroes/rig_parts/pose_qwen_summon_clash.webp',
    pose_grok_vamp_clash:         '../assets/dd_heroes/rig_parts/pose_grok_vamp_clash.webp',
    pose_longcat_hunter_clash:    '../assets/dd_heroes/rig_parts/pose_longcat_hunter_clash.webp',
    pose_mistral_baguette_clash:  '../assets/dd_heroes/rig_parts/pose_mistral_baguette_clash.webp',
    pose_wenxin_antique_clash:    '../assets/dd_heroes/rig_parts/pose_wenxin_antique_clash.webp',
    pose_llama_alpaca_clash:      '../assets/dd_heroes/rig_parts/pose_llama_alpaca_clash.webp',
    pose_sd_seed_clash:           '../assets/dd_heroes/rig_parts/pose_sd_seed_clash.webp',
    pose_kimi_moon_clash:         '../assets/dd_heroes/rig_parts/pose_kimi_moon_clash.webp',
    pose_mimo_jester_clash:       '../assets/dd_heroes/rig_parts/pose_mimo_jester_clash.webp',
    // Phase M1-1: Starter-4 2-frame Darkest Dungeon side-profile march sprites
    pose_gpt_dragon_walk_a:       '../assets/dd_heroes/rig_parts/pose_gpt_dragon_walk_a.webp',
    pose_gpt_dragon_walk_b:       '../assets/dd_heroes/rig_parts/pose_gpt_dragon_walk_b.webp',
    pose_mistral_baguette_walk_a: '../assets/dd_heroes/rig_parts/pose_mistral_baguette_walk_a.webp',
    pose_mistral_baguette_walk_b: '../assets/dd_heroes/rig_parts/pose_mistral_baguette_walk_b.webp',
    pose_sd_seed_walk_a:          '../assets/dd_heroes/rig_parts/pose_sd_seed_walk_a.webp',
    pose_sd_seed_walk_b:          '../assets/dd_heroes/rig_parts/pose_sd_seed_walk_b.webp',
    pose_minimax_conch_walk_a:    '../assets/dd_heroes/rig_parts/pose_minimax_conch_walk_a.webp',
    pose_minimax_conch_walk_b:    '../assets/dd_heroes/rig_parts/pose_minimax_conch_walk_b.webp',
    // Phase M1-2: 4 additional heroes 2-frame Darkest Dungeon side-profile march sprites
    pose_claude_flame_walk_a:     '../assets/dd_heroes/rig_parts/pose_claude_flame_walk_a.webp',
    pose_claude_flame_walk_b:     '../assets/dd_heroes/rig_parts/pose_claude_flame_walk_b.webp',
    pose_gemini_cat_walk_a:       '../assets/dd_heroes/rig_parts/pose_gemini_cat_walk_a.webp',
    pose_gemini_cat_walk_b:       '../assets/dd_heroes/rig_parts/pose_gemini_cat_walk_b.webp',
    pose_ds_whale_walk_a:         '../assets/dd_heroes/rig_parts/pose_ds_whale_walk_a.webp',
    pose_ds_whale_walk_b:         '../assets/dd_heroes/rig_parts/pose_ds_whale_walk_b.webp',
    pose_glm_fox_walk_a:          '../assets/dd_heroes/rig_parts/pose_glm_fox_walk_a.webp',
    pose_glm_fox_walk_b:          '../assets/dd_heroes/rig_parts/pose_glm_fox_walk_b.webp',
    // Phase M1-3: 4 additional heroes 2-frame Darkest Dungeon side-profile march sprites (12/15)
    pose_qwen_summon_walk_a:      '../assets/dd_heroes/rig_parts/pose_qwen_summon_walk_a.webp',
    pose_qwen_summon_walk_b:      '../assets/dd_heroes/rig_parts/pose_qwen_summon_walk_b.webp',
    pose_grok_vamp_walk_a:        '../assets/dd_heroes/rig_parts/pose_grok_vamp_walk_a.webp',
    pose_grok_vamp_walk_b:        '../assets/dd_heroes/rig_parts/pose_grok_vamp_walk_b.webp',
    pose_longcat_hunter_walk_a:   '../assets/dd_heroes/rig_parts/pose_longcat_hunter_walk_a.webp',
    pose_longcat_hunter_walk_b:   '../assets/dd_heroes/rig_parts/pose_longcat_hunter_walk_b.webp',
    pose_wenxin_antique_walk_a:   '../assets/dd_heroes/rig_parts/pose_wenxin_antique_walk_a.webp',
    pose_wenxin_antique_walk_b:   '../assets/dd_heroes/rig_parts/pose_wenxin_antique_walk_b.webp',
    pose_llama_alpaca_walk_a:     '../assets/dd_heroes/rig_parts/pose_llama_alpaca_walk_a.webp',
    pose_llama_alpaca_walk_b:     '../assets/dd_heroes/rig_parts/pose_llama_alpaca_walk_b.webp',
    pose_kimi_moon_walk_a:        '../assets/dd_heroes/rig_parts/pose_kimi_moon_walk_a.webp',
    pose_kimi_moon_walk_b:        '../assets/dd_heroes/rig_parts/pose_kimi_moon_walk_b.webp',
    pose_mimo_jester_walk_a:      '../assets/dd_heroes/rig_parts/pose_mimo_jester_walk_a.webp',
    pose_mimo_jester_walk_b:      '../assets/dd_heroes/rig_parts/pose_mimo_jester_walk_b.webp',
    pose_gpt_dragon_hurt:         '../assets/dd_heroes/rig_parts/pose_gpt_dragon_hurt.webp',
    pose_mistral_baguette_hurt:   '../assets/dd_heroes/rig_parts/pose_mistral_baguette_hurt.webp',
    pose_sd_seed_hurt:            '../assets/dd_heroes/rig_parts/pose_sd_seed_hurt.webp',
    pose_minimax_conch_hurt:      '../assets/dd_heroes/rig_parts/pose_minimax_conch_hurt.webp',
    pose_claude_flame_hurt:       '../assets/dd_heroes/rig_parts/pose_claude_flame_hurt.webp',
    pose_gemini_cat_hurt:         '../assets/dd_heroes/rig_parts/pose_gemini_cat_hurt.webp',
    pose_ds_whale_hurt:           '../assets/dd_heroes/rig_parts/pose_ds_whale_hurt.webp',
    pose_glm_fox_hurt:            '../assets/dd_heroes/rig_parts/pose_glm_fox_hurt.webp',
    pose_qwen_summon_hurt:        '../assets/dd_heroes/rig_parts/pose_qwen_summon_hurt.webp',
    pose_grok_vamp_hurt:          '../assets/dd_heroes/rig_parts/pose_grok_vamp_hurt.webp',
    pose_longcat_hunter_hurt:     '../assets/dd_heroes/rig_parts/pose_longcat_hunter_hurt.webp',
    pose_wenxin_antique_hurt:     '../assets/dd_heroes/rig_parts/pose_wenxin_antique_hurt.webp',
    pose_llama_alpaca_hurt:       '../assets/dd_heroes/rig_parts/pose_llama_alpaca_hurt.webp',
    pose_kimi_moon_hurt:          '../assets/dd_heroes/rig_parts/pose_kimi_moon_hurt.webp',
    pose_mimo_jester_hurt:        '../assets/dd_heroes/rig_parts/pose_mimo_jester_hurt.webp',
    pose_gpt_dragon_charge:       '../assets/dd_heroes/rig_parts/pose_gpt_dragon_charge.webp',
    pose_claude_flame_charge:     '../assets/dd_heroes/rig_parts/pose_claude_flame_charge.webp',
    pose_gemini_cat_charge:       '../assets/dd_heroes/rig_parts/pose_gemini_cat_charge.webp',
    pose_kimi_moon_charge:        '../assets/dd_heroes/rig_parts/pose_kimi_moon_charge.webp',
    pose_minimax_conch_charge:    '../assets/dd_heroes/rig_parts/pose_minimax_conch_charge.webp',
    pose_mistral_baguette_charge: '../assets/dd_heroes/rig_parts/pose_mistral_baguette_charge.webp',
    pose_sd_seed_charge:          '../assets/dd_heroes/rig_parts/pose_sd_seed_charge.webp',
    pose_ds_whale_charge:         '../assets/dd_heroes/rig_parts/pose_ds_whale_charge.webp',
    pose_qwen_summon_charge:         '../assets/dd_heroes/rig_parts/pose_qwen_summon_charge.webp',
    pose_grok_vamp_charge:         '../assets/dd_heroes/rig_parts/pose_grok_vamp_charge.webp',
    pose_glm_fox_charge:         '../assets/dd_heroes/rig_parts/pose_glm_fox_charge.webp',
    pose_wenxin_antique_charge:         '../assets/dd_heroes/rig_parts/pose_wenxin_antique_charge.webp',
    pose_llama_alpaca_charge:         '../assets/dd_heroes/rig_parts/pose_llama_alpaca_charge.webp',
    pose_mimo_jester_charge:         '../assets/dd_heroes/rig_parts/pose_mimo_jester_charge.webp',
    pose_longcat_hunter_charge:         '../assets/dd_heroes/rig_parts/pose_longcat_hunter_charge.webp',
    pose_melee_knight_attack:     '../assets/dd_heroes/rig_parts/pose_melee_knight_attack.webp',
    pose_caster_robe_cast:        '../assets/dd_heroes/rig_parts/pose_caster_robe_cast.webp',
    pose_agile_striker_attack:    '../assets/dd_heroes/rig_parts/pose_agile_striker_attack.webp',
    pose_hero_hurt_guard:         '../assets/dd_heroes/rig_parts/pose_hero_hurt_guard.webp',
    pose_caster_hurt_brace:       '../assets/dd_heroes/rig_parts/pose_caster_hurt_brace.webp',
    pose_striker_hurt_evade:      '../assets/dd_heroes/rig_parts/pose_striker_hurt_evade.webp',
    pose_hero_dodge_evade:        '../assets/dd_heroes/rig_parts/pose_hero_dodge_evade.webp',
    pose_hero_deaths_door_kneel:  '../assets/dd_heroes/rig_parts/pose_hero_deaths_door_kneel.webp',
    pose_hero_afflicted_panic:    '../assets/dd_heroes/rig_parts/pose_hero_afflicted_panic.webp',
    pose_hero_virtue_rally:       '../assets/dd_heroes/rig_parts/pose_hero_virtue_rally.webp',
    pose_hero_cast_heal:          '../assets/dd_heroes/rig_parts/pose_hero_cast_heal.webp',
    pose_hero_rally_buff:         '../assets/dd_heroes/rig_parts/pose_hero_rally_buff.webp',
    // Standard monster archetype key-poses (W4-1: 400/400 standard mobs)
    pose_mob_humanoid_attack:     '../assets/dd_monsters/rig_parts/pose_mob_humanoid_attack.webp',
    pose_mob_beast_pounce:        '../assets/dd_monsters/rig_parts/pose_mob_beast_pounce.webp',
    pose_mob_eldritch_cast:       '../assets/dd_monsters/rig_parts/pose_mob_eldritch_cast.webp',
    pose_mob_hurt_stagger:        '../assets/dd_monsters/rig_parts/pose_mob_hurt_stagger.webp',
    pose_mob_beast_hurt:          '../assets/dd_monsters/rig_parts/pose_mob_beast_hurt.webp',
    pose_mob_eldritch_hurt:       '../assets/dd_monsters/rig_parts/pose_mob_eldritch_hurt.webp',
    pose_boss_colossus_hurt:      '../assets/dd_monsters/rig_parts/pose_boss_colossus_hurt.webp',
    pose_mob_telegraph_charge:    '../assets/dd_monsters/rig_parts/pose_mob_telegraph_charge.webp',
    // 7-Region Champion Boss bespoke key-poses (Phase 3: 100/100 Bosses)
    pose_boss_rlyeh_abyss:        '../assets/dd_monsters/rig_parts/pose_boss_rlyeh_abyss.webp',
    pose_boss_northern_frost:     '../assets/dd_monsters/rig_parts/pose_boss_northern_frost.webp',
    pose_boss_mediterranean_hades:'../assets/dd_monsters/rig_parts/pose_boss_mediterranean_hades.webp',
    pose_boss_ancient_cradle:     '../assets/dd_monsters/rig_parts/pose_boss_ancient_cradle.webp',
    pose_boss_celtic_mists:       '../assets/dd_monsters/rig_parts/pose_boss_celtic_mists.webp',
    pose_boss_yomi_hyakki:        '../assets/dd_monsters/rig_parts/pose_boss_yomi_hyakki.webp',
    pose_boss_mesoamerica_eclipse:'../assets/dd_monsters/rig_parts/pose_boss_mesoamerica_eclipse.webp'
  });

  var HERO_ARCHETYPES = Object.freeze({
    melee_knight: {
      id: 'melee_knight',
      zh: '重装近战关键帧',
      en: 'Heavy Melee Knight Key-Pose',
      clashZoom: 1.24,
      holdMs: 520,
      defaultPoses: {
        attack: RIG_ASSETS.pose_melee_knight_attack,
        cast:   RIG_ASSETS.pose_melee_knight_attack,
        hurt:   null
      }
    },
    caster_robe: {
      id: 'caster_robe',
      zh: '法袍施法关键帧',
      en: 'Occult Caster Robe Key-Pose',
      clashZoom: 1.22,
      holdMs: 540,
      defaultPoses: {
        attack: RIG_ASSETS.pose_caster_robe_cast,
        cast:   RIG_ASSETS.pose_caster_robe_cast,
        hurt:   null
      }
    },
    agile_striker: {
      id: 'agile_striker',
      zh: '灵巧突袭关键帧',
      en: 'Agile Striker Key-Pose',
      clashZoom: 1.25,
      holdMs: 480,
      defaultPoses: {
        attack: RIG_ASSETS.pose_agile_striker_attack,
        cast:   RIG_ASSETS.pose_agile_striker_attack,
        hurt:   null
      }
    },
    bespoke_special: {
      id: 'bespoke_special',
      zh: '特异体型专属关键帧',
      en: 'Bespoke Special Key-Pose',
      clashZoom: 1.26,
      holdMs: 560,
      defaultPoses: {
        attack: RIG_ASSETS.pose_gpt_dragon_attack,
        cast:   RIG_ASSETS.pose_ds_whale_cast,
        hurt:   null
      }
    }
  });

  // Explicit 15/15 Hero Rig Mapping (15/15 100% Bespoke Hand-Inked Clash Key-Poses + Hurt Guard)
  var HERO_RIG_MAP = Object.freeze({
    gpt_dragon:       { archetype: 'bespoke_special', bespoke: 'winged_dragon_tail',   weaponStyle: 'greatsword',      keyPoses: { attack: RIG_ASSETS.pose_gpt_dragon_attack,      cast: RIG_ASSETS.pose_gpt_dragon_attack,      hurt: RIG_ASSETS.pose_gpt_dragon_hurt } },
    ds_whale:         { archetype: 'bespoke_special', bespoke: 'heavy_whale_tail',     weaponStyle: 'anchor_staff',    keyPoses: { attack: RIG_ASSETS.pose_ds_whale_cast,          cast: RIG_ASSETS.pose_ds_whale_cast,          hurt: RIG_ASSETS.pose_ds_whale_hurt } },
    glm_fox:          { archetype: 'bespoke_special', bespoke: 'multi_tail_lantern',   weaponStyle: 'foxfire_lantern', keyPoses: { attack: RIG_ASSETS.pose_glm_fox_cast,           cast: RIG_ASSETS.pose_glm_fox_cast,           hurt: RIG_ASSETS.pose_glm_fox_hurt } },
    minimax_conch:    { archetype: 'bespoke_special', bespoke: 'giant_conch_halo',     weaponStyle: 'spiral_conch',    keyPoses: { attack: RIG_ASSETS.pose_minimax_conch_cast,     cast: RIG_ASSETS.pose_minimax_conch_cast,     hurt: RIG_ASSETS.pose_minimax_conch_hurt } },
    claude_flame:     { archetype: 'caster_robe',     bespoke: 'solar_flame_scholar',  weaponStyle: 'solar_staff',     keyPoses: { attack: RIG_ASSETS.pose_claude_flame_clash,     cast: RIG_ASSETS.pose_claude_flame_clash,     hurt: RIG_ASSETS.pose_claude_flame_hurt } },
    gemini_cat:       { archetype: 'agile_striker',   bespoke: 'twin_star_cat_blade',  weaponStyle: 'twin_daggers',    keyPoses: { attack: RIG_ASSETS.pose_gemini_cat_clash,       cast: RIG_ASSETS.pose_gemini_cat_clash,       hurt: RIG_ASSETS.pose_gemini_cat_hurt } },
    qwen_summon:      { archetype: 'caster_robe',     bespoke: 'astral_wolf_summon',   weaponStyle: 'astral_grimoire', keyPoses: { attack: RIG_ASSETS.pose_qwen_summon_clash,      cast: RIG_ASSETS.pose_qwen_summon_clash,      hurt: RIG_ASSETS.pose_qwen_summon_hurt } },
    grok_vamp:        { archetype: 'agile_striker',   bespoke: 'crimson_vamp_claws',   weaponStyle: 'crimson_claws',   keyPoses: { attack: RIG_ASSETS.pose_grok_vamp_clash,        cast: RIG_ASSETS.pose_grok_vamp_clash,        hurt: RIG_ASSETS.pose_grok_vamp_hurt } },
    longcat_hunter:   { archetype: 'melee_knight',    bespoke: 'tabby_greataxe_cleave',weaponStyle: 'great_axe',       keyPoses: { attack: RIG_ASSETS.pose_longcat_hunter_clash,   cast: RIG_ASSETS.pose_longcat_hunter_clash,   hurt: RIG_ASSETS.pose_longcat_hunter_hurt } },
    mistral_baguette: { archetype: 'melee_knight',    bespoke: 'gilded_rapier_lunge',  weaponStyle: 'rapier_blade',    keyPoses: { attack: RIG_ASSETS.pose_mistral_baguette_clash, cast: RIG_ASSETS.pose_mistral_baguette_clash, hurt: RIG_ASSETS.pose_mistral_baguette_hurt } },
    wenxin_antique:   { archetype: 'melee_knight',    bespoke: 'bronze_censer_swing',  weaponStyle: 'censer_relic',    keyPoses: { attack: RIG_ASSETS.pose_wenxin_antique_clash,   cast: RIG_ASSETS.pose_wenxin_antique_clash,   hurt: RIG_ASSETS.pose_wenxin_antique_hurt } },
    llama_alpaca:     { archetype: 'caster_robe',     bespoke: 'runic_chime_alpaca',   weaponStyle: 'runic_chime',     keyPoses: { attack: RIG_ASSETS.pose_llama_alpaca_clash,     cast: RIG_ASSETS.pose_llama_alpaca_clash,     hurt: RIG_ASSETS.pose_llama_alpaca_hurt } },
    sd_seed:          { archetype: 'caster_robe',     bespoke: 'spore_orb_alchemist',  weaponStyle: 'spore_orb',       keyPoses: { attack: RIG_ASSETS.pose_sd_seed_clash,          cast: RIG_ASSETS.pose_sd_seed_clash,          hurt: RIG_ASSETS.pose_sd_seed_hurt } },
    kimi_moon:        { archetype: 'agile_striker',   bespoke: 'lunar_rifle_marksman', weaponStyle: 'lunar_rifle',     keyPoses: { attack: RIG_ASSETS.pose_kimi_moon_clash,        cast: RIG_ASSETS.pose_kimi_moon_clash,        hurt: RIG_ASSETS.pose_kimi_moon_hurt } },
    mimo_jester:      { archetype: 'agile_striker',   bespoke: 'harlequin_dirk_finale',weaponStyle: 'jester_dirk',     keyPoses: { attack: RIG_ASSETS.pose_mimo_jester_clash,      cast: RIG_ASSETS.pose_mimo_jester_clash,      hurt: RIG_ASSETS.pose_mimo_jester_hurt } }
  });

  // M4_R55: 6 Base Motion Skeletons + 15 Strictly Unique Hero Nuance 5-Tuples
  var HERO_MOTION_PROFILES = Object.freeze({
    heavy_cleave:    { id: 'heavy_cleave',    keyframe: 'ddMotionHeavyCleave',    zh: '重斩蓄力弧线', en: 'Heavy Cleave Arc' },
    agile_dash:      { id: 'agile_dash',      keyframe: 'ddMotionAgileDash',      zh: '疾步闪切突刺', en: 'Agile Dash Thrust' },
    occult_levitate: { id: 'occult_levitate', keyframe: 'ddMotionOccultLevitate', zh: '秘术浮空吟唱', en: 'Occult Levitate Cast' },
    twin_blink:      { id: 'twin_blink',      keyframe: 'ddMotionTwinBlink',      zh: '双相瞬步折跃', en: 'Twin-Phase Blink' },
    tactical_snipe:  { id: 'tactical_snipe',  keyframe: 'ddMotionTacticalSnipe',  zh: '稳姿瞄准后坐', en: 'Tactical Snipe Recoil' },
    harmonic_sway:   { id: 'harmonic_sway',   keyframe: 'ddMotionHarmonicSway',   zh: '韵律摇曳变奏', en: 'Harmonic Sway Cadence' }
  });

  var HERO_MOTION_NUANCES = Object.freeze({
    gpt_dragon:       { profile: 'heavy_cleave',    dur: 540, arcPx: 14, tiltDeg: 7.5,  scale: 1.25, txMul: 1.08 },
    longcat_hunter:   { profile: 'heavy_cleave',    dur: 510, arcPx: 18, tiltDeg: 9.0,  scale: 1.23, txMul: 1.12 },
    wenxin_antique:   { profile: 'heavy_cleave',    dur: 560, arcPx: 10, tiltDeg: 5.5,  scale: 1.20, txMul: 0.96 },
    mistral_baguette: { profile: 'agile_dash',      dur: 430, arcPx: 6,  tiltDeg: 10.5, scale: 1.21, txMul: 1.18 },
    grok_vamp:        { profile: 'agile_dash',      dur: 455, arcPx: 12, tiltDeg: 8.5,  scale: 1.24, txMul: 1.14 },
    glm_fox:          { profile: 'agile_dash',      dur: 470, arcPx: 15, tiltDeg: -6.5, scale: 1.19, txMul: 1.04 },
    claude_flame:     { profile: 'occult_levitate', dur: 530, arcPx: 16, tiltDeg: -4.0, scale: 1.18, txMul: 0.88 },
    qwen_summon:      { profile: 'occult_levitate', dur: 500, arcPx: 13, tiltDeg: -5.5, scale: 1.17, txMul: 0.92 },
    sd_seed:          { profile: 'occult_levitate', dur: 485, arcPx: 11, tiltDeg: 4.5,  scale: 1.16, txMul: 0.94 },
    llama_alpaca:     { profile: 'occult_levitate', dur: 550, arcPx: 9,  tiltDeg: -7.0, scale: 1.15, txMul: 0.86 },
    gemini_cat:       { profile: 'twin_blink',      dur: 410, arcPx: 17, tiltDeg: 11.5, scale: 1.22, txMul: 1.20 },
    mimo_jester:      { profile: 'twin_blink',      dur: 445, arcPx: 20, tiltDeg: -9.5, scale: 1.23, txMul: 1.15 },
    kimi_moon:        { profile: 'tactical_snipe',  dur: 460, arcPx: 5,  tiltDeg: -3.5, scale: 1.18, txMul: 0.82 },
    ds_whale:         { profile: 'harmonic_sway',   dur: 575, arcPx: 12, tiltDeg: 6.0,  scale: 1.26, txMul: 0.98 },
    minimax_conch:    { profile: 'harmonic_sway',   dur: 495, arcPx: 14, tiltDeg: -5.0, scale: 1.17, txMul: 0.90 }
  });

  var MONSTER_ARCHETYPES = Object.freeze({
    humanoid_foe: {
      id: 'humanoid_foe',
      zh: '人形敌怪关键帧',
      en: 'Humanoid Foe Key-Pose',
      clashZoom: 1.22,
      holdMs: 500,
      defaultPose: RIG_ASSETS.pose_mob_humanoid_attack,
      hurtPose:    RIG_ASSETS.pose_mob_hurt_stagger
    },
    beast_quadruped: {
      id: 'beast_quadruped',
      zh: '四足野兽关键帧',
      en: 'Quadruped Beast Key-Pose',
      clashZoom: 1.24,
      holdMs: 490,
      defaultPose: RIG_ASSETS.pose_mob_beast_pounce,
      hurtPose:    RIG_ASSETS.pose_mob_beast_hurt
    },
    eldritch_float: {
      id: 'eldritch_float',
      zh: '浮空异界关键帧',
      en: 'Eldritch Floating Key-Pose',
      clashZoom: 1.23,
      holdMs: 540,
      defaultPose: RIG_ASSETS.pose_mob_eldritch_cast,
      hurtPose:    RIG_ASSETS.pose_mob_eldritch_hurt
    },
    boss_colossus: {
      id: 'boss_colossus',
      zh: '巨型冠军Boss关键帧',
      en: 'Champion Boss Colossus Key-Pose',
      clashZoom: 1.28,
      holdMs: 580,
      defaultPose: RIG_ASSETS.pose_boss_rlyeh_abyss,
      hurtPose:    RIG_ASSETS.pose_boss_colossus_hurt
    }
  });

  var REGION_BOSS_PROFILES = Object.freeze({
    rlyeh_abyss:         { bespoke: 'abyss_tentacle_colossus',  clashTint: '#38bdf8', poseAsset: RIG_ASSETS.pose_boss_rlyeh_abyss,         impactAsset: RIG_ASSETS.boss_colossus_slam },
    northern_frost:      { bespoke: 'frost_jotunn_colossus',    clashTint: '#60a5fa', poseAsset: RIG_ASSETS.pose_boss_northern_frost,      impactAsset: RIG_ASSETS.boss_colossus_slam },
    mediterranean_hades: { bespoke: 'hades_underworld_titan',   clashTint: '#a855f7', poseAsset: RIG_ASSETS.pose_boss_mediterranean_hades, impactAsset: RIG_ASSETS.boss_colossus_slam },
    ancient_cradle:      { bespoke: 'asura_multi_arm_deity',    clashTint: '#f59e0b', poseAsset: RIG_ASSETS.pose_boss_ancient_cradle,      impactAsset: RIG_ASSETS.boss_colossus_slam },
    celtic_mists:        { bespoke: 'balor_baleful_fomorian',   clashTint: '#22c55e', poseAsset: RIG_ASSETS.pose_boss_celtic_mists,        impactAsset: RIG_ASSETS.boss_colossus_slam },
    yomi_hyakki:         { bespoke: 'orochi_serpent_shogun',    clashTint: '#ef4444', poseAsset: RIG_ASSETS.pose_boss_yomi_hyakki,         impactAsset: RIG_ASSETS.boss_colossus_slam },
    mesoamerica_eclipse: { bespoke: 'eclipse_serpent_sunlord',  clashTint: '#f97316', poseAsset: RIG_ASSETS.pose_boss_mesoamerica_eclipse, impactAsset: RIG_ASSETS.boss_colossus_slam }
  });

  function inferRegionFromId(id) {
    var s = String(id || '').toLowerCase();
    if (/^(cth|rlyeh)_/.test(s)) return 'rlyeh_abyss';
    if (/^(nor|sla|frost)_/.test(s)) return 'northern_frost';
    if (/^(grk|rom|med|hades)_/.test(s)) return 'mediterranean_hades';
    if (/^(ind|egy|mes|cradle)_/.test(s)) return 'ancient_cradle';
    if (/^(cel|celtic)_/.test(s)) return 'celtic_mists';
    if (/^(jpn|yomi)_/.test(s)) return 'yomi_hyakki';
    if (/^(azt|may|inc|eclipse)_/.test(s)) return 'mesoamerica_eclipse';
    return '';
  }

  function resolveHeroRig(heroOrId) {
    var id = typeof heroOrId === 'string' ? heroOrId : (heroOrId && (heroOrId.id || heroOrId.templateId || heroOrId.heroId));
    var entry = _own(HERO_RIG_MAP, id) || { archetype: 'melee_knight', bespoke: null, weaponStyle: 'blade', keyPoses: HERO_ARCHETYPES.melee_knight.defaultPoses };
    var arch = _own(HERO_ARCHETYPES, entry.archetype) || HERO_ARCHETYPES.melee_knight;
    var nuance = _own(HERO_MOTION_NUANCES, id) || HERO_MOTION_NUANCES.gpt_dragon;
    var motionSpec = _own(HERO_MOTION_PROFILES, nuance.profile) || HERO_MOTION_PROFILES.heavy_cleave;
    return {
      heroId: id || 'unknown',
      archetypeId: arch.id,
      archetypeZh: arch.zh,
      archetypeEn: arch.en,
      bespoke: entry.bespoke,
      weaponStyle: entry.weaponStyle,
      clashZoom: arch.clashZoom,
      holdMs: arch.holdMs,
      keyPoses: entry.keyPoses || arch.defaultPoses || {},
      motionProfile: motionSpec.id,
      motionSpec: motionSpec,
      motionNuance: nuance
    };
  }

  function resolveMonsterRig(monsterOrId, explicitRegion) {
    var m = (typeof monsterOrId === 'object' && monsterOrId) ? monsterOrId : null;
    if (!m && typeof monsterOrId === 'string' && global && global.DD_MONSTER_BY_ID) {
      m = _own(global.DD_MONSTER_BY_ID, monsterOrId) || null;
    }
    var id = (m && m.id) || (typeof monsterOrId === 'string' ? monsterOrId : 'unknown');
    var tier = (m && m.tier) || ((/_b\d+$/i.test(id) || /^boss_|_boss\b/i.test(id)) ? 'boss' : (/_e\d+$/i.test(id) ? 'elite' : 'normal'));
    var size = (m && Number(m.size)) || 1;
    var region = (m && m.region) || explicitRegion || inferRegionFromId(id) || '';
    var nameStr = (((m && (m.zh_name || m.en_name || m.name)) || '') + ' ' + id).toLowerCase();

    var archId = 'humanoid_foe';
    if (tier === 'boss' || size >= 3) {
      archId = 'boss_colossus';
    } else if (region === 'rlyeh_abyss' || /幽灵|怨灵|魅影|星|触|水母|魂|妖|灵|wraith|spirit|eye|tentacle|float|phantom|shoggoth|star/i.test(nameStr)) {
      archId = 'eldritch_float';
    } else if (/狼|熊|犬|狮|虎|豹|蛛|蛇|龙|鳄|兽|马|牛|鹿|wolf|hound|bear|beast|jaguar|serpent|spider|hydra|chimera/i.test(nameStr)) {
      archId = 'beast_quadruped';
    }

    var arch = _own(MONSTER_ARCHETYPES, archId) || MONSTER_ARCHETYPES.humanoid_foe;
    var bossProf = (archId === 'boss_colossus') ? _own(REGION_BOSS_PROFILES, region) : null;
    return {
      monsterId: id,
      region: region || 'unknown',
      tier: tier,
      size: size,
      archetypeId: arch.id,
      archetypeZh: arch.zh,
      archetypeEn: arch.en,
      bespoke: bossProf ? bossProf.bespoke : null,
      clashTint: bossProf ? bossProf.clashTint : '#ef4444',
      poseAsset: bossProf ? bossProf.poseAsset : arch.defaultPose,
      hurtPoseAsset: arch.hurtPose || RIG_ASSETS.pose_mob_hurt_stagger,
      impactAsset: (archId === 'boss_colossus') ? RIG_ASSETS.comic_boss_smash : ((archId === 'eldritch_float') ? RIG_ASSETS.comic_spell_burst : (bossProf ? bossProf.impactAsset : RIG_ASSETS.comic_slash)),
      clashZoom: arch.clashZoom,
      holdMs: arch.holdMs
    };
  }

  function injectStyles() {
    if (!hasDoc || document.getElementById('ddRigEngineStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddRigEngineStyle';
    style.textContent = [
      '.dd-clash-active .chibi-fx-arc,.dd-clash-active .svg-arc{opacity:0!important;display:none!important;}',
      '#ddRigSpotlightBackdrop{position:absolute;inset:0;z-index:12;pointer-events:none!important;opacity:0;transition:opacity .12s ease-out;',
        'background:radial-gradient(ellipse 58% 54% at 50% 48%,rgba(12,8,20,0.08) 0%,rgba(8,5,16,0.56) 64%,rgba(4,2,10,0.78) 100%);}',
      '#ddRigSpotlightBackdrop.active{opacity:0.52;}',
      '#stageCamera.dd-rig-clash{transform:scale(1.22)!important;transition:transform .14s cubic-bezier(0.16,1,0.3,1)!important;}',
      '#stageCamera.dd-rig-clash.clash-heavy{transform:scale(1.28)!important;}',
      '#stageCamera.dd-rig-clash.clash-from-hero{transform:scale(1.23) translateX(-18px)!important;}',
      '#stageCamera.dd-rig-clash.clash-from-enemy{transform:scale(1.23) translateX(18px)!important;}',
      '#stageCamera.dd-rig-clash.clash-heavy.clash-from-hero{transform:scale(1.28) translateX(-24px)!important;}',
      '#stageCamera.dd-rig-clash.clash-heavy.clash-from-enemy{transform:scale(1.28) translateX(24px)!important;}',
      '#stageCamera.dd-rig-resolve-zoom{transform:scale(1.26)!important;transition:transform .18s cubic-bezier(0.16,1,0.3,1)!important;}',
      '#stageFloor.dd-clash-active .dd-unit:not(.clash-attacker):not(.clash-target){',
        'opacity:0.48!important;filter:brightness(0.68) saturate(0.72)!important;transform:scale(0.94)!important;transition:opacity .12s ease,filter .12s ease,transform .16s ease!important;}',
      '@keyframes ddRigHeroFreezeHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '10%{transform:translate3d(-10px,2px,0) scale(0.97,1.03);}',
        '18%{transform:translate3d(var(--dd-clash-tx,110px),-4px,0) scale(var(--dd-clash-scale,1.22));filter:contrast(1.18) drop-shadow(-6px 10px 0 rgba(8,5,14,0.92));}',
        '84%{transform:translate3d(var(--dd-clash-tx-peak,122px),-5px,0) scale(var(--dd-clash-scale-peak,1.24));filter:contrast(1.14) drop-shadow(-8px 11px 0 rgba(8,5,14,0.88));}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '@keyframes ddRigEnemyFreezeHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '10%{transform:translate3d(10px,2px,0) scale(0.97,1.03);}',
        '18%{transform:translate3d(var(--dd-clash-tx,-110px),-4px,0) scale(var(--dd-clash-scale,1.22));filter:contrast(1.18) drop-shadow(6px 10px 0 rgba(8,5,14,0.92));}',
        '84%{transform:translate3d(var(--dd-clash-tx-peak,-122px),-5px,0) scale(var(--dd-clash-scale-peak,1.24));filter:contrast(1.14) drop-shadow(8px 11px 0 rgba(8,5,14,0.88));}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '@keyframes ddRigTargetBraceHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '16%{transform:translate3d(var(--dd-clash-tgt-tx,-96px),-3px,0) scale(var(--dd-clash-tgt-scale,1.12));filter:brightness(1.38) contrast(1.22);}',
        '82%{transform:translate3d(var(--dd-clash-tgt-recoil,-84px),-2px,0) scale(var(--dd-clash-tgt-scale,1.10));filter:brightness(1.10) contrast(1.14);}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '@keyframes ddRigTargetHeroBraceHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '16%{transform:translate3d(var(--dd-clash-tgt-tx,96px),-3px,0) scale(var(--dd-clash-tgt-scale,1.12));filter:brightness(1.38) contrast(1.22);}',
        '82%{transform:translate3d(var(--dd-clash-tgt-recoil,84px),-2px,0) scale(var(--dd-clash-tgt-scale,1.10));filter:brightness(1.10) contrast(1.14);}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '.dd-unit.hero-unit.clash-attacker.act-rush-hero,.dd-unit.hero-unit.clash-attacker.act-cast-hero,.dd-unit.hero-unit.clash-attacker.act-slam-hero,.dd-unit.hero-unit.clash-attacker.act-ranged-hero,.dd-unit.hero-unit.clash-attacker.act-flurry-hero,.dd-unit.hero-unit.clash-attacker.act-execute-hero,.dd-unit.hero-unit.clash-attacker.act-throw-hero,.dd-unit.hero-unit.clash-attacker.act-retreat-hero,.dd-unit.hero-unit.clash-attacker.act-detonate-hero{',
        'z-index:49!important;animation:ddRigHeroFreezeHold calc(0.56s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards!important;}',
      '.dd-unit:not(.hero-unit).clash-attacker.act-rush-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-cast-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-slam-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-ranged-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-pounce-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-roar-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-boss-ult-enemy{',
        'z-index:49!important;animation:ddRigEnemyFreezeHold calc(0.58s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards!important;}',
      '.dd-unit:not(.hero-unit).clash-target.hit-recoil,.dd-unit:not(.hero-unit).clash-target.hit-recoil-crit{',
        'z-index:46!important;animation:ddRigTargetBraceHold calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.94,0.24,1) forwards!important;}',
      '.dd-unit.hero-unit.clash-target.hit-recoil,.dd-unit.hero-unit.clash-target.hit-recoil-crit{',
        'z-index:46!important;animation:ddRigTargetHeroBraceHold calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.94,0.24,1) forwards!important;}',
      '@keyframes ddRigWalkBob{0%,100%{transform:translate3d(0,0,0) scaleY(1);}50%{transform:translate3d(0,-3.5px,0) scaleY(1.015);}}',
      '.walking-fwd .dd-unit .unit-sprite-wrap,.walking-back .dd-unit .unit-sprite-wrap{animation:ddRigWalkBob 0.52s ease-in-out infinite!important;}',
      '@keyframes ddInkBurstSnap{0%{opacity:0;transform:scale(0.55) rotate(-8deg);}18%{opacity:0.62;transform:scale(1.12) rotate(0deg);}78%{opacity:0.58;transform:scale(1.16) rotate(2deg);}100%{opacity:0;transform:scale(1.24) rotate(4deg);}}',
      '@keyframes ddKeyposeSnap{0%{opacity:1;transform:scale(0.92) rotate(-4deg);}18%{opacity:1;transform:scale(1.12) rotate(0deg);}78%{opacity:1;transform:scale(1.14) rotate(2deg);}100%{opacity:1;transform:scale(1.04) rotate(0deg);}}',
      '.dd-rig-ink-burst{position:absolute;left:50%;top:40%;width:136px;height:136px;margin:-68px 0 0 -68px;opacity:0.62;-webkit-mask-image:radial-gradient(circle,rgba(0,0,0,0.32) 0%,rgba(0,0,0,0.92) 56%,rgba(0,0,0,0) 100%);mask-image:radial-gradient(circle,rgba(0,0,0,0.32) 0%,rgba(0,0,0,0.92) 56%,rgba(0,0,0,0) 100%);pointer-events:none;z-index:52;object-fit:contain;animation:ddInkBurstSnap calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards;}',
      '@keyframes ddResolveCrownPop{0%{opacity:0;transform:translate3d(-50%,14px,0) scale(0.42);}22%{opacity:1;transform:translate3d(-50%,-10px,0) scale(1.10);}80%{opacity:1;transform:translate3d(-50%,-14px,0) scale(1.14);}100%{opacity:0;transform:translate3d(-50%,-22px,0) scale(1.20);}}',
      '.dd-rig-resolve-crown{position:absolute;left:50%;top:-46px;width:136px;height:136px;pointer-events:none;z-index:62;object-fit:contain;animation:ddResolveCrownPop calc(0.88s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards;}',
      '.dd-rig-keypose-overlay{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;pointer-events:none;z-index:6;opacity:1;animation:ddKeyposeSnap calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards;}#stageFloor.dd-clash-active .dd-unit.clash-attacker{z-index:54!important;}#stageFloor.dd-clash-active .dd-unit:not(.clash-attacker):not(.clash-target) .u-name-tag{opacity:0.45;}',
      '.unit-sprite-wrap.dd-keypose-active .chibi4k-rig,.unit-sprite-wrap.dd-keypose-active .dd-rig-walk-layer,.unit-sprite-wrap.dd-keypose-active > img.unit-sprite,.unit-sprite-wrap.dd-keypose-active .chibi4k-puppet > *:not(.dd-rig-keypose-overlay){opacity:0!important;visibility:hidden!important;}',
      '@media (prefers-reduced-motion:reduce){#stageCamera.dd-rig-clash,.dd-unit,.dd-rig-ink-burst,.dd-rig-resolve-crown{animation:none!important;transition:none!important;}}'
    ].join('');
    style.textContent += '\n@media (max-width:640px){#stageFloor.dd-clash-active .dd-unit.clash-attacker{--dd-clash-scale:1.10;--dd-clash-scale-peak:1.12;}#stageFloor.dd-clash-active .dd-unit.clash-target{--dd-clash-tgt-scale:1.05;}.dd-rig-ink-burst{width:128px!important;height:128px!important;margin:-64px 0 0 -64px!important;}}';
    style.textContent +=
      '\n.dd-rig-walk-layer{position:absolute;inset:0;pointer-events:none;opacity:0;z-index:4;transition:opacity 0.06s linear;}' +
      '\n.dd-rig-walk-frame{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;transform:translateY(6%);pointer-events:none;user-select:none;}' +
      '\n.dd-rig-walk-a{opacity:1;}.dd-rig-walk-b{opacity:0;}' +
      '\n.walking-fwd .dd-unit.dd-has-walk-pose .chibi4k-rig,.walking-back .dd-unit.dd-has-walk-pose .chibi4k-rig,' +
      '.dd-unit.dd-has-walk-pose.act-move-fwd .chibi4k-rig,.dd-unit.dd-has-walk-pose.act-move-back .chibi4k-rig{opacity:0 !important;}' +
      '\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-rig-walk-layer,.walking-back .dd-unit.dd-has-walk-pose .dd-rig-walk-layer,' +
      '.dd-unit.dd-has-walk-pose.act-move-fwd .dd-rig-walk-layer,.dd-unit.dd-has-walk-pose.act-move-back .dd-rig-walk-layer{opacity:1 !important;}' +
      '\n.dd-unit.dd-has-walk-pose.act-move-back .dd-rig-walk-layer{transform:scaleX(-1);}' +
      '\n.dd-unit.clash-attacker .dd-rig-walk-layer,.dd-unit.clash-target .dd-rig-walk-layer{opacity:0 !important;}' +
      '\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-rig-walk-a,.walking-back .dd-unit.dd-has-walk-pose .dd-rig-walk-a,' +
      '.dd-unit.dd-has-walk-pose.act-move-fwd .dd-rig-walk-a,.dd-unit.dd-has-walk-pose.act-move-back .dd-rig-walk-a{animation:ddWalkFrameA 0.52s steps(1,end) infinite;}' +
      '\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-rig-walk-b,.walking-back .dd-unit.dd-has-walk-pose .dd-rig-walk-b,' +
      '.dd-unit.dd-has-walk-pose.act-move-fwd .dd-rig-walk-b,.dd-unit.dd-has-walk-pose.act-move-back .dd-rig-walk-b{animation:ddWalkFrameB 0.52s steps(1,end) infinite;}' +
      '\n@keyframes ddWalkFrameA{0%,49.9%{opacity:1;}50%,100%{opacity:0;}}' +
      '\n@keyframes ddWalkFrameB{0%,49.9%{opacity:0;}50%,100%{opacity:1;}}';
    document.head.appendChild(style);
  }

  var _spotlightWatchdog = null;
  var _activeKeyPoseCleanups = [];
  var _resolveCrownTimer = null;

  function getAnimSpeed() {
    if (!hasDoc || typeof getComputedStyle !== 'function') return 1;
    try {
      var raw = getComputedStyle(document.documentElement).getPropertyValue('--anim-speed');
      var v = parseFloat(raw);
      return (isFinite(v) && v >= 1 && v <= 4) ? v : 1;
    } catch (_) { return 1; }
  }

  function ensureBackdrop() {
    if (!hasDoc) return null;
    var host = document.getElementById('stageViewport') || document.getElementById('stageFloor') || document.body;
    var bd = document.getElementById('ddRigSpotlightBackdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'ddRigSpotlightBackdrop';
      bd.setAttribute('aria-hidden', 'true');
      if (host) host.appendChild(bd);
    } else if (host && bd.parentNode !== host && host.id === 'stageViewport') {
      host.appendChild(bd);
    }
    if (bd && bd.style) {
      bd.style.pointerEvents = 'none';
      bd.style.position = (bd.parentNode && bd.parentNode.id === 'stageViewport') ? 'absolute' : 'fixed';
    }
    return bd;
  }

  function restoreUnitBaseOpacity(wrap) {
    if (!wrap || !wrap.querySelectorAll) return;
    try {
      if (wrap.classList) wrap.classList.remove('dd-keypose-active');
      var imgs = wrap.querySelectorAll('img:not(.dd-rig-keypose-overlay):not(.dd-rig-walk-frame)');
      for (var i = 0; i < imgs.length; i++) {
        if (imgs[i] && imgs[i].style) { imgs[i].style.opacity = ''; imgs[i].style.visibility = ''; }
      }
    } catch (_) {}
  }

  function spawnComicImpactBurst(assetUrl, hostEl) {
    if (!hasDoc || !assetUrl) return null;
    try {
      var host = hostEl || document.getElementById('stageViewport') || document.getElementById('stageFloor') || document.body;
      if (!host) return null;
      var img = document.createElement('img');
      img.className = 'dd-rig-ink-burst vfx-img-burst';
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      img.setAttribute('data-vfx-ts', String(Date.now()));
      img.onerror = function () { try { if (img && img.remove) img.remove(); } catch (_) {} };
      img.src = assetUrl;
      host.appendChild(img);
      setTimeout(function () { try { if (img && img.remove) img.remove(); } catch (_) {} }, Math.max(150, Math.round(600 / getAnimSpeed())));
      return img;
    } catch (_) { return null; }
  }

  // Explicit visual-verified whitelist: ONLY these verified chibi action poses swap over 4K sprites (0 face-swap on other 12 heroes)
  var VERIFIED_CHIBI_POSES = Object.freeze({
    minimax_conch: RIG_ASSETS.pose_minimax_conch_cast,
    gpt_dragon: RIG_ASSETS.pose_gpt_dragon_attack,
    mistral_baguette: RIG_ASSETS.pose_mistral_baguette_clash,
    sd_seed: RIG_ASSETS.pose_sd_seed_clash,
    claude_flame: RIG_ASSETS.pose_claude_flame_clash,
    gemini_cat: RIG_ASSETS.pose_gemini_cat_clash,
    ds_whale: RIG_ASSETS.pose_ds_whale_cast,
    glm_fox: RIG_ASSETS.pose_glm_fox_cast,
    qwen_summon: RIG_ASSETS.pose_qwen_summon_clash,
    grok_vamp: RIG_ASSETS.pose_grok_vamp_clash,
    longcat_hunter: RIG_ASSETS.pose_longcat_hunter_clash,
    wenxin_antique: RIG_ASSETS.pose_wenxin_antique_clash,
    llama_alpaca: RIG_ASSETS.pose_llama_alpaca_clash,
    kimi_moon: RIG_ASSETS.pose_kimi_moon_clash,
    mimo_jester: RIG_ASSETS.pose_mimo_jester_clash
  });

  // Phase M1-1: 2-frame Darkest Dungeon side-profile march whitelist
  var VERIFIED_WALK_POSES = Object.freeze({
    gpt_dragon:       Object.freeze([RIG_ASSETS.pose_gpt_dragon_walk_a,       RIG_ASSETS.pose_gpt_dragon_walk_b]),
    mistral_baguette: Object.freeze([RIG_ASSETS.pose_mistral_baguette_walk_a, RIG_ASSETS.pose_mistral_baguette_walk_b]),
    sd_seed:          Object.freeze([RIG_ASSETS.pose_sd_seed_walk_a,          RIG_ASSETS.pose_sd_seed_walk_b]),
    minimax_conch:    Object.freeze([RIG_ASSETS.pose_minimax_conch_walk_a,    RIG_ASSETS.pose_minimax_conch_walk_b]),
    claude_flame:     Object.freeze([RIG_ASSETS.pose_claude_flame_walk_a,     RIG_ASSETS.pose_claude_flame_walk_b]),
    gemini_cat:       Object.freeze([RIG_ASSETS.pose_gemini_cat_walk_a,       RIG_ASSETS.pose_gemini_cat_walk_b]),
    ds_whale:         Object.freeze([RIG_ASSETS.pose_ds_whale_walk_a,         RIG_ASSETS.pose_ds_whale_walk_b]),
    glm_fox:          Object.freeze([RIG_ASSETS.pose_glm_fox_walk_a,          RIG_ASSETS.pose_glm_fox_walk_b]),
    qwen_summon:      Object.freeze([RIG_ASSETS.pose_qwen_summon_walk_a,      RIG_ASSETS.pose_qwen_summon_walk_b]),
    grok_vamp:        Object.freeze([RIG_ASSETS.pose_grok_vamp_walk_a,        RIG_ASSETS.pose_grok_vamp_walk_b]),
    longcat_hunter:   Object.freeze([RIG_ASSETS.pose_longcat_hunter_walk_a,   RIG_ASSETS.pose_longcat_hunter_walk_b]),
    wenxin_antique:   Object.freeze([RIG_ASSETS.pose_wenxin_antique_walk_a,   RIG_ASSETS.pose_wenxin_antique_walk_b]),
    llama_alpaca:     Object.freeze([RIG_ASSETS.pose_llama_alpaca_walk_a,     RIG_ASSETS.pose_llama_alpaca_walk_b]),
    kimi_moon:        Object.freeze([RIG_ASSETS.pose_kimi_moon_walk_a,        RIG_ASSETS.pose_kimi_moon_walk_b]),
    mimo_jester:      Object.freeze([RIG_ASSETS.pose_mimo_jester_walk_a,      RIG_ASSETS.pose_mimo_jester_walk_b])
  });

  // C3: Visually-verified per-hero hurt/guard key-pose whitelist (0 face-swap)
  var VERIFIED_HURT_POSES = Object.freeze({
    gpt_dragon:       RIG_ASSETS.pose_gpt_dragon_hurt,
    mistral_baguette: RIG_ASSETS.pose_mistral_baguette_hurt,
    sd_seed:          RIG_ASSETS.pose_sd_seed_hurt,
    minimax_conch:    RIG_ASSETS.pose_minimax_conch_hurt,
    claude_flame:     RIG_ASSETS.pose_claude_flame_hurt,
    gemini_cat:       RIG_ASSETS.pose_gemini_cat_hurt,
    ds_whale:         RIG_ASSETS.pose_ds_whale_hurt,
    glm_fox:          RIG_ASSETS.pose_glm_fox_hurt,
    qwen_summon:      RIG_ASSETS.pose_qwen_summon_hurt,
    grok_vamp:        RIG_ASSETS.pose_grok_vamp_hurt,
    longcat_hunter:   RIG_ASSETS.pose_longcat_hunter_hurt,
    wenxin_antique:   RIG_ASSETS.pose_wenxin_antique_hurt,
    llama_alpaca:     RIG_ASSETS.pose_llama_alpaca_hurt,
    kimi_moon:        RIG_ASSETS.pose_kimi_moon_hurt,
    mimo_jester:      RIG_ASSETS.pose_mimo_jester_hurt
  });

  // C4: Visually-verified per-hero secondary skill/charge/cast key-pose whitelist (0 face-swap)
  var VERIFIED_CHARGE_POSES = Object.freeze({
    gpt_dragon:       RIG_ASSETS.pose_gpt_dragon_charge,
    claude_flame:     RIG_ASSETS.pose_claude_flame_charge,
    gemini_cat:       RIG_ASSETS.pose_gemini_cat_charge,
    kimi_moon:        RIG_ASSETS.pose_kimi_moon_charge,
    minimax_conch:    RIG_ASSETS.pose_minimax_conch_charge,
    mistral_baguette: RIG_ASSETS.pose_mistral_baguette_charge,
    sd_seed:          RIG_ASSETS.pose_sd_seed_charge,
    ds_whale:         RIG_ASSETS.pose_ds_whale_charge,
    qwen_summon: RIG_ASSETS.pose_qwen_summon_charge,
    grok_vamp: RIG_ASSETS.pose_grok_vamp_charge,
    glm_fox: RIG_ASSETS.pose_glm_fox_charge,
    wenxin_antique: RIG_ASSETS.pose_wenxin_antique_charge,
    llama_alpaca: RIG_ASSETS.pose_llama_alpaca_charge,
    mimo_jester: RIG_ASSETS.pose_mimo_jester_charge,
    longcat_hunter: RIG_ASSETS.pose_longcat_hunter_charge
  });

  function syncWalkOverlays(rootEl) {
    if (!hasDoc) return 0;
    var scope = rootEl && rootEl.querySelectorAll ? rootEl : document;
    var puppets = scope.querySelectorAll('.dd-unit.hero-unit .chibi4k-puppet[data-hero-id]');
    var count = 0;
    for (var i = 0; i < puppets.length; i++) {
      var pup = puppets[i];
      var hid = pup.getAttribute('data-hero-id');
      var pair = _own(VERIFIED_WALK_POSES, hid);
      var unitEl = pup.closest ? pup.closest('.dd-unit') : null;
      if (!pair || !unitEl) continue;
      unitEl.classList.add('dd-has-walk-pose');
      var layer = pup.querySelector('.dd-rig-walk-layer');
      if (!layer) {
        layer = document.createElement('div');
        layer.className = 'dd-rig-walk-layer';
        layer.setAttribute('aria-hidden', 'true');
        var imgA = document.createElement('img');
        imgA.className = 'dd-rig-walk-frame dd-rig-walk-a';
        imgA.src = pair[0];
        imgA.alt = '';
        imgA.draggable = false;
        var imgB = document.createElement('img');
        imgB.className = 'dd-rig-walk-frame dd-rig-walk-b';
        imgB.src = pair[1];
        imgB.alt = '';
        imgB.draggable = false;
        layer.appendChild(imgA);
        layer.appendChild(imgB);
        pup.appendChild(layer);
      }
      count++;
    }
    return count;
  }

  function resolveVerifiedHeroId(unitEl) {
    if (!unitEl) return null;
    var hid = (unitEl.getAttribute && (unitEl.getAttribute('data-rig-hero') || unitEl.getAttribute('data-hero-id'))) || '';
    if (_own(VERIFIED_CHIBI_POSES, hid)) return hid;
    try {
      var img = unitEl.querySelector && unitEl.querySelector('img:not(.dd-rig-keypose-overlay)');
      var src = img ? String(img.getAttribute('src') || img.src || '') : '';
      var keys = Object.keys(VERIFIED_CHIBI_POSES);
      for (var i = 0; i < keys.length; i++) {
        if (src.indexOf(keys[i]) !== -1) return keys[i];
      }
    } catch (_) {}
    return null;
  }

  function spawnKeyPoseOverlay(unitEl, poseAssetUrl) {
    if (!hasDoc || !unitEl || !poseAssetUrl) return null;
    if (typeof poseAssetUrl !== 'string' || !/^(?:\.\.\/)?assets\/dd_(?:heroes|monsters)\/rig_parts\/[a-zA-Z0-9_.\-\/]+\.(?:webp|png|jpg|jpeg)$/.test(poseAssetUrl)) {
      restoreUnitBaseOpacity(unitEl);
      return null;
    }
    try {
      var wrap = (unitEl.querySelector && unitEl.querySelector('.unit-sprite-wrap')) || unitEl;
      if (unitEl._ddHurtPoseTimer) { clearTimeout(unitEl._ddHurtPoseTimer); unitEl._ddHurtPoseTimer = null; }
      var oldOvs = wrap.querySelectorAll ? wrap.querySelectorAll('.dd-rig-keypose-overlay') : [];
      for (var oi = 0; oi < oldOvs.length; oi++) { try { if (oldOvs[oi].remove) oldOvs[oi].remove(); } catch (_) {} }
      var ov = document.createElement('img');
      ov.className = 'dd-rig-keypose-overlay';
      ov.alt = '';
      ov.setAttribute('aria-hidden', 'true');
      var baseImgs = wrap.querySelectorAll ? wrap.querySelectorAll('img:not(.dd-rig-keypose-overlay):not(.dd-rig-walk-frame)') : [];
      var dimBase = function () {
        if (wrap.classList) wrap.classList.add('dd-keypose-active');
        for (var i = 0; i < baseImgs.length; i++) {
          if (baseImgs[i] && baseImgs[i].style) baseImgs[i].style.opacity = '0';
        }
      };
      if (unitEl.classList && (unitEl.classList.contains('dead') || unitEl.classList.contains('corpse'))) {
        restoreUnitBaseOpacity(wrap);
        return null;
      }
      var cleaned = false;
      var cleanup = function () {
        if (cleaned) return;
        cleaned = true;
        try { if (ov && ov.remove) ov.remove(); } catch (_) {}
        restoreUnitBaseOpacity(wrap);
      };
      ov.onload = dimBase;
      ov.onerror = cleanup;
      if (ov.addEventListener) ov.addEventListener('animationend', cleanup, { once: true });
      ov.src = poseAssetUrl;
      // P1-1: Only dim base rig synchronously when keypose asset is already decoded in memory;
      // otherwise wait for ov.onload so caster sprite NEVER vanishes on dash/cast frame f1!
      if (ov.complete && ov.naturalWidth > 0) {
        dimBase();
      }
      wrap.appendChild(ov);
      var _kpTimer = setTimeout(cleanup, Math.max(180, Math.round(520 / getAnimSpeed())));
      _activeKeyPoseCleanups.push({ timer: _kpTimer, cleanup: cleanup });
      return ov;
    } catch (_) {
      restoreUnitBaseOpacity(unitEl);
      return null;
    }
  }

  function triggerResolveSpotlight(unitEl, isVirtue) {
    if (!hasDoc || !unitEl) return false;
    var cam = document.getElementById('stageCamera');
    var bd = ensureBackdrop();
    if (bd) bd.classList.add('active');
    if (cam && cam.classList) cam.classList.add('dd-rig-resolve-zoom');
    if (_spotlightWatchdog) { clearTimeout(_spotlightWatchdog); _spotlightWatchdog = null; }
    var spd = getAnimSpeed();
    _spotlightWatchdog = setTimeout(function () { _spotlightWatchdog = null; clearClashSpotlight(true); }, Math.max(380, Math.round(1150 / spd)));

    spawnKeyPoseOverlay(unitEl, isVirtue ? RIG_ASSETS.pose_hero_virtue_rally : RIG_ASSETS.pose_hero_afflicted_panic);
    var crown = document.createElement('img');
    crown.className = 'dd-rig-resolve-crown';
    crown.alt = '';
    crown.setAttribute('aria-hidden', 'true');
    crown.setAttribute('data-vfx-ts', String(Date.now()));
    crown.onerror = function () { try { if (crown && crown.remove) crown.remove(); } catch (_) {} };
    crown.src = isVirtue ? RIG_ASSETS.virtue_halo : RIG_ASSETS.iron_crown;
    unitEl.appendChild(crown);

    if (_resolveCrownTimer) { clearTimeout(_resolveCrownTimer); _resolveCrownTimer = null; }
    _resolveCrownTimer = setTimeout(function () {
      _resolveCrownTimer = null;
      try {
        if (crown && crown.remove) crown.remove();
        if (cam && cam.classList) cam.classList.remove('dd-rig-resolve-zoom');
        if (bd) bd.classList.remove('active');
      } catch (_) {}
    }, Math.max(240, Math.round(900 / spd)));
    return true;
  }

  function triggerBossTelegraphSnap(bossEl, isUnleashed) {
    if (!hasDoc || !bossEl) return false;
    var rig = annotateUnitRig(bossEl);
    if (rig && rig.poseAsset) {
      spawnKeyPoseOverlay(bossEl, rig.poseAsset);
    }
    if (global && global.DDVfxPerfGuard && typeof global.DDVfxPerfGuard.spawnEventVfx === 'function') {
      global.DDVfxPerfGuard.spawnEventVfx(isUnleashed ? 'telegraph_unleashed' : 'telegraph_counter');
    }
    return true;
  }

  function annotateUnitRig(unitEl) {
    if (!unitEl || !unitEl.setAttribute) return null;
    var isHero = unitEl.classList && unitEl.classList.contains('hero-unit');
    if (isHero) {
      var puppet = unitEl.querySelector && unitEl.querySelector('.chibi4k-puppet[data-hero-id]');
      var hid = (puppet && puppet.getAttribute('data-hero-id')) || unitEl.getAttribute('data-hero-id') || '';
      var rig = resolveHeroRig(hid);
      unitEl.setAttribute('data-dd-rig', rig.archetypeId);
      if (rig.bespoke) unitEl.setAttribute('data-dd-bespoke', rig.bespoke);
      if (rig.motionProfile) unitEl.setAttribute('data-dd-motion', rig.motionProfile);
      if (rig.motionNuance && unitEl.style && unitEl.style.setProperty) {
        unitEl.style.setProperty('--dd-m-dur', rig.motionNuance.dur + 'ms');
        unitEl.style.setProperty('--dd-m-arc', rig.motionNuance.arcPx + 'px');
        unitEl.style.setProperty('--dd-m-tilt', rig.motionNuance.tiltDeg + 'deg');
        unitEl.style.setProperty('--dd-m-scale', String(rig.motionNuance.scale));
        unitEl.style.setProperty('--dd-m-txmul', String(rig.motionNuance.txMul));
      }
      return rig;
    } else {
      var mid = unitEl.getAttribute('data-monster-id') || unitEl.getAttribute('data-id') || '';
      var reg = unitEl.getAttribute('data-region') || '';
      var mrig = resolveMonsterRig(mid, reg);
      unitEl.setAttribute('data-dd-rig', mrig.archetypeId);
      if (mrig.bespoke) unitEl.setAttribute('data-dd-bespoke', mrig.bespoke);
      return mrig;
    }
  }

  function resolveMonsterHurtAsset(monsterId, regionId) {
    var mrig = resolveMonsterRig(monsterId, regionId);
    return (mrig && mrig.hurtPoseAsset) || RIG_ASSETS.pose_mob_hurt_stagger;
  }

  function resolveImpactBurstAsset(attackerEl, rig, isBoss, targetEl) {
    if (isBoss) return RIG_ASSETS.comic_boss_smash;
    var isAllySupport = !!(attackerEl && targetEl && attackerEl.classList && targetEl.classList &&
      attackerEl.classList.contains('hero-unit') && targetEl.classList.contains('hero-unit')) ||
      !!(attackerEl && attackerEl.classList && (attackerEl.classList.contains('act-heal-hero') || attackerEl.classList.contains('act-buff-hero')));
    if (isAllySupport) return RIG_ASSETS.comic_heal_aura;
    var isCastCls = !!(attackerEl && attackerEl.classList && attackerEl.classList.contains('act-cast-hero'));
    var archId = rig && rig.archetypeId;
    var weapon = rig && rig.weaponStyle;
    if (isCastCls || archId === 'caster_robe' || archId === 'eldritch_float' ||
        weapon === 'anchor_staff' || weapon === 'foxfire_lantern' || weapon === 'spiral_conch' ||
        weapon === 'solar_staff' || weapon === 'astral_grimoire' || weapon === 'runic_chime' || weapon === 'spore_orb') {
      return RIG_ASSETS.comic_spell_burst;
    }
    return RIG_ASSETS.comic_slash;
  }

  function _readUnitRank(el, fallback) {
    if (!el) return fallback || 1;
    var r = Number(el.getAttribute ? (el.getAttribute('data-rank') || el.getAttribute('data-slot')) : 0);
    if (r >= 1 && r <= 4) return r;
    var cls = el.className || '';
    var m = String(cls).match(/rank-([1-4])/);
    if (m) return Number(m[1]);
    return fallback || 1;
  }

  function computeCenterStageClashOffsets(attackerMeta, targetMeta, stageWidth, isMobileOpt) {
    var sw = Number(stageWidth);
    if (!isFinite(sw) || sw < 280) sw = 1280;
    var isMob = typeof isMobileOpt === 'boolean' ? isMobileOpt : (sw <= 640);
    var att = attackerMeta && typeof attackerMeta === 'object' ? attackerMeta : { side: 'hero', rank: 1 };
    var tgt = targetMeta && typeof targetMeta === 'object' ? targetMeta : { side: att.side === 'hero' ? 'enemy' : 'hero', rank: 1 };
    var attSide = att.side === 'enemy' ? 'enemy' : 'hero';
    var tgtSide = tgt.side === 'enemy' ? 'enemy' : 'hero';
    var attRank = Math.max(1, Math.min(4, Math.floor(Number(att.rank) || 1)));
    var tgtRank = Math.max(1, Math.min(4, Math.floor(Number(tgt.rank) || 1)));
    var heroFracs = [0.425, 0.320, 0.215, 0.110];
    var enemyFracs = [0.575, 0.680, 0.785, 0.890];
    var attX = (typeof att.rectX === 'number' && isFinite(att.rectX)) ? att.rectX : sw * (attSide === 'hero' ? heroFracs[attRank - 1] : enemyFracs[attRank - 1]);
    var tgtX = (typeof tgt.rectX === 'number' && isFinite(tgt.rectX)) ? tgt.rectX : sw * (tgtSide === 'hero' ? heroFracs[tgtRank - 1] : enemyFracs[tgtRank - 1]);
    var unitW = Math.max(48, Math.min(180, Number(att.width) || (isMob ? 74 : 116)));
    var safeMargin = isMob ? Math.max(40, Math.round(unitW * 0.54)) : Math.max(66, Math.round(unitW * 0.56));
    var centerX = sw * 0.5;
    var halfGap = isMob ? Math.min(26, Math.max(18, Math.round(sw * 0.062))) : Math.min(82, Math.max(48, Math.round(sw * 0.064)));
    var clampX = function (x) { return Math.max(safeMargin, Math.min(sw - safeMargin, x)); };

    var isFriendly = attSide === tgtSide;
    var attGoalX, tgtGoalX, recoilDir;
    if (isFriendly) {
      attGoalX = clampX(attX + (tgtX - attX) * 0.26);
      tgtGoalX = clampX(tgtX);
      recoilDir = attSide === 'hero' ? -1 : 1;
    } else if (attSide === 'hero') {
      attGoalX = clampX(centerX - halfGap);
      tgtGoalX = clampX(centerX + halfGap);
      recoilDir = 1;
    } else {
      attGoalX = clampX(centerX + halfGap);
      tgtGoalX = clampX(centerX - halfGap);
      recoilDir = -1;
    }

    var attTx = Math.round(attGoalX - attX);
    var tgtTx = Math.round(tgtGoalX - tgtX);
    var minLunge = isMob ? 24 : 44;
    var attDir = attSide === 'hero' ? 1 : -1;
    if (!isFriendly && (attTx * attDir) < minLunge) {
      attGoalX = clampX(attX + attDir * minLunge);
      attTx = Math.round(attGoalX - attX);
    }
    if (!isFriendly) {
      var tgtInDir = tgtSide === 'enemy' ? -1 : 1;
      if ((tgtTx * tgtInDir) < 0) {
        tgtGoalX = clampX(tgtX);
        tgtTx = 0;
      }
    }
    var peakStep = isMob ? 8 : 14;
    var recoilStep = isMob ? 10 : 18;
    var attPeakX = clampX(attGoalX + (attSide === 'hero' ? peakStep : -peakStep));
    var tgtRecoilX = clampX(tgtGoalX + recoilDir * recoilStep);

    return {
      stageWidth: sw,
      isMobile: isMob,
      centerX: Math.round(centerX),
      safeMargin: safeMargin,
      attackerTx: attTx,
      attackerPeakTx: Math.round(attPeakX - attX),
      targetTx: tgtTx,
      targetRecoilTx: Math.round(tgtRecoilX - tgtX),
      attackerFinalX: Math.round(attGoalX),
      targetFinalX: Math.round(tgtGoalX),
      clipped: (attGoalX < safeMargin || attGoalX > sw - safeMargin || tgtGoalX < safeMargin || tgtGoalX > sw - safeMargin)
    };
  }

  function activateClashSpotlight(attackerEl, targetEl) {
    if (!hasDoc) return;
    var cam = document.getElementById('stageCamera');
    var bd = ensureBackdrop();
    if (bd) bd.classList.add('active');
    if (cam && cam.classList) cam.classList.add('dd-rig-clash');
    if (_spotlightWatchdog) { clearTimeout(_spotlightWatchdog); _spotlightWatchdog = null; }
    _spotlightWatchdog = setTimeout(function () {
      _spotlightWatchdog = null;
      clearClashSpotlight(true);
    }, Math.max(380, Math.round(950 / getAnimSpeed())));

    if (attackerEl) {
      var rig = annotateUnitRig(attackerEl);
      var isHero = attackerEl.classList && attackerEl.classList.contains('hero-unit');
      var isBoss = !isHero && ((attackerEl.classList && attackerEl.classList.contains('boss-unit')) || (rig && rig.archetypeId === 'boss_colossus'));
      if (cam && cam.classList) {
        cam.classList.add(isHero ? 'clash-from-hero' : 'clash-from-enemy');
        if (isBoss) cam.classList.add('clash-heavy');
      }

      var isHealAct = !!(attackerEl.classList && attackerEl.classList.contains('act-heal-hero'));
      var isBuffAct = !!(attackerEl.classList && (attackerEl.classList.contains('act-buff-hero') || attackerEl.classList.contains('act-guard-hero')));
      var isTelegraphAct = !!(attackerEl.classList && (attackerEl.classList.contains('act-boss-phase2') || attackerEl.classList.contains('act-telegraph') || attackerEl.getAttribute('data-telegraph') === '1'));
      if (isHero && rig && rig.keyPoses) {
        var isCast = attackerEl.classList && attackerEl.classList.contains('act-cast-hero');
        var _hidAct = resolveVerifiedHeroId(attackerEl);
        var _chargePose = _own(VERIFIED_CHARGE_POSES, _hidAct);
        var poseUrl = (isHealAct || isBuffAct || isCast) && _chargePose ? _chargePose
          : (isHealAct ? RIG_ASSETS.pose_hero_cast_heal
          : (isBuffAct ? RIG_ASSETS.pose_hero_rally_buff
          : ((isCast && rig.keyPoses.cast) || rig.keyPoses.attack || null)));
        if (poseUrl) spawnKeyPoseOverlay(attackerEl, poseUrl);
        if (_hidAct && global.DDHeroMotionVfxOverhaul && typeof global.DDHeroMotionVfxOverhaul.triggerHeroAttackMotion === 'function') {
          global.DDHeroMotionVfxOverhaul.triggerHeroAttackMotion(attackerEl, _hidAct);
        }
      } else if (!isHero) {
        // P0-2: Only bespoke Boss key-poses may overlay; regular mobs keep original chibi art (never generic skeleton silhouette)
        var mobPose = (isBoss && rig && rig.poseAsset && String(rig.poseAsset).indexOf('pose_boss_') !== -1) ? rig.poseAsset : null;
        if (mobPose) spawnKeyPoseOverlay(attackerEl, mobPose);
      }

      var tgtForGeo = targetEl || (hasDoc && document.querySelector('#stageFloor .dd-unit.clash-target'));
      var floorElGeo = hasDoc && document.getElementById('stageFloor');
      var fRect = (floorElGeo && floorElGeo.getBoundingClientRect) ? floorElGeo.getBoundingClientRect() : null;
      var swGeo = (fRect && fRect.width >= 280) ? fRect.width : (hasWindow && window.innerWidth ? window.innerWidth : 1280);
      var aRect = (attackerEl && attackerEl.getBoundingClientRect) ? attackerEl.getBoundingClientRect() : null;
      var tRect = (tgtForGeo && tgtForGeo.getBoundingClientRect) ? tgtForGeo.getBoundingClientRect() : null;
      var geo = computeCenterStageClashOffsets(
        { side: isHero ? 'hero' : 'enemy', rank: _readUnitRank(attackerEl, 1), rectX: (aRect && fRect && aRect.width > 0) ? (aRect.left + aRect.width * 0.5 - fRect.left) : undefined, width: aRect ? aRect.width : undefined },
        { side: (tgtForGeo && tgtForGeo.classList && tgtForGeo.classList.contains('hero-unit')) ? 'hero' : 'enemy', rank: _readUnitRank(tgtForGeo, 1), rectX: (tRect && fRect && tRect.width > 0) ? (tRect.left + tRect.width * 0.5 - fRect.left) : undefined, width: tRect ? tRect.width : undefined },
        swGeo
      );
      if (attackerEl && attackerEl.style && attackerEl.style.setProperty) {
        attackerEl.style.setProperty('--dd-clash-tx', geo.attackerTx + 'px');
        attackerEl.style.setProperty('--dd-clash-tx-peak', geo.attackerPeakTx + 'px');
      }
      var allClashTargets = hasDoc && document.querySelectorAll ? document.querySelectorAll('#stageFloor .dd-unit.clash-target') : [];
      var targetList = [];
      if (tgtForGeo) targetList.push(tgtForGeo);
      for (var ti = 0; ti < allClashTargets.length; ti++) {
        if (allClashTargets[ti] && targetList.indexOf(allClashTargets[ti]) === -1) targetList.push(allClashTargets[ti]);
      }
      for (var tj = 0; tj < targetList.length; tj++) {
        var curTgt = targetList[tj];
        if (!curTgt || !curTgt.style || !curTgt.style.setProperty) continue;
        var curGeo = geo;
        if (curTgt !== tgtForGeo) {
          var ctRect = curTgt.getBoundingClientRect ? curTgt.getBoundingClientRect() : null;
          curGeo = computeCenterStageClashOffsets(
            { side: isHero ? 'hero' : 'enemy', rank: _readUnitRank(attackerEl, 1), rectX: (aRect && fRect && aRect.width > 0) ? (aRect.left + aRect.width * 0.5 - fRect.left) : undefined, width: aRect ? aRect.width : undefined },
            { side: (curTgt.classList && curTgt.classList.contains('hero-unit')) ? 'hero' : 'enemy', rank: _readUnitRank(curTgt, 1), rectX: (ctRect && fRect && ctRect.width > 0) ? (ctRect.left + ctRect.width * 0.5 - fRect.left) : undefined, width: ctRect ? ctRect.width : undefined },
            swGeo
          );
        }
        curTgt.style.setProperty('--dd-clash-tgt-tx', curGeo.targetTx + 'px');
        curTgt.style.setProperty('--dd-clash-tgt-recoil', curGeo.targetRecoilTx + 'px');
      }
      spawnComicImpactBurst(resolveImpactBurstAsset(attackerEl, rig, isBoss, targetEl));
    }

    var tgt = targetEl || (hasDoc && document.querySelector('#stageFloor .dd-unit.clash-target'));
    var isFriendlySupport = !!(attackerEl && tgt && attackerEl.classList && tgt.classList &&
      attackerEl.classList.contains('hero-unit') && tgt.classList.contains('hero-unit'));
    if (tgt && tgt.classList && !isFriendlySupport) {
      var trig = annotateUnitRig(tgt);
      if (tgt.classList.contains('hero-unit')) {
        if (trig && trig.keyPoses && trig.keyPoses.hurt) {
          spawnKeyPoseOverlay(tgt, trig.keyPoses.hurt);
        }
      } else {
        // M3_R47 Card 2: Never replace real monster art with generic silhouette; use original-art white flash + recoil
        try {
          tgt.classList.remove('dd-hit-flash');
          void tgt.offsetWidth;
          tgt.classList.add('dd-hit-flash');
          setTimeout(function () { try { tgt.classList.remove('dd-hit-flash'); } catch (_) {} }, 220);
        } catch (_) {}
      }
    }
  }

  function triggerHeroHurtPose(unitEl, durMs) {
    if (!hasDoc || !unitEl || !unitEl.classList || !unitEl.classList.contains('hero-unit')) return false;
    if (unitEl.classList.contains('dead') || unitEl.classList.contains('corpse')) return false;
    var hid = resolveVerifiedHeroId(unitEl);
    var hurtAsset = _own(VERIFIED_HURT_POSES, hid);
    if (!hurtAsset) return false;
    if (unitEl._ddHurtPoseTimer) { clearTimeout(unitEl._ddHurtPoseTimer); unitEl._ddHurtPoseTimer = null; }
    var ov = spawnKeyPoseOverlay(unitEl, hurtAsset);
    if (!ov) return false;
    var ms = Math.max(180, Math.round((durMs || 380) / getAnimSpeed()));
    unitEl._ddHurtPoseTimer = setTimeout(function () {
      unitEl._ddHurtPoseTimer = null;
      try {
        if (ov && ov.parentNode) ov.remove();
        var wrap = (unitEl.querySelector && unitEl.querySelector('.unit-sprite-wrap')) || unitEl;
        var activeOv = wrap && wrap.querySelector ? wrap.querySelector('.dd-rig-keypose-overlay') : null;
        if (!activeOv) restoreUnitBaseOpacity(unitEl);
      } catch (_) {}
    }, ms);
    return true;
  }

  function triggerHeroDodgePose(unitEl) {
    if (!hasDoc || !unitEl) return null;
    return spawnKeyPoseOverlay(unitEl, RIG_ASSETS.pose_hero_dodge_evade);
  }

  function triggerDeathsDoorKneel(unitEl) {
    if (!hasDoc || !unitEl) return null;
    return spawnKeyPoseOverlay(unitEl, RIG_ASSETS.pose_hero_deaths_door_kneel);
  }

  function triggerHeroSupportPose(unitEl, isBuff) {
    if (!hasDoc || !unitEl) return null;
    var hid = resolveVerifiedHeroId(unitEl);
    var _supCharge = _own(VERIFIED_CHARGE_POSES, hid);
    if (_supCharge) return spawnKeyPoseOverlay(unitEl, _supCharge);
    return spawnKeyPoseOverlay(unitEl, isBuff ? RIG_ASSETS.pose_hero_rally_buff : RIG_ASSETS.pose_hero_cast_heal);
  }

  function triggerMobTelegraphCharge(unitEl) {
    if (!hasDoc || !unitEl) return null;
    return spawnKeyPoseOverlay(unitEl, RIG_ASSETS.pose_mob_telegraph_charge);
  }

  function clearClashSpotlight(forceFull) {
    if (_spotlightWatchdog) { clearTimeout(_spotlightWatchdog); _spotlightWatchdog = null; }
    if (_resolveCrownTimer) { clearTimeout(_resolveCrownTimer); _resolveCrownTimer = null; }
    if (forceFull && _activeKeyPoseCleanups.length) {
      while (_activeKeyPoseCleanups.length) {
        var _kc = _activeKeyPoseCleanups.pop();
        try { if (_kc && _kc.timer) clearTimeout(_kc.timer); } catch (_) {}
        try { if (_kc && typeof _kc.cleanup === 'function') _kc.cleanup(); } catch (_) {}
      }
    }
    if (!hasDoc) return;
    var cam = document.getElementById('stageCamera');
    var bd = document.getElementById('ddRigSpotlightBackdrop');
    var floor = document.getElementById('stageFloor');
    if (bd) bd.classList.remove('active');
    if (cam && cam.classList) {
      cam.classList.remove('dd-rig-clash', 'clash-heavy', 'clash-from-hero', 'clash-from-enemy', 'dd-rig-resolve-zoom');
    }
    if (floor && floor.classList) {
      floor.classList.remove('dd-clash-active');
      if (floor.querySelectorAll) {
        var units = floor.querySelectorAll('.dd-unit');
        for (var i = 0; i < units.length; i++) {
          if (units[i] && units[i].classList) units[i].classList.remove('clash-attacker', 'clash-target');
          if (units[i] && units[i].style && units[i].style.removeProperty) {
            units[i].style.removeProperty('--dd-clash-tx');
            units[i].style.removeProperty('--dd-clash-tx-peak');
            units[i].style.removeProperty('--dd-clash-tgt-tx');
            units[i].style.removeProperty('--dd-clash-tgt-recoil');
          }
          var wrapEl = (units[i].querySelector && units[i].querySelector('.unit-sprite-wrap')) || units[i];
          if (units[i] && units[i]._ddHurtPoseTimer) { clearTimeout(units[i]._ddHurtPoseTimer); units[i]._ddHurtPoseTimer = null; }
          if (wrapEl && wrapEl._ddRigPoseTimer) { clearTimeout(wrapEl._ddRigPoseTimer); wrapEl._ddRigPoseTimer = null; }
          var ovs = units[i].querySelectorAll ? units[i].querySelectorAll('.dd-rig-keypose-overlay, .dd-rig-resolve-crown') : [];
          for (var j = 0; j < ovs.length; j++) { if (ovs[j] && ovs[j].remove) ovs[j].remove(); }
          restoreUnitBaseOpacity(units[i]);
        }
      }
    }
  }

  function init() {
    if (!hasDoc || document.__DD_RIG_ENGINE_INIT__) return;
    document.__DD_RIG_ENGINE_INIT__ = true;
    try {
      injectStyles();
      ensureBackdrop();

      // Explicit DDEvents subscription (zero MutationObserver)
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('combat:clash:start', function (ev) {
          activateClashSpotlight(ev && ev.attackerEl, ev && ev.targetEl);
        });
        global.DDEvents.on('combat:clash:end', function () { clearClashSpotlight(true); });
        global.DDEvents.on('combat:resolve', function (ev) {
          if (ev && ev.el) triggerResolveSpotlight(ev.el, !!ev.isVirtue);
        });
        global.DDEvents.on('combat:dodge', function (ev) {
          if (ev && ev.el && ev.el.classList && ev.el.classList.contains('hero-unit')) triggerHeroDodgePose(ev.el);
        });
        global.DDEvents.on('combat:deaths_door', function (ev) {
          if (ev && ev.el && ev.el.classList && ev.el.classList.contains('hero-unit')) triggerDeathsDoorKneel(ev.el);
        });
        global.DDEvents.on('combat:support', function (ev) {
          if (ev && ev.el) triggerHeroSupportPose(ev.el, !!(ev && ev.isBuff));
        });
        global.DDEvents.on('combat:boss_telegraph', function (ev) {
          if (ev && ev.el) triggerBossTelegraphSnap(ev.el, !!ev.unleashed);
        });
        global.DDEvents.on('combat:boss_phase2', function (ev) {
          if (ev && ev.el) { triggerMobTelegraphCharge(ev.el); triggerBossTelegraphSnap(ev.el, true); }
        });
        global.DDEvents.on('stage:rendered', function () { syncWalkOverlays(document.getElementById('heroFormation')); });
        global.DDEvents.on('combat:walk', function () { syncWalkOverlays(document.getElementById('heroFormation')); });
        global.DDEvents.on('combat:hit', function (ev) {
          if (ev && ev.el && ev.el.classList && ev.el.classList.contains('hero-unit')) {
            triggerHeroHurtPose(ev.el, ev.isCrit ? 460 : 360);
          } else if (ev && ev.el && ev.unit && ev.unit.id) {
            var _mHurt = resolveMonsterHurtAsset(ev.unit.id, ev.regionId);
            if (_mHurt) ev.el.dataset.hurtAsset = _mHurt;
          }
          if (ev && ev.unit && ev.unit.id) {
            var _gspec = resolveGroundedPoseAnimationSpec(ev.unit.id, ev.isCrit ? 'crit' : 'hurt', { baseSpec: resolvePoseAnimationSpec(ev.isCrit ? 'crit' : 'hurt') });
            if (ev.el && _gspec && _gspec.poseKey) ev.el.dataset.lastPoseSpec = _gspec.poseKey;
          }
        });
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          clearClashSpotlight(true);
        } else if (!_spotlightWatchdog) {
          var _bdCheck = document.getElementById('ddRigSpotlightBackdrop');
          if (_bdCheck && _bdCheck.classList && _bdCheck.classList.contains('active')) clearClashSpotlight(true);
        }
      });
      if (hasWindow && typeof window.addEventListener === 'function') {
        var _onRigTeardown = function () { clearClashSpotlight(true); };
        window.addEventListener('beforeunload', _onRigTeardown);
        window.addEventListener('pagehide', _onRigTeardown);
      }
    } catch (_) {}
  }

  function resolvePoseAnimationSpec(poseKey, opts) {
    var k = String(poseKey || 'idle').toLowerCase();
    var reduced = !!(opts && opts.reducedMotion);
    var SPECS = {
      idle:   { pose: 'idle', durationMs: 0, bouncePx: 0, groundedY: 0 },
      walk:   { pose: 'walk', durationMs: reduced ? 0 : 420, bouncePx: 0, groundedY: 0 },
      attack: { pose: 'attack', durationMs: reduced ? 120 : 360, bouncePx: 0, groundedY: 0 },
      skill:  { pose: 'skill', durationMs: reduced ? 140 : 420, bouncePx: 0, groundedY: 0 },
      hurt:   { pose: 'hurt', durationMs: reduced ? 120 : 380, bouncePx: 0, groundedY: 0 },
      guard:  { pose: 'guard', durationMs: reduced ? 100 : 320, bouncePx: 0, groundedY: 0 },
      dodge:  { pose: 'dodge', durationMs: reduced ? 100 : 280, bouncePx: 0, groundedY: 0 }
    };
    return Object.prototype.hasOwnProperty.call(SPECS, k) ? SPECS[k] : SPECS.idle;
  }

  function auditRigPartCoverage() {
    var walkCount = Object.keys(VERIFIED_WALK_POSES || {}).length;
    var hurtCount = Object.keys(VERIFIED_HURT_POSES || {}).length;
    var chibiCount = Object.keys(VERIFIED_CHIBI_POSES || {}).length;
    var heroMapCount = Object.keys(HERO_RIG_MAP || {}).length;
    return {
      ok: walkCount >= 15 && hurtCount >= 15 && chibiCount >= 15 && heroMapCount >= 15,
      walkCount: walkCount,
      hurtCount: hurtCount,
      chibiCount: chibiCount,
      heroMapCount: heroMapCount
    };
  }


  var GROUNDED_POSE_KINDS = { idle: 0, walk: 280, hurt: 260, guard: 340, charge: 380 };
  function resolveGroundedPoseAnimationSpec(heroId, poseKind, opts) {
    var hid = (typeof heroId === 'string' && heroId && heroId !== '__proto__' && heroId !== 'constructor') ? heroId : 'gpt_dragon';
    var kind = (typeof poseKind === 'string' && Object.prototype.hasOwnProperty.call(GROUNDED_POSE_KINDS, poseKind)) ? poseKind : 'idle';
    var reduced = !!(opts && opts.reducedMotion);
    var baseDur = GROUNDED_POSE_KINDS[kind];
    return {
      heroId: hid,
      poseKind: kind,
      groundedY: 0,
      durationMs: reduced ? Math.min(120, baseDur) : baseDur,
      assetHint: kind === 'idle' ? null : ('../assets/dd_heroes/rig_parts/pose_' + hid + '_' + kind + '.webp'),
      reducedMotion: reduced
    };
  }

  var api = {
    RIG_ASSETS: RIG_ASSETS,
    VERIFIED_CHIBI_POSES: VERIFIED_CHIBI_POSES,
    VERIFIED_WALK_POSES: VERIFIED_WALK_POSES,
    VERIFIED_HURT_POSES: VERIFIED_HURT_POSES,
    VERIFIED_CHARGE_POSES: VERIFIED_CHARGE_POSES,
    triggerHeroHurtPose: triggerHeroHurtPose,
    syncWalkOverlays: syncWalkOverlays,
    HERO_ARCHETYPES: HERO_ARCHETYPES,
    HERO_RIG_MAP: HERO_RIG_MAP,
    HERO_MOTION_PROFILES: HERO_MOTION_PROFILES,
    HERO_MOTION_NUANCES: HERO_MOTION_NUANCES,
    MONSTER_ARCHETYPES: MONSTER_ARCHETYPES,
    REGION_BOSS_PROFILES: REGION_BOSS_PROFILES,
    resolveHeroRig: resolveHeroRig,
    resolveMonsterRig: resolveMonsterRig,
    resolveMonsterHurtAsset: resolveMonsterHurtAsset,
    annotateUnitRig: annotateUnitRig,
    activateClashSpotlight: activateClashSpotlight,
    computeCenterStageClashOffsets: computeCenterStageClashOffsets,
    clearClashSpotlight: clearClashSpotlight,
    resolveImpactBurstAsset: resolveImpactBurstAsset,
    spawnComicImpactBurst: spawnComicImpactBurst,
    spawnKeyPoseOverlay: spawnKeyPoseOverlay,
    triggerResolveSpotlight: triggerResolveSpotlight,
    triggerHeroDodgePose: triggerHeroDodgePose,
    triggerDeathsDoorKneel: triggerDeathsDoorKneel,
    triggerHeroSupportPose: triggerHeroSupportPose,
    triggerMobTelegraphCharge: triggerMobTelegraphCharge,
    triggerBossTelegraphSnap: triggerBossTelegraphSnap,
    resolvePoseAnimationSpec: resolvePoseAnimationSpec,
    auditRigPartCoverage: auditRigPartCoverage,
    resolveGroundedPoseAnimationSpec: resolveGroundedPoseAnimationSpec
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDRigEngine = api;

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_onboarding_and_longpress.js === */
/* Overload Chibi-Dungeon — M5_R37
 * 1) New-save first-screen progressive disclosure (64 -> <=12 visible buttons)
 * 2) 1-Click 3-Second Quick First Encounter (#btnQuickFirstBattle)
 * 3) Unified Mobile 350ms Long-Press Detail Drawer (Skills / Sets & Gear / Boss & Units)
 */
(function (global) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DD_M5_R37_LOADED__) return;
  window.__DD_M5_R37_LOADED__ = true;

  var EXPAND_KEY = 'dd_m5r37_hamlet_expanded';
  var LONG_PRESS_MS = 350;
  var MOVE_CANCEL_PX = 10;

  var ELEM_ZH = {
    burn: '🔥灼烧', fire: '🔥灼烧', freeze: '❄️冻结', ice: '❄️冻结',
    shock: '⚡感电', thunder: '⚡感电', poison: '☠️剧毒', blight: '☠️剧毒',
    bleed: '🩸流血', sunder: '🔨破甲', curse: '🔮衰变', void: '🌀虚空'
  };

  function isEn() {
    try {
      var api = window.__DD_M5_R37_API__;
      if (api && typeof api.getGameState === 'function') {
        var g = api.getGameState();
        if (g && g.lang === 'en') return true;
      }
      var btn = document.getElementById('btnLangHamlet');
      if (btn && /(中文|中\s*$)/.test((btn.textContent || '').trim())) return true;
    } catch (_) {}
    return false;
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (document.getElementById('ddM5R37Style')) return;
    var css = [
      '/* M5_R37 Progressive Disclosure & Quick-Start Card */',
      '#ddQuickStartCard {',
      '  display: none;',
      '  margin: 8px 0 12px;',
      '  padding: 14px 16px;',
      '  border-radius: 14px;',
      '  background: linear-gradient(145deg, #1b1330 0%, #120d22 100%);',
      '  border: 1.5px solid rgba(251, 191, 36, 0.55);',
      '  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.48);',
      '  color: #f4efff;',
      '}',
      'body.dd-m5r37-onboarding #ddQuickStartCard {',
      '  display: block;',
      '}',
      'body.dd-m5r37-onboarding #secStagecoach > .section-bar,',
      'body.dd-m5r37-onboarding #hamletFacilitiesBar,',
      'body.dd-m5r37-onboarding #stagecoachGrid,',
      'body.dd-m5r37-onboarding #ddPartyPresetBar,',
      'body.dd-m5r37-onboarding #rosterGrid,',
      'body.dd-m5r37-onboarding #campHeroPathsSection,',
      'body.dd-m5r37-onboarding #graveyardSection,',
      'body.dd-m5r37-onboarding #partyDock .dock-mini-btn {',
      '  display: none !important;',
      '}',
      '.dd-qs-head {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  margin-bottom: 10px;',
      '}',
      '.dd-qs-title {',
      '  font-size: 16px;',
      '  font-weight: 900;',
      '  color: #fde68a;',
      '  letter-spacing: 0.3px;',
      '}',
      '.dd-qs-sub {',
      '  font-size: 12px;',
      '  color: #cfc4ea;',
      '  margin-top: 2px;',
      '}',
      '.dd-qs-squad {',
      '  display: grid;',
      '  grid-template-columns: repeat(4, minmax(0, 1fr));',
      '  gap: 8px;',
      '  margin: 10px 0 12px;',
      '}',
      '.dd-qs-hero {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  padding: 8px 10px;',
      '  border-radius: 10px;',
      '  background: rgba(255, 255, 255, 0.05);',
      '  border: 1px solid rgba(167, 139, 250, 0.28);',
      '  min-width: 0;',
      '}',
      '.dd-qs-hero img {',
      '  width: 38px;',
      '  height: 38px;',
      '  object-fit: contain;',
      '  flex-shrink: 0;',
      '}',
      '.dd-qs-hero-info {',
      '  min-width: 0;',
      '}',
      '.dd-qs-hero-name {',
      '  font-size: 12px;',
      '  font-weight: 800;',
      '  color: #f8f5ff;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.dd-qs-hero-role {',
      '  font-size: 10.5px;',
      '  color: #a5b4fc;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.dd-qs-actions {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  gap: 10px;',
      '  align-items: center;',
      '}',
      '#btnQuickFirstBattle {',
      '  min-height: 46px;',
      '  padding: 10px 20px;',
      '  font-size: 14px;',
      '  font-weight: 900;',
      '  border-radius: 12px;',
      '  background: linear-gradient(135deg, #f97316 0%, #ef4444 100%);',
      '  color: #ffffff;',
      '  border: 1.5px solid rgba(254, 240, 138, 0.72);',
      '  box-shadow: 0 6px 18px rgba(239, 68, 68, 0.36);',
      '  cursor: pointer;',
      '  flex: 1 1 220px;',
      '}',
      '#btnExpandHamlet {',
      '  min-height: 46px;',
      '  padding: 10px 16px;',
      '  font-size: 13px;',
      '  font-weight: 800;',
      '  border-radius: 12px;',
      '  background: rgba(255, 255, 255, 0.08);',
      '  color: #e9d5ff;',
      '  border: 1px solid rgba(196, 181, 253, 0.42);',
      '  cursor: pointer;',
      '  flex: 0 1 auto;',
      '}',
      '@media (max-width: 640px) {',
      '  .dd-qs-squad {',
      '    grid-template-columns: repeat(2, minmax(0, 1fr));',
      '    gap: 6px;',
      '  }',
      '  #ddQuickStartCard {',
      '    padding: 12px;',
      '  }',
      '  #btnQuickFirstBattle, #btnExpandHamlet {',
      '    width: 100%;',
      '    flex: 1 1 100%;',
      '  }',
      '}',
      '@media (max-height: 430px) {',
      '  #ddQuickStartCard {',
      '    padding: 8px 12px;',
      '    margin: 4px 0 6px;',
      '  }',
      '  .dd-qs-squad {',
      '    margin: 6px 0 8px;',
      '  }',
      '  .dd-qs-hero {',
      '    padding: 4px 6px;',
      '  }',
      '  .dd-qs-hero img {',
      '    width: 26px;',
      '    height: 26px;',
      '  }',
      '}',
      '/* M5_R37 Unified 350ms Long-Press Bottom Detail Drawer */',
      '#ddLongPressBackdrop {',
      '  position: fixed;',
      '  inset: 0;',
      '  z-index: 10890;',
      '  background: rgba(6, 4, 14, 0.62);',
      '  display: none;',
      '}',
      '#ddLongPressBackdrop.open {',
      '  display: block;',
      '}',
      '#ddLongPressDrawer {',
      '  position: fixed;',
      '  left: 50%;',
      '  bottom: 0;',
      '  transform: translate(-50%, 105%);',
      '  width: min(560px, 100vw);',
      '  max-height: 72dvh;',
      '  overflow-y: auto;',
      '  z-index: 10900;',
      '  background: #140f24;',
      '  border-top: 2px solid rgba(251, 191, 36, 0.72);',
      '  border-left: 1px solid rgba(167, 139, 250, 0.32);',
      '  border-right: 1px solid rgba(167, 139, 250, 0.32);',
      '  border-radius: 18px 18px 0 0;',
      '  padding: 14px 16px calc(18px + env(safe-area-inset-bottom, 0px));',
      '  color: #f5f0ff;',
      '  box-shadow: 0 -14px 36px rgba(0, 0, 0, 0.78);',
      '  transition: transform 0.18s ease-out;',
      '  box-sizing: border-box;',
      '}',
      '#ddLongPressDrawer.open {',
      '  transform: translate(-50%, 0);',
      '}',
      '.dd-lpd-head {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px;',
      '  margin-bottom: 10px;',
      '}',
      '.dd-lpd-kind {',
      '  display: inline-block;',
      '  padding: 2px 8px;',
      '  border-radius: 999px;',
      '  font-size: 11px;',
      '  font-weight: 800;',
      '  background: rgba(251, 191, 36, 0.18);',
      '  border: 1px solid rgba(251, 191, 36, 0.52);',
      '  color: #fde68a;',
      '  margin-bottom: 4px;',
      '}',
      '.dd-lpd-title {',
      '  font-size: 16px;',
      '  font-weight: 900;',
      '  color: #ffffff;',
      '}',
      '#btnCloseLongPressDrawer {',
      '  min-width: 44px;',
      '  min-height: 44px;',
      '  border-radius: 10px;',
      '  background: rgba(255, 255, 255, 0.08);',
      '  border: 1px solid rgba(255, 255, 255, 0.22);',
      '  color: #f8f5ff;',
      '  font-size: 16px;',
      '  font-weight: 800;',
      '  cursor: pointer;',
      '  flex-shrink: 0;',
      '}',
      '.dd-lpd-chips {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  gap: 6px;',
      '  margin-bottom: 10px;',
      '}',
      '.dd-lpd-chip {',
      '  padding: 3px 9px;',
      '  border-radius: 999px;',
      '  font-size: 11.5px;',
      '  font-weight: 700;',
      '  background: rgba(139, 92, 246, 0.18);',
      '  border: 1px solid rgba(167, 139, 250, 0.42);',
      '  color: #e9d5ff;',
      '}',
      '.dd-lpd-body {',
      '  font-size: 13px;',
      '  line-height: 1.58;',
      '  color: #e2dcf7;',
      '  white-space: pre-line;',
      '}',
      '.dd-lpd-extra {',
      '  margin-top: 10px;',
      '  padding: 9px 11px;',
      '  border-radius: 10px;',
      '  background: rgba(251, 191, 36, 0.08);',
      '  border: 1px solid rgba(251, 191, 36, 0.34);',
      '  font-size: 12px;',
      '  line-height: 1.5;',
      '  color: #fef3c7;',
      '  white-space: pre-line;',
      '}',
      '.dd-lpd-hint {',
      '  margin-top: 10px;',
      '  font-size: 11px;',
      '  color: #a79bc4;',
      '}'
    ].join('\n');
    var style = document.createElement('style');
    style.id = 'ddM5R37Style';
    style.textContent = css;
    document.head.appendChild(style);
  }

  /* =========================================================================
   * PART 1: NEW-SAVE FIRST-SCREEN PROGRESSIVE DISCLOSURE + 1-CLICK 3S BATTLE
   * ========================================================================= */
  function isFreshOnboarding() {
    try {
      if (localStorage.getItem(EXPAND_KEY) === '1') return false;
    } catch (_) {}
    try {
      var api = window.__DD_M5_R37_API__;
      var g = api && typeof api.getGameState === 'function' ? api.getGameState() : null;
      if (g) {
        if (g.exp) return false;
        if ((g.week || 1) > 1) return false;
        if (g.clearedRegions && Object.keys(g.clearedRegions).length > 0) return false;
        if (g.stats && ((g.stats.battlesWon || 0) > 0 || (g.stats.runsCompleted || 0) > 0)) return false;
      }
    } catch (_) {}
    return true;
  }

  function renderQuickStartCard() {
    var sec = document.getElementById('secStagecoach');
    if (!sec) return;
    var card = document.getElementById('ddQuickStartCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'ddQuickStartCard';
      card.setAttribute('role', 'region');
      card.setAttribute('aria-label', '新手快速出征');
      sec.insertBefore(card, sec.firstChild);
    }

    var en = isEn();
    var heroes = [];
    try {
      var api = window.__DD_M5_R37_API__;
      var g = api && typeof api.getGameState === 'function' ? api.getGameState() : null;
      if (g && Array.isArray(g.partyUids) && Array.isArray(g.roster)) {
        heroes = g.partyUids.map(function (uid) {
          return g.roster.find(function (h) { return h.uid === uid; });
        }).filter(Boolean);
      }
    } catch (_) {}

    var squadHtml = heroes.slice(0, 4).map(function (h) {
      var def = (window.DD_HERO_BY_ID && window.DD_HERO_BY_ID[h.id]) || (window.DDHeroesDB && window.DDHeroesDB.DD_HERO_BY_ID && window.DDHeroesDB.DD_HERO_BY_ID[h.id]) || {};
      var name = en ? (h.en_name || def.en_name || h.zh_name || def.zh_name || 'Hero') : (h.zh_name || def.zh_name || '先锋英雄');
      var role = en ? (h.classEn || def.classEn || h.classZh || 'Vanguard') : (h.classZh || def.classZh || '先锋');
      var rawSprite = h.sprite || def.sprite || '';
      var imgSrc = '';
      if (rawSprite && typeof window.__DD_RESOLVE_ASSET__ === 'function') {
        imgSrc = window.__DD_RESOLVE_ASSET__(rawSprite);
      } else if (rawSprite) {
        imgSrc = rawSprite;
      }
      var imgTag = imgSrc ? '<img src="' + escHtml(imgSrc) + '" alt="' + escHtml(name) + '">' : '';
      return '<div class="dd-qs-hero">' + imgTag +
        '<div class="dd-qs-hero-info">' +
          '<div class="dd-qs-hero-name">' + escHtml(name) + '</div>' +
          '<div class="dd-qs-hero-role">' + escHtml(role) + '</div>' +
        '</div></div>';
    }).join('');

    card.innerHTML =
      '<div class="dd-qs-head">' +
        '<div>' +
          '<div class="dd-qs-title">' + (en ? '⚡ 4-Hero Vanguard Ready · Jump Into First Combat' : '⚡ 4 人先锋小队已就位 · 3 秒直通首场实战') + '</div>' +
          '<div class="dd-qs-sub">' + (en ? 'Zero prep needed for your first delve. Long-press any skill, set, or Boss for 350ms in battle to inspect full mechanics.' : '首战已自动配齐 4 人小队与补给，战斗中长按任意技能 / 套装 / Boss 0.35 秒可随时查看中文机制详情。') + '</div>' +
        '</div>' +
      '</div>' +
      (squadHtml ? '<div class="dd-qs-squad">' + squadHtml + '</div>' : '') +
      '<div class="dd-qs-actions">' +
        '<button type="button" id="btnQuickFirstBattle">' + (en ? '⚡ 1-Click 3s First Encounter' : '⚡ 1 键 3 秒直通首场遭遇战') + '</button>' +
        '<button type="button" id="btnExpandHamlet">' + (en ? '🏛️ Expand Full Hamlet' : '🏛️ 展开完整主城') + '</button>' +
      '</div>';

    var btnGo = document.getElementById('btnQuickFirstBattle');
    if (btnGo) {
      btnGo.onclick = function () {
        triggerQuickFirstBattle();
      };
    }
    var btnExp = document.getElementById('btnExpandHamlet');
    if (btnExp) {
      btnExp.onclick = function () {
        expandHamlet(true);
      };
    }
  }

  function applyOnboardingState() {
    var active = isFreshOnboarding();
    if (active) {
      document.body.classList.add('dd-m5r37-onboarding');
      renderQuickStartCard();
    } else {
      document.body.classList.remove('dd-m5r37-onboarding');
    }
    return active;
  }

  function expandHamlet(persistFlag) {
    if (persistFlag !== false) {
      try { localStorage.setItem(EXPAND_KEY, '1'); } catch (_) {}
    }
    document.body.classList.remove('dd-m5r37-onboarding');
    return true;
  }

  function triggerQuickFirstBattle() {
    var api = window.__DD_M5_R37_API__;
    if (api && typeof api.launchQuickFirstBattle === 'function') {
      try { localStorage.setItem(EXPAND_KEY, '1'); } catch (_) {}
      document.body.classList.remove('dd-m5r37-onboarding');
      return api.launchQuickFirstBattle();
    }
    var tabExp = document.getElementById('tabExpedition');
    if (tabExp) tabExp.click();
    var launch = document.querySelector('#regionMapGrid [data-launch]');
    if (launch) launch.click();
    return false;
  }

  function wireAutoExpandTriggers() {
    ['tabBlacksmith', 'tabPrepHub', 'tabCodex'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && !el.dataset.m5r37ExpandBound) {
        el.dataset.m5r37ExpandBound = '1';
        el.addEventListener('click', function () {
          expandHamlet(true);
        });
      }
    });
    var langBtn = document.getElementById('btnLangHamlet');
    if (langBtn && !langBtn.dataset.m5r37LangBound) {
      langBtn.dataset.m5r37LangBound = '1';
      langBtn.addEventListener('click', function () {
        setTimeout(function () {
          if (document.body.classList.contains('dd-m5r37-onboarding')) renderQuickStartCard();
        }, 60);
      });
    }
  }

  /* =========================================================================
   * PART 2: UNIFIED MOBILE 350ms LONG-PRESS DETAIL DRAWER
   * ========================================================================= */
  var _lpTimer = null;
  var _lpStartX = 0;
  var _lpStartY = 0;
  var _lpTarget = null;
  var _lpFired = false;
  var _suppressClickUntil = 0;

  var LONG_PRESS_SELECTOR = [
    '#hudSkillRow [data-sk]',
    '.dd-skill-btn[data-sk]',
    '#enemyFormation .dd-unit',
    '#heroFormation .dd-unit',
    '.dd-unit',
    '.pd-slot',
    '.bs-slot',
    '.gear-card',
    '.dd-mech-badge',
    '.dd-mech-boss',
    '#heroActiveSets',
    '.set-badge',
    '.st-vfx-badge'
  ].join(',');

  function ensureDrawerDom() {
    var bd = document.getElementById('ddLongPressBackdrop');
    var dr = document.getElementById('ddLongPressDrawer');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'ddLongPressBackdrop';
      bd.onclick = closeLongPressDrawer;
      document.body.appendChild(bd);
    }
    if (!dr) {
      dr = document.createElement('aside');
      dr.id = 'ddLongPressDrawer';
      dr.setAttribute('role', 'dialog');
      dr.setAttribute('aria-modal', 'true');
      dr.setAttribute('aria-label', '机制详情抽屉');
      document.body.appendChild(dr);
    }
    return { bd: bd, dr: dr };
  }

  function closeLongPressDrawer() {
    var bd = document.getElementById('ddLongPressBackdrop');
    var dr = document.getElementById('ddLongPressDrawer');
    if (bd) bd.classList.remove('open');
    if (dr) dr.classList.remove('open');
  }

  function openLongPressDrawer(payload) {
    if (!payload || !payload.title) return false;
    var dom = ensureDrawerDom();
    var en = isEn();
    var chipsHtml = (payload.chips || []).filter(Boolean).map(function (c) {
      return '<span class="dd-lpd-chip">' + escHtml(c) + '</span>';
    }).join('');
    var extraHtml = payload.extra
      ? '<div class="dd-lpd-extra">' + escHtml(payload.extra) + '</div>'
      : '';
    dom.dr.innerHTML =
      '<div class="dd-lpd-head">' +
        '<div>' +
          '<div class="dd-lpd-kind">' + escHtml(payload.kind || (en ? 'Detail' : '机制详情')) + '</div>' +
          '<div class="dd-lpd-title">' + escHtml(payload.title) + '</div>' +
        '</div>' +
        '<button type="button" id="btnCloseLongPressDrawer" aria-label="关闭">✕</button>' +
      '</div>' +
      (chipsHtml ? '<div class="dd-lpd-chips">' + chipsHtml + '</div>' : '') +
      '<div class="dd-lpd-body">' + escHtml(payload.body || '') + '</div>' +
      extraHtml +
      '<div class="dd-lpd-hint">' + (en ? 'Tap outside or ✕ to close · Long-press never triggers accidental casts' : '点击空白处或 ✕ 关闭 · 长按查看不会误触施法或卸装') + '</div>';

    var closeBtn = document.getElementById('btnCloseLongPressDrawer');
    if (closeBtn) closeBtn.onclick = closeLongPressDrawer;

    dom.bd.classList.add('open');
    dom.dr.classList.add('open');
    return true;
  }

  function resolveSkillDetail(el) {
    var skId = el.getAttribute('data-sk') || '';
    var en = isEn();
    var api = window.__DD_M5_R37_API__;
    var c = api && typeof api.getLiveCombat === 'function' ? api.getLiveCombat() : null;
    var ownerHero = null;
    var sk = null;
    if (c && Array.isArray(c.heroes)) {
      for (var i = 0; i < c.heroes.length; i++) {
        var h = c.heroes[i];
        if (h && Array.isArray(h.skills)) {
          var found = h.skills.find(function (s) { return s.id === skId; });
          if (found) { ownerHero = h; sk = found; break; }
        }
      }
    }
    var nmEl = el.querySelector('.sk-nm');
    var fallbackTitle = (nmEl && nmEl.textContent && nmEl.textContent.trim()) || (en ? 'Combat Skill' : '战斗技能');
    var title = sk ? (en ? (sk.en_name || sk.name || fallbackTitle) : (sk.name || sk.zh_name || fallbackTitle)) : fallbackTitle;

    var chips = [];
    if (ownerHero && (ownerHero.zh_name || ownerHero.name)) {
      chips.push(ownerHero.zh_name || ownerHero.name);
    }
    if (sk) {
      if (sk.dmgMax > 0) chips.push((en ? 'DMG ' : '基础伤害 ') + (sk.dmgMin || 0) + '-' + sk.dmgMax);
      else if (sk.healMax > 0) chips.push((en ? 'HEAL ' : '治疗 ') + (sk.healMin || 0) + '-' + sk.healMax);
      if (sk.acc != null) chips.push((en ? 'ACC ' : '精准 ') + sk.acc);
      if (sk.crit) chips.push((en ? 'CRIT +' : '暴击 +') + sk.crit + '%');
      if (sk.element && ELEM_ZH[sk.element]) chips.push(ELEM_ZH[sk.element]);
      if (Array.isArray(sk.fromRanks)) chips.push((en ? 'From R' : '施放位 ') + sk.fromRanks.join('/'));
      if (Array.isArray(sk.targetRanks)) chips.push((en ? 'Hit R' : '目标位 ') + sk.targetRanks.join('/'));
      if (sk.cooldown) chips.push('CD ' + sk.cooldown + (en ? 'T' : '回合'));
    }

    var body = '';
    if (sk) {
      body = en ? (sk.en_desc || sk.desc || '') : (sk.desc || sk.zh_desc || '');
    }
    if (!body) {
      body = el.getAttribute('title') || el.getAttribute('aria-label') || fallbackTitle;
    }

    var extraParts = [];
    if (ownerHero && ownerHero.evoBranch && window.DD_HERO_EVO_MATRIX && window.DD_HERO_EVO_MATRIX[ownerHero.id]) {
      var evo = window.DD_HERO_EVO_MATRIX[ownerHero.id];
      var br = evo && evo.branches && evo.branches[ownerHero.evoBranch];
      if (br) {
        extraParts.push((en ? 'Doctrine: ' : '二阶质变流派：') + (en ? (br.en_name || br.name) : (br.zh_name || br.name)) + ' — ' + (en ? (br.en_desc || br.desc || '') : (br.zh_desc || br.desc || '')));
      }
    }
    var fm = document.getElementById('ddFormulaStrip');
    if (fm && fm.textContent && fm.textContent.trim()) {
      extraParts.push((en ? 'Live Formula: ' : '实时伤害/机制核算：') + fm.textContent.trim().replace(/\s+/g, ' '));
    }

    return {
      kind: en ? '⚔️ Skill Detail (350ms Long-Press)' : '⚔️ 战斗技能详情（长按）',
      title: title,
      chips: chips,
      body: body || (en ? 'Tactical combat skill.' : '战术战斗技能。'),
      extra: extraParts.join('\n')
    };
  }

  function resolveUnitDetail(el) {
    var en = isEn();
    var uid = el.getAttribute('data-uid') || '';
    var isEnemy = !!el.closest('#enemyFormation');
    var api = window.__DD_M5_R37_API__;
    var c = api && typeof api.getLiveCombat === 'function' ? api.getLiveCombat() : null;
    var unit = null;
    if (c) {
      var pool = isEnemy ? (c.enemies || []) : (c.heroes || []);
      if (uid) unit = pool.find(function (u) { return u.uid === uid || u.id === uid; });
      if (!unit) {
        var siblings = Array.from(el.parentElement ? el.parentElement.querySelectorAll('.dd-unit') : []);
        var idx = siblings.indexOf(el);
        if (idx >= 0 && pool[idx]) unit = pool[idx];
      }
    }

    var domName = ((el.querySelector('.unit-name, .dd-u-name, .u-name') || {}).textContent || '').trim();
    var title = unit
      ? (en ? (unit.en_name || unit.zh_name || unit.name || domName) : (unit.zh_name || unit.name || domName))
      : (domName || (isEnemy ? (en ? 'Enemy Unit' : '敌方单位') : (en ? 'Ally Hero' : '我方英雄')));

    var chips = [];
    var bodyLines = [];
    var extraLines = [];

    if (unit) {
      var maxHp = unit.maxHp || (unit.stats && unit.stats.maxHp) || 1;
      chips.push('HP ' + Math.round(unit.hp || 0) + '/' + Math.round(maxHp));
      if (unit.tempShield > 0) chips.push((en ? 'Shield ' : '护盾 ') + Math.round(unit.tempShield));
      if (!isEnemy && unit.stress != null) chips.push((en ? 'Stress ' : '压力 ') + Math.round(unit.stress) + '/200');
      if (unit.spd != null) chips.push('SPD ' + unit.spd);
      if (unit.prot) chips.push((en ? 'PROT ' : '护甲 ') + Math.round(unit.prot * 100) + '%');
      if (unit.isBoss) chips.push(en ? '👑 BOSS' : '👑 关底 Boss');

      var stList = [];
      if (Array.isArray(unit.dots) && unit.dots.length) {
        unit.dots.forEach(function (d) {
          stList.push((ELEM_ZH[d.type] || d.type) + ' ' + (d.dmg || 0) + '/T(' + (d.dur || 1) + 'T)');
        });
      }
      if (Array.isArray(unit.elements) && unit.elements.length) {
        unit.elements.forEach(function (e) { stList.push(ELEM_ZH[e] || e); });
      }
      if (stList.length) {
        bodyLines.push((en ? 'Active Statuses: ' : '当前状态：') + stList.join(' · '));
      } else {
        bodyLines.push(en ? 'No active debuffs or buffs.' : '当前无异常或增益状态。');
      }

      if (unit.isBoss || unit.bossArchetype || unit.telegraphZh) {
        var tele = unit.telegraphZh || (unit.pendingTelegraph && unit.pendingTelegraph.zh) || '';
        if (tele) extraLines.push((en ? 'Boss Telegraph: ' : '⚠️ Boss 蓄力预告与反制：') + tele);
        if (window.DD_BOSS_AI_MECHS && typeof window.DD_BOSS_AI_MECHS.describeBossForUi === 'function') {
          try {
            var bInfo = window.DD_BOSS_AI_MECHS.describeBossForUi(unit);
            if (bInfo && (bInfo.telegraphZh || bInfo.summaryZh)) extraLines.push(bInfo.telegraphZh || bInfo.summaryZh);
          } catch (_) {}
        }
        if (window.DD_M5_R13_APEX_BOSS && typeof window.DD_M5_R13_APEX_BOSS.getApexSummaryZh === 'function') {
          try {
            var apex = window.DD_M5_R13_APEX_BOSS.getApexSummaryZh(unit.id);
            if (apex) extraLines.push('👑 ' + apex);
          } catch (_) {}
        }
      }
    } else {
      bodyLines.push((el.innerText || '').trim().replace(/\s+/g, ' '));
    }

    return {
      kind: isEnemy
        ? (unit && unit.isBoss ? (en ? '👑 Boss Mechanics (Long-Press)' : '👑 Boss 机制与反制（长按）') : (en ? '👹 Enemy Unit (Long-Press)' : '👹 敌方情报（长按）'))
        : (en ? '🛡️ Ally Hero (Long-Press)' : '🛡️ 我方英雄状态（长按）'),
      title: title,
      chips: chips,
      body: bodyLines.join('\n'),
      extra: extraLines.join('\n')
    };
  }

  function resolveGearOrMechDetail(el) {
    var en = isEn();
    var title = el.getAttribute('data-mech-title') ||
      el.getAttribute('data-item-name') ||
      ((el.querySelector('.pd-slot-item, .gear-name, strong, b') || {}).textContent || '').trim() ||
      (el.innerText || '').trim().split('\n')[0] ||
      (en ? 'Equipment / Set Mechanic' : '装备与套装机制');

    var desc = el.getAttribute('data-mech-desc') ||
      el.getAttribute('data-tip') ||
      el.getAttribute('title') ||
      (el.innerText || '').trim();

    var chips = [];
    if (el.classList.contains('dd-mech-boss')) chips.push(en ? 'Boss Mechanic' : 'Boss 专属机制');
    else if (el.classList.contains('pd-slot') || el.classList.contains('bs-slot') || el.classList.contains('gear-card')) chips.push(en ? 'Equipment & Set' : '装备 / 套装词条');
    else if (el.classList.contains('st-vfx-badge')) chips.push(en ? 'Status Effect' : '战斗状态');
    else chips.push(en ? 'Set / Synergy' : '套装共鸣');

    var extra = '';
    var setId = el.getAttribute('data-set-id') || '';
    if (setId && window.DD_SET_MECHS && typeof window.DD_SET_MECHS.describeSetZh === 'function') {
      try { extra = window.DD_SET_MECHS.describeSetZh(setId) || ''; } catch (_) {}
    }

    return {
      kind: en ? '🧩 Gear / Set / Status (Long-Press)' : '🧩 装备 / 套装 / 状态详情（长按）',
      title: title,
      chips: chips,
      body: desc || (en ? 'Inspect full item and set bonus details.' : '查看完整装备词条与套装触发机制。'),
      extra: extra
    };
  }

  function resolveTargetPayload(target) {
    if (!target) return null;
    if (target.matches('#hudSkillRow [data-sk], .dd-skill-btn[data-sk]')) {
      return resolveSkillDetail(target);
    }
    if (target.matches('.dd-unit')) {
      return resolveUnitDetail(target);
    }
    return resolveGearOrMechDetail(target);
  }

  function cancelLongPress() {
    if (_lpTimer) {
      clearTimeout(_lpTimer);
      _lpTimer = null;
    }
    _lpTarget = null;
  }

  function bindLongPressHandlers() {
    if (document.documentElement.dataset.m5r37LpBound) return;
    document.documentElement.dataset.m5r37LpBound = '1';

    document.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      var matched = e.target && e.target.closest ? e.target.closest(LONG_PRESS_SELECTOR) : null;
      if (!matched) return;
      cancelLongPress();
      _lpFired = false;
      _lpTarget = matched;
      _lpStartX = e.clientX || 0;
      _lpStartY = e.clientY || 0;

      _lpTimer = setTimeout(function () {
        _lpTimer = null;
        if (!_lpTarget) return;
        var payload = resolveTargetPayload(_lpTarget);
        if (payload && openLongPressDrawer(payload)) {
          _lpFired = true;
          _suppressClickUntil = Date.now() + 500;
          try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {}
        }
      }, LONG_PRESS_MS);
    }, true);

    document.addEventListener('pointermove', function (e) {
      if (!_lpTimer) return;
      var dx = (e.clientX || 0) - _lpStartX;
      var dy = (e.clientY || 0) - _lpStartY;
      if (Math.hypot(dx, dy) > MOVE_CANCEL_PX) {
        cancelLongPress();
      }
    }, true);

    document.addEventListener('pointerup', cancelLongPress, true);
    document.addEventListener('pointercancel', cancelLongPress, true);

    document.addEventListener('click', function (e) {
      if (_lpFired || Date.now() < _suppressClickUntil) {
        _lpFired = false;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    }, true);

    document.addEventListener('contextmenu', function (e) {
      if (_lpTimer || _lpFired || Date.now() < _suppressClickUntil) {
        e.preventDefault();
      }
    }, true);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeLongPressDrawer();
    });
  }

  function init() {
    injectStyles();
    applyOnboardingState();
    wireAutoExpandTriggers();
    bindLongPressHandlers();
  }

  window.DDOnboardingAndLongPress = {
    LONG_PRESS_MS: LONG_PRESS_MS,
    isFreshOnboarding: isFreshOnboarding,
    applyOnboardingState: applyOnboardingState,
    expandHamlet: expandHamlet,
    triggerQuickFirstBattle: triggerQuickFirstBattle,
    openLongPressDrawer: openLongPressDrawer,
    closeLongPressDrawer: closeLongPressDrawer,
    resolveTargetPayload: resolveTargetPayload
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 40); });
  } else {
    setTimeout(init, 40);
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
    { id: 'ruins', zh_name: '极北霜林 · 黑森冰原', en_name: 'Northern Frost · Blackwood Wastes' },
    { id: 'weald', zh_name: '暗影密林 · 腐化荆棘', en_name: 'Celtic Mists · Blighted Thorns' },
    { id: 'warrens', zh_name: '赤炎火山 · 熔核坑道', en_name: 'Hades Caldera · Molten Tunnels' },
    { id: 'cove', zh_name: '幽冥海渊 · 沉船回廊', en_name: 'Ancient Cradle · Sunken Halls' },
    { id: 'courtyard', zh_name: '猩红庭院 · 永夜回廊', en_name: 'Yomi Hyakki · Crimson Courtyard' },
    { id: 'farmstead', zh_name: '星界裂隙 · 碎星残垣', en_name: 'Mesoamerica Eclipse · Astral Rift' },
    { id: 'darkest', zh_name: '终末神殿 · 虚空王座', en_name: "R'lyeh Abyss · Void Throne" }
  ];

  var DEFAULT_HEROES = [
    { id: 'gpt_dragon', zh_name: 'GPT 龙娘', classZh: '前排 · 防御龙' },
    { id: 'mistral_baguette', zh_name: 'Mistral 法棍猫猫', classZh: '剑士' },
    { id: 'sd_seed', zh_name: 'SD 豆包娘', classZh: '异常 · 控制' },
    { id: 'minimax_conch', zh_name: 'MiniMax 海螺娘', classZh: '减压 · 辅助' },
    { id: 'claude_flame', zh_name: 'Claude 烈焰巫女', classZh: '元素 · 爆发' },
    { id: 'grok_vamp', zh_name: 'Grok 血族领主', classZh: '吸血 · 突袭' },
    { id: 'gemini_cat', zh_name: 'Gemini 星猫刺客', classZh: '连击 · 暴击' },
    { id: 'ds_whale', zh_name: 'DeepSeek 深渊鲸', classZh: '重装 · 护盾' }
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
      squad.push({ id: pick.id, zh_name: pick.zh_name || pick.name || pick.id });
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
    } catch (_) {}
    return null;
  }

  function encodeBuildShareCode(stateOpt) {
    var g = stateOpt || getLiveGameState();
    if (!g || !Array.isArray(g.roster)) {
      return { ok: false, error: '当前无可用小队状态' };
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
      heroNames.push(h.zh_name || h.id);
    }
    if (!party.length) return { ok: false, error: '队伍为空，无法生成构筑码' };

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
      summaryZh: '4人构筑：' + heroNames.join(' / ') + '（第 ' + payload.w + ' 周）'
    };
  }

  function decodeBuildShareCode(codeStr) {
    var raw = String(codeStr || '').trim();
    if (!raw || raw.indexOf(BUILD_PREFIX) !== 0) {
      return { ok: false, error: '构筑码格式无效（需以 OCD1- 开头）' };
    }
    var rest = raw.slice(BUILD_PREFIX.length);
    var dash = rest.indexOf('-');
    if (dash !== 8) return { ok: false, error: '构筑码校验头损坏' };
    var chk = rest.slice(0, 8);
    var b64 = rest.slice(9).replace(/\s+/g, '');
    if (fnv1aHex(b64) !== chk) {
      return { ok: false, error: '构筑码校验和不匹配，请检查是否复制完整' };
    }
    try {
      var parsed = JSON.parse(base64UrlToStr(b64));
      if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.p) || !parsed.p.length) {
        return { ok: false, error: '构筑码数据结构不完整' };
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
        return (byId[m.id] && byId[m.id].zh_name) || m.id;
      });
      return {
        ok: true,
        build: { v: 1, w: Number(parsed.w) || 1, d: String(parsed.d || ''), r: String(parsed.r || 'ruins'), p: cleanParty },
        heroNames: names,
        summaryZh: '已解析构筑：' + names.join(' / ')
      };
    } catch (err) {
      return { ok: false, error: '构筑码解析失败：' + String(err && err.message || err) };
    }
  }

  function applyBuildShareCode(codeStr) {
    var dec = decodeBuildShareCode(codeStr);
    if (!dec.ok) return dec;
    var g = getLiveGameState();
    if (!g || !Array.isArray(g.roster)) return { ok: false, error: '游戏状态尚未就绪' };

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
      summaryZh: '✅ 已导入构筑（匹配 ' + matchedCount + '/' + dec.build.p.length + ' 名在营英雄）：' + dec.heroNames.join(' / ')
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

    // 2. Header Banner
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    ctx.fillText('⚔️ 无限超载 · Q版暗黑地牢', 44, 78);

    ctx.fillStyle = '#c4b5fd';
    ctx.font = '600 15px system-ui, -apple-system, sans-serif';
    ctx.fillText('UTC 每日固定种子战报 · ' + daily.dateKey + ' · ' + daily.seedCode, 44, 108);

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
    ctx.fillText('今日词缀：' + daily.mutator.nameZh + '  [' + daily.diffZh + ']', 60, 178);
    ctx.fillStyle = '#f3e8ff';
    ctx.font = '500 14px system-ui, -apple-system, sans-serif';
    ctx.fillText('区域：' + daily.regionNameZh, 60, 204);
    ctx.fillStyle = '#d8b4fe';
    ctx.fillText(daily.mutator.descZh, 60, 226);

    // 4. KPI Stats Row (3 cards)
    var kpis = [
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
    ctx.fillText('🛡️ 4 人远征出战编队与流派', 44, 372);

    var uids = Array.isArray(g.partyUids) && g.partyUids.length ? g.partyUids : [];
    var squad = uids.map(function (u) {
      return Array.isArray(g.roster) ? g.roster.find(function (x) { return x.uid === u; }) : null;
    }).filter(Boolean);
    if (!squad.length) squad = daily.featuredSquad;

    for (var s = 0; s < 4; s++) {
      var hy = 390 + s * 86;
      var hero = squad[s] || { zh_name: '待命位', classZh: '自由编队' };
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
      ctx.fillText(hero.zh_name || hero.id || '英雄', 114, hy + 34);

      ctx.fillStyle = '#a5b4fc';
      ctx.font = '500 13px system-ui, -apple-system, sans-serif';
      var subLine = (hero.classZh || '远征先锋') +
        (hero.level != null ? (' · Lv.' + hero.level) : '') +
        (hero.evoBranch ? (' · 质变:' + (hero.evoBranch === 'branchA' ? '分支A' : '分支B')) : '');
      ctx.fillText(subLine, 114, hy + 56);
    }

    // 6. Build Share Code & Deterministic Visual Fingerprint Grid
    ctx.fillStyle = 'rgba(15, 10, 30, 0.92)';
    ctx.fillRect(44, 754, W - 88, 152);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.strokeRect(44, 754, W - 88, 152);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
    ctx.fillText('🔗 构筑分享码（游戏内“远征”一键导入）', 60, 784);

    ctx.fillStyle = '#e9d5ff';
    ctx.font = '600 12px monospace';
    var shortDisplay = buildCode.length > 42 ? (buildCode.slice(0, 42) + '...') : buildCode;
    ctx.fillText(shortDisplay, 60, 812);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 12.5px system-ui, -apple-system, sans-serif';
    ctx.fillText('扫描/复制同款种子与构筑，挑战今日 UTC 榜单！', 60, 844);
    ctx.fillText('Overload · Chibi Dark Dungeon · 9:16 战报长图', 60, 872);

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
    var _en = (global.G && global.G.lang === 'en') || (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en');
    modal.style.display = 'flex';
    modal.innerHTML =
      '<div style="max-width:400px;width:100%;max-height:92dvh;overflow-y:auto;background:#16102b;border:1.5px solid rgba(251,191,36,0.65);border-radius:16px;padding:14px;color:#f8f5ff;box-sizing:border-box;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">' +
          '<strong style="color:#fde68a;font-size:15px;">' + (_en ? '📸 9:16 Battle Report Card' : '📸 9:16 战报分享长图') + '</strong>' +
          '<button type="button" id="btnCloseShareCard" class="q-btn q-btn-coral" style="min-width:44px;min-height:44px;">✕</button>' +
        '</div>' +
        '<img id="ddShareCardImg" src="' + dataUrl + '" alt="' + (_en ? '9:16 Battle Report Card' : '9:16 战报长图') + '" style="width:100%;height:auto;border-radius:10px;border:1px solid rgba(167,139,250,0.4);display:block;margin-bottom:10px;">' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<a id="btnDownloadSharePng" href="' + dataUrl + '" download="overload_dd_report_' + daily.dateKey.replace(/-/g, '') + '.png" class="q-btn q-btn-gold" style="flex:1 1 160px;text-align:center;text-decoration:none;min-height:44px;display:inline-flex;align-items:center;justify-content:center;">' + (_en ? '💾 Download PNG Card' : '💾 下载 PNG 战报图') + '</a>' +
          '<button type="button" id="btnCopyCodeFromModal" class="q-btn" style="flex:1 1 130px;min-height:44px;">' + (_en ? '🔗 Copy Build Code' : '🔗 复制构筑码') + '</button>' +
        '</div>' +
      '</div>';

    var btnClose = document.getElementById('btnCloseShareCard');
    if (btnClose) btnClose.onclick = function () { modal.style.display = 'none'; };
    modal.onclick = function (e) { if (e.target === modal) modal.style.display = 'none'; };

    var btnCopy = document.getElementById('btnCopyCodeFromModal');
    if (btnCopy) {
      btnCopy.onclick = function () {
        var enc = encodeBuildShareCode();
        if (enc.ok && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(enc.code).catch(function () {});
        }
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
      combatState.log.push('📅 [每日种子 ' + dailySeed.seedCode + '] ' + dailySeed.mutator.nameZh + ' 生效：' + (summary.join('，') || dailySeed.mutator.descZh));
    }
    return { applied: true, mutatorId: mid, summary: summary };
  }

  function launchDailyChallenge() {
    var spec = getDailyChallengeSpec();
    try {
      var recs = JSON.parse(localStorage.getItem(DAILY_REC_KEY) || '{}');
      recs[spec.dateKey] = { seedCode: spec.seedCode, attempts: ((recs[spec.dateKey] && recs[spec.dateKey].attempts) || 0) + 1, lastTs: Date.now() };
      localStorage.setItem(DAILY_REC_KEY, JSON.stringify(recs));
    } catch (_) {}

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

  function isDailyEn() {
    try {
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en') return true;
      var st = getLiveGameState();
      if (st && st.lang === 'en') return true;
      if (root.G && root.G.lang === 'en') return true;
    } catch (_) {}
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
    document.getElementById('btnLaunchDailySeed').onclick = launchDailyChallenge;
    document.getElementById('btnExportShareCard').onclick = openShareCardModal;

    document.getElementById('btnCopyBuildCode').onclick = function () {
      var enc = encodeBuildShareCode();
      box.style.display = 'block';
      if (!enc.ok) {
        box.innerHTML = '<span style="color:#fca5a5;">❌ ' + escHtml(enc.error) + '</span>';
        return;
      }
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(enc.code).catch(function () {}); } catch (_) {}
      box.innerHTML =
        '<div style="color:#fde68a;font-weight:800;margin-bottom:4px;">✅ ' + escHtml(enc.summaryZh) + '</div>' +
        '<input id="ddBuildCodeOut" type="text" readonly style="width:100%;box-sizing:border-box;background:#0a0714;color:#e9d5ff;border:1px solid rgba(167,139,250,0.4);border-radius:6px;padding:6px;font-family:monospace;font-size:11px;user-select:text;-webkit-user-select:text;">';
      var out = document.getElementById('ddBuildCodeOut');
      if (out) { out.value = enc.code; out.select(); }
    };

    document.getElementById('btnImportBuildCode').onclick = function () {
      box.style.display = 'block';
      box.innerHTML =
        '<div style="color:#fde68a;font-weight:800;margin-bottom:4px;">' + (isDailyEn() ? '📥 Paste OCD1-... Build Share Code:' : '📥 粘贴 OCD1-... 构筑分享码：') + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<input id="ddBuildCodeIn" type="text" placeholder="OCD1-..." style="flex:1 1 200px;background:#0a0714;color:#f8f5ff;border:1px solid rgba(167,139,250,0.45);border-radius:6px;padding:6px;font-family:monospace;font-size:11px;user-select:text;-webkit-user-select:text;">' +
          '<button type="button" id="btnApplyBuildCode" class="q-btn q-btn-gold" style="min-height:44px;">✅ 一键应用构筑</button>' +
        '</div>' +
        '<div id="ddBuildImportStatus" style="margin-top:4px;color:#cbd5e1;"></div>';
      var applyBtn = document.getElementById('btnApplyBuildCode');
      if (applyBtn) {
        applyBtn.onclick = function () {
          var inp = document.getElementById('ddBuildCodeIn');
          var st = document.getElementById('ddBuildImportStatus');
          var res = applyBuildShareCode(inp ? inp.value : '');
          if (st) {
            st.style.color = res.ok ? '#86efac' : '#fca5a5';
            st.textContent = res.ok ? res.summaryZh : ('❌ ' + res.error);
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
    var boot = function () { mountExpeditionDailyHub(); };
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', function () {
        if (typeof setTimeout === 'function') setTimeout(boot, 100); else boot();
      });
    } else if (typeof setTimeout === 'function') {
      setTimeout(boot, 100);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_combat_ux_speed_log.js === */
/* M5_R45: Combat Speed Persistence & Combat Log Category Filter Bar */
(function (global) {
  'use strict';

  const LS_SPEED_KEY = 'dd_combat_speed_pref_v1';
  const LS_LOG_FILTER_KEY = 'dd_log_filter_pref_v1';
  const VALID_SPEEDS = [1, 2, 4];
  const LOG_CATS = [
    { id: 'all', labelZh: '全部' },
    { id: 'damage', labelZh: '⚔️ 伤害' },
    { id: 'reaction', labelZh: '⚡ 反应' },
    { id: 'boss', labelZh: '👑 首领' },
  ];

  let _mem = Object.create(null);
  let _activeCat = 'all';

  function safeGet(k) {
    try { if (global.localStorage) return global.localStorage.getItem(k); } catch (_) {}
    return _mem[k] || null;
  }

  function safeSet(k, v) {
    _mem[k] = String(v);
    try { if (global.localStorage) global.localStorage.setItem(k, String(v)); } catch (_) {}
  }

  function loadSavedSpeed() {
    const raw = Number(safeGet(LS_SPEED_KEY));
    return VALID_SPEEDS.includes(raw) ? raw : 1;
  }

  function saveSpeed(mult) {
    const v = VALID_SPEEDS.includes(Number(mult)) ? Number(mult) : 1;
    safeSet(LS_SPEED_KEY, v);
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--anim-speed', String(v));
    }
    return v;
  }

  function loadSavedFilter() {
    const raw = safeGet(LS_LOG_FILTER_KEY);
    if (LOG_CATS.some(function (c) { return c.id === raw; })) {
      _activeCat = raw;
    }
    return _activeCat;
  }

  function setActiveFilter(catId) {
    if (!LOG_CATS.some(function (c) { return c.id === catId; })) catId = 'all';
    _activeCat = catId;
    safeSet(LS_LOG_FILTER_KEY, catId);
    return _activeCat;
  }

  function classifyLogLine(text) {
    const s = String(text || '');
    return {
      damage: /造成|暴击|CRIT|灼烧|流血|枯萎|伤|击杀|阵亡|dmg|Burn|Bleed|Blight/i.test(s),
      reaction: /反应|过载|感电|冻结|蒸发|融化|绽放|超导|扩散|结晶|Reaction|Overload|Melt|Vaporize/i.test(s),
      boss: /首领|Boss|阶段|立场|荣耀|深渊|冠军|暗黑|Phase|Stance/i.test(s),
    };
  }

  function matchesCategory(text, catId) {
    if (!catId || catId === 'all') return true;
    const tags = classifyLogLine(text);
    return Boolean(tags[catId]);
  }

  function enhanceLogPane(logEl) {
    if (typeof document === 'undefined') return null;
    logEl = logEl || document.getElementById('cPaneLog');
    if (!logEl) return null;

    loadSavedFilter();
    const rows = Array.from(logEl.children).filter(function (el) {
      return el.id !== 'ddLogFilterBar';
    });

    const counts = { all: rows.length, damage: 0, reaction: 0, boss: 0 };
    rows.forEach(function (row) {
      const txt = row.textContent || '';
      const tags = classifyLogLine(txt);
      if (tags.damage) counts.damage += 1;
      if (tags.reaction) counts.reaction += 1;
      if (tags.boss) counts.boss += 1;
      const show = matchesCategory(txt, _activeCat);
      row.style.display = show ? '' : 'none';
    });

    let bar = document.getElementById('ddLogFilterBar');
    if (!bar || bar.parentElement !== logEl) {
      bar = document.createElement('div');
      bar.id = 'ddLogFilterBar';
      bar.style.cssText = 'position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:6px;padding:4px 0 6px;margin-bottom:4px;background:#140f28;border-bottom:1px solid rgba(168,85,247,0.28);';
      logEl.insertBefore(bar, logEl.firstChild);
    }

    bar.innerHTML = LOG_CATS.map(function (c) {
      const active = _activeCat === c.id;
      return (
        '<button type="button" class="q-btn ' + (active ? 'q-btn-gold' : '') + '" data-log-cat="' + c.id + '" ' +
        'style="min-height:44px;min-width:68px;padding:0 10px;font-size:11.5px;flex:1 1 auto;">' +
        c.labelZh + ' (' + counts[c.id] + ')</button>'
      );
    }).join('');

    bar.querySelectorAll('[data-log-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setActiveFilter(btn.getAttribute('data-log-cat'));
        enhanceLogPane(logEl);
      });
    });

    return { activeCat: _activeCat, counts: counts };
  }

  function syncSpeedOnBoot() {
    if (typeof document === 'undefined') return;
    const saved = loadSavedSpeed();
    if (saved > 1) {
      document.documentElement.style.setProperty('--anim-speed', String(saved));
      const sb = document.getElementById('btnSpeedToggle');
      if (sb) {
        sb.textContent = '⏩ ' + saved + '×';
        sb.classList.add('active');
        sb.setAttribute('aria-pressed', 'true');
        sb.dataset.speed = String(saved);
      }
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', syncSpeedOnBoot, { once: true });
    } else {
      syncSpeedOnBoot();
    }
  }

  const api = {
    VALID_SPEEDS: VALID_SPEEDS,
    LOG_CATS: LOG_CATS,
    loadSavedSpeed: loadSavedSpeed,
    saveSpeed: saveSpeed,
    loadSavedFilter: loadSavedFilter,
    setActiveFilter: setActiveFilter,
    classifyLogLine: classifyLogLine,
    matchesCategory: matchesCategory,
    enhanceLogPane: enhanceLogPane,
  };

  global.DDCombatUxSpeedLog = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_party_presets.js === */
/* M5_R46: 3-Slot Party Preset Loadouts with 1-Tap Swap */
(function (global) {
  'use strict';

  const LS_PRESETS_KEY = 'dd_party_presets_v1';
  const MAX_SLOTS = 3;
  const DEFAULT_NAMES = ['预设一 · 攻坚队', '预设二 · 速刷队', '预设三 · 备战组'];

  let _mem = Object.create(null);

  function safeGet(k) {
    try { if (global.localStorage) return global.localStorage.getItem(k); } catch (_) {}
    return _mem[k] || null;
  }

  function safeSet(k, v) {
    _mem[k] = String(v);
    try { if (global.localStorage) global.localStorage.setItem(k, String(v)); } catch (_) {}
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
      return h ? (h.zh_name || h.id || u) : u;
    });
    const slots = loadPresets();
    slots[idx] = {
      name: String(customName || (slots[idx] && slots[idx].name) || DEFAULT_NAMES[idx]).slice(0, 24),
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

    const slots = loadPresets();
    const rowsHtml = [0, 1, 2].map(function (i) {
      const s = slots[i];
      const members = s ? (s.names && s.names.length ? s.names.join(' · ') : s.uids.length + ' 名英雄') : '空槽位（可将当前出战小队一键存入）';
      return (
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.10);">' +
          '<div style="min-width:170px;flex:1;">' +
            '<div style="font-weight:800;font-size:13px;color:#fde68a;">' + (s ? s.name : DEFAULT_NAMES[i]) + '</div>' +
            '<div style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">' + members + '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="q-btn" data-preset-save="' + i + '" style="min-height:44px;min-width:66px;font-size:12px;">💾 存入</button>' +
            '<button type="button" class="q-btn ' + (s ? 'q-btn-gold' : '') + '" data-preset-apply="' + i + '" style="min-height:44px;min-width:86px;font-size:12px;"' + (s ? '' : ' disabled') + '>⚔️ 一键上阵</button>' +
            (s ? '<button type="button" class="q-btn q-btn-coral" data-preset-clear="' + i + '" style="min-height:44px;min-width:56px;font-size:12px;">✕</button>' : '') +
          '</div>' +
        '</div>'
      );
    }).join('');

    card.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
        '<strong style="font-size:13.5px;color:#fde047;">🛡️ 4 人出战阵容预设（3 槽位一键切换）</strong>' +
      '</div>' +
      '<div style="display:grid;gap:8px;">' + rowsHtml + '</div>';

    card.querySelectorAll('[data-preset-save]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        saveCurrentToSlot(Number(btn.getAttribute('data-preset-save')));
        renderPresetBar();
      });
    });
    card.querySelectorAll('[data-preset-apply]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applySlotToParty(Number(btn.getAttribute('data-preset-apply')));
        renderPresetBar();
      });
    });
    card.querySelectorAll('[data-preset-clear]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        clearSlot(Number(btn.getAttribute('data-preset-clear')));
        renderPresetBar();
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

/* === MODULE: dd_rpg/dd_turn_order_and_status_ux.js === */
/* M5_R47: In-Combat Turn-Order Preview Strip & Status Stack Clarity Helper */
(function (global) {
  'use strict';

  const STATUS_META = {
    burn: { icon: '🔥', nameZh: '灼烧', descZh: '回合初受到火焰持续伤害' },
    bleed: { icon: '🩸', nameZh: '流血', descZh: '回合初受到流血持续伤害' },
    blight: { icon: '☠️', nameZh: '枯萎', descZh: '回合初受到毒素持续伤害' },
    stun: { icon: '💫', nameZh: '眩晕', descZh: '跳过下一次行动' },
    guard: { icon: '🛡️', nameZh: '援护', descZh: '替友方承担攻击并减伤' },
    riposte: { icon: '⚔️', nameZh: '反击', descZh: '受击时立即反打一次' },
    mark: { icon: '🎯', nameZh: '标记', descZh: '成为集火目标并承受额外伤害' },
    slow: { icon: '❄️', nameZh: '减速', descZh: '速度降低，行动次序延后' },
    vuln: { icon: '💔', nameZh: '易伤', descZh: '受到的伤害提高' },
  };

  function formatStatusBadgeDetail(statusObj) {
    if (!statusObj || typeof statusObj !== 'object') return '';
    const key = String(statusObj.type || statusObj.id || '').toLowerCase();
    const meta = STATUS_META[key] || { icon: '✨', nameZh: statusObj.nameZh || key || '状态', descZh: '持续生效中' };
    const stacks = Number(statusObj.stacks || statusObj.val || 0);
    const turns = Number(statusObj.turns || statusObj.dur || 0);
    const parts = [meta.icon + ' ' + meta.nameZh];
    if (stacks > 0) parts.push('×' + stacks);
    const notes = [];
    if (turns > 0) notes.push(turns + '回合');
    if (Number(statusObj.dmg) > 0) notes.push('每回合' + statusObj.dmg + '伤');
    else if (meta.descZh) notes.push(meta.descZh);
    return parts.join('') + (notes.length ? '（' + notes.join(' · ') + '）' : '');
  }

  function buildTurnOrderEntries(combat, limit) {
    limit = limit || 6;
    if (!combat || combat.status !== 'ongoing' || !Array.isArray(combat.turnQueue)) return [];
    const heroes = Array.isArray(combat.heroes) ? combat.heroes : [];
    const enemies = Array.isArray(combat.enemies) ? combat.enemies : [];
    const out = [];
    for (let i = 0; i < combat.turnQueue.length && out.length < limit; i++) {
      const tok = combat.turnQueue[i];
      if (!tok || !tok.uid) continue;
      let u = heroes.find(function (x) { return x && x.uid === tok.uid; });
      let isHero = true;
      if (!u) {
        u = enemies.find(function (x) { return x && x.uid === tok.uid; });
        isHero = false;
      }
      if (!u || u.dead || u.isCorpse) continue;
      const _en = (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en') || (typeof localStorage !== 'undefined' && localStorage.getItem('overload_dd_lang') === 'en');
      const spd = (u.stats && Number.isFinite(u.stats.spd)) ? u.stats.spd : (Number.isFinite(u.spd) ? u.spd : 5);
      out.push({
        uid: u.uid,
        name: _en ? String(u.en_name || u.zh_name || u.id || 'Unit') : String(u.zh_name || u.id || '单位'),
        isHero: isHero,
        isCurrent: out.length === 0,
        spd: spd,
        hpPct: Math.max(0, Math.min(100, Math.round(((u.hp || 0) / Math.max(1, u.maxHp || 1)) * 100))),
      });
    }
    return out;
  }

  function renderTurnOrderStrip(combat) {
    if (typeof document === 'undefined') return null;
    const host = document.getElementById('hudCenterCol');
    if (!host) return null;

    let strip = document.getElementById('ddTurnOrderStrip');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'ddTurnOrderStrip';
      strip.style.cssText = 'display:none;align-items:center;gap:4px;flex-wrap:nowrap;overflow-x:auto;padding:4px 6px;margin-bottom:4px;border-radius:8px;background:rgba(15,10,32,0.88);border:1px solid rgba(168,85,247,0.34);font-size:11px;scrollbar-width:none;';
      host.insertBefore(strip, host.firstChild);
    }

    const entries = buildTurnOrderEntries(combat, 6);
    if (!entries.length) {
      strip.style.display = 'none';
      strip.innerHTML = '';
      return { visible: false, count: 0 };
    }

    const _en = (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en') || (typeof localStorage !== 'undefined' && localStorage.getItem('overload_dd_lang') === 'en');
    strip.style.display = 'flex';
    const pills = entries.map(function (e, idx) {
      const bg = e.isHero ? 'rgba(59,130,246,0.24)' : 'rgba(225,29,72,0.26)';
      const bd = e.isCurrent ? '#fde047' : (e.isHero ? 'rgba(96,165,250,0.55)' : 'rgba(251,113,133,0.55)');
      const tag = e.isCurrent ? '▶ ' : (idx + 1) + '.';
      return (
        '<span title="' + e.name + (_en ? ' · SPD ' : ' · 速度 ') + e.spd + ' · HP ' + e.hpPct + '%" ' +
        'style="display:inline-flex;align-items:center;gap:3px;white-space:nowrap;padding:2px 6px;border-radius:99px;background:' + bg + ';border:1.5px solid ' + bd + ';color:#f8fafc;font-weight:' + (e.isCurrent ? '900' : '700') + ';">' +
        tag + e.name + ' <em style="font-style:normal;color:#fde68a;font-size:10px;">⚡' + e.spd + '</em></span>'
      );
    }).join('');
    strip.innerHTML = '<span style="color:#c4b5fd;font-weight:800;white-space:nowrap;margin-right:2px;">' + (_en ? '⏱️ Order' : '⏱️ 顺位') + '</span>' + pills;
    return { visible: true, count: entries.length };
  }

  const api = {
    STATUS_META: STATUS_META,
    formatStatusBadgeDetail: formatStatusBadgeDetail,
    buildTurnOrderEntries: buildTurnOrderEntries,
    renderTurnOrderStrip: renderTurnOrderStrip,
  };

  global.DDTurnOrderStatusUX = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_squad_power_gear.js === */
/* M5_R48: Squad Combat Power Readout & 1-Tap Full-Party Auto-Equip */
(function (global) {
  'use strict';

  const RARITY_SCORE = { mythic: 65, legendary: 48, epic: 34, rare: 22, uncommon: 12, common: 6 };

  function scoreItem(it, wornSets) {
    if (!it || typeof it !== 'object') return 0;
    const base = (RARITY_SCORE[it.rarity] || 6)
      + (it.isClassRelic ? 260 : 0)
      + (it.isCrafted ? 120 : 0)
      + ((it.enhanceLv || 0) * 18);
    const setBonus = (it.setId && wornSets && wornSets[it.setId]) ? wornSets[it.setId] * 16 : 0;
    return base + setBonus;
  }

  function computeHeroPower(hero, eqById, G) {
    if (!hero || typeof hero !== 'object') return 0;
    const lv = Math.max(0, Number(hero.level || 0));
    const sk = Math.max(1, Number(hero.skillLv || 1));
    let p = 100 + lv * 35 + (sk - 1) * 22;
    const eq = hero.equipment || {};
    const wornSets = {};
    Object.values(eq).forEach(function (id) {
      const it = id && eqById && eqById[id];
      if (it && it.setId) wornSets[it.setId] = (wornSets[it.setId] || 0) + 1;
    });
    Object.values(eq).forEach(function (id) {
      const it = id && eqById && eqById[id];
      if (it) p += scoreItem(it, wornSets);
    });
    if (G && global.DDAbyssPrestige && typeof global.DDAbyssPrestige.computeCombatBonuses === 'function') {
      const b = global.DDAbyssPrestige.computeCombatBonuses(G);
      p = Math.round(p * (1 + (b.dmgPct + b.maxHpPct) / 200));
    }
    return Math.round(p);
  }

  function computeSquadPower(G, eqById) {
    if (!G || !Array.isArray(G.partyUids) || !Array.isArray(G.roster)) return 0;
    return G.partyUids.reduce(function (sum, uid) {
      const h = G.roster.find(function (x) { return x && x.uid === uid; });
      return sum + (h ? computeHeroPower(h, eqById, G) : 0);
    }, 0);
  }

  function autoEquipFullParty(G, eqById, slots, canEquipFn) {
    if (!G || !Array.isArray(G.partyUids) || !Array.isArray(G.roster) || !Array.isArray(G.vault)) {
      return { ok: false, heroesUpdated: 0, slotsChanged: 0, powerBefore: 0, powerAfter: 0, powerDelta: 0 };
    }
    const powerBefore = computeSquadPower(G, eqById);
    let heroesUpdated = 0;
    let slotsChanged = 0;

    G.partyUids.forEach(function (uid) {
      const hero = G.roster.find(function (x) { return x && x.uid === uid; });
      if (!hero) return;
      if (!hero.equipment || typeof hero.equipment !== 'object') hero.equipment = {};
      const wornSets = {};
      Object.values(hero.equipment).forEach(function (id) {
        const it = id && eqById && eqById[id];
        if (it && it.setId) wornSets[it.setId] = (wornSets[it.setId] || 0) + 1;
      });
      let heroChanged = false;
      (slots || []).forEach(function (sl) {
        const slotId = typeof sl === 'string' ? sl : sl.id;
        const curId = hero.equipment[slotId] || null;
        const curIt = curId && eqById ? eqById[curId] : null;
        const curScore = curIt ? scoreItem(curIt, wornSets) : -1;
        let bestIdx = -1;
        let bestVal = curScore;
        for (let i = 0; i < G.vault.length; i++) {
          const it = eqById ? eqById[G.vault[i]] : null;
          if (!it) continue;
          if (it.heroRestrict && it.heroRestrict !== hero.id) continue;
          if (typeof canEquipFn === 'function' && !canEquipFn(it, slotId, hero.id)) continue;
          const val = scoreItem(it, wornSets);
          if (val > bestVal) {
            bestVal = val;
            bestIdx = i;
          }
        }
        if (bestIdx !== -1) {
          const picked = G.vault.splice(bestIdx, 1)[0];
          if (curId) {
            G.vault.push(curId);
            if (curIt && curIt.setId) wornSets[curIt.setId] = Math.max(0, (wornSets[curIt.setId] || 1) - 1);
          }
          hero.equipment[slotId] = picked;
          const pit = eqById ? eqById[picked] : null;
          if (pit && pit.setId) wornSets[pit.setId] = (wornSets[pit.setId] || 0) + 1;
          heroChanged = true;
          slotsChanged += 1;
        }
      });
      if (heroChanged) heroesUpdated += 1;
    });

    const powerAfter = computeSquadPower(G, eqById);
    return {
      ok: true,
      heroesUpdated: heroesUpdated,
      slotsChanged: slotsChanged,
      powerBefore: powerBefore,
      powerAfter: powerAfter,
      powerDelta: powerAfter - powerBefore,
    };
  }

  function renderExpeditionPowerBar(G, opts) {
    if (typeof document === 'undefined' || !G) return null;
    const sec = document.getElementById('secExpedition');
    if (!sec) return null;
    const eqById = (opts && opts.eqById) || global.DD_EQUIP_BY_ID || {};
    const slots = (opts && opts.slots) || global.DD_EQUIP_SLOTS || [];
    const canEquipFn = opts && opts.canEquipFn;

    let bar = document.getElementById('ddSquadPowerBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddSquadPowerBar';
      bar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:linear-gradient(135deg,#1d143a 0%,#120d26 100%);border:1.5px solid rgba(250,204,21,0.38);color:#f8fafc;';
      sec.insertBefore(bar, sec.firstChild);
    }

    const totalPower = computeSquadPower(G, eqById);
    const partyLen = Array.isArray(G.partyUids) ? G.partyUids.length : 0;
    const _en = (G && G.lang === 'en') || (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en');
    bar.innerHTML =
      '<div>' +
        '<div style="font-weight:900;font-size:13.5px;color:#fde047;">' + (_en ? ('⚔️ Active Squad Power: ' + totalPower) : ('⚔️ 当前出战小队综合战力：' + totalPower)) + '</div>' +
        '<div style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">' + (_en ? ('Party ' + partyLen + '/4 · Vault Gear: ' + ((G.vault && G.vault.length) || 0)) : ('已编队 ' + partyLen + '/4 人 · 仓库待分配装备 ' + ((G.vault && G.vault.length) || 0) + ' 件')) + '</div>' +
      '</div>' +
      '<button type="button" id="btnAutoEquipFullParty" class="q-btn q-btn-gold" style="min-height:44px;min-width:136px;font-size:12.5px;">' + (_en ? '⚡ Auto-Equip Party' : '⚡ 一键全队配装') + '</button>';

    const btn = document.getElementById('btnAutoEquipFullParty');
    if (btn) {
      btn.onclick = function () {
        const res = autoEquipFullParty(G, eqById, slots, canEquipFn);
        if (opts && typeof opts.onApplied === 'function') opts.onApplied(res);
        renderExpeditionPowerBar(G, opts);
      };
    }
    return { totalPower: totalPower, partyLen: partyLen };
  }

  const api = {
    scoreItem: scoreItem,
    computeHeroPower: computeHeroPower,
    computeSquadPower: computeSquadPower,
    autoEquipFullParty: autoEquipFullParty,
    renderExpeditionPowerBar: renderExpeditionPowerBar,
  };

  global.DDSquadPowerGear = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_expedition_readiness_guard.js === */
/* ============================================================================
   M5_R50: Expedition Readiness Guard & 1-Tap Tavern/Sanitarium Redirect
   - Pure deterministic party health/stress/disease readiness evaluation
   - Renders #ddReadinessGuardBar inside #secExpedition right below #ddSquadPowerBar
   - Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets
   ============================================================================ */
(function (global) {
  'use strict';

  function getSafeMaxHp(hero, getMaxHpFn) {
    if (!hero) return 1;
    if (typeof getMaxHpFn === 'function') {
      try {
        var v = Number(getMaxHpFn(hero));
        if (v > 0 && isFinite(v)) return v;
      } catch (_) {}
    }
    return Math.max(1, Number(hero.maxHp || (hero.stats && (hero.stats.maxHp || hero.stats.hp)) || 40));
  }

  function evaluatePartyReadiness(G, getMaxHpFn) {
    var out = {
      level: 'ok',
      partyCount: 0,
      lowHpHeroes: [],
      highStressHeroes: [],
      diseasedHeroes: [],
      issues: [],
      recommendedTab: null,
      summaryZh: '✅ 全队状态满格（HP ≥ 75% · 压力安全 · 无伤病），可放心出发',
      summaryEn: '✅ Squad fully ready (HP ≥ 75% · Low Stress · Healthy)',
    };
    if (!G || !Array.isArray(G.partyUids) || !Array.isArray(G.roster)) return out;

    var party = G.partyUids
      .map(function (uid) { return G.roster.find(function (h) { return h && h.uid === uid; }); })
      .filter(Boolean);
    out.partyCount = party.length;
    if (!party.length) {
      out.level = 'warn';
      out.summaryZh = '⚠️ 当前尚未编入出战英雄，请先在营地完成编队';
      out.summaryEn = '⚠️ No heroes assigned to party yet';
      return out;
    }

    var danger = false;
    var issueTagsZh = [];
    var issueTagsEn = [];

    for (var i = 0; i < party.length; i++) {
      var h = party[i];
      var nameZh = h.zh_name || h.en_name || h.id || '英雄';
      var nameEn = h.en_name || h.zh_name || h.id || 'Hero';
      var maxHp = getSafeMaxHp(h, getMaxHpFn);
      var hp = Math.max(0, Number(h.hp != null ? h.hp : maxHp));
      var hpPct = Math.round((hp / maxHp) * 100);
      var stress = Math.max(0, Math.round(Number(h.stress || 0)));
      var hasAff = Boolean(h.resolveState && h.resolveState.type === 'affliction');
      var disCnt = Array.isArray(h.diseases) ? h.diseases.length : 0;
      var injured = Boolean(h.injured);

      if (hpPct < 75) {
        out.lowHpHeroes.push({ uid: h.uid, name: nameZh, hpPct: hpPct });
        if (hpPct < 45) danger = true;
        issueTagsZh.push(nameZh + ' (HP ' + hpPct + '%)');
        issueTagsEn.push(nameEn + ' (HP ' + hpPct + '%)');
      }
      if (stress >= 50 || hasAff) {
        out.highStressHeroes.push({ uid: h.uid, name: nameZh, stress: stress, afflicted: hasAff });
        if (stress >= 80 || hasAff) danger = true;
        issueTagsZh.push(nameZh + ' (' + (hasAff ? '折磨/' : '') + '压力 ' + stress + ')');
        issueTagsEn.push(nameEn + ' (Stress ' + stress + ')');
      }
      if (disCnt > 0 || injured) {
        out.diseasedHeroes.push({ uid: h.uid, name: nameZh, diseases: disCnt, injured: injured });
        issueTagsZh.push(nameZh + ' (' + (injured ? '负伤' : ('疾病×' + disCnt)) + ')');
        issueTagsEn.push(nameEn + ' (' + (injured ? 'Injured' : ('Disease×' + disCnt)) + ')');
      }
    }

    out.issues = issueTagsZh;
    if (issueTagsZh.length > 0) {
      out.level = danger ? 'danger' : 'warn';
      if (out.lowHpHeroes.length > 0 || out.diseasedHeroes.length > 0) {
        out.recommendedTab = 'secSanitarium';
      } else if (out.highStressHeroes.length > 0) {
        out.recommendedTab = 'secTavern';
      }
      var prefixZh = danger ? '🚨 高危出征预警：' : '⚠️ 出征整备提示：';
      var prefixEn = danger ? '🚨 High-Risk Departure: ' : '⚠️ Pre-Departure Alert: ';
      out.summaryZh = prefixZh + issueTagsZh.slice(0, 4).join(' · ') + (issueTagsZh.length > 4 ? ' 等' : '');
      out.summaryEn = prefixEn + issueTagsEn.slice(0, 4).join(' · ');
    }
    return out;
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddReadinessGuardStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddReadinessGuardStyle';
    st.textContent =
      '#ddReadinessGuardBar{margin:0 0 10px;padding:8px 12px;border-radius:12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;line-height:1.4;border:1.5px solid rgba(110,231,183,0.38);background:rgba(16,42,36,0.72);color:#d1fae5;}' +
      '#ddReadinessGuardBar.is-warn{border-color:rgba(251,191,36,0.65);background:rgba(52,36,12,0.84);color:#fef3c7;}' +
      '#ddReadinessGuardBar.is-danger{border-color:rgba(248,113,113,0.78);background:rgba(62,16,24,0.88);color:#fee2e2;}' +
      '#ddReadinessGuardBar .dd-rg-msg{font-weight:700;flex:1 1 200px;min-width:0;word-break:break-word;}' +
      '#ddReadinessGuardBar .dd-rg-actions{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}' +
      '#ddReadinessGuardBar .dd-rg-btn{min-height:44px;min-width:44px;padding:6px 12px;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;border:1.5px solid rgba(255,209,102,0.6);background:linear-gradient(180deg,#3d2b5c,#271b3d);color:#ffe7a0;white-space:nowrap;}' +
      '#ddReadinessGuardBar .dd-rg-btn:hover{filter:brightness(1.12);}' +
      '#ddReadinessGuardBar .dd-rg-btn.is-sanitarium{border-color:rgba(125,211,252,0.65);color:#e0f2fe;}';
    document.head.appendChild(st);
  }

  function renderReadinessGuardBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var sec = document.getElementById('secExpedition');
    if (!sec) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean(G && G.lang === 'en');
    var evalRes = evaluatePartyReadiness(G, o.getMaxHpFn);

    var bar = document.getElementById('ddReadinessGuardBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddReadinessGuardBar';
      bar.setAttribute('role', 'status');
      var powerBar = document.getElementById('ddSquadPowerBar');
      if (powerBar && powerBar.parentNode === sec) {
        if (powerBar.nextSibling) sec.insertBefore(bar, powerBar.nextSibling);
        else sec.appendChild(bar);
      } else if (sec.firstChild) {
        sec.insertBefore(bar, sec.firstChild);
      } else {
        sec.appendChild(bar);
      }
    }

    bar.className = evalRes.level === 'danger' ? 'is-danger' : (evalRes.level === 'warn' ? 'is-warn' : 'is-ok');
    bar.dataset.readinessLevel = evalRes.level;

    var actionsHtml = '';
    if (evalRes.level !== 'ok') {
      var btns = [];
      if (evalRes.lowHpHeroes.length > 0 || evalRes.diseasedHeroes.length > 0) {
        btns.push('<button type="button" class="dd-rg-btn is-sanitarium" id="btnQuickGoSanitarium">' + (isEn ? '🏥 Sanitarium' : '🏥 前往疗养院治伤') + '</button>');
      }
      if (evalRes.highStressHeroes.length > 0) {
        btns.push('<button type="button" class="dd-rg-btn" id="btnQuickGoTavern">' + (isEn ? '🍺 Tavern Stress' : '🍺 前往酒馆减压') + '</button>');
      }
      if (btns.length) {
        actionsHtml = '<div class="dd-rg-actions">' + btns.join('') + '</div>';
      }
    }

    bar.innerHTML =
      '<div class="dd-rg-msg">' + (isEn ? evalRes.summaryEn : evalRes.summaryZh) + '</div>' +
      actionsHtml;

    var btnSan = document.getElementById('btnQuickGoSanitarium');
    if (btnSan) {
      btnSan.onclick = function () {
        if (typeof o.onSwitchTab === 'function') o.onSwitchTab('secSanitarium');
        else {
          var t = document.getElementById('tabSanitarium');
          if (t) t.click();
        }
      };
    }
    var btnTav = document.getElementById('btnQuickGoTavern');
    if (btnTav) {
      btnTav.onclick = function () {
        if (typeof o.onSwitchTab === 'function') o.onSwitchTab('secTavern');
        else {
          var t = document.getElementById('tabTavern');
          if (t) t.click();
        }
      };
    }

    return evalRes;
  }

  global.DDExpeditionReadinessGuard = {
    evaluatePartyReadiness: evaluatePartyReadiness,
    renderReadinessGuardBar: renderReadinessGuardBar,
  };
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
    var isEn = Boolean(G && G.lang === 'en');
    var tier = global._ddSalvageMaxTier || 'rare';

    var bar = document.getElementById('ddVaultSalvageBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddVaultSalvageBar';
      grid.parentNode.insertBefore(bar, grid);
    }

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
        '<select id="ddSalvageTierSel" aria-label="Salvage Tier">' +
          '<option value="common"' + (tier === 'common' ? ' selected' : '') + '>' + (isEn ? 'Common only' : '仅分解普通装') + '</option>' +
          '<option value="rare"' + (tier === 'rare' ? ' selected' : '') + '>' + (isEn ? 'Rare & below' : '稀有及以下') + '</option>' +
          '<option value="epic"' + (tier === 'epic' ? ' selected' : '') + '>' + (isEn ? 'Epic & below' : '史诗及以下') + '</option>' +
        '</select>' +
        '<button type="button" id="btnBatchSalvageVault"' + (prev.count > 0 ? '' : ' disabled') + '>' +
          (isEn ? ('♻️ Salvage (' + prev.count + ')') : ('♻️ 一键分解 (' + prev.count + ')')) +
        '</button>' +
      '</div>';

    var sel = document.getElementById('ddSalvageTierSel');
    if (sel) {
      sel.onchange = function () {
        global._ddSalvageMaxTier = sel.value;
        renderVaultSalvageBar(G, o);
      };
    }
    var btn = document.getElementById('btnBatchSalvageVault');
    if (btn) {
      btn.onclick = function () {
        var res = executeBatchSalvage(G, eqById, global._ddSalvageMaxTier || 'rare');
        if (typeof o.onSalvaged === 'function') o.onSalvaged(res);
      };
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

/* === MODULE: dd_rpg/dd_squad_recovery_bar.js === */
/* ============================================================================
   M5_R52: One-Tap Squad Recovery & Cost Preview (Sanitarium + Tavern)
   - Renders #ddSanitariumQuickHealBar above #sanitariumGrid and
     #ddTavernQuickAleBar above #tavernGrid.
   - Uses exact in-game facility discount formulas (cHeal / cDrink) and weekly
     limits; prioritizes lowest HP / injured / diseased or highest stress
     active party members when Gold only covers a subset.
   - Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
   ============================================================================ */
(function (global) {
  'use strict';

  function getFacilityDiscount(G) {
    var sanLv = (G && G.facilities && G.facilities.sanitarium) || 1;
    return Math.max(0.4, 1 - (sanLv - 1) * 0.12);
  }

  function getActiveSquad(G) {
    if (!G || !Array.isArray(G.roster)) return [];
    var uids = Array.isArray(G.partyUids) && G.partyUids.length ? G.partyUids : G.roster.slice(0, 4).map(function (h) { return h.uid; });
    var out = [];
    for (var i = 0; i < uids.length; i++) {
      var h = G.roster.find(function (x) { return x && x.uid === uids[i]; });
      if (h) out.push(h);
    }
    return out;
  }

  function previewSquadHeal(G, getMaxHpFn) {
    var disc = getFacilityDiscount(G);
    var earlySafe = (Number(G && G.week) || 1) <= 3;
    var earlyFree = earlySafe && (Number(G && G.gold) || 0) < 260;
    var unitCost = earlyFree ? 0 : Math.round(100 * disc * (earlySafe ? 0.5 : 1));
    var squad = getActiveSquad(G);
    var candidates = [];
    for (var i = 0; i < squad.length; i++) {
      var h = squad[i];
      var maxHp = typeof getMaxHpFn === 'function' ? Number(getMaxHpFn(h) || h.maxHp || 100) : Number(h.maxHp || 100);
      var hp = Number(h.hp != null ? h.hp : maxHp);
      var hasDisease = Array.isArray(h.diseases) && h.diseases.length > 0;
      if (hp < maxHp || h.injured || hasDisease) {
        var ratio = maxHp > 0 ? hp / maxHp : 1;
        candidates.push({ hero: h, maxHp: maxHp, ratio: ratio, injured: !!h.injured, hasDisease: hasDisease });
      }
    }
    candidates.sort(function (a, b) {
      if (a.ratio !== b.ratio) return a.ratio - b.ratio;
      if (a.hasDisease !== b.hasDisease) return a.hasDisease ? -1 : 1;
      return a.injured === b.injured ? 0 : (a.injured ? -1 : 1);
    });
    var gold = Number((G && G.gold) || 0);
    var affordable = unitCost > 0 ? Math.min(candidates.length, Math.floor(gold / unitCost)) : candidates.length;
    return {
      unitCost: unitCost,
      needCount: candidates.length,
      affordableCount: affordable,
      totalCost: candidates.length * unitCost,
      affordableCost: affordable * unitCost,
      candidates: candidates,
    };
  }

  function executeSquadHeal(G, getMaxHpFn) {
    var prev = previewSquadHeal(G, getMaxHpFn);
    if (!prev.affordableCount) return { count: 0, spent: 0, remainingNeed: prev.needCount };
    var healed = 0;
    var spent = 0;
    for (var i = 0; i < prev.affordableCount; i++) {
      var c = prev.candidates[i];
      if ((G.gold || 0) < prev.unitCost) break;
      G.gold -= prev.unitCost;
      c.hero.injured = false;
      c.hero.diseases = [];
      c.hero.hp = c.maxHp;
      healed++;
      spent += prev.unitCost;
    }
    return { count: healed, spent: spent, remainingNeed: Math.max(0, prev.needCount - healed) };
  }

  function previewSquadAle(G) {
    var disc = getFacilityDiscount(G);
    var earlySafe = (Number(G && G.week) || 1) <= 3;
    var earlyFree = earlySafe && (Number(G && G.gold) || 0) < 260;
    var unitCost = earlyFree ? 0 : Math.round(120 * disc * (earlySafe ? 0.5 : 1));
    var squad = getActiveSquad(G);
    var week = (G && G.week) || 1;
    var candidates = [];
    for (var i = 0; i < squad.length; i++) {
      var h = squad[i];
      var st = Number(h.stress || 0);
      if (st > 0 && h._drankWeek !== week) {
        candidates.push({ hero: h, stress: st });
      }
    }
    candidates.sort(function (a, b) { return b.stress - a.stress; });
    var gold = Number((G && G.gold) || 0);
    var affordable = unitCost > 0 ? Math.min(candidates.length, Math.floor(gold / unitCost)) : candidates.length;
    return {
      unitCost: unitCost,
      needCount: candidates.length,
      affordableCount: affordable,
      totalCost: candidates.length * unitCost,
      affordableCost: affordable * unitCost,
      candidates: candidates,
    };
  }

  function executeSquadAle(G) {
    var prev = previewSquadAle(G);
    if (!prev.affordableCount) return { count: 0, spent: 0, remainingNeed: prev.needCount };
    var week = (G && G.week) || 1;
    var treated = 0;
    var spent = 0;
    for (var i = 0; i < prev.affordableCount; i++) {
      var h = prev.candidates[i].hero;
      if ((G.gold || 0) < prev.unitCost) break;
      G.gold -= prev.unitCost;
      h.stress = Math.max(0, (h.stress || 0) - 25);
      if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') {
        h.resolveState = null;
      }
      h._drankWeek = week;
      treated++;
      spent += prev.unitCost;
    }
    return { count: treated, spent: spent, remainingNeed: Math.max(0, prev.needCount - treated) };
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddSquadRecoveryStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddSquadRecoveryStyle';
    st.textContent =
      '.dd-sq-rec-bar{margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:rgba(16,28,44,0.92);border:1.5px solid rgba(52,211,153,0.45);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}' +
      '.dd-sq-rec-bar.is-tavern{background:rgba(36,20,44,0.92);border-color:rgba(251,191,36,0.48);}' +
      '.dd-sq-rec-info{flex:1 1 210px;min-width:0;font-size:12px;color:#e2f8f0;line-height:1.4;}' +
      '.dd-sq-rec-sub{font-size:11px;color:#a7f3d0;margin-top:2px;}' +
      '.dd-sq-rec-bar.is-tavern .dd-sq-rec-info{color:#fef3c7;}' +
      '.dd-sq-rec-bar.is-tavern .dd-sq-rec-sub{color:#fde68a;}' +
      '.dd-sq-rec-btn{min-height:44px;min-width:152px;padding:6px 14px;border-radius:10px;font-size:12.5px;font-weight:800;cursor:pointer;border:1.5px solid #34d399;background:linear-gradient(180deg,#115e59,#0f3f3c);color:#d1fae5;white-space:nowrap;}' +
      '.dd-sq-rec-bar.is-tavern .dd-sq-rec-btn{border-color:#fbbf24;background:linear-gradient(180deg,#78350f,#451a03);color:#fef08a;}' +
      '.dd-sq-rec-btn:disabled{opacity:0.45;cursor:not-allowed;}';
    document.head.appendChild(st);
  }

  function renderSanitariumRecoveryBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('sanitariumGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean(G && G.lang === 'en');
    var bar = document.getElementById('ddSanitariumQuickHealBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddSanitariumQuickHealBar';
      bar.className = 'dd-sq-rec-bar';
      grid.parentNode.insertBefore(bar, grid);
    }

    var prev = previewSquadHeal(G, o.getHeroMaxHp);
    bar.dataset.needCount = String(prev.needCount);
    bar.dataset.affordableCount = String(prev.affordableCount);
    var summary = prev.needCount === 0
      ? (isEn ? 'All active squad heroes are at full HP & disease-free' : '出征小队全员满血无伤病，可直接出征')
      : (prev.affordableCount > 0
          ? (isEn
              ? ('<b>' + prev.affordableCount + '/' + prev.needCount + '</b> squad heroes ready to heal · <b style="color:#fde047">' + prev.affordableCost + '🪙</b>')
              : ('出征小队 <b style="color:#6ee7b7">' + prev.affordableCount + '/' + prev.needCount + ' 人</b> 可一键满血清病 · 需 <b style="color:#fde047">' + prev.affordableCost + '🪙</b>'))
          : (isEn
              ? ('Need <b>' + prev.unitCost + '🪙</b> per hero (insufficient Gold)')
              : ('小队 ' + prev.needCount + ' 人待治疗，单人需 <b style="color:#fde047">' + prev.unitCost + '🪙</b>（当前金币不足）')));

    bar.innerHTML =
      '<div class="dd-sq-rec-info">' +
        '<div><b>💉 ' + (isEn ? 'One-Tap Squad Recovery' : '全队一键伤病全愈') + '</b> · ' + summary + '</div>' +
        '<div class="dd-sq-rec-sub">' + (isEn ? 'Prioritizes lowest HP & diseased squad members; uses exact facility discount.' : '优先治疗血量最低与带病英雄，严格按疗养院折扣结算，绝不超扣。') + '</div>' +
      '</div>' +
      '<button type="button" id="btnSquadQuickHeal" class="dd-sq-rec-btn"' + (prev.affordableCount > 0 ? '' : ' disabled') + '>' +
        (isEn ? ('💉 Heal Squad (' + prev.affordableCount + ')') : ('💉 全队全愈 (' + prev.affordableCount + '人)')) +
      '</button>';

    var btn = document.getElementById('btnSquadQuickHeal');
    if (btn) {
      btn.onclick = function () {
        var res = executeSquadHeal(G, o.getHeroMaxHp);
        if (typeof o.onRecovered === 'function') o.onRecovered(res);
      };
    }
    return prev;
  }

  function renderTavernRecoveryBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('tavernGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean(G && G.lang === 'en');
    var bar = document.getElementById('ddTavernQuickAleBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddTavernQuickAleBar';
      bar.className = 'dd-sq-rec-bar is-tavern';
      grid.parentNode.insertBefore(bar, grid);
    }

    var prev = previewSquadAle(G);
    bar.dataset.needCount = String(prev.needCount);
    bar.dataset.affordableCount = String(prev.affordableCount);
    var summary = prev.needCount === 0
      ? (isEn ? 'No stressed squad heroes eligible for Quick Ale this week' : '出征小队暂无压力或本周已全员饮酒减压')
      : (prev.affordableCount > 0
          ? (isEn
              ? ('<b>' + prev.affordableCount + '/' + prev.needCount + '</b> squad heroes -25 Stress · <b style="color:#fde047">' + prev.affordableCost + '🪙</b>')
              : ('出征小队 <b style="color:#fde047">' + prev.affordableCount + '/' + prev.needCount + ' 人</b> 可应急减压 -25 · 需 <b style="color:#fde047">' + prev.affordableCost + '🪙</b>'))
          : (isEn
              ? ('Need <b>' + prev.unitCost + '🪙</b> per hero (insufficient Gold)')
              : ('小队 ' + prev.needCount + ' 人待减压，单人需 <b style="color:#fde047">' + prev.unitCost + '🪙</b>（当前金币不足）')));

    bar.innerHTML =
      '<div class="dd-sq-rec-info">' +
        '<div><b>🍺 ' + (isEn ? 'One-Tap Squad Stress Relief' : '全队一键应急减压') + '</b> · ' + summary + '</div>' +
        '<div class="dd-sq-rec-sub">' + (isEn ? 'Prioritizes highest-stress squad members; respects 1×/week limit.' : '优先安抚高压英雄，严格遵守每周 1 次应急畅饮上限与设施折扣。') + '</div>' +
      '</div>' +
      '<button type="button" id="btnSquadQuickAle" class="dd-sq-rec-btn"' + (prev.affordableCount > 0 ? '' : ' disabled') + '>' +
        (isEn ? ('🍺 Destress (' + prev.affordableCount + ')') : ('🍺 全队减压 (' + prev.affordableCount + '人)')) +
      '</button>';

    var btn = document.getElementById('btnSquadQuickAle');
    if (btn) {
      btn.onclick = function () {
        var res = executeSquadAle(G);
        if (typeof o.onRecovered === 'function') o.onRecovered(res);
      };
    }
    return prev;
  }

  global.DDSquadRecoveryBar = {
    getFacilityDiscount: getFacilityDiscount,
    previewSquadHeal: previewSquadHeal,
    executeSquadHeal: executeSquadHeal,
    previewSquadAle: previewSquadAle,
    executeSquadAle: executeSquadAle,
    renderSanitariumRecoveryBar: renderSanitariumRecoveryBar,
    renderTavernRecoveryBar: renderTavernRecoveryBar,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_expedition_intel_bar.js === */
/* ============================================================================
   M5_R53: Expedition Difficulty Intel & Supply Fee Preview Bar
   - Renders #ddExpeditionIntelBar right above #regionMapGrid in #secExpedition.
   - Reads real DD_DIFFICULTIES scaling (hpMul/dmgMul/stressMul/lootMul),
     exact supply fee & barebones fallback rules, and active squad avg resolve
     level vs recommended tier.
   - Live-updates when #mapDiffSelect or #mapLengthSelect changes.
   - Zero MutationObserver, zero backdrop-filter, responsive 390px mobile safe.
   ============================================================================ */
(function (global) {
  'use strict';

  var REC_LV = { apprentice: 0, veteran: 2, champion: 4, darkest: 5 };

  function computeExpeditionPreview(G, diffId, totalFloors, diffsMap) {
    var dKey = String(diffId || 'apprentice');
    var floors = Math.max(1, Math.min(3, Number(totalFloors || 3)));
    var diffs = diffsMap || (global.DD_DIFFICULTIES || {});
    var spec = diffs[dKey] || diffs.apprentice || {
      id: dKey, zh: dKey, hpMul: 1, dmgMul: 1, stressMul: 1, lootMul: 1
    };

    var week = Number((G && G.week) || 1);
    var gold = Number((G && G.gold) || 0);
    var torches = Number((G && G.torches) || 0);
    var rawFee = (week <= 2 || floors <= 1) ? 0 : (floors === 3 ? 420 : 260);
    var barebones = rawFee > 0 && gold < rawFee;
    var paidFee = barebones ? 0 : rawFee;
    var torchSpend = torches >= 2 ? 2 : 0;

    var roster = (G && Array.isArray(G.roster)) ? G.roster : [];
    var uids = (G && Array.isArray(G.partyUids) && G.partyUids.length)
      ? G.partyUids
      : roster.slice(0, 4).map(function (h) { return h.uid; });
    var squad = [];
    for (var i = 0; i < uids.length; i++) {
      var h = roster.find(function (x) { return x && x.uid === uids[i]; });
      if (h) squad.push(h);
    }
    var avgLv = squad.length
      ? squad.reduce(function (s, h) { return s + Number(h.level || 0); }, 0) / squad.length
      : 0;
    var recLv = REC_LV[dKey] != null ? REC_LV[dKey] : 0;
    var gap = avgLv - recLv;
    var tier = gap >= 0 ? 'ready' : (gap >= -1.5 ? 'caution' : 'danger');

    return {
      diffId: dKey,
      diffZh: spec.zh || dKey,
      floors: floors,
      hpMul: Number(spec.hpMul || 1),
      dmgMul: Number(spec.dmgMul || 1),
      stressMul: Number(spec.stressMul || 1),
      lootMul: Number(spec.lootMul || 1),
      rawFee: rawFee,
      paidFee: paidFee,
      barebones: barebones,
      torchSpend: torchSpend,
      weekFree: week <= 2 && floors > 1,
      avgLv: Math.round(avgLv * 10) / 10,
      recLv: recLv,
      matchupTier: tier,
    };
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddExpeditionIntelStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddExpeditionIntelStyle';
    st.textContent =
      '#ddExpeditionIntelBar{margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:rgba(20,24,46,0.92);border:1.5px solid rgba(96,165,250,0.45);display:flex;flex-direction:column;gap:6px;font-size:12px;color:#e2e8f0;line-height:1.4;}' +
      '#ddExpeditionIntelBar .dd-ei-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;}' +
      '#ddExpeditionIntelBar .dd-ei-badge{padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:800;white-space:nowrap;}' +
      '#ddExpeditionIntelBar .dd-ei-badge.ready{background:rgba(16,185,129,0.22);border:1px solid #34d399;color:#a7f3d0;}' +
      '#ddExpeditionIntelBar .dd-ei-badge.caution{background:rgba(245,158,11,0.22);border:1px solid #fbbf24;color:#fde68a;}' +
      '#ddExpeditionIntelBar .dd-ei-badge.danger{background:rgba(239,68,68,0.24);border:1px solid #f87171;color:#fecaca;}' +
      '#ddExpeditionIntelBar .dd-ei-chips{display:flex;flex-wrap:wrap;gap:6px;}' +
      '#ddExpeditionIntelBar .dd-ei-chip{padding:3px 8px;border-radius:8px;background:rgba(15,23,42,0.75);border:1px solid rgba(148,163,184,0.3);font-size:11.5px;color:#cbd5e1;}';
    document.head.appendChild(st);
  }

  function renderExpeditionIntelBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('regionMapGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var diffSel = document.getElementById('mapDiffSelect');
    var lenSel = document.getElementById('mapLengthSelect');
    var diffId = (diffSel && diffSel.value) || 'apprentice';
    var floors = Number((lenSel && lenSel.value) || 3);
    var isEn = Boolean(G && G.lang === 'en');

    var info = computeExpeditionPreview(G, diffId, floors, o.difficulties || global.DD_DIFFICULTIES);

    var bar = document.getElementById('ddExpeditionIntelBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddExpeditionIntelBar';
      grid.parentNode.insertBefore(bar, grid);
    }

    var badgeText = info.matchupTier === 'ready'
      ? (isEn ? '✅ Squad Ready' : '✅ 战力稳健')
      : (info.matchupTier === 'caution'
          ? (isEn ? '⚠️ Challenging · Upgrade Advised' : '⚠️ 略有压力 · 建议先强化')
          : (isEn ? '🔥 High Risk · Under-leveled' : '🔥 越级高压攻坚'));

    var feeText = info.barebones
      ? (isEn ? '0🪙 (Free Light Kit Fallback)' : '0🪙（金币不足自动转轻装免押金补给）')
      : (info.paidFee === 0
          ? (info.weekFree
              ? (isEn ? '0🪙 (Week 1-2 Free Supplies)' : '0🪙（前2周目新手免补给费）')
              : (isEn ? '0🪙 (1-Floor Free Entry)' : '0🪙（1层速刷免补给费）'))
          : (info.paidFee + '🪙'));

    bar.dataset.diffId = info.diffId;
    bar.dataset.floors = String(info.floors);
    bar.dataset.matchup = info.matchupTier;
    bar.innerHTML =
      '<div class="dd-ei-top">' +
        '<div><b>🧭 ' + (isEn ? 'Expedition Intel' : '远征情报与补给预估') + '</b> · ' +
          '<b style="color:#93c5fd">' + info.diffZh + '</b> · ' + info.floors + (isEn ? 'F' : ' 层') +
        '</div>' +
        '<span class="dd-ei-badge ' + info.matchupTier + '">' + badgeText + ' (Lv.' + info.avgLv + '/' + info.recLv + ')</span>' +
      '</div>' +
      '<div class="dd-ei-chips">' +
        '<span class="dd-ei-chip">' + (isEn ? 'Enemy HP ' : '敌血 ') + '<b>×' + info.hpMul.toFixed(2) + '</b></span>' +
        '<span class="dd-ei-chip">' + (isEn ? 'Enemy DMG ' : '敌伤 ') + '<b>×' + info.dmgMul.toFixed(2) + '</b></span>' +
        '<span class="dd-ei-chip">' + (isEn ? 'Stress ' : '压力 ') + '<b>×' + info.stressMul.toFixed(2) + '</b></span>' +
        '<span class="dd-ei-chip" style="color:#fde047">' + (isEn ? 'Loot ' : '战利品 ') + '<b>×' + info.lootMul.toFixed(2) + '</b></span>' +
        '<span class="dd-ei-chip">' + (isEn ? 'Supply Fee: ' : '补给费：') + '<b>' + feeText + '</b></span>' +
        '<span class="dd-ei-chip">' + (isEn ? 'Torch: ' : '火把：') + '<b>-' + info.torchSpend + '🔥</b></span>' +
      '</div>';

    var bindRefresh = function (el) {
      if (el && !el.dataset.ddIntelBound) {
        el.dataset.ddIntelBound = '1';
        el.addEventListener('change', function () {
          renderExpeditionIntelBar(G, o);
        });
      }
    };
    bindRefresh(diffSel);
    bindRefresh(lenSel);
    return info;
  }

  global.DDExpeditionIntelBar = {
    computeExpeditionPreview: computeExpeditionPreview,
    renderExpeditionIntelBar: renderExpeditionIntelBar,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_guild_squad_upgrade.js === */
/* ============================================================================
   M5_R54: Guild One-Tap Squad Skill Upgrade Bar
   - Renders #ddGuildSquadUpgradeBar above #guildGrid in #secGuild.
   - Uses exact in-game Guild level cap (G.facilities.guild) and discount
     formula: cost = Math.round((150 + (h.skillLv - 1) * 90) * gDisc).
   - Upgrades lowest-skillLv active squad members first within available Gold.
   - Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
   ============================================================================ */
(function (global) {
  'use strict';

  function getGuildDiscount(G) {
    var curGLv = (G && G.facilities && G.facilities.guild) || 1;
    return {
      guildLv: curGLv,
      disc: Math.max(0.5, 1 - (curGLv - 1) * 0.10),
    };
  }

  function getHeroSkillUpgradeCost(skillLv, disc) {
    var lv = Math.max(1, Number(skillLv || 1));
    return Math.round((150 + (lv - 1) * 90) * disc);
  }

  function getActiveSquad(G) {
    if (!G || !Array.isArray(G.roster)) return [];
    var uids = (Array.isArray(G.partyUids) && G.partyUids.length)
      ? G.partyUids
      : G.roster.slice(0, 4).map(function (h) { return h.uid; });
    var out = [];
    for (var i = 0; i < uids.length; i++) {
      var h = G.roster.find(function (x) { return x && x.uid === uids[i]; });
      if (h) out.push(h);
    }
    return out;
  }

  function previewSquadSkillUpgrade(G) {
    var info = getGuildDiscount(G);
    var squad = getActiveSquad(G);
    var candidates = [];
    for (var i = 0; i < squad.length; i++) {
      var h = squad[i];
      var lv = Math.max(1, Number(h.skillLv || 1));
      if (lv < info.guildLv) {
        candidates.push({
          hero: h,
          skillLv: lv,
          cost: getHeroSkillUpgradeCost(lv, info.disc),
        });
      }
    }
    candidates.sort(function (a, b) { return a.skillLv - b.skillLv; });

    var gold = Number((G && G.gold) || 0);
    var remGold = gold;
    var affordable = [];
    var affordableCost = 0;
    var totalCost = 0;
    for (var j = 0; j < candidates.length; j++) {
      totalCost += candidates[j].cost;
      if (remGold >= candidates[j].cost) {
        remGold -= candidates[j].cost;
        affordable.push(candidates[j]);
        affordableCost += candidates[j].cost;
      }
    }
    return {
      guildLv: info.guildLv,
      disc: info.disc,
      eligibleCount: candidates.length,
      affordableCount: affordable.length,
      totalCost: totalCost,
      affordableCost: affordableCost,
      minCost: candidates.length ? candidates[0].cost : 0,
      affordable: affordable,
    };
  }

  function executeSquadSkillUpgrade(G) {
    var prev = previewSquadSkillUpgrade(G);
    if (!prev.affordableCount) {
      return { count: 0, spent: 0, remainingEligible: prev.eligibleCount };
    }
    var upgraded = 0;
    var spent = 0;
    for (var i = 0; i < prev.affordable.length; i++) {
      var c = prev.affordable[i];
      if ((G.gold || 0) < c.cost) break;
      if ((c.hero.skillLv || 1) >= prev.guildLv) continue;
      G.gold -= c.cost;
      c.hero.skillLv = (c.hero.skillLv || 1) + 1;
      upgraded++;
      spent += c.cost;
    }
    return {
      count: upgraded,
      spent: spent,
      remainingEligible: Math.max(0, prev.eligibleCount - upgraded),
    };
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddGuildSquadUpgradeStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddGuildSquadUpgradeStyle';
    st.textContent =
      '#ddGuildSquadUpgradeBar{margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:rgba(28,22,48,0.92);border:1.5px solid rgba(192,132,252,0.45);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}' +
      '#ddGuildSquadUpgradeBar .dd-gu-info{flex:1 1 210px;min-width:0;font-size:12px;color:#f3e8ff;line-height:1.4;}' +
      '#ddGuildSquadUpgradeBar .dd-gu-sub{font-size:11px;color:#d8b4fe;margin-top:2px;}' +
      '#btnGuildSquadUpgrade{min-height:44px;min-width:156px;padding:6px 14px;border-radius:10px;font-size:12.5px;font-weight:800;cursor:pointer;border:1.5px solid #c084fc;background:linear-gradient(180deg,#581c87,#3b0764);color:#f5d0fe;white-space:nowrap;}' +
      '#btnGuildSquadUpgrade:disabled{opacity:0.45;cursor:not-allowed;}';
    document.head.appendChild(st);
  }

  function renderGuildSquadUpgradeBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('guildGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean(G && G.lang === 'en');
    var bar = document.getElementById('ddGuildSquadUpgradeBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddGuildSquadUpgradeBar';
      grid.parentNode.insertBefore(bar, grid);
    }

    var prev = previewSquadSkillUpgrade(G);
    bar.dataset.guildLv = String(prev.guildLv);
    bar.dataset.eligibleCount = String(prev.eligibleCount);
    bar.dataset.affordableCount = String(prev.affordableCount);

    var summary = prev.eligibleCount === 0
      ? (isEn
          ? ('All active squad heroes reached Guild cap (Lv.' + prev.guildLv + ')')
          : ('出征小队已全员达到当前公会技能上限（Lv.' + prev.guildLv + '），升级城镇公会可解锁更高阶位'))
      : (prev.affordableCount > 0
          ? (isEn
              ? ('<b>' + prev.affordableCount + '/' + prev.eligibleCount + '</b> squad heroes ready for +1 Skill Lv · <b style="color:#fde047">' + prev.affordableCost + '🪙</b>')
              : ('出征小队 <b style="color:#e9d5ff">' + prev.affordableCount + '/' + prev.eligibleCount + ' 人</b> 可一键升阶 +1 · 需 <b style="color:#fde047">' + prev.affordableCost + '🪙</b>'))
          : (isEn
              ? (prev.eligibleCount + ' squad heroes eligible · Next upgrade needs <b>' + prev.minCost + '🪙</b>')
              : ('小队 ' + prev.eligibleCount + ' 人可升阶，最低需 <b style="color:#fde047">' + prev.minCost + '🪙</b>（当前金币不足）')));

    bar.innerHTML =
      '<div class="dd-gu-info">' +
        '<div><b>📜 ' + (isEn ? 'One-Tap Squad Skill Upgrade' : '全队技能一键升阶') + '</b> · ' + summary + '</div>' +
        '<div class="dd-gu-sub">' + (isEn ? 'Prioritizes lowest skill-level squad heroes; uses exact Guild cap & discount.' : '优先提升技能阶位最低的出征英雄，严格按公会等级上限与折扣结算。') + '</div>' +
      '</div>' +
      '<button type="button" id="btnGuildSquadUpgrade"' + (prev.affordableCount > 0 ? '' : ' disabled') + '>' +
        (isEn ? ('📜 Upgrade Squad (' + prev.affordableCount + ')') : ('📜 全队升阶 (' + prev.affordableCount + '人)')) +
      '</button>';

    var btn = document.getElementById('btnGuildSquadUpgrade');
    if (btn) {
      btn.onclick = function () {
        var res = executeSquadSkillUpgrade(G);
        if (typeof o.onUpgraded === 'function') o.onUpgraded(res);
      };
    }
    return prev;
  }

  global.DDGuildSquadUpgrade = {
    getGuildDiscount: getGuildDiscount,
    getHeroSkillUpgradeCost: getHeroSkillUpgradeCost,
    previewSquadSkillUpgrade: previewSquadSkillUpgrade,
    executeSquadSkillUpgrade: executeSquadSkillUpgrade,
    renderGuildSquadUpgradeBar: renderGuildSquadUpgradeBar,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_roster_filter_bar.js === */
/* ============================================================================
   M5_R55: Roster Filter, Smart Sort & Healthy Squad Auto-Fill Bar
   - Renders #ddRosterToolbar right above #rosterGrid in #secStagecoach
     (below #stagecoachGrid so desktop 5-col stagecoach layout is untouched).
   - Supports instant filtering (all / in_party / needs_care / resting),
     deterministic sorting (default / level / stress / hp_ratio), and 1-tap
     healthy squad auto-fill (#btnRosterAutoFillSquad) when partyUids < 4.
   - Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
   ============================================================================ */
(function (global) {
  'use strict';

  function getHeroHealthRatio(h, getMaxHpFn) {
    if (!h) return 1;
    var maxHp = typeof getMaxHpFn === 'function' ? Number(getMaxHpFn(h) || h.maxHp || 100) : Number((h.stats && h.stats.maxHp) || h.maxHp || 100);
    var hp = Number(h.hp != null ? h.hp : maxHp);
    return maxHp > 0 ? hp / maxHp : 1;
  }

  function heroNeedsCare(h, getMaxHpFn) {
    if (!h) return false;
    var ratio = getHeroHealthRatio(h, getMaxHpFn);
    var stress = Number(h.stress || 0);
    var hasDisease = Array.isArray(h.diseases) && h.diseases.length > 0;
    var hasAff = Boolean(h.resolveState && h.resolveState.type === 'affliction');
    return ratio < 0.85 || stress >= 40 || !!h.injured || hasDisease || hasAff;
  }

  function computeFilteredSortedUids(G, filterMode, sortMode, getMaxHpFn) {
    if (!G || !Array.isArray(G.roster)) return [];
    var partySet = new Set(Array.isArray(G.partyUids) ? G.partyUids : []);
    var restSet = new Set(Array.isArray(G.restingUids) ? G.restingUids : []);
    var f = String(filterMode || 'all');
    var s = String(sortMode || 'default');

    var list = G.roster.map(function (h, idx) {
      return {
        h: h,
        uid: h.uid,
        idx: idx,
        inParty: partySet.has(h.uid),
        resting: restSet.has(h.uid),
        needsCare: heroNeedsCare(h, getMaxHpFn),
        hpRatio: getHeroHealthRatio(h, getMaxHpFn),
        stress: Number(h.stress || 0),
        level: Number(h.level || 0),
      };
    });

    if (f === 'in_party') list = list.filter(function (x) { return x.inParty; });
    else if (f === 'needs_care') list = list.filter(function (x) { return x.needsCare; });
    else if (f === 'resting') list = list.filter(function (x) { return x.resting; });

    if (s === 'level_desc') {
      list.sort(function (a, b) { return (b.level - a.level) || (a.idx - b.idx); });
    } else if (s === 'stress_desc') {
      list.sort(function (a, b) { return (b.stress - a.stress) || (a.idx - b.idx); });
    } else if (s === 'hp_asc') {
      list.sort(function (a, b) { return (a.hpRatio - b.hpRatio) || (a.idx - b.idx); });
    }
    return list.map(function (x) { return x.uid; });
  }

  function autoFillHealthySquad(G, getMaxHpFn) {
    if (!G || !Array.isArray(G.roster)) return { added: 0, partyCount: 0 };
    if (!Array.isArray(G.partyUids)) G.partyUids = [];
    var restSet = new Set(Array.isArray(G.restingUids) ? G.restingUids : []);
    // Clean stale/resting UIDs first
    var validSet = new Set(G.roster.map(function (h) { return h.uid; }));
    G.partyUids = G.partyUids.filter(function (u) { return validSet.has(u) && !restSet.has(u); });
    if (G.partyUids.length >= 4) return { added: 0, partyCount: G.partyUids.length };

    var inParty = new Set(G.partyUids);
    var avail = G.roster.filter(function (h) { return !inParty.has(h.uid) && !restSet.has(h.uid); });
    avail.sort(function (a, b) {
      var ra = getHeroHealthRatio(a, getMaxHpFn);
      var rb = getHeroHealthRatio(b, getMaxHpFn);
      var sa = (ra * 100) - (Number(a.stress || 0) * 0.6) + (Number(a.level || 0) * 8) - (a.injured ? 30 : 0);
      var sb = (rb * 100) - (Number(b.stress || 0) * 0.6) + (Number(b.level || 0) * 8) - (b.injured ? 30 : 0);
      return sb - sa;
    });

    var added = 0;
    for (var i = 0; i < avail.length && G.partyUids.length < 4; i++) {
      G.partyUids.push(avail[i].uid);
      added++;
    }
    return { added: added, partyCount: G.partyUids.length };
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddRosterToolbarStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddRosterToolbarStyle';
    st.textContent =
      'body.dd-m5r37-onboarding #ddRosterToolbar{display:none!important;}' +
      '#ddRosterToolbar{margin:6px 0 10px;padding:8px 10px;border-radius:12px;background:rgba(22,19,40,0.92);border:1.5px solid rgba(148,163,184,0.35);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;}' +
      '#ddRosterToolbar .dd-rt-filters{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}' +
      '#ddRosterToolbar .dd-rt-chip{min-height:44px;padding:6px 11px;border-radius:10px;border:1px solid rgba(148,163,184,0.4);background:#1b1633;color:#cbd5e1;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;}' +
      '#ddRosterToolbar .dd-rt-chip.active{border-color:#fbbf24;background:rgba(251,191,36,0.2);color:#fef08a;}' +
      '#ddRosterToolbar .dd-rt-right{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}' +
      '#ddRosterSortSel{min-height:44px;padding:6px 10px;border-radius:10px;background:#1b1633;color:#e2e8f0;border:1px solid rgba(148,163,184,0.45);font-size:12px;font-weight:700;}' +
      '#btnRosterAutoFillSquad{min-height:44px;min-width:136px;padding:6px 12px;border-radius:10px;border:1.5px solid #34d399;background:linear-gradient(180deg,#065f46,#064e3b);color:#d1fae5;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;}' +
      '#btnRosterAutoFillSquad:disabled{opacity:0.45;cursor:not-allowed;}';
    document.head.appendChild(st);
  }

  function applyFilterAndSortDom(G, grid, filterMode, sortMode, getMaxHpFn) {
    if (!grid) return 0;
    var cards = Array.prototype.slice.call(grid.children);
    var byUid = Object.create(null);
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var marker = c.querySelector('[data-goto-guild]');
      var uid = (marker && marker.getAttribute('data-goto-guild')) || (G.roster[i] && G.roster[i].uid);
      if (uid) {
        c.dataset.rosterUid = uid;
        byUid[uid] = c;
      }
    }
    var visibleUids = computeFilteredSortedUids(G, filterMode, sortMode, getMaxHpFn);
    var visSet = new Set(visibleUids);
    for (var k = 0; k < cards.length; k++) {
      var u = cards[k].dataset.rosterUid;
      cards[k].style.display = (!u || visSet.has(u)) ? '' : 'none';
    }
    for (var j = 0; j < visibleUids.length; j++) {
      var el = byUid[visibleUids[j]];
      if (el) grid.appendChild(el);
    }
    return visibleUids.length;
  }

  function renderRosterToolbar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('rosterGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean(G && G.lang === 'en');
    var filterMode = global._ddRosterFilter || 'all';
    var sortMode = global._ddRosterSort || 'default';

    var bar = document.getElementById('ddRosterToolbar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddRosterToolbar';
      grid.parentNode.insertBefore(bar, grid);
    }

    var restSet = new Set(Array.isArray(G.restingUids) ? G.restingUids : []);
    var partyLen = Array.isArray(G.partyUids) ? G.partyUids.length : 0;
    var availToFill = (G.roster || []).filter(function (h) {
      return !(G.partyUids || []).includes(h.uid) && !restSet.has(h.uid);
    }).length;
    var canFill = partyLen < 4 && availToFill > 0;
    var careCount = (G.roster || []).filter(function (h) { return heroNeedsCare(h, o.getHeroMaxHp); }).length;

    bar.dataset.filter = filterMode;
    bar.dataset.sort = sortMode;
    bar.innerHTML =
      '<div class="dd-rt-filters">' +
        '<button type="button" class="dd-rt-chip' + (filterMode === 'all' ? ' active' : '') + '" data-rt-filter="all">' + (isEn ? 'All' : '全部') + ' (' + (G.roster || []).length + ')</button>' +
        '<button type="button" class="dd-rt-chip' + (filterMode === 'in_party' ? ' active' : '') + '" data-rt-filter="in_party">🛡️ ' + (isEn ? 'Squad' : '出战中') + ' (' + partyLen + ')</button>' +
        '<button type="button" class="dd-rt-chip' + (filterMode === 'needs_care' ? ' active' : '') + '" data-rt-filter="needs_care">🩺 ' + (isEn ? 'Needs Care' : '伤病/高压') + ' (' + careCount + ')</button>' +
        '<button type="button" class="dd-rt-chip' + (filterMode === 'resting' ? ' active' : '') + '" data-rt-filter="resting">⛺ ' + (isEn ? 'Resting' : '休养中') + ' (' + restSet.size + ')</button>' +
      '</div>' +
      '<div class="dd-rt-right">' +
        '<select id="ddRosterSortSel" aria-label="Roster Sort">' +
          '<option value="default"' + (sortMode === 'default' ? ' selected' : '') + '>' + (isEn ? 'Default Order' : '默认排序') + '</option>' +
          '<option value="level_desc"' + (sortMode === 'level_desc' ? ' selected' : '') + '>' + (isEn ? 'Level ↓' : '等级从高到低') + '</option>' +
          '<option value="stress_desc"' + (sortMode === 'stress_desc' ? ' selected' : '') + '>' + (isEn ? 'Stress ↓' : '压力从高到低') + '</option>' +
          '<option value="hp_asc"' + (sortMode === 'hp_asc' ? ' selected' : '') + '>' + (isEn ? 'HP% ↑' : '血量从低到高') + '</option>' +
        '</select>' +
        '<button type="button" id="btnRosterAutoFillSquad"' + (canFill ? '' : ' disabled') + '>' +
          (isEn ? ('⚡ Fill Squad (' + partyLen + '/4)') : ('⚡ 补齐健康小队 (' + partyLen + '/4)')) +
        '</button>' +
      '</div>';

    var visCount = applyFilterAndSortDom(G, grid, filterMode, sortMode, o.getHeroMaxHp);
    bar.dataset.visibleCount = String(visCount);

    bar.querySelectorAll('[data-rt-filter]').forEach(function (btn) {
      btn.onclick = function () {
        global._ddRosterFilter = btn.getAttribute('data-rt-filter') || 'all';
        renderRosterToolbar(G, o);
      };
    });
    var sel = document.getElementById('ddRosterSortSel');
    if (sel) {
      sel.onchange = function () {
        global._ddRosterSort = sel.value || 'default';
        renderRosterToolbar(G, o);
      };
    }
    var fillBtn = document.getElementById('btnRosterAutoFillSquad');
    if (fillBtn) {
      fillBtn.onclick = function () {
        var res = autoFillHealthySquad(G, o.getHeroMaxHp);
        if (typeof o.onSquadFilled === 'function') o.onSquadFilled(res);
      };
    }
    return { visibleCount: visCount, careCount: careCount, canFill: canFill };
  }

  global.DDRosterFilterBar = {
    heroNeedsCare: heroNeedsCare,
    computeFilteredSortedUids: computeFilteredSortedUids,
    autoFillHealthySquad: autoFillHealthySquad,
    renderRosterToolbar: renderRosterToolbar,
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
      if (typeof document !== 'undefined') {
        if (document.documentElement && document.documentElement.lang === 'en') return true;
        var bh = document.getElementById('btnLangHamlet');
        if (bh && /中文/.test(bh.textContent || '')) return true;
        var bs = document.getElementById('btnLangStage');
        if (bs && /中/.test(bs.textContent || '')) return true;
      }
      return !!(global && global.G && global.G.lang === 'en');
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
        ? '🔍 Search terms, reactions, or Apex Bosses...'
        : '🔍 搜术语 / 元素反应 / 关底首领（如：过载、流血、拉莱耶）');
      input.setAttribute('aria-label', en ? 'Search Codex entries' : '搜索图鉴条目');
    }
    if (clearBtn) {
      clearBtn.textContent = en ? '✕ Clear' : '✕ 清空';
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

      clearBtn.addEventListener('click', function () {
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
      global.DDEvents.on('sanctuary:lang_change', function () {
        sync();
      });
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
/**
 * Overload: Chibi-Dungeon — M5_R57 Dungeon Loot Haul Summary, Rarity Color-Coding & Live Bag Counter
 * Renders #ddLootHaulSummaryBar inside #cPaneLoot with live gold/ore/heirloom totals,
 * rarity breakdown, estimated liquidation value, room exploration progress, rarity-sorted items,
 * and live item count badge on #cTabLoot.
 * Zero MutationObserver, zero backdrop-filter, mobile-safe layout.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddDungeonLootSummaryStyles';

  var RARITY_META = {
    mythic:    { order: 0, zh: '神话', en: 'Mythic',    color: '#fb7185', bg: 'rgba(244,63,94,0.18)',  border: 'rgba(251,113,133,0.52)', estGold: 320 },
    legendary: { order: 1, zh: '传说', en: 'Legendary', color: '#fbbf24', bg: 'rgba(245,158,11,0.18)', border: 'rgba(251,191,36,0.52)',  estGold: 180 },
    epic:      { order: 2, zh: '史诗', en: 'Epic',      color: '#c084fc', bg: 'rgba(168,85,247,0.18)', border: 'rgba(192,132,252,0.5)',  estGold: 95  },
    rare:      { order: 3, zh: '精良', en: 'Rare',      color: '#38bdf8', bg: 'rgba(56,189,248,0.16)', border: 'rgba(56,189,248,0.48)',  estGold: 45  },
    uncommon:  { order: 4, zh: '优秀', en: 'Uncommon',  color: '#4ade80', bg: 'rgba(74,222,128,0.15)', border: 'rgba(74,222,128,0.45)',  estGold: 20  }
  };
  var RARITY_ORDER = ['mythic', 'legendary', 'epic', 'rare', 'uncommon'];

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
      '#ddLootHaulSummaryBar{display:flex;flex-direction:column;gap:5px;padding:7px 9px;margin-bottom:6px;border-radius:8px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.32);box-sizing:border-box;max-width:100%;}',
      '.dd-loot-sum-top{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:11.5px;color:#f8fafc;}',
      '.dd-loot-chip{display:inline-flex;align-items:center;gap:3px;padding:2px 6px;border-radius:6px;background:rgba(30,41,59,0.88);border:1px solid rgba(148,163,184,0.28);font-weight:700;font-size:11px;white-space:nowrap;}',
      '.dd-loot-chip.gold{color:#fde047;border-color:rgba(250,204,21,0.42);}',
      '.dd-loot-chip.est{color:#86efac;border-color:rgba(74,222,128,0.4);}',
      '.dd-loot-chip.room{color:#7dd3fc;border-color:rgba(56,189,248,0.38);}',
      '.dd-loot-sum-rarities{display:flex;flex-wrap:wrap;gap:4px;align-items:center;}',
      '.dd-loot-rar-pill{display:inline-flex;align-items:center;padding:1px 6px;border-radius:999px;font-size:10.5px;font-weight:800;border:1px solid transparent;white-space:nowrap;}',
      '.dd-loot-item-list{display:flex;flex-direction:column;gap:4px;max-width:100%;box-sizing:border-box;}',
      '.dd-loot-item-row{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 7px;border-radius:6px;background:rgba(20,16,40,0.84);border-left:3px solid #94a3b8;font-size:11.5px;box-sizing:border-box;max-width:100%;}',
      '.dd-loot-item-main{display:flex;align-items:center;gap:5px;min-width:0;flex:1 1 auto;overflow:hidden;}',
      '.dd-loot-item-name{font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dd-loot-item-set{font-size:10.5px;color:#cbd5e1;white-space:nowrap;flex-shrink:0;}',
      '.dd-loot-item-val{font-size:10.5px;color:#fde68a;font-weight:700;white-space:nowrap;flex-shrink:0;}',
      '.dd-loot-empty{padding:8px 6px;font-size:11.5px;color:#94a3b8;text-align:center;}'
    ].join('');
    document.head.appendChild(st);
  }

  function normalizeRarity(r) {
    var k = String(r || 'uncommon').toLowerCase();
    return RARITY_META[k] ? k : 'uncommon';
  }

  function computeLootSummary(exp, equipById) {
    var e = exp || {};
    var db = equipById || (global && global.DD_EQUIP_BY_ID) || {};
    var rawItems = Array.isArray(e.lootItems) ? e.lootItems : [];
    var counts = { mythic: 0, legendary: 0, epic: 0, rare: 0, uncommon: 0 };
    var estGearGold = 0;
    var items = [];

    for (var i = 0; i < rawItems.length; i++) {
      var id = rawItems[i];
      var it = db[id];
      if (!it) continue;
      var rar = normalizeRarity(it.rarity);
      var meta = RARITY_META[rar];
      counts[rar] = (counts[rar] || 0) + 1;
      estGearGold += meta.estGold;
      items.push({
        id: id,
        name: it.name || id,
        setZh: it.setZh || '',
        slot: it.slot || '',
        rarity: rar,
        order: meta.order,
        estGold: meta.estGold
      });
    }

    items.sort(function (a, b) {
      if (a.order !== b.order) return a.order - b.order;
      return String(a.name).localeCompare(String(b.name));
    });

    var rooms = (e.map && Array.isArray(e.map.rooms)) ? e.map.rooms : (Array.isArray(e.rooms) ? e.rooms : []);
    var visitedRooms = 0;
    for (var ri = 0; ri < rooms.length; ri++) {
      if (rooms[ri] && rooms[ri].visited) visitedRooms++;
    }

    var gold = Math.max(0, Math.round(Number(e.lootGold || 0)));
    var ore = Math.max(0, Math.round(Number(e.lootOre || 0)));
    var heirlooms = Math.max(0, Math.round(Number(e.lootHeirlooms || 0)));

    return {
      gold: gold,
      ore: ore,
      heirlooms: heirlooms,
      itemCount: items.length,
      counts: counts,
      estGearGold: estGearGold,
      totalEstGold: gold + estGearGold,
      floor: Number(e.floor || 1),
      visitedRooms: visitedRooms,
      totalRooms: rooms.length,
      items: items
    };
  }

  function renderLootPaneHtml(exp, equipById, isEn) {
    injectStyles();
    var en = !!isEn;
    var sum = computeLootSummary(exp, equipById);

    var topChips = [
      '<span class="dd-loot-chip gold">🪙 +' + sum.gold + 'G</span>',
      '<span class="dd-loot-chip">📦 ' + (en ? (sum.itemCount + ' Gear') : ('装备 ' + sum.itemCount + ' 件')) + '</span>',
      '<span class="dd-loot-chip est">💰 ' + (en ? ('Est. ' + sum.totalEstGold + 'G') : ('总估值 ≈ ' + sum.totalEstGold + 'G')) + '</span>'
    ];
    if (sum.ore > 0) {
      topChips.push('<span class="dd-loot-chip">⚒️ +' + sum.ore + '</span>');
    }
    if (sum.heirlooms > 0) {
      topChips.push('<span class="dd-loot-chip">🏺 +' + sum.heirlooms + '</span>');
    }
    if (sum.totalRooms > 0) {
      topChips.push('<span class="dd-loot-chip room">🗺️ ' + (en ? ('F' + sum.floor + ' · ' + sum.visitedRooms + '/' + sum.totalRooms) : ('第' + sum.floor + '层 · ' + sum.visitedRooms + '/' + sum.totalRooms + '房')) + '</span>');
    }

    var rarPills = [];
    for (var i = 0; i < RARITY_ORDER.length; i++) {
      var rk = RARITY_ORDER[i];
      var cnt = sum.counts[rk] || 0;
      if (cnt <= 0) continue;
      var rm = RARITY_META[rk];
      rarPills.push(
        '<span class="dd-loot-rar-pill" style="color:' + rm.color + ';background:' + rm.bg + ';border-color:' + rm.border + ';">' +
          escHtml(en ? rm.en : rm.zh) + ' ×' + cnt +
        '</span>'
      );
    }

    var summaryHtml =
      '<div id="ddLootHaulSummaryBar">' +
        '<div class="dd-loot-sum-top">' + topChips.join('') + '</div>' +
        (rarPills.length ? '<div class="dd-loot-sum-rarities">' + rarPills.join('') + '</div>' : '') +
      '</div>';

    if (!sum.items.length) {
      return summaryHtml +
        '<div class="dd-loot-empty">' +
          (en ? 'No gear looted yet — defeat enemies or open curios/vaults to collect loot.' : '尚未拾取装备，击败遭遇战或开启秘宝宝库即可收获战利品。') +
        '</div>';
    }

    var rowsHtml = sum.items.map(function (item) {
      var rm = RARITY_META[item.rarity] || RARITY_META.uncommon;
      var setLabel = item.setZh ? ('[' + escHtml(item.setZh) + ']') : '';
      return (
        '<div class="dd-loot-item-row" data-rarity="' + escHtml(item.rarity) + '" style="border-left-color:' + rm.color + ';">' +
          '<div class="dd-loot-item-main">' +
            '<span class="dd-loot-rar-pill" style="color:' + rm.color + ';background:' + rm.bg + ';border-color:' + rm.border + ';">' + escHtml(en ? rm.en : rm.zh) + '</span>' +
            '<span class="dd-loot-item-name" style="color:' + rm.color + ';">' + escHtml(item.name) + '</span>' +
            (setLabel ? '<span class="dd-loot-item-set">' + setLabel + '</span>' : '') +
          '</div>' +
          '<span class="dd-loot-item-val">≈' + item.estGold + 'G</span>' +
        '</div>'
      );
    }).join('');

    return summaryHtml + '<div class="dd-loot-item-list">' + rowsHtml + '</div>';
  }

  function syncLootTabBadge(exp, isEn) {
    if (typeof document === 'undefined') return false;
    var tab = document.getElementById('cTabLoot');
    if (!tab) return false;
    var n = (exp && Array.isArray(exp.lootItems)) ? exp.lootItems.length : 0;
    var base = isEn ? '🎁 Loot' : '🎁 战利品';
    var nextText = n > 0 ? (base + ' (' + n + ')') : base;
    if (tab.textContent !== nextText) {
      tab.textContent = nextText;
    }
    return true;
  }

  global.DDDungeonLootSummary = {
    version: 'm5_r57',
    RARITY_META: RARITY_META,
    computeLootSummary: computeLootSummary,
    renderLootPaneHtml: renderLootPaneHtml,
    syncLootTabBadge: syncLootTabBadge
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_floor_intel_hud.js === */
/**
 * Overload: Chibi-Dungeon — M5_R58 Dungeon Floor Intel & Adjacent Room Quick-Travel Bar
 * Renders #ddFloorIntelStrip inside #fullMapModal showing live floor progress, remaining
 * Treasure/Campfire/Elite/Encounter/Special POIs, active floor affix, and >=44px mobile-friendly
 * adjacent room quick-travel buttons.
 * Zero MutationObserver, zero backdrop-filter, mobile-safe layout.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddFloorIntelHudStyles';
  var STRIP_ID = 'ddFloorIntelStrip';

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
      '#' + STRIP_ID + '{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:10px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.32);box-sizing:border-box;max-width:100%;}',
      '.dd-fi-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}',
      '.dd-fi-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:700;background:rgba(30,41,59,0.9);border:1px solid rgba(148,163,184,0.28);color:#e2e8f0;white-space:nowrap;}',
      '.dd-fi-chip.goal{color:#fde047;border-color:rgba(250,204,21,0.48);}',
      '.dd-fi-chip.done{color:#86efac;border-color:rgba(74,222,128,0.45);}',
      '.dd-fi-chip.treasure{color:#fbbf24;border-color:rgba(245,158,11,0.45);}',
      '.dd-fi-chip.camp{color:#4ade80;border-color:rgba(74,222,128,0.45);}',
      '.dd-fi-chip.elite{color:#fb7185;border-color:rgba(244,63,94,0.45);}',
      '.dd-fi-chip.special{color:#7dd3fc;border-color:rgba(56,189,248,0.4);}',
      '.dd-fi-chip.affix{color:#f5d0fe;border-color:rgba(192,132,252,0.45);background:rgba(88,28,135,0.35);}',
      '.dd-fi-adj-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}',
      '.dd-fi-adj-label{font-size:11px;font-weight:800;color:#cbd5e1;white-space:nowrap;}',
      '.dd-floor-adj-btn{display:inline-flex;align-items:center;gap:5px;min-height:44px;padding:6px 12px;border-radius:9px;border:1px solid rgba(74,222,128,0.52);background:rgba(20,83,45,0.48);color:#ecfdf5;font-size:12px;font-weight:800;cursor:pointer;box-sizing:border-box;white-space:nowrap;}',
      '.dd-floor-adj-btn:hover{background:rgba(22,101,52,0.75);}',
      '.dd-floor-adj-btn.visited{border-color:rgba(148,163,184,0.42);background:rgba(30,41,59,0.78);color:#cbd5e1;}'
    ].join('');
    document.head.appendChild(st);
  }

  function computeFloorIntel(exp) {
    var e = exp || {};
    var map = e.map || {};
    var rooms = Array.isArray(map.rooms) ? map.rooms : [];
    var corridors = Array.isArray(map.corridors) ? map.corridors : [];

    var visitedRooms = 0;
    var clearedRooms = 0;
    var counts = {
      treasure: { rem: 0, tot: 0 },
      camp:     { rem: 0, tot: 0 },
      elite:    { rem: 0, tot: 0 },
      normal:   { rem: 0, tot: 0 },
      special:  { rem: 0, tot: 0 }
    };
    var goal = null;
    var byId = {};

    for (var i = 0; i < rooms.length; i++) {
      var r = rooms[i];
      if (!r) continue;
      byId[r.id] = r;
      if (r.visited) visitedRooms++;
      if (r.cleared) clearedRooms++;
      var t = r.type;
      if (t === 'treasure' || t === 'camp' || t === 'elite' || t === 'normal') {
        counts[t].tot++;
        if (!r.cleared) counts[t].rem++;
      } else if (t === 'curio' || t === 'peddler') {
        counts.special.tot++;
        if (!r.cleared) counts.special.rem++;
      } else if (t === 'boss' || t === 'stairs') {
        goal = { id: r.id, type: t, cleared: !!r.cleared, visited: !!r.visited, zh: r.zh || '', icon: r.icon || (t === 'boss' ? '👑' : '⬇️') };
      }
    }

    var adjacentRooms = [];
    if (map.inRoom !== false && typeof map.roomId === 'number') {
      var seenAdj = {};
      for (var ci = 0; ci < corridors.length; ci++) {
        var c = corridors[ci];
        if (!c) continue;
        var nextId = null;
        if (c.from === map.roomId) nextId = c.to;
        else if (c.to === map.roomId) nextId = c.from;
        if (nextId !== null && !seenAdj[nextId] && byId[nextId]) {
          seenAdj[nextId] = true;
          var nr = byId[nextId];
          adjacentRooms.push({
            id: nr.id,
            type: nr.type,
            zh: nr.zh || ('Room ' + nr.id),
            icon: nr.icon || '🚪',
            visited: !!nr.visited,
            cleared: !!nr.cleared
          });
        }
      }
    }

    return {
      floor: Number(e.floor || 1),
      totalFloors: Number(e.totalFloors || 1),
      totalRooms: rooms.length,
      visitedRooms: visitedRooms,
      clearedRooms: clearedRooms,
      counts: counts,
      goal: goal,
      affix: map.affix || null,
      inRoom: map.inRoom !== false,
      curRoomId: typeof map.roomId === 'number' ? map.roomId : 0,
      adjacentRooms: adjacentRooms
    };
  }

  function renderFloorIntelHtml(exp, isEn) {
    var en = !!isEn;
    var intel = computeFloorIntel(exp);

    var topChips = [
      '<span class="dd-fi-chip">🗺️ ' + (en
        ? ('Floor ' + intel.floor + '/' + intel.totalFloors + ' · Cleared ' + intel.clearedRooms + '/' + intel.totalRooms)
        : ('第 ' + intel.floor + '/' + intel.totalFloors + ' 层 · 已清 ' + intel.clearedRooms + '/' + intel.totalRooms + ' 房')) + '</span>'
    ];
    if (intel.goal) {
      var goalText;
      if (intel.goal.type === 'boss') {
        goalText = intel.goal.cleared
          ? (en ? '✅ Boss Defeated' : '✅ 首领已讨伐')
          : (en ? '👑 Boss Active' : '👑 首领待讨伐');
      } else {
        goalText = intel.goal.cleared
          ? (en ? '✅ Stairs Reached' : '✅ 阶梯已开启')
          : (en ? '⬇️ Stairs Ahead' : '⬇️ 下层阶梯待抵达');
      }
      topChips.push('<span class="dd-fi-chip ' + (intel.goal.cleared ? 'done' : 'goal') + '">' + escHtml(goalText) + '</span>');
    }
    if (intel.affix && intel.affix.zh) {
      topChips.push('<span class="dd-fi-chip affix" title="' + escHtml(intel.affix.desc || '') + '">' + escHtml(intel.affix.zh) + '</span>');
    }

    var poiChips = [
      { cls: 'treasure', ico: '🎁', zh: '宝库', en: 'Vault', c: intel.counts.treasure },
      { cls: 'camp',     ico: '🏕️', zh: '篝火', en: 'Camp',  c: intel.counts.camp },
      { cls: 'elite',    ico: '💀', zh: '精英', en: 'Elite', c: intel.counts.elite },
      { cls: '',         ico: '⚔️', zh: '遭遇', en: 'Fight', c: intel.counts.normal },
      { cls: 'special',  ico: '🏛️', zh: '奇遇/游商', en: 'Curio/Shop', c: intel.counts.special }
    ].filter(function (p) { return p.c && p.c.tot > 0; }).map(function (p) {
      var done = p.c.rem === 0;
      var lbl = en
        ? (p.ico + ' ' + p.en + ' ' + p.c.rem + '/' + p.c.tot)
        : (p.ico + ' ' + p.zh + (done ? ' 已清' : (' 剩 ' + p.c.rem + '/' + p.c.tot)));
      return '<span class="dd-fi-chip ' + (done ? 'done' : p.cls) + '">' + escHtml(lbl) + '</span>';
    });

    var adjHtml = '';
    if (intel.adjacentRooms.length) {
      var btns = intel.adjacentRooms.map(function (r) {
        var tag = r.cleared ? (en ? 'Cleared' : '已清') : (r.visited ? (en ? 'Visited' : '已探') : (en ? 'New' : '未探'));
        var arrow = r.visited ? '↩' : '➡';
        return '<button type="button" class="dd-floor-adj-btn' + (r.visited ? ' visited' : '') + '" data-intel-room="' + r.id + '">' +
          arrow + ' ' + escHtml(r.icon) + ' ' + escHtml(r.zh) + ' (' + escHtml(tag) + ')' +
        '</button>';
      }).join('');
      adjHtml = '<div class="dd-fi-adj-row"><span class="dd-fi-adj-label">' + (en ? 'Quick Move:' : '相邻直达：') + '</span>' + btns + '</div>';
    }

    return (
      '<div class="dd-fi-row">' + topChips.join('') + '</div>' +
      (poiChips.length ? '<div class="dd-fi-row">' + poiChips.join('') + '</div>' : '') +
      adjHtml
    );
  }

  function mountFloorIntel(exp, isEn, onSelectRoom) {
    if (typeof document === 'undefined') return false;
    var modal = document.getElementById('fullMapModal');
    var svg = document.getElementById('fullMapSvg');
    if (!modal || !svg || !svg.parentNode || !svg.parentNode.parentNode) return false;
    injectStyles();

    var box = svg.parentNode.parentNode;
    var strip = document.getElementById(STRIP_ID);
    if (!strip) {
      strip = document.createElement('div');
      strip.id = STRIP_ID;
      box.insertBefore(strip, svg.parentNode);
    }
    strip.innerHTML = renderFloorIntelHtml(exp, isEn);

    if (typeof onSelectRoom === 'function') {
      var btns = strip.querySelectorAll('[data-intel-room]');
      for (var i = 0; i < btns.length; i++) {
        (function (btn) {
          btn.onclick = function () {
            var rid = Number(btn.getAttribute('data-intel-room'));
            if (!isNaN(rid)) onSelectRoom(rid);
          };
        })(btns[i]);
      }
    }
    return true;
  }

  global.DDFloorIntelHud = {
    version: 'm5_r58',
    computeFloorIntel: computeFloorIntel,
    renderFloorIntelHtml: renderFloorIntelHtml,
    mountFloorIntel: mountFloorIntel
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_supply_triage_bar.js === */
/**
 * Overload: Chibi-Dungeon — M5_R59 Dungeon Supply Target Selector & Smart Triage Strip
 * Mounts #ddSupplyTriageBar at the top of #cPaneSupplies so players can 1-tap select
 * which hero receives Food/Bandage/Antivenom/HolyWater directly inside the Bag tab,
 * with live HP%/Stress/DoT indicators and smart highlight on urgently needed supplies.
 * Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddSupplyTriageBarStyles';
  var BAR_ID = 'ddSupplyTriageBar';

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
      '#' + BAR_ID + '{grid-column:1 / -1;display:flex;flex-direction:column;gap:5px;padding:7px 8px;border-radius:8px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.3);box-sizing:border-box;max-width:100%;}',
      '.dd-sup-triage-heroes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;width:100%;box-sizing:border-box;}',
      '.dd-sup-hero-pill{display:flex;flex-direction:column;justify-content:center;gap:2px;min-height:44px;padding:4px 7px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:rgba(30,41,59,0.84);color:#e2e8f0;font-size:11px;text-align:left;cursor:pointer;box-sizing:border-box;min-width:0;}',
      '.dd-sup-hero-pill.active{border-color:#facc15;background:rgba(113,63,18,0.45);box-shadow:0 0 0 1px rgba(250,204,21,0.32);}',
      '.dd-sup-hero-pill.urgent{border-color:rgba(248,113,113,0.62);}',
      '.dd-sup-hero-pill.active.urgent{border-color:#facc15;}',
      '.dd-sup-hero-top{display:flex;align-items:center;justify-content:space-between;gap:4px;font-weight:800;white-space:nowrap;overflow:hidden;}',
      '.dd-sup-hero-nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dd-sup-hero-meta{display:flex;align-items:center;gap:5px;font-size:10px;color:#cbd5e1;white-space:nowrap;}',
      '.dd-sup-hp-low{color:#fca5a5;font-weight:800;}',
      '.dd-sup-hp-ok{color:#86efac;font-weight:700;}',
      '.dd-sup-stress-hi{color:#f5d0fe;font-weight:800;}',
      '.dd-sup-triage-hint{font-size:11px;font-weight:700;color:#fde68a;line-height:1.35;}',
      '.dd-sup-triage-hint.ok{color:#86efac;}',
      '#cPaneSupplies .supply-item.dd-sup-recommended{border-color:#facc15 !important;box-shadow:0 0 0 1px rgba(250,204,21,0.45),inset 0 0 10px rgba(250,204,21,0.14) !important;}'
    ].join('');
    document.head.appendChild(st);
  }

  function hasStatus(hero, keys) {
    if (!hero) return false;
    var st = hero.statuses || hero.status || hero.effects || null;
    if (!st) return false;
    if (Array.isArray(st)) {
      for (var i = 0; i < st.length; i++) {
        var item = st[i];
        var k = String((item && (item.id || item.type || item.key)) || item || '').toLowerCase();
        for (var j = 0; j < keys.length; j++) {
          if (k.indexOf(keys[j]) !== -1) return true;
        }
      }
      return false;
    }
    if (typeof st === 'object') {
      for (var j2 = 0; j2 < keys.length; j2++) {
        var val = st[keys[j2]];
        if (val && ((typeof val === 'number' && val > 0) || (typeof val === 'object' && (val.stacks > 0 || val.turns > 0)))) {
          return true;
        }
      }
    }
    return false;
  }

  function computeSupplyTriage(exp, heroes, selectedUid, getHeroMaxHpFn) {
    var e = exp || {};
    var sup = e.supplies || {};
    var list = Array.isArray(heroes) ? heroes.filter(function (h) { return h && !h.dead && Number(h.hp) > 0; }) : [];
    var rows = list.map(function (h) {
      var uid = h.rosterUid || h.uid || '';
      var maxHp = Math.max(1, Number(h.maxHp || (typeof getHeroMaxHpFn === 'function' ? getHeroMaxHpFn(h) : 100) || 100));
      var hp = Math.max(0, Math.min(maxHp, Math.round(Number(h.hp || 0))));
      var hpPct = Math.round((hp / maxHp) * 100);
      var stress = Math.max(0, Math.round(Number(h.stress || 0)));
      var bleed = hasStatus(h, ['bleed']);
      var poisonOrBurn = hasStatus(h, ['blight', 'poison', 'burn']);
      var urgent = bleed || poisonOrBurn || hpPct < 70 || stress >= 60;
      var hDef = (global && global.DD_HERO_BY_ID && (global.DD_HERO_BY_ID[h.heroId] || global.DD_HERO_BY_ID[h.id])) || null;
      var fullName = String((hDef && (hDef.zh_name || hDef.zh || hDef.name)) || h.zh_name || h.zh || h.name || h.heroId || h.id || 'Hero');
      var shortName = fullName;
      return {
        uid: uid,
        name: fullName,
        shortName: shortName,
        hp: hp,
        maxHp: maxHp,
        hpPct: hpPct,
        stress: stress,
        bleed: bleed,
        poisonOrBurn: poisonOrBurn,
        urgent: urgent
      };
    });

    var activeRow = null;
    if (selectedUid) {
      activeRow = rows.find(function (r) { return r.uid === selectedUid; }) || null;
    }
    if (!activeRow) {
      activeRow = rows.find(function (r) { return r.urgent; }) || rows[0] || null;
    }
    var activeUid = activeRow ? activeRow.uid : '';

    var rec = [];
    var reasonsZh = [];
    var reasonsEn = [];
    var torchVal = Number(e.torch != null ? e.torch : 100);
    if (torchVal < 55 && Number(sup.torch || 0) > 0) {
      rec.push('torch');
      reasonsZh.push('🔥火把(光照' + Math.round(torchVal) + ')');
      reasonsEn.push('🔥Torch(' + Math.round(torchVal) + ')');
    }
    if (activeRow) {
      if (activeRow.bleed && Number(sup.bandage || 0) > 0) {
        rec.push('bandage');
        reasonsZh.push('🩹绷带(' + activeRow.shortName + '流血)');
        reasonsEn.push('🩹Bandage(' + activeRow.shortName + ' Bleed)');
      }
      if (activeRow.poisonOrBurn && Number(sup.antivenom || 0) > 0) {
        rec.push('antivenom');
        reasonsZh.push('🧪解毒剂(' + activeRow.shortName + '毒/灼)');
        reasonsEn.push('🧪Antivenom(' + activeRow.shortName + ' 持续伤害)');
      }
      if (activeRow.hpPct < 75 && Number(sup.food || 0) > 0) {
        rec.push('food');
        reasonsZh.push('🍖食物(' + activeRow.shortName + ' 生命 ' + activeRow.hpPct + '%)');
        reasonsEn.push('🍖Food(' + activeRow.shortName + ' ' + activeRow.hpPct + '%)');
      }
      if (activeRow.stress >= 55 && Number(sup.holywater || 0) > 0) {
        rec.push('holywater');
        reasonsZh.push('🏺圣水(' + activeRow.shortName + ' 压力' + activeRow.stress + ')');
        reasonsEn.push('🏺HolyWater(' + activeRow.shortName + ' Str ' + activeRow.stress + ')');
      }
    }
    if (rows.length > 0 && Number(sup.herbs || 0) > 0) {
      var avgStress = rows.reduce(function (s, r) { return s + r.stress; }, 0) / rows.length;
      if (avgStress >= 45) {
        rec.push('herbs');
        reasonsZh.push('🌿药草(全队均压' + Math.round(avgStress) + ')');
        reasonsEn.push('🌿Herbs(Avg Str ' + Math.round(avgStress) + ')');
      }
    }

    return {
      activeUid: activeUid,
      heroes: rows,
      recommendedSupIds: rec,
      hintZh: reasonsZh.length
        ? ('💡 推荐补给：' + reasonsZh.slice(0, 2).join(' · '))
        : ('✅ 目标：' + (activeRow ? activeRow.shortName : '全队') + '（点上方头像可切补给对象）'),
      hintEn: reasonsEn.length
        ? ('💡 Suggested: ' + reasonsEn.slice(0, 2).join(' · '))
        : ('✅ Target: ' + (activeRow ? activeRow.shortName : 'Party') + ' (tap hero to switch)')
    };
  }

  function renderTriageBarHtml(triage, isEn) {
    var en = !!isEn;
    var pillsHtml = (triage.heroes || []).map(function (h) {
      var isAct = h.uid === triage.activeUid;
      var flags = (h.bleed ? '🩸' : '') + (h.poisonOrBurn ? '☠️' : '');
      var hpCls = h.hpPct < 70 ? 'dd-sup-hp-low' : 'dd-sup-hp-ok';
      var stCls = h.stress >= 55 ? 'dd-sup-stress-hi' : '';
      return (
        '<button type="button" class="dd-sup-hero-pill' + (isAct ? ' active' : '') + (h.urgent ? ' urgent' : '') + '" data-sup-hero="' + escHtml(h.uid) + '">' +
          '<div class="dd-sup-hero-top">' +
            '<span class="dd-sup-hero-nm">' + (isAct ? '🎯 ' : '') + escHtml(h.shortName) + '</span>' +
            '<span>' + flags + '</span>' +
          '</div>' +
          '<div class="dd-sup-hero-meta">' +
            '<span class="' + hpCls + '">❤ ' + h.hpPct + '%</span>' +
            '<span class="' + stCls + '">⚡' + h.stress + '</span>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    var hasRec = triage.recommendedSupIds && triage.recommendedSupIds.length > 0;
    return (
      '<div id="' + BAR_ID + '">' +
        (pillsHtml ? '<div class="dd-sup-triage-heroes">' + pillsHtml + '</div>' : '') +
        '<div id="ddSupplyTriageHint" class="dd-sup-triage-hint' + (hasRec ? '' : ' ok') + '">' +
          escHtml(en ? triage.hintEn : triage.hintZh) +
        '</div>' +
      '</div>'
    );
  }

  function mountSupplyTriage(supEl, exp, heroes, selectedUid, getHeroMaxHpFn, isEn, onSelectHero) {
    if (typeof document === 'undefined' || !supEl) return null;
    injectStyles();
    var triage = computeSupplyTriage(exp, heroes, selectedUid, getHeroMaxHpFn);
    var oldBar = document.getElementById(BAR_ID);
    if (oldBar && oldBar.parentNode) oldBar.parentNode.removeChild(oldBar);

    var wrap = document.createElement('div');
    wrap.innerHTML = renderTriageBarHtml(triage, isEn);
    var barNode = wrap.firstElementChild;
    if (barNode) {
      supEl.insertBefore(barNode, supEl.firstChild);
      if (typeof onSelectHero === 'function') {
        var btns = barNode.querySelectorAll('[data-sup-hero]');
        for (var i = 0; i < btns.length; i++) {
          (function (btn) {
            btn.onclick = function () {
              var uid = btn.getAttribute('data-sup-hero');
              if (uid) onSelectHero(uid);
            };
          })(btns[i]);
        }
      }
    }

    var recSet = {};
    for (var ri = 0; ri < triage.recommendedSupIds.length; ri++) {
      recSet[triage.recommendedSupIds[ri]] = true;
    }
    var items = supEl.querySelectorAll('[data-sup]');
    for (var si = 0; si < items.length; si++) {
      var sid = items[si].getAttribute('data-sup');
      if (recSet[sid]) items[si].classList.add('dd-sup-recommended');
      else items[si].classList.remove('dd-sup-recommended');
    }
    return triage;
  }

  global.DDSupplyTriageBar = {
    version: 'm5_r59',
    computeSupplyTriage: computeSupplyTriage,
    renderTriageBarHtml: renderTriageBarHtml,
    mountSupplyTriage: mountSupplyTriage
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_settings_save_summary.js === */
/**
 * Overload: Chibi-Dungeon — M5_R60 Settings Save Health Snapshot & Active Mod Impact Summary Bar
 * Mounts #ddSettingsSaveSummaryBar inside #settingsModal showing live save progress,
 * storage footprint (KB), classified Mod/Difficulty rule profile, and a >=44px 1-tap
 * Copy Save JSON backup button for mobile/desktop players.
 * Zero MutationObserver, zero backdrop-filter, mobile-safe layout.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddSettingsSaveSummaryStyles';
  var BAR_ID = 'ddSettingsSaveSummaryBar';
  var COPY_BTN_ID = 'btnQuickCopySaveJson';
  var STATUS_ID = 'ddCopySaveStatus';
  var SAVE_KEY = 'overload_dd_rpg_save_v1';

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
    if (isVanilla) return { id: 'vanilla', zh: '⚖️ 原版平衡', en: '⚖️ Vanilla Balance' };

    if (hp >= 1.15 || dmg >= 1.15 || str >= 1.15 || m.deathsDoorGrace === false) {
      return { id: 'bloodmoon', zh: '🩸 血月硬核', en: '🩸 Bloodmoon Hardcore' };
    }
    if (loot >= 1.25 || hp <= 0.9 || dmg <= 0.9 || torch === 0 || m.noHeartAttack) {
      return { id: 'modfarm', zh: '⚡ 爽刷福利', en: '⚡ Relaxed Loot Mod' };
    }
    return { id: 'custom', zh: '🎛️ 自定义规则', en: '🎛️ Custom Rules' };
  }

  function readRawSave(overrideStr) {
    if (typeof overrideStr === 'string') return overrideStr;
    try {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(SAVE_KEY) || '';
      }
    } catch (_) {}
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
      ore: Math.max(0, Math.round(Number(g.ore || 0))),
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
    var prof = snap.profile || { id: 'vanilla', zh: '⚖️ 原版平衡', en: '⚖️ Vanilla Balance' };
    var mulText = en
      ? ('HP ' + snap.enemyHpMul.toFixed(2) + '× · DMG ' + snap.enemyDmgMul.toFixed(2) + '× · Loot ' + snap.lootMul.toFixed(2) + '×')
      : ('敌血 ' + snap.enemyHpMul.toFixed(2) + '× · 敌伤 ' + snap.enemyDmgMul.toFixed(2) + '× · 掉率 ' + snap.lootMul.toFixed(2) + '×');

    return (
      '<div class="dd-ss-row">' +
        '<span class="dd-ss-chip">📅 ' + (en ? ('Week ' + snap.week) : ('第 ' + snap.week + ' 周')) + '</span>' +
        '<span class="dd-ss-chip">👥 ' + (en ? (snap.rosterCount + ' Heroes') : (snap.rosterCount + ' 名英雄')) + '</span>' +
        '<span class="dd-ss-chip">🎒 ' + (en ? (snap.vaultCount + ' Vault') : ('仓库 ' + snap.vaultCount + ' 件')) + '</span>' +
        '<span class="dd-ss-chip gold">🪙 ' + snap.gold + 'G</span>' +
        '<span class="dd-ss-chip">💾 ' + snap.saveKb.toFixed(1) + ' KB</span>' +
      '</div>' +
      '<div class="dd-ss-foot">' +
        '<div class="dd-ss-row">' +
          '<span class="dd-ss-chip ' + escHtml(prof.id) + '">' + escHtml(en ? prof.en : prof.zh) + '</span>' +
          '<span class="dd-ss-muls">' + escHtml(mulText) + '</span>' +
          '<span id="' + STATUS_ID + '"></span>' +
        '</div>' +
        '<button type="button" id="' + COPY_BTN_ID + '">' + (en ? '📋 Copy Save JSON' : '📋 一键复制存档') + '</button>' +
      '</div>'
    );
  }

  function mount(gState, ms, isEn) {
    if (typeof document === 'undefined') return null;
    var modal = document.getElementById('settingsModal');
    var body = document.getElementById('settingsBody');
    if (!modal || !body || !body.parentNode) return null;
    injectStyles();

    var sheet = body.parentNode;
    var bar = document.getElementById(BAR_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = BAR_ID;
      sheet.insertBefore(bar, body);
    }

    var snap = computeSaveSnapshot(gState, ms);
    bar.innerHTML = renderSummaryHtml(snap, isEn);

    var copyBtn = document.getElementById(COPY_BTN_ID);
    if (copyBtn) {
      copyBtn.onclick = function () {
        var raw = readRawSave() || JSON.stringify(gState || {});
        var kb = (raw.length / 1024).toFixed(1);
        var statusEl = document.getElementById(STATUS_ID);
        var doneMsg = isEn ? ('✅ Copied (' + kb + ' KB)') : ('✅ 已复制 (' + kb + ' KB)');
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(raw).catch(function () {});
          }
        } catch (_) {}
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
      '#' + BTN_ID + ':disabled{opacity:0.48;cursor:not-allowed;filter:none;}'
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

    return (
      '<div class="dd-bs-be-info">' + chips.join('') + '</div>' +
      '<button type="button" id="' + BTN_ID + '"' + (plan.affordableCount <= 0 ? ' disabled' : '') + '>' + escHtml(btnLabel) + '</button>'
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
    bar.innerHTML = renderBarHtml(plan, isEn);

    var btn = document.getElementById(BTN_ID);
    if (btn && plan.affordableCount > 0) {
      btn.onclick = function () {
        var res = executeBatchEnhance(gState, hero, equipById, maxEnh, getHeroMaxHpFn);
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

/* === MODULE: dd_rpg/dd_region_card_intel.js === */
/* M5_R62: Expedition 7-Region Card Boss, Set-Drop & Torch-Drain Tactical Intel
 * Enriches each region card inside #regionMapGrid with:
 *   1. Recommended difficulty tier badge (live-compared against #mapDiffSelect)
 *   2. Exact torch drain modifier (+15%, -10%, standard)
 *   3. Owned gear collection count for that region (vault + equipped + crafted)
 *   4. Regional Boss lineup preview (top 3 bosses + total count)
 *   5. Regional exclusive Equipment Sets (3 sets per region with element icon & hover tooltip)
 * Zero backdrop-filter, zero MutationObserver, 100% pure-function unit-testable.
 */
(function (root) {
  'use strict';

  var TIER_LABELS = {
    zh: { apprentice: '见习', veteran: '老兵', champion: '冠军', darkest: '极暗' },
    en: { apprentice: 'Apprentice', veteran: 'Veteran', champion: 'Champion', darkest: 'Darkest' },
  };
  var TIER_ORDER = { apprentice: 0, veteran: 1, champion: 2, darkest: 3 };
  var ELEM_ICONS = {
    freeze: '❄️',
    burn: '🔥',
    poison: '☠️',
    bleed: '🩸',
    shock: '⚡',
    void: '🌀',
    sunder: '💥',
    curse: '🕯️',
    holy: '✨',
  };

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolveItemRegion(itemOrId, equipById) {
    if (!itemOrId) return '';
    if (typeof itemOrId === 'string') {
      var ref = equipById && equipById[itemOrId];
      return ref ? (ref.region || ref.regionId || '') : '';
    }
    if (typeof itemOrId === 'object') {
      if (itemOrId.region) return itemOrId.region;
      if (itemOrId.regionId) return itemOrId.regionId;
      if (itemOrId.id && equipById && equipById[itemOrId.id]) {
        return equipById[itemOrId.id].region || equipById[itemOrId.id].regionId || '';
      }
    }
    return '';
  }

  function countOwnedRegionGear(state, regionId, equipById) {
    if (!state || !regionId) return 0;
    var count = 0;
    var seenCrafted = {};
    if (Array.isArray(state.vault)) {
      for (var i = 0; i < state.vault.length; i++) {
        var v = state.vault[i];
        if (resolveItemRegion(v, equipById) === regionId) count++;
        if (v && typeof v === 'string' && v.indexOf('crafted_') === 0) seenCrafted[v] = true;
      }
    }
    if (Array.isArray(state.roster)) {
      for (var r = 0; r < state.roster.length; r++) {
        var h = state.roster[r];
        if (!h || !h.equip || typeof h.equip !== 'object') continue;
        var keys = Object.keys(h.equip);
        for (var k = 0; k < keys.length; k++) {
          var eqVal = h.equip[keys[k]];
          if (!eqVal) continue;
          if (resolveItemRegion(eqVal, equipById) === regionId) count++;
          if (typeof eqVal === 'string' && eqVal.indexOf('crafted_') === 0) seenCrafted[eqVal] = true;
        }
      }
    }
    if (Array.isArray(state.craftedItems)) {
      for (var c = 0; c < state.craftedItems.length; c++) {
        var ci = state.craftedItems[c];
        if (!ci || !ci.id || seenCrafted[ci.id]) continue;
        if (resolveItemRegion(ci, equipById) === regionId) count++;
      }
    }
    return count;
  }

  function computeRegionIntel(region, ctx) {
    ctx = ctx || {};
    var lang = ctx.lang === 'en' ? 'en' : 'zh';
    var recTier = (region && region.recommendedTier) || 'apprentice';
    var selDiff = ctx.selectedDiffId || 'apprentice';
    var recOrd = TIER_ORDER[recTier] != null ? TIER_ORDER[recTier] : 0;
    var selOrd = TIER_ORDER[selDiff] != null ? TIER_ORDER[selDiff] : 0;
    var tierMatch = selOrd === recOrd ? 'match' : (selOrd > recOrd ? 'over' : 'under');

    var torchMod = Number(region && region.torchDrainMod);
    if (!isFinite(torchMod) || torchMod <= 0) torchMod = 1;
    var torchDrainPct = Math.round((torchMod - 1) * 100);

    var bosses = Array.isArray(region && region.bosses) ? region.bosses : [];
    var bossNames = [];
    for (var i = 0; i < Math.min(3, bosses.length); i++) {
      var b = bosses[i];
      var bn = lang === 'en' ? (b.en_name || b.zh_name || b.id) : (b.zh_name || b.en_name || b.id);
      if (bn) bossNames.push(bn);
    }

    var allSets = Array.isArray(ctx.sets) ? ctx.sets : [];
    var regionSets = [];
    for (var s = 0; s < allSets.length; s++) {
      var st = allSets[s];
      if (!st || (st.region !== region.id && st.regionId !== region.id)) continue;
      regionSets.push({
        id: st.id,
        zh: st.zh || st.en || st.id,
        elem: st.elem || '',
        elemIcon: ELEM_ICONS[st.elem] || '✨',
        desc: st.desc || '',
        setProcZh: (st.setProc && st.setProc.zh) ? st.setProc.zh : '',
      });
    }

    var ownedGear = countOwnedRegionGear(ctx.state, region && region.id, ctx.equipById);
    var recLabel = (TIER_LABELS[lang] && TIER_LABELS[lang][recTier]) || recTier;

    return {
      regionId: region ? region.id : '',
      recommendedTier: recTier,
      recommendedTierLabel: recLabel,
      selectedDiffId: selDiff,
      tierMatch: tierMatch,
      torchDrainMod: torchMod,
      torchDrainPct: torchDrainPct,
      bossNames: bossNames,
      bossTotal: bosses.length,
      regionSets: regionSets,
      ownedRegionGearCount: ownedGear,
    };
  }

  function buildRegionIntelHtml(intel, lang) {
    var en = lang === 'en';
    var tierCls = intel.tierMatch === 'match'
      ? 'dd-ri-tier-match'
      : (intel.tierMatch === 'under' ? 'dd-ri-tier-warn' : 'dd-ri-tier-easy');
    var tierNote = intel.tierMatch === 'match'
      ? (en ? 'Matched' : '难度契合')
      : (intel.tierMatch === 'under'
        ? (en ? 'Under-tiered' : '建议提升难度')
        : (en ? 'Higher Diff' : '越级挑战'));
    var torchText = intel.torchDrainPct === 0
      ? (en ? '🔥 Torch Std' : '🔥 标准火把')
      : (intel.torchDrainPct > 0
        ? (en ? ('🔥 Torch +' + intel.torchDrainPct + '%') : ('🔥 火把消耗 +' + intel.torchDrainPct + '%'))
        : (en ? ('🔥 Torch ' + intel.torchDrainPct + '%') : ('🔥 火把消耗 ' + intel.torchDrainPct + '%')));
    var torchCls = intel.torchDrainPct > 0 ? 'dd-ri-torch-hi' : (intel.torchDrainPct < 0 ? 'dd-ri-torch-lo' : '');
    var gearText = en
      ? ('📦 Owned ' + intel.ownedRegionGearCount)
      : ('📦 已收装备 ' + intel.ownedRegionGearCount + ' 件');

    var bossLine = '';
    if (intel.bossNames.length > 0) {
      var moreTxt = intel.bossTotal > intel.bossNames.length
        ? (en ? (' +' + (intel.bossTotal - intel.bossNames.length)) : (' 等共' + intel.bossTotal + '位'))
        : '';
      bossLine =
        '<div class="dd-ri-row dd-ri-boss">' +
          '<span class="dd-ri-lbl">' + (en ? '👑 Bosses: ' : '👑 镇守首领：') + '</span>' +
          '<span class="dd-ri-val">' + escHtml(intel.bossNames.join(' · ') + moreTxt) + '</span>' +
        '</div>';
    }

    var setsLine = '';
    if (intel.regionSets.length > 0) {
      var pills = intel.regionSets.map(function (st) {
        var tip = st.desc || st.setProcZh || st.zh;
        return '<span class="dd-ri-set-pill" title="' + escHtml(tip) + '">' +
          st.elemIcon + ' ' + escHtml(st.zh) +
        '</span>';
      }).join('');
      setsLine =
        '<div class="dd-ri-row dd-ri-sets">' +
          '<span class="dd-ri-lbl">' + (en ? '🎁 Sets: ' : '🎁 专属套装：') + '</span>' +
          '<span class="dd-ri-set-list">' + pills + '</span>' +
        '</div>';
    }

    return (
      '<div class="dd-reg-intel-block" data-region-intel="' + escHtml(intel.regionId) + '">' +
        '<div class="dd-ri-badges">' +
          '<span class="dd-ri-pill ' + tierCls + '">🎯 ' + (en ? 'Rec: ' : '推荐：') + escHtml(intel.recommendedTierLabel) + ' · ' + tierNote + '</span>' +
          '<span class="dd-ri-pill ' + torchCls + '">' + torchText + '</span>' +
          '<span class="dd-ri-pill">' + gearText + '</span>' +
        '</div>' +
        bossLine +
        setsLine +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddRegionCardIntelStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddRegionCardIntelStyles';
    st.textContent = [
      '.dd-reg-intel-block{margin:8px 0 6px;padding:7px 9px;background:rgba(20,16,34,0.92);border:1px solid rgba(138,112,174,0.45);border-radius:10px;display:flex;flex-direction:column;gap:5px;font-size:11.5px;line-height:1.4;color:#e6ddf3;}',
      '.dd-ri-badges{display:flex;flex-wrap:wrap;gap:5px;align-items:center;}',
      '.dd-ri-pill{display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(48,39,74,0.95);border:1px solid rgba(154,132,190,0.45);color:#efe6ff;white-space:nowrap;}',
      '.dd-ri-tier-match{background:rgba(24,78,56,0.92);border-color:rgba(92,214,158,0.65);color:#c7ffe3;}',
      '.dd-ri-tier-warn{background:rgba(88,58,20,0.92);border-color:rgba(245,190,82,0.65);color:#ffe4a6;}',
      '.dd-ri-tier-easy{background:rgba(32,56,94,0.92);border-color:rgba(116,174,245,0.65);color:#d1e7ff;}',
      '.dd-ri-torch-hi{background:rgba(94,36,28,0.92);border-color:rgba(235,120,96,0.6);color:#ffd0c4;}',
      '.dd-ri-torch-lo{background:rgba(26,70,62,0.92);border-color:rgba(98,210,185,0.55);color:#c7fff0;}',
      '.dd-ri-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px;}',
      '.dd-ri-lbl{color:#bfaee0;font-weight:700;white-space:nowrap;}',
      '.dd-ri-val{color:#f5ebd4;}',
      '.dd-ri-set-list{display:inline-flex;flex-wrap:wrap;gap:4px;}',
      '.dd-ri-set-pill{display:inline-flex;align-items:center;padding:1px 6px;border-radius:6px;background:rgba(62,46,96,0.9);border:1px solid rgba(212,175,92,0.45);color:#ffeab8;font-size:11px;font-weight:700;}',
      '@media (max-width:520px){.dd-reg-intel-block{padding:6px 8px;font-size:11px;}.dd-ri-pill,.dd-ri-set-pill{font-size:10.5px;}}',
    ].join('');
    document.head.appendChild(st);
  }

  function enhanceRegionCards(state, opts) {
    if (typeof document === 'undefined') return 0;
    opts = opts || {};
    var grid = document.getElementById('regionMapGrid');
    if (!grid) return 0;
    injectStyles();

    var regions = Array.isArray(opts.regions) ? opts.regions : (typeof root.DD_REGIONS !== 'undefined' ? root.DD_REGIONS : []);
    var sets = Array.isArray(opts.sets) ? opts.sets : (typeof root.DD_SETS !== 'undefined' ? root.DD_SETS : []);
    var equipById = opts.equipById || (typeof root.DD_EQUIP_BY_ID !== 'undefined' ? root.DD_EQUIP_BY_ID : null);
    var diffSel = document.getElementById('mapDiffSelect');
    var selectedDiffId = (diffSel && diffSel.value) || 'apprentice';
    var lang = (state && state.lang === 'en') ? 'en' : 'zh';

    var regById = {};
    for (var i = 0; i < regions.length; i++) {
      if (regions[i] && regions[i].id) regById[regions[i].id] = regions[i];
    }

    var btns = grid.querySelectorAll('[data-launch]');
    var updated = 0;
    for (var b = 0; b < btns.length; b++) {
      var btn = btns[b];
      var rid = btn.getAttribute('data-launch');
      var reg = regById[rid];
      if (!reg) continue;
      var card = btn.parentElement;
      if (!card) continue;
      var prev = card.querySelector('.dd-reg-intel-block');
      if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

      var intel = computeRegionIntel(reg, {
        sets: sets,
        state: state,
        selectedDiffId: selectedDiffId,
        equipById: equipById,
        lang: lang,
      });
      var wrap = document.createElement('div');
      wrap.innerHTML = buildRegionIntelHtml(intel, lang);
      var node = wrap.firstElementChild;
      if (node) {
        card.insertBefore(node, btn);
        updated++;
      }
    }

    if (diffSel && !diffSel.dataset.ddRegIntelBound) {
      diffSel.dataset.ddRegIntelBound = '1';
      diffSel.addEventListener('change', function () {
        var liveState = (root.DDAppState && root.DDAppState.G) ? root.DDAppState.G : state;
        enhanceRegionCards(liveState, opts);
      });
    }
    return updated;
  }

  var api = {
    TIER_LABELS: TIER_LABELS,
    TIER_ORDER: TIER_ORDER,
    ELEM_ICONS: ELEM_ICONS,
    countOwnedRegionGear: countOwnedRegionGear,
    computeRegionIntel: computeRegionIntel,
    buildRegionIntelHtml: buildRegionIntelHtml,
    enhanceRegionCards: enhanceRegionCards,
  };

  root.DDRegionCardIntel = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_hamlet_facility_preview.js === */
/* M5_R63: Hamlet Facility Next-Level Preview, Resource Shortage Readout & 44px Touch Upgrade Enhancement
 * Enriches #hamletFacilitiesBar rendered by renderHamletFacilitiesBar():
 *   1. Town development progress summary pill (totalLv/maxTotalLv + affordable upgrade count)
 *   2. Per-facility mini level bar + exact Next-Level unlock preview (f.descByLv(lv + 1))
 *   3. Exact resource shortage readout (gold / heirlooms deficit) or ready-to-upgrade badge
 *   4. Upgrades all [data-up-fac] buttons to >=44px mobile touch targets with clean contrast
 * Zero backdrop-filter, zero MutationObserver, 100% unit-testable pure functions.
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

  function computeFacilityPlans(state, facilities) {
    var facState = (state && state.facilities) || {};
    var gold = Math.max(0, Number(state && state.gold) || 0);
    var heirlooms = Math.max(0, Number(state && state.heirlooms) || 0);
    var list = Array.isArray(facilities) ? facilities : [];

    var totalLv = 0;
    var maxTotalLv = 0;
    var upgradableCount = 0;
    var plans = [];

    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      if (!f || !f.id) continue;
      var maxLv = Number(f.maxLv) || 5;
      var lv = Math.max(1, Math.min(maxLv, Number(facState[f.id]) || 1));
      var isMax = lv >= maxLv;
      var c = (!isMax && typeof f.cost === 'function') ? (f.cost(lv) || {}) : { gold: 0, heirlooms: 0 };
      var costGold = Math.max(0, Number(c.gold) || 0);
      var costHeirlooms = Math.max(0, Number(c.heirlooms) || 0);
      var needGold = isMax ? 0 : Math.max(0, costGold - gold);
      var needHeirlooms = isMax ? 0 : Math.max(0, costHeirlooms - heirlooms);
      var canUpgrade = !isMax && needGold === 0 && needHeirlooms === 0;

      totalLv += lv;
      maxTotalLv += maxLv;
      if (canUpgrade) upgradableCount++;

      plans.push({
        id: f.id,
        zh: f.zh || f.id,
        icon: f.icon || '🏰',
        lv: lv,
        maxLv: maxLv,
        isMax: isMax,
        progressPct: Math.round((lv / maxLv) * 100),
        curDesc: typeof f.descByLv === 'function' ? String(f.descByLv(lv) || '') : '',
        nextDesc: (!isMax && typeof f.descByLv === 'function') ? String(f.descByLv(lv + 1) || '') : '',
        costGold: costGold,
        costHeirlooms: costHeirlooms,
        needGold: needGold,
        needHeirlooms: needHeirlooms,
        canUpgrade: canUpgrade,
      });
    }

    return {
      totalLv: totalLv,
      maxTotalLv: maxTotalLv,
      upgradableCount: upgradableCount,
      plans: plans,
    };
  }

  function formatShortageText(plan, lang) {
    if (!plan || plan.isMax || plan.canUpgrade) return '';
    var en = lang === 'en';
    var parts = [];
    if (plan.needGold > 0) parts.push(plan.needGold + '🪙');
    if (plan.needHeirlooms > 0) parts.push(plan.needHeirlooms + '🏺');
    if (!parts.length) return '';
    return (en ? 'Need ' : '差 ') + parts.join(' + ');
  }

  function buildFacilitySummaryHtml(summary, lang) {
    var en = lang === 'en';
    var readyCls = summary.upgradableCount > 0 ? 'dd-fac-sum-ready' : 'dd-fac-sum-wait';
    var readyTxt = summary.upgradableCount > 0
      ? (en ? ('⚡ ' + summary.upgradableCount + ' Ready to Upgrade') : ('⚡ 当前可升级 ' + summary.upgradableCount + ' 项'))
      : (en ? '⏳ Gather Gold / Heirlooms' : '⏳ 暂无可立即升级项');
    return (
      '<div id="ddHamletFacSummaryRow" class="dd-fac-sum-row">' +
        '<span class="dd-fac-sum-pill">🏛️ ' + (en ? 'Town Lv ' : '城镇建设 ') + summary.totalLv + '/' + summary.maxTotalLv + '</span>' +
        '<span class="dd-fac-sum-pill ' + readyCls + '">' + readyTxt + '</span>' +
      '</div>'
    );
  }

  function buildNextPreviewHtml(plan, lang) {
    var en = lang === 'en';
    var statusHtml = '';
    if (plan.isMax) {
      statusHtml = '<div class="dd-fac-status dd-fac-status-max">👑 ' + (en ? 'Max Level Reached' : '已达最高等级') + '</div>';
    } else if (plan.canUpgrade) {
      statusHtml = '<div class="dd-fac-status dd-fac-status-ready">✨ ' + (en ? 'Resources Ready' : '资源已齐，可立即升级') + '</div>';
    } else {
      statusHtml = '<div class="dd-fac-status dd-fac-status-short">⚠️ ' + escHtml(formatShortageText(plan, lang)) + '</div>';
    }

    var nextLine = plan.isMax
      ? ''
      : '<div class="dd-fac-next-txt"><span class="dd-fac-next-lbl">⬆️ ' + (en ? ('Lv.' + (plan.lv + 1) + ': ') : ('下级 Lv.' + (plan.lv + 1) + '：')) + '</span>' + escHtml(plan.nextDesc) + '</div>';

    return (
      '<div class="dd-fac-next-box" data-fac-preview="' + escHtml(plan.id) + '">' +
        '<div class="dd-fac-prog-track"><div class="dd-fac-prog-fill" style="width:' + plan.progressPct + '%"></div></div>' +
        nextLine +
        statusHtml +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddHamletFacPreviewStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddHamletFacPreviewStyles';
    st.textContent = [
      '.dd-fac-sum-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:5px;align-items:center;}',
      '.dd-fac-sum-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;background:rgba(46,37,72,0.94);border:1px solid rgba(154,132,190,0.5);color:#efe6ff;}',
      '.dd-fac-sum-ready{background:rgba(22,82,58,0.94);border-color:rgba(92,218,162,0.7);color:#c8ffe4;}',
      '.dd-fac-sum-wait{background:rgba(52,44,70,0.88);border-color:rgba(148,136,176,0.45);color:#cfc6e2;}',
      '.dd-fac-next-box{margin:6px 0 8px;padding:6px 8px;background:rgba(19,15,34,0.9);border:1px solid rgba(132,108,172,0.42);border-radius:8px;display:flex;flex-direction:column;gap:4px;font-size:11px;line-height:1.38;}',
      '.dd-fac-prog-track{height:5px;border-radius:999px;background:rgba(62,50,92,0.85);overflow:hidden;}',
      '.dd-fac-prog-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#d9a441,#ffe082);}',
      '.dd-fac-next-txt{color:#e8def8;}',
      '.dd-fac-next-lbl{color:#ffd875;font-weight:800;}',
      '.dd-fac-status{font-size:10.5px;font-weight:800;}',
      '.dd-fac-status-ready{color:#9ff7cb;}',
      '.dd-fac-status-short{color:#ffcf87;}',
      '.dd-fac-status-max{color:#ffe494;}',
      '#hamletFacilitiesBar [data-up-fac]{min-height:44px !important;padding:8px 10px !important;font-size:12px !important;font-weight:800 !important;display:inline-flex;align-items:center;justify-content:center;width:100%;box-sizing:border-box;}',
      '@media (max-width:960px) and (max-height:500px){.dd-fac-sum-row,.dd-fac-next-box{display:none !important;}}',
    ].join('');
    document.head.appendChild(st);
  }

  function enhanceHamletFacilities(state, opts) {
    if (typeof document === 'undefined') return 0;
    opts = opts || {};
    var bar = document.getElementById('hamletFacilitiesBar');
    if (!bar) return 0;
    injectStyles();

    var facilities = Array.isArray(opts.facilities)
      ? opts.facilities
      : ((root.DDSystems && Array.isArray(root.DDSystems.DD_FACILITIES)) ? root.DDSystems.DD_FACILITIES : []);
    if (!facilities.length) return 0;

    var lang = (state && state.lang === 'en') ? 'en' : 'zh';
    var summary = computeFacilityPlans(state, facilities);

    var head = bar.querySelector('.hamlet-fac-head');
    if (head) {
      var prevSum = head.querySelector('#ddHamletFacSummaryRow');
      if (prevSum && prevSum.parentNode) prevSum.parentNode.removeChild(prevSum);
      var wrapSum = document.createElement('div');
      wrapSum.innerHTML = buildFacilitySummaryHtml(summary, lang);
      if (wrapSum.firstElementChild) head.appendChild(wrapSum.firstElementChild);
    }

    var planById = {};
    for (var i = 0; i < summary.plans.length; i++) {
      planById[summary.plans[i].id] = summary.plans[i];
    }

    var btns = bar.querySelectorAll('[data-up-fac]');
    var enhanced = 0;
    for (var b = 0; b < btns.length; b++) {
      var btn = btns[b];
      var fid = btn.getAttribute('data-up-fac');
      var plan = planById[fid];
      if (!plan) continue;
      var card = btn.parentElement;
      if (!card) continue;
      var prevBox = card.querySelector('.dd-fac-next-box');
      if (prevBox && prevBox.parentNode) prevBox.parentNode.removeChild(prevBox);
      var wrapBox = document.createElement('div');
      wrapBox.innerHTML = buildNextPreviewHtml(plan, lang);
      if (wrapBox.firstElementChild) {
        card.insertBefore(wrapBox.firstElementChild, btn);
        enhanced++;
      }
    }
    return enhanced;
  }

  var api = {
    computeFacilityPlans: computeFacilityPlans,
    formatShortageText: formatShortageText,
    buildFacilitySummaryHtml: buildFacilitySummaryHtml,
    buildNextPreviewHtml: buildNextPreviewHtml,
    enhanceHamletFacilities: enhanceHamletFacilities,
  };

  if (typeof document !== 'undefined') {
    var _bootFacPreview = function () {
      var bar = document.getElementById('hamletFacilitiesBar');
      if (bar && bar.querySelector('[data-up-fac]') && !bar.querySelector('.dd-fac-next-box')) {
        enhanceHamletFacilities((root.DDAppState && root.DDAppState.G) || null, {});
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _bootFacPreview);
    else _bootFacPreview();
  }

  root.DDHamletFacilityPreview = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_party_synergy_and_rank_bar.js === */
/* M5_R64: Party Formation Fit, Affiliation Aura Breakdown & One-Tap Optimal Rank Auto-Sort Bar
 * Mounts #ddPartySynergyRankBar right above #rosterGrid (without touching .hamlet-footer height):
 *   1. Evaluates current party rank fit against each hero's prefRanks (R1=index 0 .. R4=index 3)
 *   2. Computes exact maximum-fit permutation across all <=24 permutations with minimal-swap tie-breaker
 *   3. Displays live Affiliation Aura breakdown (order / chaos / wild: active vs 1-away progress)
 *   4. Provides a 44px one-tap "🎯 一键最优站位" CTA button to fix misplaced heroes instantly
 * Zero backdrop-filter, zero MutationObserver, defer-safe self-bootstrap, 100% unit-testable.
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

  function isRankFit(hero, rank) {
    if (!hero) return true;
    if (!Array.isArray(hero.prefRanks) || !hero.prefRanks.length) return true;
    return hero.prefRanks.indexOf(rank) !== -1;
  }

  function permuteIndices(n) {
    var results = [];
    var arr = [];
    for (var i = 0; i < n; i++) arr.push(i);
    function gen(k) {
      if (k === n) {
        results.push(arr.slice());
        return;
      }
      for (var j = k; j < n; j++) {
        var tmp = arr[k]; arr[k] = arr[j]; arr[j] = tmp;
        gen(k + 1);
        tmp = arr[k]; arr[k] = arr[j]; arr[j] = tmp;
      }
    }
    gen(0);
    return results;
  }

  function computeOptimalPartyOrder(partyUids, roster) {
    var uids = Array.isArray(partyUids) ? partyUids.filter(Boolean).slice(0, 4) : [];
    var rosterArr = Array.isArray(roster) ? roster : [];
    var byUid = {};
    for (var i = 0; i < rosterArr.length; i++) {
      if (rosterArr[i] && rosterArr[i].uid) byUid[rosterArr[i].uid] = rosterArr[i];
    }

    var heroes = uids.map(function (u) { return byUid[u] || null; }).filter(Boolean);
    var n = heroes.length;
    if (n === 0) {
      return {
        partyCount: 0,
        currentFitCount: 0,
        optimalFitCount: 0,
        misplacedCount: 0,
        misplacedNames: [],
        optimalUids: [],
        needsReorder: false,
      };
    }

    var currentFitCount = 0;
    var misplacedNames = [];
    for (var r = 0; r < n; r++) {
      var rank = r + 1;
      if (isRankFit(heroes[r], rank)) {
        currentFitCount++;
      } else {
        misplacedNames.push('R' + rank + ' ' + (heroes[r].zh_name || heroes[r].id || 'Hero'));
      }
    }

    var perms = permuteIndices(n);
    var bestPerm = null;
    var bestFit = -1;
    var bestStay = -1;
    var bestPrefDist = 9999;

    for (var p = 0; p < perms.length; p++) {
      var perm = perms[p];
      var fit = 0;
      var stay = 0;
      var prefDist = 0;
      for (var pos = 0; pos < n; pos++) {
        var h = heroes[perm[pos]];
        var rankNum = pos + 1;
        if (isRankFit(h, rankNum)) fit++;
        if (perm[pos] === pos) stay++;
        if (Array.isArray(h.prefRanks) && h.prefRanks.length) {
          var minD = 99;
          for (var k = 0; k < h.prefRanks.length; k++) {
            var d = Math.abs(h.prefRanks[k] - rankNum);
            if (d < minD) minD = d;
          }
          prefDist += minD;
        }
      }
      if (
        fit > bestFit ||
        (fit === bestFit && prefDist < bestPrefDist) ||
        (fit === bestFit && prefDist === bestPrefDist && stay > bestStay)
      ) {
        bestFit = fit;
        bestPrefDist = prefDist;
        bestStay = stay;
        bestPerm = perm;
      }
    }

    var optimalUids = bestPerm ? bestPerm.map(function (idx) { return heroes[idx].uid; }) : uids.slice();
    var needsReorder = bestFit > currentFitCount;
    // Also allow fixing order if current has misplaced heroes and optimal strictly lowers total prefDist
    if (!needsReorder && misplacedNames.length > 0) {
      var curDist = 0;
      for (var c = 0; c < n; c++) {
        var hc = heroes[c];
        if (Array.isArray(hc.prefRanks) && hc.prefRanks.length) {
          var md = 99;
          for (var ck = 0; ck < hc.prefRanks.length; ck++) {
            var cd = Math.abs(hc.prefRanks[ck] - (c + 1));
            if (cd < md) md = cd;
          }
          curDist += md;
        }
      }
      if (bestPrefDist < curDist) needsReorder = true;
    }

    return {
      partyCount: n,
      currentFitCount: currentFitCount,
      optimalFitCount: bestFit,
      misplacedCount: misplacedNames.length,
      misplacedNames: misplacedNames,
      optimalUids: optimalUids,
      needsReorder: needsReorder,
    };
  }

  function computeAffiliationBreakdown(partyHeroes, ddSystems) {
    var sys = ddSystems || root.DDSystems || null;
    var affMap = (sys && sys.DD_AFFILIATIONS) || {
      order: { id: 'order', zh: '圣辉秩序', icon: '☀️', auraDesc: '同阵营≥2人：全队受压-10%、美德率+6%' },
      chaos: { id: 'chaos', zh: '深渊异端', icon: '🔮', auraDesc: '同阵营≥2人：全队元素反应+18%、暴击+4%' },
      wild: { id: 'wild', zh: '秘境自然', icon: '🌿', auraDesc: '同阵营≥2人：全队速度+1、抗性+12%' },
    };
    var counts = { order: 0, chaos: 0, wild: 0 };
    var heroes = Array.isArray(partyHeroes) ? partyHeroes : [];
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      if (!h) continue;
      var aff = (sys && typeof sys.getHeroAffiliation === 'function')
        ? sys.getHeroAffiliation(h.id || h)
        : (h.affiliation || null);
      var aid = aff && typeof aff === 'object' ? aff.id : aff;
      if (aid && counts[aid] != null) counts[aid]++;
    }
    var keys = ['order', 'chaos', 'wild'];
    var items = [];
    var activeCount = 0;
    for (var k = 0; k < keys.length; k++) {
      var id = keys[k];
      var def = affMap[id] || { id: id, zh: id, icon: '✨', auraDesc: '' };
      var cnt = counts[id] || 0;
      var active = cnt >= 2;
      if (active) activeCount++;
      items.push({
        id: id,
        zh: def.zh || id,
        en: def.en || (id === 'order' ? 'Radiant Order' : id === 'chaos' ? 'Abyssal Heresy' : id === 'wild' ? 'Wild Nature' : id),
        icon: def.icon || '✨',
        auraDesc: def.auraDesc || '',
        auraDescEn: def.auraDescEn || (id === 'order' ? '2+ same faction: Party Stress -10%, Virtue +6%' : id === 'chaos' ? '2+ same faction: Party Reaction +18%, Crit +4%' : id === 'wild' ? '2+ same faction: Party SPD +1, Resist +12%' : ''),
        count: cnt,
        active: active,
        oneAway: cnt === 1,
      });
    }
    return { activeCount: activeCount, items: items };
  }

  function buildSynergyRankBarHtml(orderInfo, affInfo, lang) {
    var en = lang === 'en';
    var fitCls = orderInfo.misplacedCount === 0 ? 'dd-psr-ok' : 'dd-psr-warn';
    var fitTxt = orderInfo.partyCount === 0
      ? (en ? '⚠️ No active party' : '⚠️ 尚未编入出战英雄')
      : (orderInfo.misplacedCount === 0
        ? (en ? ('✅ Ranks Fit ' + orderInfo.currentFitCount + '/' + orderInfo.partyCount) : ('✅ 站位全契合 ' + orderInfo.currentFitCount + '/' + orderInfo.partyCount))
        : (en ? ('⚠️ ' + orderInfo.misplacedCount + ' Misplaced (' + orderInfo.currentFitCount + '/' + orderInfo.partyCount + ')') : ('⚠️ ' + orderInfo.misplacedCount + ' 人错位（' + orderInfo.currentFitCount + '/' + orderInfo.partyCount + ' 契合）')));

    var affPills = affInfo.items.map(function (it) {
      var cls = it.active ? 'dd-psr-aff-on' : (it.oneAway ? 'dd-psr-aff-near' : 'dd-psr-aff-off');
      var tag = it.active ? (en ? ' · Active' : ' · 已激活') : (it.oneAway ? (en ? ' · 1 away' : ' · 差1人') : '');
      var label = en ? (it.en || it.zh || it.id) : it.zh;
      var tip = en ? (it.auraDescEn || it.auraDesc) : it.auraDesc;
      return '<span class="dd-psr-pill ' + cls + '" title="' + escHtml(tip) + '">' +
        it.icon + ' ' + escHtml(label) + ' ' + it.count + '/2' + tag +
      '</span>';
    }).join('');

    var btnDisabled = !orderInfo.needsReorder ? 'disabled' : '';
    var btnCls = orderInfo.needsReorder ? 'q-btn q-btn-gold' : 'q-btn';
    var btnLabel = orderInfo.needsReorder
      ? (en ? ('🎯 Auto-Sort Ranks (' + orderInfo.currentFitCount + '→' + orderInfo.optimalFitCount + ')') : ('🎯 一键最优站位（' + orderInfo.currentFitCount + '→' + orderInfo.optimalFitCount + ' 契合）'))
      : (en ? '✅ Formation Optimal' : '✅ 当前站位已达最优');

    return (
      '<div id="ddPartySynergyRankBar" class="dd-psr-bar">' +
        '<div class="dd-psr-top">' +
          '<span class="dd-psr-pill ' + fitCls + '">' + fitTxt + '</span>' +
          affPills +
        '</div>' +
        '<button type="button" id="btnAutoSortPartyRanks" class="' + btnCls + ' dd-psr-btn" ' + btnDisabled + '>' + btnLabel + '</button>' +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddPartySynergyRankStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddPartySynergyRankStyles';
    st.textContent = [
      '.dd-psr-bar{margin:8px 0 10px;padding:8px 10px;background:rgba(22,18,38,0.94);border:1px solid rgba(146,122,188,0.48);border-radius:11px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}',
      '.dd-psr-top{display:flex;flex-wrap:wrap;gap:5px;align-items:center;flex:1 1 220px;}',
      '.dd-psr-pill{display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap;border:1px solid rgba(154,132,190,0.45);background:rgba(44,36,68,0.92);color:#e9e1f8;}',
      '.dd-psr-ok{background:rgba(22,82,58,0.92);border-color:rgba(92,218,162,0.68);color:#c8ffe4;}',
      '.dd-psr-warn{background:rgba(94,48,24,0.94);border-color:rgba(244,174,78,0.72);color:#ffe2a8;}',
      '.dd-psr-aff-on{background:rgba(66,46,104,0.95);border-color:rgba(232,192,98,0.72);color:#fff0be;}',
      '.dd-psr-aff-near{background:rgba(46,42,74,0.92);border-color:rgba(162,146,204,0.55);color:#dcd3f2;}',
      '.dd-psr-aff-off{background:rgba(32,28,50,0.78);border-color:rgba(116,104,148,0.35);color:#9f96b8;}',
      '.dd-psr-btn{min-height:44px !important;padding:8px 14px !important;font-size:12px !important;font-weight:800 !important;flex:0 0 auto;}',
      '@media (max-width:520px){.dd-psr-btn{width:100%;}.dd-psr-pill{font-size:10.5px;}}',
      '@media (max-height:460px) and (orientation:landscape){.dd-psr-bar{display:none !important;}}',
    ].join('');
    document.head.appendChild(st);
  }

  function renderPartySynergyBar(state, opts) {
    if (typeof document === 'undefined') return null;
    opts = opts || {};
    var rosterGrid = document.getElementById('rosterGrid');
    if (!rosterGrid || !rosterGrid.parentNode) return null;
    injectStyles();

    var liveG = state || (root.DDAppState && root.DDAppState.G) || null;
    if (!liveG) return null;

    var orderInfo = computeOptimalPartyOrder(liveG.partyUids, liveG.roster);
    var partyHeroes = (liveG.partyUids || []).map(function (u) {
      return (liveG.roster || []).find(function (h) { return h && h.uid === u; });
    }).filter(Boolean);
    var affInfo = computeAffiliationBreakdown(partyHeroes, opts.ddSystems || root.DDSystems);
    var lang = liveG.lang === 'en' ? 'en' : 'zh';

    var prev = document.getElementById('ddPartySynergyRankBar');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var wrap = document.createElement('div');
    wrap.innerHTML = buildSynergyRankBarHtml(orderInfo, affInfo, lang);
    var node = wrap.firstElementChild;
    if (!node) return null;

    // Insert right before #rosterGrid (or right before #ddRosterFilterBar if M5_R55 mounted it)
    var filterBar = rosterGrid.parentNode.querySelector('#ddRosterFilterBar');
    var anchor = (filterBar && filterBar.parentNode === rosterGrid.parentNode) ? filterBar : rosterGrid;
    rosterGrid.parentNode.insertBefore(node, anchor);

    var btn = document.getElementById('btnAutoSortPartyRanks');
    if (btn && orderInfo.needsReorder) {
      btn.onclick = function () {
        var g = (root.DDAppState && root.DDAppState.G) || liveG;
        if (!g) return;
        var fresh = computeOptimalPartyOrder(g.partyUids, g.roster);
        if (!fresh.needsReorder) return;
        g.partyUids = fresh.optimalUids.slice();
        if (typeof opts.onSorted === 'function') {
          opts.onSorted(fresh);
        } else {
          renderPartySynergyBar(g, opts);
        }
      };
    }
    return { orderInfo: orderInfo, affInfo: affInfo };
  }

  var api = {
    isRankFit: isRankFit,
    computeOptimalPartyOrder: computeOptimalPartyOrder,
    computeAffiliationBreakdown: computeAffiliationBreakdown,
    buildSynergyRankBarHtml: buildSynergyRankBarHtml,
    renderPartySynergyBar: renderPartySynergyBar,
  };

  if (typeof document !== 'undefined') {
    var _bootPartySynergy = function () {
      var rg = document.getElementById('rosterGrid');
      if (rg && !document.getElementById('ddPartySynergyRankBar')) {
        renderPartySynergyBar((root.DDAppState && root.DDAppState.G) || null, {});
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _bootPartySynergy);
    else { _bootPartySynergy(); if (typeof window !== 'undefined' && document.readyState !== 'complete') window.addEventListener('load', _bootPartySynergy); }
  }

  root.DDPartySynergyRankBar = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_hero_path_delta_and_party_strip.js === */
/* M5_R65: Hero Path Party Quick-Switch Strip & Live Stat-Delta Comparison Chips
 * Enriches #campHeroPathsSection rendered by renderCampHeroPathsSection():
 *   1. Displays a party-wide specialization status pill (e.g., "🧭 小队专精 2/4") + 44px quick-switch
 *      pills for each active party hero showing their current Hero Path name.
 *   2. Injects exact color-coded stat delta chips (vs. the hero's currently active path) onto every
 *      candidate .camp-path-card (HP, DMG%, CRIT%, PROT%, SPD, DODGE, REACT%, HEAL%) so build
 *      trade-offs are immediately readable without mental arithmetic.
 * Zero backdrop-filter, zero MutationObserver, defer-safe self-bootstrap, 100% unit-testable.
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

  function resolvePathObj(hero, state, ddSystems) {
    var sys = ddSystems || root.DDSystems;
    var rawId = (hero && hero.heroPath) || (state && state.heroPaths && hero && state.heroPaths[hero.id]) || 'wanderer';
    if (sys && typeof sys.resolveHeroPath === 'function') {
      return sys.resolveHeroPath(hero && hero.id, rawId) || { id: rawId, zh: rawId, icon: '🧭' };
    }
    return { id: rawId, zh: rawId, icon: '🧭' };
  }

  function computeEffectiveSnapshot(hero, pathId, ddSystems) {
    var sys = ddSystems || root.DDSystems;
    var pm = (sys && typeof sys.computeHeroProgressionMods === 'function')
      ? (sys.computeHeroProgressionMods(Object.assign({}, hero, { heroPath: pathId })) || {})
      : {};
    var base = (hero && hero.stats) || {};
    return {
      hp: Math.max(12, Math.round((base.maxHp || 40) * (1 + (pm.maxHpPct || 0) / 100))),
      dmgPct: Number(pm.dmgPct) || 0,
      crit: Number(pm.crit) || 0,
      prot: Math.max(0, Math.min(60, (base.prot || 5) + (pm.prot || 0))),
      spd: (base.spd || 5) + (pm.spd || 0),
      dodge: (base.dodge || 10) + (pm.dodge || 0),
      reactDmgPct: Number(pm.reactDmgPct) || 0,
      healPct: Number(pm.healPct) || 0,
    };
  }

  function computePathStatDeltas(hero, candidatePathId, activePathId, ddSystems, lang) {
    var en = lang === 'en';
    var cur = computeEffectiveSnapshot(hero, activePathId, ddSystems);
    var cand = computeEffectiveSnapshot(hero, candidatePathId, ddSystems);
    var fields = [
      { key: 'hp', zh: '生命', en: 'HP', suffix: '' },
      { key: 'dmgPct', zh: '伤害', en: 'DMG', suffix: '%' },
      { key: 'crit', zh: '暴击', en: 'CRIT', suffix: '%' },
      { key: 'prot', zh: '护甲', en: 'PROT', suffix: '%' },
      { key: 'spd', zh: '速度', en: 'SPD', suffix: '' },
      { key: 'dodge', zh: '闪避', en: 'DODGE', suffix: '' },
      { key: 'reactDmgPct', zh: '反应', en: 'REACT', suffix: '%' },
      { key: 'healPct', zh: '治疗', en: 'HEAL', suffix: '%' },
    ];
    var deltas = [];
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      var d = cand[f.key] - cur[f.key];
      if (!d) continue;
      deltas.push({
        key: f.key,
        delta: d,
        positive: d > 0,
        label: (en ? f.en : f.zh) + (d > 0 ? '+' : '') + d + f.suffix,
      });
    }
    return deltas;
  }

  function computePartyPathSummary(state, selectedUid, ddSystems) {
    var g = state || {};
    var roster = Array.isArray(g.roster) ? g.roster : [];
    var partyUids = Array.isArray(g.partyUids) ? g.partyUids : [];
    var byUid = {};
    for (var i = 0; i < roster.length; i++) {
      if (roster[i] && roster[i].uid) byUid[roster[i].uid] = roster[i];
    }
    var members = [];
    var specializedCount = 0;
    for (var p = 0; p < partyUids.length; p++) {
      var h = byUid[partyUids[p]];
      if (!h) continue;
      var pathObj = resolvePathObj(h, g, ddSystems);
      var isSpecialized = pathObj.id !== 'wanderer';
      if (isSpecialized) specializedCount++;
      members.push({
        rank: p + 1,
        uid: h.uid,
        id: h.id,
        name: h.zh_name || h.id,
        pathId: pathObj.id,
        pathName: pathObj.zh || pathObj.id,
        pathIcon: pathObj.icon || '🧭',
        isSpecialized: isSpecialized,
        isSelected: h.uid === selectedUid,
      });
    }
    return {
      partyCount: members.length,
      specializedCount: specializedCount,
      members: members,
    };
  }

  function buildPartyStripHtml(summary, lang) {
    var en = lang === 'en';
    var statusCls = summary.specializedCount === summary.partyCount && summary.partyCount > 0
      ? 'dd-hp-sum-done'
      : 'dd-hp-sum-hint';
    var statusTxt = summary.partyCount === 0
      ? (en ? '🧭 No active party' : '🧭 暂无出战小队')
      : (en
        ? ('🧭 Party Paths ' + summary.specializedCount + '/' + summary.partyCount + ' Specialized')
        : ('🧭 出战小队道途专精 ' + summary.specializedCount + '/' + summary.partyCount));

    var pills = summary.members.map(function (m) {
      var cls = 'dd-hp-member-btn' + (m.isSelected ? ' active' : '') + (m.isSpecialized ? ' spec' : '');
      return '<button type="button" class="' + cls + '" data-path-hero-uid="' + escHtml(m.uid) + '">' +
        '<span class="dd-hp-m-rank">R' + m.rank + '</span>' +
        '<span class="dd-hp-m-name">' + escHtml(m.name) + '</span>' +
        '<span class="dd-hp-m-path">' + m.pathIcon + ' ' + escHtml(m.pathName) + '</span>' +
      '</button>';
    }).join('');

    return (
      '<div id="ddPathPartyStrip" class="dd-hp-strip">' +
        '<div class="dd-hp-strip-head">' +
          '<span class="dd-hp-sum-pill ' + statusCls + '">' + statusTxt + '</span>' +
          '<span class="dd-hp-tip">' + (en ? 'Tap hero to compare stat deltas' : '点选出战英雄直看道途属性差值') + '</span>' +
        '</div>' +
        '<div class="dd-hp-member-row">' + pills + '</div>' +
      '</div>'
    );
  }

  function buildDeltaChipsHtml(deltas, isActive, lang) {
    var en = lang === 'en';
    if (isActive) {
      return '<div class="dd-hp-delta-row"><span class="dd-hp-d-cur">✦ ' + (en ? 'Active Path Baseline' : '当前启用道途基准') + '</span></div>';
    }
    if (!deltas || !deltas.length) {
      return '<div class="dd-hp-delta-row"><span class="dd-hp-d-eq">' + (en ? 'Same base stats' : '基础属性持平') + '</span></div>';
    }
    var chips = deltas.map(function (d) {
      return '<span class="dd-hp-d-chip ' + (d.positive ? 'pos' : 'neg') + '">' + escHtml(d.label) + '</span>';
    }).join('');
    return '<div class="dd-hp-delta-row"><span class="dd-hp-d-lbl">' + (en ? 'vs Cur:' : '较当前:') + '</span>' + chips + '</div>';
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddHeroPathDeltaStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddHeroPathDeltaStyles';
    st.textContent = [
      '.dd-hp-strip{margin:6px 0 10px;padding:8px 9px;background:rgba(20,16,36,0.92);border:1px solid rgba(142,118,184,0.44);border-radius:10px;display:flex;flex-direction:column;gap:7px;}',
      '.dd-hp-strip-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;}',
      '.dd-hp-sum-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;}',
      '.dd-hp-sum-done{background:rgba(22,82,58,0.92);border:1px solid rgba(92,218,162,0.68);color:#c8ffe4;}',
      '.dd-hp-sum-hint{background:rgba(56,42,88,0.94);border:1px solid rgba(212,175,92,0.58);color:#ffe9b5;}',
      '.dd-hp-tip{font-size:11px;color:#b8acd0;}',
      '.dd-hp-member-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}',
      '@media (min-width:720px){.dd-hp-member-row{grid-template-columns:repeat(4,minmax(0,1fr));}}',
      '.dd-hp-member-btn{min-height:44px;padding:6px 8px;border-radius:9px;background:rgba(36,29,58,0.94);border:1px solid rgba(142,120,180,0.45);color:#efe6ff;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;cursor:pointer;text-align:left;box-sizing:border-box;}',
      '.dd-hp-member-btn.active{background:rgba(70,50,108,0.96);border-color:#f5c556;box-shadow:0 0 0 1px rgba(245,197,86,0.45);}',
      '.dd-hp-member-btn.spec .dd-hp-m-path{color:#9ff7cb;}',
      '.dd-hp-m-rank{font-size:10px;font-weight:900;color:#ffd875;}',
      '.dd-hp-m-name{font-size:11.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;}',
      '.dd-hp-m-path{font-size:10.5px;color:#c9bedf;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;}',
      '.dd-hp-delta-row{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:5px;}',
      '.dd-hp-d-lbl{font-size:10.5px;color:#b6a9ce;font-weight:700;}',
      '.dd-hp-d-chip{display:inline-flex;align-items:center;padding:1px 6px;border-radius:6px;font-size:10.5px;font-weight:800;}',
      '.dd-hp-d-chip.pos{background:rgba(22,82,58,0.92);border:1px solid rgba(92,218,162,0.58);color:#c8ffe4;}',
      '.dd-hp-d-chip.neg{background:rgba(94,32,36,0.92);border:1px solid rgba(238,118,118,0.58);color:#ffd2d2;}',
      '.dd-hp-d-cur{font-size:10.5px;font-weight:800;color:#ffe494;}',
      '.dd-hp-d-eq{font-size:10.5px;color:#b8acd0;}',
    ].join('');
    document.head.appendChild(st);
  }

  function enhanceCampHeroPaths(state, opts) {
    if (typeof document === 'undefined') return 0;
    opts = opts || {};
    var box = document.getElementById('campHeroPathsSection');
    if (!box) return 0;
    var sel = document.getElementById('campPathHeroSelect');
    if (!sel) return 0;
    injectStyles();

    var liveG = state || (root.DDAppState && root.DDAppState.G) || null;
    if (!liveG || !Array.isArray(liveG.roster)) return 0;
    var ddSystems = opts.ddSystems || root.DDSystems;
    var lang = liveG.lang === 'en' ? 'en' : 'zh';
    var selectedUid = sel.value;
    var hero = liveG.roster.find(function (h) { return h && h.uid === selectedUid; }) || liveG.roster[0];
    if (!hero) return 0;

    // 1. Mount party quick-switch strip right below .camp-paths-bar
    var prevStrip = box.querySelector('#ddPathPartyStrip');
    if (prevStrip && prevStrip.parentNode) prevStrip.parentNode.removeChild(prevStrip);
    var summary = computePartyPathSummary(liveG, hero.uid, ddSystems);
    var wrapStrip = document.createElement('div');
    wrapStrip.innerHTML = buildPartyStripHtml(summary, lang);
    var stripNode = wrapStrip.firstElementChild;
    var grid = box.querySelector('.camp-paths-grid');
    if (stripNode && grid && grid.parentNode) {
      grid.parentNode.insertBefore(stripNode, grid);
      stripNode.querySelectorAll('[data-path-hero-uid]').forEach(function (btn) {
        btn.onclick = function () {
          var targetUid = btn.getAttribute('data-path-hero-uid');
          var liveSel = document.getElementById('campPathHeroSelect');
          if (liveSel && targetUid && liveSel.value !== targetUid) {
            liveSel.value = targetUid;
            if (typeof liveSel.onchange === 'function') liveSel.onchange();
            else liveSel.dispatchEvent(new Event('change'));
          }
        };
      });
    }

    // 2. Inject stat delta chips into each .camp-path-card
    var activePathId = resolvePathObj(hero, liveG, ddSystems).id;
    var cards = box.querySelectorAll('.camp-path-card[data-camp-path-id]');
    var updated = 0;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var pid = card.getAttribute('data-camp-path-id');
      var prevDelta = card.querySelector('.dd-hp-delta-row');
      if (prevDelta && prevDelta.parentNode) prevDelta.parentNode.removeChild(prevDelta);
      var isAct = pid === activePathId;
      var deltas = isAct ? [] : computePathStatDeltas(hero, pid, activePathId, ddSystems, lang);
      var w = document.createElement('div');
      w.innerHTML = buildDeltaChipsHtml(deltas, isAct, lang);
      if (w.firstElementChild) {
        card.appendChild(w.firstElementChild);
        updated++;
      }
    }
    return updated;
  }

  var api = {
    computeEffectiveSnapshot: computeEffectiveSnapshot,
    computePathStatDeltas: computePathStatDeltas,
    computePartyPathSummary: computePartyPathSummary,
    buildPartyStripHtml: buildPartyStripHtml,
    buildDeltaChipsHtml: buildDeltaChipsHtml,
    enhanceCampHeroPaths: enhanceCampHeroPaths,
  };

  if (typeof document !== 'undefined') {
    var _bootPathDelta = function () {
      var box = document.getElementById('campHeroPathsSection');
      if (box && document.getElementById('campPathHeroSelect') && !document.getElementById('ddPathPartyStrip')) {
        enhanceCampHeroPaths((root.DDAppState && root.DDAppState.G) || null, {});
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _bootPathDelta);
    else _bootPathDelta();
  }

  root.DDHeroPathDeltaStrip = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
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
          '<button type="button" id="btnApplySmartCampPlan" class="q-btn q-btn-gold dd-ct-btn">⚡ ' +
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
      '<div id="ddCampTriageBar" class="dd-ct-bar">' +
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
    var lang = (state && state.lang === 'en') ? 'en' : 'zh';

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
    dotDmgPct: 'DoT DMG%', shieldPct: 'Shield%'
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
        '<div id="ddBsReforgeDiffBox" class="dd-rf-diff-box">' +
          '<div class="dd-rf-diff-title">✨ ' + (en ? 'Last Reforge Changes:' : '本次重铸词条变化：') + '</div>' +
          '<div class="dd-rf-diff-chips">' + chips + '</div>' +
        '</div>';
    }

    return (
      '<div id="ddBsReforgeEnhWrap" class="dd-rf-wrap">' +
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
    var lang = (state && state.lang === 'en') ? 'en' : 'zh';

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
    var restingNames = [];
    for (var i = 0; i < restingUids.length; i++) {
      for (var j = 0; j < roster.length; j++) {
        if (roster[j] && roster[j].uid === restingUids[i]) {
          restingNames.push(roster[j].zh_name || roster[j].id || restingUids[i]);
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

    return (
      '<div id="ddSanitariumTonicBar" class="dd-pw-bar">' +
        '<div class="dd-pw-meta">' +
          '<span class="dd-pw-pill ' + statusCls + '">' + statusTxt + '</span>' +
          '<span class="dd-pw-pill dd-pw-sub">' + (en ? ('🏥 Ward Lv.' + plan.sanLv) : ('🏥 疗养院 Lv.' + plan.sanLv + ' 折扣已计入')) + '</span>' +
        '</div>' +
        '<button type="button" id="btnSquadTonicAll" class="dd-pw-btn"' + (plan.affordableCount > 0 ? '' : ' disabled') + '>' + btnLabel + '</button>' +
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
      '<div id="ddTavernRestStrip" class="dd-pw-bar">' +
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
    var en = state.lang === 'en';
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
    var lang = (state && state.lang === 'en') ? 'en' : 'zh';
    var wrap = document.createElement('div');
    wrap.innerHTML = buildSanitariumTonicHtml(plan, lang);
    if (wrap.firstElementChild) {
      grid.parentNode.insertBefore(wrap.firstElementChild, grid);
    }

    var btn = document.getElementById('btnSquadTonicAll');
    if (btn) {
      btn.onclick = function () {
        var res = executeSquadTonicAll(state);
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
    var lang = (state && state.lang === 'en') ? 'en' : 'zh';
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
    var regions = Array.isArray(s.DD_REGIONS) ? s.DD_REGIONS : [];
    for (var r = 0; r < regions.length; r++) {
      if (regions[r] && regions[r].id) {
        regionMap[regions[r].id] = regions[r].zh_name || regions[r].en_name || regions[r].id;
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
    var sets = rawSets.filter(Boolean).map(function (it) {
      var tags = [];
      if (it.regionZh) tags.push(it.regionZh);
      else if (it.isClassSet) tags.push('职业专属');
      if (it.elem) tags.push(String(it.elem).toUpperCase());
      return {
        id: it.id || '',
        title: it.zh || it.en || it.id || '套装',
        desc: it.desc || '',
        tags: tags,
      };
    });

    var relicObj = (s.DD_CLASS_RELIC_BY_HERO && typeof s.DD_CLASS_RELIC_BY_HERO === 'object') ? s.DD_CLASS_RELIC_BY_HERO : {};
    var relicKeys = Object.keys(relicObj);
    var relics = relicKeys.map(function (k) {
      var it = relicObj[k] || {};
      var pieces = [];
      if (it.amuletName) pieces.push('护符：' + it.amuletName);
      if (it.sigName) pieces.push('信物：' + it.sigName);
      var desc = (pieces.length ? (pieces.join(' · ') + ' — ') : '') + (it.desc || '2件套激活英雄专属质变机制。');
      var tags = [];
      if (it.heroZh) tags.push(it.heroZh);
      if (it.elem) tags.push(String(it.elem).toUpperCase());
      return {
        id: it.setId || k,
        title: it.zh || k,
        desc: desc,
        tags: tags,
      };
    });

    var rawMonsters = Array.isArray(s.DD_MONSTERS) ? s.DD_MONSTERS : [];
    var bosses = rawMonsters.filter(function (m) {
      return m && (m.tier === 'boss' || m.isBoss || m.archetype === 'apex_boss');
    }).map(function (m) {
      var regName = regionMap[m.region] || m.factionZh || m.region || '';
      var tags = [];
      if (regName) tags.push(regName);
      if (m.archetypeZh) tags.push(m.archetypeZh);
      if (m.actionsPerTurn && m.actionsPerTurn > 1) tags.push(m.actionsPerTurn + '动/回合');
      var skNames = Array.isArray(m.skills)
        ? m.skills.slice(0, 3).map(function (sk) { return sk && (sk.zh || sk.name || sk.id); }).filter(Boolean)
        : [];
      var desc = (m.en_name ? (m.en_name + ' · ') : '') +
        (skNames.length ? ('代表技能：' + skNames.join(' / ')) : (m.factionZh || '区域首领'));
      return {
        id: m.id || '',
        title: m.zh_name || m.en_name || m.id || 'Boss',
        desc: desc,
        tags: tags,
      };
    });

    return {
      terms: terms,
      sets: sets,
      relics: relics,
      bosses: bosses,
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
    ];
    var list = data[activeTab] || data.terms || [];
    var limit = (activeTab === 'bosses' && !normStr(query)) ? 30 : 80;
    var filtered = filterCodexItems(list, query, limit);
    var countTxt = en
      ? ('Showing ' + filtered.items.length + ' / ' + filtered.matchedCount)
      : ('显示 ' + filtered.items.length + ' / ' + filtered.matchedCount + ' 项');

    return (
      '<div id="ddCodexBrowser" class="dd-cdx-wrap">' +
        '<div class="dd-cdx-tabs" role="tablist">' +
          tabs.map(function (t) {
            var active = t.id === activeTab ? ' active' : '';
            return '<button type="button" class="dd-cdx-tab' + active + '" data-cdx-tab="' + t.id + '">' + escHtml(t.label) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="dd-cdx-search-row">' +
          '<input id="ddCodexSearch" class="dd-cdx-input" type="search" value="' + escHtml(query) + '" placeholder="' + (en ? 'Search terms, sets, relics, bosses...' : '搜索术语、套装名、圣物或首领...') + '">' +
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
      terms: _cachedTerms,
      DD_SETS: root.DD_SETS,
      DD_CLASS_RELIC_BY_HERO: root.DD_CLASS_RELIC_BY_HERO,
      DD_MONSTERS: root.DD_MONSTERS,
      DD_REGIONS: root.DD_REGIONS,
    });

    bodyEl.innerHTML = buildCodexShellHtml(data, _activeTab, _query, resolvedLang);

    function rerenderListOnly() {
      var listEl = document.getElementById('ddCodexList');
      var cntEl = document.getElementById('ddCodexCount');
      if (!listEl) return;
      var list = data[_activeTab] || data.terms || [];
      var limit = (_activeTab === 'bosses' && !normStr(_query)) ? 30 : 80;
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
          _activeTab = btn.getAttribute('data-cdx-tab') || 'terms';
          for (var j = 0; j < tabBtns.length; j++) {
            tabBtns[j].classList.toggle('active', tabBtns[j] === btn);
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
        mountCodex(null, 'zh');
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
      gridEl.parentNode.insertBefore(bar, gridEl);
    }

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
        ? '<div class="dd-stairs-quick-row"><button type="button" class="dd-stairs-quick-btn" id="btnStairsQuickEat">🍖 ' +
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
        background: rgba(255, 214, 112, 0.16);
        border: 1px solid rgba(255, 214, 112, 0.38);
        color: #ffe7a0;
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
      }
    }

    return {
      shovels,
      recommendShovel: shovels > 0,
      totalHpLoss,
      maxHeroLoss,
      stressGain: 10,
      atRiskHeroes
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
    const isEn = Boolean(opts && opts.isEn);
    const info = analyzeObstacleImpact(G, exp, opts && opts.getHeroMaxHp);
    const card = container.querySelector('.prop-card');
    if (!card) return info;

    const old = card.querySelector('#ddObstacleIntelStrip');
    if (old) old.remove();

    const strip = document.createElement('div');
    strip.id = 'ddObstacleIntelStrip';
    strip.className = 'dd-hazard-intel';
    const chips = [];
    if (info.recommendShovel) {
      chips.push('<span class="dd-hazard-chip is-ok">⛏️ ' + (isEn ? ('Shovels: ' + info.shovels + ' (Zero Loss)') : ('铁铲库存 ×' + info.shovels + ' · 零伤清理')) + '</span>');
    } else {
      chips.push('<span class="dd-hazard-chip is-danger">⛏️ ' + (isEn ? 'No Shovels Left' : '无铁铲库存') + '</span>');
    }
    chips.push('<span class="dd-hazard-chip is-warn">🖐️ ' + (isEn ? ('Hand Dig: -12% 生命 (~' + info.totalHpLoss + ') & +10 Stress') : ('徒手代价：全队 -12% 生命（共约-' + info.totalHpLoss + ') · 压力 +10')) + '</span>');
    if (info.atRiskHeroes.length > 0) {
      chips.push('<span class="dd-hazard-chip is-danger">⚠️ ' + (isEn ? ('At Risk: ' + esc(info.atRiskHeroes.join(', '))) : ('高危预警：' + esc(info.atRiskHeroes.join('、')))) + '</span>');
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
    const isEn = Boolean(opts && opts.isEn);
    const info = analyzeTrapOdds(G, opts && opts.getHeroMaxHp);
    const card = container.querySelector('.prop-card');
    if (!card) return info;

    const old = card.querySelector('#ddTrapIntelStrip');
    if (old) old.remove();

    const strip = document.createElement('div');
    strip.id = 'ddTrapIntelStrip';
    strip.className = 'dd-hazard-intel';
    const heroNm = esc(isEn ? info.frontHeroNameEn : info.frontHeroName);
    strip.innerHTML =
      '<span class="dd-hazard-chip is-ok">✅ ' + (isEn ? '70% Disarm: Party -10 Stress' : '70% 拆除：全队压力 -10') + '</span>' +
      '<span class="dd-hazard-chip ' + (info.dangerFlag ? 'is-danger' : 'is-warn') + '">💥 ' +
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
    const isEn = Boolean(opts && opts.isEn);
    const info = summarizeCorridorProgress(map, opts && opts.roomLabelFn);
    if (info.inRoom) return info;

    const old = barEl.querySelector('#ddCorridorProgressPill');
    if (old) old.remove();

    const pill = document.createElement('span');
    pill.id = 'ddCorridorProgressPill';
    pill.className = 'dd-corridor-progress-pill';
    const hazTxt = info.scoutedHazards > 0
      ? (isEn ? (' · ⚠️ ' + info.scoutedHazards + ' Ahead') : (' · ⚠️ 前方 ' + info.scoutedHazards + ' 险'))
      : '';
    pill.textContent = isEn
      ? ('→ ' + info.stepsRemaining + ' step(s) to ' + info.destIcon + info.destLabel + hazTxt)
      : ('→ 距 ' + info.destIcon + info.destLabel + ' ' + info.stepsRemaining + ' 步' + hazTxt);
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

/* === MODULE: dd_rpg/dd_combat_tactical_preview.js === */
/* M5_R76: Real-Time Skill Tactical Preview Bar + Post-Defeat Build Diagnostic Advisor (Standalone Additive Module) */
(function (global) {
  'use strict';
  if (global.__DD_COMBAT_TACTICAL_PREVIEW_V1__) return;
  global.__DD_COMBAT_TACTICAL_PREVIEW_V1__ = true;

  var ELEM_ZH = {
    fire: '灼烧',
    ice: '冰霜',
    frost: '冰霜',
    lightning: '感电',
    shock: '感电',
    bleed: '流血',
    poison: '剧毒',
    blight: '瘟疫',
    dark: '暗蚀',
    holy: '圣焰',
    arcane: '奥术'
  };

  var REACTION_HINTS = {
    'fire+ice': '融化爆发',
    'ice+fire': '融化爆发',
    'fire+frost': '融化爆发',
    'frost+fire': '融化爆发',
    'fire+lightning': '超载震荡',
    'lightning+fire': '超载震荡',
    'ice+lightning': '超导破甲',
    'lightning+ice': '超导破甲',
    'frost+lightning': '超导破甲',
    'bleed+poison': '蚀血剧毒',
    'poison+bleed': '蚀血剧毒',
    'bleed+blight': '蚀血瘟疫',
    'blight+bleed': '蚀血瘟疫',
    'dark+holy': '极光湮灭',
    'holy+dark': '极光湮灭'
  };
  var REACTION_HINTS_EN = {
    'fire+ice': 'Melt Burst',
    'ice+fire': 'Melt Burst',
    'fire+frost': 'Melt Burst',
    'frost+fire': 'Melt Burst',
    'fire+lightning': 'Overload Shock',
    'lightning+fire': 'Overload Shock',
    'ice+lightning': 'Superconduct Shred',
    'lightning+ice': 'Superconduct Shred',
    'frost+lightning': 'Superconduct Shred',
    'bleed+poison': 'Toxic Hemorrhage',
    'poison+bleed': 'Toxic Hemorrhage',
    'bleed+blight': 'Blight Hemorrhage',
    'blight+bleed': 'Blight Hemorrhage',
    'dark+holy': 'Aurora Annihilation',
    'holy+dark': 'Aurora Annihilation'
  };

  function isEn() {
    try {
      return (document.documentElement && document.documentElement.lang === 'en') ||
        (global.localStorage && global.localStorage.getItem('dd_lang') === 'en');
    } catch (_) {
      return false;
    }
  }

  function findSkillById(skillId) {
    if (!skillId) return null;
    var heroes = global.DD_HEROES || (global.DD_HERO_BY_ID ? Object.values(global.DD_HERO_BY_ID) : []);
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      if (!h || !Array.isArray(h.skills)) continue;
      for (var j = 0; j < h.skills.length; j++) {
        if (h.skills[j] && h.skills[j].id === skillId) return h.skills[j];
      }
    }
    return null;
  }

  function fmtRanks(ranks) {
    if (!Array.isArray(ranks) || !ranks.length) return 'R1-R4';
    return ranks.map(function (r) { return 'R' + r; }).join('/');
  }

  function collectStageEnemies() {
    var out = [];
    if (typeof document === 'undefined') return out;
    var nodes = document.querySelectorAll('#enemyFormation .dd-unit, .enemy-formation .dd-unit');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.classList.contains('is-dead') || el.classList.contains('dead')) continue;
      var hpText = (el.querySelector('.hp-txt, .unit-hp-txt, .hp-val') || {}).textContent || '';
      var m = /(\d+)\s*\/\s*(\d+)/.exec(hpText);
      var hp = m ? parseInt(m[1], 10) : 0;
      var maxHp = m ? parseInt(m[2], 10) : 0;
      var name = ((el.querySelector('.unit-name, .u-name') || {}).textContent || '').trim() || (isEn() ? ('Enemy #' + (i + 1)) : ('敌方#' + (i + 1)));
      var badgeTxt = (el.textContent || '');
      var elems = [];
      if (/灼|🔥|burn|fire/i.test(badgeTxt)) elems.push('fire');
      if (/冰|冻|❄️|frost|ice/i.test(badgeTxt)) elems.push('ice');
      if (/电|⚡|shock|lightning/i.test(badgeTxt)) elems.push('lightning');
      if (/血|🩸|bleed/i.test(badgeTxt)) elems.push('bleed');
      if (/毒|瘟|☠️|poison|blight/i.test(badgeTxt)) elems.push('poison');
      if (/暗|🌑|dark/i.test(badgeTxt)) elems.push('dark');
      if (/圣|✨|holy/i.test(badgeTxt)) elems.push('holy');
      out.push({
        uid: el.dataset ? el.dataset.unitUid : ('e' + i),
        rank: i + 1,
        name: name,
        hp: hp,
        maxHp: maxHp,
        elems: elems
      });
    }
    return out;
  }

  function analyzeSkill(skillObj, opts) {
    opts = opts || {};
    var en = !!opts.en;
    if (!skillObj) return null;
    var cd = Math.max(0, Number(opts.cd || 0) || 0);
    var usable = opts.usable !== false;
    var isSup = skillObj.type === 'heal' || skillObj.type === 'buff' ||
      skillObj.targetScope === 'self' || skillObj.targetScope === 'ally' || skillObj.targetScope === 'all_allies';
    var badges = [];

    if (cd > 0) {
      badges.push({ kind: 'warn', text: en ? ('CD ' + cd + 'T') : ('⏳ 冷却中（余 ' + cd + ' 回合）') });
    } else if (!usable) {
      badges.push({
        kind: 'warn',
        text: en
          ? ('Need ' + fmtRanks(skillObj.fromRanks) + ' -> ' + fmtRanks(skillObj.targetRanks))
          : ('📍 需站位 ' + fmtRanks(skillObj.fromRanks) + ' · 目标 ' + fmtRanks(skillObj.targetRanks))
      });
    } else {
      badges.push({
        kind: 'ok',
        text: en
          ? (fmtRanks(skillObj.fromRanks) + ' -> ' + fmtRanks(skillObj.targetRanks))
          : ('🎯 站位 ' + fmtRanks(skillObj.fromRanks) + '→' + fmtRanks(skillObj.targetRanks))
      });
    }

    if (skillObj.dmgMax > 0) {
      var minD = Math.max(1, Math.round(Number(skillObj.dmgMin || 1)));
      var maxD = Math.max(minD, Math.round(Number(skillObj.dmgMax || minD)));
      badges.push({ kind: 'dmg', text: en ? ('Est ' + minD + '-' + maxD) : ('⚔️ 基准伤 ' + minD + '-' + maxD) });

      var enemies = Array.isArray(opts.enemies) ? opts.enemies : collectStageEnemies();
      var targetRanks = Array.isArray(skillObj.targetRanks) && skillObj.targetRanks.length ? skillObj.targetRanks : [1, 2, 3, 4];
      var killTarget = null;
      var reactionHit = null;
      for (var i = 0; i < enemies.length; i++) {
        var e = enemies[i];
        if (skillObj.targetScope !== 'all' && targetRanks.indexOf(e.rank) === -1) continue;
        if (!killTarget && e.hp > 0 && e.hp <= maxD) {
          killTarget = e;
        }
        if (!reactionHit && skillObj.element && Array.isArray(e.elems)) {
          for (var k = 0; k < e.elems.length; k++) {
            var key = skillObj.element + '+' + e.elems[k];
            if (REACTION_HINTS[key]) {
              reactionHit = { name: en ? (REACTION_HINTS_EN[key] || REACTION_HINTS[key]) : REACTION_HINTS[key], target: e.name };
              break;
            }
          }
        }
      }
      if (killTarget) {
        badges.push({
          kind: 'kill',
          text: en ? ('⚡ Lethal: ' + killTarget.name) : ('⚡ 可斩杀 ' + killTarget.name + '（余' + killTarget.hp + 'HP）')
        });
      }
      if (reactionHit) {
        badges.push({
          kind: 'rx',
          text: en ? ('✨ Reaction: ' + reactionHit.name) : ('✨ 反应预告：' + reactionHit.name)
        });
      } else if (skillObj.element && ELEM_ZH[skillObj.element]) {
        badges.push({
          kind: 'elem',
          text: en ? ('Elem: ' + skillObj.element) : ('🔹 附着：' + ELEM_ZH[skillObj.element])
        });
      }
    } else if (isSup) {
      badges.push({
        kind: 'sup',
        text: en ? '🛡️ Support / Recovery' : '🛡️ 续航/增益技能（可选己方目标）'
      });
    }

    return {
      skillId: skillObj.id,
      skillName: skillObj.name || skillObj.id,
      usable: usable && cd <= 0,
      badges: badges
    };
  }

  function diagnoseDefeat(saveSnap, opts) {
    opts = opts || {};
    var en = !!opts.en;
    var tips = [];
    var snap = saveSnap;
    if (!snap && typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
      try { snap = global.__DD_GET_SAVE_SNAPSHOT__(); } catch (_) { snap = null; }
    }
    var party = [];
    var _pids = (snap && Array.isArray(snap.partyUids)) ? snap.partyUids : ((snap && Array.isArray(snap.party)) ? snap.party : null);
    if (snap && _pids && Array.isArray(snap.roster)) {
      for (var i = 0; i < _pids.length; i++) {
        var pid = _pids[i];
        var found = snap.roster.find(function (h) { return h && (h.uid === pid || h.id === pid); });
        if (found) party.push(found);
      }
    } else if (snap && Array.isArray(snap.heroes)) {
      party = snap.heroes;
    }

    var totalSlots = 0;
    var highStress = 0;
    var avgLv = 0;
    var hasEvo = 0;
    for (var j = 0; j < party.length; j++) {
      var h = party[j];
      var eq = h && h.equipment;
      if (eq && typeof eq === 'object') {
        totalSlots += Object.keys(eq).filter(function (k) { return !!eq[k]; }).length;
      }
      if ((Number(h && h.stress) || 0) >= 60) highStress++;
      avgLv += Math.max(1, Number(h && h.level) || 1);
      if (h && (h.evoBranch || (h.evoBranches && Object.keys(h.evoBranches).length > 0))) hasEvo++;
    }
    var cnt = Math.max(1, party.length);
    var avgSlots = totalSlots / cnt;
    avgLv = avgLv / cnt;

    if (party.length > 0 && avgSlots < 4) {
      tips.push(en
        ? ('⚒️ Low Gear Coverage (' + avgSlots.toFixed(1) + '/8 slots): Visit Blacksmith to forge & enhance before re-entering.')
        : ('⚒️ 装备槽位偏少（队均 ' + avgSlots.toFixed(1) + '/8 槽）：建议先去铁匠铺锻造并强化至 +2 以上再出征。'));
    }
    if (highStress >= 1) {
      tips.push(en
        ? ('🕯️ Stress Overload (' + highStress + ' heroes >=60): Rest at Tavern/Abbey or bring a stress-healer & extra torches.')
        : ('🕯️ 压力偏危（' + highStress + ' 名英雄压力≥60）：建议酒馆/修道院减压，并携带减压技能与足量火把。'));
    }
    if (party.length > 0 && hasEvo === 0 && avgLv >= 2) {
      tips.push(en
        ? '✨ Unspent Evolution: Open Sanctuary to unlock Stage-1/Stage-2 skill evolutions for stronger sustain & control.'
        : '✨ 尚未激活技能进化：可在圣殿为小队解锁一阶/二阶进化，显著提升续航与破防效率。');
    }
    if (tips.length === 0) {
      tips.push(en
        ? '🛡️ Tactical Tip: Prioritize backline stress casters first and use Move/Guard to protect low-HP frontline.'
        : '🛡️ 战术建议：优先集火后排施压怪，前排残血时善用换位/护盾并利用元素反应打断 Boss 蓄力。');
    }
    return tips.slice(0, 2);
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R76TacticalStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddM5R76TacticalStyle';
    st.textContent = [
      '.dd-tactical-preview-bar{display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:4px 8px;margin:0 0 4px;border-radius:8px;background:rgba(16,12,32,0.86);border:1px solid rgba(165,243,252,0.28);font-size:11px;line-height:1.25;color:#e8e3ff;box-sizing:border-box;max-width:100%;overflow:hidden;}',
      '.dd-tactical-preview-bar.is-empty{display:none;}',
      '.dd-tp-pill{display:inline-flex;align-items:center;padding:2px 6px;border-radius:6px;font-weight:700;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;}',
      '.dd-tp-pill.is-ok{background:rgba(56,189,248,0.16);color:#bae6fd;border:1px solid rgba(56,189,248,0.35);}',
      '.dd-tp-pill.is-dmg{background:rgba(251,191,36,0.16);color:#fde68a;border:1px solid rgba(251,191,36,0.35);}',
      '.dd-tp-pill.is-kill{background:rgba(244,63,94,0.22);color:#fda4af;border:1px solid rgba(244,63,94,0.55);}',
      '.dd-tp-pill.is-rx{background:rgba(168,85,247,0.24);color:#e9d5ff;border:1px solid rgba(192,132,252,0.55);}',
      '.dd-tp-pill.is-elem{background:rgba(99,102,241,0.18);color:#c7d2fe;border:1px solid rgba(129,140,248,0.35);}',
      '.dd-tp-pill.is-sup{background:rgba(52,211,153,0.16);color:#a7f3d0;border:1px solid rgba(52,211,153,0.35);}',
      '.dd-tp-pill.is-warn{background:rgba(248,113,113,0.18);color:#fecaca;border:1px solid rgba(248,113,113,0.45);}',
      '.dd-defeat-advisor{margin:8px 0 6px;padding:8px 10px;border-radius:10px;background:rgba(22,16,44,0.88);border:1px solid rgba(251,191,36,0.38);text-align:left;font-size:11.5px;line-height:1.45;color:#f1ebff;box-sizing:border-box;max-width:100%;}',
      '.dd-defeat-advisor-title{font-weight:900;color:#fcd34d;margin-bottom:4px;font-size:12px;}',
      '.dd-defeat-advisor-item{margin:3px 0;color:#e2dcf8;}',
      '.dd-wipe-root-cause{margin:0 0 6px;padding:6px 8px;border-radius:7px;background:rgba(244,63,94,0.16);border:1px solid rgba(251,113,133,0.48);color:#ffe4e6;font-size:11.5px;line-height:1.4;}',
      '.dd-wipe-root-cause b{color:#fda4af;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function ensurePreviewBar() {
    if (typeof document === 'undefined') return null;
    var desc = document.getElementById('hudSkillDesc');
    if (!desc || !desc.parentNode) return null;
    var bar = document.getElementById('ddTacticalPreviewStrip');
    if (!bar) {
      ensureStyle();
      bar = document.createElement('div');
      bar.id = 'ddTacticalPreviewStrip';
      bar.className = 'dd-tactical-preview-bar is-empty';
      desc.parentNode.insertBefore(bar, desc);
    }
    return bar;
  }

  function renderPreviewForBtn(btn) {
    var bar = ensurePreviewBar();
    if (!bar) return null;
    if (!btn || !btn.dataset || !btn.dataset.sk) {
      bar.className = 'dd-tactical-preview-bar is-empty';
      bar.innerHTML = '';
      return null;
    }
    var sk = findSkillById(btn.dataset.sk);
    if (!sk) return null;
    var info = analyzeSkill(sk, {
      en: isEn(),
      usable: btn.dataset.usable !== '0',
      cd: Number(btn.dataset.cd || 0)
    });
    if (!info || !info.badges.length) return null;
    bar.className = 'dd-tactical-preview-bar';
    bar.innerHTML = info.badges.map(function (b) {
      return '<span class="dd-tp-pill is-' + b.kind + '">' + b.text + '</span>';
    }).join('');
    return info;
  }

  function refreshSkillPreview() {
    if (typeof document === 'undefined') return null;
    var row = document.getElementById('hudSkillRow');
    if (!row) return null;
    var active = row.querySelector('.dd-skill-btn.selected') || row.querySelector('.dd-skill-btn[data-usable="1"]');
    return renderPreviewForBtn(active);
  }

  function diagnoseWipeRootCause(diag, en) {
    var d = diag || (typeof window !== 'undefined' && window.__ddLastCombatDiag) || {};
    if (d.bossChargeActive) {
      return en
        ? '⚡ <b>Root Cause: Uninterrupted Boss Charge</b> — Stun, displace, or trigger an elemental reaction during charge turns.'
        : '⚡ <b>团灭主因：Boss 高危蓄力未打断</b> — 蓄力回合优先使用眩晕、位移或元素反应破甲打断。';
    }
    if ((d.stressDeaths || 0) > 0) {
      return en
        ? '🧠 <b>Root Cause: Stress Collapse / Heart Attack</b> — Rest at Tavern/Abbey and bring a stress-healer + torches.'
        : '🧠 <b>团灭主因：压力崩溃 / 心脏骤停</b> — 回城酒馆或修道院减压，出征带齐减压技能与火把。';
    }
    if ((d.dotDeaths || 0) > 0) {
      return en
        ? '🩸 <b>Root Cause: Bleed / Burn / Blight DoT</b> — Pack Bandages & Antivenom and cleanse DoTs before Death\'s Door.'
        : '🩸 <b>团灭主因：流血/灼烧/剧毒持续失血</b> — 出征带齐绷带与解毒剂，濒死门前优先净化持续伤害。';
    }
    if (typeof d.torch === 'number' && d.torch < 25) {
      return en
        ? '🕯️ <b>Root Cause: Pitch-Dark Shadow Surge (Torch ' + d.torch + ')</b> — Keep torch >=50 to prevent enemy crit & damage spikes.'
        : '🕯️ <b>团灭主因：火把熄灭触发暗影增伤（火光 ' + d.torch + '）</b> — 进房前补足火光至 50 以上避免暴击惩罚。';
    }
    return en
      ? '🛡️ <b>Root Cause: Frontline Burst / Gear Gap</b> — Use Novice Forge Aid to fill empty slots and focus backline threats first.'
      : '🛡️ <b>团灭主因：前排承伤与装备覆盖缺口</b> — 优先在铁匠铺补齐空槽装备，战斗中先集火后排威胁。';
  }

  function injectDefeatAdvisor(root) {
    if (typeof document === 'undefined') return false;
    var host = (root || document).querySelector('.dd-settlement-modal .prop-card');
    if (!host) return false;
    if (!host.querySelector('#btnDefeatReturn')) return false;
    if (host.querySelector('.dd-defeat-advisor')) return true;
    ensureStyle();
    var enFlag = isEn();
    var rootLine = diagnoseWipeRootCause(null, enFlag);
    var tips = diagnoseDefeat(null, { en: enFlag });
    var box = document.createElement('div');
    box.className = 'dd-defeat-advisor';
    box.innerHTML = '<div class="dd-defeat-advisor-title">' +
      (enFlag ? '🧭 Defeat Diagnostic Advisor' : '🧭 战败复盘与一语诊断') +
      '</div>' +
      '<div class="dd-wipe-root-cause">' + rootLine + '</div>' +
      tips.map(function (t) { return '<div class="dd-defeat-advisor-item">' + t + '</div>'; }).join('');
    var actions = host.querySelector('.prop-actions');
    if (actions) host.insertBefore(box, actions);
    else host.appendChild(box);
    return true;
  }

  function bootDomHooks() {
    if (typeof document === 'undefined') return;
    ensureStyle();
    document.addEventListener('mouseover', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('#hudSkillRow .dd-skill-btn') : null;
      if (btn) renderPreviewForBtn(btn);
    }, true);
    document.addEventListener('focusin', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('#hudSkillRow .dd-skill-btn') : null;
      if (btn) renderPreviewForBtn(btn);
    }, true);
    document.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('#hudSkillRow .dd-skill-btn') : null;
      if (btn) setTimeout(function () { renderPreviewForBtn(btn); }, 20);
    }, true);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootDomHooks, { once: true });
    } else {
      bootDomHooks();
    }
  }

  var api = {
    version: 'm5_r76_v1',
    analyzeSkill: analyzeSkill,
    diagnoseDefeat: diagnoseDefeat,
    diagnoseWipeRootCause: diagnoseWipeRootCause,
    refreshSkillPreview: refreshSkillPreview,
    injectDefeatAdvisor: injectDefeatAdvisor
  };
  global.DDCombatTacticalPreview = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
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
    stats.actorHits = Object.create(null);
    lastAttackerName = '';
  }

  function isEn() {
    try {
      return (document.documentElement && document.documentElement.lang === 'en') ||
        (global.localStorage && global.localStorage.getItem('dd_lang') === 'en');
    } catch (_) {
      return false;
    }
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
    if ((s.deathsDoor || 0) === 0 && (s.afflictions || 0) === 0 && ((s.crits || 0) >= 2 || (s.kills || 0) >= 2)) {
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
      deathsDoor: s.deathsDoor || 0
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
        (sum.deathsDoor > 0 ? ('<span class="dd-vmvp-pill">🕯️ ' + (en ? 'DD Saves ' : '死门抢救 ') + sum.deathsDoor + '</span>') : '') +
      '</div>' + (function () { var n = computeNextStepNudge(null, en); return n ? ('<div class="dd-vmvp-nudge">' + n + '</div>') : ''; })();
    var actions = host.querySelector('.prop-actions');
    if (actions) host.insertBefore(card, actions);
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

/* === MODULE: dd_rpg/dd_embark_readiness_banner.js === */
/* M5_R78: Hamlet Pre-Embark Squad Readiness & Elemental Coverage Strip (Standalone Additive Module) */
(function (global) {
  'use strict';
  if (global.__DD_EMBARK_READINESS_BANNER_V1__) return;
  global.__DD_EMBARK_READINESS_BANNER_V1__ = true;

  function isEn(snap) {
    try {
      if (snap && (snap.lang === 'en' || snap.lang === 'zh')) return snap.lang === 'en';
      if (typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
        var s = global.__DD_GET_SAVE_SNAPSHOT__();
        if (s && (s.lang === 'en' || s.lang === 'zh')) return s.lang === 'en';
      }
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) {
        return document.documentElement.lang.toLowerCase().indexOf('en') === 0;
      }
      return !!(global.localStorage && global.localStorage.getItem('dd_lang') === 'en');
    } catch (_) {
      return false;
    }
  }

  function computeReadiness(saveSnap) {
    var snap = saveSnap;
    if (!snap && typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
      try { snap = global.__DD_GET_SAVE_SNAPSHOT__(); } catch (_) { snap = null; }
    }
    var party = [];
    var _pids = (snap && Array.isArray(snap.partyUids)) ? snap.partyUids : ((snap && Array.isArray(snap.party)) ? snap.party : null);
    if (snap && _pids && Array.isArray(snap.roster)) {
      for (var i = 0; i < _pids.length; i++) {
        var pid = _pids[i];
        var h = snap.roster.find(function (u) { return u && (u.uid === pid || u.id === pid); });
        if (h) party.push(h);
      }
    }
    var slotsFilled = 0;
    var maxSlots = Math.max(1, party.length) * 8;
    var highStress = 0;
    var wounded = 0;
    var elems = Object.create(null);

    for (var j = 0; j < party.length; j++) {
      var u = party[j];
      var eq = u && u.equipment;
      if (eq && typeof eq === 'object') {
        slotsFilled += Object.keys(eq).filter(function (k) { return !!eq[k]; }).length;
      }
      if ((Number(u && u.stress) || 0) >= 50) highStress++;
      var maxHp = Math.max(1, Number(u && u.maxHp) || 50);
      var hp = (u && u.hp != null) ? Number(u.hp) : maxHp;
      if (hp < maxHp * 0.7) wounded++;
      var tpl = (global.DD_HERO_BY_ID && u) ? (global.DD_HERO_BY_ID[u.heroId || u.tplId || u.id] || u) : u;
      var skills = (tpl && Array.isArray(tpl.skills)) ? tpl.skills : [];
      for (var s = 0; s < skills.length; s++) {
        var sk = skills[s];
        if (sk && sk.element) elems[sk.element] = true;
      }
    }
    var elemCount = Object.keys(elems).length;
    var readyLevel = (party.length >= 4 && highStress === 0 && wounded === 0)
      ? (slotsFilled >= 8 ? 'optimal' : 'ready')
      : 'warn';

    return {
      partyCount: party.length,
      slotsFilled: slotsFilled,
      maxSlots: maxSlots,
      highStress: highStress,
      wounded: wounded,
      elemCount: elemCount,
      readyLevel: readyLevel
    };
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R78EmbarkReadinessStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddM5R78EmbarkReadinessStyle';
    st.textContent = [
      '.dd-embark-readiness-bar{display:flex;flex-wrap:nowrap;overflow:hidden;align-items:center;justify-content:center;gap:3px;margin:2px 0;padding:2px 4px;border-radius:8px;background:rgba(16,12,32,0.86);border:1px solid rgba(167,139,250,0.32);font-size:10px;line-height:1.15;color:#e8e3ff;box-sizing:border-box;max-width:100%;}',
      '.dd-er-pill{display:inline-flex;align-items:center;gap:2px;padding:2px 6px;border-radius:6px;font-weight:700;white-space:nowrap;}',
      '.dd-er-pill.is-ok{background:rgba(52,211,153,0.16);color:#a7f3d0;border:1px solid rgba(52,211,153,0.36);}',
      '.dd-er-pill.is-info{background:rgba(56,189,248,0.16);color:#bae6fd;border:1px solid rgba(56,189,248,0.34);}',
      '.dd-er-pill.is-warn{background:rgba(248,113,113,0.2);color:#fecaca;border:1px solid rgba(248,113,113,0.45);}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function renderReadiness(customSnap) {
    if (typeof document === 'undefined') return null;
    var btn = document.getElementById('btnQuickLaunch');
    if (!btn || !btn.parentNode) return null;
    ensureStyle();
    var bar = document.getElementById('ddEmbarkReadinessBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddEmbarkReadinessBar';
      bar.className = 'dd-embark-readiness-bar';
      btn.parentNode.insertBefore(bar, btn);
    }
    var r = computeReadiness(customSnap);
    var en = isEn(customSnap);
    var pills = [];
    pills.push({
      cls: r.slotsFilled >= 8 ? 'is-ok' : 'is-info',
      txt: en ? ('⚔️ Gear ' + r.slotsFilled + '/' + r.maxSlots) : ('⚔️ 装备 ' + r.slotsFilled + '/' + r.maxSlots + '槽')
    });
    pills.push({
      cls: r.highStress > 0 ? 'is-warn' : 'is-ok',
      txt: r.highStress > 0
        ? (en ? ('⚠️ Stress ' + r.highStress) : ('⚠️ ' + r.highStress + '人高压'))
        : (en ? '🕯️ Stress OK' : '🕯️ 压力良好')
    });
    if (r.wounded > 0) {
      pills.push({
        cls: 'is-warn',
        txt: en ? ('❤️ Wounded ' + r.wounded) : ('❤️ ' + r.wounded + '人残血')
      });
    }
    pills.push({
      cls: r.elemCount >= 2 ? 'is-ok' : 'is-info',
      txt: en ? ('✨ ' + r.elemCount + ' Elems') : ('✨ ' + r.elemCount + '系元素')
    });
    bar.innerHTML = pills.map(function (p) {
      return '<span class="dd-er-pill ' + p.cls + '">' + p.txt + '</span>';
    }).join('');
    return r;
  }

  function boot() {
    if (typeof document === 'undefined') return;
    ensureStyle();
    renderReadiness();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }

  var api = {
    version: 'm5_r78_v1',
    computeReadiness: computeReadiness,
    renderReadiness: renderReadiness
  };
  global.DDEmbarkReadinessBanner = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_torch_tier_intel.js === */
/* M5_R79: Dungeon Torch Light-Tier Real-Time Modifiers & Threshold Popover (Standalone Additive Module) */
(function (global) {
  'use strict';
  if (global.__DD_TORCH_TIER_INTEL_V1__) return;
  global.__DD_TORCH_TIER_INTEL_V1__ = true;

  var TIERS = [
    {
      id: 'radiant',
      min: 75,
      max: 100,
      zh: '炽耀',
      en: 'Radiant',
      color: '#fde68a',
      border: 'rgba(251,191,36,0.55)',
      buffZh: '侦查 +15% · 英雄闪避 +4 · 奇袭敌方↑',
      buffEn: 'Scout +15% · Hero Dodge +4 · Surprise ↑',
      riskZh: '受压正常（1.0×）· 常规掉落',
      riskEn: 'Normal Stress (1.0x) · Base Loot',
      nextThreshold: 74,
      nextZh: '微光'
    },
    {
      id: 'dim',
      min: 50,
      max: 74,
      zh: '微光',
      en: 'Dim',
      color: '#fdba74',
      border: 'rgba(251,146,60,0.55)',
      buffZh: '战利品 +10% · 英雄暴击 +2%',
      buffEn: 'Loot +10% · Hero Crit +2%',
      riskZh: '受压 +10% · 敌方精准 +4',
      riskEn: 'Stress +10% · Enemy ACC +4',
      nextThreshold: 49,
      nextZh: '昏暗'
    },
    {
      id: 'shadowy',
      min: 25,
      max: 49,
      zh: '昏暗',
      en: 'Shadowy',
      color: '#c4b5fd',
      border: 'rgba(167,139,250,0.58)',
      buffZh: '战利品 +25% · 英雄暴击 +5%',
      buffEn: 'Loot +25% · Hero Crit +5%',
      riskZh: '受压 +20% · 敌方伤害 +12%',
      riskEn: 'Stress +20% · Enemy DMG +12%',
      nextThreshold: 24,
      nextZh: '漆黑'
    },
    {
      id: 'pitch_black',
      min: 0,
      max: 24,
      zh: '漆黑',
      en: 'Pitch Black',
      color: '#fda4af',
      border: 'rgba(244,63,94,0.62)',
      buffZh: '战利品 +50% · 英雄暴击 +8%',
      buffEn: 'Loot +50% · Hero Crit +8%',
      riskZh: '高危：受压 +40% · 敌方伤害 +25%',
      riskEn: 'Danger: Stress +40% · Enemy DMG +25%',
      nextThreshold: null,
      nextZh: null
    }
  ];

  function isEn() {
    try {
      return (document.documentElement && document.documentElement.lang === 'en') ||
        (global.localStorage && global.localStorage.getItem('dd_lang') === 'en');
    } catch (_) {
      return false;
    }
  }

  function readLiveTorch() {
    if (typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
      try {
        var snap = global.__DD_GET_SAVE_SNAPSHOT__();
        if (snap && snap.exp && typeof snap.exp.torch === 'number') {
          return Math.max(0, Math.min(100, Math.round(snap.exp.torch)));
        }
      } catch (_) {}
    }
    if (typeof document !== 'undefined') {
      var pill = document.getElementById('btnStageTorch');
      if (pill) {
        var m = /(\d{1,3})/.exec(pill.textContent || '');
        if (m) return Math.max(0, Math.min(100, parseInt(m[1], 10)));
      }
      var fill = document.getElementById('stageTorchFill');
      if (fill && fill.style && fill.style.width) {
        var w = parseFloat(fill.style.width);
        if (!isNaN(w)) return Math.max(0, Math.min(100, Math.round(w)));
      }
    }
    return 100;
  }

  function getTorchTierInfo(torchVal, en) {
    var v = (typeof torchVal === 'number' && !isNaN(torchVal))
      ? Math.max(0, Math.min(100, Math.round(torchVal)))
      : readLiveTorch();
    var tier = TIERS[TIERS.length - 1];
    for (var i = 0; i < TIERS.length; i++) {
      if (v >= TIERS[i].min && v <= TIERS[i].max) {
        tier = TIERS[i];
        break;
      }
    }
    var deltaToNext = (tier.nextThreshold != null) ? Math.max(1, v - tier.nextThreshold) : 0;
    return {
      torch: v,
      id: tier.id,
      label: en ? tier.en : tier.zh,
      color: tier.color,
      border: tier.border,
      buff: en ? tier.buffEn : tier.buffZh,
      risk: en ? tier.riskEn : tier.riskZh,
      deltaToNext: deltaToNext,
      nextLabel: tier.nextZh
    };
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R79TorchIntelStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddM5R79TorchIntelStyle';
    st.textContent = [
      '.dd-torch-intel-pop{position:fixed;top:98px;right:8px;width:min(252px,calc(100vw - 16px));padding:8px 10px;border-radius:10px;background:rgba(16,12,32,0.95);border:1px solid rgba(251,191,36,0.5);box-shadow:0 8px 24px rgba(0,0,0,0.65);z-index:960;font-size:11px;line-height:1.4;color:#f3eeff;box-sizing:border-box;display:none;}',
      '.dd-torch-intel-pop.is-open{display:block;}',
      '.dd-ti-head{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;font-weight:900;font-size:12px;}',
      '.dd-ti-close{background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#e2dcf8;border-radius:6px;padding:1px 6px;font-size:11px;cursor:pointer;}',
      '.dd-ti-row{margin:2px 0;}',
      '.dd-ti-buff{color:#a7f3d0;font-weight:700;}',
      '.dd-ti-risk{color:#fecaca;}',
      '.dd-ti-next{margin-top:4px;padding-top:4px;border-top:1px solid rgba(255,255,255,0.12);color:#cbd5e1;font-size:10.5px;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function ensurePop() {
    if (typeof document === 'undefined') return null;
    ensureStyle();
    var pop = document.getElementById('ddTorchTierIntelPop');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'ddTorchTierIntelPop';
      pop.className = 'dd-torch-intel-pop';
      document.body.appendChild(pop);
    }
    return pop;
  }

  function showIntel(customTorch) {
    var pop = ensurePop();
    if (!pop) return null;
    var en = isEn();
    var info = getTorchTierInfo(customTorch, en);
    pop.style.borderColor = info.border;
    pop.innerHTML =
      '<div class="dd-ti-head">' +
        '<span style="color:' + info.color + ';">🔥 ' + info.torch + ' · ' + info.label + '</span>' +
        '<button type="button" class="dd-ti-close" id="btnCloseTorchIntel">✕</button>' +
      '</div>' +
      '<div class="dd-ti-row dd-ti-buff">✦ ' + info.buff + '</div>' +
      '<div class="dd-ti-row dd-ti-risk">⚠ ' + info.risk + '</div>' +
      (info.deltaToNext > 0
        ? ('<div class="dd-ti-next">' + (en ? ('Next tier in -' + info.deltaToNext + ' torch') : ('再降 ' + info.deltaToNext + ' 点火把 → 进入「' + info.nextLabel + '」')) + '</div>')
        : ('<div class="dd-ti-next">' + (en ? 'Minimum light tier (max loot / max danger)' : '已达最低光阶（战利品最高 / 高危状态）') + '</div>'));
    pop.classList.add('is-open');
    var clsBtn = document.getElementById('btnCloseTorchIntel');
    if (clsBtn) clsBtn.onclick = hideIntel;
    return info;
  }

  function hideIntel() {
    var pop = (typeof document !== 'undefined') ? document.getElementById('ddTorchTierIntelPop') : null;
    if (pop) pop.classList.remove('is-open');
  }

  function toggleIntel(customTorch) {
    var pop = ensurePop();
    if (!pop) return null;
    if (pop.classList.contains('is-open')) {
      hideIntel();
      return null;
    }
    return showIntel(customTorch);
  }

  function boot() {
    if (typeof document === 'undefined') return;
    ensureStyle();
    var pill = document.getElementById('btnStageTorch');
    if (pill && !pill.__ddTorchIntelBound) {
      pill.__ddTorchIntelBound = true;
      pill.addEventListener('mouseenter', function () { showIntel(); });
      pill.addEventListener('mouseleave', function () { hideIntel(); });
      pill.addEventListener('contextmenu', function (ev) {
        ev.preventDefault();
        toggleIntel();
      });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }

  var api = {
    version: 'm5_r79_v1',
    getTorchTierInfo: getTorchTierInfo,
    showIntel: showIntel,
    hideIntel: hideIntel,
    toggleIntel: toggleIntel
  };
  global.DDTorchTierIntel = api;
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
      return (document.documentElement && document.documentElement.lang === 'en') ||
        (global.localStorage && global.localStorage.getItem('dd_lang') === 'en');
    } catch (_) {
      return false;
    }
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
      var hidden = subnav.classList.contains('hidden');
      bar.className = 'dd-sanctuary-evo-bar' + (hidden ? ' is-hidden' : '');
      if (!hidden) {
        var progCls = info.pendingCount === 0 && info.total > 0 ? 'is-done' : 'is-prog';
        var progTxt = en
          ? ('✨ Evo ' + info.evolved + '/' + info.total)
          : ('✨ 队伍进化 ' + info.evolved + '/' + info.total);
        var hintTxt = info.topPending
          ? (en
            ? ('Priority: ' + info.topPending.name + ' (Lv.' + info.topPending.level + ')')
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
    { key: 'atk', zh: '攻', en: 'ATK' },
    { key: 'hp', zh: '血', en: 'HP' },
    { key: 'def', zh: '防', en: 'DEF' },
    { key: 'prot', zh: '护', en: 'PROT' },
    { key: 'spd', zh: '速', en: 'SPD' },
    { key: 'crit', zh: '暴', en: 'CRIT' },
    { key: 'acc', zh: '准', en: 'ACC' },
    { key: 'dodge', zh: '闪', en: 'DODGE' }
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
      return (document.documentElement && document.documentElement.lang === 'en') ||
        (global.localStorage && global.localStorage.getItem('dd_lang') === 'en');
    } catch (_) {
      return false;
    }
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
    return { isUpgrade: score > 0, emptySlot: false, deltas: deltas.slice(0, 3) };
  }

  function analyzeHeroGear(heroObj, en) {
    if (!heroObj || typeof heroObj !== 'object') {
      return { filled: 0, totalSlots: 10, lowestEnhanceSlot: null, emptySlots: [] };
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
    var pills = [];
    pills.push({
      cls: info.filled >= 6 ? 'is-up' : 'is-info',
      txt: en
        ? ('🛡️ ' + info.heroName + ': ' + info.filled + '/' + info.totalSlots + ' Slots')
        : ('🛡️ ' + info.heroName + ' · 已穿 ' + info.filled + '/' + info.totalSlots + ' 槽')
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
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }

  var api = {
    version: 'm5_r81_v1',
    compareItems: compareItems,
    analyzeHeroGear: analyzeHeroGear,
    renderBlacksmithDeltaBar: renderBlacksmithDeltaBar
  };
  global.DDGearCompareDelta = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_m5_r93_mobile_subtraction.js === */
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

  function ensureFold(id, summaryText, parent, beforeNode) {
    let det = document.getElementById(id);
    if (!det) {
      det = document.createElement('details');
      det.id = id;
      det.className = 'dd-mob-fold';
      const sum = document.createElement('summary');
      sum.className = 'dd-mob-fold-sum';
      sum.textContent = summaryText;
      det.appendChild(sum);
      const body = document.createElement('div');
      body.className = 'dd-mob-fold-body';
      det.appendChild(body);
      if (beforeNode && beforeNode.parentNode === parent) {
        parent.insertBefore(det, beforeNode);
      } else {
        parent.appendChild(det);
      }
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
              ((window.DD_LANG === 'en' || (document.getElementById('btnLangHamlet') && /中文/.test(document.getElementById('btnLangHamlet').textContent || ''))) ? '🏰 Town Upgrades & Filters (Tap to expand)' : '🏰 城镇设施升级与招募筛选（点击展开）'),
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
              '⚙️ 编队预设与花名册筛选（点击展开）',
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
            '📊 战力评估、成就与新手进度（点击展开）',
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
    document.addEventListener('click', (ev) => {
      const target = ev.target && ev.target.closest
        ? ev.target.closest('#btnExpandHamlet, #btnQuickStart, .nav-pill, .nav-tab, .q-btn, #tabStagecoach, #tabExpedition, #tabPrepHub, #tabBlacksmith, #tabTavern, #tabSanitarium, #tabCodex, #btnStartExpedition, .dd-supply-preset-btn, #btnQuickLaunch')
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

