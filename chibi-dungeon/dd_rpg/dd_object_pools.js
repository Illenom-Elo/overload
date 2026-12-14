/* M5_R41 Pre-allocated Object Pools:
 * 1) 24-node pre-allocated DOM float-callout pool (zero per-hit createElement/remove churn)
 * 2) 180-slot flat Canvas particle pool (zero per-frame GC allocation, auto-pauses when hidden/idle)
 */
(function (global) {
  'use strict';

  const CALLOUT_POOL_SIZE = 24;
  const PARTICLE_POOL_SIZE = 180;

  // --- 1. 24-Node DOM Float-Callout Pool ---
  const _calloutNodes = [];
  let _calloutHost = null;
  let _calloutCursor = 0;

  function ensureCalloutPool(host) {
    if (typeof document === 'undefined' || !host) return _calloutNodes;
    if (_calloutHost !== host) {
      _calloutNodes.length = 0;
      _calloutHost = host;
    }
    while (_calloutNodes.length < CALLOUT_POOL_SIZE) {
      const el = document.createElement('div');
      el.className = 'float-callout dd-pooled-callout';
      el.dataset.poolIdx = String(_calloutNodes.length);
      el.dataset.poolActive = '0';
      el.style.display = 'none';
      el.style.pointerEvents = 'none';
      host.appendChild(el);
      _calloutNodes.push(el);
    }
    return _calloutNodes;
  }

  function acquireCallout(host) {
    const pool = ensureCalloutPool(host);
    if (!pool.length) return null;
    for (let i = 0; i < pool.length; i++) {
      const idx = (_calloutCursor + i) % pool.length;
      const node = pool[idx];
      if (node.dataset.poolActive !== '1') {
        _calloutCursor = (idx + 1) % pool.length;
        return activateCalloutNode(node);
      }
    }
    // All 24 slots busy: recycle oldest slot deterministically
    const recycled = pool[_calloutCursor];
    _calloutCursor = (_calloutCursor + 1) % pool.length;
    return activateCalloutNode(recycled);
  }

  function activateCalloutNode(node) {
    if (node._poolTimer) {
      clearTimeout(node._poolTimer);
      node._poolTimer = null;
    }
    node.dataset.poolActive = '1';
    node.style.display = '';
    node.style.animation = 'none';
    // Force style flush once so CSS keyframe restarts cleanly
    void node.offsetWidth;
    node.style.animation = '';
    node.style.borderColor = '';
    node.style.boxShadow = '';
    node.style.left = '';
    node.style.top = '';
    node.style.removeProperty('--co-x');
    node.style.removeProperty('--co-y');
    return node;
  }

  function releaseCallout(node) {
    if (!node) return;
    if (node._poolTimer) {
      clearTimeout(node._poolTimer);
      node._poolTimer = null;
    }
    node.dataset.poolActive = '0';
    node.style.display = 'none';
    node.className = 'float-callout dd-pooled-callout';
    node.textContent = '';
  }

  // --- 2. 180-Slot Flat Canvas Particle Pool ---
  const _pX = new Float32Array(PARTICLE_POOL_SIZE);
  const _pY = new Float32Array(PARTICLE_POOL_SIZE);
  const _pVx = new Float32Array(PARTICLE_POOL_SIZE);
  const _pVy = new Float32Array(PARTICLE_POOL_SIZE);
  const _pLife = new Float32Array(PARTICLE_POOL_SIZE);
  const _pMaxLife = new Float32Array(PARTICLE_POOL_SIZE);
  const _pSize = new Float32Array(PARTICLE_POOL_SIZE);
  const _pActive = new Uint8Array(PARTICLE_POOL_SIZE);
  const _pColor = new Array(PARTICLE_POOL_SIZE).fill('#fde047');

  let _canvas = null;
  let _ctx = null;
  let _rafId = 0;
  let _lastTs = 0;
  let _pCursor = 0;
  let _totalSpawned = 0;

  function ensureParticleCanvas(stageEl) {
    if (typeof document === 'undefined') return null;
    const host = stageEl || document.getElementById('stageViewport');
    if (!host) return null;
    if (!_canvas || !_canvas.isConnected) {
      _canvas = document.getElementById('ddParticleCanvas');
      if (!_canvas) {
        _canvas = document.createElement('canvas');
        _canvas.id = 'ddParticleCanvas';
        _canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:18;';
        host.appendChild(_canvas);
      }
      _ctx = _canvas.getContext('2d');
    }
    const w = host.clientWidth || 390;
    const h = host.clientHeight || 300;
    if (_canvas.width !== w || _canvas.height !== h) {
      _canvas.width = w;
      _canvas.height = h;
    }
    return _canvas;
  }

  function stepParticles(ts) {
    _rafId = 0;
    if (typeof document !== 'undefined' && document.hidden) {
      _lastTs = 0;
      return;
    }
    if (!_canvas || !_ctx) return;
    const dt = _lastTs ? Math.min(0.05, (ts - _lastTs) / 1000) : 0.016;
    _lastTs = ts;
    _ctx.clearRect(0, 0, _canvas.width, _canvas.height);

    let alive = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      if (!_pActive[i]) continue;
      _pLife[i] -= dt;
      if (_pLife[i] <= 0) {
        _pActive[i] = 0;
        continue;
      }
      alive++;
      _pX[i] += _pVx[i] * dt;
      _pY[i] += _pVy[i] * dt;
      _pVy[i] += 220 * dt; // subtle gravity
      const alpha = Math.max(0, Math.min(1, _pLife[i] / Math.max(0.05, _pMaxLife[i])));
      _ctx.globalAlpha = alpha;
      _ctx.fillStyle = _pColor[i];
      const r = _pSize[i] * (0.5 + 0.5 * alpha);
      _ctx.beginPath();
      _ctx.arc(_pX[i], _pY[i], r, 0, Math.PI * 2);
      _ctx.fill();
    }
    _ctx.globalAlpha = 1;
    if (alive > 0 && typeof requestAnimationFrame === 'function') {
      _rafId = requestAnimationFrame(stepParticles);
    } else {
      _lastTs = 0;
    }
  }

  function spawnBurst(x, y, color, count, stageEl) {
    const cv = ensureParticleCanvas(stageEl);
    if (!cv) return 0;
    const n = Math.min(28, Math.max(1, count || 10));
    const col = color || '#fde047';
    let spawned = 0;
    for (let k = 0; k < n; k++) {
      const idx = _pCursor;
      _pCursor = (_pCursor + 1) % PARTICLE_POOL_SIZE;
      const ang = (Math.PI * 2 * k) / n + (Math.random() - 0.5) * 0.45;
      const spd = 48 + Math.random() * 110;
      _pX[idx] = x;
      _pY[idx] = y;
      _pVx[idx] = Math.cos(ang) * spd;
      _pVy[idx] = Math.sin(ang) * spd - 45;
      const life = 0.28 + Math.random() * 0.26;
      _pLife[idx] = life;
      _pMaxLife[idx] = life;
      _pSize[idx] = 2.0 + Math.random() * 2.5;
      _pColor[idx] = col;
      _pActive[idx] = 1;
      spawned++;
      _totalSpawned++;
    }
    if (!_rafId && typeof requestAnimationFrame === 'function' && !(typeof document !== 'undefined' && document.hidden)) {
      _rafId = requestAnimationFrame(stepParticles);
    }
    return spawned;
  }

  function getPoolStats() {
    let activeCallouts = 0;
    for (let i = 0; i < _calloutNodes.length; i++) {
      if (_calloutNodes[i].dataset.poolActive === '1') activeCallouts++;
    }
    let activeParticles = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      if (_pActive[i]) activeParticles++;
    }
    return {
      calloutPoolCapacity: CALLOUT_POOL_SIZE,
      calloutNodesAllocated: _calloutNodes.length,
      activeCallouts,
      particlePoolCapacity: PARTICLE_POOL_SIZE,
      activeParticles,
      totalParticlesSpawned: _totalSpawned,
    };
  }

  const api = {
    CALLOUT_POOL_SIZE,
    PARTICLE_POOL_SIZE,
    ensureCalloutPool,
    acquireCallout,
    releaseCallout,
    ensureParticleCanvas,
    spawnBurst,
    getPoolStats,
  };

  global.DDObjectPools = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
