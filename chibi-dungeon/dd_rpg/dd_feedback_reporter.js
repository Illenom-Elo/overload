/* Overload Chibi-Dungeon Lightweight Player Feedback & Error Reporter (M14 Whitelist + Rate-Limit + PII Guard) */
(function (root) {
  'use strict';
  const hasWindow = typeof window !== 'undefined';
  const hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_FEEDBACK_INIT__) return;
  if (hasWindow) window.__DD_FEEDBACK_INIT__ = true;

  const ENDPOINT = '/overload/api/feedback';
  const MAX_AUTO_PER_SESSION = 3;
  const MAX_MANUAL_PER_WINDOW = 5;
  const MANUAL_COOLDOWN_MS = 15000;
  const AUTO_COOLDOWN_MS = 5000;
  const WINDOW_MS = 3600000;
  const MAX_PAYLOAD_BYTES = 1800;

  const ALLOWED_KINDS = Object.freeze(['auto_error', 'player_feedback', 'telemetry_ping']);
  const ALLOWED_CATEGORIES = Object.freeze(['视觉/界面', '文案/引导', '战斗/数值', 'Bug/卡顿', 'Bug/自动捕获', '其他建议', 'telemetry']);
  const ALLOWED_CONTEXT_KEYS = Object.freeze(['url', 'viewport', 'dpr', 'touch', 'week', 'region', 'rosterLen', 'screen']);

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
      kind,
      category,
      message: scrubPII(raw.message || '', 600).trim(),
    };
    if (raw.detail) out.detail = scrubPII(raw.detail, 400);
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
          ctxOut[k] = typeof v === 'string' ? scrubPII(v, 120) : (typeof v === 'number' || typeof v === 'boolean' || v === null ? v : null);
        }
      }
      out.context = ctxOut;
    }
    if (!out.message || out.message.length < 2) return null;
    const serialized = JSON.stringify(out);
    if (serialized.length > MAX_PAYLOAD_BYTES) {
      out.message = out.message.slice(0, 300);
      if (out.detail) out.detail = out.detail.slice(0, 180);
      if (out.recentErrors) out.recentErrors = out.recentErrors.slice(-2);
    }
    return out;
  }

  function checkRateLimit(kind, nowMs, bucket) {
    const now = typeof nowMs === 'number' ? nowMs : Date.now();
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
        const activeScreen = document.querySelector('.screen.active, [data-screen].active');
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
      screen: screen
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
    }).then(function (r) { return r.json().catch(function () { return { ok: r.ok }; }); })
      .catch(function () { return { ok: false, offline: true }; });
  }

  function recordAndReportAutoError(type, message, detail) {
    const msg = scrubPII(message || 'unknown', 260);
    const det = scrubPII(detail || '', 400);
    const entry = '[' + type + '] ' + msg + (det ? ' :: ' + det : '');
    recentErrors.push(entry);
    if (recentErrors.length > 8) recentErrors.shift();

    const fp = type + '|' + msg.slice(0, 100);
    if (sentAutoFingerprints.has(fp)) return;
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

  function injectUI() {
    if (!hasDoc || document.getElementById('ddFeedbackFab')) return;
    const style = document.createElement('style');
    style.id = 'ddFeedbackStyle';
    style.textContent =
      '#ddFeedbackFab{position:fixed;left:10px;bottom:10px;z-index:8900;min-width:44px;min-height:44px;padding:0 12px;border-radius:999px;border:1px solid rgba(212,175,55,0.55);background:rgba(18,16,24,0.92);color:#f3e5b8;font:600 13px/1 system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;gap:6px;box-shadow:0 4px 14px rgba(0,0,0,0.45);}' +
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
      '#ddFeedbackSend{background:#c99b32;border-color:#f3d27a;color:#141008;font-weight:700;}';
    document.head.appendChild(style);

    const fab = document.createElement('button');
    fab.id = 'ddFeedbackFab';
    fab.type = 'button';
    fab.setAttribute('aria-label', '反馈与建议');
    fab.textContent = '💬 反馈';

    const modal = document.createElement('div');
    modal.id = 'ddFeedbackModal';
    modal.innerHTML =
      '<div id="ddFeedbackCard" role="dialog" aria-modal="true" aria-label="玩家反馈">' +
      '<h3>反馈与体验建议</h3>' +
      '<div id="ddFeedbackCats">' +
      '<button type="button" class="dd-fb-cat active" data-cat="视觉/界面">视觉/界面</button>' +
      '<button type="button" class="dd-fb-cat" data-cat="文案/引导">文案/引导</button>' +
      '<button type="button" class="dd-fb-cat" data-cat="战斗/数值">战斗/数值</button>' +
      '<button type="button" class="dd-fb-cat" data-cat="Bug/卡顿">Bug/卡顿</button>' +
      '<button type="button" class="dd-fb-cat" data-cat="其他建议">其他建议</button>' +
      '</div>' +
      '<textarea id="ddFeedbackText" maxlength="600" placeholder="哪里看不懂、不好看或卡住了？直接写下来，会自动进入修复队列（最多600字）"></textarea>' +
      '<div id="ddFeedbackStatus"></div>' +
      '<div id="ddFeedbackActions">' +
      '<button type="button" id="ddFeedbackCancel">取消</button>' +
      '<button type="button" id="ddFeedbackSend">提交反馈</button>' +
      '</div></div>';

    document.body.appendChild(fab);
    document.body.appendChild(modal);

    let selectedCat = '视觉/界面';
    const statusEl = modal.querySelector('#ddFeedbackStatus');
    const textEl = modal.querySelector('#ddFeedbackText');
    const sendBtn = modal.querySelector('#ddFeedbackSend');

    modal.querySelectorAll('.dd-fb-cat').forEach(function (btn) {
      btn.addEventListener('click', function () {
        modal.querySelectorAll('.dd-fb-cat').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        selectedCat = btn.getAttribute('data-cat') || '其他建议';
      });
    });

    function closeModal() { modal.classList.remove('open'); }
    fab.addEventListener('click', function () {
      statusEl.textContent = '';
      modal.classList.add('open');
      setTimeout(function () { try { textEl.focus(); } catch (_) {} }, 50);
    });
    modal.querySelector('#ddFeedbackCancel').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    sendBtn.addEventListener('click', function () {
      const text = String(textEl.value || '').trim();
      if (text.length < 2) {
        statusEl.style.color = '#f5a97f';
        statusEl.textContent = '请至少输入 2 个字再提交。';
        return;
      }
      sendBtn.disabled = true;
      statusEl.style.color = '#e6d8a8';
      statusEl.textContent = '正在提交…';
      postFeedback({
        kind: 'player_feedback',
        category: selectedCat,
        message: text,
        recentErrors: recentErrors.slice(-5),
        context: safeContext()
      }).then(function (res) {
        sendBtn.disabled = false;
        if (res && res.ok) {
          textEl.value = '';
          statusEl.style.color = '#a9d89c';
          statusEl.textContent = '已收到，感谢反馈！';
          setTimeout(closeModal, 900);
        } else if (res && res.rateLimited) {
          statusEl.style.color = '#f5a97f';
          statusEl.textContent = '提交太频繁，请稍后再试。';
        } else {
          statusEl.style.color = '#f5a97f';
          statusEl.textContent = '提交失败，请稍后重试。';
        }
      });
    });
  }

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectUI);
    else injectUI();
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
    scrubPII,
    sanitizePayload,
    checkRateLimit,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = guardApi;
  if (root) root.DDTelemetryGuard = guardApi;
})(typeof window !== 'undefined' ? window : globalThis);
