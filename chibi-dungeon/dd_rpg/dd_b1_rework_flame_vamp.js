/* ============================================================================
 * dd_b1_rework_flame_vamp.js — M4_R79 B1 Hero Bar-Clone Demolition (Part 2)
 * Completely replaces the legacy "build counter -> spend counter" bars on:
 *   1) claude_flame (NO sunlitVow build-spend bar!):
 *      -> Global Torch Direct Trader:
 *         - cla_1 (焚书) / cla_4 (圣焰爆): directly spends global `state.torch`
 *           (-20 / -25 torch) for armor-ignoring Divine Smite (ignoreProt: true,
 *           bonus true damage + visible `solar_flare_tile` when torch >= 60).
 *         - cla_3 (燃血照) / cla_5 (暖炉盾): burns 10% own HP to ignite global
 *           `state.torch` (+30 torch, strips enemy stealth, relieves ally stress).
 *   2) grok_vamp (NO 0->3 bloodChalices build-spend bar!):
 *      -> Blood Tether Overdraft:
 *         - grk_3 (血幕宴) / grk_1 (恶语): binds Grok & target into a visible
 *           `blood_siphon_transfer` link (ratio 0.45, 2T) via DDBattlefieldPrimitives:
 *           target taking dmg heals Grok, Grok taking dmg transfers 45% to target!
 *         - grk_2 (燃血牙) / grk_5 (血杯爆): spends 12% own HP (high-wire overdraft)
 *           for low-HP execution (<= 45% HP triggers bonus bleed + instant siphon
 *           burst / `blood_clot_bomb` detonation), zero personal 0->3 counter bar!
 * ============================================================================ */
(function (global) {
  'use strict';

  function bp() {
    return (global && global.DDBattlefieldPrimitives) || null;
  }

  function clampTorch(v) {
    return Math.max(0, Math.min(100, Number(v) || 0));
  }

  function addDot(unit, type, dmg, dur) {
    if (!unit || unit.dead) return;
    if (!Array.isArray(unit.dots)) unit.dots = [];
    unit.dots.push({ type, dmg, dur });
  }

  function resolveFlameSkillRework(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'claude_flame' || !skill) return null;
    const prim = bp();
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    // Abolish legacy personal sunlitVow counter bar
    actor.sunlitVow = 0;

    if (typeof state.torch !== 'number') state.torch = 75;

    // Spend Global Torch for Armor-Ignoring Divine Smite
    if (sid === 'cla_1' || sid === 'cla_4') {
      const torchBefore = state.torch;
      const cost = sid === 'cla_4' ? 25 : 20;
      const spent = Math.min(state.torch, cost);
      state.torch = clampTorch(state.torch - spent);
      const trueDmg = spent >= 20 ? (sid === 'cla_4' ? 12 : 8) : 3;
      let tile = null;
      if (primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        primaryTarget.hp = Math.max(1, (primaryTarget.hp || 1) - trueDmg);
        addDot(primaryTarget, 'burn', 3, 2);
        if (prim && torchBefore >= 60) {
          tile = prim.deployTileZone(state, 'enemy', primaryTarget.rank || 1, {
            kind: 'solar_flare_tile',
            dur: 2,
            ownerUid: actor.uid,
            baseDmg: 6,
          });
        }
      }
      return {
        reworked: true,
        heroId: 'claude_flame',
        mode: 'torch_burn_smite',
        torchBefore,
        torchAfter: state.torch,
        torchSpent: spent,
        ignoreProt: true,
        trueDmg,
        tile,
      };
    }

    // Burn Own HP to Ignite Global Torch (+30) & Strip Stealth
    if (sid === 'cla_3' || sid === 'cla_5') {
      const hpCost = Math.max(1, Math.round((actor.maxHp || 80) * 0.10));
      actor.hp = Math.max(1, (actor.hp || 1) - hpCost);
      const torchBefore = state.torch;
      const gain = sid === 'cla_3' ? 30 : 20;
      state.torch = clampTorch(state.torch + gain);
      let revealed = 0;
      for (const e of (state.enemies || [])) {
        if (e && !e.dead && e.stealth) {
          e.stealth = 0;
          revealed++;
        }
      }
      for (const h of (state.heroes || [])) {
        if (h && !h.dead && typeof h.stress === 'number') {
          h.stress = Math.max(0, h.stress - 8);
        }
      }
      return {
        reworked: true,
        heroId: 'claude_flame',
        mode: 'blood_ignite_torch',
        hpCost,
        torchBefore,
        torchAfter: state.torch,
        revealed,
      };
    }

    return null;
  }

  function resolveVampSkillRework(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'grok_vamp' || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    // Abolish legacy 0->3 bloodChalices counter bar
    actor.bloodChalices = 0;

    // Bind Blood Tether Link (blood_siphon_transfer)
    if (sid === 'grk_3' || sid === 'grk_1') {
      if (!primaryTarget || primaryTarget.side !== 'enemy' || primaryTarget.dead) return null;
      const link = prim.createUnitLink(state, actor, primaryTarget, {
        kind: 'blood_siphon_transfer',
        label: '鲜血链接',
        icon: '🩸',
        ratio: 0.45,
        dur: 2,
      });
      addDot(primaryTarget, 'bleed', 3, 2);
      return {
        reworked: true,
        heroId: 'grok_vamp',
        mode: 'blood_tether_bind',
        link,
      };
    }

    // High-Wire Blood Overdraft & Low-HP Execution
    if (sid === 'grk_2' || sid === 'grk_5') {
      if (!primaryTarget || primaryTarget.side !== 'enemy' || primaryTarget.dead) return null;
      const hpCost = Math.max(1, Math.round((actor.maxHp || 80) * 0.12));
      actor.hp = Math.max(1, (actor.hp || 1) - hpCost);
      const hpRatio = (actor.hp || 1) / Math.max(1, actor.maxHp || 80);
      const lowHpExec = hpRatio <= 0.45;
      const bonusDmg = lowHpExec ? 14 : 7;
      primaryTarget.hp = Math.max(1, (primaryTarget.hp || 1) - bonusDmg);
      addDot(primaryTarget, 'bleed', lowHpExec ? 5 : 3, 2);

      // Trigger immediate blood tether siphon if linked
      const linkEvents = prim.resolveLinkOnDamage(state, primaryTarget, bonusDmg);
      let bomb = null;
      if (sid === 'grk_5') {
        bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'blood_clot_bomb',
          label: '凝血定时咒',
          icon: '🩸',
          turns: 1,
          baseDmg: 8,
          elem: 'bleed',
          detonateAllBleed: true,
        });
      }
      return {
        reworked: true,
        heroId: 'grok_vamp',
        mode: lowHpExec ? 'low_hp_blood_execute' : 'blood_overdraft_strike',
        hpCost,
        lowHpExec,
        bonusDmg,
        linkEvents,
        bomb,
      };
    }

    return null;
  }

  function getReworkedHudBadge(state, unit) {
    if (!unit) return null;
    if (unit.id === 'claude_flame') {
      const t = (state && typeof state.torch === 'number') ? state.torch : 75;
      return {
        heroId: 'claude_flame',
        key: 'torchTrader',
        label: t >= 60 ? ('☀️ 火把充裕(' + t + ')·可烧炬神罚') : ('🕯️ 火把偏暗(' + t + ')·宜燃血照亮'),
        tone: t >= 60 ? 'ready' : 'warn',
        isLegacyCounterBar: false,
      };
    }
    if (unit.id === 'grok_vamp') {
      const hasLink = !!(state && Array.isArray(state.links) &&
        state.links.some((l) => l && l.kind === 'blood_siphon_transfer' && l.srcUid === unit.uid));
      return {
        heroId: 'grok_vamp',
        key: 'bloodTetherStance',
        label: hasLink ? '🩸 鲜血链接中(共伤吸血)' : '🩸 待结鲜血链接',
        tone: hasLink ? 'alert' : 'neutral',
        isLegacyCounterBar: false,
      };
    }
    return null;
  }

  const api = {
    VERSION: 'm4_r79_b1_flame_vamp',
    resolveFlameSkillRework,
    resolveVampSkillRework,
    getReworkedHudBadge,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDB1ReworkFlameVamp = api;
})(typeof window !== 'undefined' ? window : globalThis);
