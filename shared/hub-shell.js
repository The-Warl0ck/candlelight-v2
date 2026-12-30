/**
 * Shared chrome for Candlelight AI (refined build, 2026-12-02).
 * Nav/footer/side-nav re-pointed to the 10-page sitemap from Mal's walk-through.
 * Usage: HubShell.mount({ section: 'company'|'portal', page: 'home'|... })
 */
(function (global) {
  'use strict';

  function depthPrefix() {
    const path = (global.location?.pathname || '').replace(/\\/g, '/');
    if (path.includes('/company/')) return '../';
    if (path.includes('/resonance/')) return '../';
    return '';
  }

  function companyLinks(p) {
    const base = p + 'company/';
    return [
      { href: p + 'index.html', label: 'Home', id: 'home' },
      { href: base + 'models.html', label: 'Flare Models', id: 'models' },
      { href: base + 'luciddream.html', label: 'Lucid Dream', id: 'luciddream' },
      { href: base + 'here.html', label: 'H.E.R.E.', id: 'here' },
      { href: base + 'care.html', label: 'Congruence', id: 'care' },
      { href: base + 'applications.html', label: 'Applications', id: 'applications' },
      { href: base + 'security.html', label: 'Security', id: 'security' },
      { href: base + 'seeds.html', label: 'Seeds', id: 'seeds' },
      { href: base + 'engines.html', label: 'Engines', id: 'engines' },
      { href: base + 'vault.html', label: 'Vault Challenge', id: 'vault' },
      { href: base + 'demo.html', label: 'Live Demo', id: 'demo' },
    ];
  }

  function navHTML(opts) {
    const p = depthPrefix();
    const page = opts.page || '';
    const section = opts.section || 'company';
    const links =
      section === 'company'
        ? companyLinks(p)
        : [
            { href: p + 'index.html', label: 'Home', id: 'home' },
            { href: p + 'company/models.html', label: 'Flare Models', id: 'models' },
            { href: p + 'company/security.html', label: 'Security', id: 'security' },
          ];

    const linkHtml = links
      .map((l) => {
        const active = l.id === page ? ' active' : '';
        return `<a class="${active}" href="${l.href}">${l.label}</a>`;
      })
      .join('');

    const cta = `<a class="btn btn-primary btn-sm" href="${p}company/demo.html">Try Flare Llama</a>
           <a class="btn btn-ghost btn-sm" href="${p}company/contact.html">Contact</a>`;

    return `
      <div class="glow-strip"></div>
      <nav class="hub-nav" id="hub-nav">
        <div class="inner">
          <a class="hub-brand" href="${p}index.html">
            <img class="mark" src="${p}assets/logo-shield.jpg" alt="" aria-hidden="true">
            <span>Candlelight</span>
          </a>
          <button type="button" class="nav-burger" id="nav-burger" aria-label="Menu">☰</button>
          <div class="hub-links" id="hub-links">${linkHtml}</div>
          <div class="hub-actions">${cta}</div>
        </div>
      </nav>`;
  }

  function footerHTML() {
    const p = depthPrefix();
    return `
      <footer class="hub-footer">
        <div class="inner">
          <div>
            <h4>Candlelight AI</h4>
            <p class="note">Local, owner-held AI — models, orchestration, and security that live on your hardware and answer to you.</p>
            <p class="note">Public pages explain what we build. The mechanisms stay ours.</p>
            <p class="note">Contact: <a href="mailto:candlelightai1@gmail.com" style="display:inline;padding:0">candlelightai1@gmail.com</a></p>
          </div>
          <div>
            <h4>The stack</h4>
            <a href="${p}company/models.html">Flare Models</a>
            <a href="${p}company/luciddream.html">Lucid Dream</a>
            <a href="${p}company/here.html">H.E.R.E.</a>
            <a href="${p}company/security.html">Security</a>
          </div>
          <div>
            <h4>Build with it</h4>
            <a href="${p}company/engines.html">Engines</a>
            <a href="${p}company/seeds.html">Seeds</a>
            <a href="${p}company/care.html">Congruence / CARE</a>
            <a href="${p}company/applications.html">Applications</a>
          </div>
          <div>
            <h4>Company</h4>
            <a href="${p}company/vault.html">Vault challenge</a>
            <a href="${p}company/demo.html">Live demo</a>
            <a href="${p}company/about.html">About</a>
            <a href="${p}company/contact.html">Contact</a>
            <a href="/resonance/index.html">Resonance marketplace</a>
          </div>
        </div>
        <div class="hub-footer-bottom">
          <span>© ${new Date().getFullYear()} Candlelight AI. All rights reserved.</span>
          <span>Informational only. Capabilities described are design goals and live status, not guarantees.</span>
        </div>
      </footer>`;
  }

  function sideNavHTML(active) {
    const p = depthPrefix();
    const items = [
      ['home', 'Home', '../index.html'],
      ['models', 'Flare Models', 'models.html'],
      ['luciddream', 'Lucid Dream', 'luciddream.html'],
      ['here', 'H.E.R.E.', 'here.html'],
      ['care', 'Congruence / CARE', 'care.html'],
      ['applications', 'Applications', 'applications.html'],
      ['security', 'Security', 'security.html'],
      ['seeds', 'Seeds', 'seeds.html'],
      ['engines', 'Engines', 'engines.html'],
      ['vault', 'Vault Challenge', 'vault.html'],
      ['demo', 'Live Demo', 'demo.html'],
      ['about', 'About', 'about.html'],
      ['contact', 'Contact', 'contact.html'],
    ];
    return `<aside class="side-nav" aria-label="Site sections">
      <div class="sn-label">Candlelight AI</div>
      ${items
        .map(([id, label, file]) => {
          const cls = id === active ? 'active' : '';
          const href = file.startsWith('../') ? p.replace(/\/$/, '') + '/' + file.replace('../', '') : `${p}company/${file}`;
          return `<a class="${cls}" href="${href}">${label}</a>`;
        })
        .join('')}
      <div class="sn-label" style="margin-top:14px">Also</div>
      <a href="/resonance/index.html">Resonance marketplace</a>
    </aside>`;
  }

  function mount(opts) {
    opts = opts || {};
    const navMount = document.getElementById('hub-nav-mount');
    const footMount = document.getElementById('hub-footer-mount');
    const sideMount = document.getElementById('hub-side-mount');
    if (navMount) navMount.outerHTML = navHTML(opts);
    if (footMount) footMount.outerHTML = footerHTML();
    if (sideMount && opts.section === 'company') sideMount.outerHTML = sideNavHTML(opts.page || 'home');

    const burger = document.getElementById('nav-burger');
    const nav = document.getElementById('hub-nav');
    if (burger && nav) {
      burger.addEventListener('click', () => nav.classList.toggle('open'));
    }
  }

  global.HubShell = { mount, depthPrefix };
})(typeof window !== 'undefined' ? window : globalThis);
