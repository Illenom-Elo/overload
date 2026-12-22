/* M5_R66: Dungeon Campfire Squad Triage Strip & One-Tap Smart Camp Plan
 * Enriches the active campfire card inside renderExplorationProp() when exp.activeCamp is open:
 *   1. Shows live squad triage pills (avg/min HP%, max Stress, Torch, Injured/Diseased counts)
 *   2. Computes a need-ranked camp skill plan fitting within remaining ac.points (prevent ambush,
 *      cure disease/injury, heal low HP, relieve high stress, boost torch/offense)
 *   3. Highlights recommended .camp-skill-btn cards and offers a 44px one-tap "⚡ 一键执行推荐扎营" CTA
 *   4. Ensures campfire skill buttons and #btnFinishCamp meet >=44px mobile touch targets
 * Zero backdrop-filter, zero MutationObserver, 100% pure-function unit-testable.
 */
(function (root) {
  'use strict';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getMaxHpSafe(hero, getHeroMaxHpFn) {
    if (typeof getHeroMaxHpFn === 'function') {
      var v = Number(getHeroMaxHpFn(hero));
      if (isFinite(v) && v > 0) return v;
    }
    var s = hero && hero.stats && Number(hero.stats.maxHp);
    if (isFinite(s) && s > 0) return s;
    return Math.max(1, Number(hero && hero.maxHp) || 50);
  }

  function computeCampTriagePlan(state, campSkills, opts) {
    opts = opts || {};
    var g = state || {};
    var exp = g.exp || {};
    var ac = exp.activeCamp || { points: 0, used: [], guarded: false };
    var skills = Array.isArray(campSkills) ? campSkills : [];
    var roster = Array.isArray(g.roster) ? g.roster : [];
    var partyUids = Array.isArray(g.partyUids) ? g.partyUids : [];
    var party = partyUids.map(function (u) {
      return roster.find(function (h) { return h && h.uid === u; });
    }).filter(Boolean);

    var sumHpPct = 0;
    var minHpPct = 100;
    var maxStress = 0;
    var injuredCount = 0;
    var diseasedCount = 0;

    for (var i = 0; i < party.length; i++) {
      var h = party[i];
      var mhp = getMaxHpSafe(h, opts.getHeroMaxHp);
      var hp = Math.max(0, Number(h.hp) || 0);
      var pct = Math.round((hp / mhp) * 100);
      sumHpPct += pct;
      if (pct < minHpPct) minHpPct = pct;
      var st = Math.max(0, Number(h.stress) || 0);
      if (st > maxStress) maxStress = st;
      if (h.injured) injuredCount++;
      if (Array.isArray(h.diseases) && h.diseases.length > 0) diseasedCount++;
    }
    var avgHpPct = party.length ? Math.round(sumHpPct / party.length) : 100;
    if (!party.length) minHpPct = 100;
    var torch = Math.max(0, Math.min(100, Math.round(Number(exp.torch) || 0)));

    var usedSet = {};
    var usedArr = Array.isArray(ac.used) ? ac.used : [];
    for (var u = 0; u < usedArr.length; u++) usedSet[usedArr[u]] = true;

    var scored = [];
    for (var s = 0; s < skills.length; s++) {
      var sk = skills[s];
      if (!sk || !sk.id || usedSet[sk.id]) continue;
      var score = 10;
      if (sk.preventAmbush) {
        score = ac.guarded ? 1 : 100;
      } else if (sk.cureDisease) {
        score = diseasedCount > 0 ? 92 : (minHpPct < 60 ? 52 : 18);
      } else if (sk.healPct && sk.cureInjury) {
        score = (injuredCount > 0 || minHpPct < 65) ? 88 : (avgHpPct < 88 ? 62 : 22);
      } else if (sk.stressHeal) {
        score = maxStress >= 55 ? 86 : (maxStress >= 25 ? 68 : 34);
      } else if (sk.torch) {
        score = torch < 55 ? 80 : 58;
      } else if (sk.buff && sk.buff.dmgPct) {
        score = 64;
      }
      scored.push({ sk: sk, score: score });
    }
    scored.sort(function (a, b) { return b.score - a.score; });

    var budget = Math.max(0, Number(ac.points) || 0);
    var recSkills = [];
    var totalCost = 0;
    for (var k = 0; k < scored.length; k++) {
      var item = scored[k];
      var cost = Math.max(0, Number(item.sk.cost) || 0);
      if (cost <= budget) {
        recSkills.push(item.sk);
        budget -= cost;
        totalCost += cost;
      }
    }

    return {
      partyCount: party.length,
      avgHpPct: avgHpPct,
      minHpPct: minHpPct,
      maxStress: maxStress,
      injuredCount: injuredCount,
      diseasedCount: diseasedCount,
      torch: torch,
      pointsLeft: Math.max(0, Number(ac.points) || 0),
      guarded: Boolean(ac.guarded),
      recommendedSkills: recSkills,
      recommendedIds: recSkills.map(function (x) { return x.id; }),
      totalCost: totalCost,
      remainingPointsAfter: budget,
    };
  }

  function buildCampTriageHtml(plan, lang) {
    var en = lang === 'en';
    var hpCls = plan.minHpPct < 65 ? 'dd-ct-warn' : 'dd-ct-ok';
    var stCls = plan.maxStress >= 55 ? 'dd-ct-warn' : 'dd-ct-ok';
    var torchCls = plan.torch < 55 ? 'dd-ct-warn' : 'dd-ct-ok';

    var extraPills = '';
    if (plan.injuredCount > 0) {
      extraPills += '<span class="dd-ct-pill dd-ct-danger">🩹 ' + (en ? ('Injured ' + plan.injuredCount) : ('重伤 ' + plan.injuredCount + '人')) + '</span>';
    }
    if (plan.diseasedCount > 0) {
      extraPills += '<span class="dd-ct-pill dd-ct-danger">🦠 ' + (en ? ('Diseased ' + plan.diseasedCount) : ('染病 ' + plan.diseasedCount + '人')) + '</span>';
    }

    var recHtml = '';
    if (plan.recommendedSkills.length > 0) {
      var names = plan.recommendedSkills.map(function (sk) {
        return (sk.icon || '✨') + ' ' + escHtml(en ? (sk.en || sk.zh || sk.id) : (sk.zh || sk.id));
      }).join(' + ');
      recHtml =
        '<div class="dd-ct-plan-row">' +
          '<div class="dd-ct-plan-txt">💡 ' + (en ? 'Suggested: ' : '推荐方案：') + names +
            ' <span class="dd-ct-cost">(' + plan.totalCost + '/' + plan.pointsLeft + (en ? ' pts)' : '点)') + '</span></div>' +
          '<button type="button" id="btnApplySmartCampPlan" class="q-btn q-btn-gold dd-ct-btn" aria-label="' +
            escHtml(en ? ('Apply ' + plan.recommendedSkills.length + ' recommended camp skills') : ('一键执行 ' + plan.recommendedSkills.length + ' 项推荐扎营技能')) +
            '" title="' + escHtml(en ? ('Apply ' + plan.recommendedSkills.length + ' recommended camp skills') : ('一键执行 ' + plan.recommendedSkills.length + ' 项推荐扎营技能')) + '">⚡ ' +
            (en ? ('Apply Smart Camp (' + plan.recommendedSkills.length + ')') : ('一键智能扎营 (' + plan.recommendedSkills.length + '项)')) +
          '</button>' +
        '</div>';
    } else {
      recHtml =
        '<div class="dd-ct-done">' +
          (plan.guarded
            ? (en ? '✅ Camp points spent & watch guarded — safe to rest.' : '✅ 休整点已充分分配且已守夜，可安心入睡。')
            : (en ? '⚠️ Points spent (unguarded: 35% ambush risk).' : '⚠️ 休整点已耗尽（未守夜，存在 35% 夜袭风险）。')) +
        '</div>';
    }

    return (
      '<div id="ddCampTriageBar" class="dd-ct-bar" role="region" aria-label="' + escHtml(en ? 'Campfire triage advisor' : '营火休整建议条') + '">' +
        '<div class="dd-ct-pills">' +
          '<span class="dd-ct-pill ' + hpCls + '">❤️ ' + (en ? 'Avg HP ' : '均血 ') + plan.avgHpPct + '% (' + (en ? 'Min ' : '最低 ') + plan.minHpPct + '%)</span>' +
          '<span class="dd-ct-pill ' + stCls + '">🧠 ' + (en ? 'Max Stress ' : '最高压 ') + plan.maxStress + '</span>' +
          '<span class="dd-ct-pill ' + torchCls + '">🔥 ' + (en ? 'Torch ' : '光照 ') + plan.torch + '</span>' +
          extraPills +
        '</div>' +
        recHtml +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddCampTriageStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddCampTriageStyles';
    st.textContent = [
      '.dd-ct-bar{margin:6px 0 8px;padding:7px 8px;background:rgba(20,16,34,0.94);border:1px solid rgba(212,175,92,0.5);border-radius:10px;display:flex;flex-direction:column;gap:6px;text-align:left;box-sizing:border-box;max-width:100%;overflow:hidden;}',
      '.dd-ct-pills{display:flex;flex-wrap:wrap;gap:5px;align-items:center;}',
      '.dd-ct-pill{display:inline-flex;align-items:center;padding:2px 6px;border-radius:999px;font-size:10.5px;font-weight:800;max-width:100%;box-sizing:border-box;}',
      '.dd-ct-ok{background:rgba(24,78,56,0.92);border:1px solid rgba(92,214,158,0.62);color:#c8ffe4;}',
      '.dd-ct-warn{background:rgba(92,56,20,0.94);border:1px solid rgba(244,182,78,0.68);color:#ffe4a8;}',
      '.dd-ct-danger{background:rgba(104,28,36,0.94);border:1px solid rgba(240,114,114,0.68);color:#ffd2d2;}',
      '.dd-ct-plan-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:7px;}',
      '.dd-ct-plan-txt{font-size:11.5px;color:#f5ebd4;line-height:1.4;flex:1 1 200px;}',
      '.dd-ct-cost{color:#ffd875;font-weight:800;}',
      '.dd-ct-btn{min-height:44px !important;padding:6px 10px !important;font-size:11.5px !important;font-weight:900 !important;box-sizing:border-box !important;max-width:100% !important;white-space:normal !important;line-height:1.25 !important;}',
      '.dd-ct-done{font-size:11.5px;font-weight:800;color:#b8f3d4;}',
      '.camp-skill-btn.dd-camp-rec{border-color:#f5c556 !important;box-shadow:0 0 0 1px rgba(245,197,86,0.45);}',
      '.camp-skill-btn,#btnFinishCamp{min-height:44px !important;}',
      '@media (max-width:520px){.dd-ct-btn{width:100%;}}',
    ].join('');
    document.head.appendChild(st);
  }

  function enhanceCampfireCard(container, state, opts) {
    if (typeof document === 'undefined' || !container) return null;
    opts = opts || {};
    var grid = container.querySelector('.camp-skill-grid');
    if (!grid || !grid.parentNode) return null;
    injectStyles();

    var campSkills = Array.isArray(opts.campSkills)
      ? opts.campSkills
      : ((root.DDSystems && Array.isArray(root.DDSystems.DD_CAMP_SKILLS)) ? root.DDSystems.DD_CAMP_SKILLS : []);
    var plan = computeCampTriagePlan(state, campSkills, opts);
    var lang = ((state && state.lang === 'en') || root.__DD_LANG__ === 'en') ? 'en' : 'zh';

    var prev = container.querySelector('#ddCampTriageBar');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var wrap = document.createElement('div');
    wrap.innerHTML = buildCampTriageHtml(plan, lang);
    if (wrap.firstElementChild) {
      grid.parentNode.insertBefore(wrap.firstElementChild, grid);
    }

    // Highlight recommended skill cards
    var recMap = {};
    for (var i = 0; i < plan.recommendedIds.length; i++) recMap[plan.recommendedIds[i]] = true;
    grid.querySelectorAll('[data-camp-sk]').forEach(function (btn) {
      var sid = btn.getAttribute('data-camp-sk');
      if (recMap[sid]) btn.classList.add('dd-camp-rec');
      else btn.classList.remove('dd-camp-rec');
    });

    var applyBtn = container.querySelector('#btnApplySmartCampPlan');
    if (applyBtn && plan.recommendedIds.length > 0) {
      applyBtn.onclick = function () {
        try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('camp_rest', { gainScale: 0.84 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (typeof opts.onApplyPlan === 'function') {
          opts.onApplyPlan(plan.recommendedIds.slice());
        }
      };
    }
    return plan;
  }

  var api = {
    computeCampTriagePlan: computeCampTriagePlan,
    buildCampTriageHtml: buildCampTriageHtml,
    enhanceCampfireCard: enhanceCampfireCard,
  };

  root.DDCampfireTriageAdvisor = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
