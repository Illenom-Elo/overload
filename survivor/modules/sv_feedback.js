/* Overload Survivor Mode — Lightweight Player Feedback & Auto-Error Reporter (Plan B: Zero backend conflict) */
(function () {
  // M719 [红队·减法]: Fold module dynamic <style> into shared #svSharedModuleCss
  function _svCss(css) {
    if (typeof window.__svInjectCss === 'function') { window.__svInjectCss(css); return; }
    let s = document.getElementById('svSharedModuleCss');
    if (!s) { s = document.createElement('style'); s.id = 'svSharedModuleCss'; (document.head || document.documentElement).appendChild(s); }
    s.textContent += '\n' + css;
  }
  if (typeof window === 'undefined' || window.__SV_FEEDBACK_INIT__) return;
  window.__SV_FEEDBACK_INIT__ = true;

  const ENDPOINT = '/overload/api/feedback';
  const MAX_AUTO_PER_SESSION = 3;
  const recentErrors = [];
  const sentAutoFingerprints = new Set();
  let autoSentCount = 0;

  function isLocalPreview() {
    try {
      const h = (window.location && window.location.hostname) || '';
      return window.location.protocol === 'file:' || h === '127.0.0.1' || h === 'localhost';
    } catch (_) {
      return false;
    }
  }

  function safeSurvivorContext() {
    const info = {
      mode: 'survivor',
      url: String((window.location && window.location.pathname) || '').slice(0, 120),
      viewport: window.innerWidth + 'x' + window.innerHeight,
      dpr: Number(window.devicePixelRatio || 1).toFixed(2),
      touch: ('ontouchstart' in window) || (navigator.maxTouchPoints > 0),
      stage: null,
      wave: null,
      level: null,
      fps: null,
      ecoMode: false,
      autoIdle: false,
      screen: 'unknown'
    };
    try {
      const st = (typeof state !== 'undefined' && state) ? state : null;
      if (st) {
        info.stage = typeof st.stage === 'number' ? st.stage : null;
        info.wave = typeof st.stage === 'number' ? st.stage : (typeof st.wave === 'number' ? st.wave : null);
        info.level = st.player && typeof (st.player.lv ?? st.player.level) === 'number' ? (st.player.lv ?? st.player.level) : null;
        info.fps = typeof st.fps === 'number' ? Math.round(st.fps) : null;
        info.ecoMode = Boolean(st.ecoMode);
        info.autoIdle = Boolean(st.settings && (st.settings.lightAutoMove || st.settings.autoPickSkill));
        info.screen = (st.mode === 'play' || st.running) ? (st.paused ? 'paused' : 'combat') : (st.mode || 'menu');
      }
    } catch (_) {}
    return info;
  }

  function postFeedback(payload) {
    if (isLocalPreview()) {
      return Promise.resolve({ ok: true, localSkipped: true });
    }
    return fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true
    })
      .then(function (r) { return r.json().catch(function () { return { ok: r.ok }; }); })
      .catch(function () { return { ok: false, offline: true }; });
  }

  function buildDetail(extraDetail, ctx) {
    const metaLine = '[SURVIVOR_CTX] ' + JSON.stringify({
      stage: ctx.stage,
      wave: ctx.wave,
      level: ctx.level,
      fps: ctx.fps,
      ecoMode: ctx.ecoMode,
      autoIdle: ctx.autoIdle,
      screen: ctx.screen,
      viewport: ctx.viewport
    });
    const combined = extraDetail ? (metaLine + '\n' + extraDetail) : metaLine;
    return combined.slice(0, 780);
  }

  function recordAndReportAutoError(type, message, detail) {
    const rawMsg = String(message || 'unknown').slice(0, 220);
    const det = String(detail || '').slice(0, 380);
    const entry = '[' + type + '] ' + rawMsg + (det ? ' :: ' + det : '');
    recentErrors.push(entry);
    if (recentErrors.length > 8) recentErrors.shift();

    const fp = 'survivor|' + type + '|' + rawMsg.slice(0, 100);
    if (sentAutoFingerprints.has(fp) || autoSentCount >= MAX_AUTO_PER_SESSION) return;
    sentAutoFingerprints.add(fp);
    autoSentCount += 1;

    const ctx = safeSurvivorContext();
    postFeedback({
      kind: 'auto_error',
      category: '[SURVIVOR]自动报错',
      message: '[SURVIVOR] ' + rawMsg,
      detail: buildDetail(det, ctx),
      fingerprint: fp,
      recentErrors: recentErrors.slice(-5),
      context: {
        url: ctx.url,
        viewport: ctx.viewport,
        dpr: ctx.dpr,
        touch: ctx.touch,
        screen: ctx.screen
      }
    });
  }

  window.addEventListener('error', function (ev) {
    if (ev && ev.target && ev.target.tagName === 'IMG') {
      const src = ev.target.getAttribute('src') || ev.target.currentSrc || '';
      if (src && !src.startsWith('data:')) {
        recordAndReportAutoError('img_404', 'Image load failed: ' + src.slice(0, 140), '');
      }
      return;
    }
    if (ev && ev.message) {
      recordAndReportAutoError(
        'js_error',
        ev.message,
        (ev.filename || '') + ':' + (ev.lineno || 0) + ':' + (ev.colno || 0)
      );
    }
  }, true);

  window.addEventListener('unhandledrejection', function (ev) {
    const r = ev && ev.reason;
    const msg = r && r.message ? r.message : String(r || 'unhandled_rejection');
    recordAndReportAutoError('promise_rejection', msg, r && r.stack ? String(r.stack).slice(0, 300) : '');
  });

  function injectUI() {
    if (document.getElementById('svFeedbackBtn')) return;
    _svCss(
      '#svFeedbackBtn{position:fixed;right:10px;bottom:10px;z-index:8800;min-width:44px;min-height:44px;padding:0 12px;border-radius:999px;border:1px solid rgba(125,211,252,0.5);background:rgba(12,14,34,0.88);color:#e0f2fe;font:600 12px/1 system-ui,-apple-system,sans-serif;cursor:pointer;display:flex;align-items:center;gap:5px;box-shadow:0 4px 14px rgba(0,0,0,0.45);backdrop-filter:blur(6px);opacity:0.86;transition:opacity .15s,transform .15s;}' +
      '#svFeedbackBtn:hover,#svFeedbackBtn:focus-visible{opacity:1;}' +
      '#svFeedbackBtn:active{transform:scale(0.95);}' +
      '#svFeedbackModal{position:fixed;inset:0;z-index:9960;background:rgba(6,8,20,0.8);display:none;align-items:center;justify-content:center;padding:16px;}' +
      '#svFeedbackModal.open{display:flex;}' +
      '#svFeedbackCard{width:min(420px,100%);max-width:calc(100vw - 24px);box-sizing:border-box;overflow-wrap:anywhere;max-height:92vh;overflow-y:auto;background:#11152c;border:1px solid rgba(125,211,252,0.45);border-radius:14px;padding:16px;color:#f0f9ff;font-family:system-ui,-apple-system,sans-serif;box-shadow:0 18px 44px rgba(0,0,0,0.65);}' +
      '#svFeedbackCard h3{margin:0 0 10px;font-size:16px;color:#7dd3fc;}' +
      '#svFeedbackCats{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;}' +
      '.sv-fb-cat{min-height:44px;min-width:44px;padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.18);background:#1b2142;color:#cbd5e1;font-size:12px;cursor:pointer;touch-action:manipulation;}' +
      '.sv-fb-cat.active{border-color:#7dd3fc;background:#163452;color:#f0f9ff;font-weight:700;}' +
      '#svFeedbackText{width:100%;box-sizing:border-box;min-height:92px;border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:#0a0d1d;color:#fff;padding:10px;font-size:13px;resize:vertical;}' +
      '#svFeedbackStatus{min-height:18px;font-size:12px;color:#6ef3c5;margin:8px 0 4px;}' +
      '#svFeedbackActions{display:flex;justify-content:flex-end;gap:8px;margin-top:8px;}' +
      '#svFeedbackActions button{min-height:44px;padding:0 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);cursor:pointer;font-size:13px;}' +
      '#svFeedbackCancel{background:#1e2545;color:#cbd5e1;}' +
      '#svFeedbackSend{background:#38bdf8;border-color:#7dd3fc;color:#081226;font-weight:700;}');

    function _fbIsEn() {
      try {
        if (window.__svLang === 'en' || document.documentElement.lang === 'en') return true;
        if (localStorage.getItem('survivor_lang_v1') === 'en') return true;
      } catch (_) {}
      return false;
    }

    const btn = document.createElement('button');
    btn.id = 'svFeedbackBtn';
    btn.type = 'button';
    btn.setAttribute('aria-label', _fbIsEn() ? 'Survivor Feedback & Suggestions' : '弹幕模式反馈与建议');
    btn.textContent = _fbIsEn() ? '💬 Feedback' : '💬 反馈';

    const modal = document.createElement('div');
    modal.id = 'svFeedbackModal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML =
      '<div id="svFeedbackCard">' +
      '<h3>反馈与建议（弹幕生存）</h3>' +
      '<div id="svFeedbackCats">' +
      '<button type="button" class="sv-fb-cat active" data-cat="手感与爽感">手感与爽感</button>' +
      '<button type="button" class="sv-fb-cat" data-cat="画面与弹幕看不清">画面看不清</button>' +
      '<button type="button" class="sv-fb-cat" data-cat="卡顿与Bug">卡顿与Bug</button>' +
      '<button type="button" class="sv-fb-cat" data-cat="文案与新手引导">新手与文案</button>' +
      '</div>' +
      '<textarea id="svFeedbackText" maxlength="500" placeholder="说说你遇到的问题、卡顿场景或想要的武器/改动（无需登录，自动附带当前视口与局内环境）"></textarea>' +
      '<div id="svFeedbackStatus"></div>' +
      '<div id="svFeedbackActions">' +
      '<button type="button" id="svFeedbackCancel">取消</button>' +
      '<button type="button" id="svFeedbackSend">提交反馈</button>' +
      '</div>' +
      '</div>';

    document.body.appendChild(btn);
    document.body.appendChild(modal);
    // M697/R372 [红队·减法]: Cached modal refs & dirty-checked display write inside unified loop
    const _lvOv = document.getElementById('levelOverlay');
    const _bdOv = document.getElementById('buildOverlay');
    const _ltOv = document.getElementById('lootModal');
    // R377 BP-R377-3 [红队·减法]: Cache static .overlay nodes once to eliminate per-tick document.querySelector('.overlay.show')
    const _allOverlays = Array.from(document.querySelectorAll('.overlay'));
    let _lastBtnDisp = '';
    window.__svFeedbackVisTick = function () {
      try {
        const blockingHudModal = Boolean(
          (_lvOv && _lvOv.classList.contains('show')) ||
          (_bdOv && _bdOv.classList.contains('show')) ||
          (_ltOv && _ltOv.classList.contains('show'))
        );
        let anyOverlayOpen = false;
        for (let oi = 0; oi < _allOverlays.length; oi++) {
          if (_allOverlays[oi].classList.contains('show')) { anyOverlayOpen = true; break; }
        }
        const inActiveCombat = blockingHudModal || (typeof state !== 'undefined' && state && state.mode === 'play' && !anyOverlayOpen);
        const nextDisp = inActiveCombat ? 'none' : 'flex';
        if (nextDisp !== _lastBtnDisp) {
          _lastBtnDisp = nextDisp;
          btn.style.display = nextDisp;
        }
      } catch (_) {}
    };
    window.__svFeedbackVisTick();

    let selectedCat = '手感与爽感';
    const _catBtns = Array.from(modal.querySelectorAll('.sv-fb-cat'));
    _catBtns.forEach(function (el) {
      el.addEventListener('click', function () {
        for (let bi = 0; bi < _catBtns.length; bi++) _catBtns[bi].classList.remove('active');
        el.classList.add('active');
        selectedCat = el.getAttribute('data-cat') || '其他建议';
      });
    });

    const txt = modal.querySelector('#svFeedbackText');
    const statusEl = modal.querySelector('#svFeedbackStatus');
    const sendBtn = modal.querySelector('#svFeedbackSend');

    function closeModal() {
      modal.classList.remove('open');
    }

    function _applyFeedbackI18n() {
      const en = _fbIsEn();
      btn.setAttribute('aria-label', en ? 'Survivor Feedback & Suggestions' : '弹幕模式反馈与建议');
      btn.textContent = en ? '💬 Feedback' : '💬 反馈';
      const h3 = modal.querySelector('h3');
      if (h3) h3.textContent = en ? 'Feedback & Suggestions (Survivor)' : '反馈与建议（弹幕生存）';
      const catLabels = en
        ? ['Game Feel', 'Readability', 'Lag / Bug', 'Guide & Copy']
        : ['手感与爽感', '画面看不清', '卡顿与Bug', '新手与文案'];
      for (let ci = 0; ci < _catBtns.length && ci < catLabels.length; ci++) {
        _catBtns[ci].textContent = catLabels[ci];
      }
      txt.setAttribute('placeholder', en
        ? 'Share bugs, lag moments, or weapon/balance ideas (no login needed; viewport & run context attached automatically)'
        : '说说你遇到的问题、卡顿场景或想要的武器/改动（无需登录，自动附带当前视口与局内环境）');
      const cancelB = modal.querySelector('#svFeedbackCancel');
      if (cancelB) cancelB.textContent = en ? 'Cancel' : '取消';
      sendBtn.textContent = en ? 'Submit' : '提交反馈';
    }
    _applyFeedbackI18n();
    window.__svRefreshFeedbackI18n = _applyFeedbackI18n;

    btn.addEventListener('click', function () {
      _applyFeedbackI18n();
      statusEl.textContent = '';
      modal.classList.add('open');
      setTimeout(function () { try { txt.focus(); } catch (_) {} }, 30);
    });
    modal.querySelector('#svFeedbackCancel').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    // R372 [红队·门禁2]: Capture-phase ESC closes only #svFeedbackModal when open
    document.addEventListener('keydown', function (e) {
      if (e && e.key === 'Escape' && modal.classList.contains('open')) {
        closeModal();
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);

    sendBtn.addEventListener('click', function () {
      const msg = (txt.value || '').trim();
      const enS = _fbIsEn();
      if (msg.length < 2) {
        statusEl.style.color = '#ff6b98';
        statusEl.textContent = enS ? 'Please enter at least 2 characters.' : '请至少输入 2 个字再提交。';
        return;
      }
      sendBtn.disabled = true;
      statusEl.style.color = '#7dd3fc';
      statusEl.textContent = enS ? 'Submitting...' : '正在提交...';
      const ctx = safeSurvivorContext();
      postFeedback({
        kind: 'player_feedback',
        category: ('[SURVIVOR]' + selectedCat).slice(0, 32),
        message: '[SURVIVOR] ' + msg,
        detail: buildDetail('', ctx),
        recentErrors: recentErrors.slice(-5),
        context: {
          url: ctx.url,
          viewport: ctx.viewport,
          dpr: ctx.dpr,
          touch: ctx.touch,
          screen: ctx.screen
        }
      }).then(function (res) {
        sendBtn.disabled = false;
        if (res && res.ok) {
          txt.value = '';
          statusEl.style.color = '#6ef3c5';
          statusEl.textContent = res.localSkipped
            ? (enS ? 'Local preview: simulated submission succeeded.' : '本地预览模式已模拟提交成功。')
            : (enS ? 'Feedback received — thank you!' : '已收到你的反馈，感谢支持！');
          setTimeout(closeModal, 900);
        } else {
          statusEl.style.color = '#ff6b98';
          statusEl.textContent = enS ? 'Submit failed or rate-limited. Please try again later.' : '提交失败或过于频繁，请稍后再试。';
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectUI);
  } else {
    injectUI();
  }

  window.SurvivorModules = window.SurvivorModules || {};
  window.SurvivorModules.feedback = {
    getContext: safeSurvivorContext,
    getRecentErrors: function () { return recentErrors.slice(); },
    touch44Ready: true,
    feedbackCardOverflowGuardReady: true
  };
})();
