/**
 * Dark Theme - Apple Settings Modal Controller
 */

document.addEventListener('DOMContentLoaded', async () => {
  const root = document.getElementById('fnSetRoot');
  const layer = document.getElementById('fnSetLayer');
  const btnClose = document.getElementById('btnClose');

  const themeAuto = document.getElementById('themeAuto');
  const themeLight = document.getElementById('themeLight');
  const themeDark = document.getElementById('themeDark');
  const themeButtons = [themeAuto, themeLight, themeDark];

  let currentHostname = '';
  let activeTabId = null;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url && tab.url.startsWith('http')) {
      currentHostname = new URL(tab.url).hostname;
      activeTabId = tab.id;
    }
  } catch (e) {}

  function isSystemDark() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function applyThemeUI(mode) {
    themeButtons.forEach((btn) => btn.classList.remove('fn-set__theme--on'));

    let isDarkModal = false;

    if (mode === 'on') {
      themeDark.classList.add('fn-set__theme--on');
      isDarkModal = true;
    } else if (mode === 'off') {
      themeLight.classList.add('fn-set__theme--on');
      isDarkModal = false;
    } else {
      themeAuto.classList.add('fn-set__theme--on');
      isDarkModal = isSystemDark();
    }

    if (isDarkModal) {
      root.classList.add('fn-dark');
    } else {
      root.classList.remove('fn-dark');
    }
  }

  // Load stored settings with per-site isolation and live page state fallback
  chrome.storage.local.get(['mode', 'siteModes', 'disabledSites'], (res) => {
    const disabledSites = Array.isArray(res.disabledSites) ? res.disabledSites : [];
    if (currentHostname && disabledSites.includes(currentHostname)) {
      applyThemeUI('original');
      return;
    }
    const siteModes = res.siteModes || {};
    const effectiveMode = (currentHostname && siteModes[currentHostname]) || res.mode || 'original';
    applyThemeUI(effectiveMode);
  });

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    chrome.storage.local.get(['mode', 'siteModes', 'disabledSites'], (res) => {
      const disabledSites = Array.isArray(res.disabledSites) ? res.disabledSites : [];
      if (currentHostname && disabledSites.includes(currentHostname)) return;
      const siteModes = res.siteModes || {};
      const mode = (currentHostname && siteModes[currentHostname]) || res.mode || 'original';
      if (mode === 'original' || mode === 'auto') {
        applyThemeUI('original');
      }
    });
  });

  function setMode(newMode) {
    chrome.storage.local.get(['siteModes', 'disabledSites'], (res) => {
      const siteModes = res.siteModes || {};
      if (currentHostname) {
        siteModes[currentHostname] = newMode;
      }
      let disabledSites = Array.isArray(res.disabledSites) ? res.disabledSites : [];
      if (currentHostname) {
        disabledSites = disabledSites.filter((h) => h !== currentHostname);
      }
      chrome.storage.local.set({ siteModes, disabledSites }, () => {
        applyThemeUI(newMode);
      });
    });
  }

  themeAuto.addEventListener('click', () => setMode('original'));
  themeLight.addEventListener('click', () => setMode('off'));
  themeDark.addEventListener('click', () => setMode('on'));

  const btnRefresh = document.getElementById('btnRefresh');
  if (btnRefresh) {
    btnRefresh.addEventListener('click', () => {
      btnRefresh.classList.add('is-spinning');
      setTimeout(() => btnRefresh.classList.remove('is-spinning'), 550);

      chrome.storage.local.get(['siteModes', 'disabledSites'], (res) => {
        const siteModes = res.siteModes || {};
        if (currentHostname) {
          siteModes[currentHostname] = 'original';
        }
        let disabledSites = Array.isArray(res.disabledSites) ? res.disabledSites : [];
        if (currentHostname) {
          disabledSites = disabledSites.filter((h) => h !== currentHostname);
        }
        chrome.storage.local.set({ siteModes, disabledSites }, () => {
          if (activeTabId) {
            chrome.tabs.sendMessage(activeTabId, { type: 'RESET_THEME' }, () => {
              if (chrome.runtime.lastError) {
                // Content script may not be injected on this tab
              }
              applyThemeUI('original');
            });
          } else {
            applyThemeUI('original');
          }
        });
      });
    });
  }

  if (btnClose) {
    btnClose.addEventListener('click', () => window.close());
  }

  if (layer) {
    layer.addEventListener('click', () => window.close());
  }
});
