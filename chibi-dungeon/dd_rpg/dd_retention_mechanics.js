/* Overload Chibi-Dungeon — M13/W3-2 Competitor-Benchmarked High-Retention Mechanics
 * 1. Overload Resonance Chain (超载共振链): Elemental reaction & boss-counter combo cascade with anti-snowball cap.
 * 2. Weekly Abyssal Bounty Contracts (深渊悬赏契约): Deterministic weekly 3-choice risk-reward mutators.
 * Zero backdrop-filter, >=44px touch targets, full ZH/EN parity, colorblind-safe state labels, Node/VM & browser dual-compatible.
 */
(function (root) {
  'use strict';

  const SAVE_KEY = 'overload_dd_rpg_save_v1';

  const RESONANCE_CONFIG = {
    tier1Threshold: 2,      // 共鸣态: +6% reaction dmg, +3% crit
    cascadeThreshold: 5,    // 超载临界: triggers +18% cascade dmg & -5 stress to highest-stress living hero
    resetAfterCascade: 1,   // anti-snowball reset
    maxChain: 5,
    tier1ReactDmgPct: 6,
    tier1CritBonus: 3,
    cascadeDmgPct: 18,
    cascadeStressHeal: 5,
  };

  const ABYSSAL_BOUNTIES = [
    {
      id: 'bounty_lowlight_hunt',
      zh: '暗夜狩猎契约',
      en: 'Nightfall Hunt Pact',
      icon: '🌑',
      riskZh: '开局火把固定 38（微暗风险）',
      riskEn: 'Start Torch locked at 38 (Dim Risk)',
      rewardZh: '战利品金币 +22% · 传家宝 +1',
      rewardEn: 'Loot Gold +22% · Heirlooms +1',
      combatMod: { startTorch: 38 },
      rewardMod: { goldPct: 22, oreBonus: 0, heirloomBonus: 1 },
    },
    {
      id: 'bounty_elem_surge',
      zh: '元素狂潮契约',
      en: 'Elemental Surge Pact',
      icon: '⚡',
      riskZh: '敌方生命 +10%',
      riskEn: 'Enemy Max HP +10%',
      rewardZh: '我方元素反应伤 +16% · 精铁 +2',
      rewardEn: 'Reaction DMG +16% · Forge Ore +2',
      combatMod: { enemyHpPct: 10, heroReactDmgPct: 16 },
      rewardMod: { goldPct: 12, oreBonus: 2, heirloomBonus: 0 },
    },
    {
      id: 'bounty_iron_trial',
      zh: '铁血试炼契约',
      en: 'Iron Crucible Pact',
      icon: '⚔️',
      riskZh: '敌方暴击 +4% · 敌方伤害 +8%',
      riskEn: 'Enemy CRIT +4% · Enemy DMG +8%',
      rewardZh: '战利品金币 +28% · 精铁 +2',
      rewardEn: 'Loot Gold +28% · Forge Ore +2',
      combatMod: { enemyCritAdd: 4, enemyDmgPct: 8 },
      rewardMod: { goldPct: 28, oreBonus: 2, heirloomBonus: 0 },
    },
    {
      id: 'bounty_virtue_oath',
      zh: '死境孤勇契约',
      en: 'Resolve Oath Pact',
      icon: '🌟',
      riskZh: '开局全队压力 +12',
      riskEn: 'Party Start Stress +12',
      rewardZh: '美德觉醒率 +12% · 传家宝 +1 · 金币 +18%',
      rewardEn: 'Virtue Rate +12% · Heirlooms +1 · Gold +18%',
      combatMod: { startStressAdd: 12, virtueBonusAdd: 12 },
      rewardMod: { goldPct: 18, oreBonus: 0, heirloomBonus: 1 },
    },
    {
      id: 'bounty_speed_blitz',
      zh: '疾风破阵契约',
      en: 'Blitz Vanguard Pact',
      icon: '💨',
      riskZh: '敌方速度 +2',
      riskEn: 'Enemy SPD +2',
      rewardZh: '我方暴击 +4% · 金币 +20% · 精铁 +1',
      rewardEn: 'Party CRIT +4% · Loot Gold +20% · Ore +1',
      combatMod: { enemySpdAdd: 2, heroCritAdd: 4 },
      rewardMod: { goldPct: 20, oreBonus: 1, heirloomBonus: 0 },
    },
    {
      id: 'bounty_boss_slayer',
      zh: '弑神悬赏契约',
      en: 'Champion Slayer Pact',
      icon: '👑',
      riskZh: '敌方护甲 +6%',
      riskEn: 'Enemy PROT +6%',
      rewardZh: '我方伤害 +5% · 金币 +25% · 传家宝 +1',
      rewardEn: 'Party DMG +5% · Gold +25% · Heirlooms +1',
      combatMod: { enemyProtAdd: 6, heroDmgPct: 5 },
      rewardMod: { goldPct: 25, oreBonus: 1, heirloomBonus: 1 },
    },
  ];

  const BOUNTY_BY_ID = Object.create(null);
  for (let i = 0; i < ABYSSAL_BOUNTIES.length; i++) {
    BOUNTY_BY_ID[ABYSSAL_BOUNTIES[i].id] = ABYSSAL_BOUNTIES[i];
  }

  function detectIsEnglish() {
    try {
      if (root && typeof root.__DD_LANG__ === 'string' && root.__DD_LANG__) return /^en/i.test(root.__DD_LANG__);
      if (root && root.G && typeof root.G.lang === 'string') return root.G.lang === 'en';
      if (typeof document !== 'undefined') {
        const ids = ['btnLangHamlet', 'btnLangEquip', 'btnLangStage'];
        for (let i = 0; i < ids.length; i++) {
          const btn = document.getElementById(ids[i]);
          if (btn && btn.textContent) {
            if (/(中文|中\s*$)/.test(btn.textContent.trim())) return true;
            if (/EN\s*$/i.test(btn.textContent.trim())) return false;
          }
        }
      }
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed.lang === 'string') return parsed.lang === 'en';
        }
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function formatResonancePillLabel(chain, isEn, isBurst) {
    const ch = Math.max(0, Math.min(RESONANCE_CONFIG.maxChain, Number(chain || 0)));
    const en = !!isEn;
    if (isBurst || ch >= RESONANCE_CONFIG.cascadeThreshold) {
      return en ? '💥 CASCADE! [BURST]' : '💥 共振爆发! [超载]';
    }
    if (ch >= 3) {
      return en
        ? `🔥 Resonance ${ch}/${RESONANCE_CONFIG.cascadeThreshold} [HOT]`
        : `🔥 共振链 ${ch}/${RESONANCE_CONFIG.cascadeThreshold} [临界]`;
    }
    return en
      ? `⚡ Resonance ${ch}/${RESONANCE_CONFIG.cascadeThreshold} [BUILD]`
      : `⚡ 共振链 ${ch}/${RESONANCE_CONFIG.cascadeThreshold} [蓄能]`;
  }

  function escHtmlRet(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function formatBountyCardTexts(b, isEn, active) {
    const en = !!isEn;
    if (!b || typeof b !== 'object') {
      return { title: '', badge: active ? (en ? '[✓ ACTIVE]' : '[✓ 已接取]') : (en ? '[○ OPEN]' : '[○ 可接取]'), risk: '', reward: '' };
    }
    return {
      title: `${b.icon || ''} ${en ? (b.en || b.zh || '') : (b.zh || b.en || '')}`.trim(),
      badge: active ? (en ? '[✓ ACTIVE]' : '[✓ 已接取]') : (en ? '[○ OPEN]' : '[○ 可接取]'),
      risk: `${en ? '▲ Risk: ' : '▲ 风险：'}${en ? (b.riskEn || b.riskZh || '') : (b.riskZh || b.riskEn || '')}`,
      reward: `${en ? '★ Reward: ' : '★ 奖励：'}${en ? (b.rewardEn || b.rewardZh || '') : (b.rewardZh || b.rewardEn || '')}`,
    };
  }

  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || 'dd_seed');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function getWeeklyBounties(week, saveId) {
    const w = Math.max(1, Math.floor(Number(week) || 1));
    const seed = hashSeed('bounty_wk_' + w + '_' + String(saveId || 'default'));
    const pool = ABYSSAL_BOUNTIES.slice();
    const picked = [];
    let s = seed || 1337;
    for (let k = 0; k < 3 && pool.length > 0; k++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const idx = s % pool.length;
      picked.push(pool.splice(idx, 1)[0]);
    }
    return picked;
  }

  function getBountyById(id) {
    return (typeof id === 'string' && Object.prototype.hasOwnProperty.call(BOUNTY_BY_ID, id)) ? BOUNTY_BY_ID[id] : null;
  }

  function applyBountyToCombatState(state, bountyId) {
    const b = getBountyById(bountyId);
    if (!state || !b || !b.combatMod) return null;
    if (state._bountyAppliedId === b.id) return b;
    state._bountyAppliedId = b.id;
    const cm = b.combatMod;
    state.activeBountyId = b.id;
    state.activeBountyZh = b.zh;
    state.activeBountyEn = b.en;
    if (typeof cm.startTorch === 'number' && Number.isFinite(cm.startTorch)) {
      const curTorch = (typeof state.torch === 'number' && Number.isFinite(state.torch)) ? state.torch : 100;
      state.torch = Math.max(0, Math.min(100, Math.min(curTorch, cm.startTorch)));
    }
    if (Array.isArray(state.enemies)) {
      for (let i = 0; i < state.enemies.length; i++) {
        const e = state.enemies[i];
        if (!e || e.dead) continue;
        if (cm.enemyHpPct) {
          const addHp = Math.max(1, Math.round(e.maxHp * cm.enemyHpPct / 100));
          e.maxHp += addHp;
          e.hp += addHp;
        }
        if (cm.enemyCritAdd) e.mods.push({ stat: 'crit', val: cm.enemyCritAdd, dur: 99, label: b.zh });
        if (cm.enemyDmgPct) e.mods.push({ stat: 'dmgPct', val: cm.enemyDmgPct, dur: 99, label: b.zh });
        if (cm.enemySpdAdd) e.mods.push({ stat: 'spd', val: cm.enemySpdAdd, dur: 99, label: b.zh });
        if (cm.enemyProtAdd) e.mods.push({ stat: 'prot', val: cm.enemyProtAdd, dur: 99, label: b.zh });
      }
    }
    if (Array.isArray(state.heroes)) {
      for (let i = 0; i < state.heroes.length; i++) {
        const h = state.heroes[i];
        if (!h || h.dead) continue;
        if (cm.startStressAdd) h.stress = Math.min(200, (h.stress || 0) + cm.startStressAdd);
        if (cm.heroReactDmgPct) h.mods.push({ stat: 'reactDmgPct', val: cm.heroReactDmgPct, dur: 99, label: b.zh });
        if (cm.heroCritAdd) h.mods.push({ stat: 'crit', val: cm.heroCritAdd, dur: 99, label: b.zh });
        if (cm.heroDmgPct) h.mods.push({ stat: 'dmgPct', val: cm.heroDmgPct, dur: 99, label: b.zh });
        if (cm.virtueBonusAdd) { if (!h.eqBonus) h.eqBonus = {}; h.eqBonus.virtueBonus = (h.eqBonus.virtueBonus || 0) + cm.virtueBonusAdd; }
      }
    }
    return b;
  }

  function computeBountyRewardBonus(bountyId, baseGold, baseOre, baseHl) {
    const b = getBountyById(bountyId);
    if (!b || !b.rewardMod) return { goldAdd: 0, oreAdd: 0, hlAdd: 0 };
    const rm = b.rewardMod;
    const out = {
      goldAdd: Math.max(0, Math.round((Number(baseGold) || 0) * (rm.goldPct || 0) / 100)),
      oreAdd: Math.max(0, Number(rm.oreBonus || 0)),
      hlAdd: Math.max(0, Number(rm.heirloomBonus || 0)),
    };
    if (out.goldAdd > 0 || out.oreAdd > 0 || out.hlAdd > 0) {
      try {
        if (root && root.G) {
          const wk = Number(root.G.week) || 1;
          if (!root.G.weeklyBountyDone || typeof root.G.weeklyBountyDone !== 'object') root.G.weeklyBountyDone = {};
          const doneList = Array.isArray(root.G.weeklyBountyDone[wk]) ? root.G.weeklyBountyDone[wk] : [];
          const isNewCompletion = !doneList.includes(b.id);
          if (isNewCompletion) {
            doneList.push(b.id);
            root.G.bountiesCompletedTotal = (Number(root.G.bountiesCompletedTotal) || 0) + 1;
          }
          root.G.weeklyBountyDone[wk] = doneList;
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      if (root && root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') {
        try { root.DDAudioSfx.playSfx('bounty_complete'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }
      if (root && root.DDVfxPerfGuard && typeof root.DDVfxPerfGuard.spawnEventVfx === 'function') {
        try { root.DDVfxPerfGuard.spawnEventVfx('bounty_seal'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }
    }
    return out;
  }

  // Mechanic #1: Overload Resonance Chain runtime step
  function onResonanceTrigger(state, actor, baseRxDmg, reasonZh) {
    if (!state) return { bonusDmg: 0, cascaded: false, chain: 0, stressHealed: 0 };
    if (typeof state.resonanceChain !== 'number' || !Number.isFinite(state.resonanceChain)) state.resonanceChain = 0;
    state.resonanceChain = Math.min(RESONANCE_CONFIG.maxChain, state.resonanceChain + 1);
    state._resonanceTriggeredThisRound = true;
    if (state.stats) {
      state.stats.maxResonanceChain = Math.max(state.stats.maxResonanceChain || 0, state.resonanceChain);
    }

    let bonusDmg = 0;
    let cascaded = false;
    let stressHealed = 0;

    if (state.resonanceChain >= RESONANCE_CONFIG.cascadeThreshold) {
      cascaded = true;
      bonusDmg = Math.max(3, Math.round((Number(baseRxDmg) || 12) * RESONANCE_CONFIG.cascadeDmgPct / 100));
      if (Array.isArray(state.heroes)) {
        let worst = null;
        for (let i = 0; i < state.heroes.length; i++) {
          const h = state.heroes[i];
          if (h && !h.dead && (!worst || (h.stress || 0) > (worst.stress || 0))) worst = h;
        }
        if (worst && (worst.stress || 0) > 0) {
          const before = worst.stress;
          worst.stress = Math.max(0, worst.stress - RESONANCE_CONFIG.cascadeStressHeal);
          stressHealed = before - worst.stress;
          if (worst.stress === 0 && worst.resolveState && worst.resolveState.type === 'affliction') {
            worst.resolveState = null;
          }
        }
      }
      state.resonanceChain = RESONANCE_CONFIG.resetAfterCascade;
      if (state.stats) state.stats.resonanceCascades = (state.stats.resonanceCascades || 0) + 1;
      if (root && root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') { try { root.DDAudioSfx.playSfx('resonance_burst'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
      if (root && root.DDVfxPerfGuard && typeof root.DDVfxPerfGuard.spawnEventVfx === 'function') { try { root.DDVfxPerfGuard.spawnEventVfx('overload_resonance_burst'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
      if (typeof document !== 'undefined') {
        try {
          const pill = document.getElementById('ddResonancePill');
          if (pill) {
            pill.classList.add('is-burst');
            pill.textContent = formatResonancePillLabel(RESONANCE_CONFIG.cascadeThreshold, detectIsEnglish(), true);
            setTimeout(() => pill.classList.remove('is-burst'), 520);
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }
    } else if (state.resonanceChain >= RESONANCE_CONFIG.tier1Threshold && baseRxDmg > 0) {
      bonusDmg = Math.max(1, Math.round((Number(baseRxDmg) || 0) * RESONANCE_CONFIG.tier1ReactDmgPct / 100));
    }

    return { bonusDmg, cascaded, chain: state.resonanceChain, stressHealed, reasonZh: reasonZh || '元素共鸣', reasonEn: cascaded ? 'Overload Resonance Cascade' : 'Elemental Resonance' };
  }

  function onRoundDecay(state) {
    if (!state) return;
    if (typeof state.resonanceChain !== 'number' || !Number.isFinite(state.resonanceChain)) { state.resonanceChain = 0; return; }
    if (!state._resonanceTriggeredThisRound && state.resonanceChain > 0) {
      state.resonanceChain = Math.max(0, state.resonanceChain - 1);
    }
    state._resonanceTriggeredThisRound = false;
  }

  // Lightweight DOM mount inside Hamlet Expedition Panel & Combat Top Bar (zero backdrop-filter, >=44px touch)
  function mountRetentionUI() {
    if (root.__ddRetentionUiMounted) return;
    root.__ddRetentionUiMounted = true;
    if (typeof document === 'undefined' || document.__DD_RETENTION_UI__) return;
    document.__DD_RETENTION_UI__ = true;

    if (document.getElementById('ddRetentionStyle')) return;

    const style = document.createElement('style');
    style.id = 'ddRetentionStyle';
    style.textContent = [
      '.dd-bounty-strip{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 4px;padding:8px 10px;border-radius:10px;background:rgba(20,16,28,0.92);border:1px solid rgba(255,204,102,0.32);box-sizing:border-box;max-width:100%;overflow:hidden;}',
      '.dd-bounty-head{width:100%;font-size:12px;font-weight:800;color:#ffe08a;display:flex;justify-content:space-between;align-items:center;gap:8px;}',
      '.dd-bounty-btn{flex:1 1 150px;min-height:44px;padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.16);background:rgba(36,28,48,0.95);color:#f3ecdc;text-align:left;cursor:pointer;font-size:11px;line-height:1.35;transition:border-color .15s,background .15s;}',
      '.dd-bounty-btn.is-active{border-color:#ffca57;background:rgba(72,48,22,0.95);box-shadow:0 0 0 1px rgba(255,202,87,0.5);}',
      '.dd-bounty-btn.is-done{border-color:rgba(74,222,128,0.45);background:rgba(20,44,32,0.85);opacity:.78;cursor:default;}',
      '.dd-bounty-btn:focus-visible{outline:2px solid #fde047;outline-offset:2px;}',
      '.dd-bounty-top{display:flex;justify-content:space-between;align-items:center;gap:6px;}',
      '.dd-bounty-badge{font-size:10px;font-weight:800;opacity:.9;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;}',
      '@media(max-width:640px){.dd-resonance-pill{font-size:10px!important;padding:2px 6px!important;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}}.dd-resonance-pill{flex-shrink:0;display:inline-flex;align-items:center;gap:4px;min-height:30px;padding:2px 9px;border-radius:999px;background:rgba(32,20,46,0.94);border:1px solid rgba(180,120,255,0.45);color:#e6ccff;font-size:11px;font-weight:800;margin-left:6px;}',
      '.dd-resonance-pill.is-hot{border-color:#ffbe4f;color:#ffe699;background:rgba(70,38,14,0.95);}',
      '.dd-resonance-pill.is-burst{border-color:#fff2a6;color:#fff8d6;background:rgba(130,72,18,0.98);transform:scale(1.08);transition:transform .22s ease;}',
      '.dd-bounty-preview{flex:1 0 100%;font-size:11px;color:#f6d57f;background:rgba(246,213,127,0.08);border:1px dashed rgba(246,213,127,0.28);border-radius:6px;padding:4px 8px;margin-top:2px;line-height:1.4;}',
      '.dd-bounty-rec{font-size:10px;color:#7ee0a8;font-weight:700;margin-left:4px;}',
      '@media(max-width:480px){.dd-bounty-strip{padding:6px 8px;gap:6px;}.dd-bounty-btn{flex:1 1 100%;min-width:0;max-width:100%;word-break:break-word;overflow-wrap:anywhere;}.dd-bounty-head{flex-wrap:wrap;gap:4px;}}',
      '@media(max-height:450px){.dd-bounty-strip{padding:6px 8px;gap:6px;}.dd-bounty-btn{flex:1 1 200px;min-width:0;word-break:break-word;overflow-wrap:anywhere;}}'
    ].join('');
    document.head.appendChild(style);

    function readFallbackSave() {
      try {
        if (typeof localStorage === 'undefined') return null;
        const raw = localStorage.getItem(SAVE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (_) { return null; }
    }

    function syncBountyStrip() {
      const G = root.G || readFallbackSave();
      const host = document.getElementById('secExpedition') || document.getElementById('secStagecoach');
      if (!G || !host) return;
      let strip = document.getElementById('ddBountyStrip');
      if (!strip) {
        strip = document.createElement('div');
        strip.id = 'ddBountyStrip';
        strip.className = 'dd-bounty-strip';
        host.appendChild(strip);
      }
      const wk = G.week || 1;
      const list = getWeeklyBounties(wk, G.saveId || 'local');
      const curId = G.activeBountyId || null;
      const doneArr = (G.weeklyBountyDone && Array.isArray(G.weeklyBountyDone[wk])) ? G.weeklyBountyDone[wk] : [];
      const doneTotal = Number(G.bountiesCompletedTotal) || 0;
      const isEn = detectIsEnglish();
      const activeDiffEl = (typeof document !== 'undefined' && document.querySelector) ? document.querySelector('[data-diff].active,[data-diff].selected') : null;
      const diffId = G.selectedDiff || G.diff || (activeDiffEl && activeDiffEl.getAttribute('data-diff')) || 'apprentice';
      const abyssDepth = Number(G.abyssDepth || (G.abyss && G.abyss.depth) || 0) || 0;
      const partyHeroes = Array.isArray(G.party) && Array.isArray(G.roster)
        ? G.party.map(uid => G.roster.find(r => r && (r.uid === uid || r.id === uid))).filter(Boolean)
        : [];
      const recObj = recommendBestWeeklyBounty(partyHeroes, list.filter(b => !doneArr.includes(b.id)), isEn);
      const recId = recObj ? recObj.bountyId : '';
      const preview = computeWeeklyExpeditionBonusPreview({ difficultyId: diffId, abyssDepth, bountyId: curId }, isEn);
      const sig = `${wk}|${G.saveId || 'local'}|${curId || ''}|${doneArr.join(',')}|${doneTotal}|${diffId}|${abyssDepth}|${recId}|${isEn ? 'en' : 'zh'}`;
      if (strip.dataset && strip.dataset.bountySig === sig) return;
      if (strip.dataset) strip.dataset.bountySig = sig;
      strip.setAttribute('role', 'region');
      strip.setAttribute('aria-label', isEn ? 'Weekly abyssal bounty contracts' : '每周深渊悬赏契约');
      const totalTag = doneTotal > 0 ? ` · 🏆${doneTotal}` : '';
      strip.innerHTML = `<div class="dd-bounty-head"><span>📜 ${isEn ? 'Weekly Abyssal Bounty (Optional Risk-Reward)' : '每周深渊悬赏契约（可选高风险高回报）'} · W${wk}${totalTag}</span><span>${curId ? (isEn ? '✓ Active' : '✓ 已接取') : (isEn ? '○ None' : '○ 未接取')}</span></div>` +
        list.map(b => {
          const done = doneArr.includes(b.id);
          const active = !done && curId === b.id;
          const isRec = !done && recId && b.id === recId;
          const txt = formatBountyCardTexts(b, isEn, active);
          const badgeTxt = done ? (isEn ? '✅ Claimed' : '✅ 已领') : txt.badge;
          const recTag = isRec ? `<span class="dd-bounty-rec">${isEn ? '★ Best Fit' : '★ 队伍推荐'}</span>` : '';
          return `<button type="button" class="dd-bounty-btn${active ? ' is-active' : ''}${done ? ' is-done' : ''}" data-bounty-id="${b.id}" aria-pressed="${active ? 'true' : 'false'}"${done ? ' disabled' : ''}><div class="dd-bounty-top"><b>${txt.title}${recTag}</b><span class="dd-bounty-badge">${badgeTxt}</span></div><div style="opacity:.86;">${txt.risk}</div><div style="color:#ffd97d;">${txt.reward}</div></button>`;
        }).join('') +
        `<div id="ddLootBonusPreview" class="dd-bounty-preview">${escHtmlRet(preview.summary)}</div>`;
      strip.querySelectorAll('[data-bounty-id]').forEach(btn => {
        btn.onclick = () => {
          if (btn.disabled) return;
          const _now = Date.now();
          if (Number(strip.dataset.ddBountyLock || 0) > _now) return;
          strip.dataset.ddBountyLock = String(_now + 260);
          const bid = btn.getAttribute('data-bounty-id');
          const nextId = (G.activeBountyId === bid) ? null : bid;
          try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7, pitchMul: nextId ? 1.08 : 0.92 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          if (root.G) {
            root.G.activeBountyId = nextId;
            if (typeof root.persist === 'function') { try { root.persist(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
          } else {
            try {
              const saved = readFallbackSave() || {};
              saved.activeBountyId = nextId;
              localStorage.setItem(SAVE_KEY, JSON.stringify(saved));
            } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          }
          syncBountyStrip();
        };
      });
    }

    function syncResonancePill() {
      const saved = (!root.combat) ? readFallbackSave() : null;
      const c = root.combat || (saved && saved.exp && saved.exp.activeCombat ? saved.exp.activeCombat : null);
      const bar = document.querySelector('.stage-topbar');
      if (!bar) return;
      let pill = document.getElementById('ddResonancePill');
      if (!c) { if (pill) pill.style.display = 'none'; return; }
      if (!pill) {
        pill = document.createElement('span');
        pill.id = 'ddResonancePill';
        pill.className = 'dd-resonance-pill';
        pill.setAttribute('role', 'status');
        pill.setAttribute('aria-live', 'polite');
        pill.setAttribute('aria-atomic', 'true');
        bar.appendChild(pill);
      }
      const ch = Number(c.resonanceChain || 0);
      const isBurst = pill.classList.contains('is-burst');
      const isEn = detectIsEnglish();
      const rSig = `${ch}|${isBurst ? 1 : 0}|${isEn ? 'en' : 'zh'}`;
      if (pill.dataset && pill.dataset.resSig === rSig) return;
      if (pill.dataset) pill.dataset.resSig = rSig;
      pill.style.display = 'inline-flex';
      pill.setAttribute('role', 'status');
      pill.setAttribute('aria-live', 'polite');
      pill.className = 'dd-resonance-pill' + (ch >= 3 ? ' is-hot' : '') + (isBurst ? ' is-burst' : '');
      pill.textContent = formatResonancePillLabel(ch, isEn, isBurst);
      pill.title = isEn
        ? `Resonance ${ch}/${RESONANCE_CONFIG.cascadeThreshold}: >=2 grants +${RESONANCE_CONFIG.tier1ReactDmgPct}% React DMG & +${RESONANCE_CONFIG.tier1CritBonus}% CRIT; 5 triggers +${RESONANCE_CONFIG.cascadeDmgPct}% Cascade & -${RESONANCE_CONFIG.cascadeStressHeal} Stress.`
        : `共振链 ${ch}/${RESONANCE_CONFIG.cascadeThreshold}：>=2 层享 +${RESONANCE_CONFIG.tier1ReactDmgPct}% 反应伤与 +${RESONANCE_CONFIG.tier1CritBonus}% 暴击；满 5 层触发 +${RESONANCE_CONFIG.cascadeDmgPct}% 链爆伤并减压 ${RESONANCE_CONFIG.cascadeStressHeal}。`;
    }

    document.addEventListener('click', (ev) => {
      const tgt = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet,#btnLangEquip,#btnLangStage') : null;
      if (tgt) setTimeout(() => { try { syncBountyStrip(); syncResonancePill(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, 30);
    }, true);
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('dd:lang-changed', () => { try { syncBountyStrip(); syncResonancePill(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } });
    }

    const _retSyncTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try { syncBountyStrip(); syncResonancePill(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }, 900);
    if (typeof window !== 'undefined') {
      const _cleanupRet = () => { clearInterval(_retSyncTimer); };
      window.addEventListener('beforeunload', _cleanupRet);
      window.addEventListener('pagehide', _cleanupRet);
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountRetentionUI);
    else mountRetentionUI();
  }

  function recommendBestWeeklyBounty(partyHeroes, bounties, forceEn) {
    const list = Array.isArray(bounties) && bounties.length ? bounties : getWeeklyBounties(1);
    const heroes = Array.isArray(partyHeroes) ? partyHeroes.filter(Boolean) : [];
    const elems = new Set();
    let maxStress = 0;
    let avgLv = 1;
    const _ELEM_KEYS = { burn: 'burn', bleed: 'bleed', blight: 'poison', poison: 'poison', stun: 'stun', mark: 'mark', sunder: 'sunder', slow: 'slow', blind: 'blind' };
    const _addHeroElems = (h) => {
      if (!h || typeof h !== 'object') return;
      const _hk = h.elem ? String(h.elem).toLowerCase() : ''; if (_hk && Object.prototype.hasOwnProperty.call(_ELEM_KEYS, _hk)) elems.add(_ELEM_KEYS[_hk]);
      const sks = Array.isArray(h.skills) ? h.skills : [];
      for (let s = 0; s < sks.length; s++) {
        const sk = sks[s];
        if (!sk) continue;
        const rawEl = String(sk.element || sk.elem || '').toLowerCase();
        if (rawEl && _ELEM_KEYS[rawEl]) elems.add(_ELEM_KEYS[rawEl]);
        if (Array.isArray(sk.effects)) {
          for (let e = 0; e < sk.effects.length; e++) {
            const et = sk.effects[e] && String(sk.effects[e].type || '').toLowerCase();
            if (et && _ELEM_KEYS[et]) elems.add(_ELEM_KEYS[et]);
          }
        }
      }
    };
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      _addHeroElems(h);
      if (Number(h.stress) > maxStress) maxStress = Number(h.stress);
      avgLv += (Number(h.level) || 1);
    }
    if (heroes.length) avgLv = avgLv / heroes.length;
    const isEn = typeof forceEn === 'boolean' ? forceEn : detectIsEnglish();
    let best = null;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b) continue;
      const cm = b.combatMod || {};
      const rm = b.rewardMod || {};
      let score = (rm.goldPct || 0) * 0.6 + (rm.oreBonus || 0) * 14 + (rm.heirloomBonus || 0) * 16;
      const reasons = [];
      if (cm.heroReactDmgPct && elems.size >= 2) {
        score += 24;
        reasons.push(isEn ? `${elems.size}-elem reaction synergy` : `${elems.size}元素反应增益契合`);
      }
      if (cm.startStressAdd && maxStress >= 70) {
        score -= 32;
        reasons.push(isEn ? 'high party stress risk' : '队伍压力偏高需慎选');
      }
      if (cm.startTorch && cm.startTorch <= 40 && avgLv < 3) {
        score -= 18;
      }
      if (cm.virtueBonusAdd && maxStress >= 40) {
        score += 14;
        reasons.push(isEn ? 'virtue buffer' : '美德缓冲收益高');
      }
      if (!best || score > best.score) {
        best = {
          bounty: b,
          bountyId: b.id,
          score: Math.round(score),
          partyElementCount: elems.size,
          reason: reasons.length ? reasons.join(isEn ? ' · ' : ' · ') : (isEn ? 'Best reward-to-risk ratio' : '收益风险比最优'),
        };
      }
    }
    return best;
  }

  const DIFF_LOOT_MULT = Object.freeze({
    apprentice: 1.0,
    veteran: 1.35,
    champion: 1.75,
    darkest: 2.20,
  });

  function computeWeeklyExpeditionBonusPreview(opts, forceEn) {
    const o = (opts && typeof opts === 'object') ? opts : {};
    const isEn = typeof forceEn === 'boolean' ? forceEn : detectIsEnglish();
    const diffId = (typeof o.difficultyId === 'string' && Object.prototype.hasOwnProperty.call(DIFF_LOOT_MULT, o.difficultyId))
      ? o.difficultyId : 'apprentice';
    const diffMul = DIFF_LOOT_MULT[diffId];
    const rawDepth = Number(o.abyssDepth);
    const depth = Number.isFinite(rawDepth) ? Math.max(0, Math.min(15, Math.floor(rawDepth))) : 0;
    const abyssGoldPct = depth * 4;
    const b = getBountyById(o.bountyId);
    const rm = (b && b.rewardMod) ? b.rewardMod : { goldPct: 0, oreBonus: 0, heirloomBonus: 0 };
    const bountyGoldPct = Math.max(0, Number(rm.goldPct) || 0);
    const oreBonus = Math.max(0, Number(rm.oreBonus) || 0);
    const heirloomBonus = Math.max(0, Number(rm.heirloomBonus) || 0);
    const totalGoldMult = Number((diffMul * (1 + (bountyGoldPct + abyssGoldPct) / 100)).toFixed(2));
    const partsZh = [`金币倍率 ${totalGoldMult.toFixed(2)}×`];
    const partsEn = [`Gold ${totalGoldMult.toFixed(2)}×`];
    if (oreBonus > 0) { partsZh.push(`精铁 +${oreBonus}`); partsEn.push(`Ore +${oreBonus}`); }
    if (heirloomBonus > 0) { partsZh.push(`传家宝 +${heirloomBonus}`); partsEn.push(`Heirlooms +${heirloomBonus}`); }
    if (b) { partsZh.push(`契约：${b.zh}`); partsEn.push(`Pact: ${b.en}`); }
    if (depth > 0) { partsZh.push(`深渊 D${depth}(+${abyssGoldPct}%)`); partsEn.push(`Abyss D${depth}(+${abyssGoldPct}%)`); }
    const summaryZh = '💰 远征收益预览：' + partsZh.join(' · ');
    const summaryEn = '💰 Loot Preview: ' + partsEn.join(' · ');
    return {
      difficultyId: diffId,
      diffMul,
      abyssDepth: depth,
      abyssGoldPct,
      bountyId: b ? b.id : null,
      bountyGoldPct,
      oreBonus,
      heirloomBonus,
      totalGoldMult,
      summaryZh,
      summaryEn,
      summary: isEn ? summaryEn : summaryZh,
    };
  }

  function computeBossImplicitSynergyTips(party, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : detectIsEnglish();
    const heroes = Array.isArray(party) ? party.filter(Boolean) : [];
    const defaultSlots = ['hat', 'weapon_l', 'clothes', 'bracer', 'acc_l', 'weapon_r', 'pants', 'shoes', 'acc_r', 'acc_c', 'weapon', 'armor', 'trinket1', 'trinket2'];
    const partyElems = Object.create(null);
    const alias = { blight: 'poison', stun: 'shock', mark: 'curse', slow: 'freeze', blind: 'void' };
    for (let i = 0; i < heroes.length; i++) {
      const sks = Array.isArray(heroes[i].skills) ? heroes[i].skills : [];
      for (let j = 0; j < sks.length; j++) {
        const sk = sks[j];
        if (!sk) continue;
        if (sk.elem) partyElems[alias[sk.elem] || sk.elem] = true;
        if (sk.type === 'heal' || sk.type === 'guard') partyElems[sk.type] = true;
        const effs = Array.isArray(sk.effects) ? sk.effects : [];
        for (let k = 0; k < effs.length; k++) {
          const t = effs[k] && effs[k].type;
          if (t) partyElems[alias[t] || t] = true;
        }
      }
    }

    const seenImp = Object.create(null);
    const matchedSynergies = [];
    const duplicateWarnings = [];
    for (let hi = 0; hi < heroes.length; hi++) {
      const h = heroes[hi];
      const hName = isEn ? String(h.en_name || h.name || h.zh_name || h.id || 'Hero') : String(h.zh_name || h.name || h.id || '英雄');
      const eq = (h.equipment && typeof h.equipment === 'object' && Object.keys(h.equipment).length > 0) ? h.equipment : ((h.equip && typeof h.equip === 'object') ? h.equip : (h.equipment || {}));
      const slotKeys = Object.keys(eq).length > 0 ? Object.keys(eq) : defaultSlots;
      for (let si = 0; si < slotKeys.length; si++) {
        const it = eq[slotKeys[si]];
        if (!it || typeof it !== 'object') continue;
        const imp = it.bossImplicit || it.implicitId;
        if (!imp) continue;
        const impId = typeof imp === 'string' ? imp : (imp.id || imp.key || '');
        if (!impId) continue;
        const impName = typeof imp === 'object' ? String(isEn ? (imp.en || imp.name || imp.zh || impId) : (imp.zh || imp.name || impId)) : impId;
        if (seenImp[impId]) {
          duplicateWarnings.push({
            impId,
            impName,
            heroName: hName,
            tipZh: `⚠ 同名基底【${impName}】不叠加，建议更换其他区域基底`,
            tipEn: `⚠ Duplicate implicit [${impName}] does not stack — swap for another regional implicit`
          });
          continue;
        }
        seenImp[impId] = true;
        const textBlob = (impId + ' ' + impName + ' ' + (typeof imp === 'object' ? String(imp.descZh || imp.desc || '') : '')).toLowerCase();
        let reqTag = null;
        if (/bleed|流血/.test(textBlob)) reqTag = 'bleed';
        else if (/poison|blight|腐蚀|毒/.test(textBlob)) reqTag = 'poison';
        else if (/burn|焰|灼烧|火/.test(textBlob)) reqTag = 'burn';
        else if (/shock|stun|雷|眩晕/.test(textBlob)) reqTag = 'shock';
        else if (/freeze|frost|霜|冰/.test(textBlob)) reqTag = 'freeze';
        else if (/curse|mark|诅咒|印记/.test(textBlob)) reqTag = 'curse';
        else if (/void|abyss|虚空|深渊/.test(textBlob)) reqTag = 'void';
        else if (/sunder|破甲/.test(textBlob)) reqTag = 'sunder';
        const hasMatch = !reqTag || !!partyElems[reqTag];
        matchedSynergies.push({
          impId,
          impName,
          heroName: hName,
          reqTag,
          synergized: hasMatch,
          tipZh: hasMatch
            ? `👑 ${hName}【${impName}】与当前阵容技能完美联动`
            : `💡 ${hName}【${impName}】建议搭配含 ${reqTag} 技能的队友触发满效`,
          tipEn: hasMatch
            ? `👑 ${hName} [${impName}] synergizes with current party skills`
            : `💡 ${hName} [${impName}] pairs best with a ${reqTag} skill teammate`
        });
      }
    }

    const activeCount = matchedSynergies.length;
    const syncedCount = matchedSynergies.filter(x => x.synergized).length;
    let summaryZh, summaryEn;
    if (duplicateWarnings.length) {
      summaryZh = duplicateWarnings[0].tipZh;
      summaryEn = duplicateWarnings[0].tipEn;
    } else if (activeCount > 0) {
      summaryZh = `👑 已激活 ${activeCount} 个区域 Boss 基底（${syncedCount}/${activeCount} 完美联动）`;
      summaryEn = `👑 ${activeCount} Regional Boss Implicits active (${syncedCount}/${activeCount} synergized)`;
    } else {
      summaryZh = '👑 尚未装备区域 Boss 基底，击败各区冠军 Boss 可掉落专属基底装';
      summaryEn = '👑 No Regional Boss Implicits equipped — defeat Champion Bosses to unlock';
    }
    return {
      activeCount,
      syncedCount,
      matchedSynergies,
      duplicateWarnings,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function computeNextMilestoneNudge(metaState, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : detectIsEnglish();
    const m = metaState && typeof metaState === 'object' ? metaState : {};
    const rxDisc = Math.max(0, Math.min(48, Math.floor(Number(m.discoveredReactionsCount || (Array.isArray(m.discoveredReactions) ? m.discoveredReactions.length : 0)) || 0)));
    const abyss = Math.max(0, Math.floor(Number(m.maxAbyssDepth || m.abyssDepth || 0) || 0));
    const bounties = Math.max(0, Math.floor(Number(m.bountiesCompletedTotal || 0) || 0));
    const rosterLvl = Math.max(0, Math.floor(Number(m.maxedHeroesCount || 0) || 0));

    function _nextStep(val, steps) {
      for (let i = 0; i < steps.length; i++) {
        if (val < steps[i]) return steps[i];
      }
      return null;
    }

    const candidates = [];
    const rxT = _nextStep(rxDisc, [12, 24, 36, 48]);
    if (rxT) {
      candidates.push({
        category: 'reaction_codex',
        current: rxDisc,
        target: rxT,
        remaining: rxT - rxDisc,
        progressPct: Math.round((rxDisc / rxT) * 100),
        labelZh: `元素图鉴 ${rxDisc}/${rxT}`,
        labelEn: `Reaction Codex ${rxDisc}/${rxT}`,
        nudgeZh: `📖 再发现 ${rxT - rxDisc} 种元素反应即可达成 ${rxT}/48 图鉴里程碑`,
        nudgeEn: `📖 Discover ${rxT - rxDisc} more reactions to hit the ${rxT}/48 Codex milestone`
      });
    }
    const abT = _nextStep(abyss, [3, 5, 10, 15, 20]);
    if (abT) {
      candidates.push({
        category: 'abyss_depth',
        current: abyss,
        target: abT,
        remaining: abT - abyss,
        progressPct: Math.round((abyss / abT) * 100),
        labelZh: `无尽深渊 D${abyss}/D${abT}`,
        labelEn: `Endless Abyss D${abyss}/D${abT}`,
        nudgeZh: `🕳️ 再推进 ${abT - abyss} 层无尽深渊即可解锁 D${abT} 远古赏金档位`,
        nudgeEn: `🕳️ Push ${abT - abyss} more Abyss floors to unlock Depth ${abT} rewards`
      });
    }
    const bnT = _nextStep(bounties, [1, 3, 5, 10]);
    if (bnT) {
      candidates.push({
        category: 'weekly_bounties',
        current: bounties,
        target: bnT,
        remaining: bnT - bounties,
        progressPct: Math.round((bounties / bnT) * 100),
        labelZh: `每周悬赏 ${bounties}/${bnT}`,
        labelEn: `Weekly Bounties ${bounties}/${bnT}`,
        nudgeZh: `📜 再完成 ${bnT - bounties} 份深渊悬赏即可达成 ${bnT} 赏金成就`,
        nudgeEn: `📜 Complete ${bnT - bounties} more Abyssal Bounties to reach ${bnT} clears`
      });
    }
    const roT = _nextStep(rosterLvl, [4, 8, 15]);
    if (roT) {
      candidates.push({
        category: 'roster_mastery',
        current: rosterLvl,
        target: roT,
        remaining: roT - rosterLvl,
        progressPct: Math.round((rosterLvl / roT) * 100),
        labelZh: `主力满级 ${rosterLvl}/${roT}`,
        labelEn: `Mastered Heroes ${rosterLvl}/${roT}`,
        nudgeZh: `⭐ 再培养 ${roT - rosterLvl} 位主力英雄即可达成 ${roT}/15 圣所全星里程碑`,
        nudgeEn: `⭐ Level ${roT - rosterLvl} more heroes to reach the ${roT}/15 Roster milestone`
      });
    }

    if (!candidates.length) {
      return {
        category: 'all_complete',
        current: 1,
        target: 1,
        remaining: 0,
        progressPct: 100,
        labelZh: '全里程碑达成',
        labelEn: 'All Milestones Complete',
        nudgeZh: '🏆 恭喜！全部图鉴、深渊与悬赏里程碑已圆满达成',
        nudgeEn: '🏆 All Codex, Abyss, and Bounty milestones completed!',
        nudgeText: isEn ? '🏆 All Codex, Abyss, and Bounty milestones completed!' : '🏆 恭喜！全部图鉴、深渊与悬赏里程碑已圆满达成'
      };
    }

    candidates.sort((a, b) => {
      if (b.progressPct !== a.progressPct) return b.progressPct - a.progressPct;
      return a.remaining - b.remaining;
    });
    const best = candidates[0];
    best.nudgeText = isEn ? best.nudgeEn : best.nudgeZh;
    return best;
  }

  function computeAbyssPushReadiness(party, currentDepth, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : detectIsEnglish();
    const heroes = Array.isArray(party) ? party.filter(Boolean) : [];
    const _rawD = Number(currentDepth);
    const curDepth = Number.isFinite(_rawD) ? Math.max(0, Math.min(999, Math.floor(_rawD))) : 0;
    const nextDepth = curDepth + 1;
    const reqLevel = Math.min(6, Math.max(1, Math.ceil(nextDepth / 2)));

    if (heroes.length < 4) {
      return {
        ready: false,
        nextDepth,
        recommendedLevel: reqLevel,
        score: Math.round((heroes.length / 4) * 35),
        blockers: ['party_incomplete'],
        summaryZh: `🌀 深渊第 ${nextDepth} 层冲刺：需满编 4 人小队（当前 ${heroes.length}/4）`,
        summaryEn: `🌀 Abyss Floor ${nextDepth} Push: Requires full 4-hero squad (${heroes.length}/4)`,
        summaryText: isEn
          ? `🌀 Abyss Floor ${nextDepth} Push: Requires full 4-hero squad (${heroes.length}/4)`
          : `🌀 深渊第 ${nextDepth} 层冲刺：需满编 4 人小队（当前 ${heroes.length}/4）`
      };
    }

    let lvSum = 0, hpPctSum = 0, maxStress = 0, gearSlotsFilled = 0;
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      const _rawLv = Number(h.level);
      lvSum += (Number.isFinite(_rawLv) && _rawLv >= 1) ? Math.min(99, _rawLv) : 1;
      const _rawMhp = Number((h.stats && h.stats.maxHp) || h.maxHp);
      const mhp = (Number.isFinite(_rawMhp) && _rawMhp > 0) ? _rawMhp : 40;
      const _rawHp = (h.hp != null) ? Number(h.hp) : mhp;
      const hp = Number.isFinite(_rawHp) ? Math.max(0, Math.min(mhp, _rawHp)) : mhp;
      hpPctSum += Math.min(100, Math.round((hp / mhp) * 100));
      const _rawSt = Number(h.stress);
      const st = Number.isFinite(_rawSt) ? Math.max(0, Math.min(200, Math.round(_rawSt))) : 0;
      if (st > maxStress) maxStress = st;
      const eq = h.equip || h.equipment || {};
      gearSlotsFilled += Object.keys(eq).filter(k => eq[k] && typeof eq[k] === 'object').length;
    }

    const avgLevel = Number((lvSum / heroes.length).toFixed(1));
    const avgHpPct = Math.round(hpPctSum / heroes.length);
    const blockers = [];
    let score = 100;
    if (avgLevel < reqLevel) {
      blockers.push('underleveled');
      score -= Math.min(40, Math.round((reqLevel - avgLevel) * 18));
    }
    if (avgHpPct < 75) {
      blockers.push('low_party_hp');
      score -= 22;
    }
    if (maxStress >= 65) {
      blockers.push('high_party_stress');
      score -= 25;
    }
    if (nextDepth >= 4 && gearSlotsFilled < 8) {
      blockers.push('undergeared');
      score -= 18;
    }
    score = Math.max(0, Math.min(100, score));
    const ready = score >= 75 && blockers.length === 0;
    const summaryZh = ready
      ? `🌀 深渊第 ${nextDepth} 层冲刺就绪（${score}分 · 均级 Lv.${avgLevel} · 均血 ${avgHpPct}%）`
      : `🌀 深渊第 ${nextDepth} 层风险预警（${score}分 · 推荐 Lv.${reqLevel}+ · 短板：${blockers.join('/')}）`;
    const summaryEn = ready
      ? `🌀 Abyss Floor ${nextDepth} Ready (${score}/100 · Avg Lv.${avgLevel} · HP ${avgHpPct}%)`
      : `🌀 Abyss Floor ${nextDepth} Caution (${score}/100 · Rec Lv.${reqLevel}+ · Gaps: ${blockers.join('/')})`;

    return {
      ready,
      nextDepth,
      recommendedLevel: reqLevel,
      avgLevel,
      avgHpPct,
      maxStress,
      gearSlotsFilled,
      score,
      blockers,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  const ABYSS_FLOOR_MUTATORS = Object.freeze([
    { id: 'blood_moon', zh: '血月狂潮', en: 'Blood Moon Surge', effectZh: '敌方暴击 +8%，神话掉落 +15%', effectEn: 'Enemy Crit +8%, Mythic Drop +15%', counterZh: '优先携带护卫/减伤', counterEn: 'Bring Guard & Damage Mitigation' },
    { id: 'abyssal_chill', zh: '深渊极寒', en: 'Abyssal Permafrost', effectZh: '每回合全队压力 +4，元素反应伤害 +20%', effectEn: 'Party +4 Stress/turn, Reaction DMG +20%', counterZh: '带稳定减压与高频反应队', counterEn: 'Pair Stress Heal with Reaction Detonators' },
    { id: 'iron_carapace', zh: '黑曜硬壳', en: 'Obsidian Carapace', effectZh: '敌方护甲 +20%，破甲/持续伤害收益提升', effectEn: 'Enemy DEF +20%, Sunder/DoT amplified', counterZh: '推荐破甲、流血或瘟疫流派', counterEn: 'Use Sunder, Bleed, or Blight builds' },
    { id: 'void_echo', zh: '虚空回响', en: 'Void Echo', effectZh: '首领 2 阶段速度 +3，圣物掉落 +20%', effectEn: 'Boss Phase 2 SPD +3, Relic Drop +20%', counterZh: '预留眩晕与死门急救技能', counterEn: 'Hold Stun & emergency heal for Phase 2' },
    { id: 'golden_vault', zh: '黄金密室', en: 'Gilded Vault', effectZh: '金币与锻造矿 +35%，敌方血量 +15%', effectEn: 'Gold & Ore +35%, Enemy HP +15%', counterZh: '高收益资源层，建议满补给推进', counterEn: 'Prime farming floor; bring full supplies' }
  ]);

  function computeAbyssFloorForecast(currentDepth, opts) {
    const isEn = !!(opts && opts.forceEn) || detectIsEnglish();
    const rawD = Number(currentDepth);
    const depth = Number.isFinite(rawD) ? Math.max(0, Math.min(999, Math.floor(rawD))) : 0;
    const countRaw = Number(opts && opts.floors != null ? opts.floors : 3);
    const count = Number.isFinite(countRaw) ? Math.max(1, Math.min(5, Math.floor(countRaw))) : 3;
    const floors = [];
    for (let i = 1; i <= count; i++) {
      const fNum = depth + i;
      const mut = ABYSS_FLOOR_MUTATORS[(fNum - 1) % ABYSS_FLOOR_MUTATORS.length];
      const hpScalePct = Math.round((1 + fNum * 0.12) * 100);
      const dmgScalePct = Math.round((1 + fNum * 0.08) * 100);
      const mythicBonusPct = Math.min(120, Math.round(fNum * 6 + (mut.id === 'blood_moon' ? 15 : 0)));
      const isBossMilestone = (fNum % 5 === 0);
      floors.push({
        floor: fNum,
        isBossMilestone,
        mutatorId: mut.id,
        mutatorZh: mut.zh,
        mutatorEn: mut.en,
        effectZh: mut.effectZh,
        effectEn: mut.effectEn,
        counterZh: mut.counterZh,
        counterEn: mut.counterEn,
        hpScalePct,
        dmgScalePct,
        mythicBonusPct
      });
    }
    const nextF = floors[0];
    const summaryZh = `🔮 深渊前瞻（F${nextF.floor}–F${floors[floors.length - 1].floor}）：下层【${nextF.mutatorZh}】（敌血 ${nextF.hpScalePct}% · 神话掉率 +${nextF.mythicBonusPct}%）· ${nextF.counterZh}`;
    const summaryEn = `🔮 Abyss Forecast (F${nextF.floor}–F${floors[floors.length - 1].floor}): Next [${nextF.mutatorEn}] (Enemy HP ${nextF.hpScalePct}% · Mythic +${nextF.mythicBonusPct}%) · ${nextF.counterEn}`;
    return {
      currentDepth: depth,
      floors,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  function computeWeeklyExpeditionDigest(saveState, opts) {
    const isEn = (opts && opts.forceEn != null) ? !!opts.forceEn : detectIsEnglish();
    const g = (saveState && typeof saveState === 'object') ? saveState : {};
    const week = Math.max(1, Math.floor(Number.isFinite(Number(g.week)) && Number(g.week) > 0 ? Number(g.week) : 1));
    const bounties = getWeeklyBounties(week, g.saveId || 'default');
    const activeBounty = getBountyById(g.activeBountyId);
    const codexCnt = Array.isArray(g.discoveredReactions) ? g.discoveredReactions.length : 0;
    const codexPct = Math.min(100, Math.round((codexCnt / 48) * 100));
    const abyssBest = Number.isFinite(Number(g.abyssBestFloor)) ? Math.max(0, Math.floor(Number(g.abyssBestFloor))) : 0;
    const focusZh = activeBounty
      ? `执行悬赏【${activeBounty.zh}】`
      : (week < 8 ? '积攒矿石打造 +3 过渡套并觉醒流派' : '冲刺首领掉落专属基底与高阶无尽深渊');
    const focusEn = activeBounty
      ? `Complete Bounty [${activeBounty.en}]`
      : (week < 8 ? 'Craft +3 gear & awaken Stage-1 doctrines' : 'Farm Regional Boss Implicits & push Endless Abyss');
    const summaryText = isEn
      ? `📅 Week ${week} Digest · Codex ${codexPct}% · Abyss F${abyssBest} · Focus: ${focusEn}`
      : `📅 第 ${week} 周简报 · 反应图鉴 ${codexPct}% · 深渊第 ${abyssBest} 层 · 本周重点：${focusZh}`;
    return {
      week,
      weeklyBountiesCount: bounties.length,
      activeBountyId: activeBounty ? activeBounty.id : null,
      codexPct,
      abyssBestFloor: abyssBest,
      focusText: isEn ? focusEn : focusZh,
      summaryText
    };
  }


  // H14-13: Score this week's bounties against party HP/stress/elemental profile to recommend highest-EV lowest-risk pact
  function recommendBestWeeklyBountyForParty(week, party, opts) {
    const isEn = (opts && opts.forceEn != null) ? !!opts.forceEn : detectIsEnglish();
    const w = Math.max(1, Math.floor(Number.isFinite(Number(week)) && Number(week) > 0 ? Number(week) : 1));
    const saveId = (opts && typeof opts.saveId === 'string' && opts.saveId) ? opts.saveId : 'default';
    const bounties = getWeeklyBounties(w, saveId);
    const heroes = Array.isArray(party) ? party.filter((h) => h && !h.dead) : [];

    let hpSum = 0;
    let maxStress = 0;
    const elemSet = Object.create(null);
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      const maxHp = Math.max(1, Number(h.maxHp || (h.stats && h.stats.maxHp) || 100));
      const hp = Math.max(0, Number(h.hp != null ? h.hp : maxHp));
      hpSum += (hp / maxHp) * 100;
      const st = Math.max(0, Number(h.stress || 0));
      if (st > maxStress) maxStress = st;
      if (Array.isArray(h.skills)) {
        h.skills.forEach((sk) => {
          if (sk && typeof sk.elem === 'string' && sk.elem && sk.elem !== '__proto__') elemSet[sk.elem] = true;
        });
      }
    }
    const avgHpPct = heroes.length ? Math.round(hpSum / heroes.length) : 100;
    const elemCount = (opts && Number.isFinite(Number(opts.elemCount))) ? Math.max(0, Math.floor(Number(opts.elemCount))) : Object.keys(elemSet).length;

    const ranked = bounties.map((b) => {
      const cm = (b && b.combatMod) || {};
      const rm = (b && b.rewardMod) || {};
      let score = 50;
      score += Number(rm.goldPct || 0) * 0.9;
      score += Number(rm.oreBonus || 0) * 10;
      score += Number(rm.heirloomBonus || 0) * 14;
      score += Number(cm.heroDmgPct || 0) * 1.4;
      score += Number(cm.heroReactDmgPct || 0) * (elemCount >= 2 ? 1.5 : 0.4);
      if (Number(cm.startStressAdd || 0) > 0) {
        if (maxStress >= 50) score -= 32;
        else if (maxStress >= 30) score -= 14;
        else score += 6;
      }
      if (Number(cm.enemyHpPct || 0) > 0 || Number(cm.enemyProtAdd || 0) > 0) {
        if (avgHpPct < 60) score -= 18;
      }
      if (Number(cm.enemyDmgPct || 0) > 0 && avgHpPct < 70) score -= 22;
      score = Math.max(0, Math.min(100, Math.round(score)));
      return {
        id: b.id,
        zh: b.zh,
        en: b.en,
        icon: b.icon || '📜',
        fitScore: score,
        riskText: isEn ? (b.riskEn || '') : (b.riskZh || ''),
        rewardText: isEn ? (b.rewardEn || '') : (b.rewardZh || '')
      };
    }).sort((a, b) => b.fitScore - a.fitScore);

    const best = ranked[0] || null;
    const summaryText = best
      ? (isEn
          ? `📜 Recommended W${w} Pact: ${best.icon} ${best.en} (Fit ${best.fitScore}/100 · ${best.rewardText})`
          : `📜 第 ${w} 周推荐契约：${best.icon}【${best.zh}】（契合度 ${best.fitScore}分 · ${best.rewardText}）`)
      : '';
    return {
      ok: !!best,
      week: w,
      avgHpPct,
      maxStress,
      elemCount,
      best,
      ranked,
      summaryText
    };
  }

  const api = {
    RESONANCE_CONFIG,
    ABYSSAL_BOUNTIES,
    BOUNTY_BY_ID,
    detectIsEnglish,
    formatResonancePillLabel,
    formatBountyCardTexts,
    getWeeklyBounties,
    getBountyById,
    recommendBestWeeklyBounty,
    computeWeeklyExpeditionBonusPreview,
    applyBountyToCombatState,
    computeBountyRewardBonus,
    onResonanceTrigger,
    onRoundDecay,
    computeBossImplicitSynergyTips,
    computeNextMilestoneNudge,
    computeAbyssPushReadiness,
    ABYSS_FLOOR_MUTATORS,
    computeAbyssFloorForecast,
    computeWeeklyExpeditionDigest,
    recommendBestWeeklyBountyForParty,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.DDRetention = api;
  if (typeof global !== 'undefined' && global.DDEvents && typeof global.DDEvents.on === 'function') {
    global.DDEvents.on('sanctuary:refresh', function (ev) {
      try {
        var st = (ev && ev.state) || (global && global.G) || {};
        var party = Array.isArray(st.party) ? st.party : [];
        var depth = (st.abyss && st.abyss.maxDepth) || 1;
        var pushInfo = computeAbyssPushReadiness(party, depth);
        var forecast = computeAbyssFloorForecast(depth);
        var bountyRec = recommendBestWeeklyBountyForParty(st.week || 1, party);
        if (ev && typeof ev.onResult === 'function') ev.onResult({ pushInfo: pushInfo, forecast: forecast, bountyRec: bountyRec });
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
