(function (global) {
  'use strict';

  // M4_R86: 75/75 Base Skill Transition Sweep (0 abolished-bar remnants, 0 pure generic skills)
  //       + 4 Battlefield Primitives Distinct WebAudio SFX & Tiered Callout Juice Bridge.

  function _isEn() {
    try {
      if (global && global.__DD_TEST_LANG__) return global.__DD_TEST_LANG__ === 'en';
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.__DD_LANG === 'string' && global.__DD_LANG) return /^en/i.test(global.__DD_LANG);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined') {
        if (document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
        const btn = document.getElementById('btnLangHamlet');
        if (btn && /中文|ZH/i.test(btn.textContent || '')) return true;
      }
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  const PRIMITIVE_SFX_SPECS = {
    tile_deploy: {
      event: 'combat:tile_zone_deployed',
      tier: 'medium',
      icon: '🗺️',
      labelZh: '地形格展开',
      labelEn: 'Tile Zone Deployed',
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
      labelEn: 'Tile Zone Triggered',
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
      labelEn: 'Stance Shift',
      tones: [
        { type: 'sine', f0: 280, f1: 620, dur: 0.11, gain: 0.12, delay: 0 },
        { type: 'square', f0: 740, f1: 880, dur: 0.06, gain: 0.07, delay: 0.09 },
      ],
    },
    bomb_plant: {
      event: 'combat:bomb_planted',
      tier: 'medium',
      icon: '[雷]',
      labelZh: '埋设倒计时雷',
      labelEn: 'Timed Bomb Planted',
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
      labelEn: 'Timed Bomb Detonated',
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
      labelEn: 'Unit Link Forged',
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
      desc: '发出震耳龙吼，为全队提升护甲、伤害并减压，同时铺设2回合龙威地形。',
      primitiveHook: 'tileZone+bombDetonate',
    },
    grk_4: {
      heroId: 'grok_vamp',
      desc: '消耗自身10%生命发动狂斩并获得反击架势，与目标建立2回合血契链接。',
      primitiveHook: 'unitLink+sacrifice',
    },
    glm_1: {
      heroId: 'glm_fox',
      primitiveHook: 'delayedBomb',
    },
    mmx_3: {
      heroId: 'minimax_conch',
      primitiveHook: 'stanceMorph',
    },
    lla_4: {
      heroId: 'llama_alpaca',
      desc: '赋予队友32%伤害加成与12%暴击并建立血咒链接，施放后自身前移1格。',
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
          if (p.desc) sk.desc = p.desc;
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
        label: _isEn() ? 'Searing Dragon Zone' : '灼热龙威格',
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
          label: _isEn() ? 'Blood-Pact Riposte Link' : '血契反击链',
          icon: '🩸',
          ratio: 0.35,
          dur: 2,
        });
        return { skillId: 'grk_4', kind: 'unit_link', hpPaid: cost, link };
      }
      return { skillId: 'grk_4', kind: 'sacrifice_only', hpPaid: cost };
    }


    if (skill.id === 'glm_1' && target && target.side === 'enemy' && !target.dead) {
      const bomb = bp.plantDelayedBomb(state, target, {
        id: 'foxfire_thesis_bomb',
        label: _isEn() ? 'Foxfire Thesis Hex' : '狐火延时咒',
        icon: '',
        turns: 2,
        baseDmg: 4,
        elem: 'burn',
      });
      return { skillId: 'glm_1', kind: 'delayed_bomb', bomb };
    }

    if (skill.id === 'mmx_3') {
      const st = bp.setUnitStance(state, actor, 'forte_allegro');
      return { skillId: 'mmx_3', kind: 'stance_morph', stance: st.stance };
    }

    if (skill.id === 'lla_4') {
      if (target && target.uid !== actor.uid) {
        const link = bp.createUnitLink(state, actor, target, {
          kind: 'guard_share',
          label: _isEn() ? 'Blood-Curse Infusion Link' : '血咒灌注链',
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
    // Unified production path: route directly into DDAudioSfx 3-layer dark-crypt acoustic engine
    if (!audioCtxOverride && global && global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
      global.DDAudioSfx.playSfx(cueKey);
      return true;
    }
    const ctx = audioCtxOverride || null;
    if (!ctx || typeof ctx.createOscillator !== 'function' || typeof ctx.createGain !== 'function') {
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('audio:play', { cue: `primitive_${cueKey}`, tier: spec.tier });
      }
      return true;
    }
    // Explicit mock audioCtxOverride path preserved for unit tests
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
    const title = _isEn() ? (spec.labelEn || spec.labelZh) : spec.labelZh;
    return {
      cueKey,
      tier: spec.tier,
      icon: spec.icon,
      title,
      detail,
      text: detail ? `${spec.icon} ${title} · ${detail}` : `${spec.icon} ${title}`,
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
