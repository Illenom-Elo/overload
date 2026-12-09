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

  var VFX_SELECTORS = '.vfx-img-burst, .vfx-impact-ring, .vfx-projectile, .cast-tag, .callout, .dd-callout, .dd-kill-afterimage';
  var MAX_TTL_MS = 1800;
  var EVENT_COOLDOWN_MS = 650;
  var lastEventTs = {};
  var lastBannerSig = '';
  var lastLogSig = '';

  var TOUCH_TARGET_SELECTORS = [
    '.q-btn', '.tab-btn', '.nav-tab', '.sk-btn', '.dd-skill-btn', '.bs-tab-btn',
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
    stress_heal_halo: 'vfx_stress_heal_halo'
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
    stress_heal_halo: 'heal'
  };

  function resolveDetonateVfx(elem) {
    var k = String(elem || '').toLowerCase();
    return DETONATE_VFX_MAP[k] || 'vfx_reaction';
  }

  function resolveEventVfx(eventKey) {
    var k = String(eventKey || '').toLowerCase();
    return EVENT_VFX_MAP[k] || null;
  }

  function playPairedSfx(eventKey) {
    try {
      var sfxKey = EVENT_SFX_MAP[String(eventKey || '').toLowerCase()];
      if (sfxKey && global && global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
        return global.DDAudioSfx.playSfx(sfxKey);
      }
    } catch (_) {}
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
    } catch (_) {}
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

  function spawnEventVfx(eventKey, hostEl) {
    var k = String(eventKey || '').toLowerCase();
    var name = resolveEventVfx(k);
    if (!name) return null;
    var now = Date.now();
    if (lastEventTs[k] && (now - lastEventTs[k]) < EVENT_COOLDOWN_MS) return null;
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
      img.src = '../assets/dd_vfx/' + name + '.webp';
      if (target.fixed) {
        img.style.cssText = 'position:fixed;left:50%;top:44%;width:184px;height:184px;margin-left:-92px;margin-top:-92px;pointer-events:none;z-index:210;object-fit:contain;animation:ddEventVfxPop .68s ease-out forwards;';
      } else {
        img.style.cssText = 'position:absolute;left:50%;top:44%;width:184px;height:184px;margin-left:-92px;margin-top:-92px;pointer-events:none;z-index:50;object-fit:contain;animation:ddEventVfxPop .68s ease-out forwards;';
      }
      host.appendChild(img);
      setTimeout(function () { try { if (img && img.remove) img.remove(); } catch (_) {} }, 720);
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
      '@keyframes ddEventVfxPop{0%{opacity:0;transform:scale(.45);}24%{opacity:1;transform:scale(1.08);}100%{opacity:0;transform:scale(1.22);}}' +
      '.vfx-img-burst,.vfx-impact-ring,.vfx-projectile{pointer-events:none!important;z-index:48!important;}' +
      '.vfx-img-burst.big,.vfx-img-burst.crit-overlay{z-index:50!important;transform-origin:50% 42%!important;}' +
      '.vfx-img-burst.dd-event-vfx{pointer-events:none!important;}' +
      '.unit-bars,.dd-unit-bars,.dd-hp-bar,.dd-stress-bar,.unit-meta,.unit-name{position:relative;z-index:70!important;}' +
      '#bossHpBarWrap{z-index:78!important;}' +
      '.callout,.dd-callout,.float-callout,.cast-tag{z-index:88!important;pointer-events:none!important;}' +
      '@media (max-width:900px),(max-height:450px){' +
        'html,body,#hamletView,#dungeonView,#equipScreenView{max-width:100vw!important;overflow-x:hidden!important;}' +
        touchGroup + '{min-height:44px!important;min-width:44px!important;box-sizing:border-box!important;}' +
        '#btnCloseGlossary,#btnCloseSettings,#btnCloseEquipScreen,#btnCloseFullMap{padding:8px 14px!important;}' +
      '}';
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
    } catch (_) {}
    return removed;
  }

  function matchLogEventKey(text) {
    if (!text) return null;
    if (/阶段预警释放|telegraph.*unleashed|phase.*unleashed/i.test(text)) return 'telegraph_unleashed';
    if (/预警打断|反制成功|铁壁护卫|telegraph.*counter|countered.*telegraph/i.test(text)) return 'telegraph_counter';
    if (/死门不屈|死门存活|death'?s?\s*door.*(resist|surviv)/i.test(text)) return 'deaths_door_survive';
    if (/护甲崩解|破甲碎盾|armor\s*sunder|sundered/i.test(text)) return 'armor_sunder';
    if (/共振链爆|超载共振.*爆发|resonance\s*(cascade|burst)/i.test(text)) return 'resonance_cascade';
    if (/悬赏完成|深渊悬赏.*达成|bounty\s*complete/i.test(text)) return 'bounty_seal';
    if (/施放扎营技能|守夜平安|安然入眠|扎营休整|营火回复|camp\s*rest|campfire\s*heal/i.test(text)) return 'camp_rest';
    if (/夜间遭到怪物伏击|未布置守夜警戒|夜袭|伏击|突袭警报|night\s*ambush|ambushed!/i.test(text)) return 'ambush_alert';
    if (/强化成功|锻造成功|强化至\+|遗物淬炼|forged|enhanced\s*\+/i.test(text)) return 'relic_forge';
    if (/暴击处决|绝杀暴击|暴击.*(击杀|击败)|critical\s*(execut|kill|slay)|executed!/i.test(text)) return 'crit_execute';
    if (/机关陷阱|触发陷阱|踩中陷阱|trap\s*(spring|trigger|hit)|unresolved\s*trap/i.test(text)) return 'trap_spring';
    if (/奇物收获|奇物触发|奇物净化|宝箱开启|寻宝|curio\s*(treasure|loot|reward)|treasure\s*chest/i.test(text)) return 'curio_treasure';
    if (/流血伤害|剧毒伤害|瘟疫跳伤|流血\s*-\d+|剧毒\s*-\d+|bleed\s*(tick|dmg)|blight\s*(tick|dmg)|poison\s*tick/i.test(text)) return 'bleed_blight_tick';
    if (/战斗胜利|大获全胜|首领已倒下|凯旋|victory!|battle\s*won|boss\s*defeated/i.test(text)) return 'victory_banner';
    if (/眩晕|晕眩|震晕|stunned!|dazed!/i.test(text)) return 'stun_stars';
    if (/护卫反击|援护|反击姿态|架盾|guarded!|riposte!/i.test(text)) return 'guard_aegis';
    if (/首领狂暴二阶段|觉醒释放深渊威压|蓄力预警|boss\s*charge|phase\s*2\s*awak/i.test(text)) return 'boss_charge_omen';
    if (/成功脱离战斗|撤退修理损耗|战略撤退|escaped\s*from\s*battle|retreated!/i.test(text)) return 'retreat_smoke';
    if (/压力恢复|减压|理智恢复|压力\s*-\d+|安抚|振奋减压|stress\s*(heal|relie|reduc|-\d+)|sanity\s*restor/i.test(text)) return 'stress_heal_halo';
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

  function init() {
    if (!hasDoc) return;
    try {
      injectStyles();

      if (typeof MutationObserver !== 'undefined') {
        var _vfxObsBusy = false;
        var obs = new MutationObserver(function (mutations) {
          if (_vfxObsBusy) return;
          _vfxObsBusy = true;
          try {
          var now = String(Date.now());
          for (var i = 0; i < mutations.length; i++) {
            var m = mutations[i];
            if (m.target && m.target.id === 'narrationBanner') {
              checkBannerChannel();
              continue;
            }
            if (m.target && m.target.id === 'cPaneLog') {
              checkLogPaneChannel();
              continue;
            }
            if (m.type === 'childList' && m.addedNodes) {
              for (var j = 0; j < m.addedNodes.length; j++) {
                var n = m.addedNodes[j];
                if (n && n.nodeType === 1) {
                  if (n.matches && n.matches(VFX_SELECTORS)) {
                    if (!n.getAttribute('data-vfx-ts')) n.setAttribute('data-vfx-ts', now);
                  } else if (n.classList && n.classList.contains('float-callout') && n.classList.contains('crit')) {
                    spawnEventVfx('crit_execute');
                  } else if (n.classList && (n.classList.contains('log-line') || n.classList.contains('callout') || n.classList.contains('dd-callout'))) {
                    maybeTriggerLogEventVfx(n.textContent || '');
                  }
                }
              }
            }
          }
          } finally { _vfxObsBusy = false; }
        });
        obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
      }

      var sweepTimer = setInterval(function () { sweepLeakedVfx(false); }, 1000);
      window.addEventListener('beforeunload', function () {
        clearInterval(sweepTimer);
        sweepLeakedVfx(true);
      });
    } catch (_) {}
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
    sweepLeakedVfx: sweepLeakedVfx
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDVfxPerfGuard = api;

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
