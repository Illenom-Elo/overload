(function (global) {
  'use strict';

  // M5_R01 (Post-M4_R92 Deep Polish Cycle):
  // Combat Hand-Feel & Tactical Readability Polish —
  // 1) Bounded micro-hitstop cadence tiers (<100ms, zero lock)
  // 2) Tiered floating damage/callout typography (pure GPU transform/opacity, zero backdrop-filter)
  // 3) Compact 1-line live Boss Counterplay Strip pulling directly from DDBossUniqueMechsP1/P2.

  const IMPACT_TIERS = {
    light:           { hitstopMs: 0,  fontSizePx: 14, color: '#f8fafc', scalePeak: 1.06, shakeClass: '' },
    dot:             { hitstopMs: 0,  fontSizePx: 13, color: '#a3e635', scalePeak: 1.04, shakeClass: '' },
    heavy:           { hitstopMs: 40, fontSizePx: 18, color: '#fdba74', scalePeak: 1.18, shakeClass: 'dd-shake-light' },
    crit:            { hitstopMs: 65, fontSizePx: 22, color: '#fde047', scalePeak: 1.32, shakeClass: 'dd-shake-heavy' },
    primitive_burst: { hitstopMs: 80, fontSizePx: 24, color: '#38bdf8', scalePeak: 1.38, shakeClass: 'dd-shake-heavy' },
    stage2_awaken:   { hitstopMs: 95, fontSizePx: 26, color: '#facc15', scalePeak: 1.46, shakeClass: 'dd-shake-crit' },
  };

  function classifyImpactTier(ctx) {
    const c = ctx || {};
    if (c.isStage2Awaken) return 'stage2_awaken';
    if (c.isPrimitiveBurst || c.isBombDetonate) return 'primitive_burst';
    if (c.isCrit) return 'crit';
    if (c.isDot) return 'dot';
    if ((c.dmg || 0) >= 24 || c.isHeavy) return 'heavy';
    return 'light';
  }

  function getImpactSpec(ctx) {
    const tier = typeof ctx === 'string' ? ctx : classifyImpactTier(ctx);
    const spec = IMPACT_TIERS[tier] || IMPACT_TIERS.light;
    return Object.assign({ tier }, spec);
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function lookupBossUniqueSpec(bossId) {
    if (!bossId || !global) return null;
    if (global.DDBossUniqueMechsP1 && typeof global.DDBossUniqueMechsP1.getBossUniqueMechP1 === 'function') {
      const m1 = global.DDBossUniqueMechsP1.getBossUniqueMechP1(bossId);
      if (m1) return m1;
    }
    if (global.DDBossUniqueMechsP2 && typeof global.DDBossUniqueMechsP2.getBossUniqueMechP2 === 'function') {
      const m2 = global.DDBossUniqueMechsP2.getBossUniqueMechP2(bossId);
      if (m2) return m2;
    }
    return null;
  }

  function renderBossCounterplayStripHtml(boss) {
    if (!boss || (!boss.id && !boss.bossId)) return '';
    const spec = lookupBossUniqueSpec(boss.id || boss.bossId);
    if (!spec || (!spec.telegraphZh && !spec.counterplayZh)) return '';
    const mechHtml = spec.telegraphZh
      ? '<div class="dd-m5-cp-mech">⚡ 机制：' + escHtml(spec.telegraphZh) + '</div>'
      : '';
    const tipHtml = spec.counterplayZh
      ? '<div class="dd-m5-cp-tip">💡 反制：' + escHtml(spec.counterplayZh) + '</div>'
      : '';
    return (
      '<div class="dd-m5-counterplay-strip" data-boss-counterplay="' + escHtml(spec.mechId) + '">' +
        '<div class="dd-m5-cp-head"><span class="dd-m5-cp-badge">' + escHtml(spec.icon || '⚠️') + ' ' + escHtml(spec.nameZh) + '</span></div>' +
        mechHtml +
        tipHtml +
      '</div>'
    );
  }

  const POLISH_CSS = [
    '@keyframes ddM5PopNum{0%{opacity:0;transform:translate3d(-50%,6px,0) scale(0.65)}24%{opacity:1;transform:translate3d(-50%,-10px,0) scale(var(--m5-peak,1.2))}100%{opacity:0;transform:translate3d(-50%,-34px,0) scale(0.95)}}',
    '.dd-m5-float-num{position:absolute;pointer-events:none;font-weight:900;text-shadow:0 2px 6px rgba(0,0,0,0.85);will-change:transform,opacity;animation:ddM5PopNum 680ms cubic-bezier(0.16,1,0.3,1) forwards;}',
    '.dd-m5-counterplay-strip{display:flex;flex-direction:column;gap:3px;padding:6px 10px;border-radius:8px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.45);font-size:11.5px;color:#fef3c7;line-height:1.38;margin-top:4px;}',
    '.dd-m5-cp-head{display:flex;align-items:center;gap:6px;}',
    '.dd-m5-cp-badge{font-weight:800;color:#fde047;white-space:nowrap;}',
    '.dd-m5-cp-mech{color:#fca5a5;word-break:break-word;}',
    '.dd-m5-cp-tip{color:#e2e8f0;word-break:break-word;}',
  ].join('\n');

  function injectPolishStyles(doc) {
    const d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d || !d.head || d.getElementById('dd-m5-combat-feel-style')) return false;
    const style = d.createElement('style');
    style.id = 'dd-m5-combat-feel-style';
    style.textContent = POLISH_CSS;
    d.head.appendChild(style);
    return true;
  }

  if (typeof document !== 'undefined') {
    injectPolishStyles(document);
  }

  const api = {
    IMPACT_TIERS,
    POLISH_CSS,
    classifyImpactTier,
    getImpactSpec,
    lookupBossUniqueSpec,
    renderBossCounterplayStripHtml,
    injectPolishStyles,
  };

  global.DDM5CombatFeelPolish = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
