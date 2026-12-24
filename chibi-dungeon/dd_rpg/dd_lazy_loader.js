// R447 Non-First-Screen Async Lazy Loader + On-Demand Hydration for dd_lazy_panels.bundle.js
(function _ddLazyLoadSecondaryBundle() {
  'use strict';
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  var _cbs = [];
  var _flush = function () {
    while (_cbs.length) {
      var fn = _cbs.shift();
      try { if (typeof fn === 'function') fn(); } catch (_e) {}
    }
  };
  var _hydrateActive = function () {
    try {
      if (window.DDDailySeedAndShare && typeof window.DDDailySeedAndShare.mountExpeditionDailyHub === 'function') {
        window.DDDailySeedAndShare.mountExpeditionDailyHub();
      }
      var gl = document.getElementById('glossaryModal');
      if (gl && !gl.classList.contains('hidden') && window.DDCodexBrowser && typeof window.DDCodexBrowser.mountCodex === 'function') {
        window.DDCodexBrowser.mountCodex();
      }
    } catch (_e) {}
  };
  var _startLoad = function () {
    if (window.__DD_LAZY_PANELS_LOADED__) { _flush(); return; }
    if (window.__DD_LAZY_PANELS_LOADING__) return;
    window.__DD_LAZY_PANELS_LOADING__ = true;
    var s = document.createElement('script');
    s.src = 'dd_rpg/dd_lazy_panels.bundle.js?v=m6r456';
    s.async = true;
    s.onload = function () {
      window.__DD_LAZY_PANELS_LOADED__ = true;
      _hydrateActive();
      _flush();
    };
    (document.body || document.head || document.documentElement).appendChild(s);
  };
  window.__ddEnsureLazyPanels = function (cb) {
    if (window.__DD_LAZY_PANELS_LOADED__) {
      if (typeof cb === 'function') { try { cb(); } catch (_e) {} }
      return;
    }
    if (typeof cb === 'function') _cbs.push(cb);
    _startLoad();
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(_startLoad, { timeout: 100 });
  } else {
    setTimeout(_startLoad, 20);
  }
})();
