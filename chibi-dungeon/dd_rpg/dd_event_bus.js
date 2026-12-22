(function (global) {
  'use strict';
  if (global && global.DDEvents && global.DDEvents.__v === 2) return;

  var MAX_LISTENERS_PER_EVENT = 64;
  var MAX_EMIT_DEPTH = 16;
  var listeners = Object.create(null);
  var lastEmitAt = Object.create(null);
  var emitDepth = 0;
  var totalEmits = 0;
  var throttledDrops = 0;
  var MAX_TRACE_ENTRIES = 32;
  var eventTrace = [];

  function on(eventName, fn) {
    if (typeof eventName !== 'string' || !eventName || typeof fn !== 'function') return function () {};
    if (!listeners[eventName]) listeners[eventName] = [];
    var list = listeners[eventName];
    if (list.indexOf(fn) === -1) {
      if (list.length >= MAX_LISTENERS_PER_EVENT) {
        list.shift();
      }
      list.push(fn);
    }
    return function off() {
      var cur = listeners[eventName];
      if (!cur) return;
      var idx = cur.indexOf(fn);
      if (idx >= 0) cur.splice(idx, 1);
    };
  }

  function once(eventName, fn) {
    if (typeof eventName !== 'string' || !eventName || typeof fn !== 'function') return function () {};
    var off = function () {};
    var wrapped = function (payload) {
      off();
      return fn(payload);
    };
    off = on(eventName, wrapped);
    return off;
  }

  function emit(eventName, payload) {
    if (typeof eventName !== 'string' || !eventName) return 0;
    if (eventTrace.length >= MAX_TRACE_ENTRIES) eventTrace.shift();
    eventTrace.push({ event: eventName, ts: Date.now() });
    var list = listeners[eventName];
    if (!list || !list.length) return 0;
    if (emitDepth >= MAX_EMIT_DEPTH) return 0;
    var snap = list.slice();
    var called = 0;
    totalEmits++;
    emitDepth++;
    try {
      for (var i = 0; i < snap.length; i++) {
        try {
          snap[i](payload);
          called++;
        } catch (err) {
          try { if (typeof console !== 'undefined' && console.warn) console.warn('[DDEvents]', eventName, err); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      }
    } finally {
      emitDepth = Math.max(0, emitDepth - 1);
    }
    return called;
  }

  function listenerCount(eventName) {
    if (typeof eventName !== 'string' || !eventName) return 0;
    return listeners[eventName] ? listeners[eventName].length : 0;
  }

  function emitThrottled(eventName, payload, minIntervalMs) {
    if (typeof eventName !== 'string' || !eventName) return 0;
    var gap = Math.max(0, Number(minIntervalMs != null ? minIntervalMs : 60));
    var now = Date.now();
    var prev = lastEmitAt[eventName] || 0;
    if (gap > 0 && prev > 0 && (now - prev) < gap) {
      throttledDrops++;
      return 0;
    }
    lastEmitAt[eventName] = now;
    return emit(eventName, payload);
  }

  function getRecentEvents(limit) {
    var n = Number.isFinite(Number(limit)) ? Math.max(1, Math.min(MAX_TRACE_ENTRIES, Math.floor(Number(limit)))) : 10;
    return eventTrace.slice(-n).map(function (x) { return { event: x.event, ts: x.ts }; });
  }

  function getEventBusStats() {
    var names = Object.keys(listeners);
    var totalListeners = 0;
    for (var i = 0; i < names.length; i++) {
      totalListeners += (listeners[names[i]] ? listeners[names[i]].length : 0);
    }
    return {
      version: 2,
      eventTypes: names.length,
      totalListeners: totalListeners,
      totalEmits: totalEmits,
      throttledDrops: throttledDrops,
      maxListenersPerEvent: MAX_LISTENERS_PER_EVENT,
      maxEmitDepth: MAX_EMIT_DEPTH
    };
  }

  function off(eventName, fn) {
    if (typeof eventName !== 'string' || !eventName || typeof fn !== 'function') return false;
    var cur = listeners[eventName];
    if (!cur) return false;
    var idx = cur.indexOf(fn);
    if (idx >= 0) {
      cur.splice(idx, 1);
      return true;
    }
    return false;
  }

  function clear(eventName) {
    if (typeof eventName === 'string' && eventName) {
      delete listeners[eventName];
      delete lastEmitAt[eventName];
    } else {
      listeners = Object.create(null);
      lastEmitAt = Object.create(null);
      eventTrace = [];
    }
  }

  var api = {
    __v: 2,
    on: on,
    off: off,
    once: once,
    emit: emit,
    emitThrottled: emitThrottled,
    listenerCount: listenerCount,
    getEventBusStats: getEventBusStats,
    getRecentEvents: getRecentEvents,
    clear: clear
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDEvents = api;
  var _trackedDomListeners = [];
  var DDLifecycle = {
    listen: function (target, type, handler, opts) {
      if (!target || typeof target.addEventListener !== 'function' || typeof handler !== 'function') return function () {};
      target.addEventListener(type, handler, opts);
      var entry = { target: target, type: type, handler: handler, opts: opts, active: true };
      _trackedDomListeners.push(entry);
      return function dispose() {
        if (!entry.active) return;
        entry.active = false;
        try { target.removeEventListener(type, handler, opts); } catch (_ddErr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ddErr); }
      };
    },
    disposeAll: function () {
      var removed = 0;
      while (_trackedDomListeners.length) {
        var e = _trackedDomListeners.pop();
        if (e && e.active && e.target && typeof e.target.removeEventListener === 'function') {
          e.active = false;
          try { e.target.removeEventListener(e.type, e.handler, e.opts); removed++; } catch (_ddErr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ddErr); }
        }
      }
      return removed;
    },
    count: function () {
      return _trackedDomListeners.filter(function (e) { return e && e.active; }).length;
    }
  };
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    var _onLifecycleUnload = function () {
      DDLifecycle.disposeAll();
      window.removeEventListener('pagehide', _onLifecycleUnload);
      window.removeEventListener('beforeunload', _onLifecycleUnload);
    };
    window.addEventListener('pagehide', _onLifecycleUnload);
    window.addEventListener('beforeunload', _onLifecycleUnload);
  }
  if (global) global.DDLifecycle = DDLifecycle;

})(typeof window !== 'undefined' ? window : globalThis);
