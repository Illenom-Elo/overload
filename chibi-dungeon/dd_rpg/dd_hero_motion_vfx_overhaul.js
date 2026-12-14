(function (global) {
  'use strict';

  // M4_R91: 15/15 Independent Hero Attack @keyframes Trajectories (strict 0.00px drift & mobile ground-anchored)
  //       + Upgraded Large-Scale Pure-GPU VFX for 15 Heroes, 4 Battlefield Primitives, and Stage-2 Ultimate Awakenings
  //       (ZERO backdrop-filter, transform/opacity GPU-only, bounded DOM lifecycle).

  const HERO_MOTION_SPECS = {
    ds_whale: {
      kfName: 'ddHeroAtk_ds_whale', durMs: 460, labelZh: '重盾顶推砸浪', vfxColor: '#38bdf8', vfxSizePx: 108,
      keyframes: '@keyframes ddHeroAtk_ds_whale{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}24%{transform:translate3d(-7px,2px,0) scale(0.96,1.04) rotate(-5deg)}54%{transform:translate3d(24px,0,0) scale(1.08,0.95) rotate(6deg)}78%{transform:translate3d(8px,0,0) scale(1.02) rotate(1deg)}}',
    },
    gpt_dragon: {
      kfName: 'ddHeroAtk_gpt_dragon', durMs: 520, labelZh: '升空俯冲砸地', vfxColor: '#fb923c', vfxSizePx: 118,
      keyframes: '@keyframes ddHeroAtk_gpt_dragon{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}28%{transform:translate3d(-4px,-30px,0) scale(1.08) rotate(-12deg)}58%{transform:translate3d(26px,4px,0) scale(1.12,0.90) rotate(14deg)}80%{transform:translate3d(10px,-3px,0) scale(1.03) rotate(3deg)}}',
    },
    claude_flame: {
      kfName: 'ddHeroAtk_claude_flame', durMs: 480, labelZh: '圣剑高举天降裁决', vfxColor: '#facc15', vfxSizePx: 114,
      keyframes: '@keyframes ddHeroAtk_claude_flame{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}30%{transform:translate3d(-2px,-14px,0) scale(1.06) rotate(-8deg)}56%{transform:translate3d(18px,2px,0) scale(1.10,0.94) rotate(10deg)}82%{transform:translate3d(6px,0,0) scale(1.02) rotate(2deg)}}',
    },
    gemini_cat: {
      kfName: 'ddHeroAtk_gemini_cat', durMs: 400, labelZh: '双影瞬闪二段斩', vfxColor: '#c084fc', vfxSizePx: 104,
      keyframes: '@keyframes ddHeroAtk_gemini_cat{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg);opacity:1}25%{transform:translate3d(32px,-6px,0) scale(1.08,0.92) rotate(8deg);opacity:0.75}52%{transform:translate3d(-6px,-4px,0) scale(0.95) rotate(-6deg);opacity:0.95}74%{transform:translate3d(22px,-2px,0) scale(1.06) rotate(5deg);opacity:1}}',
    },
    grok_vamp: {
      kfName: 'ddHeroAtk_grok_vamp', durMs: 430, labelZh: '猩红蝠影低掠', vfxColor: '#f43f5e', vfxSizePx: 110,
      keyframes: '@keyframes ddHeroAtk_grok_vamp{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}22%{transform:translate3d(-6px,3px,0) scale(1.05,0.90) rotate(-10deg)}55%{transform:translate3d(28px,2px,0) scale(1.12,0.92) rotate(11deg)}80%{transform:translate3d(9px,-2px,0) scale(1.02) rotate(2deg)}}',
    },
    sd_seed: {
      kfName: 'ddHeroAtk_sd_seed', durMs: 440, labelZh: '孢子跃播抛射', vfxColor: '#4ade80', vfxSizePx: 102,
      keyframes: '@keyframes ddHeroAtk_sd_seed{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}32%{transform:translate3d(6px,-16px,0) scale(0.94,1.08) rotate(-7deg)}60%{transform:translate3d(14px,-4px,0) scale(1.08,0.94) rotate(8deg)}84%{transform:translate3d(4px,1px,0) scale(1.02,0.98) rotate(0deg)}}',
    },
    minimax_conch: {
      kfName: 'ddHeroAtk_minimax_conch', durMs: 470, labelZh: '音浪旋身扩散', vfxColor: '#2dd4bf', vfxSizePx: 112,
      keyframes: '@keyframes ddHeroAtk_minimax_conch{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}28%{transform:translate3d(-8px,-6px,0) scale(1.04) rotate(-9deg)}58%{transform:translate3d(16px,-4px,0) scale(1.12) rotate(9deg)}82%{transform:translate3d(5px,0,0) scale(1.04) rotate(2deg)}}',
    },
    kimi_moon: {
      kfName: 'ddHeroAtk_kimi_moon', durMs: 420, labelZh: '月下后撤狙击', vfxColor: '#818cf8', vfxSizePx: 106,
      keyframes: '@keyframes ddHeroAtk_kimi_moon{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}26%{transform:translate3d(-18px,-6px,0) scale(0.98,1.04) rotate(-6deg)}54%{transform:translate3d(-22px,-2px,0) scale(1.05,0.96) rotate(-10deg)}80%{transform:translate3d(-6px,0,0) scale(1.01) rotate(-2deg)}}',
    },
    glm_fox: {
      kfName: 'ddHeroAtk_glm_fox', durMs: 430, labelZh: '旋身狐火连甩', vfxColor: '#f97316', vfxSizePx: 108,
      keyframes: '@keyframes ddHeroAtk_glm_fox{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}28%{transform:translate3d(-5px,-12px,0) scale(1.04) rotate(14deg)}58%{transform:translate3d(20px,-4px,0) scale(1.08) rotate(-12deg)}82%{transform:translate3d(6px,0,0) scale(1.02) rotate(3deg)}}',
    },
    wenxin_antique: {
      kfName: 'ddHeroAtk_wenxin_antique', durMs: 490, labelZh: '碎瓷震地重击', vfxColor: '#60a5fa', vfxSizePx: 112,
      keyframes: '@keyframes ddHeroAtk_wenxin_antique{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}30%{transform:translate3d(-3px,-10px,0) scale(0.96,1.06) rotate(-6deg)}56%{transform:translate3d(16px,5px,0) scale(1.12,0.88) rotate(9deg)}80%{transform:translate3d(6px,1px,0) scale(1.03,0.97) rotate(2deg)}}',
    },
    longcat_hunter: {
      kfName: 'ddHeroAtk_longcat_hunter', durMs: 390, labelZh: '猎刃疾扑撕扯', vfxColor: '#fb7185', vfxSizePx: 106,
      keyframes: '@keyframes ddHeroAtk_longcat_hunter{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}22%{transform:translate3d(-8px,2px,0) scale(1.08,0.90) rotate(-4deg)}50%{transform:translate3d(30px,-4px,0) scale(1.16,0.90) rotate(7deg)}78%{transform:translate3d(12px,0,0) scale(1.04) rotate(2deg)}}',
    },
    llama_alpaca: {
      kfName: 'ddHeroAtk_llama_alpaca', durMs: 450, labelZh: '契约冲撞顶角', vfxColor: '#a78bfa', vfxSizePx: 108,
      keyframes: '@keyframes ddHeroAtk_llama_alpaca{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}26%{transform:translate3d(-10px,1px,0) scale(0.94,1.06) rotate(-9deg)}54%{transform:translate3d(26px,0,0) scale(1.10,0.94) rotate(11deg)}80%{transform:translate3d(8px,-2px,0) scale(1.02) rotate(2deg)}}',
    },
    mimo_jester: {
      kfName: 'ddHeroAtk_mimo_jester', durMs: 460, labelZh: '兔娘翻滚跃击', vfxColor: '#f472b6', vfxSizePx: 106,
      keyframes: '@keyframes ddHeroAtk_mimo_jester{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}35%{transform:translate3d(8px,-24px,0) scale(1.04) rotate(180deg)}66%{transform:translate3d(22px,2px,0) scale(1.08,0.92) rotate(360deg)}86%{transform:translate3d(6px,0,0) scale(1.02) rotate(360deg)}}',
    },
    mistral_baguette: {
      kfName: 'ddHeroAtk_mistral_baguette', durMs: 370, labelZh: '法棍疾刺回撤', vfxColor: '#fde047', vfxSizePx: 104,
      keyframes: '@keyframes ddHeroAtk_mistral_baguette{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}34%{transform:translate3d(34px,-2px,0) scale(1.14,0.92) rotate(6deg)}66%{transform:translate3d(-10px,0,0) scale(0.96,1.04) rotate(-5deg)}86%{transform:translate3d(-3px,0,0) scale(1.00) rotate(-1deg)}}',
    },
    qwen_summon: {
      kfName: 'ddHeroAtk_qwen_summon', durMs: 470, labelZh: '灵阵挥杖号令', vfxColor: '#34d399', vfxSizePx: 114,
      keyframes: '@keyframes ddHeroAtk_qwen_summon{0%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}30%{transform:translate3d(0,-12px,0) scale(1.06) rotate(-5deg)}60%{transform:translate3d(10px,-8px,0) scale(1.10) rotate(7deg)}84%{transform:translate3d(3px,-2px,0) scale(1.02) rotate(1deg)}}',
    },
  };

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
      return `${s.keyframes}\n.dd-hero-atk-${id}{animation:${s.kfName} ${s.durMs}ms cubic-bezier(0.22,1,0.36,1) both;will-change:transform;}`;
    });
    return heroRules.join('\n') + '\n' + PRIMITIVE_VFX_CSS;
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

  function triggerHeroAttackMotion(el, heroId) {
    const spec = getHeroMotionSpec(heroId);
    if (!el || !spec || !el.classList) return false;
    const cls = `dd-hero-atk-${heroId}`;
    el.classList.remove(cls); if (el && el.style) el.style.transform = '';
    el.classList.add(cls);
    return { cls, kfName: spec.kfName, durMs: spec.durMs, labelZh: spec.labelZh };
  }

  const api = {
    HERO_MOTION_SPECS,
    PRIMITIVE_VFX_CSS,
    buildMotionAndVfxCss,
    injectMotionAndVfxStyles,
    getHeroMotionSpec,
    triggerHeroAttackMotion,
  };

  if (typeof document !== 'undefined') {
    injectMotionAndVfxStyles(document);
  }

  global.DDHeroMotionVfxOverhaul = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
