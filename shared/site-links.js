/**
 * Rewrites cross-site links when hosted on the public internet
 * (Netlify, Cloudflare Pages, etc.) so Candlelight ↔ Resonance interconnect.
 */
(function () {
  function fixLinks() {
    const c = window.CANDLELIGHT_SITE_CONFIG;
    if (!c || c.isLocal) return;

    const cl = c.candlelightUrl || c.linkTo('candlelight');
    const res = c.resonanceUrl || c.linkTo('resonance');

    document.querySelectorAll('a[href]').forEach((a) => {
      let h = a.getAttribute('href');
      if (!h) return;
      if (h.indexOf('../resonance-site/index.html') !== -1) {
        a.href = h.replace('../resonance-site/index.html', res.replace(/\/$/, ''));
      } else if (h.indexOf('../candlelight-site/index.html') !== -1) {
        a.href = h.replace('../candlelight-site/index.html', cl.replace(/\/$/, ''));
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixLinks);
  } else {
    fixLinks();
  }
})();