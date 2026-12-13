/* Overload Survivor Mode — M3 Copy Clarity & Upgrade Card Readability Guard
 * Ensures compact-mode upgrade cards stay scannable (no text clipping/overflow) while keeping full formulas 1 click away.
 */
(function () {
  if (typeof window === 'undefined' || window.__SV_COPY_GUARD_INIT__) return;
  window.__SV_COPY_GUARD_INIT__ = true;

  function injectCopyStyles() {
    if (document.getElementById('svCopyGuardStyle')) return;
    const style = document.createElement('style');
    style.id = 'svCopyGuardStyle';
    style.textContent =
      'body.ui-compact .choice-card .c-desc,body.ui-compact .weapon-card .w-desc{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;line-height:1.42;word-break:break-word;}' +
      '.choice-card,.weapon-card{overflow-wrap:anywhere;}';
    document.head.appendChild(style);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectCopyStyles);
  } else {
    injectCopyStyles();
  }

  window.SurvivorModules = window.SurvivorModules || {};
  window.SurvivorModules.copyGuard = { ready: true };
})();
