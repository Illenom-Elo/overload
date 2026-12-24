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
