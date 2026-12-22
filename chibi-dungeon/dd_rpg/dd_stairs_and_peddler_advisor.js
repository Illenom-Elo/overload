/* Overload Chibi-Dungeon — M5_R71 Abyss Stairs Risk Advisor & Peddler Stock Bar
 * Pure-data descent readiness assessment (Safe / Caution / Extract) + 1-tap stair ration heal + peddler live inventory shortage bar.
 */
(function (root) {
  'use strict';

  const STYLE_ID = 'dd-m5-r71-stairs-peddler-style';

  const PEDDLER_KEYS = [
    { id: 'torch', icon: '🔥', zh: '火把', en: 'Torch', lowAt: 3 },
    { id: 'food', icon: '🍖', zh: '食物', en: 'Food', lowAt: 4 },
    { id: 'shovel', icon: '⛏️', zh: '铁铲', en: 'Shovel', lowAt: 1 },
    { id: 'key', icon: '🗝️', zh: '钥匙', en: 'Key', lowAt: 1 },
    { id: 'firewood', icon: '🪵', zh: '柴火', en: 'Wood', lowAt: 1 }
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
      .dd-stairs-advisor {
        margin: 8px 0 10px;
        padding: 9px 11px;
        border-radius: 10px;
        background: rgba(18, 15, 30, 0.9);
        border: 1px solid rgba(255, 214, 112, 0.34);
        text-align: left;
        box-sizing: border-box;
      }
      .dd-stairs-advisor.is-safe { border-color: rgba(74, 222, 128, 0.52); }
      .dd-stairs-advisor.is-caution { border-color: rgba(251, 191, 36, 0.62); }
      .dd-stairs-advisor.is-extract { border-color: rgba(248, 113, 113, 0.72); }
      .dd-stairs-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 6px;
      }
      .dd-stairs-verdict {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 800;
      }
      .dd-stairs-advisor.is-safe .dd-stairs-verdict {
        background: rgba(74, 222, 128, 0.18);
        color: #a7f3c0;
      }
      .dd-stairs-advisor.is-caution .dd-stairs-verdict {
        background: rgba(251, 191, 36, 0.2);
        color: #fde68a;
      }
      .dd-stairs-advisor.is-extract .dd-stairs-verdict {
        background: rgba(248, 113, 113, 0.22);
        color: #fecaca;
      }
      .dd-stairs-metrics {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        margin-bottom: 6px;
      }
      .dd-stairs-chip {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 7px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 700;
        background: rgba(255, 255, 255, 0.08);
        color: #ece1cb;
      }
      .dd-stairs-chip.is-warn {
        background: rgba(248, 113, 113, 0.2);
        color: #fecaca;
      }
      .dd-stairs-chip.is-bonus {
        background: rgba(56, 189, 248, 0.16);
        color: #bae6fd;
      }
      .dd-stairs-quick-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        margin-top: 6px;
      }
      .dd-stairs-quick-btn {
        min-height: 44px;
        padding: 6px 12px;
        border-radius: 8px;
        border: 1px solid rgba(74, 222, 128, 0.55);
        background: rgba(22, 78, 52, 0.72);
        color: #d1fae5;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }
      .dd-peddler-stock {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 5px;
        margin: 6px 0 10px;
        padding: 7px 9px;
        border-radius: 9px;
        background: rgba(18, 15, 30, 0.85);
        border: 1px solid rgba(255, 214, 112, 0.28);
      }
      .dd-peddler-chip {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 7px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 700;
        background: rgba(255, 255, 255, 0.08);
        color: #eadfc8;
      }
      .dd-peddler-chip.is-low {
        background: rgba(251, 146, 60, 0.22);
        border: 1px solid rgba(251, 146, 60, 0.58);
        color: #fed7aa;
      }
      .q-btn.dd-peddler-need {
        box-shadow: 0 0 0 1.5px rgba(251, 191, 36, 0.75);
      }
      .q-btn.dd-stairs-rec-btn {
        box-shadow: 0 0 0 2px rgba(255, 224, 128, 0.85);
      }
    `;
    document.head.appendChild(st);
  }

  function resolveMaxHp(hero, getHeroMaxHp) {
    if (typeof getHeroMaxHp === 'function') {
      const v = Number(getHeroMaxHp(hero));
      if (v > 0) return v;
    }
    return Math.max(1, Number((hero && hero.maxHp) || (hero && hero.stats && hero.stats.maxHp) || 30));
  }

  function assessDescentReadiness(G, exp, getHeroMaxHp) {
    const roster = Array.isArray(G && G.roster) ? G.roster : [];
    const partyUids = Array.isArray(G && G.partyUids) ? G.partyUids : [];
    const party = partyUids
      .map(function (uid) { return roster.find(function (h) { return h && h.uid === uid; }); })
      .filter(Boolean);

    let sumHpPct = 0;
    let minHpPct = 100;
    let lowHpHero = null;
    let maxStress = 0;
    let highStressHero = null;
    let afflictedCount = 0;
    let injuredCount = 0;

    for (let i = 0; i < party.length; i++) {
      const h = party[i];
      const maxHp = resolveMaxHp(h, getHeroMaxHp);
      const hp = Math.max(0, Number(h.hp != null ? h.hp : maxHp));
      const pct = Math.round((hp / maxHp) * 100);
      sumHpPct += pct;
      if (pct < minHpPct) {
        minHpPct = pct;
        lowHpHero = h;
      }
      const st = Math.max(0, Math.round(Number(h.stress || 0)));
      if (st > maxStress) {
        maxStress = st;
        highStressHero = h;
      }
      if (h.resolveState && h.resolveState.type === 'affliction') afflictedCount++;
      if (h.injured) injuredCount++;
    }

    const avgHpPct = party.length ? Math.round(sumHpPct / party.length) : 100;
    const sup = (exp && exp.supplies) || {};
    const food = Number(sup.food || 0);
    const torch = Math.round(Number((exp && exp.torch) || 0));
    const lootSummary = {
      gold: Number((exp && (exp.pendingGold != null ? exp.pendingGold : exp.lootGold)) || 0),
      ore: Number((exp && (exp.pendingOre != null ? exp.pendingOre : exp.lootOre)) || 0),
      heirlooms: Number((exp && (exp.pendingHeirlooms != null ? exp.pendingHeirlooms : exp.lootHeirlooms)) || 0),
      items: Array.isArray(exp && exp.pendingItems)
        ? exp.pendingItems.length
        : (Array.isArray(exp && exp.lootItems) ? exp.lootItems.length : 0)
    };

    let verdict = 'safe';
    const reasonsZh = [];
    const reasonsEn = [];

    if (minHpPct < 45 || maxStress >= 80 || afflictedCount > 0 || injuredCount > 0) {
      verdict = 'extract';
      if (minHpPct < 45 && lowHpHero) {
        reasonsZh.push((lowHpHero.zh_name || '队员') + ' 血量仅 ' + minHpPct + '%');
        reasonsEn.push((lowHpHero.en_name || lowHpHero.zh_name || 'Hero') + ' at ' + minHpPct + '% HP');
      }
      if (maxStress >= 80 && highStressHero) {
        reasonsZh.push((highStressHero.zh_name || '队员') + ' 压力 ' + maxStress);
        reasonsEn.push((highStressHero.en_name || highStressHero.zh_name || 'Hero') + ' Stress ' + maxStress);
      }
      if (afflictedCount > 0) {
        reasonsZh.push(afflictedCount + '人折磨');
        reasonsEn.push(afflictedCount + ' Afflicted');
      }
      if (injuredCount > 0) {
        reasonsZh.push(injuredCount + '人重伤');
        reasonsEn.push(injuredCount + ' Injured');
      }
    } else if (avgHpPct < 70 || minHpPct < 60 || maxStress >= 55) {
      verdict = 'caution';
      if (avgHpPct < 70) {
        reasonsZh.push('全队均血 ' + avgHpPct + '%');
        reasonsEn.push('Avg HP ' + avgHpPct + '%');
      }
      if (maxStress >= 55) {
        reasonsZh.push('最高压力 ' + maxStress);
        reasonsEn.push('Peak Stress ' + maxStress);
      }
    } else {
      reasonsZh.push('全队均血 ' + avgHpPct + '% · 压力可控');
      reasonsEn.push('Avg HP ' + avgHpPct + '% · Stress steady');
    }

    const canQuickEat = food > 0 && minHpPct < 85 && Boolean(lowHpHero);

    return {
      verdict,
      partyCount: party.length,
      avgHpPct,
      minHpPct,
      lowHpHero,
      maxStress,
      highStressHero,
      afflictedCount,
      injuredCount,
      torch,
      food,
      lootSummary,
      reasonsZh,
      reasonsEn,
      canQuickEat
    };
  }

  function summarizePeddlerInventory(exp) {
    const sup = (exp && exp.supplies) || {};
    const items = PEDDLER_KEYS.map(function (k) {
      const qty = Number(sup[k.id] || 0);
      return {
        id: k.id,
        icon: k.icon,
        zh: k.zh,
        en: k.en,
        qty,
        low: qty < k.lowAt
      };
    });
    return {
      items,
      lowIds: items.filter(function (x) { return x.low; }).map(function (x) { return x.id; })
    };
  }

  function enhanceStairsCard(container, G, exp, opts) {
    if (typeof document === 'undefined' || !container || !G || !exp) return null;
    injectStyles();

    const isEn = Boolean(opts && opts.isEn);
    const getHeroMaxHp = opts && opts.getHeroMaxHp;
    const assessment = assessDescentReadiness(G, exp, getHeroMaxHp);
    const card = container.querySelector('.prop-card');
    if (!card) return assessment;

    const old = card.querySelector('#ddStairsAdvisorBox');
    if (old) old.remove();

    const verdictLabel = assessment.verdict === 'safe'
      ? (isEn ? '🟢 Safe to Descend' : '🟢 续航充沛 · 推荐贪层')
      : (assessment.verdict === 'caution'
        ? (isEn ? '🟡 Caution — Prep First' : '🟡 状态偏紧 · 建议先补给/换装')
        : (isEn ? '🔴 High Risk — Safe Extract Advised' : '🔴 风险偏高 · 强烈建议安全撤离'));

    const nextTorch = Math.min(100, assessment.torch + 25);
    const lootAtStake = assessment.lootSummary.gold + 'G · ' + assessment.lootSummary.ore + '⚒️ · ' + assessment.lootSummary.heirlooms + '🏺 · ' + assessment.lootSummary.items + (isEn ? ' Gear' : '件装备');

    const box = document.createElement('div');
    box.id = 'ddStairsAdvisorBox';
    box.className = 'dd-stairs-advisor is-' + assessment.verdict;
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', isEn ? 'Stairs descent risk advisor' : '阶梯下探风险评估');
    box.innerHTML =
      '<div class="dd-stairs-head">' +
        '<span class="dd-stairs-verdict">' + verdictLabel + '</span>' +
        '<span class="dd-stairs-chip">' + esc((isEn ? assessment.reasonsEn : assessment.reasonsZh).slice(0, 2).join(' · ')) + '</span>' +
      '</div>' +
      '<div class="dd-stairs-metrics">' +
        '<span class="dd-stairs-chip' + (assessment.minHpPct < 55 ? ' is-warn' : '') + '">❤️ ' + (isEn ? 'Avg ' : '均血 ') + assessment.avgHpPct + '% (' + (isEn ? 'Min ' : '最低 ') + assessment.minHpPct + '%)</span>' +
        '<span class="dd-stairs-chip' + (assessment.maxStress >= 65 ? ' is-warn' : '') + '">🕯️ ' + (isEn ? 'Max Stress ' : '最高压力 ') + assessment.maxStress + '</span>' +
        '<span class="dd-stairs-chip is-bonus">📦 ' + (isEn ? 'Descent Bonus: ' : '下层补给箱：') + '+4🍖 +3🔥 +2⛏️ (🔥→' + nextTorch + ')</span>' +
        '<span class="dd-stairs-chip">💰 ' + (isEn ? 'At Stake: ' : '撤离保底：') + lootAtStake + '</span>' +
      '</div>' +
      (assessment.canQuickEat && typeof (opts && opts.onQuickEat) === 'function'
        ? '<div class="dd-stairs-quick-row"><button type="button" class="dd-stairs-quick-btn" id="btnStairsQuickEat" aria-label="' +
          esc(isEn ? ('Quick feed ' + (assessment.lowHpHero.en_name || assessment.lowHpHero.zh_name)) : ('阶梯补粮回血：' + assessment.lowHpHero.zh_name)) + '">🍖 ' +
            (isEn
              ? ('Quick Feed ' + esc(assessment.lowHpHero.en_name || assessment.lowHpHero.zh_name) + ' (-1 Food)')
              : ('阶梯补粮回血：' + esc(assessment.lowHpHero.zh_name) + '（消耗1🍖，余' + assessment.food + '）')) +
          '</button></div>'
        : '');

    const actions = card.querySelector('.prop-actions');
    if (actions && actions.parentNode === card) {
      card.insertBefore(box, actions);
    } else {
      card.appendChild(box);
    }

    const descendBtn = card.querySelector('#btnDescendFloor');
    const extractBtn = card.querySelector('#btnSafeExtract');
    if (descendBtn) descendBtn.classList.toggle('dd-stairs-rec-btn', assessment.verdict === 'safe');
    if (extractBtn) extractBtn.classList.toggle('dd-stairs-rec-btn', assessment.verdict === 'extract');

    const eatBtn = box.querySelector('#btnStairsQuickEat');
    if (eatBtn && typeof (opts && opts.onQuickEat) === 'function') {
      eatBtn.onclick = function () {
        try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('heal', { gainScale: 0.8 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        opts.onQuickEat(assessment.lowHpHero);
      };
    }

    return assessment;
  }

  function enhancePeddlerCard(container, G, exp, opts) {
    if (typeof document === 'undefined' || !container || !exp) return null;
    injectStyles();

    const isEn = Boolean(opts && opts.isEn);
    const inv = summarizePeddlerInventory(exp);
    const card = container.querySelector('.prop-card');
    if (!card) return inv;

    const old = card.querySelector('#ddPeddlerStockBar');
    if (old) old.remove();

    const bar = document.createElement('div');
    bar.id = 'ddPeddlerStockBar';
    bar.className = 'dd-peddler-stock';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', isEn ? 'Peddler supply stock summary' : '地牢行商补给库存概览');
    bar.innerHTML = inv.items.map(function (it) {
      return '<span class="dd-peddler-chip' + (it.low ? ' is-low' : '') + '" data-peddler-stock="' + it.id + '">' +
        it.icon + (isEn ? it.en : it.zh) + ' ×' + it.qty + (it.low ? (isEn ? ' (Low)' : ' 偏少') : '') +
      '</span>';
    }).join('');

    const actions = card.querySelector('.prop-actions');
    if (actions && actions.parentNode === card) {
      card.insertBefore(bar, actions);
    } else {
      card.appendChild(bar);
    }

    card.querySelectorAll('[data-buy]').forEach(function (btn) {
      const k = String(btn.dataset.buy || '').split(':')[0];
      btn.classList.toggle('dd-peddler-need', !btn.disabled && inv.lowIds.includes(k));
    });

    return inv;
  }

  const api = {
    assessDescentReadiness,
    summarizePeddlerInventory,
    enhanceStairsCard,
    enhancePeddlerCard
  };

  root.DDStairsAndPeddlerAdvisor = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
