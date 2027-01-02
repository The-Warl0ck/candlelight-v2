/**
 * Candlelight Hub — shared runtime config
 * LOCAL: http://127.0.0.1 with php -S or open via host
 * PUBLIC (Bluehost): same-origin /api/*.php for marketplace packages
 * Ember companion: Bridge on :8766 (or tunnel URL below)
 */
(function (global) {
  const isLocal =
    !global.location ||
    global.location.hostname === 'localhost' ||
    global.location.hostname === '127.0.0.1' ||
    global.location.protocol === 'file:';

  // Optional: fill when using separate public URLs / tunnels
  const HOSTED = {
    candlelightUrl: '', // e.g. https://candlelight.ai
    resonanceUrl: '',   // e.g. https://candlelight.ai/resonance/
    bridgeUrl: '',      // e.g. https://xxxx.trycloudflare.com -> PC :8766
    apiUrl: '',         // leave empty on Bluehost (uses same-origin /api/)
  };

  function pick(stored, local, tunnel) {
    if (stored) return stored;
    if (!isLocal && tunnel) return tunnel;
    return local;
  }

  function publicSiteBase(which) {
    const url = which === 'candlelight' ? HOSTED.candlelightUrl : HOSTED.resonanceUrl;
    return (url || '').replace(/\/+$/, '');
  }

  function linkTo(which, hashOrPath) {
    const extra = hashOrPath || '';
    if (isLocal || !publicSiteBase(which)) {
      const folder = which === 'candlelight' ? '../company' : '../resonance';
      // From shared/ scripts, pages use their own relative links; this is for helpers
      return folder + '/index.html' + extra;
    }
    const base = publicSiteBase(which);
    if (extra.startsWith('#')) return base + '/' + extra;
    if (extra.startsWith('/')) return base + extra;
    return base + (extra ? '/' + extra : '/');
  }

  const cfg = {
    isLocal,
    hosted: HOSTED,
    candlelightUrl: isLocal ? '../company/index.html' : (publicSiteBase('candlelight') || '/company/'),
    resonanceUrl: isLocal ? '../company/seeds.html#catalog' : (publicSiteBase('resonance') || '/company/seeds.html#catalog'),
    bridgeUrl: pick(
      global.localStorage?.getItem('flare_bridge_url'),
      'http://127.0.0.1:8766',
      HOSTED.bridgeUrl
    ),
    // Empty = same-origin PHP on Bluehost (preferred for shared demos)
    apiUrl: pick(
      global.localStorage?.getItem('flare_site_api'),
      '',
      HOSTED.apiUrl
    ),
    lmStudioUrl: 'http://127.0.0.1:1234',
    linkTo,
    setBridgeUrl(url) {
      global.localStorage?.setItem('flare_bridge_url', url);
      this.bridgeUrl = url;
    },
    setApiUrl(url) {
      global.localStorage?.setItem('flare_site_api', url);
      this.apiUrl = url;
    },
  };

  global.CANDLELIGHT_SITE_CONFIG = cfg;
})(typeof window !== 'undefined' ? window : globalThis);
