(function (global) {
  'use strict';
  if (global && global.DDEvents && global.DDEvents.__v === 1) return;

  var listeners = Object.create(null);

  function on(eventName, fn) {
    if (!eventName || typeof fn !== 'function') return function () {};
    if (!listeners[eventName]) listeners[eventName] = [];
    if (listeners[eventName].indexOf(fn) === -1) listeners[eventName].push(fn);
    return function off() {
      var list = listeners[eventName];
      if (!list) return;
      var idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    };
  }

  function emit(eventName, payload) {
    var list = listeners[eventName];
    if (!list || !list.length) return 0;
    var snap = list.slice();
    var called = 0;
    for (var i = 0; i < snap.length; i++) {
      try {
        snap[i](payload);
        called++;
      } catch (err) {
        try { if (typeof console !== 'undefined' && console.warn) console.warn('[DDEvents]', eventName, err); } catch (_) {}
      }
    }
    return called;
  }

  function clear(eventName) {
    if (eventName) delete listeners[eventName];
    else listeners = Object.create(null);
  }

  var api = { __v: 1, on: on, emit: emit, clear: clear };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDEvents = api;
})(typeof window !== 'undefined' ? window : globalThis);
