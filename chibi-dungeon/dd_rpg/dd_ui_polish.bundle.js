/* === MODULE: dd_rpg/dd_onboarding_coach.js === */
/* Overload Chibi-Dungeon — M12/W3-POST First-3-Minute Contextual Onboarding Coach
 * Non-blocking, zero backdrop-filter, >=44px touch targets, bilingual ZH/EN.
 * Guides new players through: (1) Party & Ranks, (2) Skill Rank Pips & Reposition,
 * (3) Stress 100/200 & Death's Door, (4) Skill Mastery & 2-Stage Branch Awakening,
 * (5) Overload Resonance Chain & Weekly Abyssal Bounties (W3-POST),
 * plus live 1-line contextual micro-hints on disabled Rank skills, Misaligned pills, Resonance & Bounties.
 */
(function (global) {
  'use strict';
  var hasWindow = typeof window !== 'undefined';
  var hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_ONBOARD_COACH_LOADED__) return;
  if (hasWindow) window.__DD_ONBOARD_COACH_LOADED__ = true;

  var STORAGE_KEY = 'overload_dd_onboard_v1';

  var STEPS = [
    {
      id: 'party_ranks',
      badgeZh: '新手速览 1/6 · 站位编队',
      badgeEn: 'Guide 1/6 · Party & Ranks',
      titleZh: '前排 R1 → 后排 R4：先看「⚠️错位」再出征',
      titleEn: 'Front R1 → Back R4: Check Misaligned Heroes',
      bodyZh: '小队从右到左依次为前排 1 号位至后排 4 号位。前排坦克站 R1/R2、远程/辅助站 R3/R4，点击卡片可快速调整站位，准备好就点「⚔️ 出征远征」。',
      bodyEn: 'Your 4-hero line runs Rank 1 (front-right) to Rank 4 (back-left). Keep tanks in R1–R2 and ranged/support in R3–R4, then tap Embark Expedition.'
    },
    {
      id: 'combat_pips',
      badgeZh: '新手速览 2/6 · 技能圆点',
      badgeEn: 'Guide 2/6 · Skill Rank Pips',
      titleZh: '金点 = 释放站位 · 红/绿点 = 可打/可奶目标',
      titleEn: 'Gold Dots = Launch Ranks · Red/Green = Targets',
      bodyZh: '每个技能下方的金色圆点代表英雄必须站的位置，红色/绿色圆点代表可命中的敌人或队友。若技能标着「站位」变灰，点「前进/后退」换位即可释放！',
      bodyEn: 'Gold dots under a skill show where the hero must stand; Red/Green dots show valid enemy/ally targets. If a skill shows "Rank", tap Move Fwd/Back first.'
    },
    {
      id: 'stress_dd',
      badgeZh: '新手速览 3/6 · 压力与死门',
      badgeEn: 'Guide 3/6 · Stress & Death\'s Door',
      titleZh: '压力 100 触发决心 · 0 血进入「死门」不秒死',
      titleEn: '100 Stress = Resolve Test · 0 HP = Death\'s Door',
      bodyZh: '压力满 100 会触发决心检定（随机觉醒美德强增益或折磨减益），达 200 才触发心脏骤停。HP 归 0 时先进入「死门」状态，及时抬血或回城酒馆/修道院即可救回。',
      bodyEn: 'At 100 Stress a hero rolls Resolve (Virtue buff or Affliction); 200 Stress causes Heart Attack. Reaching 0 HP enters Death\'s Door instead of instant death—heal them back up!'
    },
    {
      id: 'branch_awaken',
      badgeZh: '新手速览 4/6 · 流派觉醒',
      badgeEn: 'Guide 4/6 · Branch Awakening',
      titleZh: '战斗攒技能熟练度 → 公会解锁 5→25 流派重构',
      titleEn: 'Build Skill Mastery → Unlock 5→25 Branches',
      bodyZh: '战斗中频繁施放核心技能会自动累积熟练度。回城后打开「📜 冒险者公会」，达标即可习得一阶（5分支整组重构）与二阶（25种终极流派 + 专属被动）！',
      bodyEn: 'Casting core skills in combat builds Mastery automatically. Visit the Adventurer Guild in town to unlock Stage 1 (5 full-kit branches) and Stage 2 (25 master builds + passives).'
    },
    {
      id: 'resonance_bounty',
      badgeZh: '新手速览 5/6 · 共振链与周悬赏',
      badgeEn: 'Guide 5/6 · Resonance & Bounties',
      titleZh: '叠满 5 层共振触发连锁爆发 · 接周悬赏领矿石',
      titleEn: 'Stack 5 Resonance for Chain Burst · Claim Bounties',
      bodyZh: '连续触发元素反应可累积「超载共振链」，叠至 5 层自动引爆全队增伤与减压；回城在「🗺️ 7大远征」勾选每周深渊悬赏，通关即领额外锻造矿石与金币！',
      bodyEn: 'Chaining elemental reactions builds Overload Resonance; at 5 stacks it unleashes a party burst & stress relief. Pick Weekly Abyssal Bounties in Expeditions for bonus Forge Ore & Gold!'
    },
    {
      id: 'eq_pyramid_implicits',
      badgeZh: '新手速览 6/6 · 双轨装备与首领基底',
      badgeEn: 'Guide 6/6 · Gear Pyramid & Implicits',
      titleZh: '镇锻套装强化 + 首领掉落基底 = 三大终局路线',
      titleEn: 'Crafted Sets + Boss Implicits = 3 Endgame Routes',
      bodyZh: '城镇铁匠铺打造并强化至 +3/+5 激活套装与淬炼里程碑；7 大区域首领掉落自带 21 种专属「首领基底」与动态品质分，可自由走纯套装、6+2+2 混搭天花板或多区神话散件路线！',
      bodyEn: 'Forge & enhance town gear to +3/+5 for set milestones; 7 Regional Bosses drop gear with 21 unique Boss Implicits & dynamic roll %, enabling Pure Set, 6+2+2 Hybrid, or Rainbow Mythic builds!'
    }
  ];

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            step: Math.max(0, Math.min(STEPS.length - 1, Number(parsed.step) || 0)),
            dismissed: !!parsed.dismissed,
            seen: parsed.seen && typeof parsed.seen === 'object' ? parsed.seen : {}
          };
        }
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return { step: 0, dismissed: true, seen: {} };
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function isEnglish() {
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (hasDoc && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (hasDoc) {
        var ids = ['btnLangHamlet', 'btnLangStage', 'btnLangEquip', 'btnLangToggle'];
        for (var i = 0; i < ids.length; i++) {
          var btn = document.getElementById(ids[i]);
          if (btn && /中文|ZH/i.test(btn.textContent || '')) return true;
          if (btn && /EN\s*$/i.test((btn.textContent || '').trim())) return false;
        }
      }
      if (typeof localStorage !== 'undefined') {
        var saved = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
        var rawSave = localStorage.getItem('overload_dd_rpg_save_v1');
        if (rawSave && rawSave.indexOf('"lang":"en"') !== -1) return true;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function injectStyles() {
    if (!hasDoc || document.getElementById('ddOnboardCoachStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddOnboardCoachStyle';
    style.textContent =
      '#ddCoachCard{position:fixed;top:66px;right:14px;left:auto;bottom:auto;z-index:8890;width:min(312px,calc(100vw - 28px));' +
      'background:#161326;border:1.5px solid rgba(250,204,21,0.58);border-radius:14px;padding:11px 13px;' +
      'color:#efe9ff;font:500 12.5px/1.48 system-ui,-apple-system,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,0.58);}' +
      '#ddCoachCard.hidden{display:none!important;}' +
      '#ddCoachTop{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;}' +
      '#ddCoachBadge{font-size:11px;font-weight:800;color:#fde047;letter-spacing:0.2px;}' +
      '#ddCoachSkip{min-width:44px;min-height:44px;margin:-10px -8px -10px 0;padding:0 10px;border:none;' +
      'background:transparent;color:#a89ec9;font-size:12px;font-weight:700;cursor:pointer;border-radius:10px;}' +
      '#ddCoachSkip:hover{color:#fff;background:rgba(255,255,255,0.08);}' +
      '#ddCoachTitle{font-size:13px;font-weight:900;color:#fff7d6;margin-bottom:4px;}' +
      '#ddCoachBody{font-size:12px;color:#d6cef0;margin-bottom:9px;}' +
      '#ddCoachFoot{display:flex;align-items:center;justify-content:space-between;gap:8px;}' +
      '#ddCoachDots{display:flex;gap:5px;align-items:center;}' +
      '.dd-coach-dot{width:8px;height:8px;border-radius:999px;background:rgba(255,255,255,0.22);border:none;padding:0;cursor:pointer;}' +
      '.dd-coach-dot.active{width:18px;background:#facc15;}' +
      '#ddCoachBtns{display:flex;gap:6px;}' +
      '.dd-coach-btn{min-width:44px;min-height:44px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.18);' +
      'background:#262040;color:#f3eeff;font:700 12px/1 system-ui,sans-serif;cursor:pointer;}' +
      '.dd-coach-btn.primary{background:#facc15;color:#1a132c;border-color:#fde047;}' +
      '#ddCoachReopen{position:static;min-width:40px;min-height:36px;padding:0 11px;' +
      'border-radius:999px;border:1px solid rgba(167,139,250,0.55);background:#171327;color:#ddd6fe;' +
      'font:700 12px/1 system-ui,sans-serif;cursor:pointer;display:none;align-items:center;gap:5px;box-shadow:0 2px 8px rgba(0,0,0,0.35);white-space:nowrap;}' +
      '#ddCoachReopen.visible{display:inline-flex;}' +
      '#ddCoachToast{position:fixed;left:50%;top:56px;transform:translateX(-50%);z-index:8910;max-width:min(420px,calc(100vw - 24px));' +
      'background:#1b1530;border:1.5px solid #facc15;border-radius:999px;padding:7px 14px;color:#fef08a;' +
      'font:700 12px/1.35 system-ui,-apple-system,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,0.55);pointer-events:none;opacity:0;transition:opacity 0.2s ease;}' +
      '#ddCoachToast.show{opacity:1;}' +
      '@media (max-width:640px){#ddCoachCard{left:8px;right:8px;top:auto;bottom:max(10px,env(safe-area-inset-bottom));width:auto;padding:9px 11px;}#ddCoachTitle{font-size:12.5px;}#ddCoachBody{font-size:11.5px;margin-bottom:7px;}}' +
      '@media (max-height:450px){#ddCoachCard{left:8px;right:auto;top:auto;bottom:8px;width:min(300px,calc(100vw - 16px));max-height:150px;overflow-y:auto;padding:8px 10px;}}' +
      '@media (prefers-reduced-motion:reduce){#ddCoachToast{transition:none!important;}}';
    document.head.appendChild(style);
  }

  function ensureTopUtilBar() {
    var bar = document.getElementById('ddSettingsUtilBar');
    if (bar) return bar;
    if (!document.getElementById('ddSettingsUtilBarStyle')) {
      var st = document.createElement('style');
      st.id = 'ddSettingsUtilBarStyle';
      st.textContent =
        '#ddSettingsUtilBar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 14px;background:rgba(15,11,26,0.88);border-bottom:1px solid rgba(167,139,250,0.25);box-sizing:border-box;width:100%;}';
      document.head.appendChild(st);
    }
    bar = document.createElement('div');
    bar.id = 'ddSettingsUtilBar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Quick Tools');
    var sBody = document.getElementById('settingsBody');
    if (sBody && sBody.parentNode) sBody.parentNode.insertBefore(bar, sBody);
    else document.body.appendChild(bar);
    return bar;
  }

  function init() {
    if (global.__ddOnboardingCoachInit) return;
    global.__ddOnboardingCoachInit = true;
    if (!hasDoc) return;
    try {
      injectStyles();
      var state = loadState();

      var card = document.createElement('aside');
      card.id = 'ddCoachCard';
      card.setAttribute('aria-live', 'polite');
      card.innerHTML =
        '<div id="ddCoachTop">' +
          '<span id="ddCoachBadge"></span>' +
          '<button type="button" id="ddCoachSkip"></button>' +
        '</div>' +
        '<div id="ddCoachTitle"></div>' +
        '<div id="ddCoachBody"></div>' +
        '<div id="ddCoachFoot">' +
          '<div id="ddCoachDots"></div>' +
          '<div id="ddCoachBtns">' +
            '<button type="button" class="dd-coach-btn" id="ddCoachPrev"></button>' +
            '<button type="button" class="dd-coach-btn primary" id="ddCoachNext"></button>' +
          '</div>' +
        '</div>';

      var reopen = document.createElement('button');
      reopen.type = 'button';
      reopen.id = 'ddCoachReopen';

      var toast = document.createElement('div');
      toast.id = 'ddCoachToast';
      toast.setAttribute('role', 'status');

      document.body.appendChild(card);
      ensureTopUtilBar().appendChild(reopen);
      document.body.appendChild(toast);

      var toastTimer = null;
      function showMicroHint(zh, en) {
        toast.textContent = isEnglish() ? en : zh;
        toast.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
          toast.classList.remove('show');
        }, 3200);
      }

      var elBadge = document.getElementById('ddCoachBadge');
      var elSkip = document.getElementById('ddCoachSkip');
      var elTitle = document.getElementById('ddCoachTitle');
      var elBody = document.getElementById('ddCoachBody');
      var elDots = document.getElementById('ddCoachDots');
      var elPrev = document.getElementById('ddCoachPrev');
      var elNext = document.getElementById('ddCoachNext');

      function render() {
        var en = isEnglish();
        var s = STEPS[state.step] || STEPS[0];
        elBadge.textContent = en ? s.badgeEn : s.badgeZh;
        elSkip.textContent = en ? 'Skip' : '跳过';
        elTitle.textContent = en ? s.titleEn : s.titleZh;
        elBody.textContent = en ? s.bodyEn : s.bodyZh;
        elPrev.textContent = en ? 'Back' : '上一步';
        elPrev.style.display = state.step > 0 ? '' : 'none';
        elNext.textContent = state.step < STEPS.length - 1
          ? (en ? 'Next →' : '下一步 →')
          : (en ? 'Got it ✓' : '我懂了 ✓');
        reopen.textContent = en ? 'Tips' : '引导';

        var _dotSig = String(state.step) + '|' + String(STEPS.length) + '|' + (en ? 'en' : 'zh');
        if (elDots.getAttribute('data-coach-sig') !== _dotSig) {
          elDots.setAttribute('data-coach-sig', _dotSig);
          elDots.innerHTML = '';
        for (var i = 0; i < STEPS.length; i++) {
          (function (idx) {
            var d = document.createElement('button');
            d.type = 'button';
            d.className = 'dd-coach-dot' + (idx === state.step ? ' active' : '');
            d.setAttribute('aria-label', en ? ('Step ' + (idx + 1)) : ('第 ' + (idx + 1) + ' 步'));
            if (idx === state.step) d.setAttribute('aria-current', 'step');
            d.onclick = function () {
              try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.58 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
              state.step = idx;
              saveState(state);
              render();
            };
            elDots.appendChild(d);
          })(i);
        }
        }

        if (state.dismissed) {
          card.classList.add('hidden');
          reopen.classList.add('visible');
        } else {
          card.classList.remove('hidden');
          reopen.classList.remove('visible');
        }
      }

      elSkip.onclick = function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.88, gainScale: 0.62 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        state.dismissed = true;
        saveState(state);
        render();
      };

      elPrev.onclick = function () {
        if (state.step > 0) {
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.92, gainScale: 0.62 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          state.step -= 1;
          saveState(state);
          render();
        }
      };

      elNext.onclick = function () {
        if (state.step < STEPS.length - 1) {
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.66 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          state.seen[STEPS[state.step].id] = true;
          state.step += 1;
        } else {
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.72 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          state.seen[STEPS[state.step].id] = true;
          state.dismissed = true;
        }
        saveState(state);
        render();
      };

      reopen.onclick = function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.66 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        var sm = document.getElementById('settingsModal'); if (sm) sm.classList.add('hidden');
        state.dismissed = false;
        saveState(state);
        render();
      };

      // Live contextual micro-hints (Ranks, Misaligned, Resonance Chain & Weekly Bounties)
      document.addEventListener('click', function (ev) {
        try {
          var tgt = ev && ev.target;
          if (!tgt || !tgt.closest) return;
          if (tgt.closest('.sk-cd-badge.is-rank')) {
            showMicroHint(
              '💡 站位不符：点「前进 / 后退」调整至技能下方金色圆点标示的站位即可释放！',
              '💡 Rank mismatch: tap Move Fwd/Back to match the Gold rank dots under this skill!'
            );
          } else if (tgt.closest('.rank-warn-pill')) {
            showMicroHint(
              '💡 英雄错位：将该英雄换到推荐站位（R1-R2前排 / R3-R4后排）可解锁全部核心技能！',
              '💡 Misaligned: swap this hero to their preferred ranks (R1–R2 front / R3–R4 back)!'
            );
          } else if (tgt.closest('.dd-resonance-pill')) {
            showMicroHint(
              '⚡ 超载共振链：连续触发元素反应叠至 5 层，自动爆发全队增伤并缓解压力！',
              '⚡ Overload Resonance: chain elemental reactions to 5 stacks for an automatic party burst & stress relief!'
            );
          } else if (tgt.closest('.dd-bounty-btn')) {
            showMicroHint(
              '📜 每周深渊悬赏：完成当前悬赏目标可领取额外锻造矿石与金币！',
              '📜 Weekly Abyssal Bounty: complete the active contract to earn bonus Forge Ore & Gold!'
            );
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }, true);

      var lastLang = isEnglish();
      var _coachTickBusy = false;
      var timer = setInterval(function () {
        if (_coachTickBusy || (typeof document !== 'undefined' && document.hidden)) return;
        _coachTickBusy = true;
        try {
          var curLang = isEnglish();
          if (curLang !== lastLang) {
            lastLang = curLang;
            render();
          }
          if (state.dismissed) return;
          var dungeonEl = document.getElementById('dungeonView');
          var inDungeon = !!(dungeonEl && !dungeonEl.classList.contains('hidden'));
          var guildSec = document.getElementById('tabGuild');
          var inGuild = !!(guildSec && guildSec.classList.contains('active'));

          if (inDungeon && state.step === 0 && !state.seen.combat_pips) {
            state.seen.party_ranks = true;
            state.step = 1;
            saveState(state);
            render();
          } else if (inDungeon && state.step === 1 && !state.seen.stress_dd) {
            var stressFill = document.querySelector('.stress-fill, .u-stress-fill, [data-stress-fill], .unit-bars .bar-stress');
            if (stressFill && parseFloat(stressFill.style.width || '0') > 0) {
              state.seen.combat_pips = true;
              state.step = 2;
              saveState(state);
              render();
            }
          } else if (inGuild && state.step < 3 && !state.seen.branch_awaken) {
            state.step = 3;
            saveState(state);
            render();
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } finally { _coachTickBusy = false; }
      }, 900);

      var _sessionTipsSeen = Object.create(null);
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('combat:boss_phase2', function () {
          var t = resolveContextualTip('first_boss_phase2', { seenMap: _sessionTipsSeen });
          if (t) showMicroHint(t.titleZh + '：' + t.bodyZh, t.titleEn + ': ' + t.bodyEn);
        });
        global.DDEvents.on('combat:deaths_door', function () {
          var t = resolveContextualTip('first_deaths_door', { seenMap: _sessionTipsSeen });
          if (t) showMicroHint(t.titleZh + '：' + t.bodyZh, t.titleEn + ': ' + t.bodyEn);
        });
      }

      var _cleanupCoach = function () {
        clearInterval(timer);
        if (toastTimer) clearTimeout(toastTimer);
      };
      window.addEventListener('beforeunload', _cleanupCoach);
      window.addEventListener('pagehide', _cleanupCoach);

      render();
    if ((window.DDEvents || window.DDEventBus) && typeof (window.DDEvents || window.DDEventBus).on === 'function') { (window.DDEvents || window.DDEventBus).on('sanctuary:lang_change', function () { try { render(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }); }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  var CONTEXTUAL_PRO_TIPS = Object.freeze({
    first_veteran: {
      id: 'first_veteran',
      titleZh: '老兵难度进阶提示',
      titleEn: 'Veteran Tier Tip',
      bodyZh: '老兵难度起敌人抗性与压力伤害提升，出征前建议强化主力武器至 +2 并带齐区域解控补给。',
      bodyEn: 'Veteran enemies hit harder on stress & resists — enhance key weapons to +2 and pack regional cures.'
    },
    first_champion: {
      id: 'first_champion',
      titleZh: '冠军难度与 Boss 基底',
      titleEn: 'Champion & Boss Implicits',
      bodyZh: '冠军区 Boss 拥有二阶段蓄力与专属区域基底掉落，建议编入至少 1 名护卫/打断与 1 名稳定减压英雄。',
      bodyEn: 'Champion Bosses telegraph Phase 2 and drop Regional Implicits — bring a Guard/Stun and a Stress Healer.'
    },
    first_boss_phase2: {
      id: 'first_boss_phase2',
      titleZh: '⚠ Boss 二阶段蓄力反制',
      titleEn: '⚠ Boss Phase-2 Counter',
      bodyZh: 'Boss 亮起蓄力预警时，优先使用眩晕/守护/破甲打断或减伤，避免全队吃满爆发进入死门。',
      bodyEn: 'When a Boss telegraphs Phase 2, prioritize Stun, Guard, or Sunder to mitigate the burst.'
    },
    first_triple_reaction: {
      id: 'first_triple_reaction',
      titleZh: '⚡ 三元素终极反应触发！',
      titleEn: '⚡ Triple Reaction Triggered!',
      bodyZh: '先手锚点元素决定反应分支；打开右上「元素图鉴」可查看本队可触发的全部 48 种反应配方。',
      bodyEn: 'Your anchor element steers the branch — check the Reaction Codex for all 48 Dual & Triple formulas.'
    },
    first_boss_implicit: {
      id: 'first_boss_implicit',
      titleZh: '👑 区域 Boss 专属基底',
      titleEn: '👑 Regional Boss Implicit',
      bodyZh: '同名区域基底全队仅生效 1 次（不叠加），混搭不同大区的 Boss 基底可最大化阵容协同。',
      bodyEn: 'Identical Regional Boss Implicits do not stack — mix implicits from different regions for peak synergy.'
    },
    first_deaths_door: {
      id: 'first_deaths_door',
      titleZh: '☠ 死门急救法则',
      titleEn: "☠ Death's Door Rule",
      bodyZh: '生命归零后不会立刻阵亡，但再次受击有致死检定；任何 1 点治疗即可立刻脱离死门状态！',
      bodyEn: "At 0 HP a hero enters Death's Door — any 1 HP heal immediately lifts them out of lethal danger!"
    },
    low_torch_darkness: {
      id: 'low_torch_darkness',
      titleZh: '🕯 低火把暗境风险与收益',
      titleEn: '🕯 Low-Torch Risk & Reward',
      bodyZh: '火把低于 25 会提升暴击与战利品掉落，但压力与敌方伤害同步飙升，注意随时补火或准备决意检定。',
      bodyEn: 'Below 25 Torch boosts crit & loot, but enemy damage and stress surge — relight or brace for Resolve.'
    },
    dual_route_gear_pyramid: {
      id: 'dual_route_gear_pyramid',
      titleZh: '⚒️ 双轨装备金字塔指南',
      titleEn: '⚒️ Dual-Route Gear Pyramid',
      bodyZh: '城镇锻造 +5 拥有最高基础白字并直接凑套装，Boss 神话自带独特区域基底；6件套+2件秘法注魂+2圣物为混搭天花板。',
      bodyEn: 'Crafted +5 offers peak base stats & set count, while Boss Mythics carry unique Regional Implicits. Mix 6pc + 2 Infused + 2 Relics for endgame ceiling.'
    },
    soul_infuse_cap_rule: {
      id: 'soul_infuse_cap_rule',
      titleZh: '🔮 秘法注魂上限（每英雄 2 件）',
      titleEn: '🔮 Soul Infuse Cap (2 per Hero)',
      bodyZh: '每位英雄最多穿戴 2 件秘法注魂装备，但 Boss 原生掉落件数不限；换装前留意套装阈值与同名基底不叠加规则。',
      bodyEn: 'Each hero can equip up to 2 Soul-Infused items (unlimited native Boss drops); watch set breakpoints & non-stacking implicits.'
    },
    high_party_stress_recovery: {
      id: 'high_party_stress_recovery',
      titleZh: '🍺 高压休整与疗养院排程',
      titleEn: '🍺 High-Stress Tavern & Sanitarium Plan',
      bodyZh: '英雄压力超过 65 极易在远征中触发折磨，出征前优先安排酒馆减压或在营地使用减压技能。',
      bodyEn: 'Heroes above 65 Stress risk Affliction mid-run — schedule Tavern relief or camp stress-heal before embarking.'
    }
  });

  function resolveContextualTip(eventType, opts) {
    if (typeof eventType !== 'string' || !Object.prototype.hasOwnProperty.call(CONTEXTUAL_PRO_TIPS, eventType)) {
      return null;
    }
    var seen = (opts && opts.seenMap && typeof opts.seenMap === 'object') ? opts.seenMap : null;
    if (seen && seen[eventType]) return null;
    if (seen) seen[eventType] = true;
    var spec = CONTEXTUAL_PRO_TIPS[eventType];
    var en = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    return {
      id: spec.id,
      title: en ? spec.titleEn : spec.titleZh,
      body: en ? spec.bodyEn : spec.bodyZh,
      titleZh: spec.titleZh,
      titleEn: spec.titleEn,
      bodyZh: spec.bodyZh,
      bodyEn: spec.bodyEn
    };
  }

  function evaluateNextCoachingNudge(gameState, opts) {
    var g = (gameState && typeof gameState === 'object') ? gameState : {};
    var seen = (opts && opts.seenMap && typeof opts.seenMap === 'object') ? opts.seenMap : null;
    var week = Number(g.week);
    if (!Number.isFinite(week)) week = 1;
    var party = Array.isArray(g.party) ? g.party : [];
    var maxStress = 0;
    var hasBossDrop = false;
    for (var i = 0; i < party.length; i++) {
      var h = party[i];
      if (!h || typeof h !== 'object') continue;
      var st = Number(h.stress);
      if (Number.isFinite(st) && st > maxStress) maxStress = st;
      var eq = (h.equipment && typeof h.equipment === 'object') ? h.equipment : {};
      var keys = Object.keys(eq);
      for (var k = 0; k < keys.length; k++) {
        var it = eq[keys[k]];
        if (it && (it.implicitId || it.rarity === 'mythic' || it.rarity === 'legendary')) hasBossDrop = true;
      }
    }
    var candidates = [];
    if (maxStress >= 65) candidates.push('high_party_stress_recovery');
    if (hasBossDrop) candidates.push('soul_infuse_cap_rule');
    if (week >= 8) candidates.push('dual_route_gear_pyramid');
    if (g.hasTripleReady) candidates.push('first_triple_reaction');
    for (var c = 0; c < candidates.length; c++) {
      var tip = resolveContextualTip(candidates[c], opts);
      if (tip) return tip;
    }
    return null;
  }


  function computeProgressionMilestones(saveState, opts) {
    var en = (opts && opts.forceEn != null) ? !!opts.forceEn : isEnglish();
    var g = (saveState && typeof saveState === 'object') ? saveState : {};
    var roster = Array.isArray(g.roster) ? g.roster.filter(Boolean) : [];
    var hasFullSquad = roster.length >= 4;
    var hasDoctrine = roster.some(function (h) {
      return !!(h && ((h.skillEvolution && Number(h.skillEvolution.stage) >= 1) || h.evoBranch === 'branchA' || h.evoBranch === 'branchB'));
    });
    var getHeroEq = function (h) {
      return (h && h.equipment && typeof h.equipment === 'object') ? h.equipment : ((h && h.equip && typeof h.equip === 'object') ? h.equip : null);
    };
    var hasBossImp = roster.some(function (h) {
      var eq = getHeroEq(h);
      if (!eq) return false;
      return Object.keys(eq).some(function (k) { return eq[k] && eq[k].implicitId; });
    });
    var hasSet4 = roster.some(function (h) {
      var eq = getHeroEq(h);
      if (!eq) return false;
      var counts = Object.create(null);
      Object.keys(eq).forEach(function (k) {
        var it = eq[k];
        if (it && typeof it.setId === 'string' && it.setId) counts[it.setId] = (counts[it.setId] || 0) + 1;
      });
      return Object.keys(counts).some(function (sid) { return counts[sid] >= 4; });
    });
    var codex = Array.isArray(g.discoveredReactions) ? g.discoveredReactions : [];
    var hasTripleRx = codex.some(function (id) { return typeof id === 'string' && id.indexOf('rx3_') === 0; });
    var abyssFloor = Number.isFinite(Number(g.abyssBestFloor)) ? Math.max(0, Math.floor(Number(g.abyssBestFloor))) : 0;
    var hasEndgame = abyssFloor >= 1 || Number(g.week || 1) >= 15;

    var items = [
      { id: 'full_squad', done: hasFullSquad, label: en ? 'Recruit 4-Hero Full Party' : '组建 4 人满编出征队' },
      { id: 'first_doctrine', done: hasDoctrine, label: en ? 'Awaken First Skill Doctrine' : '觉醒首个一阶技能流派' },
      { id: 'first_4pc_set', done: hasSet4, label: en ? 'Activate a 4-Piece Region Set' : '激活首个区域 4 件套装效果' },
      { id: 'first_boss_implicit', done: hasBossImp, label: en ? 'Equip a Regional Boss Implicit' : '穿戴首件区域首领专属基底装备' },
      { id: 'first_triple_rx', done: hasTripleRx, label: en ? 'Discover a 3-Element Reaction' : '图鉴解锁首个三元素爆发反应' },
      { id: 'endgame_abyss', done: hasEndgame, label: en ? 'Reach Champion / Endless Abyss' : '踏入冠军难度或无尽深渊' }
    ];
    var doneCount = items.filter(function (x) { return x.done; }).length;
    var pct = Math.round((doneCount / items.length) * 100);
    var nextGoal = items.find(function (x) { return !x.done; }) || null;
    var summaryText = nextGoal
      ? (en ? ('🧭 Mastery ' + doneCount + '/' + items.length + ' (' + pct + '%) · Next: ' + nextGoal.label) : ('🧭 冒险里程碑 ' + doneCount + '/' + items.length + '（' + pct + '%）· 下一步：' + nextGoal.label))
      : (en ? '🏆 All 6 Expedition Mastery Milestones Complete!' : '🏆 全部 6 项冒险精通里程碑已达成！');
    return { doneCount: doneCount, total: items.length, pct: pct, nextGoal: nextGoal, items: items, summaryText: summaryText };
  }

  var api = {
    STEPS: STEPS,
    CONTEXTUAL_PRO_TIPS: CONTEXTUAL_PRO_TIPS,
    isEnglish: isEnglish,
    resolveContextualTip: resolveContextualTip,
    evaluateNextCoachingNudge: evaluateNextCoachingNudge,
    computeProgressionMilestones: computeProgressionMilestones
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDOnboardCoach = api;

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_puppet_juice.js === */
/* Overload Chibi-Dungeon — M04 Full Puppet Lifecycle, Bespoke 15-Hero Curves, Crit Flash/Scale, Kill Afterimage & 0 Drift
 * External zero-line mount for index.html. Zero backdrop-filter.
 * - 15/15 bespoke hero motion curves & timing multipliers (--hero-curve, --hero-dur-mul)
 * - Complete DOM lifecycle: attack / cast / hit / crit (flash + scale) / death (kill afterimage) / virtue & affliction awakening
 * - 3-tier hit-stop & camera shake (Light 32ms / Heavy 64ms / Crit 92ms)
 * - Automatic animationend & failsafe transform/opacity/filter drift guard (0.00px & 0 opacity drift)
 */
(function (global) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DD_PUPPET_JUICE_LOADED__) return;
  window.__DD_PUPPET_JUICE_LOADED__ = true;

  var HERO_CURVES = {
    gpt_dragon:       { archetype: 'heavy_slam',   curve: 'cubic-bezier(0.22, 0.88, 0.24, 1.04)', durMul: 1.12, glow: '#f97316' },
    claude_flame:     { archetype: 'solar_arc',    curve: 'cubic-bezier(0.18, 0.90, 0.22, 1.02)', durMul: 1.00, glow: '#f59e0b' },
    gemini_cat:       { archetype: 'twin_pounce',  curve: 'cubic-bezier(0.10, 0.98, 0.18, 1.04)', durMul: 0.86, glow: '#818cf8' },
    kimi_moon:        { archetype: 'lunar_glide',  curve: 'cubic-bezier(0.20, 0.84, 0.28, 1.00)', durMul: 0.94, glow: '#22d3ee' },
    ds_whale:         { archetype: 'tidal_swell',  curve: 'cubic-bezier(0.25, 0.86, 0.26, 1.05)', durMul: 1.14, glow: '#0284c7' },
    qwen_summon:      { archetype: 'astral_pulse', curve: 'cubic-bezier(0.16, 0.88, 0.30, 1.00)', durMul: 0.98, glow: '#a855f7' },
    grok_vamp:        { archetype: 'crimson_dash', curve: 'cubic-bezier(0.08, 0.98, 0.16, 1.02)', durMul: 0.84, glow: '#be123c' },
    glm_fox:          { archetype: 'lantern_step', curve: 'cubic-bezier(0.14, 0.92, 0.26, 1.03)', durMul: 0.92, glow: '#38bdf8' },
    minimax_conch:    { archetype: 'aria_wave',    curve: 'cubic-bezier(0.22, 0.82, 0.30, 1.00)', durMul: 1.02, glow: '#f472b6' },
    mistral_baguette: { archetype: 'fencing_snap', curve: 'cubic-bezier(0.09, 0.98, 0.15, 1.02)', durMul: 0.85, glow: '#ef4444' },
    llama_alpaca:     { archetype: 'runic_hop',    curve: 'cubic-bezier(0.16, 0.94, 0.22, 1.05)', durMul: 0.95, glow: '#38bdf8' },
    mimo_jester:      { archetype: 'jester_flip',  curve: 'cubic-bezier(0.12, 0.98, 0.20, 1.08)', durMul: 0.86, glow: '#fbbf24' },
  };

  // M6_B07_R155: True Darkest Dungeon 1v1/1vN Focus Freeze-Frame + Storyboard Banner + Banana VFX Peak Hold
  var HITSTOP_TIERS = {
    light: { holdMs: 660,  freezeMs: 660,  zoomScale: 1.04, unitScale: 1.22, spotlight: true, shakeCls: 'dd-shake-light', shakeMs: 180 },
    heavy: { holdMs: 700,  freezeMs: 700,  zoomScale: 1.06, unitScale: 1.24, spotlight: true, shakeCls: 'dd-shake-heavy', shakeMs: 240 },
    crit:  { holdMs: 980,  freezeMs: 980,  zoomScale: 1.08, unitScale: 1.26, spotlight: true, shakeCls: 'dd-shake-crit',  shakeMs: 320 },
    kill:  { holdMs: 1060, freezeMs: 1060, zoomScale: 1.09, unitScale: 1.28, spotlight: true, shakeCls: 'dd-shake-crit',  shakeMs: 340 }
  };

  var LIFECYCLE_EVENTS = ['attack', 'cast', 'hit', 'crit', 'death', 'virtue', 'affliction'];

  function getSpeedMult() {
    try {
      var raw = getComputedStyle(document.documentElement).getPropertyValue('--anim-speed');
      var v = parseFloat(raw);
      return (v && v > 0) ? v : 1;
    } catch (_) {
      return 1;
    }
  }

  function injectStyles() {
    if (document.getElementById('ddPuppetJuiceStyle')) return;
    var heroRules = '';
    var ids = Object.keys(HERO_CURVES);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var p = HERO_CURVES[id];
      heroRules +=
        '.chibi4k-puppet[data-hero-id="' + id + '"]{--hero-curve:' + p.curve + ';--hero-dur-mul:' + p.durMul + ';--hero-glow:' + p.glow + ';}' +
        '.dd-unit:has(.chibi4k-puppet[data-hero-id="' + id + '"]){--hero-curve:' + p.curve + ';--hero-dur-mul:' + p.durMul + ';--hero-glow:' + p.glow + ';}';
    }

    var css =
      heroRules +
      '.dd-unit.act-rush-hero,.dd-unit.act-cast-hero,.dd-unit.act-slam-hero,.dd-unit.act-ranged-hero,.dd-unit.act-guard-hero{' +
        'animation-timing-function:var(--hero-curve,cubic-bezier(0.16,1,0.3,1))!important;' +
        'animation-duration:calc(0.60s * var(--hero-dur-mul,1) / var(--anim-speed,1))!important;' +
      '}' +
      '.dd-hitstop-freeze .unit-sprite-wrap,.dd-hitstop-freeze .chibi4k-puppet{animation-play-state:paused!important;}' +
      '@keyframes ddShakeLight{0%,100%{transform:translate3d(0,0,0) scale(var(--dd-zoom-scale,1))}30%{transform:translate3d(-2px,1px,0) scale(var(--dd-zoom-scale,1))}65%{transform:translate3d(2px,-1px,0) scale(var(--dd-zoom-scale,1))}}' +
      '@keyframes ddShakeHeavy{0%,100%{transform:translate3d(0,0,0) scale(var(--dd-zoom-scale,1))}22%{transform:translate3d(-5px,2px,0) scale(var(--dd-zoom-scale,1))}52%{transform:translate3d(5px,-2px,0) scale(var(--dd-zoom-scale,1))}78%{transform:translate3d(-3px,1px,0) scale(var(--dd-zoom-scale,1))}}' +
      '@keyframes ddShakeCrit{0%,100%{transform:translate3d(0,0,0) scale(var(--dd-zoom-scale,1))}18%{transform:translate3d(-8px,3px,0) rotate(-0.4deg) scale(var(--dd-zoom-scale,1))}42%{transform:translate3d(8px,-3px,0) rotate(0.4deg) scale(var(--dd-zoom-scale,1))}68%{transform:translate3d(-5px,2px,0) scale(var(--dd-zoom-scale,1))}85%{transform:translate3d(3px,-1px,0) scale(var(--dd-zoom-scale,1))}}' +
      '@keyframes ddCritFlashScale{0%{filter:brightness(1)}22%{filter:brightness(1.85) saturate(1.35) drop-shadow(0 0 18px #fde047)}60%{filter:brightness(1.25)}100%{filter:brightness(1)}}' +
      '@keyframes ddKillAfterimage{0%{opacity:0.72;transform:translate3d(0,0,0) scale(1.04);filter:brightness(1.5) saturate(0.4)}100%{opacity:0;transform:translate3d(26px,-18px,0) scale(1.18);filter:brightness(0.6) saturate(0)}}' +
      '@keyframes ddVirtueAwaken{0%{transform:translate3d(0,0,0) scale(1);filter:brightness(1)}35%{transform:translate3d(0,-14px,0) scale(1.12);filter:brightness(1.65) drop-shadow(0 0 22px #facc15)}100%{transform:translate3d(0,0,0) scale(1);filter:brightness(1)}}' +
      '@keyframes ddAfflictShudder{0%,100%{transform:translate3d(0,0,0) scale(1);filter:brightness(1)}25%{transform:translate3d(-6px,2px,0) scale(0.96);filter:brightness(0.75) drop-shadow(0 0 16px #f43f5e)}60%{transform:translate3d(6px,-2px,0) scale(0.97);filter:brightness(0.82) drop-shadow(0 0 14px #9f1239)}}' +
      '#stageCamera.dd-shake-light{animation:ddShakeLight calc(0.15s / var(--anim-speed,1)) ease-out;}' +
      '#stageCamera.dd-shake-heavy{animation:ddShakeHeavy calc(0.25s / var(--anim-speed,1)) cubic-bezier(0.36,0.07,0.19,0.97);}' +
      '#stageCamera.dd-shake-crit{animation:ddShakeCrit calc(0.34s / var(--anim-speed,1)) cubic-bezier(0.36,0.07,0.19,0.97);}' +
      '.dd-unit.dd-crit-flash{animation:ddCritFlashScale calc(0.32s / var(--anim-speed,1)) cubic-bezier(0.16,1,0.3,1);}' +
      '.dd-unit.dd-virtue-awaken{animation:ddVirtueAwaken calc(0.56s / var(--anim-speed,1)) cubic-bezier(0.18,0.92,0.24,1.02);}' +
      '.dd-unit.dd-afflict-shudder{animation:ddAfflictShudder calc(0.48s / var(--anim-speed,1)) ease-in-out;}' +
      '.dd-kill-afterimage{position:absolute;inset:0;pointer-events:none;z-index:46;animation:ddKillAfterimage calc(0.38s / var(--anim-speed,1)) ease-out forwards;}' +
      '@keyframes ddCueShield{0%,100%{filter:brightness(1)}40%{filter:brightness(1.45) drop-shadow(0 0 14px #38bdf8)}}' +
      '@keyframes ddCueBreak{0%,100%{transform:translate3d(0,0,0);filter:brightness(1)}30%{transform:translate3d(-4px,0,0);filter:brightness(1.6) drop-shadow(0 0 14px #fb923c)}70%{transform:translate3d(4px,0,0);filter:brightness(1.25)}}' +
      '@keyframes ddCueBleed{0%,100%{filter:brightness(1)}45%{filter:brightness(1.15) drop-shadow(0 0 14px #e11d48)}}' +
      '@keyframes ddCueBlight{0%,100%{filter:brightness(1)}45%{filter:brightness(1.2) drop-shadow(0 0 14px #84cc16)}}' +
      '.dd-unit.dd-cue-shield{animation:ddCueShield calc(0.34s / var(--anim-speed,1)) ease-out;}' +
      '.dd-unit.dd-cue-break{animation:ddCueBreak calc(0.36s / var(--anim-speed,1)) ease-out;}' +
      '.dd-unit.dd-cue-bleed{animation:ddCueBleed calc(0.38s / var(--anim-speed,1)) ease-out;}' +
      '.dd-unit.dd-cue-blight{animation:ddCueBlight calc(0.38s / var(--anim-speed,1)) ease-out;}' +
      '@keyframes ddVigFlash{0%{opacity:0}25%{opacity:0.88}100%{opacity:0}}' +
      '#ddImpactVignette{position:absolute;inset:0;pointer-events:none;z-index:26;opacity:0;}' +
      '#ddImpactVignette.vig-crit{background:radial-gradient(ellipse at center,transparent 56%,rgba(250,204,21,0.34) 100%);animation:ddVigFlash calc(0.26s / var(--anim-speed,1)) ease-out;}' +
      '#ddImpactVignette.vig-hurt{background:radial-gradient(ellipse at center,transparent 58%,rgba(225,29,72,0.36) 100%);animation:ddVigFlash calc(0.28s / var(--anim-speed,1)) ease-out;}' +
      '#ddImpactVignette.vig-virtue{background:radial-gradient(ellipse at center,transparent 54%,rgba(250,204,21,0.38) 100%);animation:ddVigFlash calc(0.36s / var(--anim-speed,1)) ease-out;}' +
      '@keyframes ddDeathsDoorPulse{0%,100%{transform:scale(1);filter:brightness(1)}30%{transform:scale(1.06);filter:brightness(0.72) drop-shadow(0 0 18px #dc2626)}65%{transform:scale(0.98);filter:brightness(0.84) drop-shadow(0 0 10px #991b1b)}}' +
      '.dd-unit.dd-deathsdoor-pulse{animation:ddDeathsDoorPulse calc(0.52s / var(--anim-speed,1)) ease-in-out;}' +
      '@media (prefers-reduced-motion:reduce){#stageCamera.dd-shake-light,#stageCamera.dd-shake-heavy,#stageCamera.dd-shake-crit,.dd-unit.dd-crit-flash,.dd-unit.dd-virtue-awaken,.dd-unit.dd-afflict-shudder,.dd-unit.dd-deathsdoor-pulse,.dd-kill-afterimage,.dd-unit.dd-cue-shield,.dd-unit.dd-cue-break,.dd-unit.dd-cue-bleed,.dd-unit.dd-cue-blight,#ddImpactVignette.vig-crit,#ddImpactVignette.vig-hurt,#ddImpactVignette.vig-virtue{animation:none!important;}}';

    var style = document.createElement('style');
    style.id = 'ddPuppetJuiceStyle';
    style.textContent = css;
    document.head.appendChild(style);
  }

  var shakeTimer = null;
  var spotlightTimer = null;
  var spotlightRecoverTimer = null;

  function clearSpotlightState() {
    try {
      var cam = document.getElementById('stageCamera');
      if (cam && cam.classList) {
        cam.classList.remove('dd-spotlight-zoom', 'dd-spotlight-recover', 'dd-shake-light', 'dd-shake-heavy', 'dd-shake-crit');
        if (cam.style) {
          cam.style.removeProperty('--dd-zoom-scale');
          cam.style.removeProperty('--dd-zoom-origin');
          if (!cam.classList.contains('action-focus')) cam.style.transform = '';
          cam.style.transformOrigin = '';
        }
      }
      var floor = document.getElementById('stageFloor');
      if (floor && floor.classList) floor.classList.remove('dd-dd-spotlight');
      var vig = document.getElementById('ddImpactVignette');
      if (vig && vig.classList) vig.classList.remove('vig-dd-spotlight', 'vig-dd-kill');
      var sb = document.getElementById('ddStoryboardBanner');
      if (sb && sb.parentNode) sb.parentNode.removeChild(sb);
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function showStoryboardBanner(skillLabel, tier) {
    try {
      var vp = document.getElementById('stageViewport');
      if (!vp) return null;
      var text = String(skillLabel || '').trim();
      if (!text && global.__DD_LAST_CAST_LABEL__ && (Date.now() - (global.__DD_LAST_CAST_LABEL__.ts || 0)) < 2500) {
        text = String(global.__DD_LAST_CAST_LABEL__.text || '').trim();
      }
      if (!text) {
        text = (tier === 'kill') ? '终结一击' : (tier === 'crit' ? '暴击破阵' : '战技释放');
      }
      var sb = document.getElementById('ddStoryboardBanner');
      if (!sb) {
        sb = document.createElement('div');
        sb.id = 'ddStoryboardBanner';
        vp.appendChild(sb);
      }
      var badge = (tier === 'kill') ? ' · [击杀]' : (tier === 'crit' ? ' · [暴击]' : '');
      sb.className = 'dd-storyboard-banner' + (tier === 'crit' ? ' is-crit' : (tier === 'kill' ? ' is-kill' : ''));
      sb.textContent = text + badge;
      var vpR = vp.getBoundingClientRect();
      var barBottom = vpR.top + 48;
      var bars = document.querySelectorAll('#dungeonTopBar, .stage-topbar');
      for (var i = 0; i < bars.length; i++) {
        var bcs = getComputedStyle(bars[i]);
        if (bcs.display === 'none' || bcs.visibility === 'hidden') continue;
        var br = bars[i].getBoundingClientRect();
        if (br.height > 0 && br.bottom > barBottom) barBottom = br.bottom;
      }
      var safeTop = Math.max(4, Math.round(barBottom - vpR.top + 4));
      sb.style.top = safeTop + 'px';
      return sb;
    } catch (_) {
      return null;
    }
  }

  function triggerTieredImpact(tier, targetEl, attackerEl, opts) {
    var spec = (typeof tier === 'string' && Object.prototype.hasOwnProperty.call(HITSTOP_TIERS, tier)) ? HITSTOP_TIERS[tier] : HITSTOP_TIERS.light;
    var spd = getSpeedMult();
    var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var holdMs = Math.max(220, Math.round((spec.holdMs || spec.freezeMs || 660) / spd));
    var unitScale = spec.unitScale || 1.22;
    var shakeMs = Math.max(80, Math.round(spec.shakeMs / spd));
    var recoverMs = Math.min(100, Math.max(60, Math.round(100 / spd)));

    var atkEl = attackerEl || null;
    if (!atkEl && typeof document !== 'undefined') {
      try { atkEl = document.querySelector('.dd-unit.clash-attacker'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    if (atkEl === targetEl) atkEl = null;

    if (targetEl && targetEl.classList) {
      if (targetEl._ddHitstopTimer) { clearTimeout(targetEl._ddHitstopTimer); targetEl._ddHitstopTimer = null; }
      if (targetEl._ddHoldRecoverTimer) { clearTimeout(targetEl._ddHoldRecoverTimer); targetEl._ddHoldRecoverTimer = null; }
      try {
        targetEl.classList.remove('dd-hit-platinum', 'dd-hit-burn', 'dd-hit-freeze', 'dd-hit-shock', 'dd-hit-void', 'dd-hitstop-freeze', 'dd-hit-knockback-r', 'dd-hit-knockback-l', 'dd-pose-hold-tgt-r', 'dd-pose-hold-tgt-l', 'dd-pose-hold-focus');
        void targetEl.offsetWidth;
        var elemKey = String((opts && opts.elem) || '').toLowerCase();
        var hitTintCls = (elemKey === 'burn' || elemKey === 'fire') ? 'dd-hit-burn'
          : ((elemKey === 'freeze' || elemKey === 'ice' || elemKey === 'frost') ? 'dd-hit-freeze'
          : ((elemKey === 'shock' || elemKey === 'lightning') ? 'dd-hit-shock'
          : ((elemKey === 'void' || elemKey === 'curse' || elemKey === 'shadow') ? 'dd-hit-void' : 'dd-hit-platinum')));
        targetEl.classList.add(hitTintCls, 'dd-pose-hold-focus');
        var freezeDurMs = (tier === 'kill') ? 72 : (tier === 'crit' ? 58 : (tier === 'heavy' ? 44 : 0));
        if (targetEl._ddFreezeTimer) { clearTimeout(targetEl._ddFreezeTimer); targetEl._ddFreezeTimer = null; }
        if (atkEl && atkEl._ddFreezeTimer) { clearTimeout(atkEl._ddFreezeTimer); atkEl._ddFreezeTimer = null; }
        if (freezeDurMs > 0 && !reduced) {
          targetEl.classList.add('dd-hitstop-freeze');
          if (atkEl && atkEl.classList) atkEl.classList.add('dd-hitstop-freeze');
          var _ft = setTimeout(function () {
            targetEl._ddFreezeTimer = null;
            if (atkEl) atkEl._ddFreezeTimer = null;
            try {
              targetEl.classList.remove('dd-hitstop-freeze');
              if (atkEl && atkEl.classList) atkEl.classList.remove('dd-hitstop-freeze');
            } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          }, Math.max(24, Math.round(freezeDurMs / spd)));
          targetEl._ddFreezeTimer = _ft;
          if (atkEl) atkEl._ddFreezeTimer = _ft;
        }
        if ((tier === 'crit' || tier === 'kill' || tier === 'rx_triple') && !reduced && typeof document !== 'undefined') {
          var flashOv = document.getElementById('combatFlashOverlay');
          if (flashOv && flashOv.classList) {
            flashOv.classList.add('dd-impact-frame');
            if (typeof window !== 'undefined' && typeof window.__DD_TRIGGER_IMPACT_FRAME__ === 'function') {
              try { window.__DD_TRIGGER_IMPACT_FRAME__(tier); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
            }
            setTimeout(function () { try { flashOv.classList.remove('dd-impact-frame'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, 56);
          }
        }
        setTimeout(function () { try { targetEl.classList.remove(hitTintCls); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, 95);
        if (!reduced) {
          var isHeroTgt = targetEl.classList.contains('hero-unit') || !!(targetEl.closest && targetEl.closest('#heroLine'));
          var holdTgtCls = isHeroTgt ? 'dd-pose-hold-tgt-l' : 'dd-pose-hold-tgt-r';
          if (targetEl.style) {
            targetEl.style.setProperty('--dd-hold-ms', holdMs + 'ms');
            targetEl.style.setProperty('--dd-focus-scale', String(unitScale));
          }
          targetEl.classList.add(holdTgtCls);
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      if (tier === 'crit' || tier === 'kill') {
        targetEl.classList.remove('dd-crit-flash');
        void targetEl.offsetWidth;
        targetEl.classList.add('dd-crit-flash');
      }
      targetEl._ddHitstopTimer = setTimeout(function () {
        targetEl._ddHitstopTimer = null;
        try {
          targetEl.classList.remove('dd-hitstop-freeze', 'dd-pose-hold-tgt-r', 'dd-pose-hold-tgt-l', 'dd-pose-hold-focus', 'dd-hit-knockback-r', 'dd-hit-knockback-l');
          if (targetEl.style) {
            targetEl.style.removeProperty('--dd-hold-ms');
            targetEl.style.removeProperty('--dd-focus-scale');
            targetEl.style.transform = '';
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }, holdMs);
      scheduleDriftReset(targetEl, Math.round((holdMs + recoverMs + 40) * spd));
    }

    if (atkEl && atkEl.classList) {
      if (atkEl._ddAtkHoldTimer) { clearTimeout(atkEl._ddAtkHoldTimer); atkEl._ddAtkHoldTimer = null; }
      try {
        atkEl.classList.remove('dd-pose-hold-atk-r', 'dd-pose-hold-atk-l', 'dd-pose-hold-focus');
        void atkEl.offsetWidth;
        atkEl.classList.add('dd-pose-hold-focus');
        if (!reduced) {
          var isHeroAtk = atkEl.classList.contains('hero-unit') || !!(atkEl.closest && atkEl.closest('#heroLine'));
          var holdAtkCls = isHeroAtk ? 'dd-pose-hold-atk-r' : 'dd-pose-hold-atk-l';
          if (atkEl.style) {
            atkEl.style.setProperty('--dd-hold-ms', holdMs + 'ms');
            atkEl.style.setProperty('--dd-focus-scale', String(unitScale));
          }
          atkEl.classList.add(holdAtkCls);
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      atkEl._ddAtkHoldTimer = setTimeout(function () {
        atkEl._ddAtkHoldTimer = null;
        try {
          atkEl.classList.remove('dd-pose-hold-atk-r', 'dd-pose-hold-atk-l', 'dd-pose-hold-focus');
          if (atkEl.style) {
            atkEl.style.removeProperty('--dd-hold-ms');
            atkEl.style.removeProperty('--dd-focus-scale');
            atkEl.style.transform = '';
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }, holdMs);
      scheduleDriftReset(atkEl, Math.round((holdMs + recoverMs + 40) * spd));
    }

    var cam = document.getElementById('stageCamera');
    if (cam && cam.classList && !reduced) {
      var zScale = (spec.zoomScale && spec.zoomScale > 1.0) ? spec.zoomScale : 1.0;
      if (zScale > 1.0) {
        var originX = 50;
        try {
          if (targetEl && targetEl.getBoundingClientRect && cam.getBoundingClientRect) {
            var cr = cam.getBoundingClientRect();
            var tr = targetEl.getBoundingClientRect();
            if (cr.width > 0 && tr.width > 0) {
              var relX = ((tr.left + tr.width * 0.5) - cr.left) / cr.width * 100;
              originX = Math.round(Math.max(30, Math.min(70, relX)));
            }
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (cam.style) {
          cam.style.setProperty('--dd-zoom-scale', String(zScale));
          cam.style.setProperty('--dd-zoom-origin', originX + '% 72%');
          cam.style.transformOrigin = originX + '% 72%';
        }
        cam.classList.remove('dd-spotlight-recover');
        cam.classList.add('dd-spotlight-zoom');
      }

      if (spec.spotlight) {
        var floor = document.getElementById('stageFloor');
        if (floor && floor.classList) floor.classList.add('dd-dd-spotlight');
        showStoryboardBanner(opts && opts.skillName, tier);
        var vp = document.getElementById('stageViewport');
        if (vp) {
          var vig = document.getElementById('ddImpactVignette');
          if (!vig) {
            vig = document.createElement('div');
            vig.id = 'ddImpactVignette';
            vig.setAttribute('aria-hidden', 'true');
            vp.appendChild(vig);
          }
          vig.classList.remove('vig-dd-spotlight', 'vig-dd-kill');
          void vig.offsetWidth;
          vig.classList.add(tier === 'kill' ? 'vig-dd-kill' : 'vig-dd-spotlight');
        }
      }

      cam.classList.remove('dd-shake-light', 'dd-shake-heavy', 'dd-shake-crit');
      void cam.offsetWidth;
      cam.classList.add(spec.shakeCls);
      if (shakeTimer) clearTimeout(shakeTimer);
      shakeTimer = setTimeout(function () {
        shakeTimer = null;
        try {
          cam.classList.remove('dd-shake-light', 'dd-shake-heavy', 'dd-shake-crit');
          if (!cam.classList.contains('dd-spotlight-zoom') && !cam.classList.contains('action-focus')) {
            cam.style.transform = '';
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }, shakeMs);

      if (zScale > 1.0 || spec.spotlight) {
        if (spotlightTimer) clearTimeout(spotlightTimer);
        if (spotlightRecoverTimer) clearTimeout(spotlightRecoverTimer);
        spotlightTimer = setTimeout(function () {
          spotlightTimer = null;
          try {
            cam.classList.remove('dd-spotlight-zoom', 'dd-shake-light', 'dd-shake-heavy', 'dd-shake-crit');
            cam.classList.add('dd-spotlight-recover');
            if (cam.style) cam.style.removeProperty('--dd-zoom-scale');
            var fl = document.getElementById('stageFloor');
            if (fl && fl.classList) {
              fl.classList.remove('dd-dd-spotlight');
              fl.querySelectorAll('.dd-pose-hold-focus').forEach(function (u) {
                u.classList.remove('dd-pose-hold-focus', 'dd-pose-hold-tgt-r', 'dd-pose-hold-tgt-l', 'dd-pose-hold-atk-r', 'dd-pose-hold-atk-l');
              });
            }
            var vg = document.getElementById('ddImpactVignette');
            if (vg && vg.classList) vg.classList.remove('vig-dd-spotlight', 'vig-dd-kill');
            var sbEnd = document.getElementById('ddStoryboardBanner');
            if (sbEnd && sbEnd.parentNode) sbEnd.parentNode.removeChild(sbEnd);
          } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          spotlightRecoverTimer = setTimeout(function () {
            spotlightRecoverTimer = null;
            clearSpotlightState();
          }, recoverMs);
        }, holdMs);
      }
    }
    return { tier: tier || 'light', holdMs: holdMs, zoomScale: (spec.zoomScale || 1.0), unitScale: unitScale, spotlight: !!spec.spotlight, recoverMs: recoverMs };
  }

  function spawnKillAfterimage(unitEl) {
    if (!unitEl || !unitEl.parentNode) return null;
    try {
      var ghost = document.createElement('div');
      ghost.className = 'dd-kill-afterimage';
      ghost.setAttribute('data-vfx-ts', String(Date.now()));
      if (unitEl.innerHTML) {
        var img = unitEl.querySelector && unitEl.querySelector('img');
        if (img && img.src) {
          var gImg = document.createElement('img');
          gImg.src = img.src;
          gImg.alt = '';
          gImg.style.cssText = 'width:100%;height:100%;object-fit:contain;pointer-events:none;';
          ghost.appendChild(gImg);
        }
      }
      unitEl.appendChild(ghost);
      // M6 Pillar 5: 6 rising soul-ember micro-particles (<= 520ms auto-cleanup, zero DOM leak)
      try {
        var emberColors = ['#a855f7', '#38bdf8', '#fde047', '#f472b6', '#c084fc', '#e2e8f0'];
        for (var ei = 0; ei < 6; ei++) {
          var em = document.createElement('span');
          em.className = 'dd-soul-ember';
          em.setAttribute('aria-hidden', 'true');
          em.setAttribute('data-vfx-ts', String(Date.now()));
          var ex = 24 + Math.round((ei / 5) * 52) + ((ei % 2 === 0) ? -4 : 4);
          var ey = 56 + (ei % 3) * 10;
          var dx = ((ei % 2 === 0) ? -1 : 1) * (8 + (ei * 3));
          em.style.cssText = 'left:' + ex + '%;top:' + ey + '%;--dx:' + dx + 'px;background:' + emberColors[ei % emberColors.length] + ';animation-delay:' + (ei * 24) + 'ms;';
          unitEl.appendChild(em);
          (function (node) {
            setTimeout(function () { try { if (node && node.parentNode) node.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, 520);
          })(em);
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      var lifeMs = Math.max(140, Math.round(400 / getSpeedMult()));
      setTimeout(function () {
        try { if (ghost.parentNode) ghost.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }, lifeMs);
      return ghost;
    } catch (_) {
      return null;
    }
  }

  var STATUS_CUE_MAP = { shield: 'dd-cue-shield', break: 'dd-cue-break', bleed: 'dd-cue-bleed', blight: 'dd-cue-blight' };
  function triggerStatusCue(unitEl, cueType) {
    if (!unitEl || !unitEl.classList) return false;
    var cls = (typeof cueType === 'string' && Object.prototype.hasOwnProperty.call(STATUS_CUE_MAP, cueType)) ? STATUS_CUE_MAP[cueType] : null;
    if (!cls) return false;
    unitEl.classList.remove('dd-cue-shield', 'dd-cue-break', 'dd-cue-bleed', 'dd-cue-blight');
    void unitEl.offsetWidth;
    unitEl.classList.add(cls);
    scheduleDriftReset(unitEl, 420);
    return true;
  }

  var _vigTimer = null;
  function triggerImpactVignette(kind) {
    try {
      var vp = document.getElementById('stageViewport');
      if (!vp) return false;
      var vig = document.getElementById('ddImpactVignette');
      if (!vig) {
        vig = document.createElement('div');
        vig.id = 'ddImpactVignette';
        vig.setAttribute('aria-hidden', 'true');
        vp.appendChild(vig);
      }
      vig.classList.remove('vig-crit', 'vig-hurt', 'vig-virtue', 'vig-phase2');
      void vig.offsetWidth;
      var vCls = kind === 'crit' ? 'vig-crit' : (kind === 'virtue' ? 'vig-virtue' : (kind === 'phase2' || kind === 'awaken' ? 'vig-phase2' : 'vig-hurt'));
      vig.classList.add(vCls);
      if (_vigTimer) clearTimeout(_vigTimer);
      var holdMs = (vCls === 'vig-phase2') ? 580 : 300;
      _vigTimer = setTimeout(function () {
        try { vig.classList.remove('vig-crit', 'vig-hurt', 'vig-virtue', 'vig-phase2'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }, Math.max(140, Math.round(holdMs / getSpeedMult())));
      return true;
    } catch (_) { return false; }
  }

  function resolveStatusCueFromUnit(u) {
    if (!u || typeof u !== 'object') return null;
    var st = u.statuses;
    var dots = Array.isArray(u.dots) ? u.dots : [];
    var elems = (u.elemStacks && typeof u.elemStacks === 'object') ? u.elemStacks : (u.elements && typeof u.elements === 'object' ? u.elements : null);
    var has = function (k) {
      if (st) {
        if (Array.isArray(st) && st.some(function (x) { return x && (x.id === k || x.type === k || x === k); })) return true;
        if (!Array.isArray(st) && Object.prototype.hasOwnProperty.call(st, k) && st[k] && (st[k] > 0 || st[k].turns > 0 || st[k].stacks > 0)) return true;
      }
      if (dots.some(function (d) { return d && d.type === k && (d.dur === undefined || d.dur > 0); })) return true;
      if (elems && Object.prototype.hasOwnProperty.call(elems, k) && Number(elems[k]) > 0) return true;
      return false;
    };
    if (Number(u.vulnerable) > 0 || has('vuln') || has('vulnerable') || has('armor_break') || has('sunder')) return 'break';
    if (has('bleed')) return 'bleed';
    if (has('blight') || has('poison')) return 'blight';
    if (Number(u.blockStacks || u.block) > 0 || has('block') || has('shield')) return 'shield';
    return null;
  }

  function triggerResolveAwakening(unitEl, isVirtue) {
    if (!unitEl || !unitEl.classList) return false;
    var cls = isVirtue ? 'dd-virtue-awaken' : 'dd-afflict-shudder';
    unitEl.classList.remove('dd-virtue-awaken', 'dd-afflict-shudder');
    void unitEl.offsetWidth;
    unitEl.classList.add(cls);
    scheduleDriftReset(unitEl, isVirtue ? 580 : 500);
    return true;
  }

  var TRANSIENT_CLASSES = [
    'hit-recoil', 'hit-recoil-crit', 'act-hurt-hero', 'act-dodge',
    'act-rush-hero', 'act-cast-hero', 'act-slam-hero', 'act-ranged-hero',
    'act-guard-hero', 'act-rush-enemy', 'act-cast-enemy', 'act-slam-enemy',
    'act-ranged-enemy', 'act-guard-enemy', 'act-pounce-enemy', 'act-roar-enemy',
    'act-move-fwd', 'act-move-back', 'act-move-fwd-enemy', 'act-move-back-enemy', 'walking-fwd', 'walking-back', 'clash-attacker', 'clash-target', 'clash-dim',
    'act-flurry-hero', 'act-execute-hero', 'act-throw-hero', 'act-retreat-hero',
    'act-detonate-hero', 'act-boss-ult-enemy', 'act-boss-phase2', 'act-support',
    'dd-crit-flash', 'dd-virtue-awaken', 'dd-afflict-shudder', 'dd-hitstop-freeze',
    'dd-cue-shield', 'dd-cue-break', 'dd-cue-bleed', 'dd-cue-blight',
    'dd-hit-platinum', 'dd-hit-knockback-r', 'dd-hit-knockback-l',
    'dd-pose-hold-tgt-r', 'dd-pose-hold-tgt-l', 'dd-pose-hold-atk-r', 'dd-pose-hold-atk-l', 'dd-pose-hold-focus'
  ];

  function scheduleDriftReset(el, baseMs) {
    if (!el) return;
    if (el._ddDriftTimer) { clearTimeout(el._ddDriftTimer); el._ddDriftTimer = null; }
    var dur = Math.max(160, Math.round(baseMs / getSpeedMult()));
    el._ddDriftTimer = setTimeout(function () { el._ddDriftTimer = null; resetUnitDrift(el); }, dur);
  }

  function resetUnitDrift(el) {
    if (!el || !el.classList) return;
    if (el.classList.contains('act-death-hero')) return;
    for (var i = 0; i < TRANSIENT_CLASSES.length; i++) {
      el.classList.remove(TRANSIENT_CLASSES[i]);
    }
    if (el.className && typeof el.className === 'string' && el.className.indexOf('dd-hero-atk-') !== -1) {
      el.className = el.className.replace(/\bdd-hero-atk-[a-z0-9_]+\b/g, '').replace(/\s{2,}/g, ' ').trim();
    }
    if (el.style) {
      if (el.style.transform) el.style.transform = '';
      if (el.style.left) el.style.left = '';
      if (el.style.top) el.style.top = '';
      if (el.style.transition) el.style.transition = '';
      if (el.style.opacity) el.style.opacity = '';
      if (el.style.filter) el.style.filter = '';
    }
    if (el.querySelectorAll) {
      var sf = typeof document !== 'undefined' && document.getElementById('stageFloor');
      if (sf && sf.classList) { sf.classList.remove('walking-fwd', 'walking-back'); }
      var wls = el.querySelectorAll('.dd-rig-walk-layer');
      for (var wi = 0; wi < wls.length; wi++) { if (wls[wi] && wls[wi].style) wls[wi].style.opacity = ''; }
      var stBars = el.querySelectorAll('.unit-statuses');
      for (var sti = 0; sti < stBars.length; sti++) { if (stBars[sti] && stBars[sti].style) { stBars[sti].style.top = ''; stBars[sti].style.bottom = ''; stBars[sti].style.transform = ''; } }
      var sub = el.querySelectorAll('.unit-sprite-wrap, .chibi4k-puppet, .chibi4k-rig, .unit-sprite');
      for (var si = 0; si < sub.length; si++) {
        if (sub[si] && sub[si].style) {
          if (sub[si].style.transform) sub[si].style.transform = '';
          if (sub[si].style.left) sub[si].style.left = '';
          if (sub[si].style.top) sub[si].style.top = '';
        }
      }
    }
  }

  function triggerLifecycle(unitEl, kind) {
    if (!unitEl || !unitEl.classList) return false;
    if (kind === 'attack') {
      unitEl.classList.add('act-rush-hero');
      scheduleDriftReset(unitEl, 620);
      return true;
    }
    if (kind === 'cast') {
      unitEl.classList.add('act-cast-hero');
      scheduleDriftReset(unitEl, 620);
      return true;
    }
    if (kind === 'hit') {
      unitEl.classList.add('hit-recoil');
      triggerTieredImpact('heavy', unitEl);
      scheduleDriftReset(unitEl, 620);
      return true;
    }
    if (kind === 'crit') {
      unitEl.classList.add('hit-recoil-crit');
      triggerTieredImpact('crit', unitEl);
      scheduleDriftReset(unitEl, 720);
      return true;
    }
    if (kind === 'death') {
      spawnKillAfterimage(unitEl);
      return true;
    }
    if (kind === 'virtue') return triggerResolveAwakening(unitEl, true);
    if (kind === 'affliction') return triggerResolveAwakening(unitEl, false);
    return false;
  }

  function resolveReactionJuiceSpec(rxOrUnit) {
    var key = '';
    if (typeof rxOrUnit === 'string') key = rxOrUnit;
    else if (rxOrUnit && typeof rxOrUnit === 'object') {
      key = String(rxOrUnit.rxId || rxOrUnit.id || rxOrUnit.lastReaction || (rxOrUnit.u && rxOrUnit.u.lastReaction) || '');
    }
    var isTriple = key.indexOf('rx3_') === 0;
    return {
      tier: isTriple ? 'triple' : 'dual',
      impactTier: isTriple ? 'crit' : 'heavy',
      vignette: isTriple ? 'crit' : null
    };
  }

  function init() {
    if (typeof window !== 'undefined' && window.__ddPuppetJuiceInit) return;
    if (typeof window !== 'undefined') window.__ddPuppetJuiceInit = true;
    try {
      injectStyles();

      document.addEventListener('animationend', function (ev) {
        try {
          var el = ev && ev.target;
          if (!el || !el.classList) return;
          if (el.classList.contains('dd-unit')) {
            if (
              el.classList.contains('hit-recoil') ||
              el.classList.contains('hit-recoil-crit') ||
              el.classList.contains('act-dodge') ||
              el.classList.contains('dd-crit-flash') ||
              el.classList.contains('dd-virtue-awaken') ||
              el.classList.contains('dd-afflict-shudder') ||
              el.classList.contains('dd-cue-shield') ||
              el.classList.contains('dd-cue-break') ||
              el.classList.contains('dd-cue-bleed') ||
              el.classList.contains('dd-cue-blight')
            ) {
              resetUnitDrift(el);
            }
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }, true);

      // Explicit DDEvents subscription (zero MutationObserver microtask starvation)
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('combat:support', function (ev) {
          if (ev && ev.el && ev.isBuff) triggerStatusCue(ev.el, 'shield');
        });
        global.DDEvents.on('combat:unit_lifecycle', function (ev) {
          if (ev && ev.el) triggerLifecycle(ev.el, ev.kind || 'spawn');
        });
        global.DDEvents.on('combat:boss_phase2', function (ev) {
          try { triggerBossPhase2Drama(ev || {}); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
          triggerTieredImpact('heavy', ev && ev.el ? ev.el : null);
        });
        global.DDEvents.on('combat:hit', function (ev) {
          var el = ev && ev.el;
          if (!el) return;
          var atkEl = (ev && ev.attackerEl) || null;
          var autoCue = resolveStatusCueFromUnit(ev && ev.u);
          if (autoCue) triggerStatusCue(el, autoCue);
          var isBossOrUlt = !!(ev.isUlt || ev.isBossSkill || (atkEl && atkEl.classList && atkEl.classList.contains('boss-unit')));
          if (ev.isCrit || isBossOrUlt) {
            triggerTieredImpact('crit', el, atkEl);
            triggerImpactVignette('crit');
          } else {
            var cam = document.getElementById('stageCamera');
            var isHeavy = !!(ev.isHeavy || (cam && cam.classList && cam.classList.contains('clash-heavy')));
            triggerTieredImpact(isHeavy ? 'heavy' : 'light', el, atkEl);
            if (el.classList && el.classList.contains('hero-unit')) triggerImpactVignette('hurt');
          }
        });
        global.DDEvents.on('combat:kill', function (ev) {
          var el = ev && ev.el;
          if (el && !el.getAttribute('data-afterimage-fired')) {
            el.setAttribute('data-afterimage-fired', '1');
            triggerTieredImpact('kill', el, (ev && ev.attackerEl) || null);
            spawnKillAfterimage(el);
          }
        });
        global.DDEvents.on('combat:reaction', function (ev) {
          try { var _mt = computeComboMomentumTier((ev && ev.combo) || 1, (ev && ev.reactionCount) || 1); if (ev && ev.el && _mt) ev.el.dataset.momentumTier = String(_mt.tier || ''); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
          var spec = resolveReactionJuiceSpec(ev);
          var tgtEl = (ev && ev.el) || null;
          if (!tgtEl && ev && ev.u && ev.u.uid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.u.uid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) tgtEl = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSel); }
          }
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          var rxTier = (ev && (ev.tier === 'triple' || (ev.req && ev.req.length >= 3))) ? 'triple' : 'dual';
          var feel = computeReactionImpactFeel(rxTier, !!(ev && ev.isCrit), !!(ev && (ev.isBoss || (ev.u && ev.u.tier === 'boss'))), { reducedMotion: reduced });
          var camEl = (typeof document !== 'undefined') ? document.getElementById('stageCamera') : null;
          if (camEl && camEl.style && camEl.style.setProperty) {
            camEl.style.setProperty('--dd-rx-shake', feel.shakePx + 'px');
            camEl.style.setProperty('--dd-rx-stop', feel.hitStopMs + 'ms');
          }
          if (!reduced) {
            triggerTieredImpact(spec.impactTier, tgtEl);
            if (spec.vignette) triggerImpactVignette(spec.vignette);
          }
        });
                global.DDEvents.on('combat:resolve', function (ev) {
          var el = (ev && ev.el) || null;
          if (!el && ev && ev.unitUid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.unitUid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) el = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSel); }
          }
          if (el) triggerResolveAwakening(el, !!ev.isVirtue);
        });
        global.DDEvents.on('combat:virtue_rally', function (ev) {
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) triggerImpactVignette('virtue');
        });
        global.DDEvents.on('combat:deaths_door_save', function (ev) {
          var tgtEl = (ev && ev.el) || null;
          if (!tgtEl && ev && ev.unitUid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.unitUid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) tgtEl = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSel); }
          }
          try { var _sv = resolveDeathsDoorSaveSpec(ev || {}); if (tgtEl && tgtEl.dataset && _sv) tgtEl.dataset.ddSave = String(_sv.label || 'SAVE'); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) {
            triggerTieredImpact('heavy', tgtEl);
            triggerImpactVignette('virtue');
            if (tgtEl) scheduleDriftReset(tgtEl, 640);
          }
        });
        global.DDEvents.on('combat:boss_telegraph_broken', function (ev) {
          var tgtEl = (ev && ev.el) || null;
          if (!tgtEl && ev && ev.targetUid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.targetUid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) tgtEl = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSel); }
          }
          if (tgtEl && tgtEl.dataset) tgtEl.dataset.telegraphBroken = String((ev && ev.telegraphId) || '1');
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) {
            triggerTieredImpact('crit', tgtEl);
            triggerImpactVignette('virtue');
            if (tgtEl) scheduleDriftReset(tgtEl, 680);
          }
        });
        global.DDEvents.on('combat:boss_telegraph', function (ev) {
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) triggerImpactVignette('hurt');
        });
        global.DDEvents.on('combat:unit_displaced', function (ev) {
          var tgtEl = (ev && ev.el) || null;
          if (!tgtEl && ev && ev.targetUid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.targetUid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) tgtEl = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSel); }
          }
          if (tgtEl && tgtEl.dataset) tgtEl.dataset.displaced = String((ev && ev.toRank) || '1');
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) {
            triggerTieredImpact('light', tgtEl);
            if (tgtEl) {
              scheduleDriftReset(tgtEl, 360);
              if (tgtEl.addEventListener) {
                var _onDispEnd = function () {
                  if (tgtEl._ddDriftTimer) { clearTimeout(tgtEl._ddDriftTimer); tgtEl._ddDriftTimer = null; }
                  resetUnitDrift(tgtEl);
                };
                tgtEl.addEventListener('animationend', _onDispEnd, { once: true });
              }
            }
          } else if (tgtEl) {
            resetUnitDrift(tgtEl);
          }
        });
        global.DDEvents.on('combat:deaths_door', function (ev) {
          try { var _ds = resolveDeathsDoorSaveSpec(ev || {}); if (ev && ev.el && _ds) ev.el.dataset.ddSave = String(_ds.label || ''); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
          var el = ev && ev.el;
          var cue = resolveCriticalDangerCue((ev && ev.u) || { deathsDoor: true }, ev && ev.torch);
          if (el && el.classList && cue.pulseCls) {
            el.classList.remove('dd-deathsdoor-pulse');
            void el.offsetWidth;
            el.classList.add(cue.pulseCls);
            scheduleDriftReset(el, 620);
          }
          if (cue.shakeTier) triggerTieredImpact(cue.shakeTier, el || null);
          if (cue.vignette) triggerImpactVignette(cue.vignette);
        });
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function resolveCriticalDangerCue(unit, torch) {
    var u = unit || null;
    if (u && !u.dead && (u.deathsDoor || (typeof u.hp === 'number' && u.hp <= 0))) {
      return { level: 'deaths_door', vignette: 'hurt', pulseCls: 'dd-deathsdoor-pulse', shakeTier: 'heavy' };
    }
    if (u && !u.dead && typeof u.stress === 'number' && u.stress >= 165) {
      return { level: 'heart_attack_risk', vignette: 'hurt', pulseCls: 'dd-afflict-shudder', shakeTier: 'light' };
    }
    if (typeof torch === 'number' && Number.isFinite(torch) && torch <= 25) {
      return { level: 'torch_blackout', vignette: 'hurt', pulseCls: '', shakeTier: 'light' };
    }
    return { level: 'safe', vignette: '', pulseCls: '', shakeTier: '' };
  }

  function computeComboMomentumTier(comboCount, reactionCount, opts) {
    var rawC = Number(comboCount);
    var rawR = Number(reactionCount);
    var combo = Number.isFinite(rawC) ? Math.max(0, Math.min(999, Math.floor(rawC))) : 0;
    var rx = Number.isFinite(rawR) ? Math.max(0, Math.min(999, Math.floor(rawR))) : 0;
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    var score = combo + rx * 2;
    var tier = 'calm';
    var color = '#94a3b8';
    var intensity = 1.0;
    var impactTier = 'light';
    var labelZh = '平稳节奏';
    var labelEn = 'Steady Pace';
    if (score >= 9) {
      tier = 'cataclysm';
      color = '#f43f5e';
      intensity = 1.45;
      impactTier = 'heavy';
      labelZh = '灾变超载';
      labelEn = 'Cataclysm Overdrive';
    } else if (score >= 5) {
      tier = 'overdrive';
      color = '#f59e0b';
      intensity = 1.28;
      impactTier = 'heavy';
      labelZh = '元素过载';
      labelEn = 'Elemental Overdrive';
    } else if (score >= 2) {
      tier = 'rising';
      color = '#38bdf8';
      intensity = 1.12;
      impactTier = 'light';
      labelZh = '连击升温';
      labelEn = 'Momentum Rising';
    }
    var badgeZh = '⚡ ' + labelZh + '（连击 ' + combo + ' · 反应 ' + rx + '）';
    var badgeEn = '⚡ ' + labelEn + ' (Combo ' + combo + ' · Rx ' + rx + ')';
    return {
      tier: tier,
      score: score,
      comboCount: combo,
      reactionCount: rx,
      color: color,
      intensity: intensity,
      impactTier: impactTier,
      labelZh: labelZh,
      labelEn: labelEn,
      badgeZh: badgeZh,
      badgeEn: badgeEn,
      badgeText: isEn ? badgeEn : badgeZh
    };
  }

  function resolveBossPhase2DramaSpec(payload, opts) {
    var p = (payload && typeof payload === 'object') ? payload : {};
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    var tier = 'high';
    if (global.DDVfxPerfGuard && typeof global.DDVfxPerfGuard.resolveVfxQualityTier === 'function') {
      try { tier = global.DDVfxPerfGuard.resolveVfxQualityTier(opts || {}).tier || 'high'; } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    var bossName = String(p.bossName || p.name || (isEn ? 'Boss' : '首领')).slice(0, 48);
    var allowShake = tier !== 'reduced' && tier !== 'low';
    return {
      bossName: bossName,
      qualityTier: tier,
      vignette: 'hurt',
      shakeTier: allowShake ? 'heavy' : 'none',
      hitstopMs: tier === 'reduced' ? 0 : (tier === 'low' ? 35 : 70),
      auraColor: '#dc2626',
      bannerZh: '🔥 ' + bossName + ' 进入二阶段狂暴！',
      bannerEn: '🔥 ' + bossName + ' enters Phase 2 Fury!',
      bannerText: isEn ? ('🔥 ' + bossName + ' enters Phase 2 Fury!') : ('🔥 ' + bossName + ' 进入二阶段狂暴！')
    };
  }

  function triggerBossPhase2Drama(payload, opts) {
    var spec = resolveBossPhase2DramaSpec(payload, opts);
    try {
      if (spec.vignette && typeof triggerImpactVignette === 'function') triggerImpactVignette(spec.vignette);
      if (typeof triggerImpactVignette === 'function') triggerImpactVignette('phase2'); if (spec.shakeTier !== 'none' && typeof triggerTieredImpact === 'function') triggerTieredImpact(spec.shakeTier);
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return spec;
  }

  function resolveDeathsDoorSaveSpec(payload, opts) {
    var p = (payload && typeof payload === 'object') ? payload : {};
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    var heroName = String(p.heroName || p.name || (isEn ? 'Hero' : '英雄')).slice(0, 48);
    return {
      heroName: heroName,
      vignette: 'virtue',
      pulseCls: 'dd-resolve-virtue',
      bannerZh: '✨ ' + heroName + ' 死门生还！意志不屈！',
      bannerEn: '✨ ' + heroName + ' resisted Death\'s Door!',
      bannerText: isEn ? ('✨ ' + heroName + ' resisted Death\'s Door!') : ('✨ ' + heroName + ' 死门生还！意志不屈！')
    };
  }


  function computeReactionImpactFeel(rxTier, isCrit, isBoss, opts) {
    var reduced = !!(opts && opts.reducedMotion);
    var tier = (rxTier === 'triple' || rxTier === 'dual') ? rxTier : 'hit';
    var baseStop = tier === 'triple' ? 88 : (tier === 'dual' ? 52 : (isCrit ? 36 : 0));
    var baseShake = tier === 'triple' ? 8 : (tier === 'dual' ? 5 : (isCrit ? 3 : 0));
    if (isBoss && baseStop > 0) baseStop = Math.min(100, baseStop + 10);
    if (isBoss && baseShake > 0) baseShake = Math.min(10, baseShake + 1);
    if (reduced) {
      return { tier: tier, hitStopMs: Math.min(20, Math.round(baseStop * 0.25)), shakePx: 0, flashAlpha: 0, flashColor: 'transparent', reducedMotion: true };
    }
    var color = tier === 'triple' ? '#ffd166' : (tier === 'dual' ? '#7bdff2' : (isCrit ? '#ff6b6b' : '#ffffff'));
    var alpha = tier === 'triple' ? 0.28 : (tier === 'dual' ? 0.18 : (isCrit ? 0.14 : 0));
    return { tier: tier, hitStopMs: baseStop, shakePx: baseShake, flashAlpha: alpha, flashColor: color, reducedMotion: false };
  }

  global.DDPuppetJuice = {
    HERO_CURVES: HERO_CURVES,
    HITSTOP_TIERS: HITSTOP_TIERS,
    LIFECYCLE_EVENTS: LIFECYCLE_EVENTS,
    triggerTieredImpact: triggerTieredImpact,
    clearSpotlightState: clearSpotlightState,
    spawnKillAfterimage: spawnKillAfterimage,
    triggerResolveAwakening: triggerResolveAwakening,
    triggerLifecycle: triggerLifecycle,
    triggerStatusCue: triggerStatusCue,
    triggerImpactVignette: triggerImpactVignette,
    resolveStatusCueFromUnit: resolveStatusCueFromUnit,
    resetUnitDrift: resetUnitDrift,
    resolveReactionJuiceSpec: resolveReactionJuiceSpec,
    resolveCriticalDangerCue: resolveCriticalDangerCue,
    computeComboMomentumTier: computeComboMomentumTier,
    resolveBossPhase2DramaSpec: resolveBossPhase2DramaSpec,
    triggerBossPhase2Drama: triggerBossPhase2Drama,
    resolveDeathsDoorSaveSpec: resolveDeathsDoorSaveSpec,
    computeReactionImpactFeel: computeReactionImpactFeel
  };

  var _cleanupJuice = function () { if (shakeTimer) { clearTimeout(shakeTimer); shakeTimer = null; } if (_vigTimer) { clearTimeout(_vigTimer); _vigTimer = null; } if (spotlightTimer) { clearTimeout(spotlightTimer); spotlightTimer = null; } if (spotlightRecoverTimer) { clearTimeout(spotlightRecoverTimer); spotlightRecoverTimer = null; } };
  if (typeof window.addEventListener === 'function') { window.addEventListener('beforeunload', _cleanupJuice); window.addEventListener('pagehide', _cleanupJuice); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_vfx_perf_guard.js === */
/* Overload Chibi-Dungeon — M05/W3-3/W3-POST/W4-4 Banana 3.0 VFX Matrix, Live SFX Pairing, 0% Occlusion & M03 Perf/Leak Guard
 * External zero-line mount for index.html. Zero backdrop-filter.
 * - Routes Elemental Resonance Detonations & W3-3/W4-4 Combat & Town Event Bursts to 512x512 Banana 3.0 WebP assets
 *   (burn, shock, blight/poison, bleed, freeze/ice, armor_sunder, resonance_cascade, bounty_seal,
 *    telegraph_counter, telegraph_unleashed, deaths_door_survive, camp_rest, ambush_alert, relic_forge, crit_execute)
 * - Bilingual ZH/EN live channel auto-triggering (#narrationBanner, #cPaneLog, #stageCalloutLayer) paired with Gate-6 DDAudioSfx cues
 * - Visible-host resolution: dungeon VFX mount on visible #stageViewport, town/forge VFX mount as fixed viewport overlay (never inside hidden #dungeonView)
 * - Strict Z-index layering: dungeon VFX bursts (z:48-50) sit below HP/stress bars (z:70), Boss HP bar (z:78), and callouts (z:88)
 * - Per-event 650ms anti-spam cooldown + automatic VFX DOM leak sweeper (TTL 1800ms -> 0 leaked nodes)
 * - Dual-viewport (390x844 portrait & 844x390 landscape) 0px horizontal overflow + >=44x44px touch target floor
 */
(function (global) {
  'use strict';
  var hasWindow = typeof window !== 'undefined';
  var hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_VFX_PERF_GUARD_LOADED__) return;
  if (hasWindow) window.__DD_VFX_PERF_GUARD_LOADED__ = true;

  var VFX_SELECTORS = '.vfx-img-burst, .vfx-impact-ring, .vfx-projectile, .dd-vfx-l1-halo, .dd-vfx-l3-spark, .dd-soul-ember, .cast-tag, .callout, .dd-callout, .dd-kill-afterimage, .dd-m5-float-num, .dd-sig-vfx';
  var _activeSigVfxNodes = [];
  var MAX_ACTIVE_SIG_VFX = 16;
  var _cachedAnimSpeed = { val: 1, ts: 0 };
  var MAX_TTL_MS = 1800;
  var EVENT_COOLDOWN_MS = 650;
  var lastEventTs = {};
  var lastBannerSig = '';
  var lastLogSig = '';

  var TOUCH_TARGET_SELECTORS = [
    '.q-btn', '.tab-btn', '.nav-tab', '.sk-btn', '.dd-skill-btn', '.dd-util-btn', '.bs-tab-btn',
    '.supply-btn', '.supply-item', '.corridor-btn', '.move-btn', '.m-hud-tab', '.mini-tab',
    '.eq-slot', '.eq-slot button', '.pd-slot',
    '#btnCloseGlossary', '#btnCloseSettings', '#btnCloseEquipScreen', '#btnCloseFullMap',
    '.dd-party-btn', '.dd-party-save-btn', '.dd-supply-preset-btn', '.dd-theme-toggle', '.dd-theme-chip', '.dd-bounty-btn'
  ];

  var DETONATE_VFX_MAP = {
    burn: 'vfx_detonate_burn',
    fire: 'vfx_detonate_burn',
    shock: 'vfx_detonate_shock',
    thunder: 'vfx_detonate_shock',
    blight: 'vfx_detonate_blight',
    poison: 'vfx_detonate_blight',
    bleed: 'vfx_detonate_bleed',
    freeze: 'vfx_detonate_freeze',
    ice: 'vfx_detonate_freeze',
    sunder: 'vfx_armor_sunder'
  };

  var EVENT_VFX_MAP = {
    resonance_cascade: 'vfx_resonance_cascade',
    bounty_seal: 'vfx_bounty_seal',
    telegraph_counter: 'vfx_telegraph_counter',
    telegraph_unleashed: 'vfx_telegraph_unleashed',
    deaths_door_survive: 'vfx_deaths_door_survive',
    armor_sunder: 'vfx_armor_sunder',
    camp_rest: 'vfx_camp_rest',
    ambush_alert: 'vfx_ambush_alert',
    relic_forge: 'vfx_relic_forge',
    crit_execute: 'vfx_crit_execute',
    trap_spring: 'vfx_trap_spring',
    curio_treasure: 'vfx_curio_treasure',
    bleed_blight_tick: 'vfx_bleed_blight_tick',
    victory_banner: 'vfx_victory_banner',
    stun_stars: 'vfx_stun_stars',
    guard_aegis: 'vfx_guard_aegis',
    boss_charge_omen: 'vfx_boss_charge_omen',
    retreat_smoke: 'vfx_retreat_smoke',
    stress_heal_halo: 'vfx_stress_heal_halo',
    torch_snuff_dark: 'vfx_torch_snuff_dark',
    torch_relight_flame: 'vfx_torch_relight_flame',
    boss_phase2_enrage: 'vfx_boss_phase2_enrage',
    deathblow_skull: 'vfx_deathblow_skull',
    scout_reveal: 'vfx_scout_reveal',
    hunger_check: 'vfx_hunger_check',
    sanctuary_upgrade: 'vfx_sanctuary_upgrade',
    overload_resonance_burst: 'vfx_overload_resonance_burst',
    relic_drop_legendary: 'vfx_relic_drop_legendary',
    party_wipe_eclipse: 'vfx_party_wipe_eclipse',
    hero_levelup_crest: 'vfx_hero_levelup_crest',
    debuff_mark_hex: 'vfx_debuff_mark_hex'
  };

  var EVENT_SFX_MAP = {
    resonance_cascade: 'resonance_burst',
    bounty_seal: 'bounty_complete',
    telegraph_counter: 'reaction',
    telegraph_unleashed: 'stress',
    deaths_door_survive: 'deaths_door',
    armor_sunder: 'crit',
    camp_rest: 'heal',
    ambush_alert: 'stress',
    relic_forge: 'forge',
    crit_execute: 'crit',
    trap_spring: 'hit',
    curio_treasure: 'bounty_complete',
    bleed_blight_tick: 'hit',
    victory_banner: 'victory',
    stun_stars: 'hit',
    guard_aegis: 'equip',
    boss_charge_omen: 'stress',
    retreat_smoke: 'dodge',
    stress_heal_halo: 'heal',
    torch_snuff_dark: 'stress',
    torch_relight_flame: 'heal',
    boss_phase2_enrage: 'boss_phase2',
    deathblow_skull: 'deaths_door',
    scout_reveal: 'bounty_complete',
    hunger_check: 'stress',
    sanctuary_upgrade: 'forge',
    overload_resonance_burst: 'resonance_burst',
    relic_drop_legendary: 'bounty_complete',
    party_wipe_eclipse: 'deaths_door',
    hero_levelup_crest: 'victory',
    debuff_mark_hex: 'stress'
  };

  function _hasOwn(obj, key) {
    return !!(obj && Object.prototype.hasOwnProperty.call(obj, key));
  }

  function resolveDetonateVfx(elem) {
    var k = String(elem || '').toLowerCase();
    return _hasOwn(DETONATE_VFX_MAP, k) ? DETONATE_VFX_MAP[k] : 'vfx_reaction';
  }

  function resolveEventVfx(eventKey) {
    var k = String(eventKey || '').toLowerCase();
    return _hasOwn(EVENT_VFX_MAP, k) ? EVENT_VFX_MAP[k] : null;
  }

  function playPairedSfx(eventKey) {
    try {
      var k = String(eventKey || '').toLowerCase();
      var sfxKey = _hasOwn(EVENT_SFX_MAP, k) ? EVENT_SFX_MAP[k] : null;
      if (sfxKey && global && global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
        return global.DDAudioSfx.playSfx(sfxKey);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function isElementVisible(el) {
    if (!el) return false;
    if (el.classList && el.classList.contains('hidden')) return false;
    try {
      if (hasWindow && window.getComputedStyle) {
        var st = window.getComputedStyle(el);
        if (st && (st.display === 'none' || st.visibility === 'hidden')) return false;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return true;
  }

  function resolveVisibleVfxHost(hostEl) {
    if (!hasDoc) return { host: null, fixed: false };
    if (hostEl && isElementVisible(hostEl)) return { host: hostEl, fixed: false };
    var dungeonView = document.getElementById('dungeonView');
    if (dungeonView && isElementVisible(dungeonView)) {
      var vp = document.getElementById('stageViewport');
      return { host: (vp && isElementVisible(vp)) ? vp : dungeonView, fixed: false };
    }
    return { host: document.body, fixed: true };
  }

  function spawnComposite3LayerAccents(host, isFixed, cx, cy, baseSz, accentColor, spd) {
    if (!hasDoc || !host) return null;
    try {
      var nowTs = String(Date.now());
      var speed = (spd && spd >= 1 && spd <= 4) ? spd : 1;
      var posMode = isFixed ? 'fixed' : 'absolute';
      var col = accentColor || '#facc15';
      // Strict mobile DOM cap: <= 3 active L1 halos, <= 18 active L3 sparks (anti-jank / Red Team gate)
      var existingHalos = document.querySelectorAll('.dd-vfx-l1-halo');
      if (existingHalos && existingHalos.length >= 3) {
        for (var hi = 0; hi <= existingHalos.length - 3; hi++) {
          try { if (existingHalos[hi] && existingHalos[hi].remove) existingHalos[hi].remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      }
      // Layer 1: Ground Perspective Halo (scaleY(0.38) flattened ellipse at character feet)
      var halo = document.createElement('div');
      halo.className = 'dd-vfx-l1-halo';
      halo.setAttribute('aria-hidden', 'true');
      halo.setAttribute('data-vfx-ts', nowTs);
      var haloW = Math.round(Math.max(54, Math.min(118, (baseSz || 80) * 1.12)));
      var haloY = Math.round(cy + Math.min(22, (baseSz || 80) * 0.24));
      halo.style.cssText = 'position:' + posMode + ';left:' + Math.round(cx) + 'px;top:' + haloY + 'px;width:' + haloW + 'px;height:' + haloW + 'px;--vfx-col:' + col + ';z-index:32;pointer-events:none;';
      host.appendChild(halo);
      setTimeout(function () { try { if (halo && halo.parentNode) halo.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, Math.max(180, Math.round(420 / speed)));

      // Layer 3: 7 Lightweight Pure-GPU Sparks / Slash Particles (<= 400ms auto-cleanup, zero DOM leak)
      var existingSparks = document.querySelectorAll('.dd-vfx-l3-spark');
      if (existingSparks && existingSparks.length >= 12) {
        for (var xi = 0; xi < existingSparks.length - 11; xi++) {
          try { if (existingSparks[xi] && existingSparks[xi].remove) existingSparks[xi].remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      }
      var sparkCount = 7;
      for (var si = 0; si < sparkCount; si++) {
        var sp = document.createElement('span');
        sp.className = 'dd-vfx-l3-spark';
        sp.setAttribute('aria-hidden', 'true');
        sp.setAttribute('data-vfx-ts', nowTs);
        var ang = (-65 + si * (130 / (sparkCount - 1)) + ((si % 2 === 0) ? 180 : 0)) * (Math.PI / 180);
        var dist = Math.round(26 + (si % 3) * 14);
        var tx = Math.round(Math.cos(ang) * dist);
        var ty = Math.round(Math.sin(ang) * dist * 0.65);
        var deg = Math.round(Math.atan2(ty, tx) * (180 / Math.PI));
        sp.style.cssText = 'position:' + posMode + ';left:' + Math.round(cx) + 'px;top:' + Math.round(cy) + 'px;--tx:' + tx + 'px;--ty:' + ty + 'px;--rot:' + deg + 'deg;--vfx-col:' + col + ';z-index:36;pointer-events:none;';
        host.appendChild(sp);
        (function (node) {
          setTimeout(function () { try { if (node && node.parentNode) node.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, Math.max(150, Math.round(400 / speed)));
        })(sp);
      }
      return { halo: halo, sparkCount: sparkCount };
    } catch (_) {
      return null;
    }
  }

  function spawnEventVfx(eventKey, hostEl) {
    var k = String(eventKey || '').toLowerCase();
    var name = resolveEventVfx(k);
    if (!name) return null;
    var spd = 1;
    if (hasDoc && typeof getComputedStyle === 'function') {
      try { var _sv = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--anim-speed')); if (isFinite(_sv) && _sv >= 1 && _sv <= 4) spd = _sv; } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    var now = Date.now();
    var coolMs = Math.max(140, Math.round(EVENT_COOLDOWN_MS / spd));
    if (lastEventTs[k] && (now - lastEventTs[k]) < coolMs) return null;
    lastEventTs[k] = now;

    playPairedSfx(k);
    if (!hasDoc) return { eventKey: k, asset: '../assets/dd_vfx/' + name + '.webp' };
    try {
      var target = resolveVisibleVfxHost(hostEl);
      var host = target.host;
      if (!host) return null;
      var img = document.createElement('img');
      img.className = 'vfx-img-burst big dd-event-vfx';
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      img.setAttribute('data-vfx-event', k);
      img.setAttribute('data-vfx-ts', String(now));
      img.onerror = function () { try { if (img && img.remove) img.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } };

      img.src = '../assets/dd_vfx/' + name + '.webp';
      var hRect = (host && host.getBoundingClientRect) ? host.getBoundingClientRect() : null;
      var hW = (hRect && hRect.width > 40) ? hRect.width : (window.innerWidth || 960);
      var hH = (hRect && hRect.height > 40) ? hRect.height : (window.innerHeight || 540);
      var topPad = 0;
      var absTopFloor = 0;
      try {
        var bars = [document.querySelector('.stage-topbar')];
        for (var bi = 0; bi < bars.length; bi++) {
          var bEl = bars[bi];
          if (bEl && bEl.getBoundingClientRect) {
            var bR = bEl.getBoundingClientRect();
            if (bR.height > 0 && bR.bottom > absTopFloor) absTopFloor = Math.ceil(bR.bottom) + 4;
            if (hRect && bR.bottom > hRect.top && bR.top < hRect.bottom) {
              topPad = Math.max(topPad, Math.ceil(bR.bottom - hRect.top) + 4);
            }
          }
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      var isNarrowMob = (window.innerWidth || 960) <= 640;
      var safeH = Math.max(72, hH - topPad);
      var maxSz = isNarrowMob ? 88 : 164;
      var minSz = isNarrowMob ? 64 : 104;
      var sz = Math.round(Math.max(minSz, Math.min(maxSz, Math.min(hW * (isNarrowMob ? 0.24 : 0.38), safeH * 0.52))));
      var minLocalTop = Math.round(topPad + sz * 0.52);
      var minFixedTop = Math.round(absTopFloor + sz * 0.52);
      var anchorAbsX = hRect ? (hRect.left + hW * 0.5) : ((window.innerWidth || 960) * 0.5);
      var anchorAbsY = hRect ? (hRect.top + topPad + safeH * 0.78) : ((window.innerHeight || 540) * 0.76);
      try {
        var unitEls = Array.prototype.slice.call(document.querySelectorAll('#stageViewport [data-unit-uid], #combatStage [data-unit-uid], .combat-stage .unit, .unit[data-unit-uid]')).filter(function (el) {
          if (!el || !el.getBoundingClientRect) return false;
          var r = el.getBoundingClientRect();
          return r.width > 8 && r.height > 8;
        });
        var combatLineY = null;
        if (unitEls.length > 0) {
          var ys = unitEls.map(function (el) { var r = el.getBoundingClientRect(); return r.top + r.height * 0.44; }).sort(function (a, b) { return a - b; });
          combatLineY = ys[Math.floor(ys.length / 2)];
          var xs = unitEls.map(function (el) { var r = el.getBoundingClientRect(); return r.left + r.width * 0.5; });
          anchorAbsX = xs.reduce(function (a, b) { return a + b; }, 0) / xs.length;
          anchorAbsY = combatLineY;
        }
        var pickedUnit = null;
        if (hostEl && hostEl.matches && hostEl.matches('[data-unit-uid], .unit')) pickedUnit = hostEl;
        if (!pickedUnit && unitEls.length > 0) {
          var isHeroEvt = /guard_aegis|stress_heal|deaths_door|hero_levelup|camp_rest/i.test(k);
          var isEnemyEvt = /crit_execute|stun_stars|armor_sunder|bleed_blight|debuff_mark|boss_charge|boss_phase2|telegraph_/i.test(k);
          pickedUnit = document.querySelector('.unit.hurt, .unit.hit-flash, [data-unit-uid].hurt, [data-unit-uid].hit-flash')
            || (isEnemyEvt ? document.querySelector('#enemyLine [data-unit-uid]:not(.dead), .enemy-side .unit:not(.dead)') : null)
            || (isHeroEvt ? document.querySelector('#heroLine [data-unit-uid].active-turn, #heroLine [data-unit-uid]:not(.dead), .hero-side .unit:not(.dead)') : null)
            || document.querySelector('[data-unit-uid].active-turn, .unit.active-turn');
        }
        if (pickedUnit && pickedUnit.getBoundingClientRect) {
          var pr = pickedUnit.getBoundingClientRect();
          if (pr.width > 8 && pr.height > 8) {
            anchorAbsX = pr.left + pr.width * 0.5;
            anchorAbsY = pr.top + pr.height * 0.44;
          }
        }
        if (combatLineY !== null) {
          anchorAbsY = Math.max(combatLineY - 20, Math.min(combatLineY + 20, anchorAbsY));
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      var posCss = '';
      if (target.fixed) {
        var fx = Math.round(Math.max(sz * 0.5 + 8, Math.min((window.innerWidth || 960) - sz * 0.5 - 8, anchorAbsX)));
        var fy = Math.round(Math.max(minFixedTop, Math.min((window.innerHeight || 540) - sz * 0.35, anchorAbsY)));
        posCss = 'position:fixed;left:' + fx + 'px;top:' + fy + 'px;z-index:34;';
      } else {
        var lx = Math.round(Math.max(sz * 0.5 + 8, Math.min(hW - sz * 0.5 - 8, anchorAbsX - (hRect ? hRect.left : 0))));
        var ly = Math.round(Math.max(minLocalTop, Math.min(hH - sz * 0.35, anchorAbsY - (hRect ? hRect.top : 0))));
        posCss = 'position:absolute;left:' + lx + 'px;top:' + ly + 'px;z-index:34;';
      }
      img.style.cssText = posCss + 'width:' + sz + 'px;height:' + sz + 'px;transform:translate(-50%,-50%);pointer-events:none;object-fit:contain;animation:ddEventVfxPop calc(0.68s / var(--anim-speed,1)) ease-out forwards;';
      try {
        var activeVfx = document.querySelectorAll('.dd-event-vfx');
        if (activeVfx && activeVfx.length >= 3) {
          for (var ai = 0; ai <= activeVfx.length - 3; ai++) {
            try { if (activeVfx[ai] && activeVfx[ai].remove) activeVfx[ai].remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          }
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      host.appendChild(img);
      try {
        var elemColor = /fire|burn|flame|explode|boss_phase2|overdrive/i.test(k) ? '#fb923c'
          : (/ice|frost|freeze|blizzard|stun/i.test(k) ? '#38bdf8'
          : (/heal|virtue|camp_rest|levelup|guard_aegis/i.test(k) ? '#34d399'
          : (/bleed|crit_execute|deaths_door|curse|debuff/i.test(k) ? '#f43f5e' : '#facc15')));
        spawnComposite3LayerAccents(host, target.fixed, target.fixed ? fx : lx, target.fixed ? fy : ly, sz, elemColor, spd);
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      setTimeout(function () { try { if (img && img.remove) img.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, Math.max(200, Math.round(680 / spd)));
      return img;
    } catch (_) {
      return null;
    }
  }

  function injectStyles() {
    if (!hasDoc || document.getElementById('ddVfxPerfGuardStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddVfxPerfGuardStyle';
    var touchGroup = TOUCH_TARGET_SELECTORS.join(',');
    style.textContent =
      '@keyframes ddEventVfxPop{0%{opacity:0;transform:translate(-50%,-50%) scale(.45);}24%{opacity:1;transform:translate(-50%,-50%) scale(1.08);}100%{opacity:0;transform:translate(-50%,-50%) scale(1.22);}}' +
      '.vfx-img-burst,.vfx-impact-ring,.vfx-projectile{pointer-events:none!important;z-index:48!important;}' +
      '.vfx-img-burst.big,.vfx-img-burst.crit-overlay{z-index:34!important;transform-origin:50% 42%!important;}#dungeonTopBar{position:relative;z-index:96!important;}#stageViewport{overflow:hidden!important;}' +
      '.vfx-img-burst.dd-event-vfx{pointer-events:none!important;}' +
      '.unit-bars,.dd-unit-bars,.dd-hp-bar,.dd-stress-bar,.unit-meta,.unit-name{position:relative;z-index:70!important;}' +
      '#bossHpBarWrap{z-index:92!important;}' +
      '.callout,.dd-callout,.float-callout,.cast-tag{z-index:82!important;pointer-events:none!important;}' +
      '@media (max-width:900px) and (min-height:451px){' +
        'html,body,#hamletView,#dungeonView,#equipScreenView{max-width:100vw!important;overflow-x:hidden!important;}' +
        touchGroup + '{min-height:44px;min-width:44px;box-sizing:border-box;}' +
        '#dungeonTopBar .q-btn,.top-bar .q-btn,#hamletTopBar .q-btn{min-height:32px!important;min-width:32px!important;padding:4px 8px!important;}' +
        '#btnCloseGlossary,#btnCloseSettings,#btnCloseEquipScreen,#btnCloseFullMap{padding:8px 14px!important;}' +
        '#btnHudPass,#btnHudMoveFwd,#btnHudMoveBack,#btnHudFlee{min-height:40px;min-width:40px;flex-shrink:0;}' +
        '#btnHudFlee{margin-left:8px!important;}' +
        '#settingsModal,#glossaryModal,#fullMapModal,#unitDetailModal,#confirmActionModal,#battleReportModal,#ddFeedbackModal{padding:8px!important;box-sizing:border-box!important;max-width:100vw!important;overflow-x:hidden!important;}' +
        '#settingsModal>* ,#glossaryModal>* ,#fullMapModal>* ,#unitDetailModal>* ,#confirmActionModal>* ,#battleReportModal>* ,#ddFeedbackModal>*{max-width:calc(100vw - 16px)!important;max-height:calc(100dvh - 16px)!important;overflow-y:auto!important;overflow-x:hidden!important;box-sizing:border-box!important;}' +
      '}' +
      '@media (max-width:420px){' +
        '#stageFloor .team-side{gap:2px!important;}' +
        '#stageFloor .dd-unit{width:clamp(48px,11.6vw,64px)!important;}' +
        '.stage-topbar{z-index:30!important;}#bossHpBarWrap{top:104px!important;}' +
      '}' +
      '@media (max-height:450px){' +
        'html,body,#hamletView,#dungeonView,#equipScreenView{max-width:100vw!important;overflow-x:hidden!important;}' +
        '#dungeonTopBar .q-btn,.top-bar .q-btn{min-height:44px!important;min-width:44px!important;padding:4px 8px!important;}' +
        '#hudSkillRow .dd-skill-btn,#hudSkillRow .dd-util-btn,#btnHudPass,#btnHudMoveFwd,#btnHudMoveBack,#btnHudFlee{min-height:44px!important;min-width:44px!important;padding:4px 6px!important;flex-shrink:1!important;}' +
        '#btnHudFlee{margin-left:6px!important;}' +
      '}' +
      '@media (prefers-reduced-motion:reduce){.dd-event-vfx,.vfx-img-burst,.vfx-impact-ring,.vfx-projectile{animation-duration:0.01ms!important;transition-duration:0.01ms!important;}}';
    document.head.appendChild(style);
  }

  function sweepLeakedVfx(forceAll) {
    if (!hasDoc) return 0;
    var removed = 0;
    try {
      var now = Date.now();
      var nodes = document.querySelectorAll(VFX_SELECTORS);
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        var ts = Number(el.getAttribute('data-vfx-ts') || '0');
        if (!ts) {
          el.setAttribute('data-vfx-ts', String(now));
          if (forceAll) {
            el.remove();
            removed++;
          }
        } else if (forceAll || (now - ts) >= MAX_TTL_MS) {
          el.remove();
          removed++;
        }
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return removed;
  }

  function matchLogEventKey(text) {
    if (!text) return null;
    if (/阶段预警释放|telegraph.*unleashed|phase.*unleashed/i.test(text)) return 'telegraph_unleashed';
    if (/预警打断|反制成功|铁壁护卫|telegraph.*counter|countered.*telegraph/i.test(text)) return 'telegraph_counter';
    if (/死门不屈|死门存活|death'?s?\s*door.*(resist|surviv)/i.test(text)) return 'deaths_door_survive';
    if (/护甲崩解|破甲碎盾|armor\s*sunder|sundered/i.test(text)) return 'armor_sunder';
    if (/超载共振.*5层|5\/5.*共振|超载满爆|共振满层|overload\s*resonance\s*burst|5\/5\s*cascade/i.test(text)) return 'overload_resonance_burst';
    if (/共振链爆|超载共振.*爆发|resonance\s*(cascade|burst)/i.test(text)) return 'resonance_cascade';
    if (/悬赏完成|深渊悬赏.*达成|bounty\s*complete/i.test(text)) return 'bounty_seal';
    if (/施放扎营技能|守夜平安|安然入眠|扎营休整|营火回复|camp\s*rest|campfire\s*heal/i.test(text)) return 'camp_rest';
    if (/夜间遭到怪物伏击|未布置守夜警戒|夜袭|伏击|突袭警报|night\s*ambush|ambushed!/i.test(text)) return 'ambush_alert';
    if (/强化成功|锻造成功|强化至\+|遗物淬炼|forged|enhanced\s*\+/i.test(text)) return 'relic_forge';
    if (/暴击处决|绝杀暴击|暴击.*(击杀|击败)|critical\s*(execut|kill|slay)|executed!/i.test(text)) return 'crit_execute';
    if (/机关陷阱|触发陷阱|踩中陷阱|trap\s*(spring|sprung|trigger|hit)|unresolved\s*trap/i.test(text)) return 'trap_spring';
    if (/奇物收获|奇物触发|奇物净化|宝箱开启|寻宝|curio\s*(treasure|loot|reward)|treasure\s*chest/i.test(text)) return 'curio_treasure';
    if (/流血伤害|剧毒伤害|瘟疫跳伤|流血\s*-\d+|剧毒\s*-\d+|bleed\s*(tick|dmg)|blight\s*(tick|dmg)|poison\s*tick/i.test(text)) return 'bleed_blight_tick';
    if (/战斗胜利|大获全胜|首领已倒下|凯旋|victory!|battle\s*won|boss\s*defeated/i.test(text)) return 'victory_banner';
    if (/眩晕|晕眩|震晕|stunned!|dazed!/i.test(text)) return 'stun_stars';
    if (/护卫反击|援护|反击姿态|架盾|guarded!|riposte!/i.test(text)) return 'guard_aegis';
    if (/首领狂暴二阶段|觉醒释放深渊威压|蓄力预警|boss\s*charge|phase\s*2\s*awak/i.test(text)) return 'boss_charge_omen';
    if (/成功脱离战斗|撤退修理损耗|战略撤退|escaped\s*from\s*battle|retreated!/i.test(text)) return 'retreat_smoke';
    if (/压力恢复|减压|理智恢复|压力\s*-\d+|安抚|振奋减压|stress\s*(heal|relie|reduc|-\d+)|sanity\s*restor/i.test(text)) return 'stress_heal_halo';
    if (/火把熄灭|陷入漆黑|完全黑暗|光照归零|torch\s*(snuff|extinguish|out)|pitch\s*black/i.test(text)) return 'torch_snuff_dark';
    if (/点燃火把|重燃火把|光照\s*\+\d+|\+\d+\s*torchlight|torch\s*relit/i.test(text)) return 'torch_relight_flame';
    if (/狂暴二阶段|进入二阶段|深渊狂暴|phase\s*2\s*enrag|boss\s*enrag/i.test(text)) return 'boss_phase2_enrage';
    if (/致死打击|死门陨落|英勇阵亡|deathblow!?|slain\s*at\s*death'?s?\s*door/i.test(text)) return 'deathblow_skull';
    if (/侦查成功|侦察成功|前路已揭示|地图已侦查|发觉前方|scout(ed|ing)?\s*(success|reveal|map)/i.test(text)) return 'scout_reveal';
    if (/饥饿检定|腹中饥饿|干粮消耗|需要进食|hunger\s*(check|pang)|starving/i.test(text)) return 'hunger_check';
    if (/圣所升级|建筑升级|铁匠铺升级|酒馆升级|修道院升级|马车升级|sanctuary\s*upgrad|facility\s*upgrad|building\s*upgrad/i.test(text)) return 'sanctuary_upgrade';
    if (/传说遗物|神话遗物|获得传说|掉落传说|传奇装备|legendary\s*(relic|drop|loot|item)|mythic\s*relic/i.test(text)) return 'relic_drop_legendary';
    if (/全军覆没|全队阵亡|小队全灭|团灭|远征失败|party\s*(wiped|wipe|defeated)|expedition\s*failed/i.test(text)) return 'party_wipe_eclipse';
    if (/决心等级提升|英雄升级|升至\s*Lv\.?\d+|等级提升|level\s*up!?|resolve\s*level\s*up/i.test(text)) return 'hero_levelup_crest';
    if (/被标记|猎杀标记|施加诅咒|陷入虚弱|破防标记|marked!|hexed!|cursed\s*mark/i.test(text)) return 'debuff_mark_hex';
    return null;
  }

  function maybeTriggerLogEventVfx(text) {
    var key = matchLogEventKey(text);
    if (!key) return null;
    return spawnEventVfx(key);
  }

  function checkBannerChannel() {
    if (!hasDoc) return;
    var banner = document.getElementById('narrationBanner');
    if (!banner || !banner.classList || !banner.classList.contains('show')) return;
    var txt = (banner.textContent || '').trim();
    if (!txt || txt === lastBannerSig) return;
    lastBannerSig = txt;
    maybeTriggerLogEventVfx(txt);
  }

  function checkLogPaneChannel() {
    if (!hasDoc) return;
    var pane = document.getElementById('cPaneLog');
    if (!pane) return;
    var sig = (pane.dataset && pane.dataset.logSig) || String(pane.childElementCount);
    if (!sig || sig === lastLogSig) return;
    lastLogSig = sig;
    var lastNode = pane.lastElementChild;
    var txt = lastNode ? (lastNode.textContent || '') : (pane.textContent || '');
    maybeTriggerLogEventVfx(txt);
  }

  var TACTICAL_CRESCENDOS = Object.freeze({
    boss_phase2: {
      id: 'boss_phase2',
      vfxKey: 'telegraph_unleashed',
      sfxKey: 'boss_roar',
      color: '#ef4444',
      labelZh: '⚠ BOSS 二阶段狂暴蓄力！',
      labelEn: '⚠ BOSS PHASE 2 UNLEASHED!',
      holdMs: 780
    },
    triple_reaction: {
      id: 'triple_reaction',
      vfxKey: 'rx_triple_burst',
      sfxKey: 'rx_triple',
      color: '#a855f7',
      labelZh: '⚡ 三元素终极反应引爆！',
      labelEn: '⚡ TRIPLE REACTION DETONATED!',
      holdMs: 820
    },
    deaths_door_save: {
      id: 'deaths_door_save',
      vfxKey: 'heal_burst',
      sfxKey: 'heal',
      color: '#22c55e',
      labelZh: '💚 死门逆转急救！',
      labelEn: "💚 DEATH'S DOOR SAVED!",
      holdMs: 680
    },
    virtue_awakening: {
      id: 'virtue_awakening',
      vfxKey: 'virtue_burst',
      sfxKey: 'virtue',
      color: '#f59e0b',
      labelZh: '✨ 决意觉醒 · 士气高涨！',
      labelEn: '✨ VIRTUE AWAKENED!',
      holdMs: 860
    }
  });

  function resolveCrescendoSpec(kind) {
    if (typeof kind !== 'string' || !Object.prototype.hasOwnProperty.call(TACTICAL_CRESCENDOS, kind)) return null;
    return TACTICAL_CRESCENDOS[kind];
  }

  function triggerTacticalCrescendo(kind, detail) {
    var spec = resolveCrescendoSpec(kind);
    if (!spec) return null;
    var spawnedVfx = false;
    try {
      if (hasDoc && typeof spawnEventVfx === 'function') {
        spawnedVfx = !!spawnEventVfx(spec.vfxKey);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    var playedSfx = false;
    try {
      if (global && global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
        var _curVoices = (typeof global.DDAudioSfx.getActiveVoices === 'function') ? global.DDAudioSfx.getActiveVoices() : 0;
        if (_curVoices < 12) global.DDAudioSfx.playSfx(spec.sfxKey);
        playedSfx = true;
      } else if (global && global.DDAudioSfx && typeof global.DDAudioSfx.play === 'function') {
        global.DDAudioSfx.play(spec.sfxKey);
        playedSfx = true;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    var customTitle = (detail && typeof detail.label === 'string' && detail.label.trim()) ? detail.label.trim() : null;
    return {
      kind: spec.id,
      vfxKey: spec.vfxKey,
      sfxKey: spec.sfxKey,
      color: spec.color,
      labelZh: customTitle || spec.labelZh,
      labelEn: customTitle || spec.labelEn,
      holdMs: spec.holdMs,
      spawnedVfx: spawnedVfx,
      playedSfx: playedSfx
    };
  }

  function init() {
    if (global && global.DDEvents && typeof global.DDEvents.on === 'function' && !init._sigBound) {
      init._sigBound = true;
      global.DDEvents.on('combat:sig_mechanic', function (p) { if (p && p.heroId) spawnHeroSigVfx(p.heroId, p); });
    }
    if (global.__ddVfxPerfGuardInit) return;
    global.__ddVfxPerfGuardInit = true;
    if (!hasDoc) return;
    try {
      injectStyles();

      // Explicit DDEvents subscription (zero MutationObserver)
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('vfx:callout', function (ev) {
          if (ev && ev.el) applyCalloutLaneOffset(ev.el, ev.unitUid || 'u', Date.now(), ev.opts);
        });
        global.DDEvents.on('perf:frame_samples', function (ev) {
          if (ev && Array.isArray(ev.samples)) evaluateFrameBudgetHealth(ev.samples, ev.opts);
        });
        global.DDEvents.on('banner:show', function (ev) {
          var txt = ev && ev.text ? String(ev.text).trim() : '';
          if (txt && txt !== lastBannerSig) { lastBannerSig = txt; maybeTriggerLogEventVfx(txt); }
        });
        global.DDEvents.on('log:add', function (ev) {
          var txt = ev && ev.msg ? String(ev.msg).trim() : '';
          if (txt) maybeTriggerLogEventVfx(txt);
        });
        global.DDEvents.on('combat:hit', function (ev) {
          if (ev && ev.isCrit) spawnEventVfx('crit_execute');
        });
        global.DDEvents.on('combat:boss_phase2', function (ev) {
          triggerTacticalCrescendo('boss_phase2', ev);
        });
        global.DDEvents.on('combat:boss_telegraph_broken', function (ev) {
          triggerTacticalCrescendo('boss_telegraph_broken', ev);
        });
        global.DDEvents.on('combat:reaction:triple', function (ev) {
          triggerTacticalCrescendo('triple_reaction', ev);
        });
        global.DDEvents.on('combat:deaths_door_save', function (ev) {
          triggerTacticalCrescendo('deaths_door_save', ev);
        });
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) sweepLeakedVfx(true);
      });

      var _lastTickMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      var _frameSamples = [];
      var sweepTimer = setInterval(function () {
        if (typeof document !== 'undefined' && document.hidden) return;
        sweepLeakedVfx(false);
        var nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        _frameSamples.push(Math.max(1, Math.min(200, (nowMs - _lastTickMs) / 60)));
        _lastTickMs = nowMs;
        if (_frameSamples.length >= 6) {
          if (global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('perf:frame_samples', { samples: _frameSamples.slice() });
          }
          _frameSamples.length = 0;
        }
      }, 1000);
      var _cleanupVfx = function () {
        clearInterval(sweepTimer);
        sweepLeakedVfx(true);
      };
      window.addEventListener('beforeunload', _cleanupVfx);
      window.addEventListener('pagehide', _cleanupVfx);
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function resolveVfxQualityTier(opts) {
    var o = (opts && typeof opts === 'object') ? opts : {};
    var reduced = false;
    if (typeof o.reducedMotion === 'boolean') {
      reduced = o.reducedMotion;
    } else if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      try { reduced = !!window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    if (reduced) {
      return { tier: 'reduced', maxConcurrentNodes: 2, allowScreenShake: false, allowCrescendo: false, particleScale: 0.25 };
    }
    var cores = Number(o.hardwareConcurrency != null ? o.hardwareConcurrency : (typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : 8));
    var mem = Number(o.deviceMemory != null ? o.deviceMemory : (typeof navigator !== 'undefined' ? navigator.deviceMemory : 8));
    var active = Number(o.activeNodes != null ? o.activeNodes : 0);
    if (!Number.isFinite(cores) || cores <= 0) cores = 4;
    if (!Number.isFinite(mem) || mem <= 0) mem = 4;
    if (!Number.isFinite(active) || active < 0) active = 0;

    if (cores <= 2 || mem <= 2 || active >= 18) {
      return { tier: 'low', maxConcurrentNodes: 6, allowScreenShake: false, allowCrescendo: true, particleScale: 0.55 };
    }
    if (cores <= 4 || mem <= 4 || active >= 10) {
      return { tier: 'medium', maxConcurrentNodes: 10, allowScreenShake: true, allowCrescendo: true, particleScale: 0.8 };
    }
    return { tier: 'high', maxConcurrentNodes: 16, allowScreenShake: true, allowCrescendo: true, particleScale: 1.0 };
  }

  function evaluateFrameBudgetHealth(frameSamplesMs, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    var samples = Array.isArray(frameSamplesMs)
      ? frameSamplesMs.map(Number).filter(function (v) { return Number.isFinite(v) && v > 0 && v < 1000; })
      : [];
    if (!samples.length) {
      return {
        sampleCount: 0,
        avgMs: 16.7,
        p95Ms: 16.7,
        avgFps: 60,
        droppedPct: 0,
        recommendedTier: 'high',
        shouldStepDown: false,
        summaryZh: '🎞️ 帧率预算：稳定 60 FPS（高画质）',
        summaryEn: '🎞️ Frame Budget: Stable 60 FPS (High)',
        summaryText: isEn ? '🎞️ Frame Budget: Stable 60 FPS (High)' : '🎞️ 帧率预算：稳定 60 FPS（高画质）'
      };
    }
    var sorted = samples.slice().sort(function (a, b) { return a - b; });
    var sum = 0, dropped = 0;
    for (var i = 0; i < sorted.length; i++) {
      sum += sorted[i];
      if (sorted[i] > 22) dropped++;
    }
    var avgMs = Math.round((sum / sorted.length) * 10) / 10;
    var p95Ms = Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] * 10) / 10;
    var avgFps = Math.min(120, Math.max(1, Math.round(1000 / Math.max(1, avgMs))));
    var droppedPct = Math.round((dropped / sorted.length) * 100);
    var recommendedTier = (p95Ms >= 36 || droppedPct >= 30) ? 'low' : ((p95Ms >= 24 || droppedPct >= 15) ? 'medium' : 'high');
    var shouldStepDown = recommendedTier !== 'high';
    var summaryZh = '🎞️ 帧率预算：均 ' + avgFps + ' FPS（p95 ' + p95Ms + 'ms · 掉帧 ' + droppedPct + '%）· 建议档位 ' + recommendedTier;
    var summaryEn = '🎞️ Frame Budget: Avg ' + avgFps + ' FPS (p95 ' + p95Ms + 'ms · Drops ' + droppedPct + '%) · Tier: ' + recommendedTier;
    return {
      sampleCount: sorted.length,
      avgMs: avgMs,
      p95Ms: p95Ms,
      avgFps: avgFps,
      droppedPct: droppedPct,
      recommendedTier: recommendedTier,
      shouldStepDown: shouldStepDown,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  var _calloutLaneMap = Object.create(null);
  function allocateCalloutLane(unitUid, nowMs, opts) {
    var uid = (typeof unitUid === 'string' && unitUid && unitUid !== '__proto__' && unitUid !== 'constructor') ? unitUid : '_global';
    var t = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var maxLanes = (opts && Number.isFinite(Number(opts.maxLanes))) ? Math.max(2, Math.min(6, Math.floor(Number(opts.maxLanes)))) : 4;
    var stepPx = (opts && Number.isFinite(Number(opts.stepPx))) ? Math.max(12, Math.min(40, Math.round(Number(opts.stepPx)))) : 22;
    var decayMs = (opts && Number.isFinite(Number(opts.decayMs))) ? Math.max(200, Math.min(2000, Math.round(Number(opts.decayMs)))) : 650;
    var mapKeys = Object.keys(_calloutLaneMap);
    if (mapKeys.length > 64) {
      for (var mk = 0; mk < mapKeys.length; mk++) {
        var arr = _calloutLaneMap[mapKeys[mk]];
        if (!Array.isArray(arr) || arr.every(function (ts) { return (t - ts) >= decayMs * 2; })) {
          delete _calloutLaneMap[mapKeys[mk]];
        }
      }
    }
    var slots = _calloutLaneMap[uid];
    if (!Array.isArray(slots) || slots.length !== maxLanes) {
      slots = new Array(maxLanes).fill(0);
      _calloutLaneMap[uid] = slots;
    }
    var chosen = 0;
    var oldestTime = Infinity;
    for (var i = 0; i < maxLanes; i++) {
      if (t - slots[i] >= decayMs) {
        chosen = i;
        break;
      }
      if (slots[i] < oldestTime) {
        oldestTime = slots[i];
        chosen = i;
      }
    }
    slots[chosen] = t;
    return { lane: chosen, offsetY: -chosen * stepPx, offsetX: (chosen % 2 === 0 ? -1 : 1) * Math.min(18, chosen * 6) };
  }


  var HERO_SIG_VFX_PRESETS = Object.freeze({
    ds_whale:         { id: 'sig_tide',     shape: 'ripple_ring',    color: '#18b6d4', evoColor: '#67e8f9', maxSizePx: 42, durationMs: 420 },
    gpt_dragon:       { id: 'sig_heat',     shape: 'ember_burst',    color: '#ff5a1f', evoColor: '#fde047', maxSizePx: 44, durationMs: 440 },
    claude_flame:     { id: 'sig_sunlit',   shape: 'solar_halo',     color: '#f5c542', evoColor: '#fff7cc', maxSizePx: 40, durationMs: 400 },
    gemini_cat:       { id: 'sig_twin',     shape: 'eclipse_arc',    color: '#8b7bff', evoColor: '#ffd166', maxSizePx: 40, durationMs: 380 },
    grok_vamp:        { id: 'sig_chalice',  shape: 'crimson_drop',   color: '#d91e41', evoColor: '#fb7185', maxSizePx: 38, durationMs: 420 },
    qwen_summon:      { id: 'sig_swarm',    shape: 'hex_ring',       color: '#6366f1', evoColor: '#a5b4fc', maxSizePx: 42, durationMs: 410 },
    llama_alpaca:     { id: 'sig_hexpact',  shape: 'rune_halo',      color: '#14b8a6', evoColor: '#99f6e4', maxSizePx: 40, durationMs: 420 },
    minimax_conch:    { id: 'sig_conch',    shape: 'sonar_wave',     color: '#fb923c', evoColor: '#fed7aa', maxSizePx: 42, durationMs: 420 },
    kimi_moon:        { id: 'sig_bounty',   shape: 'lunar_cross',    color: '#e2e8f0', evoColor: '#f8fafc', maxSizePx: 40, durationMs: 390 },
    glm_fox:          { id: 'sig_fox',      shape: 'fox_flame',      color: '#38bdf8', evoColor: '#bae6fd', maxSizePx: 40, durationMs: 400 },
    mistral_baguette: { id: 'sig_tempo',    shape: 'rapier_arc',     color: '#f59e0b', evoColor: '#fef08a', maxSizePx: 40, durationMs: 380 },
    mimo_jester:      { id: 'sig_encore',   shape: 'curtain_star',   color: '#ec4899', evoColor: '#fbcfe8', maxSizePx: 44, durationMs: 430 }
  });

  function spawnHeroSigVfx(heroId, opts) {
    var spec = Object.prototype.hasOwnProperty.call(HERO_SIG_VFX_PRESETS, heroId) ? HERO_SIG_VFX_PRESETS[heroId] : null;
    if (!spec) return { ok: false, reason: 'unknown_hero' };
    var evo = (opts && Number(opts.evoStage) > 0) ? Number(opts.evoStage) : 0;
    var color = evo > 0 ? spec.evoColor : spec.color;
    var accent = evo > 0 ? spec.color : spec.evoColor;
    var sizePx = Math.min(44, spec.maxSizePx);
    var spd = 1;
    var _nowSpd = Date.now();
    if (_nowSpd - _cachedAnimSpeed.ts < 500) {
      spd = _cachedAnimSpeed.val;
    } else if (hasDoc && typeof getComputedStyle === 'function') {
      try {
        var _sv = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--anim-speed'));
        if (isFinite(_sv) && _sv >= 1 && _sv <= 4) spd = _sv;
        _cachedAnimSpeed.val = spd;
        _cachedAnimSpeed.ts = _nowSpd;
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    var durMs = Math.max(160, Math.round(spec.durationMs / spd));
    if (!hasDoc) return { ok: true, id: spec.id, shape: spec.shape, color: color, accent: accent, sizePx: sizePx, durationMs: durMs, evo: evo };
    var dvCheck = document.getElementById('dungeonView');
    if (dvCheck && !isElementVisible(dvCheck)) {
      return { ok: true, id: spec.id, shape: spec.shape, color: color, accent: accent, sizePx: sizePx, durationMs: durMs, evo: evo, skippedHidden: true };
    }
    var host = (opts && opts.unitUid) ? document.querySelector('[data-unit-uid="' + opts.unitUid + '"] .unit-pedestal') : null;
    if (!host) { var _rv = resolveVisibleVfxHost(); host = _rv && _rv.host; }
    if (!host || typeof host.appendChild !== 'function') return { ok: true, id: spec.id, shape: spec.shape, color: color, accent: accent, sizePx: sizePx, durationMs: durMs, evo: evo };
    while (_activeSigVfxNodes.length >= MAX_ACTIVE_SIG_VFX) {
      var _oldSig = _activeSigVfxNodes.shift();
      if (_oldSig && _oldSig.parentNode) _oldSig.parentNode.removeChild(_oldSig);
    }
    var el = document.createElement('div');
    el.className = 'dd-sig-vfx dd-sig-' + spec.shape;
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('data-vfx-ts', String(Date.now()));
    el.setAttribute('data-evo', String(evo));
    el.setAttribute('data-sig-hero', heroId);
    if (el.style && el.style.setProperty) {
      el.style.setProperty('--sig-color', color);
      el.style.setProperty('--sig-accent', accent);
      el.style.setProperty('--sig-size', sizePx + 'px');
      el.style.setProperty('--sig-dur', durMs + 'ms');
    }
    host.appendChild(el);
    _activeSigVfxNodes.push(el);
    setTimeout(function () {
      var _idx = _activeSigVfxNodes.indexOf(el);
      if (_idx >= 0) _activeSigVfxNodes.splice(_idx, 1);
      if (el.parentNode) el.parentNode.removeChild(el);
    }, durMs + 40);
    return { ok: true, id: spec.id, shape: spec.shape, color: color, accent: accent, sizePx: sizePx, durationMs: durMs, evo: evo };
  }

  var api = {
    DETONATE_VFX_MAP: DETONATE_VFX_MAP,
    EVENT_VFX_MAP: EVENT_VFX_MAP,
    EVENT_SFX_MAP: EVENT_SFX_MAP,
    resolveDetonateVfx: resolveDetonateVfx,
    resolveEventVfx: resolveEventVfx,
    resolveVisibleVfxHost: resolveVisibleVfxHost,
    matchLogEventKey: matchLogEventKey,
    maybeTriggerLogEventVfx: maybeTriggerLogEventVfx,
    spawnEventVfx: spawnEventVfx,
      spawnComposite3LayerAccents: spawnComposite3LayerAccents,
    sweepLeakedVfx: sweepLeakedVfx,
    TACTICAL_CRESCENDOS: TACTICAL_CRESCENDOS,
    resolveCrescendoSpec: resolveCrescendoSpec,
    triggerTacticalCrescendo: triggerTacticalCrescendo,
    resolveVfxQualityTier: resolveVfxQualityTier,
    evaluateFrameBudgetHealth: evaluateFrameBudgetHealth,
    HERO_SIG_VFX_PRESETS: HERO_SIG_VFX_PRESETS,
    spawnHeroSigVfx: spawnHeroSigVfx,
    allocateCalloutLane: allocateCalloutLane,
    applyCalloutLaneOffset: function applyCalloutLaneOffset(el, unitUid, nowMs, opts) {
      var res = allocateCalloutLane(unitUid, nowMs, opts);
      if (el && el.style && el.style.setProperty) {
        el.style.setProperty('--co-x', res.offsetX + 'px');
        el.style.setProperty('--co-y', res.offsetY + 'px');
        el.style.setProperty('--dd-callout-dx', res.offsetX + 'px');
        el.style.setProperty('--dd-callout-dy', res.offsetY + 'px');
      }
      return res;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDVfxPerfGuard = api;

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_combat_tooltip.js === */
/* Overload Chibi-Dungeon — M12/W3-2 In-Combat Real Affix & Damage Formula Inspector
 * External zero-line mount for index.html. Zero backdrop-filter. Zero blocking modals.
 * Displays live computed damage/heal formula, rank/crit/acc, element combo hint,
 * and active Stage-1/Stage-2 branch doctrine + quirk/path affixes with full ZH/EN parity,
 * colorblind-safe prefixes, and keyboard focusin + 1-5 shortcut ergonomics.
 */
(function (global) {
  'use strict';
  function _isEnTip() {
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (typeof localStorage !== 'undefined') {
        var saved = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }
  function _unitName(u, fb) {
    if (!u) return fb || '';
    var en = _isEnTip();
    return String(en ? (u.en_name || u.en || u.name_en || u.zh_name || u.name || u.id || fb || '') : (u.zh_name || u.name || u.en_name || u.id || fb || ''));
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DD_COMBAT_TOOLTIP_LOADED__) return;
  window.__DD_COMBAT_TOOLTIP_LOADED__ = true;

  var SAVE_KEY = 'overload_dd_rpg_save_v1';

  var ELEM_LABELS_ZH = {
    burn: '🔥灼烧', fire: '🔥灼烧',
    freeze: '❄️冻结', ice: '❄️冻结',
    shock: '⚡感电', thunder: '⚡感电',
    poison: '☠️剧毒', blight: '☠️剧毒',
    bleed: '🩸流血',
    sunder: '🔨破甲',
    curse: '🔮衰变(诅咒)',
    void: '🌀虚空'
  };

  var ELEM_LABELS_EN = {
    burn: '🔥 Burn', fire: '🔥 Burn',
    freeze: '❄️ Freeze', ice: '❄️ Freeze',
    shock: '⚡ Shock', thunder: '⚡ Shock',
    poison: '☠️ Blight', blight: '☠️ Blight',
    bleed: '🩸 Bleed',
    sunder: '🔨 Sunder',
    curse: '🔮 Curse',
    void: '🌀 Void'
  };

  var _lastSkillId = null;

  function isEnglish() {
    try {
      if (global && global.G && typeof global.G.lang === 'string') {
        return global.G.lang === 'en';
      }
      if (global && (global.DD_LANG === 'en' || global.__DD_LANG__ === 'en')) return true;
      if (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) return true;
      if (typeof localStorage !== 'undefined' && localStorage.getItem('dd_lang') === 'en') return true;
      var ids = ['btnLangHamlet', 'btnLangEquip', 'btnLangStage'];
      for (var i = 0; i < ids.length; i++) {
        var btn = document.getElementById(ids[i]);
        if (btn && btn.textContent) {
          if (/(中文|中\s*$)/.test(btn.textContent.trim())) return true;
          if (/EN\s*$/i.test(btn.textContent.trim())) return false;
        }
      }
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed.lang === 'string') return parsed.lang === 'en';
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function injectStyles() {
    if (document.getElementById('ddCombatTooltipStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddCombatTooltipStyle';
    style.textContent =
      '#ddFormulaStrip{display:none;margin:4px 0 2px;padding:6px 10px;border-radius:10px;' +
      'background:#151126;border:1px solid rgba(167,139,250,0.45);color:#e7e0ff;' +
      'font:500 11.5px/1.42 system-ui,-apple-system,sans-serif;box-sizing:border-box;max-width:100%;}' +
      '#ddFormulaStrip.visible{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;}' +
      '.dd-fm-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:999px;' +
      'background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);font-size:11px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;}' +
      '.dd-fm-chip.dmg{border-color:rgba(250,204,21,0.45);color:#fde68a;font-weight:700;}' +
      '.dd-fm-chip.heal{border-color:rgba(74,222,128,0.45);color:#86efac;font-weight:700;}' +
      '.dd-fm-chip.branch{border-color:rgba(192,132,252,0.5);color:#e9d5ff;}' +
      '.dd-fm-chip.elem{border-color:rgba(56,189,248,0.45);color:#bae6fd;}' +
      '.dd-fm-chip.implicit{border-color:rgba(251,191,36,0.58);background:rgba(120,53,15,0.34);color:#fde68a;font-weight:700;}' +
      '#hudSkillRow [data-sk]:focus-visible{outline:2px solid #fde047;outline-offset:2px;}' +
      '.dd-unit.targetable{filter:drop-shadow(0 0 10px rgba(248,113,113,0.72));}' +
      '.dd-unit.ally-targetable{filter:drop-shadow(0 0 10px rgba(74,222,128,0.72));}' +
      '.dd-skill-btn.selected{box-shadow:0 0 0 2px #fde047,0 4px 12px rgba(250,204,21,0.38)!important;}';
    style.textContent += '.st-vfx-badge .st-emoji-ic{font-size:13px;line-height:1;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;}' +
    '#ddStatusHoverPop{position:fixed;z-index:10500;max-width:min(280px,calc(100vw - 16px));padding:8px 11px;border-radius:10px;background:#161028;border:1.5px solid rgba(250,204,21,0.72);color:#f8f5ff;font:600 12px/1.45 system-ui,-apple-system,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,0.78);pointer-events:auto;display:none;}#ddStatusHoverPop.visible{display:block;}#ddStatusHoverPop b{color:#fde047;font-size:12.5px;display:block;margin-bottom:3px;}#ddStatusHoverPop .dd-stp-desc{color:#e2dcf7;font-weight:500;font-size:11.5px;white-space:pre-line;}.st-vfx-badge,#unitDetailModal .detail-pill{cursor:help;}' +
    '#ddStatusHoverPop.visible{opacity:1;transform:translateY(0);}' +
    '#ddStatusHoverPop .dd-stp-desc{color:#d8ccf0;font-size:11px;margin-top:2px;}';
    style.textContent += '@keyframes ddTelePulse{0%,100%{filter:drop-shadow(0 0 8px rgba(245,158,11,0.55))}50%{filter:drop-shadow(0 0 16px rgba(239,68,68,0.92))}}' +
      '.dd-unit[data-telegraph="1"],.dd-unit.act-telegraph,.dd-unit.act-boss-phase2{animation:ddTelePulse 1.05s ease-in-out infinite;}' +
      '.dd-fm-chip.dd-telegraph-counter-chip{border-color:rgba(248,113,113,0.72);background:rgba(127,29,29,0.55);color:#fecaca;font-weight:700;}' +
      '@media (prefers-reduced-motion:reduce){.dd-unit[data-telegraph="1"],.dd-unit.act-telegraph,.dd-unit.act-boss-phase2{animation:none!important;}}';
    document.head.appendChild(style);
  }

  function _getLiveCombatState() {
    var g = global && global.G;
    if (g) {
      if (g.combat && typeof g.combat === 'object') return g.combat;
      if (g.exp && g.exp.activeCombat && typeof g.exp.activeCombat === 'object') return g.exp.activeCombat;
    }
    try {
      var raw = (typeof localStorage !== 'undefined' && localStorage.getItem) ? localStorage.getItem(SAVE_KEY) : null;
      if (raw) {
        var save = JSON.parse(raw);
        if (save && save.exp && save.exp.activeCombat) return save.exp.activeCombat;
      }
    } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    return null;
  }

  function findActiveHeroAndSkill(skillId) {
    try {
      var liveCs = _getLiveCombatState();
      var liveHeroes = (liveCs && Array.isArray(liveCs.heroes)) ? liveCs.heroes : ((global && global.G && Array.isArray(global.G.roster)) ? global.G.roster : null);
      if (liveHeroes) {
        for (var li = 0; li < liveHeroes.length; li++) {
          var lh = liveHeroes[li];
          var lskills = (lh && Array.isArray(lh.skills)) ? lh.skills : [];
          for (var lj = 0; lj < lskills.length; lj++) {
            if (lskills[lj] && lskills[lj].id === skillId) return { hero: lh, skill: lskills[lj] };
          }
        }
      }
      var raw = (typeof localStorage !== 'undefined' && localStorage.getItem) ? localStorage.getItem(SAVE_KEY) : null;
      if (raw) {
        var save = JSON.parse(raw);
        var roster = (save && Array.isArray(save.roster)) ? save.roster : [];
        var activeList = (save && save.exp && save.exp.activeCombat && Array.isArray(save.exp.activeCombat.heroes))
          ? save.exp.activeCombat.heroes
          : roster;
        for (var i = 0; i < activeList.length; i++) {
          var h = activeList[i];
          var skills = (h && Array.isArray(h.skills)) ? h.skills : [];
          for (var j = 0; j < skills.length; j++) {
            if (skills[j] && skills[j].id === skillId) {
              return { hero: h, skill: skills[j] };
            }
          }
        }
      }
      var db = global.DD_HEROES || [];
      for (var k = 0; k < db.length; k++) {
        var dh = db[k];
        var dsk = (dh && Array.isArray(dh.skills)) ? dh.skills : [];
        for (var m = 0; m < dsk.length; m++) {
          if (dsk[m] && dsk[m].id === skillId) return { hero: dh, skill: dsk[m] };
        }
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return null;
  }


  var ELEM_CANON = {
    burn: 'burn', fire: 'burn',
    freeze: 'freeze', ice: 'freeze',
    shock: 'shock', thunder: 'shock',
    poison: 'poison', blight: 'poison',
    bleed: 'bleed',
    sunder: 'sunder', armor_break: 'sunder',
    curse: 'curse',
    void: 'void'
  };

  function _extractSkillCanonElems(skill) {
    var out = [];
    if (!skill || typeof skill !== 'object') return out;
    var push = function (raw) {
      if (typeof raw !== 'string' || !raw) return;
      var k = raw.toLowerCase();
      var c = Object.prototype.hasOwnProperty.call(ELEM_CANON, k) ? ELEM_CANON[k] : null;
      if (c && out.indexOf(c) === -1) out.push(c);
    };
    push(skill.element);
    push(skill.elem);
    if (Array.isArray(skill.effects)) {
      for (var i = 0; i < skill.effects.length; i++) {
        var ef = skill.effects[i];
        if (ef && typeof ef === 'object') { push(ef.type); push(ef.elem); push(ef.element); }
      }
    }
    return out;
  }

  function resolveSkillReactionPreview(skill, enemies, forceEn) {
    var skElems = _extractSkillCanonElems(skill);
    if (!skElems.length) return null;
    var rxList = (global && Array.isArray(global.DD_REACTIONS)) ? global.DD_REACTIONS : [];
    if (!rxList.length) return null;
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var foeList = Array.isArray(enemies) ? enemies : (
      (global.G && global.G.expedition && global.G.expedition.combat && Array.isArray(global.G.expedition.combat.enemies))
        ? global.G.expedition.combat.enemies
        : []
    );
    var best = null;
    for (var i = 0; i < foeList.length; i++) {
      var foe = foeList[i];
      if (!foe || foe.dead || (typeof foe.hp === 'number' && foe.hp <= 0)) continue;
      if (Array.isArray(foe.elemOrder) && foe.elemOrder.length && global && typeof global.resolveOrderedReaction === 'function') {
        var ord = foe.elemOrder.slice();
        for (var se = 0; se < skElems.length; se++) {
          if (ord.indexOf(skElems[se]) === -1) ord.push(skElems[se]);
        }
        var ordMatch = global.resolveOrderedReaction(ord);
        if (ordMatch && (!best || ordMatch.req.length > best.req.length || (ordMatch.req.length === best.req.length && (ordMatch.mult || 0) > (best.mult || 0)))) {
          best = ordMatch;
          continue;
        }
      }
      var marks = Object.create(null);
      for (var se2 = 0; se2 < skElems.length; se2++) marks[skElems[se2]] = true;
      var _lookupCanon = function (rawKey) {
        if (!rawKey) return null;
        var lk = String(rawKey).toLowerCase();
        return Object.prototype.hasOwnProperty.call(ELEM_CANON, lk) ? ELEM_CANON[lk] : null;
      };
      var addFrom = function (src) {
        if (!src) return;
        if (Array.isArray(src)) {
          for (var k = 0; k < src.length; k++) {
            var item = src[k];
            if (item && typeof item === 'object' && typeof item.dur === 'number' && item.dur <= 0) continue;
            var key = typeof item === 'string' ? item : (item && (item.id || item.type || item.elem));
            var c = _lookupCanon(key);
            if (c) marks[c] = true;
          }
        } else if (typeof src === 'object') {
          var ks = Object.keys(src);
          for (var j = 0; j < ks.length; j++) {
            var v = src[ks[j]];
            if (v && (v === true || v > 0 || (typeof v === 'object' && (v.turns > 0 || v.stacks > 0 || v.dur > 0)))) {
              var c2 = _lookupCanon(ks[j]);
              if (c2) marks[c2] = true;
            }
          }
        }
      };
      addFrom(foe.statuses);
      addFrom(foe.elements);
      addFrom(foe.elemStacks);
      addFrom(foe.dots);
      addFrom(foe.marks);
      if (Object.keys(marks).length < 2) continue;

      for (var r = 0; r < rxList.length; r++) {
        var rx = rxList[r];
        if (!rx || !Array.isArray(rx.req) || !skElems.some(function (el) { return rx.req.indexOf(el) !== -1; })) continue;
        var ok = true;
        for (var q = 0; q < rx.req.length; q++) {
          if (!marks[rx.req[q]]) { ok = false; break; }
        }
        if (!ok) continue;
        // Triple-over-dual priority, then highest multiplier
        if (!best || rx.req.length > best.req.length || (rx.req.length === best.req.length && (rx.mult || 0) > (best.mult || 0))) {
          best = rx;
        }
      }
    }
    if (!best) return null;
    var isTriple = best.req.length === 3;
    var multTxt = Number(best.mult || 1).toFixed(2) + '×';
    return {
      id: best.id,
      name: best.name,
      nameEn: best.en || best.nameEn || best.name,
      tier: isTriple ? 'triple' : 'dual',
      mult: best.mult,
      req: best.req.slice(),
      text: en
        ? ('⚗️ [' + (isTriple ? 'TRIPLE RX' : 'RX READY') + '] ' + (best.en || best.nameEn || best.name) + ' (' + multTxt + ')')
        : ('⚗️ [' + (isTriple ? '三元素终极预告' : '可引爆反应') + '] ' + best.name + '（' + multTxt + '）')
    };
  }

  function computeSkillFormula(hero, sk, forceEn) {
    if (!sk || typeof sk !== 'object') return [];
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var fin = function (v, dft, lo, hi) {
      var n = Number(v);
      if (!Number.isFinite(n)) return dft;
      if (lo != null && n < lo) n = lo;
      if (hi != null && n > hi) n = hi;
      return n;
    };
    var skillLv = Math.max(1, Math.floor(fin(hero && hero.skillLv, 1, 1, 99)));
    var lvDmgPct = (skillLv - 1) * 10;
    var lvAccAdd = (skillLv - 1) * 3;

    var prog = (global.DDSystems && global.DDSystems.computeHeroProgressionMods)
      ? global.DDSystems.computeHeroProgressionMods(hero)
      : {};
    var evoKit = (global.DDSkillEvolution && global.DDSkillEvolution.resolveHeroKit)
      ? global.DDSkillEvolution.resolveHeroKit(hero)
      : null;
    var evoMods = (evoKit && evoKit.passive && evoKit.passive.mods) ? evoKit.passive.mods : {};

    var totalDmgPct = lvDmgPct + fin(prog.dmgPct, 0, -90, 500) + fin(evoMods.dmgPct, 0, -90, 500);
    var _liveCombat = (global.G && global.G.expedition && global.G.expedition.combat) ? global.G.expedition.combat : null;
    var _resCrit = (_liveCombat && Number(_liveCombat.resonanceChain || 0) >= 2)
      ? ((global.DDRetention && global.DDRetention.RESONANCE_CONFIG && typeof global.DDRetention.RESONANCE_CONFIG.tier1CritBonus === 'number') ? global.DDRetention.RESONANCE_CONFIG.tier1CritBonus : 3)
      : 0;
    var _torchCrit = 0;
    if (_liveCombat && global.DDSystems && typeof global.DDSystems.getTorchTier === 'function') {
      try {
        var _tt = global.DDSystems.getTorchTier(Number(_liveCombat.torch != null ? _liveCombat.torch : 75));
        if (_tt && typeof _tt.heroCrit === 'number') _torchCrit = _tt.heroCrit;
        else if (_tt && typeof _tt.crit === 'number') _torchCrit = _tt.crit;
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    var totalCrit = Math.round(fin(sk.crit, 0, -50, 100) + fin(prog.crit, 0, -50, 100) + fin(evoMods.crit, 0, -50, 100) + fin(_resCrit, 0, 0, 50) + fin(_torchCrit, 0, -50, 50));
    var totalAcc = Math.round(fin(sk.acc, 85, 0, 200) + lvAccAdd + fin(prog.acc, 0, -50, 100) + fin(evoMods.acc, 0, -50, 100));
    var totalHealPct = fin(prog.healPct, 0, -90, 500) + fin(evoMods.healPct, 0, -90, 500);

    var chips = [];
    var safeDmgMax = fin(sk.dmgMax, 0, 0, 99999);
    var safeDmgMin = fin(sk.dmgMin, safeDmgMax > 0 ? 1 : 0, 0, safeDmgMax || 99999);
    if (safeDmgMax > 0) {
      var mul = Math.max(0.2, 1 + totalDmgPct / 100);
      var estMin = Math.max(1, Math.round(Math.max(1, safeDmgMin) * mul));
      var estMax = Math.max(estMin, Math.round(Number(sk.dmgMax || 1) * mul));
      chips.push({
        cls: 'dmg',
        text: en
          ? ('📐 [DMG] ' + safeDmgMin + '–' + safeDmgMax + ' × ' + mul.toFixed(2) + ' ≈ ' + estMin + '–' + estMax + ' (ACC ' + totalAcc + ' · CRIT +' + totalCrit + '%)')
          : ('📐 [伤害] 基础 ' + safeDmgMin + '–' + safeDmgMax + ' × ' + mul.toFixed(2) + ' ≈ ' + estMin + '–' + estMax + '（精准 ' + totalAcc + ' · 暴击 +' + totalCrit + '%）')
      });
    } else if (sk.healMin || sk.healMax || sk.type === 'heal') {
      var hMul = Math.max(0.5, 1 + totalHealPct / 100);
      var hMin = Math.round(Number(sk.healMin || 6) * hMul);
      var hMax = Math.round(Number(sk.healMax || sk.healMin || 10) * hMul);
      chips.push({
        cls: 'heal',
        text: en
          ? ('💚 [HEAL] ' + hMin + '–' + hMax + ' (Bonus +' + totalHealPct + '%)')
          : ('💚 [治疗] ' + hMin + '–' + hMax + '（治疗加成 +' + totalHealPct + '%）')
      });
    } else {
      chips.push({
        cls: 'heal',
        text: en
          ? ('🛡️ [UTIL] Control / Buff (ACC ' + totalAcc + ')')
          : ('🛡️ [战术] 增益/控制（基础精准 ' + totalAcc + '）')
      });
    }

    var elemMap = en ? ELEM_LABELS_EN : ELEM_LABELS_ZH;
    var skCanonEls = _extractSkillCanonElems(sk).filter(function (k) { return !!elemMap[k]; });
    if (skCanonEls.length) {
      var elStr = skCanonEls.map(function (k) { return elemMap[k]; }).join(' + ');
      chips.push({
        cls: 'elem',
        text: en
          ? ('[ELEM] ' + elStr + ' · Pair w/ 2nd elem for Resonance')
          : ('[元素] ' + elStr + ' · 叠第2元素立即引爆共鸣')
      });
    }

    if (evoKit && evoKit.spec) {
      var specLabel = en ? (evoKit.spec.en || evoKit.spec.zh) : evoKit.spec.zh;
      var hk = evoKit.spec.branchHook || null;
      var cardKey = (hero && hero.id && typeof evoKit.branchIdx === 'number') ? (hero.id + '_' + evoKit.branchIdx) : '';
      var uniqCard = (global.DDSkillEvolution && global.DDSkillEvolution.HERO_STAGE1_UNIQUE_CARDS && cardKey)
        ? global.DDSkillEvolution.HERO_STAGE1_UNIQUE_CARDS[cardKey] : null;
      var loopLabel = (hk && hk.loopShort) ? hk.loopShort : (uniqCard ? uniqCard.loopShort : '');
      var tradeLabel = (hk && hk.tradeoffShort) ? hk.tradeoffShort : (uniqCard ? uniqCard.tradeoffShort : '');
      if (tradeLabel) loopLabel = loopLabel ? (loopLabel + ' · ' + tradeLabel) : tradeLabel;
      chips.push({
        cls: 'branch',
        text: '🌟 ' + specLabel + (loopLabel ? (' · ' + String(loopLabel).split(/[；;]/)[0]) : '')
      });
    }

    if (hero && hero.resolveState && (hero.resolveState.zh || hero.resolveState.en)) {
      var isVirtue = hero.resolveState.type === 'virtue';
      var rsName = en ? (hero.resolveState.en || hero.resolveState.zh) : hero.resolveState.zh;
      var rsDesc = en ? (hero.resolveState.descEn || hero.resolveState.desc || '') : (hero.resolveState.desc || '');
      chips.push({
        cls: 'branch',
        text: (isVirtue ? '✨ [+] ' : '💢 [!] ') + rsName + (rsDesc ? (': ' + rsDesc) : '')
      });
    }

    var _cdSt = [];
    if (sk.cooldown > 0) _cdSt.push(en ? ('⏳ CD ' + sk.cooldown) : ('⏳ 冷却 ' + sk.cooldown + ' 回合'));
    var _efs = Array.isArray(sk.effects) ? sk.effects : [];
    var _stMap = en
      ? { vulnerable: '🎯 Vulnerable', thorns: '🌵 Thorns', blind: '🙈 Blind', grievous: '💔 Grievous', haste: '⚡ Haste', slow: '🐌 Slow', block: '🛡️ Block', burn: '🔥 Burn', shock: '⚡ Shock', sunder: '🔨 Sunder', bleed: '🩸 Bleed', blight: '☠️ Blight', freeze: '❄️ Freeze', stun: '💫 Stun', mark: '🎯 Mark', void: '🌀 Void', curse: '🔮 Curse' }
      : { vulnerable: '🎯 易伤', thorns: '🌵 荆棘', blind: '🙈 致盲', grievous: '💔 重伤', haste: '⚡ 迅捷', slow: '🐌 缓速', block: '🛡️ 格挡', burn: '🔥 灼烧', shock: '⚡ 感电', sunder: '🔨 破甲', bleed: '🩸 流血', blight: '☠️ 中毒', freeze: '❄️ 冰冻', stun: '💫 眩晕', mark: '🎯 印记', void: '🌀 虚空', curse: '🔮 诅咒' };
    for (var ei = 0; ei < _efs.length; ei++) {
      var et = _efs[ei] && _efs[ei].type;
      if (et && _stMap[et] && _cdSt.indexOf(_stMap[et]) === -1) _cdSt.push(_stMap[et]);
    }
    if (_cdSt.length) chips.push({ cls: 'elem', text: _cdSt.join(' · ') });
    if (_liveCombat && Array.isArray(_liveCombat.enemies)) {
      var _hasChargingBoss = _liveCombat.enemies.some(function (enU) {
        return enU && enU.hp > 0 && Array.isArray(enU.statuses) && enU.statuses.some(function (st) { return st && st.type === 'boss_charge'; });
      });
      var _canInterruptCharge = _efs.some(function (ef) { return ef && (ef.type === 'stun' || ef.type === 'mark'); });
      if (_hasChargingBoss && _canInterruptCharge) {
        chips.unshift({
          cls: 'branch',
          text: en
            ? '[INTERRUPT] Breaks Boss Charge (-12% Max HP + Vulnerable 2T)'
            : '[破防打断] 可打断首领蓄力（12%最大生命反噬 + 2回合易伤）'
        });
      }
    }

    var rxPrev = resolveSkillReactionPreview(sk, null, en);
    if (rxPrev) chips.push({ cls: rxPrev.tier === 'triple' ? 'branch' : 'dmg', text: rxPrev.text });
    var impSum = formatUnitActiveImplicitsSummary(hero, en);
    if (impSum && impSum.text) {
      chips.push({ cls: 'implicit', text: impSum.text });
    }
    return chips;
  }

  function ensureStrip() {
    var existing = document.getElementById('ddFormulaStrip');
    if (existing) return existing;
    var descEl = document.getElementById('hudSkillDesc');
    if (!descEl || !descEl.parentNode) return null;
    var strip = document.createElement('div');
    strip.id = 'ddFormulaStrip';
    strip.setAttribute('role', 'status');
    strip.setAttribute('aria-live', 'polite');
    descEl.parentNode.insertBefore(strip, descEl.nextSibling);
    return strip;
  }

  function renderForSkill(skillId) {
    _lastSkillId = skillId;
    var strip = ensureStrip();
    if (!strip) return;
    var found = findActiveHeroAndSkill(skillId);
    if (!found) {
      strip.classList.remove('visible');
      return;
    }
    var chips = computeSkillFormula(found.hero, found.skill);
    strip.innerHTML = '';
    var _zhSan = function (s) {
      if (isEnglish() || !s) return s;
      return String(s).replace(/\+\s*(shock|burn|sunder|freeze|bleed|blight|poison|void|curse)\b/gi, function (_, k) {
        var m = { shock: '⚡感电', burn: '🔥灼烧', sunder: '🔨破甲', freeze: '❄️冰冻', bleed: '🩸流血', blight: '☠️中毒', poison: '☠️中毒', void: '🌀虚空', curse: '🔮诅咒' };
        return '+ ' + (m[k.toLowerCase()] || k);
      });
    };
    for (var i = 0; i < chips.length; i++) {
      if (chips[i] && chips[i].text) chips[i].text = _zhSan(chips[i].text);
      var sp = document.createElement('span');
      sp.className = 'dd-fm-chip ' + chips[i].cls;
      sp.textContent = chips[i].text;
      strip.appendChild(sp);
    }
    try {
      var _cs = _getLiveCombatState();
      var _enemies = (_cs && Array.isArray(_cs.enemies)) ? _cs.enemies.filter(function (e) { return e && !e.dead && !e.isCorpse; }) : [];
      var _bestRx = null;
      for (var _ei = 0; _ei < _enemies.length; _ei++) {
        var _pv = computeSkillHoverReactionPreview(found.skill, _enemies[_ei]);
        if (_pv && _pv.willTrigger) { _bestRx = _pv; break; }
        if (!_bestRx && _pv && (_pv.badgeText || _pv.hintText)) _bestRx = _pv;
      }
      var _rxTxt = _bestRx ? (_bestRx.badgeText || _bestRx.hintText || '') : '';
      if (_rxTxt) {
        var _rxSp = document.createElement('span');
        _rxSp.className = 'dd-fm-chip ' + (_bestRx.willTrigger ? 'rx-trigger' : 'rx-prime');
        _rxSp.textContent = _rxTxt;
        strip.appendChild(_rxSp);
      }
    } catch (_eRx) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eRx); }
    strip.classList.add('visible');
  }


  var TACTICAL_STATUS_HUD = Object.freeze({
    vulnerable: { key: 'vulnerable', icon: '🎯', vfx: 'vfx_status_debuff', zh: '易伤', en: 'Vulnerable', descZh: '受到的直接伤害 +25%', descEn: '+25% direct damage taken', mode: 'crest', tone: 'neg', prio: 79 },
    thorns:     { key: 'thorns',     icon: '🌵', vfx: 'vfx_status_riposte', zh: '荆棘', en: 'Thorns',     descZh: '受击时反弹 25% 直接伤害', descEn: 'Reflects 25% direct damage', mode: 'shield', tone: 'pos', prio: 77 },
    blind:      { key: 'blind',      icon: '🙈', vfx: 'vfx_status_debuff', zh: '致盲', en: 'Blind',      descZh: '攻击精准 -25', descEn: '-25 Accuracy on attacks', mode: 'crest', tone: 'ctrl', prio: 76 },
    grievous:   { key: 'grievous',   icon: '💔', vfx: 'vfx_status_bleed',  zh: '重伤', en: 'Grievous',   descZh: '受到的治疗量 -45%', descEn: '-45% healing received', mode: 'ring', tone: 'neg', prio: 75 },
    block:      { key: 'block',      icon: '🛡️', vfx: 'vfx_guard',         zh: '格挡', en: 'Block',      descZh: '消耗 1 层抵消 45% 直接伤害', descEn: 'Consumes 1 stack to cut direct dmg by 45%', mode: 'shield', tone: 'pos', prio: 81 },
    haste:      { key: 'haste',      icon: '⚡', vfx: 'vfx_status_buff',   zh: '迅捷', en: 'Haste',      descZh: '速度 +4', descEn: '+4 Speed', mode: 'crest', tone: 'pos', prio: 64 },
    slow:       { key: 'slow',       icon: '🐌', vfx: 'vfx_status_debuff', zh: '缓速', en: 'Slow',       descZh: '速度 -3', descEn: '-3 Speed', mode: 'crest', tone: 'ctrl', prio: 63 },
    hot:        { key: 'hot',        icon: '💚', vfx: 'vfx_status_buff',   zh: '持续治疗', en: 'Regen (HoT)', descZh: '每回合行动前按递减叠层恢复生命值', descEn: 'Restores HP at turn start with diminishing stack scaling', mode: 'ring', tone: 'pos', prio: 74 },
    sot:        { key: 'sot',        icon: '🕊️', vfx: 'vfx_status_buff',   zh: '持续减压', en: 'Calm (SoT)',  descZh: '每回合行动前按递减叠层舒缓压力，归零可解除折磨', descEn: 'Relieves stress at turn start; clears Affliction at 0 stress', mode: 'ring', tone: 'pos', prio: 73 }
  });

  var STAT_NAME_ZH = {
    dmg: '伤害', dmgPct: '伤害%', acc: '精准', crit: '暴击%', dodge: '闪避', prot: '护甲%',
    spd: '速度', maxHp: '生命上限', healPct: '治疗%', stressTakenPct: '承压%'
  };
  var STAT_NAME_EN = {
    dmg: 'DMG', dmgPct: 'DMG%', acc: 'ACC', crit: 'CRIT%', dodge: 'Dodge', prot: 'PROT%',
    spd: 'SPD', maxHp: 'Max HP', healPct: 'Heal%', stressTakenPct: 'Stress Taken%'
  };

  var STATUS_GLOSSARY = Object.freeze({
    deaths_door: { zh: '死门濒死', en: "Death's Door", descZh: '生命归零仍未阵亡，再受直接伤害将触发致死检定。', descEn: 'At 0 HP; any further direct damage triggers a Deathblow check.' },
    virtue:      { zh: '美德觉醒', en: 'Virtue',       descZh: '压力达100时触发美德，获得正向属性光环并降低承压。', descEn: 'Resolve tested positively; grants strong aura bonuses and stress relief.' },
    affliction:  { zh: '精神折磨', en: 'Affliction',   descZh: '压力过载陷入负面心理状态，可能影响属性或触发异常行为。', descEn: 'Overwhelmed by stress; suffers penalties and erratic behavior.' },
    stun:        { zh: '眩晕',     en: 'Stunned',      descZh: '跳过下一次行动回合，解除后获得临时抗晕缓冲。', descEn: 'Skips next turn; gains brief stun resistance afterward.' },
    charm:       { zh: '魅惑',     en: 'Charmed',      descZh: '心智受控，行动可能转向友军或跳过常规输出。', descEn: 'Mind-controlled; may turn against allies or lose control.' },
    stealth:     { zh: '潜行隐匿', en: 'Stealth',      descZh: '免疫敌方单体直接锁定（群体技能与反潜技能仍可命中）。', descEn: 'Cannot be directly targeted by single-target enemy skills (AoE still hits).' },
    riposte:     { zh: '反击架势', en: 'Riposte',      descZh: '受到敌方直接攻击时立即自动反击造成伤害。', descEn: 'Automatically counterattacks when hit by direct enemy attacks.' },
    guard:       { zh: '援护守护', en: 'Guarded',      descZh: '由守护者代为承受指向目标的单体直接攻击。', descEn: 'Protector intercepts incoming single-target direct attacks.' },
    mark:        { zh: '猎杀标记', en: 'Marked',       descZh: '成为集火目标，触发「对标记增伤」类技能的额外倍率。', descEn: 'Marked for focus fire; takes bonus damage from anti-mark skills.' },
    burn:        { zh: '灼烧',     en: 'Burn',         descZh: '每回合行动前受到持续火焰伤害，可触发元素引爆与反应。', descEn: 'Takes fire damage over time before acting; fuels elemental combos.' },
    bleed:       { zh: '流血',     en: 'Bleed',        descZh: '每回合行动前受到持续物理流血伤害（无视护甲）。', descEn: 'Takes bleed damage over time before acting (ignores PROT).' },
    blight:      { zh: '瘟疫剧毒', en: 'Blight',       descZh: '每回合行动前受到持续剧毒伤害，可叠加多层。', descEn: 'Takes blight poison damage over time; stacks across turns.' },
    freeze:      { zh: '冰霜冻结', en: 'Freeze',       descZh: '附着冰霜元素，降低行动节奏并可触发碎冰/超导反应。', descEn: 'Frost element aura; slows tempo and primes Shatter/Superconduct.' },
    shock:       { zh: '感电麻痹', en: 'Shock',        descZh: '附着雷电元素，易与火/冰/虚空触发连锁元素爆发。', descEn: 'Lightning aura; chains elemental reactions with Fire/Ice/Void.' },
    sunder:      { zh: '破甲碎盾', en: 'Sunder',       descZh: '削弱目标护甲防护，提升后续物理与直伤穿透收益。', descEn: 'Shreds target armor mitigation, boosting follow-up direct hits.' },
    void:        { zh: '虚空侵蚀', en: 'Void',         descZh: '附着虚空元素，可与雷/火/冰触发虚空坍缩与暗影反应。', descEn: 'Void aura; primes high-burst Void Collapse reactions.' },
    curse:       { zh: '诅咒厄运', en: 'Curse',        descZh: '附着诅咒印记，放大负面状态收益并削弱生存能力。', descEn: 'Curse mark amplifying debuffs and weakening survivability.' },
    buff:        { zh: '增益强化', en: 'Buffed',       descZh: '当前拥有正向属性增益效果。', descEn: 'Active positive stat modifiers.' },
    debuff:      { zh: '减益削弱', en: 'Debuffed',     descZh: '当前受到负向属性削弱效果。', descEn: 'Active negative stat penalties.' },
    clone:       { zh: '影分身',   en: 'Clone Echo',   descZh: '激活镜像分身期间，单体攻击自动追加一次额外分身连击并独立附着元素。', descEn: 'While active, single-target attacks trigger an extra clone follow-up hit.' },
    summon:      { zh: '召唤物',   en: 'Summons',      descZh: '场上存在协同作战的召唤单位，协助输出或分担火力。', descEn: 'Active summoned units assisting in combat.' },
    vulnerable:  TACTICAL_STATUS_HUD.vulnerable,
    thorns:      TACTICAL_STATUS_HUD.thorns,
    blind:       TACTICAL_STATUS_HUD.blind,
    grievous:    TACTICAL_STATUS_HUD.grievous,
    block:       TACTICAL_STATUS_HUD.block,
    haste:       TACTICAL_STATUS_HUD.haste,
    slow:        TACTICAL_STATUS_HUD.slow,
    hot:         TACTICAL_STATUS_HUD.hot,
    sot:         TACTICAL_STATUS_HUD.sot
  });

  var KEYWORD_GLOSSARY = [
    { match: ['分身追击', '影分身', 'Clone Echo'], zh: '分身追击', en: 'Clone Echo', descZh: '召唤镜像分身，持续期间单体攻击自动追加分身连击并独立触发元素附着。', descEn: 'Summons a mirror clone that follows up single-target attacks with bonus hits.' },
    { match: ['潜行隐匿', '潜行', 'Stealth'], zh: '潜行隐匿', en: 'Stealth', descZh: '进入隐匿状态，免疫敌方单体直接锁定（群体技能与反潜技能仍可命中）。', descEn: 'Immune to single-target enemy targeting (AoE and anti-stealth still hit).' },
    { match: ['穿甲', 'Armor Pierce'], zh: '无视护甲（穿甲）', en: 'Armor Pierce', descZh: '本次攻击无视目标护甲（PROT）减伤比例，对高甲重装怪与首领收益极高。', descEn: 'Ignores target Armor (PROT) damage reduction; strong vs armored elites/bosses.' },
    { match: ['虚空侵蚀', '虚空', 'Void'], zh: '虚空元素', en: 'Void Element', descZh: '为目标附着「虚空」元素，可与雷/火/冰触发虚空坍缩反应。', descEn: 'Applies Void element to trigger high-damage Void Collapse reactions.' },
    { match: ['破甲碎盾', '破甲', 'Sunder'], zh: '破甲', en: 'Sunder', descZh: '削弱目标护甲减伤，提高全队后续直接伤害。', descEn: 'Reduces target armor mitigation for stronger follow-up hits.' },
    { match: ['冰霜冻结', '冻结', 'Freeze'], zh: '冻结', en: 'Freeze', descZh: '附着冰霜元素，压制目标节奏并可与物理/雷/火触发元素反应。', descEn: 'Applies Frost element to slow tempo and trigger elemental combos.' },
    { match: ['感电麻痹', '感电', 'Shock'], zh: '感电', en: 'Shock', descZh: '附着雷电元素，易与其他元素连锁触发感电爆发。', descEn: 'Applies Lightning element for chained elemental burst reactions.' },
    { match: ['灼烧', 'Burn'], zh: '灼烧', en: 'Burn', descZh: '每回合行动前造成持续火焰伤害，可被「引爆灼烧」立即结算。', descEn: 'Fire DoT before target acts; can be detonated early.' },
    { match: ['流血', 'Bleed'], zh: '流血', en: 'Bleed', descZh: '每回合行动前造成持续流血伤害，无视护甲减免。', descEn: 'Bleed DoT before target acts; bypasses PROT.' },
    { match: ['瘟疫剧毒', '剧毒', 'Blight'], zh: '剧毒 / 瘟疫', en: 'Blight', descZh: '每回合行动前造成持续毒素伤害，可多层叠加。', descEn: 'Poison DoT before target acts; stacks over multiple turns.' },
    { match: ['衰变', 'Decay'], zh: '衰变', en: 'Decay', descZh: '持续侵蚀目标生命与恢复效率，压制高回复敌人。', descEn: 'Erodes vitality and recovery efficiency over time.' },
    { match: ['诅咒厄运', '诅咒', 'Curse'], zh: '诅咒', en: 'Curse', descZh: '附着诅咒印记，削弱目标抗性并强化负面状态联动。', descEn: 'Applies Curse mark weakening defenses and empowering debuff combos.' },
    { match: ['眩晕', 'Stun'], zh: '眩晕', en: 'Stun', descZh: '使目标跳过下一次行动回合（受目标晕抗影响）。', descEn: 'Target skips its next turn (checked against Stun Resist).' },
    { match: ['魅惑', 'Charm'], zh: '魅惑', en: 'Charm', descZh: '干扰目标心智，使其失控或转向攻击敌方同伴。', descEn: 'Charms target into erratic actions or attacking its own side.' },
    { match: ['对标记', '猎杀标记', '标记', 'Marked', 'Mark'], zh: '标记 / 对标记增伤', en: 'Mark / Bonus vs Marked', descZh: '标记目标，触发「对标记增伤」技能的额外伤害倍率。', descEn: 'Marks target to trigger bonus damage multipliers on anti-mark skills.' },
    { match: ['反击架势', '反击', 'Riposte'], zh: '反击架势', en: 'Riposte', descZh: '受到敌方直接攻击时立即自动反击还手。', descEn: 'Automatically strikes back when hit by direct attacks.' },
    { match: ['援护守护', '援护', 'Guarded', 'Guard'], zh: '援护守护', en: 'Guard', descZh: '代替受保护队友承受敌方单体直接攻击。', descEn: 'Intercepts incoming single-target direct attacks for the guarded ally.' },
    { match: ['吸血', 'Lifesteal'], zh: '吸血', en: 'Lifesteal', descZh: '按本次造成伤害的比例回复自身生命（受「重伤」-45%抑制）。', descEn: 'Restores HP based on damage dealt (reduced by 45% under Grievous).' },
    { match: ['净化DoT', '净化', 'Cure'], zh: '净化持续伤害', en: 'Cure DoTs', descZh: '立即清除目标身上的流血、剧毒与灼烧效果。', descEn: 'Cleanses active Bleed, Blight, and Burn effects.' },
    { match: ['驱散增益', '驱散', 'Purge'], zh: '驱散增益', en: 'Purge Buffs', descZh: '移除目标身上激活的正向属性增益效果。', descEn: 'Strips active positive stat buffs from the target.' },
    { match: ['窃取增益', 'Steal Buff'], zh: '窃取增益', en: 'Steal Buff', descZh: '剥离目标的一项正向增益并转移至自身。', descEn: 'Steals an active positive buff from the target to self.' },
    { match: ['引爆灼烧', 'Detonate'], zh: '引爆持续伤害', en: 'Detonate DoT', descZh: '立即提前结算目标剩余的持续伤害并造成爆发输出。', descEn: 'Instantly detonates remaining DoT ticks for burst damage.' },
    { match: ['对首领增伤', 'Boss'], zh: '对首领增伤', en: 'Bonus vs Boss', descZh: '攻击精英或首领单位时获得额外伤害倍率加成。', descEn: 'Deals bonus damage multiplier against Elite and Boss foes.' },
    { match: ['易伤', 'Vulnerable'], zh: '易伤', en: 'Vulnerable', descZh: '受到的直接伤害 +25%，并触发破甲易伤流派斩杀联动。', descEn: '+25% direct damage taken; triggers executioner doctrine bonuses.' },
    { match: ['荆棘', 'Thorns'], zh: '荆棘反伤', en: 'Thorns', descZh: '受到直接攻击时反弹 25% 伤害给攻击者（荆棘壁垒流派额外+35%反伤与护甲）。', descEn: 'Reflects 25% direct damage back to attacker (enhanced by Thorns Bulwark).' },
    { match: ['致盲', 'Blind'], zh: '致盲', en: 'Blind', descZh: '攻击精准 -25，提高目标攻击落空概率。', descEn: '-25 Accuracy on attacks, increasing miss chance.' },
    { match: ['重伤', 'Grievous'], zh: '重伤', en: 'Grievous', descZh: '受到的治疗与吸血回复量 -45%，克制回血与吸血目标。', descEn: '-45% healing and lifesteal received; counters regen/vampire foes.' },
    { match: ['格挡', 'Block'], zh: '格挡盾层', en: 'Block', descZh: '受到直接伤害时自动消耗 1 层，减免 45% 本次伤害（最多叠 4 层）。', descEn: 'Consumes 1 stack on hit to cut direct damage by 45% (max 4 stacks).' },
    { match: ['迅捷', 'Haste'], zh: '迅捷', en: 'Haste', descZh: '速度 +4，抢占回合先手并触发疾风流派追击收益。', descEn: '+4 Speed for earlier turn order and haste-doctrine synergy.' },
    { match: ['缓速', '迟缓', 'Slow'], zh: '缓速 / 迟缓', en: 'Slow', descZh: '速度 -3，延后目标出手顺序并触发致盲幻影增伤。', descEn: '-3 Speed, delaying target turn order and enabling mirage combos.' },
    { match: ['击退', 'Push'], zh: '击退', en: 'Push', descZh: '将目标向后排推动，打乱敌方近战站位。', descEn: 'Pushes target backward to disrupt enemy frontline ranks.' },
    { match: ['拉近', 'Pull'], zh: '拉近', en: 'Pull', descZh: '将后排目标拉至前排，使其暴露在近战火力下。', descEn: 'Pulls backline target forward into melee range.' },
    { match: ['打乱阵型', 'Shuffle'], zh: '打乱阵型', en: 'Shuffle', descZh: '随机重排敌方全体站位，瘫痪依赖固定站位的技能。', descEn: 'Randomizes enemy ranks to disrupt rank-locked skills.' },
    { match: ['召唤', 'Summon'], zh: '召唤', en: 'Summon', descZh: '召唤协助单位加入战斗，提供额外火力或战术效果。', descEn: 'Summons an allied unit to assist in combat.' },
    { match: ['斩杀赏金', '窃金', 'Gold'], zh: '赏金 / 窃金', en: 'Bounty / Steal Gold', descZh: '命中或击杀目标时额外掠夺金币收益。', descEn: 'Grants bonus gold on hit or kill.' },
    { match: ['增益强化', 'Buffed'], zh: '增益强化', en: 'Buffed', descZh: '当前激活正向属性增益，提升作战能力。', descEn: 'Active positive stat modifiers.' },
    { match: ['减益削弱', 'Debuffed'], zh: '减益削弱', en: 'Debuffed', descZh: '当前受到负向属性削弱。', descEn: 'Active negative stat penalties.' },
    { match: ['位移', 'Self Move'], zh: '自身位移', en: 'Self Reposition', descZh: '施放后调整自身在队伍中的前后站位，便于衔接下一回合技能。', descEn: 'Repositions the caster across party ranks to set up follow-up skills.' },
    { match: ['治疗', 'Heal'], zh: '生命治疗', en: 'Healing', descZh: '回复目标生命值（受施法者治疗加成与目标「重伤」-45%影响）。', descEn: 'Restores target HP (scaled by Heal% and reduced 45% by Grievous).' },
    { match: ['减压', 'Stress Heal'], zh: '压力恢复', en: 'Stress Relief', descZh: '降低目标压力值，预防 100 压力崩溃与 200 压力心脏病。', descEn: 'Reduces target stress to prevent 100-stress affliction and heart attacks.' },
    { match: ['伤害', 'DMG'], zh: '技能基础伤害', en: 'Base Damage', descZh: '技能基础伤害区间，实际伤害会叠加英雄攻击加成、暴击倍率、易伤与护甲减免。', descEn: 'Base skill damage range before ATK/DMG%, crit, Vulnerable, and PROT.' },
    { match: ['精准', 'ACC'], zh: '技能精准', en: 'Accuracy (ACC)', descZh: '命中率 = 技能精准 + 命中加成 - 目标闪避；「致盲」会降低 25 点精准。', descEn: 'Hit chance = Skill ACC + bonuses - target Dodge (Blind applies -25 ACC).' },
    { match: ['暴击', 'CRIT'], zh: '暴击率加成', en: 'Crit Chance', descZh: '暴击造成倍率伤害并降低全队压力。', descEn: 'Critical hits deal boosted damage and relieve party stress.' },
    { match: ['冷却', 'CD'], zh: '技能冷却', en: 'Cooldown', descZh: '施放后需等待指定回合数方可再次使用该技能。', descEn: 'Number of turns before this skill can be cast again.' },
    { match: ['压力', 'Stress'], zh: '压力影响', en: 'Stress Impact', descZh: '对目标或自身施加的压力变化；满 100 触发折磨/美德检定。', descEn: 'Stress change applied; reaching 100 triggers an Affliction/Virtue check.' },
    { match: ['全体敌人', '前排2人', '后排2人', 'All Foes', 'Front 2', 'Back 2'], zh: '群体目标范围', en: 'Multi-Target Scope', descZh: '同时命中范围内多名敌人，可穿透「潜行」限制。', descEn: 'Hits multiple enemies at once and bypasses single-target Stealth.' },
    { match: ['全体友军', '单体友军', 'All Allies', 'Ally'], zh: '友军目标范围', en: 'Ally Target Scope', descZh: '作用于指定友军或全队，用于治疗、护盾、增益或减压。', descEn: 'Targets an ally or the whole party for heals, shields, buffs, or stress relief.' },
    { match: ['滞空', '高空俯冲', 'Airborne'], zh: '滞空姿态', en: 'Airborne Stance', descZh: '进入空中姿态，免疫敌方近战直接锁定并强化俯冲/吐息变招。', descEn: 'Aerial stance that blocks enemy melee attacks and empowers dive/breath skills.' },
    { match: ['格区', '战术格区', '潮阵', '熔岩格', 'Tile Zone'], zh: '战场格区', en: 'Battlefield Tile Zone', descZh: '铺设在指定站位上的持续地面效果，单位滞留、移动或出招时自动触发。', descEn: 'Persistent floor effect on a rank that triggers on stay, move, or strike.' },
    { match: ['延迟雷', '延时炸弹', '定时炸弹', 'Delayed Bomb'], zh: '延迟雷 / 延时炸弹', en: 'Delayed Bomb', descZh: '附着在目标身上的倒计时炸弹，回合归零自动爆裂，或被推拉位移提前引爆。', descEn: 'Countdown bomb on a target; detonates at 0T or immediately when pushed/pulled.' },
    { match: ['连携', '灵魂链接', '双单位连携', 'Unit Link'], zh: '双单位连携', en: 'Unit Link', descZh: '将两名单位绑定为连携状态，按规则传导伤害、护盾或负面效果。', descEn: 'Binds two units together to share damage, shields, or debuffs.' },
    { match: ['姿态', '架势切换', 'Stance'], zh: '战斗姿态', en: 'Combat Stance', descZh: '切换单位专属姿态以改变技能形态或获得特殊防御特性（如滞空/反制架势）。', descEn: 'Shifts unit stance to transform skills or grant defensive traits.' },
    { match: ['二阶段质变', '二阶觉醒', '质变分支', 'Stage-2'], zh: '二阶段质变觉醒', en: 'Stage-2 Awakening', descZh: '在圣殿解锁的技能二阶质变或英雄分支机制，在特定战场条件触发质变效果。', descEn: 'Sanctuary Stage-2 skill or hero branch awakening triggered under tactical conditions.' },
    { match: ['单体', '自身', 'Single', 'Self'], zh: '技能作用范围', en: 'Target Scope', descZh: '限定技能作用于单个目标或施法者自身。', descEn: 'Restricts this skill to a single target or the caster.' }
  ];

  function formatModsBreakdown(mods, positive, en) {
    if (!Array.isArray(mods) || !mods.length) return '';
    var map = en ? STAT_NAME_EN : STAT_NAME_ZH;
    var items = [];
    for (var i = 0; i < mods.length; i++) {
      var m = mods[i];
      if (!m || typeof m.val !== 'number') continue;
      if (positive ? m.val <= 0 : m.val >= 0) continue;
      var sName = map[m.stat] || m.stat || (en ? 'Stat' : '属性');
      var sign = m.val > 0 ? '+' : '';
      var durTxt = (m.dur > 0) ? (en ? (' (' + m.dur + 'T)') : (' (剩' + m.dur + '回合)')) : '';
      var src = m.label ? (en ? (' [' + m.label + ']') : (' [' + m.label + ']')) : '';
      items.push(sName + ' ' + sign + m.val + durTxt + src);
    }
    return items.join('\n');
  }

  function appendTacticalStatuses(u, list) {
    if (!u || !Array.isArray(list)) return list;
    var keys = ['block', 'vulnerable', 'thorns', 'blind', 'grievous', 'haste', 'slow'];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var cnt = (k === 'block') ? (u.blockStacks || u.block || 0) : (u[k] || 0);
      if (cnt > 0) {
        var meta = TACTICAL_STATUS_HUD[k];
        if (meta && !list.some(function (x) { return x.key === k; })) {
          list.push(Object.assign({ cnt: cnt }, meta));
        }
      }
    }
    if (Array.isArray(u.hots) && u.hots.length && !list.some(function (x) { return x.key === 'hot'; })) {
      var hotStacks = u.hots.reduce(function (s, h) { return s + Math.max(1, Number(h.stacks || 1)); }, 0);
      var hotDescZh = u.hots.map(function (h) { return (h.label || '持续治疗') + ' ×' + (h.stacks || 1) + ' (剩' + (h.dur || 1) + '回合)'; }).join('\n');
      var hotDescEn = u.hots.map(function (h) { return (h.label || 'HoT') + ' x' + (h.stacks || 1) + ' (' + (h.dur || 1) + 'T)'; }).join('\n');
      list.push(Object.assign({}, TACTICAL_STATUS_HUD.hot, { cnt: hotStacks, descZh: hotDescZh, descEn: hotDescEn }));
    }
    if (Array.isArray(u.sots) && u.sots.length && !list.some(function (x) { return x.key === 'sot'; })) {
      var sotStacks = u.sots.reduce(function (s, h) { return s + Math.max(1, Number(h.stacks || 1)); }, 0);
      var sotDescZh = u.sots.map(function (h) { return (h.label || '持续减压') + ' ×' + (h.stacks || 1) + ' (剩' + (h.dur || 1) + '回合)'; }).join('\n');
      var sotDescEn = u.sots.map(function (h) { return (h.label || 'SoT') + ' x' + (h.stacks || 1) + ' (' + (h.dur || 1) + 'T)'; }).join('\n');
      list.push(Object.assign({}, TACTICAL_STATUS_HUD.sot, { cnt: sotStacks, descZh: sotDescZh, descEn: sotDescEn }));
    }
        // Enrich all active statuses with glossary descriptions + exact buff/debuff modifier details
    for (var j = 0; j < list.length; j++) {
      var st = list[j];
      if (!st || !st.key) continue;
      if (st.key === 'buff') {
        var bZh = formatModsBreakdown(u.mods, true, false);
        var bEn = formatModsBreakdown(u.mods, true, true);
        st.descZh = bZh || STATUS_GLOSSARY.buff.descZh;
        st.descEn = bEn || STATUS_GLOSSARY.buff.descEn;
      } else if (st.key === 'debuff') {
        var dZh = formatModsBreakdown(u.mods, false, false);
        var dEn = formatModsBreakdown(u.mods, false, true);
        st.descZh = dZh || STATUS_GLOSSARY.debuff.descZh;
        st.descEn = dEn || STATUS_GLOSSARY.debuff.descEn;
      } else if (!st.descZh || !st.descEn) {
        var g = (typeof st.key === 'string' && Object.prototype.hasOwnProperty.call(STATUS_GLOSSARY, st.key)) ? STATUS_GLOSSARY[st.key] : null;
        if (g) {
          if (!st.descZh) st.descZh = g.descZh;
          if (!st.descEn) st.descEn = g.descEn;
        }
      }
      var _ek = st.key === 'blight' ? 'poison' : st.key;
      if (u.elemStacks && u.elemStacks[_ek] > 0) {
        var _stCnt = Math.min(8, Math.max(1, Math.floor(Number(u.elemStacks[_ek]) || 1)));
        var _effMul = _stCnt <= 1 ? 1 : (_stCnt <= 4 ? (1 + (_stCnt - 1) * 0.5) : (2.5 + (_stCnt - 4) * 0.25));
        var _isAnc = Array.isArray(u.elemOrder) && u.elemOrder[0] === _ek;
        var _zhAdd = '（当前 ' + _stCnt + ' 层 · 递减生效 ' + _effMul + '×' + (_isAnc ? ' · ★先手锚点' : '') + '）';
        var _enAdd = ' (' + _stCnt + ' stacks · ' + _effMul + 'x eff' + (_isAnc ? ' · ★Anchor' : '') + ')';
        if (st.descZh && st.descZh.indexOf('递减生效') === -1) st.descZh += _zhAdd;
        if (st.descEn && st.descEn.indexOf('stacks ·') === -1) st.descEn += _enAdd;
      }
    }
    return list;
  }

  function resolveSetTooltip(setIdOrText) {
    var db = (typeof window !== 'undefined' && window.DD_SET_BY_ID) ? window.DD_SET_BY_ID : null;
    if (!db || !setIdOrText) return null;
    var s = db[setIdOrText];
    if (!s) {
      var keys = Object.keys(db);
      for (var i = 0; i < keys.length; i++) {
        var cand = db[keys[i]];
        if (cand && cand.zh && setIdOrText.indexOf(cand.zh) !== -1) { s = cand; break; }
      }
    }
    if (!s) return null;
    var _enSet = isEnglish();
    var title = '🛡️ ' + (_enSet ? (s.en || s.zh || s.id) : (s.zh || s.id)) + (_enSet ? (s.regionEn ? ' · ' + s.regionEn : '') : (s.regionZh ? ' · ' + s.regionZh : ''));
    var desc = (_enSet ? (s.enDesc || s.descEn || s.desc) : s.desc) || '';
    if (!desc) {
      var parts = [];
      if (s.b2) parts.push(_enSet ? '2pc: Stat Bonus Active' : '2件：已激活属性加成');
      if (s.b4) parts.push(_enSet ? '4pc: Mid-Tier Set Resonance' : '4件：中阶套装共鸣');
      if (s.b6) parts.push(_enSet ? '6pc: Ultimate Set Effect' : '6件：终极套装特效');
      desc = parts.join(' | ');
    }
    var mechHtml = (global.DDMechUiBridge && typeof global.DDMechUiBridge.renderSetOrRelicMechHtml === 'function')
      ? global.DDMechUiBridge.renderSetOrRelicMechHtml(s.id, null)
      : '';
    if (global.DDM5TooltipHighlightPolish) {
      var _r11Html = s.heroId && typeof global.DDM5TooltipHighlightPolish.renderConciseRelicSummaryHtml === 'function'
        ? global.DDM5TooltipHighlightPolish.renderConciseRelicSummaryHtml(s)
        : (typeof global.DDM5TooltipHighlightPolish.renderConciseSetSummaryHtml === 'function'
          ? global.DDM5TooltipHighlightPolish.renderConciseSetSummaryHtml(s)
          : '');
      if (_r11Html) mechHtml = _r11Html + mechHtml;
    }
    if (global.DDMechUiBridge) {
      var _enTt = isEnglish();
      var _rm = typeof global.DDMechUiBridge.getRelicMechMeta === 'function' ? global.DDMechUiBridge.getRelicMechMeta(s.id) : null;
      var _sm = !_rm && typeof global.DDMechUiBridge.getSetMechMeta === 'function' ? global.DDMechUiBridge.getSetMechMeta(s.id) : null;
      if (_rm) desc += _enTt ? (' | [Class Relic · ' + _rm.hookZh + '] ' + _rm.name) : (' | 【职业圣契·' + _rm.hookZh + '】' + _rm.name);
      else if (_sm) {
        if (_sm.p4) {
          desc += _enTt
            ? (' | [4p Mech · ' + _sm.p4.hookZh + '] ' + (_sm.p4.nameZh || '4p Tactical Effect') + (_sm.p4.descZh ? ' (' + _sm.p4.descZh + ')' : ''))
            : (' | 【4件机制·' + _sm.p4.hookZh + '】' + (_sm.p4.nameZh || '四件套战术特效') + (_sm.p4.descZh ? '（' + _sm.p4.descZh + '）' : ''));
        }
        if (_sm.p6) {
          desc += _enTt
            ? (' | [6p Keystone · ' + _sm.p6.hookZh + '] ' + (_sm.p6.nameZh || '6p Keystone Decree') + (_sm.p6.descZh ? ' (' + _sm.p6.descZh + ')' : ''))
            : (' | 【6件基石·' + _sm.p6.hookZh + '】' + (_sm.p6.nameZh || '六件套基石律令') + (_sm.p6.descZh ? '（' + _sm.p6.descZh + '）' : ''));
        }
      }
    }
    return { label: title, desc: desc, mechHtml: mechHtml };
  }

  function resolvePillTooltip(el) {
    if (!el || typeof el.getAttribute !== 'function') return null;
    var setId = el.getAttribute('data-set-id') || '';
    if (setId) {
      var stInfo = resolveSetTooltip(setId);
      if (stInfo) return stInfo;
    }
    var hotUnitUid = el.getAttribute('data-hot-unit-uid') || '';
    if (hotUnitUid) {
      var _csH = _getLiveCombatState();
      var _poolH = _csH ? (Array.isArray(_csH.heroes) ? _csH.heroes : []).concat(Array.isArray(_csH.enemies) ? _csH.enemies : []) : [];
      var _uH = _poolH.find(function (x) { return x && x.uid === hotUnitUid; }) || null;
      if (_uH) {
        var _fc = computeUnitHoTSoTForecast(_uH, { forceEn: isEnglish() });
        if (_fc && _fc.summaryText) {
          return { label: (isEnglish() ? (_uH.en_name || _uH.zh_name || 'Regen / HoT') : (_uH.zh_name || '持续恢复')), desc: _fc.summaryText };
        }
      }
    }
    var affixId = el.getAttribute('data-affix-id') || '';
    var enemyUid = el.getAttribute('data-enemy-uid') || '';
    if (affixId || enemyUid) {
      var _csP = _getLiveCombatState();
      var _enObj = null;
      if (enemyUid && _csP && Array.isArray(_csP.enemies)) {
        _enObj = _csP.enemies.find(function (u) { return u && u.uid === enemyUid; }) || null;
      }
      if (!_enObj && affixId) _enObj = { affixes: [affixId] };
      if (_enObj) {
        var _afTip = resolveEnemyAffixCounterTooltip(_enObj);
        if (_afTip && _afTip.summaryText) {
          return {
            label: _unitName(_enObj, affixId || (_isEnTip() ? 'Affix Counter' : '词缀反制')),
            desc: _afTip.summaryText
          };
        }
      }
    }
    if (el.classList && el.classList.contains('dd-unit') && !el.classList.contains('hero-unit')) {
      var liveC = (global.DDAppState && global.DDAppState.combat) || (global.G && global.G.expedition && global.G.expedition.combat) || global.combat || null;
      var uid = el.getAttribute('data-unit-uid') || '';
      var eid = el.getAttribute('data-enemy-id') || el.getAttribute('data-unit-id') || '';
      var enemy = null;
      if (liveC && Array.isArray(liveC.enemies)) {
        enemy = liveC.enemies.find(function (u) {
          return u && !u.dead && !u.isCorpse && ((uid && u.uid === uid) || (eid && (u.id === eid || u.templateId === eid)));
        }) || (el.classList.contains('boss-unit') ? liveC.enemies.find(function (u) { return u && !u.dead && !u.isCorpse && (u.isBoss || u.tier === 'boss'); }) : null);
      }
      if (enemy) {
        var apexHtml = (global.DDM5ApexBossSubrules && typeof global.DDM5ApexBossSubrules.renderApexBossSubruleTooltipHtml === 'function')
          ? global.DDM5ApexBossSubrules.renderApexBossSubruleTooltipHtml(enemy) : '';
        var cpHtml = (global.DDM5CombatFeelPolish && typeof global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml === 'function')
          ? global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml(enemy) : '';
        var primHtml = (global.DDM5PrimitivesHudAudio && typeof global.DDM5PrimitivesHudAudio.renderUnitPrimitivesTooltipHtml === 'function')
          ? global.DDM5PrimitivesHudAudio.renderUnitPrimitivesTooltipHtml(liveC, enemy) : '';
        var _enTip = _isEnTip();
        var _isBossUnit = !!(enemy.isBoss || enemy.tier === 'boss');
        var _cleanTitle = _unitName(enemy, _enTip ? 'Enemy' : '敌方单位') +
          '  HP ' + Math.max(0, Math.round(enemy.hp || 0)) + '/' + Math.max(1, Math.round(enemy.maxHp || 1));
        var titleStr = (_isBossUnit ? (_enTip ? '[Boss] ' : '[首领] ') : '') + _cleanTitle;
        var titleHtml = (_isBossUnit ? '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px;margin-right:4px"><path d="M2 12l1.2-6.5L6.5 8 8 4l1.5 4 3.3-2.5L14 12z"/></svg>' : '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px;margin-right:4px"><path d="M13 3L6.5 9.5M10 3h3v3M4.5 7.5l4 4M3 13l2.5-2.5"/></svg>') + escHtml(_cleanTitle);
        var _intentLine = (global.DDCombat && typeof global.DDCombat.formatEnemyIntentText === 'function')
          ? global.DDCombat.formatEnemyIntentText(enemy, _enTip) : '';
        var _breakLine = '';
        if ((enemy.breakShieldMax || 0) > 0) {
          if (enemy.isBroken) {
            _breakLine = '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px;margin-right:3px"><path d="M9 2L4 9h4l-1 5 5-7H8z"/></svg>' + (_enTip ? 'Stance BROKEN (+25% DMG Taken)' : '架势已破防（受伤害 +25%）');
          } else {
            _breakLine = '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px;margin-right:3px"><path d="M8 2l5 2v4c0 3.2-2.2 5.3-5 6-2.8-.7-5-2.8-5-6V4z"/></svg>' + (_enTip
              ? ('Break Shield: ' + (enemy.breakShield || 0) + '/' + enemy.breakShieldMax + ' (Weakness / Reaction / Crit / Control)')
              : ('架势盾：' + (enemy.breakShield || 0) + '/' + enemy.breakShieldMax + '（弱点/元素反应/暴击/控制可破防）'));
          }
        }
        var _topInfoParts = [];
        if (_intentLine) _topInfoParts.push('<div class="dd-tip-intent-line">' + _intentLine + '</div>');
        if (_breakLine) _topInfoParts.push('<div class="dd-tip-break-line">' + _breakLine + '</div>');
        var _topInfoHtml = _topInfoParts.join('');
        var richHtml = _topInfoHtml + apexHtml + cpHtml + primHtml;
        var wk = formatEnemyWeaknessSummary(enemy);
        var wkTxt = (wk && wk.summaryText) ? wk.summaryText : '';
        if (richHtml) return { label: titleStr, labelHtml: titleHtml, desc: wkTxt, html: richHtml };
        return { label: titleStr, labelHtml: titleHtml, desc: wkTxt || (_enTip ? 'Click for full stats & skills' : '点击查看完整属性与技能详情') };
      }
    }
    var lbl = el.getAttribute('data-st-label') || '';
    var desc = el.getAttribute('data-st-desc') || '';
    if (lbl || desc) return { label: lbl, desc: desc };
    var rawText = (el.textContent || '').trim();
    if (!rawText) return null;
    var en = isEnglish();
    for (var i = 0; i < KEYWORD_GLOSSARY.length; i++) {
      var item = KEYWORD_GLOSSARY[i];
      for (var k = 0; k < item.match.length; k++) {
        if (rawText.indexOf(item.match[k]) !== -1) {
          return {
            label: en ? item.en : item.zh,
            desc: en ? item.descEn : item.descZh
          };
        }
      }
    }
    var setMatch = resolveSetTooltip(rawText);
    if (setMatch) return setMatch;
    var titleAttr = el.getAttribute('title') || '';
    if (titleAttr) return { label: rawText, desc: titleAttr };
    return null;
  }

  var _stPopEl = null;
  var _stPopPinnedEl = null;
  function ensureStatusPopover() {
    if (_stPopEl && document.body.contains(_stPopEl)) return _stPopEl;
    _stPopEl = document.getElementById('ddStatusHoverPop');
    if (!_stPopEl) {
      _stPopEl = document.createElement('div');
      _stPopEl.id = 'ddStatusHoverPop';
      _stPopEl.setAttribute('role', 'tooltip');
      document.body.appendChild(_stPopEl);
    }
    return _stPopEl;
  }

  function showStatusPopover(badgeEl, pin) {
    if (!badgeEl) return;
    if (typeof document !== 'undefined' && document.body && document.body.classList.contains('dd-settlement-open')) { hideStatusPopover(true); return; }
    var info = resolvePillTooltip(badgeEl);
    if (!info || (!info.label && !info.desc && !info.html)) return;
    var pop = ensureStatusPopover();
    pop.textContent = '';
    pop.style.maxHeight = 'calc(100dvh - 20px)';
    pop.style.overflowY = 'auto';
    if (info.labelHtml || info.label) {
      var b = document.createElement('b');
      if (info.labelHtml) b.innerHTML = info.labelHtml;
      else b.textContent = info.label;
      pop.appendChild(b);
    }
    if (info.desc) {
      var d = document.createElement('div');
      d.className = 'dd-stp-desc';
      d.textContent = info.desc;
      pop.appendChild(d);
    }
    if (info.html) {
      var h = document.createElement('div');
      h.className = 'dd-stp-rich';
      h.innerHTML = info.html;
      pop.appendChild(h);
    }
    try { var _dt = document.getElementById('ddDesktopHoverTip'); if (_dt) _dt.classList.add('hidden'); } catch (_) {}
    pop.classList.add('visible');
    if (pin) _stPopPinnedEl = badgeEl;
    var rect = badgeEl.getBoundingClientRect ? badgeEl.getBoundingClientRect() : { left: 16, top: 80, bottom: 100, width: 60 };
    var vw = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 390;
    var vh = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 844;
    pop.style.display = '';
    pop.removeAttribute('aria-hidden');
    pop.style.left = '8px';
    pop.style.top = '8px';
    var popW = pop.offsetWidth || 260;
    var popH = pop.offsetHeight || 64;
    var left = Math.max(8, Math.min(vw - popW - 8, rect.left + rect.width / 2 - popW / 2));
    var top = rect.top - popH - 8;
    if (top < 8) top = rect.bottom + 8;
    // Anti-overlap guard against active combat skill banners (#ddStoryboardBanner, #narrationBanner.show, .dd-ambush-banner)
    try {
      var _bNodes = document.querySelectorAll('#ddStoryboardBanner, #narrationBanner.show, .dd-ambush-banner, #stageBanner.show, #combatBanner.show, .dd-intent-pill');
      var _intersects = function (l1, t1, w1, h1, r2) {
        return !(l1 + w1 <= r2.left - 4 || l1 >= r2.right + 4 || t1 + h1 <= r2.top - 4 || t1 >= r2.bottom + 4);
      };
      for (var _bi = 0; _bi < _bNodes.length; _bi++) {
        var _bn = _bNodes[_bi];
        if (!_bn || !_bn.getBoundingClientRect) continue;
        var _cs = window.getComputedStyle ? window.getComputedStyle(_bn) : null;
        if (_cs && (_cs.display === 'none' || _cs.visibility === 'hidden' || parseFloat(_cs.opacity || '1') < 0.08)) continue;
        var _br = _bn.getBoundingClientRect();
        if (_br.width < 12 || _br.height < 8) continue;
        if (_intersects(left, top, popW, popH, _br)) {
          var _aboveTop = _br.top - popH - 8;
          var _belowTop = _br.bottom + 8;
          if (_aboveTop >= 8) top = _aboveTop;
          else if (_belowTop + popH <= vh - 8) top = _belowTop;
          else top = Math.max(8, Math.min(vh - popH - 8, _belowTop));
        }
      }
    } catch (_ovErr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ovErr); }
    if (top + popH > vh - 8) top = Math.max(8, vh - popH - 8);
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(Math.max(8, top)) + 'px';
  }

  function hideStatusPopover(force) {
    if (!force && _stPopPinnedEl) return;
    _stPopPinnedEl = null;
    if (_stPopEl) _stPopEl.classList.remove('visible');
  }

  function findTooltipTarget(node) {
    if (!node || !node.closest) return null;
    return node.closest('.st-vfx-badge[data-st-label], #unitDetailModal .detail-pill, [data-st-label], [data-set-id], .eq-crafted-badge, .eq-class-relic-badge, .eq-infuse-badge, #stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse), #stageFloor .boss-unit:not(.dead):not(.corpse)');
  }

  var TELEGRAPH_COUNTERS = Object.freeze({
    boss_phase2: {
      zh: '👑 首领二阶段狂暴：优先破甲/减伤，留爆发技能斩杀',
      en: '👑 Boss Phase 2 Enrage: Prioritize Guard/Mitigation & Burst'
    },
    telegraph_charge: {
      zh: '⚠️ 蓄力预警：可眩晕/位移打断，或提前举盾减伤',
      en: '⚠️ Telegraph Charge: Stun, Displace, or Guard now!'
    },
    backline_caster: {
      zh: '🎯 后排威胁：拉拽至前排或点杀，阻断压力/毒伤循环',
      en: '🎯 Backline Threat: Pull forward or snipe to stop stress/DOT'
    },
    frontline_cleave: {
      zh: '🛡️ 前排重击：推后错位或开格挡/闪避化解劈砍',
      en: '🛡️ Frontline Cleave: Knockback or Guard/Dodge to mitigate'
    }
  });


  var RESIST_META_C6 = {
    burn:   { icon: '', zh: '灼烧', en: 'Burn' },
    bleed:  { icon: '', zh: '流血', en: 'Bleed' },
    blight: { icon: '', zh: '剧毒', en: 'Blight' },
    stun:   { icon: '', zh: '眩晕', en: 'Stun' },
    debuff: { icon: '', zh: '减益', en: 'Debuff' },
    move:   { icon: '', zh: '位移', en: 'Move' }
  };

  function formatEnemyWeaknessSummary(enemy, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    if (!enemy || typeof enemy !== 'object') return { weaknesses: [], strengths: [], summaryText: '' };
    var res = enemy.res || enemy.resists || enemy.resist || {};
    var entries = Object.keys(RESIST_META_C6).map(function (k) {
      var raw = res[k];
      if (raw === undefined && k === 'blight' && res.poison !== undefined) raw = res.poison;
      var val = Number.isFinite(Number(raw)) ? Math.round(Number(raw)) : 30;
      var m = RESIST_META_C6[k];
      return { key: k, val: val, label: m.icon + (en ? m.en : m.zh) + '(' + val + '%)' };
    });
    entries.sort(function (a, b) { return a.val - b.val; });
    var weaknesses = entries.filter(function (e) { return e.val <= 40; }).slice(0, 2);
    var strengths = entries.filter(function (e) { return e.val >= 75; }).reverse().slice(0, 2);
    var parts = [];
    if (weaknesses.length) {
      parts.push((en ? 'Weak: ' : '弱点：') + weaknesses.map(function (x) { return x.label; }).join(' / '));
    }
    if (strengths.length) {
      parts.push((en ? 'High Res: ' : '高抗：') + strengths.map(function (x) { return x.label; }).join(' / '));
    }
    return {
      weaknesses: weaknesses,
      strengths: strengths,
      summaryText: parts.join(' · ')
    };
  }

  function formatBossPhaseReadinessSummary(enemy, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    if (!enemy || typeof enemy !== 'object') return null;
    var isBoss = !!(enemy.isBoss || enemy.tier === 'boss' || enemy.role === 'boss' || (enemy.id && String(enemy.id).indexOf('boss') !== -1));
    if (!isBoss) return null;
    var maxHp = Math.max(1, Number(enemy.maxHp || enemy.hp || (enemy.stats && enemy.stats.hp) || 1));
    var curHp = Math.max(0, Number(enemy.hp != null ? enemy.hp : maxHp));
    var hpPct = Math.round((curHp / maxHp) * 100);
    var p2Threshold = Math.max(20, Math.min(75, Number(enemy.phase2HpPct || 50)));
    var inPhase2 = !!(enemy.phase2 || enemy.bossPhase === 2 || hpPct <= p2Threshold);
    var nearPhase2 = !inPhase2 && (hpPct - p2Threshold <= 15);
    var wk = formatEnemyWeaknessSummary(enemy, en);
    var phaseTag;
    if (inPhase2) {
      phaseTag = en ? ('🔥 BOSS P2 ACTIVE (' + hpPct + '% HP)') : ('🔥 Boss二阶段已激活（' + hpPct + '%血）');
    } else if (nearPhase2) {
      phaseTag = en
        ? ('⚠️ Near P2 (' + hpPct + '%→' + p2Threshold + '%): Shield/Heal before pushing!')
        : ('⚠️ 濒临二阶段（' + hpPct + '%→' + p2Threshold + '%）：先补护盾/减压再压血！');
    } else {
      phaseTag = en
        ? ('👑 BOSS P1 (' + hpPct + '% HP · P2 @ ' + p2Threshold + '%)')
        : ('👑 Boss一阶段（' + hpPct + '%血 · ' + p2Threshold + '%触发二阶段）');
    }
    var uMech = null;
    if (enemy && enemy.id) {
      if (global.DDBossUniqueMechsP1 && typeof global.DDBossUniqueMechsP1.getBossUniqueMechP1 === 'function') {
        uMech = global.DDBossUniqueMechsP1.getBossUniqueMechP1(enemy.id);
      }
      if (!uMech && global.DDBossUniqueMechsP2 && typeof global.DDBossUniqueMechsP2.getBossUniqueMechP2 === 'function') {
        uMech = global.DDBossUniqueMechsP2.getBossUniqueMechP2(enemy.id);
      }
    }
    var fullText = wk && wk.summaryText ? (phaseTag + ' · ' + wk.summaryText) : phaseTag;
    if (uMech && (uMech.nameZh || uMech.nameEn)) {
      var _umName = en ? (uMech.nameEn || uMech.nameZh) : (uMech.nameZh || uMech.nameEn);
      var _umCp = en ? (uMech.counterplayEn || uMech.counterplayZh) : uMech.counterplayZh;
      fullText += ' · ' + (uMech.icon || '👑') + ' ' + _umName + (_umCp ? (en ? (' (Counter: ' + _umCp + ')') : ('（应对：' + _umCp + '）')) : '');
    }
    return {
      isBoss: true,
      uniqueMech: uMech,
      hpPct: hpPct,
      phase2ThresholdPct: p2Threshold,
      phase: inPhase2 ? 2 : 1,
      nearPhase2: nearPhase2,
      weaknesses: wk ? wk.weaknesses : [],
      strengths: wk ? wk.strengths : [],
      text: fullText,
      telegraphPreviewHtml: ((global.DDMechUiBridge && typeof global.DDMechUiBridge.renderBossTelegraphPreviewHtml === 'function')
        ? global.DDMechUiBridge.renderBossTelegraphPreviewHtml(enemy, enemy.region || enemy.regionId || '')
        : '') + ((global.DDM5CombatFeelPolish && typeof global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml === 'function')
        ? global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml(enemy)
        : '') + ((global.DDM5PrimitivesHudAudio && typeof global.DDM5PrimitivesHudAudio.renderUnitPrimitivesTooltipHtml === 'function')
        ? global.DDM5PrimitivesHudAudio.renderUnitPrimitivesTooltipHtml((global.DDAppState && global.DDAppState.combat) || null, enemy)
        : '') + ((global.DDM5ApexBossSubrules && typeof global.DDM5ApexBossSubrules.renderApexBossSubruleTooltipHtml === 'function')
        ? global.DDM5ApexBossSubrules.renderApexBossSubruleTooltipHtml(enemy)
        : '')
    };
  }

  function resolveEnemyTelegraphHint(unitOrEl, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    if (!unitOrEl) return null;
    var isPhase2 = false, isTele = false, pos = -1, isBoss = false;
    if (unitOrEl.classList && typeof unitOrEl.getAttribute === 'function') {
      isPhase2 = unitOrEl.classList.contains('act-boss-phase2') || unitOrEl.getAttribute('data-boss-phase') === '2';
      isTele = unitOrEl.classList.contains('act-telegraph') || unitOrEl.getAttribute('data-telegraph') === '1';
      isBoss = unitOrEl.classList.contains('boss-unit') || unitOrEl.getAttribute('data-is-boss') === '1';
      var pAttr = unitOrEl.getAttribute('data-pos');
      if (pAttr !== null && pAttr !== '') pos = parseInt(pAttr, 10);
    } else if (typeof unitOrEl === 'object') {
      isPhase2 = !!(unitOrEl.phase2 || unitOrEl.bossPhase === 2);
      isTele = !!(unitOrEl.telegraph || unitOrEl.charging || unitOrEl.intent === 'telegraph');
      isBoss = !!unitOrEl.isBoss;
      if (typeof unitOrEl.pos === 'number') pos = unitOrEl.pos;
    }
    var key = null;
    if (isPhase2) key = 'boss_phase2';
    else if (isTele) key = 'telegraph_charge';
    else if (pos >= 2) key = 'backline_caster';
    else if (isBoss || pos === 0 || pos === 1) key = 'frontline_cleave';
    if (!key) return null;
    var spec = (typeof key === 'string' && Object.prototype.hasOwnProperty.call(TELEGRAPH_COUNTERS, key)) ? TELEGRAPH_COUNTERS[key] : null; if (!spec) return null;
    return { key: key, text: en ? spec.en : spec.zh };
  }

  function syncTelegraphCounterStrip() {
    try {
      var strip = document.getElementById('ddFormulaStrip');
      if (!strip) return false;
      var existing = strip.querySelector('.dd-telegraph-counter-chip');
      var teleEl = document.querySelector('#stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse)[data-telegraph="1"], #stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse).act-telegraph, #stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse).act-boss-phase2');
      if (!teleEl) {
        if (existing && existing.remove) existing.remove();
        return false;
      }
      var hint = resolveEnemyTelegraphHint(teleEl);
      if (!hint) return false;
      if (!existing) {
        existing = document.createElement('span');
        existing.className = 'dd-fm-chip dd-telegraph-counter-chip';
        strip.appendChild(existing);
      }
      existing.textContent = hint.text;
      try {
        var liveC = (global.DDAppState && global.DDAppState.combat) || (global.G && global.G.expedition && global.G.expedition.combat) || global.combat || null;
        var bossUnit = (liveC && Array.isArray(liveC.enemies))
          ? liveC.enemies.find(function (u) { return u && !u.dead && !u.isCorpse && (u.isBoss || u.tier === 'boss'); })
          : null;
        var bpChip = strip.querySelector('.dd-boss-phase-chip');
        var bpInfo = bossUnit ? formatBossPhaseReadinessSummary(bossUnit) : null;
        if (bpInfo && bpInfo.text) {
          if (!bpChip) {
            bpChip = document.createElement('span');
            bpChip.className = 'dd-fm-chip dd-boss-phase-chip';
            strip.appendChild(bpChip);
          }
          bpChip.textContent = bpInfo.text;
          var bossPrevEl = strip.querySelector('.dd-boss-mech-preview');
          if (bossPrevEl && bossPrevEl.remove) bossPrevEl.remove();
        } else if (bpChip && bpChip.remove) {
          bpChip.remove();
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      strip.classList.add('visible');
      return true;
    } catch (_) { return false; }
  }

  function init() {
    if (global.__ddCombatTooltipInit) return;
    global.__ddCombatTooltipInit = true;
    try {
      injectStyles();
      function handleSkillTarget(ev) {
        var _lc = (global.DDAppState && global.DDAppState.combat) || null;
        var _curAct = _lc && (_lc.activeActor || (typeof _lc.turnIdx === 'number' && Array.isArray(_lc.turnQueue) ? _lc.turnQueue[_lc.turnIdx] : null));
        if (_curAct && _curAct.side === 'enemy') return;
        var btn = ev && ev.target && ev.target.closest ? ev.target.closest('#hudSkillRow [data-sk]') : null;
        if (btn && btn.disabled) return;
        if (btn && btn.dataset && btn.dataset.sk) renderForSkill(btn.dataset.sk);
      }
      document.addEventListener('mouseover', handleSkillTarget, true);
      document.addEventListener('click', handleSkillTarget, true);
      document.addEventListener('focusin', handleSkillTarget, true);

      // Desktop hover & focus
      document.addEventListener('mouseover', function (ev) {
        var b = findTooltipTarget(ev && ev.target);
        if (b) showStatusPopover(b, false);
        else if (!_stPopPinnedEl) hideStatusPopover(false);
      }, true);
      document.addEventListener('focusin', function (ev) {
        var b = findTooltipTarget(ev && ev.target);
        if (b) showStatusPopover(b, false);
      }, true);

      // Mobile tap & desktop click toggle + click-outside dismiss
      document.addEventListener('click', function (ev) {
        var tgt = ev && ev.target;
        if (_stPopEl && tgt && _stPopEl.contains && _stPopEl.contains(tgt)) return;
        var b = findTooltipTarget(tgt);
        if (b) {
          if (_stPopPinnedEl === b && _stPopEl && _stPopEl.classList.contains('visible')) {
            hideStatusPopover(true);
          } else {
            showStatusPopover(b, true);
          }
          return;
        }
        hideStatusPopover(true);
      }, true);
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('ui:clear_dungeon_overlays', function () {
          try { hideStatusPopover(true); var fs = document.getElementById('ddFormulaStrip'); if (fs) fs.classList.remove('visible'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        });
      }

      document.addEventListener('keydown', function (ev) {
        if (ev && ev.key === 'Escape') hideStatusPopover(true);
      }, true);
      document.addEventListener('scroll', function () { hideStatusPopover(true); }, true);

      // Keyboard 1-5 skill focus/select ergonomics when in Dungeon view
      document.addEventListener('keydown', function (ev) {
        if (!ev || ev.ctrlKey || ev.metaKey || ev.altKey) return;
        var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (!/^[1-5]$/.test(ev.key)) return;
        var dv = document.getElementById('dungeonView');
        if (!dv || dv.classList.contains('hidden')) return;
        var btns = document.querySelectorAll('#hudSkillRow [data-sk]');
        var idx = parseInt(ev.key, 10) - 1;
        if (btns && btns[idx] && !btns[idx].disabled) {
          try { btns[idx].focus(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          if (btns[idx].dataset && btns[idx].dataset.sk) renderForSkill(btns[idx].dataset.sk);
        }
      });

      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('stage:rendered', function () { syncTelegraphCounterStrip(); });
        global.DDEvents.on('combat:boss_phase2', function () { syncTelegraphCounterStrip(); });
        var _turnStripCtx = null;
        global.DDEvents.on('combat:turn_start', function (ev) {
          if (!ev || !ev.actor) return;
          try {
            var _turnEn = (typeof ev.forceEn === 'boolean') ? ev.forceEn : isEnglish();
            _turnStripCtx = { actor: ev.actor, allies: ev.allies || [], enemies: ev.enemies || [] };
            syncTurnTacticalStrip(ev.actor, ev.allies || [], ev.enemies || [], { forceEn: _turnEn });
            var _sk0 = ev.skill || (ev.actor.skills && ev.actor.skills[0]);
            if (_sk0 && ev.enemies && ev.enemies.length) {
              var _rec = recommendBestTargetForSkill(_sk0, ev.enemies, _turnEn);
              var _tgt = (_rec && _rec.target) || ev.enemies[0];
              computeReactionChainPreview(ev.actor, _sk0, _tgt, ev.allies || []);
              if (_tgt && _tgt.elements) {
                var _ek = Object.keys(_tgt.elements).find(function (k) { return _tgt.elements[k] > 0; });
                if (_ek) formatAnchorNextTriggerHint(_ek, _turnEn);
              }
            }
          } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
        });
        global.DDEvents.on('sanctuary:lang_change', function () {
          try {
            syncTelegraphCounterStrip();
            if (_turnStripCtx) {
              syncTurnTacticalStrip(_turnStripCtx.actor, _turnStripCtx.allies, _turnStripCtx.enemies, { forceEn: isEnglish() });
            }
            if (_lastSkillId) renderForSkill(_lastSkillId);
          } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
        });
      }

      // Live re-render active formula strip on language toggle
      document.addEventListener('click', function (ev) {
        var tgt = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet,#btnLangEquip,#btnLangStage') : null;
        if (tgt && _lastSkillId) setTimeout(function () { renderForSkill(_lastSkillId); }, 30);
      }, true);
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function recommendBestTargetForSkill(skill, enemies, forceEn) {
    if (!skill || !Array.isArray(enemies) || enemies.length === 0) return null;
    var en = typeof forceEn === 'boolean' ? forceEn : isEnglish();
    var targetRanks = Array.isArray(skill.targetRanks) ? skill.targetRanks : null;
    var best = null;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.dead || e.isCorpse || (typeof e.hp === 'number' && e.hp <= 0)) continue;
      if (targetRanks && typeof e.rank === 'number' && targetRanks.indexOf(e.rank) === -1) continue;
      var score = 0;
      var tags = [];
      var reasonsZh = [];
      var reasonsEn = [];
      var rxPrev = resolveSkillReactionPreview(skill, [e], en);
      if (rxPrev && rxPrev.tier === 'triple') {
        score += 50;
        tags.push('triple_rx');
        reasonsZh.push('触发三元素终极反应');
        reasonsEn.push('Triggers Triple Reaction');
      } else if (rxPrev && rxPrev.tier === 'dual') {
        score += 28;
        tags.push('dual_rx');
        reasonsZh.push('触发双元素反应');
        reasonsEn.push('Triggers Dual Reaction');
      }
      if (e.telegraph || e.bossTelegraph) {
        var _skEffs = Array.isArray(skill.effects) ? skill.effects : [];
        var _canCounterTg = _skEffs.some(function (ef) {
          return ef && (ef.type === 'stun' || ef.type === 'pull' || ef.type === 'push' || ef.type === 'mark' || ef.type === 'shuffle');
        }) || !!(rxPrev && (rxPrev.tier === 'dual' || rxPrev.tier === 'triple'));
        if (_canCounterTg) {
          score += 38;
          tags.push('telegraph_counter');
          var _tgZh = (e.bossTelegraph && e.bossTelegraph.zh) ? ('【' + e.bossTelegraph.zh + '】') : '蓄力预告';
          reasonsZh.push('⚡ 可直接反制' + _tgZh);
          reasonsEn.push('⚡ Directly Counters Telegraph');
        } else {
          score += 16;
          tags.push('telegraph');
          reasonsZh.push('蓄力目标集火');
          reasonsEn.push('Focus Telegraph Target');
        }
      }
      var maxHp = (e.maxHp || (e.stats && e.stats.maxHp) || 1);
      if ((e.marked && e.marked > 0) || (typeof e.hp === 'number' && e.hp / maxHp <= 0.30)) {
        score += 15;
        tags.push('execute');
        reasonsZh.push('残血/标记集火');
        reasonsEn.push('Execute / Marked');
      }
      var _dispEffs = Array.isArray(skill.effects) ? skill.effects : [];
      var _hasPull = _dispEffs.some(function (ef) { return ef && ef.type === 'pull'; });
      var _hasPush = _dispEffs.some(function (ef) { return ef && ef.type === 'push'; });
      if ((_hasPull && typeof e.rank === 'number' && e.rank >= 3) || (_hasPush && typeof e.rank === 'number' && e.rank <= 2)) {
        score += 14;
        tags.push('displace');
        reasonsZh.push(_hasPull ? '🔀 拉拽后排破阵（命中/闪避-8）' : '🔀 击退前排破阵（命中/闪避-8）');
        reasonsEn.push(_hasPull ? '🔀 Pull Backline (Disrupt -8 ACC/DODGE)' : '🔀 Push Frontline (Disrupt -8 ACC/DODGE)');
      }
      var wk = formatEnemyWeaknessSummary(e, en);
      var skEls = _extractSkillCanonElems(skill).map(function (k) { return k === 'poison' ? 'blight' : k; });
      if (wk && Array.isArray(wk.weaknesses) && skEls.length && wk.weaknesses.some(function (w) { return skEls.indexOf(w.key) !== -1; })) {
        score += 10;
        tags.push('weakness');
        reasonsZh.push('克制目标弱抗');
        reasonsEn.push('Exploits Weakness');
      }
      var uid = e.uid || e.id || ('e_' + i);
      if (!best || score > best.score) {
        best = {
          bestTargetUid: uid,
          score: score,
          tags: tags,
          reasonZh: reasonsZh.length ? reasonsZh.join(' · ') : '常规最优目标',
          reasonEn: reasonsEn.length ? reasonsEn.join(' · ') : 'Best available target'
        };
      }
    }
    return best;
  }

  function _lookupImplicitDefLocal(impId) {
    if (typeof impId !== 'string' || !impId) return null;
    var mdb = (typeof global !== 'undefined' && global.DD_MYTHIC_IMPLICIT_BY_ID) ? global.DD_MYTHIC_IMPLICIT_BY_ID : null;
    if (mdb && Object.prototype.hasOwnProperty.call(mdb, impId)) return mdb[impId];
    var ldb = (typeof global !== 'undefined' && global.DD_IMPLICIT_BY_ID) ? global.DD_IMPLICIT_BY_ID : null;
    if (ldb && Object.prototype.hasOwnProperty.call(ldb, impId)) return ldb[impId];
    return null;
  }

  function resolveBossImplicitTooltip(impOrItem, forceEn) {
    if (global.DDMechUiBridge && typeof global.DDMechUiBridge.getGearMechMeta === 'function') {
      var _gm = global.DDMechUiBridge.getGearMechMeta(impOrItem);
      if (_gm) {
        var _enGm = Boolean(forceEn || isEnglish());
        return {
          id: _gm.uniqueMechId,
          label: _enGm ? ('[Unique Mech · ' + (_gm.hookEn || _gm.hook || _gm.hookZh) + '] ' + (_gm.nameEn || _gm.name)) : ('【独有机制 · ' + _gm.hookZh + '】' + _gm.name),
          desc: (_enGm ? (_gm.regionEn || _gm.region || _gm.regionZh) : _gm.regionZh) + ' · ' + (_enGm ? (_gm.nameEn || _gm.name) : _gm.name),
          badgeHtml: global.DDMechUiBridge.renderGearMechBadgeHtml(impOrItem)
        };
      }
    }
    var impId = (impOrItem && typeof impOrItem === 'object') ? impOrItem.implicitId : impOrItem;
    var im = _lookupImplicitDefLocal(impId);
    if (!im) return null;
    var isMythic = String(im.id || '').indexOf('myt_') === 0;
    var roleZh = im.role === 'weapon' ? '武器位' : (im.role === 'accessory' ? '饰品位' : '防具位');
    var roleEn = im.role === 'weapon' ? 'Weapon' : (im.role === 'accessory' ? 'Accessory' : 'Armor');
    var kindZh = isMythic ? '神话词条' : '原生基底';
    var kindEn = isMythic ? 'Mythic Implicit' : 'Implicit';
    var _enImp = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var descZh = (im.desc || '') + '（同基底不叠加，多区域混搭可叠加不同机制）';
    var descEn = (im.descEn || im.desc || '') + ' [Non-stacking per hero]';
    return {
      id: im.id,
      region: im.region || '',
      role: im.role || '',
      isMythic: isMythic,
      label: _enImp ? ((im.icon || '') + ' ' + (im.en || im.zh) + ' (' + roleEn + ' ' + kindEn + ')') : ((im.icon || '') + ' ' + im.zh + ' · ' + roleZh + kindZh),
      desc: _enImp ? descEn : descZh,
      descZh: descZh
    };
  }

  function formatUnitActiveImplicitsSummary(unit, forceEn) {
    if (!unit || typeof unit !== 'object') return null;
    var eqById = (typeof global !== 'undefined' && global.DD_EQUIP_BY_ID) ? global.DD_EQUIP_BY_ID : {};
    var seen = Object.create(null);
    var ids = [];
    var pushId = function (id) {
      if (typeof id === 'string' && id && !seen[id] && _lookupImplicitDefLocal(id)) {
        seen[id] = true;
        ids.push(id);
      }
    };
    if (unit.eqBonus && Array.isArray(unit.eqBonus.implicits)) {
      for (var i = 0; i < unit.eqBonus.implicits.length; i++) pushId(unit.eqBonus.implicits[i]);
    }
    if (unit.equipment && typeof unit.equipment === 'object') {
      var slots = Object.keys(unit.equipment);
      for (var s = 0; s < slots.length; s++) {
        var raw = unit.equipment[slots[s]];
        var it = (typeof raw === 'string' && Object.prototype.hasOwnProperty.call(eqById, raw)) ? eqById[raw] : raw;
        if (it && typeof it === 'object' && it.implicitId) pushId(it.implicitId);
      }
    }
    if (!ids.length) return null;
    var isEn = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var items = ids.map(function (id) {
      var im = _lookupImplicitDefLocal(id);
      return { id: im.id, region: im.region || '', role: im.role || '', icon: im.icon || '👑', zh: im.zh || im.id, desc: im.desc || '' };
    });
    var preview = items.slice(0, 3).map(function (x) { return x.icon + x.zh; }).join(' · ');
    var extra = items.length > 3 ? (' +' + (items.length - 3)) : '';
    return {
      count: items.length,
      ids: ids,
      items: items,
      text: isEn
        ? ('👑 Implicits (' + items.length + '): ' + preview + extra)
        : ('👑 区域基底(' + items.length + '): ' + preview + extra)
    };
  }

  function formatAnchorNextTriggerHint(anchorElem, forceEn) {
    if (typeof anchorElem !== 'string' || !anchorElem) return null;
    var getHints = (typeof global !== 'undefined' && typeof global.getAnchorTriggerHints === 'function') ? global.getAnchorTriggerHints : null;
    if (!getHints) return null;
    var h = getHints(anchorElem);
    if (!h || !h.dual || !h.dual.length) return null;
    var isEn = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var map = isEn ? ELEM_LABELS_EN : ELEM_LABELS_ZH;
    var anchorLbl = (map && Object.prototype.hasOwnProperty.call(map, anchorElem)) ? map[anchorElem] : anchorElem;
    var dualParts = h.dual.map(function (d) {
      var tl = (map && Object.prototype.hasOwnProperty.call(map, d.trigger)) ? map[d.trigger] : d.trigger;
      return isEn ? (tl + ' (' + d.mult + 'x)') : (tl + '→' + d.name);
    });
    return {
      anchor: anchorElem,
      dualTriggers: h.dual.map(function (d) { return d.trigger; }),
      tripleCount: h.triple ? h.triple.length : 0,
      text: isEn
        ? ('Anchor [' + anchorLbl + '] → Dual: ' + dualParts.join(' / ') + ' (+' + (h.triple ? h.triple.length : 0) + ' Triples)')
        : ('先手【' + anchorLbl + '】→ 接 ' + dualParts.join(' / ') + '（另有' + (h.triple ? h.triple.length : 0) + '组三元素终极）')
    };
  }

  function computeSurvivalTriageBanner(allies, opts) {
    var list = Array.isArray(allies) ? allies.filter(function (u) { return u && u.alive !== false; }) : [];
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var deathsDoor = [];
    var criticalHp = [];
    var highStress = [];
    var resolveRisk = [];
    for (var i = 0; i < list.length; i++) {
      var u = list[i];
      var nm = _unitName(u, isEn ? 'Hero' : '英雄');
      var hp = Number(u.hp);
      var maxHp = Math.max(1, Number(u.maxHp || (u.stats && u.stats.maxHp) || 1));
      var stress = Number(u.stress || 0);
      if (Number.isFinite(hp) && hp <= 0) deathsDoor.push(nm);
      else if (Number.isFinite(hp) && (hp / maxHp) <= 0.25) criticalHp.push(nm);
      if (Number.isFinite(stress) && stress >= 150) highStress.push(nm);
      else if (Number.isFinite(stress) && stress >= 82 && !u.resolveState) resolveRisk.push(nm);
    }
    var torchVal = (opts && typeof opts.torch === 'number' && Number.isFinite(opts.torch)) ? opts.torch : null;
    var lowTorch = (torchVal !== null && torchVal <= 25);
    var severity = 'ok';
    var partsZh = [];
    var partsEn = [];
    if (deathsDoor.length) {
      severity = 'critical';
      partsZh.push('☠ 死门急救：' + deathsDoor.join('、'));
      partsEn.push("☠ Death's Door: " + deathsDoor.join(', '));
    }
    if (criticalHp.length) {
      if (severity !== 'critical') severity = 'warn';
      partsZh.push('🩸 残血警戒：' + criticalHp.join('、'));
      partsEn.push('🩸 Low HP: ' + criticalHp.join(', '));
    }
    if (highStress.length) {
      if (severity === 'ok') severity = 'warn';
      partsZh.push('🧠 崩溃临界：' + highStress.join('、'));
      partsEn.push('🧠 Stress Critical: ' + highStress.join(', '));
    }
    if (resolveRisk.length) {
      if (severity === 'ok') severity = 'warn';
      partsZh.push('⚡ 折磨临爆：' + resolveRisk.join('、'));
      partsEn.push('⚡ Resolve Check Soon: ' + resolveRisk.join(', '));
    }
    if (lowTorch) {
      if (severity === 'ok') severity = 'warn';
      partsZh.push('🕯 漆黑高压（火把 ' + Math.round(torchVal) + ' · 敌伤+15%/压力+35%）');
      partsEn.push('🕯 Pitch Black (Torch ' + Math.round(torchVal) + ' · +15% Foe DMG/+35% Stress)');
    }
    var textZh = partsZh.length ? partsZh.join(' · ') : '✅ 全队血线与理智稳定';
    var textEn = partsEn.length ? partsEn.join(' · ') : '✅ Party HP & sanity stable';
    return {
      severity: severity,
      deathsDoor: deathsDoor,
      criticalHp: criticalHp,
      highStress: highStress,
      resolveRisk: resolveRisk,
      lowTorch: lowTorch,
      textZh: textZh,
      textEn: textEn,
      text: isEn ? textEn : textZh
    };
  }

  function computeTurnTacticalHint(actor, allies, enemies, opts) {
    if (!actor || !Array.isArray(actor.skills) || !actor.skills.length) return null;
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var aliveAllies = Array.isArray(allies) ? allies.filter(function (u) { return u && u.alive !== false; }) : [];
    var aliveFoes = Array.isArray(enemies) ? enemies.filter(function (u) { return u && u.alive !== false; }) : [];
    var allSkills = actor.skills.filter(function (s) { return s && s.id; });
    if (!allSkills.length) return null;
    var skills = (typeof actor.rank === 'number')
      ? allSkills.filter(function (s) { return !Array.isArray(s.fromRanks) || s.fromRanks.indexOf(actor.rank) !== -1; })
      : allSkills;
    if (!skills.length) {
      var prefTxt = (Array.isArray(actor.prefRanks) && actor.prefRanks.length) ? ('（推荐 ' + actor.prefRanks.join('/') + ' 号位）') : '';
      return {
        priority: 'reposition',
        skillId: null,
        skillName: isEn ? 'Move' : '换位',
        targetUid: actor.uid || actor.id || null,
        targetName: _unitName(actor, ''),
        reasonZh: '🔄 当前 ' + actor.rank + ' 号位无可用技能 · 优先【换位】归位' + prefTxt,
        reasonEn: '🔄 Out of position (Rank ' + actor.rank + ') · Reposition to restore skills',
        text: isEn
          ? ('🔄 Out of position (Rank ' + actor.rank + ') · Reposition to restore skills')
          : ('🔄 当前 ' + actor.rank + ' 号位无可用技能 · 优先【换位】归位' + prefTxt)
      };
    }

    function _hasEff(sk, types) {
      if (!sk) return false;
      if (types.indexOf(sk.type) !== -1) return true;
      var effs = Array.isArray(sk.effects) ? sk.effects : [];
      for (var i = 0; i < effs.length; i++) {
        if (effs[i] && types.indexOf(effs[i].type) !== -1) return true;
      }
      return false;
    }

    // Priority 1: Death's Door or critical HP <= 28% ally rescue
    var urgentAlly = null;
    for (var ai = 0; ai < aliveAllies.length; ai++) {
      var a = aliveAllies[ai];
      var hp = Number(a.hp);
      var mhp = Math.max(1, Number(a.maxHp || (a.stats && a.stats.maxHp) || 1));
      if (Number.isFinite(hp) && (hp <= 0 || hp / mhp <= 0.28)) {
        if (!urgentAlly || hp < Number(urgentAlly.hp)) urgentAlly = a;
      }
    }
    if (urgentAlly) {
      var healSk = skills.find(function (s) { return _hasEff(s, ['heal', 'healAll', 'hot', 'guard']); });
      if (healSk) {
        var an = _unitName(urgentAlly, _isEnTip() ? 'Ally' : '队友');
        var sn = isEn ? (healSk.en_name || healSk.nameEn || healSk.en || healSk.name || healSk.id) : (healSk.zh || healSk.name || healSk.id);
        return {
          priority: 'rescue',
          skillId: healSk.id,
          skillName: sn,
          targetUid: urgentAlly.uid || urgentAlly.id || null,
          targetName: an,
          reasonZh: '🛡 优先用「' + sn + '」急救濒危队友 ' + an,
          reasonEn: '🛡 Rescue ' + an + ' with ' + sn,
          text: isEn ? ('🛡 Rescue ' + an + ' with ' + sn) : ('🛡 优先用「' + sn + '」急救濒危队友 ' + an)
        };
      }
    }

    // Priority 2: Preemptive stress relief (>=82 before 100 Resolve Check, or >=150 before 200 Heart Attack)
    var stressedAlly = aliveAllies.find(function (u) {
      var st = Number(u.stress || 0);
      return (!u.resolveState && st >= 82) || st >= 150;
    });
    if (stressedAlly) {
      var calmSk = skills.find(function (s) { return _hasEff(s, ['stressHeal', 'sot']); });
      if (calmSk) {
        var cn = _unitName(stressedAlly, _isEnTip() ? 'Ally' : '队友');
        var csn = isEn ? (calmSk.en_name || calmSk.nameEn || calmSk.en || calmSk.name || calmSk.id) : (calmSk.zh || calmSk.name || calmSk.id);
        return {
          priority: 'stress_relief',
          skillId: calmSk.id,
          skillName: csn,
          targetUid: stressedAlly.uid || stressedAlly.id || null,
          targetName: cn,
          reasonZh: '🧠 用「' + csn + '」稳住高压队友 ' + cn,
          reasonEn: '🧠 Calm high-stress ' + cn + ' with ' + csn,
          text: isEn ? ('🧠 Calm high-stress ' + cn + ' with ' + csn) : ('🧠 用「' + csn + '」稳住高压队友 ' + cn)
        };
      }
    }

    // Priority 3: Interrupt telegraphing / Phase-2 Boss
    var teleFoe = aliveFoes.find(function (e) { return !!(e.telegraph || e.bossTelegraph || e.charging || (Number(e.bossPhase || 1) >= 2)); });
    if (teleFoe) {
      var cntSk = skills.find(function (s) { return _hasEff(s, ['stun', 'pull', 'push', 'guard', 'blind', 'mark', 'sunder']); });
      if (cntSk) {
        var fn = _unitName(teleFoe, _isEnTip() ? 'Enemy' : '强敌');
        var fsn = isEn ? (cntSk.en_name || cntSk.nameEn || cntSk.en || cntSk.name || cntSk.id) : (cntSk.zh || cntSk.name || cntSk.id);
        return {
          priority: 'counter_telegraph',
          skillId: cntSk.id,
          skillName: fsn,
          targetUid: teleFoe.uid || teleFoe.id || null,
          targetName: fn,
          reasonZh: '⚠ 用「' + fsn + '」反制蓄力目标 ' + fn,
          reasonEn: '⚠ Counter telegraphing ' + fn + ' with ' + fsn,
          text: isEn ? ('⚠ Counter telegraphing ' + fn + ' with ' + fsn) : ('⚠ 用「' + fsn + '」反制蓄力目标 ' + fn)
        };
      }
    }

    // Priority 3.5: Relight torch in Pitch Black (<= 25) if hero has a torchDelta skill
    if (opts && typeof opts.torch === 'number' && opts.torch <= 25) {
      var torchSk = skills.find(function (s) { return _hasEff(s, ['torchDelta']); });
      if (torchSk) {
        var tsn = isEn ? (torchSk.en_name || torchSk.nameEn || torchSk.en || torchSk.name || torchSk.id) : (torchSk.zh || torchSk.name || torchSk.id);
        return {
          priority: 'torch_relight',
          skillId: torchSk.id,
          skillName: tsn,
          targetUid: actor.uid || actor.id || null,
          targetName: _unitName(actor, ''),
          reasonZh: '🕯 漆黑高压（火把 ' + Math.round(opts.torch) + '）· 用「' + tsn + '」补火稳住压力',
          reasonEn: '🕯 Pitch Black (Torch ' + Math.round(opts.torch) + ') · Cast ' + tsn + ' to restore light',
          text: isEn
            ? ('🕯 Pitch Black (Torch ' + Math.round(opts.torch) + ') · Cast ' + tsn + ' to restore light')
            : ('🕯 漆黑高压（火把 ' + Math.round(opts.torch) + '）· 用「' + tsn + '」补火稳住压力')
        };
      }
    }

    // Priority 4: Detonate Triple or Dual elemental reaction on alive enemies
    var bestRx = null;
    for (var si = 0; si < skills.length; si++) {
      var rxP = resolveSkillReactionPreview(skills[si], aliveFoes, isEn);
      if (rxP) {
        var score = (rxP.tier === 'triple' ? 100 : 50) + Number(rxP.mult || 1) * 10;
        if (!bestRx || score > bestRx.score) {
          bestRx = { skill: skills[si], rx: rxP, score: score };
        }
      }
    }
    if (bestRx) {
      var rsn = isEn ? (bestRx.skill.en_name || bestRx.skill.nameEn || bestRx.skill.en || bestRx.skill.name || bestRx.skill.id) : (bestRx.skill.zh || bestRx.skill.name || bestRx.skill.id);
      var rxName = bestRx.rx.name || bestRx.rx.id || 'Reaction';
      var rxNameEn = bestRx.rx.nameEn || bestRx.rx.en || rxName;
      var tierTagZh = bestRx.rx.tier === 'triple' ? '三元素终极' : '双元素';
      var tierTagEn = bestRx.rx.tier === 'triple' ? 'Triple' : 'Dual';
      var tgtFoe = aliveFoes[0] || null;
      return {
        priority: bestRx.rx.tier === 'triple' ? 'triple_reaction' : 'dual_reaction',
        skillId: bestRx.skill.id,
        skillName: rsn,
        reactionId: bestRx.rx.id || null,
        reactionName: isEn ? rxNameEn : rxName,
        targetUid: tgtFoe ? (tgtFoe.uid || tgtFoe.id || null) : null,
        targetName: tgtFoe ? _unitName(tgtFoe, '') : '',
        reasonZh: '⚡ 施放「' + rsn + '」引爆' + tierTagZh + '【' + rxName + '】',
        reasonEn: '⚡ Cast ' + rsn + ' to trigger ' + tierTagEn + ' [' + rxNameEn + ']',
        text: isEn ? ('⚡ Cast ' + rsn + ' to trigger ' + tierTagEn + ' [' + rxNameEn + ']') : ('⚡ 施放「' + rsn + '」引爆' + tierTagZh + '【' + rxName + '】')
      };
    }

    // Priority 5: Focus fire lowest HP alive enemy
    if (aliveFoes.length) {
      var atkSk = skills.find(function (s) { return s.type !== 'heal' && s.type !== 'buff' && s.type !== 'guard'; }) || skills[0];
      var lowFoe = aliveFoes.slice().sort(function (a, b) { return (Number(a.hp) || 0) - (Number(b.hp) || 0); })[0];
      var asn = isEn ? (atkSk.en_name || atkSk.nameEn || atkSk.en || atkSk.name || atkSk.id) : (atkSk.zh || atkSk.name || atkSk.id);
      var lfn = _unitName(lowFoe, _isEnTip() ? 'Target' : '目标');
      return {
        priority: 'focus_fire',
        skillId: atkSk.id,
        skillName: asn,
        targetUid: lowFoe.uid || lowFoe.id || null,
        targetName: lfn,
        reasonZh: '[集火] 用「' + asn + '」压低 ' + lfn,
        reasonEn: '[Focus] ' + lfn + ' with ' + asn,
        text: isEn ? ('[Focus] ' + lfn + ' with ' + asn) : ('[集火] 用「' + asn + '」压低 ' + lfn)
      };
    }
    return null;
  }

  function computeEncounterThreatPriority(enemies, opts) {
    var list = Array.isArray(enemies) ? enemies : [];
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var alive = list.filter(function (e) {
      return e && !e.dead && !e.isCorpse && e.alive !== false && (Number(e.hp) > 0 || e.hp === undefined);
    });
    if (!alive.length) {
      return {
        count: 0,
        topTarget: null,
        ranked: [],
        summaryZh: '✅ 场上暂无存活敌方威胁',
        summaryEn: '✅ No active enemy threats',
        summaryText: isEn ? '✅ No active enemy threats' : '✅ 场上暂无存活敌方威胁'
      };
    }

    var ranked = alive.map(function (e, idx) {
      var score = 20;
      var tagsZh = [];
      var tagsEn = [];
      var isBoss = !!(e.isBoss || e.tier === 'boss');
      var isElite = !!(e.isElite || e.tier === 'elite');
      var isPhase2 = !!(e.phase2 || e.bossPhase === 2);
      var isTele = !!(e.telegraph || e.charging || e.intent === 'telegraph' || e.telegraphSkill);
      var arch = String(e.archetype || e.role || '').toLowerCase();
      var _rawMhp = Number(e.maxHp || (e.stats && e.stats.maxHp) || e.hp);
      var mhp = (Number.isFinite(_rawMhp) && _rawMhp > 0) ? _rawMhp : 1;
      var _rawHp = (e.hp !== undefined) ? Number(e.hp) : mhp;
      var hp = Number.isFinite(_rawHp) ? Math.max(0, Math.min(mhp, _rawHp)) : mhp;
      var hpPct = Math.round((hp / mhp) * 100);
      var isStunned = !!(e.stunned || (Array.isArray(e.statuses) && e.statuses.some(function (s) { return s && (s.type === 'stun' || s.id === 'stun'); })));

      if (isBoss) { score += 90; tagsZh.push('Boss'); tagsEn.push('Boss'); }
      if (isPhase2) { score += 35; tagsZh.push('二阶段'); tagsEn.push('P2'); }
      if (isTele) { score += 75; tagsZh.push('蓄力预警'); tagsEn.push('Telegraph'); }
      if (arch.indexOf('stress') >= 0 || arch.indexOf('caster') >= 0) {
        score += 55; tagsZh.push('压力施法'); tagsEn.push('Stress Caster');
      } else if (arch.indexOf('heal') >= 0 || arch.indexOf('support') >= 0) {
        score += 48; tagsZh.push('治疗辅助'); tagsEn.push('Healer');
      } else if (arch.indexOf('blight') >= 0 || arch.indexOf('marksman') >= 0 || arch.indexOf('ranged') >= 0 || arch.indexOf('backline') >= 0) {
        score += 38; tagsZh.push('后排输出'); tagsEn.push('Backline DPS');
      } else if (isElite) {
        score += 25; tagsZh.push('精英'); tagsEn.push('Elite');
      } else {
        score += 15;
      }

      if (hpPct <= 35) { score += 30; tagsZh.push('可斩杀'); tagsEn.push('Execute'); }
      else if (hpPct <= 60) { score += 12; }
      if (isStunned) { score -= 20; tagsZh.push('已眩晕'); tagsEn.push('Stunned'); }

      return {
        uid: e.uid || e.id || ('enemy_' + idx),
        name: _unitName(e, 'Enemy ' + (idx + 1)),
        rank: Number(e.rank || (idx + 1)),
        hpPct: hpPct,
        score: score,
        tagsZh: tagsZh,
        tagsEn: tagsEn
      };
    });

    ranked.sort(function (a, b) { return b.score - a.score || a.hpPct - b.hpPct; });
    var top = ranked[0];
    var topReasonZh = top.tagsZh.length ? ('（' + top.tagsZh.slice(0, 2).join('/') + '）') : '';
    var topReasonEn = top.tagsEn.length ? (' (' + top.tagsEn.slice(0, 2).join('/') + ')') : '';
    var summaryZh = '[集火] 优先目标：' + top.name + topReasonZh + ' [' + top.hpPct + '%HP]';
    var summaryEn = '[Focus] First: ' + top.name + topReasonEn + ' [' + top.hpPct + '% HP]';
    return {
      count: ranked.length,
      topTarget: top,
      ranked: ranked,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function syncTurnTacticalStrip(actor, allies, enemies, opts) {
    if (typeof document === 'undefined') return null;
    if (actor && actor.side === 'enemy') {
      try { var _fsEn = document.getElementById('ddFormulaStrip'); if (_fsEn) _fsEn.innerHTML = ''; } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    var _aliveEn = Array.isArray(enemies) ? enemies.filter(function (e) { return e && !e.dead && !e.isCorpse && (e.hp == null || e.hp > 0); }) : [];
    if (!_aliveEn.length) {
      var _oldHost = document.getElementById('ddTurnTacticalStrip');
      if (_oldHost) { _oldHost.innerHTML = ''; _oldHost.style.display = 'none'; }
      return null;
    }
    var hint = computeTurnTacticalHint(actor, allies, enemies, opts);
    var triage = computeSurvivalTriageBanner(allies, opts);
    var host = document.getElementById('ddTurnTacticalStrip');
    if (!host) {
      var anchor = document.getElementById('hudCenterCol') || document.getElementById('hudPanel') || document.body;
      if (!anchor || !anchor.appendChild) return { hint: hint, triage: triage, mounted: false };
      host = document.createElement('div');
      host.id = 'ddTurnTacticalStrip';
      host.setAttribute('role', 'status');
      host.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:5px 10px;margin:4px 0;border-radius:8px;background:rgba(15,18,28,0.88);border:1px solid rgba(148,163,184,0.28);font-size:11.5px;color:#e2e8f0;';
      anchor.appendChild(host);
    }
    if (host && host.style && host.style.display === 'none') host.style.display = 'flex';
    var threat = computeEncounterThreatPriority(enemies, opts);
    var initiative = computeInitiativeOrderPreview(allies, enemies, opts);
    var bossPace = (global.DDCombat && typeof global.DDCombat.evaluateBossEncounterPacing === 'function')
      ? global.DDCombat.evaluateBossEncounterPacing({ heroes: allies, enemies: enemies, round: (opts && opts.round) || 1 }, opts)
      : null;
    var riskForecast = (global.DDCombat && typeof global.DDCombat.computeUpcomingTurnRiskForecast === 'function')
      ? global.DDCombat.computeUpcomingTurnRiskForecast({
          heroes: allies,
          enemies: enemies,
          turnQueue: (opts && opts.turnQueue) || null,
          round: (opts && opts.round) || 1
        }, opts)
      : null;
    var parts = [];
    var _ddHero = (Array.isArray(allies) ? allies : []).find(function (h) {
      return h && !h.dead && !h.isCorpse && (h.deathsDoor || (h.hp || 0) <= 0);
    });
    if (_ddHero) {
      var _isEnDd = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
      var _ddName = _isEnDd ? (_ddHero.en_name || _ddHero.zh_name || 'Hero') : (_ddHero.zh_name || _ddHero.en_name || '英雄');
      parts.push(_isEnDd
        ? ('☠️ DEATH\'S DOOR: Heal ' + _ddName + ' NOW!')
        : ('☠️ 死门急救: 立即治疗 ' + _ddName + '！'));
    }
    var _haHero = (Array.isArray(allies) ? allies : []).find(function (h) {
      return h && !h.dead && !h.isCorpse && (h.stress || 0) >= 165;
    });
    if (_haHero) {
      var _isEnHa = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
      var _haName = _isEnHa ? (_haHero.en_name || _haHero.zh_name || 'Hero') : (_haHero.zh_name || _haHero.en_name || '英雄');
      parts.push(_isEnHa
        ? ('💔 HEART ATTACK RISK: ' + _haName + ' (' + Math.round(_haHero.stress || 0) + '/200)')
        : ('💔 心脏病发临界: ' + _haName + ' (' + Math.round(_haHero.stress || 0) + '/200)'));
    }
    if (riskForecast && riskForecast.riskLevel === 'critical' && riskForecast.summaryText) parts.push(riskForecast.summaryText);
    if (triage && triage.severity !== 'ok' && triage.text) parts.push(triage.text);
    if (bossPace && bossPace.hasBoss && bossPace.phase !== 'steady' && bossPace.summaryText) parts.push(bossPace.summaryText);
    if (riskForecast && riskForecast.riskLevel === 'warning' && riskForecast.summaryText) parts.push(riskForecast.summaryText);
    if (initiative && initiative.fastInterruptors && initiative.fastInterruptors.length && initiative.summaryText) parts.push(initiative.summaryText);
    else if (threat && threat.count >= 2 && threat.summaryText) parts.push(threat.summaryText);
    var _oopEnemy = (Array.isArray(enemies) ? enemies : []).find(function (e) {
      if (!e || e.dead || e.isCorpse) return false;
      if ((e.displacedTurns || 0) > 0) return true;
      return Array.isArray(e.prefRanks) && e.prefRanks.length > 0 && e.prefRanks.indexOf(e.rank) === -1;
    });
    if (_oopEnemy) {
      var _isEnOop = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
      var _oopName = _isEnOop ? (_oopEnemy.en_name || _oopEnemy.zh_name || 'Enemy') : (_oopEnemy.zh_name || _oopEnemy.en_name || '敌方');
      parts.push(_isEnOop
        ? ('🔀 OUT OF POS: ' + _oopName + '(R' + (_oopEnemy.rank || 1) + ') -8 ACC/-8 DODGE')
        : ('🔀 失位破绽: ' + _oopName + '(R' + (_oopEnemy.rank || 1) + ') 命中/闪避-8'));
    }
    var _execEnemy = (Array.isArray(enemies) ? enemies : []).find(function (e) {
      return e && !e.dead && !e.isCorpse && (e.maxHp || 0) > 0 && ((e.hp || 0) / e.maxHp) <= 0.25 && (e.hp || 0) > 0;
    });
    if (_execEnemy) {
      var _isEnEx = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
      var _exName = _isEnEx ? (_execEnemy.en_name || _execEnemy.zh_name || 'Enemy') : (_execEnemy.zh_name || _execEnemy.en_name || '敌方');
      parts.push(_isEnEx
        ? ('[Execute] FINISH OFF: ' + _exName + ' (' + Math.ceil(_execEnemy.hp || 1) + ' HP)')
        : ('[斩杀窗口] 集火 ' + _exName + ' (' + Math.ceil(_execEnemy.hp || 1) + ' HP)'));
    }
    var _isEnH19 = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var _liveEnemies = (Array.isArray(enemies) ? enemies : []).filter(function (e) { return e && !e.dead && !e.isCorpse; });
    var _doomedEnemy = _liveEnemies.find(function (e) {
      if (!Array.isArray(e.dots) || !e.dots.length || (e.hp || 0) <= 0) return false;
      var tick = e.dots.reduce(function (s, d) { return s + ((d && (d.dur || 0) > 0) ? (Number(d.dmg) || 0) : 0); }, 0);
      return tick >= (e.hp || 0);
    });
    if (_doomedEnemy) {
      var _dn = _isEnH19 ? (_doomedEnemy.en_name || _doomedEnemy.zh_name || 'Enemy') : (_doomedEnemy.zh_name || _doomedEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('☠️ DOOMED: ' + _dn + ' dies to DOT (switch target)') : ('☠️ 毒火必死: ' + _dn + '(下回合跳死，可转火)'));
    }
    var _ripEnemy = _liveEnemies.find(function (e) { return e.riposte && (e.riposte.turns || 0) > 0; });
    if (_ripEnemy) {
      var _rn = _isEnH19 ? (_ripEnemy.en_name || _ripEnemy.zh_name || 'Enemy') : (_ripEnemy.zh_name || _ripEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('⚔️ RIPOSTE ACTIVE: ' + _rn + ' will counterattack') : ('⚔️ 反击警戒: ' + _rn + '(攻击将遭反击)'));
    }
    var _stEnemy = _liveEnemies.find(function (e) { return (e.stealth || 0) > 0; });
    if (_stEnemy) {
      var _sn = _isEnH19 ? (_stEnemy.en_name || _stEnemy.zh_name || 'Enemy') : (_stEnemy.zh_name || _stEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('👁️ STEALTHED: ' + _sn + ' (use AoE/destealth)') : ('👁️ 潜行目标: ' + _sn + '(需反隐或群体技)'));
    }
    var _mkEnemy = _liveEnemies.find(function (e) { return (e.marked || 0) > 0; });
    var _hasMarkSkill = actor && Array.isArray(actor.skills) && actor.skills.some(function (sk) {
      return sk && Array.isArray(sk.effects) && sk.effects.some(function (ef) { return ef && ef.type === 'bonusVsMarked'; });
    });
    if (_mkEnemy && _hasMarkSkill) {
      var _mn = _isEnH19 ? (_mkEnemy.en_name || _mkEnemy.zh_name || 'Enemy') : (_mkEnemy.zh_name || _mkEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('[Marked] ' + _mn + ' (bonus dmg ready)') : ('[印记] ' + _mn + '（触发印记增伤）'));
    }
    var _triRxEnemy = _liveEnemies.find(function (e) {
      if (!e.elements || typeof e.elements !== 'object') return false;
      return Object.keys(e.elements).filter(function (k) { return (e.elements[k] || 0) > 0; }).length >= 2;
    });
    if (_triRxEnemy) {
      var _tn = _isEnH19 ? (_triRxEnemy.en_name || _triRxEnemy.zh_name || 'Enemy') : (_triRxEnemy.zh_name || _triRxEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('⚡ TRIPLE RX READY: ' + _tn + ' (2 elements primed)') : ('⚡ 三元引爆就绪: ' + _tn + '(已有2层元素，补第3元素触发三元反应)'));
    }
    var _regObj = opts && opts.region;
    var _regGimObj = _regObj && (_regObj.gimmick || _regObj.mechanic);
    if (_regGimObj && _regGimObj.id === 'frostbite' && (opts && typeof opts.torch === 'number' ? opts.torch : 60) < (_regGimObj.lowTorchThreshold || 50)) {
      parts.push(_isEnH19 ? '❄️ FROSTBITE: Low torch (-2 SPD party, raise torch!)' : '❄️ 极寒霜蚀: 低光全队速-2，建议提光破寒');
    }
    var _tgBoss = _liveEnemies.find(function (e) { return e && (e.tier === 'boss' || e.isBoss) && e.bossTelegraph; });
    if (_tgBoss && _tgBoss.bossTelegraph) {
      var _tbn = _isEnH19 ? (_tgBoss.en_name || _tgBoss.zh_name || 'Boss') : (_tgBoss.zh_name || _tgBoss.en_name || 'Boss');
      var _tgn = _isEnH19 ? (_tgBoss.bossTelegraph.en || _tgBoss.bossTelegraph.id || 'Charge') : (_tgBoss.bossTelegraph.zh || _tgBoss.bossTelegraph.id || '蓄力');
      parts.push(_isEnH19
        ? ('⚡ TELEGRAPH: ' + _tbn + ' · ' + _tgn + ' (stun/move to expose!)')
        : ('⚡ 蓄力预警: ' + _tbn + ' · ' + _tgn + '（眩晕/位移打断→破绽易伤）'));
    }
    var _p2Boss = _liveEnemies.find(function (e) {
      if (!(e.tier === 'boss' || e.isBoss) || (e.phase || 1) >= 2 || !(e.maxHp > 0)) return false;
      var r = (e.hp || 0) / e.maxHp;
      return r > 0.50 && r <= 0.62;
    });
    if (_p2Boss) {
      var _bn = _isEnH19 ? (_p2Boss.en_name || _p2Boss.zh_name || 'Boss') : (_p2Boss.zh_name || _p2Boss.en_name || 'Boss');
      parts.push(_isEnH19 ? ('🔥 PHASE 2 IMMINENT: ' + _bn + ' (hold stun/move counter)') : ('🔥 Boss二阶段临界: ' + _bn + '(即将蓄力，预留控制/位移反制)'));
    }
    var _curHeroB1 = (actor && !actor.dead) ? actor : null;
    if (_curHeroB1 && global.DDCombat && typeof global.DDCombat.getHeroSignatureBadge === 'function') {
      var _sbB1 = global.DDCombat.getHeroSignatureBadge(_curHeroB1, { heroes: allies, enemies: enemies, torch: (opts && opts.torch) || 60 }, _isEnH19);
      if (_sbB1 && _sbB1.ready) parts.push(_sbB1.icon + ' ' + _sbB1.label);
    }
    if (hint && hint.text) parts.push(hint.text);
    host.textContent = parts.join('  |  ');
    host.style.display = parts.length ? 'flex' : 'none';
    if (host.dataset && riskForecast) host.dataset.riskLevel = riskForecast.riskLevel || 'low';
    return { hint: hint, triage: triage, threat: threat, initiative: initiative, bossPace: bossPace, riskForecast: riskForecast, mounted: true, text: host.textContent };
  }

  function computeReactionChainPreview(actor, skill, target, allies, opts) {
    var isEn = !!(opts && opts.forceEn) || isEnglish();
    var resolveRx = (global.DDReactions && typeof global.DDReactions.resolveOrderedReaction === 'function')
      ? global.DDReactions.resolveOrderedReaction
      : (typeof global.resolveOrderedReaction === 'function' ? global.resolveOrderedReaction : null);
    var ELEM_NORM = { fire: 'burn', burn: 'burn', ice: 'freeze', freeze: 'freeze', thunder: 'shock', shock: 'shock', blight: 'poison', poison: 'poison', sunder: 'bleed', bleed: 'bleed', void: 'curse', curse: 'curse' };
    var normElem = function (e) {
      var k = String(e || '').toLowerCase();
      if (global.DD_ELEMENTS && Object.prototype.hasOwnProperty.call(global.DD_ELEMENTS, k)) return k;
      var mapped = Object.prototype.hasOwnProperty.call(ELEM_NORM, k) ? ELEM_NORM[k] : null;
      if (mapped && (!global.DD_ELEMENTS || Object.prototype.hasOwnProperty.call(global.DD_ELEMENTS, mapped))) return mapped;
      return Object.prototype.hasOwnProperty.call(ELEM_LABELS_ZH, k) ? k : null;
    };
    var empty = {
      willTrigger: false,
      tier: 'none',
      reactionId: null,
      reactionNameZh: '',
      reactionNameEn: '',
      existingElems: [],
      skillElem: null,
      tripleFollowUps: [],
      summaryZh: '',
      summaryEn: '',
      summaryText: ''
    };
    if (!skill || !target || target.dead) return empty;
    var skillElem = skill.elem || skill.element || (Array.isArray(skill.tags) ? skill.tags.find(function (t) { return ELEM_LABELS_ZH && Object.prototype.hasOwnProperty.call(ELEM_LABELS_ZH, t); }) : null);
    skillElem = normElem(skillElem);
    if (!skillElem) return empty;

    var existing = [];
    if (Array.isArray(target.elemStack)) {
      for (var i = 0; i < target.elemStack.length; i++) {
        var e = target.elemStack[i];
        var ek = (typeof e === 'string') ? e : (e && e.elem);
        var nek = normElem(ek);
        if (nek && existing.indexOf(nek) === -1) existing.push(nek);
      }
    } else if (target.elems && typeof target.elems === 'object') {
      var keys = Object.keys(target.elems);
      for (var j = 0; j < keys.length; j++) {
        var nek2 = normElem(keys[j]);
        if (target.elems[keys[j]] > 0 && nek2 && existing.indexOf(nek2) === -1) existing.push(nek2);
      }
    }
    var seq = existing.slice();
    if (seq.indexOf(skillElem) === -1) seq.push(skillElem);

    var resolved = null;
    if (seq.length >= 2 && resolveRx) {
      try { resolved = resolveRx(seq); } catch (_) { resolved = null; }
    }
    var tier = 'prime';
    var rxId = null, rxZh = '', rxEn = '';
    if (resolved) {
      tier = (seq.length >= 3 || resolved.tier === 3 || resolved.isTriple) ? 'triple' : 'dual';
      rxId = resolved.id || resolved.key || null;
      rxZh = String(resolved.zh || resolved.nameZh || resolved.name || rxId || '');
      rxEn = String(resolved.en || resolved.nameEn || resolved.name || rxId || '');
    }

    var followUps = [];
    if (seq.length === 2 && Array.isArray(allies) && resolveRx) {
      for (var a = 0; a < allies.length; a++) {
        var mate = allies[a];
        if (!mate || mate.dead || (actor && mate.uid && actor.uid && mate.uid === actor.uid)) continue;
        var skills = Array.isArray(mate.skills) ? mate.skills : [];
        for (var s = 0; s < skills.length; s++) {
          var sk = skills[s];
          var me = normElem(sk && (sk.elem || sk.element));
          if (!me || seq.indexOf(me) !== -1) continue;
          try {
            var tri = resolveRx(seq.concat([me]));
            if (tri) {
              followUps.push({
                heroName: _unitName(mate, 'Ally'),
                skillName: _unitName(sk, ''),
                elem: me,
                tripleId: tri.id || tri.key || null,
                tripleNameZh: String(tri.zh || tri.nameZh || tri.name || ''),
                tripleNameEn: String(tri.en || tri.nameEn || tri.name || '')
              });
              break;
            }
          } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      }
    }

    var elemZh = ELEM_LABELS_ZH[skillElem] || skillElem;
    var elemEn = ELEM_LABELS_EN[skillElem] || skillElem;
    var summaryZh = '';
    var summaryEn = '';
    if (tier === 'triple') {
      summaryZh = '🌟 触发三重反应【' + rxZh + '】';
      summaryEn = '🌟 Triggers Triple Reaction [' + rxEn + ']';
    } else if (tier === 'dual') {
      summaryZh = '⚡ 触发双重反应【' + rxZh + '】' + (followUps.length ? (' · 下步可接 ' + followUps[0].heroName + ' 触发三重【' + followUps[0].tripleNameZh + '】') : '');
      summaryEn = '⚡ Triggers Dual Reaction [' + rxEn + ']' + (followUps.length ? (' · Follow-up: ' + followUps[0].heroName + ' -> [' + followUps[0].tripleNameEn + ']') : '');
    } else {
      summaryZh = '🔸 挂载元素【' + elemZh + '】' + (followUps.length ? (' · 下步可接 ' + followUps[0].heroName + ' 触发三重【' + followUps[0].tripleNameZh + '】') : '（等待下个元素触发反应）');
      summaryEn = '🔸 Primes [' + elemEn + ']' + (followUps.length ? (' · Follow-up: ' + followUps[0].heroName + ' -> [' + followUps[0].tripleNameEn + ']') : ' (ready for follow-up reaction)');
    }
    return {
      willTrigger: tier === 'dual' || tier === 'triple',
      tier: tier,
      reactionId: rxId,
      reactionNameZh: rxZh,
      reactionNameEn: rxEn,
      existingElems: existing,
      skillElem: skillElem,
      tripleFollowUps: followUps,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function computeInitiativeOrderPreview(allies, enemies, opts) {
    var isEn = !!(opts && opts.forceEn) || isEnglish();
    var list = [];
    var pushSide = function (arr, side) {
      if (!Array.isArray(arr)) return;
      for (var i = 0; i < arr.length; i++) {
        var u = arr[i];
        if (!u || typeof u !== 'object' || u.dead) continue;
        var rawSpd = (u.stats && u.stats.spd != null) ? u.stats.spd : (u.spd != null ? u.spd : 5);
        var spd = Number.isFinite(Number(rawSpd)) ? Math.max(0, Math.min(99, Number(rawSpd))) : 5;
        list.push({
          uid: String(u.uid || u.id || (side + '_' + i)),
          name: _unitName(u, 'Unit'),
          side: side,
          spd: spd,
          isTelegraphing: !!(u.telegraph || u.chargingSkill || u.nextTelegraph)
        });
      }
    };
    pushSide(allies, 'ally');
    pushSide(enemies, 'enemy');
    list.sort(function (a, b) { return b.spd - a.spd || (a.side === 'ally' ? -1 : 1); });

    var enemiesBeforeFirstAlly = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].side === 'ally') break;
      enemiesBeforeFirstAlly++;
    }
    var fastInterruptors = [];
    var teleIdx = -1;
    for (var j = 0; j < list.length; j++) {
      if (list[j].side === 'enemy' && list[j].isTelegraphing) { teleIdx = j; break; }
    }
    if (teleIdx > 0) {
      for (var k = 0; k < teleIdx; k++) {
        if (list[k].side === 'ally') fastInterruptors.push(list[k].name);
      }
    }
    var orderZh = list.slice(0, 4).map(function (x) { return (x.side === 'ally' ? '🟢' : '🔴') + x.name + '(' + x.spd + ')'; }).join(' → ');
    var orderEn = list.slice(0, 4).map(function (x) { return (x.side === 'ally' ? '🟢' : '🔴') + x.name + '(' + x.spd + ')'; }).join(' -> ');
    var summaryZh = '⏱️ 行动序预览：' + (orderZh || '无存活单位') + (fastInterruptors.length ? (' · 可抢先打断：' + fastInterruptors[0]) : '');
    var summaryEn = '⏱️ Initiative Order: ' + (orderEn || 'No living units') + (fastInterruptors.length ? (' · Can interrupt first: ' + fastInterruptors[0]) : '');
    return {
      order: list,
      enemiesBeforeFirstAlly: enemiesBeforeFirstAlly,
      fastInterruptors: fastInterruptors,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  var AFFIX_COUNTER_TIPS = {
    resilient: {
      zh: '韧皮（暴伤-40%）：改用持续流血/中毒/元素反应绕开暴击减免',
      en: 'Resilient (-40% crit dmg): Pivot to DoTs or Elemental Reactions'
    },
    plated: {
      zh: '硬化甲壳（每回合2层护壳）：优先破甲/高穿甲技或元素反应破壳',
      en: 'Plated (2 shells/turn): Strip with Sunder, >=35% Armor Pen, or Reactions'
    },
    hex_feedback: {
      zh: '咒印反噬（受反应/连击反噬+4压）：用高单发直伤点杀，避免高频刮痧',
      en: 'Hex Feedback (+4 stress on combo): Burst with heavy single-hit nukes'
    },
    true_sight: {
      zh: '真视猎杀（无视30%闪避且命中高闪+6压）：改用护盾/格挡/减伤替代堆闪避',
      en: 'True Sight (ignores 30% dodge): Use Guard/Block/PROT instead of Dodge'
    }
  };

  function resolveEnemyAffixCounterTooltip(enemy, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    if (!enemy || typeof enemy !== 'object') {
      return { ok: false, affixes: [], tips: [], weakestRes: null, bossWarning: '', summaryText: '' };
    }
    var rawAff = Array.isArray(enemy.affixes) ? enemy.affixes : [];
    var affixes = [];
    var tips = [];
    for (var i = 0; i < rawAff.length; i++) {
      var aid = typeof rawAff[i] === 'string' ? rawAff[i] : '';
      if (aid && Object.prototype.hasOwnProperty.call(AFFIX_COUNTER_TIPS, aid)) {
        affixes.push(aid);
        tips.push(isEn ? AFFIX_COUNTER_TIPS[aid].en : AFFIX_COUNTER_TIPS[aid].zh);
      }
    }
    var resMap = (enemy.res && typeof enemy.res === 'object') ? enemy.res : {};
    var resKeys = ['bleed', 'blight', 'burn', 'stun', 'move'];
    var resNamesZh = { bleed: '流血', blight: '中毒', burn: '灼烧', stun: '眩晕', move: '位移' };
    var weakestRes = null;
    var minVal = Infinity;
    for (var r = 0; r < resKeys.length; r++) {
      var rk = resKeys[r];
      if (!Object.prototype.hasOwnProperty.call(resMap, rk)) continue;
      var rv = Number(resMap[rk]);
      if (Number.isFinite(rv) && rv < minVal) {
        minVal = rv;
        weakestRes = { key: rk, val: Math.round(rv), labelZh: resNamesZh[rk] || rk };
      }
    }
    var hp = Number.isFinite(Number(enemy.hp)) ? Number(enemy.hp) : 0;
    var maxHp = Number.isFinite(Number(enemy.maxHp)) && Number(enemy.maxHp) > 0 ? Number(enemy.maxHp) : 1;
    var hpPct = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));
    var bossWarning = '';
    if (enemy.tier === 'boss') {
      if (hpPct <= 55 && hpPct > 45) {
        bossWarning = isEn ? '⚠️ Boss near 50% Phase-2 threshold — hold Guard/Heal!' : '⚠️ 首领逼近 50% 二阶段阈值，建议预留护盾/群疗！';
      } else if (hpPct <= 50) {
        bossWarning = isEn ? '[Enrage] Boss Phase-2 — prioritize burst & cleanse!' : '[狂暴] 首领已入二阶段，优先集火斩杀与清异常！';
      }
    }
    var parts = [];
    if (bossWarning) parts.push(bossWarning);
    if (tips.length) parts.push(tips[0]);
    if (weakestRes) {
      parts.push(isEn
        ? ('[Weakness] Resist: ' + weakestRes.key + ' (' + weakestRes.val + '%)')
        : ('[弱点] 最低抗性：' + weakestRes.labelZh + ' (' + weakestRes.val + '%)'));
    }
    return {
      ok: true,
      affixes: affixes,
      tips: tips,
      weakestRes: weakestRes,
      hpPct: hpPct,
      bossWarning: bossWarning,
      summaryText: parts.join(' · ')
    };
  }

  function computeSkillHoverReactionPreview(skill, target, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    if (!skill || typeof skill !== 'object' || !target || typeof target !== 'object') {
      return { willTrigger: false, reaction: null, incomingElem: null, activeElems: [], badgeText: '', hintText: '' };
    }
    var validElems = { burn: 1, shock: 1, freeze: 1, sunder: 1, poison: 1, bleed: 1, void: 1, curse: 1 };
    var norm = function (k) {
      if (k === 'blight') return 'poison';
      return (typeof k === 'string' && Object.prototype.hasOwnProperty.call(validElems, k)) ? k : null;
    };
    var incomingElem = norm(skill.elem || skill.element);
    if (!incomingElem && Array.isArray(skill.effects)) {
      for (var i = 0; i < skill.effects.length; i++) {
        var ef = skill.effects[i];
        if (!ef || typeof ef !== 'object') continue;
        var cand = norm(ef.elem || ef.element || ef.type);
        if (cand) { incomingElem = cand; break; }
      }
    }
    var activeElems = [];
    if (Array.isArray(target.elemOrder)) {
      for (var j = 0; j < target.elemOrder.length; j++) {
        var ek = norm(target.elemOrder[j]);
        if (ek && activeElems.indexOf(ek) === -1) activeElems.push(ek);
      }
    } else if (target.elements && typeof target.elements === 'object') {
      var ekeys = Object.keys(target.elements);
      for (var m = 0; m < ekeys.length; m++) {
        var ek2 = norm(ekeys[m]);
        if (ek2 && Number(target.elements[ekeys[m]]) > 0 && activeElems.indexOf(ek2) === -1) activeElems.push(ek2);
      }
    }
    if (!incomingElem) {
      return { willTrigger: false, reaction: null, incomingElem: null, activeElems: activeElems, badgeText: '', hintText: '' };
    }
    var seq = activeElems.slice();
    if (seq.indexOf(incomingElem) === -1) seq.push(incomingElem);
    var rx = null;
    if (seq.length >= 2 && typeof global.resolveOrderedReaction === 'function') {
      rx = global.resolveOrderedReaction(seq);
    }
    if (rx && typeof rx === 'object') {
      var tier = (Array.isArray(rx.req) && rx.req.length >= 3) ? 'triple' : 'dual';
      var rName = isEn ? (rx.en || rx.name || rx.id || 'Reaction') : (rx.name || rx.zh || rx.id || '元素反应');
      var badgeText = (tier === 'triple' ? '💥💥 ' : '⚡ ') + rName;
      var _elZhMap = { burn: '灼烧', fire: '灼烧', shock: '感电', thunder: '感电', freeze: '冰冻', ice: '冰冻', sunder: '破甲', bleed: '流血', poison: '中毒', blight: '中毒', void: '虚空', curse: '诅咒' };
      var seqZh = seq.map(function (k) { return _elZhMap[k] || k; });
      var hintText = isEn
        ? ('Triggers ' + (tier === 'triple' ? '3-Elem ' : '2-Elem ') + rName + ' [' + seq.join('→') + ']')
        : ('立即触发' + (tier === 'triple' ? '三元素爆发' : '双元素反应') + '【' + rName + '】(' + seqZh.join('→') + ')');
      return { willTrigger: true, tier: tier, reaction: rx, incomingElem: incomingElem, activeElems: activeElems, badgeText: badgeText, hintText: hintText };
    }
    var _pZhMap = { burn: '灼烧', fire: '灼烧', shock: '感电', thunder: '感电', freeze: '冰冻', ice: '冰冻', sunder: '破甲', bleed: '流血', poison: '中毒', blight: '中毒', void: '虚空', curse: '诅咒' };
    var incZh = _pZhMap[incomingElem] || incomingElem;
    var primeHint = isEn
      ? ('Primes [' + incomingElem + '] aura for next-turn reaction')
      : ('挂上【' + incZh + '】元素印记，下回合可衔接元素反应');
    return { willTrigger: false, tier: 'prime', reaction: null, incomingElem: incomingElem, activeElems: activeElems, badgeText: '★ ' + (isEn ? incomingElem : incZh), hintText: primeHint };
  }


  function _dimFactor(stacks) {
    var s = Math.max(1, Math.min(8, Math.floor(Number(stacks) || 1)));
    if (s <= 1) return 1.0;
    if (s <= 4) return 1.0 + (s - 1) * 0.5;
    return 2.5 + (s - 4) * 0.25;
  }

  function computeUnitHoTSoTForecast(unit, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    if (!unit || typeof unit !== 'object') {
      return { ok: false, nextHeal: 0, nextStressHeal: 0, hotTurns: 0, sotTurns: 0, summaryText: '' };
    }
    var hots = Array.isArray(unit.hots) ? unit.hots : [];
    var sots = Array.isArray(unit.sots) ? unit.sots : [];
    var curseSt = (unit.elements && unit.elements.curse > 0) ? Math.max(1, Number((unit.elemStacks && unit.elemStacks.curse) || 1)) : 0;
    var curseMul = curseSt > 0 ? Math.max(0.25, 1 - 0.16 * _dimFactor(curseSt)) : 1;
    var grievMul = (Number(unit.grievous || 0) > 0) ? 0.55 : 1;

    var nextHeal = 0, hotTurns = 0;
    for (var i = 0; i < hots.length; i++) {
      var h = hots[i];
      if (!h || Number(h.dur || 0) <= 0) continue;
      nextHeal += Math.max(1, Math.round((Number(h.baseVal) || 3) * _dimFactor(h.stacks || 1) * grievMul * curseMul));
      hotTurns = Math.max(hotTurns, Math.floor(Number(h.dur) || 0));
    }
    var nextStressHeal = 0, sotTurns = 0;
    for (var j = 0; j < sots.length; j++) {
      var s = sots[j];
      if (!s || Number(s.dur || 0) <= 0) continue;
      nextStressHeal += Math.max(1, Math.round((Number(s.baseVal) || 4) * _dimFactor(s.stacks || 1)));
      sotTurns = Math.max(sotTurns, Math.floor(Number(s.dur) || 0));
    }
    var parts = [];
    if (nextHeal > 0) {
      parts.push(isEn ? ('💚 Regen +' + nextHeal + ' HP/T (' + hotTurns + 'T' + (grievMul < 1 ? ', Grievous -45%' : '') + ')') : ('💚 下回合回血 +' + nextHeal + '（剩' + hotTurns + '回合' + (grievMul < 1 ? '·重伤-45%' : '') + '）'));
    }
    if (nextStressHeal > 0) {
      parts.push(isEn ? ('🕊️ Calm -' + nextStressHeal + ' Stress/T (' + sotTurns + 'T)') : ('🕊️ 下回合减压 -' + nextStressHeal + '（剩' + sotTurns + '回合）'));
    }
    return {
      ok: true,
      nextHeal: nextHeal,
      nextStressHeal: nextStressHeal,
      hotTurns: hotTurns,
      sotTurns: sotTurns,
      grievousReduced: grievMul < 1,
      curseReduced: curseMul < 1,
      summaryText: parts.join(' · ')
    };
  }


  function escHtml(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function renderUnitDetailMechHtml(unit, forceEn) {
    if (!unit || typeof unit !== 'object') return '';
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var isEnemy = unit.side === 'enemy' || unit.tier != null;
    var blocks = [];

    if (!isEnemy) {
      var evoObj = (unit.skillEvolution && typeof unit.skillEvolution === 'object') ? unit.skillEvolution : {};
      var s1Idx = (typeof evoObj.s1Idx === 'number') ? evoObj.s1Idx : -1;
      var s2Idx = (typeof evoObj.s2Idx === 'number') ? evoObj.s2Idx : -1;
      var uCard = (s1Idx >= 0 && global.DDSkillEvolution && typeof global.DDSkillEvolution.getUniqueStage1Card === 'function')
        ? global.DDSkillEvolution.getUniqueStage1Card(unit.id, s1Idx) : null;
      var tShort = (uCard && uCard.tradeoffShort) || '';
      var s2List = (s2Idx >= 0 && global.DDSkillEvolution && typeof global.DDSkillEvolution.getHeroStage2List === 'function')
        ? (global.DDSkillEvolution.getHeroStage2List(unit.id) || []) : [];
      var s2Aw = (s2Idx >= 0 && s2List[s2Idx]) ? s2List[s2Idx] : null;
      var s2Syn = (s2Aw && (s2Aw.synergyHook || s2Aw.desc)) || '';
      if (tShort) {
        blocks.push('<div style="margin-top:4px;font-size:11.5px;color:#fbbf24;">⚠️ <b>' + escHtml(en ? 'Branch Tradeoff' : '流派代价') + '</b>：' + escHtml(tShort) + '</div>');
      }
      if (s2Aw && s2Aw.zh) {
        blocks.push('<div style="margin-top:4px;font-size:11.5px;color:#34d399;">🌟 <b>' + escHtml(en ? 'Stage-2 Awakening' : '二阶觉醒') + '【' + escHtml(s2Aw.zh) + '】</b>' + (s2Syn ? '：' + escHtml(s2Syn) : '') + '</div>');
      }
      var impSum = formatUnitActiveImplicitsSummary(unit, en);
      if (impSum) {
        blocks.push('<div style="margin-top:4px;font-size:11px;color:#fde68a;">👑 <b>' + escHtml(en ? 'Boss Mythic Implicits' : '神话隐含词缀') + '</b>：' + escHtml(impSum) + '</div>');
      }
      var eqMap = (unit.equipment && typeof unit.equipment === 'object') ? unit.equipment : ((unit.equips && typeof unit.equips === 'object') ? unit.equips : ((unit.equip && typeof unit.equip === 'object') ? unit.equip : null));
      if (eqMap && global.DDMechUiBridge && typeof global.DDMechUiBridge.renderSetOrRelicMechHtml === 'function') {
        try {
          var setCnt = {};
          var eqVals = Object.keys(eqMap);
          for (var ei = 0; ei < eqVals.length; ei++) {
            var eqItem = eqMap[eqVals[ei]];
            if (eqItem && eqItem.setId) setCnt[eqItem.setId] = (setCnt[eqItem.setId] || 0) + 1;
          }
          var sIds = Object.keys(setCnt);
          for (var si = 0; si < sIds.length; si++) {
            var sid = sIds[si];
            if (setCnt[sid] >= 2) {
              var mHtml = global.DDMechUiBridge.renderSetOrRelicMechHtml(sid, null);
              if (mHtml) blocks.push('<div style="margin-top:4px;font-size:11px;color:#a5f3fc;">' + mHtml + '</div>');
            }
          }
        } catch (_eS) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eS); }
      }
      var clsKey = unit.id ? ('set_cls_' + unit.id) : '';
      var clsSpec = (clsKey && global.DDRelicMechs && global.DDRelicMechs.CLASS_RELIC_MECHS && global.DDRelicMechs.CLASS_RELIC_MECHS[clsKey]) || null;
      if (clsSpec && clsSpec.name && eqMap && Object.keys(eqMap).some(function (k) { return eqMap[k] && eqMap[k].setId === clsKey; })) {
        var _enRel = isEnglish();
        var relicName = _enRel ? (clsSpec.nameEn || clsSpec.name) : clsSpec.name;
        var relicDesc = _enRel ? (clsSpec.descEn || clsSpec.desc || clsSpec.descZh || '') : (clsSpec.descZh || clsSpec.desc || '');
        var relicCost = _enRel
          ? (clsSpec.costEn ? (' · Cost: ' + clsSpec.costEn) : '')
          : (clsSpec.costZh ? (' · 代价：' + clsSpec.costZh) : '');
        if (relicDesc) {
          blocks.push('<div style="margin-top:4px;font-size:11px;color:#c4b5fd;">🏺 <b>' + escHtml(relicName) + '</b>' + (_enRel ? ': ' : '：') + escHtml(relicDesc + relicCost) + '</div>');
        } else if (global.DDMechUiBridge && typeof global.DDMechUiBridge.renderSetOrRelicMechHtml === 'function') {
          var rHtml = global.DDMechUiBridge.renderSetOrRelicMechHtml(clsKey, null);
          if (rHtml) blocks.push('<div style="margin-top:4px;font-size:11px;color:#c4b5fd;">' + rHtml + '</div>');
        }
      }
    } else {
      if (global.DDM5CombatFeelPolish && typeof global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml === 'function') {
        var cp = global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml(unit);
        if (cp) blocks.push('<div style="margin-bottom:6px;">' + cp + '</div>');
      }
      var isBossUnit = !!(unit.isBoss || unit.tier === 'boss' || /_b\d+$/.test(String(unit.id || unit.bossId || '')));
      if (isBossUnit && global.DDMechUiBridge && typeof global.DDMechUiBridge.renderBossTelegraphPreviewHtml === 'function') {
        try {
          var btHtml = global.DDMechUiBridge.renderBossTelegraphPreviewHtml(unit, unit.region || unit.regionId || '');
          if (btHtml) blocks.push('<div style="margin-top:4px;">' + btHtml + '</div>');
        } catch (_eB) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eB); }
      }
    }

    if (unit.stance && global.DDBattlefieldPrimitives && typeof global.DDBattlefieldPrimitives.renderUnitStanceBadgeHtml === 'function') {
      var stBadge = global.DDBattlefieldPrimitives.renderUnitStanceBadgeHtml(unit);
      if (stBadge) blocks.push('<div style="margin-top:5px;">' + stBadge + '</div>');
    }

    if (!blocks.length) return '';
    return '<div class="trait-inline-box dd-unit-detail-mech-box" style="margin-bottom:10px;border-color:rgba(250,204,21,0.38);">' + blocks.join('') + '</div>';
  }

  function renderHeroSignatureBadgeHtml(u, combat, isEn) {
    var _ce = global.DDCombat || (typeof window !== 'undefined' && window.DDCombat);
    if (!u || !_ce || typeof _ce.getHeroSignatureBadge !== 'function') return '';
    var b = _ce.getHeroSignatureBadge(u, combat, Boolean(isEn));
    if (!b) return '';
    var rawLbl = String(b.label || '').replace(/^[\u2600-\u27BF\uD83C-\uDBFF\uDC00-\uDFFF\uFE0F\s]+/, '').trim() || String(b.label || '');
    var safeLbl = rawLbl.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    var safeDesc = String(b.desc || '').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    var _numM = rawLbl.match(/\d+(?:\/\d+)?/);
    var _shortNum = _numM ? _numM[0].split('/')[0] : '';
    var _icoHtml = (global.DDSkillIcons && typeof global.DDSkillIcons.renderStanceIcon === 'function')
      ? global.DDSkillIcons.renderStanceIcon(b.stanceKey || b.key || (u && u.stance) || (u && u.id) || 'grounded', 15)
      : b.icon;
    return '<span class="u-sig-badge sig-' + b.tone + '" data-st-label="' + safeLbl + '" data-st-desc="' + safeDesc + '" title="' + safeDesc + '">' + _icoHtml + '<span class="u-sig-txt">' + safeLbl + '</span>' + (_shortNum ? '<span class="u-sig-num">' + _shortNum + '</span>' : '') + '</span>';
  }

  global.DDCombatTooltip = {
    isEnglish: isEnglish,
    ELEM_LABELS_ZH: ELEM_LABELS_ZH,
    ELEM_LABELS_EN: ELEM_LABELS_EN,
    STATUS_GLOSSARY: STATUS_GLOSSARY,
    KEYWORD_GLOSSARY: KEYWORD_GLOSSARY,
    computeSkillFormula: computeSkillFormula,
    renderForSkill: renderForSkill,
    TACTICAL_STATUS_HUD: TACTICAL_STATUS_HUD,
    appendTacticalStatuses: appendTacticalStatuses,
    resolvePillTooltip: resolvePillTooltip,
    resolveSetTooltip: resolveSetTooltip,
    showStatusPopover: showStatusPopover,
    hideStatusPopover: hideStatusPopover,
    TELEGRAPH_COUNTERS: TELEGRAPH_COUNTERS,
    resolveEnemyTelegraphHint: resolveEnemyTelegraphHint,
    syncTelegraphCounterStrip: syncTelegraphCounterStrip,
    resolveSkillReactionPreview: resolveSkillReactionPreview,
    formatEnemyWeaknessSummary: formatEnemyWeaknessSummary,
    recommendBestTargetForSkill: recommendBestTargetForSkill,
    resolveBossImplicitTooltip: resolveBossImplicitTooltip,
    formatAnchorNextTriggerHint: formatAnchorNextTriggerHint,
    formatUnitActiveImplicitsSummary: formatUnitActiveImplicitsSummary,
    formatBossPhaseReadinessSummary: formatBossPhaseReadinessSummary,
    computeSurvivalTriageBanner: computeSurvivalTriageBanner,
    computeTurnTacticalHint: computeTurnTacticalHint,
    syncTurnTacticalStrip: syncTurnTacticalStrip,
    renderHeroSignatureBadgeHtml: renderHeroSignatureBadgeHtml,
    computeEncounterThreatPriority: computeEncounterThreatPriority,
    computeReactionChainPreview: computeReactionChainPreview,
    computeInitiativeOrderPreview: computeInitiativeOrderPreview,
    resolveEnemyAffixCounterTooltip: resolveEnemyAffixCounterTooltip,
    computeSkillHoverReactionPreview: computeSkillHoverReactionPreview,
    computeUnitHoTSoTForecast: computeUnitHoTSoTForecast,
    renderUnitDetailMechHtml: renderUnitDetailMechHtml
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_audio_sfx.js === */
/* Overload Chibi-Dungeon — M6 Hybrid Foley + 3-Layer Physical SFX & Dynamic Dual-Track Gothic BGM Engine
 * Acoustic architecture:
 * - Hybrid Real-Sample Foley Engine: 18 physically modeled MP3 samples (assets/dd_audio/*.mp3, iOS Safari compatible)
 *   lazy-loaded & decoded into AudioBuffer cache on first user gesture; plays with +/-6% playbackRate jitter
 *   into dry/wet stone-crypt reverb bus, with 0-error instant fallback to 3-layer physical synthesis.
 * - Procedural stereo stone-crypt ConvolverNode reverb bus (12–35ms early reflections + damped 0.85s dark tail)
 *   with dry/wet routing (22%–35% wet for combat/dungeon/altars/bells; 100% dry for ui_click).
 * - Warm WaveShaperNode soft-clip saturation -> DynamicsCompressorNode -> masterGain (MAX_PEAK_GAIN = 0.82 <= 0.85).
 * - Anti-fatigue humanization (+/-6%–9% pitch & filter cutoff jitter) & MAX_CONCURRENT_VOICES = 10.
 * - Dynamic Dual-Track Gothic Orchestral BGM (bgm_explore.mp3 <-> bgm_combat.mp3, default gain 0.28):
 *   1.2s equal-power crossfade into combat, 1.5s crossfade back to explore/town, visibilitychange auto-pause,
 *   full mute & volume sync with localStorage.
 */
(function (global) {
  'use strict';
  var hasWindow = typeof window !== 'undefined';
  var hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_AUDIO_SFX_LOADED__) return;
  if (hasWindow) window.__DD_AUDIO_SFX_LOADED__ = true;

  var MAX_PEAK_GAIN = 0.82;          // Strictly <= 0.85 anti-clip invariant
  var CATEGORY_COOLDOWN_MS = 65;     // Strictly >= 60ms per-category anti-spam guard
  var MAX_CONCURRENT_VOICES = 4;     // Strictly <= 4 Gate 6 anti-clipping concurrent voice cap
  var DEFAULT_BGM_GAIN = 0.24;       // Restrained atmospheric level so BGM never masks SFX
  var DEFAULT_SFX_VOL = 0.72;        // Clean balanced default SFX level
  var DEFAULT_BGM_VOL = 0.85;        // Gentle default BGM multiplier (~0.20 effective)
  var MUTE_FALLBACK_KEY = 'overload_dd_sfx_muted_v1';
  var MASTER_VOLUME_STORAGE_KEY = 'overload_dd_master_vol_v1';
  var VOLUME_STORAGE_KEY = 'overload_dd_sfx_vol_v1';
  var BGM_VOLUME_STORAGE_KEY = 'overload_dd_bgm_vol_v1';
  // Measured RMS normalization multipliers (target ~ -15.5 dB RMS across all 18 MP3 samples)
  var SAMPLE_GAIN_NORM = Object.freeze({
    hit_light: 1.36,
    break_shield: 1.36,
    block: 1.32,
    crit: 1.26,
    hit_heavy: 1.24,
    trap_snap: 1.15,
    lightning_cast: 1.12,
    chest_coin: 1.04,
    torch_ignite: 1.02,
    hurt: 1.00,
    ice_cast: 0.96,
    fire_cast: 0.92,
    buff: 0.86,
    victory_horn: 0.80,
    death_door: 0.80,
    curse_cast: 0.78,
    heal: 0.78,
    door_open: 0.76
  });
  var BGM_TRACK_NORM = Object.freeze({ explore: 1.0, combat: 0.82 });
  var SAMPLE_BASE_PATH = 'assets/dd_audio/';

  var ctx = null;
  var masterBus = null;              // Dry entry point (WaveShaper -> Compressor -> masterGain, or Compressor/masterGain in mock)
  var masterGain = null;
  var softClipNode = null;
  var convolverNode = null;
  var wetBus = null;                 // Wet send entry point -> ConvolverNode -> dark LPF -> masterBus
  var reverbEnabled = false;
  var softClipEnabled = false;

  var cachedMasterVolume = null;
  var cachedVolume = null;
  var cachedBgmVolume = null;
  var lastPlayTs = Object.create(null);
  var activeVoices = 0;
  var gestureUnlocked = false;

  // 18 physically-modeled foley MP3 samples (all iOS Safari / Chrome / Firefox compatible)
  var FOLEY_SAMPLES = [
    'hit_light', 'hit_heavy', 'crit', 'break_shield', 'block', 'hurt',
    'death_door', 'fire_cast', 'ice_cast', 'lightning_cast', 'curse_cast',
    'heal', 'buff', 'door_open', 'chest_coin', 'trap_snap', 'torch_ignite', 'victory_horn'
  ];

  // Map ALL combat, exploration & UI cues -> 18 foley MP3 samples (0 createOscillator in production)
  var CUE_SAMPLE_MAP = {
    ui_click: 'hit_light',
    hit: 'hit_light',
    hit_light: 'hit_light',
    break_chip: 'hit_light',
    dodge: 'hit_light',
    equip: 'hit_light',
    stance_shift: 'hit_light',

    hit_heavy: 'hit_heavy',
    kill_execute: 'hit_heavy',
    lethal_execute: 'hit_heavy',
    forge: 'hit_heavy',
    bomb_detonate: 'hit_heavy',

    crit: 'crit',
    crit_spotlight: 'crit',

    break_shatter: 'break_shield',
    armor_break: 'break_shield',

    shield_block: 'block',

    hurt: 'hurt',
    bleed: 'hurt',
    stun: 'hurt',

    deaths_door: 'death_door',
    boss_phase2: 'death_door',
    boss_roar: 'death_door',
    boss_unique_mech: 'death_door',
    affliction_toll: 'death_door',

    fire_cast: 'fire_cast',
    reaction_thermal: 'fire_cast',
    boss_charge_warn: 'fire_cast',

    ice_cast: 'ice_cast',
    tile_zone_deploy: 'ice_cast',
    tile_zone_trigger: 'ice_cast',

    lightning_cast: 'lightning_cast',
    reaction: 'lightning_cast',
    rx_triple: 'lightning_cast',
    resonance_burst: 'lightning_cast',
    stage2_awaken: 'lightning_cast',

    curse_cast: 'curse_cast',
    reaction_arcane: 'curse_cast',
    stress: 'curse_cast',
    blight: 'curse_cast',
    telegraph_warn: 'curse_cast',
    unit_link_bind: 'curse_cast',

    heal: 'heal',
    camp_rest: 'heal',

    virtue_chime: 'buff',
    virtue: 'buff',
    deaths_door_save: 'buff',
    set_proc_2: 'buff',
    set_proc_4: 'buff',
    set_proc_6: 'buff',

    door_open: 'door_open',
    chest_coin: 'chest_coin',
    relic_drop: 'chest_coin',
    bounty_complete: 'chest_coin',
    trap_snap: 'trap_snap',
    torch_ignite: 'torch_ignite',
    victory: 'victory_horn'
  };

  // Hybrid real-sample AudioBuffer cache (sampleId -> AudioBuffer) + early raw ArrayBuffer prefetch
  var sampleCache = Object.create(null);
  var sampleRawCache = Object.create(null);
  var sampleFailed = Object.create(null);
  var sampleInflight = Object.create(null);

  // Gentle network queue: cap concurrent audio fetches at 2 so mobile Safari / dev servers
  // never get hit by a 20-request connection storm on first gesture (avoids Failed to fetch).
  var _audioNetActive = 0;
  var _audioNetQueue = [];
  var AUDIO_NET_MAX_CONCURRENCY = 2;
  function _drainAudioNetQueue() {
    while (_audioNetActive < AUDIO_NET_MAX_CONCURRENCY && _audioNetQueue.length) {
      var job = _audioNetQueue.shift();
      job();
    }
  }
  function _limitedFetch(url) {
    return new Promise(function (resolve, reject) {
      _audioNetQueue.push(function () {
        _audioNetActive += 1;
        var done = function () { _audioNetActive = Math.max(0, _audioNetActive - 1); _drainAudioNetQueue(); };
        var p;
        try { p = fetch(url); } catch (err) { done(); reject(err); return; }
        p.then(function (resp) { done(); resolve(resp); }, function (err) { done(); reject(err); });
      });
      _drainAudioNetQueue();
    });
  }

  // Dynamic dual-track Gothic BGM state (explore <-> combat)
  var bgmMasterGain = null;
  var bgmBuffers = { explore: null, combat: null };
  var bgmLoading = { explore: null, combat: null };
  var bgmFailed = { explore: false, combat: false };
  var bgmActive = { explore: null, combat: null }; // { source, gain }
  var bgmMode = 'explore';
  var bgmStarted = false;

  function isFileProtocol() {
    try {
      return typeof location !== 'undefined' && location && location.protocol === 'file:';
    } catch (_) {
      return false;
    }
  }

  function isMuted() {
    try {
      if (hasDoc) {
        var el = document.getElementById('setSfxMuted');
        if (el && typeof el.checked === 'boolean') return el.checked;
      }
      if (typeof localStorage !== 'undefined') {
        var fb = localStorage.getItem(MUTE_FALLBACK_KEY);
        if (fb === '1' || fb === '0') return fb === '1';
        var raw = localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.settings && typeof parsed.settings.sfxMuted === 'boolean') {
            return parsed.settings.sfxMuted;
          }
        }
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  function syncQuickMuteButtons() {
    if (!hasDoc) return;
    try {
      var muted = isMuted();
      var isEn = (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__)
        ? /^en/i.test(global.__DD_LANG__)
        : ((document.documentElement && /^en/i.test(document.documentElement.lang || '')) ||
           (global && global.G && /^en/i.test(String(global.G.lang || ''))));
      var icon = muted ? (isEn ? 'MUTE' : '静音') : (isEn ? 'SFX' : '音效');
      var tip = muted
        ? (isEn ? 'Unmute Audio (SFX & BGM) [M]' : '恢复音效与原声音乐 (M)')
        : (isEn ? 'Mute Audio (SFX & BGM) [M]' : '一键静音音效与原声音乐 (M)');
      var ids = ['btnQuickMuteHamlet', 'btnQuickMuteStage'];
      for (var i = 0; i < ids.length; i++) {
        var b = document.getElementById(ids[i]);
        if (!b) continue;
        b.textContent = icon;
        b.title = tip;
        b.setAttribute('aria-label', tip);
        b.setAttribute('aria-pressed', muted ? 'true' : 'false');
        if (b.classList) b.classList.toggle('is-muted', muted);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function syncBusGains() {
    if (!ctx || ctx.state === 'closed') return;
    var now = ctx.currentTime;
    var muted = isMuted();
    try {
      var mVol = getMasterVolume();
      if (masterGain && masterGain.gain) {
        var targetSfx = muted ? 0 : (MAX_PEAK_GAIN * getVolume() * mVol);
        if (typeof masterGain.gain.setTargetAtTime === 'function') {
          masterGain.gain.setTargetAtTime(targetSfx, now, 0.03);
        } else {
          masterGain.gain.setValueAtTime(targetSfx, now);
        }
      }
      if (bgmMasterGain && bgmMasterGain.gain) {
        var modeNorm = BGM_TRACK_NORM[bgmMode] || 1.0;
        var targetBgm = muted ? 0 : (DEFAULT_BGM_GAIN * getBgmVolume() * mVol * modeNorm);
        if (typeof bgmMasterGain.gain.setTargetAtTime === 'function') {
          bgmMasterGain.gain.setTargetAtTime(targetBgm, now, 0.06);
        } else {
          bgmMasterGain.gain.setValueAtTime(targetBgm, now);
        }
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function setMuted(flag) {
    var muted = !!flag;
    try {
      if (hasDoc) {
        var el = document.getElementById('setSfxMuted');
        if (el && typeof el.checked === 'boolean') el.checked = muted;
      }
      if (global && global.G) {
        if (!global.G.settings || typeof global.G.settings !== 'object') global.G.settings = {};
        global.G.settings.sfxMuted = muted;
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MUTE_FALLBACK_KEY, muted ? '1' : '0');
        var raw = localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && !parsed._integrity) {
            if (!parsed.settings || typeof parsed.settings !== 'object') parsed.settings = {};
            parsed.settings.sfxMuted = muted;
            localStorage.setItem('overload_dd_rpg_save_v1', JSON.stringify(parsed));
          }
        }
      }
      syncBusGains();
      syncQuickMuteButtons();
      if (global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('audio:mute_changed', { muted: muted });
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function getVolume() {
    if (cachedVolume !== null) return cachedVolume;
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(VOLUME_STORAGE_KEY);
        if (raw !== null && raw !== '') {
          var n = Number(raw);
          if (Number.isFinite(n)) {
            cachedVolume = Math.max(0, Math.min(1, n));
            return cachedVolume;
          }
        }
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    cachedVolume = DEFAULT_SFX_VOL;
    return cachedVolume;
  }

  function getMasterVolume() {
    if (cachedMasterVolume !== null) return cachedMasterVolume;
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(MASTER_VOLUME_STORAGE_KEY);
        if (raw !== null && raw !== '') {
          var n = Number(raw);
          if (Number.isFinite(n)) {
            cachedMasterVolume = Math.max(0, Math.min(1, n));
            return cachedMasterVolume;
          }
        }
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    cachedMasterVolume = 1.0;
    return cachedMasterVolume;
  }

  function setMasterVolume(vol) {
    var n = Number(vol);
    if (!Number.isFinite(n)) return getMasterVolume();
    cachedMasterVolume = Math.max(0, Math.min(1, Number(n.toFixed(2))));
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MASTER_VOLUME_STORAGE_KEY, String(cachedMasterVolume));
      }
      syncBusGains();
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return cachedMasterVolume;
  }

  function setVolume(vol) {
    var n = Number(vol);
    if (!Number.isFinite(n)) return getVolume();
    cachedVolume = Math.max(0, Math.min(1, Number(n.toFixed(2))));
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(VOLUME_STORAGE_KEY, String(cachedVolume));
      }
      syncBusGains();
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return cachedVolume;
  }

  function getBgmVolume() {
    if (cachedBgmVolume !== null) return cachedBgmVolume;
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(BGM_VOLUME_STORAGE_KEY);
        if (raw !== null && raw !== '') {
          var n = Number(raw);
          if (Number.isFinite(n)) {
            cachedBgmVolume = Math.max(0, Math.min(1, n));
            return cachedBgmVolume;
          }
        }
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    cachedBgmVolume = DEFAULT_BGM_VOL;
    return cachedBgmVolume;
  }

  function setBgmVolume(vol) {
    var n = Number(vol);
    if (!Number.isFinite(n)) return getBgmVolume();
    cachedBgmVolume = Math.max(0, Math.min(1, Number(n.toFixed(2))));
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(BGM_VOLUME_STORAGE_KEY, String(cachedBgmVolume));
      }
      syncBusGains();
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return cachedBgmVolume;
  }

  function makeSoftClipCurve(drive) {
    var samples = 1024;
    var curve = new Float32Array(samples);
    var k = Number.isFinite(drive) ? drive : 1.45;
    var norm = Math.tanh ? Math.tanh(k) : 1;
    for (var i = 0; i < samples; i++) {
      var x = (i * 2) / (samples - 1) - 1;
      curve[i] = Math.tanh ? (Math.tanh(x * k) / norm) : Math.max(-1, Math.min(1, x));
    }
    return curve;
  }

  function buildStoneCryptIR(audioCtx) {
    var sr = audioCtx.sampleRate || 44100;
    var dur = 0.36;
    var len = Math.max(1, Math.floor(sr * dur));
    var ir = audioCtx.createBuffer(2, len, sr);
    var left = ir.getChannelData(0);
    var right = ir.getChannelData(1);

    var seed = 0x51A7E01;
    function nextRand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return (seed / 4294967296) * 2 - 1;
    }

    var earlyL = [
      [0.011, 0.16], [0.018, -0.11], [0.027, 0.08]
    ];
    var earlyR = [
      [0.013, 0.15], [0.021, -0.10], [0.029, 0.07]
    ];
    var i, idx;
    for (i = 0; i < earlyL.length; i++) {
      idx = Math.min(len - 1, Math.floor(earlyL[i][0] * sr));
      left[idx] += earlyL[i][1];
    }
    for (i = 0; i < earlyR.length; i++) {
      idx = Math.min(len - 1, Math.floor(earlyR[i][0] * sr));
      right[idx] += earlyR[i][1];
    }

    var startLate = Math.min(len, Math.floor(0.032 * sr));
    var lpL = 0;
    var lpR = 0;
    for (i = startLate; i < len; i++) {
      var progress = (i - startLate) / Math.max(1, len - startLate);
      var env = Math.pow(1 - progress, 3.4) * 0.16;
      var alpha = 0.20 - progress * 0.12;
      lpL = lpL + alpha * (nextRand() - lpL);
      lpR = lpR + alpha * (nextRand() - lpR);
      left[i] += lpL * env;
      right[i] += lpR * env;
    }
    return ir;
  }

  function ensureBus() {
    var AC = global && (global.AudioContext || global.webkitAudioContext);
    if (!AC) return null;
    if (ctx && ctx.state === 'closed') {
      ctx = null;
      masterBus = null;
      masterGain = null;
      bgmMasterGain = null;
      softClipNode = null;
      convolverNode = null;
      wetBus = null;
      reverbEnabled = false;
      softClipEnabled = false;
      bgmActive.explore = null;
      bgmActive.combat = null;
      bgmStarted = false;
    }
    if (!ctx) {
      ctx = new AC();
      var comp = (typeof ctx.createDynamicsCompressor === 'function') ? ctx.createDynamicsCompressor() : null;
      var gain = ctx.createGain();
      masterGain = gain;
      gain.gain.setValueAtTime(isMuted() ? 0 : (MAX_PEAK_GAIN * getVolume() * getMasterVolume()), ctx.currentTime);

      var compEntry = gain;
      if (comp) {
        comp.threshold.setValueAtTime(-8, ctx.currentTime);
        comp.knee.setValueAtTime(18, ctx.currentTime);
        comp.ratio.setValueAtTime(4, ctx.currentTime);
        comp.attack.setValueAtTime(0.005, ctx.currentTime);
        comp.release.setValueAtTime(0.16, ctx.currentTime);
        comp.connect(gain);
        gain.connect(ctx.destination);
        compEntry = comp;
      } else {
        gain.connect(ctx.destination);
      }

      // Separate BGM master gain straight to destination so SFX compressor never pumps the music
      bgmMasterGain = ctx.createGain();
      bgmMasterGain.gain.setValueAtTime(isMuted() ? 0 : (DEFAULT_BGM_GAIN * getBgmVolume() * getMasterVolume() * (BGM_TRACK_NORM[bgmMode] || 1.0)), ctx.currentTime);
      bgmMasterGain.connect(ctx.destination);

      // Warm WaveShaperNode soft-clip saturation ahead of compressor (guarded for mock AudioContexts)
      if (typeof ctx.createWaveShaper === 'function') {
        try {
          var shaper = ctx.createWaveShaper();
          shaper.curve = makeSoftClipCurve(1.04);
          shaper.oversample = '2x';
          shaper.connect(compEntry);
          softClipNode = shaper;
          softClipEnabled = true;
          masterBus = shaper;
        } catch (_) {
          softClipEnabled = false;
          masterBus = compEntry;
        }
      } else {
        softClipEnabled = false;
        masterBus = compEntry;
      }

      // Stereo Stone-Crypt ConvolverNode Reverb Bus (guarded for mock AudioContexts)
      if (typeof ctx.createConvolver === 'function' && typeof ctx.createBuffer === 'function') {
        try {
          var conv = ctx.createConvolver();
          conv.buffer = buildStoneCryptIR(ctx);
          var wetIn = ctx.createGain();
          wetIn.gain.setValueAtTime(1.0, ctx.currentTime);
          var damp = (typeof ctx.createBiquadFilter === 'function') ? ctx.createBiquadFilter() : null;
          var wetReturn = ctx.createGain();
          wetReturn.gain.setValueAtTime(0.18, ctx.currentTime);
          if (damp) {
            damp.type = 'lowpass';
            damp.frequency.setValueAtTime(1850, ctx.currentTime);
            damp.Q.setValueAtTime(0.7, ctx.currentTime);
            wetIn.connect(conv);
            conv.connect(damp);
            damp.connect(wetReturn);
          } else {
            wetIn.connect(conv);
            conv.connect(wetReturn);
          }
          wetReturn.connect(masterBus);
          convolverNode = conv;
          wetBus = wetIn;
          reverbEnabled = true;
        } catch (_) {
          convolverNode = null;
          wetBus = null;
          reverbEnabled = false;
        }
      }
    }
    if ((ctx.state === 'suspended' || ctx.state === 'interrupted') && typeof ctx.resume === 'function') {
      try {
        var p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(function (_ddErr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ddErr); });
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    return masterBus;
  }

  function decodeAudioCompat(audioCtx, arrayBuf) {
    return new Promise(function (resolve, reject) {
      try {
        var maybePromise = audioCtx.decodeAudioData(
          arrayBuf,
          function (decoded) { resolve(decoded); },
          function (err) { reject(err || new Error('decode_failed')); }
        );
        if (maybePromise && typeof maybePromise.then === 'function') {
          maybePromise.then(resolve, reject);
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  // ── Hybrid Real-Sample Loader (assets/dd_audio/<sample>.mp3) ──
  function resolveSampleId(cueKey) {
    var key = resolveSfxKey(cueKey);
    if (!key) return '';
    if (Object.prototype.hasOwnProperty.call(CUE_SAMPLE_MAP, key)) return CUE_SAMPLE_MAP[key];
    if (FOLEY_SAMPLES.indexOf(key) !== -1) return key;
    return '';
  }

  function loadSample(cueOrSample, urlOverride) {
    var sampleId = (FOLEY_SAMPLES.indexOf(cueOrSample) !== -1) ? cueOrSample : resolveSampleId(cueOrSample);
    if (!sampleId) return Promise.resolve(null);
    if (sampleCache[sampleId]) return Promise.resolve(sampleCache[sampleId]);
    if (sampleFailed[sampleId]) return Promise.resolve(null);
    if (sampleInflight[sampleId]) return sampleInflight[sampleId];
    if (typeof fetch !== 'function' || isFileProtocol()) {
      sampleFailed[sampleId] = true;
      return Promise.resolve(null);
    }
    var url = urlOverride || (SAMPLE_BASE_PATH + encodeURIComponent(sampleId) + '.mp3');
    var rawProm = (!urlOverride && sampleRawCache[sampleId])
      ? Promise.resolve(sampleRawCache[sampleId].slice(0))
      : _limitedFetch(url).then(function (resp) {
          if (!resp || !resp.ok) throw new Error('missing');
          return resp.arrayBuffer();
        });
    var prom = rawProm.then(function (arrBuf) {
      var bus = ensureBus();
      if (!bus || !ctx || typeof ctx.decodeAudioData !== 'function') throw new Error('no_ctx');
      return decodeAudioCompat(ctx, arrBuf);
    }).then(function (decoded) {
      if (decoded) sampleCache[sampleId] = decoded;
      delete sampleInflight[sampleId];
      return decoded || null;
    }).catch(function () {
      sampleFailed[sampleId] = true;
      delete sampleInflight[sampleId];
      return null;
    });
    sampleInflight[sampleId] = prom;
    return prom;
  }

  function preloadSample(cueKey, urlOverride) {
    return loadSample(cueKey, urlOverride);
  }

  function preloadSamples(cueKeys) {
    var list = Array.isArray(cueKeys) ? cueKeys : FOLEY_SAMPLES;
    return Promise.all(list.map(function (k) { return loadSample(k); }));
  }

  function registerSampleBuffer(cueOrSample, audioBuffer) {
    var sampleId = (FOLEY_SAMPLES.indexOf(cueOrSample) !== -1) ? cueOrSample : resolveSampleId(cueOrSample);
    if (!sampleId || !audioBuffer) return false;
    sampleCache[sampleId] = audioBuffer;
    delete sampleFailed[sampleId];
    return true;
  }

  // ── Dynamic Dual-Track Gothic Orchestral BGM Controller (bgm_explore <-> bgm_combat) ──
  function loadBgmTrack(mode) {
    var m = (mode === 'combat') ? 'combat' : 'explore';
    if (bgmBuffers[m]) return Promise.resolve(bgmBuffers[m]);
    if (bgmFailed[m]) return Promise.resolve(null);
    if (bgmLoading[m]) return bgmLoading[m];
    if (typeof fetch !== 'function' || isFileProtocol()) {
      bgmFailed[m] = true;
      return Promise.resolve(null);
    }
    var url = SAMPLE_BASE_PATH + (m === 'combat' ? 'bgm_combat.mp3' : 'bgm_explore.mp3');
    var prom = _limitedFetch(url).then(function (resp) {
      if (!resp || !resp.ok) throw new Error('bgm_missing');
      return resp.arrayBuffer();
    }).then(function (arrBuf) {
      var bus = ensureBus();
      if (!bus || !ctx || typeof ctx.decodeAudioData !== 'function') throw new Error('no_ctx');
      return decodeAudioCompat(ctx, arrBuf);
    }).then(function (decoded) {
      if (decoded) bgmBuffers[m] = decoded;
      bgmLoading[m] = null;
      return decoded || null;
    }).catch(function () {
      bgmFailed[m] = true;
      bgmLoading[m] = null;
      return null;
    });
    bgmLoading[m] = prom;
    return prom;
  }

  function ensureBgmTrackPlaying(mode, fadeInSec) {
    var m = (mode === 'combat') ? 'combat' : 'explore';
    var buf = bgmBuffers[m];
    if (!buf || !ctx || !bgmMasterGain) return false;
    if (bgmActive[m] && bgmActive[m].source) {
      try {
        var now = ctx.currentTime;
        var g = bgmActive[m].gain.gain;
        if (typeof g.cancelScheduledValues === 'function') g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(1.0, now + Math.max(0.05, fadeInSec || 1.0));
        return true;
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    try {
      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      var trackGain = ctx.createGain();
      var t0 = ctx.currentTime;
      trackGain.gain.setValueAtTime(0.0001, t0);
      trackGain.gain.linearRampToValueAtTime(1.0, t0 + Math.max(0.05, fadeInSec || 1.0));
      src.connect(trackGain);
      trackGain.connect(bgmMasterGain);
      src.start(t0);
      bgmActive[m] = { source: src, gain: trackGain };
      bgmStarted = true;
      return true;
    } catch (_) {
      return false;
    }
  }

  function fadeOutBgmTrack(mode, fadeOutSec) {
    var m = (mode === 'combat') ? 'combat' : 'explore';
    var entry = bgmActive[m];
    if (!entry || !ctx) return;
    bgmActive[m] = null;
    try {
      var now = ctx.currentTime;
      var dur = Math.max(0.08, fadeOutSec || 1.2);
      var g = entry.gain.gain;
      if (typeof g.cancelScheduledValues === 'function') g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.linearRampToValueAtTime(0.0001, now + dur);
      var _stopFade = function () {
        try { entry.source.stop(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        try { entry.source.disconnect(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        try { entry.gain.disconnect(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      };
      if (typeof setTimeout === 'function') setTimeout(_stopFade, Math.ceil((dur + 0.12) * 1000));
      else _stopFade();
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function setBgmMode(mode, crossfadeSec) {
    var target = (mode === 'combat') ? 'combat' : 'explore';
    var fadeSec = Number.isFinite(crossfadeSec) ? crossfadeSec : (target === 'combat' ? 1.2 : 1.5);
    var prevMode = bgmMode;
    bgmMode = target;
    syncBusGains();
    if (!gestureUnlocked || !ensureBus()) return false;
    if (prevMode === target && bgmActive[target]) return true;
    var other = (target === 'combat') ? 'explore' : 'combat';
    loadBgmTrack(target).then(function (decoded) {
      if (!decoded || bgmMode !== target) return;
      ensureBgmTrackPlaying(target, fadeSec);
      if (bgmActive[other]) fadeOutBgmTrack(other, fadeSec);
    });
    return true;
  }

  function stopBgm(fadeSec) {
    fadeOutBgmTrack('explore', fadeSec || 0.4);
    fadeOutBgmTrack('combat', fadeSec || 0.4);
    bgmStarted = false;
  }

  function unlockAudio() {
    gestureUnlocked = true;
    var bus = ensureBus();
    if (bus && !isFileProtocol()) {
      // Asynchronously warm core foley samples & start gothic explore BGM after first gesture
      preloadSamples(FOLEY_SAMPLES);
      loadBgmTrack('explore').then(function (decoded) {
        if (decoded && !bgmStarted && bgmMode === 'explore') {
          ensureBgmTrackPlaying('explore', 1.2);
        }
      });
      loadBgmTrack('combat');
    }
    return !!bus;
  }

  // Per-cue modulation state (humanization + caller opts)
  var _activeGainScale = 1.0;
  var _activePitchMul = 1.0;
  var _jitterPitch = 1.0;
  var _jitterFilter = 1.0;
  var _activeWet = 0.25;

  function routeNode(node, wetOverride) {
    if (!node || !masterBus || !ctx) return;
    node.connect(masterBus);
    var wetAmt = Number.isFinite(wetOverride) ? wetOverride : _activeWet;
    if (wetBus && wetAmt > 0.005) {
      try {
        var send = ctx.createGain();
        send.gain.setValueAtTime(Math.min(0.45, Math.max(0, wetAmt)), ctx.currentTime);
        node.connect(send);
        send.connect(wetBus);
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
  }

  // Layer (a): 8–18ms sharp transient crack / impact snap (HPF/BPF noise burst)
  function playTransientCrack(cutoffHz, dur, vol, delay, filterType, qVal, wetOverride) {
    try {
      var bus = ensureBus();
      if (!bus || !ctx || isMuted()) return false;
      var safeDelay = Math.max(0, Number.isFinite(delay) ? delay : 0);
      var safeDur = Math.max(0.008, Math.min(0.06, Number.isFinite(dur) ? dur : 0.014));
      var now = ctx.currentTime + safeDelay;
      var len = Math.max(1, Math.floor((ctx.sampleRate || 44100) * safeDur));
      var buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var env = Math.exp(-i / (len * 0.28));
        data[i] = (Math.random() * 2 - 1) * env;
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var flt = ctx.createBiquadFilter();
      flt.type = filterType || 'highpass';
      var hz = Math.min(11000, Math.max(180, (Number.isFinite(cutoffHz) ? cutoffHz : 1850) * _jitterFilter));
      flt.frequency.setValueAtTime(hz, now);
      flt.Q.setValueAtTime(Number.isFinite(qVal) ? qVal : 1.0, now);
      var g = ctx.createGain();
      var peak = Math.min(0.32, Math.max(0.002, (Number.isFinite(vol) ? vol : 0.16) * _activeGainScale));
      g.gain.setValueAtTime(peak, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + safeDur);
      src.connect(flt);
      flt.connect(g);
      routeNode(g, wetOverride);
      src.start(now);
      src.stop(now + safeDur + 0.005);
      return true;
    } catch (_) {
      return false;
    }
  }

  // Preserved & upgraded filtered impact noise burst (keeps static contract bufferSource -> biquadFilter -> gain -> bus)
  function playImpactNoiseSynth(intensity, opts) {
    try {
      var bus = ensureBus();
      if (!bus || !ctx || isMuted()) return false;
      var o = opts || {};
      var safeDelay = Math.max(0, Number.isFinite(o.delay) ? o.delay : 0);
      var now = ctx.currentTime + safeDelay;
      var amp = intensity >= 1.3 ? 1.4 : (intensity || 1.0);
      var dur = Number.isFinite(o.dur) ? o.dur : (amp >= 1.3 ? 0.095 : 0.055);
      var len = Math.max(1, Math.floor((ctx.sampleRate || 44100) * dur));
      var buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.30));
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var flt = ctx.createBiquadFilter();
      flt.type = o.filterType || 'bandpass';
      var baseFreq = Number.isFinite(o.freq) ? o.freq : (amp >= 1.3 ? 1320 : 880);
      flt.frequency.setValueAtTime(Math.min(10000, Math.max(160, baseFreq * _jitterFilter)), now);
      flt.Q.setValueAtTime(Number.isFinite(o.q) ? o.q : 1.15, now);
      var g = ctx.createGain();
      var peak = Math.min(0.28, 0.14 * amp * _activeGainScale);
      g.gain.setValueAtTime(Math.max(0.002, peak), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(bus);
      if (wetBus && _activeWet > 0.005) {
        try {
          var ws = ctx.createGain();
          ws.gain.setValueAtTime(Math.min(0.42, _activeWet), now);
          g.connect(ws);
          ws.connect(wetBus);
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }
      src.start(now);
      src.stop(now + dur);
      return true;
    } catch (_) {
      return false;
    }
  }

  var _fallbackBodyBuf = null;
  var _fallbackThumpBuf = null;
  function getFallbackPercBuffer(audioCtx, isSub) {
    if (isSub && _fallbackThumpBuf) return _fallbackThumpBuf;
    if (!isSub && _fallbackBodyBuf) return _fallbackBodyBuf;
    if (!audioCtx || typeof audioCtx.createBuffer !== 'function') return null;
    var sr = audioCtx.sampleRate || 44100;
    var dur = isSub ? 0.18 : 0.16;
    var len = Math.max(1, Math.floor(sr * dur));
    var buf = audioCtx.createBuffer(1, len, sr);
    var ch = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      var t = i / sr;
      var env = Math.exp(-t * (isSub ? 22 : 28));
      if (isSub) {
        var freq = 72 * Math.exp(-t * 4.5);
        ch[i] = Math.sin(2 * Math.PI * freq * t) * env * 0.85;
      } else {
        var n = (Math.random() * 2 - 1) * 0.45 + Math.sin(2 * Math.PI * 240 * t) * 0.55;
        ch[i] = n * env * 0.7;
      }
    }
    if (isSub) _fallbackThumpBuf = buf;
    else _fallbackBodyBuf = buf;
    return buf;
  }

  // Layer (b): Zero-oscillator filtered percussive body fallback (used only while MP3 sample is still decoding)
  function playInharmonicBody(carrierStart, carrierEnd, modRatio, modIndex, dur, vol, delay, filterHz, wetOverride) {
    try {
      var bus = ensureBus();
      if (!bus || !ctx || isMuted()) return false;
      var buf = getFallbackPercBuffer(ctx, false);
      if (!buf) return false;
      var safeDelay = Math.max(0, Number.isFinite(delay) ? delay : 0);
      var safeDur = Math.max(0.025, Math.min(0.24, Number.isFinite(dur) ? dur : 0.14));
      var now = ctx.currentTime + safeDelay;
      var cStart = Math.min(9000, Math.max(45, (Number.isFinite(carrierStart) ? carrierStart : 260) * _activePitchMul * _jitterPitch));

      var src = ctx.createBufferSource();
      src.buffer = buf;
      if (src.playbackRate && typeof src.playbackRate.setValueAtTime === 'function') {
        src.playbackRate.setValueAtTime(Math.max(0.45, Math.min(2.2, cStart / 260)), now);
      }

      var flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      var fStart = Math.min(1650, Math.max(220, (Number.isFinite(filterHz) ? filterHz : (cStart * 2.4)) * _jitterFilter));
      var fEnd = Math.max(160, fStart * 0.36);
      flt.frequency.setValueAtTime(fStart, now);
      flt.frequency.exponentialRampToValueAtTime(fEnd, now + safeDur);
      flt.Q.setValueAtTime(0.75, now);

      var env = ctx.createGain();
      var peak = Math.min(0.18, Math.max(0.006, (Number.isFinite(vol) ? vol : 0.14) * 0.42 * _activeGainScale));
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + Math.min(0.006, safeDur * 0.25));
      env.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

      src.connect(flt);
      flt.connect(env);
      routeNode(env, wetOverride);

      src.start(now);
      src.stop(now + safeDur + 0.015);
      return true;
    } catch (_) {
      return false;
    }
  }

  // Layer (c): Zero-oscillator chest-thump sub-bass punch via AudioBufferSourceNode
  function playSubThump(startHz, endHz, dur, vol, delay) {
    try {
      var bus = ensureBus();
      if (!bus || !ctx || isMuted()) return false;
      var buf = getFallbackPercBuffer(ctx, true);
      if (!buf) return false;
      var safeDelay = Math.max(0, Number.isFinite(delay) ? delay : 0);
      var safeDur = Math.max(0.04, Math.min(0.22, Number.isFinite(dur) ? dur : 0.14));
      var now = ctx.currentTime + safeDelay;
      var sHz = Math.min(115, Math.max(45, (Number.isFinite(startHz) ? startHz : 76) * (1 + (_jitterPitch - 1) * 0.5)));

      var src = ctx.createBufferSource();
      src.buffer = buf;
      if (src.playbackRate && typeof src.playbackRate.setValueAtTime === 'function') {
        src.playbackRate.setValueAtTime(Math.max(0.55, Math.min(1.65, sHz / 72)), now);
      }

      var lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(175, now);
      lp.Q.setValueAtTime(0.7, now);

      var g = ctx.createGain();
      var peak = Math.min(0.32, Math.max(0.01, (Number.isFinite(vol) ? vol : 0.20) * _activeGainScale));
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

      src.connect(lp);
      lp.connect(g);
      routeNode(g, 0.08);

      src.start(now);
      src.stop(now + safeDur + 0.015);
      return true;
    } catch (_) {
      return false;
    }
  }

  function playDarkBell(baseHz, dur, vol, delay, modRatio, wetOverride) {
    playInharmonicBody(baseHz, baseHz * 0.992, modRatio || 2.756, 2.2, dur, vol, delay, baseHz * 4.2, wetOverride);
    playInharmonicBody(baseHz * 2.008, baseHz * 1.996, 1.414, 0.8, dur * 0.68, vol * 0.42, (delay || 0) + 0.004, baseHz * 5.2, wetOverride);
  }

  // Hybrid real-sample playback with +/-6% playbackRate jitter + stone-crypt reverb bus
  function playCachedSample(sampleId, cueKey) {
    var buf = sampleCache[sampleId];
    if (!buf) return false;
    try {
      var bus = ensureBus();
      if (!bus || !ctx || isMuted()) return false;
      var now = ctx.currentTime;
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var isUiClick = (cueKey === 'ui_click');
      var rateJitter = 1 + (Math.random() * 2 - 1) * (isUiClick ? 0.02 : 0.06);
      if (src.playbackRate && typeof src.playbackRate.setValueAtTime === 'function') {
        var baseRate = isUiClick ? 1.65 : _activePitchMul;
        src.playbackRate.setValueAtTime(Math.max(0.55, Math.min(1.95, baseRate * rateJitter)), now);
      }
      var g = ctx.createGain();
      var normMul = Object.prototype.hasOwnProperty.call(SAMPLE_GAIN_NORM, sampleId) ? SAMPLE_GAIN_NORM[sampleId] : 1.0;
      var gainVal = isUiClick
        ? Math.min(0.28, Math.max(0.04, 0.22 * _activeGainScale))
        : Math.min(0.72, Math.max(0.08, 0.52 * normMul * _activeGainScale));
      g.gain.setValueAtTime(gainVal, now);
      if (isUiClick) {
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      }
      if (typeof ctx.createBiquadFilter === 'function') {
        var warmth = ctx.createBiquadFilter();
        warmth.type = 'lowpass';
        warmth.frequency.setValueAtTime(isUiClick ? 3200 : 5600, now);
        warmth.Q.setValueAtTime(0.7, now);
        src.connect(warmth);
        warmth.connect(g);
      } else {
        src.connect(g);
      }
      routeNode(g, isUiClick ? 0.0 : Math.min(0.18, _activeWet * 0.5));
      src.start(now);
      if (isUiClick) src.stop(now + 0.06);
      return true;
    } catch (_) {
      return false;
    }
  }

  var CUE_WET_LEVELS = {
    ui_click: 0.0,
    equip: 0.14,
    dodge: 0.18,
    hit: 0.24,
    hit_heavy: 0.28,
    crit: 0.30,
    crit_spotlight: 0.34,
    kill_execute: 0.34,
    lethal_execute: 0.35,
    shield_block: 0.28,
    armor_break: 0.30,
    break_shatter: 0.34,
    break_chip: 0.24,
    hurt: 0.24,
    bleed: 0.22,
    blight: 0.25,
    stun: 0.28,
    heal: 0.30,
    stress: 0.30,
    deaths_door: 0.35,
    deaths_door_save: 0.33,
    boss_phase2: 0.35,
    boss_roar: 0.35,
    boss_charge_warn: 0.32,
    boss_unique_mech: 0.34,
    telegraph_warn: 0.28,
    fire_cast: 0.30,
    ice_cast: 0.30,
    lightning_cast: 0.32,
    curse_cast: 0.34,
    reaction: 0.30,
    reaction_thermal: 0.30,
    reaction_arcane: 0.34,
    rx_triple: 0.35,
    resonance_burst: 0.34,
    virtue_chime: 0.35,
    virtue: 0.35,
    affliction_toll: 0.35,
    relic_drop: 0.34,
    chest_coin: 0.30,
    bounty_complete: 0.32,
    victory: 0.35,
    camp_rest: 0.28,
    forge: 0.32,
    door_open: 0.32,
    trap_snap: 0.26,
    torch_ignite: 0.28,
    tile_zone_deploy: 0.26,
    tile_zone_trigger: 0.26,
    bomb_detonate: 0.34,
    unit_link_bind: 0.28,
    stance_shift: 0.22,
    stage2_awaken: 0.34,
    set_proc_2: 0.26,
    set_proc_4: 0.30,
    set_proc_6: 0.34
  };

  // All 56 cues with 3-layer physical synthesis fallback (used instantly before sample cache warms or on decode error)
  var SFX_LIBRARY = {
    hit: function () {
      playImpactNoiseSynth(1.0, { freq: 1150, dur: 0.048, q: 1.0 });
      playInharmonicBody(185, 76, 1.732, 1.7, 0.11, 0.18, 0, 1350);
      playSubThump(76, 40, 0.10, 0.20, 0);
    },
    hit_heavy: function () {
      playImpactNoiseSynth(1.28, { freq: 920, dur: 0.072, q: 0.9 });
      playTransientCrack(2400, 0.015, 0.17, 0, 'highpass', 0.9);
      playInharmonicBody(155, 58, 2.13, 2.3, 0.17, 0.22, 0.005, 1180);
      playSubThump(82, 34, 0.17, 0.28, 0);
    },
    crit: function () {
      playImpactNoiseSynth(1.42, { freq: 1480, dur: 0.082, q: 1.1 });
      playTransientCrack(3400, 0.016, 0.20, 0, 'highpass', 1.1);
      playInharmonicBody(480, 165, 1.414, 3.1, 0.19, 0.22, 0.004, 2800);
      playInharmonicBody(860, 420, 2.37, 1.6, 0.14, 0.13, 0.015, 3600);
      playSubThump(85, 34, 0.21, 0.29, 0.008);
    },
    crit_spotlight: function () {
      playImpactNoiseSynth(1.55, { freq: 1380, dur: 0.10, q: 1.0 });
      playTransientCrack(3800, 0.018, 0.22, 0, 'highpass', 1.0);
      playInharmonicBody(220, 74, 1.414, 3.4, 0.26, 0.24, 0.005, 2200);
      playDarkBell(660, 0.30, 0.15, 0.02, 2.756);
      playSubThump(84, 30, 0.32, 0.33, 0);
    },
    kill_execute: function () {
      playImpactNoiseSynth(1.5, { freq: 1240, dur: 0.095, q: 0.95 });
      playTransientCrack(3100, 0.018, 0.20, 0, 'highpass', 1.0);
      playInharmonicBody(190, 62, 2.37, 2.8, 0.28, 0.22, 0, 1800);
      playSubThump(82, 32, 0.34, 0.32, 0);
      playDarkBell(587.33, 0.34, 0.14, 0.14, 2.756);
    },
    lethal_execute: function () {
      playImpactNoiseSynth(1.52, { freq: 1520, dur: 0.095, q: 1.05 });
      playTransientCrack(4200, 0.016, 0.22, 0, 'highpass', 1.1);
      playInharmonicBody(640, 190, 1.414, 3.2, 0.20, 0.22, 0, 3200);
      playDarkBell(880, 0.28, 0.15, 0.06, 2.37);
      playSubThump(80, 32, 0.28, 0.30, 0.01);
    },
    shield_block: function () {
      playImpactNoiseSynth(0.8, { freq: 1750, dur: 0.045, q: 1.6 });
      playTransientCrack(3200, 0.012, 0.18, 0, 'bandpass', 1.8);
      playInharmonicBody(720, 540, 2.37, 2.9, 0.18, 0.18, 0.003, 3400);
      playSubThump(72, 46, 0.09, 0.16, 0);
    },
    armor_break: function () {
      playImpactNoiseSynth(1.2, { freq: 1650, dur: 0.075, q: 1.2 });
      playTransientCrack(3600, 0.016, 0.21, 0, 'highpass', 1.0);
      playInharmonicBody(940, 240, 2.618, 3.0, 0.18, 0.20, 0, 3200);
      playInharmonicBody(340, 110, 1.732, 2.1, 0.18, 0.16, 0.025, 1600);
      playSubThump(78, 36, 0.16, 0.22, 0.01);
    },
    break_shatter: function () {
      playImpactNoiseSynth(1.35, { freq: 2100, dur: 0.095, q: 1.1 });
      playTransientCrack(4400, 0.018, 0.22, 0, 'highpass', 0.9);
      playInharmonicBody(1480, 520, 3.141, 2.8, 0.22, 0.20, 0, 4800);
      playInharmonicBody(960, 340, 2.37, 2.4, 0.20, 0.16, 0.022, 3600);
      playSubThump(84, 34, 0.24, 0.28, 0.008);
    },
    break_chip: function () {
      playImpactNoiseSynth(0.85, { freq: 1950, dur: 0.04, q: 1.5 });
      playTransientCrack(3900, 0.010, 0.16, 0, 'highpass', 1.2);
      playInharmonicBody(1240, 760, 2.756, 2.2, 0.09, 0.15, 0, 3800);
    },
    dodge: function () {
      playImpactNoiseSynth(0.5, { freq: 960, dur: 0.065, filterType: 'bandpass', q: 1.4 });
      playTransientCrack(1400, 0.018, 0.10, 0.01, 'bandpass', 1.6);
      playInharmonicBody(420, 210, 1.5, 0.7, 0.10, 0.10, 0, 1400);
    },
    hurt: function () {
      playTransientCrack(1800, 0.014, 0.15, 0, 'bandpass', 1.3);
      playInharmonicBody(195, 92, 1.732, 1.8, 0.12, 0.16, 0, 1100);
      playSubThump(72, 38, 0.11, 0.18, 0);
    },
    bleed: function () {
      playTransientCrack(2800, 0.014, 0.14, 0, 'bandpass', 1.5);
      playInharmonicBody(240, 118, 1.732, 1.9, 0.14, 0.14, 0.005, 1300);
      playSubThump(64, 38, 0.09, 0.13, 0);
    },
    blight: function () {
      playTransientCrack(1600, 0.018, 0.11, 0, 'bandpass', 2.2);
      playInharmonicBody(310, 480, 1.618, 1.6, 0.12, 0.12, 0, 1450);
      playInharmonicBody(440, 195, 2.13, 1.4, 0.15, 0.12, 0.055, 1100);
    },
    stun: function () {
      playTransientCrack(2200, 0.014, 0.15, 0, 'highpass', 1.0);
      playDarkBell(780, 0.22, 0.14, 0, 2.756);
      playInharmonicBody(520, 380, 1.414, 1.8, 0.16, 0.11, 0.05, 1900);
      playSubThump(68, 42, 0.10, 0.15, 0);
    },
    heal: function () {
      playTransientCrack(2600, 0.012, 0.06, 0, 'bandpass', 2.0);
      playInharmonicBody(392.0, 440.0, 2.0, 0.45, 0.22, 0.13, 0, 2100);
      playInharmonicBody(587.33, 659.25, 2.0, 0.40, 0.26, 0.13, 0.065, 2600);
    },
    stress: function () {
      playTransientCrack(1200, 0.018, 0.12, 0, 'bandpass', 1.4);
      playInharmonicBody(228, 206, 1.414, 2.4, 0.26, 0.14, 0, 1100);
      playInharmonicBody(241, 198, 2.13, 2.0, 0.28, 0.12, 0.025, 950);
      playSubThump(58, 38, 0.20, 0.16, 0);
    },
    deaths_door: function () {
      playSubThump(68, 36, 0.22, 0.30, 0);
      playSubThump(62, 32, 0.26, 0.26, 0.22);
      playDarkBell(110, 0.52, 0.15, 0.02, 2.756);
      playTransientCrack(900, 0.016, 0.09, 0, 'bandpass', 1.2);
    },
    deaths_door_save: function () {
      playTransientCrack(2800, 0.012, 0.10, 0, 'highpass', 1.2);
      playDarkBell(392.0, 0.26, 0.15, 0, 2.0);
      playDarkBell(587.33, 0.34, 0.16, 0.08, 2.0);
      playSubThump(72, 48, 0.16, 0.16, 0);
    },
    virtue_chime: function () {
      playTransientCrack(3400, 0.012, 0.08, 0, 'highpass', 1.4);
      playDarkBell(523.25, 0.28, 0.15, 0, 2.0);
      playDarkBell(783.99, 0.36, 0.16, 0.08, 2.0);
    },
    virtue: function () {
      playTransientCrack(3400, 0.012, 0.08, 0, 'highpass', 1.4);
      playDarkBell(523.25, 0.28, 0.15, 0, 2.0);
      playDarkBell(783.99, 0.36, 0.16, 0.08, 2.0);
    },
    affliction_toll: function () {
      playTransientCrack(1100, 0.018, 0.13, 0, 'bandpass', 1.2);
      playDarkBell(146.83, 0.42, 0.18, 0, 2.756);
      playDarkBell(103.83, 0.48, 0.18, 0.11, 2.756);
      playSubThump(64, 34, 0.30, 0.24, 0);
    },
    boss_phase2: function () {
      playImpactNoiseSynth(1.3, { freq: 680, dur: 0.12, q: 0.8 });
      playInharmonicBody(118, 52, 1.5, 2.6, 0.38, 0.20, 0, 920);
      playInharmonicBody(88, 41.2, 2.37, 2.2, 0.42, 0.20, 0.10, 760);
      playSubThump(76, 30, 0.40, 0.30, 0);
    },
    boss_roar: function () {
      playImpactNoiseSynth(1.25, { freq: 560, dur: 0.14, q: 0.75 });
      playInharmonicBody(132, 62, 1.618, 2.8, 0.36, 0.20, 0, 880);
      playInharmonicBody(96, 48, 1.414, 2.2, 0.38, 0.18, 0.08, 720);
      playSubThump(72, 32, 0.36, 0.28, 0);
    },
    boss_charge_warn: function () {
      playTransientCrack(1600, 0.016, 0.14, 0, 'bandpass', 1.4);
      playInharmonicBody(146.83, 277.18, 1.5, 2.5, 0.28, 0.19, 0, 1300);
      playInharmonicBody(155.56, 293.66, 2.37, 2.0, 0.28, 0.14, 0.05, 1600);
      playSubThump(74, 48, 0.32, 0.24, 0.08);
    },
    boss_unique_mech: function () {
      playImpactNoiseSynth(1.15, { freq: 980, dur: 0.09, q: 1.0 });
      playInharmonicBody(104, 54, 2.37, 2.8, 0.32, 0.19, 0, 1200);
      playDarkBell(220, 0.30, 0.14, 0.06, 2.756);
      playSubThump(74, 34, 0.28, 0.24, 0);
    },
    telegraph_warn: function () {
      playTransientCrack(1450, 0.014, 0.11, 0, 'bandpass', 1.5);
      playInharmonicBody(196, 146.83, 1.5, 1.9, 0.22, 0.15, 0, 1150);
      playInharmonicBody(146.83, 110, 2.37, 1.6, 0.24, 0.15, 0.09, 980);
      playSubThump(66, 42, 0.18, 0.16, 0);
    },
    fire_cast: function () {
      playImpactNoiseSynth(1.2, { freq: 900, dur: 0.11, q: 0.8 });
      playInharmonicBody(260, 520, 1.732, 2.2, 0.22, 0.17, 0, 2200);
      playSubThump(80, 38, 0.18, 0.22, 0);
    },
    ice_cast: function () {
      playTransientCrack(4200, 0.016, 0.16, 0, 'highpass', 1.2);
      playDarkBell(1180, 0.24, 0.15, 0, 3.141);
      playDarkBell(1640, 0.20, 0.12, 0.03, 2.756);
    },
    lightning_cast: function () {
      playImpactNoiseSynth(1.3, { freq: 2400, dur: 0.08, q: 1.0 });
      playTransientCrack(4600, 0.014, 0.20, 0, 'highpass', 1.0);
      playInharmonicBody(720, 280, 1.414, 3.0, 0.16, 0.18, 0, 4200);
      playSubThump(84, 36, 0.14, 0.20, 0.01);
    },
    curse_cast: function () {
      playTransientCrack(1300, 0.018, 0.12, 0, 'bandpass', 1.5);
      playDarkBell(185, 0.34, 0.16, 0, 2.756);
      playInharmonicBody(140, 96, 1.618, 2.2, 0.30, 0.15, 0.04, 1000);
      playSubThump(62, 34, 0.26, 0.20, 0);
    },
    reaction: function () {
      playTransientCrack(3200, 0.015, 0.15, 0, 'highpass', 1.0);
      playInharmonicBody(392, 740, 1.414, 1.8, 0.18, 0.17, 0, 2800);
      playDarkBell(587.33, 0.24, 0.15, 0.05, 2.0);
      playSubThump(76, 42, 0.14, 0.18, 0);
    },
    reaction_thermal: function () {
      playImpactNoiseSynth(1.2, { freq: 1450, dur: 0.085, q: 0.95 });
      playTransientCrack(3600, 0.016, 0.18, 0, 'highpass', 1.0);
      playInharmonicBody(320, 780, 1.732, 2.5, 0.18, 0.18, 0, 2600);
      playInharmonicBody(620, 1180, 1.414, 1.6, 0.18, 0.14, 0.04, 3400);
      playSubThump(82, 36, 0.20, 0.24, 0.015);
    },
    reaction_arcane: function () {
      playTransientCrack(2800, 0.016, 0.12, 0, 'bandpass', 1.6);
      playDarkBell(293.66, 0.26, 0.16, 0, 2.756);
      playDarkBell(440.0, 0.28, 0.15, 0.055, 2.37);
      playSubThump(72, 38, 0.24, 0.20, 0.015);
    },
    rx_triple: function () {
      playImpactNoiseSynth(1.3, { freq: 1750, dur: 0.09, q: 1.0 });
      playInharmonicBody(440, 880, 1.414, 2.1, 0.18, 0.17, 0, 3200);
      playDarkBell(659.25, 0.26, 0.16, 0.055, 2.37);
      playDarkBell(880, 0.30, 0.15, 0.11, 2.0);
      playSubThump(84, 36, 0.22, 0.24, 0.01);
    },
    resonance_burst: function () {
      playTransientCrack(3500, 0.015, 0.15, 0, 'highpass', 1.1);
      playDarkBell(440, 0.22, 0.16, 0, 2.0);
      playDarkBell(659.25, 0.24, 0.15, 0.045, 2.37);
      playDarkBell(880, 0.28, 0.14, 0.095, 2.0);
      playSubThump(78, 40, 0.18, 0.20, 0);
    },
    forge: function () {
      playTransientCrack(4200, 0.012, 0.20, 0, 'highpass', 1.1);
      playInharmonicBody(920, 885, 2.37, 3.0, 0.28, 0.19, 0, 4800);
      playInharmonicBody(1840, 1790, 1.414, 1.5, 0.20, 0.11, 0.008, 5400);
      playSubThump(78, 44, 0.11, 0.18, 0);
    },
    equip: function () {
      playTransientCrack(2400, 0.012, 0.14, 0, 'bandpass', 1.6);
      playInharmonicBody(360, 510, 2.37, 1.4, 0.075, 0.12, 0.006, 2200);
    },
    ui_click: function () {
      playTransientCrack(920, 0.014, 0.055, 0, 'bandpass', 0.9, 0.0);
      playSubThump(165, 95, 0.024, 0.045, 0);
    },
    victory: function () {
      playTransientCrack(2600, 0.014, 0.10, 0, 'highpass', 1.0);
      playDarkBell(523.25, 0.22, 0.15, 0, 2.0);
      playDarkBell(659.25, 0.22, 0.15, 0.09, 2.0);
      playDarkBell(783.99, 0.34, 0.17, 0.18, 2.0);
      playSubThump(74, 48, 0.24, 0.18, 0.18);
    },
    bounty_complete: function () {
      playTransientCrack(3200, 0.012, 0.11, 0, 'highpass', 1.2);
      playDarkBell(587.33, 0.20, 0.15, 0, 2.37);
      playDarkBell(783.99, 0.22, 0.16, 0.08, 2.0);
      playDarkBell(1174.66, 0.34, 0.16, 0.16, 2.0);
    },
    relic_drop: function () {
      playTransientCrack(3800, 0.014, 0.12, 0, 'highpass', 1.3);
      playDarkBell(659.25, 0.24, 0.15, 0, 2.756);
      playDarkBell(987.77, 0.28, 0.16, 0.075, 2.37);
      playDarkBell(1318.5, 0.36, 0.15, 0.15, 2.0);
    },
    chest_coin: function () {
      playTransientCrack(4200, 0.012, 0.14, 0, 'highpass', 1.4);
      playDarkBell(1318.5, 0.18, 0.14, 0, 2.37);
      playDarkBell(1760.0, 0.24, 0.14, 0.055, 2.756);
    },
    door_open: function () {
      playImpactNoiseSynth(1.0, { freq: 420, dur: 0.14, q: 0.8 });
      playInharmonicBody(125, 72, 1.732, 2.2, 0.26, 0.18, 0, 760);
      playSubThump(68, 36, 0.24, 0.22, 0);
    },
    trap_snap: function () {
      playImpactNoiseSynth(1.25, { freq: 1850, dur: 0.06, q: 1.3 });
      playTransientCrack(3800, 0.012, 0.22, 0, 'highpass', 1.1);
      playInharmonicBody(820, 260, 2.37, 2.8, 0.12, 0.20, 0, 3200);
      playSubThump(76, 40, 0.10, 0.20, 0);
    },
    torch_ignite: function () {
      playImpactNoiseSynth(1.1, { freq: 760, dur: 0.13, q: 0.7 });
      playTransientCrack(2400, 0.018, 0.12, 0, 'bandpass', 1.2);
      playSubThump(72, 42, 0.15, 0.16, 0);
    },
    camp_rest: function () {
      playTransientCrack(1600, 0.016, 0.07, 0, 'bandpass', 1.4);
      playInharmonicBody(293.66, 329.63, 2.0, 0.45, 0.28, 0.11, 0, 1400);
      playInharmonicBody(440.0, 392.0, 2.0, 0.40, 0.32, 0.10, 0.12, 1600);
    },
    tile_zone_deploy: function () {
      playTransientCrack(1800, 0.014, 0.13, 0, 'bandpass', 1.3);
      playInharmonicBody(180, 240, 1.732, 1.8, 0.16, 0.15, 0, 1500);
      playSubThump(68, 44, 0.12, 0.16, 0);
    },
    tile_zone_trigger: function () {
      playTransientCrack(2800, 0.014, 0.15, 0, 'highpass', 1.1);
      playInharmonicBody(460, 290, 2.13, 2.0, 0.13, 0.14, 0, 2200);
      playInharmonicBody(680, 880, 1.414, 1.2, 0.12, 0.11, 0.035, 2600);
    },
    bomb_detonate: function () {
      playImpactNoiseSynth(1.42, { freq: 720, dur: 0.13, q: 0.75 });
      playTransientCrack(2900, 0.018, 0.22, 0, 'highpass', 0.85);
      playInharmonicBody(148, 38, 1.732, 3.0, 0.26, 0.22, 0, 1100);
      playSubThump(84, 28, 0.30, 0.32, 0);
    },
    unit_link_bind: function () {
      playTransientCrack(3100, 0.012, 0.12, 0, 'bandpass', 1.8);
      playInharmonicBody(540, 420, 2.37, 1.8, 0.14, 0.13, 0, 2600);
      playDarkBell(820, 0.20, 0.12, 0.045, 2.37);
    },
    stance_shift: function () {
      playTransientCrack(2200, 0.012, 0.12, 0, 'bandpass', 1.6);
      playInharmonicBody(320, 580, 1.414, 1.5, 0.11, 0.12, 0, 2100);
      playSubThump(64, 48, 0.07, 0.12, 0);
    },
    stage2_awaken: function () {
      playTransientCrack(3400, 0.015, 0.14, 0, 'highpass', 1.1);
      playDarkBell(392.0, 0.24, 0.16, 0, 2.0);
      playDarkBell(659.25, 0.26, 0.16, 0.065, 2.37);
      playDarkBell(1046.5, 0.34, 0.17, 0.13, 2.0);
      playSubThump(78, 42, 0.22, 0.22, 0.02);
    },
    set_proc_2: function () {
      playTransientCrack(3000, 0.010, 0.09, 0, 'highpass', 1.3);
      playDarkBell(523.25, 0.16, 0.13, 0, 2.0);
      playDarkBell(783.99, 0.22, 0.14, 0.05, 2.0);
    },
    set_proc_4: function () {
      playTransientCrack(3300, 0.012, 0.10, 0, 'highpass', 1.3);
      playDarkBell(587.33, 0.16, 0.13, 0, 2.0);
      playDarkBell(880.0, 0.20, 0.14, 0.045, 2.37);
      playDarkBell(1174.66, 0.26, 0.15, 0.09, 2.0);
    },
    set_proc_6: function () {
      playTransientCrack(3600, 0.014, 0.12, 0, 'highpass', 1.2);
      playDarkBell(659.25, 0.18, 0.14, 0, 2.0);
      playDarkBell(987.77, 0.20, 0.14, 0.04, 2.37);
      playDarkBell(1318.51, 0.24, 0.15, 0.08, 2.0);
      playDarkBell(1975.53, 0.30, 0.15, 0.12, 2.0);
      playSubThump(76, 46, 0.18, 0.16, 0.04);
    }
  };

  function resolveAudioCueForLog(msg) {
    var m = msg ? String(msg) : '';
    if (!m) return null;
    if (/蓄力|预告|Telegraph|意图/i.test(m)) return 'telegraph_warn';
    if (/共鸣爆发|元素反应|Resonance|Reaction/i.test(m)) return 'resonance_burst';
    if (/悬赏完成|Bounty Complete/i.test(m)) return 'bounty_complete';
    if (/破防|BREAK!/i.test(m)) return 'break_shatter';
    if (/破甲|易伤|护盾破碎|Armor Break|Vuln/i.test(m)) return 'armor_break';
    if (/流血|Bleed/i.test(m)) return 'bleed';
    if (/瘟疫|中毒|腐蚀|Blight/i.test(m)) return 'blight';
    if (/眩晕|Stun/i.test(m)) return 'stun';
    if (/格挡|护盾|Guard|Shield|Block/i.test(m)) return 'shield_block';
    if (/心智清明|折磨状态已彻底解除|Affliction Cleared/i.test(m)) return 'virtue_chime';
    if (/持续治疗|持续减压|Regen|Calm \(SoT\)/i.test(m)) return 'heal';
    if (/死门生还|抵抗死亡|Death's Door Resist|Resisted Death/i.test(m)) return 'deaths_door_save';
    if (/神话|圣物|Relic|Mythic Drop|Boss Drop/i.test(m)) return 'relic_drop';
    if (/扎营|营火|Campfire|Respite/i.test(m)) return 'camp_rest';
    return null;
  }

  var SFX_ALIASES = {
    buff: 'virtue_chime',
    virtue: 'virtue_chime',
    telegraph: 'telegraph_warn',
    sig_burst: 'stage2_awaken',
    block: 'shield_block',
    kill: 'crit',
    charge: 'resonance_burst',
    reaction_triple: 'rx_triple',
    reaction_dual: 'reaction',
    mythic_drop: 'relic_drop',
    loot_epic: 'relic_drop',
    affliction: 'affliction_toll',
    stress_heal: 'camp_rest',
    boss_phase: 'boss_phase2',
    corridor_step: 'door_open',
    room_enter: 'door_open',
    trap: 'trap_snap',
    torch: 'torch_ignite',
    chest: 'chest_coin'
  };

  function resolveSfxKey(name) {
    if (typeof name !== 'string' || !name) return '';
    if (Object.prototype.hasOwnProperty.call(SFX_LIBRARY, name)) return name;
    if (SFX_ALIASES[name]) return SFX_ALIASES[name];
    if (name.indexOf('boss_unique_') === 0) return 'boss_unique_mech';
    if (name.indexOf('stage2_') === 0) return 'stage2_awaken';
    if (name.indexOf('zone_') === 0 || name.indexOf('tile_') === 0) return 'tile_zone_trigger';
    if (name.indexOf('stance_') === 0) return 'stance_shift';
    if (name.indexOf('link_') === 0) return 'unit_link_bind';
    if (name.indexOf('bomb_') === 0) return 'bomb_detonate';
    return name;
  }

  function playSfx(name, opts) {
    name = resolveSfxKey(name);
    if (isMuted()) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    var key = (typeof name === 'string') ? name : '';
    if (!key || !Object.prototype.hasOwnProperty.call(SFX_LIBRARY, key)) return false;
    var fn = SFX_LIBRARY[key];
    if (typeof fn !== 'function') return false;
    var nowMs = Date.now();
    if (lastPlayTs[key] && (nowMs - lastPlayTs[key]) < CATEGORY_COOLDOWN_MS) return false;
    if (activeVoices >= MAX_CONCURRENT_VOICES) return false;
    lastPlayTs[key] = nowMs;

    activeVoices += 1;
    var voiceReleased = false;
    function releaseCueVoice() {
      if (voiceReleased) return;
      voiceReleased = true;
      activeVoices = Math.max(0, activeVoices - 1);
    }
    var holdMs = (key === 'ui_click' || key === 'equip') ? 75 : 260;
    if (typeof setTimeout === 'function') setTimeout(releaseCueVoice, holdMs);
    else releaseCueVoice();

    var prevGain = _activeGainScale;
    var prevPitch = _activePitchMul;
    var prevJitP = _jitterPitch;
    var prevJitF = _jitterFilter;
    var prevWet = _activeWet;

    if (opts && typeof opts === 'object') {
      if (Number.isFinite(opts.gainScale)) _activeGainScale = Math.min(1.35, Math.max(0.25, opts.gainScale));
      if (Number.isFinite(opts.pitchMul)) _activePitchMul = Math.min(1.55, Math.max(0.65, opts.pitchMul));
    }

    if (key === 'ui_click') {
      _jitterPitch = 1 + (Math.random() * 2 - 1) * 0.02;
      _jitterFilter = 1 + (Math.random() * 2 - 1) * 0.03;
    } else {
      _jitterPitch = 1 + (Math.random() * 2 - 1) * 0.075;
      _jitterFilter = 1 + (Math.random() * 2 - 1) * 0.08;
    }
    _activeWet = Object.prototype.hasOwnProperty.call(CUE_WET_LEVELS, key) ? CUE_WET_LEVELS[key] : 0.26;

    try {
      // Hybrid real-sample foley playback (assets/dd_audio/<sample>.mp3) when decoded; else 3-layer synth
      var sampleId = resolveSampleId(key);
      if (sampleId) {
        if (sampleCache[sampleId] && playCachedSample(sampleId, key)) {
          return true;
        }
        // Kick off lazy background decode for future plays (0-error silent fallback to synth right now)
        if (gestureUnlocked && !sampleFailed[sampleId] && !sampleInflight[sampleId]) {
          loadSample(sampleId);
        }
      }
      fn();
      return true;
    } catch (_) {
      releaseCueVoice();
      return false;
    } finally {
      _activeGainScale = prevGain;
      _activePitchMul = prevPitch;
      _jitterPitch = prevJitP;
      _jitterFilter = prevJitF;
      _activeWet = prevWet;
    }
  }

  function init() {
    if (global.__ddAudioSfxInit) return;
    global.__ddAudioSfxInit = true;
    if (!hasDoc) return;
    try {
      var unlockOpts = { once: true, capture: true, passive: true };
      var _onGestureUnlock = function () {
        unlockAudio();
        if (global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('audio:unlock', {});
          global.DDEvents.emit('audio:status', { onResult: function (st) { if (global) (global.__ddLiveBusCache = global.__ddLiveBusCache || {}).audioStatus = st; } });
        }
      };
      document.addEventListener('pointerdown', _onGestureUnlock, unlockOpts);
      document.addEventListener('touchstart', _onGestureUnlock, unlockOpts);
      document.addEventListener('keydown', _onGestureUnlock, unlockOpts);
      document.addEventListener('click', _onGestureUnlock, unlockOpts);

      var _pauseBgAudio = function () {
        if (ctx && ctx.state === 'running' && typeof ctx.suspend === 'function') {
          try { ctx.suspend().catch(function (_ddErr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ddErr); }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      };
      var _resumeBgAudio = function () {
        if (!document.hidden && !isMuted() && ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted') && typeof ctx.resume === 'function') {
          try { ctx.resume().catch(function (_ddErr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ddErr); }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      };
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) _pauseBgAudio(); else _resumeBgAudio();
      });
      if (global && typeof global.addEventListener === 'function') {
        global.addEventListener('blur', _pauseBgAudio);
        global.addEventListener('focus', _resumeBgAudio);
      }

      document.addEventListener('change', function (ev) {
        if (ev && ev.target && ev.target.id === 'setSfxMuted') {
          setMuted(!!ev.target.checked);
          if (global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('audio:status', { onResult: function (st) { if (global) (global.__ddLiveBusCache = global.__ddLiveBusCache || {}).audioStatus = st; } });
        } else if (ev && ev.target && ev.target.id === 'setSfxVolume') {
          if (global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('audio:set_volume', { volume: Number(ev.target.value) });
        } else if (ev && ev.target && ev.target.id === 'setBgmVolume') {
          setBgmVolume(Number(ev.target.value));
        }
      }, true);

      // Prefetch core MP3 raw bytes before first gesture so unlockAudio decodes instantly with zero synth fallback
      if (typeof fetch === 'function' && !isFileProtocol()) {
        ['hit_light', 'hit_heavy', 'crit', 'hurt', 'block', 'fire_cast', 'heal', 'door_open', 'chest_coin'].forEach(function (sid) {
          if (sampleRawCache[sid]) return;
          _limitedFetch(SAMPLE_BASE_PATH + encodeURIComponent(sid) + '.mp3').then(function (r) {
            return (r && r.ok) ? r.arrayBuffer() : null;
          }).then(function (ab) {
            if (ab) sampleRawCache[sid] = ab;
          }).catch(function () {});
        });
      }
      // Sync quick-mute buttons on startup and language toggle
      syncQuickMuteButtons();
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('dd:lang-changed', syncQuickMuteButtons);
      }
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('sanctuary:lang_change', syncQuickMuteButtons);
      }
      document.addEventListener('keydown', function (ev) {
        if (!ev || ev.isComposing || ev.ctrlKey || ev.metaKey || ev.altKey) return;
        if (ev.key !== 'm' && ev.key !== 'M') return;
        var tgt = ev.target;
        var tag = tgt && tgt.tagName ? tgt.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tgt && tgt.isContentEditable)) return;
        setMuted(!isMuted());
        if (!isMuted()) playSfx('ui_click');
      });

      // UI / Town / Forge / Equip / Torch / Quick-Mute tactile SFX
      document.addEventListener('click', function (ev) {
        var t = ev && ev.target && ev.target.closest ? ev.target.closest('button') : null;
        if (!t || t.disabled) return;
        if (t.id === 'btnQuickMuteHamlet' || t.id === 'btnQuickMuteStage') {
          var nextMuted = !isMuted();
          setMuted(nextMuted);
          if (!nextMuted) playSfx('ui_click');
          return;
        }
        if (t.id === 'btnLangHamlet' || t.id === 'btnLangStage' || t.id === 'btnLangEquip') {
          if (typeof setTimeout === 'function') setTimeout(syncQuickMuteButtons, 50);
        }
        var _tid = t.id || '';
        var _isNavOrToggle = (t.classList && (t.classList.contains('nav-pill') || t.classList.contains('tab-btn'))) || /^tab[A-Z]/.test(_tid) || _tid === 'btnStairEquip' || _tid === 'btnStageTorch' || t.hasAttribute('data-prov') || t.hasAttribute('data-prov-add') || t.hasAttribute('data-prov-sub') || t.hasAttribute('data-sup');
        if (_isNavOrToggle) {
          playSfx('ui_click');
        } else if (t.hasAttribute('data-forge') || /锻造|淬炼|洗练|重铸|强化|Forge|Enhance|Reforge/i.test(t.textContent || '')) {
          playSfx('forge');
        } else if (t.hasAttribute('data-equip') || /穿戴|卸下|Equip|Unequip/i.test(t.textContent || '')) {
          playSfx('equip');
        } else if (_tid === 'btnUseTorch') {
          playSfx('torch_ignite');
        } else {
          playSfx('ui_click');
        }
      }, true);

      // Combat & Exploration SFX + Dynamic BGM transitions via DDEvents
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('combat:turn_start', function () { setBgmMode('combat', 1.2); });
        global.DDEvents.on('combat:clash:start', function () { setBgmMode('combat', 1.2); });
        global.DDEvents.on('combat:hit', function (ev) {
          setBgmMode('combat', 1.2);
          var _targetUnit = ev && (ev.unit || ev.u);
          var _isHeroHit = !!(_targetUnit && _targetUnit.side === 'hero');
          if (ev && (ev.isCrit || ev.isUlt || ev.isBossSkill)) playSfx('crit_spotlight');
          else if (ev && ev.blocked) playSfx('shield_block', { gainScale: 0.90 });
          else if (ev && ev.isHeavy) playSfx(_isHeroHit ? 'hurt' : 'hit_heavy', _isHeroHit ? { gainScale: 1.08 } : undefined);
          else playSfx(_isHeroHit ? 'hurt' : 'hit');
        });
        global.DDEvents.on('combat:kill', function () { playSfx('kill_execute'); });
        global.DDEvents.on('combat:dodge', function () { playSfx('dodge'); });
        global.DDEvents.on('combat:reaction', function (ev) {
          if (ev && ev.tier === 'triple') { playSfx('rx_triple'); return; }
          var reqStr = (ev && Array.isArray(ev.req)) ? ev.req.join(',') : String((ev && ev.name) || '');
          if (/frost|ice|冻结|超导/i.test(reqStr)) {
            playSfx('ice_cast');
          } else if (/shock|lightning|感电|超载/i.test(reqStr)) {
            playSfx('lightning_cast');
          } else if (/burn|fire|熔|蒸/i.test(reqStr)) {
            playSfx('reaction_thermal');
          } else if (/shadow|void|holy|blight|bleed|blood|暗|圣|蚀|毒|血/i.test(reqStr)) {
            playSfx('reaction_arcane');
          } else {
            var _sel = selectCombatAudioCue('reaction_dual', ev);
            playSfx(_sel.cueKey);
          }
        });
        global.DDEvents.on('combat:boss_charge_warn', function () { playSfx('boss_charge_warn'); });
        global.DDEvents.on('combat:break_chip', function (ev) {
          if (ev && ev.broken) playSfx('break_shatter', { gainScale: 1.05 });
          else playSfx('break_chip', { gainScale: 0.90 });
        });
        global.DDEvents.on('combat:set_proc', function (ev) {
          var tier = Number((ev && (ev.tier || ev.pieceCount || ev.pieces)) || 2);
          if (tier >= 6) playSfx('set_proc_6', { gainScale: 0.92 });
          else if (tier >= 4) playSfx('set_proc_4', { gainScale: 0.85 });
          else playSfx('set_proc_2', { gainScale: 0.78 });
        });
        global.DDEvents.on('combat:lethal_kill', function () { playSfx('lethal_execute'); });
        global.DDEvents.on('combat:reaction:triple', function (ev) {
          var _sel = selectCombatAudioCue('reaction_triple', ev);
          playSfx(_sel.cueKey);
        });
        global.DDEvents.on('combat:mythic_drop', function (ev) { playSfx(selectCombatAudioCue('mythic_drop', ev).cueKey); });
        global.DDEvents.on('combat:defeat', function () {
          setBgmMode('explore', 1.5);
          playSfx(Object.prototype.hasOwnProperty.call(SFX_LIBRARY, 'defeat') ? 'defeat' : 'affliction_toll');
        });
        global.DDEvents.on('combat:hot_tick', function (ev) { playSfx(selectCombatAudioCue('hot_tick', ev).cueKey); });
        global.DDEvents.on('combat:sot_tick', function (ev) { playSfx(selectCombatAudioCue('sot_tick', ev).cueKey); });
        global.DDEvents.on('combat:deaths_door_save', function () { playSfx('deaths_door_save'); });
        global.DDEvents.on('combat:heal', function () { playSfx('heal'); });
        global.DDEvents.on('combat:crit_heal', function () { playSfx('virtue_chime', { gainScale: 0.95, pitchMul: 1.08 }); });
        global.DDEvents.on('combat:stress', function () { playSfx('stress'); });
        global.DDEvents.on('combat:deaths_door', function () { playSfx('deaths_door'); });
        global.DDEvents.on('combat:boss_phase2', function () { setBgmMode('combat', 1.2); playSfx('boss_phase2'); });
        global.DDEvents.on('combat:support', function (ev) { playSfx(ev && ev.isBuff ? 'shield_block' : 'heal'); });
        global.DDEvents.on('combat:resolve', function (ev) { playSfx(ev && ev.isVirtue ? 'virtue_chime' : 'affliction_toll'); });
        global.DDEvents.on('combat:victory', function () { setBgmMode('explore', 1.5); playSfx('victory'); });
        global.DDEvents.on('combat:walk', function () { setBgmMode('explore', 1.5); playSfx('corridor_step', { gainScale: 0.45 }); });
        global.DDEvents.on('explore:curio_inspect', function () { setBgmMode('explore', 1.5); playSfx('curio_inspect', { gainScale: 0.68 }); });
        global.DDEvents.on('combat:boss_telegraph_broken', function () { playSfx('rx_triple', { gainScale: 1.05 }); });
        global.DDEvents.on('combat:unit_displaced', function () { playSfx('dodge'); });
        global.DDEvents.on('combat:virtue_rally', function () { playSfx('virtue_chime'); });
        global.DDEvents.on('combat:encounter_surprise', function (ev) {
          setBgmMode('combat', 1.2);
          playSfx(ev && ev.ambushed ? 'affliction_toll' : 'virtue_chime');
        });
        global.DDEvents.on('combat:trinket_proc', function () { playSfx('virtue_chime', { gainScale: 0.72 }); });
        global.DDEvents.on('combat:bomb_detonated', function () { playSfx('bomb_detonate'); });
        global.DDEvents.on('combat:boss_unique_mech', function () { playSfx('boss_unique_mech'); });
        global.DDEvents.on('combat:stage2_awaken', function () { playSfx('stage2_awaken'); });
        global.DDEvents.on('combat:tile_zone_triggered', function () { playSfx('tile_zone_trigger'); });
        global.DDEvents.on('combat:stance_changed', function () { playSfx('unit_link_bind', { gainScale: 0.88 }); });
        global.DDEvents.on('log:add', function (ev) {
          var cue = resolveAudioCueForLog(ev && ev.msg);
          if (cue) playSfx(cue);
        });
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  var HERO_SIG_AUDIO_CUES = Object.freeze({
    ds_whale:         { cueKey: 'shield_block',    burstKey: 'heal',            pitchMul: 0.78, label: '蓄潮共鸣' },
    gpt_dragon:       { cueKey: 'crit',            burstKey: 'boss_roar',       pitchMul: 1.12, label: '过热爆燃' },
    claude_flame:     { cueKey: 'virtue',          burstKey: 'rx_triple',       pitchMul: 1.24, label: '圣焰钟鸣' },
    gemini_cat:       { cueKey: 'rx_triple',       burstKey: 'reaction',        pitchMul: 1.32, label: '昼夜星闪' },
    grok_vamp:        { cueKey: 'bleed',           burstKey: 'crit',            pitchMul: 0.92, label: '血杯沸腾' },
    qwen_summon:      { cueKey: 'reaction',        burstKey: 'resonance_burst', pitchMul: 1.18, label: '蜂哨生态' },
    llama_alpaca:     { cueKey: 'stress',          burstKey: 'virtue_chime',    pitchMul: 0.96, label: '咒契代价' },
    minimax_conch:    { cueKey: 'camp_rest',       burstKey: 'heal',            pitchMul: 1.14, label: '双拍变奏' },
    kimi_moon:        { cueKey: 'bounty_complete', burstKey: 'crit',            pitchMul: 1.22, label: '赏金锁定' },
    glm_fox:          { cueKey: 'dodge',           burstKey: 'relic_drop',      pitchMul: 1.16, label: '九尾狐火' },
    mistral_baguette: { cueKey: 'equip',           burstKey: 'crit',            pitchMul: 1.26, label: '剑舞连拍' },
    mimo_jester:      { cueKey: 'virtue',          burstKey: 'resonance_burst', pitchMul: 1.28, label: '谢幕安可' }
  });

  var SIG_BURST_KINDS = Object.freeze({ burst: 1, discharge: 1, detonate: 1, snipe: 1, steal: 1, execute: 1, pierce: 1, finale: 1, peak: 1, infuse: 1, release: 1, crescendo: 1, ignite: 1, save: 1 });

  function selectHeroSignatureAudioCue(heroId, kind) {
    var entry = (typeof heroId === 'string' && Object.prototype.hasOwnProperty.call(HERO_SIG_AUDIO_CUES, heroId))
      ? HERO_SIG_AUDIO_CUES[heroId] : null;
    if (!entry) return { heroId: String(heroId || ''), cueKey: 'buff', pitchMul: 1.0, ok: false };
    var want = (typeof kind === 'string' && Object.prototype.hasOwnProperty.call(SIG_BURST_KINDS, kind)) ? entry.burstKey : entry.cueKey;
    var resolved = resolveSfxKey(want);
    var chosen = Object.prototype.hasOwnProperty.call(SFX_LIBRARY, resolved) ? resolved : 'virtue_chime';
    return { heroId: heroId, cueKey: chosen, pitchMul: entry.pitchMul, label: entry.label, ok: true };
  }

  var COMBAT_EVENT_CUE_MAP = {
    boss_phase2: ['boss_phase2', 'boss_roar', 'crit', 'hit'],
    hit_heavy: ['hit_heavy', 'hit'],
    crit_spotlight: ['crit_spotlight', 'crit', 'hit'],
    kill_execute: ['kill_execute', 'crit_spotlight', 'crit', 'hit'],
    deaths_door_save: ['deaths_door_save', 'virtue', 'heal', 'buff'],
    reaction_triple: ['rx_triple', 'reaction_triple', 'reaction', 'crit'],
    reaction_dual: ['rx_dual', 'reaction_dual', 'reaction', 'hit'],
    crit_kill: ['crit', 'kill', 'hit'],
    virtue: ['virtue_chime', 'virtue', 'buff', 'heal'],
    affliction: ['affliction_toll', 'affliction', 'stress', 'debuff'],
    mythic_drop: ['mythic_drop', 'loot_epic', 'loot', 'victory'],
    hot_tick: ['hot_tick', 'heal', 'buff'],
    sot_tick: ['sot_tick', 'stress_heal', 'heal'],
    guard_block: ['shield_block', 'guard', 'block', 'shield', 'buff']
  };

  function selectCombatAudioCue(eventType, ctxArg) {
    var ev = (typeof eventType === 'string' && Object.prototype.hasOwnProperty.call(COMBAT_EVENT_CUE_MAP, eventType))
      ? eventType : '';
    var cands = ev ? COMBAT_EVENT_CUE_MAP[ev] : ['hit'];
    var chosen = null;
    for (var i = 0; i < cands.length; i++) {
      if (Object.prototype.hasOwnProperty.call(SFX_LIBRARY, cands[i])) {
        chosen = cands[i];
        break;
      }
    }
    if (!chosen) {
      var allKeys = Object.keys(SFX_LIBRARY);
      chosen = allKeys.length ? allKeys[0] : 'hit';
    }
    var intensity = (ctxArg && ctxArg.isBoss) ? 1.0 : ((ctxArg && ctxArg.isCrit) ? 0.92 : 0.8);
    return { eventType: ev || 'generic', cueKey: chosen, gainScale: Math.min(1.0, Math.max(0.2, intensity)) };
  }

  var api = {
    MAX_PEAK_GAIN: MAX_PEAK_GAIN,
    CATEGORY_COOLDOWN_MS: CATEGORY_COOLDOWN_MS,
    MAX_CONCURRENT_VOICES: MAX_CONCURRENT_VOICES,
    DEFAULT_BGM_GAIN: DEFAULT_BGM_GAIN,
    SAMPLE_BASE_PATH: SAMPLE_BASE_PATH,
    FOLEY_SAMPLES: FOLEY_SAMPLES.slice(),
    CUE_SAMPLE_MAP: CUE_SAMPLE_MAP,
    SFX_KEYS: Object.keys(SFX_LIBRARY),
    playSfx: playSfx,
    resolveSfxKey: resolveSfxKey,
    resolveSampleId: resolveSampleId,
    play: playSfx,
    resolveAudioCueForLog: resolveAudioCueForLog,
    isMuted: isMuted,
    setMuted: setMuted,
    getMasterVolume: getMasterVolume,
    setMasterVolume: setMasterVolume,
    getVolume: getVolume,
    setVolume: setVolume,
    getBgmVolume: getBgmVolume,
    setBgmVolume: setBgmVolume,
    SAMPLE_GAIN_NORM: SAMPLE_GAIN_NORM,
    setBgmMode: setBgmMode,
    unlockAudio: unlockAudio,
    isGestureUnlocked: function () { return gestureUnlocked; },
    getActiveVoices: function () { return activeVoices; },
    loadSample: loadSample,
    preloadSamples: preloadSamples,
    getAudioDiagnostics: function () {
      return {
        muted: isMuted(),
        masterVolume: getMasterVolume(),
        volume: getVolume(),
        bgmVolume: getBgmVolume(),
        bgmMode: bgmMode,
        bgmStarted: bgmStarted,
        bgmLoaded: { explore: !!bgmBuffers.explore, combat: !!bgmBuffers.combat },
        cueCount: Object.keys(SFX_LIBRARY).length,
        foleySampleCount: FOLEY_SAMPLES.length,
        activeVoices: activeVoices,
        maxVoices: MAX_CONCURRENT_VOICES,
        peakGainCap: MAX_PEAK_GAIN,
        cooldownMs: CATEGORY_COOLDOWN_MS,
        gestureUnlocked: gestureUnlocked,
        reverbEnabled: reverbEnabled,
        softClipEnabled: softClipEnabled,
        sampleCacheSize: Object.keys(sampleCache).length,
        engineVersion: 'dark_crypt_hybrid_foley_bgm_v2'
      };
    },
    selectCombatAudioCue: selectCombatAudioCue,
    HERO_SIG_AUDIO_CUES: HERO_SIG_AUDIO_CUES,
    selectHeroSignatureAudioCue: selectHeroSignatureAudioCue
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) { global.DDAudioSfx = api; global.DDAudioSFX = api; }
  if (global && global.DDEvents && typeof global.DDEvents.on === 'function') {
    global.DDEvents.on('audio:set_volume', function (ev) {
      try { api.setVolume(ev && ev.volume); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
    global.DDEvents.on('audio:unlock', function () {
      try {
        if (!api.isGestureUnlocked()) api.unlockAudio();
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
    global.DDEvents.on('combat:sig_mechanic', function (ev) {
      try {
        if (!ev || !ev.heroId) return;
        var cue = selectHeroSignatureAudioCue(ev.heroId, ev.kind);
        if (cue && cue.ok) playSfx(cue.cueKey, { gainScale: (ev.kind && Object.prototype.hasOwnProperty.call(SIG_BURST_KINDS, ev.kind)) ? 0.92 : 0.72, pitchMul: cue.pitchMul });
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
    global.DDEvents.on('audio:status', function (ev) {
      try {
        var statusObj = {
          unlocked: api.isGestureUnlocked(),
          voices: api.getActiveVoices(),
          reverbEnabled: reverbEnabled,
          softClipEnabled: softClipEnabled,
          bgmMode: bgmMode,
          sampleCacheSize: Object.keys(sampleCache).length
        };
        if (ev && typeof ev.onResult === 'function') ev.onResult(statusObj);
      } catch (err) {
        if (typeof console !== 'undefined' && console && console.error) console.error('[DDAudioSfx] audio:status failed:', err);
      }
    });
  }

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_dd_rig_engine.js === */
/* Overload Chibi-Dungeon — Authentic Darkest Dungeon Key-Pose Swap & Spotlight Clash Engine
 * External zero-line mount for index.html (0 net lines added, 0 backdrop-filter, dd_chibi_svg.js <= 200).
 * - 15/15 Heroes: dedicated hand-inked transparent WebP clash key-pose + hurt/guard/support/resolve frame swap
 * - 500/500 Monsters: 7 region Champion Boss key-poses + 4 monster archetype attack/hurt/telegraph frame swaps
 * - Stage-scoped Spotlight Clash backdrop + 1x/2x/4x speed-synchronized timers & anti-freeze watchdogs
 */
(function (global) {
  'use strict';
  var hasWindow = typeof window !== 'undefined';
  var hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_RIG_ENGINE_LOADED__) return;
  if (hasWindow) window.__DD_RIG_ENGINE_LOADED__ = true;
  var _hasOwn = Object.prototype.hasOwnProperty;
  function _own(map, k) { return (map && typeof k === 'string' && _hasOwn.call(map, k)) ? map[k] : null; }

  var RIG_ASSETS = Object.freeze({
    iron_crown:                   '../assets/dd_heroes/rig_parts/dd_fx_iron_crown.webp',
    virtue_halo:                  '../assets/dd_heroes/rig_parts/dd_fx_virtue_halo.webp',
    comic_slash:                  '../assets/dd_heroes/rig_parts/dd_fx_comic_slash.webp',
    comic_spell_burst:            '../assets/dd_heroes/rig_parts/dd_fx_comic_spell_burst.webp',
    comic_boss_smash:             '../assets/dd_heroes/rig_parts/dd_fx_comic_boss_smash.webp',
    comic_heal_aura:              '../assets/dd_heroes/rig_parts/dd_fx_comic_heal_aura.webp',
    boss_colossus_slam:           '../assets/dd_monsters/rig_parts/pose_boss_colossus_slam.webp',
    // Plan A: All 12/12 Heroes unified on 4K original artwork (0 rig_parts skin-swaps, 0 missing ds_whale.webp)
    pose_gpt_dragon_attack:       '../assets/dd_heroes/4k/gpt_dragon.webp',
    pose_ds_whale_cast:           '../assets/dd_heroes/4k/ds_whale.webp',
    pose_glm_fox_cast:            '../assets/dd_heroes/4k/glm_fox.webp',
    pose_minimax_conch_cast:      '../assets/dd_heroes/4k/minimax_conch.webp',
    pose_claude_flame_clash:      '../assets/dd_heroes/4k/claude_flame.webp',
    pose_gemini_cat_clash:        '../assets/dd_heroes/4k/gemini_cat.webp',
    pose_qwen_summon_clash:       '../assets/dd_heroes/4k/qwen_summon.webp',
    pose_grok_vamp_clash:         '../assets/dd_heroes/4k/grok_vamp.webp',
    pose_mistral_baguette_clash:  '../assets/dd_heroes/4k/mistral_baguette.webp',
    pose_llama_alpaca_clash:      '../assets/dd_heroes/4k/llama_alpaca.webp',
    pose_kimi_moon_clash:         '../assets/dd_heroes/4k/kimi_moon.webp',
    pose_mimo_jester_clash:       '../assets/dd_heroes/4k/mimo_jester.webp',
    // Phase M1-1: Starter-4 4K paper-puppet march sprites
    pose_gpt_dragon_walk_a:       '../assets/dd_heroes/4k/gpt_dragon.webp',
    pose_gpt_dragon_walk_b:       '../assets/dd_heroes/4k/gpt_dragon.webp',
    pose_mistral_baguette_walk_a: '../assets/dd_heroes/4k/mistral_baguette.webp',
    pose_mistral_baguette_walk_b: '../assets/dd_heroes/4k/mistral_baguette.webp',
    pose_minimax_conch_walk_a:    '../assets/dd_heroes/4k/minimax_conch.webp',
    pose_minimax_conch_walk_b:    '../assets/dd_heroes/4k/minimax_conch.webp',
    // Phase M1-2: 4 additional heroes 4K paper-puppet march sprites
    pose_claude_flame_walk_a:     '../assets/dd_heroes/4k/claude_flame.webp',
    pose_claude_flame_walk_b:     '../assets/dd_heroes/4k/claude_flame.webp',
    pose_gemini_cat_walk_a:       '../assets/dd_heroes/4k/gemini_cat.webp',
    pose_gemini_cat_walk_b:       '../assets/dd_heroes/4k/gemini_cat.webp',
    pose_ds_whale_walk_a:         '../assets/dd_heroes/4k/ds_whale.webp',
    pose_ds_whale_walk_b:         '../assets/dd_heroes/4k/ds_whale.webp',
    pose_glm_fox_walk_a:          '../assets/dd_heroes/4k/glm_fox.webp',
    pose_glm_fox_walk_b:          '../assets/dd_heroes/4k/glm_fox.webp',
    // Phase M1-3: 4 additional heroes 4K paper-puppet march sprites (12/12)
    pose_qwen_summon_walk_a:      '../assets/dd_heroes/4k/qwen_summon.webp',
    pose_qwen_summon_walk_b:      '../assets/dd_heroes/4k/qwen_summon.webp',
    pose_grok_vamp_walk_a:        '../assets/dd_heroes/4k/grok_vamp.webp',
    pose_grok_vamp_walk_b:        '../assets/dd_heroes/4k/grok_vamp.webp',
    pose_llama_alpaca_walk_a:     '../assets/dd_heroes/4k/llama_alpaca.webp',
    pose_llama_alpaca_walk_b:     '../assets/dd_heroes/4k/llama_alpaca.webp',
    pose_kimi_moon_walk_a:        '../assets/dd_heroes/4k/kimi_moon.webp',
    pose_kimi_moon_walk_b:        '../assets/dd_heroes/4k/kimi_moon.webp',
    pose_mimo_jester_walk_a:      '../assets/dd_heroes/4k/mimo_jester.webp',
    pose_mimo_jester_walk_b:      '../assets/dd_heroes/4k/mimo_jester.webp',
    pose_gpt_dragon_hurt:         '../assets/dd_heroes/rig_parts/pose_gpt_dragon_hurt.webp',
    pose_mistral_baguette_hurt:   '../assets/dd_heroes/rig_parts/pose_mistral_baguette_hurt.webp',
    pose_minimax_conch_hurt:      '../assets/dd_heroes/rig_parts/pose_minimax_conch_hurt.webp',
    pose_claude_flame_hurt:       '../assets/dd_heroes/rig_parts/pose_claude_flame_hurt.webp',
    pose_gemini_cat_hurt:         '../assets/dd_heroes/rig_parts/pose_gemini_cat_hurt.webp',
    pose_ds_whale_hurt:           '../assets/dd_heroes/rig_parts/pose_ds_whale_hurt.webp',
    pose_glm_fox_hurt:            '../assets/dd_heroes/rig_parts/pose_glm_fox_hurt.webp',
    pose_qwen_summon_hurt:        '../assets/dd_heroes/rig_parts/pose_qwen_summon_hurt.webp',
    pose_grok_vamp_hurt:          '../assets/dd_heroes/rig_parts/pose_grok_vamp_hurt.webp',
    pose_llama_alpaca_hurt:       '../assets/dd_heroes/rig_parts/pose_llama_alpaca_hurt.webp',
    pose_kimi_moon_hurt:          '../assets/dd_heroes/rig_parts/pose_kimi_moon_hurt.webp',
    pose_mimo_jester_hurt:        '../assets/dd_heroes/rig_parts/pose_mimo_jester_hurt.webp',
    pose_gpt_dragon_charge:       '../assets/dd_heroes/4k/gpt_dragon.webp',
    pose_claude_flame_charge:     '../assets/dd_heroes/4k/claude_flame.webp',
    pose_gemini_cat_charge:       '../assets/dd_heroes/4k/gemini_cat.webp',
    pose_kimi_moon_charge:        '../assets/dd_heroes/4k/kimi_moon.webp',
    pose_minimax_conch_charge:    '../assets/dd_heroes/4k/minimax_conch.webp',
    pose_mistral_baguette_charge: '../assets/dd_heroes/4k/mistral_baguette.webp',
    pose_ds_whale_charge:         '../assets/dd_heroes/4k/ds_whale.webp',
    pose_grok_vamp_charge:        '../assets/dd_heroes/4k/grok_vamp.webp',
    pose_glm_fox_charge:          '../assets/dd_heroes/4k/glm_fox.webp',
    pose_qwen_summon_charge:      '../assets/dd_heroes/4k/qwen_summon.webp',
    pose_llama_alpaca_charge:     '../assets/dd_heroes/4k/llama_alpaca.webp',
    pose_mimo_jester_charge:      '../assets/dd_heroes/4k/mimo_jester.webp',
    pose_melee_knight_attack:     '../assets/dd_heroes/4k/gpt_dragon.webp',
    pose_caster_robe_cast:        '../assets/dd_heroes/4k/ds_whale.webp',
    pose_agile_striker_attack:    '../assets/dd_heroes/4k/gemini_cat.webp',
    pose_caster_hurt_brace:       '../assets/dd_heroes/4k/ds_whale.webp',
    pose_striker_hurt_evade:      '../assets/dd_heroes/4k/gemini_cat.webp',
    // 7-Region Champion Boss bespoke key-poses (Phase 3: 100/100 Bosses)
    pose_boss_rlyeh_abyss:        '../assets/dd_monsters/rig_parts/pose_boss_rlyeh_abyss.webp',
    pose_boss_northern_frost:     '../assets/dd_monsters/rig_parts/pose_boss_northern_frost.webp',
    pose_boss_mediterranean_hades:'../assets/dd_monsters/rig_parts/pose_boss_mediterranean_hades.webp',
    pose_boss_ancient_cradle:     '../assets/dd_monsters/rig_parts/pose_boss_ancient_cradle.webp',
    pose_boss_celtic_mists:       '../assets/dd_monsters/rig_parts/pose_boss_celtic_mists.webp',
    pose_boss_yomi_hyakki:        '../assets/dd_monsters/rig_parts/pose_boss_yomi_hyakki.webp',
    pose_boss_mesoamerica_eclipse:'../assets/dd_monsters/rig_parts/pose_boss_mesoamerica_eclipse.webp'
  });

  var HERO_ARCHETYPES = Object.freeze({
    melee_knight: {
      id: 'melee_knight',
      zh: '重装近战关键帧',
      en: 'Heavy Melee Knight Key-Pose',
      clashZoom: 1.24,
      holdMs: 520,
      defaultPoses: {
        attack: RIG_ASSETS.pose_melee_knight_attack,
        cast:   RIG_ASSETS.pose_melee_knight_attack,
        hurt:   null
      }
    },
    caster_robe: {
      id: 'caster_robe',
      zh: '法袍施法关键帧',
      en: 'Occult Caster Robe Key-Pose',
      clashZoom: 1.22,
      holdMs: 540,
      defaultPoses: {
        attack: RIG_ASSETS.pose_caster_robe_cast,
        cast:   RIG_ASSETS.pose_caster_robe_cast,
        hurt:   null
      }
    },
    agile_striker: {
      id: 'agile_striker',
      zh: '灵巧突袭关键帧',
      en: 'Agile Striker Key-Pose',
      clashZoom: 1.25,
      holdMs: 480,
      defaultPoses: {
        attack: RIG_ASSETS.pose_agile_striker_attack,
        cast:   RIG_ASSETS.pose_agile_striker_attack,
        hurt:   null
      }
    },
    bespoke_special: {
      id: 'bespoke_special',
      zh: '特异体型专属关键帧',
      en: 'Bespoke Special Key-Pose',
      clashZoom: 1.26,
      holdMs: 560,
      defaultPoses: {
        attack: RIG_ASSETS.pose_gpt_dragon_attack,
        cast:   RIG_ASSETS.pose_ds_whale_cast,
        hurt:   null
      }
    }
  });

  // Explicit 15/15 Hero Rig Mapping (15/15 100% Bespoke Hand-Inked Clash Key-Poses + Hurt Guard)
  var HERO_RIG_MAP = Object.freeze({
    gpt_dragon:       { archetype: 'bespoke_special', bespoke: 'winged_dragon_tail',   weaponStyle: 'greatsword',      keyPoses: { attack: RIG_ASSETS.pose_gpt_dragon_attack,      cast: RIG_ASSETS.pose_gpt_dragon_attack,      hurt: RIG_ASSETS.pose_gpt_dragon_hurt } },
    ds_whale:         { archetype: 'bespoke_special', bespoke: 'heavy_whale_tail',     weaponStyle: 'anchor_staff',    keyPoses: { attack: RIG_ASSETS.pose_ds_whale_cast,          cast: RIG_ASSETS.pose_ds_whale_cast,          hurt: RIG_ASSETS.pose_ds_whale_hurt } },
    glm_fox:          { archetype: 'bespoke_special', bespoke: 'multi_tail_lantern',   weaponStyle: 'foxfire_lantern', keyPoses: { attack: RIG_ASSETS.pose_glm_fox_cast,           cast: RIG_ASSETS.pose_glm_fox_cast,           hurt: RIG_ASSETS.pose_glm_fox_hurt } },
    minimax_conch:    { archetype: 'bespoke_special', bespoke: 'giant_conch_halo',     weaponStyle: 'spiral_conch',    keyPoses: { attack: RIG_ASSETS.pose_minimax_conch_cast,     cast: RIG_ASSETS.pose_minimax_conch_cast,     hurt: RIG_ASSETS.pose_minimax_conch_hurt } },
    claude_flame:     { archetype: 'caster_robe',     bespoke: 'solar_flame_scholar',  weaponStyle: 'solar_grimoire',     keyPoses: { attack: RIG_ASSETS.pose_claude_flame_clash,     cast: RIG_ASSETS.pose_claude_flame_clash,     hurt: RIG_ASSETS.pose_claude_flame_hurt } },
    gemini_cat:       { archetype: 'agile_striker',   bespoke: 'twin_star_cat_blade',  weaponStyle: 'twin_daggers',    keyPoses: { attack: RIG_ASSETS.pose_gemini_cat_clash,       cast: RIG_ASSETS.pose_gemini_cat_clash,       hurt: RIG_ASSETS.pose_gemini_cat_hurt } },
    qwen_summon:      { archetype: 'caster_robe',     bespoke: 'astral_wolf_summon',   weaponStyle: 'astral_fan', keyPoses: { attack: RIG_ASSETS.pose_qwen_summon_clash,      cast: RIG_ASSETS.pose_qwen_summon_clash,      hurt: RIG_ASSETS.pose_qwen_summon_hurt } },
    grok_vamp:        { archetype: 'agile_striker',   bespoke: 'crimson_vamp_claws',   weaponStyle: 'crimson_battleaxe',   keyPoses: { attack: RIG_ASSETS.pose_grok_vamp_clash,        cast: RIG_ASSETS.pose_grok_vamp_clash,        hurt: RIG_ASSETS.pose_grok_vamp_hurt } },
    mistral_baguette: { archetype: 'melee_knight',    bespoke: 'gilded_rapier_lunge',  weaponStyle: 'baguette_blade',    keyPoses: { attack: RIG_ASSETS.pose_mistral_baguette_clash, cast: RIG_ASSETS.pose_mistral_baguette_clash, hurt: RIG_ASSETS.pose_mistral_baguette_hurt } },
    llama_alpaca:     { archetype: 'caster_robe',     bespoke: 'runic_chime_alpaca',   weaponStyle: 'runic_chime',     keyPoses: { attack: RIG_ASSETS.pose_llama_alpaca_clash,     cast: RIG_ASSETS.pose_llama_alpaca_clash,     hurt: RIG_ASSETS.pose_llama_alpaca_hurt } },
    kimi_moon:        { archetype: 'agile_striker',   bespoke: 'lunar_rifle_marksman', weaponStyle: 'lunar_flute',     keyPoses: { attack: RIG_ASSETS.pose_kimi_moon_clash,        cast: RIG_ASSETS.pose_kimi_moon_clash,        hurt: RIG_ASSETS.pose_kimi_moon_hurt } },
    mimo_jester:      { archetype: 'agile_striker',   bespoke: 'harlequin_dirk_finale',weaponStyle: 'jester_dirk',     keyPoses: { attack: RIG_ASSETS.pose_mimo_jester_clash,      cast: RIG_ASSETS.pose_mimo_jester_clash,      hurt: RIG_ASSETS.pose_mimo_jester_hurt } }
  });

  // M4_R55: 6 Base Motion Skeletons + 15 Strictly Unique Hero Nuance 5-Tuples
  var HERO_MOTION_PROFILES = Object.freeze({
    heavy_cleave:    { id: 'heavy_cleave',    keyframe: 'ddMotionHeavyCleave',    zh: '重斩蓄力弧线', en: 'Heavy Cleave Arc' },
    agile_dash:      { id: 'agile_dash',      keyframe: 'ddMotionAgileDash',      zh: '疾步闪切突刺', en: 'Agile Dash Thrust' },
    occult_levitate: { id: 'occult_levitate', keyframe: 'ddMotionOccultLevitate', zh: '秘术浮空吟唱', en: 'Occult Levitate Cast' },
    twin_blink:      { id: 'twin_blink',      keyframe: 'ddMotionTwinBlink',      zh: '双相瞬步折跃', en: 'Twin-Phase Blink' },
    tactical_snipe:  { id: 'tactical_snipe',  keyframe: 'ddMotionTacticalSnipe',  zh: '稳姿瞄准后坐', en: 'Tactical Snipe Recoil' },
    harmonic_sway:   { id: 'harmonic_sway',   keyframe: 'ddMotionHarmonicSway',   zh: '韵律摇曳变奏', en: 'Harmonic Sway Cadence' }
  });

  var HERO_MOTION_NUANCES = Object.freeze({
    gpt_dragon:       { profile: 'heavy_cleave',    dur: 540, arcPx: 14, tiltDeg: 7.5,  scale: 1.25, txMul: 1.08 },
    mistral_baguette: { profile: 'agile_dash',      dur: 430, arcPx: 6,  tiltDeg: 10.5, scale: 1.21, txMul: 1.18 },
    grok_vamp:        { profile: 'agile_dash',      dur: 455, arcPx: 12, tiltDeg: 8.5,  scale: 1.24, txMul: 1.14 },
    glm_fox:          { profile: 'agile_dash',      dur: 470, arcPx: 15, tiltDeg: -6.5, scale: 1.19, txMul: 1.04 },
    claude_flame:     { profile: 'occult_levitate', dur: 530, arcPx: 16, tiltDeg: -4.0, scale: 1.18, txMul: 0.88 },
    qwen_summon:      { profile: 'occult_levitate', dur: 500, arcPx: 13, tiltDeg: -5.5, scale: 1.17, txMul: 0.92 },
    llama_alpaca:     { profile: 'occult_levitate', dur: 550, arcPx: 9,  tiltDeg: -7.0, scale: 1.15, txMul: 0.86 },
    gemini_cat:       { profile: 'twin_blink',      dur: 410, arcPx: 17, tiltDeg: 11.5, scale: 1.22, txMul: 1.20 },
    mimo_jester:      { profile: 'twin_blink',      dur: 445, arcPx: 20, tiltDeg: -9.5, scale: 1.23, txMul: 1.15 },
    kimi_moon:        { profile: 'tactical_snipe',  dur: 460, arcPx: 5,  tiltDeg: -3.5, scale: 1.18, txMul: 0.82 },
    ds_whale:         { profile: 'harmonic_sway',   dur: 575, arcPx: 12, tiltDeg: 6.0,  scale: 1.26, txMul: 0.98 },
    minimax_conch:    { profile: 'harmonic_sway',   dur: 495, arcPx: 14, tiltDeg: -5.0, scale: 1.17, txMul: 0.90 }
  });

  var MONSTER_ARCHETYPES = Object.freeze({
    humanoid_foe: {
      id: 'humanoid_foe',
      zh: '人形敌怪关键帧',
      en: 'Humanoid Foe Key-Pose',
      clashZoom: 1.22,
      holdMs: 500,
      defaultPose: null,
      hurtPose:    null
    },
    beast_quadruped: {
      id: 'beast_quadruped',
      zh: '四足野兽关键帧',
      en: 'Quadruped Beast Key-Pose',
      clashZoom: 1.24,
      holdMs: 490,
      defaultPose: null,
      hurtPose:    null
    },
    eldritch_float: {
      id: 'eldritch_float',
      zh: '浮空异界关键帧',
      en: 'Eldritch Floating Key-Pose',
      clashZoom: 1.23,
      holdMs: 540,
      defaultPose: null,
      hurtPose:    null
    },
    boss_colossus: {
      id: 'boss_colossus',
      zh: '巨型冠军Boss关键帧',
      en: 'Champion Boss Colossus Key-Pose',
      clashZoom: 1.28,
      holdMs: 580,
      defaultPose: RIG_ASSETS.pose_boss_rlyeh_abyss,
      hurtPose:    null
    }
  });

  var REGION_BOSS_PROFILES = Object.freeze({
    rlyeh_abyss:         { bespoke: 'abyss_tentacle_colossus',  clashTint: '#38bdf8', poseAsset: RIG_ASSETS.pose_boss_rlyeh_abyss,         impactAsset: RIG_ASSETS.boss_colossus_slam },
    northern_frost:      { bespoke: 'frost_jotunn_colossus',    clashTint: '#60a5fa', poseAsset: RIG_ASSETS.pose_boss_northern_frost,      impactAsset: RIG_ASSETS.boss_colossus_slam },
    mediterranean_hades: { bespoke: 'hades_underworld_titan',   clashTint: '#a855f7', poseAsset: RIG_ASSETS.pose_boss_mediterranean_hades, impactAsset: RIG_ASSETS.boss_colossus_slam },
    ancient_cradle:      { bespoke: 'asura_multi_arm_deity',    clashTint: '#f59e0b', poseAsset: RIG_ASSETS.pose_boss_ancient_cradle,      impactAsset: RIG_ASSETS.boss_colossus_slam },
    celtic_mists:        { bespoke: 'balor_baleful_fomorian',   clashTint: '#22c55e', poseAsset: RIG_ASSETS.pose_boss_celtic_mists,        impactAsset: RIG_ASSETS.boss_colossus_slam },
    yomi_hyakki:         { bespoke: 'orochi_serpent_shogun',    clashTint: '#ef4444', poseAsset: RIG_ASSETS.pose_boss_yomi_hyakki,         impactAsset: RIG_ASSETS.boss_colossus_slam },
    mesoamerica_eclipse: { bespoke: 'eclipse_serpent_sunlord',  clashTint: '#f97316', poseAsset: RIG_ASSETS.pose_boss_mesoamerica_eclipse, impactAsset: RIG_ASSETS.boss_colossus_slam }
  });

  function inferRegionFromId(id) {
    var s = String(id || '').toLowerCase();
    if (/^(cth|rlyeh)_/.test(s)) return 'rlyeh_abyss';
    if (/^(nor|sla|frost)_/.test(s)) return 'northern_frost';
    if (/^(grk|rom|med|hades)_/.test(s)) return 'mediterranean_hades';
    if (/^(ind|egy|mes|cradle)_/.test(s)) return 'ancient_cradle';
    if (/^(cel|celtic)_/.test(s)) return 'celtic_mists';
    if (/^(jpn|yomi)_/.test(s)) return 'yomi_hyakki';
    if (/^(azt|may|inc|eclipse)_/.test(s)) return 'mesoamerica_eclipse';
    return '';
  }

  function resolveHeroRig(heroOrId) {
    var id = typeof heroOrId === 'string' ? heroOrId : (heroOrId && (heroOrId.id || heroOrId.templateId || heroOrId.heroId));
    var entry = _own(HERO_RIG_MAP, id) || { archetype: 'melee_knight', bespoke: null, weaponStyle: 'blade', keyPoses: HERO_ARCHETYPES.melee_knight.defaultPoses };
    var arch = _own(HERO_ARCHETYPES, entry.archetype) || HERO_ARCHETYPES.melee_knight;
    var nuance = _own(HERO_MOTION_NUANCES, id) || HERO_MOTION_NUANCES.gpt_dragon;
    var motionSpec = _own(HERO_MOTION_PROFILES, nuance.profile) || HERO_MOTION_PROFILES.heavy_cleave;
    return {
      heroId: id || 'unknown',
      archetypeId: arch.id,
      archetypeZh: arch.zh,
      archetypeEn: arch.en,
      bespoke: entry.bespoke,
      weaponStyle: entry.weaponStyle,
      clashZoom: arch.clashZoom,
      holdMs: arch.holdMs,
      keyPoses: entry.keyPoses || arch.defaultPoses || {},
      motionProfile: motionSpec.id,
      motionSpec: motionSpec,
      motionNuance: nuance
    };
  }

  function resolveMonsterRig(monsterOrId, explicitRegion) {
    var m = (typeof monsterOrId === 'object' && monsterOrId) ? monsterOrId : null;
    if (!m && typeof monsterOrId === 'string' && global && global.DD_MONSTER_BY_ID) {
      m = _own(global.DD_MONSTER_BY_ID, monsterOrId) || null;
    }
    var id = (m && m.id) || (typeof monsterOrId === 'string' ? monsterOrId : 'unknown');
    var tier = (m && m.tier) || ((/_b\d+$/i.test(id) || /^boss_|_boss\b/i.test(id)) ? 'boss' : (/_e\d+$/i.test(id) ? 'elite' : 'normal'));
    var size = (m && Number(m.size)) || 1;
    var region = (m && m.region) || explicitRegion || inferRegionFromId(id) || '';
    var nameStr = (((m && (m.zh_name || m.en_name || m.name)) || '') + ' ' + id).toLowerCase();

    var archId = 'humanoid_foe';
    if (tier === 'boss' || size >= 3) {
      archId = 'boss_colossus';
    } else if (region === 'rlyeh_abyss' || /幽灵|怨灵|魅影|星|触|水母|魂|妖|灵|wraith|spirit|eye|tentacle|float|phantom|shoggoth|star/i.test(nameStr)) {
      archId = 'eldritch_float';
    } else if (/狼|熊|犬|狮|虎|豹|蛛|蛇|龙|鳄|兽|马|牛|鹿|wolf|hound|bear|beast|jaguar|serpent|spider|hydra|chimera/i.test(nameStr)) {
      archId = 'beast_quadruped';
    }

    var arch = _own(MONSTER_ARCHETYPES, archId) || MONSTER_ARCHETYPES.humanoid_foe;
    var bossProf = (archId === 'boss_colossus') ? _own(REGION_BOSS_PROFILES, region) : null;
    return {
      monsterId: id,
      region: region || 'unknown',
      tier: tier,
      size: size,
      archetypeId: arch.id,
      archetypeZh: arch.zh,
      archetypeEn: arch.en,
      bespoke: bossProf ? bossProf.bespoke : null,
      clashTint: bossProf ? bossProf.clashTint : '#ef4444',
      poseAsset: bossProf ? bossProf.poseAsset : arch.defaultPose,
      hurtPoseAsset: arch.hurtPose || null,
      impactAsset: (archId === 'boss_colossus') ? RIG_ASSETS.comic_boss_smash : ((archId === 'eldritch_float') ? RIG_ASSETS.comic_spell_burst : (bossProf ? bossProf.impactAsset : RIG_ASSETS.comic_slash)),
      clashZoom: arch.clashZoom,
      holdMs: arch.holdMs
    };
  }

  function injectStyles() {
    if (!hasDoc || document.getElementById('ddRigEngineStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddRigEngineStyle';
    style.textContent = [
      '.dd-clash-active .chibi-fx-arc,.dd-clash-active .svg-arc{opacity:0!important;display:none!important;}',
      '#ddRigSpotlightBackdrop{position:absolute;inset:0;z-index:12;pointer-events:none!important;opacity:0;transition:opacity .12s ease-out;',
        'background:radial-gradient(ellipse 58% 54% at 50% 48%,rgba(12,8,20,0.08) 0%,rgba(8,5,16,0.56) 64%,rgba(4,2,10,0.78) 100%);}',
      '#ddRigSpotlightBackdrop.active{opacity:0.52;}',
      '#stageCamera.dd-rig-clash{transform:scale(1.22)!important;transition:transform .14s cubic-bezier(0.16,1,0.3,1)!important;}',
      '#stageCamera.dd-rig-clash.clash-heavy{transform:scale(1.28)!important;}',
      '#stageCamera.dd-rig-clash.clash-from-hero{transform:scale(1.23) translateX(-18px)!important;}',
      '#stageCamera.dd-rig-clash.clash-from-enemy{transform:scale(1.23) translateX(18px)!important;}',
      '#stageCamera.dd-rig-clash.clash-heavy.clash-from-hero{transform:scale(1.28) translateX(-24px)!important;}',
      '#stageCamera.dd-rig-clash.clash-heavy.clash-from-enemy{transform:scale(1.28) translateX(24px)!important;}',
      '#stageCamera.dd-rig-resolve-zoom{transform:scale(1.26)!important;transition:transform .18s cubic-bezier(0.16,1,0.3,1)!important;}',
      '#stageFloor.dd-clash-active .dd-unit:not(.clash-attacker):not(.clash-target){',
        'opacity:0.45!important;filter:brightness(0.42) saturate(0.68)!important;transform:scale(0.92)!important;transition:opacity .12s ease,filter .12s ease,transform .16s ease!important;}',
      '@keyframes ddRigHeroFreezeHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '10%{transform:translate3d(-10px,2px,0) scale(0.97,1.03);}',
        '16%{transform:translate3d(var(--dd-clash-tx,114px),-6px,0) scale(var(--dd-clash-scale,1.26)) rotate(2.5deg);filter:contrast(1.20) drop-shadow(-6px 10px 0 rgba(8,5,14,0.94));}',
        '86%{transform:translate3d(var(--dd-clash-tx-peak,126px),-7px,0) scale(var(--dd-clash-scale-peak,1.28)) rotate(3deg);filter:contrast(1.16) drop-shadow(-8px 11px 0 rgba(8,5,14,0.90));}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '@keyframes ddRigEnemyFreezeHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '10%{transform:translate3d(10px,2px,0) scale(0.97,1.03);}',
        '16%{transform:translate3d(var(--dd-clash-tx,-114px),-6px,0) scale(var(--dd-clash-scale,1.26)) rotate(-2.5deg);filter:contrast(1.20) drop-shadow(6px 10px 0 rgba(8,5,14,0.94));}',
        '86%{transform:translate3d(var(--dd-clash-tx-peak,-126px),-7px,0) scale(var(--dd-clash-scale-peak,1.28)) rotate(-3deg);filter:contrast(1.16) drop-shadow(8px 11px 0 rgba(8,5,14,0.90));}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '@keyframes ddRigTargetBraceHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '14%{transform:translate3d(var(--dd-clash-tgt-tx,-98px),-4px,0) scale(var(--dd-clash-tgt-scale,1.16)) rotate(4deg);filter:brightness(1.48) contrast(1.26);}',
        '84%{transform:translate3d(var(--dd-clash-tgt-recoil,-84px),-2px,0) scale(var(--dd-clash-tgt-scale,1.14)) rotate(2.5deg);filter:brightness(1.14) contrast(1.16);}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '@keyframes ddRigTargetHeroBraceHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '14%{transform:translate3d(var(--dd-clash-tgt-tx,98px),-4px,0) scale(var(--dd-clash-tgt-scale,1.16)) rotate(-4deg);filter:brightness(1.48) contrast(1.26);}',
        '84%{transform:translate3d(var(--dd-clash-tgt-recoil,84px),-2px,0) scale(var(--dd-clash-tgt-scale,1.14)) rotate(-2.5deg);filter:brightness(1.14) contrast(1.16);}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '.dd-unit.hero-unit.clash-attacker.act-rush-hero,.dd-unit.hero-unit.clash-attacker.act-cast-hero,.dd-unit.hero-unit.clash-attacker.act-slam-hero,.dd-unit.hero-unit.clash-attacker.act-ranged-hero,.dd-unit.hero-unit.clash-attacker.act-flurry-hero,.dd-unit.hero-unit.clash-attacker.act-execute-hero,.dd-unit.hero-unit.clash-attacker.act-throw-hero,.dd-unit.hero-unit.clash-attacker.act-retreat-hero,.dd-unit.hero-unit.clash-attacker.act-detonate-hero{',
        'z-index:49!important;animation:ddRigHeroFreezeHold calc(0.56s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards!important;}',
      '.dd-unit:not(.hero-unit).clash-attacker.act-rush-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-cast-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-slam-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-ranged-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-pounce-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-roar-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-boss-ult-enemy{',
        'z-index:49!important;animation:ddRigEnemyFreezeHold calc(0.58s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards!important;}',
      '.dd-unit:not(.hero-unit).clash-target.hit-recoil,.dd-unit:not(.hero-unit).clash-target.hit-recoil-crit{',
        'z-index:46!important;animation:ddRigTargetBraceHold calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.94,0.24,1) forwards!important;}',
      '.dd-unit.hero-unit.clash-target.hit-recoil,.dd-unit.hero-unit.clash-target.hit-recoil-crit{',
        'z-index:46!important;animation:ddRigTargetHeroBraceHold calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.94,0.24,1) forwards!important;}',
      '@keyframes ddRigWalkBob{0%,100%{transform:translate3d(0,0,0) scaleY(1);}50%{transform:translate3d(0,-3.5px,0) scaleY(1.015);}}',
      '.walking-fwd .dd-unit .unit-sprite-wrap,.walking-back .dd-unit .unit-sprite-wrap{animation:ddRigWalkBob 0.52s ease-in-out infinite!important;}',
      '@keyframes ddInkBurstSnap{0%{opacity:0;transform:scale(0.55) rotate(-8deg);}18%{opacity:0.62;transform:scale(1.12) rotate(0deg);}78%{opacity:0.58;transform:scale(1.16) rotate(2deg);}100%{opacity:0;transform:scale(1.24) rotate(4deg);}}',
      '@keyframes ddKeyposeSnap{0%{opacity:1;transform:scale(0.92) rotate(-4deg);}18%{opacity:1;transform:scale(1.12) rotate(0deg);}78%{opacity:1;transform:scale(1.14) rotate(2deg);}100%{opacity:1;transform:scale(1.04) rotate(0deg);}}',
      '.dd-rig-ink-burst{position:absolute;left:50%;top:76%;width:136px;height:136px;margin:-68px 0 0 -68px;opacity:0.62;-webkit-mask-image:radial-gradient(circle,rgba(0,0,0,0.32) 0%,rgba(0,0,0,0.92) 56%,rgba(0,0,0,0) 100%);mask-image:radial-gradient(circle,rgba(0,0,0,0.32) 0%,rgba(0,0,0,0.92) 56%,rgba(0,0,0,0) 100%);pointer-events:none;z-index:52;object-fit:contain;animation:ddInkBurstSnap calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards;}',
      '@keyframes ddResolveCrownPop{0%{opacity:0;transform:translate3d(-50%,14px,0) scale(0.42);}22%{opacity:1;transform:translate3d(-50%,-10px,0) scale(1.10);}80%{opacity:1;transform:translate3d(-50%,-14px,0) scale(1.14);}100%{opacity:0;transform:translate3d(-50%,-22px,0) scale(1.20);}}',
      '.dd-rig-resolve-crown{position:absolute;left:50%;top:-46px;width:136px;height:136px;pointer-events:none;z-index:62;object-fit:contain;animation:ddResolveCrownPop calc(0.88s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards;}',
      '.dd-rig-keypose-overlay{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;pointer-events:none;z-index:6;opacity:1;animation:ddKeyposeSnap calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards;}#stageFloor.dd-clash-active .dd-unit.clash-attacker{z-index:54!important;}#stageFloor.dd-clash-active .dd-unit:not(.clash-attacker):not(.clash-target) .u-name-tag{opacity:0.45;}',
      '.unit-sprite-wrap.dd-keypose-active .chibi4k-rig,.unit-sprite-wrap.dd-keypose-active .dd-rig-walk-layer,.unit-sprite-wrap.dd-keypose-active > img.unit-sprite,.unit-sprite-wrap.dd-keypose-active .chibi4k-puppet > *:not(.dd-rig-keypose-overlay){opacity:0!important;visibility:hidden!important;}',
      '@media (prefers-reduced-motion:reduce){#stageCamera.dd-rig-clash,.dd-unit,.dd-rig-ink-burst,.dd-rig-resolve-crown{animation:none!important;transition:none!important;}}'
    ].join('');
    style.textContent += '\n@media (max-width:640px){#stageFloor.dd-clash-active .dd-unit.clash-attacker{--dd-clash-scale:1.22;--dd-clash-scale-peak:1.25;}#stageFloor.dd-clash-active .dd-unit.clash-target{--dd-clash-tgt-scale:1.14;}.dd-rig-ink-burst{width:128px!important;height:128px!important;margin:-64px 0 0 -64px!important;}}' +
      '\n#ddRigSpotlightBackdrop.active::before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(-18deg,rgba(255,244,214,0.06) 0px,rgba(255,244,214,0.06) 2px,transparent 2px,transparent 14px),radial-gradient(ellipse at 50% 58%,transparent 22%,rgba(4,2,10,0.78) 100%);}' +
      '\n#ddRigSpotlightBackdrop.active.is-crit{background:radial-gradient(ellipse at 50% 58%,rgba(127,29,29,0.22) 0%,rgba(69,10,10,0.68) 54%,rgba(8,2,8,0.92) 100%)!important;}' +
      '\n.dd-unit.dd-crit-hold{animation-duration:calc(0.66s / var(--anim-speed,1))!important;}' +
      '\n@keyframes ddMonsterAtkSnap{0%{transform:scale(1) skewX(0deg);}18%{transform:translateX(-14px) scale(1.12,0.96) skewX(6deg) rotate(-4deg);filter:contrast(1.25) drop-shadow(4px 0 0 rgba(220,38,38,0.85)) drop-shadow(-3px 0 0 rgba(11,10,14,0.95));}84%{transform:translateX(-12px) scale(1.10,0.97) skewX(4deg) rotate(-3deg);filter:contrast(1.18) drop-shadow(3px 0 0 rgba(220,38,38,0.72));}100%{transform:scale(1) skewX(0deg);filter:none;}}' +
      '\n.dd-unit.dd-monster-atk-pose .unit-sprite-wrap{animation:ddMonsterAtkSnap calc(0.42s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards!important;}' +
      '\n@keyframes ddMonsterHurtSnap{0%{transform:scale(1);}15%{transform:translateX(12px) scale(0.95,1.06) rotate(6deg);filter:brightness(2.1) contrast(1.3) drop-shadow(0 0 8px rgba(239,68,68,0.85));}45%{transform:translateX(7px) scale(0.98,1.03) rotate(3deg);filter:brightness(1.35) contrast(1.18);}100%{transform:scale(1);filter:none;}}' +
      '\n.dd-unit.dd-monster-hurt-pose .unit-sprite-wrap{animation:ddMonsterHurtSnap calc(0.38s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards!important;}' +
      '\n@keyframes ddDodgeEvadeHero{0%{transform:translate3d(0,0,0) rotate(0deg);opacity:1;}22%{transform:translate3d(-24px,-6px,0) rotate(-11deg) skewX(-6deg);opacity:0.86;filter:drop-shadow(12px 0 0 rgba(147,197,253,0.45)) drop-shadow(22px 0 0 rgba(147,197,253,0.22));}76%{transform:translate3d(-20px,-4px,0) rotate(-8deg);opacity:0.92;}100%{transform:translate3d(0,0,0) rotate(0deg);opacity:1;filter:none;}}' +
      '\n@keyframes ddDodgeEvadeEnemy{0%{transform:translate3d(0,0,0) rotate(0deg);opacity:1;}22%{transform:translate3d(24px,-6px,0) rotate(11deg) skewX(6deg);opacity:0.86;filter:drop-shadow(-12px 0 0 rgba(147,197,253,0.45)) drop-shadow(-22px 0 0 rgba(147,197,253,0.22));}76%{transform:translate3d(20px,-4px,0) rotate(8deg);opacity:0.92;}100%{transform:translate3d(0,0,0) rotate(0deg);opacity:1;filter:none;}}' +
      '\n.dd-unit.hero-unit.dd-dodge-evade-pose .unit-sprite-wrap{animation:ddDodgeEvadeHero calc(0.42s / var(--anim-speed,1)) cubic-bezier(0.16,0.96,0.24,1) forwards!important;}' +
      '\n.dd-unit:not(.hero-unit).dd-dodge-evade-pose .unit-sprite-wrap{animation:ddDodgeEvadeEnemy calc(0.42s / var(--anim-speed,1)) cubic-bezier(0.16,0.96,0.24,1) forwards!important;}' +
      '\n@keyframes ddBlockBraceSnap{0%{transform:scale(1);}18%{transform:scale(1.06,0.94) translateY(3px);filter:brightness(1.38) drop-shadow(0 0 8px rgba(251,191,36,0.88));}78%{transform:scale(1.03,0.97) translateY(1px);filter:brightness(1.16) drop-shadow(0 0 4px rgba(251,191,36,0.55));}100%{transform:scale(1);filter:none;}}' +
      '\n.dd-unit.dd-block-brace-pose .unit-sprite-wrap{animation:ddBlockBraceSnap calc(0.38s / var(--anim-speed,1)) cubic-bezier(0.16,0.96,0.24,1) forwards!important;}' +
      '\n.callout.dodge{font-weight:900!important;letter-spacing:0.06em;text-shadow:-2px -2px 0 #0b0a0e,2px -2px 0 #0b0a0e,-2px 2px 0 #0b0a0e,2px 2px 0 #0b0a0e,0 3px 6px rgba(0,0,0,0.9)!important;}';
    style.textContent +=
      '\n.dd-rig-walk-layer{position:absolute;inset:0;pointer-events:none;opacity:0;z-index:4;transition:opacity 0.06s linear;}' +
      '\n.dd-rig-walk-frame{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;transform:translateY(6%);pointer-events:none;user-select:none;}' +
      '\n.dd-rig-walk-a{opacity:1;}.dd-rig-walk-b{opacity:0;}' +
      '\n.walking-fwd .dd-unit.dd-has-walk-pose .chibi4k-rig,.walking-back .dd-unit.dd-has-walk-pose .chibi4k-rig,' +
      '.dd-unit.dd-has-walk-pose.act-move-fwd .chibi4k-rig,.dd-unit.dd-has-walk-pose.act-move-back .chibi4k-rig{opacity:0 !important;}' +
      '\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-rig-walk-layer,.walking-back .dd-unit.dd-has-walk-pose .dd-rig-walk-layer,' +
      '.dd-unit.dd-has-walk-pose.act-move-fwd .dd-rig-walk-layer,.dd-unit.dd-has-walk-pose.act-move-back .dd-rig-walk-layer{opacity:1 !important;}' +
      '\n.dd-unit.dd-has-walk-pose.act-move-back .dd-rig-walk-layer{transform:scaleX(-1);}' +
      '\n.dd-unit.clash-attacker .dd-rig-walk-layer,.dd-unit.clash-target .dd-rig-walk-layer{opacity:0 !important;}' +
      '\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-rig-walk-a,.walking-back .dd-unit.dd-has-walk-pose .dd-rig-walk-a,' +
      '.dd-unit.dd-has-walk-pose.act-move-fwd .dd-rig-walk-a,.dd-unit.dd-has-walk-pose.act-move-back .dd-rig-walk-a{animation:ddWalkFrameA 0.52s steps(1,end) infinite;}' +
      '\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-rig-walk-b,.walking-back .dd-unit.dd-has-walk-pose .dd-rig-walk-b,' +
      '.dd-unit.dd-has-walk-pose.act-move-fwd .dd-rig-walk-b,.dd-unit.dd-has-walk-pose.act-move-back .dd-rig-walk-b{animation:ddWalkFrameB 0.52s steps(1,end) infinite;}' +
      '\n@keyframes ddWalkFrameA{0%,49.9%{opacity:1;}50%,100%{opacity:0;}}' +
      '\n@keyframes ddWalkFrameB{0%,49.9%{opacity:0;}50%,100%{opacity:1;}}' +'\n.dd-rig-walk-layer.dd-walk-4k-bob .dd-rig-walk-a{transform:translateY(6.5%) rotate(-2deg) scale(0.99,1.015);}' +'\n.dd-rig-walk-layer.dd-walk-4k-bob .dd-rig-walk-b{transform:translateY(2.5%) rotate(2.4deg) scale(1.015,0.985);}' +'\n.dd-rig-keypose-overlay.dd-keypose-4k-kinetic{filter:drop-shadow(0 0 10px var(--hero-glow,rgba(251,191,36,0.75))) contrast(1.08) brightness(1.06);}'+'\n@keyframes ddUnifiedWalkHop{0%,100%{transform:translate3d(0,6.5%,0) rotate(-2.4deg) scale(0.985,1.02);}25%{transform:translate3d(0,1.5%,0) rotate(0deg) scale(1.01,0.99);}50%{transform:translate3d(0,6.5%,0) rotate(2.4deg) scale(0.985,1.02);}75%{transform:translate3d(0,1.5%,0) rotate(0deg) scale(1.01,0.99);}}'+'\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-rig-walk-layer.dd-walk-4k-bob .dd-rig-walk-a,.walking-back .dd-unit.dd-has-walk-pose .dd-rig-walk-layer.dd-walk-4k-bob .dd-rig-walk-a{opacity:1!important;animation:ddUnifiedWalkHop 0.48s ease-in-out infinite!important;}'+'\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-rig-walk-layer.dd-walk-4k-bob .dd-rig-walk-b,.walking-back .dd-unit.dd-has-walk-pose .dd-rig-walk-layer.dd-walk-4k-bob .dd-rig-walk-b{opacity:0!important;animation:none!important;}'+'\n.walking-fwd .dd-unit.hero-unit:nth-child(2n) .dd-walk-4k-bob .dd-rig-walk-a,.walking-back .dd-unit.hero-unit:nth-child(2n) .dd-walk-4k-bob .dd-rig-walk-a{animation-delay:-0.24s!important;}'+'\n.walking-fwd .dd-unit.hero-unit:nth-child(3n) .dd-walk-4k-bob .dd-rig-walk-a,.walking-back .dd-unit.hero-unit:nth-child(3n) .dd-walk-4k-bob .dd-rig-walk-a{animation-delay:-0.12s!important;}'+'\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-walk-4k-bob::after,.walking-back .dd-unit.dd-has-walk-pose .dd-walk-4k-bob::after{content:"";position:absolute;left:50%;bottom:2px;width:28px;height:6px;margin-left:-14px;border-radius:50%;background:radial-gradient(ellipse,rgba(226,232,240,0.52) 0%,rgba(148,163,184,0) 75%);pointer-events:none;animation:ddWalkDustPulse 0.48s ease-in-out infinite;}'+'\n@keyframes ddWalkDustPulse{0%,100%{transform:scaleX(0.65);opacity:0.25;}50%{transform:scaleX(1.35);opacity:0.7;}}'+'\n@keyframes ddHeroHurtSnap{0%{transform:translate3d(0,0,0) scale(1);}18%{transform:translate3d(-12px,2px,0) rotate(-7deg) scale(0.95,1.04);filter:brightness(2.0) contrast(1.25) drop-shadow(0 0 8px rgba(248,113,113,0.85));}50%{transform:translate3d(-6px,1px,0) rotate(-3deg) scale(0.98,1.02);filter:brightness(1.25);}100%{transform:translate3d(0,0,0) scale(1);filter:none;}}'+'\n.dd-unit.hero-unit.dd-hero-hurt-snap .unit-sprite-wrap{animation:ddHeroHurtSnap calc(0.36s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards!important;}'+'\n@keyframes ddSupportHealPop{0%{transform:translate3d(0,0,0) scale(1);}28%{transform:translate3d(0,-10px,0) scale(1.06);filter:brightness(1.32) drop-shadow(0 0 14px rgba(52,211,153,0.95)) drop-shadow(0 -12px 18px rgba(16,185,129,0.55));}100%{transform:translate3d(0,0,0) scale(1);filter:none;}}'+'\n@keyframes ddSupportBuffPop{0%{transform:translate3d(0,0,0) scale(1);}28%{transform:translate3d(0,-10px,0) scale(1.06);filter:brightness(1.35) drop-shadow(0 0 14px rgba(251,191,36,0.95)) drop-shadow(0 -12px 18px rgba(245,158,11,0.55));}100%{transform:translate3d(0,0,0) scale(1);filter:none;}}'+'\n.dd-unit.dd-support-heal-pop .unit-sprite-wrap{animation:ddSupportHealPop calc(0.48s / var(--anim-speed,1)) ease-out forwards!important;}'+'\n.dd-unit.dd-support-buff-pop .unit-sprite-wrap{animation:ddSupportBuffPop calc(0.48s / var(--anim-speed,1)) ease-out forwards!important;}'+'\n@keyframes ddDeathsDoorKneel{0%{transform:translate3d(0,0,0) scale(1);}22%{transform:translate3d(0,7px,0) rotate(-7deg) scale(1.04,0.85);filter:saturate(0.42) brightness(0.86) drop-shadow(0 0 12px rgba(220,38,38,0.95));}76%{transform:translate3d(0,6px,0) rotate(-5deg) scale(1.03,0.88);filter:saturate(0.55) brightness(0.9) drop-shadow(0 0 8px rgba(185,28,28,0.8));}100%{transform:translate3d(0,0,0) scale(1);filter:none;}}'+'\n.dd-unit.dd-deaths-door-kneel .unit-sprite-wrap{animation:ddDeathsDoorKneel calc(0.86s / var(--anim-speed,1)) ease-out forwards!important;}'+'\n@keyframes ddResolveVirtuePop{0%{transform:translate3d(0,0,0) scale(1);}26%{transform:translate3d(0,-12px,0) scale(1.12);filter:brightness(1.45) drop-shadow(0 0 18px rgba(251,191,36,0.98));}80%{transform:translate3d(0,-8px,0) scale(1.08);filter:brightness(1.25) drop-shadow(0 0 12px rgba(251,191,36,0.8));}100%{transform:translate3d(0,0,0) scale(1);filter:none;}}'+'\n@keyframes ddResolveAfflictPop{0%{transform:translate3d(0,0,0);}18%{transform:translate3d(-6px,2px,0) rotate(-5deg);filter:saturate(0.55) drop-shadow(0 0 14px rgba(126,34,206,0.95));}36%{transform:translate3d(6px,2px,0) rotate(5deg);}54%{transform:translate3d(-4px,1px,0) rotate(-3deg);}72%{transform:translate3d(4px,1px,0) rotate(3deg);}100%{transform:translate3d(0,0,0);filter:none;}}'+'\n.dd-unit.dd-resolve-virtue-pop .unit-sprite-wrap{animation:ddResolveVirtuePop calc(0.88s / var(--anim-speed,1)) ease-out forwards!important;}'+'\n.dd-unit.dd-resolve-afflict-pop .unit-sprite-wrap{animation:ddResolveAfflictPop calc(0.88s / var(--anim-speed,1)) ease-out forwards!important;}'+'\n@keyframes ddMobTelegraphPulse{0%{transform:scale(1);}25%{transform:translateX(-4px) scale(1.08,0.95);filter:brightness(1.38) drop-shadow(0 0 12px rgba(239,68,68,0.9));}50%{transform:translateX(4px) scale(1.04,0.98);}75%{transform:translateX(-3px) scale(1.07,0.96);filter:brightness(1.3) drop-shadow(0 0 10px rgba(245,158,11,0.85));}100%{transform:scale(1);filter:none;}}'+'\n.dd-unit.dd-mob-telegraph-pulse .unit-sprite-wrap{animation:ddMobTelegraphPulse calc(0.58s / var(--anim-speed,1)) ease-in-out forwards!important;}';
    document.head.appendChild(style);
  }

  var _spotlightWatchdog = null;
  var _activeKeyPoseCleanups = [];
  var _resolveCrownTimer = null;
  var _resolvePopTimer = null;

  function getAnimSpeed() {
    if (!hasDoc || typeof getComputedStyle !== 'function') return 1;
    try {
      var raw = getComputedStyle(document.documentElement).getPropertyValue('--anim-speed');
      var v = parseFloat(raw);
      return (isFinite(v) && v >= 1 && v <= 4) ? v : 1;
    } catch (_) { return 1; }
  }

  function ensureBackdrop() {
    if (!hasDoc) return null;
    var host = document.getElementById('stageViewport') || document.getElementById('stageFloor') || document.body;
    var bd = document.getElementById('ddRigSpotlightBackdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'ddRigSpotlightBackdrop';
      bd.setAttribute('aria-hidden', 'true');
      if (host) host.appendChild(bd);
    } else if (host && bd.parentNode !== host && host.id === 'stageViewport') {
      host.appendChild(bd);
    }
    if (bd && bd.style) {
      bd.style.pointerEvents = 'none';
      bd.style.position = (bd.parentNode && bd.parentNode.id === 'stageViewport') ? 'absolute' : 'fixed';
    }
    return bd;
  }

  function restoreUnitBaseOpacity(wrap) {
    if (!wrap || !wrap.querySelectorAll) return;
    try {
      if (wrap.classList) { wrap.classList.remove('dd-keypose-active'); }
      var innerWraps = wrap.querySelectorAll('.unit-sprite-wrap');
      for (var wi = 0; wi < innerWraps.length; wi++) {
        if (innerWraps[wi] && innerWraps[wi].classList) {
          innerWraps[wi].classList.remove('dd-keypose-active');
        }
      }
      var imgs = wrap.querySelectorAll('img:not(.dd-rig-keypose-overlay):not(.dd-rig-walk-frame)');
      for (var i = 0; i < imgs.length; i++) {
        if (imgs[i] && imgs[i].style) { imgs[i].style.opacity = ''; imgs[i].style.visibility = ''; }
      }
    } catch (_) {}
  }

  function spawnComicImpactBurst(assetUrl, hostEl, targetEl) {
    if (!hasDoc || !assetUrl) return null;
    try {
      var host = hostEl || document.getElementById('stageViewport') || document.getElementById('stageFloor') || document.body;
      if (!host) return null;
      var img = document.createElement('img');
      img.className = 'dd-rig-ink-burst vfx-img-burst';
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      img.setAttribute('data-vfx-ts', String(Date.now()));
      img.onerror = function () { try { if (img && img.remove) img.remove(); } catch (_) {} };
      img.src = assetUrl;
      var hostRect = host.getBoundingClientRect ? host.getBoundingClientRect() : null;
      if (hostRect && hostRect.width > 0 && hostRect.height > 0) {
        var aliveUnits = document.querySelectorAll('#stageFloor .dd-unit:not(.dead), #stageFloor .unit:not(.dead)');
        var sumY = 0, cntY = 0;
        for (var ui = 0; ui < aliveUnits.length; ui++) {
          var ur = aliveUnits[ui].getBoundingClientRect();
          if (ur.width > 4 && ur.height > 4) { sumY += (ur.top + ur.bottom) * 0.5; cntY++; }
        }
        var combatLineY = cntY > 0 ? ((sumY / cntY) - hostRect.top) : (hostRect.height * 0.78);
        var tgt = targetEl || document.querySelector('#stageFloor .dd-unit.clash-target') || null;
        var cx = hostRect.width * 0.5;
        var cy = combatLineY;
        if (tgt && tgt.getBoundingClientRect) {
          var tr = tgt.getBoundingClientRect();
          if (tr.width > 4 && tr.height > 4) {
            cx = (tr.left + tr.width * 0.5) - hostRect.left;
            cy = (tr.top + tr.height * 0.5) - hostRect.top;
          }
        }
        var barBottom = 0;
        var bars = document.querySelectorAll('#dungeonTopBar, .stage-topbar');
        for (var bi = 0; bi < bars.length; bi++) {
          var bcs = window.getComputedStyle ? window.getComputedStyle(bars[bi]) : null;
          if (bcs && (bcs.display === 'none' || bcs.visibility === 'hidden')) continue;
          var br = bars[bi].getBoundingClientRect();
          if (br.height > 0 && br.bottom > barBottom) barBottom = br.bottom;
        }
        var topSafe = barBottom > 0 ? Math.max(0, barBottom - hostRect.top) + 66 : 66;
        cy = Math.max(combatLineY - 20, Math.min(combatLineY + 20, cy));
        cy = Math.max(topSafe, Math.min(hostRect.height - 44, cy));
        cx = Math.max(54, Math.min(hostRect.width - 54, cx));
        img.style.left = Math.round(cx) + 'px';
        img.style.top = Math.round(cy) + 'px';
      }
      host.appendChild(img);
      setTimeout(function () { try { if (img && img.remove) img.remove(); } catch (_) {} }, Math.max(150, Math.round(600 / getAnimSpeed())));
      return img;
    } catch (_) { return null; }
  }

  // Explicit visual-verified whitelist: ONLY these verified chibi action poses swap over 4K sprites (0 face-swap on other 12 heroes)
  var VERIFIED_CHIBI_POSES = Object.freeze({
    minimax_conch: RIG_ASSETS.pose_minimax_conch_cast,
    gpt_dragon: RIG_ASSETS.pose_gpt_dragon_attack,
    mistral_baguette: RIG_ASSETS.pose_mistral_baguette_clash,
    claude_flame: RIG_ASSETS.pose_claude_flame_clash,
    gemini_cat: RIG_ASSETS.pose_gemini_cat_clash,
    ds_whale: RIG_ASSETS.pose_ds_whale_cast,
    glm_fox: RIG_ASSETS.pose_glm_fox_cast,
    qwen_summon: RIG_ASSETS.pose_qwen_summon_clash,
    grok_vamp: RIG_ASSETS.pose_grok_vamp_clash,
    llama_alpaca: RIG_ASSETS.pose_llama_alpaca_clash,
    kimi_moon: RIG_ASSETS.pose_kimi_moon_clash,
    mimo_jester: RIG_ASSETS.pose_mimo_jester_clash
  });

  // Phase M1-1: 2-frame Darkest Dungeon side-profile march whitelist
  var VERIFIED_WALK_POSES = Object.freeze({
    gpt_dragon:       Object.freeze([RIG_ASSETS.pose_gpt_dragon_walk_a,       RIG_ASSETS.pose_gpt_dragon_walk_b]),
    mistral_baguette: Object.freeze([RIG_ASSETS.pose_mistral_baguette_walk_a, RIG_ASSETS.pose_mistral_baguette_walk_b]),
    minimax_conch:    Object.freeze([RIG_ASSETS.pose_minimax_conch_walk_a,    RIG_ASSETS.pose_minimax_conch_walk_b]),
    claude_flame:     Object.freeze([RIG_ASSETS.pose_claude_flame_walk_a,     RIG_ASSETS.pose_claude_flame_walk_b]),
    gemini_cat:       Object.freeze([RIG_ASSETS.pose_gemini_cat_walk_a,       RIG_ASSETS.pose_gemini_cat_walk_b]),
    ds_whale:         Object.freeze([RIG_ASSETS.pose_ds_whale_walk_a,         RIG_ASSETS.pose_ds_whale_walk_b]),
    glm_fox:          Object.freeze([RIG_ASSETS.pose_glm_fox_walk_a,          RIG_ASSETS.pose_glm_fox_walk_b]),
    qwen_summon:      Object.freeze([RIG_ASSETS.pose_qwen_summon_walk_a,      RIG_ASSETS.pose_qwen_summon_walk_b]),
    grok_vamp:        Object.freeze([RIG_ASSETS.pose_grok_vamp_walk_a,        RIG_ASSETS.pose_grok_vamp_walk_b]),
    llama_alpaca:     Object.freeze([RIG_ASSETS.pose_llama_alpaca_walk_a,     RIG_ASSETS.pose_llama_alpaca_walk_b]),
    kimi_moon:        Object.freeze([RIG_ASSETS.pose_kimi_moon_walk_a,        RIG_ASSETS.pose_kimi_moon_walk_b]),
    mimo_jester:      Object.freeze([RIG_ASSETS.pose_mimo_jester_walk_a,      RIG_ASSETS.pose_mimo_jester_walk_b])
  });

  // C3: Visually-verified per-hero hurt/guard key-pose whitelist (0 face-swap)
  // 注意：mistral_baguette / claude_flame / gemini_cat 的 rig_parts 受击帧为损坏旧图（红线条红线4），
  // 运行时必须回退到已验证的 4K 立绘；其余 9 名英雄继续使用专属 pose_<id>_hurt 受击帧。
  // HERO_RIG_MAP 仍指向 pose_<id>_hurt 以保留 15/15 专属受击姿态声明，两处职责分离。
  var VERIFIED_HURT_POSES = Object.freeze({
    gpt_dragon:       RIG_ASSETS.pose_gpt_dragon_hurt,
    mistral_baguette: '../assets/dd_heroes/4k/mistral_baguette.webp',
    minimax_conch:    RIG_ASSETS.pose_minimax_conch_hurt,
    claude_flame:     '../assets/dd_heroes/4k/claude_flame.webp',
    gemini_cat:       '../assets/dd_heroes/4k/gemini_cat.webp',
    ds_whale:         RIG_ASSETS.pose_ds_whale_hurt,
    glm_fox:          RIG_ASSETS.pose_glm_fox_hurt,
    qwen_summon:      RIG_ASSETS.pose_qwen_summon_hurt,
    grok_vamp:        RIG_ASSETS.pose_grok_vamp_hurt,
    llama_alpaca:     RIG_ASSETS.pose_llama_alpaca_hurt,
    kimi_moon:        RIG_ASSETS.pose_kimi_moon_hurt,
    mimo_jester:      RIG_ASSETS.pose_mimo_jester_hurt
  });

  // C4: Visually-verified per-hero secondary skill/charge/cast key-pose whitelist (0 face-swap)
  var VERIFIED_CHARGE_POSES = Object.freeze({
    gpt_dragon:       RIG_ASSETS.pose_gpt_dragon_charge,
    claude_flame:     RIG_ASSETS.pose_claude_flame_charge,
    gemini_cat:       RIG_ASSETS.pose_gemini_cat_charge,
    kimi_moon:        RIG_ASSETS.pose_kimi_moon_charge,
    minimax_conch:    RIG_ASSETS.pose_minimax_conch_charge,
    mistral_baguette: RIG_ASSETS.pose_mistral_baguette_charge,
    ds_whale:         RIG_ASSETS.pose_ds_whale_charge,
    grok_vamp:        RIG_ASSETS.pose_grok_vamp_charge,
    glm_fox:          RIG_ASSETS.pose_glm_fox_charge,
    qwen_summon:      RIG_ASSETS.pose_qwen_summon_charge,
    llama_alpaca:     RIG_ASSETS.pose_llama_alpaca_charge,
    mimo_jester:      RIG_ASSETS.pose_mimo_jester_charge
  });

  function syncWalkOverlays(rootEl) {
    if (!hasDoc) return 0;
    var scope = rootEl && rootEl.querySelectorAll ? rootEl : document;
    var puppets = scope.querySelectorAll('.dd-unit.hero-unit .chibi4k-puppet[data-hero-id]');
    var count = 0;
    for (var i = 0; i < puppets.length; i++) {
      var pup = puppets[i];
      var hid = pup.getAttribute('data-hero-id');
      var pair = _own(VERIFIED_WALK_POSES, hid);
      var unitEl = pup.closest ? pup.closest('.dd-unit') : null;
      if (!pair || !unitEl) continue;
      unitEl.classList.add('dd-has-walk-pose');
      var layer = pup.querySelector('.dd-rig-walk-layer');
      if (!layer) {
        layer = document.createElement('div');
        layer.className = (pair[0] === pair[1]) ? 'dd-rig-walk-layer dd-walk-4k-bob' : 'dd-rig-walk-layer';
        layer.setAttribute('aria-hidden', 'true');
        var imgA = document.createElement('img');
        imgA.className = 'dd-rig-walk-frame dd-rig-walk-a';
        imgA.src = pair[0];
        imgA.alt = '';
        imgA.draggable = false;
        var imgB = document.createElement('img');
        imgB.className = 'dd-rig-walk-frame dd-rig-walk-b';
        imgB.src = pair[1];
        imgB.alt = '';
        imgB.draggable = false;
        layer.appendChild(imgA);
        layer.appendChild(imgB);
        pup.appendChild(layer);
      }
      count++;
    }
    return count;
  }

  function resolveVerifiedHeroId(unitEl) {
    if (!unitEl) return null;
    var hid = (unitEl.getAttribute && (unitEl.getAttribute('data-rig-hero') || unitEl.getAttribute('data-hero-id'))) || '';
    if (_own(VERIFIED_CHIBI_POSES, hid)) return hid;
    try {
      var img = unitEl.querySelector && unitEl.querySelector('img:not(.dd-rig-keypose-overlay)');
      var src = img ? String(img.getAttribute('src') || img.src || '') : '';
      var keys = Object.keys(VERIFIED_CHIBI_POSES);
      for (var i = 0; i < keys.length; i++) {
        if (src.indexOf(keys[i]) !== -1) return keys[i];
      }
    } catch (_) {}
    return null;
  }

  function spawnKeyPoseOverlay(unitEl, poseAssetUrl) {
    if (!hasDoc || !unitEl || !poseAssetUrl) return null;
    if (typeof poseAssetUrl !== 'string' || !/^(?:\.\.\/)?assets\/dd_(?:heroes|monsters)\/(?:rig_parts|4k)\/[a-zA-Z0-9_.\-\/]+\.(?:webp|png|jpg|jpeg)$/.test(poseAssetUrl)) {
      restoreUnitBaseOpacity(unitEl);
      return null;
    }
    try {
      var wrap = (unitEl.querySelector && unitEl.querySelector('.unit-sprite-wrap')) || unitEl;
      if (unitEl._ddHurtPoseTimer) { clearTimeout(unitEl._ddHurtPoseTimer); unitEl._ddHurtPoseTimer = null; }
      var oldOvs = wrap.querySelectorAll ? wrap.querySelectorAll('.dd-rig-keypose-overlay') : [];
      for (var oi = 0; oi < oldOvs.length; oi++) { try { if (oldOvs[oi].remove) oldOvs[oi].remove(); } catch (_) {} }
      var ov = document.createElement('img');
      ov.className = /\/4k\//i.test(poseAssetUrl) ? 'dd-rig-keypose-overlay dd-keypose-4k-kinetic' : 'dd-rig-keypose-overlay';
      ov.alt = '';
      ov.setAttribute('aria-hidden', 'true');
      var baseImgs = wrap.querySelectorAll ? wrap.querySelectorAll('img:not(.dd-rig-keypose-overlay):not(.dd-rig-walk-frame)') : [];
      var cleaned = false;
      var dimBase = function () {
        if (cleaned || !ov.isConnected) return;
        if (wrap.classList) { wrap.classList.add('dd-keypose-active'); }
        for (var i = 0; i < baseImgs.length; i++) {
          if (baseImgs[i] && baseImgs[i].style) baseImgs[i].style.opacity = '0';
        }
      };
      if (unitEl.classList && (unitEl.classList.contains('dead') || unitEl.classList.contains('corpse'))) {
        restoreUnitBaseOpacity(wrap);
        return null;
      }
      var cleanup = function () {
        if (cleaned) return;
        cleaned = true;
        try { if (ov) { ov.onload = null; ov.onerror = null; } } catch (_) {}
        try { if (ov && ov.remove) ov.remove(); } catch (_) {}
        restoreUnitBaseOpacity(wrap);
      };
      ov.onload = dimBase;
      ov.onerror = cleanup;
      if (ov.addEventListener) ov.addEventListener('animationend', cleanup, { once: true });
      ov.src = poseAssetUrl;
      // P1-1: Only dim base rig synchronously when keypose asset is already decoded in memory;
      // otherwise wait for ov.onload so caster sprite NEVER vanishes on dash/cast frame f1!
      wrap.appendChild(ov);
      if (ov.complete && ov.naturalWidth > 0) {
        dimBase();
      } else if (typeof ov.decode === 'function') {
        // 冷加载时在解码完成的下一帧立即压暗底图，避免 120ms 内出现残影双影（仍不早于图片就绪）
        try { ov.decode().then(dimBase, function () {}); } catch (_) {}
      }
      var _kpTimer = setTimeout(cleanup, Math.max(180, Math.round(520 / getAnimSpeed())));
      _activeKeyPoseCleanups.push({ timer: _kpTimer, cleanup: cleanup });
      return ov;
    } catch (_) {
      restoreUnitBaseOpacity(unitEl);
      return null;
    }
  }

  function triggerResolveSpotlight(unitEl, isVirtue) {
    if (!hasDoc || !unitEl) return false;
    var cam = document.getElementById('stageCamera');
    var bd = ensureBackdrop();
    if (bd) bd.classList.add('active');
    if (cam && cam.classList) cam.classList.add('dd-rig-resolve-zoom');
    if (_spotlightWatchdog) { clearTimeout(_spotlightWatchdog); _spotlightWatchdog = null; }
    var spd = getAnimSpeed();
    _spotlightWatchdog = setTimeout(function () { _spotlightWatchdog = null; clearClashSpotlight(true); }, Math.max(380, Math.round(1150 / spd)));

    if (unitEl.classList) {
      var _rCls = isVirtue ? 'dd-resolve-virtue-pop' : 'dd-resolve-afflict-pop';
      unitEl.classList.remove('dd-resolve-virtue-pop', 'dd-resolve-afflict-pop');
      void unitEl.offsetWidth;
      unitEl.classList.add(_rCls);
      if (_resolvePopTimer) { clearTimeout(_resolvePopTimer); _resolvePopTimer = null; }
      _resolvePopTimer = setTimeout(function () { _resolvePopTimer = null; try { if (unitEl && unitEl.classList) unitEl.classList.remove(_rCls); } catch (_) {} }, Math.max(260, Math.round(920 / spd)));
    }
    var crown = document.createElement('img');
    crown.className = 'dd-rig-resolve-crown';
    crown.alt = '';
    crown.setAttribute('aria-hidden', 'true');
    crown.setAttribute('data-vfx-ts', String(Date.now()));
    crown.onerror = function () { try { if (crown && crown.remove) crown.remove(); } catch (_) {} };
    crown.src = isVirtue ? RIG_ASSETS.virtue_halo : RIG_ASSETS.iron_crown;
    unitEl.appendChild(crown);

    if (_resolveCrownTimer) { clearTimeout(_resolveCrownTimer); _resolveCrownTimer = null; }
    if (_resolvePopTimer) { clearTimeout(_resolvePopTimer); _resolvePopTimer = null; }
    _resolveCrownTimer = setTimeout(function () {
      _resolveCrownTimer = null;
      try {
        if (crown && crown.remove) crown.remove();
        if (cam && cam.classList) cam.classList.remove('dd-rig-resolve-zoom');
        if (bd) bd.classList.remove('active', 'is-crit');
      } catch (_) {}
    }, Math.max(240, Math.round(900 / spd)));
    return true;
  }

  function triggerBossTelegraphSnap(bossEl, isUnleashed) {
    if (!hasDoc || !bossEl) return false;
    var rig = annotateUnitRig(bossEl);
    if (rig && rig.poseAsset) {
      spawnKeyPoseOverlay(bossEl, rig.poseAsset);
    }
    if (global && global.DDVfxPerfGuard && typeof global.DDVfxPerfGuard.spawnEventVfx === 'function') {
      global.DDVfxPerfGuard.spawnEventVfx(isUnleashed ? 'telegraph_unleashed' : 'telegraph_counter');
    }
    return true;
  }

  function annotateUnitRig(unitEl) {
    if (!unitEl || !unitEl.setAttribute) return null;
    var isHero = unitEl.classList && unitEl.classList.contains('hero-unit');
    if (isHero) {
      var puppet = unitEl.querySelector && unitEl.querySelector('.chibi4k-puppet[data-hero-id]');
      var hid = (puppet && puppet.getAttribute('data-hero-id')) || unitEl.getAttribute('data-hero-id') || '';
      var rig = resolveHeroRig(hid);
      unitEl.setAttribute('data-dd-rig', rig.archetypeId);
      if (rig.bespoke) unitEl.setAttribute('data-dd-bespoke', rig.bespoke);
      if (rig.motionProfile) unitEl.setAttribute('data-dd-motion', rig.motionProfile);
      if (rig.motionNuance && unitEl.style && unitEl.style.setProperty) {
        unitEl.style.setProperty('--dd-m-dur', rig.motionNuance.dur + 'ms');
        unitEl.style.setProperty('--dd-m-arc', rig.motionNuance.arcPx + 'px');
        unitEl.style.setProperty('--dd-m-tilt', rig.motionNuance.tiltDeg + 'deg');
        unitEl.style.setProperty('--dd-m-scale', String(rig.motionNuance.scale));
        unitEl.style.setProperty('--dd-m-txmul', String(rig.motionNuance.txMul));
      }
      return rig;
    } else {
      var mid = unitEl.getAttribute('data-monster-id') || unitEl.getAttribute('data-id') || '';
      var reg = unitEl.getAttribute('data-region') || '';
      var mrig = resolveMonsterRig(mid, reg);
      unitEl.setAttribute('data-dd-rig', mrig.archetypeId);
      if (mrig.bespoke) unitEl.setAttribute('data-dd-bespoke', mrig.bespoke);
      return mrig;
    }
  }

  function resolveMonsterHurtAsset(monsterId, regionId) {
    var mrig = resolveMonsterRig(monsterId, regionId);
    return (mrig && mrig.hurtPoseAsset) || null;
  }

  function resolveImpactBurstAsset(attackerEl, rig, isBoss, targetEl) {
    if (isBoss) return RIG_ASSETS.comic_boss_smash;
    var isAllySupport = !!(attackerEl && targetEl && attackerEl.classList && targetEl.classList &&
      attackerEl.classList.contains('hero-unit') && targetEl.classList.contains('hero-unit')) ||
      !!(attackerEl && attackerEl.classList && (attackerEl.classList.contains('act-heal-hero') || attackerEl.classList.contains('act-buff-hero')));
    if (isAllySupport) return RIG_ASSETS.comic_heal_aura;
    var isCastCls = !!(attackerEl && attackerEl.classList && attackerEl.classList.contains('act-cast-hero'));
    var archId = rig && rig.archetypeId;
    var weapon = rig && rig.weaponStyle;
    if (isCastCls || archId === 'caster_robe' || archId === 'eldritch_float' ||
        weapon === 'anchor_staff' || weapon === 'foxfire_lantern' || weapon === 'spiral_conch' ||
        weapon === 'solar_grimoire' || weapon === 'astral_fan' || weapon === 'runic_chime' || weapon === 'spore_orb') {
      return RIG_ASSETS.comic_spell_burst;
    }
    return RIG_ASSETS.comic_slash;
  }

  function _readUnitRank(el, fallback) {
    if (!el) return fallback || 1;
    var r = Number(el.getAttribute ? (el.getAttribute('data-rank') || el.getAttribute('data-slot')) : 0);
    if (r >= 1 && r <= 4) return r;
    var cls = el.className || '';
    var m = String(cls).match(/rank-([1-4])/);
    if (m) return Number(m[1]);
    return fallback || 1;
  }

  function computeCenterStageClashOffsets(attackerMeta, targetMeta, stageWidth, isMobileOpt) {
    var sw = Number(stageWidth);
    if (!isFinite(sw) || sw < 280) sw = 1280;
    var isMob = typeof isMobileOpt === 'boolean' ? isMobileOpt : (sw <= 640);
    var att = attackerMeta && typeof attackerMeta === 'object' ? attackerMeta : { side: 'hero', rank: 1 };
    var tgt = targetMeta && typeof targetMeta === 'object' ? targetMeta : { side: att.side === 'hero' ? 'enemy' : 'hero', rank: 1 };
    var attSide = att.side === 'enemy' ? 'enemy' : 'hero';
    var tgtSide = tgt.side === 'enemy' ? 'enemy' : 'hero';
    var attRank = Math.max(1, Math.min(4, Math.floor(Number(att.rank) || 1)));
    var tgtRank = Math.max(1, Math.min(4, Math.floor(Number(tgt.rank) || 1)));
    var heroFracs = [0.425, 0.320, 0.215, 0.110];
    var enemyFracs = [0.575, 0.680, 0.785, 0.890];
    var attX = (typeof att.rectX === 'number' && isFinite(att.rectX)) ? att.rectX : sw * (attSide === 'hero' ? heroFracs[attRank - 1] : enemyFracs[attRank - 1]);
    var tgtX = (typeof tgt.rectX === 'number' && isFinite(tgt.rectX)) ? tgt.rectX : sw * (tgtSide === 'hero' ? heroFracs[tgtRank - 1] : enemyFracs[tgtRank - 1]);
    var unitW = Math.max(48, Math.min(180, Number(att.width) || (isMob ? 74 : 116)));
    var safeMargin = isMob ? Math.max(40, Math.round(unitW * 0.54)) : Math.max(66, Math.round(unitW * 0.56));
    var centerX = sw * 0.5;
    var halfGap = isMob ? Math.min(26, Math.max(18, Math.round(sw * 0.062))) : Math.min(82, Math.max(48, Math.round(sw * 0.064)));
    var clampX = function (x) { return Math.max(safeMargin, Math.min(sw - safeMargin, x)); };

    var isFriendly = attSide === tgtSide;
    var attGoalX, tgtGoalX, recoilDir;
    if (isFriendly) {
      attGoalX = clampX(attX + (tgtX - attX) * 0.26);
      tgtGoalX = clampX(tgtX);
      recoilDir = attSide === 'hero' ? -1 : 1;
    } else if (attSide === 'hero') {
      attGoalX = clampX(centerX - halfGap);
      tgtGoalX = clampX(centerX + halfGap);
      recoilDir = 1;
    } else {
      attGoalX = clampX(centerX + halfGap);
      tgtGoalX = clampX(centerX - halfGap);
      recoilDir = -1;
    }

    var attTx = Math.round(attGoalX - attX);
    var tgtTx = Math.round(tgtGoalX - tgtX);
    var minLunge = isMob ? 24 : 44;
    var attDir = attSide === 'hero' ? 1 : -1;
    if (!isFriendly && (attTx * attDir) < minLunge) {
      attGoalX = clampX(attX + attDir * minLunge);
      attTx = Math.round(attGoalX - attX);
    }
    if (!isFriendly) {
      var tgtInDir = tgtSide === 'enemy' ? -1 : 1;
      if ((tgtTx * tgtInDir) < 0) {
        tgtGoalX = clampX(tgtX);
        tgtTx = 0;
      }
    }
    var peakStep = isMob ? 8 : 14;
    var recoilStep = isMob ? 10 : 18;
    var attPeakX = clampX(attGoalX + (attSide === 'hero' ? peakStep : -peakStep));
    var tgtRecoilX = clampX(tgtGoalX + recoilDir * recoilStep);

    return {
      stageWidth: sw,
      isMobile: isMob,
      centerX: Math.round(centerX),
      safeMargin: safeMargin,
      attackerTx: attTx,
      attackerPeakTx: Math.round(attPeakX - attX),
      targetTx: tgtTx,
      targetRecoilTx: Math.round(tgtRecoilX - tgtX),
      attackerFinalX: Math.round(attGoalX),
      targetFinalX: Math.round(tgtGoalX),
      clipped: (attGoalX < safeMargin || attGoalX > sw - safeMargin || tgtGoalX < safeMargin || tgtGoalX > sw - safeMargin)
    };
  }

  function activateClashSpotlight(attackerEl, targetEl) {
    if (!hasDoc) return;
    var cam = document.getElementById('stageCamera');
    var bd = ensureBackdrop();
    if (bd) bd.classList.add('active');
    if (cam && cam.classList) cam.classList.add('dd-rig-clash');
    if (_spotlightWatchdog) { clearTimeout(_spotlightWatchdog); _spotlightWatchdog = null; }
    _spotlightWatchdog = setTimeout(function () {
      _spotlightWatchdog = null;
      clearClashSpotlight(true);
    }, Math.max(380, Math.round(950 / getAnimSpeed())));

    if (attackerEl) {
      var rig = annotateUnitRig(attackerEl);
      var isHero = attackerEl.classList && attackerEl.classList.contains('hero-unit');
      var isBoss = !isHero && ((attackerEl.classList && attackerEl.classList.contains('boss-unit')) || (rig && rig.archetypeId === 'boss_colossus'));
      if (cam && cam.classList) {
        cam.classList.add(isHero ? 'clash-from-hero' : 'clash-from-enemy');
        if (isBoss) cam.classList.add('clash-heavy');
      }

      var isHealAct = !!(attackerEl.classList && attackerEl.classList.contains('act-heal-hero'));
      var isBuffAct = !!(attackerEl.classList && (attackerEl.classList.contains('act-buff-hero') || attackerEl.classList.contains('act-guard-hero')));
      var isTelegraphAct = !!(attackerEl.classList && (attackerEl.classList.contains('act-boss-phase2') || attackerEl.classList.contains('act-telegraph') || attackerEl.getAttribute('data-telegraph') === '1'));
      if (isHero && rig && rig.keyPoses) {
        var isCast = attackerEl.classList && attackerEl.classList.contains('act-cast-hero');
        var _hidAct = resolveVerifiedHeroId(attackerEl);
        var _chargePose = _own(VERIFIED_CHARGE_POSES, _hidAct);
        var poseUrl = (isHealAct || isBuffAct || isCast) && _chargePose ? _chargePose
          : ((isHealAct || isBuffAct) ? null
          : ((isCast && rig.keyPoses.cast) || rig.keyPoses.attack || null));
        if (poseUrl) spawnKeyPoseOverlay(attackerEl, poseUrl);
        if ((isHealAct || isBuffAct) && attackerEl.classList) {
          var _sCls = isHealAct ? 'dd-support-heal-pop' : 'dd-support-buff-pop';
          attackerEl.classList.remove('dd-support-heal-pop', 'dd-support-buff-pop');
          void attackerEl.offsetWidth;
          attackerEl.classList.add(_sCls);
          setTimeout(function () { try { if (attackerEl && attackerEl.classList) attackerEl.classList.remove(_sCls); } catch (_) {} }, Math.max(220, Math.round(520 / getAnimSpeed())));
        }
        if (_hidAct && global.DDHeroMotionVfxOverhaul && typeof global.DDHeroMotionVfxOverhaul.triggerHeroAttackMotion === 'function') {
          global.DDHeroMotionVfxOverhaul.triggerHeroAttackMotion(attackerEl, _hidAct);
        }
      } else if (!isHero) {
        if (attackerEl && attackerEl.classList) { attackerEl.classList.remove('dd-monster-atk-pose'); void attackerEl.offsetWidth; attackerEl.classList.add('dd-monster-atk-pose'); }
        // P0-2: Only bespoke Boss key-poses may overlay; regular mobs keep original chibi art (never generic skeleton silhouette)
        var mobPose = (isBoss && rig && rig.poseAsset && String(rig.poseAsset).indexOf('pose_boss_') !== -1) ? rig.poseAsset : null;
        if (mobPose) spawnKeyPoseOverlay(attackerEl, mobPose);
      }

      var tgtForGeo = targetEl || (hasDoc && document.querySelector('#stageFloor .dd-unit.clash-target'));
      var floorElGeo = hasDoc && document.getElementById('stageFloor');
      var fRect = (floorElGeo && floorElGeo.getBoundingClientRect) ? floorElGeo.getBoundingClientRect() : null;
      var swGeo = (fRect && fRect.width >= 280) ? fRect.width : (hasWindow && window.innerWidth ? window.innerWidth : 1280);
      var aRect = (attackerEl && attackerEl.getBoundingClientRect) ? attackerEl.getBoundingClientRect() : null;
      var tRect = (tgtForGeo && tgtForGeo.getBoundingClientRect) ? tgtForGeo.getBoundingClientRect() : null;
      var geo = computeCenterStageClashOffsets(
        { side: isHero ? 'hero' : 'enemy', rank: _readUnitRank(attackerEl, 1), rectX: (aRect && fRect && aRect.width > 0) ? (aRect.left + aRect.width * 0.5 - fRect.left) : undefined, width: aRect ? aRect.width : undefined },
        { side: (tgtForGeo && tgtForGeo.classList && tgtForGeo.classList.contains('hero-unit')) ? 'hero' : 'enemy', rank: _readUnitRank(tgtForGeo, 1), rectX: (tRect && fRect && tRect.width > 0) ? (tRect.left + tRect.width * 0.5 - fRect.left) : undefined, width: tRect ? tRect.width : undefined },
        swGeo
      );
      if (attackerEl && attackerEl.style && attackerEl.style.setProperty) {
        attackerEl.style.setProperty('--dd-clash-tx', geo.attackerTx + 'px');
        attackerEl.style.setProperty('--dd-clash-tx-peak', geo.attackerPeakTx + 'px');
      }
      var allClashTargets = hasDoc && document.querySelectorAll ? document.querySelectorAll('#stageFloor .dd-unit.clash-target') : [];
      var targetList = [];
      if (tgtForGeo) targetList.push(tgtForGeo);
      for (var ti = 0; ti < allClashTargets.length; ti++) {
        if (allClashTargets[ti] && targetList.indexOf(allClashTargets[ti]) === -1) targetList.push(allClashTargets[ti]);
      }
      for (var tj = 0; tj < targetList.length; tj++) {
        var curTgt = targetList[tj];
        if (!curTgt || !curTgt.style || !curTgt.style.setProperty) continue;
        var curGeo = geo;
        if (curTgt !== tgtForGeo) {
          var ctRect = curTgt.getBoundingClientRect ? curTgt.getBoundingClientRect() : null;
          curGeo = computeCenterStageClashOffsets(
            { side: isHero ? 'hero' : 'enemy', rank: _readUnitRank(attackerEl, 1), rectX: (aRect && fRect && aRect.width > 0) ? (aRect.left + aRect.width * 0.5 - fRect.left) : undefined, width: aRect ? aRect.width : undefined },
            { side: (curTgt.classList && curTgt.classList.contains('hero-unit')) ? 'hero' : 'enemy', rank: _readUnitRank(curTgt, 1), rectX: (ctRect && fRect && ctRect.width > 0) ? (ctRect.left + ctRect.width * 0.5 - fRect.left) : undefined, width: ctRect ? ctRect.width : undefined },
            swGeo
          );
        }
        curTgt.style.setProperty('--dd-clash-tgt-tx', curGeo.targetTx + 'px');
        curTgt.style.setProperty('--dd-clash-tgt-recoil', curGeo.targetRecoilTx + 'px');
      }
      spawnComicImpactBurst(resolveImpactBurstAsset(attackerEl, rig, isBoss, targetEl), null, targetEl || (targets && targets[0]) || null);
    }

    var tgt = targetEl || (hasDoc && document.querySelector('#stageFloor .dd-unit.clash-target'));
    var isFriendlySupport = !!(attackerEl && tgt && attackerEl.classList && tgt.classList &&
      attackerEl.classList.contains('hero-unit') && tgt.classList.contains('hero-unit'));
    if (tgt && tgt.classList && !isFriendlySupport) {
      var trig = annotateUnitRig(tgt);
      if (tgt.classList.contains('hero-unit')) {
        if (trig && trig.keyPoses && trig.keyPoses.hurt) {
          spawnKeyPoseOverlay(tgt, trig.keyPoses.hurt);
        }
      } else {
        // M3_R47 Card 2: Never replace real monster art with generic silhouette; use original-art white flash + recoil
        try {
          tgt.classList.remove('dd-hit-flash');
          void tgt.offsetWidth;
          tgt.classList.add('dd-hit-flash');
          setTimeout(function () { try { tgt.classList.remove('dd-hit-flash'); } catch (_) {} }, 220);
        } catch (_) {}
      }
    }
  }

  function triggerHeroHurtPose(unitEl, durMs) {
    if (!hasDoc || !unitEl || !unitEl.classList || !unitEl.classList.contains('hero-unit')) return false;
    if (unitEl.classList.contains('dead') || unitEl.classList.contains('corpse')) return false;
    var hid = resolveVerifiedHeroId(unitEl);
    var hurtAsset = _own(VERIFIED_HURT_POSES, hid);
    if (!hurtAsset) return false;
    if (unitEl.classList) {
      unitEl.classList.remove('dd-hero-hurt-snap');
      void unitEl.offsetWidth;
      unitEl.classList.add('dd-hero-hurt-snap');
      setTimeout(function () { try { if (unitEl && unitEl.classList) unitEl.classList.remove('dd-hero-hurt-snap'); } catch (_) {} }, Math.max(180, Math.round((durMs || 380) / getAnimSpeed())));
    }
    if (unitEl._ddHurtPoseTimer) { clearTimeout(unitEl._ddHurtPoseTimer); unitEl._ddHurtPoseTimer = null; }
    var ov = spawnKeyPoseOverlay(unitEl, hurtAsset);
    if (!ov) return false;
    var ms = Math.max(180, Math.round((durMs || 380) / getAnimSpeed()));
    unitEl._ddHurtPoseTimer = setTimeout(function () {
      unitEl._ddHurtPoseTimer = null;
      try {
        if (ov && ov.parentNode) ov.remove();
        var wrap = (unitEl.querySelector && unitEl.querySelector('.unit-sprite-wrap')) || unitEl;
        var activeOv = wrap && wrap.querySelector ? wrap.querySelector('.dd-rig-keypose-overlay') : null;
        if (!activeOv) restoreUnitBaseOpacity(unitEl);
      } catch (_) {}
    }, ms);
    return true;
  }

  function triggerHeroDodgePose(unitEl) {
    if (!hasDoc || !unitEl || !unitEl.classList) return null;
    unitEl.classList.remove('dd-dodge-evade-pose');
    void unitEl.offsetWidth;
    unitEl.classList.add('dd-dodge-evade-pose');
    setTimeout(function () { try { if (unitEl && unitEl.classList) unitEl.classList.remove('dd-dodge-evade-pose'); } catch (_) {} }, Math.max(200, Math.round(460 / getAnimSpeed())));
    return unitEl;
  }

  function triggerDeathsDoorKneel(unitEl) {
    if (!hasDoc || !unitEl || !unitEl.classList) return null;
    unitEl.classList.remove('dd-deaths-door-kneel');
    void unitEl.offsetWidth;
    unitEl.classList.add('dd-deaths-door-kneel');
    setTimeout(function () { try { if (unitEl && unitEl.classList) unitEl.classList.remove('dd-deaths-door-kneel'); } catch (_) {} }, Math.max(300, Math.round(900 / getAnimSpeed())));
    return unitEl;
  }

  function triggerHeroSupportPose(unitEl, isBuff) {
    if (!hasDoc || !unitEl || !unitEl.classList) return null;
    var _supCls = isBuff ? 'dd-support-buff-pop' : 'dd-support-heal-pop';
    unitEl.classList.remove('dd-support-heal-pop', 'dd-support-buff-pop');
    void unitEl.offsetWidth;
    unitEl.classList.add(_supCls);
    setTimeout(function () { try { if (unitEl && unitEl.classList) unitEl.classList.remove(_supCls); } catch (_) {} }, Math.max(220, Math.round(520 / getAnimSpeed())));
    var hid = resolveVerifiedHeroId(unitEl);
    var _supCharge = _own(VERIFIED_CHARGE_POSES, hid);
    if (_supCharge) return spawnKeyPoseOverlay(unitEl, _supCharge);
    return unitEl;
  }

  function triggerMobTelegraphCharge(unitEl) {
    if (!hasDoc || !unitEl || !unitEl.classList) return null;
    unitEl.classList.remove('dd-mob-telegraph-pulse');
    void unitEl.offsetWidth;
    unitEl.classList.add('dd-mob-telegraph-pulse');
    setTimeout(function () { try { if (unitEl && unitEl.classList) unitEl.classList.remove('dd-mob-telegraph-pulse'); } catch (_) {} }, Math.max(240, Math.round(620 / getAnimSpeed())));
    return unitEl;
  }

  function clearClashSpotlight(forceFull) {
    if (_spotlightWatchdog) { clearTimeout(_spotlightWatchdog); _spotlightWatchdog = null; }
    if (_resolveCrownTimer) { clearTimeout(_resolveCrownTimer); _resolveCrownTimer = null; }
    if (_resolvePopTimer) { clearTimeout(_resolvePopTimer); _resolvePopTimer = null; }
    if (forceFull && _activeKeyPoseCleanups.length) {
      while (_activeKeyPoseCleanups.length) {
        var _kc = _activeKeyPoseCleanups.pop();
        try { if (_kc && _kc.timer) clearTimeout(_kc.timer); } catch (_) {}
        try { if (_kc && typeof _kc.cleanup === 'function') _kc.cleanup(); } catch (_) {}
      }
    }
    if (!hasDoc) return;
    var cam = document.getElementById('stageCamera');
    var bd = document.getElementById('ddRigSpotlightBackdrop');
    var floor = document.getElementById('stageFloor');
    if (bd) bd.classList.remove('active');
    if (cam && cam.classList) {
      cam.classList.remove('dd-rig-clash', 'clash-heavy', 'clash-from-hero', 'clash-from-enemy', 'dd-rig-resolve-zoom');
    }
    if (floor && floor.classList) {
      floor.classList.remove('dd-clash-active');
      if (floor.querySelectorAll) {
        var units = floor.querySelectorAll('.dd-unit');
        for (var i = 0; i < units.length; i++) {
          if (units[i] && units[i].classList) units[i].classList.remove('clash-attacker', 'clash-target', 'dd-monster-atk-pose', 'dd-monster-hurt-pose', 'dd-dodge-evade-pose', 'dd-block-brace-pose', 'dd-crit-hold');
          if (units[i] && units[i].style && units[i].style.removeProperty) {
            units[i].style.removeProperty('--dd-clash-tx');
            units[i].style.removeProperty('--dd-clash-tx-peak');
            units[i].style.removeProperty('--dd-clash-tgt-tx');
            units[i].style.removeProperty('--dd-clash-tgt-recoil');
          }
          var wrapEl = (units[i].querySelector && units[i].querySelector('.unit-sprite-wrap')) || units[i];
          if (units[i] && units[i]._ddHurtPoseTimer) { clearTimeout(units[i]._ddHurtPoseTimer); units[i]._ddHurtPoseTimer = null; }
          if (wrapEl && wrapEl._ddRigPoseTimer) { clearTimeout(wrapEl._ddRigPoseTimer); wrapEl._ddRigPoseTimer = null; }
          var ovs = units[i].querySelectorAll ? units[i].querySelectorAll('.dd-rig-keypose-overlay, .dd-rig-resolve-crown') : [];
          for (var j = 0; j < ovs.length; j++) { if (ovs[j] && ovs[j].remove) ovs[j].remove(); }
          if (wrapEl && wrapEl !== units[i]) restoreUnitBaseOpacity(wrapEl);
          restoreUnitBaseOpacity(units[i]);
        }
      }
    }
  }

  // 预热 key-pose / 受击帧资源：让首次 spawnKeyPoseOverlay 命中内存缓存，同步压暗底图，杜绝双影闪帧
  function preloadKeyPoseAssets() {
    if (!hasDoc || typeof Image === 'undefined') return;
    var base = '../assets/dd_heroes/rig_parts/';
    var files = [
      'pose_caster_robe_cast.webp', 'pose_ds_whale_cast.webp', 'pose_glm_fox_cast.webp', 'pose_minimax_conch_cast.webp',
      'pose_agile_striker_attack.webp', 'pose_gpt_dragon_attack.webp', 'pose_melee_knight_attack.webp',
      'pose_gpt_dragon_hurt.webp', 'pose_mistral_baguette_hurt.webp', 'pose_minimax_conch_hurt.webp',
      'pose_claude_flame_hurt.webp', 'pose_gemini_cat_hurt.webp', 'pose_ds_whale_hurt.webp',
      'pose_glm_fox_hurt.webp', 'pose_qwen_summon_hurt.webp', 'pose_grok_vamp_hurt.webp',
      'pose_llama_alpaca_hurt.webp', 'pose_kimi_moon_hurt.webp', 'pose_mimo_jester_hurt.webp',
      'pose_longcat_hunter_hurt.webp', 'pose_sd_seed_hurt.webp', 'pose_wenxin_antique_hurt.webp'
    ];
    for (var i = 0; i < files.length; i++) {
      try {
        var im = new Image();
        im.decoding = 'async';
        im.src = base + files[i];
        if (typeof im.decode === 'function') { try { im.decode().catch(function () {}); } catch (_) {} }
      } catch (_) {}
    }
  }

  function init() {
    if (!hasDoc || document.__DD_RIG_ENGINE_INIT__) return;
    document.__DD_RIG_ENGINE_INIT__ = true;
    try { preloadKeyPoseAssets(); } catch (_) {}
    try {
      injectStyles();
      ensureBackdrop();

      // Explicit DDEvents subscription (zero MutationObserver)
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('combat:clash:start', function (ev) {
          activateClashSpotlight(ev && ev.attackerEl, ev && ev.targetEl);
        });
        global.DDEvents.on('combat:clash:end', function () { clearClashSpotlight(true); });
        global.DDEvents.on('combat:resolve', function (ev) {
          if (ev && ev.el) triggerResolveSpotlight(ev.el, !!ev.isVirtue);
        });
        global.DDEvents.on('combat:dodge', function (ev) {
          if (ev && ev.el && ev.el.classList) {
            ev.el.classList.remove('dd-dodge-evade-pose');
            void ev.el.offsetWidth;
            ev.el.classList.add('dd-dodge-evade-pose');
            setTimeout(function () { if (ev.el && ev.el.classList) ev.el.classList.remove('dd-dodge-evade-pose'); }, 460);
            if (ev.el.classList.contains('hero-unit')) triggerHeroDodgePose(ev.el);
          }
        });
        global.DDEvents.on('combat:block', function (ev) {
          if (ev && ev.el && ev.el.classList) {
            ev.el.classList.remove('dd-block-brace-pose');
            void ev.el.offsetWidth;
            ev.el.classList.add('dd-block-brace-pose');
            setTimeout(function () { if (ev.el && ev.el.classList) ev.el.classList.remove('dd-block-brace-pose'); }, 420);
          }
        });
        global.DDEvents.on('combat:deaths_door', function (ev) {
          if (ev && ev.el && ev.el.classList && ev.el.classList.contains('hero-unit')) triggerDeathsDoorKneel(ev.el);
        });
        global.DDEvents.on('combat:support', function (ev) {
          if (ev && ev.el) triggerHeroSupportPose(ev.el, !!(ev && ev.isBuff));
        });
        global.DDEvents.on('combat:boss_telegraph', function (ev) {
          if (ev && ev.el) triggerBossTelegraphSnap(ev.el, !!ev.unleashed);
        });
        global.DDEvents.on('combat:boss_phase2', function (ev) {
          if (ev && ev.el) { triggerMobTelegraphCharge(ev.el); triggerBossTelegraphSnap(ev.el, true); }
        });
        global.DDEvents.on('stage:rendered', function () { syncWalkOverlays(document.getElementById('heroFormation')); });
        global.DDEvents.on('combat:walk', function () { syncWalkOverlays(document.getElementById('heroFormation')); });
        global.DDEvents.on('combat:hit', function (ev) {
          if (ev && ev.isCrit) {
            var _bdCrit = document.getElementById('ddRigSpotlightBackdrop');
            if (_bdCrit && _bdCrit.classList) _bdCrit.classList.add('is-crit');
            if (ev.el && ev.el.classList) ev.el.classList.add('dd-crit-hold');
          }
          if (ev && ev.el && ev.el.classList && ev.el.classList.contains('hero-unit')) {
            triggerHeroHurtPose(ev.el, ev.isCrit ? 480 : 380);
          } else if (ev && ev.el && ev.el.classList) {
            ev.el.classList.remove('dd-monster-hurt-pose');
            void ev.el.offsetWidth;
            ev.el.classList.add('dd-monster-hurt-pose');
            setTimeout(function () { if (ev.el && ev.el.classList) ev.el.classList.remove('dd-monster-hurt-pose'); }, ev.isCrit ? 480 : 390);
            if (ev.unit && ev.unit.id) {
              var _mHurt = resolveMonsterHurtAsset(ev.unit.id, ev.regionId);
              if (_mHurt) ev.el.dataset.hurtAsset = _mHurt;
            }
          }
          if (ev && ev.unit && ev.unit.id) {
            var _gspec = resolveGroundedPoseAnimationSpec(ev.unit.id, ev.isCrit ? 'crit' : 'hurt', { baseSpec: resolvePoseAnimationSpec(ev.isCrit ? 'crit' : 'hurt') });
            if (ev.el && _gspec && _gspec.poseKey) ev.el.dataset.lastPoseSpec = _gspec.poseKey;
          }
        });
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          clearClashSpotlight(true);
        } else if (!_spotlightWatchdog) {
          var _bdCheck = document.getElementById('ddRigSpotlightBackdrop');
          if (_bdCheck && _bdCheck.classList && _bdCheck.classList.contains('active')) clearClashSpotlight(true);
        }
      });
      if (hasWindow && typeof window.addEventListener === 'function') {
        var _onRigTeardown = function () {
          if (_resolvePopTimer) { clearTimeout(_resolvePopTimer); _resolvePopTimer = null; }
          if (_resolveCrownTimer) { clearTimeout(_resolveCrownTimer); _resolveCrownTimer = null; }
          try { if (hasDoc && document.querySelectorAll) { document.querySelectorAll(".dd-rig-resolve-crown").forEach(function (n) { if (n && n.remove) n.remove(); }); } } catch (_) {}
          clearClashSpotlight(true);
        };
        window.addEventListener('beforeunload', _onRigTeardown);
        window.addEventListener('pagehide', _onRigTeardown);
      }
    } catch (_) {}
  }

  function resolvePoseAnimationSpec(poseKey, opts) {
    var k = String(poseKey || 'idle').toLowerCase();
    var reduced = !!(opts && opts.reducedMotion);
    var SPECS = {
      idle:   { pose: 'idle', durationMs: 0, bouncePx: 0, groundedY: 0 },
      walk:   { pose: 'walk', durationMs: reduced ? 0 : 420, bouncePx: 0, groundedY: 0 },
      attack: { pose: 'attack', durationMs: reduced ? 120 : 360, bouncePx: 0, groundedY: 0 },
      skill:  { pose: 'skill', durationMs: reduced ? 140 : 420, bouncePx: 0, groundedY: 0 },
      hurt:   { pose: 'hurt', durationMs: reduced ? 120 : 380, bouncePx: 0, groundedY: 0 },
      guard:  { pose: 'guard', durationMs: reduced ? 100 : 320, bouncePx: 0, groundedY: 0 },
      dodge:  { pose: 'dodge', durationMs: reduced ? 100 : 280, bouncePx: 0, groundedY: 0 }
    };
    return Object.prototype.hasOwnProperty.call(SPECS, k) ? SPECS[k] : SPECS.idle;
  }

  function auditRigPartCoverage() {
    var walkCount = Object.keys(VERIFIED_WALK_POSES || {}).length;
    var hurtCount = Object.keys(VERIFIED_HURT_POSES || {}).length;
    var chibiCount = Object.keys(VERIFIED_CHIBI_POSES || {}).length;
    var heroMapCount = Object.keys(HERO_RIG_MAP || {}).length;
    return {
      ok: walkCount >= 12 && hurtCount >= 12 && chibiCount >= 12 && heroMapCount >= 12,
      walkCount: walkCount,
      hurtCount: hurtCount,
      chibiCount: chibiCount,
      heroMapCount: heroMapCount
    };
  }


  var GROUNDED_POSE_KINDS = { idle: 0, walk: 280, hurt: 260, guard: 340, charge: 380 };
  function resolveGroundedPoseAnimationSpec(heroId, poseKind, opts) {
    var hid = (typeof heroId === 'string' && heroId && heroId !== '__proto__' && heroId !== 'constructor') ? heroId : 'gpt_dragon';
    var kind = (typeof poseKind === 'string' && Object.prototype.hasOwnProperty.call(GROUNDED_POSE_KINDS, poseKind)) ? poseKind : 'idle';
    var reduced = !!(opts && opts.reducedMotion);
    var baseDur = GROUNDED_POSE_KINDS[kind];
    return {
      heroId: hid,
      poseKind: kind,
      groundedY: 0,
      durationMs: reduced ? Math.min(120, baseDur) : baseDur,
      assetHint: kind === 'idle' ? null : ('../assets/dd_heroes/4k/' + hid + '.webp'),
      reducedMotion: reduced
    };
  }

  var api = {
    RIG_ASSETS: RIG_ASSETS,
    VERIFIED_CHIBI_POSES: VERIFIED_CHIBI_POSES,
    VERIFIED_WALK_POSES: VERIFIED_WALK_POSES,
    VERIFIED_HURT_POSES: VERIFIED_HURT_POSES,
    VERIFIED_CHARGE_POSES: VERIFIED_CHARGE_POSES,
    triggerHeroHurtPose: triggerHeroHurtPose,
    syncWalkOverlays: syncWalkOverlays,
    HERO_ARCHETYPES: HERO_ARCHETYPES,
    HERO_RIG_MAP: HERO_RIG_MAP,
    HERO_MOTION_PROFILES: HERO_MOTION_PROFILES,
    HERO_MOTION_NUANCES: HERO_MOTION_NUANCES,
    MONSTER_ARCHETYPES: MONSTER_ARCHETYPES,
    REGION_BOSS_PROFILES: REGION_BOSS_PROFILES,
    resolveHeroRig: resolveHeroRig,
    resolveMonsterRig: resolveMonsterRig,
    resolveMonsterHurtAsset: resolveMonsterHurtAsset,
    annotateUnitRig: annotateUnitRig,
    activateClashSpotlight: activateClashSpotlight,
    computeCenterStageClashOffsets: computeCenterStageClashOffsets,
    clearClashSpotlight: clearClashSpotlight,
    resolveImpactBurstAsset: resolveImpactBurstAsset,
    spawnComicImpactBurst: spawnComicImpactBurst,
    spawnKeyPoseOverlay: spawnKeyPoseOverlay,
    triggerResolveSpotlight: triggerResolveSpotlight,
    triggerHeroDodgePose: triggerHeroDodgePose,
    triggerDeathsDoorKneel: triggerDeathsDoorKneel,
    triggerHeroSupportPose: triggerHeroSupportPose,
    triggerMobTelegraphCharge: triggerMobTelegraphCharge,
    triggerBossTelegraphSnap: triggerBossTelegraphSnap,
    resolvePoseAnimationSpec: resolvePoseAnimationSpec,
    auditRigPartCoverage: auditRigPartCoverage,
    resolveGroundedPoseAnimationSpec: resolveGroundedPoseAnimationSpec
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDRigEngine = api;

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_onboarding_and_longpress.js === */
/* Overload Chibi-Dungeon — M5_R37
 * 1) New-save first-screen progressive disclosure (64 -> <=12 visible buttons)
 * 2) 1-Click 3-Second Quick First Encounter (#btnQuickFirstBattle)
 * 3) Unified Mobile 350ms Long-Press Detail Drawer (Skills / Sets & Gear / Boss & Units)
 */
(function (global) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DD_M5_R37_LOADED__) return;
  window.__DD_M5_R37_LOADED__ = true;

  var EXPAND_KEY = 'dd_m5r37_hamlet_expanded';
  var LONG_PRESS_MS = 350;
  var MOVE_CANCEL_PX = 10;

  var ELEM_ZH = {
    burn: '灼烧', fire: '灼烧', freeze: '冻结', ice: '冻结',
    shock: '感电', thunder: '感电', poison: '剧毒', blight: '剧毒',
    bleed: '流血', sunder: '破甲', curse: '衰变', void: '虚空'
  };

  function isEn() {
    try {
      var api = window.__DD_M5_R37_API__;
      if (api && typeof api.getGameState === 'function') {
        var g = api.getGameState();
        if (g && (g.lang === 'en' || g.lang === 'zh')) return g.lang === 'en';
      }
      if (window.G && typeof window.G.lang === 'string' && window.G.lang) return /^en/i.test(window.G.lang);
      if (typeof window.__DD_LANG__ === 'string' && window.__DD_LANG__) return /^en/i.test(window.__DD_LANG__);
      if (document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      var btn = document.getElementById('btnLangHamlet');
      if (btn && /(中文|中\s*$)/.test((btn.textContent || '').trim())) return true;
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (document.getElementById('ddM5R37Style')) return;
    var css = [
      '/* M5_R37 Progressive Disclosure & Quick-Start Card */',
      '#ddQuickStartCard {',
      '  display: none;',
      '  margin: 8px 0 12px;',
      '  padding: 14px 16px;',
      '  border-radius: 14px;',
      '  background: linear-gradient(145deg, #1b1330 0%, #120d22 100%);',
      '  border: 1.5px solid rgba(251, 191, 36, 0.55);',
      '  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.48);',
      '  color: #f4efff;',
      '}',
      'body.dd-m5r37-onboarding #ddQuickStartCard {',
      '  display: block;',
      '}',
      'body.dd-m5r37-onboarding #secStagecoach > .section-bar,',
      'body.dd-m5r37-onboarding #hamletFacilitiesBar,',
      'body.dd-m5r37-onboarding #stagecoachGrid,',
      'body.dd-m5r37-onboarding #ddPartyPresetBar,',
      'body.dd-m5r37-onboarding #rosterGrid,',
      'body.dd-m5r37-onboarding #campHeroPathsSection,',
      'body.dd-m5r37-onboarding #graveyardSection,',
      'body.dd-m5r37-onboarding #partyDock .dock-mini-btn,',
      'body.dd-m5r37-onboarding:has(#secStagecoach:not(.hidden)) #btnQuickLaunch {',
      '  display: none !important;',
      '}',
      '@media (min-width: 1024px) and (max-height: 700px) {',
      '  body.dd-m5r37-onboarding #ddQuickStartCard {',
      '    padding: 12px 18px;',
      '    margin: 6px 0 8px;',
      '    min-height: 0;',
      '    gap: 8px;',
      '  }',
      '  body.dd-m5r37-onboarding .dd-qs-title { font-size: 16px; }',
      '  body.dd-m5r37-onboarding .dd-qs-sub { font-size: 12px; }',
      '  body.dd-m5r37-onboarding .dd-qs-actions { margin-top: 4px; }',
      '}',
      '@media (min-width: 1024px) and (min-height: 701px) {',
      '  body.dd-m5r37-onboarding #ddQuickStartCard {',
      '    padding: 26px 28px;',
      '    margin: 14px 0 18px;',
      '    min-height: 430px;',
      '    display: flex;',
      '    flex-direction: column;',
      '    justify-content: space-between;',
      '    gap: 18px;',
      '    background: linear-gradient(155deg, #251d2a 0%, #19131e 60%, #140f18 100%);',
      '    border: 1.5px solid #9e7b47;',
      '    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(244, 185, 66, 0.18);',
      '  }',
      '  body.dd-m5r37-onboarding .dd-qs-title {',
      '    font-size: 21px;',
      '    letter-spacing: 0.6px;',
      '  }',
      '  body.dd-m5r37-onboarding .dd-qs-sub {',
      '    font-size: 13.5px;',
      '    line-height: 1.5;',
      '    margin-top: 6px;',
      '  }',
      '  body.dd-m5r37-onboarding .dd-qs-squad {',
      '    gap: 14px;',
      '    margin: 6px 0;',
      '  }',
      '  body.dd-m5r37-onboarding .dd-qs-hero {',
      '    padding: 14px 14px;',
      '    background: linear-gradient(180deg, rgba(46, 37, 54, 0.85) 0%, rgba(28, 22, 34, 0.92) 100%);',
      '    border: 1px solid rgba(196, 160, 102, 0.38);',
      '  }',
      '  body.dd-m5r37-onboarding .dd-qs-hero img {',
      '    width: 68px;',
      '    height: 68px;',
      '  }',
      '  body.dd-m5r37-onboarding .dd-qs-hero-name {',
      '    font-size: 14.5px;',
      '  }',
      '  body.dd-m5r37-onboarding .dd-qs-hero-role {',
      '    font-size: 12px;',
      '    margin-top: 3px;',
      '    color: #d6c3a5;',
      '  }',
      '  .dd-qs-brief-grid {',
      '    display: grid;',
      '    grid-template-columns: repeat(3, minmax(0, 1fr));',
      '    gap: 12px;',
      '  }',
      '  .dd-qs-brief-card {',
      '    padding: 12px 14px;',
      '    border-radius: 10px;',
      '    background: rgba(20, 15, 25, 0.72);',
      '    border: 1px solid rgba(158, 123, 71, 0.34);',
      '  }',
      '  .dd-qs-brief-k {',
      '    font-size: 12px;',
      '    font-weight: 800;',
      '    color: #f4b942;',
      '    margin-bottom: 4px;',
      '  }',
      '  .dd-qs-brief-v {',
      '    font-size: 12px;',
      '    line-height: 1.48;',
      '    color: #d8cebf;',
      '  }',
      '}',
      '@media (max-width: 1023px) {',
      '  .dd-qs-brief-grid { display: none; }',
      '}',
      '.dd-qs-head {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  margin-bottom: 10px;',
      '}',
      '.dd-qs-title {',
      '  font-size: 16px;',
      '  font-weight: 900;',
      '  color: #fde68a;',
      '  letter-spacing: 0.3px;',
      '}',
      '.dd-qs-sub {',
      '  font-size: 12px;',
      '  color: #cfc4ea;',
      '  margin-top: 2px;',
      '}',
      '.dd-qs-squad {',
      '  display: grid;',
      '  grid-template-columns: repeat(4, minmax(0, 1fr));',
      '  gap: 8px;',
      '  margin: 10px 0 12px;',
      '}',
      '.dd-qs-hero {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  padding: 8px 10px;',
      '  border-radius: 10px;',
      '  background: rgba(255, 255, 255, 0.05);',
      '  border: 1px solid rgba(167, 139, 250, 0.28);',
      '  min-width: 0;',
      '}',
      '.dd-qs-hero img {',
      '  width: 38px;',
      '  height: 38px;',
      '  object-fit: contain;',
      '  flex-shrink: 0;',
      '}',
      '.dd-qs-hero-info {',
      '  min-width: 0;',
      '}',
      '.dd-qs-hero-name {',
      '  font-size: 12px;',
      '  font-weight: 800;',
      '  color: #f8f5ff;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.dd-qs-hero-role {',
      '  font-size: 10.5px;',
      '  color: #a5b4fc;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.dd-qs-actions {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  gap: 10px;',
      '  align-items: center;',
      '}',
      '#btnQuickFirstBattle {',
      '  min-height: 46px;',
      '  padding: 10px 20px;',
      '  font-size: 14px;',
      '  font-weight: 900;',
      '  border-radius: 12px;',
      '  background: linear-gradient(135deg, #f97316 0%, #ef4444 100%);',
      '  color: #ffffff;',
      '  border: 1.5px solid rgba(254, 240, 138, 0.72);',
      '  box-shadow: 0 6px 18px rgba(239, 68, 68, 0.36);',
      '  cursor: pointer;',
      '  flex: 1 1 220px;',
      '}',
      '#btnExpandHamlet {',
      '  min-height: 46px;',
      '  padding: 10px 16px;',
      '  font-size: 13px;',
      '  font-weight: 800;',
      '  border-radius: 12px;',
      '  background: rgba(255, 255, 255, 0.08);',
      '  color: #e9d5ff;',
      '  border: 1px solid rgba(196, 181, 253, 0.42);',
      '  cursor: pointer;',
      '  flex: 0 1 auto;',
      '}',
      '@media (max-width: 640px) {',
      '  .dd-qs-squad {',
      '    grid-template-columns: repeat(2, minmax(0, 1fr));',
      '    gap: 6px;',
      '  }',
      '  #ddQuickStartCard {',
      '    padding: 12px;',
      '  }',
      '  #btnQuickFirstBattle, #btnExpandHamlet {',
      '    width: 100%;',
      '    flex: 1 1 100%;',
      '  }',
      '}',
      '@media (max-height: 430px) {',
      '  #ddQuickStartCard {',
      '    padding: 8px 12px;',
      '    margin: 4px 0 6px;',
      '  }',
      '  .dd-qs-squad {',
      '    margin: 6px 0 8px;',
      '  }',
      '  .dd-qs-hero {',
      '    padding: 4px 6px;',
      '  }',
      '  .dd-qs-hero img {',
      '    width: 26px;',
      '    height: 26px;',
      '  }',
      '}',
      '/* M5_R37 Unified 350ms Long-Press Bottom Detail Drawer */',
      '#ddLongPressBackdrop {',
      '  position: fixed;',
      '  inset: 0;',
      '  z-index: 10890;',
      '  background: rgba(6, 4, 14, 0.62);',
      '  display: none;',
      '}',
      '#ddLongPressBackdrop.open {',
      '  display: block;',
      '}',
      '#ddLongPressDrawer {',
      '  position: fixed;',
      '  left: 50%;',
      '  bottom: 0;',
      '  transform: translate(-50%, 105%);',
      '  width: min(560px, 100vw);',
      '  max-height: 72dvh;',
      '  overflow-y: auto;',
      '  z-index: 10900;',
      '  background: #140f24;',
      '  border-top: 2px solid rgba(251, 191, 36, 0.72);',
      '  border-left: 1px solid rgba(167, 139, 250, 0.32);',
      '  border-right: 1px solid rgba(167, 139, 250, 0.32);',
      '  border-radius: 18px 18px 0 0;',
      '  padding: 14px 16px calc(18px + env(safe-area-inset-bottom, 0px));',
      '  color: #f5f0ff;',
      '  box-shadow: 0 -14px 36px rgba(0, 0, 0, 0.78);',
      '  transition: transform 0.18s ease-out;',
      '  box-sizing: border-box;',
      '}',
      '#ddLongPressDrawer.open {',
      '  transform: translate(-50%, 0);',
      '}',
      '.dd-lpd-head {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px;',
      '  margin-bottom: 10px;',
      '}',
      '.dd-lpd-kind {',
      '  display: inline-block;',
      '  padding: 2px 8px;',
      '  border-radius: 999px;',
      '  font-size: 11px;',
      '  font-weight: 800;',
      '  background: rgba(251, 191, 36, 0.18);',
      '  border: 1px solid rgba(251, 191, 36, 0.52);',
      '  color: #fde68a;',
      '  margin-bottom: 4px;',
      '}',
      '.dd-lpd-title {',
      '  font-size: 16px;',
      '  font-weight: 900;',
      '  color: #ffffff;',
      '}',
      '#btnCloseLongPressDrawer {',
      '  min-width: 44px;',
      '  min-height: 44px;',
      '  border-radius: 10px;',
      '  background: rgba(255, 255, 255, 0.08);',
      '  border: 1px solid rgba(255, 255, 255, 0.22);',
      '  color: #f8f5ff;',
      '  font-size: 16px;',
      '  font-weight: 800;',
      '  cursor: pointer;',
      '  flex-shrink: 0;',
      '}',
      '.dd-lpd-chips {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  gap: 6px;',
      '  margin-bottom: 10px;',
      '}',
      '.dd-lpd-chip {',
      '  padding: 3px 9px;',
      '  border-radius: 999px;',
      '  font-size: 11.5px;',
      '  font-weight: 700;',
      '  background: rgba(139, 92, 246, 0.18);',
      '  border: 1px solid rgba(167, 139, 250, 0.42);',
      '  color: #e9d5ff;',
      '}',
      '.dd-lpd-body {',
      '  font-size: 13px;',
      '  line-height: 1.58;',
      '  color: #e2dcf7;',
      '  white-space: pre-line;',
      '}',
      '.dd-lpd-extra {',
      '  margin-top: 10px;',
      '  padding: 9px 11px;',
      '  border-radius: 10px;',
      '  background: rgba(251, 191, 36, 0.08);',
      '  border: 1px solid rgba(251, 191, 36, 0.34);',
      '  font-size: 12px;',
      '  line-height: 1.5;',
      '  color: #fef3c7;',
      '  white-space: pre-line;',
      '}',
      '.dd-lpd-hint {',
      '  margin-top: 10px;',
      '  font-size: 11px;',
      '  color: #a79bc4;',
      '}'
    ].join('\n');
    var style = document.createElement('style');
    style.id = 'ddM5R37Style';
    style.textContent = css;
    document.head.appendChild(style);
  }

  /* =========================================================================
   * PART 1: NEW-SAVE FIRST-SCREEN PROGRESSIVE DISCLOSURE + 1-CLICK 3S BATTLE
   * ========================================================================= */
  function isFreshOnboarding() {
    try {
      if (localStorage.getItem(EXPAND_KEY) === '1') return false;
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    try {
      var api = window.__DD_M5_R37_API__;
      var g = api && typeof api.getGameState === 'function' ? api.getGameState() : null;
      if (g) {
        if (g.exp) return false;
        if ((g.week || 1) > 1) return false;
        if (g.clearedRegions && Object.keys(g.clearedRegions).length > 0) return false;
        if (g.stats && ((g.stats.battlesWon || 0) > 0 || (g.stats.runsCompleted || 0) > 0)) return false;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return true;
  }

  function renderQuickStartCard() {
    var sec = document.getElementById('secStagecoach');
    if (!sec) return;
    var card = document.getElementById('ddQuickStartCard');
    var en = isEn();
    if (!card) {
      card = document.createElement('div');
      card.id = 'ddQuickStartCard';
      card.setAttribute('role', 'region');
      sec.insertBefore(card, sec.firstChild);
    }
    card.setAttribute('aria-label', en ? 'Quick start first battle' : '新手快速出征');
    var heroes = [];
    try {
      var api = window.__DD_M5_R37_API__;
      var g = api && typeof api.getGameState === 'function' ? api.getGameState() : null;
      if (g && Array.isArray(g.partyUids) && Array.isArray(g.roster)) {
        heroes = g.partyUids.map(function (uid) {
          return g.roster.find(function (h) { return h.uid === uid; });
        }).filter(Boolean);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }

    var squadHtml = heroes.slice(0, 4).map(function (h) {
      var def = (window.DD_HERO_BY_ID && window.DD_HERO_BY_ID[h.id]) || (window.DDHeroesDB && window.DDHeroesDB.DD_HERO_BY_ID && window.DDHeroesDB.DD_HERO_BY_ID[h.id]) || {};
      var name = en ? (h.en_name || def.en_name || h.zh_name || def.zh_name || 'Hero') : (h.zh_name || def.zh_name || '先锋英雄');
      var role = en ? (h.classEn || def.classEn || h.classZh || 'Vanguard') : (h.classZh || def.classZh || '先锋');
      var rawSprite = h.sprite || def.sprite || '';
      var imgSrc = '';
      if (rawSprite && typeof window.__DD_RESOLVE_ASSET__ === 'function') {
        imgSrc = window.__DD_RESOLVE_ASSET__(rawSprite);
      } else if (rawSprite) {
        imgSrc = rawSprite;
      }
      var imgTag = imgSrc ? '<img src="' + escHtml(imgSrc) + '" alt="' + escHtml(name) + '">' : '';
      return '<div class="dd-qs-hero">' + imgTag +
        '<div class="dd-qs-hero-info">' +
          '<div class="dd-qs-hero-name">' + escHtml(name) + '</div>' +
          '<div class="dd-qs-hero-role">' + escHtml(role) + '</div>' +
        '</div></div>';
    }).join('');

    card.innerHTML =
      '<div class="dd-qs-head">' +
        '<div>' +
          '<div class="dd-qs-title">' + (en ? '4-Hero Vanguard Ready · First Encounter' : '4 人先锋小队已就位 · 即刻出征') + '</div>' +
          '<div class="dd-qs-sub">' + (en ? 'Zero prep needed for your first delve. Long-press any skill, set, or Boss for 350ms in battle to inspect full mechanics.' : '首战已自动配齐 4 人小队与补给，战斗中长按任意技能 / 套装 / Boss 0.35 秒可随时查看中文机制详情。') + '</div>' +
        '</div>' +
      '</div>' +
      (squadHtml ? '<div class="dd-qs-squad">' + squadHtml + '</div>' : '') +
      '<div class="dd-qs-brief-grid">' +
        '<div class="dd-qs-brief-card"><div class="dd-qs-brief-k">' + (en ? 'Formation & Ranks' : '站位与阵型') + '</div><div class="dd-qs-brief-v">' + (en ? 'Frontline 1-2 absorbs strikes and disrupts Boss telegraphs; backline 3-4 channels heals and elemental bursts.' : '前排 1–2 号位承伤并打断首领蓄力，后排 3–4 号位负责远程压制、元素引爆与治疗。') + '</div></div>' +
        '<div class="dd-qs-brief-card"><div class="dd-qs-brief-k">' + (en ? 'Elemental Reactions' : '元素反应连携') + '</div><div class="dd-qs-brief-v">' + (en ? 'Prime Burn, Frost, Shock, or Blight to trigger 48 Dual & Triple reactions that shred armor and break elite shields.' : '叠挂灼烧、冻结、感电或剧毒可触发 48 种双/三元素反应，实现破盾、控场与爆发斩杀。') + '</div></div>' +
        '<div class="dd-qs-brief-card"><div class="dd-qs-brief-k">' + (en ? 'Torchlight & Sanity' : '火把与压力管理') + '</div><div class="dd-qs-brief-v">' + (en ? 'High torchlight grants scouting and accuracy; darkness boosts loot at the cost of rising stress and ambush risk.' : '高火把提升侦查与命中，低火把提高掉落但加剧压力累积，注意及时扎营与酒馆舒压。') + '</div></div>' +
      '</div>' +
      '<div class="dd-qs-actions">' +
        '<button type="button" id="btnQuickFirstBattle">' + (en ? 'Enter First Encounter' : '立刻出征') + '</button>' +
        '<button type="button" id="btnExpandHamlet">' + (en ? 'Expand Hamlet' : '展开主城') + '</button>' +
      '</div>';

    var btnGo = document.getElementById('btnQuickFirstBattle');
    if (btnGo) {
      btnGo.onclick = function () {
        triggerQuickFirstBattle();
      };
    }
    var btnExp = document.getElementById('btnExpandHamlet');
    if (btnExp) {
      btnExp.onclick = function () {
        expandHamlet(true);
      };
    }
  }

  function applyOnboardingState() {
    var active = isFreshOnboarding();
    if (active) {
      document.body.classList.add('dd-m5r37-onboarding');
      renderQuickStartCard();
    } else {
      document.body.classList.remove('dd-m5r37-onboarding');
    }
    return active;
  }

  function expandHamlet(persistFlag) {
    if (persistFlag !== false) {
      try { localStorage.setItem(EXPAND_KEY, '1'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    document.body.classList.remove('dd-m5r37-onboarding');
    return true;
  }

  function triggerQuickFirstBattle() {
    var api = window.__DD_M5_R37_API__;
    if (api && typeof api.launchQuickFirstBattle === 'function') {
      try { localStorage.setItem(EXPAND_KEY, '1'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      document.body.classList.remove('dd-m5r37-onboarding');
      return api.launchQuickFirstBattle();
    }
    var tabExp = document.getElementById('tabExpedition');
    if (tabExp) tabExp.click();
    var launch = document.querySelector('#regionMapGrid [data-launch]');
    if (launch) launch.click();
    return false;
  }

  function wireAutoExpandTriggers() {
    ['tabBlacksmith', 'tabPrepHub', 'tabCodex'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && !el.dataset.m5r37ExpandBound) {
        el.dataset.m5r37ExpandBound = '1';
        el.addEventListener('click', function () {
          expandHamlet(true);
        });
      }
    });
    var langBtn = document.getElementById('btnLangHamlet');
    if (langBtn && !langBtn.dataset.m5r37LangBound) {
      langBtn.dataset.m5r37LangBound = '1';
      langBtn.addEventListener('click', function () {
        setTimeout(function () {
          if (document.body.classList.contains('dd-m5r37-onboarding')) renderQuickStartCard();
        }, 60);
      });
    }
  }

  /* =========================================================================
   * PART 2: UNIFIED MOBILE 350ms LONG-PRESS DETAIL DRAWER
   * ========================================================================= */
  var _lpTimer = null;
  var _lpStartX = 0;
  var _lpStartY = 0;
  var _lpTarget = null;
  var _lpFired = false;
  var _suppressClickUntil = 0;

  var LONG_PRESS_SELECTOR = [
    '#hudSkillRow [data-sk]',
    '.dd-skill-btn[data-sk]',
    '#enemyFormation .dd-unit',
    '#heroFormation .dd-unit',
    '.dd-unit',
    '.pd-slot',
    '.bs-slot',
    '.gear-card',
    '.dd-mech-badge',
    '.dd-mech-boss',
    '#heroActiveSets',
    '.set-badge',
    '.st-vfx-badge'
  ].join(',');

  function ensureDrawerDom() {
    var bd = document.getElementById('ddLongPressBackdrop');
    var dr = document.getElementById('ddLongPressDrawer');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'ddLongPressBackdrop';
      bd.onclick = closeLongPressDrawer;
      document.body.appendChild(bd);
    }
    if (!dr) {
      dr = document.createElement('aside');
      dr.id = 'ddLongPressDrawer';
      dr.setAttribute('role', 'dialog');
      dr.setAttribute('aria-modal', 'true');
      dr.setAttribute('aria-label', '机制详情抽屉');
      document.body.appendChild(dr);
    }
    return { bd: bd, dr: dr };
  }

  function closeLongPressDrawer() {
    var bd = document.getElementById('ddLongPressBackdrop');
    var dr = document.getElementById('ddLongPressDrawer');
    if (bd) bd.classList.remove('open');
    if (dr) dr.classList.remove('open');
  }

  function openLongPressDrawer(payload) {
    if (!payload || !payload.title) return false;
    var dom = ensureDrawerDom();
    var en = isEn();
    var chipsHtml = (payload.chips || []).filter(Boolean).map(function (c) {
      return '<span class="dd-lpd-chip">' + escHtml(c) + '</span>';
    }).join('');
    var extraHtml = payload.extra
      ? '<div class="dd-lpd-extra">' + escHtml(payload.extra) + '</div>'
      : '';
    dom.dr.innerHTML =
      '<div class="dd-lpd-head">' +
        '<div>' +
          '<div class="dd-lpd-kind">' + escHtml(payload.kind || (en ? 'Detail' : '机制详情')) + '</div>' +
          '<div class="dd-lpd-title">' + escHtml(payload.title) + '</div>' +
        '</div>' +
        '<button type="button" id="btnCloseLongPressDrawer" aria-label="Close"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>' +
      '</div>' +
      (chipsHtml ? '<div class="dd-lpd-chips">' + chipsHtml + '</div>' : '') +
      '<div class="dd-lpd-body">' + escHtml(payload.body || '') + '</div>' +
      extraHtml +
      '<div class="dd-lpd-hint">' + (en ? 'Tap outside or <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> to close · Long-press never triggers accidental casts' : '点击空白处或 <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> 关闭 · 长按查看不会误触施法或卸装') + '</div>';

    var closeBtn = document.getElementById('btnCloseLongPressDrawer');
    if (closeBtn) closeBtn.onclick = closeLongPressDrawer;

    dom.bd.classList.add('open');
    dom.dr.classList.add('open');
    return true;
  }

  function resolveSkillDetail(el) {
    var skId = el.getAttribute('data-sk') || '';
    var en = isEn();
    var api = window.__DD_M5_R37_API__;
    var c = api && typeof api.getLiveCombat === 'function' ? api.getLiveCombat() : null;
    var ownerHero = null;
    var sk = null;
    if (c && Array.isArray(c.heroes)) {
      for (var i = 0; i < c.heroes.length; i++) {
        var h = c.heroes[i];
        if (h && Array.isArray(h.skills)) {
          var found = h.skills.find(function (s) { return s.id === skId; });
          if (found) { ownerHero = h; sk = found; break; }
        }
      }
    }
    var nmEl = el.querySelector('.sk-nm');
    var fallbackTitle = (nmEl && nmEl.textContent && nmEl.textContent.trim()) || (en ? 'Combat Skill' : '战斗技能');
    var title = sk ? (en ? (sk.en_name || sk.name || fallbackTitle) : (sk.name || sk.zh_name || fallbackTitle)) : fallbackTitle;

    var chips = [];
    if (ownerHero && (ownerHero.zh_name || ownerHero.name)) {
      chips.push(ownerHero.zh_name || ownerHero.name);
    }
    if (sk) {
      if (sk.dmgMax > 0) chips.push((en ? 'DMG ' : '基础伤害 ') + (sk.dmgMin || 0) + '-' + sk.dmgMax);
      else if (sk.healMax > 0) chips.push((en ? 'HEAL ' : '治疗 ') + (sk.healMin || 0) + '-' + sk.healMax);
      if (sk.acc != null) chips.push((en ? 'ACC ' : '精准 ') + sk.acc);
      if (sk.crit) chips.push((en ? 'CRIT +' : '暴击 +') + sk.crit + '%');
      if (sk.element && ELEM_ZH[sk.element]) chips.push(ELEM_ZH[sk.element]);
      if (Array.isArray(sk.fromRanks)) chips.push((en ? 'From R' : '施放位 ') + sk.fromRanks.join('/'));
      if (Array.isArray(sk.targetRanks)) chips.push((en ? 'Hit R' : '目标位 ') + sk.targetRanks.join('/'));
      if (sk.cooldown) chips.push('CD ' + sk.cooldown + (en ? 'T' : '回合'));
    }

    var body = '';
    if (sk) {
      body = en ? (sk.en_desc || sk.desc || '') : (sk.desc || sk.zh_desc || '');
    }
    if (!body) {
      body = el.getAttribute('title') || el.getAttribute('aria-label') || fallbackTitle;
    }

    var extraParts = [];
    if (ownerHero && ownerHero.evoBranch && window.DD_HERO_EVO_MATRIX && window.DD_HERO_EVO_MATRIX[ownerHero.id]) {
      var evo = window.DD_HERO_EVO_MATRIX[ownerHero.id];
      var br = evo && evo.branches && evo.branches[ownerHero.evoBranch];
      if (br) {
        extraParts.push((en ? 'Doctrine: ' : '二阶质变流派：') + (en ? (br.en_name || br.name) : (br.zh_name || br.name)) + ' — ' + (en ? (br.en_desc || br.desc || '') : (br.zh_desc || br.desc || '')));
      }
    }
    var fm = document.getElementById('ddFormulaStrip');
    if (fm && fm.textContent && fm.textContent.trim()) {
      extraParts.push((en ? 'Live Formula: ' : '实时伤害/机制核算：') + fm.textContent.trim().replace(/\s+/g, ' '));
    }

    return {
      kind: en ? '⚔️ Skill Detail (350ms Long-Press)' : '⚔️ 战斗技能详情（长按）',
      title: title,
      chips: chips,
      body: body || (en ? 'Tactical combat skill.' : '战术战斗技能。'),
      extra: extraParts.join('\n')
    };
  }

  function resolveUnitDetail(el) {
    var en = isEn();
    var uid = el.getAttribute('data-uid') || '';
    var isEnemy = !!el.closest('#enemyFormation');
    var api = window.__DD_M5_R37_API__;
    var c = api && typeof api.getLiveCombat === 'function' ? api.getLiveCombat() : null;
    var unit = null;
    if (c) {
      var pool = isEnemy ? (c.enemies || []) : (c.heroes || []);
      if (uid) unit = pool.find(function (u) { return u.uid === uid || u.id === uid; });
      if (!unit) {
        var siblings = Array.from(el.parentElement ? el.parentElement.querySelectorAll('.dd-unit') : []);
        var idx = siblings.indexOf(el);
        if (idx >= 0 && pool[idx]) unit = pool[idx];
      }
    }

    var domName = ((el.querySelector('.unit-name, .dd-u-name, .u-name') || {}).textContent || '').trim();
    var title = unit
      ? (en ? (unit.en_name || unit.zh_name || unit.name || domName) : (unit.zh_name || unit.name || domName))
      : (domName || (isEnemy ? (en ? 'Enemy Unit' : '敌方单位') : (en ? 'Ally Hero' : '我方英雄')));

    var chips = [];
    var bodyLines = [];
    var extraLines = [];

    if (unit) {
      var maxHp = unit.maxHp || (unit.stats && unit.stats.maxHp) || 1;
      chips.push('HP ' + Math.round(unit.hp || 0) + '/' + Math.round(maxHp));
      if (unit.tempShield > 0) chips.push((en ? 'Shield ' : '护盾 ') + Math.round(unit.tempShield));
      if (!isEnemy && unit.stress != null) chips.push((en ? 'Stress ' : '压力 ') + Math.round(unit.stress) + '/200');
      if (unit.spd != null) chips.push('SPD ' + unit.spd);
      if (unit.prot) chips.push((en ? 'PROT ' : '护甲 ') + Math.round(unit.prot > 1 ? unit.prot : unit.prot * 100) + '%');
      if (unit.isBoss) chips.push(en ? '👑 BOSS' : '👑 关底 Boss');

      var stList = [];
      if (Array.isArray(unit.dots) && unit.dots.length) {
        unit.dots.forEach(function (d) {
          stList.push((ELEM_ZH[d.type] || d.type) + ' ' + (d.dmg || 0) + '/T(' + (d.dur || 1) + 'T)');
        });
      }
      if (Array.isArray(unit.elements) && unit.elements.length) {
        unit.elements.forEach(function (e) { stList.push(ELEM_ZH[e] || e); });
      }
      if (stList.length) {
        bodyLines.push((en ? 'Active Statuses: ' : '当前状态：') + stList.join(' · '));
      } else {
        bodyLines.push(en ? 'No active debuffs or buffs.' : '当前无异常或增益状态。');
      }

      if (unit.isBoss || unit.bossArchetype || unit.telegraphZh) {
        var tele = unit.telegraphZh || (unit.pendingTelegraph && unit.pendingTelegraph.zh) || '';
        if (tele) extraLines.push((en ? 'Boss Telegraph: ' : '⚠️ Boss 蓄力预告与反制：') + tele);
        if (window.DD_BOSS_AI_MECHS && typeof window.DD_BOSS_AI_MECHS.describeBossForUi === 'function') {
          try {
            var bInfo = window.DD_BOSS_AI_MECHS.describeBossForUi(unit);
            if (bInfo && (bInfo.telegraphZh || bInfo.summaryZh)) extraLines.push(bInfo.telegraphZh || bInfo.summaryZh);
          } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
        if (window.DD_M5_R13_APEX_BOSS && typeof window.DD_M5_R13_APEX_BOSS.getApexSummaryZh === 'function') {
          try {
            var apex = window.DD_M5_R13_APEX_BOSS.getApexSummaryZh(unit.id);
            if (apex) extraLines.push('👑 ' + apex);
          } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      }
    } else {
      bodyLines.push((el.innerText || '').trim().replace(/\s+/g, ' '));
    }

    return {
      kind: isEnemy
        ? (unit && unit.isBoss ? (en ? '👑 Boss Mechanics (Long-Press)' : '👑 Boss 机制与反制（长按）') : (en ? '👹 Enemy Unit (Long-Press)' : '👹 敌方情报（长按）'))
        : (en ? '🛡️ Ally Hero (Long-Press)' : '🛡️ 我方英雄状态（长按）'),
      title: title,
      chips: chips,
      body: bodyLines.join('\n'),
      extra: extraLines.join('\n')
    };
  }

  function resolveGearOrMechDetail(el) {
    var en = isEn();
    var title = el.getAttribute('data-mech-title') ||
      el.getAttribute('data-item-name') ||
      ((el.querySelector('.pd-slot-item, .gear-name, strong, b') || {}).textContent || '').trim() ||
      (el.innerText || '').trim().split('\n')[0] ||
      (en ? 'Equipment / Set Mechanic' : '装备与套装机制');

    var desc = el.getAttribute('data-mech-desc') ||
      el.getAttribute('data-tip') ||
      el.getAttribute('title') ||
      (el.innerText || '').trim();

    var chips = [];
    if (el.classList.contains('dd-mech-boss')) chips.push(en ? 'Boss Mechanic' : 'Boss 专属机制');
    else if (el.classList.contains('pd-slot') || el.classList.contains('bs-slot') || el.classList.contains('gear-card')) chips.push(en ? 'Equipment & Set' : '装备 / 套装词条');
    else if (el.classList.contains('st-vfx-badge')) chips.push(en ? 'Status Effect' : '战斗状态');
    else chips.push(en ? 'Set / Synergy' : '套装共鸣');

    var extra = '';
    var setId = el.getAttribute('data-set-id') || '';
    if (setId && window.DD_SET_MECHS && typeof window.DD_SET_MECHS.describeSetZh === 'function') {
      try { extra = window.DD_SET_MECHS.describeSetZh(setId) || ''; } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }

    return {
      kind: en ? '🧩 Gear / Set / Status (Long-Press)' : '🧩 装备 / 套装 / 状态详情（长按）',
      title: title,
      chips: chips,
      body: desc || (en ? 'Inspect full item and set bonus details.' : '查看完整装备词条与套装触发机制。'),
      extra: extra
    };
  }

  function resolveTargetPayload(target) {
    if (!target) return null;
    if (target.matches('#hudSkillRow [data-sk], .dd-skill-btn[data-sk]')) {
      return resolveSkillDetail(target);
    }
    if (target.matches('.dd-unit')) {
      return resolveUnitDetail(target);
    }
    return resolveGearOrMechDetail(target);
  }

  function cancelLongPress() {
    if (_lpTimer) {
      clearTimeout(_lpTimer);
      _lpTimer = null;
    }
    _lpTarget = null;
  }

  function bindLongPressHandlers() {
    if (document.documentElement.dataset.m5r37LpBound) return;
    document.documentElement.dataset.m5r37LpBound = '1';

    document.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      var matched = e.target && e.target.closest ? e.target.closest(LONG_PRESS_SELECTOR) : null;
      if (!matched) return;
      cancelLongPress();
      _lpFired = false;
      _lpTarget = matched;
      _lpStartX = e.clientX || 0;
      _lpStartY = e.clientY || 0;

      _lpTimer = setTimeout(function () {
        _lpTimer = null;
        if (!_lpTarget) return;
        var payload = resolveTargetPayload(_lpTarget);
        if (payload && openLongPressDrawer(payload)) {
          _lpFired = true;
          _suppressClickUntil = Date.now() + 500;
          try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      }, LONG_PRESS_MS);
    }, true);

    document.addEventListener('pointermove', function (e) {
      if (!_lpTimer) return;
      var dx = (e.clientX || 0) - _lpStartX;
      var dy = (e.clientY || 0) - _lpStartY;
      if (Math.hypot(dx, dy) > MOVE_CANCEL_PX) {
        cancelLongPress();
      }
    }, true);

    document.addEventListener('pointerup', cancelLongPress, true);
    document.addEventListener('pointercancel', cancelLongPress, true);

    document.addEventListener('click', function (e) {
      if (_lpFired || Date.now() < _suppressClickUntil) {
        _lpFired = false;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    }, true);

    document.addEventListener('contextmenu', function (e) {
      if (_lpTimer || _lpFired || Date.now() < _suppressClickUntil) {
        e.preventDefault();
      }
    }, true);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeLongPressDrawer();
    });
  }

  function init() {
    injectStyles();
    applyOnboardingState();
    wireAutoExpandTriggers();
    bindLongPressHandlers();
    if (typeof window !== 'undefined' && window.addEventListener && !window.__ddOnboardingLangBound) {
      window.__ddOnboardingLangBound = true;
      window.addEventListener('dd:lang-changed', function () {
        if (document.getElementById('ddQuickStartCard')) renderQuickStartCard();
      });
    }
  }

  window.DDOnboardingAndLongPress = {
    LONG_PRESS_MS: LONG_PRESS_MS,
    isFreshOnboarding: isFreshOnboarding,
    applyOnboardingState: applyOnboardingState,
    expandHamlet: expandHamlet,
    triggerQuickFirstBattle: triggerQuickFirstBattle,
    openLongPressDrawer: openLongPressDrawer,
    closeLongPressDrawer: closeLongPressDrawer,
    resolveTargetPayload: resolveTargetPayload
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 40); });
  } else {
    setTimeout(init, 40);
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_combat_ux_speed_log.js === */
/* M5_R45: Combat Speed Persistence & Combat Log Category Filter Bar */
(function (global) {
  'use strict';

  const LS_SPEED_KEY = 'dd_combat_speed_pref_v1';
  const LS_LOG_FILTER_KEY = 'dd_log_filter_pref_v1';
  const VALID_SPEEDS = [1, 2, 4];
  const LOG_CATS = [
    { id: 'all', labelZh: '全部', labelEn: 'All' },
    { id: 'damage', labelZh: '伤害', labelEn: 'Dmg' },
    { id: 'reaction', labelZh: '反应', labelEn: 'React' },
    { id: 'boss', labelZh: '首领', labelEn: 'Boss' },
  ];
  function _isEn() {
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (global && global.localStorage) {
        const saved = global.localStorage.getItem('overload_dd_lang_v1') || global.localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }


  let _mem = Object.create(null);
  let _activeCat = 'all';

  function safeGet(k) {
    try { if (global.localStorage) return global.localStorage.getItem(k); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return _mem[k] || null;
  }

  function safeSet(k, v) {
    _mem[k] = String(v);
    try { if (global.localStorage) global.localStorage.setItem(k, String(v)); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function loadSavedSpeed() {
    const raw = Number(safeGet(LS_SPEED_KEY));
    return VALID_SPEEDS.includes(raw) ? raw : 1;
  }

  function saveSpeed(mult) {
    const v = VALID_SPEEDS.includes(Number(mult)) ? Number(mult) : 1;
    safeSet(LS_SPEED_KEY, v);
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--anim-speed', String(v));
    }
    return v;
  }

  function loadSavedFilter() {
    const raw = safeGet(LS_LOG_FILTER_KEY);
    if (LOG_CATS.some(function (c) { return c.id === raw; })) {
      _activeCat = raw;
    }
    return _activeCat;
  }

  function setActiveFilter(catId) {
    if (!LOG_CATS.some(function (c) { return c.id === catId; })) catId = 'all';
    _activeCat = catId;
    safeSet(LS_LOG_FILTER_KEY, catId);
    return _activeCat;
  }

  function classifyLogLine(text) {
    const s = String(text || '');
    return {
      damage: /造成|暴击|CRIT|灼烧|流血|枯萎|伤|击杀|阵亡|dmg|Burn|Bleed|Blight/i.test(s),
      reaction: /反应|过载|感电|冻结|蒸发|融化|绽放|超导|扩散|结晶|Reaction|Overload|Melt|Vaporize/i.test(s),
      boss: /首领|Boss|阶段|立场|荣耀|深渊|冠军|暗黑|Phase|Stance/i.test(s),
    };
  }

  function matchesCategory(text, catId) {
    if (!catId || catId === 'all') return true;
    const tags = classifyLogLine(text);
    return Boolean(tags[catId]);
  }

  function enhanceLogPane(logEl) {
    if (typeof document === 'undefined') return null;
    logEl = logEl || document.getElementById('cPaneLog');
    if (!logEl) return null;

    loadSavedFilter();
    const rows = Array.from(logEl.children).filter(function (el) {
      return el.id !== 'ddLogFilterBar';
    });

    const counts = { all: rows.length, damage: 0, reaction: 0, boss: 0 };
    rows.forEach(function (row) {
      const txt = row.textContent || '';
      const tags = classifyLogLine(txt);
      if (tags.damage) counts.damage += 1;
      if (tags.reaction) counts.reaction += 1;
      if (tags.boss) counts.boss += 1;
      const show = matchesCategory(txt, _activeCat);
      row.style.display = show ? '' : 'none';
    });

    const host = logEl.parentElement;
    let bar = document.getElementById('ddLogFilterBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddLogFilterBar';
    }
    bar.className = 'dd-log-filter-bar' + (logEl.classList.contains('hidden') ? ' hidden' : '');
    bar.removeAttribute('style');
    if (host && (bar.parentElement !== host || bar.nextElementSibling !== logEl)) {
      host.insertBefore(bar, logEl);
    }

    bar.innerHTML = LOG_CATS.map(function (c) {
      const active = _activeCat === c.id;
      return (
        '<button type="button" class="q-btn dd-log-cat-btn ' + (active ? 'q-btn-gold' : '') + '" data-log-cat="' + c.id + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
        (_isEn() ? c.labelEn : c.labelZh) + ' (' + counts[c.id] + ')</button>'
      );
    }).join('');

    bar.querySelectorAll('[data-log-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.58 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        setActiveFilter(btn.getAttribute('data-log-cat'));
        enhanceLogPane(logEl);
      });
    });

    return { activeCat: _activeCat, counts: counts };
  }

  function syncSpeedOnBoot() {
    if (typeof document === 'undefined') return;
    const saved = loadSavedSpeed();
    if (saved > 1) {
      document.documentElement.style.setProperty('--anim-speed', String(saved));
      const sb = document.getElementById('btnSpeedToggle');
      if (sb) {
        sb.textContent = saved + '×';
        sb.classList.add('active');
        sb.setAttribute('aria-pressed', 'true');
        sb.dataset.speed = String(saved);
      }
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', syncSpeedOnBoot, { once: true });
    } else {
      syncSpeedOnBoot();
    }
    if (global.DDEvents && typeof global.DDEvents.on === 'function') {
      global.DDEvents.on('log:add', function () {
        var lg = document.getElementById('cPaneLog');
        if (lg && !lg.classList.contains('hidden')) enhanceLogPane(lg);
      });
      global.DDEvents.on('sanctuary:lang_change', function () {
        var lg = document.getElementById('cPaneLog');
        if (lg && !lg.classList.contains('hidden')) enhanceLogPane(lg);
      });
    }
    document.addEventListener('click', function (ev) {
      var t = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangStage, #btnLangHamlet, #btnLangEquip') : null;
      if (!t) return;
      setTimeout(function () {
        var lg = document.getElementById('cPaneLog');
        if (lg && !lg.classList.contains('hidden')) enhanceLogPane(lg);
      }, 30);
    }, true);
  }

  const api = {
    VALID_SPEEDS: VALID_SPEEDS,
    LOG_CATS: LOG_CATS,
    loadSavedSpeed: loadSavedSpeed,
    saveSpeed: saveSpeed,
    loadSavedFilter: loadSavedFilter,
    setActiveFilter: setActiveFilter,
    classifyLogLine: classifyLogLine,
    matchesCategory: matchesCategory,
    enhanceLogPane: enhanceLogPane,
  };

  global.DDCombatUxSpeedLog = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_party_presets.js === */
/* M5_R46: 3-Slot Party Preset Loadouts with 1-Tap Swap */
(function (global) {
  'use strict';

  const LS_PRESETS_KEY = 'dd_party_presets_v1';
  const MAX_SLOTS = 3;
  const DEFAULT_NAMES = ['预设一 · 攻坚队', '预设二 · 速刷队', '预设三 · 备战组'];
  const DEFAULT_NAMES_EN = ['Preset 1 · Boss Push', 'Preset 2 · Speed Farm', 'Preset 3 · Reserve'];
  function _isEn() {
    try {
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && global.DDI18n && typeof global.DDI18n.getLang === 'function') return /^en/i.test(String(global.DDI18n.getLang() || ''));
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (global && global.localStorage) {
        const saved = global.localStorage.getItem('overload_dd_lang_v1') || global.localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }


  let _mem = Object.create(null);

  function safeGet(k) {
    try { if (global.localStorage) return global.localStorage.getItem(k); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return _mem[k] || null;
  }

  function safeSet(k, v) {
    _mem[k] = String(v);
    try { if (global.localStorage) global.localStorage.setItem(k, String(v)); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function emptySlots() {
    return [null, null, null];
  }

  function loadPresets() {
    try {
      const raw = safeGet(LS_PRESETS_KEY);
      if (!raw) return emptySlots();
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return emptySlots();
      return [0, 1, 2].map(function (i) {
        const s = arr[i];
        if (!s || !Array.isArray(s.uids) || s.uids.length === 0) return null;
        return {
          name: String(s.name || DEFAULT_NAMES[i]).slice(0, 24),
          uids: s.uids.slice(0, 4).map(String),
          names: Array.isArray(s.names) ? s.names.slice(0, 4).map(String) : [],
          savedAt: Number(s.savedAt) || 0,
        };
      });
    } catch (_) {
      return emptySlots();
    }
  }

  function savePresets(slots) {
    const clean = [0, 1, 2].map(function (i) { return (slots && slots[i]) || null; });
    safeSet(LS_PRESETS_KEY, JSON.stringify(clean));
    return clean;
  }

  function getPartyApi(overrideApi) {
    return overrideApi || global.__DD_PARTY_API__ || null;
  }

  function saveCurrentToSlot(slotIdx, overrideApi, customName) {
    const idx = Number(slotIdx);
    if (idx < 0 || idx >= MAX_SLOTS) return { ok: false, reason: 'invalid_slot' };
    const api = getPartyApi(overrideApi);
    if (!api || typeof api.getPartyUids !== 'function') return { ok: false, reason: 'no_party_api' };
    const uids = (api.getPartyUids() || []).slice(0, 4);
    if (!uids.length) return { ok: false, reason: 'empty_party' };
    const roster = typeof api.getRoster === 'function' ? (api.getRoster() || []) : [];
    const names = uids.map(function (u) {
      const h = roster.find(function (x) { return x && x.uid === u; });
      return h ? (_isEn() ? (h.en_name || h.zh_name || h.id || u) : (h.zh_name || h.id || u)) : u;
    });
    const slots = loadPresets();
    slots[idx] = {
      name: String(customName || (slots[idx] && slots[idx].name) || (_isEn() ? DEFAULT_NAMES_EN[idx] : DEFAULT_NAMES[idx])).slice(0, 24),
      uids: uids,
      names: names,
      savedAt: Date.now(),
    };
    savePresets(slots);
    return { ok: true, slot: slots[idx] };
  }

  function applySlotToParty(slotIdx, overrideApi) {
    const idx = Number(slotIdx);
    if (idx < 0 || idx >= MAX_SLOTS) return { ok: false, reason: 'invalid_slot' };
    const api = getPartyApi(overrideApi);
    if (!api || typeof api.applyPartyUids !== 'function') return { ok: false, reason: 'no_party_api' };
    const slots = loadPresets();
    const slot = slots[idx];
    if (!slot || !Array.isArray(slot.uids) || !slot.uids.length) return { ok: false, reason: 'empty_slot' };

    const roster = typeof api.getRoster === 'function' ? (api.getRoster() || []) : [];
    const resting = new Set(typeof api.getRestingUids === 'function' ? (api.getRestingUids() || []) : []);
    const validSet = new Set(roster.map(function (h) { return h && h.uid; }).filter(Boolean));
    const validUids = slot.uids.filter(function (u) { return validSet.has(u) && !resting.has(u); });
    if (!validUids.length) return { ok: false, reason: 'no_available_heroes' };

    api.applyPartyUids(validUids.slice(0, 4));
    return {
      ok: true,
      appliedCount: validUids.length,
      skippedCount: slot.uids.length - validUids.length,
      appliedUids: validUids.slice(0, 4),
    };
  }

  function clearSlot(slotIdx) {
    const idx = Number(slotIdx);
    if (idx < 0 || idx >= MAX_SLOTS) return { ok: false };
    const slots = loadPresets();
    slots[idx] = null;
    savePresets(slots);
    return { ok: true };
  }

  function renderPresetBar() {
    if (typeof document === 'undefined') return null;
    const sec = document.getElementById('secStagecoach');
    const rosterGrid = document.getElementById('rosterGrid');
    if (!sec || !rosterGrid) return null;

    let card = document.getElementById('ddPartyPresetsCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'ddPartyPresetsCard';
      card.style.cssText = 'margin:10px 0 12px;padding:12px;border-radius:14px;background:linear-gradient(135deg,#1b1438 0%,#120d26 100%);border:1.5px solid rgba(250,204,21,0.34);color:#f5f0ff;';
      sec.insertBefore(card, rosterGrid);
    }

    if (!document.getElementById('ddPartyPresetsOnboardingStyle')) {
      const st = document.createElement('style');
      st.id = 'ddPartyPresetsOnboardingStyle';
      st.textContent = 'body.dd-m5r37-onboarding #ddPartyPresetsCard { display: none !important; }';
      (document.head || document.documentElement).appendChild(st);
    }
    const G = global.__DD_M5_R37_API__ && typeof global.__DD_M5_R37_API__.getGameState === 'function'
      ? global.__DD_M5_R37_API__.getGameState()
      : null;
    const isOnboardingNew = Boolean(
      (document.body && document.body.classList && document.body.classList.contains('dd-m5r37-onboarding')) ||
      (G && G.onboarding && Number(G.onboarding.stage || 0) < 2)
    );
    card.style.display = isOnboardingNew ? 'none' : '';

    const en = _isEn();
    card.setAttribute('role', 'region');
    card.setAttribute('aria-label', en ? 'Party formation presets' : '出战阵容预设栏');
    if (typeof window !== 'undefined' && window.addEventListener && !global.__ddPartyPresetsLangBound) {
      global.__ddPartyPresetsLangBound = true;
      window.addEventListener('dd:lang-changed', function () {
        if (document.getElementById('secStagecoach') && document.getElementById('rosterGrid')) {
          renderPresetBar();
        }
      });
    }
    const slots = loadPresets();
    const rowsHtml = [0, 1, 2].map(function (i) {
      const s = slots[i];
      const defName = en ? DEFAULT_NAMES_EN[i] : DEFAULT_NAMES[i];
      const dispName = s ? (en && DEFAULT_NAMES.indexOf(s.name) >= 0 ? DEFAULT_NAMES_EN[DEFAULT_NAMES.indexOf(s.name)] : s.name) : defName;
      const members = s ? (s.names && s.names.length ? s.names.join(' · ') : (en ? s.uids.length + ' hero(es)' : s.uids.length + ' 名英雄')) : (en ? 'Empty slot (save current party in 1 tap)' : '空槽位（可将当前出战小队一键存入）');
      return (
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.10);">' +
          '<div style="min-width:170px;flex:1;">' +
            '<div style="font-weight:800;font-size:13px;color:#fde68a;">' + dispName + '</div>' +
            '<div style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">' + members + '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="q-btn" data-preset-save="' + i + '" style="min-height:44px;min-width:66px;font-size:12px;">' + (en ? '💾 Save' : '💾 存入') + '</button>' +
            '<button type="button" class="q-btn ' + (s ? 'q-btn-gold' : '') + '" data-preset-apply="' + i + '" style="min-height:44px;min-width:86px;font-size:12px;"' + (s ? '' : ' disabled') + '>' + (en ? '⚔️ Deploy' : '⚔️ 一键上阵') + '</button>' +
            (s ? '<button type="button" class="q-btn q-btn-coral" data-preset-clear="' + i + '" aria-label="' + (en ? ('Clear preset #' + (i + 1)) : ('清空预设 #' + (i + 1))) + '" title="' + (en ? ('Clear preset #' + (i + 1)) : ('清空预设 #' + (i + 1))) + '" style="min-height:44px;min-width:56px;font-size:12px;"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>' : '') +
          '</div>' +
        '</div>'
      );
    }).join('');

    card.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
        '<strong style="font-size:13.5px;color:#fde047;">' + (en ? '🛡️ 4-Hero Party Presets (3-Slot 1-Tap Swap)' : '🛡️ 4 人出战阵容预设（3 槽位一键切换）') + '</strong>' +
      '</div>' +
      '<div style="display:grid;gap:8px;">' + rowsHtml + '</div>';

    card.querySelectorAll('[data-preset-save]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const idx = Number(btn.getAttribute('data-preset-save'));
        const curSlots = loadPresets();
        const doSave = function () {
          const res = saveCurrentToSlot(idx);
          if (res && res.ok) { try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.72 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
          renderPresetBar();
        };
        if (curSlots[idx] && typeof global.openConfirmModal === 'function') {
          global.openConfirmModal(
            en ? '💾 Overwrite Party Preset?' : '💾 确认覆盖已有阵容预设？',
            en ? ('Overwrite preset slot #' + (idx + 1) + ' with your current party?') : ('槽位 #' + (idx + 1) + ' 已有阵容预设，确认用当前出战小队覆盖？'),
            doSave
          );
        } else {
          doSave();
        }
      });
    });
    card.querySelectorAll('[data-preset-apply]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const res = applySlotToParty(Number(btn.getAttribute('data-preset-apply')));
        if (res && res.ok) { try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('equip', { gainScale: 0.78 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
        renderPresetBar();
      });
    });
    card.querySelectorAll('[data-preset-clear]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const idx = Number(btn.getAttribute('data-preset-clear'));
        const doClear = function () {
          const res = clearSlot(idx);
          if (res && res.ok) { try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.85, gainScale: 0.65 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
          renderPresetBar();
        };
        if (typeof global.openConfirmModal === 'function') {
          global.openConfirmModal(
            en ? '🗑️ Clear Party Preset?' : '🗑️ 确认清空该阵容预设？',
            en ? ('Clear saved party preset slot #' + (idx + 1) + '?') : ('确认清空阵容预设槽位 #' + (idx + 1) + '？'),
            doClear
          );
        } else {
          doClear();
        }
      });
    });
    return card;
  }

  const api = {
    MAX_SLOTS: MAX_SLOTS,
    loadPresets: loadPresets,
    saveCurrentToSlot: saveCurrentToSlot,
    applySlotToParty: applySlotToParty,
    clearSlot: clearSlot,
    renderPresetBar: renderPresetBar,
  };

  global.DDPartyPresets = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_turn_order_and_status_ux.js === */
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
        avHtml + '<span style="font-size:10px;opacity:0.9;">' + tag + '</span><em style="font-style:normal;color:#fde68a;font-size:10.5px;font-weight:900;flex-shrink:0;">S' + e.spd + '</em></span>'
      );
    }).join('');
    strip.innerHTML = '<span style="color:#c4b5fd;font-weight:800;white-space:nowrap;margin-right:2px;">' + (en ? 'Order' : '顺位') + '</span>' + pills;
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

/* === MODULE: dd_rpg/dd_squad_power_gear.js === */
/* M5_R48: Squad Combat Power Readout & 1-Tap Full-Party Auto-Equip */
(function (global) {
  'use strict';

  const RARITY_SCORE = { mythic: 65, legendary: 48, epic: 34, rare: 22, uncommon: 12, common: 6 };

  function scoreItem(it, wornSets) {
    if (!it || typeof it !== 'object') return 0;
    const base = (RARITY_SCORE[it.rarity] || 6)
      + (it.isClassRelic ? 260 : 0)
      + (it.isCrafted ? 120 : 0)
      + ((it.enhanceLv || 0) * 18);
    const setBonus = (it.setId && wornSets && wornSets[it.setId]) ? wornSets[it.setId] * 16 : 0;
    return base + setBonus;
  }

  function computeHeroPower(hero, eqById, G) {
    if (!hero || typeof hero !== 'object') return 0;
    const lv = Math.max(0, Number(hero.level || 0));
    const sk = Math.max(1, Number(hero.skillLv || 1));
    let p = 100 + lv * 35 + (sk - 1) * 22;
    const eq = hero.equipment || {};
    const wornSets = {};
    Object.values(eq).forEach(function (id) {
      const it = id && eqById && eqById[id];
      if (it && it.setId) wornSets[it.setId] = (wornSets[it.setId] || 0) + 1;
    });
    Object.values(eq).forEach(function (id) {
      const it = id && eqById && eqById[id];
      if (it) p += scoreItem(it, wornSets);
    });
    if (G && global.DDAbyssPrestige && typeof global.DDAbyssPrestige.computeCombatBonuses === 'function') {
      const b = global.DDAbyssPrestige.computeCombatBonuses(G);
      p = Math.round(p * (1 + (b.dmgPct + b.maxHpPct) / 200));
    }
    return Math.round(p);
  }

  function computeSquadPower(G, eqById) {
    if (!G || !Array.isArray(G.partyUids) || !Array.isArray(G.roster)) return 0;
    return G.partyUids.reduce(function (sum, uid) {
      const h = G.roster.find(function (x) { return x && x.uid === uid; });
      return sum + (h ? computeHeroPower(h, eqById, G) : 0);
    }, 0);
  }

  function autoEquipFullParty(G, eqById, slots, canEquipFn) {
    if (!G || !Array.isArray(G.partyUids) || !Array.isArray(G.roster) || !Array.isArray(G.vault)) {
      return { ok: false, heroesUpdated: 0, slotsChanged: 0, powerBefore: 0, powerAfter: 0, powerDelta: 0 };
    }
    const powerBefore = computeSquadPower(G, eqById);
    let heroesUpdated = 0;
    let slotsChanged = 0;

    G.partyUids.forEach(function (uid) {
      const hero = G.roster.find(function (x) { return x && x.uid === uid; });
      if (!hero) return;
      if (!hero.equipment || typeof hero.equipment !== 'object') hero.equipment = {};
      const wornSets = {};
      Object.values(hero.equipment).forEach(function (id) {
        const it = id && eqById && eqById[id];
        if (it && it.setId) wornSets[it.setId] = (wornSets[it.setId] || 0) + 1;
      });
      let heroChanged = false;
      (slots || []).forEach(function (sl) {
        const slotId = typeof sl === 'string' ? sl : sl.id;
        const curId = hero.equipment[slotId] || null;
        const curIt = curId && eqById ? eqById[curId] : null;
        const curScore = curIt ? scoreItem(curIt, wornSets) : -1;
        let bestIdx = -1;
        let bestVal = curScore;
        for (let i = 0; i < G.vault.length; i++) {
          const it = eqById ? eqById[G.vault[i]] : null;
          if (!it) continue;
          if (it.heroRestrict && it.heroRestrict !== hero.id) continue;
          if (typeof canEquipFn === 'function' && !canEquipFn(it, slotId, hero.id)) continue;
          const val = scoreItem(it, wornSets);
          if (val > bestVal) {
            bestVal = val;
            bestIdx = i;
          }
        }
        if (bestIdx !== -1) {
          const picked = G.vault.splice(bestIdx, 1)[0];
          if (curId) {
            G.vault.push(curId);
            if (curIt && curIt.setId) wornSets[curIt.setId] = Math.max(0, (wornSets[curIt.setId] || 1) - 1);
          }
          hero.equipment[slotId] = picked;
          const pit = eqById ? eqById[picked] : null;
          if (pit && pit.setId) wornSets[pit.setId] = (wornSets[pit.setId] || 0) + 1;
          heroChanged = true;
          slotsChanged += 1;
        }
      });
      if (heroChanged) heroesUpdated += 1;
    });

    const powerAfter = computeSquadPower(G, eqById);
    return {
      ok: true,
      heroesUpdated: heroesUpdated,
      slotsChanged: slotsChanged,
      powerBefore: powerBefore,
      powerAfter: powerAfter,
      powerDelta: powerAfter - powerBefore,
    };
  }

  function renderExpeditionPowerBar(G, opts) {
    if (typeof document === 'undefined' || !G) return null;
    const sec = document.getElementById('secExpedition');
    if (!sec) return null;
    const eqById = (opts && opts.eqById) || global.DD_EQUIP_BY_ID || {};
    const slots = (opts && opts.slots) || global.DD_EQUIP_SLOTS || [];
    const canEquipFn = opts && opts.canEquipFn;

    let bar = document.getElementById('ddSquadPowerBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddSquadPowerBar';
      bar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:linear-gradient(135deg,#1d143a 0%,#120d26 100%);border:1.5px solid rgba(250,204,21,0.38);color:#f8fafc;';
      sec.insertBefore(bar, sec.firstChild);
    }

    const totalPower = computeSquadPower(G, eqById);
    const partyLen = Array.isArray(G.partyUids) ? G.partyUids.length : 0;
    const _en = (G && G.lang === 'en') || (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en');
    bar.innerHTML =
      '<div>' +
        '<div style="font-weight:900;font-size:13.5px;color:#fde047;">' + (_en ? ('⚔️ Active Squad Power: ' + totalPower) : ('⚔️ 当前出战小队综合战力：' + totalPower)) + '</div>' +
        '<div style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">' + (_en ? ('Party ' + partyLen + '/4 · Vault Gear: ' + ((G.vault && G.vault.length) || 0)) : ('已编队 ' + partyLen + '/4 人 · 仓库待分配装备 ' + ((G.vault && G.vault.length) || 0) + ' 件')) + '</div>' +
      '</div>' +
      '<button type="button" id="btnAutoEquipFullParty" class="q-btn q-btn-gold" style="min-height:44px;min-width:136px;font-size:12.5px;">' + (_en ? '⚡ Auto-Equip Party' : '⚡ 一键全队配装') + '</button>';

    const btn = document.getElementById('btnAutoEquipFullParty');
    if (btn) {
      btn.onclick = function () {
        const res = autoEquipFullParty(G, eqById, slots, canEquipFn);
        try {
          if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
            if (res && res.slotsChanged > 0) global.DDAudioSfx.playSfx('equip', { gainScale: 0.82 });
            else global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.78, gainScale: 0.55 });
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (opts && typeof opts.onApplied === 'function') opts.onApplied(res);
        renderExpeditionPowerBar(G, opts);
      };
    }
    return { totalPower: totalPower, partyLen: partyLen };
  }

  const api = {
    scoreItem: scoreItem,
    computeHeroPower: computeHeroPower,
    computeSquadPower: computeSquadPower,
    autoEquipFullParty: autoEquipFullParty,
    renderExpeditionPowerBar: renderExpeditionPowerBar,
  };

  global.DDSquadPowerGear = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_expedition_readiness_guard.js === */
/* ============================================================================
   M5_R50: Expedition Readiness Guard & 1-Tap Tavern/Sanitarium Redirect
   - Pure deterministic party health/stress/disease readiness evaluation
   - Renders #ddReadinessGuardBar inside #secExpedition right below #ddSquadPowerBar
   - Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets
   ============================================================================ */
(function (global) {
  'use strict';

  function getSafeMaxHp(hero, getMaxHpFn) {
    if (!hero) return 1;
    if (typeof getMaxHpFn === 'function') {
      try {
        var v = Number(getMaxHpFn(hero));
        if (v > 0 && isFinite(v)) return v;
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    return Math.max(1, Number(hero.maxHp || (hero.stats && (hero.stats.maxHp || hero.stats.hp)) || 40));
  }

  function evaluatePartyReadiness(G, getMaxHpFn) {
    var out = {
      level: 'ok',
      partyCount: 0,
      lowHpHeroes: [],
      highStressHeroes: [],
      diseasedHeroes: [],
      issues: [],
      recommendedTab: null,
      summaryZh: '✅ 全队状态满格（HP ≥ 75% · 压力安全 · 无伤病），可放心出发',
      summaryEn: '✅ Squad fully ready (HP ≥ 75% · Low Stress · Healthy)',
    };
    if (!G || !Array.isArray(G.partyUids) || !Array.isArray(G.roster)) return out;

    var party = G.partyUids
      .map(function (uid) { return G.roster.find(function (h) { return h && h.uid === uid; }); })
      .filter(Boolean);
    out.partyCount = party.length;
    if (!party.length) {
      out.level = 'warn';
      out.summaryZh = '⚠️ 当前尚未编入出战英雄，请先在营地完成编队';
      out.summaryEn = '⚠️ No heroes assigned to party yet';
      return out;
    }

    var danger = false;
    var issueTagsZh = [];
    var issueTagsEn = [];

    for (var i = 0; i < party.length; i++) {
      var h = party[i];
      var nameZh = h.zh_name || h.en_name || h.id || '英雄';
      var nameEn = h.en_name || h.zh_name || h.id || 'Hero';
      var maxHp = getSafeMaxHp(h, getMaxHpFn);
      var hp = Math.max(0, Number(h.hp != null ? h.hp : maxHp));
      var hpPct = Math.round((hp / maxHp) * 100);
      var stress = Math.max(0, Math.round(Number(h.stress || 0)));
      var hasAff = Boolean(h.resolveState && h.resolveState.type === 'affliction');
      var disCnt = Array.isArray(h.diseases) ? h.diseases.length : 0;
      var injured = Boolean(h.injured);

      if (hpPct < 75) {
        out.lowHpHeroes.push({ uid: h.uid, name: nameZh, hpPct: hpPct });
        if (hpPct < 45) danger = true;
        issueTagsZh.push(nameZh + ' (HP ' + hpPct + '%)');
        issueTagsEn.push(nameEn + ' (HP ' + hpPct + '%)');
      }
      if (stress >= 50 || hasAff) {
        out.highStressHeroes.push({ uid: h.uid, name: nameZh, stress: stress, afflicted: hasAff });
        if (stress >= 80 || hasAff) danger = true;
        issueTagsZh.push(nameZh + ' (' + (hasAff ? '折磨/' : '') + '压力 ' + stress + ')');
        issueTagsEn.push(nameEn + ' (Stress ' + stress + ')');
      }
      if (disCnt > 0 || injured) {
        out.diseasedHeroes.push({ uid: h.uid, name: nameZh, diseases: disCnt, injured: injured });
        issueTagsZh.push(nameZh + ' (' + (injured ? '负伤' : ('疾病×' + disCnt)) + ')');
        issueTagsEn.push(nameEn + ' (' + (injured ? 'Injured' : ('Disease×' + disCnt)) + ')');
      }
    }

    out.issues = issueTagsZh;
    if (issueTagsZh.length > 0) {
      out.level = danger ? 'danger' : 'warn';
      if (out.lowHpHeroes.length > 0 || out.diseasedHeroes.length > 0) {
        out.recommendedTab = 'secSanitarium';
      } else if (out.highStressHeroes.length > 0) {
        out.recommendedTab = 'secTavern';
      }
      var prefixZh = danger ? '🚨 高危出征预警：' : '⚠️ 出征整备提示：';
      var prefixEn = danger ? '🚨 High-Risk Departure: ' : '⚠️ Pre-Departure Alert: ';
      out.summaryZh = prefixZh + issueTagsZh.slice(0, 4).join(' · ') + (issueTagsZh.length > 4 ? ' 等' : '');
      out.summaryEn = prefixEn + issueTagsEn.slice(0, 4).join(' · ');
    }
    return out;
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddReadinessGuardStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddReadinessGuardStyle';
    st.textContent =
      '#ddReadinessGuardBar{margin:0 0 10px;padding:8px 12px;border-radius:12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;line-height:1.4;border:1.5px solid rgba(110,231,183,0.38);background:rgba(16,42,36,0.72);color:#d1fae5;}' +
      '#ddReadinessGuardBar.is-warn{border-color:rgba(251,191,36,0.65);background:rgba(52,36,12,0.84);color:#fef3c7;}' +
      '#ddReadinessGuardBar.is-danger{border-color:rgba(248,113,113,0.78);background:rgba(62,16,24,0.88);color:#fee2e2;}' +
      '#ddReadinessGuardBar .dd-rg-msg{font-weight:700;flex:1 1 200px;min-width:0;word-break:break-word;}' +
      '#ddReadinessGuardBar .dd-rg-actions{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}' +
      '#ddReadinessGuardBar .dd-rg-btn{min-height:44px;min-width:44px;padding:6px 12px;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;border:1.5px solid rgba(255,209,102,0.6);background:linear-gradient(180deg,#3d2b5c,#271b3d);color:#ffe7a0;white-space:nowrap;}' +
      '#ddReadinessGuardBar .dd-rg-btn:hover{filter:brightness(1.12);}' +
      '#ddReadinessGuardBar .dd-rg-btn.is-sanitarium{border-color:rgba(125,211,252,0.65);color:#e0f2fe;}';
    document.head.appendChild(st);
  }

  function renderReadinessGuardBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var sec = document.getElementById('secExpedition');
    if (!sec) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean(G && G.lang === 'en');
    var evalRes = evaluatePartyReadiness(G, o.getMaxHpFn);

    var bar = document.getElementById('ddReadinessGuardBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddReadinessGuardBar';
      bar.setAttribute('role', 'status');
      var powerBar = document.getElementById('ddSquadPowerBar');
      if (powerBar && powerBar.parentNode === sec) {
        if (powerBar.nextSibling) sec.insertBefore(bar, powerBar.nextSibling);
        else sec.appendChild(bar);
      } else if (sec.firstChild) {
        sec.insertBefore(bar, sec.firstChild);
      } else {
        sec.appendChild(bar);
      }
    }

    bar.className = evalRes.level === 'danger' ? 'is-danger' : (evalRes.level === 'warn' ? 'is-warn' : 'is-ok');
    bar.dataset.readinessLevel = evalRes.level;

    var actionsHtml = '';
    if (evalRes.level !== 'ok') {
      var btns = [];
      if (evalRes.lowHpHeroes.length > 0 || evalRes.diseasedHeroes.length > 0) {
        btns.push('<button type="button" class="dd-rg-btn is-sanitarium" id="btnQuickGoSanitarium">' + (isEn ? '🏥 Sanitarium' : '🏥 前往疗养院治伤') + '</button>');
      }
      if (evalRes.highStressHeroes.length > 0) {
        btns.push('<button type="button" class="dd-rg-btn" id="btnQuickGoTavern">' + (isEn ? '🍺 Tavern Stress' : '🍺 前往酒馆减压') + '</button>');
      }
      if (btns.length) {
        actionsHtml = '<div class="dd-rg-actions">' + btns.join('') + '</div>';
      }
    }

    bar.innerHTML =
      '<div class="dd-rg-msg">' + (isEn ? evalRes.summaryEn : evalRes.summaryZh) + '</div>' +
      actionsHtml;

    var btnSan = document.getElementById('btnQuickGoSanitarium');
    if (btnSan) {
      btnSan.onclick = function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (typeof o.onSwitchTab === 'function') o.onSwitchTab('secSanitarium');
        else {
          var t = document.getElementById('tabSanitarium');
          if (t) t.click();
        }
      };
    }
    var btnTav = document.getElementById('btnQuickGoTavern');
    if (btnTav) {
      btnTav.onclick = function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (typeof o.onSwitchTab === 'function') o.onSwitchTab('secTavern');
        else {
          var t = document.getElementById('tabTavern');
          if (t) t.click();
        }
      };
    }

    return evalRes;
  }

  global.DDExpeditionReadinessGuard = {
    evaluatePartyReadiness: evaluatePartyReadiness,
    renderReadinessGuardBar: renderReadinessGuardBar,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_squad_recovery_bar.js === */
/* ============================================================================
   M5_R52: One-Tap Squad Recovery & Cost Preview (Sanitarium + Tavern)
   - Renders #ddSanitariumQuickHealBar above #sanitariumGrid and
     #ddTavernQuickAleBar above #tavernGrid.
   - Uses exact in-game facility discount formulas (cHeal / cDrink) and weekly
     limits; prioritizes lowest HP / injured / diseased or highest stress
     active party members when Gold only covers a subset.
   - Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
   ============================================================================ */
(function (global) {
  'use strict';

  function getFacilityDiscount(G) {
    var sanLv = (G && G.facilities && G.facilities.sanitarium) || 1;
    return Math.max(0.4, 1 - (sanLv - 1) * 0.12);
  }

  function getActiveSquad(G) {
    if (!G || !Array.isArray(G.roster)) return [];
    var uids = Array.isArray(G.partyUids) && G.partyUids.length ? G.partyUids : G.roster.slice(0, 4).map(function (h) { return h.uid; });
    var out = [];
    for (var i = 0; i < uids.length; i++) {
      var h = G.roster.find(function (x) { return x && x.uid === uids[i]; });
      if (h) out.push(h);
    }
    return out;
  }

  function previewSquadHeal(G, getMaxHpFn) {
    var disc = getFacilityDiscount(G);
    var earlySafe = (Number(G && G.week) || 1) <= 3;
    var earlyFree = earlySafe && (Number(G && G.gold) || 0) < 260;
    var unitCost = earlyFree ? 0 : Math.round(100 * disc * (earlySafe ? 0.5 : 1));
    var squad = getActiveSquad(G);
    var candidates = [];
    for (var i = 0; i < squad.length; i++) {
      var h = squad[i];
      var maxHp = typeof getMaxHpFn === 'function' ? Number(getMaxHpFn(h) || h.maxHp || 100) : Number(h.maxHp || 100);
      var hp = Number(h.hp != null ? h.hp : maxHp);
      var hasDisease = Array.isArray(h.diseases) && h.diseases.length > 0;
      if (hp < maxHp || h.injured || hasDisease) {
        var ratio = maxHp > 0 ? hp / maxHp : 1;
        candidates.push({ hero: h, maxHp: maxHp, ratio: ratio, injured: !!h.injured, hasDisease: hasDisease });
      }
    }
    candidates.sort(function (a, b) {
      if (a.ratio !== b.ratio) return a.ratio - b.ratio;
      if (a.hasDisease !== b.hasDisease) return a.hasDisease ? -1 : 1;
      return a.injured === b.injured ? 0 : (a.injured ? -1 : 1);
    });
    var gold = Number((G && G.gold) || 0);
    var affordable = unitCost > 0 ? Math.min(candidates.length, Math.floor(gold / unitCost)) : candidates.length;
    return {
      unitCost: unitCost,
      needCount: candidates.length,
      affordableCount: affordable,
      totalCost: candidates.length * unitCost,
      affordableCost: affordable * unitCost,
      candidates: candidates,
    };
  }

  function executeSquadHeal(G, getMaxHpFn) {
    var prev = previewSquadHeal(G, getMaxHpFn);
    if (!prev.affordableCount) return { count: 0, spent: 0, remainingNeed: prev.needCount };
    var healed = 0;
    var spent = 0;
    for (var i = 0; i < prev.affordableCount; i++) {
      var c = prev.candidates[i];
      if ((G.gold || 0) < prev.unitCost) break;
      G.gold -= prev.unitCost;
      c.hero.injured = false;
      c.hero.diseases = [];
      c.hero.hp = c.maxHp;
      healed++;
      spent += prev.unitCost;
    }
    return { count: healed, spent: spent, remainingNeed: Math.max(0, prev.needCount - healed) };
  }

  function previewSquadAle(G) {
    var disc = getFacilityDiscount(G);
    var earlySafe = (Number(G && G.week) || 1) <= 3;
    var earlyFree = earlySafe && (Number(G && G.gold) || 0) < 260;
    var unitCost = earlyFree ? 0 : Math.round(120 * disc * (earlySafe ? 0.5 : 1));
    var squad = getActiveSquad(G);
    var week = (G && G.week) || 1;
    var candidates = [];
    for (var i = 0; i < squad.length; i++) {
      var h = squad[i];
      var st = Number(h.stress || 0);
      if (st > 0 && h._drankWeek !== week) {
        candidates.push({ hero: h, stress: st });
      }
    }
    candidates.sort(function (a, b) { return b.stress - a.stress; });
    var gold = Number((G && G.gold) || 0);
    var affordable = unitCost > 0 ? Math.min(candidates.length, Math.floor(gold / unitCost)) : candidates.length;
    return {
      unitCost: unitCost,
      needCount: candidates.length,
      affordableCount: affordable,
      totalCost: candidates.length * unitCost,
      affordableCost: affordable * unitCost,
      candidates: candidates,
    };
  }

  function executeSquadAle(G) {
    var prev = previewSquadAle(G);
    if (!prev.affordableCount) return { count: 0, spent: 0, remainingNeed: prev.needCount };
    var week = (G && G.week) || 1;
    var treated = 0;
    var spent = 0;
    for (var i = 0; i < prev.affordableCount; i++) {
      var h = prev.candidates[i].hero;
      if ((G.gold || 0) < prev.unitCost) break;
      G.gold -= prev.unitCost;
      h.stress = Math.max(0, (h.stress || 0) - 25);
      if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') {
        h.resolveState = null;
      }
      h._drankWeek = week;
      treated++;
      spent += prev.unitCost;
    }
    return { count: treated, spent: spent, remainingNeed: Math.max(0, prev.needCount - treated) };
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddSquadRecoveryStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddSquadRecoveryStyle';
    st.textContent =
      '.dd-sq-rec-bar{margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:rgba(16,28,44,0.92);border:1.5px solid rgba(52,211,153,0.45);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}' +
      '.dd-sq-rec-bar.is-tavern{background:rgba(36,20,44,0.92);border-color:rgba(251,191,36,0.48);}' +
      '.dd-sq-rec-info{flex:1 1 210px;min-width:0;font-size:12px;color:#e2f8f0;line-height:1.4;}' +
      '.dd-sq-rec-sub{font-size:11px;color:#a7f3d0;margin-top:2px;}' +
      '.dd-sq-rec-bar.is-tavern .dd-sq-rec-info{color:#fef3c7;}' +
      '.dd-sq-rec-bar.is-tavern .dd-sq-rec-sub{color:#fde68a;}' +
      '.dd-sq-rec-btn{min-height:44px;min-width:152px;padding:6px 14px;border-radius:10px;font-size:12.5px;font-weight:800;cursor:pointer;border:1.5px solid #34d399;background:linear-gradient(180deg,#115e59,#0f3f3c);color:#d1fae5;white-space:nowrap;}' +
      '.dd-sq-rec-bar.is-tavern .dd-sq-rec-btn{border-color:#fbbf24;background:linear-gradient(180deg,#78350f,#451a03);color:#fef08a;}' +
      '.dd-sq-rec-btn:disabled{opacity:0.45;cursor:not-allowed;}';
    document.head.appendChild(st);
  }

  function renderSanitariumRecoveryBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('sanitariumGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean(G && G.lang === 'en');
    var bar = document.getElementById('ddSanitariumQuickHealBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddSanitariumQuickHealBar';
      bar.className = 'dd-sq-rec-bar';
      grid.parentNode.insertBefore(bar, grid);
    }

    var prev = previewSquadHeal(G, o.getHeroMaxHp);
    bar.dataset.needCount = String(prev.needCount);
    bar.dataset.affordableCount = String(prev.affordableCount);
    var summary = prev.needCount === 0
      ? (isEn ? 'All active squad heroes are at full HP & disease-free' : '出征小队全员满血无伤病，可直接出征')
      : (prev.affordableCount > 0
          ? (isEn
              ? ('<b>' + prev.affordableCount + '/' + prev.needCount + '</b> squad heroes ready to heal · <b style="color:#fde047">' + prev.affordableCost + '🪙</b>')
              : ('出征小队 <b style="color:#6ee7b7">' + prev.affordableCount + '/' + prev.needCount + ' 人</b> 可一键满血清病 · 需 <b style="color:#fde047">' + prev.affordableCost + '🪙</b>'))
          : (isEn
              ? ('Need <b>' + prev.unitCost + '🪙</b> per hero (insufficient Gold)')
              : ('小队 ' + prev.needCount + ' 人待治疗，单人需 <b style="color:#fde047">' + prev.unitCost + '🪙</b>（当前金币不足）')));

    bar.innerHTML =
      '<div class="dd-sq-rec-info">' +
        '<div><b>💉 ' + (isEn ? 'One-Tap Squad Recovery' : '全队一键伤病全愈') + '</b> · ' + summary + '</div>' +
        '<div class="dd-sq-rec-sub">' + (isEn ? 'Prioritizes lowest HP & diseased squad members; uses exact facility discount.' : '优先治疗血量最低与带病英雄，严格按疗养院折扣结算，绝不超扣。') + '</div>' +
      '</div>' +
      '<button type="button" id="btnSquadQuickHeal" class="dd-sq-rec-btn"' + (prev.affordableCount > 0 ? '' : ' disabled') + '>' +
        (isEn ? ('💉 Heal Squad (' + prev.affordableCount + ')') : ('💉 全队全愈 (' + prev.affordableCount + '人)')) +
      '</button>';

    var btn = document.getElementById('btnSquadQuickHeal');
    if (btn) {
      btn.onclick = function () {
        var res = executeSquadHeal(G, o.getHeroMaxHp);
        if (res && res.count > 0) { try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('heal', { gainScale: 0.82 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
        if (typeof o.onRecovered === 'function') o.onRecovered(res);
      };
    }
    return prev;
  }

  function renderTavernRecoveryBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('tavernGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean(G && G.lang === 'en');
    var bar = document.getElementById('ddTavernQuickAleBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddTavernQuickAleBar';
      bar.className = 'dd-sq-rec-bar is-tavern';
      grid.parentNode.insertBefore(bar, grid);
    }

    var prev = previewSquadAle(G);
    bar.dataset.needCount = String(prev.needCount);
    bar.dataset.affordableCount = String(prev.affordableCount);
    var summary = prev.needCount === 0
      ? (isEn ? 'No stressed squad heroes eligible for Quick Ale this week' : '出征小队暂无压力或本周已全员饮酒减压')
      : (prev.affordableCount > 0
          ? (isEn
              ? ('<b>' + prev.affordableCount + '/' + prev.needCount + '</b> squad heroes -25 Stress · <b style="color:#fde047">' + prev.affordableCost + '🪙</b>')
              : ('出征小队 <b style="color:#fde047">' + prev.affordableCount + '/' + prev.needCount + ' 人</b> 可应急减压 -25 · 需 <b style="color:#fde047">' + prev.affordableCost + '🪙</b>'))
          : (isEn
              ? ('Need <b>' + prev.unitCost + '🪙</b> per hero (insufficient Gold)')
              : ('小队 ' + prev.needCount + ' 人待减压，单人需 <b style="color:#fde047">' + prev.unitCost + '🪙</b>（当前金币不足）')));

    bar.innerHTML =
      '<div class="dd-sq-rec-info">' +
        '<div><b>🍺 ' + (isEn ? 'One-Tap Squad Stress Relief' : '全队一键应急减压') + '</b> · ' + summary + '</div>' +
        '<div class="dd-sq-rec-sub">' + (isEn ? 'Prioritizes highest-stress squad members; respects 1×/week limit.' : '优先安抚高压英雄，严格遵守每周 1 次应急畅饮上限与设施折扣。') + '</div>' +
      '</div>' +
      '<button type="button" id="btnSquadQuickAle" class="dd-sq-rec-btn"' + (prev.affordableCount > 0 ? '' : ' disabled') + '>' +
        (isEn ? ('🍺 Destress (' + prev.affordableCount + ')') : ('🍺 全队减压 (' + prev.affordableCount + '人)')) +
      '</button>';

    var btn = document.getElementById('btnSquadQuickAle');
    if (btn) {
      btn.onclick = function () {
        var res = executeSquadAle(G);
        if (res && res.count > 0) { try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('camp_rest', { gainScale: 0.82 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
        if (typeof o.onRecovered === 'function') o.onRecovered(res);
      };
    }
    return prev;
  }

  global.DDSquadRecoveryBar = {
    getFacilityDiscount: getFacilityDiscount,
    previewSquadHeal: previewSquadHeal,
    executeSquadHeal: executeSquadHeal,
    previewSquadAle: previewSquadAle,
    executeSquadAle: executeSquadAle,
    renderSanitariumRecoveryBar: renderSanitariumRecoveryBar,
    renderTavernRecoveryBar: renderTavernRecoveryBar,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_expedition_intel_bar.js === */
/* ============================================================================
   M5_R53: Expedition Difficulty Intel & Supply Fee Preview Bar
   - Renders #ddExpeditionIntelBar right above #regionMapGrid in #secExpedition.
   - Reads real DD_DIFFICULTIES scaling (hpMul/dmgMul/stressMul/lootMul),
     exact supply fee & barebones fallback rules, and active squad avg resolve
     level vs recommended tier.
   - Live-updates when #mapDiffSelect or #mapLengthSelect changes.
   - Zero MutationObserver, zero backdrop-filter, responsive 390px mobile safe.
   ============================================================================ */
(function (global) {
  'use strict';

  var REC_LV = { apprentice: 0, veteran: 2, champion: 4, darkest: 5 };

  function computeExpeditionPreview(G, diffId, totalFloors, diffsMap) {
    var dKey = String(diffId || 'apprentice');
    var floors = Math.max(1, Math.min(3, Number(totalFloors || 3)));
    var diffs = diffsMap || (global.DD_DIFFICULTIES || {});
    var spec = diffs[dKey] || diffs.apprentice || {
      id: dKey, zh: dKey, hpMul: 1, dmgMul: 1, stressMul: 1, lootMul: 1
    };

    var week = Number((G && G.week) || 1);
    var gold = Number((G && G.gold) || 0);
    var torches = Number((G && G.torches) || 0);
    var rawFee = (week <= 2 || floors <= 1) ? 0 : (floors === 3 ? 420 : 260);
    var barebones = rawFee > 0 && gold < rawFee;
    var paidFee = barebones ? 0 : rawFee;
    var torchSpend = torches >= 2 ? 2 : 0;

    var roster = (G && Array.isArray(G.roster)) ? G.roster : [];
    var uids = (G && Array.isArray(G.partyUids) && G.partyUids.length)
      ? G.partyUids
      : roster.slice(0, 4).map(function (h) { return h.uid; });
    var squad = [];
    for (var i = 0; i < uids.length; i++) {
      var h = roster.find(function (x) { return x && x.uid === uids[i]; });
      if (h) squad.push(h);
    }
    var avgLv = squad.length
      ? squad.reduce(function (s, h) { return s + Number(h.level || 0); }, 0) / squad.length
      : 0;
    var recLv = REC_LV[dKey] != null ? REC_LV[dKey] : 0;
    var gap = avgLv - recLv;
    var tier = gap >= 0 ? 'ready' : (gap >= -1.5 ? 'caution' : 'danger');

    return {
      diffId: dKey,
      diffZh: spec.zh || dKey,
      diffEn: spec.en || ({ apprentice: 'Apprentice (Lv.1)', veteran: 'Veteran (Lv.3)', champion: 'Champion (Lv.5)', darkest: 'Darkest (Lv.6)' }[dKey] || spec.zh || dKey),
      floors: floors,
      hpMul: Number(spec.hpMul || 1),
      dmgMul: Number(spec.dmgMul || 1),
      stressMul: Number(spec.stressMul || 1),
      lootMul: Number(spec.lootMul || 1),
      rawFee: rawFee,
      paidFee: paidFee,
      barebones: barebones,
      torchSpend: torchSpend,
      weekFree: week <= 2 && floors > 1,
      avgLv: Math.round(avgLv * 10) / 10,
      recLv: recLv,
      matchupTier: tier,
    };
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddExpeditionIntelStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddExpeditionIntelStyle';
    st.textContent =
      '#ddExpeditionIntelBar{margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:rgba(20,24,46,0.92);border:1.5px solid rgba(96,165,250,0.45);display:flex;flex-direction:column;gap:6px;font-size:12px;color:#e2e8f0;line-height:1.4;}' +
      '#ddExpeditionIntelBar .dd-ei-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;}' +
      '#ddExpeditionIntelBar .dd-ei-badge{padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:800;white-space:nowrap;}' +
      '#ddExpeditionIntelBar .dd-ei-badge.ready{background:rgba(16,185,129,0.22);border:1px solid #34d399;color:#a7f3d0;}' +
      '#ddExpeditionIntelBar .dd-ei-badge.caution{background:rgba(245,158,11,0.22);border:1px solid #fbbf24;color:#fde68a;}' +
      '#ddExpeditionIntelBar .dd-ei-badge.danger{background:rgba(239,68,68,0.24);border:1px solid #f87171;color:#fecaca;}' +
      '#ddExpeditionIntelBar .dd-ei-chips{display:flex;flex-wrap:wrap;gap:6px;}' +
      '#ddExpeditionIntelBar .dd-ei-chip{padding:3px 8px;border-radius:8px;background:rgba(15,23,42,0.75);border:1px solid rgba(148,163,184,0.3);font-size:11.5px;color:#cbd5e1;}';
    document.head.appendChild(st);
  }

  function renderExpeditionIntelBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('regionMapGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var diffSel = document.getElementById('mapDiffSelect');
    var lenSel = document.getElementById('mapLengthSelect');
    var diffId = (diffSel && diffSel.value) || 'apprentice';
    var floors = Number((lenSel && lenSel.value) || 3);
    var isEn = Boolean((G && G.lang === 'en') || ((!G || !G.lang) && global.__DD_LANG__ === 'en'));

    var info = computeExpeditionPreview(G, diffId, floors, o.difficulties || global.DD_DIFFICULTIES);

    var bar = document.getElementById('ddExpeditionIntelBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddExpeditionIntelBar';
      grid.parentNode.insertBefore(bar, grid);
    }
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-live', 'polite');
    bar.setAttribute('aria-label', isEn ? 'Expedition difficulty intel and supply cost estimate' : '远征难度情报与补给费用预估');

    var badgeText = info.matchupTier === 'ready'
      ? (isEn ? '✅ Squad Ready' : '✅ 战力稳健')
      : (info.matchupTier === 'caution'
          ? (isEn ? '⚠️ Challenging · Upgrade Advised' : '⚠️ 略有压力 · 建议先强化')
          : (isEn ? '🔥 High Risk · Under-leveled' : '🔥 越级高压攻坚'));

    var feeText = info.barebones
      ? (isEn ? '0🪙 (Free Light Kit Fallback)' : '0🪙（金币不足自动转轻装免押金补给）')
      : (info.paidFee === 0
          ? (info.weekFree
              ? (isEn ? '0🪙 (Week 1-2 Free Supplies)' : '0🪙（前2周目新手免补给费）')
              : (isEn ? '0🪙 (1-Floor Free Entry)' : '0🪙（1层速刷免补给费）'))
          : (info.paidFee + '🪙'));

    bar.dataset.diffId = info.diffId;
    bar.dataset.floors = String(info.floors);
    bar.dataset.matchup = info.matchupTier;
    bar.innerHTML =
      '<div class="dd-ei-top">' +
        '<div><b>🧭 ' + (isEn ? 'Expedition Intel' : '远征情报与补给预估') + '</b> · ' +
          '<b style="color:#93c5fd">' + (isEn ? info.diffEn : info.diffZh) + '</b> · ' + info.floors + (isEn ? 'F' : ' 层') +
        '</div>' +
        '<span class="dd-ei-badge ' + info.matchupTier + '">' + badgeText + ' (Lv.' + info.avgLv + '/' + info.recLv + ')</span>' +
      '</div>' +
      '<div class="dd-ei-chips">' +
        '<span class="dd-ei-chip">' + (isEn ? 'Enemy HP ' : '敌血 ') + '<b>×' + info.hpMul.toFixed(2) + '</b></span>' +
        '<span class="dd-ei-chip">' + (isEn ? 'Enemy DMG ' : '敌伤 ') + '<b>×' + info.dmgMul.toFixed(2) + '</b></span>' +
        '<span class="dd-ei-chip">' + (isEn ? 'Stress ' : '压力 ') + '<b>×' + info.stressMul.toFixed(2) + '</b></span>' +
        '<span class="dd-ei-chip" style="color:#fde047">' + (isEn ? 'Loot ' : '战利品 ') + '<b>×' + info.lootMul.toFixed(2) + '</b></span>' +
        '<span class="dd-ei-chip">' + (isEn ? 'Supply Fee: ' : '补给费：') + '<b>' + feeText + '</b></span>' +
        '<span class="dd-ei-chip">' + (isEn ? 'Torch: ' : '火把：') + '<b>-' + info.torchSpend + '🔥</b></span>' +
      '</div>';

    var bindRefresh = function (el) {
      if (el && !el.dataset.ddIntelBound) {
        el.dataset.ddIntelBound = '1';
        el.addEventListener('change', function () {
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.58, pitchMul: 1.04 }); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
          renderExpeditionIntelBar((global.DDAppState && global.DDAppState.G) || G, o);
        });
      }
    };
    bindRefresh(diffSel);
    bindRefresh(lenSel);
    if (typeof window !== 'undefined' && window.addEventListener && !global.__ddExpeditionIntelLangBound) {
      global.__ddExpeditionIntelLangBound = true;
      window.addEventListener('dd:lang-changed', function () {
        if (document.getElementById('regionMapGrid')) {
          renderExpeditionIntelBar((global.DDAppState && global.DDAppState.G) || G, o);
        }
      });
    }
    return info;
  }

  global.DDExpeditionIntelBar = {
    computeExpeditionPreview: computeExpeditionPreview,
    renderExpeditionIntelBar: renderExpeditionIntelBar,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_guild_squad_upgrade.js === */
/* ============================================================================
   M5_R54: Guild One-Tap Squad Skill Upgrade Bar
   - Renders #ddGuildSquadUpgradeBar above #guildGrid in #secGuild.
   - Uses exact in-game Guild level cap (G.facilities.guild) and discount
     formula: cost = Math.round((150 + (h.skillLv - 1) * 90) * gDisc).
   - Upgrades lowest-skillLv active squad members first within available Gold.
   - Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
   ============================================================================ */
(function (global) {
  'use strict';

  function getGuildDiscount(G) {
    var curGLv = (G && G.facilities && G.facilities.guild) || 1;
    return {
      guildLv: curGLv,
      disc: Math.max(0.5, 1 - (curGLv - 1) * 0.10),
    };
  }

  function getHeroSkillUpgradeCost(skillLv, disc) {
    var lv = Math.max(1, Number(skillLv || 1));
    return Math.round((150 + (lv - 1) * 90) * disc);
  }

  function getActiveSquad(G) {
    if (!G || !Array.isArray(G.roster)) return [];
    var uids = (Array.isArray(G.partyUids) && G.partyUids.length)
      ? G.partyUids
      : G.roster.slice(0, 4).map(function (h) { return h.uid; });
    var out = [];
    for (var i = 0; i < uids.length; i++) {
      var h = G.roster.find(function (x) { return x && x.uid === uids[i]; });
      if (h) out.push(h);
    }
    return out;
  }

  function previewSquadSkillUpgrade(G) {
    var info = getGuildDiscount(G);
    var squad = getActiveSquad(G);
    var candidates = [];
    for (var i = 0; i < squad.length; i++) {
      var h = squad[i];
      var lv = Math.max(1, Number(h.skillLv || 1));
      if (lv < info.guildLv) {
        candidates.push({
          hero: h,
          skillLv: lv,
          cost: getHeroSkillUpgradeCost(lv, info.disc),
        });
      }
    }
    candidates.sort(function (a, b) { return a.skillLv - b.skillLv; });

    var gold = Number((G && G.gold) || 0);
    var remGold = gold;
    var affordable = [];
    var affordableCost = 0;
    var totalCost = 0;
    for (var j = 0; j < candidates.length; j++) {
      totalCost += candidates[j].cost;
      if (remGold >= candidates[j].cost) {
        remGold -= candidates[j].cost;
        affordable.push(candidates[j]);
        affordableCost += candidates[j].cost;
      }
    }
    return {
      guildLv: info.guildLv,
      disc: info.disc,
      eligibleCount: candidates.length,
      affordableCount: affordable.length,
      totalCost: totalCost,
      affordableCost: affordableCost,
      minCost: candidates.length ? candidates[0].cost : 0,
      affordable: affordable,
    };
  }

  function executeSquadSkillUpgrade(G) {
    var prev = previewSquadSkillUpgrade(G);
    if (!prev.affordableCount) {
      return { count: 0, spent: 0, remainingEligible: prev.eligibleCount };
    }
    var upgraded = 0;
    var spent = 0;
    for (var i = 0; i < prev.affordable.length; i++) {
      var c = prev.affordable[i];
      if ((G.gold || 0) < c.cost) break;
      if ((c.hero.skillLv || 1) >= prev.guildLv) continue;
      G.gold -= c.cost;
      c.hero.skillLv = (c.hero.skillLv || 1) + 1;
      upgraded++;
      spent += c.cost;
    }
    return {
      count: upgraded,
      spent: spent,
      remainingEligible: Math.max(0, prev.eligibleCount - upgraded),
    };
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddGuildSquadUpgradeStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddGuildSquadUpgradeStyle';
    st.textContent =
      '#ddGuildSquadUpgradeBar{margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:rgba(28,22,48,0.92);border:1.5px solid rgba(192,132,252,0.45);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}' +
      '#ddGuildSquadUpgradeBar .dd-gu-info{flex:1 1 210px;min-width:0;font-size:12px;color:#f3e8ff;line-height:1.4;}' +
      '#ddGuildSquadUpgradeBar .dd-gu-sub{font-size:11px;color:#d8b4fe;margin-top:2px;}' +
      '#btnGuildSquadUpgrade{min-height:44px;min-width:156px;padding:6px 14px;border-radius:10px;font-size:12.5px;font-weight:800;cursor:pointer;border:1.5px solid #c084fc;background:linear-gradient(180deg,#581c87,#3b0764);color:#f5d0fe;white-space:nowrap;}' +
      '#btnGuildSquadUpgrade:disabled{opacity:0.86;cursor:not-allowed;}';
    document.head.appendChild(st);
  }

  function renderGuildSquadUpgradeBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('guildGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean(G && G.lang === 'en');
    var bar = document.getElementById('ddGuildSquadUpgradeBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddGuildSquadUpgradeBar';
      grid.parentNode.insertBefore(bar, grid);
    }

    var prev = previewSquadSkillUpgrade(G);
    bar.dataset.guildLv = String(prev.guildLv);
    bar.dataset.eligibleCount = String(prev.eligibleCount);
    bar.dataset.affordableCount = String(prev.affordableCount);

    var summary = prev.eligibleCount === 0
      ? (isEn
          ? ('All active squad heroes reached Guild cap (Lv.' + prev.guildLv + ')')
          : ('出征小队已全员达到当前公会技能上限（Lv.' + prev.guildLv + '），升级城镇公会可解锁更高阶位'))
      : (prev.affordableCount > 0
          ? (isEn
              ? ('<b>' + prev.affordableCount + '/' + prev.eligibleCount + '</b> squad heroes ready for +1 Skill Lv · <b style="color:#fde047">' + prev.affordableCost + '🪙</b>')
              : ('出征小队 <b style="color:#e9d5ff">' + prev.affordableCount + '/' + prev.eligibleCount + ' 人</b> 可一键升阶 +1 · 需 <b style="color:#fde047">' + prev.affordableCost + '🪙</b>'))
          : (isEn
              ? (prev.eligibleCount + ' squad heroes eligible · Next upgrade needs <b>' + prev.minCost + '🪙</b>')
              : ('小队 ' + prev.eligibleCount + ' 人可升阶，最低需 <b style="color:#fde047">' + prev.minCost + '🪙</b>（当前金币不足）')));

    bar.innerHTML =
      '<div class="dd-gu-info">' +
        '<div><b>📜 ' + (isEn ? 'One-Tap Squad Skill Upgrade' : '全队技能一键升阶') + '</b> · ' + summary + '</div>' +
        '<div class="dd-gu-sub">' + (isEn ? 'Prioritizes lowest skill-level squad heroes; uses exact Guild cap & discount.' : '优先提升技能阶位最低的出征英雄，严格按公会等级上限与折扣结算。') + '</div>' +
      '</div>' +
      '<button type="button" id="btnGuildSquadUpgrade"' + (prev.affordableCount > 0 ? '' : ' disabled') + '>' +
        (isEn ? ('📜 Upgrade Squad (' + prev.affordableCount + ')') : ('📜 全队升阶 (' + prev.affordableCount + '人)')) +
      '</button>';

    var btn = document.getElementById('btnGuildSquadUpgrade');
    if (btn) {
      btn.onclick = function () {
        var res = executeSquadSkillUpgrade(G);
        if (res && res.count > 0) { try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('bounty_complete', { gainScale: 0.8 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
        if (typeof o.onUpgraded === 'function') o.onUpgraded(res);
      };
    }
    return prev;
  }

  global.DDGuildSquadUpgrade = {
    getGuildDiscount: getGuildDiscount,
    getHeroSkillUpgradeCost: getHeroSkillUpgradeCost,
    previewSquadSkillUpgrade: previewSquadSkillUpgrade,
    executeSquadSkillUpgrade: executeSquadSkillUpgrade,
    renderGuildSquadUpgradeBar: renderGuildSquadUpgradeBar,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_roster_filter_bar.js === */
/* ============================================================================
   M5_R55: Roster Filter, Smart Sort & Healthy Squad Auto-Fill Bar
   - Renders #ddRosterToolbar right above #rosterGrid in #secStagecoach
     (below #stagecoachGrid so desktop 5-col stagecoach layout is untouched).
   - Supports instant filtering (all / in_party / needs_care / resting),
     deterministic sorting (default / level / stress / hp_ratio), and 1-tap
     healthy squad auto-fill (#btnRosterAutoFillSquad) when partyUids < 4.
   - Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
   ============================================================================ */
(function (global) {
  'use strict';

  function getHeroHealthRatio(h, getMaxHpFn) {
    if (!h) return 1;
    var maxHp = typeof getMaxHpFn === 'function' ? Number(getMaxHpFn(h) || h.maxHp || 100) : Number((h.stats && h.stats.maxHp) || h.maxHp || 100);
    var hp = Number(h.hp != null ? h.hp : maxHp);
    return maxHp > 0 ? hp / maxHp : 1;
  }

  function heroNeedsCare(h, getMaxHpFn) {
    if (!h) return false;
    var ratio = getHeroHealthRatio(h, getMaxHpFn);
    var stress = Number(h.stress || 0);
    var hasDisease = Array.isArray(h.diseases) && h.diseases.length > 0;
    var hasAff = Boolean(h.resolveState && h.resolveState.type === 'affliction');
    return ratio < 0.85 || stress >= 40 || !!h.injured || hasDisease || hasAff;
  }

  function computeFilteredSortedUids(G, filterMode, sortMode, getMaxHpFn) {
    if (!G || !Array.isArray(G.roster)) return [];
    var partySet = new Set(Array.isArray(G.partyUids) ? G.partyUids : []);
    var restSet = new Set(Array.isArray(G.restingUids) ? G.restingUids : []);
    var f = String(filterMode || 'all');
    var s = String(sortMode || 'default');

    var list = G.roster.map(function (h, idx) {
      return {
        h: h,
        uid: h.uid,
        idx: idx,
        inParty: partySet.has(h.uid),
        resting: restSet.has(h.uid),
        needsCare: heroNeedsCare(h, getMaxHpFn),
        hpRatio: getHeroHealthRatio(h, getMaxHpFn),
        stress: Number(h.stress || 0),
        level: Number(h.level || 0),
      };
    });

    if (f === 'in_party') list = list.filter(function (x) { return x.inParty; });
    else if (f === 'needs_care') list = list.filter(function (x) { return x.needsCare; });
    else if (f === 'resting') list = list.filter(function (x) { return x.resting; });

    if (s === 'level_desc') {
      list.sort(function (a, b) { return (b.level - a.level) || (a.idx - b.idx); });
    } else if (s === 'stress_desc') {
      list.sort(function (a, b) { return (b.stress - a.stress) || (a.idx - b.idx); });
    } else if (s === 'hp_asc') {
      list.sort(function (a, b) { return (a.hpRatio - b.hpRatio) || (a.idx - b.idx); });
    }
    return list.map(function (x) { return x.uid; });
  }

  function autoFillHealthySquad(G, getMaxHpFn) {
    if (!G || !Array.isArray(G.roster)) return { added: 0, partyCount: 0 };
    if (!Array.isArray(G.partyUids)) G.partyUids = [];
    var restSet = new Set(Array.isArray(G.restingUids) ? G.restingUids : []);
    // Clean stale/resting UIDs first
    var validSet = new Set(G.roster.map(function (h) { return h.uid; }));
    G.partyUids = G.partyUids.filter(function (u) { return validSet.has(u) && !restSet.has(u); });
    if (G.partyUids.length >= 4) return { added: 0, partyCount: G.partyUids.length };

    var inParty = new Set(G.partyUids);
    var avail = G.roster.filter(function (h) { return !inParty.has(h.uid) && !restSet.has(h.uid); });
    avail.sort(function (a, b) {
      var ra = getHeroHealthRatio(a, getMaxHpFn);
      var rb = getHeroHealthRatio(b, getMaxHpFn);
      var sa = (ra * 100) - (Number(a.stress || 0) * 0.6) + (Number(a.level || 0) * 8) - (a.injured ? 30 : 0);
      var sb = (rb * 100) - (Number(b.stress || 0) * 0.6) + (Number(b.level || 0) * 8) - (b.injured ? 30 : 0);
      return sb - sa;
    });

    var added = 0;
    for (var i = 0; i < avail.length && G.partyUids.length < 4; i++) {
      G.partyUids.push(avail[i].uid);
      added++;
    }
    return { added: added, partyCount: G.partyUids.length };
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddRosterToolbarStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddRosterToolbarStyle';
    st.textContent =
      'body.dd-m5r37-onboarding #ddRosterToolbar{display:none!important;}' +
      '#ddRosterToolbar{margin:6px 0 10px;padding:8px 10px;border-radius:12px;background:rgba(22,19,40,0.92);border:1.5px solid rgba(148,163,184,0.35);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;}' +
      '#ddRosterToolbar .dd-rt-filters{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}' +
      '#ddRosterToolbar .dd-rt-chip{min-height:44px;padding:6px 11px;border-radius:10px;border:1px solid rgba(148,163,184,0.4);background:#1b1633;color:#cbd5e1;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;}' +
      '#ddRosterToolbar .dd-rt-chip.active{border-color:#fbbf24;background:rgba(251,191,36,0.2);color:#fef08a;}' +
      '#ddRosterToolbar .dd-rt-right{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}' +
      '#ddRosterSortSel{min-height:44px;padding:6px 10px;border-radius:10px;background:#1b1633;color:#e2e8f0;border:1px solid rgba(148,163,184,0.45);font-size:12px;font-weight:700;}' +
      '#btnRosterAutoFillSquad{min-height:44px;min-width:136px;padding:6px 12px;border-radius:10px;border:1.5px solid #34d399;background:linear-gradient(180deg,#065f46,#064e3b);color:#d1fae5;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;}' +
      '#btnRosterAutoFillSquad:disabled{opacity:0.45;cursor:not-allowed;}';
    document.head.appendChild(st);
  }

  function applyFilterAndSortDom(G, grid, filterMode, sortMode, getMaxHpFn) {
    if (!grid) return 0;
    var cards = Array.prototype.slice.call(grid.children);
    var byUid = Object.create(null);
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var marker = c.querySelector('[data-goto-guild]');
      var uid = (marker && marker.getAttribute('data-goto-guild')) || (G.roster[i] && G.roster[i].uid);
      if (uid) {
        c.dataset.rosterUid = uid;
        byUid[uid] = c;
      }
    }
    var visibleUids = computeFilteredSortedUids(G, filterMode, sortMode, getMaxHpFn);
    var visSet = new Set(visibleUids);
    for (var k = 0; k < cards.length; k++) {
      var u = cards[k].dataset.rosterUid;
      cards[k].style.display = (!u || visSet.has(u)) ? '' : 'none';
    }
    for (var j = 0; j < visibleUids.length; j++) {
      var el = byUid[visibleUids[j]];
      if (el) grid.appendChild(el);
    }
    return visibleUids.length;
  }

  function renderRosterToolbar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('rosterGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean((G && G.lang === 'en') || global.__DD_LANG__ === 'en');
    var filterMode = global._ddRosterFilter || 'all';
    var sortMode = global._ddRosterSort || 'default';

    var bar = document.getElementById('ddRosterToolbar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddRosterToolbar';
      grid.parentNode.insertBefore(bar, grid);
    }

    var restSet = new Set(Array.isArray(G.restingUids) ? G.restingUids : []);
    var partyLen = Array.isArray(G.partyUids) ? G.partyUids.length : 0;
    var availToFill = (G.roster || []).filter(function (h) {
      return !(G.partyUids || []).includes(h.uid) && !restSet.has(h.uid);
    }).length;
    var canFill = partyLen < 4 && availToFill > 0;
    var careCount = (G.roster || []).filter(function (h) { return heroNeedsCare(h, o.getHeroMaxHp); }).length;

    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', isEn ? 'Roster filter and sort toolbar' : '英雄筛选与排序工具栏');
    bar.dataset.filter = filterMode;
    bar.dataset.sort = sortMode;
    bar.innerHTML =
      '<div class="dd-rt-filters">' +
        '<button type="button" class="dd-rt-chip' + (filterMode === 'all' ? ' active' : '') + '" data-rt-filter="all" aria-pressed="' + (filterMode === 'all' ? 'true' : 'false') + '">' + (isEn ? 'All' : '全部') + ' (' + (G.roster || []).length + ')</button>' +
        '<button type="button" class="dd-rt-chip' + (filterMode === 'in_party' ? ' active' : '') + '" data-rt-filter="in_party" aria-pressed="' + (filterMode === 'in_party' ? 'true' : 'false') + '">🛡️ ' + (isEn ? 'Squad' : '出战中') + ' (' + partyLen + ')</button>' +
        '<button type="button" class="dd-rt-chip' + (filterMode === 'needs_care' ? ' active' : '') + '" data-rt-filter="needs_care" aria-pressed="' + (filterMode === 'needs_care' ? 'true' : 'false') + '">🩺 ' + (isEn ? 'Needs Care' : '伤病/高压') + ' (' + careCount + ')</button>' +
        '<button type="button" class="dd-rt-chip' + (filterMode === 'resting' ? ' active' : '') + '" data-rt-filter="resting" aria-pressed="' + (filterMode === 'resting' ? 'true' : 'false') + '">⛺ ' + (isEn ? 'Resting' : '休养中') + ' (' + restSet.size + ')</button>' +
      '</div>' +
      '<div class="dd-rt-right">' +
        '<select id="ddRosterSortSel" aria-label="' + (isEn ? 'Roster Sort' : '英雄排序') + '">' +
          '<option value="default"' + (sortMode === 'default' ? ' selected' : '') + '>' + (isEn ? 'Default Order' : '默认排序') + '</option>' +
          '<option value="level_desc"' + (sortMode === 'level_desc' ? ' selected' : '') + '>' + (isEn ? 'Level ↓' : '等级从高到低') + '</option>' +
          '<option value="stress_desc"' + (sortMode === 'stress_desc' ? ' selected' : '') + '>' + (isEn ? 'Stress ↓' : '压力从高到低') + '</option>' +
          '<option value="hp_asc"' + (sortMode === 'hp_asc' ? ' selected' : '') + '>' + (isEn ? 'HP% ↑' : '血量从低到高') + '</option>' +
        '</select>' +
        '<button type="button" id="btnRosterAutoFillSquad" aria-label="' + (isEn ? 'Auto-fill healthy squad' : '一键补齐健康小队') + '"' + (canFill ? '' : ' disabled') + '>' +
          (isEn ? ('⚡ Fill Squad (' + partyLen + '/4)') : ('⚡ 补齐健康小队 (' + partyLen + '/4)')) +
        '</button>' +
      '</div>';

    var visCount = applyFilterAndSortDom(G, grid, filterMode, sortMode, o.getHeroMaxHp);
    bar.dataset.visibleCount = String(visCount);

    bar.querySelectorAll('[data-rt-filter]').forEach(function (btn) {
      btn.onclick = function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.65 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        global._ddRosterFilter = btn.getAttribute('data-rt-filter') || 'all';
        renderRosterToolbar(G, o);
      };
    });
    var sel = document.getElementById('ddRosterSortSel');
    if (sel) {
      sel.onchange = function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.62, pitchMul: 1.05 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        global._ddRosterSort = sel.value || 'default';
        renderRosterToolbar(G, o);
      };
    }
    var fillBtn = document.getElementById('btnRosterAutoFillSquad');
    if (fillBtn) {
      fillBtn.onclick = function () {
        var res = autoFillHealthySquad(G, o.getHeroMaxHp);
        try {
          if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
            if (res && res.added > 0) global.DDAudioSfx.playSfx('equip', { gainScale: 0.8 });
            else global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.6 });
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (typeof o.onSquadFilled === 'function') o.onSquadFilled(res);
      };
    }
    return { visibleCount: visCount, careCount: careCount, canFill: canFill };
  }

  global.DDRosterFilterBar = {
    heroNeedsCare: heroNeedsCare,
    computeFilteredSortedUids: computeFilteredSortedUids,
    autoFillHealthySquad: autoFillHealthySquad,
    renderRosterToolbar: renderRosterToolbar,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_floor_intel_hud.js === */
/**
 * Overload: Chibi-Dungeon — M5_R58 Dungeon Floor Intel & Adjacent Room Quick-Travel Bar
 * Renders #ddFloorIntelStrip inside #fullMapModal showing live floor progress, remaining
 * Treasure/Campfire/Elite/Encounter/Special POIs, active floor affix, and >=44px mobile-friendly
 * adjacent room quick-travel buttons.
 * Zero MutationObserver, zero backdrop-filter, mobile-safe layout.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddFloorIntelHudStyles';
  var STRIP_ID = 'ddFloorIntelStrip';

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '#' + STRIP_ID + '{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:10px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.32);box-sizing:border-box;max-width:100%;}',
      '.dd-fi-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}',
      '.dd-fi-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:700;background:rgba(30,41,59,0.9);border:1px solid rgba(148,163,184,0.28);color:#e2e8f0;white-space:nowrap;}',
      '.dd-fi-chip.goal{color:#fde047;border-color:rgba(250,204,21,0.48);}',
      '.dd-fi-chip.done{color:#86efac;border-color:rgba(74,222,128,0.45);}',
      '.dd-fi-chip.treasure{color:#fbbf24;border-color:rgba(245,158,11,0.45);}',
      '.dd-fi-chip.camp{color:#4ade80;border-color:rgba(74,222,128,0.45);}',
      '.dd-fi-chip.elite{color:#fb7185;border-color:rgba(244,63,94,0.45);}',
      '.dd-fi-chip.special{color:#7dd3fc;border-color:rgba(56,189,248,0.4);}',
      '.dd-fi-chip.affix{color:#f5d0fe;border-color:rgba(192,132,252,0.45);background:rgba(88,28,135,0.35);}',
      '.dd-fi-adj-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}',
      '.dd-fi-adj-label{font-size:11px;font-weight:800;color:#cbd5e1;white-space:nowrap;}',
      '.dd-floor-adj-btn{display:inline-flex;align-items:center;gap:5px;min-height:44px;padding:6px 12px;border-radius:9px;border:1px solid rgba(74,222,128,0.52);background:rgba(20,83,45,0.48);color:#ecfdf5;font-size:12px;font-weight:800;cursor:pointer;box-sizing:border-box;white-space:nowrap;}',
      '.dd-floor-adj-btn:hover{background:rgba(22,101,52,0.75);}',
      '.dd-floor-adj-btn.visited{border-color:rgba(148,163,184,0.42);background:rgba(30,41,59,0.78);color:#cbd5e1;}'
    ].join('');
    document.head.appendChild(st);
  }

  var ROOM_TYPE_EN = {
    start: 'Entrance',
    entry: 'Entrance',
    entrance: 'Entrance',
    normal: 'Battle',
    battle: 'Battle',
    elite: 'Elite',
    treasure: 'Vault',
    camp: 'Campfire',
    curio: 'Curio',
    peddler: 'Peddler',
    boss: 'Boss',
    stairs: 'Stairs'
  };

  function getRoomLabel(r, en) {
    if (!r) return en ? 'Room' : '房间';
    if (en) {
      if (r.en && !/[\u4e00-\u9fff]/.test(r.en)) return r.en;
      if (r.en_name && !/[\u4e00-\u9fff]/.test(r.en_name)) return r.en_name;
      if (r.type && ROOM_TYPE_EN[r.type]) return ROOM_TYPE_EN[r.type];
      return 'Room ' + (r.id != null ? r.id : '');
    }
    return r.zh || ('房间 ' + (r.id != null ? r.id : ''));
  }

  function computeFloorIntel(exp) {
    var e = exp || {};
    var map = e.map || {};
    var rooms = Array.isArray(map.rooms) ? map.rooms : [];
    var corridors = Array.isArray(map.corridors) ? map.corridors : [];

    var visitedRooms = 0;
    var clearedRooms = 0;
    var counts = {
      treasure: { rem: 0, tot: 0 },
      camp:     { rem: 0, tot: 0 },
      elite:    { rem: 0, tot: 0 },
      normal:   { rem: 0, tot: 0 },
      special:  { rem: 0, tot: 0 }
    };
    var goal = null;
    var byId = {};

    for (var i = 0; i < rooms.length; i++) {
      var r = rooms[i];
      if (!r) continue;
      byId[r.id] = r;
      if (r.visited) visitedRooms++;
      if (r.cleared) clearedRooms++;
      var t = r.type;
      if (t === 'treasure' || t === 'camp' || t === 'elite' || t === 'normal') {
        counts[t].tot++;
        if (!r.cleared) counts[t].rem++;
      } else if (t === 'curio' || t === 'peddler') {
        counts.special.tot++;
        if (!r.cleared) counts.special.rem++;
      } else if (t === 'boss' || t === 'stairs') {
        goal = { id: r.id, type: t, cleared: !!r.cleared, visited: !!r.visited, zh: r.zh || '', icon: r.icon || (t === 'boss' ? '👑' : '⬇️') };
      }
    }

    var adjacentRooms = [];
    if (map.inRoom !== false && typeof map.roomId === 'number') {
      var seenAdj = {};
      for (var ci = 0; ci < corridors.length; ci++) {
        var c = corridors[ci];
        if (!c) continue;
        var nextId = null;
        if (c.from === map.roomId) nextId = c.to;
        else if (c.to === map.roomId) nextId = c.from;
        if (nextId !== null && !seenAdj[nextId] && byId[nextId]) {
          seenAdj[nextId] = true;
          var nr = byId[nextId];
          adjacentRooms.push({
            id: nr.id,
            type: nr.type,
            zh: nr.zh || ('Room ' + nr.id),
            en: nr.en || nr.en_name || '',
            icon: nr.icon || '🚪',
            visited: !!nr.visited,
            cleared: !!nr.cleared
          });
        }
      }
    }

    return {
      floor: Number(e.floor || 1),
      totalFloors: Number(e.totalFloors || 1),
      totalRooms: rooms.length,
      visitedRooms: visitedRooms,
      clearedRooms: clearedRooms,
      counts: counts,
      goal: goal,
      affix: map.affix || null,
      inRoom: map.inRoom !== false,
      curRoomId: typeof map.roomId === 'number' ? map.roomId : 0,
      adjacentRooms: adjacentRooms
    };
  }

  function renderFloorIntelHtml(exp, isEn) {
    var en = !!isEn;
    var intel = computeFloorIntel(exp);

    var topChips = [
      '<span class="dd-fi-chip">' + (en
        ? ('Floor ' + intel.floor + '/' + intel.totalFloors + ' · Cleared ' + intel.clearedRooms + '/' + intel.totalRooms)
        : ('第 ' + intel.floor + '/' + intel.totalFloors + ' 层 · 已清 ' + intel.clearedRooms + '/' + intel.totalRooms + ' 房')) + '</span>'
    ];
    if (intel.goal) {
      var goalText;
      if (intel.goal.type === 'boss') {
        goalText = intel.goal.cleared
          ? (en ? '✅ Boss Defeated' : '✅ 首领已讨伐')
          : (en ? '👑 Boss Active' : '👑 首领待讨伐');
      } else {
        goalText = intel.goal.cleared
          ? (en ? '✅ Stairs Reached' : '✅ 阶梯已开启')
          : (en ? '⬇️ Stairs Ahead' : '⬇️ 下层阶梯待抵达');
      }
      topChips.push('<span class="dd-fi-chip ' + (intel.goal.cleared ? 'done' : 'goal') + '">' + escHtml(goalText) + '</span>');
    }
    if (intel.affix && (intel.affix.zh || intel.affix.en)) {
      var afName = en ? (intel.affix.en || intel.affix.nameEn || intel.affix.id || 'Floor Affix') : (intel.affix.zh || intel.affix.en);
      var afDesc = en ? (intel.affix.descEn || intel.affix.desc || '') : (intel.affix.desc || '');
      topChips.push('<span class="dd-fi-chip affix" title="' + escHtml(afDesc) + '">' + escHtml(afName) + '</span>');
    }

    var poiChips = [
      { cls: 'treasure', ico: '🎁', zh: '宝库', en: 'Vault', c: intel.counts.treasure },
      { cls: 'camp',     ico: '🏕️', zh: '篝火', en: 'Camp',  c: intel.counts.camp },
      { cls: 'elite',    ico: '💀', zh: '精英', en: 'Elite', c: intel.counts.elite },
      { cls: '',         ico: '⚔️', zh: '遭遇', en: 'Fight', c: intel.counts.normal },
      { cls: 'special',  ico: '🏛️', zh: '奇遇/游商', en: 'Curio/Shop', c: intel.counts.special }
    ].filter(function (p) { return p.c && p.c.tot > 0; }).map(function (p) {
      var done = p.c.rem === 0;
      var lbl = en
        ? (p.ico + ' ' + p.en + ' ' + p.c.rem + '/' + p.c.tot)
        : (p.ico + ' ' + p.zh + (done ? ' 已清' : (' 剩 ' + p.c.rem + '/' + p.c.tot)));
      return '<span class="dd-fi-chip ' + (done ? 'done' : p.cls) + '">' + escHtml(lbl) + '</span>';
    });

    var adjHtml = '';
    if (intel.adjacentRooms.length) {
      var btns = intel.adjacentRooms.map(function (r) {
        var tag = r.cleared ? (en ? 'Cleared' : '已清') : (r.visited ? (en ? 'Visited' : '已探') : (en ? 'New' : '未探'));
        var arrow = r.visited ? '↩' : '➡';
        var rLbl = getRoomLabel(r, en);
        var btnAria = en ? ('Quick move to ' + rLbl + ' (' + tag + ')') : ('快速前往' + rLbl + '（' + tag + '）');
        return '<button type="button" class="dd-floor-adj-btn' + (r.visited ? ' visited' : '') + '" data-intel-room="' + r.id + '" aria-label="' + escHtml(btnAria) + '">' +
          arrow + ' ' + escHtml(r.icon) + ' ' + escHtml(rLbl) + ' (' + escHtml(tag) + ')' +
        '</button>';
      }).join('');
      adjHtml = '<div class="dd-fi-adj-row"><span class="dd-fi-adj-label">' + (en ? 'Quick Move:' : '相邻直达：') + '</span>' + btns + '</div>';
    }

    return (
      '<div class="dd-fi-row">' + topChips.join('') + '</div>' +
      (poiChips.length ? '<div class="dd-fi-row">' + poiChips.join('') + '</div>' : '') +
      adjHtml
    );
  }

  function mountFloorIntel(exp, isEn, onSelectRoom) {
    if (typeof document === 'undefined') return false;
    var modal = document.getElementById('fullMapModal');
    var svg = document.getElementById('fullMapSvg');
    if (!modal || !svg || !svg.parentNode || !svg.parentNode.parentNode) return false;
    injectStyles();

    var box = svg.parentNode.parentNode;
    var strip = document.getElementById(STRIP_ID);
    if (!strip) {
      strip = document.createElement('div');
      strip.id = STRIP_ID;
      box.insertBefore(strip, svg.parentNode);
    }
    strip.setAttribute('role', 'region');
    strip.setAttribute('aria-label', isEn ? 'Floor intel and adjacent room quick travel' : '楼层情报与相邻房间直达');
    strip.innerHTML = renderFloorIntelHtml(exp, isEn);

    if (typeof onSelectRoom === 'function') {
      var btns = strip.querySelectorAll('[data-intel-room]');
      for (var i = 0; i < btns.length; i++) {
        (function (btn) {
          btn.onclick = function () {
            var rid = Number(btn.getAttribute('data-intel-room'));
            if (!isNaN(rid)) {
              try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('door_open', { gainScale: 0.72 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
              onSelectRoom(rid);
            }
          };
        })(btns[i]);
      }
    }
    return true;
  }

  global.DDFloorIntelHud = {
    version: 'm5_r58',
    computeFloorIntel: computeFloorIntel,
    renderFloorIntelHtml: renderFloorIntelHtml,
    mountFloorIntel: mountFloorIntel
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_supply_triage_bar.js === */
/**
 * Overload: Chibi-Dungeon — M5_R59 Dungeon Supply Target Selector & Smart Triage Strip
 * Mounts #ddSupplyTriageBar at the top of #cPaneSupplies so players can 1-tap select
 * which hero receives Food/Bandage/Antivenom/HolyWater directly inside the Bag tab,
 * with live HP%/Stress/DoT indicators and smart highlight on urgently needed supplies.
 * Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddSupplyTriageBarStyles';
  var BAR_ID = 'ddSupplyTriageBar';

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '#' + BAR_ID + '{grid-column:1 / -1;display:flex;flex-direction:column;gap:5px;padding:7px 8px;border-radius:8px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.3);box-sizing:border-box;max-width:100%;}',
      '.dd-sup-triage-heroes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;width:100%;box-sizing:border-box;}',
      '.dd-sup-hero-pill{display:flex;flex-direction:column;justify-content:center;gap:2px;min-height:44px;padding:4px 7px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:rgba(30,41,59,0.84);color:#e2e8f0;font-size:11px;text-align:left;cursor:pointer;box-sizing:border-box;min-width:0;}',
      '.dd-sup-hero-pill.active{border-color:#facc15;background:rgba(113,63,18,0.45);box-shadow:0 0 0 1px rgba(250,204,21,0.32);}',
      '.dd-sup-hero-pill.urgent{border-color:rgba(248,113,113,0.62);}',
      '.dd-sup-hero-pill.active.urgent{border-color:#facc15;}',
      '.dd-sup-hero-top{display:flex;align-items:center;justify-content:space-between;gap:4px;font-weight:800;white-space:nowrap;overflow:hidden;}',
      '.dd-sup-hero-nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dd-sup-hero-meta{display:flex;align-items:center;gap:5px;font-size:10px;color:#cbd5e1;white-space:nowrap;}',
      '.dd-sup-hp-low{color:#fca5a5;font-weight:800;}',
      '.dd-sup-hp-ok{color:#86efac;font-weight:700;}',
      '.dd-sup-stress-hi{color:#f5d0fe;font-weight:800;}',
      '.dd-sup-triage-hint{font-size:11px;font-weight:700;color:#fde68a;line-height:1.35;}',
      '.dd-sup-triage-hint.ok{color:#86efac;}',
      '#cPaneSupplies .supply-item.dd-sup-recommended{border-color:#facc15 !important;box-shadow:0 0 0 1px rgba(250,204,21,0.45),inset 0 0 10px rgba(250,204,21,0.14) !important;}'
    ].join('');
    document.head.appendChild(st);
  }

  function hasStatus(hero, keys) {
    if (!hero) return false;
    var st = hero.statuses || hero.status || hero.effects || null;
    if (!st) return false;
    if (Array.isArray(st)) {
      for (var i = 0; i < st.length; i++) {
        var item = st[i];
        var k = String((item && (item.id || item.type || item.key)) || item || '').toLowerCase();
        for (var j = 0; j < keys.length; j++) {
          if (k.indexOf(keys[j]) !== -1) return true;
        }
      }
      return false;
    }
    if (typeof st === 'object') {
      for (var j2 = 0; j2 < keys.length; j2++) {
        var val = st[keys[j2]];
        if (val && ((typeof val === 'number' && val > 0) || (typeof val === 'object' && (val.stacks > 0 || val.turns > 0)))) {
          return true;
        }
      }
    }
    return false;
  }

  function computeSupplyTriage(exp, heroes, selectedUid, getHeroMaxHpFn) {
    var e = exp || {};
    var sup = e.supplies || {};
    var list = Array.isArray(heroes) ? heroes.filter(function (h) { return h && !h.dead && Number(h.hp) > 0; }) : [];
    var rows = list.map(function (h) {
      var uid = h.rosterUid || h.uid || '';
      var maxHp = Math.max(1, Number(h.maxHp || (typeof getHeroMaxHpFn === 'function' ? getHeroMaxHpFn(h) : 100) || 100));
      var hp = Math.max(0, Math.min(maxHp, Math.round(Number(h.hp || 0))));
      var hpPct = Math.round((hp / maxHp) * 100);
      var stress = Math.max(0, Math.round(Number(h.stress || 0)));
      var bleed = hasStatus(h, ['bleed']);
      var poisonOrBurn = hasStatus(h, ['blight', 'poison', 'burn']);
      var urgent = bleed || poisonOrBurn || hpPct < 70 || stress >= 60;
      var hDef = (global && global.DD_HERO_BY_ID && (global.DD_HERO_BY_ID[h.heroId] || global.DD_HERO_BY_ID[h.id])) || null;
      var fullName = String((hDef && (hDef.zh_name || hDef.zh || hDef.name)) || h.zh_name || h.zh || h.name || h.heroId || h.id || 'Hero');
      var shortName = fullName;
      var shortNameEn = String((hDef && (hDef.en_name || hDef.en)) || h.en_name || h.en || fullName);
      return {
        uid: uid,
        name: fullName,
        shortName: shortName,
        shortNameEn: shortNameEn,
        hp: hp,
        maxHp: maxHp,
        hpPct: hpPct,
        stress: stress,
        bleed: bleed,
        poisonOrBurn: poisonOrBurn,
        urgent: urgent
      };
    });

    var activeRow = null;
    if (selectedUid) {
      activeRow = rows.find(function (r) { return r.uid === selectedUid; }) || null;
    }
    if (!activeRow) {
      activeRow = rows.find(function (r) { return r.urgent; }) || rows[0] || null;
    }
    var activeUid = activeRow ? activeRow.uid : '';

    var rec = [];
    var reasonsZh = [];
    var reasonsEn = [];
    var torchVal = Number(e.torch != null ? e.torch : 100);
    if (torchVal < 55 && Number(sup.torch || 0) > 0) {
      rec.push('torch');
      reasonsZh.push('火把(光照' + Math.round(torchVal) + ')');
      reasonsEn.push('Torch(' + Math.round(torchVal) + ')');
    }
    if (activeRow) {
      if (activeRow.bleed && Number(sup.bandage || 0) > 0) {
        rec.push('bandage');
        reasonsZh.push('绷带(' + activeRow.shortName + '流血)');
        reasonsEn.push('Bandage(' + activeRow.shortNameEn + ' Bleed)');
      }
      if (activeRow.poisonOrBurn && Number(sup.antivenom || 0) > 0) {
        rec.push('antivenom');
        reasonsZh.push('解毒剂(' + activeRow.shortName + '毒/灼)');
        reasonsEn.push('Antivenom(' + activeRow.shortNameEn + ' DoT)');
      }
      if (activeRow.hpPct < 75 && Number(sup.food || 0) > 0) {
        rec.push('food');
        reasonsZh.push('食物(' + activeRow.shortName + ' 生命 ' + activeRow.hpPct + '%)');
        reasonsEn.push('Food(' + activeRow.shortNameEn + ' ' + activeRow.hpPct + '%)');
      }
      if (activeRow.stress >= 55 && Number(sup.holywater || 0) > 0) {
        rec.push('holywater');
        reasonsZh.push('圣水(' + activeRow.shortName + ' 压力' + activeRow.stress + ')');
        reasonsEn.push('HolyWater(' + activeRow.shortNameEn + ' Str ' + activeRow.stress + ')');
      }
    }
    if (rows.length > 0 && Number(sup.herbs || 0) > 0) {
      var avgStress = rows.reduce(function (s, r) { return s + r.stress; }, 0) / rows.length;
      if (avgStress >= 45) {
        rec.push('herbs');
        reasonsZh.push('药草(全队均压' + Math.round(avgStress) + ')');
        reasonsEn.push('Herbs(Avg Str ' + Math.round(avgStress) + ')');
      }
    }

    return {
      activeUid: activeUid,
      heroes: rows,
      recommendedSupIds: rec,
      hintZh: reasonsZh.length
        ? ('推荐补给：' + reasonsZh.slice(0, 2).join(' · '))
        : ('目标：' + (activeRow ? activeRow.shortName : '全队') + '（点上方头像可切补给对象）'),
      hintEn: reasonsEn.length
        ? ('Suggested: ' + reasonsEn.slice(0, 2).join(' · '))
        : ('Target: ' + (activeRow ? activeRow.shortNameEn : 'Party') + ' (tap hero to switch)')
    };
  }

  function renderTriageBarHtml(triage, isEn) {
    var en = !!isEn;
    var pillsHtml = (triage.heroes || []).map(function (h) {
      var isAct = h.uid === triage.activeUid;
      var flags = (h.bleed ? '[血]' : '') + (h.poisonOrBurn ? '[毒]' : '');
      var hpCls = h.hpPct < 70 ? 'dd-sup-hp-low' : 'dd-sup-hp-ok';
      var stCls = h.stress >= 55 ? 'dd-sup-stress-hi' : '';
      var dispName = en ? (h.shortNameEn || h.shortName) : h.shortName;
      var pillAria = en
        ? ('Select supply target: ' + dispName + ' (HP ' + h.hpPct + '%, Stress ' + h.stress + ')')
        : ('选择补给目标：' + dispName + '（生命 ' + h.hpPct + '%，压力 ' + h.stress + '）');
      return (
        '<button type="button" class="dd-sup-hero-pill' + (isAct ? ' active' : '') + (h.urgent ? ' urgent' : '') + '" data-sup-hero="' + escHtml(h.uid) + '" aria-pressed="' + (isAct ? 'true' : 'false') + '" aria-label="' + escHtml(pillAria) + '">' +
          '<div class="dd-sup-hero-top">' +
            '<span class="dd-sup-hero-nm">' + (isAct ? '▸ ' : '') + escHtml(dispName) + '</span>' +
            '<span>' + flags + '</span>' +
          '</div>' +
          '<div class="dd-sup-hero-meta">' +
            '<span class="' + hpCls + '">HP ' + h.hpPct + '%</span>' +
            '<span class="' + stCls + '">' + (en ? 'STR ' : '压') + h.stress + '</span>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    var hasRec = triage.recommendedSupIds && triage.recommendedSupIds.length > 0;
    return (
      '<div id="' + BAR_ID + '" role="region" aria-label="' + escHtml(en ? 'Supply target selector' : '补给对象选择条') + '">' +
        (pillsHtml ? '<div class="dd-sup-triage-heroes">' + pillsHtml + '</div>' : '') +
        '<div id="ddSupplyTriageHint" class="dd-sup-triage-hint' + (hasRec ? '' : ' ok') + '">' +
          escHtml(en ? triage.hintEn : triage.hintZh) +
        '</div>' +
      '</div>'
    );
  }

  function mountSupplyTriage(supEl, exp, heroes, selectedUid, getHeroMaxHpFn, isEn, onSelectHero) {
    if (typeof document === 'undefined' || !supEl) return null;
    injectStyles();
    var triage = computeSupplyTriage(exp, heroes, selectedUid, getHeroMaxHpFn);
    var oldBar = document.getElementById(BAR_ID);
    if (oldBar && oldBar.parentNode) oldBar.parentNode.removeChild(oldBar);

    var wrap = document.createElement('div');
    wrap.innerHTML = renderTriageBarHtml(triage, isEn);
    var barNode = wrap.firstElementChild;
    if (barNode) {
      supEl.insertBefore(barNode, supEl.firstChild);
      if (typeof onSelectHero === 'function') {
        var btns = barNode.querySelectorAll('[data-sup-hero]');
        for (var i = 0; i < btns.length; i++) {
          (function (btn) {
            btn.onclick = function () {
              var uid = btn.getAttribute('data-sup-hero');
              if (uid) {
                try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.68, pitchMul: 1.04 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
                onSelectHero(uid);
              }
            };
          })(btns[i]);
        }
      }
    }

    var recSet = {};
    for (var ri = 0; ri < triage.recommendedSupIds.length; ri++) {
      recSet[triage.recommendedSupIds[ri]] = true;
    }
    var items = supEl.querySelectorAll('[data-sup]');
    for (var si = 0; si < items.length; si++) {
      var sid = items[si].getAttribute('data-sup');
      if (recSet[sid]) items[si].classList.add('dd-sup-recommended');
      else items[si].classList.remove('dd-sup-recommended');
    }
    return triage;
  }

  global.DDSupplyTriageBar = {
    version: 'm5_r59',
    computeSupplyTriage: computeSupplyTriage,
    renderTriageBarHtml: renderTriageBarHtml,
    mountSupplyTriage: mountSupplyTriage
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_region_card_intel.js === */
/* M5_R62: Expedition 7-Region Card Boss, Set-Drop & Torch-Drain Tactical Intel
 * Enriches each region card inside #regionMapGrid with:
 *   1. Recommended difficulty tier badge (live-compared against #mapDiffSelect)
 *   2. Exact torch drain modifier (+15%, -10%, standard)
 *   3. Owned gear collection count for that region (vault + equipped + crafted)
 *   4. Regional Boss lineup preview (top 3 bosses + total count)
 *   5. Regional exclusive Equipment Sets (3 sets per region with element icon & hover tooltip)
 * Zero backdrop-filter, zero MutationObserver, 100% pure-function unit-testable.
 */
(function (root) {
  'use strict';

  var TIER_LABELS = {
    zh: { apprentice: '见习', veteran: '老兵', champion: '冠军', darkest: '极暗' },
    en: { apprentice: 'Apprentice', veteran: 'Veteran', champion: 'Champion', darkest: 'Darkest' },
  };
  var TIER_ORDER = { apprentice: 0, veteran: 1, champion: 2, darkest: 3 };
  var ELEM_ICONS = {
    freeze: '❄️',
    burn: '🔥',
    poison: '☠️',
    bleed: '🩸',
    shock: '⚡',
    void: '🌀',
    sunder: '💥',
    curse: '🕯️',
    holy: '✨',
  };

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolveItemRegion(itemOrId, equipById) {
    if (!itemOrId) return '';
    if (typeof itemOrId === 'string') {
      var ref = equipById && equipById[itemOrId];
      return ref ? (ref.region || ref.regionId || '') : '';
    }
    if (typeof itemOrId === 'object') {
      if (itemOrId.region) return itemOrId.region;
      if (itemOrId.regionId) return itemOrId.regionId;
      if (itemOrId.id && equipById && equipById[itemOrId.id]) {
        return equipById[itemOrId.id].region || equipById[itemOrId.id].regionId || '';
      }
    }
    return '';
  }

  function countOwnedRegionGear(state, regionId, equipById) {
    if (!state || !regionId) return 0;
    var count = 0;
    var seenCrafted = {};
    if (Array.isArray(state.vault)) {
      for (var i = 0; i < state.vault.length; i++) {
        var v = state.vault[i];
        if (resolveItemRegion(v, equipById) === regionId) count++;
        if (v && typeof v === 'string' && v.indexOf('crafted_') === 0) seenCrafted[v] = true;
      }
    }
    if (Array.isArray(state.roster)) {
      for (var r = 0; r < state.roster.length; r++) {
        var h = state.roster[r];
        var hEq = (h && h.equipment && typeof h.equipment === 'object') ? h.equipment : ((h && h.equip && typeof h.equip === 'object') ? h.equip : null);
        if (!hEq) continue;
        var keys = Object.keys(hEq);
        for (var k = 0; k < keys.length; k++) {
          var eqVal = hEq[keys[k]];
          if (!eqVal) continue;
          if (resolveItemRegion(eqVal, equipById) === regionId) count++;
          if (typeof eqVal === 'string' && eqVal.indexOf('crafted_') === 0) seenCrafted[eqVal] = true;
        }
      }
    }
    if (Array.isArray(state.craftedItems)) {
      for (var c = 0; c < state.craftedItems.length; c++) {
        var ci = state.craftedItems[c];
        if (!ci || !ci.id || seenCrafted[ci.id]) continue;
        if (resolveItemRegion(ci, equipById) === regionId) count++;
      }
    }
    return count;
  }

  function computeRegionIntel(region, ctx) {
    ctx = ctx || {};
    var lang = (ctx.lang === 'en' || (ctx.state && ctx.state.lang === 'en')) ? 'en' : 'zh';
    var recTier = (region && region.recommendedTier) || 'apprentice';
    var selDiff = ctx.selectedDiffId || 'apprentice';
    var recOrd = TIER_ORDER[recTier] != null ? TIER_ORDER[recTier] : 0;
    var selOrd = TIER_ORDER[selDiff] != null ? TIER_ORDER[selDiff] : 0;
    var tierMatch = selOrd === recOrd ? 'match' : (selOrd > recOrd ? 'over' : 'under');

    var torchMod = Number(region && region.torchDrainMod);
    if (!isFinite(torchMod) || torchMod <= 0) torchMod = 1;
    var torchDrainPct = Math.round((torchMod - 1) * 100);

    var bosses = Array.isArray(region && region.bosses) ? region.bosses : [];
    var mById = (ctx.monsterById && typeof ctx.monsterById === 'object') ? ctx.monsterById : ((root && root.DD_MONSTER_BY_ID) || null);
    if (!mById && root && Array.isArray(root.DD_MONSTERS)) {
      mById = {};
      for (var mi = 0; mi < root.DD_MONSTERS.length; mi++) {
        var mm = root.DD_MONSTERS[mi];
        if (mm && mm.id) mById[mm.id] = mm;
      }
    }
    var bossNames = [];
    for (var i = 0; i < Math.min(3, bosses.length); i++) {
      var b = bosses[i];
      var mRef = (mById && b && b.id && Object.prototype.hasOwnProperty.call(mById, b.id)) ? mById[b.id] : null;
      var enBoss = (b && b.en_name) || (mRef && mRef.en_name) || '';
      var bn = lang === 'en' ? (enBoss || b.zh_name || b.id) : (b.zh_name || enBoss || b.id);
      if (bn) bossNames.push(bn);
    }

    var allSets = Array.isArray(ctx.sets) ? ctx.sets : [];
    var regionSets = [];
    for (var s = 0; s < allSets.length; s++) {
      var st = allSets[s];
      if (!st || (st.region !== region.id && st.regionId !== region.id)) continue;
      regionSets.push({
        id: st.id,
        zh: st.zh || st.en || st.id,
        en: st.en || st.nameEn || st.zh || st.id,
        elem: st.elem || '',
        elemIcon: ELEM_ICONS[st.elem] || '✨',
        desc: st.desc || '',
        descEn: st.descEn || '',
        setProcZh: (st.setProc && st.setProc.zh) ? st.setProc.zh : '',
        setProcEn: (st.setProc && st.setProc.en) ? st.setProc.en : '',
      });
    }

    var ownedGear = countOwnedRegionGear(ctx.state, region && region.id, ctx.equipById);
    var recLabel = (TIER_LABELS[lang] && TIER_LABELS[lang][recTier]) || recTier;

    return {
      regionId: region ? region.id : '',
      recommendedTier: recTier,
      recommendedTierLabel: recLabel,
      selectedDiffId: selDiff,
      tierMatch: tierMatch,
      torchDrainMod: torchMod,
      torchDrainPct: torchDrainPct,
      bossNames: bossNames,
      bossTotal: bosses.length,
      regionSets: regionSets,
      ownedRegionGearCount: ownedGear,
    };
  }

  function buildRegionIntelHtml(intel, lang) {
    var en = lang === 'en';
    var tierCls = intel.tierMatch === 'match'
      ? 'dd-ri-tier-match'
      : (intel.tierMatch === 'under' ? 'dd-ri-tier-warn' : 'dd-ri-tier-easy');
    var tierNote = intel.tierMatch === 'match'
      ? (en ? 'Matched' : '难度契合')
      : (intel.tierMatch === 'under'
        ? (en ? 'Under-tiered' : '建议提升难度')
        : (en ? 'Higher Diff' : '越级挑战'));
    var torchText = intel.torchDrainPct === 0
      ? (en ? '🔥 Torch Std' : '🔥 标准火把')
      : (intel.torchDrainPct > 0
        ? (en ? ('🔥 Torch +' + intel.torchDrainPct + '%') : ('🔥 火把消耗 +' + intel.torchDrainPct + '%'))
        : (en ? ('🔥 Torch ' + intel.torchDrainPct + '%') : ('🔥 火把消耗 ' + intel.torchDrainPct + '%')));
    var torchCls = intel.torchDrainPct > 0 ? 'dd-ri-torch-hi' : (intel.torchDrainPct < 0 ? 'dd-ri-torch-lo' : '');
    var gearText = en
      ? ('📦 Owned ' + intel.ownedRegionGearCount)
      : ('📦 已收装备 ' + intel.ownedRegionGearCount + ' 件');

    var bossLine = '';
    if (intel.bossNames.length > 0) {
      var moreTxt = intel.bossTotal > intel.bossNames.length
        ? (en ? (' +' + (intel.bossTotal - intel.bossNames.length)) : (' 等共' + intel.bossTotal + '位'))
        : '';
      bossLine =
        '<div class="dd-ri-row dd-ri-boss">' +
          '<span class="dd-ri-lbl">' + (en ? '👑 Bosses: ' : '👑 镇守首领：') + '</span>' +
          '<span class="dd-ri-val">' + escHtml(intel.bossNames.join(' · ') + moreTxt) + '</span>' +
        '</div>';
    }

    var setsLine = '';
    if (intel.regionSets.length > 0) {
      var pills = intel.regionSets.map(function (st) {
        var label = en ? (st.en || st.zh) : st.zh;
        var tip = en ? (st.descEn || st.setProcEn || label) : (st.desc || st.setProcZh || st.zh);
        return '<button type="button" class="dd-ri-set-pill dd-ri-set-btn" data-ri-set-id="' + escHtml(st.id || '') + '" title="' + escHtml(tip) + '">' +
          st.elemIcon + ' ' + escHtml(label) +
        '</button>';
      }).join('');
      setsLine =
        '<div class="dd-ri-row dd-ri-sets">' +
          '<span class="dd-ri-lbl">' + (RC_SVG.gift + (en ? 'Sets: ' : '专属套装：')) + '</span>' +
          '<span class="dd-ri-set-list">' + pills + '</span>' +
        '</div>';
    }

    var bossDropCount = (typeof root !== 'undefined' && Array.isArray(root.DD_EQUIPMENT))
      ? root.DD_EQUIPMENT.filter(function (e) { return e && e.region === intel.regionId && e.dropSource === 'boss'; }).length
      : 20;
    var bossDropsBtn =
      '<div class="dd-ri-row dd-ri-boss-drops-row">' +
        '<button type="button" class="dd-ri-boss-drops-btn" data-ri-boss-drops="' + escHtml(intel.regionId) + '">' +
          (RC_SVG.crown + (en ? ('Boss Unique Drops (' + bossDropCount + ') ▸') : ('Boss 专属掉落 (' + bossDropCount + ' 件) ▸'))) +
        '</button>' +
      '</div>';

    return (
      '<div class="dd-reg-intel-block" data-region-intel="' + escHtml(intel.regionId) + '">' +
        '<div class="dd-ri-badges">' +
          '<span class="dd-ri-pill ' + tierCls + '">' + (en ? 'Rec: ' : '推荐：') + escHtml(intel.recommendedTierLabel) + ' · ' + tierNote + '</span>' +
          '<span class="dd-ri-pill ' + torchCls + '">' + torchText + '</span>' +
          '<span class="dd-ri-pill">' + gearText + '</span>' +
        '</div>' +
        bossLine +
        setsLine +
        bossDropsBtn +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddRegionCardIntelStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddRegionCardIntelStyles';
    st.textContent = [
      '.dd-reg-intel-block{margin:8px 0 6px;padding:7px 9px;background:rgba(20,16,34,0.92);border:1px solid rgba(138,112,174,0.45);border-radius:10px;display:flex;flex-direction:column;gap:5px;font-size:11.5px;line-height:1.4;color:#e6ddf3;}',
      '.dd-ri-badges{display:flex;flex-wrap:wrap;gap:5px;align-items:center;}',
      '.dd-ri-pill{display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(48,39,74,0.95);border:1px solid rgba(154,132,190,0.45);color:#efe6ff;white-space:nowrap;}',
      '.dd-ri-tier-match{background:rgba(24,78,56,0.92);border-color:rgba(92,214,158,0.65);color:#c7ffe3;}',
      '.dd-ri-tier-warn{background:rgba(88,58,20,0.92);border-color:rgba(245,190,82,0.65);color:#ffe4a6;}',
      '.dd-ri-tier-easy{background:rgba(32,56,94,0.92);border-color:rgba(116,174,245,0.65);color:#d1e7ff;}',
      '.dd-ri-torch-hi{background:rgba(94,36,28,0.92);border-color:rgba(235,120,96,0.6);color:#ffd0c4;}',
      '.dd-ri-torch-lo{background:rgba(26,70,62,0.92);border-color:rgba(98,210,185,0.55);color:#c7fff0;}',
      '.dd-ri-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px;}',
      '.dd-ri-lbl{color:#bfaee0;font-weight:700;white-space:nowrap;}',
      '.dd-ri-val{color:#f5ebd4;}',
      '.dd-ri-set-list{display:inline-flex;flex-wrap:wrap;gap:4px;}',
      '.dd-ri-set-pill{display:inline-flex;align-items:center;padding:2px 7px;border-radius:6px;background:rgba(62,46,96,0.92);border:1px solid rgba(212,175,92,0.52);color:#ffeab8;font-size:11px;font-weight:700;cursor:pointer;transition:transform .12s,border-color .12s,background .12s;}',
      '.dd-ri-set-btn:hover{background:rgba(92,66,138,0.98);border-color:#fde047;transform:translateY(-1px);}',
      '.dd-ri-boss-drops-row{margin-top:2px;}',
      '.dd-ri-boss-drops-btn{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:8px;background:linear-gradient(135deg,rgba(120,44,44,0.92),rgba(78,32,94,0.94));border:1px solid rgba(250,204,21,0.68);color:#fef08a;font-size:11.5px;font-weight:800;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.35);transition:transform .12s,filter .12s;}',
      '.dd-ri-boss-drops-btn:hover{filter:brightness(1.12);transform:translateY(-1px);}',
      '.dd-bd-modal-mask{position:fixed;inset:0;z-index:10050;background:rgba(8,6,16,0.82);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;}',
      '.dd-bd-modal-box{width:min(960px,100%);max-height:88vh;display:flex;flex-direction:column;background:#161126;border:2px solid #b88b3a;border-radius:14px;box-shadow:0 16px 48px rgba(0,0,0,0.75);color:#efe8ff;overflow:hidden;}',
      '.dd-bd-modal-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;background:linear-gradient(90deg,#25193f,#1b132e);border-bottom:1px solid rgba(212,175,92,0.4);}',
      '.dd-bd-modal-title{font-size:15px;font-weight:900;color:#ffe799;line-height:1.3;}',
      '.dd-bd-close-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:36px;min-height:36px;padding:4px 10px;border-radius:8px;background:#7f1d1d;border:1px solid #f87171;color:#fff;font-size:12px;font-weight:800;cursor:pointer;flex-shrink:0;}',
      '.dd-bd-filter-bar{display:flex;flex-wrap:wrap;gap:6px;padding:9px 14px;background:#120d20;border-bottom:1px solid rgba(138,112,174,0.28);}',
      '.dd-bd-fbtn{padding:5px 11px;min-height:34px;border-radius:999px;background:#261d3e;border:1px solid rgba(167,139,250,0.4);color:#ddd6fe;font-size:12px;font-weight:800;cursor:pointer;}',
      '.dd-bd-fbtn.active{background:#6d28d9;border-color:#fde047;color:#fef08a;}',
      '.dd-bd-grid{padding:12px 14px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:10px;-webkit-overflow-scrolling:touch;}',
      '.dd-bd-card{background:rgba(28,22,46,0.96);border:1.5px solid rgba(168,139,250,0.38);border-radius:11px;padding:10px 11px;display:flex;flex-direction:column;gap:6px;}',
      '.dd-bd-card.is-mythic{border-color:rgba(250,204,21,0.72);background:linear-gradient(160deg,rgba(44,24,52,0.96),rgba(24,18,40,0.98));}',
      '.dd-bd-card.is-legendary{border-color:rgba(251,146,60,0.62);}',
      '.dd-bd-card-top{display:flex;align-items:center;gap:9px;}',
      '.dd-bd-icon{width:42px;height:42px;border-radius:9px;flex-shrink:0;object-fit:contain;background:#0f0b1c;border:1px solid rgba(255,255,255,0.16);}',
      '.dd-bd-name{font-size:13px;font-weight:900;color:#fef3c7;line-height:1.25;}',
      '.dd-bd-meta{display:flex;flex-wrap:wrap;gap:4px;margin-top:2px;font-size:10.5px;}',
      '.dd-bd-tag{padding:1px 6px;border-radius:5px;font-weight:800;}',
      '.dd-bd-tag.mythic{background:rgba(234,179,8,0.22);color:#fde047;border:1px solid rgba(250,204,21,0.55);}',
      '.dd-bd-tag.legendary{background:rgba(249,115,22,0.22);color:#fdba74;border:1px solid rgba(251,146,60,0.55);}',
      '.dd-bd-tag.slot{background:rgba(56,189,248,0.16);color:#bae6fd;border:1px solid rgba(56,189,248,0.38);}',
      '.dd-bd-stats{display:flex;flex-wrap:wrap;gap:4px;}',
      '.dd-bd-stat{padding:2px 6px;border-radius:5px;font-size:11px;font-weight:800;}',
      '.dd-bd-stat.pos{background:rgba(34,197,94,0.16);color:#bbf7d0;border:1px solid rgba(74,222,128,0.42);}',
      '.dd-bd-stat.neg{background:rgba(220,38,38,0.2);color:#fecaca;border:1px solid rgba(248,113,113,0.52);}',
      '.dd-bd-imp{font-size:11.5px;color:#c4b5fd;background:rgba(88,28,135,0.24);border-left:2.5px solid #a855f7;padding:4px 7px;border-radius:4px;line-height:1.35;}',
      '.dd-bd-mech{font-size:11.5px;color:#fef08a;background:rgba(146,64,14,0.24);border-left:2.5px solid #f59e0b;padding:4px 7px;border-radius:4px;line-height:1.38;}',
      '@media (max-width:520px){.dd-reg-intel-block{padding:6px 8px;font-size:11px;}.dd-ri-pill,.dd-ri-set-pill{font-size:10.5px;}.dd-bd-modal-box{max-height:92vh;}.dd-bd-grid{grid-template-columns:1fr;padding:9px 10px;}}',
    ].join('');
    document.head.appendChild(st);
  }

  function enhanceRegionCards(state, opts) {
    if (typeof document === 'undefined') return 0;
    opts = opts || {};
    var grid = document.getElementById('regionMapGrid');
    if (!grid) return 0;
    injectStyles();

    var regions = Array.isArray(opts.regions) ? opts.regions : (typeof root.DD_REGIONS !== 'undefined' ? root.DD_REGIONS : []);
    var sets = Array.isArray(opts.sets) ? opts.sets : (typeof root.DD_SETS !== 'undefined' ? root.DD_SETS : []);
    var equipById = opts.equipById || (typeof root.DD_EQUIP_BY_ID !== 'undefined' ? root.DD_EQUIP_BY_ID : null);
    var diffSel = document.getElementById('mapDiffSelect');
    var selectedDiffId = (diffSel && diffSel.value) || 'apprentice';
    var lang = ((state && state.lang === 'en') || (root && root.__DD_LANG__ === 'en') || (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || ''))) ? 'en' : 'zh';

    var regById = {};
    for (var i = 0; i < regions.length; i++) {
      if (regions[i] && regions[i].id) regById[regions[i].id] = regions[i];
    }

    var btns = grid.querySelectorAll('[data-launch]');
    var updated = 0;
    for (var b = 0; b < btns.length; b++) {
      var btn = btns[b];
      var rid = btn.getAttribute('data-launch');
      var reg = regById[rid];
      if (!reg) continue;
      var card = btn.parentElement;
      if (!card) continue;
      var prev = card.querySelector('.dd-reg-intel-block');
      if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

      var intel = computeRegionIntel(reg, {
        sets: sets,
        state: state,
        selectedDiffId: selectedDiffId,
        equipById: equipById,
        lang: lang,
      });
      var wrap = document.createElement('div');
      wrap.innerHTML = buildRegionIntelHtml(intel, lang);
      var node = wrap.firstElementChild;
      if (node) {
        card.insertBefore(node, btn);
        updated++;
      }
    }

    if (diffSel && !diffSel.dataset.ddRegIntelBound) {
      diffSel.dataset.ddRegIntelBound = '1';
      diffSel.addEventListener('change', function () {
        var liveState = (root.DDAppState && root.DDAppState.G) ? root.DDAppState.G : state;
        enhanceRegionCards(liveState, opts);
      });
    }
    if (!grid._ddRegionModalBound) {
      grid._ddRegionModalBound = true;
      grid.addEventListener('click', function (ev) {
        var bdBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ri-boss-drops]') : null;
        if (bdBtn) {
          ev.preventDefault();
          ev.stopPropagation();
          try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          var curLang = ((root.G && root.G.lang === 'en') || (root.__DD_LANG__ === 'en') || (document.documentElement && /^en/i.test(document.documentElement.lang || ''))) ? 'en' : 'zh';
          openRegionBossDropsModal(bdBtn.getAttribute('data-ri-boss-drops'), curLang);
          return;
        }
        var stBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ri-set-id]') : null;
        if (stBtn) {
          ev.preventDefault();
          ev.stopPropagation();
          try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          var curLang2 = ((root.G && root.G.lang === 'en') || (root.__DD_LANG__ === 'en') || (document.documentElement && /^en/i.test(document.documentElement.lang || ''))) ? 'en' : 'zh';
          openRegionSetDetailModal(stBtn.getAttribute('data-ri-set-id'), curLang2);
          return;
        }
      }, true);
    }
    return updated;
  }

  var STAT_LABELS = {
    dmgPct: ['伤害', 'DMG', '%'], maxHp: ['生命', 'HP', ''], maxHpPct: ['最大生命', 'Max HP', '%'],
    acc: ['命中', 'ACC', ''], crit: ['暴击', 'CRIT', '%'], critDmg: ['爆伤', 'Crit DMG', '%'],
    spd: ['速度', 'SPD', ''], dodge: ['闪避', 'DODGE', ''], prot: ['护甲', 'PROT', '%'],
    armorPen: ['破甲', 'Armor Pen', '%'], armorPierce: ['破甲穿透', 'Armor Pierce', ''],
    reactDmgPct: ['反应伤害', 'Reaction DMG', '%'], healPct: ['治疗效果', 'Heal', '%'],
    stressResist: ['抗压', 'Stress Res', '%'], stressTakenPct: ['受压', 'Stress Taken', '%'],
    bleedDmg: ['流血', 'Bleed', ''], blightDmg: ['枯萎', 'Blight', ''], burnDmg: ['灼烧', 'Burn', ''],
    res_stun: ['晕抗', 'Stun Res', '%'], res_bleed: ['血抗', 'Bleed Res', '%'],
    res_blight: ['毒抗', 'Blight Res', '%'], res_burn: ['灼抗', 'Burn Res', '%'],
    res_debuff: ['弱抗', 'Debuff Res', '%'], res_move: ['移抗', 'Move Res', '%'],
    deathblowResist: ['死门抗性', 'Deathblow Res', '%'], goldBonus: ['金币', 'Gold', '%'],
    virtueBonus: ['美德率', 'Virtue', '%'], statusPotency: ['异常效能', 'Status Potency', '%'],
    procRate: ['触发概率', 'Proc Rate', '%'], skillHaste: ['技能极速', 'Skill Haste', '%'],
    executeBonus: ['斩杀增伤', 'Execute DMG', '%'], bonusVsMarked: ['对标记增伤', 'vs Marked', '%'],
    riposteBonus: ['反击增伤', 'Riposte DMG', '%'], lifesteal: ['吸血', 'Lifesteal', '%'],
    lowLightCrit: ['低亮暴击', 'Low-Light CRIT', '%'], lowLightDmg: ['低亮增伤', 'Low-Light DMG', '%'],
    effectDurBonus: ['效果持续', 'Effect Dur', ''], effectStackBonus: ['效果叠层', 'Effect Stacks', ''],
    onHitElem: ['命中附魔', 'Imbue Elem', ''], critTakenPct: ['受暴增伤', 'CRIT Taken', '%'],
    rxSelfStress: ['反应自压', 'React Self-Stress', ''], actSelfHpPct: ['行动自损HP', 'Action Self-HP', '%']
  };
  var RC_SVG = {
    crown: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 18L5 7l5 4 2-6 2 6 5-4 2 11H3z" fill="#facc15" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    bolt: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13.5 2L5 13.5h6L10 22l9-12h-6l.5-8z" fill="#fbbf24" stroke="#160f0d" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    rune: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3l7 9-7 9-7-9 7-9z" fill="#c084fc" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.2" fill="#f3e8ff"/></svg>',
    gift: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="8" width="16" height="12" rx="2" fill="#d4af37" stroke="#160f0d" stroke-width="1.7"/><path d="M12 8v12M4 12h16" stroke="#160f0d" stroke-width="1.6"/></svg>'
  };
  function stripLeadEmoji(s) {
    return String(s || '').replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\s]+/gu, '').trim();
  }
  var SLOT_LABELS = {
    weapon_l: ['左手武器', 'Main-Hand'], weapon_r: ['右手武器', 'Off-Hand'],
    hat: ['帽饰', 'Headwear'], clothes: ['上衣', 'Armor'], pants: ['下装', 'Greaves'],
    shoes: ['战靴', 'Boots'], bracer: ['护腕', 'Bracers'],
    acc_l: ['左饰', 'Left Ring'], acc_r: ['右饰', 'Right Amulet'], acc_c: ['核心圣物', 'Core Relic']
  };

  function formatBossDropCardHtml(item, en) {
    var rCls = item.rarity === 'mythic' ? 'is-mythic' : 'is-legendary';
    var rLbl = item.rarity === 'mythic' ? (en ? 'Mythic' : '神话') : (en ? 'Legendary' : '传说');
    var slPair = SLOT_LABELS[item.slot];
    var slLbl = slPair ? (en ? slPair[1] : slPair[0]) : (item.slotZh || item.slot || '');
    var nm = en ? (item.en_name || item.name || item.id) : (item.name || item.en_name || item.id);
    var stats = item.stats || {};
    var LOWER_BAD = { stressTakenPct: 1, critTakenPct: 1, rxSelfStress: 1, actSelfHpPct: 1 };
    var statPills = Object.keys(stats).map(function (k) {
      var rawV = stats[k];
      var meta = STAT_LABELS[k] || [k, k, ''];
      if (typeof rawV === 'string' && rawV.trim()) {
        return '<span class="dd-bd-stat pos">' + escHtml((en ? meta[1] : meta[0]) + ' ' + rawV) + '</span>';
      }
      var v = Number(rawV);
      if (!Number.isFinite(v) || v === 0) return '';
      var isNeg = LOWER_BAD[k] ? (v > 0) : (v < 0);
      var dispV = (k === 'lifesteal' && Math.abs(v) < 1) ? Math.round(v * 100) : v;
      var suffix = meta[2];
      if (k === 'effectDurBonus') suffix = en ? 't' : '回合';
      if (k === 'effectStackBonus') suffix = en ? 'x' : '层';
      var sign = dispV > 0 ? '+' : '';
      return '<span class="dd-bd-stat ' + (isNeg ? 'neg' : 'pos') + '">' + escHtml((en ? meta[1] : meta[0]) + ' ' + sign + dispV + suffix) + '</span>';
    }).join('');
    var impName = stripLeadEmoji(en ? (item.implicitEn || item.implicitZh || '') : (item.implicitZh || ''));
    var impDesc = en ? (item.implicitDescEn || item.implicitDesc || '') : (item.implicitDesc || '');
    var impHtml = (impName || impDesc)
      ? '<div class="dd-bd-imp">' + RC_SVG.rune + '<b>' + escHtml(impName) + '</b>' + (impDesc ? (' · ' + escHtml(impDesc)) : '') + '</div>'
      : '';
    var bridge = root && root.DDMechUiBridge && typeof root.DDMechUiBridge.getGearMechMeta === 'function' ? root.DDMechUiBridge : null;
    var gm = bridge ? bridge.getGearMechMeta(item) : null;
    var mechHtml = '';
    if (gm) {
      var hkRaw = en ? (gm.hookEn || gm.hook || 'Passive') : (gm.hookZh || gm.hook || '被动');
      var hk = /^on_/i.test(String(hkRaw)) && bridge && typeof bridge.hookLabel === 'function' ? bridge.hookLabel(hkRaw) : hkRaw;
      var mn = en ? (gm.nameEn || gm.name || '') : (gm.name || gm.nameEn || '');
      var md = en ? (gm.descEn || gm.descZh || '') : (gm.descZh || gm.descEn || '');
      mechHtml = '<div class="dd-bd-mech">' + RC_SVG.bolt + '[' + escHtml(hk) + '] <b>' + escHtml(mn) + '</b>: ' + escHtml(md) + '</div>';
    }
    var iconHtml = item.icon ? '<img class="dd-bd-icon" src="' + escHtml(item.icon) + '" alt="">' : '';
    return (
      '<div class="dd-bd-card ' + rCls + '">' +
        '<div class="dd-bd-card-top">' +
          iconHtml +
          '<div style="min-width:0;flex:1;">' +
            '<div class="dd-bd-name">' + escHtml(nm) + '</div>' +
            '<div class="dd-bd-meta">' +
              '<span class="dd-bd-tag ' + escHtml(item.rarity || 'legendary') + '">' + escHtml(rLbl) + '</span>' +
              '<span class="dd-bd-tag slot">' + escHtml(slLbl) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="dd-bd-stats">' + statPills + '</div>' +
        impHtml +
        mechHtml +
      '</div>'
    );
  }

  function closeBossDropsModal(modalId) {
    if (typeof document === 'undefined') return;
    var el = document.getElementById(modalId || 'ddRegionBossDropsModal');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    if (root.__ddBdEscHandler) {
      document.removeEventListener('keydown', root.__ddBdEscHandler);
      root.__ddBdEscHandler = null;
    }
  }

  function openRegionBossDropsModal(regionId, lang) {
    if (typeof document === 'undefined') return false;
    injectStyles();
    closeBossDropsModal('ddRegionBossDropsModal');
    closeBossDropsModal('ddRegionSetDetailModal');
    var en = lang === 'en';
    var regions = Array.isArray(root.DD_REGIONS) ? root.DD_REGIONS : [];
    var reg = regions.find(function (r) { return r && r.id === regionId; }) || {};
    var regName = en ? (reg.en_name || reg.zh_name || regionId) : (reg.zh_name || regionId);
    var allItems = (Array.isArray(root.DD_EQUIPMENT) ? root.DD_EQUIPMENT : [])
      .filter(function (e) { return e && e.region === regionId && e.dropSource === 'boss'; });
    var mythCnt = allItems.filter(function (e) { return e.rarity === 'mythic'; }).length;
    var legCnt = allItems.filter(function (e) { return e.rarity === 'legendary'; }).length;

    var mask = document.createElement('div');
    mask.id = 'ddRegionBossDropsModal';
    mask.className = 'dd-bd-modal-mask';
    mask.setAttribute('role', 'dialog');
    mask.setAttribute('aria-modal', 'true');
    mask.setAttribute('aria-label', en ? (regName + ' Boss Unique Drops') : (regName + ' Boss 专属掉落'));
    mask.innerHTML =
      '<div class="dd-bd-modal-box">' +
        '<div class="dd-bd-modal-head">' +
          '<div class="dd-bd-modal-title">' + RC_SVG.crown + escHtml(regName) + ' · ' + (en ? ('Boss Unique Drops (' + allItems.length + ')') : ('Boss 专属掉落 (' + allItems.length + ' 件)')) + '</div>' +
          '<button type="button" class="dd-bd-close-btn" id="ddBdCloseBtn" aria-label="' + (en ? 'Close' : '关闭') + '"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ' + (en ? 'Close' : '关闭') + '</button>' +
        '</div>' +
        '<div class="dd-bd-filter-bar" role="group" aria-label="' + (en ? 'Filter drops by rarity' : '按稀有度筛选掉落') + '">' +
          '<button type="button" class="dd-bd-fbtn active" data-bd-rarity="all" aria-pressed="true">' + (en ? ('All (' + allItems.length + ')') : ('全部 (' + allItems.length + ')')) + '</button>' +
          '<button type="button" class="dd-bd-fbtn" data-bd-rarity="mythic" aria-pressed="false">' + (en ? ('Mythic (' + mythCnt + ')') : ('神话 (' + mythCnt + ')')) + '</button>' +
          '<button type="button" class="dd-bd-fbtn" data-bd-rarity="legendary" aria-pressed="false">' + (en ? ('Legendary (' + legCnt + ')') : ('传说 (' + legCnt + ')')) + '</button>' +
        '</div>' +
        '<div class="dd-bd-grid" id="ddBdGrid"></div>' +
      '</div>';

    document.body.appendChild(mask);

    function renderGrid(rarityFilter) {
      var grid = mask.querySelector('#ddBdGrid');
      if (!grid) return;
      var list = rarityFilter === 'all' ? allItems : allItems.filter(function (e) { return e.rarity === rarityFilter; });
      grid.innerHTML = list.map(function (it) { return formatBossDropCardHtml(it, en); }).join('');
    }
    renderGrid('all');

    mask.querySelectorAll('[data-bd-rarity]').forEach(function (btn) {
      btn.onclick = function () {
        try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.65 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        mask.querySelectorAll('[data-bd-rarity]').forEach(function (b) {
          var isAct = b === btn;
          b.classList.toggle('active', isAct);
          b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
        });
        renderGrid(btn.getAttribute('data-bd-rarity') || 'all');
      };
    });
    var closeBtn = mask.querySelector('#ddBdCloseBtn');
    if (closeBtn) closeBtn.onclick = function () {
      try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.62 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      closeBossDropsModal('ddRegionBossDropsModal');
    };
    mask.onclick = function (e) { if (e.target === mask) closeBossDropsModal('ddRegionBossDropsModal'); };
    root.__ddBdEscHandler = function (e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeBossDropsModal('ddRegionBossDropsModal');
      }
    };
    document.addEventListener('keydown', root.__ddBdEscHandler);
    return true;
  }

  function openRegionSetDetailModal(setId, lang) {
    if (typeof document === 'undefined' || !setId) return false;
    injectStyles();
    closeBossDropsModal('ddRegionBossDropsModal');
    closeBossDropsModal('ddRegionSetDetailModal');
    var en = lang === 'en';
    var sets = Array.isArray(root.DD_SETS) ? root.DD_SETS : [];
    var st = sets.find(function (s) { return s && s.id === setId; });
    if (!st) return false;
    var title = en ? (st.en || st.nameEn || st.zh || st.id) : (st.zh || st.en || st.id);
    var regLbl = en ? (st.regionEn || st.region || '') : (st.regionZh || '');
    var desc = en ? (st.descEn || st.desc || '') : (st.desc || '');
    var bridge = root && root.DDMechUiBridge && typeof root.DDMechUiBridge.renderSetOrRelicMechHtml === 'function' ? root.DDMechUiBridge : null;
    var mechHtml = bridge ? bridge.renderSetOrRelicMechHtml(st.id, null) : '';

    var mask = document.createElement('div');
    mask.id = 'ddRegionSetDetailModal';
    mask.className = 'dd-bd-modal-mask';
    mask.setAttribute('role', 'dialog');
    mask.setAttribute('aria-modal', 'true');
    mask.setAttribute('aria-label', en ? (title + ' Set Details') : (title + ' 套装详情'));
    mask.innerHTML =
      '<div class="dd-bd-modal-box" style="max-width:560px;">' +
        '<div class="dd-bd-modal-head">' +
          '<div class="dd-bd-modal-title">🎁 ' + escHtml(title) + (regLbl ? (' · ' + escHtml(regLbl)) : '') + '</div>' +
          '<button type="button" class="dd-bd-close-btn" id="ddSetCloseBtn" aria-label="' + (en ? 'Close' : '关闭') + '"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ' + (en ? 'Close' : '关闭') + '</button>' +
        '</div>' +
        '<div style="padding:14px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;">' +
          '<div style="font-size:12.5px;line-height:1.55;color:#efe8ff;background:rgba(36,27,58,0.92);border:1px solid rgba(212,175,92,0.45);border-radius:10px;padding:10px 12px;">' + escHtml(desc) + '</div>' +
          (mechHtml ? ('<div>' + mechHtml + '</div>') : '') +
        '</div>' +
      '</div>';
    document.body.appendChild(mask);
    var closeBtn = mask.querySelector('#ddSetCloseBtn');
    if (closeBtn) closeBtn.onclick = function () {
      try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.62 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      closeBossDropsModal('ddRegionSetDetailModal');
    };
    mask.onclick = function (e) { if (e.target === mask) closeBossDropsModal('ddRegionSetDetailModal'); };
    root.__ddBdEscHandler = function (e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeBossDropsModal('ddRegionSetDetailModal');
      }
    };
    document.addEventListener('keydown', root.__ddBdEscHandler);
    return true;
  }

  var api = {
    TIER_LABELS: TIER_LABELS,
    TIER_ORDER: TIER_ORDER,
    ELEM_ICONS: ELEM_ICONS,
    countOwnedRegionGear: countOwnedRegionGear,
    computeRegionIntel: computeRegionIntel,
    buildRegionIntelHtml: buildRegionIntelHtml,
    enhanceRegionCards: enhanceRegionCards,
    openRegionBossDropsModal: openRegionBossDropsModal,
    openRegionSetDetailModal: openRegionSetDetailModal,
    formatBossDropCardHtml: formatBossDropCardHtml,
  };

  root.DDRegionCardIntel = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_hamlet_facility_preview.js === */
/* M5_R63: Hamlet Facility Next-Level Preview, Resource Shortage Readout & 44px Touch Upgrade Enhancement
 * Enriches #hamletFacilitiesBar rendered by renderHamletFacilitiesBar():
 *   1. Town development progress summary pill (totalLv/maxTotalLv + affordable upgrade count)
 *   2. Per-facility mini level bar + exact Next-Level unlock preview (f.descByLv(lv + 1))
 *   3. Exact resource shortage readout (gold / heirlooms deficit) or ready-to-upgrade badge
 *   4. Upgrades all [data-up-fac] buttons to >=44px mobile touch targets with clean contrast
 * Zero backdrop-filter, zero MutationObserver, 100% unit-testable pure functions.
 */
(function (root) {
  'use strict';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function computeFacilityPlans(state, facilities) {
    var facState = (state && state.facilities) || {};
    var gold = Math.max(0, Number(state && state.gold) || 0);
    var heirlooms = Math.max(0, Number(state && state.heirlooms) || 0);
    var list = Array.isArray(facilities) ? facilities : [];

    var totalLv = 0;
    var maxTotalLv = 0;
    var upgradableCount = 0;
    var plans = [];

    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      if (!f || !f.id) continue;
      var maxLv = Number(f.maxLv) || 5;
      var lv = Math.max(1, Math.min(maxLv, Number(facState[f.id]) || 1));
      var isMax = lv >= maxLv;
      var c = (!isMax && typeof f.cost === 'function') ? (f.cost(lv) || {}) : { gold: 0, heirlooms: 0 };
      var costGold = Math.max(0, Number(c.gold) || 0);
      var costHeirlooms = Math.max(0, Number(c.heirlooms) || 0);
      var off = (!isMax && root.DDSystems && typeof root.DDSystems.computeMaterialGoldOffset === 'function')
        ? root.DDSystems.computeMaterialGoldOffset(costGold, costHeirlooms, 0, state)
        : null;
      var needGold = isMax ? 0 : (off ? off.shortfallGold : Math.max(0, costGold - gold));
      var needHeirlooms = isMax ? 0 : Math.max(0, costHeirlooms - heirlooms);
      var canUpgrade = !isMax && (off ? off.affordable : (needGold === 0 && needHeirlooms === 0));

      totalLv += lv;
      maxTotalLv += maxLv;
      if (canUpgrade) upgradableCount++;

      var isEn = (state && typeof state.lang === 'string' && state.lang) ? /^en/i.test(state.lang) : (root.__DD_LANG__ === 'en' || !!(typeof G !== 'undefined' && G && G.lang === 'en'));
      plans.push({
        id: f.id,
        zh: f.zh || f.id,
        en: f.en || f.zh || f.id,
        icon: f.icon || '🏰',
        lv: lv,
        maxLv: maxLv,
        isMax: isMax,
        progressPct: Math.round((lv / maxLv) * 100),
        curDesc: (isEn && typeof f.descByLvEn === 'function') ? String(f.descByLvEn(lv) || '') : (typeof f.descByLv === 'function' ? String(f.descByLv(lv) || '') : ''),
        nextDesc: !isMax ? ((isEn && typeof f.descByLvEn === 'function') ? String(f.descByLvEn(lv + 1) || '') : (typeof f.descByLv === 'function' ? String(f.descByLv(lv + 1) || '') : '')) : '',
        costGold: costGold,
        costHeirlooms: costHeirlooms,
        needGold: needGold,
        needHeirlooms: needHeirlooms,
        canUpgrade: canUpgrade,
      });
    }

    return {
      totalLv: totalLv,
      maxTotalLv: maxTotalLv,
      upgradableCount: upgradableCount,
      plans: plans,
    };
  }

  function formatShortageText(plan, lang) {
    if (!plan || plan.isMax || plan.canUpgrade) return '';
    var en = lang === 'en';
    var parts = [];
    if (plan.needGold > 0) parts.push(plan.needGold + '🪙');
    if (plan.needHeirlooms > 0) parts.push(plan.needHeirlooms + '🏺');
    if (!parts.length) return '';
    return (en ? 'Need ' : '差 ') + parts.join(' + ');
  }

  function buildFacilitySummaryHtml(summary, lang) {
    var en = lang === 'en';
    var readyCls = summary.upgradableCount > 0 ? 'dd-fac-sum-ready' : 'dd-fac-sum-wait';
    var readyTxt = summary.upgradableCount > 0
      ? (en ? ('⚡ ' + summary.upgradableCount + ' Ready to Upgrade') : ('⚡ 当前可升级 ' + summary.upgradableCount + ' 项'))
      : (en ? '⏳ Gather Gold / Heirlooms' : '⏳ 暂无可立即升级项');
    return (
      '<div id="ddHamletFacSummaryRow" class="dd-fac-sum-row" role="status" aria-live="polite" aria-label="' + escHtml(en ? 'Town facility upgrade summary' : '城镇设施建设进度摘要') + '">' +
        '<span class="dd-fac-sum-pill">🏛️ ' + (en ? 'Town Lv ' : '城镇建设 ') + summary.totalLv + '/' + summary.maxTotalLv + '</span>' +
        '<span class="dd-fac-sum-pill ' + readyCls + '">' + readyTxt + '</span>' +
      '</div>'
    );
  }

  function buildNextPreviewHtml(plan, lang) {
    var en = lang === 'en';
    var statusHtml = '';
    if (plan.isMax) {
      statusHtml = '<div class="dd-fac-status dd-fac-status-max">👑 ' + (en ? 'Max Level Reached' : '已达最高等级') + '</div>';
    } else if (plan.canUpgrade) {
      statusHtml = '<div class="dd-fac-status dd-fac-status-ready">✨ ' + (en ? 'Resources Ready' : '资源已齐，可立即升级') + '</div>';
    } else {
      statusHtml = '<div class="dd-fac-status dd-fac-status-short">⚠️ ' + escHtml(formatShortageText(plan, lang)) + '</div>';
    }

    var nextLine = plan.isMax
      ? ''
      : '<div class="dd-fac-next-txt"><span class="dd-fac-next-lbl">⬆️ ' + (en ? ('Lv.' + (plan.lv + 1) + ': ') : ('下级 Lv.' + (plan.lv + 1) + '：')) + '</span>' + escHtml(plan.nextDesc) + '</div>';
    var facLabel = en ? (plan.en || plan.zh || plan.id) : (plan.zh || plan.id);
    var progAria = en
      ? (facLabel + ' level ' + plan.lv + ' of ' + plan.maxLv)
      : (facLabel + ' 等级 ' + plan.lv + '/' + plan.maxLv);

    return (
      '<div class="dd-fac-next-box" data-fac-preview="' + escHtml(plan.id) + '">' +
        '<div class="dd-fac-prog-track" role="progressbar" aria-valuemin="0" aria-valuemax="' + plan.maxLv + '" aria-valuenow="' + plan.lv + '" aria-label="' + escHtml(progAria) + '"><div class="dd-fac-prog-fill" style="width:' + plan.progressPct + '%"></div></div>' +
        nextLine +
        statusHtml +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddHamletFacPreviewStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddHamletFacPreviewStyles';
    st.textContent = [
      '.dd-fac-sum-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:5px;align-items:center;}',
      '.dd-fac-sum-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;background:rgba(46,37,72,0.94);border:1px solid rgba(154,132,190,0.5);color:#efe6ff;}',
      '.dd-fac-sum-ready{background:rgba(22,82,58,0.94);border-color:rgba(92,218,162,0.7);color:#c8ffe4;}',
      '.dd-fac-sum-wait{background:rgba(52,44,70,0.88);border-color:rgba(148,136,176,0.45);color:#cfc6e2;}',
      '.dd-fac-next-box{margin:6px 0 8px;padding:6px 8px;background:rgba(19,15,34,0.9);border:1px solid rgba(132,108,172,0.42);border-radius:8px;display:flex;flex-direction:column;gap:4px;font-size:11px;line-height:1.38;}',
      '.dd-fac-prog-track{height:5px;border-radius:999px;background:rgba(62,50,92,0.85);overflow:hidden;}',
      '.dd-fac-prog-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#d9a441,#ffe082);}',
      '.dd-fac-next-txt{color:#e8def8;}',
      '.dd-fac-next-lbl{color:#ffd875;font-weight:800;}',
      '.dd-fac-status{font-size:10.5px;font-weight:800;}',
      '.dd-fac-status-ready{color:#9ff7cb;}',
      '.dd-fac-status-short{color:#ffcf87;}',
      '.dd-fac-status-max{color:#ffe494;}',
      '#hamletFacilitiesBar [data-up-fac]{min-height:44px !important;padding:8px 10px !important;font-size:12px !important;font-weight:800 !important;display:inline-flex;align-items:center;justify-content:center;width:100%;box-sizing:border-box;}',
      '@media (max-width:960px) and (max-height:500px){.dd-fac-sum-row,.dd-fac-next-box{display:none !important;}}',
    ].join('');
    document.head.appendChild(st);
  }

  function enhanceHamletFacilities(state, opts) {
    if (typeof document === 'undefined') return 0;
    opts = opts || {};
    var bar = document.getElementById('hamletFacilitiesBar');
    if (!bar) return 0;
    injectStyles();

    var facilities = Array.isArray(opts.facilities)
      ? opts.facilities
      : ((root.DDSystems && Array.isArray(root.DDSystems.DD_FACILITIES)) ? root.DDSystems.DD_FACILITIES : []);
    if (!facilities.length) return 0;

    var lang = ((state && state.lang === 'en') || ((!state || !state.lang) && root.__DD_LANG__ === 'en')) ? 'en' : 'zh';
    var summary = computeFacilityPlans(state, facilities);

    var head = bar.querySelector('.hamlet-fac-head');
    if (head) {
      var prevSum = head.querySelector('#ddHamletFacSummaryRow');
      if (prevSum && prevSum.parentNode) prevSum.parentNode.removeChild(prevSum);
      var wrapSum = document.createElement('div');
      wrapSum.innerHTML = buildFacilitySummaryHtml(summary, lang);
      if (wrapSum.firstElementChild) head.appendChild(wrapSum.firstElementChild);
    }

    var planById = {};
    for (var i = 0; i < summary.plans.length; i++) {
      planById[summary.plans[i].id] = summary.plans[i];
    }

    var btns = bar.querySelectorAll('[data-up-fac]');
    var enhanced = 0;
    for (var b = 0; b < btns.length; b++) {
      var btn = btns[b];
      var fid = btn.getAttribute('data-up-fac');
      var plan = planById[fid];
      if (!plan) continue;
      var card = btn.parentElement;
      if (!card) continue;
      var prevBox = card.querySelector('.dd-fac-next-box');
      if (prevBox && prevBox.parentNode) prevBox.parentNode.removeChild(prevBox);
      var wrapBox = document.createElement('div');
      wrapBox.innerHTML = buildNextPreviewHtml(plan, lang);
      if (wrapBox.firstElementChild) {
        card.insertBefore(wrapBox.firstElementChild, btn);
        enhanced++;
      }
    }
    return enhanced;
  }

  var api = {
    computeFacilityPlans: computeFacilityPlans,
    formatShortageText: formatShortageText,
    buildFacilitySummaryHtml: buildFacilitySummaryHtml,
    buildNextPreviewHtml: buildNextPreviewHtml,
    enhanceHamletFacilities: enhanceHamletFacilities,
  };

  if (typeof document !== 'undefined') {
    var _bootFacPreview = function () {
      var bar = document.getElementById('hamletFacilitiesBar');
      if (bar && bar.querySelector('[data-up-fac]') && !bar.querySelector('.dd-fac-next-box')) {
        enhanceHamletFacilities((root.DDAppState && root.DDAppState.G) || null, {});
      }
    };
    if (typeof window !== 'undefined' && window.addEventListener && !root.__ddHamletFacPreviewLangBound) {
      root.__ddHamletFacPreviewLangBound = true;
      window.addEventListener('dd:lang-changed', function () {
        var bar = document.getElementById('hamletFacilitiesBar');
        if (bar && bar.querySelector('[data-up-fac]')) {
          enhanceHamletFacilities((root.DDAppState && root.DDAppState.G) || null, {});
        }
      });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _bootFacPreview);
    else _bootFacPreview();
  }

  root.DDHamletFacilityPreview = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_party_synergy_and_rank_bar.js === */
/* M5_R64: Party Formation Fit, Affiliation Aura Breakdown & One-Tap Optimal Rank Auto-Sort Bar
 * Mounts #ddPartySynergyRankBar right above #rosterGrid (without touching .hamlet-footer height):
 *   1. Evaluates current party rank fit against each hero's prefRanks (R1=index 0 .. R4=index 3)
 *   2. Computes exact maximum-fit permutation across all <=24 permutations with minimal-swap tie-breaker
 *   3. Displays live Affiliation Aura breakdown (order / chaos / wild: active vs 1-away progress)
 *   4. Provides a 44px one-tap "🎯 一键最优站位" CTA button to fix misplaced heroes instantly
 * Zero backdrop-filter, zero MutationObserver, defer-safe self-bootstrap, 100% unit-testable.
 */
(function (root) {
  'use strict';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isRankFit(hero, rank) {
    if (!hero) return true;
    if (!Array.isArray(hero.prefRanks) || !hero.prefRanks.length) return true;
    return hero.prefRanks.indexOf(rank) !== -1;
  }

  function permuteIndices(n) {
    var results = [];
    var arr = [];
    for (var i = 0; i < n; i++) arr.push(i);
    function gen(k) {
      if (k === n) {
        results.push(arr.slice());
        return;
      }
      for (var j = k; j < n; j++) {
        var tmp = arr[k]; arr[k] = arr[j]; arr[j] = tmp;
        gen(k + 1);
        tmp = arr[k]; arr[k] = arr[j]; arr[j] = tmp;
      }
    }
    gen(0);
    return results;
  }

  function computeOptimalPartyOrder(partyUids, roster) {
    var uids = Array.isArray(partyUids) ? partyUids.filter(Boolean).slice(0, 4) : [];
    var rosterArr = Array.isArray(roster) ? roster : [];
    var byUid = {};
    for (var i = 0; i < rosterArr.length; i++) {
      if (rosterArr[i] && rosterArr[i].uid) byUid[rosterArr[i].uid] = rosterArr[i];
    }

    var heroes = uids.map(function (u) { return byUid[u] || null; }).filter(Boolean);
    var n = heroes.length;
    if (n === 0) {
      return {
        partyCount: 0,
        currentFitCount: 0,
        optimalFitCount: 0,
        misplacedCount: 0,
        misplacedNames: [],
        optimalUids: [],
        needsReorder: false,
      };
    }

    var currentFitCount = 0;
    var misplacedNames = [];
    for (var r = 0; r < n; r++) {
      var rank = r + 1;
      if (isRankFit(heroes[r], rank)) {
        currentFitCount++;
      } else {
        var _enRank = (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en'); misplacedNames.push('R' + rank + ' ' + (_enRank ? (heroes[r].en_name || heroes[r].zh_name || heroes[r].id || 'Hero') : (heroes[r].zh_name || heroes[r].id || 'Hero')));
      }
    }

    var perms = permuteIndices(n);
    var bestPerm = null;
    var bestFit = -1;
    var bestStay = -1;
    var bestPrefDist = 9999;

    for (var p = 0; p < perms.length; p++) {
      var perm = perms[p];
      var fit = 0;
      var stay = 0;
      var prefDist = 0;
      for (var pos = 0; pos < n; pos++) {
        var h = heroes[perm[pos]];
        var rankNum = pos + 1;
        if (isRankFit(h, rankNum)) fit++;
        if (perm[pos] === pos) stay++;
        if (Array.isArray(h.prefRanks) && h.prefRanks.length) {
          var minD = 99;
          for (var k = 0; k < h.prefRanks.length; k++) {
            var d = Math.abs(h.prefRanks[k] - rankNum);
            if (d < minD) minD = d;
          }
          prefDist += minD;
        }
      }
      if (
        fit > bestFit ||
        (fit === bestFit && prefDist < bestPrefDist) ||
        (fit === bestFit && prefDist === bestPrefDist && stay > bestStay)
      ) {
        bestFit = fit;
        bestPrefDist = prefDist;
        bestStay = stay;
        bestPerm = perm;
      }
    }

    var optimalUids = bestPerm ? bestPerm.map(function (idx) { return heroes[idx].uid; }) : uids.slice();
    var needsReorder = bestFit > currentFitCount;
    // Also allow fixing order if current has misplaced heroes and optimal strictly lowers total prefDist
    if (!needsReorder && misplacedNames.length > 0) {
      var curDist = 0;
      for (var c = 0; c < n; c++) {
        var hc = heroes[c];
        if (Array.isArray(hc.prefRanks) && hc.prefRanks.length) {
          var md = 99;
          for (var ck = 0; ck < hc.prefRanks.length; ck++) {
            var cd = Math.abs(hc.prefRanks[ck] - (c + 1));
            if (cd < md) md = cd;
          }
          curDist += md;
        }
      }
      if (bestPrefDist < curDist) needsReorder = true;
    }

    return {
      partyCount: n,
      currentFitCount: currentFitCount,
      optimalFitCount: bestFit,
      misplacedCount: misplacedNames.length,
      misplacedNames: misplacedNames,
      optimalUids: optimalUids,
      needsReorder: needsReorder,
    };
  }

  function computeAffiliationBreakdown(partyHeroes, ddSystems) {
    var sys = ddSystems || root.DDSystems || null;
    var affMap = (sys && sys.DD_AFFILIATIONS) || {
      order: { id: 'order', zh: '圣辉秩序', icon: '', auraDesc: '同阵营≥2人：全队受压-10%、美德率+6%' },
      chaos: { id: 'chaos', zh: '深渊异端', icon: '', auraDesc: '同阵营≥2人：全队元素反应+18%、暴击+4%' },
      wild: { id: 'wild', zh: '秘境自然', icon: '', auraDesc: '同阵营≥2人：全队速度+1、抗性+12%' },
    };
    var counts = { order: 0, chaos: 0, wild: 0 };
    var heroes = Array.isArray(partyHeroes) ? partyHeroes : [];
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      if (!h) continue;
      var aff = (sys && typeof sys.getHeroAffiliation === 'function')
        ? sys.getHeroAffiliation(h.id || h)
        : (h.affiliation || null);
      var aid = aff && typeof aff === 'object' ? aff.id : aff;
      if (aid && counts[aid] != null) counts[aid]++;
    }
    var keys = ['order', 'chaos', 'wild'];
    var items = [];
    var activeCount = 0;
    for (var k = 0; k < keys.length; k++) {
      var id = keys[k];
      var def = affMap[id] || { id: id, zh: id, icon: '', auraDesc: '' };
      var cnt = counts[id] || 0;
      var active = cnt >= 2;
      if (active) activeCount++;
      items.push({
        id: id,
        zh: def.zh || id,
        en: def.en || (id === 'order' ? 'Radiant Order' : id === 'chaos' ? 'Abyssal Heresy' : id === 'wild' ? 'Wild Nature' : id),
        icon: (id === 'order' ? '·' : id === 'chaos' ? '·' : id === 'wild' ? '·' : '·'),
        auraDesc: def.auraDesc || '',
        auraDescEn: def.auraDescEn || (id === 'order' ? '2+ same faction: Party Stress -10%, Virtue +6%' : id === 'chaos' ? '2+ same faction: Party Reaction +18%, Crit +4%' : id === 'wild' ? '2+ same faction: Party SPD +1, Resist +12%' : ''),
        count: cnt,
        active: active,
        oneAway: cnt === 1,
      });
    }
    return { activeCount: activeCount, items: items };
  }

  function buildSynergyRankBarHtml(orderInfo, affInfo, lang) {
    var en = lang === 'en';
    var fitCls = orderInfo.misplacedCount === 0 ? 'dd-psr-ok' : 'dd-psr-warn';
    var fitTxt = orderInfo.partyCount === 0
      ? (en ? '! No active party' : '! 尚未编入出战英雄')
      : (orderInfo.misplacedCount === 0
        ? (en ? ('Ranks Fit ' + orderInfo.currentFitCount + '/' + orderInfo.partyCount) : ('站位全契合 ' + orderInfo.currentFitCount + '/' + orderInfo.partyCount))
        : (en ? ('! ' + orderInfo.misplacedCount + ' Misplaced (' + orderInfo.currentFitCount + '/' + orderInfo.partyCount + ')') : ('! ' + orderInfo.misplacedCount + ' 人错位（' + orderInfo.currentFitCount + '/' + orderInfo.partyCount + ' 契合）')));

    var affPills = affInfo.items.map(function (it) {
      var cls = it.active ? 'dd-psr-aff-on' : (it.oneAway ? 'dd-psr-aff-near' : 'dd-psr-aff-off');
      var tag = it.active ? (en ? ' · Active' : ' · 已激活') : (it.oneAway ? (en ? ' · 1 away' : ' · 差1人') : '');
      var label = en ? (it.en || it.zh || it.id) : it.zh;
      var tip = en ? (it.auraDescEn || it.auraDesc) : it.auraDesc;
      return '<span class="dd-psr-pill ' + cls + '" title="' + escHtml(tip) + '">' +
        it.icon + ' ' + escHtml(label) + ' ' + it.count + '/2' + tag +
      '</span>';
    }).join('');

    var btnDisabled = !orderInfo.needsReorder ? 'disabled' : '';
    var btnCls = orderInfo.needsReorder ? 'q-btn q-btn-gold' : 'q-btn';
    var btnLabel = orderInfo.needsReorder
      ? (en ? ('🎯 Auto-Sort Ranks (' + orderInfo.currentFitCount + '→' + orderInfo.optimalFitCount + ')') : ('🎯 一键最优站位（' + orderInfo.currentFitCount + '→' + orderInfo.optimalFitCount + ' 契合）'))
      : (en ? 'Formation Optimal' : '当前站位已达最优');
    var barAria = en ? 'Party formation fit and affiliation synergy' : '小队站位契合与阵营光环';
    var btnAria = orderInfo.needsReorder
      ? (en ? 'Auto-sort party ranks for optimal formation fit' : '一键调整小队站位至最优契合')
      : (en ? 'Party formation is already optimal' : '当前小队站位已达最优');

    return (
      '<div id="ddPartySynergyRankBar" class="dd-psr-bar" role="region" aria-label="' + escHtml(barAria) + '">' +
        '<div class="dd-psr-top">' +
          '<span class="dd-psr-pill ' + fitCls + '">' + fitTxt + '</span>' +
          affPills +
        '</div>' +
        '<button type="button" id="btnAutoSortPartyRanks" class="' + btnCls + ' dd-psr-btn" aria-label="' + escHtml(btnAria) + '" title="' + escHtml(btnAria) + '" ' + btnDisabled + '>' + btnLabel + '</button>' +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddPartySynergyRankStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddPartySynergyRankStyles';
    st.textContent = [
      '.dd-psr-bar{margin:8px 0 10px;padding:8px 10px;background:rgba(22,18,38,0.94);border:1px solid rgba(146,122,188,0.48);border-radius:11px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}',
      '.dd-psr-top{display:flex;flex-wrap:wrap;gap:5px;align-items:center;flex:1 1 220px;}',
      '.dd-psr-pill{display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap;border:1px solid rgba(154,132,190,0.45);background:rgba(44,36,68,0.92);color:#e9e1f8;}',
      '.dd-psr-ok{background:rgba(22,82,58,0.92);border-color:rgba(92,218,162,0.68);color:#c8ffe4;}',
      '.dd-psr-warn{background:rgba(94,48,24,0.94);border-color:rgba(244,174,78,0.72);color:#ffe2a8;}',
      '.dd-psr-aff-on{background:rgba(66,46,104,0.95);border-color:rgba(232,192,98,0.72);color:#fff0be;}',
      '.dd-psr-aff-near{background:rgba(46,42,74,0.92);border-color:rgba(162,146,204,0.55);color:#dcd3f2;}',
      '.dd-psr-aff-off{background:rgba(32,28,50,0.78);border-color:rgba(116,104,148,0.35);color:#9f96b8;}',
      '.dd-psr-btn{min-height:44px !important;padding:8px 14px !important;font-size:12px !important;font-weight:800 !important;flex:0 0 auto;}',
      '@media (max-width:520px){.dd-psr-btn{width:100%;}.dd-psr-pill{font-size:10.5px;}}',
      '@media (max-height:460px) and (orientation:landscape){.dd-psr-bar{display:none !important;}}',
    ].join('');
    document.head.appendChild(st);
  }

  function renderPartySynergyBar(state, opts) {
    if (typeof document === 'undefined') return null;
    opts = opts || {};
    var rosterGrid = document.getElementById('rosterGrid');
    if (!rosterGrid || !rosterGrid.parentNode) return null;
    injectStyles();

    var liveG = state || (root.DDAppState && root.DDAppState.G) || null;
    if (!liveG) return null;

    var orderInfo = computeOptimalPartyOrder(liveG.partyUids, liveG.roster);
    var partyHeroes = (liveG.partyUids || []).map(function (u) {
      return (liveG.roster || []).find(function (h) { return h && h.uid === u; });
    }).filter(Boolean);
    var affInfo = computeAffiliationBreakdown(partyHeroes, opts.ddSystems || root.DDSystems);
    var lang = (liveG.lang === 'en' || (!liveG.lang && root.__DD_LANG__ === 'en')) ? 'en' : 'zh';

    var prev = document.getElementById('ddPartySynergyRankBar');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var wrap = document.createElement('div');
    wrap.innerHTML = buildSynergyRankBarHtml(orderInfo, affInfo, lang);
    var node = wrap.firstElementChild;
    if (!node) return null;

    // Insert right before #rosterGrid (or right before #ddRosterFilterBar if M5_R55 mounted it)
    var filterBar = rosterGrid.parentNode.querySelector('#ddRosterFilterBar');
    var anchor = (filterBar && filterBar.parentNode === rosterGrid.parentNode) ? filterBar : rosterGrid;
    rosterGrid.parentNode.insertBefore(node, anchor);

    var btn = document.getElementById('btnAutoSortPartyRanks');
    if (btn && orderInfo.needsReorder) {
      btn.onclick = function () {
        var g = (root.DDAppState && root.DDAppState.G) || liveG;
        if (!g) return;
        var fresh = computeOptimalPartyOrder(g.partyUids, g.roster);
        if (!fresh.needsReorder) return;
        g.partyUids = fresh.optimalUids.slice();
        try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('equip', { gainScale: 0.82 }); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
        if (typeof opts.onSorted === 'function') {
          opts.onSorted(fresh);
        } else {
          renderPartySynergyBar(g, opts);
        }
      };
    }
    return { orderInfo: orderInfo, affInfo: affInfo };
  }

  var api = {
    isRankFit: isRankFit,
    computeOptimalPartyOrder: computeOptimalPartyOrder,
    computeAffiliationBreakdown: computeAffiliationBreakdown,
    buildSynergyRankBarHtml: buildSynergyRankBarHtml,
    renderPartySynergyBar: renderPartySynergyBar,
  };

  if (typeof document !== 'undefined') {
    var _bootPartySynergy = function () {
      var rg = document.getElementById('rosterGrid');
      if (rg && !document.getElementById('ddPartySynergyRankBar')) {
        renderPartySynergyBar((root.DDAppState && root.DDAppState.G) || null, {});
      }
    };
    if (typeof window !== 'undefined' && window.addEventListener && !root.__ddPartySynergyLangBound) {
      root.__ddPartySynergyLangBound = true;
      window.addEventListener('dd:lang-changed', function () {
        if (document.getElementById('rosterGrid')) {
          renderPartySynergyBar((root.DDAppState && root.DDAppState.G) || null, {});
        }
      });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _bootPartySynergy);
    else { _bootPartySynergy(); if (typeof window !== 'undefined' && document.readyState !== 'complete') window.addEventListener('load', _bootPartySynergy); }
  }

  root.DDPartySynergyRankBar = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_hero_path_delta_and_party_strip.js === */
/* M5_R65: Hero Path Party Quick-Switch Strip & Live Stat-Delta Comparison Chips
 * Enriches #campHeroPathsSection rendered by renderCampHeroPathsSection():
 *   1. Displays a party-wide specialization status pill (e.g., "🧭 小队专精 2/4") + 44px quick-switch
 *      pills for each active party hero showing their current Hero Path name.
 *   2. Injects exact color-coded stat delta chips (vs. the hero's currently active path) onto every
 *      candidate .camp-path-card (HP, DMG%, CRIT%, PROT%, SPD, DODGE, REACT%, HEAL%) so build
 *      trade-offs are immediately readable without mental arithmetic.
 * Zero backdrop-filter, zero MutationObserver, defer-safe self-bootstrap, 100% unit-testable.
 */
(function (root) {
  'use strict';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolvePathObj(hero, state, ddSystems) {
    var sys = ddSystems || root.DDSystems;
    var rawId = (hero && hero.heroPath) || (state && state.heroPaths && hero && state.heroPaths[hero.id]) || 'wanderer';
    if (sys && typeof sys.resolveHeroPath === 'function') {
      return sys.resolveHeroPath(hero && hero.id, rawId) || { id: rawId, zh: rawId, icon: '🧭' };
    }
    return { id: rawId, zh: rawId, icon: '🧭' };
  }

  function computeEffectiveSnapshot(hero, pathId, ddSystems) {
    var sys = ddSystems || root.DDSystems;
    var pm = (sys && typeof sys.computeHeroProgressionMods === 'function')
      ? (sys.computeHeroProgressionMods(Object.assign({}, hero, { heroPath: pathId })) || {})
      : {};
    var base = (hero && hero.stats) || {};
    return {
      hp: Math.max(12, Math.round((base.maxHp || 40) * (1 + (pm.maxHpPct || 0) / 100))),
      dmgPct: Number(pm.dmgPct) || 0,
      crit: Number(pm.crit) || 0,
      prot: Math.max(0, Math.min(60, (base.prot || 5) + (pm.prot || 0))),
      spd: (base.spd || 5) + (pm.spd || 0),
      dodge: (base.dodge || 10) + (pm.dodge || 0),
      reactDmgPct: Number(pm.reactDmgPct) || 0,
      healPct: Number(pm.healPct) || 0,
    };
  }

  function computePathStatDeltas(hero, candidatePathId, activePathId, ddSystems, lang) {
    var en = lang === 'en';
    var cur = computeEffectiveSnapshot(hero, activePathId, ddSystems);
    var cand = computeEffectiveSnapshot(hero, candidatePathId, ddSystems);
    var fields = [
      { key: 'hp', zh: '生命', en: 'HP', suffix: '' },
      { key: 'dmgPct', zh: '伤害', en: 'DMG', suffix: '%' },
      { key: 'crit', zh: '暴击', en: 'CRIT', suffix: '%' },
      { key: 'prot', zh: '护甲', en: 'PROT', suffix: '%' },
      { key: 'spd', zh: '速度', en: 'SPD', suffix: '' },
      { key: 'dodge', zh: '闪避', en: 'DODGE', suffix: '' },
      { key: 'reactDmgPct', zh: '反应', en: 'REACT', suffix: '%' },
      { key: 'healPct', zh: '治疗', en: 'HEAL', suffix: '%' },
    ];
    var deltas = [];
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      var d = cand[f.key] - cur[f.key];
      if (!d) continue;
      deltas.push({
        key: f.key,
        delta: d,
        positive: d > 0,
        label: (en ? f.en : f.zh) + (d > 0 ? '+' : '') + d + f.suffix,
      });
    }
    return deltas;
  }

  function computePartyPathSummary(state, selectedUid, ddSystems) {
    var g = state || {};
    var roster = Array.isArray(g.roster) ? g.roster : [];
    var partyUids = Array.isArray(g.partyUids) ? g.partyUids : [];
    var byUid = {};
    for (var i = 0; i < roster.length; i++) {
      if (roster[i] && roster[i].uid) byUid[roster[i].uid] = roster[i];
    }
    var members = [];
    var specializedCount = 0;
    for (var p = 0; p < partyUids.length; p++) {
      var h = byUid[partyUids[p]];
      if (!h) continue;
      var pathObj = resolvePathObj(h, g, ddSystems);
      var isSpecialized = pathObj.id !== 'wanderer';
      if (isSpecialized) specializedCount++;
      members.push({
        rank: p + 1,
        uid: h.uid,
        id: h.id,
        name: ((typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) || (g && g.lang === 'en') ? (h.en_name || h.zh_name || h.id) : (h.zh_name || h.id)),
        pathId: pathObj.id,
        pathName: ((typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) || (g && g.lang === 'en') ? (pathObj.en || pathObj.zh || pathObj.id) : (pathObj.zh || pathObj.id)),
        pathIcon: pathObj.icon || '🧭',
        isSpecialized: isSpecialized,
        isSelected: h.uid === selectedUid,
      });
    }
    return {
      partyCount: members.length,
      specializedCount: specializedCount,
      members: members,
    };
  }

  function buildPartyStripHtml(summary, lang) {
    var en = lang === 'en';
    var statusCls = summary.specializedCount === summary.partyCount && summary.partyCount > 0
      ? 'dd-hp-sum-done'
      : 'dd-hp-sum-hint';
    var statusTxt = summary.partyCount === 0
      ? (en ? '🧭 No active party' : '🧭 暂无出战小队')
      : (en
        ? ('🧭 Party Paths ' + summary.specializedCount + '/' + summary.partyCount + ' Specialized')
        : ('🧭 出战小队道途专精 ' + summary.specializedCount + '/' + summary.partyCount));

    var pills = summary.members.map(function (m) {
      var cls = 'dd-hp-member-btn' + (m.isSelected ? ' active' : '') + (m.isSpecialized ? ' spec' : '');
      var mAria = 'R' + m.rank + ' ' + m.name + ' · ' + m.pathName;
      return '<button type="button" class="' + cls + '" data-path-hero-uid="' + escHtml(m.uid) + '" aria-pressed="' + (m.isSelected ? 'true' : 'false') + '" aria-label="' + escHtml(mAria) + '">' +
        '<span class="dd-hp-m-rank">R' + m.rank + '</span>' +
        '<span class="dd-hp-m-name">' + escHtml(m.name) + '</span>' +
        '<span class="dd-hp-m-path">' + m.pathIcon + ' ' + escHtml(m.pathName) + '</span>' +
      '</button>';
    }).join('');

    return (
      '<div id="ddPathPartyStrip" class="dd-hp-strip" role="region" aria-label="' + escHtml(en ? 'Party hero path quick switch' : '出战小队道途快速切换') + '">' +
        '<div class="dd-hp-strip-head">' +
          '<span class="dd-hp-sum-pill ' + statusCls + '">' + statusTxt + '</span>' +
          '<span class="dd-hp-tip">' + (en ? 'Tap hero to compare stat deltas' : '点选出战英雄直看道途属性差值') + '</span>' +
        '</div>' +
        '<div class="dd-hp-member-row">' + pills + '</div>' +
      '</div>'
    );
  }

  function buildDeltaChipsHtml(deltas, isActive, lang) {
    var en = lang === 'en';
    if (isActive) {
      return '<div class="dd-hp-delta-row"><span class="dd-hp-d-cur">★ ' + (en ? 'Active Path Baseline' : '当前启用道途基准') + '</span></div>';
    }
    if (!deltas || !deltas.length) {
      return '<div class="dd-hp-delta-row"><span class="dd-hp-d-eq">' + (en ? 'Same base stats' : '基础属性持平') + '</span></div>';
    }
    var chips = deltas.map(function (d) {
      return '<span class="dd-hp-d-chip ' + (d.positive ? 'pos' : 'neg') + '">' + escHtml(d.label) + '</span>';
    }).join('');
    return '<div class="dd-hp-delta-row"><span class="dd-hp-d-lbl">' + (en ? 'vs Cur:' : '较当前:') + '</span>' + chips + '</div>';
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddHeroPathDeltaStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddHeroPathDeltaStyles';
    st.textContent = [
      '.dd-hp-strip{margin:6px 0 10px;padding:8px 9px;background:rgba(20,16,36,0.92);border:1px solid rgba(142,118,184,0.44);border-radius:10px;display:flex;flex-direction:column;gap:7px;}',
      '.dd-hp-strip-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;}',
      '.dd-hp-sum-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;}',
      '.dd-hp-sum-done{background:rgba(22,82,58,0.92);border:1px solid rgba(92,218,162,0.68);color:#c8ffe4;}',
      '.dd-hp-sum-hint{background:rgba(56,42,88,0.94);border:1px solid rgba(212,175,92,0.58);color:#ffe9b5;}',
      '.dd-hp-tip{font-size:11px;color:#b8acd0;}',
      '.dd-hp-member-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}',
      '@media (min-width:720px){.dd-hp-member-row{grid-template-columns:repeat(4,minmax(0,1fr));}}',
      '.dd-hp-member-btn{min-height:44px;padding:6px 8px;border-radius:9px;background:rgba(36,29,58,0.94);border:1px solid rgba(142,120,180,0.45);color:#efe6ff;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;cursor:pointer;text-align:left;box-sizing:border-box;}',
      '.dd-hp-member-btn.active{background:rgba(70,50,108,0.96);border-color:#f5c556;box-shadow:0 0 0 1px rgba(245,197,86,0.45);}',
      '.dd-hp-member-btn.spec .dd-hp-m-path{color:#9ff7cb;}',
      '.dd-hp-m-rank{font-size:10px;font-weight:900;color:#ffd875;}',
      '.dd-hp-m-name{font-size:11.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;}',
      '.dd-hp-m-path{font-size:10.5px;color:#c9bedf;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;}',
      '.dd-hp-delta-row{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:5px;}',
      '.dd-hp-d-lbl{font-size:10.5px;color:#b6a9ce;font-weight:700;}',
      '.dd-hp-d-chip{display:inline-flex;align-items:center;padding:1px 6px;border-radius:6px;font-size:10.5px;font-weight:800;}',
      '.dd-hp-d-chip.pos{background:rgba(22,82,58,0.92);border:1px solid rgba(92,218,162,0.58);color:#c8ffe4;}',
      '.dd-hp-d-chip.neg{background:rgba(94,32,36,0.92);border:1px solid rgba(238,118,118,0.58);color:#ffd2d2;}',
      '.dd-hp-d-cur{font-size:10.5px;font-weight:800;color:#ffe494;}',
      '.dd-hp-d-eq{font-size:10.5px;color:#b8acd0;}',
    ].join('');
    document.head.appendChild(st);
  }

  function enhanceCampHeroPaths(state, opts) {
    if (typeof document === 'undefined') return 0;
    opts = opts || {};
    var box = document.getElementById('campHeroPathsSection');
    if (!box) return 0;
    var sel = document.getElementById('campPathHeroSelect');
    if (!sel) return 0;
    injectStyles();

    var liveG = state || (root.DDAppState && root.DDAppState.G) || null;
    if (!liveG || !Array.isArray(liveG.roster)) return 0;
    var ddSystems = opts.ddSystems || root.DDSystems;
    var lang = (liveG.lang === 'en' || (!liveG.lang && root.__DD_LANG__ === 'en')) ? 'en' : 'zh';
    var selectedUid = sel.value;
    var hero = liveG.roster.find(function (h) { return h && h.uid === selectedUid; }) || liveG.roster[0];
    if (!hero) return 0;

    // 1. Mount party quick-switch strip right below .camp-paths-bar
    var prevStrip = box.querySelector('#ddPathPartyStrip');
    if (prevStrip && prevStrip.parentNode) prevStrip.parentNode.removeChild(prevStrip);
    var summary = computePartyPathSummary(liveG, hero.uid, ddSystems);
    var wrapStrip = document.createElement('div');
    wrapStrip.innerHTML = buildPartyStripHtml(summary, lang);
    var stripNode = wrapStrip.firstElementChild;
    var grid = box.querySelector('.camp-paths-grid');
    if (stripNode && grid && grid.parentNode) {
      grid.parentNode.insertBefore(stripNode, grid);
      stripNode.querySelectorAll('[data-path-hero-uid]').forEach(function (btn) {
        btn.onclick = function () {
          var targetUid = btn.getAttribute('data-path-hero-uid');
          var liveSel = document.getElementById('campPathHeroSelect');
          if (liveSel && targetUid && liveSel.value !== targetUid) {
            try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.68, pitchMul: 1.04 }); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
            liveSel.value = targetUid;
            if (typeof liveSel.onchange === 'function') liveSel.onchange();
            else liveSel.dispatchEvent(new Event('change'));
          }
        };
      });
    }

    // 2. Inject stat delta chips into each .camp-path-card
    var activePathId = resolvePathObj(hero, liveG, ddSystems).id;
    var cards = box.querySelectorAll('.camp-path-card[data-camp-path-id]');
    var updated = 0;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var pid = card.getAttribute('data-camp-path-id');
      var prevDelta = card.querySelector('.dd-hp-delta-row');
      if (prevDelta && prevDelta.parentNode) prevDelta.parentNode.removeChild(prevDelta);
      var isAct = pid === activePathId;
      var deltas = isAct ? [] : computePathStatDeltas(hero, pid, activePathId, ddSystems, lang);
      var w = document.createElement('div');
      w.innerHTML = buildDeltaChipsHtml(deltas, isAct, lang);
      if (w.firstElementChild) {
        card.appendChild(w.firstElementChild);
        updated++;
      }
    }
    return updated;
  }

  var api = {
    computeEffectiveSnapshot: computeEffectiveSnapshot,
    computePathStatDeltas: computePathStatDeltas,
    computePartyPathSummary: computePartyPathSummary,
    buildPartyStripHtml: buildPartyStripHtml,
    buildDeltaChipsHtml: buildDeltaChipsHtml,
    enhanceCampHeroPaths: enhanceCampHeroPaths,
  };

  if (typeof document !== 'undefined') {
    var _bootPathDelta = function () {
      var box = document.getElementById('campHeroPathsSection');
      if (box && document.getElementById('campPathHeroSelect') && !document.getElementById('ddPathPartyStrip')) {
        enhanceCampHeroPaths((root.DDAppState && root.DDAppState.G) || null, {});
      }
    };
    if (typeof window !== 'undefined' && window.addEventListener && !root.__ddHeroPathDeltaLangBound) {
      root.__ddHeroPathDeltaLangBound = true;
      window.addEventListener('dd:lang-changed', function () {
        if (document.getElementById('campHeroPathsSection') && document.getElementById('campPathHeroSelect')) {
          enhanceCampHeroPaths((root.DDAppState && root.DDAppState.G) || null, {});
        }
      });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _bootPathDelta);
    else _bootPathDelta();
  }

  root.DDHeroPathDeltaStrip = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_combat_tactical_preview.js === */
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
          : ('站位 ' + fmtRanks(skillObj.fromRanks) + '→' + fmtRanks(skillObj.targetRanks))
      });
    }

    if (skillObj.dmgMax > 0) {
      var minD = Math.max(1, Math.round(Number(skillObj.dmgMin || 1)));
      var maxD = Math.max(minD, Math.round(Number(skillObj.dmgMax || minD)));
      badges.push({ kind: 'dmg', text: en ? ('Est ' + minD + '-' + maxD) : ('基准伤 ' + minD + '-' + maxD) });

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
          text: en ? ('LETHAL: ' + guaranteedKill.name) : ('必杀 ' + guaranteedKill.name + '（余' + guaranteedKill.hp + 'HP）')
        });
      } else if (likelyKill) {
        badges.push({
          kind: 'kill-likely',
          text: en ? ('LIKELY: ' + likelyKill.name) : ('高概率斩杀 ' + likelyKill.name + '（余' + likelyKill.hp + 'HP）')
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

/* === MODULE: dd_rpg/dd_embark_readiness_banner.js === */
/* M5_R78: Hamlet Pre-Embark Squad Readiness & Elemental Coverage Strip (Standalone Additive Module) */
(function (global) {
  'use strict';
  if (global.__DD_EMBARK_READINESS_BANNER_V1__) return;
  global.__DD_EMBARK_READINESS_BANNER_V1__ = true;

  function isEn(snap) {
    try {
      if (snap && (snap.lang === 'en' || snap.lang === 'zh')) return snap.lang === 'en';
      if (typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
        var s = global.__DD_GET_SAVE_SNAPSHOT__();
        if (s && (s.lang === 'en' || s.lang === 'zh')) return s.lang === 'en';
      }
      if (global.G && global.G.lang) return String(global.G.lang).toLowerCase().indexOf('en') === 0;
      if (typeof global.DD_LANG === 'string') return /^en/i.test(global.DD_LANG);
      if (typeof global.__DD_LANG === 'string') return /^en/i.test(global.__DD_LANG);
      if (typeof global.__DD_LANG__ === 'string') return /^en/i.test(global.__DD_LANG__);
      if (typeof document !== 'undefined') {
        var dl = document.documentElement && document.documentElement.lang;
        if (dl) return /^en/i.test(dl);
        var langBtn = document.getElementById('btnLangHamlet') || document.getElementById('btnLangStage');
        if (langBtn && /中文/.test(langBtn.textContent || '')) return true;
      }
      if (global.localStorage) {
        var saved = global.localStorage.getItem('dd_lang') || global.localStorage.getItem('overload_dd_lang_v1');
        if (saved) return /^en/i.test(saved);
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  function computeReadiness(saveSnap) {
    var snap = saveSnap;
    if (!snap && typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
      try { snap = global.__DD_GET_SAVE_SNAPSHOT__(); } catch (_) { snap = null; }
    }
    var party = [];
    var _pids = (snap && Array.isArray(snap.partyUids)) ? snap.partyUids : ((snap && Array.isArray(snap.party)) ? snap.party : null);
    if (snap && _pids && Array.isArray(snap.roster)) {
      for (var i = 0; i < _pids.length; i++) {
        var pid = _pids[i];
        var h = snap.roster.find(function (u) { return u && (u.uid === pid || u.id === pid); });
        if (h) party.push(h);
      }
    }
    var slotsFilled = 0;
    var maxSlots = Math.max(1, party.length) * 8;
    var highStress = 0;
    var wounded = 0;
    var elems = Object.create(null);

    for (var j = 0; j < party.length; j++) {
      var u = party[j];
      var eq = u && u.equipment;
      if (eq && typeof eq === 'object') {
        slotsFilled += Object.keys(eq).filter(function (k) { return !!eq[k]; }).length;
      }
      if ((Number(u && u.stress) || 0) >= 50) highStress++;
      var maxHp = Math.max(1, Number(u && u.maxHp) || 50);
      var hp = (u && u.hp != null) ? Number(u.hp) : maxHp;
      if (hp < maxHp * 0.7) wounded++;
      var tpl = (global.DD_HERO_BY_ID && u) ? (global.DD_HERO_BY_ID[u.heroId || u.tplId || u.id] || u) : u;
      var skills = (tpl && Array.isArray(tpl.skills)) ? tpl.skills : [];
      for (var s = 0; s < skills.length; s++) {
        var sk = skills[s];
        if (sk && sk.element) elems[sk.element] = true;
      }
    }
    var elemCount = Object.keys(elems).length;
    var readyLevel = (party.length >= 4 && highStress === 0 && wounded === 0)
      ? (slotsFilled >= 8 ? 'optimal' : 'ready')
      : 'warn';

    return {
      partyCount: party.length,
      slotsFilled: slotsFilled,
      maxSlots: maxSlots,
      highStress: highStress,
      wounded: wounded,
      elemCount: elemCount,
      readyLevel: readyLevel
    };
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R78EmbarkReadinessStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddM5R78EmbarkReadinessStyle';
    st.textContent = [
      '.dd-embark-readiness-bar{display:flex;flex-wrap:nowrap;overflow:hidden;align-items:center;justify-content:center;gap:3px;margin:2px 0;padding:2px 4px;border-radius:8px;background:rgba(16,12,32,0.86);border:1px solid rgba(167,139,250,0.32);font-size:10px;line-height:1.15;color:#e8e3ff;box-sizing:border-box;max-width:100%;}',
      '.dd-er-pill{display:inline-flex;align-items:center;gap:2px;padding:2px 6px;border-radius:6px;font-weight:700;white-space:nowrap;}',
      '.dd-er-pill.is-ok{background:rgba(52,211,153,0.16);color:#a7f3d0;border:1px solid rgba(52,211,153,0.36);}',
      '.dd-er-pill.is-info{background:rgba(56,189,248,0.16);color:#bae6fd;border:1px solid rgba(56,189,248,0.34);}',
      '.dd-er-pill.is-warn{background:rgba(248,113,113,0.2);color:#fecaca;border:1px solid rgba(248,113,113,0.45);}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function renderReadiness(customSnap) {
    if (typeof document === 'undefined') return null;
    var btn = document.getElementById('btnQuickLaunch');
    if (!btn || !btn.parentNode) return null;
    ensureStyle();
    var bar = document.getElementById('ddEmbarkReadinessBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddEmbarkReadinessBar';
      bar.className = 'dd-embark-readiness-bar';
      btn.parentNode.insertBefore(bar, btn);
    }
    var r = computeReadiness(customSnap);
    var en = isEn(customSnap);
    bar.setAttribute('role', 'status');
    bar.setAttribute('aria-live', 'polite');
    bar.setAttribute('aria-label', en ? 'Pre-embark squad readiness' : '出征前小队整备状态');
    var pills = [];
    pills.push({
      cls: r.slotsFilled >= 8 ? 'is-ok' : 'is-info',
      txt: en ? ('Gear ' + r.slotsFilled + '/' + r.maxSlots) : ('装备 ' + r.slotsFilled + '/' + r.maxSlots + '槽')
    });
    pills.push({
      cls: r.highStress > 0 ? 'is-warn' : 'is-ok',
      txt: r.highStress > 0
        ? (en ? ('! Stress ' + r.highStress) : ('! ' + r.highStress + '人高压'))
        : (en ? 'Stress OK' : '压力良好')
    });
    if (r.wounded > 0) {
      pills.push({
        cls: 'is-warn',
        txt: en ? ('❤️ Wounded ' + r.wounded) : ('❤️ ' + r.wounded + '人残血')
      });
    }
    pills.push({
      cls: r.elemCount >= 2 ? 'is-ok' : 'is-info',
      txt: en ? (r.elemCount + ' Elems') : (r.elemCount + '系元素')
    });
    bar.innerHTML = pills.map(function (p) {
      return '<span class="dd-er-pill ' + p.cls + '">' + p.txt + '</span>';
    }).join('');
    return r;
  }

  function boot() {
    if (typeof document === 'undefined') return;
    ensureStyle();
    renderReadiness();
    if (!global.__ddEmbarkReadinessLangBound) {
      global.__ddEmbarkReadinessLangBound = true;
      document.addEventListener('click', function (ev) {
        var t = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet, #btnLangStage, [data-sec="secExpedition"]') : null;
        if (t) setTimeout(function () { renderReadiness(); }, 30);
      }, true);
      if (typeof global.addEventListener === 'function') {
        global.addEventListener('dd:lang-changed', function () { renderReadiness(); });
      }
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }

  var api = {
    version: 'm5_r78_v1',
    computeReadiness: computeReadiness,
    renderReadiness: renderReadiness
  };
  global.DDEmbarkReadinessBanner = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_torch_tier_intel.js === */
/* M5_R79: Dungeon Torch Light-Tier Real-Time Modifiers & Threshold Popover (Standalone Additive Module) */
(function (global) {
  'use strict';
  if (global.__DD_TORCH_TIER_INTEL_V1__) return;
  global.__DD_TORCH_TIER_INTEL_V1__ = true;

  var TIERS = [
    {
      id: 'radiant',
      min: 75,
      max: 100,
      zh: '炽耀',
      en: 'Radiant',
      color: '#fde68a',
      border: 'rgba(251,191,36,0.55)',
      buffZh: '侦查 +15% · 英雄闪避 +4 · 奇袭敌方↑',
      buffEn: 'Scout +15% · Hero Dodge +4 · Surprise ↑',
      riskZh: '受压正常（1.0×）· 常规掉落',
      riskEn: 'Normal Stress (1.0x) · Base Loot',
      nextThreshold: 74,
      nextZh: '微光'
    },
    {
      id: 'dim',
      min: 50,
      max: 74,
      zh: '微光',
      en: 'Dim',
      color: '#fdba74',
      border: 'rgba(251,146,60,0.55)',
      buffZh: '战利品 +10% · 英雄暴击 +2%',
      buffEn: 'Loot +10% · Hero Crit +2%',
      riskZh: '受压 +10% · 敌方精准 +4',
      riskEn: 'Stress +10% · Enemy ACC +4',
      nextThreshold: 49,
      nextZh: '昏暗'
    },
    {
      id: 'shadowy',
      min: 25,
      max: 49,
      zh: '昏暗',
      en: 'Shadowy',
      color: '#c4b5fd',
      border: 'rgba(167,139,250,0.58)',
      buffZh: '战利品 +25% · 英雄暴击 +5%',
      buffEn: 'Loot +25% · Hero Crit +5%',
      riskZh: '受压 +20% · 敌方伤害 +12%',
      riskEn: 'Stress +20% · Enemy DMG +12%',
      nextThreshold: 24,
      nextZh: '漆黑'
    },
    {
      id: 'pitch_black',
      min: 0,
      max: 24,
      zh: '漆黑',
      en: 'Pitch Black',
      color: '#fda4af',
      border: 'rgba(244,63,94,0.62)',
      buffZh: '战利品 +50% · 英雄暴击 +8%',
      buffEn: 'Loot +50% · Hero Crit +8%',
      riskZh: '高危：受压 +40% · 敌方伤害 +25%',
      riskEn: 'Danger: Stress +40% · Enemy DMG +25%',
      nextThreshold: null,
      nextZh: null
    }
  ];

  function isEn() {
    try {
      if (typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global.G && global.G.lang) return String(global.G.lang).toLowerCase().indexOf('en') === 0;
      if (typeof global.DD_LANG === 'string') return /^en/i.test(global.DD_LANG);
      if (typeof global.__DD_LANG === 'string') return /^en/i.test(global.__DD_LANG);
      if (typeof document !== 'undefined') {
        var dl = document.documentElement && document.documentElement.lang;
        if (dl) return /^en/i.test(dl);
        var langBtn = document.getElementById('btnLangHamlet') || document.getElementById('btnLangStage');
        if (langBtn && /中文/.test(langBtn.textContent || '')) return true;
      }
      if (global.localStorage) {
        var saved = global.localStorage.getItem('dd_lang') || global.localStorage.getItem('overload_dd_lang_v1');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function readLiveTorch() {
    if (global.__DD_LIVE_COMBAT__ && global.__DD_LIVE_COMBAT__.status === 'ongoing' && typeof global.__DD_LIVE_COMBAT__.torch === 'number') {
      return Math.max(0, Math.min(100, Math.round(global.__DD_LIVE_COMBAT__.torch)));
    }
    if (typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
      try {
        var snap = global.__DD_GET_SAVE_SNAPSHOT__();
        if (snap && snap.exp && typeof snap.exp.torch === 'number') {
          return Math.max(0, Math.min(100, Math.round(snap.exp.torch)));
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    if (typeof document !== 'undefined') {
      var pill = document.getElementById('btnStageTorch');
      if (pill) {
        var m = /(\d{1,3})/.exec(pill.textContent || '');
        if (m) return Math.max(0, Math.min(100, parseInt(m[1], 10)));
      }
      var fill = document.getElementById('stageTorchFill');
      if (fill && fill.style && fill.style.width) {
        var w = parseFloat(fill.style.width);
        if (!isNaN(w)) return Math.max(0, Math.min(100, Math.round(w)));
      }
    }
    return 100;
  }

  function getTorchTierInfo(torchVal, en) {
    var v = (typeof torchVal === 'number' && !isNaN(torchVal))
      ? Math.max(0, Math.min(100, Math.round(torchVal)))
      : readLiveTorch();
    var tier = TIERS[TIERS.length - 1];
    for (var i = 0; i < TIERS.length; i++) {
      if (v >= TIERS[i].min && v <= TIERS[i].max) {
        tier = TIERS[i];
        break;
      }
    }
    var deltaToNext = (tier.nextThreshold != null) ? Math.max(1, v - tier.nextThreshold) : 0;
    return {
      torch: v,
      id: tier.id,
      label: en ? tier.en : tier.zh,
      color: tier.color,
      border: tier.border,
      buff: en ? tier.buffEn : tier.buffZh,
      risk: en ? tier.riskEn : tier.riskZh,
      deltaToNext: deltaToNext,
      nextLabel: tier.nextZh
    };
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R79TorchIntelStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddM5R79TorchIntelStyle';
    st.textContent = [
      '.dd-torch-intel-pop{position:fixed;top:98px;right:8px;width:min(252px,calc(100vw - 16px));padding:8px 10px;border-radius:10px;background:rgba(16,12,32,0.95);border:1px solid rgba(251,191,36,0.5);box-shadow:0 8px 24px rgba(0,0,0,0.65);z-index:960;font-size:11px;line-height:1.4;color:#f3eeff;box-sizing:border-box;display:none;}',
      '.dd-torch-intel-pop.is-open{display:block;}',
      '.dd-ti-head{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;font-weight:900;font-size:12px;}',
      '.dd-ti-close{background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#e2dcf8;border-radius:6px;padding:1px 6px;font-size:11px;cursor:pointer;}',
      '.dd-ti-row{margin:2px 0;}',
      '.dd-ti-buff{color:#a7f3d0;font-weight:700;}',
      '.dd-ti-risk{color:#fecaca;}',
      '.dd-ti-next{margin-top:4px;padding-top:4px;border-top:1px solid rgba(255,255,255,0.12);color:#cbd5e1;font-size:10.5px;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function ensurePop() {
    if (typeof document === 'undefined') return null;
    ensureStyle();
    var pop = document.getElementById('ddTorchTierIntelPop');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'ddTorchTierIntelPop';
      pop.className = 'dd-torch-intel-pop';
      document.body.appendChild(pop);
    }
    return pop;
  }

  function showIntel(customTorch) {
    var pop = ensurePop();
    if (!pop) return null;
    var en = isEn();
    var info = getTorchTierInfo(customTorch, en);
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', en ? 'Torch light-tier modifiers' : '火把光阶效果说明');
    pop.style.borderColor = info.border;
    pop.innerHTML =
      '<div class="dd-ti-head">' +
        '<span style="color:' + info.color + ';">🔥 ' + info.torch + ' · ' + info.label + '</span>' +
        '<button type="button" class="dd-ti-close" id="btnCloseTorchIntel" aria-label="' + (en ? 'Close torch light-tier info' : '关闭火把光阶说明') + '" title="' + (en ? 'Close' : '关闭') + '"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>' +
      '</div>' +
      '<div class="dd-ti-row dd-ti-buff">★ ' + info.buff + '</div>' +
      '<div class="dd-ti-row dd-ti-risk">⚠ ' + info.risk + '</div>' +
      (info.deltaToNext > 0
        ? ('<div class="dd-ti-next">' + (en ? ('Next tier in -' + info.deltaToNext + ' torch') : ('再降 ' + info.deltaToNext + ' 点火把 → 进入「' + info.nextLabel + '」')) + '</div>')
        : ('<div class="dd-ti-next">' + (en ? 'Minimum light tier (max loot / max danger)' : '已达最低光阶（战利品最高 / 高危状态）') + '</div>'));
    pop.classList.add('is-open');
    var clsBtn = document.getElementById('btnCloseTorchIntel');
    if (clsBtn) clsBtn.onclick = function () {
      try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.62 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      hideIntel();
    };
    return info;
  }

  function hideIntel() {
    var pop = (typeof document !== 'undefined') ? document.getElementById('ddTorchTierIntelPop') : null;
    if (pop) pop.classList.remove('is-open');
  }

  function toggleIntel(customTorch) {
    var pop = ensurePop();
    if (!pop) return null;
    if (pop.classList.contains('is-open')) {
      hideIntel();
      return null;
    }
    return showIntel(customTorch);
  }

  function boot() {
    if (typeof document === 'undefined') return;
    ensureStyle();
    var pill = document.getElementById('btnStageTorch');
    if (pill && !pill.__ddTorchIntelBound) {
      pill.__ddTorchIntelBound = true;
      pill.addEventListener('mouseenter', function () { showIntel(); });
      pill.addEventListener('mouseleave', function () { hideIntel(); });
      pill.addEventListener('contextmenu', function (ev) {
        ev.preventDefault();
        toggleIntel();
      });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }

  var api = {
    version: 'm5_r79_v1',
    getTorchTierInfo: getTorchTierInfo,
    showIntel: showIntel,
    hideIntel: hideIntel,
    toggleIntel: toggleIntel
  };
  global.DDTorchTierIntel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_m5_r93_mobile_subtraction.js === */
/* M5_B07D_R93: Mobile First-Screen Subtraction & First-3-Minutes Clean UX
 * Strictly mobile-scoped (<= 768px). Preserves 100% of features via 1-tap <details> folds
 * while removing information-wall clutter and duplicate docks from the first screen.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DD_M5_R93_SUBTRACTION_INIT__) return;
  window.__DD_M5_R93_SUBTRACTION_INIT__ = true;

  function isMobileViewport() {
    return window.innerWidth <= 768;
  }

  const FOLD_ICONS = {
    ddMobFacFold: '<svg class="dd-ui-svg dd-fold-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 20V9l4-3 4 3 4-3 4 3v11H4z" fill="#caa46a" stroke="#160f0d" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 20v-5h4v5" fill="#2d1e3e" stroke="#160f0d" stroke-width="1.5"/></svg>',
    ddMobRosterToolsFold: '<svg class="dd-ui-svg dd-fold-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="#f4b942" stroke="#160f0d" stroke-width="1.6"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" stroke="#d8c7eb" stroke-width="1.8" stroke-linecap="round"/></svg>',
    ddMobExpTelemetryFold: '<svg class="dd-ui-svg dd-fold-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 18V9h4v9H4zm6 0V5h4v13h-4zm6 0v-6h4v6h-4z" fill="#93c5fd" stroke="#160f0d" stroke-width="1.6" stroke-linejoin="round"/></svg>'
  };
  function setFoldSummaryHtml(sumEl, foldId, labelText) {
    if (!sumEl) return;
    sumEl.innerHTML = '<span style="display:inline-flex;align-items:center;min-width:0;">' + (FOLD_ICONS[foldId] || '') + '<span>' + labelText + '</span></span>';
  }
  function ensureFold(id, summaryText, parent, beforeNode) {
    let det = document.getElementById(id);
    if (!det) {
      det = document.createElement('details');
      det.id = id;
      det.className = 'dd-mob-fold';
      det.setAttribute('role', 'region');
      det.setAttribute('aria-label', summaryText);
      const sum = document.createElement('summary');
      sum.className = 'dd-mob-fold-sum';
      setFoldSummaryHtml(sum, id, summaryText);
      det.appendChild(sum);
      det.addEventListener('toggle', () => {
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('ui_click', { gainScale: 0.55, pitchMul: det.open ? 1.06 : 0.94 }); } catch (_) {}
      });
      const body = document.createElement('div');
      body.className = 'dd-mob-fold-body';
      det.appendChild(body);
      if (beforeNode && beforeNode.parentNode === parent) {
        parent.insertBefore(det, beforeNode);
      } else {
        parent.appendChild(det);
      }
    } else {
      det.setAttribute('aria-label', summaryText);
      const sum = det.querySelector('.dd-mob-fold-sum');
      if (sum && sum.textContent.trim() !== summaryText) setFoldSummaryHtml(sum, id, summaryText);
    }
    return det;
  }

  function moveIntoFold(el, foldId, summaryText, parent, beforeNode) {
    if (!el || !parent) return;
    const det = ensureFold(foldId, summaryText, parent, beforeNode);
    const body = det.querySelector('.dd-mob-fold-body');
    if (body && el.parentNode !== body) {
      body.appendChild(el);
    }
  }

  function syncQuickstartFooterClass() {
    const qs = document.getElementById('ddQuickStartCard');
    const sec = document.getElementById('secStagecoach');
    const hamlet = document.getElementById('hamletView');
    const qsVisible = !!(
      isMobileViewport() &&
      qs &&
      sec && !sec.classList.contains('hidden') &&
      hamlet && !hamlet.classList.contains('hidden') &&
      qs.offsetParent !== null &&
      qs.getBoundingClientRect().height > 20
    );
    if (document.body && document.body.classList) document.body.classList.toggle('dd-r93-qs-clean', qsVisible);
  }

  function applyMobileSubtraction() {
    syncQuickstartFooterClass();
    if (!isMobileViewport()) return;
    const _isEnMob = !!(window.DD_LANG === 'en' || window.__DD_LANG__ === 'en' || (document.documentElement && /^en/i.test(document.documentElement.lang || '')) || (document.getElementById('btnLangHamlet') && /中文/.test(document.getElementById('btnLangHamlet').textContent || '')));
    const _sFac = document.querySelector('#ddMobFacFold > summary');
    if (_sFac) setFoldSummaryHtml(_sFac, 'ddMobFacFold', _isEnMob ? 'Town Upgrades & Filters (Tap to expand)' : '城镇设施升级与招募筛选（点击展开）');
    const _sRt = document.querySelector('#ddMobRosterToolsFold > summary');
    if (_sRt) setFoldSummaryHtml(_sRt, 'ddMobRosterToolsFold', _isEnMob ? 'Party Presets & Roster Filters (Tap to expand)' : '编队预设与花名册筛选（点击展开）');
    const _sExp = document.querySelector('#ddMobExpTelemetryFold > summary');
    if (_sExp) setFoldSummaryHtml(_sExp, 'ddMobExpTelemetryFold', _isEnMob ? 'Power Rating, Achievements & Guide (Tap to expand)' : '战力评估、成就与新手进度（点击展开）');

    // 1. Stagecoach (#secStagecoach): fold Town Facilities + Party Presets/Roster Toolbar
    const secSc = document.getElementById('secStagecoach');
    if (secSc) {
      const scGrid = document.getElementById('stagecoachGrid');
      if (scGrid) {
        ['hamletFacilitiesBar', 'ddStagecoachAdvisorBar'].forEach((cid) => {
          const el = document.getElementById(cid);
          if (el && el.parentNode === secSc) {
            moveIntoFold(
              el,
              'ddMobFacFold',
              ((window.DD_LANG === 'en' || (document.getElementById('btnLangHamlet') && /中文/.test(document.getElementById('btnLangHamlet').textContent || ''))) ? 'Town Upgrades & Filters (Tap to expand)' : '城镇设施升级与招募筛选（点击展开）'),
              secSc,
              scGrid
            );
          }
        });
      }

      const rosterGrid = document.getElementById('rosterGrid');
      if (rosterGrid) {
        ['ddPartyPresetBar', 'ddRosterToolbar', 'ddPartyPresetsCard'].forEach((cid) => {
          const el = document.getElementById(cid);
          if (el && el.parentNode === secSc) {
            moveIntoFold(
              el,
              'ddMobRosterToolsFold',
              ((window.DD_LANG === 'en' || window.__DD_LANG === 'en' || (document.documentElement && /^en/i.test(document.documentElement.lang || '')) || (document.getElementById('btnLangHamlet') && /中文/.test(document.getElementById('btnLangHamlet').textContent || ''))) ? 'Party Presets & Roster Filters (Tap to expand)' : '编队预设与花名册筛选（点击展开）'),
              secSc,
              rosterGrid
            );
          }
        });
      }
    }

    // 2. Expedition (#secExpedition): bring Region Map + Supply Presets to Screen 1,
    //    fold secondary telemetry bars, and move Daily Seed hub below Region Map
    const secExp = document.getElementById('secExpedition');
    if (secExp) {
      const regionGrid = document.getElementById('regionMapGrid');
      const supplyBar = document.getElementById('ddSupplyPresetBar');
      const sectionBar = Array.from(secExp.children).find(
        (el) => el.classList && el.classList.contains('section-bar')
      );
      const anchorBefore = sectionBar || supplyBar || regionGrid;

      ['ddReadinessGuardBar', 'ddExpeditionReadinessHost', 'ddOnboardingHost', 'ddExpeditionIntelBar'].forEach((cid) => {
        const el = document.getElementById(cid);
        if (el && el.parentNode === secExp) {
          moveIntoFold(
            el,
            'ddMobExpTelemetryFold',
            ((window.DD_LANG === 'en' || window.__DD_LANG === 'en' || (document.documentElement && /^en/i.test(document.documentElement.lang || '')) || (document.getElementById('btnLangHamlet') && /中文/.test(document.getElementById('btnLangHamlet').textContent || ''))) ? 'Power Rating, Achievements & Guide (Tap to expand)' : '战力评估、成就与新手进度（点击展开）'),
            secExp,
            anchorBefore
          );
        }
      });

      // Place Daily Seed / Build Code hub cleanly right after regionMapGrid so dungeons appear on Screen 1
      const hubCard = document.getElementById('ddM5R39HubCard');
      if (hubCard && regionGrid && hubCard.parentNode === secExp && hubCard.compareDocumentPosition(regionGrid) & Node.DOCUMENT_POSITION_FOLLOWING) {
        if (regionGrid.nextSibling) {
          secExp.insertBefore(hubCard, regionGrid.nextSibling);
        } else {
          secExp.appendChild(hubCard);
        }
      }
    }
  }

  function scheduleApply() {
    if (scheduleApply._t) clearTimeout(scheduleApply._t);
    scheduleApply._t = setTimeout(applyMobileSubtraction, 60);
  }

  function boot() {
    applyMobileSubtraction();
    setTimeout(applyMobileSubtraction, 120);
    setTimeout(applyMobileSubtraction, 360);
    setTimeout(applyMobileSubtraction, 800);
    if (window.DDEvents && typeof window.DDEvents.on === 'function') {
      ['sanctuary:render', 'sanctuary:tab_change', 'hamlet:render', 'combat:start', 'combat:turn', 'ui:refresh'].forEach((evName) => {
        window.DDEvents.on(evName, () => {
          syncQuickstartFooterClass();
          scheduleApply();
        });
      });
    }
    window.addEventListener('resize', scheduleApply, { passive: true });
    window.addEventListener('dd:lang-changed', scheduleApply);
    document.addEventListener('click', (ev) => {
      const target = ev.target && ev.target.closest
        ? ev.target.closest('#btnLangHamlet, #btnLangDungeon, #btnExpandHamlet, #btnQuickStart, .nav-pill, .nav-tab, .q-btn, #tabStagecoach, #tabExpedition, #tabPrepHub, #tabBlacksmith, #tabTavern, #tabSanitarium, #tabCodex, #btnStartExpedition, .dd-supply-preset-btn, #btnQuickLaunch')
        : null;
      if (target) {
        syncQuickstartFooterClass();
        setTimeout(applyMobileSubtraction, 60);
        setTimeout(applyMobileSubtraction, 240);
      }
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.DDM5R93MobileSubtraction = { apply: applyMobileSubtraction };
})();

/* === MODULE: dd_rpg/dd_audio_keyboard_ux.js === */
/* M5_R44: Procedural WebAudio Combat Layering & Keyboard Shortcut Accessibility UX */
(function (global) {
  'use strict';

  const CUE_SPECS = {
    hit: { freqs: [220, 140], dur: 0.09, type: 'triangle', gain: 0.14 },
    crit: { freqs: [523.25, 783.99, 1046.5], dur: 0.16, type: 'sawtooth', gain: 0.16 },
    reaction: { freqs: [392.0, 587.33, 880.0], dur: 0.22, type: 'sine', gain: 0.15 },
    boss_phase: { freqs: [110, 82.41, 65.41], dur: 0.34, type: 'sawtooth', gain: 0.18 },
    victory: { freqs: [523.25, 659.25, 783.99, 1046.5], dur: 0.28, type: 'triangle', gain: 0.15 },
  };

  let _ctx = null;
  let _cueCount = 0;
  function _isEn() {
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (global && global.localStorage) {
        const saved = global.localStorage.getItem('overload_dd_lang_v1') || global.localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }


  function isMuted() {
    try {
      if (typeof document !== 'undefined' && document.hidden) return true;
      const raw = global.localStorage && global.localStorage.getItem('dd_mod_settings_v1');
      if (raw) {
        const obj = JSON.parse(raw);
        if (obj && obj.sfxMuted) return true;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  const TIER_TO_SFX_KEY = {
    hit: 'hit',
    crit: 'crit',
    reaction: 'reaction',
    boss_phase: 'boss_phase2',
    victory: 'victory',
    heal: 'heal',
    guard: 'shield_block',
    dodge: 'dodge',
    ui: 'ui_click'
  };

  function playCombatCue(tier) {
    if (isMuted()) return { played: false, reason: 'muted_or_hidden', tier: tier };
    _cueCount += 1;
    const sfxKey = TIER_TO_SFX_KEY[tier] || 'hit';
    const engine = global && (global.DDAudioSfx || global.DDAudioSFX);
    if (engine && typeof engine.playSfx === 'function') {
      try {
        const ok = engine.playSfx(sfxKey);
        return { played: true, simulated: !ok, routed: true, sfxKey: sfxKey, tier: tier, cueCount: _cueCount };
      } catch (_) {
        return { played: false, reason: 'audio_err', tier: tier };
      }
    }
    return { played: true, simulated: true, routed: false, sfxKey: sfxKey, tier: tier, cueCount: _cueCount };
  }

  function isEditableTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
  }

  function closeTopModal() {
    if (typeof document === 'undefined') return false;
    const confirmM = document.getElementById('confirmActionModal');
    if (confirmM && !confirmM.classList.contains('hidden')) {
      if (typeof global.closeConfirmModal === 'function') global.closeConfirmModal();
      else confirmM.classList.add('hidden');
      return true;
    }
    const overlay = document.getElementById('ddHotkeyOverlay');
    if (overlay && !overlay.classList.contains('hidden')) {
      overlay.classList.add('hidden');
      overlay.style.display = 'none';
      return true;
    }
    const changelog = document.getElementById('ddChangelogFunnelModal');
    if (changelog && !changelog.classList.contains('hidden')) {
      if (global.DDChangelogFunnel && typeof global.DDChangelogFunnel.closeModal === 'function') {
        global.DDChangelogFunnel.closeModal();
      } else {
        changelog.classList.add('hidden');
      }
      return true;
    }
    const shareM = document.getElementById('ddShareCardModal');
    if (shareM && !shareM.classList.contains('hidden') && shareM.style.display !== 'none') {
      shareM.classList.add('hidden');
      shareM.style.display = 'none';
      return true;
    }
    const fbM = document.getElementById('ddFeedbackModal');
    if (fbM && fbM.classList.contains('open')) {
      fbM.classList.remove('open');
      return true;
    }
    const closeMap = [
      ['unitDetailModal', 'btnCloseUnitDetail'],
      ['glossaryModal', 'btnCloseGlossary'],
      ['settingsModal', 'btnCloseSettings'],
      ['fullMapModal', 'btnCloseFullMap'],
      ['equipScreenView', 'btnCloseEquipScreen'],
    ];
    for (let i = 0; i < closeMap.length; i++) {
      const m = document.getElementById(closeMap[i][0]);
      if (m && !m.classList.contains('hidden')) {
        const b = document.getElementById(closeMap[i][1]);
        if (b) b.click();
        else m.classList.add('hidden');
        return true;
      }
    }
    return false;
  }

  function hasAnyOpenModal() {
    if (typeof document === 'undefined') return false;
    const ids = ['confirmActionModal', 'ddHotkeyOverlay', 'ddChangelogFunnelModal', 'ddShareCardModal', 'ddFeedbackModal', 'unitDetailModal', 'glossaryModal', 'settingsModal', 'fullMapModal', 'equipScreenView', 'battleReportModal'];
    return ids.some(function (id) {
      const el = document.getElementById(id);
      if (!el) return false;
      if (id === 'ddFeedbackModal') return el.classList.contains('open');
      return !el.classList.contains('hidden') && el.style.display !== 'none';
    });
  }

  function triggerSkillBySlot(slotIndex) {
    if (typeof document === 'undefined') return false;
    const dungeon = document.getElementById('dungeonView');
    if (!dungeon || dungeon.classList.contains('hidden')) return false;
    const row = document.getElementById('hudSkillRow');
    if (!row) return false;
    const btns = Array.from(row.querySelectorAll('[data-sk]'));
    const target = btns[slotIndex];
    if (!target || target.disabled || target.dataset.usable === '0') return false;
    target.click();
    return true;
  }

  function ensureHotkeyOverlay() {
    if (typeof document === 'undefined') return null;
    const en = _isEn();
    const langTag = en ? 'en' : 'zh';
    let ov = document.getElementById('ddHotkeyOverlay');
    const isNew = !ov;
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'ddHotkeyOverlay';
      ov.className = 'modal-backdrop hidden';
      ov.style.cssText = 'position:fixed;inset:0;z-index:9995;background:rgba(8,6,18,0.82);display:none;align-items:center;justify-content:center;padding:12px;';
      document.body.appendChild(ov);
      ov.addEventListener('click', function (ev) {
        if (ev.target === ov) {
          ov.classList.add('hidden');
          ov.style.display = 'none';
        }
      });
    }
    if (isNew || ov.dataset.lang !== langTag) {
      ov.dataset.lang = langTag;
      ov.innerHTML =
        '<div style="width:min(440px,94vw);border-radius:16px;background:linear-gradient(160deg,#1a1233 0%,#100b22 100%);border:1.5px solid rgba(250,204,21,0.52);color:#f8fafc;overflow:hidden;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;padding:11px 14px;border-bottom:1px solid rgba(255,255,255,0.12);">' +
            '<strong style="font-size:15px;color:#fde68a;">' + (en ? '⌨️ Hotkeys & Layered WebAudio Guide' : '⌨️ 键鼠快捷键与音频分层说明') + '</strong>' +
            '<button type="button" id="btnCloseHotkeyOverlay" class="q-btn q-btn-coral" aria-label="Close" style="min-height:44px;min-width:44px;padding:0 12px;"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>' +
          '</div>' +
          '<div style="padding:12px 14px;font-size:12.5px;line-height:1.65;">' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">1</kbd> – <kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">5</kbd></span><span>' + (en ? 'Quick-select combat skills 1–5' : '战斗中快速选中第 1–5 号技能') + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">← / →</kbd> <kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">Tab</kbd></span><span>' + (en ? 'Cycle valid targets (or walk in corridor)' : '切换战斗目标（走廊中左右行进）') + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">Enter</kbd> / <kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">Space</kbd></span><span>' + (en ? 'Confirm focused target / armed AoE' : '确认焦点目标或已蓄力群攻') + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">E</kbd> / <kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">Q</kbd> / <kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">P</kbd></span><span>' + (en ? 'Move Fwd / Move Back / Pass turn' : '前进换位 / 后撤换位 / 跳过回合') + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">T</kbd></span><span>' + (en ? 'Light torch (corridor & combat)' : '点亮火把（走廊与战斗通用）') + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">C</kbd> / <kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">M</kbd></span><span>' + (en ? 'Toggle Codex & Glossary / Toggle audio mute' : '开关图鉴与词条百科 / 一键静音切换') + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">Esc</kbd></span><span>' + (en ? 'Cancel skill / close top modal' : '取消选技 / 关闭最顶层弹窗') + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);"><span><kbd style="padding:2px 6px;border-radius:6px;background:#312e81;color:#fde68a;">Shift + ?</kbd></span><span>' + (en ? 'Toggle this hotkey cheat sheet' : '打开 / 关闭本快捷键速查表') + '</span></div>' +
            '<div style="margin-top:10px;padding:8px 10px;border-radius:10px;background:rgba(168,85,247,0.16);border:1px solid rgba(168,85,247,0.35);font-size:12px;color:#e9d5ff;">' + (en ? '🔊 Zero-external WebAudio layering active: distinct voices for Hit / Crit / Reaction / Boss Phase / Victory; auto-mutes in background tabs.' : '🔊 已启用零外链 WebAudio 分层音效：普攻/暴击/元素反应/首领转阶段/胜利各自独立声部，切后台自动静音。') + '</div>' +
          '</div>' +
        '</div>';
      const closeBtn = document.getElementById('btnCloseHotkeyOverlay');
      if (closeBtn) closeBtn.addEventListener('click', function () {
        ov.classList.add('hidden');
        ov.style.display = 'none';
      });
    }
    return ov;
  }

  function toggleHotkeyOverlay(forceOpen) {
    const ov = ensureHotkeyOverlay();
    if (!ov) return false;
    const isHidden = ov.classList.contains('hidden');
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : isHidden;
    if (shouldOpen) {
      ov.classList.remove('hidden');
      ov.style.display = 'flex';
    } else {
      ov.classList.add('hidden');
      ov.style.display = 'none';
    }
    return shouldOpen;
  }

  function handleKeydown(ev) {
    if (!ev || ev.ctrlKey || ev.metaKey || ev.altKey || isEditableTarget(ev.target)) return { handled: false };
    if (ev.key === 'Escape') {
      if (ev.defaultPrevented) return { handled: false };
      const closed = closeTopModal();
      if (closed) { if (typeof ev.preventDefault === 'function') ev.preventDefault(); if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation(); }
      return { handled: closed, action: 'close_modal' };
    }
    if (ev.key === '?' || (ev.shiftKey && ev.key === '/')) {
      const opened = toggleHotkeyOverlay();
      return { handled: true, action: opened ? 'open_hotkeys' : 'close_hotkeys' };
    }
    if (!hasAnyOpenModal() && /^[1-5]$/.test(ev.key)) {
      if (ev.defaultPrevented) return { handled: false };
      const idx = Number(ev.key) - 1;
      const fired = triggerSkillBySlot(idx);
      if (fired && typeof ev.preventDefault === 'function') ev.preventDefault();
      return { handled: fired, action: 'skill_slot_' + (idx + 1) };
    }
    return { handled: false };
  }

  function injectFocusRingCss() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R44FocusStyle')) return;
    const st = document.createElement('style');
    st.id = 'ddM5R44FocusStyle';
    st.textContent = 'button:focus-visible,select:focus-visible,input:focus-visible,[role="button"]:focus-visible,.dd-unit[tabindex="0"]:focus-visible{outline:2px solid #fde047;outline-offset:2px;box-shadow:0 0 0 3px rgba(250,204,21,0.28);}';
    document.head.appendChild(st);
  }

  function mountSettingsHotkeyButton() {
    if (typeof document === 'undefined') return;
    const bar = document.getElementById('settingsSaveActions');
    if (!bar || document.getElementById('btnOpenHotkeyOverlay')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnOpenHotkeyOverlay';
    btn.className = 'q-btn';
    btn.style.cssText = 'min-height:44px;min-width:104px;font-size:12px;';
    btn.textContent = _isEn() ? '⌨️ Keys' : '⌨️ 快捷键';
    btn.addEventListener('click', function () { toggleHotkeyOverlay(true); });
    bar.appendChild(btn);
  }

  function boot() {
    if (typeof document === 'undefined') return;
    injectFocusRingCss();
    mountSettingsHotkeyButton();
    document.addEventListener('keydown', handleKeydown);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && _ctx && _ctx.state === 'running' && typeof _ctx.suspend === 'function') {
        _ctx.suspend();
      }
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  }

  const api = {
    CUE_SPECS: CUE_SPECS,
    playCombatCue: playCombatCue,
    handleKeydown: handleKeydown,
    toggleHotkeyOverlay: toggleHotkeyOverlay,
    closeTopModal: closeTopModal,
    getCueCount: function () { return _cueCount; },
  };

  global.DDAudioKeyboardUX = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_m6_mobile_ux_60fps.js === */
/* M6_B196_R360: Mobile UX & 60fps Guard — 320ms Long-Press Parchment Bubble, 360px Target Cycle (‹/› + Swipe), Short-Screen Expand */
(function (global) {
  'use strict';
  if (typeof document === 'undefined' || global.__DD_M6_MOBILE_UX_INIT__) return;
  global.__DD_M6_MOBILE_UX_INIT__ = true;

  const LONG_PRESS_MS = 320;
  let _lpTimer = null;
  let _lpStartX = 0;
  let _lpStartY = 0;
  let _lpFired = false;
  let _swipeStartX = 0;
  let _swipeStartY = 0;
  let _focusIdx = -1;

  function _isEn() {
    return Boolean(global.G && global.G.lang === 'en');
  }

  function _getBubble() {
    let el = document.getElementById('ddLongPressBubble');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ddLongPressBubble';
      el.className = 'dd-lp-bubble hidden';
      el.setAttribute('role', 'tooltip');
      document.body.appendChild(el);
    }
    return el;
  }

  function _hideBubble() {
    const el = document.getElementById('ddLongPressBubble');
    if (el) el.classList.add('hidden');
  }

  function _showBubbleAt(anchor, title, body) {
    if (!anchor || (!title && !body)) return;
    const legacy = document.querySelector('.dd-lp-backdrop.open, .dd-lp-sheet.open');
    if (legacy) legacy.classList.remove('open');
    const b = _getBubble();
    b.innerHTML = `<div class="dd-lp-title">${title || ''}</div>${body ? `<div class="dd-lp-body">${body}</div>` : ''}`;
    b.classList.remove('hidden');
    const r = anchor.getBoundingClientRect();
    const bw = Math.min(260, window.innerWidth - 20);
    const left = Math.max(10, Math.min(window.innerWidth - bw - 10, r.left + r.width / 2 - bw / 2));
    const top = r.top > 110 ? Math.max(10, r.top - b.offsetHeight - 10) : Math.min(window.innerHeight - b.offsetHeight - 10, r.bottom + 8);
    b.style.left = `${Math.round(left)}px`;
    b.style.top = `${Math.round(top)}px`;
  }

  function _extractInspectInfo(target) {
    const badge = target.closest('.st-vfx-badge');
    if (badge) {
      const lbl = badge.getAttribute('data-st-label') || badge.getAttribute('title') || '';
      const desc = badge.getAttribute('data-st-desc') || '';
      return { anchor: badge, title: lbl, body: desc || (_isEn() ? 'Active combat status.' : '当前生效中的战斗状态。') };
    }
    const intent = target.closest('.dd-intent-pill, .enemy-intent-pill');
    if (intent) {
      const tip = intent.getAttribute('title') || intent.textContent || '';
      return { anchor: intent, title: _isEn() ? 'Enemy Intent' : '敌方意图', body: tip };
    }
    const unit = target.closest('.dd-unit');
    if (unit) {
      const nm = (unit.querySelector('.u-name-tag') && unit.querySelector('.u-name-tag').textContent) || (_isEn() ? 'Unit' : '单位');
      const hpEl = unit.querySelector('.dd-hp-fill');
      const hpPct = hpEl ? (hpEl.style.width || '') : '';
      const intentEl = unit.querySelector('.dd-intent-pill, .enemy-intent-pill');
      const intentTxt = intentEl ? intentEl.textContent.trim() : '';
      const parts = [];
      if (hpPct) parts.push((_isEn() ? 'HP: ' : '生命: ') + hpPct);
      if (intentTxt) parts.push((_isEn() ? 'Intent: ' : '意图: ') + intentTxt);
      parts.push(_isEn() ? 'Tap to target · Long-press to inspect' : '短按锁定目标 · 长按查看状态');
      return { anchor: unit, title: nm, body: parts.join(' · ') };
    }
    return null;
  }

  function _clearLpTimer() {
    if (_lpTimer) {
      clearTimeout(_lpTimer);
      _lpTimer = null;
    }
  }

  function _onPointerDown(e) {
    _lpFired = false;
    const bubble = document.getElementById('ddLongPressBubble');
    if (bubble && !bubble.classList.contains('hidden') && !bubble.contains(e.target)) {
      _hideBubble();
    }
    const info = _extractInspectInfo(e.target);
    if (!info) return;
    _lpStartX = e.clientX || 0;
    _lpStartY = e.clientY || 0;
    _clearLpTimer();
    _lpTimer = setTimeout(() => {
      _lpFired = true;
      _showBubbleAt(info.anchor, info.title, info.body);
    }, LONG_PRESS_MS);
  }

  function _onPointerMove(e) {
    if (!_lpTimer) return;
    const dx = Math.abs((e.clientX || 0) - _lpStartX);
    const dy = Math.abs((e.clientY || 0) - _lpStartY);
    if (dx > 10 || dy > 10) _clearLpTimer();
  }

  function _onPointerEnd() {
    _clearLpTimer();
  }

  function _onClickCapture(e) {
    if (_lpFired) {
      e.preventDefault();
      e.stopPropagation();
      _lpFired = false;
    }
  }

  // === 360px Narrow-Screen Target Cycle (‹ / ›) + Stage Swipe ===
  function _getTargetableUnits() {
    const enemies = Array.from(document.querySelectorAll('#enemyFormation .dd-unit.targetable'));
    if (enemies.length) return enemies;
    const liveEnemies = Array.from(document.querySelectorAll('#enemyFormation .dd-unit:not(.is-dead):not(.is-corpse)'));
    if (liveEnemies.length) return liveEnemies;
    return Array.from(document.querySelectorAll('#heroFormation .dd-unit.targetable'));
  }

  function _cycleTarget(delta) {
    const list = _getTargetableUnits();
    if (!list.length) return;
    list.forEach(u => u.classList.remove('dd-tgt-focus'));
    _focusIdx = ((_focusIdx < 0 ? 0 : _focusIdx + delta) + list.length) % list.length;
    const picked = list[_focusIdx];
    picked.classList.add('dd-tgt-focus');
    const nmEl = picked.querySelector('.u-name-tag');
    const label = document.getElementById('ddTargetCycleLbl');
    if (label) label.textContent = nmEl ? nmEl.textContent.trim().slice(0, 8) : `#${_focusIdx + 1}`;
  }

  function _confirmFocusedTarget() {
    const list = _getTargetableUnits();
    if (!list.length) return;
    const picked = list[_focusIdx >= 0 && _focusIdx < list.length ? _focusIdx : 0];
    if (picked) {
      picked.classList.remove('dd-tgt-focus');
      picked.click();
    }
  }

  function _ensureTargetCycleBar() {
    const tray = document.querySelector('.skill-tray-wrap');
    if (!tray || document.getElementById('ddTargetCycleBar')) return;
    const bar = document.createElement('div');
    bar.id = 'ddTargetCycleBar';
    bar.className = 'dd-tgt-cycle-bar';
    bar.innerHTML =
      '<button type="button" class="q-btn tap-target-compact dd-tgt-btn" id="btnTargetPrev" aria-label="Previous Target">‹</button>' +
      '<button type="button" class="q-btn tap-target-compact dd-tgt-confirm" id="btnTargetConfirm"><span id="ddTargetCycleLbl"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" style="vertical-align:-2px"><circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 1v3M8 12v3M1 8h3M12 8h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></span></button>' +
      '<button type="button" class="q-btn tap-target-compact dd-tgt-btn" id="btnTargetNext" aria-label="Next Target">›</button>';
    tray.appendChild(bar);
    bar.querySelector('#btnTargetPrev').addEventListener('click', () => _cycleTarget(-1));
    bar.querySelector('#btnTargetNext').addEventListener('click', () => _cycleTarget(1));
    bar.querySelector('#btnTargetConfirm').addEventListener('click', _confirmFocusedTarget);
  }

  function _bindShortScreenExpand() {
    const desc = document.getElementById('hudSkillDesc');
    if (desc && !desc.dataset.m6ExpandBound) {
      desc.dataset.m6ExpandBound = '1';
      desc.addEventListener('click', () => {
        desc.classList.toggle('is-expanded');
      });
    }
  }

  function _bindStageSwipe() {
    const stage = document.getElementById('stageViewport');
    if (!stage || stage.dataset.m6SwipeBound) return;
    stage.dataset.m6SwipeBound = '1';
    stage.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches.length === 1) {
        _swipeStartX = e.touches[0].clientX;
        _swipeStartY = e.touches[0].clientY;
      }
    }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      if (!e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - _swipeStartX;
      const dy = e.changedTouches[0].clientY - _swipeStartY;
      if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        _cycleTarget(dx > 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  function _init() {
    _ensureTargetCycleBar();
    _bindShortScreenExpand();
    _bindStageSwipe();
  }

  document.addEventListener('pointerdown', _onPointerDown, { passive: true });
  document.addEventListener('pointermove', _onPointerMove, { passive: true });
  document.addEventListener('pointerup', _onPointerEnd, { passive: true });
  document.addEventListener('pointercancel', _onPointerEnd, { passive: true });
  document.addEventListener('click', _onClickCapture, true);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _init, { once: true });
  } else {
    _init();
  }

  window.addEventListener('pagehide', () => {
    _clearLpTimer();
    _hideBubble();
  });

  global.DDM6MobileUx = { cycleTarget: _cycleTarget, confirmFocusedTarget: _confirmFocusedTarget, hideBubble: _hideBubble };
})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_desktop_input_v3.js === */
/* M6_B199_R363: Unified PC Keyboard/Mouse Dispatcher + Debounced Aged-Parchment Tooltip + Crisis Auto-Wake */
(function (global) {
  'use strict';
  if (typeof document === 'undefined' || global.__DD_DESKTOP_V3_INIT__) return;
  global.__DD_DESKTOP_V3_INIT__ = true;

  const SHOW_DELAY_MS = 300;
  const HIDE_DELAY_MS = 80;
  const VIEWPORT_MARGIN = 16;

  let _showTimer = null;
  let _hideTimer = null;
  let _activeAnchor = null;
  let _kbdTargetIdx = -1;
  let _tipShowCount = 0;

  function _isEn() {
    return Boolean(global.G && global.G.lang === 'en');
  }

  function _isEditableTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
  }

  function _hasOpenModal() {
    const modals = document.querySelectorAll('.modal-backdrop, .dd-modal, #unitDetailModal, #glossaryModal, #settingsModal, #provisionModal');
    for (let i = 0; i < modals.length; i++) {
      const m = modals[i];
      if (!m || m.classList.contains('hidden')) continue;
      const st = getComputedStyle(m);
      if (st.display !== 'none' && st.visibility !== 'hidden' && parseFloat(st.opacity || '1') > 0.05) {
        return true;
      }
    }
    return false;
  }

  function _isFinePointer() {
    if (typeof window !== 'undefined' && window.innerWidth < 900) return false;
    if (global.matchMedia && global.matchMedia('(pointer: coarse)').matches) return false;
    return Boolean(global.matchMedia && global.matchMedia('(hover: hover) and (pointer: fine)').matches);
  }

  // === Debounced Aged-Parchment Hover/Focus Tooltip ===
  function _getTipEl() {
    let el = document.getElementById('ddDesktopHoverTip');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ddDesktopHoverTip';
      el.className = 'hidden';
      el.setAttribute('role', 'tooltip');
      document.body.appendChild(el);
    }
    return el;
  }

  function _clearTipTimers() {
    if (_showTimer) { clearTimeout(_showTimer); _showTimer = null; }
    if (_hideTimer) { clearTimeout(_hideTimer); _hideTimer = null; }
  }

  function _hideTipNow() {
    _clearTipTimers();
    _activeAnchor = null;
    const el = document.getElementById('ddDesktopHoverTip');
    if (el) el.classList.add('hidden');
  }

  function _extractTipData(el) {
    if (!el) return null;
    const badge = el.closest('.st-vfx-badge, .dd-intent-pill');
    if (badge) {
      const title = badge.getAttribute('data-st-label') || (_isEn() ? 'Status / Intent' : '状态 / 意图');
      const body = badge.getAttribute('data-st-desc') || badge.getAttribute('title') || badge.textContent.trim();
      return { anchor: badge, title, body };
    }
    const unit = el.closest('.dd-unit');
    if (unit) {
      const nm = (unit.querySelector('.u-name-tag') && unit.querySelector('.u-name-tag').textContent.trim()) || (_isEn() ? 'Unit' : '单位');
      const hpEl = unit.querySelector('.dd-hp-fill');
      const hpPct = hpEl ? (hpEl.style.width || '') : '';
      const intentEl = unit.querySelector('.dd-intent-pill');
      const intentTxt = intentEl ? (intentEl.getAttribute('title') || intentEl.textContent.trim()) : '';
      const parts = [];
      if (hpPct) parts.push((_isEn() ? 'HP ' : '生命 ') + hpPct);
      if (intentTxt) parts.push(intentTxt);
      parts.push(_isEn() ? 'Right-click: Full Details' : '右键查看完整详情');
      return { anchor: unit, title: nm, body: parts.join(' · ') };
    }
    return null;
  }

  function _positionAndShowTip(anchor, title, body) {
    if (!_isFinePointer()) { _hideTipNow(); return; }
    const _shp = document.getElementById('ddStatusHoverPop');
    if (_shp) { _shp.classList.remove('visible', 'show'); }
    const tip = _getTipEl();
    tip.innerHTML = `<div class="dd-dtip-title">${title}</div><div class="dd-dtip-body">${body}</div>`;
    tip.classList.remove('hidden');
    _tipShowCount++;
    const ar = anchor.getBoundingClientRect();
    const tw = tip.offsetWidth || 220;
    const th = tip.offsetHeight || 64;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // Place above anchor (never covering adjacent unit HP bars or intents); flip below if near top edge
    let left = ar.left + ar.width / 2 - tw / 2;
    left = Math.max(VIEWPORT_MARGIN, Math.min(vw - tw - VIEWPORT_MARGIN, left));
    let top = ar.top - th - 14;
    if (top < VIEWPORT_MARGIN) {
      top = Math.min(vh - th - VIEWPORT_MARGIN, ar.bottom + 14);
    }
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }

  let _lastMoveTs = 0;
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    _lastMoveTs = Date.now();
    const t = e.target && e.target.closest ? e.target.closest('.dd-unit, .st-vfx-badge, .dd-intent-pill') : null;
    if (!t && _showTimer) { clearTimeout(_showTimer); _showTimer = null; _activeAnchor = null; }
  }, true);

  function _scheduleTipShow(target) {
    if (!_isFinePointer() || _hasOpenModal()) return;
    // DD-P0-01: Mutual exclusion — enemy units & status badges are rendered by #ddStatusHoverPop
    if (target && target.closest && target.closest('#stageFloor .dd-unit:not(.hero-unit), #stageFloor .boss-unit, .st-vfx-badge[data-st-label], [data-st-label]')) {
      _hideTipNow();
      return;
    }
    const _shpActive = document.getElementById('ddStatusHoverPop');
    if (_shpActive && _shpActive.classList.contains('visible')) { _hideTipNow(); return; }
    const info = _extractTipData(target);
    if (!info) return;
    if (_hideTimer) { clearTimeout(_hideTimer); _hideTimer = null; }
    if (_activeAnchor === info.anchor && _showTimer) return;
    if (_showTimer) { clearTimeout(_showTimer); _showTimer = null; }
    _activeAnchor = info.anchor;
    const scheduledAt = Date.now();
    _showTimer = setTimeout(() => {
      _showTimer = null;
      if (Date.now() - _lastMoveTs < SHOW_DELAY_MS - 40 && _lastMoveTs > scheduledAt) return;
      if (_activeAnchor === info.anchor && document.body.contains(info.anchor) && !_hasOpenModal()) {
        _positionAndShowTip(info.anchor, info.title, info.body);
      }
    }, SHOW_DELAY_MS);
  }

  function _scheduleTipHide() {
    if (_showTimer) { clearTimeout(_showTimer); _showTimer = null; }
    _activeAnchor = null;
    if (_hideTimer) clearTimeout(_hideTimer);
    _hideTimer = setTimeout(() => {
      _hideTimer = null;
      const el = document.getElementById('ddDesktopHoverTip');
      if (el) el.classList.add('hidden');
    }, HIDE_DELAY_MS);
  }

  if (typeof window !== 'undefined') window.addEventListener('resize', _hideTipNow);
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    const t = e.target && e.target.closest ? e.target.closest('.dd-unit, .st-vfx-badge, .dd-intent-pill') : null;
    if (t) _scheduleTipShow(t);
  }, true);

  document.addEventListener('pointerout', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    const from = e.target && e.target.closest ? e.target.closest('.dd-unit, .st-vfx-badge, .dd-intent-pill') : null;
    if (from && (!e.relatedTarget || !from.contains(e.relatedTarget))) {
      _scheduleTipHide();
    }
  }, true);

  document.addEventListener('focusin', (e) => {
    const t = e.target && e.target.closest ? e.target.closest('.dd-unit, .st-vfx-badge, .dd-intent-pill') : null;
    if (t) _scheduleTipShow(t);
  }, true);

  document.addEventListener('focusout', (e) => {
    const t = e.target && e.target.closest ? e.target.closest('.dd-unit, .st-vfx-badge, .dd-intent-pill') : null;
    if (t) _scheduleTipHide();
  }, true);

  // === Unified PC Keyboard & Right-Click Dispatcher (Capture Phase for Modal/Input Isolation) ===
  function _getTargetableUnits() {
    return Array.from(document.querySelectorAll('.dd-unit.targetable, .dd-unit.ally-targetable'));
  }

  function _cycleTarget(dir) {
    const list = _getTargetableUnits();
    if (!list.length) return false;
    list.forEach(u => u.classList.remove('dd-kbd-target-focus'));
    _kbdTargetIdx = (_kbdTargetIdx + dir + list.length) % list.length;
    list[_kbdTargetIdx].classList.add('dd-kbd-target-focus');
    return true;
  }

  document.addEventListener('keydown', (ev) => {
    if (!ev || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const key = ev.key;

    // 1. Strict Input / Editable Isolation
    if (_isEditableTarget(ev.target)) {
      if (key === 'Escape') { ev.target.blur(); _hideTipNow(); }
      return;
    }

    // 2. Escape always closes tooltip or top modal, or cancels selected skill
    if (key === 'Escape') {
      _hideTipNow();
      if (_hasOpenModal()) {
        // Respect top-most modal stacking: if #confirmModal (z=2500) is open above #settingsModal, close ONLY #confirmModal
        const confirmOpen = document.querySelector('#confirmActionModal:not(.hidden), #confirmModal:not(.hidden), .dd-confirm-modal:not(.hidden)');
        if (confirmOpen) {
          const cancelBtn = confirmOpen.querySelector('#btnConfirmCancel, #btnConfirmNo, .confirm-cancel, [data-action="cancel"]');
          if (cancelBtn) {
            cancelBtn.click();
            ev.preventDefault();
            ev.stopImmediatePropagation();
          }
          return;
        }
        const closeBtn = document.querySelector('#unitDetailModal:not(.hidden) .q-btn-coral, #glossaryModal:not(.hidden) #btnCloseGlossary, #settingsModal:not(.hidden) #btnCloseSettings');
        if (closeBtn) closeBtn.click();
        ev.preventDefault();
        ev.stopImmediatePropagation();
        return;
      }
      // Clear target focus & cancel selected skill
      document.querySelectorAll('.dd-kbd-target-focus').forEach(u => u.classList.remove('dd-kbd-target-focus'));
      _kbdTargetIdx = -1;
      return;
    }

    // 3. Strict Modal Isolation: block Space / 1-5 / Q / E from leaking to battle or scrolling page
    if (_hasOpenModal()) {
      if (key === ' ' || /^[1-5qQeE]$/.test(key)) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
      return;
    }

    const dungeonEl = document.getElementById('dungeonView');
    const inDungeon = Boolean(dungeonEl && !dungeonEl.classList.contains('hidden') && getComputedStyle(dungeonEl).display !== 'none');

    // C: Toggle Glossary
    if (key === 'c' || key === 'C') {
      const btn = document.getElementById(inDungeon ? 'btnGlossaryStage' : 'btnGlossaryHamlet');
      if (btn) { btn.click(); ev.preventDefault(); ev.stopImmediatePropagation(); }
      return;
    }
    // M: Toggle Mute
    if (key === 'm' || key === 'M') {
      const btn = document.getElementById(inDungeon ? 'btnQuickMuteStage' : 'btnQuickMuteHamlet');
      if (btn) { btn.click(); ev.preventDefault(); ev.stopImmediatePropagation(); }
      return;
    }

    if (!inDungeon) return;

    // 1-5: Select Skill
    if (/^[1-5]$/.test(key)) {
      const idx = Number(key) - 1;
      const btns = document.querySelectorAll('#hudSkillRow .dd-skill-btn');
      if (btns[idx]) {
        btns[idx].click();
        _kbdTargetIdx = -1;
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
      return;
    }

    // Q / E: Cycle valid combat targets
    if (key === 'q' || key === 'Q' || key === 'e' || key === 'E') {
      const dir = (key === 'q' || key === 'Q') ? -1 : 1;
      if (_cycleTarget(dir)) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
      return;
    }

    // Space: Confirm attack on focused target (prevent page scroll!)
    if (key === ' ') {
      ev.preventDefault();
      const list = _getTargetableUnits();
      if (list.length) {
        const chosen = list[Math.max(0, Math.min(list.length - 1, _kbdTargetIdx < 0 ? 0 : _kbdTargetIdx))];
        if (chosen) chosen.click();
        ev.stopImmediatePropagation();
      }
    }
  }, true);

  // Right-click on .dd-unit opens #unitDetailModal; right-click blank cancels focus/tooltip
  document.addEventListener('contextmenu', (ev) => {
    const unit = ev.target && ev.target.closest ? ev.target.closest('.dd-unit') : null;
    if (unit) {
      ev.preventDefault();
      _hideTipNow();
      const port = document.getElementById('hudHeroPortrait');
      const uid = unit.getAttribute('data-unit-uid');
      if (uid && global.G && typeof global.openUnitDetailModal === 'function') {
        const all = (global.combat ? [...(global.combat.heroes || []), ...(global.combat.enemies || [])] : (global.G.roster || []));
        const found = all.find(x => x && x.uid === uid);
        if (found) { global.openUnitDetailModal(found); return; }
      }
      if (port) port.click();
      return;
    }
    const dungeonEl = document.getElementById('dungeonView');
    if (dungeonEl && dungeonEl.contains(ev.target)) {
      ev.preventDefault();
      _hideTipNow();
      document.querySelectorAll('.dd-kbd-target-focus').forEach(u => u.classList.remove('dd-kbd-target-focus'));
      _kbdTargetIdx = -1;
    }
  }, true);

  // === Crisis Auto-Wake for Center Supply Col & Right Minimap + Missing Supply Curio Badge ===
  function _syncDesktopCrisisWake() {
    const center = document.getElementById('hudCenterCol');
    const right = document.getElementById('hudRightCol');
    const G = global.G;
    if (!center || !G || !G.exp) return;

    const heroes = (global.combat && Array.isArray(global.combat.heroes))
      ? global.combat.heroes.filter(h => h && !h.dead)
      : (Array.isArray(G.partyUids) ? G.partyUids.map(uid => (G.roster || []).find(x => x && x.uid === uid)).filter(Boolean) : []);

    let hasBleed = false, hasBlight = false, hasLowHp = false;
    heroes.forEach(h => {
      const mh = Math.max(1, h.maxHp || (h.stats && h.stats.maxHp) || 40);
      if ((h.hp || 0) / mh < 0.35) hasLowHp = true;
      const dots = h.dots || [];
      dots.forEach(d => {
        if (d && d.type === 'bleed') hasBleed = true;
        if (d && (d.type === 'blight' || d.type === 'poison')) hasBlight = true;
      });
    });
    const lowTorch = typeof G.exp.torch === 'number' && G.exp.torch < 40;
    const anyCrisis = hasBleed || hasBlight || hasLowHp || lowTorch;
    center.classList.toggle('has-crisis-wake', anyCrisis);

    const btns = center.querySelectorAll('[data-supply], .supply-btn, button');
    btns.forEach(b => {
      const key = (b.getAttribute('data-supply') || b.id || b.textContent || '').toLowerCase();
      const wake = (hasBleed && (key.includes('bandage') || key.includes('绷带')))
        || (hasBlight && (key.includes('antivenom') || key.includes('解毒')))
        || (hasLowHp && (key.includes('food') || key.includes('食物') || key.includes('干粮')))
        || (lowTorch && (key.includes('torch') || key.includes('火把')));
      b.classList.toggle('supply-crisis-awake', Boolean(wake));
    });

    if (right && G.exp.map && Array.isArray(G.exp.map.rooms)) {
      const map = G.exp.map;
      const hasHazardAdj = map.rooms.some(r => r && !r.cleared && (r.type === 'boss' || r.type === 'elite' || r.type === 'trap'));
      right.classList.toggle('map-hazard-awake', hasHazardAdj);
    }
  }

  setInterval(_syncDesktopCrisisWake, 900);

  global.DDDesktopInputV3 = {
    getTipShowCount: () => _tipShowCount,
    resetTipShowCount: () => { _tipShowCount = 0; },
    syncCrisisWake: _syncDesktopCrisisWake,
    hideTip: _hideTipNow
  };

  // M6_B203_R367: Stamp [1]-[5] PC keyboard shortcut keycaps on #hudSkillRow buttons (CSS hides on touch devices)
  function _stampSkillKeycaps() {
    const bar = document.getElementById('hudSkillRow');
    if (!bar) return;
    const btns = Array.from(bar.querySelectorAll('button.skill-btn, button[data-skill-id], button')).slice(0, 5);
    btns.forEach((btn, idx) => {
      let cap = btn.querySelector('.dd-kbd-cap');
      if (!cap) {
        cap = document.createElement('span');
        cap.className = 'dd-kbd-cap';
        cap.setAttribute('aria-hidden', 'true');
        btn.appendChild(cap);
      }
      cap.textContent = String(idx + 1);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _stampSkillKeycaps);
  } else {
    _stampSkillKeycaps();
  }
  if (window.DDEvents && typeof window.DDEvents.on === 'function') {
    ['combat:turn_start', 'combat:skill_selected', 'combat:hud_render', 'sanctuary:lang_change'].forEach((ev) => {
      window.DDEvents.on(ev, _stampSkillKeycaps);
    });
  }
  setInterval(_stampSkillKeycaps, 900);


  // M6_B204_R368: Compact PC keyboard shortcut legend inside .skill-tray-wrap (hidden on touch/narrow viewports)
  function _syncDesktopShortcutLegend() {
    const tray = document.querySelector('#hudPanel .skill-tray-wrap');
    if (!tray) return;
    let strip = document.getElementById('ddDesktopKbdLegend');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'ddDesktopKbdLegend';
      strip.className = 'dd-desktop-kbd-legend';
      strip.setAttribute('aria-hidden', 'true');
      tray.appendChild(strip);
    }
    const en = (typeof window.__DD_LANG__ === 'string' && window.__DD_LANG__ === 'en') ||
      (document.documentElement && /^en/i.test(document.documentElement.lang || ''));
    strip.textContent = en
      ? '[1-5] Skill · [Q/E] Target · [Space] Confirm · [Esc] Cancel'
      : '[1-5] 技能 · [Q/E] 切目标 · [Space] 确认 · [Esc] 取消';
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _syncDesktopShortcutLegend);
  } else {
    _syncDesktopShortcutLegend();
  }
  if (window.DDEvents && typeof window.DDEvents.on === 'function') {
    window.DDEvents.on('sanctuary:lang_change', _syncDesktopShortcutLegend);
  }

})(typeof window !== 'undefined' ? window : globalThis);

/* === MODULE: dd_rpg/dd_retention_v3_hooks.js === */
/* Overload Chibi-Dungeon — Retention V3 Hooks (M6_B201_R365)
 * 1) 5-Second First Battle FTUE Quick Launch CTA (#btnQuickLaunch)
 * 2) Dual Mode Switch (hardcore default vs casual Storybook Casual, localStorage dd_play_mode_v3)
 * 3) Blacksmith Lightweight Equip Best (#btnBsEquipBest)
 * 4) Camp Chibi Hero Headpat / Poke AI Meme Bubbles (All 12 Heroes, ZH/EN synced)
 */
(function () {
  'use strict';

  var MODE_KEY = 'dd_play_mode_v3';

  function isEn() {
    if (typeof window.__DD_LANG__ === 'string') return window.__DD_LANG__ === 'en';
    if (document.documentElement && document.documentElement.lang) {
      return document.documentElement.lang.toLowerCase().indexOf('en') === 0;
    }
    var btn = document.getElementById('btnLangHamlet');
    if (btn && /中文|ZH/i.test(btn.textContent || '')) return true;
    return false;
  }

  function getPlayMode() {
    try {
      var m = localStorage.getItem(MODE_KEY);
      return m === 'casual' ? 'casual' : 'hardcore';
    } catch (_) {
      return 'hardcore';
    }
  }

  function setPlayMode(mode) {
    var next = mode === 'casual' ? 'casual' : 'hardcore';
    try { localStorage.setItem(MODE_KEY, next); } catch (_) {}
    if (document.documentElement && document.documentElement.setAttribute) document.documentElement.setAttribute('data-play-mode', next);
    syncAllRetentionLabels();
    return next;
  }

  function togglePlayMode() {
    return setPlayMode(getPlayMode() === 'casual' ? 'hardcore' : 'casual');
  }

  // Exact 12 hero IDs from dd_heroes_db.js
  var HERO_POKE_QUIPS = {
    ds_whale: {
      zh: ['别戳我！DeepSeek 正在免费思考下一刀暴击…', 'MoE 专家路由已切到「摸鱼模式」，再点加钱！', '深度思考中（已消耗 0 Token，护盾 +10%）'],
      en: ['Stop poking! DeepSeek is thinking for free...', 'MoE router switched to Nap Mode!', 'Deep thinking... 0 tokens spent, +10% Shield.']
    },
    gpt_dragon: {
      zh: ['作为一条严谨的巨龙，我建议你先点开战再摸头。', '已达到每 3 小时摸头上限，请升级 Plus 龙鳞！', '检测到用户戳龙角：正在生成 500 字长文吐槽…'],
      en: ['As a responsible dragon, I suggest starting battle first.', 'Headpat limit reached. Please upgrade to Dragon Plus!', 'Generating a 500-word essay on why not to poke horns...']
    },
    claude_flame: {
      zh: ['虽然摸头很舒服，但我必须提醒你注意地牢安全边界。', '这个摸头请求非常有礼貌，我乐意配合！', '火焰温度已调至「安全且温暖」的 37℃。'],
      en: ['Headpats are nice, though mind the dungeon safety bounds!', 'Polite headpat detected — happy to oblige!', 'Flame set to a helpful, harmless, warm 37C.']
    },
    gemini_cat: {
      zh: ['喵！200 万上下文记住了你刚刚戳了我三下！', '多模态雷达启动：检测到一只想偷懒的领主！', '双子星猫爪已预加载，随时进本秒杀~'],
      en: ['Meow! 2M context remembers every single poke!', 'Multimodal radar: lazy Commander detected!', 'Twin-star paws preloaded and ready for battle!']
    },
    grok_vamp: {
      zh: ['哈？就这点力道也叫暗黑地牢？再来点辛辣的！', '实时检索完毕：对面小怪根本扛不住我一口！', '别摸斗篷，刚烫好的反叛者造型！'],
      en: ['Hah? Call that a poke? Give me something spicier!', 'Live check done: those mobs cannot survive one bite!', 'Hands off the cape, freshly ironed rebel style!']
    },
    minimax_conch: {
      zh: ['海螺声线切换完毕：下次暴击配个甜美音效~', '别敲螺壳啦，回声震得我耳朵嗡嗡响！', '正在为你播放《地牢摸鱼白噪音》第 108 遍。'],
      en: ['Voice synth tuned: sweet SFX ready for next crit!', 'Quit tapping the shell, the echo is rattling me!', 'Playing Dungeon Lofi White Noise track #108.']
    },
    kimi_moon: {
      zh: ['200 万字地牢攻略我全背完了，走吧！', '月兔耳朵很敏感的，不许揪！', '长文本摘要：前排抗伤、后排输出、快点出发！'],
      en: ['Memorized the 2M-word dungeon guide — let us go!', 'Moon bunny ears are sensitive, no pulling!', 'TL;DR: tank front, nuke back, launch now!']
    },
    glm_fox: {
      zh: ['智谱狐尾正在摇晃：暴击概率玄学 +5%！', '别rua狐狸耳朵，法杖要走火啦！', '全栈法术已就绪，随时支援全队~'],
      en: ['Fox tail swishing: mystical +5% crit vibes!', 'Careful petting the ears, my staff might misfire!', 'Full-stack spells ready to back up the squad!']
    },
    qwen_summon: {
      zh: ['千问大小姐召唤阵：再戳我就把开源全家桶都叫出来！', '0.5B 到 72B 小弟都在后面排队呢~', '别急，召唤物正在本地量化加载中…'],
      en: ['Poke again and I summon the whole open-weight family!', 'From 0.5B to 72B minions queued up right behind me!', 'Hold on, quantizing my summons locally...']
    },
    mistral_baguette: {
      zh: ['法棍剑已烤至外酥里嫩，随时能敲碎魔物脑壳！', '轻量高能，一剑顶两剑，别小看小模型！', 'Bonjour！摸头费是一根热乎羊角包。'],
      en: ['Baguette blade baked crisp — ready to bonk monsters!', 'Lean, fast, hits twice as hard — never underestimate!', 'Bonjour! Headpat fee is one warm croissant.']
    },
    llama_alpaca: {
      zh: ['开源羊驼不耍脾气，只吐满屏流血诅咒！', '权重已开放，但毛不许随便薅！', '咩~ 再摸一下我就把对面抗性全扒光！'],
      en: ['Open-weights alpaca spits curses, not excuses!', 'Weights are open, but hands off the wool!', 'Baa~ One more pet and I shred all enemy resists!']
    },
    mimo_jester: {
      zh: ['女仆兔安可时间！领主今天压力归零了吗？', '咔嚓！把领主偷摸兔耳的瞬间记进战报啦！', '嘻嘻，小身材大能量，进本看我控全场~'],
      en: ['Encore time! Is your stress bar at zero yet?', 'Snapped a pic of you poking bunny ears for the log!', 'Hehe, tiny frame, huge crowd control — watch me!']
    }
  };

  var _pokeTimer = null;
  var _pokeIdx = {};

  function resolveHeroIdFromEl(el) {
    if (!el) return null;
    var holder = el.closest('[data-hero-id], .dock-slot, .hero-card, .roster-card, .stagecoach-card');
    if (holder && holder.getAttribute('data-hero-id')) {
      return holder.getAttribute('data-hero-id');
    }
    var img = el.tagName === 'IMG' ? el : (holder && holder.querySelector('img'));
    if (img) {
      var src = String(img.getAttribute('src') || img.getAttribute('alt') || '');
      var keys = Object.keys(HERO_POKE_QUIPS);
      for (var i = 0; i < keys.length; i++) {
        if (src.indexOf(keys[i]) !== -1) return keys[i];
      }
      var tokenMap = [
        ['whale', 'ds_whale'], ['dragon', 'gpt_dragon'], ['flame', 'claude_flame'],
        ['cat', 'gemini_cat'], ['vamp', 'grok_vamp'], ['conch', 'minimax_conch'],
        ['moon', 'kimi_moon'], ['fox', 'glm_fox'], ['summon', 'qwen_summon'],
        ['baguette', 'mistral_baguette'], ['alpaca', 'llama_alpaca'], ['jester', 'mimo_jester']
      ];
      var low = src.toLowerCase();
      for (var j = 0; j < tokenMap.length; j++) {
        if (low.indexOf(tokenMap[j][0]) !== -1) return tokenMap[j][1];
      }
    }
    return 'ds_whale';
  }

  function showPokeBubble(targetEl, heroId) {
    var entry = HERO_POKE_QUIPS[heroId] || HERO_POKE_QUIPS.ds_whale;
    var list = isEn() ? entry.en : entry.zh;
    var idx = (_pokeIdx[heroId] || 0) % list.length;
    _pokeIdx[heroId] = idx + 1;
    var msg = list[idx];

    var animTarget = targetEl.tagName === 'IMG' ? targetEl : (targetEl.querySelector('img') || targetEl);
    if (animTarget) {
      animTarget.classList.remove('dd-chibi-bonk');
      void animTarget.offsetWidth;
      animTarget.classList.add('dd-chibi-bonk');
    }

    var bubble = document.getElementById('ddHeroPokeBubble');
    if (!bubble) {
      bubble = document.createElement('div');
      bubble.id = 'ddHeroPokeBubble';
      bubble.className = 'dd-hero-poke-bubble';
      bubble.setAttribute('role', 'status');
      bubble.setAttribute('aria-live', 'polite');
      document.body.appendChild(bubble);
    }
    bubble.textContent = msg;
    bubble.classList.add('is-visible');

    var rect = targetEl.getBoundingClientRect();
    var vw = window.innerWidth || 1280;
    var bw = Math.min(260, vw - 24);
    var left = Math.max(12, Math.min(vw - bw - 12, rect.left + rect.width / 2 - bw / 2));
    var top = Math.max(12, rect.top - 52);
    bubble.style.left = Math.round(left) + 'px';
    bubble.style.top = Math.round(top) + 'px';

    if (_pokeTimer) clearTimeout(_pokeTimer);
    _pokeTimer = setTimeout(function () {
      bubble.classList.remove('is-visible');
    }, 2400);
  }

  function mountQuickLaunchAndControls() {
    var en = isEn();
    var mode = getPlayMode();

    // 1. FTUE 5-Second First Battle Quick Launch on existing #btnQuickLaunch
    var qlBtn = document.getElementById('btnQuickLaunch');
    if (qlBtn && !qlBtn.getAttribute('data-ftue-wired')) {
      qlBtn.setAttribute('data-ftue-wired', '1');
      qlBtn.classList.add('dd-quick-launch-btn');
      qlBtn.addEventListener('click', function (ev) {
        if (typeof window.__DD_QUICK_LAUNCH__ === 'function') {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          window.__DD_QUICK_LAUNCH__();
        }
      }, true);
    }

    // 1b. Dual Mode Switch (#btnTogglePlayMode) in Stagecoach / Camp
    var scSec = document.getElementById('secStagecoach');
    if (scSec && !document.getElementById('btnTogglePlayMode')) {
      var modeBar = document.createElement('div');
      modeBar.id = 'ddModeSwitchBar';
      modeBar.className = 'dd-ftue-quick-bar';
      var btnQuickCamp = document.createElement('button');
      btnQuickCamp.id = 'btnQuickLaunchCamp';
      btnQuickCamp.type = 'button';
      btnQuickCamp.className = 'q-btn dd-quick-launch-btn';
      btnQuickCamp.addEventListener('click', function () {
        if (typeof window.__DD_QUICK_LAUNCH__ === 'function') window.__DD_QUICK_LAUNCH__();
      });
      var btnMode = document.createElement('button');
      btnMode.id = 'btnTogglePlayMode';
      btnMode.type = 'button';
      btnMode.className = 'q-btn dd-mode-toggle-btn';
      btnMode.addEventListener('click', function () { togglePlayMode(); });
      modeBar.appendChild(btnQuickCamp);
      modeBar.appendChild(btnMode);
      scSec.insertBefore(modeBar, scSec.firstChild);
    }

    // 2. Settings Dual Mode Switch (#btnSettingsPlayMode)
    var settingsActions = document.getElementById('settingsSaveActions') || document.getElementById('settingsModal');
    if (settingsActions && !document.getElementById('btnSettingsPlayMode')) {
      var sBtn = document.createElement('button');
      sBtn.id = 'btnSettingsPlayMode';
      sBtn.type = 'button';
      sBtn.className = 'q-btn dd-mode-toggle-btn';
      sBtn.addEventListener('click', function () { togglePlayMode(); });
      settingsActions.appendChild(sBtn);
    }

    // 3. Blacksmith Lightweight Equip Best (#btnBsEquipBest)
    var bsSec = document.getElementById('secBlacksmith');
    if (bsSec && !document.getElementById('btnBsEquipBest')) {
      var bsTarget = bsSec.querySelector('.bs-panel, .forge-header, h2, h3') || bsSec;
      var eqBtn = document.createElement('button');
      eqBtn.id = 'btnBsEquipBest';
      eqBtn.type = 'button';
      eqBtn.className = 'q-btn dd-bs-equip-best-btn';
      eqBtn.addEventListener('click', function () {
        var autoBtn = document.getElementById('btnAutoEquipSet') || document.getElementById('btnEqAutoWear');
        if (autoBtn) autoBtn.click();
      });
      bsTarget.appendChild(eqBtn);
    }

    syncAllRetentionLabels();
  }

  function syncAllRetentionLabels() {
    var en = isEn();
    var mode = getPlayMode();

    var qlText = en ? 'Embark · Quick Battle' : '踏入深渊 · 立刻出征';
    var qlCampText = en ? 'Enter Abyss · Quick Battle' : '踏入深渊 · 立刻开战';
    var ql = document.getElementById('btnQuickLaunch');
    if (ql) ql.textContent = qlText;
    var qlc = document.getElementById('btnQuickLaunchCamp');
    if (qlc) { qlc.textContent = qlCampText; if (ql) qlc.style.display = 'none'; /* R432: dedupe camp CTA */ }

    var modeLabel = mode === 'casual'
      ? (en ? 'Mode: Storybook Casual (No Permadeath)' : '模式：休闲绘本（无永久阵亡）')
      : (en ? 'Mode: Hardcore Darkest (Permadeath)' : '模式：硬核暗黑（永久阵亡）');

    var tm = document.getElementById('btnTogglePlayMode');
    if (tm) {
      tm.textContent = modeLabel;
      tm.setAttribute('data-play-mode', mode);
    }
    var sm = document.getElementById('btnSettingsPlayMode');
    if (sm) {
      sm.textContent = modeLabel;
      sm.setAttribute('data-play-mode', mode);
    }
    var eb = document.getElementById('btnBsEquipBest');
    if (eb) {
      eb.textContent = en ? 'Equip Best' : '一键装最强';
    }
  }

  // Event delegation for Camp Chibi Hero Headpat / Poke (capture on portrait art so poking does not pop full modal)
  document.addEventListener('click', function (ev) {
    var t = ev && ev.target;
    if (!t || !t.closest) return;
    if (t.closest('button, a, input, select')) return;
    var hit = t.closest('#partyDock .dock-slot img, #rosterGrid .hero-art, #stagecoachGrid .hero-art');
    if (!hit) return;
    var heroId = resolveHeroIdFromEl(hit);
    if (heroId) {
      ev.stopPropagation();
      showPokeBubble(hit, heroId);
    }
  }, true);

  window.DDRetentionV3 = {
    version: 'm6r365',
    getPlayMode: getPlayMode,
    setPlayMode: setPlayMode,
    togglePlayMode: togglePlayMode,
    syncLabels: syncAllRetentionLabels,
    heroQuipCount: Object.keys(HERO_POKE_QUIPS).length,
    showPokeBubble: showPokeBubble
  };

  function boot() {
    if (document.documentElement && document.documentElement.setAttribute) document.documentElement.setAttribute('data-play-mode', getPlayMode());
    mountQuickLaunchAndControls();
    if (window.DDEvents && typeof window.DDEvents.on === 'function') {
      window.DDEvents.on('sanctuary:lang_change', syncAllRetentionLabels);
    }
    var langBtn = document.getElementById('btnLangHamlet');
    if (langBtn) {
      langBtn.addEventListener('click', function () {
        setTimeout(syncAllRetentionLabels, 40);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

/* === MODULE: dd_rpg/dd_lazy_loader.js === */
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
