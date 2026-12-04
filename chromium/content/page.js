/**
 * Dark Theme - Main World Script (runs at document_start in page's own context)
 * Intercepts `window.matchMedia('(prefers-color-scheme: ...)')` so web applications
 * (Google, YouTube, GitHub, Twitter, Tailwind, etc.) natively adopt the selected theme.
 */
(() => {
  if (window.__darkThemeMainInjected) return;
  window.__darkThemeMainInjected = true;

  const RE = /\(\s*prefers-color-scheme\s*:\s*(dark|light)\s*\)/gi;
  const TRUE_Q = '(min-width:0px)';
  const FALSE_Q = '(min-width:100000px)';
  const nativeMatchMedia = window.matchMedia ? window.matchMedia.bind(window) : null;
  if (!nativeMatchMedia) return;

  // Active scheme: 'auto' | 'dark' | 'light'
  let currentScheme = document.documentElement.getAttribute('data-dark-theme-scheme') || 'auto';
  const records = new Set();

  function rewrite(q) {
    if (currentScheme === 'dark' || currentScheme === 'light') {
      return q.replace(RE, (match, val) => (val.toLowerCase() === currentScheme ? TRUE_Q : FALSE_Q));
    }
    return q;
  }

  function dispatchToRecord(rec, matches) {
    const ev = {
      type: 'change',
      matches,
      media: rec.q,
      target: rec.proxy,
      currentTarget: rec.proxy
    };

    const dispatch = (fn) => {
      try {
        if (typeof fn === 'function') fn.call(rec.proxy, ev);
        else if (fn && typeof fn.handleEvent === 'function') fn.handleEvent(ev);
      } catch (err) {
        console.warn('[Dark Theme] Error in mediaQuery listener:', err);
      }
    };

    rec.listeners.forEach(dispatch);
    if (rec.onchange) dispatch(rec.onchange);
  }

  // Intercept matchMedia for prefers-color-scheme
  window.matchMedia = function (query) {
    const q = String(query);
    if (!/prefers-color-scheme/i.test(q)) {
      return nativeMatchMedia(q);
    }

    const real = nativeMatchMedia(rewrite(q));
    const rec = { listeners: new Set(), onchange: null, last: null, proxy: null, q };
    rec.last = nativeMatchMedia(rewrite(q)).matches;

    // Listen to native changes so OS changes trigger when in 'auto' mode
    try {
      real.addEventListener('change', () => {
        if (currentScheme === 'auto') {
          const now = nativeMatchMedia(rewrite(rec.q)).matches;
          if (now !== rec.last) {
            rec.last = now;
            dispatchToRecord(rec, now);
          }
        }
      });
    } catch (e) {}

    rec.proxy = new Proxy(real, {
      get(target, prop) {
        if (prop === 'media') return q;
        if (prop === 'matches') return nativeMatchMedia(rewrite(q)).matches;
        if (prop === 'onchange') return rec.onchange;
        if (prop === 'addEventListener') {
          return (type, fn, opts) => {
            if (type === 'change') {
              rec.listeners.add(fn);
            } else {
              target.addEventListener(type, fn, opts);
            }
          };
        }
        if (prop === 'removeEventListener') {
          return (type, fn, opts) => {
            if (type === 'change') {
              rec.listeners.delete(fn);
            } else {
              target.removeEventListener(type, fn, opts);
            }
          };
        }
        if (prop === 'addListener') {
          return (fn) => rec.listeners.add(fn);
        }
        if (prop === 'removeListener') {
          return (fn) => rec.listeners.delete(fn);
        }
        const val = target[prop];
        return typeof val === 'function' ? val.bind(target) : val;
      },
      set(target, prop, value) {
        if (prop === 'onchange') rec.onchange = value;
        else target[prop] = value;
        return true;
      }
    });

    records.add(rec);
    return rec.proxy;
  };

  // Receive mode change notifications from content script
  window.addEventListener('__dark_theme_mode_event', (e) => {
    const newScheme = e && e.detail && e.detail.scheme ? e.detail.scheme : 'auto';
    currentScheme = newScheme;

    // Trigger change events on all registered media query listeners
    for (const rec of records) {
      const now = nativeMatchMedia(rewrite(rec.q)).matches;
      if (now === rec.last) continue;
      rec.last = now;
      dispatchToRecord(rec, now);
    }
  });

  // Intercept SPA history navigation in MAIN world and notify content script
  function wrapHistoryMethod(methodName) {
    const original = history[methodName];
    if (typeof original !== 'function') return;
    history[methodName] = function (...args) {
      const ret = original.apply(this, args);
      try {
        window.dispatchEvent(new CustomEvent('__dark_theme_route_change'));
      } catch (e) {}
      return ret;
    };
  }
  wrapHistoryMethod('pushState');
  wrapHistoryMethod('replaceState');
})();
