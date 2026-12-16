/* M5_R47: In-Combat Turn-Order Preview Strip & Status Stack Clarity Helper */
(function (global) {
  'use strict';

  const STATUS_META = {
    burn: { icon: '🔥', nameZh: '灼烧', descZh: '回合初受到火焰持续伤害' },
    bleed: { icon: '🩸', nameZh: '流血', descZh: '回合初受到流血持续伤害' },
    blight: { icon: '☠️', nameZh: '枯萎', descZh: '回合初受到毒素持续伤害' },
    stun: { icon: '💫', nameZh: '眩晕', descZh: '跳过下一次行动' },
    guard: { icon: '🛡️', nameZh: '援护', descZh: '替友方承担攻击并减伤' },
    riposte: { icon: '⚔️', nameZh: '反击', descZh: '受击时立即反打一次' },
    mark: { icon: '🎯', nameZh: '标记', descZh: '成为集火目标并承受额外伤害' },
    slow: { icon: '❄️', nameZh: '减速', descZh: '速度降低，行动次序延后' },
    vuln: { icon: '💔', nameZh: '易伤', descZh: '受到的伤害提高' },
  };

  function formatStatusBadgeDetail(statusObj) {
    if (!statusObj || typeof statusObj !== 'object') return '';
    const key = String(statusObj.type || statusObj.id || '').toLowerCase();
    const meta = STATUS_META[key] || { icon: '✨', nameZh: statusObj.nameZh || key || '状态', descZh: '持续生效中' };
    const stacks = Number(statusObj.stacks || statusObj.val || 0);
    const turns = Number(statusObj.turns || statusObj.dur || 0);
    const parts = [meta.icon + ' ' + meta.nameZh];
    if (stacks > 0) parts.push('×' + stacks);
    const notes = [];
    if (turns > 0) notes.push(turns + '回合');
    if (Number(statusObj.dmg) > 0) notes.push('每回合' + statusObj.dmg + '伤');
    else if (meta.descZh) notes.push(meta.descZh);
    return parts.join('') + (notes.length ? '（' + notes.join(' · ') + '）' : '');
  }

  function buildTurnOrderEntries(combat, limit) {
    limit = limit || 6;
    if (!combat || combat.status !== 'ongoing' || !Array.isArray(combat.turnQueue)) return [];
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
      const _en = (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en') || (typeof localStorage !== 'undefined' && localStorage.getItem('overload_dd_lang') === 'en');
      const spd = (u.stats && Number.isFinite(u.stats.spd)) ? u.stats.spd : (Number.isFinite(u.spd) ? u.spd : 5);
      out.push({
        uid: u.uid,
        name: _en ? String(u.en_name || u.zh_name || u.id || 'Unit') : String(u.zh_name || u.id || '单位'),
        isHero: isHero,
        isCurrent: out.length === 0,
        spd: spd,
        hpPct: Math.max(0, Math.min(100, Math.round(((u.hp || 0) / Math.max(1, u.maxHp || 1)) * 100))),
      });
    }
    return out;
  }

  function renderTurnOrderStrip(combat) {
    if (typeof document === 'undefined') return null;
    const host = document.getElementById('hudCenterCol');
    if (!host) return null;

    let strip = document.getElementById('ddTurnOrderStrip');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'ddTurnOrderStrip';
      strip.style.cssText = 'display:none;align-items:center;gap:4px;flex-wrap:nowrap;overflow-x:auto;padding:4px 6px;margin-bottom:4px;border-radius:8px;background:rgba(15,10,32,0.88);border:1px solid rgba(168,85,247,0.34);font-size:11px;scrollbar-width:none;';
      host.insertBefore(strip, host.firstChild);
    }

    const entries = buildTurnOrderEntries(combat, 6);
    if (!entries.length) {
      strip.style.display = 'none';
      strip.innerHTML = '';
      return { visible: false, count: 0 };
    }

    const _en = (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en') || (typeof localStorage !== 'undefined' && localStorage.getItem('overload_dd_lang') === 'en');
    strip.style.display = 'flex';
    const pills = entries.map(function (e, idx) {
      const bg = e.isHero ? 'rgba(59,130,246,0.24)' : 'rgba(225,29,72,0.26)';
      const bd = e.isCurrent ? '#fde047' : (e.isHero ? 'rgba(96,165,250,0.55)' : 'rgba(251,113,133,0.55)');
      const tag = e.isCurrent ? '▶ ' : (idx + 1) + '.';
      return (
        '<span title="' + e.name + (_en ? ' · SPD ' : ' · 速度 ') + e.spd + ' · HP ' + e.hpPct + '%" ' +
        'style="display:inline-flex;align-items:center;gap:3px;white-space:nowrap;padding:2px 6px;border-radius:99px;background:' + bg + ';border:1.5px solid ' + bd + ';color:#f8fafc;font-weight:' + (e.isCurrent ? '900' : '700') + ';">' +
        tag + e.name + ' <em style="font-style:normal;color:#fde68a;font-size:10px;">⚡' + e.spd + '</em></span>'
      );
    }).join('');
    strip.innerHTML = '<span style="color:#c4b5fd;font-weight:800;white-space:nowrap;margin-right:2px;">' + (_en ? '⏱️ Order' : '⏱️ 顺位') + '</span>' + pills;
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
