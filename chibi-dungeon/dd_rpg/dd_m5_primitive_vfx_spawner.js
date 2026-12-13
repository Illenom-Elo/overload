(function (global) {
  'use strict';

  // M5_R02 (Deep Polish Cycle):
  // Live Pure-GPU DOM VFX Spawner for the 4 Battlefield Primitives & Stage-2 Ultimate Awakenings.
  // Wires DDEvents -> spawns .dd-r91-tile-wave / .dd-r91-link-beam / .dd-r91-stance-flash / .dd-r91-bomb-blast / .dd-r91-stage2-burst
  // with strict concurrent node cap (<=8), zero backdrop-filter, and guaranteed timeout cleanup.

  const MAX_CONCURRENT_VFX = 8;

  const EVENT_TO_VFX = {
    'combat:tile_zone_deployed':  { cls: 'dd-r91-vfx-layer dd-r91-tile-wave',    durMs: 500, kind: 'tile_wave' },
    'combat:tile_zone_triggered': { cls: 'dd-r91-vfx-layer dd-r91-tile-wave',    durMs: 500, kind: 'tile_trigger' },
    'combat:unit_link_created':   { cls: 'dd-r91-link-beam',                     durMs: 580, kind: 'link_beam' },
    'combat:stance_changed':      { cls: 'dd-r91-vfx-layer dd-r91-stance-flash', durMs: 480, kind: 'stance_flash' },
    'combat:bomb_detonated':      { cls: 'dd-r91-vfx-layer dd-r91-bomb-blast',   durMs: 540, kind: 'bomb_blast' },
    'combat:boss_unique_mech':    { cls: 'dd-r91-vfx-layer dd-r91-stage2-burst', durMs: 660, kind: 'boss_burst' },
    'combat:stage2_awaken':       { cls: 'dd-r91-vfx-layer dd-r91-stage2-burst', durMs: 660, kind: 'stage2_burst' },
  };

  let _activeNodes = [];
  let _wired = false;

  function resolveStageRoot(doc) {
    const d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d || typeof d.querySelector !== 'function') return null;
    return d.querySelector('#dungeonView .battle-stage, .battle-stage, #combatStage, body');
  }

  function spawnPrimitiveVfxNode(eventName, payload, docOverride) {
    const spec = EVENT_TO_VFX[eventName];
    if (!spec) return null;
    const d = docOverride || (typeof document !== 'undefined' ? document : null);
    const root = resolveStageRoot(d);
    if (!d || !root || typeof d.createElement !== 'function') return null;

    // Enforce strict concurrent node budget (<=8) to protect 60fps mobile frame budget
    while (_activeNodes.length >= MAX_CONCURRENT_VFX) {
      const oldest = _activeNodes.shift();
      if (oldest && oldest.parentNode) oldest.parentNode.removeChild(oldest);
    }

    const node = d.createElement('div');
    node.className = spec.cls;
    node.setAttribute('data-r91-vfx', spec.kind);
    const p = payload || {};
    const side = p.side || 'enemy';
    const rank = Math.max(1, Math.min(4, Number(p.rank || 1)));
    const leftPct = side === 'hero' ? (44 - (rank - 1) * 10) : (56 + (rank - 1) * 10);
    node.style.left = leftPct + '%';
    node.style.top = '58%';
    if (spec.kind === 'link_beam') {
      node.style.width = '28%';
      node.style.left = '36%';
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
    return { node, kind: spec.kind, cls: spec.cls, leftPct, activeCount: _activeNodes.length, cleanup };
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
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
