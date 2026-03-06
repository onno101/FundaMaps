/**
 * Finds the FML URL from the Funda listing page.
 * 1. Listens for intercepted fetch/XHR requests (from inject.js)
 * 2. Searches DOM for data-plattegrond-src
 * 3. Searches page HTML for .fml URLs
 */

function getFileName() {
  const path = window.location.pathname.replace(/\/$/, '');
  const slug = path.split('/').pop() || 'floorplan';
  return `${slug}.fml`;
}

function sendToBackground(url) {
  if (url && url.toLowerCase().includes('.fml')) {
    chrome.runtime.sendMessage({
      type: 'fml-detected',
      url: url,
      filename: getFileName()
    });
  }
}

// Listen for URLs captured by inject.js (fetch/XHR interception)
window.addEventListener('message', (event) => {
  if (event.source !== window) return;
  if (event.data?.type === 'FUNDA_FML_URL' && event.data?.url) {
    sendToBackground(event.data.url);
  }
});

const FML_S3_BASE = 'https://fmlpub.s3.eu-west-1.amazonaws.com';

function getProjectIdFromDom() {
  // Data attributes (common patterns)
  const attrs = [
    'data-plattegrond-project-id', 'data-plattegrond-projectid',
    'data-project-id', 'data-projectid',
    'data-fml-project-id', 'data-floorplan-id',
    'data-plattegrond-id', 'data-fp-id', 'data-floorplanner-id'
  ];
  for (const name of attrs) {
    const el = document.querySelector(`[${name}]`);
    const val = el?.getAttribute(name) || el?.getAttribute(name.replace(/-/g, ''));
    if (val && /^\d+$/.test(String(val).trim())) return val.trim();
  }
  // dataset (camelCase)
  const container = document.querySelector('.media-viewer-plattegrond-container, [class*="plattegrond"], [class*="floorplan"]');
  if (container) {
    for (const [k, v] of Object.entries(container.dataset || {})) {
      if ((k.includes('project') || k.includes('plattegrond')) && /^\d+$/.test(String(v))) return v;
    }
  }
  // JSON in page: "projectId":123 or "project_id":"123"
  const html = document.documentElement.innerHTML;
  const jsonMatch = html.match(/"project[_-]?id"\s*:\s*["']?(\d+)["']?/i) ||
    html.match(/projectId\s*[:=]\s*["']?(\d+)["']?/i) ||
    html.match(/plattegrond[^"]*["']?(\d{7,})["']?/i);
  if (jsonMatch) return jsonMatch[1];
  // fmlpub URL pattern (extract ID)
  const urlMatch = html.match(/fmlpub\.s3[^"'\s<>]*amazonaws\.com\/(\d+)\.fml/i);
  if (urlMatch) return urlMatch[1];
  return null;
}

function getFmlUrlFromDom() {
  const container = document.querySelector('.media-viewer-plattegrond-container');
  if (container?.dataset?.plattegrondSrc) {
    return container.dataset.plattegrondSrc;
  }
  const el = document.querySelector('[data-plattegrond-src]');
  const attr = el?.getAttribute('data-plattegrond-src') || el?.dataset?.plattegrondSrc;
  if (attr) return attr;
  // Build from projectId: https://fmlpub.s3.eu-west-1.amazonaws.com/{id}.fml
  const projectId = getProjectIdFromDom();
  if (projectId) {
    return `${FML_S3_BASE}/${projectId}.fml`;
  }
  // Check iframe src (Floorplanner may be embedded)
  const iframes = document.querySelectorAll('iframe[src*="floorplanner"], iframe[src*="fstatic"]');
  for (const ifr of iframes) {
    const src = ifr.src || ifr.getAttribute('data-src');
    if (src && src.includes('.fml')) return src;
    const projectMatch = src?.match(/\/projects\/(\d+)/);
    if (projectMatch) {
      return src.replace(/\/projects\/(\d+)([^.]*)/, '/projects/$1.fml');
    }
  }
  // Match .fml URLs in HTML
  const match = document.documentElement.innerHTML.match(/https?:\/\/[^"'\s<>]+\.fml[^"'\s<>]*/i);
  if (match) return match[0];
  const s3Match = document.documentElement.innerHTML.match(/https?:\/\/fmlpub\.s3[^"'\s<>]*\.amazonaws\.com\/\d+\.fml[^"'\s<>]*/i);
  return s3Match ? s3Match[0] : null;
}

function checkDom() {
  const url = getFmlUrlFromDom();
  if (url) sendToBackground(url);
}

// Check DOM on load and when it changes
checkDom();
const observer = new MutationObserver(() => checkDom());
if (document.body) {
  observer.observe(document.body, { childList: true, subtree: true });
} else {
  document.addEventListener('DOMContentLoaded', () => {
    observer.observe(document.body, { childList: true, subtree: true });
    checkDom();
  });
}
// Delayed retries (floorplan may load asynchronously)
[1000, 3000, 5000].forEach((ms) => setTimeout(checkDom, ms));
