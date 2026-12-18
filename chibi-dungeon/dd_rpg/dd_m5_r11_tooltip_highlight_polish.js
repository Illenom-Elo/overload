/* ============================================================================
 * M5_R11 — Storefront Polish: Tooltip Copy Condensation, Semantic Keyword
 * Highlighting (140+ Gear / 15 Relics / 36 Sets / 400 Mobs), Touch Hit-Targets
 * & First-3-Minute Combat Readability
 * Pure frontend, zero drift (0.00px), mobile 375-430px safe.
 * ============================================================================ */
(function (global) {
  'use strict';

  const STYLE_ID = 'dd-m5-r11-storefront-polish-style';

  const KW_PRIM = /(潮墙格?|熔岩格?|熔壳格?|日冕格?|血池格?|超导地表|超导格?|音域格?|迷雾格?|碎瓷尖刺格?|碎瓷格?|捕兽夹|泥沼格?|香雾格?|剑域格?|蜂巢格?|滞空态?|夜幕态?|昼阳态?|潜行|引信|延迟雷|定时咒|定时印|血链|护链|星索链|导电链|和声链|窃魂链|掩护链|转嫁链|牵丝链|契约链|同步链|护卫|反击|斩杀|打断|\b(?:Tide Wall|Magma Tile|Blood Pool|Quicksand|Mist Veil|Mist Shroud|Obsidian Altar|Frost Aegis|Solar Flare|Eclipse|Airborne|Stealth|Riposte|Guard|Execute|Interrupt|Tile Zone|Delayed Bomb|Soul Scale|Tether|Link)\b)/gi;
  const KW_CTRL = /(流血|剧毒|灼烧|冻结|寒霜|感电|麻痹|眩晕|定身|致盲|沉默|破甲|护盾|压力|火把|死门|虚弱|易伤|\b(?:Bleed|Blight|Burn|Freeze|Frost|Shock|Stun|Root|Blind|Silence|Mark|Armor|Shield|Stress|Torch|Death's Door|Weak|Vulnerable|True DMG|DMG)\b)/gi;
  const KW_PRIM_EN = /\b(Zone|Tile|Trap|Tether|Chain|Fuse|Bomb|Guard|Counter|Execute|Interrupt|Airborne|Stealth|Stance|Keystone)\b/gi;
  const KW_CTRL_EN = /\b(Bleed|Poison|Burn|Freeze|Frost|Shock|Stun|Root|Blind|Silence|Armor|Shield|Stress|Torch|Death's Door|Vulnerable|Weak)\b/gi;
  const KW_NUM = /([+\-≥≤]?\d+(?:\.\d+)?(?:%|回合|层|格|点|T|次)?)/g;

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function condenseCopyText(raw, maxLen) {
    if (!raw) return '';
    let s = String(raw).trim()
      .replace(/^【(?:二阶觉醒|特效|专属|机制|被动)】\s*/g, '')
      .replace(/在战斗中|每当你|触发时将会|并且额外|同时同步/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    const limit = Number(maxLen) > 0 ? Number(maxLen) : 0;
    if (limit > 0 && s.length > limit) {
      s = s.slice(0, limit - 1).replace(/[，、。·\s]+$/, '') + '…';
    }
    return s;
  }

  function highlightKeywordsHtml(rawText, opts) {
    const o = opts || {};
    const text = condenseCopyText(rawText, o.maxLen || 0);
    if (!text) return '';
    // Escape first, then apply non-overlapping token spans via placeholder protection
    let safe = escHtml(text);
    const tokens = [];
    const toAlpha = (n) => {
      let out = '';
      let v = n;
      do { out = String.fromCharCode(65 + (v % 26)) + out; v = Math.floor(v / 26) - 1; } while (v >= 0);
      return out;
    };
    const fromAlpha = (str) => {
      let v = 0;
      for (let i = 0; i < str.length; i++) v = v * 26 + (str.charCodeAt(i) - 64);
      return v - 1;
    };
    const stash = (cls, match) => {
      const key = toAlpha(tokens.length);
      tokens.push('<span class="dd-kw ' + cls + '">' + match + '</span>');
      return '\u0001K' + key + '\u0002';
    };
    safe = safe.replace(KW_PRIM, (m) => stash('dd-kw-prim', m));
    safe = safe.replace(KW_PRIM_EN, (m) => stash('dd-kw-prim', m));
    safe = safe.replace(KW_CTRL, (m) => stash('dd-kw-ctrl', m));
    safe = safe.replace(KW_CTRL_EN, (m) => stash('dd-kw-ctrl', m));
    safe = safe.replace(KW_NUM, (m) => stash('dd-kw-num', m));
    return safe.replace(/\u0001K([A-Z]+)\u0002/g, (_, k) => tokens[fromAlpha(k)] || '');
  }

  function formatConciseTooltipHtml(rawText, opts) {
    const html = highlightKeywordsHtml(rawText, opts);
    if (!html) return '';
    return '<span class="dd-m5-r11-tt-line">' + html + '</span>';
  }

  function renderConciseSetSummaryHtml(setObj) {
    if (!setObj) return '';
    const desc = String(setObj.desc || '');
    const segs = desc.split(/\s*·\s*/).filter(Boolean);
    const rows = segs.slice(0, 4).map((seg) => {
      const m = seg.match(/^([^:：]+)[:：]\s*(.+)$/);
      if (m) {
        return '<div class="dd-set-row"><b class="dd-set-tag">' + escHtml(m[1]) + '</b><span>' + highlightKeywordsHtml(m[2], { maxLen: 28 }) + '</span></div>';
      }
      return '<div class="dd-set-row"><span>' + highlightKeywordsHtml(seg, { maxLen: 30 }) + '</span></div>';
    });
    return '<div class="dd-m5-r11-set-card" data-set-id="' + escHtml(setObj.id || '') + '">' + rows.join('') + '</div>';
  }

  function renderConciseRelicSummaryHtml(relicObj) {
    if (!relicObj) return '';
    const body = highlightKeywordsHtml(relicObj.desc || relicObj.tradeoffZh || '', { maxLen: 36 });
    const trade = relicObj.tradeoffZh ? '<div class="dd-relic-trade">⚠ ' + highlightKeywordsHtml(relicObj.tradeoffZh, { maxLen: 24 }) + '</div>' : '';
    return '<div class="dd-m5-r11-relic-card" data-relic-hero="' + escHtml(relicObj.heroId || '') + '">' +
      '<div class="dd-relic-main">' + body + '</div>' + trade +
    '</div>';
  }

  function buildStorefrontPolishCss() {
    return [
      '/* === M5_R11: Keyword Highlight Hierarchy, Touch Hit-Targets & First-3-Min Readability === */',
      '.dd-kw{font-weight:700;padding:0 2px;border-radius:3px;}',
      '.dd-kw-prim{color:#7dd3fc;background:rgba(56,189,248,0.14);}',
      '.dd-kw-ctrl{color:#fda4af;background:rgba(244,63,94,0.14);}',
      '.dd-kw-num{color:#fde047;}',
      '.dd-m5-r11-set-card,.dd-m5-r11-relic-card{display:flex;flex-direction:column;gap:3px;margin-top:4px;font-size:11px;line-height:1.35;}',
      '.dd-set-row{display:flex;align-items:baseline;gap:5px;}',
      '.dd-set-tag{flex:0 0 auto;font-size:10px;padding:1px 5px;border-radius:4px;background:rgba(212,175,55,0.18);color:#fde68a;border:1px solid rgba(212,175,55,0.35);}',
      '.dd-relic-trade{font-size:10.5px;color:#fca5a5;}',
      '.skill-btn,.combat-skill-btn,.q-btn,.dd-action-btn{min-height:38px;letter-spacing:0.01em;}',
      '.combat-log-entry,.dd-coach-card{line-height:1.45;letter-spacing:0.01em;}',
      '@media (max-width:480px){',
      '  .skill-btn,.combat-skill-btn,.q-btn,.dd-action-btn{min-height:44px;min-width:44px;padding:6px 10px;}',
      '  .dd-m5-r11-set-card,.dd-m5-r11-relic-card{font-size:10.5px;gap:2px;}',
      '}'
    ].join('\n');
  }

  function injectStorefrontPolishStyles(doc) {
    const d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d || !d.head || d.getElementById(STYLE_ID)) return false;
    const style = d.createElement('style');
    style.id = STYLE_ID;
    style.textContent = buildStorefrontPolishCss();
    d.head.appendChild(style);
    return true;
  }

  const api = {
    condenseCopyText,
    highlightKeywordsHtml,
    formatConciseTooltipHtml,
    renderConciseSetSummaryHtml,
    renderConciseRelicSummaryHtml,
    buildStorefrontPolishCss,
    injectStorefrontPolishStyles,
  };

  if (global) {
    global.DDM5TooltipHighlightPolish = api;
    injectStorefrontPolishStyles();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
