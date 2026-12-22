/* M5_R48: Squad Combat Power Readout & 1-Tap Full-Party Auto-Equip */
(function (global) {
  'use strict';

  const RARITY_SCORE = { mythic: 65, legendary: 48, epic: 34, rare: 22, uncommon: 12, common: 6 };

  function scoreItem(it, wornSets) {
    if (!it || typeof it !== 'object') return 0;
    const base = (RARITY_SCORE[it.rarity] || 6)
      + (it.isClassRelic ? 260 : 0)
      + (it.isCrafted ? 120 : 0)
      + ((it.enhanceLv || 0) * 18);
    const setBonus = (it.setId && wornSets && wornSets[it.setId]) ? wornSets[it.setId] * 16 : 0;
    return base + setBonus;
  }

  function computeHeroPower(hero, eqById, G) {
    if (!hero || typeof hero !== 'object') return 0;
    const lv = Math.max(0, Number(hero.level || 0));
    const sk = Math.max(1, Number(hero.skillLv || 1));
    let p = 100 + lv * 35 + (sk - 1) * 22;
    const eq = hero.equipment || {};
    const wornSets = {};
    Object.values(eq).forEach(function (id) {
      const it = id && eqById && eqById[id];
      if (it && it.setId) wornSets[it.setId] = (wornSets[it.setId] || 0) + 1;
    });
    Object.values(eq).forEach(function (id) {
      const it = id && eqById && eqById[id];
      if (it) p += scoreItem(it, wornSets);
    });
    if (G && global.DDAbyssPrestige && typeof global.DDAbyssPrestige.computeCombatBonuses === 'function') {
      const b = global.DDAbyssPrestige.computeCombatBonuses(G);
      p = Math.round(p * (1 + (b.dmgPct + b.maxHpPct) / 200));
    }
    return Math.round(p);
  }

  function computeSquadPower(G, eqById) {
    if (!G || !Array.isArray(G.partyUids) || !Array.isArray(G.roster)) return 0;
    return G.partyUids.reduce(function (sum, uid) {
      const h = G.roster.find(function (x) { return x && x.uid === uid; });
      return sum + (h ? computeHeroPower(h, eqById, G) : 0);
    }, 0);
  }

  function autoEquipFullParty(G, eqById, slots, canEquipFn) {
    if (!G || !Array.isArray(G.partyUids) || !Array.isArray(G.roster) || !Array.isArray(G.vault)) {
      return { ok: false, heroesUpdated: 0, slotsChanged: 0, powerBefore: 0, powerAfter: 0, powerDelta: 0 };
    }
    const powerBefore = computeSquadPower(G, eqById);
    let heroesUpdated = 0;
    let slotsChanged = 0;

    G.partyUids.forEach(function (uid) {
      const hero = G.roster.find(function (x) { return x && x.uid === uid; });
      if (!hero) return;
      if (!hero.equipment || typeof hero.equipment !== 'object') hero.equipment = {};
      const wornSets = {};
      Object.values(hero.equipment).forEach(function (id) {
        const it = id && eqById && eqById[id];
        if (it && it.setId) wornSets[it.setId] = (wornSets[it.setId] || 0) + 1;
      });
      let heroChanged = false;
      (slots || []).forEach(function (sl) {
        const slotId = typeof sl === 'string' ? sl : sl.id;
        const curId = hero.equipment[slotId] || null;
        const curIt = curId && eqById ? eqById[curId] : null;
        const curScore = curIt ? scoreItem(curIt, wornSets) : -1;
        let bestIdx = -1;
        let bestVal = curScore;
        for (let i = 0; i < G.vault.length; i++) {
          const it = eqById ? eqById[G.vault[i]] : null;
          if (!it) continue;
          if (it.heroRestrict && it.heroRestrict !== hero.id) continue;
          if (typeof canEquipFn === 'function' && !canEquipFn(it, slotId, hero.id)) continue;
          const val = scoreItem(it, wornSets);
          if (val > bestVal) {
            bestVal = val;
            bestIdx = i;
          }
        }
        if (bestIdx !== -1) {
          const picked = G.vault.splice(bestIdx, 1)[0];
          if (curId) {
            G.vault.push(curId);
            if (curIt && curIt.setId) wornSets[curIt.setId] = Math.max(0, (wornSets[curIt.setId] || 1) - 1);
          }
          hero.equipment[slotId] = picked;
          const pit = eqById ? eqById[picked] : null;
          if (pit && pit.setId) wornSets[pit.setId] = (wornSets[pit.setId] || 0) + 1;
          heroChanged = true;
          slotsChanged += 1;
        }
      });
      if (heroChanged) heroesUpdated += 1;
    });

    const powerAfter = computeSquadPower(G, eqById);
    return {
      ok: true,
      heroesUpdated: heroesUpdated,
      slotsChanged: slotsChanged,
      powerBefore: powerBefore,
      powerAfter: powerAfter,
      powerDelta: powerAfter - powerBefore,
    };
  }

  function renderExpeditionPowerBar(G, opts) {
    if (typeof document === 'undefined' || !G) return null;
    const sec = document.getElementById('secExpedition');
    if (!sec) return null;
    const eqById = (opts && opts.eqById) || global.DD_EQUIP_BY_ID || {};
    const slots = (opts && opts.slots) || global.DD_EQUIP_SLOTS || [];
    const canEquipFn = opts && opts.canEquipFn;

    let bar = document.getElementById('ddSquadPowerBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddSquadPowerBar';
      bar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:linear-gradient(135deg,#1d143a 0%,#120d26 100%);border:1.5px solid rgba(250,204,21,0.38);color:#f8fafc;';
      sec.insertBefore(bar, sec.firstChild);
    }

    const totalPower = computeSquadPower(G, eqById);
    const partyLen = Array.isArray(G.partyUids) ? G.partyUids.length : 0;
    const _en = (G && G.lang === 'en') || (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en');
    bar.innerHTML =
      '<div>' +
        '<div style="font-weight:900;font-size:13.5px;color:#fde047;">' + (_en ? ('⚔️ Active Squad Power: ' + totalPower) : ('⚔️ 当前出战小队综合战力：' + totalPower)) + '</div>' +
        '<div style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">' + (_en ? ('Party ' + partyLen + '/4 · Vault Gear: ' + ((G.vault && G.vault.length) || 0)) : ('已编队 ' + partyLen + '/4 人 · 仓库待分配装备 ' + ((G.vault && G.vault.length) || 0) + ' 件')) + '</div>' +
      '</div>' +
      '<button type="button" id="btnAutoEquipFullParty" class="q-btn q-btn-gold" style="min-height:44px;min-width:136px;font-size:12.5px;">' + (_en ? '⚡ Auto-Equip Party' : '⚡ 一键全队配装') + '</button>';

    const btn = document.getElementById('btnAutoEquipFullParty');
    if (btn) {
      btn.onclick = function () {
        const res = autoEquipFullParty(G, eqById, slots, canEquipFn);
        try {
          if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
            if (res && res.slotsChanged > 0) global.DDAudioSfx.playSfx('equip', { gainScale: 0.82 });
            else global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.78, gainScale: 0.55 });
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (opts && typeof opts.onApplied === 'function') opts.onApplied(res);
        renderExpeditionPowerBar(G, opts);
      };
    }
    return { totalPower: totalPower, partyLen: partyLen };
  }

  const api = {
    scoreItem: scoreItem,
    computeHeroPower: computeHeroPower,
    computeSquadPower: computeSquadPower,
    autoEquipFullParty: autoEquipFullParty,
    renderExpeditionPowerBar: renderExpeditionPowerBar,
  };

  global.DDSquadPowerGear = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
