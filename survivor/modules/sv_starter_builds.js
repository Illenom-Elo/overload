/**
 * Overload Survivor Mode — M21-C1 Starter Archetype Recommendation Strip (sv_starter_builds.js)
 * Displays 3 compact, non-blocking starter build badges above #startWeaponGrid
 * (inspired by Brotato / 20 Minutes Till Dawn):
 *  - Clicking a pill auto-selects & highlights matching starter weapons in #startWeaponGrid
 *  - If not in current 4-card roll, displays an inline hint & softly pulses the reroll button
 *  - Re-evaluates automatically when #startWeaponGrid rerolls
 *  - Uses compact single-line horizontal scroll on short landscape viewports
 */
(function () {
  'use strict';
  // R464 BP-R464-RED-2 [红队·减法]: WeakMap DOM query cache for starter builds strip
  const _sbSubCache = typeof WeakMap === 'function' ? new WeakMap() : null;
  function _sbQ(root, sel, live) {
    if (!root || typeof root.querySelector !== 'function') return null;
    if (!live && _sbSubCache) {
      let m = _sbSubCache.get(root);
      if (m) {
        const c = m[sel];
        if (c && c.isConnected && (root === document || root.contains(c))) return c;
      }
      const el = root.querySelector(sel);
      if (el && el.isConnected) {
        if (!m) { m = Object.create(null); _sbSubCache.set(root, m); }
        m[sel] = el;
      }
      return el;
    }
    return root.querySelector(sel);
  }
  function _sbQa(root, sel) {
    if (!root || typeof root.querySelectorAll !== 'function') return [];
    return Array.from(root.querySelectorAll(sel));
  }
  let _applyReplayPrefRef = null, _getReplayPrefRouteRef = null;
  // R369 BP-R369-2 [红队·减法]: Connected-node DOM cache for starter build lookups
  const _sbElCache = Object.create(null);
  function _sbGetEl(id) {
    const c = _sbElCache[id];
    if (c && c.isConnected) return c;
    const el = document.getElementById(id);
    if (el && el.isConnected) _sbElCache[id] = el;
    return el;
  }
  // M719 [红队·减法]: Fold module dynamic <style> into shared #svSharedModuleCss
  function _svCss(css) {
    if (typeof window.__svInjectCss === 'function') { window.__svInjectCss(css); return; }
    let s = document.getElementById('svSharedModuleCss');
    if (!s) { s = document.createElement('style'); s.id = 'svSharedModuleCss'; (document.head || document.documentElement).appendChild(s); }
    s.textContent += '\n' + css;
  }
  if (typeof window === 'undefined' || window.__SV_STARTER_BUILDS_INIT__) return;
  window.__SV_STARTER_BUILDS_INIT__ = true;
  function _readMetaSafeSb() { try { return JSON.parse(localStorage.getItem('survivor_meta_v2') || '{}') || {}; } catch (_) { return {}; } }
  function _sbIsEn() {
    try {
      if (window.__svLang === 'en' || document.documentElement.lang === 'en') return true;
      if (localStorage.getItem('survivor_lang_v1') === 'en') return true;
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_starter_builds", _); }
    return false;
  }

  const PRESETS = [
    { id: 'rail', label: '⚡ 磁轨雷暴', labelEn: '⚡ Rail Storm', tip: '脉冲主炮 + 连锁电弧', tipEn: 'Pulse Cannon + Chain Arc', shortTip: '脉冲+电弧', target: '磁轨雷暴', targetEn: 'Rail Storm', feelTagZh: '⚡ 连锁清屏 · 脉冲+电弧高覆盖推图', feelTagEn: '⚡ Chain Clear · High-tempo arc bursts', firstSpikeZh: '2分首质变 · 高频链电清屏', firstSpikeEn: '2m Spike · High-tempo chain clear', weaponTokens: ['pulse', 'chain', 'rail', 'tesla', 'laser', 'volt', 'arc'], keywords: ['脉冲主炮', '连锁电弧', 'Pulse Cannon', 'Pulse Repeater', 'Chain Arc', 'Rail'] },
    { id: 'blade', label: '🔥 熔火蜂刃', labelEn: '🔥 Molten Swarm', tip: '环绕光刃 + 追踪蜂群', tipEn: 'Orbit Blades + Homing Swarm', shortTip: '光刃+蜂群', target: '熔火蜂刃', targetEn: 'Molten Swarm', feelTagZh: '🔥 贴脸旋风 · 光刃+蜂群高频割草', feelTagEn: '🔥 Close Cleave · Heavy orbit & swarm', firstSpikeZh: '近身割草 · 高击退旋风压场', firstSpikeEn: 'Melee Cleave · Heavy knockback orbit', weaponTokens: ['orbit', 'blade', 'swarm', 'flamer', 'hammer', 'scythe', 'plasma', 'mortar'], keywords: ['环绕光刃', '追踪蜂群', 'Orbit', 'Blade', 'Swarm', 'Plasma'] },
    { id: 'frost', label: '❄ 极寒碎冰', labelEn: '❄ Cryo Shatter', tip: '极寒冻光束 + 极寒冰核', tipEn: 'Cryo Beam + Frost Core', shortTip: '冻束+冰核', target: '极寒碎冰', targetEn: 'Cryo Shatter', feelTagZh: '❄ 控场冰爆 · 冻束+冰核稳健推进', feelTagEn: '❄ Cryo Control · Crisp shatter waves', firstSpikeZh: '控场冰爆 · 减速冻结稳健破阵', firstSpikeEn: 'Cryo Control · Safe shatter freeze', weaponTokens: ['cryo', 'frost', 'ice', 'prism', 'nova', 'freeze', 'glacial'], keywords: ['极寒冻光束', '极寒冰核', 'Cryo', 'Frost', 'Ice'] },
  ];
  function _matchKw(txt, kws) {
    if (!txt || !kws) return null;
    const low = txt.toLowerCase();
    return kws.find((kw) => txt.includes(kw) || low.includes(kw.toLowerCase())) || null;
  }
  function _resolveStarterArchetype(st) {
    try {
      const s = st || (typeof state !== 'undefined' && state) || window.state;
      const ws = s && s.player && s.player.weapons;
      const ids = Array.isArray(ws) ? ws.map((w) => String((w && w.id) || '')).filter(Boolean) : (ws && typeof ws === 'object' ? Object.keys(ws) : []);
      for (let i = 0; i < ids.length; i++) {
        const low = ids[i].toLowerCase();
        const found = PRESETS.find((pr) => pr.weaponTokens.some((tk) => low.includes(tk)));
        if (found) return found.id;
      }
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_starter_builds", _); }
    return (activePreset && activePreset.id) || 'rail';
  }

  let activePreset = null;

  _svCss(`
    #svStarterStrip {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      max-width: 100%;
      box-sizing: border-box;
      margin: 6px 0 8px;
      font: 600 11.5px/1.2 system-ui, -apple-system, sans-serif;
      color: #94a3b8;
    }
    #svStarterStrip > span:first-child {
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .sv-starter-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 9px;
      border-radius: 999px;
      border: 1px solid rgba(125, 211, 252, 0.35);
      background: rgba(15, 23, 48, 0.72);
      color: #e0f2fe;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      touch-action: manipulation;
    }
    .sv-starter-pill.active {
      border-color: #6ef3c5;
      background: rgba(16, 62, 58, 0.85);
      color: #6ef3c5;
    }
    .sv-starter-pill.matched {
      border-color: #fde047;
      box-shadow: 0 0 10px rgba(250, 204, 21, 0.35);
      color: #fef08a;
    }
    .sv-starter-pill.in-pool:not(.matched) {
      border-color: rgba(110, 243, 197, 0.65);
    }
    .sv-pill-dot {
      display: inline-block;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #6ef3c5;
      box-shadow: 0 0 6px rgba(110, 243, 197, 0.8);
      margin-left: 2px;
      flex-shrink: 0;
    }
    @media (max-width: 640px) {
      #svStarterStrip {
        flex-wrap: wrap;
        overflow-x: visible;
        padding-bottom: 2px;
        padding-right: 0;
        -webkit-mask-image: none;
        mask-image: none;
      }
      #svStarterStrip > span:first-child {
        flex: 1 0 100%;
        margin-bottom: 2px;
      }
      #svStarterStrip::-webkit-scrollbar { display: none; }
      .sv-starter-pill { min-height: 44px; padding: 5px 10px; }
      #svStarterScrollArrow { display: none !important; }
    }
    #svStarterHint {
      font-size: 11px;
      color: #fcd34d;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .sv-starter-wrap {
      position: relative;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .sv-starter-wrap #svStarterStrip { flex: 1; min-width: 0; }
    #svStarterScrollArrow {
      display: none;
      align-items: center;
      justify-content: center;
      min-width: 44px;
      min-height: 44px;
      border-radius: 999px;
      border: 1px solid rgba(125, 211, 252, 0.45);
      background: rgba(15, 23, 48, 0.9);
      color: #7dd3fc;
      font: 800 14px/1 system-ui, sans-serif;
      cursor: pointer;
      flex-shrink: 0;
      touch-action: manipulation;
    }
    .sv-starter-match {
      box-shadow: 0 0 0 2px #6ef3c5, 0 0 16px rgba(110, 243, 197, 0.4) !important;
    }
    @keyframes svRerollPulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(252, 211, 77, 0.75); }
      50% { box-shadow: 0 0 0 6px rgba(252, 211, 77, 0); }
    }
    .sv-reroll-pulse {
      animation: svRerollPulse 0.75s ease-in-out 2;
      border-color: #fcd34d !important;
    }
    @media (max-height: 500px) {
      #svStarterStrip {
        flex-wrap: nowrap;
        overflow-x: auto;
        scrollbar-width: none;
        margin: 4px 0 6px;
        padding-bottom: 2px;
      }
      #svStarterStrip::-webkit-scrollbar { display: none; }
      .sv-starter-pill { min-height: 44px; padding: 5px 10px; font-size: 11.5px; }
    }

    @media (max-width: 900px), (max-height: 500px) {
      #startOverlay.show {
        align-items: flex-start !important;
        padding-top: 8px !important;
      }
      #startOverlay .panel {
        margin-top: 0 !important;
        max-height: calc(100vh - 76px) !important;
      }
    }
  `);

  function findRerollButton() {
    const startOverlay = _sbGetEl('startOverlay');
    if (!startOverlay) return null;
    const direct = _sbGetEl('btnRerollWeapons');
    if (direct) return direct;
    const btns = _sbQa(startOverlay, 'button');
    for (let i = 0; i < btns.length; i++) {
      const t = (btns[i].textContent || '').trim();
      if (t.includes('换一批') || /reroll|refresh/i.test(t)) return btns[i];
    }
    return null;
  }

  function applyPreset(preset, grid, hintEl, shouldClickMatch) {
    const cards = Array.from(grid.children);
    let firstMatch = null;
    const matchedNames = [];
    cards.forEach((c) => {
      c.classList.remove('sv-starter-match');
      const oldEvoTag = _sbQ(c, '.sv-starter-evo-target', true); if (oldEvoTag) oldEvoTag.remove();
      const en = _sbIsEn();
      const hit = _matchKw(c.innerText || c.textContent || '', preset.keywords);
      if (hit) {
        c.classList.add('sv-starter-match');
        if (preset && preset.target) {
          const evoTag = document.createElement('span');
          evoTag.className = 'sv-starter-evo-target';
          evoTag.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.18);border:1px solid rgba(250,204,21,0.55);color:#fef08a;font:700 10px/1.25 system-ui,sans-serif;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
          evoTag.textContent = '→ ' + (en ? (preset.targetEn || preset.target) : preset.target);
          const hd = _sbQ(c, '.card-title, h4, b, strong', false) || c.firstElementChild;
          if (hd) hd.appendChild(evoTag);
        }
        if (!matchedNames.includes(hit)) matchedNames.push(hit);
        if (!firstMatch) {
          firstMatch = c;
        }
      }
    });

    const en = _sbIsEn();
    if (firstMatch) {
      if (shouldClickMatch && typeof firstMatch.click === 'function') {
        firstMatch.click();
        if (window.innerWidth <= 900 && typeof firstMatch.scrollIntoView === 'function') {
          try { firstMatch.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_starter_builds", _); }
        }
      }
      if (hintEl) {
        hintEl.style.color = '#6ef3c5';
        const stOvM = _sbGetEl('startOverlay'); if (stOvM) stOvM.setAttribute('data-matched-weapons', String(matchedNames.length));
        const tgt = en ? (preset.targetEn || preset.target) : preset.target;
        hintEl.textContent = en ? `Matched "${matchedNames.join(' / ')}" · Target [${tgt}]` : `已命中「${matchedNames.join(' / ')}」· 目标合【${tgt}】`;
      }
      return 1;
    } else {
      if (hintEl) {
        hintEl.style.color = '#fcd34d';
        hintEl.textContent = en ? 'Not in this roll — tap Reroll Weapons' : '本轮未刷出，可点「换一批武器」刷新';
      }
      const rerollBtn = findRerollButton();
      if (rerollBtn && shouldClickMatch) {
        rerollBtn.classList.remove('sv-reroll-pulse');
        void rerollBtn.offsetWidth;
        rerollBtn.classList.add('sv-reroll-pulse');
      }
      return 0;
    }
  }

  function mountStrip() {
    const grid = _sbGetEl('startWeaponGrid');
    if (!grid || _sbGetEl('svStarterStrip')) return;
    const stOvCnt = _sbGetEl('startOverlay'); if (stOvCnt) stOvCnt.setAttribute('data-preset-count', String(PRESETS.length));
    const strip = document.createElement('div');
    strip.id = 'svStarterStrip';
    strip.innerHTML = '<span id="svStarterLabel" style="white-space:nowrap;flex-shrink:0;">' + (_sbIsEn() ? 'Top Fusions:' : '热门融合流派：') + '</span>';

    const hintEl = document.createElement('span');
    hintEl.id = 'svStarterHint';

    PRESETS.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sv-starter-pill';
      const en0 = _sbIsEn();
      const lbl0 = en0 ? (preset.labelEn || preset.label) : preset.label;
      const tip0 = en0 ? (preset.tipEn || preset.tip) : preset.tip;
      btn.title = en0 ? `${lbl0} (${tip0})` : `${lbl0}（${tip0}）`;
      const lblSpan = document.createElement('span');
      lblSpan.className = 'sv-pill-txt';
      // R426 [红队·减法]: Compact portrait shows concise archetype label only (combo pair in tooltip)
      lblSpan.textContent = (window.innerWidth <= 520 || (window.innerWidth <= 920 && window.innerHeight <= 480))
        ? lbl0
        : (en0 ? `${lbl0} (${tip0})` : `${lbl0}（${tip0}）`);
      btn.appendChild(lblSpan);
      btn.dataset.presetId = preset.id;
      btn.setAttribute('data-starter-id', preset.id);
      btn.dataset.archetype = preset.id;
      btn.setAttribute('aria-pressed', 'false');
      btn.addEventListener('click', function () {
        activePreset = preset;
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playStarterArchetypeSelectCue === 'function') { window.__svAudioFeedback.playStarterArchetypeSelectCue(preset.id); }
        _sbQa(strip, '.sv-starter-pill').forEach((el) => { el.classList.remove('active'); el.setAttribute('aria-pressed', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        const stOv = _sbGetEl('startOverlay'); if (stOv) stOv.setAttribute('data-selected-starter', preset.id);
        const matched = applyPreset(preset, grid, hintEl, true);
        const feelTag = _sbIsEn() ? preset.feelTagEn : preset.feelTagZh;
        if (hintEl && feelTag) {
          hintEl.setAttribute('data-starter-tagline', feelTag);
          if (!matched) hintEl.textContent = feelTag + ' · ' + hintEl.textContent;
        }
      });
      strip.appendChild(btn);
    });

    // M358-C2: 10-Min Turbo Mode quick toggle pill inside starter strip
    const TURBO_KEY = 'sv_turbo_mode_v1';
    let turboEnabled = false;
    try { turboEnabled = localStorage.getItem(TURBO_KEY) === '1'; } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_starter_builds", _); }
    const turboBtn = document.createElement('button');
    turboBtn.type = 'button';
    turboBtn.id = 'svTurboModeBtn';
    turboBtn.className = 'sv-starter-pill';
    turboBtn.style.cssText = 'border-color:rgba(250,204,21,0.55);color:#fef08a;flex-shrink:0;';
    function syncTurboUi() {
      const enT = _sbIsEn();
      turboBtn.textContent = enT ? (turboEnabled ? '⚡ 10m Turbo: ON' : '⏱ 10m Turbo: OFF') : (turboEnabled ? '⚡ 10分极速:开' : '⏱ 10分极速:关');
      turboBtn.classList.toggle('active', turboEnabled);
      turboBtn.setAttribute('aria-pressed', turboEnabled ? 'true' : 'false');
      try {
        const st = (typeof state !== 'undefined' && state) ? state : window.state;
        if (st) {
          st.settings = st.settings || {};
          st.settings.turbo10m = turboEnabled;
        }
      } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_starter_builds", _); }
    }
    turboBtn.addEventListener('click', function () {
      turboEnabled = !turboEnabled;
      try { localStorage.setItem(TURBO_KEY, turboEnabled ? '1' : '0'); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_starter_builds", _); }
      syncTurboUi();
    });
    syncTurboUi();
    strip.appendChild(turboBtn);
    // M697 [红队·减法]: Fold 800ms Turbo pacing poll into unified combat-feel loop (-1 setInterval)
    window.__svTurboTick = function () {
      try {
        const st = (typeof state !== 'undefined' && state) ? state : window.state;
        if (!st || st.mode !== 'play' || st.paused) return;
        st.settings = st.settings || {};
        st.settings.turbo10m = turboEnabled;
        if (turboEnabled && st.stageGoal > 0 && !st._svTurboScaledGoal) {
          st._svTurboScaledGoal = true;
          st.stageGoal = Math.max(40, Math.round(st.stageGoal * 0.58));
        }
      } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_starter_builds", _); }
    };
    window.__svTurboApi = {
      isTurboMode: function () { return turboEnabled; },
      setTurboMode: function (v) { turboEnabled = Boolean(v); try { localStorage.setItem(TURBO_KEY, turboEnabled ? '1' : '0'); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_starter_builds", _); } syncTurboUi(); }
    };
    strip.appendChild(hintEl);
    const wrap = document.createElement('div');
    wrap.className = 'sv-starter-wrap';
    wrap.appendChild(strip);
    const arrowBtn = document.createElement('button');
    arrowBtn.type = 'button';
    arrowBtn.id = 'svStarterScrollArrow';
    arrowBtn.setAttribute('aria-label', _sbIsEn() ? 'Scroll right for more builds' : '向右滑动查看更多流派');
    arrowBtn.textContent = '›';
    arrowBtn.addEventListener('click', function () {
      strip.scrollBy({ left: 140, behavior: 'smooth' });
    });
    wrap.appendChild(arrowBtn);
    grid.parentNode.insertBefore(wrap, grid);
    function syncPillTextWidth() {
      const compact = window.innerWidth <= 520 || (window.innerWidth <= 920 && window.innerHeight <= 480);
      const enP = _sbIsEn();
      _sbQa(strip, '.sv-starter-pill').forEach((pill) => {
        const pr = PRESETS.find((x) => x.id === pill.dataset.presetId);
        const span = _sbQ(pill, '.sv-pill-txt', false);
        if (pr && span) {
          const lbl = enP ? (pr.labelEn || pr.label) : pr.label;
          const tip = enP ? (pr.tipEn || pr.tip) : pr.tip;
          pill.title = enP ? `${lbl} (${tip})` : `${lbl}（${tip}）`;
          span.textContent = compact ? lbl : (enP ? `${lbl} (${tip})` : `${lbl}（${tip}）`);
        }
      });
    }
    function syncScrollArrow() {
      syncPillTextWidth();
      const canScroll = (strip.scrollWidth - strip.clientWidth - strip.scrollLeft) > 8;
      arrowBtn.style.display = canScroll ? 'inline-flex' : 'none';
    }
    strip.addEventListener('scroll', syncScrollArrow, { passive: true });
    window.addEventListener('resize', syncScrollArrow, { passive: true });
    setTimeout(syncScrollArrow, 60);

    // R443 BP-R442-BLUE-1 [蓝队·标杆突破]: Bilingual weapon-pref matching + Recommended Fusion Route preview (0 EN CJK leaks)
    const _REPLAY_PREF_ROUTES = {
      '特斯拉雷塔': { en: 'Tesla Coil', keys: ['特斯拉', '雷塔', 'tesla', 'coil'], routeZh: '⚡ 融合路线：+磁轨狙击 → 磁轨雷暴', routeEn: '⚡ Fusion Route: +Rail Sniper → Rail Storm' },
      '棱镜折射激光': { en: 'Prism Laser', keys: ['棱镜', '激光', 'prism', 'laser'], routeZh: '⚡ 融合路线：+极寒冰枪 → 极光折射炮', routeEn: '⚡ Fusion Route: +Cryo Lance → Aurora Prism' },
      '电磁狙击枪': { en: 'Rail Sniper', keys: ['电磁', '狙击', 'rail', 'sniper'], routeZh: '⚡ 融合路线：+链式电弧 → 磁轨雷暴', routeEn: '⚡ Fusion Route: +Chain Arc → Rail Storm' },
      '环绕光刃': { en: 'Orbit Blade', keys: ['环绕', '光刃', 'orbit', 'blade'], routeZh: '⚡ 融合路线：+炽炎旋风 → 烈焰刃轮', routeEn: '⚡ Fusion Route: +Flame Vortex → Solar Saw' },
      '脉冲连射炮': { en: 'Pulse Cannon', keys: ['脉冲', '连射', 'pulse', 'cannon'], routeZh: '⚡ 融合路线：+追踪蜂群 → 炽焰蜂巢', routeEn: '⚡ Fusion Route: +Homing Swarm → Molten Swarm' }
    };
    function _getReplayPrefRoute(pref) {
      if (!pref) return null;
      if (_REPLAY_PREF_ROUTES[pref]) return _REPLAY_PREF_ROUTES[pref];
      const low = String(pref).toLowerCase();
      for (const k in _REPLAY_PREF_ROUTES) {
        const it = _REPLAY_PREF_ROUTES[k];
        if (it.keys.some((kw) => low.includes(kw.toLowerCase()))) return it;
      }
      return null;
    }
    function applyReplayPref() {
      try {
        const pref = (sessionStorage.getItem('sv_replay_weapon_pref') || '').trim();
        const prefSrc = (sessionStorage.getItem('sv_replay_weapon_pref_src') || '').trim();
        if (!pref || pref === '初始主武') return false;
        const route = _getReplayPrefRoute(pref);
        const prefKws = route ? [pref].concat(route.keys) : [pref];
        const findCard = (list) => list.find((c) => Boolean(_matchKw(c.innerText || c.textContent || '', prefKws)));
        const match = findCard(Array.from(grid.children));
        if (match) {
          if (typeof match.click === 'function') match.click();
          const postCards = Array.from(grid.children);
          const finalMatch = match.isConnected ? match : findCard(postCards);
          postCards.forEach((c) => { c.classList.remove('sv-starter-match'); c.removeAttribute('data-sv-replay-pref-hit'); });
          if (finalMatch) {
            finalMatch.classList.add('sv-starter-match');
            finalMatch.setAttribute('data-sv-replay-pref-hit', '1');
            try { if (typeof finalMatch.scrollIntoView === 'function') finalMatch.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_starter_builds", _); }
          }
          if (hintEl) {
            hintEl.style.color = '#6ef3c5';
            const enR = _sbIsEn();
            const dispName = enR ? (route ? route.en : pref.replace(/[\u4e00-\u9fff]+/g, '').trim() || 'Starter') : pref;
            const prefix = enR
              ? (prefSrc === 'rec' ? '🧭 Preselected "' : (prefSrc === 'starter' ? '⚡ Starter pick "' : '⚡ Kept last main "'))
              : (prefSrc === 'rec' ? '🧭 已预选推荐主力「' : (prefSrc === 'starter' ? '⚡ 已切换新手稳过主力「' : '⚡ 已沿用上局主力「'));
            const routeSuffix = route ? (' · ' + (enR ? route.routeEn : route.routeZh)) : '';
            hintEl.textContent = prefix + dispName + (enR ? '"' : '」') + routeSuffix;
          }
          sessionStorage.removeItem('sv_replay_weapon_pref');
          sessionStorage.removeItem('sv_replay_weapon_pref_src');
          return true;
        }
      } catch (e) {
        try { window.__svLastModuleError = 'sv_starter_builds:applyReplayPref:' + (e && e.message ? e.message : String(e)); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_starter_builds", _); }
      }
      return false;
    }
    _applyReplayPrefRef = applyReplayPref;
    _getReplayPrefRouteRef = _getReplayPrefRoute;
    function syncMatchedPresetPills() {
      try {
        const cards = Array.from(grid.children);
        const selCard = cards.find((c) => c.classList.contains('selected') || c.classList.contains('active'));
        const selTxt = selCard ? (selCard.innerText || selCard.textContent || '') : '';
        const allTxt = cards.map((c) => c.innerText || c.textContent || '').join('\n');
        let poolHits = 0;
        const enM = _sbIsEn();
        _sbQa(strip, '.sv-starter-pill').forEach((pill) => {
          const pr = PRESETS.find((x) => x.id === pill.dataset.presetId);
          const hit = Boolean(pr && _matchKw(selTxt, pr.keywords));
          const inPool = Boolean(pr && _matchKw(allTxt, pr.keywords));
          if (inPool) poolHits++;
          pill.classList.toggle('matched', hit);
          pill.classList.toggle('in-pool', inPool);
          let dot = _sbQ(pill, '.sv-pill-dot', true);
          if (inPool && !dot) {
            dot = document.createElement('span');
            dot.className = 'sv-pill-dot';
            pill.appendChild(dot);
          } else if (!inPool && dot) {
            dot.remove();
          }
          let alignedTag = _sbQ(pill, '.sv-starter-core-aligned', true);
          if (hit && inPool) {
            if (!alignedTag) {
              alignedTag = document.createElement('span');
              alignedTag.className = 'sv-starter-core-aligned';
              alignedTag.style.cssText = 'margin-left:4px;padding:0 4px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.65);color:#fef08a;font-size:10px;white-space:nowrap;';
              pill.appendChild(alignedTag);
            }
            alignedTag.textContent = enM ? '★Core' : '★即刻成核';
          } else if (alignedTag) {
            alignedTag.remove();
          }
        });
        const lbl = _sbQ(strip, '#svStarterLabel', false);
        let isVetStarter = false;
        const rm = _readMetaSafeSb(); isVetStarter = Boolean((Array.isArray(rm.vaultGears) && rm.vaultGears.length > 0) || (Number(rm.runs) || 0) >= 3);
        if (lbl) {
          if (enM) {
            lbl.textContent = poolHits >= 3 ? `Top Fusions (${poolHits}/${PRESETS.length} · 👑 All Ready):` : (poolHits >= 2 ? `Top Fusions (${poolHits}/${PRESETS.length} · ${isVetStarter ? '⚔ Dual Line' : '✨ Starter Pick'}):` : (poolHits > 0 ? `Top Fusions (${poolHits}/${PRESETS.length}):` : 'Top Fusions:'));
          } else {
            lbl.textContent = poolHits >= 3 ? `热门融合流派(${poolHits}/${PRESETS.length}·👑全流派天胡)：` : (poolHits >= 2 ? `热门融合流派(${poolHits}/${PRESETS.length}·${isVetStarter ? '⚔老兵双线开荒' : '✨新手直抄'})：` : (poolHits > 0 ? `热门融合流派(${poolHits}/${PRESETS.length}${!isVetStarter ? '·✨新手直抄' : ''})：` : '热门融合流派：'));
          }
        }
      } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_starter_builds", _); }
    }
    grid.addEventListener('click', function () { setTimeout(syncMatchedPresetPills, 20); });
    applyReplayPref();
    setTimeout(syncMatchedPresetPills, 40);
    setTimeout(function () { if (window.__svStarterBuilds && window.__svStarterBuilds.applyRecommendedArchetypeHighlight) window.__svStarterBuilds.applyRecommendedArchetypeHighlight(); if (window.__svStarterBuilds && window.__svStarterBuilds.renderCareerMilestoneBar) window.__svStarterBuilds.renderCareerMilestoneBar(); }, 80);
    // M702 [红队·减法]: Route #startWeaponGrid watch through shared window.__svObserveDom (-1 MO)
    window.__svRefreshStarterBuildsI18n = function () {
      try {
        syncPillTextWidth();
        syncTurboUi();
        arrowBtn.setAttribute('aria-label', _sbIsEn() ? 'Scroll right for more builds' : '向右滑动查看更多流派');
        syncMatchedPresetPills();
        if (activePreset) applyPreset(activePreset, grid, hintEl, false);
        else if (hintEl && _sbIsEn() && /[\u4e00-\u9fff]/.test(hintEl.textContent || '')) hintEl.textContent = '';
        if (window.__svStarterBuilds && window.__svStarterBuilds.renderCareerMilestoneBar) window.__svStarterBuilds.renderCareerMilestoneBar();
      } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_starter_builds", _); }
    };
    if (typeof window.__svObserveDom === 'function') {
      window.__svObserveDom(grid, { childList: true }, function () {
        if (!applyReplayPref() && activePreset) applyPreset(activePreset, grid, hintEl, false);
        setTimeout(syncMatchedPresetPills, 20);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountStrip);
  } else {
    mountStrip();
  }

  window.__svStarterBuilds = { getActiveStarterArchetype: _resolveStarterArchetype, getArchetypeFeelSignature: function (id, en) { const pr = PRESETS.find((x) => x.id === id) || PRESETS[0]; const useEn = (typeof en === 'boolean') ? en : _sbIsEn(); return { id: pr.id, feelTag: useEn ? pr.feelTagEn : pr.feelTagZh, firstSpike: useEn ? pr.firstSpikeEn : pr.firstSpikeZh }; }, getPresetMeta: function (id) { return PRESETS.find((p) => p.id === id) || PRESETS[0]; }, applyReplayPref: function () { return _applyReplayPrefRef ? _applyReplayPrefRef() : false; }, getReplayPrefRoute: function (pref) { return _getReplayPrefRouteRef ? _getReplayPrefRouteRef(pref) : null; }, get replayPrefFusionRouteReady() { return !!(window.__svStarterBuilds); }, get starterPillAriaReady() { return !!(window.__svStarterBuilds); }, get starterSelectedAttrReady() { return !!(window.__svStarterBuilds); }, get starterPresetCountAttrReady() { return !!(window.__svStarterBuilds); }, get starterMatchedWeaponsAttrReady() { return !!(window.__svStarterBuilds); }, get turboModeToggleReady() { return !!(window.__svStarterBuilds); }, isTurboMode: function () { return Boolean(window.__svTurboApi && window.__svTurboApi.isTurboMode()); }, setTurboMode: function (v) { if (window.__svTurboApi) window.__svTurboApi.setTurboMode(v); },
    get portraitSwipeReady() { return !!(window.__svStarterBuilds); }, get landscapeTouchReady() { return !!(window.__svStarterBuilds); }, get replayPrefSyncReady() { return !!(window.__svStarterBuilds); }, get prefSourceLabelReady() { return !!(window.__svStarterBuilds); }, get matchedPillHighlightReady() { return !!(window.__svStarterBuilds); }, get portraitFadeMaskReady() { return !!(window.__svStarterBuilds); }, get scrollArrowHintReady() { return !!(window.__svStarterBuilds); }, get starterFusionTargetReady() { return !!(window.__svStarterBuilds); }, get starterMatchBadgeReady() { return !!(window.__svStarterBuilds); }, get starterPoolHitCountReady() { return !!(window.__svStarterBuilds); }, get starterMatchScrollCueReady() { return !!(window.__svStarterBuilds); }, get starterPickCenterCueReady() { return !!(window.__svStarterBuilds); }, get starterPresetMatchNameCueReady() { return !!(window.__svStarterBuilds); }, get mobileCompactPillReady() { return !!(window.__svStarterBuilds); }, get landscapeCompactPillReady() { return !!(window.__svStarterBuilds); }, get starterCoreAlignedBadgeReady() { return !!(window.__svStarterBuilds); }, get starterMultiPresetPoolTagReady() { return !!(window.__svStarterBuilds); }, get starterAllPresetJackpotTagReady() { return !!(window.__svStarterBuilds); }, get starterVeteranDualPresetTagReady() { return !!(window.__svStarterBuilds); }, get starterStripOverflowGuardReady() { return !!(window.__svStarterBuilds); }, get starterNewbieCopyPresetTagReady() { return !!(window.__svStarterBuilds); }, get starterTargetEvoNameReady() { return !!(window.__svStarterBuilds); }, get starterStripPortraitNoClipReady() { return !!(window.__svStarterBuilds); }, ready: true, get startPanelNoTopClipReady() { return !!(window.__svStarterBuilds); }, get starterTaglineReady() { return !!(window.__svStarterBuilds); },
    get recommendedArchetypeHighlightReady() { return !!(window.__svStarterBuilds); },
    get rt273StartOverlayAndM547Ready() { return !!(window.__svStarterBuilds); },
    get startCareerMilestoneBarReady() { return !!(window.__svStarterBuilds); },
    renderCareerMilestoneBar: function () {
      try {
        const meta = _readMetaSafeSb();
        const runs = Math.max(0, Number(meta.runs) || 0);
        const tiers = [3, 10, 25, 50, 100];
        const nextGoal = tiers.find((t) => runs < t) || (Math.ceil((runs + 1) / 50) * 50);
        const remain = Math.max(0, nextGoal - runs);
        const pct = Math.min(100, Math.round((runs / nextGoal) * 100));
        const host = _sbGetEl('svStarterStrip') || _sbGetEl('startOverlay');
        if (!host) return { rendered: false, readOnly: true, runs: runs, nextGoal: nextGoal };
        let bar = _sbGetEl('svStartCareerBar');
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'svStartCareerBar';
          bar.style.cssText = 'display:inline-flex;align-items:center;gap:6px;max-height:26px;padding:2px 8px;border-radius:999px;background:rgba(15,23,42,0.72);border:1px solid rgba(147,197,253,0.4);color:#cbd5e1;font:600 10.5px/1.2 system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;box-sizing:border-box;';
          host.appendChild(bar);
        }
        bar.textContent = _sbIsEn()
          ? ('🏅 Career ' + runs + '/' + nextGoal + ' runs (' + remain + ' to milestone · ' + pct + '%)')
          : ('🏅 生涯进度 ' + runs + '/' + nextGoal + ' 局（再战 ' + remain + ' 局解锁新里程碑 · ' + pct + '%）');
        bar.dataset.readOnly = '1';
        return { rendered: true, readOnly: true, runs: runs, nextGoal: nextGoal, remain: remain };
      } catch (_) { return { rendered: false, readOnly: true }; }
    },
    applyRecommendedArchetypeHighlight: function () {
      try {
        const rawRec = (localStorage.getItem('sv_recommended_next_archetype') || '').trim();
        const cards = _sbQa(document, '.sv-starter-pill,[data-preset-id],[data-starter-id],[data-preset],[data-weapon],[data-archetype],.starter-card,.preset-pill');
        cards.forEach((el) => {
          if (el.dataset && el.dataset.svRecommended === '1') {
            el.style.outline = '';
            delete el.dataset.svRecommended;
          }
        });
        if (!rawRec) return false;
        const recLow = rawRec.toLowerCase();
        const aliasMap = {
          rail: ['rail', 'railstorm', 'rail_sniper', 'pulse_repeater', '磁轨', '脉冲', '电弧'],
          blade: ['blade', 'bladehive', 'plasma_orbit', 'aegis_hammer', '熔火', '光刃', '蜂群'],
          frost: ['frost', 'frostshatter', 'frost_beam', 'cryo_core', '极寒', '冻束', '冰核']
        };
        let matched = 0;
        for (let i = 0; i < cards.length; i++) {
          const c = cards[i];
          const pid = ((c.dataset && (c.dataset.presetId || c.dataset.starterId || c.dataset.preset || c.dataset.weapon || c.dataset.archetype)) || '').toLowerCase();
          const aliases = aliasMap[pid] || [];
          const hit = (pid && (pid === recLow || aliases.some((a) => recLow.includes(a) || a.includes(recLow)))) ||
            (c.textContent && c.textContent.toLowerCase().includes(recLow));
          if (hit) {
            c.style.outline = '2px solid rgba(110,243,197,0.85)';
            c.dataset.svRecommended = '1';
            matched++;
            break;
          }
        }
        return matched > 0;
      } catch (_) { return false; }
    },
    count: PRESETS.length };
})();
