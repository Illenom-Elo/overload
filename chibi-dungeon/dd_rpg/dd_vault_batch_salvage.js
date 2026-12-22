/* ============================================================================
   M5_R51: Blacksmith Vault Batch-Salvage & Rarity Quick-Filter
   - Safe deterministic batch-salvage of spare Common/Rare/Epic vault items
     into Gold + Forge Ore with automatic protection for Legendary/Mythic,
     Class Relics, Infused Sets, and Enhanced Crafted items.
   - Renders #ddVaultSalvageBar right above #vaultGrid in #secBlacksmith.
   - Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
   ============================================================================ */
(function (global) {
  'use strict';

  var TIER_ORDER = { common: 1, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythic: 5 };
  var SALVAGE_TABLE = {
    common:   { gold: 25,  ore: 1 },
    uncommon: { gold: 30,  ore: 1 },
    rare:     { gold: 55,  ore: 2 },
    epic:     { gold: 110, ore: 4 },
  };

  function isProtectedItem(it) {
    if (!it) return true;
    var r = String(it.rarity || 'common').toLowerCase();
    if (r === 'legendary' || r === 'mythic') return true;
    if (it.isClassRelic || it.heroRestrict) return true;
    if (it.infusedSetId || it.corruptionId) return true;
    if (it.isCrafted && Number(it.enhanceLv || 0) >= 1) return true;
    return false;
  }

  function getItemSalvageValue(it) {
    if (!it || isProtectedItem(it)) return { gold: 0, ore: 0, eligible: false };
    var r = String(it.rarity || 'common').toLowerCase();
    var row = SALVAGE_TABLE[r];
    if (!row) return { gold: 0, ore: 0, eligible: false };
    return { gold: row.gold, ore: row.ore, eligible: true };
  }

  function previewBatchSalvage(G, eqById, maxTier) {
    var out = { count: 0, goldGain: 0, oreGain: 0, indices: [], protectedSkipped: 0 };
    if (!G || !Array.isArray(G.vault) || !eqById) return out;
    var maxOrd = TIER_ORDER[String(maxTier || 'rare').toLowerCase()] || 2;
    if (maxOrd > 3) maxOrd = 3; // Never allow legendary/mythic batch salvage

    for (var i = 0; i < G.vault.length; i++) {
      var it = eqById[G.vault[i]];
      if (!it) continue;
      if (isProtectedItem(it)) {
        out.protectedSkipped++;
        continue;
      }
      var ord = TIER_ORDER[String(it.rarity || 'common').toLowerCase()] || 99;
      if (ord <= maxOrd) {
        var val = getItemSalvageValue(it);
        if (val.eligible) {
          out.count++;
          out.goldGain += val.gold;
          out.oreGain += val.ore;
          out.indices.push(i);
        }
      }
    }
    return out;
  }

  function executeBatchSalvage(G, eqById, maxTier) {
    var prev = previewBatchSalvage(G, eqById, maxTier);
    if (!prev.count) return { count: 0, goldGain: 0, oreGain: 0 };
    for (var k = prev.indices.length - 1; k >= 0; k--) {
      G.vault.splice(prev.indices[k], 1);
    }
    G.gold = (G.gold || 0) + prev.goldGain;
    G.forgeOre = (G.forgeOre || 0) + prev.oreGain;
    return { count: prev.count, goldGain: prev.goldGain, oreGain: prev.oreGain };
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddVaultSalvageStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddVaultSalvageStyle';
    st.textContent =
      '#ddVaultSalvageBar{margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:rgba(24,18,44,0.92);border:1.5px solid rgba(167,139,250,0.42);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}' +
      '#ddVaultSalvageBar .dd-vs-info{flex:1 1 220px;min-width:0;font-size:12px;color:#e9d5ff;line-height:1.4;}' +
      '#ddVaultSalvageBar .dd-vs-sub{font-size:11px;color:#c4b5fd;margin-top:2px;}' +
      '#ddVaultSalvageBar .dd-vs-ctrl{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}' +
      '#ddVaultSalvageBar select{min-height:44px;padding:6px 10px;border-radius:10px;background:#1a1333;color:#fef3c7;border:1.5px solid rgba(251,191,36,0.5);font-size:12px;font-weight:700;}' +
      '#ddVaultSalvageBar #btnBatchSalvageVault{min-height:44px;min-width:132px;padding:6px 14px;border-radius:10px;font-size:12.5px;font-weight:800;cursor:pointer;border:1.5px solid #fbbf24;background:linear-gradient(180deg,#6d4a1b,#472d0e);color:#fef08a;white-space:nowrap;}' +
      '#ddVaultSalvageBar #btnBatchSalvageVault:disabled{opacity:0.45;cursor:not-allowed;}';
    document.head.appendChild(st);
  }

  function renderVaultSalvageBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('vaultGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var eqById = o.eqById || global.DD_EQUIP_BY_ID || {};
    var isEn = Boolean((G && G.lang === 'en') || ((!G || !G.lang) && global.__DD_LANG__ === 'en'));
    var tier = global._ddSalvageMaxTier || 'rare';

    var bar = document.getElementById('ddVaultSalvageBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddVaultSalvageBar';
      grid.parentNode.insertBefore(bar, grid);
    }
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-live', 'polite');
    bar.setAttribute('aria-label', isEn ? 'Batch salvage spare vault gear' : '仓库闲置装备一键批量分解');

    var prev = previewBatchSalvage(G, eqById, tier);
    bar.dataset.salvageCount = String(prev.count);
    bar.innerHTML =
      '<div class="dd-vs-info">' +
        '<div><b>♻️ ' + (isEn ? 'Batch Salvage Spare Gear' : '仓库一键批量分解') + '</b> · ' +
          (prev.count > 0
            ? (isEn
                ? ('<b>' + prev.count + '</b> items → <b style="color:#fde047">+' + prev.goldGain + 'G</b> & <b style="color:#7dd3fc">+' + prev.oreGain + ' Ore</b>')
                : ('可分解 <b style="color:#fde047">' + prev.count + ' 件</b> → <b style="color:#fde047">+' + prev.goldGain + 'G</b> · <b style="color:#7dd3fc">+' + prev.oreGain + ' 精铁</b>'))
            : (isEn ? 'No eligible spare items in this tier' : '当前档位暂无可分解闲置装备')) +
        '</div>' +
        '<div class="dd-vs-sub">🔒 ' + (isEn ? 'Auto-protected: Legendary/Mythic, Class Relics, Infused & Enhanced gear' : '自动锁定保护：传说/神话、专属遗物、注灵与已强化装备（绝不误拆）') + '</div>' +
      '</div>' +
      '<div class="dd-vs-ctrl">' +
        '<select id="ddSalvageTierSel" aria-label="' + (isEn ? 'Salvage Tier' : '分解品质档位') + '">' +
          '<option value="common"' + (tier === 'common' ? ' selected' : '') + '>' + (isEn ? 'Common only' : '仅分解普通装') + '</option>' +
          '<option value="rare"' + (tier === 'rare' ? ' selected' : '') + '>' + (isEn ? 'Rare & below' : '稀有及以下') + '</option>' +
          '<option value="epic"' + (tier === 'epic' ? ' selected' : '') + '>' + (isEn ? 'Epic & below' : '史诗及以下') + '</option>' +
        '</select>' +
        '<button type="button" id="btnBatchSalvageVault" aria-label="' + (isEn ? ('Batch salvage ' + prev.count + ' spare items') : ('一键批量分解 ' + prev.count + ' 件闲置装备')) + '"' + (prev.count > 0 ? '' : ' disabled') + '>' +
          (isEn ? ('♻️ Salvage (' + prev.count + ')') : ('♻️ 一键分解 (' + prev.count + ')')) +
        '</button>' +
      '</div>';

    var sel = document.getElementById('ddSalvageTierSel');
    if (sel) {
      sel.onchange = function () {
        global._ddSalvageMaxTier = sel.value;
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.65 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        renderVaultSalvageBar(G, o);
      };
    }
    var btn = document.getElementById('btnBatchSalvageVault');
    if (btn) {
      btn.onclick = function () {
        var runSalvage = function () {
          var res = executeBatchSalvage(G, eqById, global._ddSalvageMaxTier || 'rare');
          if (res && res.count > 0) {
            try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('chest_coin', { gainScale: 0.82 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          }
          if (typeof o.onSalvaged === 'function') o.onSalvaged(res);
        };
        if (typeof global.openConfirmModal === 'function') {
          global.openConfirmModal(
            isEn ? '♻️ Confirm Batch Vault Salvage?' : '♻️ 确认批量分解仓库低阶装备？',
            isEn ? ('Salvage ' + prev.count + ' unprotected low-tier items for +' + prev.goldGain + 'G and +' + prev.oreGain + ' Ore?') : ('即将批量分解 ' + prev.count + ' 件未保护装备，预计获得 +' + prev.goldGain + '🪙 与 +' + prev.oreGain + ' 精铁，确认执行？'),
            runSalvage
          );
        } else {
          runSalvage();
        }
      };
    }
    if (typeof window !== 'undefined' && window.addEventListener && !global.__ddVaultSalvageLangBound) {
      global.__ddVaultSalvageLangBound = true;
      window.addEventListener('dd:lang-changed', function () {
        if (document.getElementById('vaultGrid')) {
          renderVaultSalvageBar((global.DDAppState && global.DDAppState.G) || G, o);
        }
      });
    }
    return prev;
  }

  global.DDVaultBatchSalvage = {
    isProtectedItem: isProtectedItem,
    getItemSalvageValue: getItemSalvageValue,
    previewBatchSalvage: previewBatchSalvage,
    executeBatchSalvage: executeBatchSalvage,
    renderVaultSalvageBar: renderVaultSalvageBar,
  };
})(typeof window !== 'undefined' ? window : globalThis);
