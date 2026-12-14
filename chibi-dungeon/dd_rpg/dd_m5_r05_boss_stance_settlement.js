(function (global) {
  'use strict';

  // M5_R05 (P0 De-Watering Continuation):
  // Real Combat Settlement for ALL 21 Stance Bosses' 26 primSpec parameters in dd_boss_unique_mechs_p1/p2.js
  // (zero dead JSON: torchDelta, stressAll, protBonus, slowAll, dmgBonus, bleedOnHit, burnOnHit, shockOnHit,
  //  thornsDmg, lifesteal, riposte, meleeImmune, freezeAll, selfHealPct, cdDelay, spdBonus, critBonus, accBonus,
  //  dodgeBonus, dmgReflect, actionsBonus, markBonus, pushOnHit, resistAll, selfBurn, shieldBreak).

  const SUPPORTED_STANCE_SPEC_KEYS = [
    'accBonus', 'actionsBonus', 'bleedOnHit', 'burnOnHit', 'cdDelay',
    'critBonus', 'dmgBonus', 'dmgReflect', 'dodgeBonus', 'freezeAll',
    'lifesteal', 'markBonus', 'meleeImmune', 'protBonus', 'pushOnHit',
    'resistAll', 'riposte', 'selfBurn', 'selfHealPct', 'shieldBreak',
    'shockOnHit', 'slowAll', 'spdBonus', 'stressAll', 'thornsDmg',
    'torchDelta',
  ];

  function living(arr) {
    return (arr || []).filter(u => u && !u.dead && (u.hp == null || u.hp > 0));
  }

  function addDot(u, type, dmg, dur) {
    if (!u || u.dead) return;
    if (!Array.isArray(u.dots)) u.dots = [];
    u.dots.push({ type, dmg, dur });
  }

  function applyBossStancePrimSpec(state, boss, primSpec) {
    if (!state || !boss || !primSpec) return null;
    const applied = [];
    const heroes = living(state.heroes);

    if (primSpec.torchDelta) {
      const _td = Math.max(-4, Math.min(10, Number(primSpec.torchDelta)));
      state.torch = Math.max(0, Math.min(100, (state.torch == null ? 75 : state.torch) + _td));
      applied.push('torchDelta');
    }
    if (primSpec.stressAll > 0) {
      if (!boss._m5StanceStressApplied) { const _stAdd = Math.max(1, Math.min(2, Math.round(Number(primSpec.stressAll) * 0.25))); heroes.forEach(h => { h.stress = Math.min(200, (h.stress || 0) + _stAdd); }); boss._m5StanceStressApplied = true; }
      applied.push('stressAll');
    }
    if (primSpec.slowAll > 0) {
      heroes.forEach(h => { h.spd = Math.max(0, (h.spd || 5) - Number(primSpec.slowAll)); });
      applied.push('slowAll');
    }
    if (primSpec.freezeAll > 0) {
      heroes.forEach(h => addDot(h, 'freeze', Number(primSpec.freezeAll), 2));
      applied.push('freezeAll');
    }
    if (primSpec.cdDelay > 0) {
      heroes.forEach(h => { h.cdDelay = (h.cdDelay || 0) + Number(primSpec.cdDelay); });
      applied.push('cdDelay');
    }
    if (primSpec.selfHealPct > 0) {
      boss._m5StanceHealCnt = (boss._m5StanceHealCnt || 0) + 1;
      if (boss._m5StanceHealCnt <= 0) {
        const heal = Math.max(1, Math.round((boss.maxHp || 200) * Math.min(0.06, Number(primSpec.selfHealPct))));
        boss.hp = Math.min(boss.maxHp || (boss.hp + heal), (boss.hp || 0) + heal);
      }
      applied.push('selfHealPct');
    }
    if (primSpec.protBonus > 0) { if (!boss._m5StanceProtApplied) { boss.prot = Math.min(52, (boss.prot || 0) + Math.min(3, Number(primSpec.protBonus))); boss._m5StanceProtApplied = true; } applied.push('protBonus'); }
    if (primSpec.dmgBonus > 0) { if (!boss._m5StanceDmgApplied) { boss.dmgModPct = Math.min(16, (boss.dmgModPct || 0) + Math.min(4, Number(primSpec.dmgBonus))); boss._m5StanceDmgApplied = true; } applied.push('dmgBonus'); }
    if (primSpec.spdBonus > 0) { if (!boss._m5StanceSpdApplied) { boss.spd = (boss.spd || 5) + Math.min(3, Number(primSpec.spdBonus)); boss._m5StanceSpdApplied = true; } applied.push('spdBonus'); }
    if (primSpec.critBonus > 0) { if (!boss._m5StanceCritApplied) { boss.crit = (boss.crit || 5) + Math.min(4, Number(primSpec.critBonus)); boss._m5StanceCritApplied = true; } applied.push('critBonus'); }
    if (primSpec.accBonus > 0) { if (!boss._m5StanceAccApplied) { boss.acc = (boss.acc || 85) + Math.min(10, Number(primSpec.accBonus)); boss._m5StanceAccApplied = true; } applied.push('accBonus'); }
    if (primSpec.dodgeBonus > 0) { if (!boss._m5StanceDodgeApplied) { boss.dodge = Math.min(40, (boss.dodge || 10) + Math.min(3, Number(primSpec.dodgeBonus))); boss._m5StanceDodgeApplied = true; } applied.push('dodgeBonus'); }
    if (primSpec.thornsDmg > 0) { if (!boss._m5StanceThornsApplied) { boss.thorns = (boss.thorns || 0) + Math.min(2, Number(primSpec.thornsDmg)); boss._m5StanceThornsApplied = true; } applied.push('thornsDmg'); }
    if (primSpec.lifesteal > 0) { boss.lifesteal = Math.max(boss.lifesteal || 0, Number(primSpec.lifesteal)); applied.push('lifesteal'); }
    if (primSpec.dmgReflect > 0) { boss.dmgReflect = Math.max(boss.dmgReflect || 0, Number(primSpec.dmgReflect)); applied.push('dmgReflect'); }
    if (primSpec.resistAll > 0) { boss.resistAllBonus = (boss.resistAllBonus || 0) + Number(primSpec.resistAll); applied.push('resistAll'); }
    if (primSpec.actionsBonus > 0) { if (!boss._m5StanceActApplied) { boss.actionsPerTurn = Math.min(2, (boss.actionsPerTurn || 1) + Math.min(1, Number(primSpec.actionsBonus))); boss._m5StanceActApplied = true; } applied.push('actionsBonus'); }
    if (primSpec.markBonus > 0) { boss.markBonusPct = (boss.markBonusPct || 0) + Number(primSpec.markBonus); applied.push('markBonus'); }
    if (primSpec.pushOnHit > 0) { boss.pushOnHit = Math.max(boss.pushOnHit || 0, Number(primSpec.pushOnHit)); applied.push('pushOnHit'); }
    if (primSpec.bleedOnHit > 0) { boss.bleedOnHit = Math.max(boss.bleedOnHit || 0, Number(primSpec.bleedOnHit)); applied.push('bleedOnHit'); }
    if (primSpec.burnOnHit > 0) { boss.burnOnHit = Math.max(boss.burnOnHit || 0, Number(primSpec.burnOnHit)); applied.push('burnOnHit'); }
    if (primSpec.shockOnHit > 0) { boss.shockOnHit = Math.max(boss.shockOnHit || 0, Number(primSpec.shockOnHit)); applied.push('shockOnHit'); }
    if (primSpec.riposte) { boss.riposte = Math.max(boss.riposte || 0, 2); applied.push('riposte'); }
    if (primSpec.meleeImmune) { boss.meleeImmuneTurns = Math.max(boss.meleeImmuneTurns || 0, 1); applied.push('meleeImmune'); }
    if (primSpec.shieldBreak) {
      boss.shieldBreakActive = true;
      heroes.forEach(h => { if (h.shield > 0) h.shield = Math.floor(h.shield * 0.5); });
      applied.push('shieldBreak');
    }
    if (primSpec.selfBurn > 0) { addDot(boss, 'burn', Number(primSpec.selfBurn), 2); applied.push('selfBurn'); }

    return { applied, count: applied.length };
  }

  function patchBossUniqueModules() {
    let patched = 0;
    const p1 = global && global.DDBossUniqueMechsP1;
    if (p1 && typeof p1.executeBossUniqueMechP1 === 'function' && !p1._m5r05Patched) {
      p1._m5r05Patched = true;
      const orig1 = p1.executeBossUniqueMechP1;
      p1.executeBossUniqueMechP1 = function (state, boss) {
        const res = orig1.call(p1, state, boss);
        const spec = boss && p1.BOSS_UNIQUE_MECHS_P1 && p1.BOSS_UNIQUE_MECHS_P1[boss.id];
        if (res && spec && spec.primitive === 'stance' && spec.primSpec) {
          res.stanceSettlement = applyBossStancePrimSpec(state, boss, spec.primSpec);
        }
        return res;
      };
      patched++;
    }

    const p2 = global && global.DDBossUniqueMechsP2;
    if (p2 && typeof p2.executeBossUniqueMechP2 === 'function' && !p2._m5r05Patched) {
      p2._m5r05Patched = true;
      const orig2 = p2.executeBossUniqueMechP2;
      p2.executeBossUniqueMechP2 = function (state, boss) {
        const res = orig2.call(p2, state, boss);
        const spec = boss && p2.BOSS_UNIQUE_MECHS_P2 && p2.BOSS_UNIQUE_MECHS_P2[boss.id];
        if (res && spec && spec.primitive === 'stance' && spec.primSpec) {
          res.stanceSettlement = applyBossStancePrimSpec(state, boss, spec.primSpec);
        }
        return res;
      };
      patched++;
    }
    return patched;
  }

  patchBossUniqueModules();

  const api = {
    SUPPORTED_STANCE_SPEC_KEYS,
    applyBossStancePrimSpec,
    patchBossUniqueModules,
  };

  global.DDM5R05BossStanceSettlement = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
