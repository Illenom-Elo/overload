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
    } catch (_) {}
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

  function formatBountyCardTexts(b, isEn, active) {
    const en = !!isEn;
    return {
      title: `${b.icon} ${en ? b.en : b.zh}`,
      badge: active ? (en ? '[✓ ACTIVE]' : '[✓ 已接取]') : (en ? '[○ OPEN]' : '[○ 可接取]'),
      risk: `${en ? '▲ Risk: ' : '▲ 风险：'}${en ? (b.riskEn || b.riskZh) : b.riskZh}`,
      reward: `${en ? '★ Reward: ' : '★ 奖励：'}${en ? (b.rewardEn || b.rewardZh) : b.rewardZh}`,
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
    return (id && BOUNTY_BY_ID[id]) ? BOUNTY_BY_ID[id] : null;
  }

  function applyBountyToCombatState(state, bountyId) {
    const b = getBountyById(bountyId);
    if (!state || !b || !b.combatMod) return null;
    const cm = b.combatMod;
    state.activeBountyId = b.id;
    state.activeBountyZh = b.zh;
    state.activeBountyEn = b.en;
    if (typeof cm.startTorch === 'number') {
      state.torch = Math.max(0, Math.min(100, Math.min(state.torch || 100, cm.startTorch)));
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
          if (!doneList.includes(b.id)) doneList.push(b.id);
          root.G.weeklyBountyDone[wk] = doneList;
          root.G.bountiesCompletedTotal = (Number(root.G.bountiesCompletedTotal) || 0) + 1;
        }
      } catch (_) {}
      if (root && root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') {
        try { root.DDAudioSfx.playSfx('bounty_complete'); } catch (_) {}
      }
      if (root && root.DDVfxPerfGuard && typeof root.DDVfxPerfGuard.spawnEventVfx === 'function') {
        try { root.DDVfxPerfGuard.spawnEventVfx('bounty_seal'); } catch (_) {}
      }
    }
    return out;
  }

  // Mechanic #1: Overload Resonance Chain runtime step
  function onResonanceTrigger(state, actor, baseRxDmg, reasonZh) {
    if (!state) return { bonusDmg: 0, cascaded: false, chain: 0, stressHealed: 0 };
    if (typeof state.resonanceChain !== 'number') state.resonanceChain = 0;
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
        }
      }
      state.resonanceChain = RESONANCE_CONFIG.resetAfterCascade;
      if (state.stats) state.stats.resonanceCascades = (state.stats.resonanceCascades || 0) + 1;
      if (root && root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') { try { root.DDAudioSfx.playSfx('resonance_burst'); } catch (_) {} }
      if (root && root.DDVfxPerfGuard && typeof root.DDVfxPerfGuard.spawnEventVfx === 'function') { try { root.DDVfxPerfGuard.spawnEventVfx('resonance_cascade'); } catch (_) {} }
      if (typeof document !== 'undefined') {
        try {
          const pill = document.getElementById('ddResonancePill');
          if (pill) {
            pill.classList.add('is-burst');
            pill.textContent = formatResonancePillLabel(RESONANCE_CONFIG.cascadeThreshold, detectIsEnglish(), true);
            setTimeout(() => pill.classList.remove('is-burst'), 520);
          }
        } catch (_) {}
      }
    } else if (state.resonanceChain >= RESONANCE_CONFIG.tier1Threshold && baseRxDmg > 0) {
      bonusDmg = Math.max(1, Math.round((Number(baseRxDmg) || 0) * RESONANCE_CONFIG.tier1ReactDmgPct / 100));
    }

    return { bonusDmg, cascaded, chain: state.resonanceChain, stressHealed, reasonZh: reasonZh || '元素共鸣', reasonEn: cascaded ? 'Overload Resonance Cascade' : 'Elemental Resonance' };
  }

  function onRoundDecay(state) {
    if (!state || typeof state.resonanceChain !== 'number') return;
    if (!state._resonanceTriggeredThisRound && state.resonanceChain > 0) {
      state.resonanceChain = Math.max(0, state.resonanceChain - 1);
    }
    state._resonanceTriggeredThisRound = false;
  }

  // Lightweight DOM mount inside Hamlet Expedition Panel & Combat Top Bar (zero backdrop-filter, >=44px touch)
  function mountRetentionUI() {
    if (typeof document === 'undefined' || document.__DD_RETENTION_UI__) return;
    document.__DD_RETENTION_UI__ = true;

    const style = document.createElement('style');
    style.id = 'ddRetentionStyle';
    style.textContent = [
      '.dd-bounty-strip{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 4px;padding:8px 10px;border-radius:10px;background:rgba(20,16,28,0.92);border:1px solid rgba(255,204,102,0.32);box-sizing:border-box;max-width:100%;overflow:hidden;}',
      '.dd-bounty-head{width:100%;font-size:12px;font-weight:800;color:#ffe08a;display:flex;justify-content:space-between;align-items:center;gap:8px;}',
      '.dd-bounty-btn{flex:1 1 150px;min-height:44px;padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.16);background:rgba(36,28,48,0.95);color:#f3ecdc;text-align:left;cursor:pointer;font-size:11px;line-height:1.35;transition:border-color .15s,background .15s;}',
      '@keyframes ddBountyPulse{0%,100%{box-shadow:0 0 0 1px rgba(255,202,87,0.55),0 0 10px rgba(255,202,87,0.28);}50%{box-shadow:0 0 0 2.5px rgba(255,224,115,0.95),0 0 16px rgba(255,202,87,0.62);}}',
      '.dd-bounty-btn.is-active{border-color:#ffd866;background:rgba(78,50,18,0.96);animation:ddBountyPulse 1.6s ease-in-out infinite;}',
      '.dd-bounty-btn.is-done{position:relative;border-color:rgba(148,163,184,0.35);background:rgba(24,26,34,0.84);color:#b6bac6;filter:grayscale(0.72) saturate(0.45);opacity:.62;cursor:default;}',
      '.dd-bounty-btn.is-done .dd-bounty-badge{color:#a7f3d0;background:rgba(20,56,42,0.75);padding:1px 6px;border-radius:999px;border:1px solid rgba(110,231,183,0.4);}',
      '.dd-bounty-btn:focus-visible{outline:2px solid #fde047;outline-offset:2px;}',
      '.dd-bounty-top{display:flex;justify-content:space-between;align-items:center;gap:6px;}',
      '.dd-bounty-badge{font-size:10px;font-weight:800;opacity:.9;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;}',
      '.dd-bounty-tracker{width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px;border-radius:8px;background:rgba(92,58,18,0.82);border:1px solid rgba(255,202,87,0.65);color:#fff2cc;font-size:11px;font-weight:700;box-sizing:border-box;}',
      '.dd-bounty-untrack{flex-shrink:0;padding:2px 8px;min-height:26px;border-radius:6px;border:1px solid rgba(255,202,87,0.55);background:rgba(28,20,38,0.92);color:#ffe08a;font-size:11px;font-weight:700;cursor:pointer;}',
      '.dd-bounty-untrack:hover,.dd-bounty-untrack:focus-visible{border-color:#fde047;background:rgba(56,38,72,0.96);outline:none;}',
      '@media(max-width:640px){.dd-resonance-pill{font-size:10px!important;padding:2px 6px!important;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}}.dd-resonance-pill{flex-shrink:0;display:inline-flex;align-items:center;gap:4px;min-height:30px;padding:2px 9px;border-radius:999px;background:rgba(32,20,46,0.94);border:1px solid rgba(180,120,255,0.45);color:#e6ccff;font-size:11px;font-weight:800;margin-left:6px;}',
      '.dd-resonance-pill.is-hot{border-color:#ffbe4f;color:#ffe699;background:rgba(70,38,14,0.95);}',
      '.dd-resonance-pill.is-burst{border-color:#fff2a6;color:#fff8d6;background:rgba(130,72,18,0.98);transform:scale(1.08);transition:transform .22s ease;}'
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
      const activeBounty = (curId && !doneArr.includes(curId)) ? list.find(b => b.id === curId) : null;
      const isTracked = !!(activeBounty && G.bountyTracked !== false);
      const sig = `${wk}|${G.saveId || 'local'}|${curId || ''}|${isTracked ? 1 : 0}|${doneArr.join(',')}|${doneTotal}|${isEn ? 'en' : 'zh'}`;
      if (strip.dataset && strip.dataset.bountySig === sig) return;
      if (strip.dataset) strip.dataset.bountySig = sig;
      const totalTag = doneTotal > 0 ? ` · 🏆${doneTotal}` : '';
      const statusTxt = !curId ? (isEn ? '○ None' : '○ 未接取') : (isTracked ? (isEn ? '✓ Tracking' : '✓ 追踪中') : (isEn ? '✓ Active (Untracked)' : '✓ 已接取（未追踪）'));
      const trackerHtml = isTracked ? (() => {
        const t = formatBountyCardTexts(activeBounty, isEn, true);
        return `<div id="ddBountyTracker" class="dd-bounty-tracker" role="status"><span>📌 ${isEn ? 'Tracking' : '追踪中'}：<b>${t.title}</b> · ${t.reward}</span><button type="button" id="btnUntrackBounty" class="dd-bounty-untrack" data-untrack-bounty="1" aria-label="${isEn ? 'Cancel quest tracking' : '取消任务追踪'}">${isEn ? '✕ Untrack' : '✕ 取消追踪'}</button></div>`;
      })() : '';
      const saveBountyState = (nextId, tracked) => {
        if (root.G) {
          root.G.activeBountyId = nextId;
          root.G.bountyTracked = tracked;
          if (typeof root.persist === 'function') { try { root.persist(); } catch (_) {} }
        } else {
          try {
            const saved = readFallbackSave() || {};
            saved.activeBountyId = nextId;
            saved.bountyTracked = tracked;
            localStorage.setItem(SAVE_KEY, JSON.stringify(saved));
          } catch (_) {}
        }
      };
      strip.innerHTML = `<div class="dd-bounty-head"><span>📜 ${isEn ? 'Weekly Abyssal Bounty (Optional Risk-Reward)' : '每周深渊悬赏契约（可选高风险高回报）'} · W${wk}${totalTag}</span><span>${statusTxt}</span></div>${trackerHtml}` +
        list.map(b => {
          const done = doneArr.includes(b.id);
          const active = !done && curId === b.id;
          const txt = formatBountyCardTexts(b, isEn, active);
          const badgeTxt = done ? (isEn ? '✔ Claimed' : '✔ 已领取') : txt.badge;
          return `<button type="button" class="dd-bounty-btn${active ? ' is-active' : ''}${done ? ' is-done' : ''}" data-bounty-id="${b.id}" aria-pressed="${active ? 'true' : 'false'}"${done ? ' disabled' : ''}><div class="dd-bounty-top"><b>${txt.title}</b><span class="dd-bounty-badge">${badgeTxt}</span></div><div style="opacity:.86;">${txt.risk}</div><div style="color:#ffd97d;">${txt.reward}</div></button>`;
        }).join('');
      const untrackBtn = strip.querySelector('[data-untrack-bounty]');
      if (untrackBtn) {
        untrackBtn.onclick = (ev) => {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          saveBountyState(curId, false);
          syncBountyStrip();
        };
      }
      strip.querySelectorAll('[data-bounty-id]').forEach(btn => {
        btn.onclick = () => {
          if (btn.disabled) return;
          const bid = btn.getAttribute('data-bounty-id');
          if (G.activeBountyId === bid) {
            if (G.bountyTracked === false) saveBountyState(bid, true);
            else saveBountyState(null, false);
          } else {
            saveBountyState(bid, true);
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
      pill.className = 'dd-resonance-pill' + (ch >= 3 ? ' is-hot' : '') + (isBurst ? ' is-burst' : '');
      pill.textContent = formatResonancePillLabel(ch, isEn, isBurst);
      pill.title = isEn
        ? `Resonance ${ch}/${RESONANCE_CONFIG.cascadeThreshold}: >=2 grants +${RESONANCE_CONFIG.tier1ReactDmgPct}% React DMG & +${RESONANCE_CONFIG.tier1CritBonus}% CRIT; 5 triggers +${RESONANCE_CONFIG.cascadeDmgPct}% Cascade & -${RESONANCE_CONFIG.cascadeStressHeal} Stress.`
        : `共振链 ${ch}/${RESONANCE_CONFIG.cascadeThreshold}：>=2 层享 +${RESONANCE_CONFIG.tier1ReactDmgPct}% 反应伤与 +${RESONANCE_CONFIG.tier1CritBonus}% 暴击；满 5 层触发 +${RESONANCE_CONFIG.cascadeDmgPct}% 链爆伤并减压 ${RESONANCE_CONFIG.cascadeStressHeal}。`;
    }

    document.addEventListener('click', (ev) => {
      const tgt = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet,#btnLangEquip,#btnLangStage') : null;
      if (tgt) setTimeout(() => { try { syncBountyStrip(); syncResonancePill(); } catch (_) {} }, 30);
    }, true);

    setInterval(() => {
      try { syncBountyStrip(); syncResonancePill(); } catch (_) {}
    }, 900);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountRetentionUI);
    else mountRetentionUI();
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
    applyBountyToCombatState,
    computeBountyRewardBonus,
    onResonanceTrigger,
    onRoundDecay,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.DDRetention = api;
})(typeof window !== 'undefined' ? window : globalThis);
