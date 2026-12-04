/**
 * Dark Theme - Content Script with Smart Native-First Theme Engine & On-Screen Apple Modal
 */

(function () {
  // Guard against duplicate injection
  if (window.__darkThemeContentInjected) return;
  window.__darkThemeContentInjected = true;

  const isTopWindow = window.top === window;
  const HOSTNAME = window.location.hostname;

  /* ========================================================
     1. Smart Native-First Theme Engine
     ======================================================== */
  let siteCSSFeaturesCache = null;
  let siteNativeSupportConfirmed = null; // null | true | false
  let isApplyingTheme = false;
  let appliedNativeMode = null; // 'native-dark' | 'native-light' | 'fallback-dark' | 'fallback-light' | null
  let lastRequestedMode = null;
  let pendingCorsCount = 0;

  // Initial page snapshot to restore original theme on Refresh / Original mode
  let initialPageSnapshot = null;
  let hasExtensionModifiedPage = false;

  function getRawCookieValue(name) {
    try {
      const match = document.cookie.match(new RegExp('(^|;\\s*)' + name + '=([^;]*)'));
      return match ? match[2] : null;
    } catch (e) {
      return null;
    }
  }

  function getCookieValue(name) {
    const raw = getRawCookieValue(name);
    if (raw === null) return null;
    try {
      return decodeURIComponent(raw);
    } catch (e) {
      return raw;
    }
  }

  function captureInitialState(forceRefresh = false) {
    if (initialPageSnapshot && !forceRefresh) return;
    if (hasExtensionModifiedPage) return;
    const html = document.documentElement;
    if (!html) return;

    const prevVisualMode = initialPageSnapshot ? initialPageSnapshot.initialVisualMode : null;

    initialPageSnapshot = {
      htmlClassName: html.className || '',
      htmlAttrs: {
        'dark': html.getAttribute('dark'),
        'data-theme': html.getAttribute('data-theme'),
        'data-bs-theme': html.getAttribute('data-bs-theme'),
        'data-color-mode': html.getAttribute('data-color-mode'),
        'data-dark-theme': html.getAttribute('data-dark-theme'),
        'data-light-theme': html.getAttribute('data-light-theme'),
        'data-mantine-color-scheme': html.getAttribute('data-mantine-color-scheme'),
        'data-mui-color-scheme': html.getAttribute('data-mui-color-scheme'),
        'color-scheme': html.style.colorScheme || ''
      },
      metaColorScheme: (() => {
        const m = document.querySelector('meta[name="color-scheme"]');
        return m ? m.getAttribute('content') : null;
      })(),
      themeLinkStates: Array.from(document.querySelectorAll('link[data-color-theme]')).map((link) => ({
        link,
        disabled: link.disabled,
        href: link.getAttribute('href')
      })),
      bodyClassName: document.body ? document.body.className : '',
      initialVisualMode: prevVisualMode,
      cookieTheme: getRawCookieValue('li_theme'),
      cookiePref: getRawCookieValue('PREF'),
      localStorage: {}
    };

    if (initialPageSnapshot.initialVisualMode === null && document.body) {
      initialPageSnapshot.initialVisualMode = isPageVisuallyDark() ? 'on' : 'off';
    }

    try {
      const keys = [
        'theme', 'color-mode', 'color-scheme', 'darkMode', 'dark-mode',
        'chakra-ui-color-mode', 'mantine-color-scheme-value',
        'docusaurus.theme', 'vitepress-theme-appearance', 'starlight-theme'
      ];
      for (let i = 0; i < keys.length; i++) {
        initialPageSnapshot.localStorage[keys[i]] = localStorage.getItem(keys[i]);
      }
    } catch (e) {}
  }

  // Capture immediately upon script injection
  captureInitialState();

  // Restore website to its genuine initial theme without modifying storage
  function restoreOriginalPageState() {
    const root = document.documentElement;
    if (root) {
      root.classList.remove('smart-dark-mode-on', 'smart-dark-mode-auto', 'smart-light-mode-on');
      root.removeAttribute('data-dark-fallback-bg');
      root.removeAttribute('data-dark-theme-scheme');
    }
    applyLightVariablesOverride(false);
    applyExtractedMediaQueryDark(false);
    applyYouTubeThemeOverride(null);
    notifyMainWorld('auto');
    processAllStylesheets('auto');

    if (initialPageSnapshot && root) {
      root.className = initialPageSnapshot.htmlClassName;
      for (const [attr, val] of Object.entries(initialPageSnapshot.htmlAttrs)) {
        if (attr === 'color-scheme') {
          root.style.colorScheme = val;
        } else if (val !== null) {
          root.setAttribute(attr, val);
        } else {
          root.removeAttribute(attr);
        }
      }

      if (document.body) {
        document.body.className = initialPageSnapshot.bodyClassName;
      }

      const metaCs = document.querySelector('meta[name="color-scheme"]');
      if (metaCs) {
        if (initialPageSnapshot.metaColorScheme !== null && initialPageSnapshot.metaColorScheme !== undefined) {
          metaCs.setAttribute('content', initialPageSnapshot.metaColorScheme);
        }
      }

      if (Array.isArray(initialPageSnapshot.themeLinkStates)) {
        for (let i = 0; i < initialPageSnapshot.themeLinkStates.length; i++) {
          const item = initialPageSnapshot.themeLinkStates[i];
          if (item && item.link) {
            item.link.disabled = item.disabled;
          }
        }
      }

      try {
        for (const [k, val] of Object.entries(initialPageSnapshot.localStorage)) {
          if (val !== null) {
            localStorage.setItem(k, val);
          } else {
            localStorage.removeItem(k);
          }
        }
        window.dispatchEvent(new StorageEvent('storage', { key: 'theme' }));
      } catch (e) {}

      const secureFlag = location.protocol === 'https:' ? '; Secure' : '';
      if (initialPageSnapshot.cookieTheme) {
        try {
          const domain = location.hostname.includes('linkedin.com') ? '.linkedin.com' : location.hostname;
          document.cookie = `li_theme=${initialPageSnapshot.cookieTheme}; path=/; domain=${domain}; max-age=31536000; SameSite=Lax${secureFlag}`;
        } catch (e) {}
      }

      if (initialPageSnapshot.cookiePref) {
        try {
          const domain = location.hostname.includes('youtube.com') ? '.youtube.com' : location.hostname;
          document.cookie = `PREF=${initialPageSnapshot.cookiePref}; path=/; domain=${domain}; max-age=31536000; SameSite=Lax${secureFlag}`;
        } catch (e) {}
      }

      // If initial visual mode was different from current, toggle back
      if (initialPageSnapshot.initialVisualMode !== null) {
        const currentIsDark = isPageVisuallyDark();
        const targetIsDark = initialPageSnapshot.initialVisualMode === 'on';
        if (currentIsDark !== targetIsDark) {
          findNativeThemeToggle(targetIsDark ? 'dark' : 'light');
        }
      }
    } else {
      cleanupInertNativeAttributes();
    }

    appliedNativeMode = null;
    hasExtensionModifiedPage = false;
  }

  // Reset website to its genuine initial theme and persist Original mode
  function resetToOriginalTheme() {
    enableTransition();
    restoreOriginalPageState();

    // Record site as original so it remains in its original untouched state
    chrome.storage.local.get(['siteModes', 'disabledSites'], (res) => {
      const siteModes = res.siteModes || {};
      siteModes[HOSTNAME] = 'original';
      let disabledSites = Array.isArray(res.disabledSites) ? res.disabledSites : [];
      disabledSites = disabledSites.filter((h) => h !== HOSTNAME);
      chrome.storage.local.set({ siteModes, disabledSites }, () => {
        if (isTopWindow && window.__smartDarkUpdateModal) {
          window.__smartDarkUpdateModal();
        }
      });
    });
  }

  // Smooth visual transition when changing themes
  function enableTransition() {
    if (!document.documentElement) return;
    document.documentElement.classList.add('smart-dark-mode-transition');
    setTimeout(() => {
      if (document.documentElement) {
        document.documentElement.classList.remove('smart-dark-mode-transition');
      }
    }, 250);
  }

  // Offscreen 1x1 canvas for accurate color extraction and perceptual luminance (from theme-switcher)
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = sampleCanvas.height = 1;
  const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });

  function colorStringToRGBA(colorStr) {
    if (!colorStr || colorStr === 'transparent' || /rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(colorStr)) {
      return { r: 0, g: 0, b: 0, a: 0 };
    }
    sampleCtx.clearRect(0, 0, 1, 1);
    sampleCtx.fillStyle = '#000';
    sampleCtx.fillStyle = colorStr;
    sampleCtx.fillRect(0, 0, 1, 1);
    const d = sampleCtx.getImageData(0, 0, 1, 1).data;
    return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
  }

  function getPerceptualLuminance({ r, g, b }) {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }

  // Calculate relative luminance of a color string (0.0 = pure black, 1.0 = pure white)
  function getLuminance(colorStr) {
    const rgba = colorStringToRGBA(colorStr);
    if (rgba.a < 0.35) return null;
    return getPerceptualLuminance(rgba);
  }

  // Measure genuine rendered visual appearance of the page
  function analyzePageVisualState() {
    const root = document.documentElement;
    if (!root) return { isDark: false, luminance: 1.0 };

    // 1. Check color-scheme property
    try {
      const htmlCs = window.getComputedStyle(root).colorScheme;
      const bodyCs = document.body ? window.getComputedStyle(document.body).colorScheme : '';
      if (htmlCs === 'dark' || bodyCs === 'dark') {
        return { isDark: true, luminance: 0.1 };
      }
    } catch (e) {}

    // 2. Check meta[name="color-scheme"] tag
    try {
      const metaCs = document.querySelector('meta[name="color-scheme"]');
      if (metaCs) {
        const content = (metaCs.getAttribute('content') || '').toLowerCase();
        const isSystemDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (content === 'dark' || (content.includes('dark') && isSystemDark)) {
          return { isDark: true, luminance: 0.1 };
        }
      }
    } catch (e) {}

    // 3. Expanded element candidates (Google Search, YouTube, Web Apps, etc.)
    const candidates = [
      document.querySelector('ytd-app'),
      document.body,
      root,
      document.getElementById('cnt'),
      document.getElementById('center_col'),
      document.getElementById('rcnt'),
      document.getElementById('main'),
      document.getElementById('root'),
      document.getElementById('app'),
      document.getElementById('__next'),
      document.querySelector('main'),
      document.querySelector('[role="main"]'),
      document.querySelector('.layout'),
      document.querySelector('#content'),
      document.querySelector('.main-content')
    ];

    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (!el) continue;
      try {
        const bg = window.getComputedStyle(el).backgroundColor;
        const lum = getLuminance(bg);
        if (lum !== null) {
          return {
            isDark: lum < 0.45,
            luminance: lum
          };
        }
      } catch (e) {}
    }

    // 4. Sample actual visible rendered elements using 5-point canvas sampling
    try {
      const samplePoints = [
        [0.5, 0.5],
        [0.5, 0.2],
        [0.5, 0.8],
        [0.15, 0.5],
        [0.85, 0.5]
      ];
      const sampledLums = [];
      for (let i = 0; i < samplePoints.length; i++) {
        const [xRatio, yRatio] = samplePoints[i];
        const x = window.innerWidth * xRatio;
        const y = window.innerHeight * yRatio;
        if (x > 0 && y > 0) {
          let el = document.elementFromPoint(x, y);
          while (el && el !== root) {
            const bg = window.getComputedStyle(el).backgroundColor;
            const rgba = colorStringToRGBA(bg);
            if (rgba.a > 0.45) {
              sampledLums.push(getPerceptualLuminance(rgba));
              break;
            }
            el = el.parentElement;
          }
        }
      }
      if (sampledLums.length > 0) {
        const avgLum = sampledLums.reduce((a, b) => a + b, 0) / sampledLums.length;
        return {
          isDark: avgLum < 0.35,
          luminance: avgLum
        };
      }
    } catch (e) {}

    // 5. Check text color of visible content / headings on the page
    try {
      const textSample = document.querySelector('h1, h2, h3, p, [role="heading"], .g');
      if (textSample) {
        const textColor = window.getComputedStyle(textSample).color;
        const textLum = getLuminance(textColor);
        if (textLum !== null) {
          if (textLum > 0.6) {
            // Light text (white / light gray) indicates a dark background canvas
            return { isDark: true, luminance: 0.1 };
          } else if (textLum < 0.35) {
            // Dark text indicates a light background canvas
            return { isDark: false, luminance: 0.9 };
          }
        }
      }
    } catch (e) {}

    // 6. If background is transparent, check body/root text color
    const rootEl = document.body || root;
    if (rootEl) {
      try {
        const textColor = window.getComputedStyle(rootEl).color;
        const textLum = getLuminance(textColor);
        if (textLum !== null && textLum > 0.6) {
          return { isDark: true, luminance: 0.1 };
        }
      } catch (e) {}
    }

    // 7. Check if system is dark and page has dark media query rules
    try {
      const isSystemDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (isSystemDark && siteCSSFeaturesCache && siteCSSFeaturesCache.hasDarkMediaQuery) {
        return { isDark: true, luminance: 0.1 };
      }
    } catch (e) {}

    // Default browser light canvas
    return { isDark: false, luminance: 1.0 };
  }

  function isPageVisuallyDark() {
    const html = document.documentElement;
    if (html) {
      if (html.classList.contains('smart-dark-yt-dark')) return true;
      if (html.classList.contains('smart-dark-yt-light')) return false;
      const ytdApp = document.querySelector('ytd-app');
      if (html.hasAttribute('dark') && html.getAttribute('dark') !== 'false') return true;
      if (ytdApp && ytdApp.hasAttribute('dark')) return true;
      if (html.classList.contains('theme--mercado-dark') || html.classList.contains('theme--dark')) return true;
      if (html.classList.contains('theme--mercado') && !html.classList.contains('theme--mercado-dark')) return false;
      if (html.getAttribute('data-theme') === 'dark' || html.getAttribute('data-bs-theme') === 'dark' || html.getAttribute('data-color-mode') === 'dark') return true;
      if (html.getAttribute('data-theme') === 'light' || html.getAttribute('data-bs-theme') === 'light' || html.getAttribute('data-color-mode') === 'light') return false;
    }
    return analyzePageVisualState().isDark;
  }

  function detectCSSFeaturesInText(txt, features) {
    if (!txt) return false;
    let found = false;
    if (/prefers-color-scheme\s*:\s*(dark|light)/i.test(txt)) {
      features.hasDarkMediaQuery = true;
      found = true;
    }
    if (/html\.dark\b|\.dark\b/i.test(txt)) {
      features.hasDarkClass = true;
      found = true;
    }
    if (/\[data-theme\s*=\s*["']?dark["']?\]/i.test(txt)) {
      features.hasDataThemeDark = true;
      found = true;
    }
    if (/\[data-bs-theme\s*=\s*["']?dark["']?\]/i.test(txt)) {
      features.hasDataBsThemeDark = true;
      found = true;
    }
    if (/\[data-color-mode\s*=\s*["']?dark["']?\]/i.test(txt)) {
      features.hasColorModeDark = true;
      found = true;
    }
    if (/\[data-mantine-color-scheme\s*=\s*["']?dark["']?\]/i.test(txt)) {
      features.hasMantineDark = true;
      found = true;
    }
    if (/\[data-mui-color-scheme\s*=\s*["']?dark["']?\]/i.test(txt)) {
      features.hasMuiDark = true;
      found = true;
    }
    if (/html\[dark\]|\.theme-dark\b|\.dark-theme\b|theme--mercado-dark/i.test(txt)) {
      features.hasThemeDarkClass = true;
      found = true;
    }
    if (/skin-theme-clientpref-night/i.test(txt)) {
      features.hasWikipediaNight = true;
      found = true;
    }
    if (/light-dark\s*\(/i.test(txt)) {
      features.hasColorSchemeMeta = true;
      found = true;
    }
    return found;
  }

  // Scan stylesheets and style tags for supported native dark selectors & media queries
  function getSiteCSSFeatures() {
    if (siteCSSFeaturesCache !== null) return siteCSSFeaturesCache;

    const features = {
      hasDarkClass: false,
      hasDataThemeDark: false,
      hasDataBsThemeDark: false,
      hasColorModeDark: false,
      hasMantineDark: false,
      hasMuiDark: false,
      hasThemeDarkClass: false,
      hasWikipediaNight: false,
      hasDarkMediaQuery: false,
      hasThemeLinks: false,
      hasColorSchemeMeta: false
    };

    try {
      if (document.querySelector('link[data-color-theme], link[rel="stylesheet"][media*="prefers-color-scheme"]')) {
        features.hasThemeLinks = true;
      }

      const metaCs = document.querySelector('meta[name="color-scheme"]');
      if (metaCs) {
        const content = (metaCs.getAttribute('content') || '').toLowerCase();
        if (content.includes('light') && content.includes('dark')) {
          features.hasColorSchemeMeta = true;
        }
      }

      const rootCs = document.documentElement ? window.getComputedStyle(document.documentElement).colorScheme : '';
      if (rootCs && rootCs.includes('light') && rootCs.includes('dark')) {
        features.hasColorSchemeMeta = true;
      }

      for (let i = 0; i < document.styleSheets.length; i++) {
        const sheet = document.styleSheets[i];
        try {
          const rules = sheet.cssRules || sheet.rules;
          if (!rules) continue;
          for (let j = 0; j < rules.length; j++) {
            const rule = rules[j];
            if (rule.type === CSSRule.MEDIA_RULE && rule.media && /prefers-color-scheme\s*:\s*(dark|light)/i.test(rule.media.mediaText)) {
              features.hasDarkMediaQuery = true;
            }
            if (rule.selectorText) {
              const s = rule.selectorText.toLowerCase();
              if (s.includes('html.dark') || s.includes('.dark ') || s.endsWith('.dark')) features.hasDarkClass = true;
              if (s.includes('[data-theme="dark"]') || s.includes("[data-theme='dark']")) features.hasDataThemeDark = true;
              if (s.includes('[data-bs-theme="dark"]') || s.includes("[data-bs-theme='dark']")) features.hasDataBsThemeDark = true;
              if (s.includes('[data-color-mode="dark"]') || s.includes("[data-color-mode='dark']")) features.hasColorModeDark = true;
              if (s.includes('[data-mantine-color-scheme="dark"]')) features.hasMantineDark = true;
              if (s.includes('[data-mui-color-scheme="dark"]')) features.hasMuiDark = true;
              if (s.includes('html[dark]') || s.includes('[dark]') || s.includes('.theme-dark') || s.includes('.dark-theme') || s.includes('theme--mercado-dark') || s.includes('theme--dark')) features.hasThemeDarkClass = true;
              if (s.includes('skin-theme-clientpref-night')) features.hasWikipediaNight = true;
            }
          }
        } catch (e) {
          // Cross-origin stylesheet access restriction
        }
      }

      const styleTags = document.querySelectorAll('style');
      for (let i = 0; i < styleTags.length; i++) {
        detectCSSFeaturesInText(styleTags[i].textContent || '', features);
      }
    } catch (e) {}

    if (document.readyState === 'complete' && pendingCorsCount === 0) {
      siteCSSFeaturesCache = features;
    }
    return features;
  }

  // Safe element clickable checker
  function isElementClickable(el) {
    if (!el || typeof el.getBoundingClientRect !== 'function') return false;
    try {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') {
        if (el.tagName === 'INPUT' && el.type === 'checkbox') return true;
        return false;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0 && el.tagName !== 'INPUT') return false;
      return true;
    } catch (e) {
      return false;
    }
  }

  // Safe element clicker that triggers standard clean clicks
  function safeClick(el) {
    try {
      el.click();
    } catch (e) {
      try {
        el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      } catch (err) {}
    }
  }

  const TOGGLE_WORDS = /(dark|night|light|theme|colou?r[-_ ]?(mode|scheme)|appearance|moon|sun)/i;
  const TOGGLE_BAD = /lightbox|highlight|flashlight|spotlight|delight|lightning|sunday|sunrise|sunset|moonlight|samsung/i;
  const TOGGLE_STRONG = /theme|dark.?mode|light.?mode|color.?mode|colour.?mode|color.?scheme|appearance|night.?mode|dark.?theme|light.?theme/i;

  // Analyze element attributes to identify theme buttons/toggles
  function getElementThemeInfo(el) {
    const ariaLabel = (el.getAttribute('aria-label') || '').toLowerCase();
    const title = (el.getAttribute('title') || '').toLowerCase();
    const id = (el.id || '').toLowerCase();
    const className = (typeof el.className === 'string' ? el.className : '').toLowerCase();
    const text = (el.innerText || el.textContent || '').slice(0, 40).toLowerCase();

    const combined = `${ariaLabel} ${title} ${id} ${className} ${text}`;
    if (TOGGLE_BAD.test(combined)) {
      return { isThemeRelated: false, isDedicatedDark: false, isDedicatedLight: false, isToggleSwitch: false };
    }

    const hasThemeWord = /theme|color[-_]?mode|color[-_]?scheme|appearance|night[-_]?mode|day[-_]?mode/.test(combined);
    const hasSunOrMoon = /(?:^|[^a-z])(sun|moon|eclipse)(?:[^a-z]|$)|(?:sun|moon)(?:icon|btn|button|toggle|switch|mode)/.test(combined);
    const hasDarkWord = /(?:^|[^a-z])(dark|night)(?:[^a-z]|$)|(?:dark|night)(?:mode|theme|icon|btn|button|toggle|switch)/.test(combined);
    const hasLightWord = /(?:^|[^a-z])(light|day|sun)(?:[^a-z]|$)|(?:light|day|sun)(?:mode|theme|icon|btn|button|toggle|switch)/.test(combined);

    let svgMoon = false;
    let svgSun = false;
    const svg = el.querySelector('svg');
    if (svg) {
      const svgClass = (svg.getAttribute('class') || '').toLowerCase();
      const svgAria = (svg.getAttribute('aria-label') || '').toLowerCase();
      if (/moon|dark|night/.test(svgClass + ' ' + svgAria)) svgMoon = true;
      if (/sun|light|day/.test(svgClass + ' ' + svgAria)) svgSun = true;
    }

    const isThemeRelated = hasThemeWord || hasSunOrMoon || svgMoon || svgSun;

    const isExplicitDark = /switch to dark|turn on dark|enable dark|activate dark/.test(combined);
    const isExplicitLight = /switch to light|turn on light|enable light|activate light/.test(combined);

    const isDedicatedDark = isThemeRelated && (isExplicitDark || ((svgMoon || hasDarkWord) && !hasLightWord && !/toggle/.test(combined)));
    const isDedicatedLight = isThemeRelated && (isExplicitLight || ((svgSun || hasLightWord) && !hasDarkWord && !/toggle/.test(combined)));
    const isToggleSwitch = isThemeRelated && !isDedicatedDark && !isDedicatedLight;

    return { isThemeRelated, isDedicatedDark, isDedicatedLight, isToggleSwitch };
  }

  // Check if page contains any native theme toggle buttons
  function hasNativeToggleElement() {
    try {
      const explicit = document.querySelector(
        '[data-bs-theme-value], [data-theme-value], [data-set-theme], [data-theme-toggle], [data-theme-choice], #vector-appearance-mode-night, #vector-appearance-mode-day'
      );
      if (explicit) return true;

      const elements = document.querySelectorAll(
        'button, [role="button"], input[type="checkbox"], [role="switch"], a[role="button"], select.theme-select'
      );
      for (let i = 0; i < elements.length; i++) {
        const el = elements[i];
        if (isElementClickable(el)) {
          const info = getElementThemeInfo(el);
          if (info.isThemeRelated) return true;
        }
      }
    } catch (e) {}
    return false;
  }

  // Detect whether this website has native Dark Mode support
  function hasSiteNativeDarkSupport() {
    if (siteNativeSupportConfirmed !== null) {
      return siteNativeSupportConfirmed;
    }

    // 0. Platform architecture check (YouTube, LinkedIn, Mercado design system, etc.)
    const html = document.documentElement;
    if (
      HOSTNAME.includes('youtube.com') ||
      HOSTNAME.includes('linkedin.com') ||
      (html && (
        html.hasAttribute('dark') ||
        html.classList.contains('theme--mercado') ||
        html.classList.contains('theme--mercado-dark') ||
        html.classList.contains('artdeco')
      ))
    ) {
      siteNativeSupportConfirmed = true;
      return true;
    }

    // 1. Check if site has native interactive toggle elements
    if (hasNativeToggleElement()) {
      siteNativeSupportConfirmed = true;
      return true;
    }

    // 2. Check CSS features
    const css = getSiteCSSFeatures();
    if (
      css.hasDarkClass ||
      css.hasDataThemeDark ||
      css.hasDataBsThemeDark ||
      css.hasColorModeDark ||
      css.hasMantineDark ||
      css.hasMuiDark ||
      css.hasThemeDarkClass ||
      css.hasWikipediaNight ||
      css.hasDarkMediaQuery ||
      css.hasThemeLinks ||
      css.hasColorSchemeMeta
    ) {
      siteNativeSupportConfirmed = true;
      return true;
    }

    return false;
  }

  // Notify MAIN world script (content/page.js) of theme changes so window.matchMedia updates natively
  function notifyMainWorld(scheme) {
    const root = document.documentElement;
    if (root) {
      root.setAttribute('data-dark-theme-scheme', scheme);
    }
    try {
      window.dispatchEvent(new CustomEvent('__dark_theme_mode_event', { detail: { scheme } }));
    } catch (e) {}
  }

  // ========================================================
  // Dynamic In-Place CSS Media Query Engine & CORS Fetcher (from theme-switcher)
  // ========================================================
  const MQ_RE = /\(\s*prefers-color-scheme\s*:\s*(dark|light)\s*\)/gi;
  const TRUE_Q = '(min-width:0px)';
  const FALSE_Q = '(min-width:100000px)';

  function swapMediaQuery(str, targetScheme) {
    if (!str) return str;
    return str.replace(MQ_RE, (m, v) => (v.toLowerCase() === targetScheme ? TRUE_Q : FALSE_Q));
  }

  const origRuleMediaMap = new WeakMap();
  const corsRequestedNodes = new WeakSet();

  function fixMediaRules(rules, targetScheme) {
    if (!rules) return;
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i];
      try {
        if (rule.media && (rule.media.mediaText.includes('prefers-color-scheme') || origRuleMediaMap.has(rule))) {
          if (!origRuleMediaMap.has(rule)) {
            origRuleMediaMap.set(rule, rule.media.mediaText);
          }
          const orig = origRuleMediaMap.get(rule);
          if (targetScheme === 'dark' || targetScheme === 'light') {
            rule.media.mediaText = swapMediaQuery(orig, targetScheme);
          } else {
            rule.media.mediaText = orig;
          }
        }
        if (rule.styleSheet) processStyleSheet(rule.styleSheet, targetScheme);
        else if (rule.cssRules && rule.cssRules.length) fixMediaRules(rule.cssRules, targetScheme);
      } catch (e) {}
    }
  }

  function absolutizeUrls(css, base) {
    return css
      .replace(/url\(\s*(['"]?)(?!data:|https?:|\/\/|#)([^'")]+)\1\s*\)/gi, (m, q, u) => {
        try {
          return 'url("' + new URL(u, base).href + '")';
        } catch (e) {
          return m;
        }
      })
      .replace(/@import\s+(['"])([^'"]+)\1/gi, (m, q, u) => {
        try {
          return '@import "' + new URL(u, base).href + '"';
        } catch (e) {
          return m;
        }
      });
  }

  async function handleCrossOriginSheet(sheet, targetScheme) {
    const node = sheet.ownerNode;
    if (!node || !sheet.href || corsRequestedNodes.has(node) || !/^https?:/.test(sheet.href)) return;
    corsRequestedNodes.add(node);
    pendingCorsCount++;

    let res;
    try {
      res = await chrome.runtime.sendMessage({ type: 'fetchCSS', url: sheet.href });
    } catch (e) {
      corsRequestedNodes.delete(node);
      pendingCorsCount = Math.max(0, pendingCorsCount - 1);
      return;
    }

    try {
      if (!res || !res.ok || !res.text) {
        corsRequestedNodes.delete(node);
        return;
      }

      const corsFeatures = {};
      if (detectCSSFeaturesInText(res.text, corsFeatures)) {
        siteNativeSupportConfirmed = true;
        siteCSSFeaturesCache = null;
      }

      if (!/prefers-color-scheme/i.test(res.text)) return;

      const effectiveScheme = activeStylesheetScheme || targetScheme;
      const st = document.createElement('style');
      st.setAttribute('data-dark-theme', 'cors-rewritten');
      const swapped = (effectiveScheme === 'dark' || effectiveScheme === 'light') ? swapMediaQuery(res.text, effectiveScheme) : res.text;
      st.textContent = absolutizeUrls(swapped, res.url || sheet.href);
      node.after(st);
      try {
        sheet.disabled = true;
      } catch (e) {}
    } finally {
      pendingCorsCount = Math.max(0, pendingCorsCount - 1);
      if (pendingCorsCount === 0 && lastRequestedMode !== null) {
        applyTheme(lastRequestedMode);
      }
    }
  }

  function processStyleSheet(sheet, targetScheme) {
    let rules;
    try {
      rules = sheet.cssRules || sheet.rules;
    } catch (e) {
      handleCrossOriginSheet(sheet, targetScheme);
      return;
    }
    fixMediaRules(rules, targetScheme);
  }

  let activeStylesheetScheme = null;

  function processAllStylesheets(targetScheme) {
    activeStylesheetScheme = targetScheme;
    try {
      // 1. Rewrite media attributes on link tags
      document.querySelectorAll('link[rel="stylesheet"][media*="prefers-color-scheme"]').forEach((el) => {
        if (!el.hasAttribute('data-smart-orig-media')) {
          el.setAttribute('data-smart-orig-media', el.getAttribute('media') || '');
        }
        const orig = el.getAttribute('data-smart-orig-media') || '';
        if (targetScheme === 'dark' || targetScheme === 'light') {
          el.setAttribute('media', swapMediaQuery(orig, targetScheme));
        } else {
          el.setAttribute('media', orig);
        }
      });

      // 2. Rewrite CSS rules inside styleSheets
      for (let i = 0; i < document.styleSheets.length; i++) {
        processStyleSheet(document.styleSheets[i], targetScheme);
      }
    } catch (e) {}
  }

  // Dynamic stylesheet observer (watches for dynamically loaded CSS in SPAs)
  let sheetProcessTimer = 0;
  const scheduleSheetProcess = () => {
    clearTimeout(sheetProcessTimer);
    sheetProcessTimer = setTimeout(() => {
      if (activeStylesheetScheme) processAllStylesheets(activeStylesheetScheme);
    }, 150);
  };

  const sheetObserver = new MutationObserver((mutations) => {
    for (let i = 0; i < mutations.length; i++) {
      const added = mutations[i].addedNodes;
      for (let j = 0; j < added.length; j++) {
        const node = added[j];
        if (node.nodeType === 1 && (node.tagName === 'LINK' || node.tagName === 'STYLE')) {
          siteCSSFeaturesCache = null;
          scheduleSheetProcess();
          return;
        }
      }
    }
  });

  if (document.documentElement) {
    sheetObserver.observe(document.documentElement, { childList: true, subtree: true });
  }

  function applyExtractedMediaQueryDark(enable) {
    if (enable) {
      processAllStylesheets('dark');
    } else {
      processAllStylesheets('auto');
    }
  }

  // Switch stylesheets on sites that use dynamic link tags (e.g. GitHub Primer, media links)
  function switchNativeStylesheets(targetTheme) {
    try {
      const links = document.querySelectorAll('link[data-color-theme]');
      links.forEach((link) => {
        const theme = (link.getAttribute('data-color-theme') || '').toLowerCase();
        if (theme.includes(targetTheme)) {
          const dataHref = link.getAttribute('data-href');
          if (dataHref && !link.getAttribute('href')) {
            link.setAttribute('href', dataHref);
          }
          link.disabled = false;
        } else if (theme.includes(targetTheme === 'dark' ? 'light' : 'dark')) {
          link.disabled = true;
        }
      });
    } catch (e) {}
  }

  // Light CSS variable override for sites using CSS custom properties (e.g. GitHub Primer)
  function applyLightVariablesOverride(enable) {
    let style = document.getElementById('smart-dark-light-override');
    if (!enable) {
      if (style) style.remove();
      return;
    }
    if (!style) {
      style = document.createElement('style');
      style.id = 'smart-dark-light-override';
      (document.head || document.documentElement).appendChild(style);
    }
    style.textContent = `
      html[data-color-mode="light"], html.light {
        --bgColor-default: #ffffff !important;
        --bgColor-muted: #f6f8fa !important;
        --bgColor-inset: #f6f8fa !important;
        --fgColor-default: #1f2328 !important;
        --fgColor-muted: #656d76 !important;
        --borderColor-default: #d0d7de !important;
        --borderColor-muted: #d8dee4 !important;
        background-color: #ffffff !important;
        color: #1f2328 !important;
      }
      html[data-color-mode="light"] body, html.light body {
        background-color: #ffffff !important;
        color: #1f2328 !important;
      }
    `;
  }

  // Sync with standard frontend storage keys and notify framework listeners
  function syncNativeStorage(targetTheme) {
    try {
      const keys = [
        'theme', 'color-mode', 'color-scheme', 'darkMode', 'dark-mode',
        'chakra-ui-color-mode', 'mantine-color-scheme-value',
        'docusaurus.theme', 'vitepress-theme-appearance', 'starlight-theme'
      ];
      let changed = false;
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        const val = localStorage.getItem(key);
        if (val !== null) {
          const newVal = targetTheme === 'dark'
            ? (val === 'false' || val === 'true' ? 'true' : 'dark')
            : (val === 'false' || val === 'true' ? 'false' : 'light');
          if (val !== newVal) {
            localStorage.setItem(key, newVal);
            changed = true;
          }
        }
      }
      if (changed) {
        window.dispatchEvent(new StorageEvent('storage', {
          key: 'theme',
          newValue: targetTheme,
          url: window.location.href
        }));
        window.dispatchEvent(new CustomEvent('theme-change', { detail: { theme: targetTheme } }));
      }
    } catch (e) {}
  }

  // ========================================================
  // Smart Site Toggle Candidate Scoring & Dropdown Picker (from theme-switcher)
  // ========================================================

  function isCandidateVisible(el) {
    try {
      const r = el.getBoundingClientRect();
      const cs = window.getComputedStyle(el);
      return r.width > 4 && r.height > 4 && r.width < 450 && r.height < 200 &&
        cs.visibility !== 'hidden' && cs.display !== 'none' && cs.pointerEvents !== 'none';
    } catch (e) {
      return false;
    }
  }

  function getElementLabel(el) {
    return [
      el.getAttribute('aria-label'),
      el.getAttribute('title'),
      el.id,
      typeof el.className === 'string' ? el.className : '',
      el.getAttribute('data-testid'),
      el.getAttribute('name'),
      (el.textContent || '').trim().slice(0, 40)
    ].filter(Boolean).join(' ');
  }

  function pickThemeFromOpenMenu(targetTheme) {
    const wantRegex = targetTheme === 'dark'
      ? /^\s*(dark|night)(\s*(mode|theme))?\s*$/i
      : /^\s*(light|day)(\s*(mode|theme))?\s*$/i;
    const items = document.querySelectorAll('[role=menuitem],[role=menuitemradio],[role=option],[role=radio],li,button,a,label,span');
    for (let i = 0; i < items.length; i++) {
      const el = items[i];
      if (el.children.length > 2) continue;
      const t = (el.getAttribute('aria-label') || el.textContent || '').trim();
      if (wantRegex.test(t) && isCandidateVisible(el)) {
        safeClick(el);
        return true;
      }
    }
    return false;
  }

  // Discover and trigger native theme buttons or switches on the website
  function findNativeThemeToggle(targetTheme) {
    try {
      const isDarkNow = isPageVisuallyDark();

      // 1. Explicit data attributes / radio inputs
      const explicitSelector = targetTheme === 'dark'
        ? '[data-bs-theme-value="dark"], [data-theme-value="dark"], [data-set-theme="dark"], [data-theme-toggle="dark"], #vector-appearance-mode-night'
        : '[data-bs-theme-value="light"], [data-theme-value="light"], [data-set-theme="light"], [data-theme-toggle="light"], #vector-appearance-mode-day';

      const explicitBtn = document.querySelector(explicitSelector);
      if (explicitBtn && isElementClickable(explicitBtn)) {
        safeClick(explicitBtn);
        return true;
      }

      // 2. Dedicated theme buttons (e.g. Sun or Moon button) or <select> theme pickers
      const elements = document.querySelectorAll(
        'button, [role="button"], input[type="checkbox"], [role="switch"], a[role="button"], select'
      );

      for (let i = 0; i < elements.length; i++) {
        const el = elements[i];
        if (!isElementClickable(el)) continue;
        const info = getElementThemeInfo(el);
        if (!info.isThemeRelated) continue;

        if (el.tagName === 'SELECT') {
          const optRegex = targetTheme === 'dark' ? /\b(dark|night)\b/i : /\b(light|day)\b/i;
          for (let j = 0; j < el.options.length; j++) {
            const opt = el.options[j];
            if (optRegex.test(opt.value + ' ' + opt.textContent)) {
              if (el.value !== opt.value) {
                el.value = opt.value;
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
              }
              return true;
            }
          }
          continue;
        }

        if (targetTheme === 'dark' && info.isDedicatedDark) {
          safeClick(el);
          return true;
        }
        if (targetTheme === 'light' && info.isDedicatedLight) {
          safeClick(el);
          return true;
        }
      }

      // 3. Generic toggle switches (only click if current state differs from target)
      for (let i = 0; i < elements.length; i++) {
        const el = elements[i];
        if (!isElementClickable(el)) continue;
        const info = getElementThemeInfo(el);
        if (!info.isThemeRelated || !info.isToggleSwitch) continue;

        if (el.tagName === 'INPUT' && el.type === 'checkbox') {
          if (targetTheme === 'dark' && !el.checked) {
            safeClick(el);
            return true;
          } else if (targetTheme === 'light' && el.checked) {
            safeClick(el);
            return true;
          }
        } else {
          if ((targetTheme === 'dark' && !isDarkNow) || (targetTheme === 'light' && isDarkNow)) {
            safeClick(el);
            return true;
          }
        }
      }

      // 4. Heuristic candidate scoring & dropdown menu handling (from theme-switcher)
      const sel = 'button,[role=button],[role=switch],[role=menuitem],input[type=checkbox],input[type=radio],label,a[href^="#"],a:not([href]),summary,[tabindex]';
      const candidateEls = document.querySelectorAll(sel);
      const scoredList = [];

      for (let i = 0; i < candidateEls.length; i++) {
        const el = candidateEls[i];
        const label = getElementLabel(el);
        if (!TOGGLE_WORDS.test(label) || TOGGLE_BAD.test(label)) continue;
        if (el.tagName !== 'INPUT' && !isCandidateVisible(el)) continue;

        let score = 0;
        if (TOGGLE_STRONG.test(label)) score += 3;
        if (/dark|light/i.test(label)) score += 1;
        if (/switch|toggle/i.test(label)) score += 1;
        if (el.matches('button,[role=switch],input[type=checkbox]')) score += 1;
        if (el.children.length > 8) score -= 3;

        if (score >= 4) {
          scoredList.push({ el, score });
        }
      }

      if (scoredList.length > 0) {
        scoredList.sort((a, b) => b.score - a.score);
        const topEl = scoredList[0].el;
        safeClick(topEl);
        setTimeout(() => pickThemeFromOpenMenu(targetTheme), 150);
        return true;
      }
    } catch (e) {}
    return false;
  }

  function updateYouTubePrefCookie(isDark) {
    try {
      const domain = location.hostname.includes('youtube.com') ? '.youtube.com' : location.hostname;
      let pref = getCookieValue('PREF') || '';
      if (isDark) {
        if (pref.includes('f6=')) {
          pref = pref.replace(/f6=\d+/, 'f6=400');
        } else {
          pref = pref ? `${pref}&f6=400` : 'f6=400';
        }
      } else {
        if (pref.includes('f6=')) {
          pref = pref.replace(/f6=\d+/, 'f6=0');
        } else {
          pref = pref ? `${pref}&f6=0` : 'f6=0';
        }
      }
      document.cookie = `PREF=${pref}; path=/; domain=${domain}; max-age=31536000; SameSite=Lax; Secure`;
    } catch (e) {}
  }

  function applyYouTubeThemeOverride(mode) {
    if (!HOSTNAME.includes('youtube.com')) return;
    const html = document.documentElement;
    if (!html) return;

    let style = document.getElementById('smart-dark-youtube-styles');
    if (!mode) {
      if (style) style.remove();
      html.classList.remove('smart-dark-yt-light', 'smart-dark-yt-dark');
      return;
    }

    if (!style) {
      style = document.createElement('style');
      style.id = 'smart-dark-youtube-styles';
      (document.head || html).appendChild(style);
    }

    if (mode === 'light') {
      html.classList.add('smart-dark-yt-light');
      html.classList.remove('smart-dark-yt-dark');
      style.textContent = `
        html.smart-dark-yt-light,
        html.smart-dark-yt-light ytd-app,
        html.smart-dark-yt-light #masthead-container,
        html.smart-dark-yt-light ytd-masthead,
        html.smart-dark-yt-light #chips-wrapper,
        html.smart-dark-yt-light ytd-feed-filter-chip-bar-renderer,
        html.smart-dark-yt-light ytd-mini-guide-renderer,
        html.smart-dark-yt-light ytd-guide-renderer {
          --yt-spec-base-background: #ffffff !important;
          --yt-spec-raised-background: #ffffff !important;
          --yt-spec-menu-background: #ffffff !important;
          --yt-spec-text-primary: #0f0f0f !important;
          --yt-spec-text-secondary: #606060 !important;
          --yt-spec-general-background-a: #f2f2f2 !important;
          --yt-spec-general-background-b: #f8f8f8 !important;
          --yt-spec-general-background-c: #e5e5e5 !important;
          --yt-spec-badge-chip-background: rgba(0, 0, 0, 0.05) !important;
          --yt-spec-button-chip-background-hover: rgba(0, 0, 0, 0.1) !important;
          --ytd-searchbox-background: #ffffff !important;
          --ytd-searchbox-text-color: #0f0f0f !important;
          background-color: #ffffff !important;
        }
        html.smart-dark-yt-light ytd-app {
          background: #ffffff !important;
        }
        html.smart-dark-yt-light #masthead-container,
        html.smart-dark-yt-light ytd-masthead {
          background: #ffffff !important;
        }
        html.smart-dark-yt-light #chips-wrapper,
        html.smart-dark-yt-light ytd-feed-filter-chip-bar-renderer {
          background: #ffffff !important;
        }
        html.smart-dark-yt-light ytd-rich-grid-renderer {
          background: #ffffff !important;
        }
        html.smart-dark-yt-light #video-title,
        html.smart-dark-yt-light span#video-title,
        html.smart-dark-yt-light yt-formatted-string#video-title {
          color: #0f0f0f !important;
        }
        html.smart-dark-yt-light #channel-name yt-formatted-string,
        html.smart-dark-yt-light #metadata-line span {
          color: #606060 !important;
        }
        html.smart-dark-yt-light ytd-searchbox input#search {
          color: #0f0f0f !important;
        }
        html.smart-dark-yt-light yt-icon,
        html.smart-dark-yt-light .yt-icon-shape {
          color: #0f0f0f !important;
          fill: currentColor !important;
        }
        html.smart-dark-yt-light yt-chip-cloud-chip-renderer[selected] {
          --yt-spec-badge-chip-background: #0f0f0f !important;
          color: #ffffff !important;
        }
      `;
    } else if (mode === 'dark') {
      html.classList.add('smart-dark-yt-dark');
      html.classList.remove('smart-dark-yt-light');
      style.textContent = `
        html.smart-dark-yt-dark,
        html.smart-dark-yt-dark ytd-app,
        html.smart-dark-yt-dark #masthead-container,
        html.smart-dark-yt-dark ytd-masthead,
        html.smart-dark-yt-dark #chips-wrapper,
        html.smart-dark-yt-dark ytd-feed-filter-chip-bar-renderer,
        html.smart-dark-yt-dark ytd-mini-guide-renderer,
        html.smart-dark-yt-dark ytd-guide-renderer {
          --yt-spec-base-background: #0f0f0f !important;
          --yt-spec-raised-background: #212121 !important;
          --yt-spec-menu-background: #282828 !important;
          --yt-spec-text-primary: #f1f1f1 !important;
          --yt-spec-text-secondary: #aaaaaa !important;
          --yt-spec-general-background-a: #181818 !important;
          --yt-spec-general-background-b: #202020 !important;
          --yt-spec-general-background-c: #2d2d2d !important;
          --yt-spec-badge-chip-background: rgba(255, 255, 255, 0.1) !important;
          --yt-spec-button-chip-background-hover: rgba(255, 255, 255, 0.2) !important;
          --ytd-searchbox-background: #121212 !important;
          --ytd-searchbox-text-color: #f1f1f1 !important;
          background-color: #0f0f0f !important;
        }
        html.smart-dark-yt-dark ytd-app {
          background: #0f0f0f !important;
        }
        html.smart-dark-yt-dark #masthead-container,
        html.smart-dark-yt-dark ytd-masthead {
          background: #0f0f0f !important;
        }
        html.smart-dark-yt-dark #chips-wrapper,
        html.smart-dark-yt-dark ytd-feed-filter-chip-bar-renderer {
          background: #0f0f0f !important;
        }
        html.smart-dark-yt-dark #video-title,
        html.smart-dark-yt-dark span#video-title,
        html.smart-dark-yt-dark yt-formatted-string#video-title {
          color: #f1f1f1 !important;
        }
        html.smart-dark-yt-dark #channel-name yt-formatted-string,
        html.smart-dark-yt-dark #metadata-line span {
          color: #aaaaaa !important;
        }
        html.smart-dark-yt-dark ytd-searchbox input#search {
          color: #f1f1f1 !important;
        }
        html.smart-dark-yt-dark yt-icon,
        html.smart-dark-yt-dark .yt-icon-shape {
          color: #f1f1f1 !important;
          fill: currentColor !important;
        }
      `;
    }
  }

  // Apply native dark framework attributes and classes cleanly
  function applyNativeDarkAttributes() {
    const html = document.documentElement;
    if (!html) return;

    // YouTube native dark mode
    if (HOSTNAME.includes('youtube.com') || (html && html.querySelector && html.querySelector('ytd-app'))) {
      html.setAttribute('dark', 'true');
      html.setAttribute('darker-dark-theme', 'true');
      const ytdApp = document.querySelector('ytd-app');
      if (ytdApp) {
        ytdApp.setAttribute('dark', 'true');
        ytdApp.setAttribute('darker-dark-theme', 'true');
      }
      applyYouTubeThemeOverride('dark');
      updateYouTubePrefCookie(true);
    }

    // Platform-specific native dark mode (LinkedIn, etc.)
    if (
      HOSTNAME.includes('linkedin.com') ||
      html.classList.contains('theme--mercado') ||
      html.classList.contains('theme--mercado-dark') ||
      html.classList.contains('artdeco')
    ) {
      html.classList.remove('theme--mercado', 'theme--mercado-light', 'theme--light');
      html.classList.add('theme--mercado-dark', 'theme--dark');
      if (document.body) {
        document.body.classList.remove('theme--mercado', 'theme--mercado-light', 'theme--light');
        document.body.classList.add('theme--mercado-dark', 'theme--dark');
      }
      try {
        const domain = location.hostname.includes('linkedin.com') ? '.linkedin.com' : location.hostname;
        document.cookie = `li_theme=dark; path=/; domain=${domain}; max-age=31536000; SameSite=Lax; Secure`;
      } catch (e) {}
    }

    html.classList.add('dark', 'skin-theme-clientpref-night');
    html.classList.remove('light', 'skin-theme-clientpref-day', 'skin-theme-clientpref-os');

    html.setAttribute('data-theme', 'dark');
    html.setAttribute('data-bs-theme', 'dark');
    html.setAttribute('data-color-mode', 'dark');
    html.setAttribute('data-dark-theme', html.getAttribute('data-dark-theme') || 'dark');
    html.setAttribute('data-mantine-color-scheme', 'dark');
    html.setAttribute('data-mui-color-scheme', 'dark');
    html.style.colorScheme = 'dark';

    const metaCs = document.querySelector('meta[name="color-scheme"]');
    if (metaCs) {
      metaCs.setAttribute('content', 'dark');
    }

    if (document.body) {
      document.body.classList.add('theme-dark', 'chakra-ui-dark');
      document.body.classList.remove('theme-light', 'chakra-ui-light');
    }

    switchNativeStylesheets('dark');
    syncNativeStorage('dark');
  }

  // Apply native light framework attributes and classes cleanly
  function applyNativeLightAttributes() {
    const html = document.documentElement;
    if (!html) return;

    // YouTube native light mode
    if (HOSTNAME.includes('youtube.com') || (html && html.querySelector && html.querySelector('ytd-app'))) {
      html.removeAttribute('dark');
      html.removeAttribute('darker-dark-theme');
      html.removeAttribute('popup-dark-mode');
      const ytdApp = document.querySelector('ytd-app');
      if (ytdApp) {
        ytdApp.removeAttribute('dark');
        ytdApp.removeAttribute('darker-dark-theme');
      }
      document.querySelectorAll('[dark], [darker-dark-theme], [popup-dark-mode]').forEach((el) => {
        el.removeAttribute('dark');
        el.removeAttribute('darker-dark-theme');
        el.removeAttribute('popup-dark-mode');
      });
      applyYouTubeThemeOverride('light');
      updateYouTubePrefCookie(false);
    }

    // Platform-specific native light mode (LinkedIn, etc.)
    if (
      HOSTNAME.includes('linkedin.com') ||
      html.classList.contains('theme--mercado') ||
      html.classList.contains('theme--mercado-dark') ||
      html.classList.contains('artdeco')
    ) {
      html.classList.remove('theme--mercado-dark', 'theme--dark');
      html.classList.add('theme--mercado');
      if (document.body) {
        document.body.classList.remove('theme--mercado-dark', 'theme--dark');
        document.body.classList.add('theme--mercado');
      }
      try {
        const domain = location.hostname.includes('linkedin.com') ? '.linkedin.com' : location.hostname;
        document.cookie = `li_theme=light; path=/; domain=${domain}; max-age=31536000; SameSite=Lax; Secure`;
      } catch (e) {}
    }

    html.classList.remove('dark', 'skin-theme-clientpref-night');
    html.classList.add('light', 'skin-theme-clientpref-day');

    html.setAttribute('data-theme', 'light');
    html.setAttribute('data-bs-theme', 'light');
    html.setAttribute('data-color-mode', 'light');
    html.setAttribute('data-light-theme', html.getAttribute('data-light-theme') || 'light');
    html.setAttribute('data-mantine-color-scheme', 'light');
    html.setAttribute('data-mui-color-scheme', 'light');
    html.style.colorScheme = 'light';

    const metaCs = document.querySelector('meta[name="color-scheme"]');
    if (metaCs) {
      metaCs.setAttribute('content', 'light');
    }

    if (document.body) {
      document.body.classList.remove('theme-dark', 'chakra-ui-dark');
      document.body.classList.add('theme-light', 'chakra-ui-light');
    }

    switchNativeStylesheets('light');
    syncNativeStorage('light');
  }

  // Clean up inert attributes if site didn't respond to native classes
  function cleanupInertNativeAttributes() {
    const html = document.documentElement;
    if (!html) return;

    if (HOSTNAME.includes('linkedin.com') || HOSTNAME.includes('youtube.com')) {
      return;
    }

    html.classList.remove('dark', 'light', 'skin-theme-clientpref-night', 'skin-theme-clientpref-day');
    html.removeAttribute('data-theme');
    html.removeAttribute('data-bs-theme');
    html.removeAttribute('data-color-mode');
    html.removeAttribute('data-dark-theme');
    html.removeAttribute('data-light-theme');
    html.removeAttribute('data-mantine-color-scheme');
    html.removeAttribute('data-mui-color-scheme');
    html.style.colorScheme = '';

    if (document.body) {
      document.body.classList.remove('theme-dark', 'theme-light', 'chakra-ui-dark', 'chakra-ui-light');
    }
    applyExtractedMediaQueryDark(false);
  }

  // Preservation for already-dark code blocks & terminals in fallback mode
  function preserveDarkElements() {
    if (!document.body) return;
    try {
      const selectors = 'pre, .highlight, div[class*="code"], div[class*="terminal"], div[class*="syntax"], [data-theme="dark"]';
      const items = document.querySelectorAll(selectors);
      const count = Math.min(items.length, 60);
      for (let i = 0; i < count; i++) {
        const el = items[i];
        if (el.hasAttribute('data-dark-theme-preserve')) continue;
        const bg = window.getComputedStyle(el).backgroundColor;
        const lum = getLuminance(bg);
        if (lum !== null && lum < 0.3) {
          el.setAttribute('data-dark-theme-preserve', 'true');
        }
      }
    } catch (e) {}
  }

  // Central Theme Application Engine:
  // If the site natively supports Dark/Light mode, ONLY toggle the website's native modes.
  // Never inject the fallback filter on native-capable websites!
  function applyTheme(effectiveMode) {
    if (!document.documentElement || isApplyingTheme) return;
    isApplyingTheme = true;
    lastRequestedMode = effectiveMode;

    try {
      const root = document.documentElement;

      // Original mode: leave untouched if not modified, or restore original state if previously modified
      if (effectiveMode === 'original' || effectiveMode === 'auto') {
        const wasModified = hasExtensionModifiedPage ||
          appliedNativeMode !== null ||
          root.classList.contains('smart-dark-mode-on') ||
          root.classList.contains('smart-dark-mode-auto') ||
          root.classList.contains('smart-light-mode-on') ||
          root.hasAttribute('data-dark-theme-scheme');
        if (wasModified) {
          restoreOriginalPageState();
        }
        return;
      }

      // Refresh snapshot right before the extension modifies the page for the first time
      if (!hasExtensionModifiedPage) {
        captureInitialState(true);
        hasExtensionModifiedPage = true;
      }

      const activeMode = effectiveMode;

      // Always remove extension filter classes and fallback bg flag first
      root.classList.remove('smart-dark-mode-on', 'smart-dark-mode-auto', 'smart-light-mode-on');
      root.removeAttribute('data-dark-fallback-bg');

      // Inform MAIN-world script (content/page.js) and rewrite stylesheets
      if (effectiveMode === 'auto') {
        notifyMainWorld('auto');
        processAllStylesheets('auto');
        if (initialPageSnapshot && initialPageSnapshot.metaColorScheme !== undefined) {
          const metaCs = document.querySelector('meta[name="color-scheme"]');
          if (metaCs && initialPageSnapshot.metaColorScheme !== null) {
            metaCs.setAttribute('content', initialPageSnapshot.metaColorScheme);
          }
        }
      } else if (activeMode === 'on') {
        notifyMainWorld('dark');
        processAllStylesheets('dark');
      } else {
        notifyMainWorld('light');
        processAllStylesheets('light');
      }

      const isNativeSupported = hasSiteNativeDarkSupport();

      if (activeMode === 'on') {
        // ==========================================
        // USER WANTS DARK MODE:
        // ==========================================
        applyLightVariablesOverride(false);

        // 1. If website natively supports Dark Mode:
        // Exclusively activate the site's native dark mode every single time!
        if (isNativeSupported) {
          findNativeThemeToggle('dark');
          applyNativeDarkAttributes();
          appliedNativeMode = 'native-dark';
          // Crucial: NEVER apply fallback filter on a site with native dark support!
          return;
        }

        // 2. If website is already visually dark natively:
        if (isPageVisuallyDark()) {
          siteNativeSupportConfirmed = true;
          appliedNativeMode = 'native-dark';
          return;
        }

        // 3. Attempt native activation first (in case just loaded):
        findNativeThemeToggle('dark');
        applyNativeDarkAttributes();

        if (isPageVisuallyDark()) {
          siteNativeSupportConfirmed = true;
          appliedNativeMode = 'native-dark';
          return;
        }

        // 4. Truly unsupported website: apply comfortable fallback filter
        // Defer fallback inversion until DOM/body and cross-origin stylesheets are ready
        if ((document.readyState === 'loading' && !document.body) || pendingCorsCount > 0) {
          return;
        }
        cleanupInertNativeAttributes();
        const rootBg = window.getComputedStyle(root).backgroundColor;
        if (!rootBg || /rgba\(\s*0,\s*0,\s*0,\s*0\s*\)|transparent/.test(rootBg)) {
          root.setAttribute('data-dark-fallback-bg', '');
        }
        root.classList.add('smart-dark-mode-on');
        appliedNativeMode = 'fallback-dark';
        preserveDarkElements();

      } else {
        // ==========================================
        // USER WANTS LIGHT MODE:
        // ==========================================

        // 1. If website natively supports themes:
        // Exclusively activate the site's native light mode every single time!
        if (isNativeSupported) {
          findNativeThemeToggle('light');
          applyNativeLightAttributes();
          appliedNativeMode = 'native-light';
          // Crucial: NEVER apply fallback filter on a site with native support!
          return;
        }

        // 2. If website is already natively light:
        if (!isPageVisuallyDark()) {
          cleanupInertNativeAttributes();
          applyLightVariablesOverride(false);
          appliedNativeMode = 'native-light';
          return;
        }

        // 3. Attempt native light activation:
        findNativeThemeToggle('light');
        applyNativeLightAttributes();

        if (!isPageVisuallyDark()) {
          appliedNativeMode = 'native-light';
          return;
        }

        // 4. Truly dark-only website (Steam, Spotify): apply fallback light filter
        // Defer fallback inversion until DOM/body and cross-origin stylesheets are ready
        if ((document.readyState === 'loading' && !document.body) || pendingCorsCount > 0) {
          return;
        }
        applyLightVariablesOverride(false);
        const rootBg = window.getComputedStyle(root).backgroundColor;
        if (!rootBg || /rgba\(\s*0,\s*0,\s*0,\s*0\s*\)|transparent/.test(rootBg)) {
          root.setAttribute('data-dark-fallback-bg', '');
        }
        root.classList.add('smart-light-mode-on');
        appliedNativeMode = 'fallback-light';
      }
    } finally {
      isApplyingTheme = false;
    }
  }

  // Detect exact live visual state of the page
  function getPageCurrentVisualMode() {
    const root = document.documentElement;
    if (root.classList.contains('smart-dark-mode-on')) return 'on';
    if (root.classList.contains('smart-light-mode-on')) return 'off';
    return isPageVisuallyDark() ? 'on' : 'off';
  }

  function updateTheme() {
    chrome.storage.local.get(['mode', 'siteModes', 'disabledSites'], (res) => {
      const disabledSites = Array.isArray(res.disabledSites) ? res.disabledSites : [];
      if (disabledSites.includes(HOSTNAME)) {
        applyTheme('original');
        return;
      }
      const siteModes = res.siteModes || {};
      const effectiveMode = siteModes[HOSTNAME] || res.mode || 'original';
      applyTheme(effectiveMode);
    });
  }

  // SPA Route Change Listener to keep theme intact across router navigations
  function setupSPARouteListener() {
    const handleRouteChange = () => {
      setTimeout(() => {
        chrome.storage.local.get(['mode', 'siteModes', 'disabledSites'], (res) => {
          const disabledSites = Array.isArray(res.disabledSites) ? res.disabledSites : [];
          if (disabledSites.includes(HOSTNAME)) return;
          const siteModes = res.siteModes || {};
          const effectiveMode = siteModes[HOSTNAME] || res.mode || 'original';
          applyTheme(effectiveMode);
        });
      }, 100);
    };

    window.addEventListener('popstate', handleRouteChange);
    // Receive pushState/replaceState notifications from MAIN world (content/page.js)
    window.addEventListener('__dark_theme_route_change', handleRouteChange);
  }

  function updateSnapshotDOM() {
    if (!hasExtensionModifiedPage) {
      captureInitialState(true);
    }
  }

  // Capture initial DOM snapshot before applying any theme changes
  if (document.readyState !== 'loading') {
    updateSnapshotDOM();
    preserveDarkElements();
  }

  // Initial apply & lifecycle listeners
  updateTheme();
  setupSPARouteListener();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      updateSnapshotDOM();
      preserveDarkElements();
      updateTheme();
    });
  }

  window.addEventListener('load', () => {
    updateSnapshotDOM();
    preserveDarkElements();
    updateTheme();
  });

  // System scheme change listener for real-time synchronization in auto mode
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      chrome.storage.local.get(['mode', 'siteModes', 'disabledSites'], (res) => {
        const disabledSites = Array.isArray(res.disabledSites) ? res.disabledSites : [];
        if (disabledSites.includes(HOSTNAME)) return;
        const siteModes = res.siteModes || {};
        const currentMode = siteModes[HOSTNAME] || res.mode || 'auto';
        if (currentMode === 'auto') {
          enableTransition();
          applyTheme('auto');
          if (isTopWindow && window.__smartDarkUpdateModal) {
            window.__smartDarkUpdateModal();
          }
        }
      });
    });
  }

  // Listen for storage changes relevant to this tab's hostname or global mode
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    const modeChanged = Boolean(changes.mode);
    const siteModeChanged = Boolean(changes.siteModes) &&
      ((changes.siteModes.oldValue && changes.siteModes.oldValue[HOSTNAME]) !==
       (changes.siteModes.newValue && changes.siteModes.newValue[HOSTNAME]));
    const disabledChanged = Boolean(changes.disabledSites) &&
      ((Array.isArray(changes.disabledSites.oldValue) && changes.disabledSites.oldValue.includes(HOSTNAME)) !==
       (Array.isArray(changes.disabledSites.newValue) && changes.disabledSites.newValue.includes(HOSTNAME)));

    if (modeChanged || siteModeChanged || disabledChanged) {
      enableTransition();
      updateTheme();
      if (isTopWindow && window.__smartDarkUpdateModal) {
        window.__smartDarkUpdateModal();
      }
    }
  });

  /* ========================================================
     2. Draggable Apple Settings Modal (Shadow DOM)
     ======================================================== */
  if (!isTopWindow) return;

  let modalHost = null;
  let shadowRoot = null;
  let isModalOpen = false;

  function createModal() {
    if (modalHost) return;

    modalHost = document.createElement('div');
    modalHost.id = 'smart-dark-mode-modal-host';
    modalHost.style.cssText = 'position: fixed !important; inset: 0 !important; pointer-events: none !important; z-index: 2147483647 !important; display: block !important;';
    shadowRoot = modalHost.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      :host {
        all: initial !important;
        position: fixed !important;
        inset: 0 !important;
        pointer-events: none !important;
        z-index: 2147483647 !important;
        display: block !important;
      }

      .fn-set {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 2147483647;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        user-select: none;
        opacity: 0;
        visibility: hidden;
        transition: opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s;
      }

      .fn-set.is-visible {
        opacity: 1;
        visibility: visible;
      }

      /* Modal Body - Centered by default */
      .fn-set__modal {
        position: fixed;
        pointer-events: auto;
        width: 300px;
        max-width: calc(100vw - 32px);
        border-radius: 28px;
        background: #ffffff;
        overflow: hidden;
        box-sizing: border-box;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.3), 0 4px 16px rgba(0, 0, 0, 0.08);
        cursor: grab;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) scale(0.95);
        opacity: 0;
        transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease, background-color 0.25s ease, border-color 0.25s ease;
      }

      .fn-set.is-visible .fn-set__modal {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }

      .fn-set__modal.is-dragging {
        cursor: grabbing !important;
        box-shadow: 0 32px 80px rgba(0, 0, 0, 0.45);
        transition: none !important;
      }

      .fn-dark .fn-set__modal {
        background: #1c1c1e;
        border: 1px solid rgba(255, 255, 255, 0.12);
        box-shadow: 0 28px 70px rgba(0, 0, 0, 0.7);
      }

      /* Header Actions (Refresh + Close) */
      .fn-set__header-actions {
        position: absolute;
        top: 24px;
        right: 24px;
        display: flex;
        align-items: center;
        gap: 6px;
        z-index: 10;
      }

      .fn-set__btn-action {
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: none;
        border-radius: 50%;
        background: transparent;
        color: #121212;
        cursor: pointer;
        padding: 0;
        margin: 0;
        box-sizing: border-box;
        transition: background 0.15s ease, transform 0.15s ease, color 0.15s ease;
      }
      .fn-dark .fn-set__btn-action {
        color: #fefefe;
      }
      .fn-set__btn-action:hover {
        background: rgba(127, 127, 127, 0.16);
        transform: scale(1.08);
      }
      .fn-set__btn-action:active {
        transform: scale(0.94);
      }

      .fn-set__btn-action.is-spinning svg {
        animation: fn-spin 0.55s cubic-bezier(0.16, 1, 0.3, 1);
      }
      @keyframes fn-spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(-360deg); }
      }

      /* Content & Title */
      .fn-set__content {
        padding: 28px 30px 28px;
      }
      .fn-set__title {
        margin: 0;
        font-size: 22px;
        font-weight: 600;
        color: #121212;
        letter-spacing: -0.02em;
      }
      .fn-dark .fn-set__title {
        color: #fefefe;
      }

      /* Row & Groups */
      .fn-set__row {
        display: flex;
        align-items: center;
        justify-content: center;
        margin-top: 22px;
      }
      .fn-set__group {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 16px;
      }

      /* Theme buttons */
      .fn-set__theme {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        margin: 0;
        padding: 0;
        border: 1.5px solid #d7d7db;
        border-radius: 50%;
        background: #f2f2f7;
        color: #121212;
        cursor: pointer;
        box-sizing: border-box;
        transition: box-shadow 0.2s cubic-bezier(0.19, 1, 0.22, 1);
      }

      .fn-set__theme--auto {
        background: #f2f2f7;
        color: #121212;
      }
      .fn-set__theme--light {
        background: #f2f2f7;
        color: #121212;
      }
      .fn-set__theme--dark {
        background: #2c2c2e;
        border-color: transparent;
        color: #f2f2f7;
      }

      /* Dark modal button styling */
      .fn-dark .fn-set__theme {
        border-color: rgba(255, 255, 255, 0.15);
      }
      .fn-dark .fn-set__theme--auto {
        background: #2c2c2e;
        color: #fefefe;
      }
      .fn-dark .fn-set__theme--light {
        background: #2c2c2e;
        color: #fefefe;
      }
      .fn-dark .fn-set__theme--dark {
        background: #2c2c2e;
        color: #fefefe;
      }

      /* Active Ring Selection */
      .fn-set__theme--on {
        border-color: transparent !important;
        box-shadow: 0 0 0 2px #ffffff, 0 0 0 4px #007aff !important;
        color: #007aff !important;
      }
      .fn-dark .fn-set__theme--on {
        box-shadow: 0 0 0 2px #1c1c1e, 0 0 0 4px #007aff !important;
        color: #007aff !important;
      }

      .fn-set__theme svg {
        width: 20px;
        height: 20px;
        opacity: 0.75;
      }
      .fn-set__theme:hover svg,
      .fn-set__theme--on svg {
        opacity: 1;
      }
    `;

    const container = document.createElement('div');
    container.className = 'fn-set fn-dark';
    container.id = 'fnSetRoot';

    container.innerHTML = `
      <div class="fn-set__modal" id="fnSetModal">
        <!-- Header Action Buttons (Refresh + Close) -->
        <div class="fn-set__header-actions">
          <!-- Refresh Button -->
          <button type="button" class="fn-set__btn-action" id="btnRefresh" aria-label="Reset to original site theme" title="Reset to original theme">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
              <path d="M3 3v5h5"></path>
            </svg>
          </button>

          <!-- Close Button -->
          <button type="button" class="fn-set__btn-action fn-set__close" id="btnClose" aria-label="Close" title="Close">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div class="fn-set__content">
          <h1 class="fn-set__title">Settings</h1>

          <div class="fn-set__row">
            <div class="fn-set__group" role="radiogroup" aria-label="Theme">
              <!-- Original -->
              <button type="button" class="fn-set__theme fn-set__theme--auto" id="themeAuto" title="Original" aria-label="Original">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="2" y="3" width="20" height="14" rx="2"></rect>
                  <line x1="8" y1="21" x2="16" y2="21"></line>
                  <line x1="12" y1="17" x2="12" y2="21"></line>
                </svg>
              </button>

              <!-- Light -->
              <button type="button" class="fn-set__theme fn-set__theme--light" id="themeLight" title="Light">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="5"></circle>
                  <line x1="12" y1="1" x2="12" y2="3"></line>
                  <line x1="12" y1="21" x2="12" y2="23"></line>
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                  <line x1="1" y1="12" x2="3" y2="12"></line>
                  <line x1="21" y1="12" x2="23" y2="12"></line>
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
                </svg>
              </button>

              <!-- Dark -->
              <button type="button" class="fn-set__theme fn-set__theme--dark" id="themeDark" title="Dark">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    shadowRoot.appendChild(style);
    shadowRoot.appendChild(container);

    const mount = () => {
      if (document.body) {
        document.body.appendChild(modalHost);
      } else {
        document.documentElement.appendChild(modalHost);
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mount);
    } else {
      mount();
    }

    setupModalInteractions(container, shadowRoot);
  }

  function setupModalInteractions(container, shadow) {
    const modal = shadow.getElementById('fnSetModal');
    const btnClose = shadow.getElementById('btnClose');
    const btnRefresh = shadow.getElementById('btnRefresh');
    const themeAuto = shadow.getElementById('themeAuto');
    const themeLight = shadow.getElementById('themeLight');
    const themeDark = shadow.getElementById('themeDark');
    const themeButtons = [themeAuto, themeLight, themeDark];

    function updateModalUI(mode) {
      themeButtons.forEach((b) => b.classList.remove('fn-set__theme--on'));

      const isSystemDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      let isDarkModal = false;

      if (mode === 'on') {
        themeDark.classList.add('fn-set__theme--on');
        isDarkModal = true;
      } else if (mode === 'off') {
        themeLight.classList.add('fn-set__theme--on');
        isDarkModal = false;
      } else {
        themeAuto.classList.add('fn-set__theme--on');
        isDarkModal = isPageVisuallyDark() || isSystemDark;
      }

      if (isDarkModal) {
        container.classList.add('fn-dark');
      } else {
        container.classList.remove('fn-dark');
      }
    }

    // Update UI: Pre-select exactly what the current page is right now
    function refreshUI() {
      chrome.storage.local.get(['mode', 'siteModes', 'disabledSites'], (res) => {
        const disabledSites = Array.isArray(res.disabledSites) ? res.disabledSites : [];
        if (disabledSites.includes(HOSTNAME)) {
          updateModalUI('original');
          return;
        }
        const siteModes = res.siteModes || {};
        const effectiveMode = siteModes[HOSTNAME] || res.mode || 'original';
        updateModalUI(effectiveMode);
      });
    }

    window.__smartDarkUpdateModal = refreshUI;
    refreshUI();

    function setSiteMode(newMode) {
      // 1. Instant UI update for zero latency
      updateModalUI(newMode);

      // 2. Smoothly apply theme
      enableTransition();
      applyTheme(newMode);

      // 3. Persist site preference in storage and clear from disabledSites
      chrome.storage.local.get(['siteModes', 'disabledSites'], (res) => {
        const siteModes = res.siteModes || {};
        siteModes[HOSTNAME] = newMode;
        let disabledSites = Array.isArray(res.disabledSites) ? res.disabledSites : [];
        disabledSites = disabledSites.filter((h) => h !== HOSTNAME);
        chrome.storage.local.set({ siteModes, disabledSites });
      });
    }

    // Theme clicks
    themeAuto.addEventListener('click', (e) => {
      e.stopPropagation();
      setSiteMode('original');
    });

    themeLight.addEventListener('click', (e) => {
      e.stopPropagation();
      setSiteMode('off');
    });

    themeDark.addEventListener('click', (e) => {
      e.stopPropagation();
      setSiteMode('on');
    });

    // Refresh / Reset button
    if (btnRefresh) {
      btnRefresh.addEventListener('click', (e) => {
        e.stopPropagation();
        btnRefresh.classList.add('is-spinning');
        setTimeout(() => btnRefresh.classList.remove('is-spinning'), 550);
        resetToOriginalTheme();
      });
    }

    // Close button
    btnClose.addEventListener('click', (e) => {
      e.stopPropagation();
      closeModal();
    });

    // Close on Escape key
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isModalOpen) {
        closeModal();
      }
    });

    /* ========================================================
       DRAGGING ENGINE (Mouse + Touch Support)
       ======================================================== */
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialLeft = 0;
    let initialTop = 0;

    function onStartDrag(clientX, clientY, target) {
      if (target.closest('button') || target.closest('input')) return false;

      isDragging = true;
      modal.classList.add('is-dragging');

      const rect = modal.getBoundingClientRect();
      modal.style.transform = 'none';
      modal.style.left = `${rect.left}px`;
      modal.style.top = `${rect.top}px`;
      modal.style.right = 'auto';
      modal.style.bottom = 'auto';

      startX = clientX;
      startY = clientY;
      initialLeft = rect.left;
      initialTop = rect.top;
      return true;
    }

    function onMoveDrag(clientX, clientY) {
      if (!isDragging) return;

      const deltaX = clientX - startX;
      const deltaY = clientY - startY;

      let newLeft = initialLeft + deltaX;
      let newTop = initialTop + deltaY;

      const modalWidth = modal.offsetWidth;
      const modalHeight = modal.offsetHeight;
      const maxLeft = window.innerWidth - modalWidth - 10;
      const maxTop = window.innerHeight - modalHeight - 10;

      newLeft = Math.max(10, Math.min(newLeft, maxLeft));
      newTop = Math.max(10, Math.min(newTop, maxTop));

      modal.style.left = `${newLeft}px`;
      modal.style.top = `${newTop}px`;
    }

    function onEndDrag() {
      if (isDragging) {
        isDragging = false;
        modal.classList.remove('is-dragging');
      }
    }

    // Mouse events
    modal.addEventListener('mousedown', (e) => {
      if (onStartDrag(e.clientX, e.clientY, e.target)) {
        e.preventDefault();
      }
    });
    window.addEventListener('mousemove', (e) => onMoveDrag(e.clientX, e.clientY));
    window.addEventListener('mouseup', onEndDrag);

    // Touch events
    modal.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        if (onStartDrag(touch.clientX, touch.clientY, e.target)) {
          e.preventDefault();
        }
      }
    }, { passive: false });

    window.addEventListener('touchmove', (e) => {
      if (isDragging && e.touches.length === 1) {
        const touch = e.touches[0];
        onMoveDrag(touch.clientX, touch.clientY);
        e.preventDefault();
      }
    }, { passive: false });

    window.addEventListener('touchend', onEndDrag);
    window.addEventListener('touchcancel', onEndDrag);

    // Keep modal inside viewport on window resize
    window.addEventListener('resize', () => {
      if (!isModalOpen || !modal) return;
      if (modal.style.left && modal.style.left.endsWith('px')) {
        const modalWidth = modal.offsetWidth;
        const modalHeight = modal.offsetHeight;
        const maxLeft = Math.max(10, window.innerWidth - modalWidth - 10);
        const maxTop = Math.max(10, window.innerHeight - modalHeight - 10);

        let currentLeft = parseFloat(modal.style.left) || 10;
        let currentTop = parseFloat(modal.style.top) || 10;

        currentLeft = Math.max(10, Math.min(currentLeft, maxLeft));
        currentTop = Math.max(10, Math.min(currentTop, maxTop));

        modal.style.left = `${currentLeft}px`;
        modal.style.top = `${currentTop}px`;
      }
    });
  }

  function openModal() {
    createModal();
    const container = shadowRoot.getElementById('fnSetRoot');
    const modal = shadowRoot.getElementById('fnSetModal');

    modal.style.left = '50%';
    modal.style.top = '50%';
    modal.style.transform = '';
    modal.classList.remove('is-dragging');

    if (window.__smartDarkUpdateModal) {
      window.__smartDarkUpdateModal();
    }

    container.classList.add('is-visible');
    isModalOpen = true;
  }

  function closeModal() {
    if (!shadowRoot) return;
    const container = shadowRoot.getElementById('fnSetRoot');
    if (container) {
      container.classList.remove('is-visible');
    }
    isModalOpen = false;
  }

  function toggleModal() {
    if (isModalOpen) {
      closeModal();
    } else {
      openModal();
    }
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message && message.type === 'TOGGLE_MODAL') {
      toggleModal();
      sendResponse({ status: 'ok', isOpen: isModalOpen });
    } else if (message && message.type === 'GET_VISUAL_MODE') {
      sendResponse({ visualMode: getPageCurrentVisualMode() });
    } else if (message && message.type === 'RESET_THEME') {
      resetToOriginalTheme();
      sendResponse({ status: 'ok', visualMode: getPageCurrentVisualMode() });
    }
  });
})();
