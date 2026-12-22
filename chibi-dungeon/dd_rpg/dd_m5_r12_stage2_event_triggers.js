/* ============================================================================
 * M5_R12 — Phase 2 Deepening: True Event-Driven Stage-2 Conditional Triggers
 * Upgrades cast-time simplified Stage-2 conditional rules in dd_evo_stage2_runtime.js
 * into real DDEvents listeners (combat:reaction, combat:stance_changed,
 * combat:bomb_detonated, combat:unit_displaced, combat:dodge, combat:sig_mechanic,
 * combat:hit) with re-entrancy guards and real battlefield/unit state settlement.
 * Zero new dead event names; strictly reuses existing emitted combat events.
 * ============================================================================ */
(function (global) {
  'use strict';

  function isEnLang(opts) {
    if (opts && typeof opts.forceEn === 'boolean') return opts.forceEn;
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && global.DDLang && typeof global.DDLang.getLang === 'function') {
        const lg = global.DDLang.getLang();
        if (lg) return /^en/i.test(String(lg));
      }
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.__DD_LANG === 'string' && global.__DD_LANG) return /^en/i.test(global.__DD_LANG);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) {
        return /^en/i.test(document.documentElement.lang);
      }
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  let wired = false;
  let reentryDepth = 0;
  const MAX_REENTRY = 2;

  function getActiveState(payload) {
    if (payload && payload.state && Array.isArray(payload.state.heroes)) return payload.state;
    if (global && global.DDAppState && global.DDAppState.combat) return global.DDAppState.combat;
    return null;
  }

  function getHeroStage2Rule(hero) {
    if (!hero || hero.dead || hero.hp <= 0) return null;
    const evo = global && global.DDSkillEvolution;
    if (!evo || typeof evo.resolveHeroKit !== 'function') return null;
    const kit = evo.resolveHeroKit(hero);
    if (!kit || !kit.spec || !kit.spec.rule || kit.stage < 2) return null;
    return kit.spec.rule;
  }

  function livingEnemies(state) {
    return (state && Array.isArray(state.enemies)) ? state.enemies.filter((e) => e && !e.dead && e.hp > 0) : [];
  }

  function livingHeroes(state) {
    return (state && Array.isArray(state.heroes)) ? state.heroes.filter((h) => h && !h.dead && h.hp > 0) : [];
  }

  function detonateAllEnemyBombs(state, heroes, reasonLabel) {
    const bp = global && global.DDBattlefieldPrimitives;
    let count = 0;
    for (const e of livingEnemies(state)) {
      if (!Array.isArray(e.delayedBombs) || !e.delayedBombs.length) continue;
      const bombs = e.delayedBombs.splice(0, e.delayedBombs.length);
      for (const b of bombs) {
        const dmg = Math.max(4, Number(b.baseDmg || 12));
        e.hp = Math.max(0, (e.hp || 0) - dmg);
        if (e.hp <= 0) e.dead = true;
        count++;
        if (Array.isArray(state.log)) state.log.push(isEnLang() ? `⚡ [Stage-2 Trigger · ${reasonLabel}] ${b.label || 'Fuse Bomb'} detonated early on ${e.en_name || e.name || e.id} for ${dmg} DMG` : `⚡ [二阶事件触发·${reasonLabel}] ${b.label || '延时雷'}提前引爆，对${e.name || e.id}造成${dmg}点伤害`);
      }
      if (bp && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('combat:bomb_detonated', { state, target: e, count: bombs.length, reason: reasonLabel });
      }
    }
    return count;
  }

  function runGuarded(fn) {
    if (reentryDepth >= MAX_REENTRY) return 0;
    reentryDepth++;
    try { return fn(); } finally { reentryDepth--; }
  }

  function handleReactionEvent(payload) {
    return runGuarded(() => {
      const state = getActiveState(payload);
      if (!state) return 0;
      let fired = 0;
      for (const h of livingHeroes(state)) {
        const rule = getHeroStage2Rule(h);
        if (!rule) continue;
        if (rule.detonateOnReaction) {
          fired += detonateAllEnemyBombs(state, [h], isEnLang() ? 'Reaction Detonation' : '元素反应引爆');
        }
        if (rule.refreshTileOnReaction && state.tileZones && state.tileZones.enemy) {
          for (const rk of Object.keys(state.tileZones.enemy)) {
            const z = state.tileZones.enemy[rk];
            if (z) { z.dur = (z.dur || 1) + 1; fired++; }
          }
        }
      }
      return fired;
    });
  }

  function handleStanceChangedEvent(payload) {
    return runGuarded(() => {
      const state = getActiveState(payload);
      if (!state) return 0;
      const actor = payload && payload.unit;
      let fired = 0;
      for (const h of livingHeroes(state)) {
        if (actor && actor.uid && actor.uid !== h.uid) continue;
        const rule = getHeroStage2Rule(h);
        if (!rule) continue;
        if (rule.detonateOnStanceSwap) {
          fired += detonateAllEnemyBombs(state, [h], isEnLang() ? 'Stance Swap Detonation' : '形态切换引爆');
        }
        if (rule.triggerAllTileZonesOnSwap && state.tileZones && state.tileZones.enemy) {
          for (const e of livingEnemies(state)) {
            if (state.tileZones.enemy[e.rank]) {
              e.hp = Math.max(0, (e.hp || 0) - 8);
              if (e.hp <= 0) e.dead = true;
              fired++;
            }
          }
        }
      }
      return fired;
    });
  }

  function handleBombDetonatedEvent(payload) {
    return runGuarded(() => {
      const state = getActiveState(payload);
      if (!state) return 0;
      const bp = global && global.DDBattlefieldPrimitives;
      let fired = 0;
      for (const h of livingHeroes(state)) {
        const rule = getHeroStage2Rule(h);
        if (!rule) continue;
        if (rule.blindBacklineOnDetonate) {
          for (const e of livingEnemies(state)) {
            if ((e.rank || 1) >= 3) { e.blind = Math.max(e.blind || 0, 1); fired++; }
          }
        }
        if (rule.drainTorchOnDetonate) {
          state.torch = Math.max(0, (state.torch || 50) - Number(rule.drainTorchOnDetonate || 10));
          fired++;
        }
        if (rule.relieveTeamStressOnDetonate) {
          const amt = Number(rule.relieveTeamStressOnDetonate || 12);
          for (const ally of livingHeroes(state)) {
            ally.stress = Math.max(0, (ally.stress || 0) - Math.ceil(amt / 2));
          }
          fired++;
        }
        if (rule.stunAdjOnDetonate && payload && payload.target) {
          const rk = payload.target.rank || 1;
          for (const e of livingEnemies(state)) {
            if (Math.abs((e.rank || 1) - rk) <= 1) { e.stun = Math.max(e.stun || 0, 1); fired++; }
          }
        }
        if (rule.magmaPersistOnDetonate && bp && typeof bp.deployTileZone === 'function' && payload && payload.target) {
          bp.deployTileZone(state, 'enemy', payload.target.rank || 1, 'magma_strip', 1, h);
          fired++;
        }
        if (rule.foxfireSpreadsOnDetonate && bp && typeof bp.plantDelayedBomb === 'function' && payload && payload.target) {
          const adj = livingEnemies(state).find((e) => e.uid !== payload.target.uid);
          if (adj) {
            bp.plantDelayedBomb(state, adj, { id: 'foxfire_spread', label: isEnLang() ? 'Secondary Foxfire' : '次生狐火', icon: '🦊', turns: 1, baseDmg: 10, elem: 'burn' });
            fired++;
          }
        }
      }
      return fired;
    });
  }

  function handleDisplacedEvent(payload) {
    return runGuarded(() => {
      const state = getActiveState(payload);
      if (!state) return 0;
      const target = payload && (payload.target || payload.unit);
      if (!target || target.side !== 'enemy') return 0;
      let fired = 0;
      for (const h of livingHeroes(state)) {
        const rule = getHeroStage2Rule(h);
        if (!rule) continue;
        if (rule.rootOnPull) {
          target.rooted = Math.max(target.rooted || 0, Number(rule.rootOnPull) || 1);
          fired++;
        }
        if (rule.shatterProtOnWallHit && (target.rank || 1) >= 4) {
          target.prot = 0;
          fired++;
        }
        if (rule.detonateOnPush && Array.isArray(target.delayedBombs) && target.delayedBombs.length) {
          fired += detonateAllEnemyBombs(state, [h], isEnLang() ? 'Knockback Detonation' : '推拉撞击引爆');
        }
      }
      return fired;
    });
  }

  function handleHitEvent(payload) {
    return runGuarded(() => {
      const state = getActiveState(payload);
      if (!state) return 0;
      const target = payload && payload.target;
      const killed = Boolean(target && (target.dead || target.hp <= 0));
      if (!killed) return 0;
      const bp = global && global.DDBattlefieldPrimitives;
      let fired = 0;
      for (const h of livingHeroes(state)) {
        const rule = getHeroStage2Rule(h);
        if (!rule) continue;
        if (rule.bombChainReplantOnKill && bp && typeof bp.plantDelayedBomb === 'function') {
          const next = livingEnemies(state)[0];
          if (next) {
            bp.plantDelayedBomb(state, next, { id: 'chain_replant_bomb', label: isEnLang() ? 'Chained Ember Core' : '续埋余烬核', icon: '💥', turns: 1, baseDmg: 12, elem: 'burn' });
            fired++;
          }
        }
        if (rule.refundHpOnKillPct) {
          const heal = Math.max(1, Math.round((h.maxHp || 80) * Number(rule.refundHpOnKillPct || 0.3)));
          h.hp = Math.min(h.maxHp || 80, (h.hp || 0) + heal);
          fired++;
        }
        if (rule.torchBurnRefundOnKill) {
          state.torch = Math.min(100, (state.torch || 50) + Number(rule.torchBurnRefundOnKill || 20));
          fired++;
        }
      }
      return fired;
    });
  }

  function handleSigMechanicEvent(payload) {
    return runGuarded(() => {
      const state = getActiveState(payload);
      if (!state) return 0;
      if (!payload || (payload.kind !== 'summon' && payload.kind !== 'overclock')) return 0;
      let fired = 0;
      for (const h of livingHeroes(state)) {
        const rule = getHeroStage2Rule(h);
        if (rule && rule.detonateOnAllySummonAct) {
          fired += detonateAllEnemyBombs(state, [h], isEnLang() ? 'Hive Summon Detonation' : '蜂巢召唤协同引爆');
        }
      }
      return fired;
    });
  }

  function handleDodgeEvent(payload) {
    return runGuarded(() => {
      const state = getActiveState(payload);
      if (!state) return 0;
      const attacker = payload && payload.attacker;
      if (!attacker || attacker.side !== 'enemy') return 0;
      let fired = 0;
      for (const h of livingHeroes(state)) {
        const rule = getHeroStage2Rule(h);
        if (rule && rule.enemyMissTriggersCounter) {
          attacker.hp = Math.max(0, (attacker.hp || 0) - 10);
          if (attacker.hp <= 0) attacker.dead = true;
          fired++;
        }
      }
      return fired;
    });
  }

  function wireStage2EventTriggers() {
    if (wired) return true;
    const ev = global && global.DDEvents;
    if (!ev || typeof ev.on !== 'function') return false;
    wired = true;
    global.DDEvents.on('combat:reaction', handleReactionEvent);
    global.DDEvents.on('combat:stance_changed', handleStanceChangedEvent);
    global.DDEvents.on('combat:bomb_detonated', handleBombDetonatedEvent);
    global.DDEvents.on('combat:unit_displaced', handleDisplacedEvent);
    global.DDEvents.on('combat:hit', handleHitEvent);
    global.DDEvents.on('combat:sig_mechanic', handleSigMechanicEvent);
    global.DDEvents.on('combat:dodge', handleDodgeEvent);
    return true;
  }

  const api = {
    wireStage2EventTriggers,
    handleReactionEvent,
    handleStanceChangedEvent,
    handleBombDetonatedEvent,
    handleDisplacedEvent,
    handleHitEvent,
    handleSigMechanicEvent,
    handleDodgeEvent,
  };

  if (global) {
    global.DDM5Stage2EventTriggers = api;
    wireStage2EventTriggers();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
