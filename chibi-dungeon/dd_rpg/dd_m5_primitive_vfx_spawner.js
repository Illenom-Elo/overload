/* =========================================================================
   DD M5 PRIMITIVE VFX SPAWNER (R08-VFX + P0-2 Rectified)
   Live Pure-GPU DOM VFX Spawner for all 4 Battlefield Primitives, Boss
   Unique Mechs & Stage-2 Ultimate Awakenings.
   - Prioritizes #stageViewport (overflow:hidden) & anchors to real unit feet.
   - Defaults combat:stage2_awaken to hero side (never mis-anchors on enemy).
   - Enforces strict concurrent node cap (<=8) & guaranteed timeout cleanup.
   ========================================================================= */
(function (global) {
  'use strict';

  const MAX_CONCURRENT_VFX = 8;

  const EVENT_TO_VFX = {
    'combat:tile_zone_deployed':  { cls: 'dd-r91-vfx-layer dd-r91-tile-wave',    durMs: 500, kind: 'tile_wave',    defaultSide: 'enemy' },
    'combat:tile_zone_triggered': { cls: 'dd-r91-vfx-layer dd-r91-tile-wave',    durMs: 500, kind: 'tile_trigger', defaultSide: 'enemy' },
    'combat:unit_link_created':   { cls: 'dd-r91-link-beam',                     durMs: 580, kind: 'link_beam',    defaultSide: 'hero'  },
    'combat:stance_changed':      { cls: 'dd-r91-vfx-layer dd-r91-stance-flash', durMs: 480, kind: 'stance_flash', defaultSide: 'hero'  },
    'combat:bomb_detonated':      { cls: 'dd-r91-vfx-layer dd-r91-bomb-blast',   durMs: 540, kind: 'bomb_blast',   defaultSide: 'enemy' },
    'combat:boss_unique_mech':    { cls: 'dd-r91-vfx-layer dd-r91-stage2-burst', durMs: 660, kind: 'boss_burst',   defaultSide: 'enemy' },
    'combat:stage2_awaken':       { cls: 'dd-r91-vfx-layer dd-r91-stage2-burst', durMs: 660, kind: 'stage2_burst', defaultSide: 'hero'  },
  };

  let _activeNodes = [];
  let _wired = false;

  function resolveStageRoot(doc) {
    const d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d) return null;
    if (typeof d.getElementById === 'function') {
      const sv = d.getElementById('stageViewport');
      if (sv) return sv;
    }
    if (typeof d.querySelector === 'function') {
      return d.querySelector('#dungeonView .battle-stage')
        || d.querySelector('.battle-stage')
        || d.body;
    }
    return d.body || null;
  }

  function resolveUnitAnchor(stage, ev, defaultSide) {
    const side = (ev && (ev.side === 'hero' || ev.side === 'enemy')) ? ev.side : (defaultSide || 'enemy');
    const rank = Math.max(1, Math.min(4, Number((ev && ev.rank) || 1)));
    const leftPct = side === 'hero' ? (44 - (rank - 1) * 10) : (56 + (rank - 1) * 10);
    const sRect = stage && typeof stage.getBoundingClientRect === 'function' ? stage.getBoundingClientRect() : null;
    if (!sRect || sRect.width < 10 || sRect.height < 10) {
      return { leftPx: null, topPx: null, leftPct, side };
    }
    const formSel = side === 'hero' ? '#heroFormation' : '#enemyFormation';
    const form = stage.querySelector ? stage.querySelector(formSel) : null;
    let targetEl = null;
    if (form && form.querySelectorAll) {
      const units = Array.prototype.slice.call(form.querySelectorAll('.dd-unit:not(.dead):not(.corpse)'));
      if (ev && ev.unitUid) {
        for (let i = 0; i < units.length; i++) {
          if (units[i].getAttribute('data-unit-uid') === String(ev.unitUid)) { targetEl = units[i]; break; }
        }
      }
      if (!targetEl && ev && ev.heroId) {
        for (let j = 0; j < units.length; j++) {
          if (units[j].getAttribute('data-hero-id') === String(ev.heroId)
              || (units[j].getAttribute('data-unit-uid') || '').indexOf(String(ev.heroId)) !== -1) {
            targetEl = units[j]; break;
          }
        }
      }
      if (!targetEl && units.length) {
        const rIdx = Math.max(0, Math.min(units.length - 1, rank - 1));
        targetEl = units[rIdx] || units[0];
      }
    }
    if (targetEl && typeof targetEl.getBoundingClientRect === 'function') {
      const uRect = targetEl.getBoundingClientRect();
      const spriteWrap = targetEl.querySelector ? targetEl.querySelector('.unit-sprite-wrap') : null;
      const anchorRect = (spriteWrap && typeof spriteWrap.getBoundingClientRect === 'function' && spriteWrap.getBoundingClientRect().height > 10)
        ? spriteWrap.getBoundingClientRect()
        : uRect;
      const cx = (anchorRect.left + anchorRect.width * 0.5) - sRect.left;
      const footY = (anchorRect.bottom - sRect.top) - 6;
      const clampedY = Math.max(24, Math.min(sRect.height - 24, footY));
      const clampedX = Math.max(66, Math.min(sRect.width - 66, cx));
      return { leftPx: Math.round(clampedX), topPx: Math.round(clampedY), leftPct, side };
    }
    return {
      leftPx: Math.round(sRect.width * (leftPct / 100)),
      topPx: Math.round(Math.min(sRect.height - 24, sRect.height * 0.62)),
      leftPct,
      side,
    };
  }

  function spawnPrimitiveVfxNode(eventName, payload, docOverride) {
    const spec = EVENT_TO_VFX[eventName];
    if (!spec) return null;
    const d = docOverride || (typeof document !== 'undefined' ? document : null);
    const root = resolveStageRoot(d);
    if (!d || !root || typeof d.createElement !== 'function') return null;

    while (_activeNodes.length >= MAX_CONCURRENT_VFX) {
      const oldest = _activeNodes.shift();
      if (oldest && oldest.parentNode) oldest.parentNode.removeChild(oldest);
    }

    const p = payload || {};
    const anchor = resolveUnitAnchor(root, p, spec.defaultSide);
    const node = d.createElement('div');
    node.className = spec.cls;
    node.setAttribute('data-r91-vfx', spec.kind);
    node.setAttribute('data-vfx-side', anchor.side);
    if (spec.kind === 'tile_wave' || spec.kind === 'tile_trigger') {
      node.setAttribute('data-tile-side', anchor.side);
    }
    if (spec.kind === 'stage2_burst' || spec.kind === 'boss_burst') {
      node.setAttribute('data-burst-side', anchor.side);
    }
    node.setAttribute('aria-hidden', 'true');
    node.style.position = 'absolute';
    node.style.pointerEvents = 'none';

    if (spec.kind === 'link_beam') {
      node.style.width = '28%';
      node.style.left = '36%';
      node.style.top = (anchor.topPx !== null ? (anchor.topPx + 'px') : '58%');
    } else {
      node.style.left = (anchor.leftPx !== null ? (anchor.leftPx + 'px') : (anchor.leftPct + '%'));
      node.style.top = (anchor.topPx !== null ? (anchor.topPx + 'px') : '60%');
    }

    root.appendChild(node);
    _activeNodes.push(node);

    const cleanup = function () {
      const idx = _activeNodes.indexOf(node);
      if (idx >= 0) _activeNodes.splice(idx, 1);
      if (node.parentNode) node.parentNode.removeChild(node);
    };
    if (typeof setTimeout === 'function') {
      setTimeout(cleanup, spec.durMs + 40);
    }
    return { node, kind: spec.kind, cls: spec.cls, leftPct: anchor.leftPct, activeCount: _activeNodes.length, cleanup };
  }

  function wirePrimitiveVfxSpawner(eventsBus, docOverride) {
    const bus = eventsBus || (global && global.DDEvents);
    if (!bus || typeof bus.on !== 'function' || _wired) return false;
    _wired = true;
    Object.keys(EVENT_TO_VFX).forEach(function (evName) {
      bus.on(evName, function (payload) {
        spawnPrimitiveVfxNode(evName, payload, docOverride);
      });
    });
    return true;
  }

  function getActiveVfxCount() {
    return _activeNodes.length;
  }

  if (global && global.DDEvents) {
    wirePrimitiveVfxSpawner(global.DDEvents);
  }

  const api = {
    MAX_CONCURRENT_VFX,
    EVENT_TO_VFX,
    spawnPrimitiveVfxNode,
    wirePrimitiveVfxSpawner,
    getActiveVfxCount,
  };

  global.DDM5PrimitiveVfxSpawner = api;
  global.DDM5VfxSpawner = {
    spawnTileWave: function (p) { return spawnPrimitiveVfxNode('combat:tile_zone_triggered', p); },
    spawnStage2Burst: function (p) { return spawnPrimitiveVfxNode('combat:stage2_awaken', p); },
    spawnPrimitiveVfxNode: spawnPrimitiveVfxNode,
    getActiveVfxCount: getActiveVfxCount,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
