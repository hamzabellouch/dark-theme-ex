/**
 * Dark Theme - Background Service Worker
 */

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install' || details.reason === 'update') {
    chrome.storage.local.get(['mode', 'disabledSites', 'enabledSites', 'siteModes'], (res) => {
      const mode = (!res.mode || res.mode === 'auto') ? 'original' : res.mode;
      chrome.storage.local.set({
        mode,
        disabledSites: res.disabledSites || [],
        enabledSites: res.enabledSites || [],
        siteModes: res.siteModes || {}
      });
    });
  }
  // Clear any badge text to keep the icon pure and clean
  chrome.action.setBadgeText({ text: '' });
});

// Ensure no badge text is shown over the icon
chrome.action.setBadgeText({ text: '' });

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg) return;

  // Cross-origin stylesheets can't be read by content scripts due to CORS, so fetch them here
  if (msg.type === 'fetchCSS' && /^https?:/.test(msg.url || '')) {
    fetch(msg.url, { credentials: 'omit' })
      .then(async (r) => sendResponse({ ok: r.ok, text: await r.text(), url: r.url }))
      .catch(() => sendResponse({ ok: false }));
    return true; // Keep message channel open for async response
  }
});

// Handle clicking the extension action icon:
// Toggles the draggable on-screen modal inside the active web page!
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab || !tab.id) return;
  if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('edge://') || tab.url.startsWith('about:') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('moz-extension://')) {
    chrome.action.setBadgeText({ tabId: tab.id, text: 'N/A' });
    chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#6e6e73' });
    setTimeout(() => {
      chrome.action.setBadgeText({ tabId: tab.id, text: '' });
    }, 1500);
    return;
  }

  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_MODAL' });
  } catch (err) {
    // If the tab was loaded before extension was refreshed, inject script dynamically
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content/page.js'],
        world: 'MAIN'
      });
      await chrome.scripting.insertCSS({
        target: { tabId: tab.id },
        files: ['content/dark-theme.css']
      });
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content/content.js']
      });
      // Try sending message again
      await chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_MODAL' });
    } catch (e) {
      console.warn('Could not inject content script:', e);
    }
  }
});
