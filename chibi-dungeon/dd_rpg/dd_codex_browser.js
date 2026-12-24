/* M5_R69: Interactive 4-Tab Codex Browser (Terms / Equipment Sets / Class Relics / Boss Compendium)
 * Upgrades #glossaryModal (#tabCodex / #btnGlossaryHamlet) with:
 *   - 4x 44px category tabs: Terms, Equipment Sets (all DD_SETS), Class Relics (15), Boss Compendium (all bosses)
 *   - Live keyword search (#ddCodexSearch) with instant result counter & clear button
 *   - 44px mobile touch controls (#btnCloseGlossary, tabs, search input)
 * Zero backdrop-filter, zero MutationObserver, defer-safe, 100% pure-function unit-testable.
 */
(function (root) {
  'use strict';

  var _activeTab = 'terms';
  var _query = '';
  var _cachedTerms = [];

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normStr(s) {
    return String(s == null ? '' : s).toLowerCase().trim();
  }

  function collectCodexData(src) {
    var s = src || root || {};
    var regionMap = {};
    var en = !!(s.en || (s.lang === 'en') || (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) || (root && root.G && root.G.lang === 'en'));
    var _cdxTitle = function (slug) {
      return String(slug || '').replace(/^(set_cls_|set_|boss_)/i, '').split('_').filter(Boolean)
        .map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ');
    };
    var regions = Array.isArray(s.DD_REGIONS) ? s.DD_REGIONS : [];
    for (var r = 0; r < regions.length; r++) {
      if (regions[r] && regions[r].id) {
        regionMap[regions[r].id] = en
          ? (regions[r].en_name || regions[r].name || _cdxTitle(regions[r].id))
          : (regions[r].zh_name || regions[r].en_name || regions[r].id);
      }
    }

    var terms = Array.isArray(s.terms) ? s.terms.map(function (pair) {
      return {
        title: String((pair && pair[0]) || ''),
        desc: String((pair && pair[1]) || ''),
        tags: [],
      };
    }) : [];

    var rawSets = Array.isArray(s.DD_SETS) ? s.DD_SETS : [];
    var setBridge = root && root.DDMechUiBridge && typeof root.DDMechUiBridge.getSetMechMeta === 'function' ? root.DDMechUiBridge : null;
    var sets = rawSets.filter(Boolean).map(function (it) {
      var tags = [];
      if (en) {
        if (it.region && regionMap[it.region]) tags.push(regionMap[it.region]);
        else if (it.isClassSet) tags.push('Class Exclusive');
      } else {
        if (it.regionZh) tags.push(it.regionZh);
        else if (it.isClassSet) tags.push('职业专属');
      }
      if (it.elem) tags.push(String(it.elem).toUpperCase());
      var sm = en && setBridge && it.id ? setBridge.getSetMechMeta(it.id) : null;
      var descEn = it.descEn || (sm && ((sm.p4 && sm.p4.descEn) || (sm.p6 && sm.p6.descEn))) || (it.desc && !/[一-鿿]/.test(it.desc) ? it.desc : 'Regional set bonus & 4p/6p tactical mechanics.');
      return {
        id: it.id || '',
        title: en ? (it.en || (sm && sm.p4 && sm.p4.nameEn) || _cdxTitle(it.id) || 'Set') : (it.zh || it.en || it.id || '套装'),
        desc: en ? descEn : (it.desc || ''),
        tags: tags,
      };
    });

    var relicObj = (s.DD_CLASS_RELIC_BY_HERO && typeof s.DD_CLASS_RELIC_BY_HERO === 'object') ? s.DD_CLASS_RELIC_BY_HERO : {};
    var relicBridge = root && root.DDMechUiBridge && typeof root.DDMechUiBridge.getRelicMechMeta === 'function' ? root.DDMechUiBridge : null;
    var relicKeys = Object.keys(relicObj);
    var relics = relicKeys.map(function (k) {
      var it = relicObj[k] || {};
      var rm = en && relicBridge ? relicBridge.getRelicMechMeta(it.setId || ('set_cls_' + k)) : null;
      var pieces = [];
      if (en) {
        if (it.amuletNameEn) pieces.push('Amulet: ' + it.amuletNameEn);
        if (it.sigNameEn) pieces.push('Signet: ' + it.sigNameEn);
      } else {
        if (it.amuletName) pieces.push('护符：' + it.amuletName);
        if (it.sigName) pieces.push('信物：' + it.sigName);
      }
      var desc = en
        ? ((pieces.length ? (pieces.join(' · ') + ' — ') : '') + ((rm && rm.descEn) || it.descEn || '2-Piece activates hero class relic keystone.'))
        : ((pieces.length ? (pieces.join(' · ') + ' — ') : '') + (it.desc || '2件套激活英雄专属质变机制。'));
      var tags = [];
      if (en) {
        if (it.heroEn || k) tags.push(it.heroEn || _cdxTitle(k));
      } else if (it.heroZh) {
        tags.push(it.heroZh);
      }
      if (it.elem) tags.push(String(it.elem).toUpperCase());
      return {
        id: it.setId || k,
        title: en ? ((rm && rm.nameEn) || it.en || _cdxTitle(k)) : (it.zh || k),
        desc: desc,
        tags: tags,
      };
    });

    var rawMonsters = Array.isArray(s.DD_MONSTERS) ? s.DD_MONSTERS : [];
    var bosses = rawMonsters.filter(function (m) {
      return m && (m.tier === 'boss' || m.isBoss || m.archetype === 'apex_boss');
    }).map(function (m) {
      var regName = regionMap[m.region] || (en ? _cdxTitle(m.region) : (m.factionZh || m.region || ''));
      var tags = [];
      if (regName) tags.push(regName);
      if (en) {
        if (m.archetype) tags.push(_cdxTitle(m.archetype));
        if (m.actionsPerTurn && m.actionsPerTurn > 1) tags.push(m.actionsPerTurn + ' Act/Turn');
      } else {
        if (m.archetypeZh) tags.push(m.archetypeZh);
        if (m.actionsPerTurn && m.actionsPerTurn > 1) tags.push(m.actionsPerTurn + '动/回合');
      }
      var skNames = Array.isArray(m.skills)
        ? m.skills.slice(0, 3).map(function (sk) {
            if (!sk) return '';
            if (en) return sk.en || (sk.name && !/[一-鿿]/.test(sk.name) ? sk.name : _cdxTitle(sk.id));
            return sk.zh || sk.name || sk.id;
          }).filter(Boolean)
        : [];
      var desc = en
        ? (skNames.length ? ('Signature Skills: ' + skNames.join(' / ')) : (regName || 'Region Boss'))
        : ((m.en_name ? (m.en_name + ' · ') : '') + (skNames.length ? ('代表技能：' + skNames.join(' / ')) : (m.factionZh || '区域首领')));
      return {
        id: m.id || '',
        title: en ? (m.en_name || _cdxTitle(m.id) || 'Boss') : (m.zh_name || m.en_name || m.id || 'Boss'),
        desc: desc,
        tags: tags,
      };
    });

    var rawEq = Array.isArray(s.DD_EQUIPMENT) ? s.DD_EQUIPMENT : (Array.isArray(root.DD_EQUIPMENT) ? root.DD_EQUIPMENT : []);
    var gBridge = root && root.DDMechUiBridge && typeof root.DDMechUiBridge.getGearMechMeta === 'function' ? root.DDMechUiBridge : null;
    var CDX_STAT_LABELS = {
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
    var CDX_SLOT_EN = {
      weapon_l: 'Main-Hand', weapon_r: 'Off-Hand', hat: 'Headwear', clothes: 'Armor',
      pants: 'Greaves', shoes: 'Boots', bracer: 'Bracers', acc_l: 'Left Ring',
      acc_r: 'Right Amulet', acc_c: 'Core Relic'
    };
    var stripEm = function (s) { return String(s || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').trim(); };
    var bossDrops = rawEq.filter(function (e) { return e && e.dropSource === 'boss'; }).map(function (it) {
      var rNm = (it.region && regionMap[it.region]) ? regionMap[it.region] : (en ? (it.regionEn || it.region || '') : (it.regionZh || it.region || ''));
      var rTag = it.rarity === 'mythic' ? (en ? 'Mythic' : '神话') : (en ? 'Legendary' : '传说');
      var statsTxt = Object.keys(it.stats || {}).map(function (k) {
        var rawV = it.stats[k];
        var meta = CDX_STAT_LABELS[k] || [k, k, ''];
        var lbl = en ? meta[1] : meta[0];
        if (typeof rawV === 'string' && rawV.trim()) return lbl + ' ' + rawV;
        var v = Number(rawV);
        if (!Number.isFinite(v) || v === 0) return '';
        var dispV = (k === 'lifesteal' && Math.abs(v) < 1) ? Math.round(v * 100) : v;
        var suffix = meta[2];
        if (k === 'effectDurBonus') suffix = en ? 't' : '回合';
        if (k === 'effectStackBonus') suffix = en ? 'x' : '层';
        return lbl + ' ' + (dispV > 0 ? '+' : '') + dispV + suffix;
      }).filter(Boolean).join(' · ');
      var impNm = stripEm(en ? (it.implicitEn || '') : (it.implicitZh || ''));
      var impTxt = en ? (impNm + (it.implicitDescEn ? (': ' + it.implicitDescEn) : '')) : (impNm + (it.implicitDesc ? ('：' + it.implicitDesc) : ''));
      var gm = gBridge ? gBridge.getGearMechMeta(it) : null;
      var hkRaw = gm ? (en ? (gm.hookEn || gm.hook) : (gm.hookZh || gm.hook)) : '';
      var hk = (gm && /^on_/i.test(String(hkRaw)) && typeof gBridge.hookLabel === 'function') ? gBridge.hookLabel(hkRaw) : hkRaw;
      var mechTxt = gm ? ('[' + hk + '] ' + (en ? (gm.nameEn || gm.name) : (gm.name || gm.nameEn)) + ': ' + (en ? (gm.descEn || gm.descZh) : (gm.descZh || gm.descEn))) : '';
      return {
        id: it.id || '',
        region: it.region || '',
        title: en ? (it.en_name || it.name || it.id) : (it.name || it.en_name || it.id),
        desc: [statsTxt, impTxt, mechTxt].filter(Boolean).join(' | '),
        tags: [rTag, rNm, en ? (CDX_SLOT_EN[it.slot] || it.slot || '') : (it.slotZh || it.slot || '')].filter(Boolean),
      };
    });

    return {
      terms: terms,
      sets: sets,
      relics: relics,
      bosses: bosses,
      bossDrops: bossDrops,
    };
  }

  function filterCodexItems(items, query, limit) {
    var arr = Array.isArray(items) ? items : [];
    var q = normStr(query);
    var matched = !q ? arr : arr.filter(function (it) {
      var hay = normStr(it.title + ' ' + it.desc + ' ' + (Array.isArray(it.tags) ? it.tags.join(' ') : ''));
      return hay.indexOf(q) !== -1;
    });
    var cap = (typeof limit === 'number' && limit > 0) ? limit : matched.length;
    return {
      total: arr.length,
      matchedCount: matched.length,
      items: matched.slice(0, cap),
      truncated: matched.length > cap,
    };
  }

  function buildCodexListHtml(filtered, lang) {
    var en = lang === 'en';
    if (!filtered.items.length) {
      return '<div class="dd-cdx-empty">' + (en ? 'No matching entries found.' : '未检索到匹配词条，请尝试更短的关键词。') + '</div>';
    }
    var rows = filtered.items.map(function (it) {
      var tagsHtml = (it.tags && it.tags.length)
        ? ('<div class="dd-cdx-tags">' + it.tags.map(function (t) { return '<span class="dd-cdx-tag">' + escHtml(t) + '</span>'; }).join('') + '</div>')
        : '';
      return (
        '<div class="term-item dd-cdx-card">' +
          '<div class="dd-cdx-card-head"><b>' + escHtml(it.title) + '</b>' + tagsHtml + '</div>' +
          '<div class="dd-cdx-desc">' + escHtml(it.desc) + '</div>' +
        '</div>'
      );
    }).join('');
    if (filtered.truncated) {
      rows += '<div class="dd-cdx-more">' +
        (en
          ? ('Showing ' + filtered.items.length + ' of ' + filtered.matchedCount + ' — type in search to narrow down.')
          : ('当前展示前 ' + filtered.items.length + ' / ' + filtered.matchedCount + ' 项，输入关键词可精准筛选。')) +
      '</div>';
    }
    return rows;
  }

  function buildCodexShellHtml(data, activeTab, query, lang) {
    var en = lang === 'en';
    var tabs = [
      { id: 'terms', label: (en ? '📚 Terms' : '📚 术语') + ' (' + data.terms.length + ')' },
      { id: 'sets', label: (en ? '🛡️ Sets' : '🛡️ 套装') + ' (' + data.sets.length + ')' },
      { id: 'relics', label: (en ? '👑 Relics' : '👑 圣物') + ' (' + data.relics.length + ')' },
      { id: 'bosses', label: (en ? '👹 Bosses' : '👹 首领') + ' (' + data.bosses.length + ')' },
      { id: 'bossDrops', label: (en ? 'Boss Drops' : 'Boss掉落') + ' (' + (data.bossDrops ? data.bossDrops.length : 0) + ')' },
    ];
    var list = data[activeTab] || data.terms || [];
    var limit = (activeTab === 'bosses' && !normStr(query)) ? 30 : 80;
    var filtered = filterCodexItems(list, query, limit);
    var countTxt = en
      ? ('Showing ' + filtered.items.length + ' / ' + filtered.matchedCount)
      : ('显示 ' + filtered.items.length + ' / ' + filtered.matchedCount + ' 项');

    return (
      '<div id="ddCodexBrowser" class="dd-cdx-wrap">' +
        '<div class="dd-cdx-tabs" role="tablist" aria-label="' + escHtml(en ? 'Codex categories' : '图鉴分类') + '">' +
          tabs.map(function (t) {
            var isAct = t.id === activeTab;
            var active = isAct ? ' active' : '';
            return '<button type="button" role="tab" aria-selected="' + (isAct ? 'true' : 'false') + '" class="dd-cdx-tab' + active + '" data-cdx-tab="' + t.id + '">' + escHtml(t.label) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="dd-cdx-search-row">' +
          '<input id="ddCodexSearch" class="dd-cdx-input" type="search" aria-label="' + escHtml(en ? 'Search codex entries' : '搜索图鉴词条') + '" value="' + escHtml(query) + '" placeholder="' + (en ? 'Search terms, sets, relics, bosses...' : '搜索术语、套装名、圣物或首领...') + '">' +
          '<span id="ddCodexCount" class="dd-cdx-count">' + countTxt + '</span>' +
        '</div>' +
        '<div id="ddCodexList" class="dd-cdx-list">' + buildCodexListHtml(filtered, lang) + '</div>' +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddCodexBrowserStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddCodexBrowserStyles';
    st.textContent = [
      '#btnCloseGlossary{min-height:44px !important;min-width:44px !important;}',
      '.dd-cdx-wrap{display:flex;flex-direction:column;gap:8px;}',
      '.dd-cdx-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}',
      '@media(min-width:600px){.dd-cdx-tabs{grid-template-columns:repeat(4,minmax(0,1fr));}}',
      '.dd-cdx-tab{min-height:44px;padding:6px 8px;border-radius:10px;border:1px solid rgba(154,132,190,0.45);background:rgba(34,26,58,0.92);color:#e4daf8;font-size:12px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-align:center;}',
      '.dd-cdx-tab.active{background:linear-gradient(180deg,#d99a2b,#a86d14);border-color:rgba(255,224,130,0.85);color:#1a0f04;}',
      '.dd-cdx-search-row{display:flex;gap:6px;align-items:center;}',
      '.dd-cdx-input{flex:1;min-width:0;min-height:44px;padding:8px 11px;border-radius:10px;border:1px solid rgba(154,132,190,0.52);background:rgba(18,14,32,0.95);color:#f5f0ff;font-size:13px;font-weight:700;outline:none;}',
      '.dd-cdx-input:focus{border-color:#f5c556;}',
      '.dd-cdx-count{flex-shrink:0;padding:4px 8px;border-radius:999px;background:rgba(44,36,70,0.9);border:1px solid rgba(154,132,190,0.4);color:#d7cee9;font-size:11px;font-weight:800;}',
      '.dd-cdx-list{display:flex;flex-direction:column;gap:7px;}',
      '.dd-cdx-card{padding:9px 10px !important;border-radius:10px;background:rgba(24,18,44,0.92);border:1px solid rgba(146,126,184,0.38);}',
      '.dd-cdx-card-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:5px;margin-bottom:4px;}',
      '.dd-cdx-tags{display:flex;flex-wrap:wrap;gap:4px;}',
      '.dd-cdx-tag{padding:1px 6px;border-radius:999px;background:rgba(66,50,104,0.92);border:1px solid rgba(176,154,218,0.48);color:#ffe89c;font-size:10.5px;font-weight:800;}',
      '.dd-cdx-desc{font-size:12px;line-height:1.45;color:#dfd6f5;}',
      '.dd-cdx-empty,.dd-cdx-more{padding:10px;border-radius:10px;text-align:center;font-size:12px;font-weight:700;color:#c7bee6;background:rgba(28,22,48,0.85);}',
    ].join('');
    document.head.appendChild(st);
  }

  function extractExistingTermsFromDom(bodyEl) {
    if (!bodyEl) return [];
    var nodes = bodyEl.querySelectorAll('.term-item');
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var b = nodes[i].querySelector('b');
      var d = nodes[i].querySelector('div');
      if (b) {
        out.push([b.textContent || '', d ? (d.textContent || '') : '']);
      }
    }
    return out;
  }

  function mountCodex(termsPairs, lang) {
    if (typeof document === 'undefined') return null;
    var bodyEl = document.getElementById('glossaryBody');
    if (!bodyEl) return null;
    injectStyles();

    if (Array.isArray(termsPairs) && termsPairs.length > 0) {
      _cachedTerms = termsPairs.slice();
    } else if (_cachedTerms.length === 0 && !bodyEl.querySelector('#ddCodexBrowser')) {
      _cachedTerms = extractExistingTermsFromDom(bodyEl);
    }

    var resolvedLang = lang === 'en' ? 'en' : 'zh';
    var data = collectCodexData({
      lang: resolvedLang,
      en: resolvedLang === 'en',
      terms: _cachedTerms,
      DD_SETS: root.DD_SETS,
      DD_CLASS_RELIC_BY_HERO: root.DD_CLASS_RELIC_BY_HERO,
      DD_MONSTERS: root.DD_MONSTERS,
      DD_REGIONS: root.DD_REGIONS,
      DD_EQUIPMENT: root.DD_EQUIPMENT,
    });

    bodyEl.innerHTML = buildCodexShellHtml(data, _activeTab, _query, resolvedLang);

    function rerenderListOnly() {
      var listEl = document.getElementById('ddCodexList');
      var cntEl = document.getElementById('ddCodexCount');
      if (!listEl) return;
      var list = data[_activeTab] || data.terms || [];
      var limit = (_activeTab === 'bossDrops') ? 140 : ((_activeTab === 'bosses' && !normStr(_query)) ? 30 : 80);
      var filtered = filterCodexItems(list, _query, limit);
      listEl.innerHTML = buildCodexListHtml(filtered, resolvedLang);
      if (cntEl) {
        cntEl.textContent = resolvedLang === 'en'
          ? ('Showing ' + filtered.items.length + ' / ' + filtered.matchedCount)
          : ('显示 ' + filtered.items.length + ' / ' + filtered.matchedCount + ' 项');
      }
    }

    var tabBtns = bodyEl.querySelectorAll('[data-cdx-tab]');
    for (var i = 0; i < tabBtns.length; i++) {
      (function (btn) {
        btn.onclick = function () {
          try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.66 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          _activeTab = btn.getAttribute('data-cdx-tab') || 'terms';
          for (var j = 0; j < tabBtns.length; j++) {
            var isAct = tabBtns[j] === btn;
            tabBtns[j].classList.toggle('active', isAct);
            tabBtns[j].setAttribute('aria-selected', isAct ? 'true' : 'false');
          }
          rerenderListOnly();
        };
      })(tabBtns[i]);
    }

    var modalEl = document.getElementById('glossaryModal');
    var outerInp = modalEl ? modalEl.querySelector('input:not(#ddCodexSearch)') : null;
    var innerRow = bodyEl.querySelector('.dd-cdx-search-row');
    var inp = document.getElementById('ddCodexSearch');
    if (outerInp && innerRow) {
      // Reuse the single outer glossary search bar to avoid duplicate search boxes on mobile
      if (inp) inp.style.display = 'none';
      innerRow.style.justifyContent = 'flex-end';
      _query = outerInp.value || '';
      rerenderListOnly();
      if (!outerInp._ddCdxBound) {
        outerInp._ddCdxBound = true;
        outerInp.addEventListener('input', function () {
          _query = outerInp.value || '';
          rerenderListOnly();
        });
        var clearBtn = outerInp.parentNode ? outerInp.parentNode.querySelector('button') : null;
        if (clearBtn) {
          clearBtn.addEventListener('click', function () {
            setTimeout(function () {
              _query = outerInp.value || '';
              rerenderListOnly();
            }, 0);
          });
        }
      }
    } else if (inp) {
      inp.oninput = function () {
        _query = inp.value || '';
        rerenderListOnly();
      };
    }

    return data;
  }

  var api = {
    collectCodexData: collectCodexData,
    filterCodexItems: filterCodexItems,
    buildCodexListHtml: buildCodexListHtml,
    buildCodexShellHtml: buildCodexShellHtml,
    mountCodex: mountCodex,
  };

  root.DDCodexBrowser = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  // Defer-safe self-bootstrap when loaded after applyLanguageUI()
  if (typeof document !== 'undefined') {
    var boot = function () {
      var bodyEl = document.getElementById('glossaryBody');
      if (bodyEl && !bodyEl.querySelector('#ddCodexBrowser')) {
        mountCodex(null, root.__DD_LANG__ === 'en' ? 'en' : 'zh');
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      setTimeout(boot, 0);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
