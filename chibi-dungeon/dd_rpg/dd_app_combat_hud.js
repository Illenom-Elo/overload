/* M5_R41 Module 3/3: Combat HUD, Callouts, Turn Loop & Boot */
  function spawnCallout(unitUid, text, cls) {
    if (typeof window !== 'undefined' && !window.__DD_SPAWN_CALLOUT__) window.__DD_SPAWN_CALLOUT__ = spawnCallout;
    const el = document.querySelector(`[data-unit-uid="${unitUid}"]`), liveRect = el && el.isConnected && el.getBoundingClientRect ? el.getBoundingClientRect() : null, _csCo = el && typeof getComputedStyle === 'function' ? getComputedStyle(el) : null;
    if (!liveRect || liveRect.width < 4 || liveRect.height < 4 || (_csCo && (_csCo.display === 'none' || _csCo.visibility === 'hidden' || parseFloat(_csCo.opacity) < 0.08))) return;
    const snap = getStageRectSnap(), layer = (snap && snap.layer) || document.getElementById('stageCalloutLayer'), vRect = (layer && layer.getBoundingClientRect) ? layer.getBoundingClientRect() : (snap ? snap.vRect : null), uRect = liveRect, useLayer = !!(layer && vRect && uRect && uRect.width > 0);
    const host = useLayer ? layer : el, cntMap = host._coCnt || (host._coCnt = Object.create(null));
    const existing = cntMap[unitUid] || 0; cntMap[unitUid] = existing + 1;
    const _usePool = !!(useLayer && window.DDObjectPools && typeof window.DDObjectPools.acquireCallout === 'function');
    const div = _usePool ? window.DDObjectPools.acquireCallout(host) : document.createElement('div');
    if (!div) return;
    div.className = `float-callout ${cls}` + (_usePool ? ' dd-pooled-callout' : '');
    div.dataset.forUid = String(unitUid);
    div.textContent = text; const _pup = el.querySelector('.chibi4k-puppet'); const _cSig = _pup && HERO_SIGNATURE_VFX[_pup.dataset.heroId]; if (_cSig && _cSig.colors) { div.style.borderColor = _cSig.colors[0]; div.style.boxShadow = `0 0 12px ${_cSig.colors[0]}66`; }
    if (window.DDEvents) { DDEvents.emit('vfx:callout', { el: div, unitUid: unitUid }); if (cls === 'heal') DDEvents.emit('combat:heal', {}); else if (cls === 'stress') DDEvents.emit('combat:stress', {}); }
    const ox = existing > 0 ? (existing % 2 === 1 ? 14 : -14) : 0, oy = existing > 0 ? (-existing * 22) : 0;
    if (!_usePool || div.parentNode !== host) host.appendChild(div);
    if (useLayer) {
      div.style.left = '0'; div.style.top = '0';
      const _rawW = Math.max(div.offsetWidth || 0, String(text || '').length * (cls === 'crit' ? 14 : 11) + 12);
      const _rawH = Math.max(div.offsetHeight || 0, cls === 'crit' ? 28 : 22);
      const _bw = Math.ceil(_rawW * 1.28) + 6;
      const _bh = Math.ceil(_rawH * 1.28) + 6;
      const _halfW = Math.ceil(_bw * 0.5);
      let _cx = Math.round(uRect.left - vRect.left + uRect.width * 0.5) + ox;
      _cx = Math.min(Math.max(_halfW + 4, _cx), Math.max(_halfW + 4, Math.floor(vRect.width - _halfW) - 4));
      const _tbEl = document.querySelector('#stageViewport .stage-topbar');
      const _tbFloor = Math.max(44, (_tbEl && _tbEl.getBoundingClientRect ? Math.ceil(_tbEl.getBoundingClientRect().bottom - vRect.top) + 4 : 54));
      let _cy = Math.max(_tbFloor, Math.round(uRect.top - vRect.top + uRect.height * 0.08) + oy);
      const _occ = [];
      const _liveNodes = host.querySelectorAll ? host.querySelectorAll('.float-callout') : [];
      for (let _i = 0; _i < _liveNodes.length; _i++) {
        const _o = _liveNodes[_i];
        if (_o === div || !_o.isConnected) continue;
        if (_o.style && _o.style.display === 'none') continue;
        if (_o._coBox) {
          _occ.push(_o._coBox);
        } else if (_o.getBoundingClientRect) {
          const _or = _o.getBoundingClientRect();
          if (_or.width > 1 && _or.height > 1) {
            _occ.push({
              l: _or.left - vRect.left - 3,
              r: _or.right - vRect.left + 3,
              t: _or.top - vRect.top - 3,
              b: _or.bottom - vRect.top + 3,
            });
          }
        }
      }
      const _hitsAny = (x, y) => {
        const l = x - _halfW, r = x + _halfW, t = y - 3, b = y + _bh;
        for (let _j = 0; _j < _occ.length; _j++) {
          const o = _occ[_j];
          if (!(r <= o.l || l >= o.r || b <= o.t || t >= o.b)) return true;
        }
        return false;
      };
      if (_occ.length && _hitsAny(_cx, _cy)) {
        let _placed = false;
        const _stepY = _bh + 4;
        for (let _k = 1; _k <= 10; _k++) {
          const _upY = _cy - _k * _stepY;
          if (_upY >= _tbFloor && !_hitsAny(_cx, _upY)) { _cy = _upY; _placed = true; break; }
          const _dnY = _cy + _k * _stepY;
          if (_dnY + _bh <= vRect.height - 4 && !_hitsAny(_cx, _dnY)) { _cy = _dnY; _placed = true; break; }
        }
        if (!_placed) {
          for (let _s = 1; _s <= 4 && !_placed; _s++) {
            for (const _dir of [-1, 1]) {
              const _tx = Math.min(Math.max(_halfW + 4, _cx + _dir * _s * (_bw * 0.55)), Math.max(_halfW + 4, Math.floor(vRect.width - _halfW) - 4));
              if (!_hitsAny(_tx, _cy)) { _cx = Math.round(_tx); _placed = true; break; }
            }
          }
        }
      }
      div._coBox = { l: _cx - _halfW, r: _cx + _halfW, t: _cy - 3, b: _cy + _bh };
      div.style.setProperty('--co-x', `${_cx}px`); div.style.setProperty('--co-y', `${_cy}px`);
    } else if (existing > 0) {
      div.style.setProperty('--co-x', `${ox}px`); div.style.setProperty('--co-y', `${oy}px`);
    }
    if (_usePool && useLayer && typeof window.DDObjectPools.spawnBurst === 'function') {
      const _pCol = (_cSig && _cSig.colors && _cSig.colors[0]) || (cls === 'heal' ? '#4ade80' : (cls === 'crit' ? '#fde047' : '#f8fafc'));
      const _bx = Math.min(Math.max(52, Math.round(uRect.left - vRect.left + uRect.width * 0.5)), Math.max(52, Math.round(vRect.width - 52)));
      const _by = Math.max(54, Math.round(uRect.top - vRect.top + uRect.height * 0.25));
      window.DDObjectPools.spawnBurst(_bx, _by, _pCol, cls === 'crit' ? 14 : 8, document.getElementById('stageViewport'));
    }
    const _coTimer = setTimeout(() => {
      div._coBox = null;
      if (_usePool) window.DDObjectPools.releaseCallout(div);
      else div.remove();
      cntMap[unitUid] = Math.max(0, (cntMap[unitUid] || 1) - 1);
    }, Math.round(1080 / Math.max(1, speedMult)));
    if (_usePool) div._poolTimer = _coTimer;
  }
  if (typeof window !== 'undefined') window.__DD_SPAWN_CALLOUT__ = spawnCallout;

  function resolveVfxPath(name) {
    const p = `../assets/dd_vfx/${name}.webp`;
    return (typeof window.__DD_RESOLVE_ASSET__ === 'function') ? window.__DD_RESOLVE_ASSET__(p) : p;
  }
  function resolvePropPath(name) {
    const p = `../assets/dd_props/${name}.webp`;
    return (typeof window.__DD_RESOLVE_ASSET__ === 'function') ? window.__DD_RESOLVE_ASSET__(p) : p;
  }
  function renderPropArtHtml(propName, altText, kind) {
    const k = kind || propName || 'corridor';
    const svgs = {
      curio: '<svg class="prop-art-svg-bg" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="gC" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/><stop offset="100%" stop-color="#141024" stop-opacity="0.95"/></radialGradient></defs><rect x="3" y="3" width="58" height="58" rx="12" fill="url(#gC)" stroke="#d4af37" stroke-width="2.2"/><path d="M22 50h20l-2-8H24z" fill="#475569" stroke="#cbd5e1" stroke-width="1.4"/><path d="M26 42l2-24 4-6 4 6 2 24z" fill="#1e293b" stroke="#7dd3fc" stroke-width="1.8"/><path d="M32 18v18M28 24l4 4 4-4M29 32h6" stroke="#bae6fd" stroke-width="1.8" stroke-linecap="round"/></svg>',
      obstacle: '<svg class="prop-art-svg-bg" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="12" fill="#1b1526" stroke="#b45309" stroke-width="2.2"/><polygon points="12,50 22,28 36,34 44,50" fill="#475569" stroke="#94a3b8" stroke-width="1.6"/><polygon points="30,50 40,22 54,40 52,50" fill="#334155" stroke="#cbd5e1" stroke-width="1.6"/><path d="M18 44l10-8 8 6" stroke="#f59e0b" stroke-width="1.6" fill="none"/></svg>',
      trap: '<svg class="prop-art-svg-bg" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="12" fill="#1c1122" stroke="#e11d48" stroke-width="2.2"/><circle cx="32" cy="34" r="15" fill="none" stroke="#f43f5e" stroke-width="2.4" stroke-dasharray="4 3"/><path d="M18 34h28M32 20v28M22 24l20 20M42 24L22 44" stroke="#fda4af" stroke-width="1.8" stroke-linecap="round"/></svg>',
      battle: '<svg class="prop-art-svg-bg" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="12" fill="#1f1022" stroke="#ef4444" stroke-width="2.2"/><path d="M18 46L44 18M46 46L20 18" stroke="#fde047" stroke-width="3" stroke-linecap="round"/><path d="M16 42l6 6M48 42l-6 6" stroke="#f87171" stroke-width="2.6" stroke-linecap="round"/></svg>',
      door: '<svg class="prop-art-svg-bg" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="12" fill="#191328" stroke="#d4af37" stroke-width="2.2"/><path d="M20 52V28a12 12 0 0 1 24 0v24z" fill="#2e2348" stroke="#fbbf24" stroke-width="2"/><circle cx="38" cy="38" r="2.4" fill="#fde047"/><path d="M32 16v36" stroke="#a78bfa" stroke-width="1.4" opacity="0.6"/></svg>',
      corridor: '<svg class="prop-art-svg-bg" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="gT" cx="50%" cy="35%" r="55%"><stop offset="0%" stop-color="#f59e0b" stop-opacity="0.5"/><stop offset="100%" stop-color="#141024" stop-opacity="0.96"/></radialGradient></defs><rect x="3" y="3" width="58" height="58" rx="12" fill="url(#gT)" stroke="#c084fc" stroke-width="2.2"/><path d="M18 52V24a14 14 0 0 1 28 0v28" fill="none" stroke="#94a3b8" stroke-width="2"/><path d="M32 22c3 5 5 8 5 11a5 5 0 0 1-10 0c0-3 2-6 5-11z" fill="#fbbf24" stroke="#fde68a" stroke-width="1.4"/><rect x="30" y="38" width="4" height="12" rx="1" fill="#92400e"/></svg>'
    };
    const svg = svgs[k] || svgs.corridor;
    return `<div class="prop-art-frame">${svg}<img class="prop-art-img" src="${resolvePropPath(propName)}" alt="${escapeHtml(altText || k)}" onerror="this.style.display='none'"></div>`;
  }

  const HERO_SIGNATURE_VFX = {
    ds_whale:         { vfx: 'vfx_hero_whale_tide',        shape: 'droplet',  colors: ['#38bdf8', '#e0f2fe', '#0284c7'], motion: 'cast',   elem: 'freeze' },
    gpt_dragon:       { vfx: 'vfx_hero_dragon_breath',     shape: 'ember',    colors: ['#fb923c', '#fde047', '#dc2626'], motion: 'slam',   elem: 'burn'   },
    claude_flame:     { vfx: 'vfx_hero_sunflower_flare',   shape: 'petal',    colors: ['#fde047', '#fb923c', '#fef9c3'], motion: 'cast',   elem: 'burn'   },
    gemini_cat:       { vfx: 'vfx_hero_twin_prism',        shape: 'star',     colors: ['#f472b6', '#c084fc', '#67e8f9'], motion: 'rush',   elem: 'shock'  },
    grok_vamp:        { vfx: 'vfx_hero_crimson_bats',      shape: 'bat',      colors: ['#f43f5e', '#9f1239', '#fda4af'], motion: 'ranged', elem: 'bleed'  },
    minimax_conch:    { vfx: 'vfx_hero_coral_aria',        shape: 'ring',     colors: ['#2dd4bf', '#99f6e4', '#38bdf8'], motion: 'support',elem: 'heal'   },
    kimi_moon:        { vfx: 'vfx_hero_lunar_crescent',    shape: 'crescent', colors: ['#d8b4fe', '#f5f3ff', '#9333ea'], motion: 'ranged', elem: 'sunder' },
    glm_fox:          { vfx: 'vfx_hero_foxfire_lantern',   shape: 'orb',      colors: ['#fb923c', '#c084fc', '#fef08a'], motion: 'cast',   elem: 'curse'  },
    qwen_summon:      { vfx: 'vfx_hero_astral_swarm',      shape: 'rune',     colors: ['#818cf8', '#38bdf8', '#e0e7ff'], motion: 'cast',   elem: 'shock'  },
    mistral_baguette: { vfx: 'vfx_hero_baguette_fencing',  shape: 'spark',    colors: ['#fde047', '#f59e0b', '#ffffff'], motion: 'rush',   elem: 'sunder' },
    llama_alpaca:     { vfx: 'vfx_hero_runic_chord',       shape: 'note',     colors: ['#a3e635', '#4ade80', '#fef08a'], motion: 'ranged', elem: 'shock'  },
    mimo_jester:      { vfx: 'vfx_hero_velvet_encore',     shape: 'heart',    colors: ['#fb7185', '#f472b6', '#fde047'], motion: 'cast',   elem: 'curse'  },
  };


  const BOSS_REGION_VFX = {
    northern_frost:      { vfx: 'vfx_boss_norse_ragnarok',   shape: 'shard',    colors: ['#38bdf8', '#e0f2fe', '#0284c7'], elem: 'freeze', zh: '诸神黄昏·霜狼裂空' },
    celtic_mists:        { vfx: 'vfx_boss_celtic_balor',     shape: 'orb',      colors: ['#34d399', '#a855f7', '#ecfdf5'], elem: 'curse',  zh: '巴罗尔魔眼·灾厄凝视' },
    mediterranean_hades: { vfx: 'vfx_boss_hades_judgement',  shape: 'spark',    colors: ['#fde047', '#38bdf8', '#6366f1'], elem: 'shock',  zh: '冥河神罚·天雷审判' },
    ancient_cradle:      { vfx: 'vfx_boss_asura_karma',      shape: 'ember',    colors: ['#fb7185', '#f59e0b', '#fef08a'], elem: 'burn',   zh: '阿修罗业火·红莲法轮' },
    yomi_hyakki:         { vfx: 'vfx_boss_yomi_orochi',      shape: 'crescent', colors: ['#f43f5e', '#c084fc', '#fda4af'], elem: 'bleed',  zh: '八岐百鬼·妖刀雷煞' },
    mesoamerica_eclipse: { vfx: 'vfx_boss_eclipse_sun',      shape: 'ring',     colors: ['#ef4444', '#fbbf24', '#7f1d1d'], elem: 'bleed',  zh: '血阳日蚀·黑曜献祭' },
    rlyeh_abyss:         { vfx: 'vfx_boss_cthulhu_abyss',    shape: 'prism',    colors: ['#2dd4bf', '#a855f7', '#38bdf8'], elem: 'void',   zh: '旧日降临·拉莱耶星门' },
  };

  // ===== HAND-CALIBRATED 75-SKILL Q-CHIBI ACTION & VFX MATRIX (15 HEROES x 5 SKILLS) =====
  // Every single hero skill maps to its exact physical Q-chibi motion (10 distinct animations) & matching WebP VFX,
  // shared identically by live dungeon combat AND the paper-doll skill demo!
  const HERO_SKILL_ACTION_MAP = {
    // 1. DS 鲸鱼女仆 (ds_whale)
    ds_1:  { motion: 'execute', vfx: 'vfx_hero_whale_tide',       elem: 'sunder', labelZh: '沧澜尾击' },
    ds_2:  { motion: 'heal',    vfx: 'vfx_status_buff',           elem: 'buff',   labelZh: '渊潮壁垒' },
    ds_3:  { motion: 'guard',   vfx: 'vfx_guard',                 elem: 'buff',   labelZh: '铁锚护誓' },
    ds_4:  { motion: 'heal',    vfx: 'vfx_heal',                  elem: 'heal',   labelZh: '海盐静茶' },
    ds_5:  { motion: 'rush',    vfx: 'vfx_ice',                   elem: 'freeze', labelZh: '深渊寒潮' },
    // 2. GPT 龙娘 (gpt_dragon)
    gpt_1: { motion: 'cast',    vfx: 'vfx_hero_dragon_breath',    elem: 'burn',   labelZh: '炽焰龙息' },
    gpt_2: { motion: 'guard',   vfx: 'vfx_guard',                 elem: 'buff',   labelZh: '龙鳞壁垒' },
    gpt_3: { motion: 'rush',    vfx: 'vfx_shield_bash',           elem: 'sunder', labelZh: '陨翼坠击' },
    gpt_4: { motion: 'heal',    vfx: 'vfx_status_buff',           elem: 'buff',   labelZh: '震狱龙啸' },
    gpt_5: { motion: 'rush',    vfx: 'vfx_shield_bash',           elem: 'sunder', labelZh: '破阵龙冲' },
    // 3. Claude 克劳德 (claude_flame)
    cla_1: { motion: 'cast',    vfx: 'vfx_hero_sunflower_flare',  elem: 'burn',   labelZh: '日冕裁决' },
    cla_2: { motion: 'cast',    vfx: 'vfx_fire',                  elem: 'burn',   labelZh: '阳炎花雨' },
    cla_3: { motion: 'cast',    vfx: 'vfx_light',                 elem: 'burn',   labelZh: '燃血圣灯' },
    cla_4: { motion: 'detonate',vfx: 'vfx_bomb',                  elem: 'burn',   labelZh: '耀斑焚狱' },
    cla_5: { motion: 'heal',    vfx: 'vfx_heal',                  elem: 'heal',   labelZh: '炽阳心盾' },
    // 4. Gemini 星辰猫娘 (gemini_cat)
    gem_1: { motion: 'retreat', vfx: 'vfx_status_stealth',        elem: 'void',   labelZh: '幻影分身' },
    gem_2: { motion: 'execute', vfx: 'vfx_hero_twin_prism',       elem: 'void',   labelZh: '破晓利爪' },
    gem_3: { motion: 'throw',   vfx: 'vfx_thunder',               elem: 'shock',  labelZh: '暗夜星雷' },
    gem_4: { motion: 'flurry',  vfx: 'vfx_clone_slash',           elem: 'bleed',  labelZh: '影步连斩' },
    gem_5: { motion: 'throw',   vfx: 'vfx_void_rift',             elem: 'void',   labelZh: '双星锁链' },
    // 5. Grok 吸血鬼 (grok_vamp)
    grk_1: { motion: 'cast',    vfx: 'vfx_curse',                 elem: 'curse',  labelZh: '蚀骨恶咒' },
    grk_2: { motion: 'rush',    vfx: 'vfx_vampire',               elem: 'bleed',  labelZh: '猩红噬咬' },
    grk_3: { motion: 'cast',    vfx: 'vfx_hero_crimson_bats',     elem: 'bleed',  labelZh: '血宴幕帘' },
    grk_4: { motion: 'guard',   vfx: 'vfx_status_riposte',        elem: 'buff',   labelZh: '沸血反击' },
    grk_5: { motion: 'execute', vfx: 'vfx_execute',               elem: 'bleed',  labelZh: '血杯爆裂' },
    // 7. MiniMax 海螺娘 (minimax_conch)
    mmx_1: { motion: 'heal',    vfx: 'vfx_hero_coral_aria',       elem: 'heal',   labelZh: '螺音穿刺' },
    mmx_2: { motion: 'heal',    vfx: 'vfx_status_cleanse',        elem: 'heal',   labelZh: '潮汐愈曲' },
    mmx_3: { motion: 'heal',    vfx: 'vfx_status_buff',           elem: 'buff',   labelZh: '珊瑚双斩' },
    mmx_4: { motion: 'cast',    vfx: 'vfx_conch',                 elem: 'freeze', labelZh: '塞壬寒歌' },
    mmx_5: { motion: 'guard',   vfx: 'vfx_guard',                 elem: 'buff',   labelZh: '螺壳共鸣' },
    // 8. Kimi 月亮女仆 (kimi_moon)
    kim_1: { motion: 'ranged',  vfx: 'vfx_hero_lunar_crescent',   elem: 'sunder', labelZh: '月轮狙杀' },
    kim_2: { motion: 'ranged',  vfx: 'vfx_status_mark',           elem: 'sunder', labelZh: '银月悬赏' },
    kim_3: { motion: 'ranged',  vfx: 'vfx_barrage',               elem: 'shock',  labelZh: '新月齐射' },
    kim_4: { motion: 'throw',   vfx: 'vfx_light',                 elem: 'light',  labelZh: '月辉照明' },
    kim_5: { motion: 'retreat', vfx: 'vfx_arrow',                 elem: 'sunder', labelZh: '银钩撤步' },
    // 9. GLM 狐狸 (glm_fox)
    glm_1: { motion: 'cast',    vfx: 'vfx_hero_foxfire_lantern',  elem: 'burn',   labelZh: '狐火暗卷' },
    glm_2: { motion: 'cast',    vfx: 'vfx_dark',                  elem: 'void',   labelZh: '熄灯匿影' },
    glm_3: { motion: 'cast',    vfx: 'vfx_curse',                 elem: 'curse',  labelZh: '九尾窃财' },
    glm_4: { motion: 'guard',   vfx: 'vfx_status_stealth',        elem: 'void',   labelZh: '妖雾迷踪' },
    glm_5: { motion: 'retreat', vfx: 'vfx_ice',                   elem: 'freeze', labelZh: '霜尾点穴' },
    // 10. qwen 千问大小姐 (qwen_summon)
    qwn_1: { motion: 'cast',    vfx: 'vfx_summon',                elem: 'shock',  labelZh: '电蜂出巢' },
    qwn_2: { motion: 'ranged',  vfx: 'vfx_hero_astral_swarm',     elem: 'shock',  labelZh: '机群集火' },
    qwn_3: { motion: 'cast',    vfx: 'vfx_summon',                elem: 'burn',   labelZh: '烈焰炮塔' },
    qwn_4: { motion: 'guard',   vfx: 'vfx_guard',                 elem: 'buff',   labelZh: '拆机急救' },
    qwn_5: { motion: 'detonate',vfx: 'vfx_bomb',                  elem: 'void',   labelZh: '蜂群殉爆' },
    // 12. Mistral 法棍猫猫 (mistral_baguette)
    mis_1: { motion: 'rush',    vfx: 'vfx_hero_baguette_fencing', elem: 'bleed',  labelZh: '剑锋突刺' },
    mis_2: { motion: 'flurry',  vfx: 'vfx_bleed_slash',           elem: 'bleed',  labelZh: '细剑连击' },
    mis_3: { motion: 'execute', vfx: 'vfx_execute',               elem: 'sunder', labelZh: '凌空断首' },
    mis_4: { motion: 'retreat', vfx: 'vfx_slash',                 elem: 'sunder', labelZh: '轻步回撤' },
    mis_5: { motion: 'guard',   vfx: 'vfx_status_buff',           elem: 'buff',   labelZh: '调息换步' },
    // 13. Muse 羊驼娘 (llama_alpaca)
    lla_1: { motion: 'cast',    vfx: 'vfx_push_pull',             elem: 'curse',  labelZh: '衰变锁链' },
    lla_2: { motion: 'cast',    vfx: 'vfx_hero_runic_chord',      elem: 'curse',  labelZh: '割血破抗' },
    lla_3: { motion: 'heal',    vfx: 'vfx_heal',                  elem: 'heal',   labelZh: '噬毒疗伤' },
    lla_4: { motion: 'heal',    vfx: 'vfx_status_buff',           elem: 'buff',   labelZh: '血咒增幅' },
    lla_5: { motion: 'cast',    vfx: 'vfx_poison_splash',         elem: 'poison', labelZh: '剧毒反噬' },
    // 15. MiMo 女仆兔娘 (mimo_jester)
    mim_1: { motion: 'cast',    vfx: 'vfx_charm',                 elem: 'curse',  labelZh: '魅惑飞吻' },
    mim_2: { motion: 'heal',    vfx: 'vfx_hero_velvet_encore',    elem: 'heal',   labelZh: '谐星安可' },
    mim_3: { motion: 'flurry',  vfx: 'vfx_bleed_slash',           elem: 'bleed',  labelZh: '连环飞刀' },
    mim_4: { motion: 'cast',    vfx: 'vfx_void_rift',             elem: 'void',   labelZh: '迷魂香雾' },
    mim_5: { motion: 'execute', vfx: 'vfx_execute',               elem: 'sunder', labelZh: '谢幕终爆' },
  };

  function resolveHeroSkillAction(hero, skill) {
    const baseKey = (skill && (skill.baseId || skill.id || '')).toLowerCase();
    if (HERO_SKILL_ACTION_MAP[baseKey]) return HERO_SKILL_ACTION_MAP[baseKey];
    const effs = (skill && Array.isArray(skill.effects)) ? skill.effects : [];
    const hasE = (t) => effs.some(e => e && e.type === t);
    if (hasE('selfSacrifice') || hasE('detonateSummons')) return { motion: 'detonate', vfx: 'vfx_bomb', elem: 'burn', labelZh: '💥 过载引爆' };
    if (hasE('guard') || (hasE('riposte') && !(skill && skill.dmgMax > 0))) return { motion: 'guard', vfx: 'vfx_guard', elem: 'buff', labelZh: '🛡️ 防御架势' };
    if (skill && skill.type === 'heal') return { motion: 'heal', vfx: 'vfx_heal', elem: 'heal', labelZh: '💚 疗愈祝祷' };
    if (skill && skill.type === 'buff') return { motion: 'heal', vfx: 'vfx_status_buff', elem: 'buff', labelZh: '✨ 战术增益' };
    if (skill && skill.type === 'ranged') return { motion: 'ranged', vfx: 'vfx_arrow', elem: 'sunder', labelZh: '🎯 远程射击' };
    return { motion: 'rush', vfx: 'vfx_slash', elem: 'sunder', labelZh: '⚔️ 近战劈斩' };
  }

  function pickSkillVfx(actor, skill) {
    const nm = (skill && (skill.name || skill.id) || '').toLowerCase();
    const sid = (skill && skill.id || '').toLowerCase();
    const aid = actor && (actor.id || '');
    const sig = HERO_SIGNATURE_VFX[aid] || null;
    const effs = (skill && Array.isArray(skill.effects)) ? skill.effects : [];
    const hasEff = (t) => effs.some(e => e && e.type === t);
    const el = (skill && skill.element) || (
      hasEff('burn') ? 'burn'
      : hasEff('freeze') ? 'freeze'
      : hasEff('shock') ? 'shock'
      : hasEff('blight') ? 'poison'
      : hasEff('bleed') ? 'bleed'
      : hasEff('sunder') ? 'sunder'
      : hasEff('void') ? 'void'
      : hasEff('curse') ? 'curse'
      : null
    );
    const isSup = skill && (skill.type === 'heal' || skill.type === 'buff' || skill.targetScope === 'self' || skill.targetScope === 'ally' || skill.targetScope === 'all_allies');
    const isRanged = skill && (skill.type === 'ranged' || skill.type === 'stress');
    const hasDmg = skill && ((skill.dmgMax || 0) > 0 || (skill.dmgMin || 0) > 0);
    const heroTag = sig ? aid : null;

    // 0. Boss Exclusive 5-Skill VFX Routing (each Boss skill type has its own signature VFX!)
    if (actor && actor.side === 'enemy' && actor.tier === 'boss') {
      const regKey = actor.region || (combat && combat.region && combat.region.id) || 'rlyeh_abyss';
      const bSig = BOSS_REGION_VFX[regKey] || BOSS_REGION_VFX.rlyeh_abyss;
      const isPhase2Ult = Boolean((skill && skill.phaseReq >= 2) || nm.includes('二阶段') || nm.includes('灭世'));
      if (isPhase2Ult) {
        return { vfx: bSig.vfx, motion: 'boss_ult', ranged: false, elem: el || bSig.elem, bossRegion: regKey, isBossVfx: true };
      }
      if (isSup || (!hasDmg && (hasEff('buff') || hasEff('riposte') || hasEff('guard'))) || nm.includes('祝祷') || nm.includes('架势') || nm.includes('神域')) {
        return { vfx: 'vfx_boss_skill_domain', motion: hasEff('guard') ? 'guard' : 'roar', ranged: false, elem: el || bSig.elem, bossRegion: regKey, isBossVfx: true };
      }
      if ((skill && skill.type === 'stress') || nm.includes('威压') || nm.includes('恐惧') || nm.includes('咆哮') || nm.includes('低语')) {
        return { vfx: 'vfx_boss_skill_dread', motion: 'roar', ranged: true, elem: el || 'curse', bossRegion: regKey, isBossVfx: true };
      }
      if (nm.includes('横扫') || (skill && (skill.targetScope === 'front2' || skill.targetScope === 'back2' || skill.targetScope === 'all'))) {
        return { vfx: 'vfx_boss_skill_sweep', motion: 'slam', ranged: false, elem: el || bSig.elem, bossRegion: regKey, isBossVfx: true };
      }
      return { vfx: 'vfx_boss_skill_cleave', motion: 'slam', ranged: false, elem: el || bSig.elem, bossRegion: regKey, isBossVfx: true };
    }

    // 1. Riposte counter-attack
    if (sid === 'riposte_counter' || nm === '反击') return { vfx: sig ? sig.vfx : 'vfx_riposte_slash', motion: 'rush', ranged: false, elem: el || 'sunder', heroId: heroTag };

    // 1.5 Exact 75-Skill Calibrated Q-Chibi Action & VFX (highest priority for hero skills, matches paper-doll demo 1-to-1!)
    if (actor && actor.side === 'hero' && skill) {
      const baseSkKey = (skill.baseId || skill.id || '').toLowerCase();
      const mapped = HERO_SKILL_ACTION_MAP[baseSkKey];
      if (mapped) {
        const isR = mapped.motion === 'ranged' || mapped.motion === 'throw' || (skill.type === 'ranged' && mapped.motion === 'cast');
        return { vfx: mapped.vfx, motion: mapped.motion, ranged: isR, elem: el || mapped.elem, heroId: heroTag };
      }
    }

    // 2. Support / Healing / Cleanse / Stress Heal / Guard / Riposte Stance / Stealth / Buff (fallback for non-mapped/monster skills)
    if (hasEff('guard') && !hasDmg) return { vfx: 'vfx_guard', motion: 'guard', ranged: false, elem: 'buff', heroId: heroTag };
    if (skill && skill.type === 'heal') return { vfx: (aid === 'minimax_conch' ? 'vfx_hero_coral_aria' : (hasEff('cureDots') ? 'vfx_status_cleanse' : 'vfx_heal')), motion: 'support', ranged: false, elem: 'heal', heroId: heroTag };
    if (hasEff('cureDots') && !hasDmg) return { vfx: 'vfx_status_cleanse', motion: 'support', ranged: false, elem: 'heal', heroId: heroTag };
    if (!hasDmg && (aid === 'minimax_conch' || nm.includes('海螺') || nm.includes('减压') || nm.includes('音') || hasEff('stressHeal'))) {
      return { vfx: (aid === 'minimax_conch' || nm.includes('海螺')) ? 'vfx_hero_coral_aria' : 'vfx_status_stress_heal', motion: 'support', ranged: false, elem: 'heal', heroId: heroTag };
    }
    if (hasEff('summonBarrage') || hasEff('detonateSummons')) return { vfx: aid === 'qwen_summon' ? 'vfx_hero_astral_swarm' : 'vfx_barrage', motion: 'ranged', ranged: true, elem: el || 'shock', heroId: heroTag };
    if (hasEff('summon') || (aid === 'qwen_summon' && (nm.includes('召唤') || nm.includes('机蜂') || isSup))) return { vfx: 'vfx_summon', motion: 'support', ranged: false, elem: 'shock', heroId: heroTag };
    if (hasEff('clearCorpse') && !hasDmg) return { vfx: 'vfx_corpse_clear', motion: 'cast', ranged: true, elem: 'light', heroId: heroTag };
    if (hasEff('riposte') && !hasDmg) return { vfx: 'vfx_status_riposte', motion: 'guard', ranged: false, elem: 'buff', heroId: heroTag };
    if (hasEff('stealth') && !hasDmg) return { vfx: 'vfx_status_stealth', motion: 'support', ranged: false, elem: 'void', heroId: heroTag };
    if (isSup && hasEff('buff')) return { vfx: sig && (aid === 'claude_flame' || aid === 'glm_fox') ? sig.vfx : 'vfx_status_buff', motion: 'support', ranged: false, elem: 'buff', heroId: heroTag };
    if (isSup || nm.includes('护盾') || nm.includes('援护')) return { vfx: 'vfx_guard', motion: 'guard', ranged: false, elem: 'buff', heroId: heroTag };

    // 3. Signature Hero Skill VFX (matched to each of the 15 Q-chibi hero models & themes)
    if (sig && actor && actor.side === 'hero') {
      const heroMotion = hasEff('selfSacrifice') ? 'slam'
        : (isRanged ? (sig.motion === 'cast' ? 'cast' : 'ranged') : sig.motion);
      if (aid === 'gpt_dragon' && (nm.includes('盾') || nm.includes('撞'))) return { vfx: 'vfx_shield_bash', motion: 'rush', ranged: false, elem: el || 'sunder', heroId: aid };
      return { vfx: sig.vfx, motion: heroMotion, ranged: isRanged || heroMotion === 'ranged', elem: el || sig.elem, heroId: aid };
    }
    if (hasEff('purgeBuffs') || hasEff('deStealth')) return { vfx: 'vfx_status_cleanse', motion: 'cast', ranged: true, elem: el || 'light' };
    if (hasEff('clearCorpse')) return { vfx: 'vfx_corpse_clear', motion: 'cast', ranged: true, elem: el || 'light' };

    // 3b. Boss Exclusive Region Signature VFX (all 100 Bosses across 7 regions!)
    if (actor && actor.side === 'enemy' && actor.tier === 'boss' && !isSup) {
      const regKey = actor.region || (combat && combat.region && combat.region.id) || 'rlyeh_abyss';
      const bSig = BOSS_REGION_VFX[regKey] || BOSS_REGION_VFX.rlyeh_abyss;
      const isAoeB = Boolean(skill && (skill.targetScope === 'all' || skill.targetScope === 'front2' || skill.targetScope === 'back2'));
      const bMotion = (skill && skill.type === 'stress' && !hasDmg) ? 'roar' : 'boss_ult';
      return { vfx: bSig.vfx, motion: bMotion, ranged: isRanged && !isAoeB, elem: el || bSig.elem, bossRegion: regKey, isBossVfx: true };
    }

    // 3c. High-priority enemy archetype & faction signature routing (before generic element fallback)
    if (actor && actor.side === 'enemy' && actor.tier !== 'boss' && !isSup) {
      const archPre = actor.archetype || '';
      if (actor.faction === 'cthulhu' || nm.includes('触手') || nm.includes('深渊')) {
        return { vfx: 'vfx_tentacle', motion: isRanged ? 'ranged' : 'cast', ranged: true, elem: el || 'void' };
      }
      if (archPre === 'ranged_marksman') {
        return { vfx: el === 'poison' ? 'vfx_poison_splash' : 'vfx_arrow', motion: 'ranged', ranged: true, elem: el || 'sunder' };
      }
    }

    // 4. Elemental & Status-Driven Attacks (now accurately reading skill.effects!)
    if (el === 'burn' || el === 'fire' || nm.includes('龙息') || nm.includes('焚典') || nm.includes('火') || nm.includes('炎')) return { vfx: 'vfx_fire', motion: 'cast', ranged: true, elem: 'burn' };
    if (el === 'freeze' || el === 'ice' || nm.includes('冰') || nm.includes('霜') || nm.includes('寒')) return { vfx: 'vfx_ice', motion: 'cast', ranged: true, elem: 'freeze' };
    if (el === 'shock' || el === 'thunder' || nm.includes('雷') || nm.includes('电') || nm.includes('霆')) return { vfx: 'vfx_thunder', motion: 'cast', ranged: true, elem: 'shock' };
    if (el === 'poison' || hasEff('blight') || nm.includes('毒') || nm.includes('疫') || nm.includes('瘴')) {
      return { vfx: (nm.includes('藤') || nm.includes('森') || nm.includes('荆')) ? 'vfx_nature' : 'vfx_poison_splash', motion: 'cast', ranged: true, elem: 'poison' };
    }
    if (el === 'bleed' || hasEff('bleed') || nm.includes('割裂') || nm.includes('血刃') || nm.includes('流血')) return { vfx: 'vfx_bleed_slash', motion: 'rush', ranged: isRanged, elem: 'bleed' };
    if (el === 'sunder' || hasEff('sunder') || nm.includes('破甲') || nm.includes('碎甲') || nm.includes('崩甲')) return { vfx: 'vfx_sunder', motion: 'slam', ranged: isRanged, elem: 'sunder' };
    if (el === 'void' || hasEff('void') || nm.includes('虚空') || nm.includes('裂隙') || nm.includes('坍缩')) return { vfx: 'vfx_void_rift', motion: 'cast', ranged: true, elem: 'void' };
    if (el === 'curse' || hasEff('curse') || aid === 'llama_alpaca' || nm.includes('咒') || nm.includes('诅') || nm.includes('恶语')) return { vfx: 'vfx_curse', motion: 'cast', ranged: true, elem: 'curse' };
    if (el === 'dark' || nm.includes('暗') || nm.includes('影')) return { vfx: 'vfx_dark', motion: 'cast', ranged: true, elem: 'void' };
    if (el === 'water' || nm.includes('潮') || nm.includes('水') || nm.includes('浪')) return { vfx: 'vfx_water', motion: 'cast', ranged: true, elem: 'freeze' };
    if (el === 'wind' || nm.includes('风') || nm.includes('岚')) return { vfx: 'vfx_wind', motion: 'cast', ranged: true, elem: 'shock' };
    if (el === 'light' || nm.includes('光') || nm.includes('圣')) return { vfx: 'vfx_light', motion: 'cast', ranged: true, elem: 'buff' };

    // 5. Tactical Attacks: Pierce / Mark / Push-Pull / Arrow / Shield Bash / Debuff
    if (hasEff('armorPierce') || hasEff('bonusVsMarked') || nm.includes('贯') || nm.includes('刺') || nm.includes('穿')) {
      return { vfx: (aid === 'kimi_moon' || nm.includes('箭') || nm.includes('狙')) ? 'vfx_arrow' : 'vfx_pierce', motion: isRanged ? 'cast' : 'rush', ranged: isRanged, elem: 'sunder' };
    }
    if (aid === 'kimi_moon' || nm.includes('狙') || nm.includes('箭') || nm.includes('射')) return { vfx: 'vfx_arrow', motion: 'cast', ranged: true, elem: 'sunder' };
    if (!hasDmg && hasEff('mark')) return { vfx: 'vfx_status_mark', motion: 'cast', ranged: true, elem: 'bleed' };
    if (!hasDmg && hasEff('debuff')) return { vfx: 'vfx_status_debuff', motion: 'cast', ranged: true, elem: 'curse' };
    if (hasEff('push') || hasEff('pull') || hasEff('shuffle')) return { vfx: 'vfx_push_pull', motion: isRanged ? 'cast' : 'slam', ranged: isRanged, elem: 'sunder' };
    if (nm.includes('盾') || nm.includes('撞') || aid === 'gpt_dragon') return { vfx: 'vfx_shield_bash', motion: 'rush', ranged: false, elem: 'sunder' };

    // 6. Enemy & Boss Full Action + Exclusive Boss VFX Routing
    if (actor && actor.side === 'enemy') {
      const arch = actor.archetype || '';
      const isAoe = Boolean(skill && (skill.targetScope === 'all' || skill.targetScope === 'front2' || skill.targetScope === 'back2'));
      if (actor.tier === 'boss') {
        const regKey = actor.region || (combat && combat.region && combat.region.id) || 'rlyeh_abyss';
        const bSig = BOSS_REGION_VFX[regKey] || BOSS_REGION_VFX.rlyeh_abyss;
        const bMotion = (skill && skill.type === 'stress' && !hasDmg) ? 'roar'
          : ((isAoe || (actor.phase || 1) >= 2 || hasEff('stun') || hasEff('shuffle')) ? 'boss_ult' : (isRanged ? 'cast' : 'boss_ult'));
        return { vfx: bSig.vfx, motion: bMotion, ranged: isRanged && !isAoe, elem: el || bSig.elem, bossRegion: regKey, isBossVfx: true };
      }
      if (hasEff('guard') || (arch === 'vanguard_tank' && !hasDmg)) {
        return { vfx: 'vfx_guard', motion: 'guard', ranged: false, elem: 'buff' };
      }
      if (skill && skill.type === 'stress') {
        return { vfx: 'vfx_curse', motion: 'roar', ranged: true, elem: el || 'curse' };
      }
      if (arch === 'stress_caster' || arch === 'hex_controller' || nm.includes('咒') || nm.includes('恐') || nm.includes('嚎')) {
        return { vfx: el === 'void' ? 'vfx_void_rift' : 'vfx_curse', motion: 'roar', ranged: true, elem: el || 'curse' };
      }
      if (arch === 'priest_buffer' && isSup) {
        return { vfx: 'vfx_status_buff', motion: 'support', ranged: false, elem: 'buff' };
      }
      if (arch === 'skirmisher_bleed' || arch === 'lifesteal_stalker') {
        return { vfx: hasEff('bleed') ? 'vfx_bleed_slash' : 'vfx_claw', motion: 'pounce', ranged: false, elem: el || 'bleed' };
      }
      if (arch === 'ranged_marksman') {
        return { vfx: el === 'poison' ? 'vfx_poison_splash' : 'vfx_arrow', motion: 'ranged', ranged: true, elem: el || 'sunder' };
      }
      if (arch === 'colossus_juggernaut' || arch === 'vanguard_tank' || isAoe) {
        return { vfx: el === 'sunder' ? 'vfx_sunder' : 'vfx_boss_slam', motion: 'slam', ranged: false, elem: el || 'sunder' };
      }
      if (arch === 'venom_blighter') {
        return { vfx: 'vfx_poison_splash', motion: isRanged ? 'ranged' : 'cast', ranged: true, elem: 'poison' };
      }
      if (arch === 'pyro_burner') {
        return { vfx: 'vfx_fire', motion: 'cast', ranged: true, elem: 'burn' };
      }
      if (actor.faction === 'cthulhu' || nm.includes('触手') || nm.includes('深渊')) {
        return { vfx: 'vfx_tentacle', motion: 'cast', ranged: true, elem: 'void' };
      }
      return { vfx: isRanged ? 'vfx_dark' : 'vfx_claw', motion: isRanged ? 'ranged' : 'rush', ranged: isRanged, elem: el || 'bleed' };
    }
    return { vfx: isRanged ? 'vfx_arrow' : 'vfx_slash', motion: isRanged ? 'cast' : 'rush', ranged: isRanged, elem: 'sunder' };
  }

  function spawnVfxBurst(unitUid, vfxName, variant, sideHint) {
    const el = vfxName ? document.querySelector(`[data-unit-uid="${unitUid}"]`) : null, liveRect = el && el.isConnected && el.getBoundingClientRect ? el.getBoundingClientRect() : null, _csVx = el && typeof getComputedStyle === 'function' ? getComputedStyle(el) : null;
    if (!liveRect || liveRect.width < 4 || liveRect.height < 4 || (_csVx && (_csVx.display === 'none' || _csVx.visibility === 'hidden' || parseFloat(_csVx.opacity) < 0.08))) return;
    const snap = getStageRectSnap(), layer = (snap && snap.layer) || document.getElementById('stageCalloutLayer'), vRect = (layer && layer.getBoundingClientRect) ? layer.getBoundingClientRect() : (snap ? snap.vRect : null), uRect = liveRect, useLayer = !!(layer && vRect && uRect && uRect.width > 0);
    const _vfxHost = useLayer ? layer : el, _activeForUnit = _vfxHost.querySelectorAll ? _vfxHost.querySelectorAll(`.vfx-img-burst[data-vfx-uid="${String(unitUid).replace(/"/g, '')}"]`) : [];
    if (_activeForUnit.length >= 2) { if (variant === 'status-burst' || variant === 'crit-overlay') return; try { if (_activeForUnit[0] && _activeForUnit[0].remove) _activeForUnit[0].remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
    const isTargetHero = el.classList.contains('hero-unit'), fromEnemy = sideHint ? (sideHint === 'enemy') : isTargetHero, isStatus = variant === 'status-burst', isCritOv = variant === 'crit-overlay', isBig = variant === true, isSoftRing = isTargetHero && (isStatus || /coral_aria|conch|heal|stress_heal|buff/i.test(String(vfxName)));
    const cls = (isBig ? ' big' : (typeof variant === 'string' && variant ? (' ' + variant) : '')) + (isSoftRing ? ' vfx-soft-ring' : '') + (!isStatus ? (fromEnemy ? ' vfx-from-enemy' : ' vfx-from-hero') : '');
    const img = document.createElement('img'); img.className = 'vfx-img-burst' + cls; img.setAttribute('data-vfx-uid', String(unitUid)); img.src = resolveVfxPath(vfxName);
    if (useLayer) {
      const spEl = el.querySelector('.chibi4k-puppet, .unit-sprite') || el, sRect = (spEl && spEl.getBoundingClientRect && spEl.getBoundingClientRect().height > 0) ? spEl.getBoundingClientRect() : uRect;
      const cx = Math.round(sRect.left - vRect.left + sRect.width * 0.5), unitBasis = Math.min(Math.max(sRect.height * 0.78, 56), 156), scaleMult = isBig ? 0.96 : (isCritOv ? 0.86 : (isStatus ? 0.62 : 0.78));
      const mobCap = vRect.width <= 600 ? Math.min(vRect.width * ((isBig || isCritOv) ? 0.24 : 0.20), (isBig || isCritOv) ? 106 : 90) : vRect.width * 0.22;
      const sz = Math.round(Math.max(44, Math.min(mobCap, vRect.height * 0.34, unitBasis * scaleMult))), tbEl = document.querySelector('#stageViewport .stage-topbar'), tbH = tbEl ? tbEl.getBoundingClientRect().height : 56;
      const cy = Math.round(Math.max(tbH + sz * 0.45, sRect.bottom - vRect.top - sRect.height * (isSoftRing ? 0.28 : 0.44)));
      img.style.left = `${cx}px`; img.style.top = `${cy}px`; img.style.width = `${sz}px`; img.style.height = `${sz}px`;
      if (!isStatus && (isBig || isCritOv || vfxName === 'vfx_reaction')) {
        const ring = document.createElement('div');
        const rSz = Math.round(sz * 0.72);
        ring.className = 'vfx-impact-ring' + (vfxName === 'vfx_reaction' ? ' rx-hit' : (fromEnemy ? ' enemy-hit' : '')); const _hSig = Object.values(HERO_SIGNATURE_VFX).find(x => x.vfx === vfxName); if (_hSig && _hSig.colors) { ring.style.borderColor = _hSig.colors[0]; ring.style.boxShadow = `0 0 18px ${_hSig.colors[0]}`; }
        ring.style.left = `${cx}px`;
        ring.style.top = `${cy}px`;
        ring.style.width = `${rSz}px`;
        ring.style.height = `${rSz}px`;
        layer.appendChild(ring);
        setTimeout(() => ring.remove(), Math.round(450 / Math.max(1, speedMult)));
      }
      if (!isStatus && window.DDVfxPerfGuard && typeof window.DDVfxPerfGuard.spawnComposite3LayerAccents === 'function') {
        const _hSig3 = Object.values(HERO_SIGNATURE_VFX).find(x => x.vfx === vfxName);
        const _col3 = (_hSig3 && _hSig3.colors && _hSig3.colors[0]) || (fromEnemy ? '#f43f5e' : '#facc15');
        window.DDVfxPerfGuard.spawnComposite3LayerAccents(layer, false, cx, cy, sz, _col3, speedMult);
      }
    }
    (useLayer ? layer : el).appendChild(img);
    setTimeout(() => img.remove(), Math.round((isStatus ? 720 : ((isBig || isCritOv) ? 1020 : 760)) / Math.max(1, speedMult)));
  }

  function spawnStatusVfxQueue(unitUid, vfxNames, baseDelay) {
    const uniq = [...new Set((vfxNames || []).filter(Boolean))].slice(0, 2);
    uniq.forEach((vn, idx) => {
      const wait = Math.round(((baseDelay || 0) + idx * 125) / speedMult);
      if (wait <= 0) spawnVfxBurst(unitUid, vn, 'status-burst');
      else scheduleSafe(() => spawnVfxBurst(unitUid, vn, 'status-burst'), wait);
    });
  }

  function spawnCastTag(unitUid, text, isEnemy) {
    try { const _nb = document.getElementById('narrationBanner'); if (_nb && _nb.classList.contains('show')) _nb.classList.remove('show'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    const snap = getStageRectSnap(), uEntry = snap && snap.units[unitUid];
    const el = (uEntry && uEntry.el) || document.querySelector(`[data-unit-uid="${unitUid}"]`);
    if (!el) return;
    const layer = snap ? snap.layer : document.getElementById('stageCalloutLayer');
    const vRect = snap ? snap.vRect : null, uRect = uEntry ? uEntry.rect : null;
    const useLayer = !!(layer && vRect && uRect && uRect.width > 0);
    const div = document.createElement('div');
    div.className = 'cast-skill-tag' + (isEnemy ? ' enemy' : '');
    div.textContent = text;
    try { window.__DD_LAST_CAST_LABEL__ = { text: String(text || ''), isEnemy: !!isEnemy, ts: Date.now() }; } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    if (useLayer) {
      const cx = Math.min(Math.max(64, Math.round(uRect.left - vRect.left + uRect.width * 0.5)), Math.max(64, Math.round(vRect.width - 64)));
      div.style.left = `${cx}px`;
      div.style.top = `${Math.max(8, Math.round(uRect.top - vRect.top - 28))}px`;
    }
    (useLayer ? layer : el).appendChild(div);
    setTimeout(() => div.remove(), Math.round(950 / Math.max(1, speedMult)));
  }

  const _vfxProjectiles = [];
  const _vfxSlashRibbons = [];
  const _vfxLightningBolts = [];
  let _impactFrameLinesUntil = 0;

  function _getVfxParticleScale() {
    try {
      if (window.DDVfxPerfGuard && typeof window.DDVfxPerfGuard.resolveVfxQualityTier === 'function') {
        const qt = window.DDVfxPerfGuard.resolveVfxQualityTier();
        if (qt && Number.isFinite(Number(qt.particleScale))) return Math.max(0.35, Math.min(1.2, Number(qt.particleScale)));
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return 1.0;
  }

  function spawnProjectileVfx(fromUid, toUid, vfxName, elem) {
    const vp = document.getElementById('stageViewport');
    const aEl = document.querySelector(`[data-unit-uid="${fromUid}"]`);
    const tEl = document.querySelector(`[data-unit-uid="${toUid}"]`);
    if (!vp || !aEl || !tEl) return;
    const vRect = vp.getBoundingClientRect();
    const aRect = aEl.getBoundingClientRect();
    const tRect = tEl.getBoundingClientRect();
    const sx = aRect.left - vRect.left + aRect.width * 0.5;
    const sy = aRect.top - vRect.top + aRect.height * 0.42;
    const ex = tRect.left - vRect.left + tRect.width * 0.5;
    const ey = tRect.top - vRect.top + tRect.height * 0.42;
    const arcLift = Math.max(26, Math.min(82, Math.abs(ex - sx) * 0.22));
    const cx = (sx + ex) * 0.5;
    const cy = Math.min(sy, ey) - arcLift;
    const cols = (elem && ELEM_COLORS[elem]) || ELEM_COLORS.fire || ['#fde047', '#fb923c'];
    const durMs = Math.max(95, Math.round(190 / Math.max(1, speedMult)));
    _vfxProjectiles.push({
      sx, sy, cx, cy, ex, ey,
      t: 0,
      durMs,
      color: cols[0],
      core: cols[1] || '#ffffff',
      trail: [],
      radius: Math.max(5, Math.min(11, vRect.width * 0.011)),
    });
    window._vfxNeedsClear = true;
    if (typeof window.__DD_WAKE_STAGE_RAF__ === 'function') window.__DD_WAKE_STAGE_RAF__();
  }

  function spawnSlashRibbon(targetUid, elem, goingLeft) {
    const vp = document.getElementById('stageViewport');
    const tEl = document.querySelector(`[data-unit-uid="${targetUid}"]`);
    if (!vp || !tEl) return;
    const vr = vp.getBoundingClientRect();
    const tr = tEl.getBoundingClientRect();
    const cols = (elem && ELEM_COLORS[elem]) || ['#fff3b0', '#f97316'];
    _vfxSlashRibbons.push({
      x: tr.left - vr.left + tr.width * 0.5,
      y: tr.top - vr.top + tr.height * 0.45,
      r: Math.max(28, Math.min(64, tr.height * 0.62)),
      startAng: goingLeft ? 0.55 : -2.55,
      endAng: goingLeft ? 2.65 : -0.45,
      life: 1.0,
      decay: 0.17,
      color: cols[0],
      core: cols[1] || '#ffffff',
    });
    window._vfxNeedsClear = true;
    if (typeof window.__DD_WAKE_STAGE_RAF__ === 'function') window.__DD_WAKE_STAGE_RAF__();
  }

  function _buildMidpointBolt(x1, y1, x2, y2, depth, disp) {
    if (depth <= 0) return [[x1, y1], [x2, y2]];
    const mx = (x1 + x2) * 0.5 + (Math.random() - 0.5) * disp;
    const my = (y1 + y2) * 0.5 + (Math.random() - 0.5) * disp;
    const left = _buildMidpointBolt(x1, y1, mx, my, depth - 1, disp * 0.55);
    const right = _buildMidpointBolt(mx, my, x2, y2, depth - 1, disp * 0.55);
    return left.slice(0, -1).concat(right);
  }

  function spawnForkedLightning(fromUid, toUid, color) {
    const vp = document.getElementById('stageViewport');
    const aEl = document.querySelector(`[data-unit-uid="${fromUid}"]`);
    const tEl = document.querySelector(`[data-unit-uid="${toUid}"]`);
    if (!vp || !tEl) return;
    const vr = vp.getBoundingClientRect();
    const tr = tEl.getBoundingClientRect();
    const ex = tr.left - vr.left + tr.width * 0.5;
    const ey = tr.top - vr.top + tr.height * 0.42;
    const sx = aEl ? (aEl.getBoundingClientRect().left - vr.left + aEl.getBoundingClientRect().width * 0.5) : ex;
    const sy = aEl ? (aEl.getBoundingClientRect().top - vr.top + aEl.getBoundingClientRect().height * 0.35) : Math.max(8, ey - 130);
    const branches = [];
    for (let m = 0; m < 2; m++) {
      const mainPts = _buildMidpointBolt(sx, sy, ex, ey, 4, 34);
      branches.push({ pts: mainPts, width: m === 0 ? 3.0 : 1.8 });
    }
    const basePts = branches[0].pts;
    for (let b = 0; b < 3; b++) {
      const idx = Math.max(2, Math.min(basePts.length - 3, Math.floor((basePts.length * (b + 1)) / 4)));
      const bp = basePts[idx];
      const fx = bp[0] + (Math.random() - 0.5) * 68;
      const fy = bp[1] + 24 + Math.random() * 44;
      branches.push({ pts: _buildMidpointBolt(bp[0], bp[1], fx, fy, 2, 16), width: 1.25 });
    }
    _vfxLightningBolts.push({ branches, color: color || '#38bdf8', life: 1.0, decay: 0.20 });
    window._vfxNeedsClear = true;
    if (typeof window.__DD_WAKE_STAGE_RAF__ === 'function') window.__DD_WAKE_STAGE_RAF__();
  }

  function spawnSpeedAfterimage(actorEl, goingLeft) {
    if (!actorEl || !actorEl.parentElement) return;
    const qScale = _getVfxParticleScale();
    const ghostCount = qScale < 0.65 ? 1 : 2;
    const existing = document.querySelectorAll('.dd-speed-ghost');
    if (existing.length >= 6) return;
    const sprite = actorEl.querySelector('.unit-sprite-wrap');
    if (!sprite) return;
    const vp = document.getElementById('stageViewport');
    if (!vp) return;
    const vr = vp.getBoundingClientRect();
    const sr = sprite.getBoundingClientRect();
    if (sr.width < 8 || sr.height < 8) return;
    for (let g = 0; g < ghostCount; g++) {
      if (document.querySelectorAll('.dd-speed-ghost').length >= 6) break;
      const clone = sprite.cloneNode(true);
      clone.className = 'dd-speed-ghost';
      clone.style.width = sr.width + 'px';
      clone.style.height = sr.height + 'px';
      clone.style.transform = `translate3d(${Math.round(sr.left - vr.left)}px, ${Math.round(sr.top - vr.top)}px, 0)`;
      vp.appendChild(clone);
      const dx = (goingLeft ? 1 : -1) * (18 + g * 16);
      requestAnimationFrame(() => {
        clone.style.transform = `translate3d(${Math.round(sr.left - vr.left + dx)}px, ${Math.round(sr.top - vr.top)}px, 0) scale(0.95)`;
        clone.style.opacity = '0';
      });
      setTimeout(() => { try { clone.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, 210);
    }
  }

  window.__DD_TRIGGER_IMPACT_FRAME__ = function () {
    _impactFrameLinesUntil = performance.now() + 60;
    window._vfxNeedsClear = true;
    if (typeof window.__DD_WAKE_STAGE_RAF__ === 'function') window.__DD_WAKE_STAGE_RAF__();
  };

  function executeSingleStepAnimated(manualDecision, doneCb) {
    if (!combat || combat.status !== 'ongoing' || animBusy) { if (doneCb) doneCb(); return; }
    animBusy = true; window.__ddAnimBusy = true; const _stepSeq = (window._ddStepSeq = (window._ddStepSeq || 0) + 1); if (window._ddWalkRaf) { cancelAnimationFrame(window._ddWalkRaf); window._ddWalkRaf = 0; }
    if (window._animWatchdog) { clearTimeout(window._animWatchdog); window._animWatchdog = null; }
    window._animWatchdog = scheduleSafe(() => {
      if (!animBusy) return;
      console.warn('[DDCombat Watchdog] Force-clearing stuck animBusy lock');
      animBusy = false; window.__ddAnimBusy = false;
      const _sp = document.getElementById('actionSpotlight');
      const _cm = document.getElementById('stageCamera');
      const _fl = document.getElementById('stageFloor');
      if (_sp) _sp.classList.remove('on', 'crit-vignette', 'stress-vignette');
      if (_cm) _cm.classList.remove('action-focus', 'clash-from-hero', 'clash-from-enemy', 'clash-heavy');
      if (_fl) _fl.classList.remove('dd-clash-active'); if (window.DDRigEngine && DDRigEngine.clearClashSpotlight) DDRigEngine.clearClashSpotlight(true);
      renderDungeonAll();
      if (combat && combat.status === 'ongoing') runUntilHeroTurnAnimated();
    }, Math.max(950, Math.round(2400 / Math.max(1, speedMult))));
    [...combat.heroes, ...combat.enemies].forEach(u => {
      if (!u) return;
      u._fxHotTickHeal = 0;
      u._fxShieldAbsorb = 0;
      u._fxShieldShattered = false;
      u._trinketProcVfx = false;
    });
    const beforeSnap = snapshotUnits(combat);
    const prevLogLen = combat.log.length;
    const prevRx = combat.stats.reactionsTriggered;
    let res;
    try {
      res = DDCombat.stepNextTurn(combat, manualDecision);
    } catch (err) {
      console.error('[DDCombat stepNextTurn error]', err);
      animBusy = false; window.__ddAnimBusy = false; if (window.DDRigEngine && DDRigEngine.clearClashSpotlight) DDRigEngine.clearClashSpotlight(true);
      if (window._animWatchdog) { clearTimeout(window._animWatchdog); window._animWatchdog = null; }
      renderDungeonAll();
      if (doneCb) doneCb();
      return;
    }
    persist();
    const newLogs = combat.log.slice(prevLogLen);
    newLogs.forEach(l => addExpLog(`[R${l.round}] ${l.msg}`));

    const actor = res && res.actor;
    const usedSkill = res && res.decision && res.decision.skill;
    const vfxSpec = pickSkillVfx(actor, usedSkill);
    const hits = [], heals = [], hotTicks = [], hotApplies = [], shieldGains = [], shieldAbsorbs = [], shieldShatters = [], trinketProcs = [], stresses = [], stressHeals = [], statusQueueMap = {};
    const killedUnits = [], clearedCorpses = [], movedUnits = [];
    const pushStVfx = (uid, vn) => {
      if (!statusQueueMap[uid]) statusQueueMap[uid] = [];
      statusQueueMap[uid].push(vn);
    };

    [...combat.heroes, ...combat.enemies].forEach(u => {
      const b = beforeSnap[u.uid]; if (!b) return;
      const _hotTickAmt = u._fxHotTickHeal || 0;
      if (u.hp < b.hp) hits.push({ u, val: b.hp - u.hp });
      else if (u.hp > b.hp) {
        const _hpGain = u.hp - b.hp;
        if (_hotTickAmt > 0 && _hpGain <= _hotTickAmt + 1 && (!usedSkill || res.skipped || (usedSkill.type !== 'heal' && !(usedSkill.effects || []).some(e => e.type === 'heal')))) {
          hotTicks.push({ u, val: _hpGain });
        } else {
          heals.push({ u, val: _hpGain });
        }
      } else if (_hotTickAmt > 0) {
        hotTicks.push({ u, val: _hotTickAmt });
      }
      const _curShield = (u.tempShield || 0) + (u.shield || 0);
      const _prevShield = b.tempShield || 0;
      if (_curShield > _prevShield) shieldGains.push({ u, val: _curShield - _prevShield });
      if ((u._fxShieldAbsorb || 0) > 0) {
        if (u._fxShieldShattered || _curShield <= 0) shieldShatters.push({ u, val: u._fxShieldAbsorb });
        else shieldAbsorbs.push({ u, val: u._fxShieldAbsorb });
      } else if (_prevShield > 0 && _curShield < _prevShield) {
        if (_curShield <= 0) shieldShatters.push({ u, val: _prevShield });
        else shieldAbsorbs.push({ u, val: _prevShield - _curShield });
      }
      const _curHotCnt = Array.isArray(u.hots) ? u.hots.reduce((acc, h) => acc + (h && h.dur > 0 ? (h.stacks || 1) : 0), 0) : 0;
      if (_curHotCnt > (b.hotCount || 0)) hotApplies.push(u);
      if (u._trinketProcVfx) trinketProcs.push(u);
      if ((u.stress || 0) > b.stress) stresses.push({ u, val: (u.stress || 0) - b.stress });
      else if ((u.stress || 0) < b.stress) stressHeals.push({ u, val: b.stress - (u.stress || 0) });

      if (!b.dead && !b.isCorpse && (u.dead || u.isCorpse)) killedUnits.push(u);
      if (b.isCorpse && u.dead) clearedCorpses.push(u);
      if (!u.dead && !b.dead && u.rank !== b.rank) movedUnits.push(u);
      if (u.side === 'enemy' && u.tier === 'boss' && (u.phase || 1) > (b.phase || 1)) {
        /* big burst handled at boss phase2 block */
        u._justEnteredPhase2 = true;
      }

      // Diff all combat statuses for dedicated status burst VFX
      if (u.deathsDoor && !b.deathsDoor) { pushStVfx(u.uid, 'vfx_status_deaths_door'); const _ddEl = document.querySelector(`[data-unit-uid="${u.uid}"]`); if (window.DDEvents) DDEvents.emit('combat:deaths_door', { el: _ddEl, u }); }
      if (u.resolveState && u.resolveState.type !== b.resolveType) {
        pushStVfx(u.uid, u.resolveState.type === 'virtue' ? 'vfx_virtue' : 'vfx_affliction'); const _rsEl = document.querySelector(`[data-unit-uid="${u.uid}"]`); if (window.DDEvents) DDEvents.emit('combat:resolve', { el: _rsEl, isVirtue: u.resolveState.type === 'virtue', u });
      }
      if (u.stunned && !b.stunned) pushStVfx(u.uid, 'vfx_stun');
      if ((u.charmed || 0) > b.charmed) pushStVfx(u.uid, 'vfx_charm');
      if ((u.marked || 0) > b.marked) pushStVfx(u.uid, 'vfx_status_mark');
      if ((u.stealth || 0) > b.stealth) pushStVfx(u.uid, 'vfx_status_stealth');
      if (u.riposte && u.riposte.dur > 0 && !b.riposte) pushStVfx(u.uid, 'vfx_status_riposte');
      if ((u.guardedByUid || u.guardingUid) && !b.guarded) pushStVfx(u.uid, 'vfx_guard');

      const curDots = { burn: 0, bleed: 0, blight: 0 };
      (u.dots || []).forEach(d => { if (curDots[d.type] !== undefined) curDots[d.type] += 1; });
      const curElems = u.elements || {};
      if (curDots.burn > b.dots.burn || (curElems.burn || 0) > (b.elems.burn || 0)) pushStVfx(u.uid, 'vfx_status_burn');
      if (curDots.bleed > b.dots.bleed || (curElems.bleed || 0) > (b.elems.bleed || 0)) pushStVfx(u.uid, 'vfx_status_bleed');
      if (curDots.blight > b.dots.blight || (curElems.poison || 0) > (b.elems.poison || 0)) pushStVfx(u.uid, 'vfx_status_blight');
      if ((curElems.freeze || 0) > (b.elems.freeze || 0)) pushStVfx(u.uid, 'vfx_status_freeze');
      if ((curElems.shock || 0) > (b.elems.shock || 0)) pushStVfx(u.uid, 'vfx_status_shock');
      if ((curElems.sunder || 0) > (b.elems.sunder || 0)) pushStVfx(u.uid, 'vfx_status_sunder');
      if ((curElems.void || 0) > (b.elems.void || 0)) pushStVfx(u.uid, 'vfx_void_rift');
      if ((curElems.curse || 0) > (b.elems.curse || 0)) pushStVfx(u.uid, 'vfx_curse');

      const curPos = (u.mods || []).filter(m => m.val > 0).length;
      const curNeg = (u.mods || []).filter(m => m.val < 0).length;
      if (curPos > b.posMods) pushStVfx(u.uid, 'vfx_status_buff');
      if (curNeg > b.negMods) pushStVfx(u.uid, 'vfx_status_debuff');

      // Cleanse / Purge / De-stealth detection
      const prevDotTotal = b.dots.burn + b.dots.bleed + b.dots.blight;
      const curDotTotal = curDots.burn + curDots.bleed + curDots.blight;
      if ((prevDotTotal > curDotTotal && usedSkill && Array.isArray(usedSkill.effects) && usedSkill.effects.some(e => e.type === 'cureDots'))
          || (b.stealth > 0 && (u.stealth || 0) === 0 && usedSkill && Array.isArray(usedSkill.effects) && usedSkill.effects.some(e => e.type === 'deStealth'))
          || (b.posMods > curPos && usedSkill && Array.isArray(usedSkill.effects) && usedSkill.effects.some(e => e.type === 'purgeBuffs'))) {
        pushStVfx(u.uid, 'vfx_status_cleanse');
      }
    });

    const ALL_ACT_ANIM_CLASSES = [
      'clash-attacker', 'clash-target',
      'act-rush-hero', 'act-rush-enemy', 'act-flurry-hero', 'act-execute-hero',
      'act-throw-hero', 'act-retreat-hero', 'act-detonate-hero',
      'act-cast-hero', 'act-cast-enemy', 'act-slam-hero', 'act-slam-enemy',
      'act-ranged-hero', 'act-ranged-enemy', 'act-guard-hero', 'act-guard-enemy',
      'act-pounce-enemy', 'act-roar-enemy', 'act-boss-ult-enemy', 'act-boss-phase2',
      'act-move-fwd', 'act-move-back', 'act-move-fwd-enemy', 'act-move-back-enemy',
      'act-support', 'act-melee', 'act-ranged', 'act-cast', 'act-leap',
      'act-heavy', 'act-heal', 'act-dodge', 'act-hurt-hero', 'act-death-hero',
      'hit-recoil', 'hit-recoil-crit', 'lunge-hero', 'lunge-enemy'
    ];
    const _lMsg = (l) => (typeof l === 'string' ? l : (l && l.msg) || '');
    const resHits = Array.isArray(res && res.hits) ? res.hits : [];
    const resHitMap = (res && res.hitMap && typeof res.hitMap === 'object') ? res.hitMap : {};
    const getTargetOutcome = (uid) => (uid && resHitMap[uid]) ? resHitMap[uid] : null;
    const _hasStructuredOffensive = resHits.some(h => h && !h.support);
    const _isSkillSupportOnly = Boolean(
      usedSkill && (usedSkill.type === 'buff' || usedSkill.type === 'heal'
        || usedSkill.targetScope === 'self' || usedSkill.targetScope === 'ally' || usedSkill.targetScope === 'all_allies')
    );
    const isPureSupportOrSelf = (hits.length === 0 && !_hasStructuredOffensive) || (_isSkillSupportOnly && hits.length === 0);
    const _hasEnemyHit = hits.length > 0 || resHits.some(h => h && !h.support && h.hit === true);
    const isCrit = isPureSupportOrSelf ? false
      : (resHits.length > 0
        ? resHits.some(h => h && !h.support && h.hit === true && h.crit === true)
        : (_hasEnemyHit && newLogs.some(l => /(?:【暴击】|\[CRIT\]|💥\s*暴击|💥\s*CRIT)/.test(_lMsg(l)))));
    const isDodge = isPureSupportOrSelf ? false
      : (resHits.length > 0
        ? resHits.some(h => h && !h.support && h.dodge === true)
        : (Boolean(usedSkill && (usedSkill.dmgMax || 0) > 0) && newLogs.some(l => /(?:闪避了|被\s*\S+\s*闪避！|dodged|evaded)/i.test(_lMsg(l)))));
    const isBondAssist = _hasEnemyHit && newLogs.some(l => _lMsg(l).includes('羁绊协战') || /Bond Assist/i.test(_lMsg(l)));
    const isRiposteHit = isPureSupportOrSelf ? false
      : (resHits.length > 0
        ? resHits.some(h => h && h.riposte === true && h.hit === true)
        : (_hasEnemyHit && newLogs.some(l => /(?:【反击】|\[Riposte\]|\[Guard Riposte\]|\[援护协反\])/.test(_lMsg(l)))));
    const isHeartAttack = newLogs.some(l => _lMsg(l).includes('心脏骤停') || /Heart Attack/i.test(_lMsg(l)));
    const triggeredRx = combat.stats.reactionsTriggered > prevRx;
    const cam = document.getElementById('stageCamera');
    const spot = document.getElementById('actionSpotlight');
    const floorEl = document.getElementById('stageFloor');
    const isHeavyMoment = isCrit || triggeredRx || vfxSpec.motion === 'slam' || isHeartAttack || (actor && actor.tier === 'boss');
    const clashSideCls = (actor && actor.side === 'enemy') ? 'clash-from-enemy' : 'clash-from-hero';
    const clashTargetUids = new Set([
      ...hits.map(x => x.u.uid),
      ...heals.map(x => x.u.uid),
      ...stresses.map(x => x.u.uid),
      ...stressHeals.map(x => x.u.uid),
      ...Object.keys(statusQueueMap),
      ...(res && res.decision && res.decision.targetUid ? [res.decision.targetUid] : []),
    ]);
    let appliedActCls = '';

    const applyClashFocusClasses = (replayActorAnim) => {
      if (!actor || res.skipped) return;
      if (floorEl) floorEl.classList.add('dd-clash-active');
      const aEl = document.querySelector(`[data-unit-uid="${actor.uid}"]`);
      if (aEl) {
        aEl.classList.add('clash-attacker');
        if (appliedActCls && replayActorAnim) {
          aEl.classList.remove(...ALL_ACT_ANIM_CLASSES);
          void aEl.offsetWidth;
          aEl.classList.add(appliedActCls); if (appliedActCls === 'act-support' && window.DDEvents) DDEvents.emit('combat:support', { el: aEl, isBuff: Boolean(vfxSpec && vfxSpec.motion !== 'heal') });
          if (appliedActCls !== 'act-support' && window.DDHeroMotionVfxOverhaul) {
            if (actor.side === 'hero' && typeof window.DDHeroMotionVfxOverhaul.triggerHeroAttackMotion === 'function') {
              window.DDHeroMotionVfxOverhaul.triggerHeroAttackMotion(aEl, actor.id);
            } else if (actor.side === 'enemy' && typeof window.DDHeroMotionVfxOverhaul.triggerEnemyAttackMotion === 'function') {
              window.DDHeroMotionVfxOverhaul.triggerEnemyAttackMotion(aEl, Boolean(actor.isBoss || actor.tier === 'boss'), Boolean(vfxSpec && (vfxSpec.motion === 'slam' || vfxSpec.motion === 'boss_ult')));
            }
          }
        }
      }
      let _firstTgtEl = null; clashTargetUids.forEach(uid => { const tEl = document.querySelector(`[data-unit-uid="${uid}"]`); if (tEl) { tEl.classList.add('clash-target'); if (!_firstTgtEl) _firstTgtEl = tEl; } }); if (window.DDEvents) DDEvents.emit('combat:clash:start', { attackerEl: aEl, targetEl: _firstTgtEl });
    };

    const isMoveAct = Boolean(res && res.decision && res.decision.action === 'move');
    if (res && (res.fleeFailed || res.fled)) {
      if (actor) spawnCastTag(actor.uid, res.fled ? (isEn() ? 'Escaped!' : '逃跑成功！') : (isEn() ? 'Flee Failed!' : '逃跑失败！'), false);
      showBanner(res.fled ? (isEn() ? '🏃 Escaped from battle!' : '🏃 成功脱离战斗！') : (isEn() ? `🚫 Flee failed! Turn consumed (R${combat.round}).` : `🚫 逃跑失败！已消耗本回合（R${combat.round}）`), !res.fled);
    } else if (actor && !res.skipped && isMoveAct) {
      const delta = res.decision.delta || -1;
      const isFwd = (actor.side === 'hero' ? delta < 0 : delta < 0);
      appliedActCls = actor.side === 'enemy'
        ? (isFwd ? 'act-move-fwd-enemy' : 'act-move-back-enemy')
        : (isFwd ? 'act-move-fwd' : 'act-move-back');
      const aEl = document.querySelector(`[data-unit-uid="${actor.uid}"]`);
      if (aEl) {
        aEl.classList.remove('act-move-fwd', 'act-move-back', 'act-move-fwd-enemy', 'act-move-back-enemy');
        void aEl.offsetWidth;
        aEl.classList.add(appliedActCls);
      }
      spawnCastTag(actor.uid, delta < 0 ? (isEn() ? 'Advance' : '前进换位') : (isEn() ? 'Retreat' : '后撤换位'), actor.side === 'enemy');
    } else if (actor && !res.skipped) {
      const sideKey = actor.side === 'hero' ? 'hero' : 'enemy';
      appliedActCls = (vfxSpec.motion === 'support' || vfxSpec.motion === 'heal') ? 'act-support'
        : (vfxSpec.motion === 'boss_ult' ? 'act-boss-ult-enemy'
        : (vfxSpec.motion === 'flurry' && sideKey === 'hero' ? 'act-flurry-hero'
        : (vfxSpec.motion === 'execute' && sideKey === 'hero' ? 'act-execute-hero'
        : (vfxSpec.motion === 'throw' && sideKey === 'hero' ? 'act-throw-hero'
        : (vfxSpec.motion === 'retreat' && sideKey === 'hero' ? 'act-retreat-hero'
        : (vfxSpec.motion === 'detonate' && sideKey === 'hero' ? 'act-detonate-hero'
        : (vfxSpec.motion === 'pounce' ? (sideKey === 'enemy' ? 'act-pounce-enemy' : 'act-rush-hero')
        : (vfxSpec.motion === 'roar' ? (sideKey === 'enemy' ? 'act-roar-enemy' : 'act-cast-hero')
        : (vfxSpec.motion === 'guard' ? (sideKey === 'hero' ? 'act-guard-hero' : 'act-guard-enemy')
        : (vfxSpec.motion === 'ranged' ? `act-ranged-${sideKey}`
        : (vfxSpec.motion === 'slam' ? `act-slam-${sideKey}`
        : (vfxSpec.motion === 'cast' ? `act-cast-${sideKey}` : `act-rush-${sideKey}`))))))))))));
      spot.classList.add('on');
      if (isCrit || isHeartAttack) spot.classList.add('crit-vignette');
      else if (stresses.length > 0 && hits.length === 0) spot.classList.add('stress-vignette');
      cam.classList.add('action-focus', clashSideCls);
      if (isHeavyMoment) cam.classList.add('clash-heavy');
      applyClashFocusClasses(true);
      if (usedSkill) {
        spawnCastTag(actor.uid, isEn() ? (usedSkill.en_name || usedSkill.en || usedSkill.nameEn || usedSkill.name) : usedSkill.name, actor.side === 'enemy');
      }
      if (vfxSpec.motion === 'rush' || vfxSpec.motion === 'flurry' || vfxSpec.motion === 'execute') {
        const _atkGhostEl = document.querySelector(`[data-unit-uid="${actor.uid}"]`);
        if (_atkGhostEl) spawnSpeedAfterimage(_atkGhostEl, actor.side === 'enemy');
      }
      if (vfxSpec.ranged && hits.length > 0) {
        hits.forEach(({ u }) => {
          spawnProjectileVfx(actor.uid, u.uid, vfxSpec.vfx, vfxSpec.elem);
          if (vfxSpec.elem === 'shock' || vfxSpec.elem === 'lightning') spawnForkedLightning(actor.uid, u.uid, '#38bdf8');
        });
      } else if (hits.length > 0 && (vfxSpec.motion === 'rush' || vfxSpec.motion === 'slam' || vfxSpec.motion === 'flurry' || vfxSpec.motion === 'execute')) {
        hits.forEach(({ u }) => {
          spawnSlashRibbon(u.uid, vfxSpec.elem, actor.side === 'enemy');
          if (vfxSpec.elem === 'shock' || vfxSpec.elem === 'lightning') spawnForkedLightning(actor.uid, u.uid, '#38bdf8');
        });
      } else if (vfxSpec.vfx === 'vfx_boss_skill_domain' && actor.side === 'enemy') {
        spawnVfxBurst(actor.uid, vfxSpec.vfx, true);
        if (vfxSpec.bossRegion) spawnCanvasElementVfx(actor.uid, vfxSpec.elem || 'buff', true, false, null, vfxSpec.bossRegion);
      } else if ((vfxSpec.motion === 'support' || vfxSpec.motion === 'guard') && hits.length === 0) {
        spawnVfxBurst(actor.uid, vfxSpec.vfx, 'status-burst');
        if (vfxSpec.heroId || vfxSpec.bossRegion) spawnCanvasElementVfx(actor.uid, vfxSpec.elem || 'buff', false, false, vfxSpec.heroId || null, vfxSpec.bossRegion || null);
      }
    }

    scheduleSafe(() => { try {
      if (!combat || window._ddStepSeq !== _stepSeq) return;
      const _hasNoCorpseKill = killedUnits.some(u => u && u.dead && !u.isCorpse);
      if (!_hasNoCorpseKill) {
        renderStageUnitsOnly();
        applyClashFocusClasses(false);
      } else {
        killedUnits.forEach(u => {
          const del = document.querySelector(`[data-unit-uid="${u.uid}"]`);
          if (del) {
            if (u.side === 'hero') del.classList.add('act-death-hero');
            else { del.style.transition = 'opacity 0.24s ease, transform 0.24s ease'; del.style.opacity = '0.25'; del.style.transform = 'scale(0.86)'; }
          }
        });
        scheduleSafe(() => { if (!animBusy || !combat || window._ddStepSeq !== _stepSeq) return; if (combat.status !== 'ongoing') { const _ef = document.getElementById('enemyFormation'), _bw = document.getElementById('bossHpBarWrap'); if (_ef) _ef.innerHTML = ''; if (_bw) _bw.classList.add('hidden'); return; } renderStageUnitsOnly(); applyClashFocusClasses(false); }, Math.round(440 / speedMult));
      }
      if (isHeavyMoment) {
        cam.classList.remove('shake');
        void cam.offsetWidth;
        cam.classList.add('shake');
        scheduleSafe(() => { cam.classList.remove('shake'); cam.style.transform = ''; }, Math.round(350 / speedMult));
      }
      if (isHeartAttack) showBanner(isEn() ? '💔 HEART ATTACK!' : '💔 心脏骤停！精神彻底崩溃！', true);
      else if (triggeredRx) showBanner(isEn() ? 'Elemental Resonance!' : '元素共鸣反应爆发！');
      else if (isCrit && actor && actor.side === 'hero') showBanner(isEn() ? '💥 CRITICAL HIT!' : '💥 致命一击！');
      else if (actor && actor.side === 'enemy' && actor.tier === 'boss' && usedSkill) {
        showBanner(isEn() ? `${actor.en_name || actor.zh_name} · ${usedSkill.en_name || usedSkill.nameEn || usedSkill.name}!` : `${actor.zh_name} · ${usedSkill.name}！`, true);
      }

      if (triggeredRx || isCrit || isHeartAttack || (stresses.length > 0 && hits.length === 0)) {
        const stageEl = document.getElementById('stageViewport');
        const flashEl = document.getElementById('combatFlashOverlay');
        if (stageEl && isCrit) { stageEl.classList.add('crit-zoom'); scheduleSafe(() => stageEl.classList.remove('crit-zoom'), Math.round(240 / speedMult)); }
        if (flashEl) {
          flashEl.className = triggeredRx ? 'flash-rx' : ((isCrit || isHeartAttack) ? 'flash-crit' : 'flash-stress');
          scheduleSafe(() => { flashEl.className = ''; }, Math.round(230 / speedMult));
        }
      }

      hits.forEach(({ u, val }) => {
        const el = document.querySelector(`[data-unit-uid="${u.uid}"]`), _hRect = el && el.isConnected && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (!_hRect || _hRect.width < 4 || _hRect.height < 4) return;
        const _tOut = getTargetOutcome(u.uid);
        const targetIsCrit = _tOut ? Boolean(_tOut.hit && !_tOut.support && _tOut.crit) : Boolean(isCrit && hits.length === 1);
        const targetIsRiposte = _tOut ? Boolean(_tOut.riposte && _tOut.hit) : Boolean(isRiposteHit && actor && u.uid === actor.uid);
        const recCls = targetIsCrit ? 'hit-recoil-crit' : 'hit-recoil';
        if (el && !u.dead && !u.isCorpse) {
          el.classList.remove('hit-recoil', 'hit-recoil-crit', 'act-hurt-hero');
          void el.offsetWidth;
          el.classList.add(recCls); if (window.DDEvents) { const _blk = Boolean((u.shield && u.shield > 0) || u.guardBy || u.guardedBy || (u.buffs && u.buffs.some(b => b && (b.type === 'prot' || b.type === 'guard' || b.type === 'shield')))); DDEvents.emit('combat:hit', { el, isCrit: targetIsCrit, isHeavy: !!(vfxSpec.motion === 'slam' || vfxSpec.isBossVfx), u, unit: u, blocked: _blk }); if (_blk && !targetIsCrit) DDEvents.emit('combat:block', { el, u, unit: u }); }
          if (u.side === 'hero') {
            el.classList.add('act-hurt-hero');
            scheduleSafe(() => el.classList.remove('act-hurt-hero'), Math.round(500 / speedMult));
          }
        }
        const isDotOnly = (!usedSkill || res.skipped) && actor && u.uid === actor.uid;
        if (isDotOnly) {
          const dotVfx = (u.dots && u.dots.some(d => d.type === 'burn')) ? 'vfx_status_burn'
            : ((u.dots && u.dots.some(d => d.type === 'bleed')) ? 'vfx_status_bleed' : 'vfx_status_blight');
          spawnVfxBurst(u.uid, dotVfx, 'status-burst');
        } else {
          const hitVfx = targetIsRiposte ? 'vfx_riposte_slash' : vfxSpec.vfx;
          spawnVfxBurst(u.uid, hitVfx, targetIsCrit || vfxSpec.motion === 'slam' || vfxSpec.isBossVfx);
          if (targetIsCrit) scheduleSafe(() => spawnVfxBurst(u.uid, 'vfx_crit_burst', 'crit-overlay'), Math.round(50 / speedMult));
          if (isBondAssist && actor && u.side !== actor.side) scheduleSafe(() => spawnVfxBurst(u.uid, 'vfx_bond_assist', 'status-burst'), Math.round(70 / speedMult));
        }
        spawnCanvasElementVfx(u.uid, vfxSpec.elem || (usedSkill && usedSkill.element), targetIsCrit || !!vfxSpec.isBossVfx, triggeredRx, vfxSpec.heroId || (actor && actor.side === 'hero' ? actor.id : null), vfxSpec.bossRegion || null);
        if (triggeredRx) spawnVfxBurst(u.uid, (window.DDVfxPerfGuard && DDVfxPerfGuard.resolveDetonateVfx) ? DDVfxPerfGuard.resolveDetonateVfx(vfxSpec.elem || (usedSkill && usedSkill.element)) : 'vfx_reaction', true);
        spawnCallout(u.uid, (targetIsCrit ? (isEn() ? 'CRIT! -' : '暴击! -') : '-') + val, targetIsCrit ? 'crit' : 'dmg'); try { const _huEl = document.querySelector(`[data-unit-uid="${u.uid}"]`); if (_huEl) { _huEl.classList.remove('dd-hit-flash'); void _huEl.offsetWidth; _huEl.classList.add('dd-hit-flash'); } if (targetIsCrit || val >= 20) { const _scEl = document.getElementById('stageCamera'); if (_scEl) { _scEl.classList.remove('dd-stage-shake'); void _scEl.offsetWidth; _scEl.classList.add('dd-stage-shake'); } } } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (triggeredRx && u._rxJustTriggered) { u._rxJustTriggered = false; const _rxLbl = u.lastReactionName ? ('⚡ ' + u.lastReactionName) : (isEn() ? '⚡ REACTION!' : '⚡ 元素反应!'); spawnCallout(u.uid, _rxLbl, 'rx'); }
      });

      killedUnits.forEach(u => { const _kEl = document.querySelector(`[data-unit-uid="${u.uid}"]`); if (window.DDEvents && _kEl) DDEvents.emit('combat:kill', { el: _kEl, u }); scheduleSafe(() => spawnVfxBurst(u.uid, 'vfx_execute', true), Math.round(65 / speedMult)); });
      clearedCorpses.forEach(u => spawnVfxBurst(u.uid, 'vfx_corpse_clear', false));
      combat.enemies.forEach(e => {
        if (e._justEnteredPhase2) {
          delete e._justEnteredPhase2;
          const bEl = document.querySelector(`[data-unit-uid="${e.uid}"]`);
          if (bEl) { bEl.classList.remove('act-boss-phase2'); void bEl.offsetWidth; bEl.classList.add('act-boss-phase2'); if (window.DDEvents) DDEvents.emit('combat:boss_phase2', { el: bEl, e }); }
          spawnVfxBurst(e.uid, 'vfx_boss_phase2_enrage', true);
          spawnCanvasElementVfx(e.uid, 'burn', true, true, null, e.region || null);
          showBanner(isEn() ? `[Boss Phase 2 Enrage] ${e.en_name || e.zh_name} unleashes Abyssal Might!` : `【首领狂暴二阶段】${e.zh_name} 觉醒释放深渊威压！`, true);
        }
      });
      movedUnits.forEach(u => {
        const b = beforeSnap[u.uid], mEl = document.querySelector(`[data-unit-uid="${u.uid}"]`);
        if (mEl && b) {
          const movedFwd = u.rank < b.rank, mCls = u.side === 'enemy' ? (movedFwd ? 'act-move-fwd-enemy' : 'act-move-back-enemy') : (movedFwd ? 'act-move-fwd' : 'act-move-back');
          mEl.classList.remove('act-move-fwd', 'act-move-back', 'act-move-fwd-enemy', 'act-move-back-enemy'); void mEl.offsetWidth; mEl.classList.add(mCls);
          if (window.DDEvents) DDEvents.emit('combat:unit_displaced', { el: mEl, targetUid: u.uid, fromRank: b.rank, toRank: u.rank });
          scheduleSafe(() => { const curEl = document.querySelector(`[data-unit-uid="${u.uid}"]`) || mEl; if (!curEl) return; curEl.classList.remove('act-move-fwd','act-move-back','act-move-fwd-enemy','act-move-back-enemy','walking-fwd','walking-back'); const _sf = document.getElementById('stageFloor'); if (_sf && combat && combat.status === 'ongoing') _sf.classList.remove('walking-fwd','walking-back'); if (curEl.style) { curEl.style.transform=''; curEl.style.left=''; curEl.style.top=''; curEl.style.transition=''; } if (window.DDPuppetJuice && window.DDPuppetJuice.resetUnitDrift) window.DDPuppetJuice.resetUnitDrift(curEl); if (typeof invalidateStageRectSnap === 'function') invalidateStageRectSnap(); }, Math.round(360 / Math.max(1, speedMult)));
        }
        if (!isMoveAct) pushStVfx(u.uid, 'vfx_push_pull');
      });

      const _hasTrinketHealLog = newLogs.some(l => /(?:瓷器重铸|暴击虹吸|吸血|饰品|套装|porcelainReforge|crit_siphon|vamp_drain|Lifesteal|Trinket)/i.test(_lMsg(l)));
      heals.forEach(({ u, val }) => {
        const _hOut = getTargetOutcome(u.uid);
        const _isCritHeal = Boolean(_hOut && _hOut.critHeal);
        spawnVfxBurst(u.uid, vfxSpec.vfx === 'vfx_hero_coral_aria' ? 'vfx_conch' : 'vfx_heal', _isCritHeal);
        spawnGothicSupportVfx(u.uid, _isCritHeal ? 'crit_heal' : 'heal');
        if (_hasTrinketHealLog || u._trinketProcVfx) spawnGothicSupportVfx(u.uid, 'trinket_proc');
        const _hlEl = document.querySelector(`[data-unit-uid="${u.uid}"]`);
        if (_hlEl) {
          _hlEl.classList.remove('dd-heal-pulse');
          void _hlEl.offsetWidth;
          _hlEl.classList.add('dd-heal-pulse');
          scheduleSafe(() => _hlEl.classList.remove('dd-heal-pulse'), Math.round(360 / speedMult));
        }
        spawnCallout(u.uid, (_isCritHeal ? (isEn() ? '✨ CRIT HEAL! +' : '✨ 暴击治疗! +') : '+') + val, _isCritHeal ? 'crit-heal' : 'heal');
      });

      hotApplies.forEach(u => {
        spawnGothicSupportVfx(u.uid, 'hot_apply');
      });

      hotTicks.forEach(({ u, val }) => {
        spawnGothicSupportVfx(u.uid, 'hot_tick');
        spawnCallout(u.uid, '+' + val, 'heal');
      });

      shieldGains.forEach(({ u, val }) => {
        spawnGothicSupportVfx(u.uid, 'shield_gain');
        if (_hasTrinketHealLog || u._trinketProcVfx) spawnGothicSupportVfx(u.uid, 'trinket_proc');
        spawnCallout(u.uid, (isEn() ? '🛡️ SHIELD +' : '🛡️ 护盾 +') + val, 'shield');
      });

      shieldAbsorbs.forEach(({ u }) => {
        spawnGothicSupportVfx(u.uid, 'shield_absorb');
      });

      shieldShatters.forEach(({ u }) => {
        spawnGothicSupportVfx(u.uid, 'shield_shatter');
      });

      trinketProcs.forEach(u => {
        if (!heals.some(h => h.u.uid === u.uid) && !shieldGains.some(s => s.u.uid === u.uid)) {
          spawnGothicSupportVfx(u.uid, 'trinket_proc');
        }
      });

      stressHeals.forEach(({ u, val }) => {
        spawnVfxBurst(u.uid, vfxSpec.vfx === 'vfx_hero_coral_aria' ? 'vfx_conch' : 'vfx_status_stress_heal', 'status-burst');
        spawnCallout(u.uid, (isEn() ? 'Stress -' : '压力 -') + val, 'heal');
      });

      stresses.forEach(({ u, val }) => {
        if (vfxSpec.isBossVfx && hits.length === 0) {
          spawnVfxBurst(u.uid, vfxSpec.vfx, true);
          spawnCanvasElementVfx(u.uid, vfxSpec.elem || 'curse', true, false, null, vfxSpec.bossRegion || null);
        }
        spawnVfxBurst(u.uid, isHeartAttack ? 'vfx_status_heart_attack' : (val >= 15 ? 'vfx_affliction' : 'vfx_curse'), isHeartAttack);
        spawnCallout(u.uid, (isEn() ? 'Stress +' : '压力 +') + val, 'stress');
      });

      Object.keys(statusQueueMap).forEach(uid => {
        const alreadyHit = hits.some(h => h.u.uid === uid);
        spawnStatusVfxQueue(uid, statusQueueMap[uid], alreadyHit ? 105 : 0);
      });

      const dodgedUids = (!isPureSupportOrSelf && isDodge)
        ? (resHits.length > 0
          ? resHits.filter(h => h && !h.support && h.dodge === true && h.targetUid).map(h => h.targetUid)
          : ((res && res.decision && res.decision.targetUid && res.decision.targetUid !== (actor && actor.uid)) ? [res.decision.targetUid] : []))
        : [];
      if (dodgedUids.length > 0 && actor && !res.skipped) {
        dodgedUids.forEach((dUid, dIdx) => {
          const tEl = document.querySelector(`[data-unit-uid="${dUid}"]`);
          if (tEl) { tEl.classList.add('act-dodge'); if (dIdx === 0 && window.DDEvents) DDEvents.emit('combat:dodge', { el: tEl }); }
          spawnVfxBurst(dUid, 'vfx_status_dodge', 'status-burst');
          spawnCallout(dUid, isEn() ? 'DODGE!' : '闪避！', 'dodge');
        });
      } else if (hits.length === 0 && heals.length === 0 && stresses.length === 0 && actor && !res.skipped && vfxSpec.motion === 'support') {
        spawnVfxBurst(actor.uid, vfxSpec.vfx, false);
      }
    } catch (_e) { console.error('[DDCombat Impact]', _e); animBusy = false; window.__ddAnimBusy = false; if (floorEl) floorEl.classList.remove('dd-clash-active'); if (window.DDRigEngine && DDRigEngine.clearClashSpotlight) DDRigEngine.clearClashSpotlight(true); } }, Math.round(245 / speedMult));

    const finishDelay = isHeavyMoment ? 760 : 640;
    scheduleSafe(() => { try { if (window._ddStepSeq !== _stepSeq) return;
      spot.classList.remove('on', 'crit-vignette', 'stress-vignette');
      cam.classList.remove('action-focus', 'clash-from-hero', 'clash-from-enemy', 'clash-heavy');
      if (window.DDEvents) DDEvents.emit('combat:clash:end', {}); if (floorEl) {
        floorEl.classList.remove('dd-clash-active');
        floorEl.querySelectorAll('.dd-unit').forEach(u => u.classList.remove(...ALL_ACT_ANIM_CLASSES));
      }
      animBusy = false; window.__ddAnimBusy = false;
      if (window._animWatchdog) { clearTimeout(window._animWatchdog); window._animWatchdog = null; }
      if (combat && combat.status !== 'ongoing') { const _ef = document.getElementById('enemyFormation'), _bw = document.getElementById('bossHpBarWrap'); if (_ef) _ef.innerHTML = ''; if (_bw) _bw.classList.add('hidden'); if (!combat._settled) handleCombatFinished(); }
      renderDungeonAll();
      if (combat && combat.status === 'victory' && autoMode) {
        scheduleSafe(scheduleAutoExploreStep, Math.round(320 / speedMult));
      } else if (combat && combat.status === 'defeat' && !document.getElementById('btnDefeatReturn')) {
        renderStageUnitsOnly();
      }
      if (doneCb) doneCb();
    } catch (_e) { console.error('[DDCombat Finish]', _e); } finally { animBusy = false; window.__ddAnimBusy = false; if (window._animWatchdog) { clearTimeout(window._animWatchdog); window._animWatchdog = null; } if (floorEl) floorEl.classList.remove('dd-clash-active'); if (window.DDRigEngine && DDRigEngine.clearClashSpotlight) DDRigEngine.clearClashSpotlight(true); } }, Math.round(finishDelay / speedMult));
  }

  function runUntilHeroTurnAnimated() {
    if (!combat || animBusy) return;
    if (combat.status !== 'ongoing') { if (!combat._settled) handleCombatFinished(); renderDungeonAll(); if (combat && combat.status === 'defeat' && !document.getElementById('btnDefeatReturn')) renderStageUnitsOnly(); return; }
    let guard = 0;
    while (combat.status === 'ongoing' && guard < 40) {
      if (combat.turnQueue.length === 0) { DDCombat.startNextRound(combat); guard++; continue; }
      const nextTok = combat.turnQueue[0];
      const nextActor = combat.heroes.find(h => h.uid === nextTok.uid) || combat.enemies.find(e => e.uid === nextTok.uid);
      if (!nextActor || nextActor.dead || nextActor.isCorpse) { combat.turnQueue.shift(); guard++; continue; }
      if (nextActor.side === 'hero' && !autoMode) {
        combat.currentTurn = nextTok;
        inspectHeroUid = nextActor.uid;
        renderDungeonAll();
        return;
      }
      if (autoMode) { selectedSkillId = null; armedAoeSkillId = null; } executeSingleStepAnimated(null, () => {
        if (combat && combat.status === 'ongoing') scheduleSafe(() => runUntilHeroTurnAnimated(), Math.round(110 / speedMult));
      });
      return;
    }
    if (combat && combat.status !== 'ongoing') { handleCombatFinished(); renderDungeonAll(); }
  }

  let autoExploreTimer = null;
  function scheduleAutoExploreStep() {
    if (autoExploreTimer) { clearTimeout(autoExploreTimer); autoExploreTimer = null; }
    if (!autoMode || !G.exp || document.getElementById('dungeonView').classList.contains('hidden')) return;
    if (window._pendingCombatStart) { autoExploreTimer = scheduleSafe(scheduleAutoExploreStep, 220); return; }
    if (combat && combat.status === 'ongoing') {
      if (typeof window._ddClearSettlementOverlay === 'function') window._ddClearSettlementOverlay(); if (animBusy) { autoExploreTimer = scheduleSafe(scheduleAutoExploreStep, 240); return; } runUntilHeroTurnAnimated(); return; }
    if (combat && combat.status === 'victory') {
      const closeBtn = document.getElementById('btnCloseVictory');
      if (closeBtn) { closeBtn.click(); }
      autoExploreTimer = scheduleSafe(scheduleAutoExploreStep, Math.round(450 / speedMult));
      return;
    }
    if (combat && combat.status === 'defeat') {
      autoMode = false;
      const _abD = document.getElementById('btnAutoToggle');
      if (_abD) { _abD.classList.remove('active'); _abD.textContent = I18N[G.lang || 'zh'].autoOff; }
      if (!combat._settled) handleCombatFinished();
      if (!document.getElementById('btnDefeatReturn')) renderStageUnitsOnly();
      return;
    }
    autoExploreTimer = scheduleSafe(() => {
      if (!autoMode || !G.exp || combat) return;
      const map = G.exp.map;
      // Auto supply maintenance (torch / food / stress)
      if ((G.exp.torch || 0) < 60 && (G.exp.supplies.torch || 0) > 0) {
        useSupply('torch'); scheduleAutoExploreStep(); return;
      }
      const partyHeroes = G.partyUids.map(uid => G.roster.find(x => x.uid === uid)).filter(Boolean);
      const lowHpHero = partyHeroes.slice().sort((a, b) => (a.hp / getHeroMaxHp(a)) - (b.hp / getHeroMaxHp(b)))[0];
      const lowHpRatio = lowHpHero ? (lowHpHero.hp / getHeroMaxHp(lowHpHero)) : 1;
      const foodStock = G.exp.supplies.food || 0;
      if (lowHpHero && ((lowHpRatio < 0.35 && foodStock > 0) || (lowHpRatio < 0.65 && foodStock > 4))) {
        useSupply('food', lowHpHero.uid); scheduleAutoExploreStep(); return;
      }
      const highStressHero = partyHeroes.slice().sort((a, b) => (b.stress || 0) - (a.stress || 0))[0];
      if (highStressHero && (highStressHero.stress || 0) >= 65) {
        if ((G.exp.supplies.herbs || 0) > 0) { useSupply('herbs'); scheduleAutoExploreStep(); return; }
        if ((G.exp.supplies.holywater || 0) > 0) { useSupply('holywater', highStressHero.uid); scheduleAutoExploreStep(); return; }
      }
      // Auto-camp smart priority: watch -> cureDisease -> heal -> stress -> buff
      if (G.exp.activeCamp) {
        const ac = G.exp.activeCamp;
        const _btns = [...document.querySelectorAll('#enemyFormation [data-camp-sk]:not([disabled])')];
        if (_btns.length && window.DDSystems) {
          const _needHeal = G.partyUids.some(u => { const hh = G.roster.find(x => x.uid === u); return hh && (hh.hp < getHeroMaxHp(hh) * 0.78 || hh.injured); });
          const _needStress = G.partyUids.some(u => { const hh = G.roster.find(x => x.uid === u); return hh && (hh.stress || 0) > 35; });
          const _needCure = G.partyUids.some(u => { const hh = G.roster.find(x => x.uid === u); return hh && (hh.diseases || []).length > 0; });
          const _score = btn => {
            const sk = DDSystems.DD_CAMP_SKILLS.find(x => x.id === btn.dataset.campSk);
            if (!sk) return 0;
            if (sk.preventAmbush && !ac.guarded) return 100;
            if (sk.cureDisease && _needCure) return 85;
            if ((sk.healPct || sk.cureInjury) && _needHeal) return 75;
            if (sk.stressHeal && _needStress) return 65;
            if (sk.buff) return 50;
            return 20;
          };
          _btns.sort((a, b) => _score(b) - _score(a));
          _btns[0].click();
          scheduleAutoExploreStep();
          return;
        }
        const endBtn = document.getElementById('btnFinishCamp');
        if (endBtn) { endBtn.click(); if (!combat && !window._pendingCombatStart) scheduleAutoExploreStep(); return; }
        return;
      }
      if (map.inRoom) {
        const room = map.rooms[map.roomId];
        // Pause cleanly at Peddler / Staircase so player can shop or descend deliberately
        if (room && (room.type === 'peddler' || room.type === 'stairs') && !room._autoPaused) {
          room._autoPaused = true;
          autoMode = false; { const _ab = document.getElementById('btnAutoToggle'); if (_ab) { _ab.classList.remove('active'); _ab.setAttribute('aria-pressed', 'false'); _ab.textContent = I18N[G.lang || 'zh'].autoOff; } }
          document.getElementById('btnAutoToggle').textContent = T().autoOff;
          showBanner(isEn() ? (room.type === 'peddler' ? 'Reached Dungeon Peddler — Auto paused for shopping!' : 'Reached Deep Stairs — Auto paused to prepare for descent!') : (room.type === 'peddler' ? '抵达地牢游商，托管已暂停供您选购！' : '抵达深层阶梯，托管已暂停供您整备下层！'));
          return;
        }
        // Auto-interact with chest / shrine / curio in current room
        const propBtn = document.querySelector('#enemyFormation .prop-actions button');
        const needCamp = G.partyUids.some(uid => { const hh = G.roster.find(x => x.uid === uid); return hh && (hh.hp < getHeroMaxHp(hh) * 0.68 || (hh.stress || 0) > 55); });
        if (room && room.type !== 'peddler' && room.type !== 'stairs' && propBtn && !propBtn.hasAttribute('data-enter-room') && !propBtn.id.includes('Equip') && (!propBtn.id.includes('Camp') || needCamp)) {
          propBtn.click();
          scheduleAutoExploreStep();
          return;
        }
        // BFS shortest path to nearest unvisited non-boss room, else boss room
        function findNextRoomStep(startId) {
          const wantBossOnly = !map.rooms.some(r => r.type !== 'boss' && !r.visited);
          const q = [[startId, null]];
          const seen = new Set([startId]);
          while (q.length) {
            const [cur, firstStep] = q.shift();
            const rObj = map.rooms[cur];
            if (cur !== startId && !rObj.visited && (wantBossOnly || rObj.type !== 'boss')) {
              return firstStep;
            }
            for (const lk of getAdjacentLinks(map, cur)) {
              if (!seen.has(lk.targetRoomId)) {
                seen.add(lk.targetRoomId);
                q.push([lk.targetRoomId, firstStep === null ? lk.targetRoomId : firstStep]);
              }
            }
          }
          // All rooms visited: navigate toward stairs if present, else stop cleanly
          const stairsRoom = map.rooms.find(r => r.type === 'stairs');
          if (stairsRoom && stairsRoom.id !== startId) {
            const sq = [[startId, null]];
            const sseen = new Set([startId]);
            while (sq.length) {
              const [cur, fs] = sq.shift();
              if (cur === stairsRoom.id) return fs;
              for (const lk of getAdjacentLinks(map, cur)) {
                if (!sseen.has(lk.targetRoomId)) {
                  sseen.add(lk.targetRoomId);
                  sq.push([lk.targetRoomId, fs === null ? lk.targetRoomId : fs]);
                }
              }
            }
          }
          return null;
        }
        const nextRoomId = findNextRoomStep(map.roomId);
        if (nextRoomId !== null && nextRoomId !== undefined) {
          enterCorridorTo(nextRoomId);
          scheduleAutoExploreStep();
        } else {
          autoMode = false;
          const _ab = document.getElementById('btnAutoToggle');
          if (_ab) { _ab.classList.remove('active'); _ab.setAttribute('aria-pressed', 'false'); _ab.textContent = T().autoOff; }
          showBanner(isEn() ? '🧭 Floor fully explored! Auto-explore paused.' : '🧭 本层房间已全部探索完毕，托管已暂停！');
        }
      } else {
        // In corridor: single-source-of-truth blocker handling FIRST (obstacle / battle / trap)
        const blk = getActiveCorridorBlocker(G.exp);
        if (blk && blk.kind === 'obstacle') {
          clearCurrentObstacle((G.exp.supplies.shovel || 0) > 0);
          if (!combat && !window._pendingCombatStart) scheduleAutoExploreStep();
          return;
        }
        if (blk && blk.kind === 'battle') {
          const bTile = blk.tile;
          window._pendingCombatStart = true;
          scheduleSafe(() => { window._pendingCombatStart = false; startStageCombat('normal', () => { bTile.resolved = true; }); }, 180);
          return;
        }
        // Only use matched curio supply, else touch/disarm/clear primary button
        const curioSupBtn = document.querySelector('#enemyFormation [data-curio-sup][data-curio-match="1"]');
        const curioSkipBtn = document.querySelector('#enemyFormation #btnCurioSkip');
        const _unsafeParty = G.partyUids.some(u => { const hh = G.roster.find(x => x.uid === u); return hh && (hh.hp < getHeroMaxHp(hh) * 0.55 || (hh.stress || 0) > 70); });
        const propBtn = curioSupBtn || (_unsafeParty && curioSkipBtn ? curioSkipBtn : document.querySelector('#enemyFormation #btnCurioTouch, #enemyFormation .prop-actions button:not([data-curio-sup])'));
        if (propBtn) { propBtn.click(); if (!combat && !window._pendingCombatStart) scheduleAutoExploreStep(); return; }
        walkForward();
        scheduleAutoExploreStep();
      }
    }, Math.round(520 / speedMult));
  }

  function addPendingLoot(gold, ore, itemId) {
    if (!G.exp) return;
    if (typeof G.exp.pendingGold !== 'number') G.exp.pendingGold = 0;
    if (typeof G.exp.pendingOre !== 'number') G.exp.pendingOre = 0;
    if (!Array.isArray(G.exp.pendingItems)) G.exp.pendingItems = [];
    if (typeof G.exp.creditedGold !== 'number') G.exp.creditedGold = 0;
    if (typeof G.exp.creditedOre !== 'number') G.exp.creditedOre = 0;
    if (!Array.isArray(G.exp.creditedItems)) G.exp.creditedItems = [];
    const _lm = getModSettings().lootMul || 1;
    const _sg = gold ? Math.max(1, Math.round(gold * _lm)) : 0;
    const _so = ore  ? Math.max(1, Math.round(ore * _lm)) : 0;
    // Real-time crediting: gold, ore & gear enter G.gold / G.forgeOre / G.vault immediately (zero double-credit on settlement)
    if (_sg) {
      G.gold = (G.gold || 0) + _sg;
      G.exp.creditedGold += _sg;
      G.exp.pendingGold += _sg;
      G.exp.lootGold = (G.exp.lootGold || 0) + _sg;
    }
    if (_so) {
      G.forgeOre = (G.forgeOre || 0) + _so;
      G.exp.creditedOre += _so;
      G.exp.pendingOre += _so;
      G.exp.lootOre = (G.exp.lootOre || 0) + _so;
    }
    if (itemId) {
      G.vault.push(itemId);
      G.exp.creditedItems.push(itemId);
      G.exp.pendingItems.push(itemId);
      G.exp.lootItems.push(itemId);
      const _instObj = DD_EQUIP_BY_ID[itemId];
      if (_instObj && _instObj.isInstance) {
        if (!Array.isArray(G.craftedItems)) G.craftedItems = [];
        if (!G.craftedItems.some(c => c && c.id === _instObj.id)) G.craftedItems.push(_instObj);
      }
    }
    if (typeof updateHamletHud === 'function') {
      try { updateHamletHud(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
  }
  function advanceWeekAndRecoverResting() {
    G.week = (G.week || 1) + 1;
    G.torches = Math.min(24, (G.torches || 0) + 4);
    G.stagecoach = rollStagecoachBatch(5);
    const restedNames = [];
    if (Array.isArray(G.restingUids) && G.restingUids.length) {
      G.restingUids.forEach(uid => {
        const h = G.roster.find(x => x.uid === uid);
        if (!h) return;
        h.injured = false;
        h.hp = getHeroMaxHp(h);
        h.stress = Math.max(0, (h.stress || 0) - 80);
        if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') h.resolveState = null;
        h.diseases = [];
        restedNames.push(isEn() ? (h.en_name || h.zh_name) : h.zh_name);
      });
      G.restingUids = [];
    }
    return restedNames;
  }

  function settleExpeditionLoot(ratio, reasonLabel) {
    if (!G.exp || G.exp._settled) return;
    G.exp._settled = true; if (ratio >= 1 && typeof playTaskCompleteSfx === 'function') playTaskCompleteSfx(getModSettings().sfxMuted); if (window.DDChangelogFunnel && typeof window.DDChangelogFunnel.recordEvent === 'function') window.DDChangelogFunnel.recordEvent('expedition_settled');
    const _abyssLootMul = (window.DDAbyssPrestige && typeof window.DDAbyssPrestige.computeCombatBonuses === 'function') ? window.DDAbyssPrestige.computeCombatBonuses(G).lootMul : 1.0; const _rfMul = ((G.exp.dailySeed && G.exp.dailySeed.mutator && G.exp.dailySeed.mutator.id === 'relic_feast') ? 1.45 : 1.0) * _abyssLootMul;
    const _bb = (ratio >= 1 && G.activeBountyId && window.DDRetention) ? window.DDRetention.computeBountyRewardBonus(G.activeBountyId, G.exp.pendingGold || 0, G.exp.pendingOre || 0, G.exp.pendingHeirlooms || 0) : { goldAdd: 0, oreAdd: 0, hlAdd: 0 }; const _clearStipend = (ratio >= 1 && (G.exp.battlesWon || 0) >= 1) ? (G.exp.diffId === 'darkest' ? 340 : (G.exp.diffId === 'champion' ? 260 : (G.exp.diffId === 'veteran' ? 260 : 160))) : 0; const _clearOreStipend = (ratio >= 1 && (G.exp.battlesWon || 0) >= 1) ? (G.exp.diffId === 'darkest' ? 12 : (G.exp.diffId === 'champion' ? 10 : (G.exp.diffId === 'veteran' ? 12 : 6))) : 0;
    const g = Math.round((G.exp.pendingGold || 0) * ratio * _rfMul) + _bb.goldAdd + _clearStipend;
    const o = ratio >= 1 ? ((G.exp.pendingOre || 0) + _bb.oreAdd + _clearOreStipend) : 0;
    const hl = ratio >= 1 ? (Math.round((G.exp.pendingHeirlooms || 0) * _rfMul) + _bb.hlAdd) : Math.floor((G.exp.pendingHeirlooms || 0) * 0.3); if (ratio >= 1 && G.activeBountyId) G.activeBountyId = null;
    const br = ratio >= 1 ? (G.exp.pendingBossRelics || 0) : 0;
    const items = ratio >= 1 ? (G.exp.pendingItems || []) : [];
    // Zero double-credit: only apply uncredited bonus delta (victory) or proportional loss delta (defeat/retreat).
    const _gAlready = Number(G.exp.creditedGold || 0);
    const _gDelta = g - _gAlready;
    if (_gDelta >= 0) G.gold = (G.gold || 0) + _gDelta;
    else G.gold = Math.max(0, (G.gold || 0) + _gDelta);

    const _oAlready = Number(G.exp.creditedOre || 0);
    const _oDelta = o - _oAlready;
    if (_oDelta >= 0) G.forgeOre = (G.forgeOre || 0) + _oDelta;
    else G.forgeOre = Math.max(0, (G.forgeOre || 0) + _oDelta);

    G.heirlooms = (G.heirlooms || 0) + hl;
    G.bossRelics = (G.bossRelics || 0) + br;

    const _creditedItems = Array.isArray(G.exp.creditedItems) ? G.exp.creditedItems.slice() : [];
    if (ratio >= 1) {
      // Zero item cloning: only push any legacy uncredited items
      if (items.length > _creditedItems.length) {
        items.slice(_creditedItems.length).forEach(id => G.vault.push(id));
      }
    } else {
      // On defeat/rout, forfeit unequipped run drops still sitting in Vault (never strip gear already equipped on heroes)
      _creditedItems.forEach(id => {
        const _vIdx = G.vault.lastIndexOf(id);
        if (_vIdx >= 0) G.vault.splice(_vIdx, 1);
      });
    }
    G.exp.pendingGold = 0; G.exp.creditedGold = 0;
    G.exp.pendingOre = 0; G.exp.creditedOre = 0;
    G.exp.pendingHeirlooms = 0; G.exp.pendingBossRelics = 0;
    G.exp.pendingItems = []; G.exp.creditedItems = [];
    const hasSubstantialProgress = (G.exp.battlesWon || 0) >= 1 || (G.exp.roomsExplored || 0) >= 2 || Boolean(G.exp.hasUsedSupplyOrCamp);
    if (G.restPaidGold && hasSubstantialProgress) G.restPaidGold = {};
    G.roster.forEach(h => { if (h && h.tonicResBonus) h.tonicResBonus = 0; });
    const restedNames = hasSubstantialProgress ? advanceWeekAndRecoverResting() : [];
    if (hasSubstantialProgress && ratio >= 1 && Array.isArray(G.graveyard) && G.graveyard.length > 0 && !G.pendingResurrection) {
      const resChance = G.graveyard.length >= 3 ? 0.20 : 0.14;
      if (Math.random() < resChance) {
        const _aliveIds = new Set((G.roster || []).filter(Boolean).map(h => h.id));
        const pool = G.graveyard.filter(g => g && !_aliveIds.has(g.id));
        const picks = [];
        while (pool.length && picks.length < 3) {
          picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
        }
        G.pendingResurrection = { week: G.week || 1, candidates: picks };
      }
    }
    let _earlyReliefG = 0;
    let _earlyReliefT = 0;
    const _isEarlyW13 = (Number(G.week) || 1) <= 3;
    if (ratio < 1 && _isEarlyW13) {
      if ((G.gold || 0) < 380) {
        _earlyReliefG = Math.min(260, 380 - (G.gold || 0));
        G.gold = (G.gold || 0) + _earlyReliefG;
      }
      if ((G.torches || 0) < 4) {
        _earlyReliefT = 4 - (G.torches || 0);
        G.torches = 4;
      }
    }
    const lostG = Math.max(0, Math.round((g / Math.max(0.01, ratio)) - g));
    const restNote = restedNames.length ? ` · 🍺 休养归队：${restedNames.join('、')}` : '';
    const reliefNote = (_earlyReliefG > 0 || _earlyReliefT > 0)
      ? (isEn() ? ` · 🛡️ W1–3 Guild Relief +${_earlyReliefG}G${_earlyReliefT > 0 ? ` +${_earlyReliefT}🔥` : ''}` : ` · 🛡️ 新手防破产补助 +${_earlyReliefG}G${_earlyReliefT > 0 ? ` +${_earlyReliefT}火把` : ''}`)
      : '';
    if (ratio >= 1) showBanner(isEn() ? `🏆 ${reasonLabel}! +${g}G (Loot) · +${o} Ore · +${hl} Heirlooms · ${items.length} Gear${restNote}` : `🏆 ${reasonLabel}！金币 +${g}G（战利品）· +${o} 精铁 · +${hl} 传家宝 · ${items.length} 件装备${restNote}`);
    else showBanner(isEn() ? `${reasonLabel}! +${g}G (Salvaged)${lostG > 0 ? ` / -${lostG}G (Retreat repair)` : ''} · +${hl} Heirlooms${reliefNote}${restNote}` : `${reasonLabel}！金币 +${g}G（抢救战利品）${lostG > 0 ? ` / -${lostG}G（撤退修理损耗）` : ''} · +${hl} 传家宝${reliefNote}${restNote}`, true);
  }

  function handleCombatFinished() {
    if (!combat || !G.exp || combat._settled) return;
    combat._settled = true; { const _ef = document.getElementById('enemyFormation'), _bw = document.getElementById('bossHpBarWrap'), _cl = document.getElementById('stageCalloutLayer'); if (_ef) _ef.innerHTML = ''; if (_bw) _bw.classList.add('hidden'); if (_cl) { _cl.innerHTML = ''; _cl._coCnt = Object.create(null); } if (typeof invalidateStageRectSnap === 'function') invalidateStageRectSnap(); if (window.DDRigEngine && DDRigEngine.clearClashSpotlight) DDRigEngine.clearClashSpotlight(true); }
    G.exp.torch = combat.torch;
    const fallenUids = [];
    const regName = (DD_REGION_BY_ID[G.exp.regionId] && (isEn() ? (DD_REGION_BY_ID[G.exp.regionId].en_name || DD_REGION_BY_ID[G.exp.regionId].zh_name) : DD_REGION_BY_ID[G.exp.regionId].zh_name)) || (isEn() ? 'The Abyss' : '深渊');
    if (G.exp) G.exp.activeCombat = null;
    for (let i = 0; i < G.partyUids.length; i++) {
      const rHero = G.roster.find(x => x.uid === G.partyUids[i]);
      const cHero = combat.heroes.find(h => h.rosterUid === G.partyUids[i]) || combat.heroes[i];
      if (rHero && cHero) {
        if (cHero.dead) {
          const _isCasualMode = (G.playMode === 'casual') || (typeof localStorage !== 'undefined' && localStorage.getItem('dd_play_mode_v3') === 'casual');
          if (_isCasualMode) {
            rHero.hp = Math.max(1, Math.round(getHeroMaxHp(rHero) * 0.35));
            rHero.stress = Math.min(40, cHero.stress || 0);
            rHero.resolveState = null;
            addExpLog(
              isEn()
                ? `🛡️ [Storybook Casual] ${rHero.en_name || rHero.zh_name} retreated safely to camp (35% HP, gear & level preserved).`
                : `🛡️ 【休闲绘本保护】${rHero.zh_name} 重伤撤回营地休养（保留全部装备与等级，无永久阵亡）！`,
              `🛡️ 【休闲绘本保护】${rHero.zh_name} 重伤撤回营地休养（保留全部装备与等级，无永久阵亡）！`,
              `🛡️ [Storybook Casual] ${rHero.en_name || rHero.zh_name} retreated safely to camp (35% HP, gear & level preserved).`
            );
            continue;
          }
          fallenUids.push(rHero.uid);
          if (!Array.isArray(G.graveyard)) G.graveyard = [];
          const snap = JSON.parse(JSON.stringify(rHero));
          snap.memories = [];
          if (rHero.equipment) {
            Object.keys(rHero.equipment).forEach(sid => {
              if (rHero.equipment[sid]) G.vault.push(rHero.equipment[sid]);
            });
            if (combat.status !== 'victory') {
              addExpLog(isEn() ? `🎒 [Apprentice Recovery] ${rHero.en_name || rHero.zh_name}'s equipped gear was recovered to the Hamlet Vault.` : `🎒 【学徒回收】${rHero.zh_name} 穿戴的装备已自动回收至营地仓库！`);
            }
          }
          snap.equipment = {};
          if (G.graveyard.length >= 30) G.graveyard.length = 29; G.graveyard.unshift({
            uid: rHero.uid, id: rHero.id, zh_name: rHero.zh_name, classZh: rHero.classZh,
            sprite: rHero.sprite, level: rHero.level || 0, weekDied: G.week || 1,
            regionZh: regName, cause: cHero.deathCause || '深渊阵亡', snapshot: snap,
          });
          addExpLog(isEn() ? `⚰️ [PERMADEATH] ${rHero.en_name || rHero.zh_name} (Lv.${rHero.level || 0}) fell in ${regName} and was laid to rest in the Graveyard!` : `⚰️ 【永久阵亡】${rHero.zh_name}（Lv.${rHero.level || 0}）陨落于${regName}（${cHero.deathCause || '阵亡'}），已安葬至城镇墓园！`, `⚰️ 【永久阵亡】${rHero.zh_name}（Lv.${rHero.level || 0}）陨落于${regName}（${cHero.deathCause || '阵亡'}），已安葬至城镇墓园！`, `⚰️ [PERMADEATH] ${rHero.en_name || rHero.zh_name} (Lv.${rHero.level || 0}) fell in ${regName} and was laid to rest in the Graveyard!`);
        } else {
          rHero.hp = Math.max(1, Math.min(getHeroMaxHp(rHero), cHero.hp));
          rHero.stress = Math.min(180, cHero.stress);
          rHero.resolveState = cHero.resolveState ? { ...cHero.resolveState } : null;
          if (cHero.skillUseCounts) {
            if (!rHero.skillUseCounts) rHero.skillUseCounts = {};
            Object.entries(cHero.skillUseCounts).forEach(([skId, cnt]) => {
              rHero.skillUseCounts[skId] = Math.max(Number(rHero.skillUseCounts[skId] || 0), Number(cnt || 0));
            });
          }
          // Disease contraction chance after harsh combat (low HP or blight)
          if (window.DDSystems && (cHero.hp < cHero.maxHp * 0.55 || (cHero.dots && cHero.dots.some(d => d.type === 'blight'))) && Math.random() < 0.14) {
            ensureHeroRpgFields(rHero);
            if (rHero.diseases.length < 3) {
              const dis = DDSystems.rollRandomQuirk(DDSystems.DD_DISEASES, rHero.diseases.map(x => typeof x === 'string' ? x : x.id));
              if (dis) { rHero.diseases.push({ id: dis.id }); addExpLog(isEn() ? `☣️ ${rHero.en_name || rHero.zh_name} contracted disease [${dis.en || dis.zh}] in battle!` : `☣️ ${rHero.zh_name} 在激战中感染了疾病【${dis.zh}】！`); }
            }
          }
        }
      }
    }
    if (fallenUids.length) {
      G.partyUids = G.partyUids.filter(u => !fallenUids.includes(u));
      G.roster = G.roster.filter(h => !fallenUids.includes(h.uid));
      G.restingUids = (G.restingUids || []).filter(u => !fallenUids.includes(u));
      showBanner(isEn() ? `⚰️ Permadeath! ${fallenUids.length} hero(es) laid to rest in the Graveyard!` : `⚰️ 永久阵亡！${fallenUids.length} 位英雄已安葬至城镇墓园！`, true);
    }
    if (combat.status === 'victory') {
      const _pendingGoldBefore = G.exp.pendingGold || 0;
      G.exp.battlesWon = (G.exp.battlesWon || 0) + 1; if (window.DDChangelogFunnel && typeof window.DDChangelogFunnel.recordEvent === 'function') window.DDChangelogFunnel.recordEvent('battle_win', { isBoss: combat._encType === 'boss' }); if (window.DDAudioKeyboardUX && typeof window.DDAudioKeyboardUX.playCombatCue === 'function') window.DDAudioKeyboardUX.playCombatCue('victory');
      const fl = G.exp.floor || 1;
      const affix = G.exp.map && G.exp.map.affix;
      const floorRewardMult = (fl === 1 ? 1.0 : (fl === 2 ? 1.25 : 1.55)) * (affix && affix.id === 'greed' ? 1.45 : 1.0);
      const diffMult = G.exp.diffId === 'darkest' ? 2.0 : (G.exp.diffId === 'champion' ? 1.55 : (G.exp.diffId === 'veteran' ? 1.25 : 1.0));
      const matDiffMult = 1 + (diffMult - 1) * 0.9;
      const isCorridorNormal = Boolean(G.exp && G.exp.map && !G.exp.map.inRoom && combat._encType === 'normal');
      const corrMult = isCorridorNormal ? 0.45 : 1.0;
      const goldDiffAdj = G.exp.diffId === 'apprentice' ? 1.91 : (G.exp.diffId === 'veteran' ? 1.71 : 1.53);
      const goldGain = Math.max(isCorridorNormal ? 18 : 30, Math.round((combat.stats.goldEarned || 90) * 0.34 * floorRewardMult * corrMult * goldDiffAdj));
      const baseExp = combat._encType === 'boss' ? 135 : (combat._encType === 'elite' ? 56 : 24);
      const expGain = Math.round(baseExp * diffMult * floorRewardMult);
      const baseOre = combat._encType === 'boss' ? 5 : (combat._encType === 'elite' ? 2 : (Math.random() < (isCorridorNormal ? 0.18 : 0.36) ? 1 : 0));
      const oreGain = baseOre > 0 ? Math.max(1, Math.round(baseOre * floorRewardMult * matDiffMult)) : 0;
      const _lootMul = Math.max(0.25, Number(getModSettings().lootMul || 1));
      const _hlBase = combat._encType === 'boss' ? 4 : (combat._encType === 'elite' ? 2 : (Math.random() < 0.45 ? 1 : 0));
      const hlGain = _hlBase > 0 ? Math.max(1, Math.round(_hlBase * (fl >= 2 ? 1.25 : 1) * matDiffMult * _lootMul)) : 0;
      G.exp.pendingHeirlooms = (G.exp.pendingHeirlooms || 0) + hlGain;
      addPendingLoot(goldGain, oreGain, null);
      awardPartyExp(expGain);
      // Update camp buffs duration
      if (Array.isArray(G.exp.campBuffs)) {
        G.exp.campBuffs.forEach(cb => { cb.battles = (cb.battles || 1) - 1; });
        G.exp.campBuffs = G.exp.campBuffs.filter(cb => cb.battles > 0);
      }
      // Update Hero Pair Bonds + Boss Memory Slot + Post-battle Quirk/Disease
      if (window.DDSystems) {
        if (!G.bonds) G.bonds = {};
        const aliveUids = combat.heroes.filter(h => !h.dead && h.rosterUid).map(h => h.rosterUid).filter(u => G.partyUids.includes(u));
        for (let a = 0; a < aliveUids.length; a++) {
          for (let b = a + 1; b < aliveUids.length; b++) {
            DDSystems.adjustBond(G.bonds, aliveUids[a], aliveUids[b], 1);
          }
        }
        if (combat._encType === 'boss') {
          aliveUids.forEach(uid => {
            const rh = G.roster.find(x => x.uid === uid);
            if (rh && (rh.memorySlots || 0) < 5) rh.memorySlots = (rh.memorySlots || 0) + 1;
          });
          const brGain = (G.exp.floor || 1) >= 3 ? 3 : ((G.exp.floor || 1) >= 2 ? 2 : 1);
          G.exp.pendingBossRelics = (G.exp.pendingBossRelics || 0) + brGain;
          addExpLog(isEn() ? `🧠 Region Boss slain! Surviving heroes unlocked +1 permanent [Hero Memory] slot & Loot Bag gained +${brGain}💎 [Boss Relics] (kept on safe extraction or clear)!` : `🧠 斩杀区域首领！生还英雄解锁 +1 永久【英雄记忆】槽位，战利品袋收入 +${brGain}💎【首领印记】（安全撤离或通关后带回城镇）！`);
          if (G.exp.diffId === 'champion' || G.exp.diffId === 'darkest') { G.championClears = (G.championClears || 0) + 1; addExpLog(isEn() ? `👑 Champion/Darkest Boss clear progress: ${G.championClears}/3 (at 3 clears, trigger Prestige Soft Reset at the Guild)!` : `👑 冠军/暗黑首领击杀进度：${G.championClears}/3（满3次可在冒险者工会触发荣耀软重置）！`); }
        }
        if (aliveUids.length && Math.random() < 0.24) {
          const rh = G.roster.find(x => x.uid === aliveUids[Math.floor(Math.random() * aliveUids.length)]);
          if (rh) {
            ensureHeroRpgFields(rh);
            if ((rh.stress || 0) >= 85 && Math.random() < 0.55) {
              const nq = DDSystems.rollRandomQuirk(DDSystems.DD_NEG_QUIRKS, rh.negQuirks.map(x => typeof x === 'string' ? x : x.id));
              if (nq) {
                if (rh.negQuirks.length >= 5) rh.negQuirks.shift();
                rh.negQuirks.push({ id: nq.id });
                addExpLog(isEn() ? `😰 ${rh.en_name || rh.zh_name} developed negative quirk [${nq.en || nq.zh}] under heavy stress!` : `😰 ${rh.zh_name} 因高压染上负面怪癖【${nq.zh}】！`);
              }
            } else {
              const pq = DDSystems.rollRandomQuirk(DDSystems.DD_POS_QUIRKS, rh.posQuirks.map(x => x.id));
              if (pq) {
                if (rh.posQuirks.length < 5) {
                  rh.posQuirks.push({ id: pq.id, locked: false });
                  addExpLog(isEn() ? `★ ${rh.en_name || rh.zh_name} gained positive quirk [${pq.en || pq.zh}]!` : `★ ${rh.zh_name} 领悟正面怪癖【${pq.zh}】！`);
                } else {
                  const unlockedIdxs = rh.posQuirks.map((q, i) => (q && !q.locked) ? i : -1).filter(i => i >= 0);
                  if (unlockedIdxs.length) {
                    const repIdx = unlockedIdxs[Math.floor(Math.random() * unlockedIdxs.length)];
                    rh.posQuirks[repIdx] = { id: pq.id, locked: false };
                    addExpLog(isEn() ? `★ ${rh.en_name || rh.zh_name} gained positive quirk [${pq.en || pq.zh}] (replaced an unlocked quirk)!` : `★ ${rh.zh_name} 领悟正面怪癖【${pq.zh}】（替换了未锁定怪癖）！`);
                  }
                }
              }
            }
          }
        }
      }
      addExpLog(isEn() ? `✨ [Floor ${fl}] Loot Bag +${goldGain}G · +${oreGain} Ore · +${hlGain}🏺 Heirlooms · Party +${expGain} EXP!` : `✨ [第${fl}层] 战利品袋 +${goldGain}G · +${oreGain}精铁 · +${hlGain}🏺传家宝 · 全队 +${expGain} EXP！`);
      const bossUnit = combat.enemies.find(e => e.tier === 'boss');
      const encType = combat._encType || 'normal';
      const baseDropChance = encType === 'boss' ? 1.0 : (encType === 'elite' ? 0.75 : 0.35);
      let dropRolls = 0;
      if (Math.random() < baseDropChance) dropRolls += 1;
      if ((G.week || 1) <= 2 && encType === 'normal' && (G.exp.battlesWon || 0) <= 2 && dropRolls === 0) {
        dropRolls = 1;
        addExpLog(isEn() ? '🎁 [Novice Drop Aid] Guaranteed early-week starter gear drop!' : '🎁 [新手启程保底] 前2周首战必掉基础过渡装备！');
      }
      if (encType === 'boss' && fl >= 2 && Math.random() < 0.40) dropRolls += 1;
      if (combat.torch < 25 && Math.random() < 0.18) dropRolls += 1;
      if (affix && affix.id === 'bloodmoon' && Math.random() < ((encType === 'elite' || encType === 'boss') ? 0.30 : 0.15)) dropRolls += 1;
      if (dropRolls === 0) {
        const bonusOre = encType === 'elite' ? 2 : 0;
        const bonusGold = encType === 'elite' ? 25 : 8;
        addPendingLoot(bonusGold, bonusOre, null);
        addExpLog(isEn() ? `⚒️ [Loot Salvage] Converted into expedition supplies${bonusOre > 0 ? ` +${bonusOre}⚒️ Ore ·` : ''} +${bonusGold}G` : `⚒️ [战利品折算] 未掉落杂装，转化为远征补给${bonusOre > 0 ? ` +${bonusOre}⚒️ 精铁 ·` : ''} +${bonusGold}G`, `⚒️ [战利品折算] 未掉落杂装，转化为远征补给${bonusOre > 0 ? ` +${bonusOre}⚒️ 精铁 ·` : ''} +${bonusGold}G`, `⚒️ [Loot Salvage] Converted into expedition supplies${bonusOre > 0 ? ` +${bonusOre}⚒️ Ore ·` : ''} +${bonusGold}G`);
      } else {
        for (let d = 0; d < dropRolls; d++) {
          const drop = rollLootDrop(G.exp.regionId, encType, bossUnit ? bossUnit.id : null);
          if (drop) { addPendingLoot(0, 0, drop.id); addExpLog(isEn() ? `🎁 [Loot] ${drop.en_name || drop.name}` : `🎁 [入袋] ${drop.name}`); }
        }
      }
      const _battleGoldAdded = Math.max(0, (G.exp.pendingGold || 0) - _pendingGoldBefore);
      if (combat._encType === 'boss' && fl >= (G.exp.totalFloors || 3)) {
        const _settledGold = G.exp.pendingGold || 0;
        settleExpeditionLoot(1.0, isEn() ? 'Expedition Triumph' : '远征凯旋');
        combat._goldSummary = { delta: _settledGold, loot: _settledGold, loss: 0, reasonZh: '战利品全额结算', reasonEn: 'Expedition Loot' };
      } else {
        combat._goldSummary = { delta: _battleGoldAdded, loot: _battleGoldAdded, loss: 0, reasonZh: '战利品入袋', reasonEn: 'Battle Loot' };
        showBanner(isEn() ? `🏆 Victory! +${_battleGoldAdded}G (Battle Loot)` : `🏆 胜利！+${_battleGoldAdded}G（战利品已入袋）`); if (typeof playTaskCompleteSfx === 'function') playTaskCompleteSfx(getModSettings().sfxMuted);
      }
      if (combat._onWin) {
        combat._onWin();
      } else if (G.exp && G.exp.map && !combat._isAmbush) {
        const mp = G.exp.map;
        if (mp.inRoom && mp.rooms[mp.roomId]) mp.rooms[mp.roomId].cleared = true;
        else if (!mp.inRoom) {
          const cc = mp.corridors.find(c => c.id === mp.corridorId);
          if (cc && cc.tiles && cc.tiles[mp.tileIdx]) cc.tiles[mp.tileIdx].resolved = true;
        }
      }
      if (autoMode) scheduleSafe(scheduleAutoExploreStep, Math.round(600 / speedMult));
    } else if (combat.status === 'defeat') {
      try {
        const _hs = Array.isArray(combat.heroes) ? combat.heroes : [];
        const _es = Array.isArray(combat.enemies) ? combat.enemies : [];
        window.__ddLastCombatDiag = {
          torch: typeof combat.torch === 'number' ? combat.torch : 100,
          bossChargeActive: _es.some(e => e && !e.dead && Boolean(e.bossTelegraph || e.bossChargeArmed)),
          dotDeaths: _hs.filter(h => h && (h.dead || h.hp <= 0) && /流血|灼烧|剧毒|中毒|bleed|burn|blight|dot/i.test(String(h.deathCause || ''))).length,
          stressDeaths: _hs.filter(h => h && ((h.stress || 0) >= 150 || /压力|心脏|崩溃|stress|heart/i.test(String(h.deathCause || '')))).length,
          regionZh: regName,
          week: (G && G.week) || 1,
          fallenNames: _hs.filter(h => h && h.dead).map(h => (isEn() ? (h.en_name || h.zh_name) : h.zh_name) || h.id)
        };
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      autoMode = false; { const _ab = document.getElementById('btnAutoToggle'); if (_ab) { _ab.classList.remove('active'); _ab.setAttribute('aria-pressed', 'false'); _ab.textContent = I18N[G.lang || 'zh'].autoOff; } }
      const _abTxt = document.getElementById('btnAutoToggle'); if (_abTxt) _abTxt.textContent = T().autoOff;
      const _pendingBeforeDefeat = G.exp ? (G.exp.pendingGold || 0) : 0;
      const _salvagedGold = Math.round(_pendingBeforeDefeat * 0.55);
      const _lostGold = Math.max(0, _pendingBeforeDefeat - _salvagedGold);
      settleExpeditionLoot(0.55, isEn() ? 'Party Defeated & Routed' : '小队团灭溃逃');
      let _reliefBonus = 0;
      if ((G.gold || 0) < 360) { _reliefBonus = Math.min(220, 360 - (G.gold || 0)); G.gold = (G.gold || 0) + _reliefBonus; }
      const _totalSalv = _salvagedGold + _reliefBonus;
      combat._goldSummary = { delta: _lostGold > 0 ? -_lostGold : _totalSalv, loot: _totalSalv, loss: _lostGold, reasonZh: _reliefBonus > 0 ? '撤退抢救+工会补助' : (_lostGold > 0 ? '撤退与修理损耗' : '战利品无损耗'), reasonEn: _reliefBonus > 0 ? 'Salvaged + Guild Relief' : (_lostGold > 0 ? 'Retreat & Repair Loss' : 'No Gold Loss') };
      if (G.exp) G.exp._defeated = true;
      const _nbDef = document.getElementById('narrationBanner'); if (_nbDef) _nbDef.classList.remove('show');
    } else if (combat.status === 'fled') { combat = null; setMobileHudCol('hudRightCol'); }
    persist();
  }

  // ===== CORRIDOR WALKING =====
  function triggerWalkAnim(dir) {
    const bg = document.getElementById('stageBg');
    const hf = document.getElementById('heroFormation');
    bgScrollPx += (dir > 0 ? -180 : 180);
    bg.style.backgroundPosition = `${bgScrollPx}px center`;
    hf.classList.remove('walking-fwd', 'walking-back');
    hf.classList.add(dir > 0 ? 'walking-fwd' : 'walking-back'); if (window.DDEvents) DDEvents.emit('combat:walk', { dir });
    if (walkAnimTimer) clearTimeout(walkAnimTimer);
    walkAnimTimer = setTimeout(() => hf.classList.remove('walking-fwd', 'walking-back'), 520);
  }

  function enterCorridorTo(targetRoomId) {
    if (!G.exp || combat || animBusy || window._pendingCombatStart) return;
    if (G.exp.activeCamp) { showBanner(isEn() ? '🏕️ Finish camping before leaving the room!' : '🏕️ 请先结束扎营入睡后再离开房间！', true); return; }
    G.exp.hasLeftEntry = true;
    const map = G.exp.map;
    if (!map.inRoom) return;
    const link = getAdjacentLinks(map, map.roomId).find(l => l.targetRoomId === targetRoomId);
    if (!link) return;
    map.inRoom = false; map.corridorId = link.corridor.id; map.dir = link.dir;
    map.originRoomId = map.roomId; map.destRoomId = targetRoomId;
    map.tileIdx = link.dir === 1 ? 0 : link.corridor.tiles.length - 1;
    stepOntoCorridorTile(1);
  }


  // === M6_B99_R262: Single-Source-of-Truth Corridor Blocker, Self-Healing & 4-Path Obstacle Clear ===
  function sanitizeCorridorState(exp) {
    if (!exp || !exp.map) return null;
    const map = exp.map;
    if (!Array.isArray(map.rooms)) map.rooms = [];
    if (!Array.isArray(map.corridors)) map.corridors = [];
    if (map.inRoom) return null;
    let corr = map.corridors.find(c => c && c.id === map.corridorId);
    if (!corr || !Array.isArray(corr.tiles) || !corr.tiles.length) {
      map.inRoom = true;
      map.corridorId = null;
      if (typeof map.roomId !== 'number' || !map.rooms[map.roomId]) map.roomId = 0;
      return null;
    }
    if (typeof map.tileIdx !== 'number' || !Number.isFinite(map.tileIdx)) map.tileIdx = 0;
    map.tileIdx = Math.max(0, Math.min(corr.tiles.length - 1, Math.floor(map.tileIdx)));
    const tile = corr.tiles[map.tileIdx];
    if (!tile || typeof tile !== 'object') {
      corr.tiles[map.tileIdx] = { idx: map.tileIdx, type: 'empty', resolved: true, visited: true, scouted: true };
      return { corr, tile: corr.tiles[map.tileIdx], kind: null };
    }
    if (typeof tile.resolved !== 'boolean') tile.resolved = Boolean(tile.resolved);
    if (tile.type === 'curio' && !tile.curio && !tile.resolved) {
      if (typeof DD_REGIONS !== 'undefined' && Array.isArray(DD_REGIONS)) {
        let foundCur = null;
        if (tile.curioId) {
          for (let ri = 0; ri < DD_REGIONS.length && !foundCur; ri++) {
            const cList = DD_REGIONS[ri] && DD_REGIONS[ri].curios;
            if (Array.isArray(cList)) foundCur = cList.find(c => c && c.id === tile.curioId) || null;
          }
        }
        if (!foundCur) {
          const curReg = DD_REGIONS.find(r => r && r.id === (exp && exp.regionId)) || DD_REGIONS[0];
          if (curReg && Array.isArray(curReg.curios) && curReg.curios.length > 0) foundCur = curReg.curios[0];
        }
        if (foundCur) tile.curio = foundCur;
      }
      if (!tile.curio) tile.resolved = true;
    }
    if (tile.type === 'empty' || tile.type === 'none' || !tile.type) {
      tile.type = 'empty';
      tile.resolved = true;
    }
    const kind = (!tile.resolved && (tile.type === 'obstacle' || tile.type === 'trap' || tile.type === 'battle'))
      ? tile.type : null;
    return { corr, tile, kind };
  }

  function getActiveCorridorBlocker(exp) {
    const st = sanitizeCorridorState(exp || G.exp);
    if (!st || !st.kind) return null;
    return st;
  }

  function getCorridorStepInfo(map) {
    if (!map || map.inRoom) return { step: 0, total: 0, corr: null };
    const corr = (map.corridors || []).find(c => c && c.id === map.corridorId) || null;
    const total = (corr && Array.isArray(corr.tiles) && corr.tiles.length) ? corr.tiles.length : 4;
    const idx = Math.max(0, Math.min(total - 1, Math.floor(Number(map.tileIdx || 0))));
    const step = (map.dir === -1) ? (total - idx) : (idx + 1);
    return { step, total, corr };
  }

  function clearCurrentObstacle(preferShovel) {
    if (!G.exp || combat || animBusy || window._pendingCombatStart) return false;
    const blk = getActiveCorridorBlocker(G.exp);
    if (!blk || blk.kind !== 'obstacle') return false;
    const exp = G.exp;
    const tile = blk.tile;
    const useShovel = Boolean(preferShovel) && (exp.supplies.shovel || 0) > 0;
    if (useShovel) {
      exp.supplies.shovel--;
      tile.resolved = true;
      exp.hasUsedSupplyOrCamp = true;
      showBanner(isEn() ? '⛏️ Obstacle cleared with Shovel!' : '⛏️ 铁铲清理完成，瓦砾已清除！');
      addExpLog(
        isEn() ? '⛏️ Cleared collapsed rubble using a Shovel.' : '⛏️ 使用铁铲无伤清除了走廊坍塌瓦砾。',
        '⛏️ 使用铁铲无伤清除了走廊坍塌瓦砾。',
        '⛏️ Cleared collapsed rubble using a Shovel.'
      );
    } else {
      tile.resolved = true;
      G.partyUids.forEach(uid => {
        const h = G.roster.find(x => x.uid === uid);
        if (h) {
          h.hp = Math.max(1, h.hp - Math.round(getHeroMaxHp(h) * 0.12));
          applyExploreStress(h, 10);
        }
      });
      showBanner(isEn() ? '💢 Cleared by hand: Hurt & +10 Stress!' : '💢 徒手清障：全队负伤且压力 +10！', true);
      addExpLog(
        isEn() ? '🖐️ Dug through rubble by hand (-12% HP & +10 Stress).' : '🖐️ 徒手扒开坍塌瓦砾（全队生命 -12% 且压力 +10）。',
        '🖐️ 徒手扒开坍塌瓦砾（全队生命 -12% 且压力 +10）。',
        '🖐️ Dug through rubble by hand (-12% HP & +10 Stress).'
      );
    }
    persist();
    renderDungeonAll();
    return true;
  }

  function walkForward() {
    if (!G.exp || combat || animBusy || window._pendingCombatStart) return;
    if (G.exp.activeCamp) { showBanner(isEn() ? '🏕️ Finish camping before moving!' : '🏕️ 请先结束扎营入睡后再前进！', true); return; }
    const map = G.exp.map;
    if (map.inRoom) {
      const links = getAdjacentLinks(map, map.roomId);
      const next = links.find(l => !map.rooms[l.targetRoomId].visited) || links.find(l => l.dir === 1) || links[0];
      if (next) enterCorridorTo(next.targetRoomId);
      return;
    }
    const st = sanitizeCorridorState(G.exp);
    if (!st) { renderDungeonAll(); return; }
    const corr = st.corr;
    if (st.kind === 'obstacle') {
      showBanner(isEn() ? '🧱 Path blocked by rubble! Use Shovel, Interact, or Dig by Hand to clear it!' : '🧱 前方被瓦砾阻挡，请点右侧清障、互动键或补给栏铁铲清理！', true);
      renderDungeonAll();
      return;
    }
    if (st.kind === 'trap') {
      showBanner(isEn() ? 'Unresolved trap ahead! Disarm or trigger it first!' : '前方有机关陷阱，请先拆除或触发后再前进！', true);
      renderDungeonAll();
      return;
    }
    if (st.kind === 'battle') {
      showBanner(isEn() ? 'Ambush blocks the corridor! Engaging enemies!' : '前方走廊有伏兵拦截，立即迎战！', true);
      const bTile = st.tile;
      window._pendingCombatStart = true;
      scheduleSafe(() => { window._pendingCombatStart = false; startStageCombat('normal', () => { bTile.resolved = true; }); }, 180);
      return;
    }
    const nextIdx = map.tileIdx + map.dir;
    if (nextIdx < 0 || nextIdx >= corr.tiles.length) { triggerWalkAnim(1); enterRoom(map.destRoomId); return; }
    map.tileIdx = nextIdx;
    stepOntoCorridorTile(1);
  }

  function walkBackward() {
    if (!G.exp || combat || animBusy || window._pendingCombatStart) return;
    if (G.exp.activeCamp) { showBanner(isEn() ? '🏕️ Finish camping before moving!' : '🏕️ 请先结束扎营入睡后再移动！', true); return; }
    const map = G.exp.map;
    if (map.inRoom) {
      const links = getAdjacentLinks(map, map.roomId);
      const back = links.find(l => l.dir === -1) || links[0];
      if (back) enterCorridorTo(back.targetRoomId);
      return;
    }
    const corr = map.corridors.find(c => c.id === map.corridorId);
    const prevIdx = map.tileIdx - map.dir;
    G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) applyExploreStress(h, 2); });
    if (prevIdx < 0 || prevIdx >= corr.tiles.length) { triggerWalkAnim(-1); enterRoom(map.originRoomId); return; }
    map.tileIdx = prevIdx;
    stepOntoCorridorTile(-1);
  }

  function stepOntoCorridorTile(dir) {
    const exp = G.exp, map = exp.map;
    const corr = map.corridors.find(c => c.id === map.corridorId);
    const tile = corr.tiles[map.tileIdx];
    tile.visited = true; tile.scouted = true;
    const ahead = corr.tiles[map.tileIdx + map.dir];
    if (ahead) ahead.scouted = true;
    const regMod = (DD_REGION_BY_ID[exp.regionId] && DD_REGION_BY_ID[exp.regionId].torchDrainMod) || 1.0;
    const fogMod = (map.affix && map.affix.id === 'fog') ? 1.2 : 1.0;
    { const _td = getModSettings().torchDrainMul; if (_td > 0) exp.torch = Math.max(0, exp.torch - Math.max(1, Math.round(Math.max(3, Math.round(3.8 * regMod * fogMod)) * _td))); }
    exp.stepsSinceHunger = (exp.stepsSinceHunger || 0) + 1;
    exp._floorHungerCount = exp._floorHungerCount || 0;
    if (exp.stepsSinceHunger >= 18 && exp._floorHungerCount < 2) {
      exp.stepsSinceHunger = 0;
      exp._floorHungerCount++;
      if ((exp.supplies.food || 0) >= 4) {
        exp.supplies.food -= 4;
        G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) h.hp = Math.min(getHeroMaxHp(h), h.hp + Math.max(3, Math.round(getHeroMaxHp(h) * 0.06))); });
        addExpLog(isEn() ? '🍖 [Hunger Check] Party consumed 4 Food to restore stamina and recover HP.' : '🍖 [饥饿检定] 小队消耗 4 份干粮补充体力并回复生命。');
      } else {
        G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) { h.hp = Math.max(1, h.hp - Math.round(getHeroMaxHp(h) * 0.12)); applyExploreStress(h, 12); } });
        addExpLog(isEn() ? '🍽️ [Starving] Not enough Food (need 4)! Party loses 12% HP and gains Stress!' : '🍽️ [饥饿折磨] 干粮不足（需 4 份），全队损失 12% 生命且压力上升！');
        showBanner(isEn() ? '🍽️ Starving! -12% HP & +Stress!' : '🍽️ 干粮耗尽遭遇饥饿！全队生命 -12% 且压力上升！', true);
      }
    }
    triggerWalkAnim(dir);
    if (!tile.resolved && tile.type === 'battle') {
      persist(); renderDungeonAll();
      window._pendingCombatStart = true;
      scheduleSafe(() => { window._pendingCombatStart = false; startStageCombat('normal', () => { tile.resolved = true; }); }, 360);
      return;
    }
    persist(false); renderDungeonAll();
  }

  function enterRoom(roomId) {
    clearStageCalloutLayer();
    const exp = G.exp, map = exp.map;
    map.inRoom = true; map.roomId = roomId; map.corridorId = null;
    const room = map.rooms[roomId];
    if (!room.visited && room.type !== 'start') exp.roomsExplored = (exp.roomsExplored || 0) + 1;
    room.visited = true;
    { const _td2 = getModSettings().torchDrainMul; if (_td2 > 0) exp.torch = Math.max(0, exp.torch - Math.max(1, Math.round(4 * _td2))); }
    if (room.type !== 'start') { try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('door_open', { gainScale: 0.72 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
    persist(); renderDungeonAll();
    if (!room.cleared && (room.type === 'normal' || room.type === 'elite' || room.type === 'boss')) {
      window._pendingCombatStart = true;
      scheduleSafe(() => { window._pendingCombatStart = false; startStageCombat(room.type, () => { room.cleared = true; }); }, 340);
    }
  }

  function useSupply(supId, targetUid) {
    if (!G.exp || animBusy || (combat && combat.status !== 'ongoing') || (G.exp.supplies[supId] || 0) <= 0) return; const _nS = Date.now(); if (window._ddSupLock && window._ddSupLock.id === supId && (_nS - window._ddSupLock.ts < 280)) return; window._ddSupLock = { id: supId, ts: _nS };
    const exp = G.exp;
    const pickUid = targetUid || inspectHeroUid;
    const hero = combat
      ? (combat.heroes.find(h => (h.uid === pickUid || h.rosterUid === pickUid) && !h.dead) || combat.heroes.find(h => !h.dead))
      : (G.roster.find(h => h.uid === pickUid) || G.roster.find(h => h.uid === G.partyUids[0]));
    if (supId === 'torch') {
      exp.supplies.torch--;
      if (combat) {
        combat.torch = Math.min(100, (Number(combat.torch) || 0) + 25);
        exp.torch = combat.torch;
      } else {
        exp.torch = Math.min(100, (Number(exp.torch) || 0) + 25);
      }
      showBanner(isEn() ? '+25 Torchlight!' : '点燃火把！光照 +25');
    } else if (supId === 'food' && hero) {
      exp.supplies.food--;
      const mh = combat ? (hero.maxHp || getHeroMaxHp(hero)) : getHeroMaxHp(hero);
      const heal = Math.max(8, Math.round(mh * 0.22));
      hero.hp = Math.min(mh, (Number(hero.hp) || 0) + heal);
      if (combat && hero.hp > 0) DDCombat.clearDeathsDoorIfHealed(combat, hero);
      scheduleSafe(() => spawnCallout(hero.uid, '+' + heal, 'heal'), 20);
    } else if (supId === 'bandage' && hero) {
      exp.supplies.bandage--;
      const mh = combat ? (hero.maxHp || getHeroMaxHp(hero)) : getHeroMaxHp(hero);
      const heal = Math.max(5, Math.round(mh * 0.12));
      hero.hp = Math.min(mh, (Number(hero.hp) || 0) + heal);
      if (combat && hero.hp > 0) DDCombat.clearDeathsDoorIfHealed(combat, hero);
      if (hero.dots) hero.dots = hero.dots.filter(d => d.type !== 'bleed');
      scheduleSafe(() => spawnCallout(hero.uid, '+' + heal, 'heal'), 20);
    } else if (supId === 'antivenom' && hero) {
      exp.supplies.antivenom--;
      if (hero.dots) hero.dots = hero.dots.filter(d => d.type !== 'blight' && d.type !== 'burn');
      scheduleSafe(() => spawnCallout(hero.uid, isEn() ? 'Cured!' : '已净化', 'heal'), 20);
    } else if (supId === 'holywater' && hero) {
      exp.supplies.holywater--;
      hero.stress = Math.max(0, (hero.stress || 0) - 18);
      if (hero.stress <= 0 && hero.resolveState && hero.resolveState.type === 'affliction') hero.resolveState = null;
      scheduleSafe(() => spawnCallout(hero.uid, isEn() ? 'Stress -18' : '压力 -18', 'heal'), 20);
    } else if (supId === 'herbs') {
      exp.supplies.herbs--;
      const list = combat ? combat.heroes : G.partyUids.map(u => G.roster.find(x => x.uid === u)).filter(Boolean);
      list.forEach(h => { h.stress = Math.max(0, (h.stress || 0) - 8); if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') h.resolveState = null; });
      showBanner(isEn() ? '🌿 Party Stress -8' : '🌿 全队压力 -8');
    } else if (supId === 'firewood' && !combat && exp.map.inRoom) {
      const _curRoom = exp.map.rooms && exp.map.rooms[exp.map.roomId];
      if (_curRoom && _curRoom.type === 'start') { showBanner(isEn() ? 'Cannot camp at the dungeon entrance!' : '无法在入口房间扎营，请深入探索后再点燃篝火！', true); return; }
      if (exp.activeCamp || (_curRoom && _curRoom.camped) || (exp.campedFloors && exp.campedFloors[exp.floor || 1])) { showBanner(isEn() ? 'Already camped on this floor or room!' : '本层/本房间已扎营过，无法连续生火叠加扎营！', true); return; }
      exp.supplies.firewood--; if (_curRoom) _curRoom.camped = true; exp.campedFloors = exp.campedFloors || {}; exp.campedFloors[exp.floor || 1] = true;
      exp.activeCamp = { points: 12, used: [], guarded: false, roomId: exp.map.roomId };
      showBanner(isEn() ? '🏕️ Campfire lit! 12 Respite Points granted (35% ambush risk without Night Watch).' : '🏕️ 点燃篝火！获得 12 点扎营休整点（未启用守夜警戒有 35% 概率触发夜间伏击！）');
    } else if (supId === 'shovel') {
      if (combat) { showBanner(isEn() ? '⛏️ Shovels are used in corridors to clear rubble.' : '⛏️ 铁铲用于在走廊清理坍塌瓦砾，战斗中无法使用。', true); return; }
      const blk = getActiveCorridorBlocker(exp);
      if (blk && blk.kind === 'obstacle') {
        clearCurrentObstacle(true);
        return;
      }
      showBanner(isEn() ? '⛏️ No collapsed rubble ahead to clear right now.' : '⛏️ 当前前方没有需要清理的瓦砾障碍。', true);
      return;
    } else { return; }
    if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') {
      var _supCue = supId === 'torch' ? 'torch_ignite'
        : (supId === 'firewood' ? 'camp_rest'
        : ((supId === 'holywater' || supId === 'herbs') ? 'virtue_chime' : 'heal'));
      window.DDAudioSfx.playSfx(_supCue, { gainScale: 0.90 });
    }
    exp.hasUsedSupplyOrCamp = true;
    persist(); renderDungeonAll();
  }

  // ===== RENDER DUNGEON =====
  function renderDungeonAll() {
    const exp = G.exp; if (!exp) return;
    sanitizeCorridorState(exp);
    const reg = DD_REGION_BY_ID[exp.regionId];
    const bgCfg = REGION_BG_MAP[exp.regionId] || REGION_BG_MAP.mediterranean_hades;
    const bgEl = document.getElementById('stageBg');
    if (bgEl.dataset.bgImg !== bgCfg.img) {
      bgEl.dataset.bgImg = bgCfg.img;
      bgEl.style.opacity = '0.25';
      const pre = new Image();
      pre.onload = () => {
        bgEl.style.backgroundImage = `url('${bgCfg.img}')`;
        bgEl.style.transition = 'opacity 0.28s ease';
        bgEl.style.opacity = '1';
      };
      pre.src = bgCfg.img;
      if (pre.complete) {
        bgEl.style.backgroundImage = `url('${bgCfg.img}')`;
        bgEl.style.opacity = '1';
      }
    }
    bgEl.style.filter = bgCfg.filter;
    const _vpBiome = document.getElementById('stageViewport');
    if (_vpBiome && _vpBiome.dataset.biome !== exp.regionId) _vpBiome.dataset.biome = exp.regionId;
    const _atmoEl = document.getElementById('stageAtmosphere');
    if (_atmoEl && _atmoEl.dataset.motesInit !== '1') {
      _atmoEl.dataset.motesInit = '1';
      const _frag = document.createDocumentFragment();
      for (let _mi = 0; _mi < 10; _mi++) {
        const _m = document.createElement('span');
        _m.className = 'dd-biome-mote';
        _m.style.left = (7 + _mi * 9.2) + '%';
        _m.style.top = (28 + ((_mi * 19) % 44)) + '%';
        _m.style.setProperty('--mote-dur', (5.4 + (_mi % 4) * 1.1) + 's');
        _m.style.setProperty('--mote-delay', (-_mi * 0.7) + 's');
        _m.style.setProperty('--mote-dx', ((_mi % 2 === 0 ? 1 : -1) * (12 + (_mi % 3) * 6)) + 'px');
        _frag.appendChild(_m);
      }
      _atmoEl.appendChild(_frag);
    }

    { const _camZ = document.getElementById('stageCamera'); const _isOng = Boolean(combat && combat.status === 'ongoing'); if (_camZ) { _camZ.classList.toggle('combat-zoom', _isOng); if (!_isOng) { _camZ.classList.remove('dd-spotlight-zoom', 'dd-spotlight-recover', 'dd-shake-light', 'dd-shake-heavy', 'dd-shake-crit', 'action-focus'); _camZ.style.removeProperty('--dd-zoom-scale'); _camZ.style.transform = ''; } } }
    try { window.__DD_LIVE_COMBAT__ = combat; window.__DD_RENDER_STAGE_ONLY__ = renderStageUnitsOnly; window.__DD_CORRIDOR_BLOCK_API__ = { sanitizeCorridorState, getActiveCorridorBlocker, clearCurrentObstacle, useSupply, walkForward }; } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }

    if (combat && typeof combat.torch === 'number') exp.torch = combat.torch;
    const torch = combat ? combat.torch : exp.torch;
    const tb = DDCombat.getTorchBracket(torch, DD_TORCH_BRACKETS);
    const _tValEl = document.getElementById('stageTorchVal');
    const _tBrEl = document.getElementById('stageTorchBracket');
    const _enHud = isEn();
    _tValEl.textContent = torch;
    _tBrEl.textContent = _enHud ? (tb.en || tb.zh) : tb.zh;
    const _dodgeSign = (tb.heroDodgeAdd || 0) >= 0 ? '+' : '';
    const _torchTip = _enHud
      ? `🔥 ${tb.en || tb.zh} · CRIT +${tb.heroCritAdd || 0}% · DODGE ${_dodgeSign}${tb.heroDodgeAdd || 0} · Enemy DMG ×${tb.enemyDmgMul || 1} · Stress ×${tb.stressMul || 1} · Loot ×${tb.lootMul || 1} (Press T to light)`
      : `🔥 ${tb.zh} · 暴击 +${tb.heroCritAdd || 0}% · 闪避 ${_dodgeSign}${tb.heroDodgeAdd || 0} · 敌伤 ×${tb.enemyDmgMul || 1} · 压力 ×${tb.stressMul || 1} · 战利品 ×${tb.lootMul || 1}（按 T 补光）`;
    _tBrEl.title = _torchTip;
    _tValEl.title = _torchTip;
    if (_tValEl.parentElement) _tValEl.parentElement.title = _torchTip;
    const _tPillEl = document.getElementById('btnStageTorch');
    if (_tPillEl) _tPillEl.title = _torchTip;
    const _stageBtnTips = [
      ['btnSpeedToggle', '切换战斗倍速（1× / 2× / 3×）', 'Toggle Battle Speed (1× / 2× / 3×)'],
      ['btnAutoToggle', '开启或关闭自动托管战斗', 'Toggle Auto-Battle'],
      ['btnGlossaryStage', '打开怪物图鉴与战斗词条百科', 'Open Bestiary & Combat Glossary'],
      ['btnLangStage', '切换中文 / 英文界面', 'Switch Language (ZH / EN)'],
      ['btnRetreatHamlet', '撤退并返回城镇圣殿', 'Retreat to Hamlet Sanctuary'],
    ];
    for (let _ti = 0; _ti < _stageBtnTips.length; _ti++) {
      const _el = document.getElementById(_stageBtnTips[_ti][0]);
      if (_el) {
        const _tipTxt = _enHud ? _stageBtnTips[_ti][2] : _stageBtnTips[_ti][1];
        if (_el.title !== _tipTxt) _el.title = _tipTxt;
      }
    }
    document.getElementById('stageTorchBag').textContent = exp.supplies.torch || 0;
    document.getElementById('stageTorchFill').style.width = `${Math.max(0, Math.min(100, torch))}%`;
    const darkAlpha = Math.max(0.04, (100 - torch) / 135);
    document.getElementById('torchDarkness').style.background =
      `radial-gradient(ellipse at 42% 56%, rgba(16,12,34,${(darkAlpha * 0.14).toFixed(2)}) 20%, rgba(12,8,28,${(0.28 + darkAlpha * 0.6).toFixed(2)}) 86%)`;

    const rName = isEn() ? (reg.short_en || reg.en_name || reg.zh_name) : reg.zh_name;
    const _ciHdr = getCorridorStepInfo(exp.map);
    const locTxt = combat ? `R${combat.round}` : (exp.map.inRoom ? roomLabel(exp.map.rooms[exp.map.roomId]) : `${_ciHdr.step}/${_ciHdr.total}`);
    document.getElementById('stageRegionName').textContent = `${rName} · ${locTxt}`;
    const _rMechEl = document.getElementById('stageRegionMech');
    const _rMechName = isEn() ? (reg.mechanic.en_name || reg.mechanic.zh_name) : reg.mechanic.zh_name;
    const _rMechDesc = isEn() ? (reg.mechanic.descEn || reg.mechanic.desc || '') : (reg.mechanic.desc || '');
    _rMechEl.textContent = `${_rMechName}`;
    _rMechEl.title = _rMechDesc ? `${_rMechName}: ${_rMechDesc}` : `${_rMechName}`;

    renderStageUnitsOnly();
    renderCorridorTrackBar();
    renderHudLeftPanel();
    renderHudCenterPanel();
    renderDungeonGridMap();
  }

  function getEnemyBreakPreviewState(target, skill) {
    if (!target || target.side === 'hero' || target.dead || target.isCorpse || !skill) return 0;
    if (!(target.breakShieldMax > 0) || target.isBroken || !(target.breakShield > 0)) return 0;
    const _hasCtrlHit = Array.isArray(skill.effects) && skill.effects.some((ef) => ef && (ef.type === 'stun' || ef.type === 'push' || ef.type === 'pull'));
    const _hitsWeak = Boolean(window.DDCombat && typeof DDCombat.checkSkillHitsEnemyWeakness === 'function' && DDCombat.checkSkillHitsEnemyWeakness(target, skill));
    if (!_hasCtrlHit && !_hitsWeak) return 0;
    return target.breakShield <= 1 ? 2 : 1;
  }

  function getSkillWeaknessBreakState(skill, isSup) {
    if (!combat || combat.status !== 'ongoing' || isSup || !skill) return 0;
    if (!window.DDCombat || typeof DDCombat.checkSkillHitsEnemyWeakness !== 'function' || typeof DDCombat.unitCoversAnyRank !== 'function') return 0;
    let best = 0;
    const enemies = Array.isArray(combat.enemies) ? combat.enemies : [];
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || e.dead || e.isCorpse) continue;
      if (!DDCombat.unitCoversAnyRank(e, skill.targetRanks)) continue;
      const st = getEnemyBreakPreviewState(e, skill);
      if (st > best) best = st;
      if (best >= 2) break;
    }
    return best;
  }

  function renderStageUnitsOnly() {
    if (typeof invalidateStageRectSnap === 'function') invalidateStageRectSnap(); const exp = G.exp; if (!exp && !(combat && combat.status === 'defeat')) return;
    const heroEl = document.getElementById('heroFormation');
    const enemyEl = document.getElementById('enemyFormation');
    const _sfEl = document.getElementById('stageFloor');
    if (_sfEl) _sfEl.classList.toggle('dd-explore-stance', !(combat && combat.status === 'ongoing'));
    const activeActor = (combat && combat.status === 'ongoing' && combat.turnQueue.length)
      ? combat.heroes.find(h => h.uid === combat.turnQueue[0].uid) : null;
    const selSkill = (activeActor && selectedSkillId) ? activeActor.skills.find(s => s.id === selectedSkillId) : null;
    const isSupSel = selSkill && (selSkill.type === 'heal' || selSkill.type === 'buff' || selSkill.targetScope === 'ally' || selSkill.targetScope === 'all_allies' || selSkill.targetScope === 'self');

    function renderEnemyIntentPillHtml(u) {
      if (!u || u.side === 'hero' || u.dead || u.isCorpse || !u.nextIntent) return '';
      const it = u.nextIntent;
      const en = isEn();
      let cls = 'dd-intent-pill intent-' + (it.type || 'attack');
      let svg = '';
      let txt = '';
      const _tRanks = Array.isArray(it.targetRanks) ? it.targetRanks : (it.skill && Array.isArray(it.skill.targetRanks) ? it.skill.targetRanks : []);
      const _isFrontOnly = _tRanks.length > 0 && _tRanks.every(r => r <= 2);
      const _isBackOnly = _tRanks.length > 0 && _tRanks.every(r => r >= 3);
      if (it.type === 'stunned') {
        svg = '<svg viewBox="0 0 16 16" class="dd-intent-svg" aria-hidden="true"><path d="M8 1.5l1.6 4.2 4.4.3-3.4 2.8 1.1 4.3L8 10.7 4.3 13.1l1.1-4.3L2 6l4.4-.3z" fill="currentColor"/></svg>';
        txt = it.isBroken ? (en ? 'BROKEN' : '已破防') : (en ? 'STUNNED' : '眩晕跳过');
        if (it.isBroken) cls += ' is-broken';
      } else if (it.type === 'attack') {
        svg = '<svg viewBox="0 0 16 16" class="dd-intent-svg" aria-hidden="true"><path d="M13.5 2.5L7.2 8.8l-1.5-1.5-1.2 1.2 1.4 1.4-2.6 2.6 1.2 1.2 2.6-2.6 1.4 1.4 1.2-1.2-1.5-1.5 6.3-6.3V2.5z" fill="currentColor"/></svg>';
        const _dmg = Math.max(1, it.estDmg || 1);
        if (_isFrontOnly) txt = en ? ('Front ' + _dmg + ' DMG') : ('前排 ' + _dmg + '伤');
        else if (_isBackOnly) txt = en ? ('Back ' + _dmg + ' DMG') : ('后排 ' + _dmg + '伤');
        else txt = en ? ('Single ' + _dmg + ' DMG') : ('单体 ' + _dmg + '伤');
      } else if (it.type === 'aoe') {
        svg = '<svg viewBox="0 0 16 16" class="dd-intent-svg" aria-hidden="true"><path d="M2 12.5L11.5 3h2v2L4 14.5H2v-2zm3.5 1.5L13 6.5l1.5 1.5L7 15.5 5.5 14zM2.5 5.5L6 2l1.5 1.5L4 7 2.5 5.5z" fill="currentColor"/></svg>';
        const _dmg = Math.max(1, it.estDmg || 1);
        txt = en ? ('All ' + _dmg) : ('全体 ' + _dmg + '伤');
      } else if (it.type === 'stress') {
        svg = '<svg viewBox="0 0 16 16" class="dd-intent-svg" aria-hidden="true"><path d="M8 3C4.2 3 1.5 8 1.5 8s2.7 5 6.5 5 6.5-5 6.5-5S11.8 3 8 3zm0 7.6A2.6 2.6 0 1 1 8 5.4a2.6 2.6 0 0 1 0 5.2zm0-3.9a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z" fill="currentColor"/></svg>';
        txt = en ? 'All Stress' : '全体压力';
      } else if (it.type === 'buff') {
        svg = '<svg viewBox="0 0 16 16" class="dd-intent-svg" aria-hidden="true"><path d="M8 1.5L2.5 3.8v4.1c0 3.3 2.3 5.8 5.5 6.6 3.2-.8 5.5-3.3 5.5-6.6V3.8L8 1.5z" fill="currentColor"/></svg>';
        const _isUlt = Boolean(u.bossTelegraph || u.bossChargeArmed || (it.skillName && /蓄|大|充|毁|狂|charge|ult/i.test(String(it.skillName))));
        txt = _isUlt ? (en ? '⚠️ ULT CHARGING' : '⚠️ 大招蓄力') : (en ? 'Self Guard' : '自身护甲');
      } else {
        svg = '<svg viewBox="0 0 16 16" class="dd-intent-svg" aria-hidden="true"><path d="M8 1.5l5.5 3.2v6.6L8 14.5l-5.5-3.2V4.7L8 1.5zm0 2.6L5 5.8v3.4l3 1.7 3-1.7V5.8L8 4.1z" fill="currentColor"/></svg>';
        txt = en ? 'All Curse' : '全体诅咒';
      }
      const _aliveH = (combat && Array.isArray(combat.heroes)) ? combat.heroes.filter(h => h && !h.dead) : [];
      const _minTargetHp = _aliveH.length ? Math.min(..._aliveH.map(h => Math.max(1, h.hp || h.maxHp || 40))) : 40;
      const _isLethalSurge = Boolean(
        ((it.type === 'attack' || it.type === 'aoe') && (Number(it.estDmg) || 0) >= _minTargetHp * 0.4) ||
        it.type === 'buff' || u.bossTelegraph || u.bossChargeArmed
      );
      if (_isLethalSurge) cls += ' intent-lethal-surge';
      const tip = (window.DDCombat && typeof DDCombat.formatEnemyIntentText === 'function')
        ? DDCombat.formatEnemyIntentText(u, en) : '';
      return `<div class="${cls}" title="${escapeHtml(tip)}" data-intent-type="${escapeHtml(it.type || 'attack')}"${_isLethalSurge ? ' data-lethal-surge="1"' : ''}>${svg}<span class="dd-intent-txt">${escapeHtml(txt)}</span></div>`;
    }

    function renderEnemyBreakBadgeHtml(u) {
      if (!u || u.side === 'hero' || u.dead || u.isCorpse || !(u.breakShieldMax > 0)) return '';
      const en = isEn();
      if (u.isBroken) {
        return `<span class="dd-break-badge is-broken" title="${escapeHtml(en ? 'BROKEN: Action Interrupted · +25% DMG Taken' : '破防状态：行动打断 · 受伤害 +25%')}">${en ? 'BRK' : '破'}</span>`;
      }
      const left = Math.max(0, Number(u.breakShield) || 0);
      const tip = en
        ? `Break Shield ${left}/${u.breakShieldMax}: Hit weakness, elemental reaction, crit, or control to break!`
        : `架势盾 ${left}/${u.breakShieldMax}：命中弱点/元素反应/暴击/控制可破防！`;
      return `<span class="dd-break-badge" title="${escapeHtml(tip)}" data-break-left="${left}"><svg viewBox="0 0 14 14" class="dd-break-svg" aria-hidden="true"><path d="M7 1L2 3v3.8c0 2.9 2.1 5.1 5 5.9 2.9-.8 5-3 5-5.9V3L7 1z" fill="currentColor"/></svg><b>${left}</b></span>`;
    }

    function unitHtml(u, isHero) {
      const mh = isHero ? (u.maxHp || getHeroMaxHp(u)) : (u.maxHp || (u.stats && u.stats.maxHp) || 40);
      const hpPct = Math.max(0, Math.min(100, Math.round((u.hp / Math.max(1, mh)) * 100)));
      const st = u.stress || 0;
      const sz = Math.min(4, u.size || 1);
      let cls = `dd-unit ${isHero ? 'hero-unit' : 'enemy-unit'}`;
      if (sz >= 2) cls += ` span-${sz}`;
      if (u.tier === 'boss') {
        cls += ' boss-unit';
        if ((u.phase || 1) >= 2) cls += ' boss-phase2';
      }
      if (!isHero && !u.dead && !u.isCorpse) {
        const arch = u.archetype || '';
        if (arch === 'stress_caster' || arch === 'hex_controller' || arch === 'priest_buffer') cls += ' enemy-arch-hover';
        else if (arch === 'skirmisher_bleed' || arch === 'lifesteal_stalker' || arch === 'ranged_marksman') cls += ' enemy-arch-stalk';
        else if (arch === 'colossus_juggernaut' || arch === 'vanguard_tank' || arch === 'apex_boss' || u.tier === 'boss') cls += ' enemy-arch-colossus';
        else cls += ' enemy-arch-prowl';
      }
      if (u.isCorpse) cls += ' corpse';
      const _ddoorWrapCls = (u.deathsDoor && !u.dead) ? ' ddoor-tremble' : '';
      if (u.resolveState && u.resolveState.type === 'virtue') cls += ' dd-virtue-aura';
      if (u.resolveState && u.resolveState.type === 'affliction') cls += ' dd-afflict-aura';
      if (activeActor && activeActor.uid === u.uid) cls += ' active-turn';
      if (isHero && inspectHeroUid === u.uid) cls += ' selected-inspect';

      if (!u.dead && !u.isCorpse) {
        if (hpPct <= 15 || u.deathsDoor) cls += ' hp-critical hp-low';
        else if (hpPct <= 35) cls += ' hp-low';
      }
      let arrow = '';
      if (combat && combat.status === 'ongoing' && selSkill) {
        if (isHero && !u.dead && DDCombat.unitCoversAnyRank(u, selSkill.fromRanks)) {
          cls += ' rank-cast-valid';
        }
        if (!isSupSel && !isHero && !u.dead && DDCombat.unitCoversAnyRank(u, selSkill.targetRanks)) {
          cls += ' targetable'; arrow = '<div class="target-arrow enemy">▼</div>';
        } else if (isSupSel && isHero && !u.dead && (selSkill.targetScope !== 'self' || (activeActor && u.uid === activeActor.uid))) {
          cls += ' ally-targetable'; arrow = '<div class="target-arrow ally">▼</div>';
        }
      }
      let stressHtml = '';
      if (isHero) {
        let p = '';
        for (let i = 1; i <= 10; i++) p += `<span class="spip ${st >= 100 + i * 10 ? 'over' : (st >= i * 10 ? 'filled' : '')}"></span>`;
        const stHighCls = st >= 70 ? 'stress-high stress-crit' : 'stress-quiet';
        const crackIco = st >= 70 ? '<span class="dd-stress-crack" aria-hidden="true">⚡</span>' : '';
        stressHtml = `<div class="dd-stress-pips ${stHighCls}" data-stress="${st}">${p}${crackIco}</div>`;
      } else { stressHtml = '<div class="dd-stress-pips dd-stress-spacer" aria-hidden="true"></div>'; }
      const activeStatuses = collectUnitStatuses(u);
      if (u.stealth > 0) cls += ' has-stealth';
      if (((u.tempShield || 0) + (u.shield || 0)) > 0 && !u.dead && !u.isCorpse) cls += ' has-temp-shield';
      let auraHtml = '';
      if (activeStatuses.length > 0) {
        const primaryAura = activeStatuses[0];
        auraHtml += `<img src="${resolveVfxPath(primaryAura.vfx)}" class="unit-status-aura aura-${primaryAura.mode}" alt="${escapeHtml(isEn() ? (primaryAura.en || primaryAura.zh) : primaryAura.zh)}">`;
        const secondaryAura = activeStatuses.find((s, idx) => idx > 0 && s.mode !== primaryAura.mode);
        if (secondaryAura) {
          auraHtml += `<img src="${resolveVfxPath(secondaryAura.vfx)}" class="unit-status-aura aura-${secondaryAura.mode}" alt="${escapeHtml(isEn() ? (secondaryAura.en || secondaryAura.zh) : secondaryAura.zh)}">`;
        }
      }
      const buildHpPreviewParts = (u, isTargetEnemy) => {
        if (!isTargetEnemy || !combat || combat.status !== 'ongoing' || !activeActor || !selSkill || isSupSel || !window.DDCombat || typeof DDCombat.previewSkillImpact !== 'function') {
          return { barHtml: '', tagHtml: '', preview: null };
        }
        const pv = DDCombat.previewSkillImpact(combat, activeActor, selSkill, u);
        if (!pv) return { barHtml: '', tagHtml: '', preview: null };
        const mh = Math.max(1, u.maxHp || 1);
        const curPct = Math.max(0, Math.min(100, (u.hp / mh) * 100));
        const postMinPct = Math.max(0, Math.min(curPct, (pv.postHpMin / mh) * 100));
        const lossW = Math.max(0, curPct - postMinPct);
        const barHtml = lossW > 0
          ? `<div class="dd-hp-preview-loss${pv.lethalGuaranteed ? ' is-lethal' : ''}" style="left:${postMinPct.toFixed(1)}%;width:${lossW.toFixed(1)}%"></div>`
          : '';
        const dmgTxt = pv.minDmg === pv.maxDmg ? `-${pv.minDmg}` : `-${pv.minDmg}~${pv.maxDmg}`;
        let label = dmgTxt;
        if (pv.lethalGuaranteed) label = isEn() ? `💀 Lethal (${dmgTxt})` : `💀 斩杀 ${dmgTxt}`;
        else if (pv.lethalPossible) label = isEn() ? `💀 Kill? ${dmgTxt}` : `💀 可斩 ${dmgTxt}`;
        if (pv.shieldAbsorb > 0) label += ` 🛡️${pv.shieldAbsorb}`;
        if (pv.dotDmg > 0) label += isEn() ? ` +${pv.dotDmg}/rd` : ` +${pv.dotDmg}/回`;
        if (pv.reactionName) label += ` ⚡${escapeHtml(pv.reactionName)}`;
        const brkSt = getEnemyBreakPreviewState(u, selSkill);
        if (brkSt === 2) label += isEn() ? ' 💥BREAK!' : ' 💥破防!';
        else if (brkSt === 1) label += isEn() ? ' ⚡WK' : ' ⚡弱点';
        const tagCls = (pv.lethalGuaranteed ? ' is-lethal' : (pv.lethalPossible ? ' is-possible' : '')) + (brkSt === 2 ? ' is-break-ready' : '');
        const tagHtml = `<div class="dd-hp-preview-tag${tagCls}" data-preview-min="${pv.minDmg}" data-preview-max="${pv.maxDmg}" data-break-preview="${brkSt}">${label}</div>`;
        return { barHtml, tagHtml, preview: pv };
      };

      const visibleStatuses = activeStatuses.slice(0, 3);
      const overflowCount = activeStatuses.length - visibleStatuses.length;
      const statusBadgesHtml = visibleStatuses.map(s => {
        const lbl = isEn() ? s.en : s.zh;
        const cntTag = s.cnt > 0 ? `<span class="st-cnt">${s.cnt}</span>` : '';
        const ic = s.icon ? `<span class="st-emoji-ic">${s.icon}</span>` : (s.vfx ? `<img src="${resolveVfxPath(s.vfx)}" alt="${lbl}" onerror="this.outerHTML='<span class=st-emoji-ic>★</span>'">` : '<span class="st-emoji-ic">★</span>'); const ds = isEn() ? (s.descEn || '') : (s.descZh || ''); return `<span class="st-vfx-badge st-${s.tone}" data-st-label="${lbl}${s.cnt > 0 ? ' (' + s.cnt + ')' : ''}" data-st-desc="${ds}" title="${lbl}${ds ? '：' + ds : ''}">${ic}${cntTag}</span>`;
      }).join('') + (overflowCount > 0 ? `<span class="st-vfx-more" title="${activeStatuses.slice(3).map(s => isEn() ? s.en : s.zh).join(' / ')}">+${overflowCount}</span>` : '');

      const intentPillHtml = (!isHero && !u.dead && !u.isCorpse) ? renderEnemyIntentPillHtml(u) : '';
      const breakBadgeHtml = (!isHero && !u.dead && !u.isCorpse) ? renderEnemyBreakBadgeHtml(u) : '';
      const hasStCls = visibleStatuses.length > 0 ? ' has-statuses' : '';
      return `<div class="${cls}" data-unit-uid="${u.uid}">${arrow}<div class="unit-sprite-wrap${_ddoorWrapCls}${hasStCls}">${intentPillHtml}<div class="unit-statuses">${statusBadgesHtml}</div>${!isHero && !u.isCorpse ? '<div class="enemy-backdrop-glow" aria-hidden="true"></div>' : ''}${auraHtml}${(isHero && !u.isCorpse && window.DDChibiSvg) ? window.DDChibiSvg.renderHeroSvg(u) : `<img src="${u.isCorpse ? resolvePropPath('prop_corpse') : escapeHtml(u.sprite)}" class="unit-sprite" alt="${escapeHtml(u.zh_name)}">`}</div><div class="unit-pedestal"></div>${(() => { const _pv = buildHpPreviewParts(u, cls.includes('targetable') && !isHero); return `<div class="unit-bars">${_pv.tagHtml}<div class="u-name-tag">${escapeHtml(isEn() ? (u.en_name || u.zh_name) : u.zh_name)}</div><div class="dd-hp-row">${breakBadgeHtml}<div class="dd-hp-bar"><div class="dd-hp-trail" style="width:${hpPct}%"></div><div class="dd-hp-fill" style="width:${hpPct}%"></div>${_pv.barHtml}</div>${(!u.dead && !u.isCorpse && hpPct <= 35) ? `<span class="dd-hp-crit-num">${(hpPct <= 15 || u.deathsDoor) ? '<span class="dd-hp-dd-ico" aria-hidden="true">💀</span>' : ''}${Math.max(0, Math.round(u.hp))}</span>` : ''}</div>${stressHtml}</div>`; })()}<div class="unit-footer-badges">${(!isHero && Array.isArray(u.affixes) && u.affixes.length && window.DDCombat && DDCombat.DD_ENEMY_AFFIXES) ? `<div class="enemy-affix-row">${u.affixes.map(aid => { const af = DDCombat.DD_ENEMY_AFFIXES[aid]; return af ? `<span class="enemy-affix-badge" title="${escapeHtml(af.desc)}">${af.icon}${escapeHtml(isEn() ? af.en : af.zh)}</span>` : ''; }).join('')}</div>` : ''}${isHero && window.DDCombatTooltip && window.DDCombatTooltip.renderHeroSignatureBadgeHtml ? `<div class="u-sig-mech-row">${window.DDCombatTooltip.renderHeroSignatureBadgeHtml(u, combat, isEn())}</div>` : ''}${(window.DDBattlefieldPrimitives && combat) ? `<div class="u-bf-prim-row">` + (window.DDBattlefieldPrimitives.renderTileZoneBadgeHtml(combat, isHero ? 'hero' : 'enemy', u.rank) || '') + (window.DDBattlefieldPrimitives.renderUnitStanceBadgeHtml(u) || '') + (window.DDBattlefieldPrimitives.renderDelayedBombsBadgeHtml(u) || '') + (window.DDBattlefieldPrimitives.renderUnitLinksBadgeHtml(combat, u) || '') + `</div>` : ''}</div></div>`;
    }

    const heroes = combat
      ? combat.heroes.filter(u => !u.dead).sort((a, b) => b.rank - a.rank)
      : G.partyUids.map((uid, idx) => { const h = G.roster.find(x => x.uid === uid); return h ? Object.assign({ rank: idx + 1, maxHp: getHeroMaxHp(h) }, h) : null; }).filter(Boolean).sort((a, b) => b.rank - a.rank);
    const patchFormationInPlace = (container, units, isHeroSide) => {
      const existing = Array.from(container.children);
      const _curLang = G.lang || 'zh';
      const sameOrder = container.dataset.lang === _curLang && existing.length === units.length && existing.every((el, idx) =>
        el.dataset && el.dataset.unitUid === units[idx].uid &&
        el.classList.contains('corpse') === Boolean(units[idx].isCorpse)
      );
      if (!sameOrder) {
        container.dataset.lang = _curLang;
        container.innerHTML = units.map(u => unitHtml(u, isHeroSide)).join('');
        return;
      }
      units.forEach((u, idx) => {
        const el = existing[idx];
        const mh = u.maxHp || getHeroMaxHp(u) || 1;
        const hpPct = Math.max(0, Math.min(100, Math.round((u.hp / Math.max(1, mh)) * 100)));
        const fill = el.querySelector('.dd-hp-fill');
        const trail = el.querySelector('.dd-hp-trail');
        if (fill) fill.style.width = `${hpPct}%`;
        if (trail) trail.style.width = `${hpPct}%`;
        const isActive = Boolean(combat && combat.status === 'ongoing' && activeActor && activeActor.uid === u.uid);
        el.classList.toggle('active-turn', isActive);
        el.classList.remove('ddoor-tremble');
        const _ddSw = el.querySelector('.unit-sprite-wrap');
        if (_ddSw) {
          _ddSw.classList.toggle('ddoor-tremble', Boolean(u.deathsDoor && !u.dead));
          if (!u.dead && !u.isCorpse && !el.classList.contains('clash-attacker') && !el.classList.contains('clash-target') && !_ddSw.classList.contains('dd-keypose-active')) {
            if (el.style && el.style.opacity && el.style.opacity !== '1') el.style.opacity = '';
            if (el.style && el.style.visibility === 'hidden') el.style.visibility = '';
            if (_ddSw.style && _ddSw.style.opacity === '0') _ddSw.style.opacity = '';
            const _sImgs = _ddSw.querySelectorAll('img:not(.dd-rig-keypose-overlay):not(.dd-rig-walk-frame)');
            for (let _si = 0; _si < _sImgs.length; _si++) {
              if (_sImgs[_si].style && _sImgs[_si].style.opacity === '0') _sImgs[_si].style.opacity = '';
              if (_sImgs[_si].style && _sImgs[_si].style.visibility === 'hidden') _sImgs[_si].style.visibility = '';
            }
          }
        }
        el.classList.toggle('has-stealth', Boolean(u.stealth > 0));
        el.classList.toggle('dd-virtue-aura', Boolean(u.resolveState && u.resolveState.type === 'virtue'));
        el.classList.toggle('dd-afflict-aura', Boolean(u.resolveState && u.resolveState.type === 'affliction'));
        el.classList.toggle('boss-phase2', Boolean(u.tier === 'boss' && (u.phase || 1) >= 2));
        el.classList.toggle('selected-inspect', Boolean(isHeroSide && inspectHeroUid === u.uid));
        const inOngoing = Boolean(combat && combat.status === 'ongoing' && selSkill);
        const isEnTarget = Boolean(inOngoing && !isSupSel && !isHeroSide && !u.dead && DDCombat.unitCoversAnyRank(u, selSkill.targetRanks));
        const isAlTarget = Boolean(inOngoing && isSupSel && isHeroSide && !u.dead && (selSkill.targetScope !== 'self' || (activeActor && u.uid === activeActor.uid)));
        const isLowHp = !u.dead && !u.isCorpse && hpPct <= 35;
        const isCritHp = !u.dead && !u.isCorpse && (hpPct <= 15 || Boolean(u.deathsDoor));
        el.classList.toggle('hp-low', isLowHp);
        el.classList.toggle('hp-critical', isCritHp);
        const _hpRowEl = el.querySelector('.dd-hp-row');
        if (_hpRowEl) {
          let _critNum = _hpRowEl.querySelector('.dd-hp-crit-num');
          if (isLowHp) {
            const _hHtml = `${isCritHp ? '<span class="dd-hp-dd-ico" aria-hidden="true">💀</span>' : ''}${Math.max(0, Math.round(u.hp))}`;
            if (!_critNum) { _hpRowEl.insertAdjacentHTML('beforeend', `<span class="dd-hp-crit-num">${_hHtml}</span>`); }
            else if (_critNum.innerHTML !== _hHtml) { _critNum.innerHTML = _hHtml; }
          } else if (_critNum) {
            _critNum.remove();
          }
        }
        const _stEl = el.querySelector('.dd-stress-pips');
        if (_stEl && isHeroSide) {
          const _stV = u.stress || 0;
          _stEl.classList.toggle('stress-high', _stV >= 70);
          _stEl.classList.toggle('stress-crit', _stV >= 70);
          _stEl.classList.toggle('stress-quiet', _stV < 70);
          const _crk = _stEl.querySelector('.dd-stress-crack');
          if (_stV >= 70 && !_crk) _stEl.insertAdjacentHTML('beforeend', '<span class="dd-stress-crack" aria-hidden="true">⚡</span>');
          else if (_stV < 70 && _crk) _crk.remove();
        }
        const isRankCastValid = Boolean(inOngoing && isHeroSide && !u.dead && DDCombat.unitCoversAnyRank(u, selSkill.fromRanks));
        el.classList.toggle('rank-cast-valid', isRankCastValid);
        el.classList.toggle('targetable', isEnTarget);
        el.classList.toggle('ally-targetable', isAlTarget);
        if (isEnTarget || isAlTarget) {
          el.setAttribute('role', 'button');
          el.setAttribute('tabindex', '0');
        } else {
          el.removeAttribute('role');
          el.removeAttribute('tabindex');
        }
        const existingArrow = el.querySelector('.target-arrow');
        if (isEnTarget || isAlTarget) {
          const arrowCls = isEnTarget ? 'target-arrow enemy' : 'target-arrow ally';
          if (!existingArrow) el.insertAdjacentHTML('afterbegin', `<div class="${arrowCls}">▼</div>`);
          else { existingArrow.className = arrowCls; existingArrow.textContent = '▼'; }
        } else if (existingArrow) {
          existingArrow.remove();
        }
        const _hpBar = el.querySelector('.dd-hp-bar');
        const _uBars = el.querySelector('.unit-bars');
        if (_hpBar) _hpBar.querySelectorAll('.dd-hp-preview-loss').forEach(n => n.remove());
        if (_uBars) _uBars.querySelectorAll('.dd-hp-preview-tag').forEach(n => n.remove());
        if (isEnTarget && !isHeroSide && activeActor && selSkill && !isSupSel && window.DDCombat && typeof DDCombat.previewSkillImpact === 'function') {
          const _pv = DDCombat.previewSkillImpact(combat, activeActor, selSkill, u);
          if (_pv && _hpBar && _uBars) {
            const _mh = Math.max(1, u.maxHp || 1);
            const _curP = Math.max(0, Math.min(100, (u.hp / _mh) * 100));
            const _postP = Math.max(0, Math.min(_curP, (_pv.postHpMin / _mh) * 100));
            const _lossW = Math.max(0, _curP - _postP);
            if (_lossW > 0) _hpBar.insertAdjacentHTML('beforeend', `<div class="dd-hp-preview-loss${_pv.lethalGuaranteed ? ' is-lethal' : ''}" style="left:${_postP.toFixed(1)}%;width:${_lossW.toFixed(1)}%"></div>`);
            const _dmgTxt = _pv.minDmg === _pv.maxDmg ? `-${_pv.minDmg}` : `-${_pv.minDmg}~${_pv.maxDmg}`;
            let _lbl = _dmgTxt;
            if (_pv.lethalGuaranteed) _lbl = isEn() ? `💀 Lethal (${_dmgTxt})` : `💀 斩杀 ${_dmgTxt}`;
            else if (_pv.lethalPossible) _lbl = isEn() ? `💀 Kill? ${_dmgTxt}` : `💀 可斩 ${_dmgTxt}`;
            if (_pv.shieldAbsorb > 0) _lbl += ` 🛡️${_pv.shieldAbsorb}`;
            if (_pv.dotDmg > 0) _lbl += isEn() ? ` +${_pv.dotDmg}/rd` : ` +${_pv.dotDmg}/回`;
            if (_pv.reactionName) _lbl += ` ⚡${escapeHtml(_pv.reactionName)}`;
            const _brkSt = getEnemyBreakPreviewState(u, selSkill);
            if (_brkSt === 2) _lbl += isEn() ? ' 💥BREAK!' : ' 💥破防!';
            else if (_brkSt === 1) _lbl += isEn() ? ' ⚡WK' : ' ⚡弱点';
            const _tCls = (_pv.lethalGuaranteed ? ' is-lethal' : (_pv.lethalPossible ? ' is-possible' : '')) + (_brkSt === 2 ? ' is-break-ready' : '');
            _uBars.insertAdjacentHTML('afterbegin', `<div class="dd-hp-preview-tag${_tCls}" data-preview-min="${_pv.minDmg}" data-preview-max="${_pv.maxDmg}" data-break-preview="${_brkSt}">${_lbl}</div>`);
          }
        }
        if (isHeroSide) {
          const sigEl = el.querySelector('.u-sig-mech-row');
          if (sigEl && window.DDCombatTooltip && window.DDCombatTooltip.renderHeroSignatureBadgeHtml) sigEl.innerHTML = window.DDCombatTooltip.renderHeroSignatureBadgeHtml(u, combat, isEn());
          const pipsEl = el.querySelector('.dd-stress-pips');
          if (pipsEl) {
            const st = u.stress || 0;
            pipsEl.classList.toggle('stress-crit', st >= 80);
            const pips = pipsEl.children;
            for (let pi = 0; pi < pips.length; pi++) {
              const i1 = pi + 1;
              pips[pi].className = 'spip ' + (st >= 100 + i1 * 10 ? 'over' : (st >= i1 * 10 ? 'filled' : ''));
            }
          }
        }
                const bfpEl = el.querySelector('.u-bf-prim-row');
        if (bfpEl && window.DDBattlefieldPrimitives && combat) {
          bfpEl.innerHTML =
            (window.DDBattlefieldPrimitives.renderTileZoneBadgeHtml(combat, isHeroSide ? 'hero' : 'enemy', u.rank) || '') +
            (window.DDBattlefieldPrimitives.renderUnitStanceBadgeHtml(u) || '') +
            (window.DDBattlefieldPrimitives.renderDelayedBombsBadgeHtml(u) || '') +
            (window.DDBattlefieldPrimitives.renderUnitLinksBadgeHtml(combat, u) || '');
        }
        const activeStatuses = collectUnitStatuses(u);
        const _swForIntent = el.querySelector('.unit-sprite-wrap');
        if (_swForIntent) {
          _swForIntent.classList.toggle('has-statuses', activeStatuses.length > 0);
          if (!isHeroSide) {
            const _oldInt = _swForIntent.querySelector('.dd-intent-pill');
            const _intSig = u.nextIntent ? `${isEn() ? 1 : 0}|${u.nextIntent.type}|${u.nextIntent.estDmg}|${u.nextIntent.isBroken ? 1 : 0}` : '';
            if (el.dataset.intSig !== _intSig) {
              el.dataset.intSig = _intSig;
              if (_oldInt) _oldInt.remove();
              const _newIntHtml = renderEnemyIntentPillHtml(u);
              if (_newIntHtml) _swForIntent.insertAdjacentHTML('afterbegin', _newIntHtml);
            }
          }
        }
        if (!isHeroSide) {
          const _hpRow = el.querySelector('.dd-hp-row');
          if (_hpRow) {
            const _brkSig = `${isEn() ? 1 : 0}|${u.breakShieldMax || 0}|${u.breakShield || 0}|${u.isBroken ? 1 : 0}`;
            if (el.dataset.brkSig !== _brkSig) {
              el.dataset.brkSig = _brkSig;
              const _oldBrk = _hpRow.querySelector('.dd-break-badge');
              if (_oldBrk) _oldBrk.remove();
              const _newBrkHtml = renderEnemyBreakBadgeHtml(u);
              if (_newBrkHtml) _hpRow.insertAdjacentHTML('afterbegin', _newBrkHtml);
            }
          }
        }
        const stSig = (isEn() ? '1' : '0') + '|' + activeStatuses.map(s => `${s.vfx}:${s.cnt}:${s.mode}:${s.tone}`).join(',');
        if (el.dataset.stSig === stSig) return;
        el.dataset.stSig = stSig;
        const stBox = el.querySelector('.unit-statuses');
        if (stBox) {
          const vis = activeStatuses.slice(0, 4);
          const ov = activeStatuses.length - vis.length;
          stBox.innerHTML = vis.map(s => {
            const lbl = isEn() ? s.en : s.zh;
            const cntTag = s.cnt > 0 ? `<span class="st-cnt">${s.cnt}</span>` : '';
            return `<span class="st-vfx-badge st-${s.tone}" title="${lbl}${s.cnt > 0 ? ' (' + s.cnt + ')' : ''}"><img src="${resolveVfxPath(s.vfx)}" alt="${lbl}">${cntTag}</span>`;
          }).join('') + (ov > 0 ? `<span class="st-vfx-more">+${ov}</span>` : '');
        }
        const wrap = el.querySelector('.unit-sprite-wrap');
        if (wrap) {
          wrap.querySelectorAll('.unit-status-aura').forEach(a => a.remove());
          if (activeStatuses.length > 0) {
            const primaryAura = activeStatuses[0];
            wrap.insertAdjacentHTML('afterbegin', `<img src="${resolveVfxPath(primaryAura.vfx)}" class="unit-status-aura aura-${primaryAura.mode}" alt="${escapeHtml(isEn() ? (primaryAura.en || primaryAura.zh) : primaryAura.zh)}">`);
            const secondaryAura = activeStatuses.find((s, sIdx) => sIdx > 0 && s.mode !== primaryAura.mode);
            if (secondaryAura) {
              wrap.insertAdjacentHTML('afterbegin', `<img src="${resolveVfxPath(secondaryAura.vfx)}" class="unit-status-aura aura-${secondaryAura.mode}" alt="${escapeHtml(isEn() ? (secondaryAura.en || secondaryAura.zh) : secondaryAura.zh)}">`);
            }
          }
        }
      });
    };
    patchFormationInPlace(heroEl, heroes, true); if (window.DDEvents) DDEvents.emit('stage:rendered', { heroEl });

    if (window.DDTurnOrderStatusUX && typeof window.DDTurnOrderStatusUX.renderTurnOrderStrip === 'function') window.DDTurnOrderStatusUX.renderTurnOrderStrip(combat);
    const bossWrap = document.getElementById('bossHpBarWrap');
    if (combat && combat.status === 'ongoing') {
      const aliveEnemies = combat.enemies.filter(u => !u.dead).sort((a, b) => a.rank - b.rank);
      patchFormationInPlace(enemyEl, aliveEnemies, false);
      const bossU = combat.enemies.find(u => !u.dead && !u.isCorpse && u.tier === 'boss');
      if (bossWrap && bossU) {
        bossWrap.classList.remove('hidden');
        const _bossDispName = isEn() ? (bossU.en_name || bossU.zh_name) : bossU.zh_name;
        const _bossPhaseTag = (bossU.phase || 1) >= 2 ? (isEn() ? ' [P2]' : '【二阶段】') : '';
        document.getElementById('bossHpName').textContent = `👑 ${_bossDispName}${_bossPhaseTag}`;
        const _bossBrkTxt = (bossU.breakShieldMax > 0) ? (bossU.isBroken ? (isEn() ? ' · 💥BREAK!' : ' · 💥破防!') : ` · 🛡️${bossU.breakShield}/${bossU.breakShieldMax}`) : '';
        document.getElementById('bossHpVal').textContent = `${bossU.hp} / ${bossU.maxHp}${_bossBrkTxt}`;
        const _bPct = Math.max(0, Math.min(100, Math.round((bossU.hp / Math.max(1, bossU.maxHp)) * 100)));
        const _bFill = document.getElementById('bossHpFill');
        _bFill.style.width = `${_bPct}%`;
        const _bTrack = _bFill.parentElement;
        if (_bTrack) _bTrack.querySelectorAll('.dd-hp-preview-loss').forEach(n => n.remove());
        const _oldBTag = document.getElementById('bossHpPreviewTag');
        if (_oldBTag) _oldBTag.remove();
        const _bossTargetable = Boolean(activeActor && selSkill && !isSupSel && DDCombat.unitCoversAnyRank(bossU, selSkill.targetRanks) && typeof DDCombat.previewSkillImpact === 'function');
        if (_bossTargetable) {
          const _bpv = DDCombat.previewSkillImpact(combat, activeActor, selSkill, bossU);
          if (_bpv) {
            const _bmh = Math.max(1, bossU.maxHp || 1);
            const _bCur = Math.max(0, Math.min(100, (bossU.hp / _bmh) * 100));
            const _bPost = Math.max(0, Math.min(_bCur, (_bpv.postHpMin / _bmh) * 100));
            const _bLoss = Math.max(0, _bCur - _bPost);
            if (_bTrack && _bLoss > 0) {
              _bTrack.insertAdjacentHTML('beforeend', `<div class="dd-hp-preview-loss${_bpv.lethalGuaranteed ? ' is-lethal' : ''}" style="left:${_bPost.toFixed(1)}%;width:${_bLoss.toFixed(1)}%"></div>`);
            }
            const _bDmgTxt = _bpv.minDmg === _bpv.maxDmg ? `-${_bpv.minDmg}` : `-${_bpv.minDmg}~${_bpv.maxDmg}`;
            let _bLbl = _bpv.lethalGuaranteed ? (isEn() ? `💀 Lethal ${_bDmgTxt}` : `💀 斩杀 ${_bDmgTxt}`) : (_bpv.lethalPossible ? (isEn() ? `💀 Kill? ${_bDmgTxt}` : `💀 可斩 ${_bDmgTxt}`) : _bDmgTxt);
            const _bBrkSt = getEnemyBreakPreviewState(bossU, selSkill);
            if (_bBrkSt === 2) _bLbl += isEn() ? ' 💥BREAK!' : ' 💥破防!';
            else if (_bBrkSt === 1) _bLbl += isEn() ? ' ⚡WK' : ' ⚡弱点';
            const _bValEl = document.getElementById('bossHpVal');
            if (_bValEl) _bValEl.insertAdjacentHTML('afterend', `<span id="bossHpPreviewTag" class="dd-boss-hp-preview-tag${_bpv.lethalGuaranteed ? ' is-lethal' : ''}${_bBrkSt === 2 ? ' is-break-ready' : ''}" data-break-preview="${_bBrkSt}">${_bLbl}</span>`);
          }
        }
      } else if (bossWrap) { bossWrap.classList.add('hidden'); }
      try { const _staleOv = document.getElementById('ddSettlementOverlay'); if (_staleOv && _staleOv.parentNode) _staleOv.parentNode.removeChild(_staleOv); if (document.body) document.body.classList.remove('dd-settlement-open'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    } else {
      if (bossWrap) bossWrap.classList.add('hidden');
      try { const _ts2 = document.getElementById('ddTurnTacticalStrip'); if (_ts2) { _ts2.innerHTML = ''; _ts2.style.display = 'none'; } } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      const _clearHoverPopoversForSettlement = () => {
        try {
          if (window.DDCombatTooltip && typeof window.DDCombatTooltip.hideStatusPopover === 'function') window.DDCombatTooltip.hideStatusPopover(true);
          document.querySelectorAll('#ddStatusHoverPop, .dd-touch-tip, .dd-torch-intel-pop, #ddTouchTooltip').forEach(el => {
            el.classList.remove('visible', 'show', 'open');
            el.setAttribute('aria-hidden', 'true');
            el.style.display = 'none';
          });
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      };
      const _clearSettlementOverlay = () => {
        try {
          const old = document.getElementById('ddSettlementOverlay');
          if (old && old.parentNode) old.parentNode.removeChild(old);
          if (document.body) document.body.classList.remove('dd-settlement-open');
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      };
      window._ddClearSettlementOverlay = _clearSettlementOverlay;
      const _mountSettlementOverlay = (innerHtml) => {
        _clearHoverPopoversForSettlement();
        let ov = document.getElementById('ddSettlementOverlay');
        if (!ov) {
          ov = document.createElement('div');
          ov.id = 'ddSettlementOverlay';
          ov.className = 'corridor-prop-box dd-settlement-modal';
          ov.setAttribute('role', 'dialog');
          ov.setAttribute('aria-modal', 'true');
        }
        if (ov.parentNode !== document.body) document.body.appendChild(ov);
        if (document.body) document.body.classList.add('dd-settlement-open');
        ov.innerHTML = innerHtml;
        return ov;
      };
      if (combat && combat.status === 'victory') {
      try { document.querySelectorAll('.dd-r91-link-beam,.dd-r91-tile-wave,.dd-r91-stage2-burst,.dd-r91-stance-flash,.dd-r91-bomb-blast,.vfx-img-burst').forEach(el => el.remove()); const _fs = document.getElementById('ddFormulaStrip'); if (_fs) { _fs.innerHTML = ''; } } catch (_eClr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eClr); }
      const isBoss = combat._encType === 'boss';
      if (isBoss) {
        _vfxParticles.length = 0;
        const nb = document.getElementById('narrationBanner');
        if (nb) nb.classList.remove('show');
      }
      const _nbV = document.getElementById('narrationBanner'); if (_nbV) _nbV.classList.remove('show');
      enemyEl.innerHTML = '';
      const _ovV = _mountSettlementOverlay(`<div class="prop-card" style="${isBoss ? 'border:2.5px solid #ffd166;box-shadow:0 0 32px rgba(255,209,102,0.45),0 14px 36px rgba(0,0,0,0.88);' : ''}">
        <div class="prop-card-body">
          ${isBoss ? `<img class="prop-art-img" src="${resolvePropPath('prop_expedition_victory')}" style="width:240px;height:135px;border-radius:12px;border:2px solid #ffd166;" alt="victory">` : `<div class="prop-icon-big">🏆</div>`}
          <div class="prop-title">${isBoss ? (isEn() ? '👑 Boss Slain!' : '👑 区域 Boss 讨伐大捷！') : (isEn() ? 'Victory!' : '战斗大捷！')}</div>
          ${(() => {
            const gs = combat._goldSummary || { delta: 0, reasonZh: '战利品', reasonEn: 'Loot' };
            const sign = gs.delta >= 0 ? '+' : '-';
            const col = gs.delta >= 0 ? '#7ef5b8' : '#ff8a8a';
            const bg = gs.delta >= 0 ? 'rgba(126,245,184,0.14)' : 'rgba(255,138,138,0.14)';
            const bd = gs.delta >= 0 ? 'rgba(126,245,184,0.45)' : 'rgba(255,138,138,0.45)';
            return `<div class="settlement-gold-delta" data-gold-delta="${sign}${Math.abs(gs.delta)}" style="margin:6px 0 4px;padding:4px 10px;border-radius:8px;background:${bg};border:1px solid ${bd};font-size:12px;font-weight:900;color:${col};">🪙 ${sign}${Math.abs(gs.delta)}G（${isEn() ? gs.reasonEn : gs.reasonZh}）<span style="color:#d6cef2;font-weight:600;margin-left:6px;">${isEn() ? 'Total' : '当前'} ${G.gold}G</span></div>`;
          })()}
          <div class="prop-desc">${isBoss ? (isEn() ? 'Boss defeated! All loot and heirlooms have been settled back to the Hamlet!' : '首领已伏诛！全部战利品与传家宝已全额结算带回城镇！') : (isEn() ? 'Loot added to the Pending Bag (extract safely or slay the Boss to keep).' : '战利品已收入待结算袋（安全撤离或斩杀首领后带回）')}</div>
        </div>
        <div class="prop-actions"><button class="q-btn q-btn-gold" id="btnCloseVictory" style="min-height:48px;min-width:148px;">${isBoss ? (isEn() ? '🏰 Return' : '🏰 凯旋回城') : (isEn() ? '➡ Continue' : '➡ 继续探索')}</button></div>
      </div>`);
      document.getElementById('btnCloseVictory').onclick = (ev) => {
        const _bv = ev && ev.currentTarget; if (animBusy || (_bv && _bv._clicked)) return; if (_bv) { _bv._clicked = true; _bv.disabled = true; }
        _clearSettlementOverlay();
        if (window._ddWalkRaf) { cancelAnimationFrame(window._ddWalkRaf); window._ddWalkRaf = 0; }
        if (combat && !combat._settled) handleCombatFinished();
        if (isBoss) { G.exp = null; combat = null; persist(); showHamlet('secStagecoach'); }
        else { combat = null; setMobileHudCol('hudRightCol'); renderDungeonAll(); }
      };
      if (window.DDVictoryMvpSummary && typeof window.DDVictoryMvpSummary.injectVictoryCard === 'function') {
        window.DDVictoryMvpSummary.injectVictoryCard(_ovV);
      }
    } else if (combat && combat.status === 'defeat') {
      const _nbD = document.getElementById('narrationBanner'); if (_nbD) _nbD.classList.remove('show');
      try {
        document.querySelectorAll('#ddMechToastHost .dd-mech-toast, .dd-mech-toast-host .dd-mech-toast, .dd-primitive-callout, .dd-ambush-banner, #ddStoryboardBanner, #ddResonancePill, #ddOverheatPill').forEach(el => {
          if (el.id === 'ddResonancePill' || el.id === 'ddOverheatPill') el.style.display = 'none';
          else el.remove();
        });
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      enemyEl.innerHTML = '';
      const _ovD = _mountSettlementOverlay(`<div class="prop-card">
        <div class="prop-card-body">
          <div class="prop-icon-big">💀</div>
          <div class="prop-title">${isEn() ? 'Retreated' : '远征受挫'}</div>
          ${(() => {
            const gs = combat._goldSummary || { delta: 0, loot: 0, loss: 0, reasonZh: '撤退与修理损耗', reasonEn: 'Retreat & Repair' };
            const sign = gs.delta < 0 ? '-' : '+';
            const col = gs.delta < 0 ? '#ff8a8a' : '#7ef5b8';
            const bg = gs.delta < 0 ? 'rgba(255,138,138,0.14)' : 'rgba(126,245,184,0.14)';
            const bd = gs.delta < 0 ? 'rgba(255,138,138,0.45)' : 'rgba(126,245,184,0.45)';
            const salvNote = gs.loss > 0 && gs.loot > 0 ? ` · <span style="color:#7ef5b8;">+${gs.loot}G（${isEn() ? 'Salvaged' : '抢救战利品'}）</span>` : '';
            return `<div class="settlement-gold-delta" data-gold-delta="${sign}${Math.abs(gs.delta)}" style="margin:6px 0 4px;padding:4px 10px;border-radius:8px;background:${bg};border:1px solid ${bd};font-size:12px;font-weight:900;color:${col};">🪙 ${sign}${Math.abs(gs.delta)}G（${isEn() ? gs.reasonEn : gs.reasonZh}）${salvNote}<span style="color:#d6cef2;font-weight:600;margin-left:6px;">${isEn() ? 'Total' : '当前'} ${G.gold}G</span></div>`;
          })()}
        </div>
        <div class="prop-actions"><button class="q-btn q-btn-coral" id="btnDefeatReturn" style="min-height:48px;min-width:148px;">${isEn() ? '🏰 Hamlet' : '🏰 返回城镇'}</button></div>
      </div>`);
      document.getElementById('btnDefeatReturn').onclick = () => { _clearSettlementOverlay(); if (combat && !combat._settled) handleCombatFinished(); G.exp = null; combat = null; persist(); showHamlet('secStagecoach'); };
      if (window.DDCombatTacticalPreview && typeof window.DDCombatTacticalPreview.injectDefeatAdvisor === 'function') {
        window.DDCombatTacticalPreview.injectDefeatAdvisor(_ovD);
      }
      } else {
        _clearSettlementOverlay();
        renderExplorationProp(enemyEl);
      }
    }

    heroEl.querySelectorAll('.dd-unit').forEach(el => {
      el.onclick = () => {
        const uid = el.dataset.unitUid;
        if (combat && combat.status === 'ongoing' && el.classList.contains('ally-targetable') && activeActor && selSkill && !animBusy) {
          selectedSkillId = null;
          armedAoeSkillId = null;
          executeSingleStepAnimated({ action: 'skill', skill: selSkill, targetUid: uid }, () => runUntilHeroTurnAnimated());
          return;
        }
        inspectHeroUid = uid;
        renderDungeonAll();
      };
      el.ondblclick = () => {
        const uObj = heroes.find(x => x.uid === el.dataset.unitUid);
        if (uObj) openUnitDetailModal(uObj);
      };
    });
    enemyEl.querySelectorAll('.dd-unit').forEach(el => {
      el.onclick = () => {
        const uid = el.dataset.unitUid;
        if (el.classList.contains('targetable') && activeActor && selSkill && !animBusy) {
          selectedSkillId = null;
          armedAoeSkillId = null;
          executeSingleStepAnimated({ action: 'skill', skill: selSkill, targetUid: uid }, () => runUntilHeroTurnAnimated());
          return;
        }
        if (combat && combat.status === 'ongoing' && activeActor && selSkill && !animBusy) {
          const msg = isEn() ? 'Invalid target — select a highlighted target first' : '该目标不在射程内，请先选上方高亮合法目标';
          const descEl = document.getElementById('hudSkillDesc');
          if (descEl) { const _skN = isEn() ? (selSkill.en_name || selSkill.en || selSkill.nameEn || selSkill.name) : selSkill.name; const _skD = isEn() ? (selSkill.en_desc || selSkill.descEn || selSkill.enDesc || selSkill.desc || '') : (selSkill.desc || ''); descEl.innerHTML = `<span><b style="color:var(--gold-hi)">${escapeHtml(_skN)}</b>${isEn() ? ': ' : '：'}${window.DDFormatSkillDescHtml ? window.DDFormatSkillDescHtml(_skD) : escapeHtml(_skD)}</span><span style="color:#ff99ac;white-space:nowrap">⚠️ ${msg}</span>`; }
          showBanner(`${msg}`, true);
          return;
        }
        const eObj = combat && combat.enemies.find(x => x.uid === uid);
        if (eObj && !eObj.isCorpse) openUnitDetailModal(eObj);
      };
    });
    const mwf = document.getElementById('mobileWalkFloat');
    if (mwf) {
      const _hasInteractiveProp = !!document.querySelector('#enemyFormation .prop-card .prop-actions button');
      const _inCamp = !!(G.exp && G.exp.activeCamp);
      mwf.classList.toggle('show-mobile', !(combat && combat.status === 'ongoing') && !_inCamp && !_hasInteractiveProp);
    }
  }

  function renderExplorationProp(container) { try { const _fs = document.getElementById('ddFormulaStrip'); if (_fs) { _fs.innerHTML = ''; } } catch (_eF) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eF); }
    const exp = G.exp, map = exp.map;
    if (map.inRoom) {
      const room = map.rooms[map.roomId];
      const links = getAdjacentLinks(map, room.id);
      if (exp.activeCamp && window.DDSystems) {
        const ac = exp.activeCamp;
        container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card" style="max-width:620px;width:96%;">
          <img class="prop-art-img" src="${resolvePropPath('prop_camp')}" alt="camp" style="width:74px;height:74px;">
          <div class="prop-title">${isEn() ? `🏕️ Campfire · Respite: ${ac.points} / 12 ${ac.guarded ? '· 👁️ Night Watch Active' : '· ⚠️ Unguarded (35% Ambush)'}` : `🏕️ 篝火扎营 · 剩余休整点：${ac.points} / 12 ${ac.guarded ? '· 👁️ 已守夜防伏击' : '· ⚠️ 未守夜(35%夜袭)'}`}</div>
          <div class="prop-lore">${isEn() ? '"Crackling flames hold back the watching dark. Spend your 12 Respite Points wisely — without a watch, claws strike in the night."' : '“跃动的柴火暂时逼退了石墙外窥伺的阴影。分配这来之不易的 12 点休整时光——若无人守夜，黑夜中的利爪随时可能扑来。”'}</div>
          <div class="camp-skill-grid">
            ${DDSystems.DD_CAMP_SKILLS.map(sk => {
              const used = ac.used.includes(sk.id);
              const dis = used || ac.points < sk.cost;
              const _skName = isEn() ? (sk.en || sk.zh) : sk.zh;
              const _skDesc = isEn() ? (sk.descEn || sk.desc || '') : (sk.desc || '');
              return `<button class="camp-skill-btn" data-camp-sk="${sk.id}" ${dis ? 'disabled' : ''}>
                <div style="font-weight:900;color:#ffe799;">${sk.icon} ${_skName}${isEn() ? ` (${sk.cost} pts)` : `（${sk.cost}点）`}${used ? ' ✅' : ''}</div>
                <div style="opacity:.94;margin-top:3px;font-size:12.5px;line-height:1.48;">${isEn() ? escapeHtml(_skDesc) : (window.DDFormatSkillDescHtml ? window.DDFormatSkillDescHtml(_skDesc) : escapeHtml(_skDesc))}</div>
              </button>`;
            }).join('')}
          </div>
          <div class="prop-actions">
            <button class="q-btn q-btn-gold" id="btnFinishCamp">${isEn() ? '🌙 Finish Camp & Continue' : '🌙 结束扎营并入睡，继续前进'}</button>
          </div>
        </div></div>`;
        container.querySelectorAll('[data-camp-sk]').forEach(btn => {
          btn.onclick = () => {
            const sk = DDSystems.DD_CAMP_SKILLS.find(x => x.id === btn.dataset.campSk);
            if (!exp.activeCamp || !sk || ac.points < sk.cost || ac.used.includes(sk.id)) return;
            ac.points -= sk.cost;
            ac.used.push(sk.id);
            exp.hasUsedSupplyOrCamp = true;
            if (sk.preventAmbush) ac.guarded = true;
            if (sk.torch) exp.torch = Math.min(100, (exp.torch || 0) + sk.torch);
            G.partyUids.forEach(uid => {
              const h = G.roster.find(x => x.uid === uid);
              if (!h) return;
              if (sk.cureInjury) h.injured = false;
              if (sk.healPct) h.hp = Math.min(getHeroMaxHp(h), h.hp + Math.round(getHeroMaxHp(h) * sk.healPct));
              if (sk.stressHeal) { h.stress = Math.max(0, (h.stress || 0) - sk.stressHeal); if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') h.resolveState = null; }
              if (sk.cureDisease) h.diseases = [];
            });
            if (sk.bondDelta) {
              if (!G.bonds) G.bonds = {};
              for (let a = 0; a < G.partyUids.length; a++) {
                for (let b = a + 1; b < G.partyUids.length; b++) DDSystems.adjustBond(G.bonds, G.partyUids[a], G.partyUids[b], sk.bondDelta);
              }
            }
            if (sk.buff) {
              if (!Array.isArray(exp.campBuffs)) exp.campBuffs = [];
              exp.campBuffs = exp.campBuffs.filter(b => b._skId !== sk.id); exp.campBuffs.push(Object.assign({ _skId: sk.id }, sk.buff));
            }
            showBanner(isEn() ? `${sk.icon} Used Camp Skill [${sk.en || sk.zh}]!` : `${sk.icon} 施放扎营技能【${sk.zh}】！`);
            persist(); renderDungeonAll();
          };
        });
        document.getElementById('btnFinishCamp').onclick = () => {
          if (!exp.activeCamp) return; const wasGuarded = ac.guarded;
          exp.activeCamp = null;
          exp.torch = Math.max(exp.torch || 0, 75);
          if (!wasGuarded && Math.random() < 0.35) {
            exp.torch = 20;
            addExpLog(isEn() ? '⚠️ No Night Watch posted! Ambushed in the dark!' : '⚠️ 未布置守夜警戒！夜间遭到怪物伏击！');
            persist();
            startStageCombat('normal', () => {}, { forceAmbush: true });
            return;
          }
          showBanner(wasGuarded ? (isEn() ? '🌙 Night Watch kept the camp safe! Buffs active.' : '🌙 守夜平安度过黑夜！扎营增益已生效。') : (isEn() ? '🌙 Rested safely; party is ready to march!' : '🌙 安然入眠，全队恢复整备完毕！'));
          persist(); renderDungeonAll();
        };
        if (window.DDCampfireTriageAdvisor && typeof window.DDCampfireTriageAdvisor.enhanceCampfireCard === 'function') {
          window.DDCampfireTriageAdvisor.enhanceCampfireCard(container, G, {
            campSkills: DDSystems.DD_CAMP_SKILLS,
            getHeroMaxHp,
            onApplyPlan: (ids) => {
              let applied = 0;
              for (const sid of ids) {
                const sk = DDSystems.DD_CAMP_SKILLS.find(x => x.id === sid);
                if (!exp.activeCamp || !sk || ac.points < sk.cost || ac.used.includes(sk.id)) continue;
                ac.points -= sk.cost;
                ac.used.push(sk.id);
                exp.hasUsedSupplyOrCamp = true;
                if (sk.preventAmbush) ac.guarded = true;
                if (sk.torch) exp.torch = Math.min(100, (exp.torch || 0) + sk.torch);
                G.partyUids.forEach(uid => {
                  const h = G.roster.find(x => x.uid === uid);
                  if (!h) return;
                  if (sk.cureInjury) h.injured = false;
                  if (sk.healPct) h.hp = Math.min(getHeroMaxHp(h), h.hp + Math.round(getHeroMaxHp(h) * sk.healPct));
                  if (sk.stressHeal) { h.stress = Math.max(0, (h.stress || 0) - sk.stressHeal); if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') h.resolveState = null; }
                  if (sk.cureDisease) h.diseases = [];
                });
                if (sk.bondDelta) {
                  if (!G.bonds) G.bonds = {};
                  for (let a = 0; a < G.partyUids.length; a++) {
                    for (let b = a + 1; b < G.partyUids.length; b++) DDSystems.adjustBond(G.bonds, G.partyUids[a], G.partyUids[b], sk.bondDelta);
                  }
                }
                if (sk.buff) {
                  if (!Array.isArray(exp.campBuffs)) exp.campBuffs = [];
                  exp.campBuffs = exp.campBuffs.filter(b => b._skId !== sk.id); exp.campBuffs.push(Object.assign({ _skId: sk.id }, sk.buff));
                }
                applied++;
              }
              if (applied > 0) {
                showBanner(isEn() ? `Applied ${applied} recommended camp skill(s)!` : `已一键执行 ${applied} 项推荐扎营技能！`);
                persist(); renderDungeonAll();
              }
            }
          });
        }
        return;
      }
            if (room.type === 'peddler') {
        const _pBtn = (k, cost, qty, cls, label, cap) => { const used = (room._bought && room._bought[k]) || 0, sold = used >= cap, tail = sold ? (isEn() ? 'Sold Out' : '已售罄') : (cap === 1 ? (isEn() ? `${cost}🪙·Max 1` : `${cost}🪙·限1次`) : `${cost}🪙·${cap - used}/${cap}`); return `<button class="q-btn ${cls}${sold ? ' is-sold-out' : ''}" data-buy="${k}:${cost}:${qty}" ${sold ? 'data-sold-out="1" aria-disabled="true" disabled' : ''}>${label} (${tail})</button>`; };
        container.innerHTML = `
          <div class="corridor-prop-box"><div class="prop-card">
            <img class="prop-art-img" src="${resolvePropPath('prop_merchant')}" alt="peddler">
            <div class="prop-title">${isEn() ? `🛒 Lantern Peddler (Gold: ${G.gold} 🪙)` : `🛒 提灯游商密室（持有 ${G.gold} 🪙）`}</div>
            <div class="prop-lore">${isEn() ? '"Eyes gleam beneath a lantern-lit hood; his clinking vials and rations are the only honest lifeline in the abyss."' : '“兜帽下的双眼在昏黄提灯中微微发亮，他背囊里叮当作响的药瓶与干粮，是深渊里唯一明码标价的生机。”'}</div>
            <div class="prop-desc">${isEn() ? 'Restock Torches, Food, Shovels, Skeleton Keys, and Firewood before descending.' : '补充火把、干粮、铁铲、万能钥匙与扎营柴火，为深入下层做好万全准备。'}</div>
            <div class="prop-actions">
              ${_pBtn('torch', 45, 3, 'q-btn-gold', isEn() ? '🔥 Torch×3' : '🔥 火把×3', 3)}
              ${_pBtn('food', 40, 4, 'q-btn-mint', isEn() ? '🍖 Food×4' : '🍖 食物×4', 3)}
              ${_pBtn('shovel', 50, 2, '', isEn() ? '⛏️ Shovel×2' : '⛏️ 铁铲×2', 3)}
              ${_pBtn('key', 180, 2, 'q-btn-gold', isEn() ? '🗝️ Key×2' : '🗝️ 钥匙×2', 1)}
              ${_pBtn('firewood', 160, 1, '', isEn() ? '🪵 Firewood×1' : '🪵 柴火×1', 1)}
              <button class="q-btn q-btn-cream" id="btnPeddlerEquip">${isEn() ? '🛡️ Equip' : '🛡️ 整备换装'}</button><button class="q-btn q-btn-gold" id="btnPeddlerLeave">${isEn() ? '➡ Continue' : '➡ 离开继续'}</button>
            </div>
          </div></div>`;
        container.querySelectorAll('[data-buy]').forEach(b => {
          b.onclick = () => {
            if (b.disabled || b.dataset.soldOut === '1' || !b.dataset.buy || !exp || !exp.supplies) return;
            const [k, cost, qty] = b.dataset.buy.split(':');
            if (!room._bought) room._bought = {};
            const _cap = (k === 'firewood' || k === 'key') ? 1 : 3;
            if ((room._bought[k] || 0) >= _cap) { b.disabled = true; b.dataset.soldOut = '1'; b.classList.add('is-sold-out'); return; }
            if (G.gold < Number(cost)) { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.6 }); showBanner(isEn() ? '🪙 Not enough gold!' : '🪙 金币不足！', true); return; }
            G.gold -= Number(cost);
            exp.supplies[k] = (exp.supplies[k] || 0) + Number(qty);
            room._bought[k] = (room._bought[k] || 0) + 1;
            if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('bounty_complete', { gainScale: 0.72 });
            showBanner(isEn() ? '🛒 Supply purchased!' : '🛒 购入补给成功！');
            persist(); updateHamletHud(); renderDungeonAll();
          };
        });
        document.getElementById('btnPeddlerEquip').onclick = () => openEquipScreen(inspectHeroUid || G.partyUids[0], 'dungeon');
        const lvBtn = document.getElementById('btnPeddlerLeave');
        if (lvBtn) lvBtn.onclick = () => walkForward();
        if (window.DDStairsAndPeddlerAdvisor && typeof window.DDStairsAndPeddlerAdvisor.enhancePeddlerCard === 'function') {
          window.DDStairsAndPeddlerAdvisor.enhancePeddlerCard(container, G, exp, { isEn: isEn() });
        }
        return;
      }
      if (room.type === 'stairs') {
        const nextFl = (exp.floor || 1) + 1;
        const previewAffix = exp.map.nextAffix;
        const pGold = exp.pendingGold || 0, pItems = (exp.pendingItems || []).length;
        container.innerHTML = `
          <div class="corridor-prop-box"><div class="prop-card">
            <img class="prop-art-img" src="${resolvePropPath('prop_stairs')}" alt="stairs">
            <div class="prop-title">${isEn() ? `⬇️ Abyssal Stairs to Floor ${nextFl}/${exp.totalFloors || 3}` : `⬇️ 通往第 ${nextFl}/${exp.totalFloors || 3} 层深渊阶梯`}</div>
            <div class="prop-lore">${isEn() ? '“Spiral stone steps vanish into violet-gold mist as a damp gale carries a distant roar. Turn back now with full spoils, or descend into the unknown.”' : '“螺旋石阶没入紫金色的幽暗雾海，潮湿的阴风夹杂着低沉咆哮扑面而来。此刻转身可满载而归，踏下石阶则生死未卜。”'}</div>
            <div class="prop-desc">${isEn() ? `Current Loot Bag: <b>${pGold}G · ${pItems} Gear</b>.` : `当前战利品袋：<b>${pGold}G · ${pItems} 件装备</b>。`}${previewAffix ? `<br><span style="color:#ffd166">${isEn() ? `Next Floor Affix: ${previewAffix.en || previewAffix.zh} (${previewAffix.descEn || previewAffix.desc})` : `下层突变预告：${previewAffix.zh}（${previewAffix.desc}）`}</span>` : ''}</div>
            <div class="prop-actions">
              <button class="q-btn q-btn-gold" id="btnDescendFloor">${isEn() ? `⬇️ Descend to Floor ${nextFl}` : `⬇️ 贪入第 ${nextFl} 层`}</button>
              <button class="q-btn q-btn-mint" id="btnSafeExtract">${isEn() ? '🏕️ Safe Extract (Keep 100%)' : '🏕️ 安全撤离(带走100%)'}</button>
              <button class="q-btn" id="btnStairEquip">${isEn() ? '🛡️ Equip' : '🛡️ 整备换装'}</button>
            </div>
          </div></div>`;
        document.getElementById('btnDescendFloor').onclick = () => {
          exp.floor = nextFl;
          exp.map = createDungeonMap(exp.regionId, nextFl, exp.totalFloors || 3, exp.dailySeed);
          if (previewAffix) exp.map.affix = previewAffix;
          exp.torch = Math.min(100, exp.torch + 25);
          exp._floorHungerCount = 0;
          exp.supplies.food = (exp.supplies.food || 0) + 4;
          exp.supplies.torch = (exp.supplies.torch || 0) + 3;
          exp.supplies.shovel = (exp.supplies.shovel || 0) + 2;
          addExpLog(isEn() ? `[Depths] Descended to Floor ${nextFl}/${exp.totalFloors || 3}! Stairway crate: +4🍖 +3🔥 +2⛏️.${exp.map.affix ? ' Affix: ' + (exp.map.affix.en || exp.map.affix.zh) : ''}` : `[深层] 深入第 ${nextFl}/${exp.totalFloors || 3} 层！阶梯补给箱：+4🍖 +3🔥 +2⛏️。${exp.map.affix ? '突变词缀：' + exp.map.affix.zh : ''}`);
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('door_open', { gainScale: 0.90 });
          showBanner(isEn() ? `⬇️ Descended to Floor ${nextFl} (+4🍖 +3+2⛏️)!${exp.map.affix ? ' ' + (exp.map.affix.en || exp.map.affix.zh) : ''}` : `⬇️ 深入第 ${nextFl} 层（补给 +4🍖 +3+2⛏️）！${exp.map.affix ? exp.map.affix.zh : ''}`);
          persist(); renderDungeonAll();
        };
        document.getElementById('btnSafeExtract').onclick = () => {
          resetDungeonRuntimeTimers();
          settleExpeditionLoot(1.0, isEn() ? 'Safe Retreat' : '安全撤离');
          G.exp = null; combat = null;
          persist(); showHamlet('secStagecoach');
        };
        document.getElementById('btnStairEquip').onclick = () => openEquipScreen(inspectHeroUid || G.partyUids[0], 'dungeon');
        if (window.DDStairsAndPeddlerAdvisor && typeof window.DDStairsAndPeddlerAdvisor.enhanceStairsCard === 'function') {
          window.DDStairsAndPeddlerAdvisor.enhanceStairsCard(container, G, exp, {
            isEn: isEn(),
            getHeroMaxHp,
            onQuickEat: (hero) => {
              if (!hero || !exp.supplies || (exp.supplies.food || 0) <= 0) return;
              exp.supplies.food -= 1;
              exp.hasUsedSupplyOrCamp = true;
              const maxHp = getHeroMaxHp(hero);
              const gain = Math.max(4, Math.round(maxHp * 0.25));
              hero.hp = Math.min(maxHp, (hero.hp || 0) + gain);
              try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('heal', { gainScale: 0.78 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
              showBanner(isEn() ? `🍖 ${hero.en_name || hero.zh_name} ate rations at the stairs (+${gain} HP)!` : `🍖 ${hero.zh_name} 阶梯补粮恢复 +${gain} HP！`);
              persist(); renderDungeonAll();
            }
          });
        }
        return;
      }
      if (room.type === 'curio' && !room.cleared) {
        container.innerHTML = `
          <div class="corridor-prop-box"><div class="prop-card">
            <img class="prop-art-img" src="${resolvePropPath((exp.regionId === 'rlyeh_abyss' || exp.regionId === 'mesoamerica_eclipse') ? 'prop_eldrich_totem' : 'prop_altar_mythic')}" alt="shrine">
            <div class="prop-title">${isEn() ? `🏛️ Ancient Altar: ${room.curio ? (room.curio.en_name || room.curio.zh_name) : 'Ancient Stele'}` : `🏛️ 古代祭坛：${room.curio ? room.curio.zh_name : '远古石碑'}`}</div>
            <div class="prop-lore">${isEn() ? '“Faint ancient radiance lingers upon the weathered stone altar—a lone lantern in endless dark awaiting a devout offering.”' : '“斑驳的石坛上仍残留着微弱的古老神辉，在无尽黑暗中宛若一盏孤灯，等待着虔诚的旅人献上敬意。”'}</div>
            <div class="prop-desc">${isEn() ? 'Pray and offer tribute to grant party Resolve EXP, Heirlooms, and blessed loot (added to your Loot Bag).' : '献礼祈祷可获得全队决心经验、传家宝与神佑战利品（收入待结算战利品袋）。'}</div>
            <div class="prop-actions">
              <button class="q-btn q-btn-gold" id="btnPrayShrine">${isEn() ? '✨ Pray at Altar (+EXP & Loot)' : '✨ 献礼祈祷（+EXP & 战利品）'}</button>
            </div>
          </div></div>`;
        document.getElementById('btnPrayShrine').onclick = () => {
          room.cleared = true;
          const drop = Math.random() < 0.45 ? rollLootDrop(exp.regionId, 'normal', null) : null;
          const shOre = drop ? 2 : 5, shGold = drop ? 75 : 110;
          addPendingLoot(shGold, shOre, drop ? drop.id : null);
          exp.pendingHeirlooms = (exp.pendingHeirlooms || 0) + 1;
          awardPartyExp(70);
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.85 });
          showBanner(isEn() ? `✨ Altar Blessing! Party +70 EXP, Loot Bag +${shGold}G / +${shOre}⚒️ / +1🏺${drop ? ' / ' + (drop.nameEn || drop.name) : ''}` : `✨ 祭坛赐福！全队 +70 EXP、战利品袋 +${shGold}G / +${shOre}⚒️ / +1🏺${drop ? ' / ' + drop.name : ''}`);
          persist(); renderDungeonAll();
        };
        return;
      }

      if (room.type === 'treasure' && !room.cleared) {
        container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
          <img class="prop-art-img" src="${resolvePropPath('prop_chest')}" alt="chest">
          <div class="prop-title">${isEn() ? 'Secret Treasure Chest' : '秘宝侧室宝箱'}</div>
          <div class="prop-lore">${isEn() ? '“An iron-bound carved chest rests in the chamber corner, glints of cold steel and old-era gold gleaming through the keyhole.”' : '“一只包铁雕花木箱静静卧在石室角落，锁孔缝隙间隐约透出冷冽的金属光泽与旧时代金币的微芒。”'}</div>
          <div class="prop-actions"><button class="q-btn q-btn-gold" id="btnOpenChest">${isEn() ? '🗝️ Open Chest' : '🗝️ 开启宝箱'}</button></div>
        </div></div>`;
        document.getElementById('btnOpenChest').onclick = () => {
          room.cleared = true;
          const drop = Math.random() < 0.80 ? rollLootDrop(exp.regionId, 'elite', null) : null;
          const chOre = drop ? 2 : 4, chGold = drop ? 65 : 105;
          addPendingLoot(chGold, chOre, drop ? drop.id : null);
          exp.pendingHeirlooms = (exp.pendingHeirlooms || 0) + 1;
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('relic_drop', { gainScale: 0.9 });
          showBanner(isEn() ? `🎁 Treasure +${chGold}G +${chOre} Ore +1🏺 added to Loot Bag!` : `🎁 战利品袋收入${drop ? '【' + drop.name + '】+ ' : '锻造精铁秘宝 '}+${chGold}G +${chOre}⚒️ +1🏺！`);
          persist(); renderDungeonAll();
        };
        return;
      }
      if (room.type === 'camp' && !room.cleared) {
        container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
          <div class="prop-camp-art-wrap" style="width:92px;height:92px;margin:0 auto 6px;border-radius:14px;background:radial-gradient(circle at 50% 62%, rgba(251,146,60,0.42), rgba(124,45,18,0.28) 55%, rgba(22,16,42,0.92) 100%);border:1.5px solid rgba(251,191,36,0.52);display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;"><img class="prop-art-img" src="${resolvePropPath('prop_camp')}" alt="camp" style="width:100%;height:100%;object-fit:contain;margin:0;" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"><span style="display:none;font-size:44px;line-height:1;filter:drop-shadow(0 0 12px rgba(251,146,60,0.85));">🔥</span></div>
          <div class="prop-title">${isEn() ? 'Campfire Room' : '篝火密室（12点扎营休整）'}</div>
          <div class="prop-desc">${isEn() ? '12 Respite Points: Guard vs Night Ambush, Feast, Song, Sharpen.' : '获得 12 点扎营休整点，自由搭配守夜防伏击、炊事回血、歌谣羁绊与战前磨刃！'}</div>
          <div class="prop-actions"><button class="q-btn q-btn-mint" id="btnRoomCamp">${isEn() ? '🔥 Start 12-Pt Camp' : '🔥 开启 12 点扎营'}</button></div>
        </div></div>`;
        document.getElementById('btnRoomCamp').onclick = () => { if (exp.activeCamp) return;
          room.cleared = true; room.camped = true; exp.hasUsedSupplyOrCamp = true;
          exp.activeCamp = { points: 12, used: [], guarded: false, roomId: room.id };
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('camp_rest', { gainScale: 0.85 });
          persist(); renderDungeonAll();
        };
        return;
      }
      container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
        <img class="prop-art-img" src="${resolvePropPath(room.type === 'boss' ? 'prop_boss_door' : 'prop_room_door')}" alt="room">
        <div class="prop-title">${roomLabel(room)}</div>
        <div class="prop-actions">${links.map(l => {
          const tr = map.rooms[l.targetRoomId];
          return `<button class="q-btn q-btn-gold" data-enter-room="${tr.id}">[${roomGlyph(tr)}] ${roomLabel(tr)}</button>`;
        }).join('')}</div>
      </div></div>`;
      container.querySelectorAll('[data-enter-room]').forEach(b => { b.onclick = () => enterCorridorTo(Number(b.dataset.enterRoom)); });
      return;
    }

    const _cst = sanitizeCorridorState(exp);
    if (!_cst) { renderExplorationProp(container); return; }
    const corr = _cst.corr;
    const tile = _cst.tile;
    if (!tile.resolved && tile.type === 'curio') {
      if (window.DDEvents) DDEvents.emit('explore:curio_inspect', { curio: tile.curio, supplies: G && G.supplies, onResult: (r) => { (window.__ddLiveBusCache = window.__ddLiveBusCache || {}).curioInspect = r; } });
      const _curioPrefs = (window.DDSystems && DDSystems.getCurioPreferredSupplies) ? DDSystems.getCurioPreferredSupplies(tile.curio) : [];
      const supPairs = [
        ['holywater', 'holy_water'],
        ['key', 'skeleton_key'],
        ['herbs', 'herb'],
        ['torch', 'torch'],
        ['bandage', 'bandage'],
      ].filter(([sid, ikey]) => (exp.supplies[sid] || 0) > 0 || _curioPrefs.includes(ikey));
      const supBtns = (window.DDSystems ? supPairs.map(([sid, ikey]) => {
        const inter = DDSystems.DD_CURIO_SUPPLY_INTERACTIONS[ikey];
        const qty = exp.supplies[sid] || 0;
        const _memRec = (G && G.curioMemory && tile.curio && tile.curio.id && Object.prototype.hasOwnProperty.call(G.curioMemory, tile.curio.id)) ? G.curioMemory[tile.curio.id] : null;
        const _memBadge = (_memRec && _memRec.optimal === ikey) ? (isEn() ? ' ✓Known' : ' ✓已记忆') : ((_memRec && Array.isArray(_memRec.wrongTried) && _memRec.wrongTried.includes(ikey)) ? (isEn() ? ' ✗Backfired' : ' ✗曾反噬') : '');
        const _m = (_curioPrefs.includes(ikey) && qty > 0) ? ' data-curio-match="1"' : '';
        const _recBadge = _memBadge || (_curioPrefs.includes(ikey) ? (isEn() ? ' ★Match' : ' ★推荐') : '');
        const _iLabel = (isEn() && inter && inter.en) ? inter.en : (inter ? inter.zh : '');
        const _iDesc = (isEn() && inter && inter.effectDescEn) ? inter.effectDescEn : (inter ? inter.effectDesc : '');
        if (!inter) return '';
        if (qty <= 0) {
          const missTxt = isEn() ? `Need:${_iLabel}` : `缺:${_iLabel}`;
          return `<button class="q-btn curio-sup-btn is-missing-supply" disabled aria-disabled="true"><span>${escapeHtml(_iLabel)}(0)</span><span class="dd-curio-missing-badge">${escapeHtml(missTxt)}</span></button>`;
        }
        return `<button class="q-btn q-btn-gold curio-sup-btn" data-curio-sup="${sid}:${ikey}"${_m}><span>${escapeHtml(_iLabel)}(${qty})${_recBadge}</span><small>${escapeHtml(_iDesc)}</small></button>`;
      }).join('') : '');
      container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
        ${renderPropArtHtml((exp.regionId === 'rlyeh_abyss' || exp.regionId === 'mesoamerica_eclipse') ? 'prop_eldrich_totem' : (exp.regionId === 'celtic_mists' || exp.regionId === 'ancient_cradle' ? 'prop_altar_mythic' : 'prop_curio'), 'curio', 'curio')}
        <div class="prop-title">🏛️ ${(isEn() && tile.curio.en_name) ? tile.curio.en_name : tile.curio.zh_name}</div>
        <div class="prop-lore">${isEn() ? '“A strange relic stands along the shadowed corridor. Bare-handed meddling risks curses or injury, yet the right provision often turns peril into rich spoils.”' : '“幽暗走廊边静立着一处奇异遗物。贸然徒手触碰可能招致诅咒或暗伤，但若用对补给道具，往往能化险为夷、收获厚礼。”'}</div>
        <div class="prop-desc">${(isEn() && tile.curio.en_desc) ? tile.curio.en_desc : (tile.curio.desc || tile.curio.zh_desc || '')}</div>
        <div class="prop-actions">
          ${supBtns}
          <button class="q-btn q-btn-cream" id="btnCurioTouch">${isEn() ? '✋ Touch' : '✋ 徒手调查'}</button>
          <button class="q-btn" id="btnCurioSkip">${isEn() ? 'Skip' : '绕过'}</button>
        </div>
      </div></div>`;
      container.querySelectorAll('[data-curio-sup]').forEach(btn => {
        btn.onclick = () => {
          const [sid, ikey] = btn.dataset.curioSup.split(':');
          if (tile.resolved || (exp.supplies[sid] || 0) <= 0 || !window.DDSystems) return;
          exp.supplies[sid]--;
          tile.resolved = true;
          if (!G.curioMemory || typeof G.curioMemory !== 'object') G.curioMemory = {};
          const res = DDSystems.resolveCurioSupplyOutcome
            ? DDSystems.resolveCurioSupplyOutcome(tile.curio, ikey, G.curioMemory, isEn())
            : DDSystems.DD_CURIO_SUPPLY_INTERACTIONS[ikey].apply({});
          if (res.torchDelta) exp.torch = Math.max(0, Math.min(100, (exp.torch || 0) + res.torchDelta));
          if (res.hpPct && res.hpPct < 0) G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) h.hp = Math.max(1, h.hp + Math.round(getHeroMaxHp(h) * res.hpPct)); });
          if (res.heirlooms) exp.pendingHeirlooms = (exp.pendingHeirlooms || 0) + res.heirlooms;
          let drop = null;
          if (res.guaranteedLoot) drop = rollLootDrop(exp.regionId, 'elite', null);
          addPendingLoot(res.gold || 0, res.ore || 0, drop ? drop.id : null);
          G.partyUids.forEach(uid => {
            const h = G.roster.find(x => x.uid === uid);
            if (!h) return;
            ensureHeroRpgFields(h);
            if (res.stressDelta) { h.stress = Math.max(0, Math.min(200, (h.stress || 0) + res.stressDelta)); if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') h.resolveState = null; }
            if (res.healPct) h.hp = Math.min(getHeroMaxHp(h), h.hp + Math.round(getHeroMaxHp(h) * res.healPct));
            if (res.cureDisease) h.diseases = [];
          });
          if (res.grantPosQuirk && Math.random() < res.grantPosQuirk) {
            const h = G.roster.find(x => x.uid === G.partyUids[Math.floor(Math.random() * G.partyUids.length)]);
            if (h) {
              const pq = DDSystems.rollRandomQuirk(DDSystems.DD_POS_QUIRKS, h.posQuirks.map(x => x.id));
              if (pq) {
                if (h.posQuirks.length < 5) h.posQuirks.push({ id: pq.id, locked: false });
                else {
                  const unlockedIdxs = h.posQuirks.map((q, i) => (q && !q.locked) ? i : -1).filter(i => i >= 0);
                  if (unlockedIdxs.length) h.posQuirks[unlockedIdxs[Math.floor(Math.random() * unlockedIdxs.length)]] = { id: pq.id, locked: false };
                }
              }
            }
          }
          if (res.removeNegQuirk && Math.random() < res.removeNegQuirk) {
            const h = G.roster.find(x => G.partyUids.includes(x.uid) && (x.negQuirks || []).length > 0);
            if (h) {
              const removed = h.negQuirks.shift();
              const qId = typeof removed === 'string' ? removed : (removed && removed.id);
              const qDef = window.DDSystems && DDSystems.DD_QUIRK_BY_ID && DDSystems.DD_QUIRK_BY_ID[qId];
              addExpLog(isEn() ? `✨ Sacred flame purged negative quirk [${qDef ? (qDef.en || qDef.zh) : qId}] from ${h.en_name || h.zh_name}!` : `✨ 圣火净化了 ${h.zh_name} 的负面怪癖【${qDef ? qDef.zh : qId}】！`);
            }
          }
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx(res.backlash ? 'affliction_toll' : (drop ? 'relic_drop' : 'virtue_chime'), { gainScale: 0.85 });
          const _curioResMsg = isEn() ? (res.msgEn || res.msg) : (res.msgZh || res.msg);
          showBanner(_curioResMsg + (drop ? (isEn() ? ` Obtained [${drop.en_name || drop.name}]!` : ` 获得【${drop.name}】！`) : ''));
          addExpLog(_curioResMsg);
          persist(); renderDungeonAll();
        };
      });
      document.getElementById('btnCurioTouch').onclick = () => {
        if (tile.resolved) return; tile.resolved = true;
        const outcomes = (tile.curio && tile.curio.outcomes) || ['loot', 'stress'];
        const pick = outcomes[Math.floor(Math.random() * outcomes.length)];
        const txtOut = String(pick);
        const eff = (typeof DD_CURIO_OUTCOME_EFFECTS !== 'undefined' && DD_CURIO_OUTCOME_EFFECTS[txtOut]) || null;
        if (eff) {
          if (eff.hpPct) G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) h.hp = Math.max(1, h.hp + Math.round(getHeroMaxHp(h) * eff.hpPct)); });
          if (eff.healPct) G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) h.hp = Math.min(getHeroMaxHp(h), h.hp + Math.round(getHeroMaxHp(h) * eff.healPct)); });
          if (eff.stress) G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) applyExploreStress(h, eff.stress); });
          if (eff.cureDisease) G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) h.diseases = []; });
          if (eff.removeNegQuirk) {
            const h = G.roster.find(x => G.partyUids.includes(x.uid) && (x.negQuirks || []).length > 0);
            if (h) { const rem = h.negQuirks.shift(); addExpLog(isEn() ? `✨ Curio purged a negative quirk from ${h.en_name || h.zh_name}!` : `✨ 奇物净化了 ${h.zh_name} 的一项负面怪癖！`); }
          }
          if (typeof eff.torchSet === 'number') exp.torch = Math.max(0, Math.min(100, eff.torchSet));
          if (eff.torch) exp.torch = Math.max(0, Math.min(100, (exp.torch || 0) + eff.torch));
          if (eff.buff) { if (!Array.isArray(exp.campBuffs)) exp.campBuffs = []; exp.campBuffs.push(Object.assign({ battles: 2, label: txtOut }, eff.buff)); }
          if (eff.scout && exp.map && Array.isArray(exp.map.rooms)) {
            exp.map.rooms.forEach(r => { r.scouted = true; });
            (exp.map.corridors || []).forEach(c => (c.tiles || []).forEach(tt => { tt.scouted = true; }));
          }
          if (eff.shuffle && G.partyUids.length > 1) {
            for (let i = G.partyUids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [G.partyUids[i], G.partyUids[j]] = [G.partyUids[j], G.partyUids[i]]; }
          }
          if (eff.supplies) {
            Object.entries(eff.supplies).forEach(([sk, sv]) => { exp.supplies[sk] = (exp.supplies[sk] || 0) + sv; });
          }
          if (eff.heirlooms) exp.pendingHeirlooms = (exp.pendingHeirlooms || 0) + eff.heirlooms;
          let drop = null;
          if (eff.loot) {
            drop = Math.random() < (eff.loot === 'elite' ? 0.65 : 0.40) ? rollLootDrop(exp.regionId, eff.loot === 'elite' ? 'elite' : 'normal', null) : null;
          }
          const cGold = eff.gold || (eff.loot ? (drop ? 30 : 48) : 0);
          const cOre = (eff.loot === 'elite' && !drop) ? 1 : 0;
          if (cGold || cOre || drop) addPendingLoot(cGold, cOre, drop ? drop.id : null);
          const txtOutEn = (eff && eff.en) ? eff.en : txtOut;
          addExpLog(isEn() ? `🗿 [Curio · ${tile.curio ? (tile.curio.en_name || tile.curio.zh_name) : 'Unknown'}] ${txtOutEn}${drop ? ' · Got ' + (drop.en_name || drop.name) : ''}` : `🗿 [奇物·${tile.curio ? tile.curio.zh_name : '未知'}] ${txtOut}${drop ? ' · 获 ' + drop.name : ''}`);
          const isBad = Boolean(eff.ambush || eff.hpPct < 0 || eff.stress > 0 || eff.torch < 0 || eff.torchSet === 0);
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx(isBad ? 'affliction_toll' : (drop ? 'relic_drop' : 'bounty_complete'), { gainScale: 0.82 });
          showBanner(isEn() ? `${isBad ? '😱' : '✨'} Curio [${txtOutEn}]${drop ? ' · Got ' + (drop.en_name || drop.name) : ''}!` : `${isBad ? '😱' : '✨'} 奇物触发【${txtOut}】${drop ? ' · 获 ' + drop.name : ''}！`, isBad);
          persist();
          if (eff.ambush) {
            startStageCombat(eff.ambush === 'elite' ? 'elite' : 'normal', () => {}, { forceAmbush: true });
            return;
          }
          renderDungeonAll();
          return;
        }
        const drop = Math.random() < 0.35 ? rollLootDrop(exp.regionId, 'normal', null) : null;
        addPendingLoot(drop ? 28 : 45, 0, drop ? drop.id : null);
        const txtOutEn2 = (eff && eff.en) ? eff.en : txtOut;
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx(drop ? 'relic_drop' : 'chest_coin', { gainScale: 0.84 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `🎁 Curio reward (${txtOutEn2})${drop ? ' & ' + (drop.en_name || drop.name) : ''}!` : `🎁 奇物收获（${txtOut}）${drop ? ' & ' + drop.name : ''}！`);
        persist(); renderDungeonAll();
      };
      document.getElementById('btnCurioSkip').onclick = () => { if (tile.resolved) return; tile.resolved = true; persist(); renderDungeonAll(); };
      return;
    }

    if (!tile.resolved && tile.type === 'obstacle') {
      const hasS = (exp.supplies.shovel || 0) > 0;
      container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
        ${renderPropArtHtml('prop_obstacle', 'obstacle', 'obstacle')}
        <div class="prop-title">${isEn() ? 'Collapsed Rubble' : '🧱 坍塌瓦砾堆'}</div>
        <div class="prop-lore">${isEn() ? '“A crumbling stone arch has collapsed across the passage. A shovel clears it safely, while digging by hand bruises the party and shakes morale.”' : '“年久失修的石拱轰然坠落，碎石与腐木彻底封死了去路。用铁铲可安然清障，徒手扒开则会划伤双手并令士气受挫。”'}</div>
        <div class="prop-actions">
          ${hasS ? `<button class="q-btn q-btn-gold" id="btnUseShovel">${isEn() ? '⛏️ Use Shovel' : '⛏️ 铁铲清理'}</button>` : ''}
          <button class="q-btn q-btn-coral" id="btnDigHand">${isEn() ? '🖐️ Dig by Hand' : '🖐️ 徒手挖掘'}</button>
        </div>
      </div></div>`;
      const sb = document.getElementById('btnUseShovel');
      if (sb) sb.onclick = () => clearCurrentObstacle(true);
      const dh = document.getElementById('btnDigHand');
      if (dh) dh.onclick = () => clearCurrentObstacle(false);
      if (window.DDCorridorHazardIntel && typeof window.DDCorridorHazardIntel.enhanceObstacleCard === 'function') {
        window.DDCorridorHazardIntel.enhanceObstacleCard(container, G, exp, { isEn: isEn(), getHeroMaxHp });
      }
      return;
    }

    if (!tile.resolved && tile.type === 'trap') {
      container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
        ${renderPropArtHtml('prop_trap', 'trap', 'trap')}
        <div class="prop-title">${isEn() ? 'Floor Trap' : '隐蔽机关陷阱'}</div>
        <div class="prop-lore">${isEn() ? '“Flickering torchlight reveals taut brass wire and poisoned barbs between the flagstones. Disarming steadies morale; failure springs the barbs.”' : '“火把摇曳的余光映出石板缝隙中紧绷的铜丝与毒刺。屏住呼吸尝试拆除，成功可振奋士气，失手则必遭毒刺重创。”'}</div>
        <div class="prop-actions"><button class="q-btn q-btn-gold" id="btnDisarmTrap">${isEn() ? 'Disarm' : '尝试拆除'}</button></div>
      </div></div>`;
      document.getElementById('btnDisarmTrap').onclick = () => {
        tile.resolved = true;
        const h = G.roster.find(x => x.uid === G.partyUids[0]);
        if (Math.random() < 0.7) { G.partyUids.forEach(uid => { const m = G.roster.find(x => x.uid === uid); if (m) { m.stress = Math.max(0, (m.stress || 0) - 10); if (m.stress <= 0 && m.resolveState && m.resolveState.type === 'affliction') m.resolveState = null; } }); if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('dodge', { pitchMul: 1.15, gainScale: 0.8 }); showBanner(isEn() ? '🔧 Disarmed! Party -10 Stress' : '🔧 拆除成功！全队士气振奋，压力 -10'); }
        else {
          let disMsg = '';
          let disMsgEn = '';
          if (h) {
            h.hp = Math.max(1, h.hp - Math.round(getHeroMaxHp(h) * 0.15));
            applyExploreStress(h, 12);
            if (window.DDSystems && Math.random() < 0.30) {
              ensureHeroRpgFields(h);
              const dis = DDSystems.rollRandomQuirk(DDSystems.DD_DISEASES, h.diseases.map(x => typeof x === 'string' ? x : x.id));
              if (dis && h.diseases.length < 3) {
                h.diseases.push({ id: dis.id });
                disMsg = ` 并感染【${dis.zh}】！`;
                disMsgEn = ` & contracted [${dis.en || dis.zh}]!`;
              }
            }
          }
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('trap_snap', { gainScale: 0.92 });
          showBanner(isEn() ? `💥 Trap Sprung! Hurt & +12 Stress${disMsgEn}` : `💥 踩中毒刺陷阱！负伤且压力 +12${disMsg}`, true);
        }
        persist(); renderDungeonAll();
      };
      if (window.DDCorridorHazardIntel && typeof window.DDCorridorHazardIntel.enhanceTrapCard === 'function') {
        window.DDCorridorHazardIntel.enhanceTrapCard(container, G, { isEn: isEn(), getHeroMaxHp });
      }
      return;
    }

    if (!tile.resolved && tile.type === 'battle') {
      container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
        ${renderPropArtHtml('prop_boss_door', 'battle', 'battle')}
        <div class="prop-title">${isEn() ? '⚔️ Corridor Ambush' : '⚔️ 走廊伏兵拦截'}</div>
        <div class="prop-lore">${isEn() ? '“Hostile silhouettes bar the narrow passage ahead. Ready your weapons and break through.”' : '“阴影中的敌群封死了狭窄走廊。整备队列，击溃拦路伏兵后方可继续前进。”'}</div>
        <div class="prop-actions"><button class="q-btn q-btn-coral" id="btnEngageCorridorBattle">${isEn() ? '⚔️ Engage Battle' : '⚔️ 立即迎战'}</button></div>
      </div></div>`;
      const eb = document.getElementById('btnEngageCorridorBattle');
      if (eb) eb.onclick = () => {
        if (combat || window._pendingCombatStart) return;
        window._pendingCombatStart = true;
        scheduleSafe(() => { window._pendingCombatStart = false; startStageCombat('normal', () => { tile.resolved = true; }); }, 160);
      };
      return;
    }

    const isLast = (map.tileIdx + map.dir < 0 || map.tileIdx + map.dir >= corr.tiles.length);
    const destRoom = map.rooms[map.destRoomId];
    container.innerHTML = `<div class="corridor-prop-box"><div class="prop-card">
      ${renderPropArtHtml(isLast ? (destRoom.type === 'boss' ? 'prop_boss_door' : 'prop_room_door') : 'prop_supplies', isLast ? 'door' : 'corridor', isLast ? 'door' : 'corridor')}
      <div class="prop-title">${isLast ? roomLabel(destRoom) : (isEn() ? 'Shadowed Corridor' : '幽暗石廊')}</div>
      <div class="prop-lore">${isLast ? (isEn() ? '“A heavy stone door blocks the way ahead, unknown drafts seeping through its seams. Grip your weapons and step into the next chamber.”' : '“沉重的石门横亘在前，门缝中透出未知的气息。握紧武器，推门步入下一个命运节点。”') : (isEn() ? '“Damp flagstones echo with heavy footsteps while unseen eyes whisper just beyond the torchlight.”' : '“潮湿的石砖回荡着沉重的脚步声，火把光芒之外仿佛有无数双眼睛在暗处低语。”')}</div>
      <div class="prop-actions"><button class="q-btn q-btn-gold" id="btnStageStepFwd">${isLast ? (isEn() ? '🚪 Enter Room' : '🚪 推门进入') : T().walkFwd}</button></div>
    </div></div>`;
    document.getElementById('btnStageStepFwd').onclick = walkForward;
  }

  const _ROOM_GLYPH_EN = { start: 'IN', boss: 'BS', stairs: 'ST', normal: 'BT', treasure: 'TR', curio: 'AL', peddler: 'SH', elite: 'EL', camp: 'CP' };
  const _ROOM_GLYPH_ZH = { start: '入', boss: '王', stairs: '阶', normal: '战', treasure: '宝', curio: '祭', peddler: '商', elite: '危', camp: '营' };
  function roomGlyph(r) {
    if (!r) return '';
    if (isEn()) return r.iconEn || _ROOM_GLYPH_EN[r.type] || 'RM';
    return r.icon || _ROOM_GLYPH_ZH[r.type] || '房';
  }

  function renderCorridorTrackBar() {
    const bar = document.getElementById('corridorTrackBar');
    if (!G.exp || (combat && combat.status === 'ongoing')) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    const map = G.exp.map;
    if (map.inRoom) {
      const r = map.rooms[map.roomId];
      bar.innerHTML = `<span class="ctile ctile-room curr">${roomLabel(r)}</span>`;
      return;
    }
    const corr = map.corridors.find(c => c.id === map.corridorId);
    const ordered = map.dir === 1 ? corr.tiles : [...corr.tiles].reverse();
    const ico = t => t.resolved ? '·' : (isEn() ? (t.type === 'battle' ? 'B' : t.type === 'curio' ? 'C' : t.type === 'trap' ? 'T' : t.type === 'obstacle' ? 'O' : '·') : (t.type === 'battle' ? '战' : t.type === 'curio' ? '祭' : t.type === 'trap' ? '陷' : t.type === 'obstacle' ? '障' : '·'));
    let html = `<span class="ctile ctile-room">${roomGlyph(map.rooms[map.originRoomId])}</span>`;
    ordered.forEach(t => {
      const isCurr = t.idx === map.tileIdx, isNext = t.idx === map.tileIdx + map.dir;
      html += `<div class="ctile ${isCurr ? 'curr' : (t.visited ? 'visited' : '')} ${isNext ? 'next-step' : ''}" data-tile-idx="${t.idx}">${t.scouted || t.visited ? ico(t) : '?'}</div>`;
    });
    html += `<span class="ctile ctile-room" id="btnTrackEnterDest">${roomGlyph(map.rooms[map.destRoomId])}</span>`;
    bar.innerHTML = html;
    bar.querySelectorAll('.ctile.next-step').forEach(el => { el.onclick = walkForward; });
    const db = document.getElementById('btnTrackEnterDest'); if (db) db.onclick = walkForward;
    if (window.DDCorridorHazardIntel && typeof window.DDCorridorHazardIntel.enhanceCorridorTrackBar === 'function') {
      window.DDCorridorHazardIntel.enhanceCorridorTrackBar(bar, map, { isEn: isEn(), roomLabelFn: roomLabel });
    }
  }

  function renderPips(ranks, cls, reverse) {
    let s = '<span class="pip-grp">';
    if (reverse) { for (let r = 4; r >= 1; r--) s += `<span class="dpip ${(ranks && ranks.indexOf(r) !== -1) ? cls : ''}"></span>`; }
    else { for (let r = 1; r <= 4; r++) s += `<span class="dpip ${(ranks && ranks.indexOf(r) !== -1) ? cls : ''}"></span>`; }
    return s + '</span>';
  }

  function renderHudLeftPanel() {
    const t = T();
    const activeActor = (combat && combat.status === 'ongoing' && combat.turnQueue.length)
      ? combat.heroes.find(h => h.uid === combat.turnQueue[0].uid) : null;
    let h = activeActor || (combat ? (combat.heroes.find(x => x.uid === inspectHeroUid) || combat.heroes[0])
      : (G.roster.find(x => x.uid === inspectHeroUid) || G.roster.find(x => x.uid === G.partyUids[0])));
    if (!h) return;

    const portEl = document.getElementById('hudHeroPortrait');
    if (portEl) {
      const portSrc = (window.DDChibiSvg && typeof window.DDChibiSvg.resolveHeroSprite === 'function')
        ? window.DDChibiSvg.resolveHeroSprite(h) : h.sprite;
      if (portSrc) {
        if (portEl.getAttribute('src') !== portSrc) portEl.src = portSrc;
        portEl.classList.remove('hidden');
      } else {
        portEl.removeAttribute('src');
        portEl.classList.add('hidden');
      }
    }
    portEl.style.cursor = 'pointer';
    portEl.title = isEn() ? 'Click to inspect hero skills & details' : '点击查看英雄完整技能与被动详情';
    portEl.onclick = () => openUnitDetailModal(h);
    document.getElementById('hudHeroName').textContent = isEn() ? `${h.en_name || h.zh_name} · ${h.classEn || h.classZh}` : `${h.zh_name} · ${h.classZh}`;
    document.getElementById('hudHeroBadge').innerHTML = (activeActor && activeActor.uid === h.uid) ? `<span class="q-tag qt-party">${t.actingNow}</span>` : '';

    const st = h.stats || h;
    const eqB = computeEquipmentBonuses(h.equipment, h.enhanceMap || null);
    const progM = (window.DDSystems && DDSystems.computeHeroProgressionMods) ? DDSystems.computeHeroProgressionMods(h) : {};
    const mh = combat ? (h.maxHp || st.maxHp) : getHeroMaxHp(h);
    const spdVal = combat ? Math.round(DDCombat.getStat(h, 'spd', combat)) : Math.round((st.spd || 5) + (eqB.spd || 0) + (progM.spd || 0));
    const dmg = Array.isArray(st.dmg) ? `${getHeroDmgRange(h)}` : `${h.dmgMin || 6}-${h.dmgMax || 12}`;
    document.getElementById('hudHeroStats').innerHTML =
      `<span>HP <b>${Math.min(mh, h.hp)}/${mh}</b></span><span>Stress <b>${h.stress || 0}</b></span><span>DMG <b>${dmg}</b></span><span>SPD <b>${spdVal}</b></span><span>CRIT <b>${combat ? Math.round(DDCombat.getStat(h, 'crit', combat)) : Math.round((st.crit || 8) + (h.level || 0) + (eqB.crit || 0))}%</b></span>`;

    const traitBar = document.getElementById('hudTraitBar');
    if (traitBar) {
      const chips = [];
      if (h.resolveState && (h.resolveState.zh || h.resolveState.en)) {
        const isV = h.resolveState.type === 'virtue';
        const rNm = isEn() ? (h.resolveState.en || h.resolveState.zh) : h.resolveState.zh;
        const rRawDesc = isEn() ? (h.resolveState.descEn || h.resolveState.desc) : h.resolveState.desc;
        const rDesc = rRawDesc ? `·${rRawDesc}` : '';
        const _rFull = `${isV ? (isEn() ? 'Virtue' : '美德') : (isEn() ? 'Affliction' : '折磨')}·${rNm}${rDesc}`; chips.push(`<span class="hud-trait-chip ${isV ? 'is-virtue' : 'is-affliction'}" title="${escapeHtml(_rFull)}">${escapeHtml(_rFull)}</span>`);
      }
      const hudFp = (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].fixedPassive) || h.fixedPassive || null;
      if (combat && window.DDCombatTooltip && typeof window.DDCombatTooltip.renderHeroSignatureBadgeHtml === 'function') {
        const sigStateHtml = window.DDCombatTooltip.renderHeroSignatureBadgeHtml(h, combat, isEn());
        if (sigStateHtml) chips.push(`<span class="hud-trait-chip is-sig-live">${sigStateHtml}</span>`);
      }
      if (hudFp) {
        const _fpName = isEn() ? (hudFp.en_name || hudFp.name) : hudFp.name;
        const _fpDesc = isEn() ? (hudFp.en_desc || hudFp.desc) : hudFp.desc;
        chips.push(`<span class="hud-trait-chip is-fixed" title="${escapeHtml(_fpName + (isEn() ? ': ' : '：') + _fpDesc)}">${escapeHtml(_fpName)}${isEn() ? ': ' : '：'}${isEn() ? escapeHtml(_fpDesc) : (window.DDFormatSkillDescHtml ? window.DDFormatSkillDescHtml(_fpDesc) : escapeHtml(_fpDesc))}</span>`);
      }
      const hudEvo = (window.DDSkillEvolution && DDSkillEvolution.resolveHeroKit) ? DDSkillEvolution.resolveHeroKit(h) : null;
      if (hudEvo && hudEvo.passive) {
        chips.push(`<span class="hud-trait-chip is-evo" title="${escapeHtml(hudEvo.passive.zh + '：' + hudEvo.passive.desc)}">${escapeHtml(hudEvo.passive.zh)}：${window.DDFormatSkillDescHtml ? window.DDFormatSkillDescHtml(hudEvo.passive.desc) : escapeHtml(hudEvo.passive.desc)}</span>`);
      }
      if (window.DDSystems) {
        (h.posQuirks || []).forEach(q => {
          const def = DDSystems.DD_QUIRK_BY_ID[q.id];
          if (def) chips.push(`<span class="hud-trait-chip is-pos">★ ${escapeHtml(isEn() ? (def.en || def.zh) : def.zh)}(${escapeHtml(isEn() ? (def.descEn || def.desc) : def.desc)})</span>`);
        });
        (h.negQuirks || []).forEach(q => {
          const def = DDSystems.DD_QUIRK_BY_ID[typeof q === 'string' ? q : q.id];
          if (def) chips.push(`<span class="hud-trait-chip is-neg"><svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ${escapeHtml(isEn() ? (def.en || def.zh) : def.zh)}(${escapeHtml(isEn() ? (def.descEn || def.desc) : def.desc)})</span>`);
        });
        (h.diseases || []).forEach(d => {
          const def = DDSystems.DD_QUIRK_BY_ID[typeof d === 'string' ? d : d.id];
          if (def) chips.push(`<span class="hud-trait-chip is-neg">${escapeHtml(isEn() ? (def.en || def.zh) : def.zh)}(${escapeHtml(isEn() ? (def.descEn || def.desc) : def.desc)})</span>`);
        });
      }
      traitBar.innerHTML = chips.length ? chips.join('') : `<span style="color:#9a8ec2;font-size:10px;">${isEn() ? 'Tap to inspect hero passives & status' : '点击查看英雄被动与状态详情'}</span>`;
      traitBar.onclick = () => openUnitDetailModal(h);
    }

    const eqMap = h.equipment || {};
    const enhMap = h.enhanceMap || {};
    document.getElementById('hudHeroGear').innerHTML = DD_EQUIP_SLOTS.map(sl => {
      const id = eqMap[sl.id];
      const it = id ? DD_EQUIP_BY_ID[id] : null;
      const elv = it && it.isCrafted ? (enhMap[id] || it.enhanceLv || 0) : 0;
      const eCls = elv > 0 ? ` enh-${Math.min(5, elv)}` : '';
      const dWarn = (typeof renderLowDurabilityBadge === 'function') ? renderLowDurabilityBadge(it) : ''; return it ? (dWarn ? `<span style="position:relative;display:inline-flex;"><img src="${it.icon}" class="hud-gear-mini${eCls}" title="${escapeHtml(it.name)}${elv > 0 ? ' +' + elv : ''}">${dWarn}</span>` : `<img src="${it.icon}" class="hud-gear-mini${eCls}" title="${escapeHtml(it.name)}${elv > 0 ? ' +' + elv : ''}">`) : `<div class="hud-gear-mini"></div>`;
    }).join('');

    const canAct = Boolean(activeActor && activeActor.uid === h.uid && combat.status === 'ongoing' && !animBusy);
    const hasValidTarget = (sk) => {
      if (!combat || combat.status !== 'ongoing') return true;
      const sup = sk.type === 'heal' || sk.type === 'buff' || sk.targetScope === 'self' || sk.targetScope === 'ally' || sk.targetScope === 'all_allies';
      if (sup) return combat.heroes.some(u => !u.dead && (sk.targetScope !== 'self' || u.uid === h.uid));
      if (sk.targetScope === 'all') return combat.enemies.some(u => !u.dead);
      const ranks = sk.targetScope === 'front2' ? [1, 2] : (sk.targetScope === 'back2' ? [3, 4] : sk.targetRanks);
      return combat.enemies.some(u => !u.dead && DDCombat.unitCoversAnyRank(u, ranks));
    };
    const row = document.getElementById('hudSkillRow');
    const _skillSpecs = h.skills.map((sk, _skIdx) => {
      const cd = Math.max(0, Math.floor(Number((h.cooldowns && h.cooldowns[sk.id]) || 0)) || 0);
      const inRank = !combat || DDCombat.unitCoversAnyRank(h, sk.fromRanks);
      const usable = canAct && inRank && cd <= 0 && hasValidTarget(sk);
      const isSup = sk.type === 'heal' || sk.type === 'buff' || sk.targetScope === 'self' || sk.targetScope === 'ally' || sk.targetScope === 'all_allies';
      const tplHero = DD_HERO_BY_ID[h.id];
      const tplSk = tplHero && Array.isArray(tplHero.skills) ? tplHero.skills.find(x => x && x.id === sk.id) : null;
      const ico = sk.icon || (tplSk && tplSk.icon) || (sk.element && SKILL_ELEMENT_ICON[sk.element]) || (isSup ? '🛡️' : '⚔️');
      const icoHtml = (window.DDSkillIcons && typeof window.DDSkillIcons.renderSkillIcon === 'function') ? window.DDSkillIcons.renderSkillIcon(sk, h, ico, 30) : ico;
      const dmgStr = (sk.dmgMax > 0) ? `${sk.dmgMin}-${sk.dmgMax}` : (isSup ? (isEn() ? 'Support' : '辅助') : (isEn() ? 'Control' : '控制'));
      const cdBadge = cd > 0
        ? `<span class="sk-cd-badge" data-cd="${cd}" title="${isEn() ? `Cooldown: ${cd}T left` : `冷却中：剩余 ${cd} 回合`}">${isEn() ? `${cd}t` : `${cd}回`}</span>`
        : ((canAct && !inRank) ? `<span class="sk-cd-badge is-rank">${isEn() ? 'Rank' : '站位'}</span>` : (sk.cooldown ? `<span class="sk-cd-meta" title="${isEn() ? `Cooldown: ${sk.cooldown}T` : `冷却：${sk.cooldown} 回合`}">${isEn() ? `${sk.cooldown}t` : `${sk.cooldown}回`}</span>` : ''));
      const isSel = cd <= 0 && (selectedSkillId === sk.id || armedAoeSkillId === sk.id);
      const nmHtml = isEn() ? escapeHtml(sk.en_name || (tplSk && tplSk.en_name) || sk.name) : (window.DDBattlefieldPrimitives && typeof window.DDBattlefieldPrimitives.transformSkillForStance === 'function' ? (window.DDBattlefieldPrimitives.transformSkillForStance(h, sk).displayName || sk.name) : sk.name);
      const pipsHtml = `${renderPips(sk.fromRanks, 'f', true)}→${renderPips(sk.targetRanks, isSup ? 'a' : 't')}`;
      const weakState = (usable && cd <= 0 && !isSup) ? getSkillWeaknessBreakState(sk, isSup) : 0;
      const weakBadge = weakState === 2
        ? `<span class="sk-weak-badge is-break-ready" title="${isEn() ? 'Hits enemy weakness — triggers immediate Break!' : '命中敌方弱点——可立即触发破防！'}">${isEn() ? '💥BRK' : '💥破'}</span>`
        : (weakState === 1 ? `<span class="sk-weak-badge" title="${isEn() ? 'Hits enemy weakness — chips Break Shield' : '命中敌方弱点——削减架势盾'}">${isEn() ? '⚡WK' : '⚡弱'}</span>` : '');
      const cls = `dd-skill-btn ${isSel ? 'selected' : ''} ${usable ? '' : 'is-unusable'} ${cd > 0 ? 'on-cd' : ''} ${weakState === 2 ? 'has-break-ready' : (weakState === 1 ? 'has-weak-hit' : '')}`.trim();
      const bodyHtml = `<div class="sk-top-row"><div class="sk-ico">${icoHtml}</div>${weakBadge}${cdBadge}</div><div class="sk-nm">${nmHtml}</div><div class="sk-dmg">${dmgStr}</div><div class="sk-pips-row">${pipsHtml}</div>`;
      const _plainNm = isEn() ? (sk.en_name || (tplSk && tplSk.en_name) || sk.name) : sk.name;
      const _skTitle = `[${_skIdx + 1}] ${_plainNm} · ${dmgStr}`;
      return { sk, cd, usable, cls, bodyHtml, hotkey: String(_skIdx + 1), title: _skTitle, sig: `${h.uid}|${sk.id}|${cd}|${inRank ? 1 : 0}|${canAct ? 1 : 0}|${dmgStr}|${nmHtml}|${isEn() ? 1 : 0}|w${weakState}` };
    });
    const _existingBtns = row.querySelectorAll('.dd-skill-btn');
    const _reuseSkillNodes = _existingBtns.length === _skillSpecs.length && !!row.querySelector('#btnHudMoveFwd') && !!row.querySelector('#btnHudFlee');
    if (_reuseSkillNodes) {
      for (let _si = 0; _si < _skillSpecs.length; _si++) {
        const _sp = _skillSpecs[_si];
        const _b = _existingBtns[_si];
        if (_b.className !== _sp.cls) _b.className = _sp.cls;
        if (_b.dataset.sk !== _sp.sk.id) _b.dataset.sk = _sp.sk.id;
        const _uStr = _sp.usable ? '1' : '0';
        if (_b.dataset.usable !== _uStr) _b.dataset.usable = _uStr;
        const _cStr = String(_sp.cd);
        if (_b.dataset.cd !== _cStr) _b.dataset.cd = _cStr;
        if (_b.dataset.hotkey !== _sp.hotkey) _b.dataset.hotkey = _sp.hotkey;
        if (_b.title !== _sp.title) _b.title = _sp.title;
        if (_b.dataset.skSig !== _sp.sig) {
          _b.dataset.skSig = _sp.sig;
          _b.innerHTML = _sp.bodyHtml;
        }
      }
      const _mf = document.getElementById('btnHudMoveFwd'), _mb = document.getElementById('btnHudMoveBack'), _ps = document.getElementById('btnHudPass'), _fl = document.getElementById('btnHudFlee');
      const _aliveCnt = combat ? combat.heroes.filter(x => !x.dead).length : 4;
      const _enU = isEn();
      if (_mf) { _mf.disabled = !(canAct && (!combat || h.rank > 1)); _mf.title = _enU ? '[E] Move Forward 1 Rank' : '[E] 前进 1 格'; const _sp = _mf.querySelectorAll('span')[1]; if (_sp && _sp.textContent !== t.moveFwd) _sp.textContent = t.moveFwd; }
      if (_mb) { _mb.disabled = !(canAct && (!combat || h.rank < _aliveCnt)); _mb.title = _enU ? '[Q] Move Back 1 Rank' : '[Q] 后撤 1 格'; const _sp = _mb.querySelectorAll('span')[1]; if (_sp && _sp.textContent !== t.moveBack) _sp.textContent = t.moveBack; }
      if (_ps) { _ps.disabled = !canAct; _ps.title = _enU ? '[P] Pass Turn' : '[P] 跳过本回合'; const _pTxt = _enU ? 'Pass' : '跳过'; const _sp = _ps.querySelectorAll('span')[1]; if (_sp && _sp.textContent !== _pTxt) _sp.textContent = _pTxt; }
      if (_fl) { _fl.disabled = !canAct; _fl.title = _enU ? 'Attempt to Flee Battle' : '尝试撤离当前战斗'; const _fTxt = _enU ? 'Flee' : '逃跑'; const _sp = _fl.querySelectorAll('span')[1]; if (_sp && _sp.textContent !== _fTxt) _sp.textContent = _fTxt; }
    } else {
      row.innerHTML = _skillSpecs.map(_sp => `<button class="${_sp.cls}" style="position:relative" data-sk="${_sp.sk.id}" data-hotkey="${_sp.hotkey}" title="${escapeHtml(_sp.title)}" data-usable="${_sp.usable ? '1' : '0'}" data-cd="${_sp.cd}" data-sk-sig="${escapeHtml(_sp.sig)}">${_sp.bodyHtml}</button>`).join('') + `
        <button class="dd-util-btn" id="btnHudMoveFwd" title="${isEn() ? '[E] Move Forward 1 Rank' : '[E] 前进 1 格'}" ${(canAct && (!combat || h.rank > 1)) ? '' : 'disabled'}><span>${(window.DDSkillIcons && window.DDSkillIcons.renderActionIcon) ? window.DDSkillIcons.renderActionIcon('move_fwd', 18) : '➡'}</span><span>${t.moveFwd}</span></button>
        <button class="dd-util-btn" id="btnHudMoveBack" title="${isEn() ? '[Q] Move Back 1 Rank' : '[Q] 后撤 1 格'}" ${(canAct && (!combat || h.rank < combat.heroes.filter(x => !x.dead).length)) ? '' : 'disabled'}><span>${(window.DDSkillIcons && window.DDSkillIcons.renderActionIcon) ? window.DDSkillIcons.renderActionIcon('move_back', 18) : '⬅'}</span><span>${t.moveBack}</span></button>
        <button class="dd-util-btn" id="btnHudPass" title="${isEn() ? '[P] Pass Turn' : '[P] 跳过本回合'}" ${canAct ? '' : 'disabled'}><span>${(window.DDSkillIcons && window.DDSkillIcons.renderActionIcon) ? window.DDSkillIcons.renderActionIcon('pass', 18) : '⏸'}</span><span>${isEn() ? 'Pass' : '跳过'}</span></button><button class="dd-util-btn dd-util-flee" id="btnHudFlee" title="${isEn() ? 'Attempt to Flee Battle' : '尝试撤离当前战斗'}" style="margin-left:8px;border-color:rgba(244,63,94,0.55);" ${canAct ? '' : 'disabled'}><span>${(window.DDSkillIcons && window.DDSkillIcons.renderActionIcon) ? window.DDSkillIcons.renderActionIcon('flee', 18) : '🏃'}</span><span>${isEn() ? 'Flee' : '逃跑'}</span></button>`;
    }

    const descEl = document.getElementById('hudSkillDesc');
    const _skShortHud = (s) => {
      if (!s) return '';
      const _tplH = DD_HERO_BY_ID[h.id];
      const _tplS = _tplH && Array.isArray(_tplH.skills) ? _tplH.skills.find(x => x && x.id === s.id) : null;
      const _enMode = isEn();
      const _sName = _enMode ? (s.en_name || (_tplS && _tplS.en_name) || s.name) : s.name;
      const _sDesc = _enMode ? (s.en_desc || (_tplS && _tplS.en_desc) || s.desc || '') : (s.desc || '');
      const bits = [];
      if (s.dmgMax > 0) bits.push(_enMode ? `DMG ${s.dmgMin}-${s.dmgMax}` : `伤害 ${s.dmgMin}-${s.dmgMax}`);
      if (s.crit >= 10) bits.push(_enMode ? `CRIT +${s.crit}%` : `暴击 +${s.crit}%`);
      if (s.cooldown > 0) bits.push(_enMode ? `CD ${s.cooldown}T` : `冷却 ${s.cooldown}回合`);
      const meta = bits.length ? `<span class="sd-hl-meta">[${bits.join(' · ')}]</span>` : '';
      const _isSupS = (s.type === 'heal' || s.type === 'buff' || s.targetScope === 'ally' || s.targetScope === 'all_allies' || s.targetScope === 'self');
      const _wSt = getSkillWeaknessBreakState(s, _isSupS);
      const _wMeta = _wSt === 2
        ? `<span class="sd-hl-meta sd-hl-break">${_enMode ? '[💥 Break Ready!]' : '[💥 可立即破防!]'}</span>`
        : (_wSt === 1 ? `<span class="sd-hl-meta sd-hl-weak">${_enMode ? '[⚡ Hits Weakness]' : '[⚡ 命中弱点·削盾]'}</span>` : '');
      const descHtml = _enMode ? escapeHtml(_sDesc) : (window.DDFormatSkillDescHtml ? window.DDFormatSkillDescHtml(_sDesc) : escapeHtml(_sDesc));
      return `<span><b style="color:var(--gold-hi)">${escapeHtml(_sName)}</b> ${meta}${_wMeta}${descHtml}</span>`;
    };
    if (armedAoeSkillId) {
      const aObj = h.skills.find(x => x.id === armedAoeSkillId);
      if (aObj) descEl.innerHTML = `${_skShortHud(aObj)}<span style="color:#ffd166;white-space:nowrap;font-weight:800">${isEn() ? '⚡ Tap again!' : '⚡ 再点施放'}</span>`;
    } else if (selectedSkillId) {
      const sObj = h.skills.find(x => x.id === selectedSkillId);
      if (sObj) descEl.innerHTML = `${_skShortHud(sObj)}<span style="color:#ff99ac;white-space:nowrap">${t.tapTargetHint}</span>`;
    } else if (canAct) { const _fsT = document.getElementById('ddFormulaStrip'); if (_fsT) { _fsT.innerHTML = ''; } const _anyUsable = row.querySelector('[data-usable="1"]'); descEl.textContent = _anyUsable ? t.turnPrompt(isEn() ? (h.en_name || h.zh_name) : h.zh_name) : (isEn() ? '⚠️ No usable skills at this rank — Move or Pass turn.' : '⚠️ 当前站位无可用技能 — 请点击前进/后撤换位或跳过回合。'); }
    else descEl.textContent = (combat && combat.status === 'ongoing') ? t.waitEnemy : ((combat && combat.status === 'victory') ? (isEn() ? '🏆 Battle Victory!' : '🏆 战斗胜利！请领取战利品或继续探索') : t.explorePrompt(isEn() ? (h.en_name || h.zh_name) : h.zh_name));

    row.querySelectorAll('[data-sk]').forEach(btn => {
      const sk = h.skills.find(x => x.id === btn.dataset.sk);
      btn.onmouseenter = () => { if (sk) descEl.innerHTML = _skShortHud(sk); };
      btn.onclick = () => {
        if (!sk) return;
        const cd = Math.max(0, Math.floor(Number((h.cooldowns && h.cooldowns[sk.id]) || 0)) || 0);
        const inRank = !combat || DDCombat.unitCoversAnyRank(h, sk.fromRanks);
        const hasTarget = hasValidTarget(sk);
        if (btn.dataset.usable !== '1') {
          let reason = isEn() ? 'Not in active combat turn' : '当前不在该英雄的战斗行动回合';
          if (canAct && cd > 0) reason = isEn() ? `Cooldown: ${cd}T left` : `技能冷却中（剩余 ${cd} 回合）`;
          else if (canAct && !inRank) reason = isEn() ? `Requires rank ${sk.fromRanks.join('/')}` : `站位不符（需站位 ${(sk.fromRanks || []).join('/')} 号位）`;
          else if (canAct && !hasTarget) reason = isEn() ? 'No valid target in range — select another skill' : '当前射程内无合法目标，请先选有效目标或切换技能';
          descEl.innerHTML = `${_skShortHud(sk)}<span style="color:#ff99ac;white-space:nowrap">⚠️ ${reason}</span>`;
          showBanner(`${reason}`, true);
          return;
        }
        const isInstantScope = (sk.targetScope === 'self' || sk.targetScope === 'all_allies' || sk.targetScope === 'all' || sk.targetScope === 'front2' || sk.targetScope === 'back2');
        if (isInstantScope) {
          if (armedAoeSkillId === sk.id) {
            armedAoeSkillId = null;
            selectedSkillId = null;
            executeSingleStepAnimated({ action: 'skill', skill: sk }, () => runUntilHeroTurnAnimated());
          } else {
            selectedSkillId = null;
            armedAoeSkillId = sk.id;
            renderDungeonAll();
          }
        } else if (selectedSkillId === sk.id) {
          armedAoeSkillId = null; selectedSkillId = null;
          const hint = isEn() ? 'Skill selection canceled' : '已取消技能选中';
          descEl.innerHTML = `<span><b style="color:var(--gold-hi)">${sk.name}</b>: ${hint}</span>`;
          renderDungeonAll();
        } else {
          armedAoeSkillId = null;
          selectedSkillId = sk.id;
          renderDungeonAll();
        }
      };
    });
    const mf = document.getElementById('btnHudMoveFwd'), mb = document.getElementById('btnHudMoveBack'), fl = document.getElementById('btnHudFlee');
    if (mf) mf.onclick = () => { if (canAct) executeSingleStepAnimated({ action: 'move', delta: -1 }, () => runUntilHeroTurnAnimated()); };
    if (mb) mb.onclick = () => { if (canAct) executeSingleStepAnimated({ action: 'move', delta: 1 }, () => runUntilHeroTurnAnimated()); };
    const ps = document.getElementById('btnHudPass'); if (ps) ps.onclick = () => { if (canAct) executeSingleStepAnimated({ action: 'pass' }, () => runUntilHeroTurnAnimated()); }; if (fl) fl.onclick = () => { if (canAct) executeSingleStepAnimated({ action: 'flee' }, () => runUntilHeroTurnAnimated()); };
    if (window.DDCombatTacticalPreview && typeof window.DDCombatTacticalPreview.refreshSkillPreview === 'function') {
      window.DDCombatTacticalPreview.refreshSkillPreview();
    }
  }

  function renderHudCenterPanel() {
    const exp = G.exp; if (!exp) return;
    const supEl = document.getElementById('cPaneSupplies');
    const _supHeroes = combat
      ? combat.heroes
      : G.partyUids.map(uid => G.roster.find(h => h.uid === uid)).filter(Boolean);
    const _supHeroSig = _supHeroes.map(h => `${h.rosterUid || h.uid}:${Math.round(h.hp || 0)}:${Math.round(h.stress || 0)}`).join('|');
    const _supTorch = Math.round(Number(combat ? combat.torch : exp.torch) || 0);
    const supSig = `${isEn() ? '1' : '0'}|${inspectHeroUid || ''}|${_supTorch}|${_supHeroSig}|` + SUPPLY_DEFS.map(s => exp.supplies[s.id] || 0).join(',');
    if (supEl.dataset.supSig !== supSig) {
      supEl.dataset.supSig = supSig;
      supEl.innerHTML = SUPPLY_DEFS.map(s => {
        const cnt = exp.supplies[s.id] || 0;
        return `<div class="supply-item ${cnt <= 0 ? 'empty' : ''}" role="button" tabindex="${cnt > 0 ? '0' : '-1'}" aria-disabled="${cnt <= 0 ? 'true' : 'false'}" data-sup="${s.id}" title="${isEn() ? s.descEn : s.descZh}">
          <span class="s-cnt">${cnt}</span><span class="s-ico">${s.icon}</span><span class="s-nm">${isEn() ? s.en : s.zh}</span><span class="s-desc">${isEn() ? s.descEn : s.descZh}</span>
        </div>`;
      }).join('');
      supEl.querySelectorAll('[data-sup]').forEach(el => {
        el.onclick = () => useSupply(el.dataset.sup);
        el.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); useSupply(el.dataset.sup); } };
      });
      if (window.DDSupplyTriageBar && typeof window.DDSupplyTriageBar.mountSupplyTriage === 'function') {
        const _expView = combat ? Object.assign({}, exp, { torch: combat.torch }) : exp;
        window.DDSupplyTriageBar.mountSupplyTriage(supEl, _expView, _supHeroes, inspectHeroUid, getHeroMaxHp, isEn(), (uid) => {
          inspectHeroUid = uid;
          supEl.dataset.supSig = '';
          renderHudCenterPanel();
        });
      }
    }
    const lootEl = document.getElementById('cPaneLoot');
    const _lootRooms = (exp.map && Array.isArray(exp.map.rooms)) ? exp.map.rooms : (Array.isArray(exp.rooms) ? exp.rooms : []); const _lootVisitedCnt = _lootRooms.filter(r => r && r.visited).length;
    const _partyHeroesForLoot = (G.partyUids || []).map(uid => G.roster.find(x => x.uid === uid)).filter(Boolean);
    const _eqSig = _partyHeroesForLoot.map(h => Object.values(h.equipment || {}).join(',')).join(';');
    const lootSig = `${exp.lootGold}|${G.gold || 0}|${exp.lootOre || 0}|${exp.lootHeirlooms || 0}|${exp.floor || 1}|${_lootVisitedCnt}|${G.lang}|${combat ? 1 : 0}|${_eqSig}|${exp.lootItems.length}:${exp.lootItems[exp.lootItems.length - 1] || ''}`;
    if (lootEl.dataset.lootSig !== lootSig) {
      lootEl.dataset.lootSig = lootSig;
      if (window.DDDungeonLootSummary && typeof window.DDDungeonLootSummary.renderLootPaneHtml === 'function') {
        const _setsById = {};
        if (typeof DD_SETS !== 'undefined' && Array.isArray(DD_SETS)) {
          DD_SETS.forEach(st => { if (st && st.id) _setsById[st.id] = st; });
        }
        lootEl.innerHTML = window.DDDungeonLootSummary.renderLootPaneHtml(exp, DD_EQUIP_BY_ID, isEn(), {
          partyHeroes: _partyHeroesForLoot,
          inCombat: Boolean(combat),
          vault: G.vault || [],
          liveGold: G.gold || 0,
          canEquipFn: typeof canEquipInSlot === 'function' ? canEquipInSlot : null,
          setsById: _setsById,
        });
        window.DDDungeonLootSummary.syncLootTabBadge(exp, isEn());
        if (!lootEl.dataset.lootClickBound) {
          lootEl.dataset.lootClickBound = '1';
          lootEl.addEventListener('click', (ev) => {
            const pickBtn = ev.target.closest('[data-loot-equip-hero]');
            if (pickBtn) {
              ev.stopPropagation();
              if (combat) {
                showBanner(isEn() ? 'Equip is available right after combat!' : '战斗中无法换装，脱战后可立即穿戴！', true);
                return;
              }
              const hUid = pickBtn.dataset.lootEquipHero;
              const eqId = pickBtn.dataset.lootEquipItem;
              const hero = G.roster.find(x => x.uid === hUid);
              const it = DD_EQUIP_BY_ID[eqId];
              const vIdx = (G.vault || []).indexOf(eqId);
              if (!hero || !it || vIdx < 0) return;
              const compatSlots = (typeof getCompatibleSlots === 'function')
                ? getCompatibleSlots(it).filter(s => canEquipInSlot(it, s, hero.id))
                : [it.slot];
              const targetSlot = compatSlots.find(s => !(hero.equipment && hero.equipment[s])) || compatSlots[0];
              if (!targetSlot || (typeof canEquipInSlot === 'function' && !canEquipInSlot(it, targetSlot, hero.id))) {
                showBanner(isEn() ? '⛔ This gear is restricted to its signature hero!' : '⛔ 该装备仅限专属英雄穿戴！', true);
                return;
              }
              if (typeof ensureHeroRpgFields === 'function') ensureHeroRpgFields(hero);
              if (!hero.equipment) hero.equipment = {};
              G.vault.splice(vIdx, 1);
              if (hero.equipment[targetSlot]) {
                G.vault.push(hero.equipment[targetSlot]);
              }
              hero.equipment[targetSlot] = eqId;
              if (hero.enhanceMap) {
                if ((it.enhanceLv || 0) > (hero.enhanceMap[eqId] || 0)) hero.enhanceMap[eqId] = it.enhanceLv;
                else if ((hero.enhanceMap[eqId] || 0) > (it.enhanceLv || 0)) it.enhanceLv = hero.enhanceMap[eqId];
              }
              if (typeof clampHeroHp === 'function') clampHeroHp(hero);
              persist();
              if (typeof updateHamletHud === 'function') updateHamletHud();
              lootEl.dataset.lootSig = '';
              renderDungeonAll();
              const hLabel = isEn() ? (hero.en_name || hero.name) : (hero.zh_name || hero.name);
              const iLabel = isEn() ? (it.en_name || it.name) : it.name;
              showBanner(isEn() ? `${hLabel} equipped [${iLabel}] in real time!` : `${hLabel} 已实时穿戴【${iLabel}】！`);
              return;
            }
            const toggleBtn = ev.target.closest('[data-loot-equip-toggle]');
            if (toggleBtn) {
              ev.stopPropagation();
              if (combat || toggleBtn.dataset.lootInCombat === '1') {
                showBanner(isEn() ? 'Equip is available right after combat!' : '战斗中无法换装，脱战后可立即穿戴！', true);
                return;
              }
              const rowIdx = toggleBtn.dataset.lootEquipToggle;
              const picker = lootEl.querySelector(`[data-loot-picker-for="${rowIdx}"]`);
              if (picker) {
                const willOpen = !picker.classList.contains('open');
                lootEl.querySelectorAll('.dd-loot-hero-picker.open').forEach(el => el.classList.remove('open'));
                if (willOpen) picker.classList.add('open');
              }
              return;
            }
            const expTrigger = ev.target.closest('[data-loot-expand]');
            if (expTrigger) {
              const rowIdx = expTrigger.dataset.lootExpand;
              const detail = lootEl.querySelector(`[data-loot-detail-for="${rowIdx}"]`);
              if (detail) detail.classList.toggle('open');
            }
          });
        }
      } else {
        lootEl.innerHTML = [`<div>🪙 <b style="color:var(--gold-hi)">+${exp.lootGold}G</b></div>`]
          .concat(exp.lootItems.map(id => { const it = DD_EQUIP_BY_ID[id]; return it ? `<div>🎁 <b>${escapeHtml(it.name)}</b> (${escapeHtml(it.setZh || '')})</div>` : ''; })).join('');
      }
    }
    const logEl = document.getElementById('cPaneLog');
    const logSig = (G.lang || 'zh') + ':' + exp.log.length + ':' + (typeof exp.log[exp.log.length - 1] === 'object' ? JSON.stringify(exp.log[exp.log.length - 1]) : (exp.log[exp.log.length - 1] || ''));
    if (logEl.dataset.logSig === logSig) return;
    logEl.dataset.logSig = logSig;
    const _translateLogLine = (entry, toEn) => {
      if (entry && typeof entry === 'object') {
        return toEn ? (entry.en || entry.zh || '') : (entry.zh || entry.en || '');
      }
      let s = String(entry || '');
      if (!toEn || !/[\u4e00-\u9fff]/.test(s)) return s;
      // Lazily build cached ZH->EN lookup maps for heroes, monsters, skills, 48 reactions, and sets
      if (!window.__ddLogEnDictCache) {
        const dyn = new Map();
        const add = (zh, en) => {
          if (zh && en && typeof zh === 'string' && typeof en === 'string' && /[\u4e00-\u9fff]/.test(zh)) {
            if (!dyn.has(zh)) dyn.set(zh, en);
          }
        };
        if (typeof DD_HEROES !== 'undefined' && Array.isArray(DD_HEROES)) {
          DD_HEROES.forEach(hh => {
            if (!hh) return;
            add(hh.zh_name, hh.en_name);
            if (Array.isArray(hh.skills)) hh.skills.forEach(sk => sk && add(sk.name, sk.en_name || sk.nameEn));
          });
        }
        if (typeof DD_MONSTERS !== 'undefined' && Array.isArray(DD_MONSTERS)) {
          DD_MONSTERS.forEach(mm => {
            if (!mm) return;
            add(mm.zh_name, mm.en_name);
            if (Array.isArray(mm.skills)) mm.skills.forEach(sk => sk && add(sk.name, sk.en_name || sk.nameEn));
          });
        }
        if (typeof DD_REACTIONS !== 'undefined' && Array.isArray(DD_REACTIONS)) {
          DD_REACTIONS.forEach(rx => rx && add(rx.name || rx.zh, rx.en || rx.en_name));
        }
        if (typeof DD_EQUIPMENT_SETS !== 'undefined' && DD_EQUIPMENT_SETS && typeof DD_EQUIPMENT_SETS === 'object') {
          Object.values(DD_EQUIPMENT_SETS).forEach(st => st && add(st.zh || st.name, st.en || st.en_name));
        }
        if (typeof DD_REGIONS !== 'undefined' && Array.isArray(DD_REGIONS)) {
          DD_REGIONS.forEach(rg => rg && add(rg.zh_name || rg.name, rg.en_name || rg.short_en));
        }
        window.__ddLogEnDictCache = Array.from(dyn.entries()).sort((a, b) => b[0].length - a[0].length);
      }
      // First apply structured regex patterns for fluent English combat sentences
      s = s.replace(/[【\[]持续伤害[】\]]\s*(.+?)\s*受到\s*(\d+)\s*点异常伤害[！!]?/g, '[DoT] $1 took $2 DoT DMG!');
      s = s.replace(/[【\[]举盾掩护[】\]]\s*(.+?)\s*为残血同伴撑起\s*\+?(\d+)\s*护盾[！!]?/g, '[Shield Cover] $1 granted wounded ally +$2 Shield!');
      s = s.replace(/[【\[]蓄潮护盾[】\]]\s*(.+?)\s*吸收\s*(\d+)\s*伤害\s*[（(]余盾\s*(\d+)[）)][！!]?/g, '[Tide Shield] $1 absorbed $2 DMG ($3 left)!');
      s = s.replace(/[【\[]暴击治疗[】\]]/g, '[CRIT Heal]');
      s = s.replace(/[【\[]族群狂怒[】\]]\s*(.+?)\s*见同伴倒下提速\s*([+\d]+)\s*\/\s*增伤\s*([+\d%]+)[！!]?/g, '[Pack Fury] $1 enraged by fallen ally: SPD $2 / DMG $3!');
      s = s.replace(/[【\[]噬尸狂化[】\]]\s*(.+?)\s*吞食尸体回血\s*([+\d]+)\s*且增伤\s*([+\d%]+)[！!]?/g, '[Corpse Feast] $1 devoured a corpse: HP $2 & DMG $3!');
      s = s.replace(/[【\[]强音拍·破浪音波[】\]]\s*(\d+%?)穿甲\+(\d+%?)增伤[，,]\s*将\s*(.+?)\s*击退\s*(\d+)\s*格[！!]?/g, '[Forte · Wave Lance] $1 Armor Pen +$2 DMG, knocked $3 back $4 rank!');
      s = s.replace(/[【\[]和弦拍·潮汐咏叹[】\]]\s*清除\s*(.+?)\s*流血\/灼烧\/枯萎[，,]\s*残血额外赋予\s*([+\d]+)\s*护盾[！!]?/g, '[Chord · Tidal Hymn] cleansed $1\'s DoTs & granted $2 bonus Shield!');
      s = s.replace(/[【\[]和弦拍·海妖回响[】\]]\s*全队减压\s*(\d+)[！!]?/g, '[Chord · Siren Echo] Party Stress -$1!');
      s = s.replace(/[【\[]强音拍·贝壳共鸣[】\]]\s*(.+?)\s*获得\s*(\d+)\s*回合反击[，,]\s*全队暴击\s*([+\d%]+)\s*[（(](\d+)回合[）)]\s*并震荡敌方前排造成\s*([\d\-]+)\s*真伤[！!]?/g, '[Forte · Shell Resonance] $1 gained $2T Riposte, Party CRIT $3 ($4T) & shocked enemy front for $5 True DMG!');
      s = s.replace(/[【\[]扰阵冲撞[】\]]\s*(.+?)\s*撞退前排英雄\s*(\d+)\s*格[！!]?/g, '[Disrupt Charge] $1 knocked front hero back $2 rank!');
      s = s.replace(/[【\[]超载链爆[】\]]\s*元素共振达到临界[！!]\s*额外造成\s*(\d+)\s*共振伤[，,]\s*全队最高压英雄减压\s*(\d+)[！!]?/g, '[Overload Chain] Elemental resonance critical! +$1 resonance DMG & highest-stress hero -$2 Stress!');
      s = s.replace(/处于\s*(眩晕|冻结|惊恐|失神)\s*状态[，,]?\s*跳过本回合[！!]?/g, (_, st) => `is ${({ '眩晕': 'Stunned', '冻结': 'Frozen', '惊恐': 'Panicked', '失神': 'Dazed' }[st] || st)} and skipped turn!`);
      s = s.replace(/[【\[]凌空断首[】\]]\s*(.+?)\s*(\d+)号位处决触发凌空断首[，,]\s*必暴且伤害\s*([+\d%]+)[！!]?/g, '[Sky Guillotine] $1 executed from Rank $2: guaranteed CRIT & DMG $3!');
      s = s.replace(/(\d+)号位处决触发/g, 'Rank $1 execute triggered ');
      s = s.replace(/必暴且/g, 'guaranteed CRIT & ');
      s = s.replace(/[【\[]强音拍·潮汐咏叹[】\]]\s*清除\s*(.+?)\s*减益[，,]\s*赋予\s*伤害\s*([+\d%]+)\s*[（(](\d+)回合[）)]并恢复火把\s*([+\d]+)[！!]?/g, '[Forte · Tidal Hymn] cleansed $1\'s debuffs, granted $2 DMG ($3T) & Torch $4!');
      s = s.replace(/[【\[]和弦拍·贝壳共鸣[】\]]\s*(.+?)\s*获得(\d+)回合反击并清除眩晕\/减速[，,]\s*(.+?)\s*自身闪避\s*([+\d]+)\s*[（(](\d+)回合[）)][！!]?/g, '[Chord · Shell Resonance] $1 gained $2T Riposte & cleansed Stun/Slow; $3 gained $4 DODGE ($5T)!');
      s = s.replace(/[【\[]音律连携[】\]]\s*交替变奏成功[！!]\s*(.+?)\s*自身减压\s*(\d+)\s*并回血\s*([+\d]+)[，,]\s*切换至[【\[](和弦拍|强音拍)[】\]][！!]?/g, (_, who, st, hp, mode) => `[Tempo Link] Tempo shift! ${who} -${st} Stress & ${hp} HP, switched to [${mode === '和弦拍' ? 'Chord' : 'Forte'}]!`);
      s = s.replace(/战斗胜利[！!]\s*耗时\s*(\d+)\s*回合\s*·\s*战利品金币\s*([+\d]+)[。.]?/g, 'Victory! $1 rounds · Loot $2G.');
      s = s.replace(/战斗失败[！!。.]?/g, 'Defeat!');
      s = s.replace(/[【\[]元素反应·([^】\]]+)[】\]]\s*在\s*(.+?)\s*身上引爆[，,]\s*造成\s*(\d+)\s*反应爆发伤害[！!]?/g, '[Reaction · $1] detonated on $2 for $3 burst DMG!');
      s = s.replace(/(^|\s)([^\s\]]+(?:\s+[^\s的]+)?)\s*的「([^」]+)」被\s*(.+?)\s*闪避[！!]?/g, '$1$2\'s "$3" was DODGED by $4!');
      s = s.replace(/(^|\s)([^\s\]]+(?:\s+[^\s的]+)?)\s*的「([^」]+)」被\s*(.+?)\s*抵抗[！!]?/g, '$1$2\'s "$3" was RESISTED by $4!');
      s = s.replace(/(.+?)\s*倒下并化为尸体占位[。.]?/g, '$1 fell and left a corpse.');
      s = s.replace(/(.+?)\s*被彻底消灭[！!。.]?/g, '$1 was completely destroyed!');
      s = s.replace(/(.+?)\s*被彻底击碎消散[！!。.]?/g, '$1 was shattered and destroyed!');
      s = s.replace(/\[持续(?:治疗|healed)\]\s*(.+?)\s*(?:恢复了?|回复了?|restored了?)\s*(\d+)\s*(?:点?生命|HP)[！!。.]?/gi, '[Regen] $1 restored $2 HP!');
      s = s.replace(/\[持续(?:减压|Calm)\]\s*(.+?)\s*(?:减压|缓解了?|relieved)\s*(\d+)\s*(?:点?压力|Stress)[！!。.]?/gi, '[Calm] $1 relieved $2 Stress!');
      s = s.replace(/(.+?)\s*(?:获得了?|获得)\s*(\d+)\s*(?:点?护盾|Shield)[！!。.]?/g, '$1 gained $2 Shield!');
      s = s.replace(/(.+?)\s*带领(?:小队|Party)\s*成功逃离战斗[！!。.]?/gi, '$1 led the party to retreat safely!');
      s = s.replace(/标记\s*(.+?)\s*[（(](\d+)\s*(?:回合|T)[）)][，,]?\s*(?:并为|&\s*为)\s*(.+?)\s*(?:减压|Stress\s*-\s*)\s*(\d+)[！!。.]?/gi, 'Marked $1 ($2T) & relieved $4 Stress on $3!');
      s = s.replace(/([A-Za-z]+)\s*了\b/g, '$1');
      s = s.replace(/为\s*(.+?)\s*恢复了?\s*(\d+)\s*点?生命[，,。.]?\s*并减压\s*(\d+)[！!]?/g, 'restored $2 HP to $1 & -$3 Stress!');
      s = s.replace(/为\s*(.+?)\s*回复了?\s*(\d+)\s*点?生命[，,。.]?\s*并减压\s*(\d+)[！!]?/g, 'restored $2 HP to $1 & -$3 Stress!');
      s = s.replace(/为\s*(.+?)\s*恢复了?\s*(\d+)\s*点?生命[。.]?/g, 'restored $2 HP to $1.');
      s = s.replace(/为\s*(.+?)\s*回复了?\s*(\d+)\s*点?生命[。.]?/g, 'restored $2 HP to $1.');
      s = s.replace(/并减压\s*(\d+)[！!]?/g, ' & -$1 Stress!');
      s = s.replace(/使用「([^」]+)」命中\s*/g, 'used "$1" on ');
      s = s.replace(/施放「([^」]+)」命中\s*/g, 'cast "$1" on ');
      s = s.replace(/使用「([^」]+)」/g, 'used "$1"');
      s = s.replace(/施放「([^」]+)」/g, 'cast "$1"');
      // Replace cached entity/skill/reaction/set names (longest first)
      const cache = window.__ddLogEnDictCache;
      for (let i = 0; i < cache.length; i++) {
        if (s.indexOf(cache[i][0]) >= 0) s = s.split(cache[i][0]).join(cache[i][1]);
      }
      if (!/[\u4e00-\u9fff]/.test(s)) return s;
      const pairs = [
        ['【永久阵亡】', '[PERMADEATH] '], ['[战利品折算]', '[Loot Salvage]'], ['[入袋]', '[Loot]'],
        ['[奇物·', '[Curio · '], ['[饥饿检定]', '[Hunger Check]'], ['[饥饿折磨]', '[Starving]'],
        ['[新手启程保底]', '[Novice Drop Aid]'], ['未掉落杂装，转化为远征补给', 'Converted salvage into expedition supplies'],
        ['【持续伤害】', '[DoT]'], ['【举盾掩护】', '[Shield Cover]'], ['【弱点击破】', '[BREAK]'],
        ['【破防】', '[BREAK]'], ['【套装触发】', '[Set Proc]'], ['【区域魂】', '[Set Soul]'],
        ['点异常伤害', ' DoT DMG'], ['反应爆发伤害', ' Reaction burst DMG'], ['点真实伤害', ' True DMG'],
        ['倒下并化为尸体占位', ' fell and left a corpse'], ['为残血同伴撑起', ' granted wounded ally '],
        ['身上引爆', ' detonated'], ['陷入死门', ' hit Death\'s Door'], ['抵抗死门', ' resisted Deathblow'],
        ['跳过本回合', ' skipped turn'], ['精铁', 'Ore'], ['传家宝', 'Heirlooms'],
        ['命中', ' hit '], ['受到', ' took '], ['使用', ' used '], ['施放', ' cast '],
        ['对', ' on '], ['造成', ' dealt '], ['点伤害', ' DMG'], ['伤害', ' DMG'],
        ['暴击！', 'CRIT! '], ['暴击', 'CRIT'], ['未命中', 'MISS'], ['闪避', 'DODGE'],
        ['持续治疗', 'Regen'], ['持续减压', 'Calm'], ['恢复了', 'restored'], ['回复了', 'restored'], ['点生命', ' HP'],
        ['生命', 'HP'], ['标记', 'Marked'],
        ['减压', 'Stress -'], ['压力', 'Stress'], ['灼烧', 'Burn'], ['流血', 'Bleed'],
        ['枯萎', 'Blight'], ['剧毒', 'Blight'], ['冻结', 'Freeze'], ['感电', 'Shock'],
        ['眩晕', 'Stun'], ['护盾', 'Shield'], ['反击', 'Riposte'], ['援护', 'Guard'],
        ['击杀', 'slain'], ['阵亡', 'fallen'], ['陨落于', 'fell in '], ['已安葬至城镇墓园！', 'laid to rest in the Graveyard!'],
        ['触发元素反应', 'triggered Reaction'], ['元素反应', 'Reaction'], ['过载', 'Overload'],
        ['融化', 'Melt'], ['蒸发', 'Vaporize'], ['超导', 'Superconduct'], ['绽放', 'Bloom'],
        ['扩散', 'Swirl'], ['结晶', 'Crystallize'], ['瓦砾', 'rubble'], ['铁铲', 'Shovel'],
        ['探索高压心脏骤停！生命骤降至 1 并负伤！', ' suffered a Heart Attack from high stress! HP dropped to 1 & injured!'],
        ['全队', 'Party '], ['小队', 'Party '], ['干粮', 'Food'], ['火把', 'Torch'],
        ['在 ', 'on '], ['的', '\'s '], ['被', 'by '],
        ['和弦拍·海妖回响', 'Chord · Siren Echo'], ['和弦拍·潮汐咏叹', 'Chord · Tidal Hymn'],
        ['和弦拍·破浪音波', 'Chord · Wave Lance'], ['和弦拍·贝壳共鸣', 'Chord · Shell Resonance'],
        ['强音拍·潮汐咏叹', 'Forte · Tidal Hymn'], ['强音拍·破浪音波', 'Forte · Wave Lance'],
        ['强音拍·贝壳共鸣', 'Forte · Shell Resonance'], ['强音拍·破防反击爆发', 'Forte · Break Counter Burst'],
        ['和弦拍·护盾格挡安魂', 'Chord · Aegis Requiem'], ['凌空断首', 'Sky Guillotine'],
        ['残影副刃', 'Afterimage Blade'], ['寒尾破防', 'Frost Tail Break'], ['援护挡刀', 'Guard Intercept'],
        ['援护协反', 'Guard Counter'], ['护盾吸收', 'Shield Absorb'], ['持续减压', 'Stress HoT'],
        ['持续治疗', 'Heal HoT'], ['暴击汲魂', 'Crit Soul Siphon'], ['圣域不朽', 'Immortal Sanctuary'],
        ['星界分身', 'Astral Clone'], ['分身追击', 'Clone Follow-Up'], ['极寒凝滞', 'Deep Freeze'],
        ['极寒霜蚀', 'Frostbite'], ['机蜂超频', 'Drone Overclock'], ['无蜂代价', 'No-Drone Cost'],
        ['影袭收割', 'Shadow Reap'], ['潜影蓄势', 'Shadow Charge'], ['暗夜隐身', 'Night Stealth'],
        ['暗夜窃益', 'Buff Steal'], ['剑圣反噬', 'Blademaster Backlash'], ['剑意换步', 'Sword Step'],
        ['失衡处决', 'Stagger Execute'], ['弱点锁定', 'Weakpoint Lock'], ['先手突袭', 'Ambush'],
        ['死门生还', 'Death\'s Door Survived'], ['濒死抵抗', 'Deathblow Resisted'], ['濒死护佑', 'Near-Death Ward'],
        ['手操打断成功', 'Manual Interrupt!'], ['心脏骤停', 'Heart Attack'], ['不屈意志', 'Iron Will'],
        ['心智清明', 'Clear Mind'], ['心境澄明', 'Serene Mind'], ['压力上限', 'Max Stress'],
        ['斩杀嗜血', 'Execution Bloodlust'], ['清尸破阵', 'Corpse Clear'], ['昼夜切相', 'Day/Night Shift'],
        ['暖炉提灯照', 'Hearth Lantern'], ['极意元素链', 'Elemental Chain'], ['架势重整', 'Stance Reset'],
        ['姿态规避', 'Stance Evade'], ['契约代价', 'Pact Cost'], ['咒印反噬', 'Hex Backlash'],
        ['厄运转嫁', 'Hex Transfer'], ['冥秤裁定', 'Scale Judgment'], ['圣焰炸骸', 'Sacred Corpse Blast'],
        ['圣焰誓约爆', 'Sacred Oath Detonation'], ['异界幻雾', 'Eldritch Mist'], ['灵阵召唤', 'Spirit Summon'],
        ['灾厄引爆', 'Calamity Detonation'], ['照明锁定', 'Torch Lock'], ['献祭急救', 'Sacrifice Triage'],
        ['满编献祭', 'Full-Party Sacrifice'], ['偏执拒疗', 'Paranoid Refusal'], ['暴躁失控', 'Irrational Outburst'],
        ['惊恐后撤', 'Fearful Retreat'], ['严阵以待', 'Brace'], ['全军乱阵', 'Party Shuffled'],
        ['扰阵冲撞', 'Disrupt Charge'], ['玉碎护佑', 'Jade Shatter Ward'], ['疾风连携', 'Gale Link'],
        ['盾反震击', 'Shield Counter Shock'], ['破绽处决', 'Expose Execute'], ['破阵失衡', 'Formation Stagger'],
        ['破隐共享', 'Unstealth Share'], ['破隐狙杀', 'Unstealth Snipe'], ['破隐窃魂', 'Unstealth Siphon'],
        ['破隐飞刃', 'Unstealth Dagger'], ['神经瘫痪', 'Neural Paralysis'], ['窑变涅槃', 'Kiln Nirvana'],
        ['篝火守夜', 'Campfire Watch'], ['精神折磨', 'Affliction'], ['绝望放弃', 'Hopeless Pass'],
        ['羁绊协战', 'Bond Assist'], ['美德护心', 'Virtue Shield'], ['美德振奋', 'Virtue Rally'],
        ['美德觉醒', 'Virtue Awakened'], ['荆棘反伤', 'Thorns Reflect'], ['蚀命转嫁', 'Life Drain Transfer'],
        ['蜂哨联动', 'Drone Whistle Link'], ['血咒代价', 'Blood Hex Cost'], ['血咒超载', 'Blood Hex Overload'],
        ['血杯免死', 'Chalice Death Ward'], ['血杯破灭', 'Chalice Shattered'], ['血阵代价', 'Blood Array Cost'],
        ['补釉粘瓷甲', 'Glaze Porcelain Armor'], ['败血瘟疫', 'Septic Plague'], ['赏金处决', 'Bounty Execute'],
        ['超载链爆', 'Overload Chain'], ['迅捷连动', 'Swift Extra Turn'], ['过热爆发', 'Overheat Burst'],
        ['过载余震', 'Overload Aftershock'], ['过载引爆', 'Overload Detonate'], ['过载蓄能', 'Overload Charge'],
        ['连杀追猎', 'Kill Streak Hunt'], ['遭敌伏击', 'Ambushed!'], ['重伤抑制', 'Grievous Wound'],
        ['重整阵型', 'Regroup'], ['阵营光环', 'Faction Aura'], ['阶段反制成功', 'Phase Countered!'],
        ['阶段预警释放', 'Phase Telegraph Fired'], ['雾影偏折', 'Mist Deflect'], ['青花碎瓷', 'Porcelain Shards'],
        ['高光暴露', 'Spotlight Expose'], ['高危蓄力释放', 'Charged Blast Released'], ['高危蓄力', 'High-Threat Charge'],
        ['高压泄压', 'Stress Vent'], ['高压锁链', 'High-Stress Chain'], ['魅惑倒戈', 'Charmed Betrayal'],
        ['魅惑失神', 'Charmed Daze'], ['魅惑转破绽', 'Charm Expose'],
        ['撞退前排英雄', ' knocked front hero back '], ['震荡敌方前排', ' shocked enemy front '],
        ['敌方前排', 'enemy front'], ['敌方后排', 'enemy back'], ['我方前排', 'ally front'], ['我方后排', 'ally back'],
        ['前排英雄', 'front hero'], ['后排英雄', 'back hero'], ['前排', 'front'], ['后排', 'back'],
        ['敌方', 'enemy '], ['我方', 'ally '], ['英雄', 'hero'], ['目标', 'target'], ['自身', 'self'],
        ['获得', ' gained '], ['震荡', ' shocked '], ['真伤', ' True DMG'], ['击退', ' knocked back '],
        ['撞退', ' knocked back '], ['拉扯', ' pulled '], ['护甲', 'ARM'], ['速度', 'SPD'], ['免伤', 'DMG Red'],
        ['必暴', 'Guaranteed CRIT'], ['触发', ' triggered '], ['吸收', ' absorbed '], ['余盾', 'Shield left '],
        ['号位', ' Rank '], ['处决', ' execute '], ['额外', ' bonus '], ['清除', ' cleansed '],
        ['残血', 'low-HP '], ['赋予', ' granted '], ['回合', 'T'], ['格', ' rank'],
        ['且', ' & '], ['并', ' & '], ['点', ' '],
        ['「', '"'], ['」', '"'], ['（', ' ('], ['）', ')'], ['【', '['], ['】', ']'], ['：', ': '], ['，', ', '], ['。', '.'], ['！', '!'], ['、', ', ']
      ];
      for (let i = 0; i < pairs.length; i++) {
        if (s.indexOf(pairs[i][0]) >= 0) s = s.split(pairs[i][0]).join(pairs[i][1]);
      }
      return s.replace(/\s{2,}/g, ' ').replace(/\s+([,\.!?:\)])/g, '$1').trim();
    };
    const _logEn = isEn();
    logEl.innerHTML = exp.log.slice(-40).map(l => {
      const s = _translateLogLine(l, _logEn);
      const cls = /反应|暴击|CRIT|美德|Reaction|Virtue/i.test(s) ? 'log-rx'
        : (/治疗|回复|减压|净化|援护|护盾|Heal|Restore|Stress\s*-|Purify|Guard|Shield/i.test(s) ? 'log-heal'
        : (/压力\s*\+|折磨|心脏骤停|阵亡|诅咒|Stress\s*\+|Afflict|Heart Attack|Fallen|Curse/i.test(s) ? 'log-stress'
        : (/战利品|入袋|精铁|传家宝|EXP|Loot|Ore|Heirloom/i.test(s) ? 'log-loot'
        : (/造成|灼烧|流血|枯萎|伤|dmg|Burn|Bleed|Blight/i.test(s) ? 'log-dmg' : ''))));
      return `<div class="${cls}">${escapeHtml(s)}</div>`;
    }).join('');
    if (window.DDCombatUxSpeedLog && typeof window.DDCombatUxSpeedLog.enhanceLogPane === 'function') window.DDCombatUxSpeedLog.enhanceLogPane(logEl);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function buildRoomVectorBadge(type, x, y, r, color) {
    const s = (r * 0.56);
    const sw = (r >= 16 ? 1.8 : 1.45);
    const c = color || '#e7cfa0';
    switch (type) {
      case 'start':
        return `<path d="M${(x - s*0.72).toFixed(1)} ${(y + s*0.78).toFixed(1)} V${(y - s*0.1).toFixed(1)} A${(s*0.72).toFixed(1)} ${(s*0.72).toFixed(1)} 0 0 1 ${(x + s*0.72).toFixed(1)} ${(y - s*0.1).toFixed(1)} V${(y + s*0.78).toFixed(1)} M${(x - s*0.95).toFixed(1)} ${(y + s*0.78).toFixed(1)} H${(x + s*0.95).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
      case 'boss':
        return `<path d="M${(x - s*0.85).toFixed(1)} ${(y + s*0.62).toFixed(1)} L${(x - s*0.92).toFixed(1)} ${(y - s*0.42).toFixed(1)} L${(x - s*0.36).toFixed(1)} ${(y + s*0.08).toFixed(1)} L${x.toFixed(1)} ${(y - s*0.72).toFixed(1)} L${(x + s*0.36).toFixed(1)} ${(y + s*0.08).toFixed(1)} L${(x + s*0.92).toFixed(1)} ${(y - s*0.42).toFixed(1)} L${(x + s*0.85).toFixed(1)} ${(y + s*0.62).toFixed(1)} Z" fill="${c}" stroke="#120c16" stroke-width="0.9" stroke-linejoin="round"/>`;
      case 'treasure':
        return `<rect x="${(x - s*0.82).toFixed(1)}" y="${(y - s*0.42).toFixed(1)}" width="${(s*1.64).toFixed(1)}" height="${(s*1.12).toFixed(1)}" rx="1.6" fill="none" stroke="${c}" stroke-width="${sw}"/><path d="M${(x - s*0.82).toFixed(1)} ${(y + s*0.05).toFixed(1)} H${(x + s*0.82).toFixed(1)}" stroke="${c}" stroke-width="${sw}"/><rect x="${(x - s*0.18).toFixed(1)}" y="${(y - s*0.12).toFixed(1)}" width="${(s*0.36).toFixed(1)}" height="${(s*0.44).toFixed(1)}" rx="0.8" fill="${c}"/>`;
      case 'curio':
        return `<path d="M${(x - s*0.65).toFixed(1)} ${(y - s*0.62).toFixed(1)} H${(x + s*0.65).toFixed(1)} L${(x + s*0.35).toFixed(1)} ${(y + s*0.12).toFixed(1)} H${(x - s*0.35).toFixed(1)} Z M${x.toFixed(1)} ${(y + s*0.12).toFixed(1)} V${(y + s*0.68).toFixed(1)} M${(x - s*0.52).toFixed(1)} ${(y + s*0.68).toFixed(1)} H${(x + s*0.52).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
      case 'peddler':
        return `<path d="M${(x - s*0.35).toFixed(1)} ${(y - s*0.72).toFixed(1)} L${(x + s*0.35).toFixed(1)} ${(y - s*0.72).toFixed(1)} L${(x + s*0.2).toFixed(1)} ${(y - s*0.32).toFixed(1)} C${(x + s*0.82).toFixed(1)} ${(y - s*0.1).toFixed(1)} ${(x + s*0.82).toFixed(1)} ${(y + s*0.72).toFixed(1)} ${x.toFixed(1)} ${(y + s*0.72).toFixed(1)} C${(x - s*0.82).toFixed(1)} ${(y + s*0.72).toFixed(1)} ${(x - s*0.82).toFixed(1)} ${(y - s*0.1).toFixed(1)} ${(x - s*0.2).toFixed(1)} ${(y - s*0.32).toFixed(1)} Z" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linejoin="round"/><circle cx="${x.toFixed(1)}" cy="${(y + s*0.22).toFixed(1)}" r="${(s*0.18).toFixed(1)}" fill="${c}"/>`;
      case 'camp':
        return `<path d="M${x.toFixed(1)} ${(y - s*0.82).toFixed(1)} C${(x + s*0.68).toFixed(1)} ${(y - s*0.12).toFixed(1)} ${(x + s*0.62).toFixed(1)} ${(y + s*0.56).toFixed(1)} ${x.toFixed(1)} ${(y + s*0.72).toFixed(1)} C${(x - s*0.62).toFixed(1)} ${(y + s*0.56).toFixed(1)} ${(x - s*0.68).toFixed(1)} ${(y - s*0.12).toFixed(1)} ${x.toFixed(1)} ${(y - s*0.82).toFixed(1)} Z" fill="${c}" opacity="0.9"/>`;
      case 'stairs':
        return `<path d="M${(x - s*0.75).toFixed(1)} ${(y + s*0.65).toFixed(1)} H${(x - s*0.25).toFixed(1)} V${(y + s*0.2).toFixed(1)} H${(x + s*0.25).toFixed(1)} V${(y - s*0.25).toFixed(1)} H${(x + s*0.75).toFixed(1)} V${(y - s*0.68).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
      case 'elite':
        return `<path d="M${(x - s*0.72).toFixed(1)} ${(y - s*0.72).toFixed(1)} L${(x + s*0.72).toFixed(1)} ${(y + s*0.72).toFixed(1)} M${(x + s*0.72).toFixed(1)} ${(y - s*0.72).toFixed(1)} L${(x - s*0.72).toFixed(1)} ${(y + s*0.72).toFixed(1)}" stroke="${c}" stroke-width="${(sw + 0.35).toFixed(2)}" stroke-linecap="round"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(s*0.28).toFixed(1)}" fill="${c}"/>`;
      default: // normal combat: crossed blades
        return `<path d="M${(x - s*0.68).toFixed(1)} ${(y - s*0.68).toFixed(1)} L${(x + s*0.68).toFixed(1)} ${(y + s*0.68).toFixed(1)} M${(x + s*0.68).toFixed(1)} ${(y - s*0.68).toFixed(1)} L${(x - s*0.68).toFixed(1)} ${(y + s*0.68).toFixed(1)} M${(x - s*0.56).toFixed(1)} ${(y + s*0.2).toFixed(1)} L${(x - s*0.2).toFixed(1)} ${(y + s*0.56).toFixed(1)} M${(x + s*0.56).toFixed(1)} ${(y + s*0.2).toFixed(1)} L${(x + s*0.2).toFixed(1)} ${(y + s*0.56).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"/>`;
    }
  }

  function buildDungeonSvgMarkup(map, W, H, large) {
    const padX = large ? 44 : 20, padY = large ? 38 : 14;
    const rooms = Array.isArray(map.rooms) ? map.rooms : [];
    const xs = rooms.map(r => Number(r.gx || 0)), ys = rooms.map(r => Number(r.gy || 0));
    const minX = xs.length ? Math.min(...xs) : 0, maxX = xs.length ? Math.max(...xs) : 5;
    const minY = ys.length ? Math.min(...ys) : 0, maxY = ys.length ? Math.max(...ys) : 2;
    const spanX = Math.max(0.6, maxX - minX), spanY = Math.max(0.6, maxY - minY);
    const availW = Math.max(60, W - padX * 2), availH = Math.max(40, H - padY * 2);
    const baseScale = Math.min(availW / spanX, availH / spanY);
    const scaleX = Math.min(availW / spanX, baseScale * (large ? 1.85 : 2.85));
    const scaleY = Math.min(availH / spanY, baseScale * 1.15);
    const usedW = spanX * scaleX, usedH = spanY * scaleY;
    const offX = padX + (availW - usedW) / 2, offY = padY + (availH - usedH) / 2;
    const nodeR = large ? 19 : 12.4;
    const tileR = large ? 4.6 : 2.7;

    // Precompute room coordinates with deterministic non-overlap separation pass
    const posById = new Map();
    const pts = rooms.map(r => ({
      id: r.id,
      x: offX + (Number(r.gx || 0) - minX) * scaleX,
      y: offY + (Number(r.gy || 0) - minY) * scaleY,
    }));
    const minDist = nodeR * (large ? 2.8 : 2.55);
    for (let iter = 0; iter < 8; iter++) {
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          let dx = pts[j].x - pts[i].x, dy = pts[j].y - pts[i].y;
          let d = Math.hypot(dx, dy) || 0.01;
          if (d < minDist) {
            const push = (minDist - d) * 0.52;
            const ux = dx / d, uy = dy / d;
            pts[i].x -= ux * push; pts[i].y -= uy * push;
            pts[j].x += ux * push; pts[j].y += uy * push;
          }
        }
      }
      for (let i = 0; i < pts.length; i++) {
        pts[i].x = Math.max(padX, Math.min(W - padX, pts[i].x));
        pts[i].y = Math.max(padY, Math.min(H - padY, pts[i].y));
      }
    }
    pts.forEach(p => posById.set(p.id, { x: Number(p.x.toFixed(1)), y: Number(p.y.toFixed(1)) }));
    const xy = r => posById.get(r.id) || { x: W / 2, y: H / 2 };

    // Dark smoky gothic cartography watermark (subtle gold-ash compass & borders)
    let out = `<g opacity="0.18" fill="none" stroke="#b69362" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
      <rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="8" stroke-dasharray="3 4" opacity="0.45"/>
      <circle cx="${W - 18}" cy="18" r="8" stroke-dasharray="2 2"/>
      <path d="M${W - 18} 8 L${W - 16} 18 L${W - 18} 28 L${W - 20} 18 Z"/>
      <path d="M12 ${H - 12} L28 ${H - 22} L42 ${H - 15} L58 ${H - 24} L72 ${H - 12}" opacity="0.5"/>
    </g>`;

    let lanternPos = null;
    (map.corridors || []).forEach((c, cIdx) => {
      const rA = rooms[c.from], rB = rooms[c.to];
      if (!rA || !rB) return;
      const a = xy(rA), b = xy(rB);
      const dx = b.x - a.x, dy = b.y - a.y;
      const segLen = Math.hypot(dx, dy) || 1;
      const inset = Math.min(segLen * 0.34, nodeR + tileR + (large ? 5 : 3.5));
      const sx = a.x + (dx / segLen) * inset, sy = a.y + (dy / segLen) * inset;
      const ex = b.x - (dx / segLen) * inset, ey = b.y - (dy / segLen) * inset;
      const bend = ((cIdx % 2 === 0 ? 1 : -1) * Math.min(large ? 10 : 6, segLen * 0.1));
      const nx = -dy / segLen, ny = dx / segLen;
      const cx = (sx + ex) / 2 + nx * bend, cy = (sy + ey) / 2 + ny * bend;
      const isCorrActive = !map.inRoom && map.corridorId === c.id;
      const corrExplored = Boolean(rA.visited || rB.visited || isCorrActive);
      const lineStroke = isCorrActive ? '#f4b942' : (corrExplored ? '#9c7b4e' : '#4a3f5c');
      out += `<path d="M${a.x} ${a.y} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x} ${b.y}" fill="none" stroke="${lineStroke}" stroke-width="${isCorrActive ? (large ? 3 : 2.3) : (large ? 2.4 : 1.7)}" stroke-dasharray="${isCorrActive ? 'none' : (large ? '5 4' : '3.5 3')}" stroke-linecap="round" opacity="${isCorrActive ? 0.95 : (corrExplored ? 0.85 : 0.65)}" />`;
      const tiles = Array.isArray(c.tiles) ? c.tiles : [];
      const usableLen = Math.hypot(ex - sx, ey - sy);
      tiles.forEach((t, idx) => {
        const f = tiles.length === 1 ? 0.5 : (idx + 0.5) / tiles.length;
        const u = 1 - f;
        const tx = u * u * sx + 2 * u * f * cx + f * f * ex;
        const ty = u * u * sy + 2 * u * f * cy + f * f * ey;
        const here = isCorrActive && map.tileIdx === idx;
        if (!here && usableLen < tiles.length * (tileR * 2.1) && idx % 2 === 1) return;
        let fill = t.visited ? '#9c7a48' : '#2d243a', stroke = '#120d18';
        if (!t.resolved && (t.scouted || t.visited)) {
          if (t.type === 'battle') fill = '#e0525e';
          else if (t.type === 'curio') fill = '#a78bfa';
          else if (t.type === 'trap') fill = '#f59e0b';
          else if (t.type === 'obstacle') fill = '#947762';
        }
        if (here) {
          lanternPos = { x: tx, y: ty };
          out += `<circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="${(tileR + 3.4).toFixed(1)}" fill="#f4b942" opacity="0.28"/>`;
          fill = '#fde047'; stroke = '#120d18';
        }
        out += `<circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="${(here ? tileR + 1.4 : tileR).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="${here ? 1.8 : 1}" />`;
      });
    });

    const adj = map.inRoom ? getAdjacentLinks(map, map.roomId).map(l => l.targetRoomId) : [];
    map.rooms.forEach(r => {
      const p = xy(r), here = map.inRoom && map.roomId === r.id, canGo = !combat && map.inRoom && adj.includes(r.id);
      const isBoss = (r.type === 'boss' || r.type === 'stairs');
      if (here) lanternPos = { x: p.x, y: p.y };
      const fill = here ? '#3a2912' : (isBoss ? '#381520' : (r.visited ? '#2e241c' : (canGo ? '#202b27' : '#1b1625')));
      const stroke = here ? '#f4b942' : (canGo ? '#4ade80' : (isBoss ? '#e0525e' : (r.visited ? '#b89052' : '#4e4260')));
      const iconColor = here ? '#fde68a' : (isBoss ? '#fda4af' : (canGo ? '#86efac' : (r.visited ? '#e2c590' : '#8a7e9e')));
      const titleTxt = escapeHtml(isEn() ? (r.en || roomLabel(r)) : (r.zh || roomLabel(r)));
      out += `<g data-map-room="${r.id}" style="cursor:${canGo ? 'pointer' : 'default'}">
        <title>${titleTxt}</title>
        ${here ? `<rect x="${(p.x - nodeR - 3).toFixed(1)}" y="${(p.y - nodeR - 3).toFixed(1)}" width="${((nodeR + 3) * 2).toFixed(1)}" height="${((nodeR + 3) * 2).toFixed(1)}" rx="${large ? 10 : 7.5}" fill="none" stroke="#f4b942" stroke-width="1.5" opacity="0.65"/>` : ''}
        <rect x="${(p.x - nodeR).toFixed(1)}" y="${(p.y - nodeR).toFixed(1)}" width="${(nodeR * 2).toFixed(1)}" height="${(nodeR * 2).toFixed(1)}" rx="${large ? 8 : 5.5}" fill="${fill}" stroke="${stroke}" stroke-width="${here || canGo || isBoss ? 2.1 : 1.5}" />
        ${buildRoomVectorBadge(r.type, p.x, p.y, nodeR, iconColor)}
        ${large ? `<text x="${p.x}" y="${(p.y + nodeR + 13).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="#e8dcc8">${titleTxt}</text>` : ''}
      </g>`;
    });

    if (lanternPos) {
      const lx = lanternPos.x.toFixed(1), ly = Math.max(large ? 16 : 12, lanternPos.y - nodeR - 1).toFixed(1);
      out += `<g transform="translate(${lx},${ly})"><g class="dd-map-lantern">
        <circle cx="0" cy="-5" r="7" fill="#f4b942" opacity="0.34"/>
        <path d="M-3.5 -9 L3.5 -9 L4.2 -2 L-4.2 -2 Z" fill="#f4b942" stroke="#120c16" stroke-width="1.4" stroke-linejoin="round"/>
        <circle cx="0" cy="-5.5" r="1.5" fill="#fffbeb"/>
      </g></g>`;
    }
    return out;
  }

  function renderDungeonGridMap() {
    const svg = document.getElementById('dungeonMapSvg'), fsvg = document.getElementById('fullMapSvg'), fm = document.getElementById('fullMapModal');
    const exp = G.exp;
    if (!exp || !exp.map) { if (svg) { svg.innerHTML = ''; delete svg.dataset.mapKey; } if (fsvg) fsvg.innerHTML = ''; ['corridorTrackBar','mapLocationLabel','mapProgressLabel'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = ''; }); return; }
    const map = exp.map;
    const fl = exp.floor || 1, tot = exp.totalFloors || 3;
    const inBossFight = combat && combat.status === 'ongoing' && combat._encType === 'boss';
    document.getElementById('mapLocationLabel').textContent = inBossFight
      ? (isEn() ? `F${fl}/${tot} · Boss Fight` : `F${fl}/${tot} · 首领决战`)
      : (map.inRoom ? `F${fl}/${tot} · ${roomLabel(map.rooms[map.roomId])}` : (() => { const _ci = getCorridorStepInfo(map); return isEn() ? `F${fl}/${tot} · Corridor ${_ci.step}/${_ci.total}` : `F${fl}/${tot} · 走廊 ${_ci.step}/${_ci.total}`; })());
    updateTorchVignette(combat ? combat.torch : exp.torch);
    document.getElementById('mapProgressLabel').textContent = `${map.rooms.filter(r => r.visited).length}/${map.rooms.length}`;
    svg.setAttribute('viewBox', '0 0 360 106'); svg.dataset.mapKey = `${exp.regionId || ''}:${fl}:${map.inRoom ? 'r' + map.roomId : 'c' + map.corridorId + ':' + map.tileIdx}`;
    svg.innerHTML = buildDungeonSvgMarkup(map, 360, 106, false);
    svg.querySelectorAll('[data-map-room]').forEach(g => { g.onclick = () => enterCorridorTo(Number(g.getAttribute('data-map-room'))); });
    if (fm && !fm.classList.contains('hidden')) renderFullMapModal(); else if (fsvg) fsvg.innerHTML = '';
    const inB = Boolean(combat || animBusy || window._pendingCombatStart);
    document.getElementById('btnWalkBack').disabled = inB;
    document.getElementById('btnWalkFwd').disabled = inB;
    document.getElementById('btnInteractTile').disabled = inB;
  }

  // ===== WIRING =====
  document.getElementById('tabStagecoach').onclick = () => switchHamletTab('secStagecoach');
  document.getElementById('tabBlacksmith').onclick = () => switchHamletTab('secBlacksmith');
  const _tabPrepHubEl = document.getElementById('tabPrepHub');
  if (_tabPrepHubEl) _tabPrepHubEl.onclick = () => switchHamletTab(_hamletLastPrepSecId || 'secGuild');
  document.getElementById('tabGuild').onclick = () => switchHamletTab('secGuild');
  document.getElementById('tabTavern').onclick = () => switchHamletTab('secTavern');
  document.getElementById('tabSanitarium').onclick = () => switchHamletTab('secSanitarium');
  document.getElementById('tabExpedition').onclick = () => switchHamletTab('secExpedition');
  const _tabCodexEl = document.getElementById('tabCodex');
  if (_tabCodexEl) _tabCodexEl.onclick = () => { const gBtn = document.getElementById('btnGlossaryHamlet'); if (gBtn) gBtn.click(); };
  document.getElementById('tabResumeDungeon').onclick = () => showDungeon();
  document.getElementById('btnQuickLaunch').onclick = () => switchHamletTab('secExpedition');
  document.getElementById('btnLangHamlet').onclick = toggleLanguage;
  document.getElementById('btnLangStage').onclick = toggleLanguage;
  document.getElementById('btnGlossaryHamlet').onclick = () => document.getElementById('glossaryModal').classList.remove('hidden');
  document.getElementById('btnGlossaryStage').onclick = () => document.getElementById('glossaryModal').classList.remove('hidden');
  document.getElementById('btnCloseGlossary').onclick = () => document.getElementById('glossaryModal').classList.add('hidden');
  document.getElementById('btnSettingsHamlet').onclick = openSettingsModal;
  document.getElementById('btnSettingsStage').onclick = openSettingsModal;
  document.getElementById('btnCloseSettings').onclick = () => document.getElementById('settingsModal').classList.add('hidden');
  document.getElementById('settingsModal').onclick = (e) => { if (e.target && e.target.id === 'settingsModal') e.target.classList.add('hidden'); };
  applyModSettingsToRuntime();
  document.getElementById('glossaryModal').onclick = e => { if (e.target.id === 'glossaryModal') document.getElementById('glossaryModal').classList.add('hidden'); };

  document.getElementById('btnRefreshCoach').onclick = () => {
    if (G.gold < 80) { showBanner(isEn() ? 'Emergency Stagecoach refresh requires 80 Gold!' : '紧急加派驿站马车需要 80 金币！', true); return; }
    G.gold -= 80; updateHamletHud();
    G.stagecoach = rollStagecoachBatch(5);
    showBanner(isEn() ? '🐴 Spent 80G to summon fresh recruits (weekly rest timer unaffected).' : '🐴 已花费 80G 召来新一批冒险者（不跳过周目休养计时）。');
    persist(); renderStagecoach();
  };
  function validateAndImportSaveObject(parsed) {
    if (!parsed || !Array.isArray(parsed.roster)) {
      return { ok: false, msg: isEn() ? '❌ Invalid save format. Import cancelled.' : '❌ 存档文件格式无效，未导入！' };
    }
    const integ = parsed._integrity;
    if (!integ || !integ.sig || !parsed.saveId || typeof parsed.saveSeq !== 'number') {
      return { ok: false, msg: isEn() ? '⛔ Missing anti-SL integrity key. Unverified save rejected.' : '⛔ 缺少防 SL 完整性密钥，拒绝导入非认证存档！' };
    }
    const expectedSig = (integ.v >= 2) ? computeSaveSig(parsed) : computeSaveSigV1(parsed);
    if (integ.sig !== expectedSig || integ.id !== parsed.saveId || integ.seq !== parsed.saveSeq) {
      return { ok: false, msg: isEn() ? '⛔ Save integrity check failed: tampering detected.' : '⛔ 存档密钥校验失败：检测到数据篡改，已拦截！' };
    }
    const hwm = readHwmMap();
    const localMax = Number(hwm[parsed.saveId] || 0);
    if (localMax > 0 && parsed.saveSeq <= localMax) {
      return { ok: false, msg: isEn() ? `⛔ Anti-SL blocked rollback (seq #${parsed.saveSeq} ≤ local #${localMax}).` : `⛔ 防 SL 拦截：禁止同源存档覆盖/回档（导入序号 #${parsed.saveSeq} ≤ 本机最高序号 #${localMax}）！` };
    }
    if (G.saveId && G.saveId !== parsed.saveId && Number(G.saveSeq || 0) > 3) {
      return { ok: false, msg: isEn() ? '⛔ Cross-device import cannot overwrite an active profile. Reset local save first.' : '⛔ 允许跨设备转移，但不允许覆盖已有进度！请在新设备导入或先重置本机存档。' };
    }
    parsed.roster = parsed.roster.filter(h => h && typeof h === 'object' && typeof h.uid === 'string' && typeof h.id === 'string');
    if (parsed.roster.length === 0) return { ok: false, msg: isEn() ? '❌ Save file has no valid hero roster. Import cancelled.' : '❌ 存档缺少有效英雄数据，导入已取消！' };
    if (!Array.isArray(parsed.vault)) parsed.vault = [];
    parsed.vault = parsed.vault.filter(id => typeof id === 'string');
    if (!Array.isArray(parsed.partyUids)) parsed.partyUids = [];
    const rosterUidSet = new Set(parsed.roster.map(h => h.uid));
    parsed.partyUids = parsed.partyUids.filter(u => typeof u === 'string' && rosterUidSet.has(u)).slice(0, 4);
    if (!Number.isFinite(Number(parsed.gold))) parsed.gold = 0;
    if (!Number.isFinite(Number(parsed.forgeOre))) parsed.forgeOre = 0;
    if (!Number.isFinite(Number(parsed.torches))) parsed.torches = 0;
    if (typeof parsed.heirlooms !== 'number' || !Number.isFinite(parsed.heirlooms)) parsed.heirlooms = 14;
    if (typeof parsed.bossRelics !== 'number' || !Number.isFinite(parsed.bossRelics)) parsed.bossRelics = 0;
    parsed.settings = sanitizeModSettings(parsed.settings);
    if (!parsed.facilities || typeof parsed.facilities !== 'object') parsed.facilities = { blacksmith: 1, guild: 1, sanitarium: 1, stagecoach: 1 };
    ['blacksmith', 'guild', 'sanitarium', 'stagecoach'].forEach(fk => { parsed.facilities[fk] = Math.max(1, Math.min(5, Number(parsed.facilities[fk]) || 1)); });
    if (!Array.isArray(parsed.craftedItems)) parsed.craftedItems = [];
    parsed.craftedItems = parsed.craftedItems.filter(c => c && typeof c === 'object' && typeof c.id === 'string');
    parsed.craftedItems.forEach(c => { if (typeof c.name === 'string') c.name = c.name.slice(0, 48); });
    parsed.roster.forEach(h => {
      if (typeof h.zh_name === 'string') h.zh_name = h.zh_name.slice(0, 32);
      if (typeof h.sprite === 'string' && !/^(?:\.\.\/)?assets\/[a-zA-Z0-9_\-/.]+\.(png|jpg|jpeg|webp|svg)$/i.test(h.sprite)) h.sprite = '';
    });
    if (!parsed.bonds || typeof parsed.bonds !== 'object') parsed.bonds = {};
    if (!Array.isArray(parsed.restingUids)) parsed.restingUids = [];
    parsed.restingUids = parsed.restingUids.filter(u => typeof u === 'string' && rosterUidSet.has(u));
    if (!Array.isArray(parsed.graveyard)) parsed.graveyard = [];
    parsed.graveyard = parsed.graveyard.filter(g => g && typeof g === 'object').slice(0, 30);
    parsed.graveyard.forEach(g => {
      if (typeof g.zh_name === 'string') g.zh_name = g.zh_name.slice(0, 32);
      if (typeof g.classZh === 'string') g.classZh = g.classZh.slice(0, 24);
      if (typeof g.regionZh === 'string') g.regionZh = g.regionZh.slice(0, 32);
      if (typeof g.cause === 'string') g.cause = g.cause.slice(0, 64);
      if (typeof g.sprite === 'string' && !/^(?:\.\.\/)?assets\/[a-zA-Z0-9_\-/.]+\.(png|jpg|jpeg|webp|svg)$/i.test(g.sprite)) g.sprite = '';
    });
    if (parsed.pendingResurrection && typeof parsed.pendingResurrection === 'object') {
      const _cands = Array.isArray(parsed.pendingResurrection.candidates) ? parsed.pendingResurrection.candidates : (Array.isArray(parsed.pendingResurrection) ? parsed.pendingResurrection : []);
      const _cleanCands = _cands.filter(g => g && typeof g === 'object').slice(0, 3).map(g => {
        if (typeof g.zh_name === 'string') g.zh_name = g.zh_name.slice(0, 32);
        if (typeof g.classZh === 'string') g.classZh = g.classZh.slice(0, 24);
        if (typeof g.cause === 'string') g.cause = g.cause.slice(0, 64);
        if (typeof g.sprite === 'string' && !/^(?:\.\.\/)?assets\/[a-zA-Z0-9_\-/.]+\.(png|jpg|jpeg|webp|svg)$/i.test(g.sprite)) g.sprite = '';
        return g;
      });
      parsed.pendingResurrection = _cleanCands.length ? { week: Number(parsed.pendingResurrection.week) || Number(parsed.week) || 1, candidates: _cleanCands } : null;
    } else {
      parsed.pendingResurrection = null;
    }
    if (window.DDChibiSvg && DDChibiSvg.migrateSavedAssetPaths) DDChibiSvg.migrateSavedAssetPaths(parsed); if (typeof registerCraftedItems === 'function') registerCraftedItems(parsed.craftedItems || []);
    parsed.roster.forEach(ensureHeroRpgFields);
    // Upgrade v1/v2/v3 -> v4 AFTER all normalization mutations so signature stays valid
    parsed._integrity = { v: 4, id: parsed.saveId, seq: parsed.saveSeq, sig: '' };
    parsed._integrity.sig = computeSaveSig(parsed);
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(parsed, (k, v) => (k === 'icon' && typeof v === 'string' && v.startsWith('data:image/svg+xml')) ? '' : v));
    } catch (e) {
      return { ok: false, msg: isEn() ? '❌ Browser storage write failed (quota or permission). Import cancelled.' : '❌ 浏览器存储写入失败（空间不足或无权限），导入已取消！' };
    }
    writeHwmSeq(parsed.saveId, parsed.saveSeq);
    if (_persistTimer) { clearTimeout(_persistTimer); _persistTimer = null; }
    resetDungeonRuntimeTimers(); G = loadSave(); combat = null;
    if (typeof registerCraftedItems === 'function') registerCraftedItems(G.craftedItems || []);
    window._bsSelectedHeroUid = null; window._bsLockStatKey = null; eqSelectedHeroUid = null; bgScrollPx = 0; const _fmImp = document.getElementById('fullMapModal'); if (_fmImp) _fmImp.classList.add('hidden');
    if (window._pdDemoSingleTimer) { clearTimeout(window._pdDemoSingleTimer); window._pdDemoSingleTimer = null; } applyModSettingsToRuntime(); applyLanguageUI();
    if (G.exp && G.exp.map) showDungeon(); else { renderDungeonGridMap(); showHamlet('secStagecoach'); }
    return { ok: true, msg: `✅ 防 SL 密钥验证通过！存档已安全转移至本机（序号 #${parsed.saveSeq}）。` };
  }
  window.__DD_VALIDATE_IMPORT__ = validateAndImportSaveObject;
  window.__DD_GET_SAVE_SNAPSHOT__ = () => { persist(); return JSON.parse(JSON.stringify(G)); };
  window.__DD_M5_R37_API__ = {
    getLiveCombat: () => combat, getGameState: () => G,
    launchQuickFirstBattle: () => { const lenSel = document.getElementById('mapLengthSelect'); if (lenSel) lenSel.value = '1'; const diffSel = document.getElementById('mapDiffSelect'); if (diffSel) diffSel.value = 'apprentice'; const regId = (typeof DD_REGIONS !== 'undefined' && DD_REGIONS[0] && DD_REGIONS[0].id) ? DD_REGIONS[0].id : 'ruins'; launchExpedition(regId); if (G.exp && G.exp.map) { const links = getAdjacentLinks(G.exp.map, G.exp.map.roomId); const nxt = links.find(l => !G.exp.map.rooms[l.targetRoomId].visited) || links[0]; if (nxt && nxt.corridor && nxt.corridor.tiles.length) { const ti = nxt.dir === 1 ? 0 : nxt.corridor.tiles.length - 1; nxt.corridor.tiles[ti].type = 'battle'; nxt.corridor.tiles[ti].resolved = false; } } scheduleSafe(() => { walkForward(); }, 60); return true; }
  };

  document.getElementById('btnExportSave').onclick = () => {
    persist();
    let _expJson = null;
    if (window.DDEvents && typeof window.DDEvents.emit === 'function') {
      window.DDEvents.emit('save:export_request', { state: G, onResult: (r) => {
        if (r && r.snapshot) {
          (window.__ddLiveBusCache = window.__ddLiveBusCache || {}).lastExport = r.snapshot;
          if (typeof r.snapshot.json === 'string' && r.snapshot.json.length > 2) _expJson = r.snapshot.json;
        }
      } });
    }
    const jsonStr = _expJson || JSON.stringify(G, (k, v) => (k === 'icon' && typeof v === 'string' && v.startsWith('data:image/svg+xml')) ? undefined : v, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `overload_dd_save_w${G.week || 1}_seq${G.saveSeq}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showBanner(isEn() ? `💾 Exported anti-SL transfer save (Seq #${G.saveSeq} · cross-device transfer only, no rollback)!` : `💾 已导出带防 SL 密钥的转移存档（序号 #${G.saveSeq} · 仅允许跨设备转移，禁止覆盖回档）！`);
  };
  let _saveImportGuardFailed = false;
  if (window.DDEvents && typeof window.DDEvents.on === 'function') {
    window.DDEvents.on('audio:play', (ev) => {
      try { if (ev && ev.cueKey && window.DDAudio && typeof window.DDAudio.playSfx === 'function') window.DDAudio.playSfx(ev.cueKey, ev); } catch (_eAudio) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eAudio); }
    });
    const _pushUnifiedMechToast = (dedupText, buildNode, ttlMs) => {
      if (typeof document === 'undefined') return;
      const _dvT = document.getElementById('dungeonView');
      if (!_dvT || _dvT.classList.contains('hidden')) return;
      let host = document.getElementById('ddMechToastHost');
      if (!host) {
        host = document.createElement('div');
        host.id = 'ddMechToastHost';
        host.className = 'dd-mech-toast-host';
        document.body.appendChild(host);
      }
      const normKey = String(dedupText || '').replace(/\s+/g, ' ').trim();
      const nowMs = Date.now();
      const maxVisible = (typeof window !== 'undefined' && window.innerWidth <= 960) ? 1 : 2;
      if (normKey) {
        const existing = Array.from(host.children).find((el) => {
          if (!el || !el.getAttribute) return false;
          const k = el.getAttribute('data-toast-key') || '';
          const ts = Number(el.getAttribute('data-toast-ts') || 0);
          return k === normKey && (nowMs - ts <= 2400);
        });
        if (existing) {
          const nextCnt = (Number(existing.getAttribute('data-toast-cnt') || 1) || 1) + 1;
          existing.setAttribute('data-toast-cnt', String(nextCnt));
          existing.setAttribute('data-toast-ts', String(nowMs));
          let badge = existing.querySelector('.dd-mech-toast-cnt');
          if (!badge) {
            badge = document.createElement('span');
            badge.className = 'dd-mech-toast-cnt';
            existing.appendChild(badge);
          }
          badge.textContent = '×' + nextCnt;
          if (existing._rmTimer) clearTimeout(existing._rmTimer);
          existing._rmTimer = setTimeout(() => { try { if (existing.parentNode) existing.parentNode.removeChild(existing); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); } }, ttlMs || 2000);
          return;
        }
      }
      const node = buildNode();
      if (!node) return;
      if (normKey) node.setAttribute('data-toast-key', normKey);
      node.setAttribute('data-toast-cnt', '1');
      node.setAttribute('data-toast-ts', String(nowMs));
      host.appendChild(node);
      while (host.children.length > maxVisible) {
        const first = host.firstElementChild;
        if (first && first._rmTimer) clearTimeout(first._rmTimer);
        host.removeChild(first);
      }
      node._rmTimer = setTimeout(() => { try { if (node.parentNode) node.parentNode.removeChild(node); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); } }, ttlMs || 2000);
    };
    window.DDEvents.on('ui:mech_toast', (payload) => {
      try {
        if (!payload || !payload.html) return;
        const key = (payload.categoryZh || '') + ' ' + (payload.name || '') + ' ' + (payload.hookZh || '');
        _pushUnifiedMechToast(key, () => {
          const wrap = document.createElement('div');
          wrap.innerHTML = payload.html;
          return wrap.firstElementChild;
        }, 2100);
      } catch (_eToast) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eToast); }
    });
    window.DDEvents.on('combat:boss_unique_mech', (ev) => {
      try {
        if (ev && (ev.nameZh || ev.nameEn) && typeof window.DDEvents.emit === 'function') {
          const en = isEn();
          const nm = en ? (ev.nameEn || ev.nameZh) : (ev.nameZh || ev.nameEn);
          const tg = en ? (ev.telegraphEn || ev.telegraphZh || '') : (ev.telegraphZh || ev.telegraphEn || '');
          const cp = en ? (ev.counterplayEn || ev.counterplayZh || '') : (ev.counterplayZh || ev.counterplayEn || '');
          const txt = en
            ? `👑 ${nm}${tg ? ': ' + tg : ''}${cp ? ' · Counter: ' + cp : ''}`
            : `👑 ${nm}：${tg}${cp ? ' · 应对：' + cp : ''}`;
          window.DDEvents.emit('ui:primitive_callout', { cueKey: 'boss_unique_' + String(ev.mechId || ''), tier: 'high', text: txt });
        }
      } catch (_eBossToast) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eBossToast); }
    });
    window.DDEvents.on('ui:impact_tier_triggered', (sp) => { try { if (sp && sp.tier) (window.__ddLiveBusCache = window.__ddLiveBusCache || {}).lastImpactTier = sp.tier; } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); } });
    window.DDEvents.on('combat:tile_zone_triggered', (ev) => { try { if (ev && ev.zoneKind && typeof window.DDEvents.emit === 'function') { const en = isEn(); const txt = en ? ('⚡ Tile Zone: ' + (ev.labelEn || ev.zoneKind || 'Tactical Zone')) : ((window.DDM5PrimitivesHudAudio && DDM5PrimitivesHudAudio.formatTileZoneCalloutZh) ? DDM5PrimitivesHudAudio.formatTileZoneCalloutZh(ev) : ('⚡ 格区触发：' + (ev.label || '战术格区'))); window.DDEvents.emit('ui:primitive_callout', { cueKey: 'zone_' + ev.zoneKind, tier: 'medium', text: txt }); } } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); } });
    const _setProcThrottleMap = Object.create(null);
    window.DDEvents.on('combat:break_chip', (ev) => {
      try {
        if (ev && ev.unitUid && !ev.broken) {
          const d = Number(ev.delta || 1);
          const rem = typeof ev.left === 'number' ? ev.left : (typeof ev.breakShield === 'number' ? ev.breakShield : null);
          const mx = typeof ev.max === 'number' ? ev.max : (typeof ev.maxBreakShield === 'number' ? ev.maxBreakShield : null);
          const prog = (rem !== null && mx !== null) ? ` (${rem}/${mx})` : '';
          spawnCallout(ev.unitUid, isEn() ? `🛡️ Break -${d}${prog}` : `🛡️ 破防 -${d}${prog}`, 'break-chip');
        }
        renderCombatHUD();
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    });
  window.DDEvents.on('combat:set_proc', (ev) => {
      try {
        if (!ev || !ev.unitUid) return;
        const nowTs = Date.now();
        const thKey = String(ev.unitUid) + ':' + String(ev.setId || '');
        if (_setProcThrottleMap[thKey] && (nowTs - _setProcThrottleMap[thKey]) < 1200) return;
        _setProcThrottleMap[thKey] = nowTs;
        const en = isEn();
        const tierNum = Number(ev.tier) || 2;
        const tierCls = tierNum >= 6 ? 'set-gold' : (tierNum >= 4 ? 'set-silver' : 'set-bronze');
        const sNm = en ? (ev.nameEn || ev.nameZh || '') : (ev.nameZh || ev.nameEn || '');
        const fxTxt = en ? (ev.effectEn || ev.effectZh || '') : (ev.effectZh || ev.effectEn || '');
        const label = en
          ? `${ev.icon || '✨'} [${sNm} ${tierNum}pc]${fxTxt ? ' ' + fxTxt : ''}`
          : `${ev.icon || '✨'} [${sNm}·${tierNum}件]${fxTxt ? ' ' + fxTxt : ''}`;
        spawnCallout(ev.unitUid, label, tierCls);
        spawnGothicSupportVfx(ev.unitUid, 'trinket_proc');
      } catch (_eSetProc) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSetProc); }
    });
    window.DDEvents.on('combat:enemy_break', (ev) => {
      try {
        if (!ev || !ev.unitUid) return;
        spawnGothicSupportVfx(ev.unitUid, 'break_shatter');
        spawnCallout(ev.unitUid, isEn() ? 'BREAK!' : '破防!', 'break');
        if (window.DDAudio && typeof window.DDAudio.playSfx === 'function') window.DDAudio.playSfx('break_shatter');
      } catch (_eBrk) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eBrk); }
    });
    window.DDEvents.on('combat:stage2_awaken', (ev) => { try { if (ev && ev.stage2Id && typeof window.DDEvents.emit === 'function') { const en = isEn(); const txt = en ? ('✨ Stage-2 Awakening: ' + (ev.nameEn || ev.stage2Id || 'Awakened')) : ((window.DDM5PrimitivesHudAudio && DDM5PrimitivesHudAudio.formatStage2AwakenCalloutZh) ? DDM5PrimitivesHudAudio.formatStage2AwakenCalloutZh(ev) : ('✨ 二阶觉醒：' + (ev.nameZh || '终极觉醒'))); window.DDEvents.emit('ui:primitive_callout', { cueKey: 'stage2_' + ev.stage2Id, tier: 'high', text: txt }); } } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); } });
    window.DDEvents.on('ui:primitive_callout', (c) => {
      try {
        if (!c || !c.text) return;
        _pushUnifiedMechToast(String(c.text), () => {
          const node = document.createElement('div');
          node.className = 'dd-mech-toast dd-primitive-callout tier-' + String(c.tier || 'medium');
          node.setAttribute('data-primitive-cue', String(c.cueKey || ''));
          node.textContent = String(c.text);
          return node;
        }, 1900);
      } catch (_ePrimCallout) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ePrimCallout); }
    });
    window.DDEvents.on('save:import_done', (ev) => {
      if (ev && !ev.ok && ev.error && typeof showBanner === 'function') {
        _saveImportGuardFailed = true;
        showBanner((isEn() ? 'Save validation error: ' : '存档校验异常：') + String(isEn() ? (ev.errorEn || (window.DDSaveGuard && DDSaveGuard.formatSaveErrorEn ? DDSaveGuard.formatSaveErrorEn(ev.error) : (ev.errorText || ev.error))) : (ev.errorZh || (window.DDSaveGuard && DDSaveGuard.formatSaveError ? DDSaveGuard.formatSaveError(ev.error) : (window.DDSaveGuard && DDSaveGuard.formatSaveErrorZh ? DDSaveGuard.formatSaveErrorZh(ev.error) : ev.error)))), true);
      } else if (ev && ev.ok && typeof updateHamletHud === 'function') {
        _saveImportGuardFailed = false;
        updateHamletHud();
      }
    });
  }
  document.getElementById('btnImportSave').onclick = () => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => {
      const file = inp.files && inp.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          openConfirmModal(
            isEn() ? '📥 Overwrite Current Save?' : '📥 确认导入并覆盖当前存档？',
            isEn() ? 'Importing this JSON save will overwrite your current campaign progress.' : '导入该 JSON 存档将覆盖当前营地与远征进度，确认继续？',
            () => {
              _saveImportGuardFailed = false;
              if (window.DDEvents && typeof window.DDEvents.emit === 'function') window.DDEvents.emit('save:import_request', { raw: JSON.stringify(parsed) });
              const res = validateAndImportSaveObject(parsed);
              if (!_saveImportGuardFailed) showBanner(res.msg, !res.ok);
            }
          );
        } catch (err) {
          showBanner(isEn() ? '❌ Save JSON parse failed; existing progress unchanged.' : '❌ 存档 JSON 解析失败，未覆盖现有进度', true);
        }
      };
      reader.readAsText(file);
    };
    inp.click();
  };
  document.getElementById('btnResetSave').onclick = () => {
    openConfirmModal(
      isEn() ? '🔄 Reset Ironman Save?' : '🔄 确定彻底重置铁人存档？',
      isEn() ? 'All heroes, graveyard, forged gear and campaign progress will be permanently cleared.' : '当前所有英雄、墓园记录、镇锻装备与远征进度将被永久清空并开启全新周目。',
      () => {
        if (_persistTimer) { clearTimeout(_persistTimer); _persistTimer = null; }
        resetDungeonRuntimeTimers();
        try { localStorage.removeItem(SAVE_KEY); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        G = loadSave(); combat = null;
        window._bsSelectedHeroUid = null; window._bsLockStatKey = null; eqSelectedHeroUid = null;
        if (typeof DD_EQUIP_BY_ID === 'object') { Object.keys(DD_EQUIP_BY_ID).forEach(k => { if (DD_EQUIP_BY_ID[k] && DD_EQUIP_BY_ID[k].isCrafted) delete DD_EQUIP_BY_ID[k]; }); }
        bgScrollPx = 0;
        const _fmRst = document.getElementById('fullMapModal'); if (_fmRst) _fmRst.classList.add('hidden');
        const _smRst = document.getElementById('settingsModal'); if (_smRst) _smRst.classList.add('hidden');
        applyModSettingsToRuntime(); applyLanguageUI(); renderDungeonGridMap(); showHamlet('secStagecoach');
        showBanner(isEn() ? '🔄 Started a fresh Ironman campaign!' : '🔄 已开启全新铁人周目！');
      }
    );
  };

  document.getElementById('gearHeroSelect').onchange = () => {
    window._bsSelectedHeroUid = document.getElementById('gearHeroSelect').value;
    window._bsLockStatKey = null;
    renderBlacksmith();
  };
  document.getElementById('vaultRegionFilter').onchange = (e) => { saveSessionEquipFilters({ vRegion: e.target.value || 'all' }); renderBlacksmith(); };
  document.getElementById('vaultSlotFilter').onchange = (e) => { saveSessionEquipFilters({ vSlot: e.target.value || 'all' }); renderBlacksmith(); };
  document.getElementById('vaultSourceFilter').onchange = (e) => { saveSessionEquipFilters({ vSource: e.target.value || 'all' }); renderBlacksmith(); };
  document.getElementById('btnAutoEquipSet').onclick = () => {
    const targetUid = window._bsSelectedHeroUid || document.getElementById('gearHeroSelect').value;
    const hero = G.roster.find(h => h.uid === targetUid);
    if (!hero) return;
    const rScore = { mythic: 50, legendary: 40, epic: 30, rare: 20, uncommon: 10, common: 5 };
    const scoreIt = (it) => it ? ((it.isClassRelic ? 260 : 0) + (it.isCrafted ? 120 : 0) + ((it.enhanceLv || 0) * 18) + (rScore[it.rarity] || 0)) : -1;
    let _bsAutoWorn = 0;
    DD_EQUIP_SLOTS.forEach(sl => {
      const curId = hero.equipment[sl.id];
      let bestIdx = -1, bestVal = scoreIt(curId ? DD_EQUIP_BY_ID[curId] : null);
      for (let i = 0; i < G.vault.length; i++) {
        const it = DD_EQUIP_BY_ID[G.vault[i]];
        if (!canEquipInSlot(it, sl.id, hero.id)) continue;
        const v = scoreIt(it);
        if (v > bestVal) { bestVal = v; bestIdx = i; }
      }
      if (bestIdx !== -1) {
        const eqId = G.vault.splice(bestIdx, 1)[0];
        if (curId) G.vault.push(curId);
        hero.equipment[sl.id] = eqId;
        _bsAutoWorn++;
      }
    });
    if (_bsAutoWorn > 0 && window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('equip');
    window._bsLockStatKey = null;
    clampHeroHp(hero);
    persist(); updateHamletHud(); renderBlacksmith();
  };

  document.getElementById('btnStageTorch').onclick = () => useSupply('torch');
  document.getElementById('btnWalkFwd').onclick = walkForward;
  document.getElementById('btnWalkBack').onclick = walkBackward;
  document.getElementById('btnInteractTile').onclick = () => {
    if (!G.exp || combat || animBusy || window._pendingCombatStart) return;
    const blk = getActiveCorridorBlocker(G.exp);
    if (blk && blk.kind === 'obstacle') {
      clearCurrentObstacle((G.exp.supplies.shovel || 0) > 0);
      return;
    }
    if (blk && blk.kind === 'battle') {
      const bTile = blk.tile;
      window._pendingCombatStart = true;
      scheduleSafe(() => { window._pendingCombatStart = false; startStageCombat('normal', () => { bTile.resolved = true; }); }, 160);
      return;
    }
    const primaryPropBtn = document.querySelector('#enemyFormation .prop-actions button:not(#btnStageStepFwd)');
    if (primaryPropBtn && !combat) { primaryPropBtn.click(); return; }
    walkForward();
  };
  document.getElementById('btnSpeedToggle').onclick = () => {
    speedMult = speedMult === 1 ? 2 : (speedMult === 2 ? 4 : 1);
    G.settings = Object.assign(getModSettings(), { combatSpeed: speedMult });
    if (window.DDCombatUxSpeedLog && typeof window.DDCombatUxSpeedLog.saveSpeed === 'function') window.DDCombatUxSpeedLog.saveSpeed(speedMult);
    document.documentElement.style.setProperty('--anim-speed', String(speedMult));
    const sb = document.getElementById('btnSpeedToggle'); sb.textContent = `${speedMult}×`; sb.classList.toggle('active', speedMult > 1); sb.setAttribute('aria-pressed', String(speedMult > 1)); sb.dataset.speed = String(speedMult); sb.classList.remove('speed-flash'); void sb.offsetWidth; sb.classList.add('speed-flash'); clearTimeout(sb._flashTimer); sb._flashTimer = setTimeout(() => sb.classList.remove('speed-flash'), 400);
    if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('ui_click', { gainScale: 0.72 });
    persist(false);
  };
  document.getElementById('btnAutoToggle').onclick = () => {
    autoMode = !autoMode;
    const _atb = document.getElementById('btnAutoToggle'); _atb.textContent = autoMode ? T().autoOn : T().autoOff; _atb.classList.toggle('active', autoMode); _atb.setAttribute('aria-pressed', String(autoMode));
    if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('ui_click', { gainScale: 0.72 });
    if (autoMode) {
      selectedSkillId = null; armedAoeSkillId = null; if (combat && combat.status === 'ongoing') { if (animBusy) scheduleAutoExploreStep(); else runUntilHeroTurnAnimated(); }
      else scheduleAutoExploreStep();
    } else if (autoExploreTimer) {
      clearTimeout(autoExploreTimer); autoExploreTimer = null;
    }
  };
  document.getElementById('btnRetreatHamlet').onclick = () => {
    if (!G.exp) { showHamlet('secStagecoach'); return; }
    if (G.exp._settled) { G.exp = null; combat = null; persist(); showHamlet('secStagecoach'); return; }
    if (autoMode) {
      autoMode = false;
      if (autoExploreTimer) { clearTimeout(autoExploreTimer); autoExploreTimer = null; }
      const _ab = document.getElementById('btnAutoToggle');
      if (_ab) { _ab.classList.remove('active'); _ab.setAttribute('aria-pressed', 'false'); _ab.textContent = T().autoOff; }
    }
    const calcSafe = () => Boolean(G.exp && G.exp.map && G.exp.map.inRoom && (G.exp.map.rooms[G.exp.map.roomId]?.type === 'start' || G.exp.map.rooms[G.exp.map.roomId]?.type === 'stairs') && !combat && !G.exp.activeCamp);
    const calcZero = (safe) => Boolean(safe && G.exp && (G.exp.floor || 1) === 1 && !(G.exp.battlesWon > 0) && !(G.exp.roomsExplored > 0) && !G.exp.hasLeftEntry && !G.exp.hasUsedSupplyOrCamp && !G.exp.activeCamp);
    const inSafePreview = calcSafe();
    const isZeroPreview = calcZero(inSafePreview);
    const earlyRetreatSafe = (Number(G.week) || 1) <= 3;
    openConfirmModal(
      isZeroPreview ? (isEn() ? '🏕️ Cancel Expedition?' : '🏕️ 取消本次远征？') : (inSafePreview ? (isEn() ? '🏕️ Safe Extract?' : '🏕️ 安全撤离回城？') : (isEn() ? '🏳️ Emergency Retreat?' : '🏳️ 确认紧急撤退？')),
      isZeroPreview
        ? (isEn() ? 'No rooms or battles explored yet. Canceling returns 2 torches without advancing the week.' : '尚未离开入口营地或经历战斗，取消远征将退还 2 支火把，不会推进周数或触发休养。')
        : (inSafePreview
          ? (isEn() ? 'You are at a safe room and will bring back 100% of your loot bag.' : '当前位于安全节点，可 100% 带回战利品袋中的所有金币、精铁、传家宝与装备。')
          : (earlyRetreatSafe
            ? (isEn() ? '🛡️ W1–3 Newcomer Safeguard: Emergency retreat salvages 65% of pending gold, halves retreat stress, and triggers Guild Anti-Bankruptcy relief up to 380G + 4 torches.' : '🛡️ 新手保底（第1–3周）：紧急撤退可抢救 65% 金币、撤退压力减半；回城若低于 380G 将获公会防破产补助并补足 4 支火把。')
            : (isEn() ? 'Retreating mid-dungeon forfeits 70% of pending gold and all unsettled gear! Combat casualties and damage remain permanent.' : '半途强退仅能抢救出 30% 金币与传家宝，未结算装备将遗失深渊，且战斗中的伤亡与压力将永久保留！'))),
      () => {
        if (!G.exp || G.exp._settled) { showHamlet('secStagecoach'); return; }
        const inSafeEntry = calcSafe();
        const isZeroProgressCancel = calcZero(inSafeEntry);
        resetDungeonRuntimeTimers();
        // Sync active combat casualties/HP/stress back to G.roster (prevents ironman flee exploit)
        if (combat && Array.isArray(combat.heroes)) {
          const regName = (DD_REGION_BY_ID[G.exp.regionId] && (isEn() ? (DD_REGION_BY_ID[G.exp.regionId].en_name || DD_REGION_BY_ID[G.exp.regionId].zh_name) : DD_REGION_BY_ID[G.exp.regionId].zh_name)) || (isEn() ? 'The Abyss' : '深渊');
          const fallenUids = [];
          for (let i = 0; i < G.partyUids.length; i++) {
            const rHero = G.roster.find(x => x.uid === G.partyUids[i]);
            const cHero = combat.heroes.find(h => h.rosterUid === G.partyUids[i]) || combat.heroes[i];
            if (!rHero || !cHero) continue;
            if (cHero.dead) {
              fallenUids.push(rHero.uid);
              const snap = JSON.parse(JSON.stringify(rHero));
              Object.values(rHero.equipment || {}).forEach(eid => { if (eid) G.vault.push(eid); });
              snap.equipment = {};
              if (!Array.isArray(G.graveyard)) G.graveyard = [];
              G.graveyard.unshift({
                uid: rHero.uid, id: rHero.id, zh_name: rHero.zh_name, classZh: rHero.classZh,
                sprite: rHero.sprite, level: rHero.level || 0, weekDied: G.week || 1,
                regionZh: regName, cause: cHero.deathCause || '强退战殁', snapshot: snap,
              });
              if (G.graveyard.length > 30) G.graveyard = G.graveyard.slice(0, 30);
            } else {
              rHero.hp = Math.max(1, Math.min(getHeroMaxHp(rHero), Math.round(cHero.hp)));
              rHero.stress = Math.max(0, Math.min(200, Math.round(cHero.stress || 0)));
              rHero.resolveState = cHero.resolveState ? { ...cHero.resolveState } : null;
              if (cHero.deathsDoor) rHero.injured = true;
              if (cHero.skillUseCounts) {
                if (!rHero.skillUseCounts) rHero.skillUseCounts = {};
                Object.entries(cHero.skillUseCounts).forEach(([skId, cnt]) => {
                  rHero.skillUseCounts[skId] = Math.max(Number(rHero.skillUseCounts[skId] || 0), Number(cnt || 0));
                });
              }
            }
          }
          if (fallenUids.length) {
            G.roster = G.roster.filter(h => !fallenUids.includes(h.uid));
            G.partyUids = G.partyUids.filter(u => !fallenUids.includes(u));
            G.restingUids = (G.restingUids || []).filter(u => !fallenUids.includes(u));
          }
        }
        if (isZeroProgressCancel) {
          G.exp._settled = true;
          const refundT = Math.max(0, Number(G.exp.torchesSpent || 0));
          if (refundT > 0) G.torches = Math.min(24, (G.torches || 0) + refundT);
          showBanner(isEn()
            ? `🏕️ Expedition canceled (${refundT} torches refunded, week unchanged).`
            : `🏕️ 尚未深入探索，已取消远征${refundT > 0 ? `并退还 ${refundT} 支火把` : ''}（周数与休养进度不变）。`);
        } else {
          const _w13Ret = (Number(G.week) || 1) <= 3;
          if (!inSafeEntry) {
            const _baseRetS = (G.exp && G.exp.activeCamp && !G.exp.activeCamp.guarded) ? 25 : 15;
            const _retS = _w13Ret ? Math.round(_baseRetS * 0.5) : _baseRetS;
            G.partyUids.forEach(uid => { const h = G.roster.find(x => x.uid === uid); if (h) h.stress = Math.min(200, (h.stress || 0) + _retS); });
          }
          settleExpeditionLoot(inSafeEntry ? 1.0 : (_w13Ret ? 0.65 : 0.30), inSafeEntry ? '安全撤离' : (_w13Ret ? '新手保底撤退' : '紧急强退'));
        }
        G.exp = null; combat = null; persist();
        showHamlet('secStagecoach');
      }
    );
  };
  const btnMobBack = document.getElementById('btnMobWalkBack');
  const btnMobFwd = document.getElementById('btnMobWalkFwd');
  if (btnMobBack) btnMobBack.onclick = walkBackward;
  if (btnMobFwd) btnMobFwd.onclick = walkForward;
  const btnEqSkills = document.getElementById('btnEqInspectSkills');
  if (btnEqSkills) btnEqSkills.onclick = () => {
    const h = G.roster.find(x => x.uid === eqSelectedHeroUid) || G.roster[0];
    if (h) openUnitDetailModal(h);
  };

  document.getElementById('mTabSkills').onclick = () => setMobileHudCol('hudLeftCol');
  document.getElementById('mTabMap').onclick = () => setMobileHudCol('hudRightCol');
  document.getElementById('mTabBag').onclick = () => setMobileHudCol('hudCenterCol');

  function setCenterTab(tab) {
    ['cPaneSupplies', 'cPaneLoot', 'cPaneLog', 'ddLogFilterBar'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.add('hidden'); });
    ['cTabSupplies', 'cTabLoot', 'cTabLog'].forEach(id => { const el = document.getElementById(id); if (el) { el.classList.remove('active'); el.setAttribute('aria-selected', 'false'); } });
    if (tab === 'supplies') { document.getElementById('cPaneSupplies').classList.remove('hidden'); const el = document.getElementById('cTabSupplies'); el.classList.add('active'); el.setAttribute('aria-selected', 'true'); }
    if (tab === 'loot') { document.getElementById('cPaneLoot').classList.remove('hidden'); const el = document.getElementById('cTabLoot'); el.classList.add('active'); el.setAttribute('aria-selected', 'true'); }
    if (tab === 'log') { const lg = document.getElementById('cPaneLog'); const fb = document.getElementById('ddLogFilterBar'); lg.classList.remove('hidden'); if (fb) fb.classList.remove('hidden'); const el = document.getElementById('cTabLog'); el.classList.add('active'); el.setAttribute('aria-selected', 'true'); if (window.DDCombatUxSpeedLog && typeof window.DDCombatUxSpeedLog.enhanceLogPane === 'function') window.DDCombatUxSpeedLog.enhanceLogPane(lg); lg.scrollTop = lg.scrollHeight; }
  }
  document.getElementById('cTabSupplies').onclick = () => setCenterTab('supplies');
  document.getElementById('cTabLoot').onclick = () => setCenterTab('loot');
  document.getElementById('cTabLog').onclick = () => setCenterTab('log');
  (() => {
    const tipSel = '.hud-trait-chip, .trait-pill, .hud-gear-mini, .pd-slot-ico, .pd-slot[title], .eq-slot[title], .eq-item-card img[title], .st-vfx-badge, .q-tag, .enemy-affix-badge';
    let tipBox = null, tipTarget = null;
    const closeTip = () => { if (tipBox) tipBox.classList.remove('open'); tipTarget = null; };
    document.addEventListener('click', (e) => {
      if (tipBox && tipBox.classList.contains('open') && tipBox.contains(e.target)) { closeTip(); e.stopPropagation(); return; }
      const el = e.target && e.target.closest ? e.target.closest(tipSel) : null;
      if (!el) { closeTip(); return; }
      const txt = (el.getAttribute('title') || (el.parentElement && el.parentElement.getAttribute('title')) || el.getAttribute('alt') || el.textContent || '').trim();
      if (!txt) { closeTip(); return; }
      if (window.innerWidth <= 900 && el.classList.contains('hud-trait-chip')) e.stopPropagation();
      if (tipTarget === el && tipBox && tipBox.classList.contains('open')) { closeTip(); return; }
      if (!tipBox) {
        tipBox = document.createElement('div');
        tipBox.id = 'ddTouchTooltip';
        tipBox.className = 'dd-touch-tip';
        tipBox.setAttribute('role', 'status');
        document.body.appendChild(tipBox);
      }
      tipBox.textContent = txt;
      tipBox.classList.add('open');
      tipTarget = el;
    }, true);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTip(); });
  })();
  (() => {
    const parseGoldCost = (el) => {
      if (!el) return 0;
      const ds = el.dataset || {};
      const raw = Number(ds.cost || ds.price || ds.gold || 0);
      if (raw > 0) return raw;
      const m = String(el.textContent || '').match(/(?:🪙\s*(\d+)|(\d+)\s*(?:🪙|G\b|金币))/i);
      return m ? Number(m[1] || m[2] || 0) : 0;
    };
    const isBuyAction = (btn) => {
      if (!btn || btn.tagName !== 'BUTTON') return false;
      const txt = String(btn.textContent || '');
      if (/(购买|买|打造|锻造|强化|升级|招募|雇佣|阶位|补给|Buy|Purchase|Craft|Forge|Upgrade|Hire|🪙|\d+\s*G\b)/i.test(txt)) return true;
      return Object.keys(btn.dataset || {}).some(k => /(buy|shop|craft|forge|guild|sup|hire|upg|trinket|nomad|prov)/i.test(k));
    };
    document.addEventListener('click', (e) => {
      if (typeof G === 'undefined' || !G || typeof G.gold !== 'number') return;
      let btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn && (e.clientX || e.clientY) && document.elementsFromPoint) {
        btn = document.elementsFromPoint(e.clientX, e.clientY).find(n => n.tagName === 'BUTTON' && n.disabled) || null;
      }
      if (btn && (btn.dataset.soldOut === '1' || btn.classList.contains('is-sold-out') || /售罄|sold\s*out/i.test(btn.textContent || ''))) { e.preventDefault(); e.stopPropagation(); return; }
      if (!btn || btn.id === 'btnBsSellHeirlooms' || btn.id === 'btnBsSellOre' || btn.hasAttribute('data-abyss-ex') || btn.hasAttribute('data-abyss-up') || btn.hasAttribute('data-hire-vet')) return;
      if (!isBuyAction(btn)) return;
      const cost = parseGoldCost(btn) || parseGoldCost(btn.closest('.q-card, .eq-item-card, .shop-item, .bs-item, .supply-row'));
      if (cost > 0 && G.gold < cost) {
        e.preventDefault(); e.stopPropagation();
        const msg = (typeof isEn === 'function' && isEn()) ? `Not enough gold (need ${cost}G, have ${G.gold}G)` : `金币不足（需要 ${cost}🪙，当前 ${G.gold}🪙）`;
        if (typeof showBanner === 'function') showBanner(`${msg}`, true);
      } else { const _t = Date.now(); if (Number(btn.dataset.ddBuyLock || 0) > _t) { e.preventDefault(); e.stopPropagation(); return; } btn.dataset.ddBuyLock = String(_t + 260); }
    }, true);
  })();

  window.addEventListener('keydown', e => {
    const _isEditEl = (el) => Boolean(el && (el.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/i.test(el.tagName || '') || (el.closest && el.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]'))));
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || _isEditEl(e.target) || _isEditEl(document.activeElement)) return;
    if (e.key === 'Escape') {
      const _stopEsc = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      const cModal = document.getElementById('confirmActionModal');
      if (cModal && !cModal.classList.contains('hidden')) { closeConfirmModal(); _stopEsc(); return; }
      const hkModal = document.getElementById('ddHotkeyOverlay');
      if (hkModal && !hkModal.classList.contains('hidden')) { hkModal.classList.add('hidden'); hkModal.style.display = 'none'; _stopEsc(); return; }
      const clModal = document.getElementById('ddChangelogFunnelModal');
      if (clModal && !clModal.classList.contains('hidden')) { if (window.DDChangelogFunnel && typeof window.DDChangelogFunnel.closeModal === 'function') window.DDChangelogFunnel.closeModal(); else clModal.classList.add('hidden'); _stopEsc(); return; }
      const shModal = document.getElementById('ddShareCardModal');
      if (shModal && !shModal.classList.contains('hidden') && shModal.style.display !== 'none') { shModal.classList.add('hidden'); shModal.style.display = 'none'; _stopEsc(); return; }
      const fbModal = document.getElementById('ddFeedbackModal');
      if (fbModal && fbModal.classList.contains('open')) { fbModal.classList.remove('open'); _stopEsc(); return; }
      const uModal = document.getElementById('unitDetailModal');
      if (uModal && !uModal.classList.contains('hidden')) { uModal.classList.add('hidden'); _stopEsc(); return; }
      const fmModal = document.getElementById('fullMapModal');
      if (fmModal && !fmModal.classList.contains('hidden')) { fmModal.classList.add('hidden'); _stopEsc(); return; }
      const stModal = document.getElementById('settingsModal');
      if (stModal && !stModal.classList.contains('hidden')) { stModal.classList.add('hidden'); _stopEsc(); return; }
      const glModal = document.getElementById('glossaryModal');
      if (glModal && !glModal.classList.contains('hidden')) { glModal.classList.add('hidden'); _stopEsc(); return; }
      const eqView = document.getElementById('equipScreenView');
      if (eqView && !eqView.classList.contains('hidden')) { closeEquipScreen(); _stopEsc(); return; }
      if (selectedSkillId || armedAoeSkillId) { selectedSkillId = null; armedAoeSkillId = null; renderDungeonAll(); _stopEsc(); return; }
      return;
    }
    const anyModalOpen = ['confirmActionModal','ddHotkeyOverlay','ddChangelogFunnelModal','ddShareCardModal','unitDetailModal','fullMapModal','glossaryModal','settingsModal','equipScreenView','battleReportModal','ddFeedbackModal']
      .some(id => { const el = document.getElementById(id); return el && (id === 'ddFeedbackModal' ? el.classList.contains('open') : (!el.classList.contains('hidden') && el.style.display !== 'none')); });
    if (anyModalOpen) return;
    if (document.getElementById('dungeonView').classList.contains('hidden')) return;
    const isMoveKey = (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight' || e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'w' || e.key === 'W' || e.key === 's' || e.key === 'S');
    if (animBusy || window._pendingCombatStart || (combat && combat.status !== 'ongoing')) {
      if (isMoveKey || e.key === ' ' || e.key === 't' || e.key === 'T') e.preventDefault();
      return;
    }
    if (combat && combat.status === 'ongoing') {
      if (e.key >= '1' && e.key <= '5') {
        if (e.defaultPrevented) return;
        const btns = document.querySelectorAll('#hudSkillRow [data-sk]');
        const idx = Number(e.key) - 1;
        if (btns[idx] && btns[idx].dataset.usable === '1') btns[idx].click();
      } else if (e.key === 'e' || e.key === 'E') {
        const mf = document.getElementById('btnHudMoveFwd'); if (mf && !mf.disabled) mf.click();
      } else if (e.key === 'q' || e.key === 'Q') {
        const mb = document.getElementById('btnHudMoveBack'); if (mb && !mb.disabled) mb.click();
      } else if (e.key === 'p' || e.key === 'P') {
        const ps = document.getElementById('btnHudPass'); if (ps && !ps.disabled) ps.click();
      } else if (e.key === 't' || e.key === 'T') {
        if (e.defaultPrevented) return;
        useSupply('torch');
      } else if (selectedSkillId && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'a' || e.key === 'A' || e.key === 'd' || e.key === 'D' || e.key === 'Tab')) {
        const targets = Array.from(document.querySelectorAll('.dd-unit.targetable, .dd-unit.ally-targetable'))
          .sort((u1, u2) => u1.getBoundingClientRect().left - u2.getBoundingClientRect().left);
        if (targets.length > 0) {
          e.preventDefault();
          const step = (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || (e.key === 'Tab' && e.shiftKey)) ? -1 : 1;
          const curIdx = targets.indexOf(document.activeElement);
          const nextIdx = curIdx === -1 ? (step > 0 ? 0 : targets.length - 1) : (curIdx + step + targets.length) % targets.length;
          const nextEl = targets[nextIdx];
          nextEl.focus();
          if (typeof nextEl.scrollIntoView === 'function') nextEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          try { nextEl.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false })); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
          if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('ui_click', { gainScale: 0.55 });
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (armedAoeSkillId) {
          e.preventDefault();
          const aBtn = document.querySelector(`#hudSkillRow [data-sk="${armedAoeSkillId}"]`);
          if (aBtn && aBtn.dataset.usable === '1') aBtn.click();
        } else if (selectedSkillId) {
          e.preventDefault();
          const act = document.activeElement;
          let tgt = (act && act.classList && (act.classList.contains('targetable') || act.classList.contains('ally-targetable'))) ? act : null;
          if (!tgt) {
            const enTargets = Array.from(document.querySelectorAll('#enemyFormation .dd-unit.targetable'));
            tgt = enTargets.find(n => n.querySelector('.dd-hp-preview-tag.is-break-ready, .dd-hp-preview-tag.is-lethal'))
              || enTargets[0]
              || document.querySelector('#heroFormation .dd-unit.ally-targetable');
          }
          if (tgt) tgt.click();
        }
      }
      return;
    }
    if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight' || e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
      const goFwd = (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight');
      if (!window._ddWalkRaf) window._ddWalkRaf = requestAnimationFrame(() => { window._ddWalkRaf = 0; goFwd ? walkForward() : walkBackward(); });
    }
    else if (e.key === 't' || e.key === 'T') { if (!e.defaultPrevented) useSupply('torch'); }
    else if (e.key === ' ') {
      e.preventDefault();
      const b = document.getElementById('btnInteractTile'); if (b) b.click();
    }
  });


  applyModSettingsToRuntime();
  applyLanguageUI();
  if (G.exp && G.exp.map) showDungeon();
  else showHamlet('secStagecoach');

  // ===== WAVE 7: AMBIENT SCENE PARTICLES, TORCH VIGNETTE & 8-ELEMENT CANVAS VFX =====
  function updateTorchVignette(torch) {
    const tv = document.getElementById('torchVignetteOverlay');
    const v = Number(torch ?? 100);
    const tp = document.getElementById('btnStageTorch');
    if (tp) tp.classList.toggle('torch-low-pulse', v <= 25);
    if (!tv) return;
    tv.className = '';
    if (v <= 0) tv.classList.add('torch-blackout');
    else if (v <= 25) tv.classList.add('torch-dark');
    else if (v <= 50) tv.classList.add('torch-shadowy');
    else if (v <= 75) tv.classList.add('torch-dim');
  }

  const ELEM_COLORS = {
    burn: ['#ff6b35', '#ffd166'],
    shock: ['#38bdf8', '#fde047'],
    freeze: ['#7dd3fc', '#e0f2fe'],
    sunder: ['#f59e0b', '#fef08a'],
    poison: ['#4ade80', '#a3e635'],
    bleed: ['#ef4444', '#991b1b'],
    void: ['#c084fc', '#4c1d95'],
    curse: ['#f43f5e', '#7e22ce'],
    heal: ['#34d399', '#a7f3d0'],
    buff: ['#fbbf24', '#fef08a'],
    light: ['#fef08a', '#ffffff'],
  };

  function spawnCanvasElementVfx(targetUid, elem, isCrit, isRx, heroId, bossRegion) {
    const cv = document.getElementById('stageVfxCanvas');
    const st = document.getElementById('stageViewport');
    const uEl = document.querySelector(`[data-unit-uid="${targetUid}"]`);
    if (!cv || !st || !uEl) return;
    const sr = st.getBoundingClientRect();
    const ur = uEl.getBoundingClientRect();
    const cx = ur.left - sr.left + ur.width * 0.5;
    const cy = ur.top - sr.top + ur.height * 0.45;
    const sig = (heroId && typeof HERO_SIGNATURE_VFX !== 'undefined') ? HERO_SIGNATURE_VFX[heroId]
      : ((bossRegion && typeof BOSS_REGION_VFX !== 'undefined') ? BOSS_REGION_VFX[bossRegion] : null);
    const cols = (sig && sig.colors) || ELEM_COLORS[elem] || ['#ffe082', '#ff7043'];
    const shape = (sig && sig.shape) || 'streak';
    const vScale = Math.min(1, Math.max(0.56, sr.width / 960));
    const qScale = _getVfxParticleScale();
    const count = Math.max(4, Math.round((isRx ? 26 : (isCrit ? 20 : 14)) * (0.72 + 0.28 * vScale) * qScale));
    const isHeroTgt = uEl.classList.contains('hero-unit') || !!(uEl.closest && uEl.closest('#heroLine'));
    const coneCenter = isHeroTgt ? Math.PI : 0;
    const coneHalf = (38 * Math.PI) / 180;
    const isAdditive = !!(isCrit || isRx || elem === 'fire' || elem === 'burn' || elem === 'shock' || elem === 'light' || elem === 'buff');
    const floorY = Math.min(sr.height - 6, ur.bottom - sr.top);
    for (let i = 0; i < count; i++) {
      const ang = (i % 4 === 0) ? ((Math.PI * 2 * i) / count) : (coneCenter + (Math.random() * 2 - 1) * coneHalf);
      const spd = ((isRx ? 4.8 : 3.2) + Math.random() * 3.4) * vScale;
      const isMicro = i % 3 === 2;
      _vfxParticles.push({
        x: cx + (Math.random() - 0.5) * 10 * vScale,
        y: cy + (Math.random() - 0.5) * 10 * vScale,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.1 * vScale,
        gravity: 0.16 * vScale,
        floorY: floorY,
        additive: isAdditive,
        r: ((isRx ? 5.2 : 3.8) + Math.random() * 2.6) * vScale * (isMicro ? 0.55 : 1),
        life: 1.0,
        decay: (isMicro ? 0.042 : 0.030) + Math.random() * 0.016,
        color: cols[i % cols.length],
        shape: (isRx && i === 0) ? 'ring' : shape,
        rot: ang,
        vScale: vScale,
        ring: (isRx && i === 0) || (shape === 'ring' && i < 2)
      });
    }
  }

  // M6_B112_R275: Darkest Dungeon Gothic Trinket-Mod VFX for Heal, Crit Heal, Shield (Gain/Absorb/Shatter), HoT & Trinket Procs
  function spawnGothicSupportVfx(targetUid, mode) {
    const cv = document.getElementById('stageVfxCanvas');
    const st = document.getElementById('stageViewport');
    const uEl = document.querySelector(`[data-unit-uid="${targetUid}"]`);
    if (!cv || !st || !uEl) return;
    const sr = st.getBoundingClientRect();
    const ur = uEl.getBoundingClientRect();
    if (ur.width < 4 || ur.height < 4) return;
    const cx = ur.left - sr.left + ur.width * 0.5;
    const floorY = Math.min(sr.height - 6, ur.bottom - sr.top);
    const bodyY = ur.top - sr.top + ur.height * 0.54;
    const vScale = Math.min(1, Math.max(0.58, sr.width / 960));
    const qScale = _getVfxParticleScale();
    const wake = () => {
      window._vfxNeedsClear = true;
      if (typeof window.__DD_WAKE_STAGE_RAF__ === 'function') window.__DD_WAKE_STAGE_RAF__();
    };

    if (mode === 'heal' || mode === 'crit_heal') {
      const isCritH = (mode === 'crit_heal');
      // Foot-anchored vertical sacred pillar
      _vfxParticles.push({
        x: cx, y: floorY, vx: 0, vy: 0, gravity: 0, additive: true,
        r: (isCritH ? 26 : 18) * vScale, h: Math.min(ur.height * 1.18, (isCritH ? 128 : 96) * vScale),
        life: 1.0, decay: isCritH ? 0.030 : 0.038,
        color: isCritH ? '#fde68a' : '#6ee7b7',
        color2: isCritH ? '#34d399' : '#d4af37',
        shape: 'sacred_beam', vScale
      });
      // Rising gothic crosses
      const crossCnt = Math.max(4, Math.round((isCritH ? 12 : 7) * qScale));
      for (let i = 0; i < crossCnt; i++) {
        _vfxParticles.push({
          x: cx + (Math.random() - 0.5) * Math.min(44, ur.width * 0.72),
          y: floorY - Math.random() * ur.height * 0.45,
          vx: (Math.random() - 0.5) * 0.45 * vScale,
          vy: -(1.15 + Math.random() * (isCritH ? 1.55 : 1.0)) * vScale,
          gravity: -0.02 * vScale, additive: true,
          r: ((isCritH ? 5.0 : 3.8) + Math.random() * 1.6) * vScale,
          life: 1.0, decay: 0.028 + Math.random() * 0.014,
          color: (i % 3 === 0) ? '#fde68a' : '#4ade80',
          shape: 'cross', vScale
        });
      }
      if (isCritH) {
        // Dual expanding sacred halos + radiating golden feather-rays
        for (let hIdx = 0; hIdx < 2; hIdx++) {
          _vfxParticles.push({
            x: cx, y: bodyY, vx: 0, vy: 0, gravity: 0, additive: true,
            r: (24 + hIdx * 14) * vScale, life: 1.0, decay: 0.032 + hIdx * 0.008,
            color: hIdx === 0 ? '#fde68a' : '#34d399',
            shape: 'sacred_halo', ring: false, vScale
          });
        }
        const rayCnt = Math.max(6, Math.round(10 * qScale));
        for (let rIdx = 0; rIdx < rayCnt; rIdx++) {
          const ang = (Math.PI * 2 * rIdx) / rayCnt;
          const spd = (2.4 + Math.random() * 1.6) * vScale;
          _vfxParticles.push({
            x: cx, y: bodyY, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.4 * vScale,
            gravity: 0, additive: true, r: 4.2 * vScale, life: 1.0, decay: 0.040,
            color: (rIdx % 2 === 0) ? '#fef08a' : '#6ee7b7',
            shape: 'star', rot: ang, vScale
          });
        }
      }
      wake();
    } else if (mode === 'shield_gain') {
      // Gothic hexagonal rune dome
      _vfxParticles.push({
        x: cx, y: bodyY, vx: 0, vy: 0, gravity: 0, additive: true,
        r: Math.max(24, Math.min(46, ur.width * 0.56)) * vScale,
        life: 1.0, decay: 0.028,
        color: '#7dd3fc', color2: '#fbbf24',
        shape: 'hex_dome', vScale
      });
      const moteCnt = Math.max(4, Math.round(6 * qScale));
      for (let i = 0; i < moteCnt; i++) {
        const ang = (Math.PI * 2 * i) / moteCnt;
        _vfxParticles.push({
          x: cx + Math.cos(ang) * 26 * vScale,
          y: bodyY + Math.sin(ang) * 24 * vScale,
          vx: Math.cos(ang) * 0.65 * vScale, vy: Math.sin(ang) * 0.65 * vScale,
          gravity: 0, additive: true, r: 3.4 * vScale, life: 1.0, decay: 0.036,
          color: (i % 2 === 0) ? '#bae6fd' : '#fde68a',
          shape: 'rune', rot: ang, vScale
        });
      }
      wake();
    } else if (mode === 'shield_absorb') {
      // Icy-blue/gold impact ripple + deflective sparks
      _vfxParticles.push({
        x: cx, y: bodyY, vx: 0, vy: 0, gravity: 0, additive: true,
        r: 22 * vScale, life: 1.0, decay: 0.048,
        color: '#7dd3fc', color2: '#fbbf24',
        shape: 'sacred_halo', vScale
      });
      const spCnt = Math.max(4, Math.round(6 * qScale));
      for (let i = 0; i < spCnt; i++) {
        const ang = (Math.PI * 2 * i) / spCnt + (Math.random() - 0.5) * 0.4;
        const spd = (2.6 + Math.random() * 1.8) * vScale;
        _vfxParticles.push({
          x: cx, y: bodyY, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          gravity: 0.08 * vScale, floorY, additive: true,
          r: 3.2 * vScale, life: 1.0, decay: 0.046,
          color: (i % 2 === 0) ? '#93c5fd' : '#fde68a',
          shape: 'shard', rot: ang, vScale
        });
      }
      wake();
    } else if (mode === 'shield_shatter') {
      // Bursting icy-blue & gold rune shards with floor bounce
      const shCnt = Math.max(6, Math.round(12 * qScale));
      for (let i = 0; i < shCnt; i++) {
        const ang = (Math.PI * 2 * i) / shCnt + (Math.random() - 0.5) * 0.35;
        const spd = (3.2 + Math.random() * 2.4) * vScale;
        _vfxParticles.push({
          x: cx + (Math.random() - 0.5) * 14 * vScale,
          y: bodyY + (Math.random() - 0.5) * 14 * vScale,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1.4 * vScale,
          gravity: 0.22 * vScale, floorY, additive: true,
          r: (4.4 + Math.random() * 2.0) * vScale, life: 1.0, decay: 0.032 + Math.random() * 0.014,
          color: (i % 3 === 0) ? '#fbbf24' : '#7dd3fc',
          shape: 'shard', rot: ang, vScale
        });
      }
      wake();
    } else if (mode === 'hot_apply') {
      // Spiraling upward emerald healing ribbon
      const ribCnt = Math.max(5, Math.round(9 * qScale));
      for (let i = 0; i < ribCnt; i++) {
        const phase = (Math.PI * 2 * i) / ribCnt;
        _vfxParticles.push({
          x: cx + Math.cos(phase) * 20 * vScale,
          y: floorY - i * 5 * vScale,
          vx: Math.sin(phase) * 0.9 * vScale,
          vy: -(1.5 + (i % 3) * 0.35) * vScale,
          gravity: -0.015 * vScale, additive: true,
          r: 3.4 * vScale, life: 1.0, decay: 0.034,
          color: (i % 2 === 0) ? '#34d399' : '#a7f3d0',
          shape: 'petal', rot: phase, vScale
        });
      }
      wake();
    } else if (mode === 'hot_tick') {
      // Fast, lightweight rising emerald motes (never delays combat rhythm)
      const tkCnt = Math.max(3, Math.round(5 * qScale));
      for (let i = 0; i < tkCnt; i++) {
        _vfxParticles.push({
          x: cx + (Math.random() - 0.5) * Math.min(34, ur.width * 0.6),
          y: floorY - Math.random() * ur.height * 0.35,
          vx: (Math.random() - 0.5) * 0.35 * vScale,
          vy: -(1.3 + Math.random() * 0.9) * vScale,
          gravity: 0, additive: true,
          r: 3.0 * vScale, life: 1.0, decay: 0.048,
          color: (i % 2 === 0) ? '#4ade80' : '#bbf7d0',
          shape: 'cross', vScale
        });
      }
      wake();
    } else if (mode === 'break_shatter') {
      // Gold-blue concentric shatter shockwaves + angular shard burst
      _vfxParticles.push({
        x: cx, y: bodyY, vx: 0, vy: 0, gravity: 0, additive: true,
        r: 18 * vScale, life: 1.0, decay: 0.036,
        color: '#fbbf24', shape: 'ring', ring: true, vScale
      });
      _vfxParticles.push({
        x: cx, y: bodyY, vx: 0, vy: 0, gravity: 0, additive: true,
        r: 12 * vScale, life: 1.0, decay: 0.028,
        color: '#38bdf8', shape: 'ring', ring: true, vScale
      });
      const brkCnt = Math.max(10, Math.round(18 * qScale));
      const brkCols = ['#fbbf24', '#fef08a', '#38bdf8', '#7dd3fc'];
      for (let i = 0; i < brkCnt; i++) {
        const ang = (Math.PI * 2 * i) / brkCnt + (Math.random() - 0.5) * 0.25;
        const spd = (3.4 + Math.random() * 3.8) * vScale;
        _vfxParticles.push({
          x: cx + (Math.random() - 0.5) * 10 * vScale,
          y: bodyY + (Math.random() - 0.5) * 10 * vScale,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.4 * vScale,
          gravity: 0.18 * vScale, floorY, additive: true,
          r: (3.8 + Math.random() * 2.8) * vScale,
          life: 1.0, decay: 0.030 + Math.random() * 0.015,
          color: brkCols[i % brkCols.length],
          shape: (i % 3 === 0) ? 'star' : 'streak',
          rot: ang, vScale
        });
      }
      wake();
    } else if (mode === 'trinket_proc') {
      // Crisp antique-gold trinket diamond glint
      _vfxParticles.push({
        x: cx, y: ur.top - sr.top + ur.height * 0.18,
        vx: 0, vy: -0.45 * vScale, gravity: 0, additive: true,
        r: 7.2 * vScale, life: 1.0, decay: 0.044,
        color: '#fde68a', shape: 'star', rot: 0, vScale
      });
      wake();
    }
  }

  document.addEventListener('error', (e) => {
    const t = e && e.target; if (t && t.tagName === 'IMG' && !t.dataset.assetRetried && /^assets\//.test(t.getAttribute('src') || '')) { t.dataset.assetRetried = '1'; t.src = '../' + t.getAttribute('src'); return; }
    if (t && t.tagName === 'IMG' && !t.dataset.fallbackApplied) {
      t.dataset.fallbackApplied = '1';
      if (t.classList.contains('vfx-img-burst') || t.classList.contains('vfx-projectile') || t.classList.contains('unit-status-aura')) {
        t.style.display = 'none';
      } else {
        t.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" rx="10" fill="#1e1633"/><text x="32" y="38" text-anchor="middle" font-size="22" fill="#8e7cc3">?</text></svg>');
        t.style.opacity = '0.65';
      }
    }
  }, true);

  (function startStageCanvasLoops() {
    let lastRegion = null, lastTime = performance.now(), lastAmbTime = 0, rafId = null, cw = 0, ch = 0;
    const dv = document.getElementById('dungeonView'), eqv = document.getElementById('equipScreenView');
    const st = document.getElementById('stageViewport'), amb = document.getElementById('stageAmbientCanvas'), vfx = document.getElementById('stageVfxCanvas');
    const actx = amb && amb.getContext('2d'), vctx = vfx && vfx.getContext('2d');
    const syncSize = () => { if (!st) return; cw = st.clientWidth || 1280; ch = st.clientHeight || 420; };
    window.addEventListener('resize', syncSize, { passive: true });
    function wakeRaf() {
      if (rafId !== null || document.hidden || !dv || dv.classList.contains('hidden') || (eqv && !eqv.classList.contains('hidden'))) return;
      syncSize(); lastTime = performance.now(); lastAmbTime = lastTime; rafId = requestAnimationFrame(tick);
    }
    window.__DD_WAKE_STAGE_RAF__ = wakeRaf;
    function tick(now) {
      rafId = null;
      if (document.hidden || !dv || dv.classList.contains('hidden') || (eqv && !eqv.classList.contains('hidden'))) return;
      const tNow = now || performance.now();
      const dt = Math.min(2.5, Math.max(0.25, (tNow - lastTime) / 16.667));
      lastTime = tNow;
      const _liveCb = (typeof combat !== 'undefined' && combat) || window.__DD_LIVE_COMBAT__ || null;
      const _hasPrimOverlay = !!(_liveCb && ((Array.isArray(_liveCb.unitLinks) && _liveCb.unitLinks.length > 0) || (_liveCb.tileZones && (Object.keys(_liveCb.tileZones.hero || {}).length > 0 || Object.keys(_liveCb.tileZones.enemy || {}).length > 0))));
      const hasVfx = _vfxParticles.length > 0 || _vfxProjectiles.length > 0 || _vfxSlashRibbons.length > 0 || _vfxLightningBolts.length > 0 || _hasPrimOverlay || (tNow < _impactFrameLinesUntil) || window._vfxNeedsClear;
      const drawAmbient = (tNow - lastAmbTime) >= 48;
      if (drawAmbient || hasVfx) {
        if (st && amb && vfx && actx && vctx) {
          if (!cw || !ch) syncSize();
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5), w = cw, h = ch;
          const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
          if (amb.width !== bw || amb.height !== bh) { amb.width = bw; amb.height = bh; }
          if (vfx.width !== bw || vfx.height !== bh) { vfx.width = bw; vfx.height = bh; }
          if (drawAmbient) {
          const ambDt = lastAmbTime > 0 ? Math.min(4.0, Math.max(0.5, (tNow - lastAmbTime) / 16.667)) : 1.0;
          lastAmbTime = tNow;
          const regId = (typeof G !== 'undefined' && G.exp && G.exp.regionId) || 'northern_frost';
          if (regId !== lastRegion) { _ambientParticles.length = 0; lastRegion = regId; }
          actx.setTransform(dpr, 0, 0, dpr, 0, 0);
          actx.clearRect(0, 0, w, h);
          while (_ambientParticles.length < 34) {
            _ambientParticles.push({
              x: Math.random() * w, y: Math.random() * h,
              s: 1.4 + Math.random() * 2.6,
              vy: (regId === 'northern_frost' || regId === 'yomi_hyakki') ? (0.4 + Math.random() * 0.7) : -(0.25 + Math.random() * 0.55),
              vx: (Math.random() - 0.5) * 0.45,
              a: 0.25 + Math.random() * 0.45
            });
          }
          const regTint = {
            northern_frost: 'rgba(186,230,253,',
            celtic_mists: 'rgba(110,231,183,',
            yomi_hyakki: 'rgba(167,243,208,',
            mediterranean_hades: 'rgba(251,146,60,',
            ancient_cradle: 'rgba(253,224,71,',
            mesoamerica_eclipse: 'rgba(248,113,113,',
            rlyeh_abyss: 'rgba(192,132,252,'
          }[regId] || 'rgba(255,255,255,';
          for (const p of _ambientParticles) {
            p.x += p.vx * ambDt; p.y += p.vy * ambDt;
            if (p.y > h + 8) { p.y = -6; p.x = Math.random() * w; }
            if (p.y < -8) { p.y = h + 6; p.x = Math.random() * w; }
            if (p.x > w + 8) p.x = -6;
            if (p.x < -8) p.x = w + 6;
            actx.fillStyle = regTint + p.a + ')';
            actx.beginPath();
            actx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
            actx.fill();
          }
          }
          if (hasVfx) {
            vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            vctx.clearRect(0, 0, w, h);
            vctx.globalCompositeOperation = 'source-over';
            window._vfxNeedsClear = _vfxParticles.length > 0 || _vfxProjectiles.length > 0 || _vfxSlashRibbons.length > 0 || _vfxLightningBolts.length > 0 || _hasPrimOverlay || (tNow < _impactFrameLinesUntil);
            // P1-4: Real-coordinate Canvas battlefield primitives (tileZones ground ellipses + unitLinks beams)
            if (_hasPrimOverlay && st) {
              const _vr = st.getBoundingClientRect();
              if (_liveCb.tileZones) {
                const _sides = ['hero', 'enemy'];
                for (let _si = 0; _si < _sides.length; _si++) {
                  const _sd = _sides[_si];
                  const _zm = _liveCb.tileZones[_sd];
                  if (!_zm) continue;
                  const _uList = _sd === 'hero' ? (_liveCb.heroes || []) : (_liveCb.enemies || []);
                  for (let _rk = 1; _rk <= 4; _rk++) {
                    const _zObj = _zm[_rk] || _zm[String(_rk)];
                    if (!_zObj) continue;
                    const _u = _uList.find(x => x && !x.dead && Number(x.rank) === _rk);
                    const _uEl = _u && document.querySelector(`[data-unit-uid="${_u.uid}"]`);
                    if (!_uEl) continue;
                    const _ur = _uEl.getBoundingClientRect();
                    const _zx = _ur.left - _vr.left + _ur.width * 0.5;
                    const _zy = _ur.bottom - _vr.top - 4;
                    const _pulse = 0.72 + 0.22 * Math.sin(tNow * 0.005 + _rk);
                    vctx.save();
                    vctx.globalAlpha = 0.42 * _pulse;
                    vctx.strokeStyle = /frost|ice/i.test(String(_zObj.kind || '')) ? '#7dd3fc' : (/poison|bog|miasma/i.test(String(_zObj.kind || '')) ? '#4ade80' : '#fb923c');
                    vctx.lineWidth = 2.0;
                    vctx.beginPath();
                    vctx.ellipse(_zx, _zy, Math.max(18, _ur.width * 0.46), 7, 0, 0, Math.PI * 2);
                    vctx.stroke();
                    vctx.restore();
                  }
                }
              }
              if (Array.isArray(_liveCb.unitLinks) && _liveCb.unitLinks.length > 0) {
                vctx.save();
                vctx.globalCompositeOperation = 'lighter';
                for (let _li = 0; _li < _liveCb.unitLinks.length; _li++) {
                  const _lk = _liveCb.unitLinks[_li];
                  if (!_lk) continue;
                  const _elA = document.querySelector(`[data-unit-uid="${_lk.fromUid || _lk.aUid || ''}"]`);
                  const _elB = document.querySelector(`[data-unit-uid="${_lk.toUid || _lk.bUid || ''}"]`);
                  if (!_elA || !_elB) continue;
                  const _rA = _elA.getBoundingClientRect(), _rB = _elB.getBoundingClientRect();
                  const _x1 = _rA.left - _vr.left + _rA.width * 0.5, _y1 = _rA.top - _vr.top + _rA.height * 0.48;
                  const _x2 = _rB.left - _vr.left + _rB.width * 0.5, _y2 = _rB.top - _vr.top + _rB.height * 0.48;
                  const _grad = vctx.createLinearGradient(_x1, _y1, _x2, _y2);
                  _grad.addColorStop(0, '#f43f5e'); _grad.addColorStop(0.5, '#fde047'); _grad.addColorStop(1, '#38bdf8');
                  vctx.globalAlpha = 0.65 + 0.25 * Math.sin(tNow * 0.008 + _li);
                  vctx.strokeStyle = _grad; vctx.lineWidth = 2.5;
                  vctx.beginPath();
                  vctx.moveTo(_x1, _y1);
                  vctx.quadraticCurveTo((_x1 + _x2) * 0.5, Math.min(_y1, _y2) - 16 * Math.sin(tNow * 0.006 + _li), _x2, _y2);
                  vctx.stroke();
                }
                vctx.globalCompositeOperation = 'source-over';
                vctx.restore();
              }
            }
          if (_vfxParticles.length > 90) _vfxParticles.splice(0, _vfxParticles.length - 90);
          const _spdMul = Math.max(1, typeof speedMult === 'number' ? speedMult : 1);
          for (let i = _vfxParticles.length - 1; i >= 0; i--) {
            const vp = _vfxParticles[i];
            if (vp.gravity) vp.vy += vp.gravity * dt * _spdMul;
            vp.x += vp.vx * dt * _spdMul; vp.y += vp.vy * dt * _spdMul; vp.life -= vp.decay * dt * _spdMul;
            if (vp.floorY && vp.y > vp.floorY && vp.vy > 0) { vp.y = vp.floorY; vp.vy *= -0.38; vp.vx *= 0.82; }
            vctx.globalCompositeOperation = vp.additive ? 'lighter' : 'source-over';
            if (vp.life <= 0) { const _last = _vfxParticles.length - 1; if (i !== _last) _vfxParticles[i] = _vfxParticles[_last]; _vfxParticles.pop(); continue; }
            vctx.globalAlpha = Math.max(0, vp.life);
            const sz = Math.max(2, vp.r * vp.life * 1.15);
            if (vp.shape === 'sacred_beam') {
              const _bh = (vp.h || 96) * (0.45 + 0.55 * (1 - vp.life * 0.45));
              const _bw = (vp.r || 18) * (0.65 + 0.35 * vp.life);
              const _bg = vctx.createLinearGradient(vp.x, vp.y, vp.x, vp.y - _bh);
              _bg.addColorStop(0, vp.color2 || '#d4af37');
              _bg.addColorStop(0.55, vp.color || '#6ee7b7');
              _bg.addColorStop(1, 'rgba(255,255,255,0)');
              vctx.save();
              vctx.globalAlpha = Math.max(0, vp.life * 0.52);
              vctx.fillStyle = _bg;
              vctx.beginPath();
              vctx.moveTo(vp.x - _bw, vp.y);
              vctx.lineTo(vp.x - _bw * 0.55, vp.y - _bh);
              vctx.lineTo(vp.x + _bw * 0.55, vp.y - _bh);
              vctx.lineTo(vp.x + _bw, vp.y);
              vctx.closePath();
              vctx.fill();
              vctx.restore();
            } else if (vp.shape === 'cross') {
              vctx.save();
              vctx.translate(vp.x, vp.y);
              vctx.strokeStyle = vp.color || '#4ade80';
              vctx.lineWidth = Math.max(1.6, sz * 0.42);
              vctx.lineCap = 'round';
              vctx.beginPath();
              vctx.moveTo(-sz * 1.15, 0); vctx.lineTo(sz * 1.15, 0);
              vctx.moveTo(0, -sz * 1.15); vctx.lineTo(0, sz * 1.15);
              vctx.stroke();
              vctx.restore();
            } else if (vp.shape === 'sacred_halo') {
              const _hr = (vp.r || 24) * (0.55 + (1 - vp.life) * 1.35);
              vctx.save();
              vctx.strokeStyle = vp.color || '#fde68a';
              vctx.lineWidth = Math.max(1.8, 3.0 * vp.life * (vp.vScale || 1));
              vctx.beginPath();
              vctx.arc(vp.x, vp.y, _hr, 0, Math.PI * 2);
              vctx.stroke();
              vctx.restore();
            } else if (vp.shape === 'hex_dome') {
              const _dr = (vp.r || 32) * (0.78 + (1 - vp.life) * 0.32);
              vctx.save();
              vctx.translate(vp.x, vp.y);
              vctx.strokeStyle = vp.color || '#7dd3fc';
              vctx.lineWidth = Math.max(1.8, 2.8 * vp.life * (vp.vScale || 1));
              vctx.beginPath();
              for (let hk = 0; hk < 6; hk++) {
                const ha = -Math.PI / 2 + (hk * Math.PI) / 3;
                const hx = Math.cos(ha) * _dr;
                const hy = Math.sin(ha) * _dr * 1.08;
                if (hk === 0) vctx.moveTo(hx, hy); else vctx.lineTo(hx, hy);
              }
              vctx.closePath();
              vctx.stroke();
              vctx.strokeStyle = vp.color2 || '#fbbf24';
              vctx.lineWidth = Math.max(1.1, 1.4 * vp.life);
              vctx.beginPath();
              vctx.arc(0, 0, _dr * 0.84, 0, Math.PI * 2);
              vctx.stroke();
              vctx.restore();
            } else if (vp.ring) {
              vctx.strokeStyle = vp.color;
              vctx.lineWidth = 3.2 * (vp.vScale || 1);
              vctx.beginPath();
              vctx.arc(vp.x, vp.y, (1 - vp.life) * 88 * (vp.vScale || 1), 0, Math.PI * 2);
              vctx.stroke();
            } else if (vp.shape === 'petal' || vp.shape === 'droplet') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate(vp.rot || 0);
              vctx.fillStyle = vp.color;
              vctx.beginPath();
              vctx.ellipse(0, 0, sz * 1.45, sz * 0.7, 0, 0, Math.PI * 2);
              vctx.fill();
              vctx.restore();
            } else if (vp.shape === 'crescent') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate(vp.rot || 0);
              vctx.strokeStyle = vp.color; vctx.lineWidth = Math.max(2, sz * 0.55); vctx.lineCap = 'round';
              vctx.beginPath(); vctx.arc(0, 0, sz * 1.35, -0.9, 0.9); vctx.stroke();
              vctx.restore();
            } else if (vp.shape === 'star' || vp.shape === 'spark' || vp.shape === 'rune') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate((vp.rot || 0) + (1 - vp.life) * 3);
              vctx.fillStyle = vp.color;
              vctx.beginPath();
              for (let k = 0; k < 4; k++) {
                const a = k * Math.PI * 0.5;
                vctx.lineTo(Math.cos(a) * sz * 1.6, Math.sin(a) * sz * 1.6);
                vctx.lineTo(Math.cos(a + Math.PI * 0.25) * sz * 0.45, Math.sin(a + Math.PI * 0.25) * sz * 0.45);
              }
              vctx.closePath(); vctx.fill();
              vctx.restore();
            } else if (vp.shape === 'shard' || vp.shape === 'prism') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate((vp.rot || 0) + (1 - vp.life) * 4);
              vctx.fillStyle = vp.color;
              vctx.beginPath();
              vctx.moveTo(0, -sz * 1.5); vctx.lineTo(sz * 0.95, 0); vctx.lineTo(0, sz * 1.5); vctx.lineTo(-sz * 0.95, 0);
              vctx.closePath(); vctx.fill();
              vctx.restore();
            } else if (vp.shape === 'ember') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate(vp.rot || 0);
              vctx.fillStyle = vp.color;
              vctx.beginPath();
              vctx.moveTo(0, -sz * 1.55); vctx.quadraticCurveTo(sz * 0.9, -sz * 0.2, 0, sz * 1.15);
              vctx.quadraticCurveTo(-sz * 0.9, -sz * 0.2, 0, -sz * 1.55);
              vctx.fill();
              vctx.fillStyle = '#fff3b0';
              vctx.beginPath(); vctx.arc(0, sz * 0.1, sz * 0.42, 0, Math.PI * 2); vctx.fill();
              vctx.restore();
            } else if (vp.shape === 'bat') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate(vp.rot || 0);
              vctx.fillStyle = vp.color;
              vctx.beginPath();
              vctx.moveTo(0, sz * 0.35);
              vctx.quadraticCurveTo(-sz * 0.9, -sz * 1.1, -sz * 1.75, sz * 0.15);
              vctx.quadraticCurveTo(-sz * 0.8, sz * 0.1, 0, sz * 0.75);
              vctx.quadraticCurveTo(sz * 0.8, sz * 0.1, sz * 1.75, sz * 0.15);
              vctx.quadraticCurveTo(sz * 0.9, -sz * 1.1, 0, sz * 0.35);
              vctx.fill();
              vctx.restore();
            } else if (vp.shape === 'note') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate((vp.rot || 0) * 0.35);
              vctx.fillStyle = vp.color; vctx.strokeStyle = vp.color; vctx.lineWidth = Math.max(1.5, sz * 0.28);
              vctx.beginPath(); vctx.ellipse(-sz * 0.25, sz * 0.65, sz * 0.65, sz * 0.46, -0.35, 0, Math.PI * 2); vctx.fill();
              vctx.beginPath(); vctx.moveTo(sz * 0.25, sz * 0.55); vctx.lineTo(sz * 0.25, -sz * 1.25); vctx.lineTo(sz * 1.1, -sz * 0.9); vctx.stroke();
              vctx.restore();
            } else if (vp.shape === 'claw') {
              vctx.save(); vctx.translate(vp.x, vp.y); vctx.rotate(vp.rot || -0.6);
              vctx.strokeStyle = vp.color; vctx.lineWidth = Math.max(1.8, sz * 0.36); vctx.lineCap = 'round';
              for (let c = -1; c <= 1; c++) {
                vctx.beginPath();
                vctx.moveTo(-sz * 1.4, c * sz * 0.65);
                vctx.quadraticCurveTo(0, c * sz * 0.65 - sz * 0.35, sz * 1.4, c * sz * 0.65);
                vctx.stroke();
              }
              vctx.restore();
            } else if (vp.shape === 'heart') {
              vctx.save(); vctx.translate(vp.x, vp.y);
              vctx.fillStyle = vp.color;
              vctx.beginPath();
              vctx.moveTo(0, sz * 1.05);
              vctx.bezierCurveTo(-sz * 1.4, sz * 0.2, -sz * 1.35, -sz * 1.1, 0, -sz * 0.35);
              vctx.bezierCurveTo(sz * 1.35, -sz * 1.1, sz * 1.4, sz * 0.2, 0, sz * 1.05);
              vctx.fill();
              vctx.restore();
            } else if (vp.shape === 'orb') {
              vctx.fillStyle = vp.color;
              vctx.beginPath(); vctx.arc(vp.x, vp.y, sz * 1.05, 0, Math.PI * 2); vctx.fill();
              vctx.fillStyle = '#ffffff';
              vctx.beginPath(); vctx.arc(vp.x - sz * 0.25, vp.y - sz * 0.25, sz * 0.4, 0, Math.PI * 2); vctx.fill();
            } else {
              vctx.strokeStyle = vp.color;
              vctx.lineWidth = Math.max(1.5, vp.r * vp.life * 0.75);
              vctx.lineCap = 'round';
              vctx.beginPath();
              vctx.moveTo(vp.x, vp.y);
              vctx.lineTo(vp.x - vp.vx * 2.4, vp.y - vp.vy * 2.4);
              vctx.stroke();
              vctx.fillStyle = '#ffffff';
              vctx.beginPath();
              vctx.arc(vp.x, vp.y, Math.max(1, vp.r * vp.life * 0.45), 0, Math.PI * 2);
              vctx.fill();
            }
          }
            // P0-2: Additive Canvas Bezier projectiles, tapered slash ribbons, forked lightning & impact speed-lines
            if (_vfxProjectiles.length > 0 || _vfxSlashRibbons.length > 0 || _vfxLightningBolts.length > 0 || tNow < _impactFrameLinesUntil) {
              vctx.globalCompositeOperation = 'lighter';
              for (let pi = _vfxProjectiles.length - 1; pi >= 0; pi--) {
                const pr = _vfxProjectiles[pi];
                pr.t += (16.667 * dt) / Math.max(40, pr.durMs);
                if (pr.t >= 1) { _vfxProjectiles.splice(pi, 1); continue; }
                const inv = 1 - pr.t;
                const px = inv * inv * pr.sx + 2 * inv * pr.t * pr.cx + pr.t * pr.t * pr.ex;
                const py = inv * inv * pr.sy + 2 * inv * pr.t * pr.cy + pr.t * pr.t * pr.ey;
                pr.trail.push([px, py]);
                if (pr.trail.length > 6) pr.trail.shift();
                if (pr.trail.length >= 2) {
                  for (let ti = 1; ti < pr.trail.length; ti++) {
                    vctx.globalAlpha = (ti / pr.trail.length) * 0.85;
                    vctx.strokeStyle = pr.color;
                    vctx.lineWidth = Math.max(1.5, pr.radius * (ti / pr.trail.length) * 1.45);
                    vctx.lineCap = 'round';
                    vctx.beginPath();
                    vctx.moveTo(pr.trail[ti - 1][0], pr.trail[ti - 1][1]);
                    vctx.lineTo(pr.trail[ti][0], pr.trail[ti][1]);
                    vctx.stroke();
                  }
                }
                vctx.globalAlpha = 1;
                vctx.fillStyle = pr.core;
                vctx.beginPath(); vctx.arc(px, py, pr.radius * 0.72, 0, Math.PI * 2); vctx.fill();
              }
              for (let si = _vfxSlashRibbons.length - 1; si >= 0; si--) {
                const sl = _vfxSlashRibbons[si];
                sl.life -= sl.decay * dt * _spdMul;
                if (sl.life <= 0) { _vfxSlashRibbons.splice(si, 1); continue; }
                vctx.globalAlpha = Math.max(0, sl.life);
                vctx.strokeStyle = sl.color;
                vctx.lineWidth = Math.max(2, 10 * sl.life);
                vctx.lineCap = 'round';
                vctx.beginPath();
                vctx.arc(sl.x, sl.y, sl.r, sl.startAng, sl.endAng);
                vctx.stroke();
                vctx.strokeStyle = sl.core;
                vctx.lineWidth = Math.max(1, 3.8 * sl.life);
                vctx.beginPath();
                vctx.arc(sl.x, sl.y, sl.r, sl.startAng, sl.endAng);
                vctx.stroke();
              }
              for (let li = _vfxLightningBolts.length - 1; li >= 0; li--) {
                const lb = _vfxLightningBolts[li];
                lb.life -= lb.decay * dt * _spdMul;
                if (lb.life <= 0) { _vfxLightningBolts.splice(li, 1); continue; }
                for (let bi = 0; bi < lb.branches.length; bi++) {
                  const br = lb.branches[bi];
                  if (!br.pts || br.pts.length < 2) continue;
                  vctx.globalAlpha = Math.max(0, lb.life);
                  vctx.strokeStyle = lb.color;
                  vctx.lineWidth = br.width * lb.life;
                  vctx.lineCap = 'round';
                  vctx.beginPath();
                  vctx.moveTo(br.pts[0][0], br.pts[0][1]);
                  for (let k = 1; k < br.pts.length; k++) vctx.lineTo(br.pts[k][0], br.pts[k][1]);
                  vctx.stroke();
                }
              }
              if (tNow < _impactFrameLinesUntil) {
                vctx.globalAlpha = 0.75;
                vctx.strokeStyle = '#ffffff';
                vctx.lineWidth = 2;
                const icx = w * 0.5, icy = h * 0.46;
                for (let r = 0; r < 14; r++) {
                  const ra = (Math.PI * 2 * r) / 14;
                  vctx.beginPath();
                  vctx.moveTo(icx + Math.cos(ra) * 70, icy + Math.sin(ra) * 40);
                  vctx.lineTo(icx + Math.cos(ra) * Math.max(w, h) * 0.65, icy + Math.sin(ra) * Math.max(w, h) * 0.55);
                  vctx.stroke();
                }
              }
            }
            vctx.globalCompositeOperation = 'source-over';
            vctx.globalAlpha = 1;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    }
    wakeRaf();
  })();
})();
