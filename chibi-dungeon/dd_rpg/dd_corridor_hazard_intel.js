/* Overload Chibi-Dungeon — M5_R72 Corridor Hazard & Track Intel
 * Pure-data consequence previews for Collapsed Rubble (obstacle), Floor Trap (trap), and Corridor Track progress pill.
 */
(function (root) {
  'use strict';

  const STYLE_ID = 'dd-m5-r72-corridor-hazard-style';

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
      .dd-hazard-intel {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 5px;
        margin: 6px 0 10px;
        padding: 8px 10px;
        border-radius: 9px;
        background: rgba(18, 15, 30, 0.88);
        border: 1px solid rgba(255, 214, 112, 0.3);
        box-sizing: border-box;
      }
      .dd-hazard-chip {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 7px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 700;
        background: rgba(255, 255, 255, 0.08);
        color: #ede2cc;
      }
      .dd-hazard-chip.is-ok {
        background: rgba(74, 222, 128, 0.18);
        border: 1px solid rgba(74, 222, 128, 0.45);
        color: #a7f3c0;
      }
      .dd-hazard-chip.is-warn {
        background: rgba(251, 146, 60, 0.2);
        border: 1px solid rgba(251, 146, 60, 0.5);
        color: #fed7aa;
      }
      .dd-hazard-chip.is-danger {
        background: rgba(248, 113, 113, 0.22);
        border: 1px solid rgba(248, 113, 113, 0.58);
        color: #fecaca;
      }
      .q-btn.dd-hazard-rec {
        box-shadow: 0 0 0 2px rgba(255, 224, 128, 0.85);
      }
      .dd-corridor-progress-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-left: 6px;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        background: rgba(35, 26, 21, 0.12);
        border: 1px solid rgba(90, 66, 49, 0.48);
        color: #231a15;
        white-space: nowrap;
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

  function analyzeObstacleImpact(G, exp, getHeroMaxHp) {
    const shovels = Number((exp && exp.supplies && exp.supplies.shovel) || 0);
    const roster = Array.isArray(G && G.roster) ? G.roster : [];
    const partyUids = Array.isArray(G && G.partyUids) ? G.partyUids : [];
    const party = partyUids
      .map(function (uid) { return roster.find(function (h) { return h && h.uid === uid; }); })
      .filter(Boolean);

    let totalHpLoss = 0;
    let maxHeroLoss = 0;
    const atRiskHeroes = [];
    const atRiskHeroesEn = [];

    for (let i = 0; i < party.length; i++) {
      const h = party[i];
      const maxHp = resolveMaxHp(h, getHeroMaxHp);
      const hp = Math.max(1, Number(h.hp != null ? h.hp : maxHp));
      const loss = Math.round(maxHp * 0.12);
      const afterHp = Math.max(1, hp - loss);
      const afterPct = Math.round((afterHp / maxHp) * 100);
      const afterStress = Math.round(Number(h.stress || 0)) + 10;
      totalHpLoss += loss;
      if (loss > maxHeroLoss) maxHeroLoss = loss;
      if (afterPct < 35 || afterStress >= 80) {
        atRiskHeroes.push(h.zh_name || h.en_name || 'Hero');
        atRiskHeroesEn.push(h.en_name || h.name || h.zh_name || 'Hero');
      }
    }

    return {
      shovels,
      recommendShovel: shovels > 0,
      totalHpLoss,
      maxHeroLoss,
      stressGain: 10,
      atRiskHeroes,
      atRiskHeroesEn
    };
  }

  function analyzeTrapOdds(G, getHeroMaxHp) {
    const roster = Array.isArray(G && G.roster) ? G.roster : [];
    const frontUid = Array.isArray(G && G.partyUids) ? G.partyUids[0] : null;
    const front = roster.find(function (h) { return h && h.uid === frontUid; }) || null;
    const frontMaxHp = resolveMaxHp(front, getHeroMaxHp);
    const frontHp = Math.max(1, Number((front && front.hp != null) ? front.hp : frontMaxHp));
    const frontHpLoss = Math.round(frontMaxHp * 0.15);
    const frontStress = Math.round(Number((front && front.stress) || 0));
    const afterPct = Math.round((Math.max(1, frontHp - frontHpLoss) / frontMaxHp) * 100);
    const dangerFlag = afterPct < 40 || (frontStress + 12) >= 80;

    return {
      frontHeroName: (front && front.zh_name) || '1号位',
      frontHeroNameEn: (front && (front.en_name || front.zh_name)) || 'Rank 1',
      frontHp,
      frontMaxHp,
      frontHpLoss,
      frontStress,
      successPct: 70,
      failPct: 30,
      stressReward: 10,
      stressPenalty: 12,
      diseasePct: 30,
      dangerFlag
    };
  }

  function summarizeCorridorProgress(map, roomLabelFn) {
    if (!map || map.inRoom) {
      return { inRoom: true, stepsRemaining: 0, totalTiles: 0, scoutedHazards: 0, destLabel: '', destIcon: '' };
    }
    const corr = (Array.isArray(map.corridors) ? map.corridors : []).find(function (c) { return c && c.id === map.corridorId; });
    const tiles = (corr && Array.isArray(corr.tiles)) ? corr.tiles : [];
    const totalTiles = tiles.length;
    const dir = map.dir === -1 ? -1 : 1;
    const tileIdx = Number(map.tileIdx || 0);
    const stepsRemaining = dir === 1 ? Math.max(0, totalTiles - tileIdx) : Math.max(0, tileIdx + 1);

    let scoutedHazards = 0;
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      if (!t || t.resolved) continue;
      const ahead = dir === 1 ? (t.idx > tileIdx) : (t.idx < tileIdx);
      if (ahead && t.scouted && (t.type === 'battle' || t.type === 'trap' || t.type === 'obstacle')) {
        scoutedHazards++;
      }
    }

    const destRoom = Array.isArray(map.rooms) ? map.rooms[map.destRoomId] : null;
    const destIcon = (destRoom && destRoom.icon) || '🚪';
    const destLabel = destRoom
      ? (typeof roomLabelFn === 'function' ? roomLabelFn(destRoom) : (destRoom.type || 'Room'))
      : '';

    return {
      inRoom: false,
      stepsRemaining,
      totalTiles,
      scoutedHazards,
      destLabel,
      destIcon
    };
  }

  function enhanceObstacleCard(container, G, exp, opts) {
    if (typeof document === 'undefined' || !container || !G || !exp) return null;
    injectStyles();
    const isEn = (opts && typeof opts.isEn === 'boolean') ? opts.isEn : Boolean((G && G.lang === 'en') || root.__DD_LANG__ === 'en');
    const info = analyzeObstacleImpact(G, exp, opts && opts.getHeroMaxHp);
    const card = container.querySelector('.prop-card');
    if (!card) return info;

    const old = card.querySelector('#ddObstacleIntelStrip');
    if (old) old.remove();

    const strip = document.createElement('div');
    strip.id = 'ddObstacleIntelStrip';
    strip.className = 'dd-hazard-intel';
    strip.setAttribute('role', 'status');
    strip.setAttribute('aria-live', 'polite');
    strip.setAttribute('aria-label', isEn ? 'Obstacle shovel and hand-dig impact intel' : '路障铁铲与徒手清理代价情报');
    const chips = [];
    if (info.recommendShovel) {
      chips.push('<span class="dd-hazard-chip is-ok">⛏️ ' + (isEn ? ('Shovels: ' + info.shovels + ' (Zero Loss)') : ('铁铲库存 ×' + info.shovels + ' · 零伤清理')) + '</span>');
    } else {
      chips.push('<span class="dd-hazard-chip is-danger">⛏️ ' + (isEn ? 'No Shovels Left' : '无铁铲库存') + '</span>');
    }
    chips.push('<span class="dd-hazard-chip is-warn">🖐️ ' + (isEn ? ('Hand Dig: -12% HP (~' + info.totalHpLoss + ') & +10 Stress') : ('徒手代价：全队 -12% 生命（共约-' + info.totalHpLoss + ') · 压力 +10')) + '</span>');
    if (info.atRiskHeroes.length > 0) {
      const riskEn = (Array.isArray(info.atRiskHeroesEn) && info.atRiskHeroesEn.length) ? info.atRiskHeroesEn : info.atRiskHeroes;
      chips.push('<span class="dd-hazard-chip is-danger">⚠️ ' + (isEn ? ('At Risk: ' + esc(riskEn.join(', '))) : ('高危预警：' + esc(info.atRiskHeroes.join('、')))) + '</span>');
    }
    strip.innerHTML = chips.join('');

    const actions = card.querySelector('.prop-actions');
    if (actions && actions.parentNode === card) card.insertBefore(strip, actions);
    else card.appendChild(strip);

    const sb = card.querySelector('#btnUseShovel');
    if (sb) sb.classList.toggle('dd-hazard-rec', info.recommendShovel);
    return info;
  }

  function enhanceTrapCard(container, G, opts) {
    if (typeof document === 'undefined' || !container || !G) return null;
    injectStyles();
    const isEn = (opts && typeof opts.isEn === 'boolean') ? opts.isEn : Boolean((G && G.lang === 'en') || root.__DD_LANG__ === 'en');
    const info = analyzeTrapOdds(G, opts && opts.getHeroMaxHp);
    const card = container.querySelector('.prop-card');
    if (!card) return info;

    const old = card.querySelector('#ddTrapIntelStrip');
    if (old) old.remove();

    const strip = document.createElement('div');
    strip.id = 'ddTrapIntelStrip';
    strip.className = 'dd-hazard-intel';
    strip.setAttribute('role', 'status');
    strip.setAttribute('aria-live', 'polite');
    strip.setAttribute('aria-label', isEn ? 'Trap disarm odds and failure impact intel' : '陷阱拆除概率与失手代价情报');
    const heroNm = esc(isEn ? info.frontHeroNameEn : info.frontHeroName);
    strip.innerHTML =
      '<span class="dd-hazard-chip is-ok">✅ ' + (isEn ? '70% Disarm: Party -10 Stress' : '70% 拆除：全队压力 -10') + '</span>' +
      '<span class="dd-hazard-chip ' + (info.dangerFlag ? 'is-danger' : 'is-warn') + '">💥 ' +
        (isEn
          ? ('30% Fail: ' + heroNm + ' -' + info.frontHpLoss + ' HP · +12 Stress · 30% Disease')
          : ('30% 失手：' + heroNm + ' -' + info.frontHpLoss + ' HP · 压力 +12 · 30% 染病')) +
      '</span>';

    const actions = card.querySelector('.prop-actions');
    if (actions && actions.parentNode === card) card.insertBefore(strip, actions);
    else card.appendChild(strip);
    return info;
  }

  function enhanceCorridorTrackBar(barEl, map, opts) {
    if (typeof document === 'undefined' || !barEl || !map || map.inRoom) return null;
    injectStyles();
    const isEn = (opts && typeof opts.isEn === 'boolean') ? opts.isEn : Boolean(root.__DD_LANG__ === 'en');
    const info = summarizeCorridorProgress(map, opts && opts.roomLabelFn);
    if (info.inRoom) return info;

    const old = barEl.querySelector('#ddCorridorProgressPill');
    if (old) old.remove();

    const pill = document.createElement('span');
    pill.id = 'ddCorridorProgressPill';
    pill.className = 'dd-corridor-progress-pill';
    pill.setAttribute('role', 'status');
    pill.setAttribute('aria-live', 'polite');
    pill.setAttribute('aria-label', isEn ? 'Corridor steps remaining to next room' : '走廊距下个房间剩余步数');
    const _torchVal = (root.G && root.G.exp && typeof root.G.exp.torch === 'number') ? root.G.exp.torch : 100;
    const _tTier = _torchVal > 75 ? (isEn ? 'Radiant' : '炽耀')
      : (_torchVal > 50 ? (isEn ? 'Dim' : '微光')
      : (_torchVal > 25 ? (isEn ? 'Shadowy' : '幽暗') : (isEn ? 'Blackout' : '漆黑')));
    const _ambPct = _torchVal > 75 ? 5 : (_torchVal > 50 ? 15 : (_torchVal > 25 ? 25 : 40));
    pill.textContent = isEn
      ? ('🔥 ' + _tTier + ' · Ambush ' + _ambPct + '% → ' + info.destIcon + info.stepsRemaining + 's')
      : ('🔥 ' + _tTier + ' · 奇袭 ' + _ambPct + '% → ' + info.destIcon + info.stepsRemaining + '步');
    barEl.appendChild(pill);
    return info;
  }

  const api = {
    analyzeObstacleImpact,
    analyzeTrapOdds,
    summarizeCorridorProgress,
    enhanceObstacleCard,
    enhanceTrapCard,
    enhanceCorridorTrackBar
  };

  root.DDCorridorHazardIntel = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
