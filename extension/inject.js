/**
 * Injected into page context (world: MAIN) to intercept fetch/XHR requests.
 * Captures FML URLs when the Floorplanner viewer loads the floorplan data.
 */
(function () {
  const FML_PATTERN = /\.fml(\?|$|#)/i;

  function getFilename() {
    const path = window.location.pathname.replace(/\/$/, '');
    const slug = path.split('/').pop() || 'floorplan';
    return slug + '.fml';
  }

  function notify(url) {
    if (url && FML_PATTERN.test(url)) {
      window.postMessage({ type: 'FUNDA_FML_URL', url, filename: getFilename() }, '*');
    }
  }

  // Intercept fetch
  const origFetch = window.fetch;
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : input?.url;
    notify(url);
    return origFetch.apply(this, arguments);
  };

  // Intercept XMLHttpRequest
  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    notify(url);
    return origOpen.apply(this, arguments);
  };
})();
