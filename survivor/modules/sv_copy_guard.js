/* Overload Survivor Mode — M3 Copy Clarity & Upgrade Card Readability Guard
 * Ensures compact-mode upgrade cards stay scannable (no text clipping/overflow) while keeping full formulas 1 click away.
 */
(function () {
  // M719 [红队·减法]: Fold module dynamic <style> into shared #svSharedModuleCss
  function _svCss(css) {
    if (typeof window.__svInjectCss === 'function') { window.__svInjectCss(css); return; }
    let s = document.getElementById('svSharedModuleCss');
    if (!s) { s = document.createElement('style'); s.id = 'svSharedModuleCss'; (document.head || document.documentElement).appendChild(s); }
    s.textContent += '\n' + css;
  }
  if (typeof window === 'undefined' || window.__SV_COPY_GUARD_INIT__) return;
  window.__SV_COPY_GUARD_INIT__ = true;

  let _copyCssInjected = false;
  function injectCopyStyles() {
    if (_copyCssInjected) return;
    _copyCssInjected = true;
    _svCss(
      'body.ui-compact .choice-card .c-desc,body.ui-compact .weapon-card .w-desc{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;line-height:1.42;word-break:break-word;}' +
      '.choice-card,.weapon-card{overflow-wrap:anywhere;}');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectCopyStyles);
  } else {
    injectCopyStyles();
  }

  window.SurvivorModules = window.SurvivorModules || {};
  window.SurvivorModules.copyGuard = { ready: true };
})();
