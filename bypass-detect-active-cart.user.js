// ==UserScript==
// @name         Bypass wykrywania nieaktywnej karty (uniwersalny)
// @namespace    https://local/bypass-detect-active-cart
// @version      1.0.0
// @description  Uniwersalny bypass wykrywania nieaktywnej/niewidocznej karty. Spoofuje Page Visibility API, focus oraz blokuje zdarzenia sledzace utrate aktywnosci. Dziala na kazdej stronie i w iframe'ach.
// @author       -
// @match        *://*/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  // Ustaw na true, jesli chcesz widziec logi w konsoli kazdej strony.
  var DEBUG = false;

  function log() {
    if (!DEBUG) return;
    try {
      var args = ['[bypass-active-tab]'].concat([].slice.call(arguments));
      console.log.apply(console, args);
    } catch (e) {}
  }

  // Bezpieczne nadpisanie wlasciwosci na obiekcie (gettera).
  function forceGetter(obj, prop, value) {
    try {
      Object.defineProperty(obj, prop, {
        configurable: true,
        get: function () {
          return value;
        },
      });
      log('getter wymuszony:', prop, '=>', value);
    } catch (e) {
      log('nie udalo sie ustawic gettera:', prop, e && e.message);
    }
  }

  // Sprawia, ze przypisanie do on* (np. window.onblur = fn) jest ignorowane.
  function neutralizeHandler(obj, prop) {
    try {
      Object.defineProperty(obj, prop, {
        configurable: true,
        get: function () {
          return null;
        },
        set: function () {
          log('zignorowano przypisanie handlera:', prop);
        },
      });
    } catch (e) {
      log('nie udalo sie zneutralizowac handlera:', prop, e && e.message);
    }
  }

  // ---------------------------------------------------------------------------
  // 1) Focus - okno zawsze "ma fokus"
  // ---------------------------------------------------------------------------
  try {
    Document.prototype.hasFocus = function () {
      return true;
    };
  } catch (e) {}
  try {
    document.hasFocus = function () {
      return true;
    };
  } catch (e) {}

  // ---------------------------------------------------------------------------
  // 2) Page Visibility API - karta zawsze "widoczna" (wraz z prefiksami)
  // ---------------------------------------------------------------------------
  forceGetter(document, 'hidden', false);
  forceGetter(document, 'visibilityState', 'visible');
  forceGetter(document, 'webkitHidden', false);
  forceGetter(document, 'webkitVisibilityState', 'visible');
  forceGetter(document, 'mozHidden', false);
  forceGetter(document, 'msHidden', false);

  // Page Lifecycle API - karta nigdy nie "zamrozona"/"odrzucona".
  forceGetter(document, 'wasDiscarded', false);

  // ---------------------------------------------------------------------------
  // 3) Blokada bezposrednich handlerow on* (omijaja addEventListener)
  // ---------------------------------------------------------------------------
  var winHandlers = ['onblur', 'onpagehide', 'onfreeze', 'onvisibilitychange'];
  winHandlers.forEach(function (h) {
    neutralizeHandler(window, h);
  });

  var docHandlers = [
    'onvisibilitychange',
    'onwebkitvisibilitychange',
    'onmozvisibilitychange',
    'onmsvisibilitychange',
    'onfreeze',
    'onpagehide',
  ];
  docHandlers.forEach(function (h) {
    neutralizeHandler(document, h);
  });

  // ---------------------------------------------------------------------------
  // 4) Blokada zdarzen sledzacych utrate aktywnosci (addEventListener)
  //    Blokujemy tylko gdy cel to window/document/body - nie psujemy zdarzen
  //    blur na zwyklych polach formularzy itp.
  // ---------------------------------------------------------------------------
  var BLOCKED_EVENTS = {
    blur: true,
    visibilitychange: true,
    webkitvisibilitychange: true,
    mozvisibilitychange: true,
    msvisibilitychange: true,
    pagehide: true,
    freeze: true,
  };

  function isGlobalTarget(target) {
    return (
      target === window ||
      target === document ||
      (typeof Document !== 'undefined' && target instanceof Document) ||
      target === document.documentElement ||
      target === document.body
    );
  }

  try {
    var originalAdd = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, listener, options) {
      if (type && BLOCKED_EVENTS[String(type).toLowerCase()] && isGlobalTarget(this)) {
        log('zablokowano nasluch zdarzenia:', type);
        return;
      }
      return originalAdd.call(this, type, listener, options);
    };
  } catch (e) {
    log('nie udalo sie nadpisac addEventListener:', e && e.message);
  }

  // ---------------------------------------------------------------------------
  // 5) Performance API - usuwamy historie zmian widocznosci, gdyby cos
  //    zdazylo ja zapisac przed nami.
  // ---------------------------------------------------------------------------
  try {
    if (window.performance && typeof performance.getEntriesByType === 'function') {
      var originalGetByType = performance.getEntriesByType.bind(performance);
      performance.getEntriesByType = function (type) {
        if (type === 'visibility-state') return [];
        return originalGetByType(type);
      };
    }
  } catch (e) {}

  log('inicjalizacja zakonczona dla:', location.href);
})();
