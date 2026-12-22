/* M5_R76: Real-Time Skill Tactical Preview Bar + Post-Defeat Build Diagnostic Advisor (Standalone Additive Module) */
(function (global) {
  'use strict';
  if (global.__DD_COMBAT_TACTICAL_PREVIEW_V1__) return;
  global.__DD_COMBAT_TACTICAL_PREVIEW_V1__ = true;

  var ELEM_ZH = {
    fire: '灼烧',
    ice: '冰霜',
    frost: '冰霜',
    lightning: '感电',
    shock: '感电',
    bleed: '流血',
    poison: '剧毒',
    blight: '瘟疫',
    dark: '暗蚀',
    holy: '圣焰',
    arcane: '奥术'
  };

  var REACTION_HINTS = {
    'fire+ice': '融化爆发',
    'ice+fire': '融化爆发',
    'fire+frost': '融化爆发',
    'frost+fire': '融化爆发',
    'fire+lightning': '超载震荡',
    'lightning+fire': '超载震荡',
    'ice+lightning': '超导破甲',
    'lightning+ice': '超导破甲',
    'frost+lightning': '超导破甲',
    'bleed+poison': '蚀血剧毒',
    'poison+bleed': '蚀血剧毒',
    'bleed+blight': '蚀血瘟疫',
    'blight+bleed': '蚀血瘟疫',
    'dark+holy': '极光湮灭',
    'holy+dark': '极光湮灭'
  };
  var REACTION_HINTS_EN = {
    'fire+ice': 'Melt Burst',
    'ice+fire': 'Melt Burst',
    'fire+frost': 'Melt Burst',
    'frost+fire': 'Melt Burst',
    'fire+lightning': 'Overload Shock',
    'lightning+fire': 'Overload Shock',
    'ice+lightning': 'Superconduct Shred',
    'lightning+ice': 'Superconduct Shred',
    'frost+lightning': 'Superconduct Shred',
    'bleed+poison': 'Toxic Hemorrhage',
    'poison+bleed': 'Toxic Hemorrhage',
    'bleed+blight': 'Blight Hemorrhage',
    'blight+bleed': 'Blight Hemorrhage',
    'dark+holy': 'Aurora Annihilation',
    'holy+dark': 'Aurora Annihilation'
  };

  function isEn() {
    try {
      if (typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global.DDI18n && typeof global.DDI18n.getLang === 'function') return /^en/i.test(String(global.DDI18n.getLang() || ''));
      if (global.G && global.G.lang) return String(global.G.lang).toLowerCase().indexOf('en') === 0;
      if (global.DD_LANG === 'en' || global.__DD_LANG === 'en') return true;
      if (typeof document !== 'undefined') {
        var langBtn = document.getElementById('btnLangHamlet') || document.getElementById('btnLangStage');
        if (langBtn && /中文/.test(langBtn.textContent || '')) return true;
        if (document.documentElement && /^en/i.test(document.documentElement.lang || '')) return true;
      }
      if (global.localStorage && global.localStorage.getItem('dd_lang') === 'en') return true;
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function findSkillById(skillId) {
    if (!skillId) return null;
    var heroes = global.DD_HEROES || (global.DD_HERO_BY_ID ? Object.values(global.DD_HERO_BY_ID) : []);
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      if (!h || !Array.isArray(h.skills)) continue;
      for (var j = 0; j < h.skills.length; j++) {
        if (h.skills[j] && h.skills[j].id === skillId) return h.skills[j];
      }
    }
    return null;
  }

  function fmtRanks(ranks) {
    if (!Array.isArray(ranks) || !ranks.length) return 'R1-R4';
    return ranks.map(function (r) { return 'R' + r; }).join('/');
  }

  function collectStageEnemies() {
    var out = [];
    if (typeof document === 'undefined') return out;
    var nodes = document.querySelectorAll('#enemyFormation .dd-unit, .enemy-formation .dd-unit');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.classList.contains('is-dead') || el.classList.contains('dead')) continue;
      var hpText = (el.querySelector('.hp-txt, .unit-hp-txt, .hp-val') || {}).textContent || '';
      var m = /(\d+)\s*\/\s*(\d+)/.exec(hpText);
      var hp = m ? parseInt(m[1], 10) : 0;
      var maxHp = m ? parseInt(m[2], 10) : 0;
      var name = ((el.querySelector('.unit-name, .u-name') || {}).textContent || '').trim() || (isEn() ? ('Enemy #' + (i + 1)) : ('敌方#' + (i + 1)));
      var badgeTxt = (el.textContent || '');
      var elems = [];
      if (/灼|🔥|burn|fire/i.test(badgeTxt)) elems.push('fire');
      if (/冰|冻|❄️|frost|ice/i.test(badgeTxt)) elems.push('ice');
      if (/电|⚡|shock|lightning/i.test(badgeTxt)) elems.push('lightning');
      if (/血|🩸|bleed/i.test(badgeTxt)) elems.push('bleed');
      if (/毒|瘟|☠️|poison|blight/i.test(badgeTxt)) elems.push('poison');
      if (/暗|🌑|dark/i.test(badgeTxt)) elems.push('dark');
      if (/圣|✨|holy/i.test(badgeTxt)) elems.push('holy');
      out.push({
        uid: el.dataset ? el.dataset.unitUid : ('e' + i),
        rank: i + 1,
        name: name,
        hp: hp,
        maxHp: maxHp,
        elems: elems
      });
    }
    return out;
  }

  function analyzeSkill(skillObj, opts) {
    opts = opts || {};
    var en = (typeof opts.en === 'boolean') ? opts.en : (opts.lang === 'en' ? true : (opts.lang === 'zh' ? false : isEn()));
    if (!skillObj) return null;
    var cd = Math.max(0, Number(opts.cd || 0) || 0);
    var usable = opts.usable !== false;
    var isSup = skillObj.type === 'heal' || skillObj.type === 'buff' ||
      skillObj.targetScope === 'self' || skillObj.targetScope === 'ally' || skillObj.targetScope === 'all_allies';
    var badges = [];

    if (cd > 0) {
      badges.push({ kind: 'warn', text: en ? ('CD ' + cd + 'T') : ('⏳ 冷却中（余 ' + cd + ' 回合）') });
    } else if (!usable) {
      badges.push({
        kind: 'warn',
        text: en
          ? ('Need ' + fmtRanks(skillObj.fromRanks) + ' -> ' + fmtRanks(skillObj.targetRanks))
          : ('📍 需站位 ' + fmtRanks(skillObj.fromRanks) + ' · 目标 ' + fmtRanks(skillObj.targetRanks))
      });
    } else {
      badges.push({
        kind: 'ok',
        text: en
          ? (fmtRanks(skillObj.fromRanks) + ' -> ' + fmtRanks(skillObj.targetRanks))
          : ('🎯 站位 ' + fmtRanks(skillObj.fromRanks) + '→' + fmtRanks(skillObj.targetRanks))
      });
    }

    if (skillObj.dmgMax > 0) {
      var minD = Math.max(1, Math.round(Number(skillObj.dmgMin || 1)));
      var maxD = Math.max(minD, Math.round(Number(skillObj.dmgMax || minD)));
      badges.push({ kind: 'dmg', text: en ? ('Est ' + minD + '-' + maxD) : ('⚔️ 基准伤 ' + minD + '-' + maxD) });

      var enemies = Array.isArray(opts.enemies) ? opts.enemies : collectStageEnemies();
      var targetRanks = Array.isArray(skillObj.targetRanks) && skillObj.targetRanks.length ? skillObj.targetRanks : [1, 2, 3, 4];
      var guaranteedKill = null;
      var likelyKill = null;
      var reactionHit = null;
      for (var i = 0; i < enemies.length; i++) {
        var e = enemies[i];
        if (skillObj.targetScope !== 'all' && targetRanks.indexOf(e.rank) === -1) continue;
        if (e.hp > 0 && e.hp <= minD) {
          if (!guaranteedKill) guaranteedKill = e;
        } else if (e.hp > minD && e.hp <= maxD) {
          if (!likelyKill) likelyKill = e;
        }
        if (!reactionHit && skillObj.element && Array.isArray(e.elems)) {
          for (var k = 0; k < e.elems.length; k++) {
            var key = skillObj.element + '+' + e.elems[k];
            if (REACTION_HINTS[key]) {
              reactionHit = { name: en ? (REACTION_HINTS_EN[key] || REACTION_HINTS[key]) : REACTION_HINTS[key], target: e.name };
              break;
            }
          }
        }
      }
      if (guaranteedKill) {
        badges.push({
          kind: 'kill-guaranteed',
          text: en ? ('⚡ LETHAL: ' + guaranteedKill.name) : ('⚡ 必杀 ' + guaranteedKill.name + '（余' + guaranteedKill.hp + 'HP）')
        });
      } else if (likelyKill) {
        badges.push({
          kind: 'kill-likely',
          text: en ? ('🎯 LIKELY: ' + likelyKill.name) : ('🎯 高概率斩杀 ' + likelyKill.name + '（余' + likelyKill.hp + 'HP）')
        });
      }
      if (reactionHit) {
        badges.push({
          kind: 'rx',
          text: en ? ('✨ Reaction: ' + reactionHit.name) : ('✨ 反应预告：' + reactionHit.name)
        });
      } else if (skillObj.element && ELEM_ZH[skillObj.element]) {
        badges.push({
          kind: 'elem',
          text: en ? ('Elem: ' + skillObj.element) : ('🔹 附着：' + ELEM_ZH[skillObj.element])
        });
      }
    } else if (isSup) {
      badges.push({
        kind: 'sup',
        text: en ? '🛡️ Support / Recovery' : '🛡️ 续航/增益技能（可选己方目标）'
      });
    }

    return {
      skillId: skillObj.id,
      skillName: skillObj.name || skillObj.id,
      usable: usable && cd <= 0,
      badges: badges
    };
  }

  function diagnoseDefeat(saveSnap, opts) {
    opts = opts || {};
    var en = (typeof opts.en === 'boolean') ? opts.en : isEn();
    var tips = [];
    var snap = saveSnap;
    if (!snap && typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
      try { snap = global.__DD_GET_SAVE_SNAPSHOT__(); } catch (_) { snap = null; }
    }
    var party = [];
    var _pids = (snap && Array.isArray(snap.partyUids)) ? snap.partyUids : ((snap && Array.isArray(snap.party)) ? snap.party : null);
    if (snap && _pids && Array.isArray(snap.roster)) {
      for (var i = 0; i < _pids.length; i++) {
        var pid = _pids[i];
        var found = snap.roster.find(function (h) { return h && (h.uid === pid || h.id === pid); });
        if (found) party.push(found);
      }
    } else if (snap && Array.isArray(snap.heroes)) {
      party = snap.heroes;
    }

    var totalSlots = 0;
    var highStress = 0;
    var avgLv = 0;
    var hasEvo = 0;
    for (var j = 0; j < party.length; j++) {
      var h = party[j];
      var eq = h && h.equipment;
      if (eq && typeof eq === 'object') {
        totalSlots += Object.keys(eq).filter(function (k) { return !!eq[k]; }).length;
      }
      if ((Number(h && h.stress) || 0) >= 60) highStress++;
      avgLv += Math.max(1, Number(h && h.level) || 1);
      if (h && (h.evoBranch || (h.evoBranches && Object.keys(h.evoBranches).length > 0))) hasEvo++;
    }
    var cnt = Math.max(1, party.length);
    var avgSlots = totalSlots / cnt;
    avgLv = avgLv / cnt;

    if (party.length > 0 && avgSlots < 4) {
      tips.push(en
        ? ('⚒️ Low Gear Coverage (' + avgSlots.toFixed(1) + '/8 slots): Visit Blacksmith to forge & enhance before re-entering.')
        : ('⚒️ 装备槽位偏少（队均 ' + avgSlots.toFixed(1) + '/8 槽）：建议先去铁匠铺锻造并强化至 +2 以上再出征。'));
    }
    if (highStress >= 1) {
      tips.push(en
        ? ('🕯️ Stress Overload (' + highStress + ' heroes >=60): Rest at Tavern/Abbey or bring a stress-healer & extra torches.')
        : ('🕯️ 压力偏危（' + highStress + ' 名英雄压力≥60）：建议酒馆/修道院减压，并携带减压技能与足量火把。'));
    }
    if (party.length > 0 && hasEvo === 0 && avgLv >= 2) {
      tips.push(en
        ? '✨ Unspent Evolution: Open Sanctuary to unlock Stage-1/Stage-2 skill evolutions for stronger sustain & control.'
        : '✨ 尚未激活技能进化：可在圣殿为小队解锁一阶/二阶进化，解锁格位/连携/变招机制。');
    }
    if (tips.length === 0) {
      tips.push(en
        ? '🛡️ Tactical Tip: Prioritize backline stress casters first and use Move/Guard to protect low-HP frontline.'
        : '🛡️ 战术建议：优先集火后排施压怪，前排生命≤50%时换位/套盾并利用元素反应打断 Boss 蓄力。');
    }
    return tips.slice(0, 2);
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R76TacticalStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddM5R76TacticalStyle';
    st.textContent = [
      '.dd-tactical-preview-bar{display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:4px 8px;margin:0 0 4px;border-radius:8px;background:rgba(16,12,32,0.86);border:1px solid rgba(165,243,252,0.28);font-size:11px;line-height:1.25;color:#e8e3ff;box-sizing:border-box;max-width:100%;overflow:hidden;}',
      '.dd-tactical-preview-bar.is-empty{display:none;}',
      '.dd-tp-pill{display:inline-flex;align-items:center;padding:2px 6px;border-radius:6px;font-weight:700;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;}',
      '.dd-tp-pill.is-ok{background:rgba(56,189,248,0.16);color:#bae6fd;border:1px solid rgba(56,189,248,0.35);}',
      '.dd-tp-pill.is-dmg{background:rgba(251,191,36,0.16);color:#fde68a;border:1px solid rgba(251,191,36,0.35);}',
      '.dd-tp-pill.is-kill{background:rgba(244,63,94,0.22);color:#fda4af;border:1px solid rgba(244,63,94,0.55);}',
      '.dd-tp-pill.is-rx{background:rgba(168,85,247,0.24);color:#e9d5ff;border:1px solid rgba(192,132,252,0.55);}',
      '.dd-tp-pill.is-elem{background:rgba(99,102,241,0.18);color:#c7d2fe;border:1px solid rgba(129,140,248,0.35);}',
      '.dd-tp-pill.is-sup{background:rgba(52,211,153,0.16);color:#a7f3d0;border:1px solid rgba(52,211,153,0.35);}',
      '.dd-tp-pill.is-warn{background:rgba(248,113,113,0.18);color:#fecaca;border:1px solid rgba(248,113,113,0.45);}',
      '.dd-defeat-advisor{margin:8px 0 6px;padding:8px 10px;border-radius:10px;background:rgba(22,16,44,0.88);border:1px solid rgba(251,191,36,0.38);text-align:left;font-size:11.5px;line-height:1.45;color:#f1ebff;box-sizing:border-box;max-width:100%;}',
      '.dd-defeat-advisor-title{font-weight:900;color:#fcd34d;margin-bottom:4px;font-size:12px;}',
      '.dd-defeat-advisor-item{margin:3px 0;color:#e2dcf8;}',
      '.dd-wipe-root-cause{margin:0 0 6px;padding:6px 8px;border-radius:7px;background:rgba(244,63,94,0.16);border:1px solid rgba(251,113,133,0.48);color:#ffe4e6;font-size:11.5px;line-height:1.4;}',
      '.dd-wipe-root-cause b{color:#fda4af;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function ensurePreviewBar() {
    if (typeof document === 'undefined') return null;
    var desc = document.getElementById('hudSkillDesc');
    if (!desc || !desc.parentNode) return null;
    var bar = document.getElementById('ddTacticalPreviewStrip');
    if (!bar) {
      ensureStyle();
      bar = document.createElement('div');
      bar.id = 'ddTacticalPreviewStrip';
      bar.className = 'dd-tactical-preview-bar is-empty';
      desc.parentNode.insertBefore(bar, desc);
    }
    return bar;
  }

  function renderPreviewForBtn(btn) {
    var bar = ensurePreviewBar();
    if (!bar) return null;
    if (!btn || !btn.dataset || !btn.dataset.sk) {
      bar.className = 'dd-tactical-preview-bar is-empty';
      bar.innerHTML = '';
      return null;
    }
    var sk = findSkillById(btn.dataset.sk);
    if (!sk) return null;
    var enNow = isEn();
    var info = analyzeSkill(sk, {
      en: enNow,
      usable: btn.dataset.usable !== '0',
      cd: Number(btn.dataset.cd || 0)
    });
    if (!info || !info.badges.length) return null;
    bar.className = 'dd-tactical-preview-bar';
    bar.setAttribute('role', 'status');
    bar.setAttribute('aria-live', 'polite');
    bar.setAttribute('aria-label', enNow ? 'Selected skill tactical preview' : '当前选中技能战术预览');
    bar.innerHTML = info.badges.map(function (b) {
      return '<span class="dd-tp-pill is-' + b.kind + '">' + b.text + '</span>';
    }).join('');
    return info;
  }

  function refreshSkillPreview() {
    if (typeof document === 'undefined') return null;
    var row = document.getElementById('hudSkillRow');
    if (!row) return null;
    var active = row.querySelector('.dd-skill-btn.selected') || row.querySelector('.dd-skill-btn[data-usable="1"]');
    return renderPreviewForBtn(active);
  }

  function diagnoseWipeRootCause(diag, en) {
    en = (typeof en === 'boolean') ? en : isEn();
    var d = diag || (typeof window !== 'undefined' && window.__ddLastCombatDiag) || {};
    if (d.bossChargeActive) {
      return en
        ? '⚡ <b>Root Cause: Uninterrupted Boss Charge</b> — Stun, displace, or trigger an elemental reaction during charge turns.'
        : '⚡ <b>团灭主因：Boss 高危蓄力未打断</b> — 蓄力回合优先使用眩晕、位移或元素反应破甲打断。';
    }
    if ((d.stressDeaths || 0) > 0) {
      return en
        ? '🧠 <b>Root Cause: Stress Collapse / Heart Attack</b> — Rest at Tavern/Abbey and bring a stress-healer + torches.'
        : '🧠 <b>团灭主因：压力崩溃 / 心脏骤停</b> — 回城酒馆或修道院减压，出征带齐减压技能与火把。';
    }
    if ((d.dotDeaths || 0) > 0) {
      return en
        ? '🩸 <b>Root Cause: Bleed / Burn / Blight DoT</b> — Pack Bandages & Antivenom and cleanse DoTs before Death\'s Door.'
        : '🩸 <b>团灭主因：流血/灼烧/剧毒持续失血</b> — 出征带齐绷带与解毒剂，濒死门前优先净化持续伤害。';
    }
    if (typeof d.torch === 'number' && d.torch < 25) {
      return en
        ? '🕯️ <b>Root Cause: Pitch-Dark Shadow Surge (Torch ' + d.torch + ')</b> — Keep torch >=50 to prevent enemy crit & damage spikes.'
        : '🕯️ <b>团灭主因：火把熄灭触发暗影增伤（火光 ' + d.torch + '）</b> — 进房前补足火光至 50 以上避免暴击惩罚。';
    }
    return en
      ? '🛡️ <b>Root Cause: Frontline Burst / Gear Gap</b> — Use Novice Forge Aid to fill empty slots and focus backline threats first.'
      : '🛡️ <b>团灭主因：前排承伤与装备覆盖缺口</b> — 优先在铁匠铺补齐空槽装备，战斗中先集火后排威胁。';
  }

  function injectDefeatAdvisor(root) {
    if (typeof document === 'undefined') return false;
    var host = (root || document).querySelector('.dd-settlement-modal .prop-card');
    if (!host) return false;
    if (!host.querySelector('#btnDefeatReturn')) return false;
    if (host.querySelector('.dd-defeat-advisor')) return true;
    ensureStyle();
    var enFlag = isEn();
    var rootLine = diagnoseWipeRootCause(null, enFlag);
    var tips = diagnoseDefeat(null, { en: enFlag });
    var box = document.createElement('div');
    box.className = 'dd-defeat-advisor';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', enFlag ? 'Defeat diagnostic advisor' : '战败复盘与诊断建议');
    box.innerHTML = '<div class="dd-defeat-advisor-title">' +
      (enFlag ? '🧭 Defeat Diagnostic Advisor' : '🧭 战败复盘与一语诊断') +
      '</div>' +
      '<div class="dd-wipe-root-cause">' + rootLine + '</div>' +
      tips.map(function (t) { return '<div class="dd-defeat-advisor-item">' + t + '</div>'; }).join('');
    var bodyWrap = host.querySelector('.prop-card-body');
    var actions = host.querySelector('.prop-actions');
    if (bodyWrap) bodyWrap.appendChild(box);
    else if (actions) host.insertBefore(box, actions);
    else host.appendChild(box);
    return true;
  }

  function bootDomHooks() {
    if (typeof document === 'undefined') return;
    ensureStyle();
    if (typeof window !== 'undefined' && window.addEventListener && !global.__ddTacticalPreviewLangBound) {
      global.__ddTacticalPreviewLangBound = true;
      window.addEventListener('dd:lang-changed', function () { refreshSkillPreview(); });
    }
    document.addEventListener('mouseover', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('#hudSkillRow .dd-skill-btn') : null;
      if (btn) renderPreviewForBtn(btn);
    }, true);
    document.addEventListener('focusin', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('#hudSkillRow .dd-skill-btn') : null;
      if (btn) renderPreviewForBtn(btn);
    }, true);
    document.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('#hudSkillRow .dd-skill-btn') : null;
      if (btn) setTimeout(function () { renderPreviewForBtn(btn); }, 20);
    }, true);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootDomHooks, { once: true });
    } else {
      bootDomHooks();
    }
  }

  var api = {
    version: 'm5_r76_v1',
    analyzeSkill: analyzeSkill,
    diagnoseDefeat: diagnoseDefeat,
    diagnoseWipeRootCause: diagnoseWipeRootCause,
    refreshSkillPreview: refreshSkillPreview,
    injectDefeatAdvisor: injectDefeatAdvisor
  };
  global.DDCombatTacticalPreview = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
