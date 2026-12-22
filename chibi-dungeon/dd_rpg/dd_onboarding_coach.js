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
        reopen.textContent = en ? '💡 Tips' : '💡 引导';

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
