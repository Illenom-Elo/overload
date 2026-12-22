/* M5_R47 + M6_B06_R169: In-Combat Turn-Order Preview Strip & Status Stack Clarity Helper (ZH/EN Parity) */
(function (global) {
  'use strict';

  function isEnLocale(opts) {
    if (opts && typeof opts.forceEn === 'boolean') return opts.forceEn;
    try {
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && global.DDI18n && typeof global.DDI18n.getLang === 'function') return /^en/i.test(String(global.DDI18n.getLang() || ''));
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (global && typeof global.__DD_LANG === 'string' && global.__DD_LANG) return /^en/i.test(global.__DD_LANG);
      if (global && global.DDLang && typeof global.DDLang.getLang === 'function') {
        var lg = global.DDLang.getLang();
        if (lg) return /^en/i.test(String(lg));
      }
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) {
        return /^en/i.test(document.documentElement.lang);
      }
      if (typeof localStorage !== 'undefined') {
        var saved = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang') || localStorage.getItem('overload_dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  const STATUS_META = {
    burn:    { icon: '🔥', nameZh: '灼烧', nameEn: 'Burn',    descZh: '回合初受到火焰持续伤害',   descEn: 'Takes Fire DoT at turn start' },
    bleed:   { icon: '🩸', nameZh: '流血', nameEn: 'Bleed',   descZh: '回合初受到流血持续伤害',   descEn: 'Takes Bleed DoT at turn start' },
    blight:  { icon: '☠️', nameZh: '枯萎', nameEn: 'Blight',  descZh: '回合初受到毒素持续伤害',   descEn: 'Takes Blight DoT at turn start' },
    stun:    { icon: '💫', nameZh: '眩晕', nameEn: 'Stun',    descZh: '跳过下一次行动',           descEn: 'Skips next action' },
    guard:   { icon: '🛡️', nameZh: '援护', nameEn: 'Guard',   descZh: '替友方承担攻击并减伤',     descEn: 'Intercepts ally hits with DMG reduction' },
    riposte: { icon: '⚔️', nameZh: '反击', nameEn: 'Riposte', descZh: '受击时立即反打一次',       descEn: 'Counterattacks immediately when hit' },
    mark:    { icon: '🎯', nameZh: '标记', nameEn: 'Mark',    descZh: '成为集火目标并承受额外伤害', descEn: 'Focused target taking bonus DMG' },
    slow:    { icon: '❄️', nameZh: '减速', nameEn: 'Slow',    descZh: '速度降低，行动次序延后',   descEn: 'Lower SPD, delayed turn order' },
    vuln:    { icon: '💔', nameZh: '易伤', nameEn: 'Vuln',    descZh: '受到的伤害提高',           descEn: 'Takes increased incoming DMG' },
  };

  function formatStatusBadgeDetail(statusObj, opts) {
    if (!statusObj || typeof statusObj !== 'object') return '';
    const en = isEnLocale(opts);
    const key = String(statusObj.type || statusObj.id || '').toLowerCase();
    const meta = STATUS_META[key] || {
      icon: '✨',
      nameZh: statusObj.nameZh || key || '状态',
      nameEn: statusObj.nameEn || key || 'Status',
      descZh: '持续生效中',
      descEn: 'Active effect',
    };
    const stacks = Number(statusObj.stacks || statusObj.val || 0);
    const turns = Number(statusObj.turns || statusObj.dur || 0);
    const label = en ? (meta.nameEn || meta.nameZh) : meta.nameZh;
    const parts = [meta.icon + ' ' + label];
    if (stacks > 0) parts.push('×' + stacks);
    const notes = [];
    if (turns > 0) notes.push(en ? (turns + 'T') : (turns + '回合'));
    if (Number(statusObj.dmg) > 0) notes.push(en ? (statusObj.dmg + ' DMG/T') : ('每回合' + statusObj.dmg + '伤'));
    else if (en ? meta.descEn : meta.descZh) notes.push(en ? meta.descEn : meta.descZh);
    return parts.join('') + (notes.length ? (en ? ' (' + notes.join(' · ') + ')' : '（' + notes.join(' · ') + '）') : '');
  }

  function buildTurnOrderEntries(combat, limit, opts) {
    limit = limit || 6;
    if (!combat || combat.status !== 'ongoing' || !Array.isArray(combat.turnQueue)) return [];
    const en = isEnLocale(opts);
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
      const spd = (u.stats && Number.isFinite(u.stats.spd)) ? u.stats.spd : (Number.isFinite(u.spd) ? u.spd : 5);
      const dispName = en
        ? String(u.en_name || u.name_en || u.enName || u.zh_name || u.id || 'Unit')
        : String(u.zh_name || u.id || '单位');
      out.push({
        uid: u.uid,
        name: dispName,
        sprite: u.sprite || '',
        isHero: isHero,
        isCurrent: out.length === 0,
        spd: spd,
        hpPct: Math.max(0, Math.min(100, Math.round(((u.hp || 0) / Math.max(1, u.maxHp || 1)) * 100))),
      });
    }
    return out;
  }

  function renderTurnOrderStrip(combat, opts) {
    if (typeof document === 'undefined') return null;
    const host = document.getElementById('hudCenterCol');
    if (!host) return null;

    let strip = document.getElementById('ddTurnOrderStrip');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'ddTurnOrderStrip';
      strip.style.cssText = 'display:none;align-items:center;gap:5px;flex-wrap:nowrap;overflow-x:auto;padding:4px 6px;margin-bottom:4px;border-radius:8px;background:#2a232e;border:1.5px solid #59463e;font-size:11px;scrollbar-width:none;';
      host.insertBefore(strip, host.firstChild);
    }

    const en = isEnLocale(opts);
    const entries = buildTurnOrderEntries(combat, 4, opts);
    if (!entries.length) {
      strip.style.display = 'none';
      strip.innerHTML = '';
      return { visible: false, count: 0 };
    }

    strip.style.display = 'flex';
    strip.setAttribute('role', 'region');
    strip.setAttribute('aria-live', 'polite');
    strip.setAttribute('aria-label', en ? 'Upcoming combat turn order' : '战斗行动顺位预览');
    const spdLbl = en ? 'SPD ' : '速度 ';
    const pills = entries.map(function (e, idx) {
      const bg = e.isHero ? 'rgba(59,130,246,0.24)' : 'rgba(225,29,72,0.26)';
      const bd = e.isCurrent ? '#fde047' : (e.isHero ? 'rgba(96,165,250,0.55)' : 'rgba(251,113,133,0.55)');
      const tag = e.isCurrent ? '<svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" style="display:inline-block;vertical-align:-1px;margin-right:2px"><path d="M4 2.5L13.5 8 4 13.5V2.5z"/></svg>' : (idx + 1) + '.';
      const curAttr = e.isCurrent ? 'aria-current="step" ' : '';
      const avHtml = e.sprite
        ? '<img src="' + e.sprite.replace(/"/g, '&quot;') + '" alt="" style="width:18px;height:18px;border-radius:50%;object-fit:cover;flex-shrink:0;border:1px solid ' + bd + ';background:#160f0d;">'
        : '<span style="display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;font-size:9px;font-weight:900;background:#160f0d;color:' + (e.isHero ? '#93c5fd' : '#fda4af') + ';">' + (e.isHero ? 'H' : 'E') + '</span>';
      return (
        '<span class="dd-turn-chip' + (e.isCurrent ? ' is-current' : '') + '" ' + curAttr + 'title="' + e.name + ' · ' + spdLbl + e.spd + ' · HP ' + e.hpPct + '%" ' +
        'style="display:inline-flex;align-items:center;gap:3px;white-space:nowrap;flex-shrink:0;padding:2px 6px 2px 3px;border-radius:99px;background:' + bg + ';border:1.5px solid ' + bd + ';color:#f8fafc;font-weight:' + (e.isCurrent ? '900' : '700') + ';">' +
        avHtml + '<span style="font-size:10px;opacity:0.9;">' + tag + '</span><em style="font-style:normal;color:#fde68a;font-size:10.5px;font-weight:900;flex-shrink:0;">⚡' + e.spd + '</em></span>'
      );
    }).join('');
    strip.innerHTML = '<span style="color:#c4b5fd;font-weight:800;white-space:nowrap;margin-right:2px;">' + (en ? '⏱️ Order' : '⏱️ 顺位') + '</span>' + pills;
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
