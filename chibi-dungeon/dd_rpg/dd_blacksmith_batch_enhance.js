/**
 * Overload: Chibi-Dungeon — M5_R61 Blacksmith One-Tap Hero Gear Batch-Enhance (+1 All) Bar
 * Mounts #ddBsBatchEnhanceBar inside #bsCraftPanel showing equipped crafted gear count,
 * eligible upgradeable items (< maxEnh), exact gold/ore/sacrifice preview, and a >=44px
 * 1-tap batch +1 enhance button using the exact enhanceSelectedSlot cost & persistence rules.
 * Zero MutationObserver, zero backdrop-filter, mobile-safe layout.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddBsBatchEnhanceStyles';
  var BAR_ID = 'ddBsBatchEnhanceBar';
  var BTN_ID = 'btnBsBatchEnhanceAll';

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
      '#' + BAR_ID + '{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;margin:8px 0;border-radius:9px;background:rgba(15,23,42,0.9);border:1px solid rgba(250,204,21,0.3);box-sizing:border-box;max-width:100%;}',
      '.dd-bs-be-info{display:flex;flex-wrap:wrap;align-items:center;gap:6px;flex:1 1 220px;min-width:0;max-width:100%;}',
      '.dd-bs-be-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:700;background:rgba(30,41,59,0.9);border:1px solid rgba(148,163,184,0.28);color:#e2e8f0;max-width:100%;white-space:normal;line-height:1.3;}',
      '.dd-bs-be-chip.gold{color:#fde047;border-color:rgba(250,204,21,0.45);}',
      '.dd-bs-be-chip.ok{color:#86efac;border-color:rgba(74,222,128,0.45);}',
      '.dd-bs-be-chip.warn{color:#fca5a5;border-color:rgba(248,113,113,0.45);}',
      '#' + BTN_ID + '{flex:0 0 auto;min-height:44px;padding:0 14px;border-radius:9px;border:1px solid rgba(250,204,21,0.55);background:linear-gradient(135deg,rgba(180,83,9,0.88),rgba(146,64,14,0.92));color:#fef08a;font-size:12.5px;font-weight:900;cursor:pointer;box-sizing:border-box;white-space:nowrap;}',
      '#' + BTN_ID + ':hover:not(:disabled){filter:brightness(1.12);}',
      '#' + BTN_ID + ':disabled{opacity:0.86;cursor:not-allowed;filter:none;}'
    ].join('');
    document.head.appendChild(st);
  }

  function countVaultMonsterDrops(vault, equipById) {
    var list = Array.isArray(vault) ? vault : [];
    var db = equipById || {};
    var cnt = 0;
    for (var i = 0; i < list.length; i++) {
      var it = db[list[i]];
      if (it && !it.isCrafted) cnt++;
    }
    return cnt;
  }

  function findFirstMonsterDropIdx(vault, equipById) {
    var list = Array.isArray(vault) ? vault : [];
    var db = equipById || {};
    for (var i = 0; i < list.length; i++) {
      var it = db[list[i]];
      if (it && !it.isCrafted) return i;
    }
    return -1;
  }

  function computeBatchEnhancePlan(gState, hero, equipById, maxEnh) {
    var g = gState || {};
    var h = hero || {};
    var db = equipById || (global && global.DD_EQUIP_BY_ID) || {};
    var cap = Math.min(5, Math.max(0, Number(maxEnh || 0)));
    var eqMap = (h && h.equipment && typeof h.equipment === 'object') ? h.equipment : {};
    var enhMap = (h && h.enhanceMap && typeof h.enhanceMap === 'object') ? h.enhanceMap : {};

    var craftedCount = 0;
    var candidates = [];
    var seenIds = {};
    var slots = Object.keys(eqMap);
    for (var i = 0; i < slots.length; i++) {
      var eqId = eqMap[slots[i]];
      if (!eqId || seenIds[eqId]) continue;
      seenIds[eqId] = true;
      var it = db[eqId];
      if (!it || !it.isCrafted) continue;
      craftedCount++;
      var curLv = Math.min(5, Math.max(0, Number(it.enhanceLv != null ? it.enhanceLv : (enhMap[it.id] || 0))));
      if (curLv < cap) {
        candidates.push({
          slot: slots[i],
          id: it.id,
          name: it.name || it.id,
          curLv: curLv,
          nextLv: curLv + 1,
          goldCost: 100 + curLv * 85,
          baseOreCost: curLv >= 2 ? (curLv - 1) * 4 : 0
        });
      }
    }

    // Upgrade lowest enhanceLv first for balanced power curve
    candidates.sort(function (a, b) {
      if (a.curLv !== b.curLv) return a.curLv - b.curLv;
      return String(a.slot).localeCompare(String(b.slot));
    });

    var remGold = Math.max(0, Number(g.gold || 0));
    var remOre = Math.max(0, Number(g.forgeOre || 0));
    var remDrops = countVaultMonsterDrops(g.vault, db);

    var affordable = [];
    var totalGold = 0;
    var totalOre = 0;
    var totalSac = 0;

    for (var ci = 0; ci < candidates.length; ci++) {
      var c = candidates[ci];
      var useFallback = remDrops <= 0;
      var oreNeed = c.baseOreCost + (useFallback ? 8 : 0);
      if (remGold >= c.goldCost && remOre >= oreNeed) {
        remGold -= c.goldCost;
        remOre -= oreNeed;
        if (!useFallback) {
          remDrops -= 1;
          totalSac += 1;
        }
        totalGold += c.goldCost;
        totalOre += oreNeed;
        affordable.push(Object.assign({}, c, { oreNeed: oreNeed, useFallback: useFallback }));
      }
    }

    return {
      maxEnh: cap,
      craftedCount: craftedCount,
      eligibleCount: candidates.length,
      affordableCount: affordable.length,
      totalGold: totalGold,
      totalOre: totalOre,
      totalSac: totalSac,
      affordable: affordable
    };
  }

  function executeBatchEnhance(gState, hero, equipById, maxEnh, getHeroMaxHpFn) {
    var plan = computeBatchEnhancePlan(gState, hero, equipById, maxEnh);
    if (!plan.affordableCount) return { upgraded: 0, totalGold: 0, totalOre: 0, totalSac: 0 };

    var g = gState;
    var db = equipById || (global && global.DD_EQUIP_BY_ID) || {};
    if (!hero.enhanceMap || typeof hero.enhanceMap !== 'object') hero.enhanceMap = {};

    var upgraded = 0;
    var spentGold = 0;
    var spentOre = 0;
    var spentSac = 0;

    for (var i = 0; i < plan.affordable.length; i++) {
      var step = plan.affordable[i];
      var it = db[step.id];
      if (!it || !it.isCrafted) continue;
      var curLv = Math.min(5, Math.max(0, Number(it.enhanceLv != null ? it.enhanceLv : (hero.enhanceMap[it.id] || 0))));
      if (curLv >= plan.maxEnh) continue;

      var goldCost = 100 + curLv * 85;
      var baseOre = curLv >= 2 ? (curLv - 1) * 4 : 0;
      var matIdx = findFirstMonsterDropIdx(g.vault, db);
      var useFallback = (matIdx === -1);
      var oreNeed = baseOre + (useFallback ? 8 : 0);

      if ((g.gold || 0) < goldCost || (g.forgeOre || 0) < oreNeed) break;

      if (!useFallback) {
        g.vault.splice(matIdx, 1);
        spentSac++;
      }
      g.gold -= goldCost;
      spentGold += goldCost;
      if (oreNeed > 0) {
        g.forgeOre = (g.forgeOre || 0) - oreNeed;
        spentOre += oreNeed;
      }

      it.enhanceLv = curLv + 1;
      hero.enhanceMap[it.id] = curLv + 1;
      if (Array.isArray(g.craftedItems)) {
        var ci = g.craftedItems.find(function (x) { return x && x.id === it.id; });
        if (ci) ci.enhanceLv = curLv + 1;
      }
      if (typeof getHeroMaxHpFn === 'function') {
        hero.hp = Math.min(getHeroMaxHpFn(hero), Number(hero.hp || 0) + 4);
      }
      upgraded++;
    }

    return { upgraded: upgraded, totalGold: spentGold, totalOre: spentOre, totalSac: spentSac };
  }

  function renderBarHtml(plan, isEn) {
    var en = !!isEn;
    var chips = [
      '<span class="dd-bs-be-chip">🔨 ' + (en
        ? ('Crafted ' + plan.craftedCount + ' · Upgradable ' + plan.eligibleCount + ' (Cap +' + plan.maxEnh + ')')
        : ('已穿镇锻 ' + plan.craftedCount + ' 件 · 可淬炼 ' + plan.eligibleCount + ' 件 (上限 +' + plan.maxEnh + ')')) + '</span>'
    ];

    if (plan.affordableCount > 0) {
      var costParts = [plan.totalGold + 'G'];
      if (plan.totalOre > 0) costParts.push(plan.totalOre + '⚒️');
      if (plan.totalSac > 0) costParts.push(plan.totalSac + (en ? ' Drop Mat' : ' 掉落素材'));
      chips.push('<span class="dd-bs-be-chip gold">💰 ' + (en ? 'Cost: ' : '合计：') + escHtml(costParts.join(' + ')) + '</span>');
    } else if (plan.craftedCount === 0) {
      chips.push('<span class="dd-bs-be-chip">' + (en ? 'Craft town gear to enable +1~+5 enhance' : '穿戴城镇打造的镇锻装备后可批量淬炼') + '</span>');
    } else if (plan.eligibleCount === 0) {
      chips.push('<span class="dd-bs-be-chip ok">' + (en ? ('✅ All crafted gear at +' + plan.maxEnh + ' cap') : ('✅ 全身镇锻已满当前上限 +' + plan.maxEnh)) + '</span>');
    } else {
      chips.push('<span class="dd-bs-be-chip warn">' + (en ? '⚠️ Insufficient Gold/Ore for +1' : '⚠️ 金币或精铁不足，暂无法批量强化') + '</span>');
    }

    var btnLabel = plan.affordableCount > 0
      ? (en ? ('⚡ Enhance All +1 (' + plan.affordableCount + ')') : ('⚡ 一键全套+1 (' + plan.affordableCount + '件)'))
      : (en ? '⚡ Enhance All +1' : '⚡ 一键全套+1');
    var btnAria = plan.affordableCount > 0
      ? (en ? ('Batch enhance ' + plan.affordableCount + ' crafted items +1') : ('一键批量强化 ' + plan.affordableCount + ' 件镇锻装备 +1'))
      : (en ? 'Batch enhance all crafted gear +1 (unavailable)' : '一键全套强化（当前不可用）');

    return (
      '<div class="dd-bs-be-info">' + chips.join('') + '</div>' +
      '<button type="button" id="' + BTN_ID + '" aria-label="' + escHtml(btnAria) + '" title="' + escHtml(btnAria) + '"' + (plan.affordableCount <= 0 ? ' disabled' : '') + '>' + escHtml(btnLabel) + '</button>'
    );
  }

  function mount(gState, hero, equipById, maxEnh, getHeroMaxHpFn, isEn, onAfterEnhance) {
    if (typeof document === 'undefined') return null;
    var panel = document.getElementById('bsCraftPanel');
    var body = document.getElementById('bsWorkbenchBody');
    if (!panel || !body || !body.parentNode) return null;
    injectStyles();

    var bar = document.getElementById(BAR_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = BAR_ID;
      panel.insertBefore(bar, body);
    }

    var plan = computeBatchEnhancePlan(gState, hero, equipById, maxEnh);
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', isEn ? 'Blacksmith batch enhance' : '铁匠批量强化');
    bar.innerHTML = renderBarHtml(plan, isEn);

    var btn = document.getElementById(BTN_ID);
    if (btn && plan.affordableCount > 0) {
      btn.onclick = function () {
        var res = executeBatchEnhance(gState, hero, equipById, maxEnh, getHeroMaxHpFn);
        try {
          if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
            if (res && res.upgraded > 0) global.DDAudioSfx.playSfx('equip', { gainScale: 0.86, pitchMul: 1.06 });
            else global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.6 });
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (typeof onAfterEnhance === 'function') onAfterEnhance(res);
      };
    }
    return plan;
  }

  global.DDBlacksmithBatchEnhance = {
    version: 'm5_r61',
    computeBatchEnhancePlan: computeBatchEnhancePlan,
    executeBatchEnhance: executeBatchEnhance,
    renderBarHtml: renderBarHtml,
    mount: mount
  };
})(typeof window !== 'undefined' ? window : globalThis);
