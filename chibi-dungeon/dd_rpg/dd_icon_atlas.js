/* M5_R40 Icon Sprite-Sheet Atlas Resolver (446 loose icons -> 10 WebP sheets) */
(function () {
  'use strict';
  const TRANSPARENT_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const ATLAS_MAP = {};
  const TILE_RE = /^([^#]+)#dd_tile=(\d+)x(\d+):(\d+),(\d+)$/;

  function resolveAtlasUrl(path) {
    if (typeof path !== 'string' || !path) return path;
    if (path.indexOf('#dd_tile=') !== -1) return path;
    const hit = ATLAS_MAP[path];
    return hit || path;
  }

  function applyTileToImg(img) {
    if (!img || img.tagName !== 'IMG') return;
    const rawAttr = img.getAttribute('src') || '';
    if (!rawAttr || rawAttr === TRANSPARENT_GIF) return;
    const mapped = resolveAtlasUrl(rawAttr);
    const m = TILE_RE.exec(mapped);
    if (!m) return;
    const sheet = m[1];
    const cols = parseInt(m[2], 10);
    const rows = parseInt(m[3], 10);
    const col = parseInt(m[4], 10);
    const row = parseInt(m[5], 10);
    const posX = cols > 1 ? ((col / (cols - 1)) * 100).toFixed(4) : '0';
    const posY = rows > 1 ? ((row / (rows - 1)) * 100).toFixed(4) : '0';
    img.dataset.ddAtlasSrc = mapped;
    img.style.backgroundImage = 'url("' + sheet + '")';
    img.style.backgroundSize = (cols * 100) + '% ' + (rows * 100) + '%';
    img.style.backgroundPosition = posX + '% ' + posY + '%';
    img.style.backgroundRepeat = 'no-repeat';
    img.style.objectFit = 'fill';
    img.setAttribute('src', TRANSPARENT_GIF);
  }

  function scanTree(root) {
    if (!root) return;
    if (root.tagName === 'IMG') {
      applyTileToImg(root);
      return;
    }
    if (typeof root.querySelectorAll === 'function') {
      const imgs = root.querySelectorAll('img[src*="#dd_tile="], img[src*="dd_equipment"], img[src*="dd_slot_icons"], img[src*="dd_class_relics"]');
      for (let i = 0; i < imgs.length; i++) applyTileToImg(imgs[i]);
    }
  }

  if (typeof window !== 'undefined') {
    window.__DD_ICON_ATLAS_MAP__ = ATLAS_MAP;
    window.__DD_ATLAS_URL__ = resolveAtlasUrl;
    const prevResolve = window.__DD_RESOLVE_ASSET__;
    window.__DD_RESOLVE_ASSET__ = function (p) {
      const step1 = resolveAtlasUrl(p);
      return typeof prevResolve === 'function' ? prevResolve(step1) : step1;
    };
  }

  if (typeof document !== 'undefined') {
    const startScan = function () {
      if (document.documentElement) {
        scanTree(document.documentElement);
      }
    };
    if (typeof window !== 'undefined') {
      window.__DD_ATLAS_SCAN__ = startScan;
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startScan, { once: true });
    }
    startScan();
    if (typeof setInterval === 'function') {
      setInterval(startScan, 900);
    }
  }
})();
