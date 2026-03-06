/**
 * Service worker: handles FML download when user clicks the extension icon.
 * Uses chrome.storage because service workers are ephemeral and lose state.
 */

const STORAGE_KEY = 'fmlByTab';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'fml-detected' && sender.tab?.id) {
    chrome.storage.local.get(STORAGE_KEY, (data) => {
      const byTab = data[STORAGE_KEY] || {};
      byTab[sender.tab.id] = { url: message.url, filename: message.filename };
      chrome.storage.local.set({ [STORAGE_KEY]: byTab });
    });
    chrome.action.setBadgeText({ text: '1' });
    chrome.action.setBadgeBackgroundColor({ color: '#F7A100' });
    chrome.action.setTitle({ title: 'Click to download FML floorplan' });
  }
  sendResponse({ ok: true });
});

chrome.action.onClicked.addListener(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  const data = await chrome.storage.local.get(STORAGE_KEY);
  const byTab = data[STORAGE_KEY] || {};
  let fml = byTab[tab.id];

  // If no stored data, try to get FML from the page (service worker may have restarted)
  if (!fml && tab.url?.includes('funda.nl')) {
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const FML_S3 = 'https://fmlpub.s3.eu-west-1.amazonaws.com';
          const getProjectId = () => {
            const attrs = ['data-plattegrond-project-id', 'data-plattegrond-projectid', 'data-project-id', 'data-projectid'];
            for (const name of attrs) {
              const el = document.querySelector('[' + name + ']');
              const val = el?.getAttribute(name);
              if (val && /^\d+$/.test(String(val).trim())) return val.trim();
            }
            const container = document.querySelector('.media-viewer-plattegrond-container, [class*="plattegrond"]');
            if (container?.dataset) {
              for (const [k, v] of Object.entries(container.dataset)) {
                if ((k.includes('project') || k.includes('plattegrond')) && /^\d+$/.test(String(v))) return v;
              }
            }
            const html = document.documentElement.innerHTML;
            const m = html.match(/"project[_-]?id"\s*:\s*["']?(\d+)["']?/i) || html.match(/projectId\s*[:=]\s*["']?(\d+)["']?/i) || html.match(/fmlpub\.s3[^"'\s<>]*amazonaws\.com\/(\d+)\.fml/i);
            return m ? m[1] : null;
          };
          let url = null;
          const el = document.querySelector('[data-plattegrond-src]');
          if (el) url = el.getAttribute('data-plattegrond-src') || el.dataset?.plattegrondSrc;
          if (!url) {
            const pid = getProjectId();
            if (pid) url = FML_S3 + '/' + pid + '.fml';
          }
          if (!url) {
            const iframes = document.querySelectorAll('iframe[src*="floorplanner"], iframe[src*="fstatic"]');
            for (const ifr of iframes) {
              const src = ifr.src || ifr.getAttribute('data-src');
              if (src?.includes('.fml')) { url = src; break; }
              const m = src?.match(/\/projects\/(\d+)/);
              if (m) { url = src.replace(/\/projects\/(\d+)([^.]*)/, '/projects/$1.fml'); break; }
            }
          }
          if (!url) {
            const m = document.documentElement.innerHTML.match(/https?:\/\/[^"'\s<>]+\.fml[^"'\s<>]*/i) || document.documentElement.innerHTML.match(/https?:\/\/fmlpub\.s3[^"'\s<>]*\.amazonaws\.com\/\d+\.fml[^"'\s<>]*/i);
            url = m ? m[0] : null;
          }
          if (url && url.toLowerCase().includes('.fml')) {
            const path = window.location.pathname.replace(/\/$/, '');
            const slug = path.split('/').pop() || 'floorplan';
            return { url, filename: slug + '.fml' };
          }
          return null;
        }
      });
      fml = results?.[0]?.result;
    } catch (_e) {
      // Content script may not have access (e.g. chrome:// page)
    }
  }

  if (fml) {
    chrome.downloads.download({
      url: fml.url,
      filename: fml.filename,
      saveAs: true
    });
  } else {
    chrome.notifications?.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'Funda FML Downloader',
      message: 'No floorplan found. Open the "Plattegrond" tab on the listing page first, then try again.'
    }).catch(() => {
      chrome.action.setTitle({ title: 'No floorplan – open Plattegrond tab first' });
    });
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading') {
    chrome.storage.local.get(STORAGE_KEY, (data) => {
      const byTab = data[STORAGE_KEY] || {};
      delete byTab[tabId];
      chrome.storage.local.set({ [STORAGE_KEY]: byTab });
      if (Object.keys(byTab).length === 0) {
        chrome.action.setBadgeText({ text: '' });
      }
      chrome.action.setTitle({ title: 'Download FML floorplan' });
    });
  }
});
