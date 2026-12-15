(function (global) {
  'use strict';

  // M4_R86: 75/75 Base Skill Transition Sweep (0 abolished-bar remnants, 0 pure generic skills)
  //       + 4 Battlefield Primitives Distinct WebAudio SFX & Tiered Callout Juice Bridge.

  const PRIMITIVE_SFX_SPECS = {
    tile_deploy: {
      event: 'combat:tile_zone_deployed',
      tier: 'medium',
      icon: '🗺️',
      labelZh: '地形格展开',
      tones: [
        { type: 'triangle', f0: 210, f1: 315, dur: 0.14, gain: 0.14, delay: 0 },
        { type: 'sine', f0: 420, f1: 560, dur: 0.16, gain: 0.10, delay: 0.05 },
      ],
    },
    tile_trigger: {
      event: 'combat:tile_zone_triggered',
      tier: 'high',
      icon: '⚡',
      labelZh: '地形格触发',
      tones: [
        { type: 'sawtooth', f0: 320, f1: 680, dur: 0.12, gain: 0.11, delay: 0 },
        { type: 'triangle', f0: 150, f1: 95, dur: 0.18, gain: 0.14, delay: 0.03 },
      ],
    },
    stance_morph: {
      event: 'combat:stance_changed',
      tier: 'medium',
      icon: '🔄',
      labelZh: '形态切换',
      tones: [
        { type: 'sine', f0: 280, f1: 620, dur: 0.11, gain: 0.12, delay: 0 },
        { type: 'square', f0: 740, f1: 880, dur: 0.06, gain: 0.07, delay: 0.09 },
      ],
    },
    bomb_plant: {
      event: 'combat:bomb_planted',
      tier: 'medium',
      icon: '💣',
      labelZh: '埋设倒计时雷',
      tones: [
        { type: 'square', f0: 660, f1: 660, dur: 0.05, gain: 0.08, delay: 0 },
        { type: 'square', f0: 880, f1: 880, dur: 0.06, gain: 0.09, delay: 0.08 },
      ],
    },
    bomb_detonate: {
      event: 'combat:bomb_detonated',
      tier: 'burst',
      icon: '💥',
      labelZh: '定时雷引爆',
      tones: [
        { type: 'sawtooth', f0: 140, f1: 42, dur: 0.28, gain: 0.19, delay: 0 },
        { type: 'triangle', f0: 520, f1: 110, dur: 0.20, gain: 0.13, delay: 0.02 },
        { type: 'sine', f0: 90, f1: 35, dur: 0.30, gain: 0.16, delay: 0.04 },
      ],
    },
    link_forge: {
      event: 'combat:unit_link_created',
      tier: 'medium',
      icon: '🔗',
      labelZh: '单位连线缔结',
      tones: [
        { type: 'sine', f0: 392, f1: 587, dur: 0.15, gain: 0.11, delay: 0 },
        { type: 'triangle', f0: 587, f1: 784, dur: 0.18, gain: 0.09, delay: 0.06 },
      ],
    },
  };

  // Exact 4 residual transition / abolished-bar skills swept in M4_R86
  const SKILL_SWEEP_PATCHES = {
    gpt_4: {
      heroId: 'gpt_dragon',
      desc: '发出龙威咆哮，为全队提升护甲、增加伤害并减轻压力，同时展开2回合龙威地形。',
      primitiveHook: 'tileZone+bombDetonate',
    },
    grk_4: {
      heroId: 'grok_vamp',
      desc: '消耗自身10%生命发动高伤狂斩并获得反击架势，同时与目标建立2回合血契链接。',
      primitiveHook: 'unitLink+sacrifice',
    },
    sd_2: {
      heroId: 'sd_seed',
      desc: '向敌方后排2人施加剧毒并铺设2回合毒网格；目标同时带有冻结与感电时触发眩晕。',
      primitiveHook: 'tileZone+statusCombo',
    },
    lla_4: {
      heroId: 'llama_alpaca',
      desc: '赋予队友32%伤害加成与12%暴击率并建立血咒链接，施放后自身向前移动1格。',
      primitiveHook: 'unitLink+selfMove',
    },
  };

  function applyBaseSkillSweep(heroesArr) {
    const list = heroesArr || (global && global.DD_HEROES) || [];
    let patched = 0;
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      if (!h || !Array.isArray(h.skills)) continue;
      for (let j = 0; j < h.skills.length; j++) {
        const sk = h.skills[j];
        const p = sk && SKILL_SWEEP_PATCHES[sk.id];
        if (p && (!p.heroId || p.heroId === h.id)) {
          sk.desc = p.desc;
          sk.primitiveHook = p.primitiveHook;
          patched++;
        }
      }
    }
    return patched;
  }

  function executeSweptSkillPrimitive(state, actor, target, skill) {
    if (!state || !actor || !skill || !SKILL_SWEEP_PATCHES[skill.id]) return null;
    const bp = global && global.DDBattlefieldPrimitives;
    if (!bp) return null;

    if (skill.id === 'gpt_4') {
      const zone = bp.deployTileZone(state, 'hero', actor.rank || 1, {
        kind: 'dragon_roar_magma',
        label: '灼热龙威格',
        icon: '🐉',
        dur: 2,
        ownerUid: actor.uid,
        effect: { protBonus: 12, burnOnStep: 4 },
      });
      return { skillId: 'gpt_4', kind: 'tile_zone', zone };
    }

    if (skill.id === 'grk_4') {
      const cost = Math.max(1, Math.floor((actor.maxHp || 30) * 0.10));
      if ((actor.hp || 0) > cost + 1) actor.hp -= cost;
      const enemies = (state.enemies || []).filter(e => e && !e.dead && e.hp > 0);
      const linkTarget = target || enemies[0];
      if (linkTarget) {
        const link = bp.createUnitLink(state, actor, linkTarget, {
          kind: 'blood_siphon_transfer',
          label: '血契反击链',
          icon: '🩸',
          ratio: 0.35,
          dur: 2,
        });
        return { skillId: 'grk_4', kind: 'unit_link', hpPaid: cost, link };
      }
      return { skillId: 'grk_4', kind: 'sacrifice_only', hpPaid: cost };
    }

    if (skill.id === 'sd_2') {
      const rank = (target && target.rank) || 3;
      const zone = bp.deployTileZone(state, 'enemy', rank, {
        kind: 'neuro_toxin_web',
        label: '神经毒网格',
        icon: '🕸️',
        dur: 2,
        ownerUid: actor.uid,
        effect: { blightDmg: 3, slowSpd: 2 },
      });
      let comboStun = false;
      if (target && (target.freeze > 0 || target.shock > 0 || (target.dots || []).some(d => d.type === 'freeze' || d.type === 'shock'))) {
        target.stunned = true;
        comboStun = true;
      }
      return { skillId: 'sd_2', kind: 'tile_zone', zone, comboStun };
    }

    if (skill.id === 'lla_4') {
      if (target && target.uid !== actor.uid) {
        const link = bp.createUnitLink(state, actor, target, {
          kind: 'guard_share',
          label: '血咒灌注链',
          icon: '⛓️',
          ratio: 0.30,
          dur: 2,
        });
        return { skillId: 'lla_4', kind: 'unit_link', link };
      }
      return { skillId: 'lla_4', kind: 'self_only' };
    }
    return null;
  }

  function playPrimitiveSynth(cueKey, audioCtxOverride) {
    const spec = PRIMITIVE_SFX_SPECS[cueKey];
    if (!spec) return false;
    const ctx = audioCtxOverride || (global && global.DDAudioSfx && global.DDAudioSfx._ctx) || null;
    if (!ctx || typeof ctx.createOscillator !== 'function' || typeof ctx.createGain !== 'function') {
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('audio:play', { cue: `primitive_${cueKey}`, tier: spec.tier });
      }
      return true;
    }
    const now = ctx.currentTime || 0;
    for (let i = 0; i < spec.tones.length; i++) {
      const t = spec.tones[i];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = t.type;
      osc.frequency.setValueAtTime(t.f0, now + t.delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, t.f1), now + t.delay + t.dur);
      g.gain.setValueAtTime(t.gain, now + t.delay);
      g.gain.exponentialRampToValueAtTime(0.001, now + t.delay + t.dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + t.delay);
      osc.stop(now + t.delay + t.dur + 0.01);
    }
    return true;
  }

  function formatPrimitiveCallout(cueKey, payload) {
    const spec = PRIMITIVE_SFX_SPECS[cueKey];
    if (!spec) return null;
    const p = payload || {};
    let detail = '';
    if (global && global.DDM5PrimitivesHudAudio && typeof global.DDM5PrimitivesHudAudio.resolvePrimitiveDetailZh === 'function') {
      detail = global.DDM5PrimitivesHudAudio.resolvePrimitiveDetailZh(cueKey, p) || '';
    }
    if (!detail) {
      const raw = p.label || p.nameZh || (p.zone && p.zone.label) || (p.link && p.link.label) || (p.bomb && (p.bomb.label || p.bomb.nameZh)) || '';
      detail = (raw && !/^[a-z0-9_]+$/i.test(String(raw).trim())) ? String(raw) : '';
    }
    return {
      cueKey,
      tier: spec.tier,
      icon: spec.icon,
      title: spec.labelZh,
      detail,
      text: detail ? `${spec.icon} ${spec.labelZh} · ${detail}` : `${spec.icon} ${spec.labelZh}`,
    };
  }

  let _wired = false;
  function wirePrimitiveFeedback(eventsBus) {
    const bus = eventsBus || (global && global.DDEvents);
    if (!bus || typeof bus.on !== 'function' || _wired) return false;
    _wired = true;
    Object.keys(PRIMITIVE_SFX_SPECS).forEach(function (cueKey) {
      const spec = PRIMITIVE_SFX_SPECS[cueKey];
      bus.on(spec.event, function (payload) {
        playPrimitiveSynth(cueKey);
        const callout = formatPrimitiveCallout(cueKey, payload);
        if (callout && typeof bus.emit === 'function') {
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('ui:primitive_callout', callout); else bus.emit('ui:primitive_callout', callout);
        }
      });
    });
    return true;
  }

  if (global && Array.isArray(global.DD_HEROES)) {
    applyBaseSkillSweep(global.DD_HEROES);
  }
  if (global && global.DDEvents) {
    wirePrimitiveFeedback(global.DDEvents);
  }

  const api = {
    PRIMITIVE_SFX_SPECS,
    SKILL_SWEEP_PATCHES,
    applyBaseSkillSweep,
    executeSweptSkillPrimitive,
    playPrimitiveSynth,
    formatPrimitiveCallout,
    wirePrimitiveFeedback,
  };

  global.DDR86PrimitivesSfxSweep = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
