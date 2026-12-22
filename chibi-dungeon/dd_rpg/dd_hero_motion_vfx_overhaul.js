(function (global) {
  'use strict';

  // M6_MOTION_ART_OVERHAUL: 12-Hero + Enemy Archetype 4-Beat Attack Choreography
  // (anticipation -> squash & stretch strike -> follow-through -> 100% grounded 0.00px transform reset <= 800ms)
  // + Pure-GPU Primitive VFX (ZERO backdrop-filter, transform/opacity GPU-only, bounded DOM lifecycle).

  const HERO_MOTION_SPECS = {
    // --- Heavy / Dragon / Tank Archetype (rear-back tremor -> heavy slam squash -> grounded settle) ---
    ds_whale: {
      archetype: 'heavy', kfName: 'ddHeroAtk_ds_whale', durMs: 480, labelZh: '重盾顶推砸浪', vfxColor: '#38bdf8', vfxSizePx: 108,
      keyframes: '@keyframes ddHeroAtk_ds_whale{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}22%{transform:translate3d(-9px,3px,0) scale(1.06,0.92) rotate(-6deg)}52%{transform:translate3d(26px,2px,0) scale(1.12,0.88) rotate(7deg)}78%{transform:translate3d(7px,-1px,0) scale(0.99,1.02) rotate(1deg)}}',
    },
    gpt_dragon: {
      archetype: 'heavy', kfName: 'ddHeroAtk_gpt_dragon', durMs: 520, labelZh: '升空俯冲砸地', vfxColor: '#fb923c', vfxSizePx: 118,
      keyframes: '@keyframes ddHeroAtk_gpt_dragon{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}24%{transform:translate3d(-6px,-26px,0) scale(0.94,1.10) rotate(-11deg)}56%{transform:translate3d(28px,5px,0) scale(1.15,0.86) rotate(13deg)}80%{transform:translate3d(9px,-2px,0) scale(1.02,0.98) rotate(2deg)}}',
    },
    // --- Melee Dash Archetype (crouch wind-up -> squash-stretch lunge/flicker -> elastic recoil) ---
    mistral_baguette: {
      archetype: 'melee', kfName: 'ddHeroAtk_mistral_baguette', durMs: 400, labelZh: '法棍疾刺回撤', vfxColor: '#fde047', vfxSizePx: 104,
      keyframes: '@keyframes ddHeroAtk_mistral_baguette{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}18%{transform:translate3d(-8px,4px,0) scale(1.08,0.88) rotate(-7deg)}46%{transform:translate3d(34px,-3px,0) scale(1.16,0.88) rotate(8deg)}74%{transform:translate3d(-8px,0,0) scale(0.96,1.04) rotate(-4deg)}}',
    },
    gemini_cat: {
      archetype: 'melee', kfName: 'ddHeroAtk_gemini_cat', durMs: 420, labelZh: '双影瞬闪二段斩', vfxColor: '#c084fc', vfxSizePx: 104,
      keyframes: '@keyframes ddHeroAtk_gemini_cat{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg);opacity:1}16%{transform:translate3d(-7px,4px,0) scale(1.07,0.89) rotate(-6deg);opacity:0.92}38%{transform:translate3d(32px,-6px,0) scale(1.14,0.89) rotate(9deg);opacity:0.74}62%{transform:translate3d(-4px,-3px,0) scale(0.96,1.04) rotate(-5deg);opacity:0.96}80%{transform:translate3d(20px,-2px,0) scale(1.06,0.95) rotate(4deg);opacity:1}}',
    },
    grok_vamp: {
      archetype: 'melee', kfName: 'ddHeroAtk_grok_vamp', durMs: 440, labelZh: '猩红蝠影低掠', vfxColor: '#f43f5e', vfxSizePx: 110,
      keyframes: '@keyframes ddHeroAtk_grok_vamp{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}20%{transform:translate3d(-9px,4px,0) scale(1.08,0.88) rotate(-10deg)}52%{transform:translate3d(30px,2px,0) scale(1.15,0.89) rotate(12deg)}78%{transform:translate3d(8px,-2px,0) scale(0.99,1.02) rotate(2deg)}}',
    },
    kimi_moon: {
      archetype: 'melee', kfName: 'ddHeroAtk_kimi_moon', durMs: 430, labelZh: '月下弧光突撤', vfxColor: '#818cf8', vfxSizePx: 106,
      keyframes: '@keyframes ddHeroAtk_kimi_moon{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}22%{transform:translate3d(-12px,3px,0) scale(1.05,0.92) rotate(-7deg)}50%{transform:translate3d(24px,-8px,0) scale(1.13,0.90) rotate(8deg)}78%{transform:translate3d(-10px,0,0) scale(0.98,1.03) rotate(-3deg)}}',
    },
    // --- Mage / Summoner / Support Archetype (levitation charge glow -> rhythmic cast pulse -> float settle) ---
    claude_flame: {
      archetype: 'caster', kfName: 'ddHeroAtk_claude_flame', durMs: 480, labelZh: '圣焰浮空裁决', vfxColor: '#facc15', vfxSizePx: 114,
      keyframes: '@keyframes ddHeroAtk_claude_flame{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}28%{transform:translate3d(-2px,-16px,0) scale(0.96,1.08) rotate(-7deg)}56%{transform:translate3d(16px,-6px,0) scale(1.10,0.94) rotate(9deg)}82%{transform:translate3d(4px,-2px,0) scale(1.02,0.99) rotate(2deg)}}',
    },
    qwen_summon: {
      archetype: 'caster', kfName: 'ddHeroAtk_qwen_summon', durMs: 470, labelZh: '灵阵挥杖号令', vfxColor: '#34d399', vfxSizePx: 114,
      keyframes: '@keyframes ddHeroAtk_qwen_summon{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}28%{transform:translate3d(0,-14px,0) scale(0.97,1.07) rotate(-6deg)}58%{transform:translate3d(12px,-9px,0) scale(1.09,0.95) rotate(8deg)}84%{transform:translate3d(3px,-2px,0) scale(1.01,1.00) rotate(1deg)}}',
    },
    glm_fox: {
      archetype: 'caster', kfName: 'ddHeroAtk_glm_fox', durMs: 440, labelZh: '旋身狐火连甩', vfxColor: '#f97316', vfxSizePx: 108,
      keyframes: '@keyframes ddHeroAtk_glm_fox{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}26%{transform:translate3d(-5px,-14px,0) scale(0.97,1.06) rotate(13deg)}56%{transform:translate3d(18px,-5px,0) scale(1.09,0.94) rotate(-11deg)}82%{transform:translate3d(5px,-1px,0) scale(1.02,0.99) rotate(2deg)}}',
    },
    minimax_conch: {
      archetype: 'caster', kfName: 'ddHeroAtk_minimax_conch', durMs: 470, labelZh: '音浪旋身扩散', vfxColor: '#2dd4bf', vfxSizePx: 112,
      keyframes: '@keyframes ddHeroAtk_minimax_conch{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}26%{transform:translate3d(-7px,-10px,0) scale(0.98,1.05) rotate(-9deg)}56%{transform:translate3d(15px,-5px,0) scale(1.11,0.94) rotate(9deg)}82%{transform:translate3d(4px,-1px,0) scale(1.02,0.99) rotate(2deg)}}',
    },
    mimo_jester: {
      archetype: 'caster', kfName: 'ddHeroAtk_mimo_jester', durMs: 460, labelZh: '兔娘翻滚跃击', vfxColor: '#f472b6', vfxSizePx: 106,
      keyframes: '@keyframes ddHeroAtk_mimo_jester{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}22%{transform:translate3d(-5px,4px,0) scale(1.06,0.90) rotate(-10deg)}52%{transform:translate3d(16px,-22px,0) scale(1.04,1.04) rotate(180deg)}78%{transform:translate3d(20px,2px,0) scale(1.08,0.92) rotate(360deg)}}',
    },
    llama_alpaca: {
      archetype: 'heavy', kfName: 'ddHeroAtk_llama_alpaca', durMs: 450, labelZh: '契约冲撞顶角', vfxColor: '#a78bfa', vfxSizePx: 108,
      keyframes: '@keyframes ddHeroAtk_llama_alpaca{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}24%{transform:translate3d(-10px,2px,0) scale(0.94,1.06) rotate(-9deg)}54%{transform:translate3d(26px,0,0) scale(1.12,0.91) rotate(11deg)}80%{transform:translate3d(7px,-2px,0) scale(1.02,0.99) rotate(2deg)}}',
    },
  };

  const ENEMY_MOTION_CSS = [
    '@keyframes ddEnemyAtk_lunge{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}20%{transform:translate3d(9px,3px,0) scale(1.06,0.90) rotate(6deg)}52%{transform:translate3d(-26px,-2px,0) scale(1.13,0.90) rotate(-8deg)}80%{transform:translate3d(-6px,0,0) scale(0.99,1.02) rotate(-2deg)}}',
    '@keyframes ddEnemyAtk_heavy{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}26%{transform:translate3d(10px,-14px,0) scale(0.95,1.08) rotate(9deg)}56%{transform:translate3d(-28px,4px,0) scale(1.15,0.86) rotate(-11deg)}82%{transform:translate3d(-7px,-1px,0) scale(1.02,0.98) rotate(-2deg)}}',
    '@keyframes ddEnemyAtk_boss{0%,100%{transform:translate3d(0,0,0) scale(1,1) rotate(0deg)}24%{transform:translate3d(12px,-22px,0) scale(0.94,1.12) rotate(10deg)}54%{transform:translate3d(-32px,6px,0) scale(1.18,0.84) rotate(-13deg)}80%{transform:translate3d(-8px,-2px,0) scale(1.03,0.97) rotate(-3deg)}}',
    '.dd-enemy-atk-lunge{animation:ddEnemyAtk_lunge 420ms cubic-bezier(0.22,1,0.36,1) both;will-change:transform;}',
    '.dd-enemy-atk-heavy{animation:ddEnemyAtk_heavy 480ms cubic-bezier(0.22,1,0.36,1) both;will-change:transform;}',
    '.dd-enemy-atk-boss{animation:ddEnemyAtk_boss 520ms cubic-bezier(0.22,1,0.36,1) both;will-change:transform;}',
  ].join('\n');

  const PRIMITIVE_VFX_CSS = [
    '@keyframes ddPrimTileWave{0%{opacity:0.92;transform:translate3d(-50%,-50%,0) scale(0.45)}65%{opacity:0.74;transform:translate3d(-50%,-50%,0) scale(1.02)}100%{opacity:0;transform:translate3d(-50%,-50%,0) scale(1.15)}}',
    '@keyframes ddPrimLinkBeam{0%{opacity:0;transform:scaleX(0.15)}25%{opacity:0.92;transform:scaleX(1)}80%{opacity:0.75;transform:scaleX(1)}100%{opacity:0;transform:scaleX(1.05)}}',
    '@keyframes ddPrimStanceFlash{0%{opacity:0;transform:translate3d(-50%,-50%,0) scale(0.6) rotate(-15deg)}35%{opacity:0.95;transform:translate3d(-50%,-50%,0) scale(1.18) rotate(8deg)}100%{opacity:0;transform:translate3d(-50%,-50%,0) scale(1.36) rotate(22deg)}}',
    '@keyframes ddPrimBombBlast{0%{opacity:1;transform:translate3d(-50%,-50%,0) scale(0.25)}40%{opacity:0.95;transform:translate3d(-50%,-50%,0) scale(1.35)}100%{opacity:0;transform:translate3d(-50%,-50%,0) scale(1.75)}}',
    '@keyframes ddStage2AwakenBurst{0%{opacity:0;transform:translate3d(-50%,-50%,0) scale(0.45)}30%{opacity:0.92;transform:translate3d(-50%,-50%,0) scale(1.02)}100%{opacity:0;transform:translate3d(-50%,-50%,0) scale(1.16)}}',
    '.dd-r91-vfx-layer{position:absolute;pointer-events:none;will-change:transform,opacity;z-index:28;border-radius:50%;}',
    '.dd-r91-tile-wave{width:112px;height:34px;border-radius:50%;border:2px solid #f97316;box-shadow:0 0 14px rgba(249,115,22,0.55);animation:ddPrimTileWave 480ms ease-out forwards;}',
    '.dd-r91-link-beam{position:absolute;height:4px;border-radius:999px;pointer-events:none;will-change:transform,opacity;z-index:27;background:linear-gradient(90deg,#f43f5e,#fde047,#38bdf8);box-shadow:0 0 14px rgba(244,63,94,0.7);animation:ddPrimLinkBeam 560ms ease-out forwards;}',
    '.dd-r91-stance-flash{width:104px;height:104px;background:radial-gradient(circle,rgba(250,204,21,0.75) 0%,rgba(192,132,252,0.35) 55%,transparent 75%);animation:ddPrimStanceFlash 460ms ease-out forwards;}',
    '.dd-r91-bomb-blast{width:128px;height:128px;background:radial-gradient(circle,rgba(254,240,138,0.95) 0%,rgba(251,146,60,0.75) 45%,rgba(220,38,38,0.35) 70%,transparent 82%);animation:ddPrimBombBlast 520ms cubic-bezier(0.16,1,0.3,1) forwards;}',
    '.dd-r91-stage2-burst{width:124px;height:38px;border-radius:50%;border:2px solid #fde047;background:radial-gradient(ellipse at center,rgba(254,249,195,0.72) 0%,rgba(250,204,21,0.34) 50%,transparent 76%);box-shadow:0 0 14px rgba(250,204,21,0.48);animation:ddStage2AwakenBurst 640ms cubic-bezier(0.22,1,0.36,1) forwards;}',
  ].join('\n');

  function buildMotionAndVfxCss() {
    const heroRules = Object.keys(HERO_MOTION_SPECS).map(function (id) {
      const s = HERO_MOTION_SPECS[id];
      return `${s.keyframes}\n.dd-unit.dd-hero-atk-${id},.dd-hero-atk-${id}{animation:${s.kfName} ${s.durMs}ms cubic-bezier(0.22,1,0.36,1) both;will-change:transform;}`;
    });
    return heroRules.join('\n') + '\n' + ENEMY_MOTION_CSS + '\n' + PRIMITIVE_VFX_CSS;
  }

  function injectMotionAndVfxStyles(doc) {
    const d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d || !d.head || d.getElementById('dd-r91-motion-vfx-style')) return false;
    const style = d.createElement('style');
    style.id = 'dd-r91-motion-vfx-style';
    style.textContent = buildMotionAndVfxCss();
    d.head.appendChild(style);
    return true;
  }

  function getHeroMotionSpec(heroId) {
    return (heroId && HERO_MOTION_SPECS[heroId]) || null;
  }

  function _scheduleTransformZeroReset(el, cls, durMs) {
    if (!el || !el.classList) return;
    if (el._ddM6MotionTimer) { clearTimeout(el._ddM6MotionTimer); el._ddM6MotionTimer = null; }
    const resetMs = Math.min(740, Math.max(240, (durMs || 460) + 120));
    el._ddM6MotionTimer = setTimeout(function () {
      el._ddM6MotionTimer = null;
      try {
        el.classList.remove(cls);
        if (el.style) el.style.transform = '';
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }, resetMs);
  }

  function triggerHeroAttackMotion(el, heroId) {
    const spec = getHeroMotionSpec(heroId);
    if (!el || !spec || !el.classList) return false;
    const cls = `dd-hero-atk-${heroId}`;
    el.classList.remove(cls); if (el && el.style) el.style.transform = '';
    void el.offsetWidth;
    el.classList.add(cls);
    _scheduleTransformZeroReset(el, cls, spec.durMs);
    return { cls, kfName: spec.kfName, durMs: spec.durMs, archetype: spec.archetype, labelZh: spec.labelZh };
  }

  function triggerEnemyAttackMotion(el, isBoss, isHeavy) {
    if (!el || !el.classList) return false;
    const cls = isBoss ? 'dd-enemy-atk-boss' : (isHeavy ? 'dd-enemy-atk-heavy' : 'dd-enemy-atk-lunge');
    const durMs = isBoss ? 520 : (isHeavy ? 480 : 420);
    el.classList.remove('dd-enemy-atk-lunge', 'dd-enemy-atk-heavy', 'dd-enemy-atk-boss');
    if (el.style) el.style.transform = '';
    void el.offsetWidth;
    el.classList.add(cls);
    _scheduleTransformZeroReset(el, cls, durMs);
    return { cls, durMs };
  }

  const api = {
    HERO_MOTION_SPECS,
    ENEMY_MOTION_CSS,
    PRIMITIVE_VFX_CSS,
    buildMotionAndVfxCss,
    injectMotionAndVfxStyles,
    getHeroMotionSpec,
    triggerHeroAttackMotion,
    triggerEnemyAttackMotion,
  };

  if (typeof document !== 'undefined') {
    injectMotionAndVfxStyles(document);
  }

  global.DDHeroMotionVfxOverhaul = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
