/* ============================================================================
 * M5_R08 — Battlefield Primitives Live HUD, Tooltip Bridge, Stance Skill Wire & Missing M5 Audio Cues
 * Fixes 3 real production gaps caught by live penetration audit:
 *   1. All 4 DDBattlefieldPrimitives UI badge renderers (renderTileZoneBadgeHtml,
 *      renderUnitStanceBadgeHtml, renderDelayedBombsBadgeHtml, renderUnitLinksBadgeHtml)
 *      had 0 production callers -> players could not see active zones/stances/bombs/links in HUD.
 *   2. transformSkillForStance had 0 production callers.
 *   3. combat:boss_unique_mech and combat:stage2_awaken had 0 audio listeners (silent in battle).
 * Pure-GPU / zero-drift (absolute overlay tray inside unit card, pointer-events:none).
 * ============================================================================ */
(function (global) {
  'use strict';

  const STYLE_ID = 'dd-m5-r08-primitives-hud-style';
  let wired = false;
  let lastAudioAt = { boss_unique_mech: 0, stage2_awaken: 0 };
  const AUDIO_COOLDOWN_MS = 90;

  function ensureHudStyles(doc) {
    if (!doc || !doc.head || doc.getElementById(STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.dd-prim-hud-tray{position:absolute;left:0;right:0;top:auto;bottom:-16px;display:flex;flex-wrap:nowrap;gap:2px;justify-content:center;align-items:center;overflow:hidden;pointer-events:none;z-index:12;height:15px;}',
      '.dd-prim-hud-tray .dd-stance-badge,.dd-prim-hud-tray .dd-bomb-badge,.dd-prim-hud-tray .dd-link-badge,.dd-prim-hud-tray .dd-tile-zone-badge{font-size:10px;line-height:1.15;padding:1px 4px;border-radius:4px;border:1px solid rgba(255,255,255,0.28);background:rgba(12,10,18,0.82);color:#f3ead8;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;}',
      '.dd-tile-zones-strip{position:absolute;left:8px;right:8px;bottom:4px;display:flex;flex-wrap:wrap;gap:4px;justify-content:center;pointer-events:none;z-index:11;}',
      '.dd-prim-tt-block{margin-top:6px;padding-top:5px;border-top:1px dashed rgba(212,175,55,0.35);font-size:11px;line-height:1.45;color:#e8dfc8;}',
      '.dd-prim-tt-row{display:flex;align-items:center;gap:4px;margin:2px 0;}'
    ].join('\n');
    doc.head.appendChild(style);
  }

  function getBp() {
    return (global && global.DDBattlefieldPrimitives) || null;
  }

  function renderUnitPrimitivesHtml(state, unit) {
    const bp = getBp();
    if (!bp || !unit) return '';
    const parts = [];
    if (typeof bp.renderUnitStanceBadgeHtml === 'function') {
      const s = bp.renderUnitStanceBadgeHtml(unit);
      if (s) parts.push(s);
    }
    if (typeof bp.renderDelayedBombsBadgeHtml === 'function') {
      const b = bp.renderDelayedBombsBadgeHtml(unit);
      if (b) parts.push(b);
    }
    if (state && typeof bp.renderUnitLinksBadgeHtml === 'function') {
      const l = bp.renderUnitLinksBadgeHtml(state, unit);
      if (l) parts.push(l);
    }
    if (state && unit.side && unit.rank && typeof bp.renderTileZoneBadgeHtml === 'function') {
      const z = bp.renderTileZoneBadgeHtml(state, unit.side, unit.rank);
      if (z) parts.push(z);
    }
    return parts.join('');
  }

  function renderUnitPrimitivesTooltipHtml(state, unit) {
    const inner = renderUnitPrimitivesHtml(state, unit);
    if (!inner) return '';
    return '<div class="dd-prim-tt-block" data-m5-r08-tooltip="1">' + inner + '</div>';
  }

  function renderAllTileZonesStripHtml(state) {
    const bp = getBp();
    if (!bp || !state || !state.tileZones || typeof bp.renderTileZoneBadgeHtml !== 'function') return '';
    const chunks = [];
    const sides = ['hero', 'enemy'];
    for (let si = 0; si < sides.length; si++) {
      const side = sides[si];
      const map = state.tileZones[side];
      if (!map) continue;
      for (let rank = 1; rank <= 4; rank++) {
        const html = bp.renderTileZoneBadgeHtml(state, side, rank);
        if (html) chunks.push(html);
      }
    }
    return chunks.join('');
  }

  function syncPrimitivesHudToDom(state, rootEl) {
    const doc = (rootEl && rootEl.ownerDocument) || (typeof document !== 'undefined' ? document : null);
    if (!doc || !state) return { updatedUnits: 0, tileZonesRendered: 0 };
    ensureHudStyles(doc);
    const scope = rootEl || doc;
    let updatedUnits = 0;
    const allUnits = []
      .concat(Array.isArray(state.heroes) ? state.heroes : [])
      .concat(Array.isArray(state.enemies) ? state.enemies : []);

    for (let i = 0; i < allUnits.length; i++) {
      const u = allUnits[i];
      if (!u || !u.uid) continue;
      const card = scope.querySelector ? scope.querySelector('[data-unit-uid="' + String(u.uid).replace(/"/g, '') + '"]') : null;
      if (!card) continue;
      let tray = card.querySelector('.dd-prim-hud-tray');
      const html = renderUnitPrimitivesHtml(state, u);
      if (!html) {
        if (tray) tray.innerHTML = '';
        continue;
      }
      if (!tray) {
        tray = doc.createElement('div');
        tray.className = 'dd-prim-hud-tray';
        tray.setAttribute('data-m5-r08-hud', '1');
        card.appendChild(tray);
      }
      tray.innerHTML = html;
      updatedUnits++;
    }

    let tileZonesRendered = 0;
    const stage = (scope.querySelector && (scope.querySelector('#dungeonView .battle-stage, .battle-stage, #combatStage'))) || (rootEl && rootEl.nodeType === 1 ? rootEl : null);
    if (stage) {
      const stripHtml = renderAllTileZonesStripHtml(state);
      let strip = stage.querySelector('.dd-tile-zones-strip');
      if (stripHtml) {
        if (!strip) {
          strip = doc.createElement('div');
          strip.className = 'dd-tile-zones-strip';
          strip.setAttribute('data-m5-r08-zones', '1');
          stage.appendChild(strip);
        }
        strip.innerHTML = stripHtml;
        tileZonesRendered = (stripHtml.match(/dd-tile-zone-badge/g) || []).length;
      } else if (strip) {
        strip.innerHTML = '';
      }
    }
    return { updatedUnits, tileZonesRendered };
  }

  function applyActiveStanceToSkill(unit, skill) {
    const bp = getBp();
    if (!bp || typeof bp.transformSkillForStance !== 'function' || !unit || !skill) return skill;
    return bp.transformSkillForStance(unit, skill) || skill;
  }

  function playM5AudioCue(kind) {
    const now = Date.now();
    if (lastAudioAt[kind] && (now - lastAudioAt[kind]) < AUDIO_COOLDOWN_MS) return false;
    lastAudioAt[kind] = now;
    const sfx = global && global.DDAudioSfx;
    if (!sfx || typeof sfx.playSfx !== 'function') return false;
    if (kind === 'boss_unique_mech') {
      sfx.playSfx('boss_phase2');
      return true;
    }
    if (kind === 'stage2_awaken') {
      sfx.playSfx('virtue_chime');
      return true;
    }
    return false;
  }

  function wirePrimitivesHudAndAudio() {
    if (wired) return true;
    const ev = global && global.DDEvents;
    if (!ev || typeof ev.on !== 'function') return false;
    wired = true;

    const syncFromPayload = function (payload) {
      const st = (payload && payload.state) || (global && global.DDAppState && global.DDAppState.combat) || null;
      if (st) syncPrimitivesHudToDom(st);
    };

    ev.on('combat:tile_zone_deployed', syncFromPayload);
    ev.on('combat:tile_zone_triggered', syncFromPayload);
    ev.on('combat:stance_changed', syncFromPayload);
    ev.on('combat:bomb_detonated', syncFromPayload);
    ev.on('combat:unit_link_created', syncFromPayload);
    ev.on('combat:boss_unique_mech', function (payload) {
      playM5AudioCue('boss_unique_mech');
      syncFromPayload(payload);
    });
    ev.on('combat:stage2_awaken', function (payload) {
      playM5AudioCue('stage2_awaken');
      syncFromPayload(payload);
    });

    return true;
  }

  const api = {
    renderUnitPrimitivesHtml,
    renderUnitPrimitivesTooltipHtml,
    renderAllTileZonesStripHtml,
    syncPrimitivesHudToDom,
    applyActiveStanceToSkill,
    playM5AudioCue,
    wirePrimitivesHudAndAudio,
  };

  if (global) {
    global.DDM5PrimitivesHudAudio = api;
    wirePrimitivesHudAndAudio();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
