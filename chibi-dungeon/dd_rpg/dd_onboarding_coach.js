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
      badgeZh: '新手速览 1/5 · 站位编队',
      badgeEn: 'Guide 1/5 · Party & Ranks',
      titleZh: '前排 R1 → 后排 R4：先看「⚠️错位」再出征',
      titleEn: 'Front R1 → Back R4: Check Misaligned Heroes',
      bodyZh: '小队从右到左依次为前排 1 号位至后排 4 号位。前排坦克站 R1/R2、远程/辅助站 R3/R4，点击卡片可快速调整站位，准备好就点「⚔️ 出征远征」。',
      bodyEn: 'Your 4-hero line runs Rank 1 (front-right) to Rank 4 (back-left). Keep tanks in R1–R2 and ranged/support in R3–R4, then tap Embark Expedition.'
    },
    {
      id: 'combat_pips',
      badgeZh: '新手速览 2/5 · 技能圆点',
      badgeEn: 'Guide 2/5 · Skill Rank Pips',
      titleZh: '金点 = 释放站位 · 红/绿点 = 可打/可奶目标',
      titleEn: 'Gold Dots = Launch Ranks · Red/Green = Targets',
      bodyZh: '每个技能下方的金色圆点代表英雄必须站的位置，红色/绿色圆点代表可命中的敌人或队友。若技能标着「站位」变灰，点「前进/后退」换位即可释放！',
      bodyEn: 'Gold dots under a skill show where the hero must stand; Red/Green dots show valid enemy/ally targets. If a skill shows "Rank", tap Move Fwd/Back first.'
    },
    {
      id: 'stress_dd',
      badgeZh: '新手速览 3/5 · 压力与死门',
      badgeEn: 'Guide 3/5 · Stress & Death\'s Door',
      titleZh: '压力 100 触发决心 · 0 血进入「死门」不秒死',
      titleEn: '100 Stress = Resolve Test · 0 HP = Death\'s Door',
      bodyZh: '压力满 100 会触发决心检定（随机觉醒美德强增益或折磨减益），达 200 才触发心脏骤停。HP 归 0 时先进入「死门」状态，及时抬血或回城酒馆/修道院即可救回。',
      bodyEn: 'At 100 Stress a hero rolls Resolve (Virtue buff or Affliction); 200 Stress causes Heart Attack. Reaching 0 HP enters Death\'s Door instead of instant death—heal them back up!'
    },
    {
      id: 'branch_awaken',
      badgeZh: '新手速览 4/5 · 流派觉醒',
      badgeEn: 'Guide 4/5 · Branch Awakening',
      titleZh: '战斗攒技能熟练度 → 公会解锁 5→25 流派重构',
      titleEn: 'Build Skill Mastery → Unlock 5→25 Branches',
      bodyZh: '战斗中频繁施放核心技能会自动累积熟练度。回城后打开「📜 冒险者公会」，达标即可习得一阶（5分支整组重构）与二阶（25种终极流派 + 专属被动）！',
      bodyEn: 'Casting core skills in combat builds Mastery automatically. Visit the Adventurer Guild in town to unlock Stage 1 (5 full-kit branches) and Stage 2 (25 master builds + passives).'
    },
    {
      id: 'resonance_bounty',
      badgeZh: '新手速览 5/5 · 共振链与周悬赏',
      badgeEn: 'Guide 5/5 · Resonance & Bounties',
      titleZh: '叠满 5 层共振触发连锁爆发 · 接周悬赏领矿石',
      titleEn: 'Stack 5 Resonance for Chain Burst · Claim Bounties',
      bodyZh: '连续触发元素反应可累积「超载共振链」，叠至 5 层自动引爆全队增伤与减压；回城在「🗺️ 7大远征」勾选每周深渊悬赏，通关即领额外锻造矿石与金币！',
      bodyEn: 'Chaining elemental reactions builds Overload Resonance; at 5 stacks it unleashes a party burst & stress relief. Pick Weekly Abyssal Bounties in Expeditions for bonus Forge Ore & Gold!'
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
    } catch (_) {}
    return { step: 0, dismissed: false, seen: {} };
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (_) {}
  }

  function isEnglish() {
    try {
      if (hasDoc) {
        var ids = ['btnLangHamlet', 'btnLangStage', 'btnLangEquip', 'btnLangToggle'];
        for (var i = 0; i < ids.length; i++) {
          var btn = document.getElementById(ids[i]);
          if (btn && /中文|ZH/i.test(btn.textContent || '')) return true;
        }
      }
      if (typeof localStorage !== 'undefined') {
        var rawSave = localStorage.getItem('overload_dd_rpg_save_v1');
        if (rawSave && rawSave.indexOf('"lang":"en"') !== -1) return true;
      }
    } catch (_) {}
    return false;
  }

  function injectStyles() {
    if (!hasDoc || document.getElementById('ddOnboardCoachStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddOnboardCoachStyle';
    style.textContent =
      '#ddCoachCard{position:fixed;right:12px;bottom:12px;z-index:8890;width:min(336px,calc(100vw - 24px));' +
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
      '@media (max-width:640px){#ddCoachCard{left:8px;right:8px;top:auto;bottom:max(10px,env(safe-area-inset-bottom));width:auto;padding:9px 11px;}' + '@media (max-height:450px){#ddCoachCard{left:auto;right:8px;top:8px;bottom:auto;width:min(320px,calc(100vw - 16px));max-height:calc(100dvh - 16px);overflow-y:auto;padding:8px 10px;}}' +
      '#ddCoachTitle{font-size:12.5px;}#ddCoachBody{font-size:11.5px;margin-bottom:7px;}}';
    document.head.appendChild(style);
  }

  function ensureTopUtilBar() {
    var bar = document.getElementById('ddTopUtilBar');
    if (bar) return bar;
    if (!document.getElementById('ddTopUtilBarStyle')) {
      var st = document.createElement('style');
      st.id = 'ddTopUtilBarStyle';
      st.textContent =
        '#ddTopUtilBar{position:relative;z-index:8895;display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:6px;padding:calc(4px + env(safe-area-inset-top,0px)) 10px 4px;background:rgba(15,11,26,0.92);border-bottom:1px solid rgba(167,139,250,0.22);box-sizing:border-box;width:100%;}' +
        '@media (max-width:640px){#ddTopUtilBar{gap:5px;padding:calc(3px + env(safe-area-inset-top,0px)) 8px 3px;}}';
      document.head.appendChild(st);
    }
    bar = document.createElement('div');
    bar.id = 'ddTopUtilBar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Quick Tools');
    if (document.body.firstChild) document.body.insertBefore(bar, document.body.firstChild);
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

        var _dotSig = String(state.step) + '|' + String(STEPS.length);
        if (elDots.getAttribute('data-coach-sig') !== _dotSig) {
          elDots.setAttribute('data-coach-sig', _dotSig);
          elDots.innerHTML = '';
        for (var i = 0; i < STEPS.length; i++) {
          (function (idx) {
            var d = document.createElement('button');
            d.type = 'button';
            d.className = 'dd-coach-dot' + (idx === state.step ? ' active' : '');
            d.setAttribute('aria-label', 'Step ' + (idx + 1));
            d.onclick = function () {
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
        state.dismissed = true;
        saveState(state);
        render();
      };

      elPrev.onclick = function () {
        if (state.step > 0) {
          state.step -= 1;
          saveState(state);
          render();
        }
      };

      elNext.onclick = function () {
        if (state.step < STEPS.length - 1) {
          state.seen[STEPS[state.step].id] = true;
          state.step += 1;
        } else {
          state.seen[STEPS[state.step].id] = true;
          state.dismissed = true;
        }
        saveState(state);
        render();
      };

      reopen.onclick = function () {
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
        } catch (_) {}
      }, true);

      var lastLang = isEnglish();
      var _coachTickBusy = false;
      var timer = setInterval(function () {
        if (_coachTickBusy) return;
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
            var stressFill = document.querySelector('.unit-bars');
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
        } catch (_) {} finally { _coachTickBusy = false; }
      }, 900);

      window.addEventListener('beforeunload', function () {
        clearInterval(timer);
        if (toastTimer) clearTimeout(toastTimer);
      });

      render();
    } catch (_) {}
  }

  var api = {
    STEPS: STEPS,
    isEnglish: isEnglish
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDOnboardCoach = api;

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
