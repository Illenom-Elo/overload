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
