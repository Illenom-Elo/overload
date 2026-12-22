/* ============================================================================
 * dd_mech_feedback_bridge.js — M4_R73 Combat Mechanism Audio & UI Toast Bridge
 * Connects all 5 independent mechanism families (140 Unique Gear, 15 Class Relics,
 * 42 Region Set 4p/6p, 28 Boss Telegraphs, 30 Hero Evo Branches) to:
 *   1) Distinct audio cue selection (via DDAudio.playSfx / DDEvents 'audio:play')
 *      with per-round per-mechId anti-spam throttling.
 *   2) Visible UI Combat Toast payloads (DDEvents 'ui:mech_toast' + state.mechToasts)
 *      rendering real mechanism name, category badge, and Chinese trigger hook.
 * Zero silent black-box procs; zero audio clipping.
 * ============================================================================ */
(function (global) {
  'use strict';

  function isEnLocale(opts) {
    if (opts && typeof opts.forceEn === 'boolean') return opts.forceEn;
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && global.DDLang && typeof global.DDLang.getLang === 'function') {
        const lg = global.DDLang.getLang();
        if (lg) return /^en/i.test(String(lg));
      }
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.__DD_LANG === 'string' && global.__DD_LANG) return /^en/i.test(global.__DD_LANG);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined') {
        if (document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
        const langBtn = document.getElementById('btnLangHamlet') || document.getElementById('btnLangStage');
        if (langBtn && /中文/.test(langBtn.textContent || '')) return true;
      }
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  const CATEGORY_META = {
    gear:           { label: '独有装备', labelEn: 'Unique Gear',   color: '#f5b942', defaultCue: 'crit', gain: 0.72 },
    relic:          { label: '职业圣契', labelEn: 'Class Relic',   color: '#c084fc', defaultCue: 'virtue_chime', gain: 0.80 },
    set4:           { label: '4件套装',  labelEn: '4pc Set',       color: '#38bdf8', defaultCue: 'hit', gain: 0.70 },
    set6:           { label: '6件基石',  labelEn: '6pc Keystone',  color: '#fb7185', defaultCue: 'reaction', gain: 0.86 },
    boss_telegraph: { label: 'Boss预告', labelEn: 'Boss Telegraph', color: '#ef4444', defaultCue: 'telegraph_warn', gain: 0.92 },
    evo_branch:     { label: '分支进化', labelEn: 'Evo Branch',    color: '#34d399', defaultCue: 'stage2_awaken', gain: 0.84 },
  };

  const HOOK_EN_MAP = {
    on_hit: 'On Hit',
    on_hurt: 'On Hurt',
    on_kill: 'On Kill',
    on_reaction: 'Reaction',
    on_turn_start: 'Turn Start',
    on_attack_pre: 'Pre-Attack',
  };

  const HOOK_CUE_MAP = {
    on_hit: 'hit',
    on_hurt: 'shield_block',
    on_kill: 'crit',
    on_reaction: 'reaction',
    on_turn_start: 'stance_shift',
    on_attack_pre: 'resonance_burst',
  };

  function resolveCue(category, hook) {
    const cat = CATEGORY_META[category] || CATEGORY_META.gear;
    if (category === 'boss_telegraph') return { cueKey: 'telegraph_warn', gainScale: cat.gain };
    if (category === 'evo_branch') return { cueKey: HOOK_CUE_MAP[hook] || cat.defaultCue, gainScale: cat.gain };
    if (category === 'set6') return { cueKey: 'reaction', gainScale: cat.gain };
    return { cueKey: HOOK_CUE_MAP[hook] || cat.defaultCue, gainScale: cat.gain };
  }

  function renderMechToastHtml(payload, opts) {
    if (!payload) return '';
    const en = isEnLocale(opts || payload);
    const esc = (s) => String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const catTxt = en ? (payload.categoryEn || payload.categoryZh) : payload.categoryZh;
    const hookTxt = en ? (payload.hookEn || payload.hookZh) : payload.hookZh;
    return (
      '<div class="dd-mech-toast dd-mech-toast-' + esc(payload.category) + '" data-mech-id="' + esc(payload.mechId) + '" style="border-left:3px solid ' + esc(payload.color) + ';">' +
        '<span class="dd-mech-toast-cat">' + esc(catTxt) + '</span> ' +
        '<strong class="dd-mech-toast-name">' + esc(payload.name) + '</strong>' +
        (hookTxt ? ' <span class="dd-mech-toast-hook">[' + esc(hookTxt) + ']</span>' : '') +
      '</div>'
    );
  }

  function emitMechTrigger(state, opts) {
    if (!opts || !opts.mechId) return { ok: false, reason: 'missing_mech_id' };
    const category = CATEGORY_META[opts.category] ? opts.category : 'gear';
    const cat = CATEGORY_META[category];
    const round = (state && typeof state.round === 'number') ? state.round : 0;

    // Anti-spam throttle: max 1 audio + toast per (round, mechId)
    if (state) {
      if (!state._mechFeedbackSeen || state._mechFeedbackRound !== round) {
        state._mechFeedbackSeen = Object.create(null);
        state._mechFeedbackRound = round;
      }
      if (state._mechFeedbackSeen[opts.mechId]) {
        return { ok: true, throttled: true, mechId: opts.mechId };
      }
      state._mechFeedbackSeen[opts.mechId] = true;
    }

    const bridge = global && global.DDMechUiBridge;
    const hookZh = opts.hookZh || (bridge && bridge.HOOK_ZH && bridge.HOOK_ZH[opts.hook]) || '';
    const audio = resolveCue(category, opts.hook);

    const hookEn = opts.hookEn || (bridge && bridge.HOOK_EN && bridge.HOOK_EN[opts.hook]) || HOOK_EN_MAP[opts.hook] || '';
    const payload = {
      mechId: String(opts.mechId),
      category,
      categoryZh: cat.label,
      categoryEn: cat.labelEn || cat.label,
      color: cat.color,
      name: String((isEnLocale(opts) && opts.nameEn) ? opts.nameEn : (opts.name || opts.mechId)),
      hook: opts.hook || '',
      hookZh,
      hookEn,
      sfxCue: audio.cueKey,
      gainScale: audio.gainScale,
      round,
      actorUid: opts.actorUid || '',
    };
    payload.html = renderMechToastHtml(payload, opts);

    if (state) {
      if (!Array.isArray(state.mechToasts)) state.mechToasts = [];
      state.mechToasts.push(payload);
      if (state.mechToasts.length > 24) state.mechToasts.shift();
    }

    if (global && global.DDAudio && typeof global.DDAudio.playSfx === 'function') {
      try { const k = typeof global.DDAudio.resolveSfxKey === 'function' ? global.DDAudio.resolveSfxKey(audio.cueKey) : audio.cueKey; global.DDAudio.playSfx(k, { gainScale: audio.gainScale }); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    } else if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      try { global.DDEvents.emit('audio:play', { cueKey: audio.cueKey, gainScale: audio.gainScale }); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    }

    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      try { global.DDEvents.emit('ui:mech_toast', payload); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    }

    return { ok: true, throttled: false, payload };
  }

  const api = {
    CATEGORY_META,
    HOOK_CUE_MAP,
    resolveCue,
    renderMechToastHtml,
    emitMechTrigger,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDMechFeedbackBridge = api;
})(typeof window !== 'undefined' ? window : globalThis);
