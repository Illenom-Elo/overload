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
    boss_charge:     { hitstopMs: 55, fontSizePx: 20, color: '#fb7185', scalePeak: 1.28, shakeClass: 'dd-shake-light' },
    lethal_execute:  { hitstopMs: 85, fontSizePx: 25, color: '#fde047', scalePeak: 1.44, shakeClass: 'dd-shake-crit' },
  };

  function classifyImpactTier(ctx) {
    const c = ctx || {};
    if (c.isLethalExecute) return 'lethal_execute';
    if (c.isBossCharge) return 'boss_charge';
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
    if (!spec || (!spec.telegraphZh && !spec.counterplayZh && !spec.telegraphEn && !spec.counterplayEn)) return '';
    const en = isEnDoc();
    const title = en ? (spec.nameEn || spec.nameZh || '') : (spec.nameZh || spec.nameEn || '');
    const mechTxt = en ? (spec.telegraphEn || spec.telegraphZh || '') : (spec.telegraphZh || spec.telegraphEn || '');
    const tipTxt = en ? (spec.counterplayEn || spec.counterplayZh || '') : (spec.counterplayZh || spec.counterplayEn || '');
    const mechHtml = mechTxt
      ? '<div class="dd-m5-cp-mech">' + (en ? '⚡ Mech: ' : '⚡ 机制：') + escHtml(mechTxt) + '</div>'
      : '';
    const tipHtml = tipTxt
      ? '<div class="dd-m5-cp-tip">' + (en ? '💡 Counter: ' : '💡 反制：') + escHtml(tipTxt) + '</div>'
      : '';
    return (
      '<div class="dd-m5-counterplay-strip" data-boss-counterplay="' + escHtml(spec.mechId) + '">' +
        '<div class="dd-m5-cp-head"><span class="dd-m5-cp-badge">' + escHtml(spec.icon || '⚠️') + ' ' + escHtml(title) + '</span></div>' +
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
    '@keyframes ddM5ChargePulse{0%{opacity:0;transform:scale(0.92)}35%{opacity:1;transform:scale(1.03)}100%{opacity:0;transform:scale(1.08)}}',
    '@keyframes ddM5LethalFlash{0%{opacity:0;transform:scale(0.85)}25%{opacity:1;transform:scale(1.04)}100%{opacity:0;transform:scale(1.12)}}',
    '.dd-m5-charge-ring{position:absolute;inset:-4px;border-radius:12px;border:2.5px solid #fb7185;box-shadow:0 0 18px rgba(244,63,94,0.72);pointer-events:none;z-index:12;animation:ddM5ChargePulse 880ms ease-out forwards;}',
    '.dd-m5-lethal-flash{position:absolute;inset:-4px;border-radius:12px;background:radial-gradient(circle,rgba(253,224,71,0.36),rgba(244,63,94,0.22) 60%,transparent 80%);border:2px solid #fde047;pointer-events:none;z-index:12;animation:ddM5LethalFlash 520ms ease-out forwards;}',
    '.dd-m5-callout-pill{position:absolute;left:50%;top:6px;transform:translateX(-50%);padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:900;white-space:nowrap;pointer-events:none;z-index:14;text-shadow:0 1px 4px rgba(0,0,0,0.9);animation:ddM5PopNum 860ms cubic-bezier(0.16,1,0.3,1) forwards;}',
    '.dd-m5-callout-pill.is-charge{background:rgba(159,18,57,0.92);color:#ffe4e6;border:1px solid #fb7185;}',
    '.dd-m5-callout-pill.is-lethal{background:rgba(120,53,15,0.94);color:#fef08a;border:1px solid #fde047;}',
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

  function isEnDoc() {
    try {
      if (global && global.G && global.G.lang) return global.G.lang === 'en';
      if (typeof document !== 'undefined') {
        if (document.documentElement && /^en/i.test(document.documentElement.lang || '')) return true;
        var lb = document.getElementById('btnLangHamlet');
        if (lb && /中文|ZH/i.test(lb.textContent || '')) return true;
      }
      if (global && global.localStorage) {
        if (global.localStorage.getItem('dd_lang') === 'en') return true;
        var raw = global.localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw && /"lang"\s*:\s*"en"/.test(raw)) return true;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function spawnCombatMomentFeedback(kind, payload) {
    if (typeof document === 'undefined') return false;
    injectPolishStyles(document);
    const uid = payload && payload.u && payload.u.uid;
    let host = uid ? document.querySelector('#enemyFormation .dd-unit[data-unit-uid="' + String(uid).replace(/"/g, '') + '"]') : null;
    if (!host) host = document.querySelector('#enemyFormation .dd-unit');
    if (!host) return false;
    const isCharge = kind === 'boss_charge';
    const fx = document.createElement('div');
    fx.className = isCharge ? 'dd-m5-charge-ring' : 'dd-m5-lethal-flash';
    host.appendChild(fx);
    const pill = document.createElement('div');
    pill.className = 'dd-m5-callout-pill ' + (isCharge ? 'is-charge' : 'is-lethal');
    const en = isEnDoc();
    pill.textContent = isCharge
      ? (en ? '⚠️ BOSS CHARGE!' : '⚠️ 高危蓄力!')
      : (en ? '⚡ EXECUTED!' : '⚡ 斩杀!');
    host.appendChild(pill);
    setTimeout(function () {
      try { fx.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      try { pill.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }, isCharge ? 920 : 600);
    return true;
  }

  function bindCombatMomentBus() {
    if (!global.DDEvents || typeof global.DDEvents.on !== 'function' || global.__DD_M5_R133_MOMENT_BUS__) return;
    global.__DD_M5_R133_MOMENT_BUS__ = true;
    global.DDEvents.on('combat:boss_charge_warn', function (ev) { spawnCombatMomentFeedback('boss_charge', ev); });
    global.DDEvents.on('combat:lethal_kill', function (ev) { spawnCombatMomentFeedback('lethal_execute', ev); });
  }

  if (typeof document !== 'undefined') {
    injectPolishStyles(document);
  }
  bindCombatMomentBus();

  const api = {
    IMPACT_TIERS,
    POLISH_CSS,
    classifyImpactTier,
    getImpactSpec,
    lookupBossUniqueSpec,
    renderBossCounterplayStripHtml,
    injectPolishStyles,
    spawnCombatMomentFeedback,
  };

  global.DDM5CombatFeelPolish = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
